// The street: wet-able road, textured buildings, shops, lamps and red-light crossings, in recycled 40 m pieces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUN, SUN0, sunColor, breeze, followRoad, grade, footed, seeThrough, windowed } from './look.js';
import { Sky } from './sky.js';
import { Country, horizon, cliff, SLOPE } from './terrain.js';
import { seaMesh } from './sea.js';
import { weld, Shape, glow, many, slim } from './shape.js';
import { drift, driftBumps, asphalt, asphaltBumps, cloudMap, concrete, concreteBumps, facadeBumps, turf, turfBumps, facades, leaves, shopRect, shops, signRect, SIGN_COUNT, softDot } from './textures.js';
import { seeded, FIRST_LIGHT, ROAD_HALF } from './sim.js';
import { Corners } from './corners.js';
import { Kit } from './street.js';
import { zoneAt, landOf, landWeight, firstLand, FIRST, LANDS, GAP, START } from './lands.js';
import { PLACES, giant } from './places.js';
import { COUNTRIES } from './worlds.js';
import { DIMENSIONS } from './dimensions.js';
import { OCEAN } from './ocean.js';

export const PIECE = 40;
export const REFLECTION = 1; // layer that is only drawn while the road is wet
let plain = false; // simpler shading for weak graphics
const AHEAD = 10;
const VARIANTS = 6;
const SORTS = 4; // different pieces of each land
export const EDGE = ROAD_HALF + 0.6;
const FACE = ROAD_HALF + 4.2;
export const WALLS = ['#e0bb98', '#cf8a6c', '#a9c7bb', '#ecd6a6', '#b4b7c9', '#d6d0c2', '#dba59c', '#97b0c2', '#f0e8d8'];
const CLOTH = ['#8f1f24', '#1f5a72', '#a87410', '#1f6b4a', '#4b1c5e'];
const SODIUM = '#ffb35c';

