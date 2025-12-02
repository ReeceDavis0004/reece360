import React, { createContext, useState, useContext } from 'react';
import ErrorBanner from '../components/ErrorBanner';

const ErrorContext = createContext();

export const ErrorProvider = ({ children }) => {
	const [error, setError] = useState(null);
	const [visible, setVisible] = useState(false);

	const showError = (message) => {
		setError(message);
		setVisible(true);
	};

	const hideError = () => {
		setVisible(false);
		// Clear error text after animation finishes
		setTimeout(() => setError(null), 300);
	};

	return (
		<ErrorContext.Provider value={{ showError }}>
			{children}
			<ErrorBanner
				message={error}
				visible={visible}
				onDismiss={hideError}
			/>
		</ErrorContext.Provider>
	);
};

export const useError = () => useContext(ErrorContext);
