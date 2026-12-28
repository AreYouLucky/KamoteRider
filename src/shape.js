// Modelling kit: shapes are merged to one mesh whose vertices carry colour, roughness and metalness,
// so a whole vehicle with paint, chrome, glass and rubber is still a single draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rimmed, sunColor } from './look.js';
import { cloudMap } from './textures.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const FINISH = {
  paint: [0.24, 0.45], chrome: [0.14, 1], steel: [0.42, 0.85], glass: [0.06, 0.55], plastic: [0.5, 0.05],
  rubber: [0.88, 0], cloth: [0.92, 0], leather: [0.6, 0], army: [0.8, 0.15], stone: [0.95, 0],
};

const LIT = 16; // lamps are brighter than 1: their colour is kept divided by this
export const surface = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.1 });
const bends = surface.onBeforeCompile;
surface.onBeforeCompile = (s) => {
  bends(s);
  s.uniforms.uSun = sunColor;
  s.uniforms.wear = { value: cloudMap() };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 finish; attribute vec4 trim; varying vec2 vFinish; varying vec4 vTrim; varying vec3 vOwn;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish; vTrim = trim; vOwn = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFinish; varying vec4 vTrim; varying vec3 vOwn; uniform sampler2D wear; uniform vec3 uSun;')
    // A second colour where trim.a goes below zero: sharp edges on a coarse mesh
    .replace('#include <color_fragment>', `#include <color_fragment>\n{ float cut = fwidth(vTrim.a) + 1e-5; diffuseColor.rgb = mix(vTrim.rgb, diffuseColor.rgb, smoothstep(-cut, cut, vTrim.a)); }
      // Use: dust that gathers low down on metal, and fine differences in how worn a surface is
      vec3 worn = texture2D(wear, vOwn.zy * .31 + vOwn.xz * .17).rgb; float metal = step(.1, vFinish.y);
      float dusty = metal * smoothstep(.85, .1, vOwn.y + (worn.g - .5) * 1.3) * .5 * (1. - smoothstep(3., 4., abs(vOwn.y)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .165, .125), dusty * .55);
      diffuseColor.rgb *= 1. + (worn.b - .5) * mix(.5, .16, metal);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vFinish.x + (worn.g - .45) * .34 * step(.1, vFinish.x) + dusty * .5, .05, 1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y * (1. - dusty * .8);')
    // Clear lacquer over the paint: a second, sharp glint of the sun
    .replace('#include <opaque_fragment>', `{ vec3 r = reflect(normalize(vRay), normalize(transpose(mat3(viewMatrix)) * normal)); float coat = step(.3, vFinish.y) * step(vFinish.y, .6) * (1. - dusty);
      outgoingLight += uSun * coat * pow(max(dot(r, sunDir), 0.), 420.) * 1.6; }\n#include <opaque_fragment>`)
    // Lamps and lit signs are part of the same mesh (finish 1, 1): they shine by themselves. After an explosion (dark colour) they are out
    .replace('#include <tonemapping_fragment>', 'if (min(vFinish.x, vFinish.y) > .98) gl_FragColor.rgb = vColor.rgb * LIT * step(.5, diffuse.r);\n#include <tonemapping_fragment>'.replace('LIT', LIT.toFixed(1)));
};
rimmed(surface);
// The same surface, for reflections in the wet road: whatever would stick out above the road is left away
const mirrored = surface.clone(), plain = surface.onBeforeCompile;
mirrored.onBeforeCompile = (s, r) => {
  plain.call(surface, s, r);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', '#include <project_vertex>\n\n#ifdef USE_INSTANCING\nvHigh = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).y;\n#else\nvHigh = (modelMatrix * vec4(transformed, 1.)).y;\n#endif\n');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <clipping_planes_fragment>', 'if (vHigh > .01) discard;\n#include <clipping_planes_fragment>');
};
mirrored.customProgramCacheKey = () => 'mirror';
surface.mirror = mirrored;
// Everything that explodes ends up black
export const burnt = surface.clone();
burnt.color.set('#2b2523'); burnt.envMapIntensity = 0.35; burnt.onBeforeCompile = surface.onBeforeCompile;

// A model seen in the wet road: always upside down in the world, however the model itself is turned
export class Reflection extends THREE.Mesh {
  updateMatrixWorld() { this.updateMatrix(); this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); const e = this.matrixWorld.elements; for (const i of [1, 5, 9, 13]) e[i] *= -1; }
}
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
// Only there to throw a shadow: not drawn at all when the camera looks (see `eye` in look.js), only when the shadows are made
export const noDraw = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export class Shade extends THREE.Mesh {
  constructor(geo) { super(geo, noDraw); this.castShadow = true; }
  intersectsFrustum(f) { return !f.eye && super.intersectsFrustum(f); }
}

