import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { InvitationAcceptance } from '@/components/invitations/invitation-acceptance'
import { Spinner } from '@/components/ui/spinner'
import { getCurrentUser } from '@/lib/auth/dal'
import { getServerProfile } from '@/lib/profile/dal'
import { getServerInvitation } from '@/lib/profile/server'

export const metadata: Metadata = {
	title: 'Приглашение — beauty-crm',
	description: 'Приглашение мастера в салон beauty-crm.',
}

type InvitePageProps = {
	params: Promise<{ token: string }>
}

export default function InvitePage({ params }: InvitePageProps) {
	return (
		<Suspense
			fallback={
				<div className='flex min-h-screen items-center justify-center bg-surface-warm py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<InviteContent params={params} />
		</Suspense>
	)
}

async function InviteContent({ params }: InvitePageProps) {
	const { token } = await params
	const invitation = await getServerInvitation(token)
	if (!invitation) {
		notFound()
	}
	const user = await getCurrentUser()
	const profile = user ? await getServerProfile() : null

	return (
		<InvitationAcceptance
			token={token}
			invitation={invitation}
			userEmail={user?.email ?? null}
			currentName={profile?.name ?? null}
		/>
	)
}
