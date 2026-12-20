import { Button, Flex, HStack, Stack, Text, useBoolean } from '@chakra-ui/react'
import { FaEye, FaEyeSlash } from 'react-icons/fa'
import { FormEvent, useState } from 'react'

import { useLogin, useSignup } from '../hooks/data/auth'
import { getApiErrorMessage } from '../utils/getApiErrorMessage'
import { showError } from '../utils/showError'
import { FormInput } from './common/FormInput'

const Auth = () => {
	const [isSignup, setIsSignup] = useBoolean()
	const [showPassword, setShowPassword] = useBoolean()
	const [showRepeatPassword, setShowRepeatPassword] = useBoolean()
	const [confirmPasswordError, setConfirmPasswordError] = useState('')
	const { mutateAsync: login, isLoading: isLoginLoading } = useLogin()
	const { mutateAsync: signup, isLoading: isSignupLoading } = useSignup()
	const isLoading = isLoginLoading || isSignupLoading

	const handleAuthSuccess = () => {
		// Full navigation so every component picks up the new session from localStorage
		window.location.replace('/posts')
	}

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		e.stopPropagation()

		const formData = new FormData(e.currentTarget)
		const getField = (name: string) => String(formData.get(name) ?? '')

		if (isSignup) {
			const password = getField('password')
			const confirmPassword = getField('confirmPassword')

			if (password !== confirmPassword) {
				setConfirmPasswordError("Passwords don't match.")

				return
			}

			setConfirmPasswordError('')

			try {
				await signup({
					firstName: getField('firstName'),
					lastName: getField('lastName'),
					email: getField('email'),
					password,
					confirmPassword,
				})
				handleAuthSuccess()
			} catch (err) {
				console.error(err)
				showError(
					getApiErrorMessage(err) ||
						'Something went wrong when trying to sign up. Please try again.'
				)
			}
		} else {
			try {
				await login({
					email: getField('email'),
					password: getField('password'),
				})
				handleAuthSuccess()
			} catch (err) {
				console.error(err)
				showError(
					getApiErrorMessage(err) ||
						'Something went wrong when trying to log in. Please try again.'
				)
			}
		}
	}

	return (
		<Stack
			align='center'
			justify='flex-start'
			minH='100vh'
			px={{ sm: '4', md: '10', lg: '16', xl: '24' }}
			py={{ sm: '4', md: '6', lg: '8', xl: '8' }}
		>
			<Stack
				bg='primary_100_600'
				borderRadius='24px'
				className='container'
				maxW='500px'
				minW='320px'
				p={{ sm: '6', md: '8', lg: '8', xl: '8' }}
				spacing='4'
				w='100%'
			>
				<Text fontSize='xl' fontWeight='bold'>
					{isSignup ? 'Sign Up' : 'Login'}
				</Text>
				<form onSubmit={handleSubmit}>
					<Stack spacing='4'>
						{isSignup && (
							<HStack spacing='4'>
								<FormInput
									autoFocus
									isRequired
									autoComplete='given-name'
									dataCy='auth-first-name'
									label='First Name'
									maxLength={25}
									minLength={2}
									name='firstName'
									tooltip='Required'
								/>
								<FormInput
									autoComplete='family-name'
									dataCy='auth-last-name'
									label='Last Name'
									maxLength={25}
									name='lastName'
								/>
							</HStack>
						)}
						<FormInput
							isRequired
							autoComplete='email'
							dataCy='auth-email'
							label='Email'
							maxLength={35}
							minLength={7}
							name='email'
							tooltip='Required'
							type='email'
						/>
						<FormInput
							isRequired
							autoComplete={isSignup ? 'new-password' : 'current-password'}
							dataCy='auth-password'
							errorBorderColor='red.300'
							label='Password'
							maxLength={35}
							minLength={6}
							name='password'
							rightIcon={
								(showPassword ? (
									<FaEyeSlash onClick={setShowPassword.toggle} />
								) : (
									<FaEye onClick={setShowPassword.toggle} />
								)) as JSX.Element
							}
							tooltip='Required'
							type={showPassword ? 'text' : 'password'}
						/>
						{isSignup && (
							<FormInput
								isRequired
								autoComplete='new-password'
								dataCy='auth-confirm-password'
								errorBorderColor='red.300'
								label='Repeat Password'
								maxLength={35}
								minLength={6}
								name='confirmPassword'
								rightIcon={
									(showRepeatPassword ? (
										<FaEyeSlash onClick={setShowRepeatPassword.toggle} />
									) : (
										<FaEye onClick={setShowRepeatPassword.toggle} />
									)) as JSX.Element
								}
								tooltip='Required'
								type={showRepeatPassword ? 'text' : 'password'}
								validation={confirmPasswordError}
								onChange={() => confirmPasswordError && setConfirmPasswordError('')}
							/>
						)}
						<Button
							className='button'
							data-cy='auth-login-signup-button'
							isDisabled={isLoading}
							isLoading={isLoading}
							loadingText='Loading...'
							type='submit'
							variant='solid'
						>
							{isSignup ? 'Sign Up' : 'Login'}
						</Button>
					</Stack>
				</form>

				<Flex justify='flex-end'>
					<Button
						size='sm'
						variant='ghost'
						onClick={() => {
							setConfirmPasswordError('')
							setIsSignup.toggle()
						}}
					>
						{isSignup
							? 'Already have an account? Login'
							: "Don't have an account? Sign up"}
					</Button>
				</Flex>
			</Stack>
		</Stack>
	)
}

export default Auth
