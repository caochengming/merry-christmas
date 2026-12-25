(() => {
const $ = s => document.querySelector(s), body = document.body, Q = new URLSearchParams(location.search);
const cv = $('#gl'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2, wait = ms => new Promise(r => setTimeout(r, ms));
const setS = s => { body.dataset.s = s; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!gl) { $('#cover h1').textContent = STORY.title; $('.tip').textContent = '这个浏览器放不出动画，请换系统自带的浏览器打开'; setS('cover'); return; }

// ---------- 基础 ----------
let seed = 1224; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => { let u = 0; while (!u) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * R()); };
const f16 = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const mobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
function prog(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o), s.slice(0, 400)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
  return { p, u };
}
let cur; const use = p => { cur = p; gl.useProgram(p.p); };
function U(o) { let unit = 0; for (const k in o) { const u = cur.u[k]; if (!u) continue; const v = o[k]; switch (u.t) {
  case gl.FLOAT: gl.uniform1f(u.l, v); break; case gl.INT: gl.uniform1i(u.l, v); break; case gl.INT_VEC2: gl.uniform2iv(u.l, v); break;
  case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
  case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, unit++); break; } } }
const P = {}; for (const [k, v, f] of [['sky', 'full', 'sky'], ['bg', 'full', 'bg'], ['part', 'partV', 'partF'], ['spark', 'sparkV', 'partF'], ['snow', 'snowV', 'snowF'], ['ball', 'ballV', 'ballF'], ['star', 'starV', 'starF'], ['glow', 'glowV', 'glowF'], ['card', 'cardV', 'cardF'], ['fw', 'fwV', 'partF'], ['swarm', 'swarmV', 'swarmF'], ['down', 'full', 'down'], ['up', 'full', 'up'], ['post', 'full', 'post']]) P[k] = prog(GL[v], GL[f]);
const empty = gl.createVertexArray();
function vao(list, div) { const a = gl.createVertexArray(), bs = []; gl.bindVertexArray(a); list.forEach(([d, n], i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, div === undefined ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(i, 1); bs.push(b); }); gl.bindVertexArray(null); return { a, bs }; }
const put = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
function target(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (f16) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } }; }
const to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height); };
const tri = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
function canvasTex(c) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }

// ---------- 粒子形状 ----------
const TW = 256, TH = mobile ? 176 : 272, N = TW * TH, STAR = [0, 10.25, 0];
const radius = u => 3.55 * Math.pow(1 - u, .86) + .10;
function shape(fn) { const p = new Float32Array(N * 4), c = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const o = fn(i, i / N); p.set(o[0], i * 4); c.set(o[1], i * 4); }
  const mk = d => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, TH, 0, gl.RGBA, gl.FLOAT, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; }; return { p: mk(p), c: mk(c) }; }
const perm = Uint32Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[perm[i], perm[j]] = [perm[j], perm[i]]; }
function treeShape() {
  const br = []; for (let j = 0; j < 300; j++) { const u = Math.pow((j + R()) / 300, 1.28); br.push({ y: mix(1.25, 10.0, u), a: j * 2.39996 + R() * .5, L: radius(u) * mix(.80, 1.10, R()) + .10, w: 0 }); }
  let s = 0; for (const b of br) { s += Math.pow(b.L, 1.45); b.w = s; }
  return shape(i0 => { const i = perm[i0], q = i / N;
    if (i0 < N * .05) { const u = Math.pow(R(), 1.4), a = R() * TAU, r = radius(u) * .72 * Math.sqrt(R()); return [[Math.cos(a) * r, mix(1.0, 9.6, u), Math.sin(a) * r, 0], [.002, .012, .013, .46]]; }
    if (q < .60) { let x = R() * s, lo = 0, hi = br.length - 1; while (lo < hi) { const m = lo + hi >> 1; br[m].w < x ? lo = m + 1 : hi = m; } const b = br[lo];
      const k = Math.pow(R(), .62), side = (R() < .5 ? -1 : 1), tw = Math.pow(R(), .8) * (.10 + .62 * (1 - k)) * Math.min(1, b.L * .55 + .2);
      const rr = b.L * k + tw * .55 + G() * .02, off = side * tw + G() * .025; const ca = Math.cos(b.a), sa = Math.sin(b.a);
      const y = b.y - .34 * b.L * k + .13 * b.L * k * k - tw * .20 + G() * .05;
      const tip = sm(.45, 1, k + tw * .3), fr = R();
      let col = [mix(.006, .06, tip), mix(.045, .52, tip), mix(.045, .36, tip)]; if (fr > .84) col = [.42 * tip + .02, .80 * tip + .04, .76 * tip + .04]; if (fr < .02) col = [.9, .52, .22];
      return [[ca * rr - sa * off, y, sa * rr + ca * off, 0 + R() * .98], [...col.map(v => v * .62), mix(.062, .098, R())]]; }
    if (q < .80) { const kind = q < .70 ? 1 : 2, t = R(), u = t, tn = 4.25, a = t * tn * TAU + (kind === 2 ? Math.PI : 0) + .6, y = mix(.75, 9.95, Math.pow(t, .94));
      const wd = mix(.46, .14, t), st = R(), edge = st < .34 ? (R() < .5 ? -1 : 1) : (R() * 2 - 1), rr = radius(clamp((y - 1) / 8.9)) + .34 + G() * (R() < .08 ? .20 : .012), yy = y + edge * wd * .5 + G() * (R() < .12 ? .16 : .012);
      const g = .55 + R() * .8, col = kind === 1 ? [1.0 * g, .60 * g, .24 * g] : [1.0 * g, .13 * g, .12 * g];
      return [[Math.cos(a) * rr, yy, Math.sin(a) * rr, kind + t * .98], [...col.map(v => v * (Math.abs(edge) === 1 ? .95 : .55)), Math.abs(edge) === 1 ? .060 : .052]]; }
    if (q < .845) { const u = Math.pow(R(), 1.5), a = R() * TAU, rr = radius(u) * mix(.80, 1.02, R()), y = mix(.85, 9.8, u), big = R() < .055, w = R();
      const col = w < .66 ? [1.5, .74, .26] : w < .86 ? [1.5, .20, .18] : [.65, 1.15, 1.3];
      return [[Math.cos(a) * rr, y, Math.sin(a) * rr, 3 + R() * .98], [...col.map(v => v * (big ? .95 : .80)), big ? .19 : .09]]; }
    if (q < .985) { const r = 1.2 + Math.pow(R(), .75) * 6.9, arm = Math.floor(R() * 3) / 3 * TAU, a = arm + r * .72 + G() * .42, w = R(), f = 1 - sm(3, 8.1, r) * .85;
      const col = w < .55 ? [1, .55, .28] : w < .72 ? [1, .22, .20] : [.55, .85, 1];
      return [[Math.cos(a) * r, .10 + Math.abs(G()) * .10 * (1 + 2 * R() * R()), Math.sin(a) * r, 4 + R() * .98], [...col.map(v => v * .55 * f), .055]]; }
    const a = R() * TAU, y = R() * 1.2, r = .22; return [[Math.cos(a) * r, y, Math.sin(a) * r, 0], [.10, .045, .025, .09]]; });
}
// 从画布取点，拼成文字或轮廓
function fromCanvas(w, h, draw, W, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, w, h); const d = x.getImageData(0, 0, w, h).data, pts = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (d[k + 3] > 90) pts.push(i, j, d[k], d[k + 1], d[k + 2]); }
  const M = pts.length / 5, S = W / w, ar = o.arc || 0;
  return shape(i0 => { const i = perm[i0], q = i / N;
    if (q < ar) { const t = R(), a = o.path(t); return [[(a[0] - w / 2) * S + G() * .02, -(a[1] - h / 2) * S + G() * .02, G() * .03, 6 + t * .98], [...mixc([1, .36, .48], [1, .72, .34], t).map(v => v * .9), .06]]; }
    if (q > .88) { const a = R() * TAU, r = 2 + R() * 9; const g = .25 + 3.4 * Math.pow(R(), 5); return [[Math.cos(a) * r, (R() - .5) * 9, Math.sin(a) * r * .6, 5], [g, g * .75, g * .9, .05]]; }
    const m = (R() * M | 0) * 5, b = .62 + .6 * R(), sp = R() < .05 ? .10 : .012;
    const cc = k => Math.pow(pts[m + k] / 255, o.sat || 1) * (o.sat ? 1.35 : 1) * b; return [[(pts[m] + R() - w / 2) * S + G() * sp, -(pts[m + 1] + R() - h / 2) * S + G() * sp, G() * (o.z || .07), 5], [cc(2), cc(3), cc(4), (o.size || .058) * (R() < .03 ? 2.3 : 1)]]; }); }
