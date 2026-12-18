import type { BookingStatus } from './types'

export const BOOKING_STATUS_META: Record<
	BookingStatus,
	{ label: string; className: string }
> = {
	CREATED: {
		label: 'Ожидает',
		className: 'border-border bg-card text-foreground',
	},
	CONFIRMED: {
		label: 'Подтверждена',
		className: 'border-transparent bg-info-soft text-info',
	},
	COMPLETED: {
		label: 'Завершена',
		className: 'border-transparent bg-success-soft text-success',
	},
	CANCELLED: {
		label: 'Отменена',
		className: 'border-transparent bg-destructive/10 text-destructive',
	},
	NO_SHOW: {
		label: 'Неявка',
		className: 'border-transparent bg-warning-soft text-warning-foreground',
	},
}

export const BOOKING_STATUS_ITEMS: ReadonlyArray<{
	value: BookingStatus
	label: string
}> = (
	Object.entries(BOOKING_STATUS_META) as Array<
		[BookingStatus, { label: string }]
	>
).map(([value, meta]) => ({ value, label: meta.label }))

const priceFormatter = new Intl.NumberFormat('ru-RU')

export function formatBookingPrice(price: number): string {
	return `${priceFormatter.format(price)} ₽`
}

export function toDateString(date: Date): string {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export function parseDateString(value: string): Date {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

export function getMonthKey(date: Date): string {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	return `${year}-${month}`
}

export function getMonthStart(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function formatDateLong(value: string): string {
	return parseDateString(value).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

export function formatBookingDate(value: string): string {
	return parseDateString(value).toLocaleDateString('ru-RU', {
		weekday: 'short',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

export function formatMonthTitle(date: Date): string {
	const label = date.toLocaleDateString('ru-RU', {
		month: 'long',
		year: 'numeric',
	})
	return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatTime(value: string): string {
	return value.slice(0, 5)
}
