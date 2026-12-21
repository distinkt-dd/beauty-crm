import { z } from 'zod'

export const BOOKING_CLIENT_NAME_MAX_LENGTH = 150
export const BOOKING_CLIENT_EMAIL_MAX_LENGTH = 100
export const BOOKING_WISHES_MAX_LENGTH = 1000
export const BOOKING_WINDOW_LIMIT_MAX = 1000
export const DEFAULT_BOOKING_STEP_MINUTES = 30
export const BOOKING_STEP_MINUTES_MIN = 5
export const BOOKING_STEP_MINUTES_MAX = 240

export const bookingStatusSchema = z.enum(
	['CREATED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
	{ error: 'Некорректный статус записи!' },
)

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/
const PHONE_ALLOWED_CHARS = /^\+?[\d\s()-]+$/
const PHONE_FORMAT = /^\+7\d{10}$/
const EMAIL_FORMAT =
	/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

function normalizePhone(value: string): string {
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

export const bookingDateSchema = z
	.string({ error: 'Дата записи должна быть строкой!' })
	.trim()
	.regex(DATE_FORMAT, { error: 'Укажите дату в формате ГГГГ-ММ-ДД!' })
	.refine(isValidDateString, { error: 'Укажите корректную дату записи!' })

export const bookingTimeSchema = z
	.string({ error: 'Время записи должно быть строкой!' })
	.trim()
	.regex(TIME_FORMAT, { error: 'Укажите время в формате ЧЧ:ММ!' })

const clientNameSchema = z
	.string({ error: 'Имя клиента должно быть строкой!' })
	.trim()
	.min(1, { error: 'Укажите имя клиента!' })
	.max(BOOKING_CLIENT_NAME_MAX_LENGTH, {
		error: 'Имя клиента не может быть больше 150 символов!',
	})

const clientPhoneFormSchema = z
	.string({ error: 'Телефон клиента должен быть строкой!' })
	.transform(normalizePhone)
	.pipe(
		z.string().regex(PHONE_FORMAT, {
			error: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
		}),
	)

const clientEmailFormSchema = z
	.string({ error: 'Email должен быть строкой!' })
	.trim()
	.max(BOOKING_CLIENT_EMAIL_MAX_LENGTH, {
		error: 'Email не может быть больше 100 символов!',
	})
	.refine(value => value === '' || EMAIL_FORMAT.test(value), {
		error: 'Email должен быть валидным email адресом!',
	})

const clientEmailPayloadSchema = z
	.string({ error: 'Email должен быть строкой!' })
	.trim()
	.toLowerCase()
	.max(BOOKING_CLIENT_EMAIL_MAX_LENGTH, {
		error: 'Email не может быть больше 100 символов!',
	})
	.regex(EMAIL_FORMAT, {
		error: 'Email должен быть валидным email адресом!',
	})

const wishesFormSchema = z
	.string({ error: 'Пожелания должны быть строкой!' })
	.trim()
	.max(BOOKING_WISHES_MAX_LENGTH, {
		error: 'Пожелания не могут быть больше 1000 символов!',
	})

const wishesPayloadSchema = z
	.string({ error: 'Пожелания должны быть строкой!' })
	.trim()
	.max(BOOKING_WISHES_MAX_LENGTH, {
		error: 'Пожелания не могут быть больше 1000 символов!',
	})
	.nullable()

export const bookingFormSchema = z.object({
	clientName: clientNameSchema,
	clientPhone: clientPhoneFormSchema,
	clientEmail: clientEmailFormSchema,
	serviceId: z
		.string({ error: 'Выберите услугу!' })
		.min(1, { error: 'Выберите услугу!' }),
	masterId: z
		.string({ error: 'Выберите мастера!' })
		.min(1, { error: 'Выберите мастера!' }),
	date: bookingDateSchema,
	startTime: bookingTimeSchema,
	wishes: wishesFormSchema,
	status: bookingStatusSchema,
})

export const createBookingSchema = z.object({
	clientName: clientNameSchema,
	clientPhone: clientPhoneFormSchema,
	clientEmail: clientEmailPayloadSchema.nullable().optional(),
	serviceId: z.string().min(1, { error: 'Выберите услугу!' }),
	masterId: z.string().min(1, { error: 'Выберите мастера!' }),
	date: bookingDateSchema,
	startTime: bookingTimeSchema,
	wishes: wishesPayloadSchema.optional(),
	status: bookingStatusSchema.optional(),
})

export const updateBookingSchema = z.object({
	clientName: clientNameSchema.optional(),
	clientPhone: clientPhoneFormSchema.optional(),
	clientEmail: clientEmailPayloadSchema.nullable().optional(),
	serviceId: z
		.string()
		.min(1, { error: 'Выберите услугу!' })
		.optional(),
	masterId: z
		.string()
		.min(1, { error: 'Выберите мастера!' })
		.optional(),
	date: bookingDateSchema.optional(),
	startTime: bookingTimeSchema.optional(),
	wishes: wishesPayloadSchema.optional(),
	status: bookingStatusSchema.optional(),
})

export const bookingWindowFormSchema = z
	.object({
		date: bookingDateSchema,
		startTime: bookingTimeSchema,
		endTime: bookingTimeSchema,
	})
	.refine(values => values.endTime > values.startTime, {
		error: 'Время окончания должно быть позже времени начала!',
		path: ['endTime'],
	})

export const createBookingWindowSchema = z
	.object({
		masterId: z.string().min(1).optional(),
		date: bookingDateSchema,
		startTime: bookingTimeSchema,
		endTime: bookingTimeSchema,
	})
	.refine(values => values.endTime > values.startTime, {
		error: 'Время окончания должно быть позже времени начала!',
		path: ['endTime'],
	})

export const updateGlobalWindowLimitsSchema = z
	.object({
		minWindowsPerMonth: z
			.number({ error: 'Минимум должен быть числом!' })
			.int({ error: 'Минимум должен быть целым числом!' })
			.min(0, { error: 'Минимум не может быть отрицательным!' })
			.max(BOOKING_WINDOW_LIMIT_MAX, {
				error: 'Минимум не может превышать 1000!',
			}),
		maxWindowsPerMonth: z
			.number({ error: 'Максимум должен быть числом!' })
			.int({ error: 'Максимум должен быть целым числом!' })
			.min(0, { error: 'Максимум не может быть отрицательным!' })
			.max(BOOKING_WINDOW_LIMIT_MAX, {
				error: 'Максимум не может превышать 1000!',
			}),
	})
	.refine(values => values.minWindowsPerMonth <= values.maxWindowsPerMonth, {
		error: 'Минимальное количество окон не может быть больше максимального!',
		path: ['maxWindowsPerMonth'],
	})
	.and(
		z.object({
			timezone: z.string().trim().min(1).max(100).optional(),
			bookingStepMinutes: z
				.number({ error: 'Шаг записи должен быть числом!' })
				.int({ error: 'Шаг записи должен быть целым числом!' })
				.min(BOOKING_STEP_MINUTES_MIN, {
					error: `Шаг записи не может быть меньше ${BOOKING_STEP_MINUTES_MIN} минут!`,
				})
				.max(BOOKING_STEP_MINUTES_MAX, {
					error: `Шаг записи не может превышать ${BOOKING_STEP_MINUTES_MAX} минут!`,
				})
				.optional(),
		}),
	)

export const updateMasterWindowLimitsSchema = z.object({
	minWindowsPerMonth: z
		.number({ error: 'Минимум должен быть числом!' })
		.int({ error: 'Минимум должен быть целым числом!' })
		.min(0, { error: 'Минимум не может быть отрицательным!' })
		.max(BOOKING_WINDOW_LIMIT_MAX, {
			error: 'Минимум не может превышать 1000!',
		})
		.nullable()
		.optional(),
	maxWindowsPerMonth: z
		.number({ error: 'Максимум должен быть числом!' })
		.int({ error: 'Максимум должен быть целым числом!' })
		.min(0, { error: 'Максимум не может быть отрицательным!' })
		.max(BOOKING_WINDOW_LIMIT_MAX, {
			error: 'Максимум не может превышать 1000!',
		})
		.nullable()
		.optional(),
})
