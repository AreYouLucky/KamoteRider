// Turns the downloaded models in assets-src/ into src/pack.js: small, split into wheels and body, ready for the game.
// Open /tools/bake.html on the dev server, or run tools/bake.mjs. Nothing of this is part of the game itself.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js';
import { RAW } from './bikes.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const canvas = (w, h = w) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
const chunks = [], manifest = { bikes: {}, people: {} }; let size = 0;
const put = (u8) => { const at = [size, u8.byteLength]; chunks.push(new Uint8Array(u8.buffer ? u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) : u8)); size += u8.byteLength; return at; };
// Numbers as differences to the one before, high and low bytes apart: packs far smaller
const squeeze = (u16, stride) => { const n = u16.length, out = new Uint8Array(n * 2), last = new Uint16Array(stride); for (let i = 0; i < n; i++) { let d = (u16[i] - last[i % stride]) & 0xffff; last[i % stride] = u16[i]; d = ((d << 1) ^ (d & 0x8000 ? 0xffff : 0)) & 0xffff; const j = Math.floor(i / stride) + (i % stride) * (n / stride); out[j] = d >> 8; out[n + j] = d & 255; } return out; };
const webp = (c, q) => new Promise((r) => c.toBlob(async (b) => r(put(new Uint8Array(await b.arrayBuffer()))), 'image/webp', q));

