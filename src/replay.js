// The last seconds before a crash once more, slower, upright like a phone video, and recorded while it plays.
// The rules always play out the same from the same seed and the same buttons, so only those are kept.
import { Sim } from './sim.js';

const BEFORE = 4.2, SLOW = 1.15, AFTER = 3.8; // seconds: shown before the crash, of those in slow motion, and after it
const MOVES = ['x', 'd', 'y', 't', 'flip', 'wheel', 'tilt'];
const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];

export class Replay {
  constructor(view, sound, canvas) {
    this.view = view; this.sound = sound; this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.log = [];
  }
  begin(...args) { this.args = args; this.log = []; this.sim = this.video = null; }
  add(dt, input) { this.log.push([dt, input]); }

  // Ride again up to the last seconds, a few milliseconds at a time
  work(ms) {
    if (!this.args || this.ready) return true;
    if (!this.sim) {
      this.sim = new Sim(...this.args);
      this.k = 0;
      let t = 0, i = this.log.length;
      while (i > 0 && t < BEFORE && !this.log[i - 1][1].back) t += this.log[--i][0]; // never back past a checkpoint: there lies the crash before this one
      this.from = i;
    }
    const end = performance.now() + ms;
    while (this.k < this.from) {
      this.sim.step(...this.log[this.k++]);
      this.sim.events.length = 0;
      if (this.k % 20 === 0 && performance.now() > end) return false;
    }
    return true;
  }
  get ready() { return !!this.sim && this.k >= this.from && !this.used; }

  play(words) {
    this.quiet();
    if (this.used) { this.sim = null; this.used = false; }
    this.words = words;
    this.bank = this.after = 0;
    this.on = this.started = false;
    this.done = false;
    this.left = 0;
    this.playing = true;
  }

  start() {
    const v = this.view, w = v.light ? 540 : 720, h = v.light ? 960 : 1280;
    this.started = this.used = true;
    this.canvas.width = w; this.canvas.height = h;
    v.reset();
    v.film = [w, h];
    v.cine = { a: 0.5, side: this.sim.p.x > 0 ? -1 : 1, near: 0 };
    v.resize();
    for (let i = this.k; i < this.log.length; i++) this.left += this.log[i][0];
    for (let i = 0; i < 20; i++) v.render(this.sim, 0.03, true); // let the springs and the camera settle
    this.keep();
    this.record();
  }

  record() {
    this.video = null;
    this.recorder = null;
    if (!window.MediaRecorder || !this.canvas.captureStream) return;
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return;
    try {
      const stream = this.canvas.captureStream(30), audio = this.sound.tap(), parts = [];
      audio?.getAudioTracks().forEach((t) => stream.addTrack(t));
      const r = (this.recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 }));
      r.ondataavailable = (e) => e.data.size && parts.push(e.data);
      r.onstop = () => { stream.getVideoTracks().forEach((t) => t.stop()); if (this.recorder === r && parts.length && this.done) { this.video = new Blob(parts, { type: type.split(';')[0] }); this.onvideo?.(); } };
      r.start();
    } catch { this.recorder = null; }
  }

  // Everything that moves, and where it was one step ago: slow motion shows the places in between
  things() { const s = this.sim, out = []; for (const v of Object.values(s)) { if (Array.isArray(v)) { for (const o of v) if (typeof o?.d === 'number') out.push(o); } else if (typeof v?.d === 'number') out.push(v); } return out; }
  keep() { this.was = new Map(this.things().map((o) => [o, MOVES.map((k) => o[k])])); }
  between(f) {
    const back = [];
    for (const o of this.things()) {
      const a = this.was.get(o);
      if (!a) continue;
      MOVES.forEach((k, i) => { const now = o[k]; if (typeof now === 'number' && typeof a[i] === 'number' && Math.abs(now - a[i]) < 3) { back.push(o, k, now); o[k] = a[i] + (now - a[i]) * f; } });
    }
    return () => { for (let i = 0; i < back.length; i += 3) back[i][back[i + 1]] = back[i + 2]; };
  }

  frame(real) {
    if (!this.started) {
      if (!this.work(30)) return this.wait();
      this.start();
    }
    const s = this.sim, v = this.view;
    const speed = s.over ? 0.3 + 0.35 * Math.min(1, this.after / AFTER) : this.left > SLOW ? 1 : Math.max(0.32, 1 - (SLOW - this.left) * 4);
    const dt = real * speed;
    if (s.over) this.after += real;
    else {
      this.bank += dt;
      while (!s.over && this.k < this.log.length && this.bank >= this.log[this.k][0]) {
        const step = this.log[this.k++];
        this.bank -= step[0]; this.left -= step[0];
        this.keep();
        s.step(...step);
        for (const e of s.events.splice(0)) { v.handle(e, s); this.sound.handle(e, s); }
      }
      if (this.k >= this.log.length && !s.over) s.over = 'end';
    }
    v.cine.near += ((this.left < SLOW + 0.3 ? 1 : 0) - v.cine.near) * Math.min(1, real * 1.6);
    v.cine.a += real * (s.over ? 0.22 : 0.1);
    const undo = s.over ? null : this.between(Math.min(1, this.bank / (this.log[this.k]?.[0] || 1)));
    v.render(s, dt, true);
    undo?.();
    this.draw();
    this.sound.update(s, !this.done);
    if (this.after > AFTER && !this.done) { this.done = true; if (this.recorder?.state === 'recording') this.recorder.stop(); else this.onvideo?.(); }
  }
  wait() {
    const c = this.ctx, { width: w, height: h } = this.canvas;
    c.fillStyle = '#0b0c0f'; c.fillRect(0, 0, w, h);
    this.write('Rewinding', w / 2, h / 2, w * 0.08, '#ffd23f', 'center');
  }
  write(text, x, y, size, color, align = 'left') {
    const c = this.ctx;
    c.font = `italic 900 expanded ${size}px Archivo, sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    c.fillStyle = '#0b0c0f'; c.fillText(text, x + size * 0.09, y + size * 0.09);
    c.fillStyle = color; c.fillText(text, x, y);
  }
  draw() {
    const c = this.ctx, { width: w, height: h } = this.canvas;
    c.drawImage(this.view.renderer.domElement, 0, 0, w, h);
    this.write('KamoteRider', w * 0.06, h * 0.06, w * 0.065, '#ffd23f');
    if (!this.sim.over) return;
    const f = Math.min(1, this.after / 0.35), k = 1 + (1 - f) ** 2 * 0.8;
    c.globalAlpha = f;
    this.write(this.words[0], w / 2, h * 0.76, w * 0.15 * k, '#ff5a4a', 'center');
    if (this.after > 0.7) this.write(this.words[1], w / 2, h * 0.835, w * 0.062, '#f3f5f7', 'center');
    c.globalAlpha = 1;
  }
  // A recording nobody waits for any more
  quiet() { const r = this.recorder; this.recorder = null; if (r?.state === 'recording') r.stop(); }
  // Closed before the crash: the rest of the ride at once, so that it lies there wrecked as it was
  finish() {
    if (!this.started || !this.sim) return;
    const s = this.sim;
    while (this.k < this.log.length && !s.over) { s.step(...this.log[this.k++]); for (const e of s.events.splice(0)) if (s.over) this.view.handle(e, s); }
  }
  stop() {
    this.playing = false;
    if (this.recorder?.state === 'recording') this.quiet();
    for (const m of this.view.cine?.hid || []) m.visible = true;
    this.view.film = this.view.cine = null;
    this.view.resize();
  }
}
