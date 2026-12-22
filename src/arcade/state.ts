import { create } from 'zustand'
import type { Listing, Mode } from '../game/types'
import { offlineListings } from '../game/content'
import { callAI } from '../game/ai'
import { sfx } from '../game/sfx'
import { hashString, todayKey, uid } from '../game/rng'
import { saveBest } from '../game/best'
import { addCareer } from '../game/career'
import { burst, shake } from './fx'
import type { ClassId } from '../dungeon/classes'

export const RUN_SECONDS = 150

export type Overlay = null | { kind: 'listing'; listing: Listing } | { kind: 'interview'; listing: Listing } | { kind: 'call' } | { kind: 'paused' }

export interface Pending { id: string; listing: Listing; readyAt: number }

interface Pop { id: string; text: string; tone: 'good' | 'bad' | 'meh' }

export interface RunStats {
  applied: number; capped: number; scammed: number; falseCaps: number; ghosted: number; interviews: number; offers: number; caught: number; bestCombo: number; chai: number; shipped: number
}
const emptyStats = (): RunStats => ({ applied: 0, capped: 0, scammed: 0, falseCaps: 0, ghosted: 0, interviews: 0, offers: 0, caught: 0, bestCombo: 0, chai: 0, shipped: 0 })

interface A {
  phase: 'title' | 'class' | 'play' | 'end'
  cls: ClassId
  questCaps: number
  questDone: boolean
  dying: boolean
  kills: number
  pickClass: (mode: Mode) => void
  setClass: (c: ClassId) => void
  killed: () => void
  hurt: (d: number) => void
  questTalk: () => void
  mode: Mode
  seed: number
  runId: number
  time: number // seconds left
  elapsed: number
  sanity: number
  cash: number
  heat: number
  score: number
  combo: number
  multUntil: number // take-home bonus
  deck: Listing[]
  deckLoading: boolean
  pending: Pending[] // applications waiting to become interviews
  interviews: Listing[] // ready interviews (beacon at Placement Cell)
  offers: Listing[]
  overlay: Overlay
  pops: Pop[]
  stats: RunStats
  endReason: 'time' | 'burnout' | 'broke' | null
  chaiReadyAt: number
  libReadyAt: number
  referral: boolean
  careerBefore: number
  driveUntil: number
  nextCall: number
  nextDrive: number
  family: (sanity: number, heat: number, note: string) => void

  start: (mode: Mode) => void
  tick: (dt: number) => void
  draw: () => Listing | null
  open: (o: Overlay) => void
  decide: (listing: Listing, choice: 'apply' | 'cap' | 'timeout') => void
  ghostHit: () => void
  chai: () => void
  shipped: () => void
  interviewDone: (listing: Listing, offer: boolean, caught: boolean) => void
  addHeat: (d: number) => void
  gotReferral: () => void
  pop: (text: string, tone?: Pop['tone']) => void
  finish: (r: 'time' | 'burnout' | 'broke') => void
  finishNow: (r: 'time' | 'burnout' | 'broke') => void
}

const mult = (s: A) => (s.elapsed < s.multUntil ? 1.5 : 1) * (1 + Math.min(s.combo, 10) * 0.25)

async function fetchDeck(mode: Mode, seed: number, runId: number) {
  const skills = ['React', 'Node.js', 'Python', 'DSA', 'SQL']
  const base: Listing[] = []
  for (let d = 1; d <= 4; d++) base.push(...offlineListings({ day: d, seed, skills, scamCount: 2, clout: 0 }))
  useArcade.setState({ deck: base, deckLoading: mode !== 'daily' })
  if (mode === 'daily') return
  const batches = await Promise.all([0, 1].map((i) => {
    const scamSlots = [0, 1, 2, 3, 4, 5].filter(() => Math.random() < 0.45).slice(0, 3)
    return callAI<{ listings: Omit<Listing, 'id' | 'day'>[] }>('listings', { day: i + 1, skills, count: 6, scamSlots: scamSlots.length ? scamSlots : [2] }, 15000)
  }))
  if (useArcade.getState().runId !== runId) return
  const ai = batches.flatMap((b) => b?.listings ?? []).map((l) => ({ ...l, id: uid(), day: 1 }) as Listing)
  if (ai.length) {
    // AI cards first, offline deck as endless backup
    useArcade.setState((s) => ({ deck: [...ai.sort(() => Math.random() - 0.5), ...s.deck] }))
  }
  useArcade.setState({ deckLoading: false })
}

