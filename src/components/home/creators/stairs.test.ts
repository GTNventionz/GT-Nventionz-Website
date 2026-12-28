import { createRequire } from "node:module";
import {
  bendWalker, createStairs, matchCoats, stairKeys, STAIR_LOOP, stairPose, traceWalkers, walkerLegs,
} from "./scene.mjs";
import { changes, cloth, flatChanges, frames, size } from "./walkers.mjs";
import { startStudio, type Walk } from "./studio";

type Pose = NonNullable<ReturnType<typeof stairPose>>;
type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const near = [399, 405.5, 412.5, 421, 429.5, 439, 448.5, 458.5, 469, 479.5, 490.5, 501.5, 513.5, 525.5, 537.5];
const far = [
  [313, 316, 319, 322, 324.5, 327.5, 331, 334, 337.5, 341, 345, 350],
  [311, 315.5, 319.3, 322.3, 325.5, 328.8, 332, 335.8, 339.8, 344, 349.5, 356.5, 363.8, 370.8, 378.5, 385.5],
];
const joints = (p: Pose) => [
  p.hip, p.chest, p.head, ...p.feet.flatMap(f => [f.hip, f.knee, f.ankle, f]),
  ...p.arms.flatMap(a => [a.shoulder, a.elbow, a.wrist]),
];

const upper = (p: Pose) => [p.hip, p.chest, p.head, ...p.arms.flatMap(a => [a.shoulder, a.elbow, a.wrist])];

const ids = [0, 1, 2, 3, 4, 5, 6];
const paces = [1.86, 1.61, 1.47, 1.29, 1.8, 1.64, 1.28];
const starts = [0, 7.15, 0, 8.12, 10.6, 18.2, .42];
type Joint = Pose["hip"] | Pose["feet"][number]["knee"];
const length = (a: Joint, b: Joint) => Math.hypot(a.X - b.X, .17 * (a.s - b.s), a.z - b.z);

// The head, the chest and both arms are in the open: clear of the pillar, the
// plant and the seated man, whatever the railing covers of the legs.
function inTheOpen(p: Pose, world: number) {
  if (p.crest !== null) return false;
  if (!p.far) return upper(p).every(q => q.x > (p.door ? 585 : 535) && q.x < 735);
  return p.feet.every(f => {
    if (f.x < 833) return f.y < 338;
    if (f.x < 848) return f.y < 338 + (f.x - 833) * .55;
    return world ? f.y < 380 : f.x < 867 && f.y < 346;
  });
}

