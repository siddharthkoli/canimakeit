import { useEffect, useRef, useState } from 'react'
import { CARD } from './styles'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

interface Props {
  getShareUrl: () => string
  onReset: () => void
  disabled: boolean
}

const btn =
  'inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-medium transition-colors disabled:opacity-50'

export function ShareControls({ getShareUrl, onReset, disabled }: Props) {
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [manualUrl, setManualUrl] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    if (copied !== 'ok') return
    const t = window.setTimeout(() => setCopied('idle'), 2500)
    return () => window.clearTimeout(t)
  }, [copied])

  const onCopy = async () => {
    const url = getShareUrl()
    const ok = await copyText(url)
    setCopied(ok ? 'ok' : 'fail')
    setManualUrl(ok ? null : url)
  }

  return (
    <section className={CARD} aria-label="Save and share">
      <h3 className="mb-3 text-sm font-semibold text-neutral-500 dark:text-neutral-400">Save &amp; share</h3>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCopy}
          className={`${btn} flex-1 bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200`}
        >
          {copied === 'ok' ? 'Link copied ✓' : 'Copy share link'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={disabled}
          className={`${btn} text-red-600 ring-1 ring-red-200 hover:bg-red-50 dark:text-red-400 dark:ring-red-900 dark:hover:bg-red-950`}
        >
          Reset all
        </button>
      </div>
      {copied === 'fail' && manualUrl && (
        <div className="mt-3">
          <label className="mb-1 block text-xs text-neutral-500">Couldn't copy automatically. Copy this link:</label>
          <input
            readOnly
            value={manualUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg bg-neutral-100 px-2 py-2 text-xs dark:bg-neutral-800"
          />
        </div>
      )}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        Plans are saved in this browser on this device only. Use Copy link to move a plan elsewhere. No data leaves your
        browser.
      </p>
      {confirming && (
        <ConfirmDialog
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false)
            onReset()
          }}
        />
      )}
    </section>
  )
}

function ConfirmDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-neutral-900"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="reset-title" className="text-lg font-semibold">
          Reset all?
        </h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          This clears every marked day, custom holiday and holiday toggle in this browser. It can't be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className={`${btn} ring-1 ring-neutral-200 hover:bg-neutral-100 dark:ring-neutral-700 dark:hover:bg-neutral-800`}
          >
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={`${btn} bg-red-600 text-white hover:bg-red-700`}>
            Reset all
          </button>
        </div>
      </div>
    </div>
  )
}
