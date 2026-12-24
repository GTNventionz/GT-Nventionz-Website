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
    vec2 l = (w - crewBox.xy) / crewBox.zw;
    if (l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) { vec4 v = texture(crew, vec2(l.x, 1. - l.y) * crewPart); col = v.rgb + col * (1. - v.a); }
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

  // A cut-out figure or object. `p` is a point of its bent grid, 0..1 of its picture.
  figure: [`#version 300 es
in vec2 p; in vec2 uv; out vec2 q; out vec2 rest;
uniform vec2 res, c, at, box, cam, f; uniform float s, dolly, d;
${CLIP}
void main() {
  q = uv; rest = p;
  vec2 w = at + (p - .5) * box;
  w += cam * (d - .35) + (w - f) * dolly * d;
  gl_Position = clip(c + w * s);
}`, `${HEAD}
in vec2 q; in vec2 rest;
uniform sampler2D tex, face; uniform vec3 tint; uniform float alpha, soften, shadow;
// Up to three heads, painted large on a sheet of their own (\`face\`). A rectangle is
// x, y, width, height: \`At\` on the figure's picture, \`Cell\` on the sheet, both 0..1.
uniform int heads;
uniform vec4 headAt[3], headCell[3], lipsAt[3], closedCell[3], openCell[3], eyesAt[3], shutCell[3];
uniform vec4 bite[3]; // the line the upper lip rests on, from the back of the mouth to the front, 0..1 of lipsAt
uniform vec4 gape[3]; // how far the painted mouth is open, where along that line, how far below it the chin is (in heights of lipsAt), its width over its height
uniform vec4 mood[3]; // closed, open, jaw, lid
uniform vec3 swing[3]; // how far the painted chin has moved from where it rests, 0..1 of lipsAt; how much thinner its lower lip is at rest
uniform vec2 rim[3]; // how softly a head blends in at its left and right edges
float edge(vec2 l, vec4 soft) { vec2 a = smoothstep(vec2(0.), soft.xy, l), b = smoothstep(vec2(0.), soft.zw, 1. - l); return a.x * a.y * b.x * b.y; }
// The sharpness to read a cell at comes from the figure's own size on the screen, never from the bent mouth.
vec4 take(vec4 cell, vec4 at, vec2 l, vec2 dx, vec2 dy) { vec2 k = cell.zw / at.zw; return textureGrad(face, cell.xy + clamp(l, .004, .996) * cell.zw, dx * k, dy * k); }
// Close the painted open mouth down to \`jaw\`. The lower lip comes up to the upper one,
// and the chin swings back up and forward with it, to where it rests. The hinge at the
// back of the jaw and the collar below stay where they are.
vec2 chew(vec2 l, vec4 line, vec4 g, vec3 swing, float back, float jaw) {
  vec2 k = vec2(g.w, 1.), a = line.xy * k, u = line.zw * k - a, p = l * k - a; float size = length(u); u /= size;
  vec2 down = vec2(-u.y, u.x) * sign(u.x); float along = clamp(dot(p, u) / size, 0., 1.), deep = dot(p, down);
  if (deep <= 0.) return l;
  float open = smoothstep(0., g.y, along), tall = g.x * open, now = tall * jaw;
  float shut = 1. - jaw * smoothstep(0., back, u.x > 0. ? l.x : 1. - l.x), chin = g.z - shut * swing.y;
  float held = 1. - smoothstep(chin, chin + 2.2 * swing.y + .02, deep); // it lets go below the chin
  vec2 turn = shut * swing.xy * k * held;
  float lip = deep < now ? deep / max(jaw, .04) - deep : tall - now;
  const float LIP = .2;
  lip += (1. - jaw) * swing.z * LIP * open * smoothstep(now, now + LIP * (1. - swing.z), deep) * (1. - smoothstep(now + LIP, now + 3.5 * LIP, deep));
  float side = min(1., deep / max(now, mix(.2, .04, open)));
  return l + (down * mix(lip, turn.y, smoothstep(now, now + max(.1, (chin - now) * .7), deep)) + vec2(turn.x * side, 0.)) / k;
}
void main() {
  if (shadow > 0.) { float r = length((rest - .5) * 2.); o = vec4(vec3(.227, .102, .031), 1.) * pow(max(0., 1. - r), 1.4) * shadow * alpha; return; }
  vec4 v = texture(tex, q, soften); vec2 dx = dFdx(q), dy = dFdy(q);
  for (int i = 0; i < heads; i++) {
    vec2 l = (q - headAt[i].xy) / headAt[i].zw;
    if (l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) v = mix(v, take(headCell[i], headAt[i], l, dx, dy), edge(l, vec4(rim[i].x, .06, rim[i].y, .1)));
  }
  // Every head first: one person's can lie over the edge of another's face.
  for (int i = 0; i < heads; i++) {
    vec2 l = (q - lipsAt[i].xy) / lipsAt[i].zw;
    if (l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) {
      // It melts into the cheek as far as the corner of the mouth; in front there is only air.
      bool right = bite[i].z > bite[i].x; float back = right ? bite[i].x : 1. - bite[i].x;
      float m = edge(l, right ? vec4(back, .035, .04, .12) : vec4(.04, .035, back, .12));
      if (mood[i].y < .999) v = mix(v, take(closedCell[i], lipsAt[i], l, dx, dy), m * mood[i].x / max(.001, 1. - mood[i].y));
      if (mood[i].y > .001) v = mix(v, take(openCell[i], lipsAt[i], chew(l, bite[i], gape[i], swing[i], back, mood[i].z), dx, dy), m * mood[i].y);
    }
    l = (q - eyesAt[i].xy) / eyesAt[i].zw;
    // The lid comes down over the eye from above.
    if (mood[i].w > .001 && l.x > 0. && l.y > 0. && l.x < 1. && l.y < 1.) v = mix(v, take(shutCell[i], eyesAt[i], l, dx, dy), edge(l, vec4(.14)) * smoothstep(l.y - .1, l.y + .1, mood[i].w * 1.24 - .12));
  }
  o = vec4(v.rgb * tint, v.a) * alpha;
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
