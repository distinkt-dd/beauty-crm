export { DEFAULT_SALON_TIMEZONE, getSalonDateTime } from './salon-time'

export {
	BOOKING_SLOT_PERIODS,
	getAvailableTimesForDate,
	getBookingSlotPeriod,
	getBookingSlotsForDate,
	getBookingTimeOptions,
	getFirstAvailableDate,
	isBookingDateTimeInPast,
	isBookingOccupyingSlot,
	isBookingTimeAlignedToStep,
	minutesToTime,
	normalizeBookingStepMinutes,
	timeToMinutes,
} from './availability'
export type {
	BookingSlot,
	BookingSlotBooking,
	BookingSlotPeriodId,
} from './availability'
export { bookingsApi, createBookingsApi, getBookingsErrorMessage } from './client'
export {
	BOOKING_STATUS_ITEMS,
	BOOKING_STATUS_META,
	formatBookingDate,
	formatBookingPrice,
	formatDateLong,
	formatMonthTitle,
	formatTime,
	getMonthKey,
	getMonthStart,
	parseDateString,
	toDateString,
} from './format'
export {
	BOOKING_CLIENT_EMAIL_MAX_LENGTH,
	BOOKING_CLIENT_NAME_MAX_LENGTH,
	BOOKING_STEP_MINUTES_MAX,
	BOOKING_STEP_MINUTES_MIN,
	BOOKING_WINDOW_LIMIT_MAX,
	BOOKING_WISHES_MAX_LENGTH,
	DEFAULT_BOOKING_STEP_MINUTES,
	bookingFormSchema,
	bookingStatusSchema,
	bookingWindowFormSchema,
} from './schemas'
export type {
	Booking,
	BookingField,
	BookingFieldErrors,
	BookingFormPayload,
	BookingStatus,
	BookingWindow,
	BookingWindowField,
	BookingWindowFieldErrors,
	BookingWindowFormPayload,
	BookingWindowLimits,
	CreateBookingPayload,
	CreateBookingWindowPayload,
	MasterBookingWindowLimits,
	UpdateBookingPayload,
	UpdateGlobalWindowLimitsPayload,
	UpdateMasterWindowLimitsPayload,
} from './types'