describe.each([0, 1])("stair contacts in painting %i", world => {
  it.each([0, 4])("keeps the head falling steadily on every tread for walker %i", id => {
    let frames = 0, slowest = Infinity, fastest = 0;
    for (let frame = 0; frame < STAIR_LOOP * 30; frame++) {
      const a = stairPose(id, frame / 30, world), b = stairPose(id, (frame + 1) / 30, world);
      if (!a || !b || a.hip.s <= world || b.hip.s >= 11) continue; // the plaza's first step is a low one
      const fall = (b.head.y - a.head.y) / a.height;
      slowest = Math.min(slowest, fall);
      fastest = Math.max(fastest, fall);
      frames++;
    }
    expect(frames).toBeGreaterThanOrEqual(160);
    expect(slowest).toBeGreaterThanOrEqual(.0083);
    expect(fastest).toBeLessThanOrEqual(.025);
  });

  it.each(ids)("plants the shoes and bends both legs forward for walker %i", id => {
    const bottom = id === 0 || id === 4 ? 12 : 13; // they turn left on the twelfth tread
    const touched = new Set<number>();
    const planted = new Map<number, Point>();
    const landings: number[] = [];
    let slip = 0, miss = 0, support = 2, boneError = 0, backward = 0;
    let minHip = Infinity, maxHip = 0, sideways = 0, steps = 0;
    for (let frame = -1; frame <= STAIR_LOOP * 240; frame++) {
      const pose = stairPose(id, frame / 240, world);
      if (!pose) { planted.clear(); continue; }
      // The floor inside the arch lies lower in the plaza painting.
      const edges = pose.far ? far[world] : near.with(0, near[0] + 3.6 * world);
      const low = Math.max(...pose.feet.map(f => f.y));
      minHip = Math.min(minHip, (low - pose.hip.y) / pose.height);
      maxHip = Math.max(maxHip, (low - pose.hip.y) / pose.height);
      for (const foot of pose.feet) {
        const { side, hip, knee, ankle } = foot;
        boneError = Math.max(boneError, Math.abs(length(hip, knee) - .245), Math.abs(length(knee, ankle) - .246));
        const forward = (p: Joint) => (p.X - hip.X) * Math.sin(foot.turn) +
          (p.s - hip.s) * .17 * (pose.up ? -1 : 1) * Math.cos(foot.turn);
        backward = Math.max(backward, forward(ankle) * (hip.z - knee.z) - forward(knee) * (hip.z - ankle.z));
        // In a turn and across the landing the bend is visible in profile.
        if (hip.s > 0 && hip.s < (pose.far ? 15 : bottom) && (pose.far || Math.abs(foot.turn) < .3)) {
          const t = (knee.y - hip.y) / (ankle.y - hip.y);
          sideways = Math.max(sideways, Math.abs(knee.x - hip.x - (ankle.x - hip.x) * t) / pose.height);
          steps++;
        }
        if (!foot.planted) { planted.delete(side); continue; }
        const start = planted.get(side);
        if (start) slip = Math.max(slip, distance(start, foot));
        else {
          if (pose.beat > 1 && frame > 0) {
            expect(pose.beat % 1).toBeCloseTo(.42, 1);
            landings.push(frame / 240);
          }
          planted.set(side, foot);
        }
        if (foot.s < 0 || foot.s >= edges.length) continue;
        miss = Math.max(miss, Math.abs(edges[foot.s] - foot.y));
        touched.add(foot.s);
      }
      support = Math.min(support, planted.size);
    }
    expect(touched.size).toBe(id === 2 || id === 3 || id === 6 ? far[world].length : bottom + 1);
    expect(slip).toBe(0);
    expect(miss).toBeLessThan(.75);
    expect(support).toBeGreaterThanOrEqual(1);
    expect(boneError).toBeLessThan(1e-8);
    expect(backward).toBeLessThan(1e-8);
    expect(steps).toBeGreaterThan(1200);
    expect(minHip).toBeGreaterThanOrEqual(.46);
    expect(maxHip).toBeLessThanOrEqual(.54);
    expect(sideways).toBeLessThan(.07); // the knee leads a little on the last steps of a curve
    const intervals = landings.slice(1).map((t, i) => t - landings[i]).filter(dt => dt < 1);
    expect(intervals.length).toBeGreaterThan(12);
    const cadence = intervals.length / intervals.reduce((sum, dt) => sum + dt, 0);
    expect(cadence).toBeCloseTo(paces[id], 2);
  });

  it.each([0, 1, 4, 5])("balances walker %i over the landing feet", id => {
    let passes = 0, strikes = 0, drift = 0, bend = 0;
    for (let i = 0; i < STAIR_LOOP * 240; i++) {
      const p = stairPose(id, i / 240, world);
      if (!p) continue;
      const [a, b] = p.feet;
      if (a.floor !== b.floor) continue;
      if (a.planted && b.planted) {
        drift = Math.max(drift, Math.abs(p.hip.x - (a.x + b.x) / 2) / p.height);
        if (Math.min(a.pitch, b.pitch) < -.1) strikes++;
      } else if (Math.abs(a.x - b.x) < p.height * .06) {
        const { hip, knee, ankle } = a.planted ? a : b;
        drift = Math.max(drift, Math.abs(p.hip.x - ankle.x) / p.height);
        bend = Math.max(bend, Math.abs(knee.x - (hip.x + ankle.x) / 2) / p.height);
        passes++;
      }
    }
    expect(passes).toBeGreaterThan(30);
    expect(strikes).toBeGreaterThan(20);
    expect(drift).toBeLessThanOrEqual(.05);
    expect(bend).toBeLessThan(.045); // their strides on the flat are longer than on the stairs
  });

  it.each(ids)("keeps walker %i moving between footfalls", id => {
    let still = 0, longest = 0;
    let last = stairPose(id, -1 / 120, world);
    for (let i = 0; i < STAIR_LOOP * 120; i++) {
      const p = stairPose(id, i / 120, world);
      const slow = p && last && distance(p.head, last.head) * 120 < .06 * p.height;
      const level = p && p.feet.every(f => f.planted && f.y === p.feet[0].y);
      still = p && !p.door && p.crest === null && !level && slow ? still + 1 : 0;
      longest = Math.max(longest, still);
      last = p;
    }
    expect(longest / 120).toBeLessThanOrEqual(.1);
  });

  it("switches the pillar and crest clips only clear of the whole walker", () => {
    for (const id of ids) {
      let changes = 0, last = stairPose(id, -1 / 120, world);
      for (let i = 0; i < STAIR_LOOP * 120; i++) {
        const p = stairPose(id, i / 120, world);
        if (p && last && p.door !== last.door) {
          for (const q of [last, p]) {
            expect(joints(q).every(j => j.x - q.height * .085 > 585)).toBe(true);
            expect(q.feet.every(f => f.x - f.scale * (13 + 5 * f.lift) > 585)).toBe(true);
            expect(q.feet.every(f => f.floor + f.scale * 5 < 424)).toBe(true);
          }
          changes++;
        }
        if (p && last && (p.crest === null) !== (last.crest === null)) {
          const hedge = (p.crest ?? last.crest)! - 2;
          for (const q of [last, p]) {
            expect(joints(q).every(j => j.y + .05 * q.height < hedge)).toBe(true);
            expect(q.feet.every(f => f.floor + f.scale * (2.5 + 2 * f.lift) < hedge)).toBe(true);
          }
          changes++;
        }
        last = p;
      }
      expect(changes).toBe(1);
    }
  });

  it.each([false, true])("keeps somebody in the open and separates every pair (far %s)", far => {
    let closest = Infinity, clearance = Infinity, fewest = Infinity, most = 0, empty = 0;
    for (let i = 0; i < STAIR_LOOP * 240; i++) {
      const on = ids.map(id => stairPose(id, i / 240, world)).filter((p): p is Pose => p?.far === far);
      if (!on.some(p => inTheOpen(p, world))) empty++;
      fewest = Math.min(fewest, on.length);
      most = Math.max(most, on.length);
      // Behind the pillar or the plant they may pass at any distance.
      const seen = far ? on : on.filter(p => p.door ? p.hip.x > 578 : p.hip.x > 505 && p.hip.x < 740);
      for (let j = 0; j < seen.length; j++) for (const b of seen.slice(j + 1)) {
        const a = seen[j], height = Math.max(a.height, b.height);
        closest = Math.min(closest, Math.hypot(a.hip.x - b.hip.x, a.ground - b.ground) / height);
        // A head can pass close to another person's shoes on the diagonal flight.
        const other = joints(b);
        for (const point of joints(a)) for (const q of other) {
          clearance = Math.min(clearance, distance(point, q) / height);
        }
      }
    }
    expect(empty).toBe(0);
    // On the near stairs a fourth may still be passing behind the seated man.
    expect(most).toBeLessThanOrEqual(far ? 3 : 4);
    if (!far) {
      expect(fewest).toBeGreaterThanOrEqual(1);
      expect(most).toBe(4);
    }
    expect(closest).toBeGreaterThanOrEqual(.58); // shoulder to shoulder, a tread apart
    expect(clearance).toBeGreaterThan(.125);
  });

  it.each([false, true])("changes the spacing half a loop later (far %s)", far => {
    const on = (time: number) => ids.map(id => stairPose(id, time, world)).filter((p): p is Pose => p?.far === far);
    let same = 0, total = 0;
    for (let t = 0; t < STAIR_LOOP / 2; t += .25) {
      const later = on(t + STAIR_LOOP / 2);
      for (const p of on(t)) {
        total++;
        if (later.some(q => distance(p.hip, q.hip) < .3 * p.height)) same++;
      }
    }
    expect(same / total).toBeLessThanOrEqual(.41); // two in five stand where another person stood, never the same scene twice
  });

  it("keeps the head over the hips through the approach, turns and climb", () => {
    let lean = 0, landing = 0;
    for (const id of ids) for (let i = 0; i < STAIR_LOOP * 120; i++) {
      const p = stairPose(id, i / 120, world);
      if (!p) continue;
      const angle = Math.atan2(Math.abs(p.head.x - p.hip.x), p.hip.y - p.head.y) * 180 / Math.PI;
      lean = Math.max(lean, angle);
      if (!p.far && p.feet.every(f => f.s === p.hip.s)) landing = Math.max(landing, angle);
    }
    expect(lean).toBeLessThanOrEqual(8); // climbers lean the way they walk, so it shows from the side in a turn
    expect(landing).toBeLessThanOrEqual(4);
  });

  it("moves all joints continuously through changes of support, turns and the seam", () => {
    expect(STAIR_LOOP).toBe(20);
    let fastest = 0, turn = 0, growth = 0;
    for (const id of ids) {
      let last = stairPose(id, -1 / 120, world);
      for (let i = 0; i <= STAIR_LOOP * 120; i++) {
        const p = stairPose(id, i / 120, world);
        if (p && last) {
          const previous = joints(last);
          joints(p).forEach((joint, k) => { fastest = Math.max(fastest, distance(joint, previous[k]) / p.height); });
          turn = Math.max(turn, Math.abs(p.hip.turn - last.hip.turn), Math.abs(p.chest.turn - last.chest.turn),
            Math.abs(p.head.turn - last.head.turn), ...p.feet.map((f, k) => Math.abs(f.turn - last!.feet[k].turn)));
          growth = Math.max(growth, Math.abs(p.height - last.height) / p.height);
        } else if (p || last) {
          const pose = (p ?? last)!;
          const { head, height, crest } = pose;
          const top = head.y - .11 * height;
          if (!pose.far) {
            expect(head.x < 570 || (head.x > 755 && head.y > 440)).toBe(true);
          } else if (crest !== null) {
            expect(pose.hip.s).toBeLessThan(0);
            expect(top).toBeGreaterThan(crest);
          } else {
            expect(top).toBeGreaterThan(world ? 385 : 350);
            expect(joints(pose).every(q => q.x >= 855 && q.y >= 350)).toBe(true);
          }
        }
        last = p;
      }
      expect(last).toEqual(stairPose(id, 0, world));
    }
    expect(fastest).toBeLessThan(.02);
    expect(turn).toBeLessThan(.06);
    expect(growth).toBeLessThan(.01);
  });
});

