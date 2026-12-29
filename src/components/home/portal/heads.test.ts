import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { CASTS, LOOP } from "./cast";
import { ARM, TAPS } from "./demo";
import { createFigures } from "./figures";
import type { Gl, Uniforms } from "./gl";
import { attachment, expression, mouths, opening, portrait } from "./heads";
import { BUSINESS_FULL, CREW, FOUNDERS_FULL, type Full } from "./scenes";
import { SHADERS } from "./shaders";
import { bindSkin, distance, grid, type Point } from "./skin";
import { clamp, mix, smooth } from "./timeline";

const fromNext = createRequire(createRequire(import.meta.url).resolve("next"));
const groups = ["table", "founders", "business"] as const;
type Group = typeof groups[number];
const frames = LOOP * 60;
const still = { x: 0, y: 0 };

// Recorded so that no movement changes by accident. Round away differences in Math.sin across engines.
const approved = {
  table: "18b44aaf98bb726e2da4cf47104993a1692a9e6ee855e436e9adf91b77b2467a",
  founders: "18480573dc327afc58e014a4483810dff07932fc2469b2422cd12eb2a6edb25c",
  business: "e07cf8b556d1576c399e514f86657820dc9b1711a927f015730cab86d30d2196",
};

it.each(groups)("keeps every %s gesture and head turn on its original frame", group => {
  const hash = createHash("sha256");
  for (let i = 0; i < frames; i++) {
    const { poses } = CASTS[group].act(i / 60, { x: .5, y: -.75 });
    hash.update(JSON.stringify(poses, (_, v) => typeof v === "number" ? Math.round(v * 1e7) : v));
  }
  expect(hash.digest("hex")).toBe(approved[group]);
});

// Run the fragment shader's scalar functions in jsdom, which has no WebGL.
function scalar(name: string) {
  const source = SHADERS.head[1].split(`float ${name}(`)[1];
  const [args, body] = source.split(") {", 2);
  const fn = new Function("mix", "smoothstep", "max", "clamp", ...args.replaceAll("float ", "").split(", "),
    body.split("}")[0].replaceAll("float ", "let "));
  const step = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
  return (...numbers: number[]): number => fn(mix, step, Math.max, clamp, ...numbers);
}

const coverage = scalar("lidCoverage"), lipShift = scalar("lipShift"), painted = scalar("painted"), give = scalar("give");
const curve = (h: ArrayLike<number>, t: number) => mix(h[0], h[2], t) + 4 * t * (1 - t) * (h[1] - (h[0] + h[2]) / 2);

it.each(groups)("slides each %s lash by the same fraction and leaves the lens and brow alone", group => {
  const cast = CASTS[group];
  for (const [who, head] of Object.entries(cast.heads)) {
    const { values, set } = expression(head), first = Object.values(head.gaze?.looks ?? {})[0];
    let error = 0, blinks = 0;
    for (let i = 0; i < frames; i++) {
      const { lid, jaw } = cast.act(i / 60, still).looks[who];
      set(jaw, lid);
      if (lid > 0 && lid < 1) blinks++;
      head.lids.forEach(({ upper, lash, ellipse: [cx, cy, rx, ry] }, j) => {
        const moving = values.edge.subarray(j * 3, j * 3 + 3);
        for (const t of [.25, .5, .75]) {
          const start = curve(first?.upper[j] ?? upper, t), end = curve(lash, t);
          const fraction = (curve(moving, t) - start) / (end - start);
          error = Math.max(error, Math.abs(fraction - lid));
          const x = mix(values.span[2 * j], values.span[2 * j + 1], t) + head.eyes[0];
          const dx = (x - cx) / rx;
          for (const sign of [-1, 1]) {
            const y = cy + sign * (ry * Math.sqrt(Math.max(0, 1 - dx * dx)) + .01);
            const r = dx * dx + ((y - cy) / ry) ** 2;
            if (coverage(r, y - head.eyes[1] - curve(moving, t), ry, lid)) throw Error(who + " leaked");
          }
        }
      });
    }
    expect(blinks, who).toBeGreaterThan(20);
    expect(error, who).toBeLessThan(.0001);
  }
  expect(coverage(0, 0, 7, 0)).toBe(0);
  expect(coverage(0, 0, 7, .01)).toBeLessThan(.01);
  expect(coverage(0, 0, 7, 1)).toBe(1);
  expect(coverage(0, 2, 7, .5)).toBe(0);
});

