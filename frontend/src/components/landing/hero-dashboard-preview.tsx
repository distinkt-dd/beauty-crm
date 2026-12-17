import {
	BarChart3Icon,
	CalendarDaysIcon,
	CheckIcon,
	ChevronDownIcon,
	CrownIcon,
	LayoutDashboardIcon,
	PlusIcon,
	ScissorsIcon,
	SettingsIcon,
	UserRoundIcon,
	UsersIcon,
} from 'lucide-react'

const sidebarNavigation = [
	{ label: 'Обзор', icon: LayoutDashboardIcon, active: true },
	{ label: 'Записи', icon: CalendarDaysIcon },
	{ label: 'Клиенты', icon: UsersIcon },
	{ label: 'Мастера', icon: UserRoundIcon },
	{ label: 'Услуги', icon: ScissorsIcon },
	{ label: 'Аналитика', icon: BarChart3Icon },
	{ label: 'Настройки', icon: SettingsIcon },
]

const metrics = [
	{ label: 'Создано записей', value: '148', trend: '↑ 12%' },
	{ label: 'Завершено визитов', value: '96', trend: '↑ 8%' },
	{ label: 'Общая конверсия', value: '64,9%', trend: '↑ 4%' },
	{ label: 'Повторные клиенты', value: '41%', trend: '↑ 3%' },
	{ label: 'Выручка', value: '284 500 ₽', trend: '↑ 14%' },
	{ label: 'Средний чек', value: '2 963 ₽', trend: '↑ 7%' },
]

const bookingSteps = [
	{ label: 'Услуга', time: '10:00', done: true },
	{
		label: 'Мастер',
		time: '10:30',
		done: true,
		active: true,
		withChevron: true,
	},
	{ label: 'Время', time: '11:00', done: true },
	{ label: 'Контакты', time: '11:30', done: false },
]

const funnelSteps = [
	{ label: 'Создано', value: '148' },
	{ label: 'Подтверждено', value: '121' },
	{ label: 'Завершено', value: '96' },
]

const scheduleDays = [
	{ day: 'Пн', available: true },
	{ day: 'Вт', available: true },
	{ day: 'Ср', available: true },
	{ day: 'Чт', available: true },
	{ day: 'Пт', available: true },
	{ day: 'Сб', available: true },
	{ day: 'Вс', available: false },
]

const roles = [
	{ title: 'Владелец', caption: 'весь салон', icon: CrownIcon },
	{ title: 'Мастер', caption: 'только своё', icon: UserRoundIcon },
]

function BrandMark() {
	return (
		<div className='flex items-center gap-2'>
			<svg viewBox='0 0 32 32' className='size-6 shrink-0 text-primary'>
				<path
					fill='currentColor'
					d='M14.95 1.94a2.1 2.1 0 0 1 2.1 0l10.83 6.25a2.1 2.1 0 0 1 1.05 1.82v12.5a2.1 2.1 0 0 1-1.05 1.82l-10.83 6.25a2.1 2.1 0 0 1-2.1 0L4.12 24.33a2.1 2.1 0 0 1-1.05-1.82v-12.5a2.1 2.1 0 0 1 1.05-1.82L14.95 1.94Z'
				/>
				<path
					fill='#fff'
					d='M16 7.3c.86 4.95 2.8 6.89 7.75 7.75-4.95.86-6.89 2.8-7.75 7.75-.86-4.95-2.8-6.89-7.75-7.75 4.95-.86 6.89-2.8 7.75-7.75Z'
				/>
			</svg>
			<span className='text-[0.95rem] leading-none font-bold tracking-[-0.04em] text-foreground'>
				beauty-crm
			</span>
		</div>
	)
}

