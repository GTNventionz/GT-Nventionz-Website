// Every picture is placed in "units": the painting's own 1672 x 941, measured
// from its centre. `c` and `s` put a scene on the screen (px); `cam`, `dolly`
// and `f` slide and grow near things more than far ones (d: 0 sky, 1 near).

const HEAD = `#version 300 es
precision highp float;
out vec4 o;
`;
const FULL = `#version 300 es
in vec2 p; out vec2 q;
void main() { q = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const CLIP = "vec4 clip(vec2 px) { return vec4(px / res * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }";

const FIGURE = `#version 300 es
in vec2 p; in vec2 uv; out vec2 q; out vec2 rest;
uniform vec2 res, c, at, box, cam, f; uniform float s, dolly, d;
${CLIP}
void main() {
  q = uv; rest = p;
  vec2 w = at + (p - .5) * box;
  w += cam * (d - .35) + (w - f) * dolly * d;
  gl_Position = clip(c + w * s);
}`;

export const SHADERS: Record<string, [vertex: string, fragment: string]> = {
  // A painted scene with depth: leaves sway, clouds drift, light turns around
  // the sun, and the people on the balconies are laid over it.
  scene: [FULL, `${HEAD}
in vec2 q;
uniform sampler2D tex, mask, live, wide, crew;
uniform vec2 res, c, cam, f, sun, size;
uniform vec4 box, liveBox, crewBox;
uniform vec4 dusk;
uniform vec3 lamp;
uniform float s, dolly, t, lod;
uniform vec2 crewPart;
uniform int hasLive, hasWide, hasCrew;
// Phones hold a sharp middle strip of the scene and a lighter whole one around it.
vec3 paint(vec2 w) {
  vec2 k = (w - box.xy) / box.zw; vec3 near = textureLod(tex, k, lod).rgb;
  if (hasWide == 0) return near;
  return mix(texture(wide, w / size + .5).rgb, near, smoothstep(3., 45., min(k.x, 1. - k.x) * box.z));
}
void main() {
  vec2 px = vec2(q.x, 1. - q.y) * res, at = (px - c) / s, w = at;
  vec3 m = vec3(.3, 0., 0.);
  for (int i = 0; i < 6; i++) {
    m = textureLod(mask, clamp(w / size + .5, .002, .998), 0.).rgb;
    w = (at - cam * (m.r - .35) + f * dolly * m.r) / (1. + dolly * m.r);
  }
  w += m.g * vec2(sin(t * 1.05 + w.x * .011 + w.y * .017) * 1.9 + sin(t * 2.2 + w.x * .031) * .7, cos(t * 1.25 + w.x * .02) * .8);
  vec3 col = paint(w);
  if (m.b > .01) {
    // Two copies of the sky drift and hand over to each other, so it never ends or jumps.
    float a = fract(t * .011), b = fract(a + .5); vec2 v = vec2(-58., 5.);
    col = mix(col, mix(paint(w + v * (a - .5)), paint(w + v * (b - .5)), abs(a * 2. - 1.)), m.b);
  }
  vec2 r = w - sun; float far = length(r), turn = atan(r.y, r.x);
  float beam = .5 + .5 * sin(turn * 9. + t * .10) * sin(turn * 14. - t * .07) + .22 * sin(turn * 23. + t * .13);
  col += vec3(1., .76, .42) * (m.b * .85 + .15 * (1. - m.r)) * exp(-far / 300.) * max(beam, 0.) * .34;
  col += vec3(1., .82, .5) * exp(-far * far / 2600.) * (.16 + .05 * sin(t * .8));
  // Only walkers carry alpha. Keep the path bright over the shaded balcony.
  vec3 glow = vec3(0.);
  if (hasLive == 1) {
    vec2 l = (w - liveBox.xy) / liveBox.zw;
    if (l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) {
      vec4 v = texture(live, l);
      glow = v.rgb * (1. - v.a);
      col = mix(col, v.rgb, v.a);
    }
  }
  if (hasCrew == 1) {
    // A single depth for the crew and rail, measured at the balcony fronts.
    const float balcony = .46;
    vec2 group = (at - cam * (balcony - .35) + f * dolly * balcony) / (1. + dolly * balcony);
    vec2 l = (group - crewBox.xy) / crewBox.zw;
    if (l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) {
      vec4 v = texture(crew, vec2(l.x, 1. - l.y) * crewPart);
      col = v.rgb + col * (1. - v.a);
      glow *= 1. - v.a;
    }
  }
  // A lit balcony. The left one stands behind the words, so it glows less.
  col *= 1. + lamp.z * (lamp.x < 0. ? .6 : 1.) * exp(-dot(w - lamp.xy, w - lamp.xy) / 26000.);
  // Evening falls behind the words, on the place only: the people stay lit, and
  // lamps and the golden path hold out longest.
  float side = dusk.y > 0. ? 1. - q.x : q.x, dim = dusk.x * (1. - smoothstep(dusk.z, dusk.z + .28, side)) * (1. - .92 * exp(-far * far / 30000.));
  dim *= 1. - (lamp.x < 0. ? .12 : .8) * min(1., lamp.z * 1.4) * exp(-dot(w - lamp.xy, w - lamp.xy) / 15000.); // a lit balcony shines through
  float lit = smoothstep(.50, .85, col.r - col.b) * smoothstep(dusk.z - .02, dusk.z + .2, side);
  o = vec4(col * mix(vec3(1.), mix(vec3(.17, .145, .155), vec3(.40, .33, .24), lit), dim) + glow, 1.);
}`],

  figure: [FIGURE, `${HEAD}
