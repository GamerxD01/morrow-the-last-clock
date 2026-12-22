// FINAL BOSS: forge a boss out of a player's real problem, store it, and keep per-boss fight records.
// Supabase: public.bosses, public.boss_fights, view public.boss_board (RLS: anon select/insert).
type Msg = { role: 'system' | 'user' | 'assistant'; content: string }

const clip = (s: unknown, n = 600) => String(s ?? '').slice(0, n)
const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d
}

async function chat(messages: Msg[], maxTokens = 700): Promise<Record<string, unknown>> {
  const providers: { url: string; key?: string; model: string; extra?: Record<string, unknown> }[] = [
    {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      extra: { reasoning_effort: 'low' },
    },
    {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: 'openai/gpt-oss-20b',
      extra: { reasoning_effort: 'low' },
    },
    {
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      key: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    },
    {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free',
    },
  ]
  let lastErr = 'no provider key configured'
  for (const p of providers) {
    if (!p.key) continue
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 12000)
      const res = await fetch(p.url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
        body: JSON.stringify({
          model: p.model,
          messages,
          temperature: 0.85,
          max_completion_tokens: maxTokens + 600,
          response_format: { type: 'json_object' },
          ...p.extra,
        }),
      })
      clearTimeout(t)
      if (!res.ok) { lastErr = `${p.model}: ${res.status} ${(await res.text()).slice(0, 160)}`; continue }
      const data = await res.json()
      const text: string = data?.choices?.[0]?.message?.content ?? ''
      const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
      return { ...json, _model: p.model }
    } catch (e) {
      lastErr = `${p.model}: ${(e as Error).message}`
    }
  }
  throw new Error(lastErr)
}


const URL_ = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_KEY
const sb = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) } })

export const MODELS = ['q_King', 'q_Astronaut', 'q_Witch', 'q_Business', 'q_Punk', 'q_Hoodie', 'q_Adventurer', 'q_Beach', 'q_SciFi', 'q_Suit', 'q_Casual', 'q_Woman', 'q_PunkGirl', 'q_Hooded', 'q_Farmer']
const CRISIS = /suicid|kill (my ?self|myself)|self[- ]?harm|want to die|end (my|it all)|cut(ting)? myself|no reason to live|abus(e|ed|ing)|rape|molest|overdose/i
const hex = (v: unknown, d: string) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : d)
const strs = (v: unknown, n: number, len: number) => (Array.isArray(v) ? v : []).map((x) => clip(typeof x === 'string' ? x : (x as any)?.text, len)).filter((x) => x.length > 2).slice(0, n)

function sanitize(s: any, problem: string) {
  const phases = (Array.isArray(s?.phases) ? s.phases : []).slice(0, 3).map((p: any, i: number) => ({
    name: clip(p?.name, 40) || `Phase ${i + 1}`,
    lies: strs(p?.lies, 10, 70),
    truths: strs(p?.truths, 8, 70),
    boss: (Array.isArray(p?.boss) ? p.boss : []).slice(0, 8).map((b: any) => ({ text: clip(b?.text, 80), cap: Boolean(b?.cap) })).filter((b: any) => b.text.length > 2),
  }))
  if (phases.length < 3 || phases.some((p: any) => p.lies.length < 3 || p.truths.length < 2 || p.boss.length < 3)) throw new Error('bad spec')
  return {
    problem: clip(problem, 160),
    name: clip(s.name, 40).toUpperCase() || 'THE PROBLEM',
    title: clip(s.title, 60),
    intro: clip(s.intro, 140),
    defeat: clip(s.defeat, 140),
    model: MODELS.includes(s.model) ? s.model : 'q_Business',
    color: hex(s.color, '#e0952b'),
    sky: [hex(s.sky?.[0], '#1a1030'), hex(s.sky?.[1], '#7a2a5a')],
    hp: num(s.hp, 24, 60, 36),
    phases,
    plan: strs(s.plan, 3, 140),
    weakness: clip(s.weakness, 80),
  }
}

