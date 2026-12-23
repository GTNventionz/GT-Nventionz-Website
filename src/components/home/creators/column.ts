// The loose lights around the bulb come out from behind the bulb itself. This
// draws them during the opening; the portal then draws the same ones. Each
// mote starts somewhere behind the glass and travels outward in its own
// direction, mostly upward, so together they fill the space all around the
// bulb. At rest they only float where they are (a slow loop and a twinkle);
// they move outward only as the page scrolls. Scrolling
// down pushes the whole cloud outward faster; scrolling up draws it back in,
// behind the glass, along the same paths. A fixed pool is reused (a mote that
// fades out at the edge starts again behind the bulb), so it never runs out.
//
// Positions are in glass units: 0..1 across and down the bulb's square box.

export type Mote = {
  ox: number; // where it starts, behind the glass
  oy: number;
  dx: number; // direction of travel
  dy: number;
  reach: number; // how far it travels before it fades
  phase: number;
  rate: number; // paths travelled per screen of scroll
  drift: number; // how far it wanders in its own loop at rest, glass units
  size: number; // px at an 824px bulb
  glow: number; // peak opacity
  sway: number;
};

// The canvas reaches this far beyond the bulb's box, in glass units.
export const REACH = { left: .45, right: .45, top: .45, bottom: 0 };
// The bulb's outline in the painting's 1254-unit space (as the opening's lights use).
// The outline runs a few px outside the painted rim. The first pass sits just
// inside it and clears fully; the wider passes clear less, for a soft edge.
const FEATHER: [inset: number, alpha: number][] = [[.995, .2], [.985, .3], [.975, .45], [.965, 1]];
export const OUTLINE = "M622 16C401 16 237 55 179 96C75 167 91 431 215 602C317 759 372 853 377 930L393 1092Q623 1354 861 1092L873 930C879 847 945 744 1044 584C1140 423 1162 191 1075 107Q975 16 622 16Z";