const HILL = new THREE.Color('#3f6f7a'), side1 = new THREE.Vector3(), up1 = new THREE.Vector3();
let mats;
export const rockMaterial = () => materials().rock;
function materials() {
  if (mats) return mats;
  const f = facades(), sh = shops();
  // Strong graphics: every surface answers to light and surroundings by how rough it is. Weak ones: the same bumps, simpler light.
  const lit = (o, rough, env = 0.4) => (plain ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: rough, metalness: 0, envMapIntensity: env }));
  const bumpy = (t, k) => ({ normalMap: t, normalScale: new THREE.Vector2(k, k) });
  return (mats = {
    front: windowed(lit({ ...bumpy(facadeBumps(), 0.8), map: f.map, emissiveMap: f.emissiveMap, vertexColors: true, emissive: '#ffffff' }, 0.82)),
    shop: lit({ map: sh, emissiveMap: sh, emissive: '#ffffff' }, 0.6),
    wall: footed(lit({ map: concrete(), vertexColors: true, ...bumpy(concreteBumps(), 0.9) }, 0.88)),
    soft: new THREE.MeshLambertMaterial({ map: drift(), vertexColors: true, ...bumpy(driftBumps(), 0.7) }),
    land: new THREE.MeshLambertMaterial({ map: turf(), vertexColors: true, ...bumpy(turfBumps(), 1) }),
    rock: new THREE.MeshLambertMaterial({ map: concrete(), vertexColors: true, ...bumpy(concreteBumps(), 1.6) }),
    leaf: seeThrough(new THREE.MeshLambertMaterial({ map: leaves(), alphaTest: 0.45, side: THREE.DoubleSide }), 0.7),
    frond: seeThrough(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.45),
    pool: new THREE.MeshBasicMaterial({ map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  });
}

// Collects flat pictures (bl, br, tr, tl seen from the front) for one material
class Quads {
  constructor() { this.p = []; this.uv = []; this.c = []; this.n = []; }
  add(corners, [u, v, w, h], color = '#fff', turn = false) {
    const k = new THREE.Color(color), t = turn ? [[u + w, v], [u + w, v + h], [u, v + h], [u, v]] : [[u, v], [u + w, v], [u + w, v + h], [u, v + h]];
    const [a, b, , d] = corners.map((q) => new THREE.Vector3(...q));
    const n = b.sub(a).cross(d.sub(a)).normalize();
    for (const i of [0, 1, 2, 3]) { this.p.push(...corners[i]); this.uv.push(...t[i]); this.c.push(k.r, k.g, k.b); this.n.push(n.x, n.y, n.z); }
  }
  // On a wall that faces the road, from z1 to z2
  wall(side, x, z1, z2, y1, y2, rect, color, turn) {
    const [l, r] = side > 0 ? [z1, z2] : [z2, z1];
    this.add([[x, y1, l], [x, y1, r], [x, y2, r], [x, y2, l]], rect, color, turn);
  }
  // On a wall that faces the rider
  end(x1, x2, z, y1, y2, rect, color, turn) { this.add([[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]], rect, color, turn); }
  flat(x, z, w, l, color) { this.add([[x - w / 2, 0.045, z + l / 2], [x + w / 2, 0.045, z + l / 2], [x + w / 2, 0.045, z - l / 2], [x - w / 2, 0.045, z - l / 2]], [0, 0, 1, 1], color); }
  mesh(mat) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    for (const [k, v, s] of [['position', this.p, 3], ['uv', this.uv, 2], ['color', this.c, 3], ['normal', this.n, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    const n = this.p.length / 12; // four corners each
    g.setIndex(Array.from({ length: n * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 0, 2, 3][i % 6]));
    return new THREE.Mesh(g, mat);
  }
}

// Everything that belongs to one 40 m piece, by material
export class Block {
  constructor(seed) {
    this.r = seeded(seed);
    this.wallS = new Shape().as('stone'); // concrete, gets world-size texture
    this.soft = new Shape().as('stone'); this.land = new Shape().as('stone'); // grass, sand and earth
    this.s = new Shape(); // small objects
    this.tiny = new Shape(); // people and such, only drawn nearby
    this.front = new Quads(); this.shop = new Quads(); this.pool = new Quads(); this.leaf = new Quads(); this.frond = new Quads();
  }
  pick(l) { return l[Math.floor(this.r() * l.length)]; }

  building(side, z, w, { ends = true } = {}) {
    const { r, wallS: c, s } = this;
    const style = Math.floor(r() * 4), floors = style === 1 ? 5 + Math.floor(r() * 7) : 2 + Math.floor(r() * r() * 7);
    const base = 4.2, h = base + floors * 3.2, tint = style === 1 ? '#c8d2dc' : this.pick(WALLS), depth = 13, cx = side * (FACE + depth / 2 + 0.05);
    c.plain(depth, h, w, tint, cx, h / 2, z);
    const z1 = z - w / 2, z2 = z + w / 2, x = side * FACE;
    const rect = (from, n) => [(style % 2) * 0.5, 1 - (Math.floor(style / 2) + 1) * 0.5 + (from % 4) * 0.125, 0.5, 0.125 * n];
    for (let f = 0; f < floors; f += 4) {
      const n = Math.min(4, floors - f), y = base + f * 3.2;
      this.front.wall(side, x, z1, z2, y, y + n * 3.2, rect(0, n), tint);
      if (ends) for (const [zz, on] of [[z2 + 0.03, true]]) if (on) this.front.end(Math.min(x, x + side * depth), Math.max(x, x + side * depth), zz, y, y + n * 3.2, rect(0, n), tint);
    }
    // Relief: ledges, parapet, columns, balconies, air conditioners, pipes
    c.plain(0.5, 0.3, w, '#8d887e', x - side * 0.2, base - 0.05, z).plain(0.7, 0.24, w + 0.05, '#9a948a', x - side * 0.25, h + 0.02, z).plain(0.25, 0.9, w, tint, x + side * 0.15, h + 0.45, z);
    if (style !== 1) for (let f = 1; f < floors; f++) c.plain(0.16, 0.14, w, '#9a948a', x - side * 0.08, base + f * 3.2, z);
    for (const zz of [z1 + 0.22, z2 - 0.22]) c.plain(0.5, base, 0.44, '#8f8a80', x - side * 0.12, base / 2, zz);
    const bay = w / 4;
    for (let f = 0; f < floors; f++) for (let b = 0; b < 4; b++) {
      const zz = z1 + (b + 0.5) * bay, y = base + f * 3.2;
      if (style === 0 && (b + f) % 3 === 0 && f < 5) {
        c.plain(1.0, 0.13, bay * 0.86, '#a39d92', x - side * 0.5, y + 0.28, zz);
        s.as('steel').plain(0.03, 0.05, bay * 0.86, '#1c1d20', x - side * 0.98, y + 1.25, zz);
        for (let i = 0; i <= 8; i++) s.plain(0.02, 0.95, 0.02, '#1c1d20', x - side * 0.98, y + 0.8, zz + (i / 8 - 0.5) * bay * 0.84);
        if (r() < 0.6) for (let i = 0; i < 3; i++) s.as('cloth').plain(0.03, 0.6, 0.42, this.pick([...CLOTH, '#c9c5ba', '#5f86a8']), x - side * 0.85, y + 1.55, zz + (i - 1) * 0.55);
      } else if (style !== 1 && r() < 0.3 && f < 6) {
        s.as('plastic').plain(0.5, 0.46, 0.72, '#b4b3ac', x - side * 0.25, y + 0.5, zz + bay * 0.2).as('steel').rod(0.17, 0.02, '#3b3d40', x - side * 0.51, y + 0.5, zz + bay * 0.2, 0, 0, Math.PI / 2, 14);
      }
    }
    s.as('steel').rod(0.06, h - 0.4, '#6b6a66', x - side * 0.1, h / 2, z1 + 0.55, 0, 0, 0, 7);
    // Shop floor
    const n = w > 9.5 ? 2 : 1, sw = (w - 0.9) / n;
    for (let i = 0; i < n; i++) {
      const a = z1 + 0.45 + i * sw, k = Math.floor(r() * 8);
      this.shop.wall(side, x - side * 0.03, a + 0.1, a + sw - 0.1, 0.2, 3.05, shopRect(k));
      const sg = Math.floor(r() * SIGN_COUNT);
      s.as('steel').plain(0.2, 1.0, sw - 0.3, '#1c1c1f', x - side * 0.18, 3.62, a + sw / 2);
      this.shop.wall(side, x - side * 0.29, a + 0.25, a + sw - 0.25, 3.18, 4.06, signRect(sg));
      if (k !== 2 && k !== 7) this.pool.flat(side * (EDGE + 1.7), a + sw / 2, 5.6, sw * 1.35, '#4d351c');
      if (r() < 0.62) {
        const col = this.pick(CLOTH);
        for (let j = 0; j < 7; j++) s.as('cloth').plain(1.55, 0.03, (sw - 0.3) / 7, j % 2 ? '#c9c2b2' : col, x - side * 0.78, 2.98, a + 0.15 + (j + 0.5) * (sw - 0.3) / 7, 0, 0, side * 0.26);
      }
    }
    // A sign hanging over the sidewalk, readable for the rider
    if (r() < 0.7) {
      const sg = Math.floor(r() * SIGN_COUNT), tall = r() < 0.5, y = 5.2 + r() * 2.4, zz = z + (r() - 0.5) * (w - 2);
      const [sw2, sh] = tall ? [0.95, 3.6] : [2.5, 0.72], x0 = x - side * 0.35, [l, rr] = side > 0 ? [x0 - sw2, x0] : [x0, x0 + sw2];
      s.as('steel').plain(sw2 + 0.1, sh + 0.1, 0.24, '#17171a', (l + rr) / 2, y + sh / 2, zz);
      this.shop.end(l, rr, zz + 0.13, y, y + sh, signRect(sg), '#fff', tall);
      s.lamps.push({ x: (l + rr) / 2, y: y + sh / 2, z: zz + 0.4, color: new THREE.Color(this.pick(['#ff8a5c', '#ffd08a', '#7ab8ff', '#ff7ac0'])).multiplyScalar(0.28), size: 6 });
    }
    if (r() < 0.6) { s.as('steel').rod(0.85, 1.6, '#4f6f86', cx, h + 1.5, z, 0, 0, 0, 16); for (const q of [-0.5, 0.5]) s.rod(0.05, 0.8, '#3a3a3c', cx + q, h + 0.4, z, 0, 0, 0, 6); }
    if (r() < 0.5) s.as('steel').rod(0.03, 4, '#2a2a2c', cx - side * 3, h + 2, z + 1, 0, 0, 0, 5);
  }

  lamppost(side, z) {
    const x = side * (EDGE + 0.7), hx = x - side * 2.3, s = this.s.as('steel');
    s.limb([x, 0, z], [x, 7.9, z], 0.13, 0.08, '#4b4c4e').limb([x, 7.9, z], [hx, 8.5, z], 0.07, 0.05, '#4b4c4e').box(0.75, 0.12, 0.3, '#33353a', hx, 8.48, z);
    s.lamp(0.6, 0.06, 0.22, SODIUM, hx, 8.4, z, 7, 5.5);
    this.pool.flat(hx, z, 13, 17, '#8f5a22');
    // Utility pole with transformers and a mess of cables
    const p = z + 1.2, px = side * (EDGE + 1.05);
    s.as('stone').limb([px, 0, p], [px, 9.6, p], 0.17, 0.12, '#77716a').as('steel').plain(1.9, 0.1, 0.12, '#5a4a3a', px, 8.9, p).plain(1.5, 0.1, 0.12, '#5a4a3a', px, 7.9, p);
    s.rod(0.27, 0.85, '#7f8380', px + side * 0.42, 7.1, p, 0, 0, 0, 14).rod(0.27, 0.85, '#7f8380', px - side * 0.42, 7.1, p, 0, 0, 0, 14).box(0.4, 0.55, 0.25, '#6c6f6c', px, 5.2, p + 0.2);
    s.as('rubber');
    for (let k = 0; k < 9; k++) {
      const y0 = [8.98, 8.98, 8.98, 7.98, 7.98, 6.3, 6.2, 6.0, 5.9][k], ox = [-0.85, 0, 0.85, -0.65, 0.65, 0.16, -0.16, 0.2, -0.1][k], sag = 0.7 + (k % 4) * 0.3;
      const at = (t) => y0 - Math.sin(t * Math.PI) * sag;
      for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7, dy = at(b) - at(a), dz = PIECE / 7, th = k > 4 ? 0.055 : 0.03; s.plain(th, th, Math.hypot(dy, dz), '#0c0c0e', px + ox, (at(a) + at(b)) / 2, p + ((a + b) / 2) * PIECE, -Math.atan2(dy, dz)); }
    }
    s.add(new THREE.TorusGeometry(0.34, 0.035, 5, 16), '#0c0c0e', px, 6.0, p + 0.3);
  }

  tree(x, z) {
    const { r } = this, h = 3.2 + r();
    this.s.as('leather').limb([x, 0, z], [x + 0.15, h, z], 0.15, 0.09, '#4a3a2b').limb([x + 0.1, h * 0.7, z], [x - 0.8, h + 0.7, z + 0.4], 0.07, 0.03, '#4a3a2b').limb([x + 0.1, h * 0.75, z], [x + 0.9, h + 0.8, z - 0.3], 0.07, 0.03, '#4a3a2b');
    this.wallS.plain(1.3, 0.25, 1.3, '#7e776c', x, 0.3, z);
    for (let i = 0; i < 30; i++) {
      const a = r() * 6.28, b = Math.acos(r() * 1.6 - 0.75), d = 0.75 + r() * 0.75, p = new THREE.Vector3(x + Math.sin(b) * Math.cos(a) * d * 1.25, h + 0.7 + Math.cos(b) * d, z + Math.sin(b) * Math.sin(a) * d * 1.25);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.6, (r() - 0.5) * 2.4, r() * 6)), k = 0.75 + r() * 0.35;
      this.leaf.add([[-k, -k, 0], [k, -k, 0], [k, k, 0], [-k, k, 0]].map((v) => new THREE.Vector3(...v).applyQuaternion(q).add(p).toArray()), [0, 0, 1, 1]);
    }
  }

  person(x, z, turn) {
    const { tiny: s, r } = this, shirt = this.pick(['#c9c5ba', '#8f1f24', '#1f4f86', '#d3a21c', '#24262b', '#3f7a58']), skin = '#8a5b3d', legs = this.pick(['#22304a', '#2a2a2d', '#6f6552']);
    const c = Math.cos(turn), n = Math.sin(turn), at = (a, y, b) => [x + a * c + b * n, 0.22 + y, z - a * n + b * c], up = r() < 0.4;
    s.as('cloth').limb(at(0, 1.0, 0), at(0, 1.36, 0), 0.15, 0.17, shirt);
    for (const k of [-1, 1]) {
      s.limb(at(k * 0.09, 0.92, 0), at(k * 0.12, 0.06, k * 0.08), 0.085, 0.055, legs);
      s.as('leather').limb(at(k * 0.22, 1.38, 0), up && k > 0 ? at(0.34, 1.62, 0.2) : at(k * 0.27, 0.95, 0.06), 0.05, 0.038, skin).as('cloth');
    }
    s.as('leather').add(new THREE.SphereGeometry(0.115, 14, 10).scale(0.9, 1.15, 1), skin, ...at(0, 1.62, 0)).add(new THREE.SphereGeometry(0.122, 14, 8, 0, 6.3, 0, 1.5).scale(0.92, 1.12, 1.04), '#14100d', ...at(0, 1.64, -0.015));
  }

  clutter(side) {
    const { s, r } = this;
    for (let i = 0; i < 3; i++) this.person(side * (EDGE + 1.6 + r() * 1.5), (r() - 0.5) * 36, r() * 6.28);
    const x = side * (EDGE + 2.9), z = (r() - 0.5) * 24;
    if (r() < 0.6) { // food cart with an umbrella
      s.as('steel').box(1.0, 0.8, 1.6, '#a9adb2', x, 0.85, z).as('paint').box(1.04, 0.3, 1.64, this.pick(CLOTH), x, 0.7, z).as('steel').rod(0.03, 1.6, '#c9ccd1', x, 2, z, 0, 0, 0, 6);
      s.as('cloth').add(new THREE.ConeGeometry(1.25, 0.5, 8), this.pick(CLOTH), x, 2.75, z).lamp(0.1, 0.12, 0.1, '#fff0c8', x, 2.3, z + 0.3, 6, 1.6);
      this.person(x + side * 0.1, z + 1.2, side * 1.5);
    }
    s.as('rubber');
    for (let i = 0; i < 4; i++) s.add(new THREE.SphereGeometry(0.28 + r() * 0.12, 10, 7).scale(1, 0.8, 1), '#0d0d0f', side * (EDGE + 0.9 + r() * 0.5), 0.42, -9 + r() * 2);
  }

  marks(a, b) {
    const c = this.wallS;
    const mid = (a + b) / 2, len = b - a;
    for (let z = a + 2.5; z < b; z += 8) for (const x of [-4, 4]) c.plain(0.14, 0.012, 3.2, '#b9b6ae', x, 0.016, z);
  }
  sidewalk(side, z, len) {
    const c = this.wallS;
    c.plain(4.0, 0.22, len, '#8b867c', side * (EDGE + 2.15), 0.11, z);
    for (let k = 0; k < len; k += 2) c.plain(0.32, 0.26, 1.98, Math.round((z + k) / 2) % 2 ? '#c9a21c' : '#26262a', side * (EDGE + 0.05), 0.13, z - len / 2 + k + 1);
  }

  // Coconut palm: ringed trunk and drooping fronds
  palm(x, z) {
    const { r, s } = this, h = 6 + r() * 3.5, tx = (r() - 0.5) * 1.6;
    s.as('leather').limb([x, 0, z], [x + tx * 0.35, h * 0.5, z], 0.2, 0.14, '#7a6a55').limb([x + tx * 0.35, h * 0.5, z], [x + tx, h, z], 0.14, 0.1, '#7a6a55').as('cloth');
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * 6.28 + r() * 0.4, up = 0.5 + r() * 0.5, L = 2.7 + r() * 0.6, p = (t) => [x + tx + Math.cos(a) * L * t, h + Math.sin(t * 2.6) * up - t * t * 1.9, z + Math.sin(a) * L * t];
      for (let k = 0; k < 4; k++) {
        const [q, w] = [p(k / 4), p((k + 1) / 4)], half = [0.16, 0.42, 0.44, 0.26, 0.03], nx = -Math.sin(a), nz = Math.cos(a);
        for (const side of [-1, 1]) this.frond.add([q, [q[0] + nx * half[k] * side, q[1] - half[k] * 0.5, q[2] + nz * half[k] * side], [w[0] + nx * half[k + 1] * side, w[1] - half[k + 1] * 0.5, w[2] + nz * half[k + 1] * side], w], [0, k / 4, 1, 0.25], ['#6f9440', '#5d8436', '#7da04a'][i % 3]);
      }
    }
  }

  guardrail(side) {
    const { s } = this, x = side * (EDGE + 0.75);
    s.as('steel');
    for (const [y, d] of [[0.72, 0.05], [0.6, 0.0], [0.48, 0.05]]) s.plain(0.04, 0.12, PIECE, '#b8bdc2', x - side * d, y, 0);
    for (let z = -19; z < 20; z += 4) { s.plain(0.12, 0.8, 0.14, '#8d9297', x + side * 0.08, 0.4, z); s.plain(0.02, 0.07, 0.07, z % 8 ? '#d8a50f' : '#c22a10', x - side * 0.08, 0.6, z); }
  }

  build() {
    const m = materials(), solid = new THREE.Group(), out = new THREE.Group();
    // World-size texture coordinates for concrete and ground
    const sized = (list, size) => {
    const g = mergeGeometries(list), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const [a, b] = ax > 0.6 ? [p.getZ(i), p.getY(i)] : ay > 0.6 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
      uv[i * 2] = a / size; uv[i * 2 + 1] = b / size;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.deleteAttribute('finish');
    return slim(weld(g));
    };
    const walls = this.wallS.solid.length && new THREE.Mesh(sized(this.wallS.solid, 5), m.wall);
    if (walls) { walls.castShadow = true; solid.add(walls); } // walls, not the pictures on them
    const land = this.land.solid.length && new THREE.Mesh(sized(this.land.solid, 10), m.land); // 10 m divides the length of a piece: no seams
    if (land) { land.receiveShadow = true; out.add(land); }
    if (this.soft.solid.length) { const soft = new THREE.Mesh(sized(this.soft.solid, 10), m.soft); soft.receiveShadow = true; out.add(soft); }
    for (const o of this.extra || []) out.add(o);
    for (const q of [this.front.mesh(m.front), this.shop.mesh(m.shop)]) if (q) solid.add(q);
    solid.traverse((o) => { if (o.isMesh && o.material !== glow) o.receiveShadow = true; });
    const refl = solid.clone();
    refl.scale.y = -1;
    refl.traverse((o) => o.layers.set(REFLECTION));
    const people = this.tiny.build(false), props = this.s.build(false).children, leaf = this.leaf.mesh(m.leaf);
    for (const o of [...props, ...people.children]) { o.receiveShadow = false; o.castShadow = o.material !== glow; }
    people.name = 'near';
    out.add(solid, refl, people, ...props);
    const frond = this.frond.mesh(m.frond);
    for (const q of [frond, leaf]) if (q) { q.castShadow = true; out.add(q); }
    const pool = this.pool.mesh(m.pool);
    if (pool) { pool.renderOrder = 1; out.add(pool); }
    out.userData.lamps = this.s.lamps;
    return out;
  }
}

