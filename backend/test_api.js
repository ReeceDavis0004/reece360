const axios = require('axios');

const BASE_URL = 'http://localhost:3030';
let token = '';
let userId = 0;

async function testAPI() {
	try {
		// 1. Register
		console.log('Testing Registration...');
		const username = `user_${Date.now()}`;
		const regRes = await axios.post(`${BASE_URL}/auth/register`, {
			username: username,
			password: 'password123'
		});
		console.log('Registration successful:', regRes.data);

		// 2. Login
		console.log('Testing Login...');
		const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
			username: username,
			password: 'password123'
		});
		token = loginRes.data.token;
		userId = loginRes.data.userId;
		console.log('Login successful, Token received');

		// 3. Update Location
		console.log('Testing Location Update...');
		await axios.post(`${BASE_URL}/location`, {
			latitude: 37.7749,
			longitude: -122.4194,
			battery_level: 85
		}, {
			headers: { Authorization: `Bearer ${token}` }
		});
		console.log('Location update successful');

		// 4. Get History
		console.log('Testing History Retrieval...');
		const histRes = await axios.get(`${BASE_URL}/location/history/${userId}`, {
			headers: { Authorization: `Bearer ${token}` }
		});
		console.log('History retrieved:', histRes.data.length, 'records');

		// 5. Get Users
		console.log('Testing User List...');
		const usersRes = await axios.get(`${BASE_URL}/users`, {
			headers: { Authorization: `Bearer ${token}` }
		});
		console.log('User list retrieved:', usersRes.data.length, 'users');

		console.log('ALL TESTS PASSED');
	} catch (error) {
		console.error('TEST FAILED:', error.response ? error.response.data : error.message);
	}
}

testAPI();
