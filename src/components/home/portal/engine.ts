// Draws the whole journey: the floating bulb and its light, the glass opening
// around you, and the painted world behind it with people who move.
import { makeMotes, moteAt, OUTLINE } from "../creators/column";
import { createStairs } from "../creators/scene.mjs";
import { artwork } from "../creators/studio";
import { balconyAt, balconyOvals, CASTS, type CastName } from "./cast";
import { makeFlecks, place, stir, type Pointer } from "./glitter";
import { createGl, type Uniforms } from "./gl";
import { fromArt, GLASS_EDGE, PHONE, PHONE_WIDTH, SCENES, SKETCH, WIDE, type Full, type Layer } from "./scenes";
import { drawScreens } from "./screens";
import { SHADERS } from "./shaders";
import { bindSkin, distance, grid, type Point, type Pose } from "./skin";
import { COLUMN, END, GLASS, HANDOVER, SCREEN, SUNRISE, clamp, mix, ramp, smooth } from "./timeline";

const ASSETS = "/world/";
const ART = 1254; // the bulb painting's own size
const PIN = [623, 405] as const; // the point of the glass you walk through
const soft = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

export type Bulb = { x: number; y: number; size: number }; // the glass box at rest, px from the stage's corner
export type Hover = { y: number; tilt: number; poolX: number; poolY: number; poolLight: number };
export type Frame = {
  p: number;
  time: number;
  dt: number;
  hover: Hover;
  motes: { time: number; edge: number };
  quiet?: { left: number; top: number; right: number; bottom: number };
  still: boolean;
  dusk: { amount: number; side: "left" | "right"; edge: number }; // behind the words, out to that fraction of the width
  lamp: number; // a balcony lights up: -1 the founders', 1 the businesses'
};

type Shot = { s: number; c: Point };
// How a scene is moving: you walk forward (`walk`) and sideways (`drift`,
// units), and near things answer more than far ones. People can leave on their own.
type Move = { walk: number; drift?: number; shift?: Point; enter?: number; people?: { walk: number; shift: Point }; show?: "place" | "people"; without?: string[]; lead?: number };

