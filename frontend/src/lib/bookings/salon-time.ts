export const DEFAULT_SALON_TIMEZONE = 'Asia/Yekaterinburg'

const formatters = new Map<string, Intl.DateTimeFormat>()
const offsets = new Map<string, number[]>()
const dayMs = 86_400_000

export function getSalonDateTime(now: Date, timezone = DEFAULT_SALON_TIMEZONE) {
	let formatter = formatters.get(timezone)
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('sv-SE', {
			timeZone: timezone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		})
		formatters.set(timezone, formatter)
	}
	const parts = formatter.formatToParts(now)
	const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
	return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

// A repeated wall time denotes its first occurrence, as on the API.
// For the calendar, cache the set of UTC offsets covering each local day.
export function salonWallTime(
	date: string,
	time: string,
	timezone = DEFAULT_SALON_TIMEZONE,
): number | undefined {
	const nominal = Date.parse(`${date}T${time}:00Z`)
	if (!Number.isFinite(nominal)) return undefined
	const key = `${timezone}:${date}`
	let dayOffsets = offsets.get(key)
	if (!dayOffsets) {
		const midday = Date.parse(`${date}T12:00:00Z`)
		dayOffsets = [midday - dayMs, midday, midday + dayMs].map(reference => {
			const p = getSalonDateTime(new Date(reference), timezone)
			return Date.parse(`${p.date}T${p.time}:00Z`) - reference
		})
		dayOffsets = [...new Set(dayOffsets)]
		if (offsets.size > 256) offsets.clear()
		offsets.set(key, dayOffsets)
	}
	return dayOffsets.map(offset => nominal - offset).sort((a, b) => a - b).find(instant => {
		const p = getSalonDateTime(new Date(instant), timezone)
		return p.date === date && p.time === time
	})
}
