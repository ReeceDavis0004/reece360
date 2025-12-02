import React, { useEffect, useState } from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator, View } from 'react-native';
import LoginScreen from './src/screens/LoginScreen';
import MapScreen from './src/screens/MapScreen';
import TripListScreen from './src/screens/TripListScreen';
import TripDetailScreen from './src/screens/TripDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { colors } from './src/theme/colors';
import { StatusBar } from 'expo-status-bar';
import { setAuthToken } from './src/services/api';
import { startBackgroundTracking } from './src/services/LocationService';
import { ErrorProvider } from './src/context/ErrorContext';

const Stack = createStackNavigator();

const AppTheme = {
	...DarkTheme,
	colors: {
		...DarkTheme.colors,
		primary: colors.primary,
		background: colors.background,
		card: colors.surface,
		text: colors.text,
		border: colors.border,
	},
};

export default function App() {
	const [isLoading, setIsLoading] = useState(true);
	const [initialRoute, setInitialRoute] = useState('Login');

	useEffect(() => {
		const checkLoginState = async () => {
			try {
				const token = await SecureStore.getItemAsync('userToken');
				const userId = await SecureStore.getItemAsync('userId');
				const username = await SecureStore.getItemAsync('username');

				if (token && userId && username) {
					setAuthToken(token);
					// Try to start tracking in background silently
					startBackgroundTracking().catch(e => console.log('Background tracking auto-start failed:', e));
					setInitialRoute('Map');
				}
			} catch (e) {
				console.error('Auto-login failed:', e);
			} finally {
				setIsLoading(false);
			}
		};
		checkLoginState();
	}, []);

	if (isLoading) {
		return (
			<View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
				<ActivityIndicator size="large" color={colors.primary} />
			</View>
		);
	}

	return (
		<ErrorProvider>
			<NavigationContainer theme={AppTheme}>
				<StatusBar style="light" />
				<Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerTintColor: colors.primary }}>
					<Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
					<Stack.Screen name="Map" component={MapScreen} options={{ headerShown: false }} />
					<Stack.Screen name="TripList" component={TripListScreen} options={{ title: 'History' }} />
					<Stack.Screen name="TripDetail" component={TripDetailScreen} options={{ title: 'Trip Details' }} />
					<Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
				</Stack.Navigator>
			</NavigationContainer>
		</ErrorProvider>
	);
}