function streetPiece(seed) {
  const b = new Block(seed * 977 + 5), { r } = b;
  for (const side of [-1, 1]) {
    b.sidewalk(side, 0, PIECE);
    let z = -PIECE / 2;
    while (z < PIECE / 2 - 1) {
      let w = 8 + r() * 5;
      if (PIECE / 2 - z - w < 7) w = PIECE / 2 - z;
      b.building(side, z + w / 2, w - 0.06);
      z += w;
    }
    b.lamppost(side, 0);
    if (r() < 0.75) b.tree(side * (EDGE + 2.4), 8 + r() * 8);
    b.clutter(side);
  }
  // Fiesta flags across the street
  for (const z of seed % 2 ? [-11, 7] : [-3]) {
    const y = 7.4 + r() * 1.2, at = (t) => y - Math.sin(t * Math.PI) * 1.3, W = FACE * 2;
    for (let i = 0; i < 26; i++) {
      const t0 = i / 26, t1 = (i + 1) / 26, x0 = (t0 - 0.5) * W, x1 = (t1 - 0.5) * W, dy = at(t1) - at(t0);
      b.s.as('cloth').plain(Math.hypot(x1 - x0, dy), 0.02, 0.02, '#e8e2d4', (x0 + x1) / 2, (at(t0) + at(t1)) / 2, z, 0, 0, Math.atan2(dy, x1 - x0));
      const tip = [(x0 + x1) / 2, at((t0 + t1) / 2) - 0.72, z + 0.12];
      b.frond.add([[x0 + 0.1, at(t0), z], [x1 - 0.1, at(t1), z], tip, tip], [0, 0, 1, 1], ['#c8372b', '#e3b23c', '#2f7fa8', '#efe6d2', '#3f8f5b'][i % 5]);
    }
  }
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}

// Open highway: verge, guardrails, palms, fields and the odd billboard
function openPiece(seed) {
  const b = new Block(seed * 613 + 11), { r, wallS: c, s } = b;
  for (const side of [-1, 1]) {
    b.land.plain(1.5, 0.04, PIECE, '#d8c4a0', side * (EDGE + 0.75), 0, 0).plain(46, 0.04, PIECE, '#a9c862', side * (EDGE + 24.5), 0, 0).plain(60, 0.04, PIECE, '#a4c25e', side * (EDGE + 77), 0, 0);
    b.guardrail(side);
    for (let i = 0; i < 4; i++) { const x = side * (EDGE + 3.5 + r() * 9), z = -17 + i * 9.5 + r() * 5; r() < 0.55 ? b.palm(x, z) : b.tree(x, z); }
    for (let i = 0; i < 3; i++) b.tree(side * (EDGE + 16 + r() * 22), (r() - 0.5) * 38);
    if (seed % 2 === (side > 0 ? 0 : 1)) { // billboard
      const x = side * (EDGE + 7.5), z = (r() - 0.5) * 16, sg = Math.floor(r() * SIGN_COUNT);
      s.as('steel');
      for (const q of [-2.6, 2.6]) s.limb([x + q, 0, z], [x + q, 6, z], 0.14, 0.14, '#6d7176');
      s.plain(8.4, 2.5, 0.25, '#3a3d42', x, 7, z);
      b.shop.end(x - 4.1, x + 4.1, z + 0.14, 5.85, 8.15, signRect(sg));
    } else { // a small house in the field
      const x = side * (EDGE + 19), z = (r() - 0.5) * 20, w = b.pick(WALLS);
      c.plain(6, 3, 7, w, x, 1.5, z).plain(3.9, 0.14, 7.8, '#a34a34', x - 1.7, 3.6, z, 0, 0, 0.42).plain(3.9, 0.14, 7.8, '#a34a34', x + 1.7, 3.6, z, 0, 0, -0.42);
      s.as('plastic').plain(0.06, 2, 1, '#4a3526', x - side * 3.02, 1, z).plain(0.06, 1, 1.3, '#26323d', x - side * 3.02, 1.7, z - 2.2).plain(1.3, 1, 0.06, '#26323d', x, 1.7, z + 3.52);
    }
  }
  // A big tree on the sunny side now and then, for shade on the road
  if (seed % 2) giant(b, EDGE + 4.2, (r() - 0.5) * 20, 8.5 + r() * 1.5, -3); else giant(b, -(EDGE + 4.6), (r() - 0.5) * 20, 8 + r(), 2.4);
  // Power line on one side
  for (const y of [7.8, 7.5, 7.2]) for (let i = 0; i < 6; i++) { const at = (t) => y - Math.sin(t * Math.PI) * 0.8, a = i / 6, e = (i + 1) / 6, dy = at(e) - at(a), dz = PIECE / 6; s.as('rubber').plain(0.03, 0.03, Math.hypot(dy, dz), '#202124', EDGE + 2.6, (at(a) + at(e)) / 2, (a + e) / 2 * PIECE - 20, -Math.atan2(dy, dz)); }
  s.as('stone').limb([EDGE + 2.6, 0, -20], [EDGE + 2.6, 8.4, -20], 0.17, 0.12, '#8a847b').as('steel').plain(1.5, 0.1, 0.1, '#5a4a3a', EDGE + 2.6, 7.6, -20);
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}

