/**
 * Two passes. The first paints the world at one pixel per character cell:
 * colour, how much ink the cell gets, and which family of characters suits it.
 * The second picks the characters and draws them sharp at device resolution.
 */

export const QUAD_VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Colours, noise, the hour of the night, the sky and the mountains. */
export const COMMON = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uGrid;
uniform float uAspect, uZoom, uTime, uStep, uIntro, uWind, uSpread, uMoon, uGroundY;
uniform float uLift;    // how far a text card has pushed the picture up
uniform vec2 uCam;      // world position of the middle of the screen, on the trail
uniform vec2 uHead;     // the @, in screen units
uniform vec4 uMeteor[4]; // x, y, age, length

layout(location = 0) out vec4 outInk;   // rgb colour, a ink
layout(location = 1) out vec4 outKind;  // r family, g direction or character

const float RAMP = 0.0, DASH = 1.0, DOT = 2.0, STROKE = 3.0;
// directions for STROKE
const float FLAT = 0.0, RISE = 1.0, UP = 2.0, FALL = 3.0;

vec3 col; float ink; float fam; float arg;

float h1(float n) { n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(h1(i + 71.0), h1(i + 72.0), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; }
  return s / 0.9375;
}
float fbm1(float x) { return n1(x) * 0.55 + n1(x * 2.3 + 9.0) * 0.28 + n1(x * 5.1 + 4.0) * 0.17; }
float luma(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); }
float sat(float v) { return clamp(v, 0.0, 1.0); }
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return max(d.x, d.y); }

void put(vec3 c, float k, float f, float a) { col = c; ink = k; fam = f; arg = a; }
void lay(vec3 c, float k, float f, float a, float o) {
  col = mix(col, c, o); ink = mix(ink, k, o);
  if (o > 0.5) { fam = f; arg = a; }
}

// ---------- the hour ----------
float dusk, storm, dawn, high;
vec3 zenith, horizon, hazeCol, moonCol;

void hour() {
  dusk = 1.0 - smoothstep(0.2, 1.9, uStep);
  storm = smoothstep(3.3, 3.9, uStep) * (1.0 - smoothstep(3.99, 4.26, uStep));
  dawn = smoothstep(5.15, 6.0, uStep);
  high = smoothstep(2.6, 3.7, uStep);
  zenith = mix(vec3(0.030, 0.045, 0.150), vec3(0.085, 0.070, 0.250), dusk);
  horizon = mix(vec3(0.060, 0.170, 0.290), vec3(0.860, 0.390, 0.300), dusk);
  zenith = mix(zenith, vec3(0.130, 0.170, 0.230), storm);
  horizon = mix(horizon, vec3(0.300, 0.370, 0.440), storm);
  zenith = mix(zenith, vec3(0.170, 0.330, 0.640), dawn);
  horizon = mix(horizon, vec3(1.000, 0.700, 0.400), dawn);
  hazeCol = mix(vec3(0.080, 0.170, 0.270), vec3(0.420, 0.210, 0.360), dusk);
  hazeCol = mix(hazeCol, vec3(0.260, 0.320, 0.390), storm);
  hazeCol = mix(hazeCol, vec3(0.900, 0.540, 0.540), dawn);
  moonCol = mix(vec3(0.700, 0.800, 1.000), vec3(1.000, 0.740, 0.500), dawn);
}

// ---------- sky ----------
void sky(vec2 P, float hz) {
  float up = sat((P.y - hz) / (uZoom - hz));
  vec3 mid = mix(mix(vec3(0.045, 0.100, 0.240), vec3(0.400, 0.170, 0.400), dusk), vec3(0.860, 0.470, 0.540), dawn);
  mid = mix(mid, vec3(0.210, 0.260, 0.330), storm);
  vec3 c = mix(horizon, mid, smoothstep(0.0, 0.28, up));
  c = mix(c, zenith, smoothstep(0.2, 0.95, up));

  // long thin cloud, brushed sideways
  vec2 q = vec2(P.x + uCam.x * 0.02 + uTime * 0.004, P.y);
  float band = fbm(vec2(q.x * 2.2, q.y * 11.0) + vec2(0.0, 7.0));
  float wisp = smoothstep(0.50, 0.85, band) * (1.0 - smoothstep(0.35, 0.95, up));
  vec3 wispCol = mix(mix(vec3(0.120, 0.200, 0.340), vec3(1.000, 0.520, 0.380), dusk), vec3(1.000, 0.840, 0.680), dawn);
  c = mix(c, wispCol, wisp * mix(0.55, 0.85, dawn));
  float grain = n2(gl_FragCoord.xy * vec2(0.21, 0.63) + vec2(uTime * 0.25, 0.0));
  put(c, 0.13 + 0.17 * grain + 0.35 * wisp, DASH, 0.0);

  float dark = (1.0 - dawn) * (1.0 - storm) * smoothstep(0.02, 0.4, up) * mix(1.0, 0.65, dusk);

  // the Milky Way, brightest from high camp
  float way = smoothstep(4.0, 4.9, uStep) * (1.0 - smoothstep(5.2, 5.7, uStep));
  if (way > 0.0) {
    vec2 m = mat2(0.80, 0.60, -0.60, 0.80) * (P - vec2(0.1 * uSpread, 0.72 * uZoom));
    float w = exp(-m.y * m.y * 38.0) * (0.45 + 0.9 * fbm(m * vec2(3.0, 7.0)));
    float lane = smoothstep(0.42, 0.7, fbm(m * vec2(4.0, 12.0) + 20.0)) * exp(-m.y * m.y * 160.0);
    w = max(0.0, w - lane * 0.7) * way;
    col += w * mix(vec3(0.20, 0.28, 0.55), vec3(0.62, 0.42, 0.52), sat(w * 1.1));
    if (w > 0.16) { fam = DOT; ink = 0.2 + 0.75 * w * h2(gl_FragCoord.xy); }
    dark *= 1.0 + 2.5 * w;
  }

  float s = h2(gl_FragCoord.xy + 17.0);
  float rare = 1.0 - 0.018 * dark;
  if (s > rare) {
    float size = h2(gl_FragCoord.yx + 3.0);
    float tw = 0.65 + 0.35 * sin(uTime * (0.7 + 2.0 * size) + s * 900.0);
    vec3 tint = mix(vec3(0.70, 0.80, 1.00), vec3(1.00, 0.86, 0.68), step(0.7, h2(gl_FragCoord.xy + 5.0)));
    put(mix(c, tint, tw * (0.35 + 0.65 * size)), 0.25 + 0.75 * size * size * tw, DOT, 0.0);
  }

  // moon, with tonight's real phase
  vec2 mp = vec2(mix(-0.55, 0.40, smoothstep(0.0, 5.4, uStep)) * uSpread, (0.80 - 0.18 * smoothstep(4.6, 5.8, uStep)) * uZoom);
  mp.y = min(mp.y, uZoom - uLift * 0.62 - 0.17 * step(0.001, uLift));
  float r = 0.062, d = length(P - mp), shown = (1.0 - 0.92 * storm) * (1.0 - 0.75 * dawn);
  col += moonCol * (0.42 * exp(-max(0.0, d - r) * 7.0) + 0.10 * exp(-d * 2.2)) * shown * (0.35 + 0.65 * abs(sin(3.14159 * uMoon)));
  if (d < r) {
    vec2 k = (P - mp) / r;
    float edge = cos(6.28318 * uMoon) * sqrt(max(0.0, 1.0 - k.y * k.y));
    float litSide = uMoon < 0.5 ? smoothstep(-0.12, 0.12, k.x - edge) : smoothstep(-0.12, 0.12, -edge - k.x);
    float seas = 0.42 + 0.50 * smoothstep(0.34, 0.62, fbm(k * 1.9 + 4.0)) + 0.06 * n2(k * 9.0);
    float b = mix(0.13, seas, litSide) * shown;
    lay(mix(vec3(0.16, 0.20, 0.32), vec3(1.00, 0.95, 0.82), b), 0.25 + 0.75 * b, RAMP, 0.0, shown);
  }

  for (int i = 0; i < 4; i++) {
    vec4 m = uMeteor[i];
    if (m.z < 0.0) continue;
    vec2 dir = normalize(vec2(1.0, -0.42)), a = vec2((m.x - 0.5) * uAspect, m.y) * uZoom + dir * m.z * 0.9;
    vec2 v = P - a; float along = -dot(v, dir), off = abs(dot(v, vec2(-dir.y, dir.x)));
    float t = step(0.0, along) * (1.0 - smoothstep(0.0, m.w, along)) * smoothstep(0.009, 0.0, off) * (1.0 - smoothstep(0.5, 0.9, m.z));
    if (t > 0.05) put(mix(col, vec3(1.0, 0.95, 0.85), t), 0.3 + 0.7 * t, STROKE, FALL);
  }

  // sunrise
  if (dawn > 0.0) {
    vec2 sp = vec2(uHead.x + 0.17 * uSpread, hz + mix(-0.05, 0.155, smoothstep(5.35, 6.0, uStep)));
    vec2 v = P - sp; float sd = length(v), an = atan(v.y, v.x);
    float ray = pow(n1(an * 9.0 + uTime * 0.05) * n1(an * 23.0 - uTime * 0.03 + 40.0), 1.2);
    col = mix(col, vec3(1.00, 0.60, 0.34), dawn * sat(1.05 * exp(-sd * 3.4)));
    col = mix(col, vec3(1.00, 0.86, 0.56), dawn * sat(1.1 * exp(-sd * 8.0)));
    col = mix(col, vec3(1.00, 0.74, 0.50), dawn * sat(1.25 * ray * exp(-sd * 1.7)));
    ink = max(ink, dawn * (0.95 * exp(-sd * 3.0) + 0.5 * ray * exp(-sd * 1.4)));
    if (ray * exp(-sd * 1.2) > 0.16 && sd < 1.1) { fam = STROKE; float k = mod(an + 0.3927, 3.14159) / 0.7854; arg = floor(k); }
    if (sd < 0.052) put(mix(col, vec3(1.0, 0.97, 0.84), dawn), 1.0, RAMP, 0.0);
  }
}

