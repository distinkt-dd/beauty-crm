'use client'

import {
	BarChart3Icon,
	CalendarDaysIcon,
	CalendarRangeIcon,
	CalendarX2Icon,
	GaugeIcon,
	ScissorsIcon,
	UsersIcon,
	type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	ANALYTICS_PERIOD_OPTIONS,
	type Analytics,
	type AnalyticsClientStats,
	type AnalyticsFunnelStep,
	type AnalyticsLoad,
	type AnalyticsMasterItem,
	type AnalyticsServiceItem,
	type AnalyticsSummary,
	type AnalyticsTopClient,
} from '@/lib/analytics'

import {
	ClientsDonutChart,
	DynamicsChart,
	HoursBarChart,
	MasterBookingsChart,
	WeekdayBarChart,
} from './analytics-charts'
import {
	formatCompletedVisits,
	formatDuration,
	formatNumber,
	formatPercent,
	formatPhone,
	formatPrice,
	formatShortDate,
	formatVisitCount,
} from './analytics-format'

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (parts.length === 0) {
		return '—'
	}
	return parts
		.slice(0, 2)
		.map(part => part[0]?.toUpperCase() ?? '')
		.join('')
}

function getScopeLabel(data: Analytics): string {
	if (data.role === 'MASTER') {
		return 'Ваши показатели'
	}
	if (data.selectedMasterName) {
		return `Мастер: ${data.selectedMasterName}`
	}
	return `Салон «${data.salon.name}»`
}

export function AnalyticsEmptyState({
	isOwner,
	period,
}: {
	isOwner: boolean
	period: Analytics['period']['key']
}) {
	return (
		<div className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-14 text-center'>
			<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
				<BarChart3Icon aria-hidden='true' className='size-5' />
			</span>
			<div className='flex flex-col gap-1'>
				<p className='text-sm font-medium'>
					За выбранный период данных пока нет
				</p>
				<p className='max-w-md text-xs leading-relaxed text-muted-foreground'>
					{isOwner
						? 'Добавьте записи клиентов и окна записи — графики и показатели появятся здесь.'
						: 'Когда владелец салона добавит для вас записи и окна, здесь появится ваша статистика.'}
				</p>
			</div>
			{period !== 'all' && (
				<p className='text-xs text-muted-foreground'>
					Попробуйте выбрать другой период или «Всё время».
				</p>
			)}
		</div>
	)
}

function ChartEmptyState({ text }: { text: string }) {
	return (
		<div className='flex h-[250px] items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 text-center text-sm text-muted-foreground'>
			{text}
		</div>
	)
}