export function HeroDashboardPreview() {
	return (
		<div
			aria-hidden='true'
			className='relative mt-8 w-full overflow-hidden rounded-[1.75rem] border border-border bg-card text-left shadow-card sm:mt-10'
		>
			<div className='grid lg:grid-cols-[12.5rem_1fr]'>
				<aside className='hidden flex-col border-r border-border bg-surface-warm/45 p-4 lg:flex'>
					<BrandMark />

					<div className='mt-4 flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-[0.68rem] font-semibold text-foreground'>
						<span className='truncate'>Салон «Атмосфера»</span>
						<ChevronDownIcon className='size-3 shrink-0 text-muted-foreground' />
					</div>

					<nav className='mt-4 flex flex-col gap-0.5'>
						{sidebarNavigation.map(item => (
							<div
								key={item.label}
								className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.72rem] font-medium ${
									item.active
										? 'bg-accent text-accent-foreground'
										: 'text-muted-foreground'
								}`}
							>
								<item.icon className='size-3.5 shrink-0' />
								{item.label}
							</div>
						))}
					</nav>

					<div className='mt-10 rounded-xl bg-background/80 p-2.5 ring-1 ring-border'>
						<div className='flex items-start gap-2'>
							<span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-primary'>
								<CalendarDaysIcon className='size-3.5' />
							</span>
							<div className='min-w-0'>
								<p className='text-[0.66rem] leading-tight font-semibold text-foreground'>
									Новая запись
								</p>
								<p className='mt-0.5 text-[0.58rem] leading-tight text-muted-foreground'>
									16 дек, 14:30 · Маникюр
								</p>
							</div>
						</div>
					</div>
				</aside>

				<div className='min-w-0 bg-surface-warm/25 p-4 sm:p-5 lg:p-6'>
					<div className='flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between'>
						<div>
							<p className='text-base leading-tight font-bold tracking-tight text-foreground sm:text-lg'>
								Обзор салона
							</p>
							<p className='mt-0.5 text-[0.68rem] text-muted-foreground'>
								Салон «Атмосфера» · декабрь 2026
							</p>
						</div>

						<div className='flex flex-wrap items-center gap-2'>
							<div className='flex items-center rounded-lg bg-muted p-0.5 text-[0.66rem] font-medium'>
								<span className='rounded-md px-2.5 py-1.5 text-muted-foreground'>
									Неделя
								</span>
								<span className='rounded-md bg-card px-2.5 py-1.5 font-semibold text-primary shadow-xs'>
									Месяц
								</span>
								<span className='rounded-md px-2.5 py-1.5 text-muted-foreground'>
									Квартал
								</span>
							</div>
							<div className='flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[0.66rem] font-medium text-foreground'>
								Все мастера
								<ChevronDownIcon className='size-3 text-muted-foreground' />
							</div>
							<div className='inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[0.66rem] font-semibold text-primary-foreground shadow-brand'>
								<PlusIcon className='size-3' />
								Новая запись
							</div>
						</div>
					</div>

					<div className='mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6'>
						{metrics.map(metric => (
							<div
								key={metric.label}
								className='rounded-xl border border-border bg-card p-3'
							>
								<p className='text-[0.62rem] leading-tight text-muted-foreground'>
									{metric.label}
								</p>
								<p className='mt-2 text-base leading-none font-bold tracking-tight whitespace-nowrap text-foreground sm:text-lg'>
									{metric.value}
								</p>
								<p className='mt-2 text-[0.62rem] font-semibold text-primary'>
									{metric.trend}
								</p>
							</div>
						))}
					</div>

					<div className='mt-3 grid gap-3 lg:grid-cols-2'>
						<div className='rounded-2xl border border-border bg-card p-4'>
							<p className='text-[0.9rem] leading-snug font-bold text-foreground'>
								Онлайн-запись, которая работает сама
							</p>
							<p className='mt-2 text-[0.68rem] leading-relaxed text-muted-foreground'>
								Клиент выбирает услугу, мастера и свободный слот из публичной
								страницы салона. Записи и подтверждения — без вашего участия.
							</p>

							<div className='relative mt-5'>
								<div className='absolute top-[0.5625rem] right-[12%] left-[12%] h-px bg-primary/25' />
								<div className='relative grid grid-cols-4 gap-1 text-center'>
									{bookingSteps.map(step => (
										<div
											key={step.label}
											className='flex min-w-0 flex-col items-center'
										>
											<span
												className={`flex size-[1.125rem] items-center justify-center rounded-full ${
													step.done
														? 'bg-primary text-primary-foreground'
														: 'bg-accent text-primary'
												}`}
											>
												{step.done ? (
													<CheckIcon className='size-2.5' strokeWidth={3} />
												) : (
													<span className='size-1 rounded-full bg-current' />
												)}
											</span>
											<span className='mt-2 inline-flex items-center gap-0.5 text-[0.6rem] text-muted-foreground'>
												{step.label}
												{step.withChevron && (
													<ChevronDownIcon className='size-2.5' />
												)}
											</span>
											<span
												className={`mt-1.5 rounded-md px-1.5 py-0.5 text-[0.6rem] ${
													step.active
														? 'bg-accent font-semibold text-accent-foreground'
														: 'font-medium text-foreground/80'
												}`}
											>
												{step.time}
											</span>
										</div>
									))}
								</div>
							</div>
						</div>

						<div className='rounded-2xl border border-border bg-card p-4'>
							<p className='text-[0.9rem] leading-snug font-bold text-foreground'>
								Конверсия без ручных отчётов
							</p>
							<p className='mt-2 text-[0.68rem] leading-relaxed text-muted-foreground'>
								Воронка от созданной записи до визита, повторные клиенты,
								загрузка мастеров, выручка и средний чек.
							</p>

							<div className='mt-4 flex flex-wrap items-center justify-between gap-4'>
								<div className='min-w-[8rem] flex-1'>
									{funnelSteps.map(step => (
										<div
											key={step.label}
											className='flex items-center justify-between gap-4 border-b border-border py-2 text-[0.68rem] last:border-b-0'
										>
											<span className='text-muted-foreground'>
												{step.label}
											</span>
											<span className='font-bold text-foreground'>
												{step.value}
											</span>
										</div>
									))}
								</div>

								<div className='relative size-24 shrink-0'>
									<svg viewBox='0 0 100 100' className='size-full -rotate-90'>
										<circle
											cx='50'
											cy='50'
											r='38'
											fill='none'
											stroke='var(--accent)'
											strokeWidth='12'
										/>
										<circle
											cx='50'
											cy='50'
											r='38'
											fill='none'
											stroke='var(--primary)'
											strokeWidth='12'
											strokeLinecap='round'
											pathLength='100'
											strokeDasharray='64.9 35.1'
										/>
									</svg>
									<span className='absolute inset-0 flex items-center justify-center text-sm font-bold tracking-tight text-foreground'>
										64,9%
									</span>
								</div>
							</div>
						</div>

						<div className='rounded-2xl border border-border bg-card p-4'>
							<p className='text-[0.9rem] leading-snug font-bold text-foreground'>
								Расписание без накладок
							</p>
							<p className='mt-2 text-[0.68rem] leading-relaxed text-muted-foreground'>
								У каждого мастера свой график и исключения. Движок слотов
								учитывает длительность услуг и занятость, а двойная запись на
								один слот исключена.
							</p>

							<div className='mt-4 grid grid-cols-7 gap-1.5'>
								{scheduleDays.map(item => (
									<div
										key={item.day}
										className='flex flex-col items-center gap-1.5'
									>
										<span className='text-[0.6rem] font-medium text-muted-foreground'>
											{item.day}
										</span>
										<span
											className={`flex size-6 items-center justify-center rounded-lg ${
												item.available
													? 'bg-primary text-primary-foreground'
													: 'bg-accent text-primary'
											}`}
										>
											{item.available ? (
												<CheckIcon className='size-3' strokeWidth={3} />
											) : (
												<span className='h-0.5 w-2 rounded-full bg-current' />
											)}
										</span>
									</div>
								))}
							</div>
						</div>

						<div className='rounded-2xl border border-border bg-card p-4'>
							<p className='text-[0.9rem] leading-snug font-bold text-foreground'>
								Каждый видит только своё
							</p>
							<p className='mt-2 text-[0.68rem] leading-relaxed text-muted-foreground'>
								Владелец видит весь салон, мастер — только свои записи,
								расписание и показатели. Данные салонов изолированы.
							</p>

							<div className='mt-4 grid gap-2.5 sm:grid-cols-2'>
								{roles.map(role => (
									<div
										key={role.title}
										className='flex items-center gap-2.5 rounded-xl border border-border bg-background/60 p-2.5'
									>
										<span className='flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-primary'>
											<role.icon className='size-4' />
										</span>
										<div className='min-w-0'>
											<p className='text-[0.68rem] leading-tight font-semibold text-foreground'>
												{role.title}
											</p>
											<p className='mt-0.5 text-[0.6rem] leading-tight text-muted-foreground'>
												{role.caption}
											</p>
										</div>
									</div>
								))}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}
