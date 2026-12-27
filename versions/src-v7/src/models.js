// Every vehicle and the rider. Models face -z, which is "up the road". Sizes in metres.
import * as THREE from 'three';
import { Shape, surface, glow } from './shape.js';
import { softDot, textPlate } from './textures.js';

const HEAD = '#fff0cf', TAIL = '#ff1d12';

function restArm(s, k, { jacket, jacket2 }) {
  s.as('cloth').limb([k * 0.21, 1.41, -0.14], [k * 0.33, 1.19, -0.16], 0.075, 0.056, jacket).limb([k * 0.33, 1.19, -0.16], [k * 0.33, 1.1, -0.4], 0.056, 0.042, jacket);
  s.as('leather').ball(0.052, '#17181c', k * 0.33, 1.095, -0.42, 1, 0.85, 1.15).as('plastic').ball(0.05, jacket2, k * 0.345, 1.2, -0.135, 0.9, 1.1, 1).as('cloth');
}
function restLeg(s, k, { trousers }) {
  s.as('cloth').limb([k * 0.12, 0.98, 0.24], [k * 0.25, 0.86, -0.17], 0.105, 0.076, trousers).limb([k * 0.25, 0.86, -0.17], [k * 0.21, 0.46, 0.14], 0.074, 0.055, trousers);
  s.as('leather').limb([k * 0.21, 0.42, 0.18], [k * 0.21, 0.37, -0.04], 0.05, 0.042, '#121317').as('plastic').ball(0.07, '#1a1b1f', k * 0.255, 0.865, -0.195, 0.9, 1.15, 0.8).as('cloth');
}

// Weapons point to -z, the grip is at 0, 0, 0. q = size
function weapon(s, kind, q = 1, x = 0, y = 0, z = 0) {
  const box = (w, h, d, c, a, b, e, r = 0) => s.box(w * q, h * q, d * q, c, x + a * q, y + b * q, z + e * q, r), rod = (r, l, c, a, b, e) => s.rod(r * q, l * q, c, x + a * q, y + b * q, z + e * q, Math.PI / 2, 0, 0, 16);
  s.as('steel');
  if (kind === 'pistol') { box(0.045, 0.06, 0.26, '#30333a', 0, 0.07, -0.1); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0.02, 0.2); rod(0.013, 0.04, '#0b0b0d', 0, 0.075, -0.24); }
  else if (kind === 'smg') { box(0.065, 0.1, 0.42, '#2a2d33', 0, 0.07, -0.12); box(0.045, 0.24, 0.07, '#1b1c20', 0, -0.08, -0.16, -0.15); box(0.04, 0.13, 0.06, '#1b1c20', 0, -0.03, 0.05, 0.2); rod(0.022, 0.26, '#111215', 0, 0.08, -0.44); box(0.03, 0.07, 0.26, '#3b3e45', 0, 0.06, 0.2); box(0.02, 0.05, 0.04, '#e0a90f', 0, 0.145, -0.02); }
  else if (kind === 'bazooka') { s.as('army'); rod(0.075, 1.25, '#5a6236', 0, 0.12, -0.2); rod(0.1, 0.12, '#33381f', 0, 0.12, -0.84); rod(0.1, 0.16, '#33381f', 0, 0.12, 0.45); rod(0.078, 0.07, '#e0a90f', 0, 0.12, -0.5); s.as('steel'); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); rod(0.055, 0.02, '#a3201a', 0, 0.12, -0.9); }
  else if (kind === 'rocket') { box(0.26, 0.26, 0.85, '#8f1f1a', 0, 0.16, -0.2); for (const a of [-0.06, 0.06]) for (const b of [0.1, 0.22]) { rod(0.045, 0.02, '#0a0a0c', a, b, -0.635); s.lamp(0.03 * q, 0.03 * q, 0.02 * q, '#ff5a1c', x + a * q, y + b * q, z - 0.645 * q, 3); } box(0.27, 0.05, 0.3, '#e9e6df', 0, 0.16, 0); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); }
  return s;
}
const drop = (kind, ring) => () => {
  const s = new Shape();
  if (kind === 'grenade') for (const [x, y] of [[-0.3, 0], [0.3, 0], [0, 0.42]]) grenadeShape(s, 2.2, x, y);
  else if (kind === 'freeze') { s.as('chrome').rod(0.5, 0.2, '#cfe9ff', 0, 0.1, 0, Math.PI / 2, 0, 0, 28).lamp(0.09, 0.4, 0.26, '#2fb4ff', 0, 0.26, 0, 3).lamp(0.3, 0.09, 0.26, '#2fb4ff', 0.12, 0.1, 0, 3); s.as('chrome').rod(0.07, 0.16, '#cfe9ff', 0, 0.66, 0); }
  else if (kind === 'nuke') { s.as('paint').ball(0.36, '#e2b714', 0, 0.1, 0, 1, 1.5, 1).box(0.06, 0.4, 0.7, '#1b1c20', 0, 0.66, 0).box(0.7, 0.4, 0.06, '#1b1c20', 0, 0.66, 0).as('steel').rod(0.37, 0.12, '#1b1c20', 0, 0.1, 0, 0, 0, 0, 24); }
  else weapon(s, kind, kind === 'smg' ? 2 : 1.5, 0, 0, 0.2);
  s.add(new THREE.TorusGeometry(0.95, 0.05, 8, 40).rotateX(Math.PI / 2), ring, 0, -0.75, 0, 0, 0, 0, 3).add(new THREE.TorusGeometry(0.7, 0.03, 8, 40).rotateX(Math.PI / 2), ring, 0, -0.75, 0, 0, 0, 0, 2);
  return s.build(false);
};
function grenadeShape(s, q, x = 0, y = 0) { return s.as('army').ball(0.09 * q, '#46522a', x, y, 0, 1, 1.2, 1).as('steel').box(0.05 * q, 0.06 * q, 0.05 * q, '#9a9da4', x, y + 0.12 * q, 0).box(0.02 * q, 0.12 * q, 0.04 * q, '#c9ccd2', x + 0.05 * q, y + 0.09 * q, 0); }
const bottle = () => new Shape().as('glass').rod(0.08, 0.26, '#2f6b3a', 0, 0, 0).rod(0.035, 0.14, '#2f6b3a', 0, 0.18, 0).lamp(0.12, 0.2, 0.12, '#ffae3c', 0, 0.32, 0, 7, 2.6).build(false);
const wire = () => {
  const s = new Shape().as('steel');
  if (Shape.low) for (let i = 0; i < 8; i++) s.box(0.5, 0.05, 0.05, '#a9adb5', -2.1 + i * 0.6, 0.5, 0, 0, 0, i % 2 ? 0.9 : -0.9);
  else for (let i = 0; i < 17; i++) s.add(new THREE.TorusGeometry(0.42, 0.016, 5, 18).rotateY(Math.PI / 2 + (i % 2 ? 0.45 : -0.45)), '#c3c7ce', -2.24 + i * 0.28, 0.46, 0);
  if (!Shape.low) for (let i = 0; i < 40; i++) { const a = i * 2.4; s.plain(0.13, 0.014, 0.014, '#e6e9ee', -2.3 + i * 0.118, 0.46 + Math.cos(a) * 0.42, Math.sin(a) * 0.42, a, a, 0.6); }
  for (const x of [-2.4, 0, 2.4]) s.as('leather').box(0.09, 1.25, 0.09, '#6b4a2c', x, 0.55, 0.05, 0, 0, 0.5).box(0.09, 1.25, 0.09, '#6b4a2c', x, 0.55, -0.05, 0, 0, -0.5);
  // Bright boards, so that it can be seen in time
  for (const x of [-1.2, 1.2]) { s.as('paint').box(1.1, 0.34, 0.05, '#e9e6df', x, 1.16, 0.1); for (let i = 0; i < 4; i++) s.box(0.13, 0.35, 0.06, '#d31f1a', x - 0.42 + i * 0.28, 1.16, 0.1); s.lamp(0.12, 0.12, 0.1, '#ff3a1c', x, 1.42, 0.1, 6, 1.6); }
  return ground(s.build(), 5, 1.2);
};
const ramp = () => {
  // 6.8 m long, 1.7 m high at the far end (-z), painted so that it is seen from far away
  const s = new Shape().as('steel'), L = 6.8, H = 1.7, a = Math.atan2(H, L), len = Math.hypot(L, H);
  s.plain(2.6, 0.09, len, '#8a5a34', 0, H / 2, 0, a);
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const f = (i + 0.5) / 5; s.plain(0.95, 0.03, 0.34, i % 2 ? '#e9e6df' : '#ffc21c', k * 0.42, H * f + 0.07, L / 2 - L * f, a, k * -0.6, 0); }
  for (const k of [-1, 1]) {
    s.plain(0.1, 0.12, len, '#d31f1a', k * 1.3, H / 2 + 0.05, 0, a);
    for (const f of [0.35, 0.65, 0.97]) s.box(0.12, H * f, 0.12, '#5c432c', k * 1.18, H * f / 2, L / 2 - L * f);
    s.lamp(0.14, 0.2, 0.14, '#ffd23f', k * 1.3, H + 0.2, -L / 2, 7, 2.2).lamp(0.12, 0.12, 0.12, '#ffd23f', k * 1.3, 0.2, L / 2, 7, 1.6);
  }
  s.limb([-1.18, 0.1, -3.2], [1.18, 1.5, -3.2], 0.05, 0.05, '#5c432c').limb([1.18, 0.1, -3.2], [-1.18, 1.5, -3.2], 0.05, 0.05, '#5c432c');
  return ground(s.build(), 2.8, 7.4);
};
const mobCab = () => {
  const s = sedanShape('#e3b41c').as('steel').box(1.5, 0.05, 1.9, '#3a3d44', 0, 1.56, 0.15);
  for (const k of [-1, 1]) { s.limb([k * 0.7, 1.56, -0.75], [k * 0.7, 1.95, -0.75], 0.025, 0.025, '#3a3d44').limb([k * 0.7, 1.56, 1.05], [k * 0.7, 1.95, 1.05], 0.025, 0.025, '#3a3d44').limb([k * 0.7, 1.95, -0.75], [k * 0.7, 1.95, 1.05], 0.025, 0.025, '#3a3d44'); }
  s.as('cloth').box(0.02, 0.6, 0.9, '#c4201a', 0.74, 2.7, 1.3).as('leather').rod(0.02, 1.5, '#6b4a2c', 0.74, 2.3, 0.86);
  return ground(decal(decal(s.build(), 'GALIT', 0.9, 0.26, 0, 0.95, 2.06, -0.75, 0, 0, '#c4201a', null), 'TAXI', 0.7, 0.24, 0.957, 0.6, 0.2, 0, Math.PI / 2, 0, '#111', null), 2, 4.7);
};

