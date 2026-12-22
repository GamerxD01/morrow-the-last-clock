const KEY = 'pszn-career'
export type Career = { offers: number; runs: number; capped: number }
export const RANKS: [number, string][] = [[0, 'Fresher'], [2, 'Shortlisted'], [5, 'Intern'], [10, 'PPO Holder'], [18, 'SDE-1'], [30, 'Senior Engineer'], [50, '10x Engineer (allegedly)']]
export function readCareer(): Career {
  try { return { offers: 0, runs: 0, capped: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { offers: 0, runs: 0, capped: 0 } }
}
export function addCareer(d: Partial<Career>) {
  const c = readCareer()
  const n = { offers: c.offers + (d.offers ?? 0), runs: c.runs + (d.runs ?? 0), capped: c.capped + (d.capped ?? 0) }
  try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* */ }
  return n
}
export function rankOf(offers: number) {
  let i = 0
  for (let k = 0; k < RANKS.length; k++) if (offers >= RANKS[k][0]) i = k
  const next = RANKS[i + 1]
  return { name: RANKS[i][1], next: next?.[1], need: next ? next[0] - offers : 0, pct: next ? ((offers - RANKS[i][0]) / (next[0] - RANKS[i][0])) * 100 : 100 }
}
