// Client-side history persistence.
// KEY is slug-specific so each MVP has its own history bucket.

import { SPEC } from './spec'

const KEY = `phasera-mvp-${SPEC.slug}-history-v1`
const MAX_ITEMS = 10

export type Run = {
  id: string
  ts: number
  input: Record<string, string>
  output: string
  durationMs: number
  ok: boolean
  error?: string
}

function read(): Run[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Run[]) : []
  } catch {
    return []
  }
}

function write(runs: Run[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(runs))
  } catch {
    /* quota or private mode */
  }
}

export function listRuns(): Run[] {
  return read().sort((a, b) => b.ts - a.ts)
}

export function saveRun(run: Run): void {
  const all = read()
  all.push(run)
  all.sort((a, b) => b.ts - a.ts)
  write(all.slice(0, MAX_ITEMS))
}

export function clearAll(): void {
  write([])
}

export function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}
