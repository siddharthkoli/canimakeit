// Pure helpers that turn statuses into display text.

import { LEAVE_TYPES, type LeaveType } from '../config/leaveTypes'
import type { Classification } from './calc'
import { leaveTypeId, type DayStatus } from './plan'

export function findLeaveType(id: string | null, leaveTypes: LeaveType[] = LEAVE_TYPES): LeaveType | undefined {
  return id ? leaveTypes.find((t) => t.id === id) : undefined
}

/** Short code for compact cells: OFF, HOL, CL … */
export function statusShort(status: DayStatus | null, leaveTypes: LeaveType[] = LEAVE_TYPES): string {
  if (status === 'office') return 'OFF'
  if (status === 'holiday') return 'HOL'
  return findLeaveType(leaveTypeId(status), leaveTypes)?.short ?? ''
}

/** Full label for wide cells. Holidays use the preset name when there is one. */
export function statusLabel(
  status: DayStatus | null,
  holidayName?: string,
  leaveTypes: LeaveType[] = LEAVE_TYPES,
): string {
  if (status === 'office') return 'Office'
  if (status === 'holiday') return holidayName ?? 'Holiday'
  return findLeaveType(leaveTypeId(status), leaveTypes)?.name ?? ''
}

export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  below: 'Below Model',
  on: 'On Model',
  above: 'Above Model',
  none: 'No required days',
}

export function formatPercent(p: number | null): string {
  return p === null ? '—' : `${Math.round(p * 100)}%`
}
