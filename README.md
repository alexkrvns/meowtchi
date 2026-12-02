<div align="center">

# 🐾 Meowtchi

**A cozy life sim about one very particular cat, built from scratch with TypeScript, SVG and the modern web platform.**

[**▶ Play it live**](https://alexkrvns.github.io/meowtchi/) · [Architecture](#architecture) · [Deployment strategy](#deployment-strategy) · [Engineering decisions](#key-engineering-decisions)

![CI](https://github.com/alexkrvns/meowtchi/actions/workflows/deploy.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Tests](https://img.shields.io/badge/tests-99%20passing-22c55e)
![Bundle](https://img.shields.io/badge/JS-65%20KB%20gzip-orange)
![Runtime JS deps](https://img.shields.io/badge/runtime%20JS%20deps-0-blueviolet)

![Meowtchi on desktop](docs/hero.png)

</div>

## At a glance

| | |
| --- | --- |
| **What** | A Sims-inspired virtual pet: needs, moods, personality, aspirations, autonomy, mini-games, collections and online visits to friends' rooms. |
| **Stack** | TypeScript (strict), Vite, Vitest. No UI framework and no runtime JavaScript dependencies (only self-hosted fonts). Cloudflare Workers + D1 for the backend. |
| **Hosting** | Static frontend on GitHub Pages, API on Cloudflare's edge. Both on free tiers, deployed through CI. |
| **Scale of work** | ~9,000 lines of application code, 99 unit tests, 2 deployable packages. |
| **Highlights** | Pure, deterministic simulation core. Procedurally drawn SVG art with zero image assets. Responsive scene built on container queries. Offline-first PWA with online features as progressive enhancement. |

### What this project demonstrates

- **Product thinking:** a complete game loop with short sessions (care, petting), mid-term goals (wishes, daily goals) and long-term goals (aspirations, collections, friendships). Every action has a visible consequence.
- **Architecture:** a framework-free app with clear layers (domain → store → views), unidirectional data flow and a single composition root.
- **Testable domain logic:** all game rules are pure functions with injected time and randomness, unit-tested without a DOM.
- **Frontend craft:** a hand-built design system, procedural SVG illustration, CSS container queries, `color-mix(in oklch)`, CSS trigonometry, View Transitions, `<dialog>`, Canvas and WebAudio.
- **Backend and infrastructure:** an edge API with hashed credentials, input validation, rate limiting and versioned database migrations, sized to stay within free tiers.
- **Performance and debugging:** measured and fixed lost clicks and frame drops (see [decisions](#key-engineering-decisions)).

## Screenshots

<p>
  <img src="docs/mobile.png" width="24%" alt="Mobile home">
  <img src="docs/mobile-status.png" width="24%" alt="Mobile status sheet: needs, moodlets, wishes">
  <img src="docs/visit.png" width="24%" alt="Visiting a friend's room online">
  <img src="docs/mobile-night.png" width="24%" alt="Night mode with dark theme">
</p>

<p>
  <img src="docs/create-a-cat.png" width="49%" alt="Create-a-cat screen">
  <img src="docs/interactions.png" width="49%" alt="Radial interaction menu">
</p>
<p>
  <img src="docs/aspirations.png" width="49%" alt="Aspiration milestones">
  <img src="docs/adventure.png" width="49%" alt="Returning from an adventure with loot">
</p>
<p>
  <img src="docs/neighbors.png" width="49%" alt="A neighbor cat visiting">
  <img src="docs/collections.png" width="49%" alt="Treasure collections with rarities">
</p>

## Features

**Simulation**
- Six needs (hunger, fun, energy, hygiene, social, bladder) that decay in real time, including while the tab is closed, with offline catch-up capped at 12 hours.
- Moodlets ("Favorite meal +20", "Wet fur −15") combine with needs into a mood from *Miserable* to *Ecstatic*. Mood gates actions and scales rewards.
- Eight personality traits that change the simulation, not just the flavor text.
- Autonomy: the cat begs at the bowl when hungry, sulks when annoyed, naps when exhausted and uses the litter box on its own.

**Progression**
- Aspirations with four milestones and a unique trait at the end; a happiness-point economy with a reward store.
- Wishes, daily goals, skills, tricks, life stages, bond tiers, 24 achievements.
- Timed adventures whose outcome depends on skills, traits and care.
- Collections: 24 treasures in four sets with rarities, plus a photo album of all 11 moods.

**Social**
- Six AI neighbor cats with personalities; trait compatibility drives friendship.
- Online: a friend code and invite link per player. Visit a friend's room, pet their cat, leave a gift or a guestbook note. The host gets the visits the next time they open the game.

**Polish**
- Living room: the window shows the real sky for your local time, seasonal weather, a clock with the real time, light and dark themes.
- Every room object is clickable; three mini-games (DOM, Canvas, 3D CSS); synthesized sound; haptics; installable PWA.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["UI views<br/>ui/home · ui/screens · ui/scene"] -- "action(state, now, rng)" --> GAME["Pure simulation<br/>src/game"]
    GAME -- "{ state, events }" --> STORE["Store<br/>src/core/store.ts"]
    STORE -- "change (action / tick)" --> UI
    STORE -- "domain events" --> FX["Effects<br/>sound · toasts · animation"]
    STORE -- "persist" --> LS[("localStorage")]
    ONLINE["Online client<br/>src/core/online.ts"] -- "snapshot · inbox" --> STORE
  end
  ONLINE <-- "HTTPS + Bearer token" --> API["Cloudflare Worker"]
  API <--> D1[("D1 · SQLite")]
```

- **Domain (`src/game`)** contains no DOM. Every action is `(state, …, now, rng?) → { state, events }`. Denied actions return a typed reason instead of throwing.
- **Store (`src/core/store.ts`)** applies results, persists them, and broadcasts three channels: changes (with source `action` or `tick`), domain events and denials.
- **Views** subscribe to the store and patch only what changed. Feature modules (radial menu, laser pointer, room objects, event effects) depend only on a small `AppCtx` interface, never on each other.
- **`src/app.ts`** is the only place that wires modules together.

```
src/
├── app.ts            composition root: store, screens, tick loop, online sync
├── core/             store, storage + migrations, i18n, audio, online API client
├── game/             pure simulation: types, rules, tick, actions/*, goals, save, content/*
├── ui/
│   ├── lib/          DOM helpers, icons, effects, feedback
│   ├── scene/        procedural cat SVG, room, sky, autonomous actor, visitors
│   ├── screens/      title, create-a-cat, visit a friend
│   ├── home/         view, sheets, radial menu, laser, room objects, event effects
│   └── minigames/
└── styles/           tokens, base, layout, room, cat, overlays, sheets, minigames, screens, motion
server/
├── src/              Worker: routing, auth, validation (pure, unit-tested)
├── schema.sql
└── migrations/
```

## Deployment strategy

```mermaid
flowchart LR
  DEV["git push main"] --> CI["GitHub Actions<br/>npm ci → typecheck → test → build"]
  CI --> PAGES["GitHub Pages<br/>static frontend + PWA"]
  WR["wrangler deploy<br/>+ D1 migrations"] --> WORKER["Cloudflare Worker<br/>meowtchi-api"]
  WORKER --> DB[("D1 database")]
  PAGES -. "fetch, CORS allowlist" .-> WORKER
```

**Principles**
1. **Offline first, online as an enhancement.** The full game runs without a network; the API only powers visits. If the API is down, the game keeps working.
2. **Zero-cost hosting that doesn't sleep.** The static site on GitHub Pages is served from a CDN. Cloudflare Workers have no cold starts and run close to the user. Neither free tier puts servers to sleep or needs a card on file.
3. **Every push to `main` is a release.** CI runs type checks, the full test suite and a production build before publishing. A red build never reaches users.

**Environments**

| | Frontend | API |
| --- | --- | --- |
| Local | `npm run dev` (Vite) | `cd server && npm run dev`: real Worker runtime with a local D1 (`.env.development` points the app at it) |
| Production | GitHub Pages, built by Actions | `npm run deploy` in `server/`, schema changes as numbered SQL migrations |

**Capacity planning on the free tier**

| Resource | Free limit | Per online player | Headroom |
| --- | --- | --- | --- |
| Worker requests | 100k / day | ≤ ~100 / hour (snapshot ≤ 1/min only when changed, inbox every 90 s) | ~1,000 player-hours / day |
| D1 writes | 100k rows / day | ≤ 60 / hour, plus a server-side throttle at 1 per 30 s | ~1,600 player-hours / day |
| D1 storage | 500 MB | a few KB | hundreds of thousands of players |

Clients pause all syncing while the tab is hidden, so idle tabs cost nothing.

**Security**
- Anonymous accounts: a random friend code plus a secret token. Only a SHA-256 hash of the token is stored.
- Snapshot validation against allowlists; text is sanitized and length-limited; request bodies are capped.
- Rate limits: 5 sign-ups an hour and 20 a day per network (IPs stored only as salted hashes, the salt kept as a Worker secret), a per-pair visit cooldown, a daily visit cap.
- CORS restricted to the game's origins. No personal data is collected.

## Key engineering decisions

**No UI framework.** The goal was to keep the bundle small and show fundamentals. The cost is manual DOM updates. These are handled by a tiny keyed `patch(el, key, build)` helper and in-place updates through CSS custom properties, so the per-second simulation tick re-renders only what actually changed.

**Deterministic simulation.** Injecting `now` and `rng` makes offline catch-up, wish generation, adventure outcomes and belly-rub odds reproducible in tests. Traits, furniture and reward traits are data: multiplier patches merged by one function, which made adding new systems cheap.

**Procedural SVG instead of image assets.** The cat is generated from parameters: 8 coats, 4 eye colors, 12 wearables and 14 expressions, plus room furniture, all as code. Pupils follow the cursor through CSS variables, so the SVG never re-renders for that.

**A scene that fits any screen.** The room is a CSS size container. Everything is sized in `cqh` units and rearranged by `@container (aspect-ratio < 0.9)` for phones, so one scene works from a 4K monitor down to a 360 px phone.

**Two performance bugs found and fixed.**
1. *Lost clicks:* the sidebar and open sheets were rebuilt every tick, so a button could be replaced between `pointerdown` and `click`. Fixed with keyed patching and by refreshing sheets only on user actions, not on ticks.
2. *Frame drops:* an animated background under `backdrop-filter` forced the blur to be recomputed every frame. Making the background static and lowering blur radii restored a steady 60 fps (measured with an rAF counter while the shop sheet is open).

**Edge backend sized for free.** Throttling the client and the server, pausing sync in background tabs and limiting sign-ups keep the API within free-tier limits with a large margin. The numbers are in the capacity table above.

## Quality

- **99 unit tests (Vitest)** cover the simulation (needs, moodlets, wishes, aspirations, adventures, neighbors, economy, save migrations from v1 to v5), the store, sky math, i18n, friend-code handling and server-side validation.
- **Strict TypeScript** in both packages. Every user-facing string is typed, so a missing translation key is a compile error.
- **Browser checks during development:** scripted Playwright runs exercised the main flows (create a cat, interact, play, adventure, two-player online visit) and captured the screenshots in this README.
- **Accessibility:** keyboard play, ARIA meters and live regions, focus styles, `prefers-reduced-motion`.

## Run locally

```bash
npm install
npm run dev                # game on http://localhost:5173
npm test                   # all unit tests
npm run typecheck
npm run build

cd server
npm install
npx wrangler d1 execute meowtchi --local --file schema.sql
npm run dev                # API on http://localhost:8787
```

**Keyboard:** `Enter` start · `F` feed · `P` play · `C` care · `S` shop · `I` interact · `Esc` close.

## Roadmap

- Deploy the Worker from CI with a scoped API token, alongside the frontend.
- Run the Playwright flows in CI as end-to-end tests.
- A custom domain for the API: some corporate web filters block `*.workers.dev`.
- Optional sign-in (GitHub or Google) to prevent multiple accounts per person; Cloudflare Turnstile on sign-up.

---

<div align="center">

Built by [**@alexkrvns**](https://github.com/alexkrvns) · MIT License

</div>
