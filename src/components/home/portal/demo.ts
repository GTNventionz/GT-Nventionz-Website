// The host shows an app on his phone. He points at its button, touches it, and
// the screen changes under his finger: in stock, then reserved. Like everything
// that moves here it is a function of scene time.
import type { Box } from "./heads-data";
import { attachment, type Grid } from "./heads";
import { PHONE } from "./scenes";
import { grid, type Point, type Pose } from "./skin";
import { mix, smooth } from "./timeline";

// He touches it on these words: "what your customer sees" and "that's all",
// "run out of bread" and "in a second". Later the first page comes back. In
// between he draws his finger back this far, so that the page can be read.
type Tap = readonly [check: number, keep: number, home: number, back: number];
export const TAPS: readonly Tap[] = [[2.21, 4.54, 11.4, 26], [18.02, 20.24, 23.05, 16]];
export const POINTS = [3.65, 19.03]; // "button" and "gone": he points at it without touching
const HOME = .8, HOVER = 25;
export type Demo = {
  reach: number; // 0 an open palm, 1 a finger at the phone
  away: number; // how far that finger is from the glass, in painting pixels
  touch: number;
  ring: number; // 0 to 1 while one spreads, else 0
  slide: number; // how much of the second page covers the first
  kept: number; // that page saying "reserved", and its tick being drawn
  tick: number;
  fade: number; // that page fading away again
};

export const pulse = (t: number, at: number, rise: number, fall: number) => smooth(1 + (t - at) / rise) * smooth(1 - (t - at) / fall);

export function demoAt(t: number): Demo {
  const now: Demo = { reach: 0, away: HOVER, touch: 0, ring: 0, slide: 0, kept: 0, tick: 0, fade: 0 };
  for (const [check, keep, home, back] of TAPS) {
    now.reach = Math.max(now.reach, smooth((t - check + 1.08) / .8) * smooth((keep + 1.2 - t) / .8));
    if (t > check && t < keep) now.away += back * smooth((t - check - .3) / .55) * smooth((keep - .28 - t) / .5);
    if (t >= check && t < home + HOME) {
      now.slide = smooth((t - check) / .42);
      now.fade = smooth((t - home) / HOME);
    }
    if (t >= keep && t < home + HOME) {
      now.kept = smooth((t - keep) / .28);
      now.tick = smooth((t - keep - .08) / .5);
    }
    for (const at of [check, keep]) {
      now.touch = Math.max(now.touch, smooth((t - at + .18) / .18) * smooth((at + .34 - t) / .24));
      if (t > at && t < at + .6) now.ring = (t - at) / .6;
    }
  }
  for (const at of POINTS) now.away -= 14 * pulse(t, at, .24, .42);
  now.away *= 1 - now.touch;
  return now;
}

// Nine paintings of the same arm, from the open palm to the touch: where wrist
// and fingertip are in each, and the way they take, which is a little smoother.
type Arm = { at: Box; cell: Box; wrist: Point; tip: Point };
export const ARM = {
  elbow: [566, 668] as Point,
  // The button on the phone: where the finger touches it in the painting, and on
  // the screen in widths of it. Then its middle and half its size.
  press: [.406, 1.266] as Point,
  button: [.5, 1.273, .43, .125],
  poses: [
    { at: [480, 465.33, 376, 263.33], cell: [4, 2736, 564, 395], wrist: [687, 576], tip: [842, 507] }, // open
    { at: [480, 465.33, 368.67, 263.33], cell: [574, 2736, 553, 395], wrist: [686, 574.5], tip: [846, 508] }, // start
    { at: [480, 464.67, 349.33, 266], cell: [496, 2327, 524, 399], wrist: [683, 574.5], tip: [825.3, 505.9] }, // close
    { at: [480, 463.33, 332.67, 264], cell: [1026, 2327, 499, 396], wrist: [686, 565], tip: [811.6, 489] }, // curl
    { at: [480, 459.33, 333.33, 262], cell: [1133, 2736, 500, 393], wrist: [678.6, 563], tip: [809.4, 488.7] }, // turn
    { at: [480, 450.67, 324, 268.67], cell: [4, 2327, 486, 403], wrist: [674.6, 555], tip: [798, 458] }, // mid
    { at: [480, 445.33, 329.33, 276.67], cell: [1447, 1877, 494, 415], wrist: [686.7, 553], tip: [804.5, 450.8] }, // near
    { at: [480, 426.67, 366, 290.67], cell: [892, 1877, 549, 436], wrist: [719, 543], tip: [843.7, 431.5] }, // slip
    { at: [481.33, 415.33, 390.67, 301.33], cell: [689, 1279, 586, 452], wrist: [733, 539], tip: [866.5, 423] }, // tap
  ] as Arm[],
  way: {
    wrist: [[687, 576], [686, 574], [684, 571], [683.5, 567], [683, 563], [687, 556], [703, 549], [719, 543], [733, 539]] as Point[],
    tip: [[842, 507], [843, 507], [829, 504], [817, 495], [812, 486], [815, 464], [828, 447], [848, 434], [866.5, 423]] as Point[],
  },
};
const LAST = ARM.poses.length - 1;

