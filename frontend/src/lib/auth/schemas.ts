import { z } from 'zod'

import { normalizeEmail, normalizePhone } from './validation'

const EMAIL_MAX_LENGTH = 64
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 32
const PHONE_FORMAT = /^\+7\d{10}$/

const emailSchema = z
	.string({ error: 'Email должен быть строкой!' })
	.transform(normalizeEmail)
	.pipe(
		z
			.string()
			.email({ error: 'Email должен быть валидным email адресом!' })
			.max(EMAIL_MAX_LENGTH, {
				error: 'Email не может быть больше 64 символов!',
			}),
	)

const phoneSchema = z
	.string({ error: 'Телефон должен быть строкой!' })
	.transform(normalizePhone)
	.pipe(
		z.string().regex(PHONE_FORMAT, {
			error: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
		}),
	)

const passwordSchema = z
	.string({ error: 'Пароль должен быть строкой!' })
	.min(PASSWORD_MIN_LENGTH, {
		error: 'Минимальная длина пароля - 8 символов!',
	})
	.max(PASSWORD_MAX_LENGTH, {
		error: 'Максимальная длина пароля - 32 символа!',
	})

export const loginSchema = z.object({
	email: emailSchema,
	password: passwordSchema,
})

export const registerSchema = z.object({
	email: emailSchema,
	phone: phoneSchema,
	password: passwordSchema,
})

export const registerFormSchema = registerSchema
	.extend({
		passwordConfirm: z
			.string({ error: 'Пароль должен быть строкой!' })
			.min(1, { error: 'Подтвердите пароль!' }),
	})
	.superRefine((value, context) => {
		if (value.password !== value.passwordConfirm) {
			context.addIssue({
				code: 'custom',
				path: ['passwordConfirm'],
				message: 'Пароли не совпадают!',
			})
		}
	})
