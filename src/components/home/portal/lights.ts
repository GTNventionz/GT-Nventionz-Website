// The loose lights: the bulb's own, the glitter over the whole stage, the light
// that runs up the golden path, and the petals and dust in the world's air.
import { makeMotes, moteAt } from "../creators/column";
import { makeFlecks, place, stir, type Pointer, type Setting } from "./glitter";
import type { Gl, Uniforms } from "./gl";
import type { Point } from "./skin";
import { clamp, mix, smooth } from "./timeline";

const TRAIL = 26; // points in one pulse of light on the path
const PULSES = 4;
const PETALS = 22;

export function createLights({ gl, pick, bind, buffer, blend, texture, fill }: Gl, screen: () => { res: number[]; dpr: number }) {
  const motes = makeMotes(), moteData = new Float32Array(motes.length * 4), moteBuffer = buffer();
  let flecks = makeFlecks(0, 0), fleckData = new Float32Array(0);
  let dust = makeFlecks(0, 0), dustData = new Float32Array(0);
  const fleckBuffer = buffer(), dustBuffer = buffer();
  const sparkData = new Float32Array(PULSES * TRAIL * 4), sparkBuffer = buffer();
  const petalData = new Float32Array(PETALS * 4), petalBuffer = buffer();
  const sprite = texture();
  fill(sprite, brightPoint());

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
    // `onto` takes a point of the path to the screen, `near` 1 at your feet.
    path(line: Point[], time: number, lead: number, scale: number, onto: (at: Point, near: number) => Point) {
      const along = walkAlong(line);
      for (let c = 0, n = 0; c < PULSES; c++) {
        const guide = c === PULSES - 1, head = guide ? lead : (time * .085 + c / 3) % 1;
        const strength = (guide ? 1.9 : 1) * .5 * smooth(head * 9) * smooth((1 - head) * 6);
        for (let j = 0; j < TRAIL; j++, n += 4) {
          const u = head - j * .005, near = 1 - clamp(u), [x, y] = onto(along(u), near);
          sparkData[n] = x;
          sparkData[n + 1] = y;
          sparkData[n + 2] = (4 + near * 12) * scale * (1 - j / 40) * (guide ? 1.35 : 1);
          sparkData[n + 3] = u > 0 && u < 1 ? (1 - j / TRAIL) ** 2 * strength : 0;
        }
      }
      blend.add();
      points("lights", sparkBuffer, sparkData, { sprite, amount: 1, behind: 0, star: 0 });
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

// The point a share of the way (0..1) along a line.
function walkAlong(line: Point[]) {
  const lengths = line.map((q, i) => i ? Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) : 0);
  const total = lengths.reduce((a, b) => a + b, 0);
  return (u: number): Point => {
    let left = clamp(u) * total, i = 1;
    while (i < line.length - 1 && left > lengths[i]) left -= lengths[i++];
    const k = clamp(left / lengths[i]);
    return [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)];
  };
}

// The same bright point the page's own light column uses.
function brightPoint() {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const paint = dot.getContext("2d");
  if (!paint) return dot;
  const halo = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, colour] of [[0, "#ffffff"], [.16, "#fff9e8"], [.3, "#ffe4a2e0"], [.55, "#ffc9667a"], [1, "#ffb84a00"]] as const) {
    halo.addColorStop(at, colour);
  }
  paint.fillStyle = halo;
  paint.fillRect(0, 0, 64, 64);
  return dot;
}
