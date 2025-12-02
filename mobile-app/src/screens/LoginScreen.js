import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Alert, Text, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { login, register, setAuthToken } from '../services/api';
import { startBackgroundTracking } from '../services/LocationService';
import { colors } from '../theme/colors';
import * as SecureStore from 'expo-secure-store';

import { useError } from '../context/ErrorContext';

const LoginScreen = ({ navigation }) => {
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const { showError } = useError();

	const handleLogin = async () => {
		try {
			console.log('Attempting login...');
			const response = await login(username, password);
			console.log('Login successful, starting tracking...');

			await SecureStore.setItemAsync('userToken', response.token);
			await SecureStore.setItemAsync('userId', response.userId.toString());
			await SecureStore.setItemAsync('username', response.username);
			setAuthToken(response.token);

			try {
				await startBackgroundTracking();
			} catch (locError) {
				console.error('Location tracking failed:', locError);
				showError('Location tracking failed: ' + locError.message);
			}
			navigation.replace('Map');
		} catch (error) {
			console.error('Login process failed:', error);
			showError(error.message || 'Invalid credentials');
		}
	};

	const handleRegister = async () => {
		try {
			await register(username, password);
			Alert.alert('Success', 'Registered successfully! Please login.'); // Keep success alert or use a success banner if we had one
		} catch (error) {
			showError('Registration Failed: Username may be taken');
		}
	};

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === "ios" ? "padding" : "height"}
			style={{ flex: 1 }}
		>
			<ScrollView contentContainerStyle={styles.container}>
				<Text style={styles.title}>Welcome Back</Text>
				<TextInput
					style={styles.input}
					placeholder="Username"
					placeholderTextColor={colors.textSecondary}
					value={username}
					onChangeText={setUsername}
					autoCapitalize="none"
				/>
				<TextInput
					style={styles.input}
					placeholder="Password"
					placeholderTextColor={colors.textSecondary}
					value={password}
					onChangeText={setPassword}
					secureTextEntry
				/>

				<TouchableOpacity style={styles.button} onPress={handleLogin}>
					<Text style={styles.buttonText}>Login</Text>
				</TouchableOpacity>

				<TouchableOpacity style={[styles.button, styles.registerButton]} onPress={handleRegister}>
					<Text style={[styles.buttonText, styles.registerButtonText]}>Register</Text>
				</TouchableOpacity>
			</ScrollView>
		</KeyboardAvoidingView>
	);
};

const styles = StyleSheet.create({
	container: {
		flexGrow: 1,
		justifyContent: 'center',
		padding: 20,
		backgroundColor: colors.background,
	},
	title: {
		fontSize: 32,
		fontWeight: 'bold',
		color: colors.text,
		marginBottom: 40,
		textAlign: 'center',
	},
	input: {
		height: 50,
		borderColor: colors.border,
		borderWidth: 1,
		borderRadius: 10,
		marginBottom: 15,
		paddingHorizontal: 15,
		color: colors.text,
		backgroundColor: colors.surface,
	},
	button: {
		backgroundColor: colors.primary,
		height: 50,
		borderRadius: 10,
		justifyContent: 'center',
		alignItems: 'center',
		marginTop: 10,
	},
	buttonText: {
		color: '#FFF',
		fontSize: 16,
		fontWeight: 'bold',
	},
	registerButton: {
		backgroundColor: 'transparent',
		borderWidth: 1,
		borderColor: colors.primary,
		marginTop: 15,
	},
	registerButtonText: {
		color: colors.primary,
	},
});

export default LoginScreen;
