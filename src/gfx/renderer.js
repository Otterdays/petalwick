// Petalwick renderer: hand-written WebGL2 for a tiny integrated GPU driving up to 4 views.
// Static world = 1 multi-draw per view. Flowers = 1 draw, zero buffers. All bones = 1 texture upload per frame.
import { thin } from './thin.js';
import * as SH from './shaders.js';
import { MeshBuilder } from './meshbuilder.js';
import { frustum, mul, clamp, TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { GT, N, CELL, HALF } from '../world/terrain.js';

import { DETAIL, WATER } from './detail.js';
import { ROWS, ROW_W, PLAYERS_MAX, VIEWS_MAX, ATLAS_X, ATLAS_Y, badge } from './layout.js';
const STARS = 1600;
const MAX_PARTICLES = 3000, SPR = 64;              // bytes per sprite
const FIGURE = 22;                                  // metres (as seen full screen) beyond which people and ponies become figurines
const MAX_BLOBS = 512, CRIT = 16, MAX_CRITTERS = 1500; // critters: floats each, and how many may be seen at once by all views together
const MAX_ROWS = 32, MAX_UI = 64;                   // rows in one instanced draw (uRows in actorVS): longer lists are cut up; markers in one view
const VIEW_STRIDE = 512;
const ISLE = 250, GONE = 720; // metres: beyond the first only land and tall things are drawn; beyond the second the haze has everything

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('This computer or browser cannot start WebGL2.');
    this.md = gl.getExtension('WEBGL_multi_draw');
    this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    gl.getExtension('EXT_color_buffer_float');
    this.lost = false; this.kept = { meshes: new Map(), critters: new Map(), fixed: [] }; this.faces = new Set(); this.full = {}; // what a lost GPU needs to be given again; limits that were hit
    this.scale = 1; this.msaa = 2; /* 4x costs 1.6 ms on the N150; 2x at full resolution looks better than 4x at 71% */ this.density = 1; this.lodBias = 1; this.glow = 1; this.rich = 1.14; this.bright = 0; this.sparkle = 1; this.gpuMs = 0; this.queries = []; this.stats = {};
    this.programs(); this.buffers(); this.targets(); this.watchLoss(canvas);
  }

  // ------------------------------------------------------------ losing the GPU
  // Windows may take the graphics away at any moment: a driver update, waking from sleep, another program crashing. The
  // browser gives them back empty. Everything small is kept and sent again; the island comes from onRestore (main.js makes it anew).
  watchLoss(canvas) {
    canvas.addEventListener?.('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.queries = []; this.q = null; this.onLost?.(); });
    canvas.addEventListener?.('webglcontextrestored', () => this.restore().catch((e) => { this.chunks = null; this.onBroken?.(e); }));
  }
  async restore() {
    const gl = this.gl; this.md = gl.getExtension('WEBGL_multi_draw'); this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); gl.getExtension('EXT_color_buffer_float');
    for (const k of ['fbo', 'rfbo', 'b0', 'b1', 'cRB', 'dRB', 'sceneTex', 'b0t', 'b1t', 'worldVAO', 'groundTex', 'heightTex', 'detailTex', 'waterTex', 'paintTex']) this[k] = null;
    const had = this.chunks; this.chunks = null; this.gpuMs = 0; this.lost = false; this.programs(); this.buffers(); this.targets();
    for (const f of this.faces) f.tex = this.faceUpload(f.canvas);
    for (const [n, P] of this.kept.meshes) this.setMesh(n, P); for (const [n, [P, piv]] of this.kept.critters) this.setCritter(n, P, piv); this.setFixed(this.kept.fixed);
    if (had) await this.onRestore?.(); this.onFound?.();
  }
  /** a limit was reached: say so once, draw the rest. Never stop the game for it */
  crowded(what, n) { if (!this.full[what]) console.warn(`renderer: too many ${what} (${n}); the rest is not drawn`); this.full[what] = Math.max(this.full[what] || 0, n); }

  // ------------------------------------------------------------ setup
  prog(vs, fs, samplers = {}) {
    const gl = this.gl, p = gl.createProgram();
    const add = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; };
    const a = add(gl.VERTEX_SHADER, vs), b = add(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
    return { p, a, b, samplers, u: {} };
  }
  finish(P, name) {
    const gl = this.gl;
    if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error(`shader ${name}: ${gl.getProgramInfoLog(P.p)}\n${gl.getShaderInfoLog(P.a)}\n${gl.getShaderInfoLog(P.b)}`);
    for (const [n, i] of [['Frame', 0], ['View', 1]]) { const k = gl.getUniformBlockIndex(P.p, n); if (k !== gl.INVALID_INDEX) gl.uniformBlockBinding(P.p, k, i); }
    gl.useProgram(P.p); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
    for (let k = 0; k < n; k++) { const i = gl.getActiveUniform(P.p, k), base = i.name.replace('[0]', ''); P.u[base] = gl.getUniformLocation(P.p, i.name); }
    for (const [s, unit] of Object.entries(P.samplers)) if (P.u[s]) gl.uniform1i(P.u[s], unit);
  }
  programs() {
    // units: 0 ground, 1 paint, 2 height, 3 bones, 4 face, 5 atlas, 6 and 7 post, 8 detail, 9 water
    const W = { uGround: 0, uPaint: 1, uHeight: 2, uBones: 3, uFace: 4, uAtlas: 5, uDetail: 8, uWater: 9 };
    this.P = {
      world: this.prog(SH.worldVS, SH.worldFS, W), worldHole: this.prog(SH.worldVS, SH.worldHoleFS, W), ground: this.prog(SH.groundVS, SH.groundFS, W), tuft: this.prog(SH.tuftVS, SH.flatFS, W), flower: this.prog(SH.flowerVS, SH.flatFS, W), actor: this.prog(SH.actorVS, SH.actorFS, W), critter: this.prog(SH.critterVS, SH.critterFS, W),
      sky: this.prog(SH.skyVS, SH.skyFS), sea: this.prog(SH.seaVS, SH.seaFS, W), cloud: this.prog(SH.cloudVS, SH.plainFS), far: this.prog(SH.farVS, SH.plainFS), aurora: this.prog(SH.auroraVS, SH.plainFS), heavens: this.prog(SH.heavensVS, SH.heavensFS), blob: this.prog(SH.blobVS, SH.blobFS),
      sprite: this.prog(SH.spriteVS, SH.spriteFS, W), fx: this.prog(SH.fxVS, SH.fxFS), ui: this.prog(SH.uiVS, SH.spriteFS, W),
      down: this.prog(SH.postVS, SH.downFS, { uTex: 6 }), blur: this.prog(SH.postVS, SH.blurFS, { uTex: 6 }), final: this.prog(SH.postVS, SH.finalFS, { uTex: 6, uBloom: 7 }),
    };
    for (const [n, p] of Object.entries(this.P)) this.finish(p, n);
  }
  tex(unit, w, h, ifmt, fmt, type, data, { filter = this.gl.LINEAR, mip = false, wrap = false } = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  vao(setup) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); setup(gl); gl.bindVertexArray(null); return v; }
  buf(target, data, usage) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage || gl.STATIC_DRAW); return b; }

  buffers() {
    const gl = this.gl;
    this.frameData = new Float32Array(40 + PLAYERS_MAX * 4); this.frameUBO = this.buf(gl.UNIFORM_BUFFER, this.frameData.byteLength, gl.DYNAMIC_DRAW);
    this.viewData = new Float32Array(VIEW_STRIDE / 4 * VIEWS_MAX); this.viewUBO = this.buf(gl.UNIFORM_BUFFER, this.viewData.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameUBO);
    this.bones = new Float32Array(ROW_W * ROWS * 4); this.boneTex = this.tex(3, ROW_W, ROWS, gl.RGBA32F, gl.RGBA, gl.FLOAT, this.bones, { filter: gl.NEAREST });
    this.atlasTex = this.atlas();
    this.blankFace = this.tex(4, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.empty = gl.createVertexArray();

    // the meadow: a tuft of four blades with round tips, and a flower of six petals. Their numbers mean something only to tuftVS and flowerVS
    { const plant = (v, ix) => ({ count: ix.length, vao: this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }) });
      let v = [], ix = []; const at = () => v.length / 4;
      for (let k = 0; k < 4; k++) { const b = at(); for (const [up, w] of [[0, 0.62], [0.42, 1], [0.84, 0.62]]) v.push(-1, up, k, w, 1, up, k, w); v.push(0, 1, k, 0); ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4, b + 4, b + 5, b + 6); }
      this.tuft = plant(v, ix); v = []; ix = [];
      v.push(-1, 0, 0, 0, 1, 0, 0, 0, -1, 0.55, 0, 0, 1, 0.55, 0, 0, 0, 1, 0, 0); ix.push(0, 1, 2, 1, 3, 2, 2, 3, 4);
      for (let k = 0; k < 6; k++) { const b = at(); v.push(0, 0, k, 1, -1, 0.55, k, 1, 1, 0.55, k, 1, -1, 1, k, 1, 1, 1, k, 1); ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
      { const b = at(); v.push(0, 1, 0, 2); for (let k = 0; k < 6; k++) v.push(Math.cos(k / 6 * TAU), 0, Math.sin(k / 6 * TAU), 2); for (let k = 0; k < 6; k++) ix.push(b, b + 1 + k, b + 1 + (k + 1) % 6); }
      this.flower = plant(v, ix); }

    // sea: rings that get wider with distance
    { const v = [], ix = [], rings = [0, 40, 90, 140, 180, 220, 280, 400, 700, 1400], S = 40;
      for (const r of rings) for (let s = 0; s <= S; s++) v.push(Math.cos(s / S * TAU) * r, Math.sin(s / S * TAU) * r);
      for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < S; s++) { const a = r * (S + 1) + s, b = a + S + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
      this.seaCount = ix.length; this.seaVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }); }

    // cumulus
    { const m = new MeshBuilder(); for (const [x, y, z, r] of [[0, 0.06, 0, 1], [1.05, -0.14, 0.1, 0.74], [-1.08, -0.12, -0.1, 0.78], [0.46, 0.52, -0.2, 0.66], [-0.42, 0.44, 0.2, 0.72], [1.78, -0.28, 0, 0.46], [-1.82, -0.28, 0, 0.48], [0.1, 0.88, 0.05, 0.42], [0.55, -0.12, 0.55, 0.55], [-0.6, -0.14, -0.55, 0.55]]) m.ball(x, y, z, r, r * 0.85, r * 0.8, r > 0.6 ? 10 : 8, r > 0.6 ? 6 : 5);
      const P = m.packStatic(); this.cloudCount = P.index.length; this.cloudVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, P.data); this.buf(gl.ELEMENT_ARRAY_BUFFER, P.index); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12); }); }

    // far horizon: cloud banks low all round, and five floating isles with fairy towers
    { const h = horizon(); this.farCount = h.length / 9; this.farVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(h)); [[3, 0], [4, 12], [2, 28]].forEach(([n, o], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 36, o); }); }); }

    // rainbow + light beam
    { const v = [], ix = [], cols = ['#FF6FA8', '#FFA97A', '#FFE27A', '#8FE8B8', '#7CC8FF', '#B79CFF'].map(hex), S = 44; let base = 0;
      cols.forEach((c, b) => { const r0 = 128 - b * 3.4, r1 = r0 - 3.4; for (let s = 0; s <= S; s++) { const a = s / S * Math.PI, f = 0.42 * Math.min(1, Math.sin(a) * 2.2 + 0.12); for (const r of [r0, r1]) v.push(Math.cos(a) * r, Math.sin(a) * r, 0, ...c, f * (b === 0 && r === r0 || b === 5 && r === r1 ? 0 : 1)); }
        for (let s = 0; s < S; s++) { const q = base + s * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } base += (S + 1) * 2; });
      this.bowCount = ix.length; const b0 = base; for (let s = 0; s <= 24; s++) { const a = s / 24 * TAU; v.push(Math.cos(a), 0, Math.sin(a), 1, 1, 1, 0.5); v.push(Math.cos(a) * 1.5, 90, Math.sin(a) * 1.5, 1, 1, 1, 0); }
      for (let s = 0; s < 24; s++) { const q = b0 + s * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } this.beamCount = ix.length - this.bowCount;
      this.fxVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); }); }

    // instanced quads: blobs, sprites, ui
    const inst = (stride, attrs, bytes, usage) => { const b = gl.createBuffer(); const v = this.vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, usage || gl.DYNAMIC_DRAW); attrs.forEach(([n, o], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, stride, o); gl.vertexAttribDivisor(k, 1); }); }); return { b, v }; };
    this.critData = new Float32Array(CRIT * MAX_CRITTERS); this.critBuf = this.buf(gl.ARRAY_BUFFER, this.critData.byteLength, gl.DYNAMIC_DRAW); this.critters = {};
    this.blobData = new Float32Array(8 * MAX_BLOBS); this.blob = inst(32, [[4, 0], [4, 16]], this.blobData.byteLength); this.blobN = 0;
    const sprAttr = [[4, 0], [4, 16], [4, 32], [4, 48]];
    this.partData = new Float32Array(MAX_PARTICLES * 16); this.part = inst(SPR, sprAttr, this.partData.byteLength); this.partHead = 0; this.partFrom = -1; this.partEnd = new Float32Array(MAX_PARTICLES);
    this.fixedMax = Math.max(1400, this.kept.fixed.length); this.fixedData = new Float32Array(this.fixedMax * 16); this.fixed = inst(SPR, sprAttr, this.fixedData.byteLength); this.fixedN = 0;
    this.uiData = new Float32Array(10 * MAX_UI); this.ui = inst(40, [[4, 0], [4, 16], [2, 32]], this.uiData.byteLength);
    this.meshes = {};
  }

  /** the atlas (4 across, 5 down) painted with Canvas2D: glows, stars, hearts, petals and the player badges */
  atlas() {
    const s = 128, c = document.createElement('canvas'); c.width = s * ATLAS_X; c.height = s * ATLAS_Y; const g = c.getContext('2d');
    const at = (k, f) => { g.save(); g.beginPath(); g.rect((k % ATLAS_X) * s, Math.floor(k / ATLAS_X) * s, s, s); g.clip(); g.translate((k % ATLAS_X + 0.5) * s, (Math.floor(k / ATLAS_X) + 0.5) * s); f(g); g.restore(); };
    const glow = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); };
    const star = (n, R, r, rot = -Math.PI / 2) => { g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = rot + k / n * Math.PI, q = k % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
    const heart = (q) => { g.beginPath(); for (let k = 0; k < 40; k++) { const t = k / 40 * TAU; g.lineTo(q * Math.sin(t) ** 3, -q / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - q * 0.05); } g.closePath(); };
    const moon = (q) => { g.beginPath(); g.arc(0, 0, q, 0.6, TAU - 0.6 - 0.35); g.arc(q * 0.42, -q * 0.12, q * 0.74, TAU - 1.15, 0.95, true); g.closePath(); };
    const clover = (q) => { g.beginPath(); for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; g.moveTo(Math.cos(a) * q * 0.55 + q * 0.5, Math.sin(a) * q * 0.55); g.arc(Math.cos(a) * q * 0.55, Math.sin(a) * q * 0.55, q * 0.5, 0, TAU); } };
    g.fillStyle = '#fff'; g.lineJoin = 'round';
    at(0, () => glow(64, [[0, 0.95], [0.2, 0.45], [0.5, 0.13], [1, 0]]));
    at(1, () => { glow(64, [[0, 0.6], [0.5, 0.18], [1, 0]]); const q = g.createLinearGradient(0, -40, 0, 40); q.addColorStop(0, '#FFFBE0'); q.addColorStop(1, '#FFC23D'); g.fillStyle = q; g.strokeStyle = '#fff'; g.lineWidth = 9; star(5, 40, 21); g.stroke(); g.fill(); });
    at(2, () => { g.fillStyle = '#fff'; heart(46); g.fill(); });
    at(3, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-46, 10, -26, -40, 0, -46); g.bezierCurveTo(8, -34, 40, -6, 0, 46); g.fill(); });
    at(4, () => { glow(40, [[0, 0.8], [1, 0]]); g.fillStyle = '#fff'; star(4, 60, 7); g.fill(); });
    at(5, () => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke(); });
    at(6, () => { g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.ellipse(-20, 34, 15, 11, -0.3, 0, TAU); g.ellipse(28, 24, 15, 11, -0.3, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-8, 32); g.lineTo(-8, -34); g.lineTo(40, -44); g.lineTo(40, 22); g.stroke(); });
    at(7, () => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-17, -20, 10, 6, -0.7, 0, TAU); g.fill(); });
    const gem = (q) => { const c = q * 0.12; g.beginPath(); g.moveTo(c, -q + c); g.quadraticCurveTo(0, -q - c, -c, -q + c); g.lineTo(-q * 0.76, -c); g.quadraticCurveTo(-q * 0.86, 0, -q * 0.76, c); g.lineTo(-c, q - c); g.quadraticCurveTo(0, q + c, c, q - c); g.lineTo(q * 0.76, c); g.quadraticCurveTo(q * 0.86, 0, q * 0.76, -c); g.closePath(); };
    PLAYERS.forEach((p, k) => at(badge(k), () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fill(); g.fillStyle = p.css; g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.fill(); g.fillStyle = '#fff'; [() => heart(29), () => star(5, 34, 16), () => moon(28), () => clover(29), () => gem(38)][k](); g.fill(); }));
    at(12, () => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.moveTo(-11, -38); g.lineTo(0, -26); g.lineTo(11, -38); g.stroke(); } });
    at(13, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(52, 0); g.quadraticCurveTo(18, -14, 8, -40); g.quadraticCurveTo(20, 0, 8, 40); g.quadraticCurveTo(18, 14, 52, 0); g.fill(); });
    at(14, () => { g.fillStyle = '#fff'; clover(40); g.fill(); g.fillStyle = 'rgba(255,220,120,1)'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); });
    at(15, () => glow(60, [[0, 0.5], [0.55, 0.38], [0.8, 0.12], [1, 0]]));
    this.atlasCanvas = c;
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = this.tex(5, s * ATLAS_X, s * ATLAS_Y, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t;
  }

  /** Offscreen target is allocated once at full size. Dynamic resolution only moves the viewport inside it, so changing scale is free. */
  targets() {
    const gl = this.gl, w = this.W = this.canvas.width, h = this.H = this.canvas.height;
    for (const k of ['fbo', 'rfbo', 'b0', 'b1']) if (this[k]) gl.deleteFramebuffer(this[k].f || this[k]);
    for (const k of ['cRB', 'dRB']) if (this[k]) gl.deleteRenderbuffer(this[k]);
    if (this.sceneTex) { gl.deleteTexture(this.sceneTex); gl.deleteTexture(this.b0t); gl.deleteTexture(this.b1t); }
    this.sceneTex = this.tex(6, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const s = this.msaa; this.fbo = gl.createFramebuffer(); this.cRB = gl.createRenderbuffer(); this.dRB = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    if (s > 1) { gl.bindRenderbuffer(gl.RENDERBUFFER, this.cRB); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.cRB); }
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sceneTex, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.dRB); s > 1 ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.dRB);
    this.rfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.rfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sceneTex, 0);
    this.bw = Math.max(1, w >> 2); this.bh = Math.max(1, h >> 2);
    const small = () => { const t = this.tex(7, this.bw, this.bh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [f, t]; };
    [this.b0, this.b0t] = small(); [this.b1, this.b1t] = small();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  resize(w, h) { if (w === this.canvas.width && h === this.canvas.height) return; this.canvas.width = w; this.canvas.height = h; this.targets(); }

  /** mesh: World.mesh(), ground and mask: World.bake(), T: the terrain, patterns: { ground, water } from detail.js */
  setWorld(mesh, ground, mask, T, patterns) {
    const gl = this.gl, n = mesh.chunks.length, an = gl.getExtension('EXT_texture_filter_anisotropic');
    this.worldVAO = this.vao(() => {
      this.buf(gl.ARRAY_BUFFER, mesh.data); this.buf(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    });
    this.dist = new Float32Array(n); this.far = new Float32Array(n); this.holed = new Uint8Array(n); this.counts = new Int32Array(n * 2); this.offsets = new Int32Array(n * 2);
    this.groundTex = this.tex(0, GT, GT, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ground, { mip: true }); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 2);
    this.detailTex = this.tex(8, DETAIL, DETAIL, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, patterns.ground, { mip: true, wrap: true }); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.waterTex = this.tex(9, WATER, WATER, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, patterns.water, { mip: true, wrap: true });
    // how high, how lush, and which way the land leans, so a tuft catches the light just like the ground it grows from
    const hm = new Float32Array(N * N * 4), nrm = [0, 1, 0]; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { hm[k * 4] = T.H[k]; hm[k * 4 + 1] = mask[k]; if (mask[k] > 0) { T.normal(i * CELL - HALF, j * CELL - HALF, nrm); hm[k * 4 + 2] = nrm[0]; hm[k * 4 + 3] = nrm[2]; } }
    this.heightTex = this.tex(2, N, N, gl.RGBA16F, gl.RGBA, gl.FLOAT, hm); this.chunks = mesh.chunks;
  }
  setPaint(px, S) { const gl = this.gl; this.paintS = S; this.paintTex = this.tex(1, S, S, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  updatePaint(px, x0, y0, x1, y1) {
    if (this.lost || !this.paintTex) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, this.paintS); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }
  /** register or replace a rigged mesh. P = MeshBuilder.packRigged() */
  setMesh(name, P) {
    if (this.lost) { this.kept.meshes.set(name, P); return; } if (name[0] !== '_' && !name.endsWith('T')) this.kept.meshes.set(name, P);
    const gl = this.gl, old = this.meshes[name]; if (old) { gl.deleteVertexArray(old.vao); gl.deleteBuffer(old.vb); gl.deleteBuffer(old.ib); }
    let vb, ib; const vao = this.vao(() => {
      vb = this.buf(gl.ARRAY_BUFFER, P.data); ib = this.buf(gl.ELEMENT_ARRAY_BUFFER, P.index);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 28, 20);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.UNSIGNED_SHORT, true, 28, 24);
    });
    this.meshes[name] = { vao, vb, ib, count: P.index.length, type: P.index.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    if (name.endsWith('L')) this.setMesh(name.slice(0, -1) + 'T', thin(P, P.cell)); // and the figurine for far away
  }
  /** a small animal for the critter shader. P = packRigged(), pivots = where its seven joints turn */
  setCritter(name, P, pivots) {
    this.kept.critters.set(name, [P, pivots]); if (this.lost) return; this.setMesh('_' + name, P); if (name.endsWith('L')) this.readyCritter(name.slice(0, -1) + 'T', pivots); this.readyCritter(name, pivots);
  }
  readyCritter(name, pivots) {
    const gl = this.gl, M = this.critters[name] = this.meshes['_' + name]; M.piv = new Float32Array(pivots.flat());
    gl.bindVertexArray(M.vao); for (let k = 5; k < 9; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null);
  }
  /** choose who each view can see, near ones first in detail, and send them all at once. f.critters = [{mesh, low, near, far, r, n, data}] */
  packCritters(f) {
    const D = this.critData, B = this.lodBias; let at = 0;
    for (const v of f.views) {
      v.crit = []; if (v.solo >= 0) continue; const E = v.eye, zoom = 1 / (v.fr[3] - v.fr[2]), vis = this.planes(v);
      for (const c of f.critters || []) for (const lo of [0, 1, 2]) {
        const first = at;
        for (let q = 0; q < c.n; q++) {
          const o = q * CRIT, x = c.data[o], y = c.data[o + 1], z = c.data[o + 2], r = c.r * c.data[o + 6], l = Math.hypot(x - E[0], y - E[1], z - E[2]) / zoom * B;
          if (l > c.far || (l * v.small > c.near * 3.2 ? 2 : l > c.near ? 1 : 0) !== lo || !vis(x, y + r * 0.4, z, r)) continue;
          if (at >= MAX_CRITTERS) { this.crowded('animals', at + 1); break; }
          for (let k = 0; k < CRIT; k++) D[at * CRIT + k] = c.data[o + k]; at++;
        }
        if (at > first) v.crit.push([[c.mesh, c.low, c.mesh + 'T'][lo], first, at - first]);
      }
    }
    if (at) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.critBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, at * CRIT); }
  }
  drawCritters(v) {
    if (!v.crit || !v.crit.length) return; const gl = this.gl, P = this.P.critter, st = this.stats; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.blankFace);
    for (const [name, first, n] of v.crit) {
      const M = this.critters[name]; if (!M) continue; gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.critBuf); gl.uniform3fv(P.u.uPiv, M.piv);
      for (let k = 0; k < 4; k++) gl.vertexAttribPointer(5 + k, 4, gl.FLOAT, false, CRIT * 4, first * CRIT * 4 + k * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, M.count, M.type, 0, n); st.calls++; st.tris += M.count / 3 * n;
    }
  }
  /** a face picture for a mesh. Give the old one back to have it tidied away */
  faceTexture(canvas, old) { if (old) { this.gl.deleteTexture(old.tex); this.faces.delete(old); } const f = { canvas, tex: this.lost ? null : this.faceUpload(canvas) }; this.faces.add(f); return f; }
  faceUpload(canvas) {
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t;
  }

  // ------------------------------------------------------------ particles
  spawn(x, y, z, vx, vy, vz, o) {
    if (this.sparkle < 1 && Math.random() > this.sparkle) return; // the family's own choice: fewer sparkles
    const k = this.partHead, a = k * 16, d = this.partData; this.partHead = (k + 1) % MAX_PARTICLES;
    d[a] = x; d[a + 1] = y; d[a + 2] = z; d[a + 3] = o.size ?? 0.3; d[a + 4] = vx; d[a + 5] = vy; d[a + 6] = vz; d[a + 7] = this.time + (o.delay || 0);
    const c = o.col || C.white; d[a + 8] = c[0]; d[a + 9] = c[1]; d[a + 10] = c[2]; d[a + 11] = o.add ?? 0.8; d[a + 12] = o.life ?? 1; d[a + 13] = o.shape ?? 4; d[a + 14] = o.g ?? 0; d[a + 15] = o.spin ?? 0;
    this.partEnd[k] = d[a + 7] + d[a + 12]; this.partDirty = true; this.partLast = Math.max(this.partLast || 0, this.partEnd[k]);
    if (this.partFrom < 0) this.partFrom = k; this.partCount = Math.min(MAX_PARTICLES, (this.partCount || 0) + 1); this.partNew = (this.partNew || 0) + 1;
  }
  /** permanent sprites: lamps (life 0) and wish stars (life -1) */
  setFixed(list) {
    this.kept.fixed = list; if (this.lost) return; const gl = this.gl;
    if (list.length > this.fixedMax) { this.fixedMax = Math.ceil(list.length * 1.25); this.fixedData = new Float32Array(this.fixedMax * 16); gl.bindBuffer(gl.ARRAY_BUFFER, this.fixed.b); gl.bufferData(gl.ARRAY_BUFFER, this.fixedData.byteLength, gl.DYNAMIC_DRAW); } // a bigger island has more lamps and stars
    const d = this.fixedData; this.fixedN = list.length;
    for (let k = 0; k < this.fixedN; k++) { const s = list[k], c = s.col, a = k * 16; d.set([s.x, s.y, s.z, s.size, 0, 0, 0, 0, c[0], c[1], c[2], s.add ?? 1, s.life, s.shape, 0, 0], a); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fixed.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, this.fixedN * 16);
  }
  addBlob(x, y, z, n, r, a) { if (this.blobN >= MAX_BLOBS) return this.crowded('soft shadows', MAX_BLOBS + 1); const d = this.blobData, o = this.blobN++ * 8; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = r; d[o + 4] = n[0]; d[o + 5] = n[1]; d[o + 6] = n[2]; d[o + 7] = a; }

  // ------------------------------------------------------------ frame
  /**
   * frame: { time, env, views:[{x,y,w,h (0..1, y from top), eye, yaw, pitch, fr:[l,r,b,t], focus, grid, ui:[...]}], draws:[{mesh, rows, face, wing, pos?, r?}], beams:[], bow, who:[[x,y,z,r]x4], grade }
   */
  render(f) {
    const gl = this.gl, W = this.W, H = this.H; this.time = f.time; if (this.lost || !this.chunks || !this.paintTex || gl.isContextLost()) { this.blobN = 0; return false; }
    if (f.views.length > VIEWS_MAX) { this.crowded('views', f.views.length); f.views.length = VIEWS_MAX; }
    const sw = Math.max(16, Math.round(W * this.scale)), sh = Math.max(16, Math.round(H * this.scale));
    this.beginTimer();
    // --- uploads, once for all views
    const F = this.frameData, e = f.env; F.set([f.time, e.night, f.beat || 0, f.festival || 0, ...e.sun, e.shadow, ...e.sunCol, 0, ...e.ambSky, 0, ...e.ambGnd, 0, ...e.top, 0, ...e.mid, 0, ...e.low, e.fog, ...e.seaA, 0, ...e.seaB, 0]);
    for (let k = 0; k < PLAYERS_MAX; k++) { const w = f.who[k]; F.set(w || [0, -999, 0, 0], 40 + k * 4); }
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameUBO); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F);
    f.views.forEach((v, k) => this.packView(v, k, sw, sh)); gl.bindBuffer(gl.UNIFORM_BUFFER, this.viewUBO); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.viewData);
    this.packCritters(f);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.boneTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW_W, ROWS, gl.RGBA, gl.FLOAT, this.bones);
    if (this.blobN) { gl.bindBuffer(gl.ARRAY_BUFFER, this.blob.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.blobData, 0, this.blobN * 8); }
    if (this.partDirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.part.b); const n = Math.min(this.partNew, MAX_PARTICLES), a = this.partFrom;
      if (a + n <= MAX_PARTICLES) gl.bufferSubData(gl.ARRAY_BUFFER, a * SPR, this.partData, a * 16, n * 16); else gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.partData);
      this.partDirty = false; this.partFrom = -1; this.partNew = 0;
    }
    for (const [u, t] of [[0, this.groundTex], [1, this.paintTex], [2, this.heightTex], [5, this.atlasTex], [8, this.detailTex], [9, this.waterTex]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, sw, sh);
    // clear and resolve the WHOLE target even when we draw a corner of it: partial ones miss the GPU's fast path and cost 2 ms
    gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.clearColor(...e.low, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const st = this.stats; st.tris = 0; st.calls = 0; st.chunks = 0; st.plants = 0;
    f.views.forEach((v, k) => this.drawView(f, v, k));
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty);

    // --- resolve + glow + present
    if (this.msaa > 1) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.rfbo);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    } else gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    const P = this.P, S = [sw / W, sh / H, 1 / W, 1 / H];
    gl.activeTexture(gl.TEXTURE6); gl.viewport(0, 0, this.bw, this.bh);
    if (this.glow > 0) { // no glow: skip making it, too
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.bindFramebuffer(gl.FRAMEBUFFER, this.b0); gl.useProgram(P.down.p); gl.uniform4f(P.down.u.uS, ...S); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.blur.p);
    for (const [src, dst, x, y] of [[this.b0t, this.b1, 1.6, 0], [this.b1t, this.b0, 0, 1.6]]) { gl.bindTexture(gl.TEXTURE_2D, src); gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.uniform2f(P.blur.u.uD, x / this.bw, y / this.bh); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.final.p); gl.uniform4f(P.final.u.uS, ...S); gl.uniform4f(P.final.u.uGrade, (0.30 + e.night * 0.55) * this.glow, this.rich, 0.30, (f.flash || 0) + this.bright);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.b0t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null); this.endTimer(); this.blobN = 0; return true;
  }

  packView(v, k, sw, sh) {
    v.px = [Math.round(v.x * sw), Math.round((1 - v.y - v.h) * sh), Math.round((v.x + v.w) * sw) - Math.round(v.x * sw), Math.round((1 - v.y) * sh) - Math.round((1 - v.y - v.h) * sh)];
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    const f = v.fwd = [sy * cp, sp, cy * cp], r = v.right = [-cy, 0, sy], u = v.up = [-sy * sp, cp, -cy * sp]; // right = fwd x up
    const E = v.eye, V = VM; V[0] = r[0]; V[4] = r[1]; V[8] = r[2]; V[1] = u[0]; V[5] = u[1]; V[9] = u[2]; V[2] = -f[0]; V[6] = -f[1]; V[10] = -f[2]; V[3] = V[7] = V[11] = 0; V[15] = 1;
    V[12] = -(r[0] * E[0] + r[1] * E[1] + r[2] * E[2]); V[13] = -(u[0] * E[0] + u[1] * E[1] + u[2] * E[2]); V[14] = f[0] * E[0] + f[1] * E[1] + f[2] * E[2];
    frustum(PM, v.fr[0], v.fr[1], v.fr[2], v.fr[3], 0.12, 2200);
    v.vp = v.vp || new Float32Array(16); mul(v.vp, PM, V);
    v.small = Math.max(1, Math.sqrt((v.fr[3] - v.fr[2]) / 0.94 / v.h)); // a quarter-screen tile shows less than the whole screen does: 1.6 there, 1 when shared
    const reach = v.reach || 26, thick = Math.sqrt(this.density) / (reach * 2) * (v.meadow || 64); v.field = this.field(v, reach); v.tuft = 1 / (thick * TUFTS); v.bloom = 1 / (thick * BLOOMS);
    const o = k * VIEW_STRIDE / 4, d = this.viewData; d.set(v.vp, o); d.set([...E, 0, ...f, 0, ...r, 0, ...u, 0, ...v.fr, v.focus[0], v.focus[1], reach, v.tuft, v.px[2], v.px[3], 1, 0, ...(v.cut || [0, -999, 0, 0])], o + 16);
  }

  /** the part of the meadow's circle this view can see, as a box on the ground: [x0, z0, x1, z1] in metres */
  field(v, reach) {
    const [X, Z] = v.focus, E = v.eye, f = v.fwd, r = v.right, u = v.up, R = reach + Math.hypot(X - E[0], Z - E[2]); let x0 = E[0], z0 = E[2], x1 = x0, z1 = z0, ok = f[1] > -0.75;
    const take = (dx, dz) => { const l = Math.hypot(dx, dz); if (l < 1e-3 || (dx * f[0] + dz * f[2]) / l < 0.17 * Math.hypot(f[0], f[2])) { ok = false; return; } const x = E[0] + dx / l * R, z = E[2] + dz / l * R; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
    for (const a of [v.fr[2], v.fr[3]]) for (let k = 0; k <= 4; k++) { const b = v.fr[0] + (v.fr[1] - v.fr[0]) * k / 4; take(f[0] + r[0] * b + u[0] * a, f[2] + r[2] * b + u[2] * a); }
    const P = 2; return ok ? [Math.max(X - reach, x0 - P), Math.max(Z - reach, z0 - P), Math.min(X + reach, x1 + P), Math.min(Z + reach, z1 + P)] : [X - reach, Z - reach, X + reach, Z + reach];
  }
  /** what this view can see: a test for spheres */
  planes(v) {
    const m = v.vp, pl = PL; for (let q = 0; q < 5; q++) { const s = q & 1 ? -1 : 1, c = q >> 1; let a, b, d, w; if (q < 4) { a = m[3] + s * m[c]; b = m[7] + s * m[4 + c]; d = m[11] + s * m[8 + c]; w = m[15] + s * m[12 + c]; } else { a = m[3]; b = m[7]; d = m[11]; w = m[15]; } const l = Math.hypot(a, b, d); pl[q * 4] = a / l; pl[q * 4 + 1] = b / l; pl[q * 4 + 2] = d / l; pl[q * 4 + 3] = w / l; }
    return (x, y, z, r) => { for (let q = 0; q < 20; q += 4) if (pl[q] * x + pl[q + 1] * y + pl[q + 2] * z + pl[q + 3] < -r) return false; return true; };
  }
  drawView(f, v, k) {
    const gl = this.gl, P = this.P, st = this.stats; const [px, py, pw, ph] = v.px;
    gl.viewport(px, py, pw, ph); gl.scissor(px, py, pw, ph); gl.bindBufferRange(gl.UNIFORM_BUFFER, 1, this.viewUBO, k * VIEW_STRIDE, 192);
    const vis = this.planes(v);

    // --- island, near to far, one call
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(true);
    let n = 0; const E = v.eye, B = this.lodBias, near = [], gone = Math.min(2000, GONE * (1 + Math.max(0, E[1] - 40) * 0.007)); // from high up the air is clearer and you see further
    for (let c = 0; c < this.chunks.length; c++) { const q = this.chunks[c]; if (!vis(q.x, q.y, q.z, q.r) || Math.hypot(q.x - E[0], q.y - E[1], q.z - E[2]) - q.r > gone) continue; near.push(c); const flat = Math.hypot(q.x - E[0], q.z - E[2]), dy = Math.abs(E[1] - q.y) - q.h; let d = q.land ? Math.max(0, flat - 16) + Math.max(0, E[1] - q.y - 30) * 0.4 : Math.max(0, Math.hypot(flat, Math.max(0, dy)) - 16); this.far[c] = d; this.dist[c] = d * v.small; }
    near.sort((a, b) => this.dist[a] - this.dist[b]);
    const lod = (c) => { const d = this.dist[c] * B; return this.chunks[c].lods[d < 34 ? 0 : d < 105 ? 1 : this.far[c] < ISLE ? 2 : 3]; };
    const add = (first, count) => { if (count <= 0) return; this.counts[n] = count; this.offsets[n++] = first * 4; st.tris += count / 3; };
    // props in the few chunks the keyhole passes through go first, with the shader that can cut holes
    const cut = v.cut, inHole = (c) => {
      if (!cut || !(cut[3] > 0)) return false; const q = this.chunks[c], ax = cut[0] - E[0], ay = cut[1] - E[1], az = cut[2] - E[2], px = q.x - E[0], py = q.y - E[1], pz = q.z - E[2];
      const t = clamp((px * ax + py * ay + pz * az) / Math.max(1e-4, ax * ax + ay * ay + az * az), 0, 1);
      return Math.hypot(px - ax * t, py - ay * t, pz - az * t) < q.r + Math.max(0.9, cut[3]) + 0.8;
    };
    const holed = this.holed; for (const c of near) { holed[c] = inHole(c) ? 1 : 0; if (holed[c]) { const L = lod(c); add(L.first + L.ground, L.count - L.ground); } }
    const holes = n; for (const c of near) if (!holed[c]) { const L = lod(c); add(L.first + L.ground, L.count - L.ground); }
    const land = n; for (const c of near) { const L = lod(c); add(L.first, L.ground); } // the land last: much of it is behind something
    gl.bindVertexArray(this.worldVAO);
    const island = (prog, a, b) => {
      if (b <= a) return; gl.useProgram(prog.p);
      if (this.md) { this.md.multiDrawElementsWEBGL(gl.TRIANGLES, this.counts, a, gl.UNSIGNED_INT, this.offsets, a, b - a); st.calls++; } else for (let q = a; q < b; q++) { gl.drawElements(gl.TRIANGLES, this.counts[q], gl.UNSIGNED_INT, this.offsets[q]); st.calls++; }
    };
    island(P.worldHole, 0, holes); island(P.world, holes, land); island(P.ground, land, n);
    st.chunks += near.length;

    // --- everyone
    gl.useProgram(P.actor.p); gl.activeTexture(gl.TEXTURE4);
    const zoom = 1 / (v.fr[3] - v.fr[2]); // a merged, pulled-back camera sees everybody smaller
    const run = (mesh, rows, d) => {
      const M = this.meshes[mesh]; if (!M || !rows.length) return; if (rows.length > MAX_ROWS) { for (let q = 0; q < rows.length; q += MAX_ROWS) run(mesh, rows.slice(q, q + MAX_ROWS), d); return; }
      RW.set(rows); gl.uniform1iv(P.actor.u.uRows, RW, 0, rows.length); if (d.face !== undefined) gl.bindTexture(gl.TEXTURE_2D, d.face?.tex || this.blankFace);
      gl.bindVertexArray(M.vao); gl.drawElementsInstanced(gl.TRIANGLES, M.count, M.type, 0, rows.length); st.calls++; st.tris += M.count / 3 * rows.length;
    };
    const batch = (d) => { // spots[i] = world position of rows[i], used for culling and detail
      if (v.solo >= 0 && d.slot !== undefined && d.slot !== v.solo) return; const hi = [], lo = [], far = [];
      for (let q = 0; q < d.rows.length; q++) {
        const s = d.spots[q], r = d.r || 2; if (!s || !vis(s[0], s[1] + r * 0.4, s[2], r)) continue;
        const near = Math.hypot(s[0] - E[0], s[1] - E[1], s[2] - E[2]); if (v.solo >= 0 && d.slot === undefined && near < v.clear + r) continue; // nothing rolls or walks in front of the mirror
        const l = near / zoom * B; if (l > (d.far || 260)) continue;
        const s2 = l * v.small; (d.low && s2 > FIGURE ? far : d.low && l > (d.near || 9) ? lo : hi).push(d.rows[q]);
      }
      run(d.mesh, hi, d); if (d.low) { run(d.low, lo, d); run(d.mesh + 'T', far, d); }
    };
    for (const d of f.draws) if (!d.wing) batch(d);
    this.drawCritters(v);

    // --- the meadow
    gl.disable(gl.CULL_FACE);
    for (const [p, plant, space] of [[P.tuft, this.tuft, v.tuft], [P.flower, this.flower, v.bloom]]) {
      const b = v.field, x = Math.floor(b[0] / space) - 1, z = Math.floor(b[1] / space) - 1, w = Math.ceil(b[2] / space) + 1 - x, h = Math.ceil(b[3] / space) + 1 - z; if (w < 1 || h < 1) continue;
      gl.useProgram(p.p); gl.uniform4i(p.u.uRect, x, z, w, 0); gl.uniform1f(p.u.uSpace, space); gl.bindVertexArray(plant.vao); gl.drawElementsInstanced(gl.TRIANGLES, plant.count, gl.UNSIGNED_SHORT, 0, w * h); st.calls++; st.tris += plant.count / 3 * w * h; st.plants = (st.plants || 0) + w * h;
    }
    // --- clouds, horizon + sky, only where nothing else landed
    gl.enable(gl.CULL_FACE); gl.useProgram(P.cloud.p); gl.bindVertexArray(this.cloudVAO); gl.drawElementsInstanced(gl.TRIANGLES, this.cloudCount, gl.UNSIGNED_INT, 0, 16); st.calls++; st.tris += this.cloudCount / 3 * 16;
    gl.disable(gl.CULL_FACE); gl.useProgram(P.far.p); gl.bindVertexArray(this.farVAO); gl.drawArrays(gl.TRIANGLES, 0, this.farCount); st.calls++; st.tris += this.farCount / 3;
    gl.useProgram(P.sky.p); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); st.calls++;
    // what shines: sun by day; moon, shooting star, stars and aurora by night. Blended small shapes, never a second sky-wide shader.
    { const night = f.env.night > 0.02; gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.heavens.p); gl.drawArrays(gl.TRIANGLES, 0, (night ? 3 + STARS : 1) * 6); st.calls++;
      if (night) { const n = f.festival > 0.01 ? 3840 : 1920; gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.aurora.p); gl.drawArrays(gl.TRIANGLES, 0, n); st.calls++; st.tris += n / 3; }
      gl.disable(gl.BLEND); gl.depthMask(true); }

    // --- see-through things
    gl.depthMask(false); gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.sea.p); gl.bindVertexArray(this.seaVAO); gl.drawElements(gl.TRIANGLES, this.seaCount, gl.UNSIGNED_SHORT, 0); st.calls++;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.blobN) { gl.useProgram(P.blob.p); gl.bindVertexArray(this.blob.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.blobN); st.calls++; }
    if (f.draws.some((d) => d.wing)) { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.useProgram(P.actor.p); for (const d of f.draws) if (d.wing) batch(d); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    if (f.bow > 0.01 || f.beams.length) {
      gl.useProgram(P.fx.p); gl.bindVertexArray(this.fxVAO); const u = P.fx.u;
      if (f.bow > 0.01) { gl.uniform1f(u.uAdd, 0.5); gl.uniform1f(u.uBeam, 0); gl.uniform4f(u.uAt, 0, -8, -196, 1); gl.uniform4f(u.uTint, 1, 1, 1, f.bow); gl.drawElements(gl.TRIANGLES, this.bowCount, gl.UNSIGNED_SHORT, 0); st.calls++; }
      gl.uniform1f(u.uAdd, 1); gl.uniform1f(u.uBeam, 1); for (const b of f.beams) { gl.uniform4f(u.uAt, b.x, b.y, b.z, b.r); gl.uniform4f(u.uTint, ...b.col, b.a); gl.drawElements(gl.TRIANGLES, this.beamCount, gl.UNSIGNED_SHORT, this.bowCount * 2); st.calls++; }
    }
    gl.useProgram(P.sprite.p);
    if (this.fixedN) { gl.bindVertexArray(this.fixed.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.fixedN); st.calls++; }
    if (this.partCount && this.partLast > f.time) { gl.bindVertexArray(this.part.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.partCount); st.calls++; }
    if (v.ui && v.ui.length) {
      const d = this.uiData, c = Math.min(MAX_UI, v.ui.length); for (let q = 0; q < c; q++) d.set(v.ui[q], q * 10);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ui.b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.ui.p); gl.bindVertexArray(this.ui.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c); gl.enable(gl.DEPTH_TEST); st.calls++;
    }
  }

  // ------------------------------------------------------------ GPU timing for the governor
  beginTimer() { const gl = this.gl; if (!this.tq || this.queries.length > 3) { this.q = null; return; } this.q = gl.createQuery(); gl.beginQuery(this.tq.TIME_ELAPSED_EXT, this.q); }
  endTimer() {
    const gl = this.gl; if (this.q) { gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.queries.push(this.q); }
    while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.queries.shift(), bad = gl.getParameter(this.tq.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q);
      if (!bad && ms < 500) { this.gpuMs = this.gpuMs ? this.gpuMs * 0.9 + ms * 0.1 : ms; this.gpuLast = ms; }
    }
  }
}
const VM = new Float32Array(16), PM = new Float32Array(16), PL = new Float32Array(20), RW = new Int32Array(MAX_ROWS);
const TUFTS = 1.9, BLOOMS = 0.95; // plants for every one of a view's `meadow`, along a line

