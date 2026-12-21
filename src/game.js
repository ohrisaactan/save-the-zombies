'use strict';
/* Save the Baby Zombies! game code. Look and layout follow design/DESIGN.md. */
/* ================= helpers ================= */
const S = 40, NS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s);
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('stz:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('stz:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};
const ART = window.ART;
const BOLT = 'M2.5,-8 L-5,1.5 L-0.5,1.5 L-2.5,8 L5,-1.5 L0.5,-1.5 Z';
// one bolt size for 1 and 2 (bolt height = 0.48 x tile size); 3 to 6 are a little smaller so they fit
const PIP_LAYOUT = {
  1: { s: 1.2, p: [[0, 0]] },
  2: { s: 1.2, p: [[-7.5, -7], [7.5, 7]] },
  3: { s: 1.0, p: [[-11, -9.5], [0, 0], [11, 9.5]] },
  4: { s: 1.0, p: [[-8.5, -9.5], [8.5, -9.5], [-8.5, 9.5], [8.5, 9.5]] },
  5: { s: .9, p: [[-10.5, -11], [10.5, -11], [0, 0], [-10.5, 11], [10.5, 11]] },
  6: { s: .8, p: [[-8.5, -13.5], [8.5, -13.5], [-8.5, 0], [8.5, 0], [-8.5, 13.5], [8.5, 13.5]] },
};
// UI icons, drawn in the style of Tabler Icons (MIT licence, see src/assets/TABLER-LICENSE.txt)
const ICONS = {
  restart: '<path d="M19.95 11a8 8 0 1 0 -.5 4m.5 5v-5h-5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  star: '<path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"/>',
  undo: '<path d="M9 14l-4 -4l4 -4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>',
  bulb: '<path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7"/><path class="glass" d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3"/><path d="M9.7 17h4.6"/>',
  x: '<path d="M18 6l-12 12M6 6l12 12"/>',
  maybe: '<g stroke-width="3"><path d="M5 19l1-4.4L15.6 5a2.2 2.2 0 0 1 3.2 3.2L9.4 18z"/><path d="M13.6 7l3.2 3.2"/></g>', // the Maybe switch: a pencil (yellow fences are pencil notes for a guess); the designer tried solid ones and kept this (2026-12-21)
  // the X switch: one big X (no fence here), as thick as the pencil and heavier than the close cross
  nofence: '<path d="M6 6l12 12M18 6l-12 12" stroke-width="3"/>', // as thick as the pencil (designer, 2026-12-21)
  next: '<path d="M9 6l6 6l-6 6"/>',
  // the Fence switch: a lightning bolt (fences carry the power), a chunky outline as thick as the pencil and X so the
  // space inside shows; it fills in solid while Fence is the chosen mode (designer, 2026-12-21; see #mode in style.css)
  fence: '<path d="M14.5 2L4.5 13.5H11L9.5 22L19.5 10H13Z" stroke-width="3"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  question: '<path d="M8 8a3.5 3 0 0 1 3.5 -3h1a3.5 3 0 0 1 3.5 3a3 3 0 0 1 -2 3a3 4 0 0 0 -2 4"/><path d="M12 19v.01"/>',
  settings: '<path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>',
  volume: '<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>',
  music: '<path d="M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M9 17v-13h10v13"/><path d="M9 8h10"/>',
  clock: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 7v5l3 3"/>',
  hand: '<path d="M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5"/><path d="M11 11.5v-2a1.5 1.5 0 0 1 3 0v2.5"/><path d="M14 10.5a1.5 1.5 0 0 1 3 0v1.5"/><path d="M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7l-.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47"/><path d="M5 3l-1 -1"/><path d="M4 7h-1"/><path d="M14 3l1 -1"/><path d="M15 6h1"/>',
  history: '<path d="M12 8l0 4l2 2"/><path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5"/>',
  lock: '<path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z"/><path d="M8 11v-4a4 4 0 1 1 8 0v4"/>',
  alert: '<path d="M12 5.5v8"/><path d="M12 18v.01"/>',
};
const icon = (name, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
const STAR = (() => { const p = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.9 : 10.6, a = Math.PI / 5 * k - Math.PI / 2; p.push((Math.cos(a) * r).toFixed(2) + ',' + (Math.sin(a) * r).toFixed(2)); } return 'M' + p.join('L') + 'Z'; })();
// a star, with a short shine mark that stays inside the yellow (it must never cross the outline)
const starSVG = on => '<svg class="star' + (on ? ' on' : '') + '" viewBox="-13 -13 26 26"><path d="' + STAR + '"/><path class="shine" d="M-4 -.4 L-2.6 -2"/></svg>';

/* ================= audio (synthesised, offline) ================= */
// A volume slider (0 to 1) as a gain, measured from its 50% start. Ears hear loudness in steps of decibels, so a slider
// that scales the sound straight (as it did until 2026-12-16) barely changes anything until it is nearly at the bottom
// (designer, 2026-12-16: "when I turn the sound down, it barely does anything"). This one is even all the way: from 50%
// down to 0 it falls 40 dB (25% is a quarter as loud to the ear), and 100% is still twice the strength of 50%, as before.
function sliderGain(v) {
  if (!(v > 0)) return 0;
  const db = v < .5 ? -80 * (.5 - v) : 12 * (v - .5);
  return Math.pow(10, db / 20);
}
const Sfx = (() => {
  // The sound effects lead and the music sits underneath (designer, 2026-12-10). volume: the Settings slider, 0 to 1,
  // starting at 50% (designer, 2026-12-10), with room above for players who want it louder.
  const SFX_MAX = 1.92;
  let ctx = null, master = null, out = null, enabled = store.get('sound', true), volume = store.get('sfxVol', .5), gestured = false;
  // LEVEL: each sound effect's own loudness, so they all sit together (designer, 2026-12-10: "about 60 to 70").
  // Measured on the 0-100 felt-loudness scale (the old win fanfare = 100), judged as they really play, so sounds that
  // come together or in fast runs are set by the total: win moments 70, the wrong / bolt / hint signals 62-66, the
  // constant ones lower (a fence 60, a fence with a walker step about 66, the win-screen tick run 50, Dr. Brainstein's
  // talking 52-55 for a whole line). "Make X louder or quieter" means changing X here.
  const LEVEL = {
    win: .514, boom: .565, star: .801, drop: 1.08, levelStart: .957,
    chime: 1.21, wrong: 1.15, buzz: 1.94, hint: 2.12, powerUp: 1.78, charged: 2.15, pop: 2.67, giggle: 3.26, whoosh: 2.19,
    fence: .93, erase: 1.68, x: 1.5, fizzle: 1.45,
    blab: 3.6, click: 5.63, turn: 6.4, step: 8, tick: 9.2,
  };
  // how strong everything plays on a phone or tablet (1 = as loud as on a computer). 2026-12-16: half (-6 dB) was still
  // "really, really loud" on the designer's Samsung, so a quarter (-12 dB)
  const PHONE_TRIM = .25;
  // A phone or tablet: its main pointer is a finger. (Not "no fine pointer at all": the designer's Samsung, in Edge, also
  // says it has a fine pointer, so until 2026-12-16 its quiet mode never came on. Touchscreen laptops still count as
  // computers, as their main pointer is the mouse or trackpad.)
  const TOUCH_ONLY = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  let quiet = TOUCH_ONLY, trim = null, soft = null;
  function setQuiet(on) { quiet = on; if (trim) { trim.gain.value = on ? PHONE_TRIM : 1; soft.gain.value = on ? -3 : 0; } }
  const NO_BAND = .69; // the level-start "ta-da" that stands in for the music when Music is off
  let lvl = 1; // the LEVEL of the sound being played
  const mark = () => { gestured = true; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, mark, { capture: true, passive: true }));
  function ensure(force) {
    if ((!enabled && !force) || !gestured) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = SFX_MAX * .5 * sliderGain(volume);
      // a safety limiter that everything (the music too) goes through, so loud moments never crackle
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -3; out.knee.value = 0; out.ratio.value = 20; out.attack.value = .002; out.release.value = .15;
      master.connect(out);
      // Phones and tablets (a finger, no mouse) play the same sounds noticeably louder (designer, 2026-12-16, Samsung):
      // the speaker is near the face, media volume is usually up for videos, and our bright beeps sit right where small
      // speakers are loudest. So on them everything (music too) comes out at PHONE_TRIM, with the sharpest
      // highs softened a little. PC is unchanged.
      // (The sound check, ?soundcheck, can switch this on and off to compare.)
      trim = ctx.createGain(); soft = ctx.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 3000;
      setQuiet(quiet);
      out.connect(soft); soft.connect(trim); trim.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, o) {
    o = o || {};
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * o.slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime((o.vol || 0.2) * lvl, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(bus || master); osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(dur, o) {
    o = o || {};
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0), len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.freq || 3000; f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.value = (o.vol || 0.1) * lvl;
    s.connect(f); f.connect(g); g.connect(bus || master); s.start(t);
  }
  // a sliding, wobbly note, like the doctor's theremin
  function wobble(freq, dur, o) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    osc.frequency.setValueAtTime(freq * .75, t); osc.frequency.exponentialRampToValueAtTime(freq, t + .12);
    lfo.frequency.value = 6; lg.gain.value = freq * .025; lfo.connect(lg); lg.connect(osc.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol * lvl, t + .04); g.gain.setValueAtTime(o.vol * lvl, t + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g); g.connect(bus || master); [osc, lfo].forEach(n => { n.start(t); n.stop(t + dur + .03); });
  }
  // a theremin glide from one note up (or down) to another, its vibrato growing as it arrives
  function swoop(f0, f1, dur, o) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur * .55);
    lfo.frequency.value = 6.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f1 * .022, t + dur * .7); lfo.connect(lg); lg.connect(osc.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol * lvl, t + .05); g.gain.setValueAtTime(o.vol * lvl, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g); g.connect(bus || master); [osc, lfo].forEach(n => { n.start(t); n.stop(t + dur + .03); });
  }
  // a tuba note: a buzzy low note through a soft filter that opens as it is blown, with a small scoop up into the pitch
  function brass(freq, dur, o) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(freq * .94, t); osc.frequency.exponentialRampToValueAtTime(freq, t + .05);
    f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(freq * 2, t); f.frequency.exponentialRampToValueAtTime(freq * 6.5, t + .06); f.frequency.exponentialRampToValueAtTime(freq * 3, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol * lvl, t + .03); g.gain.setValueAtTime(o.vol * lvl, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(f); f.connect(g); g.connect(bus || master); osc.start(t); osc.stop(t + dur + .03);
  }
  let bus = null; // while set, new sounds go through it instead (the level-start sound, so a tap can hush it)
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const api = {
    noteCount: SCALE.length,
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; store.set('sound', v); if (v) ensure(); },
    get volume() { return volume; },
    set volume(v) { volume = v; store.set('sfxVol', v); if (master) master.gain.setTargetAtTime(SFX_MAX * .5 * sliderGain(v), ctx.currentTime, .03); },
    get out() { return out; },
    // for the sound check: whether phone quiet mode is on, and the last node before the speaker
    get quiet() { return quiet; }, set quiet(v) { setQuiet(!!v); },
    get speaker() { return trim; }, touchOnly: TOUCH_ONLY, phoneTrim: PHONE_TRIM,
    unlock: ensure,
    context: () => ensure(true), // for the music, which has its own on/off button
    fence(n) { const f = 392 * Math.pow(2, SCALE[Math.max(0, Math.min(n, SCALE.length - 1))] / 12); tone(f, .17, { type: 'triangle', vol: .2 }); tone(f * 2, .09, { vol: .05 }); noise(.07, { vol: .05, freq: 5200, q: 2 }); },
    erase() { tone(330, .12, { type: 'triangle', vol: .13, slide: .6 }); },
    x() { tone(210, .07, { vol: .16 }); noise(.03, { vol: .05, freq: 1500 }); },
    powerUp() { tone(110, .7, { type: 'sawtooth', vol: .045, slide: 4, attack: .05 }); tone(220, .7, { type: 'triangle', vol: .08, slide: 4, attack: .05 }); noise(.5, { vol: .05, freq: 6000, q: .7, at: .35 }); },
    charged() { tone(880, .25, { vol: .07 }); tone(1318.5, .45, { vol: .05, at: .06 }); },
    powerDown() { tone(440, .35, { type: 'triangle', vol: .08, slide: .25 }); },
    fizzle() { [0, .12, .26].forEach(t => noise(.07, { vol: .08, freq: 3500, at: t })); tone(260, .45, { type: 'square', vol: .03, slide: .4 }); },
    chime() { tone(1318.5, .4, { vol: .11 }); tone(1975.5, .5, { vol: .07, at: .07 }); },
    wrong() { tone(233, .22, { type: 'square', vol: .06 }); tone(175, .5, { type: 'square', vol: .06, at: .26, slide: .85 }); tone(117, .5, { type: 'triangle', vol: .1, at: .26 }); },
    buzz() { tone(110, .2, { type: 'sawtooth', vol: .07 }); tone(117, .2, { type: 'square', vol: .035 }); },
    step() { tone(620, .035, { vol: .025 }); },
    clunk() { tone(150, .2, { type: 'triangle', vol: .2, slide: .47 }); noise(.05, { vol: .05, freq: 900, q: 1.2 }); }, // tapping an old fence
    // a gear: it lifts, ratchets round and drops back; knock: its iron knocks a fence off
    knock() { noise(.08, { vol: .1, freq: 2600, q: .9 }); tone(520, .22, { type: 'triangle', vol: .1, slide: .4 }); },
    spinLift() { tone(330, .12, { type: 'triangle', vol: .14, slide: 1.58 }); },
    whirr() { [0, .035, .07].forEach(t => tone(1400, .025, { type: 'square', vol: .03, slide: .79, at: t })); },
    spinClunk() { tone(160, .16, { vol: .3, slide: .44 }); tone(1200, .06, { type: 'square', vol: .04, slide: .42 }); },
    giggle() { [0, .09, .18, .27, .36].forEach((t, i) => tone(950 + i * 110, .08, { vol: .07, at: t, slide: 1.35 })); },
    laugh() { [0, .2, .4].forEach((t, i) => { tone(230 - i * 22, .17, { type: 'square', vol: .045, at: t, slide: .7 }); tone(345 - i * 30, .17, { type: 'triangle', vol: .05, at: t, slide: .75 }); }); },
    // the victory fanfare: a quick run up, then a big held chord with a cymbal
    win() {
      [[392, 0], [523.25, .1], [659.25, .2], [783.99, .3]].forEach(([f, t]) => { tone(f, .14, { type: 'triangle', vol: .15, at: t }); tone(f / 2, .14, { type: 'square', vol: .025, at: t }); });
      [523.25, 659.25, 783.99, 1046.5].forEach(f => { tone(f, 1.1, { type: 'triangle', vol: .11, at: .42 }); tone(f * 1.003, 1.1, { type: 'sawtooth', vol: .012, at: .42 }); });
      tone(130.8, .9, { type: 'triangle', vol: .16, at: .42 });
      noise(1.1, { vol: .05, freq: 8000, q: .5, at: .42 });
      [1568, 2093, 2637].forEach((f, i) => tone(f, .35, { vol: .04, at: .6 + i * .09 }));
    },
    // robots get zapped by the finished fence
    zap() { [0, .05, .11, .18].forEach(t => noise(.05, { vol: .09, freq: 4200 + Math.random() * 2000, q: 3, at: t })); tone(900, .3, { type: 'square', vol: .035, slide: .2 }); },
    // the big flash when the whole fence lights up
    boom() { tone(80, .5, { type: 'sine', vol: .25, slide: .5 }); noise(.45, { vol: .09, freq: 900, q: .6 }); noise(.7, { vol: .04, freq: 7000, q: .5, at: .05 }); },
    // confetti popping out
    pop() { noise(.09, { vol: .12, freq: 2200, q: .8 }); tone(520, .1, { vol: .06, slide: 2.2 }); [.12, .2, .27, .35].forEach(t => noise(.04, { vol: .03, freq: 6000 + Math.random() * 3000, q: 4, at: t })); },
    hint() { tone(740, .12, { vol: .09 }); tone(988, .2, { vol: .07, at: .08 }); },
    click() { tone(540, .04, { vol: .05 }); },
    turn() { tone(480, .05, { vol: .03, slide: 1.4 }); },
    // Dr. Brainstein: a whoosh as he zooms up, and a short high gibberish blip for every letter or two
    whoosh() { noise(.2, { vol: .09, freq: 1100, q: .8 }); tone(170, .22, { type: 'triangle', vol: .065, slide: 3.2 }); },
    // per: milliseconds per letter. Fast talk overlaps the blips, so each one is softer and a whole line stays as loud
    blab(per) { tone(620 + Math.random() * 520, .06, { type: 'square', vol: .05 * Math.sqrt(Math.min(34, per || 34) / 34), slide: .8 + Math.random() * .6 }); },
    drop() { tone(150, .2, { vol: .16, slide: .45 }); noise(.12, { vol: .05, freq: 500, q: .7, at: .16 }); },
    // each earned star lands with a thump and a higher ding than the last
    star(i) { const f = [783.99, 987.77, 1318.5][i] || 1318.5; tone(f, .45, { type: 'triangle', vol: .15 }); tone(f * 2, .3, { vol: .05, at: .02 }); tone(f * 1.5, .5, { vol: .035, at: .07 }); tone(110, .16, { vol: .18, slide: .5 }); noise(.25, { vol: .035, freq: 9000, q: 1, at: .04 }); },
    // the stats ticking up
    tick() { tone(1400, .025, { vol: .02 }); },
    // A level begins: the sounds of the level-start "lens" transition (see Intro), one bar long, each on a beat of the
    // level music's own tempo (b = seconds per beat), starting `lead` seconds from now. With band, the music plays the
    // last bar of the level tune under it (a B7 turnaround), which runs straight on into bar 1; without the music, a
    // little tuba walk-up and a "ta-da" stand in for it. Returns hush(), which fades them out
    // when the player taps to skip.
    levelStart(b, lead, band) {
      const c = ensure(); if (!c) return () => {};
      const bb = c.createGain(); bb.connect(master); bus = bb;
      const B = x => lead + x * b;
      try {
        // beat 1: the screen clears away, piece by piece: a soft swoosh
        noise(b * 1.2, { vol: .04, freq: 900, q: .7, at: B(.1) });
        // late in beat 2 the circle closes in: a theremin gliding down (with or without the music: the designer likes it)
        swoop(987.77, 246.94, b * .8, { vol: .045, at: B(1.2) });
        // beat 3: the circle shuts with a soft thunk, and "Level 8" bounces in with a chiptune blip
        tone(82.41, .2, { vol: .17, slide: .65, at: B(2) }); noise(.05, { vol: .08, freq: 900, q: 1.2, at: B(2) });
        tone(1479.98, .07, { type: 'square', vol: .03, at: B(2.03) });
        // straight away the circle opens out like a camera lens: a quick chiptune run up the B7 chord and a shimmer
        [493.88, 622.25, 739.99, 880, 987.77, 1244.51].forEach((f, i) => tone(f, .07, { type: 'square', vol: .022, at: B(2.12 + i * .1) }));
        noise(b * .8, { vol: .03, freq: 7000, q: .5, at: B(2.12) });
        // the light reaches the characters: a little boing, then the robots' beep-boop
        tone(247, b * .35, { type: 'triangle', vol: .075, slide: 2.4, at: B(2.5) });
        tone(987.77, .06, { type: 'square', vol: .03, at: B(2.75) }); tone(739.99, .09, { type: 'square', vol: .03, at: B(3) });
        // the label flies home: a sparkle that resolves onto E as the tune's beat one lands
        [[1244.51, 3.5], [1479.98, 3.75], [1318.5, 4]].forEach(([f, x]) => tone(f, .22, { vol: .03, at: B(x) }));
        if (!band) { // no music: a bright bounce up the E major chord, then a happy "ta-da" (designer, 2026-12-10: the
          // old low tuba walk-up sounded like losing)
          lvl *= NO_BAND;
          [[246.94, 0], [329.63, .5], [415.3, 1], [493.88, 1.5]].forEach(([f, x]) => tone(f, b * .45, { type: 'triangle', vol: .1, at: B(x) }));
          [659.25, 830.61, 987.77].forEach((f, i) => tone(f, b * 1.5, { type: 'triangle', vol: .09, at: B(4 + i * .04) }));
          tone(1318.5, b * 1.2, { vol: .035, at: B(4.08) }); brass(164.81, b * .6, { vol: .14, at: B(4) });
          noise(b * .9, { vol: .03, freq: 8000, q: .6, at: B(4) });
        }
      } finally { bus = null; }
      return () => {
        const now = c.currentTime;
        bb.gain.cancelScheduledValues(now); bb.gain.setValueAtTime(bb.gain.value, now); bb.gain.linearRampToValueAtTime(0, now + .12);
        setTimeout(() => bb.disconnect(), 400);
      };
    },
  };
  // every sound in LEVEL plays at its own loudness
  Object.keys(LEVEL).forEach(k => {
    const play = api[k];
    api[k] = function () { const was = lvl; lvl = LEVEL[k]; try { return play.apply(this, arguments); } finally { lvl = was; } };
  });
  return api;
})();

/* ================= music (synthesised, offline) =================
   "Brainstein's Bubbling Beakers", the Mad-Scientist Lab track the designer picked (the other candidates are in
   music/Music_Preview.html). E minor, 108 bpm, 24 bars (about 53 s): a sneaky tuba bass with clarinet tiptoes,
   bubbling beakers, a wobbly theremin tune and a little chiptune robot. A look-ahead scheduler plays the note list
   over and over, each pass exactly one loop after the last, so it never clicks or jumps. The boss version (every
   10th level and the bonus lair) is a touch faster with a low hum and a ticking clock. The home page plays
   "Monster Parade" (the designer's pick, 2026-12-10, at 120 bpm): a bouncy spooky march with the same tuba and
   clarinet, plus a celesta tune and brushes. When a level starts, the home music fades, the level-start animation
   plays, and the level version comes in. It shares the sound effects' AudioContext, starts on the first tap when
   Music is on, stays at one steady level (the designer disliked it dipping under the sound effects) and pauses while the page is hidden. */
