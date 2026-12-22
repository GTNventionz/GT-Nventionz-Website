// Scroll drives two things while the bulb is pinned:
// --p (0 to 1) moves the copy from the question to the next panel, and each
// layer of light gets a kick against the scroll, then springs back to rest.
// Nothing here prevents or eases the page's own scroll.

const STIFFNESS = 38; // about 1 Hz
const DAMPING = 7.4; // slightly under critical, so it settles with one soft overshoot
const KICK = 1.7; // screen px of push per px scrolled, before depth
const LIMIT = 90; // screen px; approached softly so near and far layers stay apart
const DEPTH = [1, .72, .48]; // nearer lights move further

export function springStep(y: number, v: number, kick: number, dt: number) {
  v += kick - (STIFFNESS * y + DAMPING * v) * dt;
  y = Math.max(-3 * LIMIT, Math.min(3 * LIMIT, y + v * dt));
  return [y, v] as const;
}

export function followScroll(
  hero: HTMLElement,
  track: HTMLElement,
  aura: SVGSVGElement,
  layers: SVGGElement[],
  still: () => boolean,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const drift = layers.map(() => ({ y: 0, v: 0 }));
  let frame = 0, last = 0, lastScroll = scrollY, units = 1, shown = "";

  function measure() {
    const width = aura.getBoundingClientRect().width;
    units = width ? aura.viewBox.baseVal.width / width : 1;
  }
  function place() {
    const span = track.offsetHeight;
    const p = span ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / span)) : 0;
    const value = p.toFixed(4);
    if (value !== shown) {
      shown = value;
      hero.style.setProperty("--p", value);
      hero.toggleAttribute("data-chapter", p > .5);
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
  const resize = new ResizeObserver(() => { measure(); wake(); });
  resize.observe(aura);
  resize.observe(track);
  measure();
  place();
  addEventListener("scroll", wake, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    removeEventListener("scroll", wake);
  };
}