function KpiCard({
	label,
	value,
	hint,
	icon: Icon,
	progress,
}: {
	label: string
	value: string
	hint: string
	icon: LucideIcon
	progress?: number
}) {
	return (
		<Card className='bg-card/90 shadow-card'>
			<CardContent className='flex h-full flex-col gap-3 p-4'>
				<div className='flex items-center justify-between gap-2'>
					<span className='text-xs font-medium text-muted-foreground'>
						{label}
					</span>
					<span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
						<Icon aria-hidden='true' className='size-4' />
					</span>
				</div>
				<div>
					<div className='font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums'>
						{value}
					</div>
					<div className='mt-1 text-xs leading-relaxed text-muted-foreground'>
						{hint}
					</div>
					{progress !== undefined && (
						<div className='mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted'>
							<div
								className='h-full rounded-full bg-primary'
								style={{
									width: `${Math.min(100, Math.max(0, progress))}%`,
								}}
							/>
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	)
}

export function SummaryBand({ data }: { data: Analytics }) {
	const { summary, clients, load, period } = data
	const periodLabel =
		ANALYTICS_PERIOD_OPTIONS.find(option => option.value === period.key)
			?.periodLabel ?? ''
	const hasPricedRevenue = summary.pricedCompletedBookings > 0
	const revenueNote = hasPricedRevenue
		? `${formatCompletedVisits(summary.pricedCompletedBookings)} с указанной ценой`
		: summary.completedBookings > 0
			? 'Завершённые визиты без указанной цены'
			: 'Завершённых визитов за период пока нет'
	const cancellations = summary.cancelledBookings + summary.noShowBookings

	return (
		<div className='grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'>
			<Card className='relative isolate overflow-hidden border-primary/15 bg-gradient-to-br from-accent/75 via-surface-warm to-card shadow-card'>
				<div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10'>
					<div className='absolute -top-24 -right-16 size-64 rounded-full bg-primary/15 blur-3xl' />
					<div className='landing-dot-grid landing-dot-grid-fade absolute -right-8 -bottom-10 size-52 opacity-50' />
				</div>
				<CardContent className='flex h-full flex-col justify-between gap-6 p-5 sm:p-6'>
					<div className='flex flex-col gap-3'>
						<div className='flex flex-wrap items-center justify-between gap-2'>
							<p className='text-sm font-medium text-muted-foreground'>
								{data.role === 'MASTER'
									? 'Ваша выручка за период'
									: 'Выручка за период'}
							</p>
							<span className='inline-flex items-center gap-1.5 rounded-full bg-card/80 px-2.5 py-1 text-xs font-medium text-accent-foreground ring-1 ring-primary/15'>
								<CalendarRangeIcon
									aria-hidden='true'
									className='size-3.5'
								/>
								{periodLabel}
							</span>
						</div>
						<div>
							<p className='font-heading text-4xl font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-5xl'>
								{formatPrice(summary.revenue)}
							</p>
							<p className='mt-2 text-xs text-muted-foreground'>
								{revenueNote}
							</p>
						</div>
						<p className='text-xs text-muted-foreground'>
							{getScopeLabel(data)} · {formatShortDate(period.from)} —{' '}
							{formatShortDate(period.to)}
						</p>
					</div>

					<div className='grid grid-cols-3 gap-3 border-t border-border/60 pt-4'>
						<div className='min-w-0'>
							<p className='text-xs text-muted-foreground'>
								Средний чек
							</p>
							<p className='mt-1 font-heading text-base font-semibold tracking-tight text-foreground tabular-nums sm:text-lg'>
								{hasPricedRevenue
									? formatPrice(summary.averageCheck)
									: '—'}
							</p>
						</div>
						<div className='min-w-0'>
							<p className='text-xs text-muted-foreground'>
								Завершено
							</p>
							<p className='mt-1 font-heading text-base font-semibold tracking-tight text-foreground tabular-nums sm:text-lg'>
								{formatNumber(summary.completedBookings)}
							</p>
							<p className='text-[0.6875rem] text-muted-foreground'>
								из {formatNumber(summary.totalBookings)} записей
							</p>
						</div>
						<div className='min-w-0'>
							<p className='text-xs text-muted-foreground'>
								Конверсия
							</p>
							<p className='mt-1 font-heading text-base font-semibold tracking-tight text-foreground tabular-nums sm:text-lg'>
								{formatPercent(summary.completionRate)}
							</p>
							<p className='text-[0.6875rem] text-muted-foreground'>
								в завершённый визит
							</p>
						</div>
					</div>
				</CardContent>
			</Card>

			<div className='grid min-w-0 grid-cols-2 gap-4'>
				<KpiCard
					label='Всего записей'
					value={formatNumber(summary.totalBookings)}
					hint={`В работе: ${formatNumber(summary.ongoingBookings)}`}
					icon={CalendarDaysIcon}
				/>
				<KpiCard
					label='Клиенты'
					value={formatNumber(clients.totalClients)}
					hint={`Новых: ${formatNumber(clients.newClients)} · повторных: ${formatNumber(clients.repeatClients)}`}
					icon={UsersIcon}
				/>
				<KpiCard
					label='Отмены и неявки'
					value={formatNumber(cancellations)}
					hint={`Отмен: ${formatNumber(summary.cancelledBookings)} · неявок: ${formatNumber(summary.noShowBookings)}`}
					icon={CalendarX2Icon}
				/>
				<KpiCard
					label='Загрузка окон'
					value={formatPercent(load.utilizationRate)}
					hint={
						load.availableSlots > 0
							? `${formatNumber(load.windowsCount)} окон · ${formatDuration(load.windowMinutes)}`
							: 'Нет окон в периоде'
					}
					icon={GaugeIcon}
					progress={load.utilizationRate}
				/>
			</div>
		</div>
	)
}

const FUNNEL_META: Record<
	AnalyticsFunnelStep['id'],
	{ label: string; description: string; color: string }
> = {
	created: {
		label: 'Все записи',
		description: 'Созданные заявки за период',
		color: 'var(--chart-1)',
	},
	confirmed: {
		label: 'Подтверждены или завершены',
		description: 'Записи, дошедшие до подтверждения',
		color: 'var(--chart-5)',
	},
	completed: {
		label: 'Завершены',
		description: 'Визиты с завершённым статусом',
		color: 'var(--chart-4)',
	},
}

export function FunnelCard({
	funnel,
	summary,
}: {
	funnel: AnalyticsFunnelStep[]
	summary: AnalyticsSummary
}) {
	const maxCount = Math.max(1, ...funnel.map(step => step.count))

	return (
		<Card className='bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Воронка записей
				</CardTitle>
				<CardDescription>
					От создания заявки до завершённого визита
				</CardDescription>
				<CardAction>
					<Badge variant='secondary'>
						Конверсия {formatPercent(summary.completionRate)}
					</Badge>
				</CardAction>
			</CardHeader>
			<CardContent className='flex flex-col gap-4'>
				{funnel.map(step => {
					const meta = FUNNEL_META[step.id]
					const width =
						summary.totalBookings > 0
							? (step.count / maxCount) * 100
							: 0
					return (
						<div key={step.id} className='flex flex-col gap-1.5'>
							<div className='flex items-baseline justify-between gap-3'>
								<span className='text-sm font-medium text-foreground'>
									{meta.label}
								</span>
								<span className='font-heading text-lg font-semibold tracking-tight text-foreground tabular-nums'>
									{formatNumber(step.count)}
								</span>
							</div>
							<div className='h-2.5 w-full overflow-hidden rounded-full bg-muted'>
								<div
									className='h-full rounded-full transition-[width]'
									style={{
										width: `${width}%`,
										backgroundColor: meta.color,
									}}
								/>
							</div>
							<div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-muted-foreground'>
								<span>{meta.description}</span>
								<span className='tabular-nums'>
									{step.id === 'created'
										? 'База'
										: `${formatPercent(step.conversionFromPrevious)} от предыдущего`}
								</span>
							</div>
						</div>
					)
				})}

				<div className='grid grid-cols-2 gap-3 border-t border-border/60 pt-4'>
					<div className='rounded-lg bg-destructive/5 px-3 py-2.5'>
						<p className='text-xs text-muted-foreground'>Отменено</p>
						<p className='mt-0.5 flex items-baseline gap-1.5'>
							<span className='font-heading text-lg font-semibold text-foreground tabular-nums'>
								{formatNumber(summary.cancelledBookings)}
							</span>
							<span className='text-xs text-muted-foreground tabular-nums'>
								{formatPercent(
									summary.totalBookings > 0
										? (summary.cancelledBookings /
												summary.totalBookings) *
												100
										: 0,
								)}
							</span>
						</p>
					</div>
					<div className='rounded-lg bg-warning-soft px-3 py-2.5'>
						<p className='text-xs text-muted-foreground'>Неявки</p>
						<p className='mt-0.5 flex items-baseline gap-1.5'>
							<span className='font-heading text-lg font-semibold text-foreground tabular-nums'>
								{formatNumber(summary.noShowBookings)}
							</span>
							<span className='text-xs text-muted-foreground tabular-nums'>
								{formatPercent(summary.noShowRate)}
							</span>
						</p>
					</div>
				</div>
			</CardContent>
		</Card>
	)
}

export function LoadCard({
	load,
	stepMinutes,
}: {
	load: AnalyticsLoad
	stepMinutes: number
}) {
	const hasSlots = load.availableSlots > 0

	return (
		<Card className='bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Загрузка окон
				</CardTitle>
				<CardDescription>
					Доступные слоты и занятые записи за период
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-4'>
				<div>
					<div className='flex items-end justify-between gap-3'>
						<span className='font-heading text-3xl font-semibold tracking-tight text-foreground tabular-nums'>
							{formatPercent(load.utilizationRate)}
						</span>
						<span className='pb-1 text-xs text-muted-foreground tabular-nums'>
							{hasSlots
								? `${formatNumber(load.bookedSlots)} из ${formatNumber(load.availableSlots)} слотов`
								: 'Нет доступных слотов'}
						</span>
					</div>
					<div className='mt-2 h-2 w-full overflow-hidden rounded-full bg-muted'>
						<div
							className='h-full rounded-full bg-primary transition-[width]'
							style={{
								width: `${hasSlots ? Math.min(100, Math.max(0, load.utilizationRate)) : 0}%`,
							}}
						/>
					</div>
				</div>

				<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
					<div>
						<dt className='text-xs text-muted-foreground'>
							Окон записи
						</dt>
						<dd className='mt-0.5 text-sm font-medium text-foreground tabular-nums'>
							{formatNumber(load.windowsCount)}
						</dd>
					</div>
					<div>
						<dt className='text-xs text-muted-foreground'>
							Время в окнах
						</dt>
						<dd className='mt-0.5 text-sm font-medium text-foreground tabular-nums'>
							{formatDuration(load.windowMinutes)}
						</dd>
					</div>
					<div>
						<dt className='text-xs text-muted-foreground'>
							Слотов доступно
						</dt>
						<dd className='mt-0.5 text-sm font-medium text-foreground tabular-nums'>
							{formatNumber(load.availableSlots)}
						</dd>
					</div>
					<div>
						<dt className='text-xs text-muted-foreground'>
							Занято записей
						</dt>
						<dd className='mt-0.5 text-sm font-medium text-foreground tabular-nums'>
							{formatNumber(load.bookedSlots)}
						</dd>
					</div>
				</dl>

				<p className='text-xs leading-relaxed text-muted-foreground'>
					{hasSlots
						? `Слот равен шагу записи салона — ${stepMinutes} мин. В загрузку входят все активные и завершённые записи.`
						: 'В выбранном периоде нет окон записи, поэтому загрузка не рассчитана.'}
				</p>
			</CardContent>
		</Card>
	)
}

export function DynamicsCard({
	series,
	granularity,
	totalBookings,
}: {
	series: Analytics['series']
	granularity: Analytics['period']['granularity']
	totalBookings: number
}) {
	const [metric, setMetric] = useState<'bookings' | 'revenue'>('bookings')

	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between'>
				<div>
					<CardTitle className='font-heading text-base font-semibold'>
						Динамика за период
					</CardTitle>
					<CardDescription>
						Записи по статусам и выручка по завершённым визитам
					</CardDescription>
				</div>
				<div className='flex w-fit shrink-0 rounded-lg bg-muted p-1'>
					{(
						[
							{ value: 'bookings', label: 'Записи' },
							{ value: 'revenue', label: 'Выручка' },
						] as const
					).map(item => (
						<button
							key={item.value}
							type='button'
							onClick={() => setMetric(item.value)}
							aria-pressed={metric === item.value}
							className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
								metric === item.value
									? 'bg-background text-foreground shadow-sm'
									: 'text-muted-foreground hover:text-foreground'
							}`}
						>
							{item.label}
						</button>
					))}
				</div>
			</CardHeader>
			<CardContent>
				{totalBookings === 0 ? (
					<ChartEmptyState text='За выбранный период записей пока нет' />
				) : (
					<DynamicsChart
						series={series}
						granularity={granularity}
						metric={metric}
					/>
				)}
			</CardContent>
		</Card>
	)
}

export function ClientsCard({ clients }: { clients: AnalyticsClientStats }) {
	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Клиенты
				</CardTitle>
				<CardDescription>
					Новые, вернувшиеся и повторные клиенты за период
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-4'>
				<div className='grid gap-5 xl:grid-cols-[minmax(0,190px)_minmax(0,1fr)] xl:items-center'>
					<div className='flex flex-col items-center gap-2'>
						<ClientsDonutChart
							repeatClients={clients.repeatClients}
							oneTimeClients={clients.oneTimeClients}
							totalClients={clients.totalClients}
						/>
						<div className='flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
							<span className='flex items-center gap-1.5'>
								<span
									aria-hidden='true'
									className='size-2 rounded-[2px]'
									style={{ backgroundColor: 'var(--chart-1)' }}
								/>
								Повторные · {formatPercent(clients.repeatRate)}
							</span>
							<span className='flex items-center gap-1.5'>
								<span
									aria-hidden='true'
									className='size-2 rounded-[2px]'
									style={{ backgroundColor: 'var(--chart-3)' }}
								/>
								С одним визитом
							</span>
						</div>
					</div>

					<div className='grid grid-cols-2 gap-3'>
						<div className='rounded-lg border border-border/70 bg-background/60 px-3 py-2.5'>
							<p className='text-xs text-muted-foreground'>Новые</p>
							<p className='mt-0.5 font-heading text-xl font-semibold text-foreground tabular-nums'>
								{formatNumber(clients.newClients)}
							</p>
							<p className='text-[0.6875rem] text-muted-foreground'>
								впервые за период
							</p>
						</div>
						<div className='rounded-lg border border-border/70 bg-background/60 px-3 py-2.5'>
							<p className='text-xs text-muted-foreground'>
								Вернувшиеся
							</p>
							<p className='mt-0.5 font-heading text-xl font-semibold text-foreground tabular-nums'>
								{formatNumber(clients.returningClients)}
							</p>
							<p className='text-[0.6875rem] text-muted-foreground'>
								уже были раньше
							</p>
						</div>
						<div className='rounded-lg border border-border/70 bg-background/60 px-3 py-2.5'>
							<p className='text-xs text-muted-foreground'>
								Визитов на клиента
							</p>
							<p className='mt-0.5 font-heading text-xl font-semibold text-foreground tabular-nums'>
								{clients.averageVisitsPerClient.toLocaleString(
									'ru-RU',
									{ maximumFractionDigits: 2 },
								)}
							</p>
						</div>
						<div className='rounded-lg border border-border/70 bg-background/60 px-3 py-2.5'>
							<p className='text-xs text-muted-foreground'>
								Доход с клиента
							</p>
							<p className='mt-0.5 font-heading text-xl font-semibold text-foreground tabular-nums'>
								{clients.totalClients > 0
									? formatPrice(
											clients.averageRevenuePerClient,
										)
									: '—'}
							</p>
						</div>
					</div>
				</div>
			</CardContent>
		</Card>
	)
}

export function WeekdayCard({
	weekdays,
	totalBookings,
}: {
	weekdays: Analytics['weekdays']
	totalBookings: number
}) {
	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					По дням недели
				</CardTitle>
				<CardDescription>
					Когда чаще всего записываются клиенты
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-3'>
				{totalBookings === 0 ? (
					<ChartEmptyState text='За период записей нет' />
				) : (
					<WeekdayBarChart weekdays={weekdays} />
				)}
				<div className='flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground'>
					<span className='flex items-center gap-1.5'>
						<span
							aria-hidden='true'
							className='size-2 rounded-[2px]'
							style={{ backgroundColor: 'var(--chart-1)' }}
						/>
						Всего записей
					</span>
					<span className='flex items-center gap-1.5'>
						<span
							aria-hidden='true'
							className='size-2 rounded-[2px]'
							style={{ backgroundColor: 'var(--chart-4)' }}
						/>
						Завершено
					</span>
				</div>
			</CardContent>
		</Card>
	)
}

export function HoursCard({ hours }: { hours: Analytics['hours'] }) {
	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Популярные часы
				</CardTitle>
				<CardDescription>
					Распределение записей по времени начала
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-3'>
				{hours.length === 0 ? (
					<ChartEmptyState text='За период записей нет' />
				) : (
					<HoursBarChart hours={hours} />
				)}
				<p className='text-xs text-muted-foreground'>
					Указано время начала визита.
				</p>
			</CardContent>
		</Card>
	)
}

export function MastersCard({
	masters,
	totalBookings,
}: {
	masters: AnalyticsMasterItem[]
	totalBookings: number
}) {
	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Мастера
				</CardTitle>
				<CardDescription>
					Записи, выручка, клиенты и загрузка по мастерам
				</CardDescription>
			</CardHeader>
			<CardContent>
				{masters.length === 0 ? (
					<ChartEmptyState text='В салоне пока нет мастеров' />
				) : (
					<div className='grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
						<div className='flex min-w-0 flex-col gap-3'>
							{totalBookings === 0 ? (
								<ChartEmptyState text='За период записей нет' />
							) : (
								<MasterBookingsChart masters={masters} />
							)}
							<div className='flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground'>
								{[
									['Завершено', 'var(--chart-4)'],
									['В работе', 'var(--chart-5)'],
									['Отменено', 'var(--destructive)'],
									['Неявка', 'var(--warning)'],
								].map(([label, color]) => (
									<span
										key={label}
										className='flex items-center gap-1.5'
									>
										<span
											aria-hidden='true'
											className='size-2 rounded-[2px]'
											style={{
												backgroundColor: color,
											}}
										/>
										{label}
									</span>
								))}
							</div>
						</div>

						<div className='flex min-w-0 flex-col divide-y divide-border/70'>
							{masters.map(master => {
								const repeatRate =
									master.uniqueClients > 0
										? (master.repeatClients /
												master.uniqueClients) *
											100
										: 0
								return (
									<div
										key={master.key}
										className='flex flex-col gap-2 py-3 first:pt-0 last:pb-0'
									>
										<div className='flex items-start justify-between gap-3'>
											<div className='min-w-0'>
												<p className='truncate text-sm font-medium text-foreground'>
													{master.masterName}
												</p>
												<p className='mt-0.5 text-xs text-muted-foreground'>
													{formatNumber(master.bookings)}{' '}
													записей ·{' '}
													{formatNumber(master.uniqueClients)}{' '}
													клиентов · повторных{' '}
													{formatPercent(repeatRate)}
												</p>
											</div>
											<div className='shrink-0 text-right'>
												<p className='text-sm font-semibold text-foreground tabular-nums'>
													{formatPrice(master.revenue)}
												</p>
												<p className='mt-0.5 text-xs text-muted-foreground tabular-nums'>
													ср. чек{' '}
													{master.averageCheck > 0
														? formatPrice(
																master.averageCheck,
															)
														: '—'}
												</p>
											</div>
										</div>
										<div className='flex items-center gap-2'>
											<div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
												<div
													className='h-full rounded-full'
													style={{
														width: `${Math.min(100, Math.max(0, master.utilizationRate))}%`,
														backgroundColor:
															'var(--chart-5)',
													}}
												/>
											</div>
											<span className='w-28 shrink-0 text-right text-xs text-muted-foreground tabular-nums'>
												загрузка{' '}
												{formatPercent(
													master.utilizationRate,
												)}
											</span>
										</div>
									</div>
								)
							})}
						</div>
					</div>
				)}
			</CardContent>
		</Card>
	)
}

export function ServicesCard({
	services,
}: {
	services: AnalyticsServiceItem[]
}) {
	const maxBookings = Math.max(
		1,
		...services.map(service => service.bookings),
	)

	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='flex items-center gap-2 font-heading text-base font-semibold'>
					<ScissorsIcon
						aria-hidden='true'
						className='size-4 text-primary'
					/>
					Услуги
				</CardTitle>
				<CardDescription>
					Востребованность процедур и выручка по ним
				</CardDescription>
			</CardHeader>
			<CardContent>
				{services.length === 0 ? (
					<ChartEmptyState text='За период нет записей по услугам' />
				) : (
					<div className='flex max-h-[360px] flex-col gap-4 overflow-y-auto pr-1'>
						{services.map(service => (
							<div
								key={service.serviceName}
								className='flex flex-col gap-1.5'
							>
								<div className='flex items-baseline justify-between gap-3'>
									<span className='truncate text-sm font-medium text-foreground'>
										{service.serviceName}
									</span>
									<span className='shrink-0 text-sm font-semibold text-foreground tabular-nums'>
										{formatPrice(service.revenue)}
									</span>
								</div>
								<div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
									<div
										className='h-full rounded-full bg-primary'
										style={{
											width: `${(service.bookings / maxBookings) * 100}%`,
										}}
									/>
								</div>
								<div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-muted-foreground'>
									<span className='tabular-nums'>
										{formatNumber(service.bookings)} записей
										· {formatPercent(service.share)}
									</span>
									<span className='tabular-nums'>
										завершено{' '}
										{formatNumber(service.completed)} · ср.
										чек{' '}
										{service.averageCheck > 0
											? formatPrice(service.averageCheck)
											: '—'}
									</span>
								</div>
							</div>
						))}
					</div>
				)}
			</CardContent>
		</Card>
	)
}

export function TopClientsCard({
	clients,
}: {
	clients: AnalyticsTopClient[]
}) {
	return (
		<Card className='min-w-0 bg-card/90 shadow-card'>
			<CardHeader className='pb-3'>
				<CardTitle className='font-heading text-base font-semibold'>
					Постоянные клиенты
				</CardTitle>
				<CardDescription>
					Топ по количеству визитов за период
				</CardDescription>
			</CardHeader>
			<CardContent>
				{clients.length === 0 ? (
					<ChartEmptyState text='За период нет клиентов с визитами' />
				) : (
					<div className='flex flex-col divide-y divide-border/70'>
						{clients.map(client => (
							<div
								key={client.clientPhone}
								className='flex items-center gap-3 py-3 first:pt-0 last:pb-0'
							>
								<span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground'>
									{getInitials(client.clientName)}
								</span>
								<div className='min-w-0 flex-1'>
									<p className='truncate text-sm font-medium text-foreground'>
										{client.clientName}
									</p>
									<p className='truncate text-xs text-muted-foreground'>
										{formatShortDate(client.lastVisitDate)} ·{' '}
										{client.lastServiceName}
									</p>
									<p className='truncate text-xs text-muted-foreground'>
										{formatPhone(client.clientPhone)}
									</p>
								</div>
								<div className='shrink-0 text-right'>
									<Badge variant='secondary'>
										{formatVisitCount(client.visitsCount)}
									</Badge>
									<p className='mt-1.5 text-xs text-muted-foreground tabular-nums'>
										{client.totalSpent > 0
											? formatPrice(client.totalSpent)
											: '—'}
									</p>
								</div>
							</div>
						))}
					</div>
				)}
			</CardContent>
		</Card>
	)
}
