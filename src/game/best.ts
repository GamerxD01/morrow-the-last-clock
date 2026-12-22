import type { Mode } from './types'
import { todayKey } from './rng'

export function saveBest(mode: Mode, score: number) {
  try {
    const key = mode === 'daily' ? `pszn-best-daily-${todayKey()}` : `pszn-best-${mode}`
    const prev = Number(localStorage.getItem(key) || 0)
    if (score > prev) localStorage.setItem(key, String(score))
    if (mode === 'daily') {
      const last = localStorage.getItem('pszn-daily-last')
      const yest = new Date(Date.now() - 864e5)
      const yk = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`
      const streak = last === yk ? Number(localStorage.getItem('pszn-streak') || 0) + 1 : last === todayKey() ? Number(localStorage.getItem('pszn-streak') || 1) : 1
      localStorage.setItem('pszn-streak', String(streak))
      localStorage.setItem('pszn-daily-last', todayKey())
    }
  } catch { /* storage blocked */ }
}

export function readBest(mode: Mode) {
  try {
    return Number(localStorage.getItem(mode === 'daily' ? `pszn-best-daily-${todayKey()}` : `pszn-best-${mode}`) || 0)
  } catch { return 0 }
}
export function readStreak() {
  try { return Number(localStorage.getItem('pszn-streak') || 0) } catch { return 0 }
}
