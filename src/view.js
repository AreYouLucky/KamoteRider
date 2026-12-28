// Draws what the rules say: borrows a model for each thing in the sim and moves it.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Garage, makePlayer, setDetail, parcel, passenger } from './models.js';
import { noDraw } from './shape.js';
import { PEOPLE } from './company.js';
import { GOODS } from './errands.js';
import { FIT } from './bikes.js';
import { City, REFLECTION, rush, oneWay } from './city.js';
import { stage } from './stage.js';
import { MotionBlur, EdgeBlur } from './blur.js';
import { Cockpit } from './cockpit.js';
import { Sprites, Wind, Rain } from './fx.js';
import { Crowd, Wreckage, Blaze } from './action.js';
import { Tumble, Hulks, HALF } from './wreck.js';
import { softDot, setAnisotropy } from './textures.js';
import { onRoad, chord } from './look.js';
import { PERK } from './perks.js';
import { landOf, inCity, WORLDS } from './lands.js';
import { twister } from './props.js';

const MAX_BITS = 700;
const Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

const MOTES = Float32Array.from({ length: 46 * 4 }, (_, i) => { const v = Math.sin(Math.floor(i / 4) * 12.9898 * (i % 4 + 1)) * 43758.5; return v - Math.floor(v); });
// Sparks, fire and smoke
// All of them live in one block of numbers that is made once: nothing is built or thrown away while riding
const [X, Y, Z, VX, VY, VZ, SIZE, LIFE, MAX, GAIN, FALL, GROW, COVER, HEAT, DRAG, STREAK, SPIN, TURN, WIDE] = Array.from({ length: 19 }, (_, i) => i);
class Bits {
  constructor(scene) {
    this.sprites = new Sprites(scene, MAX_BITS, 3);
    this.f = new Float32Array(MAX_BITS * WIDE); this.from = new Array(MAX_BITS).fill(DARK); this.to = new Array(MAX_BITS).fill(DARK);
    this.clouds = new Uint16Array(MAX_BITS);
    this.next = 0;
    this.day = 1; // how much light falls on the smoke
    this.rich = 1; // fewer clouds on slow graphics: they cost the most
  }
  // cover 0 = pure light (sparks), more = a cloud. grow = how much it swells. x = { heat, drag, streak }
  add(x, y, z, vx, vy, vz, size, life, from, to, gain = 1, g = 9, grow = 0, cover = 0, extra) {
    const n = (this.next = (this.next + 1) % MAX_BITS), i = n * WIDE, f = this.f;
    f[i + X] = x; f[i + Y] = y; f[i + Z] = z; f[i + VX] = vx; f[i + VY] = vy; f[i + VZ] = vz; f[i + SIZE] = size; f[i + LIFE] = f[i + MAX] = life; f[i + GAIN] = gain; f[i + FALL] = g; f[i + GROW] = grow; f[i + COVER] = cover;
    f[i + HEAT] = extra?.heat || 0; f[i + DRAG] = extra?.drag ?? 1.6; f[i + STREAK] = extra?.streak || 0; f[i + SPIN] = Math.random() * 6; f[i + TURN] = (Math.random() - 0.5) * 0.9;
    this.from[n] = from; this.to[n] = to;
  }
  smoke(x, y, z, vz, size, life, dark = 1) { this.add(x, y, z, (Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.6, vz, size, life, dark ? DARK : DUST, dark ? SMOKE : DUST, 1, -0.6, 2.2, dark ? 0.8 : 0.45); }
  // One lick of flame that turns to smoke
  fire(x, y, z, vz, size) { this.add(x, y, z, (Math.random() - 0.5) * 0.9, 2.2 + Math.random() * 1.8, vz, size, 0.7 + Math.random() * 0.5, SOOT, DARK, 1, -1.5, 1.1, 0.85, HOT); }
  boom(x, z, size, vz, y = 1.2) {
    const r = () => Math.random() - 0.5, much = size * this.rich;
    this.add(x, y, z, 0, 0, vz * 0.5, 15 * size, 0.13, FLASH, FIRE, 6, 0, 0.6);
    // The ball of fire: thrown out fast, stopped by the air, then rising and going black
    for (let i = 0; i < 11 * much; i++) {
      const a = Math.random() * 6.3, up = Math.random(), k = (6 + Math.random() * 5) * size;
      this.add(x + r() * size, y + r() * 0.6, z + r() * size, Math.cos(a) * k * (1 - up * 0.6), 2 + up * k * 0.95, Math.sin(a) * k * (1 - up * 0.6) + vz * 0.4, 2.1 * size, 0.9 + Math.random() * 0.8, SOOT, DARK, 1, -2.4, 1.35, 0.97, { heat: 1.25, drag: 3.4 });
    }
    for (let i = 0; i < 6 * much; i++) this.add(x + r() * 2 * size, y + 0.6, z + r() * 2 * size, r() * 2.5, 3.5 + Math.random() * 3.5, r() * 2.5 + vz * 0.2, 2.1 * size, 2 + Math.random() * 1.4, SOOT, SMOKE, 1, -0.9, 2, 0.85, { heat: 0.55, drag: 1.1 });
    // Dust rushing out along the road
    if (y < 3) for (let i = 0; i < 12 * much; i++) { const a = i / (12 * much) * 6.3, k = 13 * size; this.add(x + Math.cos(a), 0.35, z + Math.sin(a), Math.cos(a) * k, 0.7, Math.sin(a) * k + vz * 0.3, 1.1 * size, 0.7 + Math.random() * 0.5, DUST, DUST, 1, -0.4, 2.2, 0.42, { drag: 3 }); }
    for (let i = 0; i < 24 * much; i++) this.add(x, y, z, r() * 30, 4 + Math.random() * 15, r() * 26 + vz, 0.34, 0.5 + Math.random() * 0.7, SPARK, EMBER, 7, 18, 0, 0, { streak: 1 });
    for (let i = 0; i < 9 * much; i++) this.add(x + r() * 3, y + 1, z + r() * 3, r() * 5, 4 + Math.random() * 4, r() * 5 + vz * 0.3, 0.1, 1.6 + Math.random() * 1.4, SPARK, EMBER, 4, 1.2);
  }
  sparks(x, y, z, n, vz) {
    for (let i = 0; i < n; i++) this.add(x, y, z, (Math.random() - 0.5) * 13, Math.random() * 6, (Math.random() - 0.5) * 9 + vz, 0.24, 0.3 + Math.random() * 0.35, SPARK, EMBER, 7, 14, 0, 0, { streak: 1 });
  }
  update(dt, scale, haze) {
    const o = this.sprites, { f, clouds, pos, col, shape } = { f: this.f, clouds: this.clouds, pos: o.pos, col: o.col, shape: o.shape };
    let far = 0, n = 0;
    for (let q = 0; q < MAX_BITS; q++) {
      const i = q * WIDE;
      if (f[i + LIFE] <= 0) continue;
      f[i + LIFE] -= dt;
      if (f[i + LIFE] <= 0) continue;
      f[i + VY] -= f[i + FALL] * dt;
      if (f[i + COVER]) { const k = Math.exp(-dt * f[i + DRAG]); f[i + VX] *= k; f[i + VZ] *= k; }
      if (f[i + HEAT]) f[i + VY] *= Math.exp(-dt * f[i + DRAG] * 0.6);
      f[i + X] += f[i + VX] * dt; f[i + Y] += f[i + VY] * dt; f[i + Z] += f[i + VZ] * dt;
      if (f[i + Y] < 0.08) { f[i + Y] = 0.08; f[i + VY] *= -0.35; }
      if (f[i + COVER]) { // clouds from far to near
        let k = far++; const z = f[i + Z];
        while (k > 0 && f[clouds[k - 1] * WIDE + Z] > z) { clouds[k] = clouds[k - 1]; k--; }
        clouds[k] = q;
      }
    }
    for (let k = 0; k < far; k++, n++) {
      const q = clouds[k], i = q * WIDE, t = f[i + LIFE] / f[i + MAX], age = 1 - t, s = f[i + SIZE] * (1 + (1 - t * t) * f[i + GROW]) * 1.25, a = this.to[q].g, b = this.from[q].g;
      pos[n * 3] = f[i + X]; pos[n * 3 + 1] = Math.max(f[i + Y], s * 0.3); pos[n * 3 + 2] = f[i + Z];
      col[n * 4] = f[i + HEAT] * Math.max(0, 1 - age * 1.7) ** 0.7; col[n * 4 + 1] = (a + (b - a) * t) * f[i + GAIN] * this.day; col[n * 4 + 2] = age * age * 0.95; col[n * 4 + 3] = f[i + COVER] * Math.min(1, t * 3) * Math.min(1, age * 14 + 0.25);
      shape[n * 3] = s; shape[n * 3 + 1] = f[i + SPIN] + f[i + TURN] * age * f[i + MAX]; shape[n * 3 + 2] = 3;
    }
    // Then everything that only shines
    for (let q = 0; q < MAX_BITS; q++) {
      const i = q * WIDE;
      if (f[i + LIFE] <= 0 || f[i + COVER]) continue;
      const t = f[i + LIFE] / f[i + MAX], grow = f[i + GROW], k = f[i + GAIN] * t, a = this.to[q], b = this.from[q], streak = f[i + STREAK];
      pos[n * 3] = f[i + X]; pos[n * 3 + 1] = f[i + Y]; pos[n * 3 + 2] = f[i + Z];
      col[n * 4] = (a.r + (b.r - a.r) * t) * k; col[n * 4 + 1] = (a.g + (b.g - a.g) * t) * k; col[n * 4 + 2] = (a.b + (b.b - a.b) * t) * k; col[n * 4 + 3] = 0;
      shape[n * 3] = f[i + SIZE] * (grow ? 1 + (1 - t) * grow : 0.4 + t * 0.6) * (streak ? 1.7 : 1); shape[n * 3 + 1] = streak ? Math.atan2(f[i + VX], f[i + VY] - f[i + VZ] * 0.12) : f[i + SPIN]; shape[n * 3 + 2] = streak ? 2 : 1;
      n++;
    }
    o.n = n; o.end(scale, haze);
  }
}
const HOT = { heat: 1.1, drag: 1.4 };
const FIRE = new THREE.Color('#ffc65a'), EMBER = new THREE.Color('#ff4a12'), SPARK = new THREE.Color('#ffe2a0');
const FOAM = new THREE.Color('#e6f4f6'), DUST = new THREE.Color('#a39584'), SMOKE = new THREE.Color('#4a4648'), DARK = new THREE.Color('#121113'), SOOT = new THREE.Color('#2a2320'), FLASH = new THREE.Color('#ffe6b8');

function weakGraphics() {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !name || /intel|swiftshader|basic render|vega \d|radeon\(tm\) graphics/i.test(name);
}

const SPOT = new THREE.Vector3();
// How much a picture may cost. From the bottom: phones that struggle, up to a real graphics card.
// pixels = how many are worked out, shadows = real ones (without: the soft spot under each vehicle stays), edges = blur at the sides, glow = everything on
const LEVELS = [
  { pixels: 2.6e5, shadows: false, edges: false }, { pixels: 3.8e5, shadows: false, edges: false }, { pixels: 5.6e5, shadows: false, edges: true },
  { pixels: 7e5, shadows: true, edges: true }, { pixels: 1.05e6, shadows: true, edges: true }, { pixels: 1.7e6, shadows: true, edges: true }, { pixels: 4e6, shadows: true, edges: false, glow: true },
];
const FAST = 1, PHONE = 2, SMALL = 4, STRONG = 6;
const COATS = [null, '#1f63d0', '#d8340f', '#2f9a55', '#e0479a', '#17181c', '#f2f2f2'];
export class View {
  constructor(canvas, touch) {
    this.touch = touch;
    // The glow effect is too slow for phones and for graphics built into the processor.
    const light = touch || weakGraphics();
    this.light = light;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: light, powerPreference: 'high-performance' });
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking for errors makes the browser wait
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.toneMappingExposure = 0.74;
    setAnisotropy(Math.min(light ? 4 : 16, this.renderer.capabilities.getMaxAnisotropy()));
    this.ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.06, 700);
    this.sharks = []; this.fish = [];
    this.city = new City(this.scene, this.renderer, light);
    this.garage = new Garage(this.scene);
    this.bits = new Bits(this.scene);
    this.glows = new Sprites(this.scene, 420, 2);
    this.wetGlows = new Sprites(this.scene, 420, -2); // seen through the road, as reflections
    this.wind = new Wind(this.scene);
    this.rain = new Rain(this.scene, light ? 500 : 1100);
    this.crowd = new Crowd(this.scene);
    this.hulks = new Hulks(this.scene, (m) => this.garage.give(m), this.bits);
    this.wreckage = new Wreckage(this.scene, light);
    this.blaze = new Blaze(this.scene);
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
    this.twister = twister(); this.scene.add(this.twister);
    this.mark = this.flat(new THREE.RingGeometry(0.86, 1, 40), '#ffc42e', 0.9, false); this.mark.visible = false; // under the officer a kick would reach
    this.splash = this.flat(new THREE.PlaneGeometry(1, 1), '#ffffff', 0.5); // police light thrown on the road
    this.spot = this.flat(new THREE.CircleGeometry(4.2, 32), '#bcd4ff', 0.55);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.2, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
    this.scene.add(this.beam);
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.5, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5fc8ff').multiplyScalar(4) }));
    this.flame.rotation.x = Math.PI / 2;
    this.scene.add(this.flame);
    this.marks = [];
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), new THREE.MeshBasicMaterial({ color: '#17181a' }));
    this.scene.add(this.cable);

    if (light) this.crowd.body.castShadow = this.crowd.leg.castShadow = false; // a fifth of all triangles, for shadows nobody sees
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

  // For the loading screen: build one of every model, then draw them all once, so that no wave starts with a stutter
  *warm() { this.rows = []; for (const [kind, n] of this.garage.kinds()) yield () => { const m = this.garage.take(kind, n); m.visible = false; this.rows.push(m); }; }
  async ready(sim, tell) {
    // The first piece of every land, so that no new land starts with a stop
    this.city.prepare(sim.p.d);
    const all = this.rows, show = (m) => { m.visible = true; m.position.set(0, 0, -sim.p.d - 26); };
    this.render(sim, 1 / 60, true); // the street and the rider first
    if (this.mode === 'auto') this.measure(sim); // now, because everything is prepared for the way of drawing that was chosen
    // Shadows as well, also when they are off: they may come on between two rides
    const map = this.renderer.shadowMap, on = map.autoUpdate; map.autoUpdate = true;
    for (let i = 0; i < all.length; i += 9) {
      const some = all.slice(i, i + 9);
      for (const near of [true, false]) { for (const m of some) { show(m); m.userData.isNear = null; setDetail(m, near); } this.render(sim, 1 / 60, true); }
      for (const m of some) this.garage.give(m);
      tell?.(i / all.length); await new Promise((r) => setTimeout(r));
    }
    // Everything that is hidden most of the time, once: reflections in the wet road, the twister, rings, beams. Otherwise the first rain stops the game for a moment
    // Also what lies outside the picture (nuke, blast rings) and the view over the handlebars: the chip needs up to a second for each new kind of surface
    const hidden = [], culled = [], cast = [], cam = this.camera.layers.mask;
    this.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } if (o.userData.throws && !o.castShadow) { cast.push(o); o.castShadow = true; } });
    this.camera.layers.enableAll(); if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera); this.camera.layers.mask = cam;
    map.autoUpdate = on;
    for (const o of hidden) o.visible = false;
    for (const o of culled) o.frustumCulled = true;
    for (const o of cast) o.castShadow = false;
    await new Promise((r) => setTimeout(r));
    this.eyes = true; this.render(sim, 1 / 60, true); this.eyes = false; this.render(sim, 1 / 60, true);
    this.rows = null; this.reset();
  }

  resize() {
    const [w, h] = this.film || [stage.W, stage.H];
    const ratio = this.film ? 1 : Math.min(this.ratio, Math.sqrt(this.pixels / (w * h)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
  }

  // After the graphics chip has lost everything: the painted skies and reflections. The rest comes back by itself.
  repaint() { this.city.makeSkylights(); this.city.heaven.fresh = true; if (this.renderer.shadowMap.autoUpdate) this.renderer.shadowMap.needsUpdate = true; this.setLevel(Math.max(0, Math.min(this.level, 3) - 1), true); this.can = this.level; }

  // auto = as good as this device can do smoothly, best = everything on, fast = as light as possible
  setGraphics(mode) {
    this.mode = mode;
    this.setLevel(mode === 'best' ? STRONG : mode === 'fast' ? FAST : Math.min(this.can ?? 9, this.touch ? PHONE : this.light ? SMALL : STRONG), true);
  }
  // Turning the glow on or off means preparing every surface anew, which stops the picture. So that only happens when fresh = true, never because a ride gets slow
  setLevel(n, fresh) {
    const L = LEVELS[(this.level = n)];
    this.pixels = this.mode === 'best' ? 5e6 : L.pixels; this.plain = !L.edges;
    this.late = this.count = 0;
    this.city.ahead = n > 1 ? 10 : 8;
    this.bits.rich = [0.3, 0.36, 0.45, 0.5, 0.55, 0.7, 1][n]; // smoke and sparks
    // Without shadows the map stays as it is, pushed off the road: everything counts as lit, and nothing has to be built anew
    this.renderer.shadowMap.autoUpdate = L.shadows; if (!L.shadows) this.city.sun.shadow.matrix.makeTranslation(9, 9, 9);
    if (L.glow && !this.composer && fresh) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.renderTarget1.depthTexture = new THREE.DepthTexture(4, 4); this.composer.renderTarget2.depthTexture = new THREE.DepthTexture(4, 4);
      if (!this.still) this.composer.addPass((this.smear = new MotionBlur(this.camera)));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.14, 0.5, 1.4));
      this.composer.addPass(new OutputPass());
    } else if (!L.glow && this.composer && fresh) { this.composer.dispose(); this.composer = this.smear = null; }
    this.resize();
  }

  // On the loading screen: draw a few pictures, wait for the graphics chip each time, and go down until there is room to spare
  measure(sim) {
    const gl = this.renderer.getContext(), one = new Uint8Array(4), draw = () => { const t = performance.now(); this.render(sim, 1 / 240, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return performance.now() - t; };
    this.took = [];
    for (;;) {
      draw(); draw();
      const ms = [0, 0, 0, 0, 0].map(draw).sort((a, b) => a - b)[2];
      this.took.push([this.level, +ms.toFixed(1)]);
      if (ms < 14.2 || this.level <= (this.touch ? 1 : 0)) break; // 16.7 is the limit for 60 pictures a second
      this.setLevel(this.level - 1, true);
    }
    this.can = this.level;
  }

  // While riding: too many late pictures, and it goes down one step. Up again only between two rides, after a long smooth one (reset).
  // The step itself can stop the picture for a moment. So one long gap is no reason for it, and during a boss fight only a ride that is slow nearly all the time.
  watchSpeed(dt, boss) {
    if (this.mode !== 'auto' || dt > 0.25) return;
    const n = dt > 0.06 ? 6 : 1; // very slow: help comes after a second, not after ten
    this.count += n; if (dt > 1 / 48) this.late += n;
    if (this.count < 90) return;
    if (this.late > (boss ? 70 : 27) && this.level) { this.can = this.level - 1; if (this.tried) this.top = this.can; this.smooth = 0; this.setLevel(this.can); } else { this.smooth = this.late < 4 ? (this.smooth || 0) + 1 : 0; this.count = this.late = 0; }
  }

  // The bike and rider as they come out of the garage
  setRider(look) {
    const old = this.player;
    this.setMount(null);
    this.fit = FIT[look?.bike] || FIT.moto;
    this.player = makePlayer(look);
    this.player.traverse((o) => { o.frustumCulled = !!(o.shade || o.material === noDraw); });
    if (old) {
      this.player.position.copy(old.position);
      this.scene.remove(old);
      old.userData.rider.root.removeFromParent();
      old.userData.rider.dispose();
      old.traverse((o) => o.geometry?.dispose());
    }
    this.scene.add(this.player);
    this.rider = this.player.userData.rider;
    this.parcels = {}; this.mates = {}; this.coat = -1;
    for (const k in PEOPLE) { const g = (this.mates[k] = passenger(k, this.fit)); g.visible = false; g.traverse((o) => { o.frustumCulled = o.material === noDraw; }); this.player.add(g); }
    for (const k in GOODS) { const g = (this.parcels[k] = parcel(k)); g.position.set(0, this.fit.hips[0] - 0.02, this.fit.hips[1] + 0.5); g.visible = false; g.traverse((o) => { o.frustumCulled = o.material === noDraw; }); this.player.add(g); }
    if (this.cockpit) { this.scene.remove(this.cockpit.root); this.cockpit.root.traverse((o) => o.geometry?.dispose()); }
    this.cockpit = new Cockpit(this.scene, look?.paint);
    this.cockpit.root.visible = false;
  }

  // The package behind the seat. It wobbles with the bike and more when it is damaged
  load(sim) {
    const j = sim.job, all = this.parcels, m = sim.mate;
    for (const k in all) all[k].visible = j?.kind === k;
    for (const k in this.mates) this.mates[k].visible = m?.kind === k && !sim.ride.stolen;
    if (m && !sim.ride.stolen) { const g = this.mates[m.kind]; g.position.y = Math.abs(Math.sin(sim.time * 9)) * 0.012; g.rotation.z = -(this.rider?.s.bank.x || 0) * 0.13; }
    if (this.coat !== sim.jacket) { this.coat = sim.jacket; this.rider.wear(COATS[sim.jacket ? 1 + (sim.jacket - 1) % (COATS.length - 1) : 0]); }
    if (!j) return;
    const g = all[j.kind], hurt = 1 - Math.max(0, j.care);
    g.rotation.set(0, 0, Math.sin(sim.time * 11) * 0.02 + hurt * (0.16 + Math.sin(sim.time * 17) * 0.05) - sim.p.vx * 0.008);
    g.scale.set(1 + hurt * 0.12, 1 - hurt * 0.25, 1 + hurt * 0.12);
    g.position.set(0, this.fit.hips[0] + (m ? 0.86 : -0.02), this.fit.hips[1] + (m ? 0.38 : 0.5)); // with somebody on the back seat it rides on their head
  }

  // Swap the own bike for a stolen one. The own bike is only hidden. null = back on the own bike
  setMount(kind, id = 0) {
    if (this.mount) { this.mount.position.set(0, 0, 0); this.scene.add(this.mount); this.garage.give(this.mount); this.mount = null; }
    this.mountKind = kind;
    if (!kind) return;
    this.mount = this.garage.take(`${kind}Ride`, id);
    this.mount.userData.isNear = null;
    setDetail(this.mount, true);
    this.player.add(this.mount);
  }

  reset() {
    if (this.mode === 'auto' && this.smooth > 25 && this.level < Math.min(this.top ?? 9, this.touch ? 3 : this.light ? SMALL : this.composer ? STRONG : STRONG - 1)) { this.smooth = 0; this.tried = true; this.can = this.level + 1; this.setLevel(this.can); }
    this.setMount(null);
    for (const e of this.models.values()) this.garage.give(e.m);
    this.models.clear();
    this.player.visible = true;
    this.player.rotation.set(0, 0, 0);
    this.fall = this.rider.fall = this.rider.at = null;
    this.player.add(this.rider.root);
    this.camX = 2;
    this.toFire = []; this.thrown = [];
    this.jolts = new Map();
    this.blaze.age = 9;
    this.flare = 0;
    this.wreckage.reset();
    this.hulks.clear();
  }

  handle(e, sim) {
    const p = sim.p;
    if (e.type === 'ride_do' && e.kind === 'friend') this.thrown.push({ id: 2e6 + this.frame, x: p.x, d: p.d, to: e, t: 0 });
    else if (e.type === 'ride_do' && e.kind === 'mechanic') this.bits.sparks(p.x, 0.6, -p.d + 0.6, 14, -p.v);
    else if (e.type === 'escape' && e.how === 'jacket') for (let i = 0; i < 26; i++) this.bits.add(p.x + (Math.random() - 0.5), 1 + Math.random(), -p.d, (Math.random() - 0.5) * 7, Math.random() * 5, -p.v + (Math.random() - 0.5) * 5, 0.3, 0.5, STAR, SPARK);
    else if (e.type === 'weak') { this.bits.sparks(e.x, 1.6, -e.d + 2, 30, -p.v * 0.6); this.shake = Math.max(this.shake || 0, 0.5); }
    else if (e.type === 'ruined') for (let i = 0; i < 24; i++) this.bits.add(p.x, 1.1, -p.d + 0.7, (Math.random() - 0.5) * 6, Math.random() * 6, -p.v * 0.6 + (Math.random() - 0.5) * 5, 0.35, 0.7, STAR, SPARK);
    if (e.type === 'eject') { // what was stolen goes its own way
      const m = this.mount;
      if (m) {
        this.player.updateMatrixWorld();
        this.scene.attach(m);
        const kind = `${e.kind}Ride`;
        this.mount = null;
        this.hulks.add(m, kind, { burn: true, up: 8, vz: -e.v * 0.7, vx: (Math.random() - 0.5) * 8 });
        this.setMount(null);
      }
    } else if (e.type === 'steal') for (let i = 0; i < 18; i++) this.bits.add(p.x, 1.2, -p.d, (Math.random() - 0.5) * 9, Math.random() * 7, -p.v + (Math.random() - 0.5) * 5, 0.28, 0.5, STAR, SPARK, 4, 8);
    else if (e.type === 'boom') {
      this.ruin(e);
      this.bits.boom(e.x, -e.d, e.size, -(e.v || 0), e.y ?? 1.2);
      this.wreckage.boom(e.x, e.y ?? 1, -e.d, e.size, -(e.v || 0));
      this.shake = Math.max(this.shake, e.size * 0.75 / (1 + Math.abs(e.d - p.d) / 14));
      if (e.kind === 'fireworks' || e.kind === 'cracker') this.sparkle(e, e.kind === 'cracker' ? 26 : 70);
    } else if (e.type === 'smash') this.smash(e, p);
    else if (e.type === 'mad') { this.shake = Math.max(this.shake, 0.5); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.3; this.bits.add(p.x, 0.9, -p.d, Math.cos(a) * 9, 1 + Math.random() * 6, -p.v + Math.sin(a) * 9, 0.4, 0.7, FIRE, SPARK, 5, 5); } }
    else if (e.type === 'swirl') { this.shake = Math.max(this.shake, 0.5); for (let i = 0; i < 22; i++) this.bits.add(p.x + (Math.random() - 0.5) * 3, Math.random() * 3, -p.d + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 14, 3 + Math.random() * 8, -p.v, 1, 0.9, DUST, DUST, 1, 1, 2, 0.6); }
    else if (e.type === 'flat') { this.jolt = 0.8; this.bits.sparks(p.x, 0.15, -p.d, 20, -p.v * 0.6); for (let i = 0; i < 5; i++) this.bits.smoke(p.x, 0.2, -p.d + 0.5, -p.v * 0.7, 0.6, 0.6, 0); }
    else if (e.type === 'crash') this.bits.sparks(e.x, 0.8, -e.d, 14, -p.v * 0.5);
    else if (e.type === 'fuel') this.bits.sparks(e.x, 1, -e.d, 14, -p.v * 0.8);
    else if (e.type === 'hit') { this.shake = Math.max(this.shake, 0.25 + e.damage / 70); this.jolt = Math.min(1.1, 0.5 + e.damage / 45); this.bits.sparks(p.x, 0.7, -p.d, 16, -p.v * 0.7); }
    else if (e.type === 'bump') { this.shake = Math.max(this.shake, 0.15 + e.power * 0.3); this.jolt = Math.max(this.jolt || 0, 0.35 + e.power * 0.4); this.bits.sparks(e.x, 0.7, -e.d, 8 + e.power * 10, -p.v * 0.7); }
    else if (e.type === 'bullet') this.bits.sparks(e.x, 0.2, -e.d, 7, 0);
    else if (e.type === 'fire') this.bits.boom(e.x, -e.d + 5, 0.6, 0);
    else if (e.type === 'kamote') for (let i = 0; i < 6; i++) this.bits.add(e.x, 1, -e.d, (Math.random() - 0.5) * 7, Math.random() * 6, -p.v, 0.3, 0.4, PURPLE, PURPLE, 4, 10);
    else if (e.type === 'shot' || e.type === 'launch') this.toFire.push({ e, wait: 0.09 }); // the gun comes up first
    else if (e.type === 'gate') for (let i = 0; i < 60; i++) { const c = SHOW[i % SHOW.length]; this.bits.add((i % 2 ? 1 : -1) * 8.6, 0.5 + Math.random() * 5, -e.at || -p.d - 6, (i % 2 ? -1 : 1) * Math.random() * 9, 3 + Math.random() * 7, -p.v * 0.8, 0.22, 1.1, c, c, 3, 7); }
    else if (e.type === 'trick') for (let i = 0; i < 10; i++) this.bits.add(p.x, 1 + p.y, -p.d, (Math.random() - 0.5) * 7, Math.random() * 4, -p.v, 0.2, 0.4, STAR, SPARK, 4, 5);
    else if (e.type === 'zap') this.zap = e.way;
    else if (e.type === 'throw') this.rider.throwAge = 0;
    else if (e.type === 'perk') { const c = new THREE.Color(PERK[e.kind][2]); for (let i = 0; i < 70; i++) this.bits.add(e.x + (Math.random() - 0.5) * 4, 0.4 + Math.random() * 4.5, -e.d - 2, (Math.random() - 0.5) * 7, Math.random() * 6, -p.v * (0.7 + Math.random() * 0.5), 0.7, 0.14, c, c, 3, 5); }
    else if (e.type === 'shield') { this.shake = Math.max(this.shake, 0.4); const c = new THREE.Color('#4ad0ff'); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; this.bits.add(p.x + Math.cos(a) * 1.4, 1 + p.y, -p.d + Math.sin(a) * 1.6, Math.cos(a) * 8, 1 + Math.random() * 3, Math.sin(a) * 8 - p.v, 0.5, 0.13, c, c, 3, 3); } }
    else if (e.type === 'shock') { this.shake = Math.max(this.shake, 0.6); for (let i = 0; i < 50; i++) { const a = i / 50 * 6.28; this.bits.add(e.x, 0.3, -e.d, Math.cos(a) * 17, 1 + Math.random() * 2, Math.sin(a) * 17 - p.v, 0.5, 0.5, DUST, DUST, 1, 3); } }
    else if (e.type === 'fling') { this.shake = Math.max(this.shake, e.counter ? 0.6 : 0.4); this.bits.sparks(e.x, 0.9, -e.d, e.counter ? 16 : 9, -p.v * 0.5); }
    else if (e.type === 'slam') { this.shake = Math.max(this.shake, 0.5); this.bits.sparks(e.x, 0.8, -e.d, 36, -p.v * 0.4); }
    else if (e.type === 'kick') { this.kickAt = e.x == null ? null : { x: e.x, d: e.d }; if (e.hit) { this.shake = Math.max(this.shake, 0.3); this.bits.sparks(p.x + e.side * 0.9, 0.9, -p.d, 12, -p.v); } }
    else if (e.type === 'bonk') for (let i = 0; i < 7; i++) this.bits.add(e.x, 1.3, -e.d, (Math.random() - 0.5) * 9, 2 + Math.random() * 6, -p.v * 0.9 + (Math.random() - 0.5) * 6, 0.32, 0.5, STAR, STAR, 3, 9);
    else if (e.type === 'burst') { for (let i = 0; i < 12; i++) this.bits.add(e.x, 0.3, -e.d, (Math.random() - 0.5) * 11, 1 + Math.random() * 4, (Math.random() - 0.5) * 11, 1.2, 0.7 + Math.random() * 0.5, SOOT, DARK, 1, -1, 1, 0.9, { heat: 1.2, drag: 3 }); }
    else if (e.type === 'nuke') { this.flare = 1; this.shake = this.still ? 0 : 1.6; this.wreckage.cloudAge = 0; }
    else if (e.type === 'arm') for (let i = 0; i < 14; i++) this.bits.add(p.x, 1, -p.d, (Math.random() - 0.5) * 9, Math.random() * 7, -p.v + (Math.random() - 0.5) * 5, 0.28, 0.5, STAR, SPARK, 4, 8);
    else if (e.type === 'broadside') { this.shake = Math.max(this.shake, 0.3); for (let i = 0; i < 3; i++) this.bits.boom(e.x, -e.d - 4 + i * 4, 0.7, 0, 5); }
    else if (e.type === 'rock' && e.look === 'shark') { this.shake = Math.max(this.shake, 0.3); this.sharks.push({ id: 1e6 + (this.beast = (this.beast || 0) + 1), kind: 'shark', x: e.x, d: e.d, to: -e.side, t: 0 }); this.splashUp(e.x, e.d, 10); }
    else if (e.type === 'rock') { this.shake = Math.max(this.shake, 0.45); for (let i = 0; i < 16; i++) this.bits.add(e.x, 0.4, -e.d, (Math.random() - 0.5) * 9, 1 + Math.random() * 5, (Math.random() - 0.5) * 9, 0.9, 0.7 + Math.random() * 0.5, DIRT.canyon, DIRT.canyon, 1, 3, 2, 0.6); }
    else if (e.type === 'jump') this.bits.sparks(p.x, 1.6, -p.d, 14, -p.v * 0.6);
    else if (e.type === 'land') { this.shake = Math.max(this.shake, e.bad ? 0.7 : 0.35); for (let i = 0; i < 6; i++) this.bits.smoke(p.x + (Math.random() - 0.5), 0.2, -p.d, -p.v * 0.6, 0.8, 0.6, 0); this.bits.sparks(p.x, 0.15, -p.d + 0.5, 12, -p.v * 0.6); }
    else if (e.type === 'over') {
      this.crash(sim, e.why);
      if (e.why === 'wrecked') { this.bits.boom(p.x, -p.d, 1.4, -p.v * 0.5); this.shake = 1; }
    }
  }

  // A firework: a ball of coloured stars, with a second smaller ball in another colour
  sparkle(e, n) {
    const a = Math.floor(Math.random() * SHOW.length), y = (e.y ?? 1) + 1.5;
    for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + 0.5) / n, w = i * 2.4, r = Math.sqrt(1 - u * u), v = i % 3 ? 17 : 9, c = SHOW[(a + (i % 3 ? 0 : 2)) % SHOW.length];
      this.bits.add(e.x, y, -e.d, Math.cos(w) * r * v, u * v + 5, Math.sin(w) * r * v, 0.34, 0.8 + Math.random() * 0.5, c, c, 6, 9);
    }
  }

  // Something on the road is ridden over, kicked away or shot: it flies off and leaves splinters or feathers
  smash(e, p) {
    const old = this.models.get(e.id), v = p.v;
    if (old && e.kind !== 'chicken') {
      this.models.delete(e.id);
      this.hulks.add(old.m, HALF[e.kind] ? e.kind : 'box', { up: e.kind === 'cone' ? 7 : 5 + Math.random() * 3, vz: -v * (0.75 + Math.random() * 0.3), vx: (Math.sign(e.x - p.x) || 1) * (2 + Math.random() * 4) });
    }
    const [n, a, b, size, float] = SPLIT[e.kind] || SPLIT.box;
    for (let i = 0; i < n; i++) this.bits.add(e.x + (Math.random() - 0.5), 0.4 + Math.random() * 0.7, -e.d, (Math.random() - 0.5) * 9, 2 + Math.random() * 6, -v * (float ? 0.45 : 0.75) + (Math.random() - 0.5) * 8, size, float ? 1.5 : 0.7, i % 2 ? a : b, i % 2 ? a : b, 1, float ? 2.2 : 11, float ? 2.6 : 0.4, 1);
    if (e.kind !== 'chicken') this.shake = Math.max(this.shake, e.kind === 'cone' ? 0.08 : 0.25);
  }

  // The model of whatever blew up changes hands: from the rules to the wrecks
  ruin(e) {
    const old = e.id != null && this.models.get(e.id);
    if (!old) return;
    this.models.delete(e.id);
    this.hulks.add(old.m, e.kind, { burn: true, up: e.kind === 'chopper' ? 0 : 7 + Math.random() * 4, vz: -(e.v || 0) * 0.8, vx: (Math.random() - 0.5) * 7 });
  }

  // Wheels turn by the way the bike has gone. Not faster than the eye can follow, or they would seem to stand still
  roll(m, z) {
    const u = m.userData, gone = z - (u.wasZ ?? z); u.wasZ = z;
    if (u.wheels && Math.abs(gone) < 6) for (const w of u.wheels) w.rotation.x += Math.max(-0.55, Math.min(0.55, gone / w.userData.r));
  }

  // One broken object is left out and reported once. It must never stop the whole picture
  sync(list, kind, dt, place) { for (const o of list) try { this.put(o, kind, dt, place); } catch (e) { if (this.told !== e.message) console.error(this.told = e.message, o.kind, e.stack); } }
  put(o, kind, dt, place) {
    {
      let e = this.models.get(o.id);
      if (!e) { e = { m: this.garage.take(kind(o), o.id), kind: o.kind }; this.models.set(o.id, e); }
      e.seen = this.frame;
      place(o, e.m, dt);
      this.roll(e.m, e.m.position.z);
      setDetail(e.m, e.m.position.z - this.camera.position.z > -42);
    }
  }

  // A shark (or a fish) in the air: x, d and height, climb = 1 up to -1 down, way = which side it jumps to
  leap(g, x, d, y, climb, way, t) { g.position.set(x, y, -d); g.rotation.set(climb * 0.9, -way * Math.PI / 2, Math.sin(t * 16) * 0.14, 'YXZ'); }
  splashUp(x, d, n = 22) { for (let i = 0; i < n; i++) this.bits.add(x + (Math.random() - 0.5) * 2, 0, -d + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 5, 3 + Math.random() * 7, (Math.random() - 0.5) * 5, 0.3 + Math.random() * 0.4, 0.8, FOAM, FOAM, 1.1, 14); }
  // At sea: sharks that missed go on over the side, and fish jump across in schools
  seaLife(sim, step, t) {
    const p = sim.p;
    if (sim.zone === 'ocean' && step && (this.fishT = (this.fishT ?? 2) - step) < 0) {
      this.fishT = 2.5 + Math.random() * 4; const to = Math.random() < 0.5 ? -1 : 1, d = p.d + p.v * 1.3 + 12;
      for (let i = 0; i < 7; i++) this.fish.push({ id: 1e6 + (this.beast = (this.beast || 0) + 1), kind: 'fish', d: d + Math.random() * 7, to, t: -i * 0.09, T: 1.5 + Math.random() * 0.3, h: 4 + Math.random() * 1.8 });
    }
    for (const o of this.sharks) o.t += step; for (const o of this.fish) o.t += step;
    this.sharks = this.sharks.filter((o) => o.t < 0.7); this.fish = this.fish.filter((o) => { if (o.t < o.T) return true; this.splashUp(o.to * 13.5, o.d, 4); return false; });
    this.sync(this.sharks, () => 'shark', step, (o, g) => { const f = o.t / 0.7; this.leap(g, o.x + (o.to * 14 - o.x) * f, o.d, 0.7 + Math.sin(f * Math.PI) * 1.6 - f * f * 2.4, Math.cos(f * Math.PI), o.to, t); });
    this.sync(this.fish, () => 'fish', step, (o, g) => { const f = Math.max(0, o.t / o.T); this.leap(g, o.to * (f * 27 - 13.5), o.d, Math.sin(f * Math.PI) * o.h - 1, Math.cos(f * Math.PI), o.to, t + o.d); g.scale.setScalar(1.3); });
  }

  // Where the rider's gun ends, in the world
  muzzle(p, out) {
    if (this.inside || p.shotAge > 0.4 || Math.max(this.rider.s.draw.x, this.rider.s.drawL.x) < 0.6) {
      const a = p.aim ? Math.atan2(p.aim.x - p.x, p.aim.d - p.d) : 0;
      return out.set(p.x + 0.23 * this.rider.gunHand + Math.sin(a) * 1.1, 1.5 + p.y, -p.d - 0.16 - Math.cos(a) * 1.1);
    }
    return this.rider.root.localToWorld(out.copy(this.rider.muzzleAt));
  }

  // One shot, as soon as the gun is up: flash, bullet, empty case, smoke, and the target jerks
  fireGun({ e }, p, inside) {
    this.rider.recoil(e.gun);
    const from = this.muzzle(p, V), r = () => Math.random() - 0.5, big = e.type === 'launch', side = this.rider.gunHand, to = this.aimAt || e;
    if (!inside) this.blaze.fire(from, (onRoad(T, (to.x ?? p.x) + r() * 0.3, to.y ?? 1, to.d ?? p.d + 60), T), big ? 2.1 : e.gun === 'smg' ? 0.85 : 1);
    else this.bits.add(from.x, from.y, from.z, 0, 0, -p.v, 0.7, 0.05, SPARK, FIRE, 4, 0);
    if (big) {
      const T2 = T.sub(from).normalize();
      for (let i = 0; i < 5; i++) this.bits.smoke(from.x - T2.x * 1.7, from.y, from.z - T2.z * 1.7, -p.v * 0.55 - T2.z * (6 + Math.random() * 10), 0.3, 0.4, 0); // out of the back of the tube
      this.shake = Math.max(this.shake, 0.3);
      return;
    }
    if (e.gun === 'staff' || e.gun === 'raygun') { // no bullet: lightning
      this.wreckage.bolts.material.color.set(e.gun === 'raygun' ? '#6bff5c' : '#6fe6ff').multiplyScalar(4);
      const way = this.zap || [{ x: p.x + side * 1.5, y: 2, d: p.d + 26 }]; this.zap = null;
      this.wreckage.zap([{ x: p.x + 0.45 * side, y: from.y + 0.1, d: p.d + 1 }, ...way.map((q) => ({ ...q, y: Math.min(q.y ?? 1, 6) }))], p.v);
      for (const q of way) for (let i = 0; i < 14; i++) this.bits.add(q.x, q.y ?? 1, -q.d, (Math.random() - 0.5) * 12, Math.random() * 7, -p.v + (Math.random() - 0.5) * 9, 0.25, 0.4, ZAP, ZAP, 6, 9);
      this.shake = Math.max(this.shake, 0.16); return;
    }
    if (e.gun === 'candy') { // a cloud of sweets
      for (let i = 0; i < 46; i++) { const c = SHOW[i % SHOW.length], f = 0.4 + Math.random() * 0.6; this.bits.add(from.x, from.y, from.z, ((to.x - p.x) * 1.6 + (Math.random() - 0.5) * 13) * f, 1 + Math.random() * 5, -p.v - (24 + Math.random() * 34) * f, 0.24, 0.75, c, c, 2.4, 7); }
      this.shake = Math.max(this.shake, 0.26); return;
    }
    if (e.gun === 'shotgun') for (let i = 0; i < 5; i++) this.wreckage.tracer(from, S.set(to.x + r() * 5, 1 + r() * 1.4, -to.d + r() * 4), -p.v);
    this.wreckage.tracer(from, S.set(to.x + r() * 0.5, (to.y ?? 1) + r() * 0.4, -to.d), -p.v);
    this.bits.add(from.x, from.y - 0.04, from.z + 0.3, side * (2.2 + Math.random()), 2 + Math.random() * 1.2, -p.v + 1 + Math.random(), 0.1, 0.55, BRASS, BRASS, 1.6, 15);
    if (Math.random() < 0.6) this.bits.smoke(from.x, from.y, from.z, -p.v * 0.85, 0.12, 0.35, 0);
    if (e.hit) {
      this.bits.sparks(to.x, to.y ?? 1, -to.d + 0.3, 5, -p.v * 0.9);
      if (this.target) this.jolts.set(this.target.id, 1);
    }
    this.shake = Math.max(this.shake, e.gun === 'smg' ? 0.07 : e.gun === 'shotgun' ? 0.3 : 0.12);
  }

  // Give the rider something to do: hold on, aim, kick, throw, put a foot down
  moveRider(sim, dt, playing, inside) {
    const p = sim.p, m = this.player, r = this.rider, near = (o) => r.root.worldToLocal(new THREE.Vector3(o.x, o.y, -o.d)), aimNear = (o) => { const at = new THREE.Vector3(); onRoad(at, o.x, o.y, o.d); return r.root.worldToLocal(at); }; // where it is seen, round the bend
    m.updateMatrixWorld();
    // The gun stays on its target, which moves along with the rider, and does not trail behind between two shots
    if (p.aim !== this.lastAim) { this.lastAim = p.aim; this.target = p.aimAt; this.aimRel = p.aim && { x: p.aim.x - p.x, d: p.aim.d - p.d, y: p.aim.y }; }
    const to = this.target;
    if (to && !to.dead && !to.wrecked && !to.fall && p.shotAge < 0.6) { this.aimRel.x = to.x - p.x; this.aimRel.d = to.d - p.d; }
    if (this.aimRel) { if (this.aimRel.x < 0) this.aimRel.d = Math.max(-1.5, this.aimRel.d); this.aimAt = { x: p.x + this.aimRel.x, d: p.d + this.aimRel.d, y: this.aimRel.y }; }
    const shooting = playing && p.shotAge < 0.9, kicking = playing && p.kickAge < 0.42;
    const accel = dt > 0 ? (p.v - (this.lastV ?? p.v)) / Math.max(dt, 0.008) : 0;
    this.lastV = p.v;
    this.accel = (this.accel || 0) + (THREE.MathUtils.clamp(accel, -30, 30) - (this.accel || 0)) * Math.min(1, dt * 5);
    const inner = Math.sign(p.load || 0), dragging = playing && !inside && p.drag > 0.01;
    r.pose({
      hang: playing && !p.y ? THREE.MathUtils.clamp((p.load || 0) * 1.15, -1, 1) : 0, drag: dragging ? p.drag * inner : 0,
      dragAt: dragging && near({ x: p.x + inner * 0.98, y: 0.1, d: p.d + 0.12 }), down: dragging && new THREE.Vector3(0, -1, 0).applyQuaternion(Q.copy(m.quaternion).invert()),
      eyes: inside, bank: playing && !p.y ? THREE.MathUtils.clamp((p.tip || 0) * 0.72 + (p.load || 0) * 0.55, -1, 1) : 0,
      lean: this.lean, vx: p.vx, accel: this.accel, wheel: p.wheel, trick: playing ? p.trick : null, trickF: p.trickF, trickSide: p.trickSide, air: p.y > 0.25, flip: Math.abs(p.flip) > 0.2, still: !playing || p.v < 1.5, gun: p.gun, fit: this.mountKind ? FIT[this.mountKind] : this.fit,
      shotAge: playing ? p.shotAge : 9, aim: p.aim && this.aimAt && aimNear(this.aimAt), kickAge: playing ? p.kickAge : 9, kickSide: p.kickSide, kickAt: this.kickAt && near({ ...this.kickAt, y: 0.9 }),
    }, dt);
    r.root.updateMatrixWorld();
    const up = Math.max(r.s.draw.x, r.s.drawL.x) > 0.8 || inside;
    for (const q of this.toFire) if ((q.wait -= dt) <= 0 || up) { this.fireGun(q, p, inside); q.done = true; }
    this.toFire = this.toFire.filter((q) => !q.done);
    if (this.blaze.age < 0.05) this.blaze.follow(this.muzzle(p, V));
    this.blaze.update(dt);
    // Through the rider's eyes only the busy arm or leg is there
    r.only(inside ? [...(shooting ? (r.gunHand > 0 ? ['armR', 'foreR', 'wristR', 'handR'] : ['armL', 'foreL', 'wristL', 'handL']) : []), ...(kicking ? (p.kickSide > 0 ? ['thighR', 'shinR', 'footR'] : ['thighL', 'shinL', 'footL']) : [])] : null);
    r.body.visible = !inside || shooting || kicking;
    if (inside) for (const k of [-1, 1]) this.cockpit.arms[k].visible = !(shooting && r.gunHand === k && Math.max(r.s.draw.x, r.s.drawL.x) > 0.3);
    if (inside && !shooting) for (const k in r.guns) r.guns[k].visible = false;
  }

  // The end: the rider flies off and the bike tumbles on. Or, arrested: hands up.
  crash(sim, why) {
    const p = sim.p, m = this.player, side = Math.random() < 0.5 ? 1 : -1;
    this.fall = { t: 0, x: p.x, z: -p.d, spin: side, busted: why !== 'wrecked', v: p.v, bike: null };
    m.visible = true;
    this.rider.only(null);
    this.rider.body.visible = true;
    if (why !== 'wrecked') return;
    m.updateMatrixWorld();
    this.rider.letGo(this.rider.root.matrixWorld, new THREE.Vector3(p.vx * 0.5 + side * 1.6, 4.8, -Math.min(p.v, 40) * 0.72), new THREE.Vector3(-5 - Math.random() * 3, side * 1.5, side * 2));
    this.scene.add(this.rider.root);
    this.rider.root.position.set(0, 0, 0);
    const [hw, hh, hl] = this.mount ? HALF[`${this.mountKind}Ride`] : [0.3, 0.5, 0.95];
    if (this.mount) this.mount.position.set(0, 0, 0);
    this.fall.bike = new Tumble(m, { x: p.x, y: p.y, z: -p.d, hw, hh, hl, vx: p.vx * 0.5 - side * 2.5, vy: 4.5, vz: -Math.min(p.v, 40) * 0.92, wx: -4, wy: side * 3, wz: -side * 4.5, lie: true });
  }
  falling(sim, dt) {
    const f = this.fall, m = this.player, r = this.rider;
    f.t += dt;
    if (f.busted) {
      f.v *= 1 - Math.min(1, dt * 3); f.z -= f.v * dt;
      m.position.set(f.x, 0, f.z); m.rotation.set(0, 0, 0);
      this.lean = 0;
      r.pose({ still: f.v < 4, hands: f.v < 4, shotAge: 9, gun: 'pistol' }, dt);
      return;
    }
    const b = f.bike;
    b.step(dt);
    if (b.slide > 2.5 && Math.random() < 0.7) this.bits.sparks(b.x, 0.12, b.z, 2, b.vz * 0.6);
    if (Math.random() < 0.4) this.bits.smoke(b.x, 0.7, b.z, 0, 0.9, 1.5);
    if (Math.random() < 0.35) this.bits.fire(b.x + (Math.random() - 0.5) * 0.7, 0.4, b.z + (Math.random() - 0.5), 0, 0.9);
    const hit = r.tumble(dt);
    if (hit > 3) { this.shake = Math.max(this.shake, 0.25); for (let i = 0; i < 3; i++) this.bits.smoke(r.at.x, 0.15, r.at.z, 0, 0.6, 0.5, 0); }
    f.x += (r.at.x - f.x) * Math.min(1, dt * 8);
    f.z += (r.at.z - f.z) * Math.min(1, dt * 14);
  }

  frame = 0;
  render(sim, dt, playing) {
    this.frame++;
    const p = sim.p, t = (this.clock += sim.frozen ? dt * 0.03 : dt); // the world's clock stands still in a time freeze
    const step = playing ? dt : 0;

    // Rider
    const m = this.player, ride = sim.ride;
    const want = ride.stolen ? ride.kind : null;
    if (!this.fall && this.mountKind !== want) this.setMount(want, ride.id);
    if (!this.fall) {
      // Leaping across to something stolen: it is still where it was, and the rider flies over
      const h = p.hop, f = h ? h.t / h.T : 1;
      this.rider.root.position.set(0, Math.sin(f * Math.PI) * 1.5, 0);
      if (this.mount) this.mount.position.set(h ? h.x * (1 - f) : 0, 0, h ? -h.d * (1 - f) : 0);
    }
    if (this.mount?.userData.beacons) this.mount.userData.beacons.forEach((b, i) => { b.visible = Math.floor(t * 4) % 2 === i; });
    if (this.fall) this.falling(sim, dt);
    else {
      // Only the player tips the bike: a little on the straight, right down when leaning into a fast bend
      const pull = p.load || 0, lean = THREE.MathUtils.clamp(-p.vx * 0.042 * (1 - Math.min(1, Math.abs(pull)) * 0.7) - Math.sign(pull) * Math.min(1, Math.abs(pull) ** 0.8) * 0.66, -0.76, 0.76);
      this.lean += (lean - this.lean) * Math.min(1, dt * 7);
      m.position.set(p.x, p.y, -p.d);
      m.rotation.set(p.wheel * 0.5 + (p.tilt || 0) + p.flip, -p.vx * 0.022 * (1 - Math.min(1, Math.abs(p.load || 0)) * 0.6), this.lean);
      this.jolt = Math.max(0, (this.jolt || 0) - step * 2.6); // a blow shakes the bike. It never flickers: that looked like a ghost.
      if (this.jolt && playing) { m.rotation.z += Math.sin(t * 34) * this.jolt * 0.2; m.rotation.x -= Math.sin(this.jolt * 3.1) * 0.12; }
      m.visible = true;
      this.roll(this.mount || m, -p.d);
    }
    // From the saddle only the bike's shadow is left of the outside model
    const inside = (this.inside = this.eyes && playing && !this.fall);
    for (const o of m.children) if (o.isMesh) o.visible = !this.mount && (!inside || o === m.userData.shade || o.layers.mask === 2);
    if (this.mount) m.userData.isNear = null;
    else if (!inside) { m.userData.isNear = null; setDetail(m, true); } else m.visible = true;
    if (!this.fall) this.moveRider(sim, dt, playing, inside);
    this.cockpit.root.visible = inside;
    if (inside) { this.cockpit.update(p, this.lean * 0.75, this.time, sim, this.scene.fog.color); }
    this.flame.visible = p.boosting && !this.fall && playing && !inside;
    this.flame.position.set(p.x + 0.2, 0.5 + p.y, -p.d + 1.7);
    this.flame.scale.set(1, 0.7 + Math.random() * 0.7, 1);
    this.headlight.position.set(p.x, 1.05, -p.d - 0.9);
    this.headlight.target.position.set(p.x + p.vx * 0.12, 0, -p.d - 16);
    this.headlight.intensity = this.fall ? 0 : this.city.night * 250;

    // Everybody else
    const calm = [];
    for (const o of sim.traffic) {
      if (!o.wrecked) { calm.push(o); continue; }
      if (o.hulk) continue;
      o.hulk = true;
      const m = this.models.get(o.id)?.m || this.garage.take(o.kind, o.id);
      this.models.delete(o.id);
      setDetail(m, -o.d - this.camera.position.z > -42);
      this.hulks.add(m, o.kind, { burn: o.burn, side: Math.sign(o.vx), vx: o.vx, vz: -o.v, up: o.lift || (o.burn ? 4 + o.fly * 1.5 : 3.6) });
    }
    this.hulks.update(sim.frozen ? step * 0.03 : playing || this.fall ? dt : 0, this.camera.position.z, (b, hit) => {
      this.shake = Math.max(this.shake, Math.min(0.3, hit * 0.02) / (1 + Math.abs(b.z + p.d) / 12));
      for (let i = 0; i < 3; i++) this.bits.smoke(b.x + (Math.random() - 0.5) * b.hw * 2, 0.25, b.z + (Math.random() - 0.5) * b.hl * 2, 0, 0.9, 0.7, 0);
      this.bits.sparks(b.x, 0.2, b.z, 6, b.vz * 0.4);
    });
    if (playing && !this.fall && !p.hop) this.hulks.knock({ x: p.x, z: -p.d, y: p.y || 0, hw: sim.ride.hw, hl: sim.ride.hl, vx: p.vx, v: p.v }, (b, hard) => {
      if (this.time < (this.knocked || 0)) return;
      this.knocked = this.time + 0.3;
      const k = Math.min(1, hard / 25);
      this.shake = Math.max(this.shake, 0.15 + k * 0.35); this.jolt = Math.max(this.jolt || 0, 0.3 + k * 0.45);
      this.bits.sparks((b.x + p.x) / 2, 0.6, (b.z - p.d) / 2, 16, -p.v * 0.8);
      this.onKnock?.(k);
    });
    this.sync(calm, (o) => (o.kind === 'taxi' && (o.at ||= abroad(o.d)) === 'usa' ? 'yellowcab' : o.kind), step, (o, g) => {
      g.position.set(o.x, 0, -o.d);
      if (g.userData.legs) gallop(g.userData.legs, o.d * 1.3, 0.4);
      g.rotation.y = o.dir < 0 ? Math.PI : 0;
    });
    const flash = Math.floor(t * 4) % 2;
    this.sync(sim.cops, (o) => o.ride || (o.kind === 'car' && (o.at ||= abroad(o.d)) in WORLDS ? `car_${o.at}` : o.kind), step, (o, g) => {
      g.position.set(o.x, 0, -o.d);
      const bike = o.bike;
      g.rotation.set(0, -o.vx * (bike ? 0.025 : 0.035), bike ? THREE.MathUtils.clamp(-o.vx * 0.06, -0.6, 0.6) : o.vx * 0.012);
      if (o.flung) { // kicked: head over heels to the side
        const a = o.flung.age, k = bike ? 1 : 0.35; g.position.y = Math.max(0, Math.sin(Math.min(1, a / 0.9) * Math.PI)) * (bike ? 1.5 : 0.7);
        g.rotation.set(a * 3 * k, -o.flung.side * a * 6 * k, -o.flung.side * a * 10 * k); if (step && bike) this.bits.sparks(o.x, 0.2, -o.d, 2, -o.v * 0.6);
      }
      const jolt = this.jolts.get(o.id);
      if (jolt > 0.02) { const w = Math.sin(jolt * 14) * jolt; g.rotation.z += w * (bike ? 0.2 : 0.03); g.rotation.y += w * (bike ? 0.1 : 0.02); this.jolts.set(o.id, jolt * Math.exp(-dt * 7)); }
      if (g.userData.sign) { const q = g.userData.sign, up = o.state === 'signal'; q.visible = up; if (up) q.rotation.z = Math.sin(t * 5 + o.id) * 0.16; }
      if (!g.userData.beacons) return;
      const [red, blue] = g.userData.beacons;
      const warn = o.state === 'windup' || o.state === 'ram';
      red.visible = warn || !!flash;
      blue.visible = warn || !flash;
      if (o.kind === 'rage') { red.visible = blue.visible = warn ? Math.floor(t * 12) % 2 === 0 : !!flash; if (step && Math.random() < 0.35) this.bits.smoke(o.x - 0.7, 0.4, -o.d + 3.2, -o.v * 0.7, 0.8, 0.7, 0); }
      const s = warn ? 1.6 : 1; // both lamps on: about to ram
      red.scale.setScalar(s); blue.scale.setScalar(s);
    });
    this.sync(sim.tanks, () => 'tank', step, (o, g) => {
      g.position.set(o.x, o.y || 0, -o.d);
      g.rotation.y = Math.PI;
      g.userData.turret.rotation.y = Math.atan2(p.x - o.x, Math.max(8, o.d - p.d));
    });
    if (sim.boss) this.sync([sim.boss], (o) => o.kind, step, (o, g) => {
      const u = g.userData, warn = o.act === 'warn' || o.act === 'slam' || o.act === 'sweep', hop = o.kind === 'bigjeep' ? Math.abs(Math.sin(o.d * 0.09)) * 0.3 + (o.act === 'slam' ? Math.abs(Math.sin(o.d * 0.2)) * 0.5 : 0) : 0;
      g.position.set(o.x, o.kind === 'mecha' ? Math.abs(Math.sin(o.d * 0.16)) * 0.25 : o.air ? 6.4 + Math.sin(t * 1.3) * 0.5 : hop, -o.d);
      g.rotation.set(o.kind === 'mecha' ? -0.1 : warn ? 0.02 : 0, -o.vx * 0.04 + (o.kind === 'mecha' ? Math.sin(t * 0.8) * 0.35 : 0), o.vx * 0.012);
      // These two look the rider in the face
      if (o.kind === 'gunship') { g.rotation.set(0.16, Math.PI + Math.atan2(o.x - p.x, Math.max(10, o.d - p.d)) * 0.7, o.vx * 0.05); u.rotor.children.forEach((r, i) => { r.rotation.y = t * (i ? -33 : 33); }); }
      if (o.kind === 'dozer') { g.rotation.set(Math.sin(t * 23) * 0.004, Math.PI - o.vx * 0.05, 0); if (step) { if (Math.random() < 0.5) this.bits.sparks(o.x + (Math.random() - 0.5) * 4.6, 0.1, -o.d + 3, 2, -o.v * 0.6); if (Math.random() < 0.4) this.bits.smoke(o.x + 0.8, 4.2, -o.d, -o.v * 0.6, 0.9, 0.9); } }
      if (o.kind === 'bigjeep' && step && Math.random() < 0.6) for (const s of [-1, 1]) this.bits.fire(o.x + s * 1.5, 5, -o.d - 2, -o.v * 0.9, 0.5);
      u.beacons[0].visible = warn || !!flash; u.beacons[1].visible = warn || !flash;
      for (const b of u.beacons) b.scale.setScalar(warn ? 1.5 : 1);
      if (u.legs) { const a = Math.sin(o.d * 0.16), arm = o.act === 'missiles' ? 1.4 : 0; u.legs[0].rotation.x = a * 0.6; u.legs[1].rotation.x = -a * 0.6; u.legs[2].rotation.x = -a * 0.5 + arm; u.legs[3].rotation.x = a * 0.5 + arm; }
      if (step && o.hp < o.max * 0.5 && Math.random() < 0.3) this.bits.smoke(o.x + (Math.random() - 0.5) * 2, o.y + 1, -o.d + 1, -o.v * 0.7, 1.2, 1.2);
      if (step && o.hp < o.max * 0.25 && Math.random() < 0.25) this.bits.fire(o.x + (Math.random() - 0.5) * 2, o.y, -o.d + 1, -o.v * 0.8, 1.1);
    });
    this.sync(sim.mines, (o) => (o.spike ? 'spikes' : o.stone ? o.look || 'ball' : o.tyre ? 'tyre' : o.barrel ? 'barrel' : 'mine'), step, (o, g) => {
      g.position.set(o.x, o.stone ? 0.93 : o.tyre ? 0.9 + Math.abs(Math.sin(o.d * 0.2)) * 0.5 : 0, -o.d);
      if (o.tyre) g.rotation.set(o.d * -0.7, -Math.atan2(o.vx, 14), 0, 'YXZ'); else if (!o.barrel && !o.spike) g.scale.setScalar(1.1 + Math.sin(t * 14) * 0.12);
    });
    this.sync(sim.things, (o) => (o.sign ? 'sign' : o.kind), step, (o, g) => {
      g.position.set(o.x, o.y || 0, -o.d);
      if (o.kind === 'copcar') { g.rotation.set(0, (o.id % 2 ? 1 : -1) * (Math.PI / 2 + ((o.id * 7) % 5 - 2) * 0.07), 0); const b = g.userData.beacons; b[0].visible = Math.floor(t * 4 + o.id) % 2 === 0; b[1].visible = !b[0].visible; }
      else if (o.kind === 'chicken') g.rotation.set(o.y ? Math.sin(t * 30 + o.id) * 0.2 : Math.max(0, Math.sin(t * 5 + o.id)) * -0.3, -Math.sign(o.vx || 1) * Math.PI / 2, o.y ? Math.sin(t * 26 + o.id) * 0.3 : 0);
      else if (o.kind === 'box') g.rotation.set(o.y * 1.1, o.id * 1.7, o.y * 0.7);
      else if (o.kind === 'cone') g.rotation.y = o.id;
      if (o.burning && step && Math.random() < dt * 45) { this.bits.fire(o.x + (Math.random() - 0.5) * 1.8, 0.8, -o.d, 0, 1.2); if (Math.random() < 0.45) this.bits.smoke(o.x, 1.8, -o.d, 0, 1.4, 2); }
    });
    // The twister: three veils that turn at their own speed, and the dust at its foot
    const tw = sim.twister, W = this.twister;
    W.visible = !!tw;
    if (tw) {
      const k = Math.min(1, tw.t * 0.8) * Math.min(1, (tw.d - p.d + 25) / 14);
      W.position.set(tw.x, 0, -tw.d); W.scale.set(k, k, k);
      W.veils.forEach((v, i) => { v.rotation.y = t * (3.4 + i * 1.7); v.material.opacity = (0.85 - i * 0.1) * Math.max(0.22, Math.min(1, (tw.d - p.d) / 11)); v.material.map.offset.y = t * -0.25 * (i + 1); v.material.color.copy(DUST).lerp(this.scene.fog.color, 0.35).multiplyScalar(1.15); v.position.set(Math.sin(t * 2 + i) * 0.25, 0, Math.cos(t * 1.7 + i) * 0.25); });
      if (step) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.3, r = 1 + Math.random() * 2; this.bits.add(tw.x + Math.cos(a) * r, 0.3, -tw.d + Math.sin(a) * r, -Math.sin(a) * 9, 2 + Math.random() * 5, Math.cos(a) * 9 - tw.v, 1, 0.9, DUST, DUST, 1, 1, 2, 0.5); }
    }
    this.sync(sim.picks, (o) => `perk_${o.kind}`, step, (o, g) => { const far = o.d - p.d; g.position.set(o.x, 0, -o.d); g.visible = far < 260; });
    this.sync(sim.signs, (o) => `${o.use}_${o.kind}`, step, (o, g) => { const far = o.d - p.d; g.position.set(o.x, 0, -o.d); g.visible = far < 260; });
    this.sync(sim.traps, (o) => `trap_${o.kind}`, step, (o, g) => { g.position.set(o.x, 0, -o.d); const u = g.userData; u.arrow.visible = !o.used; u.arrow.position.y = (o.kind === 'rockets' ? 3 : 8) + Math.sin(t * 6) * 0.25; u.arrow.rotation.y = t * 3; u.arrow.scale.setScalar(o.kind === 'rockets' ? 1 : 1.7); if (u.boards) { u.boards.position.y = o.broken ? -0.6 : 0; u.boards.visible = !o.broken; } });
    this.sync(sim.flies, (o) => o.kind, step, (o, g) => { g.position.set(o.x, o.y, -o.d); if (o.kind === 'skyrocket') g.rotation.set(0.7, 0, 0); else g.rotation.set(o.k * 14, o.k * 5, 0); if (step) { this.bits.smoke(o.x, o.y, -o.d + 0.5, -p.v * 0.5, 0.5, 0.6); this.bits.fire(o.x, o.y, -o.d + 0.6, -p.v * 0.4, 0.5); } });
    this.load(sim);
    if (this.thrown.length) {
      for (const s of this.thrown) s.t += dt / 0.28;
      this.thrown = this.thrown.filter((s) => s.t < 1);
      this.sync(this.thrown, () => 'slipper', step, (s, g) => { const k = s.t; g.position.set(s.x + (s.to.x - s.x) * k, 1.6 + Math.sin(k * 3.1) * 1.1 - k * 0.7, -(p.d + (s.to.d - s.d) * k)); g.rotation.set(k * 16, k * 9, 0); });
    }
    const ace = sim.cops.find((c) => c.ace && !c.flung);
    if (ace) this.sync([{ id: -9, kind: 'tag' }], () => 'tag', step, (o, g) => { g.position.set(ace.x, Math.sin(t * 6) * 0.2, -ace.d); g.rotation.y = t * 3; const k = 1 + Math.max(0, ace.d - p.d) / 45; g.scale.setScalar(k); });
    this.sync(sim.gates, () => 'gate', step, (o, g) => g.position.set(0, 0, -o.d));
    if (this.farthest > 300) this.sync([(this.mark0 ||= { id: -7, kind: 'best' })], () => 'best', step, (o, g) => { g.position.set(0, 0, -this.farthest); g.visible = this.farthest - p.d < 330 && this.farthest - p.d > -20; });
    this.sync(sim.ramps, () => 'ramp', step, (o, g) => g.position.set(o.x, 0, -o.d));
    this.sync(sim.wires, (o) => (o.log ? 'log' : 'wire'), step, (o, g) => g.position.set(o.x, 0, -o.d));
    this.seaLife(sim, step, t);
    this.sync(sim.patches, (o) => o.kind, step, (o, g) => { g.position.set(o.x, 0, -o.d); g.scale.set(o.hw * 1.15, 1, o.hl * 1.1); });
    this.sync(sim.shots, (o) => (o.kind === 'grenade' ? 'grenade' : o.kind === 'fireworks' ? 'skyrocket' : o.gun === 'halo' ? 'haloShot' : o.kind === 'trident' ? 'soulfire' : o.kind === 'bangus' ? 'bangusShot' : 'missile'), step, (o, g) => {
      // Straight through the air, whatever the road does below
      const path = (o.path ||= { a: { x: o.x, y: 0, d: o.d }, b: null, o: o.kind === 'grenade' ? null : p.aimAt }), q = path.o, home = q && !q.dead && !q.wrecked && !q.fall;
      if (o.kind === 'grenade') { chord(V, o.from, o.to, Math.min(1, 1 - Math.max(0, o.t) / o.T)); g.rotation.set(t * 13, t * 7, 0); }
      else {
        if (home || !path.b) path.b = { x: q ? q.x : o.x, y: 0, d: q ? q.d : o.d + 40 };
        chord(V, path.a, path.b, (o.d - path.a.d) / (Math.abs(path.b.d - path.a.d) < 1 ? 1 : path.b.d - path.a.d));
        const px = g.position.x, pz = g.position.z, fresh = !path.was; path.was = true;
        g.scale.setScalar(o.kind === 'bazooka' ? 0.95 : 0.6);
        if (step) g.rotation.set(Math.atan2(o.vy, Math.abs(o.vd)), fresh ? -Math.atan2(o.vx, o.vd) : Math.atan2(px - V.x, pz + V.z), 0, 'YXZ');
        if (step) { this.bits.smoke(V.x, o.y, -V.z + 0.8, -p.v * 0.4, 0.55, 0.6, 0); this.bits.add(V.x, o.y, -V.z + 0.9, 0, 0, -o.vd * 0.8, 0.9, 0.08, SPARK, FIRE, 3, 0); if (o.kind === 'fireworks') for (let i = 0; i < 2; i++) this.bits.add(V.x, o.y, -V.z + 1, (Math.random() - 0.5) * 5, Math.random() * 3, -o.vd * 0.3, 0.22, 0.6, SHOW[o.id % SHOW.length], SHOW[(o.id + i) % SHOW.length], 5, 5); }
      }
      g.position.set(V.x, o.y, -V.z);
    });
    for (const f of sim.fires) if (step && Math.random() < dt * 34) {
      const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * f.r, k = Math.min(1, f.t);
      this.bits.fire(f.x + Math.cos(a) * r, 0.25, -f.d + Math.sin(a) * r, 0, 0.95 * k);
    }
    // People: on the pavement, in the air, and on the roof of the mob's cab
    const crowd = this.crowd;
    crowd.begin();
    if (playing) {
      for (const o of sim.peds) o.dead ? crowd.put(o.x, o.y, -o.d, 0.6, o.age * o.spin * (o.y > 0.3 ? 1 : 0) + (o.y > 0.3 ? 0 : 1.5), o.age * 3, 'fly', o.look) : crowd.put(o.x, o.y, -o.d, -Math.atan2(o.vx, o.v), 0, o.walk, o.run ? 'run' : o.angry ? (sim.time - (o.threw ?? -9) < 0.6 ? 'run' : 'throw') : 'walk', o.look);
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
        if (o.fall) { g.rotation.set(0.5, Math.PI + o.fall * 7, 0.4); if (step) { this.bits.smoke(o.x, o.y, -o.d, -p.v * 0.6, 1.6, 1.3); this.bits.fire(o.x, o.y, -o.d, -p.v * 0.6, 1.4); } }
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
    this.city.idle = !playing && !this.fall;
    this.city.update(-z, sim.chase, this.time, sim.road);
    this.moveCamera(p, z, dt, playing);
    this.camera.layers[this.city.wet.value > 0.1 && this.level > 1 ? 'enable' : 'disable'](REFLECTION);
    const scale = this.renderer.domElement.height / (2 * Math.tan(this.camera.fov * Math.PI / 360)), haze = this.scene.fog.density;
    this.bits.sprites.mat.uniforms.near.value = this.inside ? 3 : this.camera.position.z - z;
    this.bits.day = 1.15 - this.city.night * 0.75;
    this.bits.update(dt, scale, haze);
    this.wreckage.update(dt, scale, haze, z, sim.wave, this.bits);
    this.flare *= Math.exp(-dt * 1.5);
    this.renderer.toneMappingExposure = 0.74 * (1 + this.flare * (this.still ? 0.8 : 5));
    this.drawGlows(sim, t, scale, haze);
    // Fast even without nitro: some wind and a slight blur at the sides from normal riding speed on, far more of both with nitro
    const quick = this.still || !playing || this.fall ? 0 : Math.min(1, Math.max(0, p.v - 8) / 20);
    this.gust = (this.gust || 0) + (quick * (p.boosting ? 0.65 : 0.32) - (this.gust || 0)) * Math.min(1, dt * 4);
    this.wind.update(this.camera, p.v, this.gust);
    this.rain.update(this.time, this.camera, p.v, this.city.rain, this.city.flakes);
    // Kamote mode: the bike burns
    if (step && !this.fall && p.mad > 0) { for (const s of [-1, 1]) this.bits.fire(p.x + s * 0.3, 0.25 + p.y, z + 0.8, -p.v * 0.75, 0.55); this.bits.add(p.x + (Math.random() - 0.5) * 0.8, 0.4 + p.y + Math.random(), z + 0.6, (Math.random() - 0.5) * 3, Math.random() * 3, -p.v * 0.6, 0.22, 0.6, FIRE, SPARK, 5, 2); }
    if (step && !this.fall && p.flat > 0 && !p.y && Math.random() < 0.7) this.bits.sparks(p.x, 0.06, z + 0.6, 2, -p.v * 0.7);
    // The slipper on the road, and the side of the bike along the rail
    if (step && !this.fall && p.drag > 0.6) { const s = Math.sign(p.load); this.bits.sparks(p.x + s * 1.02, 0.08, z + 0.05, Math.random() < 0.6 ? 2 : 1, -p.v * 0.55); if (Math.random() < 0.35) this.bits.smoke(p.x + s, 0.12, z + 0.3, -p.v * 0.8, 0.3, 0.4, 0); }
    if (step && !this.fall && p.grind) this.bits.sparks(p.x + Math.sign(p.x) * 0.35, 0.65, z, 3, -p.v * 0.6);
    if (step && !this.fall && p.slip > 0.08 && Math.random() < 0.6) this.bits.smoke(p.x, 0.15, z + 0.9, -p.v * 0.75, 0.45, 0.6, 0);
    // What the back wheel throws up
    const dirt = DIRT[sim.zone];
    if (dirt && step && !this.fall && !p.y && p.v > 12 && Math.random() < (p.bog ? 1 : 0.55)) this.bits.add(p.x + (Math.random() - 0.5) * 0.3, 0.12, z + 0.9, (Math.random() - 0.5) * 2.4 - p.vx * 0.2, 0.9 + Math.random() * (p.bog ? 3 : 1.4), -p.v * 0.72, 0.4, 0.55, dirt, dirt, 1, 3, 2.4, 0.5);
    if (step && this.city.wet.value > 0.55 && !this.fall && p.v > 15) this.bits.add(p.x + (Math.random() - 0.5) * 0.3, 0.15, z + 1, (Math.random() - 0.5) * 2.5, 1.2 + Math.random(), -p.v * 0.6, 0.5, 0.35, SPRAY, SPRAY, 0.35, 3, 1.5, 0.25);
    oneWay.value = sim.oneway ? 1 : 0;
    rush.value = this.still || !playing || this.fall || this.composer ? 0 : Math.min(1.1, p.v * 0.018);
    this.smear?.follow(sim, playing && !this.fall ? dt : 0);
    if (this.composer) this.composer.render();
    else {
      this.renderer.render(this.scene, this.camera);
      this.haste = (this.haste || 0) + ((rush.value ? Math.min(1.1, 0.24 * quick + Math.max(0, p.v - 13) / 32) + (p.boosting ? 0.45 : 0) : 0) - (this.haste || 0)) * Math.min(1, dt * 6);
      if (rush.value && !this.plain) {
        const e = (this.edges ||= new EdgeBlur()), w = e.u.who.value;
        if (this.inside) w.set(0.5, -0.05, 0.95, 0.68);
        else { const low = SPOT.set(p.x, p.y, z).project(this.camera), x = low.x / 2 + 0.5, y0 = low.y / 2 + 0.5, y1 = SPOT.set(p.x, p.y + 1.9, z).project(this.camera).y / 2 + 0.5, h = (y1 - y0) / 2; w.set(x, y0 + h, h * 1.15 / this.camera.aspect, h * 1.3); }
        e.draw(this.renderer, this.haste, Math.max(0, this.haste - 0.4) * (p.boosting ? 1.2 : 0.7), this.time);
      }
    }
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
    for (const piece of this.city.live.values()) for (const l of piece.lamps) if (l.face !== -1) shine(l.x, l.y, piece.z + l.z, l.size, l.color, 0.55 * night);
    const lampsOf = (m, kind) => {
      if (m.position.z > eye + 8) return; // behind the camera
      m.updateWorldMatrix(false, false);
      for (const l of m.userData.lamps) {
        // Lamps on the far side of a vehicle do not shine at the camera
        if (Math.abs(l.z) > 0.4) { const c = Math.cos(m.rotation.y); if (l.z * c < 0 && Math.abs(c) > 0.5) continue; }
        V.set(l.x, l.y, l.z + Math.sign(l.z) * 0.12);
        V.applyMatrix4(m.matrixWorld);
        shine(V.x, V.y, V.z, l.size, l.color, 0.8 * night);
      }
      const b = m.userData.beacons;
      if (b) b.forEach((o, i) => { if (!o.visible) return; V.copy(o.position).applyMatrix4(m.matrixWorld); shine(V.x, V.y + 0.05, V.z + 0.2, (1.6 + this.city.night * 1.8) * o.scale.x, kind === 'rage' ? AMBER : i ? BLUE : RED, 0.55 + this.city.night * 0.5); });
    };
    for (const e of this.models.values()) lampsOf(e.m, e.kind);
    // Dust floating in the low sun
    const cam = this.camera.position;
    for (let i = 0; i < 46; i++) {
      const k = i * 4, mz = ((MOTES[k] * 34 + cam.z) % 34 + 34) % 34;
      g.put((MOTES[k + 1] - 0.5) * 22 + Math.sin(t * 0.5 + i) * 0.4, 0.3 + MOTES[k + 2] * 4.5 + Math.sin(t * 0.7 + i * 2) * 0.2, cam.z - 2 - mz, 0.025 + MOTES[k + 3] * 0.03, 0.5, 0.34, 0.18, 0, 0, 1);
    }
    if (this.player.visible && !this.inside) lampsOf(this.player);
    g.end(scale, haze * 0.8); w.end(scale, haze * 0.8);
    let cop = null;
    for (const c of sim.cops) if (!c.civil) if (!cop || Math.abs(c.d - sim.p.d) < Math.abs(cop.d - sim.p.d)) cop = c;
    const reach = (!sim.asking || sim.teachKick) && sim.kickable; // no hint to kick while they still ask
    this.mark.visible = !!reach;
    if (reach) { const now = reach.state === 'windup' || reach.state === 'ram', r = (reach.bike ? 1.5 : 2.5) * (now ? 1.1 + Math.sin(t * 26) * 0.1 : 1); this.mark.position.set(reach.x, 0.07, -reach.d); this.mark.scale.set(r, r * 1.15, 1); this.mark.material.color.set(now ? '#ff3a1c' : '#ffc42e'); }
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
      mk.ring.material.color.set(chasing || s.kind === 'molotov' || s.kind === 'cracker' ? '#ffb400' : '#ff1f1f').multiplyScalar(1.3);
      if (s.kind === 'bullet') continue;
      const c = sim.chopper;
      const from = s.from || (s.src ||= { x: (s.x > 0 ? -1 : 1) * 16, d: 95 });
      const fd = s.from ? from.d : s.d + from.d;
      this.sync([s], (o) => o.look || o.kind, step, (o, g) => {
        const y = s.from?.y ? s.from.y * (1 - f) + 0.4 : s.from ? 2.2 + Math.sin(f * Math.PI) * 7 - f * 1.8 : 42 * (1 - f * f) + 0.4;
        chord(V, { x: from.x, d: fd }, s, f);
        const x = V.x, d = V.z;
        V.set(x, y, -d);
        g.lookAt(V.x * 2 - g.position.x, V.y * 2 - g.position.y, V.z * 2 - g.position.z);
        if (s.kind === 'missile') g.rotateY(Math.PI);
        if (s.look === 'shark') { this.leap(g, x, d, Math.sin((0.06 + f * 0.8) * Math.PI) * 4.6 + 0.4, Math.cos((0.06 + f * 0.8) * Math.PI), -Math.sign(from.x), t); if (!s.wet) { s.wet = true; this.splashUp(Math.sign(from.x) * 13, d); } return; }
        if (s.kind === 'rock') { g.rotation.set(t * 5, 1, t * 3); if (step && Math.random() < 0.5) this.bits.add(x, y, -d, 0, 1, 0, 0.5, 0.6, DUST, DUST, 1, 2, 2, 0.4); g.position.copy(V); return; }
        if (s.kind === 'molotov' || s.kind === 'cracker') g.rotation.set(t * 11, 0, t * 5);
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
    wall.material.side = THREE.DoubleSide; wall.material.forceSinglePass = true;
    return { wall, ring: mk(new THREE.RingGeometry(0.86, 1, 40), '#ff1f1f', 1), disc: mk(new THREE.CircleGeometry(1, 32), '#ff1f1f', 0.38) };
  }

  moveCamera(p, z, dt, playing) {
    const tall = this.camera.aspect < 0.8;
    const fast = THREE.MathUtils.clamp((p.v - 20) / 40, 0, 1);
    this.camX = (this.camX ?? 2) + (p.x - (this.camX ?? 2)) * Math.min(1, dt * 13);
    const fov = this.inside ? (tall ? 82 : 64) + fast * (this.still ? 3 : 14) : (tall ? 74 : 60) + fast * (this.still ? 4 : 17);
    this.camera.fov += (fov + (p.boosting && playing && !this.still ? 5 : 0) - this.camera.fov) * Math.min(1, dt * 4);
    this.shake *= Math.exp(-dt * 5);
    const k = this.still ? 0 : this.shake;
    const r = () => (Math.random() - 0.5) * k;
    if (this.cine) {
      // The replay: from behind at first, then low and close beside the rider
      const c = this.cine, at = this.fall ? this.rider.at || { x: this.fall.x, y: 1, z: this.fall.z } : { x: p.x, y: p.y + 1, z }, S = (c.at ||= { ...at }), q = this.fall ? Math.min(1, dt * 9) : 1;
      S.x += (at.x - S.x) * q; S.y += (at.y - S.y) * Math.min(1, dt * 9); S.z += (at.z - S.z) * q;
      const a = c.side * Math.min(1.45, 0.35 + c.a * 0.6 + c.near * 0.65), R = 7.4 - c.near * 1.6;
      const cx = THREE.MathUtils.clamp(S.x + Math.sin(a) * R, -6.4, 6.4), cz = S.z + Math.sqrt(Math.max(4, R * R - (cx - S.x) ** 2)) * (Math.cos(a) < -0.2 ? -1 : 1); // over the road, where no posts stand, and always as far away
      // Whatever stands between the camera and the rider is left out for as long as it is in the way. Close to the rider: look over it.
      let high = 0; const lx = S.x - cx, lz = S.z - cz, L2 = lx * lx + lz * lz;
      for (const m of c.hid || []) m.visible = true;
      c.hid = [];
      for (const { m } of this.models.values()) {
        const key = m.userData.key || '', half = /bus|truck|tank/.test(key) ? 5 : /^(moto|rider|person|rival)/.test(key) ? 0.9 : 2.3;
        let block = false;
        for (let k = -1; k <= 1 && m.visible; k++) {
          const mx = m.position.x - cx, mz = m.position.z + k * half - cz, f = (mx * lx + mz * lz) / L2, off = Math.hypot(mx - lx * f, mz - lz * f);
          if (mx * mx + mz * mz < 10 || (f > 0 && f < 0.66 && off < 1.9)) block = true; else if (f > 0 && f < 0.88 && off < 1.9) high = 1;
        }
        if (block) { m.visible = false; c.hid.push(m); }
      }
      c.high = (c.high ?? high) + (high - (c.high ?? high)) * Math.min(1, dt * 7);
      this.camera.position.set(cx + r() * 0.4, Math.max(0.6, 2.5 - c.near * 1.2 + S.y * 0.3) + c.high * 2.6 + r() * 0.4, cz);
      this.camera.fov = 58 - c.near * 6;
      this.camera.lookAt(S.x, S.y * 0.7 + 0.35, S.z - (1 - c.near) * 0.6); // the rider stays in the middle of the narrow picture
    } else if (!playing && !this.fall) {
      // Behind the start card: a slow look at the bike waiting at the light
      const a = 0.55 + Math.sin(performance.now() / 5000) * 0.18 + (this.shop ? 0 : this.spin || 0);
      // The bike stands right of the middle, above the row of tiles
      const free = (R, k) => (tall ? 0 : k * R * Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect);
      if (!this.held) { this.spin = (this.spin || 0) + (this.spinV || 0) * dt; this.spinV = (this.spinV || 0) * Math.exp(-dt * 2.2); this.rest = (this.rest || 0) + dt; } // a push with the finger, then it slows down
      if (this.shop) { // in the garage: close, slowly walking around the bike
        this.walk = (this.walk ?? 1.1) + (this.held || this.rest < 2.5 ? 0 : dt / 2.6);
        const q = this.walk + (this.spin || 0), short = !tall && stage.H < 480, R = tall ? 5 : short ? 4.5 : 3.9, side = free(R, 0.24);
        const px = p.x + Math.sin(q) * R, pz = z + Math.cos(q) * R;
        this.camera.position.set(px, 1.25, pz);
        // The panel is on the left (or below on a tall phone), so the bike sits right of the middle (or higher)
        this.camera.lookAt(p.x - Math.cos(q) * side, tall ? 0 : short ? -0.12 : 0.24, z + Math.sin(q) * side);
        this.camera.updateProjectionMatrix();
        return;
      }
      const short = !tall && stage.H < 480, R = tall ? 4.7 : short ? 4.6 : 4.1, side = free(R, 0.2);
      this.camera.position.set(p.x + Math.sin(a) * R, 1.5, z + Math.cos(a) * R);
      this.camera.lookAt(p.x - Math.cos(a) * side, tall ? 0.6 : short ? 0.05 : 0.42, z + Math.sin(a) * side);
    } else if (this.inside) {
      // Rider's eyes: lean with the bike, look into the turn
      const l = this.lean * 0.75, h = 1.53, q = k * 0.16, hum = this.still ? 0 : Math.sin(this.time * 31) * 0.0016 * fast;
      this.camera.position.set(p.x - Math.sin(l) * h + r() * 0.12, p.y + Math.cos(l) * h + hum + p.wheel * 0.16 + r() * 0.12, z + 0.16);
      const into = this.still ? 0 : THREE.MathUtils.clamp(onRoad(V, 0, 0, -z + 18) * 0.5, -0.45, 0.45);
      this.camera.rotation.set((tall ? -0.17 : -0.12) + p.wheel * 0.13 + (p.tilt || 0) * 0.6 + (this.still ? 0 : p.flip) + (Math.random() - 0.5) * q * 0.2, -p.vx * 0.016 - into, l * (this.still ? 0.3 : 0.55), 'YXZ');
    } else if (this.fall?.bike) {
      // After the crash: come down and keep the rider in the middle
      const at = this.rider.at || this.fall, f = Math.min(1, this.fall.t / 0.9), e = f * f * (3 - 2 * f), mix = THREE.MathUtils.lerp;
      this.camX += (at.x * 0.8 - this.camX) * Math.min(1, dt * 5);
      this.camera.position.set(this.camX + r() * 0.6, mix((tall ? 3.9 : 2.75) + (this.camY || 0), tall ? 3 : 2.1, e) + r() * 0.6, z + mix(tall ? 7 : 5.3, tall ? 5.6 : 4.4, e));
      this.camera.lookAt(this.camX + (at.x - this.camX) * 0.7, mix(tall ? 1.2 : 1.35, tall ? 0 : 0.55, e) + ((at.y ?? 1) - 0.3) * 0.35 * e, z - mix(12, 0.8, e));
    } else {
      this.camY = (this.camY || 0) + (p.y * 0.8 - (this.camY || 0)) * Math.min(1, dt * 6);
      this.camera.position.set(this.camX + r(), (tall ? 3.9 : 2.75) + this.camY + r() + p.wheel * 0.3, z + (tall ? 7 : 5.3) + fast * 0.7 + r());
      this.camera.lookAt(this.camX + (p.x - this.camX) * 0.4 + r() * 0.5, (tall ? 1.2 : 1.35) + this.camY * 0.7, z - 12);
      // Look into the bend: the camera swings round to the outside, and leans along
      const look = onRoad(V, 0, 0, -z + 16), into = (this.into = (this.into || 0) + (THREE.MathUtils.clamp(look * 0.55, -0.5, 0.5) - (this.into || 0)) * Math.min(1, dt * 5));
      if (Math.abs(into) > 1e-4) { V.copy(this.camera.position); V.x -= p.x; V.z -= z; V.applyAxisAngle(UP, -into); this.camera.position.set(p.x + V.x, this.camera.position.y, z + V.z); this.camera.rotateOnWorldAxis(UP, -into); }
      this.camera.rotateZ(this.still ? 0 : this.lean * 0.2);
    }
    this.camera.updateProjectionMatrix();
  }

  // Where a point of the road is on screen, for the score notes
  toScreen(x, d, y = 2.2) {
    onRoad(V, x, y, d);
    V.project(this.camera);
    return { x: (V.x * 0.5 + 0.5) * stage.W, y: (-V.y * 0.5 + 0.5) * stage.H, ok: V.z < 1 };
  }
}
// Four legs in a gallop, or two legs and two arms
function gallop(legs, d, k) { legs.forEach((l, i) => { l.rotation.x = Math.sin(d + [0, 0.7, 3.4, 4.1][i]) * k; }); }
const T = new THREE.Vector3(), BRASS = new THREE.Color('#ffc04a');
const UP = new THREE.Vector3(0, 1, 0), ZAP = new THREE.Color('#7cecff'), SHOW = ['#ff4fb0', '#4fd0ff', '#ffe14a', '#6dff7c', '#ff7a2a', '#c07cff'].map((c) => new THREE.Color(c));
const abroad = (d) => (inCity(d) ? 'city' : landOf(d));
const DIRT = { desert: new THREE.Color('#d9b27a'), snow: new THREE.Color('#e8f0fb'), mud: new THREE.Color('#6b4d30'), canyon: new THREE.Color('#b5714a') };
// What flies about when something breaks: how many, two colours, size, does it float
const SPLIT = Object.fromEntries(Object.entries({ box: [16, '#c79a56', '#8f6a36', 0.2], barrier: [12, '#e9e6de', '#c3231b', 0.18], cone: [4, '#ff5a14', '#ffffff', 0.12], tyres: [10, '#1b1c1f', '#3a3b40', 0.25], chicken: [16, '#ffffff', '#e8dcc4', 0.15, true] }).map(([k, [n, a, b, s, f]]) => [k, [n, new THREE.Color(a), new THREE.Color(b), s, f]]));
const AMBER = new THREE.Color('#ff8a10');
const PURPLE = new THREE.Color('#e06ac0'), RED = new THREE.Color('#ff1020'), BLUE = new THREE.Color('#1c48ff'), SPRAY = new THREE.Color('#aab4c4'), STAR = new THREE.Color('#ffe14a');
