// The rider: a real body with a skeleton. Nothing here is a fixed pose: every frame the hands, feet and hips get
// a place to be, arms and legs bend to reach it, and after a crash the same joints fall by themselves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, noDraw, twin, slim } from './shape.js';
import { nets, pin, cone, melt, clamp } from './skin.js';
import { REAL, bodyShape, cloth, simpleBody } from './real.js';
import { FIT } from './bikes.js';

const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const ME = REAL.people.rider, J0 = Object.fromEntries(Object.entries(ME.joints).map(([k, p]) => [k, v(...p)]));
export const SKIN = '#' + ME.skin.map((x) => x.toString(16).padStart(2, '0')).join(''), JERSEY = '#ffc21c', SHORTS = '#1f44a6', INK = '#141317';
const UP = v(0, 1, 0);

// ---------- Skeleton. Hips at 0, 0, 0, looking to -z, right = +x. Measured on the model, which stands with its arms a little out ----------
const THIGH = J0.hip.distanceTo(J0.knee), SHIN = J0.knee.distanceTo(J0.ankle), UPPER = J0.shoulder.distanceTo(J0.elbow), FORE = J0.elbow.distanceTo(J0.wrist);
const WAIST = 0.17, HIP = J0.hip, SHOULDER = J0.shoulder.clone().sub(v(0, WAIST, 0)), NECK = J0.neck.clone().sub(v(0, WAIST, 0)); // the last two are measured from the waist
export const B = { hips: 0, waist: 1, chest: 2, head: 3, armR: 4, foreR: 5, wristR: 6, handR: 7, armL: 8, foreL: 9, wristL: 10, handL: 11, thighR: 12, shinR: 13, footR: 14, thighL: 15, shinL: 16, footL: 17 };
const dir = (x, y, z) => v(x, y, z).normalize();
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const T1 = v(), T2 = v(), T3 = v(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
// A bone runs along its own -y; n is the axis it bends around
const along = (from, to, n, out) => { T1.copy(from).sub(to).normalize(); T2.copy(n).addScaledVector(T1, -n.dot(T1)).normalize(); return out.setFromRotationMatrix(M1.makeBasis(T2, T1, T3.crossVectors(T2, T1))); };
// Hand or foot: u = where the fingers or toes point, d = where the palm or sole looks
const facing = (u, d, out = new THREE.Quaternion()) => { T1.copy(u).negate().normalize(); T2.copy(d).negate(); T2.addScaledVector(T1, -T2.dot(T1)).normalize(); return out.setFromRotationMatrix(M1.makeBasis(T3.crossVectors(T1, T2), T1, T2)); };

const flip = (p) => v(-p.x, p.y, p.z);
const bind = (() => {
  const list = [], put = (name, pos, q = new THREE.Quaternion()) => { list[B[name]] = { pos, q }; }, X = v(1, 0, 0);
  put('hips', v()); put('waist', v(0, WAIST, 0)); put('chest', v(0, WAIST, 0)); put('head', v(0, WAIST, 0).add(NECK));
  for (const [s, k] of [['R', (p) => p.clone()], ['L', flip]]) {
    const S = k(J0.shoulder), E = k(J0.elbow), W = k(J0.wrist), H = k(HIP), K = k(J0.knee), A = k(J0.ankle), n = v().crossVectors(v().subVectors(W, S), v().subVectors(E, S)).normalize(), q = () => new THREE.Quaternion();
    put(`arm${s}`, S, along(S, E, n, q())); put(`fore${s}`, E, along(E, W, n, q())); put(`wrist${s}`, E, along(E, W, n, q()));
    put(`hand${s}`, W, facing(k(v(...ME.hand)), k(v(...ME.palm))));
    put(`thigh${s}`, H, along(H, K, X, q())); put(`shin${s}`, K, along(K, A, X, q())); put(`foot${s}`, A, facing(v(0, 0, -1), v(0, -1, 0)));
  }
  return list;
})();
export const GRIP = v(0, -0.088, -0.034); // middle of the fist, in the hand's own space

// ---------- Feet: bare in slippers, or in shoes ----------
// Foot, from the ankle: x > 0 = outside
const foot = (x, y, z) => {
  let d = cone(x, y, z, [0, 0.05, 0.006], [0, -0.02, 0.006], 0.03, 0.035);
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

let rough = 1; // 1 = to look at, more = the simple version
const tile = (f, box, h, ...rest) => nets(f, box, Math.min(0.026, h * rough), ...rest);
const cache = {};
const memo = (key, make) => (cache[key + rough] ||= make());
const LEATHER = [0.52, 0], RUBBER = [0.8, 0];
const inBone = (n) => new THREE.Matrix4().compose(bind[n].pos, bind[n].q, new V3(1, 1, 1));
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
// What is worn on the head, made for a head at 1.67 m (models.js)
const onHead = (gear) => pin(gear.applyMatrix4(new THREE.Matrix4().makeTranslation(0, -1.67, 0.02).premultiply(new THREE.Matrix4().makeScale(1.04, 1.04, 1.04)).premultiply(new THREE.Matrix4().makeTranslation(0, HEAD.y, HEAD.z))), B.head);
const HEAD = { y: 0.722, z: -0.02 };
const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'finish', 'trim', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k); if (!g.attributes.trim) { const t = new Float32Array(g.attributes.position.count * 4).fill(1); g.setAttribute('trim', new THREE.BufferAttribute(t, 4)); } return g; };
const hard = (look, gear) => mergeGeometries([feetParts(look.feet), ...(gear ? [onHead(gear.clone())] : [])].map((g) => strip(g.toNonIndexed())));

