// A line cues both the speaker and the people listening. All motion is a
// function of scene time, even when the visitor scrolls backwards.
import {
  BUSINESS, BUSINESS_PARTS, CREATOR_BREATHS, CREATORS_PARTS, FOUNDERS, FOUNDERS_PARTS,
  TABLE, TABLE_PARTS, type PartData, type Role, type Span,
} from "./cast-data";
import { HEADS, type Head } from "./heads-data";
import type { Point, Pose } from "./skin";
import { smooth } from "./timeline";

export const LOOP = 24;
const TAU = Math.PI * 2;
const limits: Record<string, number> = { body: 1.6, head: 4.5, hair: 2.5, earring: 2.5, phone: 3, tablet: 3 };
const wrap = (t: number) => ((t % LOOP) + LOOP) % LOOP;
type Voice = { talks?: Span[]; laughs?: Span; blinks: number[]; chuckle?: number; volume?: number };
type Look = { x: number; y: number };
// What a face is doing: lips together (closed) or parted to speak (open), how far
// the jaw has dropped, and how far the lids are down. With neither closed nor open
// you see the painting's own smile. All 0 to 1.
export type Mouth = { closed: number; open: number; jaw: number; lid: number };

// A shared tangent through each passing key. The harmonic mean keeps the
// curve between the two paintings, even on very unevenly spaced keys.
function slope(left: number, right: number) {
  return left * right <= 0 ? 0 : 2 * left * right / (left + right);
}

export function track(keys: Point[], t: number) {
  const count = keys.length - (keys.at(-1)![0] === keys[0][0] + LOOP ? 1 : 0);
  if (count === 1) return keys[0][1];
  const at = wrap(t - keys[0][0]) + keys[0][0];
  let i = 0;
  while (i + 1 < count && keys[i + 1][0] <= at) i++;
  const [a, from] = keys[i], [b, to] = keys[(i + 1) % count];
  const [prev, before] = keys[(i + count - 1) % count], [next, after] = keys[(i + 2) % count];
  const length = wrap(b - a), u = (at - a) / length, speed = (to - from) / length;
  const start = slope((from - before) / wrap(a - prev), speed);
  const end = slope(speed, (after - to) / wrap(next - b));
  return from + (to - from) * smooth(u) + length * u * (1 - u) * ((1 - u) * start - u * end);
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
  const syllable = .5 + .5 * Math.sin(TAU * 32 / 12 * t + 1.1 * Math.sin(TAU * 7 / 12 * t + seed) + seed * 2.1);
  const stress = .62 + .38 * Math.sin(TAU * 10 / 12 * t + seed * 1.7);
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
  const laughing = around(t, t => smooth((t - from) / .35) * smooth((to - t) / .45)
    * (.66 + .12 * Math.sin(TAU * Math.abs(voice.chuckle ?? 25 / 12) * (t - from) + seed)));
  const smiling = around(t, t => smooth((t - from + .5) / .5) * smooth((to + 1.1 - t) / .8));
  const jaw = Math.max(speaking * jawAt(t, seed) * (voice.volume ?? 1), laughing);
  return { open, jaw, closed: (1 - open) * (1 - smiling) };
}

// A shorter intake and a long release. Work backwards from the next crest
// so the last breath of the loop can prepare the very first word.
function breath(t: number, tops: number[]) {
  const i = tops.findIndex(top => top > t);
  const a = i === 0 ? tops.at(-1)! - LOOP : i < 0 ? tops.at(-1)! : tops[i - 1];
  const b = i < 0 ? tops[0] + LOOP : tops[i];
  const phase = (t - a) / (b - a);
  return phase < .64 ? 1 - smooth(phase / .64) : smooth((phase - .64) / .36);
}

// Find the accents once, on the same jaw curve that paints the syllables.
function accents([a, b]: Span, seed: number) {
  const beats: number[] = [];
  let best = a + .22;
  for (let frame = Math.ceil(best * 120); frame < (b - .16) * 120; frame++) {
    const t = frame / 120, jaw = jawAt(t, seed);
    if (jaw > jawAt(best, seed)) best = t;
    if (jaw > .69 && jaw >= jawAt(t - 1 / 120, seed) && jaw > jawAt(t + 1 / 120, seed)
      && t - (beats.at(-1) ?? -1) > .52) beats.push(t);
  }
  return beats.length ? beats : [best];
}

type Line = { who: string; start: number; end: number; beats: number[]; reach: number };
function linesFor(roles: Record<string, Role>) {
  return Object.entries(roles).flatMap(([who, role], i) => role.talks.map(([start, end], j) => ({
    who, start, end, beats: accents([start, end], i + 1), reach: [1, .77, .92][j],
  }))).sort((a, b) => a.start - b.start).map((line, order) => ({ ...line, order }));
}