// The four near walkers, each with the footfalls either side of a turn.
const turns = [[0, 1, 9], [4, 1, 9], [0, 15, 21], [4, 15, 21], [1, 5, 13], [5, 5, 13], [1, 19, 25], [5, 19, 25]];
it.each(turns)("leads the turn with the head for walker %i between steps %i and %i", (id, from, to) => {
  // Averaged over whole strides the shoulders' and hips' own swing cancels out.
  let head = 0, chest = 0, n = 0;
  const at = (beat: number) => stairPose(id, starts[id] + beat / paces[id])!;
  for (let beat = from; beat < to; beat += 1 / 60) {
    const p = at(beat);
    head += p.head.turn - p.hip.turn;
    chest += p.chest.turn - p.hip.turn;
    n++;
  }
  const turned = at(to).head.turn - at(from).head.turn, seconds = (to - from) / paces[id];
  expect(Math.abs(turned)).toBeGreaterThan(.7);
  // How long before the hips the head and the shoulders get there.
  const lead = (sum: number) => sum / n * seconds / turned;
  expect(lead(chest)).toBeGreaterThan(.03);
  expect(lead(head)).toBeGreaterThan(lead(chest) + .05);
  expect(lead(head)).toBeLessThan(.3);
});

it.each([0, 1, 4, 5])("never crosses the legs of walker %i or spins the shoulders", id => {
  let crossed = 0, fastest = 0, landings = 0;
  let last = stairPose(id, -1 / 240, 1);
  for (let i = 0; i < STAIR_LOOP * 240; i++) {
    const p = stairPose(id, i / 240, 1);
    if (p && last) {
      const [left, right] = p.feet, turn = (left.turn + right.turn) / 2;
      if (left.planted && right.planted && !last.feet.every(f => f.planted)) {
        // How far the landing shoe comes down on the wrong side of the standing one.
        const across = (right.X - left.X) * Math.cos(turn) - (p.up ? -1 : 1) * (right.s - left.s) * .17 * Math.sin(turn);
        crossed = Math.max(crossed, -across);
        landings++;
      }
      fastest = Math.max(fastest, Math.abs(p.chest.turn - last.chest.turn) * 240 * 180 / Math.PI);
    }
    last = p;
  }
  expect(landings).toBeGreaterThan(18);
  expect(crossed).toBeLessThan(.06); // was .07 to .14
  expect(fastest).toBeLessThan(140); // degrees a second, was over 260
});

it.each([3, 6])("keeps climber %i clear of the couple under the tree in the opening", id => {
  let samples = 0, gap = Infinity;
  for (let frame = 0; frame < STAIR_LOOP * 120; frame++) {
    const p = stairPose(id, frame / 120, 0);
    if (!p || p.head.y < 303 || p.head.y > 322) continue;
    gap = Math.min(gap, Math.abs(p.head.x - 848));
    samples++;
  }
  expect(samples).toBeGreaterThan(120);
  expect(gap).toBeGreaterThan(5);
});

it.each([1, 5])("keeps climber %i beside the painted man in the opening", id => {
  let samples = 0, right = 0;
  for (let i = 0; i < STAIR_LOOP * 240; i++) {
    const p = stairPose(id, i / 240, 0);
    if (!p || p.head.y < 360 || p.head.y > 400) continue;
    right = Math.max(right, p.head.x);
    samples++;
  }
  expect(samples).toBeGreaterThan(240);
  expect(right).toBeLessThanOrEqual(628 - 8);
});

