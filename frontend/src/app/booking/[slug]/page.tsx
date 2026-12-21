import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PublicBookingClient } from '@/components/public-booking/public-booking-client'
import { Spinner } from '@/components/ui/spinner'
import { getServerPublicSalon } from '@/lib/public-booking/server'

type BookingPageProps = {
	params: Promise<{ slug: string }>
}

export async function generateMetadata({
	params,
}: BookingPageProps): Promise<Metadata> {
	const { slug } = await params
	const salon = await getServerPublicSalon(slug)
	if (!salon) {
		return { title: 'Онлайн-запись — beauty-crm' }
	}
	return {
		title: `Онлайн-запись — ${salon.name}`,
		description: `Запишитесь в салон ${salon.name} онлайн и управляйте своими записями.`,
	}
}

export default function PublicBookingPage({ params }: BookingPageProps) {
	return (
		<Suspense
			fallback={
				<div className='flex min-h-screen items-center justify-center bg-surface-warm py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<PublicBookingContent params={params} />
		</Suspense>
	)
}

async function PublicBookingContent({ params }: BookingPageProps) {
	const { slug } = await params
	const salon = await getServerPublicSalon(slug)
	if (!salon) {
		notFound()
	}
	return <PublicBookingClient salon={salon} />
}
