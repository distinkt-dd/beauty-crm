import { SparklesIcon } from 'lucide-react'
import Link from 'next/link'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Underline } from '@/components/landing/shared/underline'

import { heroStats } from './data'
import { HeroDashboardPreview } from './hero-dashboard-preview'

export function LandingHero() {
	return (
		<section
			aria-labelledby='hero-heading'
			className='relative isolate overflow-hidden pt-10 pb-20 sm:pt-14 sm:pb-28 lg:pt-20 lg:pb-32'
		>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
			>
				<div className='absolute top-24 -left-52 size-[30rem] rounded-full bg-primary/10 blur-3xl sm:-left-40 sm:size-[40rem]' />
				<div className='absolute top-4 -right-56 size-[32rem] rounded-full bg-primary/10 blur-3xl sm:-right-44 sm:size-[44rem]' />
				<div className='absolute top-0 left-1/2 h-[38rem] w-[58rem] -translate-x-1/2 rounded-full bg-surface-warm/70 blur-3xl' />
				<div className='landing-dot-grid landing-dot-grid-fade absolute top-16 left-1/2 h-[30rem] w-[64rem] -translate-x-1/2 opacity-60' />
				<SparklesIcon className='landing-float absolute top-32 right-[15%] hidden size-6 text-primary/40 xl:block' />
				<span className='landing-float-slow absolute top-44 right-[11%] hidden size-16 rounded-full border border-primary/15 xl:block' />
				<span className='absolute top-48 left-[14%] hidden size-2 rounded-full bg-primary/30 xl:block' />
			</div>

			<div className='mx-auto flex w-full max-w-[80rem] flex-col items-center px-5 sm:px-8'>
				<p className='landing-enter inline-flex items-center gap-2 rounded-full bg-surface-warm px-4 py-2 text-xs font-medium text-foreground/80 ring-1 ring-primary/5 sm:px-5 sm:text-sm'>
					<span
						aria-hidden='true'
						className='landing-badge-dot size-2 shrink-0 rounded-full bg-primary'
					/>
					Модульная автоматизация для бьюти-салона
				</p>

				<h1
					id='hero-heading'
					className='landing-enter landing-delay-1 mt-7 max-w-5xl text-center font-heading text-[2.5rem] leading-[1.03] font-extrabold tracking-[-0.04em] text-balance text-foreground sm:text-6xl lg:text-7xl xl:text-[5rem]'
				>
					<span className='block'>Меньше пустых окон.</span>
					<span className='relative inline-block text-primary'>
						Больше визитов.
						<Underline className='-bottom-2 left-[4%] h-3 w-[92%] sm:-bottom-2.5' />
					</span>
				</h1>

				<p className='landing-enter landing-delay-2 mt-6 max-w-2xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg lg:text-xl'>
					Онлайн-запись и расписание — первый модуль. Дальше подключайте
					оповещения, AI-администратора и новые сценарии в одном кабинете.
				</p>

				<div className='landing-enter landing-delay-3 mt-10 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row'>
					<Link
						href='/register'
						className={`inline-flex h-[3.25rem] w-full items-center justify-center rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground shadow-brand transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-lg sm:w-auto ${focusRing}`}
					>
						Зарегистрировать салон
					</Link>
					<Link
						href='#how-it-works'
						className={`inline-flex h-[3.25rem] w-full items-center justify-center rounded-full border border-border bg-card/70 px-8 text-sm font-semibold text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-muted sm:w-auto ${focusRing}`}
					>
						Как это работает
					</Link>
				</div>

				<ul className='mt-14 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-5'>
					{heroStats.map((item, index) => (
						<li
							key={item.value}
							className={`landing-enter landing-delay-${index + 4} group flex items-start gap-4 rounded-2xl border border-border bg-card/80 p-5 shadow-xs backdrop-blur-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-sm sm:p-6`}
						>
							<span className='flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary transition-transform duration-300 group-hover:scale-105'>
								<item.icon aria-hidden='true' className='size-5' />
							</span>
							<div>
								<p className='text-2xl leading-none font-bold tracking-tight text-foreground sm:text-3xl'>
									{item.value}
								</p>
								<p className='mt-2 max-w-[11rem] text-sm leading-snug text-muted-foreground sm:text-[0.9375rem]'>
									{item.label}
								</p>
							</div>
						</li>
					))}
				</ul>

				<div className='landing-enter landing-delay-8 w-full'>
					<HeroDashboardPreview />
				</div>
			</div>
		</section>
	)
}
