'use client'

import { useEffect } from 'react'

export function LandingMotion() {
	useEffect(() => {
		const elements = Array.from(
			document.querySelectorAll<HTMLElement>('[data-reveal]'),
		)

		if (
			elements.length === 0 ||
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return
		}

		const observer = new IntersectionObserver(
			entries => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue

					entry.target.classList.add('is-visible')
					observer.unobserve(entry.target)
				}
			},
			{ threshold: 0.12, rootMargin: '0px 0px -48px 0px' },
		)

		for (const element of elements) {
			observer.observe(element)
		}

		return () => observer.disconnect()
	}, [])

	return null
}
