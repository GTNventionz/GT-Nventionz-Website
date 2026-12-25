// All joints and expression measurements stay in the original group painting.
import type { PartData } from "./cast-data";
import type { Head } from "./heads-data";
import { grid, type Pose } from "./skin";
import { clamp, mix, smooth } from "./timeline";

const rad = Math.PI / 180;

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
    // The mouth of this moment, between its neighbours in shape and in place.
    speaking: 0, drop: 0, weight: [1, 0, 0, 0], corner: [0, 0], rested: [0, 0], sill: [0, 0, 0], gap: [0, 0, 0, 0], chin: [0, 0],
  };
  function set(jaw: number, lid: number, talking = 0, purse = 0) {
    const drop = opening(head, jaw), amount = drop / depth, weight = mouths(amount, talking, purse);
    const place = mouths(amount, talking, purse, true);
    // In a sentence the grin stays eased while the lips open, so the corners
    // do not run in and out with every syllable.
    const eased = .65 * talking * place[2];
    place[1] += eased;
    place[2] -= eased;
    const blend = (pick: (p: typeof rest | typeof talk) => readonly number[], i: number) =>
      paintings.reduce((sum, p, k) => sum + place[k] * pick(p)[i], 0);
    values.drop = drop;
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
    for (let i = 0; i < 4; i++) values.gap[i] = mix(amount * talk.gap[i], ring * round.gap[i], place[3]);
    values.chin = [talk.chin[0] * Math.min(1, amount), .48 * Math.max(...values.gap)];
    values.lid = lid;
    for (let i = 0; i < head.lids.length; i++) {
      const { upper, lash } = head.lids[i];
      for (let j = 0; j < 3; j++) edge[3 * i + j] = mix(upper[j], lash[j], lid);
    }
  }
  return { values, set };
}

type Grid = ReturnType<typeof grid>;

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
  const face = expression(head);
  const hand = head.hand && support(head.hand, body, cols);
  // Most heads slide freely over the painted neck. At the two narrow
  // throats let the soft edge follow the body, as the guide's tail does.
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i], y = points[i + 1];
    const tail = head.hairEdge ? smooth((y - hy - 16) / 82) * smooth((head.hairEdge - x) / 26) : 0;
    if (tail) locks.push(i, tail);
    const join = head.join;
    let weight = join ? smooth((y - join[1] + 28) / 28) * smooth((35 - Math.abs(x - join[0])) / 24) : 0;
    if (tail && who === "guide") weight = smooth((y - 657) / 54);
    if (weight) pins.push({ i, weight, at: attachment(body, cols, x, y) });
  }

  function move(body: Float32Array, poses: Pose[], jaw: number, lid: number, rest = 0, talking = 0, round = 0) {
    face.set(jaw, lid, talking, round);
    const pose = poses[skull], turn = (pose.turn ?? 0) * rad;
    const lean = (poses[chest].turn ?? 0) * rad;
    const angle = turn + lean, c = Math.cos(angle), s = Math.sin(angle);
    const back = lean * smooth(-lean / .012);
    const x = joint(body, 0) + (pose.x ?? 0) + head.shift[0] * turn + (head.lean?.[0] ?? 0) * lean + (head.back?.[0] ?? 0) * back;
    const y = joint(body, 1) + (pose.y ?? 0) + head.shift[1] * turn + (head.lean?.[1] ?? 0) * lean + (head.back?.[1] ?? 0) * back;
    for (let i = 0; i < points.length; i += 2) {
      const a = points[i] - px, b = points[i + 1] - py;
      out[i] = x + a * c - b * s;
      out[i + 1] = y + a * s + b * c;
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
      const a = head.hand.chin[0] - px, b = head.hand.chin[1] - py + 1.5 * rest;
      hand.move(body, x + a * c - b * s, y + a * s + b * c);
    }
    for (const { i, weight, at } of pins) {
      out[i] = mix(out[i], at(body, 0), weight);
      out[i + 1] = mix(out[i + 1], at(body, 1), weight);
    }
  }
  return { who, mesh, columns, uv: points, out, face, hand, move };
}
