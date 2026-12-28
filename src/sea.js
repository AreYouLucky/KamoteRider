// The sea: rolling waves that bend the water itself, fine ripples, sky and sun mirrored in it, foam on the crests and on the sand.
import * as THREE from 'three';
import { breeze, sunColor } from './look.js';
import { skyNow, SKY_UV } from './sky.js';
import { noise } from './textures.js';

function ripples() {
  const S = 256, a = noise(S, 9, 5, 61), b = noise(S, 22, 3, 62), h = (x, y) => { const i = ((y & 255) << 8) | (x & 255); return a[i] * 0.7 + b[i] * 0.3; }, px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px.set([128 + (h(x + 1, y) - h(x - 1, y)) * 900, 128 + (h(x, y + 1) - h(x, y - 1)) * 900, h(x, y) * 255, 255], (y * S + x) * 4);
  const t = new THREE.DataTexture(px, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const kinds = new Map(); // one material for each distance of the shore
// One 40 m piece. shore = where the dry sand ends. side: -1 left of the road, 1 right of it
export function seaMesh(shore, length, side = -1) {
  const xs = [0, 1.2, 2.4, 3.7, 5, 6.5, 8, 10, 12, 14.5, 17, 20, 23.5, 27.5, 32, 37, 43, 50, 60, 75, 100, 150, 230, 390], rows = 20, pos = [], idx = [];
  for (let j = 0; j <= rows; j++) for (const x of xs) pos.push(side * (shore + x), 0, length / 2 - j / rows * length);
  for (let j = 0; j < rows; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, c = a + xs.length; idx.push(...(side < 0 ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (!kinds.has(shore)) {
    const m = new THREE.MeshBasicMaterial(), bends = m.onBeforeCompile;
    kinds.set(shore, m); m.customProgramCacheKey = () => `sea${shore}`;
    m.onBeforeCompile = (s) => {
      bends(s);
      Object.assign(s.uniforms, { seaTime: breeze.time, gust: breeze.wind, sunColor, sky: skyNow, ripple: { value: ripples() } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float seaTime, gust; varying vec3 vSea; varying vec3 vWave;
        // direction, length in metres, height
        void roll(vec2 way, float len, float tall, vec2 at, inout vec3 p, inout vec2 lean) {
          float k = 6.2832 / len, a = k * dot(way, at) - sqrt(9.8 * k) * seaTime; float s = sin(a), c = cos(a);
          p += vec3(way.x * c * tall * .7, s * tall, way.y * c * tall * .7); lean += way * k * tall * c;
        }`)
        .replace('#include <begin_vertex>', `
        #ifdef USE_INSTANCING
        vec3 W = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz, move = vec3(0.);
        #else
        vec3 W = (modelMatrix * vec4(position, 1.)).xyz, move = vec3(0.);
        #endif
        vec3 unused = vec3(0.); vec2 lean = vec2(0.);
        float out1 = abs(W.x) - ${shore.toFixed(2)}, big = smoothstep(1., 26., out1) * (.65 + gust * .75);
        roll(vec2(.96, .28), 17., .30, W.xz, move, lean); roll(vec2(.8, -.6), 9.5, .15, W.xz, move, lean);
        roll(vec2(.55, .835), 5.6, .075, W.xz, move, lean); roll(vec2(1., 0.), 31., .26, W.xz, move, lean);
        move *= big; lean *= big;
        float wash = sin(seaTime * .75 + W.z * .06 + sin(W.z * .17) * .8);
        vec3 transformed = position + move; transformed.y += .07 + .05 * wash * smoothstep(8., 0., out1);
        vSea = vec3(W.x, out1, W.z); vWave = vec3(lean, move.y);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float seaTime; uniform vec2 compass; uniform vec3 sunColor; uniform sampler2D sky, ripple; varying vec3 vSea; varying vec3 vWave; ${SKY_UV}`)
        .replace('#include <opaque_fragment>', `
        vec2 q = vSea.xz; float dist = length(vRay), out1 = vSea.y;
        vec3 r1 = texture2D(ripple, q / 7. + seaTime * vec2(.03, .021)).rgb, r2 = texture2D(ripple, q / 2.9 - seaTime * vec2(.045, -.03)).rgb, r3 = texture2D(ripple, q / 31. + seaTime * .006).rgb;
        vec2 fine = ((r1.xy + r2.xy * .8) - .9) * (.55 / (1. + dist * .012)) + (r3.xy - .5) * .3;
        vec3 n = normalize(vec3(-vWave.x - fine.x, 1., -vWave.y - fine.y)), ray = vRay / dist;
        float face = max(dot(-ray, n), 0.), mirror = .02 + .98 * pow(1. - face, 5.);
        vec3 r = reflect(ray, n); r.y = abs(r.y) + .015;
        vec3 away = normalize(r); away.xz = vec2(away.x * compass.x - away.z * compass.y, away.x * compass.y + away.z * compass.x);
        vec3 above = textureLod(sky, skyUv(away), 1.).rgb;
        float deep = 1. - exp(-out1 * .07);
        vec3 body = mix(vec3(.10, .42, .38), vec3(.006, .085, .15), deep);
        float day = .16 + dot(sunColor, vec3(.12));
        // Sunlight that shines through the top of a wave
        body = body * day + vec3(.03, .30, .24) * sunColor * .16 * smoothstep(.05, .55, vWave.z) * (.35 + .65 * pow(max(dot(ray, vec3(sunDir.x, 0., sunDir.z)), 0.), 2.));
        vec3 c = mix(body, above, mirror * .92);
        float g = max(dot(normalize(r), sunDir), 0.);
        c += sunColor * (pow(g, 260.) * 3. + pow(g, 26.) * .16);
        // Foam: on steep crests, in lines that roll to the beach, and where the water ends
        float lace = r1.b * .6 + r2.b * .55, wash = sin(seaTime * .75 + q.y * .06 + sin(q.y * .17) * .8);
        float edge = 1.1 + wash * 1.0 + (r3.b - .5) * 2.4;
        if (out1 < edge - .25 + (lace - .55) * .9) discard;
        float line = pow(.5 + .5 * sin(out1 * .85 + seaTime * .95 + (r3.b - .5) * 9.), 9.) * smoothstep(15., 5., out1);
        float foam = smoothstep(.42, .75, lace + smoothstep(.22, .62, vWave.z) * .34 - .22) * smoothstep(120., 30., dist) + line * smoothstep(.38, .62, lace) + smoothstep(1.5, .1, out1 - edge) * smoothstep(.3, .5, lace);
        outgoingLight = mix(c, vec3(.80, .86, .86) * (day * 1.25 + .12), clamp(foam, 0., .92));
        #include <opaque_fragment>`);
    };
  }
  const mesh = new THREE.Mesh(g, kinds.get(shore));
  mesh.frustumCulled = false;
  return mesh;
}
