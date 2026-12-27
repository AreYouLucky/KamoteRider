// Browser helper: plays on and lays out every n-th picture side by side, to judge movement.
export function strip(input, prep, { frames = 40, every = 4, crop = [0.3, 0.35, 0.4, 0.55], cols = 5, w = 260, keep } = {}) {
  const s = game.sim, v = game.view, src = v.renderer.domElement;
  game.mode = 'pause';
  prep?.(s);
  document.getElementById('strip')?.remove();
  const n = Math.ceil(frames / every), h = Math.round(w * (crop[3] * src.height) / (crop[2] * src.width)), c = Object.assign(document.createElement('canvas'), { id: 'strip', width: cols * w, height: Math.ceil(n / cols) * h });
  c.style.cssText = `position:fixed;left:0;top:0;z-index:99;background:#000`;
  const g = c.getContext('2d');
  for (let i = 0; i < frames; i++) {
    s.p.armor = 100;
    keep?.(s, i);
    s.step(1 / 60, { x: 0, y: 0, nitro: false, ...(typeof input === 'function' ? input(i) : input) });
    for (const e of s.events.splice(0)) game.onEvent(e);
    v.render(s, 1 / 60, true);
    if (i % every === 0) { const k = i / every; g.drawImage(src, crop[0] * src.width, crop[1] * src.height, crop[2] * src.width, crop[3] * src.height, (k % cols) * w, Math.floor(k / cols) * h, w, h); g.fillStyle = '#fff'; g.fillText(i, (k % cols) * w + 4, Math.floor(k / cols) * h + 12); }
  }
  document.body.append(c);
  return [c.width, c.height];
}
// One police bike that stays where it is put
export const pin = (dx, dd, gun) => [(s) => { s.cops = []; s.traffic = []; s.pickups = []; s.p.gun = gun; s.p.ammo = 99; s.p.shotAge = 9; s.p.inv = 0; s.addCop('moto'); }, (s) => { s.traffic = []; const c = s.cops[0]; if (c) { c.x = s.p.x + dx; c.d = s.p.d + dd; c.hp = 50; c.v = s.p.v; c.state = 'chase'; } s.cops.length = Math.min(1, s.cops.length); }];
// Close to the rider, from behind and a little to one side
export function close(side = 1) { const v = game.view; v.far0 ||= v.moveCamera; v.moveCamera = side ? function (p, z) { this.camera.fov = 32; this.camera.position.set(p.x + side * 1.6, 2.1, z + 4); this.camera.lookAt(p.x, 1.15, z); this.camera.updateProjectionMatrix(); } : v.far0; }
