// The small map of the next bends, drawn over the game.
const LONG = 260, COLORS = { ok: '#57e39a', fast: '#ffc21a', hot: '#ff4a2e' };
export class Turns {
  constructor(root) { this.root = root; this.c = root.querySelector('canvas'); this.g = this.c.getContext('2d'); this.word = root.querySelector('b'); this.far = root.querySelector('small'); this.wait = 0; }
  update(sim, dt) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 1 / 15;
    const p = sim.p, road = sim.road, g = this.g, W = this.c.width, H = this.c.height, b = road.next(p.d), gap = b.from - p.d, hold = Math.sqrt(sim.hold);
    // How hard one would have to brake to get round
    const heat = (q) => { const safe = q.limit * 1.12 * hold, room = Math.max(1, q.from + q.ease * 0.4 - p.d); return p.v <= safe ? 'ok' : (p.v * p.v - safe * safe) / (2 * room) > 11 ? 'hot' : 'fast'; };
    const state = heat(b), show = gap < 130, sharp = b.kind === 'hairpin' ? 'Hairpin' : b.r < 40 ? 'Sharp' : b.r < 90 ? 'Turn' : 'Fast bend';
    const say = show ? (state === 'hot' && gap > -b.ease ? 'Brake!' : sharp) : '', far = show && gap > 5 ? `${Math.round(gap / 10) * 10} m` : '';
    if (say !== this.said) this.word.textContent = this.said = say;
    if (far !== this.gone) this.far.textContent = this.gone = far;
    if (state !== this.state) this.root.dataset.heat = this.state = state;
    g.clearRect(0, 0, W, H);
    // The road from here, turned so that ahead is up, and made to fit
    const at = Math.max(0, p.d) / 3, i0 = Math.floor(at), n = Math.floor(LONG / 3); road.trace(i0 + n + 1);
    const P = road.pts, o = P[i0], c = Math.cos(o.a), s = Math.sin(o.a), k = (H - 30) / 215, line = [];
    for (let i = 0; i <= n; i++) { const q = P[i0 + i], x = q.x - o.x, f = q.f - o.f; line.push([W / 2 + (x * c - f * s) * k, H - 16 - (x * s + f * c) * k]); }
    let lo = 1e9, hi = -1e9; for (const [x] of line) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    const mv = lo < 12 ? 12 - lo : hi > W - 12 ? W - 12 - hi : 0;
    g.lineCap = g.lineJoin = 'round';
    const path = (a, e) => { g.beginPath(); for (let i = a; i <= e; i++) g[i === a ? 'moveTo' : 'lineTo'](line[i][0] + mv, line[i][1]); g.stroke(); };
    g.strokeStyle = 'rgba(20, 12, 28, .75)'; g.lineWidth = 15; path(0, n);
    g.strokeStyle = '#fff'; g.lineWidth = 8; path(0, n);
    for (let q = b; q && q.from < p.d + LONG; q = road.next(q.to + 0.1)) { const a = Math.max(0, Math.round((q.from - p.d) / 3)), e = Math.min(n, Math.round((q.to - p.d) / 3)); if (e <= a) continue; g.strokeStyle = COLORS[heat(q)]; path(a, e); }
    g.fillStyle = '#ffc21a'; g.strokeStyle = '#0b0c0f'; g.lineWidth = 3; g.beginPath(); const [x, y] = line[0]; g.moveTo(x + mv, y - 13); g.lineTo(x + mv + 10, y + 9); g.lineTo(x + mv - 10, y + 9); g.closePath(); g.fill(); g.stroke();
  }
}
