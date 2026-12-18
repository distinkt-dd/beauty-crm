import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import { ANALYTICS_PERIODS, type Analytics } from './types'

const nonNegativeInt = z.number().int().nonnegative()
const nonNegativeNumber = z.number().nonnegative()
const bookingStatusSchema = z.enum([
	'CREATED',
	'CONFIRMED',
	'COMPLETED',
	'CANCELLED',
	'NO_SHOW',
])

const periodSchema = z.object({
	key: z.enum(ANALYTICS_PERIODS),
	from: z.string().min(1),
	to: z.string().min(1),
	granularity: z.enum(['day', 'month']),
})

const masterOptionSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
})

const salonSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	mastersCount: nonNegativeInt,
	servicesCount: nonNegativeInt,
	bookingStepMinutes: z.number().int().positive(),
})

const summarySchema = z.object({
	totalBookings: nonNegativeInt,
	ongoingBookings: nonNegativeInt,
	completedBookings: nonNegativeInt,
	pricedCompletedBookings: nonNegativeInt,
	cancelledBookings: nonNegativeInt,
	noShowBookings: nonNegativeInt,
	revenue: nonNegativeInt,
	averageCheck: nonNegativeInt,
	completionRate: nonNegativeNumber,
	cancellationRate: nonNegativeNumber,
	noShowRate: nonNegativeNumber,
})

const funnelStepSchema = z.object({
	id: z.enum(['created', 'confirmed', 'completed']),
	count: nonNegativeInt,
	conversionFromPrevious: nonNegativeNumber,
	conversionFromStart: nonNegativeNumber,
})

const statusItemSchema = z.object({
	status: bookingStatusSchema,
	count: nonNegativeInt,
	share: nonNegativeNumber,
})

const seriesPointSchema = z.object({
	key: z.string().min(1),
	bookings: nonNegativeInt,
	ongoing: nonNegativeInt,
	completed: nonNegativeInt,
	cancelled: nonNegativeInt,
	noShow: nonNegativeInt,
	revenue: nonNegativeInt,
})

const masterItemSchema = z.object({
	key: z.string().min(1),
	masterId: z.string().nullable(),
	masterName: z.string().min(1),
	bookings: nonNegativeInt,
	ongoing: nonNegativeInt,
	completed: nonNegativeInt,
	cancelled: nonNegativeInt,
	noShow: nonNegativeInt,
	revenue: nonNegativeInt,
	averageCheck: nonNegativeInt,
	uniqueClients: nonNegativeInt,
	repeatClients: nonNegativeInt,
	share: nonNegativeNumber,
	windowsCount: nonNegativeInt,
	availableSlots: nonNegativeInt,
	utilizationRate: nonNegativeNumber,
})

const serviceItemSchema = z.object({
	serviceName: z.string().min(1),
	bookings: nonNegativeInt,
	ongoing: nonNegativeInt,
	completed: nonNegativeInt,
	cancelled: nonNegativeInt,
	noShow: nonNegativeInt,
	revenue: nonNegativeInt,
	averageCheck: nonNegativeInt,
	share: nonNegativeNumber,
})

const clientStatsSchema = z.object({
	totalClients: nonNegativeInt,
	newClients: nonNegativeInt,
	returningClients: nonNegativeInt,
	repeatClients: nonNegativeInt,
	oneTimeClients: nonNegativeInt,
	repeatRate: nonNegativeNumber,
	averageVisitsPerClient: nonNegativeNumber,
	averageRevenuePerClient: nonNegativeInt,
})

const topClientSchema = z.object({
	clientName: z.string().min(1),
	clientPhone: z.string().min(1),
	visitsCount: nonNegativeInt,
	completedCount: nonNegativeInt,
	totalSpent: nonNegativeInt,
	lastVisitDate: z.string().min(1),
	lastServiceName: z.string().min(1),
})

const weekdayPointSchema = z.object({
	weekday: z.number().int().min(0).max(6),
	bookings: nonNegativeInt,
	completed: nonNegativeInt,
	revenue: nonNegativeInt,
})

const hourPointSchema = z.object({
	hour: z.number().int().min(0).max(23),
	bookings: nonNegativeInt,
	completed: nonNegativeInt,
	revenue: nonNegativeInt,
})

const loadSchema = z.object({
	windowsCount: nonNegativeInt,
	windowMinutes: nonNegativeInt,
	availableSlots: nonNegativeInt,
	bookedSlots: nonNegativeInt,
	utilizationRate: nonNegativeNumber,
})

const analyticsSchema = z.object({
	role: z.enum(['OWNER', 'MASTER']),
	period: periodSchema,
	selectedMasterId: z.string().nullable(),
	selectedMasterName: z.string().nullable(),
	masters: z.array(masterOptionSchema),
	salon: salonSchema,
	summary: summarySchema,
	funnel: z.array(funnelStepSchema),
	statuses: z.array(statusItemSchema),
	series: z.array(seriesPointSchema),
	byMaster: z.array(masterItemSchema),
	byService: z.array(serviceItemSchema),
	clients: clientStatsSchema,
	topClients: z.array(topClientSchema),
	weekdays: z.array(weekdayPointSchema),
	hours: z.array(hourPointSchema),
	load: loadSchema,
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

export const validateAnalytics: Validator<Analytics> = value =>
	parseSchema(analyticsSchema, value, 'response')
