const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class ApiError extends Error {
	constructor(message, status) {
		super(message);
		this.status = status;
	}
}

// Global handler for auth errors - will be set by AuthProvider
let onAuthError = null;

export const setAuthErrorHandler = (handler) => {
	onAuthError = handler;
};

const handleResponse = async (response) => {
	if (!response.ok) {
		const error = await response.json();

		// Check for authentication error
		if (error.detail === 'Could not validate credentials' && onAuthError) {
			onAuthError();
		}

		// Preserve the full error structure for proper handling
		const apiError = new ApiError(JSON.stringify(error), response.status);
		throw apiError;
	}

	if (response.status === 204) {
		return null;
	}

	return response.json();
};

export const api = {
	async get(endpoint, token) {
		const response = await fetch(`${API_URL}${endpoint}`, {
			headers: {
				'Authorization': `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});

		return handleResponse(response);
	},

	async post(endpoint, data, token) {
		const response = await fetch(`${API_URL}${endpoint}`, {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(data),
		});

		return handleResponse(response);
	},

	async put(endpoint, data, token) {
		const response = await fetch(`${API_URL}${endpoint}`, {
			method: 'PUT',
			headers: {
				'Authorization': `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(data),
		});

		return handleResponse(response);
	},

	async delete(endpoint, token) {
		const response = await fetch(`${API_URL}${endpoint}`, {
			method: 'DELETE',
			headers: {
				'Authorization': `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});

		return handleResponse(response);
	},

	async patch(endpoint, data, token) {
		const response = await fetch(`${API_URL}${endpoint}`, {
			method: 'PATCH',
			headers: {
				'Authorization': `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(data),
		});

		return handleResponse(response);
	},
};
