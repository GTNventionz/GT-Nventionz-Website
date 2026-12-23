// How the painted people act. Each scene is a 12 second conversation: someone
// explains, someone answers, everybody laughs, and it settles where it began,
// so the loop never shows. Turns come from the tracks in cast-data; the rest
// (lips, blinks, hair that follows the head) is worked out here.
import {
  BALCONY, BUSINESS_FACES, BUSINESS_PARTS, CREATORS_PARTS, FOUNDERS_FACES, FOUNDERS_PARTS, TABLE_FACES, TABLE_PARTS,
  type FaceData, type PartData,
} from "./cast-data";
import type { Point, Pose } from "./skin";
import { clamp, smooth } from "./timeline";

export const LOOP = 12;
const TAU = Math.PI * 2;
type Span = [from: number, to: number];
type Voice = { talks?: Span[]; laughs?: Span; blinks: number[]; faces?: 1 | -1 }; // faces: 1 looks right, -1 left
type Look = { x: number; y: number };
export type Mouth = { talk: number; rest: number; blink: number };

export function track(keys: Point[], t: number) {
  const at = ((t % LOOP) + LOOP) % LOOP;
  for (let i = 1; i < keys.length; i++) {
    if (at <= keys[i][0]) {
      const [a, from] = keys[i - 1], [b, to] = keys[i];
      return from + (to - from) * smooth((at - a) / (b - a));
    }
  }
  return keys[keys.length - 1][1];
}
// 1 inside a span, easing at both ends.
const during = (t: number, [a, b]: Span, ease = .25) => smooth((t - a) / ease) * smooth((b - t) / ease);

export function blinkAt(t: number, blinks: number[]) {
  let shut = 0;
  for (const at of blinks) {
    const d = t - at;
    if (d > 0 && d < .24) shut = Math.max(shut, d < .07 ? smooth(d / .07) : d < .12 ? 1 : 1 - smooth((d - .12) / .12));
  }
  return shut;
}

// Lips change shape five and a half times a second while someone talks:
// open, a glimpse of teeth (the painting itself) or closed, never twice the same.
const SHAPES = ["talk", "smile", "talk", "rest", "talk", "smile", "rest"] as const;
export function lipsAt(t: number, voice: Voice, seed: number): { talk: number; rest: number } {
  const laughing = voice.laughs ? during(t, voice.laughs, .3) : 0;
  const talking = voice.talks?.some(([a, b]) => t >= a && t < b);
  if (laughing > 0) return { talk: laughing * smooth(.5 + .5 * Math.sin(t * 9 + seed)) * .999, rest: 0 };
  if (!talking) {
    // Listening: lips together, easing back from the last word.
    const since = Math.min(...(voice.talks ?? []).map(([a, b]) => Math.min(t >= b ? t - b : 9, t < a ? a - t : 9)), voice.laughs ? Math.min(t > voice.laughs[1] ? t - voice.laughs[1] : 9, t < voice.laughs[0] ? voice.laughs[0] - t : 9) : 9);
    return { talk: 0, rest: smooth(since / .16) };
  }
  const beat = t * 5.5, n = Math.floor(beat), pick = (k: number) => SHAPES[(k * 3 + seed * 5 + Math.floor(k / 7)) % SHAPES.length];
  const k = smooth((beat - n) / .36), was = pick(n - 1 + 700), is = pick(n + 700);
  const amount = (name: "talk" | "rest") => (was === name ? 1 - k : 0) + (is === name ? k : 0);
  return { talk: amount("talk"), rest: amount("rest") };
}

