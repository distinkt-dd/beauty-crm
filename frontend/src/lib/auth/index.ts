export {
	initialAuthFormState,
	loginAction,
	registerAction,
} from './actions'
export { authApi, createAuthApi } from './client'
export {
	ACCESS_TOKEN_COOKIE,
	REFRESH_TOKEN_COOKIE,
	AUTH_ROUTES,
	DEFAULT_AUTH_REDIRECT,
	PROTECTED_ROUTES,
	buildLoginPath,
	isAuthRoute,
	isProtectedRoute,
	resolvePostAuthRedirect,
} from './routes'
export {
	loginSchema,
	registerFormSchema,
	registerSchema,
} from './schemas'
export { authSession } from './session'
export type {
	AuthField,
	AuthFieldErrors,
	AuthFormState,
	AuthResponse,
	AuthUser,
	LoginPayload,
	RegisterFormValues,
	RegisterPayload,
} from './types'
