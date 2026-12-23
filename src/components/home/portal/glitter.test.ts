import { makeFlecks, place, pulse, stir, type Pointer, type Setting } from "./glitter";

const setting: Setting = { width: 1440, height: 900, bulb: { x: 1000, y: 460, size: 700 } };
const away: Pointer = { x: -999, y: -999, vx: 0, vy: 0, near: 0 };
const read = (out: Float32Array, i: number) => ({ x: out[i * 4], y: out[i * 4 + 1], size: out[i * 4 + 2], light: out[i * 4 + 3] });

describe("the glitter", () => {
  it("keeps the big flecks close around the bulb and the fine ones all over the screen", () => {
    const flecks = makeFlecks(160, 24), out = place(flecks, new Float32Array(184 * 4), setting, 0, 1);
    const all = flecks.map((f, i) => ({ f, ...read(out, i) }));
    const big = all.filter(a => a.f.ring), fine = all.filter(a => !a.f.ring);
    expect(Math.min(...big.map(a => a.f.size))).toBeGreaterThanOrEqual(Math.max(...fine.map(a => a.f.size)));
    for (const a of big) expect(Math.hypot(a.x - 1000, a.y - 460)).toBeLessThan(700);
    const corners = [[0, 0], [720, 0], [0, 450], [720, 450]].map(([x, y]) =>
      fine.filter(a => a.x >= x && a.x < x + 720 && a.y >= y && a.y < y + 450).length);
    for (const count of corners) expect(count).toBeGreaterThan(25);
  });

  it("never moves, swells or brightens in a jump, even past the pointer", () => {
    const flecks = makeFlecks(120, 20);
    let before: Float32Array = place(flecks, new Float32Array(140 * 4), setting, 0, 1).slice();
    let moved = 0, brighter = 0, smallest = 99;
    for (let n = 1; n < 600; n++) {
      const pointer: Pointer = { x: 200 + n * 1.6, y: 400 + 200 * Math.sin(n / 40), vx: 96, vy: 60, near: Math.min(1, n / 20) }; // it eases in, as on the page
      stir(flecks, before, pointer, 1 / 60);
      const now = place(flecks, new Float32Array(140 * 4), setting, n / 60, 1);
      for (let i = 0; i < 140; i++) {
        const a = read(before, i), b = read(now, i);
        moved = Math.max(moved, Math.hypot(b.x - a.x, b.y - a.y));
        brighter = Math.max(brighter, Math.abs(b.light - a.light));
        smallest = Math.min(smallest, b.size);
      }
      before = now;
    }
    expect(moved).toBeLessThan(6);
    expect(brighter).toBeLessThan(.09);
    expect(smallest).toBeGreaterThan(3.9);
  });

  it("pulses all the way in and out", () => {
    const [fleck] = makeFlecks(1, 0);
    const beats = Array.from({ length: 200 }, (_, i) => pulse(fleck, i / 200 * fleck.beat));
    expect(Math.min(...beats)).toBeLessThan(.01);
    expect(Math.max(...beats)).toBeGreaterThan(.99);
  });

  it("settles back home once the pointer has gone", () => {
    const flecks = makeFlecks(1, 0), out = place(flecks, new Float32Array(4), setting, 0, 1);
    stir(flecks, out, { x: out[0] + 20, y: out[1], vx: 0, vy: 0, near: 1 }, .3);
    expect(flecks[0].x).toBeLessThan(-1);
    for (let i = 0; i < 300; i++) stir(flecks, out, away, 1 / 60);
    expect(Math.hypot(flecks[0].x, flecks[0].y)).toBeLessThan(.05);
  });

  it("stays dim over the words", () => {
    const flecks = makeFlecks(200, 0), quiet = { left: 100, top: 200, right: 700, bottom: 700 };
    const plain = place(flecks, new Float32Array(800), setting, 2, 1).slice();
    const kept = place(flecks, new Float32Array(800), { ...setting, quiet }, 2, 1);
    flecks.forEach((_, i) => {
      const { x, y, light } = read(kept, i);
      if (x > 130 && x < 670 && y > 230 && y < 670) expect(light).toBeLessThan(read(plain, i).light * .11);
    });
  });

  it("dims evenly while the words arrive, with no fleck switching on or off", () => {
    const flecks = makeFlecks(200, 24), quiet = { left: 100, top: 200, right: 700, bottom: 700 };
    let before: Float32Array = place(flecks, new Float32Array(896), { ...setting, quiet, hush: 0 }, 2, 1).slice();
    for (let hush = .02; hush <= 1; hush += .02) {
      const now = place(flecks, new Float32Array(896), { ...setting, quiet, hush }, 2, 1);
      flecks.forEach((_, i) => expect(Math.abs(read(now, i).light - read(before, i).light)).toBeLessThan(.03));
      before = now;
    }
  });

  it("does not flash when the pointer is flicked across the screen", () => {
    const flecks = makeFlecks(200, 24);
    let before: Float32Array = place(flecks, new Float32Array(896), setting, 0, 1).slice();
    for (let n = 1; n < 40; n++) {
      stir(flecks, before, { x: 60 + n * 130, y: 450, vx: 900, vy: 0, near: 1 }, 1 / 60);
      const now = place(flecks, new Float32Array(896), setting, n / 60, 1);
      flecks.forEach((_, i) => expect(Math.abs(read(now, i).light - read(before, i).light)).toBeLessThan(.13));
      before = now;
    }
  });

  it("keeps the big flecks in the window and below the header on a phone", () => {
    const flecks = makeFlecks(0, 14), phone: Setting = { width: 390, height: 844, bulb: { x: 195, y: 250, size: 366 }, top: 66 };
    for (let t = 0; t < 30; t += .5) {
      const out = place(flecks, new Float32Array(56), phone, t, 1);
      flecks.forEach((_, i) => {
        const { x, y } = read(out, i);
        expect(x).toBeGreaterThan(8);
        expect(x).toBeLessThan(382);
        expect(y).toBeGreaterThan(74);
      });
    }
  });
});
