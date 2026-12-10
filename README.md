# AI Agents — Desktop AI Agent Characters for Mac

A bar of AI characters that floats on your macOS desktop at all times. Three characters — fox, cat, and rabbit — each take on their own role (news anchor, idea planner, budget analyst), brief you by voice, and hold a relay discussion with each other in meeting mode.

![screenshot](ui/Gemini_Image.png)

## Why I built it

I kept having to open a terminal or browser just to check the news, new ideas, or cost numbers, and I wondered what it would feel like if a character living on the desktop just briefed me automatically every day. I split that into three characters instead of one — a news anchor (Foxy), an idea planner (Kitty), and a budget analyst (Bunny) — because having distinct personas and voices hand results off to each other and debate them, especially during the daily-digest relay meeting, turned out to be more natural and more fun to watch than a single do-everything assistant. This is a separate experiment from `agent_room`, built independently around the same underlying idea of showing AI agents as characters.

## Characters

| Character | Name | Role | Default briefing time |
|---|---|---|---|
| 🦊 Fox | **Foxy** | News anchor — hunts the internet/news for people's complaints, problems, and unmet needs | 09:00 |
| 🐱 Cat | **Kitty** | Idea planner — turns the problems Foxy finds into actionable ideas and strategies | 11:00 |
| 🐰 Rabbit | **Bunny** | Budget analyst — breaks down API/SaaS/infra costs with real numbers | 14:00 |

Meeting mode is designed as a relay: after greetings, Foxy raises a problem first, then Kitty picks it up with an idea.

## Key features

- **Desktop bar**: a transparent, frameless, always-on-top window shows the character video; drag to reposition, and the position is saved and restored automatically.
- **Daily digest (automatic morning meeting)**: at a configured time each day (09:00 by default) the agents hold an automatic relay meeting — Foxy raises a problem → Kitty proposes an idea → Bunny checks the cost → Kitty proposes launch tactics — and saves the result as a summary plus full meeting transcript (in English) to `digests/YYYY-MM-DD.md`. Foxy announces by voice when it's done. The 📋 button on the bar also triggers it manually.
- **Voice briefings**: NewsAPI collects keyword-matched news → OpenAI (gpt-4o) summarizes it → ElevenLabs TTS plays it back in each character's own voice.
- **Meeting mode**: a 3-character group chat that keeps conversation history, with each agent responding in character.
- **Persistent conversation memory**: every conversation (1:1 on the bar, meetings, digests) is saved per-agent to `memory/conversations.json`, so it carries over across app restarts — asking "what happened to that idea from yesterday?" actually works.
- **Voice input**: records from the mic and transcribes it via OpenAI Whisper STT.
- **Scheduler**: built on node-schedule; each character's briefing time can be changed from the settings window (automatic briefing is currently disabled in `main.ts`).
- **Greeting caching**: each greeting line is synthesized once and cached to disk, so later runs reuse it instead of spending TTS credits again.
- **Global shortcut**: `⌘⇧Space` — start or end a voice conversation with Foxy instantly from any other app.
- **Settings window**: edit API keys, per-character Voice IDs, schedules, and the user profile from a GUI (persisted to `.env` + `settings.json`).
- **Menu bar widget + app icon**: show/hide the bar, run the digest, or open the meeting/settings windows from the tray. A "Today's Digest" widget window shows the latest digest at a glance. The three-character app icon (`assets/icon/agents.icns`) appears in the Dock.

## Tech stack

- **Electron 28** + **TypeScript** — the desktop app
- **OpenAI** — gpt-4o (conversation, briefings), whisper-1 (speech-to-text)
- **ElevenLabs** — per-character TTS voices
- **NewsAPI** — news collection for briefings
- **node-schedule** — the briefing/digest scheduler

## Getting started

### 1. Install

```bash
npm install
```

### 2. Environment variables

Create a `.env` file at the project root (or fill these in from the settings window GUI instead):

```env
OPENAI_API_KEY=sk-...
ELEVENLABS_API_KEY=...
NEWS_API_KEY=...

# Per-character Voice IDs generated in ElevenLabs
VOICE_FOX=...
VOICE_CAT=...
VOICE_RABBIT=...

# (optional) a short user profile passed to the agents
USER_PROFILE=...
```

### 3. Run it

```bash
npm run dev
```

`dev.sh` runs the TypeScript watch compiler and Electron together. `npm run build` just builds, and `npm start` runs the built output.

### 4. Build a distributable .dmg

```bash
npm run dist   # → release/AI Agents-<version>-arm64.dmg
```

The packaged app stores `.env`, digests, conversation memory, and audio under `~/Library/Application Support/ai-agents/` (API keys can be entered from the settings window).

### Feeding Bunny real data

Drop CSVs (household budget, expense records, etc.) into the `data/` folder and Bunny will answer using statistics from the most recent file.

### Feeding Foxy real data

Run the find_complain backend (`localhost:8080`) and Foxy will brief you using its Reddit complaint-analysis results instead. If it's not running, Foxy falls back to NewsAPI automatically. The address can be changed via the `FIND_COMPLAIN_URL` environment variable.

## Project structure

```
agents/
├── src/
│   ├── main.ts            # Electron main process — window management, IPC handlers, settings persistence
│   ├── config.ts          # agent definitions (persona, system prompt, keywords, schedule)
│   ├── scheduler.ts       # node-schedule-based briefing/digest scheduler
│   ├── digest.ts          # automatic morning meeting → daily digest (digests/*.md)
│   ├── memory.ts          # per-agent persistent conversation memory (memory/conversations.json)
│   ├── preload.ts         # renderer ↔ main IPC bridge
│   ├── agents/
│   │   └── BaseAgent.ts   # shared logic for briefing / meeting responses / TTS
│   ├── services/
│   │   ├── openai.ts      # gpt-4o conversation/briefing, Whisper STT
│   │   ├── elevenlabs.ts  # TTS
│   │   └── news.ts        # NewsAPI news collection
│   └── renderer/
│       ├── bar.html       # the desktop character bar
│       ├── meeting.html   # the 3-agent meeting window
│       ├── digest.html    # today's digest widget
│       └── settings.html  # settings window
├── assets/
│   ├── images/            # character images/video
│   ├── videos/            # talking animations (webm)
│   ├── icon/              # app icon (.icns, dock/tray PNGs)
│   └── audio/             # cached generated TTS mp3s
└── dev.sh                 # tsc watch + electron launch script
```

How it all actually works (window layout, the IPC map, briefing/meeting/voice-conversation flows) is documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); estimated API usage costs are in [docs/COSTS.md](docs/COSTS.md).

## Roadmap

- [x] **Automatic morning meeting → daily digest**: the scheduler and meeting mode combine to run an automatic agent meeting every morning and save the result as a markdown log
- [x] **find_complain integration**: Foxy briefs using real data from the find_complain backend's Reddit complaint collection/analysis — used automatically when the `localhost:8080` backend is running, falling back to NewsAPI otherwise
- [x] **Giving agents tools**: Bunny reads the latest CSV (household budget/expenses) from the `data/` folder to answer with real numbers (Foxy uses find_complain + NewsAPI)
- [x] **Persistent conversation memory**: meeting history is saved to a file for continuity across sessions
- [x] **Distribution**: electron-builder .dmg packaging (`npm run dist` → `release/AI Agents-*.dmg`)
- [x] Auto-start on login (settings window), global shortcut `⌘⇧Space` (toggle a voice conversation with Foxy from anywhere)
