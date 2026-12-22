import { Suspense, lazy, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Flame, Loader2, RotateCcw, Share2, Skull, Sunrise } from 'lucide-react'
import { useArcade } from './state'
import { CallCard, Hud, InterviewCard, ListingCard, Pops, TouchControls } from './Overlay'
import { readBest, readStreak } from '../game/best'
import { aiStatus, callAI, onAiStatus } from '../game/ai'
import { Leaderboard, SubmitScore } from '../ui/Leaderboard'
import type { Mode } from '../game/types'
import { rankOf, readCareer } from '../game/career'

const World = lazy(() => import('./World').then((m) => ({ default: m.World })))

const MODES: { id: Mode; label: string; icon: typeof Flame; blurb: string }[] = [
  { id: 'daily', label: 'Daily Drive', icon: Sunrise, blurb: 'Same listings for everyone today. Global leaderboard, keep the streak.' },
  { id: 'classic', label: 'Endless Season', icon: Flame, blurb: '2:30 run. Fresh AI-written listings every time.' },
  { id: 'hell', label: 'Mass Hiring Hell', icon: Skull, blurb: '2:00, more ghosts, less sanity.' },
]

const RULES: [string, string][] = [
  ['Listings', 'Run into floating letters. Read fast: APPLY to real ones, call CAP on scams. Pay a scam and you lose ₹1,999.'],
  ['Ghosts', 'Recruiters who ghosted you are literally chasing you. Each touch costs sanity and your combo.'],
  ['LARP sprint', 'Hold Shift to sprint. Faster, but LARP heat rises. High heat = faster ghosts and harsher interviewers.'],
  ['Interviews', 'Good applications turn into a green beam at the Placement Cell. One AI question, 40 seconds. Honest beats bluffing.'],
  ['Chai & Library', 'Chai Tapri restores sanity. Stand in the Library circle to ship a take-home: x1.5 score.'],
]

function Rank({ offers, before }: { offers: number; before?: number }) {
  const r = rankOf(offers)
  const up = before !== undefined && rankOf(before).name !== r.name
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="label">career rank</span>
        {up && <motion.span initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} className="stamp text-xs text-ok">rank up!</motion.span>}
      </div>
      <div className="mt-1 text-xl font-bold">{r.name}</div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]"><motion.div className="h-full bg-marigold" initial={{ width: `${before !== undefined ? rankOf(before).pct : r.pct}%` }} animate={{ width: `${r.pct}%` }} transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1], delay: 0.4 }} /></div>
      <div className="mt-1 font-mono text-[11px] text-ink-2">{r.next ? `${r.need} more offer${r.need === 1 ? '' : 's'} to ${r.next}` : 'Max rank. Touch grass.'} · {offers} lifetime offers</div>
    </div>
  )
}

