import type { z } from 'zod'

import type {
	bookingFormSchema,
	bookingStatusSchema,
	bookingWindowFormSchema,
	createBookingSchema,
	createBookingWindowSchema,
	updateBookingSchema,
	updateGlobalWindowLimitsSchema,
	updateMasterWindowLimitsSchema,
} from './schemas'

export type BookingStatus = z.infer<typeof bookingStatusSchema>

export type Booking = {
	id: string
	salonId: string
	clientName: string
	clientPhone: string
	clientEmail: string | null
	serviceId: string | null
	serviceName: string
	servicePrice: number
	serviceDurationMinutes: number
	masterId: string | null
	masterName: string
	date: string
	startTime: string
	wishes: string | null
	status: BookingStatus
	createdAt: string
	updatedAt: string
}

export type BookingWindow = {
	id: string
	salonId: string
	masterId: string
	masterName: string
	date: string
	startTime: string
	endTime: string
	createdAt: string
	updatedAt: string
}

export type MasterBookingWindowLimits = {
	masterId: string
	masterName: string
	overrideMin: number | null
	overrideMax: number | null
	effectiveMin: number
	effectiveMax: number
}

export type BookingWindowLimits = {
	role: 'OWNER' | 'MASTER'
	globalMin: number
	globalMax: number
	bookingStepMinutes: number
	timezone: string
	masters: MasterBookingWindowLimits[]
}

export type BookingFormPayload = z.infer<typeof bookingFormSchema>
export type BookingWindowFormPayload = z.infer<typeof bookingWindowFormSchema>
export type CreateBookingPayload = z.infer<typeof createBookingSchema>
export type UpdateBookingPayload = z.infer<typeof updateBookingSchema>
export type CreateBookingWindowPayload = z.infer<
	typeof createBookingWindowSchema
>
export type UpdateGlobalWindowLimitsPayload = z.infer<
	typeof updateGlobalWindowLimitsSchema
>
export type UpdateMasterWindowLimitsPayload = z.infer<
	typeof updateMasterWindowLimitsSchema
>

export type BookingField =
	| 'clientName'
	| 'clientPhone'
	| 'clientEmail'
	| 'serviceId'
	| 'masterId'
	| 'date'
	| 'startTime'
	| 'wishes'
	| 'status'

export type BookingFieldErrors = Partial<Record<BookingField, string>>

export type BookingWindowField = 'date' | 'startTime' | 'endTime'
export type BookingWindowFieldErrors = Partial<
	Record<BookingWindowField, string>
>
