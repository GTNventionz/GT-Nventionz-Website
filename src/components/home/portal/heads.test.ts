import { createHash } from "node:crypto";
import { CASTS, LOOP } from "./cast";
import { createFigures } from "./figures";
import type { Gl, Uniforms } from "./gl";
import { attachment, expression, opening, portrait } from "./heads";
import { BUSINESS_FULL, CREW, FOUNDERS_FULL, type Full } from "./scenes";
import { SHADERS } from "./shaders";
import { bindSkin, grid, type Point } from "./skin";
import { mix, smooth } from "./timeline";

const groups = ["table", "founders", "business"] as const;
type Group = typeof groups[number];
const frames = LOOP * 60;
const still = { x: 0, y: 0 };

// Recorded before the drawing change. Round away differences in Math.sin across engines.
const approved = {
  table: "63d701c0dcef0b532c74040d62d7c9373df5dad987840b25abb5680794fb0549",
  founders: "86f7ba1abc67f3c78e07f4095a54e7f287b16be83287cb3547677a66e2f72f49",
  business: "3e44a7db1df072c21724c43962a563f57c5b0f821e278c3594e06d0224ee104e",
};

it.each(groups)("keeps every %s pose, jaw, smile and blink on its original frame", group => {
  const hash = createHash("sha256");
  for (let i = 0; i < frames; i++) {
    const frame = CASTS[group].act(i / 60, { x: .5, y: -.75 });
    hash.update(JSON.stringify(frame, (_, v) => typeof v === "number" ? Math.round(v * 1e7) : v));
  }
  expect(hash.digest("hex")).toBe(approved[group]);
});

// Run the fragment shader's scalar functions in jsdom, which has no WebGL.
function scalar(name: string) {
  const source = SHADERS.head[1].split(`float ${name}(`)[1];
  const [args, body] = source.split(") {", 2);
  const fn = new Function("mix", "smoothstep", "min", ...args.replaceAll("float ", "").split(", "),
    body.split("}")[0].replaceAll("float ", "let "));
  const step = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
  return (...numbers: number[]): number => fn(mix, step, Math.min, ...numbers);
}

const coverage = scalar("lidCoverage"), aperture = scalar("aperture"), offset = scalar("jawOffset");
const curve = (h: ArrayLike<number>, t: number) => mix(h[0], h[2], t) + 4 * t * (1 - t) * (h[1] - (h[0] + h[2]) / 2);

it.each(groups)("slides each %s lash by the same fraction and leaves the lens and brow alone", group => {
  const cast = CASTS[group];
  for (const [who, head] of Object.entries(cast.heads)) {
    const { values, set } = expression(head);
    let error = 0, blinks = 0;
    for (let i = 0; i < frames; i++) {
      const { lid, jaw } = cast.act(i / 60, still).looks[who];
      set(jaw, lid);
      if (lid > 0 && lid < 1) blinks++;
      head.lids.forEach(({ upper, lash, ellipse: [cx, cy, rx, ry] }, j) => {
        const moving = values.edge.subarray(j * 3, j * 3 + 3);
        for (const t of [.25, .5, .75]) {
          const start = curve(upper, t), end = curve(lash, t);
          const fraction = (curve(moving, t) - start) / (end - start);
          error = Math.max(error, Math.abs(fraction - lid));
          const x = mix(values.span[2 * j], values.span[2 * j + 1], t) + head.eyes[0];
          const dx = (x - cx) / rx;
          for (const sign of [-1, 1]) {
            const y = cy + sign * (ry * Math.sqrt(Math.max(0, 1 - dx * dx)) + .01);
            const r = dx * dx + ((y - cy) / ry) ** 2;
            if (coverage(r, t, y - head.eyes[1] - curve(moving, t), ry, lid)) throw Error(who + " leaked");
          }
        }
      });
    }
    expect(blinks, who).toBeGreaterThan(20);
    expect(error, who).toBeLessThan(.0001);
  }
  expect(coverage(0, .5, 0, 7, 0)).toBe(0);
  expect(coverage(0, .5, 0, 7, .01)).toBeLessThan(.01);
  expect(coverage(0, .5, 0, 7, 1)).toBe(1);
  expect(coverage(0, .5, 2, 7, 1)).toBe(0);
});

