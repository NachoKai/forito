import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
	addNotification,
	getNotifications,
	getUser,
	login,
	signup,
	updateBirthday,
	updateEmail,
	updateName,
	updateNotifications,
} from '../../clients/userClients'
import { NotificationI } from '../../types'
import { showError } from '../../utils/showError'

interface LoginFormData {
	email: string
	password: string
}

interface SignupFormData {
	firstName: string
	lastName: string
	email: string
	password: string
	confirmPassword: string
}

interface UpdateNameParams {
	userId: string
	firstName: string
	lastName: string
}

interface UpdateEmailParams {
	userId: string
	email: string
}

interface UpdateBirthdayParams {
	userId: string
	birthday: string
}

interface AddNotificationParams {
	userId: string
	notification: NotificationI
}

interface UpdateNotificationsParams {
	userId: string
	notifications: NotificationI[]
}

interface AuthProfile {
	result?: unknown
	data?: AuthProfile
	token?: string
}

// The API may return the auth payload flat ({ result, token }) or wrapped in
// { data: { result, token } }. Normalize both shapes before storing the profile.
const getAuthProfile = (data: AuthProfile): AuthProfile => {
	if (data?.result) return data
	if (data?.data?.result) return data.data

	return data
}

export const useLogin = () => {
	return useMutation({
		mutationFn: async (formData: LoginFormData) => {
			const { data } = await login(formData)

			localStorage.setItem('forito-profile', JSON.stringify({ ...getAuthProfile(data) }))
		},
	})
}

export const useLogout = () => {
	return useMutation({
		mutationFn: async () => {
			try {
				localStorage.removeItem('forito-profile')
				localStorage.removeItem('forito-theme')
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onError: () => {
			showError('Something went wrong when trying to log out. Please try again.')
		},
	})
}

export const useSignup = () => {
	return useMutation({
		mutationFn: async (formData: SignupFormData) => {
			const { data } = await signup(formData)

			localStorage.setItem('forito-profile', JSON.stringify({ ...getAuthProfile(data) }))
		},
	})
}

export const useGetUser = (id: string) => {
	const getUserQuery = useQuery({
		queryKey: ['getUserQuery'],
		queryFn: async () => {
			try {
				const { data } = await getUser(id)

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!id,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError('Something went wrong when trying to get user. Please try again.')
		},
	})

	return {
		...getUserQuery,
		user: getUserQuery?.data,
	}
}

export const useUpdateUserName = () => {
	return useMutation({
		mutationFn: async ({ userId, firstName, lastName }: UpdateNameParams) => {
			try {
				const { data } = await updateName(userId, { firstName, lastName })
				const profile = JSON.parse(localStorage.getItem('forito-profile') || '{}')

				profile.result.name = lastName ? `${firstName} ${lastName}` : firstName
				localStorage.setItem('forito-profile', JSON.stringify({ ...profile }))

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onError: () => {
			showError('Something went wrong when trying to update your name. Please try again.')
		},
	})
}

export const useUpdateUserEmail = () => {
	return useMutation({
		mutationFn: async ({ userId, email }: UpdateEmailParams) => {
			try {
				const { data } = await updateEmail(userId, { email })
				const profile = JSON.parse(localStorage.getItem('forito-profile') || '{}')

				profile.result.email = email
				localStorage.setItem('forito-profile', JSON.stringify({ ...profile }))

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onError: () => {
			showError(
				'Something went wrong when trying to update your email. Please try again.'
			)
		},
	})
}

export const useUpdateUserBirthday = () => {
	return useMutation({
		mutationFn: async ({ userId, birthday }: UpdateBirthdayParams) => {
			try {
				const { data } = await updateBirthday(userId, { birthday })
				const profile = JSON.parse(localStorage.getItem('forito-profile') || '{}')

				profile.result.birthday = birthday
				localStorage.setItem('forito-profile', JSON.stringify({ ...profile }))

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onError: () => {
			showError(
				'Something went wrong when trying to update your birthday. Please try again.'
			)
		},
	})
}

export const useNotifications = (userId: string) => {
	const notificationsQuery = useQuery({
		queryKey: ['notificationsQuery', userId],
		queryFn: async () => {
			try {
				const { data } = await getNotifications(userId)

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!userId,
		staleTime: 5 * 60 * 1000,
		// Poll so likes/comments from other users show up without reloading the page.
		refetchInterval: 30 * 1000,
		onError: () => {
			showError(
				'Something went wrong when trying to get notifications. Please try again.'
			)
		},
	})
	const notifications: NotificationI[] = Array.isArray(notificationsQuery?.data)
		? notificationsQuery.data
		: []

	return {
		...notificationsQuery,
		notifications: notificationsQuery?.data,
		count: notifications.length,
		readCount: notifications.filter(notification => notification.read).length,
		notReadCount: notifications.filter(notification => !notification.read).length,
	}
}

export const useAddNotification = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async ({ userId, notification }: AddNotificationParams) => {
			try {
				const { data } = await addNotification(userId, notification)

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async () => {
			await queryClient.refetchQueries({ queryKey: ['notificationsQuery'] })
		},
		onError: () => {
			showError('Something went wrong when trying to add notification. Please try again.')
		},
	})
}

export const useUpdateNotifications = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async ({ userId, notifications }: UpdateNotificationsParams) => {
			try {
				const { data } = await updateNotifications(userId, notifications)

				return data
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async () => {
			await queryClient.refetchQueries({ queryKey: ['notificationsQuery'] })
		},
		onError: () => {
			showError(
				'Something went wrong when trying to update notifications. Please try again.'
			)
		},
	})
}
