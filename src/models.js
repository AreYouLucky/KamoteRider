import { PERK, JOB, HIDEOUT, MATE, perkSign, roadSign } from './perks.js';
import { GOODS } from './errands.js';
import { MARKET } from './company.js';
// Every vehicle and the rider. Models face -z, which is "up the road". Sizes in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Shape, Reflection, Shade, surface, glow } from './shape.js';
import { Rider, statue } from './rider.js';
import { softDot, textPlate } from './textures.js';
import { carabao, bison, bear, panda, camel, mooncow, angelbull, demonbull, unicorn, crab, bigtruck, mecha, barrel } from './rigs.js';
import * as props from './props.js';
import { bike, FIT } from './bikes.js';

export const HEAD = '#fff0cf', TAIL = '#ff1d12';


// Weapons point to -z, the grip is at 0, 0, 0. q = size
function weapon(s, kind, q = 1, x = 0, y = 0, z = 0) {
  const box = (w, h, d, c, a, b, e, r = 0) => s.box(w * q, h * q, d * q, c, x + a * q, y + b * q, z + e * q, r), rod = (r, l, c, a, b, e) => s.rod(r * q, l * q, c, x + a * q, y + b * q, z + e * q, Math.PI / 2, 0, 0, 16);
  s.as('steel');
  if (kind === 'pistol') { box(0.045, 0.06, 0.26, '#30333a', 0, 0.07, -0.1); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0.02, 0.2); rod(0.013, 0.04, '#0b0b0d', 0, 0.075, -0.24); }
  else if (kind === 'smg') { box(0.065, 0.1, 0.42, '#2a2d33', 0, 0.07, -0.12); box(0.045, 0.24, 0.07, '#1b1c20', 0, -0.08, -0.16, -0.15); box(0.04, 0.13, 0.06, '#1b1c20', 0, -0.03, 0.05, 0.2); rod(0.022, 0.26, '#111215', 0, 0.08, -0.44); box(0.03, 0.07, 0.26, '#3b3e45', 0, 0.06, 0.2); box(0.02, 0.05, 0.04, '#e0a90f', 0, 0.145, -0.02); }
  else if (kind === 'bazooka') { s.as('army'); rod(0.075, 1.25, '#5a6236', 0, 0.12, -0.2); rod(0.1, 0.12, '#33381f', 0, 0.12, -0.84); rod(0.1, 0.16, '#33381f', 0, 0.12, 0.45); rod(0.078, 0.07, '#e0a90f', 0, 0.12, -0.5); s.as('steel'); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); rod(0.055, 0.02, '#a3201a', 0, 0.12, -0.9); }
  else if (kind === 'rocket') { box(0.26, 0.26, 0.85, '#8f1f1a', 0, 0.16, -0.2); for (const a of [-0.06, 0.06]) for (const b of [0.1, 0.22]) { rod(0.045, 0.02, '#0a0a0c', a, b, -0.635); s.lamp(0.03 * q, 0.03 * q, 0.02 * q, '#ff5a1c', x + a * q, y + b * q, z - 0.645 * q, 3); } box(0.27, 0.05, 0.3, '#e9e6df', 0, 0.16, 0); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); }
  else if (kind === 'shotgun') { rod(0.024, 0.74, '#3a3d44', 0, 0.105, -0.44); rod(0.02, 0.6, '#24262b', 0, 0.058, -0.38); box(0.06, 0.1, 0.26, '#2a2d33', 0, 0.08, -0.02); s.as('leather'); box(0.066, 0.075, 0.2, '#8a4a22', 0, 0.055, -0.36); box(0.05, 0.1, 0.32, '#8a4a22', 0, 0.03, 0.24, 0.22); box(0.045, 0.12, 0.07, '#8a4a22', 0, -0.02, 0.06, 0.3); s.as('steel'); box(0.012, 0.03, 0.012, '#ffc94a', 0, 0.14, -0.79); }
  else if (kind === 'katyusha') { s.as('army'); for (const a of [-0.11, 0, 0.11]) for (const b of [0.12, 0.24]) { box(0.02, 0.03, 1.15, '#3f4a2c', a, b - 0.05, -0.2); rod(0.042, 0.8, '#59663a', a, b, -0.22); s.as('paint'); rod(0.036, 0.13, '#c4201a', a, b, -0.68); rod(0.02, 0.06, '#c4201a', a, b, -0.77); s.as('army'); } box(0.34, 0.03, 0.06, '#2c331f', 0, 0.05, -0.45); box(0.34, 0.03, 0.06, '#2c331f', 0, 0.05, 0.1); box(0.36, 0.3, 0.04, '#2c331f', 0, 0.17, 0.38); s.as('steel'); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); }
  else if (kind === 'fireworks') { s.as('paint'); for (const [a, b] of [[0, 0.24], [-0.09, 0.16], [0.09, 0.16], [-0.055, 0.07], [0.055, 0.07]]) { rod(0.052, 0.8, '#c4201a', a, b, -0.2); rod(0.055, 0.05, '#ffc42e', a, b, -0.58); rod(0.055, 0.05, '#ffc42e', a, b, 0.12); s.lamp(0.04 * q, 0.04 * q, 0.02 * q, ['#5cff7a', '#ff5ad0', '#4ac8ff', '#ffd23f', '#ff6a2a'][Math.round((a + 0.09) * 20) % 5], x + a * q, y + b * q, z - 0.61 * q, 3); } rod(0.17, 0.09, '#ffc42e', 0, 0.15, -0.22); s.as('steel'); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); }
  else if (kind === 'staff') { s.as('chrome'); rod(0.022, 1.15, '#e9ab2c', 0, 0.06, -0.12); for (const e of [0.42, 0.1, -0.2, -0.5]) rod(0.033, 0.05, '#2458a8', 0, 0.06, e); s.add(new THREE.TorusGeometry(0.11 * q, 0.02 * q, 8, 24), '#ffc437', x, y + 0.17 * q, z - 0.72 * q); s.lamp(0.1 * q, 0.1 * q, 0.1 * q, '#4ae8ff', x, y + 0.17 * q, z - 0.72 * q, 6, 1.2); for (const k of [-1, 1]) s.limb([x + k * 0.03 * q, y + 0.08 * q, z - 0.68 * q], [x + k * 0.17 * q, y + 0.24 * q, z - 0.74 * q], 0.024 * q, 0.008 * q, '#ffc437'); }
  else if (kind === 'raygun') { s.as('chrome'); s.ball(0.085 * q, '#c3ccdb', x, y + 0.08 * q, z - 0.12 * q, 1, 1, 1.7); rod(0.02, 0.3, '#aab4c4', 0, 0.08, -0.36); for (const [e, r] of [[-0.28, 0.07], [-0.35, 0.058], [-0.42, 0.046]]) rod(r, 0.018, '#e0489a', 0, 0.08, e); s.lamp(0.05 * q, 0.05 * q, 0.05 * q, '#5cff7a', x, y + 0.08 * q, z - 0.53 * q, 6, 1); s.as('plastic'); box(0.04, 0.15, 0.06, '#5d3b86', 0, 0, 0.02, 0.25); }
  else if (kind === 'halo') { s.as('chrome'); rod(0.03, 0.8, '#ffffff', 0, 0.12, -0.15); rod(0.05, 0.1, '#ffcb4a', 0, 0.12, 0.25); for (const e of [-0.1, -0.26, -0.42, -0.58]) s.add(new THREE.TorusGeometry(0.14 * q, 0.022 * q, 8, 22), '#ffd45a', x, y + 0.12 * q, z + e * q, 0, 0, 0, 3); s.as('steel'); box(0.04, 0.14, 0.06, '#e9e6df', 0, 0, 0); }
  else if (kind === 'trident') { s.as('steel'); rod(0.024, 1.1, '#2a1214', 0, 0.06, -0.05); box(0.34, 0.035, 0.035, '#8a1a16', 0, 0.06, -0.6); for (const a of [-0.155, 0, 0.155]) { rod(0.018, a ? 0.26 : 0.36, '#8a1a16', a, 0.06, a ? -0.73 : -0.78); s.lamp(0.035 * q, 0.035 * q, 0.08 * q, '#ff7a1a', x + a * q, y + 0.06 * q, z - (a ? 0.88 : 0.98) * q, 6, a ? 0 : 1.2); } }
  else if (kind === 'candy') { s.as('paint'); for (let i = 0; i < 7; i++) rod(0.062 + i * 0.004, 0.105, i % 2 ? '#ffffff' : '#ff4d5e', 0, 0.1, 0.1 - i * 0.1); rod(0.105, 0.06, '#ffe14a', 0, 0.1, -0.6); for (let i = 0; i < 5; i++) s.ball(0.045 * q, ['#ff9a2e', '#52d66a', '#3fa8ff', '#a45cff', '#ff4d5e'][i], x + (i - 2) * 0.032 * q, y + (0.19 + (i % 2) * 0.03) * q, z + 0.02 * q); s.as('steel'); box(0.04, 0.14, 0.06, '#a45cff', 0, 0, 0); }
  else if (kind === 'bangus') { s.as('paint'); rod(0.1, 0.85, '#2f8fd0', 0, 0.13, -0.1); rod(0.115, 0.07, '#ffd23f', 0, 0.13, -0.5); rod(0.115, 0.07, '#ffd23f', 0, 0.13, 0.3); fish(s, 0.62 * q, '#5f7f9c', '#e8f0f4', x, y + 0.13 * q, z - 0.5 * q); s.as('steel'); box(0.04, 0.14, 0.06, '#1b1c20', 0, 0, 0); }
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
// A fish, nose to -z
function fish(s, q, top = '#5f7f9c', low = '#e8f0f4', x = 0, y = 0, z = 0) {
  s.as('chrome').loft([{ z: -0.62, w: 0.04, a: -0.04, b: 0.05, e: 2 }, { z: -0.35, w: 0.12, a: -0.16, b: 0.18, e: 2 }, { z: 0.05, w: 0.14, a: -0.2, b: 0.22, e: 2 }, { z: 0.45, w: 0.05, a: -0.07, b: 0.08, e: 2 }].map((p) => ({ ...p, z: p.z * q, w: p.w * q, a: p.a * q, b: p.b * q })), low, x, y, z).ball(0.15 * q, top, x, y + 0.09 * q, z - 0.05 * q, 0.85, 0.95, 3).as('paint');
  for (const k of [-1, 1]) s.add(new THREE.ConeGeometry(0.12 * q, 0.42 * q, 4).scale(0.2, 1, 1), top, x, y + k * 0.14 * q, z + 0.62 * q, k > 0 ? 0.6 : 2.54, 0, 0).ball(0.035 * q, '#0b0b0d', x + k * 0.1 * q, y + 0.05 * q, z - 0.42 * q);
  return s.add(new THREE.ConeGeometry(0.12 * q, 0.26 * q, 4).scale(0.2, 1, 1), top, x, y + 0.28 * q, z + 0.02 * q, 0.4, 0, 0);
}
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