// g: { p, n, uv, idx, + si, sw, c, f, m }. Only the corners in use, in the order of use
function store(g, tris) {
  const map = new Map(), order = [], idx = new Uint16Array(tris.length);
  tris.forEach((v, i) => { let k = map.get(v); if (k === undefined) { k = order.length; map.set(v, k); order.push(v); } idx[i] = k; });
  if (order.length > 65535) throw new Error('too many corners');
  const N = order.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], out = { n: N };
  for (const v of order) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.p[v * 3 + k]); hi[k] = Math.max(hi[k], g.p[v * 3 + k]); }
  const P = new Uint16Array(N * 3); order.forEach((v, i) => { for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.round((g.p[v * 3 + k] - lo[k]) / (hi[k] - lo[k] || 1) * 65535) & 0xfffc; });
  out.lo = lo.map((x) => +x.toFixed(5)); out.span = hi.map((x, k) => +(x - lo[k]).toFixed(5));
  out.p = put(squeeze(P, 3)); out.i = put(squeeze(idx, 1)); out.t = tris.length;
  const bytes = (a, s, f) => { const o = new Uint8Array(N * s); for (let k = 0; k < s; k++) order.forEach((v, i) => { o[k * N + i] = f(a[v * s + k]); }); return put(o); };
  out.nr = bytes(g.n, 3, (x) => Math.round(clamp(x, -1, 1) * 127) & 255);
  if (g.uv) { const U = new Uint16Array(N * 2); order.forEach((v, i) => { for (let k = 0; k < 2; k++) U[i * 2 + k] = Math.round(clamp(g.uv[v * 2 + k], 0, 1) * 65535) & 0xfff8; }); out.uv = put(squeeze(U, 2)); }
  if (g.si) { out.si = bytes(g.si, 4, (x) => x); out.sw = bytes(g.sw, 4, (x) => Math.round(x * 255)); }
  if (g.c) out.c = bytes(g.c, 3, (x) => Math.round(clamp(x, 0, 1) * 255));
  if (g.f) out.f = bytes(g.f, 2, (x) => Math.round(clamp(x, 0, 1) * 255));
  if (g.m) out.m = bytes(g.m, 2, (x) => Math.round(clamp(x, 0, 1) * 255));
  return out;
}
// A simple version: corners in the same small box become one
function cluster(g, tris, cell, extra) {
  const key = new Map(), of = new Map(), sum = [];
  for (const v of tris) if (!of.has(v)) {
    const q = [0, 1, 2].map((k) => Math.round(g.p[v * 3 + k] / cell)), nk = [0, 1, 2].map((k) => Math.round(g.n[v * 3 + k] * 0.9)).join(), id = q.join() + '|' + nk + (extra ? extra(v) : '');
    let c = key.get(id); if (c === undefined) { c = sum.length; key.set(id, c); sum.push({ v, n: 0, p: [0, 0, 0], N: [0, 0, 0], c: [0, 0, 0], f: [0, 0], m: [0, 0] }); }
    const s = sum[c]; s.n++; for (let k = 0; k < 3; k++) { s.p[k] += g.p[v * 3 + k]; s.N[k] += g.n[v * 3 + k]; s.c[k] += g.c[v * 3 + k]; } for (let k = 0; k < 2; k++) { s.f[k] += g.f[v * 2 + k]; s.m[k] += g.m[v * 2 + k]; }
    of.set(v, c);
  }
  // Corners in one box but on different sides sit at the same place, so that nothing gapes
  const box = new Map(); for (const s of sum) { const id = [0, 1, 2].map((k) => Math.round(s.p[k] / s.n / cell)).join(), b = box.get(id) || { n: 0, p: [0, 0, 0] }; b.n += s.n; for (let k = 0; k < 3; k++) b.p[k] += s.p[k]; box.set(id, b); s.b = b; }
  const n = sum.length, o = { p: new Float32Array(n * 3), n: new Float32Array(n * 3), c: new Float32Array(n * 3), f: new Float32Array(n * 2), m: new Float32Array(n * 2) };
  if (g.si) { o.si = new Uint8Array(n * 4); o.sw = new Float32Array(n * 4); }
  sum.forEach((s, i) => { const l = Math.hypot(...s.N) || 1; for (let k = 0; k < 3; k++) { o.p[i * 3 + k] = s.b.p[k] / s.b.n; o.n[i * 3 + k] = s.N[k] / l; o.c[i * 3 + k] = s.c[k] / s.n; } for (let k = 0; k < 2; k++) { o.f[i * 2 + k] = s.f[k] / s.n; o.m[i * 2 + k] = s.m[k] / s.n; } if (g.si) for (let k = 0; k < 4; k++) { o.si[i * 4 + k] = g.si[s.v * 4 + k]; o.sw[i * 4 + k] = g.sw[s.v * 4 + k]; } });
  const T = [], seen = new Set();
  for (let i = 0; i < tris.length; i += 3) { const a = of.get(tris[i]), b = of.get(tris[i + 1]), c = of.get(tris[i + 2]), pa = sum[a].b, pb = sum[b].b, pc = sum[c].b; if (pa === pb || pb === pc || pa === pc) continue; const id = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(id)) continue; seen.add(id); T.push(a, b, c); }
  return [o, T];
}
// For every pixel of the texture: which place of the model it belongs to
function places(g, tris, W) {
  const P = new Float32Array(W * W * 3).fill(NaN);
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]], u = [a, b, c].map((v) => [g.uv[v * 2] * W, g.uv[v * 2 + 1] * W]);
    const x0 = Math.max(0, Math.floor(Math.min(u[0][0], u[1][0], u[2][0]) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(u[0][0], u[1][0], u[2][0]) + 1)), y0 = Math.max(0, Math.floor(Math.min(u[0][1], u[1][1], u[2][1]) - 1)), y1 = Math.min(W - 1, Math.ceil(Math.max(u[0][1], u[1][1], u[2][1]) + 1));
    const D = (u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1]); if (!D) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = ((x + 0.5 - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (y + 0.5 - u[0][1])) / D, t = ((u[1][0] - u[0][0]) * (y + 0.5 - u[0][1]) - (x + 0.5 - u[0][0]) * (u[1][1] - u[0][1])) / D, e = -1.2 / Math.sqrt(Math.abs(D)) - 0.02;
      if (s < e || t < e || s + t > 1 - e) continue;
      for (let k = 0; k < 3; k++) P[(y * W + x) * 3 + k] = g.p[a * 3 + k] * (1 - s - t) + g.p[b * 3 + k] * s + g.p[c * 3 + k] * t;
    }
  }
  return P;
}
const hsl = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M / 255]; };
const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);