const mixc = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const P2 = d => new Path2D(d);
const flakeShape = () => fromCanvas(1000, 1000, (x, w, h) => { x.translate(w / 2, h / 2); x.lineCap = 'round'; const g = x.createRadialGradient(0, 0, 20, 0, 0, 470); g.addColorStop(0, '#fff1c9'); g.addColorStop(.35, '#ffffff'); g.addColorStop(1, '#7fd0ff'); x.strokeStyle = x.fillStyle = g;
  for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.lineWidth = 12; x.beginPath(); x.moveTo(0, -40); x.lineTo(0, -455); x.stroke(); x.lineWidth = 9; for (const [y, l] of [[-150, 74], [-235, 122], [-320, 96], [-395, 54]]) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.lineTo(s * l * .82, y - l * .62); x.stroke(); if (l > 90) { x.beginPath(); x.moveTo(s * l * .45, y - l * .34); x.lineTo(s * l * .45, y - l * .86); x.stroke(); } } x.beginPath(); x.arc(0, -468, 11, 0, TAU); x.fill(); x.restore(); }
  x.lineWidth = 9; for (const q of [58, 104]) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3 + (q > 60 ? 0 : Math.PI / 6); x.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } x.stroke(); } }, 7.9, { size: .054, z: .05 });
const REAR = [150, 470];
const sleighShape = () => fromCanvas(1200, 700, (x) => { x.lineCap = x.lineJoin = 'round'; const part = (tx, ty, s, f) => { x.save(); x.translate(tx, ty); x.scale(s, s); f(); x.restore(); }, F = (d, c) => { x.fillStyle = c; x.fill(P2(d)); }, S = (d, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(P2(d)); };
  const deer = (tx, ty, lead) => part(tx, ty, 1.75, () => { const c = '#ffcf7d'; F('M-46 0C-46 -14 -20 -22 6 -20C26 -20 34 -14 40 -2C46 16 30 21 0 21C-30 21 -46 16 -46 0Z', c); F('M22 -10Q48 -34 54 -56Q76 -66 98 -50Q88 -36 74 -36Q66 -8 40 12Z', c); S('M60 -60Q52 -86 32 -92M56 -76L68 -100M70 -62Q82 -84 102 -90M84 -78L84 -98', '#fff0cf', 4.5); S('M-34 12L-62 42L-84 34M-24 14L-36 48L-58 56M28 14L58 36L82 24M20 16L40 50L66 48', c, 7.5); x.fillStyle = lead ? '#ff4a3c' : '#ffe9bf'; x.beginPath(); x.arc(99, -49, lead ? 8 : 4, 0, TAU); x.fill(); });
  S('M430 440Q700 420 1010 250M430 470Q620 470 760 380', '#ff8f6a', 5); deer(1010, 250, true); deer(770, 340); deer(540, 420);
  part(250, 470, 1.7, () => { F('M-86 -44Q-128 -126 -54 -140Q14 -138 0 -46Z', '#4fc79a'); F('M-104 -20Q-108 60 -46 66H72Q106 60 102 8Q72 20 42 6Q0 -6 -20 -44Q-64 -62 -104 -20Z', '#ff5a4c'); S('M-104 -20Q-64 -62 -20 -44', '#ffe39a', 8); S('M-60 66V92M46 66V92M-108 72Q-112 100 -72 100H96Q132 100 126 62', '#ffd071', 9); F('M4 0Q0 -72 40 -80Q82 -74 78 6Z', '#ff3f38'); x.fillStyle = '#ffe2c4'; x.beginPath(); x.arc(44, -98, 21, 0, TAU); x.fill(); F('M20 -92Q42 -62 66 -92Q66 -50 42 -42Q20 -54 20 -92Z', '#ffffff'); F('M18 -106Q26 -146 54 -140Q34 -160 0 -130Q-14 -118 -16 -104Q0 -116 18 -106Z', '#ff3f38'); S('M18 -108H68', '#ffffff', 11); x.fillStyle = '#fff'; x.beginPath(); x.arc(-16, -100, 9, 0, TAU); x.fill(); S('M60 -44Q86 -34 104 -20', '#ff3f38', 15); });
}, 9.4, { arc: .16, path: trailP, size: .050, z: .05, sat: 2.3 });
function trailP(t) { const e = 1 - t; return [REAR[0] - 40 - e * 620, REAR[1] + 40 + Math.sin(e * 5.2) * 90 * e + e * e * 170]; }
const giftShape = () => fromCanvas(900, 960, (x) => { const R2 = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(a, b, c, d); }; x.lineJoin = x.lineCap = 'round'; const O = (a, b, c, d, s, w) => { x.strokeStyle = s; x.lineWidth = w; x.strokeRect(a, b, c, d); };
  R2(190, 480, 520, 400, '#6e0d18'); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { x.fillStyle = '#ffd9a0'; x.beginPath(); x.arc(232 + i * 74 + (j % 2) * 34, 530 + j * 72, 8, 0, TAU); x.fill(); } R2(150, 380, 600, 104, '#8c1420'); R2(402, 380, 96, 500, '#ffc65c'); O(190, 480, 520, 400, '#ff4a44', 11); O(150, 380, 600, 104, '#ff5a50', 11); O(402, 380, 96, 500, '#fff0c4', 7);
  for (const s of [-1, 1]) { x.save(); x.translate(450, 372); x.scale(s * 1.9, 1.9); x.fillStyle = '#b87a1e'; x.strokeStyle = '#ffe09a'; x.lineWidth = 6; const p = P2('M4 0C30 -70 104 -92 116 -46C122 -4 50 10 4 4Z'); x.fill(p); x.stroke(p); x.stroke(P2('M10 -4C40 -34 70 -44 92 -36')); x.restore(); } x.fillStyle = '#fff0c4'; x.beginPath(); x.arc(450, 366, 34, 0, TAU); x.fill(); }, 6.7, { size: .056, z: .10, sat: 2.0 });

