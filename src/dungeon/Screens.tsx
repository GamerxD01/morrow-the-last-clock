import { Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Canvas } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import { Flame, Loader2, RotateCcw, Share2, Skull, Sunrise } from 'lucide-react'
import { useArcade } from '../arcade/state'
import { CallCard, Hud, InterviewCard, ListingCard, Pops, TouchControls } from '../arcade/Overlay'
import { DungeonWorld, preloadDungeon } from './Game'
import { Character, Prop } from './Character'
import { CLASSES, classById, type ClassId } from './classes'
import { readBest, readStreak } from '../game/best'
import { rankOf, readCareer } from '../game/career'
import { aiStatus, callAI, onAiStatus } from '../game/ai'
import { Leaderboard, SubmitScore } from '../ui/Leaderboard'
import type { Mode } from '../game/types'

const MODES: { id: Mode; label: string; icon: typeof Flame; blurb: string }[] = [
  { id: 'daily', label: 'Daily Dungeon', icon: Sunrise, blurb: 'Same listings for everyone today. Global leaderboard + streak.' },
  { id: 'classic', label: 'Endless Season', icon: Flame, blurb: '2:30 run. Fresh AI-written listings every time.' },
  { id: 'hell', label: 'Mass Hiring Hell', icon: Skull, blurb: '2:00. More ghosters, less sanity.' },
]

const RULES: [string, string][] = [
  ['Ghosters', 'Skeleton recruiters who ghost you. Hit them (Space / click). They drop listing scrolls.'],
  ['Scrolls', 'Every scroll is a real-or-scam listing written by AI. APPLY to real ones, CAP the scams. 6 seconds.'],
  ['Vibe check', 'Good applications unlock the gate. The Skeleton Mage asks one brainrot question. Tap an answer: max aura, zero cap. Fake flex = Caught Capping.'],
  ['Side quests', 'Rohan bhaiya refers you after you cap 3 scams. Ship a take-home in the Library for x1.5. Chai restores sanity.'],
  ['LARP heat', 'Hold Shift to sprint. Fast, but heat rises: faster ghosters and harsher interviews.'],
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

export function DungeonTitle() {
  const pick = useArcade((s) => s.pickClass)
  const [, force] = useState(0)
  useEffect(() => { preloadDungeon(); return onAiStatus(() => force((n) => n + 1)) }, [])
  const streak = readStreak()
  return (
    <main className="min-h-full bg-night text-parchment">
      <div className="mx-auto max-w-6xl px-5 py-8 md:py-12">
        <header className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70">Larpathon 2026 · placement season, played</span>
          <span className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70 sm:flex"><span className={`inline-block h-2 w-2 rounded-full ${aiStatus.live ? 'bg-ok' : 'bg-mute'}`} />{aiStatus.live ? 'AI live' : 'AI warming up'}</span>
        </header>
        <section className="mt-10 grid gap-10 md:mt-14 md:grid-cols-[1.2fr_1fr] md:items-end">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} className="text-[clamp(3.2rem,9vw,7.2rem)] font-extrabold leading-[0.86] tracking-[-0.04em]">
              LARP<br />Dungeon<span className="text-marigold">.</span>
            </motion.h1>
            <p className="mt-6 max-w-md text-lg leading-snug text-parchment/80">
              Placement season is a dungeon. Pick the role you're going to LARP as, fight the recruiters who ghosted you, read every listing scroll for scams, and survive the Skeleton Mage's vibe check without getting caught capping.
            </p>
            <p className="mt-3 font-mono text-sm text-marigold">The more you LARP, the less you LARP.</p>
            <div className="card mt-8 max-w-xs p-4 text-ink"><Rank offers={readCareer().offers} /></div>
          </div>
          <div className="space-y-3">
            {MODES.map((m, i) => {
              const Icon = m.icon
              const best = readBest(m.id)
              return (
                <motion.button key={m.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.3, ease: [0.23, 1, 0.32, 1] }} onClick={() => pick(m.id)}
                  className={`card lift flex w-full items-start gap-4 p-4 text-left text-ink transition-transform duration-150 active:translate-x-[2px] active:translate-y-[2px] ${m.id === 'daily' ? 'bg-marigold!' : ''}`}>
                  <Icon className="mt-1 shrink-0" size={22} strokeWidth={2.2} />
                  <span className="flex-1">
                    <span className="flex items-baseline justify-between gap-3"><span className="text-xl font-semibold">{m.label}</span>{best > 0 && <span className="font-mono text-xs">best {best}</span>}</span>
                    <span className="mt-1 block text-sm text-ink-2">{m.blurb}</span>
                    {m.id === 'daily' && streak > 0 && <span className="mt-1 block font-mono text-xs">🔥 {streak}-day streak</span>}
                  </span>
                </motion.button>
              )
            })}
            <div className="card p-4 text-ink"><div className="label mb-2">today's daily dungeon · top 5</div><Leaderboard mode="daily" limit={5} /></div>
          </div>
        </section>
        <section className="mt-14 grid gap-8 border-t-2 border-parchment/30 pt-6 md:grid-cols-[1fr_240px]">
          <dl className="grid gap-x-10 gap-y-3 md:grid-cols-2">
            {RULES.map(([k, v]) => <div key={k} className="flex gap-4"><dt className="w-24 shrink-0 font-semibold text-marigold">{k}</dt><dd className="text-sm leading-snug text-parchment/75">{v}</dd></div>)}
          </dl>
          <div className="font-mono text-xs leading-relaxed text-parchment/70">
            <div className="mb-2 uppercase tracking-[0.14em]">controls</div>
            WASD · move<br />Space / click · attack<br />Shift · LARP sprint<br />J apply · K cap<br />Phone: joystick + buttons
          </div>
        </section>
      </div>
    </main>
  )
}

