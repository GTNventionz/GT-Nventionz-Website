import { makePathLights, POOL, TRAIL, walkAlong } from "./lights";
import { SCENES, type PathPoint } from "./scenes";

// From truth-units.json at 40 even intervals and at the tips of the bends. Extra samples follow the summit turns.
const measured: Record<string, PathPoint[]> = {
  plaza: [
    [-173.35, 79.29, .36, 19.45], [-185.14, 69.15, .38, 19.14], [-179.54, 59.72, .39, 18.89], [-153.94, 48.95, .38, 18.55],
    [-129.91, 41.98, .36, 18.34], [-103.1, 35.84, .32, 18.15], [-78.57, 30.96, .28, 18], [-53.93, 26.68, .25, 17.87],
    [-26.79, 22.4, .23, 17.74], [-2.04, 18.73, .22, 17.63], [22.43, 13.61, .22, 17.48], [48.92, 6.29, .22, 17.26],
    [71.84, -3.54, .23, 16.96], [87.05, -22.94, .25, 16.38], [86.58, -25.6, .24, 16.31], [67.11, -41.45, .2, 15.83],
    [44.18, -51.34, .18, 15.53], [19.07, -62.74, .18, 15.18], [6.48, -78.15, .18, 14.73], [7.66, -83.44, .18, 14.58],
    [27.92, -98.32, .17, 14.12], [53.59, -107.44, .16, 13.85], [77.69, -114.09, .15, 13.65], [104.27, -120.95, .16, 13.44],
    [128.29, -127.9, .18, 13.23], [151.56, -137.88, .21, 12.91], [156.04, -144.88, .2, 12.72], [141.17, -158.18, .16, 12.34],
    [116.87, -164.27, .14, 12.15], [92.35, -169.08, .13, 12], [65.28, -174.01, .13, 11.85], [40.85, -179.19, .13, 11.7],
    [14.38, -187.44, .14, 11.43], [9.5, -194.05, .13, 11.25], [22.78, -205.33, .12, 10.92], [47, -211.74, .11, 10.72],
    [73.95, -217.34, .11, 10.55], [98.45, -222.1, .12, 10.41], [123.03, -226.68, .13, 10.27], [150, -232.01, .13, 10.11],
    [174.44, -237.3, .13, 9.95], [200.77, -245.07, .13, 9.74], [222.15, -255.91, .13, 9.39], [201.77, -266.7, .12, 9.07],
    [175.02, -273.09, .1, 8.88], [161.21, -281.4, .08, 8.63], [161.96, -288.84, .07, 8.41],
  ],
  terrace: [
    [75.46, 16.48, .44, 16.66], [93.77, 8.66, .41, 16.39], [112.46, 1.54, .39, 16.14], [129.02, -4.21, .39, 15.94],
    [147.96, -10.46, .38, 15.72], [167.02, -16.71, .38, 15.5], [186.08, -22.71, .37, 15.29], [204.86, -29.45, .36, 15.05],
    [221.15, -35.87, .35, 14.82], [239.15, -44.93, .34, 14.49], [247.35, -58.19, .32, 14.05], [245.37, -63.45, .32, 13.89],
    [227.96, -74.36, .31, 13.49], [209.19, -81.27, .31, 13.24], [192.35, -85.91, .3, 13.08], [172.86, -90.48, .29, 12.92],
    [153.29, -94.57, .27, 12.78], [133.6, -98.33, .27, 12.64], [113.99, -102.04, .25, 12.52], [96.78, -105.28, .24, 12.4],
    [77.1, -108.89, .24, 12.27], [57.46, -112.64, .24, 12.14], [37.94, -116.94, .23, 11.99], [18.65, -122.67, .23, 11.77],
    [9.96, -132.58, .21, 11.44], [12.43, -137.76, .2, 11.29], [31.42, -145.48, .18, 10.99], [50.88, -150.24, .17, 10.83],
    [70.44, -154.35, .16, 10.68], [90.08, -157.9, .16, 10.55], [107.35, -160.86, .16, 10.45], [127.03, -164.36, .16, 10.33],
    [146.77, -167.79, .16, 10.21], [166.4, -171.4, .16, 10.08], [185.97, -175.4, .16, 9.94], [202.99, -179.49, .17, 9.8],
    [222.1, -185.44, .17, 9.59], [236.43, -194.86, .16, 9.26], [236.17, -197.43, .16, 9.17], [218.41, -205.91, .14, 8.87],
    [199.14, -211.16, .13, 8.69], [182.21, -215.71, .12, 8.53], [163.02, -221.02, .1, 8.34], [161.27, -222.77, .09, 8.28],
    [175.9, -229.77, .09, 8.04],
  ],
  shops: [
    [-398.67, 11.1, .31, 16.25], [-382.97, 3.31, .3, 15.97], [-364.33, -3.81, .27, 15.72], [-347.75, -9.38, .26, 15.52],
    [-328.54, -14.93, .25, 15.33], [-311.56, -19.24, .25, 15.18], [-294.49, -23, .25, 15.04], [-275.02, -27.6, .26, 14.88],
    [-257.99, -31.65, .26, 14.74], [-238.56, -36.31, .26, 14.58], [-222.81, -44.9, .25, 14.27], [-220.17, -49.91, .25, 14.11],
    [-227.4, -60.91, .23, 13.76], [-246.58, -67.2, .2, 13.51], [-263.65, -70.9, .2, 13.37], [-283.28, -74.65, .18, 13.24],
    [-300.47, -78.07, .17, 13.13], [-317.58, -81.51, .17, 13.01], [-337.06, -86.06, .16, 12.86], [-353.82, -91.02, .16, 12.67],
    [-371.38, -101.72, .15, 12.29], [-372.02, -104.58, .14, 12.2], [-361.99, -116.61, .13, 11.8], [-345.61, -123, .13, 11.56],
    [-326.55, -128.98, .12, 11.35], [-309.56, -133.18, .12, 11.2], [-290.02, -137.64, .13, 11.04], [-272.97, -141.41, .13, 10.91],
    [-255.77, -144.87, .13, 10.79], [-236.25, -149.01, .13, 10.65], [-219.04, -152.16, .13, 10.54], [-199.43, -156.25, .13, 10.4],
    [-182.27, -159.69, .13, 10.28], [-165.14, -163.21, .13, 10.16], [-145.49, -166.88, .13, 10.01], [-128.47, -170.93, .14, 9.87],
    [-109.2, -176.42, .15, 9.68], [-92.96, -183.12, .15, 9.44], [-87.79, -188.7, .15, 9.26], [-92.88, -196.95, .14, 8.97],
    [-111.62, -203.78, .13, 8.73], [-128.48, -208.46, .11, 8.57], [-147.73, -213.77, .1, 8.38], [-164.6, -218.4, .09, 8.22],
  ],
  summit: [
    [-222.6, 647.73, .95, 61.1], [-220.74, 643.65, .95, 60.8], [-220.74, 641.4, .95, 60.62], [-227.73, 628.23, .95, 59.64],
    [-214.94, 616.43, .94, 58.75], [-178.5, 599.95, .91, 57.5], [-142.66, 582.17, .88, 56.17], [-109.06, 560.59, .83, 54.56],
    [-81.3, 528.69, .75, 52.16], [-78.26, 516.5, .72, 51.26], [-84.1, 489.6, .65, 49.23], [-85.11, 482.09, .62, 48.68],
    [-71.79, 452.79, .55, 46.48], [-41.37, 427.19, .49, 44.56], [-5.38, 409.92, .45, 43.27], [32.25, 396.35, .42, 42.25],
    [70.33, 384.08, .39, 41.33], [108.25, 371.28, .36, 40.37], [145.03, 355.72, .32, 39.19], [169.3, 328.43, .28, 37.15],
    [169.17, 325.82, .28, 36.96], [163.95, 314.26, .27, 36.11], [140.19, 295.97, .26, 34.72], [103.67, 279.75, .26, 33.5],
    [65.86, 266.67, .26, 32.52], [27.87, 254.04, .27, 31.59], [-9.54, 240.02, .27, 30.53], [-37.27, 215.91, .29, 28.71],
    [-37.15, 213.18, .29, 28.52], [-30.26, 202.12, .28, 27.73], [-5.72, 189.28, .25, 26.74], [8.49, 184.52, .24, 26.38],
    [32.6, 177.83, .24, 25.87], [56.9, 171.91, .24, 25.43], [71.63, 168.99, .24, 25.2], [110.72, 160.69, .22, 24.59],
    [152.31, 151.84, .2, 23.92], [190.94, 141.53, .22, 23.15], [228.07, 126.76, .24, 21.99], [237.36, 114.34, .23, 21.09],
    [230.75, 102.91, .22, 20.29], [219.35, 97.32, .2, 19.84], [202.63, 91.98, .19, 19.43], [180.75, 86.68, .17, 19.03],
    [141.48, 79.11, .15, 18.46], [102.26, 71.44, .13, 17.87], [64.25, 57.95, .12, 16.8], [62.23, 52.51, .11, 16.45],
    [70.63, 42.23, .1, 15.73], [80.09, 38.63, .1, 15.41], [92.06, 35.18, .1, 15.13], [111.37, 30.04, .1, 14.76],
    [130.89, 25.62, .09, 14.42], [172.54, 17.15, .1, 13.8], [211.54, 8.37, .11, 13.14], [246.48, -8.77, .1, 11.86],
    [242.28, -14.93, .09, 11.41], [235.29, -17.95, .09, 11.18], [225.76, -20.82, .07, 10.95], [211.07, -23.96, .07, 10.72],
    [171.64, -30.52, .04, 10.2], [153.35, -40.42, .03, 9.49], [161.01, -46.41, .03, 9.04], [165.77, -47.9, .03, 8.92],
    [168.21, -48.52, .03, 8.88],
  ],
};

