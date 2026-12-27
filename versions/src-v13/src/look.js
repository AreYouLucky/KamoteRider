// The mood of the picture, built into every material: film colours, warm haze that glows toward the sun,
// light shining through leaves, window reflections. It costs no extra drawing passes.
import * as THREE from 'three';

export const SUN = new THREE.Vector3(0.3, 0.42, -1).normalize(); // low, ahead and a little to the right
const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
const SUN_GL = v3(SUN);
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
K.fog_pars_fragment = K.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vRay;');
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

// The road bends: everything far from the camera is moved sideways and up or down, more the further away it is.
// The rules keep a straight road, so nothing else has to know about it. Shadows are worked out before the bend.
export const bend = { value: new THREE.Vector2() };
export const BEND = (p) => `{ vec3 away = transpose(mat3(viewMatrix)) * ${p}.xyz; float ahead = max(0., -away.z - 4.); ${p}.xyz += mat3(viewMatrix) * vec3(bend * ahead * ahead, 0.); }`;
export const straight = K.project_vertex;
swap('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', `mvPosition = modelViewMatrix * mvPosition;\n${BEND('mvPosition')}`);
K.common += '\n#ifdef BENDS\nuniform vec2 bend;\n#endif\n';
K.project_vertex = `#ifdef BENDS\n${K.project_vertex}\n#else\n${straight}\n#endif`;
THREE.Material.prototype.onBeforeCompile = (s) => { s.uniforms.bend = bend; Object.assign(s.uniforms, grade); s.vertexShader = `#define BENDS\n${s.vertexShader}`; };
const noBend = THREE.MeshDepthMaterial.prototype;
noBend.onBeforeCompile = () => {};

export const sunColor = { value: new THREE.Color() };
export const breeze = { time: { value: 0 }, wind: { value: 0 } };
const patch = (m, fn) => {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.sunColor = sunColor; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sunColor;'); fn(s); };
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
