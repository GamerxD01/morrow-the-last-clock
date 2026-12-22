import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Heart, MessageCircle, Send } from 'lucide-react'
import { useBoss } from '../boss/store'
import { sfx } from '../game/sfx'
import { ps } from './Realm'

const REELS = [
  'POV: you said "just 5 minutes" at 11 PM', 'Sigma grindset: wake up at 4 AM (to scroll)', 'Bro really thought he could beat the boss without stretching first',
  'This AI tool will make you a 10x developer (link in bio)', 'Day 47 of telling my mom I am studying', '"Unpaid internship" is a funny way to spell volunteering',
  'Me pretending to read the syllabus', 'Why does the mess paneer taste like regret', 'Ranking every chai in campus (part 32)', 'He said no cap but the cap was visible from space',
  'Watch till the end 💀', 'Nobody: / The group project member: *seen*', 'My screen time report just filed a complaint', 'Teacher: open your books. Me: opens Instagram',
  'If you see this, the boss is behind you', 'Rate my setup: 1 bed, 0 plans', 'Brainrot level: I hear reels in my sleep', 'Touch grass challenge (failed)',
  'Plot twist: the real final boss was the scroll', 'Corporate wants you to find the difference between "hustle" and "burnout"', 'They are LARPing and they know it',
  'Studying for 10 minutes then rewarding myself with 3 hours', 'Free iPhone giveaway!!! (it is cap)', 'Deleting insta for 1 day (reinstalled in 6 min)',
]
const HANDLES = ['@sigma.grindset', '@brainrot.daily', '@chai.reviews', '@hostel.memes', '@linkedin.lunatic', '@cap.detector', '@4am.thoughts', '@placement.szn']
const GRADS = ['from-[#ff3d7f] to-[#7a2cff]', 'from-[#ffb03a] to-[#ff3d3d]', 'from-[#2bd9ff] to-[#3a5cff]', 'from-[#5aff8a] to-[#0a8a6a]', 'from-[#ff7a3a] to-[#7a1a8a]', 'from-[#1a1a2e] to-[#6a2a8a]']
const EMO = ['💀', '😭', '🗿', '🔥', '🧢', '😵‍💫', '🤡', '📉', '🫠']

/** In-game phone. Doomscrolling heals a little, but your feet stop and the brainrot rises. */
export function Phone() {
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)
  const [rot, setRot] = useState(0)
  const [stun, setStun] = useState(false)
  const scrolls = useRef(0)
  const lastWheel = useRef(0)

  useEffect(() => { ps.phone = open || stun }, [open, stun])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 't' || stun) return
      const st = useBoss.getState(); if (st.screen !== 'play' || st.dead || st.cine >= 0) return
      setOpen((o) => {
        if (o && scrolls.current >= 8) { st.flash('YOU TOUCHED GRASS', `Closed the app after ${scrolls.current} reels. +250`, 1800); useBoss.setState({ score: st.score + 250 }) }
        if (!o) { scrolls.current = 0; sfx('meh') }
        return !o
      })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [stun])
  // brainrot slowly decays when the phone is away
  useEffect(() => { const iv = setInterval(() => { if (!ps.phone) setRot((r) => Math.max(0, r - 2)) }, 500); return () => clearInterval(iv) }, [])

  const scroll = () => {
    if (!open) return
    const now = performance.now(); if (now - lastWheel.current < 260) return
    lastWheel.current = now
    setI((n) => n + 1); scrolls.current++
    const st = useBoss.getState()
    useBoss.setState({ hp: Math.min(100, st.hp + 2), score: st.score + 5 })
    sfx('tap')
    setRot((r) => {
      const n = r + 9
      if (n >= 100) {
        setOpen(false); setStun(true)
        st.flash('BRAINROTTED', 'You scrolled too far. Your body stopped working.', 2600)
        setTimeout(() => { setStun(false); setRot(40) }, 3000)
        return 100
      }
      return n
    })
  }
  useEffect(() => {
    const w = (e: WheelEvent) => { if (open && e.deltaY > 0) scroll() }
    const m = (e: MouseEvent) => { if (open && e.button === 0) scroll() }
    window.addEventListener('wheel', w, { passive: true }); window.addEventListener('mousedown', m)
    return () => { window.removeEventListener('wheel', w); window.removeEventListener('mousedown', m) }
  })

  const spec = useBoss((s) => s.spec)
  const lies = spec?.phases.flatMap((p) => p.lies) ?? []
  const caption = i % 4 === 3 && lies.length ? lies[i % lies.length] : REELS[(i * 7) % REELS.length]
  return (
    <>
      <div className="souls pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 text-[11px] tracking-[0.3em] text-[#e8dcc0]/70">T · {open ? 'PUT THE PHONE DOWN' : 'DOOMSCROLL'}</div>
      {rot > 0 && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 z-10 w-56 -translate-x-1/2">
          <div className="text-center font-mono text-[10px] uppercase tracking-widest text-[#ff8ad8]">brainrot {Math.round(rot)}%</div>
          <div className="mt-0.5 h-1.5 bg-black/60"><div className="h-full bg-gradient-to-r from-[#ff3d7f] to-[#7a2cff]" style={{ width: `${rot}%` }} /></div>
        </div>
      )}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ y: 420, rotate: 8 }} animate={{ y: 0, rotate: -3 }} exit={{ y: 460, rotate: 10 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            className="absolute bottom-[-30px] right-[12%] z-30 h-[460px] w-[232px] rounded-[34px] border-[6px] border-[#111] bg-black p-1.5 shadow-[0_30px_80px_#000]">
            <div className="absolute left-1/2 top-2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-[#111]" />
            <AnimatePresence mode="popLayout">
              <motion.div key={i} initial={{ y: 380 }} animate={{ y: 0 }} exit={{ y: -380 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className={`relative h-full w-full overflow-hidden rounded-[26px] bg-gradient-to-br ${GRADS[i % GRADS.length]}`}>
                <div className="absolute inset-0 grid place-items-center text-[90px] opacity-90">{EMO[(i * 5) % EMO.length]}</div>
                <div className="absolute inset-x-3 bottom-14 text-[15px] font-extrabold leading-tight text-white [text-shadow:0_2px_6px_#000]">{caption}</div>
                <div className="absolute bottom-6 left-3 text-[11px] font-semibold text-white/85">{HANDLES[i % HANDLES.length]} · Follow</div>
                <div className="absolute bottom-16 right-2 flex flex-col items-center gap-3 text-white">
                  <Heart size={22} fill="white" /><span className="-mt-2 text-[10px]">{(i * 37 + 12) % 999}k</span>
                  <MessageCircle size={22} /><Send size={20} />
                </div>
                <div className="absolute inset-x-0 top-6 text-center text-[11px] font-bold text-white/80">Reels · scroll ↓</div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
