// Fine glitter across the whole stage. Every fleck has a home it floats about,
// a slow pulse of its own and a spring that carries it aside when the pointer
// passes. The big soft ones gather around the bulb; the rest get finer the
// further out they live. Nothing jumps: position, size and light are all smooth
// in time, and a fleck is never drawn smaller than a few pixels, where it would
// flicker from one screen pixel to the next.

export type Fleck = {
  u: number; // home across and down the screen, 0..1
  v: number;
  angle: number; // home around the bulb, for the big ones
  ring: number; // distance from its centre, in bulb widths; 0 for the free ones
  size: number; // glow radius, px
  light: number; // brightest it gets, 0..1
  beat: number; // seconds per pulse
  phase: number;
  roam: number; // px it wanders from home
  depth: number; // how fast it streams past as you walk up to the bulb
  x: number; // where the pointer has pushed it, px, and how fast it moves
  y: number;
  vx: number;
  vy: number;
  lit: number; // how much it glows from the pointer being near, 0..1
};

export type Pointer = { x: number; y: number; vx: number; vy: number; near: number };
export type Setting = {
  width: number;
  height: number;
  bulb: { x: number; y: number; size: number }; // its centre and width, px
  quiet?: { left: number; top: number; right: number; bottom: number }; // the words
  hush?: number; // how far they have arrived, 0..1: the flecks behind them dim with it
  top?: number; // the header's lower edge, px
};

const TAU = Math.PI * 2;
const REACH = 200; // px around the pointer that feel it
const STIFFNESS = 9;
const DAMPING = 5.4; // just under critical: it eases back with one soft sway
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

// Hold a number inside a range, easing over the last stretch so nothing sticks to the edge.
const within = (n: number, low: number, high: number) => {
  const middle = (low + high) / 2, half = Math.max(1, (high - low) / 2), k = (n - middle) / half;
  return Math.abs(k) < .8 ? n : middle + half * Math.sign(k) * (.8 + .2 * Math.tanh((Math.abs(k) - .8) / .2));
};

export function makeFlecks(fine: number, big: number, start = 11): Fleck[] {
  let seed = start;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const base = () => ({
    beat: 3.4 + random() * 5.2, phase: random(), x: 0, y: 0, vx: 0, vy: 0, lit: 0,
  });
  // One fleck per cell of a loose grid, so the screen fills evenly at any count.
  const cols = Math.ceil(Math.sqrt(fine * 1.6)), rows = Math.ceil(fine / cols);
  const free = Array.from({ length: fine }, (_, i) => {
    const near = random() ** 2.2;
    return {
      ...base(), angle: 0, ring: 0,
      u: (i % cols + .1 + random() * .8) / cols, v: (Math.floor(i / cols) + .1 + random() * .8) / rows,
      size: 5 + near * 8, light: .42 + random() * .5, roam: 14 + random() * 26, depth: .35 + near * .8,
    };
  });
  const close = Array.from({ length: big }, (_, i) => {
    const out = random() ** 1.5;
    return {
      ...base(), u: 0, v: 0,
      angle: (i + random()) / big * TAU, ring: .44 + out * .42,
      size: 24 - out * 11, light: .5 + random() * .4, roam: 10 + random() * 16, depth: .8 + random() * .5,
    };
  });
  return [...free, ...close];
}

// 0 at its dimmest, 1 at its brightest, easing in and out.
export function pulse(fleck: Fleck, time: number) {
  return smooth(.5 - .5 * Math.cos((time / fleck.beat + fleck.phase) * TAU));
}

// Move every fleck's push along by dt seconds.
export function stir(flecks: Fleck[], at: Float32Array, pointer: Pointer, dt: number) {
  // Small fixed steps keep the spring steady through a slow frame.
  const steps = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / steps;
  flecks.forEach((f, i) => {
    const dx = at[i * 4] - pointer.x, dy = at[i * 4 + 1] - pointer.y;
    const far = Math.hypot(dx, dy) || 1;
    const close = smooth(1 - far / REACH) * pointer.near, feel = close * f.depth;
    f.lit += (close - f.lit) * (1 - Math.exp(-dt * 6)); // eased, so a quick flick never flashes
    // Aside, a little around, and along with the pointer's own movement.
    const ax = (dx / far * 300 - dy / far * 130 + pointer.vx * 1.5) * feel;
    const ay = (dy / far * 300 + dx / far * 130 + pointer.vy * 1.5) * feel;
    for (let k = 0; k < steps; k++) {
      f.vx += (ax - STIFFNESS * f.x - DAMPING * f.vx) * h;
      f.vy += (ay - STIFFNESS * f.y - DAMPING * f.vy) * h;
      f.x += f.vx * h;
      f.y += f.vy * h;
    }
  });
}

// Write x, y, size and light for every fleck. `zoom` is how much the bulb has
// grown: the flecks stream outward past you with it, and back again.
export function place(flecks: Fleck[], out: Float32Array, setting: Setting, time: number, zoom: number) {
  const { width, height, bulb, quiet, hush = 1, top = 0 } = setting;
  flecks.forEach((f, i) => {
    const a = time * TAU / (f.beat * 2.6) + f.phase * 40, b = time * TAU / (f.beat * 3.7) + f.phase * 90;
    let x = f.ring ? bulb.x + Math.cos(f.angle + time * .012) * f.ring * bulb.size : f.u * width;
    let y = f.ring ? bulb.y + Math.sin(f.angle + time * .012) * f.ring * bulb.size * 1.05 : f.v * height;
    x += (Math.sin(a) + .5 * Math.sin(b * 1.7)) * f.roam;
    y += (Math.cos(b) + .5 * Math.cos(a * 1.4)) * f.roam;
    // The big ones stay in the window, below the header, however tight it is.
    if (f.ring) { x = within(x, 14, width - 14); y = within(y, top + 14, height - 14); }
    // The fine ones get finer the further they live from the bulb.
    const fine = f.ring ? 1 : 1.25 - .5 * clamp(Math.hypot(x - bulb.x, y - bulb.y) / (bulb.size * 1.2));
    const k = zoom ** f.depth;
    x = bulb.x + (x - bulb.x) * k + f.x;
    y = bulb.y + (y - bulb.y) * k + f.y;
    const beat = pulse(f, time);
    let light = f.light * (.16 + .84 * beat) * (1 + .9 * f.lit);
    if (quiet) {
      const dx = Math.max(quiet.left - x, 0, x - quiet.right), dy = Math.max(quiet.top - y, 0, y - quiet.bottom);
      light *= 1 - hush * .9 * (1 - smooth((Math.hypot(dx, dy) - f.size * .5) / 70));
    }
    out[i * 4] = x;
    out[i * 4 + 1] = y;
    out[i * 4 + 2] = Math.max(5, f.size * fine) * (.8 + .3 * beat + .3 * f.lit) * Math.min(1.8, k ** .6);
    out[i * 4 + 3] = Math.min(1.5, light);
  });
  return out;
}
