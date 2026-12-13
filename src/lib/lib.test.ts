import { describe, expect, it } from 'vitest'
import { applyRounding, classify, cycleStats, leaveUsage, requiredDays } from './calc'
import { cycleIndexOf, defaultCycleIndex, getCycle } from './cycle'
import { addDays, columnIndex, formatRange, isWeekend, localTodayISO, weekHeaders, weekdayIndex } from './dates'
import { buildShareUrl, decodeShareHash, encodeShareHash, loadPlan, savePlan } from './persist'
import {
  applyBrush,
  effectiveStatus,
  emptyPlan,
  leaveStatus,
  presetHolidayMap,
  sanitizePlan,
  type PlanState,
} from './plan'

const presets = presetHolidayMap()
const BEFORE_ALL = '2020-01-01' // "today" far in the past → every 2027 cycle is in the future
const AFTER_ALL = '2099-01-01'

function plan(statuses: PlanState['statuses'] = {}, disabledPresets: string[] = []): PlanState {
  return { version: 1, statuses, disabledPresets }
}

describe('dates', () => {
  it('computes weekdays without timezone drift', () => {
    expect(weekdayIndex('2027-01-04')).toBe(0) // Monday
    expect(weekdayIndex('2027-01-10')).toBe(6) // Sunday
    expect(isWeekend('2027-08-15')).toBe(true)
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
  })

  it('places days in Sunday- or Monday-first grids', () => {
    expect(weekHeaders('sunday').map((h) => h.label)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(weekHeaders('sunday').filter((h) => h.weekend).map((h) => h.label)).toEqual(['Sun', 'Sat'])
    expect(columnIndex('2027-01-04', 'sunday')).toBe(1) // Monday → second column
    expect(columnIndex('2027-01-10', 'sunday')).toBe(0) // Sunday → first column
    expect(columnIndex('2027-01-04', 'monday')).toBe(0)
  })

  it('builds local today from local date parts', () => {
    expect(localTodayISO(new Date(2027, 0, 4, 23, 59))).toBe('2027-01-04')
    expect(localTodayISO(new Date(2027, 0, 4, 0, 1))).toBe('2027-01-04')
  })
})

describe('cycles', () => {
  it('cycle 1 of 2027 starts on the anchor', () => {
    const c = getCycle(0)
    expect(c).toMatchObject({ number: 1, year: 2027, start: '2027-01-04', end: '2027-01-31' })
    expect(c.days).toHaveLength(28)
  })

  it('cycle 3 is Mar 1 – Mar 28, 2027', () => {
    const c = getCycle(2)
    expect(c.number).toBe(3)
    expect(formatRange(c.start, c.end)).toBe('Mar 1 – Mar 28, 2027')
  })

  it('cycle 13 of 2027 spans New Year: Dec 6, 2027 – Jan 2, 2028', () => {
    const c = getCycle(12)
    expect(c).toMatchObject({ number: 13, year: 2027, start: '2027-12-06', end: '2028-01-02' })
    expect(cycleIndexOf('2027-12-31')).toBe(12)
    expect(cycleIndexOf('2028-01-01')).toBe(12)
    expect(cycleIndexOf('2028-01-02')).toBe(12)
    expect(cycleIndexOf('2028-01-03')).toBe(13)
    expect(formatRange(c.start, c.end)).toBe('Dec 6, 2027 – Jan 2, 2028')
    expect(getCycle(13)).toMatchObject({ number: 1, year: 2028, start: '2028-01-03' })
  })

  it('repeats backwards from the anchor', () => {
    expect(cycleIndexOf('2027-01-03')).toBe(-1)
    expect(getCycle(-1)).toMatchObject({ start: '2026-12-07', end: '2027-01-03', year: 2026 })
  })

  it('defaults to the first cycle before the anchor, else the cycle containing today', () => {
    expect(defaultCycleIndex('2026-12-13')).toBe(0)
    expect(defaultCycleIndex('2027-03-15')).toBe(2)
    expect(defaultCycleIndex('2027-01-04')).toBe(0)
  })

  it('counts weekdays from the calendar', () => {
    expect(cycleStats(getCycle(0).days, emptyPlan(), BEFORE_ALL, { presets: new Map() }).weekdays).toBe(20)
  })
})

describe('rounding and classification', () => {
  it('available = 17 → ceil gives 14 required', () => {
    expect(requiredDays(17)).toBe(14)
    expect(requiredDays(17, { ratio: 0.8, rounding: 'floor' })).toBe(13)
    expect(requiredDays(17, { ratio: 0.8, rounding: 'round' })).toBe(14)
  })

  it('guards against float noise', () => {
    expect(0.56 * 25).not.toBe(14) // 14.000000000000002
    expect(requiredDays(25, { ratio: 0.56, rounding: 'ceil' })).toBe(14)
    expect(applyRounding(13.6, 'floor')).toBe(13)
  })

  it('available = 0 → required 0 and neutral classification', () => {
    expect(requiredDays(0)).toBe(0)
    expect(classify(0, 0, 0)).toBe('none')
  })

  it('classifies by days', () => {
    expect(classify(13, 14, 17)).toBe('below')
    expect(classify(14, 14, 17)).toBe('on')
    expect(classify(15, 14, 17)).toBe('above')
  })
})

describe('holidays and statuses', () => {
  it('ignores a preset holiday that lands on a weekend', () => {
    expect(presets.has('2027-08-15')).toBe(false) // Sunday
    expect(presets.has('2027-01-26')).toBe(true) // Tuesday
    expect(effectiveStatus('2027-08-15', emptyPlan(), presets)).toBeNull()
    // Cycle 8 (Jul 19 – Aug 15) contains Aug 15: no holiday counted.
    const c = getCycle(7)
    expect(c.days).toContain('2027-08-15')
    const s = cycleStats(c.days, emptyPlan(), BEFORE_ALL)
    expect(s.holidays).toBe(0)
    expect(s.available).toBe(20)
  })

  it('weekends are never markable', () => {
    const p = emptyPlan()
    expect(applyBrush(p, '2027-01-09', 'office', presets)).toBe(p)
  })

  it('a leave on a holiday replaces it, subtracting only once', () => {
    const p = applyBrush(emptyPlan(), '2027-01-26', leaveStatus('casual'), presets)
    expect(effectiveStatus('2027-01-26', p, presets)).toBe('leave:casual')
    const s = cycleStats(getCycle(0).days, p, BEFORE_ALL)
    expect(s.holidays).toBe(0)
    expect(s.leaves).toBe(1)
    expect(s.available).toBe(19)
  })

  it('clearing a preset holiday switches it off; holiday brush brings it back', () => {
    let p = applyBrush(emptyPlan(), '2027-01-26', 'clear', presets)
    expect(effectiveStatus('2027-01-26', p, presets)).toBeNull()
    expect(p.disabledPresets).toEqual(['2027-01-26'])
    p = applyBrush(p, '2027-01-26', 'holiday', presets)
    expect(effectiveStatus('2027-01-26', p, presets)).toBe('holiday')
    expect(p).toEqual(emptyPlan())
  })

  it('tapping with the same brush toggles the status off', () => {
    let p = applyBrush(emptyPlan(), '2027-01-05', 'office', presets)
    expect(effectiveStatus('2027-01-05', p, presets)).toBe('office')
    p = applyBrush(p, '2027-01-05', 'office', presets)
    expect(effectiveStatus('2027-01-05', p, presets)).toBeNull()
    // Holiday brush on a preset holiday toggles it off.
    p = applyBrush(p, '2027-01-26', 'holiday', presets)
    expect(effectiveStatus('2027-01-26', p, presets)).toBeNull()
  })

  it('custom holidays on non-preset dates', () => {
    const p = applyBrush(emptyPlan(), '2027-01-07', 'holiday', presets)
    expect(p.statuses['2027-01-07']).toBe('holiday')
    expect(cycleStats(getCycle(0).days, p, BEFORE_ALL).holidays).toBe(2) // + Jan 26
  })
})

describe('cycle stats and planning', () => {
  // Cycle 1: 20 weekdays − Jan 26 holiday − 2 leaves = 17 available → 14 required.
  const base = plan({ '2027-01-11': 'leave:casual', '2027-01-12': 'leave:sick' })
  const days = getCycle(0).days

  it('available 17 → required 14', () => {
    const s = cycleStats(days, base, BEFORE_ALL)
    expect(s).toMatchObject({ weekdays: 20, holidays: 1, leaves: 2, available: 17, required: 14, inOffice: 0 })
    expect(s.classification).toBe('below')
  })

  it('future cycle: open days = all unmarked weekdays', () => {
    const s = cycleStats(days, base, BEFORE_ALL)
    expect(s.openDaysLeft).toBe(17)
    expect(s.stillNeeded).toBe(14)
    expect(s.slack).toBe(3)
  })

  it('past cycle: no open days → negative slack when short', () => {
    const s = cycleStats(days, base, AFTER_ALL)
    expect(s.openDaysLeft).toBe(0)
    expect(s.slack).toBe(-14)
  })

  it('mid-cycle: open days count from today onward', () => {
    let p = base
    for (const d of ['2027-01-04', '2027-01-05', '2027-01-06']) p = applyBrush(p, d, 'office', presets)
    // today = Mon Jan 18: unmarked weekdays Jan 18–29 except Jan 26 = 9
    const s = cycleStats(days, p, '2027-01-18')
    expect(s.inOffice).toBe(3)
    expect(s.stillNeeded).toBe(11)
    expect(s.openDaysLeft).toBe(9)
    expect(s.slack).toBe(-2)
  })

  it('on/above model and percentage', () => {
    const weekdays = days.filter((d) => !isWeekend(d) && d !== '2027-01-26' && d !== '2027-01-11' && d !== '2027-01-12')
    let p = base
    for (const d of weekdays.slice(0, 14)) p = applyBrush(p, d, 'office', presets)
    let s = cycleStats(days, p, BEFORE_ALL)
    expect(s.classification).toBe('on')
    expect(s.percentage).toBeCloseTo(14 / 17)
    expect(s.slack).toBe(3)
    p = applyBrush(p, weekdays[14], 'office', presets)
    s = cycleStats(days, p, BEFORE_ALL)
    expect(s.classification).toBe('above')
  })

  it('available = 0 → required 0, neutral', () => {
    let p = emptyPlan()
    for (const d of days) p = applyBrush(p, d, leaveStatus('earned'), presets)
    const s = cycleStats(days, p, BEFORE_ALL)
    expect(s).toMatchObject({ available: 0, required: 0, classification: 'none', percentage: null, stillNeeded: 0, slack: 0 })
  })
})

describe('leave budgets', () => {
  it('counts leaves by the calendar year of each leave date', () => {
    const p = plan({
      '2027-12-20': 'leave:casual',
      '2027-12-31': 'leave:casual',
      '2028-01-01': 'leave:casual', // Saturday — would be dropped anyway
      '2027-12-30': 'leave:sick',
    })
    const p2 = { ...p, statuses: { ...p.statuses, '2027-12-29': 'leave:casual' as const } }
    const y27 = leaveUsage(p2, 2027)
    expect(y27.find((u) => u.type.id === 'casual')).toMatchObject({ used: 3, budget: 12, remaining: 9, over: false })
    expect(y27.find((u) => u.type.id === 'sick')?.used).toBe(1)
    expect(leaveUsage(p2, 2028).find((u) => u.type.id === 'casual')?.used).toBe(0)
  })

  it('leaves either side of New Year count toward their own year', () => {
    // (Cycle 13's 2028 days, Jan 1–2, are a weekend, so use Jan 3, 2028.)
    const p = plan({ '2027-12-31': 'leave:compoff', '2028-01-03': 'leave:compoff' })
    expect(leaveUsage(p, 2027).find((u) => u.type.id === 'compoff')?.used).toBe(1)
    expect(leaveUsage(p, 2028).find((u) => u.type.id === 'compoff')?.used).toBe(1)
  })

  it('Work from Anywhere has its own budget and reduces available days', () => {
    const p = applyBrush(emptyPlan(), '2027-01-05', leaveStatus('wfa'), presets)
    expect(leaveUsage(p, 2027).find((u) => u.type.id === 'wfa')).toMatchObject({ used: 1, budget: 12 })
    expect(cycleStats(getCycle(0).days, p, BEFORE_ALL).available).toBe(18)
  })

  it('flags over-budget usage', () => {
    let p = emptyPlan()
    for (const d of ['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05']) {
      p = applyBrush(p, d, leaveStatus('compoff'), presets)
    }
    expect(leaveUsage(p, 2027).find((u) => u.type.id === 'compoff')).toMatchObject({ used: 5, remaining: -1, over: true })
  })
})

describe('persistence and sharing', () => {
  const p = plan({ '2027-01-05': 'office', '2027-01-06': 'leave:sick', '2027-01-07': 'holiday' }, ['2027-01-26'])

  it('round-trips through a share hash', () => {
    const hash = encodeShareHash(p)
    expect(hash.startsWith('#plan=')).toBe(true)
    expect(decodeShareHash(hash)).toEqual(p)
    expect(buildShareUrl('https://x.github.io/repo/#old', p)).toBe('https://x.github.io/repo/' + hash)
  })

  it('rejects garbage hashes', () => {
    expect(decodeShareHash('')).toBeNull()
    expect(decodeShareHash('#plan=not-valid')).toBeNull()
  })

  it('sanitizes untrusted data', () => {
    expect(sanitizePlan(null)).toBeNull()
    expect(sanitizePlan({ version: 99 })).toBeNull()
    expect(
      sanitizePlan({
        version: 1,
        statuses: { '2027-01-05': 'office', '2027-01-09': 'office', bad: 'office', '2027-01-06': 'leave:nope' },
        disabledPresets: ['2027-01-26', 42],
      }),
    ).toEqual(plan({ '2027-01-05': 'office' }, ['2027-01-26']))
  })

  it('localStorage access is fault-tolerant', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
    } as unknown as Storage
    expect(loadPlan(broken)).toEqual(emptyPlan())
    expect(savePlan(p, broken)).toBe(false)
    const mem = new Map<string, string>()
    const ok = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v) } as unknown as Storage
    expect(savePlan(p, ok)).toBe(true)
    expect(loadPlan(ok)).toEqual(p)
  })
})
