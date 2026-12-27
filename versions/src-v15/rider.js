// The rider: one soft body with a skeleton. Nothing here is a fixed pose: every frame the hands, feet and hips get
// a place to be, arms and legs bend to reach it, and after a crash the same joints fall by themselves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface } from './shape.js';
import { nets, weigh, pin, cone, egg, melt, clamp, trimOff } from './skin.js';
import { jerseyPrint } from './textures.js';
import { FIT } from './bikes.js';

const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z);
export const SKIN = '#a56a45', JERSEY = '#ffc21c', SHORTS = '#1f44a6', INK = '#141317';
const UP = v(0, 1, 0);

// ---------- Skeleton. Hips at 0, 0, 0, looking to -z, right = +x ----------
const THIGH = 0.43, SHIN = 0.42, UPPER = 0.285, FORE = 0.255;
const HIP = v(0.088, -0.035, 0), SHOULDER = v(0.178, 0.285, 0.005), WAIST = 0.12, NECK = v(0, 0.36, 0.005); // the last two and the shoulder are measured from the waist
export const B = { hips: 0, waist: 1, chest: 2, head: 3, armR: 4, foreR: 5, wristR: 6, handR: 7, armL: 8, foreL: 9, wristL: 10, handL: 11, thighR: 12, shinR: 13, footR: 14, thighL: 15, shinL: 16, footL: 17 };
const dir = (x, y, z) => v(x, y, z).normalize();
// The body is modelled half sitting with the arms in front, half way between everything it has to do later
const rest = (() => {
  const S = v(SHOULDER.x, SHOULDER.y + WAIST, SHOULDER.z), E = S.clone().addScaledVector(dir(0.42, -0.78, -0.42), UPPER), W = E.clone().addScaledVector(dir(-0.05, -0.32, -0.9), FORE);
  const K = HIP.clone().addScaledVector(dir(0.16, -0.66, -0.68), THIGH), A = K.clone().addScaledVector(dir(0, -0.95, 0.28), SHIN);
  return { S, E, W, K, A, hand: dir(-0.05, -0.32, -0.9) };
})();

const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const T1 = v(), T2 = v(), T3 = v(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
// A bone runs along its own -y; n is the axis it bends around
const along = (from, to, n, out) => { T1.copy(from).sub(to).normalize(); T2.copy(n).addScaledVector(T1, -n.dot(T1)).normalize(); return out.setFromRotationMatrix(M1.makeBasis(T2, T1, T3.crossVectors(T2, T1))); };
// Hand or foot: u = where the fingers or toes point, d = where the palm or sole looks
const facing = (u, d, out = new THREE.Quaternion()) => { T1.copy(u).negate().normalize(); T2.copy(d).negate(); T2.addScaledVector(T1, -T2.dot(T1)).normalize(); return out.setFromRotationMatrix(M1.makeBasis(T3.crossVectors(T1, T2), T1, T2)); };

const flip = (p) => v(-p.x, p.y, p.z);
const bind = (() => {
  const list = [], put = (name, pos, q = new THREE.Quaternion()) => { list[B[name]] = { pos, q }; };
  put('hips', v()); put('waist', v(0, WAIST, 0)); put('chest', v(0, WAIST, 0)); put('head', v(0, WAIST, 0).add(NECK));
  for (const [s, k] of [['R', (p) => p.clone()], ['L', flip]]) {
    const S = k(rest.S), E = k(rest.E), W = k(rest.W), H = k(HIP), K = k(rest.K), A = k(rest.A), n = v().crossVectors(v().subVectors(E, S), v().subVectors(W, E)).normalize(), m = v().crossVectors(v().subVectors(A, H), v().subVectors(K, H)).normalize();
    n.crossVectors(v().subVectors(W, S), v().subVectors(E, S)).normalize();
    put(`arm${s}`, S, along(S, E, n, new THREE.Quaternion()));
    put(`fore${s}`, E, along(E, W, n, new THREE.Quaternion()));
    put(`wrist${s}`, E, along(E, W, n, new THREE.Quaternion()));
    put(`hand${s}`, W, facing(k(rest.hand), v(0, -1, 0)));
    put(`thigh${s}`, H, along(H, K, m, new THREE.Quaternion()));
    put(`shin${s}`, K, along(K, A, m, new THREE.Quaternion()));
    put(`foot${s}`, A, facing(v(0, 0, -1), v(0, -1, 0)));
  }
  return list;
})();

// ---------- Body ----------
const a3 = (p) => [p.x, p.y, p.z], S = a3(rest.S), E = a3(rest.E), W = a3(rest.W), K = a3(rest.K), A = a3(rest.A), H = a3(HIP);
const lerp3 = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
const armMid = lerp3(S, E, 0.55), foreFat = lerp3(E, W, 0.25), calf = lerp3(K, A, 0.28), quad = lerp3(H, K, 0.45);
calf[2] += 0.02; quad[2] -= 0.012; quad[1] += 0.006; armMid[2] -= 0.008;
const torso = (x, y, z) => {
  let d = cone(x, y, z, [0, -0.02, 0.012], [0.07, -0.025, 0.012], 0.098, 0.092);
  d = melt(d, cone(x, y, z, [0, 0.11, 0.004], [0.05, 0.11, 0.004], 0.088, 0.082), 0.09);
  d = melt(d, cone(x, y, z, [0, 0.27, 0.01], [0.062, 0.275, 0.01], 0.108, 0.1), 0.09);
  d = melt(d, cone(x, y, z, [0, 0.37, 0.008], [0.115, 0.375, 0.006], 0.082, 0.066), 0.07);
  d = melt(d, cone(x, y, z, [0, 0.455, 0.018], [0.14, 0.408, 0.012], 0.05, 0.036), 0.05); // from the neck down to the shoulder
  return melt(d, cone(x, y, z, [0.062, -0.055, 0.045], [0.062, -0.055, 0.045], 0.088, 0.088), 0.04);
};
const arm = (x, y, z) => {
  let d = cone(x, y, z, S, E, 0.05, 0.036);
  d = melt(d, cone(x, y, z, S, S, 0.061, 0.061), 0.04);
  d = melt(d, cone(x, y, z, armMid, armMid, 0.046, 0.046), 0.05);
  d = melt(d, cone(x, y, z, E, W, 0.037, 0.0265), 0.02);
  return melt(d, cone(x, y, z, foreFat, foreFat, 0.043, 0.043), 0.05);
};
const leg = (x, y, z) => {
  let d = cone(x, y, z, H, K, 0.088, 0.053);
  d = melt(d, cone(x, y, z, quad, quad, 0.08, 0.08), 0.06);
  d = melt(d, cone(x, y, z, K, A, 0.05, 0.034), 0.03);
  d = melt(d, cone(x, y, z, [K[0], K[1] + 0.01, K[2] - 0.012], [K[0], K[1] + 0.01, K[2] - 0.012], 0.047, 0.047), 0.03);
  return melt(d, cone(x, y, z, calf, calf, 0.056, 0.056), 0.06);
};
const LOW = 0.045; // the head is modelled this much too high
const neckAt = [0, WAIST + 0.33, 0.016], neckTo = [0, 0.585 - LOW, -0.012];
const neck = (x, y, z) => cone(x, y, z, neckAt, neckTo, 0.056, 0.05);
const skull = [0, 0.7, 0.002];
const face = (x, y, z) => {
  y += LOW;
  let d = egg(x, y, z, skull, [0.078, 0.094, 0.095]);
  d = melt(d, cone(x, y, z, [0, 0.668, -0.05], [0, 0.612, -0.068], 0.06, 0.034), 0.05); // jaw
  d = melt(d, cone(x, y, z, [0.034, 0.655, -0.066], [0.034, 0.655, -0.066], 0.026, 0.026), 0.03); // cheeks
  d = melt(d, cone(x, y, z, [0, 0.706, -0.088], [0.034, 0.706, -0.078], 0.012, 0.01), 0.018); // brow
  d = -melt(-d, cone(x, y, z, [0.031, 0.684, -0.106], [0.031, 0.684, -0.106], 0.0125, 0.0125), 0.014); // eye sockets
  d = melt(d, cone(x, y, z, [0, 0.692, -0.092], [0, 0.655, -0.109], 0.008, 0.0125), 0.016); // nose
  d = melt(d, cone(x, y, z, [0.009, 0.653, -0.1], [0.009, 0.653, -0.1], 0.0085, 0.0085), 0.01);
  d = melt(d, cone(x, y, z, [0, 0.632, -0.094], [0.02, 0.632, -0.084], 0.0075, 0.0045), 0.008); // lips
  return melt(d, egg(x, y, z, [0.078, 0.672, 0.008], [0.011, 0.031, 0.02]), 0.008);
};
const head = (x, y, z) => melt(face(x, y, z), neck(x, y, z), 0.035);
const spikes = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.062, x = Math.sin(a) * r, z = Math.cos(a) * r * 1.2; const b = [x, 0.79 - r * r * 5, z]; return [b, [x * 1.35 + Math.sin(i * 7) * 0.012, b[1] + 0.036 - r * 0.25, z * 1.25 - 0.012 + Math.cos(i * 5) * 0.012]]; });
const hair = (x, y, z, sx) => {
  y += LOW;
  const line = z > 0.02 ? 0.64 : z > -0.03 ? 0.64 + (0.02 - z) * 0.9 : 0.685 + (-0.03 - z) * 0.95;
  let d = Math.max(egg(x, y, z, skull, [0.0795, 0.1, 0.101]), line - y);
  d = melt(d, egg(x, y, z, [0, 0.765, -0.008], [0.066, 0.045, 0.087]), 0.012);
  for (const [a, b] of spikes) d = melt(d, cone(sx, y, z, a, b, 0.017, 0.005), 0.012);
  return d;
};