// The other pairs never pass on the open flight.
it.each([[4, 1]])("offsets walkers %i and %i by half a step as they pass", (down, up) => {
  let gap = Infinity, offset = 0;
  for (let i = 0; i < STAIR_LOOP * 120; i++) {
    const a = stairPose(down, i / 120), b = stairPose(up, i / 120);
    if (!a || !b || a.door || b.door) continue;
    const d = Math.abs(a.ground - b.ground);
    if (d >= gap) continue;
    gap = d;
    offset = Math.abs(a.beat - b.beat) % 1;
  }
  expect(gap).toBeLessThan(.5);
  expect(Math.abs(offset - .5)).toBeLessThan(.1);
});

it.each(ids)("clears the next edge and transfers weight for walker %i", id => {
  for (const world of [0, 1]) {
    const time = Array.from({ length: STAIR_LOOP }, (_, t) => t).find(t => {
      const p = stairPose(id, t, world);
      return p && p.hip.s > 4 && p.hip.s < 9;
    })!;
    const pose = stairPose(id, time, world)!;
    const at = (beat: number) => stairPose(id, time + (beat - pose.beat % 1) / pose.pace, world)!;
    const contact = (beat: number) => at(beat).feet.find(f => f.planted)!;
    const free = (beat: number) => at(beat).feet.find(f => !f.planted)!;
    expect(contact(.2).side).toBe(-contact(1.2).side);
    const shoe = free(.94);
    expect(shoe.z + .095 * shoe.s).toBeCloseTo(.04, 2);
    expect(free(.54).pitch).toBeGreaterThan(.2);
    const lean = pose.chest.lean * 180 / Math.PI;
    if (pose.up) {
      expect(lean).toBeGreaterThanOrEqual(8);
      expect(lean).toBeLessThanOrEqual(12);
      expect(free(.2).z + .095 * free(.2).s).toBeGreaterThan(.05);
      expect(contact(.5).pitch).toBe(0);
      expect(shoe.pitch).toBeGreaterThan(0);
    } else {
      expect(lean).toBeLessThanOrEqual(0);
      expect(shoe.pitch).toBe(0);
    }

    // Check both legs, measuring the thigh in stair space and the rise in the picture.
    for (const step of [0, 1]) {
      const { hip, knee } = free(step + .4);
      const angle = Math.acos((hip.z - knee.z) / .245) * 180 / Math.PI;
      const y = (u: number) => at(step + u).hip.y;
      const rise = y(0) - y(1);
      const share = (y(.35) - y(.8)) / rise;
      if (pose.up) {
        expect(angle).toBeGreaterThanOrEqual(55);
        expect(angle).toBeLessThanOrEqual(65);
        expect(rise).toBeGreaterThan(0);
        expect(share).toBeGreaterThanOrEqual(.6);
      } else {
        expect(angle).toBeLessThan(55);
        expect(rise).toBeLessThan(0);
        expect(share).toBeLessThan(.6);
      }
    }
  }
});

type KeyPair = { a: number; b: number; mix: number };
const keysAt = (id: number, t: number): KeyPair => stairKeys(id, t, {});

it("keeps the same paintings on seeks, with room for each blend across the loop", () => {
  for (const id of ids) {
    const table = changes[id];
    expect(table[0][0]).toBe(0);
    for (let i = 1; i < table.length; i++) {
      const [time, key, fade] = table[i], [before, previous, tail] = table[i - 1];
      expect(key).not.toBe(previous);
      expect(time - before).toBeGreaterThanOrEqual(24);
      expect(time - before).toBeGreaterThanOrEqual(tail + fade);
      expect(fade).toBeGreaterThan(0);
    }
    const seen = new Set<number>();
    let error = 0;
    for (let i = 0; i < STAIR_LOOP * 120; i++) {
      const t = i / 120, pair = keysAt(id, t);
      keysAt(id, 17 - t);
      const again = keysAt(id, t - STAIR_LOOP);
      if (pair.a !== again.a || pair.b !== again.b) throw new Error(`Seek changed walker ${id} at ${t}`);
      error = Math.max(error, Math.abs(pair.mix - again.mix), -pair.mix, pair.mix - 1);
      if (stairPose(id, t, 1)) seen.add(pair.b);
    }
    expect(error).toBe(0);
    expect(seen).toEqual(new Set(table.map(row => row[1])));
  }
});

let sheet: Uint8Array;
beforeAll(async () => {
  // Use the WebP decoder already installed with Next.
  const fromNext = createRequire(createRequire(import.meta.url).resolve("next"));
  sheet = await fromNext("sharp")("public/world/walkers.webp").raw().toBuffer();
  traceWalkers(sheet);
});