const Music = (() => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // MUSIC_MAX: the whole music at the slider's top. It sits under the sound effects (designer, 2026-12-10: the music was
  // drowning out the effects and Dr. Brainstein's voice). The slider starts at 50%, where the music measures about 25-28,
  // steady and soft under the effects' 60-70 (designer, 2026-12-10: "closer to 30, or even below", and no dipping).
  const MUSIC_MAX = .34, SONG_LEVEL = .27, LOOKAHEAD = 1.2;
  let volume = store.get('musicVol', .5), volG = null;
  // the drum sounds, made once into small buffers
  function finish(o, sr, attack) {
    if (attack) { const n = Math.min(o.length, Math.floor(attack * sr * 6)); for (let i = 0; i < n; i++) o[i] *= 1 - Math.exp(-i / (attack * sr)); }
    const fade = Math.min(o.length, Math.floor(sr * .06)); for (let i = 0; i < fade; i++) o[o.length - 1 - i] *= i / fade;
    let pk = 0; for (let i = 0; i < o.length; i++) pk = Math.max(pk, Math.abs(o[i]));
    if (pk > 0) for (let i = 0; i < o.length; i++) o[i] /= pk;
    return o;
  }
  const DRUM = {
    kick(sr) { const n = Math.floor(sr * .5), o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (48 + 75 * Math.exp(-t / .035)) / sr; o[i] = Math.sin(ph) * Math.exp(-t / .2); } return finish(o, sr, .001); },
    tock(sr) { const n = Math.floor(sr * .25), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; o[i] = Math.sin(2 * Math.PI * 980 * t) * Math.exp(-t / .028) + .45 * Math.sin(2 * Math.PI * 1560 * t) * Math.exp(-t / .014); } return finish(o, sr, .0006); },
    hat(sr) { const n = Math.floor(sr * .1), o = new Float32Array(n), r = rng(7); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = r() * 2 - 1; lp += .6 * (x - lp); o[i] = (x - lp) * Math.exp(-t / .02); } return finish(o, sr, .0005); },
    brush(sr) { const n = Math.floor(sr * .35), o = new Float32Array(n), r = rng(9); let lp = 0, lp2 = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += .35 * ((r() * 2 - 1) - lp); lp2 += .03 * (lp - lp2); o[i] = (lp - lp2) * (1 - Math.exp(-t / .018)) * Math.exp(-t / .09); } return finish(o, sr); },
    tamb(sr) { const n = Math.floor(sr * .22), o = new Float32Array(n), r = rng(13), fq = [5400, 6700, 8100, 9600]; let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, nz = r() * 2 - 1; let x = 0; for (const q of fq) x += Math.sin(2 * Math.PI * q * t + q); lp += .5 * (nz - lp); o[i] = (x * .15 + (nz - lp) * .8) * Math.exp(-t / .06) * (1 - Math.exp(-t / .002)); } return finish(o, sr); },
  };
  // bells: a few sine partials, each with its own decay (made once per note)
  function additive(f, sr, len, partials, attack, click) {
    const n = Math.floor(sr * len), out = new Float32Array(n);
    for (const [ratio, amp, tau] of partials) {
      const fr = f * ratio; if (fr > sr * .45) continue;
      const w = 2 * Math.PI * fr / sr, cw = Math.cos(w), sw = Math.sin(w), k = Math.exp(-1 / (sr * tau));
      let si = 0, co = 1, e = amp;
      for (let i = 0; i < n && e > 1e-5; i++) { out[i] += e * si; const ns = si * cw + co * sw; co = co * cw - si * sw; si = ns; e *= k; }
    }
    if (click) { const r = rng(Math.round(f)); let lp = 0; const m = Math.floor(sr * .01); for (let i = 0; i < m; i++) { lp += .5 * ((r() * 2 - 1) - lp); out[i] += click * lp * Math.exp(-i / (sr * .0025)); } }
    return finish(out, sr, attack);
  }
  const TONED = {
    celesta: (f, sr) => { const t = 1.1 * Math.pow(523 / f, .35); return additive(f, sr, 2.6, [[1, 1, t], [2, .26, t * .3], [3, .06, t * .12], [4.16, .035, .03]], .0015, .05); },
    glock: (f, sr) => { const t = 1.5 * Math.pow(1047 / f, .3); return additive(f, sr, 2.6, [[1, 1, t], [2.76, .3, t * .25], [5.4, .11, t * .09], [8.93, .05, .04]], .0008, .04); },
  };
  // instruments: level and reverb amount
  const INST = {
    kick: { drum: 1, gain: .5, rev: 0 }, tock: { drum: 1, gain: .2, rev: .2 }, hat: { drum: 1, gain: .09, rev: .05 },
    theremin: { gain: .17, rev: .45 }, chip: { gain: .07, rev: .2 }, bubble: { gain: .07, rev: .35 }, drone: { gain: .1, rev: .25 },
    reed: { gain: .13, rev: .3 }, tuba: { gain: .34, rev: .08 },
    brush: { drum: 1, gain: .25, rev: .15 }, tamb: { drum: 1, gain: .35, rev: .15 },
    celesta: { gen: 1, gain: .42, rev: .4 }, glock: { gen: 1, gain: .2, rev: .45 }, flute: { gain: .3, rev: .4 }, choir: { gain: .045, rev: .55 },
  };
  // the song, as a list of notes in seconds (built once for each version)
  function build(mode) { // 'level' or 'boss'
    const boss = mode === 'boss';
    const bpm = 108 * (boss ? 1.06 : 1), spb = 60 / bpm, bars = 24, ev = [], r = rng(303), roots = [];
    const add = (beat, i, note, dur, v = 1, p = 0, tight) => {
      const jit = tight ? 0 : (r() - .5) * .012;
      ev.push({ t: Math.max(0, beat * spb + jit), i, m: typeof note === 'number' ? note : midi(note), d: Math.max(.02, dur * spb), v: v * (tight ? 1 : .9 + r() * .2), p });
    };
    const chord = (beat, i, notes, dur, v, spread) => notes.forEach((n, k) => add(beat, i, n, dur, v, notes.length > 1 ? -spread + 2 * spread * k / (notes.length - 1) : 0));
    // one string per bar, tokens NOTE:eighths (r = rest)
    const mel = (list, bar, i, o = {}) => list.forEach((str, k) => {
      let b = (bar + k) * 4;
      for (const tok of str.split(' ')) { const [n, d] = tok.split(':'), beats = +d / 2; if (n !== 'r') add(b + (o.delay || 0), i, midi(n) + 12 * (o.oct || 0), beats * (o.legato || .92), o.v ?? 1, o.p || 0); b += beats; }
    });
    const T = { Em: ['G3', 'B3', 'E4'], C: ['G3', 'C4', 'E4'], B7: ['F#3', 'A3', 'D#4'], Am: ['A3', 'C4', 'E4'], G: ['G3', 'B3', 'D4'], D: ['F#3', 'A3', 'D4'] };
    const bassA = ['E2 B2 E2 G2', 'E2 B2 G2 Bb2', 'C2 G2 C3 G2', 'B1 D#2 F#2 A2', 'E2 B2 E2 G2', 'E2 B2 G2 Bb2', 'A1 E2 C2 G2', 'B1 C2 C#2 D#2'];
    const bassB = ['G2 B2 D3 B2', 'D2 F#2 A2 F#2', 'E2 G2 B2 G2', 'B1 D#2 F#2 A2', 'C2 E2 G2 E2', 'G2 B2 D3 B2', 'A1 C2 E2 C2', 'B1 C2 C#2 D#2'];
    const chA = ['Em', 'Em', 'C', 'B7', 'Em', 'Em', 'Am C', 'B7'], chB = ['G', 'D', 'Em', 'B7', 'C', 'G', 'Am', 'B7'];
    const BUB = ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6'].map(midi);
    for (let bar = 0; bar < bars; bar++) {
      const inB = bar >= 8 && bar < 16, x = bar * 4, bl = (inB ? bassB : bassA)[bar % 8].split(' '), chs = (inB ? chB : chA)[bar % 8].split(' ');
      roots[bar] = midi(bl[0]);
      bl.forEach((n, k) => add(x + k, 'tuba', n, .45, k === 0 ? .95 : .78));
      [.5, 1.5, 2.5, 3.5].forEach((b, k) => { const t = T[chs[chs.length > 1 && b > 2 ? 1 : 0]]; chord(x + b, 'reed', k % 2 ? t.slice(1) : t.slice(0, 2), .3, .3, .35); });
      add(x, 'kick', 0, .5, .6); add(x + 2, 'kick', 0, .5, .5);
      add(x + 1, 'tock', -3, .1, .4, -.3); add(x + 3, 'tock', -8, .1, .4, -.3);
      for (let k = 0; k < 4; k++) add(x + k + .5, 'hat', 0, .1, .5, .3);
      for (let k = 0; k < (inB ? 5 : 3); k++) add(x + Math.floor(r() * 16) / 4, 'bubble', BUB[Math.floor(r() * BUB.length)], .1, .5 + r() * .5, r() * 1.2 - .6);
    }
    const MEL = [
      'B4:4 G4:2 E4:2', 'F#4:2 G4:2 A4:2 Bb4:2', 'B4:2 C5:2 E5:4', 'D#5:2 C5:2 B4:4',
      'B4:4 G4:2 E4:2', 'F#4:2 G4:2 E5:2 D5:2', 'C5:2 B4:1 A4:1 G4:2 E4:2', 'F#4:2 A4:2 D#4:2 B3:2',
    ];
    mel(MEL, 0, 'theremin', { legato: 1, p: .1 });
    mel([
      'G4:1 B4:1 D5:1 r:1 D5:1 E5:1 D5:1 B4:1', 'A4:1 F#4:1 D4:1 r:1 A4:2 r:2', 'E5:1 D5:1 B4:1 G4:1 E4:2 r:2', 'F#4:1 A4:1 B4:1 D#5:1 F#5:2 r:2',
      'E5:1 G5:1 E5:1 C5:1 r:1 G4:1 C5:2', 'B4:1 D5:1 B4:1 G4:1 D4:2 r:2', 'C5:1 E5:1 A5:1 E5:1 C5:1 A4:1 E4:2', 'B4:1 C#5:1 D#5:1 F5:1 G5:1 A5:1 B5:2',
    ], 8, 'chip', { legato: .55, p: -.2 });
    mel(MEL, 16, 'theremin', { legato: 1, p: .1 });
    mel(MEL, 16, 'chip', { oct: 1, legato: .3, v: .45, delay: .5, p: -.3 }); // the little robot copies the doctor, a beat behind
    if (boss) for (let bar = 0; bar < bars; bar++) {
      add(bar * 4, 'drone', roots[bar] - 12 * Math.floor((roots[bar] - 36) / 12), 4, .9, 0, true);
      for (let k = 0; k < 8; k++) add(bar * 4 + k * .5, 'hat', 0, .1, k % 2 ? .55 : .9, .35, true);
      if (bar % 4 === 3) [3, 3.5].forEach(b => add(bar * 4 + b, 'kick', -5, .3, .6, 0, true));
    }
    ev.sort((a, b) => a.t - b.t);
    return { events: ev, length: bars * 4 * spb, spb };
  }
  function builder(bpm, swing, seed, bpb = 4) {
    const ev = [], r = rng(seed), spb = 60 / bpm;
    const at = b => { const w = Math.floor(b + 1e-9), fr = b - w; return (w + (fr < .5 ? fr * swing / .5 : swing + (fr - .5) * (1 - swing) / .5)) * spb; };
    const add = (beat, i, note, dur, v = 1, p = 0) => { const t0 = at(beat), jit = (r() - .5) * .012; ev.push({ t: Math.max(0, t0 + jit), i, m: typeof note === 'number' ? note : midi(note), d: Math.max(.02, at(beat + dur) - t0), v: v * (.9 + r() * .2), p }); };
    const chord = (beat, i, notes, dur, v, spread = .3) => notes.forEach((n, k) => add(beat, i, n, dur, v, notes.length > 1 ? -spread + 2 * spread * k / (notes.length - 1) : 0));
    const mel = (list, bar, i, o = {}) => list.forEach((str, k) => {
      let b = (bar + k) * bpb;
      for (const tok of str.split(' ')) { const [n, d] = tok.split(':'), beats = +d / 2; if (n !== 'r' && (!o.minDur || +d >= o.minDur)) add(b + (o.delay || 0), i, midi(n) + 12 * (o.oct || 0), beats * (o.legato || .92), o.v ?? 1, o.p || 0); b += beats; }
    });
    return { add, chord, mel, done: (bars, level) => { ev.sort((a, b) => a.t - b.t); return { events: ev, length: bars * bpb * spb, spb, level }; } };
  }
  // the home page: "Monster Parade", a bouncy spooky march in D minor, 120 bpm (32 bars, about 64 s): tuba and clarinet
  // oom-pah, celesta tune, brushes and kick, a walking tuba and flute in the middle, ghostly "ooh" voices at the end
  function buildParade() {
    const { add, chord, mel, done } = builder(120, .58, 121);
    const CH = {
      Dm: { b: ['D2', 'A2'], s: ['A3', 'F4'], p: ['D4', 'F4', 'A4'] }, Gm: { b: ['G2', 'D2'], s: ['Bb3', 'D4'], p: ['D4', 'G4', 'Bb4'] },
      A7: { b: ['A2', 'E2'], s: ['G3', 'C#4'], p: ['C#4', 'E4', 'G4'] }, Bb: { b: ['Bb2', 'F2'], s: ['Bb3', 'D4'], p: ['D4', 'F4', 'Bb4'] },
      F: { b: ['F2', 'C2'], s: ['A3', 'C4'], p: ['C4', 'F4', 'A4'] }, C: { b: ['C2', 'G2'], s: ['G3', 'E4'], p: ['C4', 'E4', 'G4'] },
    };
    const A = ['Dm', 'Dm', 'Gm', 'A7', 'Dm', 'Bb', 'Gm A7', 'Dm'], B = ['F', 'C', 'Dm', 'A7', 'Bb', 'F', 'Gm A7', 'Dm A7'];
    const plan = [...A, ...A, ...B, ...A.slice(0, 7), 'Dm A7'];
    const WALK = ['F2 A2 C3 A2', 'C2 E2 G2 E2', 'D2 F2 A2 F2', 'A1 C#2 E2 G2', 'Bb1 D2 F2 D2', 'F2 A2 C3 A2', 'G2 Bb2 A2 E2', 'D2 F2 E2 C#2'];
    plan.forEach((spec, bar) => {
      const parts = spec.split(' ').map(n => CH[n]), [c1, c2] = parts, x = bar * 4, sec = Math.floor(bar / 8);
      if (sec === 2) WALK[bar - 16].split(' ').forEach((n, k) => add(x + k, 'tuba', n, .7, k ? .7 : .85));
      else {
        add(x, 'tuba', c1.b[0], .85, .9); add(x + 2, 'tuba', c2 ? c2.b[0] : c1.b[1], .85, .75);
        add(x + 3.5, 'tuba', midi(CH[plan[(bar + 1) % plan.length].split(' ')[0]].b[0]) - 1, .4, .6); // run-up into the next chord
      }
      add(x, 'kick', 0, .5, sec ? .6 : .45); add(x + 2, 'kick', 0, .5, sec ? .5 : .38);
      if (sec >= 2) { add(x + 1, 'tamb', 0, .3, .4, .3); add(x + 3, 'tamb', 0, .3, .4, .3); }
      const pv = sec === 0 ? .26 : .3;
      chord(x + 1, 'reed', c1.s, .45, pv); chord(x + 3, 'reed', (c2 || c1).s, .45, pv * .9);
      add(x + 1, 'brush', 0, .2, .7, .2); add(x + 3, 'brush', 0, .2, .7, .2); add(x + 3.5, 'brush', 0, .1, .32, .2);
      if (sec === 3) parts.forEach((c, k) => chord(x + k * 2, 'choir', c.p, (parts.length > 1 ? 2 : 4) - .15, 1, .4));
    });
    const MA = [
      'r:1 A4:1 D5:1 E5:1 F5:2 A5:2', 'G5:1 F5:1 E5:1 F5:1 D5:4', 'r:1 Bb4:1 D5:1 G5:1 Bb5:2 A5:2', 'G5:1 F5:1 E5:1 C#5:1 A4:4',
      'r:1 A4:1 D5:1 E5:1 F5:2 A5:2', 'D6:2 C6:1 Bb5:1 A5:2 F5:2', 'G5:1 Bb5:1 A5:1 G5:1 F5:1 E5:1 C#5:1 E5:1', 'D5:2 A4:1 D5:1 r:4',
    ];
    const MB = [
      'C5:1 F5:1 A5:1 C6:1 A5:2 F5:2', 'G5:1 E5:1 C5:1 E5:1 G5:4', 'F5:1 A5:1 D6:1 A5:1 F5:2 D5:2', 'E5:1 G5:1 C#6:1 A5:1 E5:4',
      'D5:1 F5:1 Bb5:2 A5:1 Bb5:1 C6:2', 'A5:2 F5:2 C5:4', 'Bb4:1 D5:1 G5:1 Bb5:1 A5:1 G5:1 F5:1 E5:1', 'D5:2 F5:1 E5:1 C#5:2 E5:2',
    ];
    mel(MA, 0, 'celesta', { p: -.1 });
    mel(MA, 8, 'reed', { v: 3, p: .1, legato: .97 });
    mel(MA, 8, 'glock', { minDur: 2, v: .45, p: .3 });
    mel(MB, 16, 'celesta', { p: -.1 });
    mel(MB, 16, 'flute', { oct: -1, v: .7, p: .2, legato: .97 });
    mel(MA, 24, 'celesta', { p: -.1 });
    mel(['F4:8', 'E4:4 F4:4', 'D4:8', 'C#4:4 E4:4', 'F4:8', 'F4:4 D4:4', 'Bb3:4 C#4:4', 'D4:4 E4:4'], 24, 'reed', { v: 1.6, p: .25, legato: 1 });
    ['E5', 'G5', 'Bb5', 'C#6'].forEach((n, k) => add(31 * 4 + 2 + k * .5, 'glock', n, .5, .45, .35));
    return done(32, .14);
  }
  const makeSong = key => (key === 'home' ? buildParade() : build(key));

  let ctx = null, input, conv, waves, drums, S = null, scene = 'home', levelBoss = false;
  const wanted = () => (scene === 'home' ? 'home' : levelBoss ? 'boss' : 'level');
  const songs = {}, bells = {};
  function bell(name, m) { const k = name + m; if (!bells[k]) { const d = TONED[name](hz(m), ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); bells[k] = b; } return bells[k]; }
  function setup(c) {
    if (ctx) return;
    ctx = c; const sr = ctx.sampleRate;
    input = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
    const vol = volG = ctx.createGain(); vol.gain.value = MUSIC_MAX * .5 * sliderGain(volume);
    input.connect(comp); comp.connect(vol); vol.connect(Sfx.out || ctx.destination);
    // a soft room
    conv = ctx.createConvolver();
    const len = Math.floor(sr * 2.4), ir = ctx.createBuffer(2, len, sr), pre = Math.floor(sr * .015);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch), r = rng(41 + ch); let lp = 0;
      for (let i = pre; i < len; i++) { const t = (i - pre) / sr, a = .08 + .7 * Math.exp(-t / .5); lp += a * ((r() * 2 - 1) - lp); d[i] = lp * Math.exp(-t / .38); }
    }
    conv.buffer = ir;
    const revOut = ctx.createGain(); revOut.gain.value = .5; conv.connect(revOut); revOut.connect(input);
    const wave = (n, im) => ctx.createPeriodicWave(new Float32Array(n), new Float32Array(im));
    const N = 14, pre2 = new Float32Array(N + 1); for (let n = 1; n <= N; n++) pre2[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * .25);
    waves = {
      pulse: ctx.createPeriodicWave(pre2, new Float32Array(N + 1)),
      theremin: wave(4, [0, 1, .18, .05]),
      reed: wave(10, [0, 1, .05, .36, .04, .16, .02, .07, .01, .03]),
      flute: wave(5, [0, 1, .22, .06, .02]),
      tuba: wave(7, [0, 1, .55, .28, .13, .06, .03]),
    };
    drums = {};
    for (const k in DRUM) { const d = DRUM[k](sr), b = ctx.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); drums[k] = b; }
  }
  function voiceOut(sess, I, p) {
    const g = ctx.createGain(); let tail = g;
    if (p && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = p; g.connect(pn); tail = pn; }
    tail.connect(sess.bus);
    if (I.rev) { const s = ctx.createGain(); s.gain.value = I.rev; tail.connect(s); s.connect(sess.rev); }
    return g;
  }
  function track(sess, node, stopAt) { sess.active.add(node); node.onended = () => sess.active.delete(node); node.stop(stopAt); }
  function playEvent(sess, e, t) {
    const I = INST[e.i], vol = I.gain * e.v, g = voiceOut(sess, I, e.p);
    if (I.drum || I.gen) {
      const src = ctx.createBufferSource(); src.buffer = I.drum ? drums[e.i] : bell(e.i, e.m); src.playbackRate.value = I.drum ? Math.pow(2, e.m / 12) : 1;
      src.connect(g); g.gain.value = vol; src.start(t); track(sess, src, t + src.buffer.duration / src.playbackRate.value);
      return;
    }
    const f = hz(e.m), o = ctx.createOscillator();
    if (e.i === 'theremin') {
      o.setPeriodicWave(waves.theremin); o.connect(g);
      const prev = sess.lastTher; // glide from the last note when they join up
      if (prev && t - prev.end < .06) { o.frequency.setValueAtTime(prev.f, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); } else o.frequency.setValueAtTime(f, t);
      sess.lastTher = { f, end: t + e.d };
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .013, t + Math.min(.45, e.d));
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .06);
      g.gain.setValueAtTime(vol, t + e.d); g.gain.linearRampToValueAtTime(0, t + e.d + .14);
      lfo.start(t); track(sess, lfo, t + e.d + .16); o.start(t); track(sess, o, t + e.d + .16);
    } else if (e.i === 'chip') {
      o.setPeriodicWave(waves.pulse); o.frequency.value = f; o.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004);
      g.gain.setTargetAtTime(vol * .45, t + .004, .05); g.gain.setTargetAtTime(0, t + e.d, .02);
      o.start(t); track(sess, o, t + e.d + .15);
    } else if (e.i === 'bubble') {
      o.frequency.setValueAtTime(f * .7, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + .08); o.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.setTargetAtTime(0, t + .012, .03);
      o.start(t); track(sess, o, t + .22);
    } else if (e.i === 'drone') {
      const o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 330; lp.Q.value = .8;
      o.type = o2.type = 'sawtooth'; o.frequency.value = o2.frequency.value = f; o.detune.value = 7; o2.detune.value = -7;
      o.connect(lp); o2.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 1.2);
      g.gain.setValueAtTime(vol, t + e.d); g.gain.linearRampToValueAtTime(0, t + e.d + 1.2);
      o.start(t); o2.start(t); track(sess, o, t + e.d + 1.3); track(sess, o2, t + e.d + 1.3);
    } else if (e.i === 'flute') {
      o.setPeriodicWave(waves.flute); o.frequency.setValueAtTime(f, t); o.connect(g);
      const end = t + e.d + .14;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .07); g.gain.setTargetAtTime(vol * .85, t + .07, .2);
      g.gain.setValueAtTime(vol * .85 + vol * .15 * Math.exp(-Math.max(0, e.d - .07) / .2), t + e.d); g.gain.linearRampToValueAtTime(0, end);
      if (e.d > .3) { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .22); lg.gain.linearRampToValueAtTime(f * .006, t + .6); lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); track(sess, lfo, end + .02); }
      o.start(t); track(sess, o, end + .02);
    } else if (e.i === 'choir') { // soft ghostly "ooh" voices
      const o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 2;
      o.type = o2.type = 'triangle'; o.frequency.value = o2.frequency.value = f; o.detune.value = 9; o2.detune.value = -9;
      o.connect(lp); o2.connect(lp); lp.connect(g);
      lfo.frequency.value = 4.6; lg.gain.value = f * .004; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      const end = t + e.d + .9;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .45);
      g.gain.setValueAtTime(vol, t + e.d); g.gain.linearRampToValueAtTime(0, end);
      [o, o2, lfo].forEach(n => { n.start(t); track(sess, n, end + .02); });
    } else { // reed (soft clarinet) or tuba
      const reed = e.i === 'reed', lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.Q.value = .5; lp.frequency.value = reed ? Math.min(4200, f * 6) : Math.min(1100, f * 4.5);
      o.connect(lp); lp.connect(g); o.setPeriodicWave(reed ? waves.reed : waves.tuba);
      if (reed) o.frequency.setValueAtTime(f, t); else { o.frequency.setValueAtTime(f * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); } // a little brassy scoop
      const atk = reed ? .025 : .035, end = t + e.d + (reed ? .07 : .09);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk);
      g.gain.setTargetAtTime(vol * .8, t + atk, .15);
      g.gain.setValueAtTime(vol * .8 + vol * .2 * Math.exp(-Math.max(0, e.d - atk) / .15), t + e.d);
      g.gain.linearRampToValueAtTime(0, end);
      o.start(t); track(sess, o, end + .02);
    }
  }
  function pump(sess) {
    const ev = sess.song.events, until = ctx.currentTime + LOOKAHEAD;
    while (true) {
      const e = ev[sess.idx], at = sess.start + sess.loop * sess.song.length + e.t;
      if (at > until) break;
      if (at >= ctx.currentTime - .03) playEvent(sess, e, Math.max(at, ctx.currentTime));
      if (++sess.idx >= ev.length) { sess.idx = 0; sess.loop++; }
    }
  }
  function stop(fade = .4) {
    if (!S) return;
    const sess = S, now = ctx.currentTime; S = null;
    clearInterval(sess.timer);
    [sess.bus.gain, sess.rev.gain].forEach(p => { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(0, now + fade); });
    setTimeout(() => { sess.active.forEach(n => { try { n.stop(); } catch (e) { /* already stopped */ } }); sess.bus.disconnect(); }, fade * 1000 + 150);
  }
  // delay: start a little later, fading in. lead: { at, beats }: start the song `beats` beats before its end, sounding
  // at AudioContext time `at` with no fade-in, so the level intro is the song's own last bar and bar 1 follows on the beat
  function play(delay = 0, lead = null) {
    stop(delay || lead ? .3 : .5);
    const key = wanted(), song = songs[key] || (songs[key] = makeSong(key));
    for (const e of song.events) if (INST[e.i].gen) bell(e.i, e.m); // make the bell notes before they are needed
    const bus = ctx.createGain(), rev = ctx.createGain(), now = ctx.currentTime, level = song.level || SONG_LEVEL;
    let t0 = now + .08 + delay, idx = 0;
    bus.connect(input); rev.connect(conv);
    bus.gain.setValueAtTime(0, now);
    if (lead) {
      const from = song.length - lead.beats * song.spb, at = Math.max(lead.at, now + .03);
      t0 = at - from; // where the song's time 0 would be, so its last bar lands at `at`
      while (idx < song.events.length && song.events[idx].t < from - .02) idx++;
      bus.gain.setValueAtTime(0, at - .02); bus.gain.linearRampToValueAtTime(level, at - .01);
    } else { bus.gain.setValueAtTime(0, Math.max(now, t0 - .05)); bus.gain.linearRampToValueAtTime(level, t0 + .3); }
    const sess = { key, song, bus, rev, active: new Set(), idx, loop: 0, start: t0, lastTher: null };
    S = sess; pump(sess);
    sess.timer = setInterval(() => { if (S === sess) pump(sess); }, 150);
  }
  // start, stop or switch version to match the Music button, the page and the level
  function sync() {
    const c = musicOn && !document.hidden ? Sfx.context() : null;
    if (!c) { stop(); return; }
    setup(c);
    if (!S || S.key !== wanted()) play();
  }
  // a tap or key press is what lets a browser (iPhone Safari especially) start sound
  ['click', 'touchend', 'keydown'].forEach(t => window.addEventListener(t, () => { if (!S && musicOn) sync(); }, { capture: true, passive: true }));
  // pause while the page is hidden (phone locked, another app), carry on from the same spot when it comes back
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running') ctx.suspend(); } else if (S) ctx.resume();
  });
  return {
    sync,
    // back to the home page and its menus: the calm version
    home() { if (scene === 'home') return; scene = 'home'; if (S) sync(); },
    // a level starts: its version (boss or not) comes in after the jingle, or carries on if it is already playing
    enterLevel(isBoss, delay) { scene = 'level'; levelBoss = !!isBoss; if (S && S.key !== wanted()) play(delay); },
    // seconds per beat of the level (or boss) version, for the level-start intro to keep time with
    beat: isBoss => 60 / (108 * (isBoss ? 1.06 : 1)),
    // the level-start intro: start the level (or boss) song afresh so its last bar (the turnaround) sounds at
    // AudioContext time `at` and bar 1 lands 4 beats later, even if that version is already playing
    leadIn(isBoss, at) { scene = 'level'; levelBoss = !!isBoss; if (S) play(0, { at, beats: 4 }); },
    get playing() { return !!S; },
    get volume() { return volume; },
    set volume(v) { volume = v; store.set('musicVol', v); if (volG) volG.gain.setTargetAtTime(MUSIC_MAX * .5 * sliderGain(v), ctx.currentTime, .05); },
    get song() { return S ? S.key : null; },
  };
})();
/* ================= game state ================= */
const LV = window.LEVELS;
let devMode = store.get('dev', false) || location.hash === '#dev';
let unlockAll = store.get('unlockAll', false);
let showNums = store.get('nums', false);
let musicOn = store.get('music', true); // the Music button: Brainstein's Bubbling Beakers (see Music)
const progress = store.get('progress', {});
const G = { idx: 0, mode: 'fence', showSol: false, fxToken: 0, loadToken: 0 };

// the bonus level appears once every regular level is complete (or with "Unlock all levels" / developer mode)
const bonusOpen = () => unlockAll || devMode || LV.filter(l => !l.bonus).every(l => progress[l.id] && progress[l.id].done);
// Save_the_Baby_Zombies.html#test plays only the draft levels (LEVELS.tests), labelled with their planned slot.
// #play=<level> plays one level sent by the level maker (Level_Maker.html), labelled "Your level".
const playLevel = (() => {
  if (!location.hash.startsWith('#play=')) return null;
  try { const L = JSON.parse(decodeURIComponent(location.hash.slice(6))); return L && L.cells && L.actors ? L : null; } catch (e) { return null; }
})();
const testList = playLevel ? [playLevel] : location.hash === '#test' && LV.tests && LV.tests.length ? LV.tests : null;
const testMode = !!testList;
const campaign = () => (testMode ? testList : LV.filter(l => !l.bonus || bonusOpen()));
const levelNum = (L, i) => (L.slot ? L.slot + ' (test)' : String(i + 1));
// leaves a level-maker playtest: closes this tab if the maker opened it, otherwise opens the maker here
function backToMaker() {
  try { if (window.opener && !window.opener.closed) { window.opener.focus(); window.close(); return; } } catch (e) { /* opener on another origin */ }
  location.href = 'Level_Maker.html';
}
const levelTitle = (L, i) => (L.bonus ? 'Bonus' : L.label || 'Level ' + levelNum(L, i));
function isUnlocked(i) {
  const list = campaign();
  if (unlockAll || devMode || testMode || i === 0) return true;
  if (list[i] && progress[list[i].id] && progress[list[i].id].done) return true; // finished levels stay open
  const prev = list[i - 1];
  return !!(prev && progress[prev.id] && progress[prev.id].done);
}
const staticOf = type => G.level.actors.filter(a => a.mode === 'static' && a.type === type).map(a => a.startCell);
const cellXY = c => ({ x: G.board.cells[c].x * S, y: G.board.cells[c].y * S });
const levelLabel = L => (L.bonus ? 'Bonus level' : L.label || 'Level ' + levelNum(L, campaign().indexOf(L)));

/* ================= play recording ================= */
// Every try at a level is recorded for play-testing: what the player did and when (fences, X marks, Undo, Restart,
// hints, closed fences that were wrong, menus, the win). It is kept in this browser (stz:playlog) and, when the game
// runs from the local server (tools/serve.js on localhost), also written to playtests/playlog.jsonl on this computer.
// On the live site, each try is also sent to the designer's Google Sheet (SHEET_URL, see PLAYDATA.md) when it ends
// or the page is hidden, unless the player switched "Share play data" off in Settings. What is sent is anonymous:
// a random player code made in this browser, an optional tester nickname from the link (?t=friend1), the kind of
// device, the sound/music switches and the try itself. Developer mode, level tests and "Play it" from the Level
// Maker are not recorded.
// Event codes: F/f fence placed/removed, X/x X mark placed/removed (with the edge), U undo, R restart, H hint,
// h free helping hand, W closed but wrong (why), T stuck tip shown, O/o a menu opened/closed.
// The web-app address of the Google Sheet that collects play data (empty = nothing is sent). See PLAYDATA.md.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzk-zKB4OWdoUxsrFpvvPANUCExsY1IXaY0KeTLEOn7KZTgURUbdeftykGtTc8eBQrOGg/exec';
let shareData = store.get('share', true);
const Rec = (() => {
  const toFile = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && location.protocol.startsWith('http');
  const sheetUrl = store.get('sheetUrl', '') || SHEET_URL; // stz:sheetUrl overrides it for testing
  const remote = () => !toFile && !!sheetUrl && shareData && !devMode && !testMode;
  const session = Date.now().toString(36);
  let cur = null, timer = 0, count = 0, errors = 0;
  const now = () => (cur ? Math.round(performance.now() - cur.t0) : 0);
  // who is playing, without knowing who: a random code kept in this browser, and the nickname from a tester link
  let player = store.get('player', '');
  if (!player) { player = Array.from({ length: 10 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); store.set('player', player); }
  const tag = (new URLSearchParams(location.search).get('t') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
  if (tag) store.set('tester', tag);
  // plays on itch.io (its games run from an itch.zone address) are marked in the tester column, unless a nickname is set
  const tester = () => store.get('tester', '') || (/(^|\.)itch\.(zone|io)$/.test(location.hostname) ? 'itch.io' : '');
  const device = () => {
    const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window, short = Math.min(screen.width, screen.height);
    const ua = navigator.userAgent, os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'other';
    return { device: !touch ? 'computer' : short < 600 ? 'phone' : 'tablet', os };
  };
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // one try in numbers (the same sums as tools/playreport.js)
  function sums(t) {
    const c = {}; t.ev.forEach(e => { c[e[1]] = (c[e[1]] || 0) + 1; });
    let last = 0, longest = 0, menu = false, menuAt = 0, menuMs = 0, firstMove = null;
    for (const [ms, code] of t.ev) {
      if (code === 'O') { if (!menu) { longest = Math.max(longest, ms - last); menuAt = ms; } menu = true; continue; }
      if (code === 'o') { if (menu) menuMs += ms - menuAt; menu = false; last = ms; continue; }
      if (!menu) longest = Math.max(longest, ms - last);
      last = ms;
      if (firstMove == null && 'FfXx'.includes(code)) firstMove = ms;
    }
    const s = ms => Math.round(ms / 1000);
    return {
      secs: t.secs != null ? t.secs : s((t.ms || 0) - menuMs), fences: c.F || 0, xs: c.X || 0, undos: c.U || 0, restarts: c.R || 0,
      helpHands: c.h || 0, wrong: c.W || 0, wrongWhy: t.ev.filter(e => e[1] === 'W').map(e => e[2]).join(' | ').slice(0, 300),
      tips: c.T || 0, firstMove: firstMove == null ? '' : s(firstMove), longestPause: s(longest),
    };
  }
  function post(data) {
    const body = JSON.stringify(data);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(sheetUrl, new Blob([body], { type: 'text/plain' }))) return;
      fetch(sheetUrl, { method: 'POST', mode: 'no-cors', body, keepalive: body.length < 60000 }).catch(() => {});
    } catch (e) { /* offline or blocked: this browser's copy has it */ }
  }
  function send(rec) {
    if (!remote()) return;
    post({
      kind: 'try', id: rec.id, player, tester: tester(), day: day(), ...device(),
      sound: Sfx.enabled ? 'on' : 'off', music: musicOn ? 'on' : 'off',
      level: rec.level, n: rec.n, name: rec.name || '', try: rec.try, result: rec.result, moves: rec.moves, hints: rec.hints,
      stars: rec.stars == null ? '' : rec.stars, ...sums(rec), events: JSON.stringify(rec.ev.slice(0, 3000)),
    });
  }
  // a game error (a bug) on a player's device: the first few per visit
  window.addEventListener('error', e => {
    if (!remote() || errors >= 5) return;
    errors++;
    post({ kind: 'error', id: session + '-err' + errors, player, tester: tester(), day: day(), ...device(),
      level: G.level ? G.level.id : '', n: G.level ? G.idx + 1 : '', result: String(e.message || 'error').slice(0, 200),
      where: ((e.filename || '').split('/').pop() + ':' + (e.lineno || '') + ':' + (e.colno || '')).slice(0, 100) });
  });
  function keep(rec) { // this browser's copy: the latest 400 tries
    const log = store.get('playlog', []), i = log.findIndex(x => x.id === rec.id);
    if (i >= 0) log[i] = rec; else log.push(rec);
    store.set('playlog', log.slice(-400));
  }
  function flush(leaving) {
    clearTimeout(timer); timer = 0;
    if (!cur || !cur.ev.length) return; // a level that was only looked at (behind the home screen, or skipped) is not a try
    cur.saved = new Date().toISOString(); cur.ms = now(); cur.moves = G.moves; cur.hints = G.hints;
    const rec = JSON.parse(JSON.stringify(cur)); delete rec.t0;
    keep(rec);
    if (leaving || rec.result !== 'playing') send(rec); // the sheet gets a try when it ends or the page is hidden
    if (!toFile) return;
    const body = JSON.stringify(rec);
    try {
      if (leaving && navigator.sendBeacon) navigator.sendBeacon('playlog', new Blob([body], { type: 'text/plain' }));
      else fetch('playlog', { method: 'POST', body, keepalive: body.length < 60000 }).catch(() => {});
    } catch (e) { /* no server: this browser's copy has it */ }
  }
  function start(L, i) {
    end('left');
    if (!L || testMode || devMode) return;
    cur = {
      id: session + '-' + (++count), session, level: L.id, n: i + 1, name: L.name, seen: L.seen || '', try: 0,
      started: new Date().toISOString(), t0: performance.now(), result: 'playing', ev: [],
    };
  }
  function ev(code, arg) {
    if (!cur) return;
    if (!cur.try) { // the first thing done on this level makes it a try: number it
      if (code === 'o') { cur.t0 = performance.now(); cur.started = new Date().toISOString(); } // a lesson or menu was open over the level: the try starts when it closes
      if (code === 'O' || code === 'o' || code === 'T') return; // menus and tips alone do not
      const tries = store.get('tries', {}); tries[cur.level] = (tries[cur.level] || 0) + 1; store.set('tries', tries); cur.try = tries[cur.level];
      cur.ev.push([now(), code].concat(arg === undefined ? [] : [arg])); flush(); return; // saved at once, so a new try shows up straight away
    }
    cur.ev.push(arg === undefined ? [now(), code] : [now(), code, arg]);
    if (!timer) timer = setTimeout(flush, 15000); // written every 15 s while playing, and at the end
  }
  function end(result, extra) {
    if (!cur) return;
    cur.result = result; cur.moves = G.moves; cur.hints = G.hints;
    Object.assign(cur, extra || {});
    flush(result === 'closed'); cur = null;
  }
  window.addEventListener('pagehide', () => { if (cur) { cur.result = 'closed'; flush(true); } });
  // phones often never fire pagehide when the game is swiped away, so a try is also saved when the page is hidden
  // (still "playing": if the player comes back, the same try is sent again later and replaces this row)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && cur) flush(true); });
  return { start, ev, end };
})();

