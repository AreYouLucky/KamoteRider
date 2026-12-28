// Real models: motorcycles by mint.gg (CC0) and people by Microsoft Rocketbox (MIT), made small by tools/bake.mjs.
// Close up they have their own textures. Far away, in shadows and in the wet road, a simple version stands in,
// made of the same kind of coloured corners as everything else (see shape.js).
import * as THREE from 'three';
import { rimmed } from './look.js';

const text = atob((await import('./pack.js')).default), // a file of its own on the website, so that the loading screen is there first
  z = new Uint8Array(text.length);
for (let i = 0; i < z.length; i++) z[i] = text.charCodeAt(i);
const raw = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const headLength = new DataView(raw.buffer).getUint32(0, true), start = 4 + headLength;
export const REAL = JSON.parse(new TextDecoder().decode(raw.subarray(4, start)));
const cut = ([at, n]) => raw.subarray(start + at, start + at + n);

// The opposite of tools/numbers.js
const unfold = (d) => (d >>> 1) ^ -(d & 1);
const high = (b, n, j) => (b[j] << 8) | b[n + j];
function numbers(place, st, all) { const b = cut(place), n = b.length / 2, rows = n / st, out = new Uint16Array(n), last = new Uint16Array(st); for (let i = 0; i < n; i++) { const k = i % st; out[i] = last[k] = (last[k] + unfold(high(b, n, (i - k) / st + k * rows))) & all; } return out; }
function triangles(place) { const b = cut(place), n = b.length / 2, out = new Uint16Array(n); for (let i = 0, next = 0; i < n; i++) { out[i] = next - high(b, n, i); if (out[i] === next) next++; } return out; }
function guessed(place, st, idx, all) {
  const b = cut(place), wide = all > 255, n = wide ? b.length / 2 : b.length, rows = n / st, out = new Uint16Array(n);
  for (let i = 0, next = 0; i < idx.length; i++) {
    if (idx[i] !== next) continue;
    const v = next++, t = i - i % 3; let p = -1, q = -1;
    for (let k = t; k < t + 3; k++) if (idx[k] < v) { if (p < 0) p = idx[k]; else q = idx[k]; }
    if (p < 0) p = v - 1;
    for (let s = 0; s < st; s++) { const j = v + s * rows, guess = p < 0 ? 0 : q < 0 ? out[p * st + s] : (out[p * st + s] + out[q * st + s]) >> 1; out[v * st + s] = (guess + unfold(wide ? high(b, n, j) : b[j])) & all; }
  }
  return out;
}
const columns = (place, size, make = (x) => x, Kind = Float32Array) => { const b = cut(place), n = b.length / size, out = new Kind(b.length); for (let k = 0; k < size; k++) for (let i = 0; i < n; i++) out[i * size + k] = make(b[k * n + i]); return out; };
const made = new Map();
function shape(o) {
  if (made.has(o)) return made.get(o);
  // Seen close up (with pictures) the numbers stay small on the graphics chip too. The simple version is still joined with other parts
  const g = new THREE.BufferGeometry(), near = !!o.uv, q = numbers(o.p, 3, 8191), idx = triangles(o.i), n = q.length / 3, p = new Float32Array(q.length), add = (name, a, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, size, norm));
  for (let i = 0; i < p.length; i++) p[i] = o.lo[i % 3] + q[i] / 8191 * o.span[i % 3];
  const d = guessed(o.nr, 2, idx, 255), size = near ? 4 : 3, nr = near ? new Int8Array(n * 4) : new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = d[i * 2] / 127.5 - 1, y = d[i * 2 + 1] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0), k = i * size;
    x += x < 0 ? t : -t; y += y < 0 ? t : -t; const l = (near ? 127 : 1) / Math.hypot(x, y, z);
    if (near) { nr[k] = Math.round(x * l); nr[k + 1] = Math.round(y * l); nr[k + 2] = Math.round(z * l); } else { nr[k] = x * l; nr[k + 1] = y * l; nr[k + 2] = z * l; }
  }
  add('position', p, 3); add('normal', nr, size, near);
  if (near) add('uv', guessed(o.uv, 2, idx, 8191).map((x) => Math.round(x * 65535 / 8191)), 2, true);
  if (o.si && near) { add('skinIndex', columns(o.si, 4, undefined, Uint8Array), 4); add('skinWeight', columns(o.sw, 4, undefined, Uint8Array), 4, true); }
  else if (o.si) { add('skinIndex', columns(o.si, 4, undefined, Uint16Array), 4); add('skinWeight', columns(o.sw, 4, (x) => x / 255), 4); }
  if (!near) { add('color', columns(o.c, 3, (x) => (x / 255) ** 2), 3); add('finish', columns(o.f, 2, (x) => x / 255), 2); g.userData.mask = columns(o.m, 2, (x) => x / 255); }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  made.set(o, g);
  return g;
}