// Clothes: a bit larger than the body, cut open where the arms, legs and neck come out
const wrinkle = (x, y, z) => 0.0035 * Math.sin(y * 62 + Math.sin(x * 34) * 1.6 + z * 14) * clamp((0.3 - y) * 6, 0, 1);
const armhole = (x, y, z) => cone(x, y, z, [S[0] + 0.022, S[1] + 0.012, S[2]], [S[0] + 0.03, S[1] - 0.05, S[2] - 0.006], 0.069, 0.062);
const collar = (x, y, z) => cone(x, y, z, [0, 0.475, -0.01], [0, 0.53, -0.09], 0.074, 0.09);
const jersey = (x, y, z) => {
  let d = torso(x, y, z) - 0.013 - 0.012 * clamp((0.14 - y) * 6, 0, 1) + wrinkle(x, y, z);
  d = trimOff(d, -0.055 - y); // hem
  return trimOff(trimOff(d, -armhole(x, y, z)), -collar(x, y, z));
};
const shortsEnd = 0.8, thighDir = lerp3(K, H, 0).map((q, i) => (q - H[i]) / THIGH);
const shorts = (x, y, z) => {
  const t = (x - H[0]) * thighDir[0] + (y - H[1]) * thighDir[1] + (z - H[2]) * thighDir[2];
  let d = Math.max(torso(x, y, z) - 0.011, y - 0.06);
  d = melt(d, cone(x, y, z, H, K, 0.104, 0.098), 0.04) + 0.004 * Math.sin(t * 48 + x * 25) * clamp(t * 5, 0, 1);
  return trimOff(d, t - THIGH * shortsEnd);
};
const hollow = (x, y, z) => Math.min(torso(x, y, z), arm(x, y, z), leg(x, y, z));

// Fingers round a grip. l = toward the thumb, u = along the hand, d = out of the palm
export const GRIP = v(0, -0.082, -0.036); // middle of the fist, in the hand's own space
const fist = (l, u, d) => {
  let q = cone(l, u, d, [0.012, 0.02, 0], [0.018, 0.078, 0.002], 0.021, 0.0165);
  q = melt(q, cone(l, u, d, [-0.012, 0.02, 0], [-0.022, 0.074, 0.002], 0.02, 0.015), 0.014);
  q = melt(q, cone(l, u, d, [0, -0.03, 0], [0, 0.015, 0], 0.026, 0.0235), 0.02);
  for (let i = 0; i < 4; i++) {
    const x = 0.0315 - i * 0.02, s = [1, 1.06, 1, 0.86][i], r = 0.0096 * (0.9 + s * 0.1);
    q = Math.min(q, melt(cone(l, u, d, [x, 0.078, 0], [x, 0.083 + 0.032 * s, 0.016], r * 1.08, r), melt(cone(l, u, d, [x, 0.083 + 0.032 * s, 0.016], [x, 0.108 * s, 0.05], r, r * 0.95), cone(l, u, d, [x, 0.108 * s, 0.05], [x, 0.08, 0.058], r * 0.95, r * 0.85), 0.004), 0.006));
  }
  const thumb = melt(cone(l, u, d, [0.024, 0.022, 0.008], [0.045, 0.055, 0.026], 0.016, 0.0125), cone(l, u, d, [0.045, 0.055, 0.026], [0.035, 0.083, 0.052], 0.012, 0.0095), 0.008);
  return melt(q, thumb, 0.012);
};