function bikeAndRider(s, { body, trim, jacket, jacket2, trousers, helmet, police }) {
  s.bikeWheel(0.33, 0.13, -0.74).bikeWheel(0.33, 0.19, 0.7);
  // Fork, frame, engine, exhaust
  for (const k of [-1, 1]) {
    s.as('chrome').limb([k * 0.11, 0.36, -0.75], [k * 0.12, 1.0, -0.46], 0.03, 0.036, '#c9a24a');
    s.as('steel').limb([k * 0.12, 0.33, 0.7], [k * 0.13, 0.5, 0.12], 0.032, 0.04, '#23252a');
    s.limb([k * 0.1, 0.92, -0.4], [k * 0.15, 0.5, 0.14], 0.035, 0.035, '#2b2e35');
  }
  s.as('steel').box(0.3, 0.3, 0.42, '#34373e', 0, 0.48, -0.06);
  for (let i = 0; i < 6; i++) s.plain(0.34, 0.012, 0.3, '#6a6e77', 0, 0.62 + i * 0.026, -0.12);
  s.as('chrome').rod(0.09, 0.36, '#8f939b', 0, 0.44, 0.02, 0, 0, Math.PI / 2, 18);
  s.limb([0.1, 0.5, -0.24], [0.16, 0.3, 0.1], 0.028, 0.03, '#a88f72').limb([0.16, 0.3, 0.1], [0.21, 0.44, 0.42], 0.03, 0.035, '#a88f72');
  s.limb([0.21, 0.44, 0.42], [0.24, 0.66, 0.92], 0.062, 0.07, '#b9bdc4').as('steel').rod(0.05, 0.03, '#0b0b0d', 0.243, 0.69, 0.985, 1.2);
  // Fairing, tank, seat, tail
  s.as('paint').loft([{ z: -0.86, w: 0.06, a: 0.86, b: 0.96, e: 2.4 }, { z: -0.78, w: 0.15, a: 0.76, b: 1.05, e: 2.6 }, { z: -0.6, w: 0.21, a: 0.66, b: 1.12, top: 0.7, e: 2.8 }, { z: -0.36, w: 0.22, a: 0.56, b: 1.06, top: 0.6, e: 3 }, { z: -0.14, w: 0.17, a: 0.6, b: 0.94, e: 3 }], body);
  s.loft([{ z: -0.36, w: 0.1, a: 0.84, b: 1.0, e: 2.4 }, { z: -0.24, w: 0.18, a: 0.8, b: 1.09, e: 2.6 }, { z: -0.04, w: 0.19, a: 0.78, b: 1.08, top: 0.9, e: 2.6 }, { z: 0.16, w: 0.1, a: 0.78, b: 0.94, e: 2.4 }], body);
  s.loft([{ z: 0.3, w: 0.13, a: 0.78, b: 0.9, e: 3 }, { z: 0.6, w: 0.14, a: 0.84, b: 1.0, e: 3 }, { z: 0.86, w: 0.09, a: 0.95, b: 1.06, e: 3 }, { z: 0.98, w: 0.04, a: 1.01, b: 1.06, e: 2.4 }], trim);
  s.loft([{ z: -1.02, w: 0.05, a: 0.64, b: 0.68 }, { z: -0.76, w: 0.085, a: 0.66, b: 0.73 }, { z: -0.52, w: 0.06, a: 0.58, b: 0.64 }], trim);
  s.as('glass').loft([{ z: -0.68, w: 0.13, a: 1.04, b: 1.14, e: 2.4 }, { z: -0.46, w: 0.15, a: 1.05, b: 1.3, top: 0.7, e: 2.4 }, { z: -0.42, w: 0.14, a: 1.05, b: 1.3, top: 0.7, e: 2.4 }], '#1b222c');
  s.as('leather').loft([{ z: 0.06, w: 0.1, a: 0.86, b: 0.95 }, { z: 0.24, w: 0.16, a: 0.85, b: 0.95 }, { z: 0.5, w: 0.13, a: 0.88, b: 0.99 }, { z: 0.72, w: 0.1, a: 0.95, b: 1.05 }], '#141418');
  s.as('steel').rod(0.018, 0.74, '#1a1b1f', 0, 1.08, -0.42, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) {
    s.as('rubber').rod(0.028, 0.13, '#0d0d10', k * 0.33, 1.08, -0.42, 0, 0, Math.PI / 2);
    s.as('steel').limb([k * 0.24, 1.09, -0.44], [k * 0.38, 1.27, -0.5], 0.01, 0.01, '#1a1b1f').box(0.14, 0.09, 0.03, '#1a1b1f', k * 0.4, 1.3, -0.5);
    s.as('chrome').plain(0.11, 0.065, 0.004, '#dfe4ea', k * 0.4, 1.3, -0.482);
  }
  s.as('plastic').box(0.18, 0.13, 0.015, '#e9e9e4', 0, 0.84, 1.0, -0.3);
  s.lamp(0.17, 0.09, 0.05, HEAD, 0, 0.92, -0.845, 6, 1.5).lamp(0.15, 0.045, 0.03, TAIL, 0, 1.035, 0.985, 6, 1.1);
  s.lamp(0.05, 0.03, 0.02, '#ff8a1c', -0.13, 0.98, 0.92, 2).lamp(0.05, 0.03, 0.02, '#ff8a1c', 0.13, 0.98, 0.92, 2);
  // Rider: hips on the seat, chest over the tank
  s.as('cloth');
  s.loft([{ z: -0.02, w: 0.165, a: -0.12, b: 0.12, e: 2.4 }, { z: 0.18, w: 0.155, a: -0.11, b: 0.12, e: 2.4 }, { z: 0.4, w: 0.205, a: -0.12, b: 0.15, e: 2.5 }, { z: 0.54, w: 0.2, a: -0.1, b: 0.13, e: 2.5 }, { z: 0.63, w: 0.09, a: -0.06, b: 0.07, e: 2.2 }].map((q) => ({ ...q, z: -q.z })).reverse(), jacket, 0, 1.0, 0.22, 0.98);
  s.loft([{ z: -0.42, w: 0.15, a: 0.1, b: 0.162, e: 3 }, { z: -0.33, w: 0.145, a: 0.09, b: 0.152, e: 3 }], jacket2, 0, 1.0, 0.22, 0.98);
  const look = { jacket, jacket2, trousers };
  // The player's right arm and both legs are parts of their own, because they shoot and kick
  for (const k of [-1, 1]) { if (police || Shape.low || k < 0) restArm(s, k, look); if (police || Shape.low) restLeg(s, k, look); }
  if (!police && !Shape.low) {
    // Riding gear: shoulder and elbow armour, belt, seams, knee pads, soles
    for (const k of [-1, 1]) {
      s.as('plastic').ball(0.085, jacket2, k * 0.215, 1.425, -0.13, 1.05, 0.7, 1.15);
      s.as('cloth').limb([k * 0.135, 1.36, 0.03], [k * 0.115, 1.06, 0.29], 0.017, 0.015, jacket2);
    }
    s.as('leather').loft([{ z: -0.03, w: 0.168, a: -0.124, b: 0.128, e: 2.4 }, { z: 0.02, w: 0.168, a: -0.124, b: 0.128, e: 2.4 }], '#0f1013', 0, 1.0, 0.22, 0.98);
    // Hump on the back and helmet stripes, spoiler and vents
    s.as('plastic').ball(0.1, '#121317', 0, 1.475, -0.02, 0.95, 0.62, 1.35);
    s.as('paint').loft([{ z: -0.4, w: 0.028, a: 1.6, b: 1.8, e: 3 }, { z: -0.27, w: 0.032, a: 1.6, b: 1.834, e: 3 }, { z: -0.12, w: 0.028, a: 1.6, b: 1.762, e: 3 }], '#c42a14');
    s.as('plastic').box(0.1, 0.014, 0.05, '#2a2c33', 0, 1.752, -0.125, 0.55);
    for (const k of [-1, 1]) s.as('paint').ball(0.026, '#23252b', k * 0.143, 1.65, -0.26, 0.3, 1.2, 1.2);
    // Bike: rear hugger, plate holder, foot pegs, side panels, tail fins
    s.as('plastic').loft([{ z: 0.45, w: 0.085, a: 0.6, b: 0.66 }, { z: 0.72, w: 0.105, a: 0.66, b: 0.71 }, { z: 0.98, w: 0.09, a: 0.58, b: 0.62 }], '#101115').limb([0, 0.98, 0.86], [0, 0.78, 1.0], 0.022, 0.018, '#101115');
    for (const k of [-1, 1]) {
      s.as('steel').limb([k * 0.13, 0.4, 0.12], [k * 0.27, 0.36, 0.1], 0.014, 0.014, '#8b9098');
      s.as('paint').loft([{ z: 0.34, w: 0.022, a: 0.8, b: 0.9 }, { z: 0.62, w: 0.026, a: 0.86, b: 0.985 }, { z: 0.92, w: 0.012, a: 0.985, b: 1.045 }], body, k * 0.128);
    }
    s.as('chrome').rod(0.082, 0.05, '#d5d9df', 0.236, 0.628, 0.87, 1.2 + Math.PI / 2 - 1.2, 0, 0, 16);
  }
  s.limb([0, 1.44, -0.18], [0, 1.54, -0.25], 0.065, 0.062, '#1a1a1e');
  s.as('paint').ball(0.158, helmet, 0, 1.665, -0.27, 0.94, 1.02, 1.12).loft([{ z: -0.44, w: 0.07, a: 1.53, b: 1.62, e: 2.4 }, { z: -0.36, w: 0.12, a: 1.51, b: 1.64, e: 2.4 }, { z: -0.2, w: 0.13, a: 1.52, b: 1.64, e: 2.4 }], helmet);
  s.as('glass').ball(0.15, '#0b0e14', 0, 1.672, -0.292, 0.96, 0.66, 1.1);
  s.as('paint').plain(0.03, 0.012, 0.22, trim, 0, 1.827, -0.27);
  if (police) for (const k of [-1, 1]) s.as('paint').box(0.17, 0.3, 0.36, body, k * 0.24, 0.8, 0.68);
  return s;
}