// Seaside: water on the left, sand, umbrellas, boats with outriggers
function seaPiece(seed) {
  const b = new Block(seed * 331 + 5), { r, wallS: c, s } = b;
  b.land.plain(12, 0.04, PIECE, '#ffeab8', -(EDGE + 6), 0, 0).plain(60, 0.04, PIECE, '#a9c862', EDGE + 31.5, 0, 0).plain(1.5, 0.05, PIECE, '#fbe3b0', EDGE + 0.75, 0.01, 0);
  b.extra = [seaMesh(EDGE + 8, PIECE)];
  b.guardrail(1); b.guardrail(-1);
  for (let i = 0; i < 3; i++) b.palm(EDGE + 3.5 + r() * 9, -15 + i * 13 + r() * 5);
  for (let i = 0; i < 2; i++) b.palm(-(EDGE + 3 + r() * 4), -14 + i * 20 + r() * 6);
  for (let i = 0; i < 3; i++) { // umbrellas and towels
    const x = -(EDGE + 3 + r() * 4.5), z = -15 + i * 13 + r() * 6, col = b.pick(['#d8342c', '#2f7fc4', '#e8b21f', '#2f9f6a']);
    s.as('steel').limb([x, 0, z], [x, 2.1, z], 0.03, 0.03, '#e8e4da').as('cloth').add(new THREE.ConeGeometry(1.35, 0.55, 8), col, x, 2.2, z).add(new THREE.ConeGeometry(1.0, 0.42, 8), '#f4efe2', x, 2.32, z);
    s.plain(0.8, 0.03, 1.8, b.pick(['#e87a5c', '#5fb0c9', '#f0d060']), x + 1.3, 0.06, z);
  }
  { const x = -(EDGE + 16 + r() * 22), z = (r() - 0.5) * 26, col = b.pick(['#e9e4d6', '#2f7fc4', '#d8342c']); // banca
    s.as('paint').loft([{ z: -3.4, w: 0.08, a: 0.7, b: 1.0 }, { z: -2.4, w: 0.42, a: 0.15, b: 0.8 }, { z: 2.2, w: 0.45, a: 0.12, b: 0.75 }, { z: 3.2, w: 0.1, a: 0.6, b: 0.95 }], col, x, 0, z);
    for (const k of [-1, 1]) { s.as('leather').limb([x + k * 2.2, 0.25, z - 2.6], [x + k * 2.2, 0.25, z + 2.6], 0.06, 0.06, '#c9a46a'); for (const q of [-1.3, 1.3]) s.limb([x, 0.8, z + q], [x + k * 2.2, 0.28, z + q], 0.04, 0.04, '#c9a46a'); }
    s.as('cloth').plain(1.1, 0.05, 2.4, '#3f9f8f', x, 1.75, z); for (const q of [-1, 1]) s.limb([x - 0.4, 0.7, z + q], [x - 0.4, 1.75, z + q], 0.025, 0.025, '#c9a46a').limb([x + 0.4, 0.7, z + q], [x + 0.4, 1.75, z + q], 0.025, 0.025, '#c9a46a'); }
  if (seed % 2) { const x = EDGE + 12, z = 2; c.plain(7, 2.9, 6, b.pick(WALLS), x, 1.45, z); s.as('cloth').add(new THREE.ConeGeometry(6, 2.2, 4).rotateY(Math.PI / 4), '#a87f45', x, 4.0, z); b.shop.end(x - 3.2, x + 3.2, z + 3.05, 1.9, 2.8, signRect(Math.floor(r() * SIGN_COUNT))); }
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}

// Mountain road: a rock wall on the right, a deep valley on the left
function mountainPiece(seed) {
  const b = new Block(seed * 977 + 3), { r, wallS: c, s } = b;
  b.land.plain(3.4, 0.04, PIECE, '#c9b08c', EDGE + 1.7, 0, 0).plain(1.6, 0.04, PIECE, '#c9b08c', -(EDGE + 0.8), 0, 0).plain(70, 0.04, PIECE, '#86b055', -(EDGE + 36.5), 0, 0);
  b.guardrail(-1);
  // An eroded rock wall, and stones that came down from it
  const rock = ['#8d7a66', '#7d6d5d', '#998670', '#6f6256'], wall = new THREE.Mesh(cliff(seed), materials().rock);
  wall.position.x = EDGE + 2.6; wall.castShadow = wall.receiveShadow = true;
  b.extra = [wall];
  s.as('stone');
  for (let i = 0; i < 9; i++) {
    const z = -18 + i * 4.5;
    if (i % 2 === 0) s.add(new THREE.DodecahedronGeometry(0.5 + r() * 0.5, 0), rock[(i + 2) % 4], EDGE + 1.6 + r() * 0.6, 0.25, z + 2, r() * 3, r() * 3, 0);
  }
  for (let i = 0; i < 4; i++) { const x = 8 + r() * 9; pine(b, EDGE + 2.6 + x, SLOPE(x) - 1.6, -16 + i * 10 + r() * 4, 5 + r() * 3); }
  for (let i = 0; i < 7; i++) pine(b, -(EDGE + 3.5 + r() * 24), 0, -18 + i * 5.6 + r() * 3, 6 + r() * 5);
  for (const z of [-10, 10]) { s.as('steel').limb([EDGE + 1.1, 0, z], [EDGE + 1.1, 1.5, z], 0.05, 0.05, '#6d7176').as('paint').plain(1.0, 0.8, 0.06, '#e2b714', EDGE + 1.1, 1.9, z).plain(0.5, 0.16, 0.08, '#15161a', EDGE + 1.1, 1.8, z + 0.01, 0, 0, 0.6).plain(0.5, 0.16, 0.08, '#15161a', EDGE + 1.1, 2.02, z + 0.01, 0, 0, -0.6); }
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}
export function pine(b, x, y, z, h) {
  b.s.as('leather').limb([x, y, z], [x, y + h * 0.4, z], 0.17, 0.12, '#5c432c').as('cloth');
  for (let i = 0; i < 4; i++) b.s.add(new THREE.ConeGeometry(h * (0.3 - i * 0.055), h * 0.36, 7), ['#2f5f38', '#37703f', '#3f7d47', '#4b8c50'][i], x, y + h * (0.32 + i * 0.19), z, 0, i, 0);
}

// The secret base: double fence, watch towers, hangars, bunkers and rockets on their launchers
function basePiece(seed) {
  const b = new Block(seed * 149 + 21), { r, wallS: c, s } = b, olive = '#5d6440', dark = '#3b402b';
  for (const side of [-1, 1]) {
    c.plain(1.6, 0.05, PIECE, '#8d8a7e', side * (EDGE + 0.8), 0, 0);
    b.land.plain(75, 0.04, PIECE, '#dcc692', side * (EDGE + 39), 0, 0);
    // Fence with rolled wire on top
    const x = side * (EDGE + 2.2);
    for (let z = -19; z < 20; z += 2.5) s.as('steel').limb([x, 0, z], [x, 2.9, z], 0.045, 0.045, '#9a9da2').limb([x, 2.9, z], [x - side * 0.5, 3.4, z], 0.035, 0.035, '#9a9da2');
    for (const y of [0.3, 0.9, 1.5, 2.1, 2.7]) s.plain(0.03, 0.035, PIECE, '#b9bcc2', x, y, 0);
    for (let z = -19.5; z < 20; z += 0.85) s.add(new THREE.TorusGeometry(0.34, 0.018, 4, 12).rotateY(0.4), '#c9ccd2', x - side * 0.3, 3.35, z);
    s.as('paint').plain(0.05, 0.9, 2.2, '#c4201a', x - side * 0.08, 1.6, seed * 3 - 8).plain(0.06, 0.16, 1.7, '#f2efe6', x - side * 0.09, 1.75, seed * 3 - 8).plain(0.06, 0.16, 1.2, '#f2efe6', x - side * 0.09, 1.45, seed * 3 - 8);
  }
  if (seed % 2) {
    const side = seed === 1 ? 1 : -1, x = side * (EDGE + 5), z = -9; // tower
    s.as('steel'); for (const i of [-1, 1]) for (const k of [-1, 1]) s.limb([x + i * 1.2, 0, z + k * 1.2], [x + i * 0.9, 7, z + k * 0.9], 0.1, 0.08, dark);
    s.as('army').plain(2.8, 0.2, 2.8, dark, x, 7, z).plain(2.8, 1.0, 0.1, olive, x, 7.6, z + 1.35).plain(2.8, 1.0, 0.1, olive, x, 7.6, z - 1.35).plain(0.1, 1.0, 2.8, olive, x + 1.35, 7.6, z).plain(0.1, 1.0, 2.8, olive, x - 1.35, 7.6, z).add(new THREE.ConeGeometry(2.3, 1, 4).rotateY(Math.PI / 4), dark, x, 9.9, z);
    for (const i of [-1, 1]) for (const k of [-1, 1]) s.limb([x + i * 1.2, 8, z + k * 1.2], [x + i * 1.2, 9.5, z + k * 1.2], 0.05, 0.05, dark);
    s.lamp(0.5, 0.4, 0.4, '#fff1cf', x - side * 1.3, 8.4, z + 1.2, 6, 3);
    for (const q of [6, 13]) { const X = -side * (EDGE + 9); // rockets on launchers
      s.as('army').plain(2.4, 0.7, 6, olive, X, 1.0, q - 1); for (let w = -2; w <= 2; w++) for (const k of [-1, 1]) s.as('rubber').rod(0.5, 0.4, '#17181a', X + k * 1.15, 0.5, q - 1 + w * 1.2, 0, 0, Math.PI / 2, 10);
      s.as('paint').rod(0.5, 7.5, '#d9d6c8', X, 4.2, q - 1, 0.35, 0, 0, 12).add(new THREE.ConeGeometry(0.5, 1.5, 12), '#c4201a', X, 4.2 + 4.5 * Math.cos(0.35), q - 1 + 4.5 * Math.sin(0.35), 0.35, 0, 0); }
  } else {
    const side = seed === 2 ? 1 : -1, x = side * (EDGE + 16); // hangar with an aircraft that does not exist
    s.as('steel').add(new THREE.CylinderGeometry(9, 9, 22, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0).rotateY(Math.PI / 2), '#7d8468', x, 0, -4).as('stone');
    c.plain(18, 0.4, 0.5, '#c9a21c', x, 0.2, 7.2);
    s.as('paint').add(new THREE.SphereGeometry(3.6, 24, 12).scale(1, 0.22, 1), '#aab2b8', x, 2.2, 4).add(new THREE.SphereGeometry(1.4, 18, 10).scale(1, 0.7, 1), '#5fd0c0', x, 2.8, 4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; s.lamp(0.25, 0.14, 0.25, '#8dff6a', x + Math.cos(a) * 3.1, 2.0, 4 + Math.sin(a) * 3.1, 5, 1.6); }
    for (const z of [-13, 0, 13]) { const X = -side * (EDGE + 7); c.plain(5, 1.8, 5, '#8f8c7c', X, 0.9, z).plain(5.6, 0.4, 5.6, '#7d7a6c', X, 2, z); s.plain(3, 0.35, 5.05, '#15161a', X, 1.3, z); }
    s.as('army'); for (let i = 0; i < 6; i++) s.box(1.2, 0.9, 1.2, i % 2 ? olive : dark, -side * (EDGE + 4), 0.45 + (i % 3 === 2 ? 0.9 : 0), -8 + i * 1.3);
  }
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}

