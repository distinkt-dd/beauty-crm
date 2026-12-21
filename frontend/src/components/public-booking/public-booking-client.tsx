'use client'

import {
	CalendarClockIcon,
	CalendarDaysIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	Clock3Icon,
	ImagesIcon,
	ScissorsIcon,
	SearchIcon,
	SparklesIcon,
	XCircleIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { BookingSlotPicker } from '@/components/bookings/booking-slot-picker'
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
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { Toaster, toast } from '@/components/ui/toast'
import {
	BOOKING_STATUS_META,
	formatBookingDate,
	formatBookingPrice,
	formatTime,
	getBookingsErrorMessage,
	getFirstAvailableDate,
	getSalonDateTime,
	getMonthKey,
	getMonthStart,
	parseDateString,
	type BookingSlotBooking,
	type BookingWindow,
} from '@/lib/bookings'
import { resolveMediaUrl } from '@/lib/profile'
import {
	publicBookingApi,
	parseBookingAccessCode,
	publicBookingFormSchema,
	type PublicBooking,
	type PublicBookingReceipt,
	type PublicMasterShowcasePhoto,
	type PublicSalon,
	type PublicSchedule,
} from '@/lib/public-booking'
import {
	buildStorageKey,
	usePersistentState,
} from '@/lib/storage/local-storage-store'
import { cn } from '@/lib/utils'

function parseStringValue(value: unknown): string | null {
	return typeof value === 'string' ? value : null
}

function parseMonthKeyValue(value: unknown): string | null {
	return typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)
		? value
		: null
}

type FormField =
	| 'clientName'
	| 'clientPhone'
	| 'clientEmail'
	| 'serviceId'
	| 'masterId'
	| 'date'
	| 'startTime'
	| 'wishes'

type FormFieldErrors = Partial<Record<FormField, string>>

function sortAscending(items: PublicBooking[]): PublicBooking[] {
	return [...items].sort((a, b) => {
		const dateCompare = a.date.localeCompare(b.date)
		return dateCompare !== 0
			? dateCompare
			: a.startTime.localeCompare(b.startTime)
	})
}

function sortDescending(items: PublicBooking[]): PublicBooking[] {
	return [...items].sort((a, b) => {
		const dateCompare = b.date.localeCompare(a.date)
		return dateCompare !== 0
			? dateCompare
			: b.startTime.localeCompare(a.startTime)
	})
}

function isActiveBooking(booking: PublicBooking): boolean {
	return booking.status === 'CREATED' || booking.status === 'CONFIRMED'
}

function isCurrentBooking(booking: PublicBooking, today: string): boolean {
	return isActiveBooking(booking) && booking.date >= today
}

