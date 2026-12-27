// The scenery of the five wild lands, in pieces of 40 m: jungle, desert, snow, canyon and mud
import * as THREE from 'three';
import { Block, EDGE, PIECE, WALLS, rockMaterial, pine } from './city.js';
import { cliff, SLOPE } from './terrain.js';
import { signRect, SIGN_COUNT } from './textures.js';

const ground = (b, side, near, far, w = 1.5) => b.land.plain(w, 0.05, PIECE, near, side * (EDGE + w / 2), 0, 0).plain(75, 0.04, PIECE, far, side * (EDGE + w + 37.5), 0, 0);
const sandy = (b, side, near, far, w = 1.5) => b.soft.plain(w, 0.05, PIECE, near, side * (EDGE + w / 2), 0, 0).plain(75, 0.04, PIECE, far, side * (EDGE + w + 37.5), 0, 0);
const done = (b, marks) => { if (marks) b.marks(-PIECE / 2, PIECE / 2); return b.build(); };

// A big tree whose crown hangs over the road and lets spots of sun through
export function giant(b, x, z, h, over) {
  const { r } = b, s = b.s.as('leather'), top = [x + over, h, z];
  s.limb([x, -0.2, z], [x + over * 0.25, h * 0.6, z], 0.42, 0.26, '#5b4a38').limb([x + over * 0.25, h * 0.6, z], top, 0.26, 0.12, '#5b4a38').limb([x + over * 0.2, h * 0.5, z], [x - over * 0.5, h * 0.9, z + 1.6], 0.16, 0.06, '#5b4a38');
  for (const a of [0.4, 2.5, 4.6]) s.limb([x + Math.cos(a) * 1.1, -0.1, z + Math.sin(a) * 1.1], [x, 1.7, z], 0.16, 0.1, '#53432f');
  for (let i = 0; i < 40; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 3.6, p = new THREE.Vector3(top[0] + Math.cos(a) * d, h + 0.4 - d * d * 0.09 + (r() - 0.5) * 1.6, z + Math.sin(a) * d);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9 + (r() - 0.5) * 1.6, (r() - 0.5) * 2, r() * 6)), k = 1.25 + r() * 0.6;
    b.leaf.add([[-k, -k, 0], [k, -k, 0], [k, k, 0], [-k, k, 0]].map((v) => new THREE.Vector3(...v).applyQuaternion(q).add(p).toArray()), [0, 0, 1, 1], ['#ffffff', '#cfe0b8', '#e8f0c8'][i % 3]);
  }
}
// Ferns and banana leaves: a ring of bent blades
function fern(b, x, z, size, color, slim = 0.17) {
  const { r } = b, n = 7;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + r(), c = Math.cos(a), t = Math.sin(a), w = size * slim, L = size * (0.8 + r() * 0.5), y = size * (0.75 + r() * 0.4);
    const m = [x + c * L * 0.5, y, z + t * L * 0.5], e = [x + c * L, y * 0.55, z + t * L];
    b.frond.add([[x - t * w * 0.4, 0, z + c * w * 0.4], [x + t * w * 0.4, 0, z - c * w * 0.4], [m[0] + t * w, m[1], m[2] - c * w], [m[0] - t * w, m[1], m[2] + c * w]], [0, 0, 1, 1], color);
    b.frond.add([[m[0] - t * w, m[1], m[2] + c * w], [m[0] + t * w, m[1], m[2] - c * w], e, e], [0, 0, 1, 1], color);
  }
}
const GREENS = ['#4f7f2e', '#5f9436', '#3f6d2c', '#76a63f', '#6f9440'];
function hut(b, x, z, wall = '#b08a52') {
  const s = b.s.as('leather');
  for (const i of [-1, 1]) for (const k of [-1, 1]) s.limb([x + i * 1.9, 0, z + k * 1.7], [x + i * 1.9, 3.1, z + k * 1.7], 0.09, 0.08, '#6a5236');
  s.as('cloth').plain(3.9, 1.7, 3.5, wall, x, 1.95, z).add(new THREE.ConeGeometry(3.9, 2.1, 4).rotateY(Math.PI / 4), '#9a7a44', x, 4.0, z).plain(0.9, 1.4, 0.05, '#2c2117', x, 1.9, z + 1.78);
}

