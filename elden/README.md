# ELDEN CAP

**A souls-like where the final boss is your real problem.**

Type a real problem from your life ("I doomscroll till 4 AM", "I got a ₹1,999 internship offer on WhatsApp", "my group project partner ghosted me"). An LLM forges it into a boss with a name, an epithet, three attack phases and its own lies. Then you walk into its realm and fight it.

Built for **Larpathon 2026**: *turn your real problem into a playable game.*

## The idea

Every problem survives on the lies it tells you. In ELDEN CAP those lies are literal enemies.

- **Lies (CAP)** charge at you shouting the excuses that keep your problem alive ("I work better under pressure"). Cut them down.
- **Truths (NO CAP)** walk calmly and say things that are true and useful. Hit one and it costs you; walk into one and you heal, with double damage on your next boss hits.
- **The boss** switches between a **Lie stance** (red, open to attack) and a **Truth stance** (gold, your damage reflects back). It slams, throws lie orbs and sends out shockwaves you have to roll through.
- **Win** and the boss drops loot: a concrete **3-step real-world plan** for your actual problem.

## What's in the game

- **Third-person souls combat:** slash, dodge-roll with i-frames, stamina, lock-on, chai flasks (estus) and a chai-tapri bonfire that respawns enemies.
- **An open realm:** a village, the Grove, the Ruined Chapel, the Dead Woods and the boss arena. Find 3 Truth Shards to break the boss's shield.
- **Cinematic intro** with narration and subtitles, plus a camera flyover of the realm.
- **Voiced NPCs and side quests:**
  - **Lohar Dada the blacksmith:** you start with bare fists. Break 3 lies and he forges the *Sword of No Cap*.
  - **Ramu Kaka the chai-wala:** cut 5 lies for 2 extra flasks.
  - **The Senior who "knows people":** pay his ₹1,999 internship fee, or call it CAP.
  - **A lost fresher:** find their ID card in the Dead Woods.
- **Souls-style ground messages:** some are real hints and some are traps. Judge each one CAP or NO CAP; believe a trap and you get ambushed.
- **Doomscroll phone (T):** an endless reel feed. Every scroll heals a little, but you can't move while enemies close in. Hit 100% brainrot and you freeze. Put it down after 8 reels and you **touched grass**.
- **Death screen:** *YOU GOT CAUGHT LARPING.* Respawn at the tapri and keep your shards. One more try.
- **Boss gallery:** every forged boss is saved, so you can fight other people's problems, each with its own fastest-win leaderboard. Share links open straight to that boss.
- **Safety:** problems about self-harm, abuse or crisis are never turned into a fight. The player gets a support card (Tele-MANAS 14416) instead.

## Controls

| Action | Keys |
| --- | --- |
| Move / sprint | WASD / Shift |
| Attack | Left click |
| Dodge roll | Space or right click |
| Lock on | Q or middle click |
| Drink chai flask | R |
| Talk / read / rest | E |
| Choose an option | 1 / 2 |
| Doomscroll | T |
| Pause | Esc |

## How the AI is used

| Where | What it does |
| --- | --- |
| `api/bosses.ts` | **Boss forge.** Turns your problem into a full boss spec (name, title, model, colours, HP, weakness, 3 phases of lies / truths / boss lines, 3-step real plan). Validated and sanitised server-side, then saved to the gallery. |
| `api/ai.ts` | Arcade mode (CAP HUNTER): fresh cap / no-cap claims and the end-of-run roast. |
| `api/voice.ts` | Narrator, boss and NPC voices via Groq Orpheus TTS, with subtitles. Falls back to the browser voice. |

Provider chain: Groq `gpt-oss-120b` → `gpt-oss-20b` → Gemini → OpenRouter, with an offline forge so the game never breaks. Prompts live on the server, so the key can't be turned into a free chatbot.

## Stack

Vite, React 18, TypeScript, three.js, @react-three/fiber and drei, @react-three/postprocessing (bloom, vignette, ACES), zustand, Tailwind v4, motion. Vercel functions and Supabase (gallery and leaderboards).

## Run it

```bash
npm install
npm run dev          # game at http://localhost:5173 (offline forge)
```

Environment variables for the full experience (Vercel):

```
GROQ_API_KEY=...       # boss forge + voices
SUPABASE_URL=...       # gallery + leaderboards
SUPABASE_KEY=...       # publishable key, RLS insert/select only
```

## Asset credits (all CC0)

- Characters, village, nature: [Quaternius](https://quaternius.com) (Ultimate Modular Men/Women, Medieval Village, Stylized Nature MegaKit, Ultimate Guns), via [Poly Pizza](https://poly.pizza)
- Ruins, pillars, banners: [KayKit Dungeon Remastered](https://kaylousberg.itch.io) by Kay Lousberg
- Photoscanned rocks, cliffs, statue, fire pit, lanterns, PBR ground and HDRI sky: [Poly Haven](https://polyhaven.com)
- Fonts: Cinzel, Bricolage Grotesque, IBM Plex Mono (Google Fonts)
