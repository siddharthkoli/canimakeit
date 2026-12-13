import { useState } from 'react'
import type { CycleStats, LeaveUsage } from '../lib/calc'
import { CLASSIFICATION_LABEL, formatPercent } from '../lib/display'
import { MAX_BUDGET, MAX_CUSTOM_NAME } from '../lib/plan'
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
        {stats.saturdayOffice > 0 &&
          ` · in office includes ${stats.saturdayOffice} Saturday${stats.saturdayOffice === 1 ? '' : 's'}`}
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

interface BudgetProps {
  budgets: LeaveUsage[]
  year: number
  readOnly: boolean
  onEditBudget: (typeId: string, value: number | null) => void
  onRename: (typeId: string, name: string) => void
}

export function LeaveBudgets({ budgets, year, readOnly, onEditBudget, onRename }: BudgetProps) {
  return (
    <section className={CARD} aria-label="Leave budgets">
      <h3 className="mb-1 text-sm font-semibold text-neutral-500 dark:text-neutral-400">Budgets · {year}</h3>
      {!readOnly && (
        <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">Tap a total to change it for {year}.</p>
      )}
      <ul className="space-y-3">
        {budgets.map((u) => (
          <BudgetRow
            key={u.type.id}
            usage={u}
            year={year}
            readOnly={readOnly}
            onEditBudget={onEditBudget}
            onRename={onRename}
          />
        ))}
      </ul>
    </section>
  )
}

const inlineInput =
  'rounded-md bg-neutral-100 px-2 py-1 text-base ring-1 ring-neutral-300 outline-none focus:ring-2 focus:ring-neutral-900 sm:text-sm dark:bg-neutral-800 dark:ring-neutral-700 dark:focus:ring-white'
const linkBtn =
  'rounded px-1 text-xs text-neutral-500 underline-offset-2 hover:underline disabled:no-underline dark:text-neutral-400'

function BudgetRow({
  usage: u,
  year,
  readOnly,
  onEditBudget,
  onRename,
}: {
  usage: LeaveUsage
  year: number
  readOnly: boolean
  onEditBudget: BudgetProps['onEditBudget']
  onRename: BudgetProps['onRename']
}) {
  const [editingBudget, setEditingBudget] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const pct = u.budget > 0 ? Math.min(100, (u.used / u.budget) * 100) : u.used > 0 ? 100 : 0

  const commitBudget = (raw: string) => {
    setEditingBudget(false)
    const n = Number(raw)
    if (raw.trim() !== '' && Number.isFinite(n) && n !== u.budget) onEditBudget(u.type.id, n)
  }
  const commitName = (raw: string) => {
    setEditingName(false)
    if (raw.trim() !== u.type.name) onRename(u.type.id, raw)
  }

  return (
    <li>
      <div className="mb-1 flex min-h-9 items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${LEAVE_SWATCHES[u.type.color].dot}`} />
          {editingName ? (
            <input
              autoFocus
              defaultValue={u.type.name}
              maxLength={MAX_CUSTOM_NAME}
              aria-label="Name for this leave type"
              className={`${inlineInput} w-36`}
              onBlur={(e) => commitName(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') setEditingName(false)
              }}
            />
          ) : (
            <>
              <span className="truncate">{u.type.name}</span>
              {u.type.nameEditable && !readOnly && (
                <button type="button" className={linkBtn} onClick={() => setEditingName(true)}>
                  Rename
                </button>
              )}
            </>
          )}
        </span>
        <span className={`flex shrink-0 items-center gap-1 tabular-nums ${u.over ? 'font-semibold text-red-600 dark:text-red-400' : ''}`}>
          {u.used} /
          {editingBudget ? (
            <input
              autoFocus
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_BUDGET}
              defaultValue={u.budget}
              aria-label={`${u.type.name} budget for ${year}`}
              className={`${inlineInput} w-16 text-right`}
              onBlur={(e) => commitBudget(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') setEditingBudget(false)
              }}
            />
          ) : (
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setEditingBudget(true)}
              aria-label={`${u.type.name} budget for ${year}: ${u.budget}. Change`}
              className="min-h-9 min-w-9 rounded-md px-1.5 underline decoration-dotted underline-offset-4 hover:bg-neutral-100 disabled:no-underline disabled:hover:bg-transparent dark:hover:bg-neutral-800"
            >
              {u.budget}
            </button>
          )}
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
      {(u.over || u.overridden) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-xs">
          {u.over ? (
            <span className="font-medium text-red-600 dark:text-red-400">
              Over budget by {u.used - u.budget} day{u.used - u.budget === 1 ? '' : 's'}
            </span>
          ) : (
            <span />
          )}
          {u.overridden && (
            <span className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
              Edited
              {!readOnly && (
                <button type="button" className={linkBtn} onClick={() => onEditBudget(u.type.id, null)}>
                  Reset to {u.type.annualBudget}
                </button>
              )}
            </span>
          )}
        </div>
      )}
    </li>
  )
}
