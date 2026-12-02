# 🐾 Meowtchi

**A life sim about one very particular cat.** Create a cat with its own personality, keep up with its needs, grant its wishes, teach it tricks, fill its treasure collection and make its room a home. It lives in your browser and keeps living while you're away.

**▶ Play: [alexkrvns.github.io/meowtchi](https://alexkrvns.github.io/meowtchi/)**

![The room on desktop](docs/home.png)

<p>
  <img src="docs/mobile.png" width="32%" alt="Mobile home screen">
  <img src="docs/mobile-status.png" width="32%" alt="Mobile status sheet">
  <img src="docs/mobile-night.png" width="32%" alt="Mobile at night, dark mode">
</p>

## Features

| | |
| --- | --- |
| **Create a cat** | 8 procedurally drawn coats, eye colors (odd eyes included), pronouns and up to two of eight traits. The traits change the simulation, not just the flavor text. |
| **Six needs** | Hunger, fun, energy, hygiene, social and bladder decay in real time, including while the tab is closed (catch-up is capped at 12 hours). The cat uses the litter box on its own; a full one leads to an accident. |
| **Moodlets and mood** | Timed and situational moodlets (*Favorite meal +20*, *Wet fur −15*, *If I fits, I sits +15*) combine with needs into a mood from *Miserable* to *Ecstatic*. A happy cat learns faster. |
| **Wishes** | Up to three at a time, shaped by traits and needs. Granting one pays coins, happiness and a mood boost. |
| **Aspirations** | Pick a lifelong dream: Master Hunter, Social Butterfly, Fashion Icon, Explorer or Living Large. Each has four milestones and ends with a unique trait. |
| **Happiness and rewards** | Wishes, milestones, daily goals and time spent joyful earn happiness points. Spend them on permanent reward traits (Steel Bladder, Quick Learner, Lucky Paws…) or potions. |
| **Adventures** | Send the cat to the garden, rooftops, park or forest for 10–120 real minutes. It comes back with a story, coins, treasures and skill XP. The outcome depends on skills, traits and how well it was cared for. |
| **Neighbors** | Six neighbor cats with their own personalities drop by. Play, groom, share a treat or hiss; trait compatibility decides how it goes. Friends can be invited back. |
| **Daily goals** | Three fresh goals every day, plus a bonus for finishing all three. |
| **Visit friends** | Every player gets a friend code and an invite link. Visit a friend's room, pet their cat, leave a gift or a note in their guestbook. When they come back, gifts are credited and their cat is cheered up by the guests. |
| **Interactions** | A radial menu with chat, boop, yarn ball, brush, treat, belly rub (a gamble), a laser pointer the cat chases, a camera and tricks. Or stroke the cat to pet it, but not too much. |
| **Free will** | It acts on how it feels: begs at the bowl when hungry, comes over and meows when lonely, grooms when dirty, curls up when tired, sulks in a corner when annoyed and chases its tail when bored. It also walks to the window, sunbeam, cat tree, fishbowl, rug or a delivery box, knocks books off the shelf and gets the zoomies at night. Each arrival feeds a moodlet back into the simulation. |
| **Clickable room** | Every object has a label and does something. The clock shows the real time; the lamp, fairy lights and disco ball switch on and off. |
| **Collections** | 24 treasures in 4 sets, with common, rare and legendary finds. Completing a set unlocks decor you can't buy. A mood album asks you to photograph all 11 moods. |
| **Progression** | Kitten → junior → adult, levels, four skills, five tricks, a bond from *Stranger* to *Soulmate*, three mini-games, a shop with 12 wearables, 5 wallpapers and furniture that affects the simulation, 24 achievements, a daily streak and a diary written by the cat. |
| **Living window** | The real sky for your local time, a sun and moon on an arc, seasonal weather, and city windows that light up at night. |

<p>
  <img src="docs/neighbors.png" width="49%" alt="A neighbor cat visiting">
  <img src="docs/aspirations.png" width="49%" alt="Aspiration milestones">
</p>

<p>
  <img src="docs/interactions.png" width="49%" alt="Radial interaction menu">
  <img src="docs/collections.png" width="49%" alt="Treasure collections">
</p>

## Architecture

```
src/
├── main.ts                 entry: fonts, styles, service worker
├── app.ts                  composition root: store, screens, tick loop, shortcuts
├── core/
│   ├── store.ts            state container: dispatch → persist → events / change / denied
│   ├── storage.ts          localStorage with versioned migrations
│   ├── i18n.ts             copy, pronouns, cat thoughts
│   ├── audio.ts            WebAudio-synthesized sound effects
│   └── online.ts           multiplayer API client: friend codes, snapshots, visits, inbox
├── game/                   pure simulation, no DOM
│   ├── types.ts            state shape, events, tuning constants
│   ├── rules.ts            derived values: mood, moodlets, modifiers, ownership
│   ├── mutate.ts           draft helpers shared by actions (xp, bond, moodlets, treasures)
│   ├── tick.ts             time passing: decay, autonomy, random events, wishes
│   ├── wishes.ts           wish generation and granting
│   ├── actions/            care · play · home (shop, items, daily) · life (aspirations, rewards, adventures, neighbors)
│   ├── goals.ts            aspiration and daily goal progress
│   ├── save.ts             migration from every save version
│   └── content/            data: traits, food, interactions, moodlets, items, achievements, treasures, tricks
├── ui/
│   ├── lib/                dom helpers, icons, effects, feedback (toasts, banners)
│   ├── scene/              procedural cat SVG, room, sky, autonomous actor, PNG card
│   ├── screens/            title, create-a-cat
│   ├── home/               view (HUD, room, sidebar, dock), sheets, radial menu, laser, room objects, event effects
│   └── minigames/          shell + three games
└── styles/                 tokens, base, layout, room, cat, overlays, sheets, minigames, screens, motion
```

**Unidirectional data flow.** Every game action is a pure function `(state, …, now, rng?) → { state, events }`. The UI hands the result to `Store.dispatch`, which persists the new state, broadcasts domain events (sounds, toasts, confetti, the cat walking somewhere) and notifies views to re-render. Denied actions never touch the state and come back as a typed reason.

**Deterministic simulation.** Time and randomness are injected, so offline catch-up, wish generation, belly-rub odds, treasure drops and life events can be tested exactly. Traits and furniture are data: multiplier patches merged by `combineMods`.

**Thin, decoupled UI.** Feature modules (`pie`, `laser`, `objects`, `eventFx`) depend only on a small `AppCtx` interface and a `HomeScene` getter, not on each other. `app.ts` is the only place that wires them together.

**Tests.** 97 unit tests (Vitest) cover the simulation, the store, sky math, i18n and server-side validation.

## Tech

- TypeScript (strict), Vite. No framework, no runtime dependencies beyond self-hosted variable fonts. About 60 KB of JS gzipped.
- A procedural SVG cat: coat patterns clipped to body shapes, eyelids that drive blinking and 12 expressions, and pupils that follow the cursor through CSS custom properties, so the SVG never re-renders for that.
- A responsive scene that is a size container: everything is sized in `cqh` units and rearranged with `@container (aspect-ratio < 0.9)` on phones.
- A glass UI over an illustrated world: OKLCH color mixing for need bars, a radial menu placed with CSS `cos()` and `sin()`, `@property` animations, a mesh-gradient background with SVG grain, light and dark themes.
- Canvas mini-games with delta-time loops and DPR scaling; WebAudio synthesis instead of audio files.
- View Transitions, native `<dialog>`, Pointer Events, Web Share with files, Vibration, and a service worker for offline play (installable PWA).
- Accessibility: keyboard play, ARIA meters and live regions, `prefers-reduced-motion`.
- CI/CD: GitHub Actions typechecks, tests, builds and deploys to GitHub Pages on every push to `main`.

## Multiplayer server

`server/` is a Cloudflare Worker with a D1 (SQLite) database, running on the free tier.

- `POST /api/players` registers a player and returns a friend code and a secret token. Only a SHA-256 hash of the token is stored.
- `PUT /api/players/:id/snapshot` publishes the public cat snapshot (look, room, mood, level), validated against an allowlist.
- `GET /api/rooms/:code` returns a friend's room and guestbook.
- `POST /api/rooms/:code/visits` records a pet, gift or note, with a per-pair cooldown and a daily cap.
- `GET /api/players/:id/inbox` returns unseen visits; `POST …/inbox/ack` marks them seen.

CORS only allows the game's origins. Sign-ups are limited per network (5 an hour, 20 a day, IPs stored only as salted hashes), snapshot writes are throttled to one per 30 seconds, and clients pause syncing while the tab is hidden. Validation is pure and unit-tested.

```bash
cd server
npm install
npx wrangler d1 execute meowtchi --local --file schema.sql
npm run dev        # http://localhost:8787, used by `npm run dev` in the game
npm run deploy
```

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run typecheck
npm run build
```

**Keyboard:** `Enter` starts the game · `F` feed · `P` play · `C` care · `S` shop · `M` more · `I` interactions · `Esc` closes.

## License

MIT © [alexkrvns](https://github.com/alexkrvns)
