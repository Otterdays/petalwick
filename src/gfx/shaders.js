// All GLSL lives here. Budget rules (see docs/PERFORMANCE.md):
//  * light in the vertex shader for the world, per pixel only for dolls and friends
//  * land and props are drawn by two programs. Props read one texture (the Bloom Map), land reads three small ones and does no maths for its pattern
//  * no loops, no dependent reads; the only discard is the world keyhole, and only chunks it touches pay for it (worldHoleFS)
import { SIZE, N } from '../world/terrain.js'; import { TILE } from './detail.js'; import { KERB } from '../world/ground.js'; import { PLAYERS_MAX, ATLAS_X, ATLAS_Y } from './layout.js';
const WIDE = SIZE.toFixed(1), HUV = `uv * (${(N - 1).toFixed(1)} / ${N.toFixed(1)}) + 0.5 / ${N.toFixed(1)}`; // the map in metres; where a point is in the height picture
const CELL = (k) => `(vec2(mod(${k}, ${ATLAS_X}.0), floor(${k} / ${ATLAS_X}.0)) + vec2(q.x + 0.5, 0.5 - q.y)) / vec2(${ATLAS_X}.0, ${ATLAS_Y}.0)`; // picture k of the atlas
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(std140) uniform Frame {
  vec4 uTime;    // seconds, night 0..1, music beat pulse 0..1, festival 0..1
  vec4 uSun;     // direction, shadow strength
  vec4 uSunCol; vec4 uAmbSky; vec4 uAmbGnd;
  vec4 uTop; vec4 uMid; vec4 uLow;        // sky gradient; uLow.w = fog density
  vec4 uSeaA; vec4 uSeaB;
  vec4 uWho[${PLAYERS_MAX}];  // player positions, w = radius of flower push
};
layout(std140) uniform View {
  mat4 uVP; vec4 uEye; vec4 uFwd; vec4 uRight; vec4 uUp;
  vec4 uFr;      // tangent-space frustum l r b t
  vec4 uFocus;   // meadow centre xz, radius, spacing
  vec4 uPix;     // viewport w h in pixels, ui scale, -
  vec4 uCut;     // who the camera is looking at, w = radius to keep clear
};
vec3 sky(vec3 d) {
  float y = max(d.y, 0.0);
  vec3 c = mix(uLow.rgb, uMid.rgb, smoothstep(0.0, 0.20, y));
  c = mix(c, uTop.rgb, smoothstep(0.14, 0.75, y));
  float s = max(dot(d, uSun.xyz), 0.0); s *= s; s *= s;
  return c + uSunCol.rgb * (s * s * 0.16);
}
`;
const FOG = `
vec4 fogOf(vec3 w) { vec3 d = w - uEye.xyz; float l = length(d); float f = l * uLow.w / (1.0 + max(uEye.y - 40.0, 0.0) * 0.007); f = 1.0 - exp(-f * f); return vec4(sky(vec3(d.x, max(d.y, 0.0) * 0.5 + l * 0.02, d.z) / l), min(f, 0.93)); }
`;

// Two states of the land. Asleep: moon-pearl porcelain. Awake: full colour, kissed with the painter's own.
const WAKE = `
vec3 wake(vec3 alb, vec3 who, float aw, float kiss) {
  float lum = dot(alb, vec3(0.3, 0.55, 0.15));
  return mix(mix(vec3(lum), alb, 0.24) * vec3(0.72, 0.67, 0.80) + vec3(0.19, 0.16, 0.23), mix(alb, who * (0.55 + lum * 0.6), kiss), aw);
}
`;
// Wind: broad waves that roll over the whole meadow. 0..1; the land and the tufts ask the same question, so the shine runs on where the tufts end.
const WIND = `
float gust(vec2 w) { float g = sin(dot(w, vec2(0.155, 0.095)) - uTime.x * 1.35 + 1.6 * sin(w.y * 0.055 + uTime.x * 0.21) + sin(w.x * 0.043)) * 0.5 + 0.5; return g * g; }
`;
// ------------------------------------------------------------------ the land: corners carry what it is made of (World.meshTerrain)
export const groundVS = HEAD + FOG + WIND + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aMat;
out vec4 vFog; out vec3 vAmb; out vec3 vSunL; out vec4 vUV; out vec4 vMat;
void main() {
  vec3 n = aNrm.xyz; float nl = dot(n, uSun.xyz);
  vSunL = uSunCol.rgb * (max(nl, 0.0) * 0.78 + max(nl * 0.5 + 0.5, 0.0) * 0.22);
  vAmb = mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) + vec3(1.0, 0.72, 0.42) * max(aNrm.w, 0.0) * uTime.y * 0.95;
  vec3 v = uEye.xyz - aPos; float l = length(v);
  vSunL *= 1.0 + gust(aPos.xz) * aMat.y * 0.13;                                 // the wind's shine
  vAmb += uSunCol.rgb * aMat.z * (0.10 + 1.1 * pow(max(dot(n, normalize(v / l + uSun.xyz)), 0.0), 40.0)); // wet sand
  vFog = fogOf(aPos); vMat = vec4((aCol.r - 0.5) * 12.0 - ${KERB}, aCol.g, aCol.b, aMat.w);
  vUV = vec4(aPos.xz / ${WIDE} + 0.5, aPos.xz / ${TILE.toFixed(1)});
  gl_Position = uVP * vec4(aPos, 1.0);
}`;
export const groundFS = HEAD + WAKE + `
uniform sampler2D uGround; uniform sampler2D uPaint; uniform sampler2D uDetail;
in vec4 vFog; in vec3 vAmb; in vec3 vSunL; in vec4 vUV; in vec4 vMat; out vec4 o;
void main() {
  vec4 g = texture(uGround, vUV.xy), p = texture(uPaint, vUV.xy), d = texture(uDetail, vUV.zw) - 0.5; // d: tufts, stones, ripples, rock
  float pv = vMat.x, e = fwidth(pv) + 0.02, on = smoothstep(e, -e, pv); // pv: metres from the middle of the kerb, negative on the paving
  float turf = max(1.0 - vMat.y - vMat.z - vMat.w, 0.0);
  // every pattern tints as well as shades: joints lean to rose, the feet of the grass to teal, never to grey
  vec3 k = mix(d.r * turf * vec3(0.78, 0.50, 0.66) + d.b * (vMat.y + vMat.w * 0.30) * vec3(0.24, 0.30, 0.34) + d.a * vMat.z * vec3(0.72, 0.80, 0.62), d.g * vec3(0.36, 0.52, 0.42), on);
  float q = pv / 0.27, kerb = smoothstep(1.0 + e * 2.6, 1.0 - e * 2.6, abs(q)) * 0.94;                     // a line of pink icing round everything paved
  vec3 alb = mix(g.rgb * (1.0 + k), vec3(1.0, 0.66, 0.80) * (1.06 - 0.30 * min(q * q, 1.0)), kerb);
  float aw = smoothstep(0.16, 0.50, p.a + (d.r + d.g) * 0.16), edge = aw * (1.0 - aw) * 4.0;
  vec3 c = wake(alb, p.rgb, aw, 0.15) * (vAmb + vSunL * mix(1.0, g.a, uSun.w));
  c += p.rgb * edge * edge * (0.36 + 0.14 * sin(uTime.x * 3.0 + vUV.z * 9.0));
  o = vec4(mix(c, vFog.rgb, vFog.a), 1.0);
}`;
// ------------------------------------------------------------------ everything that stands on it
export const worldVS = HEAD + FOG + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aMat;
out vec4 vCol; out vec4 vFog; out vec4 vLit; out vec2 vUV; out vec2 vW; out float vKeep;
void main() {
  vec3 p = aPos;
  // keyhole: anything standing between the camera and the doll melts away in a cone
  vec3 ab = uCut.xyz - uEye.xyz, ap = p - uEye.xyz; float cl = max(length(ab), 0.01), ct = dot(ap, ab) / cl;
  vKeep = max((length(ap - ab * (ct / cl)) - mix(0.9, uCut.w, clamp(ct / cl, 0.0, 1.0))) * 1.4, (ct - cl + 1.6) * 1.2);
  float sw = aMat.y; float ph = uTime.x * 1.3 + p.x * 0.23 + p.z * 0.19;
  p.x += sin(ph) * sw * 0.16; p.z += cos(ph * 0.8) * sw * 0.12;
  vec3 n = aNrm.xyz;
  float nl = dot(n, uSun.xyz);
  vec3 lit = uSunCol.rgb * (max(nl, 0.0) * 0.78 + max(nl * 0.5 + 0.5, 0.0) * 0.22);
  lit += mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) + vec3(1.0, 0.72, 0.42) * max(aNrm.w, 0.0) * uTime.y * 0.95;
  vec3 v = normalize(uEye.xyz - p);
  lit += pow(max(dot(n, normalize(v + uSun.xyz)), 0.0), 24.0) * aMat.z * 0.7 * uSunCol.rgb;
  vFog = fogOf(p); vCol = aCol; vLit = vec4(lit, aMat.w);
  vUV = p.xz / ${WIDE} + 0.5; vW = p.xz + p.y * 0.35;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const worldPixel = (hole) => HEAD + WAKE + `
uniform sampler2D uPaint;
in vec4 vCol; in vec4 vFog; in vec4 vLit; in vec2 vUV; in vec2 vW; in float vKeep; out vec4 o;
void main() {
${hole}  vec4 p = texture(uPaint, vUV);
  float n = sin(vW.x * 1.9 + sin(vW.y * 1.3)) * sin(vW.y * 1.7 + sin(vW.x * 0.9));
  float aw = max(smoothstep(0.16, 0.50, p.a + n * 0.07), min(1.0, vCol.a * 1.7)), edge = aw * (1.0 - aw) * 4.0; // things that glow never look asleep
  vec3 c = wake(vCol.rgb, p.rgb, aw, 0.0) * vLit.rgb;
  c += p.rgb * edge * edge * (0.34 + 0.16 * sin(uTime.x * 3.0 + n * 6.0)) * 0.35;
  c = mix(c, vCol.rgb * (0.82 + uTime.y * 0.55), vCol.a * (0.25 + 0.75 * uTime.y));
  float tw = fract(sin(dot(floor(vW * 7.0), vec2(12.99, 78.23))) * 43758.5);
  c += vLit.a * smoothstep(0.965, 1.0, sin(tw * 6.28 + uTime.x * (1.0 + tw * 2.0)) * 0.5 + 0.5) * step(0.72, tw) * 0.8;
  o = vec4(mix(c, vFog.rgb, vFog.a), 1.0);
}`;
// A shader that may discard cannot write depth early, so the whole island paid 1.3 ms for a hole a few metres wide.
export const worldFS = worldPixel('');
export const worldHoleFS = worldPixel('  if (vKeep < fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))))) discard;\n');

