// Soft bodies out of maths: a shape is a function that says how far a point is from its surface.
// `nets` lays a smooth skin over it, `weigh` ties the skin to the bones.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Union with a soft seam of width k
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// Distance to a limb from a to b, r1 thick at a and r2 at b
export function cone(x, y, z, a, b, r1, r2) {
  const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1);
  return Math.hypot(px - ex * t, py - ey * t, pz - ez * t) - r1 - (r2 - r1) * t;
}
// Cut b away from a, with a slightly rounded edge
export const trimOff = (a, b, k = 0.012) => -melt(-a, -b, k);
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d); return k < 1e-4 ? -Math.min(...r) : (k * (k - 1)) / Math.hypot(a / r[0], b / r[1], d / r[2]); };

// f(x, y, z) = distance, box = [x0, y0, z0, x1, y1, z1], h = size of one tile, paint(x, y, z, nx, ny, nz) = colour, or [colour, second colour, distance to where the second begins].
// shadeBy: what darkens the creases, usually the whole figure
export function nets(f, box, h, paint, finish, shadeBy = f) {
  const nx = Math.ceil((box[3] - box[0]) / h) + 1, ny = Math.ceil((box[4] - box[1]) / h) + 1, nz = Math.ceil((box[5] - box[2]) / h) + 1;
  const v = new Float32Array(nx * ny * nz).fill(1), B = 4, far = B * h * 1.5, at = (i, j, k) => i + nx * (j + ny * k);
  // Look roughly first, closely only near the surface
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = (B - 1) / 2, d = f(box[0] + (i + m) * h, box[1] + (j + m) * h, box[2] + (k + m) * h), skip = Math.abs(d) > far;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) v[at(a, b, c)] = skip ? d : f(box[0] + a * h, box[1] + b * h, box[2] + c * h);
  }
  const id = new Int32Array(v.length).fill(-1), pos = [], idx = [], nor = [], col = [], two = [], n = [0, 0, 0], e = h * 0.35;
  const slope = (x, y, z) => { n[0] = f(x + e, y, z) - f(x - e, y, z); n[1] = f(x, y + e, z) - f(x, y - e, z); n[2] = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return l / (2 * e); };
  const C = new THREE.Color();
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, count = 0;
    const o = at(i, j, k), first = v[o] < 0;
    let mixed = false;
    for (let c = 1; c < 8 && !mixed; c++) mixed = v[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0 !== first;
    if (!mixed) continue;
    for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) {
      if (c & (1 << ax)) continue;
      const a = [c & 1, (c >> 1) & 1, c >> 2], b = [...a]; b[ax] = 1;
      const p = v[at(i + a[0], j + a[1], k + a[2])], q = v[at(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; count++;
    }
    let x = box[0] + (i + sx / count) * h, y = box[1] + (j + sy / count) * h, z = box[2] + (k + sz / count) * h;
    for (let s = 0; s < 2; s++) { const g = slope(x, y, z), d = clamp(f(x, y, z) / Math.max(0.5, g), -h * 0.4, h * 0.4); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; }
    slope(x, y, z);
    id[o] = pos.length / 3;
    pos.push(x, y, z); nor.push(...n);
    let dark = 0;
    for (const s of [0.015, 0.035, 0.07]) dark += Math.max(0, s - shadeBy(x + n[0] * s, y + n[1] * s, z + n[2] * s)) / s;
    const c = paint(x, y, z, ...n), many = Array.isArray(c), k2 = 1 - Math.min(0.62, dark * 0.3);
    C.set(many ? c[0] : c).multiplyScalar(k2);
    col.push(C.r, C.g, C.b);
    C.set(many ? c[1] : '#000').multiplyScalar(k2);
    two.push(C.r, C.g, C.b, many ? c[2] : 1);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = at(i, j, k), s = v[o] < 0;
    if (s !== v[o + 1] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[o], id[at(i, j - 1, k)], !s);
    if (s !== v[o + nx] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[o], id[at(i, j, k - 1)], !s);
    if (s !== v[o + nx * ny] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[o], id[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(), fin = new Float32Array(pos.length / 3 * 2);
  for (let i = 0; i < fin.length; i += 2) fin.set(finish, i);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('trim', new THREE.Float32BufferAttribute(two, 4));
  g.setAttribute('finish', new THREE.BufferAttribute(fin, 2));
  g.setIndex(idx);
  return g;
}

// bones: [{ a, b, r }] as limbs. A point follows the nearest bones, softly near the joints. only = numbers of the bones allowed
export function weigh(g, bones, only, soft = 0.022) {
  const p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const l = only.map((n) => [n, cone(p.getX(i), p.getY(i), p.getZ(i), bones[n].a, bones[n].b, bones[n].r, bones[n].r2 ?? bones[n].r)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    let sum = 0;
    const w = l.map(([, d]) => { const q = Math.exp(-(d - l[0][1]) / soft); sum += q; return q; });
    l.forEach(([n], k) => { si[i * 4 + k] = n; sw[i * 4 + k] = w[k] / sum; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

// Hard parts made with the modelling kit, fixed to one bone
export function pin(g, bone) {
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  if (!g.attributes.trim) g.setAttribute('trim', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
  if (!g.index) g.setIndex([...Array(n).keys()]);
  return g;
}
