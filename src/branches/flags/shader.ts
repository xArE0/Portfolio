import { COMMON } from '../../scene/shaders';

export const MAX_FLAGS = 10;

export const FLAGS_FRAG = COMMON + `
uniform vec4 uFlag[${MAX_FLAGS}];  // middle of the top edge, cloth, print
uniform vec2 uSize;     // half width and height of a flag
uniform float uGust[${MAX_FLAGS}], uBlow, uHz;
uniform vec4 uRope[4];  // height of the ends, height of the middle, half length, 1 if used
uniform int uFlags;

void inkOn(inout vec3 c, inout float k, vec3 to, float v) { c = to; k = v; }

// little pictures, each about 1 wide and 1 tall around the middle
void print_(int kind, vec2 q, inout vec3 c, inout float k) {
  if (kind == 1) { // a sky: sun and two clouds
    float r = length(q - vec2(0.16, 0.12));
    float a = atan(q.y - 0.12, q.x - 0.16);
    if (r < 0.17) inkOn(c, k, vec3(1.00, 0.88, 0.46), 1.0);
    else if (r < 0.30 && r > 0.21 && cos(a * 8.0 + uTime * 0.6) > 0.35) inkOn(c, k, vec3(1.00, 0.84, 0.42), 0.85);
    float cl = min(min(length((q - vec2(-0.22, -0.14)) * vec2(0.8, 1.2)) - 0.15, length(q - vec2(-0.03, -0.10)) - 0.15), box(q - vec2(-0.11, -0.22), vec2(0.26, 0.06)));
    if (cl < 0.0) inkOn(c, k, mix(vec3(0.72, 0.84, 1.00), vec3(1.0), sat(0.5 + q.y * 3.0 + 0.5)), 0.95);
  } else if (kind == 2) { // a momo on red achar
    vec2 p = q - vec2(0.0, -0.05);
    float pool = length((q - vec2(0.0, -0.20)) * vec2(0.92, 2.5));
    if (pool < 0.44) inkOn(c, k, mix(vec3(0.95, 0.30, 0.12), vec3(0.72, 0.10, 0.08), step(0.36, pool)), 0.9);
    float body = length(p * vec2(0.98, 1.25) - vec2(0.0, 0.02));
    if (body < 0.33 && p.y > -0.20) {
      float pleat = 0.5 + 0.5 * cos(atan(p.x, p.y + 0.42) * 26.0);
      inkOn(c, k, mix(vec3(0.72, 0.60, 0.50), vec3(1.00, 0.95, 0.86), sat(0.35 + 0.55 * pleat + p.y)), 0.65 + 0.3 * pleat);
      if (length(p - vec2(0.0, 0.215)) < 0.055) inkOn(c, k, vec3(0.80, 0.66, 0.54), 0.6);
    }
    // steam
    float s = p.x + 0.05 * sin(p.y * 16.0 - uTime * 2.4);
    if (p.y > 0.31 && p.y < 0.50 && (abs(s - 0.10) < 0.025 || abs(s + 0.10) < 0.025)) inkOn(c, k, vec3(0.48, 0.53, 0.66), 0.7);
    // chilli
    if (length((q - vec2(0.25, -0.20)) * vec2(1.0, 2.2)) < 0.07) inkOn(c, k, vec3(0.20, 0.62, 0.24), 0.9);
  } else if (kind == 3) { // a bottle of ketchup
    float w = q.y < 0.10 ? 0.19 : mix(0.19, 0.075, smoothstep(0.10, 0.27, q.y));
    if (q.y > -0.42 && q.y < 0.28 && abs(q.x) < w) {
      inkOn(c, k, mix(vec3(1.00, 0.36, 0.22), vec3(0.62, 0.05, 0.05), smoothstep(-0.10, 0.17, q.x)), 0.9);
      if (abs(q.x) > w - 0.030 || q.y < -0.385) inkOn(c, k, vec3(1.0, 0.90, 0.86), 0.9);
      if (q.y > -0.25 && q.y < 0.03) inkOn(c, k, vec3(1.00, 0.95, 0.88), 0.95);
      if (length((q - vec2(0.0, -0.12)) * vec2(1.0, 1.1)) < 0.085) inkOn(c, k, vec3(0.86, 0.12, 0.10), 0.95);
      if (abs(q.x) < 0.05 && abs(q.y + 0.025) < 0.020) inkOn(c, k, vec3(0.16, 0.55, 0.22), 0.9);
    }
    if (q.y >= 0.28 && q.y < 0.40 && abs(q.x) < 0.090) inkOn(c, k, vec3(1.0, 0.97, 0.92), 1.0);
    if (q.y >= 0.40 && q.y < 0.46 && abs(q.x) < 0.035) inkOn(c, k, vec3(1.0, 0.97, 0.92), 1.0);
  } else if (kind == 4) { // a mango with a leaf
    vec2 p = mat2(0.88, 0.47, -0.47, 0.88) * (q - vec2(0.0, -0.04));
    float r = length(p * vec2(0.92, 1.22) + vec2(0.0, 0.10 * p.x));
    if (r < 0.34) {
      vec3 m = mix(vec3(1.00, 0.58, 0.10), vec3(0.96, 0.24, 0.14), smoothstep(-0.05, 0.30, p.x + p.y * 0.6));
      m = mix(m, vec3(0.42, 0.66, 0.20), smoothstep(0.10, 0.34, -p.x + p.y * 0.4) * 0.8);
      if (length(p - vec2(-0.08, 0.10)) < 0.055) m = vec3(1.0, 0.95, 0.78);
      inkOn(c, k, m, r > 0.29 ? 0.65 : 0.9);
    }
    vec2 l = mat2(0.80, -0.60, 0.60, 0.80) * (q - vec2(0.17, 0.33));
    if (abs(l.y) < 0.075 * (1.0 - pow(abs(l.x) / 0.19, 2.0)) && abs(l.x) < 0.19) inkOn(c, k, abs(l.y) < 0.014 ? vec3(0.10, 0.32, 0.14) : vec3(0.16, 0.56, 0.24), 0.9);
    if (abs(q.x - 0.03 - (q.y - 0.24) * 0.3) < 0.022 && q.y > 0.22 && q.y < 0.36) inkOn(c, k, vec3(0.36, 0.20, 0.10), 0.8);
  }
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  vec2 P = vec2((uv.x - 0.5) * uAspect, uv.y) * uZoom;
  hour();
  sky(P, uHz);
  peaks(P, uHz - 0.03);
  ridge(P, 0.0, uHz - 0.005, 0.030, 3.0, mix(vec3(0.055, 0.110, 0.190), hazeCol * 0.7, dawn), 0.8);
  float g = 0.085 + 0.018 * sin(P.x * 3.7 + 1.0) - P.y;
  float reach = uRope[0].z;
  // the poles
  if (abs(abs(P.x) - reach) < 0.006 && P.y < uRope[0].x + 0.03 && g < 0.02) put(vec3(0.44, 0.28, 0.27), 0.8, STROKE, UP);
  if (g > 0.0) {
    float t = fbm(P * vec2(9.0, 24.0));
    put(mix(vec3(0.42, 0.32, 0.58), vec3(1.00, 0.82, 0.70), sat(1.2 * t + 0.10 - g * 2.0)), 0.24 + 0.5 * t, t > 0.52 ? RAMP : DASH, 0.0);
  }

  for (int i = 0; i < 4; i++) {
    vec4 r = uRope[i];
    if (r.w < 0.5 || abs(P.x) > r.z) continue;
    float t = P.x / r.z, y = mix(r.y, r.x, t * t);
    vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid;
    float slope = 2.0 * t * (r.x - r.y) / r.z;
    if (abs(P.y - y) < cell.y * 0.7) put(vec3(0.98, 0.86, 0.70), 0.8, STROKE, abs(slope) < 0.18 ? FLAT : slope > 0.0 ? RISE : FALL);
  }

  for (int i = 0; i < ${MAX_FLAGS}; i++) {
    if (i >= uFlags) break;
    vec4 f = uFlag[i];
    vec2 q = P - f.xy;
    float v = -q.y / uSize.y;
    if (v < -0.05 || v > 1.12 || abs(q.x) > uSize.x * 1.35) continue;
    // the cloth hangs from its top edge and swings more towards the bottom
    float blow = 0.35 + abs(uBlow) + 1.6 * uGust[i], ph = uTime * (2.0 + 1.2 * uGust[i]) + float(i) * 1.9;
    float side = uSize.x * v * v * (0.09 * uBlow + 0.05 * blow * sin(ph * 0.8));
    float u = (q.x - side) / uSize.x;
    float wave = sin(u * 4.6 - ph + v * 2.2);
    v += 0.018 * blow * wave * v;
    if (v < 0.0 || v > 1.0 + 0.015 * sin(u * 30.0) || abs(u) > 1.0) continue;
    float fold = sat(0.62 + 0.30 * wave * blow * (0.35 + 0.65 * v) + 0.10 * sin(u * 11.0 - ph * 1.3));
    vec3 c = (f.z > 4.5 ? vec3(0.36, 0.74, 0.98) : FLAG[int(f.z)]) * mix(vec3(0.52, 0.48, 0.66), vec3(1.05, 0.98, 0.92), fold);
    float k = 0.42 + 0.40 * fold, was = k;
    float hem = min(1.0 - abs(u), min(v, 1.0 - v) * uSize.y / uSize.x);
    if (hem < 0.055) { c *= 0.70; k = 0.75; }
    vec3 plain = c;
    print_(int(f.w), vec2(u * 0.5, (0.335 - v) * uSize.y / (2.0 * uSize.x)) * 1.24, c, k);
    if (c != plain) c *= mix(0.78, 1.04, fold);
    put(c, k, c == plain && hem < 0.055 ? STROKE : RAMP, abs(u) > 0.94 ? UP : FLAT);
    if (c == plain && hem >= 0.055) fam = fold < 0.55 ? STROKE : DASH, arg = UP;
  }
  type();
}`;