// ------------------------------------------------------------------ infinite meadow: no instance buffers at all
// Every plant works out where it stands from its number. uRect: the squares of the field this view can see (first x, first z, how many across), so nothing behind the camera is even asked.
const FIELD = HEAD + FOG + WAKE + WIND + `
uniform sampler2D uHeight; uniform sampler2D uPaint; uniform sampler2D uGround; uniform ivec4 uRect; uniform float uSpace;
layout(location=0) in vec4 aPos; out vec3 vCol;
vec4 h4(vec2 p) { vec4 q = fract(vec4(p.xyx, p.y + 0.37) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
vec3 L; vec4 h, pt, gd; vec3 root; float lush, fade, aw, away;
/** where plant gl_InstanceID stands and what the land is like there. false: nobody would see it */
bool plant() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0);
  vec2 cell = vec2(float(uRect.x + gl_InstanceID % uRect.z), float(uRect.y + gl_InstanceID / uRect.z));
  h = h4(cell + 4096.0); vec2 w = (cell + h.xy) * uSpace;
  float d = distance(w, uFocus.xy) / uFocus.z; if (d > 1.0) return false;
  vec2 uv = w / ${WIDE} + 0.5; vec4 hm = textureLod(uHeight, ${HUV}, 0.0); lush = hm.y; if (lush < 0.08 + 0.55 * h.z) return false;   // thin where the land is bare
  root = vec3(w.x, hm.x, w.y); vec3 e = root - uEye.xyz; away = dot(e, uFwd.xyz); float ex = dot(e, uRight.xyz);
  if (away < -1.0 || ex < away * uFr.x - 1.2 || ex > away * uFr.y + 1.2) return false;                                                // off the side of this view
  pt = textureLod(uPaint, uv, 0.0); gd = textureLod(uGround, uv, 0.0); aw = smoothstep(0.16, 0.50, pt.a + (h.w - 0.5) * 0.10); fade = 1.0 - smoothstep(0.55, 1.0, d);
  vec3 n = vec3(hm.z, sqrt(max(1.0 - dot(hm.zw, hm.zw), 0.0)), hm.w); float nl = dot(n, uSun.xyz);                                    // lit exactly as the land under it
  L = mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) + uSunCol.rgb * (max(nl, 0.0) * 0.78 + max(nl * 0.5 + 0.5, 0.0) * 0.22) * mix(1.0, gd.a, uSun.w);
  return true;
}
/** lean q (y = height over the root) with the wind, and away from whoever wades through */
void sway(inout vec3 q, float g) {
  float b = q.y * q.y * (0.22 + 1.5 * g) + sin(uTime.x * 3.1 + h.w * 30.0) * 0.05 * q.y; q.xz += vec2(0.85, 0.52) * b; q.y -= b * b * 0.6;
  for (int i = 0; i < ${PLAYERS_MAX}; i++) { vec2 dv = root.xz - uWho[i].xz; float r = uWho[i].w, l = length(dv); float f = max(0.0, 1.0 - l / max(r, 0.01)) * step(abs(root.y - uWho[i].y), 1.5) * step(0.05, r); q.xz += dv / max(l, 0.05) * f * q.y * 1.1; q.y *= 1.0 - 0.55 * f; }
}
void place(vec3 q) { vec3 p = root + q; vec4 f = fogOf(p); vCol = mix(vCol, f.rgb, f.a); gl_Position = uVP * vec4(p, 1.0); }
`;
/** a tuft of soft round-tipped blades, rooted in the colour of the land itself */
export const tuftVS = FIELD + `
void main() {                                                    // aPos: side -1 0 1, how far up 0..1, which blade, how wide here
  if (!plant()) return; float up = aPos.y, k = aPos.z, r = fract(h.x * 7.0 + k * 0.37), g = gust(root.xz);
  gd.rgb = mix(gd.rgb, vec3(0.50, 0.83, 0.55), (1.0 - min(lush * 1.35, 1.0)) * 0.55 * up);   // the last tufts before the sand stay green
  float drift = sin(root.x * 0.21 + 2.0 * sin(root.z * 0.13)) * sin(root.z * 0.17 + 1.0);
  float H = (0.13 + 0.23 * lush + 0.11 * h.w) * (1.0 + 0.32 * drift) * mix(0.62, 1.0, aw) * (0.72 + 0.42 * r) * fade, a = h.w * 40.0 + k * 1.75 + r;
  if (H < 0.02) return;
  vec2 dir = vec2(cos(a), sin(a)), side = normalize(vec2(-dir.y, dir.x) + uRight.xz * sign(dot(vec2(-dir.y, dir.x), uRight.xz) + 0.001) * 0.9);
  vec3 q = vec3(0.0, H * (up - 0.14 * up * up), 0.0); q.xz = dir * (0.05 + H * (0.12 + 0.62 * r) * up * up) + side * aPos.x * aPos.w * (0.030 + 0.0011 * away) * (0.6 + 1.3 * H);
  sway(q, g);
  vec3 base = wake(gd.rgb, pt.rgb, aw, 0.15);
  vCol = base * (0.74 + 0.40 * up + 0.12 * (h.z - 0.5)) + vec3(0.09, 0.085, 0.015) * up * up * aw + base * g * up * 0.20;
  vCol = mix(base, vCol, min(fade * 1.6, 1.0)) * L; place(q);
}`;
/** flowers: one mesh of six petals, a stem and a heart, bent into a daisy, a tulip, a clover ball or a bell. Each kind grows in drifts of its own */
export const flowerVS = FIELD + `
void main() {                                                    // aPos.w: 0 stem, 1 petal (across, along, which), 2 heart (round, up, -)
  if (!plant()) return; vec2 w = root.xz; float g = gust(w);
  float drift = 0.5 + 0.5 * sin(w.x * 0.16 + 2.2 * sin(w.y * 0.09)) * sin(w.y * 0.14 + 2.0 * sin(w.x * 0.07));
  if (h.z > lush * (0.16 + 0.95 * drift) || aw < 0.05) return;
  int kind = int(4.0 * fract(0.5 * sin(w.x * 0.047 + 1.3 * sin(w.y * 0.039)) + 0.5 * sin(w.y * 0.051) + 0.22 * h.x + 1.0));
  float both = smoothstep(0.76, 0.95, pt.a);                      // two friends bloomed here
  float pop = aw * (1.0 + 0.35 * sin(aw * 3.14159)) * fade, s = pop * (0.82 + h.w * 0.5 + both * 0.5) * (1.0 + 0.012 * away), H = pop * (0.30 + 0.16 * h.y + 0.10 * lush + (kind == 1 ? 0.04 : 0.0)); if (s < 0.05) return;
  float a = h.w * 40.0; vec2 dir = vec2(cos(a), sin(a)); vec3 top = vec3(dir.x * H * 0.22, H, dir.y * H * 0.22), q; vec3 col;
  if (kind == 3) top.xz += dir * 0.07 * s;
  if (aPos.w < 0.5) {                                            // the stem, always turned to the camera
    float t = aPos.y; q = vec3(top.x * t * t, H * (kind == 3 ? t * (1.32 - 0.32 * t * t) : t), top.z * t * t) + uRight.xyz * aPos.x * 0.014 * (1.0 + 0.05 * away);
    col = wake(gd.rgb, pt.rgb, aw, 0.0) * (0.62 + 0.30 * t);
  } else {
    float v = aPos.y, A = aPos.z * 1.0472 + a, r, y, wd; vec2 o = vec2(cos(A), sin(A)), t = vec2(-o.y, o.x);
    if (aPos.w > 1.5) { r = 0.052; y = 0.030 + 0.030 * v; q = vec3(aPos.x * r, y, aPos.z * r) * (kind == 0 ? 1.0 : 0.0); col = vec3(1.0, 0.83, 0.36) * (0.86 + 0.22 * v); }
    else {
      bool end = v > 0.9;
      if (kind == 0) { r = 0.028 + 0.150 * v; y = 0.024 + 0.05 * v * (1.0 - v) * 2.0; wd = end ? 0.036 : 0.064; col = mix(vec3(1.0, 0.965, 0.985), pt.rgb, 0.12 + 0.62 * step(0.55, h.x)); }
      else if (kind == 1) { r = 0.018 + 0.080 * sin(v * 2.45); y = 0.195 * v; wd = end ? 0.026 : 0.068; col = mix(pt.rgb, vec3(1.0, 0.80, 0.52), step(0.7, h.x) * 0.75); }
      else if (kind == 2) { float u = 0.12 + 0.80 * v; r = 0.098 * sin(3.14159 * u); y = 0.088 * (1.0 - cos(3.14159 * u)); wd = r * 0.60; col = mix(pt.rgb, vec3(0.86, 0.72, 1.0), 0.30 + 0.4 * h.x); }
      else { r = 0.014 + 0.105 * sin(min(v * 1.75, 1.25)) + 0.030 * v * v; y = 0.045 - 0.150 * v; wd = r * 0.60; col = mix(h.x < 0.5 ? vec3(0.72, 0.70, 1.0) : vec3(1.0, 0.74, 0.88), pt.rgb, 0.16); }
      q = vec3(o.x * r + t.x * wd * aPos.x, y, o.y * r + t.y * wd * aPos.x); col *= kind == 2 ? 0.74 + 0.36 * v : 0.80 + 0.26 * v; col *= 0.97 + 0.05 * float(int(aPos.z) & 1);
      if (kind == 0) q.y += (q.x * dir.x + q.z * dir.y) * -0.35;   // a daisy looks to one side
    }
    q = q * s + top; q.y *= 1.0 + 0.10 * uTime.z * both;
  }
  sway(q, g * 0.6);
  vCol = col * mix(L, max(L, vec3(1.0)), aPos.w > 0.5 ? both * 0.9 : 0.0) + (aPos.w > 0.5 ? both * uTime.y * (0.35 + 0.3 * uTime.z) : 0.0) * pt.rgb;
  place(q);
}`;
export const flatFS = `#version 300 es
precision mediump float; in vec3 vCol; out vec4 o; void main() { o = vec4(vCol, 1.0); }`;
export const plainFS = HEAD + `in vec3 vCol; in vec4 vFog; out vec4 o; void main() { o = vec4(mix(vCol, vFog.rgb, vFog.a), 1.0); }`;

