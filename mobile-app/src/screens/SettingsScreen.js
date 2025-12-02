import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Image, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { updateProfile, setAuthToken, getUser } from '../services/api';
import { stopBackgroundTracking } from '../services/LocationService';
import { colors } from '../theme/colors';

import { useError } from '../context/ErrorContext';

const SettingsScreen = ({ navigation }) => {
	const [userId, setUserId] = useState(null);
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [avatar, setAvatar] = useState(null);
	const [loading, setLoading] = useState(false);
	const { showError } = useError();

	useEffect(() => {
		loadUserData();
	}, []);

	const loadUserData = async () => {
		const storedUserId = await SecureStore.getItemAsync('userId');
		setUserId(storedUserId);

		if (storedUserId) {
			try {
				const userData = await getUser(storedUserId);
				setUsername(userData.username);
				setAvatar(userData.avatar);
			} catch (error) {
				console.error('Failed to load user profile:', error);
			}
		}
	};

	const pickImage = async () => {
		console.log('Requesting photo permissions...');
		const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

		if (status !== 'granted') {
			alert('Sorry, we need camera roll permissions to make this work!');
			return;
		}

		console.log('Launching image library...');
		try {
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: ImagePicker.MediaTypeOptions.Images,
				allowsEditing: true,
				aspect: [1, 1],
				quality: 0.5,
				base64: true,
			});

			console.log('Image picker result:', result.canceled ? 'canceled' : 'success');

			if (!result.canceled) {
				setAvatar('data:image/jpeg;base64,' + result.assets[0].base64);
			}
		} catch (error) {
			console.error('ImagePicker error:', error);
			alert('Error picking image: ' + error.message);
		}
	};

	const handleUpdateProfile = async () => {
		if (!userId) return;
		setLoading(true);
		try {
			const data = {};
			if (username) data.username = username;
			if (password) data.password = password;
			if (avatar) data.avatar = avatar;

			await updateProfile(userId, data);

			if (username) {
				await SecureStore.setItemAsync('username', username);
			}

			Alert.alert('Success', 'Profile updated successfully');
			setPassword(''); // Clear password field
		} catch (error) {
			console.error(error);
			showError('Failed to update profile');
		} finally {
			setLoading(false);
		}
	};

	const handleLogout = async () => {
		try {
			await stopBackgroundTracking();
			await SecureStore.deleteItemAsync('userToken');
			await SecureStore.deleteItemAsync('userId');
			await SecureStore.deleteItemAsync('username');
			setAuthToken(null);
			navigation.reset({
				index: 0,
				routes: [{ name: 'Login' }],
			});
		} catch (error) {
			console.error('Logout error:', error);
		}
	};

	return (
		<ScrollView style={styles.container}>
			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Profile Picture</Text>
				<View style={styles.avatarContainer}>
					<TouchableOpacity onPress={pickImage}>
						{avatar ? (
							<Image source={{ uri: avatar }} style={styles.avatar} />
						) : (
							<View style={styles.avatarPlaceholder}>
								<Text style={styles.avatarText}>
									{username ? username.charAt(0).toUpperCase() : '?'}
								</Text>
							</View>
						)}
						<Text style={styles.changePhotoText}>Change Photo</Text>
					</TouchableOpacity>
				</View>
			</View>

			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Account Details</Text>
				<Text style={styles.label}>Username</Text>
				<TextInput
					style={styles.input}
					value={username}
					onChangeText={setUsername}
					autoCapitalize="none"
					placeholder="New Username"
					placeholderTextColor={colors.textSecondary}
				/>

				<Text style={styles.label}>New Password</Text>
				<TextInput
					style={styles.input}
					value={password}
					onChangeText={setPassword}
					secureTextEntry
					placeholder="Leave blank to keep current"
					placeholderTextColor={colors.textSecondary}
				/>

				<TouchableOpacity
					style={[styles.button, loading && styles.buttonDisabled]}
					onPress={handleUpdateProfile}
					disabled={loading}
				>
					<Text style={styles.buttonText}>{loading ? 'Updating...' : 'Save Changes'}</Text>
				</TouchableOpacity>
			</View>

			<View style={styles.section}>
				<TouchableOpacity style={[styles.button, styles.logoutButton]} onPress={handleLogout}>
					<Text style={[styles.buttonText, styles.logoutButtonText]}>Logout</Text>
				</TouchableOpacity>
			</View>
		</ScrollView>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
		padding: 20,
	},
	section: {
		marginBottom: 30,
	},
	sectionTitle: {
		fontSize: 20,
		fontWeight: 'bold',
		color: colors.text,
		marginBottom: 15,
	},
	avatarContainer: {
		alignItems: 'center',
	},
	avatar: {
		width: 100,
		height: 100,
		borderRadius: 50,
	},
	avatarPlaceholder: {
		width: 100,
		height: 100,
		borderRadius: 50,
		backgroundColor: colors.surface,
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: colors.border,
	},
	avatarText: {
		fontSize: 40,
		color: colors.primary,
		fontWeight: 'bold',
	},
	changePhotoText: {
		color: colors.primary,
		marginTop: 10,
		textAlign: 'center',
	},
	label: {
		color: colors.textSecondary,
		marginBottom: 5,
		marginLeft: 5,
	},
	input: {
		backgroundColor: colors.surface,
		color: colors.text,
		padding: 15,
		borderRadius: 10,
		marginBottom: 15,
		borderWidth: 1,
		borderColor: colors.border,
	},
	button: {
		backgroundColor: colors.primary,
		padding: 15,
		borderRadius: 10,
		alignItems: 'center',
		marginTop: 10,
	},
	buttonDisabled: {
		opacity: 0.7,
	},
	buttonText: {
		color: '#FFF',
		fontWeight: 'bold',
		fontSize: 16,
	},
	logoutButton: {
		backgroundColor: 'transparent',
		borderWidth: 1,
		borderColor: colors.error,
	},
	logoutButtonText: {
		color: colors.error,
	},
});

export default SettingsScreen;