/* ================= level loading ================= */
// Dr. Brainstein's line at the start of each level, in campaign order: he is chasing the baby zombies with his robots.
const TAUNTS = {
  T1: 'Robot! Catch that baby zombie! Mwahaha!',            // 1 Fence Them In
  T3: 'I’ll lock you in my lab, little zombie! Mwahaha!',             // 2 Power Up
  T4: 'Two of them? Grab them both! Mwahaha!',          // 3 No Power Here
  R1: 'More robots! Surround those babies! Mwahaha!',       // 4 First Rescue
  C1: 'You can’t run from me this time! Mwahaha!',          // 5 Mind the Corners
  L2: 'You’ve got nowhere to hide this time! Mwahaha!',       // 6 Zero Power
  L3: 'This time I’ll get you for sure! Mwahaha!',        // 7 Power Grid
  M1: 'A wandering one! What an easy catch! Mwahaha!',      // 8 Little Wanderer
  L4: 'My patrol bot never sleeps! Mwahaha!',      // 9 Patrol Panic
  M2: 'Robots, march! Find those zombies! Mwahaha!',        // 10 Robot Parade
  M3: 'Everybody out! Catch them ALL! Mwahaha!',            // 11 Rush Hour
  X61: 'You found my lair? You’ll never escape! Mwahaha!',  // bonus: Brainstein's Lair
};
function loadLevel(i) {
  const list = campaign();
  i = Math.max(0, Math.min(i, list.length - 1));
  const L = list[i];
  G.idx = i; G.level = L;
  hideModeTips(false);
  // The Fence / Maybe / X switch stays hidden until the first level with a crossed-out bolt, where X marks are taught:
  // new players were unsure whether to touch it (Reddit, 2026-12-21). Tapping still builds fences meanwhile.
  const firstZero = list.findIndex(l => l.cells.some(c => c.clue === 0));
  const early = firstZero > 0 && i < firstZero;
  $('#mode').classList.toggle('early', early);
  if (early && G.mode && G.mode !== 'fence') setMode('fence');
  G.board = Engine.levelBoard(L.cells, L.fixed, L.spinners); // a bolt tile's number counts only the fences the player builds
  G.fixed = new Set(Engine.fixedEdges(G.board, L.fixed)); // old fences: built from the start, never removed
  G.st = Engine.startState(G.board, L.fixed);
  // gears: G.rot holds each one's turn; G.iron the edges its iron is on now (built into G.st). The player builds the
  // gear tile's other sides; iron never counts for a bolt
  G.rot = G.board.spinners.map(sp => sp.start); G.spinQ = 0;
  Engine.spinState(G.board, G.st, G.rot); G.iron = Engine.ironSet(G.board, G.rot);
  G.actors = L.actors.map(a => { const s = Engine.moverStart(a); return { ...a, idx: s.idx, dir: s.dir, cell: a.startCell, anim: null }; });
  G.undo = []; G.moves = 0; G.turns = 0; G.hints = 0; G.solved = false; G.t0 = performance.now(); G.pausedAt = 0;
  goalTip(false);
  G.prevClue = null; G.prevOver = []; G.wasClosedKey = ''; G.tipIdx = 0; G.tipShown = false; G.hintTarget = null;
  G.fxToken++; G.loadToken++; // cancel effects and delayed win steps from a previous level
  lastInputAt = performance.now(); setNudge(false);
  const sol = Engine.solve(G.board, { zombies: staticOf('zombie'), robots: staticOf('robot'), fixed: [...G.fixed], limit: 2 });
  G.solInfo = sol;
  G.solSt = sol.count >= 1 ? Engine.edgesFromInside(G.board, sol.solutions[0].map(x => x === 1)) : null;
  G.solRot = sol.count >= 1 && sol.rots ? sol.rots[0] : null; // the gears' turns in the answer
  G.goalIron = G.solRot ? Engine.ironSet(G.board, G.solRot) : new Set(); // where their iron goes
  // targets for the third star
  const fences = G.solSt ? G.solSt.reduce((n, v, e) => n + (v === 1 && !G.goalIron.has(e) ? 1 : 0), 0) - G.fixed.size + G.board.spinners.reduce((n, sp) => n + spinTaps(sp.i), 0) : 20; // the fences the player builds, and taps on gears
  // time is generous: it only catches players who take far too long. A level can set its own (time, in seconds,
  // from tools/importlevels.js); the default is 1 minute plus 10 seconds per fence, rounded up to a half minute
  G.par = { moves: L.starMoves || Math.ceil(fences * 1.3) + (L.moving ? 6 : 2), // starMoves: set per level in tools/importlevels.js
    secs: L.time || Math.ceil((60 + fences * 10) / 30) * 30, hints: L.starHints || 0 }; // starHints: hints allowed for the hint star
  G.trace = null; G.fx = { knocks: [] };
  buildBoardSVG();
  refresh(true);
  $('#lvl').textContent = levelTitle(L, i);
  hideTip(); hushVillain();
  store.set('last', L.id);
  G.guide = null; G.guideStarted = false; G.guideEdges = null; G.guideAll = false;
  levelIntro(450);
  renderDev();
  Rec.start(L, i);
}
// Dr. Brainstein's taunt. On level 1, as soon as he has left, the hand guides the first two fences (see startGuide).
// Neither happens while a pop-up is open; closing the How to play pop-up runs this again.
function levelIntro(tauntMs) {
  const token = G.loadToken, L = G.level;
  setTimeout(() => {
    if (token !== G.loadToken) return;
    if (Intro.busy) { Intro.then(() => { if (token === G.loadToken) levelIntro(250); }); return; } // he waits for the level-start animation
    villainSay(L.taunt || TAUNTS[L.id] || 'You will never finish this one!', () => { if (token === G.loadToken) { startGuide(); startModeTips(); } });
  }, tauntMs);
}
// The first time the Fence / Maybe / X switch shows (level 6, after Dr. Brainstein has spoken), a bubble above it
// points at each button in turn with what it does; Next goes on, Got it ends it for good (designer, 2026-12-21:
// Reddit players were unsure what the buttons were, and the designer preferred this to names under them).
const MODE_TIPS = [
  ['#modeFence', '<b>Fence</b>: tap a side to build a fence. You’ve been using this one all along!'],
  ['#modeMaybe', '<b>Maybe</b>: not sure yet? Pencil in a yellow guess. Tap it with Fence later to make it real.'],
  ['#modeX', '<b>X mark</b>: mark a side that can’t have a fence, like the sides of a crossed-out bolt.'],
];
let modeTipAt = -1, modeTipSel = null; // which step is up (-1: none) and the button its arrow points at
function startModeTips() {
  if (modeTipAt >= 0 || store.get('modeTipsSeen', false) || $('#mode').classList.contains('early') || G.solved || overlayOpen()) return;
  showModeTip(0);
}
function showModeTip(k) {
  modeTipAt = k;
  const [sel, html] = MODE_TIPS[k];
  bubbleAt(sel, html, k < MODE_TIPS.length - 1 ? 'Next' : 'Got it', (k + 1) + '/' + MODE_TIPS.length);
}
// the bubble over the switch: its words, the button its arrow points at (that one glows), and a Next-style button
function bubbleAt(sel, html, btn, num) {
  modeTipSel = sel;
  document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('point', b.matches(sel)));
  $('#modeTipText').innerHTML = html;
  $('#modeTipNext').textContent = btn || ''; $('#modeTipNext').hidden = !btn;
  $('#modeTipNum').textContent = num || '';
  placeModeTip();
  $('#modeTip').classList.add('show');
}
// the bubble sits just above the switch, its little arrow under the button it is about
function placeModeTip() {
  if (modeTipAt < 0 || !modeTipSel) return;
  const box = $('#modeTip'), par = box.offsetParent.getBoundingClientRect(), m = $('#mode').getBoundingClientRect(), b = $(modeTipSel).getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), w = box.offsetWidth, cx = b.left + b.width / 2 - par.left;
  const left = Math.max(rem, Math.min(par.width - w - rem, cx - w / 2));
  box.style.bottom = (par.bottom - m.top + 1.4 * rem) + 'px';
  box.style.left = left + 'px';
  box.style.setProperty('--ax', (cx - left) + 'px');
}
function hideModeTips(done) {
  if (done) store.set('modeTipsSeen', true);
  if (xTry) { xTry = null; $('#modeX').classList.remove('nudge'); if (G.hintTarget && G.hintTarget.xTry) clearHint(); }
  if (modeTipAt < 0) return;
  modeTipAt = -1; modeTipSel = null;
  $('#modeTip').classList.remove('show');
  document.querySelectorAll('#mode button.point').forEach(b => b.classList.remove('point'));
}
// After Got it, the player tries the X once (designer, 2026-12-21): a hand taps the X mark button and the tip card
// asks them to tap it; once they do, the sides a crossed-out bolt shares with other tiles glow (on level 6 its right
// and bottom-right sides) with the hand on one, and marking any of them ends it. The switch stays on X so they can
// mark the other one; the tip card says how to get back to fences.
let xTry = null; // 'pick': waiting for X mark; 'mark': the sides glow
const xTrySides = () => { const z = G.board.cells.filter(c => c.clue === 0); return [...new Set(z.flatMap(c => c.edges))].filter(e => { const E = G.board.edges[e]; return E.c0 >= 0 && E.c1 >= 0 && !G.st[e] && !G.fixed.has(e); }); }; // inside sides only, not the board's outer edge
function startXTry() {
  if (G.solved || overlayOpen() || !xTrySides().length) return;
  xTry = 'pick';
  modeTipAt = MODE_TIPS.length; // one step past the tips
  if (G.mode === 'x') { xTryMark(); return; }
  $('#modeX').classList.add('nudge');
  setTip('<b>Try it!</b> Tap the <b>X mark</b> button.');
}
function xTryMark() {
  const sides = xTrySides();
  $('#modeX').classList.remove('nudge');
  modeTipAt = -1; modeTipSel = null; $('#modeTip').classList.remove('show');
  document.querySelectorAll('#mode button.point').forEach(b => b.classList.remove('point'));
  if (!sides.length || G.solved) { xTry = null; return; }
  xTry = 'mark';
  setTip('Now tap a side of the <b>crossed-out bolt</b> to mark it with an X.');
  pointAt({ e: sides[0], also: sides, v: 'x', free: true, keepMode: true, xTry: true, after: () => { xTry = null; setTip('<b>Nice!</b> No fence can go there. Tap the <b>bolt</b> button to build fences again.'); } });
}
// Level 1 only: the hand shows the fence between the zombie and the robot, and once that is built, the fence
// between the zombie and the bolt. Then all the fences still to build glow at once, with the hand on the bottom-right
// one (designer, 2026-12-21): any one of them stops the glow, and the player finds the rest (the Hint button still helps).
// It does not start if the player has already built a fence by themselves.
const isGuided = () => !!G.level && G.idx === 0 && !!G.level.tutorial && !G.level.slot; // the level 1 hand guide
function startGuide() {
  if (!isGuided() || G.guideStarted || G.solved || overlayOpen() || G.hintTarget) return;
  G.guideStarted = true;
  // already playing on their own (any fence, X, undo, or a flip of the switch): no guide, the Hint button nudge takes over
  if (G.moves > 0 || G.st.some(v => v) || G.mode !== 'fence') return;
  const z = G.actors.find(a => a.type === 'zombie'), r = G.actors.find(a => a.type === 'robot');
  const bolt = G.board.cells.find(c => c.clue != null && Engine.edgeBetween(G.board, c.i, z.cell) >= 0);
  G.guide = [Engine.edgeBetween(G.board, z.cell, r.cell), bolt ? Engine.edgeBetween(G.board, z.cell, bolt.i) : -1].filter(e => e >= 0);
  G.guideEdges = G.guide.slice();
  guideNext();
}
function guideNext() {
  if (!G.guide || G.solved) return;
  while (G.guide.length && G.st[G.guide[0]] === 1) G.guide.shift();
  if (!G.guide.length) {
    if (G.hintTarget && G.hintTarget.guide) return; // the hand is still on the last guided fence
    // both guided fences are down: the tip card tells them how to finish, and every fence still to build glows
    if (!G.guideAll && G.guideEdges && G.guideEdges.every(e => G.st[e] === 1) && !G.an.solved) {
      G.guideAll = true;
      setTip('<b>Nice!</b> Now join the sparks to close the fence around the baby.');
      const rest = G.solSt && G.mode === 'fence' ? G.solSt.map((v, e) => v === 1 && G.st[e] !== 1 && !G.fixed.has(e) ? e : -1).filter(e => e >= 0) : [];
      if (rest.length) {
        const mid = e => { const E = G.board.edges[e], A = G.board.verts[E.a], B = G.board.verts[E.b]; return { x: A.x + B.x, y: A.y + B.y }; };
        const pick = rest.reduce((a, b) => { const p = mid(a), q = mid(b); return q.y * 1.5 + q.x > p.y * 1.5 + p.x ? b : a; }); // the bottom-right one
        pointAt({ e: pick, also: rest, v: 'fence', free: true, guide: true });
        return;
      }
    }
    G.guide = null;
    return;
  }
  if (G.hintTarget) return;
  if (G.mode !== 'fence') { G.guide = null; return; } // they flipped to X: playing on their own, so the guide stops
  pointAt({ e: G.guide.shift(), v: 'fence', free: true, guide: true });
}

