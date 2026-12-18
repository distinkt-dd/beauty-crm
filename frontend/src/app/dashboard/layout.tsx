import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'

import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Дашборд — beauty-crm',
	description: 'Личный кабинет beauty-crm.',
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense
			fallback={
				<div className='flex min-h-screen flex-1 items-center justify-center bg-surface-warm py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<DashboardLayoutContent>{children}</DashboardLayoutContent>
		</Suspense>
	)
}

async function DashboardLayoutContent({
	children,
}: {
	children: ReactNode
}) {
	const profile = await requireCompletedProfile('/dashboard')

	return (
		<DashboardShell
			role={profile.role}
			user={{
				name: profile.name,
				email: profile.email,
				avatarUrl: profile.avatarUrl,
			}}
		>
			{children}
		</DashboardShell>
	)
}