it.each(groups)("reveals one continuous %s opening and returns to base", group => {
  const cast = CASTS[group];
  for (const [who, head] of Object.entries(cast.heads)) {
    const { values, set } = expression(head);
    let previous = 0, step = 0, peak = 0;
    for (let i = 0; i <= 1000; i++) {
      set(i / 1000, 0);
      if (Math.max(...values.gap) < previous) throw Error(who + " reversed");
      step = Math.max(step, Math.max(...values.gap) - previous);
      previous = Math.max(...values.gap);
    }
    expect(step).toBeLessThan(.04);
    expect(opening(head, .48)).toBeCloseTo(Math.max(...head.talk.gap));
    expect(previous).toBeCloseTo(Math.max(...head.talk.gap) * 1.42);
    for (let i = 0; i < frames; i++) {
      const { jaw, lid } = cast.draw(i / 60, still, CREW.groups.find(g => g.cast === group)?.strength).looks[who];
      set(jaw, lid);
      if (!jaw && Math.max(...values.gap) !== 0) throw Error(who + " open at rest");
      peak = Math.max(peak, Math.max(...values.gap));
    }
    const width = CREW.groups.find(g => g.cast === group)?.box[0] ?? 560;
    expect(peak * width / 1536 * (844 / 941), who).toBeGreaterThan(1);
    set(0, 0);
    expect([Math.max(...values.gap), values.lid]).toEqual([0, 0]);
  }
  expect(SHADERS.head[1]).toContain("if (speaking > 0. && within(jaw))");
});

it.each(groups)("registers the resting and the talking %s painting at the same upper and lower edges", group => {
  for (const head of Object.values(CASTS[group].heads)) {
    const { values, set } = expression(head);
    for (let frame = 1; frame <= 100; frame++) {
      set(frame / 100, 0);
      for (const a of head.talk.gap) {
        const gap = a * Math.max(...values.gap) / Math.max(...head.talk.gap);
        for (const source of [0, a]) {
          expect(lipShift(0, gap, source)).toBeCloseTo(0);
          expect(gap + lipShift(gap, gap, source)).toBeCloseTo(source, 5);
        }
      }
    }
  }
});

// Samples at 240 Hz include the short syllables between the film frames.
it.each(groups)("gives every %s syllable a continuous rise and over three film frames at half height", group => {
  const cast = CASTS[group], rate = 240;
  const frames = Array.from({ length: LOOP * rate }, (_, i) => cast.draw(i / rate, still).looks);
  for (const [who, head] of Object.entries(cast.heads)) {
    const gap = frames.map(row => opening(head, row[who].jaw) / Math.max(...head.talk.gap));
    let peaks = 0, step = 0, blink = 0, motion = 0, handStep = 0;
    for (let i = 0; i < gap.length; i++) {
      step = Math.max(step, Math.abs(gap[i] - gap.at(i - 1)!));
      const lid = frames[i][who].lid;
      const travel = (frames[i][who].rest ?? 0) - (frames.at(i - rate / 30)![who].rest ?? 0);
      handStep = Math.max(handStep, Math.abs(travel) * 1.5);
      blink = Math.max(blink, lid);
      motion = Math.max(motion, Math.abs(lid - frames.at(i - rate / 30)![who].lid));
      // Under a tenth is less than half a pixel.
      if (gap[i] > .1 && gap[i] >= gap.at(i - 1)! && gap[i] > gap[(i + 1) % gap.length]) {
        let start = i, end = i;
        while (gap[start - 1] >= gap[i] / 2) start--;
        while (gap[end + 1] >= gap[i] / 2) end++;
        expect((end - start + 1) / rate, who).toBeGreaterThanOrEqual(.055); // over three film frames
        peaks++;
      }
    }
    expect(peaks).toBeGreaterThan(3);
    expect(step).toBeLessThan(.12); // of the talking gap, in 1/240 s: lips part at some 25 cm/s in life
    expect(Math.max(...gap)).toBeLessThanOrEqual(1.42);
    expect(blink).toBeGreaterThan(.95);
    expect(motion).toBeLessThan(.4);
    expect(handStep).toBeLessThan(.25);
  }
});

