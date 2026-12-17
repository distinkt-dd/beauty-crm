import { ApiValidationError, type ApiValidationTarget } from './errors'
import type { QueryParams, QueryValue, Validator } from './types'

export function isPlainObject(
	value: unknown,
): value is Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false
	}

	const prototype = Object.getPrototypeOf(value)
	return prototype === Object.prototype || prototype === null
}

export function createValidator<T>(
	guard: (value: unknown) => value is T,
	expected: string,
): Validator<T> {
	return value => {
		if (!guard(value)) {
			throw new Error(`ожидался ${expected}`)
		}
		return value
	}
}

function toValidationError(
	target: ApiValidationTarget,
	error: unknown,
): ApiValidationError {
	if (error instanceof ApiValidationError) {
		return error.target === target
			? error
			: new ApiValidationError(target, error.issues)
	}

	const message = error instanceof Error ? error.message : String(error)
	return new ApiValidationError(target, [message || 'некорректное значение'])
}

export function validateWith<T>(
	validator: Validator<T> | undefined,
	value: unknown,
	target: ApiValidationTarget,
): T {
	if (!validator) {
		return value as T
	}

	try {
		return validator(value)
	} catch (error) {
		throw toValidationError(target, error)
	}
}

export function validatePath(path: unknown): string {
	if (typeof path !== 'string') {
		throw new ApiValidationError('path', ['путь должен быть строкой'])
	}

	const issues: string[] = []
	if (!path.startsWith('/')) {
		issues.push('путь должен начинаться с «/»')
	}
	if (path.startsWith('//')) {
		issues.push('путь не должен начинаться с «//»')
	}
	if (/[\s?#]/.test(path)) {
		issues.push('путь не должен содержать пробелы, «?» или «#»')
	}

	if (issues.length > 0) {
		throw new ApiValidationError('path', issues)
	}

	return path
}

function isQueryValue(value: unknown): value is QueryValue {
	if (value === null || value === undefined) {
		return true
	}

	if (typeof value === 'string' || typeof value === 'boolean') {
		return true
	}

	return typeof value === 'number' && Number.isFinite(value)
}

export function parseQuery(
	query: unknown,
	validator?: Validator<QueryParams>,
): QueryParams | undefined {
	if (query === undefined) {
		return undefined
	}

	const validated = validateWith(validator, query, 'query')
	if (!isPlainObject(validated)) {
		throw new ApiValidationError('query', ['query должен быть объектом'])
	}

	const issues: string[] = []
	const result: QueryParams = {}

	for (const [key, rawValue] of Object.entries(validated)) {
		if (!key) {
			issues.push('имя параметра не может быть пустым')
			continue
		}

		const values = Array.isArray(rawValue) ? rawValue : [rawValue]
		if (!values.every(isQueryValue)) {
			issues.push(`параметр «${key}» содержит недопустимое значение`)
			continue
		}

		const normalized = values as QueryValue[]
		result[key] = Array.isArray(rawValue)
			? normalized
			: (normalized[0] as QueryValue)
	}

	if (issues.length > 0) {
		throw new ApiValidationError('query', issues)
	}

	return result
}

export function buildQueryString(query: QueryParams | undefined): string {
	if (!query) {
		return ''
	}

	const params = new URLSearchParams()
	for (const [key, rawValue] of Object.entries(query)) {
		const values = Array.isArray(rawValue) ? rawValue : [rawValue]
		for (const value of values) {
			if (value === undefined || value === null) {
				continue
			}
			params.append(key, String(value))
		}
	}

	const search = params.toString()
	return search ? `?${search}` : ''
}

export function serializeBody(
	body: unknown,
	validator?: Validator<unknown>,
): string {
	if (body === undefined || body === null) {
		throw new ApiValidationError('body', ['тело запроса обязательно'])
	}

	const validated = validateWith(validator, body, 'body')
	if (validated === undefined || validated === null) {
		throw new ApiValidationError('body', ['тело запроса обязательно'])
	}

	try {
		const serialized = JSON.stringify(validated)
		if (serialized === undefined) {
			throw new Error('not serializable')
		}
		return serialized
	} catch {
		throw new ApiValidationError('body', [
			'тело запроса должно быть сериализуемо в JSON',
		])
	}
}