/* ================= drawing helpers (shared by the board and the How to play pictures) ================= */
function hexPtsAt(cx, cy, scale, dy) {
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const [x, y] = Engine.cornerOf(0, 0, k);
    pts.push(((cx + x * scale) * S).toFixed(1) + ',' + ((cy + y * scale) * S + (dy || 0)).toFixed(1));
  }
  return pts.join(' ');
}
const hexPts = (c, scale, dy) => hexPtsAt(c.x, c.y, scale, dy);
const tileClass = c => 'tile t' + ((((c.q - c.r) % 3) + 3) % 3);
function addDefs(svg, id, box) {
  const d = el('defs', {}, svg);
  const blur = el('filter', { id: id + 'blur', filterUnits: 'userSpaceOnUse', x: box[0] - 30, y: box[1] - 30, width: box[2] + 60, height: box[3] + 60 }, d);
  el('feGaussianBlur', { stdDeviation: 3.2 }, blur);
  const lit = el('radialGradient', { id: id + 'lit', cx: '50%', cy: '50%', r: '55%' }, d);
  el('stop', { offset: '0', 'stop-color': '#6CC6D2' }, lit); el('stop', { offset: '1', 'stop-color': '#3C8FA3' }, lit);
  const glow = el('radialGradient', { id: id + 'glow' }, d);
  el('stop', { offset: '0', 'stop-color': '#2BA8FF', 'stop-opacity': '.95' }, glow);
  el('stop', { offset: '.55', 'stop-color': '#2BA8FF', 'stop-opacity': '.45' }, glow);
  el('stop', { offset: '1', 'stop-color': '#2BA8FF', 'stop-opacity': '0' }, glow);
  // a robot that touched the solved fence: the electric flash, then burnt gray
  el('feColorMatrix', { type: 'matrix', values: '.45 0 0 0 .55  0 .45 0 0 .62  0 0 .45 0 .7  0 0 0 1 0' }, el('filter', { id: id + 'zapf' }, d));
  // burnt: gray at about 25% brightness for the light parts and pure black for the outlines (worked out in sRGB,
  // so the numbers mean what they look like)
  el('feColorMatrix', { type: 'matrix', values: '.068 .229 .023 0 -.02  .068 .229 .023 0 -.02  .07 .235 .025 0 -.01  0 0 0 1 0' },
    el('filter', { id: id + 'burnt', 'color-interpolation-filters': 'sRGB' }, d));
}
function drawTuft(parent, c) {
  const h = (c.q * 73856093 ^ c.r * 19349663) >>> 0;
  const x = c.x * S + ((h % 17) - 8), y = c.y * S + 13 + ((h >> 5) % 7);
  return el('path', { d: `M${x - 3.2} ${y + 2} q.8 -4 2.2 -5.4 M${x} ${y + 2} q0 -5.4 1 -7 M${x + 3.4} ${y + 2} q-.6 -3 -1.6 -4`, class: 'tuft' }, parent);
}
// the bolts (or the crossed-out bolt) of one energy tile; used = how many bolts are already spent
function drawClue(parent, c, defsId) {
  const shown = c.shown !== undefined ? c.shown : c.clue; // old fences use no bolts
  c = { ...c, clue: shown };
  const g = el('g', { class: 'clue', transform: `translate(${(c.x * S).toFixed(1)} ${(c.y * S).toFixed(1)})` }, parent);
  const inner = el('g', {}, g);
  let pips = [];
  if (c.clue === 0) {
    el('path', { d: BOLT, class: 'zero-bolt', transform: 'scale(1.2)' }, inner);
    el('circle', { r: 15, class: 'zero-out' }, inner); el('line', { x1: -10.6, y1: -10.6, x2: 10.6, y2: 10.6, class: 'zero-out' }, inner);
    el('circle', { r: 15, class: 'zero-ring' }, inner); el('line', { x1: -10.6, y1: -10.6, x2: 10.6, y2: 10.6, class: 'zero-ring' }, inner);
  } else {
    const lay = PIP_LAYOUT[c.clue];
    pips = lay.p.map(([px, py]) => {
      const bg = el('g', { class: 'bolt', transform: `translate(${px} ${py}) scale(${lay.s})` }, inner);
      el('circle', { r: 12.5, fill: 'url(#' + defsId + 'glow)', class: 'pglow' }, bg);
      el('path', { d: BOLT, class: 'pip' }, bg);
      el('path', { d: BOLT, class: 'pcore', transform: 'scale(.46)' }, bg);
      return bg;
    });
  }
  const num = el('text', { class: 'num', x: 0, y: 29, 'text-anchor': 'middle' }, inner);
  return { cell: c.i, g, pips, num, clue: c.clue };
}
// a character's face on its tile: head only, with a soft shadow under it
function drawFace(parent, type) {
  const g = el('g', { class: 'actor ' + type }, parent);
  el('ellipse', { class: 'shadow', cx: 0, cy: 21, rx: 17, ry: 4.6 }, g);
  const bob = el('g', { class: 'bob' }, g);
  const zombie = type === 'zombie', w = (zombie ? 1.28 : 1.26) * S, h = w * (zombie ? 399 / 400 : 379 / 400), x = -w / 2, y = -h / 2 - 3;
  el('image', { href: zombie ? ART.zombieFace : ART.robotFace, x: x.toFixed(1), y: y.toFixed(1), width: w.toFixed(1), height: h.toFixed(1), class: 'face' }, bob);
  // the robot's three red alarm marks sit above its siren as their own layer, so they can flash (each robot at its own moment)
  if (!zombie && ART.robotAlarm) el('image', { href: ART.robotAlarm, x: (x + .1894 * w).toFixed(1), y: (y - .1636 * h).toFixed(1), width: (.2382 * w).toFixed(1), height: (.2924 * h).toFixed(1), class: 'alarm', style: 'animation-delay:-' + Math.random().toFixed(2) + 's' }, bob);
  return g;
}
// the four stacked lines of one fence piece, each in its own layer so outlines never cover a neighbour's core
function fenceLines(A, B, layers) {
  const at = { x1: (A.x * S).toFixed(1), y1: (A.y * S).toFixed(1), x2: (B.x * S).toFixed(1), y2: (B.y * S).toFixed(1) };
  return ['fglow', 'fout', 'fcore', 'fmid'].map((cls, k) => el('line', { ...at, class: 'f ' + cls }, layers[k]));
}
// An old fence: an iron rod with two rivets, already built when the level starts. It has no power of its own:
// once the level is won the power runs into it from the player's fence (a blue glow and a running current).
// The square iron posts at its ends are drawn by drawPost. glowLayer gets the win glow (behind every fence).
function drawOld(parent, A, B, glowLayer) {
  const at = { x1: (A.x * S).toFixed(1), y1: (A.y * S).toFixed(1), x2: (B.x * S).toFixed(1), y2: (B.y * S).toFixed(1) };
  if (glowLayer) el('line', { ...at, class: 'iglow' }, glowLayer);
  const g = el('g', { class: 'iron' }, parent);
  // the shine sits on the rod's upper side and the shade on its lower side, measured across the rod, so a
  // straight-up rod is lit the same way as a slanted one (its "upper" side is the left one)
  const dx = (B.x - A.x) * S, dy = (B.y - A.y) * S, len = Math.hypot(dx, dy);
  let nx = dy / len, ny = -dx / len;
  if (ny > 1e-6 || (Math.abs(ny) <= 1e-6 && nx > 0)) { nx = -nx; ny = -ny; }
  const off = d => ({ x1: (A.x * S + nx * d).toFixed(1), y1: (A.y * S + ny * d).toFixed(1), x2: (B.x * S + nx * d).toFixed(1), y2: (B.y * S + ny * d).toFixed(1) });
  el('line', { ...at, class: 'io' }, g); el('line', { ...at, class: 'ir' }, g);
  el('line', { ...off(-1.8), class: 'is' }, g); el('line', { ...off(1.6), class: 'ih' }, g);
  el('line', { ...at, class: 'icur' }, g);
  [.28, .72].forEach(t => el('circle', { cx: ((A.x + (B.x - A.x) * t) * S).toFixed(1), cy: ((A.y + (B.y - A.y) * t) * S).toFixed(1), r: 2.1, class: 'irv' }, g));
  return g;
}
function drawPost(parent, V) {
  const x = V.x * S, y = V.y * S, g = el('g', { class: 'ipost' }, parent);
  el('rect', { x: (x - 4.8).toFixed(1), y: (y - 4.8).toFixed(1), width: 9.6, height: 9.6, rx: 1.8 }, g);
  el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.1 }, g);
  return g;
}
// Tapping an old fence: it wobbles, a little padlock pops up over it and it clunks. Nothing changes and no move counts.
function oldNudge(e) {
  const g = G.oldEls && G.oldEls.get(e);
  if (!g) return;
  g.classList.remove('wob'); void g.getBoundingClientRect(); g.classList.add('wob');
  const E = G.board.edges[e], A = G.board.verts[E.a], B = G.board.verts[E.b];
  drawPadlock(G.layers.gFx, (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
  Sfx.clunk();
}
function drawPadlock(parent, x, y) {
  const k = el('g', { transform: `translate(${x.toFixed(1)} ${(y - 16).toFixed(1)})` }, parent), inner = el('g', { class: 'padlock' }, k);
  el('path', { d: 'M-4.5 -1 v-4 a4.5 4.5 0 0 1 9 0 v4', class: 'pl-shackle-o' }, inner);
  el('path', { d: 'M-4.5 -1 v-4 a4.5 4.5 0 0 1 9 0 v4', class: 'pl-shackle' }, inner);
  el('rect', { x: -7.5, y: -2, width: 15, height: 12, rx: 2.5, class: 'pl-body' }, inner);
  el('circle', { cx: 0, cy: 3.4, r: 1.6, class: 'pl-hole' }, inner);
  setTimeout(() => k.remove(), 1000);
  return k;
}
// the yellow "maybe" fence: a dashed note line, shown only while the edge is marked maybe
function drawMaybe(parent, A, B) {
  const at = { x1: (A.x * S).toFixed(1), y1: (A.y * S).toFixed(1), x2: (B.x * S).toFixed(1), y2: (B.y * S).toFixed(1) };
  const g = el('g', { class: 'maybe-f' }, parent);
  el('line', { ...at, class: 'mo' }, g); el('line', { ...at, class: 'mi' }, g);
  return g;
}
// red warning glow inside a bolt tile that has more fences than bolts
function drawWarn(parent, c) {
  return el('polygon', { points: hexPts(c, .9), class: 'warn' }, parent);
}
// blue "still hungry" glow inside a bolt tile that a closed fence leaves with bolts unused (too few fences): new
// players skip the text, so the board itself shows which tile still wants a fence (2026-12-21, from itch.io play data)
function drawNeed(parent, c) {
  return el('polygon', { points: hexPts(c, .9), class: 'need' }, parent);
}
function drawX(parent, mx, my) {
  const g = el('g', { class: 'xmark' }, parent), r = 5.6;
  for (const cls of ['xo', 'xi']) {
    el('line', { x1: mx - r, y1: my - r, x2: mx + r, y2: my + r, class: cls }, g);
    el('line', { x1: mx - r, y1: my + r, x2: mx + r, y2: my - r, class: cls }, g);
  }
  return g;
}
// cream arrow on the edge a walker will cross next (drawn over the characters so it is never hidden)
function drawArrow(parent, A, B) {
  const d = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / d, uy = (B.y - A.y) / d;
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, ang = Math.atan2(uy, ux) * 180 / Math.PI;
  const g = el('g', { class: 'warrow' }, parent);
  el('path', { d: 'M-8,-3.6 L0,-3.6 L0,-8.4 L9.5,0 L0,8.4 L0,3.6 L-8,3.6 Z', class: 'ao', transform: `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(1)})` }, g);
  return g;
}
// "turning around" mark at the feet of a walker that will spend its next turn turning on the spot:
// it lives inside the character, over its shadow and behind its face, so it moves with it.
// The drawn mark ends pointing left; it is mirrored when the walker will head right after turning
// (that is, when it faces left now: the face is only mirrored, class 'flip', while heading right).
function drawTurn(actorEl) {
  const sx = actorEl.classList.contains('flip') ? 1.15 : -1.15;
  const g = el('g', { class: 'warrow turnmark', transform: `translate(0 27.5) scale(${sx} 1.15)` }, actorEl);
  actorEl.insertBefore(g, actorEl.querySelector('.bob'));
  for (const cls of ['turn-o', 'turn-i']) el('path', { d: 'M-2.5 3.5 l-4.5 -4.5 l4.5 -4.5 M-7 -1 h9.5 a4.5 4.5 0 1 1 0 9 h-2', class: cls }, g);
  return g;
}
// a gray track on the ground through every tile a walker visits: a line for back-and-forth, a closed shape for a loop
function drawTrack(parent, pts, closed) {
  const d = 'M' + pts.map(p => p.x.toFixed(1) + ' ' + (p.y + 3).toFixed(1)).join('L') + (closed ? 'Z' : '');
  const g = el('g', { class: 'track' }, parent);
  el('path', { d, class: 'track-o' }, g); el('path', { d, class: 'track-i' }, g);
  pts.forEach(p => el('circle', { cx: p.x.toFixed(1), cy: (p.y + 3).toFixed(1), r: 4.2, class: 'track-stop' }, g));
  return g;
}

// A gear: a chunky iron cog in the middle of an ordinary tile, carrying iron fences on some of the tile's sides. A tap
// turns the cog and its iron (the tile stays put). pattern: the sides with iron at turn 0; rot: its turn now.
// glowL: the blurred glow layer, where the iron's win glow turns along with it.
function drawSpinner(sockL, spinL, c, pattern, rot, glowL) {
  const x = c.x * S, y = c.y * S, at = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
  el('circle', { r: 24.5, class: 'cog-hole', transform: at }, sockL);
  const shadow = el('circle', { r: 22, class: 'spin-shadow', transform: `translate(${x.toFixed(1)} ${(y + 5).toFixed(1)})` }, sockL);
  const holder = el('g', { transform: at, class: 'spinner' }, spinL), g = el('g', { class: 'spin-g' }, holder);
  const gg = el('g', { class: 'spin-g' }, el('g', { transform: at }, glowL));
  const teeth = 10, pts = [];
  for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * Math.PI * 2, r = i % 4 < 2 ? 22.5 : 18.5; pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1)); }
  el('polygon', { points: pts.join(' '), class: 'cog-teeth' }, g);
  el('circle', { r: 14.5, class: 'cog-disc' }, g);
  el('path', { d: 'M-10 -6 A12 12 0 0 1 6 -11', class: 'cog-shine' }, g);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; el('circle', { cx: (Math.cos(a) * 9.5).toFixed(1), cy: (Math.sin(a) * 9.5).toFixed(1), r: 1.8, class: 'cog-rivet' }, g); }
  el('circle', { r: 5, class: 'cog-hub' }, g); el('circle', { r: 2, class: 'cog-pin' }, g);
  const iron = el('g', {}, g), posts = new Set();
  const P = k => { const [px, py] = Engine.cornerOf(0, 0, k % 6); return { x: px, y: py }; };
  for (const k of pattern) { drawOld(iron, P(k), P(k + 1), gg); posts.add(k % 6); posts.add((k + 1) % 6); }
  posts.forEach(k => drawPost(iron, P(k)));
  g.style.transform = gg.style.transform = `rotate(${rot * 60}deg)`;
  return { g, gg, shadow, holder, cell: c.i, fx: spinL, x, y, vis: rot, q: 0 };
}
// One turn of a gear (0.35 s): the cog and its iron lift, turn 60° clockwise with a little overshoot, and drop back
// with a clunk and puffs of dust (land() runs then). Taps during a turn queue up and play faster. done() runs once
// it has landed.
function spinTurn(s, sfx, done, land) {
  const from = s.vis * 60, to = from + 60, dur = 350 * (s.q > 1 ? .55 : 1); // 0.35 s (designer, 11 Dec); the lifted moments stay short
  sfx('spinLift'); setTimeout(() => sfx('whirr'), dur * .13);
  const anim = s.g.animate([
    { transform: `translateY(0px) scale(1) rotate(${from}deg)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
    { transform: `translateY(-12px) scale(1.14) rotate(${from}deg)`, offset: .13, easing: 'cubic-bezier(.5,0,.3,1)' },
    { transform: `translateY(-12px) scale(1.14) rotate(${to + 5}deg)`, offset: .66, easing: 'ease-out' },
    { transform: `translateY(-12px) scale(1.14) rotate(${to}deg)`, offset: .71, easing: 'cubic-bezier(.6,0,1,1)' },
    { transform: `translateY(1.5px) scale(1.05,.93) rotate(${to}deg)`, offset: .85, easing: 'ease-out' },
    { transform: `translateY(0px) scale(1) rotate(${to}deg)` },
  ], { duration: dur, fill: 'forwards' });
  const ganim = s.gg.animate(anim.effect.getKeyframes(), { duration: dur, fill: 'forwards' });
  s.shadow.animate([{ opacity: 0 }, { opacity: .6, offset: .13 }, { opacity: .6, offset: .71 }, { opacity: 0, offset: .85 }, { opacity: 0 }], { duration: dur });
  s.anim = anim; s.ganim = ganim;
  const landT = setTimeout(() => {
    sfx('spinClunk');
    if (land) land();
    for (let k = 0; k < 6; k++) {
      const [cx, cy] = Engine.cornerOf(0, 0, k), p = el('circle', { cx: (s.x + cx * S * 1.02).toFixed(1), cy: (s.y + cy * S * 1.02 + 3).toFixed(1), r: 3.5, class: 'puff' }, s.fx);
      p.animate([{ transform: 'translate(0,0) scale(1)', opacity: .85 }, { transform: `translate(${(cx * S * .35).toFixed(1)}px,${(cy * S * .35).toFixed(1)}px) scale(1.8)`, opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => p.remove();
    }
  }, dur * .84);
  anim.oncancel = () => clearTimeout(landT);
  anim.onfinish = () => { s.vis++; s.g.style.transform = s.gg.style.transform = `rotate(${s.vis * 60}deg)`; anim.cancel(); ganim.cancel(); s.anim = s.ganim = null; done(); };
}
// a gear shown at turn rot straight away (Undo, Restart)
function spinSet(s, rot) {
  if (s.anim) { s.anim.oncancel = null; s.anim.cancel(); s.anim = null; }
  if (s.ganim) { s.ganim.cancel(); s.ganim = null; }
  s.q = 0; s.vis = rot; s.g.style.transform = s.gg.style.transform = `rotate(${rot * 60}deg)`;
}

/* ================= board build ================= */
function buildBoardSVG() {
  const svg = $('#board');
  svg.innerHTML = '';
  svg.classList.remove('won', 'flicker', 'shake');
  svg.classList.toggle('show-nums', showNums);
  const b = G.board;
  const xs = b.verts.map(v => v.x * S), ys = b.verts.map(v => v.y * S);
  const minX = Math.min(...xs) - 12, maxX = Math.max(...xs) + 12, minY = Math.min(...ys) - 14, maxY = Math.max(...ys) + 20;
  const w = maxX - minX, h = maxY - minY;
  zoomBase([minX, minY, w, h]); // sets the viewBox; a restart of the same level keeps the zoom
  // small boards don't blow up: a tile is never bigger than 50 design pixels (43 on the 390-wide phone layout is typical)
  svg.style.maxWidth = (w / S * 5).toFixed(2) + 'rem'; svg.style.maxHeight = (h / S * 5).toFixed(2) + 'rem';
  addDefs(svg, 'b', [minX, minY, w, h]);
  const layer = n => el('g', { class: n }, svg);
  const gBase = layer('basel'), gTiles = layer('tiles'), gLit = layer('lits'), gDeco = layer('deco'), gShadows = layer('shadows'), gEdges = layer('edges'),
    gGlow = layer('glows'), gSpinGlow = layer('spinglows'), gOut = layer('outs'), gCore = layer('cores'), gMid = layer('mids'), gSock = layer('sockets'), gSpin = layer('spins'), gOld = layer('olds'), gRuns = layer('runs'), gJoints = layer('joints'),
    gPips = layer('pips'), gHint = layer('hints'), gActors = layer('actors'), gArrows = layer('arrows'), gFx = layer('fx'), gHand = layer('handl');
  gGlow.setAttribute('filter', 'url(#bblur)'); gSpinGlow.setAttribute('filter', 'url(#bblur)');
  G.layers = { gHint, gHand, gFx, gActors, gJoints, gArrows, gRuns };
  parts.length = 0;
  b.cells.forEach(c => el('polygon', { points: hexPts(c, 1, 9), class: 'base' }, gBase));
  G.tileEls = b.cells.map(c => el('polygon', { points: hexPts(c, 1), class: tileClass(c) }, gTiles));
  G.litEls = b.cells.map(c => el('polygon', { points: hexPts(c, 1), class: 'lit', fill: 'url(#blit)' }, gLit));
  // small grass tufts on plain tiles only (never on bolt tiles or where a character stands or walks)
  const occupied = new Set(G.actors.flatMap(a => a.route));
  const spinCells = new Set(b.spinners.map(sp => sp.cell));
  G.tuftEls = b.cells.map(c => (c.clue != null || occupied.has(c.i) || spinCells.has(c.i)) ? null : drawTuft(gDeco, c));
  // a gray track shows the way each walker goes
  G.actors.filter(a => a.mode !== 'static').forEach(a => drawTrack(gDeco, a.route.map(cellXY), a.mode === 'loop'));
  G.edgeEls = b.edges.map(e => {
    const A = b.verts[e.a], B = b.verts[e.b];
    const g = el('g', { class: 'edge' }, gEdges);
    el('line', { x1: A.x * S, y1: A.y * S, x2: B.x * S, y2: B.y * S, class: 'hl' }, g);
    drawMaybe(g, A, B);
    drawX(g, (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
    return { g, f: fenceLines(A, B, [gGlow, gOut, gCore, gMid]) };
  });
  // old fences, with an iron post at each of their corners
  G.oldEls = new Map();
  G.oldVerts = new Set();
  for (const e of G.fixed) {
    const E = b.edges[e];
    G.oldEls.set(e, drawOld(gOld, b.verts[E.a], b.verts[E.b], gGlow));
    G.oldVerts.add(E.a); G.oldVerts.add(E.b);
  }
  G.oldVerts.forEach(v => drawPost(gOld, b.verts[v]));
  // gears
  G.spinEls = b.spinners.map(sp => drawSpinner(gSock, gSpin, b.cells[sp.cell], sp.pattern, G.rot[sp.i], gSpinGlow));
  G.spinVerts = new Set(b.spinners.flatMap(sp => b.cells[sp.cell].verts));
  G.clueEls = b.cells.filter(c => c.clue != null).map(c => drawClue(gPips, c, 'b'));
  // a bolt tile with too many fences glows red (hidden until then)
  G.clueEls.forEach(ce => { ce.warn = drawWarn(gLit, b.cells[ce.cell]); ce.need = drawNeed(gLit, b.cells[ce.cell]); });
  // characters (always on top; never hit-tested)
  G.actors.forEach(a => {
    a.el = drawFace(gActors, a.type);
    // the shadow lies on the ground under the fence (the character stands in front of it), so it gets its own layer
    a.shadowEl = a.el.querySelector('.shadow'); gShadows.appendChild(a.shadowEl);
    a.el.querySelector('.bob').style.animationDelay = (-Math.random() * 2).toFixed(2) + 's';
    a.pos = cellXY(a.cell);
    placeActor(a, a.pos);
    updateFacing(a);
  });
}
function placeActor(a, p) {
  const t = `translate(${p.x.toFixed(1)} ${(p.y - 2).toFixed(1)})`;
  a.el.setAttribute('transform', t);
  if (a.shadowEl) a.shadowEl.setAttribute('transform', t);
}
// The art faces left. A walker is mirrored when the way it is heading is to the right.
function updateFacing(a) {
  if (a.mode === 'static' || a.route.length < 2) return;
  const n = a.route.length, here = cellXY(a.cell);
  let j = a.idx + a.dir, dx;
  if (a.mode === 'loop') j = (j + n) % n;
  if (j >= 0 && j < n) dx = cellXY(a.route[j]).x - here.x;
  else dx = here.x - cellXY(a.route[a.idx - a.dir]).x;
  a.el.classList.toggle('flip', dx > 0);
}

/* ================= refresh / analysis ================= */
function refresh(silent) {
  const actors = G.actors.map(a => ({ type: a.type, cell: a.cell, ref: a }));
  const an = Engine.analyze(G.board, G.st, actors, G.iron);
  G.an = an;
  // once the fence closes into one loop, the power runs through the iron too (right answer or not)
  $('#board').classList.toggle('closed', !!an.closed);
  // Pencil (maybe) fences count for the warnings, never for rewards (designer, 2026-12-21): with pencil and real
  // fences together, a bolt tile with too many turns red, and a closed pencil loop makes the short bolts blink.
  // The bolt's pips and number, its sparkle and chime, and the win use only the real fences.
  const hasMaybe = G.st.some(s => s === 3);
  const pan = hasMaybe ? Engine.analyze(G.board, G.st.map(s => s === 3 ? 1 : s), actors, G.iron) : an;
  const badSet = new Set(an.badVerts);
  const isOver = c => c >= 0 && pan.clueState[c] === 'over';
  G.edgeEls.forEach((E, i) => {
    const s = G.st[i], e = G.board.edges[i];
    E.g.classList.toggle('x', s === 2);
    E.g.classList.toggle('maybe', s === 3);
    E.f.forEach(l => l.classList.toggle('on', s === 1 && !G.fixed.has(i) && !G.iron.has(i)));
    E.f[2].classList.toggle('bad', s === 1 && (badSet.has(e.a) || badSet.has(e.b)));
    // fences (real or pencil) around a bolt tile that has too many turn red with it
    const hot = (s === 1 || s === 3) && (isOver(e.c0) || isOver(e.c1));
    E.f[0].classList.toggle('hot', hot && s === 1); E.f[2].classList.toggle('hot', hot && s === 1);
    E.g.classList.toggle('hot', hot && s === 3);
  });
  // fence corners get a small joint; a loose end gets a spark star so the player sees where the fence is still open
  const gJ = G.layers.gJoints; gJ.innerHTML = '';
  const ironV = new Set(); // the corners of a gear's iron have its iron posts
  G.iron.forEach(e => { ironV.add(G.board.edges[e].a); ironV.add(G.board.edges[e].b); });
  for (let v = 0; v < an.deg.length; v++) {
    if (!an.deg[v] || G.oldVerts.has(v) || ironV.has(v) || (G.spinQ && G.spinVerts.has(v))) continue; // an old fence's corner has its iron post (and no power, so no spark)
    const V = G.board.verts[v], x = (V.x * S).toFixed(1), y = (V.y * S).toFixed(1);
    if (an.deg[v] === 1) drawSpark(el('g', { class: 'loose', transform: `translate(${x} ${y})` }, gJ));
    else el('circle', { cx: x, cy: y, r: 3.3, class: 'joint' }, gJ);
  }
  G.clueEls.forEach(ce => {
    const used = an.clueCounts[ce.cell] - (G.board.cells[ce.cell].old || 0); // old fences use no bolts
    ce.pips.forEach((p, k) => p.classList.toggle('used', k < used));
    ce.g.classList.toggle('over', isOver(ce.cell));
    ce.warn.classList.toggle('on', isOver(ce.cell));
    // once the fence is closed, a tile with unused bolts glows blue and its unused bolts blink (also for a fence closed
    // with pencil fences, counting them)
    const short = (!!an.closed && !an.solved && an.clueState[ce.cell] === 'under')
      || (hasMaybe && !!pan.closed && !pan.solved && pan.clueState[ce.cell] === 'under');
    ce.g.classList.toggle('short', short); ce.need.classList.toggle('on', short);
    ce.num.textContent = used + '/' + ce.clue;
  });
  if (!silent && G.prevClue) {
    let chimed = false, buzzed = false;
    G.clueEls.forEach(ce => {
      const was = G.prevClue[ce.cell], now = an.clueState[ce.cell];
      if (now === 'done' && was !== 'done' && ce.clue > 0 && !chimed) { chimed = true; const p = cellXY(ce.cell); burst(p.x, p.y, ['#BDEBFF', '#F2FBFF'], 7, 'star'); }
      if (isOver(ce.cell) && !G.prevOver[ce.cell]) buzzed = true; // the warning buzz counts pencil fences too
    });
    if (chimed && !an.solved) setTimeout(() => Sfx.chime(), 70);
    if (buzzed) Sfx.buzz();
  }
  G.prevClue = an.clueState.slice();
  G.prevOver = pan.clueState.map(s => s === 'over');
  updateArrows();
  // the hand goes once its edge has been changed (a walker hint also after any other move: the walkers have moved)
  const t = G.hintTarget;
  if (t && (t.spin != null ? spinGoals(t.spin).includes(G.rot[t.spin]) : (t.any ? t.any.some(e => G.st[e] === t.v) : G.st[t.e] === t.v) || (t.timing && G.turns !== t.turns))) { clearHint(); if (t.guide) setTimeout(guideNext, 350); if (t.v === 2 && G.mode === 'x' && !t.keepMode) setMode('fence'); if (t.after) t.after(); }
  if (!G.solved && an.solved && !G.spinQ) win(); // a gear lands first
  renderDevLive();
}
// Each walker's arrow (or turn-around mark) shows where it goes next. It goes away the moment the walker
// starts to step or turn, and the next one appears only once the walker has landed (see tick).
function updateArrows() {
  for (const a of G.actors) {
    if (a.mode === 'static') continue;
    if (a.arrowEl) { a.arrowEl.remove(); a.arrowEl = null; }
    if (!G.solved && !a.anim) showArrow(a);
  }
}
function showArrow(a) {
  if (a.arrowEl) a.arrowEl.remove();
  const r = Engine.moverNext(G.board, G.st, a);
  a.arrowEl = r.moved ? drawArrow(G.layers.gArrows, cellXY(a.cell), cellXY(a.route[r.idx])) : r.turned ? drawTurn(a.el) : null;
  if (a.arrowEl) a.arrowEl.classList.add('appear');
}

// A closed fence that is not the answer: say so. Only bolt tiles show where (red: too many, blue blinking: too few);
// anything else is for the Hint button.
function checkClosure() {
  const an = G.an;
  if (G.solved || !an.closed || an.solved) { if (!an.closed) G.wasClosedKey = ''; return; }
  const key = Array.from(G.st).join('') + '|' + G.actors.map(a => a.cell).join(',');
  if (key === G.wasClosedKey) return;
  G.wasClosedKey = key;
  Rec.ev('W', wrongWhy(an).replace(/<[^>]+>/g, ''));
  wrongFence(wrongWhy(an));
  robotsReachBabies(an);
}
// What the card says about a closed fence that is not the answer: the kind of mistake, never where it is.
function wrongWhy(an) {
  if (an.loops > 1) return 'It has to be only <b>one</b> continuous fence!';
  if (an.clueState.some(s => s === 'under')) return 'Not enough energy! The <b>blinking</b> bolts need fences.';
  if (an.clueState.some(s => s === 'over')) return 'Too many fences!';
  if (an.wrongActors.some(a => a.type === 'robot')) return 'Uh oh, a robot is inside the fence!';
  return 'Uh oh, a baby zombie is left outside!';
}

/* ================= input ================= */
function svgPoint(ev) {
  const svg = $('#board'), m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
  const p = pt.matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
function nearestVertex(p, maxD) {
  let best = -1, bd = maxD * maxD;
  for (const v of G.board.verts) { const dx = v.x * S - p.x, dy = v.y * S - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = v.i; } }
  return best;
}
function segDist(p, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  let t = ((p.x - x1) * dx + (p.y - y1) * dy) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy));
}
function nearestEdge(p) {
  if (nearestVertex(p, 0.13 * S) >= 0) return -1; // too close to a corner: ambiguous
  let best = -1, bs = 1e9;
  for (const e of G.board.edges) {
    const A = G.board.verts[e.a], B = G.board.verts[e.b];
    const d = segDist(p, A.x * S, A.y * S, B.x * S, B.y * S);
    if (d > 0.42 * S) continue;
    const dm = Math.hypot(p.x - (A.x + B.x) / 2 * S, p.y - (A.y + B.y) / 2 * S);
    const sc = d + 0.35 * dm;
    if (sc < bs) { bs = sc; best = e.i; }
  }
  return best;
}
function edgeBetweenVerts(a, b) {
  for (const e of G.board.verts[a].edges) { const E = G.board.edges[e]; if ((E.a === a && E.b === b) || (E.a === b && E.b === a)) return e; }
  return -1;
}
const P = { active: false };
function snapshot() { return { st: G.st.slice(), rot: G.rot.slice(), actors: G.actors.map(a => ({ idx: a.idx, dir: a.dir, cell: a.cell })) }; }
function restore(s) {
  if (G.cry) cancelCry();
  G.st.set(s.st);
  if (s.rot.some((r, i) => r !== G.rot[i] || G.spinEls[i].q)) { G.rot = s.rot.slice(); G.spinEls.forEach((el2, i) => spinSet(el2, G.rot[i])); G.spinQ = 0; }
  G.iron = Engine.ironSet(G.board, G.rot);
  if (G.fx && G.fx.knocks) { G.fx.knocks.forEach(k => k.remove()); G.fx.knocks = []; }
  G.actors.forEach((a, i) => { const x = s.actors[i]; a.idx = x.idx; a.dir = x.dir; a.cell = x.cell; a.anim = null; a.pos = cellXY(a.cell); placeActor(a, a.pos); updateFacing(a); });
}
// One change to an edge. Placing or removing a fence is a move: every walker then takes its turn.
// Pencil (maybe) fences also count as a move for the score, so they are no free way to try the whole answer
// first, but they are only notes: nobody walks. X marks are free and nobody moves.
function changeEdge(e, v) {
  const was = G.st[e];
  if (was === v) return false;
  if (G.cry) cancelCry();
  G.st[e] = v;
  Rec.ev(v === 1 ? 'F' : v === 2 ? 'X' : v === 3 ? 'M' : was === 1 ? 'f' : was === 3 ? 'm' : 'x', e);
  if (was === 1 || v === 1) { G.moves++; G.turns++; stepWalkers(); }
  else if (was === 3 || v === 3) G.moves++;
  return true;
}
function feedback(e, v, n, fromV) {
  const E = G.board.edges[e];
  if (v === 1) {
    Sfx.fence(n);
    const cls = fromV === E.b ? 'popr' : 'pop', lines = [G.edgeEls[e].f[1], G.edgeEls[e].f[2]];
    lines.forEach(l => { l.classList.remove('pop', 'popr'); void l.getBoundingClientRect(); l.classList.add(cls); });
    setTimeout(() => lines.forEach(l => l.classList.remove(cls)), 160);
    const A = G.board.verts[E.a], B = G.board.verts[E.b];
    burst((A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S, ['#BDEBFF', '#ffffff', '#5DBDF5'], 6, 'spark');
  } else if (v === 2) Sfx.x();
  else Sfx.erase();
}
// fence notes climb the scale, then alternate between the top two notes (..., 9, 10, 9, 10);
// a pause of more than a second starts the climb again from the lowest note
let noteN = 0, lastNoteAt = 0;
function nextNote() {
  const now = performance.now(), top = Sfx.noteCount - 1;
  if (now - lastNoteAt > 1000) noteN = 0;
  lastNoteAt = now;
  const n = noteN++;
  return n <= top ? n : ((n - top) % 2 === 1 ? top - 1 : top);
}
// Edge states: 0 empty, 1 fence, 2 X, 3 maybe (a yellow "not sure yet" fence: only a note, like an X).
// Fence mode: a tap builds a fence (a maybe fence becomes a real one), or removes the fence or X that is there.
// X mode (also press-and-hold, or right-click): a tap marks an X, or removes the X that is there.
// Maybe mode: a tap puts a yellow maybe fence, or removes the maybe fence that is there.
function applyTap(e, kind) {
  if (G.fixed.has(e)) { oldNudge(e); return; } // old fences never change
  if (G.iron.has(e)) { ironNudge(e); return; } // a gear's iron is only ever turned
  const s = G.st[e];
  const v = kind === 'x' ? (s === 2 ? 0 : 2) : kind === 'maybe' ? (s === 3 ? 0 : 3) : (s === 0 || s === 3 ? 1 : 0);
  if (changeEdge(e, v)) { P.changed = true; feedback(e, v, nextNote()); refresh(); }
}
// One edge touched by a press or a drag (fromV: the corner the finger came over, for the way the fence pops in).
// What the whole press does is set by the first edge it touches (draw or erase fences, put or take away X
// marks or maybe fences). Every change is remembered so that going back the way you came takes it away again.
function dragEdge(e, fromV) {
  if (G.solved || P.stopped) return; // the level was just won, or a wrong fence was closed, partway through this stroke
  if (G.fixed.has(e) || G.iron.has(e)) return; // a stroke passes over an old fence or a gear's iron and leaves it as it is (the next edge sets what the stroke does)
  const s = G.st[e];
  if (!P.op) P.op = P.kind === 'x' ? (s === 2 ? 'unx' : 'x') : P.kind === 'maybe' ? (s === 3 ? 'unmaybe' : 'maybe') : (s === 1 ? 'erase' : 'draw');
  let v;
  if (P.op === 'draw') v = 1;
  else if (P.op === 'erase') { if (s !== 1) return; v = 0; }
  else if (P.op === 'x') { if (s === 1) return; v = 2; }
  else if (P.op === 'maybe') { if (s === 1) return; v = 3; }
  else if (P.op === 'unmaybe') { if (s !== 3) return; v = 0; }
  else { if (s !== 2) return; v = 0; }
  if (s === v) return;
  const snap = snapshot();
  if (changeEdge(e, v)) {
    P.changed = true; P.trail.push({ e, snap, counted: s === 1 || v === 1 || s === 3 || v === 3 }); feedback(e, v, nextNote(), fromV); refresh();
    // a drag that closes the fence, and it is not the answer: the drawing stops here and the fence says so at once
    // (the same shake and message as when a tap closes it). A tap still waits for the finger to lift, so press-and-hold can make an X.
    if (P.moved && G.an.closed && !G.solved) { P.stopped = true; checkClosure(); }
  }
}
// The finger went back onto the edge before: take away the last change (and put the walkers back).
// Like Undo, taking back a fence or pencil fence counts as a move.
function dragBack() {
  if (G.solved) return;
  const t = P.trail.pop();
  restore(t.snap);
  if (t.counted) G.moves++;
  Rec.ev('B', t.e);
  noteN = Math.max(0, noteN - 2);
  Sfx.erase();
  P.changed = P.trail.length > 0;
  refresh(true);
}
const sharedVert = (e, f) => { const A = G.board.edges[e], B = G.board.edges[f]; return A.a === B.a || A.a === B.b ? A.a : A.b === B.a || A.b === B.b ? A.b : -1; };
// The finger is now on edge e (a different edge from the one it was on).
function touchEdge(e) {
  const path = P.path, cur = path[path.length - 1];
  if (cur == null) { path.push(e); dragEdge(e); return; }
  // the finger skipped the middle of an edge or a few (up to 3) while still pressing: fill them in
  if (sharedVert(cur, e) < 0) for (const g of gapPath(cur, e) || []) extendPath(g);
  extendPath(e);
  P.track = [];
}
// The stroke is one line with no branches: every dot on it has at most two of its edges.
// Going back onto the edge before takes the last edge away. Coming back down the last edge to the dot it
// started from and heading off a different way also takes it away first (the wrong turn), and then goes on.
function extendPath(e) {
  const path = P.path, last = () => path[path.length - 1];
  const backOne = () => { const t = path.pop(), top = P.trail[P.trail.length - 1]; if (top && top.e === t) dragBack(); };
  if (path.length >= 2 && e === path[path.length - 2]) { backOne(); return; }
  while (path.length >= 2) {
    const v = sharedVert(last(), e);
    if (v < 0 || v !== sharedVert(path[path.length - 2], last())) break;
    backOne();
  }
  if (e === last()) return;
  const from = sharedVert(last(), e);
  path.push(e);
  dragEdge(e, from >= 0 ? from : undefined);
}
// The shortest run of edges (at most 3) joining edge cur to edge e. When there are several, the one that
// lies closest to where the finger actually went since the last edge it picked up.
function gapPath(cur, e) {
  const b = G.board, Ee = b.edges[e], goals = new Set([Ee.a, Ee.b]);
  const mid = g => { const E = b.edges[g], A = b.verts[E.a], B = b.verts[E.b]; return { x: (A.x + B.x) / 2 * S, y: (A.y + B.y) / 2 * S }; };
  const off = g => { const m = mid(g); return P.track.length ? Math.min(...P.track.map(q => Math.hypot(q.x - m.x, q.y - m.y))) : 0; };
  let best = null, bestLen = 4, bestOff = Infinity;
  const walk = (v, run, seen) => {
    if (run.length && goals.has(v)) {
      const o = run.reduce((t, g) => t + off(g), 0);
      if (run.length < bestLen || (run.length === bestLen && o < bestOff)) { best = run; bestLen = run.length; bestOff = o; }
      return;
    }
    if (run.length >= Math.min(3, bestLen)) return;
    for (const g of b.verts[v].edges) {
      if (g === cur || g === e) continue;
      const E = b.edges[g], w = E.a === v ? E.b : E.a;
      if (seen.has(w)) continue;
      seen.add(w); walk(w, run.concat(g), seen); seen.delete(w);
    }
  };
  const Ec = b.edges[cur];
  for (const v of [Ec.a, Ec.b]) walk(v, [], new Set([v]));
  return best;
}
// the edge whose middle the finger is passing while drawing. Only the middle half of an edge counts, so
// sliding past a corner never catches the other edges that meet there.
function edgeUnder(p) {
  for (const E of G.board.edges) {
    const A = G.board.verts[E.a], B = G.board.verts[E.b], x1 = A.x * S, y1 = A.y * S, dx = B.x * S - x1, dy = B.y * S - y1, l2 = dx * dx + dy * dy;
    const t = ((p.x - x1) * dx + (p.y - y1) * dy) / l2;
    if (t < 0.25 || t > 0.75) continue;
    if (Math.abs((p.x - x1) * dy - (p.y - y1) * dx) / Math.sqrt(l2) <= 0.3 * S) return E.i;
  }
  return -1;
}
function finishGesture() {
  if (P.changed) {
    G.undo.push(P.snapshot);
    if (G.undo.length > 400) G.undo.shift();
    checkClosure();
  }
  P.changed = false;
}

/* ================= zoom ================= */
// Scroll the mouse wheel (or pinch a trackpad) over the board to zoom in and out around the pointer. On a phone,
// pinch with two fingers to zoom and slide them together to look around. The board never gets smaller than its
// normal fit, so zooming all the way out shows the whole level again, and never bigger than the tiles of level 1
// (the biggest a tile ever is), so the small early levels don't zoom at all. Zoomed in, the board fills the whole
// screen height, behind the buttons, tips and Dr. Brainstein. Zoom is done with the board's viewBox, so taps still
// land on the right edges and the fences stay sharp.
const Z = { z: 1, max: 1, home: 1, wantHome: false, cx: 0, cy: 0, base: null, id: null, anim: 0, pinch: null, lock: false, touches: new Map() };
function zoomBase(box) {
  const same = Z.base && Z.id === (G.level && G.level.id) && Z.base.every((v, i) => Math.abs(v - box[i]) < .01);
  Z.base = box; Z.id = G.level && G.level.id;
  if (!same) { cancelAnimationFrame(Z.anim); Z.z = 1; Z.wantHome = true; Z.cx = box[0] + box[2] / 2; Z.cy = box[1] + box[3] / 2; } // a new level starts at its home zoom
  applyZoom();
}
function applyZoom() {
  const b = Z.base; if (!b) return;
  const svg = $('#board'), stage = $('#stage'), sr = stage.getBoundingClientRect();
  // the board's normal (zoomed out) size: it fits the play area, and a tile is at most 5rem (as on level 1)
  const tileMax = 5 * parseFloat(getComputedStyle(document.documentElement).fontSize) / S; // screen pixels per board unit
  const s0 = Math.min(Math.min(sr.width, b[2] * tileMax) / b[2], Math.min(sr.height, b[3] * tileMax) / b[3]);
  Z.max = s0 > 0 ? tileMax / s0 : 1; if (Z.max < 1.15) Z.max = 1; // a board shown nearly full size doesn't zoom
  // Home zoom, where a level starts: a board that can zoom starts as big as fits the screen's width (with about a
  // button's width spare at each side) and the height between the top and bottom buttons. On a wide or short
  // screen that is bigger than the normal fit; on a tall phone the normal fit already fills the width.
  const rem = tileMax * S / 5, cr = $('#col').getBoundingClientRect(), midY = sr.top + sr.height / 2;
  const top = $('#topbtns').getBoundingClientRect().bottom + 1.5 * rem;
  const bot = Math.min(...['#undoBtn', '#mode', '#hintBtn'].map(q => $(q).getBoundingClientRect().top)) - 1.5 * rem;
  const sHome = Math.min((cr.width - 7.6 * rem) / Math.max(1, b[2] - 24), 2 * Math.min(midY - top, bot - midY) / Math.max(1, b[3] - 34)); // the tiles, without the board's margin
  Z.home = Z.max > 1 && s0 > 0 ? Math.max(1, Math.min(Z.max, sHome / s0)) : 1; if (Z.home < 1.05) Z.home = 1;
  if (Z.wantHome) { Z.z = Z.home; Z.wantHome = false; }
  Z.z = Math.max(1, Math.min(Z.max, Z.z));
  const w = b[2] / Z.z, h = b[3] / Z.z;
  Z.cx = Math.max(b[0] + w / 2, Math.min(b[0] + b[2] - w / 2, Z.cx));
  Z.cy = Math.max(b[1] + h / 2, Math.min(b[1] + b[3] - h / 2, Z.cy));
  const on = Z.z > 1.001;
  stage.classList.toggle('zoomed', on);
  if (!on) {
    Object.assign(svg.style, { left: '', top: '', width: '', height: '' });
    svg.setAttribute('viewBox', b.map(v => v.toFixed(2)).join(' '));
    return;
  }
  // zoomed: the board is drawn over the whole column (top to bottom), at scale s0 * z, with (cx, cy) still in the
  // middle of the play area, so nothing jumps when zooming starts
  const s = s0 * Z.z;
  const px = v => v.toFixed(1) + 'px';
  Object.assign(svg.style, { left: px(cr.left - sr.left), top: px(cr.top - sr.top), width: px(cr.width), height: px(cr.height) });
  const x0 = Z.cx - (sr.left + sr.width / 2 - cr.left) / s, y0 = Z.cy - (sr.top + sr.height / 2 - cr.top) / s;
  svg.setAttribute('viewBox', [x0, y0, cr.width / s, cr.height / s].map(v => v.toFixed(2)).join(' '));
  svg.classList.toggle('fade', cr.width < innerWidth - 2); // a column narrower than the window fades out at its sides
}
// zoom to nz keeping the board point under the screen point (x, y) where it is
function zoomAt(x, y, nz) {
  cancelAnimationFrame(Z.anim);
  nz = Math.max(1, Math.min(Z.max, nz)); if (nz < 1.03) nz = 1;
  const p = svgPoint({ clientX: x, clientY: y });
  Z.cx = p.x + (Z.cx - p.x) * Z.z / nz; Z.cy = p.y + (Z.cy - p.y) * Z.z / nz; Z.z = nz;
  applyZoom();
}
// slide the zoomed board by (dx, dy) screen pixels
function zoomPan(dx, dy) {
  const m = $('#board').getScreenCTM(); if (!m || !m.a) return;
  Z.cx -= dx / m.a; Z.cy -= dy / m.a; applyZoom();
}
// glide back to the home view, where the whole board shows (after a win)
function zoomOut() {
  if (!Z.base || (Math.abs(Z.z - Z.home) < .001 && Math.abs(Z.cx - Z.base[0] - Z.base[2] / 2) < .5 && Math.abs(Z.cy - Z.base[1] - Z.base[3] / 2) < .5)) return;
  const b = Z.base, from = { z: Z.z, cx: Z.cx, cy: Z.cy }, to = { z: Z.home, cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2 }, t0 = performance.now(), dur = 420;
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    Z.z = 1 / (1 / from.z + (1 / to.z - 1 / from.z) * e); Z.cx = from.cx + (to.cx - from.cx) * e; Z.cy = from.cy + (to.cy - from.cy) * e;
    applyZoom();
    if (k < 1) Z.anim = requestAnimationFrame(step);
  };
  cancelAnimationFrame(Z.anim); Z.anim = requestAnimationFrame(step);
  setTimeout(() => { if (Math.abs(Z.z - to.z) > .001 && G.solved) { cancelAnimationFrame(Z.anim); Object.assign(Z, to); applyZoom(); } }, dur + 300); // even if frames stop
}
// a second finger came down: the first finger's stroke was the start of a pinch, so take it back
function cancelStroke() {
  if (!P.active) return;
  clearTimeout(P.timer);
  P.active = false;
  if (P.changed || P.op) { restore(P.snapshot); G.moves = P.moves0; refresh(true); }
  P.changed = false; P.trail = []; P.path = []; P.op = null;
}
function setupZoom(area) {
  area.addEventListener('wheel', ev => {
    ev.preventDefault(); // the page itself never scrolls or zooms
    if (!G.level || G.solved || overlayOpen()) return;
    const d = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1);
    const f = Math.exp(-Math.max(-300, Math.min(300, d)) * (ev.ctrlKey ? .01 : .0018)); // ctrl: a trackpad pinch
    zoomAt(ev.clientX, ev.clientY, Z.z * f);
  }, { passive: false });
  // Two fingers anywhere on the play screen (not only over the board: on a phone the second finger often lands near
  // the buttons) make a pinch. These listeners catch the touches on the way down to the board and the buttons, so a
  // pinch never draws, and a button touched as part of a pinch is not pressed.
  const app = $('#app'), pts = Z.touches, two = () => [...pts.values()].slice(0, 2);
  const canPinch = () => G.level && !G.solved && !overlayOpen();
  const startPinch = () => {
    const [a, b] = two();
    Z.pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z: Z.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  // At the zoom limits (and on small levels, which don't zoom), the board still stretches or squeezes a little with
  // the fingers and springs back when they lift, so a pinch always shows it was felt.
  const svg = $('#board');
  const stretch = (k, mx, my) => {
    if (Math.abs(k - 1) < .002) { svg.style.transform = ''; return; }
    const r = svg.getBoundingClientRect();
    svg.style.transition = 'none';
    svg.style.transformOrigin = (mx - r.left).toFixed(0) + 'px ' + (my - r.top).toFixed(0) + 'px';
    svg.style.transform = 'scale(' + k.toFixed(3) + ')';
  };
  const springBack = () => {
    if (!svg.style.transform) return;
    svg.style.transition = 'transform .25s cubic-bezier(.3,1.5,.5,1)'; svg.style.transform = '';
    setTimeout(() => { if (!Z.lock) svg.style.transition = ''; }, 300);
  };
  let eatClicks = 0; // after a pinch, the lifted fingers' clicks press nothing
  app.addEventListener('pointerdown', ev => {
    if (ev.pointerType !== 'touch') return;
    if (ev.isPrimary) { pts.clear(); Z.lock = false; Z.pinch = null; } // a new first finger: nothing is left over from before
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size >= 2 && canPinch()) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (!Z.lock) { cancelStroke(); Sfx.unlock(); }
      Z.lock = true; startPinch();
    } else if (Z.lock) { ev.preventDefault(); ev.stopImmediatePropagation(); } // a finger left over from a pinch draws nothing until all are up
  }, true);
  app.addEventListener('pointermove', ev => {
    if (!pts.has(ev.pointerId)) return;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (!Z.lock) return;
    ev.stopImmediatePropagation();
    if (!Z.pinch || pts.size < 2 || !canPinch()) return;
    const [a, b] = two(), d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const want = Z.pinch.z * d / Z.pinch.d;
    zoomPan(mx - Z.pinch.mx, my - Z.pinch.my);
    zoomAt(mx, my, want);
    Z.pinch.mx = mx; Z.pinch.my = my;
    // past a limit: stretch by part of the extra pinch (at most 20% bigger or 15% smaller)
    const over = want / Z.z, k = over > 1 ? Math.min(1.2, 1 + (over - 1) * .35) : Math.max(.85, 1 - (1 - over) * .35);
    stretch(k, mx, my);
    // fully stretched: count from here, so turning the pinch around answers at once
    const top = 1 + .2 / .35, bottom = 1 - .15 / .35;
    if (over > top || over < bottom) { Z.pinch.z = Z.z * (over > top ? top : bottom); Z.pinch.d = Math.max(20, d); }
  }, true);
  const up = ev => {
    if (!pts.delete(ev.pointerId)) return;
    if (pts.size >= 2) startPinch(); else Z.pinch = null;
    if (Z.lock) { ev.stopImmediatePropagation(); springBack(); eatClicks = performance.now() + 400; }
    if (!pts.size) Z.lock = false;
  };
  app.addEventListener('pointerup', up, true);
  app.addEventListener('pointercancel', up, true);
  app.addEventListener('click', ev => { if (Z.lock || performance.now() < eatClicks) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  area.addEventListener('gesturestart', e => e.preventDefault()); // older iPhones: no page zoom on the board
  window.addEventListener('resize', () => setTimeout(applyZoom)); // after the layout has settled
}

// A press acts at once: touching an edge builds (or removes) it straight away, and every edge whose middle
// the finger slides past after that joins in. Presses are caught over the whole play area, so drawing along the outside
// edges works even when the finger is a little off the board.
function setupInput() {
  const area = $('#stage');
  setupZoom(area);
  area.addEventListener('pointerdown', ev => {
    if (G.solved || !G.level || P.active) return;
    Sfx.unlock();
    if (sayLeave) sayLeave(); // playing on: Dr. Brainstein goes away (the touch still counts)
    ev.preventDefault();
    try { area.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    const p = svgPoint(ev);
    Object.assign(P, { active: true, id: ev.pointerId, last: p, sx: ev.clientX, sy: ev.clientY, moved: false,
      kind: ev.button === 2 ? 'x' : G.mode, snapshot: snapshot(), moves0: G.moves, changed: false, op: null, trail: [], path: [], track: [], stopped: false });
    if (G.tipKind === 'mistake') hideTip();
    hover(-1);
    const e0 = nearestEdge(p);
    P.spin = spinnerAt(p); // a tap on a gear's cog turns it, once the finger lifts
    if (e0 >= 0 && P.spin < 0) touchEdge(e0);
    clearTimeout(P.timer);
    // press and hold (touch) marks an X instead
    if (ev.pointerType !== 'mouse' && e0 >= 0 && P.kind !== 'x' && !G.fixed.has(e0) && P.spin < 0) {
      P.timer = setTimeout(() => {
        if (!P.active || P.moved || G.solved) return;
        restore(P.snapshot); G.moves = P.moves0; P.trail = []; P.path = [e0]; P.changed = false; P.op = 'held';
        applyTap(e0, 'x');
        if (navigator.vibrate) navigator.vibrate(12);
      }, 450);
    }
  });
  area.addEventListener('pointermove', ev => {
    if (!P.active) { if (ev.pointerType === 'mouse' && G.level && !G.solved && !overlayOpen()) { const p = svgPoint(ev), si = spinnerAt(p); hover(si >= 0 ? -1 : nearestEdge(p)); G.spinEls.forEach((x, i) => x.holder.classList.toggle('hov', i === si)); } return; }
    if (ev.pointerId !== P.id || P.op === 'held' || P.stopped || G.solved) return; // once the fence is closed, the finger draws no more
    const p = svgPoint(ev);
    if (!P.moved && Math.hypot(ev.clientX - P.sx, ev.clientY - P.sy) >= 9) { P.moved = true; clearTimeout(P.timer); }
    const dx = p.x - P.last.x, dy = p.y - P.last.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (0.08 * S)));
    for (let k = 1; k <= n; k++) {
      const q = { x: P.last.x + dx * k / n, y: P.last.y + dy * k / n };
      P.track.push(q);
      const e = edgeUnder(q);
      if (e >= 0 && e !== P.path[P.path.length - 1]) touchEdge(e);
      if (P.stopped) break;
    }
    P.last = p;
  });
  const end = ev => {
    if (!P.active || ev.pointerId !== P.id) return;
    clearTimeout(P.timer);
    P.active = false;
    if (!P.moved && P.path.length === 1 && G.fixed.has(P.path[0]) && !G.solved) oldNudge(P.path[0]); // a tap on an old fence
    if (!P.moved && P.path.length === 1 && G.iron.has(P.path[0]) && P.spin < 0 && !G.solved) ironNudge(P.path[0]); // or on a gear's iron
    if (!P.moved && P.spin >= 0 && !G.solved) spinTap(P.spin);
    finishGesture();
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
  area.addEventListener('pointerleave', () => { if (!P.active) hover(-1); });
  area.addEventListener('contextmenu', e => e.preventDefault());
}
let hovered = -1;
function hover(e) {
  if (e === hovered) return;
  if (hovered >= 0 && G.edgeEls[hovered]) G.edgeEls[hovered].g.classList.remove('hover');
  hovered = e;
  if (e >= 0 && !G.fixed.has(e) && !G.iron.has(e)) G.edgeEls[e].g.classList.add('hover');
}
// the gear under the pointer (on its cog, in the middle of the tile; its sides are edges to build on), or -1
function spinnerAt(p) {
  const sp = G.board.spinners.find(x => { const c = G.board.cells[x.cell]; return Math.hypot(p.x - c.x * S, p.y - c.y * S) < .6 * S; });
  return sp ? sp.i : -1;
}
// tapping a gear's iron: a padlock pops up and it clunks (tap the cog to turn it)
function ironNudge(e) {
  const E = G.board.edges[e], A = G.board.verts[E.a], B = G.board.verts[E.b];
  drawPadlock(G.layers.gFx, (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
  Sfx.clunk();
}
// A tap on a gear turns its iron 60° clockwise. It is a move: the walkers take their turn. The iron leaves its old
// sides empty; where it lands it takes the place of the player's fence (knocked off: its bolt gets its power back),
// X mark or maybe fence.
function spinTap(i) {
  if (G.solved) return;
  if (G.cry) cancelCry();
  G.undo.push(snapshot()); if (G.undo.length > 400) G.undo.shift();
  const sp = G.board.spinners[i], was = new Set(Engine.spinIron(sp, G.rot[i]));
  G.rot[i] = (G.rot[i] + 1) % 6;
  const now = Engine.spinIron(sp, G.rot[i]), knocked = now.filter(e => !was.has(e) && G.st[e] === 1);
  was.forEach(e => { if (!now.includes(e)) G.st[e] = 0; });
  now.forEach(e => { G.st[e] = 1; });
  G.iron = Engine.ironSet(G.board, G.rot);
  knocked.forEach(knockFence);
  Rec.ev('S', i);
  G.moves++; G.turns++; stepWalkers();
  const s = G.spinEls[i], token = G.loadToken;
  s.q++; G.spinQ++;
  const next = () => spinTurn(s, n => Sfx[n](), () => {
    if (token !== G.loadToken) return;
    s.q--; G.spinQ--;
    if (s.q > 0) { next(); return; }
    if (s.vis !== G.rot[i]) spinSet(s, G.rot[i]);
    if (!G.spinQ) { refresh(); checkClosure(); }
  }, () => { if (token === G.loadToken) knockOff(); });
  if (s.q === 1) next();
  refresh(true);
}
// A fence the gear's iron is turning onto: it stays in sight until the iron lands on it, then pops off (knockOff).
function knockFence(e) {
  const E = G.board.edges[e], A = G.board.verts[E.a], B = G.board.verts[E.b];
  const g = el('g', { class: 'knock' }, G.layers.gFx);
  fenceLines(A, B, [g, g, g, g]).forEach((l, k) => { if (k) l.classList.add('on'); else l.remove(); }); // no glow: it is not blurred here
  g.dataset.x = ((A.x + B.x) / 2 * S).toFixed(1); g.dataset.y = ((A.y + B.y) / 2 * S).toFixed(1);
  G.fx = G.fx || {}; (G.fx.knocks = G.fx.knocks || []).push(g);
}
function knockOff() {
  const list = (G.fx && G.fx.knocks) || [];
  if (!list.length) return;
  G.fx.knocks = [];
  Sfx.knock();
  list.forEach(g => {
    const x = +g.dataset.x, y = +g.dataset.y;
    burst(x, y, ['#BDEBFF', '#ffffff', '#5DBDF5'], 7, 'spark');
    g.style.transformOrigin = x + 'px ' + y + 'px'; g.style.transformBox = 'view-box';
    g.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: 'translate(10px,-22px) rotate(35deg)', opacity: 0 }], { duration: 380, easing: 'ease-out' }).onfinish = () => g.remove();
  });
}
// the turns of gear i that put its iron where the answer has it, and how many taps it is from there
const spinGoals = i => G.solRot ? Engine.sameTurns(G.board.spinners[i], G.solRot[i]) : [];
const spinTaps = i => Math.min(6, ...spinGoals(i).map(r => (r - G.rot[i] + 6) % 6));

/* ================= actions ================= */
// The player flips the switch. Flipping to X while the level 1 guide is showing means they are playing on their
// own: the guide and its hand go away (the guide would otherwise flip the switch back to fence).
function pickMode(m) {
  if (xTry === 'pick' && m === 'x') { setMode(m); xTryMark(); return; } // the X try: they tapped X mark as asked
  if (m !== 'fence' && (G.guide || (G.hintTarget && G.hintTarget.guide))) { G.guide = null; if (G.hintTarget && G.hintTarget.guide) clearHint(); }
  setMode(m);
}
function setMode(m) {
  G.mode = m;
  $('#modeFence').classList.toggle('sel', m === 'fence');
  $('#modeX').classList.toggle('sel', m === 'x');
  $('#modeMaybe').classList.toggle('sel', m === 'maybe');
  Sfx.click();
}
// Undo takes back the last gesture and walks the walkers back with it. It still counts as one move for the score.
function undo() {
  if (G.solved) return;
  if (!G.undo.length) { toast('Nothing to undo'); return; }
  restore(G.undo.pop());
  Rec.ev('U');
  G.moves++;
  clearHint();
  Sfx.erase();
  refresh(true);
  G.wasClosedKey = '';
}
// Restart button: clears the board and puts the walkers back. Undo brings everything back.
function resetLevel() {
  if (G.solved) return;
  const starts = G.board.spinners.map(sp => sp.start), fresh = Engine.spinState(G.board, Engine.startState(G.board, G.level.fixed), starts);
  const dirty = G.st.some((v, e) => v !== fresh[e]) || G.actors.some(a => { const s = Engine.moverStart(a); return a.cell !== a.startCell || a.idx !== s.idx || a.dir !== s.dir; });
  if (!dirty) { toast('Already fresh!'); return; }
  if (G.cry) cancelCry();
  G.undo.push(snapshot());
  Rec.ev('R');
  G.st.set(fresh); G.rot = starts; G.iron = Engine.ironSet(G.board, starts); G.spinEls.forEach((x, i) => spinSet(x, starts[i])); G.spinQ = 0;
  if (G.fx && G.fx.knocks) { G.fx.knocks.forEach(k => k.remove()); G.fx.knocks = []; }
  G.actors.forEach(a => { const s = Engine.moverStart(a); a.idx = s.idx; a.dir = s.dir; a.cell = a.startCell; a.anim = null; a.pos = cellXY(a.cell); placeActor(a, a.pos); updateFacing(a); });
  G.moves++;
  clearHint(); refresh(true); Sfx.erase();
  G.wasClosedKey = '';
  toast('Board cleared. Undo brings it back.');
}

/* ================= hints: one edge at a time, shown by a hand that taps it ================= */
function clearHint() {
  if (G.layers) { G.layers.gHint.innerHTML = ''; G.layers.gHand.innerHTML = ''; }
  G.hintTarget = null;
  if (G.showSol) drawSolution();
}
// Stuck: on tutorial levels the hand shows the next fence for free after a few seconds. On the other levels the
// hand taps the Hint button. Either way the level's tip (if it has one) drops down at the top, once.
let lastInputAt = performance.now();
function setNudge(on) { const b = document.getElementById('hintBtn'); if (b) b.classList.toggle('nudge', on); }
function stuckTip() { if (!G.tipShown && G.level.tips.length && !G.tipKind) { G.tipShown = true; showTip(0); } }
function checkIdle() {
  if (!G.level || G.solved || overlayOpen() || G.hintTarget) { setNudge(false); return; }
  const idle = performance.now() - lastInputAt;
  if (isGuided()) {
    if (!G.guideStarted) { if (idle > 3000 && !document.getElementById('talk').classList.contains('talking')) startGuide(); return; }
    if (G.guide) { guideNext(); return; } // still guiding (the hand comes back if something else hid it)
  } else if (G.level.tutorial) {
    if (idle > 6000) { hint(true); stuckTip(); lastInputAt = performance.now(); }
    return;
  }
  if (idle < (G.level.bonus ? 30000 : 15000)) return;
  setNudge(true);
  stuckTip();
}
function walkerPathEdges() {
  const set = new Set();
  G.actors.filter(a => a.mode !== 'static').forEach(a => a.route.forEach((c, i) => {
    if (a.mode !== 'loop' && i === a.route.length - 1) return;
    const e = Engine.edgeBetween(G.board, c, a.route[(i + 1) % a.route.length]);
    if (e >= 0 && !G.fixed.has(e)) set.add(e);
  }));
  return set;
}
// An electric spark for a loose fence end: a glow, a white-hot core and little zigzag crackles that flicker.
const SPARK_RAYS = [[-20, 9.5, 1], [48, 6, -1], [118, 8.5, 1], [196, 6.5, -1], [262, 9, -1]]; // [angle, length, which way it kinks]; uneven on purpose
function drawSpark(g) {
  g = el('g', { transform: 'scale(1.35)' }, g);
  el('circle', { r: 7, class: 'glow' }, g);
  const rays = el('g', { class: 'rays' }, g);
  const d = SPARK_RAYS.map(([a, L, k]) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), p = (t, w) => (c * t - s * w).toFixed(1) + ' ' + (s * t + c * w).toFixed(1); return 'M' + p(2.6, 0) + 'L' + p(L * .55, 1.6 * k) + 'L' + p(L * .62, -.4 * k) + 'L' + p(L, .5 * k); }).join('');
  el('path', { d, class: 'under' }, rays); el('path', { d, class: 'over' }, rays);
  el('circle', { r: 3, class: 'core' }, g);
}

// A cartoon pointing hand (placeholder art): white glove, dark outline, fingertip at (0, 0), leaning to the right
// by `tilt` degrees (0 = straight).
function drawHand(parent, tilt = -28) {
  const g = el('g', { class: 'hand', transform: 'rotate(' + tilt + ')' }, parent);
  const shapes = (cls, cuffCls) => {
    el('rect', { x: -4.6, y: 0, width: 9.2, height: 24, rx: 4.6, class: cls }, g);
    el('rect', { x: -7, y: 15, width: 24, height: 20, rx: 8, class: cls }, g);
    el('ellipse', { cx: -7, cy: 24, rx: 6.2, ry: 4.2, transform: 'rotate(-35 -7 24)', class: cls }, g);
    el('rect', { x: -5, y: 32, width: 21, height: 8, rx: 2.5, class: cuffCls || cls }, g);
  };
  shapes('hand-out');
  shapes('hand-fill', 'hand-cuff');
  el('path', { d: 'M5 16.5v6M10.5 17v5.5M-4.5 32h20', class: 'hand-line' }, g);
  return g;
}
const HINT_V = { fence: 1, x: 2, remove: 0 };
// One edge to change: it glows, a dashed ghost shows the fence to build (red dots: the fence to take away),
// and the hand taps it. A dashed ring marks the bolt tile or corner the reason comes from.
function pointAt(p) {
  if (p.spin != null) { pointSpin(p); return; }
  clearHint();
  const E = G.board.edges[p.e], A = G.board.verts[E.a], B = G.board.verts[E.b];
  const x1 = A.x * S, y1 = A.y * S, x2 = B.x * S, y2 = B.y * S, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const gH = G.layers.gHint;
  // the dashed ring marks the bolt tile the hint counts from; never a zombie, robot or empty tile (a ring there reads as "fence this one tile in")
  if (p.cell != null && G.board.cells[p.cell].clue != null) el('polygon', { points: hexPts(G.board.cells[p.cell], .88), class: 'hint-ring' }, gH);
  if (p.vert != null) { const V = G.board.verts[p.vert]; el('circle', { cx: V.x * S, cy: V.y * S, r: 11, class: 'hint-ring' }, gH); }
  el('line', { x1, y1, x2, y2, class: 'hint-line' + (p.v === 'remove' ? ' wrong' : '') }, gH);
  if (p.v === 'fence') el('line', { x1, y1, x2, y2, class: 'hint-ghost' }, gH);
  // also: more edges that glow the same way without the hand (level 1 guide); building any one of them counts
  (p.also || []).filter(e => e !== p.e).forEach(e => {
    const F = G.board.edges[e], C = G.board.verts[F.a], D = G.board.verts[F.b], c = { x1: C.x * S, y1: C.y * S, x2: D.x * S, y2: D.y * S };
    el('line', { ...c, class: 'hint-line' }, gH); if (p.v === 'fence') el('line', { ...c, class: 'hint-ghost' }, gH);
  });
  const g = el('g', { class: 'hand-at', transform: `translate(${mx.toFixed(1)} ${my.toFixed(1)})` }, G.layers.gHand);
  el('circle', { class: 'tap-ring', r: 9 }, g);
  drawHand(el('g', { class: 'hand-move' }, el('g', { transform: 'scale(1.25)' }, g)));
  // the switch at the bottom follows, so one plain tap does it (a tap in fence mode also takes a fence or X away)
  const mode = p.v === 'x' ? 'x' : 'fence'; // an X hint (beside a zero) flips the switch to X, and back once it is placed
  if (G.mode !== mode) setMode(mode);
  G.hintTarget = { e: p.e, v: HINT_V[p.v], timing: !!p.timing, turns: G.turns, guide: !!p.guide, any: p.also ? [...new Set([p.e, ...p.also])] : null, keepMode: !!p.keepMode, xTry: !!p.xTry, after: p.after || null };
  if (!p.free) Sfx.hint();
}
// A gear in the wrong turn: a dashed ring round it and the hand taps it until its iron fits.
function pointSpin(p) {
  clearHint();
  const c = G.board.cells[G.board.spinners[p.spin].cell], x = c.x * S, y = c.y * S;
  el('polygon', { points: hexPts(c, .88), class: 'hint-ring' }, G.layers.gHint);
  const g = el('g', { class: 'hand-at', transform: `translate(${x.toFixed(1)} ${(y + 4).toFixed(1)})` }, G.layers.gHand);
  el('circle', { class: 'tap-ring', r: 9 }, g);
  drawHand(el('g', { class: 'hand-move' }, el('g', { transform: 'scale(1.25)' }, g)));
  G.hintTarget = { spin: p.spin, turns: G.turns };
  if (!p.free) Sfx.hint();
}
// Developer trace view only: highlight every edge of a deduction step.
function showHint(h) {
  clearHint();
  const gH = G.layers.gHint;
  for (const { e, v } of h.edges) {
    const E = G.board.edges[e], A = G.board.verts[E.a], B = G.board.verts[E.b];
    el('line', { x1: A.x * S, y1: A.y * S, x2: B.x * S, y2: B.y * S, class: 'hint-line' + (v === 'x' ? ' wrong' : '') }, gH);
  }
  if (h.cell != null) el('polygon', { points: hexPts(G.board.cells[h.cell], .88), class: 'hint-ring' }, gH);
  if (h.vert != null) { const V = G.board.verts[h.vert]; el('circle', { cx: V.x * S, cy: V.y * S, r: 11, class: 'hint-ring' }, gH); }
}
// Walker levels: once every fence off the walkers' paths is right (one extra "spare" fence allowed), try every
// order of moves and return the first move of the quickest finish. Placing and removing a spare fence gives the
// walkers two extra steps, so a spare is part of the search.
function timingMove() {
  const sol = G.solSt, paths = walkerPathEdges(), b = G.board;
  if (b.spinners.some(sp => !spinGoals(sp.i).includes(G.rot[sp.i]))) return null;
  let spare = -1;
  for (let e = 0; e < sol.length; e++) {
    if (G.iron.has(e)) continue; // the gears are right, so their iron is
    const on = G.st[e] === 1, want = sol[e] === 1;
    if (G.st[e] === 2 && want) return null;
    if (on === want || (want && paths.has(e))) continue;
    if (on && !paths.has(e) && spare < 0) { spare = e; continue; }
    return null;
  }
  if (spare < 0) { // a free edge away from the fence, so the spare never touches it
    const sdeg = new Int8Array(b.verts.length);
    b.edges.forEach(E => { if (sol[E.i] === 1) { sdeg[E.a]++; sdeg[E.b]++; } });
    const ok = E => sol[E.i] !== 1 && !paths.has(E.i) && G.st[E.i] === 0 && !b.cells[E.c0].nearGear && !(E.c1 >= 0 && b.cells[E.c1].nearGear);
    spare = b.edges.findIndex(E => ok(E) && !sdeg[E.a] && !sdeg[E.b]);
    if (spare < 0) spare = b.edges.findIndex(ok);
  }
  const keys = [...paths].filter(e => sol[e] === 1);
  if (spare >= 0) keys.push(spare);
  const movers = G.actors.filter(a => a.mode !== 'static'), sitters = G.actors.filter(a => a.mode === 'static').map(a => ({ type: a.type, cell: a.cell }));
  const shaped = st => keys.every(e => (st[e] === 1) === (sol[e] === 1));
  const solved = (st, ms) => Engine.analyze(b, st, sitters.concat(ms.map((m, i) => ({ type: movers[i].type, cell: m.route[m.idx] }))), G.iron).solved;
  const key = (st, ms) => keys.map(e => (st[e] === 1 ? 1 : 0)).join('') + ms.map(m => m.idx + (m.dir > 0 ? '+' : '-')).join('');
  let frontier = [{ st: G.st.slice(), ms: movers.map(a => ({ route: a.route, mode: a.mode, idx: a.idx, dir: a.dir })), first: null }];
  const seen = new Set([key(frontier[0].st, frontier[0].ms)]);
  for (let depth = 0; depth < 30 && frontier.length; depth++) {
    const next = [];
    for (const s of frontier) for (const e of keys) {
      const st = s.st.slice(); st[e] = st[e] === 1 ? 0 : 1;
      const ms = s.ms.map(m => { const r = Engine.moverNext(b, st, m); return { route: m.route, mode: m.mode, idx: r.idx, dir: r.dir }; });
      const first = s.first || { e, v: st[e] === 1 ? 'fence' : 'remove' };
      if (shaped(st) && solved(st, ms)) return first;
      const k = key(st, ms);
      if (seen.has(k)) continue;
      seen.add(k);
      if (seen.size > 80000) return null;
      next.push({ st, ms, first });
    }
    frontier = next;
  }
  return null;
}
// Hint button: one edge at a time, shown by the hand. The player makes the move.
// free: the tutorial helper (not counted as a hint): it simply carries the fence on around the loop.
// sure: the player already said yes to losing the hint star (see askHint)
function hint(free, sure) {
  if (G.solved || !G.level) return;
  if (!free && !sure && G.solSt && G.hints === G.par.hints) { askHint(); return; } // this hint would lose the hint star: ask first
  Sfx.unlock();
  const sol = G.solSt;
  if (!sol) { toast('No unique solution: no hints available'); return; }
  if (!free) G.hints++;
  Rec.ev(free ? 'h' : 'H');
  if (G.level.moving) { const m = timingMove(); if (m) { pointAt({ ...m, timing: true, free }); return; } }
  const goal = G.goalIron, gearOK = i => spinGoals(i).includes(G.rot[i]);
  for (let e = 0; e < G.st.length; e++) {
    const s = G.st[e];
    if (G.iron.has(e) || (s === 2 && goal.has(e))) continue; // a gear's iron is turned, not built
    if ((s === 1 && sol[e] !== 1) || (s === 2 && sol[e] === 1)) { pointAt({ e, v: 'remove', free }); return; }
  }
  const missing = [];
  for (let e = 0; e < sol.length; e++) if (sol[e] === 1 && G.st[e] !== 1 && !goal.has(e)) missing.push(e);
  const badSpin = G.board.spinners.findIndex(sp => !gearOK(sp.i));
  if (!missing.length) { if (badSpin >= 0) pointAt({ spin: badSpin, free }); else toast('Everything is in place!'); return; }
  const deg = G.an.deg, edge = e => G.board.edges[e];
  const loose = list => list.find(e => deg[edge(e).a] === 1 || deg[edge(e).b] === 1);
  const pick = list => loose(list) ?? list.find(e => deg[edge(e).a] || deg[edge(e).b]) ?? list[0];
  if (free) {
    // on an empty board start between a bolt tile and a baby zombie, then carry on from the loose end
    const zs = new Set(G.actors.filter(a => a.type === 'zombie').map(a => a.cell));
    const byBolt = missing.find(e => { const E = edge(e); return E.c1 >= 0 && [E.c0, E.c1].some(c => zs.has(c)) && [E.c0, E.c1].some(c => G.board.cells[c].clue != null); });
    pointAt({ e: loose(missing) ?? byBolt ?? pick(missing), v: 'fence', free: true });
    return;
  }
  // the next fence the deductions find from the player's board (X-only steps are skipped: they are just notes)
  const hs = Engine.humanSolve(G.board, { zombies: staticOf('zombie'), robots: staticOf('robot'), initial: G.st.map((v, e) => v === 3 || (G.iron.has(e) && !G.board.spinners.every(sp => gearOK(sp.i))) ? 0 : v), walkers: G.actors.filter(a => a.mode !== 'static').map(a => ({ type: a.type, route: a.route })) });
  const paths = G.level.moving ? walkerPathEdges() : null;
  const f = focusMove(hs, sol, paths, pick);
  if (f) { pointAt(f); return; }
  let held = null;
  for (const step of hs.steps) {
    // a gear's iron is known here (or the step tries the gear's turns): if it is not turned that way yet, the hand taps the gear
    const si = G.board.spinners.findIndex(sp => (step.cell === sp.cell && /^spin/.test(step.rule)) || step.edges.some(x => x.v === 1 && Engine.spinIron(sp, G.solRot[sp.i]).includes(x.e)));
    if (si >= 0 && !gearOK(si)) { pointAt({ spin: si }); return; }
    const fences = step.edges.filter(x => x.v === 1 && G.st[x.e] !== 1 && sol[x.e] === 1 && !goal.has(x.e)).map(x => x.e);
    if (!fences.length) continue;
    const off = paths ? fences.filter(e => !paths.has(e)) : fences; // a gap on a walker's path waits until last
    if (!off.length) { if (!held) held = { step, e: pick(fences) }; continue; }
    pointAt({ e: pick(off), v: 'fence', cell: step.cell, vert: step.vert });
    return;
  }
  if (held) { pointAt({ e: held.e, v: 'fence', cell: held.step.cell, vert: held.step.vert }); return; }
  pointAt({ e: pick(missing), v: 'fence' }); // no named deduction from here: show a fence of the answer
}
// The level's key idea comes first: while the part a level teaches (its focus, set in tools/importlevels.js) is
// not on the board yet, the Hint button shows that part before anything else. A zero is shown with an X on one of
// its sides (once per zero); the others with a fence of the answer.
function focusMove(hs, sol, paths, pick) {
  const L = G.level, b = G.board;
  const want = e => sol[e] === 1 && G.st[e] !== 1 && !G.goalIron.has(e) && !(paths && paths.has(e)); // gaps on a walker's path wait until last
  const fencesOf = c => b.cells[c].edges.filter(want);
  const fromStep = test => { for (const s of hs.steps) if (test(s)) { const es = s.edges.filter(x => x.v === 1).map(x => x.e).filter(want); if (es.length) return { e: pick(es), v: 'fence', cell: s.cell, vert: s.vert }; } return null; };
  const inside = new Set(L.solution || []);
  for (const k of L.focus || []) {
    let m = null;
    if (k === 'robot') {
      const zs = staticOf('zombie'), rs = new Set(staticOf('robot'));
      const es = b.edges.filter(E => E.c1 >= 0 && want(E.i) && ((zs.includes(E.c0) && rs.has(E.c1)) || (zs.includes(E.c1) && rs.has(E.c0)))).map(E => E.i);
      if (es.length) m = { e: pick(es), v: 'fence' };
    } else if (k === 'zero') {
      const c = b.cells.find(c => c.shown === 0 && !c.edges.some(e => G.st[e] === 2) && c.edges.some(e => G.st[e] === 0));
      if (c) m = { e: c.edges.find(e => G.st[e] === 0), v: 'x', cell: c.i };
    } else if (k === 'shared') {
      const es = b.edges.filter(E => E.c1 >= 0 && want(E.i) && b.cells[E.c0].clue != null && b.cells[E.c1].clue != null).map(E => E.i);
      if (es.length) m = { e: pick(es), v: 'fence', cell: b.edges[es[0]].c0 };
    } else if (k === 'outside') {
      const c = b.cells.find(c => c.clue && !inside.has(c.i) && fencesOf(c.i).length);
      if (c) m = { e: pick(fencesOf(c.i)), v: 'fence', cell: c.i };
    } else if (/^\d$/.test(k)) {
      const c = b.cells.find(c => c.shown === +k && fencesOf(c.i).length);
      if (c) m = { e: pick(fencesOf(c.i)), v: 'fence', cell: c.i };
    } else if (k === 'spin') {
      const i = b.spinners.findIndex(sp => !spinGoals(sp.i).includes(G.rot[sp.i]));
      if (i >= 0) m = { spin: i };
    } else if (k === 'corner') m = fromStep(s => s.vert != null);
    else if (k === 'inside') m = fromStep(s => ['known', 'spread', 'side'].includes(s.rule));
    if (m) return m;
  }
  return null;
}
/* ================= turn-based walking ================= */
// Called once for every fence placed or removed. Each walker steps to the next tile of its route, or spends
// the turn turning around when it is at the end of its route or a fence is in the way.
function stepWalkers() {
  let stepped = false, turned = false;
  const now = performance.now();
  for (const a of G.actors) {
    if (a.mode === 'static') continue;
    const r = Engine.moverNext(G.board, G.st, a);
    a.dir = r.dir;
    if (r.moved) {
      const from = a.pos || cellXY(a.cell);
      a.idx = r.idx; a.cell = a.route[r.idx];
      a.anim = { fx: from.x, fy: from.y, t0: now, dur: 210 };
      stepped = true;
    } else if (r.turned) { a.anim = { turn: true, fx: cellXY(a.cell).x, fy: cellXY(a.cell).y, t0: now, dur: 190 }; turned = true; }
    if (a.arrowEl) { a.arrowEl.remove(); a.arrowEl = null; } // gone as the walker sets off; tick shows the next one on landing
    updateFacing(a);
  }
  if (stepped) Sfx.step(); else if (turned) Sfx.turn();
}
function tick(now) {
  requestAnimationFrame(tick);
  stepParticles(now);
  if (!G.level) return;
  for (const a of G.actors) {
    if (!a.anim) continue;
    // a frame's timestamp can be slightly earlier than the start time (seen in Firefox), so never let t go below 0
    const t = Math.max(0, Math.min(1, (now - a.anim.t0) / a.anim.dur)), k = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const B = cellXY(a.cell), hop = Math.sin(Math.PI * t) * (a.anim.turn ? 5 : 8);
    a.pos = { x: a.anim.fx + (B.x - a.anim.fx) * k, y: a.anim.fy + (B.y - a.anim.fy) * k };
    placeActor(a, { x: a.pos.x, y: a.pos.y - hop });
    if (t >= 1) { a.anim = null; a.pos = B; placeActor(a, B); if (!G.solved) showArrow(a); }
  }
}

/* ================= win ================= */
function loopOrder() {
  const b = G.board, on = b.edges.filter(e => G.st[e.i] === 1);
  if (!on.length) return [];
  const order = [on[0].a]; let prev = -1, cur = on[0].a, guard = 0;
  do {
    const nxt = b.verts[cur].edges.find(e => G.st[e] === 1 && e !== prev);
    if (nxt == null) break;
    const E = b.edges[nxt]; prev = nxt; cur = E.a === cur ? E.b : E.a; order.push(cur);
  } while (cur !== order[0] && guard++ < 1000);
  return order;
}
// The hint that would go over the level's allowance (G.par.hints, usually 0) asks first: a pop-up over the board
// (the level clock stops while it is open). Yes gives the hint and loses the star; No keeps it. Later hints don't ask.
function askHint() {
  const n = G.par.hints;
  $('#hintAskText').textContent = n ? 'You have used your ' + (n === 1 ? 'free hint' : n + ' free hints') + '. Another hint loses the hint star. Use one anyway?' : 'A hint loses the hint star. Use one anyway?';
  Sfx.click(); openOv('hintOv');
}
// Stars: one each, left to right, for finishing within the time target, within the move target and without a hint
// (the time, moves and hints numbers sit under them in the same order). A win can have 0 stars.
function starsGot(secs) { return [secs <= G.par.secs, G.moves <= G.par.moves, G.hints <= G.par.hints]; }
// the panel under the stars that lists what was missed; a hover or tap on an empty star stops it hiding by itself
// the three star goals, in star order (time, moves, no hint), each with the icon of its number on the win screen
function goalLines() { const t = G.par.secs; return [[icon('clock'), 'Win within ' + (t < 60 ? t + ' seconds' : fmtTime(t))], [icon('hand'), 'Win in ' + G.par.moves + ' moves or fewer'], [icon('bulb'), G.par.hints ? 'Win with ' + G.par.hints + ' hint' + (G.par.hints > 1 ? 's' : '') + ' or fewer' : 'Win without a hint']]; }
// the star button at the top during play: lists the goals, greying out any already lost
function goalTip(on) {
  const t = $('#goalTip'); if (!t) return;
  if (on) {
    const now = G.pausedAt || performance.now(), lost = [(now - G.t0) / 1000 > G.par.secs, G.moves > G.par.moves, G.hints > G.par.hints];
    t.innerHTML = goalLines().map(([ic, x], k) => '<div' + (lost[k] ? ' class="lost"' : '') + '>' + ic + '<span>' + x + '</span></div>').join('');
  }
  t.classList.toggle('show', on); $('#goalBtn').setAttribute('aria-expanded', on);
}
function starTip(on) { const t = $('#starTip'); if (t) t.classList.toggle('show', on); if (on) { G.starTipSeen = true; clearInterval(G.starShakeI); } }
function win() {
  G.solved = true;
  hover(-1); clearHint(); hideTip(); hushVillain(); setNudge(false);
  zoomOut(); // pull back to see the whole fence light up
  const L = G.level, secs = Math.round((performance.now() - G.t0) / 1000), bonusWasOpen = bonusOpen(), got = starsGot(secs), stars = got.filter(Boolean).length;
  const old = progress[L.id] || {};
  Rec.end('won', { secs, stars });
  progress[L.id] = { done: true, best: Math.min(secs, old.best || 1e9), stars: Math.max(stars, old.stars || 0) };
  store.set('progress', progress);
  // the solved look: brighter, thicker fence, lit grass inside, four lights running around the wire
  const svg = $('#board'), an = G.an;
  svg.classList.add('won');
  G.litEls.forEach((t, i) => t.classList.toggle('inside', !!an.inside[i]));
  G.tuftEls.forEach((t, i) => { if (t && an.inside[i]) t.style.stroke = '#2F7C90'; });
  updateArrows(); // G.solved is set, so this clears the arrows and turn marks
  const order = loopOrder();
  if (order.length > 2) {
    const d = 'M' + order.slice(0, -1).map(v => (G.board.verts[v].x * S).toFixed(1) + ' ' + (G.board.verts[v].y * S).toFixed(1)).join('L') + 'Z';
    for (const cls of ['tail', 'tail2', 'head', 'corel']) el('path', { d, pathLength: 100, class: 'run ' + cls }, G.layers.gRuns);
  }
  G.actors.forEach(a => { if (a.type === 'zombie') a.el.classList.add('cheer'); });
  Sfx.powerUp(); setTimeout(() => Sfx.charged(), 380);
  // the whole fence flashes, a shock ring rolls out over the board and the babies sparkle
  setTimeout(() => {
    if (!G.solved) return;
    svg.classList.remove('flash'); void svg.getBoundingClientRect(); svg.classList.add('flash');
    const [bx, by, bw, bh] = Z.base, vb = { width: bw, height: bh }, cx = bx + bw / 2, cy = by + bh / 2; // the whole board, zoomed or not
    for (const [d, w] of [[0, 5], [130, 3]]) setTimeout(() => { const r = el('circle', { cx, cy, r: Math.max(vb.width, vb.height) * .05, class: 'shock', 'stroke-width': w }, G.layers.gFx); setTimeout(() => r.remove(), 900); }, d);
    Sfx.boom();
    G.actors.filter(a => a.type === 'zombie').forEach((a, k) => setTimeout(() => { const p = cellXY(a.cell); burst(p.x, p.y - 20, ['#FFD23F', '#ffffff', '#ff9ec0'], 10, 'star'); }, 200 + k * 110));
  }, 420);
  G.actors.filter(a => a.type === 'zombie').forEach((a, k) => setTimeout(() => { const p = cellXY(a.cell); burst(p.x, p.y - 20, ['#ff7fa6', '#ffb3c9', '#ffd23f'], 6, 'heart'); }, 250 + k * 140));
  const loadToken = G.loadToken;
  // then each robot walks up to the fence, touches it, gets a shock and is left burnt gray
  const robotsDone = robotsTouchFence(loadToken);
  // the solved board stays for a moment, then the purple screen drops down
  setTimeout(() => {
    if (loadToken !== G.loadToken) return;
    const list = campaign(), last = G.idx >= list.length - 1, bonusNew = !bonusWasOpen && bonusOpen();
    // beating the Genius level (Brainstein's Lair) gets its own finish: gold title, a crown on the zombie
    const genius = !!L.bonus && !playLevel;
    $('#winOv').classList.toggle('genius', genius);
    // the title hops in letter by letter
    $('#winTitle').innerHTML = [...(genius ? 'You’re a genius!' : 'Zombies saved!')].map((ch, i) => '<span style="animation-delay:' + (.42 + i * .04).toFixed(2) + 's">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>').join('');
    $('#winOf').textContent = genius ? 'Genius level' : levelLabel(L);
    $('#winNote').textContent = playLevel ? 'Your level works!' : genius ? 'You beat Brainstein and saved every baby zombie!' : bonusNew ? 'Bonus level unlocked: Brainstein’s Lair!' : last ? 'That was the last one. Thanks for playtesting!' : '';
    $('#winStars').innerHTML = got.map(on => starSVG(on)).join('');
    // short of 3 stars: a white panel lists what was missed, one line each with the same icon as its number
    const need = goalLines().filter((t, k) => !got[k]);
    starTip(false); goalTip(false); $('#starTip').innerHTML = need.map(([ic, t]) => '<div>' + ic + '<span>' + t + '</span></div>').join('');
    // (the goals panel from the star button closes on a win)
    if (stars < 3 && need.length && !playLevel) {
      [...$('#winStars').querySelectorAll(':scope > svg')].forEach((st, k) => { if (!got[k]) st.classList.add('ask'); });
      const live = () => loadToken === G.loadToken && G.solved;
      // the panel never shows by itself: the empty stars give a little shake every few seconds until the player
      // hovers over or taps one to see it
      const shake = () => $('#winStars').querySelectorAll('svg.ask').forEach(st => { st.classList.remove('wiggle'); void st.getBoundingClientRect(); st.classList.add('wiggle'); });
      clearInterval(G.starShakeI); G.starTipSeen = false;
      setTimeout(() => {
        if (!live() || G.starTipSeen) return;
        shake();
        G.starShakeI = setInterval(() => { if (!live() || G.starTipSeen) { clearInterval(G.starShakeI); return; } shake(); }, 3000);
      }, 2300);
    }
    $('#winStats').innerHTML = `<div title="Time">${icon('clock')}<span id="wsTime">${fmtTime(0)}</span></div><div title="Moves">${icon('hand')}<span id="wsMoves">0</span></div><div title="Hints used">${icon('bulb')}${G.hints}</div>`;
    $('#nextBtn').textContent = playLevel ? 'Back to Level Maker' : bonusNew ? 'Bonus' : last ? 'Levels' : 'Next';
    $('#winLevelsBtn').style.display = !playLevel && !bonusNew && last ? 'none' : ''; // Next already says Levels there
    openOv('winOv');
    Sfx.drop(); setTimeout(() => Sfx.win(), 380);
    winParty(got, secs, loadToken);
    brainsteinBye(genius, loadToken);
    renderDev();
  }, Math.max(1500, robotsDone + 900));
}
// After the Genius level: once the stars and buttons have landed (2.5 s), Dr. Brainstein swoops in from the right,
// types out his parting line with his gibberish voice, waits, and zooms off up and away.
function brainsteinBye(on, token) {
  const box = $('#winDoc'), say = $('#winDocSay');
  box.className = ''; say.innerHTML = '';
  if (!on) return;
  const live = () => token === G.loadToken && G.solved && $('#winOv').classList.contains('open');
  const at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, ms);
  // one line per sentence (the | is where the bubble breaks the line)
  const letters = [...'That’s unbelievable!|I’ll be back!'].map(ch => { if (ch === '|') { say.appendChild(document.createElement('br')); return null; } const s = document.createElement('span'); s.textContent = ch; s.style.visibility = 'hidden'; say.appendChild(s); return s; }).filter(Boolean);
  const per = 45, enter = 2500, typeStart = enter + 750, gone = typeStart + letters.length * per + 2600;
  at(enter, () => { box.classList.add('in'); Sfx.whoosh(); });
  at(enter + 550, () => box.classList.add('talk'));
  letters.forEach((s, i) => at(typeStart + i * per, () => { s.style.visibility = ''; if (i % 2 === 0 && s.textContent.trim()) Sfx.blab(per); }));
  at(gone, () => box.classList.remove('talk'));
  at(gone + 180, () => { box.classList.add('out'); Sfx.whoosh(); });
}
// Where a robot at `from` touches the fence on its way to the nearest baby: it goes in a straight line from its tile
// toward the baby's tile, and the first built side on that line (iron too) is in its way. A line through a corner touches
// the corner. If no side is in the way, it is the middle of the nearest side.
function fenceInWay(from) {
  const b = G.board, far = p => Math.hypot(p.x - from.x, p.y - from.y);
  const sides = b.edges.filter(e => G.st[e.i] === 1).map(e => [b.verts[e.a], b.verts[e.b]].map(v => ({ x: v.x * S, y: v.y * S })));
  const closest = list => list.reduce((best, p) => (!best || far(p) < far(best) - .01 ? p : best), null);
  const baby = closest(G.actors.filter(a => a.type === 'zombie').map(a => cellXY(a.cell)));
  const hits = [];
  if (baby) {
    const dx = baby.x - from.x, dy = baby.y - from.y;
    for (const [A, B] of sides) {
      const ex = B.x - A.x, ey = B.y - A.y, ax = A.x - from.x, ay = A.y - from.y, det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-6) continue; // the side runs along the line: the sides that meet it at its corners count instead
      const t = (ax * ey - ay * ex) / det, u = (ax * dy - ay * dx) / det; // how far along the way to the baby, and along the side
      if (t > 0 && t < 1 && u > -.001 && u < 1.001) hits.push({ x: from.x + dx * t, y: from.y + dy * t });
    }
  }
  return closest(hits) || closest(sides.map(([A, B]) => ({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 })));
}
// The win scene for robots: once the power has run round, every robot sets off at the same moment and hops toward the
// nearest baby, touches the fence that is in its way, flickers with the shock, jumps back and is left burnt gray and smoking.
// Returns when (ms after the win) the last robot is burnt, so the win screen can wait for it.
function robotsTouchFence(token) {
  const live = () => G.solved && token === G.loadToken;
  let end = 0;
  // robots that act at the same moment make one sound, not one each
  const heard = {}, sfx = name => { const now = performance.now(); if (now - (heard[name] || -1e9) > 80) { heard[name] = now; Sfx[name](); } };
  G.actors.filter(a => a.type === 'robot').forEach(a => {
    const from = cellXY(a.cell), hit = fenceInWay(from);
    if (!hit) return;
    const dist = Math.hypot(hit.x - from.x, hit.y - from.y), ux = (hit.x - from.x) / dist, uy = (hit.y - from.y) / dist;
    const reach = Math.max(0, dist - 15), to = { x: from.x + ux * reach, y: from.y + uy * reach }; // its face just touches the wire
    const start = 1050, walk = Math.min(1100, Math.max(420, reach * 14));
    const hops = Math.max(1, Math.round(Math.min(reach / 16, walk / 180))); // a robot far away takes longer hops, not a blur of tiny ones
    const shockAt = start + walk, burntAt = shockAt + 620;
    end = Math.max(end, burntAt);
    const at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, ms);
    at(start, () => { if (Math.abs(ux) > .2) a.el.classList.toggle('flip', ux > 0); sfx('step'); glide(a, from, to, walk, hops, 6); });
    at(shockAt, () => {
      sfx('zap');
      const g = el('g', { transform: `translate(${hit.x.toFixed(1)} ${hit.y.toFixed(1)})` }, G.layers.gFx);
      el('path', { d: 'M0 -14 L3.5 -3.5 L14 0 L3.5 3.5 L0 14 L-3.5 3.5 L-14 0 L-3.5 -3.5z', class: 'lzap' }, g);
      setTimeout(() => g.remove(), 600);
      burst(hit.x, hit.y, ['#ffffff', '#8FD8FF', '#FFD23F'], 14, 'star');
      a.el.classList.add('shocked');
      // the flicker: lit up white-blue, normal, lit up... a few times
      const bob = a.el.querySelector('.bob');
      for (let i = 0; i < 6; i++) setTimeout(() => bob.setAttribute('filter', i % 2 ? '' : 'url(#bzapf)'), i * 95);
      setTimeout(() => { if (live()) sfx('zap'); }, 260);
    });
    at(burntAt, () => {
      const bob = a.el.querySelector('.bob');
      bob.setAttribute('filter', 'url(#bburnt)');
      a.el.classList.remove('shocked'); a.el.classList.add('burnt', 'dizzy');
      sfx('fizzle');
      glide(a, to, { x: to.x - ux * 9, y: to.y - uy * 9 }, 200, 1, 7); // knocked back a little
      [0, 260, 560].forEach(d => at(d, () => burst(a.pos.x, a.pos.y - 24, ['#8B8B95', '#6E6E78', '#A3A3AD'], 3, 'smoke')));
    });
  });
  return end;
}
// move a character in a straight line with little hops (win scenes; the turn-based steps use tick)
function glide(a, from, to, dur, hops, height, alive) {
  const t0 = performance.now(), el0 = a.el;
  const step = now => {
    if (a.el !== el0 || !el0.isConnected || (alive && !alive())) return;
    const t = Math.max(0, Math.min(1, (now - t0) / dur)), hop = Math.abs(Math.sin(Math.PI * t * hops)) * height;
    a.pos = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    placeActor(a, { x: a.pos.x, y: a.pos.y - hop });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// Everything on the win screen after it drops in: confetti, stars landing one by one with sparkles, hearts, stats counting up.
const STAR_AT = [.95, 1.3, 1.65]; // seconds after the screen opens that each star lands (matches the CSS)
function winParty(got, secs, token) {
  const ov = $('#winOv'), back = ov.querySelector('.winfx'), front = ov.querySelector('.winfx.front'), live = () => token === G.loadToken && ov.classList.contains('open');
  back.innerHTML = front.innerHTML = '';
  const COLORS = ['#FFD23F', '#FF7FA6', '#7FE0B0', '#7FDBFF', '#ffffff', '#B79CFF'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  // confetti goes behind the words, sparkles and hearts in front
  const piece = (cls, x, y, css) => { const p = document.createElement('i'); p.className = cls; p.style.cssText = 'left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;' + css; (cls.startsWith('confetti') ? back : front).appendChild(p); setTimeout(() => p.remove(), 7000); return p; };
  const at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, ms);
  const W = innerWidth, H = innerHeight;
  // confetti: two cannons from the bottom corners, then a gentle rain from the top
  at(380, () => {
    Sfx.pop();
    for (let i = 0; i < 46; i++) {
      const left = i % 2 === 0, ang = rnd(55, 80) * Math.PI / 180, sp = rnd(.55, 1.05) * H;
      const dx = (left ? 1 : -1) * Math.cos(ang) * sp * .7, dy = -Math.sin(ang) * sp;
      piece('confetti shot', left ? -10 : W + 10, H * .92, '--dx:' + dx.toFixed(0) + 'px;--dy:' + dy.toFixed(0) + 'px;--fall:' + (H * rnd(.35, .6)).toFixed(0) + 'px;--rot:' + rnd(360, 1080).toFixed(0) + 'deg;background:' + COLORS[i % COLORS.length] + ';animation-duration:' + rnd(1.8, 2.6).toFixed(2) + 's;animation-delay:' + rnd(0, .12).toFixed(2) + 's');
    }
  });
  at(900, () => { for (let i = 0; i < 40; i++) piece('confetti rain', rnd(0, W), -20, '--dx:' + rnd(-60, 60).toFixed(0) + 'px;--fall:' + (H + 40).toFixed(0) + 'px;--rot:' + rnd(360, 900).toFixed(0) + 'deg;background:' + COLORS[i % COLORS.length] + ';animation-duration:' + rnd(2.6, 4.2).toFixed(2) + 's;animation-delay:' + rnd(0, 1.8).toFixed(2) + 's'); });
  // each earned star lands with a thump, a sparkle burst and a little shake of the row
  const row = $('#winStars');
  const earned = [0, 1, 2].filter(k => got[k]);
  earned.forEach((k, n) => at(STAR_AT[k] * 1000 + 220, () => {
    Sfx.star(n); // the pitch climbs with each star earned
    const r = row.children[k].getBoundingClientRect(), o = ov.getBoundingClientRect(), x = r.left + r.width / 2 - o.left, y = r.top + r.height / 2 - o.top, size = r.width * (k === 2 ? 1.2 : 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + rnd(-.2, .2), d = rnd(.6, 1) * size; piece('wspark', x, y, '--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;background:' + ['#FFD23F', '#ffffff', '#FFE98A'][i % 3] + ';color:' + ['#FFD23F', '#ffffff', '#FFE98A'][i % 3]); }
    row.classList.remove('thud'); void row.offsetWidth; row.classList.add('thud');
  }));
  // after the last star: a giggle and hearts floating up from the zombie
  const done = (STAR_AT[earned.length ? earned[earned.length - 1] : 0] + .4) * 1000;
  at(done, () => Sfx.giggle());
  for (let i = 0; i < 6; i++) at(done + 150 + i * 380, () => { const h = $('#winOv .hero').getBoundingClientRect(), o = ov.getBoundingClientRect(); piece('wheart', h.left - o.left + h.width * rnd(.3, .7), h.top - o.top + h.height * .18, '--dx:' + rnd(-40, 40).toFixed(0) + 'px;color:' + ['#FF7FA6', '#FFB3C9', '#FF5C8A'][i % 3]); });
  // the time and moves count up
  at(1500, () => {
    const t0 = performance.now(), T = 700, mv = G.moves;
    const step = () => {
      if (!live()) return;
      const k = Math.min(1, (performance.now() - t0) / T), e = 1 - Math.pow(1 - k, 3);
      $('#wsTime').textContent = fmtTime(Math.round(secs * e)); $('#wsMoves').textContent = Math.round(mv * e);
      if (k < 1) { if (Math.random() < .5) Sfx.tick(); requestAnimationFrame(step); }
    };
    requestAnimationFrame(step);
  });
}
const fmtTime = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

/* ================= power effects ================= */
function loopSeq() {
  const order = loopOrder(), seq = [];
  for (let i = 0; i + 1 < order.length; i++) {
    const u = order[i], e = edgeBetweenVerts(u, order[i + 1]);
    if (e >= 0) seq.push({ e, x: G.board.verts[u].x * S, y: G.board.verts[u].y * S });
  }
  return seq;
}
// moves a glowing pulse along the loop; frac = share of the loop to travel
function runAlong(seq, frac, dur, onStep, onEnd) {
  const token = G.fxToken, start = performance.now(), runner = el('circle', { r: 6, class: 'runner' }, G.layers.gFx);
  (function run(now) {
    if (token !== G.fxToken || !runner.isConnected) { runner.remove(); return; }
    // A frame's timestamp can be slightly earlier than `start` (seen in Firefox), so never let t go below 0.
    const t = Math.max(0, Math.min(1, (now - start) / dur)), f = t * seq.length * frac;
    const i = Math.min(seq.length - 1, Math.floor(f)), u = f - i, s0 = seq[i], s1 = seq[(i + 1) % seq.length];
    const x = s0.x + (s1.x - s0.x) * u, y = s0.y + (s1.y - s0.y) * u;
    runner.setAttribute('cx', x.toFixed(1)); runner.setAttribute('cy', y.toFixed(1));
    onStep(t, x, y, runner);
    if (t >= 1) { runner.remove(); onEnd(x, y); return; }
    requestAnimationFrame(run);
  })(start);
}
// Closed but wrong: power starts running around the fence, stalls about halfway, flickers, the board shakes a
// little and grey smoke puffs rise. The fence stays so the player can fix it.
function wrongFence(msg) {
  let seq = loopSeq(); const svg = $('#board');
  if (!seq.length) return;
  // start the pulse just before an iron fence, so the player sees the power go through the iron too
  const firstOld = seq.findIndex(q => G.fixed.has(q.e));
  if (firstOld > 0) { const k = Math.max(0, firstOld - 2); seq = seq.slice(k).concat(seq.slice(0, k)); }
  const token = ++G.fxToken;
  Sfx.powerUp();
  const stall = (x, y) => {
    if (token !== G.fxToken || G.solved) return;
    svg.classList.remove('flicker', 'shake'); void svg.getBoundingClientRect(); svg.classList.add('flicker', 'shake');
    Sfx.fizzle(); Sfx.buzz();
    burst(x, y, ['#AEB7BC', '#D3D9DC'], 4, 'smoke');
    seq.filter((q, i) => i % Math.max(1, Math.round(seq.length / 5)) === 0).forEach((q, i) => setTimeout(() => { if (token === G.fxToken) burst(q.x, q.y, ['#AEB7BC', '#D3D9DC', '#8E989E'], 2, 'smoke'); }, 80 + i * 90));
    setTimeout(() => svg.classList.remove('flicker', 'shake'), 1100);
    setTip(msg, 'mistake');
  };
  // the pulse loses speed as it goes, so it visibly stalls
  runAlong(seq, .5, 800, (t, x, y, r) => { r.setAttribute('r', (6.5 * (1 - t * .45)).toFixed(1)); if (Math.random() < .45) burst(x, y, ['#BDEBFF', '#ffffff'], 1, 'spark'); }, stall);
  // a watchdog in case animation frames are not running (hidden tab): still tell the player
  setTimeout(() => { if (token === G.fxToken && G.tipKind !== 'mistake' && !G.solved && G.an.closed) setTip(msg, 'mistake'); }, 1600);
}

// A closed fence that leaves a baby open to a robot (the same story as the first lesson page). A baby left outside:
// the nearest robot outside walks over to it, going round the fence and never through it. A robot shut inside: it
// walks to the nearest baby in there with it. The baby cries, then the robot walks back to its tile and the puzzle
// carries on. It is never a game over. Any change to the board (a fence, Undo, Restart) cuts the scene short.
function robotsReachBabies(an) {
  cancelCry();
  const b = G.board, inside = an.inside;
  const babiesOut = G.actors.filter(a => a.type === 'zombie' && !inside[a.cell]);
  const robotsIn = G.actors.filter(a => a.type === 'robot' && inside[a.cell]);
  if (!babiesOut.length && !robotsIn.length) return;
  const token = (G.cryToken || 0) + 1, loadToken = G.loadToken;
  G.cryToken = token;
  const cry = G.cry = { token, loadToken, babies: [], robots: [] };
  const live = () => token === G.cryToken && loadToken === G.loadToken && !G.solved;
  const at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, ms);
  // the way from one tile to another without crossing a fence (null if there is none on the board)
  const pathTo = (from, to) => {
    const prev = new Map([[from, -1]]), queue = [from];
    while (queue.length) {
      const c = queue.shift();
      if (c === to) { const out = []; for (let x = to; x !== -1; x = prev.get(x)) out.unshift(x); return out; }
      b.cells[c].nbr.forEach((n, k) => { if (n >= 0 && !prev.has(n) && G.st[b.cells[c].edges[k]] !== 1) { prev.set(n, c); queue.push(n); } });
    }
    return null;
  };
  const nearest = (from, list, fromIsRobot) => {
    let best = null;
    for (const x of list) { const p = fromIsRobot ? pathTo(from.cell, x.cell) : pathTo(x.cell, from.cell); if (p && p.length <= 15 && (!best || p.length < best.path.length)) best = { x, path: p }; }
    return best;
  };
  // who visits whom: a robot outside for each baby outside, then each robot inside goes to a baby inside
  const visits = [], usedRobots = new Set(), usedBabies = new Set();
  const freeOut = G.actors.filter(a => a.type === 'robot' && !inside[a.cell]);
  babiesOut.forEach(z => {
    const best = nearest(z, freeOut.filter(r => !usedRobots.has(r)), false);
    usedBabies.add(z);
    if (best) { usedRobots.add(best.x); visits.push({ r: best.x, z, path: best.path }); } else visits.push({ z }); // no robot can get there: the baby still cries
  });
  robotsIn.forEach(r => {
    const best = nearest(r, G.actors.filter(a => a.type === 'zombie' && inside[a.cell] && !usedBabies.has(a)), true);
    if (best) { usedBabies.add(best.x); visits.push({ r, z: best.x, path: best.path }); }
  });
  const START = 900, CRY = 1700; // after the fence has fizzled; how long the baby cries
  let end = 0;
  visits.forEach(({ r, z, path }, k) => {
    const t0 = START + k * 300;
    cry.babies.push(z);
    if (!r) { at(t0, () => { setMood(z.el, 'sad'); Sfx.wrong(); }); end = Math.max(end, t0 + CRY); return; }
    cry.robots.push({ a: r, flip: r.el.classList.contains('flip') });
    // waypoints: the middle of each tile on the way, then just short of the baby, so they touch
    const pts = path.slice(0, -1).map(cellXY), Z = cellXY(z.cell), last = pts[pts.length - 1];
    pts.push({ x: last.x + (Z.x - last.x) * .55, y: last.y + (Z.y - last.y) * .55 });
    const hop = Math.max(150, Math.min(260, 1400 / pts.length));
    const walk = (list, t) => {
      for (let i = 1; i < list.length; i++) at(t + (i - 1) * hop, () => {
        const A = list[i - 1], B = list[i];
        if (Math.abs(B.x - A.x) > 1) r.el.classList.toggle('flip', B.x > A.x);
        Sfx.step(); glide(r, A, B, hop - 10, 1, 6, live);
      });
      return t + (list.length - 1) * hop;
    };
    at(t0, () => { if (r.arrowEl) r.arrowEl.style.display = 'none'; });
    const arrive = walk(pts, t0);
    at(arrive, () => { setMood(z.el, 'sad'); Sfx.wrong(); });
    const back = walk(pts.slice().reverse(), arrive + CRY);
    at(arrive + CRY, () => setMood(z.el, null));
    at(back + 20, () => { r.pos = cellXY(r.cell); placeActor(r, r.pos); r.el.classList.toggle('flip', cry.robots.find(x => x.a === r).flip); if (r.arrowEl) r.arrowEl.style.display = ''; });
    end = Math.max(end, back + 40);
  });
  at(end, () => { cancelCry(); });
}
// put everyone from the crying scene back as they were
function cancelCry() {
  const cry = G.cry;
  G.cryToken = (G.cryToken || 0) + 1; G.cry = null;
  if (!cry || cry.loadToken !== G.loadToken) return;
  cry.babies.forEach(z => setMood(z.el, null));
  cry.robots.forEach(({ a, flip }) => { if (!a.anim) { a.pos = cellXY(a.cell); placeActor(a, a.pos); } a.el.classList.toggle('flip', flip); if (a.arrowEl) a.arrowEl.style.display = ''; });
}

/* ================= particles ================= */
const parts = [];
function burst(x, y, colors, n, kind) {
  if (!G.layers) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (kind === 'heart' ? 40 : kind === 'smoke' ? 10 : 70) + Math.random() * (kind === 'smoke' ? 14 : 80);
    let node;
    const c = colors[i % colors.length];
    if (kind === 'heart') node = el('path', { d: 'M0 3 C-6 -2 -4 -7 0 -4 C4 -7 6 -2 0 3z', fill: c, stroke: '#4A1D3D', 'stroke-width': 1 }, G.layers.gFx);
    else if (kind === 'star') node = el('path', { d: 'M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1z', fill: c }, G.layers.gFx);
    else if (kind === 'smoke') node = el('circle', { r: 4 + Math.random() * 3, fill: c }, G.layers.gFx);
    else node = el('circle', { r: 1.8 + Math.random() * 1.5, fill: c }, G.layers.gFx);
    if (kind === 'smoke') parts.push({ node, x, y, vx: Math.cos(a) * sp, vy: -22 - Math.random() * 16, life: 0, max: 1.2 + Math.random() * .4, g: -8, s: .7, grow: 1.6, fade: .7 });
    else parts.push({ node, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'heart' ? 60 : 20), life: 0, max: kind === 'heart' ? 1.3 : .55, g: kind === 'heart' ? 20 : 160, s: kind === 'heart' ? 1.4 : 1 });
  }
}
let lastP = 0;
function stepParticles(now) {
  const dt = Math.min(.05, Math.max(0, (now - (lastP || now)) / 1000)); lastP = now;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life += dt;
    if (p.life >= p.max) { p.node.remove(); parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97;
    const f = 1 - p.life / p.max, sc = p.grow ? p.s * (1 + (1 - f) * p.grow) : p.s * (.6 + f * .6);
    p.node.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${sc.toFixed(2)})`);
    p.node.setAttribute('opacity', (f * (p.fade || 1)).toFixed(2));
  }
}

/* ================= tip card (level tip when stuck, wrong fence) ================= */
// The card drops down at the top of the play screen, clear of the Hint button and the hand. It is not Dr. Brainstein talking.
function setTip(html, kind) {
  if (kind !== 'mistake') Rec.ev('T', (kind || 'tip') + ': ' + String(html).replace(/<[^>]+>/g, '').slice(0, 80));
  G.tipKind = kind || 'tip';
  if (kind) hushVillain(); // a hint or a wrong-fence message matters more than his taunt
  $('#tip').className = 'show ' + G.tipKind;
  $('#tiptext').innerHTML = html;
  $('#tipIcon').innerHTML = icon(kind === 'mistake' ? 'alert' : 'bulb');
  $('#tipnext').hidden = !(G.tipKind === 'tip' && G.level.tips.length > 1);
  placeTip();
}
// The tip card goes in the middle of the space between the top buttons and the board: as far from one as from the other.
function placeTip() {
  const t = $('#tip'), tiles = document.querySelector('#board .tiles');
  if (!t.classList.contains('show') || !tiles) return;
  const bar = $('#menuBtn').getBoundingClientRect().bottom, board = tiles.getBoundingClientRect().top, home = t.offsetParent.getBoundingClientRect().top;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  t.style.top = (Math.max(bar + .6 * rem, bar + (board - bar - t.offsetHeight) / 2) - home).toFixed(1) + 'px';
}
function hideTip() { G.tipKind = ''; $('#tip').className = ''; }
function showTip(i) {
  const tips = G.level.tips;
  G.tipIdx = ((i % tips.length) + tips.length) % tips.length;
  setTip((tips.length > 1 ? '<b>Tip ' + (G.tipIdx + 1) + '/' + tips.length + ':</b> ' : '<b>Tip:</b> ') + tips[G.tipIdx]);
}
let toastT = 0;
// a short note above everything, menus included (the in-level toast hides behind menus)
let flashT = 0;
function flashNote(msg) {
  const n = $('#flashNote'); n.textContent = msg; n.classList.add('show');
  clearTimeout(flashT); flashT = setTimeout(() => n.classList.remove('show'), 1800);
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ================= Dr. Brainstein ================= */
// He is normally off screen. To talk he zooms up from the bottom, the bubble snaps open from its tail, the text
// types out with a gibberish voice, he waits, then the bubble shuts and he zooms back down.
let sayToken = 0, sayTimers = [];
let sayTap = null; // what a tap on Dr. Brainstein or his bubble does right now
let sayLeave = null; // sends him away now (a touch on the board while he talks)
function hushVillain() {
  sayTap = null; sayLeave = null;
  sayToken++; sayTimers.forEach(clearTimeout); sayTimers = [];
  $('#bubble').classList.remove('show'); $('#doc').classList.remove('show'); $('#talk').classList.remove('talking');
}
function villainSay(text, done) {
  hushVillain();
  if (overlayOpen() || G.solved) { if (done) done(); return; }
  const my = sayToken, later = (ms, fn) => sayTimers.push(setTimeout(() => { if (my === sayToken) fn(); }, ms));
  const talk = $('#talk'), doc = $('#doc'), b = $('#bubble'), bt = $('#bubbleText');
  // the bubble is as wide as the board
  const tiles = document.querySelector('#board .tiles'), colW = $('#col').getBoundingClientRect().width, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  if (tiles) b.style.width = Math.max(24 * rem, Math.min(colW - 2.4 * rem, tiles.getBoundingClientRect().width)) + 'px';
  bt.innerHTML = '';
  const letters = [...text].map(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.visibility = 'hidden'; bt.appendChild(s); return s; });
  talk.classList.add('talking'); doc.classList.add('show'); Sfx.whoosh();
  const per = Math.max(14, Math.min(34, 520 / letters.length)), typeStart = 420;
  const hold = 1300 + Math.max(0, letters.length - 28) * 30;
  const leave = wait => {
    later(wait, () => { sayTap = null; sayLeave = null; b.classList.remove('show'); });
    later(wait + 150, () => doc.classList.remove('show'));
    later(wait + 380, () => { talk.classList.remove('talking'); if (done) done(); });
  };
  // a tap while he talks shows the whole line at once; a tap once it is all shown sends him away
  const clear = () => { sayTimers.forEach(clearTimeout); sayTimers = []; };
  const showAll = () => { clear(); b.classList.add('show'); letters.forEach(s => { s.style.visibility = ''; }); sayTap = () => { clear(); leave(0); }; leave(hold); };
  sayTap = showAll;
  sayLeave = () => { clear(); leave(0); };
  later(260, () => b.classList.add('show'));
  letters.forEach((s, i) => later(typeStart + i * per, () => { s.style.visibility = ''; if (i % 2 === 0 && s.textContent.trim()) Sfx.blab(per); }));
  const typed = typeStart + letters.length * per;
  later(typed, () => { sayTap = () => { clear(); leave(0); }; });
  leave(typed + hold);
}

/* ================= level-start transition =================
   A cartoon "lens" (iris) transition into every level, picked by the designer on 2026-12-10. Plays when a level starts:
   Play on the home page, a level picked in Levels, Replay or Next (not Restart from the pause menu). It lasts exactly one
   bar of the level music (4 beats, about 2.2 s; the boss version is a touch faster): the music plays the last bar of the
   level tune as a lead-in, and the tune itself starts on beat one just as the transition ends. On the beats:
     beat 1: the screen we leave clears away, one piece after another (on the home page the buttons drop, the logo flies
             up, then the characters and the ground drop; on other screens their contents drop down), with a soft swoosh
     late in beat 2: a dark purple circle closes in to the middle (theremin glide)
     beat 3: the circle shuts (thunk) for just a moment; behind it the new level is set up, and "Level 8" and its name
             bounce in; the circle opens straight away over the board like a camera lens (chiptune run, shimmer); the
             characters bounce as the light reaches them (the robots with a startled shake, beeps)
     beat 4 → next beat 1: the label flies up to its corner (sparkle), and the level tune starts
   The sounds are Sfx.levelStart. A tap or key press skips it (the music just carries on into the tune). Dr. Brainstein's
   taunt and any new lesson wait for it, and the level clock starts when it ends. */
const Intro = (() => {
  let R = null, after = [], layer = null;
  const clamp = x => Math.max(0, Math.min(1, x));
  const seg = (t, a, d) => clamp((t - a) / d);
  const inOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const backIn = x => x * x * (2.7 * x - 1.7); // a little wind-up, then away
  const back = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2)); // overshoots, then settles
  const f1 = v => v.toFixed(1), f3 = v => v.toFixed(3);
  // a see-through layer over everything (the screens too): the dark around the circle, the big label, and the skip tap
  function getLayer() {
    if (layer) return layer;
    layer = document.createElement('div'); layer.id = 'introLayer'; layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="iris"></div><div class="intro-lvl cartoon"></div><div class="intro-name"></div>';
    document.body.appendChild(layer);
    layer.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); skip(); });
    return layer;
  }
  // a character moved up by dy and squashed or stretched about its feet; its shadow scaled by sh
  function actorT(a, P, dy, sx, sy, sh) {
    const base = `translate(${f1(P.x)} ${f1(P.y - 2)})`;
    a.el.setAttribute('transform', `${base} translate(0 ${f1(16 + dy)}) scale(${f3(sx)} ${f3(sy)}) translate(0 -16)`);
    if (a.shadowEl) a.shadowEl.setAttribute('transform', `${base} translate(0 21) scale(${f3(sh)}) translate(0 -21)`);
  }
  // the circle's radius (u in beats): closes in once the screen has cleared, shuts for a moment, opens straight out
  const irisR = (I, u) => (u < 2 ? I.rmax * (1 - inOut(seg(u, 1.2, .8))) : u < 2.12 ? 0 : I.rmax * inOut(seg(u, 2.12, .8)));
  // what clears away from the screen we leave: [element, how far it moves (as a % of its own size), when it starts (beats)]
  // On the home page they go one after another: the buttons, then the logo, then the characters, then the ground.
  function exitsFor(from) {
    const ov = from && document.getElementById(from);
    if (!ov) return [];
    const list = from === 'titleOv'
      ? [['.home-menu', '0', 170, 0], ['#resetGo', '0', -260, 0], ['.home-title', '0', -160, .2], ['.home-cast', '0', 150, .4], ['.home-bg', '0', 60, .6]]
      : [['.xbtn', '0', -260, 0], ['.inner', '0', 110, .2]];
    return list.map(([sel, x, dy, at]) => ({ e: ov.querySelector(sel), x, dy, at })).filter(o => o.e);
  }

  // Starts the transition: swap() sets up the new level while the circle is shut. boss: the boss music's beat.
  // from: the screen showing now ('titleOv', 'winOv', 'levelsOv', or null for the board).
  function play(boss, swap, from) {
    if (R) finish();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { swap(); Music.enterLevel(boss, 0); return; }
    // the beat: from the level music, so everything lands on its beats even when the music is off
    const b = Music.beat ? Music.beat(boss) : 60 / (108 * (boss ? 1.06 : 1));
    const c = Sfx.context(), lead = c ? .12 : 0, T0 = c ? c.currentTime + lead : 0; // beat 1, on the sound clock
    const band = !!(c && Music.leadIn && Music.playing);
    if (band) Music.leadIn(boss, T0); else Music.enterLevel(boss, Math.max(0, lead + 4 * b - .15));
    const L = getLayer(), st = $('#stage').getBoundingClientRect();
    // the circle closes to and opens from the middle of the play area
    const ix = st.left + st.width / 2, iy = st.top + st.height / 2;
    const iris = { x: ix, y: iy, rmax: Math.hypot(Math.max(ix, innerWidth - ix), Math.max(iy, innerHeight - iy)) + 40 };
    // the picture starts with the sound: when beat 1 reaches the speaker
    const start = performance.now() + (lead + (c && c.outputLatency || 0)) * 1000;
    R = { b, swap, swapped: false, exits: exitsFor(from), iris, actors: [], layer: L, start, token: null };
    L.className = 'on';
    R.hush = Sfx.levelStart(b, lead, band);
    frame(0);
    const mine = R;
    const step = now => {
      if (R !== mine) return;
      if (mine.swapped && mine.token !== G.loadToken) { finish(); return; } // another level was loaded
      const u = (now - mine.start) / 1000 / b; // in beats
      if (u >= 4) { finish(); return; }
      frame(Math.max(0, u)); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    mine.safety = setTimeout(() => { if (R === mine) finish(); }, (lead + 4 * b) * 1000 + 1500); // never blocks play, even if frames stop
  }
  // behind the shut circle: the new level, then where its label and characters are
  function doSwap() {
    R.swapped = true; R.swap(); R.token = G.loadToken;
    const svg = $('#board'), L = R.layer, I = R.iris;
    const lvl = $('#lvl'), home = lvl.getBoundingClientRect(), cs = getComputedStyle(lvl);
    const lab = L.querySelector('.intro-lvl'), nm = L.querySelector('.intro-name');
    lab.textContent = lvl.textContent; nm.textContent = G.level.name || '';
    Object.assign(lab.style, { left: home.left + 'px', top: home.top + 'px', fontSize: cs.fontSize, webkitTextStrokeWidth: cs.webkitTextStrokeWidth });
    const tilesBox = svg.querySelector('.tiles').getBoundingClientRect(), stageTop = $('#stage').getBoundingClientRect().top;
    const big = Math.min(2, innerWidth * .84 / Math.max(1, home.width));
    const cy = Math.max(home.bottom + home.height * big * .5, (home.top + Math.max(stageTop, tilesBox.top)) / 2);
    Object.assign(R, { lab, nm, lvl, big, lab0: { dx: innerWidth / 2 - (home.left + home.width / 2), dy: cy - (home.top + home.height / 2) } });
    nm.style.top = f1(cy + home.height * big * .5 + 2) + 'px';
    lvl.style.visibility = 'hidden';
    // each character bounces as the light reaches it
    R.actors = G.actors.map(a => {
      const rb = G.tileEls[a.cell].getBoundingClientRect(), d = Math.hypot(rb.left + rb.width / 2 - I.x, rb.top + rb.height / 2 - I.y) - rb.width * .3;
      let u = 2.12; while (u < 2.92 && irisR(I, u) < d) u += .02;
      return { a, zombie: a.type === 'zombie', at: u };
    });
  }

  // u: beats since beat 1
  function frame(u) {
    if (!R.swapped && u >= 2) doSwap();
    // each piece winds up a little, then goes, starting at its own moment
    if (!R.swapped) R.exits.forEach(x => { x.e.style.translate = `${x.x} ${f1(x.dy * backIn(seg(u, x.at, .7)))}%`; });
    const I = R.iris, ir = R.layer.firstChild, r = u < 2.92 ? irisR(I, u) : -1;
    if (r < 0) ir.style.display = 'none';
    else Object.assign(ir.style, { display: 'block', left: f1(I.x - r) + 'px', top: f1(I.y - r) + 'px', width: f1(2 * r) + 'px', height: f1(2 * r) + 'px', borderWidth: f1(Math.min(7, r * .2)) + 'px' });
    if (!R.swapped) return;
    R.actors.forEach(x => {
      const a = x.a, P = a.pos, p = seg(u, x.at, .55);
      if (x.zombie) { // a happy hop
        const h = Math.sin(Math.PI * p), sq = p > 0 && p < 1 ? Math.sin(2 * Math.PI * p) * .08 : 0;
        actorT(a, P, -10 * h, 1 - sq, 1 + sq, 1 - .4 * h);
      } else { // a startled shake
        const s = 1 + .2 * Math.sin(Math.PI * p);
        actorT(a, { x: P.x + Math.sin(p * Math.PI * 6) * 2.5 * (1 - p), y: P.y }, 0, s, s, 1);
      }
    });
    // the big label bounces in on beat 3 and flies up to its corner from beat 4; the level's name shows under it meanwhile
    const pin = seg(u, 2, .5), pf = inOut(seg(u, 3, 1)), k = 1 - pf;
    const s = pf > 0 ? R.big + (1 - R.big) * pf : R.big * back(pin);
    R.lab.style.transform = `translate(${f1(R.lab0.dx * k)}px, ${f1(R.lab0.dy * k)}px) scale(${f3(Math.max(.001, s))})`;
    R.lab.style.opacity = 1;
    R.nm.style.opacity = f3(seg(u, 2.15, .25) * (1 - seg(u, 3.2, .3)));
    R.nm.style.transform = `translate(-50%, ${f1((1 - seg(u, 2.15, .35)) * 8)}px)`;
  }
  function finish() {
    const S_ = R; if (!S_) return;
    if (!S_.swapped) doSwap();
    R = null; clearTimeout(S_.safety);
    S_.exits.forEach(x => { x.e.style.translate = ''; });
    S_.actors.forEach(({ a }) => placeActor(a, a.pos));
    S_.layer.className = ''; S_.layer.firstChild.style.display = 'none'; S_.lab.style.opacity = 0; S_.nm.style.opacity = 0;
    S_.lvl.style.visibility = '';
    if (S_.token === G.loadToken && !G.moves && !G.solved) G.t0 = performance.now(); // the level clock starts now
    lastInputAt = performance.now();
    const fns = after; after = []; fns.forEach(fn => fn());
  }
  function skip() { if (!R) return; R.hush(); finish(); }
  // any key skips it
  window.addEventListener('keydown', ev => {
    if (R && !['Shift', 'Control', 'Alt', 'Meta'].includes(ev.key)) { ev.preventDefault(); ev.stopImmediatePropagation(); skip(); }
  }, true);
  return { play, skip, then(fn) { if (R) after.push(fn); else fn(); }, get busy() { return !!R; } };
})();

