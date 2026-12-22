import type { Listing, TaskCard, TaskTag } from './types'
import { mulberry32, pick, shuffle, uid } from './rng'

export const SKILLS = ['React', 'Node.js', 'Python', 'SQL', 'DSA', 'Machine Learning', 'Docker', 'Figma', 'Java', 'AWS', 'Next.js', 'Kubernetes', 'Rust', 'LLM Agents'] as const

/* fictional companies only */
const LEGIT = [
  ['Tiffin Tech', 'Bengaluru'], ['Jugaad AI', 'Remote'], ['Monsoon Analytics', 'Pune'], ['Kirana Kloud', 'Gurugram'],
  ['Rickshaw Robotics', 'Hyderabad'], ['Paneer Payments', 'Mumbai'], ['Dabba Systems', 'Remote'], ['Chutney Cloud', 'Noida'],
  ['Lassi Labs', 'Lucknow'], ['Bharat Bytes', 'Chennai'], ['Gully Games', 'Remote'], ['Pincode Logistics', 'Delhi'],
] as const
const SCAMMY = ['Global Infotech Solution Pvt', 'DreamCareer HR Services', 'TechStar Placement Hub', 'Amazing Jobs India', 'Future Leaders Corp', 'NextGen Work-From-Home LLP']

const ROLES = ['SDE Intern', 'Frontend Intern', 'Backend Intern', 'Full-Stack Intern', 'AI/ML Intern', 'Data Analyst Intern', 'Product Engineering Intern', 'GenAI Engineer Intern']

export const RED_FLAG_POOL = [
  'Asks for a ₹1,999 "registration / training kit" fee',
  'HR only reachable on Telegram',
  'Recruiter emails from a personal @gmail.com',
  'Stipend of ₹60k for "no skills needed"',
  '"No interview. Instant offer letter in 2 hours"',
  'Wants Aadhaar + bank details before any interview',
  'Company has no website, only a WhatsApp number',
  '"Only 3 seats left, pay today to block yours"',
]

const LEGIT_BLURBS = [
  'Ship features to a product used by {n}k shops. You will own one module end to end and get real code review.',
  'Small team, real users, messy codebase. You will write tests, fix bugs, and ship something live in week two.',
  'Work with the platform team on internal tools. Take-home first, then two rounds.',
  'We hire for fundamentals, not buzzwords. Expect a short assignment and a technical chat.',
  'Help us build the next version of our app. PPO possible for strong interns.',
]

const SCAM_BLURBS = [
  'Golden opportunity!! Work from home, earn big. Freshers welcome, no experience needed. Limited seats.',
  'Selected candidates get guaranteed placement + certificate. Small refundable training fee applies.',
  'Immediate joining. Direct offer letter. Contact HR on Telegram for fast processing.',
  'Top MNC client hiring 500 interns. Complete onboarding payment to confirm your slot today.',
]

const PRIORITY_SETS: TaskTag[][] = [
  ['core', 'tests', 'docs'],
  ['core', 'deploy', 'docs'],
  ['core', 'edge', 'tests'],
  ['core', 'deploy', 'edge'],
]

export function offlineListings(opts: { day: number; seed: number; skills: string[]; scamCount: number; clout: number }): Listing[] {
  const r = mulberry32(opts.seed + opts.day * 7919)
  const count = 4 + (opts.clout >= 40 ? 1 : 0)
  const scamIdx = new Set(shuffle(r, [...Array(count).keys()]).slice(0, opts.scamCount))
  const companies = shuffle(r, [...LEGIT])
  return [...Array(count).keys()].map((i) => {
    const scam = scamIdx.has(i)
    const role = pick(r, ROLES)
    const skills = [...new Set(shuffle(r, [...opts.skills, ...shuffle(r, [...SKILLS]).slice(0, 3)]))].slice(0, 3)
    if (scam) {
      const flags = shuffle(r, RED_FLAG_POOL).slice(0, 2)
      return {
        id: uid(), day: opts.day, company: pick(r, SCAMMY), role, stipend: `₹${pick(r, [45, 50, 60, 75])},000/mo`,
        location: 'Work From Home', workMode: 'Remote', skills, blurb: pick(r, SCAM_BLURBS),
        contact: pick(r, ['hr.dreamcareer2026@gmail.com', 't.me/HR_Priya_Official', '+91 9XXXX XXXXX (WhatsApp only)']),
        applyVia: pick(r, ['Pay & confirm on WhatsApp', 'Telegram DM', 'Google Form + UPI']),
        isScam: true, redFlags: flags, priorities: ['core'],
      } satisfies Listing
    }
    const [company, location] = companies[i % companies.length]
    return {
      id: uid(), day: opts.day, company, role, stipend: `₹${pick(r, [15, 20, 25, 30, 40])},000/mo`, location,
      workMode: location === 'Remote' ? 'Remote' : pick(r, ['Onsite', 'Hybrid'] as const), skills,
      blurb: pick(r, LEGIT_BLURBS).replace('{n}', String(Math.floor(r() * 90) + 10)),
      contact: `careers@${company.toLowerCase().replace(/[^a-z]/g, '')}.in`, applyVia: 'Careers page',
      isScam: false, redFlags: [], priorities: pick(r, PRIORITY_SETS),
    } satisfies Listing
  })
}

