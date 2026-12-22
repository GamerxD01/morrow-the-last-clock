import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useArcade } from './arcade/state'
import { probeAI } from './game/ai'
import { ClassSelect, DungeonEnd, DungeonPlay, DungeonTitle } from './dungeon/Screens'

export default function App() {
  const phase = useArcade((s) => s.phase)
  const runId = useArcade((s) => s.runId)
  useEffect(() => { probeAI() }, [])
  return (
    <div className="min-h-full bg-night">
      <AnimatePresence mode="wait">
        <motion.div key={phase === 'play' ? `play-${runId}` : phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-full">
          {phase === 'title' && <DungeonTitle />}
          {phase === 'class' && <ClassSelect />}
          {phase === 'play' && <DungeonPlay />}
          {phase === 'end' && <DungeonEnd />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