/* ================= screens ================= */
// The purple screens stack: closing Levels or How to play goes back to the screen it was opened from.
const ovStack = ['titleOv'];
function showOv(id) {
  if (id !== 'helpOv') lessonStop();
  // a pop-up keeps the screen it was opened from visible behind it
  const under = document.getElementById(id).classList.contains('popup') ? ovStack[ovStack.length - 2] : null;
  document.querySelectorAll('.overlay').forEach(o => o.classList.toggle('open', o.id === id || o.id === under));
  const f = document.activeElement;
  if (f && f.blur && f !== document.body) f.blur(); // no stale focus ring on a button of the screen behind
}
function openOv(id) {
  if (id === 'titleOv') Music.home();
  hushVillain();
  if (!ovStack.length && G.level && !G.solved && !G.pausedAt) G.pausedAt = performance.now(); // the level clock stops while a menu is open
  if (ovStack[ovStack.length - 1] !== id) ovStack.push(id);
  if (!G.solved) Rec.ev('O', id);
  showOv(id);
}
function backOv() {
  ovStack.pop();
  if (ovStack.length) showOv(ovStack[ovStack.length - 1]); else closeOv();
}
function closeOv() {
  ovStack.length = 0; lessonStop();
  document.querySelectorAll('.overlay').forEach(o => o.classList.remove('open'));
  const f = document.activeElement;
  if (f && f.closest && f.closest('.overlay') && f.blur) f.blur(); // never leave focus on a button inside a closed screen
  if (G.pausedAt) { G.t0 += performance.now() - G.pausedAt; G.pausedAt = 0; }
  if (!G.solved) Rec.ev('o');
  lastInputAt = performance.now();
}
const overlayOpen = () => !!document.querySelector('.overlay.open');
function startLevel(i) {
  const list = campaign(), L = list[Math.max(0, Math.min(i, list.length - 1))];
  const seen = howSeen(), fresh = levelNeeds(L).filter(k => !seen.includes(k));
  const top = ovStack[ovStack.length - 1], restart = top === 'pauseOv'; // Restart from the pause menu: no fanfare
  const boss = L.bonus || parseInt(levelNum(L, Math.max(0, Math.min(i, list.length - 1))), 10) % 10 === 0;
  const go = () => { closeOv(); loadLevel(i); };
  // the "lens" transition with its sounds and the music's lead-in: the screen we leave clears away, a circle closes,
  // the level is set up behind it, the circle opens, and the level tune starts on beat one as it ends
  // (the boss version on every 10th level and the bonus lair). Restart just carries on with the music.
  if (restart) { go(); Music.enterLevel(boss, 0); } else Intro.play(boss, go, top || null);
  if (fresh.length) Intro.then(() => openHow(fresh, true)); // something new in this level: its lesson pops up over the board
}

