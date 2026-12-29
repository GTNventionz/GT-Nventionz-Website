// The host shows an app on his phone. He points at its button, touches it, and
// the screen changes under his finger: in stock, then reserved. Like everything
// that moves here it is a function of scene time.
import type { Box } from "./heads-data";
import { attachment, type Grid } from "./heads";
import { PHONE } from "./scenes";
import { grid, type Point, type Pose } from "./skin";
import { mix, smooth } from "./timeline";

// He touches it on these words: "what your customer sees" and "that's all",
// "run out of bread" and "in a second". Later the first page slides back.
export const TAPS: readonly (readonly [check: number, keep: number, home: number])[] = [[2.21, 4.54, 11.4], [18.02, 20.24, 23.05]];
const HOME = .55;
export type Demo = {
  reach: number; // 0 an open palm, 1 a finger at the button
  away: number; // how far that finger is from the glass, in painting pixels
  touch: number;
  ring: number; // 0 to 1 while one spreads, else 0
  slide: number; // how much of the second page covers the first
  kept: number; // that page saying "reserved", and its tick being drawn
  tick: number;
};

const touching = (t: number, at: number) => smooth((t - at + .17) / .17) * smooth((at + .36 - t) / .24);

export function demoAt(t: number, beats: Point[]): Demo {
  const now: Demo = { reach: 0, away: 0, touch: 0, ring: 0, slide: 0, kept: 0, tick: 0 };
  let rest = 0;
  for (const [check, keep, home] of TAPS) {
    now.reach = Math.max(now.reach, smooth((t - check + 1.02) / .72) * smooth((keep + 1.15 - t) / .74));
    now.slide = Math.max(now.slide, smooth((t - check) / .42) * smooth((home + HOME - t) / HOME));
    // Between the two he draws back a little, so that the page can be read.
    rest = Math.max(rest, smooth((t - check - .28) / .55) * smooth((keep - .22 - t) / .5));
    if (t >= keep && t < home + HOME) {
      now.kept = smooth((t - keep) / .28);
      now.tick = smooth((t - keep - .05) / .5);
    }
    for (const at of [check, keep]) {
      now.touch = Math.max(now.touch, touching(t, at));
      if (t > at && t < at + .6) now.ring = (t - at) / .6;
    }
  }
  let point = 0;
  for (const [at] of beats) point = Math.max(point, smooth(1 + (t - at) / .22) * smooth(1 - (t - at) / .4));
  now.away = (1 - now.touch) * (15 + 20 * rest - 11 * point * rest);
  return now;
}

// Three paintings of the same arm. Wrist and knuckle are where its bones bend.
type Arm = { at: Box; cell: Box; wrist: Point; knuckle: Point };
export const ARM = {
  elbow: [566, 668] as Point,
  tip: [866.5, 423] as Point, // of the pointing finger, where it touches the painted button
  press: [.406, 1.266] as Point, // the same place on the screen, in widths of it
  poses: [
    { at: [480, 465.33, 376, 264.67], cell: [1088, 1279, 564, 397], wrist: [687, 576], knuckle: [764, 519] },
    { at: [480, 450.67, 324, 268.67], cell: [596, 1279, 486, 403], wrist: [669, 554], knuckle: [741, 487] },
    { at: [481.33, 415.33, 390.67, 301.33], cell: [4, 1279, 586, 452], wrist: [733, 539], knuckle: [796, 457] },
  ] as Arm[],
};
const HALF = .45; // the painting between the two shows him halfway

const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const about = (p: Point, centre: Point, angle: number): Point => {
  const c = Math.cos(angle), s = Math.sin(angle), [x, y] = less(p, centre);
  return [centre[0] + x * c - y * s, centre[1] + x * s + y * c];
};
const heading = (from: Point, to: Point) => Math.atan2(to[1] - from[1], to[0] - from[0]);

// How much of each painting shows. The next one comes in over the last before that goes.
export function shares(reach: number) {
  return [1 - smooth((reach - .25) / .1), smooth((reach - .15) / .1) * (1 - smooth((reach - .74) / .11)), smooth((reach - .63) / .11)];
}

