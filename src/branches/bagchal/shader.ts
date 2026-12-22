import { COMMON } from '../../scene/shaders';

export const BAGCHAL_FRAG = COMMON + `
uniform vec4 uPiece[25];  // place in points, side (1 tiger, 2 goat), size
uniform float uMark[25];  // 1 can go here, 2 would capture, 3 picked up, 4 just moved
uniform vec2 uMiddle;     // middle of the board
uniform float uGap, uHz;  // between two points

void tiger(vec2 q, float glow) {
  float ear = min(length(q - vec2(-0.26, 0.33)), length(q - vec2(0.26, 0.33)));
  float head = length(q * vec2(0.92, 1.10));
  if (head > 0.37 && ear > 0.125) return;
  vec3 fur = mix(vec3(0.780, 0.300, 0.060), vec3(1.000, 0.640, 0.200), sat(0.55 + q.y * 0.9 - abs(q.x) * 0.4));
  float a = abs(q.x);
  vec3 c = fur; float k = 0.82;
  if (head > 0.37) { c = ear < 0.06 ? vec3(0.45, 0.14, 0.10) : fur; }
  // stripes on the brow and cheeks
  if (head < 0.34 && q.y > 0.15 && (a < 0.030 || abs(a - 0.14) < 0.026)) { c = vec3(0.40, 0.11, 0.05); k = 0.72; }
  if (a > 0.22 && abs(mod(q.y + a * 0.35, 0.13) - 0.065) < 0.024 && q.y < 0.12) { c = vec3(0.40, 0.11, 0.05); k = 0.72; }
  // muzzle, nose and eyes
  if (length((q - vec2(0.0, -0.17)) * vec2(0.9, 1.25)) < 0.17) { c = vec3(1.00, 0.92, 0.80); k = 0.95; }
  if (a < 0.055 && abs(q.y + 0.085) < 0.036) { c = vec3(0.50, 0.12, 0.13); k = 0.6; }
  if (length((vec2(a, q.y) - vec2(0.145, 0.055)) * vec2(1.0, 1.1)) < 0.058) { c = vec3(0.98, 1.00, 0.62); k = 1.0; }
  if (a > 0.125 && a < 0.165 && abs(q.y - 0.05) < 0.035) { c = vec3(0.04, 0.03, 0.05); k = 0.1; }
  put(c * (0.90 + 0.25 * glow), k, RAMP, 0.0);
}

void goat(vec2 q, float glow) {
  float a = abs(q.x);
  // horns sweep up and out
  float horn = abs(length(vec2(a, q.y) - vec2(0.30, 0.20)) - 0.20);
  if (horn < 0.040 && q.y > 0.20 && a < 0.33) { put(vec3(0.80, 0.62, 0.40) * (0.9 + 0.3 * glow), 0.8, STROKE, q.x < 0.0 ? FALL : RISE); return; }
  float ear = length((vec2(a, q.y) - vec2(0.29, 0.08 - (a - 0.25) * 0.5)) * vec2(0.62, 1.7));
  float face = length((q - vec2(0.0, 0.0)) * vec2(mix(1.62, 1.12, smoothstep(-0.32, 0.12, q.y)), 0.96));
  float beard = a - 0.075 * (1.0 - smoothstep(-0.32, -0.47, q.y));
  bool chin = q.y < -0.26 && q.y > -0.46 && beard < 0.0;
  if (face > 0.33 && ear > 0.10 && !chin) return;
  vec3 c = mix(vec3(0.560, 0.600, 0.740), vec3(0.980, 0.980, 1.000), sat(0.62 + q.y * 0.8 - q.x * 0.5)); float k = 0.86;
  if (face > 0.33 && ear <= 0.10) c = vec3(0.86, 0.68, 0.68);
  if (length((vec2(a, q.y) - vec2(0.125, 0.045))) < 0.040) { c = vec3(0.06, 0.06, 0.12); k = 0.12; }
  if (abs(a - 0.040) < 0.024 && abs(q.y + 0.20) < 0.026) { c = vec3(0.50, 0.26, 0.32); k = 0.3; }
  put(c * (0.90 + 0.2 * glow), k, RAMP, 0.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  vec2 P = vec2((uv.x - 0.5) * uAspect, uv.y) * uZoom;
  hour();
  sky(P, uHz);
  peaks(P, uHz - 0.04);
  ridge(P, 0.0, uHz - 0.01, 0.040, 11.0, vec3(0.055, 0.110, 0.190), 0.6);
  // snow underneath, lit by the four lamps
  float d = uHz - 0.05 + 0.012 * n1(P.x * 6.0) - P.y;
  float flick = 0.92 + 0.08 * sin(uTime * 5.0) * sin(uTime * 3.1);
  vec2 b = (P - uMiddle) / uGap; // in points, the middle one at 0
  float slab = box(b, vec2(2.62)) - 0.10;
  float warm = 0.0;
  vec2 corner = vec2(sign(b.x), sign(b.y)) * 2.56;
  warm = exp(-dot(b - corner, b - corner) * 0.55) * flick;
  if (d > 0.0) {
    float t = fbm(vec2(P.x * 6.0, P.y * 13.0));
    vec3 c = mix(vec3(0.080, 0.125, 0.260), vec3(0.330, 0.430, 0.680), t) * (1.0 - 0.35 * sat(d));
    put(c, 0.16 + 0.34 * t, t > 0.55 ? RAMP : DASH, 0.0);
  }
  weather(P);
  col += vec3(1.00, 0.56, 0.20) * exp(-max(slab, 0.0) * 1.7) * 0.16 * flick;
  if (slab > 0.0 && slab < 0.5 && b.y < 0.0) { float s = smoothstep(0.42, 0.0, slab); col *= 1.0 - 0.5 * s; }

  if (slab < 0.0) {
    // a stone slab, worn smooth
    float tex = fbm(b * vec2(3.2, 5.0) + 9.0), speck = n2(gl_FragCoord.xy * vec2(0.5, 0.9));
    vec3 c = mix(vec3(0.075, 0.080, 0.150), vec3(0.205, 0.205, 0.300), tex);
    c += vec3(0.85, 0.42, 0.14) * warm * 0.34;
    put(c, 0.10 + 0.20 * speck * tex + 0.10 * warm, speck > 0.6 ? DOT : DASH, 0.0);
    if (slab > -0.10) put(mix(vec3(0.36, 0.34, 0.44), vec3(0.98, 0.62, 0.30), sat(warm * 1.4)), 0.70, STROKE, abs(b.x) > abs(b.y) ? UP : FLAT);

    // the lines, cut in and catching the light
    vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid / uGap;
    vec2 near = round(b), off = b - near;
    vec3 cut = mix(vec3(0.50, 0.46, 0.52), vec3(1.00, 0.72, 0.38), sat(0.25 + warm));
    if (max(abs(b.x), abs(b.y)) < 2.0 + cell.y) {
      vec2 on = off / cell + 0.5; // the one character a line runs through
      if (on.y >= 0.0 && on.y < 1.0 && abs(b.x) < 2.0) put(cut, 0.62, STROKE, FLAT);
      if (on.x >= 0.0 && on.x < 1.0 && abs(b.y) < 2.0) put(cut, 0.62, STROKE, UP);
      vec2 sq = floor(b), f = fract(b);
      bool rise = mod(sq.x + sq.y, 2.0) == 0.0;
      float diag = rise ? f.y - f.x : f.y - (1.0 - f.x);
      if (abs(diag) <= cell.x * 0.75 && max(abs(b.x), abs(b.y)) < 2.0) put(cut * 0.92, 0.62, STROKE, rise ? RISE : FALL);
    }
    // points, and what they say
    if (max(abs(near.x), abs(near.y)) < 2.5) {
      int id = int(near.y + 2.0) * 5 + int(near.x + 2.0);
      float m = uMark[id], r = length(off);
      if (r < 0.075) put(cut * 1.1, 0.8, DOT, 0.0);
      float beat = 0.75 + 0.25 * sin(uTime * 4.0);
      if (m > 0.5 && m < 2.5) {
        vec3 tint = m > 1.5 ? vec3(1.00, 0.30, 0.26) : vec3(0.50, 0.92, 1.00);
        float ring = abs(r - 0.24 - 0.02 * beat);
        col += tint * exp(-r * r * 14.0) * 0.30 * beat;
        if (r < 0.10) put(tint, 1.0, RAMP, 0.0);
        else if (ring < 0.035) put(tint * beat, 0.8, DOT, 0.0);
      } else if (m > 2.5) {
        vec3 tint = m > 3.5 ? vec3(0.75, 0.62, 0.42) : vec3(1.00, 0.86, 0.44);
        float ring = abs(r - 0.47);
        if (m < 3.5) col += tint * exp(-r * r * 7.0) * 0.45;
        if (ring < (m > 3.5 ? 0.030 : 0.045)) put(tint, 0.9, DOT, 0.0);
      }
    }
  }

  // a butter lamp on each corner of the slab
  vec2 l = b - corner;
  if (length(l * vec2(1.0, 1.3)) < 0.16) put(vec3(0.62, 0.40, 0.18), 0.7, RAMP, 0.0);
  vec2 fl = (l - vec2(0.02 * sin(uTime * 7.0), 0.10)) * vec2(1.7, 0.85);
  if (length(fl) < 0.12) put(mix(vec3(1.0, 0.98, 0.85), vec3(1.0, 0.60, 0.18), smoothstep(0.02, 0.12, length(fl))), 1.0, RAMP, 0.0);

  for (int i = 0; i < 25; i++) {
    vec4 p = uPiece[i];
    if (p.z < 0.5 || p.w < 0.05) continue;
    vec2 q = (b - (p.xy - 2.0)) / p.w;
    if (abs(q.x) > 0.6 || abs(q.y) > 0.62) continue;
    float shade = smoothstep(0.56, 0.30, length(q + vec2(0.0, 0.08)));
    col = mix(col, vec3(0.02, 0.02, 0.05), 0.70 * shade); ink *= 1.0 - 0.75 * shade;
    if (p.z < 1.5) tiger(q, warm); else goat(q, warm);
  }
  type();
}`;
