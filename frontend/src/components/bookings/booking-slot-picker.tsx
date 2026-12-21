'use client'

import {
	CalendarClockIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	Clock3Icon,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import {
	BOOKING_SLOT_PERIODS,
	formatDateLong,
	formatMonthTitle,
	formatTime,
	getBookingSlotPeriod,
	getSalonDateTime,
	getBookingSlotsForDate,
	toDateString,
	type BookingSlotBooking,
	type BookingWindow,
} from '@/lib/bookings'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] as const

export function BookingSlotPicker({
	masterId,
	masterName,
	windows,
	bookings,
	stepMinutes,
	durationMinutes,
	timezone,
	currentBooking,
	loading,
	errorMessage,
	monthDate,
	selectedDate,
	selectedTime,
	dateError,
	timeError,
	disabled = false,
	onMonthChange,
	onSelectDate,
	onSelectTime,
}: {
	masterId: string
	masterName: string | null
	windows: BookingWindow[]
	bookings: BookingSlotBooking[]
	stepMinutes: number
	durationMinutes?: number
	timezone: string
	currentBooking: BookingSlotBooking | null
	loading: boolean
	errorMessage: string | null
	monthDate: Date
	selectedDate: string
	selectedTime: string
	dateError?: string
	timeError?: string
	disabled?: boolean
	onMonthChange: (date: Date) => void
	onSelectDate: (date: string) => void
	onSelectTime: (time: string) => void
}) {
	const year = monthDate.getFullYear()
	const month = monthDate.getMonth()
	const daysInMonth = new Date(year, month + 1, 0).getDate()
	const now = new Date()
	const todayKey = getSalonDateTime(now, timezone).date

	const days = Array.from(
		{ length: daysInMonth },
		(_, index) => new Date(year, month, index + 1),
	)

	const selectedDaySlots = selectedDate
		? getBookingSlotsForDate({
				windows,
				bookings,
				masterId,
				date: selectedDate,
				stepMinutes,
				durationMinutes,
				timezone,
				now,
				currentBooking,
			})
		: []
	const groupedSlots = BOOKING_SLOT_PERIODS.map(period => ({
		...period,
		slots: selectedDaySlots.filter(
			slot => !slot.occupied && getBookingSlotPeriod(slot.time) === period.id,
		),
	})).filter(group => group.slots.length > 0)

	if (!masterId) {
		return (
			<div className='flex min-h-56 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-surface-warm/40 px-5 py-8 text-center sm:min-h-72'>
				<span className='flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
					<CalendarClockIcon aria-hidden='true' className='size-5' />
				</span>
				<p className='text-sm font-medium'>Выберите мастера</p>
				<p className='max-w-xs text-xs leading-relaxed text-muted-foreground'>
					После выбора мастера здесь появятся даты и свободное время
					из его окон записи.
				</p>
			</div>
		)
	}

	if (loading) {
		return (
			<div className='flex min-h-56 items-center justify-center rounded-xl border border-border bg-surface-warm/40 sm:min-h-72'>
				<Spinner className='size-5 text-muted-foreground' />
			</div>
		)
	}

	if (errorMessage) {
		return (
			<div className='flex min-h-56 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-8 text-center sm:min-h-72'>
				<p role='alert' className='text-sm text-destructive'>
					{errorMessage}
				</p>
			</div>
		)
	}

	return (
		<div className='flex min-w-0 max-w-full flex-col gap-4 overflow-hidden rounded-xl border border-border bg-surface-warm/50 p-3 sm:p-4'>
			<div className='flex min-w-0 flex-col gap-1.5'>
				<h3 className='flex items-center gap-2 font-heading text-sm font-semibold'>
					<CalendarClockIcon
						aria-hidden='true'
						className='size-4 shrink-0 text-primary'
					/>
					Выберите дату и время
				</h3>
				<p className='text-xs leading-relaxed text-muted-foreground'>
					Доступны только даты и время из окон мастера
					{masterName ? (
						<>
							{' '}
							<span className='font-medium text-foreground'>
								{masterName}
							</span>
						</>
					) : null}
					. Шаг записи — {stepMinutes} мин. Время салона: {timezone}.
				</p>
			</div>

			<div className='flex min-w-0 flex-col gap-2.5'>
				<div className='flex min-w-0 items-center justify-between gap-2'>
					<Button
						type='button'
						variant='outline'
						size='icon-sm'
						disabled={disabled}
						onClick={() =>
							onMonthChange(new Date(year, month - 1, 1))
						}
						aria-label='Предыдущий месяц'
						className='shrink-0 rounded-lg'
					>
						<ChevronLeftIcon aria-hidden='true' className='size-4' />
					</Button>
					<span className='min-w-0 truncate text-center font-heading text-sm font-semibold'>
						{formatMonthTitle(new Date(year, month, 1))}
					</span>
					<Button
						type='button'
						variant='outline'
						size='icon-sm'
						disabled={disabled}
						onClick={() =>
							onMonthChange(new Date(year, month + 1, 1))
						}
						aria-label='Следующий месяц'
						className='shrink-0 rounded-lg'
					>
						<ChevronRightIcon
							aria-hidden='true'
							className='size-4'
						/>
					</Button>
				</div>

				<div className='grid min-w-0 grid-cols-7 gap-1 sm:gap-1.5'>
					{days.map(day => {
						const dayKey = toDateString(day)
						const slots = getBookingSlotsForDate({
							windows,
							bookings,
							masterId,
							date: dayKey,
							stepMinutes,
							durationMinutes,
							timezone,
							now,
							currentBooking,
						})
						const hasAvailableSlot = slots.some(
							slot => !slot.occupied,
						)
						const isSelected = selectedDate === dayKey
						const isToday = dayKey === todayKey
						return (
							<button
								key={dayKey}
								type='button'
								disabled={disabled || !hasAvailableSlot}
								onClick={() => onSelectDate(dayKey)}
								aria-pressed={isSelected}
								aria-label={formatDateLong(dayKey)}
								className={cn(
									'flex min-w-0 w-full flex-col items-center gap-0.5 rounded-lg border px-0.5 py-1.5 text-center transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:rounded-xl sm:px-1 sm:py-2',
									isSelected
										? 'border-primary bg-primary text-primary-foreground shadow-brand'
										: hasAvailableSlot
											? 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/50'
											: 'cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground/55',
								)}
							>
								<span
									className={cn(
										'text-[0.625rem] font-medium sm:text-[0.6875rem]',
										isSelected
											? 'text-primary-foreground/80'
											: 'text-muted-foreground',
									)}
								>
									{WEEKDAYS[day.getDay()]}
								</span>
								<span className='text-sm leading-none font-semibold sm:text-base'>
									{day.getDate()}
								</span>
								<span
									className={cn(
										'mt-0.5 size-1 rounded-full',
										isToday
											? isSelected
												? 'bg-primary-foreground'
												: 'bg-primary'
											: 'bg-transparent',
									)}
								/>
							</button>
						)
					})}
				</div>
				{dateError && (
					<p className='text-xs text-destructive'>{dateError}</p>
				)}
			</div>

			<div className='flex min-w-0 flex-col gap-3 border-t border-border/70 pt-4'>
				{!selectedDate ? (
					<p className='text-sm text-muted-foreground'>
						Выберите дату в календарной сетке выше.
					</p>
				) : groupedSlots.length === 0 ? (
					<p className='rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
						На выбранную дату нет свободного времени для этой услуги.
					</p>
				) : (
					groupedSlots.map(group => (
						<div key={group.id} className='flex min-w-0 flex-col gap-2'>
							<h4 className='text-sm font-semibold text-foreground'>
								{group.label}
							</h4>
							<div className='grid min-w-0 grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-4'>
								{group.slots.map(slot => {
									const isSelected =
										selectedTime === slot.time
									return (
										<button
											key={slot.time}
											type='button'
											disabled={disabled || slot.occupied}
											onClick={() =>
												onSelectTime(slot.time)
											}
											aria-pressed={isSelected}
											title={
												slot.occupied
													? 'Время уже занято'
													: undefined
											}
											className={cn(
												'h-10 min-w-0 rounded-lg border px-1 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
												isSelected
													? 'border-primary bg-primary text-primary-foreground shadow-brand'
													: slot.occupied
														? 'cursor-not-allowed border-border/50 bg-muted/40 text-muted-foreground/50 line-through'
														: 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/50',
											)}
										>
											{formatTime(slot.time)}
										</button>
									)
								})}
							</div>
						</div>
					))
				)}
				{timeError && (
					<p className='text-xs text-destructive'>{timeError}</p>
				)}
			</div>

			{selectedDate && selectedTime && (
				<div className='flex min-w-0 items-start gap-2 rounded-lg bg-accent/60 px-3 py-2 text-xs text-accent-foreground'>
					<Clock3Icon
						aria-hidden='true'
						className='mt-0.5 size-3.5 shrink-0'
					/>
					<span className='min-w-0 break-words'>
						Выбрано: {formatDateLong(selectedDate)},{' '}
						{formatTime(selectedTime)}
					</span>
				</div>
			)}
		</div>
	)
}
