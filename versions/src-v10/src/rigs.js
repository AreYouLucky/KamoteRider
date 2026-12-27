// The strange things to ride, and the bosses. Built like the vehicles in models.js: they face -z.
import * as THREE from 'three';
import { Shape } from './shape.js';
import { ground, decal, beacons, HEAD, TAIL } from './models.js';

// Where the rider sits on each of them, compared with the seat of the bike. legs = how far apart the feet are,
// back = how much further away the camera stays
export const SEATS = {
  moto: { x: 0, y: 0, z: 0, back: 0 },
  tricycle: { x: -0.52, y: 0, z: 0, back: 0.9 },
  carabao: { x: 0, y: 0.5, z: 0.12, legs: 0.47, back: 0.8 },
  jeepney: { x: 0, y: 1.95, z: 0.9, back: 3.4 },
  tank: { x: 0, y: 2.1, z: 0.5, back: 3.6 },
};
// A bike seat and a handlebar, bolted on wherever a kamote wants to ride
export function saddle(s, { x, y, z }, post = 0.4) {
  s.as('leather').loft([{ z: -0.02, w: 0.08, a: 0.74, b: 0.8 }, { z: 0.14, w: 0.14, a: 0.76, b: 0.86 }, { z: 0.5, w: 0.13, a: 0.78, b: 0.89 }, { z: 0.72, w: 0.09, a: 0.82, b: 0.91 }], '#1b1b20', x, y, z);
  if (post) s.as('steel').box(0.2, 0.42, 0.5, '#c22a10', x, y + 0.57, z + 0.3).limb([x, y + 0.36, z - 0.3], [x, y + 1.02, z - 0.4], 0.035, 0.03, '#2a2c31').limb([x - 0.24, y + 0.34, z - 0.02], [x + 0.24, y + 0.34, z - 0.02], 0.018, 0.018, '#1a1b1f');
  s.as('steel').rod(0.014, 0.64, '#c9cdd4', x, y + 1.03, z - 0.39, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) s.as('rubber').rod(0.024, 0.12, '#0d0d10', x + k * 0.3, y + 1.03, z - 0.39, 0, 0, Math.PI / 2);
  return s;
}
// A part that swings: its own origin is where it hangs
function swing(g, make, x, y, z) {
  const s = new Shape();
  make(s);
  const m = s.build().children[0];
  m.position.set(x, y, z);
  g.add(m);
  (g.userData.legs ||= []).push(m);
}

