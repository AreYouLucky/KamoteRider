// The motorcycles in the garage. All brands are made up. Each one faces -z and stands on y = 0.
// FIT = where hips, hands and feet go, and how far the rider leans forward. The model and the rider both use it.
import * as THREE from 'three';
import { Shape } from './shape.js';
import { HEAD, TAIL, underbone } from './models.js';

const INK = '#17181c', DARK = '#23252a', STEEL = '#7d828b', CHROME = '#cfd3d9';
export const FIT = {
  moto: { hips: [0.952, 0.235], bar: [0.3, 1.045, -0.385], peg: [0.185, 0.418, -0.03], bend: 0 },
  scooter: { hips: [0.95, 0.3], bar: [0.3, 1.075, -0.36], peg: [0.15, 0.4, -0.2], bend: 0.06 },
  dirt: { hips: [1.03, 0.2], bar: [0.37, 1.2, -0.34], peg: [0.2, 0.5, 0.04], bend: 0.06 },
  cafe: { hips: [0.93, 0.27], bar: [0.29, 0.965, -0.45], peg: [0.19, 0.46, 0.13], bend: -0.24 },
  electric: { hips: [0.95, 0.25], bar: [0.32, 1.03, -0.42], peg: [0.19, 0.45, 0.08], bend: -0.12 },
  cruiser: { hips: [0.83, 0.36], bar: [0.39, 1.06, -0.2], peg: [0.24, 0.42, -0.4], bend: 0.14 },
  rally: { hips: [1.0, 0.22], bar: [0.37, 1.17, -0.34], peg: [0.2, 0.47, 0.02], bend: 0.06 },
  naked: { hips: [0.95, 0.26], bar: [0.33, 1.035, -0.43], peg: [0.19, 0.46, 0.12], bend: -0.16 },
  super: { hips: [0.97, 0.3], bar: [0.27, 0.925, -0.48], peg: [0.19, 0.5, 0.18], bend: -0.4 },
  police: { hips: [0.99, 0.24], bar: [0.32, 1.095, -0.42], peg: [0.2, 0.44, 0.06], bend: -0.08 },
};

