// App state wiring: local plan (auto-saved), shared-plan preview, today, selected cycle, brush.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { holidaysFor, type LocationId } from '../config/holidays'
import { cycleStats, leaveUsage } from '../lib/calc'
import { defaultCycleIndex, getCycle } from '../lib/cycle'
import { localTodayISO } from '../lib/dates'
import { buildShareUrl, clearPlan, decodeShareHash, loadPlan, savePlan, STORAGE_KEY } from '../lib/persist'
import {
  applyBrush,
  clearDays,
  effectiveStatus,
  emptyPlan,
  hasChanges,
  presetHolidayMap,
  resolveLeaveTypes,
  setBudget,
  setLocation,
  setTypeName,
  type Brush,
  type PlanState,
} from '../lib/plan'

function readSharedFromLocation(): PlanState | null {
  if (typeof window === 'undefined') return null
  return decodeShareHash(window.location.hash)
}

function clearHash() {
  try {
    history.replaceState(null, '', window.location.pathname + window.location.search)
  } catch {
    window.location.hash = ''
  }
}

function useToday(): string {
  const [today, setToday] = useState(() => localTodayISO())
  useEffect(() => {
    const refresh = () => setToday(localTodayISO())
    const id = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}

export function usePlanner() {
  const today = useToday()
  const [localPlan, setLocalPlan] = useState<PlanState>(() => loadPlan())
  const [sharedPlan, setSharedPlan] = useState<PlanState | null>(readSharedFromLocation)
  const [cycleIndex, setCycleIndex] = useState(() => defaultCycleIndex(localTodayISO()))
  const [brush, setBrush] = useState<Brush>('office')

  // Auto-save the local plan on every change. Shared plans are never saved unless imported.
  useEffect(() => {
    savePlan(localPlan)
  }, [localPlan])

  // Keep other open tabs in sync so a stale tab can't overwrite newer edits.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) setLocalPlan(loadPlan())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Pick up share links pasted into an already-open tab.
  useEffect(() => {
    const onHash = () => {
      const shared = readSharedFromLocation()
      if (shared) setSharedPlan(shared)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const viewingShared = sharedPlan !== null
  const plan = sharedPlan ?? localPlan
  const presets = useMemo(() => presetHolidayMap(holidaysFor(plan.location)), [plan.location])
  const cycle = useMemo(() => getCycle(cycleIndex), [cycleIndex])
  const stats = useMemo(() => cycleStats(cycle.days, plan, today, { presets }), [cycle, plan, today, presets])
  const leaveTypes = useMemo(() => resolveLeaveTypes(plan), [plan])
  const budgets = useMemo(() => leaveUsage(plan, cycle.year, leaveTypes, presets), [plan, cycle.year, leaveTypes, presets])
  const days = useMemo(
    () =>
      cycle.days.map((date) => ({
        date,
        status: effectiveStatus(date, plan, presets),
        holidayName: presets.get(date),
      })),
    [cycle, plan, presets],
  )

  const tapDay = useCallback(
    (date: string) => {
      if (viewingShared) return
      setLocalPlan((p) => applyBrush(p, date, brush, presets))
    },
    [brush, viewingShared, presets],
  )

  const clearCycle = useCallback(() => {
    if (viewingShared) return
    setLocalPlan((p) => clearDays(p, cycle.days))
  }, [cycle, viewingShared])

  const editBudget = useCallback(
    (typeId: string, value: number | null) => {
      if (viewingShared) return
      setLocalPlan((p) => setBudget(p, typeId, cycle.year, value))
    },
    [cycle.year, viewingShared],
  )

  const changeLocation = useCallback(
    (location: LocationId) => {
      if (viewingShared) return
      setLocalPlan((p) => setLocation(p, location))
    },
    [viewingShared],
  )

  const renameType = useCallback(
    (typeId: string, name: string) => {
      if (viewingShared) return
      setLocalPlan((p) => setTypeName(p, typeId, name))
    },
    [viewingShared],
  )

  const importShared = useCallback(() => {
    if (sharedPlan) setLocalPlan(sharedPlan)
    setSharedPlan(null)
    clearHash()
  }, [sharedPlan])

  const dismissShared = useCallback(() => {
    setSharedPlan(null)
    clearHash()
  }, [])

  const resetAll = useCallback(() => {
    clearPlan()
    setLocalPlan(emptyPlan())
  }, [])

  const shareUrl = useCallback(() => buildShareUrl(window.location.href, plan), [plan])

  return {
    today,
    cycle,
    stats,
    budgets,
    leaveTypes,
    days,
    brush,
    setBrush,
    tapDay,
    clearCycle,
    canClearCycle: !viewingShared && hasChanges(plan, cycle.days, presets),
    editBudget,
    renameType,
    location: plan.location,
    changeLocation,
    prevCycle: () => setCycleIndex((i) => i - 1),
    nextCycle: () => setCycleIndex((i) => i + 1),
    goToday: () => setCycleIndex(defaultCycleIndex(today)),
    isCurrentCycle: cycleIndex === defaultCycleIndex(today),
    viewingShared,
    importShared,
    dismissShared,
    resetAll,
    shareUrl,
  }
}
