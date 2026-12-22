# MORROW · After Hours

**A dark-fantasy, first-person browser game about trying to quit a job that won't let you go.**

Six o'clock never comes. The office has frozen into a cathedral, three bells hold the clock at the end of the workday, and somewhere at the top the **Chairman** is waiting for your resignation letter. He learns how you fight.

Built for **Larpathon 2026**: *turn your real problem into a playable game.* The real problem here is burnout, the hour that never ends: overtime, HR reports, a phone that keeps pulling you back in, and the fear of actually handing in the letter.

▶ **Play:** https://morrow-after-hours.vercel.app

## How it plays

- **Explore the valley** and resolve the **three bells**. Defeat each bell's keeper to gain a power and refill your flasks, or **hold E to defer it**: the keeper vanishes, but the Chairman takes their weapon.
- **Souls-style combat:** strikes in threes, a shield you can raise for a parry, dodges, stamina, and healing flasks.
  - Raise your shield on **gold** attacks to stagger the attacker.
  - Dodge **purple** attacks and vary your direction, because **enemies learn your habits**.
  - After blocking a weapon, keep guarding and tap Strike to shield-bash.
- **Your phone (P):** swipe the feed for stamina, but every sixth swipe lets HR send the Chairman another attack.
- **Jobs and NPCs:** Ivo forges a real sword (+13 damage) to replace your letter opener. Tarn turns two plates into armour and a stronger shield. Lata's stew and Wren's water keep you going. Choose a job or a dragon to follow in your journal.
- **Voiced cutscenes and dialogue** with subtitles, a valley map, a torch, a daily contract and difficulty settings.

## Added during the jam

- **Real-problem intake (AI):** before the shift you type what keeps *you* after hours. The AI writes your resignation letter (shown as a parchment scroll), the Chairman's taunts, and the HR reports filed when you swipe your phone, all about your problem.
- **AI performance review:** when you resign (or fall to the Chairman), he writes your review from your real stats: deaths, parries, phone swipes, deferred bells and how predictable you were. You also get a 3-step real-world exit plan.
- **Save slots:** three named files from the title, the pause menu or F5. Load one to return to the gate with your gear and duties.
- **Commendations:** 15 achievements, such as *Boundary Setter* (10 parries), *Clean Exit* (resign without touching the phone) and *Leaves At Six Sharp*.

## Controls

| Action | Keys |
| --- | --- |
| Move / run | WASD / Shift |
| Look | Mouse or arrow keys |
| Strike (in threes) | Click or F |
| Parry / hold guard | Right click or Q |
| Dodge | Space |
| Heal | R |
| Talk, or hold to defer a bell | E |
| Map / journal / torch | M / J / T |
| Stew / water | 1 / 2 |
| Phone feed | P |
| Combat lock / pause | L / Esc |
| Save slots | F5 |

Touch: left stick to run, drag on the right to look, plus on-screen buttons.

## Tech

One self-contained HTML file (`morrow/index.html`): WebGL rendering, procedural cathedral and valley, embedded voice audio and textures. No server and no network calls; it runs offline once loaded. Vercel serves it as a static page.

## Also in this repo

`elden/` and `src/` hold the earlier prototypes built during the same hackathon (ELDEN CAP and CAP HUNTER). They're kept for history; they are not the submission.
