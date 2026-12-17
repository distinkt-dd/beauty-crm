import {
	getEmailError,
	getPasswordError,
	getPhoneError,
	normalizeEmail,
	normalizePhone,
} from '@/lib/auth/validation'

import { api } from './client'
import { ApiValidationError } from './errors'
import type { ApiClient, Validator } from './types'
import { createValidator, isPlainObject } from './validation'

export type AuthUser = {
	id: string
	email: string
	phone: string
	createdAt: string
}

export type LoginPayload = {
	email: string
	password: string
}

export type RegisterPayload = {
	email: string
	phone: string
	password: string
}

export type AuthResponse = {
	user: AuthUser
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

const validateUser = createValidator(isAuthUser, 'объект пользователя')

const validateAuthResponse: Validator<AuthResponse> = value => {
	if (!isPlainObject(value)) {
		throw new ApiValidationError('response', ['ответ должен быть объектом'])
	}

	return { user: validateUser(value.user) }
}

function parseLoginPayload(value: unknown): LoginPayload {
	if (!isPlainObject(value)) {
		throw new ApiValidationError('body', ['тело запроса должно быть объектом'])
	}

	const issues = [
		getEmailError(value.email),
		getPasswordError(value.password),
	].filter((issue): issue is string => issue !== null)

	if (issues.length > 0) {
		throw new ApiValidationError('body', issues)
	}

	return {
		email: normalizeEmail(value.email as string),
		password: value.password as string,
	}
}

function parseRegisterPayload(value: unknown): RegisterPayload {
	if (!isPlainObject(value)) {
		throw new ApiValidationError('body', ['тело запроса должно быть объектом'])
	}

	const issues = [
		getEmailError(value.email),
		getPhoneError(value.phone),
		getPasswordError(value.password),
	].filter((issue): issue is string => issue !== null)

	if (issues.length > 0) {
		throw new ApiValidationError('body', issues)
	}

	return {
		email: normalizeEmail(value.email as string),
		phone: normalizePhone(value.phone as string),
		password: value.password as string,
	}
}

export function createAuthApi(client: ApiClient = api) {
	return {
		register(payload: RegisterPayload) {
			return client.post<AuthUser, RegisterPayload>('/auth/register', payload, {
				validateBody: parseRegisterPayload,
				validateResponse: validateUser,
			})
		},
		login(payload: LoginPayload) {
			return client.post<AuthResponse, LoginPayload>('/auth/login', payload, {
				validateBody: parseLoginPayload,
				validateResponse: validateAuthResponse,
			})
		},
		refresh() {
			return client.post<AuthResponse, Record<string, never>>(
				'/auth/refresh',
				{},
				{
					validateResponse: validateAuthResponse,
				},
			)
		},
		logout() {
			return client.post<void, Record<string, never>>('/auth/logout', {})
		},
		me() {
			return client.get<AuthUser>('/auth/me', {
				validateResponse: validateUser,
			})
		},
	}
}

export const authApi = createAuthApi()
