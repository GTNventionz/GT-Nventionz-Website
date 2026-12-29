// Ties the page to the engine: the scroll sets where you are, the words arrive
// and leave with it, and the opening's bulb hands over to the drawn one without
// a seam. The page keeps its native scroll throughout.
import type { hoverAt } from "../creators/hover";
import type { Turn, Walk } from "../creators/studio";
import { createEngine, type Engine, type Frame } from "./engine";
import {
  BEATS, clamp, END, FIRST_ON_PHONE, HANDOVER, isWalk, lift, mix, nearestStop, placeAt, presence, ramp, reach, smooth, stopAfter, stopBefore,
} from "./timeline";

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
  released: () => void; // the page draws its own bulb again
  hover: () => ReturnType<typeof hoverAt>;
  paused: () => boolean;
  walkers: (at: number, blend: number, halted: boolean, turn: Turn) => Walk;
  atWork: (drawing: boolean) => void; // the painting in the glass is on show, or not
};

const MOTION = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 740px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 10/11)"; // words under the picture; a phone on its side has them beside it
const SETTLE = 1750; // ms after the opening for its last light to land
const PATIENCE = 3000; // ms to wait for lost graphics to come back
const HURRY = 2.5; // screens the story may lag behind the scroll before it dips across

export function startPortal(parts: Parts) {
  const { hero, track, canvas, beats, shade } = parts;
  const reduced = matchMedia(MOTION), stacked = matchMedia(NARROW), header = document.querySelector<HTMLElement>("header");
  const units = beats.map(beat => Array.from(beat.querySelectorAll<HTMLElement>("[data-unit]")));
  let engine: Engine | null = null, gone = false, flat = false, seen = true;
  let held = false; // a test has set the time
  let p = 0, time = 0, last = 0, frame = 0, on = false, waited = false, current = 0, lamp = 0, lampTo = 0;
  let openedAt = hero.hasAttribute("data-creators-intro") ? 0 : -1e9, top = 0;
  let turn: Turn = "both", live = false; // the painting was on show in the last frame
  let quickest = 1 / 60; // the shortest frame of late: a screen held at 30 a second has time for both
  let resting = 0, screen = 0; // where the scroll is in the story, and how tall one screen of it was
  let handed = { motes: 0, time: 0 }; // the lights carry on from where the opening left them
  let boxes: { left: number; top: number; right: number; bottom: number }[] = [], shown = "", loaded = 0;

  const steps = () => reduced.matches ? BEATS.length - 1 : END;
  const step = () => track.offsetHeight / steps() || innerHeight;
  const scrolled = () => Math.max(0, -hero.getBoundingClientRect().top / step());
  // Where the scroll asks to be. Without motion there are only the stops.
  function asked() {
    const s = scrolled();
    return reduced.matches ? BEATS[clamp(Math.round(s), 0, BEATS.length - 1)].at : clamp(s, 0, END);
  }
  function target() {
    if (engine?.ready(0)) return reach(p, asked(), engine.ready);
    return { to: on ? p : 0, dip: false }; // still opening, or waiting for lost graphics to come back
  }
  // Turning a phone changes how tall a screen is, not where you are in the story.
  function keepPlace() {
    const now = step();
    if (screen && Math.abs(now - screen) > 1 && resting > 0 && resting <= steps()) scrollTo({ top: placeOf(0) + resting * now, behavior: "instant" });
    else resting = scrolled();
    screen = now;
  }

  function measure() {
    const stage = canvas.getBoundingClientRect(), was = parts.float.style.transform;
    parts.float.style.transform = "";
    const glass = parts.glass.getBoundingClientRect();
    parts.float.style.transform = was;
    boxes = beats.map(beat => {
      const b = beat.getBoundingClientRect();
      return { left: b.left - stage.left, top: b.top - stage.top, right: b.right - stage.left, bottom: b.bottom - stage.top };
    });
    top = header?.offsetHeight ?? 0;
    engine?.resize(stage.width, stage.height, { x: glass.left - stage.left, y: glass.top - stage.top, size: glass.width });
  }

  // The header goes light-on-picture; its `dark` class picks the white logo.
  function wear(over: boolean) {
    header?.toggleAttribute("data-over-world", over);
    header?.classList.toggle("dark", over);
    hero.toggleAttribute("data-in-world", over);
  }
  function words() {
    let amount = 0, side = "left" as "left" | "right", now = 0, most = -1, under = 0;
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
        // On a phone the finished app fills the screen just before the fifth words, so let it shine.
        const late = stacked.matches && i === 4 ? [span[0] + .02, span[0] + .2] as const : [span[0] - .15, span[0] + .12] as const;
        const dim = Math.min(smooth(ramp(p, late)), 1 - smooth(ramp(p, [span[3] - .12, span[3] + .15])));
        if (dim > amount) { amount = dim; side = beat.dataset.side === "right" ? "right" : "left"; under = boxes[i]?.top ?? 0; }
      }
    });
    current = now;
    const low = stacked.matches;
    shade.style.opacity = low ? amount.toFixed(3) : "0";
    if (low && amount) shade.style.setProperty("--top", `${Math.round(under)}px`);
    const away = hero.getBoundingClientRect().bottom < (header?.offsetHeight ?? 0);
    const over = on && p > .24 && !away;
    if (header && header.hasAttribute("data-over-world") !== over) wear(over);
    // The dimming ends where the words end, whatever the screen.
    const wide = canvas.clientWidth || 1, block = boxes[now], edge = !block || !now ? .4 : side === "right" ? 1 - block.left / wide : block.right / wide;
    return { dusk: { amount: low ? 0 : amount, side, edge }, shown: most };
  }

  function take() {
    if (on || !engine?.ready(0) || hero.hasAttribute("data-creators-intro")) return;
    if (performance.now() - openedAt < SETTLE && scrolled() < .01 && !reduced.matches) return;
    measure();
    handed = { motes: parts.motes(), time };
    engine.dim();
    on = true;
    hero.dataset.portal = "";
  }
  function release() {
    on = live = false;
    parts.atWork(true); // the page draws its own bulb
    delete hero.dataset.portal;
    wear(false);
    parts.released();
  }

  function tick(at: number) {
    frame = 0;
    if (flat) return;
    const real = last ? (at - last) / 1000 : 1 / 60, dt = Math.min(real, .05), still = reduced.matches, halted = still || parts.paused();
    last = at;
    keepPlace();
    take();
    // Follow the bulb until its move into place has ended.
    if (on && at - openedAt < SETTLE) measure();
    const { to, dip } = target(), behind = Math.abs(to - p);
    if (still) p = to;
    else if (veiled) wake();
    else if (dip || behind > (waited ? 1.2 : HURRY)) dipTo();
    else p = behind < .0003 ? to : p + (to - p) * (1 - Math.exp(-dt * 8));
    waited = Math.abs(asked() - to) > .01;
    if (!halted) time += dt;
    lamp += (lampTo - lamp) * (1 - Math.exp(-dt * 7));
    const { dusk, shown: hush } = words();
    if (on && engine) {
      // On the way through the glass there is a painting and a world to draw. The people
      // in the bulb are painted on one frame and copied on the next, so neither is late.
      const inGlass = p <= HANDOVER[1];
      quickest = Math.min(real, quickest + .0005);
      turn = !live || !inGlass || halted || p <= .012 || quickest > .027 ? "both" : turn === "copy" ? "paint" : "copy";
      live = inGlass;
      const edge = !stacked.matches && boxes[0] ? boxes[0].right : -1;
      const next: Frame = {
        walkers: parts.walkers(at, smooth(ramp(p, HANDOVER)), halted, turn), hold: turn === "paint",
        p, time, dt: halted ? 0 : dt, hover: parts.hover(), motes: { time: handed.motes + time - handed.time, edge },
        quiet: boxes[current], hush, top, still, held, dusk, lamp,
      };
      const key = halted ? [p.toFixed(4), dusk.amount.toFixed(2), lamp.toFixed(2), devicePixelRatio, loaded].join() : "";
      if (!halted) engine.pace(real);
      if (!key || key !== shown) engine.draw(next);
      shown = key;
      parts.atWork(inGlass);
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
  // A short dip to dark, and you are there.
  let veiled = 0;
  function dipTo(move?: () => void, then?: () => void) {
    clearTimeout(veiled);
    hero.dataset.veil = "";
    let was: number;
    // Stay dark until the scroll itself has nearly arrived.
    const land = () => {
      if (Math.abs(asked() - was) > .2) { was = asked(); veiled = window.setTimeout(land, 60); return; }
      p = target().to;
      wake();
      veiled = window.setTimeout(() => { veiled = 0; delete hero.dataset.veil; then?.(); }, 90);
    };
    veiled = window.setTimeout(() => { move?.(); was = asked(); land(); }, 230);
  }
  function go(i: number, focus = true) {
    stopRide();
    const from = nearestStop(p), to = placeOf(i), arrive = () => { if (focus) focusOn(i); };
    if (reduced.matches) { scrollTo({ top: to, behavior: "instant" }); arrive(); return; }
    if (!isWalk(p, i)) { dipTo(() => scrollTo({ top: placeOf(i), behavior: "instant" }), arrive); return; }
    // The further it is, the longer it takes, so nothing on the way flashes past.
    const start = scrollY, began = performance.now();
    const length = from + i === 1 ? 2600 : clamp(1500 * Math.abs(BEATS[i].at - p), 1200, 3800);
    const walk = (at: number) => {
      const k = clamp((at - began) / length), e = smooth(k);
      scrollTo({ top: mix(start, to, e), behavior: "instant" });
      if (k < 1) ride = requestAnimationFrame(walk);
      else { ride = 0; arrive(); }
    };
    ride = requestAnimationFrame(walk);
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
    if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(e.key)) return; // on their own they ask for nothing
    const forward = (e.key === " " && !e.shiftKey) || e.key === "PageDown", back = (e.key === " " && e.shiftKey) || e.key === "PageUp";
    // A key held down keeps walking; it does not start again from standing.
    if (e.repeat && ride && (forward || back)) { e.preventDefault(); return; }
    stopRide();
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !on) return;
    const busy = (e.target as Element).closest?.("a, button, input, textarea, select, [role=dialog], [contenteditable]");
    if (busy) return;
    if (!reduced.matches && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      dipTo(() => scrollTo({ top: e.key === "Home" ? 0 : document.documentElement.scrollHeight, behavior: "instant" }));
      return;
    }
    if ((!forward && !back) || scrolled() > steps() + .02) return;
    const i = forward ? stopAfter(p) : stopBefore(p);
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

  // The browser can take the graphics away. It usually gives them back.
  let lost = 0;
  function lostGraphics(e: Event) {
    e.preventDefault();
    engine?.stop();
    engine = null;
    lost = window.setTimeout(lieFlat, PATIENCE);
  }

  // ---- start ----------------------------------------------------------------
  const intro = new MutationObserver(() => {
    if (hero.hasAttribute("data-creators-intro")) { if (on) release(); openedAt = 0; }
    else if (!openedAt) openedAt = performance.now();
    wake();
  });
  intro.observe(hero, { attributes: true, attributeFilter: ["data-creators-intro", "data-paused"] });
  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    hero.toggleAttribute("data-offstage", !seen); // the hover rests too
    wake();
  });
  watch.observe(hero);
  const size = new ResizeObserver(() => { measure(); shown = ""; wake(); });
  for (const element of [canvas, track, ...beats]) size.observe(element);
  const listen: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [
    [window, "scroll", wake, { passive: true }], [document, "visibilitychange", wake], [reduced, "change", wake],
    [window, "wheel", stopRide, { passive: true }], [window, "touchstart", stopRide, { passive: true }],
    [window, "pointermove", moved as EventListener, { passive: true }], [document.documentElement, "pointerleave", left],
    [hero, "click", clicked as EventListener], [window, "keydown", pressed as EventListener], [hero, "focusin", focused as EventListener],
    [hero, "pointerover", lit], [hero, "pointerout", lit], [hero, "focusin", lit], [hero, "focusout", lit],
    [canvas, "webglcontextlost", lostGraphics], [canvas, "webglcontextrestored", () => { clearTimeout(lost); if (!flat) void open(); }],
  ];
  for (const [on_, type, handler, options] of listen) on_.addEventListener(type, handler, options);

  // The same story as plain, stacked sections, with every word in place.
  function lieFlat() {
    const reading = scrolled() > .1 ? current : 0;
    stopRide();
    engine = null;
    flat = true;
    release();
    for (const unit of units.flat()) unit.style.opacity = unit.style.transform = "";
    for (const beat of beats) beat.style.pointerEvents = "";
    shade.style.opacity = "0";
    hero.dataset.flat = "";
    if (reading) beats[reading].scrollIntoView({ behavior: "instant" });
  }
  async function open() {
    let mine: Engine | null = null;
    try {
      mine = engine = createEngine(canvas, parts.painting, () => { loaded++; wake(); });
      if (!mine) throw new Error("This browser cannot draw the portal.");
      measure();
      await mine.loadFirst();
      if (gone || engine !== mine) return;
      wake();
      await mine.loadRest(() => placeAt(asked()));
    } catch (problem) {
      if (gone || engine !== mine) return;
      console.warn(problem);
      lieFlat();
    }
  }
  hero.toggleAttribute("data-story", true);
  void open();
  wake();
  if (process.env.NODE_ENV !== "production") Object.assign(window, { portal: { at: () => p, all: () => !!engine && [0, 1, 2, 3].every(engine.ready), jump(to: number) { scrollTo({ top: placeOf(0) + to * step(), behavior: "instant" }); p = to; time += .001; wake(); }, hold(t: number) { time = t; held = true; } } });

  return {
    dispose() {
      gone = true;
      stopRide();
      clearTimeout(veiled);
      clearTimeout(lost);
      cancelAnimationFrame(frame);
      intro.disconnect();
      watch.disconnect();
      size.disconnect();
      for (const [on_, type, handler, options] of listen) on_.removeEventListener(type, handler, options);
      release();
      delete hero.dataset.flat;
      delete hero.dataset.veil;
      hero.removeAttribute("data-story");
      engine?.dispose();
    },
  };
}
