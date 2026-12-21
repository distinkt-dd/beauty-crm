'use client'

import {
	CalendarClockIcon,
	CalendarDaysIcon,
	CheckCircle2Icon,
	Clock3Icon,
	LockKeyholeIcon,
	PencilIcon,
	PlusIcon,
	ScissorsIcon,
	UserXIcon,
	XCircleIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import Link from 'next/link'

import { BookingDialog } from '@/components/bookings/booking-dialog'
import { BookingRescheduleDialog } from '@/components/bookings/booking-reschedule-dialog'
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
import { Spinner } from '@/components/ui/spinner'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import {
	BOOKING_STATUS_META,
	bookingsApi,
	formatBookingDate,
	formatBookingPrice,
	formatTime,
	getBookingsErrorMessage,
	type Booking,
	type BookingWindowLimits,
} from '@/lib/bookings'
import type { ProfileRole } from '@/lib/profile'
import { servicesApi, type Service } from '@/lib/services'
import {
	buildStorageKey,
	parsePersistedRecord,
	usePersistentState,
} from '@/lib/storage/local-storage-store'
import { cn } from '@/lib/utils'

const DIALOG_TARGET_DEFAULTS: { bookingId: string | null } = {
	bookingId: null,
}

function sortBookings(items: Booking[]): Booking[] {
	return [...items].sort((a, b) => {
		const dateCompare = a.date.localeCompare(b.date)
		return dateCompare !== 0
			? dateCompare
			: a.startTime.localeCompare(b.startTime)
	})
}

export function BookingsJournal({
	role,
	canCreateBookings = true,
	storageScope,
}: {
	role: ProfileRole
	canCreateBookings?: boolean
	storageScope: string
}) {
	const isOwner = role === 'OWNER'
	const [bookings, setBookings] = useState<Booking[]>([])
	const [services, setServices] = useState<Service[]>([])
	const [limits, setLimits] = useState<BookingWindowLimits | null>(null)
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [dialogTarget, setDialogTarget] = usePersistentState<{
		bookingId: string | null
	} | null>(
		buildStorageKey(
			'dashboard-bookings',
			storageScope,
			'booking-dialog-target',
		),
		null,
		{
			parse: value =>
				parsePersistedRecord(value, DIALOG_TARGET_DEFAULTS),
		},
	)
	const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
	const [noShowTarget, setNoShowTarget] = useState<Booking | null>(null)
	const [rescheduleTargetId, setRescheduleTargetId] = usePersistentState<
		string | null
	>(
		buildStorageKey(
			'dashboard-bookings',
			storageScope,
			'reschedule-target',
		),
		null,
		{ parse: value => (typeof value === 'string' ? value : null) },
	)
	const dialogBooking =
		dialogTarget?.bookingId
			? (bookings.find(booking => booking.id === dialogTarget.bookingId) ??
				null)
			: null
	const rescheduleBooking = rescheduleTargetId
		? (bookings.find(booking => booking.id === rescheduleTargetId) ?? null)
		: null

	useEffect(() => {
		let cancelled = false

		async function loadData() {
			try {
				const [loadedBookings, loadedLimits, loadedServices] =
					await Promise.all([
						bookingsApi.getBookings(),
						bookingsApi.getWindowLimits(),
						isOwner
							? servicesApi.getServices()
							: Promise.resolve<Service[]>([]),
					])
				if (cancelled) {
					return
				}
				setBookings(sortBookings(loadedBookings))
				setLimits(loadedLimits)
				setServices(loadedServices)
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getBookingsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadData()

		return () => {
			cancelled = true
		}
	}, [isOwner])

	useEffect(() => {
		if (loading) {
			return
		}
		if (
			dialogTarget?.bookingId &&
			!bookings.some(booking => booking.id === dialogTarget.bookingId)
		) {
			setDialogTarget(null)
		}
		if (
			rescheduleTargetId &&
			!bookings.some(booking => booking.id === rescheduleTargetId)
		) {
			setRescheduleTargetId(null)
		}
	}, [
		bookings,
		dialogTarget,
		loading,
		rescheduleTargetId,
		setDialogTarget,
		setRescheduleTargetId,
	])

	function handleSaved(saved: Booking) {
		setBookings(current => {
			const exists = current.some(item => item.id === saved.id)
			const next = exists
				? current.map(item => (item.id === saved.id ? saved : item))
				: [...current, saved]
			return sortBookings(next)
		})
	}

	async function handleConfirm(booking: Booking) {
		setErrorMessage(null)
		try {
			const updated = await bookingsApi.updateBooking(booking.id, {
				status: 'CONFIRMED',
			})
			handleSaved(updated)
			toast.add({
				title: 'Запись подтверждена',
				description: `${booking.clientName} · ${formatBookingDate(booking.date)} в ${formatTime(booking.startTime)}`,
				type: 'success',
			})
		} catch (error) {
			const message = getBookingsErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось подтвердить запись',
				description: message,
				type: 'error',
			})
		}
	}

	async function handleNoShow(booking: Booking) {
		setErrorMessage(null)
		try {
			const updated = await bookingsApi.updateBooking(booking.id, {
				status: 'NO_SHOW',
			})
			handleSaved(updated)
			toast.add({
				title: 'Отмечена неявка',
				description: `${booking.clientName} · ${formatBookingDate(booking.date)} в ${formatTime(booking.startTime)}`,
				type: 'warning',
			})
		} catch (error) {
			const message = getBookingsErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось отметить неявку',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	async function handleCancel(booking: Booking) {
		setErrorMessage(null)
		try {
			const updated = await bookingsApi.updateBooking(booking.id, {
				status: 'CANCELLED',
			})
			handleSaved(updated)
			toast.add({
				title: 'Запись отменена',
				description: `${booking.clientName} · ${formatBookingDate(booking.date)} в ${formatTime(booking.startTime)}`,
				type: 'info',
			})
		} catch (error) {
			const message = getBookingsErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось отменить запись',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	const pendingCount = bookings.filter(
		booking => booking.status === 'CREATED',
	).length
	const confirmedCount = bookings.filter(
		booking => booking.status === 'CONFIRMED',
	).length
	const cancelledCount = bookings.filter(
		booking => booking.status === 'CANCELLED',
	).length
	const masters = limits?.masters ?? []

	return (
		<div className='flex flex-col gap-5'>
			<div className='flex flex-wrap items-start justify-between gap-3'>
				<div className='flex flex-col gap-1'>
					<p className='text-sm text-muted-foreground'>
						{isOwner
							? 'Все записи клиентов салона: время, услуга, мастер, контакты и пожелания.'
							: 'Ваши записи клиентов: можно подтвердить, перенести, отменить запись или отметить неявку.'}
					</p>
				</div>
				{isOwner && canCreateBookings && (
					<Button
						type='button'
						disabled={loading}
						onClick={() => setDialogTarget({ bookingId: null })}
						className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
					>
						<PlusIcon aria-hidden='true' className='size-4' />
						Добавить запись
					</Button>
				)}
			</div>

			{isOwner && !canCreateBookings && (
				<p className='rounded-xl border border-primary/15 bg-accent/50 px-3.5 py-3 text-sm text-accent-foreground'>
					Новые записи недоступны без активной подписки. Ранее созданные записи можно редактировать.{' '}
					<Link className='font-semibold underline' href='/dashboard/modules#booking-billing'>Управлять подпиской</Link>
				</p>
			)}

			{!isOwner && (
				<div className='flex items-start gap-2.5 rounded-xl border border-primary/15 bg-accent/50 px-3.5 py-3 text-sm text-accent-foreground'>
					<LockKeyholeIcon
						aria-hidden='true'
						className='mt-0.5 size-4 shrink-0'
					/>
					<p>
						Мастер видит назначенные ему записи и может подтверждать,
						переносить, отменять их или отмечать неявку клиента.
						Контактные данные, услугу и мастера изменяет владелец
						салона.
					</p>
				</div>
			)}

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
			) : (
				<>
					<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
						<Card className='bg-card/80 shadow-xs'>
							<CardHeader className='gap-1.5'>
								<CardDescription className='flex items-center gap-2 text-xs font-medium'>
									<CalendarDaysIcon
										aria-hidden='true'
										className='size-4 text-primary'
									/>
									Всего записей
								</CardDescription>
								<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
									{bookings.length}
								</CardTitle>
							</CardHeader>
						</Card>
						<Card className='bg-card/80 shadow-xs'>
							<CardHeader className='gap-1.5'>
								<CardDescription className='flex items-center gap-2 text-xs font-medium'>
									<Clock3Icon
										aria-hidden='true'
										className='size-4 text-info'
									/>
									Ожидают
								</CardDescription>
								<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
									{pendingCount}
								</CardTitle>
							</CardHeader>
						</Card>
						<Card className='bg-card/80 shadow-xs'>
							<CardHeader className='gap-1.5'>
								<CardDescription className='flex items-center gap-2 text-xs font-medium'>
									<CheckCircle2Icon
										aria-hidden='true'
										className='size-4 text-success'
									/>
									Подтверждено
								</CardDescription>
								<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
									{confirmedCount}
								</CardTitle>
							</CardHeader>
						</Card>
						<Card className='bg-card/80 shadow-xs'>
							<CardHeader className='gap-1.5'>
								<CardDescription className='flex items-center gap-2 text-xs font-medium'>
									<XCircleIcon
										aria-hidden='true'
										className='size-4 text-destructive'
									/>
									Отменено
								</CardDescription>
								<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
									{cancelledCount}
								</CardTitle>
							</CardHeader>
						</Card>
					</div>

					<Card className='overflow-hidden bg-card/90 shadow-card'>
						<CardHeader className='border-b border-border/70'>
							<div className='flex flex-wrap items-center justify-between gap-3'>
								<div>
									<CardTitle className='font-heading text-base font-semibold'>
										Журнал записей
									</CardTitle>
									<CardDescription className='mt-1'>
										{isOwner
											? 'Отменяйте и редактируйте записи клиентов.'
											: 'Записи, назначенные на ваше имя.'}
									</CardDescription>
								</div>
								<Badge variant='secondary'>
									{bookings.length} записей
								</Badge>
							</div>
						</CardHeader>
						<CardContent className='px-0'>
							{bookings.length === 0 ? (
								<div className='flex flex-col items-center gap-3 px-4 py-12 text-center'>
									<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
										<CalendarDaysIcon
											aria-hidden='true'
											className='size-5'
										/>
									</span>
									<div className='flex flex-col gap-1'>
										<p className='text-sm font-medium'>
											Записей пока нет
										</p>
										<p className='text-xs text-muted-foreground'>
											{isOwner
												? 'Добавьте первую запись клиента, чтобы она появилась в журнале.'
												: 'Когда владелец добавит для вас запись, она появится здесь.'}
										</p>
									</div>
									{isOwner && canCreateBookings && (
										<Button
											type='button'
											onClick={() =>
												setDialogTarget({
													bookingId: null,
												})
											}
											className='h-9 rounded-lg'
										>
											<PlusIcon
												aria-hidden='true'
												className='size-4'
											/>
											Добавить запись
										</Button>
									)}
								</div>
							) : (
								<div className='overflow-x-auto'>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead className='pl-4 sm:pl-6'>
													Когда
												</TableHead>
												<TableHead>Клиент</TableHead>
												<TableHead>Услуга</TableHead>
												<TableHead>Мастер</TableHead>
												<TableHead>Пожелания</TableHead>
												<TableHead>Статус</TableHead>
												<TableHead className='pr-4 sm:pr-6'>
													Действия
												</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{bookings.map(booking => {
												const status =
													BOOKING_STATUS_META[booking.status]
												const canManage =
													booking.status === 'CREATED' ||
													booking.status === 'CONFIRMED'
												return (
													<TableRow key={booking.id}>
														<TableCell className='pl-4 align-top sm:pl-6'>
															<div className='font-medium text-foreground'>
																{formatBookingDate(
																	booking.date,
																)}
															</div>
															<div className='text-xs text-muted-foreground'>
																{formatTime(
																	booking.startTime,
																)}
															</div>
														</TableCell>
														<TableCell className='align-top'>
															<div className='font-medium text-foreground'>
																{booking.clientName}
															</div>
															<a
																href={`tel:${booking.clientPhone}`}
																className='block text-xs text-muted-foreground hover:text-foreground'
															>
																{booking.clientPhone}
															</a>
															{booking.clientEmail && (
																<a
																	href={`mailto:${booking.clientEmail}`}
																	className='block text-xs text-muted-foreground hover:text-foreground'
																>
																	{booking.clientEmail}
																</a>
															)}
														</TableCell>
														<TableCell className='align-top'>
															<div className='flex items-start gap-1.5'>
																<ScissorsIcon
																	aria-hidden='true'
																	className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
																/>
																<div>
																	<div className='font-medium text-foreground'>
																		{booking.serviceName}
																	</div>
																	<div className='text-xs text-muted-foreground'>
																		{formatBookingPrice(
																			booking.servicePrice,
																		)}
																	</div>
																</div>
															</div>
														</TableCell>
														<TableCell className='align-top'>
															{booking.masterName}
														</TableCell>
														<TableCell className='align-top'>
															{booking.wishes ? (
																<p className='max-w-xs whitespace-pre-line break-words text-sm text-muted-foreground'>
																	{booking.wishes}
																</p>
															) : (
																<span className='text-muted-foreground'>
																	—
																</span>
															)}
														</TableCell>
														<TableCell className='align-top'>
															<Badge
																variant='outline'
																className={cn(
																	'whitespace-nowrap',
																	status.className,
																)}
															>
																{status.label}
															</Badge>
														</TableCell>
														<TableCell className='pr-4 align-top sm:pr-6'>
															{isOwner ? (
																<div className='flex flex-wrap items-center gap-1.5'>
																	<Button
																		type='button'
																		size='sm'
																		variant='outline'
																		onClick={() =>
																			setDialogTarget({
																				bookingId:
																					booking.id,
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
																	{booking.status !==
																		'CANCELLED' && (
																		<Button
																			type='button'
																			size='sm'
																			variant='outline'
																			onClick={() =>
																				setCancelTarget(
																					booking,
																				)
																			}
																			className='rounded-lg text-destructive hover:text-destructive'
																		>
																			<XCircleIcon
																				aria-hidden='true'
																				className='size-3.5'
																			/>
																			Отменить
																		</Button>
																	)}
																	{(booking.status ===
																		'CREATED' ||
																		booking.status ===
																			'CONFIRMED') && (
																		<Button
																			type='button'
																			size='sm'
																			variant='outline'
																			onClick={() =>
																				setNoShowTarget(
																					booking,
																				)
																			}
																			className='rounded-lg text-warning-foreground hover:text-warning-foreground'
																		>
																			<UserXIcon
																				aria-hidden='true'
																				className='size-3.5'
																			/>
																			Неявка
																		</Button>
																	)}
																</div>
															) : canManage ? (
																<div className='flex flex-wrap items-center gap-1.5'>
																	{booking.status ===
																		'CREATED' && (
																		<Button
																			type='button'
																			size='sm'
																			variant='outline'
																			onClick={() =>
																				void handleConfirm(
																					booking,
																				)
																			}
																			className='rounded-lg text-success hover:text-success'
																		>
																			<CheckCircle2Icon
																				aria-hidden='true'
																				className='size-3.5'
																			/>
																			Подтвердить
																		</Button>
																	)}
																	<Button
																		type='button'
																		size='sm'
																		variant='outline'
																		onClick={() =>
																			setRescheduleTargetId(
																				booking.id,
																			)
																		}
																		className='rounded-lg'
																	>
																		<CalendarClockIcon
																			aria-hidden='true'
																			className='size-3.5'
																		/>
																		Перенести
																	</Button>
																	<Button
																		type='button'
																		size='sm'
																		variant='outline'
																		onClick={() =>
																			setCancelTarget(
																				booking,
																			)
																		}
																		className='rounded-lg text-destructive hover:text-destructive'
																	>
																		<XCircleIcon
																			aria-hidden='true'
																			className='size-3.5'
																		/>
																		Отменить
																	</Button>
																	<Button
																		type='button'
																		size='sm'
																		variant='outline'
																		onClick={() =>
																			setNoShowTarget(
																				booking,
																			)
																		}
																		className='rounded-lg text-warning-foreground hover:text-warning-foreground'
																	>
																		<UserXIcon
																			aria-hidden='true'
																			className='size-3.5'
																		/>
																		Неявка
																	</Button>
																</div>
															) : (
																<span className='text-muted-foreground'>
																	—
																</span>
															)}
														</TableCell>
													</TableRow>
												)
											})}
										</TableBody>
									</Table>
								</div>
							)}
						</CardContent>
					</Card>
				</>
			)}

			{dialogTarget &&
				isOwner &&
				!loading &&
				(!dialogTarget.bookingId || dialogBooking) && (
					<BookingDialog
						key={dialogTarget.bookingId ?? 'new'}
						booking={dialogBooking}
						storageKey={buildStorageKey(
							'dashboard-bookings',
							storageScope,
							'booking-dialog',
							dialogTarget.bookingId ?? 'new',
						)}
						services={services}
						masters={masters}
						bookings={bookings}
						onClose={() => setDialogTarget(null)}
						onSaved={handleSaved}
					/>
				)}

			{rescheduleBooking && !isOwner && (
				<BookingRescheduleDialog
					key={rescheduleBooking.id}
					booking={rescheduleBooking}
					storageKey={buildStorageKey(
						'dashboard-bookings',
						storageScope,
						'reschedule-dialog',
						rescheduleBooking.id,
					)}
					bookings={bookings}
					onClose={() => setRescheduleTargetId(null)}
					onSaved={handleSaved}
				/>
			)}

			{cancelTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setCancelTarget(null)
						}
					}}
					title='Отменить запись?'
					description={`Запись клиента ${cancelTarget.clientName} на ${formatBookingDate(cancelTarget.date)} в ${formatTime(cancelTarget.startTime)} будет отмечена как отменённая.`}
					confirmLabel='Отменить запись'
					pendingLabel='Отменяем...'
					onConfirm={() => handleCancel(cancelTarget)}
				/>
			)}

			{noShowTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setNoShowTarget(null)
						}
					}}
					title='Отметить неявку клиента?'
					description={`Клиент ${noShowTarget.clientName} не пришёл на запись ${formatBookingDate(noShowTarget.date)} в ${formatTime(noShowTarget.startTime)}. Запись получит статус «Неявка» и будет учтена в аналитике.`}
					confirmLabel='Отметить неявку'
					pendingLabel='Отмечаем...'
					onConfirm={() => handleNoShow(noShowTarget)}
				/>
			)}
		</div>
	)
}
