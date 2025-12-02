const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
	host: process.env.DB_HOST || 'localhost',
	user: process.env.DB_USER || 'root',
	password: process.env.DB_PASSWORD || '',
	database: process.env.DB_NAME || 'reece360',
	waitForConnections: true,
	connectionLimit: 10,
	queueLimit: 0
});

async function initDB() {
	try {
		const connection = await pool.getConnection();
		console.log('Connected to MySQL database');

		// Create Users table
		await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        avatar LONGTEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

		// Create Locations table
		await connection.query(`
      CREATE TABLE IF NOT EXISTS locations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        battery_level INT,
        speed FLOAT,
        heading FLOAT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

		// Attempt to add columns if they don't exist (for migration)
		try {
			await pool.query(`ALTER TABLE locations ADD COLUMN speed FLOAT`);
		} catch (e) { /* Ignore if exists */ }
		try {
			await pool.query(`ALTER TABLE locations ADD COLUMN heading FLOAT`);
		} catch (e) { /* Ignore if exists */ }

		console.log('Database schema initialized');
		connection.release();
	} catch (error) {
		console.error('Error initializing database:', error);
	}
}

module.exports = { pool, initDB };