// Take turns blinking on a change of gaze. Leave the start of the laugh clear.
function blinksFor(lines: Line[], roles: Record<string, Role>) {
  const people = Object.keys(roles);
  const blinks: Record<string, number[]> = Object.fromEntries(people.map(who => [who, []]));
  const laugh = Math.min(...Object.values(roles).map(role => role.laughs[0]));
  const add = (who: string, t: number) => {
    if (t < laugh - .4 || t > laugh + .9) blinks[who].push(t);
  };
  lines.forEach(({ who, start, end }, i) => {
    const listeners = people.filter(person => person !== who);
    const last = (person: string) => blinks[person].at(-1) ?? -LOOP;
    listeners.sort((a, b) => last(a) - last(b));
    add(listeners[0], start + .21);
    if (i === 0) add(listeners[1], start + .43);
    add(who, end + .02);
    if (i === 1) add(who, end + .41);
  });
  return blinks;
}

const pulse = (t: number, at: number, rise: number, fall: number) =>
  smooth(1 + (t - at) / rise) * smooth(1 - (t - at) / fall);

// Draw back, land on a stressed word, keep the thought, then let it go.
function gesture(t: number, { beats: [at], end, reach }: Line, release: number) {
  const stroke = smooth(1 + (t - at) / .44) * smooth(1 - (t - end + .24) / release);
  return reach * (stroke - .24 * pulse(t, at - .44, .32, .35) + .18 * pulse(t, at, .24, .45));
}

function emphasis(t: number, { beats }: Line) {
  let turn = 0;
  for (const at of beats) turn += pulse(t, at, .19, .32);
  return turn;
}

// Warm up for one circuit, then keep the second. The table can be read in
// either direction without carrying any spring state from the previous frame.
function spring(target: (t: number) => number, frequency: number) {
  const rate = 120, count = LOOP * rate, samples: number[] = [];
  let angle = target(0), speed = 0;
  for (let i = 0; i < count * 2; i++) {
    const t = (i % count) / rate;
    speed += (frequency ** 2 * (target(t) - angle) - frequency * 1.03 * speed) / rate;
    angle += speed / rate;
    if (i >= count) samples.push(angle);
  }
  return (t: number) => {
    const frame = wrap(t) * rate, i = Math.floor(frame), u = frame - i;
    const a = samples[i], b = samples[(i + 1) % count];
    const start = (b - samples[(i + count - 1) % count]) / 2;
    const end = (samples[(i + 2) % count] - a) / 2;
    return a + (b - a) * smooth(u) + u * (1 - u) * ((1 - u) * start - u * end);
  };
}

