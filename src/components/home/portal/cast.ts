// A line cues both the speaker and the people listening. All motion is a
// function of scene time, even when the visitor scrolls backwards.
import {
  BLINKS, BUSINESS, BUSINESS_AIMS, BUSINESS_GAZES, BUSINESS_NODS, BUSINESS_PARTS, CREATOR_BREATHS, CREATORS_PARTS, FOUNDERS, FOUNDERS_PARTS,
  FOUNDERS_TURNS, HAND_BEATS, SHIFTS, TABLE, TABLE_PARTS, TABLE_TURNS, type Gaze, type PartData, type Role, type Span, type Turn,
} from "./cast-data";
import { demoAt, POINTS, pulse, type Demo } from "./demo";
import { HEADS, type Head } from "./heads-data";
import type { Point, Pose } from "./skin";
import { LINES, phraseAt, speak, type Phoneme } from "./speech";
import { smooth } from "./timeline";

export const LOOP = 24;
const TAU = Math.PI * 2;
const limits: Record<string, number> = { body: 1.6, head: 4.5, hair: 2.5, earring: 2.5, phone: 3, tablet: 3 };
const wrap = (t: number) => ((t % LOOP) + LOOP) % LOOP;
type Phrase = { span: Span; sounds: Phoneme[] };
type Voice = { phrases?: Phrase[]; laughs?: Span; blinks: number[]; chuckle?: number; clear?: number; narrow?: number };
// The smaller the painted mouth, the more clearly it has to speak.
const CLEAR: Record<string, number> = { "table-writer": 1.5, "table-lead": 1.15, "table-maker": 1.2, "founders-guide": 1.3, "founders-elder": 1.2 };
type Look = { x: number; y: number };
// The smile giving way to speech, jaw travel and eyelid closure, all 0 to 1.
// Round lips count up to 1, spread ones down to -1.
export type Mouth = { talking: number; jaw: number; round: number; lid: number; rest?: number; gaze?: Glance; turned?: number };
// The eyes on their way from one thing to the next: 0 still there, 1 arrived.
export type Glance = { from: string; to: string; turn: number };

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

// Eyes jump. They arrive within four frames and rest until the next thing.
const JUMP = .07;
export function gazeAt(gazes: Gaze[], t: number): Glance {
  const i = gazes.findLastIndex(([at]) => at <= t), [at, to] = gazes.at(i)!, [, from] = gazes.at((i < 0 ? gazes.length - 1 : i) - 1)!;
  return { from, to, turn: smooth((t - at + (i < 0 ? LOOP : 0)) / JUMP) };
}

// A head that turns all the way to somebody, 0 to 1. Its paintings bring their own eyes.
const FACING = .75;
export function turnedTo(gazes: Gaze[], target: string, t: number) {
  const { from, to } = gazeAt(gazes, t), at = gazes.findLast(([start]) => start <= t)?.[0] ?? gazes.at(-1)![0] - LOOP, moved = smooth((t - at) / FACING);
  return to === target ? moved : from === target ? 1 - moved : 0;
}

// The eyes lead. The chest and the head set out after them and take their time.
export const turnsWith = (gazes: Gaze[], aims: Record<string, Point>) => gazes.map(([at, target], i): Turn => {
  const [chest, head] = aims[target], far = Math.abs(head - aims[gazes.at(i - 1)![1]][1]);
  return [at + .04, .52 + .08 * far, chest, head, .38 + .07 * far];
});
const BUSINESS_TURNS = Object.fromEntries(Object.entries(BUSINESS_GAZES).map(([who, gazes]) => [who, turnsWith(gazes, BUSINESS_AIMS[who])]));

// The rhythm the gestures were set to. The mouths follow the words instead
// (speech.ts), with their stressed vowels on the accents of this curve.
export function jawAt(t: number, seed: number) {
  const syllable = .5 + .5 * Math.sin(TAU * 32 / 12 * t + 1.1 * Math.sin(TAU * 7 / 12 * t + seed) + seed * 2.1);
  const stress = .62 + .38 * Math.sin(TAU * 10 / 12 * t + seed * 1.7);
  return .1 + .82 * syllable ** 1.3 * stress;
}

// One smile that opens, shakes a little and closes again. Anything livelier
// looks like words without their sound. The eyes narrow, but stay open.
function laughAt(t: number, { laughs, chuckle, narrow }: Voice, seed: number) {
  if (!laughs) return { jaw: 0, squint: 0 };
  const [from, to] = laughs, glee = smooth((t - from) / .42) * smooth((to + .25 - t) / .75);
  const shake = Math.sin(TAU * (3.6 + .25 * Math.abs(chuckle ?? 2)) * (t - from) + seed);
  return { jaw: glee * (.33 + .035 * shake), squint: (narrow ?? .17) * glee };
}

