// Vercel serverless function: every AI call in the game goes through here.
// Prompts live on the server so the client can't turn the key into a free chatbot.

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

const SYS_WORLD = `You are the game engine of "CAP HUNTER", a brainrot first-person shooter where the player shoots people who are capping (lying) and spares people telling the truth. Tone: Gen-Z / Indian college brainrot, funny, never mean about real people, never name real companies. Always answer with ONE JSON object and nothing else.`

const tasks: Record<string, (p: Record<string, any>) => Promise<unknown>> = {
  async listings(p) {
    const count = num(p.count, 3, 6, 4)
    const scamSlots: number[] = Array.isArray(p.scamSlots) ? p.scamSlots.map(Number).filter((n: number) => n >= 0 && n < count) : []
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `Generate ${count} internship listings for day ${num(p.day, 1, 10, 1)} of placement season. Candidate claims skills: ${clip((p.skills || []).join(', '), 200)}.
Listings at indexes ${JSON.stringify(scamSlots)} (0-based) MUST be scams that look tempting: give each exactly 2 subtle red flags (e.g. registration/training fee, Telegram/WhatsApp-only HR, personal gmail recruiter, absurd stipend for no skills, instant offer with no interview, wants Aadhaar/bank details early, fake urgency). Make the red flags visible in the blurb/contact/applyVia text, but not cartoonishly obvious.
Tone: short, punchy, Gen-Z brainrot campus humour (players read each card in 6 seconds).
All other listings are legit fictional Indian startups (invent playful names like "Lassi Labs") with realistic stipends ₹10k-₹45k, and they may still have annoying-but-legal traits (unpaid trial week, 3 rounds).
For legit ones, "priorities" = what their take-home reviewers secretly grade: always "core" plus two of ["tests","docs","deploy","edge"]. Hint at those priorities in the blurb.
JSON: {"listings":[{"company":str,"role":str,"stipend":str,"location":str,"workMode":"Remote"|"Onsite"|"Hybrid","skills":[3 str],"blurb":str (max 2 sentences),"contact":str,"applyVia":str,"redFlags":[str],"priorities":[str]}]}`,
      },
    ], 1400)
    const arr = Array.isArray(out.listings) ? out.listings.slice(0, count) : []
    if (arr.length < count) throw new Error('short listings')
    return {
      listings: arr.map((l: any, i: number) => ({
        company: clip(l.company, 40), role: clip(l.role, 40), stipend: clip(l.stipend, 24), location: clip(l.location, 30),
        workMode: ['Remote', 'Onsite', 'Hybrid'].includes(l.workMode) ? l.workMode : 'Remote',
        skills: (Array.isArray(l.skills) ? l.skills : []).slice(0, 3).map((s: unknown) => clip(s, 20)),
        blurb: clip(l.blurb, 260), contact: clip(l.contact, 60), applyVia: clip(l.applyVia, 50),
        isScam: scamSlots.includes(i),
        redFlags: scamSlots.includes(i) ? (Array.isArray(l.redFlags) ? l.redFlags : []).slice(0, 3).map((s: unknown) => clip(s, 90)) : [],
        priorities: scamSlots.includes(i) ? ['core'] : ['core', ...(Array.isArray(l.priorities) ? l.priorities : []).filter((t: string) => ['tests', 'docs', 'deploy', 'edge'].includes(t)).slice(0, 2)],
      })),
      _model: out._model,
    }
  },

  async interview(p) {
    const history: { who: string; text: string }[] = Array.isArray(p.history) ? p.history.slice(-6) : []
    const answered = history.some((h) => h.who === 'you')
    const out = await chat([
      {
        role: 'system',
        content: `${SYS_WORLD}
You are ${clip(p.interviewer, 40)}, a dramatic skeleton interviewer at ${clip(p.company, 40)} in a brainrot dungeon game about Indian placement season. The candidate is LARPing as a "${clip(p.larpAs, 40)}" who claims ${clip((p.claimed || []).join(', '), 120)}. Their LARP heat is ${num(p.heat, 0, 100, 0)}/100 (higher = you are more suspicious).
This is NOT a technical exam. Ask ONE short, absurd, funny "vibe check" question any college student can answer: Gen-Z / Indian-campus brainrot energy (aura, rizz, cap, Sharma ji ka beta, mess food, 8 AM classes, LinkedIn cringe, "explain X using only Bollywood dialogues", "why is there a 6-month gap", "sell me this chai", etc). Max 22 words. It can poke at their claimed skills in a silly way.
${answered
  ? `The candidate just answered. Score the LAST answer: "aura" 0-100 (funny, confident, creative, self-aware = high) and "cap" 0-100 (obvious lies, overclaiming, fake flex = high). Honest + funny beats fake flex. "caught": true if cap >= 70. "verdict": "offer" if aura >= 55 and cap < 70, else "reject". "reply": your dramatic 1-sentence reaction (max 18 words). "feedback": a 1-line roast or compliment (max 16 words). "tell": 3-5 word vibe read (e.g. "massive aura, zero cap").
JSON: {"reply":str,"aura":int,"cap":int,"caught":bool,"verdict":"offer"|"reject","feedback":str,"tell":str}`
  : `Also give exactly 3 answer options the player can tap, each max 14 words, funny: one "based" (honest and self-aware, the best), one "cap" (huge fake flex/LARP lie), one "mid" (boring corporate answer). Shuffle their order.
JSON: {"reply":"short dramatic greeting (max 12 words)","question":str,"options":[{"text":str,"kind":"based"|"cap"|"mid"}]}`}`,
      },
      { role: 'user', content: history.length ? history.map((h) => `${h.who === 'you' ? 'CANDIDATE' : 'YOU'}: ${clip(h.text, 300)}`).join('\n') : '(start the interview)' },
    ], 500)
    if (!answered) {
      const options = (Array.isArray(out.options) ? out.options : []).slice(0, 3).map((o: any) => ({ text: clip(o?.text, 110), kind: ['based', 'cap', 'mid'].includes(o?.kind) ? o.kind : 'mid' }))
      return { reply: clip(out.reply, 120), question: clip(out.question, 200), options, _model: out._model }
    }
    const aura = num(out.aura, 0, 100, 50), cap = num(out.cap, 0, 100, 30)
    return {
      reply: clip(out.reply, 160), question: '', aura, cap, quality: aura, honesty: 100 - cap, caught: Boolean(out.caught) || cap >= 70,
      verdict: out.verdict === 'offer' && cap < 70 ? 'offer' : 'reject', feedback: clip(out.feedback, 140), tell: clip(out.tell, 60), _model: out._model,
    }
  },

  async npc(p) {
    const history: { who: string; text: string }[] = Array.isArray(p.history) ? p.history.slice(-8) : []
    const claims: string[] = Array.isArray(p.claims) ? p.claims.slice(-14).map((c: unknown) => clip(c, 120)) : []
    const out = await chat([
      {
        role: 'system',
        content: `You are an NPC in "LARP or Get Caught", a brainrot browser game set in a medieval fantasy kingdom where everyone talks in a mix of olde English and Gen-Z brainrot ("thou hast no rizz", "no cap, m'lord", "that's lowkey treason"). Never mention modern real people, companies or places.
YOU ARE: ${clip(p.name, 40)}, ${clip(p.persona, 260)}. You are at: ${clip(p.zone, 60)}.
${p.gatekeeper ? `You are the GATEKEEPER. The player wants: ${clip(p.goal, 140)}. Only give it if they are convincing. Your secret soft spot: ${clip(p.weakness, 120)}. Your instant red flag: ${clip(p.redflag, 120)}.` : `You are a side character. You will vouch for the player to the gatekeeper if they win you over.`}
THE PLAYER is LARPing as: "${clip(p.identity, 80)}". They are faking it. Your job is to stay entertained but catch them if their story does not add up.
Things the player has claimed so far tonight (to ANY npc, gossip travels): ${claims.length ? claims.map((c) => `- ${c}`).join(' ') : '(nothing yet)'}
Current hidden suspicion of you towards them: ${num(p.sus, 0, 100, 20)}/100.
Rules for scoring the player's LAST line:
- susDelta (-15 to +40): raise for contradictions with earlier claims, overdoing it, absurd flexes, dodging your question, generic corporate speak; lower for specific, funny, confident, in-character answers.
- auraDelta (-10 to +25): raise for charisma, humour, commitment to the bit.
- redFlags: short strings for anything sus you noticed (contradiction, name-drop, too perfect). Empty if none.
- newClaims: facts the player just claimed about themselves (short, third person), so other NPCs can catch contradictions later.
- convinced: true when ${p.gatekeeper ? 'they have earned what they want (usually after 2-4 good lines)' : 'you would vouch for them'}.
- calledOut: true ONLY if suspicion would reach 100 or they blatantly contradict a previous claim; then your reply is a savage call-out.
- reply: in character, max 28 words, end with a question or challenge unless convinced/calledOut.
- suggestions: 3 short lines (max 12 words each) the player could say next, all in the voice of their fake identity: one smooth, one chaotic, one risky overclaim.
JSON only: {"reply":str,"susDelta":int,"auraDelta":int,"redFlags":[str],"newClaims":[str],"convinced":bool,"calledOut":bool,"suggestions":[str,str,str],"mood":"chill"|"curious"|"sus"|"impressed"|"done"}`,
      },
      { role: 'user', content: history.length ? history.map((h) => `${h.who === 'you' ? 'PLAYER' : 'YOU'}: ${clip(h.text, 300)}`).join('\n') : '(the player walks up to you; open with a short in-character line and a challenge)' },
    ], 650)
    const sugg = (Array.isArray(out.suggestions) ? out.suggestions : []).slice(0, 3).map((x: unknown) => clip(x, 90))
    return {
      reply: clip(out.reply, 240), susDelta: num(out.susDelta, -15, 40, 5), auraDelta: num(out.auraDelta, -10, 25, 3),
      redFlags: (Array.isArray(out.redFlags) ? out.redFlags : []).slice(0, 3).map((x: unknown) => clip(x, 60)),
      newClaims: (Array.isArray(out.newClaims) ? out.newClaims : []).slice(0, 3).map((x: unknown) => clip(x, 100)),
      convinced: Boolean(out.convinced), calledOut: Boolean(out.calledOut), suggestions: sugg,
      mood: ['chill', 'curious', 'sus', 'impressed', 'done'].includes(String(out.mood)) ? out.mood : 'curious', _model: out._model,
    }
  },

  async claims(p) {
    const count = num(p.count, 6, 24, 16)
    const level = num(p.level, 1, 10, 1)
    const out = await chat([
      { role: 'system', content: `You write content for "CAP HUNTER", a brainrot first-person shooter. Characters at a rooftop cosplay party shout one-line claims in speech bubbles. The player shoots the CAP (lies, scams, fake flexes, obvious nonsense) and spares the NO CAP (believable, honest, relatable truths). Audience: Gen-Z / Indian college students. Topics: hostel life, mess food, placements, internships, recruiters, LinkedIn, gym, crypto, exams, attendance, relationships, coding, AI tools, family pressure. Never name real people or companies. One JSON object only.` },
      { role: 'user', content: `Write ${count} claims for difficulty ${level}/10. Exactly half CAP, half NO CAP, shuffled. Each max 9 words, first person, punchy, brainrot slang ok. At low difficulty CAP is obvious ("I slept 8 hours during exams"); at high difficulty CAP is subtle and NO CAP sounds suspicious but is true ("my startup has zero users" = NO CAP). Avoid these already used: ${clip((p.seen || []).slice(-30).join(' | '), 1200)}.
JSON: {"claims":[{"text":str,"cap":bool}]}` },
    ], 1200)
    const claims = (Array.isArray(out.claims) ? out.claims : []).map((c: any) => ({ text: clip(c?.text, 70), cap: Boolean(c?.cap) })).filter((c: { text: string }) => c.text.length > 3).slice(0, count)
    if (claims.length < 4) throw new Error('few claims')
    return { claims, _model: out._model }
  },

  async followup(p) {
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `A recruiter at ${clip(p.company, 40)} ghosted the candidate's application for ${clip(p.role, 40)}. Grade this follow-up email like a busy recruiter skimming it: specific, short, polite, adds value = good; desperate, generic, guilt-trippy, "kindly revert", essay = bad.
EMAIL: """${clip(p.email, 900)}"""
JSON: {"score":0-100,"verdict":"max 14 words, recruiter's inner monologue","revived":bool (true if score >= 60)}`,
      },
    ])
    const score = num(out.score, 0, 100, 40)
    return { score, verdict: clip(out.verdict, 120), revived: score >= 60, _model: out._model }
  },

  async referral(p) {
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `You are Rohan bhaiya, a tired alum (SDE-1 at a startup) drinking chai at the campus tapri. A junior asks you for a referral. You refer only if the ask is specific (which role/company or what they built), respectful of your time, and shows they did homework. "bhaiya referral de do" with nothing else = no.
JUNIOR SAYS: """${clip(p.ask, 600)}"""
JSON: {"reply":"in-character, max 2 sentences","granted":bool,"score":0-100}`,
      },
    ])
    return { reply: clip(out.reply, 260), granted: Boolean(out.granted), score: num(out.score, 0, 100, 30), _model: out._model }
  },

  async hustle(p) {
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `The player wants to post on a LinkedIn-like site to look hireable. Their raw thought: """${clip(p.input, 300)}""". Day ${num(p.day, 1, 10, 1)} of placement season.
Turn it into a peak-cringe "humbled and thrilled" hustle post (max 55 words, emojis allowed, 2 hashtags). Rate "cringe" 0-100 (how much LARP it is compared to the raw thought). "likes" 5-900. One fake comment from a stranger.
JSON: {"post":str,"cringe":int,"likes":int,"comment":str}`,
      },
    ])
    return { post: clip(out.post, 420), cringe: num(out.cringe, 0, 100, 60), likes: num(out.likes, 0, 5000, 120), comment: clip(out.comment, 140), _model: out._model }
  },

  async review(p) {
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `You review take-home assignments at ${clip(p.company, 40)}. The candidate spent their hours on: ${clip((p.chosen || []).join('; '), 300)}. You secretly grade: ${clip((p.priorities || []).join(', '), 80)}. Their score is ${num(p.score, 0, 100, 50)}/100.
Write the one-line review comment you'd leave on their PR (max 22 words, honest, a bit funny).
JSON: {"comment":str}`,
      },
    ])
    return { comment: clip(out.comment, 200), _model: out._model }
  },

  async morrow_intake(p) {
    const out = await chat([
      { role: 'system', content: `You write for MORROW: After Hours, a dark-fantasy first-person game. The office has frozen into a cathedral at the end of the workday. The player wants to hand in their resignation; the Chairman (the final boss) and HR keep them trapped after hours. The player has typed a REAL problem from their life. Turn it into game text. Tone: gothic, grand, darkly funny, corporate jargon twisted into scripture. Never mock the player; the Chairman mocks the PROBLEM's lies. Never name real people or companies. If the problem is about self-harm, suicide, abuse or a crisis, return {"safe":false}. One JSON object only.` },
      { role: 'user', content: `Real problem: "${clip(p.problem, 160)}"
JSON: {"safe":true,
"title":"<3-6 word name for this trap, like 'The Overtime Covenant'>",
"letter":"<the player's resignation letter, first person, 2-3 short sentences, gothic and specific to the problem, ends with 'I am leaving at six.'>",
"taunts":[8 lines the Chairman says during fights, max 12 words each, specific to the problem, each a manipulative lie or guilt trip],
"hr":[4 HR report titles, max 6 words each, absurd corporate, about the problem],
"plan":[3 concrete real-world steps for this exact problem, each max 18 words, starting with a verb]}` },
    ], 1500)
    if (out.safe === false) return { unsafe: true }
    const arr = (v: unknown, n: number, len: number) => (Array.isArray(v) ? v : []).map((x) => clip(x, len)).filter((x: string) => x.length > 2).slice(0, n)
    return { title: clip(out.title, 60), letter: clip(out.letter, 360), taunts: arr(out.taunts, 8, 90), hr: arr(out.hr, 4, 60), plan: arr(out.plan, 3, 160), _model: out._model }
  },

  async morrow_review(p) {
    const out = await chat([
      { role: 'system', content: `You are the Chairman in MORROW: After Hours, writing the player's annual performance review after their shift. Gothic, cold, darkly funny corporate voice. Base every line on the REAL stats given; mention at least two specific numbers. If they won, you are grudgingly forced to accept their resignation. If they lost, you keep them another night. Never name real people or companies. One JSON object only.` },
      { role: 'user', content: `Outcome: ${p.won ? 'WON (resigned, escaped at dawn)' : 'LOST (fell in the cathedral)'}
Their real problem: "${clip(p.problem, 160)}"
Stats: ${clip(JSON.stringify(p.stats), 700)}
JSON: {"rating":"<2-4 word rating, e.g. 'Exceeds Expectations' or 'Needs Improvement'>","review":"<3 sentences in the Chairman's voice, citing specific stats>","habit":"<one sentence about their most predictable habit or weakness in combat>"}` },
    ], 700)
    return { rating: clip(out.rating, 40), review: clip(out.review, 500), habit: clip(out.habit, 200), _model: out._model }
  },

  async roast(p) {
    const out = await chat([
      { role: 'system', content: SYS_WORLD },
      {
        role: 'user',
        content: `Write the end-of-run card for this season: ${clip(JSON.stringify(p.summary), 900)}.
"title": a 2-5 word funny title for the player (like "Certified Telegram Victim" or "Honest Grinder"). "roast": 2 short sentences, funny but kind, mention one specific thing from the summary.
JSON: {"title":str,"roast":str}`,
      },
    ])
    return { title: clip(out.title, 50), roast: clip(out.roast, 260), _model: out._model }
  },
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const fn = tasks[String(body?.task)]
    if (!fn) return Response.json({ error: 'unknown task' }, { status: 400 })
    const result = await fn(body.payload ?? {})
    return Response.json(result)
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}

export async function GET() {
  const live = Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY)
  return Response.json({ live })
}
