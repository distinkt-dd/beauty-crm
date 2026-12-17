import { Underline } from '@/components/landing/shared/underline'

import { audienceItems } from './data'

export function LandingAudience() {
	return (
		<section
			id='features'
			aria-labelledby='audience-heading'
			className='relative isolate scroll-mt-28 overflow-hidden py-20 sm:py-24 lg:py-28'
		>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute top-1/2 -left-40 size-[26rem] -translate-y-1/2 rounded-full bg-primary/5 blur-3xl' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute top-8 -right-16 size-64 opacity-60' />
			</div>

			<div className='mx-auto w-full max-w-[80rem] px-5 sm:px-8'>
				<h2
					id='audience-heading'
					data-reveal
					className='text-center font-heading text-3xl leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.75rem]'
				>
					Польза для{' '}
					<span className='relative inline-block'>
						каждого
						<Underline className='-bottom-2 left-0 h-2.5 w-full' />
					</span>
				</h2>

				<div className='mt-12 grid gap-5 sm:mt-14 md:grid-cols-3 lg:gap-6'>
					{audienceItems.map((item, index) => (
						<article
							key={item.title}
							data-reveal
							className={`landing-reveal-delay-${index + 1} group flex items-start gap-5 rounded-3xl border border-border bg-card/70 p-6 shadow-xs backdrop-blur-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-md sm:p-7`}
						>
							<span className='flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary transition-transform duration-300 group-hover:scale-105'>
								<item.icon aria-hidden='true' className='size-6' />
							</span>
							<div>
								<h3 className='text-lg font-semibold tracking-tight text-foreground sm:text-xl'>
									{item.title}
								</h3>
								<p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]'>
									{item.description}
								</p>
							</div>
						</article>
					))}
				</div>
			</div>
		</section>
	)
}
