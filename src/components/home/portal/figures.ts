// Cut-out pictures on a fine grid, so the people in them can bend.
import { CASTS, type CastName } from "./cast";
import type { Gl, Uniforms } from "./gl";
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
export type Troupe = { body: Sheet; faces: Sheet[] };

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

  // Everyone in one picture, and the painted eyes and mouths that go over them.
  function troupe(name: CastName, full?: Full): Troupe {
    const key = `${name}${full ? "-full" : ""}`, known = troupes.get(key);
    if (known) return known;
    const cast = CASTS[name], [w, h] = full?.size ?? cast.picture;
    const scale = full?.scale ?? 1, [ox, oy] = full?.offset ?? [0, 0];
    const made = {
      body: make(name, [0, 0, w, h], [0, 0, 1, 1], w > h ? 96 : 64, w > h ? 64 : 96, full),
      faces: cast.faces.map(({ at: [x, y, fw, fh], cell }) =>
        make(name, [x * scale + ox, y * scale + oy, fw * scale, fh * scale], cell, 8, 8, full)),
    };
    troupes.set(key, made);
    return made;
  }

  function show(piece: Sheet, moved: boolean, values: Uniforms) {
    pick("figure", values);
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
