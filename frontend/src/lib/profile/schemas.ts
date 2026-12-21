import { z } from 'zod'

const NAME_MIN_LENGTH = 2
const NAME_MAX_LENGTH = 100
const SALON_NAME_MIN_LENGTH = 2
const SALON_NAME_MAX_LENGTH = 100

export const profileRoleSchema = z.enum(['OWNER', 'MASTER'], {
	error: 'Выберите роль в салоне!',
})

export const masterJoinModeSchema = z.enum(['REQUEST', 'INVITATION'], {
	error: 'Выберите способ вступления в салон!',
})

const nameSchema = z
	.string({ error: 'Имя должно быть строкой!' })
	.trim()
	.min(NAME_MIN_LENGTH, {
		error: 'Имя должно содержать минимум 2 символа!',
	})
	.max(NAME_MAX_LENGTH, {
		error: 'Имя не может быть больше 100 символов!',
	})

const salonNameSchema = z
	.string({ error: 'Название салона должно быть строкой!' })
	.trim()
	.min(SALON_NAME_MIN_LENGTH, {
		error: 'Название салона должно содержать минимум 2 символа!',
	})
	.max(SALON_NAME_MAX_LENGTH, {
		error: 'Название салона не может быть больше 100 символов!',
	})

const salonIdSchema = z
	.string({ error: 'ID салона должен быть строкой!' })
	.trim()
	.min(1, { error: 'Укажите ID салона!' })

export const setupProfileSchema = z
	.object({
		name: nameSchema,
		role: profileRoleSchema,
		salonName: z.string().optional(),
		joinMode: masterJoinModeSchema.optional(),
		salonId: z.string().optional(),
	})
	.superRefine((value, context) => {
		if (value.role === 'OWNER') {
			const parsedSalonName = salonNameSchema.safeParse(
				value.salonName ?? '',
			)
			if (!parsedSalonName.success) {
				context.addIssue({
					code: 'custom',
					path: ['salonName'],
					message:
						parsedSalonName.error.issues[0]?.message ??
						'Укажите название салона!',
				})
			}
			return
		}

		if (!value.joinMode) {
			context.addIssue({
				code: 'custom',
				path: ['joinMode'],
				message: 'Выберите способ вступления в салон!',
			})
			return
		}

		if (value.joinMode === 'REQUEST') {
			const parsedSalonId = salonIdSchema.safeParse(value.salonId ?? '')
			if (!parsedSalonId.success) {
				context.addIssue({
					code: 'custom',
					path: ['salonId'],
					message:
						parsedSalonId.error.issues[0]?.message ??
						'Укажите ID салона!',
				})
			}
		}
	})

export const updateProfileSchema = z.object({
	name: nameSchema,
})

export const joinSalonSchema = z.object({
	salonId: salonIdSchema,
})

export const acceptInvitationSchema = z.object({
	name: z
		.string({ error: 'Имя должно быть строкой!' })
		.trim()
		.min(2, { error: 'Имя должно содержать минимум 2 символа!' })
		.max(100, { error: 'Имя не должно быть длиннее 100 символов!' })
		.optional(),
})
