// Plan state and the rules for reading/changing a day's status.

import { HOLIDAYS, type Holiday } from '../config/holidays'
import { LEAVE_TYPES, type LeaveType } from '../config/leaveTypes'
import { isISODate, isWeekend } from './dates'

export type LeaveStatus = `leave:${string}`
export type DayStatus = 'office' | 'holiday' | LeaveStatus
export type Brush = DayStatus | 'clear'

export const PLAN_VERSION = 1

export interface PlanState {
  version: typeof PLAN_VERSION
  /** Explicit statuses set by the user. A "holiday" here on a non-preset date is a custom holiday. */
  statuses: Record<string, DayStatus>
  /** Preset holiday dates the user has switched off. */
  disabledPresets: string[]
}

export function emptyPlan(): PlanState {
  return { version: PLAN_VERSION, statuses: {}, disabledPresets: [] }
}

export function leaveStatus(typeId: string): LeaveStatus {
  return `leave:${typeId}`
}

export function leaveTypeId(status: DayStatus | null): string | null {
  return status && status.startsWith('leave:') ? status.slice(6) : null
}

/** Preset holidays that fall on weekdays, keyed by date. Weekend holidays are dropped entirely. */
export function presetHolidayMap(holidays: Holiday[] = HOLIDAYS): Map<string, string> {
  const map = new Map<string, string>()
  for (const h of holidays) if (isISODate(h.date) && !isWeekend(h.date)) map.set(h.date, h.name)
  return map
}

/**
 * The status that counts for a date: null for weekends and unmarked days.
 * Explicit status wins; otherwise an enabled weekday preset holiday is "holiday".
 */
export function effectiveStatus(
  date: string,
  plan: PlanState,
  presets: Map<string, string> = presetHolidayMap(),
): DayStatus | null {
  if (isWeekend(date)) return null
  const explicit = plan.statuses[date]
  if (explicit) return explicit
  if (presets.has(date) && !plan.disabledPresets.includes(date)) return 'holiday'
  return null
}

/**
 * Apply a brush to a date. Tapping a day that already has the brush's status clears it.
 * Weekends are never changed. Returns a new state (or the same object when nothing changes).
 */
export function applyBrush(
  plan: PlanState,
  date: string,
  brush: Brush,
  presets: Map<string, string> = presetHolidayMap(),
): PlanState {
  if (isWeekend(date)) return plan
  const current = effectiveStatus(date, plan, presets)
  const target: DayStatus | null = brush === 'clear' || brush === current ? null : brush
  if (target === current) return plan

  const statuses = { ...plan.statuses }
  delete statuses[date]
  const disabled = new Set(plan.disabledPresets)
  const isPreset = presets.has(date)

  if (target === null) {
    // A preset holiday must be switched off explicitly, or it would reappear.
    if (isPreset) disabled.add(date)
  } else if (target === 'holiday' && isPreset) {
    disabled.delete(date) // re-enable the preset rather than duplicating it
  } else {
    statuses[date] = target
  }
  return { version: PLAN_VERSION, statuses, disabledPresets: [...disabled].sort() }
}

function isValidStatus(s: unknown, leaveIds: Set<string>): s is DayStatus {
  if (s === 'office' || s === 'holiday') return true
  return typeof s === 'string' && s.startsWith('leave:') && leaveIds.has(s.slice(6))
}

/** Validate untrusted data (localStorage, share links). Drops anything malformed. */
export function sanitizePlan(raw: unknown, leaveTypes: LeaveType[] = LEAVE_TYPES): PlanState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (obj.version !== PLAN_VERSION) return null
  const leaveIds = new Set(leaveTypes.map((t) => t.id))
  const statuses: Record<string, DayStatus> = {}
  if (obj.statuses && typeof obj.statuses === 'object') {
    for (const [date, status] of Object.entries(obj.statuses as Record<string, unknown>)) {
      if (isISODate(date) && !isWeekend(date) && isValidStatus(status, leaveIds)) statuses[date] = status
    }
  }
  const disabledPresets = Array.isArray(obj.disabledPresets)
    ? [...new Set(obj.disabledPresets.filter(isISODate))].sort()
    : []
  return { version: PLAN_VERSION, statuses, disabledPresets }
}

export function isPlanEmpty(plan: PlanState): boolean {
  return Object.keys(plan.statuses).length === 0 && plan.disabledPresets.length === 0
}
