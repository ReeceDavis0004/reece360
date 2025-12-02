export const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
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
};

const deg2rad = (deg) => {
	return deg * (Math.PI / 180);
};

export const formatDuration = (ms) => {
	const minutes = Math.floor(ms / 60000);
	const hours = Math.floor(minutes / 60);

	if (hours > 0) {
		return `${hours} hr ${minutes % 60} min`;
	}
	return `${minutes} min`;
};
