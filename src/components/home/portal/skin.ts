// Bends a painted figure. Each figure is a grid of points over its picture, and
// each moving part (a head, a forearm) turns or slides the points in
// its soft area. The motion fades to nothing at the area's edge, so nothing is
// cut and no gap opens. Parts are applied in order: a later part rides on the earlier ones.

export type Point = [x: number, y: number];
export type Part = {
  pivot: Point; // in the picture's own pixels
  area?: Point[]; // the outline where the motion begins
  soft?: number; // fade inside the outline, px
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
  if (!part.area || !part.soft) return 0;
  const d = distance(x, y, part.area);
  const t = Math.max(0, Math.min(1, -d / part.soft));
  return t * t * (3 - 2 * t);
}

type Pull = { index: Uint16Array; amount: Float32Array };

// `points` is x, y, x, y... in picture pixels.
export function bindSkin(points: Float32Array, parts: Part[]) {
  const pulls: (Pull | undefined)[] = parts.map(part => {
    if (!part.area) return;
    const index: number[] = [], amount: number[] = [];
    for (let i = 0; i < points.length / 2; i++) {
      const w = weight(points[i * 2], points[i * 2 + 1], part);
      if (w > .001) { index.push(i); amount.push(w); }
    }
    return { index: Uint16Array.from(index), amount: Float32Array.from(amount) };
  });
  // How strongly each earlier part carries a later part's pivot.
  const carried = parts.map((part, i) => parts.slice(0, i).map(other => weight(...part.pivot, other)));

  const pivots = parts.map(part => [...part.pivot] as Point);
  return function bend(out: Float32Array, poses: Pose[]) {
    out.set(points);
    parts.forEach(({ pivot }, i) => { pivots[i][0] = pivot[0]; pivots[i][1] = pivot[1]; });
    parts.forEach((_, i) => {
      const pull = pulls[i];
      if (!pull) return;
      const { turn = 0, x = 0, y = 0, stretch = 0 } = poses[i] ?? {};
      if (!turn && !x && !y && !stretch) return;
      const angle = turn * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
      const [px, py] = pivots[i];
      const move = (target: Float32Array | Point, i: number, w: number) => {
        const vx = target[i], vy = target[i + 1];
        const dx = vx - px, dy = vy - py + Math.min(0, vy - py) * stretch;
        target[i] += (px + x + dx * cos - dy * sin - vx) * w;
        target[i + 1] += (py + y + dx * sin + dy * cos - vy) * w;
      };
      const { index, amount } = pull;
      for (let k = 0; k < index.length; k++) {
        const v = index[k] * 2;
        move(out, v, amount[k]);
      }
      for (let j = i + 1; j < parts.length; j++) {
        const w = carried[j][i];
        if (w) move(pivots[j], 0, w);
      }
    });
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