// Earring, ear, cheek and the back of the jaw once came from the talking
// painting: they jumped each time a mouth opened wide.
it("takes nothing but the mouth from the other paintings", { timeout: 20_000 }, () => {
  for (const cast of [CASTS.table, CASTS.founders, CASTS.business]) for (const head of Object.values(cast.heads)) {
    const [corner, front] = head.lips, width = front - corner;
    for (let x = 0; x <= head.jaw[2]; x++) for (let y = 0; y <= head.jaw[3]; y++) {
      const behind = (x - corner) / width, below = (y - head.seam[1]) / Math.abs(width);
      if (behind < -.35 || below > 1 || below < -.52) expect(painted(behind, -below, below, 0, .3)).toBe(0);
      if (behind < -1.9) expect(give(behind)).toBe(0);
    }
    expect(painted(.5, 0, 0, 0, .3)).toBe(1);
    // Drawn in by a third, it still covers the resting corner.
    expect(painted(-.33, 0, 0, -.33, .3)).toBe(1);
  }
  // Her hoop hangs well behind the smile and must not even stretch.
  const { jaw, lips: [corner, front] } = CASTS.table.heads.lead;
  expect(give((424 - jaw[0] - corner) / Math.max(front - corner, .22 * jaw[2]))).toBe(0);
});

// The smile used to flash back whenever the lips met in mid-sentence, and one
// toothy "eh" stood for every sound.
it("moves between neighbouring mouths and never smiles in mid-sentence", () => {
  expect(mouths(0, 0, 0)).toEqual([1, 0, 0, 0]); // resting
  expect(mouths(0, 1, 0)).toEqual([0, 1, 0, 0]); // m, b, p
  expect(mouths(1, 1, 0)).toEqual([0, 0, 1, 0]); // ah, eh
  expect(mouths(.6, 1, 1)).toEqual([0, 0, 0, 1]); // oo
  expect(mouths(1, 0, 0)).toEqual([0, 0, 1, 0]); // a laugh
  for (const group of groups) for (const [who, head] of Object.entries(CASTS[group].heads)) {
    const depth = Math.max(...head.talk.gap), row = Array.from({ length: LOOP * 60 }, (_, i) => {
      const { jaw, talking, round } = CASTS[group].draw(i / 60, still).looks[who];
      return { talking, w: mouths(opening(head, jaw) / depth, talking, round) };
    });
    let step = 0, seen = [0, 0, 0, 0];
    row.forEach(({ talking, w }, i) => {
      expect(w.reduce((a, b) => a + b)).toBeCloseTo(1);
      if (talking === 1) expect(w[0]).toBe(0);
      seen = seen.map((v, k) => Math.max(v, w[k]));
      w.forEach((v, k) => { step = Math.max(step, Math.abs(v - row.at(i - 1)!.w[k])); });
    });
    expect(Math.min(...seen), who + " uses all four").toBeGreaterThan(.9);
    expect(step, who).toBeLessThan(.85);
  }
});

it("never stretches a round mouth far beyond its painting", () => {
  for (const group of groups) for (const [who, head] of Object.entries(CASTS[group].heads)) {
    const { values, set } = expression(head);
    set(1, 0, 1, 1);
    expect(Math.max(...values.gap), who).toBeLessThanOrEqual(1.31 * Math.max(...head.round.gap));
    for (let i = 0; i < LOOP * 60; i++) {
      const { jaw, talking, round } = CASTS[group].draw(i / 60, still).looks[who];
      set(jaw, 0, talking, round);
      if (values.weight[3] === 1) expect(Math.max(...values.gap), who).toBeLessThanOrEqual(1.31 * Math.max(...head.round.gap));
    }
  }
});

it("keeps the corners and the lip line within two pixels of the last frame", () => {
  for (const group of groups) for (const [who, head] of Object.entries(CASTS[group].heads)) {
    const { values, set } = expression(head);
    let before: number[] | undefined, most = 0;
    for (let i = 0; i < LOOP * 60; i++) {
      const { jaw, lid, talking, round } = CASTS[group].draw(i / 60, still).looks[who];
      set(jaw, lid, talking, round);
      const now = [...values.corner, ...values.sill];
      if (before) now.forEach((v, k) => { most = Math.max(most, Math.abs(v - before![k])); });
      before = now;
    }
    expect(most, who).toBeLessThan(Math.max(2, .075 * Math.abs(head.lips[1] - head.lips[0])));
  }
});

