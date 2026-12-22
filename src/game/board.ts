import type { Mode } from './types'
import { todayKey } from './rng'

export type Row = { name: string; score: number; title: string; outcome: string; larp_heat: number }

export async function fetchBoard(mode: Mode): Promise<Row[]> {
  try {
    const r = await fetch(`/api/scores?mode=${mode}&day=${mode === 'daily' ? todayKey() : '0000-00-00'}`)
    if (!r.ok) return []
    return (await r.json()).scores ?? []
  } catch { return [] }
}

export async function postScore(p: { name: string; score: number; mode: Mode; title: string; outcome: string; heat: number }) {
  try {
    const r = await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, dayKey: todayKey() }) })
    return r.ok
  } catch { return false }
}
