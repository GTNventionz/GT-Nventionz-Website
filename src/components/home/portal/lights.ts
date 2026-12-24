// The loose lights: the bulb's own, the glitter over the whole stage, the light
// that runs up the golden path, and the petals and dust in the world's air.
import { makeMotes, moteAt } from "../creators/column";
import { makeFlecks, place, stir, type Pointer, type Setting } from "./glitter";
import type { Gl, Uniforms } from "./gl";
import type { PathPoint } from "./scenes";
import type { Point } from "./skin";
import { clamp, mix, smooth } from "./timeline";

export const TRAIL = 49;
export const POOL = 9;
const SPEED = .085;
const PULSES = 4;
const PETALS = 22;

export function createLights({ gl, pick, bind, buffer, blend, texture, fill }: Gl, screen: () => { res: number[]; dpr: number }) {
  const motes = makeMotes(), moteData = new Float32Array(motes.length * 4), moteBuffer = buffer();
  let flecks = makeFlecks(0, 0), fleckData = new Float32Array(0);
  let dust = makeFlecks(0, 0), dustData = new Float32Array(0);
  const fleckBuffer = buffer(), dustBuffer = buffer();
  const sparks = makePathLights(), sparkBuffer = buffer();
  const petalData = new Float32Array(PETALS * 4), petalBuffer = buffer();
  const sprite = texture(), orb = texture(), halo = texture(), gold = texture();
  fill(sprite, brightPoint());
  fill(orb, brightPoint([
    [0, "#fffef2"], [.16, "#fff9dbf8"], [.34, "#ffe087d8"], [.55, "#ffc34a84"], [.8, "#ffb63820"], [1, "#ffb63800"],
  ]));
  fill(halo, brightPoint([
    [0, "#fff3c2"], [.16, "#ffdc80ad"], [.3, "#ffcc5e80"], [.55, "#ffc04a49"],
    [.78, "#ffb6381c"], [.92, "#ffb63806"], [.97, "#ffb63801"], [1, "#ffb63800"],
  ]));
  fill(gold, brightPoint([[0, "#ffc34a"], [.25, "#ffbe43df"], [.55, "#ffb63880"], [.8, "#ffad3420"], [1, "#ffad3400"]]));

  function points(name: "lights" | "petals", into: WebGLBuffer, data: Float32Array, values: Uniforms) {
    pick(name, { ...screen(), ...values });
    gl.bindBuffer(gl.ARRAY_BUFFER, into);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    bind(0, into, 4);
    bind(1, null);
    gl.drawArrays(gl.POINTS, 0, data.length / 4);
  }

  return {
    // As many flecks as the window has room for, so a phone is never crowded.
    scatter(width: number, height: number) {
      const area = width * height;
      flecks = makeFlecks(Math.round(clamp(area / 6800, 56, 260)), Math.round(clamp(area / 48000, 14, 28)));
      dust = makeFlecks(Math.round(clamp(area / 19000, 22, 90)), 0, 5);
      fleckData = new Float32Array(flecks.length * 4);
      dustData = new Float32Array(dust.length * 4);
    },

    // The bulb's own lights, coming out from behind it. `onto` takes a point of
    // the bulb's box (0..1) to the screen. They keep clear of the words.
    bulb(p: number, time: number, edge: number, size: number, grow: number, free: number, onto: (x: number, y: number) => Point, pose: Uniforms) {
      motes.forEach((mote, i) => {
        const { x, y, alpha } = moteAt(mote, p, time), radius = mote.size * size / 824 * 3, [px, py] = onto(x, y);
        const clear = edge < 0 ? 1 : clamp((px - radius - edge) / (size * .14));
        moteData.set([px, py, radius * Math.min(3, grow ** .7), Math.min(1, alpha * mix(clear, 1, free))], i * 4);
      });
      blend.over();
      points("lights", moteBuffer, moteData, { ...pose, sprite, amount: 1, behind: 1, star: 0 });
    },

    glitter(setting: Setting, time: number, dt: number, grow: number, pointer: Pointer, amount: number, pose: Uniforms) {
      stir(flecks, fleckData, pointer, dt);
      place(flecks, fleckData, setting, time, grow);
      blend.add();
      points("lights", fleckBuffer, fleckData, { ...pose, sprite, amount, behind: 1, star: 1 });
    },

    // Light runs up the golden path towards the sun. Three pulses wander up it;
    // a fourth, brighter one runs ahead of you to the way out (`lead`, 0..1).
    path(line: PathPoint[], time: number, lead: number, scale: number, onto: Project) {
      const { trails, pools, halos, orbs } = sparks(line, time, lead, scale, onto);
      blend.add();
      points("lights", sparkBuffer, trails, { sprite: gold, amount: 1, behind: 0, star: 0 });
      points("lights", sparkBuffer, pools, { sprite: gold, amount: 1, behind: 0, star: 0 });
      points("lights", sparkBuffer, halos, { sprite: halo, amount: 1, behind: 0, star: 0 });
      points("lights", sparkBuffer, orbs, { sprite: orb, amount: 1, behind: 0, star: 0 });
    },

    // They shrink away before they reach the words.
    petals({ width, height, quiet, hush = 0 }: Pick<Setting, "width" | "height" | "quiet" | "hush">, t: number, amount: number) {
      for (let i = 0; i < PETALS; i++) {
        const seed = (i * .618034) % 1, far = .45 + ((i * .414) % 1) * .75;
        const across = (seed * 3.7 + t * .012 * far + Math.sin(t * .5 + i) * .022) % 1.15 - .07;
        const fall = (t * (.022 + seed * .02) + seed * 7) % 1.25 - .1;
        const x = across * width, y = fall * height;
        const away = quiet ? Math.hypot(Math.max(quiet.left - x, 0, x - quiet.right), Math.max(quiet.top - y, 0, y - quiet.bottom)) : 999;
        petalData[i * 4] = x;
        petalData[i * 4 + 1] = y;
        petalData[i * 4 + 2] = (3.5 + seed * 4.5) * far * Math.min(1.25, height / 800) * mix(1, smooth((away - 20) / 60), Math.min(1, hush * 3));
        petalData[i * 4 + 3] = t * (.5 + seed) + i * 2;
      }
      blend.over();
      points("petals", petalBuffer, petalData, { amount });
    },

    dust(setting: Setting, time: number, dt: number, pointer: Pointer, amount: number) {
      stir(dust, dustData, pointer, dt);
      place(dust, dustData, setting, time, 1);
      blend.over();
      points("lights", dustBuffer, dustData, { sprite, amount: amount * .8, behind: 0, star: 2 });
    },
  };
}

