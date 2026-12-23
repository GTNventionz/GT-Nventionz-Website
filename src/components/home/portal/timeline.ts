// The whole journey as one function of the scroll, in screens. Nothing here
// depends on time or direction, so scrolling back plays every moment backwards.

export const GLASS = [0, 2] as const; // the bulb grows and passes you
// The bulb's own painting hands over to the world inside it within this much.
export const HANDOVER = [.03, .17] as const;
export const COLUMN = [4.3, 5.5] as const; // a near column carries you to the founders' terrace
export const SCREEN = [6.5, 7.9] as const; // the sketch on the board becomes the app in their hands
export const SUNRISE = [8.9, 10.4] as const; // you walk past them into the sun
export const END = 11;

// Where each beat of words rests, and when it arrives and leaves: [in, there, going, gone].
export const BEATS = [
  { id: "bring-to-life", at: 0, words: [-1, -1, .04, .42] },
  { id: "build-more", at: 2.5, words: [1.75, 2.1, 2.85, 3.1] },
  { id: "choose-your-path", at: 3.8, words: [3.05, 3.35, 4.2, 4.45] },
  { id: "your-path", at: 5.95, words: [5.15, 5.5, 6.4, 6.65] },
  { id: "your-business", at: 8.4, words: [7.55, 7.9, 9, 9.3] },
  { id: "apply-now", at: 11, words: [10.05, 10.45, 99, 100] },
] as const;
// On a phone the bulb comes down through the first words, so they leave sooner.
export const FIRST_ON_PHONE = [-1, -1, .02, .26] as const;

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

// Each place is on the screen between these two points.
export const PLACES = [[-1, COLUMN[1]], [COLUMN[0], SCREEN[1]], [SCREEN[0], SUNRISE[1]], [SUNRISE[0], 99]] as const;
export const placeAt = (p: number) => PLACES.findIndex(([, gone]) => p < gone);

// How far the story can go from p towards `asked` while some places are still
// on their way. It waits at the door of a missing one. When only the way there
// is missing, `dip` says to go straight across.
export function reach(p: number, asked: number, ready: (place: number) => boolean) {
  const missing = PLACES.filter((_, i) => !ready(i));
  if (!missing.some(([from, to]) => asked > from && asked < to)) {
    const low = Math.min(p, asked), high = Math.max(p, asked);
    return { to: asked, dip: missing.some(([from, to]) => from >= low && to <= high) };
  }
  const to = asked > p
    ? Math.max(p, Math.min(asked, ...missing.filter(([, to]) => to > p).map(([from]) => from)))
    : Math.min(p, Math.max(asked, ...missing.filter(([from]) => from < p).map(([, to]) => to)));
  return { to, dip: false };
}

// The stop that Space or Page Down goes to next, or the one before; -1 for none.
export const stopAfter = (p: number) => BEATS.findIndex(beat => beat.at > p + .15);
export const stopBefore = (p: number) => BEATS.findLastIndex(beat => beat.at < p - .15);
// The two paths, one and two stops on from the choice, are a walk. Anything
// further is a short dip to dark, so nobody watches the whole journey flash by.
export const isWalk = (p: number, stop: number) => Math.abs(stop - nearestStop(p)) <= 2;