// ---------- the far wall of the Himalaya ----------
const vec3 PEAK[13] = vec3[13]( // x, height, slope; from the back to the front
  vec3(0.06, 0.47, 1.05), vec3(0.64, 0.40, 0.88), vec3(-0.28, 0.375, 0.92), vec3(1.36, 0.38, 0.80), vec3(2.10, 0.37, 0.75),
  vec3(-0.92, 0.35, 0.74), vec3(-1.36, 0.30, 0.66), vec3(0.34, 0.315, 0.86), vec3(1.72, 0.30, 0.70),
  vec3(-0.60, 0.245, 0.80), vec3(0.98, 0.265, 0.78), vec3(-0.08, 0.205, 0.80), vec3(0.50, 0.175, 0.62));

void peaks(vec2 P, float base) {
  vec2 q = vec2(P.x + uCam.x * 0.035 + 0.02, P.y - base);
  float depth = -1.0, back = 0.0; vec3 pk = PEAK[0];
  for (int i = 0; i < 13; i++) {
    float seed = PEAK[i].x * 17.0, d = abs(q.x - PEAK[i].x);
    float h = PEAK[i].y - d * PEAK[i].z * (1.0 - 0.30 * smoothstep(0.0, 0.5, d));
    h += (fbm1(q.x * 12.0 + seed) - 0.5) * 0.060 * smoothstep(0.0, 0.05, d) + (n1(q.x * 50.0 + seed) - 0.5) * 0.016;
    if (q.y < h) { depth = h - q.y; pk = PEAK[i]; back = 1.0 - float(i) / 12.0; }
  }
  if (depth < 0.0) return;
  float fallen = max(0.0, pk.y - q.y);
  float spine = pk.x + (fbm1(q.y * 13.0 + pk.x * 7.0) - 0.5) * 0.15;
  float side = q.x - spine;
  // gullies fan out from each summit
  float u = side / (fallen * 0.75 + 0.05);
  float gully = n2(vec2(u * 4.5 + pk.x * 31.0, fallen * 5.0));
  float fine = n2(vec2(u * 13.0 + pk.x * 13.0, fallen * 19.0));
  float face = 1.0 - smoothstep(-0.018, 0.018, side);
  if (dawn > 0.5) face = 1.0 - face;
  float light = sat(0.10 + 0.46 * face + (gully - 0.5) * 0.62 + (fine - 0.5) * 0.42);
  light *= 0.80 + 0.35 * smoothstep(0.02, 0.36, q.y);
  float snow = smoothstep(0.03, 0.12, 0.33 - fallen * 0.85 + (gully - 0.45) * 0.55 + (fine - 0.5) * 0.2);
  vec3 rock = mix(vec3(0.050, 0.075, 0.170), vec3(0.200, 0.250, 0.420), light);
  vec3 ice = mix(vec3(0.090, 0.150, 0.350), vec3(0.660, 0.780, 0.960), light);
  // last and first light on the tops
  float glow = max(dusk * 0.9 * smoothstep(0.10, 0.45, q.y), dawn * smoothstep(-0.02, 0.25, q.y));
  vec3 warm = mix(vec3(1.000, 0.480, 0.400), vec3(1.000, 0.640, 0.430), dawn);
  ice = mix(ice, warm * (0.30 + 0.85 * light), glow * 0.85);
  rock = mix(rock, warm * (0.16 + 0.40 * light), glow * 0.6);
  ice = mix(ice, mix(vec3(0.300, 0.250, 0.500), vec3(1.000, 0.760, 0.560), light), dawn * 0.75);
  rock = mix(rock, mix(vec3(0.200, 0.160, 0.360), vec3(0.720, 0.420, 0.400), light), dawn * 0.75);
  vec3 c = mix(rock, ice, snow);
  float haze = sat(smoothstep(0.26, -0.02, q.y) * 0.85 + 0.16 * back);
  c = mix(c, hazeCol, max(haze, 0.75 * storm));
  float k = mix(0.22 + 0.45 * light, 0.32 + 0.68 * light, snow) * (1.0 - 0.55 * haze);
  bool lean = light < 0.52 || snow < 0.5;
  put(c, k, lean ? STROKE : RAMP, side < 0.0 ? RISE : FALL);
  if (depth < 0.012) { ink = max(ink, 0.7); col *= 1.12; fam = STROKE; arg = side < 0.0 ? RISE : FALL; }
}

// ---------- wooded ridges between the peaks and the trail ----------
void ridge(vec2 P, float par, float base, float amp, float seed, vec3 tone, float hazy) {
  float x = P.x + uCam.x * par + seed;
  float h = base + amp * (fbm1(x * 1.9) - 0.5) * 2.0;
  float tx = x * 34.0, id = floor(tx), t = fract(tx) - 0.5;
  float bare = smoothstep(3.0, 4.2, uStep);
  h += (0.5 - abs(t)) * 0.055 * h1(id + seed) * (1.0 - bare) * (0.5 + 1.2 * par);
  float d = h - P.y;
  if (d < 0.0) return;
  float tier = fract(d * 26.0 + h1(id) * 3.0);
  float leaf = 0.55 + 0.45 * n2(vec2(tx * 1.6, P.y * 60.0));
  vec3 c = tone * (0.7 + 0.9 * leaf * (1.0 - 0.6 * tier));
  c += moonCol * 0.10 * smoothstep(0.03, 0.0, d) * (1.0 - storm);
  float s = high * smoothstep(0.35, 0.7, fbm(vec2(x * 9.0, P.y * 14.0)));
  c = mix(c, mix(vec3(0.26, 0.36, 0.58), vec3(1.0, 0.76, 0.66), dawn), s * 0.7);
  c = mix(c, hazeCol, sat(hazy * smoothstep(0.0, 0.22, d) + 0.6 * storm));
  put(c, 0.20 + 0.36 * leaf * (1.0 - tier) + 0.25 * s, STROKE, t < 0.0 ? RISE : FALL);
}

// ---------- weather ----------
void weather(vec2 P) {
  float amount = smoothstep(2.2, 3.0, uStep) * 0.62 + storm * 1.7;
  vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid;
  amount *= 1.0 - smoothstep(4.95, 5.6, uStep);
  if (storm > 0.0) {
    vec2 gust = vec2(P.x * 0.94 + P.y * 0.34, P.y * 0.94 - P.x * 0.34);
    float f = fbm(gust * vec2(1.5, 5.5) + vec2(uTime * 0.75, uTime * 0.10) + 3.0 * n2(gust * 2.0 + uTime * 0.12));
    float clear = smoothstep(0.05, 0.42, length((P - uHead - vec2(0.03, 0.05)) * vec2(0.75, 1.15)));
    float fog = storm * smoothstep(0.30, 0.72, f) * mix(0.12, 1.0, clear);
    vec3 fc = mix(vec3(0.120, 0.190, 0.300), vec3(0.620, 0.730, 0.860), smoothstep(0.35, 0.80, f));
    fc = mix(fc, vec3(1.00, 0.74, 0.44), 0.55 * exp(-dot(P - uHead, P - uHead) * 9.0));
    col = mix(col, fc, fog * 0.86);
    ink = mix(ink, 0.16 + 0.62 * smoothstep(0.35, 0.8, f), fog);
    if (fog > 0.30) { fam = f > 0.66 ? RAMP : STROKE; arg = f > 0.52 ? RISE : FLAT; if (fam == RAMP) ink *= 0.62; }
  }
  if (amount <= 0.0) return;
  for (int i = 0; i < 5; i++) {
    float z = float(i) / 4.0, dens = mix(26.0, 9.0, z);
    vec2 fall = vec2((0.05 + 0.10 * uWind + 1.15 * storm) * (0.5 + z), 0.10 + 0.13 * z + 0.42 * storm);
    vec2 q = P + vec2(uCam.x * (0.3 + 0.7 * z), uCam.y) + fall * uTime * vec2(1.0, 1.0);
    q.x += 0.02 * sin(uTime * 0.9 + q.y * 7.0 + z * 9.0);
    vec2 g = floor(q * dens), f = fract(q * dens) - 0.5;
    float s = h2(g + z * 57.0);
    if (s > amount * 0.42) continue;
    vec2 o = (vec2(h2(g + 1.7), h2(g + 8.3)) - 0.5) * 0.7;
    vec2 v = abs(f - o) / dens / cell;
    float tail = storm > 0.05 ? mix(0.5, 2.6, storm * z) : 0.5;
    if (storm > 0.05) { vec2 r = (f - o) / dens / cell; v = abs(vec2(r.x, r.y - r.x * 0.34)); }
    if (v.x > tail || v.y > 0.5) continue;
    float b = 0.40 + 0.60 * z, near = exp(-dot(P - uHead, P - uHead) * 14.0);
    lay(mix(vec3(0.80, 0.90, 1.00), vec3(1.00, 0.84, 0.56), near), 0.22 + 0.70 * b, storm > 0.3 ? STROKE : DOT, storm > 0.3 ? (z > 0.4 ? RISE : FLAT) : 0.0, b);
  }
}

