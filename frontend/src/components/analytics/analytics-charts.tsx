'use client'

import { useId } from 'react'
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Pie,
	PieChart,
	XAxis,
	YAxis,
} from 'recharts'

import {
	ChartContainer,
	ChartTooltip,
	type ChartConfig,
} from '@/components/ui/chart'
import type {
	AnalyticsHourPoint,
	AnalyticsMasterItem,
	AnalyticsSeriesPoint,
	AnalyticsWeekdayPoint,
} from '@/lib/analytics'

import {
	formatCompactPrice,
	formatHour,
	formatHourTick,
	formatNumber,
	formatPrice,
	formatSeriesTick,
	formatSeriesTooltipLabel,
	formatWeekdayShort,
	truncateLabel,
} from './analytics-format'

type TooltipPayloadItem = {
	dataKey?: string | number
	name?: string | number
	value?: string | number | ReadonlyArray<string | number>
	color?: string
	payload?: {
		fill?: string
		[key: string]: unknown
	}
}

type AnalyticsTooltipProps = {
	active?: boolean
	payload?: ReadonlyArray<TooltipPayloadItem>
	label?: string | number
	labelFormatter?: (label: string) => string
	valueFormatter?: (value: number, dataKey: string) => string
	names?: Record<string, string>
}

function AnalyticsTooltip({
	active,
	payload,
	label,
	labelFormatter,
	valueFormatter,
	names,
}: AnalyticsTooltipProps) {
	if (!active || !payload?.length) {
		return null
	}

	const labelText = labelFormatter
		? labelFormatter(String(label ?? ''))
		: String(label ?? '')
	const items = payload.filter(item => item.value !== undefined)

	if (items.length === 0) {
		return null
	}

	return (
		<div className='min-w-40 rounded-lg border border-border/70 bg-background/95 px-3 py-2 text-xs shadow-lg backdrop-blur'>
			{labelText && (
				<div className='mb-1.5 font-medium text-foreground'>
					{labelText}
				</div>
			)}
			<div className='flex flex-col gap-1'>
				{items.map((item, index) => {
					const dataKey = String(item.dataKey ?? item.name ?? index)
					const name =
						names?.[dataKey] ?? String(item.name ?? dataKey)
					const numericValue = Number(item.value)
					const displayValue = Number.isFinite(numericValue)
						? valueFormatter
							? valueFormatter(numericValue, dataKey)
							: formatNumber(numericValue)
						: String(item.value ?? '—')
					const color =
						item.color ?? item.payload?.fill ?? 'var(--primary)'

					return (
						<div
							key={`${dataKey}-${index}`}
							className='flex items-center justify-between gap-4'
						>
							<span className='flex min-w-0 items-center gap-1.5 text-muted-foreground'>
								<span
									aria-hidden='true'
									className='size-2 shrink-0 rounded-[2px]'
									style={{ backgroundColor: color }}
								/>
								<span className='truncate'>{name}</span>
							</span>
							<span className='shrink-0 font-mono font-medium text-foreground tabular-nums'>
								{displayValue}
							</span>
						</div>
					)
				})}
			</div>
		</div>
	)
}

const dynamicsConfig = {
	completed: {
		label: 'Завершено',
		color: 'var(--chart-4)',
	},
	ongoing: {
		label: 'В работе',
		color: 'var(--chart-5)',
	},
	cancelled: {
		label: 'Отменено',
		color: 'var(--destructive)',
	},
	noShow: {
		label: 'Неявка',
		color: 'var(--warning)',
	},
	revenue: {
		label: 'Выручка',
		color: 'var(--chart-1)',
	},
} satisfies ChartConfig

const DYNAMICS_NAMES: Record<string, string> = {
	completed: 'Завершено',
	ongoing: 'В работе',
	cancelled: 'Отменено',
	noShow: 'Неявка',
	revenue: 'Выручка',
	bookings: 'Всего записей',
}