export function presenter(body: Grid, cols: number, palm: Point) {
  const on = (p: Point) => {
    const at = attachment(body, cols, ...p);
    return (points: Float32Array): Point => [at(points, 0), at(points, 1)];
  };
  const { elbow, tip, poses } = ARM, joint = on(elbow), button = on(tip);
  const arms = poses.map(({ at, cell, wrist, knuckle }) => {
    const mesh = grid(...at, Math.ceil(at[2] / 12), Math.ceil(at[3] / 12)), { points } = mesh;
    const angle = heading(elbow, wrist), long = Math.hypot(...less(wrist, elbow)), c = Math.cos(angle), s = Math.sin(angle);
    const vertices = Array.from({ length: points.length / 2 }, (_, i) => {
      const p: Point = [points[2 * i], points[2 * i + 1]], [x, y] = less(p, elbow), along = (x * c + y * s) / long;
      // The upper arm stays with the chest. The cloth takes up the turn at the elbow.
      return { p, along, across: y * c - x * s, fore: smooth((p[0] - 566) / 80), hand: smooth((along - .86) / .22), at: on(p) };
    });
    return { mesh, cell, wrist, turn: heading(wrist, knuckle), out: points.slice(), vertices };
  });
  const last = arms[2];

  function move(points: Float32Array, { reach, away }: Demo, pose: Pose, lean: number) {
    const start = joint(points), k = 1 - reach, turn = (pose.turn ?? 0) * k * Math.PI / 180;
    // Through all three painted places, so each painting is itself when its turn comes.
    const share = [(reach - HALF) * (reach - 1) / HALF, reach * (reach - 1) / (HALF * (HALF - 1)), reach * (reach - HALF) / (1 - HALF)];
    const place = (part: "wrist" | "knuckle"): Point => {
      const p = [0, 1].map(n => poses.reduce((sum, arm, i) => sum + share[i] * arm[part][n], 0)) as Point;
      const [x, y] = about(less(about(p, palm, turn), elbow), [0, 0], lean);
      return [start[0] + x + (pose.x ?? 0) * k, start[1] + y + (pose.y ?? 0) * k];
    };
    const wrist = place("wrist"), hand = heading(wrist, place("knuckle"));
    // The nearer he comes, the more the button leads the finger. At the touch it is exact.
    const point = about([wrist[0] + tip[0] - last.wrist[0], wrist[1] + tip[1] - last.wrist[1]], wrist, hand - last.turn);
    const aim = button(points), lead = smooth((reach - .5) / .5);
    for (let n = 0; n < 2; n++) wrist[n] += lead * (aim[n] + away * [-.87, .49][n] - point[n]);
    const fore = heading(start, wrist), long = Math.hypot(...less(wrist, start)), c = Math.cos(fore), s = Math.sin(fore);
    shares(reach).forEach((amount, i) => {
      if (!amount) return;
      const arm = arms[i], bend = hand - arm.turn, ch = Math.cos(bend), sh = Math.sin(bend);
      arm.vertices.forEach((v, j) => {
        const base = v.fore < 1 ? v.at(points) : v.p, a = v.along * long, x = v.p[0] - arm.wrist[0], y = v.p[1] - arm.wrist[1];
        const at = [start[0] + a * c - v.across * s, start[1] + a * s + v.across * c];
        const far = [wrist[0] + x * ch - y * sh, wrist[1] + x * sh + y * ch];
        for (let n = 0; n < 2; n++) arm.out[2 * j + n] = mix(mix(base[n], at[n], v.fore), far[n], v.hand);
      });
    });
  }

  // The screen is a sheet of its own that lies on the phone's.
  const sheet = grid(0, 0, 1, 1, 2, 4), uv = sheet.points.slice(), screen = sheet.points.slice();
  for (let i = 0; i < uv.length; i += 2) for (let n = 0; n < 2; n++) {
    const [a, b, c, d] = PHONE.map(corner => corner[n]);
    sheet.points[i + n] = mix(mix(a, b, uv[i]), mix(d, c, uv[i]), uv[i + 1]);
  }
  const corners = Array.from({ length: uv.length / 2 }, (_, i) => on([sheet.points[2 * i], sheet.points[2 * i + 1]]));
  function lay(points: Float32Array) {
    corners.forEach((corner, i) => screen.set(corner(points), 2 * i));
  }
  return { arms, move, screen: { mesh: sheet, uv, out: screen, lay } };
}
