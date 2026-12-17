import { useSyncExternalStore } from 'react'

function subscribeToScroll(onStoreChange: () => void) {
	window.addEventListener('scroll', onStoreChange, { passive: true })
	window.addEventListener('resize', onStoreChange)

	return () => {
		window.removeEventListener('scroll', onStoreChange)
		window.removeEventListener('resize', onStoreChange)
	}
}

function getScrollSnapshot() {
	return window.scrollY > 8
}

function getServerScrollSnapshot() {
	return false
}

export function useHeaderScroll() {
	return useSyncExternalStore(
		subscribeToScroll,
		getScrollSnapshot,
		getServerScrollSnapshot,
	)
}