// ---------------------------------------------------------------- the far horizon
/** triangles of x y z, rgb, haze (1 = pure sky), lamp glow, bob phase (-1 = still) */
function horizon() {
  const out = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let a = 0, R = 0, y0 = 0, k = 1, bob = -1;                                     // the shape being drawn: bearing, distance, height, size
  const put = (p) => { const [u, v, layer, c, haze, glow = 0] = p, r = R - layer * 2, ca = Math.cos(a), sa = Math.sin(a); out.push(ca * r - sa * u * k, y0 + v * k, sa * r + ca * u * k, ...c, haze, glow, bob); };
  const tri = (p, q, r) => { put(p); put(q); put(r); };
  const fan = (pts) => { for (let q = 1; q < pts.length - 1; q++) tri(pts[0], pts[q], pts[q + 1]); };
  const disc = (u, v, r, layer, c, haze, sq = 1, glow = 0) => fan(Array.from({ length: 10 }, (_, q) => [u + Math.cos(q / 10 * TAU) * r, v + Math.sin(q / 10 * TAU) * r * sq, layer, c, haze, glow]));
  // a dome of cloud: bright shoulder, then a fringe that is exactly the sky
  const puff = (u, r, layer, c, haze) => { const n = 8, at = (q, s, hz) => { const t = q / n * Math.PI; return [u + Math.cos(t) * r * s, Math.sin(t) * r * s * 0.72, layer, c, hz]; }, shade = (q) => 0.94 - (0.94 - haze) * Math.sin(q / n * Math.PI);
    for (let q = 0; q < n; q++) { const mid = [u, 0, layer, c, 0.96]; tri(mid, at(q, 0.86, shade(q)), at(q + 1, 0.86, shade(q + 1))); tri(at(q, 0.86, shade(q)), at(q, 1, 1), at(q + 1, 1, 1)); tri(at(q, 0.86, shade(q)), at(q + 1, 1, 1), at(q + 1, 0.86, shade(q + 1))); } };
  for (let i = 0; i < 20; i++) {
    a = (i + rnd() * 0.8) / 20 * TAU; R = 850 + rnd() * 40; y0 = 0; const big = 30 + rnd() * rnd() * 70, c = i % 3 ? [0.98, 0.82, 1.0] : [1.06, 0.90, 0.92];
    puff(0, big, 0, c, 0.22); puff(-big * 0.95, big * (0.45 + rnd() * 0.3), 2, c, 0.34); puff(big * 0.85, big * (0.45 + rnd() * 0.35), 3, c, 0.30); puff(big * (rnd() - 0.5), big * 0.55, 4, c, 0.48); if (i % 2) puff(big * 1.7, big * 0.32, 5, c, 0.40);
  }
  const rock = [0.70, 0.56, 0.90], rockLow = [0.56, 0.46, 0.84], grass = [0.66, 0.94, 0.80], bloom = [1.0, 0.66, 0.84], wall = [1.0, 0.92, 0.98], roof = [1.0, 0.48, 0.74], roof2 = [0.68, 0.56, 1.0], gold = [1.0, 0.84, 0.44], water = [0.82, 0.96, 1.0];
  [[-1.17, 600, 62, 1.25, 1], [-2.3, 660, 80, 0.8, 0], [0.2, 620, 58, 1.0, 1], [1.75, 680, 84, 0.72, 0], [3.25, 640, 66, 0.9, 1]].forEach(([ia, ir, iy, ik, castle], i) => {
    a = ia; R = ir; y0 = iy; k = ik * 1.5; bob = i;
    fan([[0, 1, 0, rock, 0.34], [-32, 0, 0, rock, 0.36], [-23, -9, 0, rock, 0.45], [-13, -15, 0, rockLow, 0.52], [-6, -31, 0, rockLow, 0.62], [0, -21, 0, rockLow, 0.55], [8, -23, 0, rockLow, 0.58], [15, -11, 0, rock, 0.48], [32, 0, 0, rock, 0.36]]);
    fan(Array.from({ length: 13 }, (_, q) => [Math.cos(q / 12 * Math.PI) * 34, Math.sin(q / 12 * Math.PI) * 7 - 0.5, 1, grass, 0.34]));
    tri([13, 1, 2, water, 0.2], [18, 1, 2, water, 0.2], [18.5, -38, 2, water, 0.95]); tri([13, 1, 2, water, 0.2], [18.5, -38, 2, water, 0.95], [14, -38, 2, water, 0.95]);   // waterfall
    for (const [u, v, r] of [[-24, 8, 6], [-18, 6, 4.5], [24, 7, 5]]) disc(u, v, r, 3, bloom, 0.3);
    const tower = (u, w, h, layer, c) => { fan([[u - w, 3, layer, wall, 0.3], [u + w, 3, layer, wall, 0.3], [u + w, h, layer, wall, 0.24], [u - w, h, layer, wall, 0.24]]);
      tri([u - w * 1.6, h, layer + 1, c, 0.24], [u + w * 1.6, h, layer + 1, c, 0.24], [u, h + w * 3.6, layer + 1, c, 0.24]);
      fan([[u - 0.9, h - 6, layer + 1, gold, 0.1, 1], [u + 0.9, h - 6, layer + 1, gold, 0.1, 1], [u + 0.9, h - 3, layer + 1, gold, 0.1, 1], [u, h - 2, layer + 1, gold, 0.1, 1], [u - 0.9, h - 3, layer + 1, gold, 0.1, 1]]);
      disc(u, h + w * 3.6 + 1, 1.4, layer + 1, gold, 0.1, 1, 0.8); };
    if (castle) { tower(-9, 3.4, 17, 2, roof2); tower(9, 3.4, 20, 2, roof2); tower(0, 4.6, 27, 4, roof); }
    else { disc(0, 17, 10, 3, bloom, 0.28, 0.85); disc(-7, 13, 6, 4, bloom, 0.34); disc(7, 14, 6.5, 5, bloom, 0.24); fan([[-1.6, 4, 2, rock, 0.3], [1.6, 4, 2, rock, 0.3], [1, 14, 2, rock, 0.3], [-1, 14, 2, rock, 0.3]]); }
  });
  // thin high wisps, kept away from the sun and moon: a soft middle, edges that are exactly the sky. Vertex: offset from the middle line, -2.
  [[0.35, 0.25, 0.75], [1.25, 0.37, 0.5], [3.45, 0.20, 0.85], [4.15, 0.33, 0.6], [5.2, 0.27, 0.7]].forEach(([wa, el, span], i) => {
    const n = 14, row = (s, side) => { const t = s / n, az = wa + (t - 0.5) * span, thick = Math.sin(t * Math.PI) * (17 + 6 * Math.sin(t * 9 + i)), off = side * thick, y = 900 * el + Math.sin(t * 7 + i * 2.1) * 9 + t * 34 + off;
      return [Math.cos(az) * 900, y, Math.sin(az) * 900, 1.12, 1.04, 1.08, side ? 1 : 1 - 0.85 * Math.sin(t * Math.PI), off, -2]; };
    for (let s = 0; s < n; s++) for (const side of [-1, 1]) out.push(...row(s, 0), ...row(s + 1, 0), ...row(s + 1, side), ...row(s, 0), ...row(s + 1, side), ...row(s, side));
  });
  return out;
}

