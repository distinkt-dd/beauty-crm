import type { BookingStatus } from '@/lib/bookings'

export type Client = {
	clientPhone: string
	clientName: string
	clientEmail: string | null
	notes: string | null
	visitsCount: number
	lastVisitDate: string
	lastVisitTime: string
	firstVisitDate: string
	totalSpent: number
	lastServiceName: string
	lastMasterName: string
	masterNames: string[]
}

export type ClientVisit = {
	id: string
	serviceName: string
	servicePrice: number
	masterName: string
	date: string
	startTime: string
	wishes: string | null
	status: BookingStatus
}

export type ClientDetail = Client & {
	bookings: ClientVisit[]
}