function jungle(seed) {
  const b = new Block(seed * 433 + 7), { r } = b;
  for (const side of [-1, 1]) {
    ground(b, side, '#b39a68', '#5f7f38', 1.8);
    for (let i = 0; i < 6; i++) b.palm(side * (EDGE + 2.6 + r() * 3.4), -18 + i * 6.6 + r() * 4);
    for (let i = 0; i < 6; i++) b.palm(side * (EDGE + 7 + r() * 13), -18 + i * 6.6 + r() * 5);
    giant(b, side * (EDGE + 3.2 + r()), -9 + r() * 6, 8.5 + r() * 2, -side * 3.4);
    if (seed % 2 === (side > 0 ? 1 : 0)) giant(b, side * (EDGE + 4 + r()), 11 + r() * 5, 9.5 + r() * 2, -side * 3);
    for (let i = 0; i < 26; i++) { const x = EDGE + 2 + r() * r() * 15; fern(b, side * x, (r() - 0.5) * 39, 0.7 + r() * 0.8 + (x - EDGE) * 0.05, b.pick(GREENS)); }
    for (let i = 0; i < 46; i++) { // the green wall behind
      const x = side * (EDGE + 6 + r() * 12), z = -20 + i * 0.87, k = 1.1 + r() * 1.1, y = 0.5 + r() * (Math.abs(x) - EDGE) * 0.22, a = (r() - 0.5) * 1.4, c = Math.cos(a) * k, n = Math.sin(a) * k;
      b.leaf.add([[x - c, y - k * 0.8, z - n], [x + c, y - k * 0.8, z + n], [x + c, y + k * 0.8, z + n], [x - c, y + k * 0.8, z - n]], [0, 0, 1, 1]);
    }
    for (let i = 0; i < 3; i++) b.tree(side * (EDGE + 13 + r() * 12), (r() - 0.5) * 38);
  }
  if (seed % 3 === 0) hut(b, EDGE + 8.5, 4);
  return done(b, true);
}

function desert(seed) {
  const b = new Block(seed * 271 + 9), { r } = b, sand = ['#ecc88c', '#e6bd7e', '#f0d09a'];
  for (const side of [-1, 1]) {
    sandy(b, side, '#eccb92', '#e9c386', 1.6);
    for (let i = 0; i < 5; i++) { // dunes: steep on one side, long on the other
      const w = 6 + r() * 9, h = 1 + r() * 2.6, x = side * (EDGE + 5 + w * 0.8 + r() * 16), g = new THREE.SphereGeometry(1, 18, 8, 0, 6.29, 0, 1.6), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const y = p.getY(k), u = p.getX(k); p.setXYZ(k, u + y * 0.45, Math.max(0, y) ** 1.35 + Math.sin(p.getZ(k) * 9 + u * 3) * 0.012, p.getZ(k)); }
      g.scale(w, h, w * 0.7).computeVertexNormals();
      b.soft.add(g, sand[i % 3], x, -0.05, (r() - 0.5) * 34);
    }
    for (let i = 0; i < 2; i++) { // cactus
      const x = side * (EDGE + 2.8 + r() * 9), z = -14 + i * 18 + r() * 8, h = 2.2 + r() * 1.8, s = b.s.as('leather');
      s.limb([x, -0.1, z], [x, h, z], 0.27, 0.22, '#5d7f45');
      for (const k of [-1, 1]) { const y = h * (0.4 + r() * 0.2); s.limb([x, y, z], [x + k * 0.75, y + 0.15, z], 0.16, 0.16, '#5d7f45').limb([x + k * 0.75, y + 0.1, z], [x + k * 0.75, y + 1 + r() * 0.5, z], 0.17, 0.14, '#668a4c'); }
    }
    for (let i = 0; i < 7; i++) fern(b, side * (EDGE + 1.6 + r() * 9), (r() - 0.5) * 38, 0.35 + r() * 0.3, b.pick(['#a8924e', '#94833f', '#b9a560']));
  }
  const x = (seed % 2 ? 1 : -1) * (EDGE + 7), s = b.s; // something out here in every piece
  if (seed % 3 === 0) { // a rusty car, half buried
    s.as('stone').plain(1.8, 0.8, 4.2, '#8a4a2a', x, 0.45, 2, 0.1, 0.5, 0.14).plain(1.6, 0.7, 2, '#7a3f24', x, 1.1, 2.2, 0.1, 0.5, 0.14).as('rubber').rod(0.34, 0.24, '#1c1a18', x - 1.2, 0.4, 0.4, 0, 0.5, 1.57, 12);
  } else if (seed % 3 === 1) { // an oil pump
    s.as('steel').limb([x, 0, 0], [x, 4, 0], 0.2, 0.14, '#7c3c22').limb([x - 0.9, 0, 0.8], [x, 4, 0], 0.09, 0.09, '#7c3c22').limb([x + 0.9, 0, 0.8], [x, 4, 0], 0.09, 0.09, '#7c3c22').limb([x, 3.4, -3], [x, 4.6, 2.6], 0.17, 0.2, '#a3542c').plain(0.5, 1.5, 0.7, '#8a4526', x, 3.3, -3.1).plain(1.2, 1.1, 1.4, '#55402f', x, 0.55, 2.4);
  } else { // ribs of something big
    s.as('stone'); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) s.limb([x + k * 0.9, 0, i * 1.1], [x + k * 1.05, 1.5, i * 1.1], 0.1, 0.09, '#efe6cf').limb([x + k * 1.05, 1.5, i * 1.1], [x + k * 0.35, 2.4, i * 1.1], 0.09, 0.05, '#efe6cf');
    s.limb([x, 2.35, -1], [x, 2.2, 5.4], 0.14, 0.1, '#e6dcc2').add(new THREE.SphereGeometry(0.8, 14, 10).scale(1, 0.8, 1.4), '#efe6cf', x, 0.7, -2.6);
  }
  return done(b, true);
}

