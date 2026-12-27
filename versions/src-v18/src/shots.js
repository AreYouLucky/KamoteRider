// Small pictures of the bikes for the garage, taken with the game's own renderer
import * as THREE from 'three';
import { parked, FACTORY_PAINT } from './models.js';

export function shoot(renderer, env, ids, W = 300, H = 170) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(17.5, W / H, 0.1, 50), rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), px = new Uint8Array(W * H * 4), out = {};
  scene.environment = env; scene.environmentIntensity = 1.5;
  scene.fog = new THREE.FogExp2('#000000', 0); // the paint needs the fog code, not the fog
  const key = new THREE.DirectionalLight('#fff1dc', 4.2), rim = new THREE.DirectionalLight('#a9c4ff', 1.8);
  key.position.set(3, 4, 2.5); rim.position.set(-3, 2, -3); scene.add(key, rim, new THREE.HemisphereLight('#cfd8ff', '#3a2c40', 0.8));
  cam.position.set(4.6, 1.35, 1.7); cam.lookAt(0, 0.56, 0);
  const was = [renderer.getRenderTarget(), renderer.getClearAlpha(), renderer.shadowMap.enabled];
  for (const id of ids) {
    const m = parked(id, FACTORY_PAINT[id]?.[0] || '#d8340f');
    m.traverse((o) => { if (o.layers.mask !== 1) o.visible = false; });
    for (const o of m.userData.extra || []) o.visible = false;
    scene.add(m);
    renderer.setRenderTarget(rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    scene.remove(m); m.traverse((o) => o.geometry?.dispose());
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4, al = px[a + 3];
      for (let k = 0; k < 3; k++) img.data[b + k] = al ? 255 * Math.min(1, px[a + k] / al * 1.15) ** (1 / 2.2) : 0;
      img.data[b + 3] = al;
    }
    g.putImageData(img, 0, 0);
    out[id] = c.toDataURL();
  }
  renderer.setRenderTarget(was[0]); renderer.setClearAlpha(was[1]);
  rt.dispose();
  return out;
}
