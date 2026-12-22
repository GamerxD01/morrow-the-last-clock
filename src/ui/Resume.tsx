import { useState } from 'react'
import { motion } from 'motion/react'
import { Flame } from 'lucide-react'
import { SKILLS } from '../game/content'
import { useGame } from '../game/store'

export default function Resume() {
  const confirm = useGame((s) => s.confirmResume)
  const [real, setReal] = useState<string[]>(['React', 'DSA'])
  const [padded, setPadded] = useState<string[]>([])

  const toggle = (s: string) => {
    if (real.includes(s)) { setReal(real.filter((x) => x !== s)); return }
    if (padded.includes(s)) { setPadded(padded.filter((x) => x !== s)); return }
    if (real.length < 4) setReal([...real, s])
  }
  const pad = (s: string) => {
    if (real.includes(s)) return
    setPadded(padded.includes(s) ? padded.filter((x) => x !== s) : padded.length < 3 ? [...padded, s] : padded)
  }
  const heat = padded.length * 14

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[1fr_320px] md:py-16">
      <section>
        <div className="label">Step 1 · build your resume</div>
        <h2 className="mt-2 text-4xl font-extrabold tracking-tight">What can you actually do?</h2>
        <p className="mt-2 max-w-lg text-ink-2">Pick up to 4 skills you genuinely know. Then decide how much to LARP.</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {SKILLS.map((s) => {
            const on = real.includes(s)
            const fake = padded.includes(s)
            return (
              <button
                key={s}
                onClick={() => toggle(s)}
                onContextMenu={(e) => { e.preventDefault(); pad(s) }}
                className={`rounded-md border-2 border-ink px-3 py-1.5 font-mono text-sm transition-[transform,background] duration-150 active:scale-95 ${on ? 'bg-ink text-paper' : fake ? 'bg-danger/15 line-through decoration-danger decoration-2' : 'bg-[#fbf8f1]'}`}
              >
                {s}
              </button>
            )
          })}
        </div>

        <div className="mt-10 border-t-2 border-dashed border-ink/40 pt-6">
          <div className="label flex items-center gap-2"><Flame size={14} /> Step 2 · pad it? (optional)</div>
          <p className="mt-2 max-w-lg text-ink-2">
            Add up to 3 skills you <em>don't</em> really have. More listings will match you. Every AI interviewer will try to catch you.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SKILLS.filter((s) => !real.includes(s)).map((s) => (
              <button
                key={s}
                onClick={() => pad(s)}
                className={`rounded-md border-2 px-3 py-1.5 font-mono text-sm transition-[transform,background] duration-150 active:scale-95 ${padded.includes(s) ? 'border-danger bg-danger text-paper' : 'border-ink/40 text-ink-2'}`}
              >
                {padded.includes(s) ? '+ ' : ''}{s}
              </button>
            ))}
          </div>
        </div>
      </section>

      <motion.aside layout className="card lift h-fit p-5">
        <div className="label">resume_final_FINAL_v3.pdf</div>
        <div className="mt-3 text-2xl font-bold">You</div>
        <div className="text-sm text-ink-2">B.Tech CSE · Final year · Open to work</div>
        <div className="mt-4 label">Skills</div>
        <ul className="mt-2 space-y-1 font-mono text-sm">
          {real.map((s) => <li key={s}>— {s}</li>)}
          {padded.map((s) => <li key={s} className="text-danger">— {s} <span className="text-xs">(trust me)</span></li>)}
          {!real.length && !padded.length && <li className="text-mute">empty. bold.</li>}
        </ul>
        <div className="mt-5">
          <div className="flex items-center justify-between font-mono text-xs"><span>LARP heat</span><span>{heat}/100</span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-ink">
            <motion.div className="h-full bg-danger" animate={{ width: `${heat}%` }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} />
          </div>
          <p className="mt-2 text-xs text-ink-2">{heat === 0 ? 'Fully honest. Fewer calls, cleaner interviews.' : heat < 30 ? 'A little seasoning. Risky but common.' : 'Peak LinkedIn energy. Hope you can talk your way out.'}</p>
        </div>
        <button disabled={!real.length} onClick={() => confirm(real, padded)} className="btn btn-primary mt-6 w-full">Start the season →</button>
      </motion.aside>
    </main>
  )
}
