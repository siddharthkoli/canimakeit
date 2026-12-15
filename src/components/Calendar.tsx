import { memo } from 'react'
import type { Cycle } from '../lib/cycle'
import { WEEK_STARTS_ON } from '../config/display'
import { columnIndex, dayOfMonth, formatRange, isWeekend, monthShort, weekHeaders, weekdayIndex } from '../lib/dates'
import { statusLabel, statusShort } from '../lib/display'
import type { LeaveType } from '../config/leaveTypes'
import { canApplyBrush, type Brush, type DayStatus } from '../lib/plan'
import { CARD, swatchFor } from './styles'

export interface CalendarDay {
  date: string
  status: DayStatus | null
  holidayName?: string
}

interface Props {
  cycle: Cycle
  days: CalendarDay[]
  today: string
  readOnly: boolean
  isCurrentCycle: boolean
  brush: Brush
  leaveTypes: LeaveType[]
  onTap: (date: string) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

const navBtn =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-medium ring-1 ring-neutral-200 transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-40 dark:ring-neutral-700 dark:hover:bg-neutral-800 dark:active:bg-neutral-700'

export function Calendar({
  cycle,
  days,
  today,
  readOnly,
  isCurrentCycle,
  brush,
  leaveTypes,
  onTap,
  onPrev,
  onNext,
  onToday,
}: Props) {
  return (
    <section className={`${CARD} p-3 sm:p-4`} aria-label="Cycle calendar">
      <div className="mb-3 flex items-center gap-2">
        <button type="button" className={navBtn} onClick={onPrev} aria-label="Previous cycle">
          <span aria-hidden>‹</span>
        </button>
        <h2 className="min-w-0 flex-1 text-center text-sm leading-tight font-semibold sm:text-base">
          <span className="block sm:inline">Cycle {cycle.number}</span>
          <span className="hidden sm:inline"> · </span>
          <span className="block font-normal text-neutral-600 sm:inline sm:font-semibold sm:text-inherit dark:text-neutral-400 sm:dark:text-inherit">
            {formatRange(cycle.start, cycle.end)}
          </span>
        </h2>
        <button type="button" className={navBtn} onClick={onToday} disabled={isCurrentCycle}>
          Today
        </button>
        <button type="button" className={navBtn} onClick={onNext} aria-label="Next cycle">
          <span aria-hidden>›</span>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {weekHeaders(WEEK_STARTS_ON).map(({ label: d, weekend }) => (
          <div
            key={d}
            className={`pb-1 text-center text-[11px] font-medium tracking-wide uppercase sm:text-xs ${
              weekend ? 'text-neutral-400 dark:text-neutral-600' : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {d}
          </div>
        ))}
        {/* Empty slots before the cycle's first day so it lands in the right column. */}
        {Array.from({ length: days.length ? columnIndex(days[0].date, WEEK_STARTS_ON) : 0 }, (_, i) => (
          <div key={`pad-${i}`} aria-hidden />
        ))}
        {days.map((day, i) => (
          <DayCell
            key={day.date}
            day={day}
            isToday={day.date === today}
            showMonth={i === 0 || dayOfMonth(day.date) === 1}
            tappable={!readOnly && !day.holidayName && canApplyBrush(day.date, brush)}
            leaveTypes={leaveTypes}
            onTap={onTap}
          />
        ))}
      </div>
    </section>
  )
}

interface CellProps {
  day: CalendarDay
  isToday: boolean
  showMonth: boolean
  /** The active brush can change this day (false for Sundays, for Saturdays unless Office, and when read-only). */
  tappable: boolean
  leaveTypes: LeaveType[]
  onTap: (date: string) => void
}

/** Diagonal "///" stripes marking Sundays as closed. */
const SUNDAY_HATCH = {
  backgroundImage: 'repeating-linear-gradient(135deg, rgb(0 0 0 / 0.07) 0 1.5px, transparent 1.5px 7px)',
} as const

const DayCell = memo(function DayCell({ day, isToday, showMonth, tappable, leaveTypes, onTap }: CellProps) {
  const { date, status, holidayName } = day
  const num = (
    <span className={`text-sm leading-none font-semibold tabular-nums sm:text-base ${isToday ? 'rounded-full bg-neutral-900 px-1.5 py-0.5 text-white dark:bg-white dark:text-neutral-900' : ''}`}>
      {showMonth && <span className="mr-0.5 text-[10px] font-medium uppercase sm:text-xs">{monthShort(date)}</span>}
      {dayOfMonth(date)}
    </span>
  )
  const base =
    'relative flex min-h-12 flex-col items-center justify-between rounded-lg p-1 text-center sm:min-h-14 md:min-h-16 md:items-start md:p-2 md:text-left lg:min-h-[4.5rem]'
  const todayRing = isToday ? 'ring-2 ring-neutral-900 dark:ring-white' : ''

  const weekend = isWeekend(date)
  // Sundays, and Saturdays that are unmarked and can't be marked right now, are plain grey cells.
  if (weekend && !status && !tappable) {
    const sunday = weekdayIndex(date) === 6
    return (
      <div
        aria-label={`${date}, weekend`}
        className={`${base} bg-neutral-100 text-neutral-400 dark:bg-neutral-900/40 dark:text-neutral-600 ${todayRing}`}
        style={sunday ? SUNDAY_HATCH : undefined}
      >
        {num}
      </div>
    )
  }

  const swatch = swatchFor(status)
  const full = statusLabel(status, holidayName, leaveTypes)
  const short = statusShort(status, leaveTypes)
  return (
    <button
      type="button"
      onClick={() => tappable && onTap(date)}
      aria-disabled={!tappable}
      aria-label={`${date}${full ? `, ${full}` : ', unmarked'}`}
      title={holidayName ? `${holidayName} · Office closed` : full || undefined}
      className={`${base} touch-manipulation ring-1 transition-colors ${
        swatch
          ? swatch.cell
          : weekend
            ? 'bg-neutral-100 text-neutral-500 ring-neutral-200 dark:bg-neutral-900/40 dark:text-neutral-500 dark:ring-neutral-800'
            : 'bg-white ring-neutral-200 dark:bg-neutral-900 dark:ring-neutral-700'
      } ${!tappable ? 'cursor-default' : 'cursor-pointer md:hover:brightness-95 md:hover:ring-2 md:dark:hover:brightness-125 active:scale-[0.97]'} ${
        isToday ? 'ring-2 ring-neutral-900 dark:ring-white' : ''
      }`}
    >
      {num}
      {status && (
        <>
          <span className="text-[10px] leading-none font-bold tracking-wide md:hidden">{short}</span>
          <span className="hidden w-full text-xs leading-tight font-medium md:line-clamp-2">{full}</span>
        </>
      )}
    </button>
  )
})