// Check the actual indexed vertices sent to WebGL, including their locations
// in the sheet. Use scene pixels after perspective for both halves of a fade.
it.each([0, .5, 1])("pins painted soles and joints throughout the walk in painting %f", { timeout: 40_000 }, world => {
  let contact = 0, bend = 0, clear = 0, excess = 0, samples = 0, blends = 0;
  for (const id of ids) {
    const sources = frames[id].map((frame, n) => {
      const { first, vertices, indices } = bendWalker(stairPose(id, starts[id] + 5, 1)!, n);
      const used = new Set<number>(indices);
      const { at, o, s, j } = frame;
      const pins = Array.from({ length: 9 }, (_, i) => ({ x: i ? j[2 * i - 2] : 0, y: i ? j[2 * i - 1] : 0 })).map((joint, i) => {
        const index = first + i, offset = 4 * index;
        expect(used.has(index)).toBe(true);
        expect(vertices[offset + 2]).toBeCloseTo(at[0] + o[0] + joint.x * s, 3);
        expect(vertices[offset + 3]).toBeCloseTo(at[1] + o[1] + joint.y * s, 3);
        return offset;
      });
      return { turn: frame.turn, pins };
    });
    let last: Point[] | undefined, previous: Point[] | undefined;
    for (let i = -1; i <= STAIR_LOOP * 240; i++) {
      const t = i / 240, pose = stairPose(id, t, world);
      if (!pose) { last = previous = undefined; continue; }
      const { a, b, mix } = keysAt(id, t);
      const solved = joints(pose), painted = solved.map(() => ({ x: 0, y: 0 }));
      const next = bendWalker(pose, b), prev = a === b ? next : bendWalker(pose, a);
      if (a !== b) {
        blends++;
        matchCoats(prev, next, mix, pose);
      }
      for (const n of a === b ? [b] : [a, b]) {
        const { turn: facing, pins } = sources[n], { vertices, points } = n === b ? next : prev;
        const scale = pose.height / 60, weight = n === b ? mix : 1 - mix;
        const turn = Math.abs(pose.chest.turn - facing);
        bend = Math.max(bend, turn * 24 / Math.PI);
        for (let v = 0; v < points.length; v += 2) {
          const x = vertices[2 * v] - pose.hip.x - points[v] * scale;
          const y = vertices[2 * v + 1] - pose.hip.y - points[v + 1] * scale;
          bend = Math.max(bend, Math.sqrt(x * x + y * y) / scale);
          if (weight > .5) clear = Math.max(clear, Math.sqrt(x * x + y * y) / scale);
        }
        for (let j = 0; j < pins.length; j++) {
          const x = vertices[pins[j]], y = vertices[pins[j] + 1];
          const index = j < 3 ? j : j + 8;
          painted[index].x += weight * x;
          painted[index].y += weight * y;
        }
      }
      const { vertices, front } = walkerLegs(pose);
      for (let side = 0; side < 2; side++) {
        const foot = pose.feet[side], base = side === front ? 0 : vertices.length / 2;
        for (const [j, pin] of [1, 7, 16, 25].entries()) {
          const index = base + pin * 6;
          const point = painted[3 + side * 4 + j];
          point.x = vertices[index];
          point.y = vertices[index + 1];
          if (j === 3 && foot.planted) {
            contact = Math.max(contact, Math.hypot(point.x - foot.x, point.y - foot.floor));
            samples++;
          }
        }
      }
      if (last && previous) for (let j = 0; j < solved.length; j++) {
        excess = Math.max(excess, distance(painted[j], last[j]) - distance(solved[j], previous[j]));
      }
      last = painted;
      previous = solved;
    }
  }
  expect(samples).toBeGreaterThan(20000);
  expect(blends).toBeGreaterThan(5000);
  expect(contact).toBeLessThan(.5);
  // Of 60 to a body height. The further it bends, the less of it shows.
  expect(clear).toBeLessThan(7.5);
  expect(bend).toBeLessThan(9.5);
  expect(excess).toBeLessThan(.0002);
});

it("ships no painting that is never shown", () => {
  for (const id of ids) {
    const used = new Set([...changes[id], ...flatChanges[id]].map(row => row[1]));
    // One of them also lends the legs their cloth.
    const [x, y] = cloth[id][0];
    used.add(frames[id].findIndex(({ at }) => x >= at[0] && x < at[0] + at[2] && y >= at[1] && y < at[1] + at[3]));
    expect([...used].sort((a, b) => a - b)).toEqual(frames[id].map((_, n) => n));
  }
});

it("keeps no trousers in the paint of a turning coat, the legs are drawn on their own", () => {
  // Only the climbers lift a knee as high as the hem.
  for (const id of [1, 5]) frames[id].forEach(({ at: [left, top, w], s, o: [x, y], j }, n) => {
    const q = [{ x: 0, y: 0 }, ...Array.from({ length: 8 }, (_, i) => ({ x: j[2 * i], y: j[2 * i + 1] }))];
    const limbs = [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [1, 6], [6, 7], [7, 8]].map(([a, b]) => [q[a], q[b]]);
    let stray = 0;
    for (let v = 0; v < y + 2 * s; v++) for (let u = 0; u < w; u++) {
      if (sheet[4 * ((top + v) * size[0] + left + u) + 3] < 128) continue;
      const p = { x: (u + .5 - x) / s, y: (v + .5 - y) / s };
      if (p.y < -12) continue; // from the waist down
      stray = Math.max(stray, Math.min(...limbs.map(([a, b]) => {
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (distance(a, b) ** 2 || 1)));
        return distance(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
      })));
    }
    expect(stray, `walker ${id}, painting ${n}`).toBeLessThan(8.5); // two of them had a loose thigh at 12
  });
});

it("keeps the painted width perpendicular to each straight thigh and shin", () => {
  // Measure the actual opaque runs in the source, independently of the
  // mesh widths. Each cell represents 150 texels per body height.
  const widths = cloth.map(rows => rows.slice(0, 4).map(([x, y]) => {
    const opaque = (u: number) => sheet[4 * (y * size[0] + u) + 3] >= 128;
    let left = Math.floor(x), right = left;
    while (opaque(left - 1)) left--;
    while (opaque(right)) right++;
    return (right - left) * 60 / 150;
  }));
  let error = 0, width = 0;
  for (const id of ids) for (const world of [0, 1]) for (let frame = 0; frame < STAIR_LOOP * 60; frame++) {
    const p = stairPose(id, frame / 60, world);
    if (!p) continue;
    const { vertices, front } = walkerLegs(p);
    for (const side of [0, 1]) {
      const base = side === front ? 0 : vertices.length / 2;
      const { hip, knee, ankle } = p.feet[side];
      // Each triangle interpolates linearly. Check every cross section,
      // including both sides of the calf against the knee-to-cuff line.
      for (const [a, b, row, sample] of [
        [hip, knee, 3, 0], [hip, knee, 6, 1],
        [knee, ankle, 9, 1], [knee, ankle, 12, 2], [knee, ankle, 15, 3],
      ] as const) {
        const i = base + row * 6, scale = 60 / p.height;
        const dx = (b.x - a.x) / distance(a, b), dy = (b.y - a.y) / distance(a, b);
        const offset = (j: number) => scale * ((vertices[j] - a.x) * dy - (vertices[j + 1] - a.y) * dx);
        const painted = (offset(i + 12) - offset(i)) * (1 - .5 / 6);
        error = Math.max(error, Math.abs(offset(i + 6)));
        width = Math.max(width, Math.abs(painted / widths[id][sample] - 1));
        if (sample === 2) for (const edge of [i, i + 12]) {
          const line = .7 * offset(edge - 18) + .3 * offset(edge + 18);
          error = Math.max(error, Math.abs(offset(edge) - line) * (1 - .5 / 6));
        }
      }
    }
  }
  expect(error).toBeLessThan(.4);
  expect(width).toBeLessThan(.12);
});

