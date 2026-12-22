// The bulb emits a column of light as the page scrolls down and draws it back
// in as the page scrolls up. Each mote has its own lane, from a point on the
// bulb's rim up and away past the top of the stage. Its place on that lane is
// frac(phase + scroll * rate): a pure function of the scroll position, so the
// stream reverses exactly, never runs out (a mote that leaves the top comes
// back out of the bulb), and rests when the scroll rests.
//
// Positions are in glass units: 0..1 across and down the bulb's square box.

export type Mote = {
  side: 1 | -1; // which flank of the bulb
  from: number; // rim height it emerges at
  gap: number; // how far it strays from the glass as it rises
  phase: number;
  rate: number; // lanes travelled per screen of scroll
  size: number; // px at an 824px bulb
  glow: number; // peak opacity
  sway: number;
};

// The canvas reaches this far beyond the bulb's box, in glass units.
export const REACH = { left: .4, right: .4, top: .45, bottom: 0 };
const TOP = -REACH.top;
// The bulb, its warm centre, as the point the light gathers back into.
const HEART = { x: .5, y: .45 };

export function makeMotes(count = 120): Mote[] {
  let seed = 7;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  return Array.from({ length: count }, (_, i) => {
    const near = random() ** 1.6; // most motes are small and far
    return {
      side: i % 2 ? 1 : -1,
      from: .46 + random() * .4,
      gap: .015 + random() * (i % 2 ? .2 : .28),
      phase: random(),
      rate: .45 + near * .7,
      size: 1.1 + near * 3.4,
      glow: .32 + near * .62,
      sway: random(),
    };
  });
}

// Half the bulb's width at height y, traced from the painting's outline.
function rim(y: number) {
  if (y < .35) return .36;
  if (y < .74) return .36 - (y - .35) / .39 * .16;
  return .2;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

export function moteAt(m: Mote, s: number, pull = 0) {
  const t = ((m.phase + s * m.rate) % 1 + 1) % 1;
  const y = m.from - t * (m.from - TOP);
  // Out along the flank, then leaning in above the crown into one column.
  const lean = 1 - .45 * smooth((.1 - y) / .55);
  let x = .5 + m.side * (rim(y) + .012 + m.gap * t ** .8) * lean +
    .012 * Math.sin((t * 3 + m.sway) * Math.PI * 2);
  let alpha = m.glow * smooth(t / .1) * (1 - smooth((t - .78) / .22));
  // The invitation gathers the column back into the bulb.
  x += (HEART.x - x) * pull * .9;
  const yy = y + (HEART.y - y) * pull * .9;
  alpha *= 1 - .6 * pull;
  return { x, y: yy, alpha };
}

export function startColumn(canvas: HTMLCanvasElement) {
  const motes = makeMotes();
  const context = canvas.getContext("2d");
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const paint = sprite.getContext("2d");
  if (paint) {
    const g = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fffbe8");
    g.addColorStop(.18, "#ffe39a");
    g.addColorStop(.45, "#ffb43c66");
    g.addColorStop(1, "#ff8c1700");
    paint.fillStyle = g;
    paint.fillRect(0, 0, 64, 64);
  }
  let width = 0, height = 0, scale = 1, last = { s: 0, pull: 0, light: 1 };
  const spanX = 1 + REACH.left + REACH.right, spanY = 1 + REACH.top + REACH.bottom;

  function draw(s: number, pull: number, light: number) {
    last = { s, pull, light };
    if (!context || !width) return;
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";
    const dim = Math.min(1.2, light);
    for (const m of motes) {
      const { x, y, alpha } = moteAt(m, s, pull);
      const a = alpha * dim;
      if (a < .01) continue;
      const r = m.size * scale * 3;
      context.globalAlpha = Math.min(1, a);
      context.drawImage(sprite,
        (x + REACH.left) / spanX * width - r, (y + REACH.top) / spanY * height - r, r * 2, r * 2);
    }
  }
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.width = Math.round(canvas.clientWidth * ratio);
    height = canvas.height = Math.round(canvas.clientHeight * ratio);
    scale = width / spanX / 824;
    draw(last.s, last.pull, last.light);
  });
  resize.observe(canvas);
  return { draw, dispose: () => resize.disconnect() };
}
