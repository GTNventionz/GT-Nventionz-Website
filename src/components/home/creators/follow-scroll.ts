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

const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t);

// Progress through beat i's resting time (0 on arrival, 1 as it leaves).
function within(s: number, i: number) {
  const start = BEATS.slice(0, i).reduce((sum, length) => sum + length, 0);
  const from = i ? start + TRAVEL / 2 : 0;
  const to = i < BEATS.length - 1 ? start + BEATS[i] - TRAVEL / 2 : start + BEATS[i];
  return clamp((s - from) / (to - from));
}

// The bulb and the lights, as functions of the scroll position only, so
// every moment plays backwards when the visitor scrolls back.
// light: 1 is normal; below dims the bulb; above adds warm light.
// pull: how far the lights draw in toward the bulb (1 = all the way).
// lift: how far they surge upward, in screen px.
export function momentsAt(s: number) {
  const pos = storyAt(s);
  const chosen = within(s, 3), payoff = within(s, 4);
  // Beat 3 waits for an answer: the bulb dims and the lights slow.
  let light = lerp(1, .72, pos - 1);
  let pull = 0, lift = 0, swell = 0;
  // Beat 4: moving through the choices brightens the bulb and draws the lights in.
  if (pos > 2.5) {
    light = lerp(.72, 1.18, chosen);
    pull = .16 * chosen;
  }
  // Beat 5: the lights surge up into the bulb, it swells once, then lets them go.
  if (pos > 3.5) {
    const held = smooth(payoff / .5) - smooth((payoff - .55) / .4);
    pull = lerp(.16, .82, held);
    lift = -150 * held;
    swell = Math.sin(Math.PI * clamp((payoff - .3) / .55)) ** 2;
    light = 1.18 + .62 * swell;
  }
  return { light, pull, lift, swell };
}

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
  let moment = momentsAt(0), rate = 1;
  const glass = hero.querySelector<HTMLElement>("[data-glass]");
  const flare = hero.querySelector<HTMLElement>("[data-flare]");
  // The bulb's centre in the lights' own coordinates (the 1254-unit painting).
  const CX = 627, CY = 560;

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
    const key = `${pos.toFixed(4)} ${s.toFixed(4)}`;
    if (key === placed) return;
    placed = key;
    moment = momentsAt(s);
    // Reduced motion keeps the dimming and brightening, never the surge or swell.
    if (reduced.matches) moment = { light: Math.min(moment.light, 1.18), pull: 0, lift: 0, swell: 0 };
    if (glass) glass.style.opacity = Math.min(1, moment.light).toFixed(3);
    if (flare) flare.style.opacity = clamp((moment.light - 1) / .8).toFixed(3);
    // While the bulb waits for an answer, the lights drift more slowly.
    const next = Math.round((moment.light < 1 ? 1 - (1 - moment.light) / .28 * .6 : 1) * 20) / 20;
    if (next !== rate) {
      rate = next;
      for (const layer of layers) {
        for (const circle of layer.children) {
          for (const animation of circle.getAnimations?.() ?? []) animation.updatePlaybackRate(rate);
        }
      }
    }
    const low = Math.floor(pos), high = Math.min(beats.length - 1, low + 1);
    const centre = centres[low] + (centres[high] - centres[low]) * (pos - low);
    beats.forEach((beat, i) => {
      beat.style.transform = `translate3d(0, calc(-50% + ${(centres[i] - centre).toFixed(1)}px), 0)`;
    });
    hero.style.setProperty("--pos", pos.toFixed(4));
    const now = Math.round(pos);
    if (now !== active) {
      active = now;
      hero.dataset.stageBeat = String(now);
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
      // Spring offset and surge move the layer; pull scales it toward the bulb.
      const offset = (LIMIT * Math.tanh(d.y / LIMIT) + moment.lift * DEPTH[i]) * units;
      const k = 1 - moment.pull * (.75 + .25 * DEPTH[i]);
      layers[i].setAttribute("transform",
        `matrix(${k.toFixed(4)} 0 0 ${k.toFixed(4)} ${(CX * (1 - k)).toFixed(2)} ${(CY * (1 - k) + offset).toFixed(2)})`);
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
  wake(); // apply the lights' state for a page opened part-way down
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