// ---------- 彩球 ----------
const Y = STORY.years, GA = 2.39996;
const big = Y.map((d, i) => { const u = i / (Y.length - 1), y = mix(1.75, 7.75, u), a = i * GA + .35, r = radius(clamp((y - 1) / 8.9)) * .97 + .16; return { y, a, r, s: mix(.74, .55, u), lit: 0, tile: i, art: 9 + i, d }; });
const extraB = { y: 8.75, a: 8 * GA + .35 + 2.2, r: radius(.875) + .22, s: 0, lit: 0, tile: 18, art: 18, d: {}, on: false };
const deco = []; for (let i = 0, g = 0; deco.length < 46 && g < 4000; g++) { const u = Math.pow(R(), 1.35), y = mix(1.0, 9.2, u), a = R() * TAU, r = radius(clamp((y - 1) / 8.9)) * .98 + .05, s = mix(.24, .13, u) * mix(.75, 1.15, R()), p = [Math.cos(a) * r, y, Math.sin(a) * r]; const far = (b, m) => Math.hypot(p[0] - Math.cos(b.a) * b.r, p[1] - b.y, p[2] - Math.sin(b.a) * b.r) > m; if (big.every(b => far(b, b.s + s + .1)) && far(extraB, .6) && deco.every(b => far(b, s + b.s + .15))) { deco.push({ y, a, r, s, c: [[.92, .07, .10], [1, .60, .20], [.95, .90, .86], [.92, .07, .10], [.10, .50, .34]][R() * 5 | 0] }); i++; } }
const posB = b => [Math.cos(b.a) * b.r, b.y, Math.sin(b.a) * b.r];
const BN = deco.length + big.length + 1, bP = new Float32Array(BN * 4), bI = new Float32Array(BN * 4), bC = new Float32Array(BN * 4), ballVao = vao([[bP, 4], [bI, 4], [bC, 4]], 1);
const NC = ART.length, cP = new Float32Array(NC * 4), cI = new Float32Array(NC * 4), cardVao = vao([[cP, 4], [cI, 4]], 1);
// 星星
const starVao = (() => { const v = [], n = [], ring = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .40 : 1; ring.push([Math.cos(a) * r, Math.sin(a) * r, 0]); } for (const z of [.30, -.30]) for (let i = 0; i < 10; i++) { const a = [0, 0, z], b = ring[i], c = ring[(i + 1) % 10]; const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...m) * Math.sign(m[2] * z); m = m.map(k => k / l); v.push(...a, ...b, ...c); n.push(...m, ...m, ...m); } return vao([[new Float32Array(v), 3], [new Float32Array(n), 3]]); })();
// 烟花三种形状
const FN = mobile ? 520 : 800, fwShapes = {};
function buildFw() { const mk = f => { const d = new Float32Array(FN * 4); for (let i = 0; i < FN; i++) d.set(f(i), i * 4); return vao([[d, 4]]).a; };
  fwShapes.ball = mk(() => { const z = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - z * z), k = R() < .75 ? 1 : .55; return [Math.cos(a) * r * k, z * k, Math.sin(a) * r * k, R()]; });
  fwShapes.star = mk(() => { const k = R() < .8 ? 1 : .6, i = R() * 10 | 0, t = R(), p = j => { const a = Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? .42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = p(i), b = p(i + 1); return [mix(a[0], b[0], t) * k, mix(a[1], b[1], t) * k, G() * .03, R()]; });
  const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.translate(100, 100); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -88); for (const [y, l] of [[-34, 22], [-58, 26]]) for (const s of [-1, 1]) { x.moveTo(0, y); x.lineTo(s * l * .8, y - l * .6); } x.stroke(); } const d = x.getImageData(0, 0, 200, 200).data, pt = []; for (let j = 0; j < 200; j++)for (let i = 0; i < 200; i++)if (d[(j * 200 + i) * 4 + 3] > 120) pt.push([i, j]);
  fwShapes.flake = mk(() => { const p = pt[R() * pt.length | 0]; return [(p[0] - 100) / 72, -(p[1] - 100) / 72, G() * .03, R()]; }); }

// ---------- 火花池 ----------
const SN = 1500, sp = Array.from({ length: SN }, () => ({ l: 0, m: 1, p: [0, 0, 0], v: [0, 0, 0], c: [1, 1, 1], s: .05, g: 0 })), sP = new Float32Array(SN * 4), sC = new Float32Array(SN * 4), sparkVao = vao([[sP, 4], [sC, 4]], 0); let si = 0;
function spark(p, v, c, l, s, g = 0) { const o = sp[si = (si + 1) % SN]; o.p = [...p]; o.v = v; o.c = c; o.l = o.m = l; o.s = s; o.g = g; }
const burst = (p, n, k, c, l = 1.2, s = .09) => { for (let i = 0; i < n; i++) { const z = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - z * z), q = k * (.3 + R()); spark(p, [Math.cos(a) * r * q, z * q, Math.sin(a) * r * q], c[i % c.length], l * (.5 + R()), s * (.5 + R()), -.9); } };
const GOLD = [1.6, .95, .42], ROSE = [1.6, .34, .30], ICE = [.7, 1.2, 1.6];
const meteors = []; let nextMet = 9;
function meteor() { const a = R(); meteors.push({ p: [mix(-6, 15, a), 13 + R() * 5, -12 - R() * 8], v: [-(9 + R() * 6), -(3.4 + R() * 2.4), 0], l: 1.5, c: R() < .5 ? ICE : GOLD }); }
const shower = n => { for (let i = 0; i < n; i++) setTimeout(meteor, i * 170 + R() * 120); };
const rings = new Float32Array(20).fill(-1); const ringT = [-1, -1, -1, -1, -1]; let ri = 0;
function ripple(x, z, k) { const i = ri++ % 5; rings[i * 4] = x; rings[i * 4 + 1] = z; rings[i * 4 + 3] = k; ringT[i] = T; }
const fws = []; function fire(type, o, s, c1, c2, delay = 0, rel = false) { fws.push({ type, o, s, c1, c2, t: T + delay + 1.1, hit: false, rel }); }

// ---------- 相机 ----------
let W = 0, H = 0, asp = 1, scale = 1, rt = {}, port = true;
const tanH = Math.tan(17 * Math.PI / 180);
const cam = { yaw: 0, pitch: 0, zoom: 1, tyaw: 0, tpitch: 0, tzoom: 1, sx: 0, tsx: 0, sy: 0, tsy: 0, dist: 22, pos: [0, 0, 0], R: [1, 0, 0], U: [0, 1, 0], F: [0, 0, 1] };
function size() { const dpr = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.75) * scale; const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr)); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; asp = w / h; port = asp < .95;
  for (const k in rt) Array.isArray(rt[k]) ? rt[k].forEach(r => r.free()) : rt[k].free(); rt = { hdr: target(w, h), sky: target(Math.ceil(w / 2), Math.ceil(h / 2)), ref: target(Math.ceil(w / 2), Math.ceil(h / 2)), b: [] };
  let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); rt.b.push(target(a, b)); } }
const baseDist = () => Math.max(12.9 / 2 / tanH, 8.7 / 2 / (tanH * asp));
const V = new Float32Array(16), VR = new Float32Array(16), PM = new Float32Array(16), IV = new Float32Array(16);
function camera() { const d = cam.dist = baseDist() * cam.zoom, ty = 5.35, pit = Math.asin(clamp((2.35 - ty) / d, -1, 1)) + cam.pitch, cp = Math.cos(pit), sn = Math.sin(pit), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const F = cam.F = [sy * cp, sn, cy * cp], Rr = cam.R = [cy, 0, -sy], Uu = cam.U = [-sy * sn, cp, -cy * sn]; const e = cam.pos = [F[0] * d, ty + F[1] * d, F[2] * d]; if (e[1] < .5) e[1] = .5;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  V.set([Rr[0], Uu[0], F[0], 0, Rr[1], Uu[1], F[1], 0, Rr[2], Uu[2], F[2], 0, -dot(Rr, e), -dot(Uu, e), -dot(F, e), 1]);
  VR.set(V); VR[4] = -V[4]; VR[5] = -V[5]; VR[6] = -V[6];
  IV.set([Rr[0], Rr[1], Rr[2], 0, Uu[0], Uu[1], Uu[2], 0, F[0], F[1], F[2], 0, 0, 0, 0, 1]);
  const n = .5, f = 120; PM.set([1 / (tanH * asp), 0, 0, 0, 0, 1 / tanH, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
const view = p => [0, 1, 2].map(i => V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i]);
function screen(p) { const v = view(p); return [(v[0] / -v[2] / (tanH * asp) + cam.sx) * .5 + .5, .5 - (v[1] / -v[2] / tanH + cam.sy) * .5, -v[2]]; }
const visW = () => 2 * baseDist() * tanH * asp;

// ---------- 状态 ----------
let T = 0, film = -1, shA, shB, mixK = 1, swirl = 0, spread = 1, tree, sFlake, sSleigh, sGift, xf = new Map(), arc = 0, beat = 0, lit = .60, tlit = .60, dim = 1, tdim = 1, flash = 0, starOn = .12, tStar = .12, wave = -9, snow = .5, ringK = 0, tRing = 0, aur = .8, spin = 0, idle = 0, opened = 0, star17 = false, auto = false, done = false, swarm = null, atlasB, atlasC, busy = false, drag = null, lastFire = 0, tourRun = 0;
const bgm = $('#bgm'); let muted = false; const LOOP = 56, HIT = 24;
const music = { on: false, play(t = 0) { this.on = true; try { bgm.currentTime = t; } catch { } bgm.muted = muted; const p = bgm.play(); if (p) p.catch(() => { }); }, clock() { return this.on && !bgm.paused && bgm.readyState > 2 ? bgm.currentTime : null; } };
bgm.addEventListener('ended', () => music.play(LOOP));
let ac; const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
function chime(k, n = 1) { if (muted) return; try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); for (let j = 0; j < n; j++) { const f = 587.33 * Math.pow(2, PENTA[Math.min(9, k + j * 2)] / 12), t = ac.currentTime + j * .09; for (const [m, g, d] of [[1, .16, 1.8], [2.76, .05, .7], [5.4, .02, .35], [2, .04, 1.2]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + .05); } } } catch { } }

