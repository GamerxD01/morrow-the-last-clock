import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useGame } from './game/store'
import { probeAI } from './game/ai'
import Title from './ui/Title'
import Resume from './ui/Resume'
import Play from './ui/Play'
import End from './ui/End'

export default function App() {
  const phase = useGame((s) => s.phase)
  useEffect(() => { probeAI() }, [])
  return (
    <div className="grain min-h-full">
      <AnimatePresence mode="wait">
        <motion.div key={phase} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} className="min-h-full">
          {phase === 'title' && <Title />}
          {phase === 'resume' && <Resume />}
          {phase === 'play' && <Play />}
          {phase === 'end' && <End />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
