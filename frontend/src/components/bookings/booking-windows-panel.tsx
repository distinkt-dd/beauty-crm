'use client'

import { ru } from 'date-fns/locale'
import {
	CalendarClockIcon,
	Clock3Icon,
	PlusIcon,
	Trash2Icon,
	UsersIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { WindowLimitsPanel } from '@/components/bookings/window-limits-panel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
	Field,
	FieldError,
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
import { toast } from '@/components/ui/toast'
import {
	DEFAULT_BOOKING_STEP_MINUTES,
	bookingWindowFormSchema,
	bookingsApi,
	formatDateLong,
	formatMonthTitle,
	formatTime,
	getBookingTimeOptions,
	getBookingsErrorMessage,
	getMonthKey,
	getMonthStart,
	isBookingDateTimeInPast,
	isBookingTimeAlignedToStep,
	parseDateString,
	toDateString,
	type BookingWindow,
	type BookingWindowFieldErrors,
	type BookingWindowLimits,
} from '@/lib/bookings'
import type { ProfileRole } from '@/lib/profile'
import {
	buildStorageKey,
	parsePersistedRecord,
	usePersistentState,
} from '@/lib/storage/local-storage-store'

type BookingWindowsDraft = {
	selectedMasterId: string | null
	monthKey: string
	selectedDate: string
	formDate: string
	startTime: string
	endTime: string
}

function sortWindows(items: BookingWindow[]): BookingWindow[] {
	return [...items].sort((a, b) => {
		const dateCompare = a.date.localeCompare(b.date)
		return dateCompare !== 0
			? dateCompare
			: a.startTime.localeCompare(b.startTime)
	})
}

function getDefaultWindowTimes(stepMinutes: number): {
	startTime: string
	endTime: string
} {
	const options = getBookingTimeOptions(stepMinutes)
	const startOptions = options.slice(0, -1)
	const startTime = startOptions.includes('10:00')
		? '10:00'
		: (startOptions.find(time => time >= '10:00') ??
			startOptions[0] ??
			'00:00')
	return {
		startTime,
		endTime: options.find(time => time > startTime) ?? startTime,
	}
}

export function BookingWindowsPanel({
	role,
	storageScope,
}: {
	role: ProfileRole
	storageScope: string
}) {
	const isOwner = role === 'OWNER'
	const today = useMemo(() => {
		const date = new Date()
		date.setHours(0, 0, 0, 0)
		return date
	}, [])
	const createDraft = (): BookingWindowsDraft => ({
		selectedMasterId: null,
		monthKey: getMonthKey(today),
		selectedDate: toDateString(today),
		formDate: toDateString(today),
		startTime: '10:00',
		endTime: '11:00',
	})
	const [draft, setDraft] = usePersistentState<BookingWindowsDraft>(
		buildStorageKey('dashboard-bookings', storageScope, 'windows', 'draft'),
		createDraft,
		{
			parse: value =>
				parsePersistedRecord(value, createDraft()),
		},
	)
	const { selectedMasterId, monthKey, startTime, endTime } = draft
	const monthDate = getMonthStart(parseDateString(`${monthKey}-01`))
	const selectedDate = draft.selectedDate
		? parseDateString(draft.selectedDate)
		: undefined
	const formDate = draft.formDate
	const [limits, setLimits] = useState<BookingWindowLimits | null>(null)
	const [windows, setWindows] = useState<BookingWindow[]>([])
	const [loading, setLoading] = useState(true)
	const [windowsLoading, setWindowsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [fieldErrors, setFieldErrors] = useState<BookingWindowFieldErrors>({})
	const [isAdding, setIsAdding] = useState(false)
	const [deleteTarget, setDeleteTarget] = useState<BookingWindow | null>(null)

	const selectedMaster =
		limits?.masters.find(master => master.masterId === selectedMasterId) ??
		null
	const stepMinutes =
		limits?.bookingStepMinutes ?? DEFAULT_BOOKING_STEP_MINUTES
	const timeOptions = getBookingTimeOptions(stepMinutes)
	const startTimeOptions = timeOptions.slice(0, -1)
	const endTimeOptions = timeOptions.filter(time => time > startTime)
	const startTimeItems = startTimeOptions.map(time => ({
		value: time,
		label: formatTime(time),
	}))
	const endTimeItems = endTimeOptions.map(time => ({
		value: time,
		label: formatTime(time),
	}))

	function handleLimitsUpdated(updated: BookingWindowLimits) {
		const stepChanged =
			limits?.bookingStepMinutes !== updated.bookingStepMinutes
		setLimits(updated)
		if (stepChanged) {
			const defaults = getDefaultWindowTimes(
				updated.bookingStepMinutes,
			)
			setDraft(current => ({
				...current,
				startTime: defaults.startTime,
				endTime: defaults.endTime,
			}))
			setFieldErrors(current => ({
				...current,
				startTime: undefined,
				endTime: undefined,
			}))
		}
	}

	useEffect(() => {
		let cancelled = false

		async function loadLimits() {
			try {
				const loaded = await bookingsApi.getWindowLimits()
				if (cancelled) {
					return
				}
				setLimits(loaded)
				const defaults = getDefaultWindowTimes(
					loaded.bookingStepMinutes,
				)
				const step = loaded.bookingStepMinutes
				const timeOptions = getBookingTimeOptions(step)
				setDraft(current => {
					const startTime = isBookingTimeAlignedToStep(
						current.startTime,
						step,
					)
						? current.startTime
						: defaults.startTime
					const endTime =
						isBookingTimeAlignedToStep(current.endTime, step) &&
						current.endTime > startTime
							? current.endTime
							: (timeOptions.find(time => time > startTime) ??
								defaults.endTime)
					return {
						...current,
						startTime,
						endTime,
						selectedMasterId:
							current.selectedMasterId &&
							loaded.masters.some(
								master =>
									master.masterId ===
									current.selectedMasterId,
							)
								? current.selectedMasterId
								: (loaded.masters[0]?.masterId ?? null),
					}
				})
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

		void loadLimits()

		return () => {
			cancelled = true
		}
	}, [setDraft])

	useEffect(() => {
		if (!selectedMasterId) {
			return
		}

		let cancelled = false

		async function loadWindows() {
			setWindowsLoading(true)
			try {
				const loaded = await bookingsApi.getWindows({
					month: monthKey,
					masterId: selectedMasterId ?? undefined,
				})
				if (cancelled) {
					return
				}
				setWindows(sortWindows(loaded))
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getBookingsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setWindowsLoading(false)
				}
			}
		}

		void loadWindows()

		return () => {
			cancelled = true
		}
	}, [monthKey, selectedMasterId])

	const datesWithWindows = useMemo(
		() => windows.map(window => parseDateString(window.date)),
		[windows],
	)

	function handleMonthChange(nextMonth: Date) {
		const nextStart = getMonthStart(nextMonth)
		const nextKey = getMonthKey(nextStart)
		setWindows([])
		const nextSelectedDate =
			draft.selectedDate &&
			getMonthKey(parseDateString(draft.selectedDate)) === nextKey
				? draft.selectedDate
				: ''
		const nextFormDate =
			formDate &&
			getMonthKey(parseDateString(formDate)) === nextKey
				? formDate
				: toDateString(nextStart)
		setDraft(current => ({
			...current,
			monthKey: nextKey,
			selectedDate: nextSelectedDate,
			formDate: nextFormDate,
		}))
	}

	async function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isAdding) {
			return
		}
		if (!selectedMasterId || !selectedMaster) {
			setErrorMessage('Выберите мастера!')
			return
		}

		const parsed = bookingWindowFormSchema.safeParse({
			date: formDate,
			startTime,
			endTime,
		})
		if (!parsed.success) {
			const nextErrors: BookingWindowFieldErrors = {}
			for (const issue of parsed.error.issues) {
				const field = issue.path[0]
				if (
					(field === 'date' ||
						field === 'startTime' ||
						field === 'endTime') &&
					!nextErrors[field]
				) {
					nextErrors[field] = issue.message
				}
			}
			setFieldErrors(nextErrors)
			setErrorMessage(null)
			return
		}

		if (!isBookingTimeAlignedToStep(parsed.data.startTime, stepMinutes)) {
			setFieldErrors({
				startTime: `Время начала должно быть кратно шагу записи — ${stepMinutes} мин!`,
			})
			setErrorMessage(null)
			return
		}
		if (!isBookingTimeAlignedToStep(parsed.data.endTime, stepMinutes)) {
			setFieldErrors({
				endTime: `Время окончания должно быть кратно шагу записи — ${stepMinutes} мин!`,
			})
			setErrorMessage(null)
			return
		}
		if (
			isBookingDateTimeInPast(parsed.data.date, parsed.data.startTime, new Date(), limits?.timezone)
		) {
			setFieldErrors({
				...(parsed.data.date < toDateString(new Date())
					? { date: 'Нельзя выбрать прошедшую дату!' }
					: { startTime: 'Нельзя выбрать прошедшее время!' }),
			})
			setErrorMessage(null)
			return
		}

		setFieldErrors({})
		setErrorMessage(null)
		setIsAdding(true)
		try {
			const created = await bookingsApi.createWindow({
				...parsed.data,
				...(isOwner ? { masterId: selectedMasterId } : {}),
			})
			toast.add({
				title: 'Окно записи добавлено',
				description: `${formatDateLong(created.date)}, ${formatTime(created.startTime)}–${formatTime(created.endTime)}`,
				type: 'success',
			})
			const createdDate = parseDateString(created.date)
			if (
				getMonthKey(createdDate) === monthKey &&
				created.masterId === selectedMasterId
			) {
				setDraft(current => ({
					...current,
					selectedDate: created.date,
				}))
				setWindows(current => sortWindows([...current, created]))
			} else {
				setDraft(current => ({
					...current,
					selectedDate: created.date,
					formDate: created.date,
					monthKey: getMonthKey(createdDate),
				}))
			}
		} catch (error) {
			setErrorMessage(getBookingsErrorMessage(error))
		} finally {
			setIsAdding(false)
		}
	}

	async function handleDeleteWindow(window: BookingWindow) {
		setErrorMessage(null)
		try {
			await bookingsApi.deleteWindow(window.id)
			setWindows(current =>
				current.filter(item => item.id !== window.id),
			)
			toast.add({
				title: 'Окно записи удалено',
				description: `${formatDateLong(window.date)}, ${formatTime(window.startTime)}–${formatTime(window.endTime)}`,
				type: 'info',
			})
		} catch (error) {
			const message = getBookingsErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось удалить окно',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	const effectiveMin = selectedMaster?.effectiveMin ?? 0
	const effectiveMax = selectedMaster?.effectiveMax ?? 0
	const minDeficit = Math.max(0, effectiveMin - windows.length)
	const atMax = Boolean(selectedMaster) && windows.length >= effectiveMax
	const progressPercent =
		effectiveMax > 0
			? Math.min(100, Math.round((windows.length / effectiveMax) * 100))
			: 0

	const masterItems = (limits?.masters ?? []).map(master => ({
		value: master.masterId,
		label: master.masterName,
	}))

	return (
		<div className='flex flex-col gap-5'>
			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}

			{isOwner && limits && (
				<WindowLimitsPanel
					limits={limits}
					storageScope={storageScope}
					onUpdated={handleLimitsUpdated}
				/>
			)}

			{loading ? (
				<div className='flex items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			) : !limits || limits.masters.length === 0 ? (
				<Card className='bg-card/90 shadow-card'>
					<CardContent className='flex flex-col items-center gap-3 px-4 py-12 text-center'>
						<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
							<UsersIcon aria-hidden='true' className='size-5' />
						</span>
						<div className='flex flex-col gap-1'>
							<p className='text-sm font-medium'>
								Окон записи пока нет
							</p>
							<p className='text-xs text-muted-foreground'>
								{isOwner
									? 'Чтобы мастера могли отмечать окна, пригласите и подключите мастера в разделе «Мастеры».'
									: 'Окна записи станут доступны после подключения к салону.'}
							</p>
						</div>
					</CardContent>
				</Card>
			) : (
				<Card className='bg-card/90 shadow-card'>
					<CardHeader className='border-b border-border/70'>
						<div className='flex flex-wrap items-start justify-between gap-3'>
							<div className='flex flex-col gap-1.5'>
								<CardTitle className='flex items-center gap-2 font-heading text-base font-semibold'>
									<CalendarClockIcon
										aria-hidden='true'
										className='size-4 text-primary'
									/>
									{isOwner
										? 'Календарь окон записи'
										: 'Мои окна записи'}
								</CardTitle>
								<CardDescription>
									{isOwner
										? 'Выберите мастера и отметьте окна, в которые он может принимать клиентов. Лимиты из блока выше применяются автоматически.'
										: 'Отметьте в календаре дни и время, когда вы готовы принимать клиентов. Минимум и максимум окон в месяц контролирует владелец салона.'}
								</CardDescription>
							</div>
							{isOwner && (
								<div className='flex items-center gap-2'>
									<span className='text-xs text-muted-foreground'>
										Мастер:
									</span>
									<Select
										items={masterItems}
										value={selectedMasterId ?? ''}
										onValueChange={value => {
											if (typeof value === 'string') {
												setWindows([])
												setDraft(current => ({
													...current,
													selectedMasterId: value,
												}))
												setErrorMessage(null)
											}
										}}
									>
										<SelectTrigger
											aria-label='Мастер для окон записи'
											className='h-10 min-w-48 rounded-lg'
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
								</div>
							)}
						</div>
					</CardHeader>
					<CardContent className='grid gap-6 pt-4 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]'>
						<div className='flex flex-col gap-4'>
							{selectedMaster && (
								<div className='flex flex-col gap-3 rounded-xl border border-border bg-surface-warm/60 p-4'>
									<div className='flex flex-wrap items-center justify-between gap-2'>
										<div>
											<p className='text-sm font-medium'>
												{formatMonthTitle(monthDate)}
											</p>
											{isOwner && (
												<p className='text-xs text-muted-foreground'>
													Мастер:{' '}
													{selectedMaster.masterName}
												</p>
											)}
										</div>
										<Badge variant='secondary'>
											{windows.length} из {effectiveMax}
										</Badge>
									</div>
									<div className='h-2 overflow-hidden rounded-full bg-muted'>
										<div
											className='h-full rounded-full bg-primary transition-[width]'
											style={{
												width: `${progressPercent}%`,
											}}
										/>
									</div>
									<p className='text-xs text-muted-foreground'>
										Лимит мастера: от {effectiveMin} до{' '}
										{effectiveMax} окон в месяц
									</p>
									{minDeficit > 0 && (
										<p className='rounded-lg border border-warning/30 bg-warning-soft/60 px-2.5 py-2 text-xs text-warning-foreground'>
											До минимума нужно добавить ещё{' '}
											{minDeficit}{' '}
											{minDeficit === 1
												? 'окно'
												: minDeficit < 5
													? 'окна'
													: 'окон'}
											.
										</p>
									)}
									{atMax && (
										<p className='rounded-lg border border-border bg-card px-2.5 py-2 text-xs text-muted-foreground'>
											На этот месяц достигнут максимум окон.
										</p>
									)}
								</div>
							)}

							<Calendar
								mode='single'
								locale={ru}
								month={monthDate}
								onMonthChange={handleMonthChange}
								selected={selectedDate}
								disabled={{ before: today }}
								onSelect={date => {
									if (date) {
										const nextDate = toDateString(date)
										setDraft(current => ({
											...current,
											selectedDate: nextDate,
											formDate: nextDate,
										}))
										setFieldErrors(current => ({
											...current,
											date: undefined,
										}))
									} else {
										setDraft(current => ({
											...current,
											selectedDate: '',
										}))
									}
								}}
								modifiers={{ hasWindows: datesWithWindows }}
								modifiersClassNames={{
									hasWindows:
										'bg-accent text-accent-foreground font-semibold hover:bg-accent/80',
								}}
								className='rounded-xl border border-border bg-card p-3'
							/>
							<p className='text-xs text-muted-foreground'>
								Дни с добавленными окнами выделены цветом.
							</p>
						</div>

						<div className='flex flex-col gap-5'>
							<form
								onSubmit={handleAddSubmit}
								className='flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface-warm/50 p-4'
							>
								<div className='flex flex-col gap-1'>
									<h3 className='font-heading text-sm font-semibold'>
										Добавить окно
									</h3>
									<p className='text-xs text-muted-foreground'>
										Выберите день в календаре или укажите дату
										вручную и задайте время начала и окончания.
										Шаг записи — {stepMinutes} мин.
									</p>
								</div>
								<div className='grid min-w-0 gap-3 sm:grid-cols-3'>
									<Field
										data-invalid={Boolean(
											fieldErrors.date,
										)}
									>
										<FieldLabel htmlFor='window-date'>
											Дата
										</FieldLabel>
										<Input
											id='window-date'
											name='windowDate'
											type='date'
											min={toDateString(today)}
											className='h-10 rounded-lg px-3 text-sm'
											value={formDate}
											onChange={event => {
												const nextValue =
													event.target.value
												setDraft(current => {
													const nextDraft = {
														...current,
														formDate: nextValue,
													}
													if (
														nextValue.length ===
														10
													) {
														const parsedDate =
															parseDateString(
																nextValue,
															)
														nextDraft.selectedDate =
															nextValue
														if (
															getMonthKey(
																parsedDate,
															) !==
															current.monthKey
														) {
															nextDraft.monthKey =
																getMonthKey(
																	parsedDate,
																)
														}
													}
													return nextDraft
												})
												setFieldErrors(current => ({
													...current,
													date: undefined,
												}))
											}}
											aria-invalid={
												Boolean(fieldErrors.date) ||
												undefined
											}
										/>
										<FieldError>
											{fieldErrors.date}
										</FieldError>
									</Field>
									<Field
										data-invalid={Boolean(
											fieldErrors.startTime,
										)}
									>
										<FieldLabel htmlFor='window-start-time'>
											Начало
										</FieldLabel>
										<Select
											items={startTimeItems}
											value={startTime}
											onValueChange={value => {
												if (typeof value !== 'string') {
													return
												}
												setDraft(current => {
													let nextEnd =
														current.endTime
													if (nextEnd <= value) {
														const nextEndOption =
															timeOptions.find(
																time =>
																	time >
																	value,
															)
														if (nextEndOption) {
															nextEnd =
																nextEndOption
														}
													}
													return {
														...current,
														startTime: value,
														endTime: nextEnd,
													}
												})
												setFieldErrors(current => ({
													...current,
													startTime: undefined,
													endTime: undefined,
												}))
											}}
										>
											<SelectTrigger
												id='window-start-time'
												aria-invalid={
													Boolean(
														fieldErrors.startTime,
													) || undefined
												}
												className='h-10 w-full min-w-0 rounded-lg px-3 text-sm'
											>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectGroup>
													{startTimeItems.map(item => (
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
											{fieldErrors.startTime}
										</FieldError>
									</Field>
									<Field
										data-invalid={Boolean(
											fieldErrors.endTime,
										)}
									>
										<FieldLabel htmlFor='window-end-time'>
											Окончание
										</FieldLabel>
										<Select
											items={endTimeItems}
											value={endTime}
											onValueChange={value => {
												if (typeof value !== 'string') {
													return
												}
												setDraft(current => ({
													...current,
													endTime: value,
												}))
												setFieldErrors(current => ({
													...current,
													endTime: undefined,
												}))
											}}
										>
											<SelectTrigger
												id='window-end-time'
												aria-invalid={
													Boolean(
														fieldErrors.endTime,
													) || undefined
												}
												className='h-10 w-full min-w-0 rounded-lg px-3 text-sm'
											>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectGroup>
													{endTimeItems.map(item => (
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
											{fieldErrors.endTime}
										</FieldError>
									</Field>
								</div>
								<div className='flex flex-wrap items-center justify-between gap-2'>
									<p className='text-xs text-muted-foreground'>
										{atMax
											? 'Достигнут максимум окон на этот месяц.'
											: `Можно добавить ещё ${Math.max(0, effectiveMax - windows.length)} окон в этом месяце.`}
									</p>
									<Button
										type='submit'
										disabled={
											isAdding ||
											windowsLoading ||
											!selectedMasterId ||
											atMax
										}
										className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
									>
										{isAdding ? (
											<Spinner className='size-4' />
										) : (
											<PlusIcon
												aria-hidden='true'
												className='size-4'
											/>
										)}
										{isAdding
											? 'Добавляем...'
											: 'Добавить окно'}
									</Button>
								</div>
							</form>

							<div className='flex flex-col gap-2.5'>
								<div className='flex items-center justify-between gap-2'>
									<h3 className='flex items-center gap-2 font-heading text-sm font-semibold'>
										<Clock3Icon
											aria-hidden='true'
											className='size-4 text-primary'
										/>
										Окна на {formatMonthTitle(monthDate)}
									</h3>
									<Badge variant='secondary'>
										{windows.length}
									</Badge>
								</div>
								{windowsLoading ? (
									<div className='flex items-center justify-center py-8'>
										<Spinner className='size-4 text-muted-foreground' />
									</div>
								) : windows.length === 0 ? (
									<p className='rounded-xl border border-dashed border-border px-3 py-5 text-xs text-muted-foreground'>
										На этот месяц окна ещё не добавлены.
									</p>
								) : (
									<div className='flex flex-col gap-2'>
										{windows.map(window => (
											<div
												key={window.id}
												className='flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-warm/60 px-3 py-2.5'
											>
												<div className='flex min-w-0 items-center gap-2.5'>
													<span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
														<Clock3Icon
															aria-hidden='true'
															className='size-3.5'
														/>
													</span>
													<div className='min-w-0'>
														<p className='text-sm font-medium'>
															{formatDateLong(
																window.date,
															)}
														</p>
														<p className='text-xs text-muted-foreground'>
															{formatTime(
																window.startTime,
															)}{' '}
															–{' '}
															{formatTime(
																window.endTime,
															)}
														</p>
													</div>
												</div>
												<Button
													type='button'
													size='sm'
													variant='outline'
													onClick={() =>
														setDeleteTarget(window)
													}
													className='rounded-lg text-destructive hover:text-destructive'
												>
													<Trash2Icon
														aria-hidden='true'
														className='size-3.5'
													/>
													Удалить
												</Button>
											</div>
										))}
									</div>
								)}
							</div>
						</div>
					</CardContent>
				</Card>
			)}

			{deleteTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setDeleteTarget(null)
						}
					}}
					title='Удалить окно записи?'
					description={`Окно ${formatDateLong(deleteTarget.date)} с ${formatTime(deleteTarget.startTime)} по ${formatTime(deleteTarget.endTime)} будет удалено.`}
					confirmLabel='Удалить окно'
					pendingLabel='Удаляем...'
					onConfirm={() => handleDeleteWindow(deleteTarget)}
				/>
			)}
		</div>
	)
}