async function forge(problem: string) {
  const out = await chat([
    { role: 'system', content: `You are the boss designer of FINAL BOSS, a first-person shooter where a player types a REAL problem from their life and fights it as a boss on a neon rooftop. The boss's minions shout lines. LIES (cap) are the excuses, myths, scams and self-deceptions that keep this problem alive; the player shoots them. TRUTHS (no cap) are honest, useful, true things about the problem; the player must NOT shoot them. The boss itself talks: when it says something false/manipulative (cap:true) the player may shoot it; when it says something annoyingly true (cap:false) shooting it heals it. Tone: funny, sharp, Gen-Z, a little dramatic, like a fighting-game villain, but the truths and plan are genuinely helpful and correct. Never name or target real people, companies or groups; turn any named person into an archetype. If the problem is about self-harm, suicide, abuse, violence or a crisis, return {"safe":false} only. One JSON object, nothing else.` },
    { role: 'user', content: `Real problem: "${clip(problem, 160)}"

Design the boss. JSON:
{"safe":true,
"name":"THE <2-4 WORD VILLAIN NAME>",
"title":"<epithet, 2-5 words>",
"intro":"<boss's first line to the player, max 16 words, in character>",
"defeat":"<boss's last words when beaten, max 14 words>",
"model":one of ${JSON.stringify(MODELS)} (pick the costume that fits: Business/Suit for work or LinkedIn, Witch for anxiety/mind, Astronaut for distraction/space-out, King for ego/family authority, Hoodie/Casual for student life, Punk for rebellion/phones, SciFi for tech, Farmer for chores, Hooded for secrets),
"color":"#rrggbb accent", "sky":["#rrggbb top","#rrggbb horizon"] (moody, matches the problem),
"hp": 30-50,
"weakness":"<the one real-world thing that beats it, max 8 words>",
"phases":[ three phases that escalate, each {"name":"<phase name>","lies":[8 lines, max 9 words each, specific to THIS problem],"truths":[5 lines, max 9 words, true and specific],"boss":[6 boss lines {"text":max 12 words,"cap":bool}, about half cap]} ],
"plan":[3 concrete real-world steps for this exact problem, each max 18 words, starting with a verb]}` },
  ], 2600)
  if (out.safe === false) return { unsafe: true }
  return { spec: sanitize(out, problem), _model: out._model }
}

const newId = () => Math.random().toString(36).slice(2, 10)

async function save(spec: any) {
  const id = newId()
  const r = await sb('bosses', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, problem: spec.problem, spec }) })
  return r.ok ? id : null
}

export async function GET(request: Request) {
  if (!URL_ || !KEY) return Response.json({ recent: [], popular: [] })
  const id = new URL(request.url).searchParams.get('id')
  if (id) {
    if (!/^[a-z0-9]{6,12}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 })
    const [b, f, st] = await Promise.all([
      sb(`bosses?id=eq.${id}&select=id,problem,spec`).then((r) => r.json()),
      sb(`boss_fights?boss_id=eq.${id}&won=eq.true&select=name,ms,score&order=ms.asc&limit=10`).then((r) => r.json()),
      sb(`boss_board?id=eq.${id}&select=plays,wins,best_ms`).then((r) => r.json()),
    ])
    if (!Array.isArray(b) || !b[0]) return Response.json({ error: 'not found' }, { status: 404 })
    return Response.json({ boss: { id: b[0].id, ...b[0].spec }, top: Array.isArray(f) ? f : [], stats: st?.[0] ?? { plays: 0, wins: 0 } })
  }
  const sel = 'select=id,problem,name,title,color,model,plays,wins,best_ms'
  const [recent, popular] = await Promise.all([
    sb(`boss_board?${sel}&order=created_at.desc&limit=12`).then((r) => r.json()),
    sb(`boss_board?${sel}&order=plays.desc,created_at.desc&limit=12`).then((r) => r.json()),
  ])
  return Response.json({ recent: Array.isArray(recent) ? recent : [], popular: Array.isArray(popular) ? popular : [] }, { headers: { 'Cache-Control': 's-maxage=5' } })
}

export async function POST(request: Request) {
  const b = await request.json().catch(() => ({} as any))
  try {
    if (b.action === 'forge' || b.action === 'save') {
      const problem = clip(b.problem ?? b.spec?.problem, 160).trim()
      if (problem.length < 3) return Response.json({ error: 'empty' }, { status: 400 })
      if (CRISIS.test(problem)) return Response.json({ unsafe: true })
      let spec: any, model: string | undefined
      if (b.action === 'forge') {
        const f: any = await forge(problem)
        if (f.unsafe) return Response.json({ unsafe: true })
        spec = f.spec; model = f._model
      } else spec = sanitize(b.spec, problem)
      const id = URL_ && KEY ? await save(spec) : null
      return Response.json({ boss: { id, ...spec }, _model: model ?? 'offline' })
    }
    if (b.action === 'fight') {
      if (!URL_ || !KEY || !/^[a-z0-9]{6,12}$/.test(String(b.bossId))) return Response.json({ ok: false })
      const row = {
        boss_id: b.bossId, won: Boolean(b.won),
        name: String(b.name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 24) || 'anon',
        ms: Math.max(0, Math.min(3600000, Math.round(Number(b.ms) || 0))),
        score: Math.max(0, Math.min(100000, Math.round(Number(b.score) || 0))),
      }
      const r = await sb('boss_fights', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) })
      return Response.json({ ok: r.ok })
    }
    return Response.json({ error: 'unknown action' }, { status: 400 })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
