# Placement SZN

**A browser game about a problem I'm living right now: the final-year internship hunt.**

Every morning there are new listings, and some of them are scams. Recruiters ghost you, take-homes eat your evenings, and the skills you "slightly exaggerated" on your resume are exactly what the interviewer asks about. Your family calls to ask about Sharma ji's son's package. You have 10 days and one goal: land a real offer without burning out, getting scammed, or getting caught LARPing.

> The more you LARP, the less you LARP.

Play: https://placement-szn.vercel.app

## The real problem → the mechanic

| Real life | In the game | How you handle it |
|---|---|---|
| Fake internship listings (pay a "training fee") | **HireBazaar board**: AI writes each day's listings, with scams mixed in | Call **CAP** on the scams for aura. Pay a scam and you lose ₹1,999 and sanity |
| Padding your resume | **LARP heat**: fake skills get you more matches | AI interviewers probe every claim. Admitting a gap is safe, bluffing gets you caught |
| Posting cringe "humbled to announce" updates | **LinkedOut**: AI turns your real day into a hustle post | You gain clout, but heat rises and interviewers dig harder |
| Recruiters ghosting | **Tracker**: ghosted applications | Write a follow-up. AI grades it like a recruiter skimming at 11 PM |
| Take-home assignments | **Library**: 4 hours, 8 task cards | Ship what they actually grade (tests, README, deploy), not microservices |
| Asking seniors for referrals | **Chai Tapri**: Rohan bhaiya | A specific, respectful ask gets you a referral. "bhaiya referral de do" doesn't |
| Family pressure | Random calls | Be honest, dodge, or LARP (which adds heat) |
| Burnout | **Sanity bar**: rejections and late nights drain it | Sleep, chai, and pacing yourself. At zero, the season ends |

## Modes
- **Daily Drive**: everyone gets the same seeded listings each day, with a global leaderboard and a streak, so there's a reason to come back tomorrow
- **Classic Season**: 10 days with fresh AI-generated listings every morning
- **Mass Hiring Hell**: 7 days, more scams, less sanity

## How the AI works (more than a prompt wrapper)
All prompts live server-side in `api/ai.ts` (a Vercel function). The AI returns structured JSON, and the game engine applies it:
- **Listing generator**: the engine decides which slots are scams, then the AI writes believable listings around red flags plus each company's hidden take-home priorities.
- **Interviewer**: grades every answer on `quality` and `honesty`, flags `caught` when you bluff about a claimed skill, gives a "tell" (like a poker tell), and its suspicion scales with your LARP heat.
- **Recruiter, senior and PR reviewer**: score your follow-up emails, referral asks and take-home choices.
- **Roast**: writes your end-of-season title card.

The provider chain is Groq (`openai/gpt-oss-120b`, then `gpt-oss-20b`), then Gemini, then OpenRouter. If every provider fails, an **offline brain** (heuristic graders and seeded generators) keeps the game fully playable.

## Stack
Vite, React, TypeScript, Tailwind v4, Motion, Zustand, Lucide · Vercel functions · Supabase (leaderboard)

## Run locally
```bash
npm install
npm run dev            # game with the offline brain
vercel dev             # game plus /api with your keys in .env.local
```
Env: `GROQ_API_KEY` (and optionally `GEMINI_API_KEY`, `OPENROUTER_API_KEY`), `SUPABASE_URL`, `SUPABASE_KEY`.

Built solo in 6 hours at Larpathon 2026.