// Copy of a model upside down under the see-through road: its reflection
function mirror(mesh) {
  return new Reflection(mesh.geometry, surface.mirror);
}
const blobMat = () => new THREE.MeshBasicMaterial({ map: softDot(), color: '#000', transparent: true, opacity: 0.75, depthWrite: false });
let blob;
export function ground(group, w, l) {
  if (Shape.low) return group;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, l * 1.35), (blob ||= blobMat()));
  b.rotation.x = -Math.PI / 2;
  b.position.y = 0.035;
  group.add(b);
  return group;
}
// Full detail near the camera. The simple version stands in far away, casts the shadow and makes the reflection.
function twoLevels(make) {
  Shape.low = true;
  const low = make().children.filter((o) => o.material === surface);
  Shape.low = false;
  const g = make(), moving = [...(g.userData.beacons || []), ...(g.userData.legs || []), g.userData.turret, g.userData.rotor];
  if (!low.length) return g;
  const near = g.children.filter((o) => o.isMesh && o.material !== glow && !moving.includes(o));
  for (const o of near) o.castShadow = false;
  const far = low[0], shade = new Shade(far.geometry), refl = mirror(far);
  far.castShadow = far.visible = refl.castShadow = false;
  refl.layers.set(1); // only drawn while the road is wet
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
export function decal(group, text, w, h, x, y, z, rx, ry, rz, color, back) {
  if (Shape.low) return group;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), textPlate(text, color, back));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  group.add(m);
  return group;
}

