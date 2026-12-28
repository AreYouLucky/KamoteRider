// The open sea, in pieces of 40 m: a road on legs with a boardwalk on both sides. Battleships, boats, a lighthouse, a kraken.
import * as THREE from 'three';
import { Block, EDGE, PIECE } from './city.js';
import { Shape } from './shape.js';
import { seaMesh } from './sea.js';
import { spun } from './worlds.js';

const DEEP = -1.7; // how far below the road the water lies
const GREY = '#7d8893', DARK = '#4c5661', RED = '#8c2f28';
// The outline of a hull along z, bow towards -z
const hull = (s, k, x, z, col, low, wide = 1) => s.loft([{ z: -19 * k, w: 0.15 * k, a: 1.2 * k, b: 4.4 * k, e: 2 }, { z: -14 * k, w: 1.7 * k * wide, a: 0, b: 3.9 * k, e: 2.6 }, { z: -4 * k, w: 3 * k * wide, a: -0.4 * k, b: 3.3 * k, e: 3 }, { z: 9 * k, w: 3 * k * wide, a: -0.4 * k, b: 3.2 * k, e: 3 }, { z: 17 * k, w: 2.2 * k * wide, a: 0.2 * k, b: 3.3 * k, e: 3 }], col, x, DEEP + low, z);
function battleship(b, x, z, turn) { // turn: which side the guns point to
  const s = b.s.as('steel'), y = DEEP + 3.2; hull(s, 1, x, z, GREY, -0.2);
  s.box(5.7, 0.5, 27, RED, x, DEEP + 0.15, z + 2).box(5.4, 0.2, 30, '#8a7a5e', x, y + 0.1, z + 1);
  const turret = (d, h) => { s.rod(1.5, h, DARK, x, y + h / 2, z + d, 0, 0, 0, 16).box(3.1, 1.2, 3.1, GREY, x, y + h + 0.6, z + d, 0, 0.1, 0); for (const q of [-0.8, 0, 0.8]) s.limb([x + turn * 1.2, y + h + 0.7, z + d + q], [x + turn * 5.2, y + h + 1.5, z + d + q], 0.2, 0.16, DARK); };
  turret(-10, 0.4); turret(-5.6, 1.5); turret(13, 0.4);
  s.box(3.6, 2.6, 8, GREY, x, y + 1.3, z + 2).box(3, 2.2, 5, '#8a95a0', x, y + 3.7, z + 0.6).box(2.4, 1.8, 3, GREY, x, y + 5.7, z).box(2.5, 0.5, 3.1, '#10161d', x, y + 5.9, z).box(3.1, 0.45, 5.1, '#10161d', x, y + 4.1, z + 0.6);
  for (const d of [4.4, 7.4]) s.limb([x, y + 1, z + d], [x, y + 6, z + d + 0.6], 0.8, 0.7, DARK).rod(0.76, 0.5, '#15181c', x, y + 5.9, z + d + 0.6, 0, 0, 0, 14);
  s.limb([x, y + 6, z], [x, y + 11, z], 0.16, 0.08, DARK).box(2.6, 0.12, 0.12, DARK, x, y + 9.3, z).box(1.7, 0.7, 0.2, '#aab4bd', x, y + 8.2, z, 0, 0.5, 0).lamp(0.2, 0.2, 0.2, '#ff3a1c', x, y + 11.1, z, 6, 2.4);
  s.as('cloth').plain(0.05, 1.1, 1.9, '#1f4fa8', x, y + 5.1, z + 15.2).plain(0.05, 0.55, 1.9, '#c4201a', x, y + 4.4, z + 15.2).limb([x, y, z + 14.2], [x, y + 5.8, z + 14.2], 0.05, 0.04, '#d5dae2');
  for (let i = 0; i < 7; i++) s.as('glass').plain(0.05, 0.25, 0.25, '#10161d', x + turn * 2.98, DEEP + 1.9, z - 3 + i * 2);
}
function banca(b, x, z, k, col) { // with outriggers and a sail
  const s = b.s.as('paint'); hull(s, 0.24 * k, x, z, col, 0.1, 0.8); s.box(1.1 * k, 0.1, 5 * k, '#c9a46a', x, DEEP + 0.8 * k, z);
  for (const q of [-1, 1]) { s.as('leather').limb([x + q * 2.6 * k, DEEP + 0.2, z - 3 * k], [x + q * 2.6 * k, DEEP + 0.2, z + 3 * k], 0.08 * k, 0.08 * k, '#d8b67a'); for (const e of [-1.6, 1.6]) s.limb([x, DEEP + 0.9 * k, z + e * k], [x + q * 2.6 * k, DEEP + 0.25, z + e * k], 0.05 * k, 0.05 * k, '#d8b67a'); }
  s.limb([x, DEEP + 0.6 * k, z], [x, DEEP + 6.4 * k, z], 0.08 * k, 0.05 * k, '#7a5638').as('cloth');
  for (let i = 0; i < 5; i++) { const h = 1 - i * 0.18; s.plain(0.05, 0.95 * k, 3.4 * h * k, ['#ff5a3c', '#ffd23f', '#2f9f8f', '#f4efe2', '#3f7fd0'][(i + Math.round(x)) % 5 < 0 ? 0 : Math.abs(i + Math.round(x)) % 5], x, DEEP + (1.7 + i * 0.95) * k, z + 1.7 * h * k); }
}
function buoy(b, x, z, col) { b.s.as('paint').rod(0.7, 0.7, col, x, DEEP + 0.3, z, 0, 0, 0, 16).add(new THREE.CylinderGeometry(0.18, 0.5, 1.6, 12), col, x, DEEP + 1.4, z).rod(0.34, 0.3, '#f4f4f0', x, DEEP + 1.4, z, 0, 0, 0, 12).lamp(0.22, 0.26, 0.22, '#ffd23f', x, DEEP + 2.4, z, 6, 1.6); }
function fin(b, x, z, k = 1) { b.s.as('leather').add(new THREE.ConeGeometry(0.55 * k, 1.5 * k, 4).scale(0.22, 1, 1.15), '#4d5a66', x, DEEP + 0.7 * k, z, 0.35, 0, 0).add(new THREE.ConeGeometry(0.25 * k, 0.8 * k, 4).scale(0.2, 1, 1), '#4d5a66', x, DEEP + 0.35 * k, z + 2.4 * k, 0.4, 0, 0); }
function islet(b, x, z, k) { b.s.as('stone').add(new THREE.SphereGeometry(1, 18, 7, 0, 6.29, 0, 1.6).scale(7 * k, 2.6 * k, 6 * k), '#f1d79c', x, DEEP - 0.6, z).add(new THREE.SphereGeometry(1, 14, 6, 0, 6.29, 0, 1.6).scale(4 * k, 1.6 * k, 3.4 * k), '#6fae4a', x, DEEP + 1.1 * k, z); }
function tentacle(b, x, z, h, side) { // comes out of the water and curls over the boardwalk
  const s = b.s.as('leather'), at = (t) => [x - side * (Math.sin(t * 2.6) * 1.6 + t * t * 5.2), DEEP + Math.sin(Math.min(1.9, t * 2.1)) * h, z + Math.sin(t * 4) * 1.3], n = Shape.low ? 9 : 15;
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, r = (t) => 1.1 * (1 - t) ** 0.8 + 0.12; s.limb(at(a), at(c), r(a), r(c), i % 2 ? '#8e2f6a' : '#a03a78'); const p = at(a), q = r(a); s.ball(q * 0.42, '#f0b8c8', p[0] - side * q * 0.8, p[1], p[2] + q * 0.5, 0.6, 1, 1); }
}
function ocean(seed) {
  const b = new Block(seed * 389 + 31), { r, s, wallS: c } = b;
  b.extra = [seaMesh(EDGE - 1, PIECE), seaMesh(EDGE - 1, PIECE, 1)]; for (const m of b.extra) m.position.y = DEEP;
  for (const side of [-1, 1]) {
    c.plain(0.4, 0.24, PIECE, '#e4e0d4', side * (EDGE + 0.2), 0.13, 0); // nothing of c below the road: it is mirrored in the wet asphalt
    s.as('leather'); for (let i = 0; i < 40; i++) s.plain(3.4, 0.12, 0.94, ['#b98a56', '#a97a48', '#c59864', '#9f7244'][(i * 7) % 4], side * (EDGE + 2.1), 0.02, -19.5 + i);
    s.box(0.3, 0.5, PIECE, '#7a5638', side * (EDGE + 3.7), -0.25, 0);
    for (let i = 0; i < 8; i++) { const z = -17.5 + i * 5, x = side * (EDGE + 3.6); s.limb([x, DEEP - 0.6, z], [x, 1.25, z], 0.19, 0.17, '#6d4c30').rod(0.2, 0.12, '#f4f4f0', x, 1.28, z, 0, 0, 0, 10); for (const [k, q] of [[0, 0.5], [0.5, 1]]) for (const y of [0.55, 1.05]) s.limb([x, y - Math.sin(k * Math.PI) * 0.18, z + k * 5], [x, y - Math.sin(q * Math.PI) * 0.18, z + q * 5], 0.04, 0.04, '#e8dcc0'); } // rope
    const lx = side * (EDGE + 3.3); s.as('steel').limb([lx, 0, side * 10], [lx, 5.4, side * 10], 0.1, 0.07, '#f4f4f0').limb([lx, 5.3, side * 10], [lx - side * 1.5, 5.6, side * 10], 0.06, 0.05, '#f4f4f0').lamp(0.4, 0.4, 0.4, '#ffe9b0', lx - side * 1.5, 5.3, side * 10, 5, 3);
    s.as('rubber').add(new THREE.TorusGeometry(0.42, 0.13, 8, 20).rotateY(1.57), '#ff5a2a', side * (EDGE + 3.5), 0.85, -side * 5);
    buoy(b, side * (EDGE + 9 + r() * 5), (r() - 0.5) * 30, r() < 0.5 ? '#e0281c' : '#1f9f5a');
    for (let i = 0; i < 2; i++) fin(b, side * (EDGE + 8 + r() * 14), (r() - 0.5) * 34, 1 + r() * 0.5);
    banca(b, side * (EDGE + 17 + r() * 12), -10 + r() * 20, 0.9 + r() * 0.5, b.pick(['#e9e4d6', '#2f7fc4', '#d8342c', '#f0b83a']));
  }
  if (seed === 1) battleship(b, EDGE + 28, -1, -1);
  else if (seed === 2) { const x = -(EDGE + 21); islet(b, x, 4, 1.1); for (let i = 0; i < 7; i++) s.as('stone').add(new THREE.DodecahedronGeometry(1 + r()), '#7a7468', x + Math.cos(i) * 6, DEEP + 0.4, 4 + Math.sin(i) * 5.4); for (let i = 0; i < 5; i++) s.as('stone').add(new THREE.CylinderGeometry(1.75 - i * 0.18, 1.93 - i * 0.18, 3, 20), i % 2 ? '#f4f4f0' : '#d8281c', x, 2.4 + i * 3, 4); s.as('steel').rod(1.6, 0.3, '#2a2f36', x, 17.6, 4, 0, 0, 0, 18).as('glass').rod(0.9, 1.7, '#ffe9a0', x, 18.5, 4, 0, 0, 0, 14).lamp(0.8, 0.9, 0.8, '#ffe9a0', x, 18.5, 4, 7, 9).as('paint').add(new THREE.ConeGeometry(1.3, 1.2, 18), '#d8281c', x, 20, 4); battleship(b, EDGE + 62, 3, -1); }
  else if (seed === 3) { for (const [x, z, k] of [[EDGE + 21, -8, 1.2], [-(EDGE + 30), 10, 1.5]]) { islet(b, x, z, k); for (let i = 0; i < 4; i++) b.palm(x + Math.cos(i * 1.7) * 3 * k, z + Math.sin(i * 1.7) * 2.4 * k); } battleship(b, -(EDGE + 40), -4, 1); }
  else { tentacle(b, EDGE + 9.5, -8, 9, 1); tentacle(b, EDGE + 11, 1, 6.5, 1); tentacle(b, -(EDGE + 9.5), 7, 8.5, -1); tentacle(b, -(EDGE + 11), -3, 6, -1); s.as('leather').ball(4.6, '#a03a78', -(EDGE + 19), DEEP + 1.4, 3, 1, 1.15, 1.1); for (const q of [-1, 1]) s.as('plastic').ball(0.95, '#ffe14a', -(EDGE + 15.4), DEEP + 3.6, 3 + q * 1.9).ball(0.5, '#10101a', -(EDGE + 14.7), DEEP + 3.7, 3 + q * 1.9, 0.6, 1.2, 0.6); }
  b.marks(-PIECE / 2, PIECE / 2);
  return b.build();
}
export const OCEAN = { ocean };
