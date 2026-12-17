import type { z } from 'zod'

import type {
	loginSchema,
	registerFormSchema,
	registerSchema,
} from './schemas'

export type AuthUser = {
	id: string
	email: string
	phone: string
	createdAt: string
}

export type AuthResponse = {
	user: AuthUser
}

export type AuthField = 'email' | 'phone' | 'password' | 'passwordConfirm'

export type AuthFieldErrors = Partial<Record<AuthField, string>>

export type LoginPayload = z.infer<typeof loginSchema>
export type RegisterPayload = z.infer<typeof registerSchema>
export type RegisterFormValues = z.infer<typeof registerFormSchema>

export type AuthFormState = {
	status: 'idle' | 'success' | 'error'
	message: string | null
	fieldErrors: AuthFieldErrors
	user: AuthUser | null
}
