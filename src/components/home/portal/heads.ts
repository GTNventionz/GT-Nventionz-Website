// All joints and expression measurements stay in the original group painting.
import type { PartData } from "./cast-data";
import type { Head } from "./heads-data";
import { grid, type Pose } from "./skin";
import { clamp, mix, smooth } from "./timeline";

const rad = Math.PI / 180;

export function opening(head: Head, jaw: number) {
  // Ordinary speech reaches the calm painting at .48. Ease into the
  // wider painting and leave the last 30 percent in reserve.
  const talk = Math.max(...head.talk.gap), wide = Math.max(...head.open.gap);
  const stress = clamp((jaw - .48) / .52);
  return Math.min(.7 * wide, talk * jaw / .48 + stress * stress * (.7 * wide - talk / .48));
}

// The three heights specify a parabola through both corners and the middle.
// Interpolating all three gives the same closure everywhere along either eye.
export function expression(head: Head) {
  const edge = new Float32Array(6);
  const values = {
    base: head.head, jaw: head.jaw, eyes: head.eyes, lips: head.lips, seam: head.seam, warmth: head.warmth ?? 0,
    calm: head.talk.upper, calmGap: head.talk.gap, calmLips: head.talk.lips, calmChin: head.talk.chin,
    wide: head.open.upper, wideGap: head.open.gap, wideLips: head.open.lips, wideChin: head.open.chin,
    depth: [Math.max(...head.talk.gap), Math.max(...head.open.gap)],
    baseCell: head.cells.base, shutCell: head.cells.shut, jawMaskCell: head.cells.jawMask,
    talkCell: head.cells.talk, openCell: head.cells.open,
    ellipse: Float32Array.from(head.lids.flatMap(l => l.ellipse)),
    span: Float32Array.from(head.lids.flatMap(l => l.span)),
    lash: Float32Array.from(head.lids.flatMap(l => l.lash)),
    count: { int: head.lids.length }, edge, lid: 0, drop: 0,
  };
  function set(jaw: number, lid: number) {
    values.drop = opening(head, jaw);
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

  function move(body: Float32Array, poses: Pose[], jaw: number, lid: number, rest = 0) {
    face.set(jaw, lid);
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
