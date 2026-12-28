// One kind of road piece, drawn in as many places as it is needed at once. Each land has four kinds that repeat,
// so ten pieces of road cost as many draw calls as four.
import * as THREE from 'three';
import { many } from './shape.js';

const M = new THREE.Matrix4(), T = new THREE.Matrix4(), BACK = new THREE.Matrix4(), ROOM = 8;
export class Kit {
  constructor(src, scene) {
    this.scene = scene; this.lamps = src.userData.lamps; this.parts = []; this.box = new THREE.Box3(); this.shaded = this.close = 0;
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.InstancedMesh(o.geometry, many(o.material), ROOM), kit = this;
      Object.assign(m, { castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, frustumCulled: false, matrixAutoUpdate: false, count: 0 });
      m.layers.mask = o.layers.mask; m.matrix.copy(o.matrixWorld);
      m.userData = { throws: o.castShadow, near: o.parent.name === 'near' };
      if (o.castShadow) { // into the shadow picture go only the pieces whose shadows can be seen: the first few
        this.box.union(new THREE.Box3().setFromObject(o));
        m.onBeforeShadow = () => { m.all = m.count; m.count = Math.min(m.count, kit.shaded); };
        m.onAfterShadow = () => { m.count = m.all; };
      }
      this.parts.push(m);
    });
  }
  // at: where the middles of the pieces are (z), the nearest first
  place(at, y = 0) {
    this.at = at;
    for (const m of this.parts) {
      if (!at.length) { m.removeFromParent(); m.count = 0; continue; }
      if (!m.parent) this.scene.add(m);
      BACK.copy(m.matrix).invert();
      at.forEach((z, i) => m.setMatrixAt(i, M.copy(BACK).multiply(T.makeTranslation(0, y, z)).multiply(m.matrix)));
      m.instanceMatrix.needsUpdate = true; m.count = at.length;
    }
  }
  // near(z): is the piece so near that small things on it can be seen? throws(z, box): can its shadow be seen?
  look(near, throws) {
    const { at } = this; let a = 0, b = 0;
    while (a < at.length && near(at[a])) a++;
    for (let i = 0; i < at.length; i++) if (throws(at[i], this.box)) b = i + 1;
    this.close = a; this.shaded = b;
    for (const m of this.parts) { if (m.userData.near) m.count = a; if (m.userData.throws) m.castShadow = b > 0 && m.count > 0; m.visible = m.count > 0; }
  }
}
