import Link from 'next/link'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Logo } from '@/components/landing/shared/logo'

import { footerColumns } from './data'

export function LandingFooter() {
	return (
		<footer className='w-full pb-14 sm:pb-16'>
			<div
				data-reveal
				className='mx-auto flex w-full max-w-[80rem] flex-col gap-12 border-t border-border/60 px-5 pt-12 sm:px-8 lg:flex-row lg:items-start lg:justify-between lg:gap-16'
			>
				<div className='flex flex-col gap-3'>
					<Logo />
					<p className='text-sm leading-relaxed text-muted-foreground'>
						Модульная автоматизация для бьюти-салона
					</p>
				</div>

				<nav
					aria-label='Навигация в подвале'
					className='grid grid-cols-2 gap-10 sm:grid-cols-3 lg:gap-20'
				>
					{footerColumns.map(column => (
						<div key={column.title}>
							<p className='text-sm font-medium text-muted-foreground'>
								{column.title}
							</p>
							<ul className='mt-4 flex flex-col gap-3'>
								{column.links.map(link => (
									<li key={link.label}>
										<Link
											href={link.href}
											className={`rounded-md text-sm font-medium text-foreground/80 decoration-primary/50 underline-offset-4 transition-colors hover:text-foreground hover:underline ${focusRing}`}
										>
											{link.label}
										</Link>
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>

				<p className='text-xs text-muted-foreground lg:self-end'>
					© 2026 beauty-crm
				</p>
			</div>
		</footer>
	)
}
