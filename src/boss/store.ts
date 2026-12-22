import { create } from 'zustand'
import type { BossSpec, BossLine } from './types'
import { forgeBoss, loadBoss, postFight } from './api'
import { sfx } from '../game/sfx'
import { uid } from '../game/rng'
import { speak, hush } from './voice'

type Feed = { id: string; text: string; tone: 'good' | 'bad' | 'meh' }
export type Claim = BossLine

interface S {
  screen: 'title' | 'forging' | 'unsafe' | 'intro' | 'play' | 'end'
  problem: string
  spec: BossSpec | null
  model: string
  runId: number
  hp: number; score: number; combo: number; bestCombo: number
  shots: number; hits: number; capped: number; wrongShots: number; believed: number; spared: number
  shards: boolean[]
  bossHp: number; bossMax: number; bossPhase: number
  buff: number
  startedAt: number; ms: number; won: boolean
  banner: string | null; bannerSub: string | null
  feed: Feed[]
  ended: boolean
  seen: string[]
  flasks: number; deaths: number; dead: boolean; life: number
  die: () => void
  useFlask: () => boolean
  hurt: (dmg: number, why: string) => void
  msg: null | { text: string; troll: boolean; id: number }
  cine: number
  forge: (problem: string) => Promise<void>
  open: (id: string) => Promise<boolean>
  setSpec: (s: BossSpec) => void
  begin: () => void
  toTitle: () => void
  draw: () => Claim
  shot: (hit: null | Claim) => void
  reached: (c: Claim) => void
  orbHit: () => void
  shard: (i: number) => void
  bossHit: (cap: boolean) => void
  flash: (title: string, sub?: string, ms?: number) => void
  log: (text: string, tone?: Feed['tone']) => void
  finish: (won: boolean) => void
}

const mult = (c: number) => 1 + Math.min(c, 20) * 0.15
const shieldUp = (s: S) => s.shards.some((x) => !x)

