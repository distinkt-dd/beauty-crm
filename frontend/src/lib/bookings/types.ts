export type BookingStatus =
	| 'created'
	| 'confirmed'
	| 'completed'
	| 'cancelled'
	| 'no_show'

export type Booking = {
	id: string
	clientName: string
	phone: string
	service: string
	master: string
	date: string
	time: string
	status: BookingStatus
	createdAt: string
}
