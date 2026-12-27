// Draws what the rules say: borrows a model for each thing in the sim and moves it.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Garage, makePlayer, setDetail } from './models.js';
import { City, REFLECTION } from './city.js';
import { Cockpit } from './cockpit.js';
import { Sprites, Rain } from './fx.js';
import { Crowd, Wreckage } from './action.js';
import { softDot, setAnisotropy } from './textures.js';
import { bend } from './look.js';

const MAX_BITS = 700;
const V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

// Sparks, fire and smoke
class Bits {
  constructor(scene) {
    this.sprites = new Sprites(scene, MAX_BITS, 3);
    this.list = Array.from({ length: MAX_BITS }, () => ({ life: 0 }));
    this.next = 0;
    this.rich = 1; // fewer clouds on slow graphics: they cost the most
  }
  // cover 0 = pure light (fire, sparks), 1 = solid smoke. grow = how much it swells.
  add(x, y, z, vx, vy, vz, size, life, from, to, gain = 1, g = 9, grow = 0, cover = 0) {
    Object.assign(this.list[this.next = (this.next + 1) % MAX_BITS], { x, y, z, vx, vy, vz, size, life, max: life, from, to, gain, g, grow, cover, spin: Math.random() * 6, turn: (Math.random() - 0.5) * 1.6 });
  }
  smoke(x, y, z, vz, size, life, dark = 1) { this.add(x, y, z, (Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.6, vz, size, life, SMOKE, dark ? DARK : SMOKE, 1, -0.6, 2.2, 0.75); }
  boom(x, z, size, vz, y = 1.2) {
    const r = () => Math.random() - 0.5;
    this.add(x, y, z, 0, 0, vz * 0.5, 11 * size, 0.16, FLASH, FIRE, 5, 0, 0.6);
    for (let i = 0; i < 10 * size * this.rich; i++) this.add(x + r() * 2.4 * size, y + r(), z + r() * 2.4 * size, r() * 5 * size, 2 + Math.random() * 4, r() * 5 * size + vz * 0.35, 1.9 * size, 1.1 + Math.random() * 1.1, SOOT, SMOKE, 1, -0.8, 1.9, 0.6);
    for (let i = 0; i < 15 * size * this.rich; i++) this.add(x + r() * 2.4 * size, y - 0.3 + r(), z + r() * 2.4 * size, r() * 9 * size, 2 + Math.random() * 6 * size, r() * 9 * size + vz * 0.5, 1.7 * size, 0.45 + Math.random() * 0.5, FIRE, EMBER, 0.95, -1, 1.3, 0.3);
    for (let i = 0; i < 22 * size * this.rich; i++) this.add(x, y, z, r() * 24, 3 + Math.random() * 12, r() * 22 + vz, 0.24, 0.6 + Math.random() * 0.6, SPARK, EMBER, 7, 18);
  }
  sparks(x, y, z, n, vz) {
    for (let i = 0; i < n; i++) this.add(x, y, z, (Math.random() - 0.5) * 13, Math.random() * 6, (Math.random() - 0.5) * 9 + vz, 0.17, 0.3 + Math.random() * 0.35, SPARK, EMBER, 7, 14);
  }
  update(dt, scale, haze) {
    const o = this.sprites;
    o.begin();
    for (const b of this.list) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) continue;
      b.vy -= b.g * dt;
      const drag = b.cover ? 1 - Math.min(1, dt * 1.6) : 1;
      b.vx *= drag; b.vz *= drag;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < 0.08) { b.y = 0.08; b.vy *= -0.35; }
      const f = b.life / b.max, s = b.size * (b.grow ? 1 + (1 - f) * b.grow : 0.4 + f * 0.6);
      const a = b.cover ? Math.min(1, f * 1.6) * Math.min(1, (1 - f) * 5 + 0.1) : f;
      C.lerpColors(b.to, b.from, f).multiplyScalar(b.gain * a);
      o.put(b.x, b.y, b.z, s, C.r, C.g, C.b, b.cover * a, b.spin + b.turn * (b.max - b.life), b.cover ? 0 : 1);
    }
    o.end(scale, haze);
  }
}
const FIRE = new THREE.Color('#ffc65a'), EMBER = new THREE.Color('#ff4a12'), SPARK = new THREE.Color('#ffe2a0');
const SMOKE = new THREE.Color('#4a4648'), DARK = new THREE.Color('#121113'), SOOT = new THREE.Color('#2a2320'), FLASH = new THREE.Color('#ffe6b8');

function weakGraphics() {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !name || /intel|swiftshader|basic render|vega \d|radeon\(tm\) graphics/i.test(name);
}

