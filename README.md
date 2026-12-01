# 🐾 Meowtchi

**A life sim about one very particular cat.** Create a cat with its own personality, keep up with its needs, grant its wishes, raise it from kitten to adult and make its room a home. It lives in your browser and keeps living while you're away.

**▶ Play it: [alexkrvns.github.io/meowtchi](https://alexkrvns.github.io/meowtchi/)**

![The room on desktop: the cat, the sidebar with mood, needs, wishes and skills](docs/home.png)

<p>
  <img src="docs/mobile.png" width="32%" alt="Mobile home screen">
  <img src="docs/mobile-status.png" width="32%" alt="Mobile status sheet with needs, moodlets and wishes">
  <img src="docs/mobile-night.png" width="32%" alt="Mobile at night in dark mode">
</p>

## The game

<img src="docs/title.png" alt="Title screen with an animated logo">

**Create a cat.** Pick a name, pronouns, one of 8 procedurally drawn coats, eye color (odd eyes included) and up to two of eight **traits**. The traits change the simulation, not just the flavor text: a *lazy* cat burns energy 40% slower, a *cuddly* one tolerates twice the attention, a *sassy* one hisses sooner and hates baths, a *curious* one learns faster.

<img src="docs/create-a-cat.png" alt="Create-a-cat screen with a cat on a pedestal and trait cards">

**Six needs**: hunger, fun, energy, hygiene, social and bladder. They decay in real time, including while the tab is closed (catch-up is capped at 12 hours). The cat uses the litter box on its own. Forget to clean it and there will be an accident.

**Moodlets and mood.** Needs and timed moodlets add up to an overall mood, from *Miserable* to *Ecstatic*. Examples: *Favorite meal +20*, *Wet fur −15*, *If I fits, I sits +15*, *Smelly litter −15*. A happy cat learns faster. A neglected one shows it.

<img src="docs/neglect.png" alt="A neglected cat at night: miserable, with a stack of negative moodlets">

**Wishes.** The cat keeps up to three wishes that depend on its traits and needs: *wants shrimp*, *wants a belly rub*, *score 25+ in Fish Rain*, *wants new headwear*. Granting one pays coins and gives a mood boost.

**Interactions.** Tap the cat to open a radial menu with nine actions: chat, boop, yarn ball, brush, treat, belly rub, **laser pointer**, **photo** and **tricks**. Or stroke it with the mouse or a finger to pet it. Too much attention and it hisses. A belly rub is a gamble: whether it's a trap depends on the cat's personality and how much it trusts you.

<img src="docs/interactions.png" alt="Radial interaction menu around the cat">

- **Laser pointer:** a red dot follows your cursor around the room, and the cat chases and pounces on it.
- **Tricks:** practice spin, jump, high five, roll over and dance. Once learned, they earn coins when the cat shows them off, each with its own animation.
- **Photo:** catch the cat in each of its 11 moods to fill the mood album. To get *Grumpy* on camera, you'll have to annoy it first.

<img src="docs/laser.png" alt="The cat chasing a laser dot">

**Click anything in the room.** Every object has a hover label and does something. The window, fishbowl, cat tree, rug, plant and box send the cat over, and each gives its own moodlet (*Fish TV*, *King of the castle*, *Making biscuits*…). The shelf? The cat knocks a book off it. The clock tells the real time. The lamp, fairy lights and disco ball switch on and off.

**Collections.** The cat digs up treasures: 24 of them in 4 sets, with common, rare and legendary finds. They turn up while exploring, in gifts, in delivery boxes and after great games. Completing a set unlocks a piece of decor you can't buy, like a disco ball, a terrarium, a toy basket or a crystal orb.

<p>
  <img src="docs/collections.png" width="49%" alt="Treasure collections with rarity">
  <img src="docs/album.png" width="49%" alt="Mood photo album">
</p>

**A cat with free will.** It wanders the room by itself: naps in its bed, perches on the cat tree, watches the fishbowl, sunbathes in the sunbeam, kneads the rug, chatters at birds at the window, sits in the delivery box and knocks things off shelves. At night it gets the zoomies. These aren't just animations: arriving somewhere feeds back into the simulation as moodlets.

**Growing up and skills.** The cat grows from kitten to junior to adult. Mini-games train skills (hunting, agility, smarts; charm comes from affection), and each skill level adds 5% coins in its game.

**A living room.** The window has curtains and shows the real sky for your local time: the sun and moon follow an arc, city windows light up at night, and weather follows the season. A clock on the wall shows the real time. Fairy lights glow after dark, dust floats in the sunbeam, and moonlight falls on the floor at night. The lamp casts a warm glow. Furniture affects the simulation: a bed speeds up naps, a fishbowl keeps the cat from getting bored and lonely.

**Also in the game:** three mini-games (whack-a-mouse, a canvas arcade game, memory with 3D card flips), 12 wearables in three slots, 5 wallpapers, 6 pieces of furniture, a bond that grows from *Stranger* to *Soulmate* (soulmate cats bring gifts), a hidden favorite food to discover, 24 achievements, a daily streak, a diary the cat writes in first person, and a profile card you can export as a PNG.

<img src="docs/cats.png" alt="All 8 coats, 12 expressions and outfits">

## How it's built

No framework and no runtime dependencies beyond self-hosted fonts. TypeScript in strict mode, built with Vite. The JS is about 50 KB gzipped.

- **Simulation core** ([`src/game/state.ts`](src/game/state.ts)). Every action is a pure function `(state, …, now, rng?) → { state, events }`, and the UI reacts to the events (toasts, sounds, confetti, the cat walking somewhere). Time and randomness are injected, so offline catch-up, wish generation, belly-rub odds and random life events are deterministic in tests. Traits and furniture are data: each one is a multiplier patch merged by `combineMods`. Saves are versioned and migrate from v1 through v3. Logic, sky and i18n are covered by **71 unit tests** (Vitest).
- **Procedural SVG cat** ([`src/ui/catSvg.ts`](src/ui/catSvg.ts)). Coat patterns are clipped to body shapes. Eyelids sit in a `clipPath` and drive both blinking and 12 expressions. Pupils follow the cursor through CSS custom properties, so the SVG never re-renders for that. Animations combine individual `rotate`, `translate` and `scale` with keyframed `transform`.
- **Autonomy** ([`src/ui/actor.ts`](src/ui/actor.ts)). A small utility-style chooser picks where to go based on needs and the furniture in the room. Walking is CSS transitions on custom properties. Anchor points are measured from the live layout.
- **Responsive scene.** The room is a size container: everything is sized in `cqh` units and repositioned with `@container (aspect-ratio < 0.9)`, so the same scene works on a 4K monitor and on a phone. Layers move with pointer parallax, and a sunbeam's angle follows the sun.
- **Design system.** Glass panels (`backdrop-filter`) over an illustrated world. A drifting mesh-gradient background with SVG film grain. Need colors are mixed in OKLCH (`color-mix(in oklch, red, green calc(var(--v) * 1%))`). The radial menu is placed with CSS `cos()` and `sin()`. A hand-made SVG icon set. Fredoka and Nunito variable fonts. Light and dark themes.
- **Platform:** View Transitions, native `<dialog>` sheets (bottom sheet on mobile, modal on desktop), `@property`, Pointer Events, Canvas with DPR scaling and delta-time loops, WebAudio (every sound is synthesized, there are no audio files), Web Share with files, Vibration, and a service worker for offline play (installable PWA).
- **Accessibility:** keyboard play, ARIA meters and live regions, `prefers-reduced-motion`, `prefers-color-scheme`.
- **CI/CD:** GitHub Actions typechecks, tests, builds and deploys to GitHub Pages on every push to `main`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run typecheck
npm run build
```

**Keyboard:** `Enter` on the title screen starts the game · `F` feed · `P` play · `C` care · `S` shop · `M` more · `I` or `Enter` on the cat opens interactions · `Esc` closes.

## Project structure

```
src/
  game/          pure simulation + tests: needs, moodlets, wishes, skills, traits, items
  ui/
    app.ts       shell: tick loop, events → effects, HUD, dock, sidebar, radial menu
    actor.ts     the cat's autonomy and movement
    adopt.ts     create-a-cat screen
    catSvg.ts    procedural cat
    room.ts      room, props, sky window with seasonal weather (sky.ts)
    panels.ts    needs, moodlets, wishes, skills, bond widgets
    sheets.ts    food / play / care / shop / awards / diary / profile / status
    gameShell.ts + minigames/
    icons.ts     hand-made SVG icon set
  audio.ts       synthesized sound effects
  i18n.ts        all copy, pronouns, cat thoughts
  storage.ts     localStorage with save migration
```

---

MIT © [alexkrvns](https://github.com/alexkrvns)