function crossing() {
  const b = new Block(4242), { wallS: c, s, r } = b;
  b.marks(-PIECE / 2, -13);
  b.marks(13, PIECE / 2);
  for (const z of [-10, 10]) for (let x = -7.4; x < 8; x += 1.35) c.plain(0.7, 0.012, 2.8, '#bdbab2', x, 0.016, z);
  c.plain(8, 0.012, 0.5, '#bdbab2', 4, 0.016, 12.4).plain(8, 0.012, 0.5, '#bdbab2', -4, 0.016, -12.4);
  for (const side of [-1, 1]) {
    c.plain(90, 0.03, 15.2, '#4b4a49', side * (EDGE + 45), 0, 0);
    for (let x = 14; x < 90; x += 7) c.plain(3, 0.012, 0.14, '#b9b6ae', side * x, 0.024, 0);
    for (const dir of [-1, 1]) {
      const z = dir * 13.8;
      b.sidewalk(side, z, 12.4);
      b.building(side, z, 12.3, { ends: true });
      // Side street walls
      for (let i = 0; i < 4; i++) {
        const w = 13, x = side * (FACE + 13.2 + w * (i + 0.5)), h = 7.5 + Math.floor(r() * 4) * 3.2, zz = dir * 8.4, style = Math.floor(r() * 4);
        c.plain(w, h, 0.6, b.pick(WALLS), x, h / 2, zz + dir * 0.4);
        if (dir < 0) { b.front.end(x - w / 2, x + w / 2, zz + 0.02, 4.2, 4.2 + 3.2, [(style % 2) * 0.5, 1 - (Math.floor(style / 2) + 1) * 0.5, 0.5, 0.125], b.pick(WALLS)); b.shop.end(x - 4, x + 4, zz + 0.04, 0.2, 3.1, shopRect(i)); b.shop.end(x - 3.4, x + 3.4, zz + 0.05, 3.2, 4.05, signRect(Math.floor(r() * SIGN_COUNT))); }
        b.pool.flat(x, dir * 5, 12, 9, '#6b4419');
      }
    }
  }
  // Signal gantries: one for each direction, always red
  for (const [side, z, face] of [[1, -9, 1], [-1, 9, -1]]) {
    s.as('steel').limb([side * (EDGE + 0.6), 0, z], [side * (EDGE + 0.6), 7, z], 0.17, 0.11, '#4b4c4e').limb([side * (EDGE + 0.6), 6.9, z], [side * 0.8, 7.1, z], 0.1, 0.06, '#4b4c4e');
    for (const x of [2, 6]) {
      s.as('plastic').box(0.62, 1.75, 0.34, '#0e0f11', side * x, 6.15, z);
      [[6.72, '#ff1408', 12], [6.15, '#3a2a06', 0.5], [5.58, '#06301a', 0.5]].forEach(([y, col, gain]) => {
        s.as('steel').add(new THREE.CylinderGeometry(0.25, 0.25, 0.26, 18, 1, true, Math.PI * 0.5, Math.PI), '#0e0f11', side * x, y, z + face * 0.27, Math.PI / 2 * face);
        s.add(new THREE.SphereGeometry(0.2, 18, 10).scale(1, 1, 0.35), col, side * x, y, z + face * 0.18, 0, 0, 0, gain);
      });
      s.lamps.push({ x: side * x, y: 6.72, z: z + face * 0.4, color: new THREE.Color('#ff1408'), size: 5, face });
    }
  }
  return b.build();
}