// Outermost open lash pixels, measured in painting coordinates. Some are
// beyond the ends of the moving curves and still need the closed picture.
it("covers the projecting lashes all the way to their tips", () => {
  const { table, founders, business } = CASTS;
  for (const [head, x, y] of [
    [table.heads.lead, 478, 152.4], [founders.heads.guide, 705.8, 595.7],
    [founders.heads.listener, 1094.5, 574], [business.heads.owner, 533.7, 316],
    [business.heads.host, 732, 231.8],
  ] as const) {
    const [cx, cy, rx, ry] = head.lids.at(-1)!.ellipse;
    const r = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    expect(coverage(r, y - cy, ry, 1)).toBe(1);
  }
});

it("occludes both the walkers and their luminous edges behind opaque crew and rail", () => {
  const scene = SHADERS.scene[1];
  const body = scene.slice(scene.indexOf("col = v.rgb + col"), scene.indexOf("// A lit balcony"));
  const over = new Function("col", "glow", "v", body.split("}")[0] + "return col + glow;");
  for (const alpha of [0, .1, .5, .9, 1]) {
    const walker = .8 * alpha;
    expect(over(.2 * (1 - alpha) + walker * alpha, walker * (1 - alpha), { rgb: .4, a: 1 })).toBe(.4);
  }
  expect(over(.2, .4, { rgb: .3, a: .5 })).toBeCloseTo(.6);
});

it.each(groups)("draws the complete %s cast at rest after moving", group => {
  const calls: Uniforms[] = [];
  const figures = createFigures({
    gl: { bindBuffer() {}, bufferData() {}, drawElements() {} },
    buffer: (data: Float32Array) => data, bind() {},
    pick: (_: string, values: Uniforms) => calls.push(values),
  } as unknown as Gl);
  const troupe = figures.troupe(group), atlas = {} as WebGLTexture;
  const { act, heads } = CASTS[group];
  const { poses, looks } = act(2.4, still);
  troupe.bendTo(poses, looks);
  troupe.draw(true, {}, atlas);
  expect(calls.some(({ speaking }) => speaking === 1)).toBe(true);
  calls.length = 0;
  troupe.draw(false, {}, atlas);
  const order = {
    table: ["lead", "maker", "hand", "writer"],
    founders: ["elder", "hand", "guide", "listener"],
    business: ["host", "owner", "elder", "hand"],
  };
  const hand = Object.values(heads).find(h => h.hand)!.hand!;
  // Every head comes with its neck behind it. The host's open palm comes first.
  expect(calls.map(c => c.baseCell)).toEqual([
    undefined, ...(group === "business" ? [ARM.poses[0].cell] : []),
    ...order[group].flatMap(id => id === "hand" ? [hand.cell] : [heads[id].neck.cell, heads[id].cells.base]),
  ]);
  for (const call of calls.slice(1)) {
    expect(call.tex).toBe(atlas);
    expect([call.lid, call.speaking]).toEqual([0, 0]);
  }
  // Standing still they look at somebody.
  for (const { gaze } of Object.values(heads)) if (gaze) {
    const [first] = Object.values(gaze.looks), seen = calls.find(c => c.eyeBox === gaze.at)!;
    expect([...(seen.eyeCell as Float32Array).slice(4)]).toEqual(first.cell);
    expect([seen.seeing, seen.glance]).toEqual([1, 1]);
  }
});

// Skull landmarks include the nose, glasses, ear, upper hair and jewellery.
// The last point is on the collar, which now belongs entirely to the body.
const marks: Record<Group, Record<string, Point[]>> = {
  table: {
    lead: [[490, 174], [457, 154], [412, 178], [411, 205], [465, 225], [420, 100], [415, 268]],
    maker: [[1009, 155], [1042, 141], [1100, 154], [1044, 207], [1008, 193], [1072, 76], [1053, 232]],
    writer: [[1109, 222], [1122, 200], [1185, 224], [1133, 262], [1196, 135], [1195, 268]],
  },
  founders: {
    elder: [[486, 581], [449, 555], [377, 560], [444, 648], [378, 478], [390, 636]],
    guide: [[721, 621], [698, 600], [640, 642], [713, 670], [641, 545], [645, 721]],
    listener: [[1086, 601], [1118, 578], [1195, 596], [1105, 662], [1180, 506], [1168, 698]],
  },
  business: {
    host: [[743, 258], [684, 249], [590, 277], [686, 364], [630, 160], [641, 397]],
    owner: [[543, 350], [511, 317], [425, 374], [510, 417], [402, 212], [418, 459]],
    elder: [[978, 314], [1016, 275], [1127, 296], [1080, 390], [1130, 179], [1111, 428]],
  },
};

