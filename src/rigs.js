// The strange things to ride, and the bosses. Built like the vehicles in models.js: they face -z.
import * as THREE from 'three';
import { Shape } from './shape.js';
import { ground, decal, beacons, HEAD, TAIL } from './models.js';

// A part that swings: its own origin is where it hangs
function swing(g, make, x, y, z) {
  const s = new Shape();
  make(s);
  const m = s.build().children[0];
  m.position.set(x, y, z);
  g.add(m);
  (g.userData.legs ||= []).push(m);
}

export const carabao = () => {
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
  const g = s.build();
  for (const [x, z, back] of [[-0.24, -0.66, 0], [0.24, -0.66, 0], [-0.26, 0.84, 1], [0.26, 0.84, 1]]) swing(g, (q) => q.as('leather').limb([0, 0.08, 0], [0, -0.36, back ? 0.05 : -0.02], back ? 0.17 : 0.14, 0.075, skin).limb([0, -0.36, back ? 0.05 : -0.02], [0, -0.7, 0], 0.075, 0.06, skin).rod(0.075, 0.12, dark, 0, -0.74, -0.01), x, 0.8, z);
  ground(g, 1.1, 2.6);
  return g;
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

// ---------- Animals of the countries. All face -z and walk on four legs, like the carabao ----------
function legs(g, list, y, up, low, foot, skin, hoof) {
  for (const [x, z, k = 1] of list) swing(g, (q) => q.as('leather').limb([0, 0.08, 0], [0, -y * 0.48, 0.02], up * k, low * 1.2, skin).limb([0, -y * 0.48, 0.02], [0, -y + 0.1, 0], low * 1.2, low, skin).rod(foot, 0.12, hoof, 0, -y + 0.06, -0.02), x, y, z);
}
export const bison = (coat = '#5a3a22', mane = '#2e1c12', horn = '#cbbd9c', more) => {
  const s = new Shape();
  s.as('leather').loft([{ z: -1.1, w: 0.3, a: 0.72, b: 1.62, e: 2.2 }, { z: -0.7, w: 0.5, a: 0.55, b: 1.98, e: 2.1 }, { z: -0.25, w: 0.52, a: 0.56, b: 1.92, e: 2.1 }, { z: 0.35, w: 0.45, a: 0.66, b: 1.56, e: 2.2 }, { z: 0.95, w: 0.4, a: 0.7, b: 1.42, e: 2.3 }, { z: 1.25, w: 0.16, a: 0.9, b: 1.28, e: 2.2 }], coat);
  s.as('cloth').loft([{ z: -1.2, w: 0.26, a: 0.6, b: 1.55, e: 2 }, { z: -0.85, w: 0.52, a: 0.45, b: 1.95, e: 2 }, { z: -0.35, w: 0.55, a: 0.6, b: 2.02, e: 2 }, { z: -0.05, w: 0.4, a: 0.9, b: 1.8, e: 2 }], mane);
  s.loft([{ z: -1.95, w: 0.13, a: 0.62, b: 0.86, e: 2.4 }, { z: -1.75, w: 0.2, a: 0.58, b: 1.08, e: 2.3 }, { z: -1.4, w: 0.3, a: 0.6, b: 1.42, e: 2.2 }, { z: -1.05, w: 0.3, a: 0.7, b: 1.5, e: 2.2 }], mane).limb([0, 0.72, -1.5], [0, 0.3, -1.42], 0.16, 0.03, mane);
  s.as('leather').ball(0.12, '#17110d', 0, 0.76, -1.95, 1.1, 0.8, 0.5);
  for (const k of [-1, 1]) s.as('plastic').limb([k * 0.24, 1.34, -1.35], [k * 0.46, 1.4, -1.38], 0.075, 0.05, horn).limb([k * 0.46, 1.4, -1.38], [k * 0.45, 1.66, -1.36], 0.05, 0.012, horn).ball(0.035, '#0b0b0d', k * 0.25, 1.06, -1.6).as('leather');
  s.limb([0, 1.24, 1.22], [0.05, 0.75, 1.4], 0.03, 0.02, coat).ball(0.06, mane, 0.05, 0.68, 1.41, 0.8, 1.6, 0.8);
  more?.(s);
  const g = s.build();
  legs(g, [[-0.28, -0.72, 1.1], [0.28, -0.72, 1.1], [-0.27, 0.9], [0.27, 0.9]], 0.82, 0.17, 0.07, 0.085, mane, '#120d0a');
  return ground(g, 1.3, 3);
};
export const bear = () => {
  const s = new Shape(), fur = '#6b4326', dark = '#43291a', nose = '#a87a4e';
  s.as('cloth').loft([{ z: -0.95, w: 0.28, a: 0.62, b: 1.24, e: 2.1 }, { z: -0.6, w: 0.47, a: 0.46, b: 1.46, e: 2 }, { z: -0.1, w: 0.52, a: 0.4, b: 1.38, e: 2 }, { z: 0.5, w: 0.55, a: 0.4, b: 1.42, e: 2 }, { z: 0.95, w: 0.42, a: 0.55, b: 1.3, e: 2 }, { z: 1.12, w: 0.15, a: 0.8, b: 1.12, e: 2 }], fur);
  s.ball(0.33, fur, 0, 1.2, -1.2, 1, 0.92, 1.05).loft([{ z: -1.68, w: 0.09, a: 1.0, b: 1.18, e: 2.2 }, { z: -1.4, w: 0.16, a: 0.96, b: 1.27, e: 2.2 }], nose).ball(0.055, '#0d0b0a', 0, 1.17, -1.69, 1.2, 0.8, 0.7).ball(0.09, dark, 0, 0.98, 1.14);
  for (const k of [-1, 1]) s.ball(0.11, dark, k * 0.24, 1.47, -1.14, 1, 1, 0.5).as('plastic').ball(0.034, '#0b0b0d', k * 0.14, 1.28, -1.49).as('cloth');
  // A proper Russian bear wears a hat
  s.rod(0.29, 0.14, '#8e8a86', 0, 1.5, -1.16, 0, 0, 0, 14).rod(0.24, 0.2, '#6d6a68', 0, 1.62, -1.16, 0, 0, 0, 14).as('paint').ball(0.055, '#e3170f', 0, 1.56, -1.44, 1, 1, 0.5);
  const g = s.build();
  legs(g, [[-0.31, -0.62, 1.1], [0.31, -0.62, 1.1], [-0.32, 0.72, 1.2], [0.32, 0.72, 1.2]], 0.68, 0.19, 0.12, 0.15, dark, '#1c120c');
  return ground(g, 1.3, 2.6);
};
export const panda = (white = '#f1efe8', black = '#1b1a1d', more) => {
  const s = new Shape();
  s.as('cloth').loft([{ z: -0.8, w: 0.3, a: 0.5, b: 1.12, e: 2 }, { z: -0.45, w: 0.48, a: 0.34, b: 1.28, e: 2 }, { z: -0.28, w: 0.51, a: 0.32, b: 1.3, e: 2 }], black).loft([{ z: -0.3, w: 0.51, a: 0.32, b: 1.3, e: 2 }, { z: 0.3, w: 0.56, a: 0.3, b: 1.3, e: 2 }, { z: 0.75, w: 0.46, a: 0.4, b: 1.18, e: 2 }, { z: 0.98, w: 0.16, a: 0.62, b: 0.95, e: 2 }], white);
  s.ball(0.39, white, 0, 1.22, -1.0, 1.06, 0.95, 0.95).ball(0.17, white, 0, 1.08, -1.34, 1.05, 0.75, 0.8).ball(0.055, black, 0, 1.13, -1.49, 1.3, 0.8, 0.6);
  for (const k of [-1, 1]) s.ball(0.14, black, k * 0.29, 1.55, -0.95, 1, 1, 0.55).ball(0.1, black, k * 0.16, 1.27, -1.33, 0.85, 1.2, 0.5).as('plastic').ball(0.03, '#fff', k * 0.15, 1.29, -1.385).as('cloth');
  if (more) more(s); else s.as('paint').limb([0.02, 0.98, -1.38], [0.62, 1.12, -1.5], 0.035, 0.03, '#86ad48'); // bamboo in its mouth
  const g = s.build();
  legs(g, [[-0.3, -0.5, 1.1], [0.3, -0.5, 1.1], [-0.33, 0.62, 1.15], [0.33, 0.62, 1.15]], 0.56, 0.18, 0.13, 0.15, black, black);
  return ground(g, 1.2, 2.4);
};
export const camel = () => {
  const s = new Shape(), fur = '#c8955a', dark = '#8a5f34', red = '#b5291f', gold = '#f0b83a';
  s.as('cloth').loft([{ z: -0.95, w: 0.2, a: 1.2, b: 1.66, e: 2.1 }, { z: -0.6, w: 0.35, a: 1.05, b: 1.82, e: 2 }, { z: 0, w: 0.4, a: 1.05, b: 1.88, e: 2 }, { z: 0.6, w: 0.36, a: 1.15, b: 1.82, e: 2 }, { z: 0.95, w: 0.16, a: 1.32, b: 1.66, e: 2 }], fur).ball(0.4, fur, 0, 1.95, 0.05, 0.75, 1.05, 1.05);
  for (const [a, b, r, q] of [[[0, 1.5, -0.85], [0, 1.36, -1.3], 0.23, 0.17], [[0, 1.36, -1.3], [0, 1.75, -1.62], 0.17, 0.14], [[0, 1.75, -1.62], [0, 2.3, -1.66], 0.14, 0.13]]) s.limb(a, b, r, q, fur);
  s.loft([{ z: -2.2, w: 0.08, a: 2.18, b: 2.34, e: 2.3 }, { z: -2.0, w: 0.12, a: 2.17, b: 2.42, e: 2.2 }, { z: -1.68, w: 0.15, a: 2.2, b: 2.5, e: 2.2 }, { z: -1.52, w: 0.08, a: 2.28, b: 2.42, e: 2.2 }], fur).ball(0.05, dark, 0, 2.27, -2.2, 1.3, 0.8, 0.5);
  for (const k of [-1, 1]) s.limb([k * 0.1, 2.48, -1.6], [k * 0.17, 2.62, -1.55], 0.045, 0.02, dark).as('plastic').ball(0.03, '#0b0b0d', k * 0.135, 2.4, -1.84).as('cloth');
  // Blanket with tassels, and a halter
  s.loft([{ z: -0.42, w: 0.42, a: 1.25, b: 1.98, e: 2 }, { z: 0.05, w: 0.45, a: 1.22, b: 2.36, e: 2 }, { z: 0.52, w: 0.42, a: 1.27, b: 1.98, e: 2 }], red);
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) s.limb([k * 0.41, 1.4, -0.35 + i * 0.16], [k * 0.42, 1.14, -0.35 + i * 0.16], 0.03, 0.018, gold);
  s.as('paint').rod(0.155, 0.05, red, 0, 2.33, -1.95, Math.PI / 2, 0, 0, 14).as('cloth').limb([0, 1.58, 0.94], [0.03, 1.05, 1.1], 0.03, 0.02, fur).ball(0.05, dark, 0.03, 1, 1.1, 0.8, 1.5, 0.8);
  const g = s.build();
  legs(g, [[-0.2, -0.62], [0.2, -0.62], [-0.22, 0.66], [0.22, 0.66]], 1.24, 0.13, 0.06, 0.095, fur, dark);
  return ground(g, 1.1, 2.8);
};

