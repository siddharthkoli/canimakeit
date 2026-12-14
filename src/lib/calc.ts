// Attendance and leave-budget calculations. All pure.

import { HOLIDAYS, holidaysFor } from '../config/holidays'
import { LEAVE_TYPES, type LeaveType } from '../config/leaveTypes'
import { REQUIRED_RATIO, ROUNDING, type RoundingMode } from '../config/policy'
import { isWeekend, yearOf } from './dates'
import { budgetFor, effectiveStatus, isBudgetOverridden, leaveTypeId, presetHolidayMap, resolveLeaveTypes, type PlanState } from './plan'

export type Classification = 'below' | 'on' | 'above' | 'none'

export interface CycleStats {
  weekdays: number
  holidays: number
  leaves: number
  available: number
  required: number
  /** Office days in the cycle, including Saturdays worked. */
  inOffice: number
  /** Saturdays worked (already included in inOffice). */
  saturdayOffice: number
  /** inOffice / available, or null when available = 0. Display only — never used to classify. */
  percentage: number | null
  classification: Classification
  stillNeeded: number
  openDaysLeft: number
  /** openDaysLeft − stillNeeded. Negative means the model can no longer be reached. */
  slack: number
}

export interface PolicyConfig {
  ratio: number
  rounding: RoundingMode
}

export const DEFAULT_POLICY: PolicyConfig = { ratio: REQUIRED_RATIO, rounding: ROUNDING }

/** Round with a guard against float noise (e.g. 0.7 × 10 = 7.000000000000001). */
export function applyRounding(value: number, mode: RoundingMode): number {
  const v = Math.round(value * 1e9) / 1e9
  if (mode === 'floor') return Math.floor(v)
  if (mode === 'round') return Math.round(v)
  return Math.ceil(v)
}

export function requiredDays(available: number, policy: PolicyConfig = DEFAULT_POLICY): number {
  if (available <= 0) return 0
  return applyRounding(policy.ratio * available, policy.rounding)
}

/** Classification is by day counts, never by percentage. */
export function classify(inOffice: number, required: number, available: number): Classification {
  if (available <= 0) return 'none'
  if (inOffice < required) return 'below'
  if (inOffice === required) return 'on'
  return 'above'
}

export function cycleStats(
  days: string[],
  plan: PlanState,
  today: string,
  options: { policy?: PolicyConfig; presets?: Map<string, string> } = {},
): CycleStats {
  const policy = options.policy ?? DEFAULT_POLICY
  const presets = options.presets ?? presetHolidayMap(HOLIDAYS)
  let weekdays = 0
  let holidays = 0
  let leaves = 0
  let inOffice = 0
  let openDaysLeft = 0
  let saturdayOffice = 0
  for (const d of days) {
    if (isWeekend(d)) {
      // Weekend office days add attendance but never change available/required.
      if (effectiveStatus(d, plan, presets) === 'office') {
        inOffice++
        saturdayOffice++
      }
      continue
    }
    weekdays++
    const s = effectiveStatus(d, plan, presets)
    if (s === 'holiday') holidays++
    else if (s === 'office') inOffice++
    else if (leaveTypeId(s)) leaves++
    else if (d >= today) openDaysLeft++
  }
  const available = weekdays - holidays - leaves
  const required = requiredDays(available, policy)
  const stillNeeded = Math.max(0, required - inOffice)
  return {
    weekdays,
    holidays,
    leaves,
    available,
    required,
    inOffice,
    saturdayOffice,
    percentage: available > 0 ? inOffice / available : null,
    classification: classify(inOffice, required, available),
    stillNeeded,
    openDaysLeft,
    slack: openDaysLeft - stillNeeded,
  }
}

export interface LeaveUsage {
  type: LeaveType
  used: number
  budget: number
  remaining: number
  over: boolean
  /** Budget comes from the user's override for this year, not the config default. */
  overridden: boolean
}

/**
 * Leave days used per type in a calendar year, derived from the plan (never stored).
 * Budgets are the plan's override for that year, else the config default.
 */
export function leaveUsage(
  plan: PlanState,
  year: number,
  leaveTypes: LeaveType[] = resolveLeaveTypes(plan, LEAVE_TYPES),
  presets: Map<string, string> = presetHolidayMap(holidaysFor(plan.location)),
): LeaveUsage[] {
  const counts = new Map<string, number>()
  for (const [date, status] of Object.entries(plan.statuses)) {
    const id = leaveTypeId(status)
    if (!id || isWeekend(date) || presets.has(date) || yearOf(date) !== year) continue
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return leaveTypes.map((type) => {
    const used = counts.get(type.id) ?? 0
    const budget = budgetFor(plan, type, year)
    return {
      type,
      used,
      budget,
      remaining: budget - used,
      over: used > budget,
      overridden: isBudgetOverridden(plan, type.id, year),
    }
  })
}