function snow(seed) {
  const b = new Block(seed * 191 + 13), { r, s } = b, white = '#f4f8ff';
  for (const side of [-1, 1]) {
    sandy(b, side, '#eaf1fb', white, 1.4);
    for (let i = 0; i < 9; i++) { // the bank the plough left
      const w = 1.1 + r() * 0.8, g = new THREE.SphereGeometry(1, 12, 6, 0, 6.29, 0, 1.6).scale(w, 0.55 + r() * 0.65, 2.6 + r());
      b.soft.add(g, i % 3 ? white : '#dfe8f5', side * (EDGE + 1.5 + r() * 0.5), -0.05, -18.5 + i * 4.6);
    }
    for (let i = 0; i < 4; i++) { const g = new THREE.SphereGeometry(1, 14, 7, 0, 6.29, 0, 1.6).scale(5 + r() * 7, 0.8 + r() * 1.8, 5 + r() * 5); b.soft.add(g, white, side * (EDGE + 9 + r() * 18), -0.05, (r() - 0.5) * 34); }
    for (let i = 0; i < 6; i++) snowPine(b, side * (EDGE + 4.2 + r() * r() * 24), -18 + i * 6.4 + r() * 4, 6 + r() * 6);
    for (const z of [-15, -5, 5, 15]) s.as('paint').limb([side * (EDGE + 0.5), 0, z], [side * (EDGE + 0.5), 1.9, z], 0.045, 0.045, '#ff6a13').plain(0.1, 0.22, 0.1, '#fff4e8', side * (EDGE + 0.5), 1.6, z);
  }
  if (seed % 3 === 1) { // a log cabin with the lights on
    const x = EDGE + 11, z = -3;
    for (let i = 0; i < 8; i++) s.as('leather').plain(6, 0.36, 5, i % 2 ? '#6a4a2e' : '#5c3f27', x, 0.2 + i * 0.36, z);
    b.soft.plain(4.4, 0.35, 6, white, x - 1.75, 3.75, z, 0, 0, 0.6).plain(4.4, 0.35, 6, white, x + 1.75, 3.75, z, 0, 0, -0.6);
    s.as('stone').plain(0.8, 2.6, 0.8, '#77706a', x + 1.6, 4.4, z - 1); s.lamp(1.1, 0.9, 0.08, '#ffc46a', x - 1.4, 1.7, z + 2.54, 5, 1.6).lamp(0.08, 0.9, 1.1, '#ffc46a', x - 3.04, 1.7, z, 5, 1.6);
  } else if (seed % 3 === 2) { // somebody had time
    const x = -(EDGE + 3.6), z = 3; b.soft.add(new THREE.SphereGeometry(0.75, 14, 10), white, x, 0.65, z).add(new THREE.SphereGeometry(0.55, 14, 10), white, x, 1.65, z).add(new THREE.SphereGeometry(0.38, 14, 10), white, x, 2.4, z);
    s.as('cloth').rod(0.44, 0.12, '#b3261e', x, 2.08, z, 0, 0, 0, 14).as('paint').add(new THREE.ConeGeometry(0.07, 0.45, 8).rotateX(Math.PI / 2), '#ff7a13', x, 2.4, z + 0.5).add(new THREE.SphereGeometry(0.05, 8, 6), '#111', x - 0.14, 2.5, z + 0.34).add(new THREE.SphereGeometry(0.05, 8, 6), '#111', x + 0.14, 2.5, z + 0.34);
  }
  return done(b, false);
}
function snowPine(b, x, z, h) {
  const { r } = b, tiers = 6, turn = r() * 6;
  b.s.as('leather').limb([x, 0, z], [x, h * 0.4, z], 0.17, 0.12, '#4e3a29').as('cloth');
  // Ragged skirts of needles, each with its own load of snow
  const skirt = (size, tall, y, color, a, rag) => {
    const g = new THREE.ConeGeometry(size, tall, 14, 1, true).toNonIndexed(), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const s = Math.round(Math.atan2(p.getX(k), p.getZ(k)) / 6.2832 * 14), q = s % 2 ? 1 - rag : 1; p.setXYZ(k, p.getX(k) * q, p.getY(k) - (s % 2 ? 0 : tall * 0.12), p.getZ(k) * q); }
    g.computeVertexNormals();
    b.s.add(g, color, x, y, z, 0, a, 0);
  };
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers, size = h * 0.27 * (1 - f * 0.8), y = h * (0.27 + f * 0.72), tall = h * 0.27;
    skirt(size, tall, y, ['#2b4a39', '#2f523d', '#355a42'][i % 3], turn + i * 0.9, 0.3);
    skirt(size * 0.74, tall * 0.76, y + tall * 0.17, i % 2 ? '#eef4fc' : '#e2ebf7', turn + i * 0.9 + 0.2, 0.42);
  }
}

