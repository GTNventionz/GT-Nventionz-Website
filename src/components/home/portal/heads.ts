// All joints and expression measurements stay in the original group painting.
import type { Glance } from "./cast";
import type { PartData } from "./cast-data";
import type { Head } from "./heads-data";
import { distance, grid, type Pose } from "./skin";
import { clamp, mix, smooth } from "./timeline";

const rad = Math.PI / 180;
const STEP = 11; // how far the face moves from one painting of a turn to the next, px

export function opening(head: Head, jaw: number) {
  // Ordinary speech reaches the talking painting at .48. A stress or a laugh
  // opens it a little further, never into a shout.
  const talk = Math.max(...head.talk.gap), stress = clamp((jaw - .48) / .52);
  // Only the small figures on the far balconies go past 1.
  return talk * (Math.min(1, jaw / .48) + .42 * stress * (2 - stress) + .9 * Math.max(0, jaw - 1));
}

// How much of each painted mouth to show: resting, closed, on "eh", on "oo".
// A closed lip in the middle of a sentence is the relaxed one, not the smile.
// The lips set out for the next shape early and arrive gently (`slow`); the
// paint changes over while they pass, so no two mouths show for long.
export function mouths(amount: number, talking: number, round: number, slow = false) {
  const oo = talking * smooth(slow ? round / .75 : (round - .2) / .25) * smooth(amount / (slow ? .45 : .22));
  const eh = (1 - oo) * smooth(amount / (slow ? .6 : .32)), shut = 1 - oo - eh;
  return [shut * (1 - talking), shut * talking, eh, oo];
}

// The three heights specify a parabola through both corners and the middle.
// Interpolating all three gives the same closure everywhere along either eye.
export function expression(head: Head) {
  const edge = new Float32Array(6), { talk, closed, round } = head;
  const rest = { lips: head.lips, upper: head.seam, gap: [0, 0, 0, 0], chin: [0, 0] };
  const paintings = [rest, closed, talk, round], depth = Math.max(...talk.gap);
  // Whoever he has to turn his head to is not among the looks of the painted eyes.
  const looks = head.gaze?.looks ?? {}, [first] = Object.keys(looks), known = (name: string) => name in looks ? name : first;
  const values = {
    base: head.head, jaw: head.jaw, eyes: head.eyes, warmth: head.warmth ?? 0, strip: head.strip ? 1 : 0, brim: head.brim ?? .3,
    lips: Float32Array.from(paintings.flatMap(p => p.lips)),
    upper: Float32Array.from(paintings.flatMap(p => p.upper)),
    gaps: Float32Array.from(paintings.flatMap(p => p.gap)),
    chins: Float32Array.from(paintings.flatMap(p => p.chin)),
    baseCell: head.cells.base, shutCell: head.cells.shut, jawMaskCell: head.cells.jawMask,
    mouthCell: Float32Array.from([head.cells.base, head.cells.closed, head.cells.talk, head.cells.round].flat()),
    ellipse: Float32Array.from(head.lids.flatMap(l => l.ellipse)),
    span: Float32Array.from(head.lids.flatMap(l => l.span)),
    lash: Float32Array.from(head.lids.flatMap(l => l.lash)),
    count: { int: head.lids.length }, edge, lid: 0,
    // The painted eyes they come from and go to, and how far each iris travels.
    seeing: head.gaze ? 1 : 0, eyeBox: head.gaze?.at ?? head.eyes, eyeCell: new Float32Array(8), travel: new Float32Array(4), glance: 1,
    // The mouth of this moment, between its neighbours in shape and in place.
    speaking: 0, weight: [1, 0, 0, 0], corner: [0, 0], rested: [0, 0], sill: [0, 0, 0], gap: [0, 0, 0, 0], chin: [0, 0],
  };
  function look({ from, to, turn }: Glance) {
    values.glance = turn;
    [from, to].forEach((name, i) => values.eyeCell.set(looks[name].cell, 4 * i));
    looks[to].iris.forEach((at, i) => at.forEach((v, n) => { values.travel[2 * i + n] = v - looks[from].iris[i][n]; }));
  }
  function set(jaw: number, lid: number, talking = 0, purse = 0, gaze: Glance = { from: first, to: first, turn: 1 }) {
    gaze = { ...gaze, from: known(gaze.from), to: known(gaze.to) };
    if (head.gaze) look(gaze);
    const drop = opening(head, jaw), amount = drop / depth, weight = mouths(amount, talking, purse);
    const place = mouths(amount, talking, purse, true);
    // In a sentence the grin stays eased while the lips open, so the corners
    // do not run in and out with every syllable.
    const eased = .65 * talking * place[2];
    place[1] += eased;
    place[2] -= eased;
    const blend = (pick: (p: typeof rest | typeof talk) => readonly number[], i: number) =>
      paintings.reduce((sum, p, k) => sum + place[k] * pick(p)[i], 0);
    values.speaking = drop > 0 || talking > 0 ? 1 : 0;
    values.weight = weight;
    for (let i = 0; i < 2; i++) values.corner[i] = blend(p => p.lips, i);
    // "Ee" spreads the corners and "ah" draws them in, on the same painting.
    values.corner[0] += (values.corner[1] - values.corner[0]) * talking
      * (.13 * Math.min(purse, 0) + .5 * Math.min(Math.max(purse, 0), .2) * (1 - place[3]));
    for (let i = 0; i < 3; i++) values.sill[i] = blend(p => p.upper, i);
    // How far the resting mouth lies behind and above this one, in its widths.
    const wide = values.corner[1] - values.corner[0];
    values.rested = [Math.min(0, (head.lips[0] - values.corner[0]) / wide), Math.max(0, (values.sill[1] - head.seam[1]) / Math.abs(wide))];
    // A round mouth never opens far past its painting, however loud the word.
    const ring = Math.min(1.3, amount / .6);
    for (let i = 0; i < 4; i++) values.gap[i] = mix(amount * talk.gap[i], ring * round.gap[i], Math.max(place[3], weight[3]));
    values.chin = [talk.chin[0] * Math.min(1, amount), .48 * Math.max(...values.gap)];
    values.lid = lid;
    for (let i = 0; i < head.lids.length; i++) {
      const { upper, lash } = head.lids[i];
      const open = (j: number) => head.gaze ? mix(looks[gaze.from].upper[i][j], looks[gaze.to].upper[i][j], gaze.turn) : upper[j];
      for (let j = 0; j < 3; j++) edge[3 * i + j] = mix(open(j), lash[j], lid);
    }
  }
  return { values, set };
}