in vec2 q; in vec2 rest;
uniform sampler2D tex; uniform vec3 tint; uniform float alpha, soften, shadow;
void main() {
  if (shadow > 0.) { float r = length((rest - .5) * 2.); o = vec4(vec3(.227, .102, .031), 1.) * pow(max(0., 1. - r), 1.4) * shadow * alpha; return; }
  vec4 v = texture(tex, q, soften);
  o = vec4(v.rgb * tint, v.a) * alpha;
}`],

  head: [FIGURE, `${HEAD}
in vec2 q;
uniform sampler2D tex;
uniform float alpha, lid, warmth, speaking, strip, brim, seeing, glance;
uniform vec2 sheetSize, corner, chin, rested;
uniform vec4 base, eyes, jaw, baseCell, shutCell, jawMaskCell, weight, gap;
uniform int count;
uniform vec4 ellipse[2];
uniform vec2 span[2];
uniform vec3 edge[2], lash[2], sill;
// The four painted mouths: resting, closed, on "eh", on "oo".
uniform vec2 lips[4], chins[4];
uniform vec3 upper[4];
uniform vec4 gaps[4], mouthCell[4];
// The eyes they come from and the eyes they go to, and how far each iris travels.
uniform vec4 eyeBox, eyeCell[2];
uniform vec2 travel[2];