export const carabao = (rideable) => () => {
  const s = new Shape(), skin = '#4b4a4e', dark = '#2c2b30', horn = '#8d8370';
  s.as('leather').loft([{ z: -1.0, w: 0.2, a: 0.86, b: 1.3, e: 2.3 }, { z: -0.72, w: 0.36, a: 0.68, b: 1.44, e: 2.3 }, { z: -0.3, w: 0.42, a: 0.62, b: 1.42, e: 2.3 }, { z: 0.3, w: 0.47, a: 0.58, b: 1.36, e: 2.2 }, { z: 0.8, w: 0.42, a: 0.66, b: 1.4, e: 2.3 }, { z: 1.08, w: 0.27, a: 0.8, b: 1.32, e: 2.3 }, { z: 1.16, w: 0.12, a: 0.95, b: 1.2, e: 2.2 }], skin);
  // Neck, head, muzzle
  s.loft([{ z: -1.36, w: 0.15, a: 1.02, b: 1.4, e: 2.3 }, { z: -1.1, w: 0.19, a: 0.92, b: 1.42, e: 2.3 }, { z: -0.8, w: 0.29, a: 0.8, b: 1.42, e: 2.3 }], skin);
  s.loft([{ z: -1.98, w: 0.09, a: 0.84, b: 0.98, e: 2.4 }, { z: -1.9, w: 0.13, a: 0.8, b: 1.05, e: 2.5 }, { z: -1.6, w: 0.14, a: 0.93, b: 1.29, e: 2.4 }, { z: -1.36, w: 0.18, a: 1.05, b: 1.45, e: 2.3 }, { z: -1.22, w: 0.13, a: 1.12, b: 1.44, e: 2.3 }], skin);
  s.ball(0.1, dark, 0, 0.92, -1.95, 1.2, 0.8, 0.6);
  for (const k of [-1, 1]) {
    s.as('plastic').ball(0.03, '#0b0b0d', k * 0.148, 1.26, -1.5, 0.6, 1, 1).as('leather').ball(0.012, '#0b0b0d', k * 0.05, 0.94, -2.01);
    s.limb([k * 0.15, 1.33, -1.3], [k * 0.4, 1.28, -1.24], 0.06, 0.02, dark);
    // Long horns, out and back
    const p = [[0.11, 1.44, -1.34], [0.34, 1.53, -1.28], [0.56, 1.58, -1.08], [0.66, 1.65, -0.82], [0.62, 1.73, -0.58]];
    s.as('plastic');
    for (let i = 0; i < 4; i++) s.limb([k * p[i][0], p[i][1], p[i][2]], [k * p[i + 1][0], p[i + 1][1], p[i + 1][2]], 0.066 - i * 0.014, 0.052 - i * 0.014, horn);
    s.as('leather');
  }
  s.limb([0, 1.24, 1.12], [0.05, 0.72, 1.3], 0.028, 0.018, skin).ball(0.05, dark, 0.05, 0.66, 1.31, 0.8, 1.5, 0.8);
  s.as('cloth').limb([0, 1.05, -1.93], [0.16, 1.2, -1.2], 0.012, 0.012, '#c9a24a').limb([0, 1.05, -1.93], [-0.16, 1.2, -1.2], 0.012, 0.012, '#c9a24a');
  if (rideable) {
    // A rice sack for a blanket, and the plate at the back
    s.loft([{ z: -0.24, w: 0.435, a: 0.98, b: 1.437, e: 2.3 }, { z: 0.72, w: 0.455, a: 0.98, b: 1.41, e: 2.3 }], '#c4201a').loft([{ z: -0.2, w: 0.44, a: 1.08, b: 1.442, e: 2.3 }, { z: 0.68, w: 0.46, a: 1.08, b: 1.415, e: 2.3 }], '#ffd21f');
    saddle(s, SEATS.carabao, 0);
    s.as('steel').limb([-0.2, 1.53, -0.27], [-0.16, 1.4, -1.24], 0.014, 0.014, '#c9cdd4').limb([0.2, 1.53, -0.27], [0.16, 1.4, -1.24], 0.014, 0.014, '#c9cdd4');
    s.as('plastic').box(0.26, 0.15, 0.02, '#f2efe6', 0, 1.12, 1.19, -0.1);
    s.lamp(0.07, 0.07, 0.03, TAIL, 0.2, 1.1, 1.14, 5, 1).lamp(0.07, 0.07, 0.03, TAIL, -0.2, 1.1, 1.14, 5, 1);
  }
  const g = s.build();
  for (const [x, z, back] of [[-0.24, -0.66, 0], [0.24, -0.66, 0], [-0.26, 0.84, 1], [0.26, 0.84, 1]]) swing(g, (q) => q.as('leather').limb([0, 0.08, 0], [0, -0.36, back ? 0.05 : -0.02], back ? 0.17 : 0.14, 0.075, skin).limb([0, -0.36, back ? 0.05 : -0.02], [0, -0.7, 0], 0.075, 0.06, skin).rod(0.075, 0.12, dark, 0, -0.74, -0.01), x, 0.8, z);
  ground(g, 1.1, 2.6);
  return rideable ? decal(g, 'KAMOTE', 0.23, 0.07, 0, 1.12, 1.203, -0.1, 0, 0, '#111', null) : g;
};

