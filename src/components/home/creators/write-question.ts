import { INTRO_PACE } from "./studio";

// The heading is always real, selectable text. Only the pen is an SVG overlay.
export function writeQuestion(bulb: HTMLCanvasElement, ink: SVGSVGElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const [glow, thread] = ink.querySelectorAll<SVGPathElement>(":scope > path");
  const tip = ink.querySelector("g");
  const lines = Array.from(ink.parentElement!.querySelectorAll<HTMLElement>("[data-ink-line]"));
  const bounds = ink.getBoundingClientRect();
  if (!bounds.width || lines.length !== 3 || !tip || !thread?.getTotalLength || !ink.animate) return;

  const local = (element: Element) => {
    const r = element.getBoundingClientRect();
    return { x: r.left - bounds.left, y: r.top - bounds.top, w: r.width, h: r.height };
  };
  const [first, second, last] = lines.map(local);
  const h = first.h;
  const w = local(lines[0].firstElementChild!);
  const mark = local(lines[2].lastElementChild!);
  const art = local(bulb);
  const stacked = first.y > art.y + art.h * .8;
  const size = Math.max(.56, Math.min(1.15, h / 99));
  const startX = w.x + w.w * .06, startY = first.y + h * .16;

  // Time the nib and the letter reveals from the same three runs. Leave room
  // for the downstrokes of W, the two pen returns and the final hook and dot.
  const runs = [
    { start: 600, sweep: 755, end: 1120, from: w.x + w.w, to: first.x + first.w },
    { start: 1310, sweep: 1310, end: 1730, from: second.x, to: second.x + second.w },
    { start: 1920, sweep: 1920, end: 2190, from: last.x, to: mark.x },
  ];
  // Reveal the broad W under the nib, one downstroke at a time.
  const animations = [lines[0].animate([
    { clipPath: "inset(-50% 100% -50% -50%)" },
    { clipPath: `inset(-50% ${100 - w.w / first.w * 100}% -50% -50%)` },
  ], { delay: runs[0].start / INTRO_PACE, duration: (runs[0].sweep - runs[0].start) / INTRO_PACE })];
  lines.forEach((line, i) => {
    const { start, sweep, end, from, to } = runs[i];
    for (const letter of line.children) {
      const {x, w} = local(letter);
      const fraction = Math.max(0, (x + .4 * w - from) / (to - from));
      const delay = i === 0 && letter === line.firstElementChild ? start :
        sweep + (end - sweep) * fraction - 25;
      animations.push(letter.animate([
        { opacity: 0, color: "#ffbf45" },
        { opacity: 1, color: "#fff2bc", textShadow: "0 0 .14em #ffae33", offset: .32 },
        { opacity: 1, color: i === 2 ? "#ffd21a" : "#fff", textShadow: "none" },
      ], { delay: delay / INTRO_PACE, duration: (letter.textContent === "?" ? 340 : 195) / INTRO_PACE, fill: "backwards" }));
    }
  });

  // Measure the pen strokes once, in the proportional typeface the visitor sees.
  // Each pen return runs through the gap between baselines.
  const penStart = `M${startX} ${startY}`;
  let script = "";
  const stops = [{time: runs[0].start, length: 0}];
  function stroke(time: number, d: string) {
    script += d;
    thread.setAttribute("d", penStart + script);
    stops.push({ time, length: thread.getTotalLength() });
  }
  stroke(runs[0].sweep, `L${w.x + w.w * .29} ${first.y + h * .82}
    L${w.x + w.w * .5} ${first.y + h * .22} L${w.x + w.w * .72} ${first.y + h * .82}
    L${w.x + w.w * .95} ${startY}`);
  for (const [i, line] of [first, second, last].entries()) {
    const { from, to, end } = runs[i];
    const span = to - from, y = line.y;
    stroke(end, `C${from + span * .23} ${y + h * 1.06} ${from + span * .57} ${y + h * .1} ${to} ${y + h * .46}`);
    const next = [second, last][i];
    if (next) {
      stroke(runs[i + 1].start, `C${to + h * .94} ${y + h * 1.42} ${next.x - h * 1.02} ${y + h * .47} ${next.x} ${next.y + h * .49}`);
    }
  }
  const q = mark.x + mark.w * .52;
  stroke(2340, `C${mark.x} ${last.y + h * .03} ${mark.x + mark.w} ${last.y + h * .06} ${mark.x + mark.w * .89} ${last.y + h * .34}
    C${mark.x + mark.w * .85} ${last.y + h * .48} ${q} ${last.y + h * .46} ${q} ${last.y + h * .61}`);
  stroke(2410, `L${q} ${last.y + h * .79}`);

  function distance(time: number) {
    if (time <= stops[0].time) return 0;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (time <= b.time) return a.length + (b.length - a.length) * (time - a.time) / (b.time - a.time);
    }
    return stops[stops.length - 1].length;
  }

  // While the bulb is in flight, attach the tail to the moving sun. On narrow
  // screens follow the outside of the left rim down to the headline instead.
  let lead = 0;
  function launch() {
    const {x, y, w: s} = local(bulb);
    const at = (u: number, v: number) => `${x + u * s} ${y + v * s}`;
    const arc = stacked
      ? `C${at(.37, -.055)} ${at(.04, .02)} ${at(.073, .28)}
         C${at(.08, .55)} ${at(.36, .72)} ${at(.24, .93)}
         S${startX - h * .84} ${startY} ${startX} ${startY}`
      // The copy sits left of the bulb: leave over the crown, then sweep
      // above the first line to the start of the W.
      : `C${at(.52, -.1)} ${at(.16, -.06)} ${at(.06, .08)}
         S${startX + h * .6} ${startY - h * 1.25} ${startX} ${startY}`;
    const path = `M${at(810 / 1254, 190 / 1254)} ${arc}`;
    thread.setAttribute("d", path);
    lead = thread.getTotalLength();
    thread.setAttribute("d", path + script);
    glow.setAttribute("d", path + script);
  }

  let frame = 0;
  const start = performance.now();
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  function finish() {
    cancelAnimationFrame(frame);
    for (const animation of animations) animation.cancel();
    ink.style.visibility = "hidden";
    window.removeEventListener("resize", finish);
  }
  const draw = (now: number) => {
    const t = Math.max(0, now - start) * INTRO_PACE;
    if (t >= 2700) return finish();
    if (!lead || t < 830) launch();
    const at = (time: number) => lead * clamp((time - 85) / (runs[0].start - 85)) + distance(time);
    const head = at(t);
    // Let the launch stretch out, then shorten the tail as it enters the type
    // so it never draws a line through a completed word.
    const launchWeight = clamp((820 - t) / 210);
    const tail = Math.max(at(t - 85 - launchWeight * 470), head - h * (.81 + launchWeight * (stacked ? 5.2 : 3.1)));
    const { x, y } = thread.getPointAtLength(head);
    const strength = clamp(t / 100) * clamp((2700 - t) / 290);
    const lift = (end: number) => Math.sin(Math.PI * clamp((t - end) / 190));
    for (const path of [thread, glow]) {
      path.setAttribute("stroke-dasharray", `${head - tail} 10000`);
      path.setAttribute("stroke-dashoffset", String(-tail));
    }
    const flash = 1 + .82 * Math.exp(-(((t - 2410) / 72) ** 2));
    tip.setAttribute("transform", `translate(${x} ${y}) scale(${size * strength * flash})`);
    ink.style.visibility = "visible";
    ink.style.opacity = String(strength * (1 - .5 * (lift(runs[0].end) + lift(runs[1].end))));
    frame = requestAnimationFrame(draw);
  };
  window.addEventListener("resize", finish);
  frame = requestAnimationFrame(draw);
  return finish;
}
