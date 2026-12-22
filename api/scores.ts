// Global leaderboard backed by Supabase (publishable key + RLS insert/select only).
const URL_ = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_KEY
const MODES = ['classic', 'daily', 'hell']
const headers = () => ({ apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' })

export async function GET(request: Request) {
  if (!URL_ || !KEY) return Response.json({ scores: [] })
  const u = new URL(request.url)
  const mode = MODES.includes(u.searchParams.get('mode') || '') ? u.searchParams.get('mode') : 'daily'
  const day = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('day') || '') ? u.searchParams.get('day') : '0000-00-00'
  const r = await fetch(`${URL_}/rest/v1/scores?select=name,score,title,outcome,larp_heat&mode=eq.${mode}&day_key=eq.${day}&order=score.desc&limit=15`, { headers: headers() })
  return Response.json({ scores: r.ok ? await r.json() : [] }, { headers: { 'Cache-Control': 's-maxage=10' } })
}

export async function POST(request: Request) {
  if (!URL_ || !KEY) return Response.json({ ok: false }, { status: 503 })
  const b = await request.json().catch(() => ({}))
  const name = String(b.name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 24) || 'anon'
  const row = {
    name, score: Math.max(0, Math.min(5000, Math.round(Number(b.score) || 0))),
    mode: MODES.includes(b.mode) ? b.mode : 'classic',
    day_key: b.mode === 'daily' && /^\d{4}-\d{2}-\d{2}$/.test(b.dayKey) ? b.dayKey : '0000-00-00',
    title: String(b.title || '').slice(0, 60), outcome: String(b.outcome || '').slice(0, 16),
    larp_heat: Math.max(0, Math.min(100, Math.round(Number(b.heat) || 0))),
  }
  const r = await fetch(`${URL_}/rest/v1/scores`, { method: 'POST', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify(row) })
  return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 })
}
