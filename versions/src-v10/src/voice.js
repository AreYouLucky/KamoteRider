// What people shout: a speech bubble, and the device's own voice if it has one that can read Filipino.
import { stage } from './stage.js';
const LINES = {
  start: ['me', 'Bahala na si Batman!', 'Late na ako sa trabaho!', 'Saglit lang \'to, promise!'],
  redlight: ['me', 'Pula ba \'yon? Akala ko mangga!', 'Hindi ko nakita, promise!', 'Suggestion lang ang red light!'],
  near: ['me', 'Muntik na \'yon!', 'Excuse me po!', 'Makikiraan po!'],
  kick: ['me', 'Sipa ka diyan!', 'Tsinelas attack!', 'Ayan, almusal mo!'],
  jump: ['me', 'Lumilipad ako, Ma!', 'Walang traffic dito sa taas!'],
  steal: ['me', 'Pahiram lang, boss!', 'Ibabalik ko rin \'to!', 'Para po! Ako na ang driver!'],
  carabao: ['me', 'Takbo, kalabaw, takbo!', 'Walang gasolina, damo lang!'],
  tank: ['me', 'Subukan n\'yo ngayon!', 'Sino\'ng huhuli sa akin ngayon?'],
  eject: ['me', 'Aray ko po!', 'Balik sa motor!'],
  nuke: ['me', 'Pasensya na, kapitbahay!', 'Ay, napalakas!'],
  boss: ['me', 'Ang laki naman niyan!', 'Hala, nagsumbong sa kuya!'],
  bossdown: ['me', 'Tumba! Sino pa?', 'Pang-junk shop ka na!'],
  over: ['me', 'Nay, sorry po...', 'Hindi ko po kasalanan!', 'May nakakita ba?'],
  stage: ['police', 'Hoy! Itabi mo \'yan!', 'Lisensya at rehistro!', 'Tigil! Isa kang kamote!'],
  windup: ['police', 'Huli ka ngayon!', 'Dito ka na lang!'],
  star: ['police', 'Nasaan ang helmet mo?!', 'Tumawag kayo ng backup!', 'Naka-tsinelas lang \'yan, hindi n\'yo mahuli?!'],
  busted: ['police', 'Boss, lisensya nga.', 'Sa presinto ka na magpaliwanag.'],
  bossact: ['police', 'Akin ang kalsadang ito!', 'Tikman mo \'to!'],
  bonk: ['tita', 'Ay, susmaryosep!', 'Ang bagong rebond ko!', 'Aray! Ang likod ko!'],
  pass: ['tita', 'Dahan-dahan ka, anak!', 'Isusumbong kita sa nanay mo!', 'Kamote ka talaga!', 'Kumain ka na ba?', 'Kaya ka walang girlfriend!'],
};
const ALWAYS = new Set(['start', 'steal', 'carabao', 'tank', 'boss', 'bossdown', 'over', 'busted']); // the others only now and then
const WHO = { me: ['Kamote', 1.05, 1.15], police: ['Pulis', 0.55, 1.1], tita: ['Tita', 1.75, 1.2] };

export class Voice {
  constructor(root, sound) {
    this.root = root; this.sound = sound; this.on = true;
    this.bag = {}; this.rest = 0; this.left = 0;
    this.find = () => {
      const all = window.speechSynthesis?.getVoices() || [], by = (l) => all.find((v) => v.lang.toLowerCase().startsWith(l));
      this.best = by('fil') || by('tl') || by('id') || by('ms') || by('es'); // the last ones read Filipino letter by letter, close enough
    };
    this.find();
    window.speechSynthesis?.addEventListener?.('voiceschanged', this.find);
  }
  // Never the same line twice in a row: all of them come round first
  line(key) {
    const all = LINES[key].slice(1), bag = (this.bag[key] ||= []);
    if (!bag.length) { bag.push(...all.sort(() => Math.random() - 0.5)); if (bag.length > 1 && bag[0] === this.said) bag.push(bag.shift()); }
    return (this.said = bag.shift());
  }
  say(key, at) {
    const must = ALWAYS.has(key);
    if (!this.on || (!must && (this.rest > 0 || Math.random() < 0.45))) return;
    const who = LINES[key][0], [name, pitch, rate] = WHO[who], text = this.line(key);
    this.at = at; this.left = 1.5 + text.length * 0.035; this.rest = this.left + 4 + Math.random() * 3;
    this.root.className = `on ${who}`;
    this.root.replaceChildren(Object.assign(document.createElement('small'), { textContent: name }), text);
    if (this.sound.muted) return;
    const S = window.speechSynthesis;
    if (this.best && S) {
      S.cancel();
      const u = new SpeechSynthesisUtterance(text);
      Object.assign(u, { voice: this.best, lang: this.best.lang, pitch, rate, volume: 1 });
      S.speak(u);
    } else this.sound.mumble(pitch, Math.min(9, Math.ceil(text.length / 4)));
  }
  hear(e, sim) {
    const p = sim.p, cop = () => sim.cops.reduce((a, c) => (c.d > p.d - 3 && (!a || c.d < a.d) ? c : a), null);
    if (e.type === 'kick' && !e.hit) return;
    if (e.type === 'steal') this.say(LINES[e.kind] ? e.kind : 'steal', p);
    else if (e.type === 'over') this.say(e.why === 'busted' ? 'busted' : 'over', p);
    else if (e.type === 'bonk') this.say('bonk', { x: e.x, d: e.d });
    else if (e.type === 'bossact') this.say('bossact', sim.boss);
    else if (LINES[e.type] && e.type !== 'start' && e.type !== 'pass') this.say(e.type, LINES[e.type][0] === 'police' ? cop() : p);
  }
  update(dt, sim, view, playing) {
    if (playing) this.rest -= dt;
    if (playing && this.rest <= 0 && sim.stage) { // titas on the pavement
      const t = sim.peds.find((o) => !o.dead && o.d > sim.p.d + 8 && o.d < sim.p.d + 24);
      if (t) { this.say('pass', t); this.rest = Math.max(this.rest, 1.5); }
    }
    if (this.left <= 0) return;
    if ((this.left -= dt) <= 0) { this.root.className = ''; return; }
    const at = this.at && this.at.d > sim.p.d - 2 ? view.toScreen(this.at.x, this.at.d, (this.at.y || 0) + 2.7) : null, w = this.root.offsetWidth / 2 + 8;
    const x = at?.ok ? at.x : stage.W / 2, y = at?.ok ? at.y : stage.H * 0.72;
    this.root.style.transform = `translate(${Math.min(stage.W - w, Math.max(w, x)) | 0}px, ${Math.min(stage.H * 0.74, Math.max(stage.H * 0.36, y)) | 0}px) translate(-50%, -100%)`;
  }
  quiet() { this.left = 0; this.root.className = ''; window.speechSynthesis?.cancel(); }
}
