import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { Toaster } from '@/components/ui/toast'

export default function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<main className='relative flex min-h-screen flex-1 items-center justify-center bg-surface-warm px-4 py-8 pt-20 sm:px-6 sm:pt-8'>
			<Link
				href='/'
				aria-label='На главную'
				className='absolute top-4 left-4 inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:top-6 sm:left-6'
			>
				<ArrowLeftIcon aria-hidden='true' className='size-4' />
			</Link>
			<div className='relative w-full max-w-[26rem] rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8'>
				{children}
			</div>
			<Toaster />
		</main>
	)
}
