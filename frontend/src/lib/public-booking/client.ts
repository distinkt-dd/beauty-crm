import { createApiClient } from '@/lib/api'

import type {
	CreatePublicBookingPayload,
	PublicBooking,
	PublicSalon,
	PublicSchedule,
	UpdatePublicBookingPayload,
} from './types'
import {
	parseCreatePublicBookingBody,
	parseUpdatePublicBookingBody,
	validatePublicBooking,
	validatePublicBookings,
	validatePublicSalon,
	validatePublicSchedule,
} from './validation'

const publicApi = createApiClient({ credentials: 'omit' })

function salonPath(slug: string): string {
	return `/public/salons/${encodeURIComponent(slug)}`
}

export function createPublicBookingApi(client = publicApi) {
	return {
		getSalon(slug: string) {
			return client.get<PublicSalon>(salonPath(slug), {
				validateResponse: validatePublicSalon,
			})
		},
		getSchedule(slug: string, masterId?: string) {
			return client.get<PublicSchedule>(
				`${salonPath(slug)}/schedule`,
				{
					query: {
						masterId: masterId || undefined,
					},
					validateResponse: validatePublicSchedule,
				},
			)
		},
		getBookings(slug: string, phone: string) {
			return client.get<PublicBooking[]>(
				`${salonPath(slug)}/bookings`,
				{
					query: { phone },
					validateResponse: validatePublicBookings,
				},
			)
		},
		createBooking(slug: string, payload: CreatePublicBookingPayload) {
			return client.post<PublicBooking, CreatePublicBookingPayload>(
				`${salonPath(slug)}/bookings`,
				payload,
				{
					validateBody: parseCreatePublicBookingBody,
					validateResponse: validatePublicBooking,
				},
			)
		},
		updateBooking(
			slug: string,
			bookingId: string,
			payload: UpdatePublicBookingPayload,
		) {
			return client.patch<PublicBooking, UpdatePublicBookingPayload>(
				`${salonPath(slug)}/bookings/${encodeURIComponent(bookingId)}`,
				payload,
				{
					validateBody: parseUpdatePublicBookingBody,
					validateResponse: validatePublicBooking,
				},
			)
		},
	}
}

export const publicBookingApi = createPublicBookingApi()
