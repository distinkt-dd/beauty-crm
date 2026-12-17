import { CheckIcon, MoreHorizontalIcon } from 'lucide-react'

import { Underline } from '@/components/landing/shared/underline'

import { automationModules, modulesSectionContent } from './data'
import { getActiveModulesCount, getModulesProgress } from './progress'
import type { ModuleStatus } from './types'

const nodeStyles: Record<ModuleStatus, string> = {
	active:
		'border-transparent bg-primary text-primary-foreground shadow-brand',
	next: 'border-primary/30 bg-accent text-primary',
	planned: 'border-border bg-background text-muted-foreground',
}

const statusStyles: Record<ModuleStatus, string> = {
	active: 'bg-accent text-accent-foreground',
	next: 'bg-surface-warm text-foreground/80',
	planned: 'bg-muted/70 text-muted-foreground',
}

export function LandingModules() {
	const activeCount = getActiveModulesCount(automationModules)
	const progress = getModulesProgress(automationModules)

	return (
		<section
			id='modules'
			aria-labelledby='modules-heading'
			className='relative isolate scroll-mt-28 overflow-hidden pb-20 sm:pb-24 lg:pb-28'
		>
			<div className='mx-auto w-full max-w-[80rem] px-5 sm:px-8'>
				<div
					data-reveal
					className='relative isolate overflow-hidden rounded-[2rem] border border-border bg-card/70 p-6 shadow-sm backdrop-blur-sm sm:p-10 lg:p-12'
				>
					<div
						aria-hidden='true'
						className='pointer-events-none absolute inset-0 -z-10'
					>
						<div className='absolute -bottom-24 -left-20 size-64 rounded-full bg-primary/10 blur-3xl' />
						<div className='landing-dot-grid landing-dot-grid-fade absolute -top-6 -right-10 size-56 opacity-60' />
					</div>

					<div className='flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between'>
						<div className='max-w-3xl'>
							<p className='text-sm font-semibold text-primary'>
								{modulesSectionContent.eyebrow}
							</p>
							<h2
								id='modules-heading'
								className='mt-3 font-heading text-3xl leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.75rem]'
							>
								{modulesSectionContent.titleBefore}
								<span className='relative inline-block'>
									{modulesSectionContent.titleAccent}
									<Underline className='-bottom-2 left-0 h-2.5 w-full' />
								</span>
								{modulesSectionContent.titleAfter}
							</h2>
							<p className='mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base'>
								{modulesSectionContent.description}
							</p>
						</div>

						<p className='inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-surface-warm px-4 py-2 text-xs font-medium text-foreground/80 ring-1 ring-primary/5 sm:text-sm'>
							<span
								aria-hidden='true'
								className='size-2 rounded-full bg-primary'
							/>
							Запущено: {activeCount} из {automationModules.length}
						</p>
					</div>

					<div className='mt-10'>
						<div className='relative h-2.5 w-full overflow-hidden rounded-full bg-border/60'>
							<div
								className='landing-progress-fill h-full rounded-full bg-gradient-to-r from-primary via-primary to-primary/80'
								style={{ width: `${progress}%` }}
							/>
						</div>

						<ol className='mt-6 grid grid-cols-1 gap-x-5 gap-y-6 min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5'>
							{automationModules.map((module, index) => (
								<li key={module.id} className='min-w-0'>
									<div className='flex items-start gap-2.5'>
										<span
											className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-semibold ${nodeStyles[module.status]}`}
										>
											{module.status === 'active' ? (
												<CheckIcon
													aria-hidden='true'
													className='size-3.5'
													strokeWidth={3}
												/>
											) : module.id === 'more' ? (
												<MoreHorizontalIcon
													aria-hidden='true'
													className='size-4'
												/>
											) : (
												index + 1
											)}
										</span>
										<p
											className={`min-w-0 text-sm leading-tight font-semibold break-words sm:text-[0.9375rem] ${
												module.status === 'active'
													? 'text-foreground'
													: 'text-muted-foreground'
											}`}
										>
											{module.title}
										</p>
									</div>
									<p className='mt-2.5 text-xs leading-relaxed break-words text-muted-foreground sm:text-[0.8125rem]'>
										{module.description}
									</p>
									<span
										className={`mt-2.5 inline-block max-w-full rounded-full px-2.5 py-1 text-[0.6875rem] leading-snug font-medium ${statusStyles[module.status]}`}
									>
										{module.statusLabel}
									</span>
								</li>
							))}
						</ol>
					</div>
				</div>
			</div>
		</section>
	)
}
