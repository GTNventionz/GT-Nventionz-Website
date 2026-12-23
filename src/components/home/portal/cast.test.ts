import { CASTS, jawAt, lidAt, LOOP, mouthAt, track, type CastName } from "./cast";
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

  it("closes an eye fully and opens it again within a third of a second", () => {
    expect(lidAt(.99, [1])).toBe(0);
    expect(lidAt(1.11, [1])).toBe(1);
    expect(lidAt(1.33, [1])).toBe(0);
  });

  it("opens the lips to speak, works the jaw all the way, and rests them together", () => {
    const voice = { talks: [[1, 5]] as [number, number][], blinks: [] };
    expect(mouthAt(7, voice, 1)).toEqual({ open: 0, jaw: 0, closed: 1 });
    const spoken = Array.from({ length: 200 }, (_, i) => mouthAt(1.2 + i * .018, voice, 1));
    expect(Math.min(...spoken.map(s => s.open))).toBe(1);
    expect(Math.max(...spoken.map(s => s.jaw))).toBeGreaterThan(.7);
    expect(Math.min(...spoken.map(s => s.jaw))).toBeLessThan(.2);
  });

  it("never jitters: jaws and lids glide, and a mouth opens no faster than people speak", () => {
    for (const name of names) {
      let before = CASTS[name].act(0, calm).looks;
      for (let t = 1 / 60; t < LOOP; t += 1 / 60) {
        const { looks } = CASTS[name].act(t, calm);
        for (const who of Object.keys(looks)) for (const part of ["open", "closed", "jaw"] as const) {
          expect(Math.abs(looks[who][part] - before[who][part]), `${name} ${who} ${part} at ${t.toFixed(2)}`).toBeLessThan(.17);
        }
        before = looks;
      }
    }
    for (const seed of [1, 2, 3]) {
      let turns = 0;
      for (let t = 0, up = true; t < 10; t += .01) {
        const rising = jawAt(t + .01, seed) > jawAt(t, seed);
        if (rising !== up) { turns++; up = rising; }
      }
      expect(turns / 2 / 10, "syllables a second").toBeLessThan(4);
    }
  });

  it.each(names)("has one person talk at a time in the %s scene, until they all laugh together", name => {
    const together: number[] = [];
    for (let t = 0; t < LOOP; t += .05) {
      const { looks } = CASTS[name].act(t, calm);
      if (Object.values(looks).filter(({ open }) => open > .5).length > 1) together.push(t);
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
