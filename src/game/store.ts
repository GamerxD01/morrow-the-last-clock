import { create } from 'zustand'
import type { Application, Listing, LogEvent, Mail, Mode, Place } from './types'
import { offlineListings } from './content'
import { callAI } from './ai'
import { sfx } from './sfx'
import { clamp, hashString, mulberry32, todayKey, uid } from './rng'

export type Panel = null | 'board' | 'inbox' | 'post' | 'interview' | 'takehome' | 'chai' | 'family' | 'sleep' | 'pause'
export type EndReason = 'offer' | 'burnout' | 'broke' | 'timeout'

const MODES: Record<Mode, { days: number; sanity: number; cash: number; scams: () => number; label: string }> = {
  classic: { days: 10, sanity: 85, cash: 3000, scams: () => (Math.random() < 0.5 ? 1 : 2), label: 'Classic Season' },
  daily: { days: 7, sanity: 80, cash: 3000, scams: () => 2, label: 'Daily Drive' },
  hell: { days: 7, sanity: 65, cash: 2000, scams: () => 2, label: 'Mass Hiring Hell' },
}
export const modeInfo = MODES

export interface Stats {
  applied: number; scamsReported: number; scamsFallen: number; falseReports: number; rejects: number; ghosts: number
  interviews: number; caught: number; posts: number; takeHomes: number; followUps: number; referrals: number; familyLarp: number
}
const emptyStats = (): Stats => ({ applied: 0, scamsReported: 0, scamsFallen: 0, falseReports: 0, rejects: 0, ghosts: 0, interviews: 0, caught: 0, posts: 0, takeHomes: 0, followUps: 0, referrals: 0, familyLarp: 0 })

interface Toast { id: string; text: string; tone: 'good' | 'bad' | 'meh' }

interface S {
  phase: 'title' | 'resume' | 'play' | 'end'
  mode: Mode
  seed: number
  day: number
  hour: number
  maxDays: number
  sanity: number
  cash: number
  aura: number
  clout: number
  heat: number
  realSkills: string[]
  padded: string[]
  listings: Listing[]
  listingsLoading: boolean
  apps: Application[]
  mails: Mail[]
  referral: boolean
  today: { chai: number; asked: boolean; posted: boolean; called: boolean }
  stats: Stats
  log: LogEvent[]
  toasts: Toast[]
  panel: Panel
  activeApp: string | null
  near: Place | null
  endReason: EndReason | null
  acceptedApp: string | null

  setPanel: (p: Panel, app?: string | null) => void
  setNear: (p: Place | null) => void
  toast: (text: string, tone?: Toast['tone']) => void
  dropToast: (id: string) => void
  begin: (mode: Mode) => void
  confirmResume: (real: string[], padded: string[]) => void
  loadDay: (day: number) => Promise<void>
  spend: (h: number) => boolean
  hit: (sanity: number, why?: string) => void
  apply: (id: string) => void
  report: (id: string) => void
  skip: (id: string) => void
  sleep: (forced?: boolean) => void
  scamReply: (mailId: string, pay: boolean) => void
  followUp: (appId: string, revived: boolean) => void
  finishTakeHome: (appId: string, score: number, hours: number) => void
  finishInterview: (appId: string, offer: boolean, caught: boolean, quality: number) => void
  chai: () => void
  grantReferral: (granted: boolean) => void
  posted: (cringe: number, likes: number) => void
  family: (sanity: number, larp: number) => void
  acceptOffer: (appId: string) => void
  end: (r: EndReason) => void
  readMail: (id: string) => void
  score: () => number
}

const matchCount = (l: Listing, skills: string[]) => l.skills.filter((s) => skills.some((k) => k.toLowerCase() === s.toLowerCase())).length