// The weathers. night: lamps on. wet, rain, mist, cover (clouds), wind: 0 to 1. Even the worst of them stays bright enough to read the road.
const WEATHER = {
  gold: { top: '#2f74c0', low: '#f7cf9c', cloud: '#ffe6c8', sun: '#ffc684', sunI: 6.2, hemi: 2.5, night: 0.1, wet: 0, rain: 0, mist: 0, cover: 0, wind: 0.3, puff: 0.5, sunUp: 0.2, dust: 1.2, shade: [0, 0.012, 0.022], shine: [1.05, 1, 0.93], film: [1.12, 0.22] },
  rain: { top: '#6d86a8', low: '#cfd4d6', cloud: '#c3cad3', sun: '#ffe9cc', sunI: 1.5, hemi: 3.6, night: 0.26, wet: 0.85, rain: 0.8, mist: 0.25, cover: 1, wind: 1, puff: 1, sunUp: 0.4, dust: 3, shade: [0, 0.008, 0.016], shine: [0.98, 1, 1.03], film: [0.96, 0.12] },
  fresh: { top: '#2468bd', low: '#ffd9a4', cloud: '#fff0dc', sun: '#ffc98a', sunI: 6.4, hemi: 2.6, night: 0.12, wet: 0.5, rain: 0, mist: 0, cover: 0.15, wind: 0.4, puff: 0.62, sunUp: 0.26, dust: 0.7, shade: [0, 0.01, 0.024], shine: [1.03, 1.01, 0.96], film: [1.18, 0.24] },
  mist: { top: '#8fa3b4', low: '#efdcc2', cloud: '#f3e6d4', sun: '#ffdcae', sunI: 3.2, hemi: 3.1, night: 0.2, wet: 0.08, rain: 0, mist: 1, cover: 0.5, wind: 0.15, puff: 0.6, sunUp: 0.3, dust: 4, shade: [0.006, 0.008, 0.014], shine: [1.03, 1, 0.96], film: [0.95, 0.06] },
  sunset: { top: '#4a5796', low: '#f0a07c', cloud: '#fbb296', sun: '#ff955c', sunI: 5, hemi: 2.3, night: 0.36, wet: 0, rain: 0, mist: 0, cover: 0.1, wind: 0.5, puff: 0.56, sunUp: 0.085, dust: 1.6, shade: [0.012, 0.002, 0.026], shine: [1.07, 0.98, 0.93], film: [1.15, 0.24] },
  // These belong to a place, whatever the time
  green: { top: '#4a8cc4', low: '#f2e4b6', cloud: '#fff6e0', sun: '#ffdfa6', sunI: 6, hemi: 2.7, night: 0.12, wet: 0.12, rain: 0, mist: 0.35, cover: 0.05, wind: 0.5, puff: 0.6, sunUp: 0.4, dust: 1.6, shade: [0, 0.012, 0.012], shine: [1.03, 1.01, 0.93], film: [1.12, 0.22] },
  heat: { top: '#5c92c2', low: '#f7d6a0', cloud: '#fff0d8', sun: '#ffcf94', sunI: 6.6, hemi: 2.9, night: 0.05, wet: 0, rain: 0, mist: 0.4, cover: 0, wind: 0.7, puff: 0.36, sunUp: 0.4, dust: 3, shade: [0.012, 0.006, 0.006], shine: [1.06, 1, 0.9], film: [1.06, 0.2] },
  snow: { top: '#6f8fb8', low: '#dfe7f0', cloud: '#f0f4fa', sun: '#ffe6cc', sunI: 4, hemi: 3.2, night: 0.16, wet: 0, rain: 0, snow: 1, mist: 0.45, cover: 0.45, wind: 0.6, puff: 0.7, sunUp: 0.35, dust: 2, shade: [0, 0.008, 0.024], shine: [0.99, 1, 1.03], film: [1.02, 0.16] },
  red: { top: '#3c70b4', low: '#ffc190', cloud: '#ffdcb8', sun: '#ffb676', sunI: 6, hemi: 2.7, night: 0.1, wet: 0, rain: 0, mist: 0.1, cover: 0, wind: 0.4, puff: 0.52, sunUp: 0.18, dust: 1.8, shade: [0.008, 0.004, 0.02], shine: [1.06, 1, 0.92], film: [1.16, 0.22] },
  dusk: { top: '#3f5fa8', low: '#ffb07a', cloud: '#ffc3a0', sun: '#ffa566', sunI: 5.8, hemi: 2.7, night: 0.3, wet: 0, rain: 0, mist: 0.05, cover: 0.05, wind: 0.4, puff: 0.5, sunUp: 0.12, dust: 1.4, shade: [0.01, 0.004, 0.024], shine: [1.07, 0.99, 0.92], film: [1.14, 0.24] },
  frost: { top: '#50699c', low: '#f3c6c0', cloud: '#e6d3dc', sun: '#ffcaa6', sunI: 4.2, hemi: 3, night: 0.34, wet: 0, rain: 0, snow: 0.7, mist: 0.3, cover: 0.35, wind: 0.4, puff: 0.66, sunUp: 0.16, dust: 1.6, shade: [0.002, 0.006, 0.028], shine: [1.02, 1, 1.02], film: [1.08, 0.2] },
  silk: { top: '#7aa0b8', low: '#ffd9bc', cloud: '#ffe9dc', sun: '#ffd09a', sunI: 5, hemi: 3, night: 0.2, wet: 0.1, rain: 0, mist: 0.6, cover: 0.15, wind: 0.3, puff: 0.6, sunUp: 0.24, dust: 2.4, shade: [0.008, 0.008, 0.014], shine: [1.05, 1, 0.95], film: [1.06, 0.18] },
  pharaoh: { top: '#4a8ac8', low: '#ffdc9a', cloud: '#fff0cc', sun: '#ffcb80', sunI: 6.8, hemi: 2.9, night: 0.05, wet: 0, rain: 0, mist: 0.2, cover: 0, wind: 0.6, puff: 0.3, sunUp: 0.3, dust: 2.2, shade: [0.014, 0.006, 0.004], shine: [1.07, 1, 0.88], film: [1.12, 0.24] },
  marine: { odd: 0.45, top: '#1f78d0', low: '#d4eef4', cloud: '#ffffff', sun: '#fff0d0', sunI: 5.8, hemi: 3, night: 0.05, wet: 0.12, rain: 0, mist: 0, cover: 0, wind: 0.8, puff: 0.56, sunUp: 0.42, dust: 1, shade: [0, 0.01, 0.02], shine: [1, 1.02, 1.02], film: [1.18, 0.2] },
  // The other dimensions
  void: { odd: 1, space: 1, top: '#1c1150', low: '#b85cc0', cloud: '#a878d8', sun: '#b8d0ff', sunI: 4.4, hemi: 3.1, night: 0.55, wet: 0.15, rain: 0, mist: 0.3, cover: 0.05, wind: 0.3, puff: 0.3, sunUp: 0.32, dust: 2, shade: [0.012, 0.004, 0.03], shine: [0.98, 1, 1.08], film: [1.2, 0.2] },
  bliss: { odd: 0.8, top: '#5cb0f6', low: '#fff0cc', cloud: '#ffffff', sun: '#ffe6b0', sunI: 4.6, hemi: 3.3, night: 0.05, wet: 0, rain: 0, mist: 0.5, cover: 0, wind: 0.2, puff: 0.46, sunUp: 0.4, dust: 1.6, shade: [0.008, 0.01, 0.02], shine: [1.05, 1.02, 0.97], film: [1.04, 0.14] },
  inferno: { odd: 1, top: '#3a0c10', low: '#ff6a2a', cloud: '#8a3024', sun: '#ff9a5a', sunI: 4.8, hemi: 2.9, night: 0.5, wet: 0, rain: 0, mist: 0.3, cover: 0.4, wind: 0.7, puff: 0.75, sunUp: 0.2, dust: 2.4, shade: [0.02, 0.002, 0.006], shine: [1.12, 0.96, 0.86], film: [1.16, 0.24] },
  candy: { odd: 0.85, top: '#3f9cf6', low: '#ffd0ea', cloud: '#fff0fa', sun: '#ffeec4', sunI: 5.6, hemi: 3.2, night: 0.06, wet: 0.06, rain: 0, mist: 0.12, cover: 0, wind: 0.4, puff: 0.55, sunUp: 0.42, dust: 1, shade: [0.006, 0.006, 0.014], shine: [1.03, 1.01, 1.02], film: [1.24, 0.16] },
  monsoon: { top: '#7690a4', low: '#e2dcc6', cloud: '#d8dbd8', sun: '#ffe6bd', sunI: 3.2, hemi: 3.2, night: 0.2, wet: 0.7, rain: 0.35, mist: 0.35, cover: 0.65, wind: 0.8, puff: 0.86, sunUp: 0.4, dust: 2.4, shade: [0.002, 0.01, 0.012], shine: [1.02, 1.01, 0.96], film: [1.05, 0.16] },
};
const OWN = { jungle: 'green', desert: 'heat', snow: 'snow', canyon: 'red', mud: 'monsoon', usa: 'dusk', russia: 'frost', china: 'silk', egypt: 'pharaoh', alien: 'void', heaven: 'bliss', hell: 'inferno', rainbow: 'candy', ocean: 'marine' };
// What lies on the road there: colour and how much of it. Far hills take a tint too.
const COAT = { jungle: ['#6b5c38', 0.42], desert: ['#dcb273', 0.56], snow: ['#eef4ff', 0.8], canyon: ['#b06a42', 0.4], mud: ['#5a4028', 0.92], sea: ['#e6cf9c', 0.3], base: ['#c9b27c', 0.34], russia: ['#e9f0fc', 0.62], egypt: ['#e3bd80', 0.5], china: ['#b9a17c', 0.2], ocean: ['#c4bca8', 0.3], alien: ['#5a3f8a', 0.4], hell: ['#3a1512', 0.42] };
// Roads that are not of this world: 1 all the colours, 2 lava in the cracks, 3 lights along the edge, 4 white with gold
const ODD = { rainbow: 1, hell: 2, alien: 3, heaven: 4 };
const FAR0 = { jungle: '#2f6a4a', desert: '#c98f52', snow: '#a9bfe0', canyon: '#b0583a', mud: '#5a7a52', usa: '#8c7a86', russia: '#a3b2d6', china: '#6d9a86', egypt: '#d6a764', alien: '#7a4ca8', heaven: '#dfe6fa', hell: '#7a2a1c', rainbow: '#b8a8e8', ocean: '#7fb0d0' };
const FAR = Object.fromEntries(Object.entries(FAR0).map(([k, c]) => [k, new THREE.Color(c)])), tone = new THREE.Color();
for (const w of Object.values(WEATHER)) for (const k of ['top', 'low', 'cloud', 'sun']) w[k] = new THREE.Color(w[k]);
for (const w of Object.values(WEATHER)) { w.shade = new THREE.Vector3(...w.shade); w.shine = new THREE.Vector3(...w.shine); w.film = new THREE.Vector2(...w.film); }
// Seconds of chase at which each weather is fully there. From LOOP on it starts over.
const SKY = [[0, 'gold'], [18, 'gold'], [28, 'rain'], [50, 'rain'], [60, 'fresh'], [80, 'fresh'], [92, 'mist'], [112, 'mist'], [124, 'sunset'], [150, 'sunset'], [162, 'rain'], [180, 'rain'], [192, 'gold'], [210, 'gold']].map(([at, name]) => ({ ...WEATHER[name], at, name }));
const NUMBERS = ['sunI', 'hemi', 'night', 'wet', 'rain', 'snow', 'mist', 'cover', 'wind', 'puff', 'sunUp', 'dust', 'odd', 'space'], COLORS = ['top', 'low', 'cloud', 'sun'], VECTORS = ['shade', 'shine', 'film'];
function mixWeather(out, a, b, f) {
  for (const n of NUMBERS) out[n] = (a[n] || 0) + ((b[n] || 0) - (a[n] || 0)) * f;
  for (const n of COLORS) out[n].lerpColors(a[n], b[n], f);
  for (const n of VECTORS) out[n].lerpVectors(a[n], b[n], f);
}
const LOOP = 18, END = 210;

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, night: { value: 0 }, cover: { value: 0 }, time: { value: 0 }, clouds: { value: cloudMap() } },
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    defines: { SUN_DIR: `vec3(${SUN0.x.toFixed(4)}, ${SUN0.y.toFixed(4)}, ${SUN0.z.toFixed(4)})` },
    fragmentShader: `varying vec3 v; uniform vec3 top, low, cloud; uniform float night, time, cover; uniform sampler2D clouds;
      void main(){ vec3 d = normalize(v); float h = abs(d.y);
      vec3 c = mix(low, top, pow(smoothstep(0., .6, h), .55));
      float s = max(dot(d, SUN_DIR), 0.);
      float side = dot(normalize(d.xz + 1e-4), normalize(SUN_DIR.xz));
      c = mix(mix(c, top, .45 * (1. - smoothstep(0., .6, h))), c, smoothstep(-.7, .8, side));
      c += (vec3(1., .66, .34) * (pow(s, 7.) * .28 + pow(s, 60.) * .5) + vec3(1., .86, .62) * pow(s, 1500.) * 9.) * (1. - cover * .92);
      vec2 p = d.xz / (h + .16) * .085 + vec2(time * .0012, 0.);
      float k = texture2D(clouds, p).r, lit = texture2D(clouds, p + vec2(.012, -.02)).r;
      c = mix(c, cloud * (1.2 - lit * .4), smoothstep(.42 - cover * .5, .85 - cover * .3, k) * smoothstep(.02, .25, h) * .9);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
}

export const rush = { value: 0 }; // metres the road runs past while the shutter is open
const pour = { value: 0 };
export const oneWay = { value: 0 };
function roadMaterial(wet) {
  const m = new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.9, transparent: true, envMapIntensity: 0.75 });
  const bends = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    bends(s);
    s.uniforms.wet = wet;
    s.uniforms.puddles = { value: cloudMap() };
    s.uniforms.grain = { value: asphaltBumps() };
    s.uniforms.rush = rush;
    s.uniforms.dropTime = breeze.time;
    s.uniforms.pour = pour;
    s.uniforms.odds = { value: LANDS.map((n) => ODD[n] || 0) };
    s.uniforms.firstLand = FIRST; s.uniforms.oneWay = oneWay;
    s.uniforms.coats = { value: LANDS.map((n) => { const [c, k] = COAT[n] || ['#000', 0]; tone.set(c); return new THREE.Vector4(tone.r, tone.g, tone.b, k); }) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vRoad; varying vec4 vCoat; varying vec2 vOdd; uniform float odds[${LANDS.length}]; uniform float firstLand; uniform vec4 coats[${LANDS.length}];`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRoad = (modelMatrix * vec4(position, 1.)).xz;
        { float part = max(0., -vRoad.y - ${START}.) / ${GAP}., at = fract(part) * ${GAP}.; int no = int(mod(part + firstLand, ${LANDS.length}.)); vCoat = coats[no]; vOdd = vec2(odds[no], smoothstep(130., 185., at) * smoothstep(${GAP - 70}., ${GAP - 125}., at)); vCoat.a *= smoothstep(130., 185., at) * smoothstep(${GAP - 70}., ${GAP - 125}., at); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoad; varying vec4 vCoat; varying vec2 vOdd; uniform float wet, rush, dropTime, pour, oneWay; uniform sampler2D puddles, grain;')
      .replace('#include <map_fragment>', `
        vec2 at = vec2(vRoad.x + 8.6, vRoad.y) / 17.2, along = vec2(0., rush / 17.2);
        // The open shutter: close to the bike the road runs into streaks
        vec3 tar = texture2D(map, at).rgb; if (rush > .02) tar = (tar + texture2D(map, at + along * .33).rgb + texture2D(map, at - along * .33).rgb + texture2D(map, at + along).rgb + texture2D(map, at - along).rgb) / 5.;
        // The middle: a double yellow line, or white dashes when all lanes go the same way
        { float mid = abs(vRoad.x), px = fwidth(vRoad.x) + .004, two = 1. - smoothstep(.065 - px, .065 + px, abs(mid - .16)), one = (1. - smoothstep(.07 - px, .07 + px, mid)) * step(fract(-vRoad.y / 8.), .4);
          tar = mix(tar, oneWay > .5 ? vec3(.42, .41, .38) : vec3(.44, .23, .012), (oneWay > .5 ? one : two) * step(13., abs(vRoad.y + ${FIRST_LIGHT}.)) * .9); }
        float low1 = texture2D(puddles, vRoad / 31.).g * .65 + texture2D(puddles, vRoad / 9.).b * .35;
        // Sand, snow or mud on the road: thick at the edges, worn away where wheels run
        float side = abs(vRoad.x) / 8.6, lane = abs(fract(vRoad.x / 4.) - .5), track = smoothstep(.13, .05, abs(lane - .19)), fine1 = texture2D(puddles, vRoad / 2.7).b;
        float coat = vCoat.a < .01 ? 0. : smoothstep(.40, .60, low1 + (fine1 - .5) * .3 + .42 * (side * side - .45) + (vCoat.a - .5) * 1.15 - track * .2);
        float deep = smoothstep(.75, .95, vCoat.a) * step(vCoat.r, .5);
        tar = mix(tar, vCoat.rgb * (.62 + .55 * fine1 + tar.r * .9) * (1. - track * mix(.22, .5, deep)) * mix(1., .55 + low1 * .95, deep), coat * .94);
        vec3 glow = vec3(0.);
        if (vOdd.y > .01) {
          if (vOdd.x > .5 && vOdd.x < 1.5) { float h = clamp((vRoad.x + 8.6) / 17.2, 0., .999) * 6., k = floor(h); vec3 band = k < 1. ? vec3(.85, .08, .12) : k < 2. ? vec3(.95, .33, .05) : k < 3. ? vec3(.92, .70, .08) : k < 4. ? vec3(.10, .62, .18) : k < 5. ? vec3(.06, .36, .90) : vec3(.42, .14, .86); tar = mix(tar, band * (.55 + tar.r * 1.6), vOdd.y * .8); }
          else if (vOdd.x > 1.5 && vOdd.x < 2.5) { float c = abs(texture2D(puddles, vRoad / 17.).g - .5), side2 = smoothstep(2., 7., abs(vRoad.x)); glow = (vec3(1., .16, .02) * smoothstep(.030, .0, c) * 1.5 + vec3(1., .6, .15) * smoothstep(.010, .0, c)) * vOdd.y * (.35 + .65 * side2); }
          else if (vOdd.x > 2.5) { float e = abs(abs(vRoad.x) - 8.05), run = .55 + .45 * sin(vRoad.y * .35 - dropTime * 6.); vec3 lamp = vec3(.12, 1., .75); if (vOdd.x > 3.5) { lamp = vec3(1., .62, .12) * .8; float gold = smoothstep(.04, .16, tar.r - tar.b); tar = mix(tar, mix(vec3(.50, .52, .60) * (.8 + tar.r * 1.4), vec3(.95, .58, .10), gold), vOdd.y * .94); } glow = lamp * (1. - smoothstep(.05, .14, e)) * (.6 + 1.6 * run) * vOdd.y; }
        }
        float pool = smoothstep(.50, .60, low1 + (wet - .5) * .16);
        float damp = wet * mix(.5, 1., pool);
        diffuseColor.rgb = tar * mix(1., .42, damp);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.46 + tar.r * 1.4, .92, coat), .1 + .2 * (1. - pool), damp * (1. - coat * .45));')
      .replace('#include <normal_fragment_maps>', `
        { vec2 stone = (texture2D(grain, vRoad / 1.9).xy - .5) * (1. - pool * wet) * 1.5 / (1. + rush * 5.);
          if (pour > .02) { // rings where drops fall
            vec2 q = vRoad * 2.6, cell = floor(q); vec2 h = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5);
            float age = fract(dropTime * 1.4 + h.x * 7.), r = length(fract(q) - .3 - h * .4); vec2 way = (fract(q) - .3 - h * .4) / max(r, .01);
            stone += way * sin((r - age * .45) * 46.) * smoothstep(.09, 0., abs(r - age * .45)) * (1. - age) * pour * damp * .8;
          }
          normal = normalize(normal + mat3(viewMatrix) * vec3(stone.x, 0., stone.y) * smoothstep(60., 8., length(vViewPosition))); }`)
      .replace('#include <opaque_fragment>', `
        float graze = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
        diffuseColor.a = 1. - clamp((.10 + .80 * graze) * damp * (.5 + tar.r * 2.2), 0., .72);
        outgoingLight += glow;
        #include <opaque_fragment>`);
  };
  return m;
}