it.each(groups)("reveals one continuous %s opening and returns to base", group => {
  const cast = CASTS[group];
  for (const [who, head] of Object.entries(cast.heads)) {
    const { values, set } = expression(head);
    const gap = () => aperture(.7, values.drop, values.profile);
    let previous = 0, step = 0, peak = 0;
    for (let i = 0; i <= 1000; i++) {
      set(i / 1000, 0);
      if (gap() < previous) throw Error(who + " reversed");
      step = Math.max(step, gap() - previous);
      previous = gap();
    }
    expect(step).toBeLessThan(.04);
    expect(opening(head, .4)).toBe(head.drop[0]);
    for (let i = 0; i < frames; i++) {
      const { jaw, lid } = cast.act(i / 60, still).looks[who];
      set(jaw, lid);
      if (!jaw && gap() !== 0) throw Error(who + " open at rest");
      peak = Math.max(peak, gap());
    }
    const width = CREW.groups.find(g => g.cast === group)?.box[0] ?? 560;
    expect(peak * width / 1536 * (844 / 941), who).toBeGreaterThan(1);
    set(0, 0);
    expect([values.drop, values.lid]).toEqual([0, 0]);
  }
  expect(SHADERS.head[1]).toContain("if (drop > 0. && within(jaw))");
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
  expect(calls.some(({ drop }) => Number(drop) > 0)).toBe(true);
  calls.length = 0;
  troupe.draw(false, {}, atlas);
  const order = {
    table: ["lead", "maker", "hand", "writer"],
    founders: ["elder", "hand", "guide", "listener"],
    business: ["host", "owner", "elder", "hand"],
  };
  const hand = Object.values(heads).find(h => h.hand)!.hand!;
  expect(calls.map(c => c.baseCell)).toEqual([
    undefined, ...order[group].map(id => id === "hand" ? hand.cell : heads[id].cells.base),
  ]);
  for (const call of calls.slice(1)) {
    expect(call.tex).toBe(atlas);
    expect([call.lid, call.drop]).toEqual([0, 0]);
  }
});

// Skull landmarks include the nose, glasses, ear, upper hair and jewellery.
// The last point lies on the painted collar seam.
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
    const pins = (who === "guide" ? [neck, [548, 732] as Point] : [neck]).map(p => {
      const collar = at(p), shirt = on([collar(rig.mesh.points, 0), collar(rig.mesh.points, 1)]);
      return { collar, shirt };
    });
    return { rig, head, points, skull: points.slice(0, -1).map(at), pins, hand };
  });
  return { people, body, bend };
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
        const { poses, looks } = CASTS[group].act(i / 60, { x: Math.cos(i / 90), y: Math.sin(i / 90) }, strength);
        bend(body, poses);
        for (const { rig, skull, points, pins, hand, head } of people) {
          const { jaw, lid } = looks[rig.who];
          rig.move(body, poses, jaw, lid);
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
            const [x, y] = head.hand.chin, { drop, profile } = rig.face.values;
            const t = (x - head.jaw[0] - head.lips[0]) / (head.lips[1] - head.lips[0]);
            const down = y + drop - head.jaw[1] - curve(head.seam, Math.max(0, Math.min(1, t)));
            const travel = offset(t, down, aperture(t, drop, profile), drop, head.drop[1]);
            const chin = attachment(rig.mesh, rig.columns, x, y + travel);
            for (let d = 0; d < 2; d++) drift = Math.max(drift,
              Math.abs(hand.chin(rig.hand.out, d) - chin(out, d)),
              Math.abs(hand.cuff(rig.hand.out, d) - hand.sleeve(body, d)));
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

it("rarely starts all three business heads together", () => {
  const { people, body, bend } = stage("business");
  const places: Point[] = [[633, 217], [465, 303], [1068, 250]];
  const samples = people.map(({ rig }, j) => attachment(rig.mesh, rig.columns, ...places[j]));
  const positions = Array.from({ length: frames }, (_, i) => {
    const { poses, looks } = CASTS.business.act(i / 60, still);
    bend(body, poses);
    return people.map(({ rig }, j) => {
      const { jaw, lid } = looks[rig.who];
      rig.move(body, poses, jaw, lid);
      return samples[j](rig.out, 0);
    });
  });
  const starts = [0, 1, 2].map(j => {
    // Ignore breathing and count only turns sustained for a tenth of a second.
    const moving = positions.map((_, i) => Math.abs(positions[(i + 5) % frames][j] - positions.at(i - 5)![j]) > 1.5);
    return moving.flatMap((v, i) => v && !moving.at(i - 1) && moving[(i + 6) % frames] ? [i] : []);
  });
  for (const times of starts) {
    expect(times.length).toBeGreaterThanOrEqual(5);
    const shared = times.filter(i => starts.every(other => other.some(j => Math.min(Math.abs(i - j), frames - Math.abs(i - j)) <= 18)));
    expect(shared.length).toBeLessThanOrEqual(3);
  }
});