export function ArcadeTitle() {
  const start = useArcade((s) => s.start)
  const [, force] = useState(0)
  useEffect(() => onAiStatus(() => force((n) => n + 1)), [])
  const streak = readStreak()
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:py-12">
      <header className="flex items-center justify-between">
        <span className="label">Larpathon 2026 · a real problem, played</span>
        <span className="label hidden items-center gap-2 sm:flex"><span className={`inline-block h-2 w-2 rounded-full ${aiStatus.live ? 'bg-ok' : 'bg-mute'}`} />{aiStatus.live ? 'AI live' : 'AI warming up'}</span>
      </header>
      <section className="mt-10 grid gap-10 md:mt-14 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} className="text-[clamp(3.2rem,9vw,7.5rem)] font-extrabold leading-[0.88] tracking-[-0.04em]">
            Placement<br />SZN<span className="text-marigold">.</span>
          </motion.h1>
          <p className="mt-6 max-w-md text-lg leading-snug text-ink-2">Final year, placement season, 2 minutes 30 seconds. Grab real listings, call cap on the scams, outrun the recruiters who ghosted you, and talk your way into an offer without getting caught LARPing.</p>
          <p className="mt-3 font-mono text-sm">The more you LARP, the less you LARP.</p>
          <div className="mt-8 max-w-xs"><Rank offers={readCareer().offers} /></div>
        </div>
        <div className="space-y-3">
          {MODES.map((m, i) => {
            const Icon = m.icon
            const best = readBest(m.id)
            return (
              <motion.button key={m.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.3, ease: [0.23, 1, 0.32, 1] }} onClick={() => start(m.id)}
                className={`card lift flex w-full items-start gap-4 p-4 text-left transition-transform duration-150 active:translate-x-[2px] active:translate-y-[2px] ${m.id === 'daily' ? 'bg-marigold!' : ''}`}>
                <Icon className="mt-1 shrink-0" size={22} strokeWidth={2.2} />
                <span className="flex-1">
                  <span className="flex items-baseline justify-between gap-3"><span className="text-xl font-semibold">{m.label}</span>{best > 0 && <span className="font-mono text-xs">best {best}</span>}</span>
                  <span className="mt-1 block text-sm text-ink-2">{m.blurb}</span>
                  {m.id === 'daily' && streak > 0 && <span className="mt-1 block font-mono text-xs">🔥 {streak}-day streak</span>}
                </span>
              </motion.button>
            )
          })}
          <div className="pt-2"><div className="label mb-2">today's daily drive · top 5</div><Leaderboard mode="daily" limit={5} /></div>
        </div>
      </section>
      <section className="mt-14 grid gap-8 border-t-2 border-ink pt-6 md:grid-cols-[1fr_260px]">
        <div>
          <div className="label">how a season works</div>
          <dl className="mt-4 grid gap-x-10 gap-y-3 md:grid-cols-2">
            {RULES.map(([k, v]) => <div key={k} className="flex gap-4"><dt className="w-28 shrink-0 font-semibold">{k}</dt><dd className="text-sm leading-snug text-ink-2">{v}</dd></div>)}
          </dl>
        </div>
        <div className="font-mono text-xs leading-relaxed text-ink-2">
          <div className="label mb-2">controls</div>
          WASD / arrows · move<br />Shift · LARP sprint<br />J · apply &nbsp; K · cap<br />Phone: joystick + LARP button
        </div>
      </section>
    </main>
  )
}

export function ArcadePlay() {
  const overlay = useArcade((s) => s.overlay)
  const loading = useArcade((s) => s.deckLoading)
  const elapsed = useArcade((s) => s.elapsed)
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#f2c79a]">
      <Suspense fallback={<div className="grid h-full place-items-center font-mono text-sm"><Loader2 className="animate-spin" /></div>}>
        <World />
      </Suspense>
      <Hud />
      <AnimatePresence>
        {elapsed < 7 && !overlay && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 bottom-36 z-10 mx-auto w-fit max-w-[90%] rounded-md border-2 border-ink bg-ink px-4 py-2 text-center font-mono text-xs text-paper md:bottom-10">
            {loading ? 'AI recruiters are writing today\'s listings… ' : ''}Grab the floating letters ✉ · dodge the ghosts 👻 · hold Shift to LARP-sprint
          </motion.div>
        )}
      </AnimatePresence>
      <Pops />
      <AnimatePresence>
        {overlay?.kind === 'listing' && <ListingCard key={overlay.listing.id} listing={overlay.listing} />}
        {overlay?.kind === 'interview' && <InterviewCard key={overlay.listing.id} listing={overlay.listing} />}
        {overlay?.kind === 'call' && <CallCard key="call" />}
      </AnimatePresence>
      <TouchControls />
    </div>
  )
}

const TITLES = {
  burnout: ['Inbox Refresher Supreme', 'Sanity: Not Found'],
  broke: ['Certified Telegram Victim', 'Training Kit Collector'],
  offers: ['Actually Hired', 'Offer Letter Farmer'],
  none: ['Aspiring Aspirant', 'Professional Applicant'],
}

