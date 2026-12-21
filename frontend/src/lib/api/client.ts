import { ApiError, ApiValidationError } from './errors'
import type {
	ApiClient,
	ApiClientConfig,
	BodyRequestOptions,
	HttpMethod,
	QueryParams,
	RequestOptions,
	Validator,
} from './types'
import {
	buildQueryString,
	isPlainObject,
	parseQuery,
	serializeBody,
	validatePath,
	validateWith,
} from './validation'

const DEFAULT_BASE_URL = 'http://localhost:3001'
const JSON_CONTENT_TYPE = /^application\/(?:[\w.+-]+\+)?json\b/i
const UNSAFE_METHODS = new Set<HttpMethod>(['POST', 'PUT', 'PATCH', 'DELETE'])
const BODY_METHODS = new Set<HttpMethod>(['POST', 'PUT', 'PATCH'])

type InternalRequestConfig<TResponse> = {
	method: HttpMethod
	path: unknown
	query?: unknown
	validateQuery?: Validator<QueryParams>
	body?: unknown
	formData?: FormData
	validateBody?: Validator<unknown>
	validateResponse?: Validator<TResponse>
	headers?: HeadersInit
	signal?: AbortSignal
	credentials?: RequestCredentials
}

function normalizeBaseUrl(value: string): string {
	const trimmed = value.trim()
	if (trimmed === '/backend') return trimmed
	if (!trimmed) {
		throw new Error('Базовый URL API не может быть пустым')
	}

	let url: URL
	try {
		url = new URL(trimmed)
	} catch {
		throw new Error(`Некорректный базовый URL API: ${value}`)
	}

	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		throw new Error('Базовый URL API должен использовать http или https')
	}
	if (url.search || url.hash) {
		throw new Error('Базовый URL API не должен содержать query или hash')
	}

	return url.toString().replace(/\/+$/, '')
}

function isJsonContentType(value: string | null): boolean {
	return value !== null && JSON_CONTENT_TYPE.test(value.trim())
}

function isAbortError(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'name' in error &&
		(error as { name?: unknown }).name === 'AbortError'
	)
}

function extractErrorMessages(
	payload: unknown,
	fallbackText: string | null,
	status: number,
): string[] {
	if (isPlainObject(payload)) {
		const { message, error } = payload
		if (Array.isArray(message)) {
			const messages = message.filter(
				(item): item is string =>
					typeof item === 'string' && item.trim().length > 0,
			)
			if (messages.length > 0) {
				return messages
			}
		}
		if (typeof message === 'string' && message.trim()) {
			return [message]
		}
		if (typeof error === 'string' && error.trim()) {
			return [error]
		}
	}

	if (fallbackText?.trim()) {
		return [fallbackText.trim()]
	}

	return [`Ошибка запроса к API (HTTP ${status})`]
}

async function readErrorResponse(response: Response): Promise<{
	payload: unknown
	text: string | null
}> {
	if (response.status === 204 || response.status === 205) {
		return { payload: null, text: null }
	}

	let text: string | null = null
	try {
		text = await response.text()
	} catch {
		return { payload: null, text: null }
	}

	if (!text) {
		return { payload: null, text: null }
	}

	if (isJsonContentType(response.headers.get('content-type'))) {
		try {
			return { payload: JSON.parse(text), text }
		} catch {
			return { payload: text, text }
		}
	}

	return { payload: text, text }
}

async function readSuccessResponse(response: Response): Promise<unknown> {
	if (response.status === 204 || response.status === 205) {
		return undefined
	}

	const text = await response.text()
	if (!text) {
		return undefined
	}

	if (!isJsonContentType(response.headers.get('content-type'))) {
		throw new ApiError({
			kind: 'invalid-response',
			status: response.status,
			payload: text,
			messages: ['Сервер вернул ответ не в формате JSON'],
		})
	}

	try {
		return JSON.parse(text)
	} catch (error) {
		throw new ApiError({
			kind: 'invalid-response',
			status: response.status,
			payload: text,
			messages: ['Не удалось разобрать JSON-ответ сервера'],
			cause: error,
		})
	}
}

const AUTH_REFRESH_EXCLUDED_PATHS = new Set([
	'/auth/login',
	'/auth/register',
	'/auth/refresh',
	'/auth/logout',
])

type RefreshOutcome = 'refreshed' | 'unauthorized' | 'failed'

function redirectOnSessionExpired(): void {
	if (typeof window === 'undefined') {
		return
	}
	const { pathname, search } = window.location
	if (pathname === '/login' || pathname === '/register') {
		return
	}
	const next = `${pathname}${search}`
	window.location.replace(
		`/api/auth/session-expired?next=${encodeURIComponent(next)}`,
	)
}

