# Devpost submission: ELDEN CAP

## The 2 sentences (problem + how the game solves it)

Every student has a real problem, like doomscrolling till 4 AM, a ₹1,999 fake internship offer or a ghosting groupmate, and it survives on the lies we tell ourselves about it. ELDEN CAP turns your exact problem into an AI-forged souls-like boss whose minions are those lies: you learn to tell CAP from NO CAP in combat, beat it, and walk away with a concrete 3-step plan for the real thing.

## Short tagline

A souls-like where the final boss is your real problem, and the AI builds it from your own words.

## What it does

- You type a real problem. The AI forges a boss with a name, an epithet, 3 phases of lies, truths and voiced lines, a weakness, and a real 3-step plan.
- A cinematic intro with narration and subtitles leads into an open realm: a village, the Grove, the Ruined Chapel, the Dead Woods and the boss arena.
- Souls combat: slash, roll with i-frames, stamina, lock-on, chai flasks, and a chai-tapri bonfire. Deaths show "YOU GOT CAUGHT LARPING".
- Cap / no-cap in every fight:
  - Lies charge at you; you cut them.
  - Truths walk calmly; hitting one hurts you.
  - The boss can only be hurt in its Lie stance.
- Voiced NPC side quests: a blacksmith forges your sword, a chai-wala, a "senior" selling a ₹1,999 internship, and a lost fresher.
- Ground messages that are either hints or traps, a doomscroll phone that heals you while the world closes in, and a gallery of everyone's bosses with per-boss leaderboards.

## How it uses AI

LLM boss forge (Groq gpt-oss-120b with fallbacks), validated server-side and stored in Supabase. Groq Orpheus TTS voices the narrator, the boss and the NPCs, with subtitles. Crisis-type problems are detected and never turned into a fight.

## Links to fill in

- Playable: https://placement-szn.vercel.app (or the custom domain)
- Repo: https://github.com/GamerxD01/placement-szn
- Demo video: (upload elden_cap_trailer.mp4 to YouTube, unlisted)

## Checklist before 6:00 PM IST

- [ ] Tick Preview + Production on GROQ_API_KEY in Vercel
- [ ] Merge `dungeon` → `main` (production deploy)
- [ ] Play one full run on the live link
- [ ] Upload the demo video and paste the link
- [ ] Paste the 2 sentences above into Devpost
- [ ] Optional: claim a Name.com promo code on Discord for the "Most Creative Domain" prize (e.g. elden.cap… / eldencap.live / caughtlarping.live)
