// Keeps the picture moving on a slower computer by drawing fewer pixels.
// Some screens only ever show 30 pictures a second, and fewer pixels cannot
// help there, so a cut that does not speed things up is taken back for good.

const FRAMES = 40; // judged this many at a time
const SLOW = .024; // seconds per frame
const LEAST = .5;

export function createPace() {
  let quality = 1, count = 0, total = 0, before = 0, sharp = 1, cuts = 0, settled = false;
  return {
    // dt: seconds since the last frame. Returns the sharpness to draw at, 0..1.
    next(dt: number) {
      if (settled || dt > .25) return quality; // a long gap is a hidden tab, not a slow one
      total += dt;
      if (++count < FRAMES) return quality;
      const each = total / FRAMES;
      count = total = 0;
      if (cuts && each < before * .85) cuts = 0; // it helped
      if (each <= SLOW) return quality;
      if (!cuts) { before = each; sharp = quality; }
      if (cuts === 2) { quality = sharp; settled = true; return quality; }
      if (quality * .8 < LEAST) { settled = true; return quality; }
      cuts++;
      quality *= .8;
      return quality;
    },
    reset() { quality = 1; count = total = cuts = 0; settled = false; },
  };
}
