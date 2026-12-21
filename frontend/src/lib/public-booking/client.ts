import { createApiClient } from '@/lib/api'

import type {
	CreatePublicBookingPayload,
	PublicBooking,
	PublicBookingReceipt,
	PublicSalon,
	PublicSchedule,
	UpdatePublicBookingPayload,
} from './types'
import {
	parseCreatePublicBookingBody,
	parseUpdatePublicBookingBody,
	validatePublicBooking,
	validatePublicBookingReceipt,
	validatePublicSalon,
	validatePublicSchedule,
} from './validation'

const publicApi = createApiClient({ credentials: 'omit' })

function salonPath(slug: string): string {
	return `/public/salons/${encodeURIComponent(slug)}`
}

export function parseBookingAccessCode(value: string) {
	const trimmed = value.trim()
	const pattern = /^([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\.([A-Za-z0-9_-]{43})$/i
	const match = pattern.exec(trimmed)
	return match ? { id: match[1], authorization: 'Bearer ' + match[2] } : null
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
		getBooking(slug: string, accessCode: string) {
			const access = parseBookingAccessCode(accessCode)
			if (!access) throw new Error('Введите код, полученный при записи.')
			return client.get<PublicBooking>(
				salonPath(slug) + '/bookings/' + encodeURIComponent(access.id),
				{ headers: { Authorization: access.authorization }, validateResponse: validatePublicBooking },
			)
		},
		createBooking(slug: string, payload: CreatePublicBookingPayload) {
			return client.post<PublicBookingReceipt, CreatePublicBookingPayload>(
				`${salonPath(slug)}/bookings`,
				payload,
				{
					validateBody: parseCreatePublicBookingBody,
					validateResponse: validatePublicBookingReceipt,
				},
			)
		},
		updateBooking(
			slug: string,
			accessCode: string,
			payload: UpdatePublicBookingPayload,
		) {
			const access = parseBookingAccessCode(accessCode)
			if (!access) throw new Error('Введите код, полученный при записи.')
			return client.patch<PublicBooking, UpdatePublicBookingPayload>(
				`${salonPath(slug)}/bookings/${encodeURIComponent(access.id)}`,
				payload,
				{
					headers: { Authorization: access.authorization },
					validateBody: parseUpdatePublicBookingBody,
					validateResponse: validatePublicBooking,
				},
			)
		},
	}
}

export const publicBookingApi = createPublicBookingApi()
