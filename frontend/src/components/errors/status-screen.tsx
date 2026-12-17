import { SparklesIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Logo } from '@/components/landing/shared/logo'

export const statusActionPrimary = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-brand transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-lg sm:w-auto ${focusRing}`

export const statusActionSecondary = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-card/70 px-6 text-sm font-semibold text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-muted sm:w-auto ${focusRing}`

type StatusScreenProps = {
	code: string
	badge: string
	title: ReactNode
	description: ReactNode
	actions?: ReactNode
	meta?: ReactNode
}

export function StatusScreen({
	code,
	badge,
	title,
	description,
	actions,
	meta,
}: StatusScreenProps) {
	return (
		<main className='relative isolate flex min-h-screen flex-1 flex-col overflow-hidden bg-surface-warm'>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute -top-32 -left-24 size-80 rounded-full bg-primary/15 blur-3xl' />
				<div className='absolute -right-24 -bottom-32 size-96 rounded-full bg-primary/10 blur-3xl' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute top-16 right-[8%] size-64 opacity-60' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute bottom-12 left-[6%] hidden size-64 opacity-50 sm:block' />
				<SparklesIcon className='landing-float absolute top-28 left-[14%] hidden size-6 text-primary/35 sm:block' />
				<SparklesIcon className='landing-float-slow absolute right-[16%] bottom-28 hidden size-5 text-primary/30 lg:block' />
			</div>

			<header className='relative z-10 mx-auto flex w-full max-w-[80rem] items-center px-5 py-5 sm:px-8'>
				<Logo />
			</header>

			<div className='relative z-10 flex flex-1 items-center justify-center px-4 pt-4 pb-16 sm:px-6'>
				<section className='relative w-full max-w-[34rem] overflow-hidden rounded-[2rem] border border-primary/20 bg-card/90 px-6 py-10 text-center shadow-card backdrop-blur-sm sm:px-10 sm:py-12'>
					<div
						aria-hidden='true'
						className='pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-primary/10 blur-3xl'
					/>
					<div
						aria-hidden='true'
						className='pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/0 via-primary to-primary/0'
					/>

					<div className='relative'>
						<span className='inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground'>
							<SparklesIcon aria-hidden='true' className='size-3.5' />
							{badge}
						</span>

						<p
							aria-hidden='true'
							className='mt-6 bg-gradient-to-br from-primary via-primary to-primary-hover bg-clip-text font-heading text-[5.5rem] leading-none font-extrabold tracking-[-0.06em] text-transparent sm:text-[7rem]'
						>
							{code}
						</p>

						<h1 className='mt-4 font-heading text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl'>
							{title}
						</h1>
						<p className='mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base'>
							{description}
						</p>

						{actions && (
							<div className='mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4'>
								{actions}
							</div>
						)}

						{meta && (
							<p className='mt-5 text-xs text-muted-foreground'>{meta}</p>
						)}
					</div>
				</section>
			</div>
		</main>
	)
}
