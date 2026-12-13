import type { CycleStats, LeaveUsage } from '../lib/calc'
import { CLASSIFICATION_LABEL, formatPercent } from '../lib/display'
import { BADGE, CARD, LEAVE_SWATCHES } from './styles'

export function ModelBadge({ stats, size = 'lg' }: { stats: CycleStats; size?: 'lg' | 'sm' }) {
  const cls = BADGE[stats.classification]
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap ${cls} ${
        size === 'lg' ? 'px-5 py-2 text-lg' : 'px-3 py-1 text-xs'
      }`}
    >
      {CLASSIFICATION_LABEL[stats.classification]}
    </span>
  )
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: 'bad' }) {
  return (
    <div className="rounded-xl bg-neutral-50 px-3 py-2 dark:bg-neutral-800/60">
      <dt className="text-xs text-neutral-500 dark:text-neutral-400">{label}</dt>
      <dd className={`text-xl font-semibold tabular-nums ${tone === 'bad' ? 'text-red-600 dark:text-red-400' : ''}`}>
        {value}
      </dd>
    </div>
  )
}

export function CycleSummary({ stats }: { stats: CycleStats }) {
  return (
    <section className={CARD} aria-label="Cycle summary">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">Cycle summary</h3>
      </div>
      <div className="mb-4 flex justify-center" aria-live="polite">
        <ModelBadge stats={stats} />
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <Stat label="Available days" value={stats.available} />
        <Stat label="Required days" value={stats.required} />
        <Stat label="In office" value={stats.inOffice} />
        <Stat label="Percentage" value={formatPercent(stats.percentage)} />
      </dl>
      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
        {stats.weekdays} weekdays − {stats.holidays} holiday{stats.holidays === 1 ? '' : 's'} − {stats.leaves} leave
        {stats.leaves === 1 ? '' : 's'}
      </p>
    </section>
  )
}

export function PlanningReadout({ stats }: { stats: CycleStats }) {
  const unreachable = stats.slack < 0
  return (
    <section className={CARD} aria-label="Planning">
      <h3 className="mb-3 text-sm font-semibold text-neutral-500 dark:text-neutral-400">Planning</h3>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Still needed" value={stats.stillNeeded} />
        <Stat label="Open days left" value={stats.openDaysLeft} />
        <Stat label="Slack" value={stats.slack} tone={unreachable ? 'bad' : undefined} />
      </dl>
      <p className={`mt-2 text-sm ${unreachable ? 'font-semibold text-red-600 dark:text-red-400' : 'text-neutral-500 dark:text-neutral-400'}`}>
        {unreachable
          ? "Can't reach model"
          : stats.available === 0
            ? 'No required days this cycle.'
            : `You can skip ${stats.slack} more open day${stats.slack === 1 ? '' : 's'}.`}
      </p>
    </section>
  )
}

export function LeaveBudgets({ budgets, year }: { budgets: LeaveUsage[]; year: number }) {
  return (
    <section className={CARD} aria-label="Leave budgets">
      <h3 className="mb-3 text-sm font-semibold text-neutral-500 dark:text-neutral-400">Leave budgets · {year}</h3>
      <ul className="space-y-3">
        {budgets.map((u) => {
          const pct = u.budget > 0 ? Math.min(100, (u.used / u.budget) * 100) : u.used > 0 ? 100 : 0
          return (
            <li key={u.type.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${LEAVE_SWATCHES[u.type.color].dot}`} />
                  {u.type.name}
                </span>
                <span className={`tabular-nums ${u.over ? 'font-semibold text-red-600 dark:text-red-400' : ''}`}>
                  {u.used} / {u.budget}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={u.budget}
                aria-valuenow={u.used}
                aria-label={`${u.type.name} used`}
              >
                <div
                  className={`h-full rounded-full transition-all ${u.over ? 'bg-red-600' : LEAVE_SWATCHES[u.type.color].dot}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {u.over && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  Over budget by {u.used - u.budget} day{u.used - u.budget === 1 ? '' : 's'}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
