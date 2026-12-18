import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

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
import {
	parseCreateBookingBody,
	parseCreateBookingWindowBody,
	parseUpdateBookingBody,
	parseUpdateGlobalWindowLimitsBody,
	parseUpdateMasterWindowLimitsBody,
	validateBooking,
	validateBookingWindow,
	validateBookingWindowLimits,
	validateBookingWindows,
	validateBookings,
} from './validation'

export function createBookingsApi(client: ApiClient = api) {
	return {
		getBookings() {
			return client.get<Booking[]>('/salons/current/bookings', {
				validateResponse: validateBookings,
			})
		},
		createBooking(payload: CreateBookingPayload) {
			return client.post<Booking, CreateBookingPayload>(
				'/salons/current/bookings',
				payload,
				{
					validateBody: parseCreateBookingBody,
					validateResponse: validateBooking,
				},
			)
		},
		updateBooking(bookingId: string, payload: UpdateBookingPayload) {
			return client.patch<Booking, UpdateBookingPayload>(
				`/salons/current/bookings/${encodeURIComponent(bookingId)}`,
				payload,
				{
					validateBody: parseUpdateBookingBody,
					validateResponse: validateBooking,
				},
			)
		},
		getWindows(filters: { month?: string; masterId?: string } = {}) {
			return client.get<BookingWindow[]>(
				'/salons/current/booking-windows',
				{
					query: {
						month: filters.month,
						masterId: filters.masterId,
					},
					validateResponse: validateBookingWindows,
				},
			)
		},
		createWindow(payload: CreateBookingWindowPayload) {
			return client.post<BookingWindow, CreateBookingWindowPayload>(
				'/salons/current/booking-windows',
				payload,
				{
					validateBody: parseCreateBookingWindowBody,
					validateResponse: validateBookingWindow,
				},
			)
		},
		deleteWindow(windowId: string) {
			return client.delete<void>(
				`/salons/current/booking-windows/${encodeURIComponent(windowId)}`,
			)
		},
		getWindowLimits() {
			return client.get<BookingWindowLimits>(
				'/salons/current/booking-window-limits',
				{
					validateResponse: validateBookingWindowLimits,
				},
			)
		},
		updateGlobalWindowLimits(payload: UpdateGlobalWindowLimitsPayload) {
			return client.patch<
				BookingWindowLimits,
				UpdateGlobalWindowLimitsPayload
			>('/salons/current/booking-window-limits', payload, {
				validateBody: parseUpdateGlobalWindowLimitsBody,
				validateResponse: validateBookingWindowLimits,
			})
		},
		updateMasterWindowLimits(
			masterId: string,
			payload: UpdateMasterWindowLimitsPayload,
		) {
			return client.patch<
				BookingWindowLimits,
				UpdateMasterWindowLimitsPayload
			>(
				`/salons/current/booking-window-limits/masters/${encodeURIComponent(masterId)}`,
				payload,
				{
					validateBody: parseUpdateMasterWindowLimitsBody,
					validateResponse: validateBookingWindowLimits,
				},
			)
		},
	}
}

export const bookingsApi = createBookingsApi()

export function getBookingsErrorMessage(error: unknown): string {
	if (error instanceof ApiValidationError) {
		return error.issues.join(' ')
	}
	if (error instanceof ApiError) {
		return error.messages.join(' ')
	}
	if (error instanceof Error && error.message) {
		return error.message
	}
	return 'Не удалось выполнить запрос. Попробуйте позже.'
}