function stage(group: Group, full?: Full) {
  const { parts, heads } = CASTS[group];
  const { size: [w, h], offset: [x, y], scale } = full ?? { size: [1536, 1024], offset: [0, 0], scale: 1 };
  const cols = w / 16;
  const mesh = grid(-x / scale, -y / scale, w / scale, h / scale, cols, h / 16);
  const bend = bindSkin(mesh.points, parts), body = mesh.points.slice();
  const people = Object.entries(heads).map(([who, head]) => {
    const rig = portrait(who, head, parts, mesh, cols);
    const points = marks[group][who], neck = points.at(-1)!;
    const at = (p: Point) => attachment(rig.mesh, rig.columns, ...p);
    const on = (p: Point) => attachment(mesh, cols, ...p);
    const hand = head.hand && rig.hand && {
      chin: attachment(rig.hand.mesh, 1, ...head.hand.chin),
      cuff: attachment(rig.hand.mesh, 1, ...head.hand.cuff),
      sleeve: on(head.hand.cuff),
    };
    const pins = who === "guide" ? [{ collar: at([548, 732]), shirt: on([548, 732]) }] : [];
    const collar = on(neck);
    return { rig, head, points, collar, skull: points.slice(0, -1).map(at), pins, hand };
  });
  return { people, body, bend, mesh, cols };
}

for (const group of groups) {
  const balcony = CREW.groups.find(g => g.cast === group);
  const views: [string, number, Full?][] = [["wide", 1]];
  if (balcony) views.push(["balcony", balcony.strength], ["phone", 1, group === "business" ? BUSINESS_FULL : FOUNDERS_FULL]);
  for (const [view, strength, full] of views) {
    it(`keeps skulls rigid, collars attached and hands in contact at ${group} ${view}`, () => {
      const { people, body, bend } = stage(group, full);
      let strain = 0, slip = 0, drift = 0;
      for (let i = 0; i < frames; i++) {
        const { poses, looks } = CASTS[group].draw(i / 60, { x: Math.cos(i / 90), y: Math.sin(i / 90) }, strength);
        bend(body, poses);
        for (const { rig, skull, points, pins, hand, head, collar } of people) {
          const { jaw, lid, rest = 0 } = looks[rig.who];
          const x0 = collar(body, 0), y0 = collar(body, 1);
          rig.move(body, poses, jaw, lid, rest);
          slip = Math.max(slip, Math.abs(x0 - collar(body, 0)), Math.abs(y0 - collar(body, 1)));
          const { out } = rig;
          for (let j = 0; j < skull.length; j++) for (let k = 0; k < j; k++) {
            const a = skull[j], b = skull[k];
            const length = Math.hypot(a(out, 0) - b(out, 0), a(out, 1) - b(out, 1));
            const rest = Math.hypot(points[j][0] - points[k][0], points[j][1] - points[k][1]);
            strain = Math.max(strain, Math.abs(length / rest - 1));
          }
          for (const { collar, shirt } of pins) {
            for (let d = 0; d < 2; d++) slip = Math.max(slip, Math.abs(collar(out, d) - shirt(body, d)));
          }
          if (hand && head.hand && rig.hand) {
            const corners = rig.hand.out, [, , w, h] = head.hand.at;
            const diagonal = Math.hypot(corners[6] - corners[0], corners[7] - corners[1]);
            strain = Math.max(strain, Math.abs(diagonal / Math.hypot(w, h) - 1));
            const [x, y] = head.hand.chin;
            const chin = attachment(rig.mesh, rig.columns, x, y);
            const dx = hand.chin(corners, 0) - chin(out, 0), dy = hand.chin(corners, 1) - chin(out, 1);
            // The beard can sink into the knuckles. The hand cannot move
            // farther away than the underside of the chin.
            if (Math.hypot(dx, dy) > Math.min(1.5, .48 * Math.max(...rig.face.values.gap)) + .001) throw Error(rig.who);
            for (let d = 0; d < 2; d++) drift = Math.max(drift,
              Math.abs(hand.cuff(corners, d) - hand.sleeve(body, d)));
          }
        }
      }
      expect(strain).toBeLessThan(.001);
      expect(slip).toBeLessThan(.1);
      expect(drift).toBeLessThan(.01);
    });
  }

  it(`isolates every ${group} head from all its neighbours`, () => {
    const { people, body, bend } = stage(group);
    const { act, parts } = CASTS[group];
    let worst = 0;
    for (const { rig } of people) {
      for (let i = 0; i < frames; i += 2) {
        const { poses, looks } = act(i / 60, still, balcony?.strength);
        for (let j = 0; j < parts.length; j++) if (parts[j].who === rig.who) poses[j] = {};
        bend(body, poses);
        for (const { rig: other } of people) {
          const { jaw, lid } = looks[other.who];
          if (other === rig) rig.move(body, poses, 0, 0);
          else other.move(body, poses, jaw, lid);
        }
        for (let j = 0; j < rig.out.length; j++) worst = Math.max(worst, Math.abs(rig.out[j] - rig.mesh.points[j]));
      }
    }
    expect(worst).toBeLessThan(.001);
  });
}

