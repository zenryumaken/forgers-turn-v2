# forgers-turn-v2

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zenryumaken/forgers-turn-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zenryumaken/forgers-turn-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# THE FORGER'S TURN

**24 scenes · 218 differences · the twin turns 15° every find · accuse the forger.**

A spot-the-difference game with a twist you can see from across the room:
every painting has a forged twin, and **every difference you ring rotates
the twin another 15 degrees**. By the last finds you are comparing a
painting against its copy turned 90°, 120°, 180° — upside down, lying
through its teeth, and still hiding two differences.

## How to play

1. Pick a scene from the gallery of **24 illustrated places** — a dawn
   bakery, a harbour of bells, a night observatory, a mushroom court,
   the forger's own vault…
2. The **ORIGINAL** hangs on the left; the forged **TWIN** hangs on the
   right. Click a difference in either painting to ring it: props change
   colour, vanish, shrink, flip, or swap into something else entirely.
3. Each find turns the twin **+15°** on its brass pivot. The turn wheel
   between the paintings tracks the angle; it never turns back.
4. Found differences are written into the **case file** by name
   ("Lantern turned teal", "Cupcake became a kite"…). Hints cost 50,
   wrong clicks break your combo, combos multiply your score.
5. Ring every difference and the finale opens: **accuse the forger**.
   Four suspects — Violetta Vane, Marco Brine, Odette Lark, Silas Quill —
   each with their own ink. A fingerprint left in the wet paint names
   the ink; accuse the right forger to stamp the case **CLOSED** and
   earn up to three stars.

## The depth, counted

- **24 named scenes**, each painted fresh on canvas (gradient sky, sun
  or moon, three large themed set pieces, 16–18 large props at varied
  depth) — no external assets, fully deterministic from a seed.
- **218 differences** across the campaign
  (6, 7, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10,
  11, 11, 11, 12, 12 per scene), in five kinds: recolour, vanish,
  shrink, flip, swap.
- **15° of rotation per find**, up to 180° in the final vault.
- **4 forgers** with distinct portraits, inks, and excuses; a unique
  ink-fingerprint clue per scene.
- Score, combo, timer, hints, a 24-scene gallery with stars and
  progress, and a case-closed stamp for every solved painting.

## Run it

Open `game/index.html` in a browser, or serve the folder:

```sh
bun serve.ts        # then visit http://localhost:8137/game/index.html
```

Deterministic staging for screenshots: `?shot=cover`, `?shot=map`,
`?shot=late`, `?shot=accuse`. Self-checks: `?autotest=1` verifies the
24 scenes, the 218 differences, the rotation math, the accuse flow,
and layout determinism, and reports into the page.

## Layout

- `game/index.html` — page shell: paintings, turn wheel, case file,
  gallery, accuse finale.
- `game/style.css` — gallery-noir styling.
- `game/src/scenes.js` — the 24-scene catalogue and the four forgers.
- `game/src/render.js` — illustrated canvas renderer (scenes, props,
  portraits, fingerprints).
- `game/src/game.js` — game logic, rotation, scoring, accuse flow,
  screenshot staging, autotest.
- `main.ts` — entrypoint describing the game.
- `serve.ts` — tiny static server.
- `shots.json` — the four staged screenshots.
- `screenshots/` — 1280×720 captures.

MIT licensed — see `LICENSE`.
