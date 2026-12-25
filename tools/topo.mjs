// Draw the topographic map of Petalwick for the picture gallery: website/map/.
//   node tools/topo.mjs
// Writes website/map/topo.svg (contour lines, landmarks, labels) and website/map/shade.webp (the shaded land under it).
// Heights come straight from the game's terrain, so the map cannot drift from the island. No dependencies: the
// shade is written as a PPM and turned into WebP by ffmpeg (found on PATH, or at FFMPEG).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { buildTerrain, N, CELL, HALF, SEA, SUN, REGIONS } from '../src/world/terrain.js';
import { ISLES } from '../src/world/isles/land.js';
import { ISLE_SPOTS } from '../src/world/isles/index.js';
import { SITES } from '../src/world/places.js';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website', 'map');
fs.mkdirSync(out, { recursive: true });
const T = buildTerrain(), H = T.H, PX = 1024, SIDE = 1024; // 1 px = 1 m, world -512..512
const hAt = (x, z) => { // bilinear height in metres at world x, z
  const fi = (x + HALF) / CELL, fj = (z + HALF) / CELL; const i = Math.min(N - 2, Math.max(0, Math.floor(fi))), j = Math.min(N - 2, Math.max(0, Math.floor(fj)));
  const u = fi - i, v = fj - j, q = j * N + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + N] * (1 - u) + H[q + N + 1] * u) * v;
};
const lerp = (a, b, t) => a.map((c, k) => c + (b[k] - c) * t);
const LOW = [196, 232, 206], MID = [150, 212, 168], HIGH = [236, 222, 244], SNOW = [252, 246, 255], DEEP = [120, 186, 226], SHALLOW = [170, 224, 240];
const landColour = (h) => h < 6 ? lerp(LOW, MID, h / 6) : h < 40 ? lerp(MID, HIGH, (h - 6) / 34) : lerp(HIGH, SNOW, Math.min(1, (h - 40) / 40));