// Keep the footprint independent of the moving lip and lash. The sheet has
// two repeated texels around each cell, then a clear gutter.
vec4 readCell(vec4 cell, vec4 box, vec2 p, float level) {
  vec2 uv = clamp((p - box.xy) / box.zw * cell.zw, vec2(.5), cell.zw - .5);
  return textureLod(tex, (cell.xy + uv) / sheetSize, level);
}
float curve(vec3 h, float t) {
  return mix(h.x, h.z, t) + 4. * t * (1. - t) * (h.y - .5 * (h.x + h.z));
}
// One iris slides across; the painted lids change over around it.
vec4 look(vec4 rest, float level) {
  vec2 move = vec2(0.);
  for (int i = 0; i < count; i++) {
    vec2 d = (q - ellipse[i].xy) / ellipse[i].zw;
    move += travel[i] * (1. - smoothstep(.05, .75, dot(d, d))); // frames and lashes stay where they are
  }
  vec4 seen = glance >= 1. ? readCell(eyeCell[1], eyeBox, q, level)
    : mix(readCell(eyeCell[0], eyeBox, q - move * glance, level), readCell(eyeCell[1], eyeBox, q + move * (1. - glance), level), smoothstep(.35, .65, glance));
  // A closed lid was painted for the eye at rest, so its surroundings return to that.
  return mix(seen, rest, smoothstep(.12, .5, lid));
}
float lidCoverage(float radius2, float below, float size, float lid) {
  float cover = 1. - smoothstep(.08 * size, .26 * size, below);
  // Finish with the whole ellipse, including the lashes beyond the eye corners.
  cover = mix(cover, 1., smoothstep(.65, .98, lid));
  return cover * smoothstep(0., .24, lid) * (1. - smoothstep(.82, 1., radius2));
}
vec4 blink(vec4 rest, float level) {
  for (int i = 0; i < count; i++) {
    vec2 d = (q - ellipse[i].xy) / ellipse[i].zw;
    float r = dot(d, d);
    float along = (q.x - eyes.x - span[i].x) / (span[i].y - span[i].x), t = clamp(along, 0., 1.);
    float y = curve(edge[i], t), shut = curve(lash[i], t);
    float below = q.y - eyes.y - y, size = ellipse[i].w;
    float cover = lidCoverage(r, below, size, lid);
    if (cover == 0.) continue;
    // Carry the lash itself. Let the skin above it meet the fixed brow.
    float travel = (shut - y) * smoothstep(-.55 * size, -.08 * size, below);
    vec4 skin = readCell(shutCell, eyes, q + vec2(0., travel), min(level, 1.));
    // A sliding lid must not pull the bridge of the nose up with it.
    if (travel > 0. && skin.a > 0.) {
      float limit = readCell(shutCell, eyes, q, min(level, 1.)).a;
      skin *= min(1., limit / skin.a);
    }
    skin.rgb += vec3(0., -.018, .014) * warmth * skin.a * smoothstep(.32, .75, skin.r);
    // On a balcony or a phone the lash line is thinner than a pixel. Without it a
    // closed eye behind a lens looks like an empty lens.
    // It ends with the lid: past the corners lies the bridge of the nose.
    float lashes = smoothstep(0., .1, along) * (1. - smoothstep(.9, 1., along));
    skin.rgb *= 1. - .5 * lashes * min(level, 1.) * smoothstep(.3, .8, lid) * exp(-below * below / (.03 * size * size));
    rest = mix(rest, skin, cover);
  }
  return rest;
}

