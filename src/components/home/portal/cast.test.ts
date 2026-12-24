import { CASTS, jawAt, lidAt, LOOP, mouthAt, track, type CastName } from "./cast";
import { BUSINESS, FOUNDERS, TABLE } from "./cast-data";
import { bindSkin, type Point } from "./skin";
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

const conversations = { table: TABLE, founders: FOUNDERS, business: BUSINESS };
const scenes = Object.keys(conversations) as (keyof typeof conversations)[];
const frame = 1 / 60;

function partAt(name: CastName, who: string, part: string) {
  const { act, parts } = CASTS[name];
  const i = parts.findIndex(p => p.who === who && p.part === part);
  return (t: number) => act(t, calm).poses[i];
}

describe("the two halves of the conversation", () => {
  it.each(names)("joins every %s movement and expression at the same speed", name => {
    expect(LOOP).toBe(24);
    const { act } = CASTS[name];
    const values = (t: number) => {
      const { poses, looks } = act(t, calm);
      return [...poses.flatMap(p => [p.turn ?? 0, p.x ?? 0, p.y ?? 0, p.stretch ?? 0]),
        ...Object.values(looks).flatMap(m => [m.jaw, m.open, m.closed, m.lid])];
    };
    const h = .00001, left = values(LOOP - h), right = values(h), start = values(0);
    expect(values(LOOP)).toEqual(start);
    start.forEach((v, i) => expect((v - left[i]) / h).toBeCloseTo((right[i] - v) / h, 3));
    expect(values(12)).not.toEqual(start);
  });

  it.each(names)("carries speed through the %s keys and changes direction gently", name => {
    const { act, parts } = CASTS[name];
    const turns = Array.from({ length: LOOP * 60 }, (_, i) => act(i * frame, calm).poses.map(p => p.turn ?? 0));
    parts.forEach(({ who, part, track: keys }, i) => {
      const label = who + " " + part;
      const speed = turns.map((row, j) => row[i] - turns.at(j - 1)![i]);
      const changes = speed.map((v, j) => Math.abs(v - speed.at(j - 1)!));
      expect(Math.max(...changes), label).toBeLessThan(.08);
      if (!keys) return;
      const h = .0001, at = (t: number) => act(t, calm).poses[i].turn!;
      let stops = 0;
      keys.forEach(([t, v], j) => {
        if (Math.abs(at(t + h) - at(t - h)) / (2 * h) < .005) stops++;
        const before = keys.at(j - 1)![1], [end, after] = keys[(j + 1) % keys.length];
        if ((v - before) * (after - v) > 0) {
          expect(Math.abs(track(keys, t + h) - track(keys, t - h)) / (2 * h), label).toBeGreaterThan(.001);
        }
        for (let k = 0; k < 40; k++) {
          const value = track(keys, t + (end - t + (end < t ? LOOP : 0)) * k / 40);
          expect((value - v) * (value - after), label).toBeLessThan(1e-8);
        }
      });
      expect(stops, label).toBeLessThanOrEqual(4);
    });
  });

  it.each(names)("keeps %s within the turn limits even on the balconies", name => {
    const { act, parts } = CASTS[name];
    const limits: Record<string, number> = { body: 1.6, head: 4.5, hair: 2.5, earring: 2.5, phone: 3, tablet: 3 };
    const strengths = [1, ...CREW.groups.filter(g => g.cast === name).map(g => g.strength)];
    const peak = parts.map(() => 0);
    for (const strength of strengths) for (const y of [-1, 1]) for (let i = 0; i < LOOP * 60; i++) {
      act(i * frame, { x: y, y }, strength).poses.forEach(({ turn = 0 }, j) => {
        peak[j] = Math.max(peak[j], Math.abs(turn));
      });
    }
    parts.forEach(({ part, who }, j) => expect(peak[j], who + " " + part).toBeLessThanOrEqual(limits[part] ?? 6));
  });

  it.each(names)("lets the %s shoulders rise independently", name => {
    const bodies = CASTS[name].parts.filter(p => p.part === "body");
    const cycles = bodies.map(({ who }) => {
      const pose = partAt(name, who, "body");
      const heights = Array.from({ length: LOOP * 20 }, (_, i) => pose(i / 20).stretch!);
      const peaks = heights.flatMap((v, i) => v > heights.at(i - 1)! && v >= heights[(i + 1) % heights.length] ? [i / 20] : []);
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(.004);
      return peaks;
    });
    expect(new Set(cycles.map(peaks => peaks[0])).size).toBe(bodies.length);
  });

  it.each(scenes)("takes a breath before speaking and turns to each new speaker at %s", name => {
    const roles = conversations[name];
    const place = (who: string) => CASTS[name].parts.find(p => p.who === who && p.part === "head")!.pivot[0];
    for (const [who, role] of Object.entries(roles)) for (const [start] of role.talks) {
      const chest = partAt(name, who, "body");
      expect(chest(start).stretch!).toBeGreaterThan(chest(start - .85).stretch! + .002);
      expect(chest(start).stretch!).toBeGreaterThan(chest(start + .55).stretch!);
      for (const listener of Object.keys(roles).filter(id => id !== who)) {
        const side = Math.sign(place(who) - place(listener));
        for (const part of ["head", "body"]) {
          const pose = partAt(name, listener, part), before = pose(start).turn!;
          const turn = Array.from({ length: 42 }, (_, i) => side * (pose(start + (i + 1) * frame).turn! - before));
          expect(Math.max(...turn), listener + " " + part + " at " + start).toBeGreaterThan(part === "head" ? 1 : .25);
        }
      }
    }
  });

  it("lets the lead's hair catch up, pass her head and settle as she turns to the maker", () => {
    const head = partAt("table", "lead", "head"), hair = partAt("table", "lead", "hair");
    const start = TABLE.maker.talks[0][0];
    const lag = (t: number) => head(start + t).turn! - hair(start + t).turn!;
    expect(lag(.3)).toBeGreaterThan(.3);
    expect(lag(.6)).toBeLessThan(-.06);
    expect(Math.abs(lag(.86))).toBeLessThan(.04);
  });

  it("keeps the chin and knuckles together in the bent painting", () => {
    const contacts: Record<keyof typeof conversations, Point[]> = {
      table: [[1019, 190], [1017, 204], [1012, 185], [1007, 211]],
      founders: [[458, 634], [459, 656], [445, 635], [445, 664]],
      business: [[1025, 375], [1025, 403], [1014, 373], [1006, 401]],
    };
    for (const name of scenes) {
      const { parts, act } = CASTS[name];
      const rest = Float32Array.from(contacts[name].flat()), out = new Float32Array(rest.length);
      const bend = bindSkin(rest, parts);
      let drift = 0, travel = 0;
      const strengths = [1, ...CREW.groups.filter(g => g.cast === name).map(g => g.strength)];
      for (const strength of strengths) for (const y of [-1, 1]) for (let i = 0; i < LOOP * 60; i++) {
        bend(out, act(i * frame, { x: -y, y }, strength).poses);
        const delta = (j: number) => out[j] - rest[j];
        for (let j = 0; j < out.length; j += 4) {
          drift = Math.max(drift, Math.hypot(delta(j) - delta(j + 2), delta(j + 1) - delta(j + 3)));
          travel = Math.max(travel, Math.hypot(delta(j), delta(j + 1)));
        }
      }
      expect(travel, name).toBeGreaterThan(3);
      expect(drift, name).toBeLessThan(2);
    }
  });

  it("anchors the resting elbows and wrists and keeps the phone in the host's hands", () => {
    const rests: Record<keyof typeof conversations, Point[]> = {
      table: [[413, 421], [1080, 366], [1150, 442], [1122, 419], [581, 397]],
      founders: [[493, 893], [640, 884], [739, 878], [1230, 882]],
      business: [[923, 420], [935, 421], [838, 494], [839, 511]],
    };
    for (const name of scenes) {
      const { parts, act } = CASTS[name];
      const rest = Float32Array.from(rests[name].flat()), out = new Float32Array(rest.length);
      const bend = bindSkin(rest, parts);
      let most = 0;
      for (let i = 0; i < LOOP * 60; i++) {
        bend(out, act(i * frame, calm).poses);
        const delta = (j: number) => out[j] - rest[j];
        for (let j = 0; j < out.length; j += 2) {
          if (name === "business") {
            if (j % 4 === 0) most = Math.max(most, Math.hypot(delta(j) - delta(j + 2), delta(j + 1) - delta(j + 3)));
          } else most = Math.max(most, Math.hypot(delta(j), delta(j + 1)));
        }
      }
      expect(most, name).toBeLessThan(name === "business" ? 1 : .25);
    }
  });

  it("lands a nod on a stressed syllable of every line", () => {
    for (const name of scenes) for (const [who, role] of Object.entries(conversations[name])) {
      const head = partAt(name, who, "head");
      const jaw = (t: number) => CASTS[name].act(t, calm).looks[who].jaw;
      for (const [a, b] of role.talks) {
        let beat = false;
        for (let t = a + .15; t < b - .15; t += frame) {
          const open = jaw(t);
          if (open < .68 || open < jaw(t - frame) || open < jaw(t + frame)) continue;
          const down = (at: number) => role.faces * head(at).turn!;
          if (down(t) > Math.max(down(t - .18), down(t + .2)) + .25) beat = true;
        }
        expect(beat, who + " at " + a).toBe(true);
      }
    }
  });

  it("shifts weight on planted feet and follows the pointing arm", () => {
    const arm = partAt("creators", "pointer", "arm");
    for (const lift of [1, 9.4, 17.3]) {
      expect(arm(lift + 1).turn!).toBeLessThan(arm(lift).turn! - 3);
      for (const who of ["looker", "dreamer"]) {
        const head = partAt("creators", who, "head");
        expect(Math.abs(head(lift + .3).turn! - head(lift).turn!)).toBeLessThan(.2);
        expect(head(lift + 1.28).turn!).toBeGreaterThan(head(lift + .3).turn! + 1.25);
      }
    }
    const { act, parts } = CASTS.creators;
    const rest = Float32Array.from([778, 610, 491, 632, 190, 700, 778, 1390, 491, 1390, 190, 1390]);
    const bend = bindSkin(rest, parts), out = new Float32Array(rest.length);
    const shifts = Array.from({ length: LOOP * 10 }, (_, i) => {
      bend(out, act(i / 10, calm).poses);
      expect(out.slice(6)).toEqual(rest.slice(6));
      return [out[0], out[2], out[4]];
    });
    for (let j = 0; j < 3; j++) {
      const x = shifts.map(row => row[j]);
      expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(9);
      const reversals = x.flatMap((v, i) => (v - x.at(i - 1)!) * (x[(i + 1) % x.length] - v) < 0 ? [i] : []);
      expect(reversals.length).toBe(4);
      reversals.forEach((at, i) => {
        const seconds = ((at - reversals.at(i - 1)! + x.length) % x.length) / 10;
        expect(seconds).toBeGreaterThanOrEqual(4);
        expect(seconds).toBeLessThanOrEqual(7);
      });
    }
  });

  it("keeps each jaw within its approved speed, opening and syllable count", () => {
    // Largest frame change and opening at 60 fps, then peaks in two old loops.
    const limits: Record<string, Record<string, number[]>> = {
      table: { lead: [.146354, .9172, 30], maker: [.120187, .80346, 18], writer: [.149653, .87254, 12] },
      founders: { guide: [.146354, .9172, 32], elder: [.15323, .91426, 8], listener: [.126284, .90507, 18] },
      business: { host: [.146354, .9172, 22], owner: [.15323, .91426, 14], elder: [.126284, .90507, 16] },
    };
    for (const name of scenes) {
      const samples = Array.from({ length: LOOP * 60 }, (_, i) => CASTS[name].act(i * frame, calm).looks);
      for (const [who, [speed, opening, count]] of Object.entries(limits[name])) {
        const jaw = samples.map(looks => looks[who].jaw);
        const changes = jaw.map((v, i) => v - jaw.at(i - 1)!);
        expect(Math.max(...changes.map(Math.abs)), who).toBeLessThan(speed);
        expect(Math.max(...jaw), who).toBeLessThan(opening);
        expect(changes.filter((v, i) => v < 0 && changes.at(i - 1)! > 0).length, who).toBeLessThanOrEqual(count);
      }
    }
  });

  it("changes the lips only on a shut jaw and blinks separately, clear of the laugh", () => {
    const tenths = new Set<number>();
    for (const name of scenes) {
      const { act } = CASTS[name], roles = conversations[name];
      const laugh = Math.min(...Object.values(roles).map(r => r.laughs[0]));
      let before = act(-frame, calm).looks;
      const counts: Record<string, number> = {};
      let lid = 0, lips = 0;
      for (let i = 0; i < LOOP * 60; i++) {
        const { looks } = act(i * frame, calm);
        for (const [who, m] of Object.entries(looks)) {
          const was = before[who];
          lid = Math.max(lid, Math.abs(m.lid - was.lid));
          lips = Math.max(lips, Math.abs(m.open - was.open), Math.abs(m.closed - was.closed));
          if (m.jaw > 0) expect(m.open).toBe(1);
          if (!was.lid && m.lid > 0) {
            const tenth = Math.floor(i / 6);
            expect(tenths.has(tenth), name + " " + who + " at " + i * frame).toBe(false);
            tenths.add(tenth);
            counts[who] = (counts[who] ?? 0) + 1;
          }
          if (i * frame >= laugh && i * frame < laugh + .8) expect(m.lid).toBe(0);
        }
        before = looks;
      }
      expect(lid).toBeLessThan(.28);
      expect(lips).toBeLessThan(.157);
      for (const who of Object.keys(roles)) {
        expect(counts[who]).toBeGreaterThanOrEqual(4);
        expect(counts[who]).toBeLessThanOrEqual(8);
      }
    }
  });
});