function stage(picture: [number, number], data: PartData[], faces: FaceData[], offset: number, voices: Record<string, Voice>) {
  const find = (who: string, part: string) => data.find(d => d.who === who && d.part === part);
  const turnOf = (d: PartData, t: number) => (d.track ? track(d.track, t) : 0) + (d.waves ?? []).reduce((sum, [amp, period]) => sum + amp * Math.sin(t / period * TAU + d.who.length), 0);

  function act(time: number, look: Look): { poses: Pose[]; looks: Record<string, Mouth> } {
    const t = ((time + offset) % LOOP + LOOP) % LOOP;
    const poses = data.map((d): Pose => {
      const voice = voices[d.who], laugh = voice?.laughs ? during(t, voice.laughs) : 0, shake = laugh * Math.abs(Math.sin(t * 9.4 + d.who.length));
      const turn = turnOf(d, t);
      switch (d.part) {
        case "body": return { turn, y: -shake * 1.6 + (d.track ? 0 : -1.3 - 1.3 * Math.sin(t / 4 * TAU)) };
        // They notice you: a small turn of the head towards the pointer.
        case "head": return { turn: turn + look.y * 1.1 * (voice?.faces ?? 1), x: look.x * 2.6, y: look.y * 1.6 - shake * 1.2 };
        case "hair": { const head = find(d.who, "head")!; return { turn: turn - .5 * turnOf(head, t - .25) }; }
        case "hand": {
          if (d.track) return { turn };
          const arm = find(d.who, "arm")!, poke = [1.8, 2.2].reduce((sum, at) => sum + (t > at && t < at + .3 ? Math.sin((t - at) / .3 * Math.PI) : 0), 0);
          return d.who === "pointer" ? { turn: turnOf(arm, t - .15) * 1.5 - 1.5 * poke } : { turn: clamp(turnOf(arm, t - .12) * 1.2, -4, .5) };
        }
        case "pen": {
          const busy = Math.max(during(t, [.4, 3], .3), during(t, [3.6, 6.2], .3), during(t, [11, 12], .3));
          return { x: 1.4 * busy * Math.sin(t * 1.6 * TAU), y: busy * Math.sin(t * .8 * TAU + 1), turn: .6 * busy * Math.sin(t * 1.1 * TAU) };
        }
        case "finger": return { turn: 3 * [1.5, 1.85, 3.1].reduce((sum, at) => sum + (t > at && t < at + .24 ? Math.sin((t - at) / .24 * Math.PI) : 0), 0) };
        case "typing": return { turn: 1.2 * Math.max(during(t, [5, 5.9], .1), during(t, [6.3, 7.2], .1), during(t, [7.6, 8.2], .1)) * Math.sin(t * 5 * TAU) * (.6 + .4 * Math.sin(t * 7)) };
        case "earring": { const head = find(d.who, "head")!; return { turn: clamp(-8 * (turnOf(head, t) - turnOf(head, t - .12)) + .5 * Math.sin(t * 1.5 * TAU), -3, 3) }; }
        default: return { turn };
      }
    });
    const looks: Record<string, Mouth> = {};
    Object.entries(voices).forEach(([who, voice], i) => { looks[who] = { ...lipsAt(t, voice, i + 1), blink: blinkAt(t, voice.blinks) }; });
    return { poses, looks };
  }
  return { picture, parts: data, faces, act };
}

export const CASTS = {
  table: stage([1536, 1024], TABLE_PARTS, TABLE_FACES, 0, {
    lead: { faces: 1, talks: [[0, 1.9], [2.1, 3.6], [8.8, 9.8]], laughs: [9.9, 11], blinks: [1.3, 4.7, 8.2, 11.4] },
    maker: { faces: -1, talks: [[4.4, 6.6]], laughs: [9.9, 11], blinks: [2.6, 6.9, 7.2, 11.5] },
    writer: { faces: -1, talks: [[6.8, 8.6]], laughs: [9.9, 11], blinks: [.7, 5.6, 9.4] },
  }),
  founders: stage([1536, 1024], FOUNDERS_PARTS, FOUNDERS_FACES, 2, {
    guide: { faces: 1, talks: [[0, 2.6], [2.9, 4.5], [8.8, 10]], laughs: [10.2, 11.2], blinks: [1.2, 4.7, 7.9, 11.3] },
    elder: { faces: 1, talks: [[7.8, 8.3]], laughs: [10.3, 11.1], blinks: [2.3, 6, 9.7] },
    listener: { faces: -1, talks: [[4.8, 5.8], [6, 7.4]], laughs: [10, 11.3], blinks: [.8, 3.9, 7.5, 9.1] },
  }),
  business: stage([1536, 1024], BUSINESS_PARTS, BUSINESS_FACES, 5, {
    host: { faces: 1, talks: [[0, 1.6], [1.8, 3], [3.2, 4.4]], laughs: [9.4, 10.8], blinks: [1.5, 4.9, 8.4, 11.6] },
    owner: { faces: 1, talks: [[7.6, 9]], laughs: [9.4, 10.8], blinks: [.5, 3.4, 6.6, 9.2] },
    elder: { faces: -1, talks: [[4.8, 5.9], [6.1, 7.2]], laughs: [9.5, 10.8], blinks: [2.8, 7.5, 11] },
  }),
  creators: stage([1024, 1536], CREATORS_PARTS, [], 0, {}),
};
export type CastName = keyof typeof CASTS;

// The far-off people on the plaza's balconies, as the scene shader wants them:
// an oval each, and the point it turns about with the turn in radians.
export const balconyOvals = Float32Array.from(BALCONY.flatMap(b => b.oval));
export function balconyAt(time: number, into: Float32Array) {
  BALCONY.forEach((b, i) => into.set([b.pivot[0], b.pivot[1], track(b.track, time + b.offset) * Math.PI / 180, 0], i * 4));
  return into;
}
