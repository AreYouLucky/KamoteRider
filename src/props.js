// What gets in the way on the road (trouble.js), and the three newer bosses. Built like the vehicles in models.js: they face -z.
import * as THREE from 'three';
import { Shape } from './shape.js';
import { ground, decal, beacons, HEAD, TAIL } from './models.js';

const TAU = Math.PI * 2, INK = '#15161a';
const stripes = (s, w, h, x, y, z, a = '#e9e6df', b = '#d31f1a') => { s.as('paint').box(w, h, 0.05, a, x, y, z); const n = Math.round(w / 0.36); for (let i = 0; i < n; i++) s.plain(0.15, h * 1.01, 0.056, b, x - w / 2 + (i + 0.5) * w / n, y, z, 0, 0, 0.5 * (h < 0.3)); };

export const barrier = () => {
  const s = new Shape();
  for (const k of [-1, 1]) s.as('steel').box(0.08, 1.1, 0.08, '#7f848c', k * 1.05, 0.55, 0).box(0.1, 0.07, 0.95, '#7f848c', k * 1.05, 0.05, 0);
  stripes(s, 2.6, 0.26, 0, 0.96, 0.06); stripes(s, 2.6, 0.2, 0, 0.55, 0.06);
  for (const k of [-1, 1]) s.lamp(0.17, 0.17, 0.1, '#ffb31c', k * 1.05, 1.2, 0.02, 6, 1.8);
  return ground(s.build(), 2.7, 1.1);
};
export const sign = () => { // road works: a big board with an arrow to the open lane
  const s = new Shape();
  for (const k of [-1, 1]) s.as('steel').box(0.08, 2.3, 0.08, '#7f848c', k * 0.95, 1.15, 0).box(0.1, 0.07, 1.1, '#7f848c', k * 0.95, 0.05, 0);
  stripes(s, 2.6, 0.26, 0, 0.6, 0.06);
  s.as('plastic').box(2.3, 1.05, 0.09, '#101114', 0, 1.8, 0.02);
  for (let i = 0; i < 3; i++) for (let j = -2; j <= 2; j++) s.lamp(0.1, 0.1, 0.03, '#ffb31c', 0.75 - i * 0.55 - (2 - Math.abs(j)) * 0.13, 1.8 + j * 0.17, 0.08, 7);
  s.lamps.push({ x: 0, y: 1.8, z: 0.1, color: new THREE.Color('#ffb31c'), size: 2.6 });
  return ground(s.build(), 2.7, 1.3);
};
export const cone = () => new Shape().as('plastic').box(0.42, 0.04, 0.42, '#e2520f', 0, 0.02, 0).add(new THREE.CylinderGeometry(0.035, 0.16, 0.72, 16), '#ff5a14', 0, 0.4, 0).add(new THREE.CylinderGeometry(0.092, 0.122, 0.16, 16), '#f3f2ee', 0, 0.42, 0).add(new THREE.CylinderGeometry(0.06, 0.082, 0.1, 16), '#f3f2ee', 0, 0.6, 0).build();
export const crate = (n) => () => {
  const s = new Shape().as('stone'), wood = '#b98a52', dark = '#8a6236';
  s.box(1, 0.95, 1, wood, 0, 0.5, 0);
  for (const k of [-1, 1]) for (const y of [0.09, 0.5, 0.91]) s.plain(1.06, 0.13, 0.04, dark, 0, y, k * 0.51).plain(0.04, 0.13, 1.06, dark, k * 0.51, y, 0);
  // Pineapples, mangoes or fish on top
  if (n === 0) for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.44, z = ((i >> 1) - 0.5) * 0.44; s.as('leather').ball(0.17, '#d9971c', x, 1.1, z, 1, 1.25, 1); for (let j = 0; j < 5; j++) s.as('cloth').add(new THREE.ConeGeometry(0.035, 0.24, 4), '#3f7d2c', x + Math.cos(j * 1.26) * 0.06, 1.4, z + Math.sin(j * 1.26) * 0.06, Math.sin(j * 1.26) * 0.5, 0, -Math.cos(j * 1.26) * 0.5); }
  else for (let i = 0; i < 9; i++) s.as('leather').ball(0.15, ['#f2b51c', '#e59a14', '#b9c22c'][i % 3], (i % 3 - 1) * 0.29, 1.02 + (i % 2) * 0.05, (Math.floor(i / 3) - 1) * 0.29, 1, 0.8, 1.2);
  return ground(s.build(), 1.2, 1.2);
};
export const tyres = () => {
  const s = new Shape().as('rubber');
  const put = (x, y, z, a = 0) => s.add(new THREE.TorusGeometry(0.31, 0.13, Shape.low ? 5 : 9, Shape.low ? 10 : 22), '#121316', x, y, z, Math.PI / 2 + a, 0, 0);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - (i === 2); k++) put(-0.72 + i * 0.72 + (k % 2) * 0.05, 0.13 + k * 0.25, (k % 2) * 0.06);
  put(1.25, 0.4, 0.3, 1.2); put(-1.2, 0.36, 0.35, -1.1);
  return ground(s.build(), 2.8, 1.6);
};
export const tyre = () => { const s = new Shape().as('rubber').add(new THREE.TorusGeometry(0.62, 0.26, 10, 28).rotateY(Math.PI / 2).scale(1.2, 1, 1), '#121316', 0, 0, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; s.plain(0.5, 0.07, 0.12, '#07080a', 0, Math.cos(a) * 0.86, Math.sin(a) * 0.86, a); } return s.as('steel').rod(0.4, 0.3, '#d9571a', 0, 0, 0, 0, 0, Math.PI / 2, 20).rod(0.14, 0.36, '#23252a', 0, 0, 0, 0, 0, Math.PI / 2, 14).build(); };
export const spikes = () => {
  const s = new Shape().as('steel').box(3.9, 0.05, 0.42, '#1a1b1f', 0, 0.03, 0);
  for (let i = 0; i < 26; i++) s.as('chrome').add(new THREE.ConeGeometry(0.035, 0.2, 5), '#e6e9ee', -1.85 + i * 0.148, 0.14, (i % 2 - 0.5) * 0.22, (i % 2 - 0.5) * 0.5);
  for (const x of [-1.7, 0, 1.7]) s.lamp(0.16, 0.07, 0.46, '#ff3a1c', x, 0.08, 0, 6, 1.5);
  return s.build(false);
};
export const chicken = (body, tail) => () => {
  const s = new Shape().as('cloth').ball(0.15, body, 0, 0.27, 0.02, 0.85, 0.85, 1.25).limb([0, 0.32, -0.12], [0, 0.48, -0.17], 0.07, 0.05, body).ball(0.062, body, 0, 0.5, -0.18);
  for (let i = -1; i <= 1; i++) s.add(new THREE.ConeGeometry(0.05, 0.3, 5), tail, i * 0.05, 0.42, 0.22, 0.75, 0, i * 0.25);
  for (const k of [-1, 1]) s.ball(0.09, tail, k * 0.12, 0.28, 0.03, 0.4, 0.75, 1.3).as('plastic').limb([k * 0.05, 0.16, 0], [k * 0.05, 0.01, -0.02], 0.012, 0.012, '#e8a31c').ball(0.012, '#0b0b0d', k * 0.052, 0.52, -0.21).as('cloth');
  return s.as('leather').box(0.025, 0.09, 0.1, '#d31f1a', 0, 0.57, -0.17).ball(0.026, '#d31f1a', 0, 0.44, -0.235).as('plastic').add(new THREE.ConeGeometry(0.022, 0.07, 6), '#f0a81c', 0, 0.49, -0.26, -Math.PI / 2).build();
};

