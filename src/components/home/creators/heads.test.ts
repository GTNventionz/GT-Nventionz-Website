import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { heads } from "./heads-data.mjs";
import { createHeads, lash, layers, prepareHeads } from "./heads.mjs";
import { createActors } from "./scene.mjs";

const fromNext = createRequire(createRequire(import.meta.url).resolve("next"));
async function pixels(name: string) {
  const decoded = await fromNext("sharp")(`public/hero/creators/${name}.webp`).ensureAlpha().raw().toBuffer();
  return new Uint8ClampedArray(decoded);
}

it("reassembles the painted heads, hands and front shoulder at rest", async () => {
  const [sheet, painting] = await Promise.all([pixels("heads"), pixels("studio")]);
  const frame = painting.slice();
  prepareHeads(sheet, frame);
  expect(layers).toHaveLength(10);
  let uncovered = 0, changed = 0;
  for (let i = 0; i < frame.length; i += 4) {
    if (Math.abs(frame[i] - painting[i]) > 25) uncovered++;
  }
  expect(uncovered).toBeGreaterThan(30000);
  for (const { at: [x, y, w, h], cell: [u, v] } of layers) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = 4 * (1024 * (v + j) + u + i), p = 4 * (1254 * (y + j) + x + i);
      const alpha = sheet[k + 3] / 255;
      for (let c = 0; c < 3; c++) frame[p + c] = Math.round(frame[p + c] * (1 - alpha) + sheet[k + c] * alpha);
    }
  }
  for (let i = 0; i < frame.length; i += 4) {
    if (frame[i] !== painting[i] || frame[i + 1] !== painting[i + 1] || frame[i + 2] !== painting[i + 2]) changed++;
  }
  expect(changed).toBeLessThanOrEqual(68);
});

type Name = keyof typeof heads;
type Pose = [turn: number, x: number, y: number, lid: number, gaze: number, jaw: number];
const names = Object.keys(heads) as Name[];
const cues = {
  elder: [.35, .58, .96, 8.52, 8.83, 9.35, 9.61],
  guide: [1.71, 1.96, 2.3, 2.56, 3.08, 3.34, 3.76, 4.12, 6.36, 6.68, 7.16, 7.56],
  listener: [4.62, 4.89, 5.26, 5.61, 8.09],
  host: [1.73, 1.99, 2.33, 2.72, 4.06, 4.36, 4.68, 5.04, 8.71, 9.02, 9.43],
  owner: [.35, .56, .91, 1.23, 7.89, 8.21],
  investor: [6.71, 7.13, 7.43],
  lead: [.84, 1.06, 1.36, 1.78, 2.06, 2.38, 2.69, 2.94, 5.45, 5.7, 5.94, 6.32, 6.66, 6.88, 8.9, 9.16, 9.43],
  maker: [3.6, 3.82, 4.14, 4.36, 4.62],
  writer: [7.26, 7.49, 7.82, 8.04, 8.21],
};

function acting() {
  const frame = {} as Record<Name, Pose>;
  const record = Object.fromEntries(names.map(name => [name, (_: unknown, ...pose: Pose) => { frame[name] = pose; }]));
  const canvas: object = new Proxy({}, { get: () => () => canvas });
  const actors = createActors({ heads: record, part: () => () => {}, backdrop: () => {} });
  return (t: number) => {
    for (const act of actors) act(canvas, t);
    return frame;
  };
}

beforeEach(() => vi.stubGlobal("Path2D", class {}));
afterEach(() => vi.unstubAllGlobals());

it("keeps all ten seconds of turns, looks and blinks on the original frames", () => {
  const hash = createHash("sha256"), draw = acting();
  for (let i = 0; i < 600; i++) {
    const frame = draw(i / 60);
    for (const name of names) {
      const [turn, , , lid, gaze] = frame[name];
      // The maker's longer lever now reaches the cuff.
      const angle = name === "maker" ? turn / .72 : turn;
      hash.update(JSON.stringify([angle, gaze, lid].map(x => Math.round(x * 1e6))));
    }
  }
  expect(hash.digest("hex")).toBe("9b58b147883c906f80b012b042c52f1701ed40d671f3c9bfaeeb0de8e6add20d");
});