export type Grid = ReturnType<typeof grid>;

// Sample the actual triangles used to draw the clothing, including on Full grids.
export function attachment(body: Grid, cols: number, x: number, y: number) {
  const p = body.points, stride = (cols + 1) * 2;
  const u = (x - p[0]) / (p[2] - p[0]), v = (y - p[1]) / (p[stride + 1] - p[1]);
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const first = a + b <= 1, start = j * stride + 2 * i;
  const k = first ? start : start + stride + 2, dx = first ? 2 : -2, dy = first ? stride : -stride;
  return (points: Float32Array, axis: number) => {
    const n = k + axis;
    return points[n] + (points[n + dx] - points[n]) * (first ? a : 1 - a)
      + (points[n + dy] - points[n]) * (first ? b : 1 - b);
  };
}

function support(hand: NonNullable<Head["hand"]>, body: Grid, cols: number) {
  const { at, cuff, chin } = hand, mesh = grid(...at, 1, 1), out = mesh.points.slice();
  const wrist = attachment(body, cols, ...cuff);
  const dx = cuff[0] - chin[0], dy = cuff[1] - chin[1], rest = Math.atan2(dy, dx);
  const sleeve: number[] = [], [left, top, w, h] = hand.sleeve;
  for (let i = 0; i < body.points.length; i += 2) {
    const x = body.points[i] - left, y = body.points[i + 1] - top;
    const across = Math.min(x, w - x), along = Math.min(y, h - y);
    if (across > 0 && along > 0) sleeve.push(i, smooth(across / 24) * smooth(along / 32));
  }
  // Turn the fixed-length hand towards the sleeve. The cloth takes up the slack.
  function move(points: Float32Array, x: number, y: number) {
    const wx = wrist(points, 0), wy = wrist(points, 1);
    const angle = Math.atan2(wy - y, wx - x) - rest, c = Math.cos(angle), s = Math.sin(angle);
    const tx = x + dx * c - dy * s - wx, ty = y + dx * s + dy * c - wy;
    for (let k = 0; k < sleeve.length; k += 2) {
      const i = sleeve[k], w = sleeve[k + 1];
      points[i] += tx * w;
      points[i + 1] += ty * w;
    }
    for (let i = 0; i < out.length; i += 2) {
      const a = mesh.points[i] - chin[0], b = mesh.points[i + 1] - chin[1];
      out[i] = x + a * c - b * s;
      out[i + 1] = y + a * s + b * c;
    }
  }
  return { mesh, out, move };
}

