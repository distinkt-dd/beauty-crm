import type {
	Booking,
	BookingSlotBooking,
	BookingStatus,
	BookingWindow,
} from '@/lib/bookings'
import type { Service } from '@/lib/services'

export type PublicMasterShowcasePhoto = {
	id: string
	url: string
}

export type PublicSalonMaster = {
	id: string
	name: string
	showcasePhotos: PublicMasterShowcasePhoto[]
}

export type PublicSalon = {
	id: string
	name: string
	slug: string
	bookingStepMinutes: number
	timezone: string
	canCreateBookings?: boolean
	services: Service[]
	masters: PublicSalonMaster[]
}

export type PublicSchedule = {
	stepMinutes: number
	timezone: string
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
}

export type CreatePublicBookingPayload = {
	clientName: string
	clientPhone: string
	clientEmail?: string | null
	serviceId: string
	masterId: string
	date: string
	startTime: string
	wishes?: string | null
}

export type UpdatePublicBookingPayload = {
	masterId?: string
	date?: string
	startTime?: string
	status?: Extract<BookingStatus, 'CANCELLED'>
}

export type PublicBooking = Pick<Booking, 'id' | 'serviceId' | 'serviceName' | 'servicePrice' | 'serviceDurationMinutes' | 'masterId' | 'masterName' | 'date' | 'startTime' | 'status'>

export type PublicBookingReceipt = PublicBooking & { accessCode: string; accessExpiresAt: string }