export const TASK_CARDS: TaskCard[] = [
  { id: 'core', title: 'Make the core feature actually work', hours: 2, tag: 'core', note: 'The thing they asked for.' },
  { id: 'tests', title: 'Tests for the core logic', hours: 1, tag: 'tests', note: 'Red, green, refactor.' },
  { id: 'docs', title: 'README with run steps', hours: 0.5, tag: 'docs', note: 'Reviewers read this first.' },
  { id: 'deploy', title: 'Deploy a live link', hours: 1, tag: 'deploy', note: 'Let them click, not clone.' },
  { id: 'edge', title: 'Handle edge cases & errors', hours: 1, tag: 'edge', note: 'Empty states, bad input.' },
  { id: 'polish', title: 'Dark mode + fancy animations', hours: 1.5, tag: 'polish', note: 'Looks great in the video.' },
  { id: 'micro', title: 'Split into 6 microservices', hours: 2, tag: 'overkill', note: 'For "scale".' },
  { id: 'rust', title: 'Rewrite it in Rust', hours: 2, tag: 'overkill', note: 'Trust me bro.' },
]

export const TAKEHOME_BUDGET = 4

export function scoreTakeHome(chosen: string[], priorities: TaskTag[]) {
  const cards = TASK_CARDS.filter((c) => chosen.includes(c.id))
  let score = 0
  const notes: string[] = []
  if (!cards.some((c) => c.tag === 'core')) {
    notes.push('Nothing actually works. Instant reject.')
    return { score: 5, notes }
  }
  for (const c of cards) {
    if (c.tag === 'core') score += 40
    else if (priorities.includes(c.tag)) { score += 22; notes.push(`They loved: ${c.title.toLowerCase()}.`) }
    else if (c.tag === 'overkill') { score -= 15; notes.push(`"${c.title}" read as over-engineering.`) }
    else if (c.tag === 'polish') { score += 4; notes.push('Nice polish, but not what they grade.') }
    else score += 8
  }
  const missed = priorities.filter((p) => p !== 'core' && !cards.some((c) => c.tag === p))
  if (missed.length) notes.push(`They wanted to see: ${missed.join(', ')}.`)
  return { score: Math.max(0, Math.min(100, score)), notes }
}

export const FAMILY_CALLS = [
  { who: 'Mummy', line: 'Beta, Sharma ji ka ladka got 32 LPA. Tumhara kya hua?' },
  { who: 'Chachu', line: 'Arre, why not just do government job prep? Stable life.' },
  { who: 'Papa', line: 'Placement ho gaya? Relatives are asking at the shaadi.' },
  { who: 'Bua', line: 'My neighbour\'s son is in Google. You also apply there na?' },
]

export const FAMILY_CHOICES = [
  { id: 'honest', text: 'Be honest: "Still trying, it\'s a tough season. I\'m on it."', sanity: 4, note: 'Honesty took the weight off.' },
  { id: 'larp', text: 'LARP: "Haan haan, 3 offers in hand, choosing one."', sanity: 6, larp: 12, note: 'Felt good for 10 seconds. Now they expect a party.' },
  { id: 'dodge', text: 'Dodge: "Network issue... hello? Hello?"', sanity: -2, note: 'They called back twice.' },
]

export const HUSTLE_TEMPLATES = [
  'I am humbled and thrilled to announce that I have started my journey of {x}. Grateful for this opportunity to grow. #OpenToWork #Hustle',
  'Day {d} of the placement grind. Rejected? No. Redirected. 🚀 Here are 5 lessons {x} taught me about leadership.',
  'Most people won\'t tell you this, but {x} changed everything for me. Agree?',
]

export function offlineHustle(input: string, day: number) {
  const t = HUSTLE_TEMPLATES[day % HUSTLE_TEMPLATES.length]
  const x = input.trim() || 'learning'
  const post = t.replace('{x}', x.toLowerCase()).replace('{d}', String(day))
  const cringe = Math.min(100, 45 + (/(humbl|thrill|journey|grind|lesson|agree|leader)/i.test(input) ? 30 : 0) + Math.floor(Math.random() * 20))
  return { post, cringe, likes: 20 + Math.floor(cringe * 3.4), comment: 'Congrats! 🎉 (from someone you have never met)' }
}

export const ROASTS = {
  burnout: ['You spent the season refreshing your inbox at 3 AM. The inbox won.', 'Sanity hit zero. Your laptop fan is now the loudest thing in your life.'],
  scammed: ['You paid a stranger on Telegram for a "training kit". It was a PDF of a PDF.'],
  larp: ['You claimed Kubernetes. They asked what a pod is. You said "like AirPods but for servers."'],
  noOffer: ['Ten days, zero offers. But your LinkedIn bio now says "Aspiring".', 'No offer yet. Placement SZN is a marathon, and you just finished the warm-up.'],
  offer: ['You actually got an offer. Without LARPing. Respect.', 'Offer letter secured. Mummy can finally answer Sharma ji.'],
}
