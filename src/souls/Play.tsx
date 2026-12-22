import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useProgress } from '@react-three/drei'
import { ArrowUp } from 'lucide-react'
import { useBoss } from '../boss/store'
import { fmt } from '../boss/api'
import { hush } from '../boss/voice'
import { input } from '../arcade/input'
import { Realm, isTouch, preloadRealm, ps } from './Realm'

function Loading() {
  const { active, progress } = useProgress()
  return (
    <AnimatePresence>
      {active && (
        <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="absolute inset-0 z-40 grid place-items-center bg-black text-[#e8dcc0]">
          <div className="w-72 text-center">
            <div className="souls text-xl tracking-[0.3em]">THE REALM IS FORMING</div>
            <div className="mx-auto mt-4 h-[2px] w-full bg-[#3a3020]"><div className="h-full bg-[#c9a45c] transition-[width]" style={{ width: `${progress}%` }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Bars() {
  const hp = useBoss((s) => s.hp), flasks = useBoss((s) => s.flasks), shards = useBoss((s) => s.shards), score = useBoss((s) => s.score), buff = useBoss((s) => s.buff)
  const [, f] = useState(0)
  useEffect(() => { const iv = setInterval(() => f((n) => n + 1), 60); return () => clearInterval(iv) }, [])
  return (
    <div className="pointer-events-none absolute left-5 top-5 z-10 w-[min(360px,60vw)]">
      <div className="h-[10px] border border-[#5a4a30] bg-black/60"><motion.div className="h-full bg-gradient-to-r from-[#7a1410] to-[#c8281e]" animate={{ width: `${hp}%` }} transition={{ type: 'spring', stiffness: 220, damping: 30 }} /></div>
      <div className="mt-1 h-[7px] w-[80%] border border-[#5a4a30] bg-black/60"><div className="h-full bg-gradient-to-r from-[#2a6a2a] to-[#5aa04a]" style={{ width: `${ps.stamina}%` }} /></div>
      <div className="mt-3 flex items-center gap-4 text-[#e8dcc0]">
        <div className="flex items-center gap-1.5"><span className="text-xl">🍵</span><span className="souls text-lg">{flasks}</span></div>
        <div className="flex gap-1.5">{shards.map((g, i) => <div key={i} className={`h-3.5 w-3.5 rotate-45 border ${g ? 'border-[#bff] bg-[#7af7ff] shadow-[0_0_10px_#7af7ff]' : 'border-[#8a7a5a]'}`} />)}</div>
        {buff > 0 && <span className="souls text-xs text-[#c8ff7a]">TRUTH ×2 ({buff})</span>}
        <span className="souls ml-auto text-sm tracking-widest text-[#c9a45c]">{score}</span>
      </div>
    </div>
  )
}

function BossBar() {
  const spec = useBoss((s) => s.spec)!
  const hp = useBoss((s) => s.bossHp), max = useBoss((s) => s.bossMax), phase = useBoss((s) => s.bossPhase)
  const [, f] = useState(0)
  useEffect(() => { const iv = setInterval(() => f((n) => n + 1), 150); return () => clearInterval(iv) }, [])
  if (!ps.bossNear) return null
  const lie = ps.stance === 'lie'
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-16 z-10 mx-auto w-[min(760px,86vw)]">
      <div className="flex items-end justify-between">
        <div className="souls text-lg tracking-wider text-[#e8dcc0] [text-shadow:0_2px_6px_#000]">{spec.name} <span className="text-sm text-[#c9a45c]">· {spec.phases[phase].name}</span></div>
        <div className={`souls text-sm tracking-[0.2em] ${lie ? 'text-[#ff5a3a]' : 'text-[#ffd35a]'}`}>{lie ? 'LIE STANCE · STRIKE' : 'TRUTH STANCE · HOLD'}</div>
      </div>
      <div className="mt-1 h-[9px] border border-[#5a4a30] bg-black/60"><motion.div className="h-full bg-gradient-to-r from-[#5a0e0a] to-[#a8201a]" animate={{ width: `${(hp / max) * 100}%` }} /></div>
    </div>
  )
}

function Compass() {
  const [, f] = useState(0)
  useEffect(() => { const iv = setInterval(() => f((n) => n + 1), 80); return () => clearInterval(iv) }, [])
  return (
    <div className="pointer-events-none absolute right-5 top-5 z-10 flex items-center gap-2 text-[#e8dcc0]">
      <div className="text-right"><div className="souls text-xs tracking-[0.2em] text-[#c9a45c]">{ps.navLabel}</div><div className="font-mono text-[11px] opacity-70">{Math.round(ps.navDist)}m</div></div>
      <div className="grid h-10 w-10 place-items-center rounded-full border border-[#c9a45c]/70 bg-black/50" style={{ transform: `rotate(${-ps.navAngle}rad)` }}><ArrowUp size={20} className="text-[#ffd35a]" /></div>
    </div>
  )
}

function Prompt() {
  const [, f] = useState(0)
  useEffect(() => { const iv = setInterval(() => f((n) => n + 1), 120); return () => clearInterval(iv) }, [])
  return ps.prompt ? <div className="souls pointer-events-none absolute inset-x-0 bottom-36 z-10 mx-auto w-fit border-y border-[#c9a45c]/60 bg-black/60 px-6 py-2 text-center tracking-[0.2em] text-[#e8dcc0]">{ps.prompt}</div> : null
}

function Banner() {
  const banner = useBoss((s) => s.banner), sub = useBoss((s) => s.bannerSub)
  return (
    <AnimatePresence>
      {banner && (
        <motion.div key={banner} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-x-0 top-[34%] z-20 text-center">
          <div className="mx-auto w-fit bg-gradient-to-r from-transparent via-black/70 to-transparent px-24 py-4">
            <div className="souls text-[clamp(1.6rem,4.5vw,3.4rem)] font-bold tracking-[0.12em] text-[#e8d6a8] [text-shadow:0_0_18px_#000]">{banner}</div>
            {sub && <div className="mt-2 max-w-xl text-base text-[#e8dcc0]/90">{sub}</div>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Feed() {
  const feed = useBoss((s) => s.feed)
  return (
    <div className="pointer-events-none absolute bottom-5 left-5 z-10 flex w-[min(420px,70%)] flex-col-reverse gap-1">
      <AnimatePresence initial={false}>
        {feed.map((x) => <motion.div key={x.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className={`px-2 py-0.5 text-[12px] [text-shadow:0_1px_3px_#000] ${x.tone === 'good' ? 'text-[#c8ff7a]' : x.tone === 'bad' ? 'text-[#ff8a6a]' : 'text-[#e8dcc0]'}`}>{x.text}</motion.div>)}
      </AnimatePresence>
    </div>
  )
}

function MessageCard() {
  const msg = useBoss((s) => s.msg)
  return (
    <AnimatePresence>
      {msg && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-0 top-[24%] z-30 mx-auto w-[min(520px,90vw)] border border-[#c9a45c]/70 bg-[#0b0906]/90 p-6 text-center text-[#e8dcc0] shadow-[0_0_60px_#000]">
          <div className="souls text-xs tracking-[0.35em] text-[#c9a45c]">A MESSAGE FROM ANOTHER TARNISHED</div>
          <div className="souls mt-4 text-2xl leading-snug">"{msg.text}"</div>
          <div className="mt-6 flex justify-center gap-4 text-sm">
            <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }))} className="souls border border-[#ff7a5a]/70 px-4 py-2 tracking-widest text-[#ffb09a] hover:bg-[#ff7a5a]/10">[1] CAP · it's a trap</button>
            <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }))} className="souls border border-[#c8ff7a]/70 px-4 py-2 tracking-widest text-[#dfffb0] hover:bg-[#c8ff7a]/10">[2] NO CAP · legit</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Death() {
  const dead = useBoss((s) => s.dead)
  return (
    <AnimatePresence>
      {dead && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/45">
          <div className="w-full bg-gradient-to-r from-transparent via-black/80 to-transparent py-8 text-center">
            <motion.div initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }} className="souls text-[clamp(2.2rem,7vw,5.5rem)] font-bold tracking-[0.08em] text-[#a8161a]">YOU GOT CAUGHT LARPING</motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function SoulsPlay() {
  const spec = useBoss((s) => s.spec)!
  const runId = useBoss((s) => s.runId)
  const hp = useBoss((s) => s.hp)
  const startedAt = useBoss((s) => s.startedAt)
  const [locked, setLocked] = useState(false)
  const [hurt, setHurt] = useState(0)
  const [marker, setMarker] = useState(0)
  const last = useRef(hp)
  const touch = isTouch()
  useEffect(() => { preloadRealm(spec) }, [spec])
  useEffect(() => { if (hp < last.current) setHurt((n) => n + 1); last.current = hp }, [hp])
  useEffect(() => {
    const h = () => { const l = !!document.pointerLockElement; setLocked(l); ps.paused = !l && !touch }
    ps.paused = !touch
    document.addEventListener('pointerlockchange', h)
    return () => { document.removeEventListener('pointerlockchange', h); ps.paused = false; hush() }
  }, [touch])
  const [now, setNow] = useState(0)
  useEffect(() => { const iv = setInterval(() => setNow(performance.now()), 500); return () => clearInterval(iv) }, [])
  const tb = (k: keyof typeof input | string) => () => { (input as Record<string, unknown>)[k] = true }
  return (
    <div className="relative h-[100dvh] w-full select-none overflow-hidden bg-black">
      <Realm key={runId} spec={spec} onHit={() => setMarker((n) => n + 1)} />
      <Loading />
      <Bars />
      <Compass />
      <BossBar />
      <Prompt />
      <Banner />
      <Feed />
      <MessageCard />
      <Death />
      <div className="pointer-events-none absolute bottom-5 right-5 z-10 font-mono text-[11px] text-[#e8dcc0]/60">{fmt(Math.max(0, now - startedAt))}</div>
      <AnimatePresence>{hurt > 0 && <motion.div key={hurt} initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_160px_50px_#8a0a0a]" />}</AnimatePresence>
      <AnimatePresence>{marker > 0 && <motion.div key={marker} initial={{ opacity: 0.9, scale: 0.6 }} animate={{ opacity: 0, scale: 1.4 }} transition={{ duration: 0.25 }} className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-[#ffe3b0]" />}</AnimatePresence>
      {!touch && !locked && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/50" onClick={() => document.querySelector('canvas')?.requestPointerLock()}>
          <div className="cursor-pointer border-y border-[#c9a45c]/60 bg-black/70 px-12 py-6 text-center text-[#e8dcc0]">
            <div className="souls text-2xl tracking-[0.2em]">CLICK TO ENTER THE REALM</div>
            <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-1 text-left font-mono text-[11px] text-[#e8dcc0]/75">
              <span>WASD · move</span><span>Shift · sprint</span>
              <span>Left click · slash</span><span>Space / right click · roll</span>
              <span>Q / middle click · lock on</span><span>R · drink chai flask</span>
              <span>E · read message / rest</span><span>Esc · pause</span>
            </div>
          </div>
        </div>
      )}
      {touch && (
        <div className="absolute bottom-6 right-5 z-20 grid grid-cols-2 gap-3">
          {[['roll', 'ROLL'], ['attack', 'SLASH'], ['flask', 'CHAI'], ['lockon', 'LOCK'], ['use', 'USE']].map(([k, l]) => (
            <button key={k} onPointerDown={tb(k)} className="souls h-16 w-16 touch-none rounded-full border border-[#c9a45c] bg-black/60 text-xs text-[#e8dcc0] active:scale-95">{l}</button>
          ))}
        </div>
      )}
    </div>
  )
}
