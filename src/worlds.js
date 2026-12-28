// The countries, in pieces of 40 m: USA, Russia, China, Egypt. Rules for them are in lands.js.
import * as THREE from 'three';
import { Block, EDGE, PIECE } from './city.js';
import { Shape } from './shape.js';

const done = (b, marks = true) => { if (marks) b.marks(-PIECE / 2, PIECE / 2); return b.build(); };
export const earth = (b, kind, side, near, far, w = 1.5) => b[kind].plain(w, 0.05, PIECE, near, side * (EDGE + w / 2), 0, 0).plain(75, 0.04, PIECE, far, side * (EDGE + w + 37.5), 0, 0);
// A round body from a list of [radius, height], for domes, vases and lanterns
export const spun = (list, n = 14) => new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), Shape.low ? Math.min(n, 12) : n);
export const prism = (list, depth) => { const s = new THREE.Shape(list.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2); };
const windows = (style, from, n) => [(style % 2) * 0.5, 1 - (Math.floor(style / 2) + 1) * 0.5 + (from % 4) * 0.125, 0.5, 0.125 * n];

// A house front with rows of windows on the road side and on the side towards the rider
function block(b, side, x, z, w, floors, tint, style, { depth = 12, base = 0, fl = 3.2 } = {}) {
  const h = base + floors * fl, cx = side * (x + depth / 2), a = side * x;
  b.wallS.plain(depth, h, w, tint, cx, h / 2, z).plain(depth + 0.4, 0.5, w + 0.3, '#8d857a', cx, h + 0.2, z);
  for (let f = 0; f < floors; f += 4) {
    const n = Math.min(4, floors - f), y = base + f * fl;
    b.front.wall(side, a - side * 0.04, z - w / 2, z + w / 2, y, y + n * fl, windows(style, 0, n), tint);
    b.front.end(Math.min(a, a + side * depth), Math.max(a, a + side * depth), z + w / 2 + 0.04, y, y + n * fl, windows(style, 0, n), tint);
  }
  return h;
}

