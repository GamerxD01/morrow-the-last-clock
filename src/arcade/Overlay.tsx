import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Brain, Flame, IndianRupee, Loader2, Send, ShieldAlert, Timer, Volume2, VolumeX, Zap } from 'lucide-react'
import { useArcade } from './state'
import { input } from './input'
import { callAI, offlineGrade, offlineQuestion, type InterviewReply } from '../game/ai'
import { isMuted, setMuted, sfx } from '../game/sfx'
import type { Listing } from '../game/types'
import { FAMILY_CALLS } from '../game/content'
import { classById } from '../dungeon/classes'

const fmt = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`

function Bar({ v, color }: { v: number; color: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]">
      <motion.div className="h-full" style={{ background: color }} animate={{ width: `${Math.max(0, Math.min(100, v))}%` }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} />
    </div>
  )
}

export function Hud() {
  const s = useArcade()
  const [, f] = useState(0)
  const mult = (s.elapsed < s.multUntil ? 1.5 : 1) * (1 + Math.min(s.combo, 10) * 0.25)
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 p-3 md:p-4">
      <div className="card lift pointer-events-auto flex items-center gap-4 px-4 py-2.5">
        <div>
          <div className="label flex items-center gap-1"><Timer size={11} />season</div>
          <div className={`font-mono text-3xl font-semibold leading-none ${s.time < 20 ? 'text-danger' : ''}`}>{fmt(s.time)}</div>
        </div>
        <div>
          <div className="label">score</div>
          <motion.div key={s.score} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} className="font-mono text-3xl font-semibold leading-none">{s.score}</motion.div>
        </div>
        <AnimatePresence>
          {mult > 1 && (
            <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="stamp text-sm text-marigold" style={{ transform: 'rotate(-6deg)' }}>
              x{mult.toFixed(2).replace(/\.?0+$/, '')}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="card lift pointer-events-auto w-[min(360px,100%)] space-y-2 px-4 py-2.5">
        <div className="grid grid-cols-[86px_1fr_34px] items-center gap-2 font-mono text-[11px]"><span className="flex items-center gap-1"><Brain size={12} />SANITY</span><Bar v={s.sanity} color={s.sanity < 30 ? 'var(--color-danger)' : 'var(--color-ok)'} /><span className="text-right">{Math.round(s.sanity)}</span></div>
        <div className="grid grid-cols-[86px_1fr_34px] items-center gap-2 font-mono text-[11px]"><span className="flex items-center gap-1"><Flame size={12} />LARP HEAT</span><Bar v={s.heat} color="var(--color-danger)" /><span className="text-right">{Math.round(s.heat)}</span></div>
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="flex items-center gap-1"><IndianRupee size={12} />{s.cash.toLocaleString('en-IN')}</span>
          <span>combo {s.combo}</span>
          <span className={s.offers.length ? 'font-bold text-ok' : ''}>{s.offers.length} offer{s.offers.length === 1 ? '' : 's'}</span>
          <button className="rounded p-0.5 hover:bg-ink/10" aria-label="Toggle sound" onClick={() => { setMuted(!isMuted()); f((n) => n + 1) }}>{isMuted() ? <VolumeX size={13} /> : <Volume2 size={13} />}</button>
        </div>
        {s.referral && <div className="font-mono text-[11px] font-bold text-[#a87700]">★ referral ready: next real application = instant interview</div>}
        {s.pending.length > 0 && <div className="font-mono text-[11px] text-ink-2">{s.pending.length} application{s.pending.length > 1 ? 's' : ''} pending…</div>}
      </div>
    </div>
  )
}

export function Pops() {
  const pops = useArcade((s) => s.pops)
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-28 z-20 flex flex-col items-center gap-2 px-3 md:bottom-8">
      <AnimatePresence initial={false}>
        {pops.map((p) => (
          <motion.div key={p.id} layout initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className={`max-w-md rounded-md border-2 border-ink px-3 py-2 text-center font-mono text-xs shadow-[3px_3px_0_#17181c] ${p.tone === 'good' ? 'bg-ok text-paper' : p.tone === 'bad' ? 'bg-danger text-paper' : 'bg-[#fbf8f1]'}`}>
            {p.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

const DECIDE_SECONDS = 6

export function ListingCard({ listing }: { listing: Listing }) {
  const decide = useArcade((s) => s.decide)
  const [left, setLeft] = useState(DECIDE_SECONDS)
  const done = useRef(false)
  const choose = (c: 'apply' | 'cap' | 'timeout') => { if (done.current) return; done.current = true; decide(listing, c) }
  useEffect(() => {
    const start = performance.now()
    const iv = setInterval(() => {
      const l = DECIDE_SECONDS - (performance.now() - start) / 1000
      setLeft(l)
      if (l <= 0) { clearInterval(iv); choose('timeout') }
    }, 50)
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'j' || k === '1' || k === 'enter') choose('apply')
      if (k === 'k' || k === '2' || k === 'c') choose('cap')
    }
    window.addEventListener('keydown', key)
    return () => { clearInterval(iv); window.removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.div className="absolute inset-0 z-30 grid place-items-center bg-ink/35 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
      <motion.article initial={{ y: 30, rotate: -3, scale: 0.92 }} animate={{ y: 0, rotate: 0, scale: 1 }} exit={{ y: -20, scale: 0.95, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }} className="card lift w-full max-w-md overflow-hidden">
        <div className="h-1.5 bg-ink/10"><div className="h-full bg-danger transition-[width] duration-75 ease-linear" style={{ width: `${(left / DECIDE_SECONDS) * 100}%` }} /></div>
        <div className="p-5">
          <div className="label">new listing · real or scam?</div>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <h3 className="text-2xl font-extrabold leading-tight tracking-tight">{listing.role}</h3>
            <span className="shrink-0 font-mono text-sm font-semibold">{listing.stipend}</span>
          </div>
          <div className="text-sm">{listing.company} · <span className="text-ink-2">{listing.location}</span></div>
          <p className="mt-3 text-sm leading-snug">{listing.blurb}</p>
          <div className="mt-3 space-y-0.5 font-mono text-[11px] text-ink-2"><div>contact: {listing.contact}</div><div>apply via: {listing.applyVia}</div></div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button className="btn btn-primary py-3 text-sm" onClick={() => choose('apply')}>APPLY <span className="opacity-60">[J]</span></button>
            <button className="btn py-3 text-sm" onClick={() => choose('cap')}><ShieldAlert size={15} />CAP <span className="opacity-60">[K]</span></button>
          </div>
        </div>
      </motion.article>
    </motion.div>
  )
}

const NAMES = ['Ananya (Eng Manager)', 'Vikram (Staff Engineer)', 'Meera (CTO)', 'Arjun (Senior SDE)', 'Kavya (Tech Lead)']
const ANSWER_SECONDS = 40

export function InterviewCard({ listing }: { listing: Listing }) {
  const done = useArcade((s) => s.interviewDone)
  const heat = useArcade.getState().heat
  const [who] = useState(() => NAMES[Math.floor(Math.random() * NAMES.length)])
  const clsClaims = classById(useArcade.getState().cls).claims
  const [claimed] = useState(() => [...clsClaims])
  const [q, setQ] = useState<{ reply: string; question: string } | null>(null)
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(ANSWER_SECONDS)
  const [result, setResult] = useState<(InterviewReply & { offer: boolean }) | null>(null)
  const started = useRef(false)
  const sent = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    ;(async () => {
      const r = await callAI<InterviewReply>('interview', { company: listing.company, role: listing.role, interviewer: who, claimed, heat, history: [], turn: 0, maxTurns: 1 }, 12000)
      setQ(r?.question ? { reply: r.reply, question: r.question } : { reply: `Hi, I'm ${who.split(' ')[0]}. One question, make it count.`, question: offlineQuestion(claimed, Math.floor(Math.random() * 3), heat > 50 ? [claimed[2]] : []) })
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!q || result) return
    const start = performance.now()
    const iv = setInterval(() => {
      const l = ANSWER_SECONDS - (performance.now() - start) / 1000
      setLeft(l)
      if (l <= 0) { clearInterval(iv); submit(true) }
    }, 100)
    return () => clearInterval(iv)
  }, [q, result]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (timeout = false) => {
    if (sent.current || !q) return
    sent.current = true
    setBusy(true)
    const text = timeout && !answer.trim() ? '(silence)' : answer.trim() || '(silence)'
    const history = [{ who: 'them', text: q.question }, { who: 'you', text }]
    const r = await callAI<InterviewReply>('interview', { company: listing.company, role: listing.role, interviewer: who, claimed, heat, history, turn: 1, maxTurns: 1 }, 14000)
    let res: InterviewReply
    if (r) res = r
    else {
      const g = offlineGrade(text, q.question.split(':')[0], heat > 50 ? [claimed[2]] : [], heat)
      res = { ...g, reply: '', question: '', verdict: g.quality * 0.55 + g.honesty * 0.45 >= 55 && !g.caught ? 'offer' : 'reject', feedback: g.tell }
    }
    const bar = 50 + heat / 5 // high LARP heat = they need a better answer
    const avg = res.quality * 0.55 + res.honesty * 0.45
    const offer = !res.caught && text !== '(silence)' && (res.verdict === 'offer' ? avg >= bar - 8 : avg >= bar + 5)
    sfx('stamp')
    setBusy(false)
    setResult({ ...res, offer })
  }

  return (
    <motion.div className="absolute inset-0 z-30 grid place-items-center bg-ink/45 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section initial={{ y: 24, scale: 0.96 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }} className="card lift w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-ink bg-paper-2 px-5 py-3">
          <div><div className="label">interview · {listing.company}</div><div className="text-lg font-bold">{who}</div></div>
          {!result && q && <span className={`font-mono text-2xl ${left < 10 ? 'text-danger' : ''}`}>{Math.ceil(Math.max(0, left))}s</span>}
        </div>
        <div className="p-5">
          <div className="mb-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="text-ink-2">your resume claims:</span>
            {claimed.map((c) => <span key={c} className="rounded border border-ink px-1.5">{c}</span>)}
            {heat > 40 && <span className="text-danger">· LARP heat {Math.round(heat)}: they'll dig harder</span>}
          </div>
          {!q ? <p className="flex items-center gap-2 font-mono text-sm text-ink-2"><Loader2 size={14} className="animate-spin" />{who.split(' ')[0]} is reading your resume…</p> : (
            <>
              {q.reply && <p className="text-sm text-ink-2">{q.reply}</p>}
              <p className="mt-2 text-lg font-semibold leading-snug">{q.question}</p>
              {!result ? (
                <>
                  <textarea autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
                    rows={3} disabled={busy} placeholder="Answer for real. Admitting a gap beats bluffing." className="mt-3 w-full resize-none rounded-md border-2 border-ink bg-white p-3 text-sm" />
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] text-ink-2">Enter to send</span>
                    <button className="btn btn-primary" disabled={busy || !answer.trim()} onClick={() => submit()}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}Answer</button>
                  </div>
                </>
              ) : (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-center">
                  <motion.span initial={{ scale: 1.8, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}
                    className={`stamp text-3xl ${result.offer ? 'text-ok' : 'text-danger'}`}>{result.offer ? 'Offer!' : result.caught ? 'Caught LARPing' : 'Rejected'}</motion.span>
                  <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs"><div>quality {result.quality}</div><div>honesty {result.honesty}</div></div>
                  {(result.feedback || result.tell) && <p className="mx-auto mt-2 max-w-sm text-sm italic">"{result.feedback || result.tell}"</p>}
                  <button className="btn btn-primary mt-4" onClick={() => done(listing, result.offer, result.caught)}>Back to campus</button>
                </motion.div>
              )}
            </>
          )}
        </div>
      </motion.section>
    </motion.div>
  )
}

export function TouchControls() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0, on: false })
  const move = (e: React.PointerEvent) => {
    if (!base.current) return
    const r = base.current.getBoundingClientRect()
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    const l = Math.hypot(x, y)
    if (l > 1) { x /= l; y /= l }
    input.x = x; input.y = y
    setKnob({ x, y, on: true })
  }
  const end = () => { input.x = 0; input.y = 0; setKnob({ x: 0, y: 0, on: false }) }
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5 md:hidden">
      <div ref={base} onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => knob.on && move(e)} onPointerUp={end} onPointerCancel={end}
        className="relative h-32 w-32 touch-none rounded-full border-2 border-ink bg-paper/70">
        <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2 border-ink bg-marigold" style={{ transform: `translate(calc(-50% + ${knob.x * 40}px), calc(-50% + ${knob.y * 40}px))` }} />
      </div>
      <div className="flex items-end gap-3">
      <button onPointerDown={() => { (input as { attack?: boolean }).attack = true }}
        className="grid h-20 w-20 touch-none place-items-center rounded-full border-2 border-ink bg-marigold font-mono text-xs font-bold text-ink shadow-[3px_3px_0_#17181c] active:scale-95">⚔<br />HIT</button>
      <button onPointerDown={() => { input.sprint = true }} onPointerUp={() => { input.sprint = false }} onPointerCancel={() => { input.sprint = false }}
        className="grid h-20 w-20 touch-none place-items-center rounded-full border-2 border-ink bg-danger font-mono text-xs font-bold text-paper shadow-[3px_3px_0_#17181c] active:scale-95">
        <Zap size={18} />LARP
      </button>
      </div>
    </div>
  )
}