export function ArcadeEnd() {
  const s = useArcade()
  const [card, setCard] = useState<{ title: string; roast: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const outcome = s.endReason === 'burnout' ? 'burnout' : s.endReason === 'broke' ? 'broke' : s.offers.length ? 'offers' : 'none'
  useEffect(() => {
    let on = true
    const summary = { outcome, offerCompanies: s.offers.map((o) => o.company), score: s.score, heat: Math.round(s.heat), ...s.stats }
    callAI<{ title: string; roast: string }>('roast', { summary }).then((r) => {
      if (!on) return
      const t = TITLES[outcome]
      setCard(r ?? { title: t[Math.floor(Math.random() * t.length)], roast: outcome === 'offers' ? `${s.offers.length} offer${s.offers.length > 1 ? 's' : ''} and ${s.stats.capped} scams called out. Mummy can finally answer Sharma ji.` : s.stats.scammed ? `You paid ${s.stats.scammed} "training fee${s.stats.scammed > 1 ? 's' : ''}". HR Priya says thanks.` : s.stats.ghosted ? `Ghosted ${s.stats.ghosted} times. The recruiters were faster than your follow-ups.` : `${s.stats.applied} applications, zero offers. Placement season is a marathon and you just finished the warm-up.` })
    })
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    const text = `Placement SZN: ${s.score} pts · ${s.offers.length} offers · ${s.stats.capped} scams caught · ghosted ${s.stats.ghosted}x\n"${card?.title ?? ''}"\n${location.origin}`
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800) } } catch { /* */ }
  }
  const rows: [string, number][] = [['Applied (real)', s.stats.applied], ['Scams capped', s.stats.capped], ['Scams paid', s.stats.scammed], ['False alarms', s.stats.falseCaps], ['Ghosted', s.stats.ghosted], ['Interviews', s.stats.interviews], ['Caught LARPing', s.stats.caught], ['Best combo', s.stats.bestCombo], ['Take-homes', s.stats.shipped], ['Chai', s.stats.chai]]

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'r' && (e.target as HTMLElement)?.tagName !== 'INPUT') s.start(s.mode) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [s])

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[1.1fr_1fr] md:py-14">
      <section>
        <div className="label">{MODES.find((m) => m.id === s.mode)?.label} · season over</div>
        <motion.div initial={{ scale: 1.6, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
          className={`stamp mt-6 text-5xl md:text-6xl ${s.offers.length ? 'text-ok' : 'text-danger'}`}>
          {s.endReason === 'burnout' ? 'Burnt out' : s.endReason === 'broke' ? 'Scammed broke' : s.offers.length ? `${s.offers.length}× Hired` : 'Unplaced'}
        </motion.div>
        {s.offers.length > 0 && <p className="mt-6 text-lg">Offers from <b>{s.offers.map((o) => o.company).join(', ')}</b>.</p>}
        <div className="mt-8 min-h-28">
          {card ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="text-4xl font-extrabold leading-none tracking-tight">{card.title}</h2>
              <p className="mt-3 max-w-md text-lg leading-snug text-ink-2">{card.roast}</p>
            </motion.div>
          ) : <p className="flex items-center gap-2 font-mono text-sm text-ink-2"><Loader2 size={14} className="animate-spin" />writing your season review…</p>}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary text-sm" onClick={() => s.start(s.mode)}><RotateCcw size={15} />One more season <span className="opacity-60">[R]</span></button>
          <button className="btn" onClick={share}><Share2 size={15} />{copied ? 'Copied!' : 'Share'}</button>
          <button className="btn btn-ghost" onClick={() => useArcade.setState({ phase: 'title' })}>Modes</button>
        </div>
      </section>
      <aside className="card lift h-fit p-5">
        <div className="flex items-baseline justify-between"><span className="label">score</span><span className="font-mono text-5xl font-semibold">{s.score}</span></div>
        {readBest(s.mode) <= s.score && s.score > 0 && <div className="mt-1 text-right font-mono text-xs text-ok">new personal best</div>}
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 border-t-2 border-ink pt-4 text-sm">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd className="font-mono">{v}</dd></div>)}
        </dl>
        <div className="mt-5 border-t-2 border-ink pt-4"><Rank offers={readCareer().offers} before={s.careerBefore} /></div>
        {s.mode === 'daily' && <p className="mt-3 font-mono text-xs">🔥 daily streak {readStreak()} · new listings tomorrow</p>}
        <div className="mt-5 border-t-2 border-ink pt-4">
          <div className="label mb-2">{s.mode === 'daily' ? "today's leaderboard" : 'all-time leaderboard'}</div>
          <SubmitScore mode={s.mode} score={s.score} title={card?.title ?? ''} outcome={outcome} heat={Math.round(s.heat)} />
        </div>
      </aside>
    </main>
  )
}