const RIMS = [null, '#ffd21f', '#e23a22', '#e6b422'];
// wire = thin spokes, otherwise a cast wheel
function wheel(s, look, r, w, z, { wire = false, knobs = false, disc = 1, rim = '#2c2f35' } = {}) {
  const color = RIMS[look.tires] || rim;
  w += look.tires * 0.008;
  if (Shape.low) { s.as('rubber').rod(r, w, '#0e0f12', 0, r, z, 0, 0, Math.PI / 2).as('steel').rod(r * 0.62, w * 1.02, color, 0, r, z, 0, 0, Math.PI / 2); return; }
  s.as('rubber').add(new THREE.TorusGeometry(r - w * 0.5, w * 0.52, 9, 30).rotateY(Math.PI / 2), '#0e0f12', 0, r, z);
  if (knobs) for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; for (const k of [-1, 1]) s.plain(w * 0.36, 0.022, 0.04, '#0b0c0e', k * w * (i % 2 ? 0.16 : 0.4), r + Math.cos(a) * (r + 0.002), z + Math.sin(a) * (r + 0.002), a); }
  s.as('chrome').add(new THREE.TorusGeometry(r - w * 1.05, 0.017, 6, 30).rotateY(Math.PI / 2).scale(w * 13, 1, 1), color, 0, r, z);
  const R = r - w * 1.05;
  if (wire) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = a + (i % 2 ? 0.35 : -0.35), k = i % 4 < 2 ? 1 : -1; s.limb([k * 0.035, r + Math.cos(b) * 0.04, z + Math.sin(b) * 0.04], [k * 0.008, r + Math.cos(a) * R, z + Math.sin(a) * R], 0.0035, 0.0035, CHROME); }
  else for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; for (const q of [-0.13, 0.13]) s.as('steel').limb([0, r + Math.cos(a) * 0.05, z + Math.sin(a) * 0.05], [0, r + Math.cos(a + q) * R, z + Math.sin(a + q) * R], 0.02, 0.014, color); }
  s.as('steel').rod(0.04, 0.2, '#4a4e57', 0, r, z, 0, 0, Math.PI / 2, 14);
  for (const k of disc > 1 ? [-1, 1] : [1]) s.as('chrome').add(new THREE.TorusGeometry(r * 0.4, 0.022, 4, 26).rotateY(Math.PI / 2).scale(0.2, 1, 1), '#aeb3ba', k * (w * 0.5 + 0.022), r, z).as('steel').box(0.03, 0.09, 0.05, disc > 1 ? '#d8a62a' : '#33363d', k * (w * 0.5 + 0.03), r + r * 0.4, z + 0.05);
}
const pair = (f) => { for (const k of [-1, 1]) f(k); };
function fork(s, z, r, top, { x = 0.085, color = CHROME, thick = 0.024, upside = false } = {}) {
  pair((k) => {
    const m = [k * x, r + (top[0] - r) * 0.45, z + (top[1] - z) * 0.45];
    s.as('chrome').limb([k * x, r, z], m, upside ? thick * 0.8 : thick, upside ? thick * 0.8 : thick, upside ? '#dfe4ea' : '#34373e').limb(m, [k * x, ...top], upside ? thick * 1.25 : thick * 0.82, upside ? thick * 1.25 : thick * 0.82, color);
  });
  s.as('steel').box(x * 2 + 0.07, 0.03, 0.07, DARK, 0, top[0] - 0.03, top[1] + 0.005).box(x * 2 + 0.07, 0.03, 0.07, DARK, 0, top[0] - 0.17, top[1] - 0.04);
}
function swingArm(s, z, r, pivot = [0.42, 0.1], color = '#2a2c31', x = 0.1) { pair((k) => s.as('steel').limb([k * x, r, z], [k * x, ...pivot], 0.022, 0.034, color)); }
function bars(s, fit, { mirrors = 'arm', post = 0.12, cross = false, clip = false } = {}) {
  const [x, y0, z] = fit.bar, y = y0 - 0.015;
  s.as('steel');
  if (clip) pair((k) => s.limb([k * 0.1, y + 0.02, z - 0.02], [k * (x + 0.06), y, z + 0.01], 0.013, 0.013, '#1a1b1f'));
  else {
    pair((k) => s.limb([k * 0.05, y - post * 0.3, z - 0.02], [k * 0.17, y + 0.005, z - 0.015], 0.013, 0.013, '#1a1b1f').limb([k * 0.17, y + 0.005, z - 0.015], [k * (x + 0.07), y, z], 0.013, 0.013, '#1a1b1f').limb([k * 0.05, y - post * 0.3, z - 0.02], [k * 0.05, y - post, z - 0.04], 0.016, 0.018, DARK));
    s.limb([0.055, y - post * 0.3, z - 0.02], [-0.055, y - post * 0.3, z - 0.02], 0.014, 0.014, '#1a1b1f');
    if (cross) s.limb([0.17, y + 0.005, z - 0.015], [-0.17, y + 0.005, z - 0.015], 0.008, 0.008, '#c9cdd4').as('leather').rod(0.03, 0.16, '#e9e6df', 0, y + 0.008, z - 0.015, 0, 0, Math.PI / 2, 12).as('steel');
  }
  pair((k) => {
    s.as('rubber').rod(0.023, 0.12, '#0d0d10', k * x, y, z, 0, 0, Math.PI / 2).as('steel').limb([k * (x - 0.07), y, z - 0.035], [k * (x + 0.05), y - 0.01, z - 0.045], 0.006, 0.006, '#c9cdd4');
    if (mirrors === 'arm') s.limb([k * (x - 0.08), y, z], [k * (x + 0.03), y + 0.19, z - 0.04], 0.007, 0.007, '#1a1b1f').as('plastic').ball(0.055, INK, k * (x + 0.045), y + 0.215, z - 0.04, 1.2, 0.72, 0.25).as('chrome').ball(0.046, '#dfe4ea', k * (x + 0.045), y + 0.215, z - 0.03, 1.2, 0.72, 0.2);
    if (mirrors === 'round') s.as('chrome').limb([k * (x - 0.08), y, z], [k * (x + 0.02), y + 0.17, z - 0.03], 0.006, 0.006, CHROME).rod(0.058, 0.016, CHROME, k * (x + 0.03), y + 0.2, z - 0.03, Math.PI / 2, 0, 0, 20).rod(0.05, 0.02, '#dfe4ea', k * (x + 0.03), y + 0.2, z - 0.027, Math.PI / 2, 0, 0, 20);
  });
}
function pegs(s, fit) { const [x, y, z] = fit.peg; pair((k) => s.as('steel').rod(0.014, 0.11, '#1a1b1f', k * (x + 0.02), y - 0.108, z - 0.03, 0, 0, Math.PI / 2).limb([k * 0.1, y - 0.06, z + 0.02], [k * (x - 0.03), y - 0.108, z - 0.03], 0.012, 0.012, '#3a3d44')); }
// Pipe: from the engine through points to the can. More engine levels = shinier and fatter, level 3 = one on each side
function pipe(s, look, points, can, { r = 0.024, fat = 0.05, both = false, color = '#5d6067' } = {}) {
  fat += look.engine * 0.008;
  for (const k of both || look.engine > 2 ? [1, -1] : [1]) {
    const P = (p) => [p[0] * k, p[1], p[2]];
    s.as('chrome');
    for (let i = 0; i + 1 < points.length; i++) s.limb(P(points[i]), P(points[i + 1]), r, r, '#b59a78');
    s.limb(P(points.at(-1)), P(can), fat * 0.85, fat, look.engine ? '#e3e7ec' : color);
    const a = new THREE.Vector3(...P(points.at(-1))), b = new THREE.Vector3(...P(can)), d = b.clone().sub(a).normalize(), e = b.clone().addScaledVector(d, fat * 0.9 + 0.005);
    s.as('steel').limb([b.x, b.y, b.z], [e.x, e.y, e.z], fat * 0.72, fat * 0.7, '#070708');
  }
}
function bottles(s, look, x, y, z, tilt = -0.15) {
  for (let i = 0; i < Math.min(2, look.nitro); i++) { const k = i ? 1 : -1, c = look.nitro > 2 ? '#ff5a1f' : '#1f7bff'; s.as('paint').rod(0.045, 0.27, c, k * x, y, z, Math.PI / 2 + tilt, 0, 0, 16).ball(0.045, c, k * x, y + 0.02, z - 0.135).as('chrome').rod(0.018, 0.07, '#dfe4ea', k * x, y + 0.03, z - 0.19, Math.PI / 2 + tilt); }
}
function tailEnd(s, y, z, plate = true) {
  s.lamp(0.13, 0.04, 0.03, TAIL, 0, y, z, 6, 1.1);
  if (plate) s.as('plastic').limb([0, y - 0.03, z - 0.04], [0, y - 0.17, z + 0.03], 0.02, 0.016, INK).box(0.19, 0.12, 0.014, '#f2efe6', 0, y - 0.2, z + 0.045, -0.2);
  pair((k) => s.lamp(0.045, 0.028, 0.03, '#ff8a1c', k * 0.12, y - 0.045, z - 0.03, 2));
}
const roundLamp = (s, r, y, z, rim = CHROME) => { s.as('chrome').ball(r * 1.08, rim, 0, y, z + r * 0.35, 1, 1, 0.9).lamp(r * 1.25, r * 1.25, 0.02, HEAD, 0, y, z - r * 0.62, 6, 1.5).rod(r, 0.03, rim, 0, y, z - r * 0.5, Math.PI / 2, 0, 0, 22); };
const block = (s, big, color, z = 0) => { // a crankcase with round covers
  s.as('steel').box(0.3 * big, 0.24 * big, 0.36, color, 0, 0.36, z + 0.02);
  pair((k) => s.rod(0.095 * big, 0.04, '#565b64', k * 0.165 * big, 0.36, z + 0.06, 0, 0, Math.PI / 2, 22).rod(0.06 * big, 0.03, STEEL, k * 0.165 * big, 0.36, z - 0.1, 0, 0, Math.PI / 2, 18));
};
const fins = (s, n, w, d, y, z, color, tilt = 0) => { for (let i = 0; i < n; i++) s.as('steel').plain(w, 0.01, d, color, 0, y + i * 0.024 * Math.cos(tilt), z + i * 0.024 * Math.sin(tilt), tilt); };