// A material that draws single things and also many at once (or soft bodies) makes three.js look for the right program again
// at every change, dozens of times in every picture. So each way of drawing has a twin of its own; the program behind it is shared.
const twins = new Map();
export function twin(m, use) {
  let l = twins.get(m); if (!l) twins.set(m, (l = {}));
  if (!l[use]) { const t = (l[use] = m.clone()); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; }
  return l[use];
}
export const many = (m) => twin(m, 'many');

const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1);

// A smooth skin over cross-sections: { z, w (half width), a (bottom), b (top), top (width at top, 0..1), e (squareness) }
export function loft(sections, n = 28) {
  const pos = [], idx = [];
  for (const s of sections) {
    const e = 2 / (s.e || 4), mid = (s.a + s.b) / 2, h = (s.b - s.a) / 2;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t);
      const y = Math.sign(q) * Math.abs(q) ** e;
      pos.push(Math.sign(c) * Math.abs(c) ** e * s.w * (1 + ((s.top ?? 1) - 1) * (y + 1) / 2), mid + y * h, s.z);
    }
  }
  const flip = sections[1].z > sections[0].z;
  for (let k = 0; k < sections.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
    flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d);
  }
  for (const [k, up] of [[0, flip], [sections.length - 1, !flip]]) {
    const s = sections[k], base = pos.length / 3;
    for (let i = 0; i < n; i++) pos.push(pos[(k * n + i) * 3], pos[(k * n + i) * 3 + 1], s.z);
    pos.push(0, (s.a + s.b) / 2, s.z);
    for (let i = 0; i < n; i++) { const a = base + i, b = base + (i + 1) % n; up ? idx.push(base + n, b, a) : idx.push(base + n, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function sectionAt(list, z) {
  let i = 0;
  while (i < list.length - 2 && z > list[i + 1].z) i++;
  const p = list[i], q = list[i + 1], f = (z - p.z) / (q.z - p.z), mix = (k, d) => (p[k] ?? d) + ((q[k] ?? d) - (p[k] ?? d)) * f;
  return { z, w: mix('w'), a: mix('a'), b: mix('b'), top: mix('top', 1), e: mix('e', 4) };
}

// Corners that are the same in every way are stored once: the graphics chip then works out each of them only once
export function weld(g) {
  if (g.index) return g;
  const n = g.attributes.position.count, names = Object.keys(g.attributes), list = names.map((k) => g.attributes[k]), size = list.reduce((a, b) => a + b.itemSize, 0), keys = new Int32Array(n * size);
  let o = 0;
  for (const a of list) { const s = a.itemSize, k = s === 3 ? 2000 : 1000; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) keys[i * size + o + j] = Math.round(a.array[i * s + j] * k); o += s; }
  let slots = 1024; while (slots < n * 2) slots *= 2;
  const table = new Int32Array(slots).fill(-1), first = [], index = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let h = 17; for (let j = 0; j < size; j++) h = Math.imul(h ^ keys[i * size + j], 0x5bd1e995) ^ (h >>> 15);
    for (h = (h ^ (h >>> 13)) & (slots - 1); ; h = (h + 1) & (slots - 1)) {
      const at = table[h];
      if (at < 0) { table[h] = first.length; index[i] = first.length; first.push(i); break; }
      const was = first[at] * size; let same = true;
      for (let j = 0; j < size; j++) if (keys[was + j] !== keys[i * size + j]) { same = false; break; }
      if (same) { index[i] = at; break; }
    }
  }
  const out = new THREE.BufferGeometry();
  list.forEach((a, k) => { const s = a.itemSize, v = new Float32Array(first.length * s); first.forEach((i, q) => { for (let j = 0; j < s; j++) v[q * s + j] = a.array[i * s + j]; }); out.setAttribute(names[k], new THREE.BufferAttribute(v, s)); });
  out.setIndex(new THREE.BufferAttribute(first.length < 65536 ? new Uint16Array(index) : index, 1));
  return out;
}

// The last step for a finished shape: smaller numbers for the graphics chip, 28 bytes for a corner in place of 44. Directions need
// only a byte each, colour and finish two. Places stay exact: parts that touch must not gape or flicker.
export function slim(g) {
  const { normal, color, finish } = g.attributes, n = g.attributes.position.count;
  if (normal?.array instanceof Float32Array && !normal.isInterleavedBufferAttribute) {
    const a = normal.array, o = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + k])) * 127);
    g.setAttribute('normal', new THREE.BufferAttribute(o, 4, true));
  }
  if (color?.array instanceof Float32Array && color.itemSize === 3) {
    const c = color.array, f = finish?.array, size = f ? 6 : 4, o = new Uint16Array(n * size);
    for (let i = 0; i < c.length; i++) if (c[i] > 1) return g; // brighter than white does not fit
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) o[i * size + k] = Math.round(c[i * 3 + k] * 65535); if (f) for (let k = 0; k < 2; k++) o[i * size + 3 + k] = Math.round(Math.min(1, f[i * 2 + k]) * 65535); }
    const both = new THREE.InterleavedBuffer(o, size);
    g.setAttribute('color', new THREE.InterleavedBufferAttribute(both, 3, 0, true)); if (f) g.setAttribute('finish', new THREE.InterleavedBufferAttribute(both, 2, 3, true));
  }
  return g;
}

