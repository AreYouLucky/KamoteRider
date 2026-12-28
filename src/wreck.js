// Everything that is thrown about: a box that falls, bounces, rolls and slides until it lies still, and the burnt-out vehicles.
import { RIDES } from './extra.js';
import * as THREE from 'three';
import { surface, burnt, glow } from './shape.js';

const R = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion();
const CORNERS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x, y, z]);

export class Tumble {
  // hw, hh, hl = half sizes. The object's own origin is in the middle of its floor.
  constructor(o, s) {
    Object.assign(this, { vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, acc: 0, slide: 0, rest: 0 }, s);
    this.o = o;
    this.q = o.quaternion.clone();
    P.set(0, s.hh, 0).applyQuaternion(this.q);
    this.x = s.x + P.x; this.y = (s.y || 0) + P.y; this.z = s.z + P.z;
    this.k = (s.hw ** 2 + s.hh ** 2 + s.hl ** 2) / 3 * 1.15; // how hard it is to turn
  }
  step(dt) {
    const h = 1 / 120;
    this.acc = Math.min(this.acc + dt, 0.06);
    let bump = 0;
    this.slide = 0;
    while (this.acc >= h) {
      this.acc -= h;
      this.vy -= 17 * h;
      this.x += this.vx * h; this.y += this.vy * h; this.z += this.vz * h;
      W.set(this.wx, this.wy, this.wz);
      const a = W.length() * h;
      if (a > 1e-5) this.q.premultiply(Q.setFromAxisAngle(W.normalize(), a)).normalize();
      let deep = 0, n = 0;
      for (const [cx, cy, cz] of CORNERS) {
        // Rounded edges, so it can roll
        R.set(cx * this.hw * 0.92, cy * this.hh, cz * this.hl * 0.94).applyQuaternion(this.q);
        const low = this.y + R.y;
        if (low > 0) continue;
        deep = Math.min(deep, low); n++;
        const ux = this.vx + this.wy * R.z - this.wz * R.y, uy = this.vy + this.wz * R.x - this.wx * R.z, uz = this.vz + this.wx * R.y - this.wy * R.x;
        if (uy < 0) {
          const bounce = uy < -2.5 ? 0.28 : 0, jy = (-(1 + bounce) * uy) / (1 + (R.x * R.x + R.z * R.z) / this.k) * 0.6;
          bump = Math.max(bump, -uy);
          const s = Math.hypot(ux, uz) || 1, jf = Math.min(jy * 0.55, s * 0.4), jx = -ux / s * jf, jz = -uz / s * jf;
          this.vx += jx; this.vy += jy; this.vz += jz;
          this.wx += (R.y * jz - R.z * jy) / this.k; this.wy += (R.z * jx - R.x * jz) / this.k; this.wz += (R.x * jy - R.y * jx) / this.k;
        }
      }
      if (n) {
        this.y -= deep * 0.5;
        const g = Math.exp(-1.1 * h), t = Math.exp(-2.4 * h);
        this.vx *= g; this.vz *= g; this.wx *= t; this.wy *= t; this.wz *= t;
        this.slide = Math.hypot(this.vx, this.vz);
      }
    }
    P.set(0, -this.hh, 0).applyQuaternion(this.q);
    this.o.quaternion.copy(this.q);
    this.o.position.set(this.x + P.x, this.y + P.y, this.z + P.z);
    return bump;
  }
}

export const HALF = { carabao: [0.45, 0.7, 1.15], bison: [0.5, 0.9, 1.3], bear: [0.5, 0.75, 1.1], panda: [0.5, 0.7, 1], camel: [0.4, 1.2, 1.3], mooncow: [0.5, 0.7, 1], angelbull: [0.5, 0.9, 1.3], demonbull: [0.5, 0.9, 1.3], unicorn: [0.35, 1, 1.2], crab: [0.9, 0.5, 0.6], bigtruck: [1.7, 2.1, 5], mecha: [1.5, 3.4, 1], sedan: [0.95, 0.68, 2.2], taxi: [0.95, 0.68, 2.2], jeepney: [1.1, 1.05, 3.2], tricycle: [0.9, 0.8, 1.2], truck: [1.15, 1.35, 3.6], bus: [1.25, 1.5, 5], moto: [0.32, 0.62, 1], car: [0.97, 0.72, 2.25], buggy: [1.05, 0.72, 1.85], mob: [1, 0.95, 2.4], swat: [1.1, 1.2, 2.7], rage: [1.1, 1.05, 3.2], bigjeep: [1.9, 2.2, 3.6], gunship: [1.6, 0.9, 3.6], dozer: [2.2, 1.6, 2.9], copcar: [0.97, 0.72, 2.25], barrier: [1.3, 0.55, 0.2], sign: [1.3, 1.1, 0.2], cone: [0.18, 0.36, 0.18], box: [0.5, 0.5, 0.5], tyres: [1, 0.45, 0.5], chicken: [0.13, 0.25, 0.2], tank: [1.75, 0.75, 3.1], chopper: [1, 1.1, 3.2] };

for (const id in RIDES) { if (id !== 'moto') HALF[id] = [0.34, 0.62, 1]; HALF[`${id}Ride`] = [0.32, 0.5, 1]; }