const vec3 FLAG[5] = vec3[5](vec3(0.20, 0.46, 0.96), vec3(0.95, 0.95, 0.98), vec3(0.93, 0.24, 0.26), vec3(0.22, 0.74, 0.42), vec3(1.00, 0.80, 0.24));

/** Hand over the finished cell. */
void type() {
  col = max(col, 0.0);
  col /= max(1.0, max(col.r, max(col.g, col.b)));
  outInk = vec4(col, sat(ink));
  outKind = vec4(fam / 8.0, arg / 32.0, 0.0, 1.0);
}
`;

export const SCENE_FRAG = COMMON + `
uniform float uBuilt, uMark;
uniform sampler2D uLabels;
uniform vec2 uSlot[6];  // where the tree's branches end
uniform vec3 uLamp[6];  // and the colour of the lamp on each
uniform int uBranches, uHot;
uniform float uWarm;

// Must match groundHeight() in path.ts.
float ground(float x) {
  return 0.15 * x - 0.16 * x * exp(-0.8 * x * x) + 0.045 * sin(x * 1.7 + 0.5) + 0.014 * sin(x * 4.3 + 1.0)
    + 0.42 * smoothstep(12.2, 14.0, x) - 1.1 * max(0.0, x - 14.34);
}

// ---------- 0 · Kathmandu at dusk ----------
float label(vec2 p, vec2 at, vec2 size, float row) {
  vec2 k = (p - at) / size + 0.5;
  if (k.x < 0.0 || k.x > 1.0 || k.y < 0.0 || k.y > 1.0) return 0.0;
  return texture(uLabels, vec2(k.x, (row + 1.0 - k.y) * 0.25)).r;
}

void valley(vec2 P) {
  float near = 1.0 - smoothstep(0.55, 1.5, uStep);
  if (near <= 0.0) return;
  float par = uCam.x * 0.45, sink = uStep * 0.16;
  float yt = (uAspect < 0.95 ? 0.585 : 0.515) * uZoom - sink + 0.012 * sin(P.x * 3.0), yb = (uAspect < 0.95 ? 0.25 : 0.16) * uZoom - sink;
  if (P.y > yt) return;
  float v = sat((yt - P.y) / (yt - yb));
  vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid;
  vec2 id = vec2(floor((P.x + par) / cell.x + 0.5), floor((P.y + sink) / cell.y + 0.5));
  float x = (P.x + par), u = x / (0.16 + 0.85 * v);
  vec3 floorCol = mix(mix(hazeCol, vec3(0.30, 0.16, 0.30), 0.3), vec3(0.045, 0.050, 0.135), smoothstep(0.0, 0.42, v));
  float dz = 1.0 / (0.12 + v);
  float blocks = fbm(vec2(u * 7.0, dz * 3.0));
  float road = smoothstep(0.90, 0.99, abs(cos(u * 7.0 + 0.6 * sin(dz * 1.3)))) + smoothstep(0.93, 1.0, abs(cos(dz * 2.4 + 0.7 * sin(u * 2.0))));
  float s = h2(id + 41.0), dist = length(vec2(x, (P.y - uHead.y) * 1.6));
  float on = smoothstep(0.0, 0.16, uIntro * 2.1 - dist - 0.35 * h2(id + 9.0));

  // the name, in brighter windows than the rest of the city
  bool tall = uAspect < 0.95;
  float name, box0;
  vec2 lp = vec2(P.x + par, P.y + sink);
  if (tall) {
    vec2 size = vec2(uAspect * uZoom * 0.88, uZoom * 0.092);
    float c0 = 0.500 * uZoom;
    name = max(label(lp, vec2(0.0, c0 + size.y * 0.62), size * vec2(0.90, 1.0), 1.0), label(lp, vec2(0.0, c0 - size.y * 0.62), size * vec2(0.96, 1.0), 2.0));
    box0 = max(abs(lp.x) - size.x * 0.5, abs(lp.y - c0) - size.y * 1.15);
  } else {
    vec2 size = vec2(min(1.16, uAspect * 0.70), 0.0); size.y = size.x * 0.115;
    float c0 = 0.42;
    name = label(lp, vec2(0.0, c0), size, 0.0);
    box0 = max(abs(lp.x) - size.x * 0.5, abs(lp.y - c0) - size.y * 0.5);
  }
  float calm = smoothstep(0.035, 0.0, box0);

  float chance = mix(0.10, 0.44, blocks) * mix(1.15, 0.55, v) + 0.55 * road;
  chance *= mix(1.0, 0.10, calm) * (1.0 - smoothstep(1.0, 1.9, abs(x)));
  float lamp = step(1.0 - chance, s) * on;
  float tw = 0.78 + 0.22 * sin(uTime * (0.8 + 2.4 * h2(id)) + s * 60.0);
  vec3 warm = mix(vec3(1.000, 0.640, 0.250), vec3(1.000, 0.880, 0.640), h2(id + 3.0));
  if (h2(id + 23.0) > 0.93) warm = vec3(0.450, 0.900, 0.880);
  if (h2(id + 27.0) > 0.96) warm = vec3(1.000, 0.360, 0.330);
  vec3 c = floorCol + vec3(0.42, 0.20, 0.07) * (0.55 * road + 0.75 * blocks * blocks) * on * mix(0.8, 0.45, v) * (1.0 - 0.75 * calm);
  float k = 0.12 + 0.16 * n2(id * vec2(0.3, 0.9));
  put(c, k, DASH, 0.0);
  if (lamp > 0.0) {
    float b = (0.35 + 0.65 * h2(id + 77.0)) * tw * lamp;
    put(mix(c, warm, b), 0.25 + 0.6 * b, DOT, 0.0);
  }
  if (name > 0.42) {
    float b = (1.0 - smoothstep(0.35, 0.8, uStep)) * smoothstep(0.0, 0.2, uIntro * 1.7 - 0.55 - 0.75 * h2(id + 5.0)) * (0.86 + 0.14 * tw);
    lay(mix(vec3(0.95, 0.55, 0.20), vec3(1.00, 0.93, 0.72), 0.35 + 0.65 * h2(id + 8.0)), 0.82 + 0.18 * h2(id + 6.0), RAMP, 0.0, b);
  }
  col = mix(col, hazeCol * 0.6, (1.0 - near));
  ink *= near;
}

