import { CASTS, LOOP } from "./cast";
import { ARM, presenter, shares, TAPS } from "./demo";
import { attachment } from "./heads";
import { BUSINESS_FULL, CREW, PHONE, type Full } from "./scenes";
import { bindSkin, grid } from "./skin";

const calm = { x: 0, y: 0 }, { parts, draw } = CASTS.business;
const at = (t: number, strength = 1) => draw(t, calm, strength).demo!;
const touches = TAPS.flatMap(([check, keep]) => [check, keep]);
const page = (t: number) => { const { slide, kept } = at(t); return slide < .5 ? "first" : kept < .5 ? "in stock" : "reserved"; };

it("changes the page at every touch, and never without one", () => {
  for (const [check, keep, home] of TAPS) {
    expect([page(check - .02), page(check + .45)]).toEqual(["first", "in stock"]);
    expect([page(keep - .02), page(keep + .3)]).toEqual(["in stock", "reserved"]);
    expect(at(keep + .6).tick).toBe(1);
    expect(at(home + .6)).toMatchObject({ slide: 0, kept: 0, tick: 0 }); // quietly back
    // It starts with the touch itself, not before and not after.
    for (const [t, part] of [[check, "slide"], [keep, "kept"]] as const) {
      expect(at(t).touch).toBeCloseTo(1);
      expect(at(t).away).toBeCloseTo(0);
      expect(at(t)[part]).toBeCloseTo(0);
      expect(at(t + .05)[part]).toBeGreaterThan(0);
      expect(at(t + .05).ring).toBeGreaterThan(0);
    }
  }
  for (let i = 1; i < LOOP * 60; i++) {
    const t = i / 60, was = at(t - 1 / 60), now = at(t);
    if (now.slide <= was.slide && now.kept <= was.kept) continue;
    expect(touches.some(tap => t >= tap && t < tap + .5), "a page came by itself at " + t).toBe(true);
  }
});

it("shows the first page when you arrive and when the loop starts again", () => {
  for (const t of [0, .5, 2.2, LOOP - .35, LOOP - .01]) expect(at(t), String(t)).toMatchObject({ slide: 0, kept: 0 });
});

function stage(strength: number, full?: Full) {
  const { size: [w, h], offset: [x, y], scale } = full ?? { size: [1536, 1024], offset: [0, 0], scale: 1 };
  const cols = w / 16, mesh = grid(-x / scale, -y / scale, w / scale, h / scale, cols, h / 16);
  const palm = parts.findIndex(p => p.part === "palm"), chest = parts.findIndex(p => p.who === "host" && p.part === "body");
  const rig = presenter(mesh, cols, parts[palm].pivot), bend = bindSkin(mesh.points, parts), body = mesh.points.slice();
  return { rig, body, cols, mesh, set(t: number) {
    const { poses, demo } = draw(t, calm, strength);
    bend(body, poses);
    rig.move(body, demo!, poses[palm], (poses[chest].turn ?? 0) * Math.PI / 180);
    rig.screen.lay(body);
    return demo!;
  } };
}
const views: [string, number, Full?][] = [["wide", 1], ["phone", 1, BUSINESS_FULL], ["balcony", CREW.groups[1].strength]];

it.each(views)("puts the fingertip on the button at every touch (%s)", (_, strength, full) => {
  const { rig, body, cols, mesh, set } = stage(strength, full), tap = rig.arms[2];
  const finger = attachment(tap.mesh, Math.ceil(ARM.poses[2].at[2] / 12), ...ARM.tip), button = attachment(mesh, cols, ...ARM.tip);
  const gap = () => Math.hypot(finger(tap.out, 0) - button(body, 0), finger(tap.out, 1) - button(body, 1));
  for (const t of touches) {
    set(t);
    expect(gap(), "touching at " + t).toBeLessThan(.5);
    set(t - .25);
    expect(gap(), "on the way at " + t).toBeGreaterThan(8);
    set(t + .4);
    expect(gap(), "gone again after " + t).toBeGreaterThan(8);
  }
});

it.each(views)("moves the arm without a jump and always shows one whole hand (%s)", (_, strength, full) => {
  const { rig, set } = stage(strength, full), last = rig.arms.map(({ out }) => out.slice());
  let before = shares(set(0).reach);
  for (let i = 1; i <= LOOP * 60; i++) {
    rig.arms.forEach(({ out }, k) => last[k].set(out));
    const now = shares(set(i / 60).reach);
    expect(Math.max(...now)).toBe(1);
    rig.arms.forEach(({ out }, k) => {
      if (!now[k] || !before[k]) return;
      let most = 0;
      for (let j = 0; j < out.length; j++) most = Math.max(most, Math.abs(out[j] - last[k][j]));
      expect(most, `painting ${k} at ${i / 60}`).toBeLessThan(16);
    });
    before = now;
  }
});

it("is each of the three paintings itself when its turn comes", () => {
  const { rig, mesh } = stage(1), rest = { reach: 0, away: 0, touch: 0, ring: 0, slide: 0, kept: 0, tick: 0 };
  [0, .45, 1].forEach((reach, k) => {
    rig.move(mesh.points, { ...rest, reach }, {}, 0);
    rig.arms[k].out.forEach((v, i) => expect(Math.abs(v - rig.arms[k].mesh.points[i])).toBeLessThan(k === 1 ? 6 : .01));
  });
});

it("lays the pages exactly on the painted screen", () => {
  const { rig, mesh } = stage(1);
  rig.screen.lay(mesh.points);
  const { out, uv } = rig.screen, corner = (u: number, v: number) => { const i = uv.findIndex((_, k) => k % 2 === 0 && uv[k] === u && uv[k + 1] === v); return [out[i], out[i + 1]]; };
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => corner(u, v).forEach((value, n) => expect(value).toBeCloseTo(PHONE[i][n], 2)));
  // The place where the ring starts is the one the finger touches.
  const [a, b, c, d] = PHONE, [u, w] = [ARM.press[0], ARM.press[1] / 2.11];
  for (const n of [0, 1]) expect((a[n] * (1 - u) + b[n] * u) * (1 - w) + (d[n] * (1 - u) + c[n] * u) * w).toBeCloseTo(ARM.tip[n], -.3);
});
