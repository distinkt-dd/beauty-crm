'use client'

import { CalendarClockIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { BookingSlotPicker } from '@/components/bookings/booking-slot-picker'
import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import {
	BOOKING_CLIENT_EMAIL_MAX_LENGTH,
	BOOKING_CLIENT_NAME_MAX_LENGTH,
	BOOKING_STATUS_ITEMS,
	BOOKING_WISHES_MAX_LENGTH,
	DEFAULT_BOOKING_STEP_MINUTES,
	bookingFormSchema,
	bookingsApi,
	formatBookingPrice,
	getBookingsErrorMessage,
	getFirstAvailableDate,
	getSalonDateTime,
	DEFAULT_SALON_TIMEZONE,
	getMonthKey,
	getMonthStart,
	parseDateString,
	type Booking,
	type BookingFieldErrors,
	type BookingStatus,
	type BookingWindow,
	type MasterBookingWindowLimits,
} from '@/lib/bookings'
import type { Service } from '@/lib/services'
import {
	parsePersistedRecord,
	usePersistentState,
} from '@/lib/storage/local-storage-store'

type BookingDialogDraft = {
	clientName: string
	clientPhone: string
	clientEmail: string
	serviceId: string
	masterId: string
	date: string
	startTime: string
	monthKey: string
	wishes: string
	status: BookingStatus
}

export function BookingDialog({
	booking,
	initialClient,
	services,
	masters,
	bookings,
	storageKey,
	onClose,
	onSaved,
}: {
	booking: Booking | null
	initialClient?: {
		name: string
		phone: string
		email: string | null
	}
	services: Service[]
	masters: MasterBookingWindowLimits[]
	bookings: Booking[]
	storageKey: string
	onClose: () => void
	onSaved: (booking: Booking) => void
}) {
	const createDraft = (): BookingDialogDraft => ({
		clientName: booking?.clientName ?? initialClient?.name ?? '',
		clientPhone: booking?.clientPhone ?? initialClient?.phone ?? '',
		clientEmail: booking?.clientEmail ?? initialClient?.email ?? '',
		serviceId:
			booking?.serviceId &&
			services.some(service => service.id === booking.serviceId)
				? booking.serviceId
				: '',
		masterId:
			booking?.masterId &&
			masters.some(master => master.masterId === booking.masterId)
				? booking.masterId
				: '',
		date: booking?.date ?? '',
		startTime: booking?.startTime ?? '',
		monthKey: booking?.date
			? getMonthKey(parseDateString(booking.date))
			: getMonthKey(new Date()),
		wishes: booking?.wishes ?? '',
		status: booking?.status ?? 'CREATED',
	})
	const [draft, setDraft, clearDraft] = usePersistentState<BookingDialogDraft>(
		storageKey,
		createDraft,
		{
			parse: value =>
				parsePersistedRecord(value, createDraft()),
		},
	)
	const {
		clientName,
		clientPhone,
		clientEmail,
		serviceId,
		masterId,
		date,
		startTime,
		monthKey,
		wishes,
		status,
	} = draft
	const monthDate = getMonthStart(parseDateString(`${monthKey}-01`))
	const setClientName = (value: string) =>
		setDraft(current => ({ ...current, clientName: value }))
	const setClientPhone = (value: string) =>
		setDraft(current => ({ ...current, clientPhone: value }))
	const setClientEmail = (value: string) =>
		setDraft(current => ({ ...current, clientEmail: value }))
	const setServiceId = (value: string) =>
		setDraft(current => ({ ...current, serviceId: value, startTime: current.serviceId === value ? current.startTime : '' }))
	const setStartTime = (value: string) =>
		setDraft(current => ({ ...current, startTime: value }))
	const setWishes = (value: string) =>
		setDraft(current => ({ ...current, wishes: value }))
	const setStatus = (value: BookingStatus) =>
		setDraft(current => ({ ...current, status: value }))
	const dateRef = useRef(date)
	const [timezone, setTimezone] = useState(DEFAULT_SALON_TIMEZONE)
	const [masterWindows, setMasterWindows] = useState<BookingWindow[]>([])
	const [stepMinutes, setStepMinutes] = useState(
		DEFAULT_BOOKING_STEP_MINUTES,
	)
	const [windowsLoading, setWindowsLoading] = useState(false)
	const [windowsError, setWindowsError] = useState<string | null>(null)
	const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({})
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)

	const durationMinutes = booking && booking.serviceId === serviceId
		? booking.serviceDurationMinutes
		: services.find(service => service.id === serviceId)?.durationMinutes
	const serviceItems = services.map(service => ({
		value: service.id,
		label: `${service.name} — ${formatBookingPrice(service.price)} · ${service.durationMinutes} мин`,
	}))
	const masterItems = masters.map(master => ({
		value: master.masterId,
		label: master.masterName,
	}))
	const selectedMasterName =
		masters.find(master => master.masterId === masterId)?.masterName ?? null
	const missingReferences = services.length === 0 || masters.length === 0

	useEffect(() => {
		dateRef.current = date
	}, [date])

	useEffect(() => {
		if (!masterId) {
			return
		}

		let cancelled = false

		async function loadMasterWindows() {
			setWindowsLoading(true)
			setWindowsError(null)
			try {
				const [loaded, loadedLimits] = await Promise.all([
					bookingsApi.getWindows({ masterId }),
					bookingsApi.getWindowLimits(),
				])
				if (cancelled) {
					return
				}
				setMasterWindows(loaded)
				setStepMinutes(loadedLimits.bookingStepMinutes)
				setTimezone(loadedLimits.timezone)

				const shouldAutoSelect =
					(!booking || booking.masterId !== masterId) &&
					!dateRef.current
				if (!shouldAutoSelect) {
					return
				}
				const currentBooking =
					booking && booking.masterId === masterId ? booking : null
				const defaultDate = getFirstAvailableDate({
					windows: loaded,
					bookings,
					masterId,
					fromDate: getSalonDateTime(new Date(), loadedLimits.timezone).date,
					timezone: loadedLimits.timezone,
					durationMinutes,
					stepMinutes: loadedLimits.bookingStepMinutes,
					currentBooking,
				})
				if (defaultDate) {
					setDraft(current => ({
						...current,
						date: defaultDate,
						startTime: '',
						monthKey: getMonthKey(parseDateString(defaultDate)),
					}))
				}
			} catch (error) {
				if (!cancelled) {
					setWindowsError(getBookingsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setWindowsLoading(false)
				}
			}
		}

		void loadMasterWindows()

		return () => {
			cancelled = true
		}
	}, [masterId, booking, bookings, setDraft, durationMinutes])

	function handleMasterChange(nextMasterId: string) {
		setDraft(current => ({
			...current,
			masterId: nextMasterId,
			date: '',
			startTime: '',
			monthKey: getMonthKey(new Date()),
		}))
		setMasterWindows([])
		setWindowsError(null)
		setFieldErrors(current => ({
			...current,
			masterId: undefined,
			date: undefined,
			startTime: undefined,
		}))
	}

	function handleDateChange(nextDate: string) {
		setDraft(current => ({
			...current,
			date: nextDate,
			...(nextDate !== current.date ? { startTime: '' } : {}),
		}))
		setFieldErrors(current => ({
			...current,
			date: undefined,
			startTime: undefined,
		}))
	}

	function handleTimeChange(nextTime: string) {
		setStartTime(nextTime)
		setFieldErrors(current => ({
			...current,
			startTime: undefined,
		}))
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		const parsed = bookingFormSchema.safeParse({
			clientName,
			clientPhone,
			clientEmail,
			serviceId,
			masterId,
			date,
			startTime,
			wishes,
			status,
		})
		if (!parsed.success) {
			const nextErrors: BookingFieldErrors = {}
			for (const issue of parsed.error.issues) {
				const field = issue.path[0]
				if (
					typeof field === 'string' &&
					!nextErrors[field as keyof BookingFieldErrors]
				) {
					let message = issue.message
					if (field === 'date' && !date) {
						message = 'Выберите дату из доступных окон!'
					}
					if (field === 'startTime' && !startTime) {
						message = 'Выберите время из свободных окон!'
					}
					nextErrors[field as keyof BookingFieldErrors] = message
				}
			}
			setFieldErrors(nextErrors)
			setErrorMessage(null)
			return
		}

		const payload = {
			clientName: parsed.data.clientName,
			clientPhone: parsed.data.clientPhone,
			clientEmail:
				parsed.data.clientEmail === '' ? null : parsed.data.clientEmail,
			serviceId: parsed.data.serviceId,
			masterId: parsed.data.masterId,
			date: parsed.data.date,
			startTime: parsed.data.startTime,
			wishes: parsed.data.wishes === '' ? null : parsed.data.wishes,
			status: parsed.data.status,
		}

		setFieldErrors({})
		setErrorMessage(null)
		setIsPending(true)
		const isNew = !booking
		try {
			const saved = booking
				? await bookingsApi.updateBooking(booking.id, payload)
				: await bookingsApi.createBooking(payload)
			toast.add({
				title: isNew ? 'Запись создана' : 'Запись обновлена',
				description: `${saved.clientName} · ${saved.serviceName} · ${saved.date} в ${saved.startTime}`,
				type: 'success',
			})
			clearDraft()
			onSaved(saved)
			onClose()
		} catch (error) {
			setErrorMessage(getBookingsErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open && !isPending) {
					clearDraft()
					onClose()
				}
			}}
		>
			<DialogContent className='max-h-[92dvh] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto p-4 sm:w-full sm:max-w-3xl'>
				<DialogHeader>
					<DialogTitle>
						{booking ? 'Редактировать запись' : 'Новая запись'}
					</DialogTitle>
					<DialogDescription>
						Укажите клиента, услугу и мастера, затем выберите одно из
						свободных окон мастера.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					className='flex min-w-0 flex-col gap-4'
				>
					{missingReferences && (
						<div className='flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft/60 px-3 py-2 text-xs text-warning-foreground'>
							<CalendarClockIcon
								aria-hidden='true'
								className='mt-0.5 size-4 shrink-0'
							/>
							<p>
								{services.length === 0 && (
									<>
										Сначала добавьте услугу в разделе{' '}
										<Link
											href='/dashboard/services'
											className='font-semibold underline underline-offset-2'
										>
											Услуги
										</Link>
										.
									</>
								)}
								{services.length === 0 && masters.length === 0 && ' '}
								{masters.length === 0 && (
									<>
										Пригласите и подключите мастера в разделе{' '}
										<Link
											href='/dashboard/masters'
											className='font-semibold underline underline-offset-2'
										>
											Мастеры
										</Link>
										.
									</>
								)}
							</p>
						</div>
					)}

					<div className='grid min-w-0 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]'>
						<FieldGroup className='min-w-0 gap-4'>
							<div className='grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'>
								<Field
									data-invalid={Boolean(fieldErrors.clientName)}
								>
									<FieldLabel htmlFor='booking-client-name'>
										Клиент *
									</FieldLabel>
									<Input
										id='booking-client-name'
										name='clientName'
										autoComplete='off'
										placeholder='Например, Анна Смирнова'
										maxLength={
											BOOKING_CLIENT_NAME_MAX_LENGTH
										}
										className='h-10 rounded-lg px-3.5 text-sm'
										value={clientName}
										onChange={event => {
											setClientName(event.target.value)
											setFieldErrors(current => ({
												...current,
												clientName: undefined,
											}))
										}}
										aria-invalid={
											Boolean(fieldErrors.clientName) ||
											undefined
										}
									/>
									<FieldError>
										{fieldErrors.clientName}
									</FieldError>
								</Field>

								<Field
									data-invalid={Boolean(fieldErrors.clientPhone)}
								>
									<FieldLabel htmlFor='booking-client-phone'>
										Телефон *
									</FieldLabel>
									<Input
										id='booking-client-phone'
										name='clientPhone'
										type='tel'
										autoComplete='off'
										placeholder='+7 999 123-45-67'
										className='h-10 rounded-lg px-3.5 text-sm'
										value={clientPhone}
										onChange={event => {
											setClientPhone(event.target.value)
											setFieldErrors(current => ({
												...current,
												clientPhone: undefined,
											}))
										}}
										aria-invalid={
											Boolean(fieldErrors.clientPhone) ||
											undefined
										}
									/>
									<FieldError>
										{fieldErrors.clientPhone}
									</FieldError>
								</Field>
							</div>

							<Field data-invalid={Boolean(fieldErrors.clientEmail)}>
								<FieldLabel htmlFor='booking-client-email'>
									Email клиента
								</FieldLabel>
								<Input
									id='booking-client-email'
									name='clientEmail'
									type='email'
									autoComplete='off'
									placeholder='client@example.com'
									maxLength={BOOKING_CLIENT_EMAIL_MAX_LENGTH}
									className='h-10 rounded-lg px-3.5 text-sm'
									value={clientEmail}
									onChange={event => {
										setClientEmail(event.target.value)
										setFieldErrors(current => ({
											...current,
											clientEmail: undefined,
										}))
									}}
									aria-invalid={
										Boolean(fieldErrors.clientEmail) ||
										undefined
									}
								/>
								<FieldError>{fieldErrors.clientEmail}</FieldError>
							</Field>

							<div className='grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'>
								<Field
									data-invalid={Boolean(fieldErrors.serviceId)}
								>
									<FieldLabel htmlFor='booking-service'>
										Услуга *
									</FieldLabel>
									<Select
										items={serviceItems}
										value={serviceId}
										onValueChange={value => {
											if (typeof value === 'string') {
												setServiceId(value)
												setFieldErrors(current => ({
													...current,
													serviceId: undefined,
												}))
											}
										}}
									>
										<SelectTrigger
											id='booking-service'
											className='h-10 w-full min-w-0 rounded-lg'
										>
											<SelectValue placeholder='Выберите услугу' />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{serviceItems.map(item => (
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
									<FieldError>
										{fieldErrors.serviceId}
									</FieldError>
								</Field>

								<Field
									data-invalid={Boolean(fieldErrors.masterId)}
								>
									<FieldLabel htmlFor='booking-master'>
										Мастер *
									</FieldLabel>
									<Select
										items={masterItems}
										value={masterId}
										onValueChange={value => {
											if (typeof value === 'string') {
												handleMasterChange(value)
											}
										}}
									>
										<SelectTrigger
											id='booking-master'
											className='h-10 w-full min-w-0 rounded-lg'
										>
											<SelectValue placeholder='Выберите мастера' />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{masterItems.map(item => (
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
									<FieldError>
										{fieldErrors.masterId}
									</FieldError>
								</Field>
							</div>

							<Field data-invalid={Boolean(fieldErrors.status)}>
								<FieldLabel htmlFor='booking-status'>
									Статус
								</FieldLabel>
								<Select
									items={BOOKING_STATUS_ITEMS}
									value={status}
									onValueChange={value => {
										if (typeof value === 'string') {
											setStatus(value as BookingStatus)
										}
									}}
								>
									<SelectTrigger
										id='booking-status'
										className='h-10 w-full min-w-0 rounded-lg'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{BOOKING_STATUS_ITEMS.map(item => (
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
								<FieldDescription>
									Владелец может перевести запись в нужный
									статус или отменить её.
								</FieldDescription>
								<FieldError>{fieldErrors.status}</FieldError>
							</Field>

							<Field data-invalid={Boolean(fieldErrors.wishes)}>
								<FieldLabel htmlFor='booking-wishes'>
									Пожелания клиента
								</FieldLabel>
								<Textarea
									id='booking-wishes'
									name='wishes'
									placeholder='Например, аллергия на лак, любимый оттенок, просьбы по времени'
									maxLength={BOOKING_WISHES_MAX_LENGTH}
									className='min-h-24 rounded-lg px-3.5 text-sm'
									value={wishes}
									onChange={event => {
										setWishes(event.target.value)
										setFieldErrors(current => ({
											...current,
											wishes: undefined,
										}))
									}}
									aria-invalid={
										Boolean(fieldErrors.wishes) || undefined
									}
								/>
								<FieldError>{fieldErrors.wishes}</FieldError>
							</Field>
						</FieldGroup>

						<BookingSlotPicker
							masterId={masterId}
							masterName={selectedMasterName}
							windows={masterWindows}
							bookings={bookings}
							stepMinutes={stepMinutes}
							timezone={timezone}
							durationMinutes={durationMinutes}
							currentBooking={booking}
							loading={windowsLoading}
							errorMessage={windowsError}
							monthDate={monthDate}
							selectedDate={date}
							selectedTime={startTime}
							dateError={fieldErrors.date}
							timeError={fieldErrors.startTime}
							disabled={isPending}
							onMonthChange={nextMonth =>
								setDraft(current => ({
									...current,
									monthKey: getMonthKey(nextMonth),
								}))
							}
							onSelectDate={handleDateChange}
							onSelectTime={handleTimeChange}
						/>
					</div>

					{errorMessage && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{errorMessage}
						</p>
					)}

					<DialogFooter>
						<Button
							type='button'
							variant='outline'
							disabled={isPending}
							onClick={() => {
								clearDraft()
								onClose()
							}}
						>
							Отмена
						</Button>
						<Button
							type='submit'
							disabled={isPending || missingReferences}
							className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{isPending
								? 'Сохраняем...'
								: booking
									? 'Сохранить'
									: 'Создать запись'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
