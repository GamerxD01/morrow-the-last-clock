import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BedDouble, BriefcaseBusiness, Ghost, Loader2, Mail as MailIcon, Megaphone, ShieldAlert } from 'lucide-react'
import { useGame } from '../game/store'
import { useShallow } from 'zustand/react/shallow'
import { callAI, offlineFollowup } from '../game/ai'
import { offlineHustle } from '../game/content'
import type { Listing, Mail } from '../game/types'

type Tab = 'board' | 'inbox' | 'apps' | 'post' | 'sleep'

export function Hostel({ close }: { close: () => void }) {
  const unread = useGame((s) => s.mails.filter((m) => !m.read).length)
  const ghosted = useGame((s) => s.apps.filter((a) => a.status === 'ghosted' && !a.followedUp).length)
  const [tab, setTab] = useState<Tab>(unread ? 'inbox' : 'board')
  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'board', label: 'HireBazaar', icon: <BriefcaseBusiness size={15} /> },
    { id: 'inbox', label: 'Inbox', icon: <MailIcon size={15} />, badge: unread },
    { id: 'apps', label: 'Tracker', icon: <Ghost size={15} />, badge: ghosted },
    { id: 'post', label: 'LinkedOut', icon: <Megaphone size={15} /> },
    { id: 'sleep', label: 'Sleep', icon: <BedDouble size={15} /> },
  ]
  return (
    <div>
      <nav className="-mx-1 mb-5 flex gap-1 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-md border-2 px-3 py-1.5 font-mono text-xs font-semibold transition-colors duration-150 ${tab === t.id ? 'border-ink bg-ink text-paper' : 'border-transparent hover:border-ink/30'}`}>
            {t.icon}{t.label}
            {!!t.badge && <span className="ml-1 rounded-full bg-danger px-1.5 text-[10px] text-paper">{t.badge}</span>}
          </button>
        ))}
      </nav>
      {tab === 'board' && <Board />}
      {tab === 'inbox' && <Inbox />}
      {tab === 'apps' && <Tracker />}
      {tab === 'post' && <Post />}
      {tab === 'sleep' && <Sleep close={close} />}
    </div>
  )
}

function Board() {
  const listings = useGame((s) => s.listings)
  const loading = useGame((s) => s.listingsLoading)
  const skills = useGame(useShallow((s) => [...s.realSkills, ...s.padded]))
  const day = useGame((s) => s.day)
  if (loading) {
    return (
      <div className="space-y-3">
        <p className="flex items-center gap-2 font-mono text-xs text-ink-2"><Loader2 size={14} className="animate-spin" /> Recruiters are posting day {day} listings…</p>
        {[0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-lg border-2 border-ink/20 bg-paper-2" />)}
      </div>
    )
  }
  return (
    <div>
      <p className="mb-4 text-sm text-ink-2">Day {day} listings. Some of these are scams. Call <b>CAP</b> on the fakes for aura. Applying costs 30 min.</p>
      <div className="space-y-3">
        {listings.map((l) => <ListingCard key={l.id} l={l} skills={skills} />)}
      </div>
    </div>
  )
}

function ListingCard({ l, skills }: { l: Listing; skills: string[] }) {
  const { apply, report, skip } = useGame.getState()
  const done = l.verdict
  const [shake, setShake] = useState(false)
  return (
    <motion.article layout className={`relative rounded-lg border-2 border-ink bg-[#fbf8f1] p-4 ${shake ? 'shake' : ''} ${done ? 'opacity-80' : ''}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-lg font-bold leading-tight">{l.role}</div>
          <div className="text-sm">{l.company} · <span className="text-ink-2">{l.location} · {l.workMode}</span></div>
        </div>
        <div className="font-mono text-sm font-semibold">{l.stipend}</div>
      </div>
      <p className="mt-2 text-sm leading-snug">{l.blurb}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {l.skills.map((s) => {
          const m = skills.some((k) => k.toLowerCase() === s.toLowerCase())
          return <span key={s} className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${m ? 'border-ink bg-marigold/60' : 'border-ink/30 text-ink-2'}`}>{s}</span>
        })}
      </div>
      <div className="mt-3 grid gap-1 font-mono text-[11px] text-ink-2 sm:grid-cols-2">
        <span>contact: {l.contact}</span><span>apply via: {l.applyVia}</span>
      </div>
      {!done ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => apply(l.id)}>Apply · 30m</button>
          <button className="btn" onClick={() => { if (!l.isScam) { setShake(true); setTimeout(() => setShake(false), 400) } report(l.id) }}><ShieldAlert size={14} />CAP (scam)</button>
          <button className="btn btn-ghost" onClick={() => skip(l.id)}>Skip</button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3">
          <span className={`stamp text-xs ${done === 'reported' ? (l.isScam ? 'text-ok' : 'text-danger') : done === 'applied' ? 'text-ink' : 'text-mute'}`}>
            {done === 'reported' ? (l.isScam ? 'scam caught' : 'false alarm') : done}
          </span>
          {done === 'reported' && l.isScam && <span className="text-xs text-ink-2">Red flags: {l.redFlags.join(' · ')}</span>}
        </div>
      )}
    </motion.article>
  )
}

