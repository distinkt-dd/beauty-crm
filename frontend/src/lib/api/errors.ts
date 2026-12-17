export type ApiValidationTarget = 'path' | 'query' | 'body' | 'response'

export class ApiValidationError extends Error {
	readonly target: ApiValidationTarget
	readonly issues: string[]

	constructor(target: ApiValidationTarget, issues: string[]) {
		super(`Некорректные данные (${target}): ${issues.join('; ')}`)
		this.name = 'ApiValidationError'
		this.target = target
		this.issues = issues
	}
}

export type ApiErrorKind = 'http' | 'network' | 'invalid-response'

export type ApiErrorInit = {
	kind: ApiErrorKind
	status?: number | null
	payload?: unknown
	messages?: string[]
	message?: string
	cause?: unknown
}

export class ApiError extends Error {
	readonly kind: ApiErrorKind
	readonly status: number | null
	readonly payload: unknown
	readonly messages: string[]

	constructor({
		kind,
		status = null,
		payload = null,
		messages,
		message,
		cause,
	}: ApiErrorInit) {
		const resolvedMessages =
			messages && messages.length > 0
				? messages
				: [message ?? 'Ошибка запроса к API']

		super(
			message ?? resolvedMessages.join('; '),
			cause === undefined ? undefined : { cause },
		)
		this.name = 'ApiError'
		this.kind = kind
		this.status = status
		this.payload = payload
		this.messages = resolvedMessages
	}
}