// Move x and y to screen pixels in place so every spark can reuse the same point.
type Project = (point: PathPoint) => void;

export function makePathLights() {
  const orbs = new Float32Array(PULSES * 4), halos = new Float32Array(PULSES * 4);
  const pools = new Float32Array(PULSES * POOL * 4), trails = new Float32Array(PULSES * TRAIL * 4);
  const lights = { orbs, halos, pools, trails };
  const point: PathPoint = [0, 0, 0, 0];

  return (line: PathPoint[], time: number, lead: number, scale: number, onto: Project) => {
    const route = walkAlong(line), length = scale * route.length;
    for (let c = 0, n = 0; c < PULSES; c++) {
      const guide = c === PULSES - 1, head = guide ? lead : (time * SPEED + c / 3) % 1;
      // Hold the light through the last turn, especially close to the plaza sun.
      const exit = clamp(1 - (1 - head) / (.7 * SPEED));
      const fade = smooth(head / (.4 * SPEED)) * (1 - smooth(exit * exit));
      route.at(head, point);
      onto(point);
      const [x, y, depth, width] = point;
      // Let the body shrink more slowly where the painted glow narrows.
      const size = width * mix(.55, 1 / 3, smooth(width / 44));
      const body = Math.max(2, size * scale * (guide ? 1.1 : 1)), lift = body * 1.1;
      const k = c * 4;
      orbs[k] = halos[k] = x;
      orbs[k + 1] = halos[k + 1] = y - lift;
      orbs[k + 2] = body * 1.4;
      orbs[k + 3] = fade * (guide ? 1 : .92);
      halos[k + 2] = body * 2.5;
      halos[k + 3] = fade * (guide ? .88 : .52);

      const strength = fade * (guide ? 1.9 : 1);
      let u = head, height = lift;
      for (let j = 1; j <= TRAIL; j++, n += 4) {
        const t = j / TRAIL, taper = smooth(t), next = lift * (1 - smooth(t * 3));
        // The gold point is half as bright at .55 of its radius.
        const radius = mix(body * .9, Math.max(.77, body * .19), t) / .55;
        // Pack the points closer where the tail drops into the pool.
        u -= (radius * mix(.16, .21, taper) - (height - next)) / length;
        height = next;
        route.at(u, point);
        onto(point);
        trails[n] = point[0];
        trails[n + 1] = point[1] - height;
        trails[n + 2] = radius;
        trails[n + 3] = strength * .056 * (1 - taper) * smooth(u * length / radius);
      }

      // Overlap soft points along the painting so the pool turns with the path.
      const ground = fade * (guide ? 1.25 : 1) * mix(.1, .56, smooth((depth - .1) / .16));
      for (let j = 0; j < POOL; j++) {
        const t = j * 2 / (POOL - 1) - 1, i = (c * POOL + j) * 4;
        route.at(head + t * body * 1.2 / length, point);
        onto(point);
        pools[i] = point[0];
        pools[i + 1] = point[1];
        pools[i + 2] = Math.min(body * .6, point[3] * scale);
        pools[i + 3] = ground * .48 * (1 - .85 * t * t);
      }
    }
    return lights;
  };
}

