import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AnalyticsPanel } from '@/components/analytics/analytics-panel'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Аналитика — beauty-crm',
	description:
		'Статистика и графики салона: выручка, записи, клиенты и загрузка мастеров.',
}

export default function AnalyticsPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<AnalyticsContent />
		</Suspense>
	)
}

async function AnalyticsContent() {
	const profile = await requireCompletedProfile('/dashboard/analytics')
	const role = profile.role === 'OWNER' ? 'OWNER' : 'MASTER'

	return <AnalyticsPanel role={role} />
}
