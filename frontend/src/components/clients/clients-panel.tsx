'use client'

import {
	CalendarDaysIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ScissorsIcon,
	SearchIcon,
	UsersIcon,
	XIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import {
	clientsApi,
	getClientsErrorMessage,
	type Client,
} from '@/lib/clients'
import type { ProfileRole } from '@/lib/profile'

const PAGE_SIZE = 10

type PeriodFilter = 'all' | 'month' | 'quarter' | 'year'
type VisitsFilter = 'all' | 'single' | 'repeat'

const PERIOD_FILTER_ITEMS: ReadonlyArray<{
	value: PeriodFilter
	label: string
}> = [
	{ value: 'all', label: 'За всё время' },
	{ value: 'month', label: 'За последние 30 дней' },
	{ value: 'quarter', label: 'За последние 90 дней' },
	{ value: 'year', label: 'За последний год' },
]

const VISITS_FILTER_ITEMS: ReadonlyArray<{
	value: VisitsFilter
	label: string
}> = [
	{ value: 'all', label: 'Все клиенты' },
	{ value: 'single', label: 'С одним визитом' },
	{ value: 'repeat', label: 'Повторные (2+)' },
]

type PageItem = number | 'ellipsis'

const priceFormatter = new Intl.NumberFormat('ru-RU')

function formatPrice(price: number): string {
	return `${priceFormatter.format(price)} ₽`
}

function parseDateString(value: string): Date {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

function toDateString(date: Date): string {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

function formatClientDate(value: string): string {
	return parseDateString(value).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

function formatTime(value: string): string {
	return value.slice(0, 5)
}

function getPeriodCutoffDate(period: PeriodFilter): string | null {
	if (period === 'all') {
		return null
	}
	const days = period === 'month' ? 30 : period === 'quarter' ? 90 : 365
	const cutoff = new Date()
	cutoff.setHours(0, 0, 0, 0)
	cutoff.setDate(cutoff.getDate() - days)
	return toDateString(cutoff)
}

function getPageItems(currentPage: number, totalPages: number): PageItem[] {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, index) => index + 1)
	}

	const pages = new Set<number>([
		1,
		totalPages,
		currentPage - 1,
		currentPage,
		currentPage + 1,
	])
	const sorted = [...pages]
		.filter(page => page >= 1 && page <= totalPages)
		.sort((a, b) => a - b)

	const items: PageItem[] = []
	let previous = 0
	for (const page of sorted) {
		if (previous && page - previous > 1) {
			items.push('ellipsis')
		}
		items.push(page)
		previous = page
	}
	return items
}

export function ClientsPanel({ role }: { role: ProfileRole }) {
	const isOwner = role === 'OWNER'
	const [clients, setClients] = useState<Client[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [searchQuery, setSearchQuery] = useState('')
	const [masterFilter, setMasterFilter] = useState('all')
	const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all')
	const [visitsFilter, setVisitsFilter] = useState<VisitsFilter>('all')
	const [page, setPage] = useState(1)

	useEffect(() => {
		let cancelled = false

		async function loadClients() {
			try {
				const loadedClients = await clientsApi.getClients()
				if (cancelled) {
					return
				}
				setClients(loadedClients)
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getClientsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadClients()

		return () => {
			cancelled = true
		}
	}, [])

	const masterOptions = useMemo(() => {
		const names = new Set<string>()
		for (const client of clients) {
			for (const name of client.masterNames) {
				names.add(name)
			}
		}
		return [...names].sort((a, b) => a.localeCompare(b, 'ru'))
	}, [clients])

	const filteredClients = useMemo(() => {
		const query = searchQuery.trim().toLowerCase()
		const queryDigits = query.replace(/\D/g, '')
		const cutoffDate = getPeriodCutoffDate(periodFilter)

		return clients.filter(client => {
			if (query) {
				const haystack =
					`${client.clientName} ${client.clientPhone} ${client.clientEmail ?? ''}`.toLowerCase()
				const phoneDigits = client.clientPhone.replace(/\D/g, '')
				const matchesText = haystack.includes(query)
				const matchesPhone =
					queryDigits.length > 0 &&
					phoneDigits.includes(queryDigits)
				if (!matchesText && !matchesPhone) {
					return false
				}
			}
			if (
				isOwner &&
				masterFilter !== 'all' &&
				!client.masterNames.includes(masterFilter)
			) {
				return false
			}
			if (cutoffDate && client.lastVisitDate < cutoffDate) {
				return false
			}
			if (visitsFilter === 'single' && client.visitsCount !== 1) {
				return false
			}
			if (visitsFilter === 'repeat' && client.visitsCount < 2) {
				return false
			}
			return true
		})
	}, [
		clients,
		searchQuery,
		isOwner,
		masterFilter,
		periodFilter,
		visitsFilter,
	])

	const totalPages = Math.max(
		1,
		Math.ceil(filteredClients.length / PAGE_SIZE),
	)
	const currentPage = Math.min(page, totalPages)
	const pageStart = (currentPage - 1) * PAGE_SIZE
	const visibleClients = filteredClients.slice(
		pageStart,
		pageStart + PAGE_SIZE,
	)
	const pageEnd = pageStart + visibleClients.length
	const hasActiveFilters =
		searchQuery.trim() !== '' ||
		(isOwner && masterFilter !== 'all') ||
		periodFilter !== 'all' ||
		visitsFilter !== 'all'

	function resetFilters() {
		setSearchQuery('')
		setMasterFilter('all')
		setPeriodFilter('all')
		setVisitsFilter('all')
		setPage(1)
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-col gap-1.5'>
				<h1 className='font-heading text-2xl font-semibold tracking-tight'>
					Клиенты
				</h1>
				<p className='text-sm text-muted-foreground'>
					{isOwner
						? 'База клиентов салона: контакты, последний визит и количество процедур.'
						: 'Ваши клиенты: контакты, последний визит и количество процедур.'}
				</p>
			</div>

			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}

			{loading ? (
				<div className='flex items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			) : clients.length === 0 ? (
				<div className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-12 text-center'>
					<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
						<UsersIcon aria-hidden='true' className='size-5' />
					</span>
					<div className='flex flex-col gap-1'>
						<p className='text-sm font-medium'>Клиентов пока нет</p>
						<p className='text-xs text-muted-foreground'>
							{isOwner
								? 'Клиенты появятся здесь после первой записи на процедуру.'
								: 'Когда владелец добавит для вас запись клиента, он появится здесь.'}
						</p>
					</div>
				</div>
			) : (
				<>
					<Card>
						<CardContent className='grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end'>
							<div className='flex flex-col gap-1.5'>
								<label
									htmlFor='clients-search'
									className='text-xs font-medium text-muted-foreground'
								>
									Поиск
								</label>
								<div className='relative'>
									<SearchIcon
										aria-hidden='true'
										className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
									/>
									<Input
										id='clients-search'
										name='clients-search'
										type='search'
										autoComplete='off'
										placeholder='Имя, телефон или email'
										className='h-10 rounded-lg pr-3 pl-9 text-sm'
										value={searchQuery}
										onChange={event => {
											setSearchQuery(event.target.value)
											setPage(1)
										}}
									/>
								</div>
							</div>

							<div className='flex flex-col gap-1.5'>
								<span className='text-xs font-medium text-muted-foreground'>
									Последний визит
								</span>
								<Select
									items={PERIOD_FILTER_ITEMS}
									value={periodFilter}
									onValueChange={value => {
										if (value) {
											setPeriodFilter(
												value as PeriodFilter,
											)
											setPage(1)
										}
									}}
								>
									<SelectTrigger
										aria-label='Фильтр по дате последнего визита'
										className='h-10 w-full rounded-lg'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{PERIOD_FILTER_ITEMS.map(item => (
												<SelectItem
													key={item.value}
													value={item.value}
												>
													{item.label}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</div>

							<div className='flex flex-col gap-1.5'>
								<span className='text-xs font-medium text-muted-foreground'>
									Визиты
								</span>
								<Select
									items={VISITS_FILTER_ITEMS}
									value={visitsFilter}
									onValueChange={value => {
										if (value) {
											setVisitsFilter(
												value as VisitsFilter,
											)
											setPage(1)
										}
									}}
								>
									<SelectTrigger
										aria-label='Фильтр по количеству визитов'
										className='h-10 w-full rounded-lg'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{VISITS_FILTER_ITEMS.map(item => (
												<SelectItem
													key={item.value}
													value={item.value}
												>
													{item.label}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</div>

							{isOwner && masterOptions.length > 0 && (
								<div className='flex flex-col gap-1.5'>
									<span className='text-xs font-medium text-muted-foreground'>
										Мастер
									</span>
									<Select
										items={[
											{
												value: 'all',
												label: 'Все мастера',
											},
											...masterOptions.map(name => ({
												value: name,
												label: name,
											})),
										]}
										value={masterFilter}
										onValueChange={value => {
											if (value) {
												setMasterFilter(value)
												setPage(1)
											}
										}}
									>
										<SelectTrigger
											aria-label='Фильтр по мастеру'
											className='h-10 w-full rounded-lg'
										>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												<SelectItem value='all'>
													Все мастера
												</SelectItem>
												{masterOptions.map(name => (
													<SelectItem
														key={name}
														value={name}
													>
														{name}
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
								disabled={!hasActiveFilters}
								onClick={resetFilters}
								className='h-10 rounded-lg'
							>
								<XIcon aria-hidden='true' className='size-4' />
								Сбросить фильтры
							</Button>
						</CardContent>
					</Card>

					<Card className='overflow-hidden bg-card/90 shadow-card'>
						<CardHeader className='border-b border-border/70'>
							<div className='flex flex-wrap items-center justify-between gap-3'>
								<div>
									<CardTitle className='font-heading text-base font-semibold'>
										База клиентов
									</CardTitle>
									<CardDescription className='mt-1'>
										{isOwner
											? 'Все клиенты салона, сгруппированные по номеру телефона.'
											: 'Клиенты, записанные на ваши процедуры.'}
									</CardDescription>
								</div>
								<Badge variant='secondary'>
									{filteredClients.length} клиентов
								</Badge>
							</div>
						</CardHeader>
						<CardContent className='px-0'>
							{visibleClients.length === 0 ? (
								<div className='flex flex-col items-center gap-2 px-4 py-10 text-center'>
									<p className='text-sm font-medium'>
										Клиенты не найдены
									</p>
									<p className='text-xs text-muted-foreground'>
										Попробуйте изменить поисковый запрос
										или сбросить фильтры.
									</p>
									<Button
										type='button'
										size='sm'
										variant='outline'
										onClick={resetFilters}
										className='mt-1 rounded-lg'
									>
										Сбросить фильтры
									</Button>
								</div>
							) : (
								<div className='overflow-x-auto'>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead className='pl-4 sm:pl-6'>
													Клиент
												</TableHead>
												<TableHead>
													Последний визит
												</TableHead>
												<TableHead>Визитов</TableHead>
												<TableHead>
													Потрачено
												</TableHead>
												<TableHead>Мастер</TableHead>
												<TableHead className='pr-4 sm:pr-6'>
													Последняя услуга
												</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{visibleClients.map(client => (
												<TableRow
													key={client.clientPhone}
												>
													<TableCell className='pl-4 align-top sm:pl-6'>
														<div className='font-medium text-foreground'>
															{client.clientName}
														</div>
														<a
															href={`tel:${client.clientPhone}`}
															className='block text-xs text-muted-foreground hover:text-foreground'
														>
															{client.clientPhone}
														</a>
														{client.clientEmail && (
															<a
																href={`mailto:${client.clientEmail}`}
																className='block text-xs text-muted-foreground hover:text-foreground'
															>
																{client.clientEmail}
															</a>
														)}
													</TableCell>
													<TableCell className='align-top'>
														<div className='flex items-start gap-1.5'>
															<CalendarDaysIcon
																aria-hidden='true'
																className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
															/>
															<div>
																<div className='font-medium text-foreground'>
																	{formatClientDate(
																		client.lastVisitDate,
																	)}
																</div>
																<div className='text-xs text-muted-foreground'>
																	{formatTime(
																		client.lastVisitTime,
																	)}
																</div>
															</div>
														</div>
													</TableCell>
													<TableCell className='align-top'>
														<Badge variant='secondary'>
															{client.visitsCount}
														</Badge>
													</TableCell>
													<TableCell className='align-top'>
														<div className='font-medium text-foreground'>
															{formatPrice(
																client.totalSpent,
															)}
														</div>
													</TableCell>
													<TableCell className='align-top'>
														<div className='font-medium text-foreground'>
															{client.lastMasterName}
														</div>
														{client.masterNames
															.length > 1 && (
															<div className='text-xs text-muted-foreground'>
																Мастеров:{' '}
																{
																	client
																		.masterNames
																		.length
																}
															</div>
														)}
													</TableCell>
													<TableCell className='pr-4 align-top sm:pr-6'>
														<div className='flex items-start gap-1.5'>
															<ScissorsIcon
																aria-hidden='true'
																className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
															/>
															<div>
																<div className='font-medium text-foreground'>
																	{
																		client.lastServiceName
																	}
																</div>
															</div>
														</div>
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</div>
							)}
						</CardContent>
					</Card>

					<div className='flex flex-wrap items-center justify-between gap-3'>
						<p className='text-xs text-muted-foreground'>
							Показано {pageStart + 1}–{pageEnd} из{' '}
							{filteredClients.length}
							{hasActiveFilters &&
								` (всего клиентов: ${clients.length})`}
						</p>
						{totalPages > 1 && (
							<div className='flex flex-wrap items-center gap-1.5'>
								<Button
									type='button'
									size='sm'
									variant='outline'
									disabled={currentPage === 1}
									onClick={() =>
										setPage(current =>
											Math.max(1, current - 1),
										)
									}
									aria-label='Предыдущая страница'
									className='rounded-lg'
								>
									<ChevronLeftIcon
										aria-hidden='true'
										className='size-3.5'
									/>
									Назад
								</Button>
								{getPageItems(currentPage, totalPages).map(
									(item, index) =>
										item === 'ellipsis' ? (
											<span
												key={`ellipsis-${index}`}
												aria-hidden='true'
												className='px-1 text-sm text-muted-foreground'
											>
												…
											</span>
										) : (
											<Button
												key={item}
												type='button'
												size='sm'
												variant={
													item === currentPage
														? 'default'
														: 'outline'
												}
												onClick={() => setPage(item)}
												aria-current={
													item === currentPage
														? 'page'
														: undefined
												}
												aria-label={`Страница ${item}`}
												className='min-w-9 rounded-lg'
											>
												{item}
											</Button>
										),
								)}
								<Button
									type='button'
									size='sm'
									variant='outline'
									disabled={currentPage === totalPages}
									onClick={() =>
										setPage(current =>
											Math.min(
												totalPages,
												current + 1,
											),
										)
									}
									aria-label='Следующая страница'
									className='rounded-lg'
								>
									Вперёд
									<ChevronRightIcon
										aria-hidden='true'
										className='size-3.5'
									/>
								</Button>
							</div>
						)}
					</div>
				</>
			)}
		</section>
	)
}
