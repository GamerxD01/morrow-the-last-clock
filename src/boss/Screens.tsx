import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useProgress } from '@react-three/drei'
import { ArrowUp, Copy, Crosshair, Flame, Heart, RotateCcw, Shield, Swords, Timer, Trophy, Volume2, VolumeX } from 'lucide-react'
import { useBoss } from './store'
import { BossWorld, ctl, isTouch, nav, preloadBoss } from './World'
import { EXAMPLES } from './fallback'
import { fmt, loadBoss, loadGallery } from './api'
import type { BoardRow } from './types'
import { TouchControls } from '../arcade/Touch'
import { input } from '../arcade/input'
import { isMuted, setMuted } from '../game/sfx'
import { hush } from './voice'

const ease = [0.23, 1, 0.32, 1] as const

function MuteBtn() {
  const [m, setM] = useState(isMuted())
  return (
    <button onClick={() => { setMuted(!m); setM(!m); if (!m) hush() }} className="pointer-events-auto grid h-9 w-9 place-items-center rounded-lg border-2 border-parchment/40 text-parchment/80 hover:border-parchment" aria-label="mute">
      {m ? <VolumeX size={16} /> : <Volume2 size={16} />}
    </button>
  )
}

/* ------------------------------------------------------------------ title */
export function BossTitle({ onArcade }: { onArcade: () => void }) {
  const forge = useBoss((s) => s.forge)
  const open = useBoss((s) => s.open)
  const [text, setText] = useState('')
  const [ph, setPh] = useState(0)
  const [g, setG] = useState<{ recent: BoardRow[]; popular: BoardRow[] } | null>(null)
  const [tab, setTab] = useState<'popular' | 'recent'>('popular')
  useEffect(() => { preloadBoss(); loadGallery().then(setG); const iv = setInterval(() => setPh((n) => n + 1), 2600); return () => clearInterval(iv) }, [])
  const go = () => { const t = text.trim(); if (t.length >= 3) forge(t) }
  const rows = (g?.[tab] ?? []).filter((r) => r.name)
  return (
    <main className="relative min-h-full overflow-hidden bg-night text-parchment">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#e0952b33,transparent)]" />
      <div className="relative mx-auto max-w-6xl px-5 py-7 md:py-10">
        <header className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-parchment/60">
          <span>Larpathon 2026 · turn your real problem into a playable game</span>
          <div className="flex items-center gap-3"><button onClick={onArcade} className="hover:text-parchment">arcade: cap hunter →</button><MuteBtn /></div>
        </header>

        <section className="mt-10 md:mt-16">
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease }} className="text-[clamp(3.6rem,12vw,9.5rem)] font-extrabold leading-[0.82] tracking-[-0.05em]">
            <span className="souls">ELDEN<br />CAP</span><span className="text-marigold">.</span>
          </motion.h1>
          <p className="mt-5 max-w-xl text-lg leading-snug text-parchment/80">
            A souls-like where the final boss is your real problem. Type it. The AI forges it into a boss with its own realm, its own lies, and three phases. Find the truth, earn your sword, break its shield. Don't get caught LARPing.
          </p>

          <form onSubmit={(e) => { e.preventDefault(); go() }} className="mt-8 max-w-3xl">
            <div className="label mb-2 text-parchment/70">what's your real problem?</div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input autoFocus value={text} onChange={(e) => setText(e.target.value.slice(0, 140))} placeholder={EXAMPLES[ph % EXAMPLES.length]}
                className="flex-1 rounded-xl border-2 border-parchment/80 bg-[#1d1924] px-4 py-4 text-xl text-parchment placeholder:text-parchment/35 focus:border-marigold focus:outline-none" />
              <button type="submit" disabled={text.trim().length < 3} className="btn btn-primary flex items-center justify-center gap-2 px-7 py-4 text-lg disabled:opacity-40">
                <Flame size={20} /> Forge the boss
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <button type="button" key={e} onClick={() => setText(e)} className="rounded-full border border-parchment/30 px-3 py-1 text-sm text-parchment/75 transition-colors hover:border-marigold hover:text-parchment">{e}</button>
              ))}
            </div>
          </form>
        </section>

        <section className="mt-14">
          <div className="flex items-end justify-between border-b-2 border-parchment/20 pb-2">
            <h2 className="text-2xl font-bold">Fight someone else's problem</h2>
            <div className="flex gap-1 font-mono text-xs">
              {(['popular', 'recent'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md px-2.5 py-1 uppercase tracking-wider ${tab === t ? 'bg-parchment text-ink' : 'text-parchment/60 hover:text-parchment'}`}>{t}</button>)}
            </div>
          </div>
          {!g && <div className="py-6 font-mono text-sm text-parchment/50">loading the gallery…</div>}
          {g && rows.length === 0 && <div className="py-6 font-mono text-sm text-parchment/50">No bosses yet. Forge the first one.</div>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.slice(0, 9).map((r, i) => (
              <motion.button key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.3, ease }} onClick={() => open(r.id)}
                className="group rounded-xl border-2 border-parchment/20 bg-[#1b1722] p-4 text-left transition-colors hover:border-[var(--c)]" style={{ ['--c' as string]: r.color }}>
                <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: r.color }}>{r.title}</div>
                <div className="mt-1 text-lg font-extrabold leading-tight">{r.name}</div>
                <div className="mt-1 line-clamp-2 text-sm italic text-parchment/60">"{r.problem}"</div>
                <div className="mt-3 flex gap-4 font-mono text-[11px] text-parchment/60">
                  <span><Swords size={11} className="mr-1 inline" />{r.plays} fights</span>
                  <span><Trophy size={11} className="mr-1 inline" />{r.wins} wins</span>
                  {r.best_ms != null && <span><Timer size={11} className="mr-1 inline" />{fmt(r.best_ms)}</span>}
                </div>
              </motion.button>
            ))}
          </div>
        </section>
        <footer className="mt-12 border-t-2 border-parchment/15 pt-5 font-mono text-xs text-parchment/50">WASD move · Shift sprint · Space jump · mouse aim · click shoot · Esc pause. Phone: joystick + drag to aim, tap to shoot.</footer>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ forging */
const STEPS = ['reading your problem', 'naming the villain', 'writing the lies it tells you', 'finding the truths it hides', 'building its district', 'hiding 3 truth shards', 'arming the boss']
export function Forging() {
  const problem = useBoss((s) => s.problem)
  const [i, setI] = useState(0)
  useEffect(() => { const iv = setInterval(() => setI((n) => Math.min(STEPS.length - 1, n + 1)), 420); return () => clearInterval(iv) }, [])
  return (
    <main className="grid min-h-full place-items-center bg-night px-6 text-parchment">
      <div className="w-full max-w-xl">
        {problem && <div className="text-center text-2xl italic text-parchment/80">"{problem}"</div>}
        <div className="mx-auto mt-8 w-fit space-y-2 font-mono text-sm">
          {STEPS.slice(0, i + 1).map((s, k) => (
            <motion.div key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={k === i ? 'text-marigold' : 'text-parchment/50'}>
              {k === i ? '▸' : '✓'} {s}{k === i && <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>…</motion.span>}
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  )
}

export function Unsafe() {
  const toTitle = useBoss((s) => s.toTitle)
  return (
    <main className="grid min-h-full place-items-center bg-night px-6 text-parchment">
      <div className="card max-w-lg p-7 text-ink">
        <h2 className="text-2xl font-bold">This one's too real to turn into a game.</h2>
        <p className="mt-3 text-ink-2">What you wrote sounds heavy, and you deserve a real person on your side, not a boss fight. If you're in India you can call Tele-MANAS, free and 24/7, on <b>14416</b> or <b>1-800-891-4416</b>. Elsewhere, your local emergency or crisis line can help. Talking to someone you trust counts too.</p>
        <button onClick={toTitle} className="btn btn-ghost mt-5">Back</button>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ intro */
export function Intro() {
  const spec = useBoss((s) => s.spec)!
  const begin = useBoss((s) => s.begin)
  const toTitle = useBoss((s) => s.toTitle)
  const model = useBoss((s) => s.model)
  const [info, setInfo] = useState<Awaited<ReturnType<typeof loadBoss>>>(null)
  const [name, setName] = useState(() => { try { return localStorage.getItem('fb-name') || '' } catch { return '' } })
  useEffect(() => { preloadBoss(spec); if (spec.id) loadBoss(spec.id).then(setInfo) }, [spec])
  const fight = () => { try { localStorage.setItem('fb-name', name.trim().slice(0, 24)) } catch { /* */ } begin() }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'INPUT') fight() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return (
    <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden px-5 py-10 text-parchment" style={{ background: `radial-gradient(1200px 600px at 50% 110%, ${spec.sky[1]}, ${spec.sky[0]} 55%, #07060c)` }}>
      <div className="w-full max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-parchment/60">your problem</div>
        <div className="mt-1 text-xl italic text-parchment/85">"{spec.problem}"</div>
        <motion.div initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease }} className="mt-8">
          <div className="souls text-sm uppercase tracking-[0.25em]" style={{ color: spec.color }}>{spec.title}</div>
          <h1 className="souls mt-2 text-[clamp(2.4rem,7vw,5.4rem)] font-bold leading-[0.95] tracking-[0.02em] [text-shadow:0_4px_20px_#000]">{spec.name}</h1>
          <p className="mt-5 max-w-2xl text-2xl font-semibold leading-snug">"{spec.intro}"</p>
        </motion.div>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border-2 border-parchment/25 bg-black/30 p-3"><div className="label text-parchment/60">hp</div><div className="font-mono text-2xl font-bold">{spec.hp}</div></div>
          <div className="rounded-xl border-2 border-parchment/25 bg-black/30 p-3"><div className="label text-parchment/60">phases</div><div className="text-sm font-semibold leading-tight">{spec.phases.map((p) => p.name).join(' → ')}</div></div>
          <div className="rounded-xl border-2 border-parchment/25 bg-black/30 p-3"><div className="label text-parchment/60">fought</div><div className="font-mono text-sm">{info ? `${info.stats.plays} times · ${info.stats.wins} wins${info.stats.best_ms != null ? ` · best ${fmt(info.stats.best_ms)}` : ''}` : spec.id ? '…' : 'first fight ever'}</div></div>
        </div>
        <ol className="mt-6 grid gap-2 text-sm text-parchment/80 sm:grid-cols-3">
          <li className="rounded-lg bg-black/25 p-3"><b className="text-parchment">1 · Earn a blade.</b> You start with fists. The village blacksmith forges the Sword of No Cap.</li>
          <li className="rounded-lg bg-black/25 p-3"><b className="text-parchment">2 · Cut the cap.</b> Lies charge you. Truths walk calmly: touch them to heal, never strike them.</li>
          <li className="rounded-lg bg-black/25 p-3"><b className="text-parchment">3 · Break it.</b> Find 3 Truth Shards, then strike only in its red Lie stance. Roll through slams.</li>
        </ol>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="your tag (for the leaderboard)" className="rounded-xl border-2 border-parchment/40 bg-black/30 px-4 py-3 text-parchment placeholder:text-parchment/40 focus:border-parchment focus:outline-none" />
          <button onClick={fight} className="btn btn-primary flex items-center justify-center gap-2 px-8 py-3 text-lg"><Swords size={20} /> FIGHT</button>
          <button onClick={toTitle} className="font-mono text-xs uppercase tracking-wider text-parchment/60 hover:text-parchment">← another problem</button>
        </div>
        <div className="mt-4 font-mono text-[10px] text-parchment/40">forged by {model === 'offline' ? 'offline forge' : model === 'gallery' ? 'the community' : model}</div>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ play */
function Loading() {
  const { active, progress } = useProgress()
  return (
    <AnimatePresence>
      {active && (
        <motion.div exit={{ opacity: 0 }} className="absolute inset-0 z-40 grid place-items-center bg-night text-parchment">
          <div className="w-64 text-center font-mono text-xs">
            <div className="mb-2 uppercase tracking-[0.14em]">building the district…</div>
            <div className="h-2 overflow-hidden rounded-full border-2 border-parchment/60"><div className="h-full bg-marigold transition-[width]" style={{ width: `${progress}%` }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Compass() {
  const [, f] = useState(0)
  useEffect(() => { const iv = setInterval(() => f((n) => n + 1), 80); return () => clearInterval(iv) }, [])
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-full border-2 border-parchment/70 bg-black/50" style={{ transform: `rotate(${-nav.angle}rad)` }}><ArrowUp size={22} className="text-marigold" /></div>
      <div className="mt-1 whitespace-nowrap rounded-md bg-black/55 px-2 py-0.5 font-mono text-[11px] text-parchment">{nav.label} · {Math.round(nav.dist)}m</div>
    </div>
  )
}

function Minimap({ color }: { color: string }) {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let raf = 0
    const draw = () => {
      const g = c.current?.getContext('2d')
      if (g) {
        const S = 140, k = S / 2 / 40
        g.clearRect(0, 0, S, S)
        g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.clip()
        g.fillStyle = 'rgba(10,8,16,.72)'; g.fillRect(0, 0, S, S)
        g.translate(S / 2, S / 2); g.rotate(nav.yaw); g.translate(-nav.x * k, -nav.z * k)
        g.fillStyle = 'rgba(243,238,227,.14)'
        for (const x of [-48, -24, 0, 24, 48]) for (const z of [-48, -24, 0, 24, 48]) g.fillRect((x - 8) * k, (z - 8) * k, 16 * k, 16 * k)
        g.fillStyle = color; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#f3eee3'
        for (const e of nav.enemies) { g.beginPath(); g.arc(e.x * k, e.z * k, 2.2, 0, Math.PI * 2); g.fill() }
        g.restore()
        g.strokeStyle = 'rgba(243,238,227,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.stroke()
        g.fillStyle = '#e0952b'; g.beginPath(); g.moveTo(S / 2, S / 2 - 7); g.lineTo(S / 2 - 5, S / 2 + 5); g.lineTo(S / 2 + 5, S / 2 + 5); g.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [color])
  return <canvas ref={c} width={140} height={140} className="pointer-events-none absolute bottom-4 right-4 z-10 hidden md:block" />
}

function Hud() {
  const s = useBoss()
  const spec = s.spec!
  const shieldUp = s.shards.some((x) => !x)
  const [now, setNow] = useState(0)
  useEffect(() => { const iv = setInterval(() => setNow(performance.now()), 250); return () => clearInterval(iv) }, [])
  const t = s.ended ? s.ms : Math.max(0, now - s.startedAt)
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
        <div className="card flex items-center gap-4 px-4 py-2.5 text-ink">
          <div><div className="label">score</div><motion.div key={s.score} initial={{ scale: 1.2 }} animate={{ scale: 1 }} className="font-mono text-2xl font-semibold leading-none">{s.score}</motion.div></div>
          <div><div className="label">time</div><div className="font-mono text-2xl font-semibold leading-none">{fmt(t)}</div></div>
          <AnimatePresence>{s.combo > 1 && <motion.div key={s.combo} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="stamp text-sm text-marigold" style={{ transform: 'rotate(-6deg)' }}>{s.combo}×</motion.div>}</AnimatePresence>
        </div>
        <div className="card flex items-center gap-4 px-4 py-2.5 text-ink">
          <div><div className="label">truth shards</div><div className="mt-1 flex gap-1.5">{s.shards.map((g, i) => <div key={i} className={`h-4 w-4 rotate-45 border-2 border-ink ${g ? 'bg-[#7af7ff]' : 'bg-transparent'}`} />)}</div></div>
          {s.buff > 0 && <div className="stamp text-xs text-ok">×2 ({s.buff})</div>}
          <div className="w-28 md:w-36">
            <div className="label flex items-center gap-1"><Heart size={11} />hp {s.hp}</div>
            <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]"><motion.div className="h-full" style={{ background: s.hp < 30 ? 'var(--color-danger)' : 'var(--color-ok)' }} animate={{ width: `${s.hp}%` }} /></div>
          </div>
        </div>
      </div>
      <Compass />
      <div className="pointer-events-none absolute inset-x-0 top-[86px] z-10 mx-auto w-[min(460px,88%)]">
        <div className="mb-1 flex items-center justify-center gap-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-parchment [text-shadow:1px_1px_0_#000]">
          {shieldUp && <Shield size={12} />}{spec.name} · {shieldUp ? 'shielded' : spec.phases[s.bossPhase].name}
        </div>
        <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]"><motion.div className="h-full" style={{ background: spec.color, opacity: shieldUp ? 0.45 : 1 }} animate={{ width: `${(s.bossHp / s.bossMax) * 100}%` }} /></div>
      </div>
      <AnimatePresence>
        {s.banner && (
          <motion.div key={s.banner} initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="pointer-events-none absolute inset-x-0 top-[32%] z-20 px-4 text-center">
            <div className="text-[clamp(2rem,6vw,4.6rem)] font-extrabold leading-none tracking-tight text-parchment [text-shadow:4px_4px_0_#000]">{s.banner}</div>
            {s.bannerSub && <div className="mx-auto mt-3 max-w-xl text-lg font-semibold text-parchment [text-shadow:2px_2px_0_#000]">{s.bannerSub}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function Feed() {
  const feed = useBoss((s) => s.feed)
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex w-[min(440px,70%)] flex-col-reverse gap-1.5">
      <AnimatePresence initial={false}>
        {feed.map((f) => (
          <motion.div key={f.id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            className={`rounded-md border-2 border-ink px-2.5 py-1 font-mono text-[11px] shadow-[2px_2px_0_#17181c] ${f.tone === 'good' ? 'bg-ok text-paper' : f.tone === 'bad' ? 'bg-danger text-paper' : 'bg-[#fbf8f1] text-ink'}`}>{f.text}</motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function BossPlay() {
  const spec = useBoss((s) => s.spec)!
  const runId = useBoss((s) => s.runId)
  const hp = useBoss((s) => s.hp)
  const [marker, setMarker] = useState<{ k: string; n: number } | null>(null)
  const [locked, setLocked] = useState(false)
  const [hurt, setHurt] = useState(0)
  const last = useRef(hp)
  const touch = isTouch()
  useEffect(() => { if (hp < last.current) setHurt((n) => n + 1); last.current = hp }, [hp])
  useEffect(() => {
    const h = () => { const l = !!document.pointerLockElement; setLocked(l); ctl.paused = !l && !touch }
    ctl.paused = !touch
    document.addEventListener('pointerlockchange', h)
    return () => { document.removeEventListener('pointerlockchange', h); ctl.paused = false; hush() }
  }, [touch])
  const onHit = (k: string) => { setMarker({ k, n: Date.now() }); setTimeout(() => setMarker((m) => (m && Date.now() - m.n > 200 ? null : m)), 260) }
  const started = useBoss((s) => s.shots > 0 || s.capped > 0 || s.shards.some(Boolean))
  return (
    <div className="relative h-[100dvh] w-full select-none overflow-hidden bg-night">
      <BossWorld key={runId} spec={spec} onHitMarker={onHit} />
      <Loading />
      <Hud />
      <Feed />
      <Minimap color={spec.color} />
      <AnimatePresence>{hurt > 0 && <motion.div key={hurt} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_140px_40px_#d6452b]" />}</AnimatePresence>
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        <Crosshair size={30} strokeWidth={2.2} className={marker ? (marker.k === 'real' ? 'text-danger' : marker.k === 'shield' ? 'text-[#7af7ff]' : 'text-ok') : 'text-parchment'} style={{ filter: 'drop-shadow(0 0 2px #000)' }} />
      </div>
      {!touch && !locked && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/35" onClick={() => document.querySelector('canvas')?.requestPointerLock()}>
          <div className="card cursor-pointer px-8 py-5 text-center text-ink">
            <div className="text-2xl font-extrabold">{started ? 'Paused · click to resume' : 'Click to enter the realm'}</div>
            <div className="mt-1 font-mono text-xs text-ink-2">WASD · Shift sprint · Space jump · click shoot · Esc pause</div>
          </div>
        </div>
      )}
      {touch && (
        <>
          <TouchControls />
          <button onPointerDown={() => { (input as { jump?: boolean }).jump = true }} className="absolute bottom-32 right-5 z-10 grid h-16 w-16 touch-none place-items-center rounded-full border-2 border-ink bg-parchment font-mono text-xs font-bold text-ink shadow-[3px_3px_0_#17181c] md:hidden">JUMP</button>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ end */
export function BossEnd() {
  const s = useBoss()
  const spec = s.spec!
  const [top, setTop] = useState<{ name: string; ms: number; score: number }[] | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (spec.id) { const t = setTimeout(() => loadBoss(spec.id!).then((r) => setTop(r?.top ?? [])), 900); return () => clearTimeout(t) } }, [spec.id])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'r') s.begin() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const acc = s.shots ? Math.round((s.hits / s.shots) * 100) : 0
  const url = spec.id ? `${location.origin}/?b=${spec.id}` : location.origin
  const share = async () => {
    const text = s.won ? `I beat "${spec.name}" (my real problem: "${spec.problem}") in ${fmt(s.ms)} on FINAL BOSS. Your turn:` : `"${spec.name}" beat me on FINAL BOSS. Can you beat it?`
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true) } } catch { /* */ }
  }
  return (
    <main className="min-h-[100dvh] px-5 py-10 text-parchment" style={{ background: `radial-gradient(1000px 500px at 50% -10%, ${spec.sky[1]}, ${spec.sky[0]} 60%, #07060c)` }}>
      <div className="mx-auto max-w-4xl">
        <motion.div initial={{ scale: 1.4, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className={`souls inline-block text-4xl font-bold tracking-[0.1em] md:text-6xl ${s.won ? 'text-[#e8c66a] [text-shadow:0_0_30px_#a8801a]' : 'text-[#a8161a]'}`}>{s.won ? 'PROBLEM FELLED' : 'YOU GOT CAUGHT LARPING'}</motion.div>
        <h1 className="mt-5 text-3xl font-extrabold md:text-5xl">{spec.name}</h1>
        <p className="mt-2 text-xl italic text-parchment/80">"{s.won ? spec.defeat : 'See you tomorrow. I will still be here.'}"</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['time', fmt(s.ms)], ['score', String(s.score)], ['lies capped', String(s.capped)], ['accuracy', `${acc}%`]].map(([k, v]) => (
            <div key={k} className="rounded-xl border-2 border-parchment/25 bg-black/30 p-3"><div className="label text-parchment/60">{k}</div><div className="font-mono text-2xl font-bold">{v}</div></div>
          ))}
        </div>
        <section className="card mt-7 p-5 text-ink">
          <div className="label">loot · your real-world plan</div>
          <ol className="mt-3 space-y-2">
            {spec.plan.map((p, i) => <li key={i} className="flex gap-3"><span className="font-mono font-bold text-marigold">{i + 1}</span><span className="text-lg leading-snug">{p}</span></li>)}
          </ol>
          <div className="mt-3 font-mono text-xs text-ink-2">Weakness: {spec.weakness}</div>
        </section>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={s.begin} className="btn btn-primary flex items-center gap-2"><RotateCcw size={18} /> {s.won ? 'Beat it faster' : 'One more try'} (R)</button>
          <button onClick={share} className="btn btn-ghost flex items-center gap-2 border-parchment! text-parchment!"><Copy size={16} /> {copied ? 'Link copied' : 'Challenge a friend'}</button>
          <button onClick={s.toTitle} className="btn btn-ghost border-parchment! text-parchment!">Fight a different problem</button>
        </div>
        {spec.id && (
          <section className="mt-8">
            <div className="label mb-2 text-parchment/60">fastest wins against this boss</div>
            {!top && <div className="font-mono text-sm text-parchment/50">loading…</div>}
            {top && top.length === 0 && <div className="font-mono text-sm text-parchment/50">Nobody has beaten it yet.</div>}
            <ol className="space-y-1 font-mono text-sm">{top?.map((r, i) => <li key={i} className="flex justify-between border-b border-parchment/10 py-1"><span>{i + 1}. {r.name}</span><span>{fmt(r.ms)} · {r.score}</span></li>)}</ol>
          </section>
        )}
      </div>
    </main>
  )
}
