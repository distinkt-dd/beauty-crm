import type { Metadata } from 'next'
import { Suspense } from 'react'

import { MasterWaiting } from '@/components/onboarding/master-waiting'
import { OnboardingForm } from '@/components/onboarding/onboarding-form'
import { Spinner } from '@/components/ui/spinner'
import { Toaster } from '@/components/ui/toast'
import { requireOnboardingProfile } from '@/lib/profile/dal'

export const metadata: Metadata = {
	title: 'Настройка профиля — beauty-crm',
	description: 'Выберите роль и настройте профиль для работы с beauty-crm.',
}

export default function OnboardingPage() {
	return (
		<Suspense
			fallback={
				<div className='flex min-h-screen flex-1 items-center justify-center bg-surface-warm py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			}
		>
			<OnboardingContent />
		</Suspense>
	)
}

async function OnboardingContent() {
	const profile = await requireOnboardingProfile()
	const isWaitingMaster = profile.isProfileCompleted && !profile.salon

	return (
		<main className='relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-surface-warm px-4 py-10 sm:px-6'>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute -top-24 -left-20 size-72 rounded-full bg-primary/10 blur-3xl' />
				<div className='absolute -right-20 -bottom-24 size-80 rounded-full bg-primary/10 blur-3xl' />
			</div>
			<div className='relative w-full max-w-[34rem] rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8'>
				{isWaitingMaster ? (
					<MasterWaiting profile={profile} />
				) : (
					<>
						<div className='mb-6 flex flex-col gap-2'>
							<span className='inline-flex w-fit items-center rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground'>
								Настройка профиля
							</span>
							<h1 className='font-heading text-2xl font-bold tracking-tight'>
								Добро пожаловать
								{profile.name ? `, ${profile.name}` : ''}
							</h1>
							<p className='text-sm leading-relaxed text-muted-foreground'>
								Расскажите о себе и выберите роль, чтобы мы
								открыли возможности личного кабинета для
								аккаунта{' '}
								<span className='font-medium text-foreground'>
									{profile.email}
								</span>
								.
							</p>
						</div>
						<OnboardingForm profile={profile} />
					</>
				)}
			</div>
			<Toaster />
		</main>
	)
}
