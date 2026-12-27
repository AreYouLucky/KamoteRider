// Every surface picture is painted here with canvas: nothing to download, nothing to license.
import * as THREE from 'three';
import { seeded } from './sim.js';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let aniso = 8;
export const setAnisotropy = (n) => { aniso = n; };
function tex(c, { color = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}
const once = (fn) => { let v; return () => (v ??= fn()); };

// Cloud-like noise from 0 to 1 that repeats without a seam
export function noise(size, cells, octaves, seed) {
  const r = seeded(seed), out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, amp *= 0.5, cells *= 2) {
    const grid = Float32Array.from({ length: cells * cells }, r);
    total += amp;
    for (let y = 0; y < size; y++) {
      const gy = y / size * cells, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy), r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const gx = x / size * cells, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx), a = x0 % cells, b = (x0 + 1) % cells;
        const p = grid[r0 + a] + (grid[r0 + b] - grid[r0 + a]) * sx, q = grid[r1 + a] + (grid[r1 + b] - grid[r1 + a]) * sx;
        out[y * size + x] += (p + (q - p) * sy) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
function fromNoise(size, fn, opt) {
  const [c, g] = canvas(size), img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = fn(i, i % size, Math.floor(i / size)); img.data.set(v, i * 4); }
  g.putImageData(img, 0, 0);
  return tex(c, opt);
}

