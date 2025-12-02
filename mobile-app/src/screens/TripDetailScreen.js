import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { colors } from '../theme/colors';

const TripDetailScreen = ({ route }) => {
	const { trip } = route.params;
	const startTime = new Date(trip.startTime);
	const endTime = new Date(trip.endTime);
	const { points, durationMinutes } = trip;

	const coordinates = points.map(point => ({
		latitude: parseFloat(point.latitude),
		longitude: parseFloat(point.longitude),
	}));

	const initialRegion = {
		latitude: coordinates[0].latitude,
		longitude: coordinates[0].longitude,
		latitudeDelta: 0.01,
		longitudeDelta: 0.01,
	};

	return (
		<View style={styles.container}>
			<MapView
				style={styles.map}
				initialRegion={initialRegion}
				userInterfaceStyle="dark"
			>
				<Polyline
					coordinates={coordinates}
					strokeColor={colors.primary}
					strokeWidth={4}
				/>
				<Marker
					coordinate={coordinates[0]}
					title="Start"
					pinColor={colors.success}
				/>
				<Marker
					coordinate={coordinates[coordinates.length - 1]}
					title="End"
					pinColor={colors.error}
				/>
			</MapView>
			<View style={styles.infoCard}>
				<Text style={styles.title}>Trip Details</Text>
				<View style={styles.row}>
					<Text style={styles.label}>Start:</Text>
					<Text style={styles.value}>{new Date(startTime).toLocaleTimeString()}</Text>
				</View>
				<View style={styles.row}>
					<Text style={styles.label}>End:</Text>
					<Text style={styles.value}>{new Date(endTime).toLocaleTimeString()}</Text>
				</View>
				<View style={styles.row}>
					<Text style={styles.label}>Duration:</Text>
					<Text style={styles.value}>{durationMinutes} min</Text>
				</View>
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
	infoCard: {
		backgroundColor: colors.surface,
		padding: 20,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
	},
	title: {
		color: colors.text,
		fontSize: 20,
		fontWeight: 'bold',
		marginBottom: 15,
	},
	row: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 10,
	},
	label: {
		color: colors.textSecondary,
		fontSize: 16,
	},
	value: {
		color: colors.text,
		fontSize: 16,
		fontWeight: '500',
	},
});

export default TripDetailScreen;
