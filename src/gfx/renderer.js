// Petalwick renderer: hand-written WebGL2 for a tiny integrated GPU driving up to 4 views.
// Static world = 1 multi-draw per view. Flowers = 1 draw, zero buffers. All bones = 1 texture upload per frame.
import * as SH from './shaders.js';
import { MeshBuilder } from './meshbuilder.js';
import { frustum, mul, clamp, TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { GT, N } from '../world/terrain.js';

import { ROWS, ROW_W } from './layout.js';
const MAX_PARTICLES = 3000, SPR = 64;              // bytes per sprite
const VIEW_STRIDE = 512;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('This computer or browser cannot start WebGL2.');
    this.md = gl.getExtension('WEBGL_multi_draw');
    this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    gl.getExtension('EXT_color_buffer_float');
    this.scale = 1; this.msaa = 2; /* 4x costs 1.6 ms on the N150; 2x at full resolution looks better than 4x at 71% */ this.density = 1; this.lodBias = 1; this.gpuMs = 0; this.queries = []; this.stats = {};
    this.programs(); this.buffers(); this.targets();
  }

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
    // units: 0 ground, 1 paint, 2 height, 3 bones, 4 face, 5 atlas, 6 post
    const W = { uGround: 0, uPaint: 1, uHeight: 2, uBones: 3, uFace: 4, uAtlas: 5 };
    this.P = {
      world: this.prog(SH.worldVS, SH.worldFS, W), meadow: this.prog(SH.meadowVS, SH.plainFS, W), actor: this.prog(SH.actorVS, SH.actorFS, W),
      sky: this.prog(SH.skyVS, SH.skyFS), sea: this.prog(SH.seaVS, SH.seaFS, W), cloud: this.prog(SH.cloudVS, SH.plainFS), blob: this.prog(SH.blobVS, SH.blobFS),
      sprite: this.prog(SH.spriteVS, SH.spriteFS, W), fx: this.prog(SH.fxVS, SH.fxFS), ui: this.prog(SH.uiVS, SH.spriteFS, W),
      down: this.prog(SH.postVS, SH.downFS, { uTex: 6 }), blur: this.prog(SH.postVS, SH.blurFS, { uTex: 6 }), final: this.prog(SH.postVS, SH.finalFS, { uTex: 6, uBloom: 7 }),
    };
    for (const [n, p] of Object.entries(this.P)) this.finish(p, n);
  }
  tex(unit, w, h, ifmt, fmt, type, data, { filter = this.gl.LINEAR, mip = false } = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  vao(setup) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); setup(gl); gl.bindVertexArray(null); return v; }
  buf(target, data, usage) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage || gl.STATIC_DRAW); return b; }

  buffers() {
    const gl = this.gl;
    this.frameData = new Float32Array(56); this.frameUBO = this.buf(gl.UNIFORM_BUFFER, this.frameData.byteLength, gl.DYNAMIC_DRAW);
    this.viewData = new Float32Array(VIEW_STRIDE / 4 * 5); this.viewUBO = this.buf(gl.UNIFORM_BUFFER, this.viewData.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameUBO);
    this.bones = new Float32Array(ROW_W * ROWS * 4); this.boneTex = this.tex(3, ROW_W, ROWS, gl.RGBA32F, gl.RGBA, gl.FLOAT, this.bones, { filter: gl.NEAREST });
    this.atlasTex = this.atlas();
    this.blankFace = this.tex(4, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.empty = gl.createVertexArray();

    // meadow plant: 3 blades, 1 stem, 5 round petals, 1 heart. 20 triangles.
    { const v = [], tri = (k, ...p) => p.forEach((q) => v.push(...q, k));
      for (let k = 0; k < 3; k++) { const a = k * 2.1, c = Math.cos(a), s = Math.sin(a), w = 0.075; tri(0, [c * 0.09 - s * w, 0, s * 0.09 + c * w], [c * 0.09 + s * w, 0, s * 0.09 - c * w], [c * 0.26, 0.42 + k * 0.07, s * 0.26]); }
      tri(1, [-0.022, 0, 0], [0.022, 0, 0], [0, 0.5, 0]);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU, P = (r, o, y) => [Math.cos(a + o) * r, y, Math.sin(a + o) * r]; const i = P(0.02, 0, 0.49), l = P(0.135, -0.50, 0.545), r = P(0.135, 0.50, 0.545), L = P(0.205, -0.27, 0.56), R = P(0.205, 0.27, 0.56); tri(2, i, l, r); tri(2, l, L, r); tri(2, L, R, r); }
      { const P = (k) => [Math.cos(k * 2.094) * 0.062, 0.565, Math.sin(k * 2.094) * 0.062]; tri(3, P(0), P(1), P(2)); }
      this.meadowCount = v.length / 4; this.meadowVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }); }

    // sea: rings that get wider with distance
    { const v = [], ix = [], rings = [0, 40, 90, 140, 180, 220, 280, 400, 700, 1400], S = 40;
      for (const r of rings) for (let s = 0; s <= S; s++) v.push(Math.cos(s / S * TAU) * r, Math.sin(s / S * TAU) * r);
      for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < S; s++) { const a = r * (S + 1) + s, b = a + S + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
      this.seaCount = ix.length; this.seaVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }); }

    // cumulus
    { const m = new MeshBuilder(); for (const [x, y, z, r] of [[0, 0, 0, 1], [1.05, -0.18, 0.1, 0.72], [-1.1, -0.15, -0.1, 0.78], [0.5, 0.42, -0.2, 0.68], [-0.5, 0.36, 0.2, 0.7], [1.75, -0.35, 0, 0.42], [-1.8, -0.34, 0, 0.45]]) m.ball(x, y, z, r, r * 0.85, r * 0.8, 9, 6);
      const P = m.packStatic(); this.cloudCount = P.index.length; this.cloudVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, P.data); this.buf(gl.ELEMENT_ARRAY_BUFFER, P.index); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12); }); }

    // rainbow + light beam
    { const v = [], ix = [], cols = ['#FF6FA8', '#FFA97A', '#FFE27A', '#8FE8B8', '#7CC8FF', '#B79CFF'].map(hex), S = 44; let base = 0;
      cols.forEach((c, b) => { const r0 = 128 - b * 3.4, r1 = r0 - 3.4; for (let s = 0; s <= S; s++) { const a = s / S * Math.PI, f = 0.42 * Math.min(1, Math.sin(a) * 2.2 + 0.12); for (const r of [r0, r1]) v.push(Math.cos(a) * r, Math.sin(a) * r, 0, ...c, f * (b === 0 && r === r0 || b === 5 && r === r1 ? 0 : 1)); }
        for (let s = 0; s < S; s++) { const q = base + s * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } base += (S + 1) * 2; });
      this.bowCount = ix.length; const b0 = base; for (let s = 0; s <= 24; s++) { const a = s / 24 * TAU; v.push(Math.cos(a), 0, Math.sin(a), 1, 1, 1, 0.5); v.push(Math.cos(a) * 1.5, 90, Math.sin(a) * 1.5, 1, 1, 1, 0); }
      for (let s = 0; s < 24; s++) { const q = b0 + s * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } this.beamCount = ix.length - this.bowCount;
      this.fxVAO = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array(v)); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); }); }

    // instanced quads: blobs, sprites, ui
    const inst = (stride, attrs, bytes, usage) => { const b = gl.createBuffer(); const v = this.vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, usage || gl.DYNAMIC_DRAW); attrs.forEach(([n, o], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, stride, o); gl.vertexAttribDivisor(k, 1); }); }); return { b, v }; };
    this.blobData = new Float32Array(8 * 96); this.blob = inst(32, [[4, 0], [4, 16]], this.blobData.byteLength); this.blobN = 0;
    const sprAttr = [[4, 0], [4, 16], [4, 32], [4, 48]];
    this.partData = new Float32Array(MAX_PARTICLES * 16); this.part = inst(SPR, sprAttr, this.partData.byteLength); this.partHead = 0; this.partFrom = -1; this.partEnd = new Float32Array(MAX_PARTICLES);
    this.fixedMax = 512; this.fixedData = new Float32Array(this.fixedMax * 16); this.fixed = inst(SPR, sprAttr, this.fixedData.byteLength); this.fixedN = 0;
    this.uiData = new Float32Array(10 * 64); this.ui = inst(40, [[4, 0], [4, 16], [2, 32]], this.uiData.byteLength);
    this.meshes = {};
  }

  /** 4x4 atlas painted with Canvas2D: glows, stars, hearts, petals and the four player badges */
  atlas() {
    const s = 128, c = document.createElement('canvas'); c.width = c.height = s * 4; const g = c.getContext('2d');
    const at = (k, f) => { g.save(); g.beginPath(); g.rect((k % 4) * s, (k >> 2) * s, s, s); g.clip(); g.translate((k % 4 + 0.5) * s, ((k >> 2) + 0.5) * s); f(g); g.restore(); };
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
    PLAYERS.forEach((p, k) => at(8 + k, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fill(); g.fillStyle = p.css; g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.fill(); g.fillStyle = '#fff'; [() => heart(29), () => star(5, 34, 16), () => moon(28), () => clover(29)][k](); g.fill(); }));
    at(12, () => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.moveTo(-11, -38); g.lineTo(0, -26); g.lineTo(11, -38); g.stroke(); } });
    at(13, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(52, 0); g.quadraticCurveTo(18, -14, 8, -40); g.quadraticCurveTo(20, 0, 8, 40); g.quadraticCurveTo(18, 14, 52, 0); g.fill(); });
    at(14, () => { g.fillStyle = '#fff'; clover(40); g.fill(); g.fillStyle = 'rgba(255,220,120,1)'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); });
    at(15, () => glow(60, [[0, 0.5], [0.55, 0.38], [0.8, 0.12], [1, 0]]));
    this.atlasCanvas = c;
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = this.tex(5, s * 4, s * 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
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

  setWorld(mesh, ground, mask, H) {
    const gl = this.gl;
    this.worldVAO = this.vao(() => {
      this.buf(gl.ARRAY_BUFFER, mesh.data); this.buf(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    });
    this.chunks = mesh.chunks; this.order = new Int32Array(mesh.chunks.length); this.dist = new Float32Array(mesh.chunks.length);
    this.counts = new Int32Array(mesh.chunks.length); this.offsets = new Int32Array(mesh.chunks.length);
    this.groundTex = this.tex(0, GT, GT, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ground, { mip: true });
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 2);
    const hm = new Float32Array(N * N * 2); for (let k = 0; k < N * N; k++) { hm[k * 2] = H[k]; hm[k * 2 + 1] = mask[k]; }
    this.heightTex = this.tex(2, N, N, gl.RG16F, gl.RG, gl.FLOAT, hm);
  }
  setPaint(px, S) { const gl = this.gl; this.paintS = S; this.paintTex = this.tex(1, S, S, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  updatePaint(px, x0, y0, x1, y1) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, this.paintS); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }
  /** register or replace a rigged mesh. P = MeshBuilder.packRigged() */
  setMesh(name, P) {
    const gl = this.gl, old = this.meshes[name]; if (old) { gl.deleteVertexArray(old.vao); gl.deleteBuffer(old.vb); gl.deleteBuffer(old.ib); }
    let vb, ib; const vao = this.vao(() => {
      vb = this.buf(gl.ARRAY_BUFFER, P.data); ib = this.buf(gl.ELEMENT_ARRAY_BUFFER, P.index);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 28, 20);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.UNSIGNED_SHORT, true, 28, 24);
    });
    this.meshes[name] = { vao, vb, ib, count: P.index.length };
  }
  faceTexture(canvas, old) {
    const gl = this.gl; if (old) gl.deleteTexture(old);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t;
  }

  // ------------------------------------------------------------ particles
  spawn(x, y, z, vx, vy, vz, o) {
    const k = this.partHead, a = k * 16, d = this.partData; this.partHead = (k + 1) % MAX_PARTICLES;
    d[a] = x; d[a + 1] = y; d[a + 2] = z; d[a + 3] = o.size ?? 0.3; d[a + 4] = vx; d[a + 5] = vy; d[a + 6] = vz; d[a + 7] = this.time + (o.delay || 0);
    const c = o.col || C.white; d[a + 8] = c[0]; d[a + 9] = c[1]; d[a + 10] = c[2]; d[a + 11] = o.add ?? 0.8; d[a + 12] = o.life ?? 1; d[a + 13] = o.shape ?? 4; d[a + 14] = o.g ?? 0; d[a + 15] = o.spin ?? 0;
    this.partEnd[k] = d[a + 7] + d[a + 12]; this.partDirty = true; this.partLast = Math.max(this.partLast || 0, this.partEnd[k]);
    if (this.partFrom < 0) this.partFrom = k; this.partCount = Math.min(MAX_PARTICLES, (this.partCount || 0) + 1); this.partNew = (this.partNew || 0) + 1;
  }
  /** permanent sprites: lamps (life 0) and wish stars (life -1) */
  setFixed(list) {
    const d = this.fixedData; this.fixedN = Math.min(list.length, this.fixedMax);
    for (let k = 0; k < this.fixedN; k++) { const s = list[k], c = s.col, a = k * 16; d.set([s.x, s.y, s.z, s.size, 0, 0, 0, 0, c[0], c[1], c[2], s.add ?? 1, s.life, s.shape, 0, 0], a); }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.fixed.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, this.fixedN * 16);
  }
  addBlob(x, y, z, n, r, a) { if (this.blobN >= 96) return; this.blobData.set([x, y, z, r, n[0], n[1], n[2], a], this.blobN++ * 8); }

  // ------------------------------------------------------------ frame
  /**
   * frame: { time, env, views:[{x,y,w,h (0..1, y from top), eye, yaw, pitch, fr:[l,r,b,t], focus, grid, ui:[...]}], draws:[{mesh, rows, face, wing, pos?, r?}], beams:[], bow, who:[[x,y,z,r]x4], grade }
   */
  render(f) {
    const gl = this.gl, W = this.W, H = this.H; this.time = f.time;
    const sw = Math.max(16, Math.round(W * this.scale)), sh = Math.max(16, Math.round(H * this.scale));
    this.beginTimer();
    // --- uploads, once for all views
    const F = this.frameData, e = f.env; F.set([f.time, e.night, f.beat || 0, f.festival || 0, ...e.sun, e.shadow, ...e.sunCol, 0, ...e.ambSky, 0, ...e.ambGnd, 0, ...e.top, 0, ...e.mid, 0, ...e.low, e.fog, ...e.seaA, 0, ...e.seaB, 0]);
    for (let k = 0; k < 4; k++) { const w = f.who[k]; F.set(w || [0, -999, 0, 0], 40 + k * 4); }
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameUBO); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F);
    f.views.forEach((v, k) => this.packView(v, k, sw, sh)); gl.bindBuffer(gl.UNIFORM_BUFFER, this.viewUBO); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.viewData);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.boneTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW_W, ROWS, gl.RGBA, gl.FLOAT, this.bones);
    if (this.blobN) { gl.bindBuffer(gl.ARRAY_BUFFER, this.blob.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.blobData, 0, this.blobN * 8); }
    if (this.partDirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.part.b); const n = Math.min(this.partNew, MAX_PARTICLES), a = this.partFrom;
      if (a + n <= MAX_PARTICLES) gl.bufferSubData(gl.ARRAY_BUFFER, a * SPR, this.partData, a * 16, n * 16); else gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.partData);
      this.partDirty = false; this.partFrom = -1; this.partNew = 0;
    }
    for (const [u, t] of [[0, this.groundTex], [1, this.paintTex], [2, this.heightTex], [5, this.atlasTex]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, sw, sh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, sw, sh);
    gl.depthMask(true); gl.clearColor(...e.low, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const st = this.stats; st.tris = 0; st.calls = 0; st.chunks = 0;
    f.views.forEach((v, k) => this.drawView(f, v, k));
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty);

    // --- resolve + glow + present
    if (this.msaa > 1) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.rfbo);
      gl.blitFramebuffer(0, 0, sw, sh, 0, 0, sw, sh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    } else gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    const P = this.P, S = [sw / W, sh / H, 1 / W, 1 / H];
    gl.activeTexture(gl.TEXTURE6); gl.viewport(0, 0, this.bw, this.bh);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.bindFramebuffer(gl.FRAMEBUFFER, this.b0); gl.useProgram(P.down.p); gl.uniform4f(P.down.u.uS, ...S); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.blur.p);
    for (const [src, dst, x, y] of [[this.b0t, this.b1, 1.6, 0], [this.b1t, this.b0, 0, 1.6]]) { gl.bindTexture(gl.TEXTURE_2D, src); gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.uniform2f(P.blur.u.uD, x / this.bw, y / this.bh); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.final.p); gl.uniform4f(P.final.u.uS, ...S); gl.uniform4f(P.final.u.uGrade, 0.30 + e.night * 0.55, 1.14, 0.30, f.flash || 0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.b0t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null); this.endTimer(); this.blobN = 0;
  }

  packView(v, k, sw, sh) {
    v.px = [Math.round(v.x * sw), Math.round((1 - v.y - v.h) * sh), Math.round((v.x + v.w) * sw) - Math.round(v.x * sw), Math.round((1 - v.y) * sh) - Math.round((1 - v.y - v.h) * sh)];
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    const f = v.fwd = [sy * cp, sp, cy * cp], r = v.right = [-cy, 0, sy], u = v.up = [-sy * sp, cp, -cy * sp]; // right = fwd x up
    const E = v.eye, V = VM; V[0] = r[0]; V[4] = r[1]; V[8] = r[2]; V[1] = u[0]; V[5] = u[1]; V[9] = u[2]; V[2] = -f[0]; V[6] = -f[1]; V[10] = -f[2]; V[3] = V[7] = V[11] = 0; V[15] = 1;
    V[12] = -(r[0] * E[0] + r[1] * E[1] + r[2] * E[2]); V[13] = -(u[0] * E[0] + u[1] * E[1] + u[2] * E[2]); V[14] = f[0] * E[0] + f[1] * E[1] + f[2] * E[2];
    frustum(PM, v.fr[0], v.fr[1], v.fr[2], v.fr[3], 0.12, 1500);
    v.vp = v.vp || new Float32Array(16); mul(v.vp, PM, V);
    const G = v.grid = Math.max(8, Math.round((v.meadow || 64) * Math.sqrt(this.density))), spacing = (v.reach || 26) * 2 / G;
    const o = k * VIEW_STRIDE / 4, d = this.viewData; d.set(v.vp, o); d.set([...E, 0, ...f, 0, ...r, 0, ...u, 0, ...v.fr, v.focus[0], v.focus[1], (v.reach || 26), spacing, v.px[2], v.px[3], 1, 0, ...(v.cut || [0, -999, 0, 0])], o + 16);
  }

  drawView(f, v, k) {
    const gl = this.gl, P = this.P, st = this.stats; const [px, py, pw, ph] = v.px;
    gl.viewport(px, py, pw, ph); gl.scissor(px, py, pw, ph); gl.bindBufferRange(gl.UNIFORM_BUFFER, 1, this.viewUBO, k * VIEW_STRIDE, 192);
    // cull planes
    const m = v.vp, pl = PL; for (let q = 0; q < 5; q++) { const s = q & 1 ? -1 : 1, c = q >> 1; let a, b, d, w; if (q < 4) { a = m[3] + s * m[c]; b = m[7] + s * m[4 + c]; d = m[11] + s * m[8 + c]; w = m[15] + s * m[12 + c]; } else { a = m[3]; b = m[7]; d = m[11]; w = m[15]; } const l = Math.hypot(a, b, d); pl[q * 4] = a / l; pl[q * 4 + 1] = b / l; pl[q * 4 + 2] = d / l; pl[q * 4 + 3] = w / l; }
    const vis = (x, y, z, r) => { for (let q = 0; q < 20; q += 4) if (pl[q] * x + pl[q + 1] * y + pl[q + 2] * z + pl[q + 3] < -r) return false; return true; };

    // --- island, near to far, one call
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(true);
    let n = 0; const E = v.eye, B = this.lodBias, near = [];
    for (let c = 0; c < this.chunks.length; c++) { const q = this.chunks[c]; if (!vis(q.x, q.y, q.z, q.r)) continue; near.push(c); this.dist[c] = Math.max(0, Math.hypot(q.x - E[0], q.z - E[2]) - 16) + Math.max(0, E[1] - q.y - 30) * 0.4; }
    near.sort((a, b) => this.dist[a] - this.dist[b]);
    for (const c of near) { const d = this.dist[c] * B, L = this.chunks[c].lods[d < 34 ? 0 : d < 105 ? 1 : 2]; if (!L.count) continue; this.counts[n] = L.count; this.offsets[n++] = L.first * 4; st.tris += L.count / 3; }
    gl.useProgram(P.world.p); gl.bindVertexArray(this.worldVAO);
    if (this.md) { this.md.multiDrawElementsWEBGL(gl.TRIANGLES, this.counts, 0, gl.UNSIGNED_INT, this.offsets, 0, n); st.calls++; } else for (let q = 0; q < n; q++) { gl.drawElements(gl.TRIANGLES, this.counts[q], gl.UNSIGNED_INT, this.offsets[q]); st.calls++; }
    st.chunks += n;

    // --- everyone
    gl.useProgram(P.actor.p); gl.activeTexture(gl.TEXTURE4);
    const zoom = 1 / (v.fr[3] - v.fr[2]); // a merged, pulled-back camera sees everybody smaller
    const run = (mesh, rows, d) => {
      const M = this.meshes[mesh]; if (!M || !rows.length) return;
      RW.set(rows); gl.uniform1iv(P.actor.u.uRows, RW, 0, rows.length); if (d.face !== undefined) gl.bindTexture(gl.TEXTURE_2D, d.face || this.blankFace);
      gl.bindVertexArray(M.vao); gl.drawElementsInstanced(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0, rows.length); st.calls++; st.tris += M.count / 3 * rows.length;
    };
    const batch = (d) => { // spots[i] = world position of rows[i], used for culling and detail
      if (v.solo >= 0 && d.slot !== undefined && d.slot !== v.solo) return; const hi = [], lo = [];
      for (let q = 0; q < d.rows.length; q++) {
        const s = d.spots[q], r = d.r || 2; if (!s || !vis(s[0], s[1] + r * 0.4, s[2], r)) continue;
        const l = Math.hypot(s[0] - E[0], s[1] - E[1], s[2] - E[2]) / zoom * B; if (l > (d.far || 260)) continue;
        (d.low && l > (d.near || 9) ? lo : hi).push(d.rows[q]);
      }
      run(d.mesh, hi, d); if (d.low) run(d.low, lo, d);
    };
    for (const d of f.draws) if (!d.wing) batch(d);

    // --- flowers
    gl.disable(gl.CULL_FACE); gl.useProgram(P.meadow.p); gl.uniform1i(P.meadow.u.uGrid, v.grid); gl.bindVertexArray(this.meadowVAO);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.meadowCount, v.grid * v.grid); st.calls++; st.tris += this.meadowCount / 3 * v.grid * v.grid;
    // --- clouds + sky, only where nothing else landed
    gl.enable(gl.CULL_FACE); gl.useProgram(P.cloud.p); gl.bindVertexArray(this.cloudVAO); gl.drawElementsInstanced(gl.TRIANGLES, this.cloudCount, gl.UNSIGNED_INT, 0, 16); st.calls++; st.tris += this.cloudCount / 3 * 16;
    gl.disable(gl.CULL_FACE); gl.useProgram(P.sky.p); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); st.calls++;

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
      const d = this.uiData, c = Math.min(64, v.ui.length); for (let q = 0; q < c; q++) d.set(v.ui[q], q * 10);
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
const VM = new Float32Array(16), PM = new Float32Array(16), PL = new Float32Array(20), RW = new Int32Array(32);

