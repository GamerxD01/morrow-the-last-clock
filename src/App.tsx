import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useArcade } from './arcade/state'
import { probeAI } from './game/ai'
import { ArcadeEnd, ArcadePlay, ArcadeTitle } from './arcade/Screens'

export default function App() {
  const phase = useArcade((s) => s.phase)
  const runId = useArcade((s) => s.runId)
  useEffect(() => { probeAI() }, [])
  return (
    <div className="grain min-h-full">
      <AnimatePresence mode="wait">
        <motion.div key={phase === 'play' ? `play-${runId}` : phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-full">
          {phase === 'title' && <ArcadeTitle />}
          {phase === 'play' && <ArcadePlay />}
          {phase === 'end' && <ArcadeEnd />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