export const useBoss = create<S>((set, get) => ({
  screen: 'title', problem: '', spec: null, model: '', runId: 0,
  hp: 100, score: 0, combo: 0, bestCombo: 0, shots: 0, hits: 0, capped: 0, wrongShots: 0, believed: 0, spared: 0,
  shards: [false, false, false], bossHp: 1, bossMax: 1, bossPhase: 0, buff: 0, startedAt: 0, ms: 0, won: false,
  banner: null, bannerSub: null, feed: [], ended: false, seen: [], flasks: 3, deaths: 0, dead: false, life: 0, msg: null, cine: -1,

  forge: async (problem) => {
    set({ screen: 'forging', problem })
    const t0 = Date.now()
    const r = await forgeBoss(problem)
    const wait = Math.max(0, 2600 - (Date.now() - t0)) // let the forge animation breathe
    await new Promise((ok) => setTimeout(ok, wait))
    if ('unsafe' in r) { set({ screen: 'unsafe' }); return }
    set({ spec: r.boss, model: r.model, screen: 'intro' })
    if (r.boss.id) history.replaceState(null, '', `?b=${r.boss.id}`)
  },

  open: async (id) => {
    set({ screen: 'forging', problem: '' })
    const r = await loadBoss(id)
    if (!r?.boss) { set({ screen: 'title' }); return false }
    set({ spec: r.boss, problem: r.boss.problem, model: 'gallery', screen: 'intro' })
    history.replaceState(null, '', `?b=${id}`)
    return true
  },

  setSpec: (spec) => set({ spec, problem: spec.problem, screen: 'intro' }),

  begin: () => {
    const s = get().spec
    if (!s) return
    set({
      screen: 'play', runId: get().runId + 1, hp: 100, score: 0, combo: 0, bestCombo: 0, shots: 0, hits: 0, capped: 0, wrongShots: 0, believed: 0, spared: 0,
      shards: [false, false, false], bossHp: s.hp, bossMax: s.hp, bossPhase: 0, buff: 0, startedAt: performance.now(), ms: 0, won: false, feed: [], ended: false, seen: [], flasks: 3, deaths: 0, dead: false, life: get().life + 1,
    })
    set({ cine: 0 })
  },

  toTitle: () => { hush(); history.replaceState(null, '', location.pathname); set({ screen: 'title', spec: null }) },

  draw: () => {
    const s = get(); const p = s.spec!.phases[s.bossPhase]
    const lie = Math.random() < (shieldUp(s) ? 0.62 : 0.7)
    const pool = lie ? p.lies : p.truths
    const fresh = pool.filter((t) => !s.seen.includes(t))
    const text = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))]
    set({ seen: [...s.seen, text].slice(-12) })
    return { text, cap: lie }
  },

  shot: (hit) => {
    const s = get()
    if (!hit) { set({ shots: s.shots + 1 }); return }
    if (hit.cap) {
      const pts = Math.round(100 * mult(s.combo))
      set({ shots: s.shots + 1, hits: s.hits + 1, capped: s.capped + 1, combo: s.combo + 1, bestCombo: Math.max(s.bestCombo, s.combo + 1), score: s.score + pts })
      get().log(`🧢 CAP'd: "${hit.text}" +${pts}`, 'good')
      const c = get().combo
      if (c === 5 || c === 10 || c === 20) get().flash(c === 5 ? 'CAP DETECTOR 🔥' : c === 10 ? 'LIE DETECTOR ARC 💀' : 'UNLARPABLE 👑', `${c} in a row`, 1100)
      if (!shieldUp(s) && !s.ended) { const bossHp = Math.max(0, s.bossHp - 1); set({ bossHp }); if (bossHp <= 0) { speak(s.spec!.defeat, { name: s.spec!.name }); get().finish(true) } }
    } else {
      set({ shots: s.shots + 1, hits: s.hits + 1, wrongShots: s.wrongShots + 1, combo: 0, hp: Math.max(0, s.hp - 10), score: Math.max(0, s.score - 50) })
      get().log(`❌ That was NO CAP: "${hit.text}" −10 HP`, 'bad')
      if (get().hp <= 0) get().die()
    }
  },

  reached: (c) => {
    const s = get()
    if (c.cap) {
      set({ hp: Math.max(0, s.hp - 14), combo: 0, believed: s.believed + 1 })
      get().log(`😵 You believed: "${c.text}" −14 HP`, 'bad')
      if (get().hp <= 0) get().die()
    } else {
      set({ spared: s.spared + 1, hp: Math.min(100, s.hp + 10), buff: 3, score: s.score + 80 })
      get().log(`🤝 Truth absorbed: "${c.text}" +10 HP · next 3 boss hits ×2`, 'good')
    }
  },

  orbHit: () => {
    const s = get()
    set({ hp: Math.max(0, s.hp - 9), combo: 0 })
    get().log('💥 A lie hit you −9 HP', 'bad')
    if (get().hp <= 0) get().die()
  },

  shard: (i) => {
    const s = get()
    if (s.shards[i]) return
    const shards = s.shards.map((x, k) => x || k === i)
    const n = shards.filter(Boolean).length
    const truth = s.spec!.phases[i % 3].truths[0]
    set({ shards, score: s.score + 300, hp: Math.min(100, s.hp + 15) })
    sfx('ring')
    if (n < 3) get().flash(`TRUTH SHARD ${n}/3`, `"${truth}"`, 2200)
    else { get().flash('SHIELD BROKEN', `Face it in the arena. Weakness: ${s.spec!.weakness}`, 3000); speak('The shield is broken. Face it in the arena.', { who: 'narrator' }) }
  },

  bossHit: (cap) => {
    const s = get()
    if (s.ended || shieldUp(s)) return
    if (cap) {
      const dmg = s.buff > 0 ? 4 : 2
      const bossHp = Math.max(0, s.bossHp - dmg)
      const pts = Math.round(60 * dmg * mult(s.combo))
      set({ bossHp, buff: Math.max(0, s.buff - 1), score: s.score + pts, combo: s.combo + 1, bestCombo: Math.max(s.bestCombo, s.combo + 1), hits: s.hits + 1, shots: s.shots + 1 })
      const phase = bossHp <= s.bossMax / 3 ? 2 : bossHp <= (s.bossMax * 2) / 3 ? 1 : 0
      if (phase !== s.bossPhase && bossHp > 0) {
        set({ bossPhase: phase })
        get().flash(`PHASE ${phase + 1}`, s.spec!.phases[phase].name, 1800)
        sfx('ring')
      }
      if (bossHp <= 0) {
        set({ score: get().score + 2000 })
        speak(s.spec!.defeat, { name: s.spec!.name }).then(() => setTimeout(() => speak('Problem felled. It will return one day. But now you know its weakness.', { who: 'narrator' }), 2600))
        get().finish(true)
      }
    } else {
      set({ bossHp: Math.min(s.bossMax, s.bossHp + 3), combo: 0, hp: Math.max(0, s.hp - 6), shots: s.shots + 1, hits: s.hits + 1, wrongShots: s.wrongShots + 1 })
      get().log('❌ It was telling the truth. Boss heals +3', 'bad')
      if (get().hp <= 0) get().die()
    }
  },

  die: () => {
    const s = get()
    if (s.ended || s.dead) return
    set({ dead: true, deaths: s.deaths + 1, combo: 0, hp: 0 })
    sfx('bad')
    speak('You got caught LARPing.', { who: 'narrator' })
    setTimeout(() => {
      if (get().ended) return
      set({ dead: false, hp: 100, flasks: 3, bossHp: get().bossMax, bossPhase: 0, buff: 0, life: get().life + 1 })
      get().flash('YOU RESTED AT THE CHAI TAPRI', 'Enemies respawned. Your shards are still yours.', 2200)
    }, 3400)
  },

  hurt: (dmg, why) => {
    const s = get()
    if (s.ended || s.dead) return
    set({ hp: Math.max(0, s.hp - dmg), combo: 0 })
    if (why) get().log(`💥 ${why} −${dmg}`, 'bad')
    if (get().hp <= 0) get().die()
  },

  useFlask: () => {
    const s = get()
    if (s.flasks <= 0 || s.hp >= 100 || s.dead) return false
    set({ flasks: s.flasks - 1, hp: Math.min(100, s.hp + 45) })
    sfx('good')
    return true
  },

  flash: (title, sub, ms = 1600) => {
    const id = uid()
    set({ banner: title, bannerSub: sub ?? null })
    ;(get() as any)._b = id
    setTimeout(() => { if ((get() as any)._b === id) set({ banner: null, bannerSub: null }) }, ms)
  },

  log: (text, tone = 'meh') => {
    const id = uid()
    sfx(tone === 'meh' ? 'tap' : tone)
    set((x) => ({ feed: [{ id, text, tone }, ...x.feed].slice(0, 5) }))
    setTimeout(() => set((x) => ({ feed: x.feed.filter((f) => f.id !== id) })), 3400)
  },

  finish: (won) => {
    if (get().ended) return
    const ms = Math.round(performance.now() - get().startedAt)
    const timeBonus = won ? Math.max(0, 6000 - Math.floor(ms / 100)) : 0
    set({ ended: true, won, ms, score: get().score + timeBonus })
    
    setTimeout(() => {
      set({ screen: 'end' })
      if (document.pointerLockElement) document.exitPointerLock()
      const id = get().spec?.id
      if (id) { let n = 'anon'; try { n = localStorage.getItem('fb-name') || 'anon' } catch { /* */ } postFight(id, n, won, ms, get().score) }
    }, 1800)
  },
}))

if (import.meta.env.DEV) (window as unknown as { boss: typeof useBoss }).boss = useBoss
