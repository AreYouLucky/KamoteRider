// The sky: sunlight scattered by air (Rayleigh and Mie) and clouds that are marched through as real volumes.
// That is far too much work for every picture, so it is painted into a texture strip by strip, all the time,
// and the picture on screen glides from one finished sky to the next.
import * as THREE from 'three';
import { SUN0 as SUN } from './look.js';
import { seeded } from './sim.js';
import { cloudMap } from './textures.js';

const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
// The texture is sharpest straight ahead and near the horizon, where the rider looks
const TO_UV = `vec2 skyUv(vec3 d) {
  float a = atan(d.x, -d.z) / 3.14159265, s = sign(a) * pow(abs(a), .6);
  for (int i = 0; i < 3; i++) s -= (.35 * s + .65 * s * s * s - a) / (.35 + 1.95 * s * s);
  return vec2(s * .5 + .5, sqrt(max(asin(clamp(d.y, 0., 1.)), 0.) / 1.5707963));
}`;
export const skyNow = { value: null }; // for the sea to mirror
export const SKY_UV = TO_UV;

// Puffs in a cube that repeats: r = big shapes, g = the small bites taken out of their edges
function puffs(N) {
  const r = seeded(77), out = new Uint8Array(N * N * N * 2);
  const cells = (n) => { const p = Float32Array.from({ length: n * n * n * 3 }, r); return { n, p }; };
  const worley = ({ n, p }, x, y, z) => {
    x *= n; y *= n; z *= n;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    let best = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const c = (((Z + k + n) % n) * n + ((Y + j + n) % n)) * n + ((X + i + n) % n), a = X + i + p[c * 3] - x, b = Y + j + p[c * 3 + 1] - y, d = Z + k + p[c * 3 + 2] - z, q = a * a + b * b + d * d;
      if (q < best) best = q;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  const big = cells(3), mid = cells(6), low = cells(10), fine = cells(14);
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = x / N, b = y / N, c = z / N;
    out[o++] = 255 * (worley(big, a, b, c) * 0.6 + worley(mid, a, b, c) * 0.28 + worley(low, a, b, c) * 0.12);
    out[o++] = 255 * worley(fine, a, b, c);
  }
  const t = new THREE.Data3DTexture(out, N, N, N);
  t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

const PAINT = (steps) => `
  precision highp sampler3D;
  varying vec2 vUv; uniform vec3 top, low, cloud, sunTint; uniform float odd, cover, puff, sunUp, dust, time; uniform sampler3D puffMap;
  const vec3 SUN = ${v3(SUN)};
  const vec3 RAY = vec3(.0058, .0135, .0331);
  // How much air lies along a ray, thin (x) and dusty (y), up to the edge of the air
  float edge(vec3 p, vec3 d, float R) { float b = dot(p, d), c = dot(p, p) - R * R; return -b + sqrt(max(b * b - c, 0.)); }
  vec3 air(vec3 d) {
    vec3 sun = normalize(vec3(SUN.x, sunUp, SUN.z)), p = vec3(0., 6371.3, 0.);
    float mu = dot(d, SUN), len = edge(p, d, 6441.) / 10.;
    vec3 sumR = vec3(0.), sumM = vec3(0.); vec2 deep = vec2(0.);
    float mie = .0045 * dust;
    for (int i = 0; i < 10; i++) {
      float f = (float(i) + .5) / 10., t = f * f * len * 10., w = 2. * f * len;
      vec3 q = p + d * t; float h = length(q) - 6371.;
      vec2 here = exp(-h / vec2(8., 1.3)) * w; deep += here;
      float s = edge(q, sun, 6441.) / 5.; vec2 up = vec2(0.);
      for (int j = 0; j < 5; j++) { float g = (float(j) + .5) / 5., hh = length(q + sun * g * g * s * 5.) - 6371.; up += exp(-max(hh, 0.) / vec2(8., 1.3)) * 2. * g * s; }
      vec3 through = exp(-RAY * (deep.x + up.x) - mie * 1.1 * (deep.y + up.y) - vec3(.00065, .0019, .00009) * (deep.x + up.x) * .6);
      sumR += through * here.x; sumM += through * here.y;
    }
    float g = .76;
    return 15. * (sumR * RAY * .0597 * (1. + mu * mu) + sumM * mie * .1194 * (1. - g * g) * (1. + mu * mu) / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5)));
  }
  float thick(vec3 p, float fine) {
    float h = clamp((p.y - 1.4) / 1.9, 0., 1.);
    vec3 q = p + vec3(time * .012, 0., time * .004);
    float shape = texture(puffMap, q * vec3(.105, .16, .105)).r * .8 + texture(puffMap, q * .031 + .3).r * .32;
    float round = smoothstep(0., .14, h) * (1. - smoothstep(.35 + .4 * cover, 1., h));
    float v = shape * round - (.6 - puff * .3);
    if (v <= 0.) return 0.;
    return max(v - fine * (1. - texture(puffMap, q * .55).g) * .1, 0.) * 13.;
  }
  void main() {
    float s = vUv.x * 2. - 1., az = 3.14159265 * (.35 * s + .65 * s * s * s), el = vUv.y * vUv.y * 1.5707963;
    vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
    vec3 flatSky = mix(low, top, pow(smoothstep(0., .6, d.y), .55));
    vec3 c = mix(air(normalize(d + vec3(0., .012, 0.))), flatSky, max(.18 + cover * .72, odd)); // odd: a sky of another world, painted instead of scattered
    float mu = max(dot(d, SUN), 0.), clear = 1., g = .55;
    // The clouds, between 1.4 and 3.3 km up
    if (d.y > .02 && puff > .02) {
      float a = 1.4 / (d.y + .015), b = min(3.3 / (d.y + .015), a + 9.), w = (b - a) / ${steps}.;
      float t = a + w * (.4 + .2 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))));
      vec3 light = vec3(0.), sky = mix(top, cloud, .55) * .62;
      float gleam = mix(.75, (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5), .42);
      for (int i = 0; i < ${steps}; i++) {
        vec3 p = d * t; p.y += t * .015;
        float v = thick(p, 1.);
        if (v > .001) {
          float up = 0.;
          for (int j = 1; j < 5; j++) up += thick(p + SUN * float(j * j) * .055, 0.) * float(j) * .045;
          float sun = exp(-up * 3.2) * .8 + exp(-up * .7) * .2, powder = 1. - .55 * exp(-v * 3.);
          float h = clamp((p.y - 1.4) / 1.9, 0., 1.);
          vec3 l = sunTint * sun * powder * gleam * (1. - cover * .8) + sky * (.55 + .6 * h);
          float pass = exp(-v * w * 4.5);
          light += clear * (1. - pass) * l; clear *= pass;
          if (clear < .03) { clear = 0.; break; }
        }
        t += w;
      }
      float far = exp(-a * .035);
      light = mix(c * (1. - clear), light, far); // distant ones fade into the air
      c = c * clear + light;
      clear = mix(1., clear, smoothstep(.02, .06, d.y));
    }
    gl_FragColor = vec4(c, clear);
  }`;

export class Sky {
  constructor(renderer, light) {
    this.renderer = renderer;
    this.W = light ? 768 : 1536; this.H = light ? 224 : 448;
    this.strips = light ? 32 : 32;
    this.look = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, sunTint: { value: new THREE.Color() }, odd: { value: 0 }, cover: { value: 0 }, puff: { value: 0 }, sunUp: { value: 0.2 }, dust: { value: 1 }, time: { value: 0 }, puffMap: { value: puffs(light ? 40 : 56) } };
    const make = () => { const t = new THREE.WebGLRenderTarget(this.W, this.H, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }); t.scissorTest = true; return t; };
    this.old = make(); this.now = make(); this.next = make();
    this.page = new THREE.Scene();
    this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const paint = new THREE.ShaderMaterial({ uniforms: this.look, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PAINT(light ? 18 : 40) });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint);
    sheet.frustumCulled = false;
    this.page.add(sheet);
    this.strip = 0; this.fresh = true;

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: null }, b: skyNow, f: { value: 0 }, air: { value: new THREE.Color() }, cover: this.look.cover, space: { value: 0 }, wisps: { value: cloudMap() } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 v; uniform sampler2D a, b, wisps; uniform float f, cover, space; uniform vec3 air; ${TO_UV}
        void main(){ vec3 d = normalize(v); vec2 q = skyUv(d);
        vec4 c = mix(textureLod(a, q, 0.), textureLod(b, q, 0.), f);
        float s = max(dot(d, ${v3(SUN)}), 0.);
        c.rgb *= 1. + (texture2D(wisps, d.xz / (d.y + .2) * .6).g - .5) * .16 * (1. - c.a); // the finest wisps
        c.rgb += (vec3(1., .66, .34) * (pow(s, 9.) * .16 + pow(s, 70.) * .4) + vec3(1., .86, .62) * pow(s, 1700.) * 11. * c.a) * (1. - cover * .92) * (.35 + .65 * c.a);
        if (space > .01) { // stars, and a planet with rings
          vec3 g = floor(d * 90.); vec3 r = fract(sin(vec3(dot(g, vec3(127.1, 311.7, 74.7)), dot(g, vec3(269.5, 183.3, 246.1)), dot(g, vec3(113.5, 271.9, 124.6)))) * 43758.5);
          c.rgb += space * c.a * step(.965, r.x) * smoothstep(.38, .05, length(fract(d * 90.) - .3 - r * .4)) * (1.2 + 3. * r.y) * mix(vec3(.6, .85, 1.), vec3(1., .7, .95), r.z) * smoothstep(.05, .3, d.y);
          vec3 P = normalize(vec3(-.42, .40, -1.)), X = normalize(cross(vec3(.25, 1., 0.), P)), Y = cross(P, X); vec2 u = vec2(dot(d, X), dot(d, Y)) / .15; float r2 = dot(u, u), front = step(0., dot(d, P));
          float ball = smoothstep(1.02, .98, r2) * front; vec3 n = vec3(u, sqrt(max(1. - r2, 0.)));
          vec3 skin = mix(vec3(.95, .42, .30), vec3(1., .78, .45), .5 + .5 * sin(u.y * 13. + sin(u.x * 3.) * 1.2)) * (.12 + 1.1 * max(dot(n, normalize(vec3(.7, .45, .5))), 0.));
          float q = length(vec2(u.x, u.y * 3.6)), ring = smoothstep(1.3, 1.36, q) * smoothstep(2.15, 2.08, q) * (.45 + .4 * sin(q * 26.)) * front * (1. - ball * step(0., u.y));
          c.rgb = mix(c.rgb, skin, ball * space * .96 * c.a); c.rgb = mix(c.rgb, vec3(.75, .9, 1.), ring * space * .8 * c.a);
        }
        gl_FragColor = vec4(mix(c.rgb, air, exp(-max(d.y, 0.) * 15.)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = 0.5; // after everything solid: only the sky that shows is computed
  }

  paint(target, from, to) {
    const r = this.renderer, was = r.getRenderTarget();
    target.scissor.set(Math.floor(from * this.W), 0, Math.ceil((to - from) * this.W) + 1, this.H);
    r.setRenderTarget(target);
    const auto = r.autoClear, shadows = r.shadowMap.autoUpdate;
    r.autoClear = false; r.shadowMap.autoUpdate = false;
    r.render(this.page, this.eye);
    r.autoClear = auto; r.shadowMap.autoUpdate = shadows;
    r.setRenderTarget(was);
  }

  update(time, look, air) {
    const u = this.look;
    if (this.fresh || this.strip === 0) { // one sky is painted with one set of values
      for (const k of ['top', 'low', 'cloud', 'sunTint']) u[k].value.copy(look[k]);
      for (const k of ['odd', 'cover', 'puff', 'sunUp', 'dust']) u[k].value = look[k];
      u.time.value = time;
    }
    if (this.fresh) { this.fresh = false; this.strip = 0; for (const t of [this.old, this.now]) this.paint(t, 0, 1); }
    this.paint(this.next, this.strip / this.strips, (this.strip + 1) / this.strips);
    this.strip++;
    const d = this.dome.material.uniforms;
    d.a.value = this.old.texture; skyNow.value = this.now.texture; d.f.value = this.strip / this.strips;
    d.air.value.copy(air); d.space.value = look.space || 0;
    if (this.strip === this.strips) { [this.old, this.now, this.next] = [this.now, this.next, this.old]; this.strip = 0; d.a.value = this.old.texture; skyNow.value = this.now.texture; d.f.value = 0; }
  }
}
