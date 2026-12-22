import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useProgress } from '@react-three/drei'
import { Crosshair, Heart, Loader2, RotateCcw, Share2, Skull, Sunrise, Zap } from 'lucide-react'
import { boardMode, useCap, type CMode } from './state'
import { CapWorld, isTouch, pause, preloadCap } from './Game'
import { TouchControls } from '../arcade/Touch'
import { aiStatus, callAI, onAiStatus } from '../game/ai'
import { readBest, readStreak } from '../game/best'
import { Leaderboard, SubmitScore } from '../ui/Leaderboard'

const MODES: { id: CMode; label: string; icon: typeof Zap; blurb: string }[] = [
  { id: 'daily', label: 'Daily Hunt', icon: Sunrise, blurb: 'Same claims for everyone today. Global leaderboard + streak.' },
  { id: 'endless', label: 'Endless', icon: Zap, blurb: 'Infinite waves. AI writes fresh claims and makes them sneakier.' },
  { id: 'hard', label: 'Hard', icon: Skull, blurb: 'Faster LARPers, 70 HP. No mercy.' },
]

export function CapTitle() {
  const start = useCap((s) => s.start)
  const [, f] = useState(0)
  useEffect(() => { preloadCap(); return onAiStatus(() => f((n) => n + 1)) }, [])
  const streak = readStreak()
  return (
    <main className="min-h-full bg-night text-parchment">
      <div className="mx-auto max-w-6xl px-5 py-8 md:py-12">
        <header className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70">
          <span>Larpathon 2026 · the more you LARP, the less you LARP</span>
          <span className="hidden items-center gap-2 sm:flex"><span className={`inline-block h-2 w-2 rounded-full ${aiStatus.live ? 'bg-ok' : 'bg-mute'}`} />{aiStatus.live ? 'AI live' : 'AI warming up'}</span>
        </header>
        <section className="mt-10 grid gap-10 md:mt-14 md:grid-cols-[1.25fr_1fr] md:items-end">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} className="text-[clamp(3.4rem,10vw,8rem)] font-extrabold leading-[0.84] tracking-[-0.045em]">
              CAP<br />HUNTER<span className="text-marigold">.</span>
            </motion.h1>
            <p className="mt-6 max-w-md text-lg leading-snug text-parchment/80">
              Rooftop cosplay party. Everyone is LARPing. They run at you shouting things like <i>"I slept 8 hours during exams"</i>. Shoot the cap. Spare the real ones. Don't let the LinkedIn Influencer get to you.
            </p>
            <div className="mt-6 grid max-w-md grid-cols-3 gap-3 font-mono text-[11px] text-parchment/70">
              <div><div className="text-marigold">🧢 shoot cap</div>+100 × combo</div>
              <div><div className="text-[#4fd18b]">🤝 spare real</div>+40, +3 HP</div>
              <div><div className="text-danger">❌ shoot real</div>−50, combo gone</div>
            </div>
          </div>
          <div className="space-y-3">
            {MODES.map((m, i) => {
              const Icon = m.icon
              const best = readBest(boardMode(m.id))
              return (
                <motion.button key={m.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.3, ease: [0.23, 1, 0.32, 1] }} onClick={() => start(m.id)}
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
            <div className="card p-4 text-ink"><div className="label mb-2">today's daily hunt · top 5</div><Leaderboard mode="daily" limit={5} /></div>
          </div>
        </section>
        <footer className="mt-12 border-t-2 border-parchment/25 pt-5 font-mono text-xs text-parchment/60">Click to lock mouse · move mouse to aim · click to shoot · WASD move · Shift sprint · Esc pause. Phone: drag to aim, tap to shoot.</footer>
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
            <div className="mb-2 uppercase tracking-[0.14em]">loading the cap gun…</div>
            <div className="h-2 overflow-hidden rounded-full border-2 border-parchment/60"><div className="h-full bg-marigold transition-[width]" style={{ width: `${progress}%` }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Hud() {
  const { score, combo, hp, wave, shots, hits, capped, banner, boss } = useCap()
  const acc = shots ? Math.round((hits / shots) * 100) : 100
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
        <div className="card lift flex items-center gap-5 px-4 py-2.5 text-ink">
          <div><div className="label">score</div><motion.div key={score} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} className="font-mono text-3xl font-semibold leading-none">{score}</motion.div></div>
          <AnimatePresence>{combo > 1 && <motion.div key={combo} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="stamp text-sm text-marigold" style={{ transform: 'rotate(-6deg)' }}>{combo}× combo</motion.div>}</AnimatePresence>
        </div>
        <div className="card lift flex items-center gap-5 px-4 py-2.5 text-ink">
          <div><div className="label">wave</div><div className="font-mono text-2xl font-semibold leading-none">{wave}</div></div>
          <div><div className="label">capped</div><div className="font-mono text-2xl font-semibold leading-none">{capped}</div></div>
          <div className="hidden sm:block"><div className="label">accuracy</div><div className="font-mono text-2xl font-semibold leading-none">{acc}%</div></div>
          <div className="w-32">
            <div className="label flex items-center gap-1"><Heart size={11} />vibe hp {hp}</div>
            <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]"><motion.div className="h-full" style={{ background: hp < 30 ? 'var(--color-danger)' : 'var(--color-ok)' }} animate={{ width: `${hp}%` }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} /></div>
          </div>
        </div>
      </div>
      {boss && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-10 mx-auto w-[min(420px,90%)]">
          <div className="mb-1 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-parchment">boss · LinkedIn Influencer · only shoot when he caps</div>
          <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]"><motion.div className="h-full bg-[#0a66c2]" animate={{ width: `${(boss.hp / boss.max) * 100}%` }} /></div>
        </div>
      )}
      <AnimatePresence>
        {banner && (
          <motion.div initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="pointer-events-none absolute inset-x-0 top-[38%] z-20 text-center text-[clamp(2rem,6vw,4.5rem)] font-extrabold tracking-tight text-parchment [text-shadow:4px_4px_0_#17181c]">{banner}</motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function Feed() {
  const feed = useCap((s) => s.feed)
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex w-[min(420px,80%)] flex-col-reverse gap-1.5">
      <AnimatePresence initial={false}>
        {feed.map((f) => (
          <motion.div key={f.id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            className={`rounded-md border-2 border-ink px-2.5 py-1 font-mono text-[11px] shadow-[2px_2px_0_#17181c] ${f.tone === 'good' ? 'bg-ok text-paper' : f.tone === 'bad' ? 'bg-danger text-paper' : 'bg-[#fbf8f1] text-ink'}`}>{f.text}</motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function CapPlay() {
  const [marker, setMarker] = useState<{ k: string; n: number } | null>(null)
  const [locked, setLocked] = useState(false)
  const touch = isTouch()
  useEffect(() => {
    const h = () => { const l = !!document.pointerLockElement; setLocked(l); pause.on = !l && !touch }
    pause.on = !touch
    document.addEventListener('pointerlockchange', h)
    return () => { document.removeEventListener('pointerlockchange', h); pause.on = false }
  }, [touch])
  const hit = (k: 'cap' | 'real' | 'boss') => { setMarker({ k, n: Date.now() }); setTimeout(() => setMarker((m) => (m && Date.now() - m.n > 180 ? null : m)), 220) }
  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-night">
      <CapWorld onHitMarker={hit} />
      <Hud />
      <Feed />
      {/* crosshair */}
      {(
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <Crosshair size={26} strokeWidth={2.5} className={`drop-shadow-[1px_1px_0_#17181c] transition-transform duration-100 ${marker ? 'scale-125' : ''} ${marker?.k === 'real' ? 'text-danger' : marker ? 'text-[#4fd18b]' : 'text-paper'}`} />
        </div>
      )}
      {!touch && !locked && (
        <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-ink/40">
          <div className="card lift px-6 py-4 text-center text-ink"><div className="text-2xl font-extrabold">{useCap.getState().shots ? 'Paused · click to resume' : 'Click to play'}</div><div className="mt-1 font-mono text-xs text-ink-2">mouse aims · click shoots · Esc pauses</div></div>
        </div>
      )}
      {touch && <TouchControls />}
      <Loading />
    </div>
  )
}

export function CapEnd() {
  const s = useCap()
  const [card, setCard] = useState<{ title: string; roast: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const acc = s.shots ? Math.round((s.hits / s.shots) * 100) : 0
  useEffect(() => {
    let on = true
    const summary = { score: s.score, wave: s.wave, capsShot: s.capped, honestPeopleShot: s.wrongShots, capsBelieved: s.believed, realOnesSpared: s.spared, bestCombo: s.bestCombo, accuracy: acc }
    callAI<{ title: string; roast: string }>('roast', { summary }).then((r) => {
      if (!on) return
      setCard(r ?? (s.wrongShots > s.capped
        ? { title: 'Trigger-Happy Hater', roast: `You shot ${s.wrongShots} honest people. Some of them were just talking about maggi.` }
        : s.believed > 3 ? { title: 'Certified Believer', roast: `${s.believed} cappers walked right up and you believed every word. HR Priya would love you.` }
        : { title: 'Cap Detector Supreme', roast: `${s.capped} caps down, wave ${s.wave}. Nobody LARPs around you.` }))
    })
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'r' && (e.target as HTMLElement)?.tagName !== 'INPUT') s.start(s.mode) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [s])
  const share = async () => {
    const text = `CAP HUNTER 🧢 ${s.score} pts · wave ${s.wave} · ${s.capped} caps shot · ${s.wrongShots} honest people shot 💀 "${card?.title ?? ''}"\n${location.origin}`
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800) } } catch { /* */ }
  }
  const rows: [string, number | string][] = [['Wave reached', s.wave], ['Caps shot', s.capped], ['Honest people shot', s.wrongShots], ['Caps believed', s.believed], ['Real ones spared', s.spared], ['Best combo', s.bestCombo], ['Accuracy', `${acc}%`]]
  return (
    <main className="min-h-full bg-night text-parchment">
      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[1.15fr_1fr] md:py-14">
        <section>
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/70">{MODES.find((m) => m.id === s.mode)?.label} · vibe hp ran out on wave {s.wave}</div>
          <motion.div initial={{ scale: 1.6, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }} className="stamp mt-6 text-5xl text-marigold md:text-6xl">{s.score} pts</motion.div>
          <div className="mt-8 min-h-28">
            {card ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-4xl font-extrabold leading-none tracking-tight">{card.title}</h2>
                <p className="mt-3 max-w-md text-lg leading-snug text-parchment/75">{card.roast}</p>
              </motion.div>
            ) : <p className="flex items-center gap-2 font-mono text-sm text-parchment/70"><Loader2 size={14} className="animate-spin" />the group chat is reacting…</p>}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn btn-primary text-sm" onClick={() => s.start(s.mode)}><RotateCcw size={15} />One more hunt <span className="opacity-60">[R]</span></button>
            <button className="btn" onClick={share}><Share2 size={15} />{copied ? 'Copied!' : 'Share'}</button>
            <button className="btn btn-ghost text-parchment" onClick={() => useCap.setState({ phase: 'title' })}>Modes</button>
          </div>
        </section>
        <aside className="card lift h-fit p-5 text-ink">
          <dl className="grid grid-cols-1 gap-y-1.5 text-sm">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd className="font-mono">{v}</dd></div>)}
          </dl>
          {s.mode === 'daily' && <p className="mt-3 font-mono text-xs">🔥 daily streak {readStreak()} · new claims tomorrow</p>}
          <div className="mt-5 border-t-2 border-ink pt-4">
            <div className="label mb-2">{s.mode === 'daily' ? "today's leaderboard" : 'all-time leaderboard'}</div>
            <SubmitScore mode={boardMode(s.mode)} score={s.score} title={card?.title ?? ''} outcome={`wave ${s.wave}`} heat={0} />
          </div>
        </aside>
      </div>
    </main>
  )
}
