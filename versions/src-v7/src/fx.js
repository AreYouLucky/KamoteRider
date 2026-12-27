// Camera-facing sprites for smoke, fire and lamp glow, each set in one draw call, and rain.
import * as THREE from 'three';
import { spriteSheet } from './textures.js';
import { bend, BEND } from './look.js';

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
      uniforms: { bend, sheet: { value: spriteSheet() }, scale: { value: 500 }, near: { value: 0 }, haze: { value: 0.006 } },
      vertexShader: `attribute vec4 tint; attribute vec3 shape; varying vec4 vT; varying vec2 vS; uniform float scale, haze, near; uniform vec2 bend;
        void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); ${BEND('p')} gl_Position = projectionMatrix * p; float f = haze * -p.z;
        vT = tint * exp(-f * f) * (near > 0. ? smoothstep(near * .35, near * 1.35, -p.z) : 1.); // thin close to the camera, so fire never blocks the view
        vS = shape.yz; gl_PointSize = min(shape.x * scale / max(.1, -p.z), 620.); }`,
      fragmentShader: `varying vec4 vT; varying vec2 vS; uniform sampler2D sheet;
        void main(){ vec2 q = gl_PointCoord - .5; float c = cos(vS.x), s = sin(vS.x); vec3 t = texture2D(sheet, vec2(c*q.x - s*q.y, s*q.x + c*q.y) * .98 + .5).rgb;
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

export class Rain {
  constructor(scene, count) {
    const p = new Float32Array(count * 6), end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { const v = [Math.random() * 26, Math.random() * 14, Math.random() * 34]; p.set([...v, ...v], i * 6); end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.u = { time: { value: 0 }, cam: { value: new THREE.Vector3() }, speed: { value: 0 }, amount: { value: 0 } };
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: `attribute float end; uniform float time, speed, amount; uniform vec3 cam; varying float a;
        void main(){ vec3 p = position; p.y = mod(p.y - time * 17., 14.) - 1.; p.x = mod(p.x - cam.x, 26.) - 13. + cam.x; p.z = cam.z - mod(p.z + cam.z, 34.);
        a = (1. - end) * amount * .34; p.y += end * .42; p.z += end * speed * .012; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(vec3(.62,.7,.85) * a, a); }',
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    scene.add(this.mesh);
  }
  update(time, camera, speed, amount) {
    this.mesh.visible = amount > 0.02;
    this.u.time.value = time; this.u.cam.value.copy(camera.position); this.u.speed.value = speed; this.u.amount.value = amount;
  }
}
