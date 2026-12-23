// Cut-out pictures on a fine grid, so the people in them can bend.
import { CASTS, type CastName, type Mouth } from "./cast";
import type { Gl, Uniforms } from "./gl";
import type { Head } from "./heads-data";
import type { Full } from "./scenes";
import { bindSkin, grid, type Point, type Pose } from "./skin";

type Box = readonly number[]; // x, y, width, height
export type Sheet = {
  rest: WebGLBuffer;
  now: WebGLBuffer;
  uv: WebGLBuffer;
  index: WebGLBuffer;
  count: number;
  bend: ReturnType<typeof bindSkin>;
  out: Float32Array;
  norm: Float32Array;
  size: Point;
  scale: number;
};
export type Troupe = { body: Sheet; face: Uniforms; feel: (looks: Record<string, Mouth>) => void };

export function createFigures({ gl, pick, buffer, bind }: Gl) {
  const troupes = new Map<string, Troupe>();

  // cell: the part of the picture that this sheet shows, 0..1.
  function make(cast: CastName | null, box: Box, cell: Box, cols: number, rows: number, full?: Full): Sheet {
    const size = full?.size ?? (cast ? CASTS[cast].picture : [1, 1]) as Point;
    const scale = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    const { points, triangles } = grid(box[0], box[1], box[2], box[3], cols, rows);
    const uv = points.map((v, i) => cell[i % 2] + (v - box[i % 2]) / box[2 + i % 2] * cell[2 + i % 2]);
    const norm = points.map((v, i) => v / size[i % 2]);
    const move = ([x, y]: Point): Point => [x * scale + ox, y * scale + oy];
    const parts = cast
      ? CASTS[cast].parts.map(({ pivot, area, soft }) => ({ pivot: move(pivot), area: area.map(move), soft: soft * scale }))
      : [];
    return {
      rest: buffer(norm), now: buffer(norm), uv: buffer(uv),
      index: buffer(triangles, gl.ELEMENT_ARRAY_BUFFER), count: triangles.length,
      bend: bindSkin(points, parts),
      out: new Float32Array(points.length), norm: new Float32Array(points.length),
      size, scale,
    };
  }

  // Everyone in one picture, with their heads painted large on a sheet of their own.
  function troupe(name: CastName, full?: Full): Troupe {
    const key = `${name}${full ? "-full" : ""}`, known = troupes.get(key);
    if (known) return known;
    const [w, h] = full?.size ?? CASTS[name].picture;
    const made = {
      body: make(name, [0, 0, w, h], [0, 0, 1, 1], w > h ? 96 : 64, w > h ? 64 : 96, full),
      ...faces(name, w, h, full),
    };
    troupes.set(key, made);
    return made;
  }
  // Where each head, mouth and pair of eyes is, once and for all; only the mood changes.
  function faces(name: CastName, w: number, h: number, full?: Full) {
    const heads = Object.values(CASTS[name].heads), scale = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    const pack = (of: (head: Head) => readonly number[]) => Float32Array.from(heads.flatMap(head => [...of(head)]));
    const onPicture = ([x, y, rw, rh]: Head["at"]) => [(x * scale + ox) / w, (y * scale + oy) / h, rw * scale / w, rh * scale / h];
    const mood = new Float32Array(heads.length * 4);
    const still: Uniforms = heads.length ? {
      headAt: pack(head => onPicture(head.at)), headCell: pack(head => head.cell), rim: pack(head => head.rim),
      swing: pack(({ lips: [, , rw, rh], swing: [x, y], thin = 0 }) => [x / rw, y / rh, thin]),
      lipsAt: pack(head => onPicture(head.lips)), closedCell: pack(head => head.closed), openCell: pack(head => head.open),
      eyesAt: pack(head => onPicture(head.eyes)), shutCell: pack(head => head.shut),
      bite: pack(({ lips: [x, y, rw, rh], bite: [a, b] }) => [(a[0] - x) / rw, (a[1] - y) / rh, (b[0] - x) / rw, (b[1] - y) / rh]),
      gape: pack(({ lips: [, , rw, rh], gape, peak, chin }) => [gape / rh, peak, chin / rh, rw / rh]),
      heads: { int: heads.length }, mood,
    } : {};
    return {
      face: still,
      feel(looks: Record<string, Mouth>) {
        Object.keys(CASTS[name].heads).forEach((who, i) => {
          const { closed = 0, open = 0, jaw = 0, lid = 0 } = looks[who] ?? {};
          mood.set([closed, open, jaw, lid], i * 4);
        });
      },
    };
  }

  function show(piece: Sheet, moved: boolean, values: Uniforms) {
    pick("figure", { heads: { int: 0 }, ...values });
    bind(0, moved ? piece.now : piece.rest);
    bind(1, piece.uv);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, piece.index);
    gl.drawElements(gl.TRIANGLES, piece.count, gl.UNSIGNED_SHORT, 0);
  }

  function bendTo(piece: Sheet, poses: Pose[]) {
    const { out, norm, size, scale } = piece;
    const sized = scale === 1 ? poses : poses.map(pose => ({ ...pose, x: (pose.x ?? 0) * scale, y: (pose.y ?? 0) * scale }));
    piece.bend(out, sized);
    for (let i = 0; i < out.length; i++) norm[i] = out[i] / size[i % 2];
    gl.bindBuffer(gl.ARRAY_BUFFER, piece.now);
    gl.bufferData(gl.ARRAY_BUFFER, norm, gl.DYNAMIC_DRAW);
  }

  return { make, troupe, show, bendTo, flat: make(null, [0, 0, 1, 1], [0, 0, 1, 1], 1, 1) };
}
