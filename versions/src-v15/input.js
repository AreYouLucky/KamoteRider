// Keyboard, gamepad and on-screen buttons, read as one { x, y, nitro, fire, kick, grenade, freeze, nuke, steal }.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyF: 'fire', KeyJ: 'fire', KeyE: 'kick', KeyK: 'kick', KeyG: 'grenade', KeyT: 'freeze', KeyN: 'nuke', KeyR: 'steal', KeyQ: 'steal', Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro' };

import { stage } from './stage.js';
const REACH = 58; // how far a thumb slides for a full turn

export class Input {
  constructor(root, canvas) {
    // Left mouse button shoots
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) this.keys.add('fire'); });
    addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') this.keys.delete('fire'); });
    this.keys = new Set();
    this.touches = new Map();
    this.taps = new Set(); // even the shortest tap counts once
    addEventListener('keydown', (e) => {
      if (!KEYS[e.code]) return;
      if (!(e.target instanceof HTMLButtonElement)) e.preventDefault();
      this.keys.add(KEYS[e.code]);
      this.taps.add(KEYS[e.code]);
    });
    addEventListener('keyup', (e) => this.keys.delete(KEYS[e.code]));
    addEventListener('blur', () => this.clear());
    // The left thumb steers by sliding, the right one finds the nearest button, also when it lands beside it
    this.steer = null; // { id, from, x }
    const pad = root.querySelector('#steer'), knob = pad.querySelector('b'), buttons = [...root.querySelectorAll('[data-act]')];
    const nearest = (x, y) => {
      let best = null, low = 20;
      for (const b of buttons) {
        if (!b.offsetWidth) continue;
        const w = b.offsetWidth / 2, h = b.offsetHeight / 2, dx = Math.abs(x - b.offsetLeft - w), dy = Math.abs(y - b.offsetTop - h);
        const far = Math.abs(w - h) < 2 ? Math.hypot(dx, dy) - w : Math.hypot(Math.max(0, dx - w), Math.max(0, dy - h));
        if (far < low) { low = far; best = b; }
      }
      return best?.dataset.act;
    };
    const turn = (x) => { this.steer.x = Math.max(-1, Math.min(1, (x - this.steer.from) / REACH)); knob.style.transform = `translateX(${this.steer.x * REACH}px)`; };
    const press = (e, x, y) => {
      const act = nearest(x, y);
      if (act) { if (this.touches.get(e.pointerId) !== act) this.taps.add(act); this.touches.set(e.pointerId, act); } else this.touches.set(e.pointerId, '');
      this.paint(root);
    };
    root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const [x, y] = stage.at(e.clientX, e.clientY), act = nearest(x, y);
      if (x < stage.W * 0.46 && !act && !this.steer) {
        // On the pad: its middle is straight ahead. Beside it: the pad comes to the thumb.
        const l = pad.offsetLeft, mid = l + pad.offsetWidth / 2, on = x > l && x < l + pad.offsetWidth && y > pad.offsetTop - 12;
        this.steer = { id: e.pointerId, from: on ? mid : x, x: 0 };
        pad.style.transform = on ? '' : `translate(${x - mid}px, ${Math.min(0, y - pad.offsetTop - pad.offsetHeight / 2)}px)`;
        pad.classList.add('on');
        turn(x);
      } else press(e, x, y);
    });
    root.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no page swipes from the edge
    addEventListener('pointermove', (e) => {
      const [x, y] = stage.at(e.clientX, e.clientY);
      if (this.steer?.id === e.pointerId) turn(x);
      else if (this.touches.has(e.pointerId)) press(e, x, y);
    });
    this.letGo = () => { this.steer = null; pad.classList.remove('on'); pad.style.transform = knob.style.transform = ''; };
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (this.steer?.id === e.pointerId) this.letGo(); this.touches.delete(e.pointerId); this.paint(root); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root = root;
  }
  paint(root) { const on = new Set(this.touches.values()); for (const b of root.querySelectorAll('[data-act]')) b.classList.toggle('on', on.has(b.dataset.act)); }
  clear() { this.keys.clear(); this.taps.clear(); this.touches.clear(); this.letGo(); this.paint(this.root); }
  read() {
    const on = (a) => this.keys.has(a) || this.taps.has(a) || [...this.touches.values()].includes(a);
    let x = on('right') - on('left'), y = on('up') - on('down'), nitro = on('nitro');
    // Around the middle the slide is gentle, so the bike can be placed exactly
    if (this.steer) { const s = this.steer.x, a = Math.max(0, Math.abs(s) - 0.06) / 0.94; x = Math.sign(s) * a ** 1.25; }
    const pad = navigator.getGamepads?.().find?.(Boolean);
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.15) x = pad.axes[0];
      if (pad.buttons[7]?.pressed) y = 1;
      if (pad.buttons[6]?.pressed) y = -1;
      nitro ||= !!pad.buttons[0]?.pressed;
    }
    const b = (i) => !!pad?.buttons[i]?.pressed;
    const out = { x, y, nitro, fire: on('fire') || b(5), kick: on('kick') || b(1), grenade: on('grenade') || b(2), freeze: on('freeze') || b(3), nuke: on('nuke') || b(4), steal: on('steal') || b(12) };
    this.taps.clear();
    return out;
  }
}
