'use client'

import { RefreshCwIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
	AnalyticsEmptyState,
	ClientsCard,
	DynamicsCard,
	FunnelCard,
	HoursCard,
	LoadCard,
	MastersCard,
	ServicesCard,
	SummaryBand,
	TopClientsCard,
	WeekdayCard,
} from '@/components/analytics/analytics-cards'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
} from '@/components/ui/card'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import {
	ANALYTICS_PERIOD_OPTIONS,
	analyticsApi,
	getAnalyticsErrorMessage,
	type Analytics,
	type AnalyticsMasterOption,
	type AnalyticsPeriod,
} from '@/lib/analytics'
import type { ProfileRole } from '@/lib/profile'
import { cn } from '@/lib/utils'

export function AnalyticsPanel({ role }: { role: ProfileRole }) {
	const isOwner = role === 'OWNER'
	const [period, setPeriod] = useState<AnalyticsPeriod>('30d')
	const [masterId, setMasterId] = useState('all')
	const [reloadKey, setReloadKey] = useState(0)
	const [data, setData] = useState<Analytics | null>(null)
	const [masters, setMasters] = useState<AnalyticsMasterOption[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)

	useEffect(() => {
		let cancelled = false

		async function loadAnalytics() {
			setLoading(true)
			setErrorMessage(null)
			try {
				const requestMasterId =
					isOwner && masterId !== 'all' ? masterId : undefined
				const loaded = await analyticsApi.getAnalytics({
					period,
					...(requestMasterId ? { masterId: requestMasterId } : {}),
				})
				if (cancelled) {
					return
				}
				setData(loaded)
				setMasters(loaded.masters)
			} catch (error) {
				if (!cancelled) {
					setData(null)
					setErrorMessage(getAnalyticsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadAnalytics()

		return () => {
			cancelled = true
		}
	}, [isOwner, masterId, period, reloadKey])

	const masterItems = [
		{ value: 'all', label: 'Все мастера' },
		...masters.map(master => ({
			value: master.id,
			label: master.name,
		})),
	]

	return (
		<section className='flex min-w-0 flex-col gap-6'>
			<div className='flex flex-col gap-1.5'>
				<h1 className='font-heading text-2xl font-semibold tracking-tight'>
					Аналитика
				</h1>
				<p className='text-sm text-muted-foreground'>
					{isOwner
						? 'Выручка, записи, клиенты и загрузка мастеров салона.'
						: 'Ваши записи, выручка, клиенты и загрузка окон.'}
				</p>
			</div>

			<Card className='bg-card/90 shadow-card'>
				<CardContent className='flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between'>
					<div className='flex min-w-0 flex-col gap-1.5'>
						<span className='text-xs font-medium text-muted-foreground'>
							Период
						</span>
						<div
							role='group'
							aria-label='Период аналитики'
							className='flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-muted p-1'
						>
							{ANALYTICS_PERIOD_OPTIONS.map(option => (
								<button
									key={option.value}
									type='button'
									aria-pressed={period === option.value}
									onClick={() => setPeriod(option.value)}
									className={cn(
										'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
										period === option.value
											? 'bg-background text-foreground shadow-sm'
											: 'text-muted-foreground hover:text-foreground',
									)}
								>
									{option.label}
								</button>
							))}
						</div>
					</div>

					<div className='flex flex-wrap items-end gap-2'>
						{isOwner && masters.length > 0 && (
							<div className='flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-none'>
								<span className='text-xs font-medium text-muted-foreground'>
									Мастер
								</span>
								<Select
									items={masterItems}
									value={masterId}
									onValueChange={value => {
										if (value) {
											setMasterId(value)
										}
									}}
								>
									<SelectTrigger
										aria-label='Фильтр аналитики по мастеру'
										className='h-10 w-full rounded-lg sm:w-[220px]'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											<SelectItem value='all'>
												Все мастера
											</SelectItem>
											{masters.map(master => (
												<SelectItem
													key={master.id}
													value={master.id}
												>
													{master.name}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</div>
						)}
						<Button
							type='button'
							variant='outline'
							onClick={() => setReloadKey(current => current + 1)}
							disabled={loading}
							className='h-10 rounded-lg'
						>
							<RefreshCwIcon
								aria-hidden='true'
								className={cn(
									'size-4',
									loading && 'animate-spin',
								)}
							/>
							Обновить
						</Button>
					</div>
				</CardContent>
			</Card>

			{loading ? (
				<div className='flex items-center justify-center py-20'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			) : errorMessage ? (
				<div
					role='alert'
					className='flex flex-col items-center gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center'
				>
					<p className='text-sm font-medium text-destructive'>
						{errorMessage}
					</p>
					<Button
						type='button'
						size='sm'
						variant='outline'
						onClick={() => setReloadKey(current => current + 1)}
						className='rounded-lg'
					>
						Повторить
					</Button>
				</div>
			) : data ? (
				data.summary.totalBookings === 0 &&
				data.load.windowsCount === 0 ? (
					<AnalyticsEmptyState isOwner={isOwner} period={period} />
				) : (
					<div className='flex min-w-0 flex-col gap-5'>
						<SummaryBand data={data} />

						<div className='grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]'>
							<DynamicsCard
								series={data.series}
								granularity={data.period.granularity}
								totalBookings={data.summary.totalBookings}
							/>
							<FunnelCard
								funnel={data.funnel}
								summary={data.summary}
							/>
						</div>

						<div className='grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'>
							<ClientsCard clients={data.clients} />
							<LoadCard
								load={data.load}
								stepMinutes={data.salon.bookingStepMinutes}
							/>
						</div>

						<div className='grid min-w-0 gap-4 lg:grid-cols-2'>
							<WeekdayCard
								weekdays={data.weekdays}
								totalBookings={data.summary.totalBookings}
							/>
							<HoursCard hours={data.hours} />
						</div>

						{isOwner && (
							<MastersCard
								masters={data.byMaster}
								totalBookings={data.summary.totalBookings}
							/>
						)}

						<div className='grid min-w-0 gap-4 lg:grid-cols-2'>
							<ServicesCard services={data.byService} />
							<TopClientsCard clients={data.topClients} />
						</div>
					</div>
				)
			) : null}
		</section>
	)
}