// Two parabolas through the measured lip heights, meeting halfway.
float gapAt(vec4 h, float t) {
  // A parabola between small heights can dip below zero.
  return max(0., t < .5 ? curve(vec3(0., h.xy), 2. * t) : curve(h.yzw, 2. * t - 1.));
}
float lipShift(float down, float gap, float source) {
  float t = clamp(down / max(gap, .001), 0., 1.);
  // Keep the teeth close to their painted height, in a smaller opening and in a larger one.
  // Opened to twice its painted height or more, everything has to stretch alike, or the warp folds.
  float ratio = source / max(gap, .001);
  float bend = source > gap ? clamp(ratio - 1., 0., .85) : clamp(2. * ratio - 1., 0., 1.);
  return (source - gap) * mix(t, t * t, bend);
}
// One painted mouth, bent so that its corners, its upper lip and its opening
// lie on those of this moment. Above the lips the same shift eases out before
// the nose, below them into the chin, and beside them into the cheek.
vec4 bent(int i, float yield_, float u, float down, float open, float level) {
  float width = abs(corner.y - corner.x), x = mix(corner.x, corner.y, u);
  float nearLip = 1. - smoothstep(0., .7 * width, abs(q.x - jaw.x - x));
  float above = 1. - smoothstep(.12 * width, .5 * width, -down);
  // At the front, the top stays on the skull while the bottom rolls
  // back with the chin. Keep both silhouettes together during a change.
  float lower = smoothstep(0., max(open, .5), down);
  float dx = mix(lips[i].x - corner.x, (lips[i].y - corner.y) * lower, u);
  float source = gapAt(gaps[i], u), offset = lipShift(down, open, source);
  float dy = curve(upper[i], u) - curve(sill, u) + offset;
  float cheek = smoothstep(0., .4 * (jaw.w - sill.y), down - open);
  vec2 p = q + mix(vec2(dx, dy) * nearLip * above, chins[i] - chin * yield_, cheek);
  vec4 cell = mouthCell[i], box = i == 0 ? base : jaw;
  vec4 ink = readCell(cell, box, p, level);
  // When the gap is a pixel or less a single sample can miss the whole
  // tooth row. Integrate vertically through the same warp at that scale.
  float pixel = .5 * exp2(level);
  if (source > open && open < 2. * pixel && down > -pixel && down < open + pixel) {
    float stepY = pixel / 3.;
    float over = lipShift(down - stepY, open, source) - offset - stepY;
    float below = lipShift(down + stepY, open, source) - offset + stepY;
    vec4 pair = readCell(cell, box, p + vec2(0., over), level) + readCell(cell, box, p + vec2(0., below), level);
    ink = mix((ink + pair) / 3., ink, smoothstep(pixel, 2. * pixel, open));
  }
  return ink;
}
// All are measured in widths of the mouth: how far a point lies behind the
// smile corner (negative), above the upper lip and below the lower one. Only
// the lips, their moustache and what they reveal come from the other paintings.
// They also cover the place where the resting mouth was, or its corner and its
// upper lip would show behind a mouth that has drawn in.
float painted(float behind, float above, float below, float back, float up) {
  return smoothstep(back - .35, back - .05, behind) * (1. - smoothstep(up, up + .22, above)) * (1. - smoothstep(.45, 1., below));
}
// Cheek, beard and jaw line stay the resting ones and give way less and less.
float give(float behind) {
  return smoothstep(-1.9, -.3, behind);
}
vec4 speak(vec4 rest, float level) {
  float mask = readCell(jawMaskCell, jaw, q, 0.).r;
  if (mask <= .05) return rest;
  float width = corner.y - corner.x, along = (q.x - jaw.x - corner.x) / width, u = clamp(along, 0., 1.);
  float down = q.y - jaw.y - curve(sill, u), open = gapAt(gap, u), size = abs(width);
  float others = painted(along, -down / size, (down - open) / size, rested.x, rested.y + brim) * (1. - weight.x);
  // The far side of a beard stays where it is.
  others *= 1. - strip * smoothstep(1.02, 1.2, along);
  vec4 skin = vec4(0.);
  // A small mouth in profile still moves a whole jaw.
  float jawline = give(along * size / max(size, .22 * jaw.z));
  if (others < 1.) skin = bent(0, jawline, u, down, open, level) * (1. - others);
  if (others > 0.) for (int i = 1; i < 4; i++) {
    float w = i == 1 ? weight.y : i == 2 ? weight.z : weight.w;
    if (w > 0.) skin += bent(i, 1., u, down, open, level) * (w * others / (1. - weight.x));
  }
  return mix(rest, skin, smoothstep(.05, .72, mask));
}
bool within(vec4 box) {
  vec2 p = q - box.xy;
  return all(greaterThanEqual(p, vec2(0.))) && all(lessThan(p, box.zw));
}
void main() {
  float level = clamp(log2(baseCell.z / base.z * length(dFdx(q))), 0., 2.);
  vec4 v = readCell(baseCell, base, q, level);
  if (seeing > 0. && within(eyeBox)) v = look(v, level);
  if (lid > 0. && within(eyes)) v = blink(v, level);
  if (speaking > 0. && within(jaw)) v = speak(v, level);
  o = v * alpha;
}
`],

  // What the phone shows after a touch, over the first page that is painted on
  // it. Lengths are in widths of the screen.
  phone: [FIGURE, `${HEAD}