export function DynamicsChart({
	series,
	granularity,
	metric,
}: {
	series: AnalyticsSeriesPoint[]
	granularity: 'day' | 'month'
	metric: 'bookings' | 'revenue'
}) {
	const gradientId = `revenue-fill-${useId().replace(/:/g, '')}`

	return (
		<div className='flex min-w-0 flex-col gap-3'>
			<ChartContainer
				config={dynamicsConfig}
				className='aspect-auto h-[300px] w-full min-w-0'
			>
				{metric === 'revenue' ? (
					<AreaChart
						accessibilityLayer
						data={series}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<defs>
							<linearGradient
								id={gradientId}
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<stop
									offset='5%'
									stopColor='var(--color-revenue)'
									stopOpacity={0.32}
								/>
								<stop
									offset='95%'
									stopColor='var(--color-revenue)'
									stopOpacity={0.02}
								/>
							</linearGradient>
						</defs>
						<CartesianGrid vertical={false} />
						<XAxis
							dataKey='key'
							tickLine={false}
							axisLine={false}
							tickMargin={10}
							minTickGap={24}
							tickFormatter={value =>
								formatSeriesTick(String(value), granularity)
							}
						/>
						<YAxis
							width={56}
							tickLine={false}
							axisLine={false}
							tickMargin={6}
							tickFormatter={value =>
								formatCompactPrice(Number(value))
							}
						/>
						<ChartTooltip
							cursor={{
								stroke: 'var(--border)',
								strokeWidth: 1,
							}}
							content={
								<AnalyticsTooltip
									labelFormatter={label =>
										formatSeriesTooltipLabel(
											label,
											granularity,
										)
									}
									valueFormatter={value =>
										formatPrice(value)
									}
									names={DYNAMICS_NAMES}
								/>
							}
						/>
						<Area
							dataKey='revenue'
							type='monotone'
							stroke='var(--color-revenue)'
							strokeWidth={2.5}
							fill={`url(#${gradientId})`}
							dot={false}
							activeDot={{ r: 4 }}
						/>
					</AreaChart>
				) : (
					<BarChart
						accessibilityLayer
						data={series}
						margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
						barCategoryGap='22%'
					>
						<CartesianGrid vertical={false} />
						<XAxis
							dataKey='key'
							tickLine={false}
							axisLine={false}
							tickMargin={10}
							minTickGap={24}
							tickFormatter={value =>
								formatSeriesTick(String(value), granularity)
							}
						/>
						<YAxis
							width={32}
							allowDecimals={false}
							tickLine={false}
							axisLine={false}
							tickMargin={6}
						/>
						<ChartTooltip
							cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
							content={
								<AnalyticsTooltip
									labelFormatter={label =>
										formatSeriesTooltipLabel(
											label,
											granularity,
										)
									}
									valueFormatter={value =>
										formatNumber(value)
									}
									names={DYNAMICS_NAMES}
								/>
							}
						/>
						<Bar
							dataKey='completed'
							stackId='bookings'
							fill='var(--color-completed)'
							maxBarSize={28}
						/>
						<Bar
							dataKey='ongoing'
							stackId='bookings'
							fill='var(--color-ongoing)'
							maxBarSize={28}
						/>
						<Bar
							dataKey='cancelled'
							stackId='bookings'
							fill='var(--color-cancelled)'
							maxBarSize={28}
						/>
						<Bar
							dataKey='noShow'
							stackId='bookings'
							fill='var(--color-noShow)'
							radius={[4, 4, 0, 0]}
							maxBarSize={28}
						/>
					</BarChart>
				)}
			</ChartContainer>

			{metric === 'bookings' ? (
				<div className='flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground'>
					{[
						['Завершено', 'var(--chart-4)'],
						['В работе', 'var(--chart-5)'],
						['Отменено', 'var(--destructive)'],
						['Неявка', 'var(--warning)'],
					].map(([label, color]) => (
						<span key={label} className='flex items-center gap-1.5'>
							<span
								aria-hidden='true'
								className='size-2 rounded-[2px]'
								style={{ backgroundColor: color }}
							/>
							{label}
						</span>
					))}
				</div>
			) : (
				<p className='text-xs text-muted-foreground'>
					Выручка учитывается по завершённым визитам.
				</p>
			)}
		</div>
	)
}

const clientsConfig = {
	repeat: {
		label: 'Повторные',
		color: 'var(--chart-1)',
	},
	oneTime: {
		label: 'С одним визитом',
		color: 'var(--chart-3)',
	},
} satisfies ChartConfig

export function ClientsDonutChart({
	repeatClients,
	oneTimeClients,
	totalClients,
}: {
	repeatClients: number
	oneTimeClients: number
	totalClients: number
}) {
	const data =
		totalClients > 0
			? [
					{
						name: 'Повторные',
						value: repeatClients,
						fill: 'var(--color-repeat)',
					},
					{
						name: 'С одним визитом',
						value: oneTimeClients,
						fill: 'var(--color-oneTime)',
					},
				]
			: [{ name: 'Нет клиентов', value: 1, fill: 'var(--muted)' }]

	return (
		<div className='relative mx-auto w-full max-w-[220px] min-w-0'>
			<ChartContainer
				config={clientsConfig}
				className='aspect-square h-[210px] w-full'
			>
				<PieChart>
					<Pie
						data={data}
						dataKey='value'
						nameKey='name'
						innerRadius={62}
						outerRadius={86}
						paddingAngle={3}
						strokeWidth={0}
					>
						{data.map(entry => (
							<Cell key={entry.name} fill={entry.fill} />
						))}
					</Pie>
				</PieChart>
			</ChartContainer>
			<div className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'>
				<span className='font-heading text-3xl font-semibold tracking-tight text-foreground'>
					{formatNumber(totalClients)}
				</span>
				<span className='text-xs text-muted-foreground'>клиентов</span>
			</div>
		</div>
	)
}

const weekdayConfig = {
	bookings: {
		label: 'Всего записей',
		color: 'var(--chart-1)',
	},
	completed: {
		label: 'Завершено',
		color: 'var(--chart-4)',
	},
} satisfies ChartConfig

