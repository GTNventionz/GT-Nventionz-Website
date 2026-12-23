import { BEATS, COLUMN, END, FIRST_ON_PHONE, GLASS, lift, nearestStop, presence, SCREEN, SUNRISE } from "./timeline";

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
});
