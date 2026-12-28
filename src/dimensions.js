// The other dimensions, in pieces of 40 m: alien planet, heaven, hell, rainbow land. Rules for them are in lands.js.
import * as THREE from 'three';
import { Block, EDGE, PIECE } from './city.js';
import { Shape } from './shape.js';
import { earth, spun, prism } from './worlds.js';

const done = (b) => { b.marks(-PIECE / 2, PIECE / 2); return b.build(); };
const half = (R, r, n = 28, arc = Math.PI) => new THREE.TorusGeometry(R, r, Shape.low ? 6 : 12, Shape.low ? 24 : n, arc); // an arch, standing across the road
const drops = (b, side, kind, list, n, flat = 0.3) => { for (let i = 0; i < n; i++) b[kind].add(new THREE.SphereGeometry(1, 12, 7, 0, 6.29, 0, 1.6).scale(4 + b.r() * 6, 4 * flat * (0.5 + b.r()), 4 + b.r() * 5), list[i % list.length], side * (EDGE + 9 + b.r() * 22), -0.1, (b.r() - 0.5) * 34); };

// ---------- Alien planet ----------
function crystal(b, x, z, k, c) { for (let i = 0; i < 5; i++) { const a = i * 2.4, h = k * (1.4 + b.r() * 2.2), t = 0.18 + i * 0.09; b.s.as('glass').add(new THREE.ConeGeometry(0.32 * k, h, 6).translate(0, h / 2, 0), c, x + Math.cos(a) * 0.3 * k, -0.1, z + Math.sin(a) * 0.3 * k, Math.sin(a) * t, 0, -Math.cos(a) * t, 0.9); } }
function mushroom(b, x, z, h, c, dot) {
  const s = b.s.as('cloth'), R = h * 0.42, lean = (b.r() - 0.5) * 0.8;
  s.limb([x, 0, z], [x + lean * 0.4, h * 0.5, z], h * 0.075, h * 0.05, '#c9b7e0').limb([x + lean * 0.4, h * 0.5, z], [x + lean, h, z], h * 0.05, h * 0.07, '#c9b7e0');
  s.as('paint').add(spun([[0, 0.62], [0.35, 0.58], [0.72, 0.38], [1, 0.02], [0.9, -0.06], [0.5, 0.06], [0, 0.1]].map(([r, y]) => [r * R, y * R]).reverse(), 18), c, x + lean, h, z);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.3 + (i % 3) * 0.23; s.add(new THREE.SphereGeometry(R * 0.09, 8, 6), dot, x + lean + Math.cos(a) * R * q, h + R * (0.6 - q * q * 0.52), z + Math.sin(a) * R * q, 0, 0, 0, 2.2); }
  s.lamps.push({ x: x + lean, y: h - 0.3, z, color: new THREE.Color(dot).multiplyScalar(0.35), size: R * 3 });
}
function saucer(b, x, y, z, k, tilt = 0) {
  const s = b.s.as('chrome'), at = (g, c, gain = 0) => s.add(g.scale(k, k, k), c, x, y, z, tilt, 0, tilt * 0.6, gain);
  at(spun([[0, -0.5], [1.4, -0.42], [3.4, 0], [3.5, 0.12], [1.6, 0.55], [0, 0.6]], 28), '#aab4c4'); s.as('glass'); at(new THREE.SphereGeometry(1.25, 18, 10, 0, 6.29, 0, 1.6).translate(0, 0.5, 0), '#5cffc0', 0.6);
  s.as('paint'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; at(new THREE.SphereGeometry(0.17, 8, 6).translate(Math.cos(a) * 2.7, 0.02, Math.sin(a) * 2.7), i % 2 ? '#ff4ad8' : '#62ff8a', 4); }
}
function alien(seed) {
  const b = new Block(seed * 733 + 5), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#7a4f9c', '#5d3b86', 1.8); drops(b, side, 'soft', ['#6d4594', '#553479', '#7d56a6'], 5, 0.35);
    for (let i = 0; i < 4; i++) mushroom(b, side * (EDGE + 3.6 + r() * 11), -16 + i * 10 + r() * 5, 3 + r() * 6, b.pick(['#e0489a', '#3fb8a8', '#f08a3c', '#8a5cf0']), b.pick(['#8dffb0', '#ffe25c', '#7ae8ff']));
    for (let i = 0; i < 5; i++) crystal(b, side * (EDGE + 1.7 + r() * 9), -17 + i * 8.5, 0.5 + r() * 0.8, b.pick(['#3af0d0', '#c05cff', '#5ca8ff']));
    for (let i = 0; i < 3; i++) { const x = side * (EDGE + 2.6 + r() * 5), z = (r() - 0.5) * 36; let p = [x, 0, z]; for (let k = 1; k <= 7; k++) { const q = [x + Math.sin(k * 0.8 + i) * 0.5, k * 0.5, z + Math.cos(k * 0.9) * 0.4]; s.as('cloth').limb(p, q, 0.24 - k * 0.028, 0.22 - k * 0.028, k % 2 ? '#2f9a8a' : '#37b59f'); p = q; } s.add(new THREE.SphereGeometry(0.24, 10, 8), '#ffe25c', ...p, 0, 0, 0, 3); } // tentacles with a light at the end
  }
  if (seed === 1) { saucer(b, EDGE + 13, 3.2, -4, 2.4, 0.32); for (let i = 0; i < 6; i++) b.wallS.add(new THREE.DodecahedronGeometry(1 + r()), '#4a3166', EDGE + 7 + r() * 10, 0.3, -12 + r() * 16); } // it did not land well
  else if (seed === 2) { s.as('stone').add(half(EDGE + 4.4, 1.5, 20), '#5a3f7e', 0, -1, 0); for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.31; crystal(b, Math.cos(a) * (EDGE + 3), 0, 0.01, '#3af0d0'); s.add(new THREE.OctahedronGeometry(0.5 + r() * 0.4), i % 2 ? '#3af0d0' : '#ff6ad8', Math.cos(a) * (EDGE + 3.1), -1 + Math.sin(a) * (EDGE + 3.1), 1.1, 0, 0, a, 1.8); } }
  else if (seed === 3) { for (const [x, z, k] of [[-(EDGE + 12), 0, 1.5], [-(EDGE + 20), -11, 1], [-(EDGE + 17), 12, 0.9]]) { s.as('chrome').add(new THREE.SphereGeometry(4 * k, 20, 12, 0, 6.29, 0, 1.6), '#c3ccdb', x, 0, z).as('glass').rod(4.05 * k, 0.8 * k, '#1b2438', x, 1.4 * k, z, 0, 0, 0, 24).lamp(1.4 * k, 1.8 * k, 0.2, '#5cffc0', x + 3.75 * k, 1 * k, z, 3, 3); } s.as('steel').rod(0.14, 11, '#aab4c4', -(EDGE + 6), 5.5, 8, 0, 0, 0, 8).add(new THREE.SphereGeometry(2, 18, 8, 0, 6.29, 0, 0.9).rotateX(2.2), '#d5dae2', -(EDGE + 6), 11.5, 8); } // the town
  else if (seed === 4) { saucer(b, -(EDGE + 6), 11, 5, 1.7, 0.1); saucer(b, EDGE + 11, 14, -9, 1.2, -0.12); }
  else for (const k of [-1, 1]) mushroom(b, k * (EDGE + 6), k * 6, 12, seed % 2 ? '#e0489a' : '#8a5cf0', '#ffe25c');
  return done(b);
}