export const bigtruck = () => {
  const s = new Shape(), white = '#e6e9ee', navy = '#12295f', black = '#15161a';
  s.as('steel').box(2.2, 0.5, 9.6, '#1c1d22', 0, 1.25, 0);
  // Cab and bonnet
  s.as('paint').loft([{ z: -5.0, w: 1.0, a: 1.2, b: 2.2, e: 6 }, { z: -4.8, w: 1.25, a: 1.0, b: 2.5, e: 6 }, { z: -3.4, w: 1.4, a: 1.0, b: 2.7, e: 6 }], navy);
  s.loft([{ z: -3.5, w: 1.45, a: 1.0, b: 2.75, e: 7 }, { z: -2.9, w: 1.5, a: 1.0, b: 3.85, top: 0.92, e: 7 }, { z: -1.6, w: 1.5, a: 1.0, b: 3.9, top: 0.92, e: 7 }], white);
  s.as('glass').box(2.5, 0.8, 0.08, '#0d131b', 0, 3.2, -3.3, -0.5).box(3.02, 0.7, 0.9, '#0d131b', 0, 3.25, -2.2);
  // The box: a prison on wheels
  s.as('paint').box(3.4, 2.9, 6.3, white, 0, 3.05, 1.75).box(3.44, 0.62, 6.32, navy, 0, 2.7, 1.75).box(3.45, 0.1, 6.33, '#ffc21c', 0, 2.34, 1.75);
  s.as('steel').box(3.5, 0.16, 6.4, black, 0, 4.52, 1.75).box(3.5, 0.2, 6.4, black, 0, 1.56, 1.75);
  for (const k of [-1, 1]) {
    s.box(0.14, 2.8, 0.14, black, k * 1.66, 3.05, 4.9).box(1.34, 2.3, 0.08, '#cdd2da', k * 0.72, 3.0, 4.93).box(0.05, 1.7, 0.08, '#6f747c', k * 0.14, 2.9, 4.99);
    s.as('leather').box(0.8, 0.42, 0.05, '#0a0a0c', k * 0.72, 3.62, 4.96).as('steel');
    for (let i = 0; i < 5; i++) s.rod(0.022, 0.42, '#9aa0aa', k * 0.72 - 0.3 + i * 0.15, 3.62, 4.99);
    // Exhaust stacks, spikes, lamps
    s.as('chrome').rod(0.13, 2.6, '#d5dae2', k * 1.62, 3.6, -1.4, 0, 0, 0, 14).rod(0.15, 0.3, '#2a2b30', k * 1.62, 4.95, -1.4, 0.3, 0, 0, 14);
    s.lamp(0.46, 0.24, 0.06, TAIL, k * 1.36, 1.78, 4.98, 6, 2.6).lamp(0.4, 0.3, 0.06, HEAD, k * 0.85, 1.8, -5.0, 6, 3).lamp(0.2, 0.12, 0.05, '#ff8a1c', k * 1.5, 4.3, 4.93, 4, 1.2);
    for (const z of [-3.6, 2.4, 4.0]) { s.carWheel(0.86, 0.66, k * 1.5, z, '#9aa0aa').as('rubber'); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; s.plain(0.62, 0.1, 0.16, '#0b0b0d', k * 1.5, 0.86 + Math.cos(a) * 0.83, z + Math.sin(a) * 0.83, a); } s.as('steel'); }
  }
  s.as('steel').box(3.3, 0.36, 0.3, black, 0, 1.1, 5.0).box(3.0, 0.9, 0.24, '#2a2c33', 0, 1.2, -5.2);
  for (let i = -3; i <= 3; i++) s.as('chrome').add(new THREE.ConeGeometry(0.11, 0.42, 8), '#d5dae2', i * 0.44, 1.1, 5.32, Math.PI / 2).add(new THREE.ConeGeometry(0.13, 0.5, 8), '#d5dae2', i * 0.42, 1.2, -5.5, -Math.PI / 2);
  const g = s.build();
  decal(g, 'PULIS', 2.5, 0.52, 0, 2.7, 5.05, 0, 0, 0, '#fff', '#12295f');
  decal(g, 'BAWAL ANG KAMOTE', 2.7, 0.26, 0, 4.2, 4.99, 0, 0, 0, '#c4201a', null);
  for (const k of [-1, 1]) decal(g, 'PULIS', 2.6, 0.56, k * 1.735, 2.7, 1.8, 0, k * Math.PI / 2, 0, '#fff', null);
  return beacons(ground(g, 3.6, 10.6), 4.8, 4.2, 1.1, 0.26, 0.4);
};