function ClassStage({ sel }: { sel: ClassId }) {
  return (
    <Canvas shadows dpr={[1, 1.6]} camera={{ fov: 32, position: [0, 3.2, 11] }} onCreated={({ camera }) => camera.lookAt(0, 1.2, 0)}>
      <color attach="background" args={['#120f17']} />
      <ambientLight intensity={0.6} color="#a99cff" />
      <spotLight castShadow position={[0, 9, 5]} angle={0.7} penumbra={0.6} intensity={140} color="#ffd9b0" />
      <pointLight position={[-5, 2.5, 2]} color="#ff9a3c" intensity={20} distance={12} />
      <pointLight position={[5, 2.5, 2]} color="#ff9a3c" intensity={20} distance={12} />
      <Suspense fallback={null}>
        {[-1, 0, 1].map((i) => <Prop key={i} name="floor_tile_large" position={[i * 4, 0, 0]} />)}
        {CLASSES.map((c, i) => (
          <group key={c.id} position={[(i - 1.5) * 2.3, 0, sel === c.id ? 0.8 : 0]} rotation={[0, sel === c.id ? 0 : (i - 1.5) * -0.25, 0]}>
            <Character name={c.char} anim={sel === c.id ? 'Cheer' : 'Idle'} />
          </group>
        ))}
      </Suspense>
    </Canvas>
  )
}

export function ClassSelect() {
  const { setClass, start, mode, cls } = useArcade()
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const i = ['1', '2', '3', '4'].indexOf(e.key)
      if (i >= 0) setClass(CLASSES[i].id)
      if (e.key === 'Enter') start(mode)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [mode, setClass, start])
  const c = classById(cls)
  return (
    <main className="flex min-h-full flex-col bg-night text-parchment">
      <div className="h-[46vh] min-h-72 w-full"><ClassStage sel={cls} /></div>
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 pb-10">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70">choose who you'll LARP as · the skeleton interviewer will vibe-check it</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {CLASSES.map((k, i) => (
            <button key={k.id} onClick={() => setClass(k.id)} className={`card p-4 text-left text-ink transition-transform duration-150 active:scale-[0.98] ${cls === k.id ? 'lift -translate-y-1 bg-marigold!' : 'opacity-85'}`}>
              <div className="flex items-baseline justify-between"><span className="text-lg font-bold leading-tight">{k.title}</span><span className="font-mono text-[11px] opacity-60">[{i + 1}]</span></div>
              <div className="mt-1 text-xs text-ink-2">{k.blurb}</div>
              <div className="mt-3 flex flex-wrap gap-1">{k.claims.map((s) => <span key={s} className="rounded border border-ink px-1.5 font-mono text-[10px]">{s}</span>)}</div>
              <div className="mt-3 grid grid-cols-3 gap-1 font-mono text-[10px] text-ink-2"><span>hp {k.hp}</span><span>dmg {k.dmg}</span><span>{k.ranged ? 'ranged' : 'melee'}</span></div>
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button className="btn btn-primary px-6 py-3 text-sm" onClick={() => start(mode)}>Enter the dungeon as {c.title} <span className="opacity-60">[Enter]</span></button>
          <button className="btn btn-ghost text-parchment" onClick={() => useArcade.setState({ phase: 'title' })}>Back</button>
        </div>
      </div>
    </main>
  )
}