// ---------- USA ----------
const BRICK = ['#9c4a34', '#a85d42', '#7f3b2c', '#b98a5e', '#8c8f96'];
function flag(b, x, y, z, w = 2.6) {
  const s = b.s.as('cloth'), h = w * 0.56;
  for (let i = 0; i < 7; i++) s.plain(w, h / 7, 0.03, i % 2 ? '#f1eee6' : '#b5202c', x + w / 2, y - h * (i + 0.5) / 7, z);
  s.plain(w * 0.42, h * 0.55, 0.05, '#21386f', x + w * 0.21, y - h * 0.275, z);
  for (let i = 0; i < 9; i++) s.plain(0.07, 0.07, 0.07, '#fff', x + w * (0.07 + (i % 3) * 0.14), y - h * (0.09 + Math.floor(i / 3) * 0.18), z);
}
function escape(b, side, x, z, floors, base) { // iron stairs in a zigzag
  const s = b.s.as('steel'), a = side * (x - 0.6);
  for (let f = 0; f < floors; f++) {
    const y = base + f * 3.2, k = f % 2 ? 1 : -1;
    s.plain(1.1, 0.07, 4.2, '#2a2624', a, y, z).plain(0.05, 0.05, 4.2, '#2a2624', a - side * 0.52, y + 1, z);
    for (const q of [-2, -0.7, 0.7, 2]) s.plain(0.05, 1, 0.05, '#2a2624', a - side * 0.52, y + 0.5, z + q);
    if (f < floors - 1) s.limb([a, y, z - k * 1.6], [a, y + 3.2, z + k * 1.6], 0.05, 0.05, '#2a2624');
  }
}
function liberty(b, x, z) {
  const green = '#7fb09c', dark = '#5f9484', s = b.s;
  b.wallS.plain(8, 2, 8, '#b7a98e', x, 1, z).plain(6, 5, 6, '#c4b699', x, 4.5, z).plain(6.6, 0.5, 6.6, '#a89a7e', x, 7.1, z);
  s.as('stone').add(spun([[0, 0], [2, 0], [1.75, 2.5], [1.35, 5], [1.15, 6.6], [1.2, 7.4], [0.7, 8], [0.42, 8.3], [0, 8.3]], 16), green, x, 7.3, z);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; s.limb([x + Math.cos(a) * 1.95, 7.4, z + Math.sin(a) * 1.95], [x + Math.cos(a) * 1.1, 14, z + Math.sin(a) * 1.1], 0.14, 0.07, dark); }
  s.ball(0.62, green, x, 16.2, z, 0.9, 1.15, 1).rod(0.7, 0.22, dark, x, 16.75, z, 0, 0, 0, 16);
  for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); s.limb([x + Math.cos(a) * 0.6, 16.8, z + 0.1], [x + Math.cos(a) * 1.5, 16.95 + Math.sin(a) * 1.1, z + 0.25], 0.09, 0.02, green); }
  s.limb([x + 0.9, 14.6, z], [x + 1.9, 17.2, z + 0.2], 0.42, 0.28, green).limb([x + 1.9, 17.2, z + 0.2], [x + 1.95, 19.2, z + 0.3], 0.27, 0.2, green).rod(0.34, 0.3, dark, x + 1.95, 19.5, z + 0.3, 0, 0, 0, 12);
  s.lamp(0.42, 0.8, 0.42, '#ffb23c', x + 1.95, 20.1, z + 0.3, 4, 3);
  s.as('stone').limb([x - 0.9, 14.5, z], [x - 1.5, 12.9, z + 0.7], 0.42, 0.3, green).box(0.25, 1.9, 1.2, dark, x - 1.55, 13, z + 0.9, 0.2, 0, 0.25);
}
function usa(seed) {
  const b = new Block(seed * 877 + 3), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'land', side, '#a9a294', '#a8a06a', 4.4);
    b.sidewalk(side, 0, PIECE);
    const open = seed === (side > 0 ? 2 : 4) || seed === (side > 0 ? 3 : 0);
    if (open) continue;
    for (const [z, w] of [[-11, 17.4], [9.2, 18]]) {
      const tall = r() < 0.4, floors = tall ? 9 + Math.floor(r() * 5) : 4 + Math.floor(r() * 3), brick = tall ? b.pick(['#c8d2dc', '#b7a98e', '#8fa3b4']) : b.pick(BRICK), h = block(b, side, EDGE + 4.6, z, w, floors, brick, tall ? 1 : b.pick([0, 2]), { base: 3.4 });
      // Shop floor: big dark windows, a striped awning, a neon bar
      const a = side * (EDGE + 4.55), col = b.pick(['#b5202c', '#1f4f86', '#1f6b4a', '#d3a21c']);
      s.as('glass').plain(0.1, 2.2, w - 2, '#141b24', a, 1.7, z); s.as('cloth');
      for (let i = 0; i < 12; i++) s.plain(1.5, 0.05, (w - 1.5) / 12, i % 2 ? '#efe9dc' : col, a - side * 0.75, 3.05, z - (w - 1.5) / 2 + (i + 0.5) * (w - 1.5) / 12, 0, 0, side * 0.3);
      s.lamp(0.08, 0.14, w - 3, b.pick(['#ff3b52', '#38b6ff', '#ffb21c']), a - side * 0.05, 3.7, z, 2.2, 0);
      if (!tall) { escape(b, side, EDGE + 4.6, z + (r() - 0.5) * 6, floors - 1, 6.6); }
      const x = side * (EDGE + 9.5); // the water tank on the roof
      for (const i of [-1, 1]) for (const k of [-1, 1]) s.as('steel').limb([x + i, h, z + k], [x + i, h + 2.4, z + k], 0.1, 0.1, '#3a3532');
      s.as('leather').rod(1.7, 2.6, '#7a5638', x, h + 3.6, z, 0, 0, 0, 16).add(new THREE.ConeGeometry(1.9, 1.2, 16), '#4f3a2a', x, h + 5.4, z);
    }
    for (const z of [-15, 3]) { // hydrant, letter box, street lamp
      const x = side * (EDGE + 0.9); s.as('paint').rod(0.16, 0.6, '#c4201a', x, 0.5, z, 0, 0, 0, 10).ball(0.17, '#c4201a', x, 0.85, z).rod(0.07, 0.5, '#c4201a', x, 0.6, z, 0, 0, 1.57, 8);
      s.box(0.55, 0.8, 0.5, '#21498f', side * (EDGE + 3.4), 0.85, z + 5).rod(0.27, 0.55, '#21498f', side * (EDGE + 3.4), 1.25, z + 5, 0, 0, 1.57, 12);
    }
  }
  for (const side of [-1, 1]) for (const z of [-10, 10]) { const x = side * (EDGE + 0.8); s.as('steel').limb([x, 0, z], [x, 7.4, z], 0.12, 0.08, '#2c3a33').limb([x, 7.4, z], [x - side * 2.2, 7.9, z], 0.07, 0.05, '#2c3a33').lamp(0.8, 0.1, 0.3, '#ffd59a', x - side * 2.3, 7.85, z, 4, 4); }
  if (seed === 1) { // flags across the street
    for (const side of [-1, 1]) for (const z of [-14, -4, 6, 16]) { const x = side * (EDGE + 3.9); s.as('steel').limb([x, 5.4, z], [x - side * 2.4, 7, z], 0.05, 0.04, '#d8d4c8'); flag(b, side > 0 ? x - 2.7 : x + 0.2, 6.9, z, 2.5); }
  } else if (seed === 2) { // the diner and its giant burger
    const x = EDGE + 11, z = -4;
    b.wallS.plain(26, 0.1, 38, '#77736c', EDGE + 17, 0.02, 0);
    s.as('chrome').box(9, 3.6, 15, '#d5dae2', x, 1.9, z).as('paint').box(9.1, 0.5, 15.1, '#c4201a', x, 3.1, z).box(9.1, 0.5, 15.1, '#c4201a', x, 0.7, z).as('glass').box(9.15, 1.4, 13.6, '#1a2430', x, 1.95, z).box(7.6, 1.4, 15.16, '#1a2430', x, 1.95, z);
    s.lamp(9.3, 0.14, 0.14, '#ff3b52', x, 3.85, z + 7.5, 3, 2).lamp(0.14, 0.14, 15.2, '#38d6ff', x - 4.6, 3.85, z, 3, 2);
    s.as('steel').rod(0.25, 7, '#d8d4c8', EDGE + 4.5, 3.5, 12, 0, 0, 0, 12);
    const y = 7.6, q = EDGE + 4.5; s.as('leather').ball(2, '#c98238', q, y + 1.1, 12, 1, 0.62, 1).rod(2.05, 0.35, '#4a2a18', q, y + 0.45, 12, 0, 0, 0, 24).as('paint').rod(2.2, 0.14, '#6fae3a', q, y + 0.75, 12, 0, 0, 0, 9).box(3.1, 0.1, 3.1, '#ffb91c', q, y + 0.9, 12, 0, 0.6, 0).as('leather').rod(1.95, 0.5, '#c98238', q, y, 12, 0, 0, 0, 24);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, k = Math.sqrt(i / 16) * 1.5; s.ball(0.08, '#f3e2b0', q + Math.cos(a) * k, y + 2.32 - k * k * 0.22, 12 + Math.sin(a) * k); }
    for (const [i, c] of [['#1f6fb0', 0], ['#c4201a', 1], ['#f0c419', 2]].entries()) { const zz = 3 + i * 0.1 + c[1] * 3.4 - 1; s.as('paint').box(4.6, 0.7, 1.9, c[0], EDGE + 19, 0.8, zz + 6).as('glass').box(2.2, 0.6, 1.7, '#141b24', EDGE + 19.2, 1.4, zz + 6); }
  } else if (seed === 3) { b.land.plain(30, 0.06, 38, '#7f9a4c', EDGE + 19.5, 0.02, 0); liberty(b, EDGE + 13, -4); flag(b, EDGE + 5.2, 9, 12, 3.4); s.as('steel').rod(0.09, 9.4, '#d8d4c8', EDGE + 5.1, 4.7, 12, 0, 0, 0, 8); for (const z of [-17, 16]) b.tree(EDGE + 8, z); }
  else { // petrol station
    const x = -(EDGE + 12); b.wallS.plain(26, 0.1, 38, '#77736c', -(EDGE + 17), 0.02, 0);
    s.as('paint').box(11, 0.8, 13, '#f1eee6', x, 5.4, 2).box(11.1, 0.35, 13.1, '#c4201a', x, 5.3, 2).as('steel'); for (const i of [-3.6, 3.6]) for (const k of [-3, 7]) s.rod(0.18, 5, '#d8d4c8', x + i, 2.5, k, 0, 0, 0, 10);
    for (const k of [-1, 5]) s.as('paint').box(0.8, 1.9, 0.7, '#c4201a', x, 1, k).ball(0.42, '#f1eee6', x, 2.3, k).as('glass').box(0.6, 0.5, 0.74, '#141b24', x, 1.4, k);
    b.wallS.plain(8, 3.6, 12, '#e6dcc6', x - 11, 1.8, 0); s.as('glass').plain(0.1, 2, 8, '#141b24', x - 6.96, 1.6, 0); s.lamp(10.6, 0.06, 0.5, '#fff1cf', x, 4.96, 2, 2.4, 5);
    s.as('steel').rod(0.16, 8, '#d8d4c8', -(EDGE + 5), 4, -13, 0, 0, 0, 10).as('paint').rod(1.7, 0.3, '#c4201a', -(EDGE + 5), 8.6, -13, 1.57, 0, 0, 24).rod(1.3, 0.34, '#f1eee6', -(EDGE + 5), 8.6, -13, 1.57, 0, 0, 24);
  }
  return done(b);
}