// Foot, from the ankle: x > 0 = outside
const foot = (x, y, z) => {
  let d = cone(x, y, z, [0, 0.07, 0.003], [0, -0.02, 0.006], 0.035, 0.035);
  d = melt(d, cone(x, y, z, [0, -0.046, 0.036], [0, -0.046, 0.036], 0.034, 0.034), 0.03);
  d = melt(d, cone(x, y, z, [0, -0.028, -0.01], [-0.004, -0.058, -0.105], 0.034, 0.026), 0.03);
  d = melt(d, cone(x, y, z, [-0.024, -0.062, -0.112], [0.028, -0.066, -0.098], 0.021, 0.016), 0.02);
  d = Math.min(d, cone(x, y, z, [-0.027, -0.066, -0.125], [-0.029, -0.069, -0.165], 0.016, 0.0125));
  for (let i = 0; i < 4; i++) d = Math.min(d, cone(x, y, z, [-0.006 + i * 0.0125, -0.066, -0.12 + i * 0.006], [-0.006 + i * 0.0135, -0.071, -0.165 + i * 0.0085], 0.0098, 0.0082));
  return Math.max(d, -0.083 - y);
};
const slab = (x, y, z, grow, lo, hi) => Math.max(cone(x, 0, z, [0.001, 0, 0.034], [0.001, 0, -0.118], 0.04 + grow, 0.05 + grow), y - hi, lo - y);
const slipper = (x, y, z) => {
  const strap = (s) => Math.min(cone(x, y, z, [-0.013, -0.078, -0.138], [-0.004 + s * 0.026, -0.03, -0.092], 0.0075, 0.009), cone(x, y, z, [-0.004 + s * 0.026, -0.03, -0.092], [s * 0.044, -0.08, -0.022], 0.009, 0.008));
  return Math.min(slab(x, y, z, 0, -0.103, -0.083), strap(-1), strap(1));
};
const shoe = (lv) => (x, y, z) => {
  let d = foot(x, y, z) - 0.013;
  d = melt(d, cone(x, y, z, [-0.006, -0.054, -0.13], [0.008, -0.056, -0.12], 0.038, 0.036), 0.03);
  if (lv > 1) d = melt(d, cone(x, y, z, [0, 0.14, 0.012], [0, 0, 0.006], 0.062, 0.052), 0.03);
  return Math.min(Math.max(d, y - (lv > 1 ? 0.15 : 0.03)), slab(x, y, z, 0.006, -0.105, -0.078));
};

const limbs = bind.map((b, i) => {
  const names = Object.keys(B), n = names[i], s = n.endsWith('L') ? -1 : 1, m = (p) => [p[0] * s, p[1], p[2]];
  const mid = lerp3(E, W, 0.5);
  if (n === 'hips') return { a: [-0.05, -0.03, 0.01], b: [0.05, -0.03, 0.01], r: 0.1 };
  if (n === 'waist') return { a: [-0.045, 0.11, 0], b: [0.045, 0.11, 0], r: 0.088 };
  if (n === 'chest') return { a: [0, 0.24, 0.01], b: [0, 0.4, 0.01], r: 0.15 };
  if (n === 'head') return { a: [0, 0.55, 0], b: [0, 0.65, 0], r: 0.07 };
  if (n.startsWith('arm')) return { a: m(S), b: m(E), r: 0.055, r2: 0.037 };
  if (n.startsWith('fore')) return { a: m(E), b: m(mid), r: 0.042, r2: 0.036 };
  if (n.startsWith('wrist')) return { a: m(mid), b: m(W), r: 0.036, r2: 0.027 };
  if (n.startsWith('hand')) return { a: m(W), b: m([W[0], W[1] - 0.03, W[2] - 0.08]), r: 0.028 };
  if (n.startsWith('thigh')) return { a: m(H), b: m(K), r: 0.095, r2: 0.055 };
  if (n.startsWith('shin')) return { a: m(K), b: m(A), r: 0.052, r2: 0.034 };
  return { a: m(A), b: m([A[0], A[1] - 0.05, A[2] - 0.12]), r: 0.035 };
});

let rough = 1; // 1 = to look at, more = the simple body for shadow and reflection
const tile = (f, box, h, ...rest) => nets(f, box, Math.min(0.026, h * rough), ...rest);
const cache = {};
const memo = (key, make) => (cache[key + rough] ||= make());
const LEATHER = [0.52, 0], CLOTH = [0.9, 0], RUBBER = [0.8, 0], HAIR = [0.6, 0.05];
const inBone = (n) => new THREE.Matrix4().compose(bind[n].pos, bind[n].q, new V3(1, 1, 1));

