import {
  BEATS, COLUMN, END, FIRST_ON_PHONE, GLASS, isWalk, lift, nearestStop, placeAt, presence, reach, SCREEN, stopAfter, stopBefore, SUNRISE,
} from "./timeline";

describe("the journey's timeline", () => {
  it("moves through the glass, the column, the sketch and the sun without overlapping", () => {
    const moves = [GLASS, COLUMN, SCREEN, SUNRISE];
    moves.forEach(([from, to], i) => {
      expect(to).toBeGreaterThan(from);
      if (i) expect(from).toBeGreaterThan(moves[i - 1][1]);
    });
    expect(END).toBeGreaterThan(SUNRISE[1]);
  });

  it("rests every beat where its words are fully there", () => {
    for (const { at, words } of BEATS) expect(presence(at, words).shown).toBe(1);
    expect(presence(BEATS[0].at, FIRST_ON_PHONE).shown).toBe(1);
    expect(BEATS.at(-1)!.at).toBe(END);
  });

  it("never shows two beats at reading strength at once", () => {
    for (let p = 0; p <= END; p += .01) {
      expect(BEATS.filter(beat => presence(p, beat.words).shown > .5).length).toBeLessThanOrEqual(1);
    }
  });

  it("holds each beat long enough to read", () => {
    for (const { words: [, there, going] } of BEATS.slice(1)) expect(going - there).toBeGreaterThanOrEqual(.75);
  });

  it("lifts the first line first, both arriving and leaving, and leaves nothing half-way", () => {
    expect(lift(0, 0)).toBe(0);
    expect(lift(0, 1)).toBe(0);
    expect(lift(1, 1)).toBe(1);
    expect(lift(-1, 0)).toBe(1);
    expect(lift(-.5, 0)).toBeGreaterThan(lift(-.5, 1));
  });

  it("knows the nearest stop", () => {
    expect(nearestStop(0)).toBe(0);
    expect(nearestStop(3.7)).toBe(2);
    expect(nearestStop(END)).toBe(5);
  });

  const only = (...places: number[]) => (place: number) => places.includes(place);
  it("goes wherever the scroll asks once every place is here", () => {
    for (const asked of [0, 4.9, 8.4, END]) expect(reach(2, asked, () => true)).toEqual({ to: asked, dip: false });
  });
  it("waits at the door of a place that has not arrived, both ways", () => {
    expect(reach(1, 8.4, only(0))).toEqual({ to: COLUMN[0], dip: false });
    expect(reach(1, 3, only(0))).toEqual({ to: 3, dip: false });
    expect(reach(END, 6, only(0, 3))).toEqual({ to: SUNRISE[1], dip: false });
  });
  it("crosses straight to a far place when only the way there is missing", () => {
    expect(reach(COLUMN[0], 8.4, only(0, 2))).toEqual({ to: 8.4, dip: true });
    expect(reach(END, 2.5, only(0, 3))).toEqual({ to: 2.5, dip: true });
  });
  it("stays where it is when the place it stands in has to load again", () => {
    expect(reach(5.95, 5.95, only(0))).toEqual({ to: 5.95, dip: false });
    expect(reach(5.95, 6.2, only(0)).to).toBe(5.95);
  });
  it("names the place to load first", () => {
    expect([0, 5.95, 8.4, END].map(placeAt)).toEqual([0, 1, 2, 3]);
  });

  it("walks to the next stop from anywhere before it, and dips only to a far one", () => {
    for (const p of [0, 1.4, 3.3, 5, 7.3, 9.8]) expect(isWalk(p, stopAfter(p)), `from ${p}`).toBe(true);
    for (const p of [1.4, 3.3, 5, 7.3, END]) expect(isWalk(p, stopBefore(p)), `back from ${p}`).toBe(true);
    // From the choice, both paths are walked to.
    expect([3, 4].map(i => isWalk(BEATS[2].at, i))).toEqual([true, true]);
    expect(isWalk(0, 4)).toBe(false);
    expect(stopAfter(END)).toBe(-1);
    expect(stopBefore(0)).toBe(-1);
  });
});
