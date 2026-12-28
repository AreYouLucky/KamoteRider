// Camera-facing sprites for smoke, fire and lamp glow, each set in one draw call, and rain.
import * as THREE from 'three';
import { spriteSheet, billow } from './textures.js';
import { track, TRACK, BEND } from './look.js';

// Kind 3 is a cloud of burning gas: tint = heat, brightness of the smoke, how far it has dissolved, cover.
// Colours are pre-multiplied: with cover 0 a sprite only adds light, with cover 1 it hides what is behind.
export class Sprites {
  constructor(scene, max, order) {
    this.max = max;
    this.n = 0;
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.shape = new Float32Array(max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tint', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('shape', new THREE.BufferAttribute(this.shape, 3).setUsage(THREE.DynamicDrawUsage)); // size, spin, kind
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...track, sheet: { value: spriteSheet() }, puffs: { value: billow() }, scale: { value: 500 }, near: { value: 0 }, haze: { value: 0.006 } },
      vertexShader: `attribute vec4 tint; attribute vec3 shape; varying vec4 vT; varying vec2 vS; uniform float scale, haze, near; ${TRACK}
        void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); ${BEND('p')} gl_Position = projectionMatrix * p; float f = haze * -p.z;
        float thin = exp(-f * f) * (near > 0. ? smoothstep(near * .35, near * 1.35, -p.z) : 1.); vT = shape.z > 2.5 ? vec4(tint.rgb, tint.a * thin) : tint * thin; // thin close to the camera, so fire never blocks the view
        vS = shape.yz; gl_PointSize = min(shape.x * scale / max(.1, -p.z), 620.); }`,
      fragmentShader: `varying vec4 vT; varying vec2 vS; uniform sampler2D sheet, puffs;
        void main(){ vec2 q = gl_PointCoord - .5; float c = cos(vS.x), s = sin(vS.x);
        if (vS.y > 2.5) {
          vec2 at = vec2(c*q.x - s*q.y, s*q.x + c*q.y) * .62 + fract(vS.x * vec2(1.7, 3.1));
          vec2 n = texture2D(puffs, at).rg; float puff = n.r * .68 + n.g * .32, r = length(q) * 2.;
          float solid = 1.02 - r * r * 1.15 + (puff - .62) * 1.1 - vT.z * 1.25, a = smoothstep(0., .42, solid) * vT.a;
          if (a < .006) discard;
          // Lit from above on the sunny side; the folds are dark
          float up = texture2D(puffs, at + vec2(-s, c) * -.05).r, lit = .5 + (puff - up) * 1.5 - q.y * .75 + (puff - .5) * .5;
          float h = vT.x * 1.45 - r * .5 - (1. - puff) * 1.05;
          vec3 fire = vec3(1., .16, .02) * smoothstep(-.05, .3, h) * 1.1 + vec3(1., .5, .08) * smoothstep(.18, .62, h) * 1.5 + vec3(1., .85, .5) * smoothstep(.55, 1., h) * 2.2;
          gl_FragColor = vec4(vec3(1., .95, .9) * vT.y * max(.18, lit) * (1. - smoothstep(0., .4, h)) + fire, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
          return;
        }
        vec3 t = texture2D(sheet, vec2(c*q.x - s*q.y, s*q.x + c*q.y) * .98 + .5).rgb;
        float k = vS.y < .5 ? t.r : vS.y < 1.5 ? t.g : t.b; if (k < .004) discard; gl_FragColor = vec4(vT.rgb * k, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.a = vT.a * k; }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = order;
    scene.add(this.points);
  }
  begin() { this.n = 0; }
  put(x, y, z, size, r, g, b, cover, spin, kind) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.col[i * 4 + 3] = cover;
    this.shape[i * 3] = size; this.shape[i * 3 + 1] = spin; this.shape[i * 3 + 2] = kind;
  }
  end(scale, haze) {
    this.mat.uniforms.scale.value = scale;
    this.mat.uniforms.haze.value = haze;
    this.geo.setDrawRange(0, this.n);
    for (const k of ['position', 'tint', 'shape']) { const a = this.geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}

// Wind: thin streaks of air that stand in the world, so they fly past the faster the rider goes. Never in the middle of the road
export class Wind {
  constructor(scene, count = 34) {
    const seed = new Float32Array(count * 12), corner = new Float32Array(count * 8), idx = [];
    for (let i = 0; i < count; i++) {
      const s = [-0.35 + (i * 0.618 % 1) * 3.84, 2.3 + Math.random() * 4.2, Math.random()], k = i * 4; // round the rider, above and beside
      for (let c = 0; c < 4; c++) { seed.set(s, (k + c) * 3); corner.set([c >> 1, c % 2 ? 1 : -1], (k + c) * 2); }
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('corner', new THREE.BufferAttribute(corner, 2)); g.setIndex(idx);
    this.u = { cam: { value: new THREE.Vector3() }, much: { value: 0 }, reach: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, uniforms: this.u,
      vertexShader: `attribute vec2 corner; uniform vec3 cam; uniform float much, reach; varying vec2 at; varying float a;
        void main(){ float far = mod(position.z * 30. - cam.z, 30.), wide = .006 + (30. - far) * .0009; vec2 out_ = vec2(cos(position.x), sin(position.x));
        vec3 p = vec3(cam.xy + out_ * position.y + vec2(-out_.y, out_.x) * corner.y * wide, cam.z - 30. + far - corner.x * reach);
        at = corner; a = much * smoothstep(0., 9., far) * smoothstep(29.5, 24., far) * step(.1, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying vec2 at; varying float a; void main(){ gl_FragColor = vec4(vec3(.85,.93,1.) * a * (1. - at.y * at.y) * at.x * (1. - at.x) * 4., 1.); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; scene.add(this.mesh);
  }
  // much: 0 to 1
  update(camera, speed, much) { this.mesh.visible = much > 0.02; this.u.cam.value.copy(camera.position); this.u.reach.value = 0.8 + speed * 0.075; this.u.much.value = much; }
}

export class Rain {
  constructor(scene, count) {
    const p = new Float32Array(count * 6), end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { const v = [Math.random() * 26, Math.random() * 14, Math.random() * 34]; p.set([...v, ...v], i * 6); end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.u = { time: { value: 0 }, cam: { value: new THREE.Vector3() }, speed: { value: 0 }, amount: { value: 0 }, flake: { value: 0 } };
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: `attribute float end; uniform float time, speed, amount, flake; uniform vec3 cam; varying float a;
        void main(){ vec3 p = position; p.x += flake * (sin(time * 1.3 + p.z * 3.) * .5 + time * .8); p.y = mod(p.y - time * mix(17., 2.4 + fract(p.x * 7.), flake), 14.) - 1.; p.x = mod(p.x - cam.x, 26.) - 13. + cam.x; p.z = cam.z - mod(p.z + cam.z, 34.);
        a = mix((1. - end) * .34, 1.5, flake) * amount; p.y += end * mix(.42, .05, flake); p.x += end * flake * .05; p.z += end * speed * .012; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(vec3(.62,.7,.85) * a, a); }',
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    scene.add(this.mesh);
  }
  update(time, camera, speed, rain, snow = 0) {
    const amount = Math.max(rain, snow);
    this.u.flake.value = snow > rain ? 1 : 0;
    this.mesh.visible = amount > 0.02;
    this.u.time.value = time; this.u.cam.value.copy(camera.position); this.u.speed.value = speed; this.u.amount.value = amount;
  }
}