export const useGame = create<S>((set, get) => ({
  phase: 'title', mode: 'classic', seed: 1, day: 1, hour: 9, maxDays: 10, sanity: 85, cash: 3000, aura: 0, clout: 0, heat: 0,
  realSkills: [], padded: [], listings: [], listingsLoading: false, apps: [], mails: [], referral: false,
  today: { chai: 0, asked: false, posted: false, called: false }, stats: emptyStats(), log: [], toasts: [], panel: null,
  activeApp: null, near: null, endReason: null, acceptedApp: null,

  setPanel: (panel, app = null) => set({ panel, activeApp: app ?? get().activeApp }),
  setNear: (near) => set({ near }),
  toast: (text, tone = 'meh') => {
    const id = uid()
    sfx(tone)
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }], log: [...s.log, { day: s.day, text, tone }] }))
    setTimeout(() => get().dropToast(id), 3600)
  },
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  begin: (mode) => {
    const m = MODES[mode]
    const seed = mode === 'daily' ? hashString(todayKey()) : Math.floor(Math.random() * 1e9)
    set({
      phase: 'resume', mode, seed, day: 1, hour: 9, maxDays: m.days, sanity: m.sanity, cash: m.cash, aura: 0, clout: 0, heat: 0,
      apps: [], mails: [], listings: [], referral: false, stats: emptyStats(), log: [], panel: null, endReason: null, acceptedApp: null,
      today: { chai: 0, asked: false, posted: false, called: false },
    })
  },

  confirmResume: (realSkills, padded) => {
    set({
      realSkills, padded, heat: padded.length * 14, phase: 'play',
      mails: [{
        id: uid(), day: 1, from: 'Placement Cell', subject: 'Placement season is LIVE', kind: 'info', read: false,
        body: `Listings drop every morning on your laptop. Some are scams. Apply smart, survive ${get().maxDays} days, land one offer.\n\nTip: whatever you put on your resume, interviewers WILL ask about.`,
      }],
    })
    get().loadDay(1)
  },

  loadDay: async (day) => {
    const s = get()
    const all = [...s.realSkills, ...s.padded]
    const scamCount = MODES[s.mode].scams()
    const base = offlineListings({ day, seed: s.seed, skills: all, scamCount, clout: s.clout })
    set({ listings: base, listingsLoading: s.mode !== 'daily' })
    if (s.mode === 'daily') return // same offline board for everyone today = fair leaderboard
    const scamSlots = base.map((l, i) => (l.isScam ? i : -1)).filter((i) => i >= 0)
    const res = await callAI<{ listings: Omit<Listing, 'id' | 'day'>[] }>('listings', { day, skills: all, count: base.length, scamSlots, clout: s.clout }, 16000)
    if (get().day !== day) return
    if (res?.listings?.length) set({ listings: res.listings.map((l) => ({ ...l, id: uid(), day })) as Listing[] })
    set({ listingsLoading: false })
  },

  spend: (h) => {
    const s = get()
    const nh = s.hour + h
    if (nh > 24) { s.toast('Not enough hours left today. Go sleep.', 'bad'); return false }
    set({ hour: nh })
    if (nh >= 22) s.hit(-3, 'Late-night grind')
    return true
  },

  hit: (d, why) => {
    const sanity = clamp(get().sanity + d, 0, 100)
    set({ sanity })
    if (why && d <= -8) get().toast(`${why} (${d} sanity)`, 'bad')
    if (sanity <= 0) get().end('burnout')
  },

  apply: (id) => {
    const s = get()
    const l = s.listings.find((x) => x.id === id)
    if (!l || l.verdict) return
    if (!s.spend(0.5)) return
    sfx('tap')
    const all = [...s.realSkills, ...s.padded]
    const app: Application = {
      id: uid(), listing: l, status: 'applied', dayApplied: s.day, resolveOn: s.day + 1, referred: s.referral && !l.isScam, followedUp: false,
      boost: matchCount(l, all) * 0.09 + Math.min(s.clout, 120) / 500,
    }
    if (app.referred) s.toast(`Rohan bhaiya's referral attached to ${l.company}`, 'good')
    set((st) => ({
      apps: [...st.apps, app], referral: app.referred ? false : st.referral,
      listings: st.listings.map((x) => (x.id === id ? { ...x, verdict: 'applied' } : x)),
      stats: { ...st.stats, applied: st.stats.applied + 1 },
    }))
  },

  report: (id) => {
    const s = get()
    const l = s.listings.find((x) => x.id === id)
    if (!l || l.verdict) return
    set((st) => ({ listings: st.listings.map((x) => (x.id === id ? { ...x, verdict: 'reported' } : x)) }))
    if (l.isScam) {
      set((st) => ({ aura: st.aura + 20, stats: { ...st.stats, scamsReported: st.stats.scamsReported + 1 } }))
      s.toast(`CAP. ${l.company} was a scam. +20 aura`, 'good')
    } else {
      set((st) => ({ aura: st.aura - 10, stats: { ...st.stats, falseReports: st.stats.falseReports + 1 } }))
      s.toast(`No cap, ${l.company} was legit. -10 aura`, 'bad')
    }
  },

  skip: (id) => set((st) => ({ listings: st.listings.map((x) => (x.id === id ? { ...x, verdict: 'skipped' } : x)) })),

  sleep: (forced = false) => {
    const s = get()
    const day = s.day + 1
    const mails: Mail[] = []
    let rejects = 0, ghosts = 0
    const r = mulberry32(s.seed + day * 131)
    const apps = s.apps.map((a) => {
      if (a.resolveOn > day) return a
      if (a.status === 'applied') {
        if (a.listing.isScam) {
          mails.push({
            id: uid(), day, from: a.listing.contact, kind: 'scam', appId: a.id, read: false,
            subject: `🎉 CONGRATULATIONS! Selected for ${a.listing.role}`,
            body: `Dear Candidate,\n\nYou are SELECTED at ${a.listing.company}! Stipend ${a.listing.stipend}.\n\nTo confirm your seat, pay the refundable onboarding & training kit fee of ₹1,999 via UPI within 2 hours. Only 3 seats left.\n\nRegards,\nHR Priya (Telegram verified)`,
          })
          return { ...a, status: 'scam_hook' as const }
        }
        const chance = 0.28 + a.boost + (a.referred ? 0.3 : 0) + (a.followedUp ? 0.2 : 0)
        const roll = r()
        if (roll < chance) {
          mails.push({ id: uid(), day, from: `hiring@${a.listing.company.toLowerCase().replace(/[^a-z]/g, '')}.in`, kind: 'oa', appId: a.id, read: false, subject: `${a.listing.company}: take-home assignment`, body: `Hi! Thanks for applying to ${a.listing.role}. Next step is a short take-home. Head to the Library when you have a few hours.\n\nWe care about: ${a.listing.blurb}` })
          return { ...a, status: 'oa' as const }
        }
        if (roll < chance + 0.33 || a.followedUp) {
          rejects++
          mails.push({ id: uid(), day, from: `noreply@${a.listing.company.toLowerCase().replace(/[^a-z]/g, '')}.in`, kind: 'reject', appId: a.id, read: false, subject: `Update on your application`, body: `We were impressed by your profile, however we have decided to move forward with other candidates whose experience more closely matches our needs. We will keep your resume on file. (They will not.)` })
          return { ...a, status: 'rejected' as const }
        }
        ghosts++
        return { ...a, status: 'ghosted' as const }
      }
      if (a.status === 'takehome_done') {
        if ((a.takeHomeScore ?? 0) >= 60) {
          mails.push({ id: uid(), day, from: `hiring@${a.listing.company.toLowerCase().replace(/[^a-z]/g, '')}.in`, kind: 'interview', appId: a.id, read: false, subject: `${a.listing.company}: let's talk!`, body: `Loved your submission. You are invited for a technical interview at the Placement Cell. Expect questions on everything on your resume.` })
          return { ...a, status: 'interview' as const }
        }
        rejects++
        mails.push({ id: uid(), day, from: `noreply@${a.listing.company.toLowerCase().replace(/[^a-z]/g, '')}.in`, kind: 'reject', appId: a.id, read: false, subject: 'About your take-home', body: 'Thanks for your submission. It did not quite meet the bar on the things we prioritise. All the best!' })
        return { ...a, status: 'rejected' as const }
      }
      return a
    })
    const restore = forced ? 6 : 20
    set((st) => ({
      day, hour: 9, apps, mails: [...st.mails, ...mails], today: { chai: 0, asked: false, posted: false, called: false }, panel: null,
      stats: { ...st.stats, rejects: st.stats.rejects + rejects, ghosts: st.stats.ghosts + ghosts },
      clout: Math.max(0, st.clout - 10),
    }))
    get().hit(restore - 6 - (forced ? 12 : 0) - rejects * 7 - ghosts * 3)
    if (get().phase !== 'play') return
    if (day > s.maxDays) { get().end('timeout'); return }
    const n = mails.length
    get().toast(n ? `Day ${day}. ${n} new mail${n > 1 ? 's' : ''}.` : `Day ${day}. Inbox silent. Ghosted?`, n ? 'meh' : 'bad')
    get().loadDay(day)
  },

  scamReply: (mailId, pay) => {
    const m = get().mails.find((x) => x.id === mailId)
    if (!m || m.resolved) return
    set((st) => ({ mails: st.mails.map((x) => (x.id === mailId ? { ...x, resolved: true } : x)) }))
    if (pay) {
      set((st) => ({
        cash: st.cash - 1999, apps: st.apps.map((a) => (a.id === m.appId ? { ...a, status: 'scammed' } : a)),
        stats: { ...st.stats, scamsFallen: st.stats.scamsFallen + 1 },
      }))
      get().hit(-22, 'Paid ₹1,999. HR Priya blocked you')
      if (get().cash < 0) get().end('broke')
    } else {
      set((st) => ({ aura: st.aura + 12, apps: st.apps.map((a) => (a.id === m.appId ? { ...a, status: 'dodged' } : a)), stats: { ...st.stats, scamsReported: st.stats.scamsReported + 1 } }))
      get().toast('Reported to cybercrime.gov.in. +12 aura', 'good')
    }
  },

  followUp: (appId, revived) => {
    set((st) => ({
      apps: st.apps.map((a) => (a.id === appId ? { ...a, followedUp: true, ...(revived ? { status: 'applied', resolveOn: st.day + 1 } : {}) } : a)),
      stats: { ...st.stats, followUps: st.stats.followUps + 1 },
    }))
    get().toast(revived ? 'Follow-up landed. They opened your resume again.' : 'Follow-up ignored. Archived.', revived ? 'good' : 'bad')
  },

  finishTakeHome: (appId, score, hours) => {
    if (!get().spend(hours)) return
    set((st) => ({
      apps: st.apps.map((a) => (a.id === appId ? { ...a, status: 'takehome_done', takeHomeScore: score, resolveOn: st.day + 1 } : a)),
      stats: { ...st.stats, takeHomes: st.stats.takeHomes + 1 },
    }))
    get().hit(-6)
  },

  finishInterview: (appId, offer, caught, quality) => {
    set((st) => ({
      apps: st.apps.map((a) => (a.id === appId ? { ...a, status: offer ? 'offer' : 'rejected' } : a)),
      stats: { ...st.stats, interviews: st.stats.interviews + 1, caught: st.stats.caught + (caught ? 1 : 0), rejects: st.stats.rejects + (offer ? 0 : 1) },
      aura: st.aura + (offer ? 60 : 0) + Math.round(quality / 10),
    }))
    const a = get().apps.find((x) => x.id === appId)
    if (offer && a) {
      set((st) => ({ mails: [...st.mails, { id: uid(), day: st.day, from: `hr@${a.listing.company.toLowerCase().replace(/[^a-z]/g, '')}.in`, kind: 'offer', appId, read: false, subject: `🎉 Offer letter: ${a.listing.role}`, body: `We are happy to offer you the ${a.listing.role} role at ${a.listing.company}, stipend ${a.listing.stipend}. No fee. Ever. Accept from your inbox.` }] }))
      get().hit(25)
    } else get().hit(caught ? -18 : -10, caught ? 'Caught LARPing in the interview' : 'Interview rejection')
  },

  chai: () => {
    const s = get()
    if (s.cash < 20) { s.toast('Not even ₹20 for chai. Brutal.', 'bad'); return }
    if (!s.spend(0.5)) return
    const gain = s.today.chai >= 2 ? 2 : 9
    set((st) => ({ cash: st.cash - 20, today: { ...st.today, chai: st.today.chai + 1 } }))
    s.hit(gain)
    s.toast(gain > 2 ? 'Cutting chai. +9 sanity' : 'Third chai. Diminishing returns.', 'good')
  },

  grantReferral: (granted) => {
    set((st) => ({ referral: granted || st.referral, today: { ...st.today, asked: true }, stats: { ...st.stats, referrals: st.stats.referrals + (granted ? 1 : 0) } }))
  },

  posted: (cringe, likes) => {
    if (!get().spend(0.5)) return
    set((st) => ({
      clout: st.clout + Math.round(likes / 6), heat: clamp(st.heat + Math.round(cringe / 4), 0, 100),
      today: { ...st.today, posted: true }, stats: { ...st.stats, posts: st.stats.posts + 1 },
    }))
    get().hit(4)
  },

  family: (sanity, larp) => {
    set((st) => ({ today: { ...st.today, called: true }, heat: clamp(st.heat + larp, 0, 100), stats: { ...st.stats, familyLarp: st.stats.familyLarp + (larp ? 1 : 0) } }))
    get().hit(sanity)
  },

  acceptOffer: (appId) => { set({ acceptedApp: appId }); get().end('offer') },
  end: (endReason) => {
    if (get().phase === 'end') return
    const offers = get().apps.filter((a) => a.status === 'offer')
    if (endReason !== 'offer' && offers.length && endReason === 'timeout') set({ acceptedApp: offers[0].id, endReason: 'offer', phase: 'end', panel: null })
    else set({ endReason, phase: 'end', panel: null })
    saveBest(get().mode, get().score())
  },
  readMail: (id) => set((st) => ({ mails: st.mails.map((m) => (m.id === id ? { ...m, read: true } : m)) })),

  score: () => {
    const s = get()
    const offers = s.apps.filter((a) => a.status === 'offer').length
    const speed = s.endReason === 'offer' ? (s.maxDays - s.day + 1) * 25 : 0
    return Math.max(0, Math.round(s.aura + offers * 200 + speed + s.sanity + s.cash / 50 - s.heat / 2))
  },
}))

export function saveBest(mode: Mode, score: number) {
  try {
    const key = mode === 'daily' ? `pszn-best-daily-${todayKey()}` : `pszn-best-${mode}`
    const prev = Number(localStorage.getItem(key) || 0)
    if (score > prev) localStorage.setItem(key, String(score))
    if (mode === 'daily') {
      const last = localStorage.getItem('pszn-daily-last')
      const yest = new Date(Date.now() - 864e5)
      const yk = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`
      const streak = last === yk ? Number(localStorage.getItem('pszn-streak') || 0) + 1 : last === todayKey() ? Number(localStorage.getItem('pszn-streak') || 1) : 1
      localStorage.setItem('pszn-streak', String(streak))
      localStorage.setItem('pszn-daily-last', todayKey())
    }
  } catch { /* storage blocked */ }
}

export function readBest(mode: Mode) {
  try {
    return Number(localStorage.getItem(mode === 'daily' ? `pszn-best-daily-${todayKey()}` : `pszn-best-${mode}`) || 0)
  } catch { return 0 }
}
export function readStreak() {
  try { return Number(localStorage.getItem('pszn-streak') || 0) } catch { return 0 }
}

if (import.meta.env.DEV) (window as unknown as { game: typeof useGame }).game = useGame
