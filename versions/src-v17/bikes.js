// The motorcycles in the garage. All brands are made up. Each one faces -z and stands on y = 0.
// FIT = where hips, hands and feet go, and how far the rider leans forward. The rider is fitted to the model with it.
import * as THREE from 'three';
import { Shape } from './shape.js';
import { REAL, bikeMaterial, bikeShape, simpleBike, sideOf } from './real.js';
import { HEAD, TAIL } from './models.js';
import { textPlate } from './textures.js';

// Measured on the models, in metres. hips: height and place. bar: middle of the right grip. peg: right ankle
export const FIT = {
  moto: { hips: [1.03, 0.3], bar: [0.41, 1.285, -0.26], peg: [0.2, 0.42, 0.08], bend: -0.08 },
  scooter: { hips: [0.99, 0.27], bar: [0.38, 1.155, -0.27], peg: [0.13, 0.5, -0.15], bend: 0 },
  dirt: { hips: [1.09, 0.22], bar: [0.39, 1.32, -0.2], peg: [0.19, 0.51, 0.12], bend: -0.1 },
  cafe: { hips: [0.91, 0.33], bar: [0.36, 1.14, -0.27], peg: [0.2, 0.47, 0.2], bend: -0.2 },
  electric: { hips: [1.09, 0.25], bar: [0.3, 1.07, -0.32], peg: [0.25, 0.62, 0.1], bend: -0.2 },
  cruiser: { hips: [0.78, 0.37], bar: [0.43, 1.1, -0.18], peg: [0.28, 0.36, -0.2], bend: 0.14 },
  rally: { hips: [0.98, 0.26], bar: [0.4, 1.34, -0.33], peg: [0.22, 0.47, 0.12], bend: -0.08 },
  naked: { hips: [1.02, 0.3], bar: [0.42, 1.225, -0.28], peg: [0.22, 0.52, 0.22], bend: -0.14 },
  super: { hips: [1.03, 0.33], bar: [0.34, 1.13, -0.36], peg: [0.18, 0.58, 0.3], bend: -0.36 },
  police: { hips: [0.97, 0.28], bar: [0.41, 1.26, -0.29], peg: [0.21, 0.46, 0.09], bend: -0.08 },
};
// Lights: [x, y, z, width, height]. can: the exhaust that grows with the engine, from and to. gas: where the nitro bottles hang
const PLACE = {
  moto: { head: [[0, 1.03, -0.605, 0.12, 0.12]], tail: [0, 0.86, 0.905, 0.1, 0.06], can: [[0.16, 0.33, 0.3], [0.165, 0.34, 0.8]], gas: [0.76, 0.42] },
  scooter: { head: [[0, 1.2, -0.51, 0.11, 0.11]], tail: [0, 0.65, 0.83, 0.15, 0.05], can: [[0.24, 0.24, 0.3], [0.27, 0.27, 0.66]], gas: [0.68, 0.36] },
  dirt: { head: [[0, 1.17, -0.44, 0.09, 0.07]], tail: [0, 0.94, 0.87, 0.1, 0.03], can: [[0.11, 0.76, 0.46], [0.11, 0.88, 0.8]], gas: [0.66, 0.3] },
  cafe: { head: [[0, 0.995, -0.605, 0.13, 0.13]], tail: [0, 0.82, 0.875, 0.07, 0.05], can: [[0.15, 0.29, 0.3], [0.15, 0.36, 0.76]], gas: [0.64, 0.34] },
  electric: { head: [[0, 0.96, -0.63, 0.16, 0.03]], tail: [0, 1.04, 0.79, 0.2, 0.03], gas: [0.6, 0.02] },
  cruiser: { head: [[0, 0.97, -0.56, 0.1, 0.1]], tail: [0, 0.65, 1.05, 0.12, 0.04], can: [[0.19, 0.25, 0.2], [0.23, 0.34, 1.0]], gas: [0.6, 0.32] },
  rally: { head: [[-0.05, 1.05, -0.74, 0.06, 0.05], [0.05, 1.05, -0.74, 0.06, 0.05]], tail: [0, 0.86, 0.86, 0.16, 0.04], can: [[0.2, 0.4, 0.36], [0.23, 0.52, 0.72]], gas: [0.66, 0.2] },
  naked: { head: [[0, 1.0, -0.597, 0.12, 0.09]], tail: [0, 0.99, 0.745, 0.16, 0.03], can: [[0.17, 0.34, 0.36], [0.23, 0.5, 0.78]], gas: [0.72, 0.36] },
  super: { head: [[-0.075, 0.87, -0.8, 0.07, 0.03], [0.075, 0.87, -0.8, 0.07, 0.03]], tail: [0, 1.09, 0.885, 0.14, 0.03], can: [[0.17, 0.4, 0.36], [0.24, 0.66, 0.82]], gas: [0.78, 0.36] },
  police: { head: [[0, 0.95, -0.795, 0.14, 0.05]], tail: [0, 0.78, 0.98, 0.2, 0.04], gas: [0.7, 0.2] },
};
const RIMS = [null, '#ffd21f', '#e23a22', '#e6b422'], pair = (f) => { for (const k of [-1, 1]) f(k); };