// Wrecks stay where they fall and burn until they are far behind
export class Hulks {
  constructor(scene, give, bits) { this.scene = scene; this.give = give; this.bits = bits; this.list = []; }
  add(m, kind, o) {
    const [hw, hh, hl] = HALF[kind], r = () => Math.random() - 0.5, heavy = kind.startsWith('tank') || kind === 'bigtruck' || kind === 'bigjeep' || kind === 'dozer' ? 0.12 : kind === 'mecha' ? 0.3 : kind === 'bus' || kind === 'truck' ? 0.6 : 1;
    const s = o.side || Math.sign(r()) || 1;
    const h = { m, kind, burn: o.burn, t: 0, hw, hh, hl, swapped: [], hidden: [] };
    h.box = new Tumble(m, { x: m.position.x, y: m.position.y, z: m.position.z, hw, hh, hl, vx: (o.vx || 0) + r() * 2, vy: (o.up || 0) * Math.sqrt(heavy), vz: o.vz || 0, wx: (o.burn ? r() * 9 : r() * 2) * heavy, wy: r() * 5 * heavy, wz: -s * (o.burn ? 2.5 + Math.random() * 4 : 1.2 + Math.random() * 2.2) * heavy });
    if (o.burn) m.traverse((q) => {
      if (!q.isMesh) return;
      const black = q.material === surface ? burnt : q.material.userData.burnt;
      if (black) { h.swapped.push([q, q.material]); q.material = black; }
      else if ((q.material === glow || q.material.map || m.userData.beacons?.includes(q)) && q.visible) { q.visible = false; h.hidden.push(q); }
    });
    // A tank loses its turret
    if (o.burn && m.userData.turret) {
      const u = (h.turret = m.userData.turret);
      h.seat = { p: u.position.clone(), q: u.quaternion.clone() };
      this.scene.attach(u);
      h.lid = new Tumble(u, { x: u.position.x, y: u.position.y, z: u.position.z, hw: 0.95, hh: 0.4, hl: 1.2, vx: r() * 7, vy: 13, vz: r() * 6, wx: r() * 9, wy: r() * 6, wz: r() * 9 });
    }
    this.list.push(h);
    if (this.list.length > 12) this.drop(this.list.shift());
    return h;
  }
  drop(h) {
    for (const [q, was] of h.swapped) q.material = was;
    for (const q of h.hidden) q.visible = true;
    if (h.turret) { h.m.add(h.turret); h.turret.position.copy(h.seat.p); h.turret.quaternion.copy(h.seat.q); }
    this.give(h.m);
  }
  clear() { for (const h of this.list) this.drop(h); this.list = []; }
  // The rider runs into a wreck: it is knocked away, with a weight of its own. who = { x, z, y, hw, hl, vx, v }
  knock(who, onKnock) {
    for (const h of this.list) {
      const b = h.box, e = h.m.matrixWorld.elements, dx = b.x - who.x, dz = b.z - who.z;
      if (Math.abs(dx) > 7 || Math.abs(dz) > 9 || h.t < 0.12) continue;
      const reach = (i) => Math.abs(e[i]) * h.hw + Math.abs(e[4 + i]) * h.hh + Math.abs(e[8 + i]) * h.hl, tall = reach(1);
      if (b.y - tall > who.y + 1.5 || b.y + tall < who.y) continue;
      const ox = reach(0) * 0.92 + who.hw - Math.abs(dx), oz = reach(2) * 0.92 + who.hl - Math.abs(dz);
      if (ox <= 0 || oz <= 0) continue;
      const s = Math.sign(dx) || 1, hard = Math.max(0, b.vz + who.v);
      if (ox < oz * 0.6) { b.x += s * ox; b.vx = s * Math.max(Math.abs(b.vx), 3 + Math.abs(who.vx) * 0.8); }
      else if (dz < 0) { b.z -= oz; b.vz = -(who.v * 1.12 + 5); b.vx += s * 5; b.vy = Math.max(b.vy, Math.min(4.5, 1 + hard * 0.12)); b.wy += s * 1.6; b.wx -= 1.2; }
      else { b.z += oz; b.vz = Math.max(b.vz, -who.v); }
      onKnock(b, hard);
    }
  }
  update(dt, eye, onBump) {
    this.list = this.list.filter((h) => { const gone = h.m.position.z > eye + 12 || h.t > 14; if (gone) this.drop(h); return !gone; });
    if (!dt) return;
    for (const h of this.list) {
      h.t += dt;
      const b = h.box, hit = b.step(dt);
      h.lid?.step(dt);
      if (hit > 4) onBump(b, hit);
      if (b.slide > 5 && h.kind !== 'chopper' && Math.random() < 0.6) this.bits.sparks(b.x + (Math.random() - 0.5) * h.hw * 2, 0.12, b.z + (Math.random() - 0.5) * h.hl, 2, b.vz * 0.5);
      const near = eye - b.z < 90;
      if (h.burn && near && Math.random() < dt * 17 * Math.max(0.35, 1 - h.t / 9)) this.bits.fire(b.x + (Math.random() - 0.5) * h.hw * 1.6, b.y + h.hh * 0.5, b.z + (Math.random() - 0.5) * h.hl * 1.5, b.vz * 0.4, 0.75 + h.hw * 0.7);
      if (near && Math.random() < dt * (h.burn ? 6 : 3)) this.bits.smoke(b.x, b.y + h.hh, b.z, b.vz * 0.3, h.burn ? 1.5 : 0.8, h.burn ? 2.2 : 1.2, h.burn);
    }
  }
}
