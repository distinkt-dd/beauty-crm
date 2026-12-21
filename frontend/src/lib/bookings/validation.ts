import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import {
	bookingStatusSchema,
	createBookingSchema,
	createBookingWindowSchema,
	updateBookingSchema,
	updateGlobalWindowLimitsSchema,
	updateMasterWindowLimitsSchema,
} from './schemas'
import type {
	Booking,
	BookingWindow,
	BookingWindowLimits,
	CreateBookingPayload,
	CreateBookingWindowPayload,
	UpdateBookingPayload,
	UpdateGlobalWindowLimitsPayload,
	UpdateMasterWindowLimitsPayload,
} from './types'

const timestampSchema = z
	.string()
	.refine(value => !Number.isNaN(Date.parse(value)), {
		message: 'Дата должна быть корректной датой!',
	})

const bookingSchema = z.object({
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

const masterWindowLimitsSchema = z.object({
	masterId: z.string().min(1),
	masterName: z.string().min(1),
	overrideMin: z.number().int().nonnegative().nullable(),
	overrideMax: z.number().int().nonnegative().nullable(),
	effectiveMin: z.number().int().nonnegative(),
	effectiveMax: z.number().int().nonnegative(),
})

const bookingWindowLimitsSchema = z.object({
	role: z.enum(['OWNER', 'MASTER']),
	globalMin: z.number().int().nonnegative(),
	globalMax: z.number().int().nonnegative(),
	bookingStepMinutes: z.number().int().positive(),
	timezone: z.string().min(1),
	masters: z.array(masterWindowLimitsSchema),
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

export const validateBooking: Validator<Booking> = value =>
	parseSchema(bookingSchema, value, 'response')

export const validateBookings: Validator<Booking[]> = value =>
	parseSchema(z.array(bookingSchema), value, 'response')

export const validateBookingWindows: Validator<BookingWindow[]> = value =>
	parseSchema(z.array(bookingWindowSchema), value, 'response')

export const validateBookingWindow: Validator<BookingWindow> = value =>
	parseSchema(bookingWindowSchema, value, 'response')

export const validateBookingWindowLimits: Validator<BookingWindowLimits> =
	value => parseSchema(bookingWindowLimitsSchema, value, 'response')

export const parseCreateBookingBody: Validator<CreateBookingPayload> = value =>
	parseSchema(createBookingSchema, value, 'body')

export const parseUpdateBookingBody: Validator<UpdateBookingPayload> = value =>
	parseSchema(updateBookingSchema, value, 'body')

export const parseCreateBookingWindowBody: Validator<
	CreateBookingWindowPayload
> = value => parseSchema(createBookingWindowSchema, value, 'body')

export const parseUpdateGlobalWindowLimitsBody: Validator<
	UpdateGlobalWindowLimitsPayload
> = value => parseSchema(updateGlobalWindowLimitsSchema, value, 'body')

export const parseUpdateMasterWindowLimitsBody: Validator<
	UpdateMasterWindowLimitsPayload
> = value => parseSchema(updateMasterWindowLimitsSchema, value, 'body')