// How much of a pixel is body paint: by its colour, or by where it is
const PAINT = {
  red: (h, s, v, x, y, z) => Math.max(step(0.8, 0.84, y) * step(1.065, 1.05, y) * step(-0.36, -0.33, z) * step(0.18, 0.15, z) * step(0.35, 0.5, v) * step(0.19, 0.2, 0.39 - Math.abs(x)), step(0.42, 0.62, s) * step(28, 16, Math.min(h, 360 - h)) * step(0.45, 0.5, y) * step(0.8, 0.76, z) * step(-0.52, -0.46, z)),
  mint: (h, s, v, x, y, z) => step(110, 135, h) * step(200, 180, h) * step(0.03, 0.09, s) * step(0.3, 0.42, v) * step(0.2, 0.25, y),
  orange: (h, s) => step(0.4, 0.6, s) * step(3, 10, h) * step(42, 34, h),
  green: (h, s, v, x, y, z) => step(75, 100, h) * step(200, 180, h) * step(y > 0.72 ? 0.02 : 0.1, y > 0.72 ? 0.07 : 0.22, s) * step(0.4, 0.46, y) * (z < -0.38 && y > 0.7 ? 0 : 1) * (Math.hypot(z - 0.634, y - 0.323) < 0.34 || Math.hypot(z + 0.64, y - 0.325) < 0.327 || (y < 0.72 && z < 0.1 && z > -0.36) ? 0 : 1),
  white: (h, s, v, x, y, z) => step(0.5, 0.66, v) * step(0.22, 0.12, s) * step(0.2, 0.24, y) * (Math.abs(x) > 0.215 && y < 0.8 ? 0 : 1) * (Math.hypot(z - 0.58, y - 0.398) > 0.41 ? 1 : 0) * (Math.hypot(z + 0.637, y - 0.378) > 0.385 ? 1 : 0),
  tank: (h, s, v, x, y, z) => Math.max(step(0.64, 0.67, y) * step(0.9, 0.88, y) * (Math.abs(x) > 0.2 ? 0 : 1) * step(-0.38, -0.35, z) * step(0.2, 0.17, z) * step(0.45, 0.35, s) * step(0.62, 0.5, v), step(-0.42, -0.45, z) * step(0.27, 0.31, Math.hypot(z + 0.666, y - 0.29)) * step(0.5, 0.4, v) * step(0.075, 0.07, Math.abs(x))),
  grey: (h, s, v, x, y, z) => step(0.6, 0.66, y) * step(1.16, 1.1, y) * step(-0.95, -0.9, z) * step(0.24, 0.1, z + (v < 0.35 ? 0.2 : 0)) * step(0.09, 0.16, v) * (y > 1.02 && z > -0.62 && Math.abs(x) > 0.2 ? 0 : 1) * (y > 1.0 && z < -0.38 ? 0 : 1),
  dark: (h, s, v, x, y, z) => Math.max(step(0.74, 0.8, y) * step(-0.36, -0.32, z) * step(0.18, 0.12, z) * (y > 1.02 && Math.abs(x) > 0.16 ? 0 : 1), step(0.85, 0.9, y) * step(0.44, 0.48, z) * step(0.35, 0.25, s), step(-0.44, -0.47, z) * step(0.31, 0.33, Math.hypot(z + 0.653, y - 0.32)) * step(0.72, 0.68, y)),
  blue: (h, s) => step(0.3, 0.5, s) * step(190, 200, h) * step(245, 232, h),
};

