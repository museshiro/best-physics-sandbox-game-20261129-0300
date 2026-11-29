// TUMBLEWORKS part catalog: every buildable piece and its physics material.
// Shape, size, density, friction and restitution are the part's whole identity;
// game.js turns a catalog entry into a Matter body, render.js draws it by kind.

const PARTS = {
  plank: {
    key: '1', name: 'Pine Plank', kind: 'beam', w: 120, h: 20,
    density: 0.0011, friction: 0.6, restitution: 0.1,
    color: '#c98a4b', dark: '#8a5a28', label: 'wood beam',
  },
  steel: {
    key: '2', name: 'Steel Beam', kind: 'beam', w: 120, h: 16,
    density: 0.0042, friction: 0.45, restitution: 0.05,
    color: '#9aa7b5', dark: '#5d6b7a', label: 'heavy beam',
  },
  wheel: {
    key: '3', name: 'Wheel', kind: 'wheel', r: 28,
    density: 0.0022, friction: 0.9, restitution: 0.2,
    color: '#2e3138', dark: '#17191d', label: 'rolls + motor',
  },
  balloon: {
    key: '4', name: 'Lift Balloon', kind: 'balloon', r: 26,
    density: 0.00008, friction: 0.1, restitution: 0.4,
    color: '#ff5d73', dark: '#c22e44', label: 'floats up',
  },
  rocket: {
    key: '5', name: 'Rocket', kind: 'rocket', w: 44, h: 64,
    density: 0.0016, friction: 0.4, restitution: 0.1,
    color: '#e8eef4', dark: '#8b98a5', label: 'thrust!',
  },
  spring: {
    key: '6', name: 'Spring Pad', kind: 'spring', w: 72, h: 22,
    density: 0.001, friction: 0.5, restitution: 0.92,
    color: '#ffd166', dark: '#b98a1d', label: 'super bouncy',
  },
  boulder: {
    key: '7', name: 'Boulder', kind: 'boulder', r: 30,
    density: 0.009, friction: 0.7, restitution: 0.05,
    color: '#7d7468', dark: '#4c463d', label: 'very heavy',
  },
  tnt: {
    key: '8', name: 'TNT Crate', kind: 'tnt', w: 38, h: 38,
    density: 0.0014, friction: 0.6, restitution: 0.1,
    color: '#d9392b', dark: '#7d1a10', label: 'goes BOOM',
  },
  crate: {
    key: '9', name: 'Cargo Crate', kind: 'crate', w: 46, h: 46,
    density: 0.001, friction: 0.55, restitution: 0.1,
    color: '#e0a458', dark: '#8a5f24', label: 'the cargo',
  },
  anchor: {
    key: '0', name: 'Anchor Bolt', kind: 'anchor', w: 26, h: 26,
    density: 0.01, friction: 0.8, restitution: 0,
    color: '#4d7ea8', dark: '#2c4f6e', label: 'pins in place',
  },
};

/** Ordered list of part ids, in palette order. */
const PART_ORDER = ['plank', 'steel', 'wheel', 'balloon', 'rocket', 'spring', 'boulder', 'tnt', 'crate', 'anchor'];

/** Look a part up by its keyboard key ('1'..'9','0'). */
function partByKey(key) {
  for (const id of PART_ORDER) if (PARTS[id].key === key) return id;
  return null;
}

/** Rough footprint of a part, for the selection ring: a circle that hugs
 *  the part without dwarfing it (a beam's ring follows its length). */
function partRadius(def) {
  if (def.r) return def.r;
  return Math.max(def.w, def.h) * 0.42;
}