// ---------- Russia ----------
const SNOW = '#f4f8ff';
function onion(b, x, y, z, k, a, c, twist = true) { // the dome, striped in two colours, with a golden cross on top
  const list = [[0.62, 0], [0.95, 0.35], [1.08, 0.75], [0.98, 1.2], [0.66, 1.65], [0.3, 2.05], [0.1, 2.4], [0, 2.7]].map(([r, h]) => [r * k, h * k]);
  const s = b.s.as('paint').add(spun(list, 18), a, x, y, z);
  if (twist && !Shape.low) for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const p = (t, o) => { const [r, h] = list[t], q = (i + o * 0.16) / 8 * 6.28; return [x + Math.cos(q) * r * 1.01, y + h, z + Math.sin(q) * r * 1.01]; }; s.limb(p(j, j), p(j + 1, j + 1), 0.11 * k, 0.09 * k, c); }
  s.as('chrome').rod(0.05 * k, 1.1 * k, '#ffc94a', x, y + 3.1 * k, z, 0, 0, 0, 6).box(0.5 * k, 0.07, 0.07, '#ffc94a', x, y + 3.2 * k, z).box(0.3 * k, 0.07, 0.07, '#ffc94a', x, y + 3.4 * k, z);
}
function drum(b, x, z, r, h, wall, trim, k, a, c) {
  const s = b.s.as('stone').rod(r, h, wall, x, h / 2, z, 0, 0, 0, 12);
  for (const y of [h * 0.45, h * 0.8, h]) s.rod(r * 1.14, 0.32, trim, x, y, z, 0, 0, 0, 12);
  for (let i = 0; i < 6; i++) { const q = i / 6 * 6.28; s.as('glass').box(0.3, h * 0.2, 0.3, '#1a2430', x + Math.cos(q) * r * 0.93, h * 0.62, z + Math.sin(q) * r * 0.93, 0, -q, 0).as('stone'); }
  onion(b, x, h + 0.1, z, k, a, c);
}
function birch(b, x, z) {
  const { r, s } = b, h = 6 + r() * 3; s.as('leather').limb([x, 0, z], [x + r() * 0.5, h, z], 0.17, 0.07, '#e9e6df');
  for (let i = 0; i < 7; i++) s.plain(0.3, 0.1, 0.3, '#2a2826', x + 0.02 * i, 0.8 + i * h * 0.11, z, 0, r() * 3, 0);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, y = h * (0.45 + r() * 0.5), L = 0.8 + r() * 1.3; s.limb([x + 0.2, y, z], [x + Math.cos(a) * L, y + 0.7 + r(), z + Math.sin(a) * L], 0.05, 0.02, '#8a8078').limb([x + Math.cos(a) * L * 0.6, y + 0.5, z + Math.sin(a) * L * 0.6], [x + Math.cos(a + 0.7) * L * 1.2, y + 1.1, z + Math.sin(a + 0.7) * L * 1.2], 0.03, 0.02, '#a39a90'); }
}
const star = (s, x, y, z, R) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 1.5708; s.add(new THREE.ConeGeometry(R * 0.4, R, 4).translate(0, R * 0.5, 0), '#e3170f', x, y, z, 0, 0, a - 1.5708, 2.2); } };
function kremlin(b, side, z1, z2) { // the red wall with its swallow tails
  const x = side * (EDGE + 6.5), c = b.wallS, len = z2 - z1, mid = (z1 + z2) / 2;
  c.plain(1.8, 5.4, len, '#9c3b2e', x, 2.7, mid).plain(2.1, 0.3, len, '#d8cfc0', x, 4.6, mid);
  for (let z = z1 + 1; z < z2; z += 2) { c.plain(0.5, 1.2, 1.1, '#a6432f', x - side * 0.5, 6, z); for (const k of [-0.33, 0.33]) c.plain(0.5, 0.5, 0.42, '#a6432f', x - side * 0.5, 6.8, z + k); b.soft.plain(0.6, 0.12, 1.2, SNOW, x - side * 0.5, 7.08, z); }
}
function tower(b, x, z) {
  const c = b.wallS, s = b.s;
  c.plain(6, 11, 6, '#a6432f', x, 5.5, z).plain(6.5, 0.5, 6.5, '#e6dccb', x, 11, z).plain(4.4, 4.4, 4.4, '#a6432f', x, 13.4, z).plain(4.8, 0.4, 4.8, '#e6dccb', x, 15.7, z);
  s.as('paint').add(new THREE.ConeGeometry(2.9, 7, 4).rotateY(Math.PI / 4), '#23684d', x, 19.3, z); star(s, x, 23.4, z, 0.95);
  s.as('plastic').rod(1.35, 0.14, '#14161b', x, 13.6, z + 2.24, 1.57, 0, 0, 24).as('chrome').add(new THREE.TorusGeometry(1.35, 0.1, 6, 28), '#ffc94a', x, 13.6, z + 2.3).box(0.1, 1, 0.06, '#ffc94a', x, 14, z + 2.34).box(0.7, 0.1, 0.06, '#ffc94a', x + 0.3, 13.6, z + 2.34);
  s.as('stone').rod(1.4, 0.4, '#1b1512', x, 3.6, z + 2.85, 1.57, 0, 0, 20).box(2.8, 3.6, 0.4, '#1b1512', x, 1.8, z + 2.85);
}
function russia(seed) {
  const b = new Block(seed * 643 + 5), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#e6edf7', SNOW, 1.4);
    for (let i = 0; i < 8; i++) b.soft.add(new THREE.SphereGeometry(1, 10, 5, 0, 6.29, 0, 1.6).scale(1 + r() * 0.7, 0.45 + r() * 0.5, 2.7 + r()), i % 3 ? SNOW : '#dfe8f5', side * (EDGE + 1.5 + r() * 0.4), -0.05, -18 + i * 5.1);
    for (const z of [-12, 8]) { const x = side * (EDGE + 0.9); s.as('steel').limb([x, 0, z], [x, 4.6, z], 0.11, 0.07, '#1d2420').rod(0.3, 0.3, '#1d2420', x, 0.2, z, 0, 0, 0, 10).lamp(0.36, 0.55, 0.36, '#ffd08a', x, 4.9, z, 3.4, 4).as('steel').add(new THREE.ConeGeometry(0.36, 0.35, 8), '#1d2420', x, 5.35, z); }
    for (let i = 0; i < 5; i++) birch(b, side * (EDGE + 3 + r() * 1.6), -17 + i * 8.4 + r() * 3);
  }
  const flats = (side) => { // grey blocks of flats with lights on
    for (const [z, f] of [[-10.5, 5], [10, 9]]) { const h = block(b, side, EDGE + 11, z, 17, f, b.pick(['#c9c0ae', '#b7bcc2', '#d2b99a']), 3, { depth: 11 }); b.soft.plain(11.8, 0.4, 17.5, SNOW, side * (EDGE + 16.5), h + 0.6, z); }
  };
  if (seed === 1) { // the cathedral with all its colours
    const x = EDGE + 15, z = -3, red = '#a8432f', w = '#efe6d4';
    b.wallS.plain(15, 2.6, 17, red, x, 1.3, z).plain(15.4, 0.4, 17.4, w, x, 2.7, z);
    s.as('stone').rod(2.6, 13, red, x, 6.5, z, 0, 0, 0, 8).rod(2.9, 0.5, w, x, 9, z, 0, 0, 0, 8).rod(2.8, 0.5, w, x, 13, z, 0, 0, 0, 8).add(new THREE.ConeGeometry(2.5, 7, 8), '#b8552f', x, 16.6, z); onion(b, x, 20, z, 0.75, '#ffc94a', '#e0a92a', false);
    [[-4.8, 5.5, 9.4, 1.15, '#2f7fc4', '#f3f0e6'], [4.6, 6, 8.6, 1.15, '#2f9a55', '#f0c419'], [-5, -5.6, 8.4, 1.15, '#d8432c', '#2f9a55'], [4.8, -5.4, 9.8, 1.15, '#e6b820', '#2f7fc4'], [-6, 0, 7.2, 0.95, '#1f8a7a', '#f3f0e6'], [0.4, 7.4, 7, 0.95, '#c4304a', '#f3f0e6']].forEach(([dx, dz, h, k, a, c]) => drum(b, x + dx, z + dz, k * 1.25, h, red, w, k * 1.35, a, c));
    kremlin(b, -1, -20, 20);
  } else if (seed === 2) { kremlin(b, -1, -20, 20); tower(b, -(EDGE + 7.2), -2); flats(1); }
  else if (seed === 3) { // an old tank on a stone, and the army is proud of it
    const x = EDGE + 8; b.wallS.plain(5, 2.2, 9, '#8f3a30', x, 1.1, 0).plain(5.6, 0.4, 9.6, '#c9c0ae', x, 2.3, 0);
    s.as('army').box(3, 0.9, 5.8, '#4c5a34', x, 3.5, 0, -0.08).box(1.9, 0.8, 2.3, '#4c5a34', x, 4.3, -0.4).rod(0.13, 4.2, '#3d4a2a', x, 4.7, 3, 1.45, 0, 0, 12).as('rubber'); for (const k of [-1, 1]) s.box(0.65, 0.95, 6.1, '#1f211c', x + k * 1.45, 3.05, 0, -0.08);
    star(s, x - 1.02, 4.35, -0.2, 0.3); star(s, x, 1.3, 4.62, 0.55); flats(-1);
    for (let i = 0; i < 4; i++) { const zz = -15 + i * 10; s.as('steel').limb([EDGE + 3, 0, zz], [EDGE + 3, 6.4, zz], 0.07, 0.05, '#d8d4c8').as('cloth').plain(1.9, 1.3, 0.04, '#c4201a', EDGE + 4, 5.6, zz); }
  } else { // a white church with golden domes
    const x = -(EDGE + 13), z = -2, w = '#f1ece0';
    b.wallS.plain(10, 7.5, 10, w, x, 3.75, z).plain(10.6, 0.4, 10.6, '#d6cbb4', x, 7.6, z).plain(5, 12, 5, w, x, 6, z + 8.5).plain(5.5, 0.4, 5.5, '#d6cbb4', x, 12, z + 8.5);
    for (const [dx, dz, h, k] of [[0, 0, 11.4, 1.8], [-3.4, -3.4, 9.6, 1], [3.4, -3.4, 9.6, 1], [-3.4, 3.4, 9.6, 1], [3.4, 3.4, 9.6, 1], [0, 8.5, 14.4, 1.3]]) { s.as('stone').rod(k * 0.72, h - 7, w, x + dx, 7 + (h - 7) / 2, z + dz, 0, 0, 0, 12); onion(b, x + dx, h, z + dz, k, '#ffc437', '#e0a92a', false); }
    for (const zz of [-5.5, -2, 1.5]) s.as('glass').box(0.1, 2.6, 0.9, '#23303f', x + 5.02, 3.8, zz);
    flats(1);
  }
  return done(b, false);
}

