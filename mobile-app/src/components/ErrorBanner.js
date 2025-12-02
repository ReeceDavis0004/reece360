import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';

const ErrorBanner = ({ message, onDismiss, visible }) => {
	const translateY = useRef(new Animated.Value(-100)).current;

	useEffect(() => {
		if (visible) {
			Animated.spring(translateY, {
				toValue: 0,
				useNativeDriver: true,
				speed: 12,
				bounciness: 8,
			}).start();

			// Auto dismiss after 4 seconds
			const timer = setTimeout(() => {
				dismiss();
			}, 4000);
			return () => clearTimeout(timer);
		} else {
			dismiss();
		}
	}, [visible]);

	const dismiss = () => {
		Animated.timing(translateY, {
			toValue: -100,
			duration: 300,
			useNativeDriver: true,
		}).start(() => {
			if (visible && onDismiss) onDismiss();
		});
	};

	if (!visible && translateY._value === -100) return null;

	return (
		<Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
			<View style={styles.content}>
				<Text style={styles.text}>{message}</Text>
				<TouchableOpacity onPress={dismiss}>
					<Text style={styles.dismiss}>✕</Text>
				</TouchableOpacity>
			</View>
		</Animated.View>
	);
};

const styles = StyleSheet.create({
	container: {
		position: 'absolute',
		top: 50, // Below status bar
		left: 20,
		right: 20,
		backgroundColor: colors.error,
		borderRadius: 12,
		zIndex: 9999,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 8,
	},
	content: {
		padding: 15,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	text: {
		color: '#FFF',
		fontSize: 14,
		fontWeight: '600',
		flex: 1,
		marginRight: 10,
	},
	dismiss: {
		color: 'rgba(255,255,255,0.8)',
		fontSize: 18,
		fontWeight: 'bold',
	},
});

export default ErrorBanner;
