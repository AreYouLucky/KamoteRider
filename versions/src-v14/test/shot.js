// Browser helper for checking the look: rides by itself to a moment and freezes there.
// In dev: (await import('/test/shot.js')).ff(4, 8, (s) => s.tanks.length)
export function ff(wave, secs, until) {
  game.begin();
  const s = game.sim;
  s.startStage = wave;
  if (ff.from) s.p.d = ff.from; // begin somewhere else on the road
  if (ff.at != null) Object.defineProperty(s, 'chase', { get: () => ff.at, set() {}, configurable: true });
  for (let i = 0; i < secs * 60 + 2400 && !s.over; i++) {
    if (i > secs * 60 && (!until || until(s))) break;
    s.p.armor = 100;
    const danger = [...s.traffic, ...s.tanks].filter((t) => !t.wrecked && t.d > s.p.d - 3 && t.d - s.p.d < 34);
    let best = s.p.x, bc = 1e9;
    for (let q = -7; q <= 7; q += 0.5) {
      let c = Math.abs(q - s.p.x) * 0.3;
      for (const t of danger) if (Math.abs(t.x - q) < t.hw + 0.6) c += 50 - (t.d - s.p.d);
      if (c < bc) { bc = c; best = q; }
    }
    s.step(1 / 60, { x: Math.max(-1, Math.min(1, (best - s.p.x) * 2)), y: 0, nitro: false });
    for (const e of s.events.splice(0)) if (e.type === 'stage') game.onEvent(e);
  }
  game.hud();
  game.mode = 'end';
  s.p.inv = 0;
  for (let k = 0; k < 40; k++) game.view.render(s, 0.03, true);
  document.getElementById('banner').className = '';
  return { stage: s.stage, cops: s.cops.map((c) => c.kind + (c.d - s.p.d | 0)).join(), tanks: s.tanks.map((k) => (k.d - s.p.d) | 0) };
}
export function cost(n = 25) {
  const v = game.view, gl = v.renderer.getContext(), px = new Uint8Array(4), f = () => v.render(game.sim, 0.016, true);
  for (let i = 0; i < 5; i++) f();
  const t = performance.now();
  for (let i = 0; i < n; i++) { f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const ms = (performance.now() - t) / n, c = v.composer, info = v.renderer.info;
  v.composer = null; info.autoReset = false; info.reset(); f();
  const r = { ms, calls: info.render.calls, tris: info.render.triangles, size: [v.renderer.domElement.width, v.renderer.domElement.height], bloom: !!c };
  info.autoReset = true; v.composer = c;
  return r;
}

// Time on the graphics chip only, without waiting for other programs
export async function gpu(n = 40) {
  const v = game.view, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), out = [];
  if (!ext) return 'no timer';
  for (let i = 0; i < n; i++) {
    const q = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q); v.render(game.sim, 0.016, true); gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush();
    for (let k = 0; k < 60 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await new Promise((r) => setTimeout(r, 2));
    if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) out.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    gl.deleteQuery(q);
  }
  out.sort((a, b) => a - b);
  return { ms: +out[out.length >> 1]?.toFixed(2), n: out.length, tris: v.renderer.info.render.triangles, calls: v.renderer.info.render.calls, size: [v.renderer.domElement.width, v.renderer.domElement.height] };
}

// Plays on from here with these buttons held and stops the picture at that instant. prep(sim) can hand out weapons first.
export function act(input, secs, prep, until) {
  const s = game.sim, v = game.view;
  game.mode = 'pause';
  prep?.(s);
  const seen = {};
  for (let i = 0; i < secs * 60; i++) {
    s.p.armor = 100;
    s.step(1 / 60, { x: 0, y: 0, nitro: false, ...input });
    for (const e of s.events.splice(0)) { seen[e.type] = (seen[e.type] || 0) + 1; game.onEvent(e); }
    v.render(s, 1 / 60, true);
    if (until?.(s, seen)) break;
  }
  game.hud();
  document.getElementById('menu').hidden = true;
  return JSON.stringify({ seen, peds: s.peds.length, over: s.over, stage: s.stage, cops: s.cops.map((c) => c.kind + Math.round(c.d - s.p.d)).join() });
}