// The player: an everyday underbone street bike, and a kamote in a basketball jersey, shorts and slippers.
// look = { paint, engine, nitro, tires, head, feet } with garage levels 0 to 3, each of them visible
const SHORTS = '#1f44a6', INK = '#17181c';
// What a level puts on the head (the head itself is in rider.js)
function kHead(s, lv) {
  const y = 1.67, z = -0.02;
  if (lv === 1) { // the pot
    s.as('chrome').rod(0.142, 0.15, '#d4d9df', 0, y + 0.115, z + 0.015, 0, 0, 0, 22).rod(0.152, 0.018, '#eef1f4', 0, y + 0.045, z + 0.015, 0, 0, 0, 22).ball(0.142, '#d4d9df', 0, y + 0.188, z + 0.015, 1, 0.25, 1);
    for (const k of [-1, 1]) s.as('plastic').box(0.055, 0.025, 0.09, INK, k * 0.165, y + 0.13, z + 0.015);
  }
  if (lv === 2) {
    s.as('paint').add(new THREE.SphereGeometry(0.15, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(0.94, 1.02, 1.05), '#e8e5dc', 0, y + 0.035, z + 0.012, 0.1).ball(0.153, '#d92a1c', 0, y + 0.036, z + 0.012, 0.15, 1.03, 1.055).box(0.2, 0.014, 0.08, INK, 0, y + 0.06, z - 0.165, 0.18);
    s.as('leather').limb([0.105, y, z], [0.03, y - 0.13, z - 0.05], 0.007, 0.007, INK).limb([-0.105, y, z], [-0.03, y - 0.13, z - 0.05], 0.007, 0.007, INK);
  }
  if (lv === 3) { // full face: shell, chin guard, dark visor in its frame, stripes, vents
    const part = (r, color, from, to, top, bottom, x = 0.93) => s.add(new THREE.SphereGeometry(r, Shape.low ? 10 : 36, Shape.low ? 6 : 16, from, to - from, top, bottom - top).scale(x, 1.06, 1.1), color, 0, y + 0.01, z + 0.002), P = Math.PI;
    s.as('paint'); part(0.15, '#f0eee6', 0, P * 2, 0, P * 0.8); part(0.162, '#f0eee6', P + 0.1, P * 2 - 0.1, P * 0.63, P * 0.8);
    s.ball(0.1525, '#d92a1c', 0, y + 0.011, z + 0.002, 0.2, 1.06, 1.1);
    s.as('plastic'); part(0.155, '#101216', P + 0.2, P * 2 - 0.2, P * 0.36, P * 0.64); part(0.164, '#101216', P * 1.42, P * 1.58, P * 0.69, P * 0.73);
    s.as('glass'); part(0.158, '#0d1420', P + 0.27, P * 2 - 0.27, P * 0.385, P * 0.62);
  }
}
const STOCK = { engine: 0, nitro: 0, tires: 0, head: 0, feet: 0 };
export const FACTORY_PAINT = { scooter: ['#7fc9c0', '#e8d9b0'], dirt: ['#f06a12', '#2f9a3c'], cafe: ['#1f4a38', '#7a1418'], electric: ['#e9ecef', '#20242b'], cruiser: ['#17181c', '#6a1020'], rally: ['#c9b48a', '#2a5a8c'], naked: ['#4fae1c', '#2b2e35'], super: ['#1f49c8', '#c81f22'] };
export const parked = (id, paint) => ground(bike(new Shape(), { ...STOCK, bike: id, paint }).build(), 0.8, 2.1);
// Somebody on the way to work
const SHIRTS = [['#8c2f3a', '#20242e'], ['#3c5a78', '#4a4438'], ['#5c6b3a', '#1c1f26'], ['#d8d2c4', '#2a3550']];
const seated = (s, look, gear, fit, shirt, who) => {
  const body = statue(look, gear, fit, shirt, Shape.low, who);
  if (Shape.low) { s.solid.push(body); return s; }
  if (body.hard) s.solid.push(body.hard);
  (s.after ||= []).push((g) => {
    const o = new THREE.Mesh(body.skin, body.material); o.receiveShadow = true; g.add(o);
    if (who === 'police') g.add(new THREE.Mesh(backPrint(body.skin, 0.27, 0.075), textPlate('POLICE', '#f4f6fa', null)));
  });
  return s;
};
// Letters that lie on somebody's back: every corner is pushed against the cloth from behind
let printed;
function backPrint(skin, w, h) {
  if (printed) return printed;
  const g = new THREE.PlaneGeometry(w, h, 10, 3), p = g.attributes.position, P = skin.attributes.position.array, I = skin.index.array, back = (x, y) => {
    let best = -9;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], e = P[b] - ax, f = P[b + 1] - ay, m = P[c] - ax, n = P[c + 1] - ay, D = e * n - f * m; if (!D) continue; const s = ((x - ax) * n - (y - ay) * m) / D, t = (e * (y - ay) - f * (x - ax)) / D; if (s >= 0 && t >= 0 && s + t <= 1) best = Math.max(best, P[a + 2] * (1 - s - t) + P[b + 2] * s + P[c + 2] * t); }
    return best;
  };
  const y0 = FIT.police.hips[0] + 0.42;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), y0 + p.getY(i), back(p.getX(i), y0 + p.getY(i)) + 0.006);
  g.computeVertexNormals();
  return (printed = g);
}
const biker = (id, paint, n) => {
  const s = bike(new Shape(), { ...STOCK, bike: id, paint }), hat = new Shape();
  kHead(hat, 2 + n % 2);
  return ground(seated(s, { head: 2 + n % 2, feet: 1 + n % 3 }, mergeGeometries(hat.solid), FIT[id], SHIRTS[n % SHIRTS.length]).build(), 0.8, 2.1);
};
export function makePlayer(look = {}) {
  look = { paint: '#d8340f', bike: 'moto', ...STOCK, ...look };
  const g = twoLevels(() => ground(bike(new Shape(), look).build(), 0.8, 2.1));
  const hat = new Shape(), guns = {};
  kHead(hat, look.head);
  for (const kind of ['pistol', 'smg', 'bazooka', 'rocket', 'shotgun', 'katyusha', 'fireworks', 'staff', 'raygun', 'halo', 'trident', 'candy', 'bangus']) { const s = new Shape(); weapon(s, kind, kind === 'pistol' ? 0.95 : 0.86); guns[kind] = s.build(); }
  const rider = (g.userData.rider = new Rider(look, hat.solid.length ? mergeGeometries(hat.solid) : null, guns));
  g.add(rider.root);
  return g;
}

export function beacons(group, y, z, w = 0.42, h = 0.14, d = 0.24) {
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

const jeepney = (main, stripe, accent, name, big) => {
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
  if (big) props.monster(s); else s.arches(0.48, 0.9, [1.95]).carWheels(0.42, 0.26, 0.86, [-2.15, 1.95], '#e5e9ef');
  const g = s.build(), { up, sx, sy, sz } = big ? props.MONSTER : { up: 0, sx: 1, sy: 1, sz: 1 };
  decal(g, name, 1.7 * sx, 0.27 * sy, 0, 2.46 * sy + up, -1.975 * sz, 0, Math.PI, 0, accent, stripe);
  decal(g, name, 1.5 * sx, 0.24 * sy, 0, 0.98 * sy + up, 3.158 * sz + 0.01, 0, 0, 0, accent, main);
  return big ? beacons(ground(g, 4.2, 7.6), 4.42, 2.6, 0.7, 0.2, 0.3) : ground(g, 2.2, 6.4);
};

const tricycle = (color, roof, ride) => {
  const s = new Shape();
  const bikeX = -0.52;
  const b = new Shape();
  b.bikeWheel(0.3, 0.11, -0.74).bikeWheel(0.3, 0.12, 0.7).as('paint').loft([{ z: -0.4, w: 0.1, a: 0.74, b: 0.9 }, { z: -0.2, w: 0.15, a: 0.7, b: 0.98 }, { z: 0.1, w: 0.12, a: 0.7, b: 0.86 }], color);
  b.as('steel').box(0.24, 0.3, 0.4, '#3a3d44', 0, 0.48, 0).as('leather').box(0.26, 0.09, 0.8, '#15151a', 0, 0.86, 0.42);
  b.as('chrome').limb([0, 0.3, -0.74], [0, 1.0, -0.46], 0.035, 0.035, '#c4c8cf').rod(0.016, 0.66, '#c4c8cf', 0, 1.02, -0.44, 0, 0, Math.PI / 2);
  if (!ride) b.as('cloth').loft([{ z: -0.02, w: 0.16, a: -0.1, b: 0.12, e: 2.4 }, { z: 0.36, w: 0.2, a: -0.12, b: 0.13, e: 2.4 }, { z: 0.52, w: 0.12, a: -0.08, b: 0.09, e: 2.2 }], '#d8d2c4', 0, 0.94, 0.3, -1.42);
  if (!ride) b.as('leather').ball(0.12, '#8a5a3c', 0, 1.6, 0.18, 0.9, 1.12, 1).as('cloth').ball(0.128, '#7a1c1c', 0, 1.65, 0.19, 1, 0.8, 1.05);
  if (!ride) for (const k of [-1, 1]) { b.as('cloth').limb([k * 0.2, 1.4, 0.22], [k * 0.28, 1.04, -0.38], 0.06, 0.04, '#d8d2c4').limb([k * 0.1, 0.92, 0.3], [k * 0.17, 0.8, -0.12], 0.09, 0.07, '#2b3a55').limb([k * 0.17, 0.8, -0.12], [k * 0.15, 0.4, 0.05], 0.065, 0.05, '#2b3a55'); }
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
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.3, 40), new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, opacity: 0.22, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }));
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

