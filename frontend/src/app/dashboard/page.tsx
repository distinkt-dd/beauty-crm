import { Suspense } from 'react'

import { Spinner } from '@/components/ui/spinner'
import { verifySession } from '@/lib/auth/dal'

export default function DashboardPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<DashboardContent />
		</Suspense>
	)
}

async function DashboardContent() {
	const user = await verifySession('/dashboard')

	return (
		<section className='flex flex-col gap-1.5'>
			<h1 className='font-heading text-2xl font-semibold tracking-tight'>
				Обзор
			</h1>
			<p className='text-sm text-muted-foreground'>
				Добро пожаловать, {user.email}.
			</p>
		</section>
	)
}
