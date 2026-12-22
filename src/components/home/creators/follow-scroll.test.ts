import { describe, expect, it } from "vitest";
import { BEATS, restAt, springStep, STORY, storyAt } from "./follow-scroll";

function run(kick: number) {
  const dt = 1 / 60;
  let y = 0, v = 0, peak = 0;
  [y, v] = springStep(y, v, kick, dt);
  for (let i = 0; i < 120; i++) {
    [y, v] = springStep(y, v, 0, dt);
    if (Math.abs(y) > Math.abs(peak)) peak = y;
  }
  return { peak, rest: y };
}

describe("scroll-driven light drift", () => {
  it("lifts the lights when the page scrolls down and settles within two seconds", () => {
    const { peak, rest } = run(-40);
    expect(peak).toBeLessThan(-1);
    expect(Math.abs(rest)).toBeLessThan(.1);
  });

  it("mirrors the motion when the page scrolls up", () => {
    expect(run(40).peak).toBeCloseTo(-run(-40).peak, 6);
  });
});

describe("story position", () => {
  it("rests on each beat at its page link and moves forward only as the page scrolls", () => {
    BEATS.forEach((_, i) => expect(storyAt(restAt(i))).toBeCloseTo(i, 6));
    expect(storyAt(STORY)).toBe(BEATS.length - 1);
    let previous = -1;
    for (let s = 0; s <= STORY; s += .01) {
      const pos = storyAt(s);
      expect(pos).toBeGreaterThanOrEqual(previous);
      previous = pos;
    }
  });
});
