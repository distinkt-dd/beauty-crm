'use client'

import { ApiError, ApiValidationError, type AuthUser } from '@/lib/api'

import { authSession } from './session'
import {
	getEmailError,
	getPasswordConfirmError,
	getPasswordError,
	getPhoneError,
	normalizeEmail,
	normalizePhone,
} from './validation'

export type AuthField = 'email' | 'phone' | 'password' | 'passwordConfirm'

export type AuthFormState = {
	status: 'idle' | 'success' | 'error'
	message: string | null
	fieldErrors: Partial<Record<AuthField, string>>
	user: AuthUser | null
}

export const initialAuthFormState: AuthFormState = {
	status: 'idle',
	message: null,
	fieldErrors: {},
	user: null,
}

function collectFieldErrors(
	entries: Array<[AuthField, string | null]>,
): Partial<Record<AuthField, string>> {
	const fieldErrors: Partial<Record<AuthField, string>> = {}
	for (const [field, error] of entries) {
		if (error) {
			fieldErrors[field] = error
		}
	}
	return fieldErrors
}

function validationErrorState(
	fieldErrors: Partial<Record<AuthField, string>>,
): AuthFormState {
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
	const rawEmail = formData.get('email')
	const rawPassword = formData.get('password')
	const fieldErrors = collectFieldErrors([
		['email', getEmailError(rawEmail)],
		['password', getPasswordError(rawPassword)],
	])

	if (Object.keys(fieldErrors).length > 0) {
		return validationErrorState(fieldErrors)
	}

	try {
		const user = await authSession.login({
			email: normalizeEmail(rawEmail as string),
			password: rawPassword as string,
		})
		return { status: 'success', message: null, fieldErrors: {}, user }
	} catch (error) {
		return errorState(error)
	}
}

export async function registerAction(
	_previousState: AuthFormState,
	formData: FormData,
): Promise<AuthFormState> {
	const rawEmail = formData.get('email')
	const rawPhone = formData.get('phone')
	const rawPassword = formData.get('password')
	const rawPasswordConfirm = formData.get('passwordConfirm')
	const passwordConfirmError =
		typeof rawPassword === 'string'
			? getPasswordConfirmError(rawPassword, rawPasswordConfirm)
			: null
	const fieldErrors = collectFieldErrors([
		['email', getEmailError(rawEmail)],
		['phone', getPhoneError(rawPhone)],
		['password', getPasswordError(rawPassword)],
		['passwordConfirm', passwordConfirmError],
	])

	if (Object.keys(fieldErrors).length > 0) {
		return validationErrorState(fieldErrors)
	}

	try {
		const user = await authSession.register({
			email: normalizeEmail(rawEmail as string),
			phone: normalizePhone(rawPhone as string),
			password: rawPassword as string,
		})
		return {
			status: 'success',
			message: 'Аккаунт создан. Войдите в аккаунт.',
			fieldErrors: {},
			user,
		}
	} catch (error) {
		return errorState(error)
	}
}
