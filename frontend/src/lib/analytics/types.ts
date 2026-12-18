import type { BookingStatus } from '@/lib/bookings'

export const ANALYTICS_PERIODS = [
	'7d',
	'30d',
	'90d',
	'365d',
	'all',
] as const

export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number]

export const ANALYTICS_PERIOD_OPTIONS: ReadonlyArray<{
	value: AnalyticsPeriod
	label: string
	periodLabel: string
}> = [
	{ value: '7d', label: '7 дней', periodLabel: 'За 7 дней' },
	{ value: '30d', label: '30 дней', periodLabel: 'За 30 дней' },
	{ value: '90d', label: '90 дней', periodLabel: 'За 90 дней' },
	{ value: '365d', label: 'Год', periodLabel: 'За год' },
	{ value: 'all', label: 'Всё время', periodLabel: 'За всё время' },
]

export type AnalyticsGranularity = 'day' | 'month'

export type AnalyticsPeriodInfo = {
	key: AnalyticsPeriod
	from: string
	to: string
	granularity: AnalyticsGranularity
}

export type AnalyticsSalon = {
	id: string
	name: string
	mastersCount: number
	servicesCount: number
	bookingStepMinutes: number
}

export type AnalyticsMasterOption = {
	id: string
	name: string
}

export type AnalyticsSummary = {
	totalBookings: number
	ongoingBookings: number
	completedBookings: number
	pricedCompletedBookings: number
	cancelledBookings: number
	noShowBookings: number
	revenue: number
	averageCheck: number
	completionRate: number
	cancellationRate: number
	noShowRate: number
}

export type AnalyticsFunnelStep = {
	id: 'created' | 'confirmed' | 'completed'
	count: number
	conversionFromPrevious: number
	conversionFromStart: number
}

export type AnalyticsStatusItem = {
	status: BookingStatus
	count: number
	share: number
}

export type AnalyticsSeriesPoint = {
	key: string
	bookings: number
	ongoing: number
	completed: number
	cancelled: number
	noShow: number
	revenue: number
}

export type AnalyticsMasterItem = {
	key: string
	masterId: string | null
	masterName: string
	bookings: number
	ongoing: number
	completed: number
	cancelled: number
	noShow: number
	revenue: number
	averageCheck: number
	uniqueClients: number
	repeatClients: number
	share: number
	windowsCount: number
	availableSlots: number
	utilizationRate: number
}

export type AnalyticsServiceItem = {
	serviceName: string
	bookings: number
	ongoing: number
	completed: number
	cancelled: number
	noShow: number
	revenue: number
	averageCheck: number
	share: number
}

export type AnalyticsClientStats = {
	totalClients: number
	newClients: number
	returningClients: number
	repeatClients: number
	oneTimeClients: number
	repeatRate: number
	averageVisitsPerClient: number
	averageRevenuePerClient: number
}

export type AnalyticsTopClient = {
	clientName: string
	clientPhone: string
	visitsCount: number
	completedCount: number
	totalSpent: number
	lastVisitDate: string
	lastServiceName: string
}

export type AnalyticsWeekdayPoint = {
	weekday: number
	bookings: number
	completed: number
	revenue: number
}

export type AnalyticsHourPoint = {
	hour: number
	bookings: number
	completed: number
	revenue: number
}

export type AnalyticsLoad = {
	windowsCount: number
	windowMinutes: number
	availableSlots: number
	bookedSlots: number
	utilizationRate: number
}

export type Analytics = {
	role: 'OWNER' | 'MASTER'
	period: AnalyticsPeriodInfo
	selectedMasterId: string | null
	selectedMasterName: string | null
	masters: AnalyticsMasterOption[]
	salon: AnalyticsSalon
	summary: AnalyticsSummary
	funnel: AnalyticsFunnelStep[]
	statuses: AnalyticsStatusItem[]
	series: AnalyticsSeriesPoint[]
	byMaster: AnalyticsMasterItem[]
	byService: AnalyticsServiceItem[]
	clients: AnalyticsClientStats
	topClients: AnalyticsTopClient[]
	weekdays: AnalyticsWeekdayPoint[]
	hours: AnalyticsHourPoint[]
	load: AnalyticsLoad
}
