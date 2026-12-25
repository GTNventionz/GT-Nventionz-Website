// What everybody says, and the shape of the mouth while they say it.
//
// Nobody hears these lines, but a real sentence brings what a rhythm cannot:
// lips that meet on m, b and p, round ones on w and oo, long and short words,
// and a breath at a comma. Spelled by sound, one letter to a sound. A capital
// is a stressed vowel. It falls on a beat of the gestures, in the same order.
import type { Span } from "./cast-data";
import { clamp, smooth } from "./timeline";

export const LINES: Record<string, string[]> = {
  "table-lead": [
    "sou wOt if da veri ferst qIng dei si, iz a wei tu bUk",
    "and den it wErks for dem",
    "wi kIp it smol for da fErst manq, and wi let dem tEl as wot wi xud bild nEkst",
  ],
  "table-maker": ["da bUking part iz Izi, aiv dan it bifor", "if wi muv it ap hIr, pipal wil faind it"],
  "table-writer": ["and den da nEim xud bi xort tu sei", "ail rAit dat daun bifor wi faget"],
  "founders-guide": [
    "wen wi bigAn, it woz jast da tU av as, and a veri ould kAr in da yard",
    "bat dei ol kEpt kaming bak tu as",
    "sou wi put evri Order in da wan plEis, and nau bouq av as kan sI da houl dei",
  ],
  "founders-elder": ["ai rimEmber", "wi wer lAki"],
  "founders-listener": ["and sou hau lOng did it teik bifOr it woz peing", "did yu ever wont tu kwIt, or did dat never kam ap"],
  "business-host": [
    "dis iz da peij dei sI, wen dei skan da koud bai da tIl, sou noubadi wEits",
    "and wen yu ran aut av brEd, jast pres dis, its gOn of da peij in a sEkand or tu",
  ],
  "business-owner": ["and dAts ol ai hav tu du", "mai rEgulaz wil lav it"],
  "business-elder": ["ai never qot aid lAik moubail founz", "kan yu xOu mai doter hau tu dU dis"],
};

// How far the lips part, how round they are (below zero is spread), how long
// the sound lasts and how firmly it insists on its shape.
type Sound = readonly [open: number, round: number, length: number, hold: number];
const SOUNDS: Record<string, Sound> = {
  m: [-.3, 0, .08, 4], b: [-.3, 0, .07, 4], p: [-.3, 0, .075, 4],
  f: [.08, 0, .08, 2.4], v: [.08, 0, .065, 2.4],
  t: [.05, -.1, .055, 1.4], d: [.07, -.1, .05, 1.4], n: [.08, -.1, .055, 1.4], s: [.06, -.25, .085, 2], z: [.06, -.25, .07, 2],
  l: [.22, 0, .055, .9], q: [.14, 0, .07, 1.2], r: [.16, .3, .06, 1], x: [.16, .55, .09, 1.8], j: [.16, .5, .08, 1.6],
  k: [.17, 0, .065, .8], g: [.17, 0, .055, .8], h: [.34, 0, .045, .3], y: [.2, -.4, .05, .8], w: [.08, 1, .075, 2.4],
  a: [.68, 0, .085, 1], e: [.54, -.25, .08, 1], i: [.36, -.6, .075, 1.2], o: [.6, .55, .09, 1.2], u: [.2, .95, .08, 1.5],
  ",": [-.12, 0, .16, 1.4],
};
// Neighbours blur each other, so aim past the shapes to arrive at them.
const CLEAR = 1.5, MIDDLE = .24;
const STRESS = { open: 1.18, length: 1.9, hold: 1.5 };

export type Phoneme = { at: number; length: number; open: number; round: number; hold: number };

// Lay the sounds between the beats. Speech speeds up and slows down with the
// words that have to fit, as it does in life.
export function speak(line: string, [start, end]: Span, beats: number[]): Phoneme[] {
  const sounds = [...line].filter(c => c !== " ").map(c => {
    const sound = SOUNDS[c.toLowerCase()], stressed = c !== c.toLowerCase();
    return { stressed, open: sound[0] * (stressed ? STRESS.open : 1), round: sound[1],
      length: sound[2] * (stressed ? STRESS.length : 1), hold: sound[3] * (stressed ? STRESS.hold : 1) };
  });
  const out: Phoneme[] = [];
  let from = start, run: typeof sounds = [], half = 0, beat = 0;
  const place = (to: number, tail: number) => {
    const scale = (to - from) / (half + run.reduce((sum, s) => sum + s.length, 0) + tail);
    let t = from + half * scale;
    for (const { open, round, length, hold } of run) {
      out.push({ at: t + length * scale / 2, length: length * scale, open, round, hold });
      t += length * scale;
    }
    run = [];
  };
  for (const sound of sounds) {
    if (!sound.stressed) { run.push(sound); continue; }
    const { open, round, length, hold } = sound, at = beats[beat++];
    place(at, length / 2);
    out.push({ at, length, open, round, hold });
    from = at;
    half = length / 2;
  }
  place(end, 0);
  return out;
}

// Neighbouring sounds share the lips: each one pulls on them before it is heard
// and after it has gone. Lips that have to meet pull the hardest, and rounding
// spreads further than opening.
export function lipsAt(sounds: Phoneme[], t: number) {
  let open = 0, round = 0, opening = 0, rounding = 0;
  for (const s of sounds) {
    const reach = .034 + .54 * s.length, d = (t - s.at) / reach;
    if (d < -7 || d > 7) continue;
    const pull = s.hold * Math.exp(-d * d), wide = s.hold * Math.exp(-d * d * .38);
    open += s.open * pull;
    opening += pull;
    round += s.round * wide;
    rounding += wide;
  }
  return opening < 1e-4 ? { open: 0, round: 0 } : { open: MIDDLE + CLEAR * (open / opening - MIDDLE), round: round / rounding };
}

// Before the first word the smile eases and the lips part for breath. After the
// last one they meet, wait a moment, and only then does the smile come back.
export const BREATH = .34, REST = .14, SMILE = .75;
export function phraseAt(sounds: Phoneme[], [start, end]: Span, t: number) {
  const ready = smooth((t - start + BREATH) / BREATH), leaving = smooth((end + REST + SMILE - t) / SMILE);
  const voice = smooth((t - start + .1) / .16) * smooth((end + .12 - t) / .2);
  const breath = .16 * smooth((t - start + BREATH) / (.7 * BREATH)) * (1 - smooth((t - start + .1) / .1));
  // Lips are soft: they do not stop dead when they meet, or spring apart.
  let part = 0;
  for (let i = -2; i <= 2; i++) part += Math.max(0, lipsAt(sounds, t + i * .012).open) / 5;
  return {
    talking: Math.min(ready, leaving),
    open: clamp(Math.max(breath, part * voice)),
    round: lipsAt(sounds, t).round * voice,
  };
}
