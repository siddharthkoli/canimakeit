// Plan state and the rules for reading/changing a day's status.

import { DEFAULT_LOCATION, HOLIDAYS, isLocationId, type Holiday, type LocationId } from '../config/holidays'
import { LEAVE_TYPES, RETIRED_LEAVE_TYPES, type LeaveType } from '../config/leaveTypes'
import { isISODate, isWeekend, weekdayIndex } from './dates'

export type LeaveStatus = `leave:${string}`
export type DayStatus = 'office' | 'holiday' | LeaveStatus
export type Brush = DayStatus

export const PLAN_VERSION = 2
export const MAX_BUDGET = 366
export const MAX_CUSTOM_NAME = 24

export interface PlanState {
  version: typeof PLAN_VERSION
  /**
   * Explicit statuses set by the user. A "holiday" on a non-preset date is a custom holiday.
   * Saturdays may only hold "office"; Sundays hold nothing.
   */
  statuses: Record<string, DayStatus>
  /** Preset holiday dates the user has switched off. */
  disabledPresets: string[]
  /** Per-year budget overrides: { "2027": { casual: 10 } }. Missing = config default. */
  budgets: Record<string, Record<string, number>>
  /** User-chosen names for leave types marked nameEditable, keyed by type id. */
  typeNames: Record<string, string>
  /** Office location whose holiday calendar supplies the preset holidays. */
  location: LocationId
}

export function emptyPlan(): PlanState {
  return { version: PLAN_VERSION, statuses: {}, disabledPresets: [], budgets: {}, typeNames: {}, location: DEFAULT_LOCATION }
}

export function leaveStatus(typeId: string): LeaveStatus {
  return `leave:${typeId}`
}

export function leaveTypeId(status: DayStatus | null): string | null {
  return status && status.startsWith('leave:') ? status.slice(6) : null
}

export function isSaturday(iso: string): boolean {
  return weekdayIndex(iso) === 5
}

/** Whether a status may be stored on a date: weekdays take anything, Saturdays only office. */
export function canHoldStatus(date: string, status: DayStatus): boolean {
  if (!isWeekend(date)) return true
  return isSaturday(date) && status === 'office'
}

/** Preset holidays that fall on weekdays, keyed by date. Weekend holidays are dropped entirely. */
export function presetHolidayMap(holidays: Holiday[] = HOLIDAYS): Map<string, string> {
  const map = new Map<string, string>()
  for (const h of holidays) if (isISODate(h.date) && !isWeekend(h.date)) map.set(h.date, h.name)
  return map
}

/**
 * The status that counts for a date (null = unmarked).
 * Explicit status wins; otherwise an enabled weekday preset holiday is "holiday".
 */
export function effectiveStatus(
  date: string,
  plan: PlanState,
  presets: Map<string, string> = presetHolidayMap(),
): DayStatus | null {
  const explicit = plan.statuses[date]
  if (explicit) return canHoldStatus(date, explicit) ? explicit : null
  if (isWeekend(date)) return null
  if (presets.has(date) && !plan.disabledPresets.includes(date)) return 'holiday'
  return null
}

/** Whether tapping this date with this brush can do anything. */
export function canApplyBrush(date: string, brush: Brush): boolean {
  return canHoldStatus(date, brush)
}

/**
 * Apply a brush to a date. Tapping a day that already has the brush's status clears it.
 * Sundays never change; Saturdays only take the Office brush.
 * Returns a new state (or the same object when nothing changes).
 */
export function applyBrush(
  plan: PlanState,
  date: string,
  brush: Brush,
  presets: Map<string, string> = presetHolidayMap(),
): PlanState {
  if (!canApplyBrush(date, brush)) return plan
  const current = effectiveStatus(date, plan, presets)
  const target: DayStatus | null = brush === current ? null : brush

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
  return { ...plan, statuses, disabledPresets: [...disabled].sort() }
}

/** Reset the given dates to their defaults: no marks, preset holidays switched back on. */
export function clearDays(plan: PlanState, dates: string[]): PlanState {
  const set = new Set(dates)
  const statuses = Object.fromEntries(Object.entries(plan.statuses).filter(([d]) => !set.has(d)))
  const disabledPresets = plan.disabledPresets.filter((d) => !set.has(d))
  if (
    Object.keys(statuses).length === Object.keys(plan.statuses).length &&
    disabledPresets.length === plan.disabledPresets.length
  ) {
    return plan
  }
  return { ...plan, statuses, disabledPresets }
}

/** Whether any of the dates differ from their defaults (so Clear All has something to do). */
export function hasChanges(plan: PlanState, dates: string[]): boolean {
  return dates.some((d) => d in plan.statuses || plan.disabledPresets.includes(d))
}