const RED = [['#b5603a', '#9c4d2d', '#c9764a', '#8a4128'], '#c98a58'];
function canyon(seed) {
  const b = new Block(seed * 521 + 17), { r, s } = b;
  b.extra = [];
  for (const side of [-1, 1]) {
    b.land.plain(3.6, 0.04, PIECE, '#cf8f62', side * (EDGE + 1.8), 0, 0);
    const wall = new THREE.Mesh(cliff(seed + (side > 0 ? 0 : 5), RED, side), rockMaterial());
    wall.position.x = side * (EDGE + 2.9); wall.castShadow = wall.receiveShadow = true;
    b.extra.push(wall);
    s.as('stone');
    for (let i = 0; i < 6; i++) s.add(new THREE.DodecahedronGeometry(0.3 + r() * 0.7, 0), RED[0][i % 4], side * (EDGE + 1.4 + r() * 1.2), 0.2, -17 + i * 6.5 + r() * 3, r() * 3, r() * 3, 0);
    for (let i = 0; i < 4; i++) fern(b, side * (EDGE + 1.1 + r()), (r() - 0.5) * 38, 0.35 + r() * 0.25, '#8f8a48');
  }
  if (seed % 3 === 0) { // a natural arch over the road
    const at = (t) => [(t - 0.5) * 2 * (EDGE + 5), 5.5 + Math.sin(t * Math.PI) * 5.2, -6 + Math.sin(t * 7) * 0.7];
    for (let i = 0; i < 12; i++) { const k = Math.abs(i / 11 - 0.5) * 2; s.limb(at(i / 12), at((i + 1) / 12), 1.15 + k * 1.3 + r() * 0.3, 1.15 + k * 1.3 + r() * 0.3, RED[0][i % 4]); }
  } else if (seed % 3 === 1) for (const z of [-8, 9]) s.as('steel').limb([EDGE + 1, 0, z], [EDGE + 1, 1.5, z], 0.05, 0.05, '#6d7176').as('paint').add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 3).rotateX(Math.PI / 2), '#e2b714', EDGE + 1, 1.9, z).plain(0.1, 0.4, 0.07, '#15161a', EDGE + 1, 1.92, z + 0.01);
  return done(b, true);
}

