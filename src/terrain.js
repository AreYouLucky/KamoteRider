// Hills shaped by rain: rough noise first, then tens of thousands of drops that run downhill, cut gullies and drop their mud.
import * as THREE from 'three';
import { noise } from './textures.js';
import { seeded } from './sim.js';
import { SUN0 as SUN } from './look.js';
import { LANDS, GAP, START, FIRST } from './lands.js';

// Per land: sea (1 on the left, 2 all around), how high the hills are (46 to 105 m), colours of low ground, high ground and bare rock
const GREEN = [[0.23, 0.33, 0.085], [0.10, 0.19, 0.055], [0.25, 0.205, 0.16]];
const SHAPE = {
  usa: [0, 0.25, [0.36, 0.34, 0.14], [0.3, 0.24, 0.12], [0.42, 0.27, 0.19]], russia: [0, 0.35, [0.82, 0.87, 0.96], [0.72, 0.79, 0.92], [0.3, 0.33, 0.4]], china: [0, 0.95, [0.2, 0.33, 0.12], [0.1, 0.24, 0.1], [0.32, 0.33, 0.28]], egypt: [0, 0.2, [0.78, 0.56, 0.3], [0.74, 0.5, 0.26], [0.6, 0.4, 0.22]],
  alien: [0, 0.8, [0.27, 0.13, 0.42], [0.18, 0.08, 0.33], [0.2, 0.32, 0.4]], heaven: [0, 0.2, [0.9, 0.92, 1], [0.86, 0.86, 0.98], [1, 0.9, 0.72]], hell: [0, 1, [0.13, 0.045, 0.04], [0.09, 0.03, 0.035], [0.34, 0.07, 0.03]], rainbow: [0, 0.4, [0.36, 0.78, 0.45], [0.7, 0.55, 0.9], [0.95, 0.6, 0.78]],
  ocean: [2, 0, ...GREEN],
  highway: [0, 0, ...GREEN], sea: [1, 0, ...GREEN], mountain: [0, 1, ...GREEN],
  jungle: [0, 0.75, [0.10, 0.23, 0.045], [0.045, 0.13, 0.03], [0.17, 0.18, 0.11]], desert: [0, -0.35, [0.66, 0.42, 0.18], [0.56, 0.34, 0.14], [0.5, 0.3, 0.14]],
  snow: [0, 1, [0.80, 0.86, 0.95], [0.72, 0.80, 0.92], [0.27, 0.28, 0.33]], canyon: [0, 0.9, [0.46, 0.21, 0.10], [0.40, 0.17, 0.08], [0.46, 0.18, 0.08]],
  base: [0, -0.2, [0.42, 0.34, 0.17], [0.32, 0.28, 0.13], [0.3, 0.24, 0.16]], mud: [0, 0.1, [0.17, 0.24, 0.055], [0.10, 0.16, 0.04], [0.22, 0.16, 0.1]],
};