in vec2 q;
uniform sampler2D stock, reserved;
uniform vec2 press;
uniform vec4 button;
uniform float alpha, slide, kept, tick, touch, ring, reach, away, fade;
float soft;
float block(vec2 p, vec2 middle, vec2 half_, float round) {
  vec2 e = abs(p - middle) - half_ + round;
  return smoothstep(soft, -soft, length(max(e, 0.)) + min(max(e.x, e.y), 0.) - round);
}
float line(vec2 p, vec2 a, vec2 b, float wide) {
  vec2 d = b - a;
  return smoothstep(wide + soft, wide - soft, length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)));
}
void over(inout vec4 c, vec3 ink, float a) { c = vec4(ink, 1.) * a + c * (1. - a); }
void main() {
  const vec2 SIZE = vec2(1., 2.11);
  vec2 p = q * SIZE; soft = .7 * length(fwidth(p));
  vec4 c = vec4(0.);
  // The next page comes in from the right. In the end it empties, and the first one is there again.
  float x = q.x - 1. + slide;
  if (slide > 0.) {
    over(c, vec3(.05, .06, .12), .3 * exp(min(x, 0.) * 11.) * step(x, 0.) * (1. - slide));
    vec2 at = vec2(clamp(x, 0., 1.), q.y);
    // What is on one page goes before the next comes.
    const vec3 BLANK = vec3(.945, .949, .973);
    vec3 page = kept < .4 ? mix(texture(stock, at).rgb, BLANK, kept / .4) : mix(BLANK, texture(reserved, at).rgb, kept / .6 - .667);
    if (kept > 0.) {
      vec2 d = vec2(x, p.y) - vec2(.5, .66);
      float size = .255 * smoothstep(0., .55, tick) * (1. + .16 * sin(min(tick / .8, 1.) * 3.1416));
      page = mix(page, vec3(.16, .62, .29), smoothstep(size + soft, size - soft, length(d)) * step(.001, size));
      vec2 a = vec2(-.115, .005), b = vec2(-.035, .088), e = vec2(.125, -.09);
      float first = smoothstep(.35, .6, tick), second = smoothstep(.55, 1., tick);
      if (first > 0.) page = mix(page, vec3(1.), line(d, a, mix(a, b, max(first, .01)), .027));
      if (second > 0.) page = mix(page, vec3(1.), line(d, b, mix(b, e, max(second, .01)), .027));
    }
    page = mix(page, BLANK, smoothstep(0., .5, fade));
    over(c, page * .97, smoothstep(-soft, soft, x));
    c *= 1. - smoothstep(.5, 1., fade);
  }
  // The button goes down under the finger, and a ring spreads from there.
  float blue = block(p, button.xy, button.zw, .046) * (1. - smoothstep(0., .4, kept));
  over(c, vec3(.02, .05, .25), .26 * touch * blue);
  if (ring > 0.) {
    float far = length(p - press);
    float at = .07 + .5 * (1. - (1. - ring) * (1. - ring)), wide = .05 * (1. - ring) + .006;
    over(c, mix(vec3(.2, .4, .93), vec3(1.), blue), (1. - ring) * smoothstep(wide + soft, wide - soft, abs(far - at)));
  }
  // The finger's shadow on the glass runs to meet it.
  vec2 tip = press + away / 83.2 * vec2(-.87, .49) + vec2(.02, .045) + away * vec2(.0012, .0026);
  float blur = .05 + .003 * away, dark = 1. - smoothstep(.06 - .5 * blur, .06 + blur, length(p - tip - vec2(-.887, .46) * clamp(dot(p - tip, vec2(-.887, .46)), 0., 1.2)));
  over(c, vec3(.06, .03, .02), .3 * dark * smoothstep(.75, 1., reach));
  float glass = block(p, .5 * SIZE, .5 * SIZE, .11) * (1. - block(p, vec2(.507, .0), vec2(.25, .09), .05));
  o = c * glass * alpha;
}`],

  // The dark stage and the warm halo behind the bulb, exactly as the page draws them.
  halo: [FULL, `${HEAD}
in vec2 q;
uniform vec2 res, at; uniform float s, open, stacked;
vec4 over(vec4 a, vec4 b) { return a + b * (1. - a.a); }
vec4 ink(vec3 c, float a) { return vec4(c / 255. * a, a); }
void main() {
  vec2 g = (vec2(q.x, 1. - q.y) * res - at) / (s * 1254.);
  float n = clamp(length((g - vec2(.5, .83)) / vec2(.51, .255)), 0., 1.);
  float e = clamp(length((g - vec2(.5, .425)) / vec2(.87, .84)), 0., 1.);
  vec4 a = ink(vec3(210., 119., 35.), .2118) * (1. - n);
  vec4 i = ink(vec3(230., 138., 50.), .1098), j = ink(vec3(239., 132., 19.), .1686), k = ink(vec3(166., 80., 11.), .0549);
  vec4 b = e < .4 ? mix(i, j, clamp((e - .21) / .19, 0., 1.)) : e < .76 ? mix(j, k, (e - .4) / .36) : k * (1. - (e - .76) / .24);
  float side = 1. - clamp(((2. - g.x) / 3. - .62) / .12, 0., 1.), below = 1. - clamp(((g.y + .25) / 1.5 - .74) / .18, 0., 1.);
  vec4 h = over(a, b) * .8 * mix(mix(side, below, stacked), 1., open);
  // Dither: a soft dark halo shows steps on an 8-bit screen without it.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  o = vec4(vec3(10. / 255.) * (1. - h.a) + h.rgb + grain / 255. * open, 1.);
}`],

  // The live painting, screened over the halo. Wherever nothing moves, the fine
  // detail of a larger copy is laid over it.
  painting: [FULL, `${HEAD}