export function createApiClient(config: ApiClientConfig = {}): ApiClient {
	const baseUrl = normalizeBaseUrl(
		config.baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_BASE_URL,
	)
	const defaultHeaders = config.headers
	const defaultCredentials = config.credentials ?? 'include'
	const fetchImpl: typeof fetch =
		config.fetch ??
		((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init))

	let refreshPromise: Promise<RefreshOutcome> | null = null

	async function send(
		url: string,
		init: RequestInit,
	): Promise<Response> {
		try {
			return await fetchImpl(url, init)
		} catch (error) {
			if (isAbortError(error)) {
				throw error
			}
			throw new ApiError({
				kind: 'network',
				messages: ['Не удалось выполнить запрос к серверу'],
				cause: error,
			})
		}
	}

	async function performRefresh(): Promise<RefreshOutcome> {
		if (!refreshPromise) {
			refreshPromise = (async (): Promise<RefreshOutcome> => {
				try {
					const response = await fetchImpl(`${baseUrl}/auth/refresh`, {
						method: 'POST',
						headers: {
							Accept: 'application/json',
							'Content-Type': 'application/json',
							'X-CSRF-Protection': '1',
						},
						body: '{}',
						credentials: defaultCredentials,
					})
					if (response.status === 401) {
						return 'unauthorized'
					}
					return response.ok ? 'refreshed' : 'failed'
				} catch {
					return 'failed'
				} finally {
					refreshPromise = null
				}
			})()
		}

		return refreshPromise
	}

	function shouldAttemptRefresh(
		path: string,
		credentials: RequestCredentials,
	): boolean {
		if (typeof window === 'undefined' || credentials === 'omit') {
			return false
		}
		return !AUTH_REFRESH_EXCLUDED_PATHS.has(path)
	}

	async function request<TResponse>(
		requestConfig: InternalRequestConfig<TResponse>,
	): Promise<TResponse> {
		const { method } = requestConfig
		const path = validatePath(requestConfig.path)
		const query = parseQuery(requestConfig.query, requestConfig.validateQuery)
		const search = buildQueryString(query)

		const hasBody = BODY_METHODS.has(method)
		const isFormData = requestConfig.formData !== undefined
		if (!hasBody && (requestConfig.body !== undefined || isFormData)) {
			throw new ApiValidationError('body', [
				`метод ${method} не поддерживает тело запроса`,
			])
		}

		const body = !hasBody
			? undefined
			: isFormData
				? requestConfig.formData
				: serializeBody(requestConfig.body, requestConfig.validateBody)

		const headers = new Headers(defaultHeaders)
		if (requestConfig.headers) {
			new Headers(requestConfig.headers).forEach((value, key) => {
				headers.set(key, value)
			})
		}
		headers.set('Accept', 'application/json')
		if (hasBody && !isFormData) {
			headers.set('Content-Type', 'application/json')
		}
		if (UNSAFE_METHODS.has(method)) {
			headers.set('X-CSRF-Protection', '1')
		}

		const credentials = requestConfig.credentials ?? defaultCredentials
		const init: RequestInit = {
			method,
			headers,
			credentials,
			signal: requestConfig.signal,
		}
		if (body !== undefined) {
			init.body = body
		}

		const requestUrl = `${baseUrl}${path}${search}`
		let response = await send(requestUrl, init)

		if (response.status === 401 && shouldAttemptRefresh(path, credentials)) {
			const outcome = await performRefresh()
			if (outcome === 'refreshed') {
				response = await send(requestUrl, init)
				if (response.status === 401) {
					redirectOnSessionExpired()
				}
			} else if (outcome === 'unauthorized') {
				redirectOnSessionExpired()
			}
		}

		if (!response.ok) {
			const { payload, text } = await readErrorResponse(response)
			throw new ApiError({
				kind: 'http',
				status: response.status,
				payload,
				messages: extractErrorMessages(payload, text, response.status),
			})
		}

		const payload = await readSuccessResponse(response)
		if (!requestConfig.validateResponse) {
			return payload as TResponse
		}
		if (payload === undefined) {
			throw new ApiValidationError('response', ['ответ сервера пустой'])
		}

		return validateWith(requestConfig.validateResponse, payload, 'response')
	}

	return {
		get<TResponse = unknown>(
			path: string,
			options: RequestOptions<TResponse> = {},
		) {
			return request<TResponse>({
				method: 'GET',
				path,
				query: options.query,
				validateQuery: options.validateQuery,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
		post<TResponse = unknown, TBody = unknown>(
			path: string,
			body: TBody,
			options: BodyRequestOptions<TResponse, TBody> = {},
		) {
			return request<TResponse>({
				method: 'POST',
				path,
				body,
				query: options.query,
				validateQuery: options.validateQuery,
				validateBody: options.validateBody,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
		postForm<TResponse = unknown>(
			path: string,
			formData: FormData,
			options: RequestOptions<TResponse> = {},
		) {
			return request<TResponse>({
				method: 'POST',
				path,
				formData,
				query: options.query,
				validateQuery: options.validateQuery,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
		put<TResponse = unknown, TBody = unknown>(
			path: string,
			body: TBody,
			options: BodyRequestOptions<TResponse, TBody> = {},
		) {
			return request<TResponse>({
				method: 'PUT',
				path,
				body,
				query: options.query,
				validateQuery: options.validateQuery,
				validateBody: options.validateBody,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
		patch<TResponse = unknown, TBody = unknown>(
			path: string,
			body: TBody,
			options: BodyRequestOptions<TResponse, TBody> = {},
		) {
			return request<TResponse>({
				method: 'PATCH',
				path,
				body,
				query: options.query,
				validateQuery: options.validateQuery,
				validateBody: options.validateBody,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
		delete<TResponse = void>(
			path: string,
			options: RequestOptions<TResponse> = {},
		) {
			return request<TResponse>({
				method: 'DELETE',
				path,
				query: options.query,
				validateQuery: options.validateQuery,
				validateResponse: options.validateResponse,
				headers: options.headers,
				signal: options.signal,
				credentials: options.credentials,
			})
		},
	}
}

export const api = createApiClient()