// Measured in the paintings: skin right under each jaw, and skin right at the collar.
const throats: Record<Group, Record<string, { jaw: Point[]; collar: Point[] }>> = {
  table: {
    lead: { jaw: [[420, 214], [436, 218]], collar: [[388, 226], [410, 257]] },
    maker: { jaw: [[1060, 196], [1078, 187]], collar: [[1070, 211], [1086, 197]] },
    writer: { jaw: [[1190, 247], [1220, 235]], collar: [[1200, 265], [1230, 263]] },
  },
  founders: {
    elder: { jaw: [[390, 599], [406, 622]], collar: [[366, 618], [394, 647]] },
    guide: { jaw: [[624, 663], [656, 671]], collar: [[613, 680], [637, 711]] },
    listener: { jaw: [[1172, 640], [1192, 624]], collar: [[1180, 701], [1213, 669]] },
  },
  business: {
    host: { jaw: [[628, 336], [680, 360]], collar: [[622, 379], [672, 407]] },
    owner: { jaw: [[410, 406], [450, 417]], collar: [[397, 436], [423, 470]] },
    elder: { jaw: [[1110, 364], [1138, 340]], collar: [[1132, 402], [1161, 366]] },
  },
};

// The heads used to slide up to 13 px over their necks, and one turned about her chin.
for (const group of groups) {
  const balcony = CREW.groups.find(g => g.cast === group);
  const views: [string, number, Full?][] = [["wide", 1]];
  if (balcony) views.push(["balcony", balcony.strength], ["phone", 1, group === "business" ? BUSINESS_FULL : FOUNDERS_FULL]);
  it.each(views)(`bends every ${group} neck between the jaw and the collar (%s)`, (_, strength, full) => {
    const { people, body, bend, mesh, cols: across } = stage(group, full), far = strength === 1 ? 1 : 2;
    const necks = people.map(({ rig, head }) => {
      const { points } = rig.neck.mesh, cols = Math.ceil(head.neck.at[2] / 6), { jaw, collar } = throats[group][rig.who];
      const skin = (p: Point) => attachment(rig.neck.mesh, cols, ...p);
      const bare = Array.from({ length: points.length / 2 }, (_, i) => distance(points[2 * i] + 3, points[2 * i + 1] + 3, head.neck.collar) > 2.5
        && distance(points[2 * i] + 3, points[2 * i + 1] + 3, head.neck.jaw) > -6);
      return {
        cols, bare, pivot: CASTS[group].parts.find(p => p.who === rig.who && p.part === "head")!.pivot,
        held: [...jaw.map(p => ({ skin: skin(p), to: attachment(rig.mesh, rig.columns, ...p), skull: true })),
          ...collar.map(p => ({ skin: skin(p), to: attachment(mesh, across, ...p), skull: false }))],
      };
    });
    let slip = 0, slide = 0, least = 1, most = 1, where = "";
    for (let i = 0; i < frames; i += 2) {
      const look = { x: Math.cos(i / 90) / far, y: Math.sin(i / 90) / far }; // somebody moves the pointer about
      const { poses, looks } = CASTS[group].draw(i / 60, look, strength);
      bend(body, poses);
      people.forEach(({ rig }, k) => {
        const { jaw, lid } = looks[rig.who], { cols, bare, pivot, held } = necks[k];
        rig.move(body, poses, jaw, lid);
        const { out, mesh: { points } } = rig.neck;
        for (const { skin, to, skull } of held) for (const n of [0, 1]) slip = Math.max(slip, Math.abs(skin(out, n) - to(skull ? rig.out : body, n)));
        const head = attachment(rig.mesh, rig.columns, ...pivot), under = attachment(mesh, across, ...pivot);
        slide = Math.max(slide, Math.hypot(head(rig.out, 0) - under(body, 0), head(rig.out, 1) - under(body, 1)));
        // No fold and no tear: every little square of bare skin keeps about its area.
        for (let j = 0; j + 2 * cols + 5 < out.length; j += 2) {
          if ((j / 2) % (cols + 1) === cols || !bare[j / 2]) continue;
          const area = (p: Float32Array) => (p[j + 2] - p[j]) * (p[j + 2 * cols + 3] - p[j + 1]) - (p[j + 3] - p[j + 1]) * (p[j + 2 * cols + 2] - p[j]);
          const ratio = area(out) / area(points);
          if (ratio < least) where = `${rig.who} at ${points[j]}, ${points[j + 1]}, ${i / 60} s`;
          least = Math.min(least, ratio);
          most = Math.max(most, ratio);
        }
      });
    }
    expect(slip).toBeLessThan(strength === 1 ? 1.2 : 2);
    expect(slide).toBeLessThan(strength === 1 ? 6 : 9);
    expect(least, where).toBeGreaterThan(strength === 1 ? .35 : .2);
    expect(most).toBeLessThan(strength === 1 ? 1.6 : 2);
  });
}

