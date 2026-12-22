import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Loader2, Send } from 'lucide-react'
import { useGame } from '../game/store'
import { useShallow } from 'zustand/react/shallow'
import { callAI, offlineGrade, offlineQuestion, offlineReaction, type InterviewReply } from '../game/ai'
import type { ChatTurn } from '../game/types'
import { pick } from '../game/rng'
import { sfx } from '../game/sfx'

const MAX_Q = 4
const NAMES = ['Ananya (Eng Manager)', 'Vikram (Staff Engineer)', 'Meera (CTO)', 'Arjun (Senior SDE)', 'Kavya (Tech Lead)']

export function Cell() {
  const apps = useGame(useShallow((s) => s.apps.filter((a) => a.status === 'interview')))
  const [active, setActive] = useState<string | null>(null)
  if (active) return <Interview appId={active} onExit={() => setActive(null)} />
  return (
    <div>
      <p className="text-ink-2">Interviews happen here. The interviewer has your resume, every line of it. Being honest about a gap is fine. Bluffing is not.</p>
      {apps.length === 0 ? (
        <div className="mt-5 rounded-lg border-2 border-dashed border-ink/40 p-6 text-center">
          <p className="font-semibold">No interviews scheduled.</p>
          <p className="mt-1 text-sm text-ink-2">Apply on HireBazaar → clear the take-home in the Library → the invite lands in your inbox.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {apps.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-ink bg-[#fbf8f1] p-4">
              <div><div className="font-bold">{a.listing.role}</div><div className="text-sm text-ink-2">{a.listing.company} · {a.listing.stipend}</div></div>
              <button className="btn btn-primary" onClick={() => { if (useGame.getState().spend(2)) setActive(a.id) }}>Start interview · 2h</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Interview({ appId, onExit }: { appId: string; onExit: () => void }) {
  const app = useGame((s) => s.apps.find((a) => a.id === appId))!
  const { realSkills, padded, heat } = useGame.getState()
  const claimed = [...realSkills, ...padded]
  const [who] = useState(() => pick(Math.random, NAMES))
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(true)
  const [asked, setAsked] = useState<string[]>([])
  const [scores, setScores] = useState<{ q: number; h: number }[]>([])
  const [caught, setCaught] = useState(0)
  const [tell, setTell] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)
  const [verdict, setVerdict] = useState<{ offer: boolean; feedback: string } | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const sus = Math.min(100, Math.round(heat * 0.5 + (scores.length ? 100 - scores.reduce((a, b) => a + b.h, 0) / scores.length : 20) * 0.8 + caught * 25))
  const impression = scores.length ? Math.round(scores.reduce((a, b) => a + b.q, 0) / scores.length) : 50

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [turns, busy])

  const step = async (history: ChatTurn[]) => {
    setBusy(true)
    const nAnswers = history.filter((t) => t.who === 'you').length
    const r = await callAI<InterviewReply>('interview', { company: app.listing.company, role: app.listing.role, interviewer: who, claimed, heat, history, turn: nAnswers, maxTurns: MAX_Q }, 16000)
    let res: InterviewReply
    if (r) res = r
    else {
      const lastQ = asked[asked.length - 1] ?? ''
      const g = nAnswers ? offlineGrade(history[history.length - 1].text, lastQ.split(':')[0], padded, heat) : { quality: 50, honesty: 60, caught: false, tell: '' }
      res = { ...g, reply: nAnswers ? offlineReaction(g) : `Hi, I'm ${who.split(' ')[0]}. Let's keep it practical.`, question: nAnswers >= MAX_Q ? '' : offlineQuestion(claimed, nAnswers, padded) }
    }
    const next: ChatTurn[] = [...history, { who: 'them', text: res.reply }]
    let newCaught = caught
    if (nAnswers) {
      setScores((s) => [...s, { q: res.quality, h: res.honesty }])
      setTell(res.tell || null)
      if (res.caught) { sfx('stamp'); newCaught = caught + 1; setCaught(newCaught); setFlash(true); setTimeout(() => setFlash(false), 1400) }
    }
    const done = nAnswers >= MAX_Q || newCaught >= 2 || !res.question
    if (!done) { next.push({ who: 'them', text: res.question }); setAsked((a) => [...a, res.question]) }
    setTurns(next)
    setBusy(false)
    if (done) {
      const all = [...scores, ...(nAnswers ? [{ q: res.quality, h: res.honesty }] : [])]
      const avg = all.length ? all.reduce((a, b) => a + b.q * 0.55 + b.h * 0.45, 0) / all.length : 0
      const offer = newCaught < 2 && (res.verdict ? res.verdict === 'offer' && avg >= 45 : avg >= 58 && newCaught === 0)
      const feedback = res.feedback || (newCaught >= 2 ? 'You claimed things you could not explain. Twice.' : offer ? 'Clear, honest, practical. We would like to work with you.' : 'Not enough depth on what you claimed.')
      setTimeout(() => {
        sfx('stamp')
        setVerdict({ offer, feedback })
        useGame.getState().finishInterview(appId, offer, newCaught > 0, Math.round(avg))
      }, 900)
    }
  }

  const started = useRef(false)
  useEffect(() => { if (started.current) return; started.current = true; step([]) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    if (!answer.trim() || busy) return
    const h: ChatTurn[] = [...turns, { who: 'you', text: answer.trim() }]
    setTurns(h)
    setAnswer('')
    step(h)
  }

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_200px]">
      <div className={`flex min-h-[360px] flex-col rounded-lg border-2 border-ink bg-[#fbf8f1] ${flash ? 'shake' : ''}`}>
        <div className="flex items-center justify-between border-b-2 border-ink px-4 py-2 font-mono text-xs">
          <span>{who} · {app.listing.company}</span>
          <span>Q {Math.min(MAX_Q, turns.filter((t) => t.who === 'you').length + (verdict ? 0 : 1))}/{MAX_Q}</span>
        </div>
        <div className="max-h-[46vh] flex-1 space-y-3 overflow-y-auto p-4">
          {turns.map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={`flex ${t.who === 'you' ? 'justify-end' : ''}`}>
              <p className={`max-w-[85%] rounded-lg border-2 border-ink px-3 py-2 text-sm leading-snug ${t.who === 'you' ? 'bg-marigold/70' : 'bg-white'}`}>{t.text}</p>
            </motion.div>
          ))}
          {busy && <p className="flex items-center gap-2 font-mono text-xs text-ink-2"><Loader2 size={13} className="animate-spin" />{who.split(' ')[0]} is thinking…</p>}
          <div ref={end} />
        </div>
        {!verdict ? (
          <div className="flex gap-2 border-t-2 border-ink p-3">
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
              rows={2} placeholder="Answer like you would in the real interview. Honest gaps beat confident bluffs." className="flex-1 resize-none rounded-md border-2 border-ink bg-white p-2 text-sm" disabled={busy} />
            <button className="btn btn-primary self-end" onClick={submit} disabled={busy || !answer.trim()} aria-label="Send"><Send size={15} /></button>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="border-t-2 border-ink p-4 text-center">
            <span className={`stamp text-2xl ${verdict.offer ? 'text-ok' : 'text-danger'}`}>{verdict.offer ? 'Offer' : 'Rejected'}</span>
            <p className="mx-auto mt-3 max-w-md text-sm">{verdict.feedback}</p>
            <button className="btn mt-3" onClick={onExit}>{verdict.offer ? 'Check your inbox →' : 'Back'}</button>
          </motion.div>
        )}
      </div>
      <aside className="space-y-4">
        <div>
          <div className="flex justify-between font-mono text-[11px]"><span>LARP-O-METER</span><span>{sus}</span></div>
          <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-white"><motion.div className="h-full bg-danger" animate={{ width: `${sus}%` }} transition={{ type: 'spring', stiffness: 200, damping: 24 }} /></div>
          <p className="mt-1 text-[11px] text-ink-2">How much they think you are bluffing. Starts higher if your LARP heat is high.</p>
        </div>
        <div>
          <div className="flex justify-between font-mono text-[11px]"><span>IMPRESSION</span><span>{impression}</span></div>
          <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-white"><motion.div className="h-full bg-ok" animate={{ width: `${impression}%` }} transition={{ type: 'spring', stiffness: 200, damping: 24 }} /></div>
        </div>
        <AnimatePresence mode="wait">
          {tell && <motion.div key={tell} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-md border-2 border-dashed border-ink p-2 text-xs"><span className="label block">their face says</span>"{tell}"</motion.div>}
        </AnimatePresence>
        <AnimatePresence>
          {flash && <motion.div initial={{ opacity: 0, scale: 1.4, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -8 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className="stamp text-center text-lg text-danger">Caught LARPing</motion.div>}
        </AnimatePresence>
        <div className="font-mono text-[11px] text-ink-2">
          <div className="label mb-1">your resume says</div>
          {claimed.map((c) => <div key={c} className={padded.includes(c) ? 'text-danger' : ''}>— {c}</div>)}
        </div>
      </aside>
    </div>
  )
}
