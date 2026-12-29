// Draws the whole journey: the floating bulb and its light, the glass opening
// around you, and the painted world behind it with people who move.
import { createStairs } from "../creators/scene.mjs";
import { artwork, type Walk } from "../creators/studio";
import { CASTS, type CastName } from "./cast";
import { createFigures, type Sheet } from "./figures";
import type { Pointer, Setting } from "./glitter";
import { createGl, type Uniforms } from "./gl";
import { createLights } from "./lights";
import { measureOutlines } from "./outlines";
import { createPace } from "./pace";
import { createPictures, type Picture } from "./pictures";
import { CREW, fromArt, PHONE, PHONE_WIDTH, SCENES, SKETCH, WIDE, type Full, type Layer } from "./scenes";
import { drawScreens, pages } from "./screens";
import { SHADERS } from "./shaders";
import type { Point } from "./skin";
import { COLUMN, END, GLASS, HANDOVER, SCREEN, SUNRISE, clamp, mix, ramp, smooth } from "./timeline";

const ART = 1254; // the bulb painting's own size
const PIN = [623, 405] as const; // the point of the glass you walk through
const PIXELS = 6.2e6; // never draw more than this many
const EXTRAS = [ // pictures that go with each place
  ["bulb-fine", "leaves", CREW.rail, ...CREW.groups.flatMap(({ cast, picture }) => [picture, `${cast}-heads`])],
  ["column", "vista"], [], [],
];
// Everyone and everything that the bulb's own painting shows in front of the plaza.
const COMPANY = [
  ...SCENES[0].layers.flatMap(({ picture, cast }) => cast ? [picture, `${cast}-heads`] : [picture]),
  CREW.rail, ...CREW.groups.flatMap(({ cast, picture }) => [picture, `${cast}-heads`]),
];
export const OPENING = 23.9; // the moment of their loop at which you come upon the people with the phone: he is about to speak
const FINE_CREW = 2.4; // the sharpest the people on the balconies are ever drawn, px per unit
const soft = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const idle = () => new Promise<void>(done => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(() => done(), { timeout: 300 });
  else setTimeout(done, 16);
});

export type Bulb = { x: number; y: number; size: number }; // the glass box at rest, px from the stage's corner
export type Hover = { y: number; tilt: number; poolX: number; poolY: number; poolLight: number };
export type Frame = {
  walkers: Walk;
  p: number;
  time: number;
  dt: number;
  hover: Hover;
  motes: { time: number; edge: number };
  quiet?: Setting["quiet"]; // the words on show, and how far they have arrived, 0..1
  hush: number;
  top: number; // the header's lower edge, px
  still: boolean;
  held?: boolean; // a test has set the time
  hold: boolean; // the painting is being painted in this frame, copy it in the next
  dusk: { amount: number; side: "left" | "right"; edge: number }; // behind the words, out to that fraction of the width
  lamp: number; // a balcony lights up: -1 the founders', 1 the businesses'
};

type Shot = { s: number; c: Point };
// How a scene is moving: you walk forward (`walk`) and sideways (`drift`,
// units), and near things answer more than far ones. People can leave on their own.
type Move = {
  walk: number;
  drift?: number;
  shift?: Point;
  enter?: number;
  people?: { walk: number; shift: Point };
  show?: "place" | "people";
  without?: string[];
  lead?: number;
};