export class City {
  constructor(scene, renderer, light) {
    plain = light;
    this.scene = scene;
    this.renderer = renderer;
    this.street = []; this.kits = {};
    this.plans = Array.from({ length: VARIANTS }, (_, i) => () => (this.street[i] = this.make(streetPiece, i + 1)));
    this.plans.push(() => (this.cross = this.make(crossing)));
    while (this.plans.length) this.plans.shift()();
    // The other places are built one by one while the menu is open, or when the road gets there
    const makers = { highway: openPiece, sea: seaPiece, mountain: mountainPiece, base: basePiece, ...PLACES, ...COUNTRIES, ...DIMENSIONS, ...OCEAN };
    this.kit = (zone, n) => { const list = (this.kits[zone] ||= []); return (list[n] ||= this.make(makers[zone], n + 1)); };
    this.plans = LANDS.flatMap((zone) => Array.from({ length: SORTS }, (_, n) => () => this.kit(zone, n)));
    this.tick = 0; this.ahead = AHEAD; // pieces of road to be seen
    this.live = new Map(); // number of the piece -> { z, lamps, kit }
    this.wet = { value: 0 };
    this.rain = 0;
    this.night = 0;
    const flat = new THREE.PlaneGeometry(EDGE * 2, 400, 2, 160).rotateX(-Math.PI / 2);
    this.floor = new THREE.Mesh(flat, roadMaterial(this.wet));
    this.floor.receiveShadow = true;
    this.floor.renderOrder = -1;
    scene.add(this.floor);

    this.hemi = new THREE.HemisphereLight('#c6cbdd', '#b09070', 1);
    this.sun = new THREE.DirectionalLight('#ffffff', 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(light ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -13, near: 1, far: 190 });
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.hemi, this.sun, this.sun.target);