const cap = $('#cap'); let capI = -1;
const stages = [[0, () => sFlake, 0, 2.6, 0, 1.4], [6.3, () => sSleigh, 0, 1.9, 0, 1], [14.1, () => sGift, 0, 1.75, 0, 1], [18.45, () => tree, 1, 5.6, TAU * 2, 1.1]]; let stg = -1;
function begin() { if (!tree) return; setS('film'); film = 0; stg = -1; capI = -1; opened = 0; done = false; body.classList.remove('done'); star17 = false; big.forEach(b => b.lit = 0); extraB.lit = 0; extraB.s = 0; extraB.on = false; tRing = 0; cam.tyaw = cam.yaw = cam.yaw % TAU; cam.tyaw = 0; if (cam.yaw > Math.PI) cam.yaw -= TAU; cam.tpitch = 0; cam.tzoom = 1; tlit = 1; tStar = 0; $('#lit').classList.remove('on'); music.play(0); chime(0, 3); ripple(0, 0, 2); bar(); }
function stepFilm(dt) { const c = music.clock(); if (c !== null && Math.abs(c - film) < 1.5) film = Math.max(film, c); else film += dt;
  for (let i = stages.length - 1; i > stg; i--) if (film >= stages[i][0]) { shA = i ? stages[i - 1][1]() : tree; shB = stages[i][1](); stg = i; swirl = stages[i][4]; spread = stages[i][5]; break; }
  if (stg >= 0) mixK = clamp((film - stages[stg][0]) / stages[stg][3]);
  xf.set(sFlake, [film * .16 - .3, 0, 0, 0]); { const u = film - 6.3, f = fit(), ex = u > 7.6 ? (u - 7.6) * (u - 7.6) * 2.4 : 0; xf.set(sSleigh, [Math.sin(u * 1.5) * .035 + ex * .02, (mix(-1.5, .75, sm(0, 7.8, u)) + ex) * f, (Math.sin(u * 1.25) * .30 + .3 + ex * .35) * f, 0]); }
  arc = film < 7.2 ? 0 : sm(7.2, 9.6, film) * 1.06;
  if (film > 7.8 && film < 14.8) { const X = xf.get(sSleigh), S = 9.4 / 1200 * fit(); for (const o of [[110, 560], [330, 640]]) for (let i = 0; i < 3; i++) spark([(o[0] - 600) * S + X[1] + G() * .1, -(o[1] - 350) * S + 5.3 + X[2] + G() * .06, G() * .15], [-1.3 + G() * .4, G() * .3 - .1, G() * .3], i % 2 ? GOLD : ICE, .6 + R() * 1.1, .10, -.5); }
  const hb = film - 16; beat = hb > -.1 && hb < 2.6 ? Math.exp(-Math.pow((hb % 1.333) * 5, 2)) + .6 * Math.exp(-Math.pow(((hb % 1.333) - .32) * 6, 2)) : 0;
  let k = STORY.film.findIndex(f => film >= f[0] && film < f[1]); if (k !== capI) { capI = k; if (k < 0) cap.classList.remove('on'); else { cap.children[0].textContent = STORY.film[k][2]; cap.children[1].textContent = STORY.film[k][3]; cap.classList.add('on'); } }
  if (film > 19 && film < 24) { const y = mix(.5, 10, (film - 19) / 4.9), r = radius(clamp((y - 1) / 8.9)) + .5; for (const s of [0, Math.PI]) { const a = film * 5 + s; for (let i = 0; i < 3; i++) spark([Math.cos(a) * r, y, Math.sin(a) * r], [G() * .4, G() * .3, G() * .4], s ? ROSE : GOLD, .7 + R(), .12, -.4); } }
  if (film >= HIT) ignite(); }
const fit = () => Math.min(1.12, visW() * .90 / 9.4);
function ignite() { shA = shB = tree; mixK = 1; swirl = 0; stg = 9; film = -1; setS('tree'); cap.classList.remove('on'); tStar = starOn = 1; flash = calm ? .1 : .55; lit = 1.5; tlit = .95; wave = 10.5; ripple(0, 0, 2); setTimeout(() => ripple(0, 0, 1.8), 700); burst(STAR, 220, 4.2, [GOLD, ROSE, [1.6, 1.4, 1.1]], 1.7, .14); shower(8); idle = -9; cam.tzoom = 1;
  const L = $('#lit'); L.children[0].textContent = STORY.lit[0]; L.children[1].textContent = STORY.lit[1]; L.classList.add('on');
  setTimeout(() => { hint(STORY.hint); }, 2600); clearTimeout(ignite.t); ignite.t = setTimeout(() => L.classList.remove('on'), 9000); }
let hintT; function hint(t, ms = 0) { const h = $('#hint'); clearTimeout(hintT); if (!t) return h.classList.remove('on'); h.textContent = t; h.classList.add('on'); if (ms) hintT = setTimeout(() => h.classList.remove('on'), ms); }

// 年份条
function bar() { const n = $('#bar'); if (!n.children.length) [STORY.star, ...Y].forEach((d, i) => { const b = document.createElement('button'); b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = d.name; if (!i) b.className = 'star'; b.onclick = () => { stopTour(); i ? open(big[i - 1]) : openStar(); }; n.append(b); });
  [...n.children].forEach((b, i) => b.classList.toggle('on', i ? big[i - 1].lit > 0 : star17)); }

// ---------- 打开一年 ----------
const card = $('#card'), paper = $('.paper'), pics = [...document.querySelectorAll('.pic img')], fxC = $('#fx'); let now = null, artI = 0, picI = 0;
const near = (a, b) => b + Math.round((a - b) / TAU) * TAU;
function openStar() { if (done || opened >= Y.length) return letter(); open({ star: true, d: STORY.star, s: 1 }); }
async function open(b) { if (busy || body.dataset.s !== 'tree') return; busy = true; hint(''); $('#lit').classList.remove('on'); body.classList.remove('done'); now = b; artI = 0; setS('card');
  if (!b.star) cam.tyaw = near(cam.yaw, Math.PI / 2 - b.a); cam.tpitch = 0; cam.tzoom = port ? .80 : .74; tdim = .62;
  await wait(b.star ? 350 : Math.min(900, 300 + Math.abs(cam.tyaw - cam.yaw) * 260));
  const p = b.star ? STAR : posB(b); const first = !b.star && !b.lit; if (b.star) star17 = true; else b.lit = 1; if (first) opened++; bar();
  burst(p, 130, 3, [GOLD, ROSE, ICE], 1.3, .11); chime(b.star ? 0 : big.indexOf(b) + 1, 3); wave = 10.5; ripple(p[0], p[2], 1);
  card.hidden = false; show(0, true); await wait(30); tdim = .34; const r = $('.pic').getBoundingClientRect(); swarm = { t: 0, dir: 1, tile: b.d.art[0][0] - 1, rect: r, b, al: 1 };
  await wait(1650); card.classList.add('on'); play(); await wait(520); swarm = null; busy = false; }