function renderLevelList() {
  const list = campaign(), box = $('#levelList');
  box.innerHTML = '';
  list.forEach((L, i) => {
    const pr = progress[L.id], done = pr && pr.done, open = isUnlocked(i), stars = done ? (pr.stars != null ? pr.stars : 1) : 0;
    const b = document.createElement('button');
    b.className = 'lvl' + (G.level === L ? ' cur' : '');
    b.disabled = !open;
    b.title = L.name; b.setAttribute('aria-label', levelLabel(L) + ': ' + L.name + (open ? '' : ' (locked)'));
    b.innerHTML = open ? `<span>${L.bonus ? '★' : L.slot || i + 1}</span><span class="ministars">${[0, 1, 2].map(k => starSVG(k < stars)).join('')}</span>` : icon('lock', 'lock');
    b.onclick = () => { Sfx.click(); startLevel(i); };
    box.appendChild(b);
  });
  $('#levelHint').textContent = bonusOpen() ? 'The star level is the bonus: Brainstein’s Lair.' : 'Finish a level to open the next one.';
}
function syncToggles() {
  document.querySelectorAll('[data-toggle="sound"]').forEach(b => { b.classList.toggle('off', !Sfx.enabled); b.setAttribute('aria-pressed', Sfx.enabled); });
  document.querySelectorAll('[data-toggle="music"]').forEach(b => { b.classList.toggle('off', !musicOn); b.setAttribute('aria-pressed', musicOn); });
  [['sfx', Sfx.volume, Sfx.enabled], ['music', Music.volume, musicOn]].forEach(([k, v, on]) => document.querySelectorAll(`.vol[data-vol="${k}"]`).forEach(r => {
    r.value = Math.round(v * 100); r.style.setProperty('--p', r.value + '%'); r.classList.toggle('off', !on);
  }));
  $('#optNums').setAttribute('aria-checked', showNums); $('#optShare').setAttribute('aria-checked', shareData); $('#optUnlock').setAttribute('aria-checked', unlockAll); $('#optDev').setAttribute('aria-checked', devMode);
  $('#board').classList.toggle('show-nums', showNums);
  $('#dev').hidden = !devMode;
  document.body.classList.toggle('dev', devMode); // playtest switches only show in developer mode
}

