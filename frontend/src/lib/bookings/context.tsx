'use client'

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useSyncExternalStore,
	type ReactNode,
} from 'react'

import {
	createLocalStorageStore,
	useIsHydrated,
} from '@/lib/storage/local-storage-store'

import { createMockBookings, createTestBooking } from './mock-data'
import type { Booking, BookingStatus } from './types'

export const BOOKINGS_STORAGE_KEY = 'beauty-crm:bookings:v1'

const BOOKING_STATUSES = new Set<string>([
	'created',
	'confirmed',
	'completed',
	'cancelled',
	'no_show',
])

type BookingsContextValue = {
	bookings: Booking[]
	hydrated: boolean
	addTestBooking: () => Booking | null
}

const BookingsContext = createContext<BookingsContextValue | null>(null)

function isBooking(value: unknown): value is Booking {
	if (typeof value !== 'object' || value === null) {
		return false
	}
	const item = value as Record<string, unknown>
	return (
		typeof item.id === 'string' &&
		typeof item.clientName === 'string' &&
		typeof item.phone === 'string' &&
		typeof item.service === 'string' &&
		typeof item.master === 'string' &&
		typeof item.date === 'string' &&
		typeof item.time === 'string' &&
		typeof item.createdAt === 'string' &&
		typeof item.status === 'string' &&
		BOOKING_STATUSES.has(item.status)
	)
}

function parseBookings(raw: string | null): Booking[] | null {
	if (!raw) {
		return null
	}
	try {
		const data: unknown = JSON.parse(raw)
		if (!Array.isArray(data)) {
			return null
		}
		return data.filter(isBooking).map(item => ({
			...item,
			status: item.status as BookingStatus,
		}))
	} catch {
		return null
	}
}

const EMPTY_BOOKINGS: Booking[] = []

const bookingsStore = createLocalStorageStore<Booking[]>({
	key: BOOKINGS_STORAGE_KEY,
	parse: parseBookings,
	fallback: createMockBookings,
	serverSnapshot: EMPTY_BOOKINGS,
})

export function BookingsProvider({ children }: { children: ReactNode }) {
	const bookings = useSyncExternalStore(
		bookingsStore.subscribe,
		bookingsStore.getSnapshot,
		bookingsStore.getServerSnapshot,
	)
	const hydrated = useIsHydrated()

	const addTestBooking = useCallback((): Booking | null => {
		if (!hydrated) {
			return null
		}
		const current = bookingsStore.getSnapshot()
		const created = createTestBooking(current.length + 1)
		bookingsStore.set([...current, created])
		return created
	}, [hydrated])

	const value = useMemo<BookingsContextValue>(
		() => ({ bookings, hydrated, addTestBooking }),
		[addTestBooking, bookings, hydrated],
	)

	return (
		<BookingsContext.Provider value={value}>
			{children}
		</BookingsContext.Provider>
	)
}

export function useBookings(): BookingsContextValue {
	const context = useContext(BookingsContext)
	if (!context) {
		throw new Error('useBookings must be used within BookingsProvider')
	}
	return context
}
