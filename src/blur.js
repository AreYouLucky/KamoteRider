// Motion blur, as a camera with an open shutter sees it: every point is smeared along the way it moved since the last picture.
// The rider, and whatever rides along, stays sharp.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const MAX = 12;
export class MotionBlur extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.last = new THREE.Matrix4();
    this.now = new THREE.Matrix4();
    this.boxes = Array.from({ length: MAX }, () => new THREE.Vector4());
    this.moves = Array.from({ length: MAX }, () => new THREE.Vector2());
    this.material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { pic: { value: null }, depth: { value: null }, back: { value: new THREE.Matrix4() }, last: { value: this.last }, open: { value: 0 }, box: { value: this.boxes }, move: { value: this.moves }, count: { value: 0 }, spin: { value: new THREE.Vector3(1, 0, 0) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D pic, depth; uniform mat4 back, last; uniform float open; uniform vec4 box[${MAX}]; uniform vec2 move[${MAX}]; uniform int count; uniform vec3 spin;
        vec2 trail(vec2 uv) {
          vec4 w = back * vec4(vec3(uv, texture2D(depth, uv).r) * 2. - 1., 1.); w /= w.w;
          vec3 was = w.xyz; bool own = false;
          if (w.y > .06 && w.y < 4.5) for (int i = 0; i < count; i++) if (abs(w.x - box[i].x) < box[i].z && abs(w.z - box[i].y) < box[i].w) { was.xz -= move[i]; own = true; break; }
          if (!own) { vec2 r = vec2(was.x, was.z - spin.z); was.xz = vec2(r.x * spin.x - r.y * spin.y, r.x * spin.y + r.y * spin.x + spin.z); } // the road has turned under the rider
          vec4 q = last * vec4(was, 1.);
          vec2 v = (uv - (q.xy / q.w * .5 + .5)) * open; float l = length(v);
          return l > .06 ? v * .06 / l : v;
        }
        float hash(vec2 p) { return fract(52.9829 * fract(dot(p, vec2(.06711, .00584)))); }
        void main() {
          vec2 v = trail(vUv); vec4 sum = texture2D(pic, vUv); float n = 1., j = hash(gl_FragCoord.xy) - .5;
          if (length(v) > .0006) for (int i = -6; i <= 6; i++) {
            vec2 at = vUv + v * (float(i) + j) / 6.5;
            if (at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1.) continue;
            // Nothing sharp may leak into the blur: a rider's colours stay with the rider
            float k = step(length(v) * .3, length(trail(at)));
            sum += texture2D(pic, at) * k; n += k;
          }
          gl_FragColor = sum / n;
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  // What moves by itself: the rider and everybody near
  follow(sim, dt) {
    const dir = sim.road.heading(sim.p.d), a = dt > 0 ? (dir - (this.dir ?? dir)) * 0.25 : 0; this.dir = dir; // only a little of the turning, or no sign can be read in a curve
    this.material.uniforms.spin.value.set(Math.cos(a), Math.sin(a), -sim.p.d);
    let n = 0;
    const put = (x, d, w, l, vx, v) => { if (n < MAX) { this.boxes[n].set(x, -d, w, l); this.moves[n++].set(vx * dt, -v * dt); } }, p = sim.p;
    put(p.x, p.d, sim.ride.hw + 0.7, sim.ride.hl + 0.7, p.vx, p.v);
    for (const o of [...sim.cops, ...sim.tanks, ...(sim.boss ? [sim.boss] : []), ...sim.traffic]) if (Math.abs(o.d - p.d) < 60 && !o.wrecked) put(o.x, o.d, (o.hw || 1) + 0.25, (o.hl || 2) + 0.25, o.vx || 0, o.dir < 0 ? -o.v : o.v || 0);
    this.material.uniforms.count.value = n;
    this.material.uniforms.open.value = dt > 0 ? Math.min(1, (1 / 60) / dt) * (sim.p.boosting ? 1.25 : 0.9) : 0;
  }
  render(renderer, write, read) {
    const u = this.material.uniforms, c = this.camera;
    this.now.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    u.back.value.copy(this.now).invert();
    if (!this.seen) { this.last.copy(this.now); this.seen = true; }
    u.pic.value = read.texture; u.depth.value = read.depthTexture;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(renderer);
    this.last.copy(this.now);
  }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}

// The light version for phones: the picture as it is, pulled outward at the edges only. No extra drawing of the city.
export class EdgeBlur {
  constructor() {
    this.scene = new THREE.Scene(); this.eye = new THREE.Camera(); this.from = new THREE.Vector2(0, 0); this.size = new THREE.Vector2();
    this.u = { pic: { value: null }, much: { value: 0 }, mid: { value: new THREE.Vector2(0.5, 0.56) }, who: { value: new THREE.Vector4(0.5, 0.25, 0.1, 0.2) }, wind: { value: 0 }, time: { value: 0 } };
    // A frame around the middle: nothing is computed where nothing blurs
    const g = new THREE.BufferGeometry(), out = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hole = [[-0.26, -0.16], [0.26, -0.16], [0.26, 0.4], [-0.26, 0.4]];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...out, ...hole].flatMap(([x, y]) => [x, y, 0]), 3));
    g.setIndex([0, 1, 2, 3].flatMap((i) => { const k = (i + 1) % 4; return [i, k, k + 4, i, k + 4, i + 4]; }));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, toneMapped: false, uniforms: this.u,
      vertexShader: 'varying vec2 at; void main(){ at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 at; uniform sampler2D pic; uniform float much, wind, time; uniform vec2 mid; uniform vec4 who;
        float away(vec2 q){ return smoothstep(.7, 1.2, length((q - who.xy) / who.zw)); } // the rider stays sharp and leaves no smear
        float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
        void main(){ vec2 d = at - mid; float r = length(d * vec2(1., .9)), far = smoothstep(.13, .56, r) * away(at), j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        if (far < .02) discard;
        vec4 c = vec4(0.); for (int i = 0; i < 5; i++) { vec2 q = at - d * (float(i) + j) / 5. * .2 * far * much; float k = .02 + away(q); c += vec4(texture2D(pic, q).rgb * k, k); }
        c.rgb /= c.a;
        // Wind: thin streaks flying outward, only when it goes really fast
        if (wind > .01) { float a = atan(d.y, d.x) * 28., n = floor(a), h = hash(n), run = fract(h * 7. + time * (1.6 + h) - r * 1.1);
          c.rgb += step(.72, h) * smoothstep(.5, .0, abs(fract(a) - .5) * 3.) * smoothstep(.75, 1., run) * smoothstep(.28, .6, r) * away(at) * wind * .3; }
        gl_FragColor = vec4(c.rgb, min(1., far * 4.)); }`,
    }));
    m.frustumCulled = false; this.scene.add(m);
  }
  draw(renderer, much, wind = 0, time = 0) {
    if (much < 0.05) return;
    renderer.getDrawingBufferSize(this.size);
    const { x, y } = this.size;
    if (!this.pic || this.pic.image.width !== x || this.pic.image.height !== y) { this.pic?.dispose(); this.pic = new THREE.FramebufferTexture(x, y); this.pic.minFilter = this.pic.magFilter = THREE.LinearFilter; this.u.pic.value = this.pic; }
    renderer.copyFramebufferToTexture(this.pic);
    this.u.much.value = much; this.u.wind.value = wind; this.u.time.value = time % 100;
    const clear = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate;
    renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    renderer.render(this.scene, this.eye);
    renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shadows;
  }
}