export function createEngine(canvas: HTMLCanvasElement, painting: HTMLCanvasElement) {
  const g = createGl(canvas);
  if (!g) return null;
  const { gl, pick, sheet, blend, bind, buffer } = g;
  for (const name in SHADERS) g.compile(name, SHADERS[name]);

  const pictures = new Map<string, { texture: WebGLTexture; width: number }>();
  const pointer: Pointer & { lookX: number; lookY: number; toX: number; toY: number; toNear: number } =
    { x: -999, y: -999, vx: 0, vy: 0, near: 0, lookX: 0, lookY: 0, toX: -999, toY: -999, toNear: 0 };
  const phoneFirst = () => width / height < .92;
  let width = 1, height = 1, dpr = 1, quality = 1, bulb: Bulb = { x: 0, y: 0, size: 700 };
  let slow = 0;

  // ---- pictures -----------------------------------------------------------
  async function load(name: string, options: { file?: string; mip?: boolean; clear?: boolean } = {}) {
    if (pictures.has(name)) return;
    const image = new Image();
    image.src = `${ASSETS}${options.file ?? name}.webp`;
    await image.decode();
    if (gone) return;
    const texture = g!.texture({ mip: options.mip ?? true });
    g!.fill(texture, image, { mip: options.mip ?? true, clear: options.clear });
    pictures.set(name, { texture, width: image.naturalWidth });
  }
  const picture = (name: string) => pictures.get(name)?.texture;
  function loadScene(i: number) {
    const scene = SCENES[i], narrow = phoneFirst();
    return Promise.all([
      load(`${scene.name}${narrow ? "-phone" : ""}`),
      ...(narrow ? [load(`${scene.name}-far`, { mip: false })] : []),
      load(`${scene.name}-mask`, { mip: false, clear: false }),
      ...scene.layers.flatMap(layer => [load(narrow && layer.phone?.picture || layer.picture), ...(layer.cast && CASTS[layer.cast].faces.length ? [load(`${layer.picture}-faces`)] : [])]),
    ]).then(() => { ready.add(i); });
  }
  const ready = new Set<number>();

  // ---- outlines: how far each point is from the glass, and from the bulb ---
  const edges = (() => {
    const n = 256, data = new Float32Array(n * n * 2), smoothEdge = curve(GLASS_EDGE), whole = trace(OUTLINE);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const px = (x + .5) / n * ART, py = (y + .5) / n * ART;
      data[i++] = distance(px, py, smoothEdge);
      data[i++] = distance(px, py, whole);
    }
    const texture = g.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, n, n, 0, gl.RG, gl.FLOAT, data);
    const at = (x: number, y: number) => data[(clamp(Math.floor(y / ART * n), 0, n - 1) * n + clamp(Math.floor(x / ART * n), 0, n - 1)) * 2];
    return { texture, at };
  })();

  // ---- figures ------------------------------------------------------------
  type Sheet = { rest: WebGLBuffer; now: WebGLBuffer; uv: WebGLBuffer; index: WebGLBuffer; count: number; bend: ReturnType<typeof bindSkin>; out: Float32Array; norm: Float32Array; size: Point; k: number };
  function makeSheet(cast: CastName | null, box: readonly number[], cell: readonly number[], cols: number, rows: number, full?: Full): Sheet {
    const [w, h] = full?.size ?? (cast ? CASTS[cast].picture : [1, 1]), k = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    const { points, triangles } = grid(box[0], box[1], box[2], box[3], cols, rows), uv = new Float32Array(points.length);
    for (let i = 0; i < points.length; i += 2) {
      uv[i] = cell[0] + (points[i] - box[0]) / box[2] * cell[2];
      uv[i + 1] = cell[1] + (points[i + 1] - box[1]) / box[3] * cell[3];
    }
    const move = ([x, y]: Point): Point => [x * k + ox, y * k + oy];
    const parts = cast ? CASTS[cast].parts.map(part => ({ pivot: move(part.pivot), area: part.area.map(move), soft: part.soft * k })) : [];
    const norm = points.map((v, i) => v / (i % 2 ? h : w));
    return { rest: buffer(norm), now: buffer(norm), uv: buffer(uv), index: buffer(triangles, gl.ELEMENT_ARRAY_BUFFER), count: triangles.length,
      bend: bindSkin(points, parts), out: new Float32Array(points.length), norm: new Float32Array(points.length), size: [w, h], k };
  }
  const flat = makeSheet(null, [0, 0, 1, 1], [0, 0, 1, 1], 1, 1);
  const corners = new Map<Layer, Sheet>();
  type Troupe = { body: Sheet; faces: Sheet[] };
  const troupes = new Map<string, Troupe>();
  function troupe(name: CastName, full?: Full): Troupe {
    const key = `${name}${full ? "-full" : ""}`, known = troupes.get(key);
    if (known) return known;
    const cast = CASTS[name], [w, h] = full?.size ?? cast.picture, k = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    const made = {
      body: makeSheet(name, [0, 0, w, h], [0, 0, 1, 1], w > h ? 96 : 64, w > h ? 64 : 96, full),
      faces: cast.faces.map(({ at: [x, y, fw, fh], cell }) => makeSheet(name, [x * k + ox, y * k + oy, fw * k, fh * k], cell, 8, 8, full)),
    };
    troupes.set(key, made);
    return made;
  }
  function show(piece: Sheet, moved: boolean, values: Uniforms) {
    pick("figure", values);
    bind(0, moved ? piece.now : piece.rest);
    bind(1, piece.uv);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, piece.index);
    gl.drawElements(gl.TRIANGLES, piece.count, gl.UNSIGNED_SHORT, 0);
  }
  function bendTo(piece: Sheet, poses: Pose[]) {
    piece.bend(piece.out, piece.k === 1 ? poses : poses.map(pose => ({ ...pose, x: (pose.x ?? 0) * piece.k, y: (pose.y ?? 0) * piece.k })));
    for (let i = 0; i < piece.out.length; i += 2) { piece.norm[i] = piece.out[i] / piece.size[0]; piece.norm[i + 1] = piece.out[i + 1] / piece.size[1]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, piece.now);
    gl.bufferData(gl.ARRAY_BUFFER, piece.norm, gl.DYNAMIC_DRAW);
  }

  // ---- lights -------------------------------------------------------------
  const motes = makeMotes(), moteData = new Float32Array(motes.length * 4), moteBuffer = buffer();
  // As many flecks as the window has room for, so a phone is never crowded.
  let flecks = makeFlecks(190, 26), fleckData = new Float32Array(0), dust = makeFlecks(60, 0, 5), dustData = new Float32Array(0);
  const fleckBuffer = buffer(), dustBuffer = buffer();
  function scatter() {
    const area = width * height;
    flecks = makeFlecks(Math.round(clamp(area / 6800, 56, 260)), Math.round(clamp(area / 48000, 14, 28)));
    dust = makeFlecks(Math.round(clamp(area / 19000, 22, 90)), 0, 5);
    fleckData = new Float32Array(flecks.length * 4);
    dustData = new Float32Array(dust.length * 4);
  }
  const sparkData = new Float32Array(4 * 26 * 4), sparkBuffer = buffer();
  const petalData = new Float32Array(22 * 4), petalBuffer = buffer();
  const sprite = g.texture(); // the same bright point the page's own light column uses
  {
    const dot = document.createElement("canvas");
    dot.width = dot.height = 64;
    const paint = dot.getContext("2d");
    if (paint) {
      const glow = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, colour] of [[0, "#ffffff"], [.16, "#fff9e8"], [.3, "#ffe4a2e0"], [.55, "#ffc9667a"], [1, "#ffb84a00"]] as const) glow.addColorStop(at, colour);
      paint.fillStyle = glow;
      paint.fillRect(0, 0, 64, 64);
    }
    g.fill(sprite, dot);
  }
  const screens = drawScreens(), sketch = g.texture({ mip: true }), app = g.texture({ mip: true });
  g.fill(sketch, screens.sketch, { mip: true });
  g.fill(app, screens.app, { mip: true });
  function points(name: "lights" | "petals", into: WebGLBuffer, data: Float32Array, values: Uniforms) {
    pick(name, { res: res(), dpr, ...values });
    gl.bindBuffer(gl.ARRAY_BUFFER, into);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    bind(0, into, 4);
    bind(1, null);
    gl.drawArrays(gl.POINTS, 0, data.length / 4);
  }

  // ---- the people on the plaza's stairs: the bulb painting's own walkers -----
  const stairs = document.createElement("canvas"), walkers = g.texture(), FINE = 2.4, [sx, sy, sw, sh] = [480, 270, 455, 274];
  const STAIRS = [...fromArt(sx, sy), sw / 1.1005, sh / 1.1005];
  let climb: ((time: number) => void) | null = null;
  async function loadStairs() {
    const original = new Image();
    original.src = artwork;
    await original.decode();
    stairs.width = Math.round(sw * FINE);
    stairs.height = Math.round(sh * FINE);
    const c = stairs.getContext("2d");
    if (!c) return;
    const walk = createStairs({ art: original, backdrop() {} }, 2);
    climb = time => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, stairs.width, stairs.height);
      c.setTransform(FINE, 0, 0, FINE, -sx * FINE, -sy * FINE);
      walk(c, time);
    };
  }

  // ---- size ---------------------------------------------------------------
  const behind = gl.createFramebuffer(), behindTexture = g.texture(), art = g.texture();
  const res = () => [canvas.width, canvas.height];
  function fit() {
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6.2e6 / (width * height))) * quality;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.bindTexture(gl.TEXTURE_2D, behindTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, behind);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, behindTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ---- a scene ------------------------------------------------------------
  // How a scene sits on the screen once you are standing in it.
  function shot(i: number): Shot {
    const scene = SCENES[i], narrow = phoneFirst(), view = narrow ? scene.phone : scene.view;
    const s = Math.max(width / 1672, height / 941) * 1.02 * view.zoom, spare = (half: number, need: number) => Math.max(0, half - need / 2 / s - 60);
    const x = narrow ? view.x : clamp(view.x, -spare(WIDE[0] / 2, width), spare(WIDE[0] / 2, width));
    return { s, c: [width / 2 - x * s, height / 2 - view.y * s] };
  }
  let now: Frame;
  const small = new Float32Array(balconyOvals.length);
  // The camera's own sideways place: the pointer, a slow idle sway, and the walk.
  function camera(drift: number, limit: number): Point {
    const sway = now.still ? 0 : phoneFirst() ? 14 : 9, t = now.time;
    return [clamp(-pointer.lookX * 46 + Math.sin(t * .21) * sway + drift, -limit, limit), -pointer.lookY * 26 + Math.cos(t * .17) * sway * .5];
  }
  function drawScene(i: number, view: Shot, move: Move) {
    const scene = SCENES[i], narrow = phoneFirst(), plate = pictures.get(`${scene.name}${narrow ? "-phone" : ""}`), { shift = [0, 0], drift = 0, show: only } = move;
    if (!plate) return;
    const t = now.time, res_ = res(), s = view.s * dpr, f = scene.focus;
    if (only !== "people") {
      // Buildings bend if a painting is pushed too far, so the place itself holds back.
      const cam = camera(drift, 56), dolly = clamp(move.walk * .62, -.08, .1), c = [(view.c[0] + shift[0]) * dpr, (view.c[1] + shift[1]) * dpr];
      const box = narrow ? [scene.phone.crop, -WIDE[1] / 2, PHONE_WIDTH, WIDE[1]] : [-WIDE[0] / 2, -WIDE[1] / 2, WIDE[0], WIDE[1]], lively = i === 0 && !now.still;
      if (i === 0 && climb && !now.still && turn % 2 === 0) { climb(t); g!.fill(walkers, stairs); } // 30 a second is plenty at their size
      blend.off();
      sheet("scene", { res: res_, c, s, dolly, cam, f, tex: plate.texture, mask: picture(`${scene.name}-mask`), box, size: WIDE, sun: scene.sun, t: now.still ? 0 : t,
        lod: Math.max(0, Math.log2(plate.width / box[2] / s)), dusk: [now.dusk.amount * scene.dusk, now.dusk.side === "right" ? 1 : -1, now.dusk.edge, 0],
        lamp: i === 0 ? [now.lamp < 0 ? -250 : 290, now.lamp < 0 ? -80 : -120, Math.abs(now.lamp) * .75] : [0, 0, 0],
        partA: balconyOvals, partB: lively ? balconyAt(t, small) : small, parts: { int: lively ? balconyOvals.length / 4 : 0 },
        wide: narrow ? picture(`${scene.name}-far`) : plate.texture, hasWide: { int: narrow ? 1 : 0 }, live: walkers, liveBox: STAIRS, hasLive: { int: i === 0 && climb && !now.still ? 1 : 0 } });
      if (!now.still) { blend.add(); lightUp(scene.path, view, shift, dolly, f, cam, move.lead ?? 0); }
    }
    if (only === "place") return;
    const people = move.people ?? { walk: move.walk, shift }, spot = { res: res_, c: [(view.c[0] + people.shift[0]) * dpr, (view.c[1] + people.shift[1]) * dpr], s, dolly: people.walk * (narrow ? .3 : 1), cam: camera(drift, 400), f };
    for (const layer of scene.layers) if (!move.without?.includes(layer.picture)) drawLayer(layer, spot, narrow, move.enter ?? 1);
  }
  // Where a layer stands: phones have their own place for it, and on wide
  // screens the plaza's table makes room for the words as you come in.
  function standing(layer: Layer, narrow: boolean, enter: number) {
    if (narrow && layer.phone) return { at: layer.at.map((v, n) => mix(v, layer.phone!.at[n], enter)) as Point, box: layer.box.map((v, n) => mix(v, layer.phone!.box[n], enter)) as Point, shadow: layer.phone.shadow, full: layer.phone.full };
    const aside = layer.slide && !narrow ? clamp(150 + (width / height * 941 - 1505) * .17, 130, 250) * enter : 0;
    return { at: [layer.at[0] + aside, layer.at[1]] as Point, box: layer.box, shadow: layer.shadow && { at: [layer.shadow.at[0] + aside, layer.shadow.at[1]] as Point, box: layer.shadow.box }, full: undefined };
  }
  function drawLayer(layer: Layer, spot: Uniforms, narrow: boolean, enter: number) {
    const texture = picture(narrow && layer.phone?.picture || layer.picture);
    if (!texture) return;
    if (layer.corner) {
      if (narrow) return;
      const { cell, box: [w, h] } = layer.corner, sway = now.still ? 0 : Math.sin(now.time * .5) * 3, unit = Math.max(width / 1672, height / 941) * dpr, cam = spot.cam as Point;
      const piece = corners.get(layer) ?? makeSheet(null, [0, 0, 1, 1], cell, 1, 1);
      corners.set(layer, piece);
      blend.over();
      show(piece, false, { res: res(), c: [canvas.width, 0], at: [(-w / 2 + 24 + sway + cam[0] * .7) * unit, (h / 2 - 16 + cam[1] * .7) * unit], box: [w * unit, h * unit], s: 1, dolly: 0, d: .35, f: [0, 0], cam: [0, 0], tex: texture, tint: [.94, .92, .9], alpha: 1, soften: .6, shadow: 0 });
      return;
    }
    const t = now.time, where = standing(layer, narrow, enter), breathe = layer.glow && !now.still ? Math.sin(t * .9) * 3 : 0;
    const values = { ...spot, tex: texture, at: [where.at[0], where.at[1] + breathe], box: where.box, d: layer.d, tint: [1, 1, 1], soften: 0, shadow: 0,
      alpha: layer.glow && !now.still ? .9 + .06 * Math.sin(t * 1.7) + .025 * Math.sin(t * 9) : 1 };
    blend.over();
    if (where.shadow) show(flat, false, { ...values, at: where.shadow.at, box: where.shadow.box, shadow: .62, alpha: smooth(enter * 2) });
    if (!layer.cast) { show(flat, false, values); return; }
    const { body, faces } = troupe(layer.cast, where.full), cast = CASTS[layer.cast], watch = pointer.near * enter;
    if (now.still) { show(body, false, values); return; }
    const { poses, looks } = cast.act(t, { x: pointer.lookX * watch, y: pointer.lookY * watch });
    bendTo(body, poses);
    show(body, true, values);
    const lips = picture(`${layer.picture}-faces`);
    if (!lips) return;
    cast.faces.forEach((face, k) => {
      const amount = looks[face.who]?.[face.kind] ?? 0;
      if (amount < .02) return;
      bendTo(faces[k], poses);
      show(faces[k], true, { ...values, tex: lips, alpha: amount });
    });
  }
  // Light runs up the golden path towards the sun, in every scene.
  function lightUp(path: Point[], view: Shot, shift: Point, walk: number, focus: Point, cam: Point, lead: number) {
    const lengths = path.map((q, i) => i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), total = lengths.reduce((a, b) => a + b, 0);
    const at = (u: number): Point => {
      let left = clamp(u) * total, i = 1;
      while (i < path.length - 1 && left > lengths[i]) left -= lengths[i++];
      const k = clamp(left / lengths[i]);
      return [mix(path[i - 1][0], path[i][0], k), mix(path[i - 1][1], path[i][1], k)];
    };
    // Three pulses wander up it; a fourth, brighter one runs ahead of you to the way out.
    for (let c = 0, n = 0; c < 4; c++) {
      const head = c < 3 ? (now.time * .085 + c / 3) % 1 : lead, strong = c < 3 ? 1 : 1.9;
      for (let j = 0; j < 26; j++, n += 4) {
        const u = head - j * .005, near = 1 - clamp(u), d = .15 + near * .35, [x, y] = at(u);
        sparkData[n] = view.c[0] + shift[0] + (x + cam[0] * (d - .35) + (x - focus[0]) * walk * d) * view.s;
        sparkData[n + 1] = view.c[1] + shift[1] + (y + cam[1] * (d - .35) + (y - focus[1]) * walk * d) * view.s;
        sparkData[n + 2] = (4 + near * 12) * view.s * (1 - j / 40) * (c < 3 ? 1 : 1.35);
        sparkData[n + 3] = u > 0 && u < 1 ? (1 - j / 26) ** 2 * .5 * strong * smooth(head * 9) * smooth((1 - head) * 6) : 0;
      }
    }
    points("lights", sparkBuffer, sparkData, { sprite, amount: 1, behind: 0, star: 0 });
  }
  // Petals and golden dust drift through the air you are standing in.
  function air(amount: number) {
    if (amount <= 0) return;
    const t = now.time;
    if (!now.still) {
      for (let i = 0; i < petalData.length / 4; i++) {
        const seed = (i * .618034) % 1, far = .45 + ((i * .414) % 1) * .75, fall = ((t * (.022 + seed * .02) + seed * 7) % 1.25) - .1;
        petalData[i * 4] = ((seed * 3.7 + t * .012 * far + Math.sin(t * .5 + i) * .022) % 1.15 - .07) * width;
        petalData[i * 4 + 1] = fall * height;
        petalData[i * 4 + 2] = (3.5 + seed * 4.5) * far * Math.min(1.25, height / 800);
        petalData[i * 4 + 3] = t * (.5 + seed) + i * 2;
      }
      blend.over();
      points("petals", petalBuffer, petalData, { amount });
    }
    stir(dust, dustData, pointer, now.dt);
    place(dust, dustData, { width, height, bulb: { x: width / 2, y: height * .44, size: width }, quiet: now.quiet }, t, 1, pointer);
    blend.over();
    points("lights", dustBuffer, dustData, { sprite, amount: amount * .8, behind: 0, star: 2 });
  }

  // ---- the journey ----------------------------------------------------------
  // How far you have walked into each scene: near people come closer all the while.
  const walked = (i: number, p: number) => [
    mix(0, .24, smooth(ramp(p, [.35, 2.1]))) + mix(0, .07, ramp(p, [2.1, COLUMN[1]])), mix(0, .13, ramp(p, [COLUMN[0], SCREEN[1]])),
    mix(0, .13, ramp(p, [SCREEN[0], SUNRISE[1]])), mix(0, .10, ramp(p, [SUNRISE[0], END])),
  ][i];
  // The golden light that shows the way out, tied to the scroll.
  const leading = (i: number, p: number) => { const out = [COLUMN[0], SCREEN[0], SUNRISE[0]][i]; return out ? ramp(p, [out - .55, out + .25]) : 0; };
  const clip = (from: number, to: number) => {
    const a = Math.round(clamp(from, 0, width) * dpr), b = Math.round(clamp(to, 0, width) * dpr);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(a, 0, Math.max(0, b - a), canvas.height);
  };

  function outside(p: number) {
    // The bulb grows by a steady ratio from the very first scroll, so it answers
    // at once, then rushes past you; the world settles as the glass goes by.
    const u = ramp(p, GLASS), Z = .905, grow = Math.exp(-Math.log(1 - Z) * u * (.3 + .7 * u)), z = 1 - 1 / grow, go = z / Z, { hover } = now, s0 = bulb.size / ART, narrow = phoneFirst();
    const s = s0 * grow, tilt = hover.tilt * Math.PI / 180, aim = smooth(ramp(p, [.02, 1.25])), drop = narrow ? smooth(ramp(p, [.22, 1.25])) : aim;
    // The hover turns about the middle of the stage; carry the pin with it.
    const mid = [bulb.x + bulb.size / 2, bulb.y + bulb.size * .49], from = [(PIN[0] - 627) * s0, (PIN[1] - ART * .49) * s0];
    const rest = [mid[0] + from[0] * Math.cos(tilt) - from[1] * Math.sin(tilt), mid[1] + hover.y + from[0] * Math.sin(tilt) + from[1] * Math.cos(tilt)];
    const at = [mix(rest[0], width / 2, aim), mix(rest[1], height / 2, drop)];
    // The world stands far behind the glass, so it hardly grows at all. While
    // the painting hands over to it, it stays locked to the glass.
    const F = shot(0), w0 = s0 * 1.1005, r = F.s / w0, a = Z * r / (r - 1), far = r > 1.02 ? w0 / (1 - z / a) : mix(w0, F.s, go), m = r > 1.02 ? (far / w0 - 1) / (r - 1) : go;
    const reveal = smooth(ramp(p, HANDOVER)), free = smooth(ramp(p, [.12, 1])), hold = [at[0] + (627 - PIN[0]) * s, at[1] + (517.5 - PIN[1]) * s];
    const to = (n: 0 | 1) => mix([bulb.x + bulb.size / 2, bulb.y + 517.5 * s0][n], F.c[n], n ? drop * .6 + m * .4 : aim * .6 + m * .4);
    const view: Shot = { s: mix(s * 1.1005, far, free), c: [mix(hold[0], to(0), free), mix(hold[1], to(1), free)] };
    const corners = [[0, 0], [width, 0], [0, height], [width, height], [width / 2, height], [0, height / 2], [width, height / 2]];
    const inside = u >= 1 || corners.every(([x, y]) => edges.at(PIN[0] + (x - at[0]) / s, PIN[1] + (y - at[1]) / s) < -66);
    const pose = { res: res(), at: [at[0] * dpr, at[1] * dpr], pin: PIN, s: s * dpr, turn: tilt, sdf: edges.texture };
    if (reveal > 0 && picture("table")) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, inside ? null : behind);
      gl.viewport(0, 0, canvas.width, canvas.height);
      drawScene(0, view, { walk: walked(0, p), enter: smooth(ramp(u, narrow ? [.3, 1] : [.5, 1])) });
      const leaves = picture("leaves");
      if (leaves && u < 1) { // a curtain of wisteria hangs just behind the glass, so you part it as you come through
        const q = s0 / (1 - z * .955);
        blend.over();
        show(flat, false, { res: res(), c: [at[0] * dpr, (at[1] + 82 * q) * dpr], at: [0, 0], box: [1100 * q * dpr, 1060 * q * dpr], s: 1, dolly: 0, d: 1.35, f: [0, 0],
          cam: [-pointer.lookX * 60 * dpr, -pointer.lookY * 30 * dpr], tex: leaves, tint: [.92, .92, .92], soften: 0, shadow: 0, alpha: smooth(ramp(u, [.2, .42])) });
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!inside) {
      const box = [(at[0] - PIN[0] * s) * dpr, (at[1] - PIN[1] * s) * dpr];
      blend.off();
      sheet("halo", { res: res(), at: box, s: s * dpr, open: smooth(u * 4), stacked: narrow ? 1 : 0 });
      // The bulb's own light, coming out from behind it.
      const fade = bulb.size * .14;
      motes.forEach((mote, i) => {
        const { x, y, alpha } = moteAt(mote, p, now.motes.time), radius = mote.size * bulb.size / 824 * 3;
        const dx = (x * ART - PIN[0]) * s, dy = (y * ART - PIN[1]) * s, px = at[0] + dx * Math.cos(tilt) - dy * Math.sin(tilt);
        const clear = now.motes.edge < 0 ? 1 : clamp((px - radius - now.motes.edge) / fade);
        moteData.set([px, at[1] + dx * Math.sin(tilt) + dy * Math.cos(tilt), radius * Math.min(3, grow ** .7), Math.min(1, alpha * mix(clear, 1, smooth(u * 5)))], i * 4);
      });
      blend.over();
      points("lights", moteBuffer, moteData, { ...pose, sprite, amount: 1, behind: 1, star: 0 });
      stir(flecks, fleckData, pointer, now.dt);
      place(flecks, fleckData, { width, height, bulb: { x: at[0], y: at[1], size: bulb.size }, quiet: u < .4 ? now.quiet : undefined }, now.time, grow, pointer);
      blend.add();
      points("lights", fleckBuffer, fleckData, { ...pose, sprite, amount: glitter, behind: 1, star: 1 });
      blend.screen();
      sheet("painting", { ...pose, art, keep: 1 });
      blend.over();
      if (grow < 4) sheet("pool", { res: res(), at: [box[0], box[1] - hover.y * (1 - drop) * dpr], // it stays on the ground as the bulb floats
         s: s * dpr, grow: [hover.poolX, hover.poolY], light: hover.poolLight * (1 - ramp(grow, [1.6, 4])) });
      if (reveal > 0) sheet("glass", { ...pose, world: behindTexture, rim: picture("rim"), show: reveal, crisp: ramp(grow, [1.1, 1.7]), flash: .1 * Math.sin(Math.PI * ramp(grow, [1.9, 3.9])) ** 2 });
    }
    air(ramp(u, [.62, .9]));
  }

  function world(p: number) {
    const between = (a: number, b: number, [from, to]: readonly [number, number]) => p < from ? a : p > to ? b : -1;
    const i = p < COLUMN[1] ? between(0, 1, COLUMN) : p < SCREEN[1] ? between(1, 2, SCREEN) : between(2, 3, SUNRISE);
    if (i >= 0) drawScene(i, shot(i), { walk: walked(i, p), lead: leading(i, p) });
    else if (p < COLUMN[1]) pastTheColumn(p);
    else if (p < SCREEN[1]) sketchToApp(p);
    else intoTheSun(p);
    air(1);
  }
  // You turn towards the founders' balcony and walk left; a near column crosses
  // in front of you and carries the cut.
  function pastTheColumn(p: number) {
    const q = ramp(p, COLUMN), k = mix(q, smooth(q), .5), tall = height * 1.36, wide = tall * 2 / 3, x = mix(-wide * .62, width + wide * .62, k), far = width * .55;
    const A = shot(0), near = 1 + .4 * k, there = [-300, -40], from: Shot = { s: A.s * near, c: [A.c[0] + there[0] * A.s * (1 - near), A.c[1] + there[1] * A.s * (1 - near)] };
    clip(x, width);
    drawScene(0, from, { walk: walked(0, p), drift: 130 * k, shift: [far * k * k, 0], people: { walk: walked(0, p) + .3 * k, shift: [far * 1.35 * k * k, height * .12 * k * k] } });
    clip(0, x);
    drawScene(1, shot(1), { walk: walked(1, p), drift: -130 * (1 - k), shift: [-far * (1 - k) ** 2, 0], people: { walk: walked(1, p), shift: [-far * 1.35 * (1 - k) ** 2, 0] } });
    gl.disable(gl.SCISSOR_TEST);
    const column = picture("column");
    if (!column) return;
    blend.over();
    show(flat, false, { res: res(), c: [0, 0], at: [x * dpr, height / 2 * dpr], box: [wide * dpr, tall * dpr], s: 1, dolly: 0, d: .35, f: [0, 0], cam: [0, 0], tex: column, tint: [.96, .88, .78], alpha: 1, soften: .8, shadow: 0 });
  }
  // The sun opens like a second bulb, behind the people: you walk past them into it.
  function intoTheSun(p: number) {
    const q = ramp(p, SUNRISE), k = smooth(ramp(q, [.1, .95])), leave = smooth(ramp(q, [.05, .72])), open = (Math.exp(3.2 * ramp(q, [.12, .86])) - 1) / (Math.exp(3.2) - 1);
    const at = (v: Shot, n: number): Point => [v.c[0] + SCENES[n].sun[0] * v.s, v.c[1] + SCENES[n].sun[1] * v.s];
    const about = (v: Shot, n: number, by: number): Shot => { const [x, y] = at(v, n); return { s: v.s * by, c: [x - SCENES[n].sun[0] * v.s * by, y - SCENES[n].sun[1] * v.s * by] }; };
    const A = shot(2), a = at(A, 2), B = about(shot(3), 3, mix(.7, 1, k)), b = at(B, 3), kc = smooth(ramp(k, [0, .45])), c: Point = [mix(a[0], b[0], kc), mix(a[1], b[1], kc)], slide: Point = [c[0] - b[0], c[1] - b[1]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, behind);
    drawScene(3, B, { walk: walked(3, p), shift: slide, people: { walk: walked(3, p), shift: [slide[0] + width * .34 * (1 - k), slide[1]] } });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    drawScene(2, about(A, 2, 1 + .55 * leave), { walk: walked(2, p), show: "place" });
    blend.over();
    sheet("sunrise", { world: behindTexture, res: res(), at: [c[0] * dpr, c[1] * dpr], r: open * Math.hypot(width, height) * 1.12 * dpr, w: mix(40, 150, open) * dpr, k: smooth(q / .16) * (1 - ramp(q, [.72, .9])) });
    if (leave < 1) drawScene(2, { ...A, s: A.s * (1 + .5 * leave) }, { walk: walked(2, p), show: "people", people: { walk: walked(2, p) + .5 * leave, shift: [-width * .95 * leave, height * .16 * leave] } });
  }
  // Where a point of a layer's picture is on the screen.
  function onScreen(i: number, name: string, corners: Point[], view: Shot, walk: number): Point[] {
    const scene = SCENES[i], layer = scene.layers.find(l => l.picture === name)!, { at, box, full } = standing(layer, phoneFirst(), 1), cam = camera(0, 400);
    const [w, h] = full?.size ?? [1536, 1024], k = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    return corners.map(([x, y]) => {
      const u = [at[0] + ((x * k + ox) / w - .5) * box[0], at[1] + ((y * k + oy) / h - .5) * box[1]];
      return [0, 1].map(n => view.c[n] + (u[n] + cam[n] * (layer.d - .35) + (u[n] - scene.focus[n]) * walk * layer.d) * view.s) as Point;
    });
  }
  // The first sketch on the board grows, turns into a finished app while it
  // fills the screen, then settles into the phone in the next scene.
  function sketchToApp(p: number) {
    const k = ramp(p, SCREEN), first = k < .5, i = first ? 1 : 2, view = shot(i), e = soft(first ? k * 2 : 2 - k * 2), walk = walked(i, p) + e * .16;
    const from = first ? onScreen(1, "board", SKETCH, view, walk) : onScreen(2, "business", PHONE, view, walk);
    // Tall enough to cover the screen, with the picture at the top of the app in the middle.
    const w = Math.max(width * 1.16, height * 1.42), h = w * 1.9, top = height * .5 - h * .3, side = width / 2 - w * (phoneFirst() ? .64 : .5), full: Point[] = [[side, top], [side + w, top], [side + w, top + h], [side, top + h]];
    // The founders pass in front of the opening sketch as you walk up to it.
    const leave = first ? smooth(ramp(k, [.02, .44])) : 0;
    drawScene(i, view, { walk, lead: leading(i, p), without: first ? ["founders"] : [] });
    // Grow by a steady ratio, not a steady amount, so it reads as coming closer.
    const span = (c: Point[]) => [Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1])];
    const [size] = span(from), g2 = (Math.exp(e * Math.log(w / size)) - 1) / (w / size - 1), at = from.map((c, n): Point => [mix(c[0], full[n][0], g2), mix(c[1], full[n][1], g2)]);
    const point = (u: number, v: number): Point => [0, 1].map(n => mix(mix(at[0][n], at[1][n], u), mix(at[3][n], at[2][n], u), v)) as Point;
    const real = smooth((k - .24) / .26), alpha = smooth(e / .05);
    const panel = (a: Point, b: Point, round: number, values: Uniforms) => {
      const corner = [point(a[0], a[1]), point(b[0], a[1]), point(b[0], b[1]), point(a[0], b[1])], [sw, sh] = span(corner);
      sheet("screen", { res: res(), corner: corner.flat().map(v => v * dpr), span: [sw * dpr, sh * dpr], round: round * sw * dpr, sketch, app, real, glow: 0, plain: 0, ink: [.09, .07, .06], alpha, ...values });
    };
    blend.over();
    if (real > 0) panel([-.055, -.026], [1.055, 1.026], .15, { plain: 1, alpha: alpha * real });
    panel([0, 0], [1, 1], .11, {});
    // Full size, the little picture turns out to be a real place.
    const vista = picture("vista"), rich = smooth(ramp(e, [.35, .8])) * real;
    if (vista && rich > 0) panel([.06, .0947], [.94, .5105], .068, { sketch: vista, app: vista, alpha: rich });
    if (first && leave < 1) drawScene(1, { ...view, s: view.s * (1 + .7 * leave) }, { walk, show: "people", without: ["board"], people: { walk, shift: [width * .1 * leave, height * .85 * leave * leave] } });
  }

  let glitter = 0, gone = false, turn = 0;
  function draw(frame: Frame) {
    now = frame;
    const ease = 1 - Math.exp(-frame.dt * 7), was = [pointer.x, pointer.y];
    pointer.near += (pointer.toNear - pointer.near) * (1 - Math.exp(-frame.dt * 3));
    if (pointer.near < .02 && pointer.toNear) { pointer.x = pointer.toX; pointer.y = pointer.toY; } else { pointer.x += (pointer.toX - pointer.x) * ease; pointer.y += (pointer.toY - pointer.y) * ease; }
    if (frame.dt) { pointer.vx = clamp((pointer.x - was[0]) / frame.dt, -900, 900); pointer.vy = clamp((pointer.y - was[1]) / frame.dt, -900, 900); }
    const look = 1 - Math.exp(-frame.dt * 3.6), aim = pointer.toNear ? [pointer.toX / width * 2 - 1, pointer.toY / height * 2 - 1] : [0, 0];
    if (!frame.still) { pointer.lookX += (aim[0] - pointer.lookX) * look; pointer.lookY += (aim[1] - pointer.lookY) * look; }
    glitter += (1 - glitter) * (1 - Math.exp(-frame.dt * 1.4));
    turn++;
    // Past the hand-over only the painted rim still shows, and that never moves:
    // a glance now and then is enough, for a page that opened part-way down.
    if (frame.p <= HANDOVER[1] || (frame.p < GLASS[1] && turn % 30 === 0)) g!.fill(art, painting, { clear: false });
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (frame.p < GLASS[1]) outside(frame.p);
    else world(frame.p);
  }

  return {
    draw,
    loadFirst: () => Promise.all([load("rim"), loadScene(0), loadStairs().catch(() => {})]),
    // In the order you meet them.
    async loadRest() { await load("leaves"); await Promise.all([load("column"), loadScene(1), load("vista").catch(() => {})]); await loadScene(2); await loadScene(3); },
    ready: (scene: number) => ready.has(scene),
    resize(w: number, h: number, rest: Bulb) { if (w !== width || h !== height) { width = w; height = h; scatter(); fit(); } bulb = rest; },
    point(x: number, y: number, near: boolean) { if (near) { pointer.toX = x; pointer.toY = y; } pointer.toNear = near ? 1 : 0; },
    // Drop the sharpness a little if this computer cannot keep up.
    pace(dt: number) { slow = dt > .024 ? slow + 1 : Math.max(0, slow - .5); if (slow > 40 && quality > .55) { quality *= .8; slow = 0; fit(); } },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
export type Engine = NonNullable<ReturnType<typeof createEngine>>;

// A smooth closed line through points.
function curve(line: Point[]): Point[] {
  const n = line.length, out: Point[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [line[(i + n - 1) % n], line[i], line[(i + 1) % n], line[(i + 2) % n]];
    for (let k = 0; k < 4; k++) {
      const t = k / 4, at = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}
function trace(shape: string): Point[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", shape);
  const length = path.getTotalLength();
  return Array.from({ length: 160 }, (_, i) => { const { x, y } = path.getPointAtLength(i / 160 * length); return [x, y]; });
}
