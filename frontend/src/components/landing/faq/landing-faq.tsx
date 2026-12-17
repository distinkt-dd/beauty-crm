'use client'

import { PlusIcon } from 'lucide-react'

import { Underline } from '@/components/landing/shared/underline'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion'

import { faqItems } from './data'

export function LandingFaq() {
	return (
		<section
			id='faq'
			aria-labelledby='faq-heading'
			className='relative isolate scroll-mt-28 overflow-hidden py-16 sm:py-20 lg:py-24'
		>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute top-1/3 -right-40 size-[24rem] -translate-y-1/2 rounded-full bg-primary/5 blur-3xl' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute top-4 -left-16 size-64 opacity-50' />
			</div>

			<div className='mx-auto w-full max-w-[80rem] px-5 sm:px-8'>
				<h2
					id='faq-heading'
					data-reveal
					className='text-center font-heading text-2xl leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-3xl lg:text-4xl'
				>
					Частые{' '}
					<span className='relative inline-block'>
						вопросы
						<Underline className='-bottom-2 left-0 h-2.5 w-full' />
					</span>
				</h2>

				<Accordion
					data-reveal
					className='landing-reveal-delay-1 mt-8 overflow-hidden rounded-3xl border border-border bg-card/70 px-5 shadow-sm backdrop-blur-sm sm:mt-10 sm:px-7'
				>
					{faqItems.map(item => (
						<AccordionItem key={item.value} value={item.value}>
							<AccordionTrigger className='items-center gap-4 py-5 text-base font-medium text-foreground hover:no-underline sm:py-6 sm:text-lg [&_[data-slot=accordion-trigger-icon]]:hidden'>
								{item.question}
								<span className='flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background/70 text-muted-foreground transition-colors duration-200 group-aria-expanded/accordion-trigger:border-primary/30 group-aria-expanded/accordion-trigger:bg-accent group-aria-expanded/accordion-trigger:text-primary'>
									<PlusIcon
										aria-hidden='true'
										className='size-4 transition-transform duration-300 group-aria-expanded/accordion-trigger:rotate-45'
									/>
								</span>
							</AccordionTrigger>
							<AccordionContent className='pr-1 pb-5 text-sm leading-relaxed text-muted-foreground sm:pr-8 sm:pb-6 sm:text-[0.9375rem]'>
								{item.answer}
							</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
			</div>
		</section>
	)
}
