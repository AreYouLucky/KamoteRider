// Pictures for the fighting: walking people, flying debris, scorch marks, shock waves, tracers and the nuke cloud.
// Each group is one or a few draw calls, however many there are.
import * as THREE from 'three';
import { Shape, surface } from './shape.js';
import { Sprites } from './fx.js';
import { softDot } from './textures.js';

const M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const COL = new THREE.Color();
const SHIRTS = ['#d8d3c6', '#a3262c', '#23609f', '#dcab22', '#3a8a5e', '#e0672a'].map((c) => new THREE.Color(c));
const LEGS = ['#2b3c5c', '#3a3a3e', '#7c705c'].map((c) => new THREE.Color(c));

const part = (fill) => { const s = new Shape(); fill(s); return s.build(false).children[0].geometry; };

export class Crowd {
  constructor(scene, max = 44) {
    this.max = max;
    const make = (geo, n) => { const m = new THREE.InstancedMesh(geo, surface, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, COL.set('#fff')); scene.add(m); return m; };
    const skin = '#9a6847';
    this.body = make(part((s) => s.as('cloth').loft([{ z: -0.13, w: 0.2, a: 0.88, b: 1.42, top: 1.1, e: 3 }, { z: 0.13, w: 0.2, a: 0.88, b: 1.42, top: 1.1, e: 3 }], '#fff').limb([-0.22, 1.37, 0], [-0.25, 1.2, 0], 0.075, 0.07, '#fff').limb([0.22, 1.37, 0], [0.25, 1.2, 0], 0.075, 0.07, '#fff')), max);
    this.head = make(part((s) => s.as('leather').ball(0.125, skin, 0, 1.63, 0, 0.9, 1.12, 1).limb([0, 1.4, 0], [0, 1.55, 0], 0.06, 0.055, skin).ball(0.13, '#17110d', 0, 1.67, 0.018, 0.94, 0.95, 1)), max);
    this.arm = make(part((s) => s.as('leather').limb([0, 0, 0], [0, -0.28, 0], 0.052, 0.045, skin).limb([0, -0.28, 0], [0, -0.52, -0.05], 0.044, 0.04, skin)), max * 2);
    this.leg = make(part((s) => s.as('cloth').limb([0, 0, 0], [0, -0.42, 0], 0.095, 0.07, '#fff').limb([0, -0.42, 0], [0, -0.82, 0.02], 0.07, 0.052, '#fff').as('rubber').box(0.1, 0.05, 0.25, '#3b2a20', 0, -0.87, -0.04)), max * 2);
    this.body.castShadow = this.leg.castShadow = true;
  }
  begin() { this.n = 0; }
  // pose: walk, run (arms up in panic), fly, throw. turn = which way they face, 0 = up the road.
  put(x, y, z, turn, tilt, phase, pose, look) {
    if (this.n >= this.max) return;
    const i = this.n++, swing = Math.sin(phase * 2.6) * (pose === 'walk' ? 0.5 : pose === 'throw' ? 0.05 : 0.95);
    B.compose(P.set(x, y + (pose === 'fly' ? 0.9 : 0), z), Q.setFromEuler(E.set(tilt, turn, tilt * 0.4, 'YXZ')), S);
    if (pose === 'fly') B.multiply(L.makeTranslation(0, -0.9, 0));
    this.body.setMatrixAt(i, B); this.head.setMatrixAt(i, B);
    this.body.setColorAt(i, SHIRTS[look % 6]);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1;
      L.compose(P.set(s * 0.1, 0.9, 0), Q.setFromEuler(E.set(swing * s, 0, pose === 'fly' ? s * 0.5 : 0)), S);
      this.leg.setMatrixAt(i * 2 + k, M.multiplyMatrices(B, L));
      this.leg.setColorAt(i * 2 + k, LEGS[look % 3]);
      const up = pose === 'run' || pose === 'fly' || (pose === 'throw' && k);
      L.compose(P.set(s * 0.25, 1.36, 0), Q.setFromEuler(E.set(up ? Math.PI * 0.92 + Math.sin(phase * 4 + k * 2) * 0.35 : -swing * s, 0, up ? s * 0.3 : s * 0.12)), S);
      this.arm.setMatrixAt(i * 2 + k, M.multiplyMatrices(B, L));
    }
  }
  end() {
    this.body.count = this.head.count = this.n;
    this.arm.count = this.leg.count = this.n * 2;
    for (const m of [this.body, this.head, this.arm, this.leg]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}

const METAL = ['#2a2c30', '#4b4e55', '#17181a', '#8a3320', '#c9c9c4', '#6b4a2a'].map((c) => new THREE.Color(c));

export class Wreckage {
  constructor(scene, light) {
    // Flying pieces
    this.max = light ? 70 : 130;
    this.bits = Array.from({ length: this.max }, () => ({ life: 0 }));
    this.next = 0;
    this.mesh = new THREE.InstancedMesh(part((s) => s.as('steel').plain(1, 0.16, 0.7, '#fff', 0, 0, 0, 0.2).plain(0.3, 0.3, 0.9, '#fff', 0.3, 0.1, 0)), surface, this.max);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.max; i++) { this.mesh.setMatrixAt(i, HIDE); this.mesh.setColorAt(i, METAL[i % 6]); }
    scene.add(this.mesh);
    // Burnt patches on the road
    this.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: '#050404', transparent: true, opacity: 0.9, depthWrite: false }), 16);
    this.marks.frustumCulled = false;
    this.marks.renderOrder = 1;
    for (let i = 0; i < 16; i++) this.marks.setMatrixAt(i, HIDE);
    this.mark = 0;
    scene.add(this.marks);
    // Shock waves, and one big one for the nuke
    this.rings = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; m.userData = { t: 9 };
      scene.add(m);
      return m;
    });
    this.ring = 0;
    this.front = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.front.visible = false;
    scene.add(this.front);
    // Tracers
    this.lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd877').multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 8);
    this.lines.frustumCulled = false;
    this.tracers = Array.from({ length: 8 }, () => ({ t: 0 }));
    for (let i = 0; i < 8; i++) this.lines.setMatrixAt(i, HIDE);
    scene.add(this.lines);
    this.cloud = new Sprites(scene, 70, 2);
    this.cloudAge = 99;
  }
  reset() { for (const b of this.bits) b.life = 0; for (let i = 0; i < 16; i++) this.marks.setMatrixAt(i, HIDE); this.marks.instanceMatrix.needsUpdate = true; this.cloudAge = 99; }

  boom(x, y, z, size, vz) {
    const r = () => Math.random() - 0.5, n = Math.round(9 * size);
    for (let i = 0; i < n; i++) Object.assign(this.bits[this.next = (this.next + 1) % this.max], { x: x + r(), y: y + 0.5, z: z + r() * 2, vx: r() * 17 * size, vy: 5 + Math.random() * 9, vz: r() * 14 * size + vz * 0.6, life: 1.6 + Math.random(), s: 0.14 + Math.random() * 0.42, a: r() * 6, b: r() * 6, wa: r() * 22, wb: r() * 22 });
    if (y < 3 && Math.abs(x) < 9) {
      this.marks.setMatrixAt(this.mark = (this.mark + 1) % 16, M.compose(P.set(x, 0.045, z), Q.identity(), S.set(5.6 * size, 1, 5.6 * size)));
      S.set(1, 1, 1);
      this.marks.instanceMatrix.needsUpdate = true;
    }
    const w = this.rings[this.ring = (this.ring + 1) % 4];
    w.position.set(x, Math.max(0.12, y - 0.6), z);
    w.userData = { t: 0, size };
  }
  tracer(from, to) { const l = this.tracers.reduce((a, b) => (b.t < a.t ? b : a)); l.t = 0.07; (l.a ||= new THREE.Vector3()).copy(from); (l.b ||= new THREE.Vector3()).copy(to); }

  update(dt, scale, haze, riderZ, wave) {
    this.bits.forEach((b, i) => {
      if (b.life <= 0) { if (!b.gone) { this.mesh.setMatrixAt(i, HIDE); b.gone = true; } return; }
      b.gone = false;
      b.life -= dt;
      b.vy -= 19 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.wa * dt; b.b += b.wb * dt;
      if (b.y < 0.1 && b.vy < 0) { b.y = 0.1; b.vy *= -0.4; b.vx *= 0.6; b.vz *= 0.6; b.wa *= 0.5; b.wb *= 0.5; }
      const s = b.s * Math.min(1, b.life * 3) * Math.max(0, Math.min(1, (riderZ + 1.5 - b.z) / 3));
      this.mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.b, 0)), S.set(s, s, s)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const w of this.rings) {
      const u = w.userData;
      u.t += dt;
      const f = u.t / 0.38;
      w.visible = f < 1;
      if (f < 1) { w.scale.setScalar(1 + 7.5 * u.size * Math.sqrt(f)); w.material.opacity = 0.32 * (1 - f) ** 2; }
    }
    this.tracers.forEach((l, i) => {
      if (l.t <= 0) return;
      l.t -= dt;
      if (l.t <= 0) this.lines.setMatrixAt(i, HIDE);
      else { const len = l.a.distanceTo(l.b); M.lookAt(l.a, l.b, UP); Q.setFromRotationMatrix(M); this.lines.setMatrixAt(i, M.compose(P.copy(l.a).lerp(l.b, 0.5), Q, S.set(0.018, 0.018, len))); }
      this.lines.instanceMatrix.needsUpdate = true;
    });
    S.set(1, 1, 1);
    this.front.visible = !!wave;
    if (wave) { const h = 9 + wave.r * 0.06; this.front.scale.set(wave.r, h, wave.r); this.front.position.set(0, h / 2, -wave.d); this.front.material.opacity = 0.5 * Math.max(0, 1 - wave.r / 260); }
    this.drawCloud(dt, scale, haze, riderZ);
  }

  // The mushroom stands far ahead and stays there for a while
  drawCloud(dt, scale, haze, riderZ) {
    const c = this.cloud, t = (this.cloudAge += dt);
    c.points.visible = t < 9;
    if (t >= 9) return;
    c.begin();
    const grow = 1 - Math.exp(-t * 0.9), fade = Math.min(1, (9 - t) / 3), hot = Math.exp(-t * 0.75), z = riderZ - 210, top = 12 + grow * 62;
    const put = (x, y, dz, size, k, spin) => {
      const r = 0.2 + hot * 1.7 * k, g = 0.14 + hot * 0.75 * k, b = 0.12 + hot * 0.16 * k;
      c.put(x, y, z + dz, size, r * fade, g * fade, b * fade, 0.85 * fade, spin + t * 0.12, 0);
    };
    for (let i = 0; i < 24; i++) { const f = i / 24, a = i * 2.4; put(Math.sin(a) * (5 + 5 * (1 - f) ** 3 * grow), f * top, Math.cos(a) * 5, 17 + 8 * (1 - f), 0.7, a); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 0.35 + 0.65 * ((i * 7) % 10) / 10, roll = Math.sin(t * 0.8 + i); put(Math.sin(a) * 34 * grow * q, top + roll * 5 + (1 - q) * 14 * grow, Math.cos(a) * 26 * grow * q, 15 + 19 * grow, 1.1 - q * 0.6, a); }
    c.end(scale, haze * 0.35);
  }
}
const UP = new THREE.Vector3(0, 1, 0);
