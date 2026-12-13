import { memo } from 'react'
import type { Cycle } from '../lib/cycle'
import { dayOfMonth, formatRange, isWeekend, monthShort } from '../lib/dates'
import { statusLabel, statusShort } from '../lib/display'
import type { DayStatus } from '../lib/plan'
import { CARD, swatchFor } from './styles'

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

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
  onTap: (date: string) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

const navBtn =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-medium ring-1 ring-neutral-200 transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-40 dark:ring-neutral-700 dark:hover:bg-neutral-800 dark:active:bg-neutral-700'

export function Calendar({ cycle, days, today, readOnly, isCurrentCycle, onTap, onPrev, onNext, onToday }: Props) {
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
        {WEEKDAY_HEADERS.map((d, i) => (
          <div
            key={d}
            className={`pb-1 text-center text-[11px] font-medium tracking-wide uppercase sm:text-xs ${
              i >= 5 ? 'text-neutral-400 dark:text-neutral-600' : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {d}
          </div>
        ))}
        {days.map((day, i) => (
          <DayCell
            key={day.date}
            day={day}
            isToday={day.date === today}
            showMonth={i === 0 || dayOfMonth(day.date) === 1}
            readOnly={readOnly}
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
  readOnly: boolean
  onTap: (date: string) => void
}

const DayCell = memo(function DayCell({ day, isToday, showMonth, readOnly, onTap }: CellProps) {
  const { date, status, holidayName } = day
  const num = (
    <span className={`text-sm leading-none font-semibold tabular-nums sm:text-base ${isToday ? 'rounded-full bg-neutral-900 px-1.5 py-0.5 text-white dark:bg-white dark:text-neutral-900' : ''}`}>
      {showMonth && <span className="mr-0.5 text-[10px] font-medium uppercase sm:text-xs">{monthShort(date)}</span>}
      {dayOfMonth(date)}
    </span>
  )
  const base =
    'relative flex min-h-12 flex-col items-center justify-between rounded-lg p-1 text-center sm:min-h-16 md:min-h-20 md:items-start md:p-2 md:text-left lg:min-h-24'
  const todayRing = isToday ? 'ring-2 ring-neutral-900 dark:ring-white' : ''

  if (isWeekend(date)) {
    return (
      <div
        aria-label={`${date}, weekend`}
        className={`${base} bg-neutral-100 text-neutral-400 dark:bg-neutral-900/40 dark:text-neutral-600 ${todayRing}`}
      >
        {num}
      </div>
    )
  }

  const swatch = swatchFor(status)
  const full = statusLabel(status, holidayName)
  const short = statusShort(status)
  return (
    <button
      type="button"
      onClick={() => onTap(date)}
      aria-disabled={readOnly}
      aria-label={`${date}${full ? `, ${full}` : ', unmarked'}`}
      title={full || undefined}
      className={`${base} touch-manipulation ring-1 transition-colors ${
        swatch
          ? swatch.cell
          : 'bg-white ring-neutral-200 dark:bg-neutral-900 dark:ring-neutral-700'
      } ${readOnly ? 'cursor-default' : 'cursor-pointer md:hover:brightness-95 md:hover:ring-2 md:dark:hover:brightness-125 active:scale-[0.97]'} ${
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