const distance = (a: PathPoint, b: PathPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const stride = 1 + TRAIL + POOL; // projected points per light
const middle = (c: number) => (c * POOL + (POOL - 1) / 2) * 4;
const speed = .085;

it("keeps every summit light above 5% brightness within its lift of the painted line", () => {
  const { path } = SCENES.find(scene => scene.name === "summit")!;
  const draw = makePathLights(), duration = 1 / speed;
  const frames = Math.ceil(duration * 120), line = measured.summit;
  let worst = 0;
  for (let frame = 0; frame <= frames; frame++) {
    const head = frame / frames;
    const { orbs } = draw(path, head * duration, head, 1, () => {});
    for (let c = 0; c < 4; c++) {
      const k = c * 4, peak = c === 3 ? 1 : .92;
      if (orbs[k + 3] <= .05 * peak) continue;
      const x = orbs[k], y = orbs[k + 1], lift = orbs[k + 2] / 1.4 * 1.1;
      let nearest = Infinity;
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], dx = line[i][0] - a, dy = line[i][1] - b;
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
        nearest = Math.min(nearest, Math.hypot(x - a - t * dx, y - b - t * dy));
      }
      worst = Math.max(worst, nearest - lift);
    }
  }
  expect(worst).toBeLessThanOrEqual(0);
});

