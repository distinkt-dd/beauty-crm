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

function normalizePhone(value: string): string {
	const trimmed = value.trim()
	if (!/^\+?[\d\s()-]+$/.test(trimmed)) {
		return trimmed
	}

	let digits = trimmed.replace(/\D/g, '')
	if (digits.length === 11 && digits.startsWith('8')) {
		digits = `7${digits.slice(1)}`
	} else if (digits.length === 10) {
		digits = `7${digits}`
	}

	return `+${digits}`
}

export const updateMasterSchema = z.object({
	name: z
		.string({ error: 'Имя должно быть строкой!' })
		.trim()
		.min(2, { error: 'Имя должно содержать минимум 2 символа!' })
		.max(100, { error: 'Имя не может быть больше 100 символов!' }),
	phone: z
		.string({ error: 'Телефон должен быть строкой!' })
		.transform(normalizePhone)
		.pipe(
			z
				.string()
				.regex(/^\+7\d{10}$/, {
					error: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
				}),
		),
})
