// Keeps the picture moving on a slower computer by drawing fewer pixels.
// Some screens only ever show 30 pictures a second, and fewer pixels cannot
// help there, so a cut that does not speed things up is taken back for good.
// A computer that was only busy for a while gets its sharpness back.

const FRAMES = 40; // judged this many at a time
const SLOW = .024; // seconds per frame
const EASY = .0175; // keeping up with room to spare
const PATIENCE = 6; // good spells in a row before trying sharper again
const LEAST = .7; // softer than this shows

export function createPace() {
  let quality = 1, count = 0, total = 0, before = 0, sharp = 1, cuts = 0, good = 0, patience = PATIENCE, settled = false;
  return {
    // dt: seconds since the last frame. Returns the sharpness to draw at, 0..1.
    next(dt: number) {
      if (settled || dt > .25) return quality; // a long gap is a hidden tab, not a slow one
      total += dt;
      if (++count < FRAMES) return quality;
      const each = total / FRAMES;
      count = total = 0;
      if (cuts && each < before * .85) cuts = 0; // it helped
      if (each <= SLOW) {
        cuts = 0; // fast enough: what comes next is judged afresh
        good = each <= EASY ? good + 1 : 0;
        if (quality < 1 && good >= patience) {
          quality = Math.min(1, quality / .85);
          good = 0;
          patience *= 2; // so a computer on the edge does not keep going back and forth
        }
        return quality;
      }
      good = 0;
      if (!cuts) { before = each; sharp = quality; }
      if (cuts === 2) { quality = sharp; settled = true; return quality; }
      if (quality <= LEAST) return quality;
      cuts++;
      quality = Math.max(LEAST, quality * .85);
      return quality;
    },
    reset() { quality = 1; count = total = cuts = good = 0; patience = PATIENCE; settled = false; },
  };
}