// ---------- Heaven ----------
const GOLD = '#ffcb4a', MARBLE = '#fbf6ea';
// Clouds carry their own light: white above, a soft blue below
const HIGH = new THREE.Color('#ffffff'), DEEP = new THREE.Color('#a9bbea'), mixed = new THREE.Color();
function cloudAt(b, x, y, z, k) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, q = i ? 1 : 0, g = new THREE.SphereGeometry(1.1 * k * (1 - (i % 3) * 0.16), Shape.low ? 9 : 14, Shape.low ? 6 : 9).scale(1.15, 0.62, 1);
    b.s.add(g, '#fff', x + Math.cos(a) * q * k, y + (i % 2) * 0.2 * k, z + Math.sin(a) * q * k * 0.8, 0, 0, 0, 1);
    const m = b.s.lit.at(-1).attributes; for (let j = 0; j < m.color.count; j++) { const f = Math.min(1, Math.max(0, m.normal.getY(j) * 0.55 + 0.5 + (m.normal.getZ(j) + 0.2) * 0.12)); mixed.lerpColors(DEEP, HIGH, f).multiplyScalar(1.15).toArray(m.color.array, j * 3); }
  }
}
function column(b, x, z, h) {
  b.s.as('stone').rod(0.85, 0.4, MARBLE, x, 0.2, z, 0, 0, 0, 18).rod(0.5, h, MARBLE, x, h / 2, z, 0, 0, 0, 18).rod(0.62, 0.3, GOLD, x, 0.55, z, 0, 0, 0, 18).rod(0.66, 0.3, GOLD, x, h - 0.2, z, 0, 0, 0, 18).box(1.7, 0.35, 1.7, MARBLE, x, h + 0.15, z);
  if (!Shape.low) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; b.s.plain(0.05, h - 1, 0.05, '#ddd3bd', x + Math.cos(a) * 0.5, h / 2, z + Math.sin(a) * 0.5); }
}
export function wing(s, side, x, y, z, k, color = '#ffffff') { for (let i = 0; i < 7; i++) { const a = 0.95 - i * 0.24, l = (1.7 - i * 0.13) * k; s.add(new THREE.SphereGeometry(1, 10, 6).scale(l / 2, 0.15 * k, 0.05 * k).translate(l / 2, 0, 0), i % 2 ? color : '#e9edf8', x, y - i * 0.06 * k, z + i * 0.035 * k, 0, side > 0 ? -0.35 : Math.PI + 0.35, side > 0 ? a : -a); } }
function angel(b, x, z, k, turn) { // a statue with a trumpet
  const s = b.s.as('stone'), y = 1.6; b.wallS.plain(2.6 * k, 1.6, 2.6 * k, '#efe6d2', x, 0.8, z);
  s.add(spun([[0, 2.9], [0.3, 2.85], [0.42, 2.5], [0.34, 2], [0.55, 1.1], [0.95, 0], [0, 0]].map(([a, h]) => [a * k, h * k]).reverse(), 16), MARBLE, x, y, z).ball(0.33 * k, MARBLE, x, y + 3.2 * k, z).limb([x, y + 2.5 * k, z], [x - turn * 0.9 * k, y + 2.9 * k, z + 0.5 * k], 0.14 * k, 0.1 * k, MARBLE);
  s.as('chrome').limb([x - turn * 0.3 * k, y + 3.15 * k, z + 0.3 * k], [x - turn * 1.7 * k, y + 3.5 * k, z + 0.8 * k], 0.05 * k, 0.22 * k, GOLD).add(new THREE.TorusGeometry(0.36 * k, 0.045 * k, 8, 24).rotateX(1.57), GOLD, x, y + 3.75 * k, z, 0, 0, 0, 2);
  s.as('cloth'); wing(s, 1, x + 0.2 * k, y + 2.5 * k, z - 0.35 * k, 1.5 * k); wing(s, -1, x - 0.2 * k, y + 2.5 * k, z - 0.35 * k, 1.5 * k);
}
function heaven(seed) {
  const b = new Block(seed * 619 + 9), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#ffffff', '#eef1fb', 1.5); drops(b, side, 'soft', ['#ffffff', '#f4f3fb', '#e6ebfa'], 7, 0.6);
    for (let i = 0; i < 4; i++) cloudAt(b, side * (EDGE + 4 + r() * 9), 0.2, -16 + i * 10 + r() * 4, 0.9 + r() * 1.3);
    for (let i = 0; i < 3; i++) cloudAt(b, side * (EDGE + 5 + r() * 22), 8 + r() * 12, (r() - 0.5) * 34, 1.6 + r() * 2);
    for (const z of [-10, 10]) { column(b, side * (EDGE + 2.6), z, 7); }
    if (seed % 2) b.wallS.plain(1.5, 0.7, 21, MARBLE, side * (EDGE + 2.6), 7.7, 0);
    s.as('chrome'); for (let i = 0; i < 9; i++) s.rod(0.06, 1, GOLD, side * (EDGE + 0.8), 0.5, -18 + i * 4.5, 0, 0, 0, 6).ball(0.13, GOLD, side * (EDGE + 0.8), 1.08, -18 + i * 4.5); s.plain(0.06, 0.06, PIECE, GOLD, side * (EDGE + 0.8), 0.85, 0);
  }
  if (seed === 2) { // the gate
    for (const k of [-1, 1]) { column(b, k * (EDGE + 1.6), 0, 11); s.as('chrome'); for (let i = 0; i < 7; i++) s.limb([k * (EDGE + 2.3 + i * 0.75), 0, 0.6 + i * 0.5], [k * (EDGE + 2.3 + i * 0.75), 7 - Math.abs(3 - i) * 0.5, 0.6 + i * 0.5], 0.07, 0.05, GOLD); s.limb([k * (EDGE + 2.3), 5, 0.6], [k * (EDGE + 6.8), 5, 3.6], 0.08, 0.08, GOLD).limb([k * (EDGE + 2.3), 1.4, 0.6], [k * (EDGE + 6.8), 1.4, 3.6], 0.08, 0.08, GOLD); }
    s.as('chrome').add(half(EDGE + 1.6, 0.35).scale(1, 0.42, 1), GOLD, 0, 11.2, 0).add(half(EDGE + 0.6, 0.12).scale(1, 0.36, 1), GOLD, 0, 11.2, 0); for (let i = 0; i < 13; i++) { const a = -0.1 + (i + 0.5) / 13 * 3.3; s.limb([0, 11.2, 0], [Math.cos(a) * 5.4, 11.2 + Math.sin(a) * 2.6, 0], 0.07, 0.03, GOLD); } s.add(new THREE.SphereGeometry(0.9, 18, 12), '#fff2c0', 0, 11.6, 0.2, 0, 0, 0, 2.4);
  } else if (seed === 1) { angel(b, EDGE + 6.5, -4, 1.7, 1); angel(b, -(EDGE + 6.5), 6, 1.7, -1); }
  else if (seed === 3) { const x = EDGE + 20; for (let i = 0; i < 7; i++) b.wallS.plain(24 - i * 1.8, 0.6, 26 - i * 1.8, MARBLE, x, 0.3 + i * 0.6, 0); for (const z of [-7, -3.5, 0, 3.5, 7]) { s.as('stone').rod(0.6, 7, MARBLE, x - 5.4, 7.7, z, 0, 0, 0, 16).rod(0.6, 7, MARBLE, x + 5, 7.7, z, 0, 0, 0, 16); } b.wallS.plain(13, 1, 18, '#efe6d2', x, 11.7, 0); s.as('stone').add(prism([[-9.4, 0], [9.4, 0], [0, 4]], 13).rotateY(Math.PI / 2), MARBLE, x, 12.2, 0).as('chrome').ball(1, GOLD, x, 16.8, 0); angel(b, -(EDGE + 6), -8, 1.4, -1); } // a temple
  else if (seed === 4) { const x = -(EDGE + 9); s.as('chrome').limb([x - 2.5, 0.4, 0], [x - 2.5, 8, 0], 0.5, 0.3, GOLD).limb([x - 2.5, 0.8, 0], [x + 2.6, 2.6, 0], 0.55, 0.4, GOLD); s.add(half(2.6, 0.3, 20, 3.6), GOLD, x, 7.4, 0); for (let i = 0; i < 8; i++) s.limb([x - 2 + i * 0.55, 1.3 + i * 0.2, 0], [x - 2 + i * 0.55, 9.4 - Math.abs(2.5 - i) * 0.3, 0], 0.03, 0.03, '#fff4d0'); } // a harp for a giant
  return done(b);
}

