import { useState } from 'react'
import type { LeaveUsage } from '../lib/calc'
import { leaveStatus, type Brush } from '../lib/plan'
import { ConfirmDialog } from './ConfirmDialog'
import { swatchFor } from './styles'

interface Props {
  brush: Brush
  budgets: LeaveUsage[]
  disabled: boolean
  canClear: boolean
  cycleLabel: string
  onSelect: (brush: Brush) => void
  onClearCycle: () => void
}

interface BrushOption {
  brush: Brush
  label: string
  compact: string
  warn?: boolean
}

// Compact on phones, roomier from `sm` up. The ::after extends the tap area to 44px+ on phones.
const pill =
  'relative inline-flex h-9 shrink-0 touch-manipulation items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap ring-1 transition-all after:absolute after:-inset-y-1 after:inset-x-0 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm sm:after:hidden disabled:opacity-50'

export function BrushBar({ brush, budgets, disabled, canClear, cycleLabel, onSelect, onClearCycle }: Props) {
  const [confirming, setConfirming] = useState(false)
  const options: BrushOption[] = [
    { brush: 'office', label: 'Office', compact: 'Office' },
    { brush: 'holiday', label: 'Holiday', compact: 'Holiday' },
    ...budgets.map((u) => ({
      brush: leaveStatus(u.type.id),
      label: `${u.type.name} · ${u.remaining} left`,
      compact: `${u.type.short} ${u.remaining}`,
      warn: u.over,
    })),
  ]

  return (
    <div className="scrollbar-none -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-1.5 sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0">
      <div role="radiogroup" aria-label="Brush: pick one, then tap days" className="contents">
        {options.map((o) => {
          const active = o.brush === brush
          const swatch = swatchFor(o.brush)!
          return (
            <button
              key={o.brush}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onSelect(o.brush)}
              title={o.label}
              className={`${pill} ${
                active
                  ? `${swatch.active} shadow-md ring-2`
                  : 'bg-white text-neutral-700 ring-neutral-200 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-neutral-700 dark:hover:bg-neutral-800'
              }`}
            >
              <span
                aria-hidden
                className={`h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3 ${swatch.dot} ${active ? 'ring-2 ring-white/80' : ''}`}
              />
              <span className="sm:hidden">{o.compact}</span>
              <span className="hidden sm:inline">{o.label}</span>
              {o.warn && (
                <span aria-label="over budget" className={active ? '' : 'text-red-600 dark:text-red-400'}>
                  !
                </span>
              )}
            </button>
          )
        })}
      </div>
      <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 bg-neutral-300 dark:bg-neutral-700" />
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={disabled || !canClear}
        className={`${pill} bg-white text-red-600 ring-red-200 hover:bg-red-50 disabled:text-neutral-400 disabled:ring-neutral-200 dark:bg-neutral-900 dark:text-red-400 dark:ring-red-900 dark:hover:bg-red-950 dark:disabled:text-neutral-600 dark:disabled:ring-neutral-800`}
      >
        Clear All
      </button>
      {confirming && (
        <ConfirmDialog
          title="Clear this cycle?"
          body={`This removes every mark in ${cycleLabel} and turns its preset holidays back on. It can't be undone.`}
          confirmLabel="Clear All"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false)
            onClearCycle()
          }}
        />
      )}
    </div>
  )
}
