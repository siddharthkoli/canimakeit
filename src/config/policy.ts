// Office attendance policy. Edit these values to match your office's rules.

/** First day of cycle 1 (must be a Monday). Cycles repeat forever in both directions from here. */
export const CYCLE_ANCHOR = '2027-01-04'

/** Length of each attendance cycle, in calendar days. */
export const CYCLE_LENGTH_DAYS = 28

/** Fraction of available days that must be spent in office. */
export const REQUIRED_RATIO = 0.8

export type RoundingMode = 'ceil' | 'floor' | 'round'

/** How REQUIRED_RATIO × available is turned into a whole number of days. */
export const ROUNDING: RoundingMode = 'floor'

/**
 * Leave year: a leave counts toward the calendar year of its own date.
 * Budgets shown for a cycle use the calendar year of the cycle's start date.
 */
export const LEAVE_YEAR = 'calendar' as const
