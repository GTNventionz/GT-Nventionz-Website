import { describe, expect, it } from "vitest";
import { BEATS, leadInAt, momentsAt, restAt, springStep, STORY, storyAt } from "./follow-scroll";
import { hoverAt } from "./hover";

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
  it("moves from the first pixel of scroll, with no resting stretch", () => {
    expect(storyAt(.01)).toBeCloseTo(.01 / BEATS[0], 6);
    for (let s = .05; s < restAt(BEATS.length - 1); s += .05) {
      expect(storyAt(s + .01) - storyAt(s)).toBeGreaterThan(0);
    }
  });

  it("centres each beat at its page link and moves forward only as the page scrolls", () => {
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

describe("bulb and light moments", () => {
  const at = (i: number) => momentsAt(restAt(i));

  it("dims while waiting for an answer and brightens as the visitor chooses", () => {
    expect(at(0).light).toBe(1);
    expect(at(2).light).toBeLessThan(.8);
    expect(momentsAt(restAt(4) - .1).light).toBeGreaterThan(1.1);
  });

  it("swells once in the last beat and lets the lights go again before the stage lifts", () => {
    let peaks = 0, previous = 0, rising = false;
    for (let s = restAt(4); s <= STORY; s += .005) {
      const { swell } = momentsAt(s);
      if (swell < previous && rising) peaks++;
      rising = swell > previous;
      previous = swell;
    }
    expect(peaks).toBe(1);
    expect(momentsAt(STORY).swell).toBeCloseTo(0, 6);
    expect(momentsAt(STORY).lift).toBeCloseTo(0, 6);
  });

  it("is a function of the scroll position only, so scrolling back reverses it", () => {
    for (let s = 0; s <= STORY; s += .37) expect(momentsAt(s)).toEqual(momentsAt(s));
    expect(momentsAt(0)).toEqual({ light: 1, pull: 0, lift: 0, swell: 0 });
  });
});

describe("lead-in between beats", () => {
  it("lifts the leaving beat away top line first and brings the next in top line first", () => {
    expect(leadInAt(0, 0)).toBe(0);
    expect(leadInAt(-.5, 0)).toBeGreaterThan(leadInAt(-.5, 1));
    expect(leadInAt(.5, 0)).toBeLessThan(leadInAt(.5, 1));
  });

  it("leaves something fully readable half-way through", () => {
    expect(leadInAt(-.5, 1)).toBeLessThan(.1);
    expect(leadInAt(.5, 0)).toBeLessThan(.1);
  });
});

describe("the bulb's hover", () => {
  it("rests in place when rigid, whatever the moment in the hover", () => {
    for (const shape of [0, .3, 1]) expect(hoverAt(shape, 0, -12).y + 0).toBe(0);
  });

  it("rises up to the full lift on laptops, and sinks toward the pool on phones", () => {
    expect(hoverAt(1, 1, -12).y).toBe(-12);
    expect(hoverAt(1, 1, 6).y).toBe(6);
  });

  it("widens and softens the pool as the bulb rises, tightens it as it sinks", () => {
    const up = hoverAt(1, 1, -12), down = hoverAt(1, 1, 6), rest = hoverAt(0, 1, -12);
    expect(up.poolX).toBeGreaterThan(rest.poolX);
    expect(up.poolLight).toBeLessThan(rest.poolLight);
    expect(down.poolX).toBeLessThan(rest.poolX);
    expect(down.poolLight).toBeGreaterThan(rest.poolLight);
  });
});