void rooftops(vec2 P) {
  float x = P.x + uCam.x * 0.8;
  if (x > 2.2) return;
  float base = uGroundY - 0.03 - uStep * 0.05;
  float w = 0.105, id = floor(x / w), f = fract(x / w);
  float h = base + 0.015 + 0.075 * h1(id + 3.0) * smoothstep(2.1, 1.2, abs(x));
  float on = smoothstep(0.0, 0.3, uIntro * 2.0 - 0.4 - h1(id));

  // stupa
  float sc = mix(0.36, 1.0, uSpread), apart = uSpread * mix(1.16, 1.0, uSpread);
  vec2 s = vec2(x + 0.735 * apart, P.y - base - 0.03) / sc;
  float dome = length(s * vec2(1.0, 1.22)) - 0.112;
  float inside = 1.0;
  if (s.y > 0.0 && dome < 0.0) {
    float b = 0.32 + 0.50 * sat(0.6 - s.x * 3.6) + 0.20 * exp(-s.y * 16.0) * on;
    put(mix(vec3(0.20, 0.17, 0.36), vec3(1.0, 0.90, 0.78), b), 0.30 + 0.62 * b, abs(dome) < 0.012 ? STROKE : RAMP, s.x < -0.05 ? RISE : s.x > 0.05 ? FALL : FLAT);
  } else if (box(s - vec2(0.0, 0.108), vec2(0.031, 0.021)) < 0.0) {
    bool eye = abs(s.y - 0.110) < 0.007 && abs(abs(s.x) - 0.015) < 0.009;
    put(eye ? vec3(0.10, 0.16, 0.42) : vec3(1.00, 0.76, 0.30) * (0.5 + 0.5 * on), 0.85, RAMP, 0.0);
  } else if (s.y > 0.128 && s.y < 0.228 && abs(s.x) < 0.027 * (1.0 - (s.y - 0.128) / 0.112)) {
    float ring = step(0.4, fract(s.y * 80.0));
    put(vec3(1.00, 0.72, 0.26) * (0.45 + 0.3 * ring + 0.25 * on), 0.55 + 0.4 * ring, DASH, 0.0);
  } else inside = 0.0;

  // three-tiered temple
  vec2 t = vec2(x - 0.745 * apart, P.y - base - 0.02) / sc;
  if (inside < 0.5) {
    for (int i = 0; i < 3; i++) {
      float fi = float(i), y0 = 0.055 + 0.066 * fi, rw = 0.125 - 0.032 * fi;
      float ry = t.y - y0;
      if (ry > 0.0 && ry < 0.036 && abs(t.x) < rw * (1.0 - ry / 0.036 * 0.62)) {
        float b = 0.5 + 0.5 * step(0.5, fract(ry * 85.0));
        put(mix(vec3(0.30, 0.10, 0.14), vec3(0.86, 0.36, 0.22), 0.35 * b + 0.45 * on * exp(-ry * 60.0)), 0.40 + 0.35 * b, abs(t.x) > rw * (1.0 - ry / 0.036 * 0.62) - 0.012 ? STROKE : DASH, t.x < 0.0 ? RISE : FALL);
      } else if (ry <= 0.0 && ry > -0.032 && abs(t.x) < rw * 0.52) {
        float bay = step(0.45, fract(t.x * 42.0 + 0.25));
        put(mix(vec3(0.16, 0.07, 0.12), vec3(1.00, 0.66, 0.26), bay * on * 0.95), 0.30 + 0.55 * bay * on, STROKE, UP);
      }
    }
    if (abs(t.x) < 0.006 && t.y > 0.22 && t.y < 0.262) put(vec3(1.0, 0.82, 0.40), 0.9, STROKE, UP);
  }

  if (P.y < h) {
    float d = h - P.y;
    vec3 wall = mix(vec3(0.075, 0.060, 0.150), vec3(0.150, 0.095, 0.185), h1(id + 8.0));
    vec2 g = vec2(f * 4.0, d / 0.030), gi = floor(g), gf = fract(g);
    bool win = gf.x > 0.25 && gf.x < 0.8 && gf.y > 0.3 && gf.y < 0.85 && f > 0.06 && f < 0.94;
    float lit = win ? step(0.58, h2(vec2(id * 5.0 + gi.x, gi.y))) * on : 0.0;
    put(wall, 0.22 + 0.10 * h1(id), f < 0.08 ? STROKE : DASH, UP);
    if (win) put(mix(vec3(0.05, 0.06, 0.14), vec3(1.0, 0.72, 0.34), lit * (0.75 + 0.25 * h2(gi + id))), 0.25 + 0.65 * lit, RAMP, 0.0);
    if (d < 0.010) put(wall * 1.9 + 0.05 * moonCol, 0.55, STROKE, FLAT);
  }
}

// ---------- the trail itself ----------
void trail(vec2 w, vec2 P) {
  float g = ground(w.x) + 0.006 * (n1(w.x * 30.0) - 0.5);
  float d = g - w.y;
  float snow = smoothstep(2.4, 3.5, uStep);
  float blade = 0.030 * h1(floor(w.x * 120.0)) * (1.0 - snow) * (0.55 + 0.45 * n1(w.x * 7.0));
  float lean = uWind * 0.5 + 0.35 * sin(uTime * 1.3 + w.x * 9.0);
  if (d < 0.0 && d > -blade) put(mix(vec3(0.10, 0.20, 0.20), vec3(0.42, 0.60, 0.34), h1(floor(w.x * 120.0) + 4.0)) * mix(0.55, 1.0, dusk), 0.55, STROKE, lean > 0.25 ? RISE : lean < -0.25 ? FALL : UP);
  if (d < 0.0) return;
  float tex = fbm(vec2(w.x * 11.0, d * 26.0));
  float stone = smoothstep(0.55, 0.75, n2(vec2(w.x * 19.0, d * 34.0)));
  vec3 earth = mix(vec3(0.050, 0.070, 0.110), vec3(0.180, 0.190, 0.200), tex) + stone * vec3(0.10, 0.10, 0.13);
  earth = mix(earth, vec3(0.13, 0.08, 0.15) + 0.16 * tex, dusk * 0.6);
  vec3 drift = mix(vec3(0.150, 0.230, 0.420), vec3(0.720, 0.830, 1.000), sat(0.15 + 0.9 * tex - d * 1.8));
  drift = mix(drift, mix(vec3(0.42, 0.34, 0.60), vec3(1.00, 0.80, 0.66), sat(1.2 * tex + 0.10 - d * 2.0)), dawn);
  vec3 c = mix(earth, drift, snow);
  float k = mix(0.18 + 0.35 * tex + 0.2 * stone, 0.25 + 0.6 * tex, snow) * (1.0 - 0.5 * sat(d * 3.0));
  // worn path along the crest
  float path = smoothstep(0.034, 0.022, d);
  vec3 pc = mix(mix(vec3(0.300, 0.230, 0.240), vec3(0.560, 0.430, 0.350), n2(w * vec2(44.0, 90.0))), drift * 1.15, snow * 0.8);
  c = mix(c, pc, path); k = mix(k, 0.45 + 0.3 * n2(w * vec2(60.0, 120.0)), path);
  c *= 1.0 - 0.55 * sat(d * 2.4) * (1.0 - 0.5 * dawn);
  put(c, k, path > 0.5 ? DASH : stone > 0.5 ? RAMP : d < 0.10 && tex > 0.45 ? RAMP : DASH, 0.0);
  if (path < 0.5 && stone < 0.2 && h2(floor(gl_FragCoord.xy) + 2.0) > 0.86) { fam = STROKE; arg = floor(4.0 * h2(gl_FragCoord.yx)); }
}

// ---------- 1 · prayer flags and the stone ----------
const int STRINGS = 6;
const vec4 STRING[6] = vec4[6]( // x and height above the trail, at both ends
  vec4(1.40, 0.22, 1.98, 0.46), vec4(1.98, 0.46, 2.94, 0.42), vec4(2.94, 0.42, 3.60, 0.20), vec4(1.60, 0.16, 2.94, 0.41),
  vec4(8.60, 0.12, 9.02, 0.34), vec4(13.60, 0.16, 14.125, 0.20));

void flags(vec2 w, float L) {
  for (int i = 0; i < STRINGS; i++) {
    vec4 s = STRING[i];
    vec2 a = vec2(s.x, ground(s.x) + s.y), b = vec2(s.z, ground(s.z) + s.w);
    float half0 = 0.0045;
    if (abs(w.x - a.x) < half0 && w.y < a.y + 0.012 && w.y > ground(a.x) - 0.01 && i != 3) put(vec3(0.36, 0.28, 0.27) * (0.8 + L), 0.7, STROKE, UP);
    if (abs(w.x - b.x) < half0 && w.y < b.y + 0.012 && w.y > ground(b.x) - 0.01 && i == 2) put(vec3(0.36, 0.28, 0.27) * (0.8 + L), 0.7, STROKE, UP);
    float t = (w.x - a.x) / (b.x - a.x);
    if (t <= 0.0 || t >= 1.0) continue;
    float gust = sin(uTime * 1.7 + w.x * 5.0) * 0.006 * (1.0 + abs(uWind));
    float y = mix(a.y, b.y, t) - (b.x - a.x) * 0.26 * t * (1.0 - t) + gust * 4.0 * t * (1.0 - t);
    float n = floor((b.x - a.x) / 0.062), ft = fract(t * n), id = floor(t * n);
    float dy = y - w.y;
    float hang = 0.052 + 0.006 * sin(uTime * 2.6 + id * 1.3 + ft * 3.0);
    float slip = ft - dy * (uWind * 1.6 + 1.0 + 0.8 * sin(uTime * 2.1 + id * 0.7));
    if (dy > 0.0 && dy < hang && slip > 0.08 && slip < 0.90) {
      float fold = 0.66 + 0.34 * sin(slip * 9.0 - uTime * 3.2 + id * 1.7);
      vec3 c = FLAG[int(mod(id + float(i) * 2.0, 5.0))] * (0.34 + 0.62 * fold) * (0.80 + 0.35 * L + 0.25 * dawn);
      put(c, 0.55 + 0.42 * fold, fold < 0.55 ? STROKE : RAMP, UP);
    } else if (abs(dy) < 0.005) put(vec3(0.62, 0.55, 0.55), 0.5, STROKE, (b.y > a.y) == (t > 0.45) && abs(t - 0.45) > 0.18 ? RISE : abs(t - 0.45) <= 0.18 ? FLAT : FALL);
  }
}