// The brand, laid on the side of the bike like a sticker: [text, width, height, y, z]
const BADGE = { scooter: ['SIKLO', 0.2, 0.06, 0.52, 0.45], dirt: ['TARSIER', 0.19, 0.055, 0.87, -0.1], cafe: ['DEKADA', 0.15, 0.045, 0.95, -0.12], electric: ['BOLTERA', 0.2, 0.045, 1.09, -0.08], cruiser: ['KAPRE', 0.14, 0.045, 0.94, -0.12], rally: ['LAKBAY', 0.18, 0.05, 1.03, -0.16], naked: ['HALIMAW', 0.18, 0.045, 1.0, -0.12], super: ['BAGYO', 0.26, 0.08, 0.52, -0.2], moto: ['PASADA', 0.16, 0.045, 0.97, -0.1] };
const stickers = new Map();
function sticker(id, k) {
  const key = id + k; if (stickers.has(key)) return stickers.get(key);
  const [, w, h, y, z] = BADGE[id], g = new THREE.PlaneGeometry(w, h, 10, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const b = y + p.getY(i), c = z - k * p.getX(i); p.setXYZ(i, k * (sideOf(id, b, c, 0.1) + 0.004), b, c); }
  g.computeVertexNormals(); stickers.set(key, g);
  return g;
}

// look = { bike, paint, engine, nitro, tires } with garage levels 0 to 3, each of them visible
export function bike(s, look) {
  const id = REAL.bikes[look.bike] ? look.bike : 'moto', at = PLACE[id], paint = look.paint || '#ffffff', wheels = REAL.bikes[id].wheels;
  for (const [x, y, z, w, h] of at.head) w === h ? s.bulb(w * 0.52, HEAD, x, y, z + 0.012, 5, 1.5) : s.lamp(w, h, 0.012, HEAD, x, y, z, 6, x ? 1 : 1.5);
  { const [x, y, z, w, h] = at.tail; s.lamp(w, h, 0.02, TAIL, x, y, z, 6, 1.1); if (id !== 'police') pair((k) => s.lamp(0.035, 0.022, 0.02, '#ff8a1c', k * (w / 2 + 0.05), y - 0.02, z - 0.03, 2)); }
  if (look.tires) pair((k) => wheels.forEach(([z, y, r, w]) => s.as('paint').add(new THREE.TorusGeometry(r * 0.735, 0.008 + look.tires * 0.003, 6, Shape.low ? 14 : 36).rotateY(Math.PI / 2), RIMS[look.tires], k * Math.min(w * 0.72, 0.075), y, z)));
  if (look.engine && at.can) pair((k) => {
    if (k < 0 && look.engine < 3) return;
    const P = (p) => [p[0] * k, p[1], p[2]], a = new THREE.Vector3(...P(at.can[0])), b = new THREE.Vector3(...P(at.can[1])), d = b.clone().sub(a).normalize(), fat = 0.04 + look.engine * 0.008, end = (q) => b.clone().addScaledVector(d, q).toArray();
    const tube = (p, q, r1, r2, color) => { const u = new THREE.Vector3(...p), w = new THREE.Vector3(...q); s.add(new THREE.CylinderGeometry(r2, r1, u.distanceTo(w), Shape.low ? 7 : 22).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)), color, ...u.add(w).multiplyScalar(0.5).toArray()); };
    s.as('chrome'); tube(a.toArray(), b.toArray(), fat * 0.8, fat, '#e3e7ec'); tube(end(-0.04), end(0.025), fat * 1.05, fat * 1.05, look.engine > 1 ? '#d8a62a' : '#aeb3ba'); s.as('steel'); tube(end(0.02), end(0.028), fat * 0.78, fat * 0.78, '#070708');
  });
  if (look.engine && !at.can) pair((k) => s.lamp(0.012, 0.03 + look.engine * 0.012, 0.3, '#2fd8ff', k * (sideOf(id, 0.42, -0.1) + 0.004), 0.42, -0.1, 2 + look.engine));
  for (let i = 0; i < Math.min(2, look.nitro || 0); i++) {
    const k = i ? 1 : -1, [y, z] = at.gas, x = k * (sideOf(id, y, z) + 0.035), c = look.nitro > 2 ? '#ff5a1f' : '#1f7bff';
    s.as('paint').rod(0.042, 0.25, c, x, y, z, Math.PI / 2 - 0.15, 0, 0, 18).ball(0.042, c, x, y + 0.019, z - 0.124).as('chrome').rod(0.016, 0.06, '#dfe4ea', x, y + 0.028, z - 0.18, Math.PI / 2 - 0.15);
  }
  if (Shape.low) { s.solid.push(simpleBike(id, paint)); return s; }
  (s.after ||= []).push((group) => {
    const m = bikeMaterial(id, paint), body = new THREE.Mesh(bikeShape(id, 'body'), m), turning = ['front', 'rear'].map((n) => new THREE.Mesh(wheelShape(id, n), m));
    turning.forEach((w, i) => { w.position.set(0, wheels[i][1], wheels[i][0]); w.userData.r = wheels[i][2]; });
    for (const o of [body, ...turning]) o.receiveShadow = true;
    group.add(body, ...turning);
    group.userData.wheels = turning;
    if (BADGE[id]) pair((k) => group.add(new THREE.Mesh(sticker(id, k), textPlate(BADGE[id][0], new THREE.Color(paint).getHSL({}).l > 0.62 ? '#16171b' : '#ffffff', null))));
  });
  return s;
}
// A wheel around its own axle
const rolled = new Map();
function wheelShape(id, n) {
  const key = id + n; if (rolled.has(key)) return rolled.get(key);
  const g = bikeShape(id, n).clone(), [z, y] = REAL.bikes[id].wheels[n === 'front' ? 0 : 1]; g.translate(0, -y, -z); rolled.set(key, g);
  return g;
}