// 1. shaded land and sea, one pixel per metre
const rgb = Buffer.alloc(PX * SIDE * 3); 
for (let y = 0; y < SIDE; y++) for (let x = 0; x < PX; x++) {
  const wx = x - 512 + 0.5, wz = y - 512 + 0.5, h = hAt(wx, wz);
  const gx = (hAt(wx + 1, wz) - hAt(wx - 1, wz)) / 2, gz = (hAt(wx, wz + 1) - hAt(wx, wz - 1)) / 2;
  const nl = Math.hypot(gx, 1, gz), dot = Math.max(0, (-gx * SUN[0] + SUN[1] + -gz * SUN[2]) / nl);
  let c = h <= SEA ? lerp(SHALLOW, DEEP, Math.min(1, -h / 30)) : landColour(h);
  const k = h <= SEA ? 0.85 + 0.15 * dot : 0.62 + 0.38 * dot;
  const q = (y * PX + x) * 3; for (let a = 0; a < 3; a++) rgb[q + a] = Math.min(255, Math.round(c[a] * k));
}
const ppm = path.join(out, '_shade.ppm'); fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${PX} ${SIDE}\n255\n`), rgb]));
const ff = process.env.FFMPEG || 'ffmpeg';
const r = spawnSync(ff, ['-v', 'error', '-y', '-i', ppm, '-c:v', 'libwebp', '-quality', '88', path.join(out, 'shade.webp')]);
fs.unlinkSync(ppm); if (r.status !== 0) throw new Error('ffmpeg could not write shade.webp: ' + r.stderr);

// 2. contour lines by marching squares on a 4 m grid, joined into lines
const STEP = 2, G = Math.floor((N - 1) / STEP) + 1, gh = (i, j) => H[Math.min(N - 1, j * STEP) * N + Math.min(N - 1, i * STEP)];
const gx = (i) => Math.min(N - 1, i * STEP) * CELL - HALF, gz = (j) => Math.min(N - 1, j * STEP) * CELL - HALF;
let maxH = -1e9; for (const v of H) if (v > maxH) maxH = v;
function contour(level) {
  const segs = []; // each: [edgeKeyA, edgeKeyB, ax, az, bx, bz] with edge keys as strings
  const pt = (type, i, j, a, b) => { // point on an edge between corners a and b (values)
    const t = (level - a.v) / (b.v - a.v);
    return type === 'h' ? [a.x + (b.x - a.x) * t, a.z, `h${i},${j}`] : [a.x, a.z + (b.z - a.z) * t, `v${i},${j}`];
  };
  for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) {
    const c = [{ x: gx(i), z: gz(j), v: gh(i, j) }, { x: gx(i + 1), z: gz(j), v: gh(i + 1, j) }, { x: gx(i + 1), z: gz(j + 1), v: gh(i + 1, j + 1) }, { x: gx(i), z: gz(j + 1), v: gh(i, j + 1) }];
    const b = c.map((p) => (p.v >= level ? 1 : 0)), code = b[0] | b[1] << 1 | b[2] << 2 | b[3] << 3;
    if (code === 0 || code === 15) continue;
    // edges: 0 top (h at j), 1 right (v at i+1), 2 bottom (h at j+1), 3 left (v at i)
    const E = {
      0: () => pt('h', i, j, c[0], c[1]), 1: () => pt('v', i + 1, j, c[1], c[2]), 2: () => pt('h', i, j + 1, c[3], c[2]), 3: () => pt('v', i, j, c[0], c[3]),
    };
    const pairs = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [0, 1]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 3], [1, 2]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[0, 3]] };
    for (const [e1, e2] of pairs[code] || []) segs.push([E[e1](), E[e2]()]);
  }
  // join segments that share an edge key into polylines
  const byKey = new Map(); segs.forEach((s, n) => { for (const p of s) { const l = byKey.get(p[2]) || []; l.push(n); byKey.set(p[2], l); } });
  const used = new Uint8Array(segs.length), lines = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue; used[n] = 1; let chain = [segs[n][0], segs[n][1]];
    for (const dir of [1, 0]) { // grow at the tail, then at the head
      for (;;) {
        const end = dir ? chain[chain.length - 1] : chain[0];
        const nx = (byKey.get(end[2]) || []).find((k) => !used[k]);
        if (nx === undefined) break; used[nx] = 1; const [p, q] = segs[nx], nxt = p[2] === end[2] ? q : p;
        if (dir) chain.push(nxt); else chain.unshift(nxt);
      }
    }
    lines.push(chain.map((p) => [p[0], p[1]]));
  }
  return lines;
}
const f = (v) => Math.round(v * 10) / 10;
const pathOf = (lines) => lines.map((l) => 'M' + l.map((p) => `${f(p[0])},${f(p[1])}`).join('L')).join('');
let minor = '', major = '', nMinor = 0;
for (let level = 4; level < maxH; level += 4) {
  const lines = contour(level); const d = pathOf(lines);
  if (level % 20 === 0) major += d; else minor += d; nMinor += lines.length;
}
console.log('contour lines', nMinor, 'max height', maxH.toFixed(1));

// 3. landmarks and labels (world metres, y = z so north is up)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const regions = REGIONS.map((r) => `<circle cx="${r.x}" cy="${r.z}" r="7" class="reg"/><text x="${r.x}" y="${r.z - 12}" class="regl">${esc(r.name)}</text>`).join('');
const isles = ''; // the region labels already name the far isles
const placed = []; const clear = (x, z) => placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > 40) && placed.push([x, z]);
const spots = ISLE_SPOTS.filter((s) => clear(s.x, s.z)).map((s) => `<circle cx="${f(s.x)}" cy="${f(s.z)}" r="2.6" class="spot"/><text x="${f(s.x) + 4}" y="${f(s.z) + 3}" class="spotl">${esc(s.name)}</text>`).join('');
const sites = Object.entries(SITES).map(([k, s]) => `<circle cx="${s.x}" cy="${s.z}" r="2.6" class="spot"/>`).join('');
const islet = (name, x, z) => `<circle cx="${x}" cy="${z}" r="3" class="spot"/><text x="${x + 6}" y="${z + 3}" class="spotl">${esc(name)}</text>`;
const isletLabels = islet('Rainbow Falls', -207, 16) + islet('Dozy Turtle Isle', 2, 212);

const shadeB64 = fs.readFileSync(path.join(out, 'shade.webp')).toString('base64'); // embedded, so the SVG works alone in an <img>
const css = `.shade{}.minor{fill:none;stroke:#4e3d6b;stroke-opacity:.45;stroke-width:1}.major{fill:none;stroke:#5a4a7a;stroke-opacity:.6;stroke-width:1.8}
.reg{fill:#fff;stroke:#5a3f78;stroke-width:2.5}.regl{font:700 15px Segoe UI,Arial,sans-serif;fill:#3c2a57;paint-order:stroke;stroke:#fff;stroke-width:4px;text-anchor:middle}
.isle{font:700 20px Segoe UI,Arial,sans-serif;fill:#2b3f6b;paint-order:stroke;stroke:#fff;stroke-width:5px;text-anchor:middle}
.spot{fill:#e0508a;stroke:#fff;stroke-width:1}.spotl{font:500 9px Segoe UI,Arial,sans-serif;fill:#3c2a57;paint-order:stroke;stroke:#fff;stroke-width:3px}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-540 -540 1080 1080" role="img" aria-label="Topographic map of Petalwick">
<style>${css}</style>
<image href="data:image/webp;base64,${shadeB64}" x="-512" y="-512" width="1024" height="1024" preserveAspectRatio="none"/>
<path class="minor" d="${minor}"/><path class="major" d="${major}"/>
<g>${sites}${spots}${isletLabels}</g>
<g>${isles}</g><g>${regions}</g>
<rect x="-520" y="-528" width="210" height="34" rx="8" fill="#fff" fill-opacity=".85"/><text x="-505" y="-506" font-family="Segoe UI,Arial,sans-serif" font-size="16" fill="#3c2a57" font-weight="700">Petalwick map</text>
<line x1="330" y1="500" x2="430" y2="500" stroke="#3c2a57" stroke-width="4"/><text x="380" y="490" text-anchor="middle" font-size="13" fill="#3c2a57" font-family="Segoe UI,Arial,sans-serif">100 m</text>
<text x="500" y="-500" text-anchor="middle" font-size="20" font-weight="700" fill="#3c2a57" font-family="Segoe UI,Arial,sans-serif">N</text><path d="M500,-486 L490,-462 L510,-462 Z" fill="#3c2a57"/>
<text x="-500" y="500" font-size="12" fill="#3c2a57" font-family="Segoe UI,Arial,sans-serif">Contours every 4 m, bold every 20 m</text>
</svg>`;
fs.writeFileSync(path.join(out, 'topo.svg'), svg);
console.log('wrote', path.join(out, 'topo.svg'), (svg.length / 1024).toFixed(0), 'KB');
