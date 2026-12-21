import { z } from 'zod'

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/
const PHONE_ALLOWED_CHARS = /^\+?[\d\s()-]+$/
const PHONE_FORMAT = /^\+7\d{10}$/
const EMAIL_FORMAT =
	/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

export function normalizePhone(value: string): string {
	const trimmed = value.trim()
	if (!PHONE_ALLOWED_CHARS.test(trimmed)) {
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

function isValidDateString(value: string): boolean {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
	if (!match) {
		return false
	}
	const year = Number(match[1])
	const month = Number(match[2])
	const day = Number(match[3])
	const date = new Date(Date.UTC(year, month - 1, day))
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	)
}

export const publicPhoneSchema = z
	.string({ error: 'Укажите телефон!' })
	.trim()
	.transform(normalizePhone)
	.pipe(
		z.string().regex(PHONE_FORMAT, {
			error: 'Телефон должен быть указан в формате +7XXXXXXXXXX!',
		}),
	)

export const publicDateSchema = z
	.string({ error: 'Выберите дату записи!' })
	.trim()
	.regex(DATE_FORMAT, {
		error: 'Укажите дату в формате YYYY-MM-DD!',
	})
	.refine(isValidDateString, { error: 'Укажите корректную дату!' })

export const publicTimeSchema = z
	.string({ error: 'Выберите время записи!' })
	.trim()
	.regex(TIME_FORMAT, { error: 'Укажите время в формате HH:mm!' })

const publicNameSchema = z
	.string({ error: 'Укажите имя!' })
	.trim()
	.min(1, { error: 'Укажите имя!' })
	.max(150, { error: 'Имя не должно быть длиннее 150 символов!' })

const publicEmailFormSchema = z
	.string({ error: 'Email должен быть строкой!' })
	.trim()
	.max(100, { error: 'Email не должен быть длиннее 100 символов!' })
	.refine(value => value === '' || EMAIL_FORMAT.test(value), {
		error: 'Укажите корректный email!',
	})

const publicEmailPayloadSchema = z
	.string({ error: 'Email должен быть строкой!' })
	.trim()
	.toLowerCase()
	.max(100, { error: 'Email не должен быть длиннее 100 символов!' })
	.regex(EMAIL_FORMAT, { error: 'Укажите корректный email!' })

const publicWishesFormSchema = z
	.string({ error: 'Пожелания должны быть строкой!' })
	.trim()
	.max(1000, { error: 'Пожелания не могут быть длиннее 1000 символов!' })

export const publicBookingFormSchema = z.object({
	clientName: publicNameSchema,
	clientPhone: publicPhoneSchema,
	clientEmail: publicEmailFormSchema,
	serviceId: z.string().min(1, { error: 'Выберите услугу!' }),
	masterId: z.string().min(1, { error: 'Выберите мастера!' }),
	date: publicDateSchema,
	startTime: publicTimeSchema,
	wishes: publicWishesFormSchema,
})

export const createPublicBookingSchema = z.object({
	clientName: publicNameSchema,
	clientPhone: publicPhoneSchema,
	clientEmail: publicEmailPayloadSchema.nullable().optional(),
	serviceId: z.string().min(1, { error: 'Выберите услугу!' }),
	masterId: z.string().min(1, { error: 'Выберите мастера!' }),
	date: publicDateSchema,
	startTime: publicTimeSchema,
	wishes: publicWishesFormSchema.nullable().optional(),
})

export const updatePublicBookingSchema = z.object({
	clientPhone: publicPhoneSchema,
	masterId: z.string().min(1, { error: 'Выберите мастера!' }).optional(),
	date: publicDateSchema.optional(),
	startTime: publicTimeSchema.optional(),
	status: z.literal('CANCELLED').optional(),
})