// Copy of a model upside down under the see-through road: its reflection
function mirror(mesh) {
  const m = mesh.clone();
  m.scale.y = -1;
  return m;
}
const blobMat = () => new THREE.MeshBasicMaterial({ map: softDot(), color: '#000', transparent: true, opacity: 0.75, depthWrite: false });
let blob;
function ground(group, w, l) {
  if (Shape.low) return group;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, l * 1.35), (blob ||= blobMat()));
  b.rotation.x = -Math.PI / 2;
  b.position.y = 0.035;
  group.add(b);
  return group;
}
// Full detail near the camera. The simple version stands in far away, casts the shadow and makes the reflection.
const noDraw = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function twoLevels(make) {
  Shape.low = true;
  const low = make().children.filter((o) => o.material === surface);
  Shape.low = false;
  const g = make(), moving = [...(g.userData.beacons || []), g.userData.turret, g.userData.rotor];
  if (!low.length) return g;
  const near = g.children.filter((o) => o.isMesh && o.material !== glow && !moving.includes(o));
  for (const o of near) o.castShadow = false;
  const far = low[0], shade = new THREE.Mesh(far.geometry, noDraw), refl = mirror(far);
  far.castShadow = far.visible = refl.castShadow = false;
  refl.layers.set(1); // only drawn while the road is wet
  shade.castShadow = true;
  g.add(far, shade, refl);
  near.push(shade);
  Object.assign(g.userData, { near, far: [far], shade });
  return g;
}
export function setDetail(m, near) {
  if (!m.userData.far || m.userData.isNear === near) return;
  m.userData.isNear = near;
  for (const o of m.userData.near) o.visible = near;
  m.userData.far[0].visible = !near;
}
function decal(group, text, w, h, x, y, z, rx, ry, rz, color, back) {
  if (Shape.low) return group;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), textPlate(text, color, back));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  group.add(m);
  return group;
}

