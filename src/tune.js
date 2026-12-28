import { bytes, rest } from './bytes.js';
// The music of a ride: three loops in the same tempo. All of them run together, bar on bar, and only their loudness changes with the danger.
let MUSIC = {}; // music.js comes in the background. Until then audio.js plays its drums

const BEAT = 60 / 160, LOUD = { chase: 1.0, hot: 1.08, boss: 1.12 };
// How dangerous it is: a boss, a lot of police, or an ordinary chase
export const mood = (sim) => (sim.boss ? 'boss' : sim.stage >= 4 || sim.stars >= 4 || (sim.stage > 1 && ['swarm', 'chase', 'blitz'].includes(sim.leg) && !sim.goal?.done) ? 'hot' : 'chase');

export class Tune {
  constructor() { this.on = true; this.buffers = {}; }
  // 32 kHz is plenty under engines and sirens, and takes a quarter less memory
  async unpack() {
    ({ MUSIC } = await import('./music.js'));
    const A = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!A) return;
    const c = new A(2, 1, 32000);
    for (const k of Object.keys(MUSIC)) try { await rest(1500); this.buffers[k] = await c.decodeAudioData(bytes(MUSIC[k].data).buffer); MUSIC[k].data = ''; } catch { /* the drums made in audio.js play instead */ }
  }
  get ready() { const all = Object.keys(MUSIC); return all.length > 0 && all.every((k) => this.buffers[k]); }
  wire(c, to) {
    this.ctx = c; this.bus = c.createGain(); this.bus.gain.value = 0;
    this.dull = c.createBiquadFilter(); this.dull.type = 'lowpass'; this.dull.frequency.value = 18000; this.dull.Q.value = 0.5;
    this.room = c.createBiquadFilter(); this.room.type = 'peaking'; this.room.frequency.value = 1900; this.room.Q.value = 0.7; this.room.gain.value = -3; // leaves room for voices
    this.bus.connect(this.dull).connect(this.room).connect(to);
  }
  start(t) {
    this.t0 = t + 0.05; this.now = null; this.tracks = {};
    for (const [k, m] of Object.entries(MUSIC)) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buffers[k]; s.loop = true; s.loopStart = m.from; s.loopEnd = m.from + m.round; g.gain.value = 0;
      s.connect(g).connect(this.bus); s.start(this.t0, m.from); this.tracks[k] = { s, g };
    }
  }
  stop() { for (const { s, g } of Object.values(this.tracks || {})) { s.stop(); g.disconnect(); } this.tracks = null; this.now = null; }
  // live = riding, talking = somebody is speaking. Gives back whether it plays
  update(sim, live, talking, over) {
    if (!this.ctx || !this.ready) return false;
    const t = this.ctx.currentTime, want = live && this.on, set = (a, v, k) => a.setTargetAtTime(v, t, k);
    if (!want) {
      if (this.tracks) { set(this.bus.gain, 0, over ? 0.5 : 0.12); this.off ??= t; if (t - this.off > 2.5) this.stop(); if (over) set(this.dull.frequency, 300, 0.25); }
      return this.on === false;
    }
    if (this.tracks && sim !== this.sim) this.stop();
    if (!this.tracks) { this.start(t); this.sim = sim; }
    this.off = null;
    let m = mood(sim);
    if (this.now && m !== this.now && !(m === 'boss' || (m === 'hot' && this.now === 'chase')) && t < this.hold) m = this.now; // up at once, down only after a while
    if (m !== this.now) {
      // The change falls on the next beat, a boss comes in faster than the rest
      const at = this.now ? this.t0 + Math.ceil((t - this.t0) / BEAT) * BEAT : t, k = !this.now ? 0.05 : m === 'boss' ? 0.12 : 0.45;
      for (const [n, { g }] of Object.entries(this.tracks)) g.gain.setTargetAtTime(n === m ? LOUD[n] : 0, at, k);
      this.now = m; this.hold = t + 9;
    }
    // Before the red light it sounds as from the next street. Frozen or in slow motion it sinks under water
    const deep = sim.frozen > 0 || sim.slow > 0;
    set(this.dull.frequency, deep ? 420 : sim.stage ? 18000 : 650, deep ? 0.05 : 0.2);
    set(this.bus.gain, (sim.stage ? 1 : 0.8) * (talking ? 0.85 : 1) * (1 + Math.min(0.15, (sim.combo || 0) * 0.008)), talking ? 0.08 : 0.3);
    return true;
  }
}
