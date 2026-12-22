import type { BoardRow, BossSpec } from './types'
import { CRISIS } from './types'
import { localForge } from './fallback'

async function j<T>(url: string, init?: RequestInit, ms = 25000): Promise<T | null> {
  try {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), ms)
    const r = await fetch(url, { ...init, signal: c.signal, headers: { 'Content-Type': 'application/json' } })
    clearTimeout(t)
    if (!r.ok) return null
    return (await r.json()) as T
  } catch { return null }
}

export type ForgeResult = { unsafe: true } | { boss: BossSpec; model: string }

/** AI forge on the server (also saves to the gallery). Falls back to the offline forge, then tries to save that. */
export async function forgeBoss(problem: string): Promise<ForgeResult> {
  if (CRISIS.test(problem)) return { unsafe: true }
  const r = await j<{ boss?: BossSpec; unsafe?: boolean; _model?: string }>('/api/bosses', { method: 'POST', body: JSON.stringify({ action: 'forge', problem }) })
  if (r?.unsafe) return { unsafe: true }
  if (r?.boss) return { boss: r.boss, model: r._model ?? 'ai' }
  const spec = localForge(problem)
  const s = await j<{ boss?: BossSpec }>('/api/bosses', { method: 'POST', body: JSON.stringify({ action: 'save', spec }) }, 8000)
  return { boss: s?.boss ?? spec, model: 'offline' }
}

export const loadBoss = (id: string) => j<{ boss: BossSpec; top: { name: string; ms: number; score: number }[]; stats: { plays: number; wins: number; best_ms: number | null } }>(`/api/bosses?id=${encodeURIComponent(id)}`)
export const loadGallery = () => j<{ recent: BoardRow[]; popular: BoardRow[] }>('/api/bosses', undefined, 8000)
export const postFight = (bossId: string, name: string, won: boolean, ms: number, score: number) =>
  j<{ ok: boolean }>('/api/bosses', { method: 'POST', body: JSON.stringify({ action: 'fight', bossId, name, won, ms, score }) }, 8000)

export const fmt = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
