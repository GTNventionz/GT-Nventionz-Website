import { blinkAt, CASTS, lipsAt, LOOP, track, type CastName } from "./cast";
import { CREW } from "./scenes";

const calm = { x: 0, y: 0 };
const names = Object.keys(CASTS) as CastName[];

describe("the people in the world", () => {
  it.each(names)("loops the %s scene without a jump", name => {
    const { act, parts } = CASTS[name];
    let before = act(0, calm);
    for (let t = 1 / 60; t <= LOOP + .5; t += 1 / 60) {
      const now = act(t, calm);
      now.poses.forEach((pose, i) => {
        const was = before.poses[i], quick = ["typing", "finger", "hand", "earring"].includes(parts[i].part) ? 1.3 : .45;
        expect(Math.abs((pose.turn ?? 0) - (was.turn ?? 0)), `${name} ${parts[i].who} ${parts[i].part} at ${t.toFixed(2)}`).toBeLessThan(quick);
        expect(Math.abs((pose.y ?? 0) - (was.y ?? 0))).toBeLessThan(.6);
      });
      before = now;
    }
  });

  it.each(names)("keeps every movement in the %s scene small enough not to tear the paint", name => {
    for (let t = 0; t < LOOP; t += .05) {
      for (const pose of CASTS[name].act(t, { x: 1, y: 1 }).poses) {
        expect(Math.abs(pose.turn ?? 0)).toBeLessThan(5);
        expect(Math.hypot(pose.x ?? 0, pose.y ?? 0)).toBeLessThan(8);
      }
    }
  });

  it("closes an eye fully and opens it again within a quarter of a second", () => {
    expect(blinkAt(.99, [1])).toBe(0);
    expect(blinkAt(1.09, [1])).toBe(1);
    expect(blinkAt(1.25, [1])).toBe(0);
  });

  it("moves lips only while someone talks or laughs", () => {
    const voice = { talks: [[1, 3]] as [number, number][], blinks: [] };
    expect(lipsAt(6, voice, 1)).toEqual({ talk: 0, rest: 1 });
    const spoken = Array.from({ length: 100 }, (_, i) => lipsAt(1.05 + i * .019, voice, 1));
    expect(Math.max(...spoken.map(s => s.talk))).toBeGreaterThan(.95);
    expect(Math.min(...spoken.map(s => s.talk))).toBeLessThan(.05);
    for (const { talk, rest } of spoken) expect(talk + rest).toBeLessThanOrEqual(1.0001);
  });

  it.each(names)("has one person talk at a time in the %s scene, until they all laugh together", name => {
    const together: number[] = [];
    for (let t = 0; t < LOOP; t += .05) {
      const { looks } = CASTS[name].act(t, calm);
      if (Object.values(looks).filter(({ talk }) => talk > .3).length > 1) together.push(t);
    }
    // One laugh, and no other moment.
    if (together.length) expect(together.at(-1)! - together[0]).toBeLessThan(2);
  });

  it("starts and ends every track in the same place", () => {
    for (const name of names) for (const { track: keys } of CASTS[name].parts) {
      if (!keys) continue;
      expect(track(keys, 0)).toBeCloseTo(track(keys, LOOP - 1e-6), 3);
      expect(keys.map(k => k[0])).toEqual([...keys.map(k => k[0])].sort((a, b) => a - b));
    }
  });

  it("moves the people on the balconies enough to see, and no further than the paint allows", () => {
    for (const { cast, box, strength } of CREW.groups) {
      let most = 0;
      for (let t = 0; t < LOOP; t += .05) for (const { turn = 0, x = 0, y = 0 } of CASTS[cast].act(t, { x: 1, y: 1 }, strength).poses) {
        expect(Math.abs(turn)).toBeLessThan(12);
        expect(Math.hypot(x, y)).toBeLessThan(18);
        most = Math.max(most, Math.abs(turn));
      }
      expect(most, `${cast} at ${box[0]} units wide`).toBeGreaterThan(4);
    }
  });
});