// A dark armoured van
export const swat = () => {
  const s = new Shape(), navy = '#1b2230', grey = '#2c3442';
  s.as('paint').loft([{ z: -2.75, w: 0.9, a: 0.6, b: 1.25, e: 6 }, { z: -2.6, w: 1.04, a: 0.5, b: 1.38, e: 7 }, { z: -1.7, w: 1.08, a: 0.5, b: 1.5, e: 7 }], navy);
  s.loft([{ z: -1.95, w: 1.04, a: 0.5, b: 1.5, top: 0.98, e: 8 }, { z: -1.35, w: 1.1, a: 0.5, b: 2.36, top: 0.9, e: 8 }, { z: 2.55, w: 1.1, a: 0.5, b: 2.42, top: 0.9, e: 8 }, { z: 2.7, w: 1.02, a: 0.6, b: 2.3, top: 0.9, e: 8 }], navy);
  s.as('glass').box(1.62, 0.46, 0.06, '#0b1018', 0, 1.88, -1.72, -0.62);
  s.as('steel').box(2.24, 0.12, 4.3, grey, 0, 0.62, 0.5).box(2.0, 0.42, 0.18, INK, 0, 0.62, -2.86).box(2.0, 0.24, 0.2, INK, 0, 0.55, 2.78).rod(0.36, 0.14, grey, 0, 2.45, 0.9, 0, 0, 0, 20);
  for (const k of [-1, 1]) {
    s.as('glass').box(0.05, 0.3, 0.55, '#0b1018', k * 1.05, 1.86, -0.9).box(0.05, 0.16, 0.36, '#0b1018', k * 1.05, 1.92, 0.7).box(0.05, 0.16, 0.36, '#0b1018', k * 1.05, 1.92, 1.6).box(0.36, 0.2, 0.05, '#0b1018', k * 0.45, 1.92, 2.7);
    s.as('steel').box(0.9, 1.5, 0.05, grey, k * 0.47, 1.45, 2.69).box(0.05, 0.4, 0.07, '#8a9099', k * 0.1, 1.4, 2.74).box(0.14, 0.05, 1.6, INK, k * 1.12, 0.5, -0.2);
    for (let i = 0; i < 5; i++) s.ball(0.025, '#59616e', k * 1.09, 1.15 + i * 0.2, -1.2);
    s.lamp(0.26, 0.17, 0.05, HEAD, k * 0.72, 0.98, -2.77, 6, 2.2).lamp(0.12, 0.34, 0.04, TAIL, k * 0.94, 1.1, 2.72, 5, 1.6);
  }
  // The roll the spikes come from
  s.rod(0.2, 1.7, '#3a3d44', 0, 0.92, 2.92, 0, 0, Math.PI / 2, 18); for (let i = 0; i < 14; i++) s.as('chrome').add(new THREE.ConeGeometry(0.03, 0.16, 5), '#e6e9ee', -0.75 + i * 0.115, 0.92 + Math.cos(i * 2) * 0.24, 2.92 + Math.sin(i * 2) * 0.24, i * 2);
  s.arches(0.54, 1.02, [-1.85, 1.7]).carWheels(0.48, 0.34, 0.98, [-1.85, 1.7], '#565c66');
  const g = s.build();
  decal(g, 'SWAT', 1.3, 0.36, 0, 1.45, 2.725, 0, 0, 0, '#fff', null);
  for (const k of [-1, 1]) decal(g, 'PULIS', 1.9, 0.44, k * 1.112, 1.3, 0.9, 0, k * Math.PI / 2, 0, '#fff', null);
  return beacons(ground(g, 2.3, 5.8), 2.52, -0.7, 0.5, 0.13, 0.26);
};