/* ---------- How to play: a pop-up over the board. Each page shows its rule with a short looping animation ---------- */
// Pages show the first time a level needs them (see levelNeeds).
const HOW = [
  { key: 'goal', text: 'Build a fence around the zombies. It keeps the robots out!', anim: animGoal },
  { key: 'bolt', text: 'A bolt tile shows how many fences must touch it.', anim: animBolts },
  { key: 'zero', text: 'A crossed-out bolt wants zero fences. No fence may touch it!', anim: animZero },
  { key: 'walk', text: 'Every time you place or remove a fence, walkers step one tile. Fences block their way.', anim: animWalk },
  { key: 'old', text: 'Iron fences are already built and can’t be removed. Join your fence to them!', anim: animOld },
  { key: 'spin', text: 'Tap a gear to turn its iron. Turn it until the iron joins your fence!', anim: animSpin },
];
// A small board for the How to play pages. spec: cells [[q, r, clue]], inside [cells] (fence = their outline),
// fences / xs / old (old iron fences) [[cell, side]] with side 0 upper-right, 1 right, 2 lower-right, 3 lower-left, 4 left, 5 upper-left.
// spin: a gear {cell, pattern, start} (see Engine.levelBoard); M.spinTap() turns it.
// The board can change while it is shown: set() a fence or X and the fences and bolts are drawn again.
function miniBoard(spec) {
  const b = Engine.buildBoard(spec.cells.map(([q, r, clue]) => ({ q, r, clue: clue == null ? null : clue })));
  const st = new Int8Array(b.edges.length);
  if (spec.inside) Engine.edgesFromInside(b, b.cells.map(c => spec.inside.includes(c.i))).forEach((v, e) => { if (v === 1) st[e] = 1; });
  (spec.fences || []).forEach(([c, k]) => { st[b.cells[c].edges[k]] = 1; });
  (spec.xs || []).forEach(([c, k]) => { st[b.cells[c].edges[k]] = 2; });
  const old = new Set((spec.old || []).map(([c, k]) => b.cells[c].edges[k]));
  old.forEach(e => { st[e] = 1; });
  const oldVerts = new Set([...old].flatMap(e => [b.edges[e].a, b.edges[e].b]));
  const oldEls = new Map();
  const xs = b.verts.map(v => v.x * S), ys = b.verts.map(v => v.y * S);
  const pad = spec.pad || 0; // extra room on every side
  let minX = Math.min(...xs) - 16 - pad, maxX = Math.max(...xs) + 16 + pad, minY = Math.min(...ys) - 16 - pad, maxY = Math.max(...ys) + 22 + pad + (spec.padBottom || 0);
  if (spec.zoom) { // zoom in on one tile
    const cx = b.cells[spec.focus || 0].x * S + (spec.arrow ? -S * .8 : 0), cy = b.cells[spec.focus || 0].y * S, w = (maxX - minX) / spec.zoom, h = (maxY - minY) / spec.zoom;
    minX = cx - w / 2; maxX = cx + w / 2; minY = cy - h / 2; maxY = cy + h / 2;
  }
  const box = [minX, minY, maxX - minX, maxY - minY];
  const svg = el('svg', { viewBox: box.map(v => v.toFixed(1)).join(' '), preserveAspectRatio: spec.fit || 'xMidYMid slice', class: spec.solved ? 'won' : '' });
  addDefs(svg, 'h', box);
  const L = {};
  ['basel', 'tiles', 'lits', 'warns', 'deco', 'edges', 'glows', 'spinglows', 'outs', 'cores', 'mids', 'sockets', 'spins', 'olds', 'joints', 'pips', 'actors', 'arrows', 'fx', 'handl', 'badges'].forEach(n => { L[n] = el('g', { class: n }, svg); });
  L.glows.setAttribute('filter', 'url(#hblur)'); L.spinglows.setAttribute('filter', 'url(#hblur)');
  const taken = new Set((spec.actors || []).map(a => a[1]));
  b.cells.forEach(c => {
    el('polygon', { points: hexPts(c, 1, 9), class: 'base' }, L.basel);
    el('polygon', { points: hexPts(c, 1), class: tileClass(c) }, L.tiles);
    if (spec.inside && spec.inside.includes(c.i)) el('polygon', { points: hexPts(c, 1), class: 'lit inside', fill: 'url(#hlit)' }, L.lits);
    if (c.clue == null && !taken.has(c.i) && !spec.bare) drawTuft(L.deco, c);
  });
  const xy = c => ({ x: b.cells[c].x * S, y: b.cells[c].y * S });
  const edgeOf = (c, k) => b.cells[c].edges[k];
  const mid = (c, k) => { const E = b.edges[edgeOf(c, k)], A = b.verts[E.a], B = b.verts[E.b]; return { x: (A.x + B.x) / 2 * S, y: (A.y + B.y) / 2 * S }; };
  let fresh = new Set(), short = false; // short: a bolt tile with bolts left glows blue and blinks (see drawNeed)
  const bad = new Set();
  const sp = spec.spin, spinEl = sp ? drawSpinner(L.sockets, L.spins, b.cells[sp.cell], sp.pattern, sp.start, L.spinglows) : null;
  let spinRot = sp ? sp.start : 0;
  function redraw() {
    ['warns', 'edges', 'glows', 'outs', 'cores', 'mids', 'olds', 'joints', 'pips'].forEach(n => { L[n].innerHTML = ''; });
    const deg = new Int8Array(b.verts.length), ironV = new Set();
    if (sp) sp.pattern.forEach(k => { const E = b.edges[b.cells[sp.cell].edges[(k + spinRot) % 6]]; [E.a, E.b].forEach(v => { deg[v]++; ironV.add(v); }); });
    b.edges.forEach(e => {
      const A = b.verts[e.a], B = b.verts[e.b];
      if (old.has(e.i)) { oldEls.set(e.i, drawOld(L.olds, A, B, L.glows)); deg[e.a]++; deg[e.b]++; return; }
      if (st[e.i] === 1) {
        const ls = fenceLines(A, B, [L.glows, L.outs, L.cores, L.mids]); ls[2].dataset.e = e.i;
        ls.forEach(l => l.classList.add('on'));
        if (fresh.has(e.i)) { ls[1].classList.add('pop'); ls[2].classList.add('pop'); }
        if (bad.has(e.i)) ls[2].classList.add('bad');
        deg[e.a]++; deg[e.b]++;
      }
      if (st[e.i] === 2) drawX(el('g', { class: 'edge x' }, L.edges), (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
    });
    oldVerts.forEach(v => drawPost(L.olds, b.verts[v]));
    b.verts.forEach(V => {
      if (oldVerts.has(V.i) || ironV.has(V.i)) return; // an iron post, and no power there
      if (deg[V.i] === 1) drawSpark(el('g', { class: 'loose', transform: `translate(${(V.x * S).toFixed(1)} ${(V.y * S).toFixed(1)})` }, L.joints));
      else if (deg[V.i] > 1) el('circle', { cx: V.x * S, cy: V.y * S, r: 3.3, class: 'joint' }, L.joints);
    });
    b.cells.forEach(c => {
      if (c.clue == null) return;
      const ce = drawClue(L.pips, c, 'h'), used = c.edges.filter(e => st[e] === 1 && !old.has(e)).length; // old fences use no bolts
      ce.pips.forEach((p, k) => p.classList.toggle('used', k < used));
      if (short && used < c.clue) { ce.g.classList.add('short'); drawNeed(L.warns, c).classList.add('on'); }
      if (used > c.clue) { ce.g.classList.add('over'); drawWarn(L.warns, c).classList.add('on'); c.edges.forEach(e => { if (st[e] === 1) L.cores.querySelectorAll('line').forEach(l => { if (l.dataset.e == e) l.classList.add('hot'); }); }); }
    });
    fresh = new Set();
  }
  function set(c, k, v, opts) {
    const e = edgeOf(c, k);
    st[e] = v;
    if (v === 1) fresh.add(e);
    if (opts && opts.bad) bad.add(e); else bad.delete(e);
    redraw();
  }
  // tapping an old fence: it wobbles and a padlock pops up over it
  function nudge(c, k) {
    const g = oldEls.get(edgeOf(c, k)), p = mid(c, k);
    if (g) { g.classList.remove('wob'); g.getBoundingClientRect(); g.classList.add('wob'); }
    drawPadlock(L.fx, p.x, p.y);
  }
  // a tap on the gear: its iron turns 60° clockwise; done() once it has landed
  function spinTap(sfx, done) { spinRot = (spinRot + 1) % 6; spinEl.q = 1; spinTurn(spinEl, sfx, () => { spinEl.q = 0; redraw(); if (done) done(); }); }
  const M = { svg, b, st, L, xy, mid, set, redraw, nudge, spinTap };
  M.actor = (type, c) => {
    const g = drawFace(L.actors, type), p = xy(c);
    g.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 2).toFixed(1)}px)`;
    return g;
  };
  if (spec.track) drawTrack(L.deco, spec.track.map(xy), spec.loop);
  if (spec.arrow) drawArrow(L.arrows, xy(spec.arrow[0]), xy(spec.arrow[1]));
  (spec.actors || []).forEach(([type, c]) => M.actor(type, c));
  M.short = v => { short = v; redraw(); };
  M.view = { x: minX + box[2] / 2, y: minY + box[3] / 2, w: box[2], h: box[3] };
  redraw();
  return M;
}
const howPicture = spec => miniBoard(spec).svg;

// The lesson's pointing hand: it glides to a spot and taps (or holds) there by itself.
function lessonHand(M) {
  const at = el('g', { class: 'lhand' }, M.L.handl), ring = el('circle', { class: 'lring', r: 9 }, at);
  const press = el('g', { class: 'lpress' }, at);
  drawHand(el('g', { transform: 'scale(1.25)' }, press));
  at.style.opacity = '0';
  const restart = (n, cls) => { n.classList.remove(cls); n.getBoundingClientRect(); n.classList.add(cls); };
  return {
    to(p, now) {
      at.style.transition = now ? 'none' : '';
      at.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      at.style.opacity = '1';
    },
    tap() { restart(press, 'tap'); setTimeout(() => restart(ring, 'go'), 180); },
    hold() { restart(press, 'hold'); restart(ring, 'grow'); },
    hide() { at.style.opacity = '0'; },
  };
}
// A big round tick or cross that pops up over the board
function lessonBadge(M, ok, p) {
  const v = M.view, r = Math.min(v.w, v.h) * .17;
  const at = p || { x: v.x - v.w * .3, y: v.y - v.h * .2 };
  const g = el('g', { transform: `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})` }, M.L.badges);
  const inner = el('g', { class: 'lbadge ' + (ok ? 'ok' : 'no') }, g);
  el('circle', { r }, inner);
  const k = r * .42;
  el('path', { d: ok ? `M${-k} ${k * .05} L${-k * .25} ${k * .75} L${k * 1.05} ${-k * .7}` : `M${-k} ${-k} L${k} ${k} M${k} ${-k} L${-k} ${k}`, 'stroke-width': r * .3 }, inner);
  return g;
}
// floating hearts over a happy zombie, falling tears on a sad one, a zap where a robot hits the fence
function lessonHearts(M, p) {
  [[-10, 0, '#ff7fa6'], [8, 240, '#ffd23f'], [0, 480, '#ffb3c9']].forEach(([dx, delay, fill]) => {
    const g = el('g', { transform: `translate(${(p.x + dx).toFixed(1)} ${(p.y - 22).toFixed(1)})` }, M.L.fx);
    el('path', { d: 'M0 3 C-6 -2 -4 -7 0 -4 C4 -7 6 -2 0 3z', class: 'lheart', style: `animation-delay:${delay}ms`, fill }, g);
  });
}
function lessonTears(actor) {
  const bob = actor.querySelector('.bob');
  [[-12, 0], [12, 300]].forEach(([dx, delay]) => el('path', { d: `M${dx} -6 q-3 5 0 7 q3 -2 0 -7z`, class: 'ltear', style: `animation-delay:${delay}ms` }, bob));
}
function lessonZap(M, p) {
  const g = el('g', { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})` }, M.L.fx);
  el('path', { d: 'M0 -14 L3.5 -3.5 L14 0 L3.5 3.5 L0 14 L-3.5 3.5 L-14 0 L-3.5 -3.5z', class: 'lzap' }, g);
}
// a few gray smoke puffs rising off a burnt robot's head
function lessonSmoke(M, p) {
  [[-7, 0], [6, 120], [0, 240]].forEach(([dx, delay]) => {
    const g = el('g', { transform: `translate(${(p.x + dx).toFixed(1)} ${(p.y - 26).toFixed(1)})` }, M.L.fx);
    el('circle', { r: 5 + Math.random() * 2, class: 'lsmoke', style: `animation-delay:${delay}ms` }, g);
    setTimeout(() => g.remove(), 1600);
  });
}
// A face for each mood. zombie_face_happy and zombie_face_sad are used once those pictures are in src/assets.
function setMood(actor, mood) {
  const zombie = actor.classList.contains('zombie'), base = zombie ? 'zombieFace' : 'robotFace';
  const img = actor.querySelector('image');
  if (img) img.setAttribute('href', (mood && ART[base + mood[0].toUpperCase() + mood.slice(1)]) || ART[base]);
  actor.classList.remove('happy', 'sad');
  if (mood) actor.classList.add(mood);
}

// A page plays as a list of timed steps, then starts again from the top. Sounds play on the first round only.
const lesson = { run: 0, timers: [] };
function lessonStop() { lesson.run++; lesson.timers.forEach(clearTimeout); lesson.timers = []; }
// hooks (optional): start(ms) when the first round begins, with its length; done() once it has played through
function lessonPlay(page, box, hooks) {
  lessonStop();
  const run = lesson.run;
  let round = 0;
  const go = () => {
    if (run !== lesson.run) return;
    if (round === 1 && hooks && hooks.done) hooks.done();
    const t0 = performance.now(); // step times count from the start of the round, even when a step is added from inside another
    const at = (ms, fn) => lesson.timers.push(setTimeout(() => { if (run === lesson.run) fn(); }, Math.max(0, t0 + ms - performance.now())));
    const first = round === 0;
    const sfx = (name, arg) => { if (first) Sfx[name](arg); };
    const show = M => { box.innerHTML = ''; box.appendChild(M.svg); return M; };
    const total = page.anim({ at, sfx, show });
    if (first && hooks && hooks.start) hooks.start(total);
    round++;
    lesson.timers.push(setTimeout(go, Math.max(0, t0 + total - performance.now())));
  };
  go();
}
// "Dun dun!": the wrong-move sound in the lessons
function sfxWrong(sfx) { sfx('wrong'); }

