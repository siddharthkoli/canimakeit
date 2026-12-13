// Leave types and their default annual budgets (in days). Placeholder values — edit to match your policy.
// Users can override a budget per year in the app; these numbers are the defaults.
// `id` is stored in saved plans and share links, so never rename an id once in use.
// `short` is the compact code shown on mobile cells and brush buttons.
// Every type here behaves like a leave: it removes the day from "available" and draws on its own budget.

export type LeaveColor = 'amber' | 'rose' | 'violet' | 'teal' | 'sky' | 'lime' | 'orange' | 'fuchsia'

export interface LeaveType {
  id: string
  name: string
  short: string
  annualBudget: number
  color: LeaveColor
  /** The user can rename this type in the app (name is saved with their plan). */
  nameEditable?: boolean
}

export const LEAVE_TYPES: LeaveType[] = [
  { id: 'casual', name: 'Casual', short: 'CL', annualBudget: 12, color: 'amber' },
  { id: 'sick', name: 'Sick', short: 'SL', annualBudget: 8, color: 'rose' },
  { id: 'wfa', name: 'WFA', short: 'WFA', annualBudget: 12, color: 'orange' },
  // id stays "earned" so plans saved before the rename keep their days.
  { id: 'earned', name: 'Privilege', short: 'PL', annualBudget: 15, color: 'violet' },
  { id: 'custom', name: 'Custom', short: 'CU', annualBudget: 0, color: 'fuchsia', nameEditable: true },
]

/**
 * Leave type ids that no longer exist, mapped to the type their days move to
 * when an older plan or share link is loaded.
 */
export const RETIRED_LEAVE_TYPES: Record<string, string> = {
  compoff: 'custom',
}
