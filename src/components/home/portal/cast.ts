// How the painted people act. Each scene is a 12 second conversation: someone
// explains, someone answers, everybody laughs, and it settles where it began,
// so the loop never shows. Turns come from the tracks in cast-data; the rest
// (speech, blinks, hair that follows the head) is worked out here.
import {
  BUSINESS_PARTS, CREATORS_PARTS, FOUNDERS_PARTS, TABLE_PARTS, type PartData,
} from "./cast-data";
import { HEADS, type Head } from "./heads-data";
import type { Point, Pose } from "./skin";
import { clamp, smooth } from "./timeline";

export const LOOP = 12;
const TAU = Math.PI * 2;
type Span = [from: number, to: number];
type Voice = { talks?: Span[]; laughs?: Span; blinks: number[]; faces?: 1 | -1 }; // faces: 1 looks right, -1 left
type Look = { x: number; y: number };
// What a face is doing: lips together (closed) or parted to speak (open), how far
// the jaw has dropped, and how far the lids are down. With neither closed nor open
// you see the painting's own smile. All 0 to 1.
export type Mouth = { closed: number; open: number; jaw: number; lid: number };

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

// The same moment in the loop before and after, for whatever runs over its end.
const around = (t: number, at: (t: number) => number) => Math.max(at(t), at(t - LOOP), at(t + LOOP));

// A lid drops quickly, rests for a moment and lifts a little more slowly.
export function lidAt(t: number, blinks: number[]) {
  return around(t, t => Math.max(0, ...blinks.map(at => smooth((t - at) / .09) * (1 - smooth((t - at - .13) / .19)))));
}

// A jaw at work: about three syllables a second, some stressed and some
// swallowed, always gliding from one to the next. Every rhythm fits the loop a
// whole number of times, so nobody stumbles where it starts again.
export function jawAt(t: number, seed: number) {
  const syllable = .5 + .5 * Math.sin(TAU * 32 / LOOP * t + 1.1 * Math.sin(TAU * 7 / LOOP * t + seed) + seed * 2.1);
  const stress = .62 + .38 * Math.sin(TAU * 10 / LOOP * t + seed * 1.7);
  return .1 + .82 * syllable ** 1.3 * stress;
}

// Phrases with only a breath between them, as one.
const joined = (spans: Span[]) => [...spans].sort((a, b) => a[0] - b[0]).reduce<Span[]>((all, [a, b]) => {
  const last = all.at(-1);
  if (last && a - last[1] < .6) last[1] = Math.max(last[1], b);
  else all.push([a, b]);
  return all;
}, []);

// Lips part to speak and meet again after the last word. The painting changes
// only while the jaw is shut, when the two mouths look alike, so no second chin
// shows. In between they rest together, and after a laugh the smile lingers.
export function mouthAt(t: number, voice: Voice, seed: number): Omit<Mouth, "lid"> {
  const talks = voice.talks ?? [], spans = joined(voice.laughs ? [...talks, voice.laughs] : talks);
  const open = around(t, t => Math.max(0, ...spans.map(([a, b]) => smooth((t - a + .16) / .16) * smooth((b + .16 - t) / .16))));
  const speaking = around(t, t => Math.max(0, ...talks.map(([a, b]) => smooth((t - a) / .18) * smooth((b - t) / .18))));
  const [from, to] = voice.laughs ?? [99, 99];
  const laughing = around(t, t => smooth((t - from) / .35) * smooth((to - t) / .45));
  const smiling = around(t, t => smooth((t - from + .5) / .5) * smooth((to + 1.1 - t) / .8));
  const jaw = Math.max(speaking * jawAt(t, seed), laughing * (.66 + .12 * Math.sin(TAU * 25 / LOOP * t + seed)));
  return { open, jaw, closed: (1 - open) * (1 - smiling) };
}

function stage(picture: [number, number], data: PartData[], heads: Record<string, Head>, offset: number, voices: Record<string, Voice>) {
  const find = (who: string, part: string) => data.find(d => d.who === who && d.part === part);
  const turnOf = (d: PartData, t: number) => (d.track ? track(d.track, t) : 0) + (d.waves ?? []).reduce((sum, [amp, period]) => sum + amp * Math.sin(t / period * TAU + d.who.length), 0);

  // strength: people far away move more, or it would not show at their size.
  function act(time: number, look: Look, strength = 1): { poses: Pose[]; looks: Record<string, Mouth> } {
    const t = ((time + offset) % LOOP + LOOP) % LOOP;
    const poses = data.map((d): Pose => {
      const voice = voices[d.who], laugh = voice?.laughs ? during(t, voice.laughs) : 0, shake = laugh * (.5 - .5 * Math.cos(TAU * 28 / LOOP * t + d.who.length));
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
    Object.entries(voices).forEach(([who, voice], i) => { looks[who] = { ...mouthAt(t, voice, i + 1), lid: lidAt(t, voice.blinks) }; });
    if (strength !== 1) for (const pose of poses) {
      pose.turn = (pose.turn ?? 0) * strength;
      pose.x = (pose.x ?? 0) * strength;
      pose.y = (pose.y ?? 0) * strength;
    }
    return { poses, looks };
  }
  return { picture, parts: data, heads, act };
}

export const CASTS = {
  table: stage([1536, 1024], TABLE_PARTS, HEADS.table, 0, {
    lead: { faces: 1, talks: [[0, 1.9], [2.1, 3.6], [8.8, 9.8]], laughs: [9.9, 11], blinks: [1.3, 4.7, 8.2, 11.4] },
    maker: { faces: -1, talks: [[4.4, 6.6]], laughs: [9.9, 11], blinks: [2.6, 6.9, 7.2, 11.5] },
    writer: { faces: -1, talks: [[6.8, 8.6]], laughs: [9.9, 11], blinks: [.7, 5.6, 9.4] },
  }),
  founders: stage([1536, 1024], FOUNDERS_PARTS, HEADS.founders, 2, {
    guide: { faces: 1, talks: [[0, 2.6], [2.9, 4.5], [8.8, 10]], laughs: [10.2, 11.2], blinks: [1.2, 4.7, 7.9, 11.3] },
    elder: { faces: 1, talks: [[7.65, 8.55]], laughs: [10.3, 11.1], blinks: [2.3, 6, 9.7] },
    listener: { faces: -1, talks: [[4.8, 5.8], [6, 7.4]], laughs: [10, 11.3], blinks: [.8, 3.9, 7.5, 9.1] },
  }),
  business: stage([1536, 1024], BUSINESS_PARTS, HEADS.business, 5, {
    host: { faces: 1, talks: [[0, 1.6], [1.8, 3], [3.2, 4.4]], laughs: [9.4, 10.8], blinks: [1.5, 4.9, 8.4, 11.6] },
    owner: { faces: 1, talks: [[7.6, 9]], laughs: [9.4, 10.8], blinks: [.5, 3.4, 6.6, 9.2] },
    elder: { faces: -1, talks: [[4.8, 5.9], [6.1, 7.2]], laughs: [9.5, 10.8], blinks: [2.8, 7.5, 11] },
  }),
  creators: stage([1024, 1536], CREATORS_PARTS, {}, 0, {}),
};
export type CastName = keyof typeof CASTS;