export function budgetFor(plan: PlanState, type: LeaveType, year: number): number {
  return plan.budgets[String(year)]?.[type.id] ?? type.annualBudget
}

export function isBudgetOverridden(plan: PlanState, typeId: string, year: number): boolean {
  return plan.budgets[String(year)]?.[typeId] !== undefined
}

/** Set (or with null, remove) a budget override for one type in one year. */
export function setBudget(plan: PlanState, typeId: string, year: number, value: number | null): PlanState {
  const key = String(year)
  const yearBudgets = { ...(plan.budgets[key] ?? {}) }
  if (value === null) delete yearBudgets[typeId]
  else yearBudgets[typeId] = clampBudget(value)
  const budgets = { ...plan.budgets }
  if (Object.keys(yearBudgets).length) budgets[key] = yearBudgets
  else delete budgets[key]
  return { ...plan, budgets }
}

export function clampBudget(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.min(MAX_BUDGET, Math.max(0, Math.round(n)))
}

/** Switch the office location (and with it the preset holiday calendar). */
export function setLocation(plan: PlanState, location: LocationId): PlanState {
  return plan.location === location ? plan : { ...plan, location }
}

/** Rename an editable leave type. An empty name restores the default. */
export function setTypeName(plan: PlanState, typeId: string, name: string): PlanState {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, MAX_CUSTOM_NAME)
  const typeNames = { ...plan.typeNames }
  if (clean) typeNames[typeId] = clean
  else delete typeNames[typeId]
  return { ...plan, typeNames }
}

/** Leave types with the plan's custom names applied (and a short code derived from them). */
export function resolveLeaveTypes(plan: PlanState, leaveTypes: LeaveType[] = LEAVE_TYPES): LeaveType[] {
  return leaveTypes.map((t) => {
    const name = t.nameEditable ? plan.typeNames[t.id] : undefined
    if (!name) return t
    const short = name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || t.short
    return { ...t, name, short }
  })
}

function normalizeStatus(s: unknown, leaveIds: Set<string>): DayStatus | null {
  if (s === 'office' || s === 'holiday') return s
  if (typeof s !== 'string' || !s.startsWith('leave:')) return null
  let id = s.slice(6)
  if (!leaveIds.has(id) && RETIRED_LEAVE_TYPES[id]) id = RETIRED_LEAVE_TYPES[id]
  return leaveIds.has(id) ? leaveStatus(id) : null
}

/**
 * Validate untrusted data (localStorage, share links) and upgrade older versions.
 * Drops anything malformed. Version 1 had no budgets or names; retired leave types are remapped.
 */
export function sanitizePlan(raw: unknown, leaveTypes: LeaveType[] = LEAVE_TYPES): PlanState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (obj.version !== 1 && obj.version !== PLAN_VERSION) return null
  const leaveIds = new Set(leaveTypes.map((t) => t.id))

  const statuses: Record<string, DayStatus> = {}
  if (obj.statuses && typeof obj.statuses === 'object') {
    for (const [date, rawStatus] of Object.entries(obj.statuses as Record<string, unknown>)) {
      const status = normalizeStatus(rawStatus, leaveIds)
      if (isISODate(date) && status && canHoldStatus(date, status)) statuses[date] = status
    }
  }

  const disabledPresets = Array.isArray(obj.disabledPresets)
    ? [...new Set(obj.disabledPresets.filter(isISODate))].sort()
    : []

  const budgets: PlanState['budgets'] = {}
  if (obj.budgets && typeof obj.budgets === 'object') {
    for (const [year, perType] of Object.entries(obj.budgets as Record<string, unknown>)) {
      if (!/^\d{4}$/.test(year) || !perType || typeof perType !== 'object') continue
      const clean: Record<string, number> = {}
      for (const [id, n] of Object.entries(perType as Record<string, unknown>)) {
        if (leaveIds.has(id) && typeof n === 'number' && Number.isFinite(n)) clean[id] = clampBudget(n)
      }
      if (Object.keys(clean).length) budgets[year] = clean
    }
  }

  const editable = new Set(leaveTypes.filter((t) => t.nameEditable).map((t) => t.id))
  const typeNames: Record<string, string> = {}
  if (obj.typeNames && typeof obj.typeNames === 'object') {
    for (const [id, name] of Object.entries(obj.typeNames as Record<string, unknown>)) {
      if (!editable.has(id) || typeof name !== 'string') continue
      const clean = name.trim().replace(/\s+/g, ' ').slice(0, MAX_CUSTOM_NAME)
      if (clean) typeNames[id] = clean
    }
  }

  const location = isLocationId(obj.location) ? obj.location : DEFAULT_LOCATION

  return { version: PLAN_VERSION, statuses, disabledPresets, budgets, typeNames, location }
}