export const softDot = once(() => {
  const [c, x] = canvas(64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(0.7, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return tex(c, { color: false });
});

// Red: smoke puff. Green: round glow. Blue: vertical streak, for lights on wet road.
export const spriteSheet = once(() => {
  const n = noise(128, 4, 4, 9);
  return fromNoise(128, (i, x, y) => {
    const u = (x - 63.5) / 64, v = (y - 63.5) / 64, d = Math.hypot(u, v);
    const puff = Math.max(0, Math.min(1, (1 - d) * 1.7 - (1 - n[i]) * 0.95 + 0.12)) * Math.max(0, 1 - d ** 3);
    const round = Math.max(0, 1 - d) ** 3 * 0.75 + Math.max(0, 1 - d * 4.5) * 0.6;
    const streak = Math.exp(-u * u * 26) * Math.max(0, 1 - Math.abs(v)) ** 1.4 * (0.75 + 0.5 * n[(y * 128 + 7) % 16384]);
    return [puff * 255, Math.min(1, round) * 255, streak * 255, 255];
  }, { color: false });
});

// Billows for fire and smoke: two sizes of puffy noise
export const billow = once(() => {
  const a = noise(128, 4, 3, 21), b = noise(128, 10, 3, 5);
  return fromNoise(128, (i) => [(1 - Math.abs(a[i] * 2 - 1) * 1.5) * 255, b[i] * 255, a[i] * 255, 255], { color: false, repeat: true });
});

// Bumps of a surface as a picture: which way every point leans
function bumps(size, h, strength) {
  const px = new Uint8Array(size * size * 4), at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (at(x - 1, y) - at(x + 1, y)) * strength, b = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(a, b, 1);
    px.set([127.5 + a / l * 127.5, 127.5 + b / l * 127.5, 127.5 + 127.5 / l, 255], (y * size + x) * 4);
  }
  const t = new THREE.DataTexture(px, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
// The same, read from a painted picture: dark parts lie deeper
function bumpsOf(t, size, strength) {
  const [, g] = canvas(size);
  g.drawImage(t.image, 0, 0, size, size);
  const d = g.getImageData(0, 0, size, size).data, h = new Float32Array(size * size);
  for (let i = 0; i < h.length; i++) { const y = size - 1 - Math.floor(i / size), k = (y * size + i % size) * 4; h[i] = (d[k] + d[k + 1] + d[k + 2]) / 765; } // pictures start at the top, textures at the bottom
  return bumps(size, h, strength);
}
export const asphaltBumps = once(() => { const S = 512, a = noise(S, 128, 2, 4), b = noise(S, 20, 4, 3); return bumps(S, a.map((v, i) => v + b[i] * 1.2), 2.6); });
export const concreteBumps = once(() => bumpsOf(concrete(), 512, 2.4));
export const facadeBumps = once(() => bumpsOf(facades().map, 1024, 2.2));
// Grass, sand and earth: light and dark tufts
export const turf = once(() => {
  const S = 512, a = noise(S, 6, 6, 51), b = noise(S, 64, 3, 52), c = noise(S, 150, 1, 53);
  return fromNoise(S, (i, x, y) => { const v = 128 + (a[i] - 0.5) * 190 + (b[i] - 0.5) * 120 + (c[(((y * 3) % S) * S + x) % (S * S)] - 0.5) * 70; return [v * 1.03, v, v * 0.88, 255]; }, { repeat: true });
});
export const turfBumps = once(() => bumpsOf(turf(), 512, 3));

// Sand and snow: pale, smooth, with ripples the wind made
export const drift = once(() => {
  const S = 512, a = noise(S, 5, 4, 61), b = noise(S, 90, 2, 62);
  return fromNoise(S, (i, x, y) => { const v = 214 + Math.sin((y / S) * 6.2832 * 26 + a[i] * 22) * 9 + (a[i] - 0.5) * 34 + (b[i] - 0.5) * 34; return [v, v, v, 255]; }, { repeat: true });
});
export const driftBumps = once(() => bumpsOf(drift(), 512, 2));

export const cloudMap = once(() => {
  const a = noise(512, 4, 6, 31), b = noise(512, 9, 4, 77);
  return fromNoise(512, (i) => { const v = Math.max(0, Math.min(1, (a[i] * 0.75 + b[i] * 0.25 - 0.46) * 4)); return [v * 255, a[i] * 255, b[i] * 255, 255]; }, { color: false, repeat: true });
});

// Asphalt: rgb = colour, a = how rough. One tile is one road width (17.2 m) square.
export const asphalt = once(() => {
  const S = 1024, big = noise(S, 5, 5, 3), fine = noise(S, 180, 2, 4), r = seeded(8);
  const [c, g] = canvas(S), img = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const m = (i % S) / S * 17.2 - 8.6;
    // Darker, smoother tracks where the wheels go
    let worn = 0;
    for (const lane of [-6, -2, 2, 6]) for (const k of [-0.8, 0.8]) worn += Math.exp(-(((m - lane - k) / 0.42) ** 2));
    const v = 88 + (big[i] - 0.5) * 30 + (fine[i] - 0.5) * 34 + (r() - 0.5) * 22 - worn * 13;
    img.data.set([v * 1.0, v * 0.985, v * 0.97, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  const px = S / 17.2;
  // Repairs, tar lines, cracks, oil, manholes
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,20,22' : '105,102,98'},.3)`; g.fillRect(r() * S * 0.85, r() * S * 0.85, (1 + r() * 2.4) * px, (1 + r() * 3) * px); }
  const crack = (x, y, a, n, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); };
  for (let i = 0; i < 26; i++) crack(r() * S, r() * S, r() * 6, 8 + r() * 26, 1 + r() * 1.4, 'rgba(30,30,33,.5)');
  for (let i = 0; i < 7; i++) crack(r() * S, r() * S, Math.PI / 2, 30, 4, 'rgba(34,34,37,.4)');
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S, q = g.createRadialGradient(x, y, 0, x, y, 10 + r() * 34); q.addColorStop(0, 'rgba(8,8,10,.5)'); q.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = q; g.fillRect(x - 50, y - 50, 100, 100); }
  for (const [x, y] of [[0.36, 0.3], [0.83, 0.72]]) { g.fillStyle = '#2a2826'; g.beginPath(); g.arc(x * S, y * S, 0.36 * px, 0, 7); g.fill(); g.strokeStyle = '#59544c'; g.lineWidth = 3; g.stroke(); g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x * S - 14, y * S + k * 7); g.lineTo(x * S + 14, y * S + k * 7); g.stroke(); } }
  return tex(c, { repeat: true });
});

// Dirty concrete, multiplied with the paint colour of a wall
export const concrete = once(() => {
  const a = noise(512, 4, 6, 12), b = noise(512, 90, 2, 13), s = noise(512, 24, 3, 14);
  return fromNoise(512, (i, x, y) => {
    const drip = s[(Math.floor(y / 14) * 512 + x) % 262144];
    const v = Math.max(60, Math.min(255, 216 + (a[i] - 0.5) * 150 + (b[i] - 0.5) * 46 - Math.max(0, drip - 0.56) * 190));
    return [v, v * 0.985, v * 0.96, 255];
  }, { repeat: true });
});

const WARM = ['#ffcf8c', '#ffdca8', '#ffbf73', '#fff0d2', '#d8e8ff'];
function windowCell(g, e, q, x, y, r, style) {
  const pick = (l) => l[Math.floor(r() * l.length)];
  const box = [[44, 46, 168, 158], [6, 20, 244, 212], [62, 34, 132, 176], [18, 62, 220, 134]][style];
  const [wx, wy, ww, wh] = [x + box[0], y + box[1], box[2], box[3]];
  const lit = r() < [0.42, 0.3, 0.36, 0.4][style];
  // Reveal shadow and sill make the flat wall look deep
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(wx - 7, wy - 8, ww + 14, wh + 12);
  if (style !== 1) { g.fillStyle = '#cfcac0'; g.fillRect(wx - 13, wy + wh, ww + 26, 11); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(wx - 13, wy + wh + 11, ww + 26, 9); }
  const glass = g.createLinearGradient(wx, wy, wx + ww * 0.6, wy + wh);
  glass.addColorStop(0, '#2c3a49'); glass.addColorStop(0.5, '#131a23'); glass.addColorStop(1, '#222d39');
  g.fillStyle = glass; g.fillRect(wx, wy, ww, wh);
  q.fillStyle = '#101010'; q.fillRect(wx, wy, ww, wh);
  if (lit) {
    const col = pick(WARM);
    for (const [t, k] of [[g, 0.55], [e, 1]]) {
      const l = t.createRadialGradient(wx + ww / 2, wy + wh * 0.2, 4, wx + ww / 2, wy + wh * 0.4, wh);
      l.addColorStop(0, col); l.addColorStop(1, '#6b3f1c');
      t.globalAlpha = k * (0.55 + r() * 0.45); t.fillStyle = l; t.fillRect(wx, wy, ww, wh); t.globalAlpha = 1;
      t.fillStyle = 'rgba(40,22,12,.55)';
      t.fillRect(wx, wy, ww * 0.16, wh); t.fillRect(wx + ww * 0.84, wy, ww * 0.16, wh); // curtains
    }
    if (r() < 0.6) { const px = wx + ww * (0.25 + r() * 0.4), pw = ww * 0.16; for (const t of [g, e]) { t.fillStyle = 'rgba(18,12,10,.85)'; t.fillRect(px, wy + wh * 0.62, pw, wh * 0.38); } }
  } else if (r() < 0.5) { g.fillStyle = `rgba(190,182,165,${0.12 + r() * 0.25})`; g.fillRect(wx, wy, ww, wh * (0.3 + r() * 0.6)); }
  const bars = [[2, 1], [2, 2], [1, 7], [4, 1]][style], frame = ['#d8d5cc', '#30343a', '#4c3626', '#8f9398'][style];
  for (const t of [g, e]) {
    t.strokeStyle = t === g ? frame : '#000'; t.lineWidth = 7; t.strokeRect(wx, wy, ww, wh); t.lineWidth = 5;
    for (let i = 1; i < bars[0]; i++) { t.beginPath(); t.moveTo(wx + ww * i / bars[0], wy); t.lineTo(wx + ww * i / bars[0], wy + wh); t.stroke(); }
    for (let i = 1; i < bars[1]; i++) { t.beginPath(); t.moveTo(wx, wy + wh * i / bars[1]); t.lineTo(wx + ww, wy + wh * i / bars[1]); t.stroke(); }
  }
  if (style === 0 || style === 2) { g.strokeStyle = 'rgba(25,25,27,.8)'; g.lineWidth = 2.5; for (let i = 1; i < 9 && r() < 0.95; i++) { g.beginPath(); g.moveTo(wx + ww * i / 9, wy + wh * 0.42); g.lineTo(wx + ww * i / 9, wy + wh); g.stroke(); } }
}

// Four kinds of front, each 4 windows wide and 4 floors high
export const facades = once(() => {
  const S = 2048, H = 1024, r = seeded(55);
  const [c, g] = canvas(S), [ec, e] = canvas(H), [qc, q] = canvas(512);
  e.scale(0.5, 0.5); q.scale(0.25, 0.25);
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S); q.fillStyle = '#e2e2e2'; q.fillRect(0, 0, S, S);
  const dirt = noise(256, 4, 5, 70);
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * H, oy = (k >> 1) * H;
    g.fillStyle = ['#d9d5cc', '#6d747c', '#d2ccbe', '#cfccc6'][k]; g.fillRect(ox, oy, H, H);
    if (k === 3) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2; for (let i = 0; i < 64; i++) { g.beginPath(); g.moveTo(ox + i * 16, oy); g.lineTo(ox + i * 16, oy + H); g.moveTo(ox, oy + i * 16); g.lineTo(ox + H, oy + i * 16); g.stroke(); } }
    if (k === 2) { g.fillStyle = 'rgba(120,72,48,.35)'; for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) if (r() < 0.3) g.fillRect(ox + x * 32 + (y % 2) * 16, oy + y * 8, 30, 7); }
    for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const v = dirt[y * 256 + x]; if (v > 0.5) { g.fillStyle = `rgba(38,30,24,${(v - 0.5) * 1.3})`; g.fillRect(ox + x * 4, oy + y * 4, 16, 16); } }
    for (let f = 0; f < 4; f++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(ox, oy + f * 256, H, 7); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(ox, oy + f * 256 + 7, H, 5); for (let w = 0; w < 4; w++) windowCell(g, e, q, ox + w * 256, oy + f * 256, r, k); }
    // Water stains under the sills
    for (let i = 0; i < 46; i++) { const x = ox + r() * H, y = oy + r() * H * 0.8, l = 40 + r() * 170, s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(30,24,20,.34)'); s.addColorStop(1, 'rgba(30,24,20,0)'); g.fillStyle = s; g.fillRect(x, y, 4 + r() * 12, l); }
  }
  return { map: tex(c), emissiveMap: tex(ec), roughnessMap: tex(qc, { color: false }) };
});

