// Dev helper: puts the ride in one map and one weather and draws it. (await import('/test/look.js')).see('sea', 'gold')
const LANDS = ['jungle', 'desert', 'sea', 'snow', 'highway', 'canyon', 'base', 'mud', 'mountain'];
const AT = { city: 100, ...Object.fromEntries(LANDS.map((n, i) => [n, 180 + i * 960 + 420])) }, SEC = { gold: 10, rain: 40, fresh: 70, mist: 100, sunset: 135 };
export async function see(map, weather, { inside = false, v = 32, n = 40 } = {}) {
  game.begin(); game.mode = 'pause';
  const s = game.sim, w = game.view;
  s.p.d = AT[map]; s.p.v = v; s.p.x = 2; s.stage = 2;
  Object.defineProperty(s, 'chase', { get: () => SEC[weather], set() {}, configurable: true });
  s.p.inv = 0; w.eyes = inside; w.city.heaven.fresh = true;
  for (let i = 0; i < n; i++) { s.p.d += v / 60; w.render(s, 1 / 60, true); }
  document.getElementById('banner').className = ''; document.getElementById('hud').hidden = true; document.getElementById('bubble').className = '';
  return [w.city.weather, w.renderer.info.render.calls, w.renderer.info.render.triangles, !!w.composer];
}
// Many of them on one sheet
export async function sheet(list, opt = {}, cols = 2, W = 640) {
  opt = { play: false, ...opt };
  document.getElementById('sheet')?.remove();
  const src = game.view.renderer.domElement, H = Math.round(W * src.height / src.width), c = Object.assign(document.createElement('canvas'), { id: 'sheet', width: W * cols, height: H * Math.ceil(list.length / cols) });
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99'; document.body.append(c);
  const g = c.getContext('2d');
  for (let i = 0; i < list.length; i++) { await see(...list[i], opt); g.drawImage(src, (i % cols) * W, Math.floor(i / cols) * H, W, H); }
  return c.width + 'x' + c.height;
}