// ---------------------------------------------------------------- time of day
const DAY = [ // t, top, mid, low, sun, ambient sky, ambient ground, shadow, fog, night
  [0.00, '#6FA8FF', '#A9D4FF', '#FFE3EE', '#FFF0D6', '#B9C6F2', '#C9A9C8', 1.0, 0.0031, 0],
  [0.45, '#6A9BFA', '#B4D0FF', '#FFDDEB', '#FFEFD2', '#BBC4F2', '#CBA9C6', 1.0, 0.0031, 0],
  [0.62, '#7C7FE8', '#F5A6CE', '#FFC9A0', '#FFC79A', '#B4A0DC', '#C08FB4', 0.9, 0.0036, 0.12],
  [0.72, '#3B3A92', '#A067C4', '#F593B4', '#B98FC4', '#8D82CC', '#8E6CAE', 0.5, 0.0036, 0.65],
  [0.80, '#1D1F5E', '#3F3C97', '#8C6CC4', '#7F86D6', '#7078C6', '#5E5298', 0.5, 0.0034, 1],
  [0.92, '#1D1F5E', '#3F3C97', '#8C6CC4', '#7F86D6', '#7078C6', '#5E5298', 0.5, 0.0034, 1],
  [0.97, '#7F8BE6', '#FFB9CC', '#FFDDB4', '#FFD2B0', '#B4A8E0', '#C49ABC', 0.8, 0.0036, 0.15],
  [1.00, '#6FA8FF', '#A9D4FF', '#FFE3EE', '#FFF0D6', '#B9C6F2', '#C9A9C8', 1.0, 0.0031, 0],
].map((r) => r.map((v) => (typeof v === 'string' ? hex(v) : v)));
export function environment(t, sun) {
  t = ((t % 1) + 1) % 1; let k = 0; while (k < DAY.length - 2 && DAY[k + 1][0] <= t) k++;
  const a = DAY[k], b = DAY[k + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), q = u * u * (3 - 2 * u), g = (i) => (Array.isArray(a[i]) ? mix(a[i], b[i], q) : a[i] + (b[i] - a[i]) * q);
  const night = g(9), amb = g(5), scale = (c, s) => c.map((v) => v * s);
  return { sun, top: g(1), mid: g(2), low: g(3), sunCol: scale(g(4), 0.57), ambSky: scale(amb, 0.72), ambGnd: scale(g(6), 0.60), shadow: g(7), fog: g(8), night,
    seaA: mix(hex('#8EEBE0'), hex('#5A7FD0'), night), seaB: mix(hex('#54AEEB'), hex('#2C3590'), night) };
}
