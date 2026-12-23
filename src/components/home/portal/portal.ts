// Ties the page to the engine: the scroll sets where you are, the words arrive
// and leave with it, and the opening's bulb hands over to the drawn one without
// a seam. The page keeps its native scroll throughout.
import type { hoverAt } from "../creators/hover";
import { createEngine, type Engine, type Frame } from "./engine";
import { BEATS, clamp, COLUMN, END, FIRST_ON_PHONE, HANDOVER, lift, mix, nearestStop, presence, ramp, SCREEN, smooth, SUNRISE } from "./timeline";

type Parts = {
  hero: HTMLElement;
  track: HTMLElement;
  canvas: HTMLCanvasElement;
  painting: HTMLCanvasElement;
  glass: HTMLElement;
  float: HTMLElement;
  shade: HTMLElement;
  beats: HTMLElement[];
  motes: () => number; // seconds the opening's lights have been floating
  hover: () => ReturnType<typeof hoverAt>;
  paused: () => boolean;
  atWork: (drawing: boolean) => void; // the painting in the glass is on show, or not
};

const MOTION = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 740px), (max-aspect-ratio: 10/11)";
const SETTLE = 1750; // ms after the opening for its last light to land

export function startPortal(parts: Parts) {
  const { hero, track, canvas, beats, shade } = parts;
  const reduced = matchMedia(MOTION), stacked = matchMedia(NARROW), header = document.querySelector<HTMLElement>("header");
  const units = beats.map(beat => Array.from(beat.querySelectorAll<HTMLElement>("[data-unit]")));
  let engine: Engine | null = null, gone = false, flat = false, seen = true;
  let p = 0, time = 0, last = 0, frame = 0, on = false, openedAt = hero.hasAttribute("data-creators-intro") ? 0 : -1e9, current = -1, lamp = 0, lampTo = 0;
  let handed = { motes: 0, time: 0 }; // the lights carry on from where the opening left them
  let boxes: { left: number; top: number; right: number; bottom: number }[] = [], shown = "";

  const steps = () => reduced.matches ? BEATS.length - 1 : END;
  const step = () => track.offsetHeight / steps() || innerHeight;
  const scrolled = () => Math.max(0, -hero.getBoundingClientRect().top / step());
  // Where the scroll asks to be. Without motion there are only the stops.
  function target() {
    const s = scrolled(), asked = reduced.matches ? BEATS[clamp(Math.round(s), 0, BEATS.length - 1)].at : clamp(s, 0, END);
    // Wait at the door of a place that has not arrived yet.
    if (!engine?.ready(0)) return 0;
    const doors = [COLUMN[0], SCREEN[0], SUNRISE[0]] as const, shut = doors.findIndex((_, i) => !engine!.ready(i + 1));
    return shut < 0 ? asked : Math.min(asked, doors[shut]);
  }

  function measure() {
    const stage = canvas.getBoundingClientRect(), was = parts.float.style.transform;
    parts.float.style.transform = "";
    const glass = parts.glass.getBoundingClientRect();
    parts.float.style.transform = was;
    boxes = beats.map(beat => { const b = beat.getBoundingClientRect(); return { left: b.left - stage.left, top: b.top - stage.top, right: b.right - stage.left, bottom: b.bottom - stage.top }; });
    engine?.resize(stage.width, stage.height, { x: glass.left - stage.left, y: glass.top - stage.top, size: glass.width });
  }

  // The header goes light-on-picture; its `dark` class picks the white logo.
  function wear(over: boolean) {
    header?.toggleAttribute("data-over-world", over);
    header?.classList.toggle("dark", over);
  }
  function words() {
    let amount = 0, side = "left" as "left" | "right", now = 0, most = -1, top = 1e9;
    beats.forEach((beat, i) => {
      const { at, words: span } = BEATS[i], { away, shown: k } = presence(p, stacked.matches && i === 0 ? FIRST_ON_PHONE : span);
      if (k > most + .001 || (k === most && Math.abs(at - p) < Math.abs(BEATS[now].at - p))) { most = k; now = i; }
      const end = Math.max(1, units[i].length - 1), rise = reduced.matches ? 0 : beat.offsetHeight ? 46 : 0;
      units[i].forEach((unit, n) => {
        const off = lift(away, n / end);
        unit.style.opacity = (1 - off).toFixed(3);
        unit.style.transform = off && rise ? `translate3d(0, ${((stacked.matches && !i ? 1 : Math.sign(-away)) * off * rise).toFixed(1)}px, 0)` : ""; // on a phone the first words leave downwards, ahead of the bulb
      });
      beat.style.pointerEvents = k > .6 ? "" : "none";
      if (i) {
        // The place dims a moment before the words come, and clears after them.
        const dim = Math.min(smooth(ramp(p, [span[0] - .15, span[0] + .12])), 1 - smooth(ramp(p, [span[3] - .12, span[3] + .15])));
        if (dim > amount) { amount = dim; side = beat.dataset.side === "right" ? "right" : "left"; top = boxes[i]?.top ?? 0; }
      }
    });
    if (now !== current) { current = now; hero.dataset.stageBeat = String(now); }
    const low = stacked.matches;
    shade.style.opacity = low ? amount.toFixed(3) : "0";
    if (low && amount) shade.style.setProperty("--top", `${Math.round(top)}px`);
    const away = hero.getBoundingClientRect().bottom < (header?.offsetHeight ?? 0);
    const over = on && p > .24 && !away;
    if (header && header.hasAttribute("data-over-world") !== over) wear(over);
    // The dimming ends where the words end, whatever the screen.
    const wide = canvas.clientWidth || 1, block = boxes[now], edge = !block || !now ? .4 : side === "right" ? 1 - block.left / wide : block.right / wide;
    return { amount: low ? 0 : amount, side, edge };
  }

  function take() {
    if (on || !engine?.ready(0) || hero.hasAttribute("data-creators-intro")) return;
    if (performance.now() - openedAt < SETTLE && scrolled() < .01 && !reduced.matches) return;
    measure();
    handed = { motes: parts.motes(), time };
    on = true;
    hero.dataset.portal = "";
  }
  function release() {
    on = false;
    delete hero.dataset.portal;
    wear(false);
  }

  function tick(at: number) {
    frame = 0;
    if (flat) return;
    const real = last ? (at - last) / 1000 : 1 / 60, dt = Math.min(real, .05), still = reduced.matches, halted = still || parts.paused();
    last = at;
    take();
    const to = target();
    p = still || Math.abs(to - p) < .0003 ? to : p + (to - p) * (1 - Math.exp(-dt * 8));
    if (!halted) time += dt;
    lamp += (lampTo - lamp) * (1 - Math.exp(-dt * 7));
    const dusk = words();
    if (on && engine) {
      const beat = BEATS[current], quiet = boxes[current], edge = !stacked.matches && boxes[0] ? boxes[0].right : -1;
      const next: Frame = { p, time, dt: halted ? 0 : dt, hover: parts.hover(), motes: { time: handed.motes + time - handed.time, edge }, quiet: beat && presence(p, beat.words).shown > .3 ? quiet : undefined, still, dusk, lamp };
      const key = halted ? `${p.toFixed(4)} ${dusk.amount.toFixed(2)} ${lamp.toFixed(2)} ${canvas.width} ${engine.ready(3)}` : "";
      if (!key || key !== shown) engine.draw(next);
      shown = key;
      if (!halted) engine.pace(real);
      parts.atWork(p <= HANDOVER[1]);
    }
    if (seen && !document.hidden && (!halted || Math.abs(to - p) > .0003 || !on || Math.abs(lampTo - lamp) > .01)) wake();
    else last = 0;
  }
  function wake() { if (!frame && !gone && !flat) frame = requestAnimationFrame(tick); }

  // ---- going somewhere ------------------------------------------------------
  let ride = 0;
  const stopRide = () => { cancelAnimationFrame(ride); ride = 0; };
  const placeOf = (i: number) => scrollY + hero.getBoundingClientRect().top + (reduced.matches ? i : BEATS[i].at) * step();
  const focusOn = (i: number) => beats[i].querySelector<HTMLElement>("h1, h2, h3")?.focus({ preventScroll: true });
  // The next stop is a walk; a far one is a short dip to dark, so nobody has to
  // watch the whole journey flash by.
  function go(i: number, focus = true) {
    stopRide();
    const from = nearestStop(p), top = placeOf(i);
    if (reduced.matches) { scrollTo({ top, behavior: "instant" }); if (focus) focusOn(i); return; }
    if (Math.abs(i - from) === 1) {
      const start = scrollY, began = performance.now(), length = from + i === 1 ? 2600 : 1700;
      const walk = (at: number) => {
        const k = clamp((at - began) / length), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        scrollTo({ top: mix(start, top, e), behavior: "instant" });
        if (k < 1) ride = requestAnimationFrame(walk);
        else { ride = 0; if (focus) focusOn(i); }
      };
      ride = requestAnimationFrame(walk);
      return;
    }
    hero.dataset.veil = "";
    window.setTimeout(() => {
      scrollTo({ top, behavior: "instant" });
      p = target();
      wake();
      window.setTimeout(() => { delete hero.dataset.veil; if (focus) focusOn(i); }, 90);
    }, 230);
  }
  function clicked(e: MouseEvent) {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[data-go]");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || !on) return;
    const i = BEATS.findIndex(beat => beat.id === link.dataset.go);
    if (i < 0) return;
    e.preventDefault();
    go(i);
  }
  function pressed(e: KeyboardEvent) {
    stopRide();
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !on) return;
    const busy = (e.target as Element).closest?.("a, button, input, textarea, select, [role=dialog], [contenteditable]");
    const forward = (e.key === " " && !e.shiftKey) || e.key === "PageDown", back = (e.key === " " && e.shiftKey) || e.key === "PageUp";
    if (busy || (!forward && !back) || scrolled() > steps() + .02) return;
    const i = forward ? BEATS.findIndex(beat => beat.at > p + .15) : BEATS.findLastIndex(beat => beat.at < p - .15);
    if (i < 0) return;
    e.preventDefault();
    go(i, false);
  }
  // Tab carries the journey along with it.
  function focused(e: FocusEvent) {
    const i = beats.findIndex(beat => beat.contains(e.target as Node));
    if (on && !ride && i >= 0 && presence(p, BEATS[i].words).shown < .6 && (e.target as Element).matches("a, button")) go(i, false);
  }
  function lit(e: Event) {
    const link = (e.target as Element).closest?.<HTMLElement>("[data-lamp]");
    lampTo = link && e.type !== "pointerout" && e.type !== "focusout" ? Number(link.dataset.lamp) : 0;
    wake();
  }
  const moved = (e: PointerEvent) => {
    if (e.pointerType === "touch" || reduced.matches) return;
    const box = canvas.getBoundingClientRect();
    engine?.point(e.clientX - box.left, e.clientY - box.top, e.clientY < box.bottom);
  };
  const left = () => engine?.point(0, 0, false);

  // ---- start ----------------------------------------------------------------
  const intro = new MutationObserver(() => {
    if (hero.hasAttribute("data-creators-intro")) { if (on) release(); openedAt = 0; }
    else if (!openedAt) openedAt = performance.now();
    wake();
  });
  intro.observe(hero, { attributes: true, attributeFilter: ["data-creators-intro", "data-paused"] });
  const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); });
  watch.observe(hero);
  const size = new ResizeObserver(() => { measure(); shown = ""; wake(); });
  for (const element of [canvas, track, ...beats]) size.observe(element);
  const listen: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [
    [window, "scroll", wake, { passive: true }], [document, "visibilitychange", wake], [reduced, "change", wake],
    [window, "wheel", stopRide, { passive: true }], [window, "touchstart", stopRide, { passive: true }],
    [window, "pointermove", moved as EventListener, { passive: true }], [document.documentElement, "pointerleave", left],
    [hero, "click", clicked as EventListener], [window, "keydown", pressed as EventListener], [hero, "focusin", focused as EventListener],
    [hero, "pointerover", lit], [hero, "pointerout", lit], [hero, "focusin", lit], [hero, "focusout", lit],
    [canvas, "webglcontextlost", e => { e.preventDefault(); engine = null; release(); }], [canvas, "webglcontextrestored", () => void open()],
  ];
  for (const [on_, type, handler, options] of listen) on_.addEventListener(type, handler, options);

  // The same story as plain, stacked sections, with every word in place.
  function lieFlat() {
    engine = null;
    flat = true;
    for (const unit of units.flat()) unit.style.opacity = unit.style.transform = "";
    for (const beat of beats) beat.style.pointerEvents = "";
    shade.style.opacity = "0";
    hero.dataset.flat = "";
  }
  async function open() {
    try {
      engine = createEngine(canvas, parts.painting);
      if (!engine) throw new Error("This browser cannot draw the portal.");
      measure();
      await engine.loadFirst();
      if (gone) return;
      p = target();
      wake();
      await engine.loadRest();
      wake();
    } catch (problem) {
      if (gone) return;
      console.warn(problem);
      release();
      if (!engine?.ready(0)) lieFlat();
    }
  }
  hero.toggleAttribute("data-story", true);
  void open();
  wake();
  if (process.env.NODE_ENV !== "production") Object.assign(window, { portal: { at: () => p, all: () => !!engine?.ready(3), jump(to: number) { scrollTo({ top: placeOf(0) + to * step(), behavior: "instant" }); p = to; time += .001; wake(); }, hold(t: number) { time = t; } } });

  return {
    go,
    dispose() {
      gone = true;
      stopRide();
      cancelAnimationFrame(frame);
      intro.disconnect();
      watch.disconnect();
      size.disconnect();
      for (const [on_, type, handler, options] of listen) on_.removeEventListener(type, handler, options);
      release();
      delete hero.dataset.flat;
      hero.removeAttribute("data-story");
      engine?.dispose();
    },
  };
}
