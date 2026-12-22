<div align="center">

<img src="docs/banner.jpg" alt="MORROW · The Last Minute" width="100%">

# M O R R O W
### *After Hours · the last minute*

**It's 5:59 PM. It has been 5:59 PM for a very long time.**

A dark-fantasy, first-person souls-like about the resignation letter you never sent.

<br>

[![Play now](https://img.shields.io/badge/▶_PLAY_NOW-in_your_browser-e0c08a?style=for-the-badge&labelColor=0b0d12)](https://morrow-after-hours.vercel.app)
[![Watch on YouTube](https://img.shields.io/badge/▶_WATCH-on_YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white&labelColor=0b0d12)](https://www.youtube.com/watch?v=QyQh4UeZw8k)
[![Larpathon 2026](https://img.shields.io/badge/LARPATHON-2026-8a7a5a?style=for-the-badge&labelColor=0b0d12)](#)

![AI](https://img.shields.io/badge/AI-Groq_gpt--oss--120b-f55036?style=flat-square)
![WebGL](https://img.shields.io/badge/WebGL-one_HTML_file-5586a4?style=flat-square)
![Install](https://img.shields.io/badge/install-none-2f7d4f?style=flat-square)
![Touch](https://img.shields.io/badge/touch-supported-6a4a24?style=flat-square)

</div>

---

<div align="center">
<img src="docs/gameplay.gif" alt="Fighting the Chairman" width="80%">
</div>

> *"Just one minute on my phone. Then I look up, and my evening is gone."*

## ✦ The real problem

Burnout doesn't look like a monster. It looks like **one more message at 11 PM**, a phone you pick up "for a minute", the guilt of being the first to leave, and a resignation letter that stays in drafts forever.

**MORROW turns that hour into a boss fight.** The office has frozen into a gothic cathedral at the end of the workday. Three bells hold the clock at 5:59. At the top waits **the Chairman**. He gets stronger with every wasted minute, and **he learns how you fight**.

## ✦ How it plays

<table>
<tr>
<td width="50%"><img src="docs/chairman.jpg" alt="The Chairman"></td>
<td width="50%"><img src="docs/parry.jpg" alt="Parry and Focus"></td>
</tr>
<tr>
<td valign="top"><b>The Chairman learns you.</b> Enemies track your habits and start predicting your dodges. Vary your direction or get read.</td>
<td valign="top"><b>Parry on gold, dodge on purple.</b> Strike in threes, raise your shield for a perfect return, and shield-bash after a block. A perfect return fills <i>Focus</i> and unlocks <b>Do Not Disturb</b>.</td>
</tr>
<tr>
<td><img src="docs/doomscroll.jpg" alt="Doom scroll"></td>
<td><img src="docs/dragon.jpg" alt="Dragon in the valley"></td>
</tr>
<tr>
<td valign="top"><b>Doomscroll, if you dare.</b> Each swipe heals you and gives stamina. It also costs seconds and forges armour for the Chairman, and every sixth swipe lets HR send him another attack.</td>
<td valign="top"><b>Beyond the minute, a whole shift waits.</b> A blacksmith, two dragons and a valley of unfinished work. Ivo forges a real sword, Tarn turns plates into armour, and Lata's stew and Wren's water keep you going.</td>
</tr>
</table>

### The three bells

Each bell has a keeper. **Defeat it** to gain a power and refill your flasks, or **hold <kbd>E</kbd> to defer it**: the keeper vanishes, but **the Chairman takes its weapon**.

Every bell you put off is waiting for you at the top. **How much of your evening can you take back?**

## ✦ The AI layer

MORROW reads your real problem, turns it against you, then helps you get out of it for real.

```mermaid
flowchart LR
    A["You type your real problem<br/><i>'My manager messages me at 11 PM'</i>"] --> B["/api/ai · morrow_intake<br/>Groq gpt-oss-120b"]
    B --> C["Your resignation letter<br/>on a parchment scroll"]
    B --> D["Chairman taunts<br/>about YOUR situation"]
    B --> E["HR reports<br/>filed when you swipe"]
    B --> F["3-step real exit plan"]
    G["How you actually fought<br/>deaths · parries · swipes · deferred bells · predictability"] --> H["/api/ai · morrow_review"]
    H --> I["The Chairman's<br/>Performance Review"]
    F --> I
```

- **The intake.** *"What keeps you here after hours?"* Your answer becomes the resignation letter you finally get to hand in.
- **Taunts aimed at you.** The Chairman's lines are written about your problem, not generic boss barks.
- **The performance review.** When you resign, or fall, the Chairman reviews *you* with your real numbers: deaths, parries, phone swipes, deferred bells and how predictable you were. Then you get a 3-step exit plan for real life.
- **Safety first.** A problem about self-harm or crisis is never turned into a fight. The player gets a support card (Tele-MANAS, 14416) instead.
- **Works offline too.** If the AI can't be reached, hand-written text takes its place and the game plays on.

## ✦ Also in the box

- 🎙️ **Voiced cutscenes and dialogue**, with subtitles
- 🎵 **The cathedral's music on the main menu**
- 💾 **Three save slots**, from the title screen, the pause menu or <kbd>F5</kbd>
- 🏅 **15 Commendations**, such as *Boundary Setter* (10 parries), *Clean Exit* (resign without touching the phone) and *Leaves At Six Sharp*
- 🗺️ A valley **map**, a **journal** of jobs and dragons, and a **torch**
- 📅 A **daily contract** and difficulty settings
- 📱 **Touch controls**: left stick to run, drag on the right to look

## ✦ Controls

| Action | Keys |
|---|---|
| Move · run | <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Shift</kbd> |
| Look | Mouse or arrow keys |
| Strike (in threes) | <kbd>Click</kbd> or <kbd>F</kbd> |
| Parry · hold guard | <kbd>Right click</kbd> or <kbd>Q</kbd> |
| Dodge | <kbd>Space</kbd> |
| Heal | <kbd>R</kbd> |
| Talk · hold to defer a bell | <kbd>E</kbd> |
| Phone feed | <kbd>P</kbd> |
| Map · journal · torch | <kbd>M</kbd> · <kbd>J</kbd> · <kbd>T</kbd> |
| Stew · water | <kbd>1</kbd> · <kbd>2</kbd> |
| Combat lock · pause | <kbd>L</kbd> · <kbd>Esc</kbd> |
| Save slots | <kbd>F5</kbd> |

## ✦ Under the hood

```
morrow/
├── index.html     the whole game in one file: WebGL, cathedral and valley, combat, voice
├── ai-layer.js    real-problem intake, AI letter, taunts, HR reports, performance review
├── slots.js       three save slots on top of the camp autosave
├── feats.js       15 commendations
└── title-music.js the in-game cathedral music, looped on the main menu
api/
└── ai.ts          Vercel function: Groq gpt-oss-120b, falling back to 20b, Gemini, OpenRouter
docs/              demo video, banner, screenshots
```

- **No install and no build for the game.** It's one HTML file with its textures and voice lines inside it.
- **Prompts stay on the server**, so the API key can't be used as a free chatbot.
- **The add-ons sit on top** of the core game; its code is untouched.

### Run it locally

```bash
git clone https://github.com/GamerxD01/morrow-the-last-clock
cd morrow-the-last-clock/morrow
python3 -m http.server 8000
# open http://localhost:8000 (the AI uses its built-in text without the API)
```

For the full AI experience, deploy to Vercel with `GROQ_API_KEY` set.

## ✦ The demo

<div align="center">
<a href="https://www.youtube.com/watch?v=QyQh4UeZw8k"><img src="https://img.youtube.com/vi/QyQh4UeZw8k/maxresdefault.jpg" alt="Watch the 90-second demo on YouTube" width="80%"></a>
<br><b><a href="https://www.youtube.com/watch?v=QyQh4UeZw8k">▶ Watch the 90-second demo on YouTube</a></b> · <sub><a href="docs/morrow-demo.mp4">or the MP4 in this repo</a></sub>
</div>

---

<div align="center">

<sub>Earlier prototypes from the same jam (ELDEN CAP and CAP HUNTER) live in <code>elden/</code> and <code>src/</code>, kept for history.</sub>

**Built for Larpathon 2026 by [GamerxD01](https://github.com/GamerxD01).**

*Hand in your resignation. Leave at six.*

</div>
