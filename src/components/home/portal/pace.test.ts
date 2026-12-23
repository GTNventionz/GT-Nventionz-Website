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
  it("draws fewer pixels until a slow computer keeps up", () => {
    const { quality } = run(q => .04 * q * q);
    expect(quality).toBeLessThan(.85);
    expect(.04 * quality * quality).toBeLessThanOrEqual(.024);
  });
  it("gives the sharpness back when the screen itself only shows 30 a second", () => {
    expect(run(() => 1 / 30).quality).toBe(1);
  });
  it("ignores the gap after a hidden tab", () => {
    const pace = createPace();
    for (let i = 0; i < 200; i++) expect(pace.next(i % 10 ? 1 / 60 : 3)).toBe(1);
  });
});