const pictures = new Map();
await Promise.all([...Object.values(REAL.bikes), ...Object.values(REAL.people)].flatMap((o) => [[o.map, THREE.SRGBColorSpace], [o.fin, THREE.NoColorSpace]]).map(async ([place, space]) => {
  const t = new THREE.Texture(await createImageBitmap(new Blob([cut(place)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  Object.assign(t, { flipY: false, colorSpace: space, anisotropy: space ? 4 : 1, needsUpdate: true });
  pictures.set(place, t);
}));

const material = (o, key, uniforms, code, more = {}) => {
  const m = rimmed(new THREE.MeshStandardMaterial({ map: pictures.get(o.map), roughnessMap: pictures.get(o.fin), metalnessMap: pictures.get(o.fin), roughness: 1, metalness: 1, envMapIntensity: 1.1, ...more })), was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${Object.entries(uniforms).map(([k, u]) => `uniform ${u.value.isColor ? 'vec3' : 'float'} ${k};`).join(' ')}`).replace('#include <map_fragment>', `#include <map_fragment>\n${code}`);
    if (more.side) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); // hair: both sides of a strand are lit like the head
  };
  m.customProgramCacheKey = () => key;
  return m;
};
// What is left of it after an explosion
const charred = (m) => { const b = m.clone(); b.color.set('#2b2523'); b.envMapIntensity = 0.35; b.onBeforeCompile = m.onBeforeCompile; b.customProgramCacheKey = m.customProgramCacheKey; m.userData.burnt = b; return m; };

const painted = new Map();
export function bikeMaterial(id, paint) {
  const key = id + paint;
  if (!painted.has(key)) painted.set(key, charred(material(REAL.bikes[id], 'real bike', { coat: { value: new THREE.Color(paint) }, gain: { value: REAL.bikes[id].gain } }, `{
    float k = texture2D(roughnessMap, vMapUv).r, l = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) * gain;
    diffuseColor.rgb = mix(diffuseColor.rgb, coat * clamp(gain > 3. ? sqrt(l) : l, .12, 1.25), smoothstep(.12, .7, k)); }`)));
  return painted.get(key);
}
// Cloth takes the colours given. bare = a shirt without the name and number
const dressed = new Map();
export function cloth(who, top = '#fff', bottom = '#fff', bare = false, hair = false) {
  const key = [who, top, bottom, bare, hair].join();
  if (!dressed.has(key)) {
    const paint = { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } };
    dressed.set(key, charred(material(REAL.people[who], `real person ${bare} ${hair}`, paint, `{
    vec4 k = texture2D(roughnessMap, vMapUv);
    ${bare ? 'if (vMapUv.x > .165 && vMapUv.x < .335 && vMapUv.y < .41 && k.r < .9 && k.b < .4) { diffuseColor.rgb = vec3(pow(k.r < .2 ? k.g : .72, 2.2)); k.r = 1.; }' : ''}
    diffuseColor.rgb *= mix(mix(vec3(1.), top, smoothstep(.2, .8, k.r)), bottom, smoothstep(.2, .8, k.b)); }`, hair ? { alphaTest: 0.45, side: THREE.DoubleSide } : {})));
    dressed.get(key).userData.paint = paint; // so that a jacket can change on the road
  }
  return dressed.get(key);
}

export const bikeShape = (id, part) => shape(REAL.bikes[id][part]);
export const bodyShape = (who, part) => shape(REAL.people[who][part]);
// The simple version with its colours filled in, ready for the shared material
export function simple(o, tint) {
  const from = shape(o), g = new THREE.BufferGeometry(), c = Float32Array.from(from.attributes.color.array), mask = from.userData.mask;
  for (let i = 0; i < mask.length / 2; i++) tint(c, i * 3, mask[i * 2], mask[i * 2 + 1]);
  for (const k of ['position', 'normal', 'finish', 'skinIndex', 'skinWeight']) if (from.attributes[k]) g.setAttribute(k, from.attributes[k]);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(from.index);
  return g;
}
export const simpleBike = (id, paint) => {
  const p = new THREE.Color(paint).toArray(), k = REAL.bikes[id].gain;
  return simple(REAL.bikes[id].far, (c, i, m) => { if (m < 0.5) return; const l = Math.min(1.25, Math.max(0.12, k > 3 ? Math.sqrt(Math.max(c[i], c[i + 1], c[i + 2]) * k) : Math.max(c[i], c[i + 1], c[i + 2]) * k)); for (let q = 0; q < 3; q++) c[i + q] = p[q] * l; }).toNonIndexed();
};
export const simpleBody = (who, top = '#fff', bottom = '#fff') => {
  const a = new THREE.Color(top).toArray(), b = new THREE.Color(bottom).toArray();
  return simple(REAL.people[who].far, (c, i, m, n) => { const t = m > 0.5 ? a : n > 0.5 ? b : null; if (t) for (let q = 0; q < 3; q++) c[i + q] *= t[q]; });
};

// How far the side of a bike is from its middle at a height and place, to put things on it: a ray from the side
const sides = new Map();
export function sideOf(id, y, z, none = 0.12) {
  const key = `${id} ${y.toFixed(3)} ${z.toFixed(3)}`; if (sides.has(key)) return sides.get(key);
  const g = bikeShape(id, 'body'), p = g.attributes.position.array, idx = g.index.array; let best = -1;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ay = p[a + 1], az = p[a + 2], e = p[b + 1] - ay, f = p[b + 2] - az, m = p[c + 1] - ay, n = p[c + 2] - az, D = e * n - f * m; if (!D) continue;
    const s = ((y - ay) * n - (z - az) * m) / D, t = (e * (z - az) - f * (y - ay)) / D; if (s < 0 || t < 0 || s + t > 1) continue;
    best = Math.max(best, p[a] * (1 - s - t) + p[b] * s + p[c] * t);
  }
  sides.set(key, best < 0 ? none : best);
  return sides.get(key);
}