const NAMES = [
  ['SARI-SARI STORE', '#c4161c', '#ffe14a'], ['LUGAWAN 24 HRS', '#ffc21c', '#a01010'], ['VULCANIZING', '#f4f4ee', '#c4161c'], ['BOTIKA', '#0c7a46', '#ffffff'],
  ['SANGLAAN', '#10307c', '#ffd21c'], ['PANADERYA', '#b5561a', '#fff3d6'], ['BARBERO', '#f4f4ee', '#10307c'], ['LOAD DITO', '#1b50c8', '#ffffff'],
  ['HARDWARE', '#d9571a', '#111111'], ['UKAY-UKAY', '#a31a72', '#ffffff'], ['TAPSILOGAN', '#7a0f0f', '#ffd98a'], ['COMPUTER SHOP', '#0c1a3a', '#4ff0ff'],
  ['WATER STATION', '#e8f6ff', '#0d5aa8'], ['LABANDERA', '#0f7f8c', '#ffffff'], ['VIDEOKE BAR', '#1a0626', '#ff4fc0'], ['MOTOR PARTS', '#111111', '#ff3a1c'],
  ['DENTAL CLINIC', '#ffffff', '#0c8a8a'], ['HOTEL', '#200808', '#ff4a3a'], ['IHAWAN', '#2a0d04', '#ffa01c'], ['MILK TEA', '#f3dfc6', '#6b3a1a'],
];
export const SIGN_COUNT = NAMES.length;