    this.heaven = new Sky(renderer, light);
    this.sky = this.heaven.dome;
    this.sky0 = Object.fromEntries([...COLORS.map((k) => [k, new THREE.Color()]), ['shade', new THREE.Vector3()], ['shine', new THREE.Vector3()], ['film', new THREE.Vector2()]]);
    this.painted = { top: new THREE.Color(), low: new THREE.Color(), cloud: new THREE.Color(), sunTint: new THREE.Color() };
    scene.add(this.sky);
    // Far hills on the horizon
    this.hills = new THREE.Mesh(horizon(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, vertexColors: true }));
    this.hills.renderOrder = -2;
    this.hills.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, grade); }; // the horizon does not bend
    this.hills.material.customProgramCacheKey = () => 'horizon';
    this.country = new Country(turf());
    scene.add(this.hills, this.country.mesh);
    this.corners = new Corners(scene);
    scene.fog = new THREE.FogExp2('#ffffff', 0.0062);
    this.makeSkylights();
  }

  make(build, seed) { Shape.low = true; const piece = build(seed); Shape.low = false; return new Kit(piece, this.scene); } // made of many small things

  // What paint, chrome and glass reflect: the sky plus rows of lit shops and street lamps, once per time of day
  makeSkylights() {
    const pm = new THREE.PMREMGenerator(this.renderer), room = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMaterial());
    room.add(sky);
    const put = (w, h, d, x, y, z, color, gain) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain) })); m.position.set(x, y, z); room.add(m); return m; };
    put(200, 1, 200, 0, -3, 0, '#1a1a1c', 1);
    const lamps = [], walls = [];
    for (const s of [-1, 1]) {
      walls.push(put(1, 15, 180, s * 13, 5, 0, '#5c4c42', 0.6));
      for (let z = -70; z <= 70; z += 10) lamps.push(put(0.6, 2.2, 7, s * 12, 0, z, ['#ffc987', '#ff9a5c', '#ffe0b0', '#ff6fb0', '#7ab8ff'][Math.abs(z / 10 + s) % 5], 1));
      for (let z = -60; z <= 60; z += 20) lamps.push(put(1.6, 0.4, 0.8, s * 6, 7, z, SODIUM, 5));
    }
    this.env = {};
    for (const [name, k] of Object.entries(WEATHER)) {
      const u = sky.material.uniforms;
      u.top.value.copy(k.top); u.low.value.copy(k.low); u.cloud.value.copy(k.cloud); u.night.value = k.night; u.cover.value = k.cover;
      for (const l of lamps) { l.userData.c ||= l.material.color.clone(); l.material.color.copy(l.userData.c).multiplyScalar(0.12 + k.night * 1.3); }
      for (const w of walls) w.material.color.set('#5c4c42').multiplyScalar(1.5 - k.night * 1.3);
      this.env[name] = pm.fromScene(room, 0.02, 0.1, 200).texture;
    }
    pm.dispose();
  }

  // City and open highway take turns. Only the first red light is a real crossing.
  kindOf(i) {
    if (this.isCrossing(i)) return 'x';
    const zone = zoneAt(i * PIECE + PIECE / 2);
    if (zone !== 'city') return `${zone}:${i % SORTS}`;
    return String((i * 5 + (i % 4) + VARIANTS * 2) % VARIANTS);
  }

  isCrossing(i) {
    const mid = i * PIECE + PIECE / 2;
    return mid === FIRST_LIGHT;
  }

  // Draw a new piece once, out of sight: the graphics chip gets it now and not in the middle of a ride
  trying(kit) { if (!kit || kit.at?.length) return; this.trial = kit; kit.place([this.floor.position.z], -400); kit.look(() => true, () => false); }

  // The first stretch of a ride, before it starts
  prepare(d) { const first = Math.floor((d - 30) / PIECE); for (let i = first; i <= first + this.ahead + 4; i++) { const [zone, n] = this.kindOf(i).split(':'); if (n) this.kit(zone, +n); } }

  update(d, chase, time, road) {
    const first = Math.floor((d - 30) / PIECE);
    // In the menu: one after the other. During a ride only what the road needs soon, far enough ahead and with a pause in between
    if (this.trial) { this.trial.place([]); this.trial = null; this.stretch = ''; }
    if (this.idle) this.trying(this.plans.shift()?.());
    else if (this.tick++ % 30 === 0) for (let i = first; i < first + this.ahead + 14; i++) { const [zone, n] = this.kindOf(i).split(':'); if (n && !this.kits[zone]?.[+n]) { this.trying(this.kit(zone, +n)); break; } }
    const stretch = `${first} ${this.ahead} ${firstLand()}`; // which pieces of road are there
    if (stretch !== this.stretch) {
      this.stretch = stretch; this.live.clear();
      const now = new Map();
      for (let i = first; i <= first + this.ahead; i++) {
        const [key, n] = this.kindOf(i).split(':'), kit = key === 'x' ? this.cross : n ? this.kit(key, +n) : this.street[+key], z = -(i * PIECE + PIECE / 2);
        if (kit === this.trial) this.trial = null;
        if (!now.has(kit)) now.set(kit, []);
        now.get(kit).push(z); this.live.set(i, { z, lamps: kit.lamps });
      }
      for (const kit of this.shown || []) if (!now.has(kit)) kit.place([]);
      for (const [kit, at] of now) kit.place(at);
      this.shown = [...now.keys()];
    }
    // Where the road goes next
    const dir = followRoad(road, d);
    this.floor.position.z = -Math.floor(d / 2.5) * 2.5 - 170;
    this.sky.position.z = this.hills.position.z = -d;
    this.sky.rotation.y = this.hills.rotation.y = this.scene.environmentRotation.y = dir;

    let k = 0;
    const t = chase < END ? Math.max(0, chase) : LOOP + (chase - LOOP) % (END - LOOP);
    while (k < SKY.length - 2 && t > SKY[k + 1].at) k++;
    const a = SKY[k], b = SKY[k + 1], f = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))), now = this.sky0, land = landOf(d), own = OWN[land], w = own ? landWeight(d) : 0;
    mixWeather(now, a, b, f);
    if (w) mixWeather(now, now, WEATHER[own], w);
    this.weather = w > 0.5 ? own : f > 0.5 ? b.name : a.name;
    const look = this.painted;
    for (const n of ['top', 'low', 'cloud']) look[n].copy(now[n]);
    for (const n of ['odd', 'space', 'cover', 'puff', 'sunUp', 'dust']) look[n] = now[n];
    this.night = now.night;
    grade.gradeLow.value.copy(now.shade); grade.gradeHigh.value.copy(now.shine); grade.gradeMix.value.copy(now.film);
    breeze.time.value = time;
    breeze.wind.value = now.wind;
    this.wet.value = now.wet;
    this.rain = pour.value = now.rain;
    this.flakes = now.snow;
    this.scene.fog.color.copy(now.low);
    this.hills.material.color.copy(now.low).lerp(tone.copy(HILL).lerp(FAR[land] || HILL, landWeight(d)), 0.3);
    this.scene.fog.density = 0.0044 + now.mist * 0.0046;
    this.sun.color.copy(now.sun);
    this.sun.intensity = now.sunI;
    sunColor.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.5);
    look.sunTint.copy(this.sun.color).multiplyScalar(0.55 + this.sun.intensity * 0.16);
    this.heaven.update(time, look, this.scene.fog.color);
    this.country.update(d);
    this.corners.update(road, d, this.night);
    this.hemi.intensity = now.hemi;
    this.scene.environment = this.env[this.weather];
    this.scene.environmentIntensity = 0.95;
    many(mats.front).emissiveIntensity = this.night * 0.85;
    many(mats.shop).emissiveIntensity = 0.1 + this.night * 0.95;
    many(mats.pool).opacity = this.night * 0.95;
    // Move the shadow area in whole shadow pixels, so shadows do not shimmer
    const px = 54 / this.sun.shadow.mapSize.x, py = 40 / this.sun.shadow.mapSize.y, z = -d - 22, to = this.sun.target.position.set(0, 0, z);
    side1.set(0, 1, 0).cross(SUN).normalize(); up1.copy(SUN).cross(side1);
    const u = to.dot(side1), v = to.dot(up1);
    to.addScaledVector(side1, Math.round(u / px) * px - u).addScaledVector(up1, Math.round(v / py) * py - v);
    this.sun.position.copy(SUN).multiplyScalar(110).add(this.sun.target.position);
    // Of the pieces of road: people only near by, shadows only from what stands in the shadow area
    const S = this.sun.shadow.camera, over = (axis, box, z, a, b) => { // does the box, moved to z, reach into a..b along this axis?
      const m = axis.x * (box.min.x + box.max.x) / 2 + axis.y * (box.min.y + box.max.y) / 2 + axis.z * ((box.min.z + box.max.z) / 2 + z) - axis.dot(to), r = (Math.abs(axis.x) * (box.max.x - box.min.x) + Math.abs(axis.y) * (box.max.y - box.min.y) + Math.abs(axis.z) * (box.max.z - box.min.z)) / 2;
      return m + r > a && m - r < b;
    };
    const near = (z) => -z - PIECE / 2 - d < 60, throws = (z, box) => over(side1, box, z, S.left, S.right) && over(up1, box, z, S.bottom, S.top) && over(SUN, box, z, -80, 110);
    for (const kit of this.shown) kit.look(near, throws);
  }
}
