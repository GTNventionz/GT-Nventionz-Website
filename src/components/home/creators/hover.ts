// The bulb hovers while the page is still. As the visitor scrolls it steadies,
// easing back into its place while the particles stream out of it, and once
// the scroll rests it slowly starts to hover again. The pool of light on the
// ground stays put and only widens and softens as the bulb rises above it.

const PERIOD = 6.4; // seconds per rise and fall
const TILT = .35; // degrees of lean at the top of the rise
const SETTLE = .22; // seconds to steady when the visitor scrolls
const RESUME = 1.1; // seconds to swell back into the hover
const QUIET = .35; // seconds of stillness before the hover resumes

// shape: 0 at rest, 1 at the top of the hover. amount: 0 rigid, 1 full hover.
// lift: px, negative is up. Phones hover downward, toward the pool.
export function hoverAt(shape: number, amount: number, lift: number) {
  const k = shape * amount;
  const up = lift < 0;
  return {
    y: lift * k,
    tilt: (up ? -TILT : TILT * .7) * k,
    poolX: 1 + (up ? .16 : -.07) * k,
    poolY: 1 + (up ? .35 : -.1) * k,
    poolLight: .8 + (up ? -.24 : .12) * k,
  };
}

// tell: hears where the bulb is, for whoever else draws it.
export function startHover(hero: HTMLElement, float: HTMLElement, pool: HTMLElement | null, tell?: (h: ReturnType<typeof hoverAt>) => void) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width: 740px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 10/11)");
  let frame = 0, last = 0, phase = 0, amount = 0, holdUntil = 0, intro = hero.hasAttribute("data-creators-intro");

  const still = () => reduced.matches || document.hidden ||
    hero.hasAttribute("data-paused") || hero.hasAttribute("data-offstage");

  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    const opening = hero.hasAttribute("data-creators-intro");
    // Let the opening's slide and the light's trail finish before hovering.
    if (intro && !opening) holdUntil = now + 1000;
    intro = opening;
    const target = opening || now < holdUntil ? 0 : 1;
    amount += (target - amount) * (1 - Math.exp(-dt / (target < amount ? SETTLE : RESUME)));
    phase = (phase + dt / PERIOD) % 1;
    const lift = stacked.matches ? 6 : -Math.min(12, innerHeight * .012);
    const h = hoverAt((1 - Math.cos(phase * Math.PI * 2)) / 2, amount, lift);
    tell?.(h);
    float.style.transform = `translate3d(0, ${h.y.toFixed(2)}px, 0) rotate(${h.tilt.toFixed(3)}deg)`;
    if (pool) {
      pool.style.scale = `${h.poolX.toFixed(4)} ${h.poolY.toFixed(4)}`;
      pool.style.opacity = h.poolLight.toFixed(3);
    }
    if (!still()) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (reduced.matches) {
      cancelAnimationFrame(frame); frame = 0;
      tell?.(hoverAt(0, 0, 0));
      float.style.transform = "";
      if (pool) { pool.style.scale = ""; pool.style.opacity = ""; }
      return;
    }
    if (!frame && !still()) frame = requestAnimationFrame(tick);
  }
  function scrolled() {
    holdUntil = performance.now() + QUIET * 1000;
    wake();
  }
  const watch = new MutationObserver(wake);
  watch.observe(hero, { attributes: true, attributeFilter: ["data-paused", "data-offstage", "data-creators-intro"] });
  addEventListener("scroll", scrolled, { passive: true });
  document.addEventListener("visibilitychange", wake);
  reduced.addEventListener("change", wake);
  wake();
  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    removeEventListener("scroll", scrolled);
    document.removeEventListener("visibilitychange", wake);
    reduced.removeEventListener("change", wake);
  };
}