async function bike(id) {
  const o = RAW[id], G = (await new GLTFLoader().loadAsync(`/assets-src/bikes/${o.file}.glb`)).scene; G.updateMatrixWorld(true);
  let mesh; G.traverse((q) => { if (q.isMesh) mesh = q; });
  const geo = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI).multiply(mesh.matrixWorld)); geo.computeBoundingBox();
  const y0 = geo.boundingBox.min.y + (o.down || 0), A = geo.attributes; if (!A.normal) geo.computeVertexNormals();
  const g = { p: Float32Array.from(A.position.array), n: Float32Array.from(geo.attributes.normal.array), uv: Float32Array.from(A.uv.array) }, N = A.position.count;
  for (let i = 0; i < N; i++) g.p[i * 3 + 1] -= y0;
  const tris = geo.index ? Array.from(geo.index.array) : Array.from({ length: N }, (_, i) => i), W = 1024, m = mesh.material;
  const [C, c] = canvas(W), [R, r] = canvas(W); c.drawImage(m.map.image, 0, 0, W, W); r.drawImage((m.roughnessMap || m.metalnessMap).image, 0, 0, W, W);
  const img = c.getImageData(0, 0, W, W), mr = r.getImageData(0, 0, W, W), at = places(g, tris, W); let sum = 0, cnt = 0; const lums = [];
  for (let i = 0; i < W * W; i++) {
    const [h, s, v] = hsl(img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]), k = o.mask && at[i * 3] === at[i * 3] ? PAINT[o.mask](h, s, v, at[i * 3], at[i * 3 + 1], at[i * 3 + 2]) : 0;
    mr.data[i * 4] = k * 255; mr.data[i * 4 + 3] = 255;
    if (k > 0.8) lums.push(Math.max(lin(img.data[i * 4]), lin(img.data[i * 4 + 1]), lin(img.data[i * 4 + 2])));
  }
  void sum; void cnt; lums.sort((a, b) => a - b); r.putImageData(mr, 0, 0);
  // Colours at the corners, for the simple version
  g.c = new Float32Array(N * 3); g.f = new Float32Array(N * 2); g.m = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const j = (clamp(Math.floor(g.uv[i * 2 + 1] * W), 0, W - 1) * W + clamp(Math.floor(g.uv[i * 2] * W), 0, W - 1)) * 4; for (let k = 0; k < 3; k++) g.c[i * 3 + k] = lin(img.data[j + k]) ** 0.5; g.f[i * 2] = mr.data[j + 1] / 255; g.f[i * 2 + 1] = mr.data[j + 2] / 255; g.m[i * 2] = mr.data[j] / 255; }
  const part = { body: [], front: [], rear: [] };
  for (let i = 0; i < tris.length; i += 3) {
    const t = [tris[i], tris[i + 1], tris[i + 2]], q = [0, 1, 2].map((k) => (g.p[t[0] * 3 + k] + g.p[t[1] * 3 + k] + g.p[t[2] * 3 + k]) / 3);
    if (o.cut?.(...q)) continue;
    const on = ([z, y, rad, w]) => t.every((v) => Math.abs(g.p[v * 3]) < w && Math.hypot(g.p[v * 3 + 2] - z, g.p[v * 3 + 1] - y) < rad);
    part[on(o.f) ? 'front' : on(o.r) ? 'rear' : 'body'].push(...t);
  }
  // Wheels around their own axle
  for (let i = 0; i < N * 3; i++) g.p[i] *= o.size;
  const far = cluster(g, [...part.body, ...part.front, ...part.rear], 0.062, (v) => (g.m[v * 2] > 0.5 ? 'p' : ''));
  const [M] = (() => { const [a, b] = canvas(512); b.drawImage(R, 0, 0, 512, 512); return [a]; })();
  const out = manifest.bikes[id] = { gain: +(1 / (lums[Math.floor(lums.length * 0.75)] || 1)).toFixed(3), wheels: [o.f, o.r].map((w) => w.map((x) => +(x * o.size).toFixed(4))) };
  for (const k in part) out[k] = store(g, part[k]);
  out.far = store(far[0], far[1]);
  out.map = await webp(C, 0.8); out.fin = await webp(M, 0.8);
  console.log(id, 'corners', N, 'tris', tris.length / 3, 'wheels', part.front.length / 3, part.rear.length / 3, 'far', far[1].length / 3, 'paint', (lums.length / W / W).toFixed(3), 'gain', out.gain, 'kB', Math.round(size / 1024));
}

