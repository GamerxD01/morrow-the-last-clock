let ctx: AudioContext | null = null
let muted = (() => { try { return localStorage.getItem('pszn-mute') === '1' } catch { return false } })()
export const isMuted = () => muted
export const setMuted = (m: boolean) => { muted = m; try { localStorage.setItem('pszn-mute', m ? '1' : '0') } catch { /* */ } }

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'square', gain = 0.05) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, ctx.currentTime + at)
  g.gain.setValueAtTime(gain, ctx.currentTime + at)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur)
  o.connect(g).connect(ctx.destination)
  o.start(ctx.currentTime + at)
  o.stop(ctx.currentTime + at + dur + 0.02)
}

export function sfx(kind: 'good' | 'bad' | 'meh' | 'stamp' | 'ring' | 'tap') {
  if (muted) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    if (kind === 'good') { tone(660, 0, 0.09); tone(990, 0.08, 0.14) }
    else if (kind === 'bad') { tone(300, 0, 0.12, 'sawtooth', 0.04); tone(200, 0.1, 0.2, 'sawtooth', 0.04) }
    else if (kind === 'stamp') { tone(90, 0, 0.18, 'triangle', 0.2); tone(60, 0.02, 0.2, 'sine', 0.2) }
    else if (kind === 'ring') { for (let i = 0; i < 4; i++) tone(i % 2 ? 1320 : 1180, i * 0.12, 0.1, 'sine', 0.04) }
    else if (kind === 'tap') tone(520, 0, 0.05, 'square', 0.03)
    else tone(440, 0, 0.07, 'square', 0.03)
  } catch { /* no audio */ }
}