const routes = new WeakMap<PathPoint[], ReturnType<typeof trace>>();

export function walkAlong(line: PathPoint[]) {
  let route = routes.get(line);
  if (!route) {
    route = trace(line);
    routes.set(line, route);
  }
  return route;
}

const distance = (a: PathPoint, b: PathPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Centripetal Catmull-Rom keeps the long straights from pulling a tight bend wide.
function trace(line: PathPoint[]) {
  const span = line.map((p, i) => i ? Math.sqrt(distance(line[i - 1], p)) : 0);
  const slopes = line.map((p, i) => {
    const a = line[i - 1], b = line[i + 1], left = span[i], right = span[i + 1];
    function slope(k: number) {
      if (!a) return (b[k] - p[k]) / right;
      if (!b) return (p[k] - a[k]) / left;
      return ((p[k] - a[k]) * right / left + (b[k] - p[k]) * left / right) / (left + right);
    }
    return [slope(0), slope(1)];
  });

  // Measure the curve once in subpixel steps so speed depends only on distance.
  const samples = [line[0]], lengths = [0];
  let length = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], steps = Math.ceil(distance(a, b) * 4);
    for (let j = 1; j <= steps; j++) {
      const t = j / steps, s = 1 - t;
      const bend = (k: number) => mix(a[k], b[k], smooth(t)) + span[i] * s * t * (s * slopes[i - 1][k] - t * slopes[i][k]);
      const next: PathPoint = [bend(0), bend(1), mix(a[2], b[2], t), mix(a[3], b[3], t)];
      length += distance(samples[samples.length - 1], next);
      samples.push(next);
      lengths.push(length);
    }
  }

  function at(u: number, out: PathPoint = [0, 0, 0, 0]) {
    const d = clamp(u) * length;
    let low = 0, high = lengths.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (lengths[mid] < d) low = mid;
      else high = mid;
    }
    const t = (d - lengths[low]) / (lengths[high] - lengths[low]);
    for (let k = 0; k < 4; k++) out[k] = mix(samples[low][k], samples[high][k], t);
    return out;
  }
  return { length, at };
}

// By default, the same bright point the page's own light column uses.
function brightPoint(stops: [number, string][] = [
  [0, "#ffffff"], [.16, "#fff9e8"], [.3, "#ffe4a2e0"], [.55, "#ffc9667a"], [1, "#ffb84a00"],
]) {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const paint = dot.getContext("2d");
  if (!paint) return dot;
  paint.translate(32, 32);
  const halo = paint.createRadialGradient(0, 0, 0, 0, 0, 32);
  for (const [at, colour] of stops) halo.addColorStop(at, colour);
  paint.fillStyle = halo;
  paint.fillRect(-32, -32, 64, 64);
  return dot;
}
