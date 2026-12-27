// Keyboard, gamepad and on-screen buttons, read as one { x, y, nitro, fire, kick, grenade, freeze, nuke, steal }.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyF: 'fire', KeyJ: 'fire', KeyE: 'kick', KeyK: 'kick', KeyG: 'grenade', KeyT: 'freeze', KeyN: 'nuke', KeyR: 'steal', KeyQ: 'steal', Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro' };

import { stage } from './stage.js';
const REACH = 58; // how far a thumb slides for a full turn
const STICK = 44; // and how far a joystick is pushed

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
    this.kind = 'slider';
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
    // Three ways to steer: a slider, a joystick (up = wheelie, down = brake) or two arrow buttons
    const turn = (x, y) => {
      const s = this.steer, clip = (v) => Math.max(-1, Math.min(1, v));
      if (this.kind === 'arrows') {
        s.x = x < s.from ? -1 : 1;
        pad.classList.toggle('left', s.x < 0); pad.classList.toggle('right', s.x > 0);
      } else if (this.kind === 'stick') {
        let a = (x - s.from) / STICK, b = (y - s.fromY) / STICK; const far = Math.max(1, Math.hypot(a, b));
        a /= far; b /= far; s.x = clip(a * 1.08); s.y = b < -0.72 ? 1 : b > 0.62 ? -1 : 0;
        knob.style.transform = `translate(${a * STICK}px, ${b * STICK}px)`;
      } else { s.x = clip((x - s.from) / REACH); knob.style.transform = `translateX(${s.x * REACH}px)`; }
    };
    const press = (e, x, y) => {
      const act = nearest(x, y);
      if (act) { if (this.touches.get(e.pointerId) !== act) this.taps.add(act); this.touches.set(e.pointerId, act); } else this.touches.set(e.pointerId, '');
      this.paint(root);
    };
    root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const [x, y] = stage.at(e.clientX, e.clientY), act = nearest(x, y);
      if (x < stage.W * 0.46 && !act && !this.steer) {
        // On the pad: its middle is straight ahead. Beside it: the pad comes to the thumb. The arrows stay where they are.
        const l = pad.offsetLeft, mid = l + pad.offsetWidth / 2, midY = pad.offsetTop + pad.offsetHeight / 2, on = this.kind === 'arrows' || (x > l && x < l + pad.offsetWidth && y > pad.offsetTop - 12);
        this.steer = { id: e.pointerId, from: on ? mid : x, fromY: on ? midY : Math.min(y, midY), x: 0, y: 0 };
        pad.style.transform = on ? '' : `translate(${x - mid}px, ${Math.min(0, y - midY)}px)`;
        pad.classList.add('on');
        turn(x, y);
      } else press(e, x, y);
    });
    root.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no page swipes from the edge
    addEventListener('pointermove', (e) => {
      const [x, y] = stage.at(e.clientX, e.clientY);
      if (this.steer?.id === e.pointerId) turn(x, y);
      else if (this.touches.has(e.pointerId)) press(e, x, y);
    });
    this.letGo = () => { this.steer = null; pad.classList.remove('on', 'left', 'right'); pad.style.transform = knob.style.transform = ''; };
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (this.steer?.id === e.pointerId) this.letGo(); this.touches.delete(e.pointerId); this.paint(root); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root = root;
  }
  setSteering(kind) { this.kind = kind; this.letGo(); }
  paint(root) { const on = new Set(this.touches.values()); for (const b of root.querySelectorAll('[data-act]')) b.classList.toggle('on', on.has(b.dataset.act)); }
  clear() { this.keys.clear(); this.taps.clear(); this.touches.clear(); this.letGo(); this.paint(this.root); }
  read() {
    const on = (a) => this.keys.has(a) || this.taps.has(a) || [...this.touches.values()].includes(a);
    let x = on('right') - on('left'), y = on('up') - on('down'), nitro = on('nitro');
    // Around the middle the slide is gentle, so the bike can be placed exactly
    if (this.kind === 'arrows') { // the turn builds up while an arrow is held, so a tap is a small step
      const now = performance.now(), dt = Math.min(0.05, (now - (this.readAt || now)) / 1000), to = this.steer?.x || 0; this.readAt = now;
      this.soft = !to || to * (this.soft || 0) < 0 ? to * 0.4 : Math.max(-1, Math.min(1, (this.soft || 0) + to * dt * 5));
      if (to) x = this.soft;
    } else if (this.steer) { if (this.steer.y) y = this.steer.y; const s = this.steer.x, a = Math.max(0, Math.abs(s) - 0.06) / 0.94; x = Math.sign(s) * a ** 1.25; }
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
