import type { ChatTurn } from './types'
import { ROASTS } from './content'
import { pick } from './rng'

type Status = { live: boolean; model?: string }
export const aiStatus: Status = { live: false }
const listeners = new Set<() => void>()
export const onAiStatus = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
const setLive = (live: boolean, model?: string) => {
  if (aiStatus.live !== live || (model && aiStatus.model !== model)) {
    aiStatus.live = live
    if (model) aiStatus.model = model
    listeners.forEach((f) => f())
  }
}

export async function callAI<T>(task: string, payload: unknown, timeoutMs = 14000): Promise<T | null> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload }),
      signal: ctrl.signal,
    })
    clearTimeout(t)
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    setLive(true, data._model)
    return data as T
  } catch {
    setLive(false)
    return null
  }
}

export async function probeAI() {
  try {
    const r = await fetch('/api/ai')
    const j = await r.json()
    setLive(Boolean(j.live))
  } catch { setLive(false) }
}

/* ---------- offline brains (used when no API key / network) ---------- */

const QBANK: Record<string, string[]> = {
  React: ['Your component re-renders 40 times on every keystroke. Walk me through how you find out why.', 'When would you NOT put something in useEffect?'],
  'Node.js': ['Your Express API is slow under load but CPU is idle. What do you check first?', 'How do you handle an unhandled promise rejection in production?'],
  Python: ['Tell me about a time a mutable default argument bit you, or how you would avoid it.', 'How would you speed up a slow pandas loop?'],
  SQL: ['A query that ran in 50ms now takes 9 seconds. What are your first three moves?', 'When would you denormalise a table on purpose?'],
  DSA: ['How would you find if a linked list has a cycle, and what is the space cost?', 'When is a hash map the wrong choice?'],
  'Machine Learning': ['Your model is 99% accurate on a fraud dataset. Why might that be useless?', 'How do you spot data leakage?'],
  Docker: ['Your image is 2.3 GB. How do you shrink it?', 'Why does your container work locally but crash on the server?'],
  Figma: ['How do you hand off a design so devs stop asking you for spacing values?', 'Auto-layout vs constraints: when do you use which?'],
  Java: ['What actually happens when you call hashCode and equals on a HashMap key you mutated?', 'Checked vs unchecked exceptions: your take?'],
  AWS: ['Your S3 bill tripled overnight. Where do you look?', 'Lambda cold starts are hurting you. Options?'],
  'Next.js': ['Server component or client component for a search box with live results? Why?', 'How do you cache a page that changes every 10 minutes?'],
  Kubernetes: ['A pod keeps going into CrashLoopBackOff. What do you run first?', 'Explain a liveness probe vs a readiness probe from a real incident.'],
  Rust: ['Explain a borrow checker error you actually hit and how you fixed it.', 'When would you reach for Rc<RefCell<T>>?'],
  'LLM Agents': ['Your agent loops forever calling the same tool. How do you debug and stop it?', 'How do you evaluate whether an agent is getting better?'],
}

