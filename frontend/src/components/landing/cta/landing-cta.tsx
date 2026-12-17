import { ShieldCheckIcon, SparklesIcon } from 'lucide-react'
import Link from 'next/link'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Underline } from '@/components/landing/shared/underline'

import { ctaContent } from './data'

const actionClasses = {
	primary:
		'bg-primary text-primary-foreground shadow-brand hover:bg-primary-hover hover:shadow-lg',
	secondary:
		'border border-border bg-card/70 text-foreground hover:bg-muted',
} as const

export function LandingCta() {
	return (
		<section aria-labelledby='cta-heading' className='py-16 sm:py-20 lg:py-24'>
			<div className='mx-auto w-full max-w-[80rem] px-5 sm:px-8'>
				<div
					data-reveal
					className='relative isolate overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-r from-accent/70 via-surface-warm/80 to-accent/60 px-6 py-16 text-center shadow-sm sm:px-10 sm:py-20 lg:py-24'
				>
					<div
						aria-hidden='true'
						className='pointer-events-none absolute inset-0 -z-10'
					>
						<div className='absolute -top-24 -left-20 size-64 rounded-full bg-primary/15 blur-3xl' />
						<div className='absolute -right-20 -bottom-24 size-72 rounded-full bg-primary/10 blur-3xl' />
						<div className='landing-dot-grid landing-dot-grid-fade absolute -top-6 -right-10 size-56 opacity-60' />
						<SparklesIcon className='landing-float absolute top-10 left-[12%] hidden size-6 text-primary/35 sm:block' />
					</div>

					<h2
						id='cta-heading'
						className='mx-auto max-w-4xl font-heading text-3xl leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-4xl lg:text-5xl'
					>
						{ctaContent.title.before}
						<span className='relative inline-block'>
							{ctaContent.title.accent}
							<Underline className='-bottom-2 left-0 h-3 w-full' />
						</span>
						{ctaContent.title.after}
					</h2>
					<p className='mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg'>
						{ctaContent.description}
					</p>
					<div
						data-reveal
						className='landing-reveal-delay-1 relative mx-auto mt-8 max-w-3xl overflow-hidden rounded-[1.75rem] border border-primary/25 bg-card/90 p-4 text-left shadow-md backdrop-blur-sm sm:p-6'
					>
						<div
							aria-hidden='true'
							className='pointer-events-none absolute -top-20 -right-16 size-48 rounded-full bg-primary/10 blur-3xl'
						/>
						<div className='relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'>
							<div className='min-w-0'>
								<span className='inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground'>
									<SparklesIcon aria-hidden='true' className='size-3.5' />
									{ctaContent.offer.badge}
								</span>
								<p className='mt-4 font-heading text-xl leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-2xl'>
									{ctaContent.offer.title}
								</p>
								<p className='mt-2 max-w-md text-sm leading-relaxed text-muted-foreground'>
									{ctaContent.offer.description}
								</p>
							</div>

							<div className='relative flex shrink-0 flex-col justify-center rounded-2xl border border-primary/15 bg-surface-warm px-4 py-4 sm:min-w-[13rem] sm:px-5'>
								<span className='absolute -top-3 right-4 rounded-full bg-primary px-2.5 py-1 text-[0.6875rem] font-bold text-primary-foreground shadow-brand'>
									{ctaContent.offer.discount}
								</span>
								<p className='text-xs font-medium text-muted-foreground'>
									{ctaContent.offer.note}
								</p>
								<div className='mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1'>
									<span className='font-heading text-3xl leading-none font-extrabold tracking-[-0.03em] text-primary sm:text-4xl'>
										{ctaContent.offer.price}
									</span>
									<span className='text-sm font-medium text-muted-foreground line-through'>
										{ctaContent.offer.oldPrice}
									</span>
								</div>
							</div>
						</div>
					</div>
					<div className='mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4'>
						{ctaContent.actions.map(action => (
							<Link
								key={action.href}
								href={action.href}
								className={`inline-flex h-12 w-full items-center justify-center rounded-full px-7 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5 sm:w-auto ${actionClasses[action.variant]} ${focusRing}`}
							>
								{action.label}
							</Link>
						))}
					</div>
					<p className='mx-auto mt-6 flex w-full max-w-3xl items-center justify-center gap-2 rounded-2xl border border-primary/15 bg-card/60 px-4 py-2.5 text-xs leading-snug font-medium text-foreground/80 backdrop-blur-sm sm:rounded-full sm:text-sm'>
						<ShieldCheckIcon
							aria-hidden='true'
							className='size-4 shrink-0 text-primary'
						/>
						<span>{ctaContent.guarantee}</span>
					</p>
				</div>
			</div>
		</section>
	)
}
