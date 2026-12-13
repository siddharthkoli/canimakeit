// Leave types and their annual budgets (in days). Placeholder values — edit to match your policy.
// `id` is stored in saved plans and share links, so avoid renaming ids once in use.
// `short` is the compact code shown on mobile cells and brush buttons.
// Every type here behaves like a leave: it removes the day from "available" and draws on its own annual budget.

export type LeaveColor = 'amber' | 'rose' | 'violet' | 'teal' | 'sky' | 'lime' | 'orange' | 'fuchsia'

export interface LeaveType {
  id: string
  name: string
  short: string
  annualBudget: number
  color: LeaveColor
}

export const LEAVE_TYPES: LeaveType[] = [
  { id: 'casual', name: 'Casual Leave', short: 'CL', annualBudget: 12, color: 'amber' },
  { id: 'sick', name: 'Sick Leave', short: 'SL', annualBudget: 8, color: 'rose' },
  { id: 'earned', name: 'Earned / Privilege Leave', short: 'EL', annualBudget: 15, color: 'violet' },
  { id: 'compoff', name: 'Comp Off', short: 'CO', annualBudget: 4, color: 'teal' },
  { id: 'wfa', name: 'Work from Anywhere', short: 'WFA', annualBudget: 12, color: 'orange' },
]