function show(i, instant) { const a = now.d.art[i]; artI = i; const nx = pics[picI ^= 1], pv = pics[picI ^ 1]; nx.src = ART[a[0] - 1]; nx.classList.add('on'); if (instant) pv.classList.remove('on'); else setTimeout(() => pv.classList.remove('on'), 60); nx.style.zIndex = 2; pv.style.zIndex = 1; fxC.style.zIndex = 3;
  $('.txt em').textContent = a[2] || now.d.name; $('.txt p').textContent = a[1]; nx.alt = now.d.name;
  const n = now.d.art.length, D = $('.dots'); D.innerHTML = ''; if (n > 1) for (let k = 0; k < n; k++) { const e = document.createElement('i'); if (k === i) e.className = 'on'; D.append(e); }
  const last = i === n - 1; $('.next').textContent = !last ? '下一张 ›' : !next() ? '点亮全部 ›' : '下一颗 ›'; $('.next').style.visibility = last && done ? 'hidden' : 'visible'; }
// 画面里的小雪和闪光
let fxOn = false; function play() { if (fxOn) return; fxOn = true; fxC.classList.add('on'); const w = fxC.width = 360, h = fxC.height = 480, x = fxC.getContext('2d'), P = Array.from({ length: 58 }, () => [Math.random() * w, Math.random() * h, .8 + Math.random() * 2.6, Math.random() * TAU]), K = Array.from({ length: 9 }, () => [Math.random() * w, Math.random() * h * .8, Math.random() * TAU, 5 + Math.random() * 7]); let t0 = performance.now();
  (function f(t) { if (!fxOn) return; const dt = Math.min(.05, Math.max(0, (t - t0) / 1000)); t0 = t; x.clearRect(0, 0, w, h); for (const p of P) { p[1] += (16 + p[2] * 17) * dt; p[0] += Math.sin(t / 900 + p[3]) * 9 * dt; if (p[1] > h + 4) { p[1] = -4; p[0] = Math.random() * w; } x.globalAlpha = .35 + p[2] * .19; x.fillStyle = '#fff'; x.beginPath(); x.arc(p[0], p[1], p[2], 0, TAU); x.fill(); } for (const k of K) { const a = Math.pow(Math.max(0, Math.sin(t / 700 + k[2])), 6); if (a < .02) { if (Math.random() < .02) { k[0] = Math.random() * w; k[1] = Math.random() * h * .8; } continue; } const q = k[3] * a; x.globalAlpha = a; x.fillStyle = '#fff3cc'; x.beginPath(); x.moveTo(k[0], k[1] - q); x.quadraticCurveTo(k[0], k[1], k[0] + q, k[1]); x.quadraticCurveTo(k[0], k[1], k[0], k[1] + q); x.quadraticCurveTo(k[0], k[1], k[0] - q, k[1]); x.quadraticCurveTo(k[0], k[1], k[0], k[1] - q); x.fill(); } requestAnimationFrame(f); })(t0); }
const stopFx = () => { fxOn = false; fxC.classList.remove('on'); };
const next = () => { if (!now) return big[0]; if (now.star) return big.find(b => !b.lit); const i = big.indexOf(now); return big.slice(i + 1).concat(big.slice(0, i)).find(b => !b.lit); };
async function close() { if (busy) return; busy = true; stopFx(); card.classList.remove('on'); const r = $('.pic').getBoundingClientRect(); swarm = { t: 1, dir: -1, tile: now.d.art[artI][0] - 1, rect: r, b: now, al: 1 }; tdim = 1; cam.tzoom = 1; await wait(1050); swarm = null; card.hidden = true; setS('tree'); busy = false; idle = 0; }
async function advance() { if (busy) return; if (artI < now.d.art.length - 1) { show(artI + 1); play(); return; } const n = next(); await close(); if (n) return open(n); if (!done) finale(); }
$('.back').onclick = async () => { stopTour(); if (busy) return; const b = now; await close(); if (opened >= Y.length && !done) finale(); else if (opened < Y.length) hint(STORY.hint, 5000); };
$('.next').onclick = () => { stopTour(); advance(); };
$('.pic').onclick = () => { if (!busy && now.d.art.length > 1) { show((artI + 1) % now.d.art.length); play(); } else if (!busy) play(); };

// ---------- 大结局 ----------
async function finale() { if (done) return; done = true; setS('finale'); music.play(HIT); flash = calm ? .1 : .6; lit = 1.7; starOn = 1.6; wave = 10.5; tRing = 1; cam.tzoom = port ? 1.06 : 1.16; cam.tpitch = .03; ripple(0, 0, 2); burst(STAR, 260, 5, [GOLD, ROSE], 2, .15); shower(12);
  cap.children[0].textContent = STORY.finale[0]; cap.children[1].textContent = STORY.finale[1]; cap.classList.add('on');
  const w = visW() * .5, C = [[2.2, .5, .7], [2.2, 1.2, .5], [.6, 1.5, 2.1], [1.7, .7, 2.1], [2, 1.8, 1.4]], c = () => C[R() * C.length | 0];
  const top = port ? 13 : 10.4, sx = port ? w * .55 : w * .66, F = (...a) => fire(...a, true); F('ball', [-sx, top - .6, -4], 2.5, c(), c(), 0); F('ball', [sx, top - .2, -4], 2.5, c(), c(), .5); F('star', port ? [0, top - .1, -3] : [-sx, top - 1.2, -3], port ? 1.8 : 2.1, C[0], [2, .8, .6], 1.6); if (!port) F('flake', [sx, top - 1.2, -3], 1.9, C[1], C[0], 2.5);
  for (let i = 0; i < 9; i++) F('ball', [(R() < .5 ? -1 : 1) * w * (.35 + .5 * R()), top - 2 + R() * 2.2, -4 - R() * 4], 1.5 + R() * 1.2, c(), c(), 3.4 + i * .95); F('flake', [port ? 0 : -sx, top - (port ? .1 : 1.2), -3], 1.8, C[1], C[0], 5.6); F('star', [-sx * .85, top - .9, -3], 1.35, C[0], C[1], 9.2); F('star', [sx * .85, top - .9, -3], 1.35, C[0], C[1], 9.6); F('flake', [port ? 0 : sx, top - (port ? .1 : 1.2), -3], 1.9, C[1], C[4], 12.4);
  await wait(7500); cap.classList.remove('on'); await wait(8500); if (body.dataset.s !== 'finale') return; cap.children[0].textContent = ''; cap.children[1].textContent = STORY.starReady; cap.classList.add('on'); tStar = 1.7; await wait(3600); cap.classList.remove('on'); await wait(500); if (body.dataset.s === 'finale') letter(); }
let letterRun = 0; async function letter() { if (busy) return; const id = ++letterRun; const L = $('#letter'), box = $('.in'); box.innerHTML = ''; const l = STORY.letter; const add = (t, c = '') => { const p = document.createElement('p'); p.textContent = t; p.className = c; box.append(p); return p; };
  const ps = [add(l.to, 'to'), ...l.body.map((t, i) => add(t, i === l.body.length - 1 ? 'big' : '')), ...(l.from ? [add(l.from, 'from')] : [])]; hint(''); setS('letter'); tdim = .42; tRing = .0; cam.tzoom = port ? .9 : .86; burst(STAR, 160, 3, [GOLD, ROSE], 1.8, .12); chime(4, 4); L.hidden = false; $('.sheet').scrollTop = 0; $('#letter .close').classList.remove('on'); await wait(60); L.classList.add('on'); await wait(900);
  for (const p of ps) { if (id !== letterRun) return; p.classList.add('v'); const s = $('.sheet'); s.scrollTo({ top: p.offsetTop + p.offsetHeight - s.clientHeight + 40, behavior: 'smooth' }); await wait(700 + p.textContent.length * 62); } $('#letter .close').classList.add('on'); }
