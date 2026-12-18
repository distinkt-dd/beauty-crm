const numberFormatter = new Intl.NumberFormat('ru-RU')

const MONTHS_SHORT = [
	'янв',
	'фев',
	'мар',
	'апр',
	'май',
	'июн',
	'июл',
	'авг',
	'сен',
	'окт',
	'ноя',
	'дек',
] as const

const MONTHS_FULL = [
	'январь',
	'февраль',
	'март',
	'апрель',
	'май',
	'июнь',
	'июль',
	'август',
	'сентябрь',
	'октябрь',
	'ноябрь',
	'декабрь',
] as const

const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const

export function formatNumber(value: number): string {
	return numberFormatter.format(value)
}

export function formatPrice(value: number): string {
	return `${numberFormatter.format(value)} ₽`
}

export function formatCompactPrice(value: number): string {
	const absolute = Math.abs(value)
	if (absolute >= 1_000_000) {
		const millions = value / 1_000_000
		return `${millions.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн`
	}
	if (absolute >= 1_000) {
		const thousands = value / 1_000
		return `${thousands.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} тыс.`
	}
	return numberFormatter.format(value)
}

export function formatPercent(value: number): string {
	return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`
}

export function formatDuration(minutes: number): string {
	const hours = Math.floor(minutes / 60)
	const rest = minutes % 60
	if (hours === 0) {
		return `${rest} мин`
	}
	if (rest === 0) {
		return `${hours} ч`
	}
	return `${hours} ч ${rest} мин`
}

export function formatHour(hour: number): string {
	return `${String(hour).padStart(2, '0')}:00`
}

export function formatHourTick(hour: number): string {
	return String(hour).padStart(2, '0')
}

export function formatDayTick(key: string): string {
	const [, month, day] = key.split('-').map(Number)
	return `${day}.${String(month).padStart(2, '0')}`
}

export function formatMonthTick(key: string): string {
	const [year, month] = key.split('-').map(Number)
	return `${MONTHS_SHORT[month - 1]} ${String(year).slice(2)}`
}

export function formatSeriesTick(
	key: string,
	granularity: 'day' | 'month',
): string {
	return granularity === 'day' ? formatDayTick(key) : formatMonthTick(key)
}

export function formatSeriesTooltipLabel(
	key: string,
	granularity: 'day' | 'month',
): string {
	if (granularity === 'month') {
		const [year, month] = key.split('-').map(Number)
		const monthName = MONTHS_FULL[month - 1] ?? key
		return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`
	}
	const [year, month, day] = key.split('-').map(Number)
	const monthName = MONTHS_SHORT[month - 1] ?? ''
	return `${day} ${monthName} ${year}`
}

export function formatShortDate(value: string): string {
	const [year, month, day] = value.split('-').map(Number)
	return `${day} ${MONTHS_SHORT[month - 1] ?? ''} ${year}`
}

export function formatWeekdayShort(weekday: number): string {
	return WEEKDAYS_SHORT[weekday] ?? String(weekday)
}

export function formatPhone(value: string): string {
	const digits = value.replace(/\D/g, '')
	if (digits.length === 11) {
		return `+${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`
	}
	return value
}

export function truncateLabel(value: string, maxLength: number): string {
	if (value.length <= maxLength) {
		return value
	}
	return `${value.slice(0, Math.max(1, maxLength - 1))}…`
}

function getVisitWord(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) {
		return 'визит'
	}
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return 'визита'
	}
	return 'визитов'
}

export function formatVisitCount(count: number): string {
	return `${count} ${getVisitWord(count)}`
}

export function formatCompletedVisits(count: number): string {
	const isSingular = count % 10 === 1 && count % 100 !== 11
	return `${formatNumber(count)} ${isSingular ? 'завершённый' : 'завершённых'} ${getVisitWord(count)}`
}
