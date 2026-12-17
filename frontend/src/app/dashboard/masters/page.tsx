import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { MastersManager } from '@/components/masters/masters-manager'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Мастеры — beauty-crm',
	description: 'Управление мастерами салона в личном кабинете beauty-crm.',
}

export default function MastersPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<MastersContent />
		</Suspense>
	)
}

async function MastersContent() {
	const profile = await requireCompletedProfile('/dashboard/masters')
	if (profile.role !== 'OWNER') {
		redirect('/dashboard')
	}

	return <MastersManager />
}
