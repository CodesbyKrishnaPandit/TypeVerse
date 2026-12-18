# TYPEVERSE — Master the Keyboard. Conquer the Universe.

[![License: MIT](https://img.shields.io/badge/License-MIT-22d3ee.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

**MADE BY A STUDENT TO HELP STUDENTS TYPE FAST** — built by **Krishna Pandit**.

A polished, fully offline typing arcade and training platform built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion and HTML5 Canvas**. TYPEVERSE combines three independent arcade typing games with a traditional timed practice mode, per-key analytics, deterministic daily challenges, local leaderboards and browser-synthesized sound effects. No account, server, image files or audio files are required — everything runs in your browser and is stored locally.

**🎮 Play it live:** [https://codesbykrishnapandit.github.io/TypeVerse/](https://codesbykrishnapandit.github.io/TypeVerse/)  
**💻 Source code:** [github.com/CodesbyKrishnaPandit/TypeVerse](https://github.com/CodesbyKrishnaPandit/TypeVerse) · **📄 License:** [MIT](LICENSE)

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="TYPEVERSE home page with the student mission banner and hero" /></td>
    <td width="50%"><img src="docs/screenshots/gameplay.png" alt="Alphabet Assault arcade gameplay running on the HTML5 canvas" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/practice.png" alt="Traditional practice results screen with WPM and accuracy" /></td>
    <td width="50%"><img src="docs/screenshots/stats.png" alt="Statistics dashboard with typing performance cards" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/leaderboards.png" alt="Local leaderboard podium with a NEW BEST entry" /></td>
    <td width="50%"><img src="docs/screenshots/daily.png" alt="Completed daily challenge with streak and reward notice" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/arcade.png" alt="Arcade mode selection page" /></td>
    <td width="50%"><img src="docs/screenshots/gameover.png" alt="Game over overlay with score, level, WPM and daily challenge completion" /></td>
  </tr>
</table>

---

## 1. Overview

TYPEVERSE turns real typing into an arcade experience:

- **Arcade** — three complete, independently tracked games rendered on an HTML5 Canvas at 60 fps with a requestAnimationFrame loop, delta-time simulation and zero React re-renders per frame.
- **Practice** — distraction-free timed typing drills for characters, words, sentences and paragraphs, plus a personalized weak-key drill built from your own mistake data.
- **Analytics** — a statistics dashboard with custom SVG line charts, per-key accuracy and substitution tracking, weakest keys with coaching tips, and most improved keys.
- **Progression** — best scores, levels and WPM per mode, local Top-10 leaderboards, a date-seeded Daily Challenge with streaks and badges, and versioned LocalStorage persistence.

The UI uses a dark, space-themed design system with accessible contrast, keyboard-first controls, reduced-motion support and fully responsive layouts.

---

## 2. Features

- **3 arcade modes** with distinct mechanics, difficulty curves and target data: Alphabet Assault, Word Warrior, Sentence Strike.
- **Canvas engine**: animated starfield, friendly ship with smooth aiming, incoming target panels, lasers, particle explosions, shockwave rings, floating score/combo popups, reticle-style lock lines, defense line, level-up rings, screen shake, low-health vignette, countdown and game-over dimming.
- **Game feel**: combo multipliers, milestone popups (`NICE!`, `GREAT!`, `AMAZING!`, `UNSTOPPABLE!`, `LEGENDARY!`), health with damage and low-health state, level-ups with healing, three power-ups with charges and timers.
- **Pause anywhere**: `Escape` cancels an active typing buffer first and pauses only when no lock exists; pause button in the HUD; Resume / Restart / Quit; optional auto-pause when the window loses focus.
- **Traditional Practice**: 4 text categories, 30 / 60 / 120 second presets and a 10–300 second custom timer, live WPM, CPM, accuracy, correct, incorrect, remaining characters/time, results with previous-best comparison.
- **Per-key analytics**: expected-key attempts, correct/incorrect counts, substitutions, rolling history, weakest-key tips, most improved keys and a generated weak-key drill.
- **Daily Challenge**: deterministic date-seeded challenge (same date → same challenge), persistent progress, once-only rewards, streaks and badges.
- **Local leaderboards**: separate Top-10 per mode, ranked by level → score → accuracy, only completed (Game Over) runs, `NEW BEST!` indicator, clearly labeled local-only.
- **Statistics page**: Overview + separate tabs for each arcade mode and Practice, with charts and metric definitions.
- **Settings**: sound on/off, master volume, effects intensity (low/medium/high), reduced motion, display name, next-key hints, auto-pause on blur, reset statistics, reset everything — both behind confirmation modals.
- **Procedural Web Audio**: all sound effects are synthesized; audio unlocks on first user gesture; mute toggle.
- **Offline-first persistence**: versioned and sanitized LocalStorage with safe fallbacks for corrupt or old data.
- **No external assets**: icons from `lucide-react`, illustrations and charts hand-built with SVG/Canvas/CSS, sound synthesized with Web Audio.

---

## 3. Game Modes

All three modes start at **level 1** every run. Each mode is tracked independently: its own best level, best score, best WPM, best accuracy, statistics and leaderboard.

| Mode | Tagline | Core mechanic | Difficulty |
| --- | --- | --- | --- |
| **Alphabet Assault** | One key. One kill. | Press the exact key shown on descending targets. | Beginner |
| **Word Warrior** | Type it. Erase it. | Type the first letter to auto-lock a word, finish it to fire. `Backspace` fixes, `Escape` cancels the lock. | Intermediate |
| **Sentence Strike** | Precision under pressure. | Lock a sentence by its first character, then type it exactly including capitals, spaces and punctuation. Up to 2 targets on screen. | Advanced |

### Alphabet Assault

- **Level 1–3:** lowercase letters `a–z`.
- **Level 4:** uppercase `A–Z` unlocks. **Level 7:** digits `0–9` unlock. **Level 10:** symbols unlock. New categories ramp in over 2 levels (`0.2 → 0.45` relative weight).
- Each key press hits the lowest (most urgent) matching target; a wrong key counts as a miss, resets combo, flashes the most urgent target and attributes the error to that target's expected key in your analytics.
- Spawn pacing: base speed `64 px/s` at a 720p design height, spawn interval `1.75 s → min 0.52 s`, `6` active target slots at level 1 (+1 slot per 3 levels, cap 10).
- Breach damage: `7` at level 1, +1 per 5 levels (max 13).

### Word Warrior

- **Word data:** 2,269 unique lowercase English words validated by `npm run validate:data` — 545 short (3–4 letters), 994 medium, 730 long, all in the 500+ requirement.
- **Automatic lock-on:** pressing a letter locks the most urgent word starting with that letter (no separate target selection step). Every further correct letter advances the buffer; finishing the word destroys the target.
- `Backspace` removes the last typed character and releases the lock if the buffer becomes empty; `Escape` cancels the active lock without pausing.
- **Length curve:** mostly short words early; weights ramp over levels to `26% short / 44% medium / 30% long`; long words unlock at level 3. Longer words travel slower (speed × `clamp(6 / length, 0.72, 1.05)`).
- Spawn pacing: base speed `44 px/s`, spawn interval `2.5 s → min 0.85 s`, `4` active slots (+1 per 3 levels, cap 7). Breach damage `9` (+1 per 5 levels, max 16).
- Scoring per word: `round((15 + 4 × characters) × comboMultiplier)`.

### Sentence Strike

- **Sentence data:** 112 unique sentences (5–10 words each) validated by `npm run validate:data`; capitals, spaces, commas, periods, question marks and exclamation marks are part of the expected input.
- Up to **2 targets** on screen at once. Until level 3 only shorter sentences (≤7 words) are chosen.
- Longer sentences travel slower: speed × `clamp(55 / length, 0.55, 1.12)`, so long sentences remain fair.
- Lock-on, `Backspace` and `Escape` work exactly like Word Warrior. Sentences wrap across lines inside their target panels while keeping trailing spaces at line ends so typed spaces always matter.
- Spawn pacing: base speed `25 px/s`, spawn interval `7.2 s → min 3.6 s`, max `2` active. Breach damage `14` (+1 per 5 levels, max 22).
- Scoring per sentence: `round((40 + 1.2 × characters) × comboMultiplier)`.

### Shared progression & difficulty

All tunable values live in `src/config/gameConfig.ts` and the formulas in `src/game/engine/difficulty.ts`.

- **Level score requirement:** `levelScoreBase + (level − 1) × levelScoreStep` (Alphabet `150 + 60`, Word `200 + 80`, Sentence `300 + 140`). Excess score carries into the next level.
- **Level-up:** heals `+6 HP` (capped at 100), plays a chime, shows a ring/popup and announces newly unlocked categories in Alphabet mode.
- **Speed:** `baseSpeed × (1 + 0.12 × (level − 1))` with a soft cap (linear to 1.8×, asymptotically approaching 2.8×).
- **Spawn interval:** shrinks geometrically per level and never drops below the mode's minimum.
- **Combo multiplier:** `min(3, 1 + 0.25 × floor(combo / 5))`. Any miss or breach resets combo to 0.
- **Combo popups:** `NICE!` at 3, `GREAT!` at 6, `AMAZING!` at 10, `UNSTOPPABLE!` at 15, `LEGENDARY!` at 25 (rendered on canvas in gold with an expanding ring).
- **Health:** 100 max; low-health state at ≤30 HP (red HUD pulse, vignette pulse). Game Over occurs at 0 HP; the run is then recorded.

### Power-ups

| Power-up | Effect | Duration / Limit | Start charges | Hotkey |
| --- | --- | --- | --- | --- |
| **Slow Motion** | World movement and spawning slowed to 42% speed | 6 seconds | 1 | `Tab` |
| **Deflector Shield** | Absorbs every breach; breaching targets disintegrate harmlessly | 8 seconds | 1 | `Delete` |
| **Space Blast** | Instantly vaporizes up to 5 closest targets; each awards `round(baseTargetScore × 0.5 × comboMultiplier)`; does not break combo | Instant | 1 | `Enter` |

- Maximum **3 charges** per power-up; every **2 levels** grants `+1` charge to a random non-maxed power-up.
- Power-ups can also be activated by clicking/tapping the HUD buttons (they blur themselves so typing continues cleanly).
- Activating Slow Motion or Shield again while active is allowed (uses another charge and refreshes the timer).

---

## 4. Controls & How to Play

### Arcade

| Input | Action |
| --- | --- |
| Letter / number / symbol keys | Type the shown key (Alphabet) or build the locked word/sentence |
| `Space` | Types a space in Sentence Strike (browser scrolling is prevented) |
| `Backspace` | Removes the last typed character of the active lock (Word & Sentence) |
| `Escape` | Cancels the active typing buffer if one exists; otherwise pauses (or resumes while paused) |
| `Tab` / `Delete` / `Enter` | Slow Motion / Deflector Shield / Space Blast |
| `Enter` on Game Over | Play again |
| Pause button (top-left) | Pause at any time during countdown or play |

- Each run begins with a ~3 second `3 – 2 – 1 – GO` countdown animated on the canvas.
- Browser scroll and typical shortcut keys are suppressed while playing; page scroll is locked for the whole arcade session.
- Losing window focus auto-pauses if **Auto-pause when the window loses focus** is enabled in Settings.
- Only runs that end in **Game Over** are recorded. Restarting or quitting from the pause menu discards the run without touching statistics, leaderboards or daily progress.
- The Game Over overlay shows final score, level, WPM, accuracy, targets destroyed, max combo, time, gross WPM, keystroke breakdown, comparison with the personal best before the run, leaderboard placement, daily-challenge notice and `NEW BEST!` labels (Highest Score, Highest Level, Best WPM, Best Accuracy).

### Practice

| Input | Action |
| --- | --- |
| Any printable key | Type the next expected character (starts the clock on the first key) |
| `Backspace` | Moves the caret back one character without erasing raw keystroke counts |
| `Escape` | Ends and saves the session (if at least one keystroke was typed) |

---

## 5. Typing Metrics & Formulas

The single source of truth is `src/utils/typing.ts`; the same functions power arcade HUD, practice results, charts and analytics.

| Metric | Formula | Notes |
| --- | --- | --- |
| **Correct characters** | Keystrokes matching the expected character | In Alphabet mode, a keystroke hitting any matching target is correct |
| **Total keystrokes** | Correct + incorrect keystrokes | `Backspace`, `Escape` and power-up hotkeys are not keystrokes |
| **Net WPM** | `(correctCharacters ÷ 5) ÷ minutesElapsed` | Arcade: from `GO` to Game Over, excluding countdown and pauses. Practice: from first keystroke to finish/timeout |
| **Gross WPM** | `(totalCharacters ÷ 5) ÷ minutesElapsed` | Penalizes every wrong key |
| **CPM** | `correctCharacters ÷ minutesElapsed` | Characters per minute without the ÷5 word factor |
| **Accuracy** | `correctCharacters ÷ totalCharacters × 100` | Defined as `100%` when nothing has been typed |
| **Elapsed time** | Minutes used in the formulas | Arcade time is frozen while paused |

Rounding: WPM, gross WPM, CPM and accuracy are rounded to one decimal place when stored in records and results. Live HUD values are computed from the same counters. Because every surface calls the same helpers, numbers agree across HUD, results, leaderboards, statistics and daily challenges.

---

## 6. Traditional Practice

- **Categories** (generated from the validated word/sentence pools):
  - **Characters** — grouped bursts of mixed-case letters, digits and symbols.
  - **Words** — a steady stream of short (26%), medium (46%) and long (28%) words.
  - **Sentences** — complete sentences with capitals, spaces and punctuation.
  - **Paragraphs** — coherent multi-sentence blocks for rhythm and stamina.
- **Timers:** 30 s, 60 s, 120 s, or a custom duration from 10 to 300 seconds (invalid input clamps safely on blur/start).
- **Start behavior:** the clock begins on the first keystroke. Generated text is sized for roughly 50 WPM and auto-extends if you get close to the end, so you are never cut short before the timer expires. The weak-key drill ends early when its passage is finished.
- **Live telemetry:** time left, WPM, CPM, accuracy, correct keys, incorrect keys and remaining characters, plus a time progress bar and a blinking caret that auto-scrolls to keep the active line visible.
- **Input model:** every printable key is compared with the expected character at the caret. Wrong keys advance and are marked red (with a red background on spaces). `Backspace` moves the caret back and clears that character's mark; raw keystroke counters keep every attempt so accuracy and per-key data stay truthful.
- **Results screen:** Net WPM headline, `NEW BEST!` badge, comparison against the previous best WPM for the same category + timer (`practiceBests`, e.g. `words:60`), delta, accuracy bar, Gross WPM, CPM, correct/incorrect keys, time used, words completed, daily-challenge completion notice, keys to watch next with tips, and actions to retry, start a weak-key drill, change setup or open Stats.
- **Words counted for daily challenges:** each correctly typed space increments completed words.

---

## 7. Analytics & Weak-Key Coaching

The **Stats** page has five tabs: **Overview**, **Alphabet**, **Word**, **Sentence** and **Practice**.

- **Overview:** eight summary cards (average/best WPM, average accuracy, total sessions, time trained, targets destroyed, highest level, games played), custom SVG **WPM trend** and **Accuracy trend** charts over the latest 20 sessions, mode performance cards with an "Inspect mode" shortcut, key insights and a plain-language metric reference.
- **Per-mode tabs:** best score, best level, best WPM, best accuracy, runs recorded, average WPM, average accuracy, time in mode; WPM and accuracy line charts over the last 30 runs; recent runs table; empty states with a Play button for new players.
- **Practice tab:** sessions, time practiced, average/best WPM, average accuracy, keystrokes, daily badges; practice WPM and accuracy charts; per-category breakdown table; recent practice sessions; full key insights.

### Per-key analytics

Every arcade keystroke with an expected key and every practice keystroke calls `recordKeyAttempt(deltas, expectedKey, correct, actualKey)` and is merged into `data.keyStats` by `mergeKeyDeltas`:

- `attempts`, `correct`, `incorrect`, `expected` (number of times the key was the expected key),
- `substitutions`: map of *wrong keys actually pressed* → count when this key was expected,
- `history`: rolling sequence of recent results (last 40, evenly distributed across a session's attempts).

In Alphabet mode a wrong key is attributed to the most urgent target's expected character; in Word/Sentence modes to the next expected character of the locked target.

### Weakest keys

- A key qualifies only with **at least 4 attempts and at least 1 mistake** — nothing is reported or guessed without data.
- Ranked by accuracy ascending (tie-break: attempts, label). Up to **5** keys with accuracy bar, correct/attempt count, finger, most common substitution and a personalized tip (e.g., which key you press instead of the expected key, which finger to use, Shift-hand advice for capitals).

### Most improved keys

- Compares a key's latest 10 results in its rolling history against the previous window. Requires at least 10 attempts and enough history; improvements of at least 2 percentage points are listed, sorted by largest gain, with previous → recent accuracy.

### Personalized weak-key drill

- Generated from your top weak keys: key-pair clusters (`tt`, `t–partner`, `partner–t`) plus real words from the built-in dictionary that contain your weak letters, shuffled into a 160+ character passage.
- Available from the Stats page ("Practice weak keys" → opens the Practice page with the drill selected), from Practice setup (unlocks when data exists) and from Practice results after each session.
- The reader-facing section explains exactly why each tip appears; if there is not enough data, the UI says so instead of fabricating advice.

### Custom charts

`src/components/charts/LineChart.tsx` is a dependency-free SVG line chart with nice axis ticks, gradient area fill, hover crosshair/tooltip points, keyboard-accessible summaries and empty states. It is used for WPM and accuracy trends.

---

## 8. Daily Challenges

- **Deterministic generation:** `generateDailyChallenge(dateStr)` seeds a 32-bit FNV-1a hash of `typeverse:<YYYY-MM-DD>` and a `mulberry32` PRNG. The same local date always yields the same challenge (type, target, mode, title, reward); no network or randomness at runtime.
- **Challenge types:** `wpm`, `accuracy`, `words`, `level`, `score`, `sentences` — each with a target and a concrete objective. Examples: reach 24–42 WPM in a practice session ≥30 s; 88–96% accuracy in a qualifying arcade run with enough targets; type 50–100 words across the day; reach level 2–4 in a chosen mode; score a target in one run; destroy 4–8 sentences in Sentence Strike.
- **Progress rules** (evaluated whenever a completed game or practice session is recorded):
  - `wpm` — best practice session of ≥30 s sets progress; completes at target.
  - `accuracy` — best qualifying run of the chosen mode (with `minTargets` destroyed) sets progress.
  - `words` — accumulates correctly typed words in Practice plus targets destroyed in Word Warrior.
  - `sentences` — accumulates sentence targets destroyed in Sentence Strike.
  - `level` / `score` — best single qualifying run of the chosen mode sets progress.
- **No duplicate rewards:** once a challenge is completed, `applySessionToDaily` returns the state unchanged for the rest of the day. The daily badge id (`YYYY-MM-DD:type`) is added once, the streak advances once and the completion notice only appears on the run that finished it.
- **Streaks:** completing today when yesterday was completed increments the streak; otherwise it resets to 1. Best streak is stored. Missing a day breaks the chain on the next completion.
- **Persistence & reset:** progress, completion timestamp, completed challenge id, streak and badges are persisted. The state reconciles against the deterministic challenge whenever the local date changes (checked every minute, on window focus and on tab visibility changes plus on reload). Unrelated sessions never reset today's progress. Badge history is capped at 120.

---

## 9. Leaderboards & Records

- **Local-only:** leaderboards are stored in `localStorage` on this device/browser. They are not global, online or shared; the UI states this clearly on the Leaderboards page and Game Over overlay.
- **Separate Top-10 per mode:** Alphabet Assault, Word Warrior and Sentence Strike each keep up to 10 entries (`leaderboards.alphabet`, `leaderboards.word`, `leaderboards.sentence`).
- **Eligibility:** only runs that end in **Game Over** (`result.completed === true`) enter the board. Quitting/restarting from the pause menu never records a run.
- **Ranking:** `insertLeaderboardEntry` sorts by **level descending → score descending → accuracy descending → earlier date wins a complete tie**, keeps the top 10 and returns the inserted entry's 1-based rank (or `null` if it missed the cut).
- **Entry fields:** player display name at the time of the run, mode, level, score, accuracy and ISO date.
- **Leaderboards page:** mode tabs, explanatory local-only notice and ranking rules, top-3 podium cards with gold/silver/bronze styling, ranks 4–10 table, empty states with a Play button, and a **`NEW BEST!`** badge on the #1 entry when it is the newest run on the board. Newest runs outside #1 carry a small "Latest run" tag.
- **Game Over overlay:** shows "Entered the local leaderboard at #N" or "Outside the local Top 10", plus `NEW BEST!` and per-category best labels when you set new personal records.

---

## 10. Settings, Audio & Accessibility

### Settings page

| Section | Options |
| --- | --- |
| **Profile** | Display name (1–18 characters, trimmed, falls back to the previous name if empty), local profile snapshot (arcade runs, practice sessions, daily badges) |
| **Audio** | Sound effects toggle, master volume slider (0–100% in 5% steps), "Test sound" button |
| **Visuals & motion** | Effects intensity `Low / Medium / High`; Reduced motion toggle; Show next-key hints toggle |
| **Gameplay** | Auto-pause when the window loses focus toggle; in-game controls reference |
| **Data & privacy** | Storage key, counts of stored data, **Reset statistics** (clears history, stats, leaderboards, key analytics, daily progress, badges, streaks; keeps settings) and **Reset everything** (also restores default settings and display name) |

Both reset actions open a confirmation modal (`Modal` with `tone="danger"`, Escape/backdrop close, Cancel and explicit confirm button) and report the result in a status banner.

### Audio

- `src/services/audio/AudioEngine.ts` is a singleton Web Audio synthesizer with no audio assets. It generates tones/noise for: `key`, `keyError`, `laser`, `explosion`, `wordComplete`, `combo`, `damage`, `powerup`, `slowCast`, `shieldCast`, `blastCast`, `shieldHit`, `levelUp`, `gameOver`, `button`, `cancel`, `countdown`, `countdownGo`.
- The audio context unlocks on the first `pointerdown` or `keydown` gesture (browser autoplay policy). `audio.play(name)` never throws if audio is unavailable, muted or not yet unlocked.
- Sound disable/enable and master volume update the engine immediately from `AppProvider`.

### Accessibility & comfort

- `prefers-reduced-motion`-friendly app-level `MotionConfig` follows the **Reduced motion** setting and removes non-essential Framer Motion animations.
- In the canvas engine, reduced motion suppresses drifting stars, screen shake, most particles and elongated effects; **Effects intensity** scales particle counts, shake and glow in arcade mode.
- Settings changes apply live to a running arcade session through `engine.setSettings`.
- Semantic landmarks, labelled buttons/switches/tabs, `aria-label`s on canvas and HUD controls, visible focus-friendly buttons, and keyboard-only operation for every game.
- Responsive layout from small mobile widths to wide desktops; canvas resizes via `ResizeObserver` with device-pixel-ratio scaling.

### Canvas engine quality notes

- Single `GameEngine` class per arcade page; `requestAnimationFrame` loop with delta time clamped to 50 ms; simulation is time-based so frame rate changes do not alter speed.
- React state is updated only through a throttled HUD snapshot (~10 Hz or on change), never per frame; the HUD stays a pure React layer above the canvas.
- Full cleanup on unmount: RAF cancelled, listeners and observers removed, ResizeObserver disconnected, engine state destroyed.
- Window keydown handling prevents default scrolling/activation for typing keys, Space, Backspace, Tab, Enter and navigation keys during play; page scroll is locked for the arcade session.

---

## 11. Tech Stack

| Layer | Choice |
| --- | --- |
| UI framework | React 19 (`react`, `react-dom`) with TypeScript ~7.0 (strict-ish config with `noUnusedLocals`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) |
| Build tool | Vite 8 + `@vitejs/plugin-react` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` and `@import "tailwindcss"`, design tokens in `@theme`, component classes in `src/index.css` |
| Animation / overlays | Framer Motion 15 |
| Routing | React Router 7 (`BrowserRouter`) |
| Icons | `lucide-react` |
| Gameplay rendering | HTML5 Canvas 2D with procedural rendering |
| Audio | Web Audio API (procedural synthesis) |
| Charts | Custom dependency-free SVG `LineChart` |
| Persistence | `window.localStorage` with versioned sanitization |
| Linting | oxlint |

No external image, font or audio assets are loaded. Fonts use system/UI and monospace stacks.

---

## 12. Getting Started & Scripts

### Requirements

- Node.js 20+ (developed and verified on Node 26 and npm 11) and npm.

### Run locally

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). The dev server binds to localhost by default; pass `-- --host 127.0.0.1 --port 5173` to be explicit.

### Available scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `vite` | Start the Vite development server with HMR |
| `npm run build` | `tsc -b && vite build` | Type-check the project and produce the production bundle in `dist/` |
| `npm run preview` | `vite preview` | Serve the production build locally |
| `npm run lint` | `oxlint` | Static lint pass |
| `npm run validate:data` | `node scripts/validate-data.mjs` | Validate the built-in word/sentence datasets |

### Production build

```bash
npm run build
npm run preview
```

The build emits `dist/index.html` plus hashed CSS/JS assets. Because routing uses `BrowserRouter`, when hosting the build app on a static server configure a fallback rewrite of unknown paths to `/index.html`. Vite's dev/preview servers already do this. The JS bundle is currently just over Vite's 500 kB advisory chunk-size limit (React, Router, Framer Motion, Lucide and the game engine); this is a size advisory, not an error.

### Deploying your own copy to GitHub Pages (free)

This repository ships with `.github/workflows/deploy.yml`, so publishing is automatic:

1. Create a **public** GitHub repository (for example `TypeVerse`) and push this project to the `main` branch.
2. In the repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Every push to `main` now runs the workflow: it installs dependencies with `npm ci`, validates the word/sentence data, builds with `VITE_BASE_PATH=/<repo-name>/`, copies `dist/index.html` to `dist/404.html` so refreshing deep links such as `/stats` keeps working on GitHub Pages, and deploys the result.
4. The live site is served at `https://<username>.github.io/<repo-name>/` (check the **Actions** tab or **Settings → Pages** for the exact URL and deployment status).

Notes:
- The sub-path is derived from the repository name automatically — renaming the repo needs no code changes.
- If the deploy job fails on the very first run, confirm step 2 (Pages source = GitHub Actions) and re-run the workflow from the **Actions** tab.
- GitHub Pages is free for public repositories.
- Other static hosts (Vercel, Netlify, Cloudflare Pages) work too: use `npm run build` and add an SPA rewrite of every route to `/index.html`.

---

## 13. Data Storage & Privacy

- **Key:** `typeverse:data` in `localStorage`. **Version:** `1` (`DATA_VERSION`).
- **No network calls, analytics or accounts.** Data never leaves the browser. Clearing site data or using the in-app resets removes it.
- **Shape (`PersistedData`):** settings; per-mode stats; per-mode Top-10 leaderboards; game history (last 100); practice history (last 100); practice totals; key stats per key (rolling history capped at 40); today's daily state; daily streak; best daily streak; last daily-completed date; earned badge ids (latest 120); practice bests keyed by `category:durationSec`.
- **Safe loading:** `loadData()` parses inside `try/catch`, runs every field through sanitizers (type checks, finite-number clamping, enum validation, list truncation, leaderboard re-sorting), drops invalid entries and merges missing fields from defaults. Corrupt or partially missing JSON falls back gracefully without crashing; unknown/old versions are normalized to the current shape. Storage write failures (e.g., private mode/quota) are caught and the app keeps working in memory.
- **When data is written:** every state-changing action goes through `AppProvider.commit`, which updates React state and persists synchronously. A finished arcade run is recorded exactly once from the engine's `onGameOver` callback; a practice session is recorded once on finish.
- **Reset semantics:**
  - *Reset statistics* keeps settings, clears mode stats, leaderboards, histories, practice totals/bests, key stats, daily state, streak and badges.
  - *Reset everything* replaces the data with `createDefaultData()` (default settings and empty statistics).
- **Limitations:** data is per-browser-profile and per-origin; there is no export/import or cloud sync. Multiple tabs are not synchronized live — the last writer wins, and a reload picks up persisted state.

---

## 14. Project Structure

```text
typeverse/
├─ .github/workflows/deploy.yml # CI: validate, build and deploy to GitHub Pages
├─ docs/screenshots/            # README showcase screenshots
├─ LICENSE                      # MIT license
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig*.json
├─ public/
│  └─ favicon.svg
├─ scripts/
│  └─ validate-data.mjs          # dataset integrity checks
└─ src/
   ├─ main.tsx                   # React entry
   ├─ App.tsx                    # Router, AppProvider, routes, MotionConfig
   ├─ index.css                  # Tailwind v4 theme + component utility classes
   ├─ types/index.ts             # shared domain + persistence types
   ├─ config/
   │  ├─ gameConfig.ts           # every tunable arcade balance value
   │  └─ modes.ts                # mode, power-up and practice metadata
   ├─ data/
   │  ├─ words/                  # parsed short/medium/long word pools (2,269 unique)
   │  └─ sentences/              # 112 unique sentences
   ├─ game/engine/
   │  ├─ GameEngine.ts           # canvas game loop, input, scoring, spawning, breaks
   │  ├─ types.ts                # engine + HUD types
   │  ├─ difficulty.ts           # pure difficulty/scoring/combo formulas
   │  ├─ pools.ts                # alphabet/word/sentence selection logic
   │  ├─ layout.ts               # target measurement and wrapping
   │  ├─ effects.ts              # particles, rings, lasers, popups
   │  └─ rendering/              # renderer, scene, targets, stars, view
   ├─ services/
   │  ├─ analytics/              # keyStats.ts (keys, weakest, improved, drill), selectors.ts
   │  ├─ audio/AudioEngine.ts    # procedural Web Audio SFX
   │  ├─ daily/challenge.ts      # deterministic daily challenge + progress logic
   │  ├─ practice/generator.ts   # practice text generation
   │  └─ storage/                # storage.ts (IO/sanitize), progress.ts (records/resets)
   ├─ hooks/useApp.tsx           # AppProvider context and actions
   ├─ utils/                     # typing.ts (metrics), format.ts, ranking.ts
   ├─ components/
   │  ├─ ui/                     # Button-like classes, Modal, Toggle, Segmented, StatCard, …
   │  ├─ charts/LineChart.tsx    # custom SVG line chart
   │  ├─ layout/                 # Sidebar, AppLayout
   │  ├─ game/                   # GameHud, PowerUpBar, PauseOverlay, GameOverOverlay
   │  ├─ practice/               # PracticeResults
   │  └─ stats/                  # KeyInsights
   └─ pages/                     # Home, Arcade, ArcadeGame, Practice, Stats, Daily, Leaderboards, Settings, NotFound
```

---

## 15. Testing, Validation & Limitations

### Automated checks

| Check | Command | Result |
| --- | --- | --- |
| Dataset validation | `npm run validate:data` | Passed: 2,269 unique words (545 short + 994 medium + 730 long, requirement ≥500) and 112 unique sentences (requirement ≥100), all length/format rules satisfied, no duplicates |
| Type-check + production build | `npm run build` | Passed (`tsc -b` + `vite build`); only Vite's advisory "chunk larger than 500 kB" notice remains |
| Lint | `npm run lint` | No errors; advisory React-hook/ref and fast-refresh warnings only (see below) |
| GitHub Pages sub-path build | `VITE_BASE_PATH=/typeverse/ npm run build` + copy `dist/index.html` → `dist/404.html` | Passed: HTML references `/typeverse/assets/...` and the fallback file is emitted. `.github/workflows/deploy.yml` runs these same steps in CI (the first cloud run happens when the repository is pushed) |
| Production preview | `npm run preview` → browser on `127.0.0.1:4173` | Passed: all routes deep-load on a fresh origin with zero console errors; the dev-only engine hook is absent from the production bundle |

There is no unit/E2E test framework in this project; correctness was verified through the data validator, strict TypeScript build and manual browser testing.

### Manual browser verification performed

- **Homepage mission banner:** the top of the home page renders **“MADE BY A STUDENT TO HELP STUDENTS TYPE FAST”** with **“Developed by : KRISHNA PANDIT”** directly underneath, above the hero.
- **Navigation & rendering:** all routes (`/`, `/arcade`, `/play/:mode`, `/practice`, `/stats`, `/daily`, `/leaderboards`, `/settings`, unknown paths) load without console errors.
- **Alphabet Assault:** countdown transitions to play; typing matching keys destroys targets, awards score/combo; level-up at 150 points; Slow Motion / Shield / Blast activation via hotkeys with charge and timer updates; `Escape` pauses when idle and resumes; lethal breach triggers Game Over, records mode stats, inserts leaderboard entry and updates daily progress. A level-2 run completed the "Rising Star" daily, granting the badge and a 1-day streak; a subsequent run did not grant a duplicate reward.
- **Word Warrior:** pressing the first letter locks the target, partial typing advances, `Backspace` decrements the buffer, finishing destroys the word, increments `wordsCompleted` and awards combo-scaled score.
- **Sentence Strike:** typed a full 41-character sentence including capitals, spaces and punctuation; verified `sentencesCompleted`, `Backspace`, lock cancel via `Escape`, Game Over overlay, `NEW BEST!` labels, leaderboard placement and saved history.
- **Practice:** started a 60s Words session, typed 60 simulated keystrokes including 3 deliberate mistakes, verified live time/WPM/CPM/accuracy/correct/incorrect/remaining, `Backspace`, ended with `Escape`, verified results screen with `NEW BEST!` and previous-best comparison, persisted practice record, totals, per-key stats and substitutions. Reviewed setup, active and results views visually.
- **Stats:** Overview, mode and Practice tabs render cards, charts and tables with real recorded data; per-key breakdown, weakest keys, most improved empty state and drill availability behave per thresholds.
- **Daily:** today's deterministic "Rising Star" challenge rendered with 1/2 progress before completion; completion and reward-once behavior verified as above.
- **Leaderboards:** local-only notice, mode tabs, podium and table rendering verified with recorded runs; `NEW BEST!` marker tied to the newest #1 run.
- **Settings:** display name change persisted; sound toggle persisted; volume slider persisted; stats-reset modal opened and was cancelled; reset actions guarded by confirmation modals with counts.

### Known limitations

- **Local-only data:** no sync, accounts, export/import or multi-tab live sync. Clearing site data deletes progress.
- **No online leaderboards:** boards are personal and device-local by design.
- **Single-browser verification:** manual testing used the Chromium-based in-app browser; Firefox/Safari and real mobile touch keyboards were not exercised. Canvas text metrics can differ slightly across fonts/platforms.
- **Advisory warnings:** `oxlint` reports React-refresh and "refs during render"/"set state in effect" advisory warnings in a few files (e.g., engine ref held in `ArcadeGamePage`, `PracticePage` refs, `SettingsPage` name sync). They do not fail lint or the build. Vite reports the >500 kB chunk advisory because the app ships as one bundle rather than lazy-loaded routes.
- **Audio** is procedural and tuned for pleasant feedback; it was verified through state and code paths, not with automated audio-output assertions.
- **Daily challenge rewards** are cosmetic/structural (badge, streak, notice) rather than spendable currency. The daily generator selects from six fixed challenge templates rather than arbitrary missions.

### Future ideas

- Route-level code splitting and service-worker/PWA offline caching.
- Shareable results cards and export/import of the local profile.
- More arcade modes (e.g., code snippets, number pads, custom word lists) and an endless/zen toggle.
- Optional timing-per-key heatmaps and hand/finger visualizations on the keyboard.
- Web Audio sound-pack variations and a spoken countdown option.
- Automated Playwright engine tests with deterministic seeded randomness.

---

---

## License

[MIT](LICENSE) © 2026 [Krishna Pandit](https://github.com/CodesbyKrishnaPandit). You are free to use, copy, modify and share this project — see [LICENSE](LICENSE) for the full text.

Built with care for students who want to type faster and play fair. **Master the Keyboard. Conquer the Universe.**