// The neck lies behind the head. Its skin goes with the jaw at the top, stays
// with the collar at the bottom, and bends evenly in between.
function throat({ at, jaw, collar }: Head["neck"], body: Grid, cols: number) {
  const mesh = grid(...at, Math.ceil(at[2] / 6), Math.ceil(at[3] / 6)), { points } = mesh, out = points.slice();
  const skin = Array.from({ length: points.length / 2 }, (_, i) => {
    const x = points[2 * i], y = points[2 * i + 1], below = Math.max(0, distance(x, y, collar)), above = Math.max(0, distance(x, y, jaw));
    return { x, y, carried: above ? smooth(below / (below + above)) : 1, at: attachment(body, cols, x, y) };
  });
  function move(points: Float32Array, head: (x: number, y: number) => [number, number]) {
    skin.forEach(({ x, y, carried, at }, i) => head(x, y).forEach((v, n) => { out[2 * i + n] = mix(at(points, n), v, carried); }));
  }
  return { mesh, out, move };
}

export function portrait(who: string, head: Head, parts: PartData[], body: Grid, cols: number) {
  const index = (name: string) => parts.findIndex(p => p.who === who && p.part === name);
  const skull = index("head"), chest = index("body"), hair = index("hair");
  const [px, py] = parts[skull].pivot, joint = attachment(body, cols, px, py);
  const [hx, hy] = parts[hair]?.pivot ?? [0, 0];
  const [, , w, h] = head.head;
  const columns = Math.ceil(w / 9), mesh = grid(...head.head, columns, Math.ceil(h / 9));
  const { points } = mesh, out = points.slice();
  const pins: { i: number; weight: number; at: ReturnType<typeof attachment> }[] = [];
  const locks: number[] = [];
  const face = expression(head), neck = throat(head.neck, body, cols);
  const turned = (head.turned ?? []).map(at => throat({ ...at, collar: head.neck.collar }, body, cols));
  const hand = head.hand && support(head.hand, body, cols);
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i], y = points[i + 1];
    const tail = head.hairEdge ? smooth((y - hy - 16) / 82) * smooth((head.hairEdge - x) / 26) : 0;
    if (tail) locks.push(i, tail);
    // The end of the guide's tail lies on her back.
    const weight = tail && who === "guide" ? smooth((y - 657) / 54) : 0;
    if (weight) pins.push({ i, weight, at: attachment(body, cols, x, y) });
  }

  function move(body: Float32Array, poses: Pose[], jaw: number, lid: number, rest = 0, talking = 0, round = 0, gaze?: Glance, side = 0) {
    face.set(jaw, lid, talking, round, gaze);
    const pose = poses[skull], turn = (pose.turn ?? 0) * rad;
    const lean = (poses[chest].turn ?? 0) * rad;
    const angle = turn + lean, c = Math.cos(angle), s = Math.sin(angle);
    const x = joint(body, 0) + (pose.x ?? 0), y = joint(body, 1) + (pose.y ?? 0);
    // Between two paintings of a turn the face slides on across the round head.
    const facing = Math.round(side * turned.length), going = side * turned.length - facing;
    const [left, , wide] = facing ? head.turned![facing - 1].at : head.head;
    const slid = (u: number) => going ? u - STEP * going * Math.max(0, 1 - ((u - left) / wide * 2 - 1) ** 2) : u;
    const carry = (u: number, v: number): [number, number] => [x + (slid(u) - px) * c - (v - py) * s, y + (slid(u) - px) * s + (v - py) * c];
    if (facing) { turned[facing - 1].move(body, carry); return; }
    neck.move(body, carry);
    for (let i = 0; i < points.length; i += 2) {
      [out[i], out[i + 1]] = carry(points[i], points[i + 1]);
    }
    if (hair >= 0) {
      const lag = (poses[hair].turn ?? 0) * rad - turn;
      for (let k = 0; k < locks.length; k += 2) {
        const i = locks[k], amount = locks[k + 1] * lag;
        out[i] -= (points[i + 1] - hy) * amount;
        out[i + 1] += (points[i] - hx) * amount;
      }
    }
    if (hand && head.hand) {
      hand.move(body, ...carry(head.hand.chin[0], head.hand.chin[1] + 1.5 * rest));
    }
    for (const { i, weight, at } of pins) {
      out[i] = mix(out[i], at(body, 0), weight);
      out[i + 1] = mix(out[i + 1], at(body, 1), weight);
    }
  }
  return { who, mesh, columns, uv: points, out, face, neck, turned, hand, move };
}