function bodyParts() {
  return memo('body', () => {
    const ab = Math.abs, torsoB = [B.hips, B.waist, B.chest, B.armR, B.armL], out = [];
    const legsB = [B.thighR, B.shinR, B.footR, B.thighL, B.shinL, B.footL];
    // Arms and legs of skin; the trunk itself is hidden by the clothes
    out.push(weigh(tile((x, y, z) => arm(ab(x), y, z), [0.09, W[1] - 0.05, W[2] - 0.02, 0.36, 0.5, 0.09], 0.0155, () => SKIN, LEATHER, (x, y, z) => hollow(ab(x), y, z)), limbs, [B.chest, B.armR, B.foreR, B.wristR]));
    out.push(weigh(tile((x, y, z) => arm(ab(x), y, z), [-0.36, W[1] - 0.05, W[2] - 0.02, -0.09, 0.5, 0.09], 0.0155, () => SKIN, LEATHER, (x, y, z) => hollow(ab(x), y, z)), limbs, [B.chest, B.armL, B.foreL, B.wristL]));
    out.push(weigh(tile((x, y, z) => Math.max(leg(ab(x), y, z), y + 0.13), [-0.27, A[1] - 0.04, -0.4, 0.27, -0.1, 0.02], 0.0165, () => SKIN, LEATHER), limbs, legsB));
    out.push(weigh(tile((x, y, z) => Math.max(torso(ab(x), y, z), 0.33 - y), [-0.2, 0.31, -0.12, 0.2, 0.52, 0.13], 0.0135, () => SKIN, LEATHER, (x, y, z) => Math.min(torso(ab(x), y, z), neck(x, y, z))), limbs, [B.chest, B.head, B.armR, B.armL]));
    out.push(weigh(tile((x, y, z) => Math.max(head(ab(x), y, z), 0.43 - y), [-0.1, 0.42, -0.13, 0.1, 0.77, 0.12], 0.0095, (x, y, z) => [SKIN, '#84463a', z > -0.07 ? 1 : egg(x, y + LOW, z, [0, 0.6315, z], [0.026, 0.0075, 1])], LEATHER), limbs, [B.chest, B.head]));
    const trim = (x, y, z) => [JERSEY, SHORTS, Math.min(armhole(x, y, z) - 0.013, collar(x, y, z) - 0.013, y + 0.034, x < 0.09 ? 1 : ab(z - 0.008) - 0.02)];
    out.push(weigh(tile((x, y, z) => jersey(ab(x), y, z), [-0.24, -0.08, -0.15, 0.24, 0.48, 0.17], 0.0145, (x, y, z) => trim(ab(x), y, z), CLOTH, (x, y, z) => Math.min(jersey(ab(x), y, z), arm(ab(x), y, z), shorts(ab(x), y, z), neck(x, y, z))), limbs, torsoB, 0.03));
    const stripe = (x, y, z) => { const t = (x - H[0]) * thighDir[0] + (y - H[1]) * thighDir[1] + (z - H[2]) * thighDir[2], q = (z - H[2] - thighDir[2] * t) - (y - H[1] - thighDir[1] * t); return [SHORTS, JERSEY, Math.min(THIGH * (shortsEnd - 0.05) - t, x < 0.12 + t * 0.12 ? 1 : ab(q) - 0.024)]; };
    out.push(weigh(tile((x, y, z) => shorts(ab(x), y, z), [-0.29, -0.42, -0.4, 0.29, 0.08, 0.17], 0.0155, (x, y, z) => stripe(ab(x), y, z), CLOTH), limbs, [B.hips, B.waist, B.thighR, B.thighL], 0.035));
    // Hands: modelled once around a grip and put on both wrists
    for (const [s, n] of [[1, B.handR], [-1, B.handL]]) {
      // The hand's own space: fingers along -y, palm toward -z, thumb on the left of the right hand
      const g = tile((x, y, z) => fist(x * s, -y, -z), [-0.07, -0.145, -0.085, 0.07, 0.035, 0.035], 0.0076, () => SKIN, LEATHER);
      out.push(pin(g.applyMatrix4(inBone(n)), n));
    }
    return mergeGeometries(out);
  });
}
function feetParts(lv) {
  return memo(`feet${lv}`, () => {
    const out = [];
    for (const [s, n] of [[1, B.footR], [-1, B.footL]]) {
      const at = bind[n].pos, box = [-0.085, -0.112, -0.2, 0.085, lv > 1 ? 0.17 : 0.09, 0.095], put = (f, h, paint, fin) => { const g = tile((x, y, z) => f(x * s, y, z), box, h, paint, fin); return pin(g.translate(at.x, at.y, at.z), n); };
      if (!lv) out.push(put(foot, 0.0078, () => SKIN, LEATHER), put(slipper, 0.0085, (x, y, z) => ['#13a0c4', '#f4f1e8', Math.max(-0.0875 - y, y + 0.076)], RUBBER));
      else {
        const top = ['', '#d92a1c', '#7a4a24', '#22252c'][lv], sole = ['', '#f4f1e8', '#2b1a10', '#0e0f12'][lv];
        out.push(put(shoe(lv), 0.009, (x, y, z) => (y < -0.079 ? sole : lv === 1 && z < -0.03 && z > -0.1 && Math.abs(x) < 0.02 && Math.sin(z * 420) > 0 ? '#fff' : lv === 1 && Math.abs(z + 0.045) < 0.014 ? '#fff' : lv === 3 && z < -0.115 ? '#c9ced6' : lv === 2 && y > 0.125 ? '#4a2b14' : top), lv === 3 ? [0.4, 0.3] : [0.6, 0]));
      }
    }
    return mergeGeometries(out);
  });
}
function headParts(lv, gear) {
  return memo(`head${lv}`, () => {
    const out = [];
    const eye = (s) => { for (const [r, c, z] of [[0.0145, '#f3efe6', -0.0845], [0.0078, '#1d100a', -0.0925]]) { const g = new THREE.SphereGeometry(r, 12, 9).toNonIndexed(); g.translate(s * 0.031, 0.684 - LOW, z); out.push(pin(dye(g, c, [0.15, 0]), B.head)); } };
    if (lv < 3) { eye(1); eye(-1); out.push(pin(tile((x, y, z) => cone(Math.abs(x), y + LOW, z, [0.014, 0.7065, -0.1065], [0.05, 0.709, -0.0885], 0.0062, 0.0045), [-0.06, 0.645, -0.115, 0.06, 0.68, -0.07], 0.004, () => INK, HAIR), B.head)); }
    if (lv < 2) {
      const cut = (x, y, z) => hair(Math.abs(x), y, z, x);
      // Shaved at the sides, long on top
      const side = new THREE.Color(INK).lerp(new THREE.Color(SKIN), 0.3), c = new THREE.Color();
      out.push(pin(tile(lv ? (x, y, z) => Math.max(cut(x, y, z), y - 0.765 + LOW) : cut, [-0.1, 0.57, -0.13, 0.1, 0.82, 0.125], 0.009, (x, y) => c.set(INK).lerp(side, clamp((0.735 - LOW - y) * 14, 0, 1)), HAIR), B.head));
    }
    if (gear) { const g = gear.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.705 - LOW - 1.67, 0.012)); out.push(pin(g, B.head)); }
    return mergeGeometries(out);
  });
}
const dye = (g, color, fin) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3), f = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { c.toArray(col, i * 3); f.set(fin, i * 2); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('finish', new THREE.BufferAttribute(f, 2));
  return g;
};
// The name and number lie on the back like a print: a grid pushed onto the cloth
function print() {
  return memo('print', () => {
    const w = 0.27, h = 0.27, y0 = 0.225, g = new THREE.PlaneGeometry(w, h, 16, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + y0;
      let z = 0.22;
      for (let k = 0; k < 24; k++) z -= Math.max(-0.02, jersey(Math.abs(x), y, z) * 0.8);
      p.setXYZ(i, x, y, z + 0.0035);
    }
    g.computeVertexNormals();
    return weigh(g, limbs, [B.hips, B.waist, B.chest, B.armR, B.armL], 0.03);
  });
}

// The same body as one stiff piece, for people on other bikes. shirt = [top, shorts]
export function statue(look, gear, fit, shirt, coarse) {
  const was = rough;
  rough = coarse ? 3 : 2;
  const g = mergeGeometries([bodyParts(), feetParts(look.feet), headParts(look.head, gear)]).toNonIndexed();
  rough = was;
  const r = Object.create(Rider.prototype);
  r.bones = bind.map((b) => ({ position: b.pos.clone(), quaternion: b.q.clone() }));
  Object.assign(r, { guns: {}, gunHand: 1, handAge: 9, s: springs(), time: 0, throwAge: 9, aimDir: dir(0, 0, -1), joints: Object.fromEntries(LINKS.map((n) => [n, v()])), muzzleAt: v(), fistR: v() });
  for (let i = 0; i < 30; i++) r.pose({ shotAge: 9, gun: 'pistol', fit }, 0.05);
  const one = v(1, 1, 1), M = r.bones.map((b, i) => new THREE.Matrix4().compose(b.position, b.quaternion, one).multiply(inBone(i).invert()));
  const at = g.attributes, n = at.position.count, p = v(), q = v(), N = v(), a = v(), b = v(), col = new Float32Array(n * 3), c = new THREE.Color(), swap = [[JERSEY, shirt[0]], [SHORTS, shirt[1]]].map(([x, y]) => [new THREE.Color(x), new THREE.Color(y)]);
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(at.position, i); N.fromBufferAttribute(at.normal, i); a.set(0, 0, 0); b.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const w = at.skinWeight.getComponent(i, k); if (!w) continue; const m = M[at.skinIndex.getComponent(i, k)]; a.addScaledVector(q.copy(p).applyMatrix4(m), w); b.addScaledVector(q.copy(N).transformDirection(m), w); }
    at.position.setXYZ(i, a.x, a.y, a.z); b.normalize(); at.normal.setXYZ(i, b.x, b.y, b.z);
    if (at.trim && at.trim.getW(i) < 0) c.setRGB(at.trim.getX(i), at.trim.getY(i), at.trim.getZ(i)); else c.fromBufferAttribute(at.color, i);
    for (const [x, y] of swap) if (Math.abs(c.r - x.r) + Math.abs(c.g - x.g) + Math.abs(c.b - x.b) < 0.02) c.copy(y);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(at)) if (!['position', 'normal', 'color', 'finish'].includes(k)) g.deleteAttribute(k);
  return g;
}

