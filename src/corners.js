// What stands at a bend: red and white kerbs on the inside, a rail with arrow boards on the outside.
import * as THREE from 'three';
import { Shape, twin } from './shape.js';

const EDGE = 8.6, KERBS = 260, RAILS = 190, BOARDS = 70;
const RED = new THREE.Color('#c81e16'), WHITE = new THREE.Color('#e9e6de'), YELLOW = new THREE.Color('#ffffff');
const O = new THREE.Object3D();

function arrows(flip) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f6bd12'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#14110d'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
  g.beginPath();
  const P = [[30, 18], [64, 18], [104, 64], [64, 110], [30, 110], [70, 64]];
  P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](flip ? 128 - x : x, y));
  g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Corners {
  constructor(scene) {
    const many = (shape, n, shadow) => { const src = shape.build().children[0], m = new THREE.InstancedMesh(src.geometry, twin(src.material, shadow ? 'many' : 'coloured'), n); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    // Kerb: a flat wedge, 1.5 m long
    const wedge = new THREE.BufferGeometry(), h = 0.075, w = 0.52, l = 0.75;
    wedge.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0.012, l, w, h, l, w, h, -l, -w, 0.012, l, w, h, -l, -w, 0.012, -l], 3)); wedge.computeVertexNormals();
    this.kerbs = many(new Shape().as('stone').add(wedge, '#ffffff'), KERBS, false);
    this.kerbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Rail: two waves of steel on posts, 3 m long
    const rail = new Shape().as('steel');
    rail.plain(0.05, 0.13, 3.02, '#c9ced3', 0.03, 0.7, 0).plain(0.05, 0.13, 3.02, '#c9ced3', 0.03, 0.5, 0).plain(0.03, 0.1, 3.02, '#8e959c', 0, 0.6, 0).plain(0.12, 0.8, 0.12, '#767d84', -0.1, 0.4, 0);
    this.rails = many(rail, RAILS, true);
    this.boards = [1, -1].map((s) => {
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: arrows(s < 0), side: THREE.DoubleSide }), BOARDS);
      m.frustumCulled = false; m.count = 0; scene.add(m); return m;
    });
    this.key = '';
  }
  update(road, d, night) {
    for (const b of this.boards) b.material.color.copy(YELLOW).multiplyScalar(0.95 - night * 0.35);
    let first = road.next(Math.max(0, d - 25));
    const key = `${first.id}:${Math.floor(d / 60)}`;
    if (this.road === road && key === this.key) return;
    this.road = road; this.key = key;
    let k = 0, r = 0; const n = [0, 0];
    for (let i = first.id; road.plan(d + 420), i < road.bends.length; i++) {
      const b = road.bends[i]; if (b.from > d + 330) break;
      const s = b.side, sharp = b.r < 90, a = b.from + b.ease * 0.35, z = b.to - b.ease * 0.35;
      for (let q = Math.ceil(a / 1.5), e = z / 1.5; q < e && k < KERBS; q++) {
        O.position.set(s * (EDGE - 0.42), 0, -q * 1.5); O.rotation.set(0, s > 0 ? 0 : Math.PI, 0); O.updateMatrix();
        this.kerbs.setMatrixAt(k, O.matrix); this.kerbs.setColorAt(k++, q % 2 ? RED : WHITE);
      }
      for (let q = Math.ceil(b.from / 3), e = (b.to + 9) / 3; q < e && r < RAILS; q++) {
        O.position.set(-s * (EDGE + 0.32), 0, -q * 3); O.rotation.set(0, s > 0 ? 0 : Math.PI, 0); O.updateMatrix(); this.rails.setMatrixAt(r++, O.matrix);
      }
      // Arrow boards look back at whoever comes in
      const lot = s > 0 ? 0 : 1, start = road.heading(b.from), gap = sharp ? 9 : 16;
      for (let at = b.from + 4; at < b.to && n[lot] < BOARDS; at += gap) {
        O.position.set(-s * (EDGE + 0.75), 1.45, -at); O.rotation.set(0, (road.heading(at) - start) * 0.62, 0); O.updateMatrix(); this.boards[lot].setMatrixAt(n[lot]++, O.matrix);
      }
    }
    this.kerbs.count = k; this.rails.count = r; this.boards.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    this.kerbs.instanceMatrix.needsUpdate = this.rails.instanceMatrix.needsUpdate = true;
    if (this.kerbs.instanceColor) this.kerbs.instanceColor.needsUpdate = true;
  }
}
