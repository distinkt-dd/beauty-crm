'use client'

import {
	ChevronLeftIcon,
	ChevronRightIcon,
	PencilIcon,
	PlusIcon,
	ScissorsIcon,
	SearchIcon,
	Trash2Icon,
	XIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { ServiceDialog } from '@/components/services/service-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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
import { toast } from '@/components/ui/toast'
import {
	getServicesErrorMessage,
	resolveMediaUrl,
	servicesApi,
	type Service,
} from '@/lib/services'

const PAGE_SIZE = 6

type PhotoFilter = 'all' | 'with' | 'without'

const PHOTO_FILTER_ITEMS: ReadonlyArray<{
	value: PhotoFilter
	label: string
}> = [
	{ value: 'all', label: 'Все услуги' },
	{ value: 'with', label: 'С фото' },
	{ value: 'without', label: 'Без фото' },
]

type PageItem = number | 'ellipsis'

const priceFormatter = new Intl.NumberFormat('ru-RU')

function formatPrice(price: number): string {
	return `${priceFormatter.format(price)} ₽`
}

function parsePriceFilter(value: string): number | null {
	const trimmed = value.trim()
	if (!trimmed) {
		return null
	}
	const parsed = Number(trimmed)
	return Number.isFinite(parsed) ? parsed : null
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

export function ServicesManager() {
	const [services, setServices] = useState<Service[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [dialogTarget, setDialogTarget] = useState<{
		service: Service | null
	} | null>(null)
	const [confirmTarget, setConfirmTarget] = useState<Service | null>(null)
	const [searchQuery, setSearchQuery] = useState('')
	const [minPrice, setMinPrice] = useState('')
	const [maxPrice, setMaxPrice] = useState('')
	const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('all')
	const [page, setPage] = useState(1)

	const filteredServices = useMemo(() => {
		const query = searchQuery.trim().toLowerCase()
		const min = parsePriceFilter(minPrice)
		const max = parsePriceFilter(maxPrice)

		return services.filter(service => {
			if (query) {
				const haystack =
					`${service.name} ${service.description ?? ''}`.toLowerCase()
				if (!haystack.includes(query)) {
					return false
				}
			}
			if (min !== null && service.price < min) {
				return false
			}
			if (max !== null && service.price > max) {
				return false
			}
			if (photoFilter === 'with' && service.photos.length === 0) {
				return false
			}
			if (photoFilter === 'without' && service.photos.length > 0) {
				return false
			}
			return true
		})
	}, [services, searchQuery, minPrice, maxPrice, photoFilter])

	const totalPages = Math.max(
		1,
		Math.ceil(filteredServices.length / PAGE_SIZE),
	)
	const currentPage = Math.min(page, totalPages)
	const pageStart = (currentPage - 1) * PAGE_SIZE
	const visibleServices = filteredServices.slice(
		pageStart,
		pageStart + PAGE_SIZE,
	)
	const pageEnd = pageStart + visibleServices.length
	const hasActiveFilters =
		searchQuery.trim() !== '' ||
		minPrice.trim() !== '' ||
		maxPrice.trim() !== '' ||
		photoFilter !== 'all'

	useEffect(() => {
		let cancelled = false

		async function loadServices() {
			try {
				const loadedServices = await servicesApi.getServices()
				if (cancelled) {
					return
				}
				setServices(loadedServices)
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getServicesErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadServices()

		return () => {
			cancelled = true
		}
	}, [])

	function resetFilters() {
		setSearchQuery('')
		setMinPrice('')
		setMaxPrice('')
		setPhotoFilter('all')
		setPage(1)
	}

	function handleSaved(updated: Service) {
		setServices(current => {
			const exists = current.some(service => service.id === updated.id)
			return exists
				? current.map(service =>
						service.id === updated.id ? updated : service,
					)
				: [...current, updated]
		})
	}

	async function handleDelete(service: Service) {
		setErrorMessage(null)
		try {
			await servicesApi.deleteService(service.id)
			setServices(current =>
				current.filter(item => item.id !== service.id),
			)
			toast.add({
				title: 'Услуга удалена',
				description: `Услуга «${service.name}» больше не доступна.`,
				type: 'info',
			})
		} catch (error) {
			const message = getServicesErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось удалить услугу',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<div className='flex flex-col gap-1.5'>
					<h1 className='font-heading text-2xl font-semibold tracking-tight'>
						Услуги
					</h1>
					<p className='text-sm text-muted-foreground'>
						Управляйте услугами салона: названиями, описаниями,
						ценами и фотографиями.
					</p>
				</div>
				<Button
					type='button'
					disabled={loading}
					onClick={() => setDialogTarget({ service: null })}
					className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
				>
					<PlusIcon aria-hidden='true' className='size-4' />
					Добавить услугу
				</Button>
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
			) : services.length === 0 ? (
				<div className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-12 text-center'>
					<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
						<ScissorsIcon aria-hidden='true' className='size-5' />
					</span>
					<div className='flex flex-col gap-1'>
						<p className='text-sm font-medium'>Услуг пока нет</p>
						<p className='text-xs text-muted-foreground'>
							Добавьте первую услугу, чтобы начать принимать
							записи.
						</p>
					</div>
					<Button
						type='button'
						onClick={() => setDialogTarget({ service: null })}
						className='h-9 rounded-lg'
					>
						<PlusIcon aria-hidden='true' className='size-4' />
						Добавить услугу
					</Button>
				</div>
			) : (
				<>
					<Card>
						<CardContent className='grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end'>
							<div className='flex flex-col gap-1.5'>
								<label
									htmlFor='services-search'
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
										id='services-search'
										name='services-search'
										type='search'
										autoComplete='off'
										placeholder='Название или описание'
										className='h-10 rounded-lg pr-3 pl-9 text-sm'
										value={searchQuery}
										onChange={event => {
											setSearchQuery(event.target.value)
											setPage(1)
										}}
									/>
								</div>
							</div>

							<div className='grid grid-cols-2 gap-2'>
								<div className='flex flex-col gap-1.5'>
									<label
										htmlFor='services-price-min'
										className='text-xs font-medium text-muted-foreground'
									>
										Цена от, ₽
									</label>
									<Input
										id='services-price-min'
										name='services-price-min'
										type='number'
										inputMode='numeric'
										min={0}
										step={1}
										placeholder='0'
										className='h-10 rounded-lg px-3 text-sm'
										value={minPrice}
										onChange={event => {
											setMinPrice(event.target.value)
											setPage(1)
										}}
									/>
								</div>
								<div className='flex flex-col gap-1.5'>
									<label
										htmlFor='services-price-max'
										className='text-xs font-medium text-muted-foreground'
									>
										Цена до, ₽
									</label>
									<Input
										id='services-price-max'
										name='services-price-max'
										type='number'
										inputMode='numeric'
										min={0}
										step={1}
										placeholder='∞'
										className='h-10 rounded-lg px-3 text-sm'
										value={maxPrice}
										onChange={event => {
											setMaxPrice(event.target.value)
											setPage(1)
										}}
									/>
								</div>
							</div>

							<div className='flex flex-col gap-1.5'>
								<span className='text-xs font-medium text-muted-foreground'>
									Фотографии
								</span>
								<Select
									items={PHOTO_FILTER_ITEMS}
									value={photoFilter}
									onValueChange={value => {
										if (value) {
											setPhotoFilter(value as PhotoFilter)
											setPage(1)
										}
									}}
								>
									<SelectTrigger
										aria-label='Фильтр по фотографиям'
										className='h-10 w-full rounded-lg'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{PHOTO_FILTER_ITEMS.map(item => (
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

					{visibleServices.length === 0 ? (
						<div className='flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center'>
							<p className='text-sm font-medium'>
								Услуги не найдены
							</p>
							<p className='text-xs text-muted-foreground'>
								Попробуйте изменить поисковый запрос или
								сбросить фильтры.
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
						<>
							<div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
								{visibleServices.map(service => (
									<Card
										key={service.id}
										className='flex flex-col overflow-hidden'
									>
										<div className='relative aspect-[4/3] w-full overflow-hidden bg-muted'>
											{service.photos[0] ? (
												<>
													{/* eslint-disable-next-line @next/next/no-img-element */}
													<img
														src={
															resolveMediaUrl(
																service.photos[0]
																	.url,
															) ?? ''
														}
														alt={service.name}
														className='size-full object-cover'
													/>
													{service.photos.length > 1 && (
														<span className='absolute right-2 bottom-2 rounded-full bg-background/85 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm'>
															{service.photos.length}{' '}
															фото
														</span>
													)}
												</>
											) : (
												<div className='flex size-full items-center justify-center text-muted-foreground'>
													<ScissorsIcon
														aria-hidden='true'
														className='size-8'
													/>
												</div>
											)}
										</div>
										<CardHeader className='flex-1'>
											<div className='flex items-start justify-between gap-3'>
												<CardTitle className='text-base leading-snug'>
													{service.name}
												</CardTitle>
												<Badge
													variant='secondary'
													className='shrink-0 text-sm font-semibold'
												>
													{formatPrice(service.price)} · {service.durationMinutes} мин
												</Badge>
											</div>
											{service.description && (
												<CardDescription className='whitespace-pre-line'>
													{service.description}
												</CardDescription>
											)}
										</CardHeader>
										<CardContent className='flex items-center justify-end gap-1.5'>
											<Button
												type='button'
												size='sm'
												variant='outline'
												onClick={() =>
													setDialogTarget({
														service,
													})
												}
												className='rounded-lg'
											>
												<PencilIcon
													aria-hidden='true'
													className='size-3.5'
												/>
												Редактировать
											</Button>
											<Button
												type='button'
												size='sm'
												variant='destructive'
												onClick={() =>
													setConfirmTarget(service)
												}
												className='rounded-lg'
											>
												<Trash2Icon
													aria-hidden='true'
													className='size-3.5'
												/>
												Удалить
											</Button>
										</CardContent>
									</Card>
								))}
							</div>

							<div className='flex flex-wrap items-center justify-between gap-3'>
								<p className='text-xs text-muted-foreground'>
									Показано {pageStart + 1}–{pageEnd} из{' '}
									{filteredServices.length}
									{hasActiveFilters &&
										` (всего услуг: ${services.length})`}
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
										{getPageItems(
											currentPage,
											totalPages,
										).map((item, index) =>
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
				</>
			)}

			{dialogTarget && (
				<ServiceDialog
					service={dialogTarget.service}
					onClose={() => setDialogTarget(null)}
					onSaved={handleSaved}
				/>
			)}

			{confirmTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmTarget(null)
						}
					}}
					title='Удалить услугу?'
					description={`Услуга «${confirmTarget.name}» и все её фотографии будут удалены.`}
					confirmLabel='Удалить услугу'
					pendingLabel='Удаляем...'
					onConfirm={() => handleDelete(confirmTarget)}
				/>
			)}
		</section>
	)
}
