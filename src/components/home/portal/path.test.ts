import { makePathLights, poolSprite, TRAIL, walkAlong } from "./lights";
import { SCENES, type PathPoint } from "./scenes";

// Every scene sampled at 40 even intervals from truth-units.json, before the run to the sun.
const measured: Record<string, PathPoint[]> = {
  plaza: [
    [-173.35, 79.29, .36, 19.44], [-178.73, 60.54, .39, 18.88], [-153.85, 49.23, .38, 18.56], [-129.85, 42.23, .36, 18.31],
    [-103.04, 36.1, .32, 18.12], [-78.54, 31.1, .28, 18], [-53.91, 26.79, .25, 17.88], [-26.79, 22.41, .23, 17.75],
    [-2.04, 18.73, .22, 17.62], [22.46, 13.73, .22, 17.5], [48.96, 6.41, .22, 17.25], [71.77, -3.65, .23, 16.94],
    [85.27, -25.27, .24, 16.31], [67.09, -41.4, .2, 15.81], [44.15, -51.27, .18, 15.5], [19.21, -62.96, .18, 15.19],
    [8.77, -83.02, .18, 14.56], [27.84, -98.46, .17, 14.12], [53.59, -107.46, .16, 13.87], [77.71, -114.02, .15, 13.62],
    [104.27, -120.96, .16, 13.44], [128.27, -127.96, .18, 13.25], [150.71, -138.65, .21, 12.94], [141.02, -157.77, .16, 12.31],
    [116.84, -164.15, .14, 12.12], [92.34, -169.02, .13, 12], [65.27, -173.96, .13, 11.88], [40.84, -179.15, .13, 11.69],
    [15.02, -188.15, .14, 11.44], [22.9, -205.02, .12, 10.94], [47.02, -211.65, .11, 10.75], [73.96, -217.27, .11, 10.56],
    [98.46, -222.02, .12, 10.44], [123.02, -226.71, .13, 10.25], [150.02, -231.9, .13, 10.12], [174.46, -237.21, .13, 9.94],
    [201.02, -244.27, .13, 9.75], [222.21, -255.9, .13, 9.38], [201.77, -266.71, .12, 9.06], [175.02, -273.09, .1, 3.12],
    [161.96, -288.84, .07, 3.12],
  ],
  terrace: [
    [75.46, 16.48, .44, 6.06], [93.77, 8.66, .41, 5.75], [112.46, 1.54, .39, 5.5], [129.02, -4.21, .39, 5.31],
    [147.96, -10.46, .38, 5.06], [167.02, -16.71, .38, 6.12], [186.08, -22.71, .37, 10], [204.83, -29.52, .36, 14.44],
    [221.08, -36.02, .35, 14.81], [238.71, -45.46, .34, 14.5], [243.96, -62.71, .32, 13.87], [227.84, -74.09, .31, 13.5],
    [209.15, -81.15, .31, 13.25], [192.33, -85.84, .3, 13.06], [172.84, -90.4, .29, 12.94], [153.27, -94.46, .27, 12.75],
    [133.59, -98.27, .27, 12.62], [113.96, -101.9, .25, 12.5], [96.77, -105.21, .24, 12.38], [77.09, -108.84, .24, 12.25],
    [57.46, -112.65, .24, 12.12], [37.96, -117.02, .23, 12], [19.02, -123.27, .23, 11.75], [13.52, -137.02, .2, 11.31],
    [31.46, -145.34, .18, 11], [50.9, -150.15, .17, 10.81], [70.46, -154.27, .16, 10.69], [90.08, -157.9, .16, 10.56],
    [107.34, -160.9, .16, 10.44], [127.02, -164.4, .16, 10.31], [146.77, -167.77, .16, 10.19], [166.4, -171.4, .16, 10.06],
    [185.96, -175.46, .16, 9.94], [202.96, -179.59, .17, 9.81], [222.09, -185.46, .17, 9.56], [235.84, -197.34, .16, 9.19],
    [218.46, -206.09, .14, 8.87], [199.15, -211.21, .13, 3.12], [182.21, -215.71, .12, 3.12], [163.02, -221.02, .1, 3.12],
    [175.9, -229.77, .09, 3.12],
  ],
  shops: [
    [-398.67, 11.1, .31, 16.25], [-383.04, 3.16, .3, 16], [-364.41, -4.02, .27, 15.75], [-347.85, -9.71, .26, 15.5],
    [-328.6, -15.15, .25, 15.31], [-311.6, -19.4, .25, 15.19], [-294.6, -23.46, .25, 15.06], [-275.16, -28.15, .26, 14.88],
    [-258.1, -32.15, .26, 14.75], [-238.67, -36.65, .26, 14.56], [-223.91, -45.59, .25, 14.25], [-227.92, -60.21, .23, 13.75],
    [-246.54, -67.34, .2, 13.5], [-263.6, -71.15, .2, 13.37], [-283.23, -74.9, .18, 13.25], [-300.48, -78.02, .17, 13.12],
    [-317.6, -81.4, .17, 13], [-337.1, -85.9, .16, 12.88], [-353.79, -91.09, .16, 12.69], [-369.73, -102.21, .15, 12.31],
    [-361.6, -116.02, .13, 11.81], [-345.6, -122.96, .13, 11.56], [-326.54, -128.96, .12, 11.37], [-309.54, -133.09, .12, 11.19],
    [-290.04, -137.71, .13, 11.06], [-272.98, -141.46, .13, 10.94], [-255.79, -144.96, .13, 10.81], [-236.23, -148.9, .13, 10.62],
    [-219.04, -152.15, .13, 10.56], [-199.41, -156.15, .13, 10.38], [-182.23, -159.52, .13, 10.25], [-165.1, -163.02, .13, 10.19],
    [-145.54, -167.09, .13, 10], [-128.54, -171.21, .14, 9.88], [-109.29, -176.71, .15, 9.69], [-93.23, -183.46, .15, 9.44],
    [-92.92, -196.9, .14, 9], [-111.6, -203.84, .13, 8.75], [-128.48, -208.46, .11, 3.12], [-147.73, -213.77, .1, 3.12],
    [-164.6, -218.4, .09, 3.12],
  ],
  summit: [
    [-222.6, 647.73, .95, 61.12], [-214.98, 616.35, .94, 58.75], [-178.6, 599.73, .91, 57.5], [-142.73, 582.04, .88, 56.19],
    [-109.1, 560.54, .83, 54.56], [-81.66, 528.54, .75, 52.19], [-83.73, 489.54, .65, 49.25], [-71.79, 452.79, .55, 46.5],
    [-41.35, 427.23, .49, 44.56], [-5.35, 409.98, .45, 43.25], [32.27, 396.41, .42, 42.25], [70.34, 384.1, .39, 41.31],
    [108.27, 371.35, .36, 40.37], [144.96, 355.6, .32, 39.19], [168.27, 325.91, .28, 36.94], [140.15, 296.04, .26, 34.75],
    [103.65, 279.79, .26, 33.5], [65.84, 266.73, .26, 32.5], [27.77, 254.35, .27, 31.62], [-9.6, 240.16, .27, 30.56],
    [-35.79, 213.35, .29, 28.5], [-5.6, 189.6, .25, 26.75], [32.65, 178.04, .24, 25.87], [71.65, 169.1, .24, 25.19],
    [110.77, 160.91, .22, 24.56], [152.34, 151.98, .2, 23.94], [191.02, 141.79, .22, 23.12], [227.71, 126.29, .24, 22],
    [219.21, 97.66, .2, 19.88], [180.71, 86.85, .17, 19.06], [141.46, 79.23, .15, 18.44], [102.27, 71.41, .13, 17.88],
    [65.65, 57.16, .12, 16.81], [91.96, 34.85, .1, 15.12], [130.84, 25.35, .09, 14.44], [172.52, 17.04, .1, 13.81],
    [211.52, 8.29, .11, 13.12], [246.02, -8.77, .1, 11.88], [211.08, -24.02, .07, 10.69], [171.71, -30.84, .04, 10.19],
    [168.21, -48.52, .03, 3.12],
  ],
};

