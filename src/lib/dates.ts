// Timezone-safe date helpers. Dates are ISO strings "YYYY-MM-DD"; arithmetic uses integer
// day numbers (days since 1970-01-01, UTC) so local timezones never shift a date.

const MS_PER_DAY = 86_400_000
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isISODate(s: unknown): s is string {
  if (typeof s !== 'string') return false
  const m = ISO_RE.exec(s)
  if (!m) return false
  return fromDayNum(toDayNum(s)) === s
}

export function toDayNum(iso: string): number {
  const m = ISO_RE.exec(iso)
  if (!m) throw new Error(`Invalid date: ${iso}`)
  return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / MS_PER_DAY)
}

export function fromDayNum(n: number): string {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  return fromDayNum(toDayNum(iso) + days)
}

/** 0 = Monday … 6 = Sunday. (1970-01-01 was a Thursday.) */
export function weekdayIndex(iso: string): number {
  return (((toDayNum(iso) + 3) % 7) + 7) % 7
}

export function isWeekend(iso: string): boolean {
  return weekdayIndex(iso) >= 5
}

export function yearOf(iso: string): number {
  return +iso.slice(0, 4)
}

export function dayOfMonth(iso: string): number {
  return +iso.slice(8, 10)
}

/** Today's date in the user's local timezone, as ISO. Never uses toISOString() on `now`. */
export function localTodayISO(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Mar 1" */
export function formatShort(iso: string): string {
  return `${MONTHS[+iso.slice(5, 7) - 1]} ${dayOfMonth(iso)}`
}

/** "Mar 1 – Mar 28, 2027" or "Dec 6, 2027 – Jan 2, 2028" */
export function formatRange(start: string, end: string): string {
  if (yearOf(start) === yearOf(end)) return `${formatShort(start)} – ${formatShort(end)}, ${yearOf(end)}`
  return `${formatShort(start)}, ${yearOf(start)} – ${formatShort(end)}, ${yearOf(end)}`
}

export function monthShort(iso: string): string {
  return MONTHS[+iso.slice(5, 7) - 1]
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Column index (0–6) of a date in a grid whose first column is `weekStart`. */
export function columnIndex(iso: string, weekStart: 'sunday' | 'monday'): number {
  return weekStart === 'sunday' ? (weekdayIndex(iso) + 1) % 7 : weekdayIndex(iso)
}

/** Column headers, e.g. ["Sun", "Mon", …] for a Sunday start. */
export function weekHeaders(weekStart: 'sunday' | 'monday'): { label: string; weekend: boolean }[] {
  const order = weekStart === 'sunday' ? [6, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]
  return order.map((i) => ({ label: DAY_NAMES[i], weekend: i >= 5 }))
}
