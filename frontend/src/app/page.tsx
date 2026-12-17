import type { Metadata } from 'next'

import { LandingHeader } from '@/components/landing/header'

export const metadata: Metadata = {
	title: 'beauty-crm — CRM для бьюти-салона',
	description:
		'Онлайн-запись для клиентов, расписание для мастеров и честная конверсия для владельца — в одном спокойном кабинете.',
}

export default function Home() {
	return (
		<div className='flex min-h-screen flex-col bg-background'>
			<LandingHeader />
			<main className='flex-1' />
		</div>
	)
}
