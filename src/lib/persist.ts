// localStorage persistence and share-link (URL hash) encoding.

import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { emptyPlan, sanitizePlan, type PlanState } from './plan'

export const STORAGE_KEY = 'office-in-out:plan'
export const SHARE_HASH_PREFIX = '#plan='

export function loadPlan(storage: Storage | undefined = globalThis.localStorage): PlanState {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return emptyPlan()
    return sanitizePlan(JSON.parse(raw)) ?? emptyPlan()
  } catch {
    return emptyPlan()
  }
}

export function savePlan(plan: PlanState, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(plan))
    return true
  } catch {
    return false
  }
}

export function clearPlan(storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function encodeShareHash(plan: PlanState): string {
  return SHARE_HASH_PREFIX + compressToEncodedURIComponent(JSON.stringify(plan))
}

/** Returns the shared plan in a hash, or null if absent/invalid. */
export function decodeShareHash(hash: string): PlanState | null {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) return null
  try {
    const json = decompressFromEncodedURIComponent(hash.slice(SHARE_HASH_PREFIX.length))
    if (!json) return null
    return sanitizePlan(JSON.parse(json))
  } catch {
    return null
  }
}

/** Full share URL: current page without any existing hash, plus the encoded plan. */
export function buildShareUrl(href: string, plan: PlanState): string {
  return href.split('#')[0] + encodeShareHash(plan)
}
