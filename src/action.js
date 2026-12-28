// Pictures for the fighting: walking people, flying debris, scorch marks, shock waves, tracers and the nuke cloud.
// Each group is one or a few draw calls, however many there are.
import * as THREE from 'three';
import { Shape, surface, twin } from './shape.js';
import { Sprites } from './fx.js';
import { softDot } from './textures.js';
import { onRoad, unbent } from './look.js';

const M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const COL = new THREE.Color();
const SHIRTS = ['#d8d3c6', '#a3262c', '#23609f', '#dcab22', '#3a8a5e', '#e0672a'].map((c) => new THREE.Color(c));
const LEGS = ['#2b3c5c', '#3a3a3e', '#7c705c'].map((c) => new THREE.Color(c));

const part = (fill) => { const s = new Shape(); fill(s); return s.build(false).children[0].geometry; };

export class Crowd {
  constructor(scene, max = 44) {
    this.max = max;
    const make = (geo, n) => { const m = new THREE.InstancedMesh(geo, twin(surface, 'coloured'), n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, COL.set('#fff')); scene.add(m); return m; };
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
    for (const m of [this.body, this.head, this.arm, this.leg]) m.visible = this.n > 0;
    if (!this.n) return;
    for (const m of [this.body, this.head, this.arm, this.leg]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}

const METAL = ['#2a2c30', '#4b4e55', '#17181a', '#8a3320', '#c9c9c4', '#6b4a2a'].map((c) => new THREE.Color(c));

// The fire at the end of the gun: two crossed tongues along the barrel, a star across it and its light on the road
export class Blaze {
  constructor(scene) {
    const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const spikes = (x, list, soft) => { x.globalCompositeOperation = 'lighter'; for (const [a, len, wide] of list) { x.save(); x.rotate(a); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.35, 'rgba(255,190,70,.9)'); g.addColorStop(1, 'rgba(255,70,10,0)'); x.fillStyle = g; x.filter = `blur(${soft}px)`; x.beginPath(); x.moveTo(0, -wide * 0.4); x.quadraticCurveTo(len * 0.3, -wide, len, 0); x.quadraticCurveTo(len * 0.3, wide, 0, wide * 0.4); x.fill(); x.restore(); } };
    const tongue = paint(128, 64, (x) => { x.translate(6, 32); spikes(x, [[0, 118, 15], [0.24, 62, 8], [-0.24, 62, 8], [0, 70, 22]], 2); });
    const star = paint(128, 128, (x) => { x.translate(64, 64); spikes(x, [0, 1.1, 2.2, 3.35, 4.3, 5.4].map((a, i) => [a, i % 2 ? 40 : 60, 9]), 1.5); });
    const mat = (map, k) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false });
    this.root = new THREE.Group();
    const flat = new THREE.PlaneGeometry(1, 0.5).translate(0.46, 0, 0).rotateY(Math.PI / 2); // along -z
    for (const a of [0, Math.PI / 2]) { const m = new THREE.Mesh(flat, mat(tongue, 2.6)); m.rotation.z = a; this.root.add(m); }
    this.star = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), mat(star, 2.4));
    this.star.position.z = -0.06;
    this.root.add(this.star);
    this.shine = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: '#ff9a3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.age = 9;
    for (const o of [this.root, this.shine]) { o.visible = false; o.traverse((m) => { m.frustumCulled = false; }); scene.add(o); }
  }
  fire(from, to, size) {
    this.age = 0; this.size = size * (0.85 + Math.random() * 0.35);
    this.root.position.copy(from);
    this.root.lookAt(P.copy(from).multiplyScalar(2).sub(to)); // its -z looks at the target
    this.root.rotateZ(Math.random() * 6);
    this.follow(from);
  }
  follow(at) { this.root.position.copy(at); this.shine.position.set(at.x, 0.07, at.z - 0.5); }
  update(dt) {
    const f = this.age / 0.05, on = f < 1;
    this.root.visible = this.shine.visible = on;
    if (on) { this.root.scale.setScalar(this.size * (1 - f * 0.45)); this.shine.material.opacity = 0.34 * this.size * (1 - f); }
    this.age += dt;
  }
}