// ------------------------------------------------------------------ dolls, ponies, cars, puffkins...
export const actorVS = HEAD + FOG + `
uniform sampler2D uBones; uniform int uRows[32]; uniform float uWing;
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in uvec4 aBone; layout(location=4) in vec2 aUV;
out vec4 vCol; out vec3 vN; out vec3 vP; out vec4 vFog; out vec4 vMat; out vec3 vFace; out vec3 vLocal;
void main() {
  int row = uRows[gl_InstanceID];
  vec4 tint = texelFetch(uBones, ivec2(0, row), 0), par = texelFetch(uBones, ivec2(1, row), 0);
  int a = 4 + int(aBone.x) * 3, b = 4 + int(aBone.y) * 3; float w = float(aBone.z) / 255.0;
  vec4 r0 = mix(texelFetch(uBones, ivec2(a, row), 0), texelFetch(uBones, ivec2(b, row), 0), w);
  vec4 r1 = mix(texelFetch(uBones, ivec2(a + 1, row), 0), texelFetch(uBones, ivec2(b + 1, row), 0), w);
  vec4 r2 = mix(texelFetch(uBones, ivec2(a + 2, row), 0), texelFetch(uBones, ivec2(b + 2, row), 0), w);
  vec4 q = vec4(aPos, 1.0);
  vec3 p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  vN = vec3(dot(r0.xyz, aNrm.xyz), dot(r1.xyz, aNrm.xyz), dot(r2.xyz, aNrm.xyz));
  vP = p; vLocal = aPos; vFog = fogOf(p);
  vec3 c = mix(aCol.rgb, aCol.rgb * tint.rgb, aCol.a);
  int m = int(aBone.w);
  vMat = m == 1 ? vec4(0.10, 0.0, 0.55, 0.0) : m == 2 ? vec4(0.55, 0.0, 0.7, 0.0) : m == 3 ? vec4(0.3, 1.0, 0.8, 0.0) : m == 4 ? vec4(0.10, 0.0, 0.45, 0.0)
       : m == 8 ? vec4(0.03, 0.0, 1.5, 0.0) : m == 5 ? vec4(1.0, 0.0, 0.6, 0.0) : m == 6 ? vec4(0.2, 0.0, 0.3, tint.w) : m == 7 ? vec4(0.6, 0.6, 1.0, 0.35) : vec4(0.05, 0.0, 0.5, 0.0);
  vCol = vec4(c, m == 7 ? 0.62 : 1.0);
  vFace = vec3(aUV * vec2(0.5) + vec2(mod(par.x, 2.0), floor(par.x * 0.5)) * 0.5, m == 4 ? 1.0 : 0.0);
  gl_Position = uVP * vec4(p, 1.0);
}`;
// Plush: fuzz is light caught on the edges, not strands. One smooth curve and a whisper of grain near by, no layers and no discard.
export const critterFS = HEAD + `
in vec4 vCol; in vec3 vN; in vec3 vP; in vec4 vFog; in vec4 vMat; in vec3 vFace; in vec3 vLocal; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye.xyz - vP), alb = vCol.rgb; float nv = max(dot(n, v), 0.0), fuzz = vFace.x, edge = 1.0 - nv;
  if (fuzz * vFace.y > 0.01) { vec3 g = floor(vLocal * vec3(150.0, 60.0, 150.0)); alb *= 1.0 + (fract(sin(dot(g, vec3(12.98, 78.23, 37.71))) * 43758.5) - 0.5) * 0.10 * vFace.y; }
  float ramp = smoothstep(-0.25 - 0.3 * fuzz, 0.55 + 0.15 * fuzz, dot(n, uSun.xyz));                                     // light creeps further round something soft
  vec3 c = alb * (mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) * 1.06 + uSunCol.rgb * ramp * 0.74 + vec3(0.14, 0.03, 0.07) * (1.0 - ramp));
  c += mix(alb, vec3(1.0), 0.45) * (uAmbSky.rgb + uSunCol.rgb * ramp * 0.6) * edge * edge * (0.12 + 0.38 * fuzz);
  c += uSunCol.rgb * pow(max(dot(n, normalize(v + uSun.xyz)), 0.0), 36.0) * vMat.x * 0.55;
  if (vMat.y > 0.0) c += step(0.75, fract(sin(dot(floor(vLocal * 95.0), vec3(12.98, 78.23, 37.71))) * 43758.5)) * vMat.y * 0.35;
  c = mix(c, vCol.rgb * 1.12, vMat.w); o = vec4(mix(c, vFog.rgb, vFog.a), 1.0);
}`;
// Critters: small animals without bone rows. Seven simple joints, every angle in the instance itself, so two hundred cost one tiny upload.
// joints: 0 body, 1 and 2 wings (or claws), 3 head, 4 tail, 5 and 6 the two pairs of legs
export const critterVS = HEAD + FOG + `
uniform vec3 uPiv[7];
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in uvec4 aBone;
layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; layout(location=8) in vec4 iD; // at+yaw, pitch roll size glow, tint+flap, legs nod turn tail
out vec4 vCol; out vec3 vN; out vec3 vP; out vec4 vFog; out vec4 vMat; out vec3 vFace; out vec3 vLocal;
vec3 rx(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 ry(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
vec3 rz(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
vec3 joint(vec3 p, int b) {
  if (b == 1 || b == 2) { float fold = step(2.0, iC.w), a = mix(iC.w, -1.0, fold); p.x *= mix(1.0, 0.45, fold); return rz(p, b == 1 ? a : -a); } // flap above 2 = wings folded away
  if (b == 3) return ry(rx(p, iD.y), iD.z);
  if (b == 4) return ry(p, iD.w);
  if (b == 5) return rx(p, iD.x);
  if (b == 6) return rx(p, -iD.x);
  return p;
}
vec3 body(vec3 p) { return ry(rx(rz(p, iB.y), iB.x), iA.w); }
void main() {
  int b = int(aBone.x), b2 = int(aBone.y), m = int(aBone.w); vec3 v = uPiv[b], p = joint(aPos - v, b) + v, n = joint(aNrm.xyz, b); float w = float(aBone.z) / 255.0;
  if (w > 0.02) { vec3 v2 = uPiv[b2]; p = mix(p, joint(aPos - v2, b2) + v2, w); n = mix(n, joint(aNrm.xyz, b2), w); } // skin stretches softly between two joints
  vP = body(p) * iB.z + iA.xyz; vN = body(n); vLocal = aPos; vFog = fogOf(vP); vFace = vec3(m == 1 ? 1.0 : 0.0, clamp(1.4 - length(uEye.xyz - vP) * 0.14, 0.0, 1.0), 0.0);
  vCol = vec4(mix(aCol.rgb, aCol.rgb * iC.rgb, aCol.a), 1.0);
  vMat = m == 5 ? vec4(1.0, 0.0, 0.6, 0.0) : m == 6 ? vec4(0.2, 0.0, 0.3, iB.w) : m == 3 ? vec4(0.3, 1.0, 0.8, 0.0) : vec4(0.10, 0.0, 0.55, iB.w * 0.6);
  gl_Position = uVP * vec4(vP, 1.0);
}`;
export const actorFS = HEAD + `
uniform sampler2D uFace;
in vec4 vCol; in vec3 vN; in vec3 vP; in vec4 vFog; in vec4 vMat; in vec3 vFace; in vec3 vLocal; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye.xyz - vP);
  if (dot(n, v) < 0.0 && vCol.a < 1.0) n = -n;
  vec3 alb = vCol.rgb;
  if (vFace.z > 0.99) { vec4 f = texture(uFace, vFace.xy); alb = alb * (1.0 - f.a) + f.rgb; }
  float nl = dot(n, uSun.xyz);
  float ramp = smoothstep(-0.25, 0.55, nl);                                   // soft doll-plastic terminator
  vec3 L = mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) * 1.06 + uSunCol.rgb * ramp * 0.74;
  vec3 c = alb * L;
  c += alb * vec3(0.20, 0.04, 0.09) * (1.0 - ramp) * 0.7;                     // warm bounce, never grey shadows
  float nv = max(dot(n, v), 0.0), rim = 1.0 - nv; rim *= rim * rim;
  c += mix(uMid.rgb, vec3(1.0), 0.55) * rim * vMat.z * 0.5;
  float nh = max(dot(n, normalize(v + uSun.xyz)), 0.0);
  c += uSunCol.rgb * pow(nh, 36.0) * vMat.x * 0.55;
  if (vMat.y > 0.0) {                                                         // glitter that winks as you turn
    vec3 g = floor(vLocal * 95.0); float h = fract(sin(dot(g, vec3(12.98, 78.23, 37.71))) * 43758.5);
    float t = sin(h * 90.0 + dot(v, vec3(23.0, 31.0, 17.0)) * 1.6 + uTime.x * 1.5);
    c += step(0.72, h) * smoothstep(0.62, 1.0, t) * vMat.y * 0.85;
  }
  c = mix(c, vCol.rgb * 1.12, vMat.w);
  o = vec4(mix(c, vFog.rgb, vFog.a), vCol.a);
}`;