// ---------------------------------------------------------------- time of day
const DAY = [ // t, top, mid, low, sun, ambient sky, ambient ground, shadow, fog, night
  [0.00, '#779FF8', '#BCCFFF', '#FFE0F0', '#FFF0D6', '#B9C6F2', '#C9A9C8', 1.0, 0.0031, 0],
  [0.45, '#7596F4', '#C4C9FF', '#FFD9EC', '#FFEFD2', '#BBC4F2', '#CBA9C6', 1.0, 0.0031, 0],
  [0.62, '#7872E2', '#F99BCB', '#FFC892', '#FFC79A', '#B4A0DC', '#C08FB4', 0.9, 0.0036, 0.12],
  [0.72, '#3B3A92', '#A067C4', '#F593B4', '#B98FC4', '#8D82CC', '#8E6CAE', 0.5, 0.0036, 0.65],
  [0.80, '#1D1F5E', '#3F3C97', '#8C6CC4', '#7F86D6', '#7078C6', '#5E5298', 0.5, 0.0034, 1],
  [0.92, '#1D1F5E', '#3F3C97', '#8C6CC4', '#7F86D6', '#7078C6', '#5E5298', 0.5, 0.0034, 1],
  [0.97, '#7F8BE6', '#FFB9CC', '#FFDDB4', '#FFD2B0', '#B4A8E0', '#C49ABC', 0.8, 0.0036, 0.15],
  [1.00, '#779FF8', '#BCCFFF', '#FFE0F0', '#FFF0D6', '#B9C6F2', '#C9A9C8', 1.0, 0.0031, 0],
].map((r) => r.map((v) => (typeof v === 'string' ? hex(v) : v)));
export function environment(t, sun) {
  t = ((t % 1) + 1) % 1; let k = 0; while (k < DAY.length - 2 && DAY[k + 1][0] <= t) k++;
  const a = DAY[k], b = DAY[k + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), q = u * u * (3 - 2 * u), g = (i) => (Array.isArray(a[i]) ? mix(a[i], b[i], q) : a[i] + (b[i] - a[i]) * q);
  const night = g(9), amb = g(5), scale = (c, s) => c.map((v) => v * s);
  return { sun, top: g(1), mid: g(2), low: g(3), sunCol: scale(g(4), 0.57), ambSky: scale(amb, 0.72), ambGnd: scale(g(6), 0.60), shadow: g(7), fog: g(8), night,
    seaA: mix(hex('#8EEBE0'), hex('#5A7FD0'), night), seaB: mix(hex('#54AEEB'), hex('#2C3590'), night) };
}
