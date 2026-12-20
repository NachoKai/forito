import React from 'react'
import userEvent from '@testing-library/user-event'

import { api } from '../api/api'
import Auth from '../components/Auth'
import { showError } from '../utils/showError'
import { render, screen, waitFor } from './test-utils'

jest.mock('../api/api', () => ({
	api: { post: jest.fn(), get: jest.fn(), patch: jest.fn() },
}))

jest.mock('../utils/showError', () => ({
	showError: jest.fn(),
}))

describe('Auth', () => {
	beforeEach(() => {
		jest.clearAllMocks()
		localStorage.clear()
	})

	test('Renders component Login sections', () => {
		render(<Auth />)
		const loginTitle = screen.getAllByText(/login/i)[0]
		const emailLabel = screen.getByText(/email/i)
		const emailInput = screen.getByRole('textbox', { name: /email/i })
		const passwordLabel = screen.getByText(/password/i)
		const passwordInput = screen.getByLabelText(/password/i)
		const loginButton = screen.getAllByRole('button', { name: /login/i })[0]
		const switchButton = screen.getByRole('button', {
			name: /don't have an account\? sign up/i,
		})

		expect(loginTitle).toBeInTheDocument()
		expect(emailLabel).toBeInTheDocument()
		expect(emailInput).toBeInTheDocument()
		expect(passwordLabel).toBeInTheDocument()
		expect(passwordInput).toBeInTheDocument()
		expect(loginButton).toBeInTheDocument()
		expect(switchButton).toBeInTheDocument()
	})

	test('Renders component Sign Up sections', async () => {
		render(<Auth />)
		const switchButton = screen.getByRole('button', {
			name: /don't have an account\? sign up/i,
		})

		await userEvent.click(switchButton)
		const signUpTitle = screen.getAllByText(/sign up/i)[0]
		const firstNameLabel = screen.getByText(/first name/i)
		const firstNameInput = screen.getByRole('textbox', { name: /first name/i })
		const lastNameLabel = screen.getByText(/last name/i)
		const lastNameInput = screen.getByRole('textbox', { name: /last name/i })
		const emailLabel = screen.getByText(/email/i)
		const emailInput = screen.getByRole('textbox', { name: /email/i })
		const passwordLabel = screen.getAllByText(/password/i)[0]
		const passwordInput = screen.getAllByLabelText(/password/i)[0]
		const repeatPasswordLabel = screen.getByText(/repeat password/i)
		const repeatPasswordInput = screen.getByLabelText(/repeat password/i)
		const signUpButton = screen.getByRole('button', { name: /sign up/i })
		const switchedButton = screen.getByRole('button', {
			name: /already have an account\? login/i,
		})

		expect(signUpTitle).toBeInTheDocument()
		expect(firstNameLabel).toBeInTheDocument()
		expect(firstNameInput).toBeInTheDocument()
		expect(lastNameLabel).toBeInTheDocument()
		expect(lastNameInput).toBeInTheDocument()
		expect(emailLabel).toBeInTheDocument()
		expect(emailInput).toBeInTheDocument()
		expect(passwordLabel).toBeInTheDocument()
		expect(passwordInput).toBeInTheDocument()
		expect(repeatPasswordLabel).toBeInTheDocument()
		expect(repeatPasswordInput).toBeInTheDocument()
		expect(signUpButton).toBeInTheDocument()
		expect(switchedButton).toBeInTheDocument()
	})

	test('Shows backend error message when login fails', async () => {
		api.post.mockRejectedValueOnce({
			isAxiosError: true,
			response: { data: { message: 'Invalid credentials.' } },
		})
		render(<Auth />)

		await userEvent.type(
			screen.getByRole('textbox', { name: /email/i }),
			'ana@example.com'
		)
		await userEvent.type(screen.getByLabelText(/password/i), 'secret1')
		await userEvent.click(screen.getAllByRole('button', { name: /login/i })[0])

		await waitFor(() => expect(showError).toHaveBeenCalledWith('Invalid credentials.'))
		expect(localStorage.getItem('forito-profile')).toBeNull()
	})

	test('Shows validation error when passwords do not match on sign up', async () => {
		render(<Auth />)

		await userEvent.click(
			screen.getByRole('button', { name: /don't have an account\? sign up/i })
		)
		await userEvent.type(screen.getByRole('textbox', { name: /first name/i }), 'Ana')
		await userEvent.type(
			screen.getByRole('textbox', { name: /email/i }),
			'ana@example.com'
		)
		await userEvent.type(screen.getAllByLabelText(/password/i)[0], 'secret1')
		await userEvent.type(screen.getByLabelText(/repeat password/i), 'secret2')
		await userEvent.click(screen.getByRole('button', { name: /sign up/i }))

		expect(await screen.findByText(/passwords don't match\./i)).toBeInTheDocument()
		expect(api.post).not.toHaveBeenCalled()
		expect(localStorage.getItem('forito-profile')).toBeNull()
	})
})
