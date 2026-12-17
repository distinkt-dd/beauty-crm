import { z } from 'zod'

export const salonRoleSchema = z.enum(['OWNER', 'MASTER'], {
	error: 'Роль должна быть OWNER или MASTER!',
})

export const updateSalonSchema = z.object({
	name: z
		.string({ error: 'Название салона должно быть строкой!' })
		.trim()
		.min(2, {
			error: 'Название салона должно содержать минимум 2 символа!',
		})
		.max(100, {
			error: 'Название салона не может быть больше 100 символов!',
		}),
})

export const inviteMasterSchema = z.object({
	email: z
		.string({ error: 'Email должен быть строкой!' })
		.trim()
		.toLowerCase()
		.pipe(
			z
				.string()
				.email({ error: 'Email должен быть валидным email адресом!' })
				.max(64, {
					error: 'Email не может быть больше 64 символов!',
				}),
		),
})
