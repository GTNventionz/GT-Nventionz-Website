import { CASTS, LOOP } from "./cast";
import { BUSINESS } from "./cast-data";
import { ARM, POINTS, poseAt, presenter, TAPS } from "./demo";
import { OPENING } from "./engine";
import { attachment } from "./heads";
import { BUSINESS_FULL, CREW, PHONE, type Full } from "./scenes";
import { bindSkin, grid, type Point } from "./skin";

const calm = { x: 0, y: 0 }, { parts, draw } = CASTS.business;
const at = (t: number, strength = 1) => draw(t, calm, strength).demo!;
const touches = TAPS.flatMap(([check, keep]) => [check, keep]);
const page = (t: number) => { const { slide, kept, fade } = at(t); return slide < .5 || fade > .5 ? "first" : kept < .5 ? "in stock" : "reserved"; };

it("touches the phone four times, always while he speaks", () => {
  expect(touches).toHaveLength(4);
  for (const t of [...touches, ...POINTS]) expect(BUSINESS.host.talks.some(([a, b]) => t > a && t < b), String(t)).toBe(true);
});

it("changes the page at every touch, and never without one", () => {
  for (const [check, keep, home] of TAPS) {
    expect([page(check - .02), page(check + .45)]).toEqual(["first", "in stock"]);
    expect([page(keep - .02), page(keep + .3)]).toEqual(["in stock", "reserved"]);
    expect(at(keep + .6).tick).toBe(1);
    expect(page(home + .6)).toBe("first"); // quietly back
    expect(at(home + .81)).toMatchObject({ slide: 0, kept: 0, tick: 0, fade: 0 });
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

it("draws the finger back to show the page, and points without touching", () => {
  for (const [check, keep] of TAPS) expect(Math.max(at(check + .8).away, at(keep - .75).away)).toBeGreaterThan(35);
  for (const t of POINTS) {
    expect(at(t).away).toBeLessThan(at(t - .25).away - 6);
    expect(at(t).away).toBeGreaterThan(15);
  }
});

it("shows the first page when you arrive and when the loop starts again", () => {
  for (const t of [0, .5, 2.2, OPENING, LOOP - .01]) expect(at(t), String(t)).toMatchObject({ slide: 0, kept: 0 });
});

function stage(strength: number, full?: Full) {
  const { size: [w, h], offset: [x, y], scale } = full ?? { size: [1536, 1024], offset: [0, 0], scale: 1 };
  const cols = w / 16, mesh = grid(-x / scale, -y / scale, w / scale, h / scale, cols, h / 16);
  const palm = parts.findIndex(p => p.part === "palm"), chest = parts.findIndex(p => p.who === "host" && p.part === "body");
  const rig = presenter(mesh, cols, parts[palm].pivot), bend = bindSkin(mesh.points, parts), body = mesh.points.slice();
  const spot = (i: number, p: Point) => attachment(rig.arms[i].mesh, Math.ceil(ARM.poses[i].at[2] / 12), ...p);
  return { rig, body, cols, mesh, spot, set(t: number) {
    const { poses, demo } = draw(t, calm, strength);
    bend(body, poses);
    rig.move(body, demo!, poses[palm], (poses[chest].turn ?? 0) * Math.PI / 180);
    rig.screen.lay(body);
    return demo!;
  } };
}
const views: [string, number, Full?][] = [["wide", 1], ["phone", 1, BUSINESS_FULL], ["balcony", CREW.groups[1].strength]];
const tap = ARM.poses.length - 1, place = ARM.poses[tap].tip;

it.each(views)("puts the fingertip on the button at every touch (%s)", (_, strength, full) => {
  const { rig, body, cols, mesh, spot, set } = stage(strength, full), { out } = rig.arms[tap];
  const finger = spot(tap, [place[0] - 1, place[1] + 1.5]), button = attachment(mesh, cols, ...place);
  const gap = () => Math.hypot(finger(out, 0) - button(body, 0), finger(out, 1) - button(body, 1));
  for (const t of touches) {
    expect(poseAt(set(t).reach)).toBe(tap);
    expect(gap(), "touching at " + t).toBeLessThan(3);
    for (const other of [t - .25, t + .4]) {
      set(other);
      expect(gap(), "clear of it at " + other).toBeGreaterThan(12);
    }
  }
});

it.each(views)("moves the arm without a jump, one hand at a time (%s)", (_, strength, full) => {
  const { rig, spot, set } = stage(strength, full), joints = ARM.poses.map(({ wrist, tip }, i) => [spot(i, wrist), spot(i, [tip[0] - 2, tip[1] + 2])]);
  const places = (i: number) => joints[i].map(joint => [joint(rig.arms[i].out, 0), joint(rig.arms[i].out, 1)]);
  let before = poseAt(set(0).reach), last = places(before), was = rig.arms[before].out.slice(), changes = 0;
  for (let i = 1; i <= LOOP * 60; i++) {
    const pose = poseAt(set(i / 60).reach), now = places(pose), { out } = rig.arms[pose], label = `painting ${pose} at ${i / 60}`;
    // No painting is left out, and the next one goes on where the last one was: the same wrist, the same finger.
    expect(Math.abs(pose - before), label).toBeLessThan(2);
    now.forEach(([x, y], k) => expect(Math.hypot(x - last[k][0], y - last[k][1]), label).toBeLessThan(9));
    if (pose !== before) changes++;
    else {
      let most = 0;
      for (let j = 0; j < out.length; j++) most = Math.max(most, Math.abs(out[j] - was[j]));
      expect(most, label).toBeLessThan(9);
    }
    [before, last, was] = [pose, now, out.slice()];
  }
  expect(changes).toBe(4 * tap); // there and back, twice
});

it("is the painting itself with an open palm and at the touch", () => {
  const { rig, mesh } = stage(1);
  for (const [k, reach] of [[0, 0], [tap, 1]]) {
    rig.move(mesh.points, { ...at(0), reach, away: 0 }, {}, 0);
    rig.arms[k].out.forEach((v, i) => expect(Math.abs(v - rig.arms[k].mesh.points[i])).toBeLessThan(.01));
  }
});

it("lays the pages exactly on the painted screen, and the button where he touches", () => {
  const { rig, mesh } = stage(1);
  rig.screen.lay(mesh.points);
  const { out, uv } = rig.screen, corner = (u: number, v: number) => { const i = uv.findIndex((_, k) => k % 2 === 0 && uv[k] === u && uv[k + 1] === v); return [out[i], out[i + 1]]; };
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => corner(u, v).forEach((value, n) => expect(value).toBeCloseTo(PHONE[i][n], 2)));
  const [a, b, c, d] = PHONE, [u, w] = [ARM.press[0], ARM.press[1] / 2.11];
  for (const n of [0, 1]) expect(Math.abs((a[n] * (1 - u) + b[n] * u) * (1 - w) + (d[n] * (1 - u) + c[n] * u) * w - place[n])).toBeLessThan(1.5);
  // Measured on the painted phone: the blue bar.
  expect(place[0]).toBeGreaterThan(840);
  expect(place[0]).toBeLessThan(908);
  expect(place[1]).toBeGreaterThan(413);
  expect(place[1]).toBeLessThan(432);
  const [x, y, wide, high] = ARM.button;
  expect(Math.abs(ARM.press[0] - x)).toBeLessThan(wide);
  expect(Math.abs(ARM.press[1] - y)).toBeLessThan(high);
});
