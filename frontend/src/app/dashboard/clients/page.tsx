import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ClientsPanel } from '@/components/clients/clients-panel'
import { Spinner } from '@/components/ui/spinner'
import { getServerCanCreateBookings } from '@/lib/bookings/access.server'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Клиенты — beauty-crm',
	description: 'База клиентов салона красоты в личном кабинете beauty-crm.',
}

export default function ClientsPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<ClientsContent />
		</Suspense>
	)
}

async function ClientsContent() {
	const profile = await requireCompletedProfile('/dashboard/clients')
	const role = profile.role === 'OWNER' ? 'OWNER' : 'MASTER'

	return (
		<ClientsPanel
			role={role}
			canCreateBookings={role === 'OWNER' ? await getServerCanCreateBookings() : undefined}
			storageScope={`${profile.id}:${profile.salon?.id ?? profile.salon?.slug ?? 'salon'}`}
		/>
	)
}