// ------------------------------------------------------------------ sky, sea, clouds
// The sky's own suns are lower than the light's: children look at the horizon, not overhead. gold = how warm the hour is.
const SKYDIR = `
float goldOf() { return clamp((uLow.r - uLow.b) * 2.6 - 0.15, 0.0, 1.0); }
vec3 sunSeen(float gold) { return normalize(vec3(normalize(uSun.xz), mix(0.42, 0.13, gold)).xzy); }
vec3 moonSeen() { return normalize(vec3(-normalize(uSun.xz), 0.25).xzy); }
`;
// The sky pixel does nothing but the gradient: it covers half the screen, and on the N150 even branches that are
// never taken there cost real milliseconds. Everything that shines is a small quad of its own (heavensVS).
export const skyVS = HEAD + `out vec3 vD; void main() {
  vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vD = uFwd.xyz + uRight.xyz * mix(uFr.x, uFr.y, q.x) + uUp.xyz * mix(uFr.z, uFr.w, q.y);
  gl_Position = vec4(q * 2.0 - 1.0, 1.0, 1.0); }`;
export const skyFS = HEAD + `in vec3 vD; out vec4 o; void main() { o = vec4(sky(normalize(vD)), 1.0); }`;
// Sun, moon, shooting star and stars, no buffers: quad 0 is the sun, 1 the moon, 2 the shooting star, the rest stars.
// Drawn after the sky, far behind everything, premultiplied: alpha 0 adds light, alpha 1 paints over.
export const heavensVS = HEAD + SKYDIR + `out vec2 vQ; flat out vec4 vA; flat out int vKind; out vec4 vFog;
void main() {
  int i = gl_VertexID / 6, v = gl_VertexID % 6; vKind = min(i, 3); vFog = vec4(0.0);
  vec2 q = vec2(v == 1 || v == 2 || v == 4 ? 1.0 : -1.0, v == 2 || v == 4 || v == 5 ? 1.0 : -1.0);
  float night = uTime.y, gold = goldOf(), px = (uFr.w - uFr.z) / uPix.y, fade = 0.0;
  vec3 dir = vec3(0.0, 1.0, 0.0), ax = vec3(1.0, 0.0, 0.0), ay = vec3(0.0, 0.0, 1.0); vec2 size = vec2(0.0); vA = vec4(0.0);
  if (i < 2) {
    dir = i == 0 ? sunSeen(gold) : moonSeen(); ax = normalize(cross(dir, vec3(0.0, 1.0, 0.0))); ay = cross(ax, dir);
    size = vec2(i == 0 ? 0.36 : 0.40); fade = i == 0 ? 1.0 - night : night; vA = vec4(fade, gold, 0.0, 0.0);
  } else if (i == 2) {   // a shooting star every few seconds, far more often at the festival
    float n = floor(uTime.x / 3.0), f = fract(uTime.x / 3.0) * 3.0 / 1.3;
    vec3 h = fract(sin(n * vec3(91.7, 47.3, 23.1)) * 4375.5);
    vec3 start = normalize(vec3(cos(h.x * 6.283), 0.20 + 0.26 * h.y, sin(h.x * 6.283)));
    vec3 way = normalize(cross(start, vec3(0.0, 1.0, 0.0)) * (h.z < 0.5 ? -1.0 : 1.0) - vec3(0.0, 0.42, 0.0));
    fade = f < 1.0 ? sin(f * 3.14159) * night * max(step(0.66, fract(h.x * 13.0)), uTime.w) : 0.0;
    dir = start + way * (f * 0.32 - 0.16 - 0.065); ax = -way; ay = normalize(cross(dir, way)); size = vec2(0.072, 0.0065); vA = vec4(fade);
  } else {
    float k = float(i);
    vec4 h = fract(sin(k * vec4(12.9898, 78.233, 37.719, 4.1414)) * 43758.5453);
    float up = 0.04 + 0.92 * h.y, az = h.x * 6.28319; dir = vec3(cos(az) * sqrt(1.0 - up * up), up, sin(az) * sqrt(1.0 - up * up));
    bool big = h.z > 0.93; float wink = 0.6 + 0.4 * sin(uTime.x * 2.0 + h.w * 60.0);
    ax = normalize(cross(dir, vec3(0.0, 1.0, 0.0))); ay = cross(ax, dir);
    size = vec2(px * (big ? 7.0 + 3.0 * wink : 2.2 + 1.2 * h.w));
    fade = night * smoothstep(0.04, 0.12, up) * step(dot(dir, moonSeen()), 0.994);
    vec3 tint = mix(vec3(1.0), mix(vec3(1.0, 0.62, 0.86), vec3(1.0, 0.84, 0.46), step(0.5, fract(h.w * 13.0))), big ? 0.7 : 0.25);
    vA = vec4(tint * fade * (big ? 0.6 + 0.55 * wink : wink), big ? 1.0 : 0.0);
  }
  vQ = q;
  vec3 p = uEye.xyz + (dir + ax * q.x * size.x + ay * q.y * size.y) * 1000.0;
  gl_Position = fade > 0.003 ? uVP * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const heavensFS = HEAD + `in vec2 vQ; flat in vec4 vA; flat in int vKind; in vec4 vFog; out vec4 o;