void stone(vec2 w, float L) {
  vec2 c = vec2(2.575, ground(2.575) - 0.008);
  vec2 p = w - c;
  p.x += p.y * 0.05;
  vec2 b = vec2(0.115 - 0.10 * max(0.0, p.y - 0.12), 0.195);
  float edge = box(p - vec2(0.0, 0.09), b * vec2(1.0, 0.52)) + 0.008 * (n2(w * 60.0) - 0.5);
  if (edge > 0.0) return;
  float tex = fbm(w * vec2(26.0, 40.0));
  float light = sat(0.30 + 0.55 * tex - p.x * 1.3 + 0.35 * L);
  put(mix(vec3(0.085, 0.100, 0.180), vec3(0.480, 0.510, 0.620), light), 0.30 + 0.45 * light, edge > -0.010 ? STROKE : RAMP, abs(p.x) > 0.095 ? UP : FLAT);
  // the number, set on whole characters
  if (uMark < 1.0) return;
  vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid;
  vec2 spot = floor((w - c - vec2(-0.004, 0.105)) / cell + 0.5);
  float big = max(1.0, floor(0.075 / cell.y / 5.0));
  vec2 block = vec2(2.0, 1.0) * big, n = vec2(uMark, 5.0) * block;
  vec2 q = spot + floor(n * 0.5);
  if (q.x < -2.0 || q.y < -1.0 || q.x > n.x + 1.0 || q.y > n.y) return;
  put(vec3(0.035, 0.040, 0.075), 0.06, RAMP, 0.0);
  if (q.x < 0.0 || q.y < 0.0 || q.x >= n.x || q.y >= n.y) return;
  vec2 g = floor(q / block);
  float cut = textureLod(uLabels, vec2((g.x + 0.5) / 32.0, (384.0 + (4.5 - g.y) * 25.0) / 512.0), 0.0).r;
  if (cut > 0.5) put(mix(vec3(1.00, 0.76, 0.36), vec3(1.00, 0.93, 0.72), 0.5 + 0.5 * sin(uTime * 0.9 + p.x * 14.0)), 0.97, RAMP, 0.0);
}

// ---------- 2 · the chautara, a stone seat under a fig tree ----------
void chautara(vec2 w) {
  float cx = 4.59, gy = ground(cx);
  vec2 p = w - vec2(cx, gy);
  if (abs(p.x) > 0.55 || p.y > 0.75) return;
  vec2 lampA = vec2(-0.13, 0.225), lampB = vec2(0.15, 0.255);
  float swing = 0.008 * sin(uTime * 1.1);
  lampA.x += swing; lampB.x -= swing;
  float glow = exp(-dot(p - lampA, p - lampA) * 48.0) + exp(-dot(p - lampB, p - lampB) * 48.0);
  col += vec3(1.00, 0.58, 0.22) * glow * 0.20;

  // trunk, wound out of several stems
  float th = sat(p.y / 0.36), wide = mix(0.052, 0.030, smoothstep(0.0, 0.45, th)) + 0.05 * exp(-th * 16.0) + 0.05 * smoothstep(0.65, 1.0, th);
  float bend = 0.018 * sin(p.y * 13.0);
  if (p.y > 0.0 && p.y < 0.36 && abs(p.x - bend) < wide) {
    float k = (p.x - bend) / wide, cord = 0.5 + 0.5 * sin(k * 9.0 + p.y * 34.0);
    float b = 0.18 + 0.28 * cord + 0.60 * glow + 0.22 * sat(-k);
    put(mix(vec3(0.085, 0.065, 0.100), vec3(0.720, 0.500, 0.350), b), 0.35 + 0.45 * b, STROKE, cord > 0.75 ? UP : k < 0.0 ? RISE : FALL);
  }
  // crown: heaps of leaves, lit cold from above and warm from the lamps
  float best = -1.0; vec2 heart = vec2(0.0);
  for (int i = 0; i < 9; i++) {
    float fi = float(i), a = fi * 2.4;
    vec2 c = vec2(cos(a) * 0.036 * fi * 0.92, 0.455 + sin(a) * 0.0165 * fi) + vec2(0.0, 0.004 * sin(uTime * 0.8 + fi));
    float r = 0.105 + 0.035 * h1(fi + 3.0);
    float d = r - length((p - c) * vec2(0.88, 1.12)) + 0.045 * (fbm(p * 24.0 + fi) - 0.5);
    if (d > 0.0) { best = d; heart = p - c; }
  }
  if (best > 0.0) {
    float leaf = n2(p * vec2(95.0, 78.0) + vec2(uTime * 0.35, 0.0)), clump = fbm(p * 17.0);
    float top = sat(0.42 + heart.y * 5.5 - heart.x * 2.0);
    float b = sat(0.10 + 0.55 * top * clump * 1.5 + 0.30 * (leaf - 0.4));
    vec3 c = mix(vec3(0.025, 0.070, 0.080), vec3(0.300, 0.620, 0.420), b);
    c += vec3(0.85, 0.55, 0.16) * glow * (0.35 + 0.8 * leaf);
    put(c, 0.28 + 0.62 * sat(b + 0.5 * glow * leaf), leaf > 0.70 ? RAMP : STROKE, leaf > 0.35 ? (heart.x < 0.0 ? RISE : FALL) : (heart.x < 0.0 ? FALL : RISE));
  }
  // hanging roots
  float rx = p.x * 46.0, rid = floor(rx), rl = 0.10 + 0.15 * h1(rid + 9.0);
  if (h1(rid + 31.0) > 0.52 && abs(p.x) < 0.21 && abs(p.x) > 0.05 && abs(fract(rx) - 0.5) < 0.16 && p.y < 0.40 && p.y > 0.40 - rl && best <= 0.0)
    put(vec3(0.24, 0.30, 0.24) + vec3(0.55, 0.35, 0.12) * glow, 0.5, STROKE, UP);
  // stone steps
  for (int i = 0; i < 2; i++) {
    float hw = i == 0 ? 0.255 : 0.175, y0 = i == 0 ? -0.045 : 0.032, y1 = i == 0 ? 0.032 : 0.074;
    if (abs(p.x) < hw && p.y > y0 && p.y < y1) {
      float rowy = floor((p.y - y0) / 0.021), brick = fract(p.x * 13.0 + rowy * 0.5);
      float b = 0.24 + 0.30 * h2(vec2(floor(p.x * 13.0 + rowy * 0.5), rowy)) + 0.75 * glow + 0.35 * smoothstep(0.012, 0.0, y1 - p.y);
      put(mix(vec3(0.070, 0.085, 0.150), vec3(0.560, 0.530, 0.560), b) + vec3(0.30, 0.15, 0.03) * glow, 0.28 + 0.5 * b, brick < 0.10 ? STROKE : y1 - p.y < 0.012 ? DASH : RAMP, UP);
    }
  }
  // lamps
  for (int i = 0; i < 2; i++) {
    vec2 o = i == 0 ? lampA : lampB, v = p - o;
    if (abs(v.x) < 0.004 && v.y > 0.0 && p.y < 0.40) put(vec3(0.50, 0.36, 0.26), 0.5, STROKE, UP);
    float d = length(v * vec2(1.0, 0.72));
    if (d < 0.020) put(mix(vec3(1.00, 0.52, 0.16), vec3(1.00, 0.95, 0.74), smoothstep(0.020, 0.004, d)), 0.95, RAMP, 0.0);
  }
  // fireflies
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 f = vec2(sin(uTime * (0.21 + 0.03 * fi) + fi * 2.1) * 0.42, 0.13 + 0.13 * sin(uTime * (0.33 + 0.02 * fi) + fi * 4.0) + 0.02 * fi);
    float d = length(p - f), pulse = smoothstep(0.1, 0.9, sin(uTime * 1.4 + fi * 1.9) * 0.5 + 0.5);
    col += vec3(0.60, 0.85, 0.25) * 0.35 * pulse * exp(-d * 65.0);
    if (d < 0.006) put(vec3(0.86, 1.00, 0.52), 0.5 + 0.5 * pulse, DOT, 0.0);
  }
}

// ---------- 3 · the hillside town ----------
float townHill(float x) {
  return uGroundY + 0.075 + 0.54 * exp(-pow((x - 0.16) / 0.80, 2.0)) + 0.030 * sin(x * 5.0 + 1.0) + 0.10 * smoothstep(0.6, 1.8, x) - 0.60 * smoothstep(3.25, 3.85, uStep);
}

// where the lit houses stand: x beside the @, and terrace. Narrow screens see lower terraces.
const vec2 LIT_WIDE[6] = vec2[6](vec2(0.17, 1.0), vec2(-0.17, 4.0), vec2(0.24, 4.0), vec2(-0.06, 2.0), vec2(0.04, 4.0), vec2(-0.30, 2.0));
const vec2 LIT_TALL[6] = vec2[6](vec2(0.14, 3.0), vec2(-0.12, 3.0), vec2(0.07, 5.0), vec2(-0.12, 5.0), vec2(0.02, 2.0), vec2(-0.20, 1.0));

