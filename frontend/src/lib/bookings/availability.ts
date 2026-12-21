import { getSalonDateTime, salonWallTime } from './salon-time'
import { DEFAULT_BOOKING_STEP_MINUTES } from './schemas'
import type { Booking, BookingStatus, BookingWindow } from './types'

export type BookingSlotPeriodId = 'morning' | 'day' | 'evening'

export const BOOKING_SLOT_PERIODS: ReadonlyArray<{
	id: BookingSlotPeriodId
	label: string
}> = [
	{ id: 'morning', label: 'Утро' },
	{ id: 'day', label: 'День' },
	{ id: 'evening', label: 'Вечер' },
]

export type BookingSlot = {
	time: string
	occupied: boolean
}

export type BookingSlotBooking = Pick<
	Booking,
	'id' | 'masterId' | 'date' | 'startTime' | 'status' | 'serviceDurationMinutes'
>

export function timeToMinutes(value: string): number {
	const [hours, minutes] = value.split(':').map(Number)
	return hours * 60 + minutes
}

export function minutesToTime(totalMinutes: number): string {
	const hours = Math.floor(totalMinutes / 60) % 24
	const minutes = totalMinutes % 60
	return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function normalizeBookingStepMinutes(stepMinutes?: number): number {
	return typeof stepMinutes === 'number' &&
		Number.isFinite(stepMinutes) &&
		stepMinutes > 0
		? Math.floor(stepMinutes)
		: DEFAULT_BOOKING_STEP_MINUTES
}

export function getBookingTimeOptions(stepMinutes: number): string[] {
	const step = normalizeBookingStepMinutes(stepMinutes)
	const times: string[] = []
	for (let minutes = 0; minutes < 24 * 60; minutes += step) {
		times.push(minutesToTime(minutes))
	}
	return times
}

export function isBookingTimeAlignedToStep(
	time: string,
	stepMinutes: number,
): boolean {
	return timeToMinutes(time) % normalizeBookingStepMinutes(stepMinutes) === 0
}

export function isBookingOccupyingSlot(status: BookingStatus): boolean {
	return status !== 'CANCELLED' && status !== 'NO_SHOW'
}

export function isBookingDateTimeInPast(
	date: string,
	time: string,
	now: Date = new Date(),
	timezone?: string,
): boolean {
	const instant = salonWallTime(date, time, timezone)
	return instant === undefined || instant < now.getTime()
}

export function getBookingSlotPeriod(time: string): BookingSlotPeriodId {
	const minutes = timeToMinutes(time)
	if (minutes < 12 * 60) {
		return 'morning'
	}
	if (minutes < 18 * 60) {
		return 'day'
	}
	return 'evening'
}

export function getBookingSlotsForDate(params: {
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
	masterId: string
	date: string
	stepMinutes?: number
	durationMinutes?: number
	timezone?: string
	currentBooking?: BookingSlotBooking | null
	now?: Date
}): BookingSlot[] {
	const { windows, bookings, masterId, date, currentBooking } = params
	const step = normalizeBookingStepMinutes(params.stepMinutes)
	const now = params.now ?? new Date()
	const duration = params.durationMinutes ?? currentBooking?.serviceDurationMinutes ?? step
	if (date < getSalonDateTime(now, params.timezone).date) return []
	const times = new Set<string>()

	if (masterId) {
		for (const window of windows) {
			if (window.masterId !== masterId || window.date !== date) {
				continue
			}
			const start = timeToMinutes(window.startTime)
			const end = timeToMinutes(window.endTime)
			const firstSlot = Math.ceil(start / step) * step
			for (let slot = firstSlot; slot + duration <= end; slot += step) {
				times.add(minutesToTime(slot))
			}
		}

	}

	const booked = bookings
		.filter(booking =>
			booking.id !== currentBooking?.id &&
			booking.masterId === masterId &&
			booking.date === date &&
			isBookingOccupyingSlot(booking.status),
		)
		.map(booking => {
			const start = timeToMinutes(booking.startTime)
			return { start, end: start + booking.serviceDurationMinutes }
		})

	return [...times]
		.filter(time => {
			const end = minutesToTime(timeToMinutes(time) + duration)
			const startInstant = salonWallTime(date, time, params.timezone)
			const endInstant = salonWallTime(date, end, params.timezone)
			return startInstant !== undefined && endInstant !== undefined &&
				startInstant >= now.getTime() &&
				endInstant - startInstant === duration * 60_000
		})
		.sort((a, b) => timeToMinutes(a) - timeToMinutes(b))
		.map(time => {
			const start = timeToMinutes(time)
			return { time, occupied: booked.some(slot => start < slot.end && start + duration > slot.start) }
		})
}

export function getAvailableTimesForDate(params: {
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
	masterId: string
	date: string
	stepMinutes?: number
	durationMinutes?: number
	timezone?: string
	currentBooking?: BookingSlotBooking | null
}): string[] {
	return getBookingSlotsForDate(params)
		.filter(slot => !slot.occupied)
		.map(slot => slot.time)
}

export function getFirstAvailableDate(params: {
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
	masterId: string
	fromDate: string
	stepMinutes?: number
	durationMinutes?: number
	timezone?: string
	currentBooking?: BookingSlotBooking | null
}): string | null {
	const { windows, bookings, masterId, fromDate, currentBooking } = params
	const dates = new Set(
		windows
			.filter(
				window =>
					window.masterId === masterId &&
					window.date >= fromDate,
			)
			.map(window => window.date),
	)

	for (const date of [...dates].sort()) {
		if (
			getAvailableTimesForDate({
				windows,
				bookings,
				masterId,
				date,
				stepMinutes: params.stepMinutes,
				durationMinutes: params.durationMinutes,
				timezone: params.timezone,
				currentBooking,
			}).length > 0
		) {
			return date
		}
	}
	return null
}