// Rasterise each coat separately at 4x from the indexed UVs and the real
// sheet's alpha. Both paintings cover a single shared pair of legs.
const stride = 160;
function outline(p: Pose, mesh: ReturnType<typeof bendWalker> | ReturnType<typeof walkerLegs>, key = 0) {
  const [leftEdge, top, w] = frames[p.id][key].at;
  const { indices, vertices: v } = mesh;
  const step = "bottom" in mesh ? 4 : 6;
  const mask = new Uint8Array(stride * 320);
  const x = (i: number) => (v[i] - p.hip.x) * 240 / p.height + 79.5;
  const y = (i: number) => (v[i + 1] - p.hip.y) * 240 / p.height + 159.5;
  for (let j = 0; j < indices.length; j += 3) {
    const a = step * indices[j], b = step * indices[j + 1], c = step * indices[j + 2];
    const ax = x(a), ay = y(a), bx = x(b), by = y(b), cx = x(c), cy = y(c);
    const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!det) continue;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), right = Math.min(stride - 1, Math.max(ax, bx, cx));
    for (let r = Math.ceil(Math.min(ay, by, cy)); r <= Math.max(ay, by, cy); r++) {
      for (let l = left; l <= right; l++) {
        const s = ((l - ax) * (cy - ay) - (r - ay) * (cx - ax)) / det;
        const t = ((bx - ax) * (r - ay) - (by - ay) * (l - ax)) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        if (!("bottom" in mesh)) {
          const edge = (1 - s - t) * v[a + 4] + s * v[b + 4] + t * v[c + 4];
          if (Math.abs(edge) <= 1 - .5 / 6) mask[r * stride + l] = 1;
          continue;
        }
        let u = (1 - s - t) * v[a + 2] + s * v[b + 2] + t * v[c + 2] - .5;
        let h = (1 - s - t) * v[a + 3] + s * v[b + 3] + t * v[c + 3] - .5;
        if (u + .5 < leftEdge || u + .5 > leftEdge + w || h + .5 < top || h + .5 > mesh.bottom) continue;
        u = Math.max(leftEdge + .5, Math.min(leftEdge + w - 1.5, u));
        h = Math.max(top + .5, Math.min(mesh.bottom - 1.5, h));
        const k = 4 * (Math.floor(h) * size[0] + Math.floor(u)) + 3;
        const du = u % 1, dv = h % 1, next = k + 4 * size[0];
        const alpha = (1 - dv) * (sheet[k] * (1 - du) + sheet[k + 4] * du)
          + dv * (sheet[next] * (1 - du) + sheet[next + 4] * du);
        if (alpha >= 128) mask[r * stride + l] = 1;
      }
    }
  }
  return mask;
}

it("matches the two bent silhouettes within 2.25 px at every handover", { timeout: 40_000 }, () => {
  const offsets = [];
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    if (x * x + y * y <= 81) offsets.push(y * stride + x);
  }
  for (const id of ids) for (const world of [0, 1]) for (let j = 1; j < changes[id].length; j++) {
    const [tick, n] = changes[id][j], time = starts[id] + tick / 240;
    const pose = stairPose(id, time, world)!;
    const previous = changes[id][j - 1][1];
    const a = bendWalker(pose, previous), b = bendWalker(pose, n);
    matchCoats(a, b, .5, pose);
    const from = outline(pose, a, previous), to = outline(pose, b, n), legs = outline(pose, walkerLegs(pose));
    for (let k = 0; k < from.length; k++) {
      if (legs[k] || from[k] === to[k]) continue;
      const other = from[k] ? to : from;
      if (!offsets.some(d => other[k + d] || legs[k + d])) throw new Error(`Walker ${id} at ${time % 20}s, pixel ${k % stride},${Math.floor(k / stride)}`);
    }
  }
});

