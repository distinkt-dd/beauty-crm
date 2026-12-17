'use client'

import { ApiError } from '@/lib/api'

import { authApi } from './client'
import type {
	AuthUser,
	LoginPayload,
	RegisterPayload,
} from './types'

let currentUser: AuthUser | null = null
let refreshPromise: Promise<AuthUser> | null = null

function isUnauthorizedError(error: unknown): boolean {
	return error instanceof ApiError && error.kind === 'http' && error.status === 401
}

export function getCachedUser(): AuthUser | null {
	return currentUser
}

export function clearSession(): void {
	currentUser = null
}

export async function register(payload: RegisterPayload): Promise<AuthUser> {
	return authApi.register(payload)
}

export async function login(payload: LoginPayload): Promise<AuthUser> {
	const { user } = await authApi.login(payload)
	currentUser = user
	return user
}

export async function getCurrentUser(): Promise<AuthUser> {
	const user = await authApi.me()
	currentUser = user
	return user
}

export function refreshSession(): Promise<AuthUser> {
	if (!refreshPromise) {
		refreshPromise = authApi
			.refresh()
			.then(({ user }) => {
				currentUser = user
				return user
			})
			.catch(error => {
				if (isUnauthorizedError(error)) {
					currentUser = null
				}
				throw error
			})
			.finally(() => {
				refreshPromise = null
			})
	}

	return refreshPromise
}

export async function restoreSession(): Promise<AuthUser | null> {
	try {
		return await getCurrentUser()
	} catch (error) {
		if (!isUnauthorizedError(error)) {
			throw error
		}
	}

	try {
		return await refreshSession()
	} catch (error) {
		if (isUnauthorizedError(error)) {
			return null
		}
		throw error
	}
}

export async function logout(): Promise<void> {
	try {
		await authApi.logout()
	} finally {
		currentUser = null
	}
}

export async function withTokenRefresh<T>(
	request: () => Promise<T>,
): Promise<T> {
	try {
		return await request()
	} catch (error) {
		if (!isUnauthorizedError(error)) {
			throw error
		}

		await refreshSession()
		return request()
	}
}

export const authSession = {
	getCachedUser,
	clear: clearSession,
	register,
	login,
	getCurrentUser,
	refresh: refreshSession,
	restore: restoreSession,
	logout,
	withRefresh: withTokenRefresh,
}
