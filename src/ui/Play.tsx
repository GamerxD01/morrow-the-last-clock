import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { Campus, BUILDINGS } from './Campus'
import { Hud } from './Hud'
import { Objective } from './Objective'
import { Toasts } from './Toasts'
import { Hostel } from './Hostel'
import { Cell } from './Cell'
import { Chai } from './Chai'
import { Library } from './Library'
import { FamilyCall } from './FamilyCall'
import { useGame } from '../game/store'
import type { Place } from '../game/types'

export default function Play() {
  const [place, setPlace] = useState<Place | null>(null)
  const [near, setNear] = useState<Place | null>(null)
  const [calling, setCalling] = useState(false)
  const hour = useGame((s) => s.hour)
  const day = useGame((s) => s.day)
  const called = useGame((s) => s.today.called)
  const mails = useGame((s) => s.mails)
  const apps = useGame((s) => s.apps)

  const enter = useCallback((p: Place) => {
    const s = useGame.getState()
    if (s.day >= 2 && !s.today.called && Math.random() < 0.4) { setCalling(true); return }
    setPlace(p)
  }, [])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlace(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  useEffect(() => { setPlace(null) }, [day])

  const unread = mails.filter((m) => !m.read).length
  const pending = {
    hostel: unread,
    cell: apps.filter((a) => a.status === 'interview').length,
    library: apps.filter((a) => a.status === 'oa').length,
    chai: 0,
  } as Record<Place, number>

  return (
    <main className="mx-auto flex min-h-full max-w-6xl flex-col gap-3 px-3 py-3 md:px-5 md:py-5">
      <Hud />
      <Objective />
      <div className="relative">
        <Campus onEnter={enter} onNear={setNear} paused={!!place || calling} hour={hour} />
        {/* badges over buildings */}
        {(Object.keys(BUILDINGS) as Place[]).map((p) => {
          const b = BUILDINGS[p]
          return pending[p] > 0 ? (
            <motion.span key={p} initial={{ scale: 0 }} animate={{ scale: 1 }} className="pointer-events-none absolute grid h-6 min-w-6 place-items-center rounded-full border-2 border-ink bg-danger px-1 font-mono text-xs font-bold text-paper"
              style={{ left: `${((b.x + b.w - 6) / 1000) * 100}%`, top: `${((b.y - 6) / 620) * 100}%` }}>{pending[p]}</motion.span>
          ) : null
        })}
        <AnimatePresence>
          {near && !place && !calling && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.16 }}
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md border-2 border-ink bg-ink px-3 py-1.5 font-mono text-xs text-paper">
              [E] enter {BUILDINGS[near].name} · {BUILDINGS[near].sub}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="text-center font-mono text-xs text-mute md:hidden">Tap a building to walk there.</p>
      <p className="hidden text-center font-mono text-xs text-mute md:block">WASD / arrows to walk · click a building to auto-walk · E to enter · Esc to leave</p>

      <AnimatePresence>
        {place && (
          <motion.div key="sheet" className="fixed inset-0 z-40 flex items-end justify-center bg-ink/30 p-0 md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} onPointerDown={(e) => { if (e.target === e.currentTarget) setPlace(null) }}>
            <motion.section
              initial={{ y: 24, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0, scale: 0.98 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="card lift relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-b-none md:rounded-b-[10px]"
            >
              <header className="flex items-center justify-between border-b-2 border-ink bg-paper-2 px-5 py-3">
                <div>
                  <div className="label">{BUILDINGS[place].sub}</div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{BUILDINGS[place].name}</h2>
                </div>
                <button className="btn btn-ghost" aria-label="Leave" onClick={() => setPlace(null)}><X size={18} /></button>
              </header>
              <div className="overflow-y-auto p-5">
                {place === 'hostel' && <Hostel close={() => setPlace(null)} />}
                {place === 'cell' && <Cell />}
                {place === 'chai' && <Chai />}
                {place === 'library' && <Library />}
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{calling && !called && <FamilyCall onDone={() => setCalling(false)} />}</AnimatePresence>
      <Toasts />
    </main>
  )
}