// Upper half: 8 shop fronts. Lower half: shop signs.
export const shops = once(() => {
  const S = 2048, r = seeded(91), [c, g] = canvas(S);
  const pick = (l) => l[Math.floor(r() * l.length)];
  for (let k = 0; k < 8; k++) {
    const x = (k % 4) * 512, y = (k >> 2) * 512;
    g.fillStyle = '#17140f'; g.fillRect(x, y, 512, 512);
    if (k === 2 || k === 7) { // closed, with a steel shutter
      for (let i = 0; i < 40; i++) { const v = 34 + (i % 2) * 15; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(x + 18, y + 20 + i * 12, 476, 12); }
      g.font = '900 88px sans-serif'; g.save(); g.translate(x + 60, y + 350); g.rotate(-0.12); g.fillStyle = k === 2 ? '#3f2257' : '#1c4a3c'; g.fillText(k === 2 ? 'KAMOTE' : 'TONDO', 0, 0); g.restore();
      continue;
    }
    const lamp = pick(['#ffe3b0', '#fff2d8', '#ffd690', '#e6f1ff']);
    const l = g.createLinearGradient(0, y, 0, y + 512);
    l.addColorStop(0, lamp); l.addColorStop(0.45, '#b98248'); l.addColorStop(1, '#2c1a0e');
    g.fillStyle = l; g.fillRect(x + 16, y + 16, 480, 496);
    g.fillStyle = '#fffdf2'; g.fillRect(x + 90, y + 34, 130, 9); g.fillRect(x + 300, y + 34, 130, 9); // tube lights
    // Shelves full of goods
    for (let row = 0; row < 5; row++) {
      const sy = y + 128 + row * 62;
      for (let px = x + 24; px < x + 340;) { const w = 9 + r() * 20, h = 20 + r() * 30; g.fillStyle = `hsl(${r() * 360},${14 + r() * 32}%,${26 + r() * 30}%)`; g.fillRect(px, sy - h, w, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(px + 2, sy - h * 0.6, w - 4, 5); px += w + 2; }
      g.fillStyle = '#4a3018'; g.fillRect(x + 20, sy, 324, 6);
    }
    g.fillStyle = 'rgba(20,12,8,.85)'; // someone behind the counter
    g.beginPath(); g.arc(x + 410, y + 236, 24, 0, 7); g.fill(); g.beginPath(); g.roundRect(x + 372, y + 262, 76, 130, 24); g.fill();
    g.fillStyle = '#3b2614'; g.fillRect(x + 16, y + 390, 480, 122); g.fillStyle = '#6d4a28'; g.fillRect(x + 16, y + 386, 480, 9);
    for (let i = 0; i < 3; i++) { g.fillStyle = pick(['#a31a1a', '#e0a90f', '#1b50c8', '#e8e8e0']); g.fillRect(x + 36 + i * 150, y + 410, 110, 74); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 48 + i * 150, y + 430, 70, 8); g.fillRect(x + 48 + i * 150, y + 448, 48, 8); }
    if (k % 3 === 0) { g.strokeStyle = 'rgba(190,190,190,.55)'; g.lineWidth = 3; for (let i = 1; i < 16; i++) { g.beginPath(); g.moveTo(x + i * 32, y + 90); g.lineTo(x + i * 32, y + 388); g.stroke(); } }
    g.strokeStyle = '#231a12'; g.lineWidth = 20; g.strokeRect(x + 10, y + 10, 492, 520);
  }
  NAMES.forEach(([name, back, ink], i) => {
    const x = (i % 4) * 512, y = 1024 + Math.floor(i / 4) * 128;
    const l = g.createLinearGradient(0, y, 0, y + 128);
    l.addColorStop(0, back); l.addColorStop(1, `color-mix(in srgb, ${back}, #000 28%)`);
    g.fillStyle = l; g.fillRect(x, y, 512, 128);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `400 68px ${['Bungee', 'Impact, sans-serif', 'Georgia, serif', 'Arial Black, sans-serif'][i % 4]}`;
    g.fillText(name, x + 256, y + 68, 460);
  });
  return tex(c);
});
export const shopRect = (i) => [(i % 4) / 4, 1 - ((i >> 2) + 1) / 4, 0.25, 0.25];
export const signRect = (i) => [(i % 4) / 4, 0.5 - (Math.floor(i / 4) + 1) / 16, 0.25, 1 / 16];

