import { COMMON } from '../../scene/shaders';

/** How the slope is seen. Shared with the buttons and the @. */
export const EYE = 1.72;      // height of the camera above the snow
export const NEAR = 4;        // how far ahead of it the @ is
export const MAX_THINGS = 32;

export const SLIDE_FRAG = COMMON + `
uniform vec4 uThing[${MAX_THINGS}];  // across, distance from the eye, kind, seed
uniform int uThings;
uniform float uDown, uAcross, uBend, uHz, uTilt, uSpray, uHurt;

const float EYE = ${EYE.toFixed(2)}, NEAR = ${NEAR.toFixed(1)};
float close; // the nearest thing drawn so far

float bend(float z) { return uBend * (z - NEAR) * (z - NEAR); }
vec3 far(vec3 c, float z) { return mix(c, hazeCol, 0.80 * smoothstep(16.0, 58.0, z)); }
void near(float z, vec3 c, float k, float f, float a) {
  if (z > close) return;
  close = z;
  put(far(c, z), k * (1.0 - 0.45 * smoothstep(16.0, 58.0, z)), f, a);
}
vec3 snowy(float lit) {
  vec3 c = mix(vec3(0.130, 0.200, 0.390), vec3(0.700, 0.810, 1.000), lit);
  c = mix(c, mix(vec3(0.400, 0.300, 0.560), vec3(1.000, 0.810, 0.680), lit), dawn);
  return mix(c, mix(vec3(0.260, 0.330, 0.420), vec3(0.800, 0.870, 0.950), lit), storm);
}

void slope(vec2 P) {
  float d = uHz + 0.012 * (fbm1(P.x * 5.0 + uAcross * 0.1) - 0.5) - P.y;
  if (d < 0.0) return;
  float z = min(90.0, EYE / max(d, 0.001)), x = P.x * z + uAcross - bend(z), along = z + uDown;
  float seen = smoothstep(46.0, 6.0, z);
  float big = fbm(vec2(x * 1.3, along * 0.42)), fine = n2(vec2(x * 9.0, along * 2.6));
  float lit = sat(0.22 + 0.80 * big + (fine - 0.5) * 0.36 * seen);
  // smooth piste in the middle, soft drifts outside it
  float side = smoothstep(1.12, 1.34, abs(x));
  float comb = 0.5 + 0.5 * sin(x * 58.0);
  lit = mix(lit * 0.82 + 0.12 * comb * smoothstep(16.0, 5.0, z), lit * (0.55 + 0.6 * big), side);
  lit += 0.30 * smoothstep(0.10, 0.0, abs(abs(x) - 1.20)) * seen;
  // the sled's own tracks behind it
  if (z < NEAR) {
    float t = abs(abs(x - uAcross - uHead.x * NEAR + uTilt * (NEAR - z) * 0.5) - 0.085);
    if (t < 0.022) lit *= 0.45;
  }
  vec3 c = snowy(sat(lit));
  c = far(c, z);
  float glint = step(0.985, h2(floor(vec2(x * 30.0, along * 12.0)))) * seen;
  c *= mix(0.80, 1.0, dawn);
  put(c + glint * 0.35, 0.15 + 0.42 * lit * (0.6 + 0.4 * seen) + 0.3 * glint, side > 0.5 ? (fine > 0.5 ? STROKE : RAMP) : fine > 0.62 ? RAMP : DASH, x < 0.0 ? RISE : FALL);
}

void shade(vec2 q, float z, float w) {
  float s = smoothstep(1.0, 0.3, length(q / vec2(w, 0.07)));
  if (z < close && s > 0.0) { col = mix(col, vec3(0.05, 0.07, 0.17), 0.55 * s); ink *= 1.0 - 0.4 * s; }
}

void pine(vec2 q, float z, float seed) {
  float tall = 1.35 + 0.5 * seed, y = q.y / tall;
  shade(q - vec2(0.06, 0.0), z, 0.42);
  if (y < 0.0 || y > 1.0 || abs(q.x) > 0.5) return;
  if (y < 0.13) { if (abs(q.x) < 0.045) near(z, vec3(0.23, 0.14, 0.13), 0.7, STROKE, UP); return; }
  float t = (y - 0.10) / 0.90, tier = fract(t * 4.0);
  float w = (0.44 * (1.0 - t) + 0.07) * (1.0 - 0.42 * tier) + 0.03 * (n2(q * 24.0 + seed * 40.0) - 0.5);
  if (abs(q.x) > w) return;
  float leaf = n2(q * vec2(26.0, 20.0) + seed * 90.0);
  float lit = sat(0.25 + 0.5 * leaf - q.x * 0.7);
  vec3 c = mix(vec3(0.030, 0.085, 0.110), vec3(0.150, 0.360, 0.270), lit);
  float cap = smoothstep(0.42, 0.05, tier) * step(0.42, leaf + 0.25 * lit);
  c = mix(c, snowy(0.55 + 0.45 * lit), cap * 0.85);
  c = mix(c, vec3(1.0, 0.6, 0.4) * 0.6, dawn * 0.25);
  near(z, c, 0.45 + 0.45 * max(cap, lit), cap > 0.5 ? RAMP : STROKE, q.x < 0.0 ? RISE : FALL);
}

void rock(vec2 q, float z, float seed) {
  shade(q - vec2(0.05, 0.0), z, 0.46);
  vec2 p = q / vec2(0.34 + 0.06 * seed, 0.40 + 0.16 * seed);
  float a = atan(p.y, p.x), r = length(p) + 0.16 * (n1(a * 2.4 + seed * 30.0) - 0.5);
  if (p.y < -0.04 || r > 1.0) return;
  float tex = fbm(q * 9.0 + seed * 20.0), lit = sat(0.25 + 0.7 * tex - p.x * 0.35);
  vec3 c = mix(vec3(0.090, 0.085, 0.150), vec3(0.460, 0.440, 0.530), lit);
  float cap = smoothstep(0.44, 0.60, p.y + 0.35 * (tex - 0.5));
  c = mix(c, snowy(0.6 + 0.4 * lit), cap);
  near(z, c, 0.5 + 0.4 * max(lit, cap), r > 0.86 ? STROKE : RAMP, p.x < -0.4 ? RISE : p.x > 0.4 ? FALL : FLAT);
}

void yak(vec2 q, float z, float seed) {
  shade(q, z, 0.55);
  if (abs(q.x) > 0.62 || q.y < 0.0 || q.y > 0.82) return;
  if (seed > 0.5) q.x = -q.x;
  float breath = 0.008 * sin(uTime * 2.0 + seed * 9.0);
  vec2 b = (q - vec2(0.05, 0.36 + breath)) / vec2(0.37, 0.22);
  float body = dot(b, b), fringe = 0.10 + 0.07 * n1(q.x * 34.0 + seed * 8.0);
  vec2 h = (q - vec2(-0.36, 0.40)) / vec2(0.13, 0.15);
  float hair = n2(vec2(q.x * 42.0, q.y * 13.0) + seed * 9.0);
  vec3 coat = mix(vec3(0.075, 0.045, 0.060), vec3(0.340, 0.215, 0.190), hair * sat(0.4 + q.y));
  // horns
  vec2 k = q - vec2(-0.36, 0.55);
  float horn = abs(length(k * vec2(1.0, 1.15)) - 0.165);
  if (horn < 0.024 && k.y > -0.02 && abs(k.x) > 0.07) { near(z, vec3(0.93, 0.87, 0.74), 0.95, STROKE, k.x < 0.0 ? FALL : RISE); return; }
  if (dot(h, h) < 1.0) {
    vec3 c = coat * 1.5;
    if (h.y < -0.35) c = vec3(0.70, 0.58, 0.54);
    if (abs(abs(h.x) - 0.42) < 0.17 && abs(h.y - 0.15) < 0.17) c = vec3(1.0, 0.86, 0.5);
    near(z, c, 0.8, RAMP, 0.0); return;
  }
  if (body < 1.0 || (q.y < 0.38 && q.y > fringe && abs(q.x - 0.05) < 0.34)) {
    // a woven saddle blanket
    if (abs(q.x - 0.10) < 0.15 && q.y > 0.36) { near(z, FLAG[int(mod(floor(q.y * 22.0), 5.0))] * (0.55 + 0.45 * hair), 0.85, RAMP, 0.0); return; }
    near(z, coat + snowy(0.8) * 0.35 * smoothstep(0.52, 0.60, q.y), 0.55 + 0.35 * hair, STROKE, UP); return;
  }
  if (q.y <= fringe && (abs(abs(q.x - 0.05) - 0.24) < 0.04)) near(z, coat * 0.7, 0.7, STROKE, UP);
}

void hut(vec2 q, float z, float seed) {
  shade(q, z, 0.55);
  float roof = 0.92 - abs(q.x) * 0.72;
  if (abs(q.x) > 0.46 || q.y < 0.0 || q.y > roof) return;
  float brick = n2(q * vec2(22.0, 34.0) + seed * 60.0);
  if (q.y > roof - 0.20 && q.y > 0.46) { near(z, snowy(0.55 + 0.45 * brick), 0.75, STROKE, q.x < 0.0 ? RISE : FALL); return; }
  if (abs(q.x) > 0.36) return;
  if (abs(abs(q.x) - 0.17) < 0.075 && abs(q.y - 0.33) < 0.085) {
    float glow = 0.85 + 0.15 * sin(uTime * 2.0 + seed * 30.0);
    near(z, vec3(1.00, 0.72, 0.30) * glow, 1.0, RAMP, 0.0); return;
  }
  vec3 c = mix(vec3(0.200, 0.110, 0.130), vec3(0.560, 0.330, 0.270), brick);
  near(z, c, 0.55 + 0.25 * brick, brick > 0.5 ? DASH : STROKE, FLAT);
}

void lamp(vec2 q, float z, float seed) {
  q.y -= 0.34 + 0.05 * sin(uTime * 3.0 + seed * 20.0);
  float d = length(q), g = exp(-d * d * 22.0) * smoothstep(60.0, 25.0, z);
  if (z < close) { col += vec3(1.00, 0.62, 0.22) * g * 0.75; ink = max(ink, g * 0.8); }
  if (d < 0.105) near(z, mix(vec3(1.0, 0.97, 0.84), vec3(1.0, 0.70, 0.25), smoothstep(0.02, 0.105, d)), 1.0, RAMP, 0.0);
}

void gate(vec2 q, float z) {
  float reach = 1.28;
  if (abs(abs(q.x) - reach) < 0.035 && q.y > 0.0 && q.y < 1.62) { near(z, vec3(0.42, 0.29, 0.27), 0.8, STROKE, UP); return; }
  if (abs(q.x) > reach) return;
  float t = q.x / reach, y = 1.55 - 0.30 * (1.0 - t * t) + 0.02 * sin(uTime * 2.0 + q.x * 5.0), dy = y - q.y;
  float n = (q.x + reach) / 0.213, id = floor(n), f = fract(n);
  if (dy > 0.0 && dy < 0.24 && f > 0.10 && f < 0.92) {
    float fold = 0.70 + 0.30 * sin(f * 8.0 - uTime * 4.0 + id * 1.7);
    near(z, FLAG[int(mod(id, 5.0))] * fold, 0.6 + 0.35 * fold, RAMP, 0.0);
  } else if (abs(dy) < 0.02) near(z, vec3(0.70, 0.62, 0.60), 0.6, STROKE, FLAT);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  vec2 P = vec2((uv.x - 0.5) * uAspect, uv.y) * uZoom;
  hour();
  put(hazeCol, 0.0, DASH, 0.0);
  // the snow covers everything below the horizon, so only draw the sky above it
  if (P.y > uHz - 0.03) {
    sky(P, uHz);
    peaks(P, uHz - 0.05);
  }
  ridge(P + vec2(uBend * 60.0, 0.0), 0.0, uHz + 0.022, 0.035, 3.0, mix(vec3(0.055, 0.110, 0.190), hazeCol * 0.75, dawn), 0.8);
  slope(P);

  close = 200.0;
  // what stands beside the piste: rocks up high, pines lower down, homes at the end
  float first = ceil((uDown + 1.4) / 3.2);
  for (int i = 0; i < 17; i++) {
    float row = first + float(i), z = row * 3.2 - uDown;
    float foot = uHz - EYE / z;
    if (P.y < foot - 0.03 || P.y > foot + 1.95 / z) continue;
    for (int j = 0; j < 4; j++) {
      float sd = h1(row * 4.0 + float(j) * 1.7 + 3.0), sg = j < 2 ? -1.0 : 1.0;
      float x = sg * (mod(float(j), 2.0) < 0.5 ? 1.62 + 0.7 * sd : 3.0 + 1.6 * sd);
      vec2 q = vec2(P.x * z - (x - uAcross + bend(z)), (P.y - foot) * z);
      if (abs(q.x) > 0.62) continue;
      float wood = smoothstep(5.3, 4.3, uStep);
      float pick = h1(row * 7.0 + float(j) * 3.1);
      if (uStep < 3.15 && pick > 0.72) hut(q, z, sd);
      else if (pick < wood) pine(q, z, sd);
      else if (pick < 0.55) rock(q * 0.8, z, sd);
    }
  }
  for (int i = 0; i < ${MAX_THINGS}; i++) {
    if (i >= uThings) break;
    vec4 t = uThing[i];
    vec2 q = vec2(P.x * t.y - (t.x - uAcross + bend(t.y)), (P.y - uHz) * t.y + EYE);
    if (t.z > 5.5) gate(q, t.y);
    else if (abs(q.x) > 0.7 || q.y < -0.1 || q.y > 2.0) continue;
    else if (t.z < 1.5) pine(q, t.y, t.w);
    else if (t.z < 2.5) rock(q * 0.86, t.y, t.w);
    else if (t.z < 3.5) yak(q, t.y, t.w);
    else if (t.z < 4.5) hut(q, t.y, t.w);
    else lamp(q, t.y, t.w);
  }

  // the sled, and the light it carries
  vec2 q = (P - uHead) * NEAR;
  float L = exp(-dot(q, q) * 0.55);
  col += vec3(1.00, 0.66, 0.28) * L * (0.10 + 0.32 * luma(col)) * (1.0 - 0.8 * dawn);
  vec2 s = vec2(q.x + q.y * uTilt * 0.5, q.y - q.x * uTilt * 0.55);
  float board = box(s - vec2(0.0, -0.155), vec2(0.165, 0.030)), nose = abs(length(s - vec2(0.0, -0.10)) - 0.15);
  if (board < 0.0) put(vec3(0.86, 0.24, 0.20) * (0.7 + 0.5 * n1(s.x * 40.0)), 0.9, DASH, 0.0);
  else if (abs(abs(s.x) - 0.11) < 0.022 && s.y < -0.17 && s.y > -0.225) put(vec3(0.95, 0.78, 0.42), 0.9, STROKE, FLAT);
  // snow thrown up on the outside of a turn
  float gone = abs(uSpray);
  if (gone > 0.05) {
    vec2 v = q - vec2(-sign(uSpray) * 0.10, -0.20);
    float out_ = -sign(uSpray) * v.x;
    if (out_ > 0.0 && out_ < 0.75 * gone && v.y > -0.03 && v.y < 0.12 + out_ * 0.55) {
      float g = n2(vec2(v.x * 22.0 + uTime * 26.0 * sign(uSpray), v.y * 26.0 - uTime * 12.0));
      if (g > 0.58 + out_ * 0.4) put(snowy(1.0), 0.5 + 0.5 * g, DOT, 0.0);
    }
  }
  weather(P);
  col = mix(col, vec3(0.85, 0.10, 0.12), uHurt * 0.55 * smoothstep(0.25, 0.75, length((uv - 0.5) * vec2(1.0, 1.0))));
  type();
}`;