export function createEngine(canvas: HTMLCanvasElement, painting: HTMLCanvasElement, arrived: () => void) {
  const g = createGl(canvas);
  if (!g) return null;
  const { gl, sheet, blend } = g;
  for (const name in SHADERS) g.compile(name, SHADERS[name]);

  let width = 1, height = 1, dpr = 1, quality = 1, density = 1, stale = true;
  let bulb: Bulb = { x: 0, y: 0, size: 700 }, now: Frame;
  const phoneFirst = () => width / height < .92;
  const res = () => [canvas.width, canvas.height];
  const pictures = createPictures(g, arrived), figures = createFigures(g), pace = createPace();
  let pathScreen: number[] | null = null;
  const lights = createLights(g, () => pathScreen ? { res: pathScreen, dpr: 1 } : { res: res(), dpr });
  const outlines = measureOutlines(g, ART);
  const picture = (name: string) => pictures.get(name)?.texture;
  const pointer: Pointer & { lookX: number; lookY: number; toX: number; toY: number; toNear: number } =
    { x: -999, y: -999, vx: 0, vy: 0, near: 0, lookX: 0, lookY: 0, toX: -999, toY: -999, toNear: 0 };
  const blank = g.texture(); // stands in for a mask that has not arrived: no depth, no leaves, no sky
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const screens = drawScreens(), sketch = g.texture({ mip: true }), app = g.texture({ mip: true });
  const stock = g.texture({ mip: true }), reserved = g.texture({ mip: true }); // the app's other two pages
  // They have words on them. Draw them again if the page's own letters come later.
  if (document.fonts?.status === "loading") void document.fonts.ready.then(() => {
    if (gone) return;
    const again = pages();
    g.fill(stock, again.stock, { mip: true });
    g.fill(reserved, again.reserved, { mip: true });
  });
  g.fill(sketch, screens.sketch, { mip: true });
  g.fill(app, screens.app, { mip: true });
  g.fill(stock, screens.stock, { mip: true });
  g.fill(reserved, screens.reserved, { mip: true });

  // ---- loading --------------------------------------------------------------
  const ready = new Set<number>(), begun = new Set<number>();
  let opened = Infinity; // when the glass could first open
  const far = (i: number) => pictures.load(`${SCENES[i].name}-far`, { mip: false });
  const mask = (i: number) => pictures.load(`${SCENES[i].name}-mask`, { mip: false, clear: false });
  // Phones and wide screens use different paintings. One that will not load
  // never blocks the story: the place before it stays behind the words.
  async function loadScene(i: number) {
    const scene = SCENES[i], narrow = phoneFirst(), layers = scene.layers.filter(layer => !(narrow && layer.corner));
    begun.add(i);
    await Promise.allSettled([
      pictures.load(`${scene.name}${narrow ? "-phone" : ""}`),
      ...(narrow ? [far(i)] : []),
      mask(i),
      ...EXTRAS[i].map(name => pictures.load(name)),
      ...layers.flatMap(layer => [
        pictures.load(narrow && layer.phone?.picture || layer.picture),
        ...(layer.cast && Object.keys(CASTS[layer.cast].heads).length ? [pictures.load(`${layer.cast}-heads`)] : []),
      ]),
    ]);
    await rehearse(i, narrow);
    ready.add(i);
    if (narrow !== phoneFirst()) void loadScene(i); // turned while it was loading
  }

  // Work out how everyone bends now, not in the middle of the move that shows them.
  async function rehearse(i: number, narrow: boolean) {
    const troupes = SCENES[i].layers.map(({ cast, phone }) => ({ cast, full: narrow ? phone?.full : undefined }));
    for (const { cast, full } of i ? troupes : [...troupes, ...CREW.groups.map(({ cast }) => ({ cast, full: undefined }))]) {
      if (!cast || gone) continue;
      await idle();
      figures.troupe(cast, full);
    }
  }

  // ---- the people on the plaza's stairs: the bulb painting's own walkers -----
  const stairs = document.createElement("canvas"), walkers = g.texture(), FINE = 2.4;
  const [sx, sy, sw, sh] = [440, 270, 495, 274]; // from behind the seated man to the hedge
  let climb: ((walk: Walk) => void) | null = null, plain: WebGLTexture | null = null; // the bulb painting as it came
  let painted: Walk | undefined;
  async function loadStairs() {
    const original = new Image();
    original.src = artwork;
    await original.decode();
    stairs.width = Math.round(sw * FINE);
    stairs.height = Math.round(sh * FINE);
    const c = stairs.getContext("2d");
    if (!c) return;
    plain = g!.texture();
    g!.fill(plain, original, { clear: false });
    const walk = createStairs({ art: original, backdrop() {} }, 2);
    climb = ({ time, world }) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, stairs.width, stairs.height);
      c.setTransform(FINE, 0, 0, FINE, -sx * FINE, -sy * FINE);
      walk(c, time, world);
    };
  }

  // Lay the walkers over the moving light before the scene adds the balcony.
  // Framebuffer textures start at the bottom, so the live box runs upwards.
  const pathBox = [-265, 120, 555, -465], pathSize = [pathBox[2] * FINE, -pathBox[3] * FINE];
  const pathFrame = gl.createFramebuffer(), litStairs = g.texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pathSize[0], pathSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, pathFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, litStairs, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  function drawStairs() {
    if (now.still || !climb) return;
    if (painted !== now.walkers) {
      climb(now.walkers);
      g!.fill(walkers, stairs);
      painted = now.walkers;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, pathFrame);
    gl.viewport(0, 0, pathSize[0], pathSize[1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Additive light contributes colour alone. Only people obscure the painting.
    gl.colorMask(true, true, true, false);
    pathScreen = pathSize;
    const top = pathBox[1] + pathBox[3], lead = leading(0, now.p);
    lights.path(SCENES[0].path, now.time, lead, FINE, point => {
      point[0] = (point[0] - pathBox[0]) * FINE;
      point[1] = (point[1] - top) * FINE;
    });
    pathScreen = null;
    gl.colorMask(true, true, true, true);
    blend.over();
    figures.show(figures.flat, false, {
      ...onGlass(walkers), res: pathSize, c: [-pathBox[0] * FINE, -top * FINE], s: FINE,
      at: fromArt(sx + sw / 2, sy + sh / 2), box: [sw / 1.1005, sh / 1.1005],
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // ---- the people on the plaza's balconies -----------------------------------
  const [crewX, crewY, crewW, crewH] = CREW.box, crewSize = [Math.ceil(crewW * FINE_CREW), Math.ceil(crewH * FINE_CREW)];
  const crewFrame = gl.createFramebuffer(), crewTexture = g.texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, crewSize[0], crewSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, crewFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, crewTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let crewPart: Point | null = null; // how much of that picture is in use, or nothing yet
  // Draw them at the size the plaza is on the screen (px per unit), so they are never jagged.
  function drawCrew(scale: number) {
    drawStairs();
    const rail = pictures.get(CREW.rail);
    if (!rail) return;
    const s = clamp(scale * dpr, .4, FINE_CREW), size = [Math.ceil(crewW * s), Math.ceil(crewH * s)];
    crewPart = [crewW * s / crewSize[0], crewH * s / crewSize[1]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, crewFrame);
    gl.viewport(0, 0, size[0], size[1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    blend.over();
    const on: Uniforms = { ...onGlass(rail.texture), res: size, c: [-crewX * s, size[1] - (crewY + crewH) * s], s }; // measured from the bottom edge, as the scene shader reads it
    gl.enable(gl.SCISSOR_TEST);
    for (const { picture: name, cast, at, box, floor, later, strength } of CREW.groups) {
      const found = pictures.get(name), hidden = Math.round((crewY + crewH - floor) * s);
      gl.scissor(0, hidden, size[0], size[1] - hidden);
      if (found) drawPeople(cast, undefined, now.time + later, pointer.near * .5, strength, { ...on, tex: found.texture, at, box, alpha: arriving(found) });
    }
    gl.disable(gl.SCISSOR_TEST);
    figures.show(figures.flat, false, { ...on, at: [crewX + crewW / 2, crewY + crewH / 2], box: [crewW, crewH], alpha: arriving(rail) });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // ---- size -----------------------------------------------------------------
  const behind = gl.createFramebuffer(), behindTexture = g.texture(), art = g.texture();
  // Setting a canvas's size empties it, so this only ever runs just before a draw.
  function fit() {
    density = devicePixelRatio || 1;
    dpr = Math.min(density, phoneFirst() ? 3 : 2, Math.sqrt(PIXELS / (width * height))) * quality;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.bindTexture(gl.TEXTURE_2D, behindTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, behind);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, behindTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    stale = false;
  }

  // ---- a scene --------------------------------------------------------------
  // How a scene sits on the screen once you are standing in it.
  function shot(i: number): Shot {
    const scene = SCENES[i], narrow = phoneFirst(), view = narrow ? scene.phone : scene.view;
    const s = Math.max(width / 1672, height / 941) * 1.02 * view.zoom;
    const spare = Math.max(0, WIDE[0] / 2 - width / 2 / s - 60), x = narrow ? view.x : clamp(view.x, -spare, spare);
    return { s, c: [width / 2 - x * s, height / 2 - view.y * s] };
  }
  // The painting to use for a place, and which part of the place it shows.
  // Until the right one arrives, another one of the same place stands in.
  function plateOf(i: number) {
    const { name, phone } = SCENES[i], tall = pictures.get(`${name}-phone`), whole = pictures.get(name), small = pictures.get(`${name}-far`);
    if (tall && (phoneFirst() || !whole)) return { plate: tall, box: [phone.crop, -WIDE[1] / 2, PHONE_WIDTH, WIDE[1]], around: small?.texture };
    const plate = whole ?? small;
    return plate && { plate, box: [-WIDE[0] / 2, -WIDE[1] / 2, ...WIDE], around: undefined };
  }
  // The camera's own sideways place: the pointer, a slow idle sway, and the walk.
  function camera(drift: number, limit: number): Point {
    const sway = now.still ? 0 : phoneFirst() ? 14 : 9, t = now.time;
    return [
      clamp(-pointer.lookX * 46 + Math.sin(t * .21) * sway + drift, -limit, limit),
      -pointer.lookY * 26 + Math.cos(t * .17) * sway * .5,
    ];
  }
  let petals = 0; // how many are in the air, 0..1
  function drawScene(asked: number, view: Shot, move: Move) {
    let i = asked;
    while (i > 0 && !plateOf(i)) i--;
    const { shift = [0, 0], drift = 0 } = move;
    if (move.show !== "people") drawPlace(i, view, move, shift, drift);
    // Petals drift behind the people, never across a face.
    if (move.show !== "people" && petals > 0 && !now.still) lights.petals({ width, height, quiet: now.quiet, hush: now.hush }, now.time, petals);
    if (move.show === "place") return;
    const people = move.people ?? { walk: move.walk, shift }, narrow = phoneFirst();
    const spot = {
      res: res(),
      c: [(view.c[0] + people.shift[0]) * dpr, (view.c[1] + people.shift[1]) * dpr],
      s: view.s * dpr,
      dolly: people.walk * (narrow ? .3 : 1),
      cam: camera(drift, 400),
      f: SCENES[i].focus,
    };
    for (const layer of SCENES[i].layers) if (!move.without?.includes(layer.picture)) drawLayer(layer, spot, narrow, move.enter ?? 1);
  }
  function drawPlace(i: number, view: Shot, move: Move, shift: Point, drift: number) {
    const scene = SCENES[i], found = plateOf(i);
    if (!found) return;
    const { plate, box, around } = found, t = now.time, s = view.s * dpr, f = scene.focus;
    // Buildings bend if a painting is pushed too far, so the place itself holds back.
    const cam = camera(drift, 56), dolly = clamp(move.walk * .62, -.08, .1);
    const depth = picture(`${scene.name}-mask`);
    const living = i === 0 && !now.still && climb;
    blend.off();
    sheet("scene", {
      res: res(), c: [(view.c[0] + shift[0]) * dpr, (view.c[1] + shift[1]) * dpr], s, dolly, cam, f,
      tex: plate.texture, mask: depth ?? blank, box, size: WIDE, sun: scene.sun, t: now.still ? 0 : t,
      lod: Math.max(0, Math.log2(plate.width / box[2] / s)),
      dusk: [now.dusk.amount * scene.dusk, now.dusk.side === "right" ? 1 : -1, now.dusk.edge, 0],
      lamp: i === 0 ? [now.lamp < 0 ? -250 : 290, now.lamp < 0 ? -80 : -120, Math.abs(now.lamp) * .75] : [0, 0, 0],
      crew: crewTexture, crewBox: CREW.box, crewPart: crewPart ?? [1, 1], hasCrew: { int: i === 0 && crewPart ? 1 : 0 },
      wide: around ?? plate.texture, hasWide: { int: around ? 1 : 0 },
      live: litStairs, liveBox: pathBox, hasLive: { int: living ? 1 : 0 },
    });
    if (now.still || living) return;
    lights.path(scene.path, t, move.lead ?? 0, view.s, point => {
      const [x, y] = point, d = depth ? point[2] : 0;
      point[0] = view.c[0] + shift[0] + (x + cam[0] * (d - .35) + (x - f[0]) * dolly * d) * view.s;
      point[1] = view.c[1] + shift[1] + (y + cam[1] * (d - .35) + (y - f[1]) * dolly * d) * view.s;
    });
  }

  // Where a layer stands: phones have their own place for it, and on wide
  // screens the plaza's table makes room for the words as you come in.
  function standing(layer: Layer, enter: number) {
    const { phone, shadow } = layer, narrow = phoneFirst();
    // A whole figure painted for phones stands in on a wide screen until the closer one arrives, and the other way round.
    const own = phone && (narrow ? !phone.picture || pictures.has(phone.picture) : !!phone.picture && !pictures.has(layer.picture) && pictures.has(phone.picture));
    if (own) return {
      name: phone.picture ?? layer.picture,
      at: layer.at.map((v, n) => mix(v, phone.at[n], enter)) as Point,
      box: layer.box.map((v, n) => mix(v, phone.box[n], enter)) as Point,
      shadow: phone.shadow, full: phone.full,
    };
    const aside = layer.slide && !narrow ? clamp(150 + (width / height * 941 - 1505) * .17, width / height < 1.45 ? 175 : 130, 250) * enter : 0;
    return {
      name: layer.picture,
      at: [layer.at[0] + aside, layer.at[1]] as Point,
      box: layer.box,
      shadow: shadow && { at: [shadow.at[0] + aside, shadow.at[1]] as Point, box: shadow.box },
      full: undefined,
    };
  }
  function drawLayer(layer: Layer, spot: Uniforms, narrow: boolean, enter: number) {
    if (layer.corner) { if (!narrow) drawCorner(layer, layer.corner, spot.cam as Point); return; }
    const where = standing(layer, enter), found = pictures.get(where.name);
    if (!found) return;
    const t = now.time, alive = layer.glow && !now.still;
    const here = arriving(found);
    const values: Uniforms = {
      ...spot, tex: found.texture, d: layer.d, tint: [1, 1, 1], soften: 0, shadow: 0,
      at: [where.at[0], where.at[1] + (alive ? Math.sin(t * .9) * 3 : 0)], box: where.box,
      alpha: here * (alive ? .9 + .06 * Math.sin(t * 1.7) + .025 * Math.sin(t * 9) : 1),
    };
    blend.over();
    if (where.shadow) figures.show(figures.flat, false, { ...values, ...where.shadow, shadow: .62, alpha: here * smooth(enter * 2) });
    if (!layer.cast) { figures.show(figures.flat, false, values); return; }
    // Whoever arrives at the phone sees its story from the start. As long as the
    // app has not yet become that phone, the three wait: a calm second, back and forth.
    if (layer.cast === "business") {
      if (turn - met > 1) { began = t - OPENING; came = t; waiting = true; }
      met = turn;
      if (waiting) began = t - OPENING - .5 + .5 * Math.cos(2 * (t - came));
      waiting &&= now.p < SCREEN[1];
    }
    drawPeople(layer.cast, where.full, layer.cast === "business" && !now.held ? t - began : t, pointer.near * enter, 1, values);
  }
  let met = -9, came = 0, began = 0, waiting = false; // the last frame that showed the people with the phone, when that began, and their story
  // Someone who arrives after the glass could open fades in.
  const arriving = ({ born }: Picture) => now.dt && born > opened ? smooth((performance.now() - born) / 500) : 1;
  // A group in conversation. `watch`: how much they notice the pointer, 0..1.
  function drawPeople(name: CastName, full: Full | undefined, time: number, watch: number, strength: number, values: Uniforms) {
    const people = figures.troupe(name, full);
    if (!now.still) {
      const { poses, looks, demo } = CASTS[name].draw(time, { x: pointer.lookX * watch, y: pointer.lookY * watch }, strength);
      // The founders' sketch becomes the app's first page, both ways. Any later one gives way to it.
      if (demo && strength === 1) demo.fade = Math.max(demo.fade, 1 - smooth(ramp(now.p, [SCREEN[1], SCREEN[1] + .25])));
      people.bendTo(poses, looks, demo);
    }
    people.draw(!now.still, { ...values, stock, reserved }, picture(`${name}-heads`));
  }
  // Leaves that hang from the window's own corner.
  const corners = new Map<Layer, Sheet>();
  function drawCorner(layer: Layer, { cell, box: [w, h] }: NonNullable<Layer["corner"]>, cam: Point) {
    const tex = picture(layer.picture);
    if (!tex) return;
    const sway = now.still ? 0 : Math.sin(now.time * .5) * 3, unit = Math.max(width / 1672, height / 941) * dpr;
    const piece = corners.get(layer) ?? figures.corner(cell);
    corners.set(layer, piece);
    blend.over();
    figures.show(piece, false, {
      ...onGlass(tex), c: [canvas.width, 0], box: [w * unit, h * unit],
      at: [(-w / 2 + 24 + sway + cam[0] * .7) * unit, (h / 2 - 16 + cam[1] * .7) * unit],
      tint: [.94, .92, .9], soften: .6,
    });
  }
  // A picture placed straight on the screen, in screen pixels.
  const onGlass = (tex: WebGLTexture): Uniforms => ({
    res: res(), c: [0, 0], at: [0, 0], s: 1, dolly: 0, d: .35, f: [0, 0], cam: [0, 0], tex, tint: [1, 1, 1], alpha: 1, soften: 0, shadow: 0,
  });

  // Golden dust floats in the air you are standing in.
  function air(amount: number) {
    if (amount <= 0) return;
    const middle = { x: width / 2, y: height * .44, size: width };
    lights.dust({ width, height, bulb: middle, quiet: now.quiet, hush: now.hush }, now.time, now.dt, pointer, amount);
  }

  // ---- the journey ----------------------------------------------------------
  // How far you have walked into each scene: near people come closer all the while.
  const walked = (i: number, p: number) => [
    .24 * smooth(ramp(p, [.35, 2.1])) + .07 * ramp(p, [2.1, COLUMN[1]]),
    .13 * ramp(p, [COLUMN[0], SCREEN[1]]),
    .13 * ramp(p, [SCREEN[0], SUNRISE[1]]),
    .10 * ramp(p, [SUNRISE[0], END]),
  ][i];
  // The golden light that shows the way out, tied to the scroll.
  const leading = (i: number, p: number) => {
    const out = [COLUMN[0], SCREEN[0], SUNRISE[0]][i];
    return out ? ramp(p, [out - .45, out + .25]) : 0; // it sets off once you have left the stop
  };
  const clip = (from: number, to: number) => {
    const a = Math.round(clamp(from, 0, width) * dpr), b = Math.round(clamp(to, 0, width) * dpr);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(a, 0, Math.max(0, b - a), canvas.height);
  };

  function outside(p: number) {
    // The bulb grows by a steady ratio from the very first scroll, so it answers
    // at once, then rushes past you; the world settles as the glass goes by.
    const u = ramp(p, GLASS), Z = .905, grow = Math.exp(-Math.log(1 - Z) * u * (.3 + .7 * u)), z = 1 - 1 / grow;
    const { hover } = now, narrow = phoneFirst(), s0 = bulb.size / ART, s = s0 * grow, tilt = hover.tilt * Math.PI / 180;
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const aim = smooth(ramp(p, [.02, 1.25])), drop = narrow ? smooth(ramp(p, [.22, 1.25])) : aim;
    // The hover turns about the middle of the stage; carry the pin with it.
    const from = [(PIN[0] - 627) * s0, (PIN[1] - ART * .49) * s0];
    const rest = [
      bulb.x + bulb.size / 2 + from[0] * cos - from[1] * sin,
      bulb.y + bulb.size * .49 + hover.y + from[0] * sin + from[1] * cos,
    ];
    const at: Point = [mix(rest[0], width / 2, aim), mix(rest[1], height / 2, drop)];
    const view = through(p, z, z / Z, s, s0, at, aim, drop);
    // Once the glass has passed every edge of the window there is only the world.
    const edges = [[0, 0], [width, 0], [0, height], [width, height], [width / 2, height], [0, height / 2], [width, height / 2]];
    const inside = u >= 1 || edges.every(([x, y]) => outlines.fromGlass(PIN[0] + (x - at[0]) / s, PIN[1] + (y - at[1]) / s) < -66);
    const pose: Uniforms = { res: res(), at: [at[0] * dpr, at[1] * dpr], pin: PIN, s: s * dpr, turn: tilt, sdf: outlines.texture };
    petals = ramp(u, [.62, .9]);
    const reveal = plateOf(0) ? smooth(ramp(p, HANDOVER)) : 0;
    if (reveal > 0) {
      drawCrew(view.s);
      gl.bindFramebuffer(gl.FRAMEBUFFER, inside ? null : behind);
      gl.viewport(0, 0, canvas.width, canvas.height);
      drawScene(0, view, { walk: walked(0, p), enter: smooth(ramp(u, narrow ? [.3, 1] : [.5, 1])) });
      if (u < 1) curtain(at, s0 / (1 - z * .955), smooth(ramp(u, [.2, .42])));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    if (!inside) {
      const corner: Point = [(at[0] - PIN[0] * s) * dpr, (at[1] - PIN[1] * s) * dpr];
      blend.off();
      sheet("halo", { res: res(), at: corner, s: s * dpr, open: smooth(u * 4), stacked: narrow ? 1 : 0 });
      lights.bulb(p, now.motes.time, now.motes.edge, bulb.size, grow, smooth(u * 5), (x, y) => {
        const dx = (x * ART - PIN[0]) * s, dy = (y * ART - PIN[1]) * s;
        return [at[0] + dx * cos - dy * sin, at[1] + dx * sin + dy * cos];
      }, pose);
      const setting = { width, height, bulb: { x: at[0], y: at[1], size: bulb.size }, quiet: now.quiet, hush: now.hush, top: now.top };
      lights.glitter(setting, now.time, now.dt, grow, pointer, glitter, pose);
      blend.screen();
      const fine = plain && picture("bulb-fine");
      sheet("painting", { ...pose, art, plain, fine, detail: fine ? detail : 0 });
      blend.over();
      if (grow < 4) sheet("pool", {
        res: res(), at: [corner[0], corner[1] - hover.y * (1 - drop) * dpr], s: s * dpr, // it stays on the ground as the bulb floats
        grow: [hover.poolX, hover.poolY], light: hover.poolLight * (1 - ramp(grow, [1.6, 4])),
      });
      if (reveal > 0) sheet("glass", {
        ...pose, world: behindTexture, rim: picture("rim"), show: reveal,
        crisp: ramp(grow, [1.1, 1.7]), flash: .1 * Math.sin(Math.PI * ramp(grow, [1.9, 3.9])) ** 2,
      });
    }
    air(petals);
    // The first use of a drawing takes the graphics card a moment. Take those
    // moments one by one while the bulb rests, not all at once on the way in.
    if (p === 0 && rehearsed < 4 && !now.still && glitter > .9 && plateOf(0)) {
      const step = rehearsed++, faint = 1e-4;
      if (step === 0) drawCrew(view.s);
      else if (step === 1) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, behind);
        gl.viewport(0, 0, canvas.width, canvas.height);
        drawScene(0, view, { walk: walked(0, p), enter: 0 });
        curtain(at, s0, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else if (step === 2) {
        blend.over();
        sheet("glass", { ...pose, world: behindTexture, rim: picture("rim"), show: 0, crisp: 0, flash: 0 });
      } else {
        lights.petals({ width, height, quiet: now.quiet, hush: now.hush }, now.time, faint);
        air(faint);
      }
    }
  }
  // The world stands far behind the glass, so it hardly grows at all. While the
  // painting hands over to it, it stays locked to the glass.
  function through(p: number, z: number, go: number, s: number, s0: number, at: Point, aim: number, drop: number): Shot {
    const F = shot(0), w0 = s0 * 1.1005, r = F.s / w0, a = .905 * r / (r - 1), grows = r > 1.02;
    const far = grows ? w0 / (1 - z / a) : mix(w0, F.s, go), m = grows ? (far / w0 - 1) / (r - 1) : go;
    const free = smooth(ramp(p, [.12, 1])), hold = [at[0] + (627 - PIN[0]) * s, at[1] + (517.5 - PIN[1]) * s];
    const x = mix(bulb.x + bulb.size / 2, F.c[0], aim * .6 + m * .4), y = mix(bulb.y + 517.5 * s0, F.c[1], drop * .6 + m * .4);
    return { s: mix(s * 1.1005, far, free), c: [mix(hold[0], x, free), mix(hold[1], y, free)] };
  }
  // Wisteria hangs just behind the glass, so you part it as you come through.
  function curtain(at: Point, size: number, alpha: number) {
    const leaves = picture("leaves");
    if (!leaves) return;
    blend.over();
    figures.show(figures.flat, false, {
      ...onGlass(leaves), c: [at[0] * dpr, (at[1] + 82 * size) * dpr], box: [1100 * size * dpr, 1060 * size * dpr],
      d: 1.35, cam: [-pointer.lookX * 60 * dpr, -pointer.lookY * 30 * dpr], tint: [.92, .92, .92], alpha,
    });
  }

  function world(p: number) {
    petals = 1;
    if (p < COLUMN[1] || !plateOf(1)) drawCrew(shot(0).s * 1.15); // the plaza stands in for a place that is missing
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
    const q = ramp(p, COLUMN), k = mix(q, smooth(q), .5), rest = (1 - k) ** 2, far = width * .55;
    const tall = height * 1.36, wide = tall * 2 / 3, x = mix(-wide * .62, width + wide * .62, k);
    const A = shot(0), near = 1 + .4 * k, there = [-300, -40];
    const from: Shot = { s: A.s * near, c: [A.c[0] + there[0] * A.s * (1 - near), A.c[1] + there[1] * A.s * (1 - near)] };
    clip(x, width);
    drawScene(0, from, {
      walk: walked(0, p), drift: 130 * k, shift: [far * k * k, 0],
      people: { walk: walked(0, p) + .3 * k, shift: [far * 1.35 * k * k, height * .12 * k * k] },
    });
    clip(0, x);
    drawScene(1, shot(1), {
      walk: walked(1, p), drift: -130 * (1 - k), shift: [-far * rest, 0],
      people: { walk: walked(1, p), shift: [-far * 1.35 * rest, 0] },
    });
    gl.disable(gl.SCISSOR_TEST);
    const column = picture("column");
    if (!column) return;
    blend.over();
    figures.show(figures.flat, false, {
      ...onGlass(column), at: [x * dpr, height / 2 * dpr], box: [wide * dpr, tall * dpr], tint: [.96, .88, .78], soften: .8,
    });
  }

  // The sun opens like a second bulb, behind the people: you walk past them into it.
  function intoTheSun(p: number) {
    const q = ramp(p, SUNRISE), k = smooth(ramp(q, [.1, .95])), leave = smooth(ramp(q, [.05, .72]));
    const open = (Math.exp(3.2 * ramp(q, [.12, .86])) - 1) / (Math.exp(3.2) - 1);
    const sunOf = (v: Shot, n: number): Point => [v.c[0] + SCENES[n].sun[0] * v.s, v.c[1] + SCENES[n].sun[1] * v.s];
    // Grow a view about its own sun.
    const about = (v: Shot, n: number, by: number): Shot => {
      const [x, y] = sunOf(v, n);
      return { s: v.s * by, c: [x - SCENES[n].sun[0] * v.s * by, y - SCENES[n].sun[1] * v.s * by] };
    };
    const A = shot(2), B = about(shot(3), 3, mix(.7, 1, k)), a = sunOf(A, 2), b = sunOf(B, 3), across = smooth(ramp(k, [.35, .9])); // it opens on the sun, and drifts over once it is large
    const c: Point = [mix(a[0], b[0], across), mix(a[1], b[1], across)], slide: Point = [c[0] - b[0], c[1] - b[1]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, behind);
    drawScene(3, B, { walk: walked(3, p), shift: slide, people: { walk: walked(3, p), shift: [slide[0] + width * .34 * (1 - k), slide[1]] } });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    drawScene(2, about(A, 2, 1 + .55 * leave), { walk: walked(2, p), lead: leading(2, p), show: "place" });
    blend.over();
    sheet("sunrise", {
      world: behindTexture, res: res(), at: [c[0] * dpr, c[1] * dpr],
      r: open * Math.hypot(width, height) * 1.12 * dpr, w: mix(40, 150, open) * dpr, k: smooth(q / .16) * (1 - ramp(q, [.72, .9])),
    });
    if (leave < 1) drawScene(2, { ...A, s: A.s * (1 + .5 * leave) }, {
      walk: walked(2, p), show: "people",
      people: { walk: walked(2, p) + .5 * leave, shift: [-width * .95 * leave, height * .16 * leave] },
    });
  }

  // Where points of a layer's picture are on the screen.
  function onScreen(i: number, name: string, points: Point[], view: Shot, walk: number): Point[] {
    const scene = SCENES[i], layer = scene.layers.find(l => l.picture === name)!, { at, box, full } = standing(layer, 1), cam = camera(0, 400);
    const [w, h] = full?.size ?? [1536, 1024], k = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    return points.map(([x, y]) => {
      const u = [at[0] + ((x * k + ox) / w - .5) * box[0], at[1] + ((y * k + oy) / h - .5) * box[1]];
      return u.map((v, n) => view.c[n] + (v + cam[n] * (layer.d - .35) + (v - scene.focus[n]) * walk * layer.d) * view.s) as Point;
    });
  }
  // The first sketch on the board grows, turns into a finished app while it
  // fills the screen, then settles into the phone in the next scene.
  function sketchToApp(p: number) {
    const k = ramp(p, SCREEN), first = k < .5, i = first ? 1 : 2, view = shot(i);
    const e = soft(first ? k * 2 : 2 - k * 2), walk = walked(i, p) + e * .16;
    const from = first ? onScreen(1, "board", SKETCH, view, walk) : onScreen(2, "business", PHONE, view, walk);
    // The founders pass in front of the opening sketch as you walk up to it.
    const leave = first ? smooth(ramp(k, [.02, .44])) : 0;
    drawScene(i, view, { walk, lead: leading(i, p), without: first ? ["founders"] : [] });
    // Tall enough to cover the screen, with the picture at the top of the app in the middle.
    const w = Math.max(width * 1.16, height * 1.42), h = w * 1.9, top = height * .5 - h * .3, side = width / 2 - w * (phoneFirst() ? .64 : .5);
    const full: Point[] = [[side, top], [side + w, top], [side + w, top + h], [side, top + h]];
    const span = (c: Point[]) => [Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1])];
    // Grow by a steady ratio, not a steady amount, so it reads as coming closer.
    const more = w / span(from)[0], grown = (Math.exp(e * Math.log(more)) - 1) / (more - 1);
    const at = from.map((c, n): Point => [mix(c[0], full[n][0], grown), mix(c[1], full[n][1], grown)]);
    const point = (u: number, v: number): Point =>
      [0, 1].map(n => mix(mix(at[0][n], at[1][n], u), mix(at[3][n], at[2][n], u), v)) as Point;
    // The painting comes in first; the frame changes only when it has left the window.
    const early = smooth((k - .24) / .26), real = smooth((k - .42) / .08), alpha = first ? 1 : smooth(e / .05);
    const panel = (a: Point, b: Point, round: number, values: Uniforms) => {
      const corner = [point(a[0], a[1]), point(b[0], a[1]), point(b[0], b[1]), point(a[0], b[1])], [sw, sh] = span(corner);
      sheet("screen", {
        res: res(), corner: corner.flat().map(v => v * dpr), span: [sw * dpr, sh * dpr], round: round * sw * dpr,
        sketch, app, real, plain: 0, ink: [.09, .07, .06], alpha, ...values,
      });
    };
    blend.over();
    if (real > 0) panel([-.055, -.026], [1.055, 1.026], .15, { plain: 1, alpha: alpha * real });
    panel([0, 0], [1, 1], .11, {});
    // Full size, the little picture turns out to be a real place.
    const vista = picture("vista"), rich = smooth(ramp(e, [.35, .8])) * early;
    if (vista && rich > 0) panel([.06, .0947], [.94, .5105], .068, { sketch: vista, app: vista, alpha: rich });
    if (first && leave < 1) drawScene(1, { ...view, s: view.s * (1 + .7 * leave) }, {
      walk, show: "people", without: ["board"], people: { walk, shift: [width * .1 * leave, height * .85 * leave * leave] },
    });
  }

  // Copying a canvas to the graphics card is dear, so once the opening has
  // settled only the part of the painting where people move is copied.
  const busy = [200, 264, 872, 580], crop = document.createElement("canvas"), cropped = crop.getContext("2d", { alpha: false });
  let whole = 0; // seconds for which all of it still goes over
  let ahead = false; // the moving part is already cut out
  const corner = () => busy.slice(0, 2).map(at => Math.floor(at * painting.width / ART));
  function cutOut() {
    const [x, y] = corner(), [w, h] = busy.slice(2).map(size => Math.ceil(size * painting.width / ART));
    if (crop.width !== w || crop.height !== h) { crop.width = w; crop.height = h; }
    cropped!.drawImage(painting, x, y, w, h, 0, 0, w, h);
  }
  function copyPainting(all: boolean, { p, dt }: Frame) {
    // Someone who scrolls in early has skipped the opening's last light: once is enough.
    if (all || !cropped || whole > 0) { whole = p > .05 ? 0 : whole - dt; g!.fill(art, painting, { clear: false }); return; }
    if (!ahead) cutOut();
    const [x, y] = corner();
    gl.bindTexture(gl.TEXTURE_2D, art);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, crop);
  }

  let glitter = 0, detail = 0, gone = false, turn = 0, copied = 0, rehearsed = 0;
  // Everything the pointer moves follows it softly.
  function follow({ dt, still }: Frame) {
    const ease = 1 - Math.exp(-dt * 7), look = still ? 0 : 1 - Math.exp(-dt * 3.6), was = [pointer.x, pointer.y];
    pointer.near += (pointer.toNear - pointer.near) * (1 - Math.exp(-dt * 3));
    if (pointer.near < .02 && pointer.toNear) { pointer.x = pointer.toX; pointer.y = pointer.toY; }
    else { pointer.x += (pointer.toX - pointer.x) * ease; pointer.y += (pointer.toY - pointer.y) * ease; }
    if (dt) {
      pointer.vx = clamp((pointer.x - was[0]) / dt, -900, 900);
      pointer.vy = clamp((pointer.y - was[1]) / dt, -900, 900);
    }
    const aim = pointer.toNear ? [pointer.toX / width * 2 - 1, pointer.toY / height * 2 - 1] : [0, 0];
    pointer.lookX += (aim[0] - pointer.lookX) * look;
    pointer.lookY += (aim[1] - pointer.lookY) * look;
  }
  function draw(frame: Frame) {
    now = frame;
    if (stale || density !== (devicePixelRatio || 1)) fit();
    follow(frame);
    glitter = frame.still ? 1 : glitter + (1 - glitter) * (1 - Math.exp(-frame.dt * 1.4));
    if (picture("bulb-fine")) detail = frame.still ? 1 : detail + (1 - detail) * (1 - Math.exp(-frame.dt * 1.6));
    turn++;
    // Past the hand-over only the painted rim still shows, and that never moves:
    // a glance now and then is enough, for a page that opened part-way down.
    if ((frame.p <= HANDOVER[1] && !frame.hold) || (frame.p < GLASS[1] && turn % 30 === 0 && frame.p > HANDOVER[1])) {
      copyPainting(frame.still || copied !== painting.width, frame);
      copied = painting.width;
    }
    // Cut it out right after it is painted. Safari stumbles when it has to be cut and sent at once.
    ahead = frame.hold && !!cropped && whole <= 0 && copied === painting.width;
    if (ahead) cutOut();
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (frame.p < GLASS[1]) outside(frame.p);
    else world(frame.p);
  }

  return {
    draw,
    // Just enough to open the glass: a light copy of the first place stands in,
    // but never without its people. One that cannot be had does not keep it shut.
    async loadFirst() {
      const hopeful = [mask(0), loadStairs(), ...COMPANY.map(name => pictures.load(name))].map(coming => coming.catch(() => {}));
      await Promise.all([pictures.load("rim"), far(0), ...hopeful]);
      await rehearse(0, phoneFirst());
      opened = performance.now();
      ready.add(0);
    },
    // Then every place in the order you meet them, or the one you asked for first.
    async loadRest(asked: () => number) {
      const left = SCENES.map((_, i) => i);
      while (left.length && !gone) {
        const next = left.includes(asked()) ? asked() : left[0];
        left.splice(left.indexOf(next), 1);
        await loadScene(next);
      }
    },
    ready: (scene: number) => ready.has(scene),
    resize(w: number, h: number, rest: Bulb) {
      bulb = rest;
      if (w === width && h === height) return;
      const narrow = phoneFirst();
      width = w;
      height = h;
      stale = true;
      pace.reset();
      quality = 1;
      lights.scatter(w, h);
      if (narrow !== phoneFirst()) for (const i of begun) void loadScene(i);
    },
    point(x: number, y: number, near: boolean) {
      if (near) { pointer.toX = x; pointer.toY = y; }
      pointer.toNear = near ? 1 : 0;
    },
    dim() { glitter = detail = 0; whole = 2; }, // the glitter and the fine detail fade in again after the opening
    // Draw fewer pixels, as few as seven in ten each way, while this computer cannot keep up.
    pace(dt: number) {
      const next = pace.next(dt);
      if (next !== quality) { quality = next; stale = true; }
    },
    stop() { gone = true; pictures.dispose(); },
    dispose() { this.stop(); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
export type Engine = NonNullable<ReturnType<typeof createEngine>>;
