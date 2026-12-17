import type { Booking } from './types'

export function createMockBookings(): Booking[] {
	return [
		{
			id: 'mock-booking-1',
			clientName: 'Анна Смирнова',
			phone: '+7 (999) 123-45-67',
			service: 'Маникюр + гель-лак',
			master: 'Анна Ковалёва',
			date: '2026-12-18',
			time: '10:00',
			status: 'confirmed',
			createdAt: '2026-12-16T09:15:00.000Z',
		},
		{
			id: 'mock-booking-2',
			clientName: 'Мария Петрова',
			phone: '+7 (999) 234-56-78',
			service: 'Педикюр',
			master: 'Ольга Кузнецова',
			date: '2026-12-18',
			time: '12:00',
			status: 'created',
			createdAt: '2026-12-16T10:40:00.000Z',
		},
		{
			id: 'mock-booking-3',
			clientName: 'Екатерина Соколова',
			phone: '+7 (999) 345-67-89',
			service: 'Окрашивание волос',
			master: 'Мария Соколова',
			date: '2026-12-19',
			time: '14:30',
			status: 'confirmed',
			createdAt: '2026-12-16T12:05:00.000Z',
		},
		{
			id: 'mock-booking-4',
			clientName: 'Ольга Николаева',
			phone: '+7 (999) 456-78-90',
			service: 'Укладка',
			master: 'Мария Соколова',
			date: '2026-12-20',
			time: '16:00',
			status: 'created',
			createdAt: '2026-12-17T08:25:00.000Z',
		},
	]
}

const TEST_TIMES = ['09:00', '11:30', '15:00', '17:30'] as const
const TEST_SERVICES = [
	'Маникюр + гель-лак',
	'Педикюр',
	'Окрашивание волос',
	'Укладка',
] as const

export function createTestBooking(index: number): Booking {
	return {
		id: `test-booking-${Date.now()}`,
		clientName: `Тестовый клиент ${index}`,
		phone: '+7 (999) 000-00-00',
		service: TEST_SERVICES[index % TEST_SERVICES.length],
		master: index % 2 === 0 ? 'Анна Ковалёва' : 'Мария Соколова',
		date: '2026-12-21',
		time: TEST_TIMES[index % TEST_TIMES.length],
		status: 'created',
		createdAt: new Date().toISOString(),
	}
}
