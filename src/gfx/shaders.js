// All GLSL lives here. Budget rules (see docs/PERFORMANCE.md):
//  * light in the vertex shader for the world, per pixel only for dolls and friends
//  * at most 2 texture fetches in the world fragment shader
//  * no loops, no dependent reads; the only discard is the world keyhole
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(std140) uniform Frame {
  vec4 uTime;    // seconds, night 0..1, music beat pulse 0..1, festival 0..1
  vec4 uSun;     // direction, shadow strength
  vec4 uSunCol; vec4 uAmbSky; vec4 uAmbGnd;
  vec4 uTop; vec4 uMid; vec4 uLow;        // sky gradient; uLow.w = fog density
  vec4 uSeaA; vec4 uSeaB;
  vec4 uWho[4];  // player positions, w = radius of flower push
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
vec4 fogOf(vec3 w) { vec3 d = w - uEye.xyz; float l = length(d); float f = l * uLow.w; f = 1.0 - exp(-f * f); return vec4(sky(vec3(d.x, max(d.y, 0.0) * 0.5 + l * 0.02, d.z) / l), min(f, 0.93)); }
`;

// ------------------------------------------------------------------ the island
export const worldVS = HEAD + FOG + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aMat;
out vec4 vCol; out vec4 vFog; out vec3 vAmb; out vec3 vSunL; out vec2 vUV; out vec4 vMat; out vec2 vW; out float vKeep;
void main() {
  vec3 p = aPos;
  // keyhole: anything standing between the camera and the doll melts away in a cone
  vec3 ab = uCut.xyz - uEye.xyz, ap = p - uEye.xyz; float cl = max(length(ab), 0.01), ct = dot(ap, ab) / cl;
  vKeep = aMat.x * 99.0 + max((length(ap - ab * (ct / cl)) - mix(0.9, uCut.w, clamp(ct / cl, 0.0, 1.0))) * 1.4, (ct - cl + 1.6) * 1.2);
  float sw = aMat.y; float ph = uTime.x * 1.3 + p.x * 0.23 + p.z * 0.19;
  p.x += sin(ph) * sw * 0.16; p.z += cos(ph * 0.8) * sw * 0.12;
  vec3 n = aNrm.xyz;
  float nl = dot(n, uSun.xyz);
  vSunL = uSunCol.rgb * (max(nl, 0.0) * 0.78 + max(nl * 0.5 + 0.5, 0.0) * 0.22);
  vAmb = mix(uAmbGnd.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) + vec3(1.0, 0.72, 0.42) * max(aNrm.w, 0.0) * uTime.y * 0.95;
  vec3 v = normalize(uEye.xyz - p);
  float sp = pow(max(dot(n, normalize(v + uSun.xyz)), 0.0), 24.0) * aMat.z;
  vAmb += vec3(sp * 0.7) * uSunCol.rgb;
  vFog = fogOf(p); vCol = aCol; vMat = vec4(aMat.x, aMat.w, sp, aMat.z);
  vUV = p.xz / 512.0 + 0.5; vW = p.xz + p.y * 0.35;
  gl_Position = uVP * vec4(p, 1.0);
}`;
export const worldFS = HEAD + `
uniform sampler2D uGround; uniform sampler2D uPaint;
in vec4 vCol; in vec4 vFog; in vec3 vAmb; in vec3 vSunL; in vec2 vUV; in vec4 vMat; in vec2 vW; in float vKeep; out vec4 o;
void main() {
  if (vKeep < fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))))) discard;
  vec4 g = texture(uGround, vUV), p = texture(uPaint, vUV);
  vec3 alb = mix(vCol.rgb, g.rgb, vMat.x);
  float sh = mix(1.0, mix(1.0, g.a, uSun.w), vMat.x);
  float n = sin(vW.x * 1.9 + sin(vW.y * 1.3)) * sin(vW.y * 1.7 + sin(vW.x * 0.9));
  float aw = smoothstep(0.16, 0.50, p.a + n * 0.07);
  float lum = dot(alb, vec3(0.3, 0.55, 0.15));
  // asleep: moon-pearl porcelain. awake: full colour, kissed with the painter's own colour
  vec3 asleep = mix(vec3(lum), alb, 0.24) * vec3(0.72, 0.67, 0.80) + vec3(0.19, 0.16, 0.23);
  vec3 awake = mix(alb, p.rgb * (0.55 + lum * 0.6), 0.15 * vMat.x) * (1.0 + n * 0.045 * vMat.x);
  vec3 c = mix(asleep, awake, aw);
  // close-up grain: little rounded pebbles and petals in the ground, gone before they could shimmer
  vec2 q = (vUV - 0.5) * 512.0 * 2.9; float fine = vMat.x * (1.0 - smoothstep(0.10, 0.45, length(fwidth(q))));
  q.x += mod(floor(q.y), 2.0) * 0.5;
  vec2 id = floor(q); float h = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5);
  float stone = smoothstep(0.50, 0.24, length(fract(q) - 0.5 - (vec2(h, fract(h * 17.0)) - 0.5) * 0.45));
  c *= 1.0 + (stone * (fract(h * 7.0) - 0.45) * 0.11 + (h - 0.5) * 0.035) * fine;
  c *= vAmb + vSunL * sh;
  float edge = aw * (1.0 - aw) * 4.0;
  c += p.rgb * edge * edge * (0.34 + 0.16 * sin(uTime.x * 3.0 + n * 6.0)) * mix(0.35, 1.0, vMat.x);
  c = mix(c, vCol.rgb * (0.82 + uTime.y * 0.55), vCol.a * (0.25 + 0.75 * uTime.y));
  float tw = fract(sin(dot(floor(vW * 7.0), vec2(12.99, 78.23))) * 43758.5);
  c += vMat.y * smoothstep(0.965, 1.0, sin(tw * 6.28 + uTime.x * (1.0 + tw * 2.0)) * 0.5 + 0.5) * step(0.72, tw) * 0.8;
  o = vec4(mix(c, vFog.rgb, vFog.a), 1.0);
}`;

// ------------------------------------------------------------------ infinite meadow: no instance buffers at all
export const meadowVS = HEAD + FOG + `
uniform sampler2D uHeight; uniform sampler2D uPaint; uniform int uGrid;
layout(location=0) in vec4 aPos; // xyz + kind: 0 blade, 1 stem, 2 petal, 3 heart
out vec3 vCol; out vec4 vFog;
vec4 h4(vec2 p) { vec4 q = fract(vec4(p.xyx, p.y + 0.37) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
void main() {
  float sp = uFocus.w, G = float(uGrid);
  vec2 ij = vec2(float(gl_InstanceID % uGrid), float(gl_InstanceID / uGrid));
  vec2 cell = floor(uFocus.xy / sp) + ij - G * 0.5;
  vec4 h = h4(cell + 512.0);
  vec2 w = (cell + h.xy) * sp;
  vec2 uv = w / 512.0 + 0.5;
  vec2 hm = textureLod(uHeight, uv * (256.0 / 257.0) + 0.5 / 257.0, 0.0).rg;
  vec4 pt = textureLod(uPaint, uv, 0.0);
  float aw = smoothstep(0.18, 0.62, pt.a + (h.w - 0.5) * 0.12);
  float both = smoothstep(0.76, 0.95, pt.a);              // two friends bloomed here
  float d = distance(w, uFocus.xy) / uFocus.z;
  vec3 root = vec3(w.x, hm.x, w.y);
  float facing = dot(root - uEye.xyz, uFwd.xyz);
  float fl = step(0.52, h.z), k = aPos.w;                 // flower or grass?
  float keep = k < 0.5 ? 1.0 : fl;
  float size = smoothstep(0.25, 0.7, hm.y) * (1.0 - smoothstep(0.72, 1.0, d)) * step(0.0, facing + 1.0) * keep;
  float pop = aw * (1.0 + 0.35 * sin(min(aw, 1.0) * 3.14159));
  size *= k < 0.5 ? mix(0.42, 0.95 + h.w * 0.35, aw) * (1.0 - 0.35 * fl) : pop * (0.72 + h.w * 0.5 + both * 0.55);
  float a = h.w * 40.0, ca = cos(a), sa = sin(a);
  vec3 q = aPos.xyz * size; q.xz = vec2(q.x * ca + q.z * sa, -q.x * sa + q.z * ca);
  float bend = q.y * q.y * 0.55;
  q.x += bend * sin(uTime.x * 1.7 + w.x * 0.35 + w.y * 0.2); q.z += bend * cos(uTime.x * 1.3 + w.y * 0.4);
  q.y *= 1.0 + 0.10 * uTime.z * both;
  for (int i = 0; i < 4; i++) { vec2 dv = w - uWho[i].xz; float r = uWho[i].w, l = length(dv); float f = max(0.0, 1.0 - l / max(r, 0.01)) * step(abs(root.y - uWho[i].y), 1.5) * step(0.05, r); q.xz += dv / max(l, 0.05) * f * q.y * 1.1; q.y *= 1.0 - 0.55 * f; }
  vec3 p = root + q;
  vec3 leaf = mix(vec3(0.70, 0.70, 0.83), mix(vec3(0.33, 0.78, 0.60), vec3(0.62, 0.88, 0.52), h.z), aw) * (0.72 + 0.42 * min(aPos.y * 1.8, 1.0));
  vec3 petal = mix(mix(pt.rgb, vec3(1.0), h.x * 0.55), vec3(1.0, 0.86, 0.50), step(0.86, h.x)) * (0.90 + 0.16 * h.y); petal *= 0.80 + 0.8 * length(aPos.xz);
  vCol = k < 1.5 ? leaf : k < 2.5 ? petal : vec3(1.0, 0.88, 0.45);
  float lit = 1.0; vec3 L = uAmbSky.rgb + uSunCol.rgb * 0.72;
  vCol *= mix(L, max(L, vec3(1.0)), (k > 1.5 ? 1.0 : 0.0) * both * 0.9);
  vCol += (k > 1.5 ? 1.0 : 0.0) * both * uTime.y * pt.rgb * (0.35 + 0.3 * uTime.z);
  vFog = fogOf(p);
  gl_Position = size < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(p, 1.0);
}`;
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
       : m == 5 ? vec4(1.0, 0.0, 0.6, 0.0) : m == 6 ? vec4(0.2, 0.0, 0.3, tint.w) : m == 7 ? vec4(0.6, 0.6, 1.0, 0.35) : vec4(0.05, 0.0, 0.5, 0.0);
  vCol = vec4(c, m == 7 ? 0.62 : 1.0);
  vFace = vec3(aUV * vec2(0.5) + vec2(mod(par.x, 2.0), floor(par.x * 0.5)) * 0.5, m == 4 ? 1.0 : 0.0);
  gl_Position = uVP * vec4(p, 1.0);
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
export const skyVS = HEAD + `out vec3 vD; void main() {
  vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vD = uFwd.xyz + uRight.xyz * mix(uFr.x, uFr.y, q.x) + uUp.xyz * mix(uFr.z, uFr.w, q.y);
  gl_Position = vec4(q * 2.0 - 1.0, 1.0, 1.0); }`;
export const skyFS = HEAD + `in vec3 vD; out vec4 o;
void main() {
  vec3 d = normalize(vD); vec3 c = sky(d);
  float s = dot(d, uSun.xyz);
  c += uSunCol.rgb * smoothstep(0.9965, 0.9985, s) * (1.0 - uTime.y) * 0.9;
  if (uTime.y > 0.02 && d.y > 0.0) {
    vec2 q = d.xz / (d.y + 0.35) * 46.0; vec2 g = floor(q); float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5);
    vec2 r = fract(q) - 0.5 - (vec2(fract(h * 57.0), fract(h * 91.0)) - 0.5) * 0.7;
    c += step(0.86, h) * smoothstep(0.13, 0.0, length(r)) * uTime.y * (0.6 + 0.4 * sin(uTime.x * 2.0 + h * 60.0));
    float m = dot(d, normalize(vec3(-uSun.x, uSun.y * 0.8, -uSun.z)));       // moon
    c += vec3(1.0, 0.95, 0.88) * (smoothstep(0.9972, 0.9982, m) + smoothstep(0.96, 1.0, m) * 0.18) * uTime.y;
    float band = sin(d.x * 5.0 + sin(d.z * 4.0 + uTime.x * 0.12) * 1.6 + uTime.x * 0.08); // aurora ribbons
    float au = smoothstep(0.35, 1.0, band) * smoothstep(0.12, 0.35, d.y) * smoothstep(0.95, 0.4, d.y);
    c += mix(vec3(0.35, 1.0, 0.78), vec3(1.0, 0.45, 0.85), 0.5 + 0.5 * sin(d.x * 3.0 + uTime.x * 0.2)) * au * uTime.y * (0.20 + 0.4 * uTime.w);
  }
  o = vec4(c, 1.0);
}`;
export const seaVS = HEAD + FOG + `layout(location=0) in vec2 aPos; out vec3 vP; void main() { vec3 p = vec3(aPos.x, 0.0, aPos.y); vP = p; gl_Position = uVP * vec4(p, 1.0); }`;
export const seaFS = HEAD + FOG + `
uniform sampler2D uHeight; in vec3 vP; out vec4 o;
void main() {
  vec2 uv = vP.xz / 512.0 + 0.5; float w = -texture(uHeight, uv * (256.0 / 257.0) + 0.5 / 257.0).r;
  float t = uTime.x; vec2 q = vP.xz;
  float a = sin(q.x * 0.42 + t * 0.9 + sin(q.y * 0.31 + t * 0.6) * 1.4), b = sin(q.y * 0.53 - t * 0.7 + sin(q.x * 0.37 - t * 0.5) * 1.6);
  vec3 d = uEye.xyz - vP; float l = length(d); d /= l;
  vec3 n = normalize(vec3(a * 0.05, 1.0, b * 0.05));
  float fr = 1.0 - max(dot(n, d), 0.0); fr = fr * fr * fr;
  vec3 c = mix(uSeaA.rgb, uSeaB.rgb, smoothstep(0.2, 5.5, w));
  c += (a * b) * 0.035;
  c = mix(c, sky(reflect(-d, n)), 0.16 + fr * 0.55);
  float net = abs(sin(q.x * 0.9 + b * 1.2 + t * 0.4) + sin(q.y * 1.1 + a * 1.2 - t * 0.3));
  c += smoothstep(0.16, 0.0, net) * 0.16 * exp(-l * 0.02) * uSunCol.rgb;                      // lazy caustic lace
  float gl = pow(max(dot(normalize(d + uSun.xyz), normalize(vec3(a * 0.16 + sin(q.x * 3.1 + t * 2.0) * 0.09, 1.0, b * 0.16 + sin(q.y * 3.7 - t * 2.3) * 0.09))), 0.0), 180.0);
  c += uSunCol.rgb * gl * 1.1;
  float foam = smoothstep(0.50, 0.0, w) + smoothstep(0.80, 0.98, sin(w * 4.2 - t * 1.1 + a * 0.5)) * smoothstep(2.6, 0.3, w) * 0.65;
  c = mix(c, vec3(1.0, 0.985, 1.0) * (uAmbSky.rgb + uSunCol.rgb * 0.6), min(foam, 1.0) * 0.85);
  float al = smoothstep(-0.05, 0.12, w) * mix(0.62, 1.0, smoothstep(0.1, 2.6, w));
  vec4 f = fogOf(vP);
  o = vec4(mix(c, f.rgb, f.a), al);
}`;
export const cloudVS = HEAD + `layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; out vec3 vCol; out vec4 vFog;
void main() {
  float i = float(gl_InstanceID), h = fract(sin(i * 91.7 + 3.1) * 4375.5), h2 = fract(sin(i * 47.3 + 1.7) * 9631.3);
  float a = i * 0.45 + h + uTime.x * 0.0022 * (0.6 + h2), r = 210.0 + h * 260.0;
  vec3 c = vec3(cos(a) * r, 74.0 + h2 * 70.0, sin(a) * r); float s = 11.0 + h * 15.0;
  float ca = cos(a), sa = sin(a); vec3 q = vec3(aPos.x * sa + aPos.z * ca, aPos.y, -aPos.x * ca + aPos.z * sa) * vec3(s, s * 0.72, s);
  vec3 n = vec3(aNrm.x * sa + aNrm.z * ca, aNrm.y, -aNrm.x * ca + aNrm.z * sa);
  vec3 d = normalize(c + q - uEye.xyz);
  float l = dot(n, uSun.xyz) * 0.5 + 0.5;
  vCol = mix(mix(uMid.rgb, uLow.rgb, 0.5) * 0.96, vec3(1.0, 0.97, 0.98) * (uSunCol.rgb * 0.5 + uAmbSky.rgb * 0.75), 0.25 + l * 0.72);
  vFog = vec4(sky(d), 0.16 + 0.24 * h);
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
  vUV = (vec2(mod(aEtc.y, 4.0), floor(aEtc.y / 4.0)) + vec2(q.x + 0.5, 0.5 - q.y)) * 0.25;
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
  vUV = (vec2(mod(aShape.x, 4.0), floor(aShape.x / 4.0)) + vec2(q.x + 0.5, 0.5 - q.y)) * 0.25; vCol = vec4(aCol.rgb * aCol.a, aCol.a); gl_Position = vec4(p, 0.0, 1.0); }`;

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