const MAKE = {
  moto: underbone,
  // City scooter: flat floor, big apron, fat body under the seat
  scooter(s, look, c, fit) {
    wheel(s, look, 0.25, 0.11, -0.66); wheel(s, look, 0.25, 0.13, 0.62);
    fork(s, -0.66, 0.25, [0.7, -0.5], { x: 0.075 });
    s.as('paint').loft([{ z: -0.92, w: 0.05, a: 0.42, b: 0.47 }, { z: -0.76, w: 0.085, a: 0.5, b: 0.57 }, { z: -0.56, w: 0.085, a: 0.48, b: 0.57 }, { z: -0.44, w: 0.06, a: 0.36, b: 0.46 }], c);
    // Apron: wide shield in front of the knees
    s.loft([{ z: -0.72, w: 0.05, a: 0.62, b: 0.86, e: 2.6 }, { z: -0.6, w: 0.17, a: 0.42, b: 0.97, e: 2.8 }, { z: -0.47, w: 0.235, a: 0.33, b: 0.98, top: 0.75, e: 3 }, { z: -0.39, w: 0.225, a: 0.3, b: 0.94, top: 0.75, e: 3 }], c);
    s.as('plastic').loft([{ z: -0.4, w: 0.2, a: 0.31, b: 0.9, top: 0.75, e: 3 }, { z: -0.36, w: 0.18, a: 0.32, b: 0.86, top: 0.75, e: 3 }], INK);
    s.loft([{ z: -0.42, w: 0.2, a: 0.22, b: 0.315, e: 5 }, { z: 0.1, w: 0.2, a: 0.2, b: 0.315, e: 5 }], DARK).box(0.3, 0.012, 0.36, '#0f1012', 0, 0.318, -0.18);
    s.as('paint').loft([{ z: 0.02, w: 0.13, a: 0.3, b: 0.7, e: 3 }, { z: 0.16, w: 0.18, a: 0.3, b: 0.78, e: 3 }, { z: 0.5, w: 0.19, a: 0.44, b: 0.83, e: 3 }, { z: 0.82, w: 0.13, a: 0.62, b: 0.86, e: 3 }, { z: 0.96, w: 0.05, a: 0.74, b: 0.85, e: 2.6 }], c);
    pair((k) => s.as('paint').loft([{ z: 0.12, w: 0.012, a: 0.5, b: 0.56 }, { z: 0.5, w: 0.016, a: 0.6, b: 0.68 }, { z: 0.84, w: 0.008, a: 0.74, b: 0.78 }], '#f2efe6', k * 0.186));
    s.as('leather').loft([{ z: 0.02, w: 0.1, a: 0.7, b: 0.78 }, { z: 0.18, w: 0.15, a: 0.76, b: 0.86 }, { z: 0.46, w: 0.155, a: 0.8, b: 0.87 }, { z: 0.54, w: 0.145, a: 0.8, b: 0.92 }, { z: 0.86, w: 0.1, a: 0.84, b: 0.93 }], '#2a1d18');
    s.as('steel').box(0.12, 0.2, 0.42, '#3a3d44', -0.12, 0.32, 0.46);
    pipe(s, look, [[0.08, 0.3, 0.3], [0.17, 0.27, 0.44]], [0.19, 0.36, 0.86], { fat: 0.06 });
    s.as('paint').loft([{ z: -0.55, w: 0.08, a: 0.97, b: 1.05, e: 2.6 }, { z: -0.45, w: 0.16, a: 0.95, b: 1.1, e: 2.8 }, { z: -0.33, w: 0.14, a: 0.97, b: 1.08, e: 3 }], c);
    bars(s, fit, { mirrors: 'round' });
    s.lamp(0.17, 0.05, 0.03, HEAD, 0, 0.8, -0.69, 6, 1.5).lamp(0.1, 0.03, 0.02, '#eaf6ff', 0, 1.02, -0.555, 4, 0.8);
    pair((k) => s.as('chrome').limb([k * 0.11, 0.9, 0.7], [k * 0.09, 1.0, 1.0], 0.012, 0.012, CHROME)); s.limb([0.09, 1.0, 1.0], [-0.09, 1.0, 1.0], 0.012, 0.012, CHROME);
    tailEnd(s, 0.82, 0.97); bottles(s, look, 0.23, 0.6, 0.42);
  },
  // Off-road: tall, thin, knobbly tyres, high mudguards
  dirt(s, look, c, fit, trim = '#f4f1e8') {
    wheel(s, look, 0.35, 0.09, -0.76, { wire: true, knobs: true, rim: '#1f63d0' }); wheel(s, look, 0.32, 0.12, 0.68, { wire: true, knobs: true, rim: '#1f63d0' });
    fork(s, -0.76, 0.35, [1.1, -0.42], { color: '#d8a62a', upside: true, thick: 0.026, x: 0.095 });
    swingArm(s, 0.68, 0.32, [0.5, 0.08], '#c9cdd4');
    // High front guard, like a beak
    s.as('paint').loft([{ z: -1.18, w: 0.03, a: 0.86, b: 0.875 }, { z: -0.95, w: 0.07, a: 0.88, b: 0.9 }, { z: -0.7, w: 0.075, a: 0.88, b: 0.91 }, { z: -0.46, w: 0.055, a: 0.84, b: 0.89 }], c);
    // Number plate with the light
    s.loft([{ z: -0.55, w: 0.09, a: 0.93, b: 1.2, e: 3 }, { z: -0.52, w: 0.115, a: 0.9, b: 1.22, e: 3 }, { z: -0.49, w: 0.1, a: 0.93, b: 1.2, e: 3 }], trim).lamp(0.11, 0.08, 0.02, HEAD, 0, 1.0, -0.56, 6, 1.5);
    block(s, 0.85, '#4a4e57', -0.04); fins(s, 7, 0.17, 0.17, 0.5, -0.1, '#9a9fa8', 0.15);
    pair((k) => s.as('steel').limb([k * 0.05, 1.0, -0.38], [k * 0.13, 0.44, -0.24], 0.022, 0.022, '#c22a10').limb([k * 0.13, 0.44, -0.24], [k * 0.12, 0.28, 0.06], 0.02, 0.02, '#c22a10').limb([k * 0.05, 0.98, -0.34], [k * 0.12, 0.5, 0.14], 0.022, 0.024, '#c22a10'));
    // Tank, shrouds, long flat seat, side plates, rear guard
    s.as('paint').loft([{ z: -0.34, w: 0.07, a: 0.86, b: 1.0, e: 2.6 }, { z: -0.2, w: 0.13, a: 0.78, b: 1.0, e: 2.6 }, { z: 0.02, w: 0.09, a: 0.78, b: 0.94, e: 2.6 }], c);
    pair((k) => s.loft([{ z: -0.5, w: 0.012, a: 0.72, b: 0.92 }, { z: -0.28, w: 0.022, a: 0.6, b: 0.98 }, { z: 0.02, w: 0.012, a: 0.74, b: 0.88 }], c, k * 0.15).loft([{ z: -0.4, w: 0.006, a: 0.74, b: 0.8 }, { z: -0.1, w: 0.006, a: 0.76, b: 0.84 }], trim, k * 0.174));
    s.as('leather').loft([{ z: -0.16, w: 0.07, a: 0.92, b: 1.0 }, { z: 0.06, w: 0.1, a: 0.86, b: 0.945 }, { z: 0.36, w: 0.11, a: 0.87, b: 0.955 }, { z: 0.72, w: 0.085, a: 0.92, b: 0.99 }], '#1b1b20');
    s.as('paint'); pair((k) => s.loft([{ z: 0.1, w: 0.01, a: 0.6, b: 0.86 }, { z: 0.4, w: 0.014, a: 0.7, b: 0.88 }, { z: 0.6, w: 0.008, a: 0.8, b: 0.9 }], trim, k * 0.115));
    s.loft([{ z: 0.5, w: 0.09, a: 0.88, b: 0.92 }, { z: 0.8, w: 0.085, a: 0.93, b: 0.955 }, { z: 1.12, w: 0.05, a: 0.985, b: 1.0 }], c);
    s.as('steel').limb([0.0, 0.42, 0.34], [0, 0.82, 0.14], 0.04, 0.034, '#ffc21c');
    pipe(s, look, [[0.05, 0.6, -0.2], [0.13, 0.44, -0.28], [0.15, 0.42, -0.06], [0.14, 0.62, 0.28]], [0.16, 0.8, 0.74], { fat: 0.045 });
    bars(s, fit, { mirrors: 'none', cross: true, post: 0.09 }); pegs(s, fit);
    pair((k) => s.as('plastic').loft([{ z: -0.42, w: 0.07, a: 1.15, b: 1.23 }, { z: -0.39, w: 0.085, a: 1.14, b: 1.24 }], trim, k * 0.36));
    tailEnd(s, 0.95, 1.0); bottles(s, look, 0.17, 0.72, 0.42, -0.3);
  },
  // Café racer: round lamp, long tank, hump seat
  cafe(s, look, c, fit) {
    wheel(s, look, 0.32, 0.1, -0.72, { wire: true, rim: CHROME }); wheel(s, look, 0.32, 0.12, 0.68, { wire: true, rim: CHROME });
    fork(s, -0.72, 0.32, [0.96, -0.46], { x: 0.09 }); swingArm(s, 0.68, 0.32);
    s.as('chrome').loft([{ z: -0.94, w: 0.045, a: 0.55, b: 0.57 }, { z: -0.72, w: 0.055, a: 0.665, b: 0.685 }, { z: -0.5, w: 0.05, a: 0.57, b: 0.6 }], CHROME);
    roundLamp(s, 0.095, 0.9, -0.6);
    pair((k) => s.as('chrome').rod(0.04, 0.05, INK, k * 0.05, 1.0, -0.5, 0.9, 0, 0, 16));
    s.as('steel'); pair((k) => s.limb([k * 0.04, 0.86, -0.42], [k * 0.12, 0.3, -0.2], 0.02, 0.02, INK).limb([k * 0.12, 0.3, -0.2], [k * 0.12, 0.3, 0.16], 0.02, 0.02, INK).limb([k * 0.12, 0.3, 0.16], [k * 0.11, 0.74, 0.22], 0.02, 0.02, INK).limb([k * 0.12, 0.36, 0.6], [k * 0.12, 0.74, 0.44], 0.03, 0.026, CHROME));
    block(s, 0.95, '#8b8f97'); fins(s, 9, 0.24, 0.2, 0.48, -0.06, '#c9cdd4', 0.12);
    s.as('paint').loft([{ z: -0.42, w: 0.07, a: 0.8, b: 0.92, e: 2.5 }, { z: -0.28, w: 0.145, a: 0.76, b: 0.985, e: 2.6 }, { z: -0.06, w: 0.15, a: 0.74, b: 0.96, e: 2.7 }, { z: 0.12, w: 0.09, a: 0.74, b: 0.86, e: 2.6 }], c);
    pair((k) => s.as('chrome').loft([{ z: -0.24, w: 0.006, a: 0.8, b: 0.9 }, { z: -0.02, w: 0.006, a: 0.79, b: 0.88 }], '#e8dfc6', k * 0.147)); s.rod(0.035, 0.02, CHROME, 0, 0.985, -0.22, 0, 0, 0, 18);
    s.as('leather').loft([{ z: 0.04, w: 0.09, a: 0.76, b: 0.83 }, { z: 0.24, w: 0.125, a: 0.77, b: 0.85 }, { z: 0.5, w: 0.12, a: 0.79, b: 0.87 }], '#6b3f22');
    s.as('paint').loft([{ z: 0.46, w: 0.12, a: 0.76, b: 0.88, e: 2.6 }, { z: 0.58, w: 0.125, a: 0.77, b: 0.97, e: 2.6 }, { z: 0.78, w: 0.09, a: 0.8, b: 0.95, e: 2.5 }, { z: 0.92, w: 0.04, a: 0.84, b: 0.9, e: 2.4 }], c);
    s.as('steel').box(0.2, 0.18, 0.22, INK, 0, 0.62, 0.26);
    pipe(s, look, [[0.07, 0.56, -0.18], [0.12, 0.38, -0.3], [0.15, 0.25, -0.1], [0.17, 0.27, 0.2]], [0.19, 0.34, 0.84], { fat: 0.044, both: true, color: CHROME });
    bars(s, fit, { mirrors: 'round', clip: true }); pegs(s, fit); tailEnd(s, 0.87, 0.94); bottles(s, look, 0.18, 0.62, 0.4);
  },
  // Electric: battery instead of engine, light strips, no pipe
  electric(s, look, c, fit) {
    const glowing = look.engine > 1 ? '#7dff5a' : '#35e0ff';
    wheel(s, look, 0.32, 0.12, -0.74, { disc: 2, rim: '#1b1d22' }); wheel(s, look, 0.32, 0.18, 0.68, { rim: '#1b1d22' });
    fork(s, -0.74, 0.32, [0.98, -0.47], { color: '#15161a', upside: true, thick: 0.027 }); swingArm(s, 0.68, 0.32, [0.42, 0.12], '#c9cdd4', 0.12);
    s.as('paint').loft([{ z: -1.0, w: 0.045, a: 0.58, b: 0.61 }, { z: -0.76, w: 0.075, a: 0.665, b: 0.7 }, { z: -0.54, w: 0.06, a: 0.58, b: 0.62 }], c);
    // Battery box with ribs and a glowing seam
    s.as('steel').loft([{ z: -0.36, w: 0.13, a: 0.34, b: 0.72, e: 6 }, { z: -0.3, w: 0.165, a: 0.26, b: 0.76, e: 7 }, { z: 0.12, w: 0.165, a: 0.26, b: 0.76, e: 7 }, { z: 0.18, w: 0.13, a: 0.32, b: 0.72, e: 6 }], '#2b2e35');
    for (let i = 0; i < 7; i++) s.plain(0.345, 0.3, 0.012, '#4a4e57', 0, 0.5, -0.27 + i * 0.06);
    pair((k) => s.lamp(0.008, 0.022, 0.42, glowing, k * 0.174, 0.7, -0.09, 4).lamp(0.008, 0.022, 0.2, glowing, k * 0.174, 0.3, 0.0, 4));
    s.as('steel').rod(0.11, 0.3, '#8b8f97', 0, 0.4, 0.24, 0, 0, Math.PI / 2, 24);
    pair((k) => s.as('chrome').rod(0.07, 0.02, '#d8a62a', k * 0.155, 0.4, 0.24, 0, 0, Math.PI / 2, 20));
    s.as('paint').loft([{ z: -0.62, w: 0.06, a: 0.9, b: 1.0, e: 4 }, { z: -0.5, w: 0.13, a: 0.78, b: 1.02, e: 4 }, { z: -0.24, w: 0.17, a: 0.76, b: 1.02, top: 0.7, e: 4 }, { z: 0.02, w: 0.13, a: 0.76, b: 0.92, top: 0.8, e: 4 }], c);
    pair((k) => s.as('plastic').loft([{ z: -0.56, w: 0.012, a: 0.62, b: 0.9 }, { z: -0.34, w: 0.014, a: 0.66, b: 0.84 }], INK, k * 0.17));
    s.lamp(0.2, 0.02, 0.02, '#f2fbff', 0, 0.99, -0.63, 7, 1.2).lamp(0.02, 0.1, 0.02, '#f2fbff', 0, 0.93, -0.635, 7, 0.9);
    s.as('leather').loft([{ z: 0.0, w: 0.1, a: 0.78, b: 0.86 }, { z: 0.24, w: 0.14, a: 0.8, b: 0.865 }, { z: 0.46, w: 0.12, a: 0.83, b: 0.9 }, { z: 0.7, w: 0.08, a: 0.92, b: 0.97 }], '#15161a');
    s.as('paint').loft([{ z: 0.3, w: 0.11, a: 0.76, b: 0.85, e: 4 }, { z: 0.6, w: 0.1, a: 0.84, b: 0.93, e: 4 }, { z: 0.9, w: 0.03, a: 0.96, b: 1.0, e: 4 }], c);
    pair((k) => s.lamp(0.006, 0.014, 0.42, glowing, k * 0.112, 0.86, 0.5, 4));
    bars(s, fit, { mirrors: 'arm' }); s.lamp(0.14, 0.08, 0.01, '#2ec8ff', 0, 1.05, -0.47, 1.6); pegs(s, fit); tailEnd(s, 0.96, 0.93); bottles(s, look, 0.2, 0.62, 0.42);
  },
  // Cruiser: long, low, V-twin, chrome everywhere, wide bars
  cruiser(s, look, c, fit) {
    wheel(s, look, 0.34, 0.12, -0.92, { wire: true, rim: CHROME }); wheel(s, look, 0.32, 0.2, 0.74, { rim: CHROME });
    fork(s, -0.92, 0.34, [0.94, -0.5], { x: 0.1, thick: 0.03 }); swingArm(s, 0.74, 0.32, [0.36, 0.2], CHROME, 0.13);
    s.as('paint').loft([{ z: -1.22, w: 0.06, a: 0.5, b: 0.53 }, { z: -0.94, w: 0.085, a: 0.7, b: 0.74 }, { z: -0.66, w: 0.075, a: 0.56, b: 0.61 }], c);
    s.loft([{ z: 0.42, w: 0.12, a: 0.6, b: 0.72 }, { z: 0.7, w: 0.135, a: 0.66, b: 0.77 }, { z: 1.0, w: 0.115, a: 0.52, b: 0.68 }, { z: 1.12, w: 0.08, a: 0.42, b: 0.52 }], c);
    roundLamp(s, 0.12, 0.86, -0.7); pair((k) => roundLampSmall(s, k * 0.19, 0.82, -0.66));
    // V-twin
    s.as('chrome').box(0.27, 0.2, 0.42, '#b9bdc4', 0, 0.3, -0.04); pair((k) => s.rod(0.11, 0.04, CHROME, k * 0.15, 0.3, 0.02, 0, 0, Math.PI / 2, 24));
    for (const t of [-0.42, 0.42]) for (let i = 0; i < 8; i++) s.as('steel').rod(0.085, 0.012, i > 6 ? CHROME : '#6a6e77', 0, 0.42 + i * 0.026 * Math.cos(t), -0.05 + Math.sin(t) * (0.1 + i * 0.026), t, 0, 0, 16);
    s.as('chrome').rod(0.085, 0.06, CHROME, 0.14, 0.52, -0.05, 0, 0, Math.PI / 2, 24);
    pair((k) => s.as('steel').limb([k * 0.05, 0.84, -0.44], [k * 0.13, 0.2, -0.34], 0.024, 0.024, INK).limb([k * 0.13, 0.2, -0.34], [k * 0.13, 0.2, 0.3], 0.024, 0.024, INK));
    s.as('paint').loft([{ z: -0.46, w: 0.05, a: 0.74, b: 0.86, e: 2.3 }, { z: -0.26, w: 0.16, a: 0.68, b: 0.93, e: 2.3 }, { z: 0.0, w: 0.15, a: 0.66, b: 0.86, e: 2.3 }, { z: 0.18, w: 0.06, a: 0.66, b: 0.74, e: 2.3 }], c);
    s.as('chrome').loft([{ z: -0.34, w: 0.03, a: 0.9, b: 0.925 }, { z: -0.1, w: 0.04, a: 0.9, b: 0.915 }, { z: 0.06, w: 0.02, a: 0.8, b: 0.835 }], CHROME).rod(0.045, 0.02, CHROME, 0, 0.94, -0.24, 0.1, 0, 0, 20);
    s.as('leather').loft([{ z: 0.12, w: 0.08, a: 0.64, b: 0.7 }, { z: 0.28, w: 0.17, a: 0.63, b: 0.73 }, { z: 0.48, w: 0.18, a: 0.65, b: 0.77 }, { z: 0.56, w: 0.13, a: 0.7, b: 0.85 }, { z: 0.8, w: 0.1, a: 0.76, b: 0.83 }], '#241814');
    pair((k) => s.as('leather').box(0.13, 0.26, 0.4, '#3a2418', k * 0.25, 0.5, 0.74).as('chrome').box(0.135, 0.03, 0.05, CHROME, k * 0.25, 0.56, 0.6).box(0.135, 0.03, 0.05, CHROME, k * 0.25, 0.56, 0.86).limb([k * 0.12, 0.76, 0.86], [k * 0.1, 1.08, 0.96], 0.012, 0.012, CHROME));
    s.limb([0.1, 1.08, 0.96], [-0.1, 1.08, 0.96], 0.012, 0.012, CHROME).as('leather').box(0.18, 0.14, 0.04, '#241814', 0, 0.99, 0.92, -0.25);
    pipe(s, look, [[0.1, 0.56, -0.18], [0.17, 0.36, -0.24], [0.19, 0.2, -0.04]], [0.21, 0.24, 1.06], { fat: 0.05, r: 0.032, both: true, color: CHROME });
    // Handlebar that comes back to the rider
    const [x, y, z] = fit.bar;
    pair((k) => { s.as('chrome').limb([k * 0.06, 0.92, -0.48], [k * 0.12, y + 0.06, -0.46], 0.015, 0.015, CHROME).limb([k * 0.12, y + 0.06, -0.46], [k * 0.33, y + 0.03, -0.36], 0.015, 0.015, CHROME).limb([k * 0.33, y + 0.03, -0.36], [k * (x + 0.04), y - 0.015, z + 0.03], 0.015, 0.015, CHROME).as('rubber').rod(0.025, 0.13, '#0d0d10', k * x, y - 0.012, z, 0.9, k * 0.5, Math.PI / 2).as('chrome').limb([k * 0.3, y + 0.03, -0.38], [k * 0.4, y + 0.2, -0.4], 0.007, 0.007, CHROME).ball(0.06, CHROME, k * 0.41, y + 0.22, -0.4, 1.2, 0.75, 0.25); });
    pair((k) => s.as('steel').box(0.12, 0.02, 0.26, INK, k * 0.24, 0.3, -0.42, 0.25).limb([k * 0.12, 0.24, -0.34], [k * 0.2, 0.29, -0.4], 0.014, 0.014, CHROME));
    tailEnd(s, 0.66, 1.1); bottles(s, look, 0.2, 0.6, 0.34);
  },
  // Rally tourer: tall screen, beak, crash bars, boxes
  rally(s, look, c, fit) {
    wheel(s, look, 0.35, 0.11, -0.8, { wire: true, rim: '#d8a62a', knobs: true, disc: 2 }); wheel(s, look, 0.33, 0.16, 0.72, { wire: true, rim: '#d8a62a', knobs: true });
    fork(s, -0.8, 0.35, [1.04, -0.46], { color: '#d8a62a', upside: true, thick: 0.03, x: 0.1 }); swingArm(s, 0.72, 0.33, [0.46, 0.1], '#c9cdd4', 0.12);
    s.as('paint').loft([{ z: -1.1, w: 0.03, a: 0.8, b: 0.82 }, { z: -0.88, w: 0.09, a: 0.78, b: 0.86 }, { z: -0.62, w: 0.13, a: 0.74, b: 1.0, e: 2.8 }, { z: -0.44, w: 0.17, a: 0.7, b: 1.08, top: 0.7, e: 3 }, { z: -0.2, w: 0.19, a: 0.72, b: 1.06, top: 0.8, e: 3 }, { z: 0.06, w: 0.12, a: 0.76, b: 0.92, e: 3 }], c);
    pair((k) => s.loft([{ z: -0.6, w: 0.012, a: 0.66, b: 0.94 }, { z: -0.34, w: 0.02, a: 0.56, b: 0.92 }, { z: -0.16, w: 0.01, a: 0.66, b: 0.84 }], '#f4f1e8', k * 0.19));
    s.as('glass').loft([{ z: -0.62, w: 0.12, a: 1.04, b: 1.14, e: 2.6 }, { z: -0.54, w: 0.15, a: 1.06, b: 1.42, top: 0.8, e: 2.8 }, { z: -0.52, w: 0.145, a: 1.06, b: 1.42, top: 0.8, e: 2.8 }], '#2b3a48');
    pair((k) => s.lamp(0.08, 0.08, 0.03, HEAD, k * 0.06, 0.96, -0.655, 6, 1.1));
    block(s, 1.1, '#3a3d44'); fins(s, 6, 0.26, 0.22, 0.52, -0.06, '#7d828b', 0.12);
    s.as('steel').loft([{ z: -0.42, w: 0.12, a: 0.24, b: 0.44, e: 4 }, { z: -0.3, w: 0.16, a: 0.18, b: 0.26, e: 4 }, { z: 0.16, w: 0.16, a: 0.18, b: 0.24, e: 4 }], '#b9bdc4');
    pair((k) => s.limb([k * 0.16, 0.8, -0.4], [k * 0.27, 0.62, -0.3], 0.014, 0.014, INK).limb([k * 0.27, 0.62, -0.3], [k * 0.25, 0.34, -0.12], 0.014, 0.014, INK).limb([k * 0.25, 0.34, -0.12], [k * 0.14, 0.26, 0.04], 0.014, 0.014, INK));
    s.as('leather').loft([{ z: -0.02, w: 0.1, a: 0.84, b: 0.91 }, { z: 0.22, w: 0.15, a: 0.84, b: 0.925 }, { z: 0.44, w: 0.14, a: 0.86, b: 0.95 }, { z: 0.5, w: 0.13, a: 0.88, b: 0.99 }, { z: 0.76, w: 0.11, a: 0.91, b: 1.0 }], '#1b1b20');
    s.as('paint').loft([{ z: 0.1, w: 0.12, a: 0.68, b: 0.84, e: 3 }, { z: 0.6, w: 0.11, a: 0.78, b: 0.92, e: 3 }, { z: 0.92, w: 0.06, a: 0.88, b: 0.95, e: 3 }], c);
    // Aluminium boxes and a bedroll
    pair((k) => s.as('chrome').box(0.17, 0.3, 0.42, '#aeb3ba', k * 0.27, 0.68, 0.72).as('steel').box(0.18, 0.03, 0.43, INK, k * 0.27, 0.8, 0.72));
    s.as('cloth').rod(0.09, 0.46, '#5b6b3a', 0, 1.08, 0.86, 0, 0, Math.PI / 2, 16); for (const x of [-0.13, 0.13]) s.as('leather').rod(0.094, 0.025, '#2a1d18', x, 1.08, 0.86, 0, 0, Math.PI / 2, 16);
    pipe(s, look, [[0.07, 0.56, -0.2], [0.14, 0.36, -0.3], [0.15, 0.26, 0.0]], [0.2, 0.4, 0.5], { fat: 0.05 });
    bars(s, fit, { post: 0.1 }); pair((k) => s.as('plastic').loft([{ z: -0.44, w: 0.07, a: 1.11, b: 1.2 }, { z: -0.4, w: 0.09, a: 1.1, b: 1.21 }], INK, k * 0.37)); pegs(s, fit); tailEnd(s, 0.9, 0.95); bottles(s, look, 0.17, 0.66, 0.36);
  },
  // Naked big bike: engine on show, no fairing, angry face
  naked(s, look, c, fit) {
    wheel(s, look, 0.32, 0.13, -0.74, { disc: 2, rim: '#1b1d22' }); wheel(s, look, 0.32, 0.2, 0.7, { rim: '#1b1d22' });
    fork(s, -0.74, 0.32, [0.98, -0.47], { color: '#d8a62a', upside: true, thick: 0.031, x: 0.1 }); swingArm(s, 0.7, 0.32, [0.44, 0.12], '#2a2c31', 0.13);
    s.as('paint').loft([{ z: -1.0, w: 0.045, a: 0.6, b: 0.63 }, { z: -0.76, w: 0.085, a: 0.665, b: 0.71 }, { z: -0.52, w: 0.065, a: 0.58, b: 0.62 }], INK);
    // Face
    s.as('paint').loft([{ z: -0.74, w: 0.05, a: 0.84, b: 0.92, e: 2.6 }, { z: -0.62, w: 0.12, a: 0.8, b: 1.03, e: 2.8 }, { z: -0.5, w: 0.13, a: 0.84, b: 1.06, e: 3 }], c);
    pair((k) => s.lamp(0.07, 0.03, 0.03, HEAD, k * 0.055, 0.9, -0.715, 7, 1.0)); s.as('glass').loft([{ z: -0.62, w: 0.08, a: 1.0, b: 1.06, e: 2.6 }, { z: -0.5, w: 0.1, a: 1.02, b: 1.14, e: 2.6 }], '#1b222c');
    block(s, 1.2, '#3a3d44'); fins(s, 5, 0.34, 0.2, 0.5, -0.1, '#6a6e77', 0.2);
    s.as('steel').box(0.36, 0.2, 0.05, '#2b2e35', 0, 0.56, -0.36, 0.2); for (let i = 0; i < 4; i++) s.as('chrome').limb([-0.12 + i * 0.08, 0.54, -0.22], [-0.09 + i * 0.06, 0.26, -0.3], 0.02, 0.02, '#b59a78');
    pair((k) => s.as('steel').limb([k * 0.08, 0.92, -0.42], [k * 0.17, 0.7, -0.14], 0.032, 0.034, '#c22a10').limb([k * 0.17, 0.7, -0.14], [k * 0.14, 0.42, 0.14], 0.034, 0.034, '#c22a10'));
    s.as('paint').loft([{ z: -0.44, w: 0.12, a: 0.82, b: 0.96, e: 3 }, { z: -0.28, w: 0.19, a: 0.76, b: 1.05, top: 0.75, e: 3 }, { z: -0.06, w: 0.17, a: 0.76, b: 1.02, top: 0.8, e: 3 }, { z: 0.1, w: 0.09, a: 0.78, b: 0.9, e: 3 }], c);
    pair((k) => s.loft([{ z: -0.58, w: 0.012, a: 0.72, b: 0.86 }, { z: -0.36, w: 0.02, a: 0.7, b: 0.92 }, { z: -0.12, w: 0.01, a: 0.78, b: 0.9 }], INK, k * 0.2));
    s.as('leather').loft([{ z: 0.02, w: 0.1, a: 0.8, b: 0.87 }, { z: 0.22, w: 0.15, a: 0.8, b: 0.87 }, { z: 0.44, w: 0.12, a: 0.84, b: 0.92 }, { z: 0.7, w: 0.08, a: 0.96, b: 1.02 }], '#1b1b20');
    s.as('paint').loft([{ z: 0.28, w: 0.12, a: 0.78, b: 0.88, e: 3 }, { z: 0.6, w: 0.1, a: 0.88, b: 0.97, e: 3 }, { z: 0.86, w: 0.03, a: 1.0, b: 1.04, e: 3 }], c);
    pipe(s, look, [[0.0, 0.26, -0.3], [0.1, 0.2, -0.04], [0.17, 0.26, 0.22]], [0.21, 0.44, 0.56], { fat: 0.062, r: 0.034 });
    bars(s, fit); pegs(s, fit); tailEnd(s, 0.99, 0.9); bottles(s, look, 0.2, 0.7, 0.36);
  },
  // Superbike: closed fairing, clip-on bars, screen, high tail, fat rear tyre
  super(s, look, c, fit) {
    wheel(s, look, 0.32, 0.13, -0.72, { disc: 2, rim: '#d8a62a' }); wheel(s, look, 0.32, 0.21, 0.7, { rim: '#d8a62a' });
    fork(s, -0.72, 0.32, [0.92, -0.48], { color: '#d8a62a', upside: true, thick: 0.03, x: 0.1 }); swingArm(s, 0.7, 0.32, [0.46, 0.12], '#c9cdd4', 0.13);
    s.as('paint').loft([{ z: -1.0, w: 0.045, a: 0.57, b: 0.6 }, { z: -0.74, w: 0.085, a: 0.665, b: 0.71 }, { z: -0.5, w: 0.07, a: 0.56, b: 0.61 }], c);
    // Nose, screen, side fairings down to a belly pan
    s.loft([{ z: -1.0, w: 0.045, a: 0.78, b: 0.84, e: 2.6 }, { z: -0.88, w: 0.14, a: 0.74, b: 0.94, e: 2.8 }, { z: -0.7, w: 0.2, a: 0.72, b: 1.02, top: 0.7, e: 3 }, { z: -0.54, w: 0.21, a: 0.74, b: 1.03, top: 0.65, e: 3 }], c);
    pair((k) => s.lamp(0.09, 0.028, 0.05, HEAD, k * 0.075, 0.845, -0.93, 7, 1.1)); s.as('plastic').box(0.08, 0.05, 0.05, '#08090b', 0, 0.79, -0.955);
    s.as('glass').loft([{ z: -0.86, w: 0.08, a: 0.92, b: 0.97, e: 2.4 }, { z: -0.68, w: 0.13, a: 0.98, b: 1.15, top: 0.75, e: 2.4 }, { z: -0.56, w: 0.13, a: 1.0, b: 1.19, top: 0.75, e: 2.4 }], '#1b2532');
    s.as('paint'); pair((k) => s.loft([{ z: -0.68, w: 0.02, a: 0.62, b: 0.92 }, { z: -0.46, w: 0.04, a: 0.32, b: 0.9 }, { z: -0.16, w: 0.045, a: 0.22, b: 0.76 }, { z: 0.12, w: 0.035, a: 0.2, b: 0.44 }, { z: 0.28, w: 0.012, a: 0.24, b: 0.32 }], c, k * 0.175));
    s.loft([{ z: -0.4, w: 0.1, a: 0.24, b: 0.32, e: 3 }, { z: -0.1, w: 0.19, a: 0.17, b: 0.26, e: 3 }, { z: 0.26, w: 0.12, a: 0.2, b: 0.27, e: 3 }], INK);
    pair((k) => s.loft([{ z: -0.62, w: 0.006, a: 0.72, b: 0.78 }, { z: -0.2, w: 0.008, a: 0.4, b: 0.52 }, { z: 0.14, w: 0.006, a: 0.26, b: 0.32 }], '#f4f1e8', k * 0.218).as('plastic').loft([{ z: -0.5, w: 0.004, a: 0.56, b: 0.68 }, { z: -0.36, w: 0.006, a: 0.5, b: 0.64 }], '#08090b', k * 0.217).as('paint'));
    block(s, 1.05, '#2b2e35');
    s.loft([{ z: -0.46, w: 0.13, a: 0.78, b: 0.95, e: 3 }, { z: -0.28, w: 0.18, a: 0.74, b: 1.03, top: 0.75, e: 3 }, { z: -0.04, w: 0.17, a: 0.74, b: 1.0, top: 0.8, e: 3 }, { z: 0.14, w: 0.09, a: 0.76, b: 0.88, e: 3 }], c);
    s.as('leather').loft([{ z: 0.08, w: 0.1, a: 0.8, b: 0.86 }, { z: 0.28, w: 0.15, a: 0.82, b: 0.89 }, { z: 0.46, w: 0.12, a: 0.85, b: 0.93 }], '#1b1b20');
    s.as('paint').loft([{ z: 0.24, w: 0.12, a: 0.78, b: 0.87, e: 3 }, { z: 0.5, w: 0.125, a: 0.86, b: 1.0, e: 3 }, { z: 0.8, w: 0.08, a: 0.97, b: 1.08, e: 3 }, { z: 1.0, w: 0.025, a: 1.06, b: 1.09, e: 2.6 }], c);
    pair((k) => s.loft([{ z: 0.46, w: 0.005, a: 0.9, b: 0.94 }, { z: 0.86, w: 0.005, a: 1.02, b: 1.05 }], '#f4f1e8', k * 0.112));
    pipe(s, look, [[0.06, 0.24, -0.1], [0.14, 0.24, 0.16], [0.17, 0.32, 0.36]], [0.22, 0.56, 0.78], { fat: 0.055, r: 0.034 });
    bars(s, fit, { mirrors: 'none', clip: true }); pair((k) => s.as('paint').limb([k * 0.16, 1.0, -0.64], [k * 0.29, 1.09, -0.66], 0.012, 0.01, c).ball(0.055, c, k * 0.32, 1.1, -0.66, 1.3, 0.6, 0.6));
    pegs(s, fit); tailEnd(s, 1.04, 0.96); bottles(s, look, 0.2, 0.72, 0.4);
  },
};
function roundLampSmall(s, x, y, z) { s.as('chrome').ball(0.06, CHROME, x, y, z + 0.02, 1, 1, 0.9).lamp(0.07, 0.07, 0.02, HEAD, x, y, z - 0.035, 4, 0.6); }