// Turns a finished jeepney into the king of the road: higher, wider, on monster wheels, with stacks and spikes
export const MONSTER = { up: 1.15, sx: 1.55, sy: 1.35, sz: 1.12 };
export const monster = (s) => {
  const { up, sx, sy, sz } = MONSTER;
  for (const q of [...s.solid, ...s.lit]) q.scale(sx, sy, sz).translate(0, up, 0);
  for (const l of s.lamps) { l.x *= sx; l.y = l.y * sy + up; l.z *= sz; l.size *= 1.4; }
  s.as('steel').box(1.7, 0.4, 6.2, '#1c1d22', 0, 1.45, 0.1);
  for (const z of [-2.35, 2.3]) {
    s.as('steel').rod(0.17, 3.2, '#2a2c33', 0, 1.1, z, 0, 0, Math.PI / 2, 14);
    for (const k of [-1, 1]) {
      s.carWheel(1.08, 0.86, k * 1.75, z, '#ffc21c').as('rubber');
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; s.plain(0.84, 0.13, 0.2, '#0b0b0d', k * 1.75, 1.08 + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05, a); }
      s.as('chrome').limb([k * 1.1, 2.0, z * 0.8], [k * 1.35, 1.2, z], 0.07, 0.07, '#d92a1c');
      s.add(new THREE.ConeGeometry(0.2, 0.5, 10), '#d5dae2', k * 2.4, 1.08, z, 0, 0, -k * Math.PI / 2);
    }
  }
  for (const k of [-1, 1]) s.as('chrome').rod(0.12, 1.9, '#d5dae2', k * 1.72, 4.0, -1.55, 0, 0, 0, 14).lamp(0.2, 0.1, 0.2, '#ff7a1c', k * 1.72, 4.98, -1.55, 6, 2.2);
  for (let i = -3; i <= 3; i++) s.as('chrome').add(new THREE.ConeGeometry(0.1, 0.45, 8), '#d5dae2', i * 0.4, 1.75, 3.9, Math.PI / 2);
  // A gold crown on the roof
  s.as('chrome').rod(0.62, 0.3, '#ffc21c', 0, 4.65, 0.3, 0, 0, 0, 24); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; s.add(new THREE.ConeGeometry(0.16, 0.5, 6), '#ffc21c', Math.cos(a) * 0.55, 5.0, 0.3 + Math.sin(a) * 0.55).lamp(0.1, 0.1, 0.1, i % 2 ? '#ff2f3f' : '#2fd0ff', Math.cos(a) * 0.55, 5.28, 0.3 + Math.sin(a) * 0.55, 4); }
};