// The player: an everyday underbone street bike, and a kamote in a basketball jersey, shorts and slippers.
// look = { paint, engine, nitro, tires, head, feet } with garage levels 0 to 3, each of them visible
const SKIN = '#b4744a', JERSEY = '#ffc21c', SHORTS = '#2349a8', INK = '#17181c';
const kArm = (s, k) => s.as('leather').limb([k * 0.21, 1.4, 0.03], [k * 0.31, 1.17, -0.08], 0.062, 0.046, SKIN).limb([k * 0.31, 1.17, -0.08], [k * 0.29, 1.05, -0.36], 0.046, 0.034, SKIN).ball(0.045, SKIN, k * 0.29, 1.045, -0.39, 1, 0.85, 1.15);
const SOLE = ['#19a7c4', '#f4f1e8', '#3b2415', '#23262c'];
// A foot at the ankle x, y, z pointing to -z
function kFoot(s, x, y, z, lv) {
  if (!lv) {
    s.as('leather').limb([x, y, z + 0.02], [x, y - 0.045, z - 0.12], 0.04, 0.032, SKIN).ball(0.038, SKIN, x, y - 0.03, z + 0.035);
    s.as('rubber').box(0.105, 0.03, 0.27, SOLE[0], x, y - 0.088, z - 0.055).plain(0.095, 0.008, 0.255, '#f4f1e8', x, y - 0.07, z - 0.055);
    s.limb([x, y - 0.03, z - 0.14], [x - 0.048, y - 0.06, z - 0.03], 0.011, 0.011, SOLE[0]).limb([x, y - 0.03, z - 0.14], [x + 0.048, y - 0.06, z - 0.03], 0.011, 0.011, SOLE[0]);
    return;
  }
  const c = ['', '#d92a1c', '#7a4a24', '#2b2e35'][lv];
  s.as('leather').limb([x, y + (lv > 1 ? 0.12 : 0.02), z + 0.015], [x, y - 0.02, z + 0.01], 0.056, 0.052, c).limb([x, y - 0.02, z], [x, y - 0.045, z - 0.13], 0.052, 0.046, c);
  s.as('rubber').box(0.11, 0.035, 0.28, SOLE[lv], x, y - 0.088, z - 0.055);
  if (lv === 1) s.as('cloth').box(0.116, 0.025, 0.1, '#ffffff', x, y - 0.03, z - 0.02);
  if (lv === 3) s.as('chrome').ball(0.058, '#dfe4ea', x, y - 0.045, z - 0.15, 1, 0.8, 1.1);
}
function kLeg(s, k, lv) {
  s.as('cloth').limb([k * 0.1, 0.92, 0.2], [k * 0.19, 0.86, -0.13], 0.115, 0.1, SHORTS);
  s.as('leather').limb([k * 0.19, 0.86, -0.13], [k * 0.205, 0.83, -0.22], 0.07, 0.062, SKIN).limb([k * 0.205, 0.83, -0.22], [k * 0.19, 0.42, -0.02], 0.062, 0.04, SKIN);
  kFoot(s, k * 0.19, 0.4, -0.02, lv);
}
function kHead(s, lv) {
  const y = 1.67, z = -0.02;
  s.as('leather').limb([0, 1.43, 0.045], [0, 1.58, 0.01], 0.055, 0.052, SKIN).ball(0.112, SKIN, 0, y, z, 0.88, 1.12, 1).ball(0.026, SKIN, 0.1, y - 0.01, z + 0.01, 0.5, 1.2, 0.8).ball(0.026, SKIN, -0.1, y - 0.01, z + 0.01, 0.5, 1.2, 0.8).ball(0.02, SKIN, 0, y - 0.01, z - 0.115);
  if (lv < 3) for (const k of [-1, 1]) s.as('plastic').ball(0.016, '#f5f2ea', k * 0.04, y + 0.02, z - 0.1).ball(0.009, INK, k * 0.04, y + 0.02, z - 0.113);
  if (lv < 2) s.as('cloth').ball(0.118, INK, 0, y + 0.035, z + 0.022, 0.93, 1.02, 0.98);
  if (!lv) for (let i = 0; i < 9; i++) { const a = i * 2.4; s.add(new THREE.ConeGeometry(0.036, 0.11, 5), INK, Math.sin(a) * 0.055, y + 0.15, z + 0.02 + Math.cos(a) * 0.055, Math.cos(a) * 0.5 + 0.25, 0, -Math.sin(a) * 0.5); }
  if (lv === 1) { // the pot
    s.as('chrome').rod(0.142, 0.15, '#d4d9df', 0, y + 0.115, z + 0.015, 0, 0, 0, 22).rod(0.152, 0.018, '#eef1f4', 0, y + 0.045, z + 0.015, 0, 0, 0, 22).ball(0.142, '#d4d9df', 0, y + 0.188, z + 0.015, 1, 0.25, 1);
    for (const k of [-1, 1]) s.as('plastic').box(0.055, 0.025, 0.09, INK, k * 0.165, y + 0.13, z + 0.015);
  }
  if (lv === 2) {
    s.as('paint').add(new THREE.SphereGeometry(0.15, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(0.94, 1.02, 1.05), '#e8e5dc', 0, y + 0.035, z + 0.012, 0.1).box(0.05, 0.02, 0.24, '#d92a1c', 0, y + 0.186, z + 0.02).box(0.2, 0.014, 0.08, INK, 0, y + 0.06, z - 0.165, 0.18);
    s.as('leather').limb([0.105, y, z], [0.03, y - 0.13, z - 0.05], 0.007, 0.007, INK).limb([-0.105, y, z], [-0.03, y - 0.13, z - 0.05], 0.007, 0.007, INK);
  }
  if (lv === 3) {
    s.as('paint').ball(0.156, '#f0eee6', 0, y + 0.012, z + 0.006, 0.93, 1.06, 1.08).box(0.055, 0.02, 0.2, '#d92a1c', 0, y + 0.172, z + 0.015).box(0.16, 0.08, 0.08, '#f0eee6', 0, y - 0.085, z - 0.115);
    s.as('glass').ball(0.15, '#10151d', 0, y + 0.02, z - 0.022, 0.9, 0.5, 1.02);
  }
}
function underbone(s, look) {
  const c = look.paint, rim = [null, '#ffd21f', '#e23a22', '#e6b422'][look.tires], fat = look.tires * 0.012;
  s.bikeWheel(0.3, 0.085 + fat, -0.66).bikeWheel(0.3, 0.1 + fat * 1.6, 0.62);
  if (rim && !Shape.low) for (const z of [-0.66, 0.62]) for (const k of [-1, 1]) s.as('paint').add(new THREE.TorusGeometry(0.205, 0.014 + look.tires * 0.003, 6, 26).rotateY(Math.PI / 2), rim, k * (0.045 + fat), 0.3, z);
  // Fork, mudguard, frame, swing arm
  for (const k of [-1, 1]) {
    s.as('chrome').limb([k * 0.075, 0.31, -0.66], [k * 0.08, 0.86, -0.43], 0.022, 0.026, '#c9cdd4');
    s.as('steel').limb([k * 0.09, 0.3, 0.62], [k * 0.1, 0.42, 0.1], 0.022, 0.028, '#2a2c31').limb([k * 0.115, 0.36, 0.56], [k * 0.12, 0.72, 0.4], 0.024, 0.02, look.engine > 1 ? '#ffc21c' : '#c22a10');
    s.limb([k * 0.1, 0.31, -0.02], [k * 0.24, 0.31, -0.02], 0.014, 0.014, '#1a1b1f');
  }
  s.as('paint').loft([{ z: -0.95, w: 0.03, a: 0.44, b: 0.47 }, { z: -0.8, w: 0.062, a: 0.57, b: 0.63 }, { z: -0.62, w: 0.066, a: 0.6, b: 0.665 }, { z: -0.42, w: 0.05, a: 0.5, b: 0.56 }], c);
  s.limb([0, 0.86, -0.4], [0, 0.56, -0.02], 0.085, 0.09, c);
  // Leg shield: two wings and a nose
  for (const k of [-1, 1]) s.loft([{ z: -0.05, w: 0.035, a: -0.24, b: 0.16, e: 3 }, { z: 0, w: 0.075, a: -0.27, b: 0.22, e: 3 }, { z: 0.045, w: 0.06, a: -0.24, b: 0.18, e: 3 }], c, k * 0.165, 0.66, -0.33, 0.22, k * 0.35);
  s.loft([{ z: -0.52, w: 0.055, a: 0.72, b: 0.9, e: 3 }, { z: -0.42, w: 0.115, a: 0.62, b: 0.95, e: 3 }, { z: -0.3, w: 0.09, a: 0.66, b: 0.93, e: 3 }], c);
  s.as('plastic').box(0.035, 0.22, 0.012, '#f4f1e8', 0.165, 0.68, -0.395, 0.22, -0.35).box(0.035, 0.22, 0.012, '#f4f1e8', -0.165, 0.68, -0.395, 0.22, 0.35);
  // Engine and pipes
  const metal = look.engine > 1 ? '#d8a62a' : '#7d828b', big = 1 + look.engine * 0.09;
  s.as('steel').rod(0.085 * big, 0.3, metal, 0, 0.38, -0.16, Math.PI / 2, 0, 0, 14).box(0.24 * big, 0.2 * big, 0.26, '#4a4e57', 0, 0.38, 0.06).rod(0.085, 0.27, metal, 0, 0.38, 0.06, 0, 0, Math.PI / 2, 18);
  for (let i = 0; i < 5; i++) s.plain(0.21 * big, 0.21 * big, 0.012, '#9a9fa8', 0, 0.38, -0.28 + i * 0.035);
  const muffler = 0.042 + look.engine * 0.011;
  for (const k of look.engine > 2 ? [1, -1] : [1]) {
    s.as('chrome').limb([k * 0.06, 0.3, -0.26], [k * 0.14, 0.25, 0.1], 0.02, 0.022, '#b59a78').limb([k * 0.14, 0.25, 0.1], [k * 0.165, 0.33, 0.36], 0.022, 0.028, '#b59a78');
    s.limb([k * 0.165, 0.33, 0.36], [k * 0.185, 0.44, 0.86], muffler, muffler * 1.12, look.engine ? '#e3e7ec' : '#5d6067').as('steel').rod(muffler * 0.72, 0.03, '#070708', k * 0.187, 0.452, 0.92, 1.35);
  }
  // Side covers, tail, seat, rack
  s.as('paint').loft([{ z: 0.0, w: 0.08, a: 0.56, b: 0.72, e: 3 }, { z: 0.2, w: 0.125, a: 0.54, b: 0.79, e: 3 }, { z: 0.55, w: 0.12, a: 0.64, b: 0.82, e: 3 }, { z: 0.84, w: 0.075, a: 0.76, b: 0.87, e: 3 }, { z: 0.93, w: 0.045, a: 0.8, b: 0.86, e: 3 }], c);
  s.as('leather').loft([{ z: -0.02, w: 0.075, a: 0.74, b: 0.8 }, { z: 0.14, w: 0.13, a: 0.77, b: 0.86 }, { z: 0.42, w: 0.135, a: 0.79, b: 0.875 }, { z: 0.5, w: 0.13, a: 0.8, b: 0.905 }, { z: 0.78, w: 0.1, a: 0.84, b: 0.92 }], '#1b1b20');
  for (const k of [-1, 1]) s.as('chrome').limb([k * 0.12, 0.85, 0.58], [k * 0.1, 0.96, 0.94], 0.012, 0.012, '#cfd3d9');
  s.limb([0.1, 0.96, 0.94], [-0.1, 0.96, 0.94], 0.012, 0.012, '#cfd3d9');
  s.as('plastic').box(0.13, 0.24, 0.02, INK, 0, 0.62, 0.92, 0.22).box(0.2, 0.12, 0.014, '#f2efe6', 0, 0.66, 0.962, -0.12);
  // Handlebar with its cover, headlight, grips, mirrors
  s.as('paint').loft([{ z: -0.55, w: 0.07, a: 0.96, b: 1.05, e: 2.6 }, { z: -0.47, w: 0.13, a: 0.93, b: 1.09, e: 2.8 }, { z: -0.36, w: 0.12, a: 0.95, b: 1.07, e: 3 }], c);
  s.as('steel').limb([0, 0.9, -0.42], [0, 1.0, -0.42], 0.03, 0.03, INK).rod(0.014, 0.62, '#1a1b1f', 0, 1.03, -0.39, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) {
    s.as('rubber').rod(0.024, 0.12, '#0d0d10', k * 0.3, 1.03, -0.39, 0, 0, Math.PI / 2);
    s.as('steel').limb([k * 0.2, 1.04, -0.4], [k * 0.31, 1.24, -0.42], 0.008, 0.008, '#c9cdd4').ball(0.055, INK, k * 0.33, 1.27, -0.42, 1.1, 0.8, 0.25).as('chrome').ball(0.046, '#dfe4ea', k * 0.33, 1.27, -0.41, 1.1, 0.8, 0.2);
  }
  s.lamp(0.13, 0.08, 0.03, HEAD, 0, 1.01, -0.555, 6, 1.5).lamp(0.12, 0.05, 0.03, TAIL, 0, 0.83, 0.94, 6, 1.1).lamp(0.04, 0.03, 0.02, '#ff8a1c', -0.09, 0.79, 0.91, 2).lamp(0.04, 0.03, 0.02, '#ff8a1c', 0.09, 0.79, 0.91, 2);
  // Nitro bottles
  for (let i = 0; i < Math.min(2, look.nitro); i++) { const x = i ? 0.17 : -0.17, col = look.nitro > 2 ? '#ff5a1f' : '#1f7bff'; s.as('paint').rod(0.05, 0.3, col, x, 0.66, 0.36, Math.PI / 2 - 0.15, 0, 0, 16).ball(0.05, col, x, 0.682, 0.21).as('chrome').rod(0.02, 0.07, '#dfe4ea', x, 0.692, 0.15, Math.PI / 2 - 0.15); }
}
function kamoteOnBike(s, look) {
  underbone(s, look);
  // Hips on the seat, back almost straight. The jersey has no sleeves.
  s.as('cloth').loft([{ z: -0.02, w: 0.165, a: -0.12, b: 0.12, e: 2.4 }, { z: 0.18, w: 0.155, a: -0.11, b: 0.12, e: 2.4 }, { z: 0.38, w: 0.185, a: -0.12, b: 0.135, e: 2.5 }, { z: 0.5, w: 0.165, a: -0.09, b: 0.115, e: 2.5 }, { z: 0.555, w: 0.08, a: -0.05, b: 0.06, e: 2.2 }].map((q) => ({ ...q, z: -q.z })).reverse(), JERSEY, 0, 0.94, 0.22, 1.2);
  s.loft([{ z: -0.05, w: 0.172, a: -0.126, b: 0.128, e: 2.4 }, { z: 0.05, w: 0.172, a: -0.126, b: 0.128, e: 2.4 }], SHORTS, 0, 0.94, 0.22, 1.2);
  for (const k of [-1, 1]) { s.as('leather').ball(0.066, SKIN, k * 0.195, 1.405, 0.035); s.as('cloth').limb([k * 0.163, 0.98, 0.21], [k * 0.178, 1.28, 0.09], 0.02, 0.02, SHORTS); }
  kHead(s, look.head);
  for (const k of [-1, 1]) { if (Shape.low || k < 0) kArm(s, k); if (Shape.low) kLeg(s, k, look.feet); }
  return s;
}
export function makePlayer(look = {}) {
  look = { paint: '#d8340f', engine: 0, nitro: 0, tires: 0, head: 0, feet: 0, ...look };
  const g = twoLevels(() => {
    const m = ground(kamoteOnBike(new Shape(), look).build(), 0.8, 2.1);
    decal(m, 'KAMOTE', 0.19, 0.055, 0, 0.66, 0.972, -0.12, 0, 0, '#111', null);
    decal(m, 'KAMOTE', 0.25, 0.07, 0, 1.33, 0.252, -0.371, 0, 0, SHORTS, null);
    return decal(m, '01', 0.4, 0.13, 0, 1.21, 0.292, -0.371, 0, 0, SHORTS, null);
  });
  const one = (fill) => { const s = new Shape(); fill(s); return s.build(false); };
  const parts = (g.userData.parts = {
    arm: one((s) => kArm(s, 1)), left: one((s) => kLeg(s, -1, look.feet)), right: one((s) => kLeg(s, 1, look.feet)),
    // Stretched-out versions, turned toward the target
    aim: new THREE.Group(), kick: one((s) => {
      s.as('cloth').limb([0, 0, 0], [0.34, 0.01, -0.02], 0.112, 0.1, SHORTS);
      s.as('leather').limb([0.34, 0.01, -0.02], [0.48, 0.02, -0.04], 0.072, 0.064, SKIN).limb([0.48, 0.02, -0.04], [0.95, 0.05, -0.06], 0.062, 0.042, SKIN);
      const lv = look.feet, sole = lv ? SOLE[lv] : SOLE[0];
      s.box(0.07, 0.24, 0.09, ['', '#d92a1c', '#7a4a24', '#2b2e35'][lv] || SKIN, 1.0, 0.1, -0.06).as('rubber').box(0.035, 0.3, 0.115, sole, 1.055, 0.1, -0.06);
      if (lv === 3) s.as('chrome').ball(0.065, '#dfe4ea', 1.02, 0.23, -0.06);
    }), guns: {},
  });
  parts.aim.add(one((s) => s.as('leather').limb([0, 0, 0], [0.03, -0.06, -0.3], 0.064, 0.048, SKIN).limb([0.03, -0.06, -0.3], [0, 0, -0.56], 0.048, 0.036, SKIN).ball(0.05, SKIN, 0, 0, -0.6)));
  for (const kind of ['pistol', 'smg', 'bazooka', 'rocket']) { const w = one((s) => weapon(s, kind, kind === 'pistol' ? 1.35 : 1.15, 0, 0.02, -0.62)); parts.guns[kind] = w; parts.aim.add(w); }
  parts.aim.position.set(0.22, 1.4, 0.02);
  parts.kick.position.set(0.12, 0.9, 0.12);
  g.add(parts.arm, parts.left, parts.right, parts.aim, parts.kick);
  return g;
}

function beacons(group, y, z, w = 0.42, h = 0.14, d = 0.24) {
  const lamp = (color, x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(6) }));
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  group.userData.beacons = [lamp('#ff1420', -w * 0.55), lamp('#1a46ff', w * 0.55)];
  return group;
}