// What the plate behind says, and the brand on the tank: [text, width, height, x, y, z]
export const BADGE = {
  scooter: ['SIKLO', 0.2, 0.06, 0.196, 0.55, 0.34], dirt: ['TARSIER', 0.24, 0.07, 0.177, 0.79, -0.24], cafe: ['DEKADA', 0.17, 0.05, 0.158, 0.845, -0.13], electric: ['BOLTERA', 0.26, 0.055, 0.177, 0.5, -0.09],
  cruiser: ['KAPRE', 0.17, 0.055, 0.165, 0.8, -0.18], rally: ['LAKBAY', 0.2, 0.055, 0.212, 0.79, -0.36], naked: ['HALIMAW', 0.2, 0.05, 0.196, 0.9, -0.2], super: ['BAGYO', 0.27, 0.085, 0.224, 0.62, -0.24],
};
export const PLATE = { moto: [0.66, 0.972, -0.12], scooter: [0.62, 1.024, -0.2], dirt: [0.75, 1.054, -0.2], cafe: [0.67, 0.994, -0.2], electric: [0.76, 0.984, -0.2], cruiser: [0.46, 1.154, -0.2], rally: [0.7, 1.004, -0.2], naked: [0.79, 0.954, -0.2], super: [0.84, 1.014, -0.2] };
export function bike(s, look) { const id = MAKE[look.bike] ? look.bike : 'moto'; MAKE[id](s, look, look.paint, FIT[id]); return s; }
