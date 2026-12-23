// The whole journey as one function of the scroll, in screens. Nothing here
// depends on time or direction, so scrolling back plays every moment backwards.

export const GLASS = [.04, 2.15] as const; // the bulb grows and passes you
export const COLUMN = [4.75, 5.8] as const; // a near column carries you to the founders' terrace
export const SCREEN = [7, 8.35] as const; // the sketch on the board becomes the app in their hands
export const SUNRISE = [9.5, 10.6] as const; // you walk into the sun
export const END = 11.5;

// When each beat of words arrives and leaves: [in, there, going, gone].
export const BEATS = [
  { id: "bring-to-life", at: 0, words: [-1, -1, .06, .62] },
  { id: "build-more", at: 2.95, words: [2.25, 2.75, 3.3, 3.7] },
  { id: "choose-your-path", at: 4.2, words: [3.65, 4.05, 4.65, 5] },
  { id: "your-path", at: 6.45, words: [5.6, 6.1, 6.95, 7.3] },
  { id: "your-business", at: 8.95, words: [8.1, 8.55, 9.4, 9.75] },
  { id: "apply-now", at: 11.4, words: [10.4, 10.9, 99, 100] },
] as const;

export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (n: number, [a, b]: readonly [number, number]) => clamp((n - a) / (b - a));
export const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

// 0 when the words are away, 1 when they are fully there.
export function presence(p: number, [a, b, c, d]: readonly [number, number, number, number]) {
  const arrived = a < 0 ? 1 : ramp(p, [a, b]);
  return arrived < 1 ? { away: arrived - 1, shown: arrived } : { away: ramp(p, [c, d]), shown: 1 - ramp(p, [c, d]) };
}

// Lift one line or word (r: 0 first, 1 last) of a beat that is arriving
// (away < 0) or leaving (away > 0): top line first both ways.
export function lift(away: number, r: number) {
  const far = Math.abs(away);
  return smooth(away < 0 ? far * 1.7 - r * .7 : far * 1.7 - (1 - r) * .7);
}

export function nearestStop(p: number) {
  return BEATS.reduce((best, beat, i) => Math.abs(beat.at - p) < Math.abs(BEATS[best].at - p) ? i : best, 0);
}