for (const { name, path, sun, focus } of SCENES) describe(name + " path", () => {
  const stepAt60 = speed / 60;

  it("follows the painted centre and its depth from the near end to the route's end", () => {
    const route = walkAlong(path), truth = measured[name];
    expect(distance(route.at(0), truth[0])).toBeLessThan(1);
    expect(route.at(1).slice(0, 2)).toEqual(name === "summit" ? truth.at(-1)!.slice(0, 2) : sun);
    const samples = Array.from({ length: Math.ceil(route.length * 4) }, (_, i) => route.at(i / (route.length * 4)));
    for (const point of truth) {
      const closest = samples.reduce((a, b) => distance(a, point) < distance(b, point) ? a : b);
      expect(distance(closest, point)).toBeLessThan(1);
      expect(Math.abs(closest[2] - point[2])).toBeLessThan(.025);
      expect(Math.abs(closest[3] - point[3])).toBeLessThan(1);
    }
  });

  it("keeps an even pace through the hairpins", () => {
    const route = walkAlong(path), steps = Math.ceil(route.length * 2), step = route.length / steps;
    let previous = route.at(0), worst = 0;
    for (let i = 1; i <= steps; i++) {
      const next = route.at(i / steps);
      worst = Math.max(worst, Math.abs(distance(previous, next) / step - 1));
      previous = next;
    }
    expect(worst).toBeLessThan(.02);
  });

  it("changes size by at most 3% per frame at 60 fps, right up to the end", () => {
    const draw = makePathLights();
    let worst = 0;
    for (const scale of [.5, 1.6]) {
      let previous = 0, guide = 0;
      for (let frame = 0; frame * stepAt60 < 1; frame++) {
        const time = frame / 60;
        const { orbs } = draw(path, time, time * speed, scale, p => project(p, scale));
        if (frame) worst = Math.max(worst, Math.abs(orbs[2] / previous - 1), Math.abs(orbs[14] / guide - 1));
        previous = orbs[2];
        guide = orbs[14];
      }
      const end = draw(path, 0, 1, scale, p => project(p, scale));
      worst = Math.max(worst, Math.abs(end.orbs[14] / guide - 1));
    }
    expect(worst).toBeLessThanOrEqual(.03);
  });

  // The summit's path stops at its last bend, so there the light goes out on it.
  it.skipIf(name === "summit")("keeps at least half the light at the last painted bend", () => {
    const draw = makePathLights(), route = walkAlong(path), truth = measured[name];
    const bend = truth.findLast(([x], i) => i > 0 && i < truth.length - 1 &&
      (x - truth[i - 1][0]) * (truth[i + 1][0] - x) < 0)!;
    let head = 0;
    for (let i = 1; i <= 4000; i++) {
      if (distance(route.at(i / 4000), bend) < distance(route.at(head), bend)) head = i / 4000;
    }
    const { orbs } = draw(path, head / speed, head, 1, () => {});
    expect(orbs[3]).toBeGreaterThanOrEqual(.5);
    expect(orbs[15]).toBeGreaterThanOrEqual(.5);
  });

  it("brings up the brightness over .4 seconds and fades every layer by the end", () => {
    const draw = makePathLights();
    const at = (u: number) => draw(path, 0, u, 1, () => {});
    expect(at(0).orbs[15]).toBe(0);
    expect(at(.2 * speed).orbs[15]).toBeCloseTo(.5);
    expect(at(.4 * speed).orbs[15]).toBe(1);
    expect(at(1 - .7 * speed).orbs[15]).toBe(1);
    const { orbs, halos, pools, trails } = at(1 - .2 * speed);
    expect(orbs[15]).toBeGreaterThan(0);
    expect(orbs[15]).toBeLessThan(1);
    expect(halos[15] / .88).toBeCloseTo(orbs[15]);
    expect(pools[middle(3) + 3]).toBeGreaterThan(0);
    expect(trails[3 * TRAIL * 4 + 3]).toBeGreaterThan(0);
    const end = at(1);
    expect(end.pools[middle(3)]).toBeCloseTo(path.at(-1)![0], 3);
    expect(end.pools[middle(3) + 1]).toBeCloseTo(path.at(-1)![1], 3);
    for (const layer of Object.values(end)) {
      for (let i = layer.length * .75 + 3; i < layer.length; i += 4) expect(layer[i]).toBe(0);
    }
  });

  it("runs each head and its whole tail back along the same curve before lifting", () => {
    const draw = makePathLights(), route = walkAlong(path);
    for (const lead of [.23, .46, .71, .94]) {
      const feet: PathPoint[] = [];
      draw(path, 3, lead, 1, point => feet.push([...point]));
      expect(feet).toHaveLength(4 * stride);
      for (let c = 0; c < 4; c++) {
        const head = c === 3 ? lead : (3 * speed + c / 3) % 1;
        let s = head * route.length;
        expect(distance(feet[c * stride], route.at(head))).toBeLessThan(.001);
        for (let j = 1; j <= TRAIL; j++) {
          const foot = feet[c * stride + j];
          const last = s;
          do { s -= .1; } while (s > 0 && distance(route.at(s / route.length), foot) > .06);
          expect(last - s).toBeGreaterThan(.1);
          expect(distance(route.at(s / route.length), foot)).toBeLessThan(.06);
        }
      }
    }
  });

  function project(p: PathPoint, scale: number) {
    const [x, y, d] = p;
    p[0] = (x - 56 * (d - .35) + (x - focus[0]) * .1 * d) * scale;
    p[1] = (y + 33 * (d - .35) + (y - focus[1]) * .1 * d) * scale;
  }

  it("turns the 3:1 pool along the path and keeps it inside the painted glow", () => {
    const draw = makePathLights(), route = walkAlong(path);
    let worst = 0, reach = 0, gap = 0;
    for (const scale of [.5, 1.6]) for (let frame = 0; frame <= Math.ceil(1 / stepAt60); frame++) {
      const head = Math.min(1, frame * stepAt60);
      const { pools, orbs } = draw(path, 0, head, scale, p => project(p, scale));
      const body = orbs[14] / 1.4, radius = pools[middle(3) + 2];
      for (let j = 0; j < POOL; j++) {
        const k = (3 * POOL + j) * 4;
        // The ends reach three radii either side of the centre, including the soft edge.
        const offset = (j / (POOL - 1) - .5) * 4 * radius;
        const foot = route.at(head + offset / (scale * route.length));
        project(foot, scale);
        const miss = Math.hypot(pools[k] - foot[0], pools[k + 1] - foot[1]);
        worst = Math.max(worst, miss);
        reach = Math.max(reach, (miss + pools[k + 2]) / (foot[3] * scale));
        if (j) gap = Math.max(gap, Math.hypot(pools[k] - pools[k - 4], pools[k + 1] - pools[k - 3]) / radius);
      }
      expect(3 * radius).toBeGreaterThan(body);
    }
    expect(worst).toBeLessThan(.001);
    expect(reach).toBeLessThanOrEqual(1);
    expect(gap).toBeLessThan(.75);
  });

  it("floats a round light just above its pool, even at phone scale", () => {
    const draw = makePathLights(), route = walkAlong(path);
    for (const scale of [.5, 1.6]) for (const lead of [.12, .5, .82, .97]) {
      const { orbs, halos, pools, trails } = draw(path, 3, lead, scale, p => project(p, scale));
      expect(orbs).toHaveLength(4 * 4);
      expect(orbs.length + halos.length + pools.length + trails.length).toBeLessThanOrEqual(4 * 60 * 4);
      for (let c = 0; c < 4; c++) {
        const foot = route.at(c === 3 ? lead : (3 * speed + c / 3) % 1);
        project(foot, scale);
        const k = c * 4, body = orbs[k + 2] / 1.4, lift = foot[1] - orbs[k + 1];
        expect(orbs[k]).toBeCloseTo(foot[0], 3);
        const width = foot[3] * scale;
        expect(orbs[k + 2]).toBeGreaterThanOrEqual(Math.fround(1.4 * Math.max(2, width * .33)));
        expect(orbs[k + 2]).toBeLessThanOrEqual(Math.fround(1.4 * Math.max(2, width * (foot[3] >= 40 ? .38 : .61))));
        expect(lift / body).toBeCloseTo(1.1, 3);
        expect(halos[k]).toBe(orbs[k]);
        expect(halos[k + 1]).toBe(orbs[k + 1]);
        expect(halos[k + 2] / body).toBeCloseTo(2.5);

        const centre = middle(c);
        expect(pools[centre]).toBe(orbs[k]);
        expect(pools[centre + 1]).toBeCloseTo(foot[1], 3);
        expect(pools[centre + 3]).toBeGreaterThan(0);
      }
    }
  });

  it("lights the ground more strongly nearby than on the bright far path", () => {
    const draw = makePathLights();
    const poolAt = (lead: number) => {
      const { pools } = draw(path, 0, lead, 1, p => project(p, 1)), i = middle(3) + 3;
      // The two neighbours each contribute about half their light at the centre.
      return pools[i] + .5 * (pools[i - 4] + pools[i + 4]);
    };
    expect(poolAt(.16)).toBeGreaterThan(.4);
    expect(poolAt(.8)).toBeLessThan(poolAt(.16));
  });

  it("lowers the tail smoothly and leaves its second half on the painted centre", () => {
    const draw = makePathLights();
    for (const lead of [.18, .46, .71, .94]) {
      const feet: PathPoint[] = [];
      const { trails, orbs } = draw(path, 3, lead, 1, p => {
        project(p, 1);
        feet.push([...p]);
      });
      const start = 3 * TRAIL, body = orbs[14] / 1.4;
      let height = feet[3 * stride][1] - orbs[13], length = 0, above = 0;
      let x = orbs[12], y = orbs[13];
      expect(trails[start * 4 + 2] * .55 / body).toBeCloseTo(.9, 1);
      for (let j = 0; j < TRAIL; j++) {
        const k = (start + j) * 4, foot = feet[3 * stride + j + 1], next = foot[1] - trails[k + 1];
        length += Math.hypot(trails[k] - x, trails[k + 1] - y);
        x = trails[k];
        y = trails[k + 1];
        if (next > .001) above = length;
        expect(trails[k]).toBeCloseTo(foot[0], 3);
        expect(next).toBeGreaterThanOrEqual(-.001);
        expect(next).toBeLessThanOrEqual(height + .001);
        expect(height - next).toBeLessThan(body * .15);
        if (j >= TRAIL / 2) expect(next).toBeCloseTo(0, 3);
        if (j) expect(trails[k + 2]).toBeLessThan(trails[k - 2]);
        if (j) expect(trails[k + 3]).toBeLessThanOrEqual(trails[k - 1]);
        height = next;
      }
      expect(above).toBeLessThan(length / 2);
      expect(trails[trails.length - 1]).toBe(0);
    }
  });

  it("overlaps even the thinnest sparks near, midway and far away", () => {
    const draw = makePathLights();
    for (const scale of [.5, 1, 1.6]) for (const lead of [.12, .198, .5, .82, .97]) {
      const { trails, orbs } = draw(path, 3, lead, scale, p => project(p, scale));
      let worst = 0, x = orbs[12], y = orbs[13];
      for (let j = 0; j < TRAIL; j++) {
        const k = (3 * TRAIL + j) * 4;
        const gap = Math.hypot(trails[k] - x, trails[k + 1] - y);
        worst = Math.max(worst, gap / trails[k + 2]);
        x = trails[k];
        y = trails[k + 1];
      }
      expect(worst).toBeLessThan(1 / 3);
    }
  });
});