export function PublicBookingClient({ salon }: { salon: PublicSalon }) {
	const [phone, setPhone] = usePersistentState(
		buildStorageKey('public-booking', salon.slug, 'phone'),
		'',
		{ parse: parseStringValue },
	)
	const [accessInput, setAccessInput] = useState('')
	const [loadedCode, setLoadedCode] = useState('')
	const [receipt, setReceipt] = useState<PublicBookingReceipt | null>(null)
	const [bookings, setBookings] = useState<PublicBooking[]>([])
	const [bookingsLoading, setBookingsLoading] = useState(false)
	const [bookingsLoaded, setBookingsLoaded] = useState(false)
	const [bookingsError, setBookingsError] = useState<string | null>(null)
	const [scheduleVersion, setScheduleVersion] = useState(0)

	async function loadBookings(code: string) {
		if (!parseBookingAccessCode(code)) {
			setBookingsError('Введите код, полученный при записи.')
			setLoadedCode('')
			setBookings([])
			setBookingsLoaded(false)
			return
		}
		setBookingsLoading(true)
		setBookingsError(null)
		setLoadedCode('')
		try {
			const loaded = await publicBookingApi.getBooking(salon.slug, code)
			setBookings([loaded])
			setLoadedCode(code.trim())
			setBookingsLoaded(true)
		} catch (error) {
			setBookingsError(getBookingsErrorMessage(error))
			setBookings([])
			setBookingsLoaded(false)
		} finally {
			setBookingsLoading(false)
		}
	}
	function handleBookingChanged(updated?: PublicBooking) {
		if (updated) setBookings(current => current.map(item => item.id === updated.id ? updated : item))
		setScheduleVersion(version => version + 1)
	}
	function handleBookingCreated(saved: PublicBookingReceipt) {
		setReceipt(saved)
		setAccessInput(saved.accessCode)
		setLoadedCode(saved.accessCode)
		setBookings([saved])
		setBookingsError(null)
		setBookingsLoaded(true)
		setScheduleVersion(version => version + 1)
	}

	return (
		<div className='min-h-screen bg-surface-warm'>
			<header className='border-b border-border/70 bg-background/80 backdrop-blur-xl'>
				<div className='mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6'>
					<div className='flex items-center gap-3'>
						<span className='flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-brand'>
							<SparklesIcon
								aria-hidden='true'
								className='size-5'
							/>
						</span>
						<div className='min-w-0'>
							<p className='truncate font-heading text-lg font-semibold tracking-tight'>
								{salon.name}
							</p>
							<p className='text-xs text-muted-foreground'>
								Онлайн-запись
							</p>
						</div>
					</div>
					<span className='hidden rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground sm:inline-flex'>
						Запись без регистрации
					</span>
				</div>
			</header>

			<main className='mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-8'>
				{salon.canCreateBookings === false ? (
					<section className='self-start rounded-2xl border border-border bg-card p-6'>
						<h1 className='font-heading text-xl font-semibold'>Новые записи временно недоступны</h1>
						<p className='mt-2 text-sm text-muted-foreground'>
							Свяжитесь с салоном, чтобы записаться. Если у вас уже есть запись, воспользуйтесь кодом доступа.
						</p>
					</section>
				) : (
					<PublicBookingForm
						salon={salon}
						phone={phone}
						onPhoneChange={setPhone}
						scheduleVersion={scheduleVersion}
						onCreated={handleBookingCreated}
					/>
				)}

				<ClientBookingsPanel
										key={loadedCode}
										salon={salon}
										accessInput={accessInput}
										onAccessInputChange={setAccessInput}
										accessCode={loadedCode}
										receipt={receipt}
					bookings={bookings}
					loading={bookingsLoading}
					loaded={bookingsLoaded}
					error={bookingsError}
					onSearch={() => void loadBookings(accessInput)}
					onChanged={handleBookingChanged}
				/>
			</main>

			<footer className='border-t border-border/70 px-4 py-6 text-center text-xs text-muted-foreground sm:px-6'>
				{salon.name} · онлайн-запись через beauty-crm
			</footer>
			<Toaster />
		</div>
	)
}