// What the script asks for has to arrive in the eyes, on the phone and in the hands.
it("moves the painted eyes from one look to the next, with their lids", () => {
  for (const [who, head] of Object.entries(CASTS.business.heads)) {
    const { values, set } = expression(head), { looks } = head.gaze!, names = Object.keys(looks);
    expect(new Set(names.map(name => looks[name].cell.join())).size, who + " has one painting for each look").toBe(names.length);
    for (const from of names) for (const to of names) if (from !== to) {
      for (const turn of [0, .5, 1]) {
        set(0, 0, 0, 0, { from, to, turn });
        expect([...values.eyeCell]).toEqual([...looks[from].cell, ...looks[to].cell]);
        looks[to].iris.forEach(([x, y], i) => {
          expect(values.travel[2 * i]).toBeCloseTo(x - looks[from].iris[i][0], 4);
          expect(values.travel[2 * i + 1]).toBeCloseTo(y - looks[from].iris[i][1], 4);
          for (const j of [0, 1, 2]) expect(values.edge[3 * i + j]).toBeCloseTo(mix(looks[from].upper[i][j], looks[to].upper[i][j], turn), 4);
        });
        expect([values.seeing, values.glance]).toEqual([1, turn]);
      }
    }
  }
  expect(SHADERS.head[1]).toContain("if (seeing > 0. && within(eyeBox)) v = look(v, level);");
});