export class Shape {
  static low = false; // true while building the simple version of something
  constructor() { this.solid = []; this.lit = []; this.lamps = []; this.now = FINISH.plastic; }
  as(name) { this.now = FINISH[name]; return this; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, gain = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {};
    g.applyMatrix4(new THREE.Matrix4().compose(X.set(x, y, z).clone(), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const c = new THREE.Color(color);
    if (gain) c.multiplyScalar(gain);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), fin = new Float32Array(n * 2);
    const [f0, f1] = this.now, { r, g: gr, b } = c;
    for (let i = 0; i < n; i++) { const k = i * 3; col[k] = r; col[k + 1] = gr; col[k + 2] = b; fin[i * 2] = f0; fin[i * 2 + 1] = f1; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('finish', new THREE.BufferAttribute(fin, 2));
    (gain ? this.lit : this.solid).push(g);
    return this;
  }
  loft(sections, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(loft(sections, Shape.low ? 10 : 20), color, x, y, z, rx, ry, rz); }
  // A strip hugging a lofted body: door gaps, pillars, trim
  band(list, z, width, grow, color) {
    if (Shape.low && width < 0.1) return this;
    const p = [sectionAt(list, z - width / 2), sectionAt(list, z + width / 2)];
    for (const s of p) { s.w += grow; s.a -= grow; s.b += grow; }
    return this.loft(p, color);
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) {
    const least = Math.min(w, h, d);
    return this.add(!Shape.low && least > 0.11 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.06, least * 0.25)) : new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }
  plain(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d, w > 20 && d > 14 ? Math.ceil(w / 9) : 1, 1, d > 14 ? Math.ceil(d / (w > 20 ? 4 : 2.5)) : 1), color, x, y, z, rx, ry, rz); }
  // Glowing box. halo > 0 also gives it a soft shine and a reflection on the wet road.
  lamp(w, h, d, color, x, y, z, gain = 2, halo = 0) {
    if (halo) this.lamps.push({ x, y, z, color: new THREE.Color(color), size: halo });
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, 0, 0, gain);
  }
  // A round headlight, bulging a little to the front
  bulb(r, color, x, y, z, gain = 2, halo = 0) {
    if (halo) this.lamps.push({ x, y, z, color: new THREE.Color(color), size: halo });
    return this.add(new THREE.SphereGeometry(r, Shape.low ? 8 : 22, Shape.low ? 4 : 10).scale(1, 1, 0.32), color, x, y, z, 0, 0, 0, gain);
  }
  rod(r, len, color, x, y, z, rx = 0, ry = 0, rz = 0, n = 10) { return this.add(new THREE.CylinderGeometry(r, r, len, Shape.low ? 6 : n), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(r, Shape.low ? 8 : 20, Shape.low ? 6 : 14); g.scale(sx, sy, sz); g.computeVertexNormals(); return this.add(g, color, x, y, z); }
  // A round limb between two points, thicker at the start
  limb(a, b, r1, r2, color) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), len = p.distanceTo(q);
    const g = new THREE.CylinderGeometry(r2, r1, len, Shape.low ? 5 : r1 > 0.05 ? 10 : 7, 1, r1 <= 0.05);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, q.clone().sub(p).normalize()));
    this.add(g, color, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
    if (Shape.low || r1 <= 0.05) return this; // thin rods do not need round ends
    return this.add(new THREE.SphereGeometry(r1, 10, 6), color, ...a).add(new THREE.SphereGeometry(r2, 10, 6), color, ...b);
  }
  carWheel(r, w, x, z, rim = '#c4c8cf') {
    const s = Math.sign(x) || 1, was = this.now;
    if (Shape.low) { this.as('rubber').rod(r, w, '#101114', x, r, z, 0, 0, Math.PI / 2).as('steel').rod(r * 0.6, w * 1.05, rim, x, r, z, 0, 0, Math.PI / 2); this.now = was; return this; }
    this.as('rubber').add(new THREE.TorusGeometry(r - w * 0.3, w * 0.42, 6, 20).rotateY(Math.PI / 2).scale(1.15, 1, 1), '#101114', x, r, z);
    this.as('steel').rod(r * 0.68, w * 0.7, '#26282d', x, r, z, 0, 0, Math.PI / 2, 16);
    this.as('chrome').add(new THREE.TorusGeometry(r * 0.64, 0.022, 4, 20).rotateY(Math.PI / 2), rim, x + s * w * 0.42, r, z);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; this.plain(0.04, r * 0.62, r * 0.2, rim, x + s * w * 0.4, r + Math.cos(a) * r * 0.33, z + Math.sin(a) * r * 0.33, a); }
    this.rod(r * 0.16, 0.06, rim, x + s * w * 0.42, r, z, 0, 0, Math.PI / 2);
    this.now = was;
    return this;
  }
  carWheels(r, w, x, zs, rim) { for (const z of zs) { this.carWheel(r, w, x, z, rim); this.carWheel(r, w, -x, z, rim); } return this; }
  arches(r, x, zs) { const was = this.now; this.as('rubber'); for (const z of zs) for (const s of [-1, 1]) this.rod(r, 0.2, '#08090b', s * x, r * 0.86, z, 0, 0, Math.PI / 2, 26); this.now = was; return this; }
  bikeWheel(r, w, z) {
    const was = this.now;
    if (Shape.low) { this.as('rubber').rod(r, w, '#0e0f12', 0, r, z, 0, 0, Math.PI / 2); this.now = was; return this; }
    this.as('rubber').add(new THREE.TorusGeometry(r - w * 0.5, w * 0.52, 8, 24).rotateY(Math.PI / 2), '#0e0f12', 0, r, z);
    this.as('steel').add(new THREE.TorusGeometry(r - w * 1.05, 0.02, 5, 24).rotateY(Math.PI / 2).scale(3, 1, 1), '#23252a', 0, r, z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.plain(0.035, r * 0.62, 0.035, '#2c2f35', 0, r + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36, a); }
    this.as('chrome').rod(r * 0.45, 0.012, '#b9bdc4', 0.075, r, z, 0, 0, Math.PI / 2, 22).rod(0.035, 0.24, '#8a8e96', 0, r, z, 0, 0, Math.PI / 2);
    this.now = was;
    return this;
  }
  build(shadow = true) {
    const group = new THREE.Group();
    if (this.solid.length) {
      // What glows goes into the same mesh: one draw call for the whole thing
      for (const g of this.lit) { const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] /= LIT; g.attributes.finish.array.fill(1); }
      const m = new THREE.Mesh(slim(weld(mergeGeometries([...this.solid, ...this.lit]))), surface);
      m.castShadow = shadow;
      m.receiveShadow = true;
      group.add(m);
    }
    if (this.lit.length && !this.solid.length) group.add(new THREE.Mesh(mergeGeometries(this.lit), glow));
    group.userData.lamps = this.lamps;
    for (const f of this.after || []) f(group); // parts with pictures of their own (bikes.js, models.js)
    return group;
  }
}
