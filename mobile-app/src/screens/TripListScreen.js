import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { fetchHistory } from '../services/api';
import { groupLocationPointsIntoTrips } from '../utils/tripUtils';
import { colors } from '../theme/colors';

const TripListScreen = ({ route, navigation }) => {
	const { userId, username } = route.params;
	const [trips, setTrips] = useState([]);
	const [loading, setLoading] = useState(true);
	const [stats, setStats] = useState({ topSpeed: 0, totalDistance: 0 });

	useEffect(() => {
		loadTrips();
	}, []);

	const loadTrips = async () => {
		try {
			const data = await fetchHistory(userId);
			const groupedTrips = groupLocationPointsIntoTrips(data);
			// Sort trips by start time DESC (newest first)
			groupedTrips.sort((a, b) => b.startTime - a.startTime);
			setTrips(groupedTrips);
			calculateStats(data);
		} catch (error) {
			console.error(error);
		} finally {
			setLoading(false);
		}
	};

	const calculateStats = (points) => {
		let maxSpeed = 0;
		let totalDist = 0;

		// Calculate Top Speed
		points.forEach(p => {
			if (p.speed && p.speed > maxSpeed) maxSpeed = p.speed;
		});

		// Calculate Total Distance (rough approximation)
		for (let i = 0; i < points.length - 1; i++) {
			const p1 = points[i];
			const p2 = points[i + 1];
			const dist = getDistanceFromLatLonInKm(p1.latitude, p1.longitude, p2.latitude, p2.longitude);
			// Only count distance if reasonable speed (avoid GPS drift jumps)
			// and if points are close in time (part of same trip roughly)
			const timeDiff = (new Date(p1.timestamp) - new Date(p2.timestamp)) / 1000; // seconds
			if (timeDiff < 600) { // 10 mins gap max
				totalDist += dist;
			}
		}

		setStats({
			topSpeed: Math.round(maxSpeed * 2.23694), // m/s to mph
			totalDistance: Math.round(totalDist * 0.621371) // km to miles
		});
	};

	const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
		var R = 6371; // Radius of the earth in km
		var dLat = deg2rad(lat2 - lat1);
		var dLon = deg2rad(lon2 - lon1);
		var a =
			Math.sin(dLat / 2) * Math.sin(dLat / 2) +
			Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
			Math.sin(dLon / 2) * Math.sin(dLon / 2);
		var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
		var d = R * c; // Distance in km
		return d;
	}

	const deg2rad = (deg) => {
		return deg * (Math.PI / 180)
	}

	const renderTripItem = ({ item }) => (
		<TouchableOpacity
			style={styles.card}
			onPress={() => navigation.navigate('TripDetail', {
				trip: {
					...item,
					startTime: item.startTime.toISOString(),
					endTime: item.endTime.toISOString(),
					points: item.points // points timestamps are already strings from API
				}
			})}
		>
			<View style={styles.cardHeader}>
				<Text style={styles.date}>
					{item.startTime.toLocaleDateString()}
				</Text>
				<Text style={styles.duration}>{item.durationMinutes} min</Text>
			</View>
			<View style={styles.cardBody}>
				<View style={styles.timeline}>
					<View style={[styles.dot, { backgroundColor: colors.success }]} />
					<View style={styles.line} />
					<View style={[styles.dot, { backgroundColor: colors.error }]} />
				</View>
				<View style={styles.times}>
					<Text style={styles.timeText}>{item.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
					<Text style={styles.timeText}>{item.endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
				</View>
			</View>
		</TouchableOpacity>
	);

	return (
		<View style={styles.container}>
			<Text style={styles.header}>{username}'s History</Text>

			{!loading && (
				<View style={styles.statsContainer}>
					<View style={styles.statBox}>
						<Text style={styles.statValue}>{stats.topSpeed}</Text>
						<Text style={styles.statLabel}>Top Speed (mph)</Text>
					</View>
					<View style={styles.statBox}>
						<Text style={styles.statValue}>{stats.totalDistance}</Text>
						<Text style={styles.statLabel}>Total Miles</Text>
					</View>
				</View>
			)}

			{loading ? (
				<ActivityIndicator size="large" color={colors.primary} />
			) : (
				<FlatList
					data={trips}
					keyExtractor={(item) => item.id}
					renderItem={renderTripItem}
					contentContainerStyle={styles.list}
					ListEmptyComponent={
						<Text style={styles.emptyText}>No trips recorded yet.</Text>
					}
				/>
			)}
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
		padding: 10,
	},
	header: {
		fontSize: 24,
		fontWeight: 'bold',
		color: colors.text,
		marginBottom: 10,
		marginTop: 10,
		marginLeft: 10,
	},
	statsContainer: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		marginBottom: 20,
		backgroundColor: colors.surface,
		padding: 15,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: colors.border,
	},
	statBox: {
		alignItems: 'center',
	},
	statValue: {
		fontSize: 24,
		fontWeight: 'bold',
		color: colors.primary,
	},
	statLabel: {
		color: colors.textSecondary,
		fontSize: 12,
		marginTop: 4,
	},
	list: {
		paddingBottom: 20,
	},
	card: {
		backgroundColor: colors.surface,
		borderRadius: 12,
		padding: 15,
		marginBottom: 15,
		borderWidth: 1,
		borderColor: colors.border,
	},
	cardHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 15,
	},
	date: {
		color: colors.text,
		fontWeight: '600',
		fontSize: 16,
	},
	duration: {
		color: colors.primary,
		fontWeight: 'bold',
	},
	cardBody: {
		flexDirection: 'row',
	},
	timeline: {
		alignItems: 'center',
		marginRight: 15,
		width: 20,
	},
	dot: {
		width: 10,
		height: 10,
		borderRadius: 5,
	},
	line: {
		width: 2,
		height: 20,
		backgroundColor: colors.border,
		marginVertical: 4,
	},
	times: {
		justifyContent: 'space-between',
		height: 54,
	},
	timeText: {
		color: colors.textSecondary,
		fontSize: 14,
	},
	emptyText: {
		color: colors.textSecondary,
		textAlign: 'center',
		marginTop: 50,
	},
});

export default TripListScreen;