function Inbox() {
  const mails = useGame(useShallow((s) => [...s.mails].reverse()))
  const [open, setOpen] = useState<string | null>(mails[0]?.id ?? null)
  const m = mails.find((x) => x.id === open)
  const read = useGame((s) => s.readMail)
  if (!mails.length) return <p className="text-ink-2">Inbox zero. Suspiciously quiet.</p>
  return (
    <div className="grid gap-4 md:grid-cols-[240px_1fr]">
      <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
        {mails.map((x) => (
          <li key={x.id}>
            <button onClick={() => { setOpen(x.id); read(x.id) }}
              className={`w-full rounded-md border-2 px-3 py-2 text-left transition-colors duration-150 ${open === x.id ? 'border-ink bg-paper-2' : 'border-transparent hover:border-ink/25'}`}>
              <div className="flex items-center gap-2">
                {!x.read && <span className="h-2 w-2 shrink-0 rounded-full bg-danger" />}
                <span className={`truncate text-sm ${x.read ? '' : 'font-bold'}`}>{x.subject}</span>
              </div>
              <div className="truncate font-mono text-[11px] text-ink-2">Day {x.day} · {x.from}</div>
            </button>
          </li>
        ))}
      </ul>
      <AnimatePresence mode="wait">{m && <MailView key={m.id} m={m} onSeen={() => read(m.id)} />}</AnimatePresence>
    </div>
  )
}

function MailView({ m, onSeen }: { m: Mail; onSeen: () => void }) {
  const { scamReply, acceptOffer } = useGame.getState()
  const resolved = useGame((s) => s.mails.find((x) => x.id === m.id)?.resolved)
  const app = useGame((s) => s.apps.find((a) => a.id === m.appId))
  useEffect(() => { if (!m.read) onSeen() }, [m.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.article initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="rounded-lg border-2 border-ink bg-[#fbf8f1] p-4">
      <div className="font-mono text-[11px] text-ink-2">from {m.from} · day {m.day}</div>
      <h3 className="mt-1 text-lg font-bold leading-tight">{m.subject}</h3>
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{m.body}</p>
      {m.kind === 'scam' && !resolved && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-danger" onClick={() => scamReply(m.id, true)}>Pay ₹1,999 via UPI</button>
          <button className="btn" onClick={() => scamReply(m.id, false)}><ShieldAlert size={14} />Report scam</button>
        </div>
      )}
      {m.kind === 'scam' && resolved && <p className="mt-3 font-mono text-xs">{app?.status === 'scammed' ? 'You paid. HR Priya has left the chat.' : 'Reported. A real company never asks you to pay.'}</p>}
      {m.kind === 'oa' && app?.status === 'oa' && <p className="mt-3 font-mono text-xs">→ Walk to the Library to do this take-home.</p>}
      {m.kind === 'interview' && app?.status === 'interview' && <p className="mt-3 font-mono text-xs">→ Walk to the Placement Cell for the interview.</p>}
      {m.kind === 'offer' && app?.status === 'offer' && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => acceptOffer(app.id)}>Accept offer & end season</button>
          <span className="self-center text-xs text-ink-2">or keep hunting for a better one</span>
        </div>
      )}
    </motion.article>
  )
}

const STATUS: Record<string, string> = {
  applied: 'waiting', ghosted: 'ghosted 👻', oa: 'take-home pending', takehome_done: 'submitted', interview: 'interview!', offer: 'OFFER',
  rejected: 'rejected', scam_hook: 'check inbox', scammed: 'scammed', dodged: 'scam dodged',
}

function Tracker() {
  const apps = useGame((s) => s.apps)
  const [writing, setWriting] = useState<string | null>(null)
  if (!apps.length) return <p className="text-ink-2">No applications yet. HireBazaar is waiting.</p>
  return (
    <div className="space-y-2">
      {apps.map((a) => (
        <div key={a.id} className="rounded-md border-2 border-ink/80 bg-[#fbf8f1] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate font-semibold">{a.listing.role} · {a.listing.company}</div>
              <div className="font-mono text-[11px] text-ink-2">applied day {a.dayApplied}{a.referred ? ' · referred' : ''}{a.followedUp ? ' · followed up' : ''}</div>
            </div>
            <span className={`font-mono text-xs font-semibold ${a.status === 'offer' ? 'text-ok' : a.status === 'rejected' || a.status === 'scammed' ? 'text-danger' : ''}`}>{STATUS[a.status]}</span>
          </div>
          {a.status === 'ghosted' && !a.followedUp && (writing === a.id ? <FollowUp appId={a.id} onDone={() => setWriting(null)} /> : (
            <button className="btn mt-3" onClick={() => setWriting(a.id)}>Write a follow-up · 1h</button>
          ))}
        </div>
      ))}
    </div>
  )
}

