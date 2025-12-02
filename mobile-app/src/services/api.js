import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = 'http://192.168.1.65:3030';

const api = axios.create({
	baseURL: BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
});

let token = null;

export const setAuthToken = (newToken) => {
	token = newToken;
	if (token) {
		api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
	} else {
		delete api.defaults.headers.common['Authorization'];
	}
};

export const login = async (username, password) => {
	try {
		const response = await api.post('/auth/login', { username, password });
		if (response.data.token) {
			setAuthToken(response.data.token);
		}
		return response.data;
	} catch (error) {
		console.error('Login error:', error);
		throw error;
	}
};

export const register = async (username, password) => {
	try {
		const response = await api.post('/auth/register', { username, password });
		return response.data;
	} catch (error) {
		console.error('Register error:', error);
		throw error;
	}
};

export const updateLocation = async (data) => {
	if (!token) return;
	try {
		await api.post('/location', data);
	} catch (error) {
		console.error('Location update error:', error);
	}
};

export const fetchUsers = async () => {
	if (!token) return [];
	try {
		const response = await api.get('/users');
		return response.data;
	} catch (error) {
		console.error('Fetch users error:', error);
		return [];
	}
};

export const getUser = async (userId) => {
	const token = await SecureStore.getItemAsync('userToken');
	const response = await axios.get(`${BASE_URL}/users/${userId}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	return response.data;
};

export const updateProfile = async (userId, data) => {
	const token = await SecureStore.getItemAsync('userToken');
	const response = await axios.put(`${BASE_URL}/users/${userId}`, data, {
		headers: { Authorization: `Bearer ${token}` },
	});
	return response.data;
};

export const fetchHistory = async (userId) => {
	if (!token) return [];
	try {
		const response = await api.get(`/location/history/${userId}`);
		return response.data;
	} catch (error) {
		console.error('Fetch history error:', error);
		return [];
	}
};

export default api;
