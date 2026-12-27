// What the rider sees of the motorcycle: bars, gloves, mirrors, screen and a working dashboard.
import * as THREE from 'three';
import { Shape } from './shape.js';

export class Cockpit {
  constructor(scene, red = '#d8340f') {
    this.root = new THREE.Group(); // moves and leans with the bike
    this.bars = new THREE.Group(); // turns with the steering
    this.bars.position.set(0, 0, -0.5);
    this.root.add(this.bars);
    scene.add(this.root);

    const black = '#17181b', leather = '#b4744a', sleeve = '#b4744a';
    const body = new Shape().as('paint');
    body.loft([{ z: -0.62, w: 0.1, a: 0.84, b: 0.98, e: 2.4 }, { z: -0.46, w: 0.17, a: 0.8, b: 1.05, e: 2.6 }, { z: -0.24, w: 0.2, a: 0.78, b: 1.08, top: 0.85, e: 2.6 }, { z: 0.0, w: 0.17, a: 0.78, b: 1.04, top: 0.85, e: 2.6 }, { z: 0.2, w: 0.11, a: 0.78, b: 0.95, e: 2.4 }], red);
    body.loft([{ z: -0.5, w: 0.035, a: 1.04, b: 1.066, e: 3 }, { z: -0.24, w: 0.04, a: 1.06, b: 1.086, e: 3 }, { z: -0.02, w: 0.03, a: 1.03, b: 1.05, e: 3 }], '#e0a90f');
    body.as('chrome').rod(0.045, 0.014, '#c9cdd4', 0, 1.088, -0.24, 0.02, 0, 0, 22).as('steel').rod(0.03, 0.02, '#3a3c42', 0, 1.09, -0.24, 0.02, 0, 0, 18);
    // Fairing round the screen
    body.as('paint').loft([{ z: -1.12, w: 0.1, a: 0.9, b: 1.02, e: 2.4 }, { z: -1.0, w: 0.24, a: 0.84, b: 1.1, e: 2.6 }, { z: -0.8, w: 0.3, a: 0.8, b: 1.09, e: 2.8 }], red);
    this.root.add(body.build(false));

    const s = new Shape();
    this.arms = {};
    s.as('steel').box(0.17, 0.035, 0.09, '#2a2c31', 0, 1.1, 0.02).rod(0.03, 0.05, '#8b8f97', 0, 1.13, 0.02, 0, 0, 0, 16);
    for (const k of [-1, 1]) {
      s.as('steel').limb([k * 0.05, 1.12, 0.01], [k * 0.2, 1.15, 0.0], 0.0125, 0.0125, black).limb([k * 0.2, 1.15, 0.0], [k * 0.42, 1.13, 0.07], 0.0125, 0.0125, black);
      s.as('rubber').limb([k * 0.29, 1.142, 0.03], [k * 0.42, 1.13, 0.07], 0.019, 0.019, '#0d0d0f').as('chrome').limb([k * 0.42, 1.13, 0.07], [k * 0.445, 1.128, 0.078], 0.021, 0.019, '#b9bdc4');
      s.as('plastic').box(0.05, 0.05, 0.05, '#202227', k * 0.255, 1.146, 0.02).box(0.012, 0.01, 0.01, k > 0 ? '#c22a10' : '#d8a50f', k * 0.255, 1.175, 0.03);
      // Levers, brake reservoir, mirrors
      s.as('chrome').limb([k * 0.25, 1.14, -0.025], [k * 0.41, 1.12, -0.03], 0.0065, 0.006, '#cfd3d9');
      if (k > 0) s.as('plastic').rod(0.024, 0.04, '#33363c', 0.2, 1.185, -0.01, 0, 0, 0, 16);
      s.as('steel').limb([k * 0.235, 1.16, 0.0], [k * 0.33, 1.3, -0.08], 0.007, 0.006, black);
      s.as('plastic').ball(0.075, '#1b1c20', k * 0.375, 1.33, -0.085, 1.15, 0.62, 0.3);
      // Glove: palm, knuckles, four fingers round the grip, thumb
      // On its own, because it lets go when that hand holds the gun
      const a = new Shape();
      a.as('leather').ball(0.045, leather, k * 0.35, 1.165, 0.075, 1.15, 0.7, 1.1);
      for (let i = 0; i < 4; i++) {
        const x = k * (0.312 + i * 0.026), z = 0.035 + i * 0.008, y = 1.15 - i * 0.003;
        a.limb([x, y + 0.026, z + 0.02], [x, y + 0.024, z - 0.022], 0.0135, 0.0125, leather).limb([x, y + 0.024, z - 0.022], [x, y - 0.012, z - 0.03], 0.0125, 0.011, '#a5673f');
        a.as('plastic').ball(0.009, '#e6b89a', x, y + 0.036, z + 0.012, 1, 0.6, 1.2).as('leather');
      }
      a.limb([k * 0.31, 1.165, 0.075], [k * 0.285, 1.13, 0.04], 0.015, 0.012, leather);
      a.limb([k * 0.352, 1.16, 0.1], [k * 0.355, 1.135, 0.185], 0.036, 0.043, leather).as('cloth').limb([k * 0.355, 1.137, 0.17], [k * 0.37, 1.0, 0.52], 0.043, 0.062, sleeve);
      a.as('plastic').limb([k * 0.354, 1.142, 0.165], [k * 0.3545, 1.139, 0.176], 0.043, 0.043, '#e8c84a');
      this.bars.add(this.arms[k] = a.build(false));
    }
    // Dashboard housing
    s.as('plastic').box(0.27, 0.15, 0.035, '#121317', 0, 1.235, -0.09, -0.62).box(0.03, 0.12, 0.03, '#121317', 0, 1.16, -0.07, -0.3);
    this.bars.add(s.build(false));

    // Mirror glass: a small painted view of the road behind, with whoever is chasing
    const back = document.createElement('canvas');
    back.width = 256; back.height = 128;
    this.b = back.getContext('2d');
    this.backTex = new THREE.CanvasTexture(back);
    this.backTex.colorSpace = THREE.SRGBColorSpace;
    this.backAt = -1;
    const glass = new THREE.MeshBasicMaterial({ map: this.backTex, toneMapped: false });
    for (const k of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.066, 28), glass);
      m.scale.set(1.18, 0.62, 1);
      m.position.set(k * 0.375, 1.33, -0.044);
      m.rotation.set(-0.08, -k * 0.2, 0);
      this.bars.add(m);
    }
    const screen = new THREE.Mesh(new THREE.SphereGeometry(0.42, 26, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.26, Math.PI * 0.2), new THREE.MeshStandardMaterial({ color: '#8fa4b5', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    screen.rotation.y = Math.PI;
    screen.position.set(0, 0.99, -0.68);
    screen.renderOrder = 5;
    this.root.add(screen);

    const c = document.createElement('canvas');
    c.width = 512; c.height = 272;
    this.g = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.245, 0.13), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    dash.position.set(0, 1.2475, -0.0745);
    dash.rotation.x = -0.62;
    this.bars.add(dash);
    this.shown = -1;
    this.draw(0, 0, 0);
  }

  draw(kmh, nitro, armor) {
    const key = kmh * 1e4 + Math.round(nitro * 50) * 100 + Math.round(armor / 4);
    if (key === this.shown) return;
    this.shown = key;
    const g = this.g, cx = 150, cy = 146, R = 112, a0 = Math.PI * 0.78, span = Math.PI * 1.44, max = 260;
    g.fillStyle = '#0a0c10'; g.fillRect(0, 0, 512, 272);
    g.lineWidth = 14; g.strokeStyle = '#22262d'; g.beginPath(); g.arc(cx, cy, R, a0, a0 + span); g.stroke();
    g.strokeStyle = '#c22a10'; g.beginPath(); g.arc(cx, cy, R, a0 + span * 200 / max, a0 + span); g.stroke();
    g.fillStyle = '#dfe4ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 semi-condensed 19px Archivo, sans-serif';
    for (let v = 0; v <= max; v += 20) {
      const a = a0 + span * v / max, big = v % 40 === 0;
      g.strokeStyle = '#dfe4ea'; g.lineWidth = big ? 4 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - (big ? 18 : 12)), cy + Math.sin(a) * (R - (big ? 18 : 12))); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
      if (big) g.fillText(v, cx + Math.cos(a) * (R - 35), cy + Math.sin(a) * (R - 35));
    }
    const a = a0 + span * Math.min(1, kmh / max);
    g.strokeStyle = '#ff5a2a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - Math.cos(a) * 18, cy - Math.sin(a) * 18); g.lineTo(cx + Math.cos(a) * (R - 14), cy + Math.sin(a) * (R - 14)); g.stroke(); g.lineCap = 'butt';
    g.fillStyle = '#2b2f37'; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'italic 900 expanded 76px Archivo, sans-serif'; g.fillText(kmh, 388, 92, 200);
    g.font = '600 semi-condensed 24px Archivo, sans-serif'; g.fillStyle = '#9aa3ae'; g.fillText('km/h', 388, 144);
    [['Bike', armor / 100, armor < 35 ? '#ff4a3a' : '#3ce0a0'], ['Nitro', nitro, '#5fc8ff']].forEach(([n, v, col], i) => { const y = 186 + i * 40; g.fillStyle = '#9aa3ae'; g.textAlign = 'left'; g.fillText(n, 284, y); g.fillStyle = '#22262d'; g.fillRect(344, y - 9, 146, 18); g.fillStyle = col; g.fillRect(344, y - 9, 146 * v, 18); });
    this.tex.needsUpdate = true;
  }

  // Seen in a mirror: left stays left. Police get flashing lamps, so they stand out.
  drawBack(p, sim, sky, time) {
    if (time - this.backAt < 0.05 && time >= this.backAt) return;
    this.backAt = time;
    const g = this.b, hy = 50, at = (x, dist) => [128 + (x - p.x) * 150 / dist, hy + 190 / dist];
    const s = g.createLinearGradient(0, 0, 0, hy);
    s.addColorStop(0, '#6f9fcc'); s.addColorStop(1, `#${sky.getHexString()}`);
    g.fillStyle = s; g.fillRect(0, 0, 256, hy);
    g.fillStyle = '#6c8a4c'; g.fillRect(0, hy, 256, 78);
    g.fillStyle = '#41603a'; for (let i = 0; i < 9; i++) g.fillRect(i * 30 + 2, hy - 5 - (i * 7) % 6, 26, 9);
    const [l] = at(-8.6, 2.4), [r, y] = at(8.6, 2.4), [c] = at(0, 2.4), [vx] = at(0, 400);
    g.fillStyle = '#74767a'; g.beginPath(); g.moveTo(vx, hy); g.lineTo(r, y); g.lineTo(l, y); g.fill();
    g.strokeStyle = '#e0b030'; g.lineWidth = 3; g.beginPath(); g.moveTo(vx, hy); g.lineTo(c, y); g.stroke();
    const seen = [...sim.traffic.map((t) => [t, 0]), ...sim.cops.map((t) => [t, 1])].filter(([t]) => p.d - t.d > 1.5 && p.d - t.d < 70).sort((a, b) => a[0].d - b[0].d);
    for (const [t, cop] of seen) {
      const dist = p.d - t.d + 1.5, [x, yy] = at(t.x, dist), k = 150 / dist, w = Math.max(3, (t.hw || 0.9) * 2 * k), h = Math.max(4, 1.45 * k);
      g.fillStyle = cop ? '#f2f4f7' : '#4f5d70'; g.fillRect(x - w / 2, yy - h, w, h);
      g.fillStyle = '#1b222c'; g.fillRect(x - w * 0.4, yy - h * 0.9, w * 0.8, h * 0.35); g.fillRect(x - w / 2, yy - h * 0.12, w, h * 0.12);
      if (cop) { const f = Math.floor(time * 4) % 2, q = Math.max(3, w * 0.3); g.fillStyle = f ? '#ff2a1f' : '#2a5cff'; g.fillRect(x - q, yy - h - q * 0.6, q, q * 0.7); g.fillStyle = f ? '#2a5cff' : '#ff2a1f'; g.fillRect(x, yy - h - q * 0.6, q, q * 0.7); }
    }
    this.backTex.needsUpdate = true;
  }

  update(p, lean, time, sim, sky) {
    this.drawBack(p, sim, sky, time);
    this.root.position.set(p.x, p.wheel * 0.1, -p.d);
    this.root.rotation.set(p.wheel * 0.2, -p.vx * 0.012, lean);
    this.bars.rotation.y = -p.vx * 0.011;
    this.bars.position.y = Math.sin(time * 47) * 0.0009;
    this.draw(Math.round(p.v * 3.6), p.nitro, p.armor);
  }
}
