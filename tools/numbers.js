// How a model is written down in src/pack.js. The game reads it back in src/real.js (`shape`).
// Corners are numbered in the order the triangles use them, so a corner can be guessed from the two before it in its
// triangle; only the difference to that guess is kept, and small differences pack very well.
const fold = (d, bits) => { const top = 1 << (bits - 1), all = (1 << bits) - 1; d &= all; return ((d << 1) ^ (d & top ? all : 0)) & all; };
const split = (v, n, st) => { const o = new Uint8Array(v.length * 2); for (let i = 0; i < v.length; i++) { const j = Math.floor(i / st) + (i % st) * n; o[j] = v[i] >> 8; o[v.length + j] = v[i] & 255; } return o; }; // high and low bytes apart

// a: whole numbers of so many bits, st of them for each corner; idx: the triangles
export function guessed(a, st, idx, bits) {
  const n = a.length / st, out = new Uint16Array(a.length);
  for (let i = 0, next = 0; i < idx.length; i++) {
    const v = idx[i]; if (v !== next) continue; next++;
    const t = i - i % 3, before = [idx[t], idx[t + 1], idx[t + 2]].filter((x) => x < v);
    for (let s = 0; s < st; s++) {
      const guess = before.length === 2 ? (a[before[0] * st + s] + a[before[1] * st + s]) >> 1 : before.length ? a[before[0] * st + s] : v ? a[(v - 1) * st + s] : 0;
      out[v * st + s] = fold(a[v * st + s] - guess, bits);
    }
  }
  return bits > 8 ? split(out, n, st) : Uint8Array.from({ length: a.length }, (_, i) => out[(i % n) * st + Math.floor(i / n)]);
}
// Each number as the difference to the one before
export function squeeze(a, st, bits) { const last = new Int32Array(st), out = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) { out[i] = fold(a[i] - last[i % st], bits); last[i % st] = a[i]; } return split(out, a.length / st, st); }
// Triangles: how far back from the newest corner
export function triangles(idx) { const out = new Uint16Array(idx.length); let next = 0; idx.forEach((v, i) => { out[i] = next - v; if (v === next) next++; }); return split(out, idx.length, 1); }
// A direction as a place on a folded square: two bytes instead of three
export function direction(x, y, z) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / l, v = y / l;
  if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
  return [Math.round((u + 1) * 127.5), Math.round((v + 1) * 127.5)];
}
// q: { n, p (0 to 1), nr (-1 to 1), uv (0 to 1), idx, si, sw, c, f, m } with a list of numbers for each. put(bytes) gives the place
export function write(q, put) {
  const out = {}, whole = (a, k) => Uint16Array.from(a, (x) => Math.round(Math.max(0, Math.min(1, x)) * k)), columns = (a, s) => { const n = a.length / s; return Uint8Array.from({ length: a.length }, (_, i) => a[(i % n) * s + Math.floor(i / n)]); };
  out.p = put(squeeze(whole(q.p, 8191), 3, 13)); out.i = put(triangles(q.idx));
  const d = new Uint16Array(q.n * 2); for (let i = 0; i < q.n; i++) d.set(direction(q.nr[i * 3], q.nr[i * 3 + 1], q.nr[i * 3 + 2]), i * 2);
  out.nr = put(guessed(d, 2, q.idx, 8));
  if (q.uv) out.uv = put(guessed(whole(q.uv, 8191), 2, q.idx, 13));
  if (q.si) { out.si = put(columns(q.si, 4)); out.sw = put(columns(whole(q.sw, 255), 4)); }
  if (!q.uv) { out.c = put(columns(whole(q.c, 255), 3)); out.f = put(columns(whole(q.f, 255), 2)); out.m = put(columns(whole(q.m, 255), 2)); } // close up the pictures give the colours
  return out;
}