function Loading() {
  const { active, progress } = useProgress()
  return (
    <AnimatePresence>
      {active && (
        <motion.div exit={{ opacity: 0 }} className="absolute inset-0 z-40 grid place-items-center bg-night text-parchment">
          <div className="w-64 text-center font-mono text-xs">
            <div className="mb-2 uppercase tracking-[0.14em]">lighting the torches…</div>
            <div className="h-2 overflow-hidden rounded-full border-2 border-parchment/60"><div className="h-full bg-marigold transition-[width]" style={{ width: `${progress}%` }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function DungeonPlay() {
  const overlay = useArcade((s) => s.overlay)
  const elapsed = useArcade((s) => s.elapsed)
  const loading = useArcade((s) => s.deckLoading)
  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <DungeonWorld />
      <Hud />
      <AnimatePresence>
        {elapsed < 8 && !overlay && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 bottom-36 z-10 mx-auto w-fit max-w-[92%] rounded-md border-2 border-parchment/40 bg-ink px-4 py-2 text-center font-mono text-xs text-paper md:bottom-10">
            {loading ? 'AI recruiters are writing listings… ' : ''}Hit the skeleton ghosters (Space/click) · grab scrolls · real or scam?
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
      <Loading />
    </div>
  )
}

const TITLES = {
  burnout: ['Inbox Refresher Supreme', 'Sanity: Not Found'],
  broke: ['Certified Telegram Victim', 'Training Kit Collector'],
  offers: ['Actually Hired', 'Offer Letter Farmer'],
  none: ['Aspiring Aspirant', 'Professional Applicant'],
}

export function DungeonEnd() {
  const s = useArcade()
  const c = classById(s.cls)
  const [card, setCard] = useState<{ title: string; roast: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const outcome = s.endReason === 'burnout' ? 'burnout' : s.endReason === 'broke' ? 'broke' : s.offers.length ? 'offers' : 'none'
  useEffect(() => {
    let on = true
    const summary = { outcome, larpedAs: c.title, offerCompanies: s.offers.map((o) => o.company), score: s.score, heat: Math.round(s.heat), skeletonsDefeated: s.kills, ...s.stats }
    callAI<{ title: string; roast: string }>('roast', { summary }).then((r) => {
      if (!on) return
      const t = TITLES[outcome]
      setCard(r ?? { title: t[Math.floor(Math.random() * t.length)], roast: outcome === 'offers' ? `LARPed as a ${c.title} and still got ${s.offers.length} offer${s.offers.length > 1 ? 's' : ''}. Mummy can finally answer Sharma ji.` : s.stats.scammed ? `You paid ${s.stats.scammed} "training fee${s.stats.scammed > 1 ? 's' : ''}". HR Priya says thanks.` : `${s.kills} ghosters defeated, zero offers. The dungeon always wins the first season.` })
    })
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'r' && (e.target as HTMLElement)?.tagName !== 'INPUT') s.start(s.mode) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [s])
  const share = async () => {
    const text = `LARP Dungeon: ${s.score} pts as ${c.title} · ${s.offers.length} offers · ${s.stats.capped} scams capped · ${s.kills} ghosters down\n"${card?.title ?? ''}"\n${location.origin}`
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800) } } catch { /* */ }
  }
  const rows: [string, number][] = [['Ghosters defeated', s.kills], ['Applied (real)', s.stats.applied], ['Scams capped', s.stats.capped], ['Scams paid', s.stats.scammed], ['False alarms', s.stats.falseCaps], ['Hits taken', s.stats.ghosted], ['Interviews', s.stats.interviews], ['Caught LARPing', s.stats.caught], ['Best combo', s.stats.bestCombo], ['Take-homes', s.stats.shipped]]
  return (
    <main className="min-h-full bg-night text-parchment">
      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[1.1fr_1fr] md:py-14">
        <section>
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70">{MODES.find((m) => m.id === s.mode)?.label} · LARPed as {c.title}</div>
          <motion.div initial={{ scale: 1.6, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
            className={`stamp mt-6 text-5xl md:text-6xl ${s.offers.length ? 'text-[#4fd18b]' : 'text-danger'}`}>
            {s.endReason === 'burnout' ? 'Burnt out' : s.endReason === 'broke' ? 'Scammed broke' : s.offers.length ? `${s.offers.length}× Hired` : 'Unplaced'}
          </motion.div>
          {s.offers.length > 0 && <p className="mt-6 text-lg">Offers from <b className="text-marigold">{s.offers.map((o) => o.company).join(', ')}</b>.</p>}
          <div className="mt-8 min-h-28">
            {card ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-4xl font-extrabold leading-none tracking-tight">{card.title}</h2>
                <p className="mt-3 max-w-md text-lg leading-snug text-parchment/75">{card.roast}</p>
              </motion.div>
            ) : <p className="flex items-center gap-2 font-mono text-sm text-parchment/70"><Loader2 size={14} className="animate-spin" />the Skeleton Mage is writing your review…</p>}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn btn-primary text-sm" onClick={() => s.start(s.mode)}><RotateCcw size={15} />One more run <span className="opacity-60">[R]</span></button>
            <button className="btn" onClick={() => useArcade.setState({ phase: 'class' })}>Change class</button>
            <button className="btn" onClick={share}><Share2 size={15} />{copied ? 'Copied!' : 'Share'}</button>
            <button className="btn btn-ghost text-parchment" onClick={() => useArcade.setState({ phase: 'title' })}>Modes</button>
          </div>
        </section>
        <aside className="card lift h-fit p-5 text-ink">
          <div className="flex items-baseline justify-between"><span className="label">score</span><span className="font-mono text-5xl font-semibold">{s.score}</span></div>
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
      </div>
    </main>
  )
}
