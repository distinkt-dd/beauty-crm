import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'
import { bookingStatusSchema } from '@/lib/bookings/schemas'

import {
	createPublicBookingSchema,
	updatePublicBookingSchema,
} from './schemas'
import type {
	CreatePublicBookingPayload,
	PublicBooking,
	PublicSalon,
	PublicSchedule,
	UpdatePublicBookingPayload,
} from './types'

const timestampSchema = z
	.string()
	.refine(value => !Number.isNaN(Date.parse(value)), {
		message: 'Дата должна быть корректной датой!',
	})

const servicePhotoSchema = z.object({
	id: z.string().min(1),
	url: z.string().min(1),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const serviceSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	name: z.string().min(1),
	description: z.string().nullable(),
	price: z.number().int(),
	durationMinutes: z.number().int().positive(),
	photos: z.array(servicePhotoSchema),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const publicSalonSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	slug: z.string().min(1),
	bookingStepMinutes: z.number().int().positive(),
	timezone: z.string().min(1),
	services: z.array(serviceSchema),
	masters: z.array(
		z.object({
			id: z.string().min(1),
			name: z.string().min(1),
			showcasePhotos: z.array(
				z.object({
					id: z.string().min(1),
					url: z.string().min(1),
				}),
			),
		}),
	),
})

const bookingWindowSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	masterId: z.string().min(1),
	masterName: z.string().min(1),
	date: z.string().min(1),
	startTime: z.string().min(1),
	endTime: z.string().min(1),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const publicBookingSlotSchema = z.object({
	id: z.string().min(1),
	masterId: z.string().nullable(),
	date: z.string().min(1),
	startTime: z.string().min(1),
	serviceDurationMinutes: z.number().int().positive(),
	status: bookingStatusSchema,
})

const publicScheduleSchema = z.object({
	stepMinutes: z.number().int().positive(),
	timezone: z.string().min(1),
	windows: z.array(bookingWindowSchema),
	bookings: z.array(publicBookingSlotSchema),
})

const publicBookingSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	clientName: z.string().min(1),
	clientPhone: z.string().min(1),
	clientEmail: z.string().nullable(),
	serviceId: z.string().nullable(),
	serviceName: z.string().min(1),
	servicePrice: z.number().int(),
	serviceDurationMinutes: z.number().int().positive(),
	masterId: z.string().nullable(),
	masterName: z.string().min(1),
	date: z.string().min(1),
	startTime: z.string().min(1),
	wishes: z.string().nullable(),
	status: bookingStatusSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

function parseSchema<T>(
	schema: ZodType<T>,
	value: unknown,
	target: ApiValidationTarget,
): T {
	const result = schema.safeParse(value)
	if (!result.success) {
		throw new ApiValidationError(
			target,
			result.error.issues.map(issue => issue.message),
		)
	}
	return result.data
}

export const validatePublicSalon: Validator<PublicSalon> = value =>
	parseSchema(publicSalonSchema, value, 'response')

export const validatePublicSchedule: Validator<PublicSchedule> = value =>
	parseSchema(publicScheduleSchema, value, 'response')

export const validatePublicBooking: Validator<PublicBooking> = value =>
	parseSchema(publicBookingSchema, value, 'response')

export const validatePublicBookings: Validator<PublicBooking[]> = value =>
	parseSchema(z.array(publicBookingSchema), value, 'response')

export const parseCreatePublicBookingBody: Validator<
	CreatePublicBookingPayload
> = value => parseSchema(createPublicBookingSchema, value, 'body')

export const parseUpdatePublicBookingBody: Validator<
	UpdatePublicBookingPayload
> = value => parseSchema(updatePublicBookingSchema, value, 'body')
