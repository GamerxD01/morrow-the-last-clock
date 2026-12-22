import { isMuted } from '../game/sfx'

let voice: SpeechSynthesisVoice | null = null
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices?.() ?? []
  voice = vs.find((v) => /en-(GB|US)/.test(v.lang) && /male|daniel|google uk english male|david|alex/i.test(v.name)) ?? vs.find((v) => v.lang.startsWith('en')) ?? null
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) { pickVoice(); window.speechSynthesis.onvoiceschanged = pickVoice }

/** The boss talks. Low pitch, slightly slow, interrupts its previous line. */
export function speak(text: string, opts: { pitch?: number; rate?: number } = {}) {
  try {
    if (isMuted() || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    if (voice) u.voice = voice
    u.pitch = opts.pitch ?? 0.55
    u.rate = opts.rate ?? 1.02
    u.volume = 0.95
    window.speechSynthesis.speak(u)
  } catch { /* no voice, no problem */ }
}
export const hush = () => { try { window.speechSynthesis?.cancel() } catch { /* */ } }
