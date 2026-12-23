// How far each point of the bulb painting is from the inside edge of the glass,
// and from the bulb as a whole: negative inside. Kept in a small picture.
import { OUTLINE } from "../creators/column";
import type { Gl } from "./gl";
import { GLASS_EDGE } from "./scenes";
import { distance, type Point } from "./skin";
import { clamp } from "./timeline";

const SIZE = 192; // cells across; the drawing smooths between them

export function measureOutlines({ gl, texture }: Gl, art: number) {
  const data = new Float32Array(SIZE * SIZE * 2), glass = curve(GLASS_EDGE), whole = trace(OUTLINE);
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const px = (x + .5) / SIZE * art, py = (y + .5) / SIZE * art;
    data[i++] = distance(px, py, glass);
    data[i++] = distance(px, py, whole);
  }
  const made = texture(), cell = (n: number) => clamp(Math.floor(n / art * SIZE), 0, SIZE - 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, SIZE, SIZE, 0, gl.RG, gl.FLOAT, data);
  return { texture: made, fromGlass: (x: number, y: number) => data[(cell(y) * SIZE + cell(x)) * 2] };
}

// A smooth closed line through points.
function curve(line: Point[]): Point[] {
  const n = line.length, out: Point[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [line[(i + n - 1) % n], line[i], line[(i + 1) % n], line[(i + 2) % n]];
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      out.push([0, 1].map(j => .5 * (
        2 * b[j] + (c[j] - a[j]) * t
        + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t ** 2
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3
      )) as Point);
    }
  }
  return out;
}
function trace(shape: string): Point[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", shape);
  const length = path.getTotalLength();
  return Array.from({ length: 160 }, (_, i) => {
    const { x, y } = path.getPointAtLength(i / 160 * length);
    return [x, y];
  });
}
