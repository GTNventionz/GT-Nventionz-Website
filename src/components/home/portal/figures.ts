import { CASTS, type CastName, type Mouth } from "./cast";
import { ARM, poseAt, presenter, type Demo } from "./demo";
import type { Gl, Uniforms } from "./gl";
import { portrait } from "./heads";
import { SHEETS } from "./heads-data";
import type { Full } from "./scenes";
import { bindSkin, grid, type Point, type Pose } from "./skin";

type Box = readonly number[];
export type Sheet = {
  rest: WebGLBuffer;
  now: WebGLBuffer;
  uv: WebGLBuffer;
  index: WebGLBuffer;
  count: number;
  norm: Float32Array;
  place: Full;
};

export function createFigures({ gl, pick, buffer, bind }: Gl) {
  const troupes = new Map<string, ReturnType<typeof assemble>>();

  function piece(mesh: ReturnType<typeof grid>, uv: Float32Array, place: Full): Sheet {
    const { points, triangles } = mesh;
    const norm = points.map((v, i) => (v * place.scale + place.offset[i % 2]) / place.size[i % 2]);
    return {
      rest: buffer(norm), now: buffer(norm), uv: buffer(uv), norm, place,
      index: buffer(triangles, gl.ELEMENT_ARRAY_BUFFER), count: triangles.length,
    };
  }

  function flat(cell: Box = [0, 0, 1, 1]) {
    const mesh = grid(0, 0, 1, 1, 1, 1);
    const uv = mesh.points.map((v, i) => cell[i % 2] + v * cell[2 + i % 2]);
    return piece(mesh, uv, { scale: 1, size: [1, 1], offset: [0, 0] });
  }

  function upload({ now, norm, place: { scale, size, offset } }: Sheet, points: Float32Array) {
    for (let i = 0; i < points.length; i++) norm[i] = (points[i] * scale + offset[i % 2]) / size[i % 2];
    gl.bindBuffer(gl.ARRAY_BUFFER, now);
    gl.bufferData(gl.ARRAY_BUFFER, norm, gl.DYNAMIC_DRAW);
  }

  function show(sheet: Sheet, moved: boolean, values: Uniforms, program = "figure") {
    pick(program, values);
    bind(0, moved ? sheet.now : sheet.rest);
    bind(1, sheet.uv);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sheet.index);
    gl.drawElements(gl.TRIANGLES, sheet.count, gl.UNSIGNED_SHORT, 0);
  }

  function assemble(name: CastName, full?: Full) {
    const { parts, picture, heads } = CASTS[name];
    const place = full ?? { size: picture, scale: 1, offset: [0, 0] as Point };
    const { size: [w, h], offset: [x, y], scale } = place;
    const cols = w / 16;
    const mesh = grid(-x / scale, -y / scale, w / scale, h / scale, cols, h / 16);
    const uv = mesh.points.map((v, i) => (v * scale + place.offset[i % 2]) / place.size[i % 2]);
    const body = piece(mesh, uv, place), bend = bindSkin(mesh.points, parts), out = mesh.points.slice();
    const sheetSize = name === "creators" ? null : SHEETS[name];
    const people = Object.entries(heads).map(([who, head]) => {
      const rig = portrait(who, head, parts, mesh, cols);
      const skull = piece(rig.mesh, rig.uv, place);
      const neck = piece(rig.neck.mesh, rig.neck.mesh.points, place);
      const hand = rig.hand && piece(rig.hand.mesh, rig.hand.mesh.points, place);
      const turned = rig.turned.map(({ mesh }) => piece(mesh, mesh.points, place));
      return { rig, neck, skull, turned, hand, head, facing: 0 };
    });
    // The host's arm and the screen he touches are pieces too.
    const palm = parts.findIndex(p => p.part === "palm"), chest = parts.findIndex(p => p.who === parts[palm]?.who && p.part === "body");
    const host = palm < 0 ? null : presenter(mesh, cols, parts[palm].pivot);
    const arms = host?.arms.map(arm => ({ arm, sheet: piece(arm.mesh, arm.mesh.points, place) })) ?? [];
    const screen = host && piece(host.screen.mesh, host.screen.uv, place);
    let shown: Demo | undefined;

    function bendTo(poses: Pose[], looks: Record<string, Mouth>, demo?: Demo) {
      bend(out, poses);
      shown = demo;
      if (host && demo) {
        host.move(out, demo, poses[palm], (poses[chest].turn ?? 0) * Math.PI / 180);
        host.screen.lay(out);
        upload(screen!, host.screen.out);
        const { sheet, arm } = arms[poseAt(demo.reach)];
        upload(sheet, arm.out);
      }
      for (const person of people) {
        const { rig, neck, skull, turned, hand } = person, { jaw, lid, rest, talking, round, gaze, turned: side = 0 } = looks[rig.who];
        person.facing = Math.round(side * turned.length);
        rig.move(out, poses, jaw, lid, rest, talking, round, gaze, person.facing);
        if (person.facing) { upload(turned[person.facing - 1], rig.turned[person.facing - 1].out); continue; }
        upload(neck, rig.neck.out);
        upload(skull, rig.out);
        if (hand && rig.hand) upload(hand, rig.hand.out);
      }
      upload(body, out);
    }

    function draw(moved: boolean, values: Uniforms, tex?: WebGLTexture) {
      if (people.length && !tex) return;
      show(body, moved, values);
      // A piece that only moves, with nothing on it that changes.
      const plain = (sheet: Sheet, base: Box, baseCell: Box) =>
        show(sheet, moved, { ...values, tex, sheetSize, base, baseCell, lid: 0, speaking: 0, seeing: 0 }, "head");
      if (screen && moved && shown && (shown.slide || shown.reach > .7)) show(screen, true, { ...values, ...shown, press: ARM.press, button: ARM.button }, "phone");
      const pose = moved && shown ? poseAt(shown.reach) : 0;
      if (host) plain(arms[pose].sheet, ARM.poses[pose].at, ARM.poses[pose].cell);
      for (const { rig, neck, skull, turned, hand, head, facing } of people) {
        if (moved && facing) { const { at, cell } = head.turned![facing - 1]; plain(turned[facing - 1], at, cell); continue; }
        if (!moved) rig.face.set(0, 0);
        plain(neck, head.neck.at, head.neck.cell);
        show(skull, moved, { ...values, tex, sheetSize, ...rig.face.values }, "head");
        if (hand && head.hand) plain(hand, head.hand.at, head.hand.cell);
      }
    }
    return { bendTo, draw };
  }

  function troupe(name: CastName, full?: Full) {
    const key = name + (full ? "-full" : "");
    let made = troupes.get(key);
    if (!made) {
      made = assemble(name, full);
      troupes.set(key, made);
    }
    return made;
  }
  return { troupe, show, flat: flat(), corner: flat };
}
