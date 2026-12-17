import type { ZodError, ZodType } from 'zod'

import {
	ApiValidationError,
	createValidator,
	isPlainObject,
	type Validator,
} from '@/lib/api'

import type {
	AuthFieldErrors,
	AuthResponse,
	AuthUser,
} from './types'

const PHONE_ALLOWED_CHARS = /^\+?[\d\s()-]+$/

export function normalizeEmail(value: string): string {
	return value.trim().toLowerCase()
}

export function normalizePhone(value: string): string {
	const trimmed = value.trim()
	if (!PHONE_ALLOWED_CHARS.test(trimmed)) {
		return trimmed
	}

	let digits = trimmed.replace(/\D/g, '')
	if (digits.length === 11 && digits.startsWith('8')) {
		digits = `7${digits.slice(1)}`
	} else if (digits.length === 10) {
		digits = `7${digits}`
	}

	return `+${digits}`
}

export function getAuthFieldErrors(error: ZodError): AuthFieldErrors {
	const fieldErrors: AuthFieldErrors = {}
	for (const issue of error.issues) {
		const field = issue.path[0]
		if (
			field === 'email' ||
			field === 'phone' ||
			field === 'password' ||
			field === 'passwordConfirm'
		) {
			if (!fieldErrors[field]) {
				fieldErrors[field] = issue.message
			}
		}
	}
	return fieldErrors
}

export function parseBody<T>(schema: ZodType<T>, value: unknown): T {
	const result = schema.safeParse(value)
	if (!result.success) {
		throw new ApiValidationError(
			'body',
			result.error.issues.map(issue => issue.message),
		)
	}
	return result.data
}

function isAuthUser(value: unknown): value is AuthUser {
	if (!isPlainObject(value)) {
		return false
	}

	return (
		typeof value.id === 'string' &&
		value.id.length > 0 &&
		typeof value.email === 'string' &&
		typeof value.phone === 'string' &&
		typeof value.createdAt === 'string' &&
		!Number.isNaN(Date.parse(value.createdAt))
	)
}

export const validateAuthUser = createValidator(
	isAuthUser,
	'объект пользователя',
)

export const validateAuthResponse: Validator<AuthResponse> = value => {
	if (!isPlainObject(value)) {
		throw new ApiValidationError('response', ['ответ должен быть объектом'])
	}

	return { user: validateAuthUser(value.user) }
}
