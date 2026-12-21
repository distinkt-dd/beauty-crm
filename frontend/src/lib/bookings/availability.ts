import { toDateString } from './format'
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
	'id' | 'masterId' | 'date' | 'startTime' | 'status'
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

function toLocalTimeString(date: Date): string {
	const hours = String(date.getHours()).padStart(2, '0')
	const minutes = String(date.getMinutes()).padStart(2, '0')
	return `${hours}:${minutes}`
}

export function isBookingDateTimeInPast(
	date: string,
	time: string,
	now: Date = new Date(),
): boolean {
	const today = toDateString(now)
	if (date !== today) {
		return date < today
	}
	return time < toLocalTimeString(now)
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
	currentBooking?: BookingSlotBooking | null
	now?: Date
}): BookingSlot[] {
	const { windows, bookings, masterId, date, currentBooking } = params
	const step = normalizeBookingStepMinutes(params.stepMinutes)
	const now = params.now ?? new Date()
	const times = new Set<string>()

	if (masterId) {
		for (const window of windows) {
			if (window.masterId !== masterId || window.date !== date) {
				continue
			}
			const start = timeToMinutes(window.startTime)
			const end = timeToMinutes(window.endTime)
			const firstSlot = Math.ceil(start / step) * step
			for (let slot = firstSlot; slot < end; slot += step) {
				times.add(minutesToTime(slot))
			}
		}

		if (
			currentBooking &&
			currentBooking.masterId === masterId &&
			currentBooking.date === date &&
			currentBooking.startTime
		) {
			times.add(currentBooking.startTime)
		}
	}

	const occupiedTimes = new Set(
		bookings
			.filter(
				booking =>
					booking.id !== currentBooking?.id &&
					booking.masterId === masterId &&
					booking.date === date &&
					isBookingOccupyingSlot(booking.status),
			)
			.map(booking => booking.startTime),
	)

	return [...times]
		.filter(time => !isBookingDateTimeInPast(date, time, now))
		.sort((a, b) => timeToMinutes(a) - timeToMinutes(b))
		.map(time => ({
			time,
			occupied: occupiedTimes.has(time),
		}))
}

export function getAvailableTimesForDate(params: {
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
	masterId: string
	date: string
	stepMinutes?: number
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
				currentBooking,
			}).length > 0
		) {
			return date
		}
	}
	return null
}
