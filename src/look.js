// The mood of the picture, built into every material: film colours, warm haze that glows toward the sun,
// light shining through leaves, window reflections. It costs no extra drawing passes.
import * as THREE from 'three';
import { STEP, press } from './road.js';

const UP = new THREE.Vector3(0, 1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const SUN0 = new THREE.Vector3(0.3, 0.42, -1).normalize(); // low, ahead and a little to the right of where the road first goes
export const SUN = SUN0.clone(); // where it stands from the rider's point of view: it moves when the road turns
export const sunDir = { value: SUN };
export const compass = { value: new THREE.Vector2(1, 0) }; // cos and sin of how far the road has turned
const SUN_GL = 'sunDir';
const K = THREE.ShaderChunk;
const swap = (chunk, a, b) => { if (!K[chunk].includes(a)) throw new Error(`three.js changed: ${chunk}`); K[chunk] = K[chunk].replace(a, b); };

// Colour grading, a different one for every weather: tint of the shadows, tint of the bright parts, saturation and contrast
export const grade = { gradeLow: { value: new THREE.Vector3(0, 0.006, 0.016) }, gradeHigh: { value: new THREE.Vector3(1.03, 1, 0.95) }, gradeMix: { value: new THREE.Vector2(1.05, 0) } };
// Film look: soft highlights, coloured shadows
swap('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }', `
uniform vec3 gradeLow, gradeHigh; uniform vec2 gradeMix;
vec3 CustomToneMapping( vec3 c ) {
  c *= toneMappingExposure;
  c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = max(mix(vec3(l), c, gradeMix.x), 0.);
  c = mix(c, c * c * (3. - 2. * c), gradeMix.y); // contrast: an S curve
  c += gradeLow * (1. - smoothstep(0., .34, l)) * min(1., l * 14.);
  c *= mix(vec3(1.), gradeHigh, smoothstep(.3, .95, l));
  return clamp(c, 0., 1.);
}`);

// Haze, mixed in before the film look so that it matches the sky
K.fog_pars_vertex = K.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vRay;');
K.fog_vertex = K.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;');
K.fog_pars_fragment = K.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vRay; uniform vec3 sunDir;');
K.fog_fragment = '';
K.tonemapping_fragment = `
#ifdef USE_FOG
  {
    float far = length(vRay), toSun = max(dot(vRay / far, ${SUN_GL}), 0.);
    // Air lets red through and scatters blue, and there is less of it higher up
    float thin = exp(-max(vRay.y, 0.) * .011);
    vec3 haze = 1. - exp(-(fogDensity * fogDensity * far * far * thin + far * .0011 * toSun * toSun) * vec3(.86, 1., 1.2));
    vec3 air = fogColor;
    #ifdef TONE_MAPPING
      air = pow(air, vec3(2.2));
    #endif
    air *= 1. + vec3(.75, .5, .28) * pow(toSun, 7.);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, air, haze);
  }
#endif
` + K.tonemapping_fragment;

// The road turns: the rules keep a straight road, and every corner of every model is laid along the real one here,
// just before it is drawn. The rider is the middle of it. Shadows are worked out before that, on the straight road.
export const COUNT = 128; // points of the road that the graphics chip knows, STEP metres apart
const points = new THREE.DataTexture(new Float32Array(COUNT * 8), COUNT, 2, THREE.RGBAFormat, THREE.FloatType);
// Until there is a ride: a straight road, for the pictures of the bikes and the reflections
for (let k = 0; k < COUNT; k++) { points.image.data[k * 4 + 1] = (k - 12) * STEP; points.image.data.fill(3000, (COUNT + k) * 4, (COUNT + k) * 4 + 2); }
points.needsUpdate = true;
export const track = { roadMap: { value: points }, roadAt: { value: new THREE.Vector3(12 * STEP, STEP, 0) } }; // roadAt: z of the first point, STEP, z of the rider
export const TRACK = `
uniform highp sampler2D roadMap; uniform vec3 roadAt; vec2 roadTurn = vec2(1., 0.);
vec3 onRoad(vec3 w) {
  float s = (roadAt.x - w.z) / roadAt.y, i = clamp(floor(s), 0., ${COUNT - 2}.), f = s - i, g = clamp(f, 0., 1.);
  int k = int(i); vec4 a = texelFetch(roadMap, ivec2(k, 0), 0), b = texelFetch(roadMap, ivec2(k + 1, 0), 0);
  vec2 room = mix(texelFetch(roadMap, ivec2(k, 1), 0).xy, texelFetch(roadMap, ivec2(k + 1, 1), 0).xy, g);
  float dir = mix(a.z, b.z, g); roadTurn = vec2(cos(dir), sin(dir));
  float side = w.x < 0. ? room.x : room.y, x = abs(w.x), knee = min(11., side * .6), k1 = 1.;
  if (x > knee) { float m = side - knee, t = x - knee, q = t / m; k1 = (knee + t / pow(1. + q * q * q, .33333)) / x; } // the land is pressed together inside a bend
  vec2 way = vec2(roadTurn.x, -roadTurn.y), p = mix(a.xy, b.xy, f) - way * (b.z - a.z) * roadAt.y * .5 * g * (1. - g) + way * w.x * k1;
  return vec3(p.x, w.y * k1 + mix(a.w, b.w, f), roadAt.z - p.y);
}`;
export const BEND = (p) => `{ vec3 w = transpose(mat3(viewMatrix)) * ${p}.xyz + cameraPosition; ${p}.xyz = mat3(viewMatrix) * (onRoad(w) - cameraPosition); }`;
export const straight = K.project_vertex;
swap('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', `mvPosition = modelViewMatrix * mvPosition;\n${BEND('mvPosition')}
#ifdef TURN_NORMAL
  { vec3 n = transpose(mat3(viewMatrix)) * vNormal; n.xz = vec2(n.x * roadTurn.x - n.z * roadTurn.y, n.x * roadTurn.y + n.z * roadTurn.x); vNormal = mat3(viewMatrix) * n; }
#endif`);
K.common += `\n#ifdef BENDS\n${TRACK}\n#endif\n`;
K.normal_pars_vertex = K.normal_pars_vertex.replace('varying vec3 vNormal;', 'varying vec3 vNormal;\n#define TURN_NORMAL');
K.project_vertex = `#ifdef BENDS\n${K.project_vertex}\n#else\n${straight}\n#endif`;
const turned = { sunDir, compass };
THREE.Material.prototype.onBeforeCompile = (s) => { Object.assign(s.uniforms, track, turned, grade); s.vertexShader = `#define BENDS\n${s.vertexShader}`; };
const noBend = THREE.MeshDepthMaterial.prototype;
noBend.onBeforeCompile = () => {};
// Once per picture: where the road goes from here
let road = null, base = { first: -12 * STEP, dir: 0 }, at = 0;
export function followRoad(r, d) {
  road = r; at = d;
  base = r.look(d, points.image.data, COUNT);
  points.needsUpdate = true;
  track.roadAt.value.set(-base.first, STEP, -d);
  compass.value.set(Math.cos(base.dir), Math.sin(base.dir));
  SUN.copy(SUN0).applyAxisAngle(UP, base.dir);
  return base.dir;
}
// The same sum as in the shader, for one point: out = where (x, y, d) really is. Returns the direction of the road there.
export function onRoad(out, x, y, d) {
  const D = points.image.data, s = (d - base.first) / STEP, i = clamp(Math.floor(s), 0, COUNT - 2), f = s - i, g = clamp(f, 0, 1), a = i * 4, b = a + 4, L = COUNT * 4;
  const mix = (o) => D[a + o] + (D[b + o] - D[a + o]) * f, dir = D[a + 2] + (D[b + 2] - D[a + 2]) * g, c = Math.cos(dir), n = Math.sin(dir);
  const side = x < 0 ? 0 : 1, k = press(x, D[L + a + side] + (D[L + b + side] - D[L + a + side]) * g), out1 = x * k - (D[b + 2] - D[a + 2]) * STEP * 0.5 * g * (1 - g);
  out.set(mix(0) + c * out1, y * k + mix(3), -at - mix(1) + n * out1);
  return dir;
}

// Frustum culling on a bent road: three.js asks where a thing stands on the straight road and would leave out what is really in the picture
// (and draw what is not). So the ball round it is laid along the road first. eye = this is the camera and not the sun making shadows.
const F = THREE.Frustum.prototype, planes = F.setFromProjectionMatrix, inside = F.intersectsSphere, BALL = new THREE.Sphere();
F.setFromProjectionMatrix = function (m, ...more) { const e = m.elements; this.eye = !(e[3] === 0 && e[7] === 0 && e[11] === 0); return planes.call(this, m, ...more); };
F.intersectsSphere = function (s) {
  if (!this.eye || s.radius > 40) return inside.call(this, s);
  onRoad(BALL.center, s.center.x, s.center.y, -s.center.z); BALL.radius = s.radius * 1.3 + 0.3; // outside of a bend things are drawn apart
  return inside.call(this, BALL);
};

// The other way round: which (x, d) of the straight road is seen at the real place X, Z? x and d = a first guess. out = (x, 0, d)
const TRY = new THREE.Vector3();
export function offRoad(out, X, Z, x, d) {
  for (let i = 0; i < 7; i++) {
    const dir = onRoad(TRY, x, 0, d), c = Math.cos(dir), n = Math.sin(dir), ex = X - TRY.x, ez = Z - TRY.z;
    x = clamp(x + ex * c + ez * n, -60, 60); d += ex * n - ez * c;
  }
  return out.set(x, 0, d);
}
// A point on the straight line that is really seen between a and b (both { x, y, d }), given as a place on the road. f may be more than 1.
// Things that fly are drawn there: on the road's own numbers their path would bend with every curve.
const FROM = new THREE.Vector3(), TO = new THREE.Vector3();
export function chord(out, a, b, f) {
  onRoad(FROM, a.x, 0, a.d); onRoad(TO, b.x, 0, b.d);
  const y = (a.y || 0) + ((b.y || 0) - (a.y || 0)) * f;
  offRoad(out, FROM.x + (TO.x - FROM.x) * f, FROM.z + (TO.z - FROM.z) * f, a.x + (b.x - a.x) * f, a.d + (b.d - a.d) * f);
  return out.set(out.x, y, out.z);
}
// For something whose place is already the real one
export const unbent = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, track, turned, grade); }; m.customProgramCacheKey = () => 'unbent'; return m; };

