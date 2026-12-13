// Pure helpers that turn statuses into display text.

import { LEAVE_TYPES, type LeaveType } from '../config/leaveTypes'
import type { Classification } from './calc'
import { leaveTypeId, type Brush, type DayStatus } from './plan'

export function findLeaveType(id: string | null, leaveTypes: LeaveType[] = LEAVE_TYPES): LeaveType | undefined {
  return id ? leaveTypes.find((t) => t.id === id) : undefined
}

/** Short code for compact cells: OFF, HOL, CL … */
export function statusShort(status: DayStatus | null): string {
  if (status === 'office') return 'OFF'
  if (status === 'holiday') return 'HOL'
  return findLeaveType(leaveTypeId(status))?.short ?? ''
}

/** Full label for wide cells. Holidays use the preset name when there is one. */
export function statusLabel(status: DayStatus | null, holidayName?: string): string {
  if (status === 'office') return 'Office'
  if (status === 'holiday') return holidayName ?? 'Holiday'
  return findLeaveType(leaveTypeId(status))?.name ?? ''
}

export function brushLabel(brush: Brush): string {
  if (brush === 'clear') return 'Clear'
  return statusLabel(brush)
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

/** "Casual" from "Casual Leave"; used on brush buttons. */
export function leaveShortName(type: LeaveType): string {
  return type.name.replace(/\s+Leave$/i, '')
}
