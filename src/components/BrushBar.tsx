import type { LeaveUsage } from '../lib/calc'
import { leaveShortName } from '../lib/display'
import { leaveStatus, type Brush } from '../lib/plan'
import { swatchFor } from './styles'

interface Props {
  brush: Brush
  budgets: LeaveUsage[]
  disabled: boolean
  onSelect: (brush: Brush) => void
}

interface BrushOption {
  brush: Brush
  label: string
  compact: string
  warn?: boolean
}

export function BrushBar({ brush, budgets, disabled, onSelect }: Props) {
  const options: BrushOption[] = [
    { brush: 'office', label: 'Office', compact: 'Office' },
    { brush: 'holiday', label: 'Holiday', compact: 'Holiday' },
    ...budgets.map((u) => ({
      brush: leaveStatus(u.type.id),
      label: `${leaveShortName(u.type)} · ${u.remaining} left`,
      compact: `${u.type.short} ${u.remaining}`,
      warn: u.over,
    })),
    { brush: 'clear', label: 'Clear', compact: 'Clear' },
  ]

  return (
    <div
      role="radiogroup"
      aria-label="Brush: pick one, then tap days"
      className="scrollbar-none -mx-3 flex gap-2 overflow-x-auto px-3 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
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
            className={`inline-flex h-11 shrink-0 touch-manipulation items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap ring-1 transition-all disabled:opacity-50 ${
              active
                ? `${swatch.active} shadow-md ring-2`
                : 'bg-white text-neutral-700 ring-neutral-200 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-neutral-700 dark:hover:bg-neutral-800'
            }`}
          >
            <span
              aria-hidden
              className={`h-3 w-3 rounded-full ${o.brush === 'clear' ? 'border-2 border-current bg-transparent' : swatch.dot} ${
                active ? 'ring-2 ring-white/70' : ''
              }`}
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
  )
}
