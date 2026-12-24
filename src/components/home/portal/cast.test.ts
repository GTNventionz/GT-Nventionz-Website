import { CASTS, jawAt, lidAt, LOOP, mouthAt, track, type CastName } from "./cast";
import { BUSINESS, FOUNDERS, TABLE } from "./cast-data";
import { bindSkin, distance, weight, type Point } from "./skin";
import { BUSINESS_FULL, CREW, FOUNDERS_FULL } from "./scenes";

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
    const place = (who: string) => CASTS[name].heads[who].at[0];
    for (const [who, role] of Object.entries(roles)) for (const [start, end] of role.talks) {
      const chest = partAt(name, who, "body");
      expect(chest(start).stretch!).toBeGreaterThan(chest(start - .85).stretch! + .002);
      expect(chest(start).stretch!).toBeGreaterThan(chest(start + .55).stretch!);
      for (const listener of Object.keys(roles).filter(id => id !== who)) {
        // A listener already facing the speaker can stay there and nod.
        const side = Math.sign(place(who) - place(listener)), t = Math.min(start + 1.45, end - .15);
        const head = partAt(name, listener, "head"), body = partAt(name, listener, "body");
        expect(side * head(t).turn!, listener + " at " + start).toBeGreaterThan(.7);
        expect(side * body(t).turn!, listener + " at " + start).toBeGreaterThan(.25);
      }
    }
  });

  it("lets the lead's hair catch up, pass her head and settle as she eases back after her line", () => {
    const head = partAt("table", "lead", "head"), hair = partAt("table", "lead", "hair");
    const start = TABLE.lead.talks[0][1] + .3;
    const lag = (t: number) => head(start + t).turn! - hair(start + t).turn!;
    expect(lag(.3)).toBeLessThan(-.13);
    expect(lag(.8)).toBeGreaterThan(.02);
    expect(Math.abs(lag(1.02))).toBeLessThan(.04);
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
      table: [[413, 421], [1080, 366], [1150, 442], [1122, 419], [581, 397], [1096, 349], [1060, 345]],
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
    const looker = partAt("creators", "looker", "head"), dreamer = partAt("creators", "dreamer", "head");
    expect(arm(2).turn!).toBeLessThan(arm(1).turn! - 3);
    for (const head of [looker, dreamer]) {
      expect(Math.abs(head(1.3).turn! - head(1).turn!)).toBeLessThan(.2);
      expect(head(2.28).turn!).toBeGreaterThan(head(1.3).turn! + 1.25);
    }
    expect(arm(10.5).turn! - arm(11.9).turn!).toBeCloseTo(3, 0);
    expect(Math.abs(looker(14).turn! - looker(10.5).turn!)).toBeLessThan(.2);
    expect(dreamer(14).turn! - dreamer(12.9).turn!).toBeGreaterThan(2);
    const wrist = partAt("creators", "pointer", "hand");
    expect(wrist(16.8).turn! - wrist(16.55).turn!).toBeGreaterThan(2);
    expect(looker(17.94).turn! - looker(17.12).turn!).toBeCloseTo(1.5, 0);
    expect(Math.abs(dreamer(17.94).turn! - dreamer(17.12).turn!)).toBeLessThan(.4);
    expect(dreamer(19).turn! - dreamer(18).turn!).toBeGreaterThan(2);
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
      const [a, b] = [[45, 140], [80, 205], [120, 225]][j];
      for (const start of [a, b]) {
        const step = Math.abs(x[start + 9] - x[start]);
        expect(step).toBeGreaterThanOrEqual(4);
        expect(step).toBeLessThanOrEqual(5);
      }
      x.forEach((v, i) => {
        if (i <= a || i > b + 9) expect(v).toBeCloseTo(x[0], 2);
        if (i >= a + 9 && i <= b) expect(v).toBeCloseTo(x[b], 2);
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

// Follow the hairline, glasses, bridge, tip, lips and chin in painting pixels.
const profiles: Record<keyof typeof conversations, Record<string, Point[]>> = {
  table: {
    lead: [[379, 106], [420, 80], [450, 90], [470, 120], [474, 152], [490, 174], [477, 181], [484, 193], [478, 203], [480, 218], [465, 225], [411, 205]],
    maker: [[1100, 78], [1050, 62], [1036, 90], [1022, 119], [1007, 116], [1012, 144], [1009, 155], [1017, 161], [1015, 174], [1008, 193], [1044, 207], [1108, 161]],
    writer: [[1218, 126], [1171, 115], [1131, 132], [1117, 165], [1114, 197], [1109, 222], [1122, 230], [1123, 240], [1132, 249], [1133, 262], [1145, 268], [1194, 250]],
  },
  founders: {
    guide: [[573, 579], [614, 533], [672, 531], [697, 548], [706, 597], [721, 621], [710, 627], [714, 643], [708, 654], [713, 670], [695, 679], [628, 660]],
    elder: [[337, 484], [395, 454], [444, 462], [451, 488], [446, 496], [465, 530], [474, 542], [472, 557], [486, 581], [472, 587], [470, 605], [468, 615], [475, 637], [444, 648], [368, 608]],
    listener: [[1237, 517], [1177, 483], [1103, 500], [1100, 532], [1092, 571], [1086, 601], [1097, 608], [1096, 623], [1101, 640], [1096, 657], [1105, 669], [1154, 664], [1206, 596]],
  },
  business: {
    host: [[554, 182], [600, 125], [674, 128], [692, 164], [726, 210], [732, 236], [743, 258], [738, 278], [746, 300], [742, 323], [750, 349], [735, 362], [686, 364], [597, 291]],
    owner: [[360, 240], [419, 199], [484, 215], [511, 240], [531, 288], [529, 320], [543, 350], [530, 356], [534, 378], [525, 393], [524, 417], [510, 427], [463, 423], [431, 353]],
    elder: [[1155, 183], [1100, 145], [1040, 149], [997, 183], [996, 209], [1008, 213], [990, 254], [981, 260], [985, 285], [978, 314], [983, 322], [996, 321], [1004, 338], [1008, 353], [998, 377], [1020, 398], [1080, 390], [1130, 298]],
  },
};

function sample(name: CastName, points: Point[]) {
  const { act, parts } = CASTS[name];
  const rest = Float32Array.from(points.flat()), out = rest.slice(), bend = bindSkin(rest, parts);
  return (t: number, look = calm, strength = 1) => bend(out, act(t, look, strength).poses);
}

function viewsFor(name: keyof typeof conversations) {
  const full = name === "business" ? BUSINESS_FULL : name === "founders" ? FOUNDERS_FULL : null;
  const balcony = CREW.groups.find(group => group.cast === name);
  const views = [{ scale: 1, offset: [0, 0], strength: 1 }];
  if (full && balcony) views.push({ ...full, strength: 1 }, { ...views[0], strength: balcony.strength });
  // The table has no balcony. Stress it at the stronger of the two settings.
  else views.push({ ...views[0], strength: Math.max(...CREW.groups.map(group => group.strength)) });
  return views;
}

// Sample the same 16 px triangles as the painting, including the phone crops.
function painted(name: CastName, points: Point[], { scale, offset: [ox, oy], strength }: ReturnType<typeof viewsFor>[number]) {
  const vertices: Point[] = [];
  const weights = points.map(([x, y]) => {
    const col = (x * scale + ox) / 16, row = (y * scale + oy) / 16;
    const i = Math.floor(col), j = Math.floor(row), u = col - i, v = row - j;
    const corner = (c: number, r: number): Point => [(16 * c - ox) / scale, (16 * r - oy) / scale];
    vertices.push(corner(i + 1, j), corner(i, j + 1), u + v <= 1 ? corner(i, j) : corner(i + 1, j + 1));
    return u + v <= 1 ? [u, v, 1 - u - v] : [1 - v, 1 - u, u + v - 1];
  });
  const at = sample(name, vertices), xy = new Float32Array(points.length * 2);
  return (t: number, look = calm) => {
    const grid = at(t, look, strength);
    weights.forEach(([a, b, c], k) => {
      for (let d = 0; d < 2; d++) {
        const p = k * 6 + d;
        xy[k * 2 + d] = a * grid[p] + b * grid[p + 2] + c * grid[p + 4];
      }
    });
    return xy;
  };
}

function distortion(name: keyof typeof conversations, points: Point[]) {
  const chords = points.flatMap(([x, y], i) => points.slice(0, i).map(([a, b], j) =>
    ({ i: i * 2, j: j * 2, square: (x - a) ** 2 + (y - b) ** 2 })));
  let worst = 0;
  for (const view of viewsFor(name)) {
    const at = painted(name, points, view);
    for (const look of [calm, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: -1, y: -1 }]) {
      for (let f = 0; f < LOOP * 60; f++) {
        const xy = at(f * frame, look);
        for (const { i, j, square } of chords) {
          const moved = (xy[i] - xy[j]) ** 2 + (xy[i + 1] - xy[j + 1]) ** 2;
          worst = Math.max(worst, Math.abs(Math.sqrt(moved / square) - 1));
        }
      }
    }
  }
  return worst;
}

describe("motion in the painting", () => {
  it.each(scenes)("carries each whole %s profile, even between landmarks", name => {
    for (const [who, points] of Object.entries(profiles[name])) {
      const head = CASTS[name].parts.find(p => p.who === who && p.part === "head")!;
      for (const [i, [x, y]] of points.entries()) {
        const [a, b] = points.at(i - 1)!;
        for (let f = 0; f <= 1; f += 1 / 64) {
          expect(weight(x + f * (a - x), y + f * (b - y), head), who + " near " + points[i]).toBe(1);
        }
      }
    }
  });

  it.each(scenes)("keeps %s faces in proportion through the whole loop", name => {
    for (const [who, points] of Object.entries(profiles[name])) {
      expect(distortion(name, [...points, ...CASTS[name].heads[who].bite]), who).toBeLessThan(.05);
    }
  });

  it("keeps the tablet and supporting hand rigid", () => {
    // The last full tablet cell ends just before the rim of the gold disc.
    const frame: Point[] = [[522, 280], [639, 266], [672, 368], [572, 399]];
    expect(distortion("table", [...frame, [541, 375], [648, 393], [560, 276], [605, 270], [665, 325]])).toBeLessThan(.001);
  });

  it("rarely starts all three business heads together", () => {
    const at = sample("business", [[633, 217], [465, 303], [1068, 250]]);
    const count = LOOP * 60, positions = Array.from({ length: count }, (_, i) => at(i * frame).slice());
    const starts = [0, 2, 4].map(j => {
      // Ignore breathing and count only turns sustained for a tenth of a second.
      const moving = positions.map((_, i) => Math.abs(positions[(i + 5) % count][j] - positions.at(i - 5)![j]) > 1.5);
      return moving.flatMap((v, i) => v && !moving.at(i - 1) && moving[(i + 6) % count] ? [i] : []);
    });
    for (const times of starts) {
      expect(times.length).toBeGreaterThanOrEqual(5);
      const shared = times.filter(i => starts.every(other => other.some(j => Math.min(Math.abs(i - j), count - Math.abs(i - j)) <= 18)));
      expect(shared.length).toBeLessThanOrEqual(3);
    }
  });

  it.each(scenes)("lets the %s speaker move before the word and the replies", name => {
    const roles = conversations[name];
    for (const [who, role] of Object.entries(roles)) for (const [start] of role.talks) {
      const onset = (person: string) => {
        const head = partAt(name, person, "head"), body = partAt(name, person, "body");
        const a = start - .41;
        for (let t = a + frame; t < start + 1; t += frame) {
          if (Math.abs(head(t).turn! - head(a).turn!) > .12 || Math.abs(body(t).turn! - body(a).turn!) > .05) return t;
        }
        return start + 1;
      };
      const first = onset(who), label = who + " at " + start;
      expect(first, label).toBeLessThan(start);
      for (const person of Object.keys(roles)) if (person !== who) expect(onset(person), label + " before " + person).toBeGreaterThan(first);
    }
  });

  it.each(scenes)("keeps a gesture alive in every 1.2 seconds of longer %s lines", name => {
    for (const [who, role] of Object.entries(conversations[name])) for (const [start, end] of role.talks) {
      if (end - start <= 2) continue;
      const { parts, act } = CASTS[name];
      const joints = parts.flatMap((p, i) => p.who === who && ["head", "palm", "hand"].includes(p.part) ? [i] : []);
      const poses = Array.from({ length: Math.floor((end - start) * 60) + 1 }, (_, i) => act(start + i * frame, calm).poses);
      for (let i = 0; i + 72 < poses.length; i++) {
        const ranges = joints.map(j => {
          const angles = poses.slice(i, i + 73).map(p => p[j].turn!);
          return Math.max(...angles) - Math.min(...angles);
        });
        // About a pixel at the chin, or two at the end of an open palm.
        expect(Math.max(...ranges), who + " at " + (start + i * frame)).toBeGreaterThan(joints.length > 1 ? .8 : .5);
      }
    }
  });

  it("beats with the open hands and dips the pointing hand", () => {
    const palm = partAt("table", "lead", "hand");
    for (const [t, degrees] of [[2.3, 1.8], [3.6, 1.2]]) {
      expect(palm(t - .25).turn! - palm(t).turn!).toBeCloseTo(degrees, 1);
    }
    const forearm = partAt("table", "lead", "arm"), fingers = partAt("table", "lead", "finger");
    expect(palm(19).turn! - palm(18.7).turn!).toBeCloseTo(4);
    expect(palm(19.5).turn!).toBeCloseTo(palm(18.7).turn!);
    expect(forearm(19.08).turn! - forearm(18.7).turn!).toBeCloseTo(1);
    expect(palm(19.08).turn! + fingers(19.08).turn!).toBeCloseTo(palm(19).turn!);
    expect(palm(19.5).turn! - palm(20.3).turn!).toBeCloseTo(3);
    expect(palm(21.4).turn!).toBeCloseTo(palm(20.3).turn!);
    const host = sample("business", [[698, 552]]), guide = sample("founders", [[920, 558]]);
    for (const t of [2.7, 3.9]) {
      const lift = host(t - .25)[1] - host(t)[1];
      expect(lift).toBeGreaterThan(4);
      expect(lift).toBeLessThan(5);
    }
    for (const t of [2.27, 3.64, 19.08, 20.3]) {
      const dip = guide(t)[1] - guide(t - .25)[1];
      expect(dip).toBeGreaterThan(3);
      expect(dip).toBeLessThan(4);
    }
  });

  it("passes the last look to the elder and lowers the phone across the join", () => {
    const owner = partAt("business", "owner", "head"), elder = partAt("business", "elder", "head");
    const phone = partAt("business", "host", "phone");
    expect(owner(22.15).turn! - owner(21.54).turn!).toBeGreaterThan(1.5);
    expect(elder(22.41).turn! - elder(22.8).turn!).toBeCloseTo(1.5);
    expect(phone(0).y! - phone(23).y!).toBeCloseTo(4);
    expect(phone(0).y! - phone(1.15).y!).toBeCloseTo(4);
  });

  it("lets shoulders follow the hips without taking the head with them", () => {
    const at = sample("creators", [[775, 390], [490, 320], [258, 375], [770, 340], [480, 250], [265, 321]]);
    for (const [j, first, second] of [[0, 4.5, 14], [2, 8, 20.5], [4, 12, 22.5]]) {
      for (const start of [first, second]) {
        const before = at(start).slice();
        expect(at(start + .15)[j]).toBeCloseTo(before[j], 2);
        const after = at(start + 1.05);
        const travel = Math.abs(after[j] - before[j]);
        expect(travel).toBeGreaterThanOrEqual(2);
        expect(travel).toBeLessThan(3);
        expect(Math.abs(after[j + 6] - before[j + 6])).toBeLessThan(2);
      }
    }
  });

  it("shifts only one pair of hips at a time", () => {
    const at = sample("creators", [[778, 610], [491, 632], [190, 700]]);
    let last = at(0).slice();
    for (let i = 1; i <= LOOP * 60; i++) {
      const xy = at(i * frame);
      expect([0, 2, 4].filter(j => Math.abs(xy[j] - last[j]) > .001).length).toBeLessThanOrEqual(1);
      last = xy.slice();
    }
  });

  it("holds the width of hanging sleeves at shoulder, elbow and cuff", () => {
    const sleeves = [[345, 379, 401], [326, 395, 536], [356, 390, 672], [615, 662, 392], [601, 668, 542],
      [613, 655, 671], [667, 720, 452], [670, 727, 565], [648, 679, 743], [251, 320, 543], [315, 362, 671]];
    const at = sample("creators", sleeves.flatMap(([l, r, y]): Point[] => [[l, y], [r, y]]));
    const widths = Array.from({ length: LOOP * 60 }, (_, i) => {
      const xy = at(i * frame);
      return sleeves.map((_, j) => xy[j * 4 + 2] - xy[j * 4]);
    });
    sleeves.forEach((sleeve, j) => {
      const span = widths.map(row => row[j]);
      expect(Math.max(...span) - Math.min(...span), String(sleeve)).toBeLessThanOrEqual(2);
    });
  });
});

// The original painted outlines include the ears and the back of the hair.
const outlines: typeof profiles = {
  table: {
    lead: [[300, 154], [323, 97], [384, 56], [461, 67], [515, 118], [519, 189], [499, 241], [445, 246], [415, 254], [384, 230], [330, 220]],
    maker: [[1001, 200], [988, 154], [991, 108], [1021, 53], [1075, 43], [1134, 63], [1154, 102], [1149, 120], [1124, 136], [1115, 154], [1109, 178], [1083, 202], [1052, 211], [1032, 199]],
    writer: [[1097, 230], [1103, 174], [1115, 143], [1144, 115], [1190, 102], [1232, 118], [1263, 111], [1298, 148], [1296, 186], [1272, 203], [1263, 222], [1229, 233], [1206, 251], [1183, 268], [1137, 273], [1120, 262], [1114, 246]],
  },
  founders: {
    guide: [[553, 614], [554, 558], [591, 524], [645, 515], [685, 530], [699, 551], [710, 575], [734, 609], [728, 671], [699, 686], [668, 684], [653, 707], [614, 696], [591, 671], [576, 640]],
    elder: [[492, 637], [495, 614], [501, 579], [482, 543], [465, 486], [445, 451], [384, 440], [307, 454], [266, 502], [270, 563], [300, 609], [346, 625], [399, 655], [445, 655]],
    listener: [[1082, 614], [1082, 573], [1091, 532], [1089, 486], [1152, 466], [1213, 473], [1256, 522], [1263, 563], [1244, 606], [1226, 628], [1213, 655], [1175, 673], [1137, 666], [1114, 676], [1084, 671], [1082, 640]],
  },
  business: {
    host: [[511, 220], [527, 148], [584, 105], [676, 102], [707, 154], [740, 205], [760, 256], [765, 333], [740, 369], [699, 365], [694, 384], [645, 396], [602, 364], [578, 319], [542, 287]],
    owner: [[312, 297], [319, 230], [376, 195], [430, 186], [488, 201], [519, 236], [541, 292], [551, 348], [538, 384], [528, 415], [499, 434], [461, 430], [449, 451], [402, 440], [373, 404], [346, 358]],
    elder: [[968, 317], [965, 256], [977, 184], [1021, 142], [1091, 130], [1163, 141], [1218, 198], [1246, 251], [1241, 317], [1209, 346], [1175, 356], [1129, 376], [1098, 396], [1068, 395], [1052, 387], [1014, 371], [995, 355], [988, 333]],
  },
};

// The two principal stretches of a grid triangle bound the change in
// length in every direction, even across a short ear.
function headStrain(name: keyof typeof conversations, outline: Point[]) {
  let worst = 0;
  for (const { scale, offset: [ox, oy], strength } of viewsFor(name)) {
    const step = 16 / scale, vertices: Point[] = [], indices = new Map<number, number>();
    const vertex = (c: number, r: number) => {
      const key = c + 128 * r;
      if (!indices.has(key)) {
        indices.set(key, vertices.length * 2);
        vertices.push([(16 * c - ox) / scale, (16 * r - oy) / scale]);
      }
      return indices.get(key)!;
    };
    const triangles: number[][] = [];
    for (let r = 0; r <= 96; r++) for (let c = 0; c <= 96; c++) {
      const x = (16 * c - ox) / scale, y = (16 * r - oy) / scale;
      const gap = distance(x, y, outline);
      if (gap > step * Math.SQRT2) continue;
      for (const sign of [-1, 1]) {
        const d = step * sign;
        // Clip each outline segment to the three sides of the triangle.
        if (gap > 0 && !outline.some(([a, b], k) => {
          const [u, v] = outline.at(k - 1)!;
          let lo = 0, hi = 1;
          for (const [start, end] of [[a - x, u - x], [b - y, v - y], [x + y + d - a - b, x + y + d - u - v]]) {
            if (start * sign < 0 && end * sign < 0) return false;
            if (start * sign < 0) lo = Math.max(lo, start / (start - end));
            if (end * sign < 0) hi = Math.min(hi, start / (start - end));
          }
          return lo <= hi;
        })) continue;
        triangles.push([vertex(c, r), vertex(c + sign, r), vertex(c, r + sign)]);
      }
    }
    const at = sample(name, vertices);
    for (const look of [calm, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: -1, y: -1 }]) {
      for (let i = 0; i < LOOP * 60; i++) {
        const xy = at(i * frame, look, strength);
        for (const [a, b, c] of triangles) {
          const u = xy[b] - xy[a], v = xy[b + 1] - xy[a + 1], x = xy[c] - xy[a], y = xy[c + 1] - xy[a + 1];
          const mean = Math.sqrt((u + y) ** 2 + (v - x) ** 2) / (2 * step);
          const spread = Math.sqrt((u - y) ** 2 + (v + x) ** 2) / (2 * step);
          worst = Math.max(worst, Math.abs(mean - 1) + spread);
        }
      }
    }
  }
  return worst;
}

describe("the whole painting", () => {
  for (const name of scenes) for (const [who, outline] of Object.entries(outlines[name])) {
    it(`keeps lengths throughout the ${name} ${who}'s head within 3%`, () => {
      expect(headStrain(name, outline)).toBeLessThan(.03);
    });
  }

  it.each(scenes)("closes straight into the matching smile after every %s laugh", name => {
    for (const [who, { laughs: [, end] }] of Object.entries(conversations[name])) {
      for (let t = end; t < end + 1; t += frame) {
        const { closed, open } = CASTS[name].act(t, calm).looks[who];
        expect(closed, who).toBeCloseTo(1 - open, 6);
        if (t >= end + .16 && t < end + .6) expect(closed).toBe(1);
      }
    }
  });

  it.each(["table", "founders"] as const)("separates the %s returns after each line", name => {
    const roles = conversations[name];
    const starts = Object.keys(roles).flatMap(who => {
      const head = partAt(name, who, "head"), body = partAt(name, who, "body");
      const angle = Array.from({ length: LOOP * 60 }, (_, i) => head(i * frame).turn! + body(i * frame).turn!);
      const back = angle.map((v, i) => Math.abs(v) - Math.abs(angle[(i + 1) % angle.length]) > 1.2 * frame);
      return back.flatMap((v, i) => v && !back.at(i - 1) && back[(i + 6) % angle.length] ? [{ who, t: i * frame }] : []);
    });
    for (const role of Object.values(roles)) for (const [, end] of role.talks) {
      const near = starts.filter(({ t }) => t > end - .6 && t < end + .95);
      for (const a of near) for (const b of near) if (a.who !== b.who) {
        expect(Math.abs(a.t - b.t), JSON.stringify([a, b])).toBeGreaterThanOrEqual(.25 - 1e-8);
      }
    }
  });

  it.each(scenes)("lifts the %s shoulders, turns the head, then parts the lips", name => {
    for (const [who, role] of Object.entries(conversations[name])) for (const [start] of role.talks) {
      const head = partAt(name, who, "head"), body = partAt(name, who, "body");
      const height = CASTS[name].parts.find(p => p.who === who && p.part === "body")!.pivot[1]
        - CASTS[name].parts.find(p => p.who === who && p.part === "head")!.pivot[1];
      const label = who + " at " + start, lip = start - .16;
      const onset = (pose: typeof head, speed: number) => {
        for (let t = lip - .46; t < lip; t += frame) {
          if (Math.abs(pose(t + frame).turn! - pose(t).turn!) > speed * frame) return t;
        }
        return lip;
      };
      const chest = onset(body, .35), turn = onset(head, 1.2);
      expect(turn - chest, label).toBeGreaterThan(.04);
      expect(turn - chest, label).toBeLessThan(.17);
      expect(lip - turn, label).toBeGreaterThan(.15);
      expect(lip - turn, label).toBeLessThan(.32);
      const lift = (body(lip).stretch! - body(lip - .36).stretch!) * height;
      expect(lift, label).toBeGreaterThanOrEqual(1.5);
      expect(lift, label).toBeLessThanOrEqual(2);
      expect(CASTS[name].act(lip, calm).looks[who].open).toBeCloseTo(0);
      expect(CASTS[name].act(lip + frame, calm).looks[who].open).toBeGreaterThan(0);
    }
  });

  it("rests the lead's palm while the writer takes two notes and the maker nods", () => {
    const arm = partAt("table", "lead", "arm"), pen = partAt("table", "writer", "pen");
    const writer = partAt("table", "writer", "head"), maker = partAt("table", "maker", "head");
    expect(writer(22.2).turn! - writer(22.64).turn!).toBeCloseTo(2);
    expect(pen(22.68).turn!).toBeCloseTo(1);
    expect(pen(22.9).turn!).toBe(0);
    expect(pen(23.09).turn!).toBeCloseTo(1);
    expect(maker(22.77).turn! - maker(23.1).turn!).toBeCloseTo(1, 1);
    expect(arm(0).y! - arm(22.6).y!).toBeCloseTo(2.6);
    expect(arm(.5).y! - arm(.92).y!).toBeCloseTo(2.6);
  });

  it("passes the early nods between the owner and the elder", () => {
    const owner = partAt("business", "owner", "head"), elder = partAt("business", "elder", "head");
    expect(owner(3.1).turn! - owner(2.78).turn!).toBeCloseTo(1.5);
    expect(elder(3.47).turn! - elder(3.8).turn!).toBeCloseTo(1);
    expect(owner(4.4).turn! - owner(4.09).turn!).toBeCloseTo(.8);
  });

  it("keeps the guide's fingertip moving through pauses and laughter", () => {
    const tip = sample("founders", [[938, 529]]);
    const arm = partAt("founders", "guide", "arm");
    expect(arm(16.54).turn).toBeCloseTo(0);
    expect(arm(16.65).turn!).toBeLessThan(-.2);
    for (const [from, to, min] of [[4.6, 7.15, 2], [10.8, 13.4, 2], [21.5, 22.72, 4]]) {
      const drop = tip(to)[1] - tip(from)[1];
      expect(drop).toBeGreaterThan(min);
      expect(drop).toBeLessThan(min + 1);
    }
    expect(tip(22.72)[1] - tip(23.53)[1]).toBeGreaterThan(4);
    const heights = Array.from({ length: LOOP * 60 }, (_, i) => tip(i * frame)[1]);
    const loop = [...heights, ...heights];
    for (let i = 0; i < heights.length; i++) {
      const span = loop.slice(i, i + 151);
      expect(Math.max(...span) - Math.min(...span), String(i * frame)).toBeGreaterThan(.3);
    }
  });

  it.each(["table", "founders"] as const)("leaves the %s props in place", name => {
    const points: Point[] = name === "table" ? [
      [686, 390], [692, 379], [700, 400], [755, 370], [810, 386], [650, 418], [674, 410], [696, 420],
      [630, 435], [664, 463], [480, 422], [548, 413], [590, 420], [614, 421], [608, 456], [988, 333],
    ] : [
      [497, 265], [660, 300], [720, 440], [845, 469], [890, 420], [910, 441], [948, 444], [970, 392],
      [995, 435], [1020, 479], [1038, 512], [1038, 565], [1000, 578], [971, 499], [991, 627],
    ];
    const direct = sample(name, points);
    for (const view of viewsFor(name)) {
      const rendered = painted(name, points, view);
      let most = 0;
      for (let i = 0; i < LOOP * 60; i++) {
        for (const xy of [direct(i * frame, calm, view.strength), rendered(i * frame)]) {
          points.forEach(([x, y], j) => { most = Math.max(most, Math.hypot(xy[j * 2] - x, xy[j * 2 + 1] - y)); });
        }
      }
      expect(most).toBeLessThan(.2);
    }
  });
});
