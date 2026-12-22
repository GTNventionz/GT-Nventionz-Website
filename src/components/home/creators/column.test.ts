import { describe, expect, it } from "vitest";
import { makeMotes, moteAt } from "./column";

describe("the column of light", () => {
  const motes = makeMotes();

  it("keeps a fixed pool", () => {
    expect(motes).toHaveLength(120);
  });

  it("rises as the page scrolls down and sinks back exactly as it scrolls up", () => {
    for (const m of motes.slice(0, 20)) {
      const t = ((m.phase + 1.2 * m.rate) % 1);
      if (t < .05 || t > .95) continue; // about to wrap
      const here = moteAt(m, 1.2), down = moteAt(m, 1.21), back = moteAt(m, 1.2);
      expect(down.y).toBeLessThan(here.y);
      expect(back).toEqual(here);
    }
  });

  it("comes out of the bulb's rim and leaves past the top, so the stream never runs out", () => {
    for (const m of motes) {
      const born = moteAt(m, (1e-9 - m.phase) / m.rate);
      expect(born.alpha).toBeCloseTo(0, 4);
      expect(born.y).toBeCloseTo(m.from, 4);
      expect(moteAt(m, (1 - m.phase) / m.rate - 1e-6).y).toBeLessThan(-.4);
    }
  });

  it("gathers into the bulb at the invitation", () => {
    const m = motes[3];
    const free = moteAt(m, .4), held = moteAt(m, .4, 1);
    expect(Math.hypot(held.x - .5, held.y - .45)).toBeLessThan(Math.hypot(free.x - .5, free.y - .45));
    expect(held.alpha).toBeLessThan(free.alpha + 1e-9);
  });
});
