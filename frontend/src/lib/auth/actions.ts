'use client'

import { ApiError, ApiValidationError } from '@/lib/api'

import { loginSchema, registerFormSchema } from './schemas'
import { authSession } from './session'
import type { AuthFieldErrors, AuthFormState } from './types'
import { getAuthFieldErrors } from './validation'

export const initialAuthFormState: AuthFormState = {
	status: 'idle',
	message: null,
	fieldErrors: {},
	user: null,
}

function validationErrorState(fieldErrors: AuthFieldErrors): AuthFormState {
	return {
		status: 'error',
		message: 'Проверьте правильность заполнения полей',
		fieldErrors,
		user: null,
	}
}

function errorState(error: unknown): AuthFormState {
	let message = 'Не удалось выполнить запрос. Попробуйте позже.'
	if (error instanceof ApiValidationError) {
		message = error.issues.join(' ')
	} else if (error instanceof ApiError) {
		message = error.messages.join(' ')
	}

	return { status: 'error', message, fieldErrors: {}, user: null }
}

export async function loginAction(
	_previousState: AuthFormState,
	formData: FormData,
): Promise<AuthFormState> {
	const parsed = loginSchema.safeParse({
		email: formData.get('email'),
		password: formData.get('password'),
	})

	if (!parsed.success) {
		return validationErrorState(getAuthFieldErrors(parsed.error))
	}

	try {
		const user = await authSession.login(parsed.data)
		return {
			status: 'success',
			message: 'Вы вошли в аккаунт.',
			fieldErrors: {},
			user,
		}
	} catch (error) {
		return errorState(error)
	}
}

export async function registerAction(
	_previousState: AuthFormState,
	formData: FormData,
): Promise<AuthFormState> {
	const parsed = registerFormSchema.safeParse({
		email: formData.get('email'),
		phone: formData.get('phone'),
		password: formData.get('password'),
		passwordConfirm: formData.get('passwordConfirm'),
	})

	if (!parsed.success) {
		return validationErrorState(getAuthFieldErrors(parsed.error))
	}

	try {
		await authSession.register({
			email: parsed.data.email,
			phone: parsed.data.phone,
			password: parsed.data.password,
		})
		const user = await authSession.login({
			email: parsed.data.email,
			password: parsed.data.password,
		})
		return {
			status: 'success',
			message: 'Аккаунт создан. Настройте профиль.',
			fieldErrors: {},
			user,
		}
	} catch (error) {
		return errorState(error)
	}
}