// A gunship with two big rotors. It looks at the rider while it flies ahead.
export const gunship = () => {
  const s = new Shape(), hull = '#39424d', dark = '#20252c', gold = '#ffc21c';
  s.as('army').loft([{ z: -3.6, w: 0.25, a: -0.35, b: 0.15, e: 3 }, { z: -3.0, w: 0.62, a: -0.62, b: 0.5, e: 4 }, { z: -1.6, w: 0.95, a: -0.8, b: 0.95, e: 5 }, { z: 0.8, w: 1.02, a: -0.75, b: 1.05, e: 5 }, { z: 2.4, w: 0.6, a: -0.3, b: 0.9, e: 4 }, { z: 4.6, w: 0.24, a: 0.2, b: 0.75, e: 3 }], hull);
  s.as('glass').loft([{ z: -3.1, w: 0.36, a: 0.2, b: 0.55, e: 3 }, { z: -2.5, w: 0.58, a: 0.3, b: 1.0, e: 3 }, { z: -1.2, w: 0.7, a: 0.4, b: 1.3, e: 3 }, { z: -0.3, w: 0.55, a: 0.6, b: 1.15, e: 3 }], '#0a0f16');
  s.as('army').box(6.4, 0.22, 1.25, hull, 0, 0.75, 0.3).box(0.14, 1.5, 0.9, hull, 0, 1.3, 4.5, 0.4).box(2.4, 0.09, 0.6, hull, 0, 0.7, 4.4);
  for (const k of [-1, 1]) {
    s.as('army').loft([{ z: -1.0, w: 0.3, a: 0.3, b: 0.9, e: 3 }, { z: -0.4, w: 0.45, a: 0.15, b: 1.15, e: 3 }, { z: 1.1, w: 0.36, a: 0.25, b: 1.05, e: 3 }], hull, k * 3.3).as('steel').rod(0.1, 0.7, dark, k * 3.3, 1.4, 0.2);
    s.lamp(0.42, 0.42, 0.06, '#ff7a1c', k * 3.3, 0.65, 1.12, 5, 2);
    // Rockets under the wings, an eye and teeth on the nose
    for (const x of [1.45, 2.2]) { s.as('steel').rod(0.23, 1.2, dark, k * x, 0.32, 0, Math.PI / 2, 0, 0, 16); for (let i = 0; i < 4; i++) s.lamp(0.09, 0.09, 0.04, '#ff3a1c', k * x + (i % 2 - 0.5) * 0.18, 0.32 + ((i >> 1) - 0.5) * 0.18, -0.61, 4); }
    s.as('paint').ball(0.13, '#f3f2ee', k * 0.5, 0.1, -3.08, 0.6, 1, 1).ball(0.07, '#c4201a', k * 0.56, 0.1, -3.16, 0.6, 1, 1);
    for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(0.07, 0.22, 4), '#f3f2ee', k * (0.2 + i * 0.12), -0.26 - i * 0.03, -3.45 + i * 0.22, Math.PI);
    s.box(0.05, 0.12, 3.2, gold, k * 1.0, 0.2, -0.3);
    s.lamp(0.2, 0.14, 0.08, HEAD, k * 0.3, -0.45, -3.2, 7, 2.6);
  }
  s.as('steel').rod(0.09, 1.5, '#0e0f12', 0, -0.85, -2.9, Math.PI / 2, 0, 0, 12).ball(0.3, dark, 0, -0.78, -2.1);
  const g = s.build(false), hub = new THREE.Group(), black = new THREE.MeshBasicMaterial({ color: '#0c0d10' }), haze = new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, opacity: 0.24, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
  for (const k of [-1, 1]) {
    const one = new THREE.Group(); one.position.set(k * 3.3, 1.78, 0.2);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 0.24), black); b.rotation.y = i * Math.PI / 3; one.add(b); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.25, 32), haze); disc.rotation.x = -Math.PI / 2; one.add(disc); hub.add(one);
  }
  g.add(hub); g.userData.rotor = hub;
  for (const k of [-1, 1]) decal(g, 'LAWIN', 1.5, 0.36, k * 1.03, 0.42, 0.8, 0, k * Math.PI / 2, 0, '#fff', null);
  return beacons(g, -0.9, -1.2, 0.24, 0.16, 0.24);
};

