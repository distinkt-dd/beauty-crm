export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type Validator<T> = (value: unknown) => T

export type QueryValue = string | number | boolean | null | undefined

export type QueryParams = Record<string, QueryValue | QueryValue[]>

export type RequestOptions<TResponse> = {
	query?: QueryParams
	validateQuery?: Validator<QueryParams>
	validateResponse?: Validator<TResponse>
	headers?: HeadersInit
	signal?: AbortSignal
	credentials?: RequestCredentials
}

export type BodyRequestOptions<TResponse, TBody> = RequestOptions<TResponse> & {
	validateBody?: Validator<TBody>
}

export type ApiClientConfig = {
	baseUrl?: string
	fetch?: typeof fetch
	headers?: HeadersInit
	credentials?: RequestCredentials
}

export type ApiClient = {
	get<TResponse = unknown>(
		path: string,
		options?: RequestOptions<TResponse>,
	): Promise<TResponse>
	post<TResponse = unknown, TBody = unknown>(
		path: string,
		body: TBody,
		options?: BodyRequestOptions<TResponse, TBody>,
	): Promise<TResponse>
	postForm<TResponse = unknown>(
		path: string,
		formData: FormData,
		options?: RequestOptions<TResponse>,
	): Promise<TResponse>
	put<TResponse = unknown, TBody = unknown>(
		path: string,
		body: TBody,
		options?: BodyRequestOptions<TResponse, TBody>,
	): Promise<TResponse>
	patch<TResponse = unknown, TBody = unknown>(
		path: string,
		body: TBody,
		options?: BodyRequestOptions<TResponse, TBody>,
	): Promise<TResponse>
	delete<TResponse = void>(
		path: string,
		options?: RequestOptions<TResponse>,
	): Promise<TResponse>
}