it("shares the late sheet, fades both views in and anchors the fallback during context loss", async () => {
  vi.resetModules();
  const scene = await vi.importActual<typeof import("./scene.mjs")>("./scene.mjs");
  const images: HTMLImageElement[] = [], draw = vi.fn(), triangles = vi.fn();
  const clock = vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal("Image", class {
    naturalWidth = 2048;
    naturalHeight = size[1];
    set src(url: string) {
      expect(url).toBe("/world/walkers.webp");
      images.push(this as unknown as HTMLImageElement);
    }
  });
  const gradient = () => ({ addColorStop() {} });
  const context = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient, drawImage: draw, globalAlpha: 1,
    getImageData: () => ({ data: sheet }),
  }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
  const layers: number[][] = [], blend = vi.fn();
  const surfaces: HTMLCanvasElement[] = [];
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement, type) {
    if (type !== "webgl2") return context;
    surfaces.push(this);
    return new Proxy({
      canvas: this, drawElements: triangles, getProgramParameter: () => true,
      ONE_MINUS_DST_ALPHA: 1, ONE: 2, blendFunc: blend,
      viewport() { layers.push([]); },
      uniform3f(_: unknown, opacity: number) { layers.at(-1)!.push(opacity); },
    }, {
      get: (target, key) => Reflect.get(target, key) ?? (() => {}),
    }) as unknown as WebGL2RenderingContext;
  });
  try {
    const rig = { art: new Image(), backdrop() {} };
    const opening = scene.createStairs(rig), world = scene.createStairs(rig, 3);
    const t = 3.75;
    expect(images).toHaveLength(1);
    opening(context, t, 0);
    world(context, t, 1);
    expect(draw).not.toHaveBeenCalled();
    images[0].onload!(new Event("load"));
    draw.mockClear();
    clock.mockReturnValue(160);
    opening(context, t, 0);
    expect(context.globalAlpha).toBeCloseTo(.5);
    clock.mockReturnValue(500);
    world(context, t, 1);
    expect(triangles).toHaveBeenCalled();
    expect(surfaces).toHaveLength(1);
    // Front-to-back coverage. At least one coat and the single pair of
    // legs must be fully opaque at every point through a painting change.
    expect(blend).toHaveBeenCalledWith(1, 2);
    for (let frame = 0; frame < 60 * STAIR_LOOP; frame++) world(context, frame / 60, 1);
    let transitions = 0;
    for (const layer of layers) {
      if (layer.pop() !== 1 || Math.max(...layer) !== 1) throw new Error("Uncovered body in a painting change");
      if (layer.length === 2) transitions++;
    }
    expect(transitions).toBeGreaterThan(1000);
    const [surface] = surfaces;
    expect(draw.mock.calls.some(([image, , , , height]) => image === surface && height === 92 * 4.5)).toBe(true);
    const lost = new Event("webglcontextlost", { cancelable: true });
    surface.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    triangles.mockClear();
    draw.mockClear();
    world(context, t, 1);
    expect(triangles).not.toHaveBeenCalled();
    const flat = draw.mock.calls.filter(([image]) => image === images[0]);
    const poses = [3, 6, 2, 1, 5, 0, 4].map(id => stairPose(id, t, 1)).filter((p): p is Pose => !!p);
    expect(flat).toHaveLength(poses.length);
    poses.forEach((p, i) => {
      const { a, b, mix } = stairKeys(p.id, t, {}, true);
      const { at, o, s, f } = frames[p.id][mix < .5 ? a : b];
      const side = p.feet[0].planted ? 0 : 1;
      const [, x, y, w, h, left, top, width, height] = flat[i];
      expect([x, y, w, h]).toEqual(at);
      expect(left + (o[0] + f[2 * side] * s) * width / w).toBeCloseTo(p.feet[side].x);
      expect(top + (o[1] + f[2 * side + 1] * s) * height / h).toBeCloseTo(p.feet[side].floor);
    });
    surface.dispatchEvent(new Event("webglcontextrestored"));
    world(context, t, 1);
    expect(triangles).toHaveBeenCalled();
  } finally {
    canvas.mockRestore();
    clock.mockRestore();
    vi.unstubAllGlobals();
  }
});

function withStairCanvas(
  world: number, patch: (x: number) => void, clip: (path?: string) => void,
  run: (paint: (time: number) => void) => void,
) {
  const gradient = () => ({ addColorStop() {} });
  const context = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
    clearRect: patch,
    clip(path?: { d: string }) { clip(path?.d); },
  }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
  vi.stubGlobal("Path2D", class { constructor(readonly d: string) {} });
  vi.stubGlobal("Image", class {
    naturalWidth = 2048;
    naturalHeight = size[1];
    onload?: () => void;
    set src(value: string) {
      expect(value).toBe("/world/walkers.webp");
      this.onload?.();
    }
  });
  const clock = vi.spyOn(performance, "now").mockReturnValue(0);
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(type => type === "2d" ? context : null);
  try {
    const paint = createStairs({ art: new Image(), backdrop() {} }, 1 + world);
    clock.mockReturnValue(500);
    run(t => paint(context, t, world));
  } finally {
    clock.mockRestore();
    canvas.mockRestore();
    vi.unstubAllGlobals();
  }
}

// What the clip of the lower flight lets through, from its outline and the
// gaps cut out of it. A curve counts as the line to its end.
function clipped(d: string) {
  const loops = d.split("M").slice(1).map(part => {
    const loop: Point[] = [];
    for (const [, kind, a, b, x, y] of `L${part}`.matchAll(/([LHVQ])([\d.]+)(?: ([\d.]+))?(?: ([\d.]+) ([\d.]+))?/g)) {
      const last = loop.at(-1)!;
      loop.push(kind === "H" ? { x: +a, y: last.y } : kind === "V" ? { x: last.x, y: +a }
        : kind === "Q" ? { x: +x, y: +y } : { x: +a, y: +b });
    }
    return loop;
  });
  return (p: Point) => {
    let inside = false;
    for (const loop of loops) loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length];
      if (a.y > p.y !== b.y > p.y && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) inside = !inside;
    });
    return inside;
  };
}

// People walk on behind the big plant in both paintings.
it.each([0, 1])("keeps every head in the open until the pot hides the walker in painting %i", world => {
  let mask = "";
  withStairCanvas(world, () => {}, d => { if (d?.includes("H739")) mask = d; }, paint => { paint(8.5); });
  const open = clipped(mask);
  // In the plaza the founder at the table sits in front: a shoulder reaches to
  // 504 at the floor, to 470 above it (measured in the page). Between that and
  // the chin the wall behind him shows, up to 446.
  const seen = (p: Point) => open(p) && !(world && (p.y > 465 ? p.x < 496 : p.x < 466 && p.x > 446));
  for (const id of [0, 4]) {
    let end: Pose | undefined, steps = 0, headless = 0;
    for (let frame = 0; frame < STAIR_LOOP * 60; frame++) {
      const p = stairPose(id, frame / 60, world);
      if (!p || p.door) continue;
      // The whole head, from the crown to the chin.
      const r = .05 * p.height, { x, y } = p.head;
      const head = [[0, -r], [0, 0], [0, r], [-r, 0], [r, 0]].every(([dx, dy]) => seen({ x: x + dx, y: y + dy }));
      if (head) steps++;
      else if (seen(p.chest) && seen(p.hip)) headless++;
      if (!stairPose(id, (frame + 1) / 60, world)) end = p;
    }
    expect(steps).toBeGreaterThan(360);
    expect(headless).toBeLessThan(9); // passing the pot's rim takes a tenth of a second; behind the leaves it was half
    // Nobody vanishes while a shoe, a hand or the head still shows.
    for (const point of [end!.head, end!.chest, ...end!.feet]) expect(seen(point), `${id} at ${point.x}, ${point.y}`).toBe(false);
  }
});

