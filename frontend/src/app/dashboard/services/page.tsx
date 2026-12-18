import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { ServicesManager } from '@/components/services/services-manager'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Услуги — beauty-crm',
	description: 'Управление услугами салона в личном кабинете beauty-crm.',
}

export default function ServicesPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<ServicesContent />
		</Suspense>
	)
}

async function ServicesContent() {
	const profile = await requireCompletedProfile('/dashboard/services')
	if (profile.role !== 'OWNER') {
		redirect('/dashboard')
	}

	return <ServicesManager />
}
