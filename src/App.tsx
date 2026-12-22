import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useCap } from './cap/state'
import { probeAI } from './game/ai'
import { CapEnd, CapPlay, CapTitle } from './cap/Screens'

export default function App() {
  const phase = useCap((s) => s.phase)
  const runId = useCap((s) => s.runId)
  useEffect(() => { probeAI() }, [])
  return (
    <div className="min-h-full bg-night">
      <AnimatePresence mode="wait">
        <motion.div key={phase === 'play' ? `play-${runId}` : phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-full">
          {phase === 'title' && <CapTitle />}
          {phase === 'play' && <CapPlay />}
          {phase === 'end' && <CapEnd />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
