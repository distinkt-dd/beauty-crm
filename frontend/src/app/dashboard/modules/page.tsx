import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ModulesWorkspace } from '@/components/modules/modules-workspace'
import { Spinner } from '@/components/ui/spinner'
import { verifySession } from '@/lib/auth/dal'

export const metadata: Metadata = {
	title: 'Модули — beauty-crm',
	description: 'Управление модулями личного кабинета beauty-crm.',
}

export default function ModulesPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<ModulesContent />
		</Suspense>
	)
}

async function ModulesContent() {
	await verifySession('/dashboard/modules')

	return <ModulesWorkspace />
}