export class View {
  constructor(canvas, touch) {
    this.touch = touch;
    // The glow effect is too slow for phones and for graphics built into the processor.
    const light = touch || weakGraphics();
    this.light = light;
    this.pixels = light ? 1.05e6 : 4e6;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: light, powerPreference: 'high-performance' });
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking for errors makes the browser wait
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.toneMappingExposure = 0.74;
    setAnisotropy(Math.min(light ? 4 : 16, this.renderer.capabilities.getMaxAnisotropy()));
    this.ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.06, 700);
    this.city = new City(this.scene, this.renderer, light);
    this.garage = new Garage(this.scene);
    this.bits = new Bits(this.scene);
    this.bits.rich = light ? 0.55 : 1;
    this.glows = new Sprites(this.scene, 420, 2);
    this.wetGlows = new Sprites(this.scene, 420, -2); // seen through the road, as reflections
    this.rain = new Rain(this.scene, light ? 500 : 1100);
    this.crowd = new Crowd(this.scene);
    this.wreckage = new Wreckage(this.scene, light);
    this.time = this.clock = this.flare = 0;
    this.models = new Map();
    this.setRider();
    this.eyes = false; // rider's-eye view, or the camera behind the bike
    this.shake = 0;
    this.lean = 0;
    this.slow = 0;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.headlight = new THREE.SpotLight('#ffe9c4', 0, 60, 0.42, 0.75, 1.3);
    this.scene.add(this.headlight, this.headlight.target);
    this.splash = this.flat(new THREE.PlaneGeometry(1, 1), '#ffffff', 0.5); // police light thrown on the road
    this.spot = this.flat(new THREE.CircleGeometry(4.2, 32), '#bcd4ff', 0.55);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.2, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.scene.add(this.beam);
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.5, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5fc8ff').multiplyScalar(4) }));
    this.flame.rotation.x = Math.PI / 2;
    this.scene.add(this.flame);
    this.marks = [];
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#17181a' }));
    this.scene.add(this.cable);

    this.setGraphics('auto');
    addEventListener('resize', () => this.resize());
  }

  flat(geo, color, opacity, map = true) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, map: map ? softDot() : null, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 1;
    this.scene.add(m);
    return m;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const ratio = Math.min(this.ratio, Math.sqrt(this.pixels / (w * h)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
  }

  // auto = as good as this device can do smoothly, best = everything on, fast = fewer pixels
  setGraphics(mode) {
    this.mode = mode;
    this.settled = false;
    this.before = null;
    this.slow = 0;
    const best = mode === 'best' || (mode === 'auto' && !this.light);
    this.pixels = mode === 'best' ? 5e6 : mode === 'fast' ? 5e5 : this.light ? 1.05e6 : 4e6;
    if (best && !this.composer) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.14, 0.5, 1.4));
      this.composer.addPass(new OutputPass());
    } else if (!best && this.composer) { this.composer.dispose(); this.composer = null; }
    this.resize();
  }

  // Keep the frame rate: when frames come later than the screen wants them, give up glow, then sharpness, bit by bit.
  // If fewer pixels do not make it faster, something else is slow: then the sharpness comes back and stays.
  watchSpeed(dt) {
    if (this.mode !== 'auto' || this.settled || dt > 0.09) return;
    this.sum = (this.sum || 0) + dt;
    if (++this.slow < 45) return;
    const took = this.sum / this.slow, before = this.before;
    this.slow = this.sum = this.before = 0;
    if (before && took > before.took * 0.94) { this.pixels = before.pixels; this.settled = true; } // no gain
    else if (took < 1 / 55) return;
    else if (this.composer) { this.composer.dispose(); this.composer = null; }
    else if (this.pixels <= 3.6e5) return;
    else {
      this.before = { took, pixels: this.pixels };
      this.pixels = Math.max(3.6e5, Math.min(this.pixels, innerWidth * innerHeight * this.ratio ** 2) * 0.72);
    }
    this.resize();
  }

  // The bike and rider as they come out of the garage
  setRider(look) {
    const old = this.player;
    this.player = makePlayer(look);
    this.player.traverse((o) => { o.frustumCulled = false; });
    if (old) {
      this.player.position.copy(old.position);
      this.scene.remove(old);
      old.traverse((o) => o.geometry?.dispose());
    }
    this.scene.add(this.player);
    if (this.cockpit) { this.scene.remove(this.cockpit.root); this.cockpit.root.traverse((o) => o.geometry?.dispose()); }
    this.cockpit = new Cockpit(this.scene, look?.paint);
    this.cockpit.root.visible = false;
  }

  reset() {
    for (const e of this.models.values()) this.garage.give(e.m);
    this.models.clear();
    this.player.visible = true;
    this.player.rotation.set(0, 0, 0);
    this.fall = null;
    this.camX = 2;
    this.flare = 0;
    this.wreckage.reset();
  }

  handle(e, sim) {
    const p = sim.p;
    if (e.type === 'boom') {
      this.bits.boom(e.x, -e.d, e.size, -(e.v || 0), e.y ?? 1.2);
      this.wreckage.boom(e.x, e.y ?? 1, -e.d, e.size, -(e.v || 0));
      this.shake = Math.max(this.shake, e.size * 0.75 / (1 + Math.abs(e.d - p.d) / 14));
    } else if (e.type === 'crash') this.bits.sparks(e.x, 0.8, -e.d, 14, -p.v * 0.5);
    else if (e.type === 'hit') { this.shake = Math.max(this.shake, 0.25 + e.damage / 70); this.bits.sparks(p.x, 0.7, -p.d, 16, -p.v * 0.7); }
    else if (e.type === 'bullet') this.bits.sparks(e.x, 0.2, -e.d, 7, 0);
    else if (e.type === 'fire') this.bits.boom(e.x, -e.d + 5, 0.6, 0);
    else if (e.type === 'kamote') for (let i = 0; i < 6; i++) this.bits.add(e.x, 1, -e.d, (Math.random() - 0.5) * 7, Math.random() * 6, -p.v, 0.3, 0.4, PURPLE, PURPLE, 4, 10);
    else if (e.type === 'shot') {
      const from = this.muzzle(p, V);
      this.wreckage.tracer(from, S.set(e.x + (Math.random() - 0.5) * 0.5, e.y + (Math.random() - 0.5) * 0.4, -e.d));
      this.bits.add(from.x, from.y, from.z, 0, 0, -p.v, 0.7, 0.05, SPARK, FIRE, 4, 0);
      if (e.hit) this.bits.sparks(e.x, e.y, -e.d, 4, -p.v * 0.8);
      this.shake = Math.max(this.shake, 0.05);
    } else if (e.type === 'launch') { const f = this.muzzle(p, V); for (let i = 0; i < 6; i++) this.bits.smoke(f.x, f.y, f.z + 1, -p.v * 0.7, 0.8, 0.7, 0); this.shake = Math.max(this.shake, 0.25); }
    else if (e.type === 'kick') { if (e.hit) { this.shake = Math.max(this.shake, 0.3); this.bits.sparks(p.x + e.side * 0.9, 0.9, -p.d, 12, -p.v); } }
    else if (e.type === 'bonk') for (let i = 0; i < 7; i++) this.bits.add(e.x, 1.3, -e.d, (Math.random() - 0.5) * 9, 2 + Math.random() * 6, -p.v * 0.9 + (Math.random() - 0.5) * 6, 0.32, 0.5, STAR, STAR, 3, 9);
    else if (e.type === 'burst') { for (let i = 0; i < 14; i++) this.bits.add(e.x, 0.3, -e.d, (Math.random() - 0.5) * 8, 1 + Math.random() * 4, (Math.random() - 0.5) * 8, 1.3, 0.5 + Math.random() * 0.4, FIRE, EMBER, 1, -1, 1, 0.2); }
    else if (e.type === 'nuke') { this.flare = 1; this.shake = this.still ? 0 : 1.6; this.wreckage.cloudAge = 0; }
    else if (e.type === 'arm') for (let i = 0; i < 14; i++) this.bits.add(p.x, 1, -p.d, (Math.random() - 0.5) * 9, Math.random() * 7, -p.v + (Math.random() - 0.5) * 5, 0.28, 0.5, STAR, SPARK, 4, 8);
    else if (e.type === 'jump') this.bits.sparks(p.x, 1.6, -p.d, 14, -p.v * 0.6);
    else if (e.type === 'land') { this.shake = Math.max(this.shake, e.bad ? 0.7 : 0.35); for (let i = 0; i < 6; i++) this.bits.smoke(p.x + (Math.random() - 0.5), 0.2, -p.d, -p.v * 0.6, 0.8, 0.6, 0); this.bits.sparks(p.x, 0.15, -p.d + 0.5, 12, -p.v * 0.6); }
    else if (e.type === 'over') {
      this.fall = { t: 0, v: p.v, x: p.x, z: -p.d, spin: Math.random() < 0.5 ? 1 : -1 };
      if (e.why === 'wrecked') { this.bits.boom(p.x, -p.d, 1.4, -p.v * 0.5); this.shake = 1; }
    }
  }

  sync(list, kind, dt, place) {
    for (const o of list) {
      let e = this.models.get(o.id);
      if (!e) { e = { m: this.garage.take(kind(o), o.id) }; this.models.set(o.id, e); }
      e.seen = this.frame;
      place(o, e.m, dt);
      setDetail(e.m, e.m.position.z - this.camera.position.z > -42);
    }
  }

  // Where the rider's gun ends, in the world
  muzzle(p, out) {
    const a = p.aim ? Math.atan2(p.aim.x - p.x, p.aim.d - p.d) : 0;
    return out.set(p.x + 0.23 + Math.sin(a) * 1.1, 1.5 + p.y, -p.d - 0.16 - Math.cos(a) * 1.1);
  }

  frame = 0;
  render(sim, dt, playing) {
    this.frame++;
    const p = sim.p, t = (this.clock += sim.frozen ? dt * 0.03 : dt); // the world's clock stands still in a time freeze
    const step = playing ? dt : 0;

    // Rider
    const m = this.player;
    if (this.fall) {
      const f = this.fall;
      f.t += dt;
      f.v *= 1 - Math.min(1, dt * 1.6);
      f.z -= f.v * dt;
      if (sim.over === 'wrecked') {
        m.position.set(f.x, Math.max(0.35, 0.3 + Math.sin(Math.min(f.t * 2, Math.PI)) * 2), f.z);
        const roll = Math.min(f.t, 1.4);
        m.rotation.set(roll * 3 * (f.t < 1.4 ? 1 : 1), roll * 2.4 * f.spin, f.spin * Math.min(1.45, f.t * 3));
        if (Math.random() < 0.5) this.bits.smoke(f.x, 0.8, f.z, 0, 0.9, 1.5);
      } else m.position.set(f.x, 0, f.z);
    } else {
      const lean = THREE.MathUtils.clamp(-p.vx * 0.05, -0.62, 0.62);
      this.lean += (lean - this.lean) * Math.min(1, dt * 12);
      m.position.set(p.x, p.y, -p.d);
      m.rotation.set(p.wheel * 0.5 + (p.tilt || 0) + p.flip, -p.vx * 0.022, this.lean);
      m.visible = p.inv <= 0 || Math.floor(t * 6) % 2 === 0 || !playing;
    }
    // From the saddle only the bike's shadow is left of the outside model
    const inside = (this.inside = this.eyes && playing && !this.fall);
    const live = playing && !this.fall, shooting = live && p.shotAge < 0.9, kicking = live && p.kickAge < 0.34, q = m.userData.parts;
    for (const o of m.children) if (o.isMesh) o.visible = !inside || o === m.userData.shade || o.layers.mask === 2;
    if (!inside) { m.userData.isNear = null; setDetail(m, true); } else m.visible = true;
    q.arm.visible = !inside && !shooting;
    q.left.visible = !inside && !(kicking && p.kickSide < 0);
    q.right.visible = !inside && !(kicking && p.kickSide > 0);
    q.aim.visible = shooting;
    if (shooting && p.aim) {
      for (const k in q.guns) q.guns[k].visible = k === p.gun;
      const ax = p.aim.x - p.x, ad = p.aim.d - p.d;
      q.aim.rotation.set(Math.atan2(p.aim.y - 1.4, Math.hypot(ax, ad)) + Math.max(0, 0.1 - p.shotAge) * 2.2, -Math.atan2(ax, ad), 0, 'YXZ');
    }
    q.kick.visible = kicking;
    if (kicking) { const f = Math.sin(Math.min(1, p.kickAge / 0.34) * Math.PI); q.kick.scale.set(p.kickSide * (0.35 + f * 0.85), 1, 1); q.kick.position.x = p.kickSide * 0.12; }
    this.cockpit.root.visible = inside;
    if (inside) this.cockpit.update(p, this.lean * 0.75, this.time, sim, this.scene.fog.color);
    this.flame.visible = p.boosting && !this.fall && playing && !inside;
    this.flame.position.set(p.x + 0.2, 0.5 + p.y, -p.d + 1.7);
    this.flame.scale.set(1, 0.7 + Math.random() * 0.7, 1);
    this.headlight.position.set(p.x, 1.05, -p.d - 0.9);
    this.headlight.target.position.set(p.x + p.vx * 0.12, 0, -p.d - 16);
    this.headlight.intensity = this.fall ? 0 : this.city.night * 250;

    // Everybody else
    this.sync(sim.traffic, (o) => o.kind, step, (o, g) => {
      g.position.set(o.x, 0, -o.d);
      if (o.wrecked) {
        const w = o.wrecked;
        g.position.y = o.fly ? Math.max(0, Math.sin(Math.min(w * 2.1, Math.PI)) * o.fly) : Math.max(0, Math.sin(Math.min(w * 3.2, Math.PI)) * 1.3);
        if (o.burn && step && Math.random() < 0.5) this.bits.add(o.x + (Math.random() - 0.5) * 1.4, g.position.y + 1, -o.d, 0, 2.5, -o.v * 0.5, 1.3, 0.45, FIRE, EMBER, 1, -1, 0.8, 0.2);
        g.rotation.set(o.fly ? Math.min(w, 1.5) * 4.2 : 0, (o.dir < 0 ? Math.PI : 0) + w * 5 * Math.sign(o.vx), Math.min(w * 3, 1) * 0.5 * -Math.sign(o.vx));
        if (step && Math.random() < 0.25) this.bits.smoke(o.x, 1.2, -o.d, -o.v * 0.5, 1.1, 1.2);
      } else g.rotation.y = o.cross ? (o.vx > 0 ? -Math.PI / 2 : Math.PI / 2) : o.dir < 0 ? Math.PI : 0;
    });
    const flash = Math.floor(t * 4) % 2;
    this.sync(sim.cops, (o) => o.kind, step, (o, g) => {
      g.position.set(o.x, 0, -o.d);
      const bike = o.kind === 'moto';
      g.rotation.set(0, -o.vx * (bike ? 0.025 : 0.035), bike ? THREE.MathUtils.clamp(-o.vx * 0.06, -0.6, 0.6) : o.vx * 0.012);
      if (!g.userData.beacons) return;
      const [red, blue] = g.userData.beacons;
      const warn = o.state === 'windup' || o.state === 'ram';
      red.visible = warn || !!flash;
      blue.visible = warn || !flash;
      const s = warn ? 1.6 : 1; // both lamps on: about to ram
      red.scale.setScalar(s); blue.scale.setScalar(s);
    });
    this.sync(sim.tanks, () => 'tank', step, (o, g) => {
      g.position.set(o.x, o.y || 0, -o.d);
      g.rotation.y = Math.PI;
      g.userData.turret.rotation.y = Math.atan2(p.x - o.x, Math.max(8, o.d - p.d));
    });
    this.sync(sim.mines, () => 'mine', step, (o, g) => { g.position.set(o.x, 0, -o.d); g.scale.setScalar(1.1 + Math.sin(t * 14) * 0.12); });
    this.sync(sim.ramps, () => 'ramp', step, (o, g) => g.position.set(o.x, 0, -o.d));
    this.sync(sim.wires, () => 'wire', step, (o, g) => g.position.set(o.x, 0, -o.d));
    this.sync(sim.shots, (o) => (o.kind === 'grenade' ? 'grenade' : 'missile'), step, (o, g) => {
      if (o.kind === 'grenade') { g.rotation.set(t * 13, t * 7, 0); }
      else {
        g.scale.setScalar(o.kind === 'bazooka' ? 0.95 : 0.6);
        g.rotation.set(Math.atan2(o.vy, Math.abs(o.vd)), -Math.atan2(o.vx, o.vd), 0, 'YXZ');
        if (step) { this.bits.smoke(o.x, o.y, -o.d + 0.8, -p.v * 0.4, 0.55, 0.6, 0); this.bits.add(o.x, o.y, -o.d + 0.9, 0, 0, -o.vd * 0.8, 0.9, 0.08, SPARK, FIRE, 3, 0); }
      }
      g.position.set(o.x, o.y, -o.d);
    });
    for (const f of sim.fires) if (step && Math.random() < dt * 34) {
      const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * f.r, k = Math.min(1, f.t);
      this.bits.add(f.x + Math.cos(a) * r, 0.25, -f.d + Math.sin(a) * r, 0, 2 + Math.random() * 1.6, 0, 1.3 * k, 0.55, FIRE, EMBER, 1.1, -1, 0.4, 0.15);
    }
    // People: on the pavement, in the air, and on the roof of the mob's cab
    const crowd = this.crowd;
    crowd.begin();
    if (playing) {
      for (const o of sim.peds) o.dead ? crowd.put(o.x, o.y, -o.d, 0.6, o.age * o.spin * (o.y > 0.3 ? 1 : 0) + (o.y > 0.3 ? 0 : 1.5), o.age * 3, 'fly', o.look) : crowd.put(o.x, o.y, -o.d, -Math.atan2(o.vx, o.v), 0, o.walk, o.run ? 'run' : 'walk', o.look);
      for (const c of sim.cops) if (c.kind === 'mob') for (let i = 0; i < 3; i++) crowd.put(c.x + (i - 1) * 0.5, 1.6, -c.d + (i % 2) * 0.7 - 0.2, Math.PI + Math.sin(t * 2 + i) * 0.4, 0, t * 2 + i * 2, i === 1 && c.t > 0.4 ? 'walk' : 'throw', c.id + i * 2);
    }
    crowd.end();
    this.sync(sim.pickups, (o) => (o.item ? `${o.item}Drop` : o.kind), step, (o, g) => { g.position.set(o.x, 1 + Math.sin(t * 4 + o.d) * 0.15, -o.d); g.rotation.y = t * 2.5 + o.d; g.scale.setScalar(this.inside ? 0.55 : o.item ? 1.15 : 1); });

    // Chopper with its searchlight
    const c = sim.chopper;
    this.beam.visible = this.spot.visible = !!c && this.city.night > 0.3;
    if (c) {
      c.id ||= sim.nextId++;
      this.sync([c], () => 'chopper', step, (o, g) => {
        g.position.set(o.x, o.y, -o.d);
        g.rotation.set(0.1, Math.PI + Math.sin(t * 0.6) * 0.3, (p.x - o.x) * 0.02);
        if (o.fall) { g.rotation.set(0.5, Math.PI + o.fall * 7, 0.4); if (step) { this.bits.smoke(o.x, o.y, -o.d, -p.v * 0.6, 1.6, 1.3); this.bits.add(o.x, o.y, -o.d, 0, 2, -p.v * 0.6, 2, 0.4, FIRE, EMBER, 1, -1, 1, 0.2); } }
        g.userData.rotor.rotation.y = t * 31;
        const [red, blue] = g.userData.beacons;
        red.visible = !!flash; blue.visible = !flash;
      });
      this.spot.position.set(c.aimX, 0.06, -p.d - 1);
      const from = V.set(c.x, c.y - 1, -c.d), to = S.copy(this.spot.position);
      this.beam.position.copy(from).add(to).multiplyScalar(0.5);
      const len = from.distanceTo(to);
      this.beam.scale.set(1, len, 1);
      this.beam.quaternion.setFromUnitVectors(UP, from.clone().sub(to).normalize());
    }

    // The tank on its cable
    const load = c && c.cargo && !c.fall;
    this.cable.visible = !!load;
    if (load) {
      this.cargo ||= { id: -7 };
      this.sync([this.cargo], () => 'tank', step, (o, g) => { g.position.set(c.x, c.y - 5.5 - 3 * Math.max(0, 1 - c.cargo), -c.d); g.rotation.set(0, Math.PI + Math.sin(t) * 0.15, Math.sin(t * 1.7) * 0.05); g.userData.turret.rotation.y = 0; });
      this.cable.position.set(c.x, c.y - 2, -c.d);
    }
    this.drawStrikes(sim, t, step);
    for (const [id, e] of this.models) if (e.seen !== this.frame) { this.garage.give(e.m); this.models.delete(id); }

    const z = this.fall ? this.fall.z : -p.d;
    this.time += dt;
    this.city.update(-z, sim.chase, this.time);
    this.moveCamera(p, z, dt, playing);
    this.camera.layers[this.city.wet.value > 0.1 ? 'enable' : 'disable'](REFLECTION);
    const scale = this.renderer.domElement.height / (2 * Math.tan(this.camera.fov * Math.PI / 360)), haze = this.scene.fog.density;
    this.bits.sprites.mat.uniforms.near.value = this.inside ? 3 : this.camera.position.z - z;
    this.bits.update(dt, scale, haze);
    this.wreckage.update(dt, scale, haze, z, sim.wave);
    this.flare *= Math.exp(-dt * 1.5);
    this.renderer.toneMappingExposure = 0.74 * (1 + this.flare * (this.still ? 0.8 : 5));
    this.drawGlows(sim, t, scale, haze);
    this.rain.update(this.time, this.camera, p.v, this.city.rain);
    if (step && this.city.wet.value > 0.55 && !this.fall && p.v > 15) this.bits.add(p.x + (Math.random() - 0.5) * 0.3, 0.15, z + 1, (Math.random() - 0.5) * 2.5, 1.2 + Math.random(), -p.v * 0.6, 0.5, 0.35, SPRAY, SPRAY, 0.35, 3, 1.5, 0.25);
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }

  // Soft shine round every lamp, and its streak in the wet road
  drawGlows(sim, t, scale, haze) {
    const { glows: g, wetGlows: w } = this, night = 0.1 + this.city.night * 0.9, wet = this.city.wet.value, eye = this.camera.position.z;
    g.begin(); w.begin();
    const shine = (x, y, z, size, c, k) => {
      if (z > eye + 1 || z < eye - 230) return;
      g.put(x, y, z, size, c.r * k, c.g * k, c.b * k, 0, 0, 1);
      if (wet > 0.15) w.put(x, -y, z, Math.min(size * 1.7, 7), c.r * k * wet * 2.2, c.g * k * wet * 2.2, c.b * k * wet * 2.2, 0, 0, 2);
    };
    for (const piece of this.city.live.values()) for (const l of piece.userData.lamps) if (l.face !== -1) shine(l.x, l.y, piece.position.z + l.z, l.size, l.color, 0.55 * night);
    const lampsOf = (m) => {
      for (const l of m.userData.lamps) {
        // Lamps on the far side of a vehicle do not shine at the camera
        if (Math.abs(l.z) > 0.4) { const c = Math.cos(m.rotation.y); if (l.z * c < 0 && Math.abs(c) > 0.5) continue; }
        V.set(l.x, l.y, l.z + Math.sign(l.z) * 0.12);
        m.updateMatrixWorld();
        m.localToWorld(V);
        shine(V.x, V.y, V.z, l.size, l.color, 0.8 * night);
      }
      const b = m.userData.beacons;
      if (b) b.forEach((o, i) => { if (!o.visible) return; V.copy(o.position); m.localToWorld(V); shine(V.x, V.y + 0.05, V.z + 0.2, (1.6 + this.city.night * 1.8) * o.scale.x, i ? BLUE : RED, 0.55 + this.city.night * 0.5); });
    };
    for (const e of this.models.values()) lampsOf(e.m);
    // Dust floating in the low sun
    const cam = this.camera.position;
    for (let i = 0; i < 46; i++) {
      const a = i * 12.9898, f = (k) => { const v = Math.sin(a * k) * 43758.5; return v - Math.floor(v); };
      const mz = ((f(1) * 34 + cam.z) % 34 + 34) % 34;
      g.put((f(2) - 0.5) * 22 + Math.sin(t * 0.5 + i) * 0.4, 0.3 + f(3) * 4.5 + Math.sin(t * 0.7 + i * 2) * 0.2, cam.z - 2 - mz, 0.025 + f(4) * 0.03, 0.5, 0.34, 0.18, 0, 0, 1);
    }
    if (this.player.visible && !this.inside) lampsOf(this.player);
    g.end(scale, haze * 0.8); w.end(scale, haze * 0.8);
    let cop = null;
    for (const c of sim.cops) if (!cop || Math.abs(c.d - sim.p.d) < Math.abs(cop.d - sim.p.d)) cop = c;
    this.splash.visible = !!cop;
    if (cop) {
      this.splash.position.set(cop.x, 0.05, -cop.d);
      this.splash.scale.set(15, 15, 1);
      this.splash.material.color.copy(Math.floor(t * 4) % 2 ? RED : BLUE);
      this.splash.material.opacity = 0.05 + this.city.night * 0.3;
    }
  }

  // Red circles on the ground show where something lands. The inner disc fills as it falls.
  drawStrikes(sim, t, step) {
    let n = 0;
    for (const s of sim.strikes) {
      const mk = (this.marks[n++] ||= this.newMark());
      const f = 1 - s.t / s.T;
      mk.ring.visible = mk.disc.visible = mk.wall.visible = true;
      mk.wall.position.set(s.x, 0.45, -s.d);
      mk.wall.scale.set(s.r, 1, s.r);
      mk.ring.position.set(s.x, 0.07, -s.d);
      mk.disc.position.set(s.x, 0.06, -s.d);
      mk.ring.scale.setScalar(s.r);
      mk.disc.scale.setScalar(Math.max(0.01, s.r * f));
      const chasing = s.kind === 'missile' && !s.locked;
      mk.ring.material.color.set(chasing || s.kind === 'molotov' ? '#ffb400' : '#ff1f1f').multiplyScalar(1.3);
      if (s.kind === 'bullet') continue;
      const c = sim.chopper;
      const from = s.from || (s.src ||= { x: (s.x > 0 ? -1 : 1) * 16, d: 95 });
      const fd = s.from ? from.d : s.d + from.d;
      this.sync([s], (o) => o.kind, step, (o, g) => {
        const y = s.from?.y ? s.from.y * (1 - f) + 0.4 : s.from ? 2.2 + Math.sin(f * Math.PI) * 7 - f * 1.8 : 42 * (1 - f * f) + 0.4;
        const x = from.x + (s.x - from.x) * f, d = fd + (s.d - fd) * f;
        V.set(x, y, -d);
        g.lookAt(V.x * 2 - g.position.x, V.y * 2 - g.position.y, V.z * 2 - g.position.z);
        if (s.kind === 'missile') g.rotateY(Math.PI);
        if (s.kind === 'molotov') g.rotation.set(t * 11, 0, t * 5);
        g.position.copy(V);
        if (step) this.bits.smoke(x, y, -d, 0, s.kind === 'missile' ? 0.8 : 0.45, 0.8, 0);
      });
    }
    for (; n < this.marks.length; n++) this.marks[n].ring.visible = this.marks[n].disc.visible = this.marks[n].wall.visible = false;
  }

  newMark() {
    const mk = (geo, color, opacity) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 2;
      this.scene.add(m);
      return m;
    };
    // A low glowing wall, because flat circles are hard to see from the saddle
    const wall = mk(new THREE.CylinderGeometry(1, 1, 0.9, 32, 1, true), '#ff2a1f', 0.28);
    wall.rotation.x = 0;
    wall.material.side = THREE.DoubleSide;
    return { wall, ring: mk(new THREE.RingGeometry(0.86, 1, 40), '#ff1f1f', 1), disc: mk(new THREE.CircleGeometry(1, 32), '#ff1f1f', 0.38) };
  }

  moveCamera(p, z, dt, playing) {
    const tall = this.camera.aspect < 0.8;
    const fast = THREE.MathUtils.clamp((p.v - 20) / 40, 0, 1);
    this.camX = (this.camX ?? 2) + (p.x - (this.camX ?? 2)) * Math.min(1, dt * 13);
    const fov = this.inside ? (tall ? 82 : 64) + fast * (this.still ? 3 : 14) : (tall ? 74 : 60) + fast * (this.still ? 4 : 17);
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 4);
    this.shake *= Math.exp(-dt * 5);
    const k = this.still ? 0 : this.shake;
    const r = () => (Math.random() - 0.5) * k;
    if (!playing && !this.fall) {
      // Behind the start card: a slow look at the bike waiting at the light
      const a = 0.55 + Math.sin(performance.now() / 5000) * 0.18;
      // On wide screens the menu covers the left side: put the bike in the middle of what is left
      const free = (R) => (tall ? 0 : Math.min(480 / innerWidth, 0.54) * R * Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect);
      if (this.shop) { // in the garage: close, slowly walking around the bike
        const q = performance.now() / 2600, R = tall ? 5 : 3.5, side = free(R);
        const px = p.x + Math.sin(q) * R, pz = z + Math.cos(q) * R;
        this.camera.position.set(px, 1.45, pz);
        // The panel is on the left (or below on a tall phone), so the bike sits right of the middle (or higher)
        this.camera.lookAt(p.x - Math.cos(q) * side, tall ? -0.72 : 0.8, z + Math.sin(q) * side);
        this.camera.updateProjectionMatrix();
        return;
      }
      const R = tall ? 4.7 : 4, side = free(R);
      this.camera.position.set(p.x + Math.sin(a) * R, 1.5, z + Math.cos(a) * R);
      this.camera.lookAt(p.x - Math.cos(a) * side, tall ? 0.72 : 0.95, z + Math.sin(a) * side);
    } else if (this.inside) {
      // Rider's eyes: lean with the bike, look into the turn
      const l = this.lean * 0.75, h = 1.53, q = k * 0.16, hum = this.still ? 0 : Math.sin(this.time * 31) * 0.0016 * fast;
      this.camera.position.set(p.x - Math.sin(l) * h + r() * 0.12, p.y + Math.cos(l) * h + hum + p.wheel * 0.16 + r() * 0.12, z + 0.16);
      this.camera.rotation.set((tall ? -0.17 : -0.12) + p.wheel * 0.13 + (p.tilt || 0) * 0.6 + (this.still ? 0 : p.flip) + (Math.random() - 0.5) * q * 0.2, -p.vx * 0.016, l * (this.still ? 0.3 : 0.62), 'YXZ');
    } else {
      this.camY = (this.camY || 0) + (p.y * 0.8 - (this.camY || 0)) * Math.min(1, dt * 6);
      this.camera.position.set(this.camX + r(), (tall ? 3.9 : 2.75) + this.camY + r() + p.wheel * 0.3, z + (tall ? 7 : 5.3) + fast * 0.7 + r());
      this.camera.lookAt(this.camX + (p.x - this.camX) * 0.4 + r() * 0.5, (tall ? 1.2 : 1.35) + this.camY * 0.7, z - 12);
      this.camera.rotateZ(this.still ? 0 : this.lean * 0.09);
    }
    this.camera.updateProjectionMatrix();
  }

  // Where a point of the road is on screen, for the score notes
  toScreen(x, d, y = 2.2) {
    const ahead = Math.max(0, this.camera.position.z + d - 4) ** 2;
    x += bend.value.x * ahead; y += bend.value.y * ahead;
    V.set(x, y, -d).project(this.camera);
    return { x: (V.x * 0.5 + 0.5) * innerWidth, y: (-V.y * 0.5 + 0.5) * innerHeight, ok: V.z < 1 };
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const PURPLE = new THREE.Color('#e06ac0'), RED = new THREE.Color('#ff1020'), BLUE = new THREE.Color('#1c48ff'), SPRAY = new THREE.Color('#aab4c4'), STAR = new THREE.Color('#ffe14a');
