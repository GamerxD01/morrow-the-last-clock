import { create } from 'zustand'
import { isMuted } from '../game/sfx'

/** Subtitles: whatever is being said right now. */
export const useSub = create<{ who: string; text: string; id: number }>(() => ({ who: '', text: '', id: 0 }))

let bvoice: SpeechSynthesisVoice | null = null
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices?.() ?? []
  bvoice = vs.find((v) => /en-(GB|US)/.test(v.lang) && /male|daniel|google uk english male|david|alex/i.test(v.name)) ?? vs.find((v) => v.lang.startsWith('en')) ?? null
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) { pickVoice(); window.speechSynthesis.onvoiceschanged = pickVoice }

const cache = new Map<string, Promise<string | null>>()
let groqDown = false
let current: HTMLAudioElement | null = null
let subTimer: ReturnType<typeof setTimeout> | undefined

function fetchVoice(text: string, who: string) {
  const k = who + '|' + text
  if (!cache.has(k)) cache.set(k, (async () => {
    if (groqDown) return null
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000)
      const r = await fetch('/api/voice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, who }), signal: c.signal })
      clearTimeout(t)
      if (!r.ok) { if (r.status === 503 || r.status === 404) groqDown = true; return null }
      return URL.createObjectURL(await r.blob())
    } catch { return null }
  })())
  return cache.get(k)!
}
/** Warm the cache so a line plays instantly later. */
export const preVoice = (text: string, who = 'boss') => { void fetchVoice(text, who) }

function browserSay(text: string, who: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (bvoice) u.voice = bvoice
  u.pitch = who === 'narrator' ? 0.7 : who === 'npc2' ? 1.2 : who === 'npc' ? 0.95 : 0.55
  u.rate = who === 'narrator' ? 0.9 : 1.02
  window.speechSynthesis.speak(u)
}

/** Say a line with subtitles. Groq Orpheus voice when available, browser voice otherwise. Resolves when done (roughly). */
export async function speak(text: string, opts: { who?: 'boss' | 'narrator' | 'npc' | 'npc2'; name?: string; wait?: boolean } = {}) {
  const who = opts.who ?? 'boss'
  const id = Date.now() + Math.random()
  useSub.setState({ who: opts.name ?? (who === 'narrator' ? '' : 'BOSS'), text, id })
  const est = 900 + text.split(' ').length * 380
  clearTimeout(subTimer)
  const clear = (ms: number) => { subTimer = setTimeout(() => { if (useSub.getState().id === id) useSub.setState({ text: '' }) }, ms) }
  if (isMuted()) { clear(est); if (opts.wait) await new Promise((r) => setTimeout(r, est)); return }
  const url = await Promise.race([fetchVoice(text, who), new Promise<null>((r) => setTimeout(() => r(null), opts.wait ? 5000 : 1500))])
  if (useSub.getState().id !== id) return
  try { current?.pause() } catch { /* */ }
  try { window.speechSynthesis?.cancel() } catch { /* */ }
  if (url) {
    const a = new Audio(url); current = a; a.volume = 1
    const done = new Promise<void>((r) => { a.onended = () => r(); a.onerror = () => r() })
    a.play().catch(() => browserSay(text, who))
    a.onloadedmetadata = () => clear((a.duration || est / 1000) * 1000 + 400)
    clear(est + 2000)
    if (opts.wait) await Promise.race([done, new Promise((r) => setTimeout(r, est + 4000))])
  } else {
    browserSay(text, who); clear(est)
    if (opts.wait) await new Promise((r) => setTimeout(r, est))
  }
}
export const hush = () => { try { window.speechSynthesis?.cancel(); current?.pause() } catch { /* */ } useSub.setState({ text: '' }) }