// ---------- And those of the other dimensions ----------
export const mooncow = () => panda('#8fe8a0', '#6a3fa8', (s) => {
  for (const k of [-1, 1]) s.as('cloth').limb([k * 0.16, 1.5, -1.05], [k * 0.34, 2.1, -1.2], 0.035, 0.02, '#6a3fa8').add(new THREE.SphereGeometry(0.1, 10, 8), '#ffe25c', k * 0.34, 2.14, -1.2, 0, 0, 0, 3);
  s.as('plastic').ball(0.15, '#fff', 0, 1.42, -1.32).ball(0.075, '#1b1030', 0, 1.42, -1.45); // the third eye
  for (let i = 0; i < 7; i++) s.add(new THREE.SphereGeometry(0.09, 8, 6), '#c8ff5c', Math.sin(i * 2.4) * 0.42, 1.12 + (i % 2) * 0.1, -0.3 + i * 0.17, 0, 0, 0, 1.6);
});
export const angelbull = () => bison('#f6f1e6', '#e8d9b0', '#ffc94a', (s) => {
  s.as('chrome').add(new THREE.TorusGeometry(0.34, 0.045, 8, 26).rotateX(1.35), '#ffd45a', 0, 2.2, -1.35, 0, 0, 0, 2.4).as('cloth');
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const l = 1.5 - i * 0.15, a = 0.85 - i * 0.24; s.add(new THREE.SphereGeometry(1, 10, 6).scale(l / 2, 0.13, 0.05).translate(l / 2, 0, 0), i % 2 ? '#ffffff' : '#e6ebfa', k * 0.35, 1.75 - i * 0.05, -0.25 + i * 0.08, 0, k > 0 ? -0.5 : Math.PI + 0.5, k * a); }
});
export const demonbull = () => bison('#8a1a16', '#1c0b0c', '#2a1214', (s) => {
  for (const k of [-1, 1]) s.as('plastic').limb([k * 0.44, 1.6, -1.36], [k * 0.62, 2.2, -1.5], 0.07, 0.012, '#2a1214').add(new THREE.SphereGeometry(0.06, 10, 8), '#ffb52e', k * 0.24, 1.1, -1.63, 0, 0, 0, 7);
  for (let i = 0; i < 7; i++) { const h = 0.55 - Math.abs(2.5 - i) * 0.07; s.add(new THREE.ConeGeometry(0.13, h, 7).translate(0, h / 2, 0), i % 2 ? '#ff6a14' : '#ffb52e', 0, 1.95 - Math.max(0, i - 2) * 0.1, -1 + i * 0.3, 0.35, 0, 0, 3.4); } // a burning back
});
export const unicorn = () => {
  const s = new Shape(), coat = '#fdf8ff', hoof = '#ffc94a', hair = ['#ff4d5e', '#ff9a2e', '#ffe14a', '#52d66a', '#3fa8ff', '#a45cff'];
  s.as('cloth').loft([{ z: -0.95, w: 0.2, a: 0.95, b: 1.45, e: 2.1 }, { z: -0.6, w: 0.33, a: 0.82, b: 1.52, e: 2 }, { z: 0, w: 0.35, a: 0.8, b: 1.44, e: 2 }, { z: 0.6, w: 0.37, a: 0.86, b: 1.5, e: 2 }, { z: 0.95, w: 0.18, a: 1.05, b: 1.42, e: 2 }], coat);
  s.limb([0, 1.28, -0.75], [0, 1.95, -1.25], 0.27, 0.16, coat).loft([{ z: -1.85, w: 0.1, a: 1.62, b: 1.82, e: 2.3 }, { z: -1.6, w: 0.12, a: 1.62, b: 1.98, e: 2.2 }, { z: -1.25, w: 0.17, a: 1.72, b: 2.14, e: 2.1 }, { z: -1.1, w: 0.1, a: 1.85, b: 2.1, e: 2.1 }], coat);
  s.as('chrome').limb([0, 2.12, -1.4], [0, 2.85, -1.75], 0.065, 0.008, '#ffd45a').as('cloth');
  for (const k of [-1, 1]) s.limb([k * 0.09, 2.1, -1.22], [k * 0.13, 2.32, -1.2], 0.05, 0.015, coat).as('plastic').ball(0.035, '#1b1030', k * 0.145, 1.93, -1.45).as('cloth');
  for (let i = 0; i < 6; i++) { const f = i / 5; s.limb([0, 2.18 - f * 0.75, -1.18 + f * 0.45], [((i % 2) - 0.5) * 0.4, 1.95 - f * 0.8, -0.95 + f * 0.5], 0.1, 0.03, hair[i]).limb([0, 1.38, 0.95], [(i - 2.5) * 0.07, 0.62 + (i % 2) * 0.1, 1.35 + (i % 3) * 0.06], 0.07, 0.03, hair[i]); }
  const g = s.build();
  legs(g, [[-0.19, -0.6], [0.19, -0.6], [-0.2, 0.68], [0.2, 0.68]], 0.98, 0.12, 0.06, 0.09, coat, hoof);
  return ground(g, 1, 2.6);
};
export const crab = () => { // as big as a car and in a hurry, sideways
  const s = new Shape(), red = '#e8452a', pale = '#ffb48a';
  s.as('paint').ball(0.62, red, 0, 0.62, 0, 1.35, 0.55, 0.95).ball(0.6, pale, 0, 0.52, 0, 1.25, 0.42, 0.9);
  for (let i = 0; i < 9; i++) s.ball(0.07, '#ffd0a8', Math.sin(i * 2.4) * 0.5, 0.86 - Math.abs(Math.sin(i * 2.4)) * 0.1, Math.cos(i * 2.4) * 0.32);
  for (const k of [-1, 1]) {
    s.limb([k * 0.2, 0.8, -0.42], [k * 0.26, 1.15, -0.5], 0.05, 0.045, red).as('plastic').ball(0.12, '#fff', k * 0.26, 1.2, -0.52).ball(0.06, '#101014', k * 0.26, 1.21, -0.63).as('paint');
    s.limb([k * 0.7, 0.62, -0.35], [k * 1.15, 0.8, -0.75], 0.13, 0.11, red).ball(0.3, red, k * 1.15, 0.95, -1.0, 0.8, 0.75, 1.2).limb([k * 1.05, 1.0, -1.2], [k * 0.95, 1.05, -1.62], 0.14, 0.03, red).limb([k * 1.27, 0.95, -1.2], [k * 1.2, 0.98, -1.6], 0.1, 0.03, pale);
  }
  const g = s.build();
  for (const k of [-1, 1]) for (let i = 0; i < 2; i++) swing(g, (q) => { for (const e of [0, 0.34]) q.as('paint').limb([0, 0, e], [k * 0.5, 0.16, e * 1.5], 0.07, 0.06, red).limb([k * 0.5, 0.16, e * 1.5], [k * 0.78, -0.55, e * 1.9], 0.06, 0.02, red); }, k * 0.68, 0.56, -0.2 + i * 0.3);
  return ground(g, 2, 2);
};
