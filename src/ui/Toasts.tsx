import { AnimatePresence, motion } from 'motion/react'
import { useGame } from '../game/store'

export function Toasts() {
  const toasts = useGame((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-3">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id} layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className={`rounded-md border-2 border-ink px-3 py-2 font-mono text-xs shadow-[3px_3px_0_#17181c] ${t.tone === 'good' ? 'bg-ok text-paper' : t.tone === 'bad' ? 'bg-danger text-paper' : 'bg-[#fbf8f1]'}`}
          >
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
