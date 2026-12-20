import axios from 'axios'

export const getApiErrorMessage = (error: unknown): string | null => {
	if (!axios.isAxiosError(error)) return null

	const data = error.response?.data

	if (!data) return null

	if (typeof data === 'string' && data.trim()) {
		return data.trim()
	}

	if (Array.isArray(data.errors) && data.errors.length > 0) {
		return data.errors.join(', ')
	}

	if (typeof data.message === 'string' && data.message.trim()) {
		return data.message
	}

	if (Array.isArray(data.message) && data.message.length > 0) {
		return data.message.join(', ')
	}

	return null
}