// The same body as one stiff piece, for people on other bikes. shirt = [top, shorts]. Gives { skin, material, hard }; coarse = all in one, simple
const posed = new Map();
export function statue(look, gear, fit, shirt, coarse, who = 'rider') {
  const r = Object.create(Rider.prototype);
  r.bones = bind.map((b) => ({ position: b.pos.clone(), quaternion: b.q.clone() }));
  Object.assign(r, { guns: {}, gunHand: 1, handAge: 9, s: springs(), time: 0, throwAge: 9, aimDir: dir(0, 0, -1), joints: Object.fromEntries(LINKS.map((n) => [n, v()])), muzzleAt: v(), fistR: v() });
  for (let i = 0; i < 30; i++) r.pose({ shotAge: 9, gun: 'pistol', fit }, 0.05);
  const one = v(1, 1, 1), M = r.bones.map((b, i) => new THREE.Matrix4().compose(b.position, b.quaternion, one).multiply(inBone(i).invert()));
  const stiff = (from) => {
    const at = from.attributes, n = at.position.count, P = new Float32Array(n * 3), D = new Float32Array(n * 3), p = v(), q = v(), N = v(), a = v(), b = v(), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(at.position, i); N.fromBufferAttribute(at.normal, i); a.set(0, 0, 0); b.set(0, 0, 0);
      for (let k = 0; k < 4; k++) { const w = at.skinWeight.getComponent(i, k); if (!w) continue; const m = M[at.skinIndex.getComponent(i, k)]; a.addScaledVector(q.copy(p).applyMatrix4(m), w); b.addScaledVector(q.copy(N).transformDirection(m), w); }
      a.toArray(P, i * 3); b.normalize().toArray(D, i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D, 3));
    for (const k of ['uv', 'color', 'finish']) if (at[k]) g.setAttribute(k, at[k]);
    if (at.trim && at.color) { const c = Float32Array.from(at.color.array); for (let i = 0; i < n; i++) if (at.trim.getW(i) < 0) { c[i * 3] = at.trim.getX(i); c[i * 3 + 1] = at.trim.getY(i); c[i * 3 + 2] = at.trim.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    if (from.index) g.setIndex(from.index);
    return g;
  };
  const was = rough; rough = coarse ? 3 : 2;
  const extra = who === 'rider' ? stiff(hard(look, gear)) : null;
  rough = was;
  if (coarse) { const g = stiff(simpleBody(who, ...shirt)).toNonIndexed(); return extra ? mergeGeometries([g, extra]) : g; }
  const key = who + Object.values(fit).join();
  if (!posed.has(key)) posed.set(key, slim(stiff(bodyShape(who, 'body'))));
  return { skin: posed.get(key), material: cloth(who, shirt[0], shirt[1], who === 'rider'), hard: extra };
}

class Skin extends THREE.SkinnedMesh {
  // The bones already stand in the world, so the mesh itself stays at the origin; the reflection is the same body upside down
  constructor(geo, mat, side = 1) { super(geo, mat); this.side = side; this.frustumCulled = false; }
  updateMatrixWorld() { this.matrixWorld.makeScale(1, this.side, 1); this.bindMatrixInverse.identity(); }
}
class SkinShade extends Skin { constructor(geo) { super(geo, noDraw); this.castShadow = this.frustumCulled = this.shade = true; } intersectsFrustum(f) { return !f.eye; } } // only its shadow is drawn

// ---------- Movement ----------
// A value on a spring: quick to follow, a little overshoot
class Spring {
  constructor(x = 0, k = 180, c = 20) { this.x = x; this.v = 0; this.k = k; this.c = c; }
  to(goal, dt) { for (let n = Math.ceil(dt / 0.009), h = dt / n; n-- > 0;) { this.v += ((goal - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const LINKS = 'hipR hipL shR shL neck head elR elL haR haL knR knL anR anL'.split(' ');
const THICK = { hipR: 0.1, hipL: 0.1, shR: 0.07, shL: 0.07, neck: 0.09, head: 0.1, elR: 0.05, elL: 0.05, haR: 0.04, haL: 0.04, knR: 0.06, knL: 0.06, anR: 0.09, anL: 0.09 };

const springs = () => ({ draw: new Spring(0, 700, 48), drawL: new Spring(0, 700, 48), kickBack: new Spring(0, 520, 26), shove: new Spring(0, 150, 15), brace: new Spring(0, 120, 20), pitch: new Spring(0, 90, 13), side: new Spring(0, 70, 12), bank: new Spring(0, 95, 13), rise: new Spring(0, 110, 13), turn: new Spring(0, 120, 17), look: new Spring(0, 90, 15), nod: new Spring(0, 120, 16), foot: new Spring(1, 60, 14), hands: new Spring(0, 60, 11), throwing: new Spring(0, 200, 24) });

const HEAVY = new Set(['bazooka', 'rocket', 'katyusha', 'fireworks', 'halo', 'candy', 'bangus']); // carried on the shoulder

export class Rider {
  // Another colour on the back, null = his own
  wear(color) { this.body.children[0].material.userData.paint.top.value.set(color || JERSEY); }
  constructor(look, gear, guns) {
    rough = 2; const simpleHard = hard(look, gear); rough = 1;
    const simple = mergeGeometries([strip(simpleBody('rider', JERSEY, SHORTS).toNonIndexed()), simpleHard]);
    this.root = new THREE.Group();
    this.bones = bind.map((b) => { const o = new THREE.Bone(); o.position.copy(b.pos); o.quaternion.copy(b.q); return o; });
    this.root.add(...this.bones);
    this.skeleton = new THREE.Skeleton(this.bones, bind.map((_, i) => inBone(i).invert()));
    const I = new THREE.Matrix4(), make = (g, m, side) => { const s = new Skin(g, m, side); s.bind(this.skeleton, I); return s; };
    // Close up: skin and cloth with their own pictures, hair, and what is worn on head and feet
    this.body = new THREE.Group();
    this.body.add(make(bodyShape('rider', 'body'), cloth('rider', JERSEY, SHORTS)), make(hard(look, gear), twin(surface, 'soft')));
    if (!look.head) this.body.add(make(bodyShape('rider', 'hair'), cloth('rider', '#fff', '#fff', false, true)));
    for (const o of this.body.children) o.receiveShadow = true;
    this.shade = new SkinShade(simple); this.shade.bind(this.skeleton, I);
    this.mirror = make(simple, twin(surface.mirror, 'soft'), -1);
    this.mirror.layers.set(1);
    this.root.add(this.body, this.shade, this.mirror);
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
  dispose() { this.shade.geometry.dispose(); this.skeleton.dispose(); }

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
    // Banking: the body goes first and the bike follows. Hips off the seat, shoulders and elbow down, knee out, eyes into the turn.
    const calmer = 1 - Math.min(1, up + brace * 0.55 + tuck + (o.trick ? 1 : 0)), w = s.bank.to(clamp(o.bank || 0, -1, 1) * calmer * (o.eyes ? 0.35 : 1), dt), inn = Math.sign(w), low = Math.min(1, Math.abs(w));
    const sway = s.side.to(clamp((o.vx || 0) * 0.008, -0.08, 0.08) + (o.hang || 0) * 0.1, dt) + w * 0.1, hung = Math.max(Math.abs(o.hang || 0), low * 0.8);
    // Where to turn: at the target, or a little into the bend
    const aim = v().copy(o.aim || T1.set(0, 1.2, -20)).sub(T2.set(0, 1.3, 0.1)), yaw = Math.atan2(aim.x, -aim.z), back = Math.abs(yaw) > 1.9;
    // Each side has its own hand, so the gun never crosses the body. It does not change hands in a hurry.
    this.handAge += dt;
    if (ready && (this.handAge > 0.45 || !this.wasReady) && (this.gunHand > 0 ? yaw < -0.22 && yaw > -3.04 : yaw > 0.06 || yaw < -3.04)) { this.gunHand *= -1; this.handAge = 0; }
    if (!this.wasReady && ready) this.aimDir.copy(T1.copy(aim).normalize());
    this.wasReady = ready;
    const hand = this.gunHand, drawn = { R: clamp(s.draw.to(ready && hand > 0 ? 1 : 0, dt), 0, 1.05), L: clamp(s.drawL.to(ready && hand < 0 ? 1 : 0, dt), 0, 1.05) }, draw = hand > 0 ? drawn.R : drawn.L;
    const twist = s.turn.to(ready && !toss ? (back ? hand * 1.2 : clamp(yaw * 0.72 + hand * -0.5 * Math.max(0, Math.cos(yaw)), -1.2, 1.2)) : toss ? (this.throwAge < 0.13 ? 0.7 : -0.45) : up * side * -0.25, dt);
    const gaze = s.look.to(aiming ? (back ? hand * 1.35 : clamp(yaw, -1.35, 1.35)) : up > 0.2 ? side * 1.05 : hands > 0.4 ? Math.sin(t * 1.3) * 0.5 : o.still ? Math.sin(t * 0.55) * 0.5 + Math.sin(t * 1.27) * 0.25 : clamp((o.vx || 0) * 0.03 + w * 0.42, -0.65, 0.65), dt);

    const fit = o.fit || FIT.moto, F = (this.fit ||= [...fit.hips, ...fit.bar, ...fit.peg, fit.bend]), f8 = Math.min(1, dt * 14); // the seat of the bike under the rider
    [...fit.hips, ...fit.bar, ...fit.peg, fit.bend].forEach((q, i) => { F[i] += (q - F[i]) * f8; });
    const bend = F[8] * (1 - hands);
    const hips = v(sway + up * side * -0.075 - brace * hand * 0.05, F[0] - hung * 0.05 + rise + hum * 2 + up * 0.035 - brace * 0.01, F[1] - air * 0.03);
    const hq = new THREE.Quaternion().setFromEuler(e.set(-0.1 + bend * 0.45 - pitch * 0.35, -twist * 0.2 - up * side * 0.18 - w * 0.1, -sway * 0.6 - w * 0.06 + up * side * 0.3, 'YXZ'));
    const cq = new THREE.Quaternion().setFromEuler(e.set(-0.33 + bend - pitch + breath + up * 0.12 - brace * 0.3 + shove * 0.7 - low * 0.12, -twist - hand * shove * 0.55 - w * 0.16, -(o.lean || 0) * 0.28 * (1 - low) - sway * 0.9 - w * 0.2 + up * side * 0.34 + brace * hand * 0.17, 'YXZ'));
    const wq = hq.clone().slerp(cq, 0.45);
    // Tricks: the whole body leaves the seat, only what the trick needs keeps hold of the bike
    const tk = o.trick ? ease(o.trickF) : 0, T = o.trick, ts = o.trickSide || 1, bar0 = v(0, F[3], F[4]);
    if (tk) {
      const [at, a, b, roll] = { superman: [v(0, F[3] + 0.18, F[4] + 1.12), -1.52, -1.5, 0], nohands: [v(0, F[0] + 0.06, F[1]), 0.12, 0.2, 0], handstand: [v(0, F[3] + 0.97, F[4] + 0.12), -3.0, -2.95, 0], stand: [v(0, F[0] + 0.8, F[1] - 0.05), -0.1, 0.02, 0], cancan: [v(ts * 0.2, F[0] + 0.14, F[1] - 0.04), 0.05, -0.15, -ts * 0.22] }[T];
      hips.lerp(at, tk); hq.slerp(Q1.setFromEuler(e.set(a, 0, roll, 'YXZ')), tk); cq.slerp(Q1.setFromEuler(e.set(b, 0, roll * 0.5, 'YXZ')), tk); wq.copy(hq).slerp(cq, 0.45);
    }
    const waist = v(0, WAIST, 0).applyQuaternion(hq).add(hips), neckP = NECK.clone().applyQuaternion(cq).add(waist);
    this.set(B.hips, hips, hq); this.set(B.waist, waist, wq); this.set(B.chest, waist, cq);
    // The head stays level while the bike leans
    const nod = s.nod.to(-0.05 + kick * 0.6 + tuck * -0.35 + pitch * -0.35 - brace * 0.1, dt);
    const headQ = q.setFromEuler(e.set(nod, -gaze, -(o.lean || 0) * 0.62 + Math.sin(t * 2.3) * 0.012 - brace * hand * 0.13, 'YXZ')).clone();
    if (tk && (T === 'superman' || T === 'handstand')) headQ.slerp(Q1.setFromEuler(e.set(T === 'superman' ? -0.55 : -2.2, 0, 0)), tk);
    this.set(B.head, neckP, headQ);
    J.neck.copy(neckP); J.head.set(0, 0.18, -0.01).applyQuaternion(headQ).add(neckP);

    // Arms
    if (this.aimDir.dot(T2.copy(aim).normalize()) < 0.2) this.aimDir.x += hand * dt * 14; // swing the gun round the outside, not through the body
    const dirAim = this.aimDir.lerp(aim.normalize(), Math.min(1, dt * 26)).normalize();
    for (const [n, k] of [['R', 1], ['L', -1]]) {
      const from = SHOULDER.clone(); from.x *= k; from.applyQuaternion(cq).add(waist);
      const bar = v(k * F[2], F[3], F[4]), palm = v(0, -1, 0.25).normalize(), u = dir(-k * 0.12, 0.05 - 0.2, -1);
      let grip = bar, pole = v(k * 0.75, -0.72, 0.3 + air * 0.4);
      if (low > 0.02) pole.lerp(k === inn ? v(k * 1.1, -0.95, 0.25) : v(k * 0.95, -0.12, 0.2), low); // the inside elbow drops, the outside one comes up
      if (drawn[n] > 0.01 || (k > 0 && toss)) {
        const f = ease(drawn[n]), heavy = HEAVY.has(o.gun);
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
          const target = heavy ? from.clone().addScaledVector(line, 0.27 - kick * 0.12).addScaledVector(right, 0.1 * k).addScaledVector(UP, -0.06) : from.clone().addScaledVector(arm, (o.gun === 'smg' || o.gun === 'shotgun' ? 0.56 : 0.608) - Math.max(0, kick) * 0.35).addScaledVector(UP, 0.03);
          grip = bar.clone().lerp(target, f);
          grip.addScaledVector(v(0.2 * k, 0.02, 0.05), Math.sin(f * Math.PI) * 0.5); // out and round the mirror
          u.lerp(line, f).normalize(); palm.lerp(right.clone().multiplyScalar(-k), f).normalize();
          pole.lerp(v(0.35 * k, -1, 0.15), f);
        }
      }
      if (tk && (T === 'nohands' || T === 'stand') && drawn[n] < 0.3) { // arms out wide
        const up = T === 'stand' ? 0.06 : 0.3, out = v(k * 0.52, up + Math.sin(t * 7 + k) * 0.02, T === 'stand' ? -0.05 : 0.12).add(from);
        grip = grip.clone().lerp(out, tk); u.lerp(dir(k, up, 0), tk).normalize(); palm.lerp(v(0, -1, 0), tk).normalize(); pole.lerp(v(0, -0.4, 1), tk);
      } else if (tk && T === 'handstand') pole.lerp(v(k * 0.5, 0, 1), tk);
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
      const goal = v(k * F[5], F[6], F[7]), toes = dir(k * 0.16, -0.05 - air * 0.25, -1), sole = v(0, -1, 0), pole = v(k * (0.34 + (k === inn ? low * 0.75 : -low * 0.2)), 0.25, -1);
      if (k < 0 && foot < 0.99) { const f = ease(1 - foot); goal.lerp(v(-0.3, 0.108, -0.04), f); goal.y += Math.sin(f * Math.PI) * 0.06; toes.set(-0.25, 0, -1).normalize(); pole.lerp(v(-0.2, 0, -1), f); } // the left foot holds the bike at the light
      if (o.drag && o.dragAt && k === Math.sign(o.drag)) { // the inside foot is off the peg, slipper on the road
        const f = ease(Math.abs(o.drag)); goal.lerp(o.dragAt, f); goal.y += Math.sin(f * Math.PI) * 0.05;
        toes.lerp(dir(k * 0.35, 0.1, -1), f).normalize(); sole.lerp(o.down, f).normalize(); pole.lerp(v(k * 1.1, 0.75, -0.75), f);
      }
      if (tuck) { goal.y += 0.05; }
      if (tk) {
        const wave = Math.sin(t * 9 + k * 1.6) * 0.03;
        if (T === 'superman') { goal.lerp(v(k * 0.17, hips.y + 0.06 + wave, hips.z + 0.86), tk); toes.lerp(dir(k * 0.1, -0.12, 1), tk).normalize(); sole.lerp(v(0, 1, 0.1), tk).normalize(); pole.lerp(v(k * 0.2, -1, 0), tk); }
        else if (T === 'handstand') { goal.lerp(v(k * (0.12 + wave), hips.y + 0.84, hips.z + 0.1), tk); toes.lerp(dir(0, 1, 0.35), tk).normalize(); sole.lerp(v(0, 0.35, -1), tk).normalize(); pole.lerp(v(0, 0, 1), tk); }
        else if (T === 'stand') { goal.lerp(v(k * 0.1, F[0] + 0.03, F[1] - 0.12 - k * 0.12), tk); toes.lerp(dir(k * 0.2, 0, -1), tk).normalize(); pole.lerp(v(k * 0.5, 0.1, -1), tk); }
        else if (T === 'cancan' && k !== ts) { goal.lerp(v(ts * 0.86, F[0] + 0.34 + wave, F[1] - 0.42), tk); goal.y += Math.sin(tk * Math.PI) * 0.18; toes.lerp(dir(ts, 0.6, -0.3), tk).normalize(); sole.lerp(v(ts * 0.6, -0.8, 0), tk).normalize(); pole.lerp(v(ts * 0.3, 1, -0.4), tk); }
      }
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
    if (gun) this.muzzleAt.set(0, 0.09, { pistol: -0.27, smg: -0.52, bazooka: -0.82, rocket: -0.62, shotgun: -0.72, katyusha: -0.72, fireworks: -0.56, staff: -0.66, raygun: -0.5, halo: -0.6, trident: -0.9, candy: -0.6, bangus: -0.85 }[o.gun]).applyQuaternion(gun.quaternion).add(gun.position);
  }
  recoil(gun) { this.s.kickBack.v += { pistol: 11, smg: 4.2 + Math.random() * 2, bazooka: 13, rocket: 9, shotgun: 15, katyusha: 11, fireworks: 7, staff: 5, raygun: 5, halo: 8, trident: 9, candy: 12, bangus: 11 }[gun] || 5; this.s.shove.v += { pistol: 2.2, smg: 0.9, bazooka: 7, rocket: 4.5, shotgun: 5, katyusha: 6, fireworks: 3.5, staff: 1.6, raygun: 1.4, halo: 3, trident: 3.5, candy: 4.5, bangus: 4.5 }[gun] || 1; }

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
