// Keyboard, gamepad and on-screen buttons, read as one { x, y, nitro, fire, kick, grenade, freeze, nuke, steal }.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyF: 'fire', KeyJ: 'fire', KeyE: 'kick', KeyK: 'kick', KeyG: 'grenade', KeyT: 'freeze', KeyN: 'nuke', KeyR: 'steal', KeyQ: 'steal', Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro' };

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
    // Sliding a thumb from left to right changes direction without lifting it
    const read = (e) => {
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-act]');
      if (b) { this.touches.set(e.pointerId, b.dataset.act); this.taps.add(b.dataset.act); } else this.touches.delete(e.pointerId);
      this.paint(root);
    };
    root.addEventListener('pointerdown', (e) => { e.preventDefault(); read(e); });
    addEventListener('pointermove', (e) => { if (this.touches.has(e.pointerId)) read(e); });
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { this.touches.delete(e.pointerId); this.paint(root); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root = root;
  }
  paint(root) { const on = new Set(this.touches.values()); for (const b of root.querySelectorAll('[data-act]')) b.classList.toggle('on', on.has(b.dataset.act)); }
  clear() { this.keys.clear(); this.taps.clear(); this.touches.clear(); this.paint(this.root); }
  read() {
    const on = (a) => this.keys.has(a) || this.taps.has(a) || [...this.touches.values()].includes(a);
    let x = on('right') - on('left'), y = on('up') - on('down'), nitro = on('nitro');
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