function tank(ride) {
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

// The lit sign behind the officer's seat. It goes up while the police still ask nicely
const stopSign = () => {
  const s = new Shape(); s.as('steel').limb([0, 0, 0], [0, 0.95, 0], 0.018, 0.018, '#2a2c31');
  const g = s.build(); decal(g, 'HINTO', 1.05, 0.38, 0, 1.12, 0.02, 0, 0, 0, '#fff', '#c4201a');
  g.position.set(0, 0.95, 0.95); g.visible = false; return g;
};
const copMoto = (empty) => () => {
  const s = bike(new Shape(), { ...STOCK, bike: 'police' }), g = beacons(ground((empty ? s : seated(s, {}, null, FIT.police, [], 'police')).build(), 1, 2.3), 1.265, 0.855, 0.085, 0.07, 0.085);
  g.userData.beacons.forEach((b, i) => { b.position.x = (i ? 1 : -1) * 0.215; });
  if (!empty) g.add(g.userData.sign = stopSign());
  return g;
};

const patrol = (color = '#e9ecf0', band = '#12348f', word = 'POLICE', ink = '#fff', back = '#12348f') => {
  const s = sedanShape(color, { rim: '#7c8087' });
  s.as('paint').band(CAR, 0.2, 1.9, 0.004, band).as('steel').box(1.24, 0.05, 0.3, '#15161a', 0, 1.53, 0.25);
  s.as('steel').box(1.1, 0.07, 0.07, '#15161a', 0, 0.72, -2.36).box(1.1, 0.07, 0.07, '#15161a', 0, 0.46, -2.36);
  for (const k of [-1, 1]) s.box(0.07, 0.42, 0.09, '#15161a', k * 0.38, 0.58, -2.34);
  const g = s.build();
  for (const k of [-1, 1]) decal(g, word, 1.5, 0.3, k * 0.957, 0.6, 0.2, 0, k * Math.PI / 2, 0, ink, null);
  decal(g, word, 0.9, 0.17, 0, 0.95, 2.05, -0.75, 0, 0, back, null);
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
// A canister, bigger than life and glowing at the edges, so that it is seen in time
const fuel = () => {
  const s = new Shape();
  s.lamps.push({ x: 0, y: 0, z: 0, color: new THREE.Color('#ff8a1f'), size: 2.8 });
  return s.as('paint').box(0.86, 1.02, 0.4, '#e0401a', 0, 0, 0).box(0.94, 0.08, 0.46, '#a82a0c', 0, 0.36, 0).box(0.94, 0.08, 0.46, '#a82a0c', 0, -0.4, 0)
    .as('chrome').box(0.5, 0.08, 0.08, '#e6e9ee', -0.06, 0.66, 0).box(0.07, 0.14, 0.08, '#e6e9ee', -0.28, 0.58, 0).box(0.07, 0.14, 0.08, '#e6e9ee', 0.16, 0.58, 0).rod(0.09, 0.26, '#ffc42e', 0.34, 0.6, 0, 0, 0, -0.5, 12)
    .lamp(0.56, 0.34, 0.44, '#ffd27a', 0, -0.02, 0, 2).build(false);
};
const mine = () => new Shape().as('army').rod(0.62, 0.16, '#2a2d22', 0, 0.1, 0, 0, 0, 0, 24).rod(0.42, 0.12, '#3a3e2d', 0, 0.22, 0, 0, 0, 0, 20).lamp(0.24, 0.12, 0.24, '#ff1d12', 0, 0.32, 0, 8, 3).build(false);
const shell = () => new Shape().lamp(0.3, 0.3, 0.9, '#ffb347', 0, 0, 0, 8, 4).build(false);

// Several paint jobs for each kind of traffic
const PAINTED = {
  jeepney: [['#8f140f', '#e0a90f', '#f3f3ee', 'BIYAHENG LANGIT'], ['#0d5a4a', '#d9571a', '#f3e2b0', 'HARI NG KALSADA'], ['#14307a', '#a81616', '#f0c419', 'GOD BLESS OUR TRIP']],
  tricycle: [['#1a6b45', '#d9a514'], ['#94202f', '#1f5f94']],
};
// Things on the road in the wild lands. One metre wide and long, stretched to size.
const puddle = (color, finish, h) => () => { const s = new Shape().as(finish), g = new THREE.SphereGeometry(1, 26, 6, 0, 6.29, 0, 1.6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5); p.setXYZ(i, p.getX(i) * k, Math.max(0, p.getY(i)), p.getZ(i) * k); } return s.add(g.scale(1, h, 1), color, 0, 0.012, 0).build(false); };
const fallenTree = () => {
  const s = new Shape().as('leather').limb([-3, 0.36, 0.3], [2.9, 0.34, -0.2], 0.36, 0.24, '#6a553c').limb([-1, 0.5, 0.1], [-0.6, 1.3, 0.7], 0.1, 0.05, '#6a553c').limb([0.8, 0.45, 0], [1.3, 1.1, -0.6], 0.1, 0.05, '#6a553c').as('paint').plain(0.5, 0.5, 0.02, '#e0a800', -0.1, 0.42, 0.42);
  s.as('cloth'); for (let i = 0; i < 9; i++) s.add(new THREE.ConeGeometry(0.42, 1.2, 5), ['#4f7f2e', '#5f9436', '#3f6d2c'][i % 3], 2 + Math.sin(i * 2.4) * 0.8, 0.55 + (i % 3) * 0.22, Math.cos(i * 2.4) * 0.6, i, 0, i * 1.7);
  return s.build(false);
};
const amber = (g) => { for (const b of g.userData.beacons) b.material.color.set('#ff8a10').multiplyScalar(6); return g; };
const FACTORY = {
  sedan: ['#7d1710', '#c9c9c4', '#1c3f5c', '#15171b', '#4d5157'].map((c) => () => ground(sedanShape(c).build(), 1.9, 4.6)),
  taxi: [() => { const g = sedanShape('#e8e8e2').as('paint').band(CAR, 0.2, 2.2, 0.004, '#e09a00').lamp(0.5, 0.16, 0.18, '#ffe9b0', 0, 1.57, 0.2, 1.6).build(); return ground(decal(g, 'TAXI', 0.4, 0.12, 0, 1.57, 0.295, 0, 0, 0, '#111', null), 1.9, 4.6); }],
  jeepney: PAINTED.jeepney.map((c) => () => jeepney(...c)),
  tricycle: PAINTED.tricycle.map((c) => () => tricycle(...c)),
  truck: [['#a85a0e', '#c4bfb2'], ['#1f4870', '#7d8289']].map((c) => () => truck(...c)),
  bus: [['#d6d2c8', '#a3161e', 'EDSA EXPRESS'], ['#125a78', '#d9a514', 'METRO LINER']].map((c) => () => bus(...c)),
  moto: [copMoto(false)], policeRide: [copMoto(true)], car: [() => patrol()], car_usa: [() => patrol('#121317', '#eceef1', 'SHERIFF', '#121317', '#eceef1')], car_russia: [() => patrol('#eef1f5', '#1d50b8', '\u041f\u041e\u041b\u0418\u0426\u0418\u042f')], car_china: [() => patrol('#f2f4f7', '#0f1f4e', '\u516c\u5b89 POLICE', '#fff', '#0f1f4e')], car_egypt: [() => patrol('#1d2f5e', '#e9ecf0', '\u0634\u0631\u0637\u0629 POLICE', '#1d2f5e', '#e9ecf0')],
  yellowcab: [() => { const g = sedanShape('#f2b40c').as('paint').band(CAR, 0.2, 2.2, 0.004, '#17181c').lamp(0.5, 0.16, 0.18, '#ffe9b0', 0, 1.57, 0.2, 1.6).build(); return ground(decal(g, 'TAXI', 0.4, 0.12, 0, 1.57, 0.295, 0, 0, 0, '#111', null), 1.9, 4.6); }],
  buggy: [buggy], tank: [() => tank()], chopper: [chopper],
  car_ocean: [() => patrol('#f4f6f8', '#ff5a1c', 'COAST GUARD', '#fff', '#12348f')], car_alien: [() => patrol('#3fb8a8', '#5d2f9a', 'SPACE PD', '#c8ff5c', '#5d2f9a')], car_heaven: [() => patrol('#ffffff', '#f0b83a', 'LANGIT PD', '#fff', '#c98a1c')], car_hell: [() => patrol('#1c0b0c', '#b3161a', 'IMPYERNO PD', '#ffb52e', '#6a0f10')], car_rainbow: [() => patrol('#ff8ac8', '#7a4ad8', 'POLICE', '#fff', '#7a4ad8')],
  copcar: [() => patrol()], barrier: [props.barrier], sign: [props.sign], cone: [props.cone], box: [props.crate(0), props.crate(1)], tyres: [props.tyres], tyre: [props.tyre], spikes: [props.spikes], chicken: [props.chicken('#f1ece0', '#cfc6b4'), props.chicken('#a4511c', '#1f3a34'), props.chicken('#2b2622', '#7a2a18')],
  swat: [props.swat], gunship: [props.gunship], dozer: [props.dozer], bigjeep: [() => jeepney('#b3161a', '#ffc21c', '#fff3d0', 'HARI NG KALSADA', true)],
  rage: [() => amber(beacons(jeepney('#1b1c21', '#d92a1c', '#ffb31c', 'GALIT SI MANONG'), 2.4, 2.9, 0.4, 0.14, 0.2))],
  oil: [puddle('#0a0b10', 'glass', 0.02)],
  mob: [mobCab], ramp: [ramp], wire: [wire], log: [fallenTree],
  ice: [puddle('#6fb2ea', 'paint', 0.03)], sand: [puddle('#cf9a52', 'stone', 0.16)], puddle: [puddle('#4a3826', 'paint', 0.03), puddle('#564630', 'paint', 0.03)], rock: [() => new Shape().as('stone').add(new THREE.DodecahedronGeometry(1.15, 1), '#a4583a').build(false)], molotov: [bottle], grenade: [() => grenadeShape(new Shape(), 1.6).build(false)],
  carabao: [carabao], bison: [() => bison()], bear: [bear], panda: [() => panda()], camel: [camel], mooncow: [mooncow], angelbull: [angelbull], demonbull: [demonbull], unicorn: [unicorn], crab: [crab],
  weed: [() => { const s = new Shape().as('cloth'); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 0.9; s.limb([Math.cos(a) * q, 0.04, Math.sin(a) * q], [Math.cos(a + 0.7) * q * 0.8, 0.07 + (i % 3) * 0.02, Math.sin(a + 0.7) * q + 0.3], 0.1, 0.03, ['#2f7a3a', '#3f9446', '#23622f'][i % 3]); } return s.build(false); }],
  shark: [() => { const s = new Shape().as('leather'), top = '#5a6a78', low = '#e8ecee'; s.loft([{ z: -2.1, w: 0.12, a: 0.05, b: 0.3, e: 2 }, { z: -1.6, w: 0.42, a: -0.22, b: 0.5, e: 2 }, { z: -0.7, w: 0.6, a: -0.5, b: 0.62, e: 2 }, { z: 0.4, w: 0.52, a: -0.42, b: 0.58, e: 2 }, { z: 1.6, w: 0.2, a: -0.08, b: 0.36, e: 2 }, { z: 2.1, w: 0.08, a: 0.06, b: 0.26, e: 2 }], top).ball(0.5, low, 0, -0.14, -0.7, 0.98, 0.78, 2.2);
    s.add(new THREE.ConeGeometry(0.55, 1, 4).scale(0.2, 1, 1), top, 0, 0.95, -0.1, 0.45, 0, 0).add(new THREE.ConeGeometry(0.4, 1.3, 4).scale(0.16, 1, 1), top, 0, 0.75, 2.4, 0.7, 0, 0).add(new THREE.ConeGeometry(0.3, 0.8, 4).scale(0.16, 1, 1), top, 0, -0.2, 2.35, 2.5, 0, 0);
    for (const k of [-1, 1]) { s.add(new THREE.ConeGeometry(0.4, 1.3, 4).scale(1, 1, 0.2), top, k * 0.95, -0.25, -0.5, 1.2, 0, -k * 1.9).as('plastic').ball(0.075, '#08080a', k * 0.4, 0.24, -1.6).as('leather'); }
    s.as('paint').ball(0.33, '#7a1a20', 0, -0.12, -1.72, 1, 0.62, 0.9); for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; for (const k of [-1, 1]) s.add(new THREE.ConeGeometry(0.05, 0.16, 4), '#fff', Math.sin(a) * 0.32, -0.1 + k * 0.17, -1.72 - Math.cos(a) * 0.28, k > 0 ? Math.PI : 0, 0, 0); } return s.build(false); }],
  bangusShot: [() => fish(new Shape(), 1.5).build(false)], fish: [() => fish(new Shape(), 1).build(false), () => fish(new Shape(), 0.8, '#ff9a2e', '#ffe14a').build(false)],
  goo: [puddle('#58e03a', 'glass', 0.05)], lava: [() => { const g = new Shape().as('paint').add(new THREE.CylinderGeometry(1, 1.06, 0.05, 22), '#ff5210', 0, 0.03, 0, 0, 0, 0, 2.6).add(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 16), '#ffc23a', 0.1, 0.035, 0.05, 0, 0, 0, 3.4); return g.build(false); }],
  boost: [() => { const s = new Shape().as('paint'); ['#ff4d5e', '#ffe14a', '#3fa8ff'].forEach((c, i) => { for (const k of [-1, 1]) s.add(new THREE.BoxGeometry(1.15, 0.04, 0.3), c, k * 0.4, 0.05, -0.6 + i * 0.55, 0, -k * 0.75, 0, 2.4); }); return s.build(false); }],
  meteor: [() => new Shape().as('stone').add(new THREE.DodecahedronGeometry(1.05, 1), '#4a3166').add(new THREE.IcosahedronGeometry(1.1, 0), '#3af0d0', 0, 0, 0, 0.5, 0, 0, 1.4).build(false)],
  fireball: [() => new Shape().as('paint').add(new THREE.DodecahedronGeometry(0.8, 1), '#ffc23a', 0, 0, 0, 0, 0, 0, 4).add(new THREE.IcosahedronGeometry(1.05, 0), '#ff5210', 0, 0, 0, 0.4, 0, 0, 2.6).lamp(0.2, 0.2, 0.2, '#ff7a1a', 0, 0, 0, 6, 5).build(false)],
  harp: [() => { const s = new Shape().as('chrome').limb([-0.8, -1.1, 0], [-0.8, 1.2, 0], 0.16, 0.1, '#ffcb4a').limb([-0.8, -1, 0], [0.9, -0.3, 0], 0.18, 0.13, '#ffcb4a').add(new THREE.TorusGeometry(0.88, 0.1, 8, 18, 3.4), '#ffcb4a', 0.05, 0.75, 0); for (let i = 0; i < 6; i++) s.limb([-0.6 + i * 0.25, -0.9 + i * 0.1, 0], [-0.6 + i * 0.25, 1.4, 0], 0.02, 0.02, '#fff4d0'); return s.build(false); }],
  gumball: [() => { const s = new Shape().as('glass').ball(0.95, '#ff5ab0', 0, 0, 0); for (let i = 0; i < 3; i++) s.as('paint').add(new THREE.TorusGeometry(0.92, 0.09, 8, 30), ['#fff', '#ffe14a', '#3fa8ff'][i], 0, 0, 0, i * 1.05, 0.4, 0); return s.build(false); }],
  haloShot: [() => new Shape().as('chrome').add(new THREE.TorusGeometry(0.42, 0.075, 8, 26).rotateX(1.57), '#ffd45a', 0, 0, 0, 0, 0, 0, 4).lamp(0.1, 0.1, 0.1, '#ffe9a0', 0, 0, 0, 3, 3).build(false)],
  soulfire: [() => new Shape().as('paint').add(new THREE.SphereGeometry(0.32, 12, 9), '#ffc23a', 0, 0, -0.3, 0, 0, 0, 5).add(new THREE.ConeGeometry(0.34, 1.5, 9).rotateX(1.57), '#ff5210', 0, 0, 0.5, 0, 0, 0, 3.4).lamp(0.2, 0.2, 0.2, '#ff7a1a', 0, 0, 0, 6, 4).build(false)],
  gate: [() => { const s = new Shape(); for (const k of [-1, 1]) { s.as('steel').rod(0.2, 6.6, '#16181d', k * 8.9, 3.3, 0, 0, 0, 0, 12).rod(0.45, 0.4, '#ffc42e', k * 8.9, 0.2, 0, 0, 0, 0, 14); for (let i = 0; i < 5; i++) s.rod(0.215, 0.35, i % 2 ? '#ee4215' : '#ffc42e', k * 8.9, 1.2 + i * 1.05, 0, 0, 0, 0, 12); s.lamp(0.34, 0.34, 0.34, '#ffc42e', k * 8.9, 6.9, 0, 6, 3); }
    s.as('paint').box(18.2, 1.5, 0.3, '#16181d', 0, 6.1, 0); for (let i = 0; i < 36; i++) for (const r of [0, 1]) if ((i + r) % 2) s.plain(0.5, 0.25, 0.34, '#f3f5f7', -8.75 + i * 0.5, 6.97 + r * 0.25, 0); s.plain(18, 0.5, 0.3, '#16181d', 0, 7.1, 0).lamp(17.6, 0.1, 0.34, '#ee4215', 0, 5.3, 0, 4, 0);
    return decal(s.build(false), 'CHECKPOINT', 9, 1.15, 0, 6.1, 0.17, 0, 0, 0, '#ffc42e', null); }],
  best: [() => { const s = new Shape(), g0 = []; for (const k of [-1, 1]) { s.as('steel').rod(0.07, 5, '#d5dae2', k * 8.8, 2.5, 0, 0, 0, 0, 8).as('cloth').plain(2.2, 1.1, 0.05, '#ee4215', k * 9.9, 4.3, 0).lamp(0.2, 0.2, 0.2, '#ffc42e', k * 8.8, 5.1, 0, 5, 2); g0.push(k); } const g = s.build(false); for (const k of g0) decal(g, 'BEST', 1.9, 0.7, k * 9.9, 4.3, 0.04, 0, 0, 0, '#fff', null); return g; }],
  ball: [() => { const s = new Shape().as('stone').ball(0.95, '#c79a5c', 0, 0, 0); for (let i = 0; i < 3; i++) s.add(new THREE.TorusGeometry(0.945, 0.035, 6, 30), '#8a6236', 0, 0, 0, i * 1.05, 0.4, 0); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y); s.ball(0.13, '#a97c44', Math.cos(a) * r * 0.9, y * 0.9, Math.sin(a) * r * 0.9); } return s.build(false); }],
  cracker: [() => { const s = new Shape().as('paint'); for (let i = 0; i < 7; i++) for (const k of [-1, 1]) s.rod(0.07, 0.34, '#d8201a', k * 0.12, 0.5 - i * 0.17, 0, 0, 0, k * 0.7, 8).rod(0.074, 0.05, '#ffc42e', k * 0.23, 0.6 - i * 0.17, 0, 0, 0, k * 0.7, 8); return s.lamp(0.16, 0.16, 0.16, '#ffd23f', 0, 0.75, 0, 8, 2).build(false); }],
  skyrocket: [() => new Shape().as('paint').rod(0.2, 1, '#c4201a', 0, 0, 0, Math.PI / 2, 0, 0, 16).rod(0.205, 0.16, '#ffc42e', 0, 0, -0.3, Math.PI / 2, 0, 0, 16).rod(0.205, 0.16, '#ffc42e', 0, 0, 0.3, Math.PI / 2, 0, 0, 16).add(new THREE.ConeGeometry(0.27, 0.6, 16), '#2f9a55', 0, 0, -0.8, -Math.PI / 2).as('leather').rod(0.03, 2, '#c79a56', 0.16, -0.16, 0.8, Math.PI / 2, 0, 0, 6).lamp(0.26, 0.26, 0.4, '#ffd23f', 0, 0, 0.7, 9, 4).build(false)],
  shotgunDrop: [drop('shotgun', '#ff9a3a')], katyushaDrop: [drop('katyusha', '#ff4a3a')], fireworksDrop: [drop('fireworks', '#ff5ad0')], staffDrop: [drop('staff', '#4ae8ff')], raygunDrop: [drop('raygun', '#5cff7a')], haloDrop: [drop('halo', '#ffe9a0')], tridentDrop: [drop('trident', '#ff5210')], candyDrop: [drop('candy', '#ff6ad8')], bangusDrop: [drop('bangus', '#4ac8ff')],
  bigtruck: [bigtruck], mecha: [mecha], barrel: [barrel],
  smgDrop: [drop('smg', '#ffd23f')], bazookaDrop: [drop('bazooka', '#ff7a2a')], rocketDrop: [drop('rocket', '#ff3f3f')], grenadeDrop: [drop('grenade', '#8fe04a')], freezeDrop: [drop('freeze', '#45c4ff')], nukeDrop: [drop('nuke', '#c8ff2a')],
  missile: [missile], kamote: [kamote], wrench: [wrench], fuel: [fuel], mine: [mine], shell: [shell],
};