void main() {
  if (vKind == 3) {                                                           // stars: small round ones, and big four-pointed ones
    float s = vA.w > 0.5 ? smoothstep(1.25, 0.45, sqrt(abs(vQ.x)) + sqrt(abs(vQ.y))) : max(0.0, 1.0 - length(vQ));
    o = vec4(vA.rgb * s, 0.0);
  } else if (vKind == 2) {                                                    // shooting star, head at the left end of the quad
    float t = clamp(vQ.x * 0.5 + 0.5, 0.0, 1.0), l = length(vec2(max(0.0, abs(vQ.x) - 0.9) * 11.0, vQ.y));
    o = vec4(mix(vec3(1.0, 0.95, 0.80), vec3(1.0, 0.55, 0.85), t) * smoothstep(1.0 - t * 0.75, 0.0, l) * (1.0 - t) * vA.x * 1.4, 0.0);
  } else if (vKind == 0) {                                                    // the sun: a soft gold bead in a pearly halo
    float r = length(vQ) * 0.36, gold = vA.y;
    float g = max(0.0, 1.0 - r / 0.36); g *= g * g * (0.62 + 0.2 * gold) * vA.x;
    float disc = smoothstep(0.064, 0.056, r) * vA.x, ring = max(0.0, 1.0 - abs(r - 0.17) * 55.0);
    vec3 halo = mix(vec3(1.0, 0.92, 0.86), vec3(1.0, 0.76, 0.56), gold);
    vec3 bow = (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) - r * 140.0)) * ring * ring * 0.12 * vA.x;
    o = vec4(halo * g * (1.0 - disc) + bow + vec3(1.0, 0.97, 0.84) * disc, g * (1.0 - disc) + disc);
  } else {                                                                    // the moon: a storybook crescent, its dark side still softly there
    float g = max(0.0, 1.0 - length(vQ)); g *= g;
    vec2 uv = vQ * (0.40 / 0.068); float disc = smoothstep(1.04, 0.96, length(uv)) * vA.x;
    float lit = smoothstep(-0.07, 0.07, length(uv - vec2(0.46, 0.24)) - 0.90);
    float spot = smoothstep(0.24, 0.16, length(uv - vec2(-0.52, -0.30))) + smoothstep(0.15, 0.09, length(uv - vec2(-0.30, -0.66))) + smoothstep(0.12, 0.07, length(uv - vec2(-0.72, 0.12)));
    vec3 face = mix(vec3(0.56, 0.48, 0.80), vec3(1.0, 0.94, 0.84) - spot * vec3(0.07, 0.11, 0.06), lit);
    o = vec4(vec3(0.62, 0.42, 0.72) * g * 0.6 * vA.x * (1.0 - disc) + face * disc, disc);
  }
}`;
// distant horizon: cloud banks, floating isles and thin high wisps, flat storybook shapes tinted by the hour.
// Geometry, not per-pixel maths: the sky fills half the screen and this barely does.
export const farVS = HEAD + SKYDIR + `layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; layout(location=2) in vec2 aEx; out vec3 vCol; out vec4 vFog;
void main() {
  vec3 p = aPos; float glow = aEx.x, haze = aCol.a;
  if (aEx.y >= 0.0) p.y += sin(uTime.x * 0.25 + aEx.y * 2.3) * 2.5;
  else if (aEx.y < -1.5) { p.y -= aEx.x * uTime.y; glow = 0.0; haze = mix(haze, 1.0, uTime.y); } // a wisp: thins to nothing at dusk so it never hides a star
  p.xz += uEye.xz * 0.8; // the horizon walks along, or the outer isles would reach it
  vec3 d = normalize(p - uEye.xyz);
  vec3 lit = aCol.rgb * (uAmbSky.rgb * 0.86 + uSunCol.rgb * 0.62 + 0.04) * mix(vec3(1.0), vec3(1.08, 0.90, 0.84), goldOf());
  vCol = mix(lit, sky(d), haze) + aCol.rgb * glow * uTime.y * 0.85;
  vFog = vec4(0.0); gl_Position = uVP * vec4(p, 1.0);
}`;
// The aurora is two ribbons of light hung round the sky and added on top, so stars shine through. No buffers, and
// nothing per pixel but the colour; drawn only at night. The second ribbon is for the festival.
export const auroraVS = HEAD + `out vec3 vCol; out vec4 vFog;
void main() {
  int v = gl_VertexID % 6, tier = (gl_VertexID / 6) % 2, k = gl_VertexID / 12, second = k / 160;
  float az = float(k % 160 + ((v == 1 || v == 2 || v == 4) ? 1 : 0)) / 160.0 * 6.28319, t = uTime.x;
  int row = tier + ((v == 2 || v == 4 || v == 5) ? 1 : 0);                   // 0 hem, 1 bright, 2 faded out above
  float s = float(second), el = 0.13 + s * 0.17 + 0.05 * sin(az * 5.0 + t * 0.13 + s * 2.0) + 0.035 * sin(az * 3.0 - t * 0.10);
  float band = clamp(sin(az * 4.0 - t * 0.07 + sin(az * 3.0) * 1.5 + s * 2.6) * 0.75 + 0.35 + uTime.w * 0.35, 0.0, 1.0);
  el += row == 0 ? -0.025 * band : row == 1 ? 0.022 * band : (0.17 + 0.04 * sin(az * 11.0 + t * 0.3)) * band;
  float ray = 0.66 + 0.34 * sin(az * 47.0 + sin(az * 13.0 - t * 0.6) * 2.0);
  vec3 low = mix(vec3(0.30, 1.0, 0.76), vec3(1.0, 0.55, 0.80), s), high = mix(vec3(1.0, 0.45, 0.88), vec3(0.72, 0.55, 1.0), s);
  vCol = (row == 1 ? low * ray : high * (0.25 * ray)) * (row == 0 ? 0.0 : row == 2 ? 0.12 : 1.0) * band * uTime.y * mix(0.30 + 0.34 * uTime.w, 0.55 * uTime.w, s);
  vFog = vec4(0.0); gl_Position = uVP * vec4(uEye.xyz + vec3(cos(az), tan(el), sin(az)) * 900.0, 1.0);
}`;
export const seaVS = HEAD + FOG + `layout(location=0) in vec2 aPos; out vec3 vP; void main() { vec3 p = vec3(aPos.x, 0.0, aPos.y); vP = p; gl_Position = uVP * vec4(p, 1.0); }`;
// Two copies of one small wave picture, different in size and turned, drift through each other: they never line up, and far away the mipmaps calm them.
export const seaFS = HEAD + FOG + `
uniform sampler2D uHeight; uniform sampler2D uWater; in vec3 vP; out vec4 o;
void main() {
  vec2 q = vP.xz, uv = q / ${WIDE} + 0.5; float w = -texture(uHeight, ${HUV}).r, t = uTime.x;
  vec4 a = texture(uWater, q * 0.047 + vec2(t * 0.011, t * 0.007)) - 0.5, b = texture(uWater, vec2(q.x * 0.0151 + q.y * 0.0113, q.y * 0.0151 - q.x * 0.0113) + vec2(-t * 0.0035, t * 0.0045)) - 0.5;
  vec3 d = uEye.xyz - vP; float l = length(d); d /= l; float calm = 1.0 / (1.0 + l * 0.006); vec2 s = (a.xy + b.xy) * calm;
  vec3 n = normalize(vec3(s.x * 0.30, 1.0, s.y * 0.30));
  float fr = 1.0 - max(dot(n, d), 0.0); fr = fr * fr * fr;
  float broad = b.a + 0.5 * sin(q.x * 0.0105 + 2.0 * sin(q.y * 0.0083)) * sin(q.y * 0.0127 + 1.7 * sin(q.x * 0.0061)); // slow patches of light and dark, as wide as an island
  vec3 c = mix(uSeaA.rgb, uSeaB.rgb, smoothstep(0.1, 5.2, w + b.a * 1.2)) * (1.0 + broad * 0.10 + (s.x + s.y) * 0.16);
  c = mix(c, sky(reflect(-d, n)), 0.12 + fr * 0.58);
  float shoal = smoothstep(4.2, 0.2, w) * exp(-l * 0.012), lace = (a.z + 0.5) * (b.z + 0.62);
  c += lace * (0.10 + 0.55 * shoal) * exp(-l * 0.009) * uSunCol.rgb;                         // sunlight dancing on the bottom
  float gl = max(dot(normalize(d + uSun.xyz), n), 0.0); gl *= gl; gl *= gl; gl *= gl; gl *= gl; gl *= gl; gl *= gl;
  c += uSunCol.rgb * gl * gl * 0.9 * (0.4 + a.a);
  // foam: a thick lacy hem, and two thin lines that keep coming in
  float in1 = fract(w * 0.62 + t * 0.13 + b.a * 0.55), roll = smoothstep(0.80, 0.97, in1) * smoothstep(1.0, 0.985, in1) * smoothstep(2.5, 0.5, w);
  float foam = smoothstep(0.10, -0.12, w - 0.16 - a.a * 0.42 - 0.05 * sin(t * 0.9 + b.x * 9.0)) + roll * smoothstep(-0.12, 0.26, a.a) * 0.75;
  c = mix(c, vec3(1.0, 0.985, 1.0) * (uAmbSky.rgb + uSunCol.rgb * 0.6), min(foam, 1.0) * 0.88);
  float al = smoothstep(-0.05, 0.10, w) * max(mix(0.50, 1.0, smoothstep(0.1, 2.8, w)), min(foam, 1.0) * 0.9);
  vec4 f = fogOf(vP);
  o = vec4(mix(c, f.rgb, f.a), al);
}`;
// Cumulus: the lumps are shaded as one soft body, flat underneath, with edges that melt into the sky.
export const cloudVS = HEAD + SKYDIR + `layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; out vec3 vCol; out vec4 vFog;
void main() {
  float i = float(gl_InstanceID), h = fract(sin(i * 91.7 + 3.1) * 4375.5), h2 = fract(sin(i * 47.3 + 1.7) * 9631.3);
  float a = i * 0.3927 + h * 0.3 + uTime.x * 0.0022 * (0.6 + h2), r = 220.0 + h * 250.0;
  vec3 c = vec3(cos(a) * r, 52.0 + h2 * h2 * 100.0, sin(a) * r); float s = 12.0 + h * 15.0;
  float ca = cos(a), sa = sin(a); vec3 m = aPos; m.x *= (gl_InstanceID & 1) == 0 ? 1.0 : -1.0; vec3 nm = aNrm.xyz; nm.x *= (gl_InstanceID & 1) == 0 ? 1.0 : -1.0;
  m.y = m.y < -0.30 ? -0.30 + (m.y + 0.30) * 0.16 : m.y;
  vec3 q = vec3(m.x * sa + m.z * ca, m.y, -m.x * ca + m.z * sa) * vec3(s, s * 0.78, s);
  // shade and fade by where a vertex is in the whole cloud, not by its own lump: overlapping lumps then agree, with no glassy seams
  vec3 body = vec3(m.x * 0.30, m.y * 1.3 + 0.12, m.z * 0.8);
  vec3 bn = vec3(body.x * sa + body.z * ca, body.y, -body.x * ca + body.z * sa);
  vec3 n = mix(vec3(nm.x * sa + nm.z * ca, nm.y, -nm.x * ca + nm.z * sa), bn, 0.7);
  vec3 d = normalize(c + q - uEye.xyz), dc = normalize(c - uEye.xyz), side = normalize(cross(dc, vec3(0.0, 1.0, 0.0)));
  float out2 = length(vec2(dot(q, side) / 2.15, dot(q, cross(side, dc)) / 0.95)) / s;   // 0 at the heart, 1 at the outline
  float gold = goldOf(); vec3 sun = normalize(mix(sunSeen(gold), moonSeen(), uTime.y));
  float up = smoothstep(-0.45, 0.85, n.y * 0.8 + dot(n, sun) * 0.35);
  vec3 lum = uSunCol.rgb * 0.72 + uAmbSky.rgb * 0.82;
  vec3 top = min(lum * mix(vec3(1.04, 1.0, 1.02), vec3(1.14, 0.90, 0.84), gold), 1.04);
  vec3 base = mix(uMid.rgb, mix(vec3(1.0, 0.70, 0.84), vec3(1.0, 0.62, 0.66), gold) * lum, 0.62);
  vCol = mix(base, top, up);
  float rim = smoothstep(0.30, 1.10, out2), back = max(dot(d, sun), 0.0); back *= back; back *= back;
  vCol += mix(vec3(1.0, 0.80, 0.86), vec3(1.0, 0.72, 0.42), gold) * rim * rim * (0.04 + back * 0.5 + gold * 0.14) * min(lum.b, 1.0);
  vFog = vec4(sky(d), clamp(0.04 + 0.14 * h + 0.58 * rim * rim, 0.0, 0.88));
  gl_Position = uVP * vec4(c + q, 1.0);
}`;

// ------------------------------------------------------------------ soft contact shadows, sprites, beams, ui
export const blobVS = HEAD + `layout(location=0) in vec4 aPos; layout(location=1) in vec4 aNrm; out vec2 vQ; out float vA;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vQ = q; vA = aNrm.w;
  vec3 n = aNrm.xyz, t = normalize(vec3(n.y, -n.x, 0.0)), b = cross(t, n);
  gl_Position = uVP * vec4(aPos.xyz + n * 0.05 + (t * q.x + b * q.y) * aPos.w, 1.0); gl_Position.z -= 0.0006 * gl_Position.w; }`;
export const blobFS = HEAD + `in vec2 vQ; in float vA; out vec4 o; void main() { float d = 1.0 - min(dot(vQ, vQ), 1.0); o = vec4(vec3(0.27, 0.13, 0.38) * d * vA, d * vA); }`;

// One program for every sparkle in the game. life > 0: ballistic particle. life = 0: permanent lamp glow. life < 0: permanent bobbing star.
export const spriteVS = HEAD + `
layout(location=0) in vec4 aPos;  // xyz, size
layout(location=1) in vec4 aVel;  // xyz, birth time
layout(location=2) in vec4 aCol;  // rgb, additive
layout(location=3) in vec4 aEtc;  // life, shape, gravity, spin
out vec2 vUV; out vec4 vCol;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) - 0.5;
  float life = aEtc.x, size = aPos.w, al = 1.0, rot = 0.0; vec3 p = aPos.xyz;
  if (life > 0.0) {
    float t = uTime.x - aVel.w, k = t / life; if (k < 0.0 || k > 1.0) size = 0.0;
    float drag = (1.0 - exp(-t * 1.6)) / 1.6;
    p += aVel.xyz * drag; p.y -= 0.5 * aEtc.z * t * t;
    p.xz += vec2(sin(t * 2.3 + aPos.x * 9.0), cos(t * 1.9 + aPos.z * 7.0)) * 0.10 * t;
    size *= smoothstep(0.0, 0.12, k) * (1.0 - 0.55 * k); al = 1.0 - k * k; rot = aEtc.w * t;
  } else if (life < 0.0) {
    p.y += sin(uTime.x * 1.8 + p.x) * 0.16; rot = sin(uTime.x * 1.1 + p.z) * 0.3; size *= 1.0 + 0.08 * sin(uTime.x * 4.0 + p.x);
  } else { al = uTime.y * (0.9 + 0.1 * sin(uTime.x * 1.5 + p.x)); if (uTime.y < 0.03) size = 0.0; }
  float c = cos(rot), s = sin(rot); vec2 r = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * size;
  float dist = dot(p - uEye.xyz, uFwd.xyz); al *= smoothstep(0.4, 1.4, dist) * (life < 0.0 ? smoothstep(95.0, 60.0, dist) : 1.0);
  vUV = ${CELL('aEtc.y')};
  vCol = vec4(aCol.rgb * al, al * (1.0 - aCol.a));
  gl_Position = size <= 0.0 || al <= 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(p + uRight.xyz * r.x + uUp.xyz * r.y, 1.0);
}`;
export const spriteFS = HEAD + `uniform sampler2D uAtlas; in vec2 vUV; in vec4 vCol; out vec4 o; void main() { vec4 t = texture(uAtlas, vUV); o = vec4(t.rgb * vCol.rgb, t.a * vCol.a); }`;

export const fxVS = HEAD + `layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; uniform vec4 uAt; uniform vec4 uTint; uniform float uBeam; out vec4 vCol;
void main() { vec3 p = aPos * vec3(uAt.w, 1.0, uAt.w) + uAt.xyz; vCol = aCol * uTint; float d = distance(p, uEye.xyz); vCol.a *= smoothstep(2.0, 14.0, d); if (uBeam > 0.5) { float k = abs(dot(normalize(aPos.xz), normalize(p.xz - uEye.xz))); vCol.a *= k * k * k; } gl_Position = uVP * vec4(p, 1.0); }`;
export const fxFS = HEAD + `in vec4 vCol; out vec4 o; uniform float uAdd; void main() { o = vec4(vCol.rgb * vCol.a, vCol.a * (1.0 - uAdd)); }`;

export const uiVS = HEAD + `layout(location=0) in vec4 aRect; layout(location=1) in vec4 aCol; layout(location=2) in vec2 aShape; out vec2 vUV; out vec4 vCol;
void main() { vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) - 0.5; float c = cos(aShape.y), s = sin(aShape.y);
  vec2 r = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * aRect.zw; vec2 p = (aRect.xy + r) / uPix.xy * 2.0 - 1.0;
  vUV = ${CELL('aShape.x')}; vCol = vec4(aCol.rgb * aCol.a, aCol.a); gl_Position = vec4(p, 0.0, 1.0); }`;

// ------------------------------------------------------------------ post: dream glow + upscale + grade, 3 tiny passes and 1 full
const FS_TRI = `#version 300 es
precision highp float; out vec2 vUV; void main() { vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUV = q; gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); }`;
export const postVS = FS_TRI;
export const downFS = `#version 300 es
precision mediump float; uniform sampler2D uTex; uniform highp vec4 uS; in highp vec2 vUV; out vec4 o;
void main() { highp vec2 u = min(vUV * uS.xy, uS.xy - uS.zw * 1.5); vec3 c = (texture(uTex, u + uS.zw * vec2(-1.0, -1.0)).rgb + texture(uTex, u + uS.zw * vec2(1.0, -1.0)).rgb + texture(uTex, u + uS.zw * vec2(-1.0, 1.0)).rgb + texture(uTex, u + uS.zw).rgb) * 0.25;
  float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(0.82, 1.06, l * 0.62 + dot(c, vec3(0.3, 0.5, 0.2)) * 0.38), 1.0); }`;
export const blurFS = `#version 300 es
precision mediump float; uniform sampler2D uTex; uniform highp vec2 uD; in highp vec2 vUV; out vec4 o;
void main() { o = texture(uTex, vUV) * 0.227 + (texture(uTex, vUV + uD * 1.385) + texture(uTex, vUV - uD * 1.385)) * 0.316 + (texture(uTex, vUV + uD * 3.231) + texture(uTex, vUV - uD * 3.231)) * 0.0703; }`;
export const finalFS = `#version 300 es
precision mediump float; uniform sampler2D uTex; uniform sampler2D uBloom; uniform highp vec4 uS; uniform vec4 uGrade; in highp vec2 vUV; out vec4 o;
void main() {
  highp vec2 u = min(vUV * uS.xy, uS.xy - uS.zw * 0.5); vec3 c = texture(uTex, u).rgb, b = texture(uBloom, vUV).rgb;
  c += b * uGrade.x * (1.0 - c * 0.55);
  float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, uGrade.y);
  vec2 q = vUV - 0.5; c *= 1.0 - dot(q, q) * uGrade.z;
  o = vec4(c + uGrade.w, 1.0);
}`;
