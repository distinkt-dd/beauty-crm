import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ProfileSettings } from '@/components/profile/profile-settings'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Профиль — beauty-crm',
	description: 'Настройки профиля и салона в личном кабинете beauty-crm.',
}

export default function ProfilePage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<ProfileContent />
		</Suspense>
	)
}

async function ProfileContent() {
	const profile = await requireCompletedProfile('/dashboard/profile')

	return <ProfileSettings profile={profile} />
}