export const leaves = once(() => {
  const [c, g] = canvas(256), r = seeded(6);
  for (let i = 0; i < 330; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 108, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
    g.fillStyle = `hsl(${86 + r() * 26},${30 + r() * 20}%,${18 + r() * 20 + (128 - y) * 0.05}%)`;
    g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.ellipse(0, 0, 13, 5, 0, 0, 7); g.fill(); g.restore();
  }
  return tex(c);
});

const plates = {};
export const jerseyPrint = once(() => {
  const [c, g] = canvas(512);
  g.fillStyle = '#1f44a6'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '400 92px Bungee, Impact, sans-serif'; g.fillText('KAMOTE', 256, 90, 470);
  g.font = '400 290px Bungee, Impact, sans-serif'; g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeText('01', 256, 320); g.fillText('01', 256, 320);
  return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.9, transparent: true, alphaTest: 0.3 });
});
export function textPlate(text, color, back) {
  return (plates[text + color + back] ||= (() => {
    const [c, g] = canvas(512, 96);
    if (back) { g.fillStyle = back; g.fillRect(0, 0, 512, 96); }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 82px Bungee, Impact, sans-serif';
    g.fillText(text, 256, 52, 490);
    return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.4, metalness: 0.1, transparent: !back, alphaTest: back ? 0 : 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  })());
}