function mud(seed) {
  const b = new Block(seed * 353 + 19), { r, s } = b;
  for (const side of [-1, 1]) {
    ground(b, side, '#7a5a38', '#7f8a44', 2.4);
    for (let i = 0; i < 3; i++) { // rice in the water, with walls of earth between
      const x = side * (EDGE + 11 + i * 13), z0 = i % 2 ? -10 : 10;
      s.as('paint').plain(11.6, 0.02, 19, '#5d6f63', x, 0.05, -z0).plain(11.6, 0.02, 19, '#66786a', x, 0.05, z0);
      b.land.plain(1.2, 0.4, PIECE, '#77653a', x - side * 6.4, 0.12, 0).plain(12, 0.4, 1, '#77653a', x, 0.12, 0);
      for (let k = 0; k < (i ? 26 : 48); k++) fern(b, x + ((k % 8) / 7 - 0.5) * 10.4, (Math.floor(k / 8) / (i ? 3 : 5) - 0.5) * 34 + r() * 1.5, 0.55 + r() * 0.15, k % 2 ? '#8fb23c' : '#a3c14a');
    }
    for (let z = -19; z < 20; z += 3.2) s.as('leather').limb([side * (EDGE + 2.9), 0, z], [side * (EDGE + 2.9 + r() * 0.2), 1.25, z], 0.06, 0.05, '#a08a4c');
    for (const y of [0.55, 1.0]) s.limb([side * (EDGE + 2.9), y, -20], [side * (EDGE + 2.9), y + (r() - 0.5) * 0.1, 20], 0.04, 0.04, '#b39b58');
    for (let i = 0; i < 2; i++) { const x = side * (EDGE + 4.1), z = -12 + i * 19 + r() * 6; s.as('leather').limb([x, 0, z], [x, 1.9, z], 0.16, 0.12, '#7d8a45'); for (let k = 0; k < 2; k++) fern(b, x + r() * 0.4, z + r() * 0.4, 2.3 + r() * 0.5, b.pick(['#5f8f33', '#4f7f2e', '#6f9c3e']), 0.1); }
    if (r() < 0.8) b.palm(side * (EDGE + 5 + r() * 3), r() * 30 - 15);
  }
  if (seed % 3 === 0) hut(b, EDGE + 7.5, -4);
  else if (seed % 3 === 1) { const x = -(EDGE + 6); s.as('leather').limb([x, 0, 4], [x, 2.1, 4], 0.05, 0.05, '#6a5236').limb([x - 0.8, 1.55, 4], [x + 0.8, 1.55, 4], 0.05, 0.05, '#6a5236').as('cloth').plain(0.7, 0.8, 0.25, '#b3261e', x, 1.35, 4).add(new THREE.ConeGeometry(0.6, 0.35, 12), '#d9bf7a', x, 2.3, 4); } // scarecrow
  else { b.s.as('steel'); for (const q of [-1.6, 1.6]) s.limb([EDGE + 5 + q, 0, 0], [EDGE + 5 + q, 3.4, 0], 0.08, 0.08, '#6d7176'); s.plain(4.6, 1.5, 0.16, '#3a3d42', EDGE + 5, 3.6, 0); b.shop.end(EDGE + 2.8, EDGE + 7.2, 0.1, 2.95, 4.25, signRect(seed % SIGN_COUNT)); }
  return done(b, false);
}
export const PLACES = { jungle, desert, snow, canyon, mud };
