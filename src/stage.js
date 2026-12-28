// The game's own screen. On a phone held upright it is turned a quarter, so the game always plays sideways,
// also where screen rotation is locked or the page may not turn the screen itself.
const phone = () => matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600;
export const stage = {
  W: 1, H: 1, turned: false,
  // From a point on the glass to a point in the game
  at(x, y) { return this.turned ? [y, innerWidth - x] : [x, y]; },
};
function measure() {
  stage.turned = phone() && innerHeight > innerWidth;
  [stage.W, stage.H] = stage.turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
  document.body.classList.toggle('turned', stage.turned);
  document.body.style.setProperty('--w', `${stage.W}px`);
  document.body.style.setProperty('--h', `${stage.H}px`);
}
measure();
addEventListener('resize', measure);

// The whole screen. A phone goes there by itself with the first ride, sideways; a computer when the player asks. The choice is remembered.
// iPhones do not offer it to web pages: there the game has to be put on the home screen.
const KEY = 'kamote-rider-fullscreen', root = document.documentElement, now = () => document.fullscreenElement || document.webkitFullscreenElement;
const wish = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const full = {
  can: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), asked: false,
  installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true,
  get on() { return !!now(); },
  async enter() {
    try { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); } catch { return false; }
    if (phone()) try { await screen.orientation.lock('landscape'); } catch { /* the turned stage does the job */ }
    return true;
  },
  leave() { this.left = true; try { (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {}); } catch { /* already out */ } },
  // The button. left = the player asked for it, so the ride goes on
  async toggle() { const on = !this.on; if (on && !(await this.enter())) return; if (!on) this.leave(); try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not remembered */ } },
  // With the start of a ride, once per visit
  fill() { if (this.asked || !this.can || this.on) return; this.asked = true; const w = wish(); if (w === 'on' || (w !== 'off' && phone())) this.enter(); },
  watch(say) { for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => { const byButton = this.left; this.left = false; say(this.on, byButton); }); },
};

// Lists on a turned page follow the thumb, and coast when it lets go
let drag = null, coast = 0;
const slip = (el, dx, dy) => { el.scrollLeft -= dx; el.scrollTop -= dy; };
addEventListener('touchstart', (e) => {
  cancelAnimationFrame(coast);
  const el = stage.turned && e.touches.length === 1 && e.target.closest?.('.scroll, .panel.mid, #rack');
  drag = el ? { el, p: stage.at(e.touches[0].clientX, e.touches[0].clientY), t: e.timeStamp, vx: 0, vy: 0 } : null;
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!drag) return;
  const p = stage.at(e.touches[0].clientX, e.touches[0].clientY), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], dt = Math.max(4, e.timeStamp - drag.t);
  slip(drag.el, dx, dy);
  drag.vx += (dx / dt - drag.vx) * 0.4; drag.vy += (dy / dt - drag.vy) * 0.4;
  drag.p = p; drag.t = e.timeStamp;
}, { passive: true });
addEventListener('touchend', (e) => {
  const d = drag; drag = null;
  if (!d || e.timeStamp - d.t > 80) return;
  let last = performance.now();
  const go = (now) => {
    const dt = Math.min(40, now - last), k = 0.996 ** dt; last = now;
    slip(d.el, d.vx * dt, d.vy * dt); d.vx *= k; d.vy *= k;
    if (Math.hypot(d.vx, d.vy) > 0.03) coast = requestAnimationFrame(go);
  };
  coast = requestAnimationFrame(go);
}, { passive: true });

// Vibration. iPhones do not offer it to web pages; there the shake and the flash have to do.
export const buzz = {
  can: matchMedia('(pointer: coarse)').matches && typeof navigator.vibrate === 'function',
  on: true, until: 0,
  play(ms, weight = 1) { // a light tick never cuts off a heavy blow
    const now = performance.now();
    if (!this.can || !this.on || (now < this.until && weight < this.weight)) return;
    this.weight = weight;
    this.until = now + (Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms);
    try { navigator.vibrate(ms); } catch { /* not allowed here */ }
  },
  feel(e, sim) {
    if (e.type === 'fling') this.play(e.counter ? [60, 30, 90] : 55, 2);
    else if (e.type === 'slam') this.play(80, 2);
    else if (e.type === 'hit') this.play(Math.min(220, 45 + e.damage * 4), 3);
    else if (e.type === 'over') this.play([220, 60, 120, 60, 320], 5);
    else if (e.type === 'bump') this.play(25 + e.power * 45, 2);
    else if (e.type === 'eject' || (e.type === 'land' && e.bad)) this.play(120, 3);
    else if (e.type === 'land' || (e.type === 'kick' && e.hit)) this.play(35, 1);
    else if (e.type === 'gate') this.play([30, 40, 30], 1);
    else if (e.type === 'trick') this.play(20, 1);
    else if (e.type === 'nuke') this.play([400, 50, 250], 4);
    else if (e.type === 'boom' && Math.abs(e.d - sim.p.d) < 22) this.play(40 + e.size * 40, 2);
  },
};
