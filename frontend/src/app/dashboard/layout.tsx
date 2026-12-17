import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { DashboardShell } from '@/components/dashboard/dashboard-shell'

export const metadata: Metadata = {
	title: 'Дашборд — beauty-crm',
	description: 'Личный кабинет beauty-crm.',
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
	return <DashboardShell>{children}</DashboardShell>
}