export class Wreckage {
  constructor(scene, light) {
    // Flying pieces: bent sheets of metal, wheels that roll away, splinters of glass
    this.kinds = [
      [light ? 34 : 60, (q) => q.as('steel').plain(1, 0.05, 0.62, '#fff', 0, 0, 0, 0, 0, 0.12).plain(0.45, 0.05, 0.62, '#fff', 0.66, 0.1, 0, 0, 0, 0.5).plain(0.08, 0.2, 0.5, '#888', -0.45, -0.08, 0)],
      [light ? 8 : 14, (q) => q.as('rubber').add(new THREE.TorusGeometry(0.72, 0.3, 7, 16), '#17171a').as('chrome').rod(0.5, 0.3, '#b9bdc4', 0, 0, 0, Math.PI / 2, 0, 0, 14).rod(0.16, 0.36, '#3a3c42', 0, 0, 0, Math.PI / 2)],
      [light ? 40 : 80, (q) => q.as('glass').plain(1, 0.08, 0.6, '#cfe6ee', 0, 0, 0, 0, 0.6)],
    ].map(([max, make], kind) => {
      const mesh = new THREE.InstancedMesh(part(make), twin(surface, 'coloured'), max);
      mesh.frustumCulled = false; mesh.castShadow = kind < 2;
      for (let i = 0; i < max; i++) { mesh.setMatrixAt(i, HIDE); mesh.setColorAt(i, kind ? COL.set('#fff') : METAL[i % 6]); }
      scene.add(mesh);
      return { mesh, next: 0, bits: Array.from({ length: max }, () => ({ life: 0 })) };
    });
    // Firelight on the road
    this.lights = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: '#ff8a34', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 1; m.userData = { t: 9, size: 1 }; scene.add(m); return m; });
    this.light = 0;
    // Burnt patches on the road
    this.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: '#050404', transparent: true, opacity: 0.9, depthWrite: false }), 16);
    this.marks.frustumCulled = false;
    this.marks.renderOrder = 1;
    for (let i = 0; i < 16; i++) this.marks.setMatrixAt(i, HIDE);
    this.mark = 0; this.markZ = Infinity;
    scene.add(this.marks);
    // Shock waves, and one big one for the nuke
    this.rings = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
      m.visible = false; m.userData = { t: 9 };
      scene.add(m);
      return m;
    });
    this.ring = 0;
    this.front = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
    this.front.visible = false;
    scene.add(this.front);
    // Tracers
    this.lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), unbent(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb545').multiplyScalar(3.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 8);
    this.lines.frustumCulled = false;
    this.tracers = Array.from({ length: 8 }, () => ({ t: 0 }));
    for (let i = 0; i < 8; i++) this.lines.setMatrixAt(i, HIDE);
    scene.add(this.lines);
    // Lightning from the staff: a crooked line that jumps about for a moment
    this.bolts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), unbent(new THREE.MeshBasicMaterial({ color: new THREE.Color('#6fe6ff').multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 36);
    this.bolts.frustumCulled = this.bolts.visible = false; this.bolt = { t: 0, way: [], vz: 0 };
    scene.add(this.bolts);
    this.cloud = new Sprites(scene, 70, 2);
    this.cloudAge = 99;
  }
  reset() { for (const k of this.kinds) for (const b of k.bits) b.life = 0; for (let i = 0; i < 16; i++) this.marks.setMatrixAt(i, HIDE); this.marks.instanceMatrix.needsUpdate = true; this.markZ = Infinity; this.cloudAge = 99; }

  boom(x, y, z, size, vz) {
    const r = () => Math.random() - 0.5;
    [[8, 0.34], [2.4, 0.34], [13, 0.09]].forEach(([n, s], kind) => {
      const k = this.kinds[kind];
      for (let i = 0; i < Math.round(n * size); i++) Object.assign(k.bits[k.next = (k.next + 1) % k.bits.length], { x: x + r(), y: y + 0.4, z: z + r() * 2, vx: r() * 18 * size, vy: 5 + Math.random() * 10, vz: r() * 15 * size + vz * 0.6, life: 2.4 + Math.random() * 1.6, s: s * (0.7 + Math.random() * 0.7), a: r() * 6, b: r() * 6, wa: r() * 26, wb: r() * 14, roll: false, trail: kind === 0 && i < 3 ? 1.1 : 0 });
    });
    const l = this.lights[this.light = (this.light + 1) % 4];
    l.position.set(x, 0.06, z); l.userData = { t: 0, size };
    if (y < 3 && Math.abs(x) < 9) {
      this.marks.setMatrixAt(this.mark = (this.mark + 1) % 16, M.compose(P.set(x, 0.045, z), Q.identity(), S.set(5.6 * size, 1, 5.6 * size)));
      S.set(1, 1, 1);
      this.marks.instanceMatrix.needsUpdate = true; this.markZ = Math.min(this.markZ, z);
    }
    const w = this.rings[this.ring = (this.ring + 1) % 4];
    w.position.set(x, Math.max(0.12, y - 0.6), z);
    w.userData = { t: 0, size };
  }
  // A bullet is a short streak that flies over. vz: both ends move along with the ride
  tracer(from, to, vz = 0) { const l = this.tracers.reduce((a, b) => (b.t < a.t ? b : a)); l.far = from.distanceTo(to); l.t = l.T = Math.min(0.16, Math.max(0.05, l.far / 240)); l.vz = vz; (l.a ||= new THREE.Vector3()).copy(from); (l.b ||= new THREE.Vector3()).copy(to); }

  // way: places as the rules count them, the first one is the end of the staff
  zap(way, v) { this.bolt = { t: 0.2, way, v }; }
  drawBolt(dt) {
    const b = this.bolt, m = this.bolts; m.visible = b.t > 0;
    if (b.t <= 0) return;
    b.t -= dt; b.way[0].d += b.v * dt;
    const A = new THREE.Vector3(), B = new THREE.Vector3(); let n = 0;
    for (let k = 0; k + 1 < b.way.length && n < 36; k++) {
      const p = b.way[k], q = b.way[k + 1];
      onRoad(A, p.x, p.y, p.d);
      for (let i = 1; i <= 9 && n < 36; i++, n++) {
        const f = i / 9, j = i < 9 ? 0.55 : 0, r = () => (Math.random() - 0.5) * 2 * j;
        onRoad(B, p.x + (q.x - p.x) * f + r(), p.y + (q.y - p.y) * f + r(), p.d + (q.d - p.d) * f + r());
        const w = (0.05 + Math.random() * 0.05) * Math.min(1, b.t * 9), L = A.distanceTo(B); M.lookAt(A, B, UP); Q.setFromRotationMatrix(M); m.setMatrixAt(n, M.compose(P.copy(A).lerp(B, 0.5), Q, S.set(w, w, L))); A.copy(B);
      }
    }
    for (; n < 36; n++) m.setMatrixAt(n, HIDE);
    S.set(1, 1, 1); m.instanceMatrix.needsUpdate = true;
  }

  update(dt, scale, haze, riderZ, wave, smoke) {
    this.drawBolt(dt); this.marks.visible = this.markZ < riderZ + 12; this.lines.visible = this.tracers.some((l) => l.t > 0);
    for (const [kind, k] of this.kinds.entries()) {
      let some = false; // nothing flies: nothing to draw, and nothing to send to the graphics chip
      k.bits.forEach((b, i) => {
        if (b.life <= 0) { if (!b.gone) { k.mesh.setMatrixAt(i, HIDE); b.gone = true; } return; }
        b.gone = false; some = true;
        b.life -= dt;
        b.vy -= 19 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.wa * dt; b.b += b.wb * dt;
        const low = kind === 1 ? b.s : 0.06;
        if (b.y < low && b.vy < 0) {
          b.y = low; b.vy = b.vy < -1.5 ? -b.vy * (kind === 1 ? 0.6 : 0.35) : 0;
          const g = kind === 1 ? 0.93 : 0.6;
          b.vx *= g; b.vz *= g;
          if (kind === 1) b.roll = true; else { b.wa *= 0.45; b.wb *= 0.45; if (!b.vy) { b.a *= 0.6; b.wa = 0; } }
        }
        if (b.trail > 0 && dt) { b.trail -= dt; if (Math.random() < dt * 26) smoke?.fire(b.x, b.y, b.z, 0, 0.42); }
        const s = b.s * Math.min(1, b.life * 3) * Math.max(0, Math.min(1, (riderZ + 1.5 - b.z) / 3));
        // A wheel on the ground rolls the way it goes
        if (b.roll) { const v = Math.hypot(b.vx, b.vz); b.wa = 0; b.spin = (b.spin || 0) - v / b.s * dt; E.set(0, Math.atan2(b.vx, b.vz) + Math.PI / 2, b.spin, 'YXZ'); } else E.set(b.a, b.b, 0, 'YXZ');
        k.mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E), S.set(s, s, s)));
      });
      k.mesh.visible = some; if (some) k.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const l of this.lights) {
      const u = l.userData, f = (u.t += dt) / 1.5;
      l.visible = f < 1;
      if (f < 1) { l.scale.setScalar(17 * u.size); l.material.opacity = u.t < 0.09 ? 1 : (0.55 + Math.random() * 0.12) * (1 - f) ** 2; }
    }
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
      else { l.a.z += l.vz * dt; l.b.z += l.vz * dt; const A = l.A ||= new THREE.Vector3(), B = l.B ||= new THREE.Vector3(); onRoad(A, l.a.x, l.a.y, -l.a.z); onRoad(B, l.b.x, l.b.y, -l.b.z); l.far = A.distanceTo(B); // a straight line between the two places as they are seen
        const f = 1 - l.t / l.T, long = Math.min(0.5, 5 / l.far), wide = 0.03 + l.far * f * 0.0012; M.lookAt(A, B, UP); Q.setFromRotationMatrix(M); this.lines.setMatrixAt(i, M.compose(P.copy(A).lerp(B, Math.min(1 - long / 2, f + long / 2)), Q, S.set(wide, wide, long * l.far))); }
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
      c.put(x, y, z + dz, size * 1.15, hot * 1.5 * k, 0.16, 0.12 + (1 - fade) * 0.7, 0.95 * fade, spin + t * 0.12, 3);
    };
    for (let i = 0; i < 24; i++) { const f = i / 24, a = i * 2.4; put(Math.sin(a) * (5 + 5 * (1 - f) ** 3 * grow), f * top, Math.cos(a) * 5, 17 + 8 * (1 - f), 0.7, a); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 0.35 + 0.65 * ((i * 7) % 10) / 10, roll = Math.sin(t * 0.8 + i); put(Math.sin(a) * 34 * grow * q, top + roll * 5 + (1 - q) * 14 * grow, Math.cos(a) * 26 * grow * q, 15 + 19 * grow, 1.1 - q * 0.6, a); }
    c.end(scale, haze * 0.35);
  }
}
const UP = new THREE.Vector3(0, 1, 0);
