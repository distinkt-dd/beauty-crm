import {
	ArmchairIcon,
	CalendarDaysIcon,
	FileTextIcon,
	UsersIcon,
} from 'lucide-react'
import Link from 'next/link'

import { HeroDashboardPreview } from '@/components/landing/hero-dashboard-preview'

const stats = [
	{
		value: '24/7',
		label: 'клиенты записываются сами',
		icon: CalendarDaysIcon,
	},
	{
		value: '5',
		label: 'статусов записи под контролем',
		icon: UsersIcon,
	},
	{
		value: '1',
		label: 'кабинет для салона и мастеров',
		icon: ArmchairIcon,
	},
	{
		value: '0',
		label: 'двойных записей на слот',
		icon: FileTextIcon,
	},
]

const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function LandingHero() {
	return (
		<section
			aria-labelledby='hero-heading'
			className='relative isolate overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24'
		>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
			>
				<div className='absolute top-24 -left-52 size-[28rem] rounded-full bg-primary/10 blur-3xl sm:-left-40 sm:size-[36rem]' />
				<div className='absolute top-4 -right-56 size-[30rem] rounded-full bg-primary/10 blur-3xl sm:-right-44 sm:size-[40rem]' />
				<div className='absolute top-0 left-1/2 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-surface-warm/70 blur-3xl' />
			</div>

			<div className='mx-auto flex w-full max-w-[80rem] flex-col items-center px-5 sm:px-8'>
				<p className='inline-flex items-center gap-2 rounded-full bg-surface-warm px-4 py-2 text-xs font-medium text-foreground/80 ring-1 ring-primary/5 sm:text-sm'>
					<span
						aria-hidden='true'
						className='size-2 shrink-0 rounded-full bg-primary'
					/>
					CRM для бьюти-салона — запись и статистика
				</p>

				<h1
					id='hero-heading'
					className='mt-6 max-w-4xl text-center font-heading text-[2.35rem] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance text-foreground sm:text-5xl lg:text-6xl xl:text-[4.25rem]'
				>
					<span className='block'>Меньше пустых окон.</span>
					<span className='block text-primary'>Больше визитов.</span>
				</h1>

				<p className='mt-5 max-w-2xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg'>
					Онлайн-запись для клиентов, расписание для мастеров и честная
					конверсия для владельца — в одном спокойном кабинете.
				</p>

				<div className='mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row'>
					<Link
						href='/register'
						className={`inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-hover sm:w-auto ${focusRing}`}
					>
						Зарегистрировать салон
					</Link>
					<Link
						href='#how-it-works'
						className={`inline-flex h-12 w-full items-center justify-center rounded-full border border-border bg-card/70 px-7 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:w-auto ${focusRing}`}
					>
						Как это работает
					</Link>
				</div>

				<ul className='mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-4'>
					{stats.map(item => (
						<li
							key={item.value}
							className='flex items-start gap-4 rounded-2xl border border-border bg-card/80 p-4 shadow-xs backdrop-blur-sm sm:p-5'
						>
							<span className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary'>
								<item.icon aria-hidden='true' className='size-5' />
							</span>
							<div>
								<p className='text-2xl leading-none font-bold tracking-tight text-foreground sm:text-[1.75rem]'>
									{item.value}
								</p>
								<p className='mt-2 max-w-[11rem] text-sm leading-snug text-muted-foreground'>
									{item.label}
								</p>
							</div>
						</li>
					))}
				</ul>

				<HeroDashboardPreview />
			</div>
		</section>
	)
}
