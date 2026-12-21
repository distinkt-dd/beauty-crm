import type { Metadata } from 'next'
import { Suspense } from 'react'

import { BookingsPanel } from '@/components/bookings/bookings-panel'
import { Spinner } from '@/components/ui/spinner'
import { getServerCanCreateBookings } from '@/lib/bookings/access.server'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Записи — beauty-crm',
	description: 'Журнал онлайн-записей салона.',
}

export default function BookingsPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<BookingsContent />
		</Suspense>
	)
}

async function BookingsContent() {
	const profile = await requireCompletedProfile('/dashboard/bookings')
	const role = profile.role === 'OWNER' ? 'OWNER' : 'MASTER'

	return (
		<BookingsPanel
			role={role}
			canCreateBookings={role === 'OWNER' ? await getServerCanCreateBookings() : undefined}
			storageScope={`${profile.id}:${profile.salon?.id ?? profile.salon?.slug ?? 'salon'}`}
		/>
	)
}
