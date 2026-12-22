import { AnimatePresence, motion } from 'motion/react'
import { Target } from 'lucide-react'
import { useGame } from '../game/store'

export function Objective() {
  const text = useGame((s) => {
    const by = (st: string) => s.apps.some((a) => a.status === st)
    if (by('offer')) return 'Offer letter in your inbox. Accept it at the Hostel, or gamble for a better one.'
    if (s.mails.some((m) => m.kind === 'scam' && !m.resolved)) return 'Someone "selected" you. Check the Hostel inbox before you pay anyone anything.'
    if (by('interview')) return 'Interview invite! Head to the Placement Cell. They will ask about everything on your resume.'
    if (by('oa')) return 'Take-home waiting. Go to the Library and spend your 4 hours wisely.'
    if (s.hour >= 22) return 'It is late. Sleeping at the Hostel restores sanity.'
    if (s.listings.some((l) => !l.verdict)) return 'New listings on HireBazaar (Hostel laptop). Apply to the real ones, call CAP on the scams.'
    if (by('ghosted') && s.apps.some((a) => a.status === 'ghosted' && !a.followedUp)) return 'You got ghosted. Write a follow-up from the Hostel tracker.'
    if (!s.today.asked && !s.referral) return 'Applications respond tomorrow. Ask Rohan bhaiya at the Chai Tapri for a referral, or post on LinkedOut.'
    return 'Nothing left today. Sleep at the Hostel to see who replied.'
  })
  return (
    <div className="flex items-center gap-2 overflow-hidden rounded-md border-2 border-ink bg-marigold px-3 py-2 text-sm">
      <Target size={15} className="shrink-0" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={text} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>{text}</motion.span>
      </AnimatePresence>
    </div>
  )
}
