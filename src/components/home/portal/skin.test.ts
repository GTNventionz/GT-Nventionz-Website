import { bindSkin, distance, grid, weight, type Part } from "./skin";

const head: Part = { pivot: [50, 80], area: [[30, 20], [70, 20], [70, 80], [30, 80]], soft: 20 };
const jaw: Part = { pivot: [50, 50], area: [[40, 45], [60, 45], [60, 60], [40, 60]], soft: 5 };

describe("bending a painted figure", () => {
  it("measures inside and outside an outline", () => {
    expect(distance(50, 50, head.area)).toBeCloseTo(-20);
    expect(distance(80, 50, head.area)).toBeCloseTo(10);
  });

  it("moves a part fully, fades out around it and leaves the rest alone", () => {
    expect(weight(50, 50, head)).toBe(1);
    expect(weight(40, 50, head)).toBeCloseTo(.5);
    expect(weight(30, 50, head)).toBe(0);
    expect(weight(120, 50, head)).toBe(0);
    const points = Float32Array.from([50, 40, 150, 150]);
    const out = bindSkin(points, [head])(new Float32Array(4), [{ turn: 90 }]);
    expect(out[0]).toBeCloseTo(90);
    expect(out[1]).toBeCloseTo(80);
    expect([out[2], out[3]]).toEqual([150, 150]);
  });

  it("lifts the chest and its attachments without moving the waist or legs", () => {
    const body = { ...head, pivot: [50, 60] as [number, number], soft: 5 };
    const points = Float32Array.from([50, 40, 50, 60, 50, 70, 50, 54]);
    const bend = bindSkin(points, [body, jaw]);
    const out = bend(new Float32Array(points.length), [{ stretch: .1 }, { turn: 180 }]);
    expect([...out.slice(0, 6)]).toEqual([50, 38, 50, 60, 50, 70]);
    // The second pivot went up by one pixel with the chest.
    expect(out[7]).toBeCloseTo(44.6);
  });

  it("carries a later part along with the part it sits on", () => {
    const points = Float32Array.from([50, 54]);
    const bend = bindSkin(points, [head, jaw]);
    const ridden = [...bend(new Float32Array(2), [{ x: 10 }, {}])];
    expect(ridden).toEqual([60, 54]);
    // The jaw turns about its hinge where the head has taken it, not where it was painted.
    const [x, y] = bend(new Float32Array(2), [{ x: 10 }, { turn: 180 }]);
    expect(x).toBeCloseTo(60);
    expect(y).toBeCloseTo(46);
  });

  it("carries a rigid patch up with its joint and fades outside the outline", () => {
    const patch: Part = { ...jaw, soft: -10 };
    expect(weight(40, 50, patch)).toBe(1);
    expect(weight(35, 50, patch)).toBeCloseTo(.5);
    expect(weight(30, 50, patch)).toBe(0);
    const points = Float32Array.from([50, 50, 50, 60, 60, 50]);
    const bend = bindSkin(points, [head, patch]);
    const out = bend(points.slice(), [{ stretch: .1 }, { turn: 90 }]);
    expect([...out]).toEqual([50, 47, 40, 47, 50, 57]);
  });

  it("returns to the painting exactly when nothing is posed", () => {
    const { points, triangles } = grid(0, 0, 100, 100, 4, 4);
    expect(bindSkin(points, [head, jaw])(new Float32Array(points.length), [])).toEqual(points);
    expect(triangles).toHaveLength(4 * 4 * 6);
    expect(Math.max(...triangles)).toBe(24);
  });
});
