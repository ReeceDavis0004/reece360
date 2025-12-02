import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity, Image, Dimensions } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import { fetchUsers, fetchHistory } from '../services/api'; // Need history to determine status
import { colors } from '../theme/colors';
import { Ionicons } from '@expo/vector-icons'; // Assuming Expo includes this
import * as Location from 'expo-location';
import { getDistanceFromLatLonInKm, formatDuration } from '../utils/geoUtils';

const MapScreen = ({ navigation }) => {
	const [users, setUsers] = useState([]);

	useFocusEffect(
		useCallback(() => {
			loadUsers();
		}, [])
	);



	// ...

	const loadUsers = async () => {
		try {
			const usersData = await fetchUsers();
			// Fetch latest location for each user to determine status
			const usersWithStatus = await Promise.all(usersData.map(async (user) => {
				try {
					const history = await fetchHistory(user.id);
					const lastLoc = history[0];
					let status = "Unknown";
					let statusColor = colors.textSecondary;

					if (lastLoc) {
						const speedMph = (lastLoc.speed || 0) * 2.23694; // Convert m/s to mph
						const timeDiff = (new Date() - new Date(lastLoc.timestamp)) / 1000 / 60; // Minutes

						if (timeDiff > 60) {
							status = `Last seen ${Math.round(timeDiff / 60)} hr ago`;
						} else if (speedMph > 5) {
							status = `Driving - ${Math.round(speedMph)} mph`;
							statusColor = colors.primary;
						} else if (speedMph > 0.5) {
							status = "Walking";
							statusColor = colors.success;
						} else {
							// Stopped - Calculate duration and address
							let arrivalTime = new Date(lastLoc.timestamp);

							// Look back in history to find when they arrived here (within 50m)
							for (let i = 1; i < history.length; i++) {
								const point = history[i];
								const dist = getDistanceFromLatLonInKm(lastLoc.latitude, lastLoc.longitude, point.latitude, point.longitude);
								if (dist < 0.05) { // 50 meters
									arrivalTime = new Date(point.timestamp);
								} else {
									break; // Moved too far, so this is when they arrived
								}
							}

							const duration = new Date() - arrivalTime;
							const durationStr = formatDuration(duration);

							// Reverse Geocode
							try {
								const [address] = await Location.reverseGeocodeAsync({
									latitude: Number(lastLoc.latitude),
									longitude: Number(lastLoc.longitude)
								});

								if (address) {
									const streetNumber = address.streetNumber || '';
									const street = address.street || address.name || '';
									const fullStreet = `${streetNumber} ${street}`.trim();

									if (fullStreet) {
										status = `At ${fullStreet} - ${durationStr}`;
									} else if (address.city) {
										status = `In ${address.city} - ${durationStr}`;
									} else {
										status = `Stopped - ${durationStr}`;
									}
								} else {
									status = `Stopped - ${durationStr}`;
								}
							} catch (geoError) {
								console.log('Geocoding error:', geoError);
								status = `Stopped - ${durationStr}`;
							}
						}
						// Add location data
						return { ...user, status, statusColor, latitude: lastLoc.latitude, longitude: lastLoc.longitude };
					}
					return { ...user, status, statusColor };
				} catch (e) {
					return { ...user, status: "Unknown", statusColor: colors.textSecondary };
				}
			}));
			setUsers(usersWithStatus);
		} catch (error) {
			console.error('Failed to load users:', error);
		}
	};

	const renderUserItem = ({ item }) => (
		<TouchableOpacity
			style={styles.userRow}
			onPress={() => navigation.navigate('TripList', { userId: item.id, username: item.username })}
		>
			{item.avatar ? (
				<Image source={{ uri: item.avatar }} style={styles.avatar} />
			) : (
				<View style={styles.avatarPlaceholder}>
					<Text style={styles.avatarText}>{item.username.charAt(0).toUpperCase()}</Text>
				</View>
			)}
			<View style={styles.userInfo}>
				<Text style={styles.username}>{item.username}</Text>
				<Text style={[styles.status, { color: item.statusColor }]}>{item.status}</Text>
			</View>
			<Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
		</TouchableOpacity>
	);

	return (
		<View style={styles.container}>
			<MapView
				style={styles.map}
				initialRegion={{
					latitude: 37.78825,
					longitude: -122.4324,
					latitudeDelta: 0.0922,
					longitudeDelta: 0.0421,
				}}
				userInterfaceStyle="dark"
				showsUserLocation={true}
			>
				{users.map(user => (
					(user.latitude && user.longitude) ? (
						<Marker
							key={user.id}
							coordinate={{ latitude: Number(user.latitude), longitude: Number(user.longitude) }}
							title={user.username}
							description={user.status}
						>
							<View style={styles.markerContainer}>
								{user.avatar ? (
									<Image source={{ uri: user.avatar }} style={styles.markerAvatar} />
								) : (
									<View style={styles.markerPlaceholder}>
										<Text style={styles.markerText}>{user.username.charAt(0).toUpperCase()}</Text>
									</View>
								)}
								<View style={styles.markerArrow} />
							</View>
						</Marker>
					) : null
				))}
			</MapView>

			<TouchableOpacity
				style={styles.settingsButton}
				onPress={() => navigation.navigate('Settings')}
			>
				<Ionicons name="settings-sharp" size={24} color={colors.text} />
			</TouchableOpacity>

			<View style={styles.bottomSheet}>
				<View style={styles.handle} />
				<Text style={styles.sheetTitle}>Friends</Text>
				<FlatList
					data={users}
					keyExtractor={(item) => item.id.toString()}
					renderItem={renderUserItem}
					contentContainerStyle={styles.listContent}
				/>
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	map: {
		flex: 1,
	},
	markerContainer: {
		alignItems: 'center',
	},
	markerAvatar: {
		width: 40,
		height: 40,
		borderRadius: 20,
		borderWidth: 2,
		borderColor: colors.primary,
	},
	markerPlaceholder: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.primary,
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 2,
		borderColor: '#FFF',
	},
	markerText: {
		color: '#FFF',
		fontWeight: 'bold',
	},
	markerArrow: {
		width: 0,
		height: 0,
		backgroundColor: 'transparent',
		borderStyle: 'solid',
		borderLeftWidth: 6,
		borderRightWidth: 6,
		borderBottomWidth: 0,
		borderTopWidth: 8,
		borderLeftColor: 'transparent',
		borderRightColor: 'transparent',
		borderTopColor: colors.primary,
		marginTop: -1,
	},
	settingsButton: {
		position: 'absolute',
		top: 60,
		left: 20, // Moved to left
		backgroundColor: colors.surface,
		padding: 10,
		borderRadius: 25,
		shadowColor: "#000",
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.25,
		shadowRadius: 3.84,
		elevation: 5,
	},
	bottomSheet: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		backgroundColor: colors.surface,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		paddingTop: 10,
		height: '40%', // Taller for vertical list
		shadowColor: "#000",
		shadowOffset: { width: 0, height: -2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 5,
	},
	handle: {
		width: 40,
		height: 4,
		backgroundColor: colors.border,
		borderRadius: 2,
		alignSelf: 'center',
		marginBottom: 10,
	},
	sheetTitle: {
		color: colors.text,
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 15,
		marginLeft: 20,
	},
	listContent: {
		paddingHorizontal: 20,
	},
	userRow: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
	},
	avatar: {
		width: 50,
		height: 50,
		borderRadius: 25,
		marginRight: 15,
	},
	avatarPlaceholder: {
		width: 50,
		height: 50,
		borderRadius: 25,
		backgroundColor: colors.primary,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 15,
	},
	avatarText: {
		color: '#FFF',
		fontSize: 20,
		fontWeight: 'bold',
	},
	userInfo: {
		flex: 1,
	},
	username: {
		color: colors.text,
		fontWeight: '600',
		fontSize: 16,
		marginBottom: 2,
	},
	status: {
		fontSize: 14,
	},
});

export default MapScreen;
