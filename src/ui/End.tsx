import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Loader2, RotateCcw, Share2 } from 'lucide-react'
import { modeInfo, readStreak, useGame } from '../game/store'
import { callAI, offlineRoast } from '../game/ai'
import { SubmitScore } from './Leaderboard'

export default function End() {
  const s = useGame()
  const accepted = s.apps.find((a) => a.id === s.acceptedApp)
  const kind = s.endReason === 'offer' ? 'offer' : s.endReason === 'burnout' ? 'burnout' : s.endReason === 'broke' || s.stats.scamsFallen > 0 ? 'scammed' : s.stats.caught > 0 ? 'larp' : 'noOffer'
  const [card, setCard] = useState<{ title: string; roast: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const score = s.score()

  useEffect(() => {
    let live = true
    const summary = {
      outcome: s.endReason, day: s.day, of: s.maxDays, offer: accepted ? `${accepted.listing.role} at ${accepted.listing.company}` : null,
      paddedSkills: s.padded, larpHeat: s.heat, sanity: s.sanity, ...s.stats,
    }
    callAI<{ title: string; roast: string }>('roast', { summary }).then((r) => { if (live) setCard(r ?? offlineRoast(kind)) })
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    const text = `Placement SZN (${modeInfo[s.mode].label}): ${s.endReason === 'offer' ? `got an offer on day ${s.day}` : `no offer, ${s.endReason}`} · score ${score} · ${s.stats.scamsReported} scams caught · LARP heat ${s.heat}\n"${card?.title ?? ''}"\n${location.origin}`
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    } catch { /* cancelled */ }
  }

  const rows: [string, number | string][] = [
    ['Applications', s.stats.applied], ['Scams caught', s.stats.scamsReported], ['Scams fallen for', s.stats.scamsFallen], ['False alarms', s.stats.falseReports],
    ['Rejections', s.stats.rejects], ['Ghosted', s.stats.ghosts], ['Interviews', s.stats.interviews], ['Caught LARPing', s.stats.caught],
    ['Hustle posts', s.stats.posts], ['Referrals', s.stats.referrals],
  ]

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[1.1fr_1fr] md:py-16">
      <section>
        <div className="label">{modeInfo[s.mode].label} · season over on day {Math.min(s.day, s.maxDays)}</div>
        <motion.div initial={{ scale: 1.6, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.15 }}
          className={`stamp mt-6 text-5xl md:text-6xl ${s.endReason === 'offer' ? 'text-ok' : 'text-danger'}`}>
          {s.endReason === 'offer' ? 'Hired' : s.endReason === 'burnout' ? 'Burnt out' : s.endReason === 'broke' ? 'Broke' : 'Unplaced'}
        </motion.div>
        {accepted && <p className="mt-6 text-xl">{accepted.listing.role} at <b>{accepted.listing.company}</b>, {accepted.listing.stipend}.</p>}
        <div className="mt-8 min-h-28">
          {card ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="text-4xl font-extrabold leading-none tracking-tight">{card.title}</h2>
              <p className="mt-3 max-w-md text-lg leading-snug text-ink-2">{card.roast}</p>
            </motion.div>
          ) : <p className="flex items-center gap-2 font-mono text-sm text-ink-2"><Loader2 size={14} className="animate-spin" />writing your season review…</p>}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => s.begin(s.mode)}><RotateCcw size={15} />One more season</button>
          <button className="btn" onClick={share}><Share2 size={15} />{copied ? 'Copied!' : 'Share card'}</button>
          <button className="btn btn-ghost" onClick={() => useGame.setState({ phase: 'title' })}>Modes</button>
        </div>
      </section>

      <aside className="card lift h-fit p-5">
        <div className="flex items-baseline justify-between">
          <span className="label">score</span>
          <span className="font-mono text-4xl font-semibold">{score}</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 border-y-2 border-ink py-3 font-mono text-center">
          <div><div className="text-xl">{s.aura}</div><div className="label">aura</div></div>
          <div><div className="text-xl text-danger">{s.heat}</div><div className="label">larp heat</div></div>
          <div><div className="text-xl">{s.sanity}</div><div className="label">sanity</div></div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd className="font-mono">{v}</dd></div>)}
        </dl>
        {s.padded.length > 0 && <p className="mt-4 text-xs text-ink-2">Resume padding: <span className="text-danger">{s.padded.join(', ')}</span></p>}
        {s.mode === 'daily' && <p className="mt-2 font-mono text-xs">🔥 daily streak: {readStreak()} · new listings tomorrow</p>}
        <div className="mt-5 border-t-2 border-ink pt-4">
          <div className="label mb-2">{s.mode === 'daily' ? "today's leaderboard" : 'all-time leaderboard'}</div>
          <SubmitScore mode={s.mode} score={score} title={card?.title ?? ''} outcome={s.endReason ?? ''} heat={s.heat} />
        </div>
      </aside>
    </main>
  )
}
