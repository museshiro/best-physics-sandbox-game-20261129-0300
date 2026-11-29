# SUBMISSION NOTES — TUMBLEWORKS

## One-line description
TUMBLEWORKS is an original contraption sandbox: weld planks, wheels,
balloons, rockets and TNT into machines, press PLAY, and watch them drive,
fly, collapse or explode across three scored challenges.

## Novelty check
- **Score: 5/5.** Premise + mechanism both unseen in our own ledger
  (`~/workspace/makefun/submitted-lines.md` holds only one-liner joke
  entries and one turkey-run game — no physics sandbox, no contraption
  builder, no "TUMBLEWORKS" name anywhere).
- The name, part names (Pine Plank, Lift Balloon, Spring Pad, Anchor Bolt),
  level names (Green Zone Launch, Topple the Tower, Cross the Chasm) and all
  art/sound are original; nothing copies a commercial game (no Angry Birds,
  no Poly Bridge, no Besiege).
- Mechanism is fresh for our entries: weld-on-touch contraption building +
  motor wheels + balloon lift + rocket thrust + TNT chain reactions, with
  scored challenges on top of free sandbox play.

## Screenshots (all real renders of this game's code via Playwright)
1. `1-build.jpg` — 124.535 bytes, 1280×720 — build mode: demo cart + tower, palette + toolbar visible.
2. `2-collapse.jpg` — 107.656 bytes, 1280×720 — tower topple level mid-collapse, "TOWER TOPPLED!" banner + 3 stars.
3. `3-play.jpg` — 89.850 bytes, 1280×720 — rocket cart wheelie mid-flight, flame particles, HUD score visible.
4. `4-result.jpg` — 109.458 bytes, 1280×720 — "CARGO DELIVERED!" banner + 3 stars, crate inside the green zone.

## Local test results
- `node serve.ts` + headless Chromium: game loads, zero console errors,
  zero network requests (all local files; only localhost URLs requested).
- `MAKEFUN_OUTPUT_DIR=/tmp/out-physics node main.ts`: exit 0 (run twice);
  output holds `game/`, `screenshots/`, `dossier.json` (639.681 bytes,
  schema makefun/dossier/v1, ≤1.5 MiB). Two runs byte-identical (dossier
  + game/ diff clean).
- Same run from a read-only working directory (`cd /tmp`): exit 0.
- Levels verified playable by scripted play: Topple the Tower won (+320),
  Green Zone Launch won on rocket angle 0.6 (+340, total 660).
