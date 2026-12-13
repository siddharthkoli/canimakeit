// Tailwind class lookups. Class names are written out in full so Tailwind can detect them.

import type { LeaveColor } from '../config/leaveTypes'
import type { Classification } from '../lib/calc'
import { findLeaveType } from '../lib/display'
import { leaveTypeId, type Brush } from '../lib/plan'

export interface Swatch {
  /** Filled day cell */
  cell: string
  /** Small dot / bar fill */
  dot: string
  /** Active brush button */
  active: string
}

export const OFFICE_SWATCH: Swatch = {
  cell: 'bg-emerald-100 text-emerald-900 ring-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-100 dark:ring-emerald-700',
  dot: 'bg-emerald-500',
  active: 'bg-emerald-600 text-white ring-emerald-600 dark:bg-emerald-500 dark:ring-emerald-400',
}

export const HOLIDAY_SWATCH: Swatch = {
  cell: 'bg-sky-100 text-sky-900 ring-sky-300 dark:bg-sky-900/50 dark:text-sky-100 dark:ring-sky-700',
  dot: 'bg-sky-500',
  active: 'bg-sky-600 text-white ring-sky-600 dark:bg-sky-500 dark:ring-sky-400',
}

export const CLEAR_SWATCH: Swatch = {
  cell: '',
  dot: 'bg-neutral-400',
  active: 'bg-neutral-800 text-white ring-neutral-800 dark:bg-neutral-200 dark:text-neutral-900 dark:ring-neutral-200',
}

export const LEAVE_SWATCHES: Record<LeaveColor, Swatch> = {
  amber: {
    cell: 'bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-900/50 dark:text-amber-100 dark:ring-amber-700',
    dot: 'bg-amber-500',
    active: 'bg-amber-500 text-white ring-amber-500 dark:bg-amber-500 dark:ring-amber-400',
  },
  rose: {
    cell: 'bg-rose-100 text-rose-900 ring-rose-300 dark:bg-rose-900/50 dark:text-rose-100 dark:ring-rose-700',
    dot: 'bg-rose-500',
    active: 'bg-rose-600 text-white ring-rose-600 dark:bg-rose-500 dark:ring-rose-400',
  },
  violet: {
    cell: 'bg-violet-100 text-violet-900 ring-violet-300 dark:bg-violet-900/50 dark:text-violet-100 dark:ring-violet-700',
    dot: 'bg-violet-500',
    active: 'bg-violet-600 text-white ring-violet-600 dark:bg-violet-500 dark:ring-violet-400',
  },
  teal: {
    cell: 'bg-teal-100 text-teal-900 ring-teal-300 dark:bg-teal-900/50 dark:text-teal-100 dark:ring-teal-700',
    dot: 'bg-teal-500',
    active: 'bg-teal-600 text-white ring-teal-600 dark:bg-teal-500 dark:ring-teal-400',
  },
  sky: {
    cell: 'bg-sky-100 text-sky-900 ring-sky-300 dark:bg-sky-900/50 dark:text-sky-100 dark:ring-sky-700',
    dot: 'bg-sky-500',
    active: 'bg-sky-600 text-white ring-sky-600 dark:bg-sky-500 dark:ring-sky-400',
  },
  lime: {
    cell: 'bg-lime-100 text-lime-900 ring-lime-300 dark:bg-lime-900/50 dark:text-lime-100 dark:ring-lime-700',
    dot: 'bg-lime-500',
    active: 'bg-lime-600 text-white ring-lime-600 dark:bg-lime-500 dark:ring-lime-400',
  },
  orange: {
    cell: 'bg-orange-100 text-orange-900 ring-orange-300 dark:bg-orange-900/50 dark:text-orange-100 dark:ring-orange-700',
    dot: 'bg-orange-500',
    active: 'bg-orange-600 text-white ring-orange-600 dark:bg-orange-500 dark:ring-orange-400',
  },
  fuchsia: {
    cell: 'bg-fuchsia-100 text-fuchsia-900 ring-fuchsia-300 dark:bg-fuchsia-900/50 dark:text-fuchsia-100 dark:ring-fuchsia-700',
    dot: 'bg-fuchsia-500',
    active: 'bg-fuchsia-600 text-white ring-fuchsia-600 dark:bg-fuchsia-500 dark:ring-fuchsia-400',
  },
}

export const BADGE: Record<Classification, string> = {
  below: 'bg-red-600 text-white dark:bg-red-500',
  on: 'bg-green-600 text-white dark:bg-green-500',
  above: 'bg-blue-600 text-white dark:bg-blue-500',
  none: 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
}

export const CARD = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200 dark:bg-neutral-900 dark:ring-neutral-800'


export function swatchFor(status: Brush | null): Swatch | null {
  if (status === 'office') return OFFICE_SWATCH
  if (status === 'holiday') return HOLIDAY_SWATCH
  if (status === 'clear') return CLEAR_SWATCH
  const type = findLeaveType(leaveTypeId(status))
  return type ? LEAVE_SWATCHES[type.color] : null
}
