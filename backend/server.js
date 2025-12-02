const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool, initDB } = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3030;
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

app.use(bodyParser.json({ limit: '50mb' }));
// Middleware to authenticate token
const authenticateToken = (req, res, next) => {
	const authHeader = req.headers['authorization'];
	const token = authHeader && authHeader.split(' ')[1];

	if (!token) return res.sendStatus(401);

	jwt.verify(token, JWT_SECRET, (err, user) => {
		if (err) return res.sendStatus(403);
		req.user = user;
		next();
	});
};

// Initialize DB
initDB();

// Auth: Register
app.post('/auth/register', async (req, res) => {
	console.log('Register request body:', req.body);
	const { username, password } = req.body;
	if (!username || !password) return res.status(400).send('Username and password required');

	try {
		const hashedPassword = await bcrypt.hash(password, 10);
		const [result] = await pool.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword]);
		res.status(201).send({ message: 'User registered', userId: result.insertId });
	} catch (error) {
		if (error.code === 'ER_DUP_ENTRY') {
			return res.status(409).send('Username already exists');
		}
		res.status(500).send('Error registering user');
	}
});

// Auth: Login
app.post('/auth/login', async (req, res) => {
	console.log('Login request body:', req.body);
	const { username, password } = req.body;
	try {
		const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
		console.log('User found:', users.length > 0);
		if (users.length === 0) return res.status(401).send('Invalid credentials');

		const user = users[0];
		const validPassword = await bcrypt.compare(password, user.password);
		console.log('Password valid:', validPassword);
		if (!validPassword) return res.status(401).send('Invalid credentials');

		const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1y' }); // Long expiry for "forever" feel
		res.json({ token, userId: user.id, username: user.username });
	} catch (error) {
		console.error('Login error:', error);
		res.status(500).send('Error logging in');
	}
});

// Location: Update
app.post('/location', authenticateToken, async (req, res) => {
	const { latitude, longitude, battery_level, speed, heading } = req.body;
	const userId = req.user.id;

	if (latitude === undefined || longitude === undefined) {
		return res.status(400).send('Latitude and longitude required');
	}

	try {
		await pool.query(
			'INSERT INTO locations (user_id, latitude, longitude, battery_level, speed, heading) VALUES (?, ?, ?, ?, ?, ?)',
			[userId, latitude, longitude, battery_level, speed, heading]
		);
		res.sendStatus(200);
	} catch (error) {
		console.error(error);
		res.status(500).send('Error updating location');
	}
});

// Location: History
app.get('/location/history/:userId', authenticateToken, async (req, res) => {
	const targetUserId = req.params.userId;

	// In a real app, you might want to check friendship status here.
	// For this private clone, we'll assume all users can see each other.

	try {
		const [locations] = await pool.query(
			'SELECT latitude, longitude, battery_level, speed, heading, timestamp FROM locations WHERE user_id = ? ORDER BY timestamp DESC',
			[targetUserId]
		);
		res.json(locations);
	} catch (error) {
		res.status(500).send('Error fetching history');
	}
});

// Users: List
app.get('/users', authenticateToken, async (req, res) => {
	try {
		const [users] = await pool.query('SELECT id, username, avatar FROM users');
		res.json(users);
	} catch (error) {
		res.status(500).send('Error fetching users');
	}
});

// Users: Get One
app.get('/users/:id', authenticateToken, async (req, res) => {
	try {
		const [users] = await pool.query('SELECT id, username, avatar FROM users WHERE id = ?', [req.params.id]);
		if (users.length === 0) return res.status(404).send('User not found');
		res.json(users[0]);
	} catch (error) {
		res.status(500).send('Error fetching user');
	}
});

// User: Update Profile
app.put('/users/:id', authenticateToken, async (req, res) => {
	const userId = req.params.id;
	const { username, password, avatar } = req.body;

	try {
		const updates = [];
		const values = [];

		if (username) {
			updates.push('username = ?');
			values.push(username);
		}
		if (password) {
			const hashedPassword = await bcrypt.hash(password, 10);
			updates.push('password = ?');
			values.push(hashedPassword);
		}
		if (avatar) {
			updates.push('avatar = ?');
			values.push(avatar);
		}

		if (updates.length === 0) return res.status(400).send('No fields to update');

		values.push(userId);
		await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);

		res.json({ message: 'Profile updated successfully' });
	} catch (error) {
		console.error('Error updating profile:', error);
		res.status(500).send('Error updating profile');
	}
});

app.listen(PORT, () => {
	console.log(`Server running on port ${PORT}`);
});