export const N = 256;
export const TILE = 640; // metres that one height map covers, then it repeats
const at = (x, y) => ((y & 255) << 8) | (x & 255);
let made;
export function land() {
  if (made) return made;
  const a = noise(N, 3, 7, 41), b = noise(N, 5, 5, 87), h = new Float32Array(N * N), flow = new Float32Array(N * N), r = seeded(5);
  for (let i = 0; i < h.length; i++) { const ridge = 1 - Math.abs(a[i] * 2 - 1); h[i] = (ridge * ridge * 0.75 + b[i] * 0.45) * 46; }
  for (let k = 0; k < 42000; k++) {
    let x = r() * N, y = r() * N, dx = 0, dy = 0, v = 1, water = 1, mud = 0;
    for (let s = 0; s < 34; s++) {
      const X = Math.floor(x), Y = Math.floor(y), u = x - X, w = y - Y, i0 = at(X, Y), i1 = at(X + 1, Y), i2 = at(X, Y + 1), i3 = at(X + 1, Y + 1);
      const gx = (h[i1] - h[i0]) * (1 - w) + (h[i3] - h[i2]) * w, gy = (h[i2] - h[i0]) * (1 - u) + (h[i3] - h[i1]) * u;
      const here = h[i0] * (1 - u) * (1 - w) + h[i1] * u * (1 - w) + h[i2] * (1 - u) * w + h[i3] * u * w;
      dx = dx * 0.12 - gx * 0.88; dy = dy * 0.12 - gy * 0.88;
      const l = Math.hypot(dx, dy);
      if (l < 1e-4) break;
      dx /= l; dy /= l; x += dx; y += dy;
      const X2 = Math.floor(x), Y2 = Math.floor(y), u2 = x - X2, w2 = y - Y2;
      const next = h[at(X2, Y2)] * (1 - u2) * (1 - w2) + h[at(X2 + 1, Y2)] * u2 * (1 - w2) + h[at(X2, Y2 + 1)] * (1 - u2) * w2 + h[at(X2 + 1, Y2 + 1)] * u2 * w2;
      const drop = next - here, can = Math.max(-drop, 0.02) * v * water * 5;
      const put = (m) => { h[i0] += m * (1 - u) * (1 - w); h[i1] += m * u * (1 - w); h[i2] += m * (1 - u) * w; h[i3] += m * u * w; };
      if (drop > 0 || mud > can) { const m = drop > 0 ? Math.min(drop, mud) : (mud - can) * 0.25; mud -= m; put(m); }
      else { const m = Math.min((can - mud) * 0.28, -drop); mud += m; put(-m); flow[i0] += m; }
      v = Math.sqrt(Math.max(0.05, v * v - drop * 4)); water *= 0.97;
      x = (x + N) % N; y = (y + N) % N;
    }
  }
  let lo = 1e9, hi = -1e9;
  for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const px = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat, k = N / TILE;
  for (let i = 0; i < h.length; i++) h[i] = (h[i] - lo) / (hi - lo);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = at(x, y);
    px.set([half(h[i]), half(Math.min(1, flow[i] * 0.55)), half((h[at(x + 1, y)] - h[at(x - 1, y)]) * 0.5 * k), half((h[at(x, y + 1)] - h[at(x, y - 1)]) * 0.5 * k)], i * 4);
  }
  const map = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return (made = { h, flow, map });
}
// Height from 0 to 1 at a point given in tiles
export function heightAt(u, v) {
  const { h } = land(), x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y;
  return (h[at(X, Y)] * (1 - a) + h[at(X + 1, Y)] * a) * (1 - b) + (h[at(X, Y + 1)] * (1 - a) + h[at(X + 1, Y + 1)] * a) * b;
}

