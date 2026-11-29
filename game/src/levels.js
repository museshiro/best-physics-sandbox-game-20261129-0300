// TUMBLEWORKS challenge levels. Each level builds its own scenery out of
// static Matter bodies, names a win test, and sets a par for three stars.
// Level 0 is the free sandbox — no win test, just the open yard.

const WORLD_W = 960;
const WORLD_H = 640;
const GROUND_Y = 580;

const LEVELS = [
  {
    id: 0,
    name: 'Sandbox',
    desc: 'Free play — build anything in the open yard.',
    goal: 'Free play — build anything, then press PLAY and watch it tumble.',
    par: 0,
    setup: null, // sandbox uses the plain yard + a demo rig (game.js)
    checkWin: null,
  },
  {
    id: 1,
    name: 'Green Zone Launch',
    desc: 'Get the cargo crate into the green zone across the gap.',
    goal: 'GOAL: land the Cargo Crate inside the GREEN ZONE (right platform). Build a launcher, a ramp, a rocket cart — anything!',
    par: 6,
    setup: function (addStatic, addBody) {
      // Raised left launch pad and right landing platform, gap between.
      addStatic('padL', 170, 520, 300, 24);
      addStatic('padR', 800, 520, 280, 24);
      // The cargo crate, waiting on the left pad.
      const crate = addBody('crate', 170, 470, 0, true);
      return { crate, zone: { x: 700, y: 440, w: 200, h: 120 } };
    },
    checkWin: function (s) {
      const c = s.crate;
      if (!c) return null;
      const z = s.zone;
      const inside = c.position.x > z.x && c.position.x < z.x + z.w &&
        c.position.y > z.y && c.position.y < z.y + z.h;
      if (inside && Math.abs(c.speed) < 3) return { title: 'CARGO DELIVERED!', text: 'The crate landed safe in the green zone.' };
      return null;
    },
  },
  {
    id: 2,
    name: 'Topple the Tower',
    desc: 'Knock the golden block off its tower. Boulders work wonders.',
    goal: 'GOAL: knock the GOLDEN BLOCK off the tower and onto the ground. Aim a boulder, a rocket, a wrecking ball!',
    par: 4,
    setup: function (addStatic, addBody) {
      // A neat tower of planks + a golden block on top, on a low platform.
      addStatic('towerBase', 720, 556, 260, 48);
      const blocks = [];
      let y = 530;
      for (let i = 0; i < 3; i++) {
        blocks.push(addBody('plank', 720, y, 0, true));
        y -= 46;
      }
      const gold = addBody('crate', 720, y + 8, 0, true);
      gold.isGolden = true;
      blocks.push(gold);
      return { blocks, gold, goldStart: { x: 720, y: y + 8 } };
    },
    checkWin: function (s) {
      const g = s.gold;
      if (!g) return null;
      const fell = g.position.y > 545 || Math.abs(g.position.x - s.goldStart.x) > 150;
      if (fell) return { title: 'TOWER TOPPLED!', text: 'The golden block hit the dirt. Beautiful demolition.' };
      return null;
    },
  },
  {
    id: 3,
    name: 'Cross the Chasm',
    desc: 'Bridge the gap and roll the cargo to the far side.',
    goal: 'GOAL: get the Cargo Crate to the GREEN ZONE past the chasm. Bridge it, fly it, fling it — your call!',
    par: 8,
    setup: function (addStatic, addBody) {
      // Two cliffs with a wide chasm between them.
      addStatic('cliffL', 190, 540, 380, 80);
      addStatic('cliffR', 770, 540, 380, 80);
      const crate = addBody('crate', 150, 470, 0, true);
      return { crate, zone: { x: 700, y: 440, w: 200, h: 90 } };
    },
    checkWin: function (s) {
      const c = s.crate;
      if (!c) return null;
      const z = s.zone;
      const inside = c.position.x > z.x && c.position.x < z.x + z.w &&
        c.position.y > z.y && c.position.y < z.y + z.h;
      if (inside && Math.abs(c.speed) < 3) return { title: 'CHASM CROSSED!', text: 'The crate made it to the far side. Engineer certified!' };
      return null;
    },
  },
];

/** Stars for a win: 3 at par or under, 2 within par+4, else 1. */
function starsFor(partsUsed, par) {
  if (par <= 0) return 0;
  if (partsUsed <= par) return 3;
  if (partsUsed <= par + 4) return 2;
  return 1;
}
