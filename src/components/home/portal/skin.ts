// Bends a painted figure. Each figure is a grid of points over its picture, and
// each moving part (a head, a forearm) turns or slides the points in
// its soft area. The motion fades to nothing at the area's edge, so nothing is
// cut and no gap opens. Parts are applied in order: a later part rides on the earlier ones.

export type Point = [x: number, y: number];
export type Part = {
  pivot: Point; // in the picture's own pixels
  area: Point[]; // the outline where the motion begins
  soft: number; // positive fades inside, negative fades outside a rigid patch, px
};
// Stretch is a fraction of the height above the pivot, independent of picture size.
export type Pose = { turn?: number; x?: number; y?: number; stretch?: number };

// Distance from a point to an outline: negative inside. It runs millions of
// times while the page opens, so it makes no small arrays on the way.
export function distance(x: number, y: number, outline: Point[]) {
  let best = Infinity, inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[j], b = outline[i];
    const ax = a[0], ay = a[1], by = b[1], ex = b[0] - ax, ey = by - ay;
    const length = ex * ex + ey * ey;
    let t = length ? ((x - ax) * ex + (y - ay) * ey) / length : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = x - ax - ex * t, dy = y - ay - ey * t, far = dx * dx + dy * dy;
    if (far < best) best = far;
    if ((by > y) !== (ay > y) && x < -ex * (y - by) / (ay - by) + b[0]) inside = !inside;
  }
  return Math.sqrt(best) * (inside ? -1 : 1);
}

export function weight(x: number, y: number, part: Part) {
  const d = distance(x, y, part.area);
  const t = Math.max(0, Math.min(1, part.soft < 0 ? 1 + d / part.soft : -d / part.soft));
  return t * t * (3 - 2 * t);
}

type Pull = { index: Uint16Array; amount: Float32Array };

// A rigid patch rides on the previous part at its pivot. Where two heads
// touch, they share a pivot. Blend by direction from that point so the
// transition gets wider with distance, even on a different size grid.
function patches(points: Float32Array, parts: Part[]) {
  const rigid = parts.flatMap((p, i) => p.soft < 0 ? [i] : []);
  return rigid.flatMap(i => {
    const part = parts[i], [px, py] = part.pivot;
    const j = rigid.find(k => k !== i && parts[k].pivot[0] === px && parts[k].pivot[1] === py) ?? i;
    if (j < i) return [];
    const centre = (k: number, axis: number) => parts[k].area.reduce((sum, p) => sum + p[axis], 0) / parts[k].area.length;
    const dx = centre(i, 0) - centre(j, 0), dy = centre(i, 1) - centre(j, 1);
    const length = Math.hypot(dx, dy);
    const vertices: number[] = [];
    for (let v = 0; v < points.length; v += 2) {
      const x = points[v], y = points[v + 1];
      const w = i === j ? weight(x, y, part) : Math.max(weight(x, y, part), weight(x, y, parts[j]));
      if (w <= .001) continue;
      const a = x - px, b = y - py;
      const mix = length ? .5 + .5 * (a * dx + b * dy) / (length * Math.hypot(a, b, part.soft)) : 1;
      vertices.push(v, w, mix);
    }
    return [{ i, j, px, py, vertices }];
  });
}

// `points` is x, y, x, y... in picture pixels.
export function bindSkin(points: Float32Array, parts: Part[]) {
  const fixed = patches(points, parts);
  const pulls: (Pull | undefined)[] = parts.map(part => {
    if (part.soft < 0) return;
    const index: number[] = [], amount: number[] = [];
    for (let i = 0; i < points.length / 2; i++) {
      const w = weight(points[i * 2], points[i * 2 + 1], part);
      if (w > .001) { index.push(i); amount.push(w); }
    }
    return { index: Uint16Array.from(index), amount: Float32Array.from(amount) };
  });
  // How strongly each earlier part carries a later part's pivot.
  const carried = parts.map((part, i) => parts.slice(0, i).map(other => other.soft < 0 ? 0 : weight(...part.pivot, other)));

  return function bend(out: Float32Array, poses: Pose[]) {
    out.set(points);
    const pivots = parts.map(part => [...part.pivot] as Point);
    parts.forEach((_, i) => {
      const pull = pulls[i];
      if (!pull) return;
      const { turn = 0, x = 0, y = 0, stretch = 0 } = poses[i] ?? {};
      if (!turn && !x && !y && !stretch) return;
      const angle = turn * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
      const [px, py] = pivots[i];
      const move = (vx: number, vy: number, w: number): Point => {
        const dx = vx - px, dy = vy - py + Math.min(0, vy - py) * stretch;
        return [vx + (px + x + dx * cos - dy * sin - vx) * w, vy + (py + y + dx * sin + dy * cos - vy) * w];
      };
      const { index, amount } = pull;
      for (let k = 0; k < index.length; k++) {
        const v = index[k] * 2;
        [out[v], out[v + 1]] = move(out[v], out[v + 1], amount[k]);
      }
      for (let j = i + 1; j < parts.length; j++) {
        const w = carried[j][i];
        if (w) pivots[j] = move(...pivots[j], w);
      }
    });
    // Stretch lifts the joint without stretching the skull above it.
    for (const { i, j, px, py, vertices } of fixed) {
      const joint = (k: number) => {
        const { turn = 0, x = 0, y = 0 } = poses[k] ?? {};
        const chest = poses[k - 1] ?? {}, [cx, cy] = parts[k - 1]?.pivot ?? parts[k].pivot;
        const angle = (chest.turn ?? 0) * Math.PI / 180;
        const dx = px - cx, dy = py - cy, lift = Math.min(0, dy) * (chest.stretch ?? 0);
        return {
          x: (chest.x ?? 0) + x + dx * (Math.cos(angle) - 1) - (dy + lift) * Math.sin(angle),
          y: (chest.y ?? 0) + y + dx * Math.sin(angle) + (dy + lift) * Math.cos(angle) - dy,
          turn: turn + (chest.turn ?? 0),
        };
      };
      const a = joint(i), b = i === j ? a : joint(j);
      const x = (a.x + b.x) * (i === j ? .5 : .42), y = (a.y + b.y) * .5;
      // Limit the difference across shared paint to 2.8 degrees.
      const mid = (a.turn + b.turn) / 2, delta = 1.4 * Math.tanh((a.turn - b.turn) / 2.8);
      const left = (mid + delta) * Math.PI / 180, right = (mid - delta) * Math.PI / 180;
      const ca = Math.cos(left), sa = Math.sin(left), cb = Math.cos(right), sb = Math.sin(right);
      for (let k = 0; k < vertices.length; k += 3) {
        const v = vertices[k], w = vertices[k + 1], mix = vertices[k + 2];
        const c = cb + mix * (ca - cb), s = sb + mix * (sa - sb);
        const dx = points[v] - px, dy = points[v + 1] - py;
        out[v] += w * (px + x + dx * c - dy * s - out[v]);
        out[v + 1] += w * (py + y + dx * s + dy * c - out[v + 1]);
      }
    }
    return out;
  };
}

// An even grid over a rectangle of the picture, with its triangles.
export function grid(x: number, y: number, w: number, h: number, cols: number, rows: number) {
  const points = new Float32Array((cols + 1) * (rows + 1) * 2);
  const triangles = new Uint16Array(cols * rows * 6);
  for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    points[i++] = x + w * c / cols;
    points[i++] = y + h * r / rows;
  }
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    triangles.set([a, a + 1, b, b, a + 1, b + 1], i);
    i += 6;
  }
  return { points, triangles };
}
