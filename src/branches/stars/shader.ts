import { COMMON } from '../../scene/shaders';

export const MAX_STARS = 28;

export const STARS_FRAG = COMMON + `
uniform vec4 uStar[${MAX_STARS}];  // place, constellation, how lit
uniform vec4 uLink[${MAX_STARS}];  // both ends of a line
uniform vec2 uDrawn[${MAX_STARS}]; // how much of it is drawn, how lit
uniform int uStars, uLinks;
uniform float uHz;

const vec3 HUE[5] = vec3[5](vec3(0.46, 0.80, 1.00), vec3(1.00, 0.76, 0.40), vec3(0.62, 0.96, 0.66), vec3(1.00, 0.62, 0.78), vec3(0.80, 0.72, 1.00));

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  vec2 P = vec2((uv.x - 0.5) * uAspect, uv.y) * uZoom;
  hour();
  sky(P, uHz);

  vec2 cell = vec2(uAspect, 1.0) * uZoom / uGrid;
  for (int i = 0; i < ${MAX_STARS}; i++) {
    if (i >= uLinks) break;
    vec2 a = uLink[i].xy, v = uLink[i].zw - a;
    float len = length(v);
    // one character for every step along the longer way
    bool flat_ = abs(v.y / cell.y) < abs(v.x / cell.x);
    float t = flat_ ? (P.x - a.x) / v.x : (P.y - a.y) / v.y;
    if (t < 0.0 || t > uDrawn[i].x) continue;
    vec2 off = abs(P - a - v * t) / cell;
    if ((flat_ ? off.y : off.x) > 0.5) continue;
    float gap = 0.022 / len;
    if (t < gap || t > 1.0 - gap) continue;
    vec3 tint = HUE[int(mod(uDrawn[i].y, 10.0))]; float hot = floor(uDrawn[i].y / 10.0) * 0.1;
    // a spark runs along each line now and then
    float spark = exp(-pow((t - fract(uTime * 0.11 + float(i) * 0.37) * 1.6) * len * 26.0, 2.0));
    float slope = v.y / v.x;
    put(tint * (0.42 + 0.50 * hot + 0.6 * spark), 0.42 + 0.35 * hot + 0.3 * spark, STROKE, abs(slope) < 0.30 ? FLAT : abs(slope) > 2.6 ? UP : slope > 0.0 ? RISE : FALL);
  }
  for (int i = 0; i < ${MAX_STARS}; i++) {
    if (i >= uStars) break;
    vec4 s = uStar[i]; vec2 v = P - s.xy; float d = length(v);
    if (d > 0.13) continue;
    vec3 tint = HUE[int(mod(s.z, 5.0))];
    float beat = 0.86 + 0.14 * sin(uTime * (1.2 + 0.5 * h1(float(i))) + float(i) * 2.0), big = 1.0 + 0.9 * s.w;
    col += tint * (0.55 * exp(-d * d * 1500.0 / big) + 0.13 * exp(-d * 34.0 / big)) * beat;
    ink = max(ink, 0.8 * exp(-d * d * 1700.0 / big));
    float ray = 0.030 * big * beat;
    if (abs(v.x) < cell.x * 0.55 && abs(v.y) < ray) put(mix(tint, vec3(1.0), 0.4), 0.95 * (1.0 - abs(v.y) / ray) + 0.1, STROKE, UP);
    if (abs(v.y) < cell.y * 0.55 && abs(v.x) < ray) put(mix(tint, vec3(1.0), 0.4), 0.95, STROKE, FLAT);
    if (d < 0.0085 * big) put(mix(vec3(1.0), tint, 0.25), 1.0, RAMP, 0.0);
  }

  peaks(P, uHz - 0.30);
  // a snowy shoulder to lie back on, with a small fire
  float g = 0.075 + 0.022 * sin(P.x * 3.1 + 0.6) + 0.006 * n1(P.x * 24.0) - P.y;
  vec2 f = P - uHead - vec2(0.105, -0.020);
  float beat = 0.90 + 0.10 * sin(uTime * 9.0) * sin(uTime * 5.3);
  if (g > 0.0) {
    float t = fbm(P * vec2(9.0, 24.0));
    put(mix(vec3(0.070, 0.110, 0.240), vec3(0.340, 0.440, 0.700), sat(t + 0.2 - g * 3.0)), 0.18 + 0.42 * t, t > 0.52 ? RAMP : DASH, 0.0);
  }
  col += vec3(1.00, 0.52, 0.18) * exp(-dot(f, f) * 90.0) * 0.55 * beat;
  ink = max(ink, 0.4 * exp(-dot(f, f) * 160.0));
  float flame = abs(f.x + 0.006 * sin(uTime * 8.0 + f.y * 90.0)) - 0.017 * (1.0 - f.y / 0.052);
  if (f.y > -0.004 && f.y < 0.052 && flame < 0.0) put(mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.95, 0.70), sat(-flame * 70.0)), 0.95, STROKE, n2(f * 160.0 - vec2(0.0, uTime * 6.0)) > 0.5 ? RISE : FALL);
  if (f.y > -0.014 && f.y <= -0.003 && abs(f.x) < 0.026) put(vec3(0.42, 0.22, 0.14), 0.7, DASH, 0.0);
  type();
}`;
