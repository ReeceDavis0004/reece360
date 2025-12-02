export const groupLocationPointsIntoTrips = (points) => {
	if (!points || points.length === 0) return [];

	const trips = [];
	let currentTrip = [points[0]];
	const TIME_GAP_THRESHOLD = 10 * 60 * 1000; // 10 minutes in milliseconds

	for (let i = 1; i < points.length; i++) {
		const prevPoint = points[i - 1];
		const currentPoint = points[i];

		const prevTime = new Date(prevPoint.timestamp).getTime();
		const currentTime = new Date(currentPoint.timestamp).getTime();

		// If gap is larger than threshold, start a new trip
		// Note: Points are usually sorted DESC from backend, so prevTime might be > currentTime
		// We should ensure we handle sorting or check absolute difference
		const timeDiff = Math.abs(prevTime - currentTime);

		if (timeDiff > TIME_GAP_THRESHOLD) {
			trips.push(currentTrip);
			currentTrip = [currentPoint];
		} else {
			currentTrip.push(currentPoint);
		}
	}
	trips.push(currentTrip);

	return trips.map(trip => {
		// Sort trip points by time ASC for correct path rendering
		const sortedPoints = trip.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
		const startTime = new Date(sortedPoints[0].timestamp);
		const endTime = new Date(sortedPoints[sortedPoints.length - 1].timestamp);
		const durationMs = endTime - startTime;
		const durationMinutes = Math.round(durationMs / 60000);

		return {
			id: startTime.getTime().toString(),
			points: sortedPoints,
			startTime,
			endTime,
			durationMinutes: durationMinutes < 1 ? 1 : durationMinutes,
			startLocation: sortedPoints[0],
			endLocation: sortedPoints[sortedPoints.length - 1],
		};
	});
};