const CAR = [
  { z: -2.26, w: 0.66, a: 0.36, b: 0.6, e: 3.5 }, { z: -2.2, w: 0.78, a: 0.27, b: 0.7, e: 4.5 }, { z: -2.02, w: 0.88, a: 0.23, b: 0.77, top: 0.95, e: 5 },
  { z: -1.4, w: 0.92, a: 0.22, b: 0.86, top: 0.92, e: 5 }, { z: -0.82, w: 0.93, a: 0.22, b: 0.95, top: 0.91, e: 5 }, { z: 0.4, w: 0.94, a: 0.22, b: 0.98, top: 0.92, e: 5 },
  { z: 1.5, w: 0.93, a: 0.23, b: 1.01, top: 0.9, e: 5 }, { z: 2.04, w: 0.88, a: 0.26, b: 0.99, top: 0.9, e: 5 }, { z: 2.2, w: 0.8, a: 0.32, b: 0.9, e: 4.5 }, { z: 2.26, w: 0.68, a: 0.4, b: 0.78, e: 3.5 },
];
const CABIN = [
  { z: -1.02, w: 0.74, a: 0.84, b: 0.93, top: 0.95, e: 5 }, { z: -0.62, w: 0.79, a: 0.84, b: 1.2, top: 0.84, e: 5 }, { z: -0.24, w: 0.81, a: 0.84, b: 1.4, top: 0.76, e: 5 },
  { z: 0.3, w: 0.82, a: 0.84, b: 1.45, top: 0.75, e: 5 }, { z: 0.92, w: 0.81, a: 0.84, b: 1.41, top: 0.76, e: 5 }, { z: 1.36, w: 0.78, a: 0.84, b: 1.2, top: 0.84, e: 5 }, { z: 1.7, w: 0.73, a: 0.84, b: 0.99, top: 0.95, e: 5 },
];

function sedanShape(color, { roof = color, rim } = {}) {
  const s = new Shape().as('paint').loft(CAR, color).as('glass').loft(CABIN, '#0c1016');
  s.as('paint').loft([{ z: -0.36, w: 0.56, a: 1.33, b: 1.37 }, { z: -0.12, w: 0.6, a: 1.38, b: 1.452 }, { z: 0.3, w: 0.62, a: 1.4, b: 1.485 }, { z: 0.84, w: 0.61, a: 1.38, b: 1.452 }, { z: 1.02, w: 0.57, a: 1.33, b: 1.385 }], roof);
  s.band(CABIN, 0.28, 0.09, 0.008, color).band(CABIN, 1.06, 0.2, 0.008, color).band(CABIN, -0.8, 0.05, 0.008, color);
  s.as('rubber').band(CAR, -0.72, 0.016, 0.003, '#050506').band(CAR, 0.28, 0.016, 0.003, '#050506').band(CAR, 1.12, 0.016, 0.003, '#050506');
  for (const k of [-1, 1]) {
    s.as('chrome').box(0.03, 0.03, 0.17, '#d9dde3', k * 0.945, 0.79, 0.12).box(0.03, 0.03, 0.17, '#d9dde3', k * 0.945, 0.79, 0.95);
    s.as('paint').box(0.2, 0.13, 0.11, color, k * 0.97, 1.0, -0.62);
    s.as('chrome').plain(0.15, 0.09, 0.005, '#cfd6de', k * 0.97, 1.0, -0.562);
    s.as('glass').box(0.42, 0.15, 0.2, '#30353d', k * 0.6, 0.655, -2.1).box(0.42, 0.17, 0.2, '#3a0705', k * 0.62, 0.8, 2.1);
    s.lamp(0.22, 0.07, 0.03, HEAD, k * 0.62, 0.66, -2.205, 6, 1.9).lamp(0.34, 0.05, 0.03, TAIL, k * 0.62, 0.81, 2.205, 5, 1.5);
  }
  s.as('plastic').box(1.0, 0.14, 0.1, '#0c0d10', 0, 0.44, -2.21).box(1.3, 0.12, 0.1, '#121316', 0, 0.38, 2.2);
  s.as('chrome').box(0.62, 0.05, 0.05, '#d9dde3', 0, 0.63, -2.24).rod(0.035, 0.12, '#8a8e96', 0.55, 0.28, 2.24, Math.PI / 2);
  s.as('plastic').box(0.44, 0.13, 0.02, '#ecece6', 0, 0.6, 2.265).box(0.44, 0.12, 0.02, '#ecece6', 0, 0.42, -2.27);
  return s.arches(0.4, 0.855, [-1.36, 1.36]).carWheels(0.335, 0.22, 0.85, [-1.36, 1.36], rim);
}

const jeepney = (main, stripe, accent, name) => {
  const s = new Shape();
  s.as('paint').box(1.98, 0.86, 4.6, main, 0, 1.08, 0.85);
  s.box(2.02, 0.15, 4.5, stripe, 0, 1.22, 0.85).box(2.025, 0.06, 4.5, accent, 0, 1.08, 0.85).box(2.02, 0.1, 4.5, accent, 0, 0.8, 0.85);
  s.as('leather').box(1.8, 0.62, 3.9, '#15110f', 0, 1.8, 0.95);
  s.as('cloth').box(0.3, 0.3, 3.4, '#8a1f1f', 0.7, 1.55, 1.1).box(0.3, 0.3, 3.4, '#8a1f1f', -0.7, 1.55, 1.1);
  s.as('chrome').box(2.12, 0.16, 5.15, '#c7ccd4', 0, 2.2, 0.62).box(1.9, 0.05, 4.4, '#aeb4bd', 0, 2.31, 0.8);
  for (const k of [-1, 1]) { s.limb([k * 0.86, 2.48, -1.2], [k * 0.86, 2.48, 2.7], 0.02, 0.02, '#d5dae2'); for (let z = -1.2; z < 2.9; z += 0.78) s.rod(0.016, 0.2, '#d5dae2', k * 0.86, 2.38, z, 0, 0, 0, 6); }
  for (let z = -1.3; z <= 3.1; z += 0.73) for (const k of [-1, 1]) s.box(0.06, 0.66, 0.07, '#d5dae2', k * 0.97, 1.82, z);
  // Chrome bonnet with grille, horses and horns
  s.loft([{ z: -3.02, w: 0.56, a: 0.66, b: 1.3, e: 5 }, { z: -2.9, w: 0.62, a: 0.62, b: 1.4, top: 0.92, e: 5 }, { z: -1.45, w: 0.76, a: 0.62, b: 1.52, top: 0.94, e: 5 }], '#d9dee6');
  s.as('steel').box(0.86, 0.5, 0.06, '#16181c', 0, 0.98, -3.03);
  for (let i = 0; i < 9; i++) s.as('chrome').plain(0.03, 0.48, 0.03, '#e5e9ef', -0.36 + i * 0.09, 0.98, -3.07);
  s.box(2.04, 0.17, 0.16, '#d9dee6', 0, 0.52, -3.16).box(0.9, 0.12, 0.44, '#aeb4bd', 0, 0.44, 3.22);
  s.ball(0.07, '#e5e9ef', 0, 1.52, -2.72, 0.7, 1.6, 1.6);
  s.as('paint');
  for (const k of [-1, 1]) {
    s.loft([{ z: -3.0, w: 0.17, a: 0.62, b: 0.76 }, { z: -2.5, w: 0.2, a: 0.86, b: 1.0 }, { z: -1.8, w: 0.2, a: 0.82, b: 0.96 }, { z: -1.35, w: 0.18, a: 0.5, b: 0.66 }], stripe, k * 0.84);
    s.as('chrome').rod(0.15, 0.16, '#d9dee6', k * 0.76, 1.06, -2.94, Math.PI / 2, 0, 0, 20).as('paint');
    s.lamp(0.2, 0.2, 0.04, HEAD, k * 0.76, 1.06, -3.03, 6, 2).lamp(0.15, 0.15, 0.04, TAIL, k * 0.84, 0.98, 3.16, 5, 1.5);
    s.as('chrome').box(0.05, 0.05, 0.2, '#d9dee6', k * 1.05, 1.52, -1.5).as('paint');
  }
  s.as('glass').box(1.72, 0.52, 0.05, '#141b24', 0, 1.82, -1.62, -0.12);
  s.as('leather').box(1.0, 1.2, 0.05, '#0b0a0a', 0, 1.45, 3.15);
  s.as('paint').box(2.06, 0.36, 0.1, stripe, 0, 2.46, -1.92);
  ['#ffc21c', '#28e08c', '#ff3f8e', '#38a8ff', '#ffc21c'].forEach((c, i) => s.lamp(0.09, 0.06, 0.04, c, -0.84 + i * 0.42, 2.19, 3.21, 3).lamp(0.09, 0.06, 0.04, c, -0.84 + i * 0.42, 2.2, -1.97, 3));
  s.arches(0.48, 0.9, [1.95]).carWheels(0.42, 0.26, 0.86, [-2.15, 1.95], '#e5e9ef');
  const g = s.build();
  decal(g, name, 1.7, 0.27, 0, 2.46, -1.975, 0, Math.PI, 0, accent, stripe);
  decal(g, name, 1.5, 0.24, 0, 0.98, 3.158, 0, 0, 0, accent, main);
  return ground(g, 2.2, 6.4);
};

