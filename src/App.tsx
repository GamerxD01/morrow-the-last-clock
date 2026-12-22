import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useCap } from './cap/state'
import { probeAI } from './game/ai'
import { CapEnd, CapPlay, CapTitle } from './cap/Screens'
import { useBoss } from './boss/store'
import { BossEnd, BossTitle, Forging, Intro, Unsafe } from './boss/Screens'
import { SoulsPlay } from './souls/Play'

function Arcade({ onBack }: { onBack: () => void }) {
  const phase = useCap((s) => s.phase)
  const runId = useCap((s) => s.runId)
  return (
    <>
      {phase === 'title' && <button onClick={onBack} className="fixed left-4 top-4 z-50 font-mono text-xs uppercase tracking-wider text-parchment/70 hover:text-parchment">← final boss</button>}
      <AnimatePresence mode="wait">
        <motion.div key={phase === 'play' ? `play-${runId}` : phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-full">
          {phase === 'title' && <CapTitle />}
          {phase === 'play' && <CapPlay />}
          {phase === 'end' && <CapEnd />}
        </motion.div>
      </AnimatePresence>
    </>
  )
}

export default function App() {
  const [arcade, setArcade] = useState(false)
  const screen = useBoss((s) => s.screen)
  const runId = useBoss((s) => s.runId)
  useEffect(() => {
    probeAI()
    const id = new URLSearchParams(location.search).get('b')
    if (id && /^[a-z0-9]{6,12}$/.test(id)) useBoss.getState().open(id)
  }, [])
  if (arcade) return <div className="min-h-full bg-night"><Arcade onBack={() => setArcade(false)} /></div>
  return (
    <div className="min-h-full bg-night">
      <AnimatePresence mode="wait">
        <motion.div key={screen === 'play' ? `play-${runId}` : screen} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="min-h-full">
          {screen === 'title' && <BossTitle onArcade={() => setArcade(true)} />}
          {screen === 'forging' && <Forging />}
          {screen === 'unsafe' && <Unsafe />}
          {screen === 'intro' && <Intro />}
          {screen === 'play' && <SoulsPlay />}
          {screen === 'end' && <BossEnd />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