export const sunColor = { value: new THREE.Color() };
export const breeze = { time: { value: 0 }, wind: { value: 0 } };
const patch = (m, fn) => {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.sunColor = sunColor; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sunColor;\n#ifndef USE_FOG\nuniform vec3 sunDir;\n#endif'); fn(s); };
  return m;
};
const before = (s, code) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${code}\n#include <opaque_fragment>`); };

// Leaves and cloth let the sun through
export const seeThrough = (m, k = 0.5) => patch(m, (s) => {
  // and sway in the wind, more the higher they hang
  Object.assign(s.uniforms, { gustTime: breeze.time, gust: breeze.wind });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float gustTime, gust;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float hang = max(position.y - 2., 0.) * .035 * (.25 + gust); vec3 q = position * 1.7;
      transformed += hang * vec3(sin(gustTime * 2.1 + q.z * .4) + .5 * sin(gustTime * 5.3 + q.x + q.y), .4 * sin(gustTime * 4.1 + q.x * 1.3), .6 * sin(gustTime * 3.3 + q.x * .7)); }`);
  before(s, `
  { float to = max(dot(normalize(vRay), ${SUN_GL}), 0.); outgoingLight += diffuseColor.rgb * sunColor * (to * to * ${k.toFixed(2)}); }`);
});

// Walls get darker toward the ground, where less sky reaches them
const DARK_FOOT = `
  { vec3 wn = transpose(mat3(viewMatrix)) * normalize(vNormal); float wy = vRay.y + cameraPosition.y;
    outgoingLight *= mix(1., mix(.5, 1., smoothstep(-.5, 5., wy)), step(abs(wn.y), .5)); }`;
export const footed = (m) => patch(m, (s) => before(s, DARK_FOOT));

// Dark parts of the house fronts are glass: they mirror the sky and flash in the sun
export const windowed = (m) => patch(m, (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat pane = 1. - smoothstep(.02, .075, dot(diffuseColor.rgb, vec3(.333)));');
  before(s, `${DARK_FOOT}
  { vec3 wn = normalize(transpose(mat3(viewMatrix)) * normalize(vNormal)), ray = normalize(vRay);
    vec2 cell = floor(vMapUv * vec2(8., 8.)); float h = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
    vec3 r = reflect(ray, normalize(wn + vec3(h - .5, h * .6 - .3, fract(h * 7.) - .5) * .09));
    float edge = .16 + .84 * pow(1. - max(dot(-ray, wn), 0.), 3.);
    vec3 sky = mix(vec3(.95, .66, .42), vec3(.2, .34, .58), smoothstep(-.05, .55, r.y));
    outgoingLight += pane * edge * (sky * .9 + sunColor * pow(max(dot(r, ${SUN_GL}), 0.), 90.) * .9); }`);
});

// A thin bright edge on vehicles and people that stand against the sun
export const rimmed = (m) => patch(m, (s) => before(s, `
  { vec3 ray = normalize(vRay); float to = max(dot(ray, ${SUN_GL}), 0.), e = 1. - max(dot(normalize(vViewPosition), normal), 0.);
    outgoingLight += sunColor * (.05 + diffuseColor.rgb) * (e * e * e * to * .42); }`));