const tricycle = (color, roof) => {
  const s = new Shape();
  const bikeX = -0.52;
  const b = new Shape();
  b.bikeWheel(0.3, 0.11, -0.74).bikeWheel(0.3, 0.12, 0.7).as('paint').loft([{ z: -0.4, w: 0.1, a: 0.74, b: 0.9 }, { z: -0.2, w: 0.15, a: 0.7, b: 0.98 }, { z: 0.1, w: 0.12, a: 0.7, b: 0.86 }], color);
  b.as('steel').box(0.24, 0.3, 0.4, '#3a3d44', 0, 0.48, 0).as('leather').box(0.26, 0.09, 0.8, '#15151a', 0, 0.86, 0.42);
  b.as('chrome').limb([0, 0.3, -0.74], [0, 1.0, -0.46], 0.035, 0.035, '#c4c8cf').rod(0.016, 0.66, '#c4c8cf', 0, 1.02, -0.44, 0, 0, Math.PI / 2);
  b.as('cloth').loft([{ z: -0.02, w: 0.16, a: -0.1, b: 0.12, e: 2.4 }, { z: 0.36, w: 0.2, a: -0.12, b: 0.13, e: 2.4 }, { z: 0.52, w: 0.12, a: -0.08, b: 0.09, e: 2.2 }], '#d8d2c4', 0, 0.94, 0.3, -1.42);
  b.as('leather').ball(0.12, '#8a5a3c', 0, 1.6, 0.18, 0.9, 1.12, 1).as('cloth').ball(0.128, '#7a1c1c', 0, 1.65, 0.19, 1, 0.8, 1.05);
  for (const k of [-1, 1]) { b.as('cloth').limb([k * 0.2, 1.4, 0.22], [k * 0.28, 1.04, -0.38], 0.06, 0.04, '#d8d2c4').limb([k * 0.1, 0.92, 0.3], [k * 0.17, 0.8, -0.12], 0.09, 0.07, '#2b3a55').limb([k * 0.17, 0.8, -0.12], [k * 0.15, 0.4, 0.05], 0.065, 0.05, '#2b3a55'); }
  for (const g of b.solid) s.solid.push(g.translate(bikeX, 0, 0));
  // Sidecar
  s.as('paint').loft([{ z: -0.95, w: 0.28, a: 0.42, b: 0.72, e: 4 }, { z: -0.6, w: 0.46, a: 0.34, b: 0.98, e: 5 }, { z: 0.2, w: 0.5, a: 0.34, b: 0.94, e: 6 }, { z: 0.92, w: 0.48, a: 0.36, b: 1.2, e: 6 }], color, 0.38);
  s.as('chrome').box(1.02, 0.07, 1.5, '#d5dae2', 0.38, 0.6, 0.12);
  s.as('leather').box(0.8, 0.62, 0.9, '#17130f', 0.38, 1.12, 0.32);
  s.as('glass').box(0.86, 0.5, 0.03, '#19212b', 0.38, 1.3, -0.56, -0.2);
  s.as('chrome');
  for (const x of [-0.1, 0.86]) for (const z of [-0.66, 0.9]) s.limb([x, 0.8, z], [x, 1.78, z + 0.06], 0.02, 0.02, '#d5dae2');
  s.as('paint').loft([{ z: -1.0, w: 0.84, a: 1.74, b: 1.8 }, { z: -0.8, w: 0.92, a: 1.74, b: 1.88 }, { z: 1.0, w: 0.92, a: 1.74, b: 1.88 }, { z: 1.16, w: 0.84, a: 1.74, b: 1.8 }], roof, 0.02);
  s.carWheel(0.27, 0.12, 0.93, 0.35);
  s.lamp(0.14, 0.14, 0.05, HEAD, bikeX, 0.98, -0.62, 6, 1.6).lamp(0.12, 0.07, 0.03, TAIL, bikeX, 0.86, 0.86, 5, 1).lamp(0.14, 0.07, 0.03, TAIL, 0.72, 0.72, 0.94, 5, 1);
  return ground(decal(s.build(), 'TODA 88', 0.7, 0.2, 0.38, 1.0, 0.936, 0, 0, 0, '#fff', color), 2, 2.7);
};

const truck = (cab, load) => {
  const s = new Shape();
  s.as('paint').loft([{ z: -3.62, w: 0.98, a: 0.62, b: 1.5, e: 7 }, { z: -3.5, w: 1.04, a: 0.56, b: 1.7, e: 8 }, { z: -3.1, w: 1.05, a: 0.56, b: 2.42, top: 0.94, e: 8 }, { z: -1.8, w: 1.05, a: 0.56, b: 2.46, top: 0.94, e: 8 }], cab);
  s.as('glass').box(1.76, 0.68, 0.06, '#0e141c', 0, 1.92, -3.33, -0.44).box(2.12, 0.5, 0.7, '#0e141c', 0, 1.92, -2.6);
  s.as('stone').box(2.3, 2.15, 5.1, load, 0, 2.02, 1.0);
  s.as('steel');
  for (let z = -1.3; z < 3.5; z += 0.42) s.plain(2.33, 2.05, 0.03, load, 0, 2.02, z);
  s.box(0.03, 1.9, 0.05, '#6f747c', 0, 2.0, 3.57).box(2.2, 0.08, 0.06, '#6f747c', 0, 0.98, 3.56).box(0.9, 0.3, 6.6, '#17181c', 0, 0.68, 0).box(2.2, 0.16, 0.14, '#23252a', 0, 0.55, 3.5).box(2.06, 0.24, 0.16, '#d9dde3', 0, 0.52, -3.66);
  for (const k of [-1, 1]) s.lamp(0.26, 0.15, 0.05, HEAD, k * 0.78, 0.86, -3.64, 6, 2).lamp(0.2, 0.1, 0.04, TAIL, k * 0.95, 0.68, 3.58, 5, 1.5).lamp(0.1, 0.05, 0.03, '#ff8a1c', k * 0.9, 3.04, 3.56, 3);
  s.as('plastic').box(0.4, 0.13, 0.02, '#ecece6', 0, 0.7, 3.58);
  s.arches(0.54, 0.95, [-2.65]).carWheels(0.47, 0.3, 0.92, [-2.65, 1.5, 2.55], '#8f949c');
  return ground(decal(s.build(), 'LIPAT BAHAY', 1.7, 0.4, 0, 2.3, 3.6, 0, 0, 0, cab, load), 2.4, 7.4);
};

const bus = (color, stripe, name) => {
  const L = [{ z: -4.98, w: 1.12, a: 0.5, b: 2.75, e: 8 }, { z: -4.86, w: 1.22, a: 0.4, b: 2.98, e: 9 }, { z: 4.86, w: 1.22, a: 0.4, b: 2.98, e: 9 }, { z: 4.98, w: 1.14, a: 0.5, b: 2.8, e: 8 }];
  const s = new Shape().as('paint').loft(L, color);
  s.as('glass').box(2.465, 0.92, 9.2, '#0d131b', 0, 2.12, 0).box(2.16, 1.3, 0.1, '#0d131b', 0, 1.9, -4.97).box(1.9, 0.8, 0.08, '#0d131b', 0, 2.2, 4.97);
  s.as('paint');
  for (let z = -3.6; z < 4.6; z += 1.32) s.box(2.475, 0.95, 0.07, color, 0, 2.12, z);
  s.box(2.46, 0.2, 9.5, stripe, 0, 1.36, 0).box(2.462, 0.07, 9.5, '#f1f1ee', 0, 1.18, 0).box(2.0, 0.3, 3, '#c9ccd1', 0, 3.05, 1);
  s.as('plastic').box(2.3, 0.3, 0.2, '#1a1b1f', 0, 0.52, -4.98).box(2.3, 0.3, 0.2, '#1a1b1f', 0, 0.52, 4.98).box(0.46, 0.14, 0.02, '#ecece6', 0, 0.8, 5.03);
  for (const k of [-1, 1]) {
    s.lamp(0.32, 0.16, 0.05, HEAD, k * 0.86, 0.86, -5.02, 6, 2.2).lamp(0.12, 0.36, 0.04, TAIL, k * 1.0, 1.05, 5.0, 5, 1.7).lamp(0.12, 0.12, 0.04, '#ff8a1c', k * 1.0, 1.4, 5.0, 2.5);
    s.as('plastic').box(0.1, 0.4, 0.18, '#15161a', k * 1.38, 2.2, -5.05);
  }
  s.arches(0.58, 1.13, [-3.2, 3]).carWheels(0.5, 0.3, 1.08, [-3.2, 3], '#9ba0a8');
  const g = s.build();
  decal(g, 'CUBAO', 1.5, 0.28, 0, 2.72, -5.03, 0, Math.PI, 0, '#ffb31c', '#120c04');
  return ground(decal(g, name, 1.7, 0.3, 0, 1.55, 5.01, 0, 0, 0, '#fff', stripe), 2.6, 10.2);
};