const noDraw = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
class Skin extends THREE.SkinnedMesh {
  // The bones already stand in the world, so the mesh itself stays at the origin; the reflection is the same body upside down
  constructor(geo, mat, side = 1) { super(geo, mat); this.side = side; this.frustumCulled = false; }
  updateMatrixWorld() { this.matrixWorld.makeScale(1, this.side, 1); this.bindMatrixInverse.identity(); }
}

// ---------- Movement ----------
// A value on a spring: quick to follow, a little overshoot
class Spring {
  constructor(x = 0, k = 180, c = 20) { this.x = x; this.v = 0; this.k = k; this.c = c; }
  to(goal, dt) { for (let n = Math.ceil(dt / 0.009), h = dt / n; n-- > 0;) { this.v += ((goal - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const LINKS = 'hipR hipL shR shL neck head elR elL haR haL knR knL anR anL'.split(' ');
const THICK = { hipR: 0.1, hipL: 0.1, shR: 0.07, shL: 0.07, neck: 0.09, head: 0.1, elR: 0.05, elL: 0.05, haR: 0.04, haL: 0.04, knR: 0.06, knL: 0.06, anR: 0.09, anL: 0.09 };

const springs = () => ({ draw: new Spring(0, 700, 48), drawL: new Spring(0, 700, 48), kickBack: new Spring(0, 520, 26), shove: new Spring(0, 150, 15), brace: new Spring(0, 120, 20), pitch: new Spring(0, 90, 13), side: new Spring(0, 70, 12), rise: new Spring(0, 110, 13), turn: new Spring(0, 120, 17), look: new Spring(0, 90, 15), nod: new Spring(0, 120, 16), foot: new Spring(1, 60, 14), hands: new Spring(0, 60, 11), throwing: new Spring(0, 200, 24) });

export class Rider {
  constructor(look, gear, guns) {
    const whole = () => mergeGeometries([bodyParts(), feetParts(look.feet), headParts(look.head, gear?.clone())]), geo = whole();
    rough = 2;
    const simple = whole();
    rough = 1;
    this.root = new THREE.Group();
    this.bones = bind.map((b) => { const o = new THREE.Bone(); o.position.copy(b.pos); o.quaternion.copy(b.q); return o; });
    this.root.add(...this.bones);
    this.skeleton = new THREE.Skeleton(this.bones, bind.map((_, i) => inBone(i).invert()));
    const I = new THREE.Matrix4(), make = (g, m, side) => { const s = new Skin(g, m, side); s.bind(this.skeleton, I); return s; };
    this.body = make(geo, surface);
    this.body.receiveShadow = true;
    this.shade = make(simple, noDraw);
    this.shade.castShadow = true;
    this.logo = make(print(), jerseyPrint());
    this.logo.receiveShadow = true;
    this.mirror = make(simple, surface.mirror, -1);
    this.mirror.layers.set(1);
    this.root.add(this.body, this.shade, this.logo, this.mirror);
    this.guns = guns;
    for (const k in guns) { guns[k].visible = false; this.root.add(guns[k]); }
    this.gunHand = 1; // 1 = right, -1 = left: whatever is on the left or behind it is shot with the left hand
    this.handAge = 9;
    this.s = springs();
    this.time = Math.random() * 9;
    this.throwAge = 9;
    this.aimDir = dir(0, 0, -1);
    this.joints = Object.fromEntries(LINKS.map((n) => [n, v()]));
    this.muzzleAt = v(); this.fistR = v();
    this.fall = null;
  }
  dispose() { this.body.geometry.dispose(); this.shade.geometry.dispose(); this.skeleton.dispose(); }

  set(n, pos, q) { this.bones[n].position.copy(pos); this.bones[n].quaternion.copy(q); }
  // Bend an arm or leg so that it ends at goal; the elbow or knee goes toward pole
  reach(first, second, from, goal, l1, l2, pole, mid, end) {
    const d = v().subVectors(goal, from), far = clamp(d.length(), 0.12, (l1 + l2) * 0.997), u = d.normalize(), a = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const side = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), n = v().crossVectors(u, side);
    mid.copy(from).addScaledVector(u, a).addScaledVector(side, h);
    end.copy(from).addScaledVector(u, far);
    this.set(first, from, along(from, mid, n, Q1));
    this.set(second, mid, along(mid, end, n, Q1));
    return n;
  }
  wrist(s, el, hand, q) { // half of the hand's turn happens in the forearm
    const f = this.bones[B[`fore${s}`]].quaternion, rel = Q1.copy(f).invert().multiply(q), was = Q2.copy(bind[B[`fore${s}`]].q).invert().multiply(bind[B[`hand${s}`]].q);
    rel.multiply(was.invert());
    let a = 2 * Math.atan2(rel.y, rel.w);
    if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2;
    this.set(B[`wrist${s}`], el, new THREE.Quaternion().setFromAxisAngle(UP, clamp(a, -2.2, 2.2) * 0.55).premultiply(f));
    this.set(B[`hand${s}`], hand, q);
  }

  // o: { lean, accel, vx, wheel, air, flip, still (standing at a light), hands (up, arrested), shotAge, gun, aim (point in the bike's space), kickAge, kickSide, kickAt, fit (from bikes.js) }
  pose(o, dt) {
    const s = this.s, t = (this.time += dt), J = this.joints;
    this.throwAge += dt;
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    const aiming = o.shotAge < 0.85, ready = aiming;
    const toss = this.throwAge < 0.5;
    const kick = s.kickBack.to(0, dt), shove = s.shove.to(0, dt), brace = s.brace.to(ready ? 1 : 0, dt); // the gun jumps, the body gives way, the rider leans into it
    // Kick: knee up, leg out, back to the peg
    const ka = o.kickAge ?? 9, side = o.kickSide || 1, up = ease(ka / 0.055) * (1 - ease((ka - 0.25) / 0.17)), out = ka < 0.05 ? 0 : (1 - (1 - clamp((ka - 0.045) / 0.075, 0, 1)) ** 3) * (1 - ease((ka - 0.19) / 0.12));
    const hum = Math.sin(t * 27) * 0.0016 * (o.still ? 0 : 1), breath = Math.sin(t * 1.9) * 0.006;
    const air = o.air ? 1 : 0, tuck = o.flip ? 1 : 0, foot = s.foot.to(o.still ? 0 : 1, dt), hands = s.hands.to(o.hands ? 1 : 0, dt);
    const rise = s.rise.to(air * 0.15 - tuck * 0.1, dt), pitch = s.pitch.to(clamp(-(o.accel || 0) * 0.012, -0.2, 0.22) - (o.wheel || 0) * 0.28 + air * 0.24 + tuck * 0.22 - hands * 0.22, dt);
    const sway = s.side.to(clamp((o.vx || 0) * 0.011, -0.12, 0.12) + (o.hang || 0) * 0.17, dt), hung = Math.abs(o.hang || 0); // hanging off the inside of the bike in a bend
    // Where to turn: at the target, or a little into the bend
    const aim = v().copy(o.aim || T1.set(0, 1.2, -20)).sub(T2.set(0, 1.3, 0.1)), yaw = Math.atan2(aim.x, -aim.z), back = Math.abs(yaw) > 1.9;
    // Each side has its own hand, so the gun never crosses the body. It does not change hands in a hurry.
    this.handAge += dt;
    if (ready && (this.handAge > 0.45 || !this.wasReady) && (this.gunHand > 0 ? yaw < -0.22 && yaw > -3.04 : yaw > 0.06 || yaw < -3.04)) { this.gunHand *= -1; this.handAge = 0; }
    if (!this.wasReady && ready) this.aimDir.copy(T1.copy(aim).normalize());
    this.wasReady = ready;
    const hand = this.gunHand, drawn = { R: clamp(s.draw.to(ready && hand > 0 ? 1 : 0, dt), 0, 1.05), L: clamp(s.drawL.to(ready && hand < 0 ? 1 : 0, dt), 0, 1.05) }, draw = hand > 0 ? drawn.R : drawn.L;
    const twist = s.turn.to(ready && !toss ? (back ? hand * 1.2 : clamp(yaw * 0.72 + hand * -0.5 * Math.max(0, Math.cos(yaw)), -1.2, 1.2)) : toss ? (this.throwAge < 0.13 ? 0.7 : -0.45) : up * side * -0.25, dt);
    const gaze = s.look.to(aiming ? (back ? hand * 1.35 : clamp(yaw, -1.35, 1.35)) : up > 0.2 ? side * 1.05 : hands > 0.4 ? Math.sin(t * 1.3) * 0.5 : o.still ? Math.sin(t * 0.55) * 0.5 + Math.sin(t * 1.27) * 0.25 : clamp((o.vx || 0) * 0.04, -0.5, 0.5), dt);

    const fit = o.fit || FIT.moto, F = (this.fit ||= [...fit.hips, ...fit.bar, ...fit.peg, fit.bend]), f8 = Math.min(1, dt * 14); // the seat of the bike under the rider
    [...fit.hips, ...fit.bar, ...fit.peg, fit.bend].forEach((q, i) => { F[i] += (q - F[i]) * f8; });
    const bend = F[8] * (1 - hands);
    const hips = v(sway + up * side * -0.075 - brace * hand * 0.05, F[0] - hung * 0.05 + rise + hum * 2 + up * 0.035 - brace * 0.01, F[1] - air * 0.03);
    const hq = new THREE.Quaternion().setFromEuler(e.set(-0.1 + bend * 0.45 - pitch * 0.35, -twist * 0.2 - up * side * 0.18, -sway * 0.6 + up * side * 0.3, 'YXZ'));
    const cq = new THREE.Quaternion().setFromEuler(e.set(-0.33 + bend - pitch + breath + up * 0.12 - brace * 0.3 + shove * 0.7, -twist - hand * shove * 0.55, -(o.lean || 0) * 0.28 - sway * 0.9 + up * side * 0.46 + brace * hand * 0.17, 'YXZ'));
    const wq = hq.clone().slerp(cq, 0.45);
    const waist = v(0, WAIST, 0).applyQuaternion(hq).add(hips), neckP = NECK.clone().applyQuaternion(cq).add(waist);
    this.set(B.hips, hips, hq); this.set(B.waist, waist, wq); this.set(B.chest, waist, cq);
    // The head stays level while the bike leans
    const nod = s.nod.to(-0.05 + kick * 0.6 + tuck * -0.35 + pitch * -0.35 - brace * 0.1, dt);
    const headQ = q.setFromEuler(e.set(nod, -gaze, -(o.lean || 0) * 0.62 + Math.sin(t * 2.3) * 0.012 - brace * hand * 0.13, 'YXZ')).clone();
    this.set(B.head, neckP, headQ);
    J.neck.copy(neckP); J.head.set(0, 0.18, -0.01).applyQuaternion(headQ).add(neckP);

    // Arms
    if (this.aimDir.dot(T2.copy(aim).normalize()) < 0.2) this.aimDir.x += hand * dt * 14; // swing the gun round the outside, not through the body
    const dirAim = this.aimDir.lerp(aim.normalize(), Math.min(1, dt * 26)).normalize();
    for (const [n, k] of [['R', 1], ['L', -1]]) {
      const from = SHOULDER.clone(); from.x *= k; from.applyQuaternion(cq).add(waist);
      const bar = v(k * F[2], F[3], F[4]), palm = v(0, -1, 0.25).normalize(), u = dir(-k * 0.12, 0.05 - 0.2, -1);
      let grip = bar, pole = v(k * 0.75, -0.72, 0.3 + air * 0.4);
      if (drawn[n] > 0.01 || (k > 0 && toss)) {
        const f = ease(drawn[n]), heavy = o.gun === 'bazooka' || o.gun === 'rocket';
        if (toss && k > 0) { // overarm throw
          const a = this.throwAge, w = ease(a / 0.13), g = ease((a - 0.13) / 0.12), b = ease((a - 0.32) / 0.18);
          const wind = v(0.3, 0.16, 0.3).applyQuaternion(cq).add(from), go = v(0.02, 0.1, -0.5).applyQuaternion(cq).add(from);
          grip = bar.clone().lerp(wind, w).lerp(go, g).lerp(bar, b);
          grip.y += Math.sin(g * Math.PI) * 0.22;
          u.lerp(dir(0, 1, 0.2), w * (1 - g)).normalize(); palm.lerp(dir(0, -0.4, -1), w * (1 - g)).normalize();
          pole.set(1, 0.1, 0.5);
        } else {
          const line = dirAim.clone(); if (back) line.x = k * Math.max(0.42, k * line.x); // past the hip, not through it
          line.normalize();
          // The arm goes out to the side as well, so that arm and gun are seen beside the body from behind
          const arm = line.clone().addScaledVector(T1.set(k, -0.42, 0), Math.max(0, 0.6 * -line.z) + 0.05).normalize();
          if (o.eyes) arm.set(k * 0.12 + line.x * 0.3, -0.2, -1).normalize(); // in sight, whatever it points at
          line.addScaledVector(UP, kick * (heavy ? 0.3 : 1.1)).normalize();
          arm.addScaledVector(UP, kick * 0.7).normalize();
          const right = v().crossVectors(line, UP).normalize();
          const target = heavy ? from.clone().addScaledVector(line, 0.27 - kick * 0.12).addScaledVector(right, 0.1 * k).addScaledVector(UP, -0.06) : from.clone().addScaledVector(arm, (o.gun === 'smg' ? 0.56 : 0.608) - Math.max(0, kick) * 0.35).addScaledVector(UP, 0.03);
          grip = bar.clone().lerp(target, f);
          grip.addScaledVector(v(0.2 * k, 0.02, 0.05), Math.sin(f * Math.PI) * 0.5); // out and round the mirror
          u.lerp(line, f).normalize(); palm.lerp(right.clone().multiplyScalar(-k), f).normalize();
          pole.lerp(v(0.35 * k, -1, 0.15), f);
        }
      }
      if (hands > 0.01) { const h = v(k * 0.33, 0.33 + Math.sin(t * 3 + k) * 0.015, -0.12).applyQuaternion(cq).add(from); grip = grip.clone().lerp(h, ease(hands)); u.lerp(dir(k * 0.15, 1, 0), ease(hands)).normalize(); palm.lerp(v(0, 0, -1), ease(hands)).normalize(); pole.lerp(v(k, -0.4, 0), ease(hands)); }
      const hq2 = facing(u, palm), wristGoal = grip.clone().sub(GRIP.clone().applyQuaternion(hq2)), el = J[`el${n}`], ha = J[`ha${n}`];
      this.reach(B[`arm${n}`], B[`fore${n}`], from, wristGoal, UPPER, FORE, pole, el, ha);
      this.wrist(n, el, ha, hq2);
      J[`sh${n}`].copy(from);
      if (k === hand) this.fistR.copy(GRIP).applyQuaternion(hq2).add(ha), (this.handQ = hq2);
    }

    // Legs
    for (const [n, k] of [['R', 1], ['L', -1]]) {
      const from = HIP.clone(); from.x *= k; from.applyQuaternion(hq).add(hips);
      const goal = v(k * F[5], F[6], F[7]), toes = dir(k * 0.16, -0.05 - air * 0.25, -1), sole = v(0, -1, 0), pole = v(k * 0.34, 0.25, -1);
      if (k < 0 && foot < 0.99) { const f = ease(1 - foot); goal.lerp(v(-0.3, 0.108, -0.04), f); goal.y += Math.sin(f * Math.PI) * 0.06; toes.set(-0.25, 0, -1).normalize(); pole.lerp(v(-0.2, 0, -1), f); } // the left foot holds the bike at the light
      if (o.drag && o.dragAt && k === Math.sign(o.drag)) { // the inside foot is off the peg, slipper on the road
        const f = ease(Math.abs(o.drag)); goal.lerp(o.dragAt, f); goal.y += Math.sin(f * Math.PI) * 0.05;
        toes.lerp(dir(k * 0.35, 0.1, -1), f).normalize(); sole.lerp(o.down, f).normalize(); pole.lerp(v(k * 1.1, 0.75, -0.75), f);
      }
      if (tuck) { goal.y += 0.05; }
      if (k === side && up > 0.01) {
        const at = o.kickAt || T1.set(side * 1.2, 0.85, 0), way = v().subVectors(at, from); way.y = clamp(way.y, -0.18, 0.12); way.z = clamp(way.z, -0.75, 0.45); way.x = side * Math.max(0.8, Math.abs(way.x)); way.normalize();
        const cocked = v(k * 0.27, 0.86, -0.2), far = from.clone().addScaledVector(way, 0.835);
        goal.lerp(cocked, up).lerp(far, out * up);
        const c = Math.max(up * 0.55, out);
        sole.lerp(way, c).normalize(); toes.lerp(dir(way.x * -0.15, 0.95, -0.55), c).normalize();
        pole.lerp(v(side * 0.45, 0.9, -0.9), up);
      }
      const fq = facing(toes, sole), kn = J[`kn${n}`], an = J[`an${n}`];
      this.reach(B[`thigh${n}`], B[`shin${n}`], from, goal, THIGH, SHIN, pole, kn, an);
      this.set(B[`foot${n}`], an, fq);
      J[`hip${n}`].copy(from);
    }

    // The gun: in the hand when it is needed, on the back otherwise
    for (const k in this.guns) {
      const g = this.guns[k], held = draw > 0.12 && !toss;
      g.visible = k === o.gun && (held || k !== 'pistol') && !o.still;
      if (!g.visible) continue;
      g.scale.setScalar(held || k === 'smg' ? 1 : 0.68); // slung on the back it must not hide the rider
      if (held) {
        const f = v(0, -1, 0).applyQuaternion(this.handQ), palm = v(0, 0, -1).applyQuaternion(this.handQ), top = v().crossVectors(f, palm).multiplyScalar(hand);
        g.quaternion.copy(basis(v().crossVectors(f, top), top, f.clone().negate()));
        g.position.copy(this.fistR).addScaledVector(top, 0.012);
      } else { g.quaternion.setFromEuler(e.set(0, 1.45, 0.85, 'ZYX')).premultiply(cq); g.position.set(-0.03, 0.13, k === 'smg' ? 0.15 : 0.12).applyQuaternion(cq).add(waist); }
    }
    const gun = this.guns[o.gun];
    if (gun) this.muzzleAt.set(0, 0.09, { pistol: -0.27, smg: -0.52, bazooka: -0.82, rocket: -0.62 }[o.gun]).applyQuaternion(gun.quaternion).add(gun.position);
  }
  recoil(gun) { this.s.kickBack.v += { pistol: 11, smg: 4.2 + Math.random() * 2, bazooka: 13, rocket: 9 }[gun] || 5; this.s.shove.v += { pistol: 2.2, smg: 0.9, bazooka: 7, rocket: 4.5 }[gun] || 1; }

  // ---------- Falling ----------
  // The joints become loose points held together by sticks
  letGo(matrix, vel, spin) {
    const pts = {}, J = this.joints;
    for (const n of LINKS) { const p = J[n].clone().applyMatrix4(matrix); pts[n] = { p, o: null }; }
    const mid = pts.hipR.p.clone().lerp(pts.shL.p, 0.5);
    for (const n of LINKS) { const a = pts[n], w = v().subVectors(a.p, mid), s = v().crossVectors(spin, w).add(vel); s.x += (Math.random() - 0.5) * 2; s.y += Math.random(); s.z += (Math.random() - 0.5) * 2; a.s = s; }
    const L = (a, b, l) => ({ a: pts[a], b: pts[b], l: l ?? J[a].distanceTo(J[b]) }), sticks = [], core = ['hipR', 'hipL', 'shR', 'shL', 'neck'];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) sticks.push(L(core[i], core[j]));
    sticks.push(L('neck', 'head'));
    for (const n of 'RL') sticks.push(L(`sh${n}`, `el${n}`, UPPER), L(`el${n}`, `ha${n}`, FORE), L(`hip${n}`, `kn${n}`, THIGH), L(`kn${n}`, `an${n}`, SHIN));
    const least = (a, b, l) => ({ a: pts[a], b: pts[b], l, min: true });
    sticks.push(least('head', 'shR', 0.24), least('head', 'shL', 0.24), least('knR', 'knL', 0.14), least('anR', 'anL', 0.12), least('hipR', 'anR', 0.36), least('hipL', 'anL', 0.36), least('shR', 'haR', 0.2), least('shL', 'haL', 0.2), least('knR', 'shR', 0.28), least('knL', 'shL', 0.28), least('elR', 'hipR', 0.16), least('elL', 'hipL', 0.16));
    this.fall = { pts, sticks, acc: 0 };
    for (const k in this.guns) this.guns[k].visible = false;
  }
  tumble(dt) {
    const f = this.fall, h = 1 / 120, d = v();
    let hit = 0;
    f.acc = Math.min(f.acc + dt, 0.06);
    while (f.acc >= h) {
      f.acc -= h;
      for (const n of LINKS) { const a = f.pts[n]; a.was = (a.was || v()).copy(a.p); a.s.y -= 15 * h; a.p.addScaledVector(a.s, h); }
      // Knees bend forward and elbows back
      const front = v().subVectors(f.pts.hipR.p, f.pts.hipL.p).cross(d.subVectors(f.pts.neck.p, f.pts.hipL.p)).normalize().negate();
      for (const n of 'RL') { const w = (m, a, b, s) => { const mid = d.addVectors(f.pts[a].p, f.pts[b].p).multiplyScalar(0.5).sub(f.pts[m].p).negate(), k = mid.dot(front) * s; if (k < 0.03) f.pts[m].p.addScaledVector(front, (0.03 - k) * s * 0.12); }; w(`kn${n}`, `hip${n}`, `an${n}`, 1); w(`el${n}`, `sh${n}`, `ha${n}`, -1); }
      for (let i = 0; i < 6; i++) {
        for (const c of f.sticks) { d.subVectors(c.b.p, c.a.p); const l = d.length() || 1e-4; if (c.min && l > c.l) continue; d.multiplyScalar((l - c.l) / l * 0.5); c.a.p.add(d); c.b.p.sub(d); }
        for (const n of LINKS) { const p = f.pts[n].p; if (p.y < THICK[n]) p.y = THICK[n]; }
      }
      for (const n of LINKS) {
        const a = f.pts[n], fell = a.s.y;
        a.s.subVectors(a.p, a.was).divideScalar(h);
        if (a.s.length() > 40) a.s.setLength(40);
        if (a.p.y <= THICK[n] + 0.002) { const g = Math.exp(-2.6 * h); a.s.x *= g; a.s.z *= g; if (fell < -2.5) { a.s.y = -fell * 0.24; hit = Math.max(hit, -fell); } }
      }
    }
    // From the points back to bones
    const P = (n) => f.pts[n].p, hipMid = P('hipR').clone().lerp(P('hipL'), 0.5), shMid = P('shR').clone().lerp(P('shL'), 0.5), up = v().subVectors(shMid, hipMid).normalize();
    const frame = (r) => { const x = r.clone().addScaledVector(up, -r.dot(up)).normalize(); return basis(x, up, v().crossVectors(x, up)); };
    const hq = frame(v().subVectors(P('hipR'), P('hipL'))), cq = frame(v().subVectors(P('shR'), P('shL')));
    const hips = v(0, -HIP.y, 0).applyQuaternion(hq).add(hipMid), waist = v(0, -SHOULDER.y, 0).applyQuaternion(cq).add(shMid);
    this.set(B.hips, hips, hq); this.set(B.waist, waist, hq.clone().slerp(cq, 0.5)); this.set(B.chest, waist, cq);
    const hu = v().subVectors(P('head'), P('neck')).normalize(), hx = v(1, 0, 0).applyQuaternion(cq); hx.addScaledVector(hu, -hx.dot(hu)).normalize();
    this.set(B.head, NECK.clone().applyQuaternion(cq).add(waist), basis(hx, hu, v().crossVectors(hx, hu)));
    const fwd = v(0, 0, -1).applyQuaternion(hq), pole = v();
    for (const [n, k] of [['R', 1], ['L', -1]]) {
      pole.addVectors(P(`sh${n}`), P(`ha${n}`)).multiplyScalar(-0.5).add(P(`el${n}`)); if (pole.length() < 0.02) pole.copy(fwd).negate();
      const el = v(), ha = v(), kn = v(), an = v();
      this.reach(B[`arm${n}`], B[`fore${n}`], SHOULDER.clone().multiply(T1.set(k, 1, 1)).applyQuaternion(cq).add(waist), P(`ha${n}`), UPPER, FORE, pole, el, ha);
      const u = v().subVectors(ha, el).normalize(), rel = Q1.copy(bind[B[`fore${n}`]].q).invert().multiply(bind[B[`hand${n}`]].q);
      this.set(B[`wrist${n}`], el, this.bones[B[`fore${n}`]].quaternion);
      this.set(B[`hand${n}`], ha, this.bones[B[`fore${n}`]].quaternion.clone().multiply(rel)); void u;
      pole.addVectors(P(`hip${n}`), P(`an${n}`)).multiplyScalar(-0.5).add(P(`kn${n}`)); if (pole.length() < 0.02) pole.copy(fwd);
      this.reach(B[`thigh${n}`], B[`shin${n}`], P(`hip${n}`), P(`an${n}`), THIGH, SHIN, pole, kn, an);
      const back = Q1.copy(bind[B[`shin${n}`]].q).invert().multiply(bind[B[`foot${n}`]].q);
      this.set(B[`foot${n}`], an, this.bones[B[`shin${n}`]].quaternion.clone().multiply(back));
    }
    this.at = hips;
    return hit;
  }
  // Only the limb that is busy, for the view through the rider's eyes
  only(names) { for (const n in B) this.bones[B[n]].scale.setScalar(!names || names.some((k) => n.startsWith(k)) ? 1 : 0.0001); }
}
