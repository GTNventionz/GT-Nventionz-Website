import { createPace } from "./pace";

// Draw for a while on a computer that takes `cost(quality)` seconds a frame.
function run(cost: (quality: number) => number, frames = 600) {
  const pace = createPace();
  let quality = 1, least = 1;
  for (let i = 0; i < frames; i++) { quality = pace.next(cost(quality)); least = Math.min(least, quality); }
  return { quality, least };
}

describe("the pace", () => {
  it("stays sharp on a computer that keeps up", () => {
    expect(run(() => 1 / 60)).toEqual({ quality: 1, least: 1 });
  });
  it("draws fewer pixels until a slow computer keeps up, but never so few that it looks soft", () => {
    const { quality } = run(q => .036 * q * q);
    expect(quality).toBeLessThan(.85);
    expect(.036 * quality * quality).toBeLessThanOrEqual(.024);
    expect(run(q => .09 * q * q).least).toBeGreaterThanOrEqual(.7);
  });
  it("gets sharp again once a busy computer is free", () => {
    const pace = createPace();
    let quality = 1;
    for (let i = 0; i < 300; i++) quality = pace.next(.04 * quality ** 2);
    expect(quality).toBeLessThan(1);
    for (let i = 0; i < 3000; i++) quality = pace.next(1 / 60);
    expect(quality).toBe(1);
  });
  it("gives the sharpness back when the screen itself only shows 30 a second", () => {
    expect(run(() => 1 / 30).quality).toBe(1);
  });
  it("still helps when a light scene is followed by a heavy one", () => {
    const pace = createPace();
    let quality = 1;
    for (let i = 0; i < 400; i++) quality = pace.next(.0134 + .0126 * quality ** 2);
    for (let i = 0; i < 800; i++) quality = pace.next(.017 + .02 * quality ** 2);
    expect(quality).toBeLessThan(1);
  });
  it("ignores the gap after a hidden tab", () => {
    const pace = createPace();
    for (let i = 0; i < 200; i++) expect(pace.next(i % 10 ? 1 / 60 : 3)).toBe(1);
  });
});
