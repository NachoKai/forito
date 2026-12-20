import axios, { InternalAxiosRequestConfig } from 'axios'

import { isDev } from '../utils/checkIsDev'
import { getUserLocalStorage } from '../utils/getUserLocalStorage'

const getBaseURL = () => {
	if (isDev) {
		return 'http://localhost:5000/api'
	}
	const serverUrl = process.env.REACT_APP_SERVER_URL || ''

	// Remove trailing slash if present, then add /api
	return `${serverUrl.replace(/\/$/, '')}/api`
}

export const api = axios.create({
	baseURL: getBaseURL(),
	timeout: 20_000,
})

api.interceptors.request.use(
	(config: InternalAxiosRequestConfig) => {
		// Read the token on every request so login/logout take effect without a page reload
		const { token } = getUserLocalStorage()

		if (token) {
			config.headers.authorization = `Bearer ${token}`
		}

		return Promise.resolve(config)
	},
	error => Promise.reject(error)
)