// The painting that shows: always one, or there are fingers of two hands. The
// next one takes over with its wrist and its fingertip in the same places.
export const poseAt = (reach: number) => Math.round(reach * LAST);

// A curve through all five places.
function along(places: Point[], reach: number): Point {
  const at = reach * LAST, i = Math.min(LAST - 1, Math.floor(at)), u = at - i;
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => places[Math.min(LAST, Math.max(0, k))]);
  return [0, 1].map(n => b[n] + .5 * u * (c[n] - a[n] + u * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + u * (3 * (b[n] - c[n]) + d[n] - a[n])))) as Point;
}
const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const about = (p: Point, centre: Point, angle: number): Point => {
  const c = Math.cos(angle), s = Math.sin(angle), [x, y] = less(p, centre);
  return [centre[0] + x * c - y * s, centre[1] + x * s + y * c];
};

export function presenter(body: Grid, cols: number, palm: Point) {
  const on = (p: Point) => {
    const at = attachment(body, cols, ...p);
    return (points: Float32Array): Point => [at(points, 0), at(points, 1)];
  };
  const { elbow, poses, way } = ARM, joint = on(elbow), button = on(poses[LAST].tip);
  const arms = poses.map(({ at, wrist, tip }) => {
    const mesh = grid(...at, Math.ceil(at[2] / 12), Math.ceil(at[3] / 12)), { points } = mesh;
    const [x, y] = less(wrist, elbow), long = Math.hypot(x, y), [hx, hy] = less(tip, wrist), reach = hx * hx + hy * hy;
    const vertices = Array.from({ length: points.length / 2 }, (_, i) => {
      const p: Point = [points[2 * i], points[2 * i + 1]], [u, v] = less(p, elbow), [a, b] = less(p, wrist), along = (u * x + v * y) / long ** 2;
      return {
        p, at: on(p), along, across: (v * x - u * y) / long,
        out: (a * hx + b * hy) / reach, side: (b * hx - a * hy) / reach, // the same from the wrist, in lengths of the hand
        // The upper arm stays with the chest. The cloth takes up the turn at the elbow.
        fore: smooth((p[0] - 566) / 80), hand: smooth((along - .86) / .22),
      };
    });
    return { mesh, out: points.slice(), vertices };
  });

  function move(points: Float32Array, { reach, away }: Demo, pose: Pose, lean: number) {
    const start = joint(points), k = 1 - reach, turn = (pose.turn ?? 0) * k * Math.PI / 180;
    const place = (places: Point[]): Point => {
      const [x, y] = about(less(about(along(places, reach), palm, turn), elbow), [0, 0], lean);
      return [start[0] + x + (pose.x ?? 0) * k, start[1] + y + (pose.y ?? 0) * k];
    };
    // The nearer he comes, the more the button leads the finger. At the touch it is exact.
    const wrist = place(way.wrist), tip = place(way.tip), aim = button(points), lead = smooth((reach - .5) / .5);
    for (let n = 0; n < 2; n++) {
      const pull = lead * (aim[n] + away * [-.87, .49][n] - tip[n]);
      wrist[n] += pull;
      tip[n] += pull;
    }
    const [x, y] = less(wrist, start), long = Math.hypot(x, y), [hx, hy] = less(tip, wrist);
    const { out, vertices } = arms[poseAt(reach)];
    vertices.forEach((v, j) => {
      const base = v.fore < 1 ? v.at(points) : v.p;
      const fore = [start[0] + v.along * x - v.across * y / long, start[1] + v.along * y + v.across * x / long];
      const hand = [wrist[0] + v.out * hx - v.side * hy, wrist[1] + v.out * hy + v.side * hx];
      for (let n = 0; n < 2; n++) out[2 * j + n] = mix(mix(base[n], fore[n], v.fore), hand[n], v.hand);
    });
  }

  // The screen is a sheet of its own that lies on the phone's.
  const mesh = grid(0, 0, 1, 1, 2, 4), uv = mesh.points.slice(), out = mesh.points.slice(), [a, b, c, d] = PHONE;
  for (let i = 0; i < uv.length; i++) {
    const n = i % 2, u = uv[i - n], v = uv[i - n + 1];
    mesh.points[i] = mix(mix(a[n], b[n], u), mix(d[n], c[n], u), v);
  }
  const corners = Array.from({ length: uv.length / 2 }, (_, i) => on([mesh.points[2 * i], mesh.points[2 * i + 1]]));
  function lay(points: Float32Array) {
    corners.forEach((corner, i) => out.set(corner(points), 2 * i));
  }
  return { arms, move, screen: { mesh, uv, out, lay } };
}