// ---------- Hell ----------
const BONE = '#e2d5b4';
function skull(b, x, y, z, k, turn = 0) {
  const s = b.s.as('stone'), c = Math.cos(turn), n = Math.sin(turn), put = (g, col, a, h, d, gain = 0) => s.add(g.scale(k, k, k), col, x + (a * c + d * n) * k, y + h * k, z + (d * c - a * n) * k, 0, turn, 0, gain);
  put(new THREE.SphereGeometry(1, 20, 14).scale(1, 0.95, 1.12), BONE, 0, 1.5, 0); put(new THREE.BoxGeometry(1.15, 0.7, 0.9), BONE, 0, 0.6, 0.62);
  for (const q of [-1, 1]) { put(new THREE.SphereGeometry(0.32, 12, 9).scale(1, 1.1, 0.5), '#120605', q * 0.4, 1.42, 0.97); put(new THREE.SphereGeometry(0.15, 10, 8), '#ff5a14', q * 0.4, 1.42, 1.06, 6); put(new THREE.ConeGeometry(0.24, 1.3, 8).translate(0, 0.65, 0).rotateZ(-q * 0.75), '#3a1512', q * 0.7, 2.1, 0.1); }
  put(new THREE.ConeGeometry(0.15, 0.3, 4), '#120605', 0, 1.06, 1.08); for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(0.15, 0.3, 0.1), i % 2 ? '#f4ead0' : '#cdbd98', -0.45 + i * 0.18, 0.42, 1.08);
}
function brazier(b, x, z, k = 1) { const s = b.s.as('steel'); for (let i = 0; i < 3; i++) { const a = i * 2.1; s.limb([x + Math.cos(a) * 0.7 * k, 0, z + Math.sin(a) * 0.7 * k], [x + Math.cos(a) * 0.35 * k, 2 * k, z + Math.sin(a) * 0.35 * k], 0.07 * k, 0.07 * k, '#1c1416'); } s.add(spun([[0.2, 0], [0.75, 0.3], [0.9, 0.65], [0.8, 0.65], [0, 0.4]].map(([r, y]) => [r * k, y * k]), 14), '#2a1c1c', x, 1.9 * k, z); for (let i = 0; i < 5; i++) { const a = i * 2.4, h = (0.8 + b.r() * 0.9) * k; s.add(new THREE.ConeGeometry(0.28 * k, h, 7).translate(0, h / 2, 0), i % 2 ? '#ff7a1a' : '#ffc23a', x + Math.cos(a) * 0.32 * k, 2.35 * k, z + Math.sin(a) * 0.32 * k, 0, 0, 0, 3.2); } s.lamps.push({ x, y: 3 * k, z, color: new THREE.Color('#ff6a1c').multiplyScalar(0.8), size: 7 * k }); }
function hell(seed) {
  const b = new Block(seed * 541 + 13), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#4a2420', '#37191a', 1.8); drops(b, side, 'soft', ['#3a1b1b', '#4f2723', '#2b1416'], 5, 0.5);
    // A river of lava, with stones swimming in it
    const lx = side * (EDGE + 7.5); for (let i = 0; i < 10; i++) { const z = -18 + i * 4, w = 3.2 + Math.sin(i * 1.57) * 0.9; s.as('paint').add(new THREE.BoxGeometry(w, 0.08, 4.1), '#ff5210', lx + Math.sin(i * 0.63) * 0.9, 0.09, z, 0, 0, 0, 2.4).add(new THREE.BoxGeometry(w * 0.45, 0.09, 4.1), '#ffb52e', lx + Math.sin(i * 0.63) * 0.9, 0.1, z, 0, 0, 0, 3); }
    s.lamps.push({ x: lx, y: 1, z: -8, color: new THREE.Color('#ff5210').multiplyScalar(0.5), size: 13 }, { x: lx, y: 1, z: 9, color: new THREE.Color('#ff5210').multiplyScalar(0.5), size: 13 });
    for (let i = 0; i < 6; i++) { const x = side * (EDGE + (i % 2 ? 11.5 : 2.6) + r() * (i % 2 ? 12 : 1.8)), h = i % 2 ? 6 + r() * 10 : 1.4 + r() * 2.2; b.wallS.add(new THREE.ConeGeometry(h * 0.24, h, 6).translate(0, h / 2, 0), ['#3b1d1d', '#2a1518', '#54302a'][i % 3], x, -0.2, -17 + i * 6.4 + r() * 3, (r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.4); }
    brazier(b, side * (EDGE + 1.5), side * 9);
    for (let i = 0; i < 2; i++) { const x = side * (EDGE + 3.2 + r()), z = -9 + i * 17; s.as('leather').limb([x, 0, z], [x + 0.2, 2.6, z], 0.22, 0.12, '#1a0f10'); for (let k = 0; k < 5; k++) { const a = k * 1.3; s.limb([x + 0.2, 1.5 + k * 0.28, z], [x + 0.2 + Math.cos(a) * 1.2, 2.6 + k * 0.42, z + Math.sin(a) * 1.2], 0.08, 0.02, '#1a0f10'); } } // dead trees
  }
  if (seed === 1) { skull(b, EDGE + 13, 0, -3, 4.6, -0.5); skull(b, -(EDGE + 3), 0, 14, 0.8, 0.6); }
  else if (seed === 2) { for (let i = 0; i < 5; i++) { const z = -14 + i * 7, R = EDGE + 2.8 - Math.abs(2 - i) * 0.3; s.as('stone').add(half(R, 0.42, 22), BONE, 0, 0, z); s.ball(0.75, BONE, 0, R, z, 1, 0.8, 1.3); } } // through the ribs
  else if (seed === 3) { for (const k of [-1, 1]) { const x = k * (EDGE + 3); b.wallS.plain(4, 12, 4, '#3b1d1d', x, 6, 0).plain(4.6, 0.8, 4.6, '#241113', x, 12.2, 0); let p = [x, 12.6, 0]; for (let i = 1; i <= 5; i++) { const q = [x + k * Math.sin(i * 0.5) * 2.2 - k * (i > 3 ? (i - 3) * 1.2 : 0), 12.6 + i * 1.1, 0]; s.as('stone').limb(p, q, 0.85 - i * 0.15, 0.7 - i * 0.13, '#1c0d0f'); p = q; } skull(b, x, 6.6, 2.1, 0.9); }
    b.wallS.plain(EDGE * 2 + 3, 2, 2.4, '#3b1d1d', 0, 10, 0); s.as('steel'); for (let i = 0; i < 13; i++) s.add(new THREE.ConeGeometry(0.28, 1.5, 6).rotateX(Math.PI), '#1a1416', -8.4 + i * 1.4, 8.3, 0); s.lamp(11, 0.25, 0.2, '#ff3a10', 0, 10, 1.3, 4, 0); }
  else if (seed === 4) { const x = -(EDGE + 14), h = 13; b.wallS.add(new THREE.CylinderGeometry(3, 11, h, 12).translate(0, h / 2, 0), '#3b1d1d', x - 4, 0, 0); s.as('paint').add(new THREE.CylinderGeometry(2.7, 2.7, 0.3, 14), '#ffb52e', x - 4, h, 0, 0, 0, 0, 3.4); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.42; s.limb([x - 4 + Math.cos(a) * 3, h, Math.sin(a) * 3], [x - 4 + Math.cos(a) * 8, 4.6, Math.sin(a) * 8], 0.35, 0.5, '#ff5210'); } s.lamps.push({ x: x - 4, y: h + 1, z: 0, color: new THREE.Color('#ff6a1c'), size: 16 }); } // a volcano
  else { const x = (seed % 2 ? 1 : -1) * (EDGE + 5); s.as('steel').add(spun([[0, 0], [1.6, 0.2], [2.1, 1.2], [1.8, 2.2], [2, 2.4], [1.7, 2.4], [0, 2]], 18), '#201a1c', x, 0.6, 0).as('paint').rod(1.7, 0.1, '#7cff3a', x, 2.75, 0, 0, 0, 0, 18); brazier(b, x, 6, 1.4); }
  return done(b);
}