it("slides both lashes by the same fraction of their own travel", () => {
  let error = 0;
  for (const { lids } of Object.values(heads)) for (const eye of lids) {
    for (let x = eye[0] + .5; x < eye[1]; x++) {
      const start = lash(eye, x, 0), end = lash(eye, x, 1);
      expect(end).toBeGreaterThan(start);
      for (let i = 0; i <= 100; i++) {
        const fraction = (lash(eye, x, i / 100) - start) / (end - start);
        error = Math.max(error, Math.abs(fraction - i / 100));
      }
    }
  }
  expect(error).toBeLessThan(1e-6);
});

it("says words on the original beats, and lets the smile go and come back slowly", () => {
  const draw = acting(), frames = Array.from({ length: 1200 }, (_, i) => names.map((name, k) => [name, draw(i / 120)[name][5], k] as const));
  let jump = 0, fade = 0;
  for (let i = 0; i < 1200; i++) for (const [name, jaw, k] of frames[i]) {
    const next = frames[(i + 1) % 1200][k][1];
    jump = Math.max(jump, Math.abs(next - jaw));
    if (jaw < 0 && next < 0) fade = Math.max(fade, Math.abs(next - jaw));
    if (jaw > .2) expect(cues[name].some(at => Math.abs(at - i / 120) <= .55), `${name} ${i / 120}`).toBe(true);
  }
  // The pulses of before took the smile away in a few frames: .156 a step.
  expect(fade).toBeLessThan(.06);
  expect(jump).toBeLessThan(.12);
  // Each line opens on its words and shuts between some of them.
  names.forEach((name, k) => {
    const jaws = frames.map(frame => frame[k][1]), first = cues[name][0], from = Math.round(first * 120);
    expect(Math.max(...jaws), name).toBeGreaterThan(.6);
    const during = jaws.slice(from, from + 130), turns = during.filter((x, i) => i && i < 129 && x > during[i - 1] && x >= during[i + 1]).length;
    expect(turns, name).toBeGreaterThan(1);
  });
});

it("draws one unscaled tile per head, with the supporting hands on the same transform", async () => {
  const [sheet, painting] = await Promise.all([pixels("heads"), pixels("studio")]);
  const ink = {
    drawImage() {}, putImageData() {},
    getImageData(x: number, y: number, w: number, h: number) {
      return { data: w === 1024 ? sheet : new Uint8ClampedArray(4 * w * h) };
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ink as unknown as CanvasRenderingContext2D);
  const cast = createHeads({ naturalWidth: 1024, naturalHeight: 374 }, painting);
  // The woman with braids looks at the others, and the curl behind her jaw stays on the wall.
  const { base: [u, v], at: [left, top] } = heads.lead;
  const lead = (x: number, y: number) => sheet.slice(4 * (1024 * (v + y - top) + u + x - left), 4 * (1024 * (v + y - top) + u + x - left) + 4);
  expect(painting[4 * (1254 * 635 + 430)]).toBeGreaterThan(200); // the painted lid's pale streak
  expect(lead(430, 635)[0]).toBeLessThan(150);
  expect(lead(416, 686)[3]).toBe(0);
  const draw = acting();
  let angle = 0, x = 0, y = 0, count = 0, error = 0;
  const canvas = {
    save() {}, restore() {},
    translate(dx: number, dy: number) { x = dx; y = dy; },
    rotate(a: number) { angle = a; },
    drawImage(tile: HTMLCanvasElement, dx: number, dy: number, ...size: number[]) {
      if (tile.width === 1024) return; // the jacket
      if (size.length) throw Error("scaled head");
      count++;
      const c = Math.cos(angle), s = Math.sin(angle);
      const left = x + dx * c - dy * s, top = y + dx * s + dy * c;
      const right = x + (dx + tile.width) * c - (dy + tile.height) * s;
      const bottom = y + (dx + tile.width) * s + (dy + tile.height) * c;
      error = Math.max(error, Math.abs(Math.hypot(right - left, bottom - top) - Math.hypot(tile.width, tile.height)));
    },
  };
  for (let i = 0; i < 600; i++) {
    const frame = draw(i / 60);
    for (const name of names) cast[name](canvas, ...frame[name]);
  }
  expect(count).toBe(5400);
  expect(error).toBeLessThan(1e-9);
});
