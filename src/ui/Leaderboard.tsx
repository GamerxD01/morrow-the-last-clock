import { useEffect, useState } from 'react'
import { Loader2, Trophy } from 'lucide-react'
import { fetchBoard, postScore, type Row } from '../game/board'
import type { Mode } from '../game/types'

export function Leaderboard({ mode, limit = 10, highlight, refreshKey = 0 }: { mode: Mode; limit?: number; highlight?: string; refreshKey?: number }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  useEffect(() => { let on = true; fetchBoard(mode).then((r) => { if (on) setRows(r) }); return () => { on = false } }, [mode, refreshKey])
  if (!rows) return <p className="flex items-center gap-2 font-mono text-xs text-ink-2"><Loader2 size={12} className="animate-spin" />loading board…</p>
  if (!rows.length) return <p className="font-mono text-xs text-ink-2">No scores yet{mode === 'daily' ? ' today' : ''}. First one gets bragging rights.</p>
  return (
    <ol className="space-y-1">
      {rows.slice(0, limit).map((r, i) => (
        <li key={i} className={`grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-2 text-sm ${highlight && r.name === highlight ? 'font-bold' : ''}`}>
          <span className="font-mono text-xs text-ink-2">{i === 0 ? <Trophy size={13} className="text-marigold" /> : i + 1}</span>
          <span className="truncate">{r.name} <span className="text-xs text-ink-2">· {r.title}</span></span>
          <span className="font-mono">{r.score}</span>
        </li>
      ))}
    </ol>
  )
}

export function SubmitScore({ mode, score, title, outcome, heat }: { mode: Mode; score: number; title: string; outcome: string; heat: number }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem('pszn-name') || '' } catch { return '' } })
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'fail'>('idle')
  const [k, setK] = useState(0)
  const go = async () => {
    setState('busy')
    try { localStorage.setItem('pszn-name', name) } catch { /* */ }
    const ok = await postScore({ name, score, mode, title, outcome, heat })
    setState(ok ? 'done' : 'fail')
    setK((n) => n + 1)
  }
  return (
    <div>
      {state !== 'done' && (
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder="your name / handle" className="min-w-0 flex-1 rounded-md border-2 border-ink bg-white px-3 py-2 text-sm" />
          <button className="btn btn-primary" disabled={!name.trim() || state === 'busy'} onClick={go}>{state === 'busy' ? <Loader2 size={14} className="animate-spin" /> : 'Post score'}</button>
        </div>
      )}
      {state === 'fail' && <p className="mt-1 font-mono text-xs text-danger">Leaderboard is offline right now.</p>}
      <div className="mt-3"><Leaderboard mode={mode} highlight={state === 'done' ? name : undefined} refreshKey={k} /></div>
    </div>
  )
}
