// The homepage is one pinned stage. The page keeps its native scroll, and the
// scroll position drives the story:
// - the beats on the right travel up and out as the next comes up from below,
//   resting between moves so each one can be read;
// - the floating lights get a kick against the scroll, then spring back.
// Every value is a function of the scroll position (or decays to rest), so
// scrolling back plays everything in reverse.

const STIFFNESS = 38; // about 1 Hz
const DAMPING = 7.4; // slightly under critical, so it settles with one soft overshoot
const KICK = 1.7; // screen px of push per px scrolled, before depth
const LIMIT = 90; // screen px; approached softly so near and far layers stay apart
const DEPTH = [1, .72, .48]; // nearer lights move further

// How long each beat holds the stage, in screens of scrolling, and how much
// of that is spent travelling to the next beat.
export const BEATS = [1, 1, .9, 1.3, 1.6];
const TRAVEL = .45;
export const STORY = BEATS.reduce((sum, length) => sum + length, 0);

export function springStep(y: number, v: number, kick: number, dt: number) {
  v += kick - (STIFFNESS * y + DAMPING * v) * dt;
  y = Math.max(-3 * LIMIT, Math.min(3 * LIMIT, y + v * dt));
  return [y, v] as const;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

// Where beat i is fully at rest, in screens: used for page links.
export function restAt(i: number) {
  if (i === 0) return 0;
  const start = BEATS.slice(0, i).reduce((sum, length) => sum + length, 0);
  return start + TRAVEL / 2 + .05;
}

// The beat position for a scroll position s (in screens): whole numbers while
// a beat rests, fractions while it travels.
export function storyAt(s: number) {
  let pos = 0, boundary = 0;
  for (let i = 0; i < BEATS.length - 1; i++) {
    boundary += BEATS[i];
    pos += smooth((s - (boundary - TRAVEL / 2)) / TRAVEL);
  }
  return pos;
}

export function followScroll(
  hero: HTMLElement,
  track: HTMLElement,
  area: HTMLElement,
  beats: HTMLElement[],
  aura: SVGSVGElement,
  layers: SVGGElement[],
  still: () => boolean,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const drift = layers.map(() => ({ y: 0, v: 0 }));
  let frame = 0, last = 0, lastScroll = scrollY, units = 1;
  let centres: number[] = [], active = -1, placed = "";

  function measure() {
    const width = aura.getBoundingClientRect().width;
    units = width ? aura.viewBox.baseVal.width / width : 1;
    const areaHeight = area.clientHeight;
    const heights = beats.map(beat => beat.offsetHeight);
    // Space each pair so that, at rest, its neighbour is fully out of view.
    centres = heights.map(() => 0);
    for (let i = 1; i < heights.length; i++) {
      centres[i] = centres[i - 1] + areaHeight * .52 + Math.max(heights[i - 1], heights[i]) / 2;
    }
    placed = "";
  }
  function place() {
    const step = track.offsetHeight / STORY;
    const s = step ? Math.max(0, -hero.getBoundingClientRect().top / step) : 0;
    let pos = storyAt(s);
    if (reduced.matches) pos = Math.round(pos);
    const key = pos.toFixed(4);
    if (key === placed) return;
    placed = key;
    const low = Math.floor(pos), high = Math.min(beats.length - 1, low + 1);
    const centre = centres[low] + (centres[high] - centres[low]) * (pos - low);
    beats.forEach((beat, i) => {
      beat.style.transform = `translate3d(0, calc(-50% + ${(centres[i] - centre).toFixed(1)}px), 0)`;
    });
    hero.style.setProperty("--pos", key);
    const now = Math.round(pos);
    if (now !== active) {
      active = now;
      hero.dataset.beat = String(now);
      // Only the beat on stage takes keyboard focus; the rest stay readable text.
      beats.forEach((beat, i) => {
        for (const link of beat.querySelectorAll<HTMLElement>("a, button")) {
          if (i === now) link.removeAttribute("tabindex");
          else link.tabIndex = -1;
        }
      });
    }
  }
  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const moved = scrollY - lastScroll;
    lastScroll = scrollY;
    place();
    const calm = reduced.matches || still();
    let busy = false;
    drift.forEach((d, i) => {
      if (calm) d.y = d.v = 0;
      else [d.y, d.v] = springStep(d.y, d.v, -moved * KICK * DEPTH[i] * 60 * dt, dt);
      if (Math.abs(d.y) > .05 || Math.abs(d.v) > .5) busy = true;
      else d.y = d.v = 0;
      const offset = LIMIT * Math.tanh(d.y / LIMIT);
      layers[i].setAttribute("transform", `translate(0 ${(offset * units).toFixed(2)})`);
    });
    if (busy || moved) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const resize = new ResizeObserver(() => { measure(); place(); wake(); });
  for (const element of [aura, track, area, ...beats]) resize.observe(element);
  measure();
  place();
  hero.toggleAttribute("data-story", true);
  addEventListener("scroll", wake, { passive: true });
  reduced.addEventListener("change", wake);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    removeEventListener("scroll", wake);
    reduced.removeEventListener("change", wake);
    hero.removeAttribute("data-story");
  };
}
