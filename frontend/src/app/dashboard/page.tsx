import { Building2Icon, CrownIcon, ScissorsIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { PublicBookingLinkCard } from '@/components/dashboard/public-booking-link-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { requireCompletedProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Обзор — beauty-crm',
	description: 'Главная страница личного кабинета beauty-crm.',
}

export default function DashboardPage() {
	return (
		<Suspense
			fallback={
				<div className='flex flex-1 items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<DashboardContent />
		</Suspense>
	)
}

async function DashboardContent() {
	const profile = await requireCompletedProfile('/dashboard')
	const roleLabel =
		profile.role === 'OWNER' ? 'Владелец салона' : 'Мастер'

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<div className='flex flex-col gap-1.5'>
					<h1 className='font-heading text-2xl font-semibold tracking-tight'>
						Обзор
					</h1>
					<p className='text-sm text-muted-foreground'>
						Добро пожаловать, {profile.name ?? profile.email}.
					</p>
				</div>
				<Button
					variant='outline'
					nativeButton={false}
					render={<Link href='/dashboard/profile' />}
					className='rounded-lg'
				>
					Настройки профиля
				</Button>
			</div>

			<div className='grid gap-4 sm:grid-cols-2'>
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							{profile.role === 'OWNER' ? (
								<CrownIcon
									aria-hidden='true'
									className='size-4 text-primary'
								/>
							) : (
								<ScissorsIcon
									aria-hidden='true'
									className='size-4 text-primary'
								/>
							)}
							Ваш профиль
						</CardTitle>
						<CardDescription>{profile.email}</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-3 text-sm'>
						<div className='flex items-center justify-between gap-3'>
							<span className='text-muted-foreground'>Имя</span>
							<span className='font-medium'>
								{profile.name ?? '—'}
							</span>
						</div>
						<div className='flex items-center justify-between gap-3'>
							<span className='text-muted-foreground'>
								Телефон
							</span>
							<span className='font-medium'>
								{profile.phone}
							</span>
						</div>
						<div className='flex items-center justify-between gap-3'>
							<span className='text-muted-foreground'>Роль</span>
							<Badge variant='secondary'>{roleLabel}</Badge>
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<Building2Icon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Ваш салон
						</CardTitle>
						<CardDescription>
							{profile.salon?.slug ?? 'Салон не указан'}
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-3 text-sm'>
						<div className='flex items-center justify-between gap-3'>
							<span className='text-muted-foreground'>
								Название
							</span>
							<span className='font-medium'>
								{profile.salon?.name ?? '—'}
							</span>
						</div>
						<div className='flex items-center justify-between gap-3'>
							<span className='text-muted-foreground'>
								Роль в салоне
							</span>
							<Badge variant='secondary'>{roleLabel}</Badge>
						</div>
					</CardContent>
				</Card>
			</div>

			{profile.salon && (
				<PublicBookingLinkCard
					salonName={profile.salon.name}
					salonSlug={profile.salon.slug}
				/>
			)}
		</section>
	)
}