function stage(picture: Point, data: PartData[], heads: Record<string, Head>, roles: Record<string, Role>) {
  const lines = linesFor(roles), blinks = blinksFor(lines, roles);
  const voices = Object.entries(roles).map(([who, role]) => ({ who, ...role, blinks: blinks[who] }));
  const find = (who: string, part: string) => data.find(d => d.who === who && d.part === part)!;
  const keyed = (d: PartData, t: number) => d.track ? track(d.track, t) : 0;
  const writing: Span[] = [[1.7, 3.75], [5.15, 6.42], [13.64, 15], [19.25, 21.8]];
  const notes = (t: number) => Math.max(...writing.map(span => during(t, span, .39)));

  function rehearse(body: PartData, index: number) {
    const { who } = body, head = find(who, "head"), role = roles[who];
    const own = lines.filter(line => line.who === who);
    const listening = lines.filter(line => line.who !== who).map(({ who: speaker, start, end, order }) => {
      const side = Math.sign(find(speaker, "head").pivot[0] - head.pivot[0]);
      const response = (index + order) % 3;
      const delay = .1 + response * .065;
      const nod = start + (end - start) * (.57 + .13 * response);
      return { side, start, end, delay, nod };
    });
    const [from, to] = role?.laughs ?? [0, 0];
    const laugh = (t: number) => smooth((t - from) / .5) * smooth(1 - (t - to + .16) / .97);
    const shake = (t: number) => during(t, [from, to], .36) * Math.sin((t - from) * Math.abs(role.chuckle) * TAU);
    const chin = who === "maker" || who === "elder";
    const turnHead = (t: number) => {
      let turn = keyed(head, t);
      if (!role) return turn - .32 * keyed(body, t - .13);
      for (const line of own) {
        // The writer looks up from the page before nodding on the word.
        if (who === "writer") turn += 2.6 * smooth((t - line.start + .42) / .58) * smooth((line.end + .32 - t) / .7);
        const lean = who === "writer" ? .51 : chin ? .93 : 1.29;
        turn += role.faces * (lean * gesture(t, line, .66) + .76 * emphasis(t, line));
      }
      for (const { side, start, end, delay, nod } of listening) {
        const look = smooth((t - start - delay) / .33) * smooth((end + .14 - t) / .59);
        turn += side * 1.53 * look + role.faces * .72 * pulse(t, nod, .26, .38);
        if (end - start > 3) turn += role.faces * .56 * pulse(t, nod - .85, .23, .42);
      }
      if (who === "writer") turn -= .88 * notes(t);
      return turn - role.faces * (Math.sign(role.chuckle) * 2.45 * laugh(t - .09) + .52 * shake(t - .09));
    };
    const hair = data.some(d => d.who === who && d.part === "hair") ? spring(turnHead, who === "dreamer" ? 9 : 12) : null;
    const earring = who === "owner" ? spring(turnHead, 16) : null;
    const rise = 3.7 / (body.pivot[1] - head.pivot[1]);
    function pose(d: PartData, t: number, look: Look): Pose {
      switch (d.part) {
        case "body": {
          let turn = keyed(body, t);
          if (!role) return { turn, x: turn * 9, stretch: rise * breath(t, CREATOR_BREATHS[who]) };
          for (const line of own) turn += role.faces * .82 * gesture(t + .1, line, .8);
          for (const { side, start, end, delay } of listening) {
            turn += side * .56 * smooth((t - start - delay - .11) / .39) * smooth((end + .29 - t) / .64);
          }
          turn -= role.faces * (Math.sign(role.chuckle) * 1.03 * laugh(t) + .1 * shake(t));
          const inhale = breath(t, role.breath);
          return { turn: turn - role.faces * .1 * inhale, stretch: rise * (inhale + .25 * shake(t)) };
        }
        case "head": return {
          turn: turnHead(t) + look.y * .78 * (role?.faces ?? 1),
          x: chin ? 0 : look.x * 2.6, y: chin ? 0 : look.y * 1.6,
        };
        case "hair": {
          // Leave room for the spring to pass the head even on a big laugh.
          const turn = hair!(t), excess = Math.abs(turn) - 1.85;
          return { turn: excess <= 0 ? turn : Math.sign(turn) * (1.85 + .65 * Math.tanh(excess / .65)) };
        }
        case "earring": return { turn: 1.5 * (earring!(t) - turnHead(t)) };
        case "arm": case "hand": case "palm": case "finger": {
          if (!role) {
            const arm = find(who, "arm");
            const at = d === arm ? t : t - .13;
            return { turn: (d === arm ? 1 : 1.21) * (keyed(arm, at) - .42 * keyed(body, at - .1)) };
          }
          const arm = d.part === "arm", finger = d.part === "finger";
          const at = t - (arm ? .08 : .16);
          const reach = arm ? (who === "guide" ? 2.08 : 2.94) : 3.35;
          let turn = 0;
          for (const line of own) {
            // On the return to the board the guide lets her wrist drop.
            const point = who === "guide" && !arm && line.start > 12 ? -.64 : 1;
            if (!finger) turn -= point * reach * gesture(at, line, arm ? .84 : 1);
            turn -= (finger ? 1.74 : .65) * emphasis(t - (arm ? .03 : .07), line);
          }
          // The host's fingertips stay under the phone while the palm lifts.
          return { turn: d.part === "palm" ? -turn : turn };
        }
        case "pen": {
          return { turn: notes(t) * (.8 * Math.sin(t * 1.1 * TAU) + .24 * Math.sin(t * 2.4 * TAU)) };
        }
        case "typing": return { turn: .63 * (during(t, [5.1, 6.89]) + during(t, [14, 15.58])) * Math.sin(t * 2.9 * TAU) };
        case "rest": return { turn: -1.65 * keyed(body, t - .24) };
        default: return { turn: keyed(d, t) };
      }
    }
    return [who, pose] as const;
  }

  const actors = Object.fromEntries(data.filter(d => d.part === "body").map(rehearse));
  // The smaller balcony paintings need a little more movement.
  function act(time: number, look: Look, strength = 1): { poses: Pose[]; looks: Record<string, Mouth> } {
    const t = wrap(time);
    const poses = data.map((d): Pose => {
      if (d.part === "leaves") return { turn: 1.2 * Math.sin(t * TAU / 6 + 5) + .3 * Math.sin(t * TAU / 2.4 + 5) };
      return actors[d.who](d, t, look);
    });
    const looks: Record<string, Mouth> = {};
    voices.forEach((voice, i) => {
      looks[voice.who] = { ...mouthAt(t, voice, i + 1), lid: lidAt(t, voice.blinks) };
    });
    if (strength !== 1) poses.forEach((pose, i) => {
      const limit = limits[data[i].part] ?? 6;
      pose.turn = limit * Math.tanh((pose.turn ?? 0) * strength / limit);
      pose.x = (pose.x ?? 0) * strength;
      pose.y = (pose.y ?? 0) * strength;
      if (pose.stretch) pose.stretch *= Math.sqrt(strength);
    });
    return { poses, looks };
  }
  return { picture, parts: data, heads, act };
}

export const CASTS = {
  table: stage([1536, 1024], TABLE_PARTS, HEADS.table, TABLE),
  founders: stage([1536, 1024], FOUNDERS_PARTS, HEADS.founders, FOUNDERS),
  business: stage([1536, 1024], BUSINESS_PARTS, HEADS.business, BUSINESS),
  creators: stage([1024, 1536], CREATORS_PARTS, {}, {}),
};
export type CastName = keyof typeof CASTS;