export function makeMotes(count = 200): Mote[] {
  let seed = 7;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  return Array.from({ length: count }, () => {
    const near = random() ** 1.6; // most motes are small, dim and far
    // Any direction, weighted upward: light rises off the bulb.
    const angle = (random() * 2 - 1) * Math.PI;
    let dx = Math.cos(angle), dy = Math.sin(angle);
    if (dy > 0) dy *= .45;
    dy -= .55;
    const length = Math.hypot(dx, dy);
    dx /= length; dy /= length;
    return {
      ox: .3 + random() * .4,
      oy: .15 + random() * .6,
      dx, dy,
      reach: .55 + random() * .45,
      phase: random(),
      rate: .4 + near * .6,
      drift: .012 + random() * .02,
      size: 1.6 + near * 6.4,
      glow: .55 + near * .45,
      sway: random(),
    };
  });
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// s: screens scrolled; time: seconds of floating.
export function moteAt(m: Mote, s: number, time = 0) {
  // Only the scroll moves a mote along its path; time just lets it float.
  const t = ((m.phase + s * m.rate) % 1 + 1) % 1;
  const along = m.reach * t;
  const x = m.ox + m.dx * along +
    .014 * Math.sin((t * 2.5 + m.sway) * TAU) +
    m.drift * Math.sin(time * TAU / (7 + m.sway * 5) + m.sway * 6);
  const y = m.oy + m.dy * along - .08 * t +
    m.drift * .8 * Math.cos(time * TAU / (9 + m.sway * 4) + m.sway * 4);
  const twinkle = .86 + .14 * Math.sin(time * TAU / (3 + m.sway * 5) + m.sway * 9);
  const alpha = m.glow * twinkle * smooth(t / .12) * (1 - smooth((t - .7) / .3));
  return { x, y, alpha };
}

// moving(): false when paused or with reduced motion, so the motes hold still.
// copy: the story's text block beside the bulb; motes fade out before they reach it.
// opening(): the bulb is still lighting up mid-window, and there are no words yet.
export function startColumn(canvas: HTMLCanvasElement, moving: () => boolean, copy?: HTMLElement, opening = () => false) {
  const motes = makeMotes();
  const context = canvas.getContext("2d");
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const paint = sprite.getContext("2d");
  if (paint) {
    const g = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
    // Bright points of light: a lit, near-white core and a warm cream-gold halo.
    g.addColorStop(0, "#ffffff");
    g.addColorStop(.16, "#fff9e8");
    g.addColorStop(.3, "#ffe4a2e0");
    g.addColorStop(.55, "#ffc9667a");
    g.addColorStop(1, "#ffb84a00");
    paint.fillStyle = g;
    paint.fillRect(0, 0, 64, 64);
  }
  const outline = typeof Path2D === "function" ? new Path2D(OUTLINE) : null;
  const spanX = 1 + REACH.left + REACH.right, spanY = 1 + REACH.top + REACH.bottom;
  let width = 0, height = 0, scale = 1, frame = 0, seen = true;
  // Where the copy ends and the fade before it, in canvas px once the bulb is in
  // its place; nowhere when the copy sits below. quiet: how far the motes that will
  // settle there have made way for it, 0..1.
  let edge = -Infinity, fade = 1, quiet = opening() ? 0 : 1;
  let time = 0, last = 0;

  function draw() {
    if (!context || !width) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";
    for (const m of motes) {
      const { x, y, alpha } = moteAt(m, 0, time);
      if (alpha < .01) continue;
      const r = m.size * scale * 3;
      const px = (x + REACH.left) / spanX * width, py = (y + REACH.top) / spanY * height;
      // Keep the whole glow, not just its centre, clear of the words.
      const clear = 1 - quiet * (1 - clamp((px - r - edge) / fade));
      if (clear <= 0) continue;
      context.globalAlpha = Math.min(1, alpha * clear);
      context.drawImage(sprite, px - r, py - r, r * 2, r * 2);
    }
    // Hide whatever is in front of the glass, so the light comes from behind it.
    // The outline sits just inside the painted rim, and its edge is feathered
    // by a few wider, fainter passes (canvas blur filters are missing in
    // Safari), so a mote fades in through the rim's own glow.
    if (outline) {
      context.globalCompositeOperation = "destination-out";
      // The light trails behind the sliding bulb (`trail` in the css); the glass itself does not.
      const [lagX = 0, lagY = 0] = (getComputedStyle(canvas).translate ?? "").split(" ").map(v => (parseFloat(v) || 0) * width / canvas.clientWidth);
      for (const [inset, alpha] of FEATHER) {
        const unit = width / spanX / 1254 * inset;
        context.globalAlpha = alpha;
        context.setTransform(unit, 0, 0, unit,
          (REACH.left + .5 * (1 - inset)) / spanX * width - lagX, (REACH.top + .55 * (1 - inset)) / spanY * height - lagY);
        context.fill(outline);
      }
    }
  }
  // Float only while the stage is on screen, the tab is visible and motion is allowed.
  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min(now - last, 100) / 1000 : 0, wanted = opening() ? 0 : 1;
    time += dt;
    last = now;
    quiet = moving() ? quiet + (wanted - quiet) * (1 - Math.exp(-dt * 5)) : wanted;
    draw();
    if (seen && !document.hidden && moving()) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.width = Math.round(canvas.clientWidth * ratio);
    height = canvas.height = Math.round(canvas.clientHeight * ratio);
    scale = width / spanX / 824;
    // Copy beside the bulb (left of it): keep the light clear of the words. The
    // bulb may still be mid-window, on its way to where it rests (--travel).
    const stage = copy?.parentElement?.getBoundingClientRect(), end = copy?.getBoundingClientRect().right ?? 0;
    const middle = stage ? stage.left + stage.width / 2 - (parseFloat(getComputedStyle(canvas).getPropertyValue("--travel")) || 0) : 0;
    edge = end <= middle ? (end - middle + canvas.clientWidth / 2) * width / canvas.clientWidth : -Infinity;
    fade = width / spanX * .14;
    wake();
  });
  if (copy) resize.observe(copy);
  const visible = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); });
  resize.observe(canvas);
  visible.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  return {
    wake,
    time: () => time,
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visible.disconnect();
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