// ---------- People ----------
const SCALE = 0.0094, UPRIGHT = 89.5 * SCALE + 0.035; // 1.71 m tall. The game's body starts at the hips
const BONES = 'hips waist chest head armR foreR wristR handR armL foreL wristL handL thighR shinR footR thighL shinL footL'.split(' ');
async function tga(url, w, h = w) { const t = new TGALoader().parse(await (await fetch(url)).arrayBuffer()), [a, x] = canvas(t.width, t.height), [b, y] = canvas(w, h); x.putImageData(new ImageData(new Uint8ClampedArray(t.data.buffer, t.data.byteOffset, t.width * t.height * 4), t.width), 0, 0); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, w, h); return [b, y]; }
function weights(name, i, p, E, W) {
  const s = /_R_/.test(name) ? 'R' : 'L';
  if (/Pelvis|Bip01$/.test(name)) return [['hips', 1]];
  if (/Spine$/.test(name)) return [['hips', 0.55], ['waist', 0.45]];
  if (/Spine1/.test(name)) return [['waist', 0.6], ['chest', 0.4]];
  if (/Spine2/.test(name)) return [['chest', 1]];
  if (/Neck/.test(name)) return [['chest', 0.45], ['head', 0.55]];
  if (/Clavicle/.test(name)) return [['chest', 0.78], [`arm${s}`, 0.22]];
  if (/UpperArm/.test(name)) return [[`arm${s}`, 1]];
  if (/Forearm/.test(name)) { const e = E[s], w = W[s], d = w.clone().sub(e), t = step(0.25, 0.95, p.clone().sub(e).dot(d) / d.lengthSq()); return [[`fore${s}`, 1 - t], [`wrist${s}`, t]]; }
  if (/Hand|Finger/.test(name)) return [[`hand${s}`, 1]];
  if (/Thigh/.test(name)) return [[`thigh${s}`, 1]];
  if (/Calf/.test(name)) return [[`shin${s}`, 1]];
  if (/Foot|Toe/.test(name)) return [[`foot${s}`, 1]];
  return [['head', 1]];
}
async function person(id, file, sheet, drop) {
  const G = new FBXLoader().parse(await (await fetch(file)).arrayBuffer(), ''); G.updateMatrixWorld(true);
  let mesh; G.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  const A = mesh.geometry.attributes, N = A.position.count, bones = mesh.skeleton.bones, turn = new THREE.Matrix4().makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeScale(SCALE, SCALE, SCALE)).premultiply(new THREE.Matrix4().makeTranslation(0, -UPRIGHT, 0));
  const place = (n) => { const b = bones.find((q) => q.name === n), v = new THREE.Vector3(); (b || G.getObjectByName(n)).getWorldPosition(v); return v.applyMatrix4(turn); };
  const J = {}; for (const [k, n] of Object.entries({ hip: 'Thigh', knee: 'Calf', ankle: 'Foot', shoulder: 'UpperArm', elbow: 'Forearm', wrist: 'Hand' })) J[k] = place(`Bip01_R_${n}`);
  J.neck = place('Bip01_Neck'); J.waist = place('Bip01_Spine1'); J.eye = place('Bip01_Head');
  const E = { R: place('Bip01_R_Forearm'), L: place('Bip01_L_Forearm') }, H = { R: J.wrist, L: place('Bip01_L_Hand') };
  // Close the fingers around a grip
  const curl = bones.map(() => new THREE.Matrix4()), palm = {}, along = {};
  for (const s of 'RL') {
    const w = H[s], k1 = place(`Bip01_${s}_Finger1`), k4 = place(`Bip01_${s}_Finger4`), k2 = place(`Bip01_${s}_Finger2`), u = k2.clone().sub(w).normalize(), side = k1.clone().sub(k4).normalize(); // side: toward the thumb
    const d = new THREE.Vector3().crossVectors(u, side).multiplyScalar(s === 'R' ? 1 : -1).normalize(); // out of the palm
    if (d.dot(place(`Bip01_${s}_Finger22`).sub(k2)) < 0) d.negate();
    palm[s] = d; along[s] = u;
    const axis = new THREE.Vector3().crossVectors(u, d).normalize();
    for (const [f, bend] of [[1, [0.95, 1.35, 0.7]], [2, [1.0, 1.4, 0.75]], [3, [1.05, 1.4, 0.75]], [4, [1.1, 1.35, 0.7]], [0, [0.25, 0.5, 0.5]]]) {
      let M = new THREE.Matrix4();
      ['', '1', '2'].forEach((q, j) => {
        const n = `Bip01_${s}_Finger${f}${q}`, at = place(n), ax = f ? axis : u.clone().multiplyScalar(s === 'R' ? 1 : 1).cross(d).applyAxisAngle(u, s === 'R' ? 0.9 : -0.9).normalize();
        const R = new THREE.Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new THREE.Matrix4().makeRotationAxis(ax, bend[j])).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
        M = M.clone().multiply(R); const b = bones.findIndex((x) => x.name === n); if (b >= 0) curl[b] = M;
      });
    }
  }
  const g = { p: new Float32Array(N * 3), n: new Float32Array(N * 3), uv: new Float32Array(N * 2), si: new Uint8Array(N * 4), sw: new Float32Array(N * 4), c: new Float32Array(N * 3), f: new Float32Array(N * 2), m: new Float32Array(N * 2) };
  const v = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3(), sum = new THREE.Vector3(), sn = new THREE.Vector3(), full = turn.clone().multiply(mesh.matrixWorld), rot = new THREE.Matrix3().getNormalMatrix(full), mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material], matOf = new Uint8Array(N);
  for (const gr of mesh.geometry.groups) matOf.fill(gr.materialIndex, gr.start, gr.start + gr.count);
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(A.position, i).applyMatrix4(full); nn.fromBufferAttribute(A.normal, i).applyMatrix3(rot).normalize(); sum.set(0, 0, 0); sn.set(0, 0, 0);
    const mine = {}; let total = 0;
    for (let k = 0; k < 4; k++) { const w = A.skinWeight.getComponent(i, k), b = A.skinIndex.getComponent(i, k); if (!w) continue; total += w; sum.addScaledVector(q.copy(v).applyMatrix4(curl[b]), w); sn.addScaledVector(q.copy(nn).transformDirection(curl[b]), w); for (const [n, f] of weights(bones[b].name, i, v, E, H)) mine[n] = (mine[n] || 0) + w * f; }
    sum.divideScalar(total || 1).toArray(g.p, i * 3); sn.normalize().toArray(g.n, i * 3);
    const list = Object.entries(mine).sort((a, b) => b[1] - a[1]).slice(0, 4), t = list.reduce((a, b) => a + b[1], 0);
    list.forEach(([n, w], k) => { g.si[i * 4 + k] = BONES.indexOf(n); g.sw[i * 4 + k] = w / t; });
    let left = 255; for (let k = 3; k > 0; k--) { const w = Math.round(g.sw[i * 4 + k] * 255); g.sw[i * 4 + k] = w / 255; left -= w; } g.sw[i * 4] = left / 255;
    const [x0, y0, w, h] = sheet.at[mats[matOf[i]].name] || [0, 0, 1, 1]; g.uv[i * 2] = x0 + clamp(A.uv.getX(i), 0, 1) * w; g.uv[i * 2 + 1] = y0 + clamp(1 - A.uv.getY(i), 0, 1) * h;
  }
  const { C, M } = sheet, [C1, M1] = sheet.plain || [C, M], cw = C.width, ch = C.height, px = C1.getContext('2d').getImageData(0, 0, cw, ch).data, mw = M.width, mh = M.height, mk = M1.getContext('2d').getImageData(0, 0, mw, mh).data;
  for (let i = 0; i < N; i++) { const j = (clamp(Math.floor(g.uv[i * 2 + 1] * ch), 0, ch - 1) * cw + clamp(Math.floor(g.uv[i * 2] * cw), 0, cw - 1)) * 4, l = (clamp(Math.floor(g.uv[i * 2 + 1] * mh), 0, mh - 1) * mw + clamp(Math.floor(g.uv[i * 2] * mw), 0, mw - 1)) * 4; for (let k = 0; k < 3; k++) g.c[i * 3 + k] = lin(px[j + k]) ** 0.5; g.f[i * 2] = mk[l + 1] / 255; g.m[i * 2] = mk[l] / 255; g.m[i * 2 + 1] = mk[l + 2] / 255; }
  // Join equal corners again
  const key = new Map(), to = new Uint32Array(N); for (let i = 0; i < N; i++) { const id = [0, 1, 2].map((k) => Math.round(g.p[i * 3 + k] * 5000)).join() + [0, 1].map((k) => Math.round(g.uv[i * 2 + k] * 8000)).join() + [0, 1, 2].map((k) => Math.round(g.n[i * 3 + k] * 12)).join(); if (!key.has(id)) key.set(id, i); to[i] = key.get(id); }
  const parts = { body: [], hair: [] };
  for (let i = 0; i < N; i += 3) { const y = Math.max(g.p[i * 3 + 1], g.p[i * 3 + 4], g.p[i * 3 + 7]), name = mats[matOf[i]].name; if (drop?.(y, name, [0, (g.uv[i * 2 + 1] + g.uv[i * 2 + 3] + g.uv[i * 2 + 5]) / 3])) continue; parts[/opacity/.test(name) ? 'hair' : 'body'].push(to[i], to[i + 1], to[i + 2]); }
  // Strands of hair catch the light like the head they lie on
  for (const i of new Set(parts.hair)) { const d = new THREE.Vector3(g.p[i * 3], g.p[i * 3 + 1] - J.eye.y - 0.1, g.p[i * 3 + 2] - J.eye.z).normalize(); d.toArray(g.n, i * 3); }
  const far = cluster(g, parts.body, 0.045, (v) => `${g.si[v * 4]}${g.m[v * 2] > 0.5 ? 's' : g.m[v * 2 + 1] > 0.5 ? 't' : ''}`);
  const out = manifest.people[id] = { joints: Object.fromEntries(Object.entries(J).map(([k, p]) => [k, p.toArray().map((x) => +x.toFixed(4))])), palm: palm.R.toArray().map((x) => +x.toFixed(4)), hand: along.R.toArray().map((x) => +x.toFixed(4)), up: UPRIGHT, skin: sheet.skin };
  out.body = store(g, parts.body); if (parts.hair.length) out.hair = store(g, parts.hair); out.far = store(far[0], far[1]);
  out.map = await webp(C, 0.84); out.fin = await webp(M, 0.8);
  console.log(id, JSON.stringify(out.joints), 'palm', out.palm, 'hand', out.hand, 'tris', parts.body.length / 3, parts.hair.length / 3, 'far', far[1].length / 3, 'skin', sheet.skin, 'kB', Math.round(size / 1024));
}