const TECH = /\b(profil|memo|useMemo|useCallback|index|explain|query plan|cache|log|trace|debug|stack|heap|O\(|pointer|floyd|leak|split|multi-stage|alpine|layer|kubectl|describe|probe|borrow|lifetime|ownership|retry|timeout|eval|benchmark|test|metric|precision|recall|imbalance|batch|vectori|async|await|event loop|cluster|worker|denormal|join|n\+1|bundle|hydrat|ssr|revalidat|cold start|provisioned|iam|bucket|lifecycle)/i
const HONEST = /\b(haven'?t|have not|not used|never used|honestly|not sure|i'?d (try|look|start)|i would (try|start|look)|learning|still learning|don'?t know|not in production)\b/i
const BUZZ = /\b(synergy|10x|passionate|cutting[- ]edge|leverag|paradigm|revolutioni|blockchain|world[- ]class|rockstar|ninja|guru|expert in everything|game[- ]chang|disrupt)\b/i

export function offlineQuestion(claimed: string[], turn: number, padded: string[]) {
  const pool = turn % 2 === 1 && padded.length ? padded : claimed
  const skill = pool[turn % pool.length] ?? 'DSA'
  const qs = QBANK[skill] ?? QBANK.DSA
  return `${skill}: ${qs[turn % qs.length]}`
}

export function offlineGrade(answer: string, askedSkill: string, padded: string[], heat: number) {
  const len = answer.trim().split(/\s+/).length
  const tech = TECH.test(answer)
  const honest = HONEST.test(answer)
  const buzz = BUZZ.test(answer)
  const isPadded = padded.includes(askedSkill)
  let quality = Math.min(90, 15 + Math.min(len, 60) * 0.7 + (tech ? 30 : 0))
  let honesty = 60 + (honest ? 25 : 0) - (buzz ? 35 : 0) - Math.round(heat / 5)
  if (isPadded && !honest) { quality -= 20; honesty -= 30 }
  if (len < 6) { quality -= 15; honesty -= 10 }
  const caught = isPadded && !honest && !tech
  quality = Math.max(0, Math.min(100, Math.round(quality)))
  honesty = Math.max(0, Math.min(100, Math.round(honesty)))
  const tell = caught ? 'Claimed it, could not back it up.' : honest ? 'Owned the gap. Respect.' : buzz ? 'Buzzword detected.' : tech ? 'Real specifics. Nice.' : 'Vague. Needs specifics.'
  return { quality, honesty, caught, tell }
}

export function offlineReaction(g: { quality: number; honesty: number; caught: boolean }) {
  if (g.caught) return 'Hmm. You listed that on your resume, right?'
  if (g.honesty > 75 && g.quality > 50) return 'Okay, that sounds like someone who has actually done it.'
  if (g.honesty > 75) return 'Fair, I appreciate you being straight with me.'
  if (g.quality > 60) return 'Good. Let me push a bit further.'
  return 'Can you be more specific?'
}

export function offlineFollowup(email: string, company: string, role: string) {
  const words = email.trim().split(/\s+/).length
  let score = 40
  if (words >= 25 && words <= 120) score += 20
  if (words > 180) score -= 25
  if (new RegExp(company.split(' ')[0], 'i').test(email)) score += 10
  if (new RegExp(role.split(' ')[0], 'i').test(email)) score += 8
  if (/(kindly revert|please reply asap|desperate|begging|why no reply)/i.test(email)) score -= 30
  if (/(built|shipped|github|link|demo|portfolio)/i.test(email)) score += 15
  score = Math.max(0, Math.min(100, score))
  return { score, verdict: score >= 60 ? 'Short, specific, has a link. Fine, I will look.' : 'Archived. Too generic.', revived: score >= 60 }
}

export function offlineReferral(ask: string) {
  const words = ask.trim().split(/\s+/).length
  let score = 20 + Math.min(words, 60)
  if (/(built|project|github|resume|role|team|because)/i.test(ask)) score += 25
  if (/^\s*(bhaiya|bro|sir)?\s*(referral|refer)\s*(de do|please|pls|do)?\s*$/i.test(ask)) score = 5
  const granted = score >= 60
  return {
    granted, score: Math.min(100, score),
    reply: granted ? 'Theek hai, send me your resume, I will drop it in the referral form tonight.' : 'Bhai, at least tell me which role and what you have built. Chai khatam karo, phir aana.',
  }
}

export function offlineRoast(kind: keyof typeof ROASTS) {
  const titles: Record<keyof typeof ROASTS, string> = {
    burnout: 'Inbox Refresher Supreme', scammed: 'Certified Telegram Victim', larp: 'Kubernetes "Expert"', noOffer: 'Aspiring Aspirant', offer: 'Actually Hired',
  }
  return { title: titles[kind], roast: pick(Math.random, ROASTS[kind]) }
}

export type InterviewReply = {
  reply: string; question: string; quality: number; honesty: number; caught: boolean; tell: string; verdict?: 'offer' | 'reject'; feedback?: string
}
export type { ChatTurn }