$('.sheet').onclick = () => { document.querySelectorAll('.in p').forEach(p => p.classList.add('v')); $('#letter .close').classList.add('on'); };
$('#letter .close').onclick = async () => { letterRun++; stopTour(); $('#letter').classList.remove('on'); tdim = 1; cam.tzoom = 1; tStar = 1.1; await wait(900); $('#letter').hidden = true; setS('tree'); done = true; ending(); };
function ending() { const e = $('#end'); e.children[0].textContent = STORY.end[0]; e.children[1].textContent = STORY.end[1]; body.classList.add('done'); }
$('#again').onclick = () => { body.classList.remove('done'); hint(''); begin(); };

// 自动播放
function stopTour() { auto = false; tourRun++; $('#auto').setAttribute('aria-pressed', 'false'); }
async function tour() { auto = true; const id = ++tourRun; $('#auto').setAttribute('aria-pressed', 'true'); const ok = () => id === tourRun; const dwell = () => wait(5600);
  if (body.dataset.s === 'tree') { if (done) { done = false; opened = 0; big.forEach(b => b.lit = 0); star17 = false; extraB.on = false; extraB.lit = 0; body.classList.remove('done'); } if (!star17 && !opened) await open({ star: true, d: STORY.star, s: 1 }); else await open(big.find(b => !b.lit) || big[0]); }
  while (ok() && !done) { await dwell(); if (!ok()) return; while (busy) await wait(60); if (body.dataset.s !== 'card') return; await advance(); } if (ok()) stopTour(); }
$('#auto').onclick = () => auto ? stopTour() : (body.dataset.s === 'tree' || body.dataset.s === 'card') && !busy && tour();
$('#snd').onclick = () => { muted = !muted; bgm.muted = muted; $('#snd').classList.toggle('mute', muted); if (!muted && bgm.paused && music.on) bgm.play().catch(() => { }); };
const fs = document.documentElement.requestFullscreen; if (!fs) $('#full').hidden = true; $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { });
$('#skip').onclick = () => { film = 22.6; stg = 2; music.play(22.6); };
$('#start').onclick = begin;
document.addEventListener('visibilitychange', () => { if (!music.on) return; if (document.hidden) bgm.pause(); else bgm.play().catch(() => { }); });

// ---------- 手势 ----------
const ptr = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) / cam.tzoom ** -1; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) * cam.tzoom; } });
cv.addEventListener('pointermove', e => { trail(e.clientX, e.clientY, ptr.has(e.pointerId) ? 3 : 1); const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (body.dataset.s !== 'tree') return; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; cam.tzoom = clamp(pinch / Math.hypot(a[0] - b[0], a[1] - b[1]), .55, 1.35); moved = 99; return; } moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { cam.tyaw -= dx * .0085; cam.yaw -= dx * .004; cam.tpitch = clamp(cam.tpitch + dy * .0025, -.055, .5); idle = -2.5; spin = clamp(-dx * .02, -.6, .6); } });
const up = e => { const had = ptr.delete(e.pointerId); if (had && moved < 8 && e.type === 'pointerup') tap(e.clientX, e.clientY); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { if (body.dataset.s === 'tree') cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * .0011), .55, 1.35); }, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && body.dataset.s === 'card') $('.back').click(); if (e.key === 'ArrowRight' && body.dataset.s === 'card') $('.next').click(); });
function ray(x, y) { const nx = (x / innerWidth * 2 - 1 - cam.sx) * tanH * asp, ny = (1 - y / innerHeight * 2 - cam.sy) * tanH; const d = [0, 1, 2].map(i => cam.R[i] * nx + cam.U[i] * ny - cam.F[i]); const l = Math.hypot(...d); return d.map(v => v / l); }
let lastTr = 0; function trail(x, y, n) { if (body.dataset.s === 'card' || body.dataset.s === 'letter' || T - lastTr < .016) return; lastTr = T; const d = ray(x, y), k = cam.dist * .72; const p = cam.pos.map((v, i) => v + d[i] * k); for (let i = 0; i < n; i++) spark(p.map(v => v + G() * .05), [G() * .3, G() * .3 - .1, G() * .3], [GOLD, ROSE, ICE][R() * 3 | 0].map(v => v * .7), .4 + R() * .7, .055, -.5); }
function pick(x, y) { let best = null, bd = 1e9; const h = innerHeight; const list = big.concat(extraB.on ? [extraB] : []); for (const b of list) { const s = screen(posB(b)); if (s[2] > cam.dist + .5) continue; const r = Math.max(24, b.s / (s[2] * tanH) * h * .5 * 1.12), d = Math.hypot(s[0] * innerWidth - x, s[1] * h - y); if (d < r && d / r < bd) { bd = d / r; best = b; } } const s = screen(STAR); if (Math.hypot(s[0] * innerWidth - x, s[1] * h - y) < Math.max(30, .95 / (s[2] * tanH) * h * .5)) best = 'star'; return best; }
function tap(x, y) { if (body.dataset.s !== 'tree' || busy) return; const b = pick(x, y); if (b === 'star') return openStar(); if (b) return open(b); const d = ray(x, y); if (d[1] < -.005) { const t = -cam.pos[1] / d[1]; const p = cam.pos.map((v, i) => v + d[i] * t); if (Math.hypot(p[0], p[2]) < 40) { ripple(p[0], p[2], 1); burst([p[0], .1, p[2]], 26, 1.5, [ICE, GOLD], .9, .07); chime(R() * 6 | 0); } } else { const t = cam.dist * 1.1, p = cam.pos.map((v, i) => v + d[i] * t); if (T - lastFire > .3) { lastFire = T; const C = [[2.2, .5, .7], [2.2, 1.2, .5], [.6, 1.5, 2.1]]; const q = R() < .34 ? 'star' : 'ball'; fire(q, p, q === 'star' ? 1.1 : 1.5, C[R() * 3 | 0], C[R() * 3 | 0], -.5); } } }

