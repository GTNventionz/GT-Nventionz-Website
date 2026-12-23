import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeMotes, moteAt, REACH, startColumn } from "./column";

describe("the light the bulb gives off", () => {
  const motes = makeMotes();

  it("keeps a fixed pool", () => {
    expect(motes).toHaveLength(200);
  });

  it("spreads out in every direction around the bulb, mostly upward", () => {
    const left = motes.filter(m => m.dx < -.3).length, right = motes.filter(m => m.dx > .3).length;
    const up = motes.filter(m => m.dy < 0).length;
    expect(Math.min(left, right) / Math.max(left, right)).toBeGreaterThan(.6);
    expect(up / motes.length).toBeGreaterThan(.75);
  });

  it("moves outward as the page scrolls down and back in exactly as it scrolls up", () => {
    for (const m of motes.slice(0, 20)) {
      const t = (m.phase + 1.2 * m.rate) % 1;
      if (t < .05 || t > .95) continue; // about to wrap
      const here = moteAt(m, 1.2), on = moteAt(m, 1.21), back = moteAt(m, 1.2);
      expect(Math.hypot(on.x - m.ox, on.y - m.oy)).toBeGreaterThan(Math.hypot(here.x - m.ox, here.y - m.oy) - .02);
      expect(back).toEqual(here);
    }
  });

  it("starts behind the glass, unseen, so the supply never runs out", () => {
    for (const m of motes) {
      const born = moteAt(m, (1e-9 - m.phase) / m.rate);
      expect(born.alpha).toBeCloseTo(0, 4);
    }
  });

  it("floats on its own when the page is still", () => {
    const m = motes[5];
    expect(moteAt(m, 0, 2)).not.toEqual(moteAt(m, 0, 0));
  });
});

// The opening, a frame at a time: the bulb lights up in the middle of the window,
// then slides to the right as the words appear on the left.
describe("the lights through the opening", () => {
  const SIZE = 800, WIDE = SIZE * (1 + REACH.left + REACH.right), TALL = SIZE * (1 + REACH.top + REACH.bottom);
  const MIDDLE = 960 - WIDE / 2, REST = 1374 - WIDE / 2, WORDS = { left: 160, right: 583, top: 300, bottom: 700 };
  const Observer = window.ResizeObserver;
  afterEach(() => { vi.unstubAllGlobals(); window.ResizeObserver = Observer; });

  function film() {
    let left = MIDDLE, opening = true, next: FrameRequestCallback | undefined, now = 0, resized = () => {};
    let drawn: { x: number; r: number; alpha: number }[] = [];
    const context = {
      globalAlpha: 1, globalCompositeOperation: "", setTransform() {}, clearRect() {}, fill() {},
      drawImage(_: unknown, x: number, _y: number, w: number) { drawn.push({ x: x + w / 2, r: w / 2, alpha: this.globalAlpha }); },
    };
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { next = f; return 1; });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal("devicePixelRatio", 1);
    window.ResizeObserver = class { constructor(f: () => void) { resized = f; } observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
    const canvas = document.createElement("canvas"), words = document.createElement("div");
    Object.defineProperties(canvas, { clientWidth: { value: WIDE }, clientHeight: { value: TALL }, getContext: { value: () => context } });
    canvas.style.setProperty("--travel", `${MIDDLE - REST}px`);
    const stage = document.createElement("div");
    stage.append(words);
    stage.getBoundingClientRect = () => new DOMRect(0, 0, 1920, 900);
    canvas.getBoundingClientRect = () => new DOMRect(left, 0, WIDE, TALL);
    words.getBoundingClientRect = () => new DOMRect(WORDS.left, WORDS.top, WORDS.right - WORDS.left, WORDS.bottom - WORDS.top);
    const column = startColumn(canvas, () => true, words, () => opening);
    resized();
    const motes = makeMotes();
    return {
      // How bright each light is drawn now, how bright it is on its own, and where it is in the window.
      frame(at = left, stillOpening = opening) {
        left = at; opening = stillOpening; drawn = []; now += 1000 / 60; next!(now);
        return motes.map(m => {
          const { x, alpha } = moteAt(m, 0, column.time()), px = (x + REACH.left) * SIZE;
          return { shown: drawn.find(d => Math.abs(d.x - px) < 1e-6)?.alpha ?? 0, own: alpha, x: px + left, r: m.size * 3 };
        });
      },
      stop: () => column.dispose(),
    };
  }

  it("surrounds the bulb with light on both sides while there are no words yet", () => {
    const { frame, stop } = film();
    for (let i = 0; i < 30; i++) frame();
    const lit = frame().filter(m => m.own > .1), left = lit.filter(m => m.x < 960);
    expect(left.length).toBeGreaterThan(40);
    for (const m of lit) expect(m.shown).toBeCloseTo(m.own, 5);
    stop();
  });

  it("never lets a light blink out, jump in brightness or pop up on the way to its place", () => {
    const { frame, stop } = film();
    let before = frame();
    for (let i = 1; i < 240; i++) {
      const slid = Math.min(1, Math.max(0, (i - 60) / 48));
      const lights = frame(MIDDLE + (REST - MIDDLE) * slid * slid * (3 - 2 * slid), i < 60);
      lights.forEach((m, n) => {
        const share = (light: typeof m) => light.own < .02 ? 1 : light.shown / light.own;
        expect(Math.abs(m.shown - before[n].shown), `light ${n} at frame ${i}`).toBeLessThan(.12);
        // It may make way for the words, but it never dims and then comes back.
        expect(share(m), `light ${n} at frame ${i}`).toBeLessThan(share(before[n]) + .02);
      });
      before = lights;
    }
    // At rest each one is just as the world inside the bulb will go on drawing it.
    for (const m of before) {
      const clear = Math.min(1, Math.max(0, (m.x - m.r - WORDS.right) / (SIZE * .14)));
      expect(m.shown).toBeCloseTo(m.own < .01 ? 0 : m.own * clear, 1);
    }
    stop();
  });

  it("carries the opening's own lights along until the world takes over, and only then fades them", () => {
    const css = readFileSync("src/components/home/creators/creators.module.css", "utf8");
    const rules = [...css.matchAll(/([^{}]*\.aura\b[^{}]*)\{([^{}]*)\}/g)].map(([, on, what]) => ({ on: on.trim(), what }));
    // A fade never starts from a value an animation was holding: the lights would blink out.
    for (const { on, what } of rules) expect(what, on).not.toMatch(/animation:/);
    const dark = rules.filter(({ what }) => /opacity:\s*0\b/.test(what)).flatMap(({ on }) => on.split(","));
    expect(dark.length).toBeGreaterThan(0);
    for (const on of dark) expect(on).toMatch(/:not\(\[data-ready\]\)|\[data-portal\]|\[data-flat\]/);
  });
});