// The numbers say where each painted pair of eyes points. The picture has to agree.
it("has an iris painted where each look says it is", async () => {
  const { data, info } = await fromNext("sharp")("public/world/business-heads.webp").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = (x: number, y: number) => { const k = (Math.round(y) * info.width + Math.round(x)) * info.channels; return (data[k] + data[k + 1] + data[k + 2]) / 3; };
  for (const [who, { gaze, head, cells: { base } }] of Object.entries(CASTS.business.heads)) for (const [name, { cell, iris }] of Object.entries(gaze!.looks)) {
    const label = `${who} to ${name}`, on = (sheet: number[], box: number[], p: number[]) => p.map((v, n) => sheet[n] + (v - box[n]) * sheet[n + 2] / box[n + 2]);
    // It lies over the face at rest: along its edge the two are the same painting.
    const [x0, y0, w, h] = gaze!.at, edge: number[] = [];
    for (let i = 2; i < w - 2; i++) for (const y of [y0 + 1.5, y0 + h - 1.5]) edge.push(Math.abs(light(...on(cell, gaze!.at, [x0 + i, y]) as Point) - light(...on(base, head, [x0 + i, y]) as Point)));
    expect(edge.reduce((a, b) => a + b) / edge.length, label).toBeLessThan(6);
    for (const [x, y] of iris) {
      const [cx, cy] = on(cell, gaze!.at, [x, y]);
      let ink = 0, dx = 0, dy = 0, white = 0;
      for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) if (i * i + j * j <= 100) {
        const here = light(cx + i, cy + j), dark = Math.max(0, 80 - here);
        [ink, dx, dy, white] = [ink + dark, dx + i * dark, dy + j * dark, Math.max(white, here)];
      }
      expect(light(cx, cy), label).toBeLessThan(75);
      expect(white, label).toBeGreaterThan(110);
      expect(Math.hypot(dx, dy) / ink, label).toBeLessThan(4.5); // two painting pixels
    }
  }
  // And the shader ends on the painting of the new look.
  expect(SHADERS.head[1]).toContain("glance >= 1. ? readCell(eyeCell[1], eyeBox, q, level)");
  expect(SHADERS.head[1]).toContain("return mix(seen, rest, smoothstep(.12, .5, lid));");
});

it("lays the touched pages over the painted one: in stock first, then reserved", () => {
  const [, phone] = SHADERS.phone;
  expect(phone).toMatch(/kept < \.4 \? mix\(texture\(stock, at\)\.rgb, BLANK, .*\) : mix\(BLANK, texture\(reserved, at\)\.rgb, /);
  expect(phone).toContain("over(c, page * .97, smoothstep(-soft, soft, x));");
  expect(phone).toContain("float x = q.x - 1. + slide;");
});

it("brings the touch, the page, the hand, the eyes and the necks to the screen", () => {
  const calls: { program: string; values: Uniforms }[] = [], sent: number[] = [];
  const figures = createFigures({
    gl: { bindBuffer() {}, bufferData: (_: unknown, data: Float32Array) => sent.push(data.length), drawElements() {} },
    buffer: (data: Float32Array) => data, bind() {}, pick: (program: string, values: Uniforms) => calls.push({ program, values }),
  } as unknown as Gl);
  const { draw, heads } = CASTS.business, troupe = figures.troupe("business"), show = (t: number) => {
    const { poses, looks, demo } = draw(t, still);
    calls.length = sent.length = 0;
    troupe.bendTo(poses, looks, demo);
    troupe.draw(true, {}, {} as WebGLTexture);
    return { arms: calls.filter(c => ARM.poses.some(pose => pose.cell === c.values.baseCell)), phone: calls.find(c => c.program === "phone") };
  };
  const touch = show(TAPS[0][0] + .1);
  expect(touch.phone!.values.slide).toBeGreaterThan(0);
  expect(touch.phone!.values.ring).toBeGreaterThan(0);
  expect(touch.arms.map(c => c.values.baseCell)).toEqual([ARM.poses.at(-1)!.cell]);
  for (const { gaze } of Object.values(heads)) {
    const eyes = calls.find(c => c.values.eyeBox === gaze!.at)!.values;
    expect([...(eyes.eyeCell as Float32Array).slice(4)]).toEqual(gaze!.looks.phone.cell);
  }
  // Body, screen, one arm, three necks, three heads and the older man's hand.
  expect(sent).toHaveLength(10);
  const rest = show(6.2);
  expect(rest.arms.map(c => c.values.baseCell)).toEqual([ARM.poses[0].cell]);
  expect(rest.phone!.values.kept).toBe(1);
  expect(show(14.6).phone).toBeUndefined();
  // While she talks one turned head stands in for his face and his neck.
  const { host } = heads, facing = () => host.turned!.findIndex(({ cell }) => calls.some(c => c.values.baseCell === cell));
  show(8.5);
  expect(facing()).toBe(host.turned!.length - 1);
  expect(calls.some(c => c.values.baseCell === host.cells.base || c.values.baseCell === host.neck.cell)).toBe(false);
  show(6);
  expect(facing()).toBe(-1);
});