export const useArcade = create<A>((set, get) => ({
  phase: 'title', dying: false, cls: 'knight', questCaps: 0, questDone: false, kills: 0, mode: 'classic', seed: 1, runId: 0, time: RUN_SECONDS, elapsed: 0, sanity: 100, cash: 5000, heat: 0, score: 0, combo: 0, multUntil: 0,
  deck: [], deckLoading: false, pending: [], interviews: [], offers: [], overlay: null, pops: [], stats: emptyStats(), endReason: null, chaiReadyAt: 0, libReadyAt: 0, referral: false, careerBefore: 0, driveUntil: 0, nextCall: 40, nextDrive: 70,

  pickClass: (mode) => set({ phase: 'class', mode }),
  setClass: (cls) => set({ cls }),
  killed: () => set((s) => ({ kills: s.kills + 1, score: s.score + Math.round(25 * mult(s)) })),
  hurt: (d) => {
    shake(0.35)
    set((s) => ({ sanity: Math.max(0, s.sanity - d), combo: 0, stats: { ...s.stats, ghosted: s.stats.ghosted + 1 } }))
    if (get().sanity <= 0) get().finish('burnout')
  },
  questTalk: () => {
    const s = get()
    if (s.questDone) return
    if (s.questCaps >= 3) {
      set({ questDone: true, referral: true, score: s.score + 300 })
      burst('#f5c542')
      get().pop("Rohan bhaiya: 'Scam-buster! Here's my referral.' Next real application = instant interview", 'good')
    }
  },
  start: (mode) => {
    const seed = mode === 'daily' ? hashString(todayKey()) : Math.floor(Math.random() * 1e9)
    const runId = get().runId + 1
    set({
      phase: 'play', mode, seed, runId, time: mode === 'hell' ? 120 : RUN_SECONDS, elapsed: 0, sanity: mode === 'hell' ? 70 : 100, cash: 5000, heat: 0, score: 0, combo: 0, multUntil: 0,
      pending: [], interviews: [], offers: [], overlay: null, pops: [], stats: emptyStats(), endReason: null, chaiReadyAt: 0, libReadyAt: 0, referral: false, dying: false, questCaps: 0, questDone: false, kills: 0, driveUntil: 0, nextCall: 35 + Math.random() * 20, nextDrive: 60 + Math.random() * 20,
    })
    fetchDeck(mode, seed, runId)
  },

  tick: (dt) => {
    const s = get()
    if (s.phase !== 'play' || s.overlay || s.dying) return
    const time = s.time - dt
    const elapsed = s.elapsed + dt
    const ready = s.pending.filter((p) => p.readyAt <= elapsed)
    const patch: Partial<A> = { time, elapsed, heat: Math.max(0, s.heat - dt * 5) }
    if (ready.length) {
      patch.pending = s.pending.filter((p) => p.readyAt > elapsed)
      patch.interviews = [...s.interviews, ...ready.map((r) => r.listing)]
      get().pop(`Interview invite: ${ready[0].listing.company}. Go to the Placement Cell!`, 'good')
    }
    if (elapsed >= s.nextDrive) {
      patch.driveUntil = elapsed + 15
      patch.nextDrive = elapsed + 55 + Math.random() * 20
      get().pop('📢 MASS HIRING DRIVE: listings everywhere for 15s!', 'good')
    }
    set(patch)
    if (elapsed >= s.nextCall) { set({ nextCall: elapsed + 45 + Math.random() * 25, overlay: { kind: 'call' } }); return }
    if (time <= 0) get().finish('time')
  },

  draw: () => {
    const s = get()
    if (!s.deck.length) return null
    const [l, ...rest] = s.deck
    set({ deck: rest.length < 4 ? [...rest, ...offlineListings({ day: Math.floor(Math.random() * 99) + 5, seed: Math.random() * 1e9, skills: ['React', 'DSA'], scamCount: 2, clout: 0 })] : rest })
    return l
  },

  open: (overlay) => set({ overlay }),

  decide: (l, choice) => {
    const s = get()
    const m = mult(s)
    if (choice === 'apply' && !l.isScam) {
      const delay = s.referral ? 3 : 12 + Math.random() * 14 + s.heat / 8
      const getsInterview = s.referral || Math.random() < 0.55 + Math.min(s.combo, 6) * 0.05
      if (s.referral) set({ referral: false })
      burst('#e0952b')
      set({
        score: s.score + Math.round(100 * m), combo: s.combo + 1,
        pending: getsInterview ? [...s.pending, { id: uid(), listing: l, readyAt: s.elapsed + delay }] : s.pending,
        stats: { ...s.stats, applied: s.stats.applied + 1, bestCombo: Math.max(s.stats.bestCombo, s.combo + 1) },
      })
      get().pop(s.referral ? `Referral used on ${l.company}. Interview incoming!` : getsInterview ? `Applied to ${l.company}. Waiting to hear back…` : `Applied to ${l.company}. (They will ghost you.)`, 'meh')
    } else if (choice === 'cap' && l.isScam) {
      set({ questCaps: s.questCaps + 1, score: s.score + Math.round(150 * m), combo: s.combo + 1, stats: { ...s.stats, capped: s.stats.capped + 1, bestCombo: Math.max(s.stats.bestCombo, s.combo + 1) } })
      burst('#2f7d4f')
      get().pop(`CAP! ${l.redFlags[0] ?? 'Scam caught'}`, 'good')
    } else if (choice === 'apply' && l.isScam) {
      set({ cash: s.cash - 1999, sanity: Math.max(0, s.sanity - 20), combo: 0, stats: { ...s.stats, scammed: s.stats.scammed + 1 } })
      shake(0.6)
      get().pop(`SCAMMED. Paid ₹1,999 "training fee". ${l.redFlags[0] ?? ''}`, 'bad')
      if (get().cash < 0) get().finish('broke')
    } else if (choice === 'cap' && !l.isScam) {
      set({ combo: 0, sanity: Math.max(0, s.sanity - 6), stats: { ...s.stats, falseCaps: s.stats.falseCaps + 1 } })
      get().pop(`No cap, ${l.company} was legit. Combo lost.`, 'bad')
    } else {
      set({ combo: 0 })
      get().pop('Too slow. The listing expired.', 'bad')
    }
    set({ overlay: null })
    if (get().sanity <= 0) get().finish('burnout')
  },

  ghostHit: () => {
    const s = get()
    set({ sanity: Math.max(0, s.sanity - 14), combo: 0, stats: { ...s.stats, ghosted: s.stats.ghosted + 1 } })
    shake(0.5)
    get().pop('👻 Ghosted. -14 sanity, combo gone', 'bad')
    if (get().sanity <= 0) get().finish('burnout')
  },

  chai: () => {
    const s = get()
    if (s.elapsed < s.chaiReadyAt || s.cash < 20) return
    set({ sanity: Math.min(100, s.sanity + 28), cash: s.cash - 20, chaiReadyAt: s.elapsed + 25, stats: { ...s.stats, chai: s.stats.chai + 1 } })
    get().pop('Cutting chai ☕ +28 sanity', 'good')
  },

  shipped: () => {
    const s = get()
    set({ multUntil: s.elapsed + 20, libReadyAt: s.elapsed + 35, score: s.score + 120, stats: { ...s.stats, shipped: s.stats.shipped + 1 } })
    get().pop('Take-home shipped! x1.5 score for 20s', 'good')
  },

  interviewDone: (l, offer, caught) => {
    const s = get()
    const m = mult(s)
    set({
      interviews: s.interviews.filter((x) => x.id !== l.id), overlay: null,
      offers: offer ? [...s.offers, l] : s.offers,
      score: s.score + (offer ? Math.round(600 * m) : 0), time: s.time + (offer ? 20 : 0),
      combo: offer ? s.combo + 2 : 0, sanity: Math.max(0, Math.min(100, s.sanity + (offer ? 15 : caught ? -20 : -10))),
      heat: offer ? Math.max(0, s.heat - 30) : s.heat,
      stats: { ...s.stats, interviews: s.stats.interviews + 1, offers: s.stats.offers + (offer ? 1 : 0), caught: s.stats.caught + (caught ? 1 : 0) },
    })
    if (offer) burst('#2f7d4f'); else shake(0.4)
    get().pop(offer ? `🎉 OFFER from ${l.company}! +20s` : caught ? 'Caught LARPing. Rejected.' : 'Rejected after interview.', offer ? 'good' : 'bad')
    if (get().sanity <= 0) get().finish('burnout')
  },

  family: (sanity, heat, note) => {
    set((s) => ({ sanity: Math.max(0, Math.min(100, s.sanity + sanity)), heat: Math.max(0, Math.min(100, s.heat + heat)), overlay: null }))
    get().pop(note, sanity >= 0 ? 'meh' : 'bad')
    if (get().sanity <= 0) get().finish('burnout')
  },
  addHeat: (d) => set((s) => ({ heat: Math.max(0, Math.min(100, s.heat + d)) })),
  gotReferral: () => { set({ referral: true }); burst('#f5c542'); get().pop("Rohan bhaiya's referral! Your next real application = instant interview", 'good') },

  pop: (text, tone = 'meh') => {
    const id = uid()
    sfx(tone)
    set((s) => ({ pops: [...s.pops.slice(-2), { id, text, tone }] }))
    setTimeout(() => set((s) => ({ pops: s.pops.filter((p) => p.id !== id) })), 2600)
  },

  finish: (endReason) => {
    if (get().phase !== 'play') return
    if (endReason !== 'time' && !get().dying) {
      set({ dying: true, overlay: null })
      setTimeout(() => { set({ dying: false }); useArcade.setState({ dying: false }); get().finishNow(endReason) }, 1700)
      return
    }
    get().finishNow(endReason)
  },
  finishNow: (endReason) => {
    if (get().phase !== 'play') return
    const s = get()
    const before = addCareer({}).offers
    addCareer({ offers: s.offers.length, runs: 1, capped: s.stats.capped })
    set({ phase: 'end', endReason, overlay: null, careerBefore: before })
    saveBest(s.mode, s.score)
  },
}))

if (import.meta.env.DEV) (window as unknown as { arcade: typeof useArcade }).arcade = useArcade