function chopper() {
  const s = new Shape();
  s.as('paint').loft([{ z: -2.7, w: 0.2, a: -0.45, b: -0.05, e: 2.3 }, { z: -2.3, w: 0.62, a: -0.72, b: 0.32, e: 2.5 }, { z: -1.4, w: 0.95, a: -0.86, b: 0.82, e: 2.7 }, { z: 0.4, w: 1.0, a: -0.86, b: 0.95, e: 3 }, { z: 1.7, w: 0.72, a: -0.6, b: 0.88, e: 2.8 }, { z: 2.6, w: 0.3, a: 0.1, b: 0.66, e: 2.4 }, { z: 5.7, w: 0.13, a: 0.36, b: 0.62, e: 2.3 }], '#16254f');
  s.as('glass').loft([{ z: -2.6, w: 0.3, a: -0.3, b: 0.1, e: 2.3 }, { z: -2.2, w: 0.66, a: -0.35, b: 0.45, e: 2.5 }, { z: -1.4, w: 0.965, a: -0.25, b: 0.86, e: 2.7 }, { z: -0.5, w: 0.985, a: -0.15, b: 0.86, e: 3 }], '#0a0f16');
  s.as('paint').box(2.03, 0.22, 2.2, '#e8ebf0', 0, -0.35, 0.6).loft([{ z: -0.5, w: 0.3, a: 0.8, b: 1.1 }, { z: 0.3, w: 0.42, a: 0.8, b: 1.35 }, { z: 1.6, w: 0.25, a: 0.75, b: 1.05 }], '#16254f');
  s.box(0.1, 1.5, 0.62, '#e8ebf0', 0, 1.1, 5.7, 0.35).box(1.7, 0.07, 0.42, '#e8ebf0', 0, 0.5, 4.7).as('steel').rod(0.09, 0.6, '#23252a', 0, 1.45, 0.2);
  for (const k of [-1, 1]) {
    s.as('steel').limb([k * 0.98, -1.5, -1.8], [k * 0.98, -1.5, 1.6], 0.05, 0.05, '#23252a').limb([k * 0.98, -1.5, -0.9], [k * 0.5, -0.75, -0.8], 0.04, 0.04, '#23252a').limb([k * 0.98, -1.5, 0.8], [k * 0.5, -0.75, 0.7], 0.04, 0.04, '#23252a');
    s.rod(0.13, 1.3, '#15161a', k * 1.3, -0.75, -0.4, Math.PI / 2, 0, 0, 16).box(0.5, 0.06, 0.4, '#23252a', k * 1.05, -0.6, -0.3);
  }
  s.lamp(0.3, 0.3, 0.2, '#e8f0ff', 0, -0.95, -1.7, 8, 5);
  for (const k of [-1, 1]) { s.as('army').rod(0.2, 1.5, '#4b5232', k * 1.5, -0.62, -0.2, Math.PI / 2, 0, 0, 14).rod(0.16, 0.05, '#c4201a', k * 1.5, -0.62, -0.97, Math.PI / 2, 0, 0, 14).as('steel').limb([k * 0.8, -0.3, -0.2], [k * 1.5, -0.5, -0.2], 0.05, 0.05, '#22252a'); } // bazookas
  const g = s.build(false);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: '#0c0d10' }));
  blade.position.y = 1.78;
  const other = blade.clone();
  other.rotation.y = Math.PI / 2;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.3, 40), new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 1.77;
  const hub = new THREE.Group();
  hub.add(blade, other, disc);
  g.add(hub);
  g.userData.rotor = hub;
  decal(g, 'POLICE', 1.7, 0.42, 1.03, -0.02, 0.9, 0, Math.PI / 2, 0, '#fff', null);
  decal(g, 'POLICE', 1.7, 0.42, -1.03, -0.02, 0.9, 0, -Math.PI / 2, 0, '#fff', null);
  return beacons(g, -0.95, 0.2, 0.2, 0.14);
}

function tank() {
  const olive = '#474d2e', dark = '#33381f';
  const s = new Shape().as('army');
  s.loft([{ z: -3.3, w: 1.1, a: 0.8, b: 1.05, e: 7 }, { z: -2.5, w: 1.2, a: 0.5, b: 1.5, e: 9 }, { z: 2.8, w: 1.2, a: 0.5, b: 1.62, e: 9 }, { z: 3.2, w: 1.15, a: 0.7, b: 1.5, e: 8 }], olive);
  s.box(3.45, 0.09, 6.1, dark, 0, 1.36, 0.05);
  for (const k of [-1, 1]) {
    s.as('steel');
    // Track: links round two end wheels
    for (let i = 0; i < 46; i++) {
      const t = i / 46 * 13.2, r = 0.45;
      let z, y, a = 0;
      if (t < 5.2) { z = -2.6 + t; y = 0.05; } else if (t < 6.6) { a = (t - 5.2) / 1.4 * Math.PI; z = 2.6 + Math.sin(a) * r; y = 0.05 + r - Math.cos(a) * r; a = -a; }
      else if (t < 11.8) { z = 2.6 - (t - 6.6); y = 0.95; } else { a = (t - 11.8) / 1.4 * Math.PI; z = -2.6 - Math.sin(a) * r; y = 0.05 + r + Math.cos(a) * r; a = Math.PI - a; }
      s.plain(0.58, 0.07, 0.25, i % 2 ? '#1a1b18' : '#26271f', k * 1.45, y, z, a);
    }
    for (let z = -2.6; z <= 2.7; z += 0.87) s.as('rubber').rod(0.37, 0.42, '#15160f', k * 1.45, 0.48, z, 0, 0, Math.PI / 2, 22).as('army').rod(0.2, 0.46, olive, k * 1.45, 0.48, z, 0, 0, Math.PI / 2, 14);
    s.box(0.05, 0.42, 5.7, olive, k * 1.74, 1.1, 0);
    for (let z = -2.2; z < 2.6; z += 1.15) s.box(0.03, 0.4, 0.03, dark, k * 1.77, 1.1, z);
    s.lamp(0.2, 0.14, 0.05, HEAD, k * 1.0, 1.18, -3.12, 6, 2.4);
  }
  s.as('plastic').box(0.7, 0.3, 0.05, '#0d0e0a', 0, 1.3, -2.92, -0.8);
  const g = s.build();
  const t = new Shape().as('army');
  t.loft([{ z: -1.5, w: 0.72, a: 0.1, b: 0.55, e: 5 }, { z: -0.9, w: 1.12, a: 0.02, b: 0.82, top: 0.8, e: 5 }, { z: 0.7, w: 1.2, a: 0.02, b: 0.88, top: 0.78, e: 5 }, { z: 1.7, w: 0.9, a: 0.1, b: 0.74, top: 0.85, e: 5 }], olive);
  t.box(0.6, 0.44, 0.5, dark, 0, 0.4, -1.55).rod(0.105, 3.9, olive, 0, 0.42, -3.5, Math.PI / 2, 0, 0, 18).rod(0.15, 0.8, dark, 0, 0.42, -3.4, Math.PI / 2, 0, 0, 18);
  t.as('steel').rod(0.15, 0.36, '#1c1f14', 0, 0.42, -5.5, Math.PI / 2, 0, 0, 18).rod(0.36, 0.16, dark, 0.42, 0.93, 0.3, 0, 0, 0, 20).rod(0.03, 1.2, '#15160f', 0.42, 1.18, -0.3, Math.PI / 2).box(0.14, 0.18, 0.5, '#15160f', 0.42, 1.16, 0.2).rod(0.01, 2.2, '#15160f', -0.7, 1.8, 1.2, 0, 0, 0, 5);
  t.as('cloth').box(1.6, 0.36, 0.5, '#5b5636', 0, 0.42, 1.95);
  const turret = t.build();
  turret.position.y = 1.62;
  ground(g, 3.5, 7);
  g.add(turret);
  g.userData.turret = turret;
  return g;
}

const buggy = () => {
  const s = new Shape(), sand = '#8d7446';
  s.as('army').loft([{ z: -1.75, w: 0.42, a: 0.6, b: 0.78, e: 4 }, { z: -1.2, w: 0.62, a: 0.48, b: 0.98, e: 5 }, { z: -0.6, w: 0.76, a: 0.42, b: 1.06, e: 6 }, { z: 0.9, w: 0.78, a: 0.42, b: 0.98, e: 6 }, { z: 1.6, w: 0.62, a: 0.52, b: 0.9, e: 5 }], sand);
  s.as('leather').box(1.2, 0.3, 0.9, '#14140f', 0, 1.0, 0.2);
  s.as('steel');
  for (const k of [-1, 1]) {
    s.limb([k * 0.7, 0.95, -0.85], [k * 0.58, 1.85, -0.25], 0.035, 0.035, '#1b1c18').limb([k * 0.58, 1.85, -0.25], [k * 0.58, 1.85, 0.75], 0.035, 0.035, '#1b1c18').limb([k * 0.58, 1.85, 0.75], [k * 0.7, 0.9, 1.4], 0.035, 0.035, '#1b1c18').limb([k * 0.72, 0.95, 0.7], [k * 0.58, 1.85, 0.75], 0.03, 0.03, '#1b1c18');
    for (const z of [-1.25, 1.2]) s.limb([k * 0.45, 0.62, z], [k * 0.95, 0.46, z], 0.045, 0.045, '#1b1c18').limb([k * 0.55, 0.98, z * 0.9], [k * 0.85, 0.5, z], 0.04, 0.04, '#b3261b');
    // Two soldiers
    s.as('cloth').loft([{ z: 0, w: 0.17, a: -0.12, b: 0.12, e: 2.4 }, { z: 0.36, w: 0.22, a: -0.13, b: 0.13, e: 2.5 }, { z: 0.5, w: 0.12, a: -0.08, b: 0.08, e: 2.2 }], '#3d4527', k * 0.32, 0.98, 0.28, -1.45);
    s.as('army').ball(0.15, '#2f3620', k * 0.32, 1.62, 0.22, 1, 0.95, 1.1).as('cloth').limb([k * 0.52, 1.36, 0.2], [k * 0.4, 1.2, -0.25], 0.06, 0.045, '#3d4527').as('steel');
    s.lamp(0.17, 0.17, 0.05, HEAD, k * 0.33, 0.8, -1.72, 7, 2).lamp(0.12, 0.08, 0.03, TAIL, k * 0.48, 0.78, 1.62, 5, 1.3);
  }
  s.limb([-0.58, 1.85, -0.25], [0.58, 1.85, -0.25], 0.035, 0.035, '#1b1c18').limb([-0.58, 1.85, 0.75], [0.58, 1.85, 0.75], 0.035, 0.035, '#1b1c18');
  s.as('army').box(0.9, 0.34, 0.5, '#3a4024', 0, 1.1, 1.2).as('steel').rod(0.17, 0.2, '#1b1c18', 0, 1.36, 1.25);
  for (const z of [-1.25, 1.2]) for (const k of [-1, 1]) {
    s.carWheel(0.46, 0.36, k * 0.96, z, '#3a3b34').as('rubber');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s.plain(0.3, 0.05, 0.07, '#0b0b0d', k * 0.96, 0.46 + Math.cos(a) * 0.455, z + Math.sin(a) * 0.455, a); }
    s.as('steel');
  }
  return beacons(ground(s.build(), 2.2, 4), 1.95, 0, 0.26, 0.11, 0.18);
};