export function mouthAt(t: number, voice: Voice, seed: number): Omit<Mouth, "lid"> {
  let talking = 0, { jaw } = laughAt(t, voice, seed), round = 0;
  for (const { span, sounds } of voice.phrases ?? []) {
    const said = phraseAt(sounds, span, t);
    talking = Math.max(talking, said.talking);
    jaw = Math.max(jaw, Math.min(.95, said.open * (voice.clear ?? 1)));
    round += said.round;
  }
  return { talking, jaw, round };
}

// Sample on both sides of the requested time, even on a seek or a reversal.
function settle(t: number, voice: Voice, seed: number, mouth: Mouth, hand: boolean) {
  mouth.lid = Math.max(laughAt(t, voice, seed).squint,
    (lidAt(t - .033, voice.blinks) + 2 * mouth.lid + lidAt(t + .033, voice.blinks)) / 4);
  if (!hand) return;
  // Knuckles under a chin barely feel a syllable, and never leave the chin:
  // the average of the smallest openings nearby is never more than this one.
  const near = Array.from({ length: 17 }, (_, i) => mouthAt(t + (i - 8) * .025, voice, seed).jaw);
  let sum = 0;
  for (let i = 4; i <= 12; i++) {
    let least = 1;
    for (let k = i - 4; k <= i + 4; k++) least = Math.min(least, near[k]);
    sum += least;
  }
  mouth.rest = sum / 9;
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

// Find the accents once. The gestures and the stressed vowels share them.
export function accents([a, b]: Span, seed: number) {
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

type Line = { who: string; start: number; end: number; beats: number[]; reach: number; turn: number };
function linesFor(roles: Record<string, Role>) {
  return Object.entries(roles).flatMap(([who, role], i) => role.talks.map(([start, end], j) => ({
    who, start, end, beats: accents([start, end], i + 1), reach: [1, .77, .92][j], turn: j,
  }))).sort((a, b) => a.start - b.start).map((line, order) => ({ ...line, order }));
}

// The first word cues the lean. Later stresses can fall well into the sentence.
function gesture(t: number, { start, end, reach }: Line, release: number, hold = .14) {
  const stroke = smooth((t - start + .16) / .41) * smooth((end + hold - t) / release);
  return reach * stroke * (1 + .21 * pulse(t, start + .25, .26, .55));
}

function emphasis(t: number, { start, beats }: Line) {
  let turn = 0;
  for (const at of beats) if (at > start + .32) turn += pulse(t, at, .21, .36);
  return turn;
}

// Each move begins where the last one ended. The head catches up, passes
// the chest a little and settles.
function turnAt(keys: Turn[], t: number, head: boolean, passHead = false) {
  t = wrap(t - keys[0][0]) + keys[0][0];
  let from = keys.at(-1)![head ? 3 : 2];
  for (const [at, duration, chest, gaze, headTime] of keys) {
    const elapsed = t - at - (head ? .1 : 0);
    if (elapsed <= 0) break;
    const to = head ? gaze : chest;
    const travel = head ? headTime ?? Math.max(.35, duration - .12) : duration;
    const overshoot = head && passHead && Math.abs(to - from) > .65;
    if (elapsed < travel + (overshoot ? .18 : 0)) {
      const pass = overshoot ? .46 * Math.sign(to - from) * pulse(elapsed, travel, .26, .18) : 0;
      return from + (to - from) * smooth(elapsed / travel) + pass;
    }
    from = to;
  }
  return from;
}

function handBeat(who: string, t: number) {
  let beat = 0;
  for (const [at, size] of HAND_BEATS[who]) beat += size * pulse(t, at, .25, .6);
  return beat;
}

function shift(who: string, t: number) {
  const [first, second] = SHIFTS[who];
  return smooth((t - first) / .9) - smooth((t - second) / .9) - .5;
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
  const turns = roles === BUSINESS ? BUSINESS_TURNS : roles === TABLE ? TABLE_TURNS : FOUNDERS_TURNS;
  const lines = linesFor(roles);
  const script = roles === BUSINESS ? "business" : roles === TABLE ? "table" : "founders";
  const voices = Object.entries(roles).map(([who, { laughs, chuckle }]) => ({
    who, laughs, chuckle, blinks: BLINKS[script][who], clear: CLEAR[`${script}-${who}`], narrow: roles === BUSINESS ? .06 : undefined,
    phrases: lines.filter(line => line.who === who).map(({ start, end, beats, turn }): Phrase =>
      ({ span: [start, end], sounds: speak(LINES[`${script}-${who}`][turn], [start, end], beats) })),
  }));
  const find = (who: string, part: string) => data.find(d => d.who === who && d.part === part)!;
  const keyed = (d: PartData, t: number) => d.track ? track(d.track, t) : 0;
  const writing: Span[] = [[1.7, 3.22], [5.03, 6.14], [13.47, 14.76], [19.25, 21.21]];
  const notes = (t: number) => Math.max(...writing.map(span => during(t, span, .39)));

  function rehearse(body: PartData, index: number) {
    const { who } = body, head = find(who, "head"), role = roles[who];
    const keys = turns[who];
    const own = lines.filter(line => line.who === who);
    const listening = lines.filter(line => line.who !== who).map(({ start, end, order }) => {
      const response = (index + order) % 3;
      const nod = start + (end - start) * (.46 + .105 * response);
      return { start, end, nod };
    }).filter(({ nod }) => !own.some(line => Math.abs(line.start - nod) < 1.15));
    const [from, to] = role?.laughs ?? [0, 0];
    // The maker has to draw breath for the next line before the others settle.
    const recover = who === "maker" ? to - .5 : to - .16;
    const laugh = (t: number) => smooth((t - from) / .5) * smooth(1 - (t - recover) / (who === "maker" ? .68 : .97));
    // Save some of the breath for the beat before the first word.
    const inhaleAt = (t: number) => {
      const base = breath(t, role.breath);
      for (const { start } of own) {
        const before = wrap(start - t);
        if (before < 1.5) return base * (1 - .39 * smooth((1.5 - before) / .98) * smooth((before - .12) / .39));
      }
      return base;
    };
    const shake = (t: number) => during(t, [from, to], .36) * Math.sin((t - from) * Math.abs(role.chuckle) * TAU);
    const chin = who === "maker" || who === "elder";
    const glance = chin ? 0 : who === "writer" ? .4 : 1;
    const business = roles === BUSINESS;
    const turnHead = (t: number) => {
      if (!role) return keyed(head, t) - .12 * breath(wrap(t - .13), CREATOR_BREATHS[who]);
      let turn = turnAt(keys, t, true, business && who !== "owner");
      for (const line of own) {
        // The owner's first stresses already fall on her opening move.
        if (who !== "owner") turn += role.faces * .88 * emphasis(t, line);
      }
      if (who === "host") for (const at of POINTS) turn += .5 * pulse(t, at - .08, .25, .6);
      if (HAND_BEATS[who]) {
        for (const [at] of HAND_BEATS[who]) {
          turn += role.faces * .51 * pulse(t, at - .08, .25, .6);
        }
      }
      if (business) {
        if (who === "owner") for (const { start } of own) turn += .58 * pulse(t, start + .29, .22, .29);
        // Whoever is about to speak leans in.
        for (const { start, end } of own) turn += .55 * role.faces * during(t, [start - .41, end - .06], .4);
        for (const [at, size] of BUSINESS_NODS[who]) turn += role.faces * size * pulse(t, at, .26, .42);
        return turn - role.faces * .23 * shake(t - .1);
      }
      for (const { start, end, nod } of listening) {
        if (end - start > 1.4) turn += role.faces * .65 * pulse(t, nod, .26, .38);
        if (end - start > 3) turn += role.faces * .56 * pulse(t, nod - .85, .23, .42);
      }
      if (who === "writer") turn -= .88 * notes(t) + 2 * during(t, [22.2, 23.91], .42);
      if (who === "maker") turn -= pulse(t, 23.1, .33, .53);
      const lag = who === "writer" ? .05 : .09;
      const lift = who === "maker" ? 2.1 : 2.45;
      return turn - role.faces * (Math.sign(role.chuckle) * lift * laugh(t - lag) + .52 * shake(t - lag));
    };
    const hair = data.some(d => d.who === who && d.part === "hair") ? spring(turnHead, who === "dreamer" ? 9 : 12) : null;
    const earring = who === "owner" ? spring(turnHead, 16) : null;
    const rise = 3.7 / (head.height ?? body.pivot[1] - head.pivot[1]);
    // Cancel the part of the chest's travel that arrived too early at this joint.
    function lag(t: number, delay: number, d: PartData) {
      if (!business) return 0;
      const degrees = turnAt(keys, t - delay, false) - turnAt(keys, t, false);
      return (d.height ?? body.pivot[1] - d.pivot[1]) * degrees * Math.PI / 180;
    }

    function pose(d: PartData, t: number, look: Look): Pose {
      switch (d.part) {
        case "body": {
          if (!role) {
            const follow = shift(who, t - .15);
            return { turn: -.05 * follow, x: 2.3 * follow, stretch: rise * breath(t, CREATOR_BREATHS[who]) };
          }
          const inhale = inhaleAt(t);
          let turn = turnAt(keys, t, false);
          if (business) {
            for (const { start, end } of own) turn += .34 * role.faces * during(t, [start - .5, end + .12], .5);
            return { turn, stretch: rise * (inhale + .42 * shake(t)) };
          }
          if (who === "writer") turn += .9 * smooth((t - 10.4) / .5) * smooth((12.78 - t) / 1.2);
          else if (who === "maker") turn -= .8 * laugh(t - .04);
          else turn -= role.faces * (Math.sign(role.chuckle) * 1.03 * laugh(t) + .1 * shake(t));
          return { turn, stretch: rise * (inhale + .25 * shake(t)) };
        }
        // The jacket already carries part of the hip shift.
        case "hips": return { x: 4.5 * shift(who, t) - 2.3 * shift(who, t - .15) };
        case "head": return {
          turn: turnHead(t) + look.y * .78 * (role?.faces ?? 1),
          x: glance * look.x * 2.6 + (role ? lag(t, .1, head) : -.52 * shift(who, t - .15)),
          y: glance * look.y * 1.6,
        };
        case "hair": {
          // Leave room for the spring to pass the head even on a big laugh.
          const turn = hair!(t), excess = Math.abs(turn) - 1.85;
          return { turn: excess <= 0 ? turn : Math.sign(turn) * (1.85 + .65 * Math.tanh(excess / .65)) };
        }
        case "earring": return { turn: 1.5 * (earring!(t) - turnHead(t)) };
        case "phone": case "palm": {
          const phone = d.part === "phone", delay = phone ? .1 : .17;
          let turn = 0;
          for (const { start, end } of own) {
            const at = t - delay;
            turn += (phone ? 1.72 : 2.43) * smooth((at - start + .16) / .85) * smooth((end + .8 - at) / .8);
            turn -= (phone ? .47 : .64) * pulse(at, end + .8, .3, .46);
          }
          const lower = around(t, at => smooth((at - 23) / .62) * smooth((25.13 - at) / .68));
          if (!phone) return { turn, x: lag(t, delay, d), y: 4 * lower };
          // Phone and finger come together, and the touch nudges it.
          const { reach, touch } = demoAt(t);
          return { turn: turn * (1 - .75 * reach) - 1.5 * reach + .45 * touch, x: lag(t, delay, d) - 4 * reach + .9 * touch, y: 4 * lower + 2 * reach };
        }
        case "arm": case "hand": case "finger": {
          const arm = d.part === "arm", finger = d.part === "finger";
          if (!role) {
            const at = arm ? t : t - .13;
            if (finger) return { turn: 1.65 * pulse(t, 16.89, .18, .28) };
            const tap = arm ? 0 : 2.26 * pulse(t, 16.8, .21, .34);
            return { turn: (arm ? 1 : 1.21) * keyed(find(who, "arm"), at) + tap - .14 * breath(wrap(at - .1), CREATOR_BREATHS[who]) };
          }
          if (who === "lead") {
            const wrist = (t: number) => 4 * pulse(t, 19, .29, .5) - 3 * during(t, [19.96, 22.19], .34);
            if (finger) return { turn: wrist(t - .08) - wrist(t) };
            const at = t - (arm ? .04 : .12);
            let turn = arm ? pulse(t, 19.08, .29, .5) - during(t, [20.04, 22.27], .34) : wrist(t) - handBeat(who, t);
            for (const line of own) {
              const reach = arm ? 2.94 : line.start > 12 ? 1.35 : 3.1;
              turn -= reach * gesture(at, line, .53, line.start > 12 ? .53 : .14);
            }
            const sink = around(t, at => smooth((at - 22.6) / .77) * smooth((24.92 - at) / .42));
            return { turn, y: arm ? 2.6 * sink : 0 };
          }
          // The finger tires first. Let the wrist catch up, then lift them together.
          const sink = (t: number) => 2.08 * (smooth((t - 4.6) / 2.55) * smooth((8.72 - t) / .43)
            + smooth((t - 10.85) / 2.64) * smooth((16.68 - t) / .48));
          const at = t + (arm ? .1 : .02);
          let turn = 0;
          for (const line of own) {
            const reach = arm ? 2.08 : line.start > 12 ? -1.98 : 3.1;
            if (!finger) turn -= reach * gesture(at, line, .84);
            else turn -= 1.74 * emphasis(t - .07, line);
          }
          if (finger) return { turn };
          if (!arm) return { turn: turn + .8 * (sink(t) - sink(t - .2)) + .86 * pulse(t, 13.5, .47, .71) };
          const drop = 4.04 * smooth((t - from - .21) / .48) * smooth((to + .99 - t) / .8);
          return { turn, y: handBeat(who, t) + sink(t - .2) - breath(t, role.breath) + drop + .69 * shake(t - .21) };
        }
        case "pen": {
          const strokes = pulse(t, 22.68, .14, .21) + pulse(t, 23.09, .16, .23);
          return { turn: strokes + notes(t) * (.8 * Math.sin(t * 1.1 * TAU) + .24 * Math.sin(t * 2.4 * TAU)) };
        }
        case "typing": return { turn: .63 * (during(t, [5.1, 6.89]) + during(t, [14, 15.58])) * Math.sin(t * 2.9 * TAU) };
        case "rest": return { turn: .38 * shift(who, t - .24) };
        default: return { turn: keyed(d, t) };
      }
    }
    return [who, pose] as const;
  }

  const actors = Object.fromEntries(data.filter(d => d.part === "body").map(rehearse));
  const elder = data.findIndex(d => d.who === "elder" && d.part === "head");
  const shoulder = data.findIndex(d => d.who === "elder" && d.part === "body");
  // The smaller balcony paintings need a little more movement.
  function act(time: number, look: Look, strength = 1): { poses: Pose[]; looks: Record<string, Mouth>; demo?: Demo } {
    const t = wrap(time);
    const poses = data.map((d): Pose => {
      if (d.part === "leaves") return { turn: 1.2 * Math.sin(t * TAU / 6 + 5) + .3 * Math.sin(t * TAU / 2.4 + 5) };
      return actors[d.who](d, t, look);
    });
    const looks: Record<string, Mouth> = {};
    voices.forEach((voice, i) => {
      looks[voice.who] = { ...mouthAt(t, voice, i + 1), lid: lidAt(t, voice.blinks) };
      if (roles === BUSINESS) looks[voice.who].gaze = gazeAt(BUSINESS_GAZES[voice.who], t);
      if (heads[voice.who].turned) looks[voice.who].turned = turnedTo(BUSINESS_GAZES[voice.who], "owner", t);
    });
    if (strength !== 1) poses.forEach((pose, i) => {
      const limit = limits[data[i].part] ?? 6;
      pose.turn = limit * Math.tanh((pose.turn ?? 0) * strength / limit);
      pose.x = (pose.x ?? 0) * strength;
      pose.y = (pose.y ?? 0) * strength;
      if (pose.stretch) pose.stretch *= Math.sqrt(strength);
    });
    // Both turns reach the knuckles. Leave room for the wrist even on the balcony.
    if (elder >= 0) {
      const total = poses[elder].turn! + poses[shoulder].turn!;
      const excess = Math.abs(total) - 2.9;
      if (excess > 0) poses[elder].turn! -= Math.sign(total) * (excess - .6 * Math.tanh(excess / .6));
    }
    return { poses, looks, demo: roles === BUSINESS ? demoAt(t) : undefined };
  }
  function draw(time: number, look: Look, strength = 1) {
    const frame = act(time, look, strength), t = wrap(time);
    voices.forEach((v, i) => {
      const mouth = frame.looks[v.who];
      settle(t, v, i + 1, mouth, !!heads[v.who].hand);
      // From across the square a quiet word has to be said a little more clearly.
      if (strength !== 1) mouth.jaw = Math.min(1.5, mouth.jaw * 1.6);
    });
    return frame;
  }
  return { picture, parts: data, heads, act, draw };
}

export const CASTS = {
  table: stage([1536, 1024], TABLE_PARTS, HEADS.table, TABLE),
  founders: stage([1536, 1024], FOUNDERS_PARTS, HEADS.founders, FOUNDERS),
  business: stage([1536, 1024], BUSINESS_PARTS, HEADS.business, BUSINESS),
  creators: stage([1024, 1536], CREATORS_PARTS, {}, {}),
};
export type CastName = keyof typeof CASTS;