// A bulldozer that drives backwards in front of the rider, blade first
export const dozer = () => {
  const s = new Shape(), yellow = '#e8a40f', dark = '#1d1e22', deep = '#b97c08';
  s.as('paint').loft([{ z: -2.0, w: 0.72, a: 1.0, b: 2.1, e: 6 }, { z: -1.8, w: 0.85, a: 0.85, b: 2.3, e: 7 }, { z: 0.4, w: 0.9, a: 0.85, b: 2.45, e: 7 }], yellow).box(2.0, 0.9, 1.9, yellow, 0, 1.5, 1.3);
  // Cab with a cage
  s.as('glass').box(1.5, 1.05, 1.35, '#0e141c', 0, 2.95, 1.2).as('paint').box(1.75, 0.14, 1.65, yellow, 0, 3.58, 1.2);
  for (const x of [-0.78, 0.78]) for (const z of [0.5, 1.9]) s.as('steel').box(0.1, 1.25, 0.1, dark, x, 2.95, z);
  for (const x of [-0.45, 0, 0.45]) s.box(0.04, 1.0, 0.04, dark, x, 2.95, 0.48);
  s.as('chrome').rod(0.11, 1.4, '#cfd4dc', 0.5, 2.95, -1.0, 0, 0, 0, 14).as('steel').rod(0.13, 0.1, dark, 0.5, 3.66, -1.0, 0.4, 0, 0, 14);
  for (let i = 0; i < 6; i++) s.box(1.15, 0.05, 0.05, dark, 0, 1.2 + i * 0.16, -2.03);
  for (const k of [-1, 1]) {
    s.as('steel').box(0.62, 0.62, 3.6, deep, k * 1.45, 0.75, 0.2);
    for (let i = 0; i < 40; i++) { // tracks
      const u = i / 40 * 11.6; let z, y, a = 0; const r = 0.62, L = 3.85;
      if (u < L) { z = -L / 2 + u; y = 0.06; } else if (u < L + 1.95) { a = (u - L) / 1.95 * Math.PI; z = L / 2 + Math.sin(a) * r; y = 0.06 + r - Math.cos(a) * r; a = -a; } else if (u < L * 2 + 1.95) { z = L / 2 - (u - L - 1.95); y = 1.3; } else { a = (u - L * 2 - 1.95) / 1.95 * Math.PI; z = -L / 2 - Math.sin(a) * r; y = 0.06 + r + Math.cos(a) * r; a = Math.PI - a; }
      s.plain(0.72, 0.1, 0.27, i % 2 ? '#15161a' : '#26282e', k * 1.45, y, z + 0.2, a);
    }
    s.as('steel').limb([k * 1.45, 0.8, -0.6], [k * 1.5, 0.75, -2.75], 0.13, 0.13, deep).as('chrome').limb([k * 0.7, 1.9, -1.6], [k * 0.9, 1.3, -2.75], 0.07, 0.07, '#d5dae2');
    s.lamp(0.26, 0.2, 0.08, HEAD, k * 0.62, 3.72, 0.45, 7, 2.8).lamp(0.2, 0.2, 0.06, HEAD, k * 0.5, 2.22, -1.95, 7, 2.2);
  }
  // The blade: curved, striped at the edge, with teeth
  for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; s.as('steel').plain(4.6, 0.46, 0.12, i % 2 ? '#c98d0a' : yellow, 0, 0.45 + i * 0.4, -2.95 + Math.cos(a * 1.6) * 0.32 - 0.3, a * 0.8); }
  for (let i = 0; i < 10; i++) s.as('paint').plain(0.24, 0.3, 0.14, '#17181c', -2.05 + i * 0.456, 2.02, -3.03, 0.4, 0, 0.45);
  for (let i = 0; i < 9; i++) s.as('chrome').add(new THREE.ConeGeometry(0.13, 0.42, 6), '#cfd4dc', -2 + i * 0.5, 0.26, -3.2, -Math.PI / 2);
  // Two angry eyes, painted on
  for (const k of [-1, 1]) s.as('paint').ball(0.36, '#f3f2ee', k * 0.85, 1.25, -2.98, 1, 0.8, 0.25).ball(0.15, '#0b0b0d', k * 0.75, 1.2, -3.08, 1, 1, 0.3).box(0.8, 0.14, 0.12, '#0b0b0d', k * 0.85, 1.62, -3.08, 0, 0, k * 0.35);
  const g = s.build();
  decal(g, 'BOY BULLDOZ', 2.6, 0.3, 0, 0.62, -3.2, 0.1, Math.PI, 0, '#17181c', null);
  return beacons(ground(g, 4.6, 6), 3.76, 1.5, 0.34, 0.2, 0.3);
};

// Three veils of dust, one inside the other, each turning at its own speed
export function twister() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), q = c.getContext('2d');
  for (let i = 0; i < 260; i++) { const y = Math.random() * 256, x = Math.random() * 256, l = 30 + Math.random() * 120, a = 0.05 + Math.random() * 0.2; q.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,244,226' : '150,128,104'},${a})`; q.lineWidth = 1 + Math.random() * 7; for (const o of [0, -256]) { q.beginPath(); q.moveTo(x + o, y); q.lineTo(x + o + l, y - l * 0.22); q.stroke(); } }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const root = new THREE.Group();
  root.veils = [1, 0.72, 0.45].map((k, n) => {
    const pts = []; for (let i = 0; i <= 14; i++) { const f = i / 14; pts.push(new THREE.Vector2((0.7 + f ** 1.7 * 7.5) * k + 0.15, f * 19)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 30), new THREE.MeshBasicMaterial({ map: map.clone(), color: '#c9b494', transparent: true, opacity: 0.85 - n * 0.1, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }));
    m.material.map.repeat.set(2, 2); m.renderOrder = 3 + n; m.frustumCulled = false; root.add(m); return m;
  });
  root.visible = false;
  return root;
}