const copMoto = () => beacons(ground(decal(bikeAndRider(new Shape(), { body: '#e6e9ee', trim: '#12348f', jacket: '#101a33', jacket2: '#c9d400', trousers: '#10141f', helmet: '#eceff3', police: true }).build(), 'POLICE', 0.34, 0.085, 0, 0.8, 0.875, 0, 0, 0, '#fff', '#12348f'), 1, 2.3), 1.16, 0.8, 0.13, 0.09, 0.1);

const patrol = () => {
  const s = sedanShape('#e9ecf0', { rim: '#7c8087' });
  s.as('paint').band(CAR, 0.2, 1.9, 0.004, '#12348f').as('steel').box(1.24, 0.05, 0.3, '#15161a', 0, 1.53, 0.25);
  s.as('steel').box(1.1, 0.07, 0.07, '#15161a', 0, 0.72, -2.36).box(1.1, 0.07, 0.07, '#15161a', 0, 0.46, -2.36);
  for (const k of [-1, 1]) s.box(0.07, 0.42, 0.09, '#15161a', k * 0.38, 0.58, -2.34);
  const g = s.build();
  for (const k of [-1, 1]) decal(g, 'POLICE', 1.5, 0.3, k * 0.957, 0.6, 0.2, 0, k * Math.PI / 2, 0, '#fff', null);
  decal(g, 'POLICE', 0.9, 0.17, 0, 0.95, 2.05, -0.75, 0, 0, '#12348f', null);
  return beacons(ground(g, 2, 4.7), 1.62, 0.25, 0.54, 0.12, 0.26);
};

const missile = () => new Shape().as('paint').rod(0.2, 2.1, '#c9cdd3', 0, 0, 0, Math.PI / 2, 0, 0, 18)
  .add(new THREE.ConeGeometry(0.2, 0.7, 18), '#8f1a12', 0, 0, -1.4, -Math.PI / 2).rod(0.205, 0.14, '#e0a90f', 0, 0, -0.7, Math.PI / 2, 0, 0, 18)
  .box(1.0, 0.03, 0.36, '#2d3036', 0, 0, 0.85).box(0.03, 1.0, 0.36, '#2d3036', 0, 0, 0.85).lamp(0.3, 0.3, 0.5, '#ffb347', 0, 0, 1.3, 9, 5).build(false);

const kamote = () => {
  const s = new Shape().as('leather');
  s.loft([{ z: -0.62, w: 0.03, a: -0.03, b: 0.03, e: 2 }, { z: -0.46, w: 0.15, a: -0.14, b: 0.16, e: 2 }, { z: -0.12, w: 0.27, a: -0.24, b: 0.29, e: 2 }, { z: 0.2, w: 0.25, a: -0.25, b: 0.23, e: 2 }, { z: 0.46, w: 0.12, a: -0.13, b: 0.1, e: 2 }, { z: 0.64, w: 0.02, a: -0.03, b: 0.01, e: 2 }], '#e0559f', 0, 0, 0, 0.5);
  { const g = s.solid.pop(), c = g.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= 0.75 + 0.35 * g.attributes.normal.array[Math.floor(i / 3) * 3 + 1]; s.lit.push(g); } // glows, so it is always easy to see
  s.lamps.push({ x: 0, y: 0, z: 0, color: new THREE.Color('#ff4fb4'), size: 2 });
  for (const k of [-0.5, 0.1, 0.7]) s.add(new THREE.SphereGeometry(0.14, 10, 6).scale(1, 0.16, 1.5), '#3f8f2c', Math.sin(k) * 0.12, 0.42, -0.6, -0.9, k, 0);
  return s.build(false);
};
const wrench = () => {
  const s = new Shape();
  s.lamps.push({ x: 0, y: 0, z: 0, color: new THREE.Color('#3cffb0'), size: 2.4 });
  return s.as('paint').box(0.9, 0.62, 0.42, '#0f8f5c', 0, 0, 0).as('chrome').box(0.5, 0.06, 0.06, '#d9dde3', 0, 0.42, 0).lamp(0.12, 0.4, 0.45, '#eafff5', 0, 0, 0, 2).lamp(0.4, 0.12, 0.45, '#eafff5', 0, 0, 0, 2).build(false);
};
const mine = () => new Shape().as('army').rod(0.62, 0.16, '#2a2d22', 0, 0.1, 0, 0, 0, 0, 24).rod(0.42, 0.12, '#3a3e2d', 0, 0.22, 0, 0, 0, 0, 20).lamp(0.24, 0.12, 0.24, '#ff1d12', 0, 0.32, 0, 8, 3).build(false);
const shell = () => new Shape().lamp(0.3, 0.3, 0.9, '#ffb347', 0, 0, 0, 8, 4).build(false);

// Several paint jobs for each kind of traffic
const FACTORY = {
  sedan: ['#7d1710', '#c9c9c4', '#1c3f5c', '#15171b', '#4d5157'].map((c) => () => ground(sedanShape(c).build(), 1.9, 4.6)),
  taxi: [() => { const g = sedanShape('#e8e8e2').as('paint').band(CAR, 0.2, 2.2, 0.004, '#e09a00').lamp(0.5, 0.16, 0.18, '#ffe9b0', 0, 1.57, 0.2, 1.6).build(); return ground(decal(g, 'TAXI', 0.4, 0.12, 0, 1.57, 0.295, 0, 0, 0, '#111', null), 1.9, 4.6); }],
  jeepney: [['#8f140f', '#e0a90f', '#f3f3ee', 'BIYAHENG LANGIT'], ['#0d5a4a', '#d9571a', '#f3e2b0', 'HARI NG KALSADA'], ['#14307a', '#a81616', '#f0c419', 'GOD BLESS OUR TRIP']].map((c) => () => jeepney(...c)),
  tricycle: [['#1a6b45', '#d9a514'], ['#94202f', '#1f5f94']].map((c) => () => tricycle(...c)),
  truck: [['#a85a0e', '#c4bfb2'], ['#1f4870', '#7d8289']].map((c) => () => truck(...c)),
  bus: [['#d6d2c8', '#a3161e', 'EDSA EXPRESS'], ['#125a78', '#d9a514', 'METRO LINER']].map((c) => () => bus(...c)),
  moto: [copMoto], car: [patrol], buggy: [buggy], tank: [tank], chopper: [chopper],
  mob: [mobCab], ramp: [ramp], wire: [wire], molotov: [bottle], grenade: [() => grenadeShape(new Shape(), 1.6).build(false)],
  smgDrop: [drop('smg', '#ffd23f')], bazookaDrop: [drop('bazooka', '#ff7a2a')], rocketDrop: [drop('rocket', '#ff3f3f')], grenadeDrop: [drop('grenade', '#8fe04a')], freezeDrop: [drop('freeze', '#45c4ff')], nukeDrop: [drop('nuke', '#c8ff2a')],
  missile: [missile], kamote: [kamote], wrench: [wrench], mine: [mine], shell: [shell],
};

const SIMPLE = new Set(['molotov', 'grenade', 'smgDrop', 'bazookaDrop', 'rocketDrop', 'grenadeDrop', 'freezeDrop', 'nukeDrop', 'chopper', 'missile', 'kamote', 'wrench', 'mine', 'shell']); // one level of detail is enough

// Borrow and return models, so nothing is built twice while riding.
export class Garage {
  constructor(scene) { this.scene = scene; this.free = {}; this.proto = {}; }
  prototype(key, kind, n) { return (this.proto[key] ||= SIMPLE.has(kind) ? FACTORY[kind][n]() : twoLevels(FACTORY[kind][n])); }
  // Build everything before the ride, so no wave starts with a stutter
  *warm() { for (const kind in FACTORY) for (let n = 0; n < FACTORY[kind].length; n++) yield this.prototype(kind + n, kind, n); }
  take(kind, id) {
    const n = id % FACTORY[kind].length, key = kind + n;
    let m = this.free[key]?.pop();
    if (!m) {
      const proto = this.prototype(key, kind, n), parts = proto.userData;
      proto.userData = {};
      const inner = parts.turret?.userData;
      if (inner) parts.turret.userData = {};
      m = proto.clone();
      proto.userData = parts;
      if (inner) parts.turret.userData = inner;
      m.userData = { key, lamps: parts.lamps };
      // Find the moving parts again by their place in the tree
      for (const part of ['beacons', 'rotor', 'turret', 'near', 'far']) {
        const p = parts[part];
        if (p) m.userData[part] = Array.isArray(p) ? p.map((o) => m.children[proto.children.indexOf(o)]) : m.children[proto.children.indexOf(p)];
      }
      this.scene.add(m);
    }
    m.visible = true;
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(1);
    return m;
  }
  give(m) { m.visible = false; (this.free[m.userData.key] ||= []).push(m); }
}
