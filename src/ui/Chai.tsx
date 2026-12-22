import { useState } from 'react'
import { motion } from 'motion/react'
import { Coffee, Loader2 } from 'lucide-react'
import { useGame } from '../game/store'
import { callAI, offlineReferral } from '../game/ai'

export function Chai() {
  const chai = useGame((s) => s.chai)
  const asked = useGame((s) => s.today.asked)
  const referral = useGame((s) => s.referral)
  const [ask, setAsk] = useState('')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<{ reply: string; granted: boolean; score: number } | null>(null)

  const go = async () => {
    if (!useGame.getState().spend(1)) return
    setBusy(true)
    const r = (await callAI<{ reply: string; granted: boolean; score: number }>('referral', { ask })) ?? offlineReferral(ask)
    setBusy(false)
    setRes(r)
    useGame.getState().grantReferral(r.granted)
    if (r.granted) useGame.getState().toast('Referral unlocked: it attaches to your next application.', 'good')
  }

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <div>
        <button className="btn btn-primary w-full" onClick={chai}><Coffee size={15} />Cutting chai · ₹20</button>
        <p className="mt-2 text-xs text-ink-2">+9 sanity, 30 min. Works twice a day. The third one is just water and hope.</p>
      </div>
      <div className="rounded-lg border-2 border-ink bg-[#fbf8f1] p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-sage font-bold">R</div>
          <div><div className="font-bold">Rohan bhaiya</div><div className="font-mono text-[11px] text-ink-2">2021 batch · SDE-1 · came back for the fest, stayed for the chai</div></div>
        </div>
        {referral && !res ? (
          <p className="mt-4 text-sm">"Referral is ready. Apply somewhere good, don't waste it on a Telegram HR."</p>
        ) : asked && !res ? (
          <p className="mt-4 text-sm">"Bas yaar, kal milte hain. One referral ask per day."</p>
        ) : res ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <p className="text-sm">"{res.reply}"</p>
            <span className={`stamp mt-3 text-xs ${res.granted ? 'text-ok' : 'text-danger'}`}>{res.granted ? 'referral granted' : 'no referral'}</span>
          </motion.div>
        ) : (
          <>
            <p className="mt-4 text-sm">"Haan bolo. Kya chahiye?"</p>
            <textarea value={ask} onChange={(e) => setAsk(e.target.value)} rows={3} className="mt-2 w-full rounded-md border-2 border-ink bg-white p-3 text-sm" placeholder="Ask for a referral. Be specific: which role, what you built, why him." />
            <button className="btn mt-2" disabled={busy || ask.trim().length < 6} onClick={go}>{busy && <Loader2 size={14} className="animate-spin" />}Ask · 1h</button>
            <p className="mt-1 font-mono text-[11px] text-ink-2">"bhaiya referral de do" has a 0% success rate. We checked.</p>
          </>
        )}
      </div>
    </div>
  )
}
