import { CYCLE_ANCHOR, CYCLE_LENGTH_DAYS } from '../config/policy'
import { addDays, toDayNum, yearOf } from './dates'

export interface Cycle {
  /** Index relative to the anchor: 0 = the cycle starting on CYCLE_ANCHOR; negative = earlier. */
  index: number
  /** 1-based number among cycles that start in the same calendar year. */
  number: number
  /** Calendar year of the cycle's start date. */
  year: number
  start: string
  end: string
  /** All dates in the cycle, in order (length = cycle length). */
  days: string[]
}

export interface CycleConfig {
  anchor: string
  length: number
}

export const DEFAULT_CYCLE_CONFIG: CycleConfig = { anchor: CYCLE_ANCHOR, length: CYCLE_LENGTH_DAYS }

export function cycleIndexOf(iso: string, cfg: CycleConfig = DEFAULT_CYCLE_CONFIG): number {
  return Math.floor((toDayNum(iso) - toDayNum(cfg.anchor)) / cfg.length)
}

export function cycleStart(index: number, cfg: CycleConfig = DEFAULT_CYCLE_CONFIG): string {
  return addDays(cfg.anchor, index * cfg.length)
}

export function getCycle(index: number, cfg: CycleConfig = DEFAULT_CYCLE_CONFIG): Cycle {
  const start = cycleStart(index, cfg)
  const days = Array.from({ length: cfg.length }, (_, i) => addDays(start, i))
  const year = yearOf(start)
  // First cycle whose start date falls in `year`.
  const firstOfYear = Math.ceil((toDayNum(`${year}-01-01`) - toDayNum(cfg.anchor)) / cfg.length)
  return { index, number: index - firstOfYear + 1, year, start, end: days[days.length - 1], days }
}

/** The cycle containing today, or the first cycle (index 0) if today is before the anchor. */
export function defaultCycleIndex(today: string, cfg: CycleConfig = DEFAULT_CYCLE_CONFIG): number {
  return Math.max(0, cycleIndexOf(today, cfg))
}
