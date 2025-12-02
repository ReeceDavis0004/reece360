import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { fetchHistory } from '../services/api';

const HistoryScreen = ({ route }) => {
	const { userId } = route.params;
	const [history, setHistory] = useState([]);
	const mapRef = React.useRef(null);

	useEffect(() => {
		loadHistory();
	}, []);

	const loadHistory = async () => {
		const data = await fetchHistory(userId);
		// Convert string timestamps and ensure numbers
		const formattedData = data.map(point => ({
			...point,
			latitude: parseFloat(point.latitude),
			longitude: parseFloat(point.longitude),
			battery_level: parseInt(point.battery_level, 10),
		}));
		setHistory(formattedData);

		if (formattedData.length > 0 && mapRef.current) {
			mapRef.current.animateToRegion({
				latitude: formattedData[0].latitude,
				longitude: formattedData[0].longitude,
				latitudeDelta: 0.05,
				longitudeDelta: 0.05,
			}, 1000);
		}
	};

	const coordinates = history.map(point => ({
		latitude: point.latitude,
		longitude: point.longitude,
	}));

	return (
		<View style={styles.container}>
			<MapView
				ref={mapRef}
				style={styles.map}
				initialRegion={{
					latitude: 37.78825,
					longitude: -122.4324,
					latitudeDelta: 0.0922,
					longitudeDelta: 0.0421,
				}}
			>
				<Polyline
					coordinates={coordinates}
					strokeColor="#000"
					strokeWidth={3}
				/>
				{history.map((point, index) => (
					<Marker
						key={index}
						coordinate={{ latitude: point.latitude, longitude: point.longitude }}
						title={`Battery: ${point.battery_level}%`}
						description={new Date(point.timestamp).toLocaleString()}
					/>
				))}
			</MapView>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	map: {
		flex: 1,
	},
});

export default HistoryScreen;
