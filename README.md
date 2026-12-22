# Placement SZN

**A 3D browser arcade game about a problem I'm living right now: the final-year internship hunt.**

It's placement season on campus and you have 2 minutes 30 seconds. Listings float around the quad, and some of them are scams. Recruiters who ghosted you are literally chasing you. Sprinting is LARPing: it's fast, but the AI interviewers can smell it. Land offers, build a combo, beat the daily leaderboard, then go one more season.

> The more you LARP, the less you LARP.

Play: https://placement-szn.vercel.app

## The real problem → the mechanic

| Real life | In the game | How you handle it |
|---|---|---|
| Fake internship listings ("pay ₹1,999 training fee", Telegram HR) | Floating letters open a listing card with a **6-second timer** | **APPLY** to real ones, call **CAP** on scams. Paying a scam costs ₹1,999 and sanity, and kills your combo |
| Recruiters ghosting you | **Ghosts** roam campus and chase you, and more join as the season goes on | Dodge them. Each touch drains sanity and breaks your combo |
| Padding your resume / LinkedIn hype | **LARP sprint** (hold Shift): fast, but LARP heat rises | High heat makes ghosts faster and AI interviewers set a higher bar |
| Interviews | Good applications become a **green beam** at the Placement Cell | One AI question, 40 seconds. Honest answers score; bluffing gets you **Caught LARPing** |
| Take-home assignments | Stand in the **Library** circle to ship one | x1.5 score for 20 seconds |
| Seniors' referrals | Rare **golden letter** from Rohan bhaiya | Your next real application becomes an instant interview |
| Burnout | **Sanity bar** | The **Chai Tapri** restores it. At zero, the season ends |

## Why you come back
- **Daily Drive**: the same seeded listings for everyone each day, a global leaderboard (Supabase) and a streak
- **Career rank** carries across runs: Fresher → Shortlisted → Intern → PPO Holder → SDE-1 → 10x Engineer (allegedly)
- Combo multipliers, personal bests, an AI-written roast title at the end of every run, and a share card

## How the AI works (more than a prompt wrapper)
Every prompt lives server-side in `api/ai.ts` (a Vercel function), and the AI returns structured JSON that the game engine applies:
- **Listing writer**: the engine picks which slots are scams, then the AI writes believable listings around subtle red flags. Every run is different.
- **Interviewer**: asks a practical question about a skill on your "resume", then grades your answer on `quality` and `honesty`, flags `caught` when you bluff, and returns a verdict. Your LARP heat raises the bar.
- **Roast**: writes your end-of-season title and a two-line roast from your run stats.

The provider chain is Groq `openai/gpt-oss-120b`, then `gpt-oss-20b`, then Gemini, then OpenRouter. If every provider fails, an **offline brain** (seeded listing generator and heuristic grader) keeps the game fully playable.

## Stack
Vite · React · TypeScript · three.js via React Three Fiber · Tailwind v4 · Motion · Zustand · Lucide · Vercel functions · Supabase

## Run locally
```bash
npm install
npm run dev        # game with the offline brain
vercel dev         # game plus /api with keys from .env.local
```
Env: `GROQ_API_KEY` (optional: `GEMINI_API_KEY`, `OPENROUTER_API_KEY`), `SUPABASE_URL`, `SUPABASE_KEY`.

Built solo in 6 hours at Larpathon 2026.
