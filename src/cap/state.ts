import { create } from 'zustand'
import { BANK, type Claim } from './claims'
import { callAI } from '../game/ai'
import { sfx } from '../game/sfx'
import { hashString, mulberry32, shuffle, todayKey, uid } from '../game/rng'
import { saveBest } from '../game/best'
import { addCareer } from '../game/career'
import type { Mode } from '../game/types'

export type CMode = 'daily' | 'endless' | 'hard'
export const boardMode = (m: CMode): Mode => (m === 'daily' ? 'daily' : m === 'hard' ? 'hell' : 'classic')

type Feed = { id: string; text: string; tone: 'good' | 'bad' | 'meh' }

interface C {
  phase: 'title' | 'play' | 'end'
  mode: CMode
  runId: number
  hp: number
  score: number
  combo: number
  bestCombo: number
  wave: number
  waveLeft: number // enemies still to spawn this wave
  banner: string | null
  shots: number
  hits: number
  capped: number // correct shots on cap
  wrongShots: number // shot an honest person
  believed: number // cap reached you
  spared: number // honest reached you
  deck: Claim[]
  seen: string[]
  feed: Feed[]
  boss: { hp: number; max: number } | null
  lastLine: string
  ended: boolean

  start: (m: CMode) => void
  draw: () => Claim
  nextWave: () => void
  shot: (hit: null | { cap: boolean; text: string; boss?: boolean }) => void
  reached: (c: Claim) => void
  bossHit: (cap: boolean) => void
  log: (text: string, tone?: Feed['tone']) => void
  finish: () => void
}

export const waveSize = (w: number) => 5 + w * 2
const mult = (combo: number) => 1 + Math.min(combo, 20) * 0.15

async function refill(level: number, runId: number) {
  const s = useCap.getState()
  if (s.mode === 'daily') return
  const r = await callAI<{ claims: Claim[] }>('claims', { count: 16, level, seen: s.seen.slice(-30) }, 14000)
  if (r?.claims?.length && useCap.getState().runId === runId) useCap.setState((x) => ({ deck: [...x.deck, ...r.claims] }))
}

export const useCap = create<C>((set, get) => ({
  phase: 'title', mode: 'endless', runId: 0, hp: 100, score: 0, combo: 0, bestCombo: 0, wave: 0, waveLeft: 0, banner: null, shots: 0, hits: 0,
  capped: 0, wrongShots: 0, believed: 0, spared: 0, deck: [], seen: [], feed: [], boss: null, lastLine: '', ended: false,

  start: (mode) => {
    const r = mulberry32(mode === 'daily' ? hashString(todayKey()) : Math.floor(Math.random() * 1e9))
    const runId = get().runId + 1
    set({
      phase: 'play', mode, runId, hp: mode === 'hard' ? 70 : 100, score: 0, combo: 0, bestCombo: 0, wave: 0, waveLeft: 0, banner: null, shots: 0, hits: 0,
      capped: 0, wrongShots: 0, believed: 0, spared: 0, deck: shuffle(r, BANK), seen: [], feed: [], boss: null, ended: false,
    })
    refill(1, runId)
    setTimeout(() => get().nextWave(), 1200)
  },

  draw: () => {
    const s = get()
    let deck = s.deck
    if (deck.length < 6) { deck = [...deck, ...shuffle(Math.random, BANK)]; refill(Math.min(10, s.wave + 1), s.runId) }
    const [c, ...rest] = deck
    set({ deck: rest, seen: [...s.seen, c.text].slice(-60) })
    return c
  },

  nextWave: () => {
    const s = get()
    if (s.phase !== 'play') return
    const wave = s.wave + 1
    const boss = wave % 3 === 0
    set({ wave, waveLeft: boss ? 4 : waveSize(wave), banner: boss ? `WAVE ${wave} · BOSS: LinkedIn Influencer` : `WAVE ${wave}`, boss: boss ? { hp: 10 + wave, max: 10 + wave } : null })
    sfx(boss ? 'ring' : 'meh')
    setTimeout(() => set({ banner: null }), 1800)
  },

  shot: (hit) => {
    const s = get()
    if (!hit) { set({ shots: s.shots + 1 }); return }
    if (hit.cap) {
      const pts = Math.round(100 * mult(s.combo))
      set({ shots: s.shots + 1, hits: s.hits + 1, capped: s.capped + 1, combo: s.combo + 1, bestCombo: Math.max(s.bestCombo, s.combo + 1), score: s.score + pts })
      get().log(`🧢 CAP'd: "${hit.text}" +${pts}`, 'good')
      const c = get().combo
      if (c === 5 || c === 10 || c === 20) { set({ banner: c === 5 ? 'CAP DETECTOR 🔥' : c === 10 ? 'LIE DETECTOR ARC 💀' : 'UNLARPABLE 👑' }); setTimeout(() => set({ banner: null }), 1100) }
    } else {
      set({ shots: s.shots + 1, hits: s.hits + 1, wrongShots: s.wrongShots + 1, combo: 0, hp: Math.max(0, s.hp - 8), score: Math.max(0, s.score - 50) })
      get().log(`❌ That was NO CAP: "${hit.text}" −50`, 'bad')
      if (get().hp <= 0) get().finish()
    }
  },

  reached: (c) => {
    const s = get()
    if (c.cap) {
      set({ hp: Math.max(0, s.hp - 15), combo: 0, believed: s.believed + 1 })
      get().log(`😵 You believed: "${c.text}" −15 HP`, 'bad')
      if (get().hp <= 0) get().finish()
    } else {
      const pts = Math.round(40 * mult(s.combo))
      set({ spared: s.spared + 1, score: s.score + pts, hp: Math.min(100, s.hp + 3) })
      get().log(`🤝 Real one spared: "${c.text}" +${pts}`, 'meh')
    }
  },

  bossHit: (cap) => {
    const s = get()
    if (!s.boss) return
    if (cap) {
      const hp = s.boss.hp - 1
      const pts = Math.round(60 * mult(s.combo))
      set({ boss: { ...s.boss, hp }, score: s.score + pts, combo: s.combo + 1, bestCombo: Math.max(s.bestCombo, s.combo + 1), hits: s.hits + 1, shots: s.shots + 1 })
      if (hp <= 0) {
        set({ boss: null, score: get().score + 1000, hp: Math.min(100, get().hp + 30) })
        get().log('🏆 LinkedIn Influencer has logged off. +1000, +30 HP', 'good')
      }
    } else {
      set({ boss: { ...s.boss, hp: Math.min(s.boss.max, s.boss.hp + 2) }, combo: 0, hp: Math.max(0, s.hp - 5), shots: s.shots + 1, hits: s.hits + 1, wrongShots: s.wrongShots + 1 })
      get().log('❌ You shot him while he was being honest. Boss heals +2', 'bad')
      if (get().hp <= 0) get().finish()
    }
  },

  log: (text, tone = 'meh') => {
    const id = uid()
    sfx(tone === 'meh' ? 'tap' : tone)
    set((x) => ({ feed: [{ id, text, tone }, ...x.feed].slice(0, 5) }))
    setTimeout(() => set((x) => ({ feed: x.feed.filter((f) => f.id !== id) })), 3200)
  },

  finish: () => {
    if (get().ended) return
    set({ ended: true })
    setTimeout(() => {
      addCareer({ runs: 1, capped: get().capped })
      set({ phase: 'end' })
      saveBest(boardMode(get().mode), get().score)
      if (document.pointerLockElement) document.exitPointerLock()
    }, 1200)
  },
}))

if (import.meta.env.DEV) (window as unknown as { cap: typeof useCap }).cap = useCap