export const mecha = () => {
  const s = new Shape(), white = '#e6e9ee', navy = '#142c66', gold = '#ffc21c', dark = '#23252b';
  // Hips, chest, shoulders
  s.as('steel').rod(0.42, 0.7, dark, 0, 3.45, 0, 0, 0, 0, 18).as('paint').box(1.3, 0.6, 0.95, navy, 0, 3.15, 0).box(0.5, 0.36, 0.2, gold, 0, 3.2, -0.5);
  s.loft([{ z: -0.95, w: 0.8, a: 3.95, b: 5.2, e: 5 }, { z: -0.6, w: 1.15, a: 3.7, b: 5.5, e: 5 }, { z: 0.5, w: 1.2, a: 3.7, b: 5.55, e: 5 }, { z: 0.85, w: 0.95, a: 3.9, b: 5.35, e: 5 }], white);
  s.box(2.44, 0.3, 1.5, navy, 0, 4.3, -0.05).box(0.34, 0.42, 0.12, gold, -0.6, 4.95, -0.94);
  s.as('steel').box(1.5, 1.2, 0.5, dark, 0, 4.7, 0.95);
  for (const k of [-1, 1]) {
    s.as('paint').ball(0.62, navy, k * 1.5, 5.2, 0, 1, 0.95, 1).box(0.5, 0.1, 0.5, gold, k * 1.5, 5.78, 0);
    s.as('chrome').rod(0.24, 0.8, '#8f949c', k * 0.45, 4.35, 1.1, 0.35, 0, 0, 16).lamp(0.3, 0.12, 0.3, '#5fc8ff', k * 0.45, 3.93, 1.25, 7, 2.6);
    // Rocket boxes on the shoulders
    s.as('army').box(0.7, 0.62, 1.1, '#3b4148', k * 1.35, 6.15, 0.1); for (const a of [-0.17, 0.17]) for (const b of [-0.14, 0.14]) s.lamp(0.2, 0.2, 0.04, '#ff3a1c', k * 1.35 + a, 6.15 + b, 0.67, 3).lamp(0.2, 0.2, 0.04, '#ff3a1c', k * 1.35 + a, 6.15 + b, -0.47, 3);
  }
  // Head with a moustache, dark glasses and the biggest police cap in the country
  s.as('steel').rod(0.24, 0.4, dark, 0, 5.65, 0, 0, 0, 0, 14).as('paint').box(0.86, 0.8, 0.86, '#c98f68', 0, 6.2, -0.02);
  s.as('leather').box(0.62, 0.13, 0.1, '#17130f', 0, 6.0, -0.47).as('plastic').box(0.8, 0.2, 0.1, '#0b0b0d', 0, 6.3, -0.45).lamp(0.24, 0.07, 0.04, '#ff2418', -0.2, 6.3, -0.51, 6, 1.4).lamp(0.24, 0.07, 0.04, '#ff2418', 0.2, 6.3, -0.51, 6, 1.4);
  s.as('cloth').rod(0.56, 0.24, navy, 0, 6.68, 0, 0, 0, 0, 26).add(new THREE.CylinderGeometry(0.84, 0.56, 0.3, 26), navy, 0, 6.92, 0, -0.08).as('plastic').box(0.9, 0.05, 0.42, '#0b0b0d', 0, 6.57, -0.6, 0.25).as('chrome').box(0.3, 0.3, 0.08, gold, 0, 6.85, -0.72);
  const g = s.build();
  for (const k of [-1, 1]) swing(g, (q) => q.as('steel').limb([0, 0, 0], [k * 0.08, -1.35, -0.25], 0.26, 0.22, dark).as('paint').box(0.6, 1.0, 0.7, white, k * 0.05, -0.7, -0.1, 0.18).ball(0.33, navy, k * 0.08, -1.4, -0.27).box(0.68, 1.15, 0.8, white, k * 0.08, -2.1, -0.02, -0.1).box(0.7, 0.2, 0.82, gold, k * 0.08, -1.75, -0.02).box(0.85, 0.36, 1.45, navy, k * 0.1, -2.82, -0.2).as('rubber').box(0.8, 0.12, 1.4, '#0b0b0d', k * 0.1, -3.02, -0.2).lamp(0.4, 0.12, 0.08, '#5fc8ff', k * 0.1, -2.8, 0.55, 6, 1.8), k * 0.55, 3.1, 0);
  for (const k of [-1, 1]) swing(g, (q) => q.as('steel').limb([0, 0, 0], [k * 0.3, -1.1, 0], 0.24, 0.2, dark).as('paint').box(0.55, 0.8, 0.6, white, k * 0.18, -0.6, 0, 0, 0, k * 0.25).box(0.62, 1.2, 0.66, navy, k * 0.38, -1.7, -0.1).as('steel').box(0.5, 0.5, 0.6, dark, k * 0.38, -2.5, -0.1).as('leather').limb([k * 0.38, -2.5, 0.3], [k * 0.38, -2.4, -1.9], 0.13, 0.16, '#1b1b20'), k * 1.55, 5.15, 0);
  decal(g, 'PULIS', 1.3, 0.34, 0, 5.02, 1.215, 0, 0, 0, '#fff', null);
  return beacons(ground(g, 3, 3), 7.2, 0, 0.3, 0.2, 0.3);
};

export const barrel = () => new Shape().as('paint').rod(0.42, 1.05, '#c4201a', 0, 0.54, 0, 0, 0, 0, 22).rod(0.44, 0.06, '#e9e6df', 0, 0.36, 0, 0, 0, 0, 22).rod(0.44, 0.06, '#e9e6df', 0, 0.76, 0, 0, 0, 0, 22).as('steel').rod(0.4, 0.03, '#3a3d44', 0, 1.08, 0, 0, 0, 0, 22).lamp(0.16, 0.14, 0.16, '#ff3a1c', 0, 1.18, 0, 8, 2.4).build();