// ---------- 画 ----------
function drawScene(v, main) { const c = { uV: v, uP: PM, uShift: [cam.sx, cam.sy] }, h = main ? H : H / 2, px = h * .5 / tanH; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const bb = { ...c, uR: cam.R, uU: cam.U, uF: cam.F, uT: T, uLit: clamp(lit * 1.05), uAt: atlasB }; const balls = (f, n) => { if (!n) return; use(P.ball); U(bb); gl.bindVertexArray(ballVao.a); if (f) for (let i = 0; i < 3; i++) { gl.bindBuffer(gl.ARRAY_BUFFER, ballVao.bs[i]); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, f * 16); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); if (f) for (let i = 0; i < 3; i++) { gl.bindBuffer(gl.ARRAY_BUFFER, ballVao.bs[i]); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); } };
  const cards = (f, n) => { if (!n || ringK < .01) return; use(P.card); U({ ...c, uR: cam.R, uU: cam.U, uAt: atlasC }); gl.bindVertexArray(cardVao.a); for (let i = 0; i < 2; i++) { gl.bindBuffer(gl.ARRAY_BUFFER, cardVao.bs[i]); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, f * 16); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
  // 烟花在树后
  gl.blendFunc(gl.ONE, gl.ONE); if (fws.length) { use(P.fw); U({ ...c, uPx: px, uR: cam.R, uU: cam.U, uF: cam.F }); for (const f of fws) { const a = T - f.t; if (a < -1.15 || a > 3.8) continue; U({ uO: f.o, uA: a, uS: f.s, uC1: f.c1, uC2: f.c2, uFlat: f.type === 'ball' ? 0 : 1 }); gl.bindVertexArray(fwShapes[f.type]); gl.drawArraysInstanced(gl.POINTS, 0, FN, main ? 5 : 2); } }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cards(0, cBack); balls(0, bBack);
  use(P.part); U({ ...c, uPA: shA.p, uCA: shA.c, uPB: shB.p, uCB: shB.c, uTW: TW, uMix: mixK, uT: T, uPx: px, uSwirl: swirl, uFit: fit(), uLit: lit, uArc: arc, uBeat: beat, uDist: cam.dist, uSpread: spread, uWave: wave, uXA: xf.get(shA) || [0, 0, 0, 0], uXB: xf.get(shB) || [0, 0, 0, 0], uGain: .30 * Math.min(1, fit() * fit()) * 69632 / N }); gl.bindVertexArray(empty); gl.drawArrays(gl.POINTS, 0, main ? N : N >> 1);
  balls(bBack, bN - bBack);
  if (starOn > .02 && treeK > .5) { const gk = { ...c, uR: cam.R, uU: cam.U, uT: T }; gl.blendFunc(gl.ONE, gl.ONE); use(P.glow); const pu = 1 + .06 * Math.sin(T * 2.1); U({ ...gk, uC: STAR, uS: 3.1 * pu, uCol: [.50 * starOn, .27 * starOn, .12 * starOn], uRay: starOn }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ZERO); use(P.star); const a = Math.sin(T * .5) * .55 + cam.yaw; U({ ...c, uC: STAR, uA: [Math.cos(a), Math.sin(a)], uS: .74 * clamp((treeK - .5) * 2), uF: cam.F, uOn: clamp(starOn, 0, 1.3) }); gl.bindVertexArray(starVao.a); gl.enable(gl.CULL_FACE); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, dotFront(a) ? 30 : 0, 30); gl.drawArrays(gl.TRIANGLES, dotFront(a) ? 0 : 30, 30); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cards(cBack, NC - cBack); gl.blendFunc(gl.ONE, gl.ONE);
  if (main) { use(P.spark); U({ ...c, uPx: px }); gl.bindVertexArray(sparkVao.a); gl.drawArrays(gl.POINTS, 0, SN); use(P.snow); U({ ...c, uPx: px, uT: T, uCam: cam.pos, uSnow: snow }); gl.bindVertexArray(empty); gl.drawArrays(gl.POINTS, 0, mobile ? 800 : 1300); }
  gl.disable(gl.BLEND); }
const dotFront = a => Math.cos(a - cam.yaw) > 0;
let bN = 0, bBack = 0, cBack = 0, treeK = 1;
function prepare() { treeK = shB === tree ? (shA === tree ? 1 : clamp(mixK * 1.35 - .1)) : (shA === tree ? 1 - clamp(mixK * 5) : 0); const L = []; const push = (b, tile, litv, glow, col) => { const y0 = b.y / 10, gr = shA === tree && shB === tree ? 1 : shB === tree ? sm(y0 * .60 + .22, y0 * .60 + .40, mixK) : treeK; const s = b.s * gr; if (s < .01) return; const p = posB(b); if (!b.d) p[1] += Math.sin(T * .8 + b.a * 9) * .015; const v = view(p); L.push([v[2], p, s, tile, litv, glow, col, clamp((v[2] + cam.dist) / 3 + .55, .16, 1)]); };
  for (const b of deco) push(b, -1, 0, .10 * lit, b.c); const nx = big.find(b => !b.lit); for (const b of big) { const pu = .5 + .5 * Math.sin(T * 2.3); push(b, b.lit ? b.art : b.tile, b.lit, b.lit ? .55 : (b === nx && body.dataset.s === 'tree' ? .45 + .75 * pu : .22) * lit, b.lit ? [1.5, .72, .42] : [1.3, .5, .5]); }
  if (extraB.on) { extraB.s = mix(extraB.s, .46, .04); push(extraB, extraB.lit ? extraB.art : extraB.tile, 1, .8 + .5 * Math.sin(T * 2.6), [1.0, .9, 1.5]); }
  L.sort((a, b) => a[0] - b[0]); bN = L.length; bBack = 0; L.forEach((o, i) => { if (o[0] < -cam.dist) bBack = i + 1; bP.set([...o[1], o[2]], i * 4); bI.set([o[3], o[4], o[5], 0], i * 4); bC.set([...o[6], o[7]], i * 4); }); put(ballVao.bs[0], bP); put(ballVao.bs[1], bI); put(ballVao.bs[2], bC);
  if (ringK > .01) { const Rr = Math.min(6.4, visW() * .5 - .75), K = []; for (let i = 0; i < NC; i++) { const k = sm(i / NC * .55, i / NC * .55 + .45, ringK), a = i / NC * TAU * 2 + T * .30, y = mix(1.3, 9.6, i / (NC - 1)) + Math.sin(T * .9 + i) * .16; const r = Rr * k * (port ? 1 : mix(1.05, .62, i / (NC - 1))), p = [Math.cos(a) * r, mix(5, y, k), Math.sin(a) * r]; const z = view(p)[2]; K.push([z, p, (port ? .92 : 1.08) * k, i, Math.sin(T * .7 + i * 2) * .10, clamp((z + cam.dist) / 9 + .78, .35, 1) * k, 1]); } K.sort((a, b) => a[0] - b[0]); cBack = 0; K.forEach((o, i) => { if (o[0] < -cam.dist) cBack = i + 1; cP.set([...o[1], o[2]], i * 4); cI.set([o[3], o[4], o[5], o[6]], i * 4); }); put(cardVao.bs[0], cP); put(cardVao.bs[1], cI); }
  for (let i = 0; i < SN; i++) { const o = sp[i], k = o.l > 0 ? o.l / o.m : 0; sP[i * 4] = o.p[0]; sP[i * 4 + 1] = o.p[1]; sP[i * 4 + 2] = o.p[2]; sP[i * 4 + 3] = o.s * (.4 + .6 * k); sC[i * 4] = o.c[0]; sC[i * 4 + 1] = o.c[1]; sC[i * 4 + 2] = o.c[2]; sC[i * 4 + 3] = k * k; } put(sparkVao.bs[0], sP); put(sparkVao.bs[1], sC); }

function update(dt) { T += dt; if (film >= 0) stepFilm(dt); const e = r => 1 - Math.exp(-dt * r), s = body.dataset.s;
  if (s === 'tree' && !ptr.size) { idle += dt; if (idle > 0) cam.tyaw += dt * .10 * sm(0, 2, idle); } if (s === 'finale') cam.tyaw += dt * .16; if (s === 'cover') cam.tyaw += dt * .05; if (s === 'letter') cam.tyaw += dt * .05; cam.tyaw += spin * dt; spin *= Math.exp(-dt * 3);
  cam.tsx = !port && innerWidth >= 760 && ((s === 'cover' || s === 'load') || (s === 'tree' && ($('#lit').classList.contains('on') || body.classList.contains('done')))) ? .36 : 0; cam.tsy = port ? (s === 'cover' || s === 'load' || s === 'tree' ? -.10 : 0) : 0;
  cam.yaw += (cam.tyaw - cam.yaw) * e(3.6); cam.pitch += (cam.tpitch - cam.pitch) * e(3); cam.zoom += (cam.tzoom - cam.zoom) * e(2.2); cam.sx += (cam.tsx - cam.sx) * e(1.8); cam.sy += (cam.tsy - cam.sy) * e(1.8);
  lit += (tlit - lit) * e(1.4); dim += (tdim - dim) * e(3); starOn += (tStar - starOn) * e(1.2); flash *= Math.exp(-dt * 2.4); wave = wave > -3 ? wave - dt * 6.5 : -9; ringK += (tRing - ringK) * e(tRing ? .55 : 1.6); snow += ((film >= 0 && film < 6 ? .9 : .6) - snow) * e(1); aur += ((s === 'finale' ? 1.25 : film >= 0 ? .75 : 1) - aur) * e(.8);
  for (const o of sp) if (o.l > 0) { o.l -= dt; o.v[1] += o.g * dt; const k = Math.exp(-dt * 1.3); for (let i = 0; i < 3; i++) { o.v[i] *= k; o.p[i] += o.v[i] * dt; } }
  for (let i = meteors.length; i--;) { const m = meteors[i]; m.l -= dt; for (let k = 0; k < 9; k++) { const q = k / 9 * dt; spark([m.p[0] + m.v[0] * q, m.p[1] + m.v[1] * q, m.p[2]], [G() * .06, G() * .06, 0], m.c.map(v => v * Math.min(1, m.l * 2)), .35 + R() * .5, k ? .10 : .24, 0); } for (let j = 0; j < 3; j++) m.p[j] += m.v[j] * dt; if (m.l < 0) meteors.splice(i, 1); }
  if (T > nextMet) { if (s === 'tree' || s === 'cover' || s === 'letter') meteor(); nextMet = T + 5 + R() * 7; }
  for (let i = 0; i < 5; i++) rings[i * 4 + 2] = ringT[i] < 0 ? -1 : T - ringT[i];
  for (let i = fws.length; i--;) { const f = fws[i], a = T - f.t; if (f.rel && a > -1.15) { f.rel = false; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), [x, y, z] = f.o; f.o = [c * x + s * z, y, -s * x + c * z]; } if (a > 0 && !f.hit) { f.hit = true; lit += .12; if (R() < .5) ripple(f.o[0], f.o[2] + 3, 1); } if (a > 3.8) fws.splice(i, 1); }
  if (swarm) swarm.t = clamp(swarm.t + dt * swarm.dir / (swarm.dir > 0 ? 1.65 : 1.0)); }