void town(vec2 P) {
  if (uStep < 1.6 || uStep > 4.4) return;
  float par = 0.82, x = P.x + (uCam.x - 6.6) * par;
  float hill = townHill(x), e = hill - P.y;
  // chimney smoke
  float smoke = fbm(vec2(x * 9.0 - uTime * 0.10, P.y * 7.0 - uTime * 0.16)) * smoothstep(0.22, 0.0, abs(e + 0.09)) * smoothstep(1.1, 0.5, abs(x));
  if (e < 0.0) {
    if (smoke > 0.34) { col = mix(col, vec3(0.38, 0.44, 0.60), (smoke - 0.34) * 1.3); ink = max(ink, 0.35); }
    return;
  }
  vec3 night = mix(vec3(0.070, 0.105, 0.210), vec3(0.030, 0.045, 0.105), sat(e * 1.8));
  float scrub = fbm(vec2(x * 21.0, e * 40.0));
  put(night * (0.8 + 0.7 * scrub) + moonCol * 0.13 * smoothstep(0.02, 0.0, e), 0.16 + 0.30 * scrub, STROKE, scrub > 0.55 ? RISE : FALL);
  // terraces, with a little snow lying along each edge
  float step0 = fract(e * 15.0 + 1.1 * n1(x * 3.0) + 0.5 * n1(x * 9.0 + 20.0));
  float ledge = smoothstep(0.16, 0.04, step0) * smoothstep(0.35, 0.65, n2(vec2(x * 7.0, floor(e * 15.0) * 3.0))) * smoothstep(0.02, 0.06, e);
  lay(mix(col, vec3(0.300, 0.390, 0.640), 0.55), 0.40, DASH, 0.0, ledge);

  vec2 size = vec2(0.098, 0.080);
  float opened = smoothstep(2.40, 2.96, uStep), warm = 0.0;
  int lit = int(min(uBuilt, 6.0));
  vec2 lots[6]; float ons[6];
  for (int i = 0; i < 6; i++) { lots[i] = vec2(-99.0); ons[i] = 0.0; }
  for (int i = 0; i < lit; i++) {
    vec2 spot = uAspect < 1.0 ? LIT_TALL[i] : LIT_WIDE[i];
    float fi = float(i), r = spot.y, at = uHead.x * (1.0 - par) + spot.x;
    float l = floor(at / size.x + 0.37 * r);
    lots[i] = vec2(l, r);
    ons[i] = smoothstep(0.0, 0.35, opened * (1.05 + 0.25 * fi) - 0.25 * fi);
    float cx = (l + 0.5 - 0.37 * r) * size.x;
    vec2 v = vec2(x, P.y) - vec2(cx, townHill(cx) - (r + 0.65) * size.y);
    warm += ons[i] * exp(-dot(v * vec2(0.8, 1.0), v * vec2(0.8, 1.0)) * 115.0);
  }
  float first = floor(e / size.y) - 2.0;
  for (int j = 0; j < 5; j++) {
    float row = first + float(j);
    if (row < 0.0 || row > 9.0) continue;
    float lot = floor(x / size.x + 0.37 * row), cx = (lot + 0.5 - 0.37 * row) * size.x;
    float base = townHill(cx) - (row + 1.0) * size.y;
    vec2 f = vec2((x - cx) / size.x + 0.5, (P.y - base) / size.y);
    if (f.y < 0.0 || f.y > 1.05) continue;
    float own = 0.0, mine = 0.0, close = 0.0;
    for (int i = 0; i < lit; i++) {
      if (lots[i] == vec2(lot, row)) { own = ons[i]; mine = 1.0; }
      else if (abs(lots[i].y - row) < 1.5 && abs(cx - (lots[i].x + 0.5 - 0.37 * lots[i].y) * size.x) < size.x * 1.3) close = 1.0;
    }
    float seed = h2(vec2(lot, row) + 13.0);
    // a few small hamlets, and room around the lit houses
    float hamlet = smoothstep(0.50, 0.80, n2(vec2(cx * 4.2 + 3.0, row * 0.55 + 7.0)));
    if (mine < 0.5 && (close > 0.5 || seed > 0.07 + 0.50 * hamlet)) {
      float tall = 0.62 + 0.50 * h2(vec2(row, lot) + 21.0), t = f.y / tall;
      float tx = f.x - 0.5 - 0.5 * (h2(vec2(lot, row) + 33.0) - 0.5);
      if (h2(vec2(lot, row) + 47.0) > 0.62 || t > 1.0) continue;
      float tier = fract(t * 4.0), wide = 0.30 * tall * (1.08 - t) * (1.2 - 0.6 * tier);
      if (abs(tx) < wide) {
        float lace = smoothstep(0.5, 0.0, tier) * h2(floor(gl_FragCoord.xy) + 9.0) * (tx < 0.0 ? 1.0 : 0.45);
        put(mix(vec3(0.045, 0.125, 0.140), vec3(0.520, 0.680, 0.840), lace), 0.44 + 0.36 * lace, STROKE, tx < 0.0 ? RISE : FALL);
      }
      continue;
    }
    float eave = 0.50 + 0.08 * h2(vec2(row, lot) + 3.0), roofLine = eave + 0.44 - abs(f.x - 0.5) * 0.92;
    float dim = 1.0 - 0.03 * row, left = f.x < 0.5 ? 1.0 : 0.0;
    if (f.y > eave - 0.04 && f.y < roofLine) {
      float snowy = smoothstep(0.30, 0.10, roofLine - f.y) * (0.6 + 0.4 * h2(gl_FragCoord.xy));
      vec3 c = mix(vec3(0.090, 0.120, 0.240), mix(vec3(0.260, 0.340, 0.600), vec3(0.620, 0.720, 0.940), left), snowy) * dim;
      put(c + vec3(0.45, 0.20, 0.04) * own, 0.38 + 0.38 * snowy, STROKE, left > 0.5 ? RISE : FALL);
    } else if (f.y <= eave - 0.04 && f.x > 0.12 && f.x < 0.88) {
      vec3 c = mix(vec3(0.105, 0.125, 0.235), vec3(0.200, 0.150, 0.205), h2(vec2(row, lot))) * dim * mix(0.8, 1.15, left);
      put(c + vec3(0.72, 0.36, 0.09) * own, 0.30 + 0.45 * own, f.x < 0.22 || f.x > 0.78 ? STROKE : DASH, UP);
      vec2 g = vec2(abs(f.x - 0.5), f.y);
      if (g.x < 0.24 && g.x > 0.07 && g.y > 0.14 && g.y < 0.36) put(mix(vec3(0.020, 0.028, 0.075), vec3(1.00, 0.90, 0.58), own), mix(0.10, 1.0, own), RAMP, 0.0);
    }
  }
  col += vec3(1.00, 0.56, 0.18) * warm * (0.17 + 0.80 * luma(col));
  ink = max(ink, warm * 0.46);
}

// ---------- 4 · wind-bent pines on the pass ----------
void pines(vec2 w) {
  for (int i = 0; i < 7; i++) {
    float fi = float(i), x0 = 8.25 + fi * 0.30 + 0.13 * h1(fi + 2.0), tall = 0.18 + 0.20 * h1(fi + 7.0);
    if (i == 3) tall = 0.12;
    vec2 p = w - vec2(x0, ground(x0) - 0.015);
    if (p.y < 0.0 || p.y > tall) continue;
    float t = p.y / tall;
    p.x -= (0.05 * uWind + 0.10 * storm + 0.012 * sin(uTime * 2.3 + fi)) * t * t;
    float tier = fract(t * 6.0), wide = tall * 0.30 * (1.05 - t) * (1.15 - 0.55 * tier);
    if (abs(p.x) < wide) {
      float snow = smoothstep(0.45, 0.05, tier) * 0.8, leaf = h2(floor(gl_FragCoord.xy) + fi);
      put(mix(vec3(0.035, 0.080, 0.110), vec3(0.560, 0.690, 0.860), snow * (0.4 + 0.6 * leaf)), 0.35 + 0.45 * snow * leaf + 0.1 * leaf, STROKE, p.x < 0.0 ? RISE : FALL);
    } else if (abs(p.x) < 0.005) put(vec3(0.16, 0.12, 0.13), 0.5, STROKE, UP);
  }
}