in vec2 q;
uniform sampler2D art, plain, fine; uniform vec2 res, at, pin; uniform float s, turn, detail;
void main() {
  vec2 v = vec2(q.x, 1. - q.y) * res - at;
  vec2 a = (pin + vec2(v.x * cos(turn) + v.y * sin(turn), v.y * cos(turn) - v.x * sin(turn)) / s) / 1254.;
  if (a.x < 0. || a.y < 0. || a.x > 1. || a.y > 1.) discard;
  float edge = clamp(a.y / .018, 0., 1.) * clamp((1. - a.y) / .022, 0., 1.);
  vec3 live = texture(art, a).rgb;
  if (detail > 0.) {
    vec3 was = texture(plain, a).rgb, off = abs(live - was);
    live += dot(texture(fine, a).rgb - was, vec3(.299, .587, .114)) * detail * (1. - smoothstep(.02, .06, max(off.r, max(off.g, off.b)))); // light and dark only: its colours differ a little
  }
  o = vec4(live * edge, 1.);
}`],

  // The world through the glass, bent near its thick edge, with the painted rim over it.
  glass: [FULL, `${HEAD}
in vec2 q;
uniform sampler2D world, sdf, rim; uniform vec2 res, at, pin; uniform float s, turn, show, crisp, flash;
float D(vec2 a) { return texture(sdf, a / 1254.).r; }
void main() {
  vec2 px = vec2(q.x, 1. - q.y) * res, v = px - at;
  vec2 a = pin + vec2(v.x * cos(turn) + v.y * sin(turn), v.y * cos(turn) - v.x * sin(turn)) / s;
  vec2 e = vec2(8., 0.), n = vec2(D(a + e) - D(a - e), D(a + e.yx) - D(a - e.yx)) / 16.;
  float d = D(a), edge = clamp(1. + d / 62., 0., 1.); edge *= edge * edge;
  vec3 w;
  for (int i = 0; i < 3; i++) { vec2 uv = (px - n * edge * 34. * min(s, 1.) * (1. + float(i - 1) * .03)) / res; w[i] = texture(world, vec2(uv.x, 1. - uv.y))[i]; }
  w = (w + vec3(1., .72, .34) * edge * .16) * (1. + flash);
  float in_ = smoothstep(.9 / s, -.9 / s, d - 3.) * show;
  vec4 r = all(lessThan(abs(a - 627.), vec2(626.))) ? texture(rim, a / 1254.) * crisp : vec4(0.);
  o = r + vec4(w * in_, in_) * (1. - r.a);
}`],

  // The pool of light on the ground under the bulb.
  pool: [FULL, `${HEAD}
in vec2 q;
uniform vec2 res, at, grow; uniform float s, light;
void main() {
  vec2 g = (vec2(q.x, 1. - q.y) * res - at) / (s * 1254.); g = (g - vec2(.5, .9801)) / grow + vec2(.5, .9801);
  float a = .4196 * max(0., 1. - length((g - vec2(.5, .97845)) / vec2(.165, .00451))), b = .302 * max(0., 1. - length((g - vec2(.5, .9801)) / vec2(.36, .02497)));
  o = (vec4(vec3(1., .882, .651) * a, a) + vec4(vec3(1., .557, .141) * b, b) * (1. - a)) * light;
}`],

  // Points of light. With a mask they pass behind the bulb.
  lights: [`#version 300 es
