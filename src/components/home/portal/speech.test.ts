import { expect, it } from "vitest";
import { accents, CASTS } from "./cast";
import { BUSINESS, FOUNDERS, TABLE, type Role } from "./cast-data";
import { expression } from "./heads";
import { LINES, speak } from "./speech";

const scenes = { table: TABLE, founders: FOUNDERS, business: BUSINESS } as Record<"table" | "founders" | "business", Record<string, Role>>;
const calm = { x: 0, y: 0 }, rate = 240;
const phrases = Object.entries(scenes).flatMap(([scene, roles]) => Object.entries(roles).flatMap(([who, role], i) =>
  role.talks.map(([start, end], turn) => ({ id: `${scene}-${who}`, seed: i + 1, turn, start, end, line: LINES[`${scene}-${who}`][turn],
    look: (t: number) => CASTS[scene as keyof typeof scenes].draw(t, calm).looks[who] }))));
const jaws = ({ start, end, look }: Pick<typeof phrases[number], "start" | "end" | "look">) =>
  Array.from({ length: Math.round((end - start) * rate) }, (_, i) => look(start + i / rate).jaw);
const alike = (a: number[], b: number[]) => {
  const n = Math.min(a.length, b.length), mean = (v: number[]) => v.slice(0, n).reduce((x, y) => x + y, 0) / n;
  const ma = mean(a), mb = mean(b);
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < n; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; }
  return ab / Math.sqrt(aa * bb);
};

it("has words for every turn, at the pace people talk", () => {
  for (const [id, lines] of Object.entries(LINES)) expect(phrases.filter(p => p.id === id).length, id).toBe(lines.length);
  for (const { id, line, start, end } of phrases) {
    const syllables = line.toLowerCase().match(/[aeiou]+/g)!.length;
    expect(syllables / (end - start), `${id}: ${line}`).toBeGreaterThan(3.8);
    expect(syllables / (end - start), `${id}: ${line}`).toBeLessThan(6.2);
  }
});

it("shuts the lips on every m, b and p, and not for long", () => {
  for (const { id, line, look, start, end, seed } of phrases) {
    const letters = line.replaceAll(" ", ""), sounds = speak(line, [start, end], accents([start, end], seed));
    expect(sounds.length).toBe(letters.length);
    sounds.forEach(({ at }, i) => {
      if ("mbp".includes(letters[i])) expect(look(at).jaw, `${id}: ${line}, letter ${i + 1}`).toBeLessThan(.02);
    });
    let run = 0;
    for (const jaw of jaws({ start, end, look })) {
      run = jaw === 0 ? run + 1 : 0;
      if (!line.includes(",")) expect(run / rate, line).toBeLessThan(.25);
    }
  }
});

it("never falls into a beat, and gives no two people the same one", { timeout: 20_000 }, () => {
  const curves = phrases.map(jaws);
  curves.forEach((jaw, i) => {
    for (let lag = rate * .3; lag < jaw.length - rate * 1.1; lag += 6) {
      expect(alike(jaw.slice(lag), jaw), `${phrases[i].line} after ${lag / rate} s`).toBeLessThan(.75);
    }
    for (let j = 0; j < i; j++) expect(alike(jaw, curves[j]), phrases[i].id + phrases[j].id).toBeLessThan(.8);
  });
});

it("never holds one shape through several syllables", () => {
  for (const { id, line, look, start, end } of phrases) {
    const [scene, who] = id.split("-"), head = CASTS[scene as keyof typeof scenes].heads[who], { values, set } = expression(head);
    const deep = Math.max(...head.talk.gap), wide = head.lips[1] - head.lips[0];
    const row = Array.from({ length: Math.round((end - start) * 60) }, (_, i) => {
      const { jaw, talking, round } = look(start + i / 60);
      set(jaw, 0, talking, round);
      return [Math.max(...values.gap) / deep, (values.corner[1] - values.corner[0]) / wide];
    });
    // Still: within a quarter of the opening and a sixteenth of the width.
    let longest = 0;
    for (let i = 0; i < row.length; i++) {
      let j = i, low = [9, 9], high = [-9, -9];
      for (; j < row.length; j++) {
        low = low.map((v, k) => Math.min(v, row[j][k]));
        high = high.map((v, k) => Math.max(v, row[j][k]));
        if (high[0] - low[0] > .25 || high[1] - low[1] > .06) break;
      }
      longest = Math.max(longest, (j - i) / 60);
    }
    expect(longest, line).toBeLessThan(.55);
  }
});

it("rounds the lips on some sounds and spreads them on others", () => {
  for (const { id, look, start, end } of phrases.filter(p => p.end - p.start > 2)) {
    const round = Array.from({ length: 200 }, (_, i) => look(start + (end - start) * i / 200).round);
    expect(Math.max(...round), id).toBeGreaterThan(.25);
    expect(Math.min(...round), id).toBeLessThan(-.12);
  }
});

it("breathes before the first word, and shuts the lips before the smile comes back", () => {
  for (const { id, look, start, end } of phrases) {
    expect(look(start - .4).talking, id).toBe(0);
    expect(look(start - .05).jaw, id).toBeGreaterThan(0);
    expect(look(start - .05).jaw, id).toBeLessThan(.35);
    expect(look(start).talking, id).toBe(1);
    let still = end - .1;
    while (look(still).jaw > 0) still += 1 / rate;
    expect(still - end, id).toBeLessThan(.13);
    expect(look(still).talking, id).toBeGreaterThan(.97);
    let smile = still;
    while (look(smile).talking > .02 && smile < end + 2) smile += 1 / rate;
    expect(smile - still, id).toBeGreaterThan(.5);
  }
});

it("blinks on its own time: in mid-sentence too, and seldom right after a line", () => {
  const shut = ({ look, start, end }: typeof phrases[number], from: number, to: number) => {
    for (let t = start + from; t < end + to; t += 1 / 60) if (look(t).lid > .8) return true;
    return false;
  };
  expect(phrases.filter(p => shut(p, .3, -.2)).length).toBeGreaterThanOrEqual(6);
  expect(phrases.filter(p => shut({ ...p, start: p.end }, .1, .8)).length).toBeLessThan(phrases.length / 3);
});

it("laughs with one open smile, not with silent words", () => {
  for (const [scene, roles] of Object.entries(scenes)) for (const [who, { laughs: [from, to] }] of Object.entries(roles)) {
    const look = (t: number) => CASTS[scene as keyof typeof scenes].draw(t, calm).looks[who];
    const row = Array.from({ length: Math.round((to - from - .8) * rate) }, (_, i) => look(from + .42 + i / rate));
    const jaw = row.map(m => m.jaw);
    expect(Math.max(...jaw) - Math.min(...jaw), who).toBeLessThan(.15);
    expect(Math.max(...jaw), who).toBeLessThan(.48);
    // Narrowed eyes, not closed ones. Those beside the phone go on looking at each other.
    expect(Math.max(...row.map(m => m.lid)), who).toBeGreaterThan(scene === "business" ? .05 : .12);
    expect(Math.max(...row.map(m => m.lid)), who).toBeLessThan(.25);
  }
});
