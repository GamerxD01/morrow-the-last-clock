import { useEffect, useState } from 'react'
import { sfx } from '../game/sfx'
import { motion } from 'motion/react'
import { PhoneIncoming } from 'lucide-react'
import { FAMILY_CALLS, FAMILY_CHOICES } from '../game/content'
import { useGame } from '../game/store'

export function FamilyCall({ onDone }: { onDone: () => void }) {
  const [call] = useState(() => FAMILY_CALLS[Math.floor(Math.random() * FAMILY_CALLS.length)])
  const [picked, setPicked] = useState<(typeof FAMILY_CHOICES)[number] | null>(null)
  useEffect(() => { if (picked) return; sfx('ring'); const t = setInterval(() => sfx('ring'), 1600); return () => clearInterval(t) }, [picked])
  const choose = (c: (typeof FAMILY_CHOICES)[number]) => {
    setPicked(c)
    useGame.getState().family(c.sanity - 8, c.larp ?? 0)
  }
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ y: 30, rotate: -2, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="card lift w-full max-w-md p-5">
        <div className="flex items-center gap-3">
          <motion.div animate={{ rotate: [0, -12, 12, -8, 8, 0] }} transition={{ repeat: picked ? 0 : Infinity, duration: 0.9, repeatDelay: 0.4 }} className="grid h-12 w-12 place-items-center rounded-full border-2 border-ink bg-ok text-paper"><PhoneIncoming size={20} /></motion.div>
          <div><div className="label">incoming call</div><div className="text-xl font-bold">{call.who}</div></div>
        </div>
        <p className="mt-4 text-lg leading-snug">"{call.line}"</p>
        {!picked ? (
          <div className="mt-4 space-y-2">
            {FAMILY_CHOICES.map((c) => (
              <button key={c.id} className="btn w-full justify-start text-left" onClick={() => choose(c)}>{c.text}</button>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-sm">{picked.note}</p>
            <p className="mt-1 font-mono text-xs text-ink-2">sanity {picked.sanity - 8 >= 0 ? '+' : ''}{picked.sanity - 8}{picked.larp ? ` · LARP heat +${picked.larp}` : ''}</p>
            <button className="btn btn-primary mt-4" onClick={onDone}>Hang up</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