in vec4 p; out float v;
uniform vec2 res; uniform float dpr;
${CLIP}
void main() { gl_Position = clip(p.xy * dpr); gl_PointSize = p.z * 2. * dpr; v = p.w; }`, `${HEAD}
in float v;
uniform sampler2D sprite, sdf; uniform vec2 res, at, pin; uniform float s, turn, behind, star, amount;
void main() {
  float hide = 1.;
  if (behind > 0.) {
    vec2 k = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - at;
    vec2 a = pin + vec2(k.x * cos(turn) + k.y * sin(turn), k.y * cos(turn) - k.x * sin(turn)) / s;
    hide = smoothstep(-20., -2., texture(sdf, a / 1254.).g + length(a - clamp(a, 4., 1250.)));
  }
  if (star > 1.5) { // inside the world: light on bright walls needs a body of its own
    float r = length((gl_PointCoord - .5) * 2.), core = smoothstep(.42, .12, r), halo = exp(-r * r * 6.) * .5, a = max(core, halo) * v * amount;
    o = vec4(mix(vec3(1., .74, .30), vec3(1., .97, .88), core), 1.) * min(a, .85);
  } else if (star > 0.) {
    vec2 g = (gl_PointCoord - .5) * 2.; float r = length(g), fade = smoothstep(1., .55, r);
    float core = exp(-r * r * 22.), halo = exp(-r * r * 5.) * .34;
    float ray = (exp(-abs(g.x) * 26.) * exp(-abs(g.y) * 3.6) + exp(-abs(g.y) * 26.) * exp(-abs(g.x) * 3.6)) * .55 * v;
    o = vec4((vec3(1., .97, .86) * core + vec3(1., .80, .40) * (halo + ray)) * fade * v * hide * amount, 0.);
  } else o = texture(sprite, gl_PointCoord) * v * hide * amount;
}`],

  // Loose jacaranda petals, tumbling as they fall.
  petals: [`#version 300 es
in vec4 p; out float a; out float n;
uniform vec2 res; uniform float dpr;
${CLIP}
void main() { gl_Position = clip(p.xy * dpr); gl_PointSize = p.z * 2. * dpr; a = p.w; n = fract(p.w * 7.31); }`, `${HEAD}
in float a; in float n; uniform float amount;
void main() {
  vec2 g = (gl_PointCoord - .5) * 2.; g = vec2(g.x * cos(a) + g.y * sin(a), g.y * cos(a) - g.x * sin(a)); g.y /= .30 + .34 * abs(sin(a * 1.7));
  float k = smoothstep(1., .72, length(g - vec2(.12 * g.y * g.y, 0.))) * amount;
  o = vec4(mix(vec3(.58, .38, .86), vec3(.88, .72, .99), .5 + .5 * g.y) * (.9 + .25 * n), 1.) * k * .92;
}`],

  // The sunrise opens like a second bulb: a round window growing out of the sun.
  sunrise: [FULL, `${HEAD}
in vec2 q;
uniform sampler2D world; uniform vec2 res, at; uniform float r, w, k;
void main() {
  vec2 px = vec2(q.x, 1. - q.y) * res, v = px - at; float l = length(v), d = l - r;
  vec2 uv = (px - v / max(l, 1.) * exp(-abs(d) / w) * w * .7) / res;
  float a = smoothstep(w * .12, -w * .12, d), g = (exp(-abs(d) / w * 2.2) * .62 + exp(-abs(d) / w * .5) * .22) * k;
  o = vec4(texture(world, vec2(uv.x, 1. - uv.y)).rgb * a + vec3(1., .80, .46) * g, max(a, min(1., g * .55)));
}`],

  // The sketch that becomes an app: one screen, stretched between four corners.
  screen: [`#version 300 es
in vec2 p; out vec2 q; uniform vec2 res, corner[4];
${CLIP}
void main() { q = p; gl_Position = clip(mix(mix(corner[0], corner[1], p.x), mix(corner[3], corner[2], p.x), p.y)); }`, `${HEAD}
in vec2 q; uniform sampler2D sketch, app; uniform vec2 span; uniform vec3 ink; uniform float real, round, alpha, plain;
void main() {
  vec2 e = abs(q - .5) * span - (span * .5 - round); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - round, a = smoothstep(.8, -.8, d) * alpha;
  o = vec4(plain > 0. ? ink : mix(texture(sketch, q).rgb, texture(app, q).rgb, real), 1.) * a;
}`],
};
