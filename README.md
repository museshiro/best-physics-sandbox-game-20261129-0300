# TUMBLEWORKS — Contraption Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/museshiro/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/museshiro/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

[Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) · Referral: [xrr5vp10](https://make.fun/r/xrr5vp10)

**TUMBLEWORKS** is an original 2D physics sandbox: build contraptions from
planks, steel beams, wheels, lift balloons, rockets, spring pads, boulders,
TNT and cargo crates on a snap grid, weld them together, then press PLAY and
watch gravity, joints, thrust and explosions do their work. Structures can
collapse, carts can drive, balloons can lift, and TNT can ruin everything in
the most satisfying way.

## How to play

- **Build mode:** pick a part from the left palette (keys `1–9`, `0`), click
  the yard to place it. Parts that touch weld together automatically.
  Drag a placed part to move it, `R` rotates, `Del` deletes.
- **Play mode:** `Space` or the PLAY button starts the simulation. Wheels
  spin with motors, rockets thrust, balloons lift, TNT explodes on a hard
  hit or a click. Drag bodies around mid-flight with the mouse.
- **Challenges:** three scored mini-levels — *Green Zone Launch* (land the
  cargo in the green zone), *Topple the Tower* (knock the golden block
  down), and *Cross the Chasm* (bridge the gap and deliver the cargo).
  Fewer parts and faster clears earn more stars.
- **Physics toys:** gravity slider (Moon / Earth / Heavy presets), wind
  slider, TNT detonate-all button, and live-synthesized WebAudio sound
  effects (no audio files, no network).

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open `game/index.html` in any desktop browser — the game is static files
only, works fully offline, and makes zero network requests.

## Layout

- `game/index.html` — page shell, toolbar, palette, HUD
- `game/style.css` — all styling
- `game/src/parts.js` — the part catalog (materials + physics)
- `game/src/audio.js` — WebAudio synth sound board
- `game/src/levels.js` — the three challenge levels + sandbox
- `game/src/render.js` — canvas renderer (vector art, particles)
- `game/src/game.js` — engine, build/play modes, input, scoring
- `game/vendor/matter.min.js` — vendored Matter.js 0.20.0 (MIT)
- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`

Physics engine: [Matter.js](https://brm.io/matter-js/) 0.20.0, MIT license.
All art is drawn in code, all sounds are synthesized live — nothing is
copied from any commercial game.