function render() { camera(); prepare(); const tan = [tanH * asp, tanH], sh = [cam.sx, cam.sy];
  to(rt.sky); use(P.sky); U({ uIV: IV, uTan: tan, uShift: sh, uT: T, uAur: aur }); tri();
  to(rt.ref); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); drawScene(VR, false);
  to(rt.hdr); use(P.bg); U({ uSky: rt.sky.t, uRef: rt.ref.t, uIV: IV, uTan: tan, uShift: sh, uRes: [W, H], uCam: cam.pos, uT: T, uLit: treeK * lit, uRing: rings }); tri(); drawScene(V, true);
  let src = rt.hdr; use(P.down); rt.b.forEach((b, i) => { to(b); U({ uA: src.t, uPxl: [1 / src.w, 1 / src.h], uTh: i ? 0 : .62 }); tri(); src = b; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(P.up); for (let i = rt.b.length - 1; i > 0; i--) { to(rt.b[i - 1]); U({ uA: rt.b[i].t, uPxl: [.5 / rt.b[i].w, .5 / rt.b[i].h], uK: .72 }); tri(); } gl.disable(gl.BLEND);
  to(null); use(P.post); U({ uA: rt.hdr.t, uB: rt.b[0].t, uDim: dim, uFlash: flash, uT: T, uCA: calm ? 0 : .005 + flash * .03, uAsp: asp }); tri();
  if (swarm) { const r = swarm.rect, z = 6, X = x => (x / innerWidth * 2 - 1) * tanH * asp * z, Yy = y => (1 - y / innerHeight * 2) * tanH * z, o = view(swarm.b.star ? STAR : posB(swarm.b)); o[0] += cam.sx * tanH * asp * -o[2]; o[1] += cam.sy * tanH * -o[2]; const k = 6 / -o[2]; const q = o.map(v => v * k); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(P.swarm); const g = mobile ? [126, 168] : [168, 224]; U({ uAt: atlasC, uG: g, uK: swarm.t, uTile: swarm.tile, uPx: H * .5 / tanH, uAl: 1, uT: T, uP: PM, uRect: [X(r.left), Yy(r.top), X(r.right), Yy(r.bottom)], uO: q }); gl.bindVertexArray(empty); gl.drawArrays(gl.POINTS, 0, g[0] * g[1]); gl.disable(gl.BLEND); }
}
let last = 0, acc = 0, cnt = 0, hold = false, still = 0; function loop(t) { requestAnimationFrame(loop); if (hold || gl.isContextLost() || !tree) return; const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); update(film >= 0 ? clamp(raw, .001, .25) : dt); size(); render(); if (raw < .2) { acc += raw; if (++cnt === 50) { const f = acc / cnt; if (f > .027 && scale > .5 && ++still > 1) { scale *= .84; still = 0; } else if (f < .024) still = 0; acc = cnt = 0; } } }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 600); });

// ---------- 载入 ----------
const load = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
async function init() { $('#cover h1').textContent = STORY.title; $('.script').textContent = STORY.script; const sb = $('#start span'); sb.textContent = '正在准备…'; setS('cover'); $('#veil').style.opacity = 1;
  await Promise.all(['400 40px Hand', '400 20px Kai', '400 40px Script'].map(f => document.fonts.load(f, '圣诞Merry'))).catch(() => { }); let n = 0; const imgs = await Promise.all(ART.map(s => load(s).then(i => { sb.textContent = '正在准备 ' + Math.round(++n / ART.length * 100) + '%'; return i; })));
  const A = document.createElement('canvas'); A.width = 5 * 384; A.height = 3 * 512; let x = A.getContext('2d'); imgs.forEach((im, i) => x.drawImage(im, i % 5 * 384, (i / 5 | 0) * 512, 384, 512)); atlasC = canvasTex(A);
  const B = document.createElement('canvas'); B.width = 5 * 256; B.height = 4 * 256; x = B.getContext('2d'); const at = (k, f) => { x.save(); x.translate(k % 5 * 256, (k / 5 | 0) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); f(); x.restore(); };
  const crop = (d, k) => at(k, () => { const im = imgs[d.art[0][0] - 1], w = im.width * d.crop[2], sx = clamp(im.width * d.crop[0] - w / 2, 0, im.width - w), sy = clamp(im.height * d.crop[1] - w / 2, 0, im.height - w); x.drawImage(im, sx, sy, w, w, 0, 0, 256, 256); });
  const label = (k, a, b, c1, c2, s) => at(k, () => { const g = x.createRadialGradient(96, 84, 10, 128, 128, 150); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff6e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 ' + s + 'px Hand,cursive'; x.fillText(a, 128, b ? 118 : 134); if (b) { x.font = '400 34px Hand,cursive'; x.fillStyle = '#ffd9b0'; x.fillText(b, 128, 178); } });
  Y.forEach((d, i) => { const c = [['#ea4350', '#6d0c1c'], ['#eba643', '#7a3a10'], ['#2f9a74', '#08382c']][i % 3]; label(i, d.name, '', c[0], c[1], 92); crop(d, 9 + i); }); atlasB = canvasTex(B);
  buildFw(); tree = treeShape(); shA = shB = tree; await wait(10); sFlake = flakeShape(); await wait(10); sSleigh = sleighShape(); await wait(10); sGift = giftShape(); try { bgm.src = URL.createObjectURL(await (await fetch(MUSIC)).blob()); } catch { bgm.src = MUSIC; } size(); update(.016); render(); requestAnimationFrame(t => { last = t; loop(t); }); $('#veil').style.opacity = ''; sb.textContent = STORY.start; $('#start').disabled = false; window.__ready = true; }
if (Q.has('shot')) window.__app = { begin, open, finale, big, letter, ignite, set(o) { for (const k in o) ({ film: v => { film = v; }, hold: v => { hold = v; }, yaw: v => { cam.yaw = cam.tyaw = v; }, opened: v => { opened = v; big.forEach((b, i) => b.lit = i < v ? 1 : 0); bar(); } })[k](o[k]); }, fps: () => ({ scale, W, H, N, f16: !!f16 }), step(dt, n) { for (let i = 0; i < n; i++) update(dt); size(); render(); }, state: () => ({ s: body.dataset.s, film, T, opened, busy, stg, mixK, clock: music.clock(), t: bgm.currentTime, star: screen(STAR), balls: big.map(b => screen(posB(b))) }) };
init().catch(e => { console.error(e); $('#start span').textContent = '加载失败，请刷新重试'; });
})();
