import type { createScene } from "./scene.mjs";

export const artwork = "/hero/creators/studio.webp";
// The opening plays this much faster than real time (the CSS keeps --intro-time = 1 / INTRO_PACE).
export const INTRO_PACE = 1.25;
type Draw = ReturnType<typeof createScene>;
export type Walk = { time: number; world: number };
// Painting the bulb and copying it to the graphics card can take turns, a frame each.
export type Turn = "both" | "paint" | "copy";
// The sun peaks at 0.48 + 3.57 s. Move only after the light has reached it.
const SLIDE_AT = 4.28;

// Leave room above the waterline until the image has decoded and its first
// frame can be painted. A response without a length stays indeterminate.
async function getArtwork(signal: AbortSignal, progress: (value: number) => void) {
  const response = await fetch(artwork, { signal, priority: "high" });
  if (!response.ok) throw new Error("Could not load bulb artwork");
  const total = Number(response.headers.get("content-length"));
  if (!response.body || !total) return response.blob();

  const reader = response.body.getReader();
  const parts: BlobPart[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.byteLength;
    progress(Math.min(1, received / total) * 0.94);
  }
  return new Blob(parts, { type: "image/webp" });
}

function fill(level: SVGPathElement, fraction: number, time: number) {
  const y = 913 - 915 * fraction;
  const wave = 15 * Math.sin(Math.PI * fraction) * Math.sin(time / 255);
  level.setAttribute("d",
    `M0 ${y} C225 ${y - wave} 520 ${y + wave} 786 ${y} V920 H0Z`);
}

export function startStudio(
  canvas: HTMLCanvasElement,
  level: SVGPathElement,
  show: () => void,
  fail: () => void,
  slide: () => void,
) {
  const cancel = new AbortController();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let desired = 0, water = 0, elapsed = 0, last = 0, frame = 0;
  let prepared = false, active = true, paused = false;
  let skipped = false;
  let draw: Draw | undefined;
  let context: CanvasRenderingContext2D | null = null;
  let image: HTMLImageElement | undefined;

  // Both animation callbacks receive the same timestamp. Either can keep
  // the walkers moving while the other canvas rests.
  let walkTime = 0, lastWalk = 0, world = 0;
  let walk: Walk = { time: 0, world }, painted = walk, copied = walk;
  let led = 0; // until then the portal says when to paint
  function advance(at: number, halted: boolean, exact = false) {
    if (!halted && lastWalk) walkTime += (at - lastWalk) / 1000;
    lastWalk = halted ? 0 : at;
    // Thirty poses a second are enough. A turn in the glass is one of them already.
    const time = exact ? walkTime : Math.floor(walkTime * 30) / 30;
    if (exact || time > walk.time || (halted && world !== walk.world)) walk = { time: Math.max(time, walk.time), world };
  }
  function paint() {
    if (!context || !image) return;
    painted = walk;
    if (draw && !reduced.matches) draw(context, canvas.width, elapsed + (skipped ? 10 : 0), painted);
    else context.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  function resize() {
    const size = Math.min(1254, Math.ceil(canvas.clientWidth * devicePixelRatio));
    if (!size || canvas.width === size) return;
    canvas.width = canvas.height = size;
    paint();
  }
  function schedule() {
    if (!frame && !cancel.signal.aborted && !document.hidden &&
      (!prepared || (active && draw && !reduced.matches && !paused))) {
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, .08) : 0;
    last = now;
    if (!prepared) {
      // Smooth bursty network reads, including a single response from cache.
      if (water < desired) {
        // Reduced motion skips the loading fill.
        water = reduced.matches ? desired : Math.min(desired, water + dt * 1.15 * INTRO_PACE);
        fill(level, water, now);
      }
      if (water === 1) {
        if (!draw) paint();
        prepared = true;
        show();
        if (!draw || reduced.matches) slide();
      }
    } else {
      const previous = elapsed;
      // Only the opening is quickened; the people's loop keeps its own time.
      elapsed += dt * (skipped || elapsed >= SLIDE_AT ? 1 : INTRO_PACE);
      if (!paused) advance(now, reduced.matches);
      if (now > led) paint();
      if (!skipped && previous < SLIDE_AT && elapsed >= SLIDE_AT) slide();
    }
    schedule();
  }
  function resume() {
    last = 0;
    schedule();
  }
  function motion() {
    paint();
    resume();
  }
  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    resume();
  });
  const dimensions = new ResizeObserver(resize);
  dimensions.observe(canvas);
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", resume);
  reduced.addEventListener("change", motion);

  async function animate() {
    const sheet = new Image();
    sheet.decoding = "async";
    sheet.src = "/hero/creators/heads.webp";
    const [scene] = await Promise.all([import("./scene.mjs"), sheet.decode()]);
    return (painting: HTMLImageElement) => scene.createScene(painting, sheet);
  }

  async function load() {
    const {signal} = cancel;
    const artwork = getArtwork(signal, v => { desired = v; });
    const cast = reduced.matches ? null : animate().catch(() => null);
    const blob = await artwork;
    if (signal.aborted) return;
    const source = URL.createObjectURL(blob);
    const decoded = new Image();
    decoded.src = source;
    try {
      await decoded.decode();
    } finally {
      URL.revokeObjectURL(source);
    }
    if (signal.aborted) return;
    context = canvas.getContext("2d", {alpha:false});
    if (!context) throw new Error("Canvas unavailable");
    resize();
    image = decoded;
    desired = 1;
    schedule();

    const create = await cast;
    if (!create || signal.aborted) return;
    try {
      draw = create(decoded);
      if (prepared) skipped = true;
      paint();
      resume();
    } catch {
      draw = undefined;
      paint();
    }
  }

  load().catch(() => {
    if (!cancel.signal.aborted) {
      prepared = true;
      draw = undefined;
      fail();
    }
  });
  schedule();
  return {
    walkers(at: number, blend: number, halted: boolean, turn: Turn = "both") {
      world = blend;
      advance(at, halted, turn === "paint");
      if (world === 1) return walk;
      if (turn !== "both") {
        led = at + 400;
        if (turn === "copy") copied = painted;
        else paint();
        return copied;
      }
      led = 0;
      // On the first frame back the studio has no scheduled frame yet.
      // Otherwise match the pixels being uploaded, whichever callback ran first.
      if ((paused || !active) && painted !== walk) paint();
      return copied = painted;
    },
    pause(value: boolean) { paused = value; lastWalk = led = 0; resume(); },
    replay() {
      // Rewind the same decoded artwork and cast, including the logo fill.
      water = elapsed = 0;
      walkTime = lastWalk = world = 0;
      walk = { time: 0, world };
      skipped = paused = prepared = false;
      fill(level, 0, 0);
      paint();
      resume();
    },
    skip() {
      if (skipped) return;
      skipped = true;
      paint();
    },
    dispose() {
      cancel.abort();
      cancelAnimationFrame(frame);
      dimensions.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", motion);
    },
  };
}