// ---------- China ----------
const RED = '#b3231c', JADE = '#2f7d68', GOLD = '#f0b83a';
function lantern(s, x, y, z, k = 1) { s.add(spun([[0.12, -0.42], [0.36, -0.26], [0.44, 0], [0.36, 0.26], [0.12, 0.42]].map(([r, h]) => [r * k, h * k]), 12), '#ff3a1c', x, y, z, 0, 0, 0, 1.5).as('chrome').rod(0.14 * k, 0.1, GOLD, x, y + 0.45 * k, z, 0, 0, 0, 10).rod(0.14 * k, 0.1, GOLD, x, y - 0.45 * k, z, 0, 0, 0, 10).as('cloth').rod(0.04 * k, 0.4 * k, GOLD, x, y - 0.7 * k, z, 0, 0, 0, 6); }
function roof(b, x, y, z, w, d, h, color = JADE) { // curved up at the corners
  const g = new THREE.BoxGeometry(w, 0.3, d, 8, 1, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = Math.abs(p.getX(i)) / (w / 2), v = Math.abs(p.getZ(i)) / (d / 2), e = Math.max(u, v); p.setY(i, p.getY(i) + h * Math.max(0, 1 - e) ** 1.35 + (u * v) ** 3 * h * 0.42); }
  g.computeVertexNormals(); b.s.as('stone').add(g, color, x, y, z);
  if (Shape.low) for (const i of [-1, 1]) for (const k of [-1, 1]) b.s.as('chrome').ball(0.14, GOLD, x + i * w / 2, y + h * 0.5, z + k * d / 2);
}
function pagoda(b, x, z, floors, k = 1) {
  const s = b.s; b.wallS.plain(9 * k, 1.2, 9 * k, '#b9b2a2', x, 0.6, z); let y = 1.2;
  for (let i = 0; i < floors; i++) {
    const w = (6.4 - i * 0.75) * k, h = (3 - i * 0.16) * k;
    s.as('stone').plain(w * 0.8, h, w * 0.8, '#e9dcc2', x, y + h / 2, z); s.as('paint'); for (const a of [-1, 0, 1]) for (const c of [-1, 1]) { s.rod(0.13 * k, h, RED, x + a * w * 0.41, y + h / 2, z + c * w * 0.41, 0, 0, 0, 8).rod(0.13 * k, h, RED, x + c * w * 0.41, y + h / 2, z + a * w * 0.41, 0, 0, 0, 8); }
    s.lamp(w * 0.34, h * 0.42, w * 0.82, '#ffb861', x, y + h * 0.48, z, 1.1); y += h; roof(b, x, y, z, w * 1.5, w * 1.5, 1.2 * k); y += 0.55 * k;
  }
  s.as('chrome').rod(0.12 * k, 3 * k, GOLD, x, y + 1.8 * k, z, 0, 0, 0, 8); for (let i = 0; i < 4; i++) s.ball((0.42 - i * 0.07) * k, GOLD, x, y + (0.9 + i * 0.6) * k, z, 1, 0.5, 1);
}
function bamboo(b, x, z) {
  const { r, s } = b; s.as('paint');
  for (let i = 0; i < 6; i++) {
    const a = x + (r() - 0.5) * 1.8, c = z + (r() - 0.5) * 1.8, h = 5.5 + r() * 4, tx = (r() - 0.5) * 1.8, tz = (r() - 0.5) * 1.4, at = (t) => [a + tx * t * t, h * t, c + tz * t * t];
    for (let k = 0; k < 4; k++) s.limb(at(k / 4), at((k + 1) / 4), 0.075 - k * 0.011, 0.065 - k * 0.011, k % 2 ? '#7fa045' : '#92b04e');
    for (let k = 0; k < 9; k++) { const [px, py, pz] = at(0.45 + r() * 0.55), q = r() * 6.28, L = 0.8 + r() * 0.7, w = 0.1; b.frond.add([[px, py, pz], [px + Math.cos(q) * L * 0.5 - Math.sin(q) * w, py - 0.05, pz + Math.sin(q) * L * 0.5 + Math.cos(q) * w], [px + Math.cos(q) * L, py - 0.45, pz + Math.sin(q) * L], [px + Math.cos(q) * L * 0.5 + Math.sin(q) * w, py - 0.05, pz + Math.sin(q) * L * 0.5 - Math.cos(q) * w]], [0, 0, 1, 1], b.pick(['#8fb84a', '#76a63f', '#a5c45c'])); }
  }
}
function blossom(b, x, z) {
  const { r, s } = b, h = 2.6 + r(); s.as('leather').limb([x, 0, z], [x + 0.3, h, z], 0.2, 0.12, '#4a3430');
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + r(), e = [x + 0.3 + Math.cos(a) * 1.7, h + 0.7 + r() * 0.9, z + Math.sin(a) * 1.7]; s.limb([x + 0.3, h - 0.2, z], e, 0.09, 0.04, '#4a3430'); for (let k = 0; k < 9; k++) { const q = [e[0] + (r() - 0.5) * 1.9, e[1] + (r() - 0.4) * 1.2, e[2] + (r() - 0.5) * 1.9], w = 0.34 + r() * 0.2, t = r() * 3; b.frond.add([[q[0] - w * Math.cos(t), q[1] - w, q[2] - w * Math.sin(t)], [q[0] + w * Math.cos(t), q[1] - w * 0.6, q[2] + w * Math.sin(t)], [q[0] + w * Math.cos(t), q[1] + w, q[2] + w * Math.sin(t)], [q[0] - w * Math.cos(t), q[1] + w * 0.6, q[2] - w * Math.sin(t)]], [0, 0, 1, 1], b.pick(['#ffb3cd', '#ff9dbf', '#ffd3e2'])); } }
}
function china(seed) {
  const b = new Block(seed * 719 + 11), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'land', side, '#b7a67c', '#6f8f4a', 1.8);
    for (let i = 0; i < 3; i++) bamboo(b, side * (EDGE + 3.4 + r() * 1.8), -16 + i * 13 + r() * 5);
    if (side < 0 || seed % 2) blossom(b, side * (EDGE + 3), 2 + r() * 8);
    for (let i = 0; i < 2; i++) { // the steep green hills
      const w = 6 + r() * 4, h = 13 + r() * 15, g = new THREE.SphereGeometry(1, 12, 9, 0, 6.29, 0, 1.6), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const y = p.getY(k), q = 1 + Math.sin(p.getX(k) * 7 + p.getZ(k) * 5 + i) * 0.1; p.setXYZ(k, p.getX(k) * q * (1.15 - y * 0.35), y ** 0.8 || 0, p.getZ(k) * q * (1.15 - y * 0.35)); }
      g.scale(w, h, w).computeVertexNormals(); b.land.add(g, ['#66865a', '#577a52'][i], side * (EDGE + 25 + r() * 8 + i * 4), -0.3, -10 + i * 20 + r() * 6);
    }
  }
  // The long wall climbs along the right side
  const wx = EDGE + 11, y = (z) => 3.6 + Math.sin(z / PIECE * 6.283) * 1.3, stone = '#b3a78e';
  for (let z = -18; z < 20; z += 4) { const h = y(z), t = (y(z + 2) - y(z - 2)) / 4; b.wallS.plain(4, h, 4.05, stone, wx, h / 2, z).plain(4.4, 0.25, 4.1, '#cbbfa4', wx, h, z, -t); for (const k of [-1, 1]) for (const q of [-1, 1]) b.wallS.plain(0.45, 0.95, 1.1, stone, wx + k * 1.85, h + 0.55, z + q); }
  if (seed % 2 === 0) { b.wallS.plain(6, 9, 6, stone, wx, 4.5, 0).plain(6.6, 0.4, 6.6, '#cbbfa4', wx, 9, 0); for (const k of [-1, 1]) for (const q of [-2.2, 0, 2.2]) { b.wallS.plain(0.5, 1, 1.2, stone, wx + k * 3, 9.6, q).plain(1.2, 1, 0.5, stone, wx + q, 9.6, k * 3); s.as('stone').box(0.2, 1.4, 0.8, '#2c2620', wx - 3.02, 6.4, q).box(0.8, 1.4, 0.2, '#2c2620', wx + q, 6.4, 3.02); } }
  // Red lanterns on strings over the road
  for (const z of [-13, 0, 13]) { const at = (t) => 6.9 - Math.sin(t * Math.PI) * 1.1, W = EDGE + 1.2; for (const k of [-1, 1]) s.as('paint').rod(0.12, 7, RED, k * W, 3.5, z, 0, 0, 0, 10).as('chrome').ball(0.2, GOLD, k * W, 7.1, z); s.as('rubber'); for (let i = 0; i < 8; i++) s.limb([-W + W * 2 * i / 8, at(i / 8), z], [-W + W * 2 * (i + 1) / 8, at((i + 1) / 8), z], 0.025, 0.025, '#3a1512'); for (let i = 1; i < 8; i++) lantern(s, -W + W * 2 * i / 8, at(i / 8) - 0.65, z, 0.85); }
  if (seed === 1) { // the great gate
    const W = EDGE + 1.4, z = 8; for (const k of [-1, 1]) for (const [q, h] of [[0, 9.4], [3.4, 6.8]]) { s.as('paint').rod(0.42, h, RED, k * (W + q), h / 2, z, 0, 0, 0, 14).as('stone').rod(0.7, 1, '#b9b2a2', k * (W + q), 0.5, z, 0, 0, 0, 12); }
    s.as('paint').box(W * 2 + 1, 1.3, 0.6, JADE, 0, 8.3, z).box(W * 2, 0.35, 0.7, GOLD, 0, 7.55, z).box(5, 1.7, 0.7, '#1f3f7a', 0, 9.6, z).box(4.4, 1.2, 0.74, GOLD, 0, 9.6, z); roof(b, 0, 10.5, z, W * 2 + 3, 3.4, 1.7, GOLD);
    for (const k of [-1, 1]) { s.as('paint').box(3.6, 0.9, 0.5, JADE, k * (W + 1.8), 6.1, z); roof(b, k * (W + 2), 7, z, 5.4, 2.8, 1.1, GOLD); }
    for (const k of [-1, 1]) { const x = k * (EDGE + 2.9); s.as('stone').box(1.2, 0.9, 1.6, '#a59c8a', x, 0.45, z + 4).ball(0.55, '#c4baa6', x, 1.4, z + 3.8, 0.9, 1.1, 1.1).ball(0.5, '#c4baa6', x, 2.1, z + 4.3).ball(0.62, '#a59c8a', x, 2.1, z + 4.05, 1, 1, 0.6); } // stone lions
  } else if (seed === 2) pagoda(b, -(EDGE + 11), -4, 5, 1.1);
  else if (seed === 3) { pagoda(b, -(EDGE + 10), 6, 1, 1.3); b.land.plain(0.1, 0.1, 0.1, '#6f8f4a', 0, -1, 0);
    // A golden dragon winds along the grass
    let was = null; for (let i = 0; i < 18; i++) { const at = [-(EDGE + 4.6 + Math.sin(i * 0.75) * 1), 1.2 + Math.sin(i * 0.9) * 0.9, -17 + i * 0.95], w = 0.5 - i * 0.012; if (was) s.as('paint').limb(was, at, w, w, i % 2 ? '#d8291c' : '#f0b83a'); s.add(new THREE.ConeGeometry(0.16, 0.6, 4), JADE, at[0], at[1] + w + 0.15, at[2]); was = at; }
    const [x, h, z] = was; s.box(1, 0.8, 1.3, '#d8291c', x, h + 0.4, z + 0.8).box(0.85, 0.3, 0.9, '#f0b83a', x, h + 0.05, z + 1.4); for (const k of [-1, 1]) s.ball(0.17, '#fff', x + k * 0.4, h + 0.9, z + 1.2).ball(0.08, '#111', x + k * 0.42, h + 0.92, z + 1.35).limb([x + k * 0.3, h + 0.8, z + 0.5], [x + k * 0.7, h + 1.8, z - 0.1], 0.1, 0.03, '#f3e2b0'); }
  else pagoda(b, -(EDGE + 9), -6, 3, 1);
  return done(b);
}