function FollowUp({ appId, onDone }: { appId: string; onDone: () => void }) {
  const app = useGame((s) => s.apps.find((a) => a.id === appId))!
  const [text, setText] = useState(`Hi team,\n\nI applied for the ${app.listing.role} role at ${app.listing.company} on day ${app.dayApplied}. `)
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<{ score: number; verdict: string; revived: boolean } | null>(null)
  const send = async () => {
    if (!useGame.getState().spend(1)) return
    setBusy(true)
    const r = (await callAI<{ score: number; verdict: string; revived: boolean }>('followup', { company: app.listing.company, role: app.listing.role, email: text })) ?? offlineFollowup(text, app.listing.company, app.listing.role)
    setBusy(false)
    setRes(r)
    setTimeout(() => { useGame.getState().followUp(appId, r.revived); onDone() }, 2600)
  }
  return (
    <div className="mt-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className="w-full rounded-md border-2 border-ink bg-white p-3 text-sm" />
      <div className="mt-2 flex items-center gap-3">
        <button className="btn btn-primary" disabled={busy || !!res || text.trim().length < 15} onClick={send}>{busy ? <Loader2 size={14} className="animate-spin" /> : null}Send</button>
        {res && (
          <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-sm">
            <b className={res.revived ? 'text-ok' : 'text-danger'}>{res.score}/100</b> · <i>"{res.verdict}"</i>
          </motion.span>
        )}
      </div>
      <p className="mt-1 font-mono text-[11px] text-ink-2">A recruiter skims this in 4 seconds. Short, specific, link to something you built.</p>
    </div>
  )
}

function Post() {
  const posted = useGame((s) => s.today.posted)
  const day = useGame((s) => s.day)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<{ post: string; cringe: number; likes: number; comment: string } | null>(null)
  if (posted) return <p className="text-ink-2">You already posted today. Even LinkedOut has limits. Barely.</p>
  const gen = async () => {
    setBusy(true)
    const r = (await callAI<typeof draft>('hustle', { input, day })) ?? offlineHustle(input, day)
    setBusy(false)
    setDraft(r)
  }
  return (
    <div>
      <p className="text-sm text-ink-2">Clout brings more listings and recruiter attention. Every cringe post also raises your <b className="text-danger">LARP heat</b>, and interviewers will dig harder.</p>
      <label className="label mt-4 block">What actually happened today?</label>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} placeholder="got rejected by 2 startups and ate maggi" className="mt-1 w-full rounded-md border-2 border-ink bg-white p-3 text-sm" />
      <button className="btn btn-primary mt-2" disabled={busy || input.trim().length < 4} onClick={gen}>{busy && <Loader2 size={14} className="animate-spin" />}Make it LinkedIn</button>
      <AnimatePresence>
        {draft && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-lg border-2 border-ink bg-white p-4">
            <div className="flex items-center gap-2"><div className="h-9 w-9 rounded-full border-2 border-ink bg-marigold" /><div><div className="text-sm font-bold">You</div><div className="font-mono text-[11px] text-ink-2">Aspiring SDE | Open to work | 🚀</div></div></div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{draft.post}</p>
            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-ink-2"><span>👍 {draft.likes} · 💬 "{draft.comment}"</span><span className="text-danger">cringe {draft.cringe}/100</span></div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-danger" onClick={() => { useGame.getState().posted(draft.cringe, draft.likes); useGame.getState().toast(`Posted. +${Math.round(draft.likes / 6)} clout, +${Math.round(draft.cringe / 4)} LARP heat`, 'meh') }}>Post it · 30m</button>
              <button className="btn" onClick={() => setDraft(null)}>Delete. Stay humble.</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Sleep({ close }: { close: () => void }) {
  const s = useGame()
  const pending = s.listings.filter((l) => !l.verdict).length
  return (
    <div>
      <p className="text-ink-2">End day {s.day}. Responses to today's applications arrive tomorrow morning. Sleep restores sanity. Rejections overnight take some back.</p>
      {pending > 0 && <p className="mt-2 font-mono text-xs text-danger">{pending} listing{pending > 1 ? 's' : ''} still unchecked on HireBazaar.</p>}
      {s.day === s.maxDays && <p className="mt-2 font-mono text-xs text-danger">This is the last day of the season.</p>}
      <button className="btn btn-primary mt-4" onClick={() => { close(); s.sleep() }}><BedDouble size={15} />Sleep till 9 AM</button>
    </div>
  )
}