Object.keys(FACTORY_PAINT).forEach((id, n) => { FACTORY[id] = FACTORY_PAINT[id].map((c, i) => () => biker(id, c, n + i)); FACTORY[`${id}Ride`] = FACTORY_PAINT[id].map((c) => () => parked(id, c)); });

// The powers in the gate: a sign to ride through. And the arrow over the rival to catch
const stand = (draw, color) => [() => {
  const g = new THREE.Group(), t = new THREE.CanvasTexture(draw()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.28), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); m.position.y = 3.5; m.renderOrder = 2;
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false })); foot.position.y = 0.06;
  g.add(m, foot); g.userData.lamps = []; return g;
}];
export const SIGNS = {};
for (const kind in PERK) FACTORY[`perk_${kind}`] = stand(() => perkSign(kind), PERK[kind][2]);
for (const kind in JOB) { const R = GOODS[kind].risky, color = R ? '#ff4a2a' : '#3ddc84'; SIGNS[`job_${kind}`] = stand(() => roadSign(JOB[kind][0], JOB[kind][1], color, R ? 'RISKY' : 'SAFE', GOODS[kind].pay), color); }
for (const [use, all] of [['hide', HIDEOUT], ['mate', MATE]]) for (const kind in all) { const [name, tag, color, icon] = all[kind]; SIGNS[`${use}_${kind}`] = stand(() => roadSign(name, icon, color, tag), color); }
{ // the market: a long roof of tarpaulins over the edge of the road, with stalls behind
  const plain = SIGNS.hide_market[0];
  SIGNS.hide_market = [() => {
    const g = plain(), s = new Shape(), L = MARKET, C = ['#d8340f', '#1f63d0', '#ffc42e', '#2f9a55', '#ee6a14'];
    for (let i = 0; i <= 4; i++) for (const x of [-1.75, 2.6]) s.as('steel').rod(0.05, x < 0 ? 3.5 : 3, '#8a8f98', x, x < 0 ? 1.75 : 1.5, -i * L / 4, 0, 0, 0, 8);
    for (let i = 0; i < 4; i++) { s.as('cloth').plain(4.7, 0.05, L / 4 + 0.15, C[i % 5], 0.42, 3.3 - (i % 2) * 0.06, -(i + 0.5) * L / 4, 0, 0, -0.115); s.plain(0.05, 0.4, L / 4 + 0.1, C[(i + 2) % 5], -1.88, 3.42, -(i + 0.5) * L / 4); s.lamp(0.14, 0.18, 0.14, '#ffd9a0', 0.2, 2.9, -(i + 0.5) * L / 4, 4, 1.4); }
    for (let i = 0; i < 6; i++) { const z = -2 - i * (L - 3) / 6; s.as('leather').box(0.9, 0.85, 3, '#7a5230', 2.35, 0.43, z - 0.5); s.as('plastic'); for (let k = 0; k < 14; k++) s.ball(0.12, ['#e0402a', '#f2a81c', '#5fae3a', '#c85ad0'][(i + (k >> 2)) % 4], 2.05 + (k % 3) * 0.24, 0.94 + (k % 2) * 0.05, z - 1.7 + (k % 7) * 0.4); }
    const m = s.build(false); g.add(m); g.children[0].position.set(0, 5.1, 0.1); g.userData.lamps = m.userData.lamps || []; return g;
  }];
}
Object.assign(FACTORY, SIGNS);
// Whoever rides along: sits behind the rider and holds on to his waist
const DRESS = { friend: ['#2f9a55', '#20242e'], mechanic: ['#2a4a8c', '#2a4a8c'], titaback: ['#c8206a', '#3a2440'], lola: ['#8a6ac0', '#d8cfe6'] };
export function passenger(kind, fit) {
  const [h, z] = fit.hips, seat = { hips: [h + 0.09, z + 0.36], bar: [0.2, h + 0.3, z + 0.02], peg: [0.24, fit.peg[1] + 0.03, z + 0.12], bend: 0.02 }, hat = new Shape(), y = 1.7, k0 = -0.02;
  if (kind === 'lola') { hat.as('cloth').add(new THREE.SphereGeometry(0.13, 18, 10, 0, 6.3, 0, 1.75).scale(1, 1.05, 1.08), '#e6e6ea', 0, y + 0.03, k0 + 0.025, 0.25).ball(0.065, '#dcdce2', 0, y + 0.1, k0 + 0.14); }
  else if (kind === 'titaback') { hat.as('cloth').add(new THREE.SphereGeometry(0.128, 18, 10, 0, 6.3, 0, 1.8).scale(1, 1.05, 1.08), '#3a1c14', 0, y + 0.03, k0 + 0.025, 0.25).as('plastic'); for (let i = 0; i < 9; i++) hat.rod(0.032, 0.09, i % 2 ? '#ff7fc4' : '#ffd23f', -0.09 + (i % 3) * 0.09, y + 0.15 - Math.floor(i / 3) * 0.075, k0 + 0.02 + Math.floor(i / 3) * 0.075, 0, 0, Math.PI / 2, 10); }
  else { const c = kind === 'friend' ? '#d8340f' : '#ffc42e', back = kind === 'friend' ? 1 : -1; hat.as('cloth').add(new THREE.SphereGeometry(0.128, 18, 10, 0, 6.3, 0, 1.5).scale(1, 1, 1.08), c, 0, y + 0.03, k0 + 0.01).box(0.17, 0.014, 0.12, c, 0, y + 0.045, k0 + back * 0.17); }
  const g = seated(new Shape(), { head: 0, feet: kind === 'friend' ? 0 : 1 }, mergeGeometries(hat.solid), seat, DRESS[kind]).build(false);
  return g;
}
// What beats a boss: boards over a hole, a mud pit, a crate of fireworks. Each with an arrow over it
const arrow = (g, color, y) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color, fog: false })); m.position.y = y; g.add(m); g.userData.arrow = m; g.userData.lamps = []; return g; };
const flat = (w, l, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color })); m.position.y = 0.03; return m; };
FACTORY.trap_bridge = [() => {
  const s = new Shape(), g = new THREE.Group(), top = new Shape();
  for (let i = 0; i < 11; i++) top.as('leather').plain(4.2, 0.07, 0.56, i % 3 ? '#8a6238' : '#a3774a', (i % 2) * 0.12 - 0.06, 0.1 + (i % 4) * 0.012, 3.1 - i * 0.62, 0, (i % 3 - 1) * 0.03, 0);
  for (const x of [-2.25, 2.25]) for (let i = 0; i < 8; i++) s.as('paint').plain(0.22, 0.16, 0.86, i % 2 ? '#17181c' : '#ffc42e', x, 0.1, 3 - i * 0.86);
  const boards = top.build(false); g.add(flat(4.4, 7, '#07080a'), boards, s.build(false)); g.userData.boards = boards; return arrow(g, '#ffc42e', 8);
}];
FACTORY.trap_pit = [() => {
  const s = new Shape(), g = new THREE.Group();
  s.as('glass'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; s.ball(0.55 + (i % 3) * 0.12, i % 2 ? '#4a321c' : '#5c4024', Math.cos(a) * 2, 0, Math.sin(a) * 3.3, 1, 0.22, 1); }
  for (let i = 0; i < 9; i++) s.ball(0.16 + (i % 3) * 0.08, '#6a4a2a', Math.sin(i * 2.4) * 1.5, 0.05, Math.cos(i * 1.7) * 2.5, 1, 0.5, 1);
  g.add(flat(3.6, 6, '#38240f'), s.build(false)); return arrow(g, '#ffc42e', 8);
}];
FACTORY.trap_rockets = [() => {
  const s = new Shape(); s.as('leather').box(1.7, 0.6, 1.1, '#a0713e', 0, 0.3, 0).as('paint').plain(1.72, 0.14, 1.12, '#d8201a', 0, 0.42, 0);
  for (let i = 0; i < 6; i++) s.rod(0.11, 0.85, i % 2 ? '#d8201a' : '#1f63d0', -0.6 + (i % 3) * 0.6, 0.85, i < 3 ? -0.25 : 0.25, 0, 0, 0, 12).add(new THREE.ConeGeometry(0.15, 0.3, 12), '#ffc42e', -0.6 + (i % 3) * 0.6, 1.42, i < 3 ? -0.25 : 0.25);
  const g = new THREE.Group(); g.add(s.build(false), flat(2.6, 1.4, '#ffc42e')); return arrow(g, '#ffc42e', 3);
}];
FACTORY.slipper = [() => new Shape().as('rubber').box(0.13, 0.03, 0.32, '#1f63d0', 0, 0, 0).box(0.1, 0.05, 0.03, '#ffc42e', 0, 0.03, -0.05).build(false)];
// What the rider carries, tied on behind the seat
export function parcel(kind) {
  const s = new Shape();
  s.as('paint').box(0.52, 0.05, 0.46, '#2b2d33', 0, 0, 0);
  if (kind === 'pandesal') { s.as('leather').box(0.42, 0.3, 0.36, '#c89a5e', 0, 0.18, 0); s.as('cloth'); for (let i = 0; i < 6; i++) s.ball(0.085, i % 2 ? '#d99a48' : '#c98435', -0.13 + (i % 3) * 0.13, 0.36, i < 3 ? -0.08 : 0.08, 1, 0.75, 1); }
  else if (kind === 'pares') { s.as('steel').rod(0.23, 0.32, '#c8ccd4', 0, 0.19, 0, 0, 0, 0, 20).rod(0.24, 0.03, '#eceef2', 0, 0.365, 0, 0, 0, 0, 20).ball(0.04, '#22242a', 0, 0.41, 0); }
  else if (kind === 'eggs') { s.as('cloth').box(0.44, 0.2, 0.38, '#b98a52', 0, 0.13, 0); s.as('plastic'); for (let i = 0; i < 12; i++) s.ball(0.055, '#f6efe0', -0.15 + (i % 4) * 0.1, 0.27, -0.1 + Math.floor(i / 4) * 0.1, 0.9, 1.25, 0.9); }
  else if (kind === 'halo') { s.as('paint').box(0.4, 0.14, 0.34, '#1f63d0', 0, 0.1, 0).as('glass').rod(0.13, 0.26, '#d9b3ff', 0, 0.3, 0, 0, 0, 0, 18).as('plastic').ball(0.13, '#f3f6ff', 0, 0.45, 0).ball(0.07, '#7a3fc8', 0.03, 0.56, 0).ball(0.03, '#d8201a', -0.06, 0.56, 0.02); }
  else { s.as('plastic').rod(0.25, 0.2, '#fdf6f2', 0, 0.13, 0, 0, 0, 0, 24).rod(0.18, 0.18, '#fff', 0, 0.32, 0, 0, 0, 0, 24).rod(0.11, 0.16, '#fdf6f2', 0, 0.49, 0, 0, 0, 0, 24); s.as('paint'); for (const [r, y] of [[0.25, 0.23], [0.18, 0.41]]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; s.ball(0.026, '#ff7fae', Math.cos(a) * r, y, Math.sin(a) * r); } s.rod(0.022, 0.12, '#1b1c22', -0.03, 0.62, 0).ball(0.026, '#c98a5e', -0.03, 0.7, 0).rod(0.035, 0.11, '#fff', 0.035, 0.62, 0).ball(0.026, '#c98a5e', 0.035, 0.7, 0); }
  return s.build(false);
}
FACTORY.tag = [() => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc42e', fog: false })); m.position.y = 3.4; g.add(m); g.userData.lamps = []; return g; }];
const SIMPLE = new Set([...Object.keys(PERK).map((k) => `perk_${k}`), ...Object.keys(SIGNS), 'slipper', 'trap_bridge', 'trap_pit', 'trap_rockets', 'tag', 'cone', 'spikes', 'chicken', 'oil', 'tyre', 'gunship', 'barrel', 'molotov', 'grenade', 'smgDrop', 'bazookaDrop', 'rocketDrop', 'grenadeDrop', 'freezeDrop', 'nukeDrop', 'chopper', 'missile', 'kamote', 'wrench', 'fuel', 'mine', 'shell', 'log', 'ice', 'sand', 'puddle', 'rock', 'ball', 'cracker', 'skyrocket', 'shotgunDrop', 'katyushaDrop', 'fireworksDrop', 'staffDrop', 'gate', 'best', 'raygunDrop', 'haloDrop', 'tridentDrop', 'candyDrop', 'goo', 'lava', 'boost', 'meteor', 'fireball', 'harp', 'gumball', 'haloShot', 'soulfire', 'bangusDrop', 'weed', 'shark', 'fish', 'bangusShot']); // one level of detail is enough

// Borrow and return models, so nothing is built twice while riding.
export class Garage {
  constructor(scene) { this.scene = scene; this.free = {}; this.proto = {}; }
  prototype(key, kind, n) { return (this.proto[key] ||= SIMPLE.has(kind) ? FACTORY[kind][n]() : twoLevels(FACTORY[kind][n])); }
  *kinds() { for (const kind in FACTORY) for (let n = 0; n < FACTORY[kind].length; n++) yield [kind, n]; }
  take(kind, id) {
    const n = Math.abs(id % FACTORY[kind].length) || 0, key = kind + n;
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
      for (const part of ['beacons', 'rotor', 'turret', 'legs', 'near', 'far', 'wheels', 'arrow', 'boards', 'sign']) {
        const p = parts[part];
        if (p) m.userData[part] = Array.isArray(p) ? p.map((o) => m.children[proto.children.indexOf(o)]) : m.children[proto.children.indexOf(p)];
      }
    }
    this.scene.add(m);
    m.visible = true;
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(1);
    return m;
  }
  give(m) { m.visible = false; m.removeFromParent(); // out of the scene: a thousand waiting parts cost time in every picture
    (this.free[m.userData.key] ||= []).push(m); }
}
