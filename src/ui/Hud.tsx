import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Brain, Flame, IndianRupee, Sparkles, TrendingUp, Volume2, VolumeX } from 'lucide-react'
import { isMuted, setMuted } from '../game/sfx'
import { useGame } from '../game/store'
import { aiStatus, onAiStatus } from '../game/ai'

const fmtHour = (h: number) => {
  const hh = Math.floor(h) % 24
  const mm = Math.round((h - Math.floor(h)) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

function Meter({ value, color, label, icon }: { value: number; color: string; label: string; icon: React.ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between font-mono text-[11px]"><span className="flex items-center gap-1">{icon}{label}</span><span>{Math.round(value)}</span></div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-[#fbf8f1]">
        <motion.div className="h-full" style={{ background: color }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ type: 'spring', stiffness: 220, damping: 28 }} />
      </div>
    </div>
  )
}

export function Hud() {
  const s = useGame()
  const [, f] = useState(0)
  useEffect(() => onAiStatus(() => f((n) => n + 1)), [])
  const offers = s.apps.filter((a) => a.status === 'offer').length
  const dayPct = ((s.hour - 9) / 15) * 100

  return (
    <div className="card grid grid-cols-2 items-center gap-x-5 gap-y-3 px-4 py-3 md:grid-cols-[auto_1fr_1fr_auto]">
      <div className="flex items-baseline gap-3">
        <div>
          <div className="label">Day</div>
          <div className="font-mono text-2xl font-semibold leading-none">{s.day}<span className="text-sm text-mute">/{s.maxDays}</span></div>
        </div>
        <div>
          <div className="label">Time</div>
          <div className={`font-mono text-2xl font-semibold leading-none ${s.hour >= 22 ? 'text-danger' : ''}`}>{fmtHour(s.hour)}</div>
        </div>
      </div>
      <div className="col-span-2 flex gap-4 md:col-span-1">
        <Meter value={s.sanity} color={s.sanity < 30 ? 'var(--color-danger)' : 'var(--color-ok)'} label="SANITY" icon={<Brain size={12} />} />
        <Meter value={s.heat} color="var(--color-danger)" label="LARP HEAT" icon={<Flame size={12} />} />
      </div>
      <div className="col-span-2 flex justify-between gap-4 font-mono text-sm md:col-span-1 md:justify-center">
        <span className="flex items-center gap-1" title="Cash"><IndianRupee size={14} />{s.cash.toLocaleString('en-IN')}</span>
        <span className="flex items-center gap-1" title="Aura"><Sparkles size={14} />{s.aura}</span>
        <span className="flex items-center gap-1" title="Clout"><TrendingUp size={14} />{s.clout}</span>
        <span className={`stamp text-[10px] ${offers ? 'text-ok' : 'text-mute'}`} style={{ transform: 'rotate(-4deg)' }}>{offers} offer{offers === 1 ? '' : 's'}</span>
      </div>
      <div className="hidden items-center gap-2 font-mono text-[11px] text-ink-2 md:flex" title={aiStatus.model ?? ''}>
        <span className={`h-2 w-2 rounded-full ${aiStatus.live ? 'bg-ok' : 'bg-mute'}`} />{aiStatus.live ? 'AI live' : 'offline brain'}
        <button className="ml-2 rounded p-1 hover:bg-ink/10" aria-label="Toggle sound" onClick={() => { setMuted(!isMuted()); f((n) => n + 1) }}>{isMuted() ? <VolumeX size={14} /> : <Volume2 size={14} />}</button>
      </div>
      <div className="col-span-2 h-1 overflow-hidden rounded-full bg-ink/10 md:col-span-4">
        <div className="h-full bg-ink transition-[width] duration-500" style={{ width: `${dayPct}%` }} />
      </div>
    </div>
  )
}
