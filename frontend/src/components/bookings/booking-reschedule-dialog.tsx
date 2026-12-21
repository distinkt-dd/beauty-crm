'use client'

import { CalendarClockIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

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
import { toast } from '@/components/ui/toast'
import {
	bookingsApi,
	DEFAULT_SALON_TIMEZONE,
	formatBookingDate,
	formatTime,
	getBookingsErrorMessage,
	getMonthKey,
	getMonthStart,
	parseDateString,
	type Booking,
	type BookingWindow,
} from '@/lib/bookings'
import {
	parsePersistedRecord,
	usePersistentState,
} from '@/lib/storage/local-storage-store'

type BookingRescheduleDraft = {
	date: string
	startTime: string
	monthKey: string
}

export function BookingRescheduleDialog({
	booking,
	bookings,
	storageKey,
	onClose,
	onSaved,
}: {
	booking: Booking
	bookings: Booking[]
	storageKey: string
	onClose: () => void
	onSaved: (booking: Booking) => void
}) {
	const createDraft = (): BookingRescheduleDraft => ({
		date: booking.date,
		startTime: booking.startTime,
		monthKey: getMonthKey(parseDateString(booking.date)),
	})
	const [draft, setDraft, clearDraft] = usePersistentState<BookingRescheduleDraft>(
		storageKey,
		createDraft,
		{
			parse: value =>
				parsePersistedRecord(value, createDraft()),
		},
	)
	const { date, startTime } = draft
	const monthDate = getMonthStart(parseDateString(`${draft.monthKey}-01`))
	const [windows, setWindows] = useState<BookingWindow[]>([])
	const [stepMinutes, setStepMinutes] = useState(30)
	const [timezone, setTimezone] = useState(DEFAULT_SALON_TIMEZONE)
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
				const [loadedWindows, limits] = await Promise.all([
					bookingsApi.getWindows({
						masterId: booking.masterId ?? undefined,
					}),
					bookingsApi.getWindowLimits(),
				])
				if (cancelled) {
					return
				}
				setWindows(loadedWindows)
				setStepMinutes(limits.bookingStepMinutes)
				setTimezone(limits.timezone)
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
	}, [booking.masterId])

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
			const updated = await bookingsApi.updateBooking(booking.id, {
				date,
				startTime,
			})
			toast.add({
				title: 'Запись перенесена',
				description: `${updated.clientName} · ${formatBookingDate(updated.date)} в ${formatTime(updated.startTime)}`,
				type: 'success',
			})
			clearDraft()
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
					clearDraft()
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
						{booking.clientName} · {booking.serviceName} ·{' '}
						{formatBookingDate(booking.date)} в{' '}
						{formatTime(booking.startTime)}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					className='flex flex-col gap-4'
				>
					{booking.masterId ? (
						<BookingSlotPicker
							masterId={booking.masterId}
							masterName={booking.masterName}
							windows={windows}
							bookings={bookings}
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
								setDraft(current => ({
									...current,
									monthKey: getMonthKey(nextMonth),
								}))
							}
							onSelectDate={nextDate => {
								setDraft(current => ({
									...current,
									date: nextDate,
									...(nextDate !== current.date
										? { startTime: '' }
										: {}),
								}))
								setDateError(undefined)
								setTimeError(undefined)
							}}
							onSelectTime={nextTime => {
								setDraft(current => ({
									...current,
									startTime: nextTime,
								}))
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

					{submitError ? (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{submitError}
						</p>
					) : null}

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