// ---------- Egypt ----------
const SAND = '#e6c084', ROCK = ['#d9b173', '#cfa464', '#e0bb80'];
function pyramid(b, x, z, w, h, cap) {
  const n = Shape.low ? 16 : 16, c = b.wallS; for (let i = 0; i < n; i++) { const k = w * (1 - i / n); c.plain(k, h / n + 0.02, k, ROCK[i % 3], x, h * (i + 0.5) / n, z); }
  if (cap) b.s.as('chrome').add(new THREE.ConeGeometry(w * 0.11, h * 0.13, 4).rotateY(Math.PI / 4), '#ffc94a', x, h * 0.99, z);
}
function obelisk(b, x, z, h) {
  b.wallS.plain(1.8, 0.8, 1.8, '#c99c5c', x, 0.4, z); const s = b.s.as('stone').add(new THREE.CylinderGeometry(0.42, 0.72, h, 4).rotateY(Math.PI / 4), '#d8a868', x, 0.8 + h / 2, z).as('chrome').add(new THREE.ConeGeometry(0.44, 0.9, 4).rotateY(Math.PI / 4), '#ffc94a', x, h + 1.2, z).as('stone');
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const y = 1.7 + i * h * 0.095, w = 0.5 - i * 0.022; s.plain(0.04, 0.3, i % 2 ? 0.34 : 0.16, '#7a5230', x + k * w, y, z).plain(i % 3 ? 0.3 : 0.14, 0.26, 0.04, '#7a5230', x, y, z + k * w); }
}
function sphinx(b, x, z, k, turn = 0) { // lies along z and looks towards the rider
  const s = b.s.as('stone'), g = new THREE.Group(), c = Math.cos(turn), n = Math.sin(turn), at = (a, y, d) => [x + (a * c + d * n) * k, y * k, z + (d * c - a * n) * k], put = (geo, col, a, y, d, ry = 0, rx = 0) => s.add(geo.scale(k, k, k), col, ...at(a, y, d), rx, turn + ry, 0);
  put(new THREE.BoxGeometry(1.7, 0.4, 5), '#c99c5c', 0, 0.2, 0); put(new THREE.SphereGeometry(1, 14, 9).scale(0.72, 0.68, 1.9), '#ddb377', 0, 1, -0.5); put(new THREE.BoxGeometry(1.15, 1.2, 1), '#ddb377', 0, 1.15, 0.9);
  for (const q of [-1, 1]) { put(new THREE.BoxGeometry(0.4, 0.42, 2), '#d2a566', q * 0.46, 0.6, 1.5); put(new THREE.SphereGeometry(0.5, 10, 8).scale(0.7, 1, 1.2), '#d2a566', q * 0.62, 0.8, -1.7); }
  put(new THREE.SphereGeometry(0.42, 14, 12).scale(0.9, 1.15, 0.95), '#e3bb80', 0, 2.35, 1.1); put(prism([[-0.42, 0.6], [0.42, 0.6], [0.78, -0.55], [-0.78, -0.55]], 0.5), '#c4923f', 0, 2.3, 0.88);
  for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(0.9 + i * 0.16, 0.08, 0.54), '#2f5f9a', 0, 2.68 - i * 0.26, 0.88); put(new THREE.BoxGeometry(0.14, 0.42, 0.14), '#c4923f', 0, 1.82, 1.42);
  for (const q of [-1, 1]) put(new THREE.BoxGeometry(0.14, 0.06, 0.05), '#3a2a1c', q * 0.16, 2.42, 1.48);
  return g;
}
function pharaoh(b, x, z, jackal, face) { // sits on his throne and looks across the road
  const s = b.s.as('stone'), skin = jackal ? '#2a2a30' : '#d8a868', gold = '#f0b83a';
  b.wallS.plain(4, 1, 4.6, '#c99c5c', x, 0.5, z).plain(3, 3, 2.2, '#cfa464', x, 2.5, z - 0.9).plain(3, 3.6, 0.6, '#cfa464', x, 5, z - 1.7);
  for (const k of [-1, 1]) s.limb([x + k * 0.75, 4.1, z - 0.6], [x + k * 0.75, 4, z + 1.2], 0.55, 0.48, skin).limb([x + k * 0.75, 4, z + 1.2], [x + k * 0.75, 1.2, z + 1.3], 0.46, 0.36, skin).box(0.8, 0.4, 1.3, skin, x + k * 0.75, 1.2, z + 1.6).limb([x + k * 1.35, 6.9, z - 0.7], [x + k * 1.4, 5, z - 0.3], 0.4, 0.32, skin).limb([x + k * 1.4, 5, z - 0.3], [x + k * 0.8, 4.7, z + 0.9], 0.3, 0.26, skin);
  s.loft([{ z: 0, w: 0.95, a: -0.6, b: 0.6, e: 2.6 }, { z: 1.6, w: 1.25, a: -0.65, b: 0.65, e: 2.6 }, { z: 2.7, w: 1.4, a: -0.55, b: 0.55, e: 2.6 }], skin, x, 4.3, z - 0.7, -Math.PI / 2).as('paint').rod(1.25, 0.35, gold, x, 7, z - 0.7, 0, 0, 0, 20).rod(1.0, 0.36, '#2f5f9a', x, 7.12, z - 0.7, 0, 0, 0, 20).as('stone').box(2.2, 0.9, 1.9, '#efe6cf', x, 4.4, z);
  if (jackal) { s.ball(0.75, skin, x, 8.3, z - 0.6, 0.85, 1, 1).limb([x, 8.2, z], [x, 7.9, z + 1.3], 0.42, 0.2, skin); for (const k of [-1, 1]) s.add(new THREE.ConeGeometry(0.28, 1.5, 6), skin, x + k * 0.4, 9.5, z - 0.7).as('paint').ball(0.09, gold, x + k * 0.42, 8.5, z).as('stone'); }
  else { s.ball(0.75, skin, x, 8.2, z - 0.4, 0.88, 1.1, 1); s.as('paint').add(prism([[-0.8, 1], [0.8, 1], [1.35, -1], [-1.35, -1]], 1), gold, x, 8.2, z - 0.9); for (let i = 0; i < 6; i++) s.box(1.7 + i * 0.18, 0.13, 1.06, '#2f5f9a', x, 9 - i * 0.32, z - 0.9); s.box(0.24, 0.9, 0.24, '#2f5f9a', x, 7.1, z + 0.35).as('stone'); for (const k of [-1, 1]) s.box(0.24, 0.1, 0.06, '#1c1712', x + k * 0.27, 8.35, z + 0.32); }
}
function egypt(seed) {
  const b = new Block(seed * 401 + 23), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#ecca90', SAND, 1.6);
    for (let i = 0; i < 4; i++) { const g = new THREE.SphereGeometry(1, 14, 6, 0, 6.29, 0, 1.6).scale(5 + r() * 6, 0.6 + r() * 1.2, 4 + r() * 4); b.soft.add(g, ['#e9c78c', '#e2bb7c'][i % 2], side * (EDGE + 9 + r() * 20), -0.05, (r() - 0.5) * 32); }
    for (let i = 0; i < 3; i++) b.palm(side * (EDGE + 3.2 + r() * 2.6), -15 + i * 13 + r() * 6);
    for (const z of seed === 1 ? [-15, -5, 5, 15] : [side > 0 ? -12 : 12]) sphinx(b, side * (EDGE + 2.6), z, 0.62, -side * 0.5); // the avenue of little sphinxes
    for (let i = 0; i < 2; i++) { const x = side * (EDGE + 6 + r() * 5), z = -14 + i * 22 + r() * 5, h = 2 + r() * 5; b.wallS.plain(1.8, 0.5, 1.8, '#c99c5c', x, 0.25, z); s.as('stone').rod(0.62, h, ROCK[i], x, 0.5 + h / 2, z, 0, 0, 0, 14); if (h > 4) s.add(spun([[0.6, 0], [1.1, 0.9], [1.15, 1.1], [0, 1.1]], 14), '#c99c5c', x, h + 0.5, z); else s.rod(0.62, 2.4, ROCK[2], x + 1.6, 0.6, z + 1, 1.57, 0.6, 0, 14); } // columns, some fallen
  }
  if (seed === 1) { pyramid(b, EDGE + 25, -2, 30, 21, true); pyramid(b, -(EDGE + 24), 6, 20, 14); }
  else if (seed === 2) { // through the temple gate
    for (const k of [-1, 1]) { const x = k * (EDGE + 4.3); s.as('stone').add(new THREE.CylinderGeometry(3.6, 4.5, 11, 4).rotateY(Math.PI / 4).scale(1, 1, 0.62), '#d9b173', x, 5.5, 0); b.wallS.plain(5.8, 0.7, 3.8, '#c99c5c', x, 11.2, 0);
      s.as('paint'); for (const [i, c] of ['#b5432c', '#2f5f9a', '#f0b83a'].entries()) s.box(5.4 - i * 0.05, 0.3, 3.4, c, x, 10.2 - i * 0.42, 0); s.as('stone'); // painted bands
      for (let row = 0; row < 3; row++) for (let q = 0; q < 4; q++) s.plain(0.35, 1.1 - (q % 2) * 0.3, 0.1, '#7a5230', x - 1.6 + q * 1.05, 3 + row * 2.1, 2.36 - row * 0.2).ball(0.22, '#7a5230', x - 1.6 + q * 1.05, 3.8 + row * 2.1, 2.3 - row * 0.2, 1, 1, 0.3); }
    b.wallS.plain(EDGE * 2 + 2, 1.7, 2.6, '#d9b173', 0, 8.6, 0).plain(EDGE * 2 + 2.6, 0.5, 3.2, '#c99c5c', 0, 9.7, 0); s.as('chrome').rod(0.75, 0.3, '#ffc94a', 0, 8.7, 1.4, 1.57, 0, 0, 24).as('paint'); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) s.box(1.5 - i * 0.12, 0.2, 0.2, i % 2 ? '#2f5f9a' : '#b5432c', k * (1.6 + i * 0.12), 9.05 - i * 0.22, 1.4, 0, 0, k * 0.12); // winged sun
    for (const k of [-1, 1]) obelisk(b, k * (EDGE + 3), 13, 10);
  } else if (seed === 3) { for (const z of [-11, 0, 11]) pharaoh(b, EDGE + 6.6, z, z === 0, -1); obelisk(b, -(EDGE + 4), -8, 12); pyramid(b, -(EDGE + 26), 2, 26, 18); }
  else { sphinx(b, -(EDGE + 13), -3, 3.6, 0.25); pyramid(b, EDGE + 23, 4, 24, 17, true); obelisk(b, EDGE + 4, -9, 9); }
  return done(b);
}
export const COUNTRIES = { usa, russia, china, egypt };
