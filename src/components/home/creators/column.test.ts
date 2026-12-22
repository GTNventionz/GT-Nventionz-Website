import { describe, expect, it } from "vitest";
import { makeMotes, moteAt } from "./column";

describe("the light the bulb gives off", () => {
  const motes = makeMotes();
  const fromHeart = (p: { x: number; y: number }) => Math.hypot(p.x - .5, p.y - .45);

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
    expect(moteAt(m, 0, 0, 2)).not.toEqual(moteAt(m, 0, 0, 0));
  });

  it("gathers into the bulb at the invitation", () => {
    const m = motes[3];
    expect(fromHeart(moteAt(m, .4, 1))).toBeLessThan(fromHeart(moteAt(m, .4)));
  });
});
