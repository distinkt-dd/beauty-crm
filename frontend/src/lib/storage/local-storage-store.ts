'use client'

import { useSyncExternalStore } from 'react'

type LocalStorageStoreOptions<T> = {
	key: string
	parse: (raw: string | null) => T | null
	fallback: () => T
	serverSnapshot: T
}

export type LocalStorageStore<T> = {
	subscribe: (listener: () => void) => () => void
	getSnapshot: () => T
	getServerSnapshot: () => T
	set: (value: T) => void
}

export function createLocalStorageStore<T>({
	key,
	parse,
	fallback,
	serverSnapshot,
}: LocalStorageStoreOptions<T>): LocalStorageStore<T> {
	let snapshot = serverSnapshot
	let loaded = false
	const listeners = new Set<() => void>()

	function write(value: T) {
		try {
			window.localStorage.setItem(key, JSON.stringify(value))
		} catch {
			// Storage can be unavailable in private mode; keep state in memory.
		}
	}

	return {
		subscribe(listener) {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		getSnapshot() {
			if (loaded) {
				return snapshot
			}

			let raw: string | null = null
			try {
				raw = window.localStorage.getItem(key)
			} catch {
				raw = null
			}

			const parsed = parse(raw)
			if (parsed !== null) {
				snapshot = parsed
			} else {
				snapshot = fallback()
				write(snapshot)
			}
			loaded = true
			return snapshot
		},
		getServerSnapshot() {
			return serverSnapshot
		},
		set(value) {
			snapshot = value
			loaded = true
			write(value)
			for (const listener of listeners) {
				listener()
			}
		},
	}
}

const emptySubscribe = () => () => {}

export function useIsHydrated(): boolean {
	return useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	)
}
