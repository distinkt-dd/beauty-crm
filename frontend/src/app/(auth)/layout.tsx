import type { ReactNode } from 'react'

import { Toaster } from '@/components/ui/toast'

export default function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<main className='flex min-h-screen flex-1 items-center justify-center bg-surface-warm px-4 py-8 sm:px-6'>
			<div className='relative w-full max-w-[26rem] rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8'>
				{children}
			</div>
			<Toaster />
		</main>
	)
}