// The kamote: the shirt becomes a jersey, the shorts blue, the skin brown
async function riderSheet() {
  const P = '/assets-src/people/rider/m002_', [C, c] = canvas(2048, 1024), [M, m] = canvas(1024, 512), W = 1024;
  const [, b] = await tga(`${P}body_color.tga`, W), im = b.getImageData(0, 0, W, W), D = im.data, mask = new ImageData(W, W), K = mask.data;
  const shirt = (u, v) => (u > 0.322 && u < 0.678 && v < 0.93) || ((u < 0.315 || u > 0.685) && v > 0.43 && v < 0.622), shorts = (u, v) => (u < 0.315 || u > 0.685) && v < 0.252, collar = (u, v) => u > 0.44 && u < 0.56 && v > 0.42 && v < 0.512;
  const lum = new Float32Array(W * W); for (let i = 0; i < W * W; i++) lum[i] = Math.max(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]) / 255;
  // Without its stripes: the brightest cloth near by, softened, keeps the folds
  const bright = new Float32Array(W * W), clean = new Float32Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let q = 0; for (let k = -7; k <= 7; k++) q = Math.max(q, lum[clamp(y + k, 0, W - 1) * W + x]); bright[y * W + x] = q; }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let q = 0, n = 0; for (let k = -6; k <= 6; k += 1) { q += bright[clamp(y + k, 0, W - 1) * W + x]; n++; } clean[y * W + x] = q / n; }
  const dark = new Uint8Array(W * W); for (let i = 0; i < W * W; i++) dark[i] = lum[i] < 0.62 && hsl(D[i * 4], D[i * 4 + 1], D[i * 4 + 2])[1] > 0.12 ? 1 : 0;
  const skin = [0, 0, 0]; let count = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, u = x / W, v = y / W, [h, s] = hsl(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]), side = u < 0.315 || u > 0.685, flesh = side && ((v > 0.252 && v < 0.445 && h < 40) || (v > 0.61 && s > 0.2 && h < 45 && lum[i] > 0.35));
    K[i * 4 + 3] = 255; K[i * 4 + 1] = 225;
    if (shirt(u, v) && !(side && (s > 0.3 && lum[i] > 0.45))) {
      let solid = 0; if (collar(u, v)) for (let q = -6; q <= 6; q++) if (dark[clamp(y + q, 0, W - 1) * W + x]) solid++;
      const neck = solid > 8, cuff = side && v > 0.572, l = neck ? 0.35 + lum[i] * 1.6 : cuff ? 0.75 + lum[i] * 0.3 : clamp((clean[i] - 0.35) * 1.5 + 0.02 + (lum[i] > bright[i] - 0.1 ? (lum[i] - bright[i]) * 0.8 : 0), 0.1, 1), t = clamp(l, 0, 1) * 235;
      D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = t; if (neck || cuff) K[i * 4 + 2] = 255; else K[i * 4] = 255;
    } else if (shorts(u, v)) { const t = clamp(lum[i] * 1.35, 0, 1) * 235; D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = t; K[i * 4 + 2] = 255; }
    else if (flesh) { D[i * 4] *= 0.74; D[i * 4 + 1] *= 0.66; D[i * 4 + 2] *= 0.57; K[i * 4 + 1] = 150; if (v > 0.3 && lum[i] > 0.4) { for (let k = 0; k < 3; k++) skin[k] += D[i * 4 + k]; count++; } }
  }
  b.putImageData(im, 0, 0); c.drawImage(b.canvas, 0, 0);
  // Name and number: the back is the upper part, with its neck pointing down. The mask stays off there, so the print keeps its own colour
  await document.fonts.load('900 expanded 40px Archivo');
  const [KC, kc] = canvas(W); kc.putImageData(mask, 0, 0);
  const [C0, c0] = canvas(2048, 1024), [M0, m0] = canvas(1024, 512); c0.drawImage(C, 0, 0); m0.fillStyle = 'rgb(0,150,0)'; m0.fillRect(0, 0, 1024, 512); m0.drawImage(KC, 0, 0, 512, 512); // without the print, for the simple version
  const paint = (t, y, px, w) => { for (const [g, fill, line] of [[c, '#1f44a6', '#fff'], [kc, '#00e100', '#00e100']]) { g.save(); g.translate(W * 0.5, W * y); g.rotate(Math.PI); g.font = `900 expanded ${px}px Archivo`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.1; g.strokeStyle = line; if (px > 60) g.strokeText(t, 0, 0, w); g.fillStyle = fill; g.fillText(t, 0, 0, w); g.restore(); } };
  paint('KAMOTE', 0.318, 40, 210); paint('01', 0.215, 138, 210);
  // Under the print the mask remembers how bright the cloth was, for people who wear a plain shirt
  { const k = kc.getImageData(0, 0, W, W), Q = k.data; for (let y = 0; y < W * 0.41; y++) for (let x = (W * 0.33) | 0; x < W * 0.67; x++) { const i = (y * W + x) * 4; if (Q[i] < 250) { Q[i] = Q[i] < 128 ? 0 : Q[i]; if (!Q[i]) Q[i + 1] = D[i]; } } kc.putImageData(k, 0, 0); }
  const [, hd] = await tga(`${P}head_color.tga`, 1024, 700), hi = hd.getImageData(0, 0, 1024, 700), F = hi.data;
  for (let i = 0; i < 1024 * 700; i++) { const u = (i % 1024) / 1024, v = Math.floor(i / 1024) / 700, eye = u < 0.36 && v > 0.59; if (eye) continue; const [, s, l] = hsl(F[i * 4], F[i * 4 + 1], F[i * 4 + 2]), f = step(0.28, 0.5, l), a = [0.42 + 0.32 * f, 0.4 + 0.26 * f, 0.42 + 0.15 * f]; void s; for (let k = 0; k < 3; k++) F[i * 4 + k] *= a[k]; }
  hd.putImageData(hi, 0, 0); c.drawImage(hd.canvas, 1024, 0);
  const [, hr] = await tga(`${P}opacity_color.tga`, 1024, 324), oi = hr.getImageData(0, 0, 1024, 324); for (let i = 0; i < 1024 * 324 * 4; i += 4) for (let k = 0; k < 3; k++) oi.data[i + k] *= [0.42, 0.4, 0.42][k];
  hr.putImageData(oi, 0, 0); c.clearRect(1024, 700, 1024, 324); c.drawImage(hr.canvas, 1024, 700);
  m.fillStyle = 'rgb(0,150,0)'; m.fillRect(0, 0, 1024, 512); m.drawImage(KC, 0, 0, 512, 512); m.fillStyle = 'rgb(0,235,0)'; m.fillRect(512, 350, 512, 162); m.fillRect(512, 0, 150, 175); m.fillRect(874, 0, 150, 175); m.fillRect(512, 0, 512, 45); // hair does not shine
  document.body.append(C); C.style.width = '1000px';
  return { C, M, plain: [C0, M0], skin: skin.map((x) => Math.round(x / count)), at: { m002_body: [0, 0, 0.5, 1], m002_head: [0.5, 0, 0.5, 700 / 1024], m002_opacity: [0.5, 700 / 1024, 0.5, 324 / 1024] } };
}
async function policeSheet() {
  const P = '/assets-src/people/police/m158_', [C, c] = canvas(2048, 1024), [M, m] = canvas(512, 256), at = {};
  for (const [n, x, y, w, h] of [['body', 0, 0, 1024, 1024], ['head', 1024, 0, 512, 512], ['helmet', 1536, 0, 512, 512], ['equipment', 1024, 512, 512, 512], ['opacity', 1536, 512, 512, 512]]) { const [q] = await tga(`${P}${n}_color.tga`, w, h); c.drawImage(q, x, y); at[`m158_${n}`] = [x / 2048, y / 1024, w / 2048, h / 1024]; }
  m.fillStyle = 'rgb(0,175,0)'; m.fillRect(0, 0, 512, 256); document.body.append(C); C.style.width = '1000px';
  return { C, M, at };
}

window.bake = async (only) => {
  const face = new FontFace('Archivo', 'url(/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2)', { weight: '100 900', stretch: '62% 125%' }); document.fonts.add(await face.load());
  for (const id of Object.keys(RAW)) if (!only || only.includes(id)) await bike(id);
  if (!only || only.includes('rider')) await person('rider', '/assets-src/people/rider/rider.fbx', await riderSheet(), (y, name, [, w]) => /body/.test(name) && y < -0.5 && w > 0.46);
  if (!only || only.includes('police')) await person('police', '/assets-src/people/police/police.fbx', await policeSheet());
  const head = new TextEncoder().encode(JSON.stringify(manifest)), all = new Uint8Array(4 + head.length + size); new DataView(all.buffer).setUint32(0, head.length, true); all.set(head, 4); let o = 4 + head.length; for (const c of chunks) { all.set(c, o); o += c.length; }
  const z = new Uint8Array(await new Response(new Blob([all]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let s = ''; for (let i = 0; i < z.length; i += 32768) s += String.fromCharCode(...z.subarray(i, i + 32768));
  console.log('raw', all.length, 'packed', z.length);
  return btoa(s);
};
document.title = 'ready';