// The country beside the road, from 50 m out to the horizon. Hills, higher in the mountains, none where the sea is.
export class Country {
  constructor(grass) {
    const xs = [48, 56, 65, 75, 86, 98, 111, 125, 140, 156, 173, 191, 210, 232, 258, 290, 330], pos = [], idx = [], rows = 68;
    for (const k of [-1, 1]) {
      const from = pos.length / 3;
      for (let j = 0; j <= rows; j++) for (const x of xs) pos.push(x * k, 0, 90 - j * 7.5);
      const w = xs.length;
      for (let j = 0; j < rows; j++) for (let i = 0; i < w - 1; i++) { const a = from + j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(...(k > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3));
    g.setIndex(idx);
    const m = new THREE.MeshLambertMaterial({ map: grass }), bends = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      bends(s);
      s.uniforms.hillMap = { value: land().map };
      const list = LANDS.map((n) => SHAPE[n]), v = (k) => ({ value: list.map((q) => new THREE.Vector3(...q[k])) });
      s.uniforms.firstLand = FIRST;
      s.uniforms.lie = { value: list.map((q) => new THREE.Vector2(q[0], q[1])) }; s.uniforms.lowC = v(2); s.uniforms.highC = v(3); s.uniforms.rockC = v(4);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float firstLand; uniform sampler2D hillMap; varying vec3 vLand, vLowC, vHighC, vRockC; varying float vTall;
        uniform vec2 lie[${LANDS.length}]; uniform vec3 lowC[${LANDS.length}], highC[${LANDS.length}], rockC[${LANDS.length}];`)
        .replace('#include <begin_vertex>', `
        vec3 transformed = position; vec4 W = modelMatrix * vec4(position, 1.);
        float part = max(0., -W.z - ${START}.) / ${GAP}., here = fract(part) * ${GAP}.; // which land this is, the same count as in lands.js
        int no = int(mod(part + firstLand, ${LANDS.length}.));
        float much = smoothstep(40., 170., here) * smoothstep(${GAP + 0}., ${GAP - 110}., here);
        float sea = W.x < 0. || lie[no].x > 1.5 ? min(1., lie[no].x) * much : 0., high = lie[no].y * much;
        vLowC = mix(vec3(.23, .33, .085), lowC[no], much); vHighC = mix(vec3(.10, .19, .055), highC[no], much); vRockC = mix(vec3(.25, .205, .16), rockC[no], much);
        vTall = smoothstep(46., 190., abs(W.x)) * mix(46., 105., high) * (1. - sea);
        vLand = W.xyz;
        transformed.y = textureLod(hillMap, W.xz / ${TILE}., 0.).r * vTall - .12 - sea * 9.;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hillMap; varying vec3 vLand, vLowC, vHighC, vRockC; varying float vTall;')
        .replace('#include <map_fragment>', `
        vec4 lay = texture2D(hillMap, vLand.xz / ${TILE}.);
        vec3 hillN = normalize(vec3(-lay.b * vTall, 1., -lay.a * vTall));
        vec3 turf = texture2D(map, vLand.xz / 14.).rgb;
        float steep = smoothstep(.9, .62, hillN.y + (turf.g - .5) * .25), gully = smoothstep(.12, .6, lay.g);
        vec3 grassy = mix(vLowC, vHighC, smoothstep(.25, .75, lay.r) * .7 + gully * .3);
        diffuseColor.rgb = mix(mix(grassy, vRockC * 1.05, gully * .4), vRockC * (.8 + .4 * fract(vLand.y * .11)), steep) * (.45 + turf.g * 1.1);`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(mat3(viewMatrix) * hillN); vec3 nonPerturbedNormal = normal;');
    };
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
  }
  update(d) { this.mesh.position.z = -Math.floor(d / 7.5) * 7.5; }
}

// Mountains on the horizon, cut out of the same eroded land. Light and shade are worked out once.
export function horizon() {
  const pos = [], col = [], idx = [], A = 220, R = 12;
  const y = (i, j) => { const f = j / R, t = (i % A) / A; return -14 + Math.sin(Math.min(1, f * 1.25) * 1.57) ** 1.2 * (0.35 + 0.65 * heightAt(t * 2, 0.13)) * (16 + 92 * heightAt(t * 5 + 0.2, f * 0.22 + 0.5) ** 1.5); };
  for (let i = 0; i <= A; i++) for (let j = 0; j <= R; j++) { const a = i / A * Math.PI * 2, q = 364 + j * 3.4; pos.push(Math.cos(a) * q, y(i, j), Math.sin(a) * q); }
  for (let i = 0; i < A; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i); if (v.y < 0) v.negate();
    const l = 0.8 + 0.42 * Math.max(-0.6, v.dot(SUN)) + 0.1 * v.y, low = Math.max(0, 1 - (pos[i * 3 + 1] + 14) / 40);
    col.push(l + low * 0.12, l + low * 0.12, l + low * 0.12);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// A rock wall beside the mountain road, 40 m long. Its two ends are the same for every seed, so the pieces join.
export const SLOPE = (x) => (x < 7 ? Math.max(0, x) ** 1.25 * 1.55 : 17.6 + (x - 7) * 0.62); // height over distance from its foot
export function cliff(seed, tints = [['#8f7b66', '#7b6a59', '#a08a70', '#6c5f53'], '#6d8a42'], side = 1) {
  const L = 34, H = 17, pos = [], col = [], idx = [], c = new THREE.Color(), rock = tints[0].map((k) => new THREE.Color(k)), moss = new THREE.Color(tints[1]);
  for (let i = 0; i <= L; i++) for (let j = 0; j <= H; j++) {
    const z = i / L * 40 - 20, f = j / H, x = f * f * 20 + f * 3, own = Math.min(1, Math.min(z + 20, 20 - z) / 6), w = own * own * (3 - 2 * own);
    const bump = (s) => heightAt(z / 58 + s * 0.37, f * 0.42 + s * 0.19) * 1.5 + heightAt(z / 17 + s, f * 1.3) * 0.5;
    const b = bump(seed) * w + (heightAt(0.5, f * 0.42) * 1.5 + heightAt(0.1, f * 1.3) * 0.5) * (1 - w), up = Math.min(1, f * 5);
    const y = SLOPE(x) + (b - 0.9) * 4.2 * up;
    pos.push(side * (x - (b - 0.8) * 2.6 * up), Math.max(-0.3, y - (j ? 0 : 0.4)), z);
    const band = Math.floor((y + b * 3) / 1.7);
    c.copy(rock[((band % 4) + 4) % 4]).multiplyScalar(0.72 + b * 0.32).lerp(moss, x > 7.5 ? 0.85 : Math.max(0, b - 1.0) * 0.7);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < L; i++) for (let j = 0; j < H; j++) { const a = i * (H + 1) + j, b = a + H + 1; idx.push(...(side > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 ? [] : [pos[i + 2] / 7, (pos[i + 1] + pos[i] * 0.4) / 7])), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
