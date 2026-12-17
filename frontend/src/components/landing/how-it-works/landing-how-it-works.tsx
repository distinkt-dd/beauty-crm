import { ArrowRightIcon } from 'lucide-react'
import { Fragment } from 'react'

import { Underline } from '@/components/landing/shared/underline'

import { howItWorksSteps } from './data'

export function LandingHowItWorks() {
	return (
		<section
			id='how-it-works'
			aria-labelledby='how-it-works-heading'
			className='relative isolate scroll-mt-28 overflow-hidden bg-gradient-to-b from-transparent via-surface-warm/35 to-transparent py-20 sm:py-24 lg:py-28'
		>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute top-1/2 -right-44 size-[28rem] -translate-y-1/2 rounded-full bg-primary/5 blur-3xl' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute bottom-6 -left-20 size-64 opacity-50' />
			</div>

			<div className='mx-auto w-full max-w-[80rem] px-5 sm:px-8'>
				<h2
					id='how-it-works-heading'
					data-reveal
					className='mx-auto max-w-4xl text-center font-heading text-3xl leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.75rem]'
				>
					Три шага до{' '}
					<span className='relative inline-block'>
						автоматизации
						<Underline className='-bottom-2 left-0 h-2.5 w-full' />
					</span>{' '}
					салона
				</h2>

				<div className='mt-12 flex flex-col gap-4 sm:mt-14 lg:flex-row lg:items-stretch lg:gap-5'>
					{howItWorksSteps.map((step, index) => (
						<Fragment key={step.number}>
							<article
								data-reveal
								className={`landing-reveal-delay-${index + 1} group flex flex-1 items-start gap-5 rounded-3xl border border-border bg-card/80 p-6 shadow-xs backdrop-blur-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-md sm:p-7`}
							>
								<span className='flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-2xl font-bold tracking-tight text-primary ring-1 ring-primary/10 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105'>
									{step.number}
								</span>
								<div>
									<h3 className='text-lg font-semibold tracking-tight text-foreground sm:text-xl'>
										{step.title}
									</h3>
									<p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]'>
										{step.description}
									</p>
								</div>
							</article>

							{index < howItWorksSteps.length - 1 && (
								<span
									aria-hidden='true'
									className='mx-auto hidden size-10 shrink-0 items-center justify-center self-center rounded-full border border-border bg-card text-muted-foreground shadow-xs lg:flex'
								>
									<ArrowRightIcon className='size-4' />
								</span>
							)}
						</Fragment>
					))}
				</div>
			</div>
		</section>
	)
}