// Page 1: a robot stands next to a zombie. Without a fence the robot reaches the zombie and the zombie is sad;
// then with a fence round the zombie the robot gets zapped and the zombie is happy. A cross or tick pops up under them.
function animGoal({ at, sfx, show }) {
  const scene = (t0, fenced) => {
    at(t0, () => {
      const M = show(miniBoard({ cells: [[0, 0], [1, 0]], inside: fenced ? [1] : null, solved: fenced, bare: true, fit: 'xMidYMid meet', pad: 16, padBottom: 4 }));
      const robot = M.actor('robot', 0), zombie = M.actor('zombie', 1);
      robot.classList.add('lwalk');
      const put = (g, p) => { g.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 2).toFixed(1)}px)`; };
      const A = M.xy(0), B = M.xy(1), part = f => ({ x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f });
      const under = { x: (A.x + B.x) / 2, y: B.y + 47 }; // under the robot and the zombie, clear of their faces
      if (fenced) {
        // the same shock as the win scene: the robot touches the fence, flickers white-blue, then is left burnt black and smoking
        const bob = robot.querySelector('.bob');
        at(t0 + 400, () => { put(robot, part(.3)); sfx('step'); });
        at(t0 + 620, () => {
          lessonZap(M, M.mid(0, 1)); sfx('zap'); robot.classList.add('shocked');
          for (let i = 0; i < 6; i++) at(t0 + 620 + i * 95, () => bob.setAttribute('filter', i % 2 ? '' : 'url(#hzapf)'));
        });
        at(t0 + 1240, () => {
          bob.setAttribute('filter', 'url(#hburnt)'); robot.classList.remove('shocked'); robot.classList.add('burnt', 'dizzy');
          put(robot, part(-.08)); sfx('fizzle');
          [0, 260, 560].forEach(d => at(t0 + 1240 + d, () => lessonSmoke(M, part(-.08))));
        });
        at(t0 + 1400, () => { setMood(zombie, 'happy'); zombie.classList.add('cheer'); lessonHearts(M, B); sfx('giggle'); });
        at(t0 + 1750, () => { lessonBadge(M, true, under); sfx('chime'); });
      } else {
        at(t0 + 400, () => { put(robot, part(.55)); sfx('step'); });
        at(t0 + 650, () => { setMood(zombie, 'sad'); if (!ART.zombieFaceSad) lessonTears(zombie); }); // the crying face picture has its own tears
        at(t0 + 850, () => { lessonBadge(M, false, under); sfxWrong(sfx); });
      }
    });
  };
  scene(0, false); // first what goes wrong without a fence
  scene(1800, true); // then how the fence saves the zombie
  return 4600;
}
// Walker page: a zombie on a short track between two tiles. The arrow shows its next step. The hand places a fence
// away from it and the zombie steps over; at the end of its track it shows the turn-around mark. The hand fences
// the gap between the two tiles: the zombie turns round, but the fence blocks the way back, so it shows the mark again.
function animWalk({ at, sfx, show }) {
  at(0, () => {
    // three tiles in a row: the track is the middle and right tiles (A, B); the left tile gives the first fence
    // somewhere clear of the walker
    const M = show(miniBoard({ cells: [[0, 0], [1, 0], [2, 0]], track: [1, 2], bare: true, fit: 'xMidYMid meet', pad: 4 }));
    const A = M.xy(1), B = M.xy(2);
    const zombie = M.actor('zombie', 1), hand = lessonHand(M);
    zombie.classList.add('lwalk', 'flip'); // the art faces left; it starts heading right, to B
    const put = p => { zombie.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 2).toFixed(1)}px)`; };
    let mark = null;
    const clear = () => { if (mark) mark.remove(); mark = null; };
    const show2 = g => { clear(); mark = g; g.classList.add('appear'); };
    at(300, () => show2(drawArrow(M.L.arrows, A, B)));
    // a fence anywhere is a move: the zombie steps to the end of its track
    at(800, () => hand.to(M.mid(0, 4), true));
    at(1200, () => hand.tap());
    at(1400, () => { M.set(0, 4, 1); sfx('fence', 0); clear(); put(B); sfx('step'); });
    at(1800, () => show2(drawTurn(zombie))); // at the end: it will turn around
    // fence the gap: the zombie spends this move turning round, and now the fence is in its way
    at(2300, () => hand.to(M.mid(1, 1)));
    at(2700, () => hand.tap());
    at(2900, () => { M.set(1, 1, 1); sfx('fence', 1); clear(); zombie.classList.remove('flip'); sfx('turn'); });
    at(3300, () => show2(drawTurn(zombie))); // blocked: it will turn around again
    at(3700, () => hand.hide());
  });
  return 5200;
}
// Old fence page: a baby with iron fences on three sides. The hand taps one: it wobbles, a padlock pops up and it
// stays. Then the hand builds the other three sides: the fence closes, the power runs into the iron too, the baby cheers.
function animOld({ at, sfx, show }) {
  at(0, () => {
    const M = show(miniBoard({ cells: [[0, 0], ...RING], old: [[0, 3], [0, 4], [0, 5]], zoom: 1.25, bare: true }));
    const zombie = M.actor('zombie', 0), hand = lessonHand(M);
    at(300, () => hand.to(M.mid(0, 4), true));
    at(700, () => hand.tap());
    at(900, () => { M.nudge(0, 4); sfx('clunk'); });
    [[0, 1700], [1, 2500], [2, 3300]].forEach(([k, t], n) => {
      at(t - 400, () => hand.to(M.mid(0, k)));
      at(t, () => hand.tap());
      at(t + 200, () => { M.set(0, k, 1); sfx('fence', n); });
    });
    at(3800, () => {
      hand.hide();
      el('polygon', { points: hexPts(M.b.cells[0], 1), class: 'lit inside', fill: 'url(#hlit)' }, M.L.lits);
      M.svg.classList.add('won'); sfx('charged');
      setMood(zombie, 'happy'); zombie.classList.add('cheer'); lessonHearts(M, M.xy(0));
    });
    at(4300, () => { lessonBadge(M, true); sfx('chime'); });
  });
  return 6800;
}
// Gear page: a baby fenced in on every side but one. Next to the gap sits a gear whose iron faces
// the wrong way. The hand taps the gear twice: it lifts and turns, the iron reaches the gap, the fence closes, the baby cheers.
function animSpin({ at, sfx, show }) {
  at(0, () => {
    const M = show(miniBoard({ cells: [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, 1], [0, 1], [2, -1], [2, 0], [1, 1]], fences: [[0, 0], [0, 2], [0, 3], [0, 4], [0, 5]], spin: { cell: 1, pattern: [4], start: 4 }, zoom: 1.15, focus: 0, bare: true }));
    const zombie = M.actor('zombie', 0), hand = lessonHand(M), S1 = M.xy(1), tapAt = { x: S1.x, y: S1.y + 4 };
    at(300, () => hand.to(tapAt, true));
    [700, 1500].forEach(t => {
      at(t, () => hand.tap());
      at(t + 200, () => M.spinTap(sfx));
    });
    at(2350, () => {
      hand.hide();
      el('polygon', { points: hexPts(M.b.cells[0], 1), class: 'lit inside', fill: 'url(#hlit)' }, M.L.lits);
      M.svg.classList.add('won'); sfx('charged');
      setMood(zombie, 'happy'); zombie.classList.add('cheer'); lessonHearts(M, M.xy(0));
    });
    at(2850, () => { lessonBadge(M, true); sfx('chime'); });
  });
  return 5400;
}
// Page 2: on one board the hand taps a fence next to a 2 bolt (the unused bolt blinks), a second (tick), then a third
// (one too many: cross).
const RING = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
function animBolts({ at, sfx, show }) {
  at(0, () => {
    const M = show(miniBoard({ cells: [[0, 0, 2], ...RING], zoom: 1.4, bare: true }));
    const hand = lessonHand(M);
    const tap = (t, k, n) => {
      at(t, () => hand.tap());
      at(t + 200, () => { M.set(0, k, 1, { bad: n >= 2 }); sfx('fence', n); }); // one fence too many turns pink
    };
    at(300, () => hand.to(M.mid(0, 0), true));
    tap(700, 0, 0);
    at(1100, () => M.short(true)); // one bolt is still unused: it blinks
    at(2300, () => hand.to(M.mid(0, 1)));
    tap(2700, 1, 1);
    at(2900, () => M.short(false));
    at(3200, () => { lessonBadge(M, true); sfx('chime'); });
    at(4250, () => { M.L.badges.innerHTML = ''; hand.to(M.mid(0, 2)); });
    tap(4650, 2, 2);
    at(5050, () => { hand.hide(); lessonBadge(M, false); sfxWrong(sfx); });
  });
  return 7200;
}
// Page 3: like the bolt page: the hand puts one fence next to a crossed-out bolt, it turns pink and it is wrong.
function animZero({ at, sfx, show }) {
  at(0, () => {
    const M = show(miniBoard({ cells: [[0, 0, 0], ...RING], zoom: 1.4, bare: true }));
    const hand = lessonHand(M);
    at(300, () => hand.to(M.mid(0, 1), true));
    at(700, () => hand.tap());
    at(900, () => { M.set(0, 1, 1, { bad: true }); sfx('fence', 0); });
    at(1150, () => { M.L.pips.querySelector('.clue').classList.add('over'); hand.hide(); });
    at(1300, () => { lessonBadge(M, false); sfxWrong(sfx); });
  });
  return 3600;
}

const levelNeeds = L => ['goal', 'bolt'].concat(L.cells.some(c => c.clue === 0) ? ['zero'] : [], L.moving ? ['walk'] : [], L.fixed && L.fixed.length ? ['old'] : [], L.spinners && L.spinners.length ? ['spin'] : []);
const howSeen = () => store.get('howSeen', store.get('seenHow', false) ? HOW.map(h => h.key) : []);
const howKnown = () => ['goal', 'bolt'].concat(howSeen());
let howPage = 0, howPages = HOW, howThen = false;
// The first time a lesson pops up at the start of a level, each moving page must play through once before Next
// (or Let’s play!) can be tapped: players were tapping straight past them (designer, 2026-12-21). The button
// waits in plain gray (a filling bar pulled the eye away from the picture), then turns yellow with a small pop. The close button stays hidden until every page has played.
// Opened again later from How to play, nothing waits.
let howWatched = new Set();
const howLocked = k => howThen && !!howPages[k].anim && !howWatched.has(k);
function updateHowLock() {
  const btn = $('#howNext'), locked = howLocked(howPage);
  btn.disabled = locked; btn.classList.toggle('wait', locked);
  $('#helpOv .xbtn').classList.toggle('wait', howPages.some((h, k) => howLocked(k)));
}
function showHow(page) {
  howPage = page;
  const P = howPages[page], box = $('#howPic');
  lessonStop(); box.innerHTML = '';
  updateHowLock();
  if (P.anim) lessonPlay(P, box, {
    done: () => { if (howWatched.has(page)) return; howWatched.add(page); updateHowLock(); const b = $('#howNext'); b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
  }); else box.appendChild(howPicture(P.pic));
  $('#howText').textContent = P.text;
  // one dot per page; tapping a dot goes to that page
  $('#howDots').innerHTML = howPages.length > 1 ? howPages.map((h, k) => '<button data-k="' + k + '" aria-label="Page ' + (k + 1) + '"' + (k === page ? ' class="on" aria-current="step"' : '') + '><i></i></button>').join('') : '';
  $('#howNext').textContent = page < howPages.length - 1 ? 'Next' : howThen ? 'Let’s play!' : 'Got it';
}
// then = true when the pop-up opens at the start of a level: closing it starts that level's intro
function openHow(keys, then) { howPages = HOW.filter(h => keys.includes(h.key)); howThen = !!then; howWatched = new Set(); $('#howNext').classList.remove('ready'); showHow(0); openOv('helpOv'); }
function markHowSeen() { const s = new Set(howSeen()); howPages.forEach(h => s.add(h.key)); store.set('howSeen', [...s]); }
function howDone() {
  markHowSeen(); lessonStop();
  const intro = howThen; howThen = false;
  backOv();
  if (intro && !overlayOpen()) levelIntro(300);
}

// Clear finished levels, stars, unlocks and the once-only lessons, and go back to level 1.
function resetProgress() {
  for (const k in progress) delete progress[k];
  store.set('progress', progress);
  store.set('taughtX', {}); store.set('seenHow', false); store.set('howSeen', []); store.set('modeTipsSeen', false);
  unlockAll = false; store.set('unlockAll', false);
  syncToggles();
  loadLevel(0);
}

/* ---------- lawn decoration: grass tufts and pebbles near the screen edges, never on the board ---------- */
function drawLawn() {
  const svg = $('#lawn'), W = innerWidth, H = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = '';
  const colW = Math.min(W, H * .72), left = (W - colW) / 2, right = left + colW, k = rem / 10;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cols = ['#1D5058', '#0F3139', '#1B4650'];
  const n = Math.round(26 + (W - colW) / 30);
  for (let i = 0; i < n; i++) {
    let x = rnd() * W, y = rnd() * H;
    // keep the middle of the play column (where the board sits) clear
    if (x > left + colW * .1 && x < right - colW * .1 && y > H * .12 && y < H * .68) { if (rnd() < .5) x = x < W / 2 ? left + rnd() * colW * .08 : right - rnd() * colW * .08; else y = H * (.72 + rnd() * .26); }
    const c = cols[i % 3], s = (1 + rnd() * .7) * k;
    if (i % 5 === 4) el('ellipse', { cx: x.toFixed(0), cy: y.toFixed(0), rx: (5.5 * s).toFixed(1), ry: (3.2 * s).toFixed(1), fill: c }, svg);
    else el('path', { d: 'M-5 3 q1 -7 3.4 -9.5 M0 3 q0 -9 1.6 -12 M5 3 q-1 -5 -2.6 -7', transform: `translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})`, fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
  }
}

/* ================= developer tools ================= */
function computeTrace() {
  if (G.trace) return G.trace;
  const rules = G.level.rules ? new Set(G.level.rules) : null;
  G.trace = Engine.humanSolve(G.board, { zombies: staticOf('zombie'), robots: staticOf('robot'), rules });
  return G.trace;
}
function drawSolution() {
  if (!G.solSt) return;
  G.layers.gHint.querySelectorAll('.sol-line').forEach(n => n.remove());
  if (!G.showSol) return;
  G.board.edges.forEach(E => {
    if (G.solSt[E.i] !== 1) return;
    const A = G.board.verts[E.a], B = G.board.verts[E.b];
    el('line', { x1: A.x * S, y1: A.y * S, x2: B.x * S, y2: B.y * S, class: 'sol-line' }, G.layers.gHint);
  });
}
function renderDev() {
  const d = $('#dev');
  if (!devMode || !G.level) { d.hidden = true; return; }
  d.hidden = false;
  const L = G.level, si = G.solInfo, tr = computeTrace();
  const rulesTxt = L.rules ? L.rules.map(r => Engine.RULES[r].name).join(', ') : 'all named rules';
  d.innerHTML = `<h3><span>DEV · ${L.id} ${L.name}</span><button id="devHide">hide</button></h3>
  <div>${G.board.cells.length} cells · ${G.board.edges.length} edges · ${L.cells.filter(c => c.clue != null).length} clues</div>
  <div class="${si.count === 1 ? 'ok' : 'warn'}">Exhaustive solver: ${si.count} solution(s) (search capped at 2) · ${si.nodes} nodes · ${si.complete ? 'complete' : 'ABORTED'}</div>
  <div class="${tr.solved ? 'ok' : 'warn'}">Human-logic trace (${rulesTxt}): ${tr.solved ? 'solved in ' + tr.steps.length + ' steps, no guessing' : 'stalls after ' + tr.steps.length + ' steps with ' + tr.unknown + ' unknown edges'}</div>
  <ol id="devTrace">${tr.steps.map((s, i) => `<li data-i="${i}">${Engine.RULES[s.rule].name}${s.edges.length ? ' → ' + s.edges.map(x => 'e' + x.e + (x.v === 1 ? '+' : '×')).join(' ') : ' (side)'}</li>`).join('')}</ol>
  <label><input type="checkbox" id="devSol" ${G.showSol ? 'checked' : ''}> Show solution overlay (debug only)</label>
  <div id="devLive"></div>
  <div><button id="devExport">Export snapshot</button><button id="devImport">Import snapshot</button><button id="devCopy">Copy</button></div>
  <textarea id="devJson" spellcheck="false" placeholder="Snapshot JSON"></textarea>`;
  $('#devHide').onclick = () => { devMode = false; store.set('dev', false); syncToggles(); renderDev(); };
  $('#devSol').onchange = e => { G.showSol = e.target.checked; drawSolution(); };
  $('#devExport').onclick = () => { $('#devJson').value = JSON.stringify(exportSnapshot()); };
  $('#devCopy').onclick = () => { const t = $('#devJson'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } toast('Copied'); };
  $('#devImport').onclick = () => { try { importSnapshot(JSON.parse($('#devJson').value)); toast('Snapshot loaded'); } catch (e) { toast('Import failed: ' + e.message); } };
  $('#devTrace').onclick = e => {
    const li = e.target.closest('li'); if (!li) return;
    const s = tr.steps[+li.dataset.i];
    showHint({ edges: s.edges.map(x => ({ e: x.e, v: x.v === 1 ? 'fence' : 'x' })), title: 'Trace ' + (+li.dataset.i + 1) + ' · ' + Engine.RULES[s.rule].name, text: s.text, cell: s.cell, vert: s.vert });
  };
  renderDevLive();
}
function renderDevLive() {
  const box = document.getElementById('devLive');
  if (!box || !devMode) return;
  const an = G.an;
  let html = `State: ${an.onCount} fences · ends ${an.ends} · branches ${an.branches} · loops ${an.loops} · ${an.solved ? '<span class="ok">SOLVED</span>' : 'unsolved'} · moves ${G.moves} (3-star target ${G.par.moves}, ${G.par.secs}s) · undo depth ${G.undo.length}`;
  if (G.level.moving) html += '<br>Walkers: ' + G.actors.filter(a => a.mode !== 'static').map(a => `${a.id}@c${a.cell} idx${a.idx} dir${a.dir > 0 ? '+' : '-'}`).join(' · ');
  box.innerHTML = html;
}
function exportSnapshot() {
  return {
    game: 'save-the-zombies', version: 2, level: G.level.id, edges: Array.from(G.st).join(''),
    actors: G.actors.filter(a => a.mode !== 'static').map(a => ({ id: a.id, cell: a.cell, idx: a.idx, dir: a.dir })),
    mode: G.mode, moves: G.moves, progress,
  };
}
function importSnapshot(o) {
  if (!o || o.game !== 'save-the-zombies') throw new Error('not a Save the Baby Zombies snapshot');
  const L = LV.find(l => l.id === o.level);
  if (!L) throw new Error('unknown level ' + o.level);
  if (L.bonus && !bonusOpen()) { unlockAll = true; store.set('unlockAll', true); }
  startLevel(campaign().indexOf(L));
  if (typeof o.edges !== 'string' || o.edges.length !== G.st.length) throw new Error('edge count mismatch');
  for (let i = 0; i < G.st.length; i++) G.st[i] = +o.edges[i] || 0;
  (o.actors || []).forEach(s => {
    const a = G.actors.find(x => x.id === s.id);
    if (a && a.route.includes(s.cell)) { a.cell = s.cell; a.idx = s.idx; a.dir = s.dir; a.pos = cellXY(a.cell); placeActor(a, a.pos); updateFacing(a); }
  });
  if (o.mode) setMode(o.mode);
  G.moves = o.moves || 0;
  refresh(true);
}

/* ================= wiring ================= */
// One scale for everything: the play column is as wide as the window, or 72% of its height when the window is
// wider than that (computer, phone held sideways). 1rem = 10 design pixels of the 390 x 844 phone layout.
// Home page: the hill picture is redrawn with its sides pushed down, so the ground looks like the top of a small
// round world. It is one fixed curve tied to the picture (like a planet): a wide screen sees more of it, so its
// edges drop further; a tall phone sees only the gentle middle. Each character (not the flying doctor) moves down
// with the ground under it.
const HILL_ROUND = 0.22; // how round the world is (0 = flat, as drawn); the drop at a distance d from the middle is HILL_ROUND * d² / picture height
function drawHomeHill() {
  const cv = $('#homeHill'), img = document.querySelector('.home-bg img');
  if (!cv || !img || !img.complete || !img.naturalWidth) return;
  const W = cv.clientWidth, Hs = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 3);
  if (!W || !Hs) return;
  cv.width = Math.round(W * dpr); cv.height = Math.round(Hs * dpr);
  const o = cv.getBoundingClientRect(), r = img.getBoundingClientRect(), x = cv.getContext('2d');
  const k = HILL_ROUND / r.height, drop = px => k * (px - W / 2) ** 2;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#2F2070'; x.fillRect(0, 0, W, Hs); // the picture's own top colour fills the sky above it
  const step = 1 / dpr, kx = img.naturalWidth / r.width, left = r.left - o.left, top = r.top - o.top;
  x.fillStyle = '#723354'; x.fillRect(0, top + r.height - 2, W, Hs); // and its soil colour fills any gap below it
  for (let px = 0; px < W; px += step) // one thin column at a time, each pushed down by the bend at that spot
    x.drawImage(img, (px - left) * kx, 0, step * kx, img.naturalHeight, px, top + drop(px + step / 2), step + .6, r.height);
  cv.parentNode.classList.add('bent');
  document.querySelectorAll('.home-cast > :not(.hd)').forEach(el => {
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2 - o.left;
    el.style.translate = '0 ' + drop(cx).toFixed(1) + 'px';
    // a shadow also turns to follow the slope of the ground there
    if (el.classList.contains('hs')) el.style.setProperty('--tilt', (Math.atan(2 * k * (cx - W / 2)) * 180 / Math.PI).toFixed(2) + 'deg');
  });
}
function fitUI() {
  const colW = Math.min(innerWidth, innerHeight * .72);
  const u = Math.min(colW / 390, innerHeight / 700);
  document.documentElement.style.fontSize = (u * 10).toFixed(2) + 'px';
  const spread = Math.min(1, Math.max(0, (innerWidth / innerHeight - .6) / .8));
  $('#titleOv').style.setProperty('--t', spread.toFixed(3));
  drawLawn();
  drawHomeHill();
  placeTip();
}
function firstOpenLevel() {
  const list = campaign();
  const i = list.findIndex((L, k) => !L.bonus && isUnlocked(k) && !(progress[L.id] && progress[L.id].done));
  return i < 0 ? 0 : i;
}
function wire() {
  document.querySelectorAll('i[data-ico]').forEach(i => { i.outerHTML = icon(i.dataset.ico); });
  document.querySelectorAll('img[data-art]').forEach(i => { i.src = ART[i.dataset.art]; });
  const hillPic = document.querySelector('.home-bg img');
  if (hillPic) hillPic.decode().then(drawHomeHill, () => {});
  setupInput();
  const on = (sel, fn) => { $(sel).onclick = () => { Sfx.unlock(); fn(); }; };
  on('#modeFence', () => pickMode('fence'));
  on('#modeTipNext', () => { Sfx.click(); if (modeTipAt >= 0 && modeTipAt < MODE_TIPS.length - 1) showModeTip(modeTipAt + 1); else { hideModeTips(true); startXTry(); } });
  window.addEventListener('resize', () => setTimeout(placeModeTip));
  on('#modeX', () => pickMode('x'));
  on('#modeMaybe', () => pickMode('maybe'));
  ['#doc', '#bubble'].forEach(s => $(s).addEventListener('pointerdown', ev => { if (sayTap) { ev.preventDefault(); ev.stopPropagation(); sayTap(); } }));
  on('#undoBtn', undo);
  on('#resetBtn', resetLevel);
  on('#hintBtn', hint);
  on('#hintYes', () => { closeOv(); hint(false, true); });
  on('#tipnext', () => { Sfx.click(); showTip(G.tipIdx + 1); });
  on('#tipclose', () => { Sfx.click(); hideTip(); });
  // play screen menu button opens the pause menu
  on('#pauseMaker', () => { Sfx.click(); backToMaker(); });
  $('#pauseMaker').hidden = !playLevel;
  on('#goalBtn', () => { Sfx.click(); goalTip(!$('#goalTip').classList.contains('show')); });
  // any other tap closes the goals panel
  document.addEventListener('pointerdown', e => { if ($('#goalTip').classList.contains('show') && !e.target.closest('#goalBtn')) goalTip(false); }, true);
  on('#menuBtn', () => { Sfx.click(); $('#pauseLvl').textContent = levelLabel(G.level); syncToggles(); openOv('pauseOv'); });
  on('#resumeBtn', () => { Sfx.click(); closeOv(); });
  on('#pauseLevels', () => { Sfx.click(); renderLevelList(); openOv('levelsOv'); });
  on('#pauseHow', () => { Sfx.click(); openHow(howKnown()); });
  on('#pauseSettings', () => { Sfx.click(); syncToggles(); openOv('settingsOv'); });
  on('#pauseHome', () => { Sfx.click(); closeOv(); openOv('titleOv'); }); // back to the home page; Play picks up from the first unfinished level
  // title screen
  on('#playGo', () => { Sfx.click(); startLevel(firstOpenLevel()); });
  on('#levelsGo', () => { Sfx.click(); renderLevelList(); openOv('levelsOv'); });
  on('#howGo', () => { Sfx.click(); openHow(howKnown()); });
  on('#settingsGo', () => { Sfx.click(); syncToggles(); openOv('settingsOv'); });
  $('#howDots').onclick = e => { const d = e.target.closest('button[data-k]'); if (d && +d.dataset.k !== howPage && ![...Array(+d.dataset.k).keys()].some(howLocked)) { Sfx.click(); showHow(+d.dataset.k); } }; // no jumping past a page that has not played yet
  on('#howNext', () => { Sfx.click(); if (howPage < howPages.length - 1) showHow(howPage + 1); else howDone(); });
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => { Sfx.click(); if (b.closest('#helpOv')) howDone(); else backOv(); }; });
  // the volume sliders in Settings: moving one up also switches that sound back on;
  // letting go of the sound effects slider plays a little sample at the new level
  document.querySelectorAll('.vol[data-vol="sfx"]').forEach(sv => {
    sv.oninput = () => { Sfx.volume = sv.value / 100; if (!Sfx.enabled && +sv.value) Sfx.enabled = true; syncToggles(); };
    sv.onchange = () => Sfx.fence(4);
  });
  document.querySelectorAll('.vol[data-vol="music"]').forEach(mv => {
    mv.oninput = () => { Music.volume = mv.value / 100; if (!musicOn && +mv.value) { musicOn = true; store.set('music', true); Music.sync(); } syncToggles(); };
  });
  // sound and music buttons (pause menu and settings)
  document.querySelectorAll('[data-toggle="sound"]').forEach(b => { b.onclick = () => { Sfx.enabled = !Sfx.enabled; syncToggles(); if (Sfx.enabled) Sfx.click(); }; });
  document.querySelectorAll('[data-toggle="music"]').forEach(b => { b.onclick = () => { musicOn = !musicOn; store.set('music', musicOn); syncToggles(); Music.sync(); Sfx.click(); }; });
  on('#optNums', () => { showNums = !showNums; store.set('nums', showNums); syncToggles(); Sfx.click(); });
  on('#optShare', () => { shareData = !shareData; store.set('share', shareData); syncToggles(); Sfx.click(); });
  const setUnlockAll = on => {
    unlockAll = on; store.set('unlockAll', unlockAll); syncToggles(); Sfx.click();
    if (G.level) { const k = campaign().indexOf(G.level); if (k < 0) loadLevel(0); else G.idx = k; }
    if ($('#levelsOv').classList.contains('open')) renderLevelList();
  };
  on('#optUnlock', () => setUnlockAll(!unlockAll));
  // Designer shortcut: hold I and Z together to unlock every level; do it again to lock them back.
  const held = new Set();
  document.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); held.add(k);
    if ((k === 'i' || k === 'z') && held.has('i') && held.has('z')) {
      e.stopImmediatePropagation(); // not an undo
      if (e.repeat) return;
      setUnlockAll(!unlockAll);
      flashNote(unlockAll ? 'All levels unlocked' : 'Levels locked again');
    }
  }, true);
  document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()), true);
  window.addEventListener('blur', () => held.clear());
  on('#optDev', () => {
    const cur = G.level; devMode = !devMode; store.set('dev', devMode); syncToggles(); Sfx.click();
    if (cur) { const k = campaign().indexOf(cur); if (k < 0) loadLevel(0); else G.idx = k; renderDev(); }
  });
  // Reset progress: first tap arms the button, a second tap within 3 seconds confirms.
  // Clears finished levels, stars, unlocks and the once-only lessons; sound and number settings stay.
  let resetArmT = 0;
  const resetBtn = $('#resetProgress');
  const disarm = () => { clearTimeout(resetArmT); resetBtn.classList.remove('armed'); resetBtn.textContent = 'Reset'; };
  resetBtn.onclick = () => {
    Sfx.click();
    if (!resetBtn.classList.contains('armed')) {
      resetBtn.classList.add('armed'); resetBtn.textContent = 'Tap again';
      resetArmT = setTimeout(disarm, 3000);
      return;
    }
    disarm();
    resetProgress();
    toast('Progress reset. Back to level 1!');
  };
  // title screen: the small clock-and-arrow button asks first in a pop-up
  on('#resetGo', () => { Sfx.click(); $('#resetOv').classList.remove('done'); openOv('resetOv'); });
  on('#resetYes', () => {
    Sfx.click(); resetProgress();
    $('#resetOv').classList.add('done');
    setTimeout(() => { if (ovStack[ovStack.length - 1] === 'resetOv') backOv(); }, 1300);
  });
  // between levels
  on('#replayBtn', () => { Sfx.click(); startLevel(G.idx); });
  // the empty stars bring back the missed-star panel: a mouse while over them, a tap shows or hides it
  { const row = $('#winStars'), ask = e => e.target.closest && e.target.closest('svg.ask'), shown = () => $('#starTip') && $('#starTip').classList.contains('show');
    row.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && ask(e)) starTip(true); });
    row.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && ask(e) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('svg.ask'))) starTip(false); });
    row.addEventListener('click', e => { if (!ask(e)) return; if (e.pointerType === 'mouse') { starTip(true); return; } Sfx.click(); starTip(!shown()); });
    $('#winOv').addEventListener('click', e => { if (!ask(e) && shown()) starTip(false); }); }
  // Levels on the win screen: pick any level; closing the list goes to the home page
  on('#winLevelsBtn', () => { Sfx.click(); closeOv(); openOv('titleOv'); renderLevelList(); openOv('levelsOv'); });
  on('#nextBtn', () => {
    Sfx.click();
    if (playLevel) { backToMaker(); return; }
    const list = campaign();
    if (G.idx >= list.length - 1) { closeOv(); openOv('titleOv'); renderLevelList(); openOv('levelsOv'); return; }
    startLevel(G.idx + 1);
  });
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (overlayOpen()) {
      const top = ovStack[ovStack.length - 1];
      if (k === 'escape') { if (top === 'pauseOv') closeOv(); else if (ovStack.length > 1 && top !== 'winOv') { if (top === 'helpOv') howDone(); else backOv(); } }
      else if (k === 'tab') {
        const items = [...document.querySelectorAll('.overlay.open button:not(:disabled)')].filter(b => b.offsetParent);
        if (!items.length) return;
        const i = items.indexOf(document.activeElement), n = items.length;
        e.preventDefault(); items[(i < 0 ? 0 : i + (e.shiftKey ? n - 1 : 1)) % n].focus();
      }
      return;
    }
    if (e.target.tagName === 'INPUT') return;
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); }
    else if (k === 'z' || k === 'u') undo();
    else if (k === 'x') pickMode(G.mode === 'x' ? 'fence' : 'x');
    else if (k === 'm' || k === 'y') pickMode(G.mode === 'maybe' ? 'fence' : 'maybe');
    else if (k === 'h') hint();
    else if ((k === '=' || k === '+' || k === '-' || k === '0') && G.level && !G.solved && !e.ctrlKey && !e.metaKey) { // zoom from the keyboard, around the middle
      const r = $('#stage').getBoundingClientRect();
      zoomAt(r.left + r.width / 2, r.top + r.height / 2, k === '0' ? Z.home : Z.z * (k === '-' ? 1 / 1.25 : 1.25));
    }
    else if (k === 'escape') $('#menuBtn').click();
    else if (k === '`') { devMode = !devMode; store.set('dev', devMode); syncToggles(); renderDev(); }
  });
  document.querySelectorAll('.nudge-hand .hand-move').forEach(g => drawHand(g, 0)); // the Hint button and the X mark button
  syncToggles();
  fitUI(); window.addEventListener('resize', fitUI);
  requestAnimationFrame(tick);
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => { lastInputAt = performance.now(); setNudge(false); }, { capture: true, passive: true }));
  setInterval(checkIdle, 500);
  // a board is ready behind the title screen
  loadLevel(firstOpenLevel());
  if (/[?&]soundcheck\b/.test(location.search)) soundCheck();
}

// The sound check: open the game with ?soundcheck on the end of its address to see what this device does with the sound
// (designer, 2026-12-16: a Samsung plays the game far louder than a PC, even with phone quiet mode). A screenshot of it
// tells us which device, browser and settings the sound went through, and the buttons let you hear the difference.
function soundCheck() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:#fff;color:#222;border:3px solid #6a3;border-radius:12px;padding:10px 12px;font:14px/1.45 system-ui,sans-serif;max-height:90vh;overflow:auto;box-shadow:0 4px 20px #0006';
  document.body.appendChild(box);
  const mq = q => (window.matchMedia && matchMedia(q).matches ? 'yes' : 'no');
  let an = null, buf = null, peak = -Infinity, peakAt = 0;
  const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'font:inherit;font-weight:600;margin:6px 6px 0 0;padding:8px 12px;border-radius:8px;border:2px solid #6a3;background:#efe'; b.onclick = e => { e.stopPropagation(); Sfx.unlock(true); fn(); draw(); }; return b; };
  const info = document.createElement('div'), row = document.createElement('div');
  row.append(
    btn('Play test fanfare', () => Sfx.win()),
    btn('Quiet mode on/off', () => { Sfx.quiet = !Sfx.quiet; }),
    btn('Close', () => { clearInterval(timer); box.remove(); }));
  box.append(info, row);
  function draw() {
    const c = Sfx.unlock(true);
    if (c && !an && Sfx.speaker) { an = c.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(2048); Sfx.speaker.connect(an); }
    let now = -Infinity;
    if (an) { an.getFloatTimeDomainData(buf); let sq = 0; for (const v of buf) sq += v * v; now = 20 * Math.log10(Math.sqrt(sq / buf.length) + 1e-9); }
    if (now > peak || performance.now() - peakAt > 4000) { peak = now; peakAt = performance.now(); }
    const db = x => (x > -100 ? x.toFixed(0) + ' dB' : 'silent');
    const sv = document.querySelector('.vol[data-vol="sfx"]'), mv = document.querySelector('.vol[data-vol="music"]');
    info.innerHTML = '<b>Sound check</b> (game of 16 Dec, 4th sound fix)<br>' +
      'Phone quiet mode: <b>' + (Sfx.quiet ? 'ON (-' + Math.round(-20 * Math.log10(Sfx.phoneTrim)) + ' dB)' : 'OFF') + '</b>' + (Sfx.quiet !== Sfx.touchOnly ? ' (switched by hand)' : '') + '<br>' +
      'Seen as phone or tablet: <b>' + (Sfx.touchOnly ? 'yes' : 'no') + '</b> (touch points ' + (navigator.maxTouchPoints || 0) + ', coarse pointer ' + mq('(pointer: coarse)') + ', any fine pointer ' + mq('(any-pointer: fine)') + ', hover ' + mq('(any-hover: hover)') + ')<br>' +
      'Sliders: Sound ' + (sv ? sv.value : '?') + '%, Music ' + (mv ? mv.value : '?') + '%; Sound ' + (Sfx.enabled ? 'on' : 'off') + ', Music ' + (store.get('music', true) ? 'on' : 'off') + '<br>' +
      'Sound engine: ' + (c ? c.state + ', ' + c.sampleRate + ' Hz, latency ' + Math.round((c.baseLatency || 0) * 1000) + '+' + Math.round((c.outputLatency || 0) * 1000) + ' ms' : 'not started, tap a button') + '<br>' +
      'Level going to the speaker: <b>' + db(now) + '</b> (loudest lately ' + db(peak) + ')<br>' +
      'Screen ' + screen.width + 'x' + screen.height + ' @' + (window.devicePixelRatio || 1) + '<br>' +
      '<span style="font-size:11px;color:#666">' + navigator.userAgent.replace(/[<>&]/g, '') + '</span>';
  }
  const timer = setInterval(draw, 250); draw();
}
wire();