// ---------- 5 · high camp ----------
void camp(vec2 w) {
  float cx = 11.675, gy = ground(cx) - 0.01;
  vec2 p = w - vec2(cx, gy);
  if (abs(p.x) > 0.75 || p.y > 0.6) return;
  float beat = 0.92 + 0.08 * sin(uTime * 2.1) * sin(uTime * 3.7);
  float g = exp(-dot(p - vec2(0.0, 0.07), p - vec2(0.0, 0.07)) * 13.0) * beat;
  col += vec3(1.00, 0.48, 0.14) * g * 0.30;
  ink = max(ink, g * 0.30);

  // a line of small bulbs from the tent to a pole
  vec2 a = vec2(0.02, 0.205), b = vec2(0.42, 0.26);
  float t = (p.x - a.x) / (b.x - a.x);
  if (t > 0.0 && t < 1.0) {
    float y = mix(a.y, b.y, t) - 0.26 * t * (1.0 - t), dy = abs(p.y - y);
    float bulb = abs(fract(t * 8.0) - 0.5);
    if (dy < 0.004) put(vec3(0.40, 0.34, 0.36), 0.4, STROKE, FLAT);
    if (bulb < 0.085 && dy < 0.010) put(FLAG[int(mod(floor(t * 8.0), 5.0))] * 0.5 + vec3(0.5, 0.45, 0.3), 0.9, DOT, 0.0);
  }
  if (abs(p.x - 0.42) < 0.004 && p.y > -0.02 && p.y < 0.27) put(vec3(0.42, 0.34, 0.32), 0.6, STROKE, UP);

  // the tent
  float hw = 0.165, ht = 0.205, k = p.x / hw;
  float roof = ht * sqrt(max(0.0, 1.0 - pow(abs(k), 2.3)));
  if (p.y > 0.0 && p.y < roof) {
    float up = p.y / ht;
    float seam = min(abs(k - 0.62 * (1.0 - 0.7 * up * up)), abs(k + 0.62 * (1.0 - 0.7 * up * up)));
    float b1 = (0.98 - 0.52 * up - 0.42 * k * k) * beat;
    vec3 c = mix(vec3(0.560, 0.130, 0.080), vec3(1.000, 0.700, 0.270), sat(b1));
    float cloth = 0.88 + 0.12 * sin(k * 40.0 + up * 12.0);
    put(c * cloth, 0.46 + 0.42 * sat(b1), roof - p.y < 0.014 || seam < 0.028 ? STROKE : RAMP, abs(k) < 0.25 ? (seam < 0.028 ? UP : FLAT) : k < 0.0 ? RISE : FALL);
    if (seam < 0.028) col *= 0.62;
    // open door with an arcade cabinet glowing inside
    vec2 d = p - vec2(0.0, 0.0);
    float door = 0.068 * sqrt(max(0.0, 1.0 - pow(d.y / 0.150, 2.0)));
    if (d.y < 0.150 && abs(d.x) < door) {
      float teal = exp(-dot(d - vec2(0.0, 0.088), d - vec2(0.0, 0.088)) * 500.0);
      put(vec3(0.150, 0.055, 0.060) + vec3(0.10, 0.62, 0.66) * teal * 0.75, 0.30, DASH, 0.0);
      if (abs(d.x) < 0.034 && d.y < 0.128) {
        put(vec3(0.090, 0.075, 0.160), 0.55, STROKE, UP);
        if (d.y > 0.112) put(vec3(1.00, 0.36, 0.56), 0.9, RAMP, 0.0);
        else if (d.y > 0.066 && abs(d.x) < 0.026) {
          vec2 q = floor(d * vec2(210.0, 120.0));
          float px = step(0.52, h2(q + floor(uTime * 2.5)));
          put(mix(vec3(0.05, 0.42, 0.48), vec3(0.55, 1.00, 0.92), px), 0.65 + 0.35 * px, RAMP, 0.0);
        } else if (d.y > 0.050) put(vec3(0.96, 0.80, 0.34), 0.7, DOT, 0.0);
      }
    }
  }
}

// ---------- 6 · the sea of cloud ----------
void clouds(vec2 P, float hz) {
  float shown = smoothstep(4.2, 5.1, uStep);
  if (shown <= 0.0) return;
  float top = hz - 0.045 + 0.016 * (fbm1(P.x * 5.0 + uTime * 0.02) - 0.5);
  float d = top - P.y;
  if (d < 0.0) return;
  float z = 1.0 / (0.10 + d * 2.2);
  vec2 q = vec2((P.x + uCam.x * 0.05) * z * 0.55 + uTime * 0.012, z * 1.1);
  float n = fbm(q * vec2(1.4, 2.0)), n3 = fbm(q * vec2(1.4, 2.0) + vec2(0.16, 0.20));
  float lit = sat(0.42 + (n - n3) * 5.5), body = smoothstep(0.25, 0.75, n);
  vec3 c = mix(vec3(0.060, 0.090, 0.200), vec3(0.420, 0.520, 0.780), lit * (0.35 + 0.65 * body));
  vec3 morning = mix(mix(vec3(0.270, 0.200, 0.460), vec3(0.840, 0.450, 0.520), body), vec3(1.000, 0.780, 0.600), smoothstep(0.35, 0.95, lit));
  float gold = exp(-abs(P.x - uHead.x - 0.17 * uSpread) * 3.4) * exp(-d * 5.0);
  morning = mix(morning, vec3(1.00, 0.82, 0.55), 0.6 * gold);
  c = mix(c, morning, dawn);
  float o = shown * smoothstep(0.0, 0.05, d) * (0.72 + 0.28 * body);
  float k = 0.20 + 0.62 * lit * (0.45 + 0.55 * body);
  lay(c, k, abs(n - n3) > 0.045 ? STROKE : k > 0.55 ? RAMP : DASH, n > n3 ? RISE : FLAT, o);
}

// ---------- the tree on the summit, a rhododendron in flower ----------
const float TREE = 14.14; // TREE_X in path.ts

// distance to a limb that thins from a to b; the second value runs along it
vec2 limb(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 v = b - a; float t = sat(dot(p - a, v) / dot(v, v));
  return vec2(length(p - a - v * t) - mix(ra, rb, t), t);
}