// ---------- Rainbow land ----------
export const SWEET = ['#ff4d5e', '#ff9a2e', '#ffe14a', '#52d66a', '#3fa8ff', '#a45cff'];
function lolly(b, x, z, h, a, c) { const s = b.s.as('paint'), R = h * 0.24; s.limb([x, 0, z], [x, h, z], 0.1, 0.1, '#fff').add(new THREE.CylinderGeometry(R, R, 0.35, 22).rotateX(1.57), a, x, h + R * 0.7, z); let p; for (let i = 0; i <= 22; i++) { const t = i / 22, w = t * 15, q = [x + Math.cos(w) * R * t * 0.94, h + R * 0.7 + Math.sin(w) * R * t * 0.94, z + 0.19]; if (p && !(Shape.low && i % 2)) s.limb(p, q, 0.075, 0.075, c); if (!(Shape.low && i % 2)) p = q; } }
function cane(b, x, z, h, side) { const s = b.s.as('paint'), pts = []; for (let i = 0; i <= 9; i++) pts.push([x, h * i / 9, z]); for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI; pts.push([x - side * (1 - Math.cos(a)) * h * 0.16, h + Math.sin(a) * h * 0.16, z]); } for (let i = 0; i + 1 < pts.length; i++) s.limb(pts[i], pts[i + 1], h * 0.045, h * 0.045, i % 2 ? '#ff4d5e' : '#fff'); }
function cake(b, x, z, k, c) { const s = b.s.as('cloth').add(spun([[0, 0], [0.9, 0], [1.25, 1.1], [0, 1.1]].map(([r, y]) => [r * k, y * k]), 20), '#e8a35c', x, 0, z); for (let i = 0; i < 4; i++) s.as('paint').add(new THREE.TorusGeometry((1 - i * 0.26) * k, 0.36 * k, 10, 22).rotateX(1.57), c, x, (1.25 + i * 0.42) * k, z); s.ball(0.34 * k, '#e0182e', x, 3 * k, z); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 1.25 - (i % 4) * 0.27; s.box(0.08 * k, 0.24 * k, 0.08 * k, SWEET[i % 6], x + Math.cos(a) * q * k, (1.35 + (i % 4) * 0.42) * k, z + Math.sin(a) * q * k, a, 0, a); } }
function rainbow(seed) {
  const b = new Block(seed * 467 + 19), { r, s } = b;
  for (const side of [-1, 1]) {
    earth(b, 'soft', side, '#ffc4e0', '#8fe0a0', 1.8); drops(b, side, 'soft', ['#9be8a8', '#7fd6a4', '#b4f0b0', '#a8e4d8'], 6, 0.55);
    for (let i = 0; i < 3; i++) lolly(b, side * (EDGE + 3 + r() * 8), -15 + i * 13 + r() * 5, 4 + r() * 4, SWEET[(i + seed) % 6], '#fff');
    cane(b, side * (EDGE + 1.4), -side * 6, 5.5, side); cane(b, side * (EDGE + 1.4), side * 13, 5.5, side);
    for (let i = 0; i < 9; i++) s.as('glass').add(new THREE.SphereGeometry(0.6 + r() * 0.5, 14, 8, 0, 6.29, 0, 1.6), SWEET[Math.floor(r() * 6)], side * (EDGE + 2 + r() * 12), 0, -18 + i * 4.3, 0, 0, 0, 0.25); // gumdrops
    for (let i = 0; i < 2; i++) { const x = side * (EDGE + 11 + r() * 9), z = -10 + i * 20, h = 3.4 + r() * 2; s.as('paint').limb([x, 0, z], [x, h, z], 0.3, 0.24, '#f5e6d0').as('cloth'); for (let k = 0; k < 7; k++) { const a = k * 2.4, q = k ? 1.25 : 0; s.ball(1.45, ['#ff9ad0', '#ffb8e0', '#c8a8ff'][(k + i) % 3], x + Math.cos(a) * q, h + 0.9 + (k % 3) * 0.6, z + Math.sin(a) * q); } } // cotton candy trees
    for (let i = 0; i < 2; i++) cloudAt(b, side * (EDGE + 8 + r() * 18), 12 + r() * 9, (r() - 0.5) * 34, 1.6 + r() * 1.4);
  }
  if (seed === 2 || seed === 5) { for (let i = 0; i < 6; i++) s.as('paint').add(half(EDGE + 5.6 - i * 0.62, 0.34, 34), SWEET[i], 0, -0.4, 0, 0, 0, 0, 0.35); for (const k of [-1, 1]) cloudAt(b, k * (EDGE + 4), 0.6, 0, 2.2); } // under the rainbow
  else if (seed === 1) { cake(b, EDGE + 9, -4, 2.7, '#ff9ad0'); cake(b, -(EDGE + 7), 8, 1.6, '#8ad8ff'); }
  else if (seed === 3) { const x = EDGE + 13; b.wallS.plain(9, 8, 11, '#ffd0e6', x, 4, 0); for (const i of [-1, 1]) for (const k of [-1, 1]) { s.as('paint').rod(1.7, 12, i * k > 0 ? '#c8a8ff' : '#ffb8e0', x + i * 4.6, 6, k * 5.6, 0, 0, 0, 20).add(new THREE.ConeGeometry(2.2, 5, 20), SWEET[(i + 1) + (k + 1) / 2 + 1], x + i * 4.6, 14.5, k * 5.6).ball(0.4, GOLD, x + i * 4.6, 17.2, k * 5.6); } s.add(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 20).rotateZ(1.57), '#7a4ac0', x - 4.5, 2.2, 0).box(0.3, 2.2, 2.8, '#7a4ac0', x - 4.5, 1.1, 0); for (let i = 0; i < 6; i++) s.box(0.7, 1, 1, '#ffb8e0', x - 4.4, 8.5, -5 + i * 2); } // a castle
  else { const x = -(EDGE + 6); s.as('steel').add(spun([[0, 0], [1.3, 0.1], [1.9, 1], [1.5, 1.9], [1.7, 2.1], [1.3, 2.1], [0, 1.8]], 18), '#2a2a33', x, 0, 0).as('chrome'); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = Math.sqrt(i / 22) * 1.35; s.rod(0.28, 0.08, GOLD, x + Math.cos(a) * q, 2.35 - q * 0.2 + (i % 3) * 0.06, Math.sin(a) * q, i, 0, a, 14); } cake(b, EDGE + 8, 4, 2, '#fff0a8'); }
  return done(b);
}
export const DIMENSIONS = { alien, heaven, hell, rainbow };