export function WeekdayBarChart({
	weekdays,
}: {
	weekdays: AnalyticsWeekdayPoint[]
}) {
	const data = weekdays.map(point => ({
		label: formatWeekdayShort(point.weekday),
		bookings: point.bookings,
		completed: point.completed,
	}))

	return (
		<ChartContainer
			config={weekdayConfig}
			className='aspect-auto h-[250px] w-full min-w-0'
		>
			<BarChart
				accessibilityLayer
				data={data}
				margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
				barGap={2}
			>
				<CartesianGrid vertical={false} />
				<XAxis
					dataKey='label'
					tickLine={false}
					axisLine={false}
					tickMargin={8}
				/>
				<YAxis
					width={28}
					allowDecimals={false}
					tickLine={false}
					axisLine={false}
					tickMargin={4}
				/>
				<ChartTooltip
					cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
					content={
						<AnalyticsTooltip
							valueFormatter={value => formatNumber(value)}
							names={{
								bookings: 'Всего записей',
								completed: 'Завершено',
							}}
						/>
					}
				/>
				<Bar
					dataKey='bookings'
					fill='var(--color-bookings)'
					radius={[4, 4, 0, 0]}
					maxBarSize={18}
				/>
				<Bar
					dataKey='completed'
					fill='var(--color-completed)'
					radius={[4, 4, 0, 0]}
					maxBarSize={18}
				/>
			</BarChart>
		</ChartContainer>
	)
}

const hoursConfig = {
	bookings: {
		label: 'Записи',
		color: 'var(--chart-5)',
	},
} satisfies ChartConfig

export function HoursBarChart({ hours }: { hours: AnalyticsHourPoint[] }) {
	const data = hours.map(point => ({
		label: formatHourTick(point.hour),
		hour: formatHour(point.hour),
		bookings: point.bookings,
	}))

	return (
		<ChartContainer
			config={hoursConfig}
			className='aspect-auto h-[250px] w-full min-w-0'
		>
			<BarChart
				accessibilityLayer
				data={data}
				margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
			>
				<CartesianGrid vertical={false} />
				<XAxis
					dataKey='label'
					tickLine={false}
					axisLine={false}
					tickMargin={8}
				/>
				<YAxis
					width={28}
					allowDecimals={false}
					tickLine={false}
					axisLine={false}
					tickMargin={4}
				/>
				<ChartTooltip
					cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
					content={
						<AnalyticsTooltip
							labelFormatter={label => `${label}:00`}
							valueFormatter={value => formatNumber(value)}
							names={{ bookings: 'Записей' }}
						/>
					}
				/>
				<Bar
					dataKey='bookings'
					fill='var(--color-bookings)'
					radius={[4, 4, 0, 0]}
					maxBarSize={24}
				/>
			</BarChart>
		</ChartContainer>
	)
}

const masterBarsConfig = {
	completed: {
		label: 'Завершено',
		color: 'var(--chart-4)',
	},
	ongoing: {
		label: 'В работе',
		color: 'var(--chart-5)',
	},
	cancelled: {
		label: 'Отменено',
		color: 'var(--destructive)',
	},
	noShow: {
		label: 'Неявка',
		color: 'var(--warning)',
	},
} satisfies ChartConfig

export function MasterBookingsChart({
	masters,
}: {
	masters: AnalyticsMasterItem[]
}) {
	const data = masters.map(master => ({
		name: master.masterName,
		completed: master.completed,
		ongoing: master.ongoing,
		cancelled: master.cancelled,
		noShow: master.noShow,
	}))
	const height = Math.max(190, masters.length * 48 + 28)

	return (
		<ChartContainer
			config={masterBarsConfig}
			className='aspect-auto w-full min-w-0'
			style={{ height }}
		>
			<BarChart
				accessibilityLayer
				layout='vertical'
				data={data}
				margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
				barCategoryGap={14}
			>
				<CartesianGrid horizontal={false} />
				<XAxis
					type='number'
					allowDecimals={false}
					tickLine={false}
					axisLine={false}
					tickMargin={6}
				/>
				<YAxis
					type='category'
					dataKey='name'
					width={96}
					tickLine={false}
					axisLine={false}
					tickMargin={8}
					tickFormatter={value => truncateLabel(String(value), 14)}
				/>
				<ChartTooltip
					cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
					content={
						<AnalyticsTooltip
							valueFormatter={value => formatNumber(value)}
							names={{
								completed: 'Завершено',
								ongoing: 'В работе',
								cancelled: 'Отменено',
								noShow: 'Неявка',
							}}
						/>
					}
				/>
				<Bar
					dataKey='completed'
					stackId='master'
					fill='var(--color-completed)'
					maxBarSize={22}
				/>
				<Bar
					dataKey='ongoing'
					stackId='master'
					fill='var(--color-ongoing)'
					maxBarSize={22}
				/>
				<Bar
					dataKey='cancelled'
					stackId='master'
					fill='var(--color-cancelled)'
					maxBarSize={22}
				/>
				<Bar
					dataKey='noShow'
					stackId='master'
					fill='var(--color-noShow)'
					radius={[0, 4, 4, 0]}
					maxBarSize={22}
				/>
			</BarChart>
		</ChartContainer>
	)
}