const CALL_CHOICES = [
  { k: '1', text: 'Honest: "Still trying, it\'s a tough season."', sanity: -4, heat: 0, note: 'Honest call. Mummy said "koi baat nahi". -4 sanity' },
  { k: '2', text: 'LARP: "3 offers in hand, choosing one."', sanity: 6, heat: 25, note: 'LARPed to Mummy. +6 sanity, +25 LARP heat. Party expected.' },
  { k: '3', text: 'Dodge: "Network issue… hello? Hello?"', sanity: -12, heat: 0, note: 'They called back twice. -12 sanity' },
]
const CALL_SECONDS = 6

export function CallCard() {
  const family = useArcade((s) => s.family)
  const [call] = useState(() => FAMILY_CALLS[Math.floor(Math.random() * FAMILY_CALLS.length)])
  const [left, setLeft] = useState(CALL_SECONDS)
  const done = useRef(false)
  const choose = (i: number) => { if (done.current) return; done.current = true; const c = CALL_CHOICES[i]; family(c.sanity, c.heat, c.note) }
  useEffect(() => {
    sfx('ring')
    const ring = setInterval(() => sfx('ring'), 1400)
    const start = performance.now()
    const iv = setInterval(() => { const l = CALL_SECONDS - (performance.now() - start) / 1000; setLeft(l); if (l <= 0) choose(2) }, 60)
    const key = (e: KeyboardEvent) => { if (!e.repeat && ['1', '2', '3'].includes(e.key)) choose(Number(e.key) - 1) }
    window.addEventListener('keydown', key)
    return () => { clearInterval(ring); clearInterval(iv); window.removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.div className="absolute inset-0 z-30 grid place-items-center bg-ink/35 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ y: 40, rotate: 3 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }} className="card lift w-full max-w-sm overflow-hidden">
        <div className="h-1.5 bg-ink/10"><div className="h-full bg-ok transition-[width] duration-75 ease-linear" style={{ width: `${(left / CALL_SECONDS) * 100}%` }} /></div>
        <div className="p-5">
          <div className="flex items-center gap-3">
            <motion.div animate={{ rotate: [0, -14, 14, -10, 10, 0] }} transition={{ repeat: Infinity, duration: 0.8, repeatDelay: 0.3 }} className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-ok text-lg">📞</motion.div>
            <div><div className="label">incoming call</div><div className="text-xl font-bold">{call.who}</div></div>
          </div>
          <p className="mt-3 text-lg leading-snug">"{call.line}"</p>
          <div className="mt-4 space-y-2">
            {CALL_CHOICES.map((c, i) => <button key={c.k} className="btn w-full justify-start text-left" onClick={() => choose(i)}><span className="opacity-60">[{c.k}]</span>{c.text}</button>)}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
