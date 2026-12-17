import { api, type ApiClient } from '@/lib/api'

import { loginSchema, registerSchema } from './schemas'
import type {
	AuthResponse,
	AuthUser,
	LoginPayload,
	RegisterPayload,
} from './types'
import {
	parseBody,
	validateAuthResponse,
	validateAuthUser,
} from './validation'

function parseLoginPayload(value: unknown): LoginPayload {
	return parseBody(loginSchema, value)
}

function parseRegisterPayload(value: unknown): RegisterPayload {
	return parseBody(registerSchema, value)
}

export function createAuthApi(client: ApiClient = api) {
	return {
		register(payload: RegisterPayload) {
			return client.post<AuthUser, RegisterPayload>('/auth/register', payload, {
				validateBody: parseRegisterPayload,
				validateResponse: validateAuthUser,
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
				validateResponse: validateAuthUser,
			})
		},
	}
}

export const authApi = createAuthApi()