const distance = (a: PathPoint, b: PathPoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

it("draws the pool three times as wide as it is tall", () => {
  let width = 1, height = 1;
  const paint = {
    translate() {}, fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }),
    scale(x: number, y: number) { width *= x; height *= y; },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(paint as unknown as CanvasRenderingContext2D);
  const pool = poolSprite();
  expect(pool.width * width / (pool.height * height)).toBeCloseTo(3);
});

for (const { name, path, sun, focus } of SCENES) describe(name + " path", () => {
  it("follows the painted centre and its depth from the near end to the sun", () => {
    const route = walkAlong(path), truth = measured[name];
    expect(distance(route.at(0), truth[0])).toBeLessThan(2);
    expect(route.at(1).slice(0, 2)).toEqual(sun);
    const samples = Array.from({ length: Math.ceil(route.length * 4) }, (_, i) => route.at(i / (route.length * 4)));
    for (const point of truth) {
      const closest = samples.reduce((a, b) => distance(a, point) < distance(b, point) ? a : b);
      expect(distance(closest, point)).toBeLessThan(2);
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

  it("runs each head and its whole tail back along the same curve before lifting", () => {
    const draw = makePathLights(), route = walkAlong(path);
    for (const lead of [.23, .46, .71, .94]) {
      const feet: PathPoint[] = [];
      draw(path, 3, lead, 1, point => feet.push([...point]));
      expect(feet).toHaveLength(4 * TRAIL);
      for (let c = 0; c < 4; c++) {
        const head = c === 3 ? lead : (3 * .085 + c / 3) % 1;
        let s = head * route.length;
        expect(distance(feet[c * TRAIL], route.at(head))).toBeLessThan(.001);
        for (let j = 1; j < TRAIL; j++) {
          const foot = feet[c * TRAIL + j];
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

  it("floats a round light just above its pool, even at phone scale", () => {
    const draw = makePathLights(), route = walkAlong(path);
    for (const scale of [.5, 1.6]) for (const lead of [.12, .5, .82, .97]) {
      const { orbs, pools, trails } = draw(path, 3, lead, scale, p => project(p, scale));
      expect(orbs).toHaveLength(4 * 4);
      expect(orbs.length + pools.length + trails.length).toBeLessThanOrEqual(4 * 60 * 4);
      for (let c = 0; c < 4; c++) {
        const foot = route.at(c === 3 ? lead : (3 * .085 + c / 3) % 1);
        project(foot, scale);
        const k = c * 4, body = orbs[k + 2], lift = foot[1] - orbs[k + 1];
        expect(orbs[k]).toBeCloseTo(foot[0], 3);
        const width = foot[3] * scale;
        expect(body).toBeGreaterThanOrEqual(Math.max(2, width * .33));
        expect(body).toBeLessThanOrEqual(Math.max(2, width * (foot[3] >= 40 ? .38 : .61)));
        expect(lift / body).toBeGreaterThanOrEqual(1);
        expect(lift / body).toBeLessThanOrEqual(1.5);
        expect(trails[k * TRAIL]).toBe(orbs[k]);
        expect(trails[k * TRAIL + 1]).toBe(orbs[k + 1]);
        expect(trails[k * TRAIL + 2] / body).toBeCloseTo(2.5);

        expect(pools[k]).toBe(orbs[k]);
        expect(pools[k + 1]).toBeCloseTo(foot[1], 3);
        expect(pools[k + 2]).toBeGreaterThan(body);
        expect(pools[k + 3]).toBeGreaterThan(0);
      }
    }
  });

  it("lights the ground more strongly nearby than on the bright far path", () => {
    const draw = makePathLights();
    const poolAt = (lead: number) => draw(path, 0, lead, 1, p => project(p, 1)).pools[15];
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
      const start = 3 * TRAIL, body = orbs[14];
      let height = feet[start][1] - orbs[13], length = 0, above = 0;
      expect(trails[start * 4 + 6] * .55 / body).toBeCloseTo(.6, 1);
      for (let j = 1; j < TRAIL; j++) {
        const k = (start + j) * 4, foot = feet[start + j], next = foot[1] - trails[k + 1];
        length += Math.hypot(trails[k] - trails[k - 4], trails[k + 1] - trails[k - 3]);
        if (next > .001) above = length;
        expect(trails[k]).toBeCloseTo(foot[0], 3);
        expect(next).toBeGreaterThanOrEqual(-.001);
        expect(next).toBeLessThanOrEqual(height + .001);
        expect(height - next).toBeLessThan(body * .15);
        if (j >= TRAIL / 2) expect(next).toBeCloseTo(0, 3);
        expect(trails[k + 2]).toBeLessThan(trails[k - 2]);
        expect(trails[k + 3]).toBeLessThanOrEqual(trails[k - 1]);
        height = next;
      }
      expect(above).toBeLessThan(length / 2);
      expect(trails[trails.length - 1]).toBe(0);
    }
  });

  it("overlaps even the thinnest sparks near, midway and far away", () => {
    const draw = makePathLights();
    for (const scale of [.5, 1, 1.6]) for (const lead of [.12, .198, .5, .82, .97]) {
      const { trails } = draw(path, 3, lead, scale, p => project(p, scale));
      let worst = 0;
      for (let j = 1; j < TRAIL; j++) {
        const k = (3 * TRAIL + j) * 4;
        const gap = Math.hypot(trails[k] - trails[k - 4], trails[k + 1] - trails[k - 3]);
        worst = Math.max(worst, gap / Math.min(trails[k - 2], trails[k + 2]));
      }
      expect(worst).toBeLessThan(1 / 3);
    }
  });
});
