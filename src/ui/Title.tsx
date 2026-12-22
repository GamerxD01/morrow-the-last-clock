import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Flame, Skull, Sunrise } from 'lucide-react'
import { modeInfo, readBest, readStreak, useGame } from '../game/store'
import { aiStatus, onAiStatus } from '../game/ai'
import type { Mode } from '../game/types'
import { Leaderboard } from './Leaderboard'

const MAPPING = [
  ['Fake internship listings', 'Cap or No Cap: spot the scam before you apply. Pay the "training fee" and lose ₹1,999.'],
  ['Padding your resume', 'LARP heat. Fake skills get you more calls, and AI interviewers probe every one.'],
  ['Recruiters ghosting you', 'Write a follow-up email. AI grades it like a recruiter skimming at 11 PM.'],
  ['Take-home assignments', 'You have 4 hours. Ship what they actually grade, not microservices.'],
  ['"Sharma ji ka beta got 32 LPA"', 'Family calls drain sanity. Hit zero and the season is over.'],
]

const MODES: { id: Mode; icon: typeof Flame; blurb: string }[] = [
  { id: 'daily', icon: Sunrise, blurb: 'Same listings for everyone today. Come back tomorrow, keep the streak.' },
  { id: 'classic', icon: Flame, blurb: '10 days, AI-generated listings every morning.' },
  { id: 'hell', icon: Skull, blurb: '7 days, more scams, less sanity. Mass hiring hell.' },
]

export default function Title() {
  const begin = useGame((s) => s.begin)
  const [, force] = useState(0)
  useEffect(() => onAiStatus(() => force((n) => n + 1)), [])
  const streak = readStreak()

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:py-14">
      <header className="flex items-center justify-between">
        <span className="label">Larpathon 2026 · a real problem, played</span>
        <span className="label hidden items-center gap-2 sm:flex">
          <span className={`inline-block h-2 w-2 rounded-full ${aiStatus.live ? 'bg-ok' : 'bg-mute'}`} />
          {aiStatus.live ? 'AI live' : 'AI warming up'}
        </span>
      </header>

      <section className="mt-10 grid gap-10 md:mt-16 md:grid-cols-[1.25fr_1fr] md:items-end">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
            className="text-[clamp(3.2rem,9vw,7.5rem)] font-extrabold leading-[0.88] tracking-[-0.04em]"
          >
            Placement<br />SZN<span className="text-marigold">.</span>
          </motion.h1>
          <p className="mt-6 max-w-md text-lg leading-snug text-ink-2">
            Final year. Ten days. One offer letter. Every listing could be a scam, every recruiter could ghost you,
            and every skill you fake on your resume is a question waiting to happen.
          </p>
          <p className="mt-3 font-mono text-sm text-ink">The more you LARP, the less you LARP.</p>
        </div>

        <div className="space-y-3">
          {MODES.map((m, i) => {
            const best = readBest(m.id)
            const Icon = m.icon
            return (
              <motion.button
                key={m.id}
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                onClick={() => begin(m.id)}
                className={`card lift group flex w-full items-start gap-4 p-4 text-left transition-transform duration-150 active:translate-x-[2px] active:translate-y-[2px] ${m.id === 'daily' ? 'bg-marigold!' : ''}`}
              >
                <Icon className="mt-1 shrink-0" size={22} strokeWidth={2.2} />
                <span className="flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-xl font-semibold">{modeInfo[m.id].label}</span>
                    {best > 0 && <span className="font-mono text-xs">best {best}</span>}
                  </span>
                  <span className="mt-1 block text-sm text-ink-2">{m.blurb}</span>
                  {m.id === 'daily' && streak > 0 && <span className="mt-1 block font-mono text-xs">🔥 {streak}-day streak</span>}
                </span>
              </motion.button>
            )
          })}
          <div className="pt-3">
            <div className="label mb-2">today's daily drive · top 5</div>
            <Leaderboard mode="daily" limit={5} />
          </div>
        </div>
      </section>

      <section className="mt-16 border-t-2 border-ink pt-6">
        <div className="label">The real problem → how you play it</div>
        <dl className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-2">
          {MAPPING.map(([p, m]) => (
            <div key={p} className="flex gap-4">
              <dt className="w-44 shrink-0 font-semibold leading-tight">{p}</dt>
              <dd className="text-sm leading-snug text-ink-2">{m}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-mute">
        <span>Move with WASD / arrows or tap. Press E to enter buildings.</span>
        <span>Built in 6 hours by a final-year student who is living this.</span>
      </footer>
    </main>
  )
}
