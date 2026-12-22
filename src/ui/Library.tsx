import { useState } from 'react'
import { motion } from 'motion/react'
import { Clock, Loader2 } from 'lucide-react'
import { useGame } from '../game/store'
import { useShallow } from 'zustand/react/shallow'
import { TAKEHOME_BUDGET, TASK_CARDS, scoreTakeHome } from '../game/content'
import { callAI } from '../game/ai'

export function Library() {
  const apps = useGame(useShallow((s) => s.apps.filter((a) => a.status === 'oa')))
  const [active, setActive] = useState<string | null>(null)
  if (active) return <TakeHome appId={active} onExit={() => setActive(null)} />
  return (
    <div>
      <p className="text-ink-2">Take-home assignments. You get {TAKEHOME_BUDGET} hours. Reviewers grade a few specific things. Read the listing, guess what they care about, and ship that.</p>
      {apps.length === 0 ? (
        <div className="mt-5 rounded-lg border-2 border-dashed border-ink/40 p-6 text-center">
          <p className="font-semibold">No take-homes right now.</p>
          <p className="mt-1 text-sm text-ink-2">They arrive by mail after an application goes through. The library is still a good place to cry quietly.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {apps.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-ink bg-[#fbf8f1] p-4">
              <div><div className="font-bold">{a.listing.company}</div><div className="text-sm text-ink-2">{a.listing.role}</div></div>
              <button className="btn btn-primary" onClick={() => setActive(a.id)}>Open assignment</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TakeHome({ appId, onExit }: { appId: string; onExit: () => void }) {
  const app = useGame((s) => s.apps.find((a) => a.id === appId))!
  const hour = useGame((s) => s.hour)
  const [chosen, setChosen] = useState<string[]>([])
  const [result, setResult] = useState<{ score: number; notes: string[]; comment?: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const used = TASK_CARDS.filter((c) => chosen.includes(c.id)).reduce((a, c) => a + c.hours, 0)
  const left = 24 - hour

  const toggle = (id: string, h: number) => {
    if (result) return
    if (chosen.includes(id)) setChosen(chosen.filter((x) => x !== id))
    else if (used + h <= TAKEHOME_BUDGET) setChosen([...chosen, id])
  }
  const submit = async () => {
    if (used > left) { useGame.getState().toast('Not enough hours left today.', 'bad'); return }
    const r = scoreTakeHome(chosen, app.listing.priorities)
    setBusy(true)
    const review = await callAI<{ comment: string }>('review', { company: app.listing.company, role: app.listing.role, chosen: TASK_CARDS.filter((c) => chosen.includes(c.id)).map((c) => c.title), priorities: app.listing.priorities, score: r.score })
    setBusy(false)
    setResult({ ...r, comment: review?.comment })
    useGame.getState().finishTakeHome(appId, r.score, Math.max(1, used))
  }

  return (
    <div>
      <div className="rounded-lg border-2 border-ink bg-white p-4">
        <div className="label">assignment brief · {app.listing.company}</div>
        <p className="mt-1 text-sm">{app.listing.blurb}</p>
        <p className="mt-2 font-mono text-[11px] text-ink-2">Build a small {app.listing.role.toLowerCase().replace('intern', '').trim()} feature. Submission via GitHub link.</p>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="label">spend your hours</span>
        <span className="flex items-center gap-1 font-mono text-sm"><Clock size={14} />{used}/{TAKEHOME_BUDGET}h</span>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {TASK_CARDS.map((c) => {
          const on = chosen.includes(c.id)
          const can = on || used + c.hours <= TAKEHOME_BUDGET
          return (
            <button key={c.id} onClick={() => toggle(c.id, c.hours)} disabled={!!result || !can}
              className={`flex items-start justify-between gap-3 rounded-lg border-2 p-3 text-left transition-[transform,background,opacity] duration-150 active:scale-[0.98] ${on ? 'border-ink bg-marigold/70' : 'border-ink/60 bg-[#fbf8f1]'} ${!can ? 'opacity-40' : ''}`}>
              <span><span className="block text-sm font-semibold leading-tight">{c.title}</span><span className="text-xs text-ink-2">{c.note}</span></span>
              <span className="shrink-0 font-mono text-xs">{c.hours}h</span>
            </button>
          )
        })}
      </div>
      {!result ? (
        <button className="btn btn-primary mt-4" disabled={!chosen.length || busy} onClick={submit}>{busy && <Loader2 size={14} className="animate-spin" />}Submit take-home</button>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-lg border-2 border-ink bg-white p-4">
          <div className="flex items-center gap-3">
            <span className={`stamp text-lg ${result.score >= 60 ? 'text-ok' : 'text-danger'}`}>{result.score}/100</span>
            <span className="text-sm">{result.score >= 60 ? 'Likely an interview invite tomorrow.' : 'Probably not making the cut.'}</span>
          </div>
          {result.comment && <p className="mt-3 border-l-4 border-ink pl-3 text-sm italic">"{result.comment}" <span className="not-italic text-ink-2">— PR review</span></p>}
          <ul className="mt-3 space-y-1 text-sm">{result.notes.map((n) => <li key={n}>· {n}</li>)}</ul>
          <button className="btn mt-4" onClick={onExit}>Done</button>
        </motion.div>
      )}
    </div>
  )
}