it("takes the plaza's far walker down behind the man with the phone, not between two faces", () => {
  let samples = 0, left = Infinity;
  for (let i = 0; i < STAIR_LOOP * 60; i++) {
    const p = stairPose(2, i / 60, 1);
    if (!p || p.head.y < 333) continue; // level with the top of his hair
    left = Math.min(left, ...joints(p).map(q => q.x));
    samples++;
  }
  expect(samples).toBeGreaterThan(200);
  expect(left).toBeGreaterThan(896); // the gap between the faces ends at 894, where his hair starts
});

it("draws the open far flight without the opening’s garden wall", () => {
  let farPatch = false, patches = 0, clips = 0;
  withStairCanvas(1, x => {
    farPatch = x > 784; // the near climbers come in as far as 782
    if (farPatch) patches++;
  }, () => { if (farPatch) clips++; }, paint => {
    for (let frame = 0; frame < STAIR_LOOP * 12; frame++) {
      const t = frame / 12;
      const far = ids.map(id => stairPose(id, t, 1)).filter((p): p is Pose => !!p?.far);
      patches = clips = 0;
      paint(t);
      expect(patches).toBe(far.length);
      expect(clips).toBe(far.filter(p => p.hip.s < 0).length);
    }
  });
});

const draw = vi.hoisted(() => vi.fn());
vi.mock("./scene.mjs", async original => ({
  ...await original<typeof import("./scene.mjs")>(),
  createScene: () => draw,
}));

async function withStudio(run: (studio: ReturnType<typeof startStudio>, tick: FrameRequestCallback, opening: () => Walk) => void) {
  let tick: FrameRequestCallback;
  draw.mockClear();
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => { tick = fn; return 1; });
  vi.stubGlobal("fetch", async () => new Response(new Blob()));
  vi.stubGlobal("Image", class { async decode() {} });
  vi.stubGlobal("URL", { createObjectURL: () => "blob:studio", revokeObjectURL() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
  const studio = startStudio(document.createElement("canvas"), document.createElementNS("http://www.w3.org/2000/svg", "path"),
    vi.fn(), vi.fn(), vi.fn());
  const opening = (): Walk => draw.mock.lastCall![3];
  try {
    await vi.waitFor(() => expect(draw).toHaveBeenCalled());
    for (let ms = 100; ms <= 2000; ms += 50) tick!(ms);
    run(studio, tick!, opening);
  } finally {
    studio.dispose();
    vi.unstubAllGlobals();
  }
}

it("follows the painting while the walkers are paused", () =>
  withStudio((studio, _, opening) => {
    studio.pause(true);
    const { time } = opening();
    for (const world of [.5, 1, .7, 0]) {
      const sample = studio.walkers(3000, world, true);
      expect(sample).toEqual({ time, world });
      if (world !== 1) expect(opening()).toBe(sample);
    }
  }));

it("excludes a pause with no portal frames from the walk clock", () =>
  withStudio((studio, tick, opening) => {
    const { time } = opening();
    expect(time).toBeGreaterThan(0);
    studio.pause(true);
    studio.pause(false);
    tick(12000);
    expect(opening().time).toBe(time);
    tick(12100);
    expect(opening().time - time).toBeCloseTo(.1, 1);
  }));

it("paints on one frame and hands the picture over on the next inside the glass", () =>
  withStudio((studio, tick, opening) => {
    tick(2050);
    let shown = studio.walkers(2050, .1, false, "copy");
    for (let ms = 2070, i = 0; ms < 2400; ms += 40, i++) {
      const paints = draw.mock.calls.length, blend = .1 + i * .08;
      tick(ms);
      expect(studio.walkers(ms, blend, false, "paint")).toBe(shown); // the copy still shows the last picture
      expect(draw.mock.calls.length).toBe(paints + 1);
      const fresh = opening();
      expect(fresh.world).toBe(blend);
      tick(ms + 20);
      expect(studio.walkers(ms + 20, blend + .04, false, "copy")).toBe(fresh);
      expect(draw.mock.calls.length).toBe(paints + 1);
      expect(fresh.time).toBeGreaterThanOrEqual(shown.time);
      shown = fresh;
    }
    // After a hitch the studio paints first. The world still shows what the bulb shows.
    tick(3000);
    expect(studio.walkers(3000, .8, false, "paint")).toBe(shown);
    // The studio paints by itself again as soon as the portal stops asking.
    const paints = draw.mock.calls.length;
    tick(3500);
    expect(draw.mock.calls.length).toBe(paints + 1);
  }));

it("uses the last painted pose going in and repaints on the first frame back", () =>
  withStudio((studio, tick, opening) => {
    const poses = ({ time, world }: Walk) => ids.map(id => stairPose(id, time, world));
    const before = opening().time;
    studio.skip();
    expect(opening().time).toBe(before);
    for (const ms of [2050, 2100, 2150]) {
      tick(ms);
      expect(poses(studio.walkers(ms, .5, false))).toEqual(poses(opening()));
    }
    expect(opening().time - before).toBeCloseTo(.15, 1);
    // The portal can also run before the studio on this frame.
    expect(studio.walkers(2200, .9, false)).toBe(opening());
    tick(2200);
    studio.pause(true);
    const inside = studio.walkers(2250, 1, false);
    const later = studio.walkers(13500, 1, false);
    expect(later.time - inside.time).toBeCloseTo(11.25, 1);
    expect(opening().time).toBeLessThan(later.time);
    const back = studio.walkers(13550, .8, false);
    expect(back.time).toBeGreaterThan(later.time);
    expect(poses(back)).toEqual(poses(opening()));
    studio.pause(false);
    tick(13600);
    expect(studio.walkers(13600, .2, false)).toBe(opening());
    expect(studio.walkers(13650, .2, true)).toBe(studio.walkers(15650, .2, true));
  }));