void tree(vec2 w) {
  vec2 p = w - vec2(TREE, ground(TREE) - 0.012);
  if (abs(p.x) > 0.52 || p.y > 0.86 || p.y < -0.05) return;
  float sway = (uWind * 0.018 + 0.006 * sin(uTime * 1.1)) * p.y * p.y * 3.0;
  p.x -= sway;
  float sun = sat(0.5 + 0.9 * (p.x - 0.02) + 0.5 * (p.y - 0.4)); // light comes from behind, low on the right

  // trunk and limbs
  vec2 b1 = vec2(0.012, 0.12), b2 = vec2(-0.008, 0.24), b3 = vec2(0.016, 0.38);
  float wood = min(limb(p, vec2(-0.012, -0.03), b1, 0.034, 0.024).x, min(limb(p, b1, b2, 0.024, 0.019).x, limb(p, b2, b3, 0.018, 0.010).x));
  wood = min(wood, min(limb(p, vec2(-0.066, -0.02), vec2(0.0, 0.05), 0.006, 0.020).x, limb(p, vec2(0.060, -0.02), vec2(0.0, 0.045), 0.006, 0.020).x));
  float crown = -1.0, tone = 0.0; int mine = -1; float close = 9.0;
  for (int i = 0; i < 6; i++) {
    vec2 tip = uSlot[i];
    vec2 from = i < 2 ? b1 : i < 4 ? b2 : i == 4 ? b3 : b2;
    vec2 elbow = mix(from, tip, 0.52) + vec2(tip.x * 0.18, -0.028);
    wood = min(wood, min(limb(p, from, elbow, 0.015, 0.010).x, limb(p, elbow, tip, 0.010, 0.004).x));
    wood = min(wood, limb(p, elbow, tip + vec2(-tip.x * 0.55, 0.055), 0.006, 0.003).x);
    vec2 q = (p - tip - vec2(tip.x * 0.12, 0.030)) / vec2(0.100, 0.080);
    float r = dot(q, q);
    float leafy = 1.0 - r + 0.95 * (fbm(p * 17.0 + float(i) * 3.0) - 0.5);
    if (leafy > crown) { crown = leafy; tone = q.y; }
    if (i < uBranches && r < close) { close = r; mine = i; }
  }
  // fill the heart of the crown
  vec2 q0 = (p - vec2(0.012, 0.46)) / vec2(0.175, 0.150);
  crown = max(crown, 0.72 - dot(q0, q0) + 1.1 * (fbm(p * 15.0 + 31.0) - 0.5));

  if (wood < 0.0) {
    float bark = n2(vec2(p.x * 90.0, p.y * 26.0));
    vec3 c = mix(vec3(0.150, 0.075, 0.120), vec3(0.520, 0.270, 0.240), bark * (0.35 + 0.65 * sun));
    c = mix(c, vec3(1.00, 0.68, 0.42), 0.75 * smoothstep(-0.006, 0.0, wood) * sun);
    put(c, 0.55 + 0.3 * bark, STROKE, abs(p.x) < 0.03 && p.y < 0.22 ? UP : p.x < 0.0 ? FALL : RISE);
  }
  if (crown > 0.10) {
    float leaf = n2(p * vec2(95.0, 70.0) + vec2(sin(uTime * 1.3 + p.y * 20.0) * 0.35, 0.0));
    float gap = smoothstep(0.10, 0.34, crown + 0.35 * (leaf - 0.5));
    if (gap > 0.4) {
      float lit = sat(0.25 + 0.45 * tone + 0.5 * (leaf - 0.4) + 0.35 * sun);
      vec3 c = mix(vec3(0.040, 0.085, 0.100), vec3(0.270, 0.440, 0.230), lit);
      c = mix(c, vec3(1.00, 0.74, 0.40), 0.55 * sun * smoothstep(0.42, 0.12, crown));
      put(c, 0.42 + 0.42 * lit, leaf > 0.62 ? RAMP : STROKE, leaf > 0.45 ? RISE : FALL);
      // heads of flowers, lali gurans red
      vec2 g = p * vec2(27.0, 27.0), id = floor(g), f = fract(g) - 0.5;
      vec2 o = (vec2(h2(id + 3.0), h2(id + 9.0)) - 0.5) * 0.5;
      float bloom = length(f - o), open = h2(id + 21.0);
      if (open > 0.40 && bloom < 0.42) {
        float petal = 0.75 + 0.25 * cos(atan(f.y - o.y, f.x - o.x) * 5.0);
        vec3 red = mix(vec3(0.780, 0.060, 0.170), vec3(1.000, 0.380, 0.420), sat(1.25 - bloom * 2.6) * petal);
        red = mix(red, vec3(1.0, 0.66, 0.50), 0.40 * sun * smoothstep(0.2, 0.42, bloom));
        put(red, 0.66 + 0.34 * (1.0 - bloom * 2.0), bloom < 0.13 ? DOT : RAMP, 0.0);
      }
    }
  }

  // a paper lamp hangs from every branch that opens something
  for (int i = 0; i < 6; i++) {
    if (i >= uBranches) break;
    float hot = uHot == i ? uWarm : 0.0;
    float swing = 0.010 * sin(uTime * 1.4 + float(i) * 2.1) * (1.0 + uWind);
    vec2 at = uSlot[i], v = p - at; v.x -= swing * sat(-v.y * 12.0 + 0.4);
    float r = 0.030 * (1.0 + 0.22 * hot), d = length(v * vec2(1.0, 0.86));
    float glow = exp(-dot(v, v) * mix(330.0, 170.0, hot)) * (0.92 + 0.08 * sin(uTime * 3.0 + float(i) * 4.0));
    vec3 tint = uLamp[i];
    col += tint * glow * (0.50 + 0.45 * hot); ink = max(ink, glow * 0.75);
    if (abs(v.x) < 0.0035 && v.y > r && v.y < r + 0.030) put(vec3(0.95, 0.80, 0.60), 0.6, STROKE, UP);
    if (d < r) {
      float k = d / r, rib = 0.80 + 0.20 * cos(v.x / r * 9.0);
      put(mix(vec3(1.0, 0.98, 0.90), tint, smoothstep(0.15, 0.95, k)) * mix(1.0, rib, k), k > 0.80 ? 0.8 : 1.0, RAMP, 0.0);
    } else if (d < r * 1.22) put(tint * 0.30, 0.35, STROKE, v.x * v.y > 0.0 ? FALL : RISE);
  }

  // petals on the wind
  for (int i = 0; i < 7; i++) {
    float s = float(i), t = fract(uTime * (0.045 + 0.012 * h1(s)) + h1(s + 5.0));
    vec2 c = vec2(-0.10 + 0.34 * h1(s + 8.0) - 0.42 * t + 0.03 * sin(t * 19.0 + s), 0.50 - 0.52 * t);
    if (length((p - c) * vec2(1.0, 0.8)) < 0.0055) put(vec3(1.0, 0.42, 0.46), 0.9, DOT, 0.0);
  }
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  vec2 P = vec2((uv.x - 0.5) * uAspect, uv.y) * uZoom;
  vec2 far = P - vec2(0.0, uLift * 0.62);
  P.y -= uLift;
  vec2 w = vec2(P.x + uCam.x, P.y - uGroundY + uCam.y);
  hour();
  float hz = (mix(0.44, uAspect < 0.95 ? 0.57 : 0.50, 1.0 - smoothstep(0.0, 1.2, uStep))) * uZoom - 0.012 * uStep;
  float L = exp(-dot(P - uHead, P - uHead) * 26.0) * (0.92 + 0.08 * sin(uTime * 5.0) * sin(uTime * 3.1));

  sky(far, hz);
  peaks(far, hz - 0.035 - 0.012 * uStep);
  ridge(P, 0.10, hz + 0.015 - 0.030 * uStep, 0.050, 3.0, vec3(0.095, 0.120, 0.270), 0.9);
  ridge(P, 0.24, hz - 0.055 - 0.022 * uStep, 0.065, 11.0, vec3(0.055, 0.110, 0.190), 0.7);
  clouds(P, hz);
  valley(P);
  float slope = smoothstep(0.7, 1.7, uStep) * (1.0 - smoothstep(4.0, 4.8, uStep));
  if (slope > 0.0) ridge(P, 0.50, uGroundY + 0.10 - 0.25 * (1.0 - slope), 0.075, 23.0, vec3(0.040, 0.105, 0.130), 0.45);
  rooftops(P);
  town(P);
  pines(w);
  tree(w);
  trail(w, P);
  stone(w, L);
  flags(w, L);
  chautara(w);
  camp(w);

  // the lantern the @ carries
  vec3 lamp = vec3(1.00, 0.66, 0.28);
  float born = smoothstep(0.02, 0.35, uIntro);
  float up = step(uGroundY + 0.0, P.y);
  col += lamp * L * born * (0.16 + 0.75 * luma(col) + 0.22 * (1.0 - up)) * (1.0 - 0.9 * dawn);
  ink = max(ink, L * 0.42 * born * (1.0 - 0.5 * dawn));

  weather(P);

  // out of the black
  float shown = smoothstep(0.0, 0.5, uIntro * 1.5 - length((P - uHead) * vec2(0.6, 1.0)) * 0.7);
  col *= shown; ink *= shown;

  type();
}`;

export const TYPE_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uInk;
uniform sampler2D uKind;
uniform sampler2D uAtlas;
uniform sampler2D uWalker;
uniform vec2 uCell;     // device pixels
uniform vec2 uGrid;
uniform vec4 uAt;       // the @: centre and half size, device pixels
uniform float uAtShown, uDawn;
out vec4 frag;

void main() {
  vec2 px = gl_FragCoord.xy;
  ivec2 cell = ivec2(px / uCell);
  ivec2 lim = ivec2(uGrid) - 1;
  cell = min(cell, lim);
  vec4 ink = texelFetch(uInk, cell, 0);
  vec4 kind = texelFetch(uKind, cell, 0);
  int fam = int(kind.r * 8.0 + 0.5);
  int col;
  if (fam == 3) {
    col = int(kind.g * 32.0 + 0.5);
  } else {
    col = int(min(15.0, ink.a * 15.99));
    if (fam == 0) {
      // follow the edge of a form with a stroke that lies along it
      float l = texelFetch(uInk, max(cell - ivec2(1, 0), ivec2(0)), 0).a, r = texelFetch(uInk, min(cell + ivec2(1, 0), lim), 0).a;
      float d = texelFetch(uInk, max(cell - ivec2(0, 1), ivec2(0)), 0).a, u = texelFetch(uInk, min(cell + ivec2(0, 1), lim), 0).a;
      vec2 g = vec2(r - l, u - d);
      if (dot(g, g) > 0.22 && ink.a > 0.2 && ink.a < 0.8) {
        float a = mod(atan(g.y, g.x) + 1.5708 + 0.3927, 3.14159) / 0.7854;
        fam = 3; col = int(a);
      }
    }
  }
  ivec2 local = ivec2(px - vec2(cell) * uCell);
  ivec2 size = ivec2(uCell);
  local.y = size.y - 1 - local.y;
  float mark = texelFetch(uAtlas, ivec2(col * size.x, fam * size.y) + local, 0).r;

  vec2 uv = px / (uCell * uGrid);
  vec3 wash = texture(uInk, uv).rgb;
  vec3 bloom = textureLod(uInk, uv, 3.0).rgb * 0.6 + textureLod(uInk, uv, 4.5).rgb * 0.4;
  vec3 c = ink.rgb;
  float force = 0.60 + 0.60 * ink.a;
  vec3 lit = c * 1.30 * force + 0.03 * ink.a;
  lit /= max(1.0, max(lit.r, max(lit.g, lit.b)));
  vec3 back = wash * mix(0.36, 0.50, uDawn) + bloom * 0.13;
  vec3 outc = back + lit * mark;

  // the @, larger than any other character, with a soft dark edge
  vec2 k = (px - uAt.xy) / uAt.zw;
  if (abs(k.x) < 1.0 && abs(k.y) < 1.0) {
    vec2 t = texture(uWalker, vec2(k.x * 0.5 + 0.5, 0.5 - k.y * 0.5)).rg;
    outc = mix(outc, outc * 0.12, t.g * uAtShown);
    outc = mix(outc, vec3(1.0, 0.94, 0.78), t.r * uAtShown);
  }
  frag = vec4(outc, 1.0);
}`;