function PublicBookingForm({
	salon,
	phone,
	onPhoneChange,
	scheduleVersion,
	onCreated,
}: {
	salon: PublicSalon
	phone: string
	onPhoneChange: (value: string) => void
	scheduleVersion: number
	onCreated: (booking: PublicBookingReceipt) => void
}) {
	const draftKey = (field: string) =>
		buildStorageKey('public-booking', salon.slug, 'form', field)
	const [clientName, setClientName] = usePersistentState(
		draftKey('clientName'),
		'',
		{ parse: parseStringValue },
	)
	const [clientEmail, setClientEmail] = usePersistentState(
		draftKey('clientEmail'),
		'',
		{ parse: parseStringValue },
	)
	const [serviceId, setServiceId] = usePersistentState(
		draftKey('serviceId'),
		'',
		{ parse: parseStringValue },
	)
	const [masterId, setMasterId] = usePersistentState(
		draftKey('masterId'),
		'',
		{ parse: parseStringValue },
	)
	const [date, setDate] = usePersistentState(draftKey('date'), '', {
		parse: parseStringValue,
	})
	const [startTime, setStartTime] = usePersistentState(
		draftKey('startTime'),
		'',
		{ parse: parseStringValue },
	)
	const [monthKey, setMonthKey] = usePersistentState(
		draftKey('monthKey'),
		getMonthKey(new Date()),
		{ parse: parseMonthKeyValue },
	)
	const monthDate = getMonthStart(parseDateString(`${monthKey}-01`))
	const [wishes, setWishes] = usePersistentState(draftKey('wishes'), '', {
		parse: parseStringValue,
	})
	const [windows, setWindows] = useState<BookingWindow[]>([])
	const [bookedSlots, setBookedSlots] = useState<BookingSlotBooking[]>([])
	const [stepMinutes, setStepMinutes] = useState(salon.bookingStepMinutes)
	const [timezone, setTimezone] = useState(salon.timezone)
	const [scheduleLoading, setScheduleLoading] = useState(false)
	const [scheduleError, setScheduleError] = useState<string | null>(null)
	const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({})
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)
	const dateRef = useRef(date)

	useEffect(() => {
		dateRef.current = date
	}, [date])

	const serviceItems = salon.services.map(service => ({
		value: service.id,
		label: `${service.name} — ${formatBookingPrice(service.price)} · ${service.durationMinutes} мин`,
	}))
	const masterItems = salon.masters.map(master => ({
		value: master.id,
		label: master.name,
	}))
	const selectedMaster =
		salon.masters.find(master => master.id === masterId) ?? null
	const selectedMasterName = selectedMaster?.name ?? null
	const selectedService =
		salon.services.find(service => service.id === serviceId) ?? null

	useEffect(() => {
		if (!masterId) {
			return
		}
		let cancelled = false
		async function loadSchedule() {
			setScheduleLoading(true)
			setScheduleError(null)
			try {
				const schedule: PublicSchedule =
					await publicBookingApi.getSchedule(salon.slug, masterId)
				if (cancelled) {
					return
				}
				setWindows(schedule.windows)
				setBookedSlots(schedule.bookings)
				setStepMinutes(schedule.stepMinutes)
				setTimezone(schedule.timezone)
				if (!dateRef.current) {
					const firstDate = getFirstAvailableDate({
						windows: schedule.windows,
						bookings: schedule.bookings,
						masterId,
						fromDate: getSalonDateTime(new Date(), schedule.timezone).date,
						timezone: schedule.timezone,
						durationMinutes: selectedService?.durationMinutes,
						stepMinutes: schedule.stepMinutes,
					})
					if (firstDate) {
						setDate(firstDate)
						setMonthKey(getMonthKey(parseDateString(firstDate)))
					}
				}
			} catch (error) {
				if (!cancelled) {
					setScheduleError(getBookingsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setScheduleLoading(false)
				}
			}
		}
		void loadSchedule()
		return () => {
			cancelled = true
		}
	}, [masterId, salon.slug, scheduleVersion, setDate, setMonthKey, selectedService?.durationMinutes])

	function handleMasterChange(value: string) {
		setMasterId(value)
		setDate('')
		setStartTime('')
		setWindows([])
		setBookedSlots([])
		setScheduleError(null)
		setMonthKey(getMonthKey(new Date()))
		setFieldErrors(current => ({
			...current,
			masterId: undefined,
			date: undefined,
			startTime: undefined,
		}))
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}
		const parsed = publicBookingFormSchema.safeParse({
			clientName,
			clientPhone: phone,
			clientEmail,
			serviceId,
			masterId,
			date,
			startTime,
			wishes,
		})
		if (!parsed.success) {
			const nextErrors: FormFieldErrors = {}
			for (const issue of parsed.error.issues) {
				const field = issue.path[0]
				if (
					typeof field === 'string' &&
					!nextErrors[field as FormField]
				) {
					nextErrors[field as FormField] = issue.message
				}
			}
			setFieldErrors(nextErrors)
			setErrorMessage(null)
			return
		}

		setFieldErrors({})
		setErrorMessage(null)
		setIsPending(true)
		try {
			const saved = await publicBookingApi.createBooking(salon.slug, {
				clientName: parsed.data.clientName,
				clientPhone: parsed.data.clientPhone,
				clientEmail:
					parsed.data.clientEmail === ''
						? null
						: parsed.data.clientEmail,
				serviceId: parsed.data.serviceId,
				masterId: parsed.data.masterId,
				date: parsed.data.date,
				startTime: parsed.data.startTime,
				wishes:
					parsed.data.wishes === '' ? null : parsed.data.wishes,
			})
			toast.add({
				title: 'Вы записаны!',
				description: `${saved.serviceName} · ${formatBookingDate(saved.date)} в ${formatTime(saved.startTime)}`,
				type: 'success',
			})
			setWishes('')
			setDate('')
			setStartTime('')
			onCreated(saved)
		} catch (error) {
			setErrorMessage(getBookingsErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	const missingReferences =
		salon.services.length === 0 || salon.masters.length === 0

	return (
		<Card className='bg-card/95 shadow-card'>
			<CardHeader>
				<CardTitle className='flex items-center gap-2 font-heading text-xl'>
					<CalendarDaysIcon
						aria-hidden='true'
						className='size-5 text-primary'
					/>
					Записаться онлайн
				</CardTitle>
				<CardDescription>
					Выберите услугу, мастера и удобное время. Запись сразу
					попадёт в журнал салона.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={handleSubmit}
					className='flex flex-col gap-5'
				>
					{missingReferences && (
						<p className='rounded-lg border border-warning/30 bg-warning-soft/60 px-3 py-2 text-sm text-warning-foreground'>
							{salon.services.length === 0
								? 'В салоне пока не добавлены услуги для онлайн-записи.'
								: 'В салоне пока нет мастеров для онлайн-записи.'}
						</p>
					)}

					<FieldGroup className='gap-4'>
						<div className='grid gap-4 sm:grid-cols-2'>
							<Field
								data-invalid={Boolean(
									fieldErrors.clientName,
								)}
							>
								<FieldLabel htmlFor='public-client-name'>
									Ваше имя *
								</FieldLabel>
								<Input
									id='public-client-name'
									name='clientName'
									autoComplete='name'
									placeholder='Например, Анна'
									maxLength={150}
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
								data-invalid={Boolean(
									fieldErrors.clientPhone,
								)}
							>
								<FieldLabel htmlFor='public-client-phone'>
									Телефон *
								</FieldLabel>
								<Input
									id='public-client-phone'
									name='clientPhone'
									type='tel'
									autoComplete='tel'
									placeholder='+7 999 123-45-67'
									className='h-10 rounded-lg px-3.5 text-sm'
									value={phone}
									onChange={event => {
										onPhoneChange(event.target.value)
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
								<FieldDescription>
									По этому телефону вы сможете найти и
									изменить свои записи.
								</FieldDescription>
								<FieldError>
									{fieldErrors.clientPhone}
								</FieldError>
							</Field>
						</div>

						<Field data-invalid={Boolean(fieldErrors.clientEmail)}>
							<FieldLabel htmlFor='public-client-email'>
								Email (необязательно)
							</FieldLabel>
							<Input
								id='public-client-email'
								name='clientEmail'
								type='email'
								autoComplete='email'
								placeholder='client@example.com'
								maxLength={100}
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

						<div className='grid gap-4 sm:grid-cols-2'>
							<Field
								data-invalid={Boolean(fieldErrors.serviceId)}
							>
								<FieldLabel htmlFor='public-service'>
									Услуга *
								</FieldLabel>
								<Select
									items={serviceItems}
									value={serviceId}
									onValueChange={value => {
										if (typeof value === 'string') {
											setServiceId(value)
											if (serviceId !== value) setStartTime('')
											setFieldErrors(current => ({
												...current,
												serviceId: undefined,
											}))
										}
									}}
								>
									<SelectTrigger
										id='public-service'
										className='h-10 w-full min-w-0 rounded-lg'
									>
										<SelectValue placeholder='Выберите услугу' />
									</SelectTrigger>
									<SelectContent className='w-auto max-w-[min(30rem,calc(100vw-2rem))] min-w-(--anchor-width)'>
										<SelectGroup>
											{serviceItems.map(item => (
												<SelectItem
													key={item.value}
													value={item.value}
													className='items-start py-1.5 whitespace-normal [&_[data-slot=select-item-text]]:min-w-0 [&_[data-slot=select-item-text]]:shrink [&_[data-slot=select-item-text]]:whitespace-normal'
												>
													{item.label}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
								{selectedService?.description ? (
									<FieldDescription>
										{selectedService.description}
									</FieldDescription>
								) : null}
								<FieldError>
									{fieldErrors.serviceId}
								</FieldError>
							</Field>

							<Field
								data-invalid={Boolean(fieldErrors.masterId)}
							>
								<FieldLabel htmlFor='public-master'>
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
										id='public-master'
										className='h-10 w-full min-w-0 rounded-lg'
									>
										<SelectValue placeholder='Выберите мастера' />
									</SelectTrigger>
									<SelectContent className='w-auto max-w-[min(30rem,calc(100vw-2rem))] min-w-(--anchor-width)'>
										<SelectGroup>
											{masterItems.map(item => (
												<SelectItem
													key={item.value}
													value={item.value}
													className='items-start py-1.5 whitespace-normal [&_[data-slot=select-item-text]]:min-w-0 [&_[data-slot=select-item-text]]:shrink [&_[data-slot=select-item-text]]:whitespace-normal'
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

						<Field data-invalid={Boolean(fieldErrors.wishes)}>
							<FieldLabel htmlFor='public-wishes'>
								Пожелания
							</FieldLabel>
							<Textarea
								id='public-wishes'
								name='wishes'
								placeholder='Например, любимый оттенок или просьбы по времени'
								maxLength={1000}
								className='min-h-20 rounded-lg px-3.5 text-sm'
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

					{selectedMaster &&
						selectedMaster.showcasePhotos.length > 0 && (
							<MasterShowcaseSlider
								key={selectedMaster.id}
								masterName={selectedMaster.name}
								photos={selectedMaster.showcasePhotos}
							/>
						)}

					<BookingSlotPicker
						masterId={masterId}
						masterName={selectedMasterName}
						windows={windows}
						bookings={bookedSlots}
						stepMinutes={stepMinutes}
						timezone={timezone}
						durationMinutes={selectedService?.durationMinutes}
						currentBooking={null}
						loading={scheduleLoading}
						errorMessage={scheduleError}
						monthDate={monthDate}
						selectedDate={date}
						selectedTime={startTime}
						dateError={fieldErrors.date}
						timeError={fieldErrors.startTime}
						disabled={isPending}
						onMonthChange={nextMonth =>
							setMonthKey(getMonthKey(nextMonth))
						}
						onSelectDate={nextDate => {
							setDate(nextDate)
							if (nextDate !== date) {
								setStartTime('')
							}
							setFieldErrors(current => ({
								...current,
								date: undefined,
								startTime: undefined,
							}))
						}}
						onSelectTime={nextTime => {
							setStartTime(nextTime)
							setFieldErrors(current => ({
								...current,
								startTime: undefined,
							}))
						}}
					/>

					{errorMessage && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{errorMessage}
						</p>
					)}

					<Button
						type='submit'
						disabled={isPending || missingReferences}
						className='h-11 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
					>
						{isPending ? 'Записываем...' : 'Записаться'}
					</Button>
				</form>
			</CardContent>
		</Card>
	)
}

function MasterShowcaseSlider({
	masterName,
	photos,
}: {
	masterName: string
	photos: PublicMasterShowcasePhoto[]
}) {
	const [index, setIndex] = useState(0)

	if (photos.length === 0) {
		return null
	}
	const safeIndex = Math.min(index, photos.length - 1)
	const photo = photos[safeIndex]
	const hasMultiple = photos.length > 1
	const showPrevious = () =>
		setIndex(current => (current - 1 + photos.length) % photos.length)
	const showNext = () => setIndex(current => (current + 1) % photos.length)

	return (
		<section className='flex flex-col gap-2.5 rounded-xl border border-border bg-surface-warm/50 p-3'>
			<div className='flex items-center justify-between gap-2'>
				<h3 className='flex min-w-0 items-center gap-2 font-heading text-sm font-semibold'>
					<ImagesIcon
						aria-hidden='true'
						className='size-4 shrink-0 text-primary'
					/>
					<span className='truncate'>
						Работы мастера {masterName}
					</span>
				</h3>
				{hasMultiple && (
					<span className='shrink-0 text-xs text-muted-foreground'>
						{safeIndex + 1} / {photos.length}
					</span>
				)}
			</div>
			<div className='relative overflow-hidden rounded-lg border border-border bg-muted'>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img
					src={resolveMediaUrl(photo.url) ?? ''}
					alt={`Работа мастера ${masterName} — фото ${safeIndex + 1}`}
					loading='lazy'
					className='h-44 w-full object-cover sm:h-48'
				/>
				{hasMultiple && (
					<>
						<Button
							type='button'
							size='icon-sm'
							variant='secondary'
							onClick={showPrevious}
							aria-label='Предыдущее фото'
							className='absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-background/90 shadow-sm hover:bg-background'
						>
							<ChevronLeftIcon aria-hidden='true' />
						</Button>
						<Button
							type='button'
							size='icon-sm'
							variant='secondary'
							onClick={showNext}
							aria-label='Следующее фото'
							className='absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-background/90 shadow-sm hover:bg-background'
						>
							<ChevronRightIcon aria-hidden='true' />
						</Button>
					</>
				)}
			</div>
			{hasMultiple && (
				<div className='flex justify-center gap-1.5'>
					{photos.map((item, photoIndex) => (
						<button
							key={item.id}
							type='button'
							onClick={() => setIndex(photoIndex)}
							aria-label={`Фото ${photoIndex + 1}`}
							aria-current={photoIndex === safeIndex}
							className={cn(
								'h-1.5 rounded-full transition-all',
								photoIndex === safeIndex
									? 'w-5 bg-primary'
									: 'w-1.5 bg-border hover:bg-muted-foreground/50',
							)}
						/>
					))}
				</div>
			)}
		</section>
	)
}

function ClientBookingsPanel({
	salon,
	accessInput,
	onAccessInputChange,
	accessCode,
	receipt,
	bookings,
	loading,
	loaded,
	error,
	onSearch,
	onChanged,
}: {
	salon: PublicSalon
	accessInput: string
	onAccessInputChange: (value: string) => void
	accessCode: string
	receipt: PublicBookingReceipt | null
	bookings: PublicBooking[]
	loading: boolean
	loaded: boolean
	error: string | null
	onSearch: () => void
	onChanged: (updated?: PublicBooking) => void
}) {
	const [cancelTarget, setCancelTarget] = useState<PublicBooking | null>(null)
	const [rescheduleTarget, setRescheduleTarget] = useState<PublicBooking | null>(null)
	const [actionError, setActionError] = useState<string | null>(null)
	const today = getSalonDateTime(new Date(), salon.timezone).date
	const currentBookings = sortAscending(
		bookings.filter(booking => isCurrentBooking(booking, today)),
	)
	const historyBookings = sortDescending(
		bookings.filter(booking => !isCurrentBooking(booking, today)),
	)

	async function handleCancel(booking: PublicBooking) {
		setActionError(null)
		try {
			const updated = await publicBookingApi.updateBooking(
				salon.slug,
				accessCode,
				{
					status: 'CANCELLED',
				},
			)
			toast.add({
				title: 'Запись отменена',
				description: `${formatBookingDate(booking.date)} в ${formatTime(booking.startTime)}`,
				type: 'info',
			})
			onChanged(updated)
		} catch (cancelError) {
			const message = getBookingsErrorMessage(cancelError)
			setActionError(message)
			toast.add({
				title: 'Не удалось отменить запись',
				description: message,
				type: 'error',
			})
			throw cancelError
		}
	}

	return (
		<div className='flex flex-col gap-5'>
			<Card className='bg-card/95 shadow-card'>
				<CardHeader>
					<CardTitle className='flex items-center gap-2 font-heading text-lg'>
						<SearchIcon
							aria-hidden='true'
							className='size-4 text-primary'
						/>
						Управление записью
					</CardTitle>
					<CardDescription>
						Введите код, полученный при бронировании, чтобы посмотреть, перенести или отменить запись.
					</CardDescription>
				</CardHeader>
				<CardContent className='flex flex-col gap-4'>
										{receipt && (
												<div className='rounded-lg border border-border p-3 text-sm'>
														<p>Сохраните код. Он действует до {new Date(receipt.accessExpiresAt).toLocaleString('ru-RU')}. Не передавайте его другим.</p>
														<label htmlFor='public-booking-receipt' className='sr-only'>Ваш код доступа</label>
														<Input id='public-booking-receipt' readOnly value={receipt.accessCode} onFocus={event => event.currentTarget.select()} />
														<p>Если код потерян или истёк, обратитесь в салон.</p>
												</div>
										)}
					<form
						onSubmit={event => {
							event.preventDefault()
							onSearch()
						}}
						className='flex flex-col gap-2 sm:flex-row'
					>
						<Input
							id='public-access-code'
														type='password'
														autoComplete='off'
														maxLength={90}
														placeholder='Код доступа к записи'
														aria-label='Код доступа к записи'
							className='h-10 min-w-0 flex-1 rounded-lg px-3.5 text-sm'
							value={accessInput}
							onChange={event =>
								onAccessInputChange(event.target.value)
							}
						/>
						<Button
							type='submit'
							disabled={loading}
							className='h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{loading ? (
								<Spinner className='size-4' />
							) : (
								<SearchIcon
									aria-hidden='true'
									className='size-4'
								/>
							)}
							Найти
						</Button>
					</form>
					{(error || actionError) && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{error ?? actionError}
						</p>
					)}
					{loading ? (
						<div className='flex items-center justify-center py-6'>
							<Spinner className='size-5 text-muted-foreground' />
						</div>
					) : !loaded ? (
						<p className='rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
							Здесь появится запись после ввода кода.
						</p>
					) : bookings.length === 0 ? (
						<p className='rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
							Запись не найдена.
						</p>
					) : null}
				</CardContent>
			</Card>

			{loaded && !loading && currentBookings.length > 0 && (
				<section className='flex flex-col gap-3'>
					<h2 className='flex items-center gap-2 font-heading text-base font-semibold'>
						<Clock3Icon
							aria-hidden='true'
							className='size-4 text-primary'
						/>
						Текущие записи
					</h2>
					{currentBookings.map(booking => (
						<BookingCard
							key={booking.id}
							booking={booking}
							current
							onReschedule={() => {
								setRescheduleTarget(booking)
								setActionError(null)
							}}
							onCancel={() => {
								setCancelTarget(booking)
								setActionError(null)
							}}
						/>
					))}
				</section>
			)}

			{loaded && !loading && historyBookings.length > 0 && (
				<section className='flex flex-col gap-3'>
					<h2 className='flex items-center gap-2 font-heading text-base font-semibold'>
						<CalendarClockIcon
							aria-hidden='true'
							className='size-4 text-muted-foreground'
						/>
						Последние записи
					</h2>
					{historyBookings.map(booking => (
						<BookingCard key={booking.id} booking={booking} />
					))}
				</section>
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
					description={`Запись на ${cancelTarget.serviceName} ${formatBookingDate(cancelTarget.date)} в ${formatTime(cancelTarget.startTime)} будет отменена.`}
					confirmLabel='Отменить запись'
					pendingLabel='Отменяем...'
					onConfirm={() => handleCancel(cancelTarget)}
				/>
			)}

			{rescheduleTarget && (
				<PublicRescheduleDialog
					salon={salon}
					booking={rescheduleTarget}
					accessCode={accessCode}
					onClose={() => setRescheduleTarget(null)}
					onSaved={updated => {
						onChanged(updated)
					}}
				/>
			)}
		</div>
	)
}

function BookingCard({
	booking,
	current = false,
	onReschedule,
	onCancel,
}: {
	booking: PublicBooking
	current?: boolean
	onReschedule?: () => void
	onCancel?: () => void
}) {
	const status = BOOKING_STATUS_META[booking.status]
	return (
		<Card
			className={cn(
				'gap-3 shadow-xs',
				current ? 'border-primary/20 bg-card' : 'bg-card/70',
			)}
		>
			<CardContent className='flex flex-col gap-3 p-4'>
				<div className='flex flex-wrap items-start justify-between gap-2'>
					<div>
						<p className='font-heading text-base font-semibold'>
							{formatBookingDate(booking.date)}
						</p>
						<p className='text-sm text-muted-foreground'>
							{formatTime(booking.startTime)}
						</p>
					</div>
					<Badge
						variant='outline'
						className={cn('whitespace-nowrap', status.className)}
					>
						{status.label}
					</Badge>
				</div>
				<div className='flex flex-col gap-1.5 text-sm'>
					<p className='flex items-center gap-2 font-medium'>
						<ScissorsIcon
							aria-hidden='true'
							className='size-3.5 text-muted-foreground'
						/>
						{booking.serviceName}
						<span className='font-normal text-muted-foreground'>
							· {formatBookingPrice(booking.servicePrice)}
						</span>
					</p>
					<p className='text-muted-foreground'>
						Мастер: {booking.masterName}
					</p>
				</div>
				{current && (onReschedule || onCancel) && (
					<div className='flex flex-wrap gap-2 border-t border-border/70 pt-3'>
						{onReschedule && (
							<Button
								type='button'
								size='sm'
								variant='outline'
								onClick={onReschedule}
								className='rounded-lg'
							>
								<CalendarClockIcon
									aria-hidden='true'
									className='size-3.5'
								/>
								Перенести
							</Button>
						)}
						{onCancel && (
							<Button
								type='button'
								size='sm'
								variant='outline'
								onClick={onCancel}
								className='rounded-lg text-destructive hover:text-destructive'
							>
								<XCircleIcon
									aria-hidden='true'
									className='size-3.5'
								/>
								Отменить
							</Button>
						)}
					</div>
				)}
			</CardContent>
		</Card>
	)
}

function PublicRescheduleDialog({
	salon,
	booking,
	accessCode,
	onClose,
	onSaved,
}: {
	salon: PublicSalon
	booking: PublicBooking
	accessCode: string
	onClose: () => void
	onSaved: (booking: PublicBooking) => void
}) {
	const draftKey = (field: string) =>
		buildStorageKey(
			'public-booking',
			salon.slug,
			'reschedule',
			booking.id,
			field,
		)
	const [date, setDate, clearDate] = usePersistentState(
		draftKey('date'),
		booking.date,
		{ parse: parseStringValue },
	)
	const [startTime, setStartTime, clearStartTime] = usePersistentState(
		draftKey('startTime'),
		booking.startTime,
		{ parse: parseStringValue },
	)
	const [monthKey, setMonthKey, clearMonthKey] = usePersistentState(
		draftKey('monthKey'),
		getMonthKey(parseDateString(booking.date)),
		{ parse: parseMonthKeyValue },
	)
	const monthDate = getMonthStart(parseDateString(`${monthKey}-01`))
	const resetDraft = () => {
		clearDate()
		clearStartTime()
		clearMonthKey()
	}
	const [windows, setWindows] = useState<BookingWindow[]>([])
	const [bookedSlots, setBookedSlots] = useState<BookingSlotBooking[]>([])
	const [stepMinutes, setStepMinutes] = useState(salon.bookingStepMinutes)
	const [timezone, setTimezone] = useState(salon.timezone)
	const [loading, setLoading] = useState(Boolean(booking.masterId))
	const [loadError, setLoadError] = useState<string | null>(null)
	const [submitError, setSubmitError] = useState<string | null>(null)
	const [dateError, setDateError] = useState<string | undefined>()
	const [timeError, setTimeError] = useState<string | undefined>()
	const [isPending, setIsPending] = useState(false)

	useEffect(() => {
		if (!booking.masterId) {
			return
		}
		let cancelled = false
		async function load() {
			setLoading(true)
			try {
				const schedule = await publicBookingApi.getSchedule(
					salon.slug,
					booking.masterId ?? undefined,
				)
				if (cancelled) {
					return
				}
				setWindows(schedule.windows)
				setBookedSlots(schedule.bookings)
				setStepMinutes(schedule.stepMinutes)
				setTimezone(schedule.timezone)
			} catch (error) {
				if (!cancelled) {
					setLoadError(getBookingsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}
		void load()
		return () => {
			cancelled = true
		}
	}, [booking.masterId, salon.slug])

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}
		if (!date) {
			setDateError('Выберите дату из доступных окон!')
			return
		}
		if (!startTime) {
			setTimeError('Выберите время из свободных окон!')
			return
		}
		setSubmitError(null)
		setIsPending(true)
		try {
			const updated = await publicBookingApi.updateBooking(
				salon.slug,
				accessCode,
				{
					masterId: booking.masterId ?? undefined,
					date,
					startTime,
				},
			)
			toast.add({
				title: 'Запись перенесена',
				description: `${updated.serviceName} · ${formatBookingDate(updated.date)} в ${formatTime(updated.startTime)}`,
				type: 'success',
			})
			resetDraft()
			onSaved(updated)
			onClose()
		} catch (error) {
			setSubmitError(getBookingsErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open && !isPending) {
					resetDraft()
					onClose()
				}
			}}
		>
			<DialogContent className='max-h-[92dvh] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] overflow-y-auto p-4 sm:w-full sm:max-w-2xl'>
				<DialogHeader>
					<DialogTitle className='flex items-center gap-2'>
						<CalendarClockIcon
							aria-hidden='true'
							className='size-5 text-primary'
						/>
						Перенести запись
					</DialogTitle>
					<DialogDescription>
						{booking.serviceName} · {booking.masterName} ·{' '}
						{formatBookingDate(booking.date)} в{' '}
						{formatTime(booking.startTime)}
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className='flex flex-col gap-4'>
					{booking.masterId ? (
						<BookingSlotPicker
							masterId={booking.masterId}
							masterName={booking.masterName}
							windows={windows}
							bookings={bookedSlots}
							stepMinutes={stepMinutes}
							timezone={timezone}
							durationMinutes={booking.serviceDurationMinutes}
							currentBooking={booking}
							loading={loading}
							errorMessage={loading ? null : loadError}
							monthDate={monthDate}
							selectedDate={date}
							selectedTime={startTime}
							dateError={dateError}
							timeError={timeError}
							disabled={isPending}
							onMonthChange={nextMonth =>
								setMonthKey(getMonthKey(nextMonth))
							}
							onSelectDate={nextDate => {
								setDate(nextDate)
								if (nextDate !== date) {
									setStartTime('')
								}
								setDateError(undefined)
								setTimeError(undefined)
							}}
							onSelectTime={nextTime => {
								setStartTime(nextTime)
								setTimeError(undefined)
							}}
						/>
					) : (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							У записи не указан мастер.
						</p>
					)}

					{submitError && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{submitError}
						</p>
					)}

					<DialogFooter>
						<Button
							type='button'
							variant='outline'
							disabled={isPending}
							onClick={() => {
								resetDraft()
								onClose()
							}}
						>
							Отмена
						</Button>
						<Button
							type='submit'
							disabled={isPending || loading}
							className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{isPending ? 'Переносим...' : 'Перенести запись'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
