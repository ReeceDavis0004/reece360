import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as Battery from 'expo-battery';
import { updateLocation } from './api';

const LOCATION_TASK_NAME = 'background-location-task';

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
	if (error) {
		console.error('Location task error:', error);
		return;
	}
	if (data) {
		const { locations } = data;
		const location = locations[0];
		if (location) {
			const batteryLevel = await Battery.getBatteryLevelAsync();
			// Battery level is 0-1, convert to percentage
			const batteryPercent = Math.round(batteryLevel * 100);

			console.log('Background location:', location.coords, 'Battery:', batteryPercent);
			await updateLocation({
				latitude: location.coords.latitude,
				longitude: location.coords.longitude,
				speed: location.coords.speed,
				heading: location.coords.heading,
				battery_level: Math.round(batteryLevel * 100)
			});
		}
	}
});

export const startBackgroundTracking = async () => {
	try {
		const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
		if (foregroundStatus !== 'granted') {
			console.log('Foreground location permission denied');
			throw new Error('Foreground location permission denied');
		}

		let backgroundGranted = false;
		try {
			const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
			backgroundGranted = backgroundStatus === 'granted';
		} catch (e) {
			console.log('Background permission request failed (likely Expo Go limitation):', e);
			// Continue with foreground only if background fails
		}

		if (!backgroundGranted) {
			console.log('Background location permission denied or not supported');
			// We can still try to start updates, but it might only work in foreground
			// or throw an error if we request background features
		}

		try {
			await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
				accuracy: Location.Accuracy.Highest,
				timeInterval: 5000,
				distanceInterval: 0,
				pausesUpdatesAutomatically: false,
				activityType: Location.ActivityType.AutomotiveNavigation,
				showsBackgroundLocationIndicator: true,
				foregroundService: {
					notificationTitle: "Location Tracker",
					notificationBody: "Tracking your location",
					notificationColor: "#333333",
				},
			});
			console.log('Background location tracking started');
		} catch (bgError) {
			console.warn('Background tracking failed, falling back to foreground:', bgError.message);

			// Fallback to foreground tracking
			await Location.watchPositionAsync(
				{
					accuracy: Location.Accuracy.Highest,
					timeInterval: 5000,
					distanceInterval: 0,
				},
				async (location) => {
					try {
						const batteryLevel = await Battery.getBatteryLevelAsync();
						const batteryPercent = Math.round(batteryLevel * 100);

						console.log('Foreground location:', location.coords);
						await updateLocation({
							latitude: location.coords.latitude,
							longitude: location.coords.longitude,
							speed: location.coords.speed,
							heading: location.coords.heading,
							battery_level: batteryPercent
						});
					} catch (err) {
						console.error('Error sending foreground update:', err);
					}
				}
			);
			console.log('Foreground location tracking started (fallback)');
		}
	} catch (error) {
		console.error('Error starting location tracking:', error);
		throw error;
	}
};

export const stopBackgroundTracking = async () => {
	const isRegistered = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
	if (isRegistered) {
		await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
		console.log('Background tracking stopped');
	}
};
