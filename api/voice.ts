// Game voice: narrator and boss lines through Groq's Orpheus TTS. The client falls back to the browser voice.
const VOICES: Record<string, { voice: string; tag: string }> = {
  narrator: { voice: 'troy', tag: '[dramatic]' },
  boss: { voice: 'daniel', tag: '[sarcastic]' },
  npc: { voice: 'austin', tag: '[casual]' },
  npc2: { voice: 'hannah', tag: '[friendly]' },
}

export async function POST(request: Request) {
  const key = process.env.GROQ_API_KEY
  if (!key) return new Response('no key', { status: 503 })
  const b = await request.json().catch(() => ({} as any))
  const who = VOICES[String(b.who)] ?? VOICES.narrator
  const text = String(b.text ?? '').replace(/[\[\]<>]/g, '').slice(0, 180).trim()
  if (!text) return new Response('empty', { status: 400 })
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000)
  try {
    const r = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST', signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'canopylabs/orpheus-v1-english', voice: who.voice, input: `${who.tag} ${text}`.slice(0, 199), response_format: 'wav' }),
    })
    clearTimeout(t)
    if (!r.ok) return new Response(`tts ${r.status}: ${(await r.text()).slice(0, 200)}`, { status: 502 })
    return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=86400' } })
  } catch (e) {
    return new Response((e as Error).message, { status: 502 })
  }
}
