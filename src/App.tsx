import { BrushBar } from './components/BrushBar'
import { Calendar } from './components/Calendar'
import { ShareControls } from './components/ShareControls'
import { CycleSummary, LeaveBudgets, ModelBadge, PlanningReadout } from './components/SidePanel'
import { LOCATIONS, type LocationId } from './config/holidays'
import { usePlanner } from './hooks/usePlanner'

export default function App() {
  const p = usePlanner()

  return (
    <div className="mx-auto max-w-6xl pb-8">
      {/* Sticky header: brush bar, plus a compact live summary on mobile. */}
      <div
        className="sticky top-0 z-30 border-b border-neutral-200 bg-neutral-50/90 px-3 pb-2 backdrop-blur-md md:px-6 dark:border-neutral-800 dark:bg-neutral-950/90"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-sm font-semibold sm:text-base md:text-lg">
            <span className="sm:hidden">Attendance</span>
            <span className="hidden sm:inline">Office Attendance Planner</span>
          </h1>
          <label className="flex shrink-0 items-center gap-1.5 text-xs text-neutral-600 sm:text-sm dark:text-neutral-300">
            <span className="hidden sm:inline">Holidays:</span>
            <select
              value={p.location}
              disabled={p.viewingShared}
              onChange={(e) => p.changeLocation(e.target.value as LocationId)}
              aria-label="Holiday calendar location"
              className="h-8 rounded-lg bg-white px-2 text-xs font-medium text-neutral-900 ring-1 ring-neutral-300 disabled:opacity-60 sm:text-sm dark:bg-neutral-900 dark:text-neutral-100 dark:ring-neutral-700"
            >
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex-1" />
          <div className="flex shrink-0 items-center gap-2 text-xs whitespace-nowrap md:hidden" aria-live="polite">
            <span className="tabular-nums text-neutral-600 dark:text-neutral-300">
              {p.stats.inOffice} / {p.stats.required} in office
            </span>
            <ModelBadge stats={p.stats} size="sm" />
          </div>
        </div>
        <BrushBar
          brush={p.brush}
          budgets={p.budgets}
          disabled={p.viewingShared}
          canClear={p.canClearCycle}
          cycleLabel={`Cycle ${p.cycle.number}`}
          onSelect={p.setBrush}
          onClearCycle={p.clearCycle}
        />
      </div>

      {p.viewingShared && (
        <div
          role="status"
          className="mx-3 mt-3 flex flex-col gap-3 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-200 sm:flex-row sm:items-center md:mx-6 dark:bg-blue-950/50 dark:ring-blue-900"
        >
          <p className="flex-1 text-sm font-medium text-blue-900 dark:text-blue-100">
            You're viewing a shared plan. Your own plan is unchanged.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={p.importShared}
              className="h-11 flex-1 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 sm:flex-none"
            >
              Import as my plan
            </button>
            <button
              type="button"
              onClick={p.dismissShared}
              className="h-11 flex-1 rounded-xl px-4 text-sm font-medium text-blue-900 ring-1 ring-blue-300 hover:bg-blue-100 sm:flex-none dark:text-blue-100 dark:ring-blue-800 dark:hover:bg-blue-900"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mt-3 grid grid-cols-1 gap-3 px-3 md:mt-4 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <Calendar
            cycle={p.cycle}
            days={p.days}
            today={p.today}
            readOnly={p.viewingShared}
            isCurrentCycle={p.isCurrentCycle}
            brush={p.brush}
            leaveTypes={p.leaveTypes}
            onTap={p.tapDay}
            onPrev={p.prevCycle}
            onNext={p.nextCycle}
            onToday={p.goToday}
          />
          <p className="mt-2 px-1 text-xs text-neutral-500 dark:text-neutral-400">
            {p.viewingShared
              ? 'Import or dismiss the shared plan to edit.'
              : 'Pick a brush above, then tap days. Tap a day again with the same brush to clear it. Saturdays can be marked Office.'}
          </p>
          <div className="mt-3 md:mt-4">
            <ShareControls getShareUrl={p.shareUrl} onReset={p.resetAll} disabled={p.viewingShared} />
          </div>
        </div>
        <aside className="flex flex-col gap-3 md:gap-4">
          <CycleSummary stats={p.stats} />
          <PlanningReadout stats={p.stats} />
          <LeaveBudgets
            budgets={p.budgets}
            year={p.cycle.year}
            readOnly={p.viewingShared}
            onEditBudget={p.editBudget}
            onRename={p.renameType}
          />
        </aside>
      </main>
    </div>
  )
}
