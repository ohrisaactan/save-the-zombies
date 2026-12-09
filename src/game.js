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
  undo: '<path d="M9 14l-4 -4l4 -4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>',
  bulb: '<path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7"/><path class="glass" d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3"/><path d="M9.7 17h4.6"/>',
  x: '<path d="M18 6l-12 12M6 6l12 12"/>',
  next: '<path d="M9 6l6 6l-6 6"/>',
  fence: '<path d="M13.5 2.5l-8 11h6l-1.5 8l8 -11h-6z" fill="currentColor" stroke-width="1.6"/>', // the Fence switch: a lightning bolt (fences carry the power)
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
const Sfx = (() => {
  let ctx = null, master = null, enabled = store.get('sound', true), gestured = false;
  const mark = () => { gestured = true; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, mark, { capture: true, passive: true }));
  function ensure() {
    if (!enabled || !gestured) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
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
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(dur, o) {
    o = o || {};
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (o.at || 0), len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.freq || 3000; f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.value = o.vol || 0.1;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  return {
    noteCount: SCALE.length,
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; store.set('sound', v); if (v) ensure(); },
    unlock: ensure,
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
    whoosh() { noise(.2, { vol: .07, freq: 1100, q: .8 }); tone(170, .22, { type: 'triangle', vol: .05, slide: 3.2 }); },
    blab() { tone(620 + Math.random() * 520, .05, { type: 'square', vol: .028, slide: .8 + Math.random() * .6 }); },
    drop() { tone(150, .2, { vol: .16, slide: .45 }); noise(.12, { vol: .05, freq: 500, q: .7, at: .16 }); },
    // each earned star lands with a thump and a higher ding than the last
    star(i) { const f = [783.99, 987.77, 1318.5][i] || 1318.5; tone(f, .45, { type: 'triangle', vol: .15 }); tone(f * 2, .3, { vol: .05, at: .02 }); tone(f * 1.5, .5, { vol: .035, at: .07 }); tone(110, .16, { vol: .18, slide: .5 }); noise(.25, { vol: .035, freq: 9000, q: 1, at: .04 }); },
    // the stats ticking up
    tick() { tone(1400, .025, { vol: .02 }); },
  };
})();
/* ================= game state ================= */
const LV = window.LEVELS;
let devMode = store.get('dev', false) || location.hash === '#dev';
let unlockAll = store.get('unlockAll', false);
let showNums = store.get('nums', false);
let musicOn = store.get('music', true); // there is no music yet: the button only remembers its setting
const progress = store.get('progress', {});
const G = { idx: 0, mode: 'fence', showSol: false, fxToken: 0, loadToken: 0 };

// the bonus level appears once every regular level is complete (or with "Unlock all levels" / developer mode)
const bonusOpen = () => unlockAll || devMode || LV.filter(l => !l.bonus).every(l => progress[l.id] && progress[l.id].done);
const campaign = () => LV.filter(l => !l.bonus || bonusOpen());
function isUnlocked(i) {
  const list = campaign();
  if (unlockAll || devMode || i === 0) return true;
  if (list[i] && progress[list[i].id] && progress[list[i].id].done) return true; // finished levels stay open
  const prev = list[i - 1];
  return !!(prev && progress[prev.id] && progress[prev.id].done);
}
const staticOf = type => G.level.actors.filter(a => a.mode === 'static' && a.type === type).map(a => a.startCell);
const cellXY = c => ({ x: G.board.cells[c].x * S, y: G.board.cells[c].y * S });
const levelLabel = L => (L.bonus ? 'Bonus level' : 'Level ' + (campaign().indexOf(L) + 1));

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
  G.board = Engine.buildBoard(L.cells);
  G.st = new Int8Array(G.board.edges.length);
  G.actors = L.actors.map(a => { const s = Engine.moverStart(a); return { ...a, idx: s.idx, dir: s.dir, cell: a.startCell, anim: null }; });
  G.undo = []; G.moves = 0; G.hints = 0; G.solved = false; G.t0 = performance.now(); G.pausedAt = 0;
  G.prevClue = null; G.wasClosedKey = ''; G.tipIdx = 0; G.tipShown = false; G.hintTarget = null;
  G.fxToken++; G.loadToken++; // cancel effects and delayed win steps from a previous level
  lastInputAt = performance.now(); setNudge(false);
  const sol = Engine.solve(G.board, { zombies: staticOf('zombie'), robots: staticOf('robot'), limit: 2 });
  G.solInfo = sol;
  G.solSt = sol.count >= 1 ? Engine.edgesFromInside(G.board, sol.solutions[0].map(x => x === 1)) : null;
  // targets for the third star
  const fences = G.solSt ? G.solSt.reduce((n, v) => n + (v === 1 ? 1 : 0), 0) : 20;
  G.par = { moves: Math.ceil(fences * 1.3) + (L.moving ? 6 : 2), secs: 20 + fences * 6 };
  G.trace = null;
  buildBoardSVG();
  refresh(true);
  $('#lvl').textContent = L.bonus ? 'Bonus' : 'Level ' + (i + 1);
  hideTip(); hushVillain();
  store.set('last', L.id);
  G.guide = null; G.guideStarted = false; G.guideEdges = null;
  levelIntro(450);
  renderDev();
}
// Dr. Brainstein's taunt. On level 1, as soon as he has left, the hand guides the first two fences (see startGuide).
// Neither happens while a pop-up is open; closing the How to play pop-up runs this again.
function levelIntro(tauntMs) {
  const token = G.loadToken, L = G.level;
  setTimeout(() => {
    if (token !== G.loadToken) return;
    villainSay(TAUNTS[L.id] || 'You will never finish this one!', () => { if (token === G.loadToken) startGuide(); });
  }, tauntMs);
}
// Level 1 only: the hand shows the fence between the zombie and the robot, and once that is built, the fence
// between the zombie and the bolt. Then it stops and the player finds the rest (the Hint button still helps).
// It does not start if the player has already built a fence by themselves.
const isGuided = () => !!G.level && G.idx === 0 && !!G.level.tutorial;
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
    G.guide = null;
    // both guided fences are down: the tip card tells them how to finish on their own
    if (G.guideEdges && G.guideEdges.every(e => G.st[e] === 1) && !G.an.solved) setTip('<b>Nice!</b> Now join the sparks to close the fence around the baby.');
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
  svg.setAttribute('viewBox', `${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  // small boards don't blow up: a tile is never bigger than 50 design pixels (43 on the 390-wide phone layout is typical)
  svg.style.maxWidth = (w / S * 5).toFixed(2) + 'rem'; svg.style.maxHeight = (h / S * 5).toFixed(2) + 'rem';
  addDefs(svg, 'b', [minX, minY, w, h]);
  const layer = n => el('g', { class: n }, svg);
  const gBase = layer('basel'), gTiles = layer('tiles'), gLit = layer('lits'), gDeco = layer('deco'), gShadows = layer('shadows'), gEdges = layer('edges'),
    gGlow = layer('glows'), gOut = layer('outs'), gCore = layer('cores'), gMid = layer('mids'), gRuns = layer('runs'), gJoints = layer('joints'),
    gPips = layer('pips'), gHint = layer('hints'), gActors = layer('actors'), gArrows = layer('arrows'), gFx = layer('fx'), gHand = layer('handl');
  gGlow.setAttribute('filter', 'url(#bblur)');
  G.layers = { gHint, gHand, gFx, gActors, gJoints, gArrows, gRuns };
  parts.length = 0;
  b.cells.forEach(c => el('polygon', { points: hexPts(c, 1, 9), class: 'base' }, gBase));
  G.tileEls = b.cells.map(c => el('polygon', { points: hexPts(c, 1), class: tileClass(c) }, gTiles));
  G.litEls = b.cells.map(c => el('polygon', { points: hexPts(c, 1), class: 'lit', fill: 'url(#blit)' }, gLit));
  // small grass tufts on plain tiles only (never on bolt tiles or where a character stands or walks)
  const occupied = new Set(G.actors.flatMap(a => a.route));
  G.tuftEls = b.cells.map(c => (c.clue != null || occupied.has(c.i)) ? null : drawTuft(gDeco, c));
  // a gray track shows the way each walker goes
  G.actors.filter(a => a.mode !== 'static').forEach(a => drawTrack(gDeco, a.route.map(cellXY), a.mode === 'loop'));
  G.edgeEls = b.edges.map(e => {
    const A = b.verts[e.a], B = b.verts[e.b];
    const g = el('g', { class: 'edge' }, gEdges);
    el('line', { x1: A.x * S, y1: A.y * S, x2: B.x * S, y2: B.y * S, class: 'hl' }, g);
    drawX(g, (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
    return { g, f: fenceLines(A, B, [gGlow, gOut, gCore, gMid]) };
  });
  G.clueEls = b.cells.filter(c => c.clue != null).map(c => drawClue(gPips, c, 'b'));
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
  const an = Engine.analyze(G.board, G.st, actors);
  G.an = an;
  const badSet = new Set(an.badVerts);
  G.edgeEls.forEach((E, i) => {
    const s = G.st[i], e = G.board.edges[i];
    E.g.classList.toggle('x', s === 2);
    E.f.forEach(l => l.classList.toggle('on', s === 1));
    E.f[2].classList.toggle('bad', s === 1 && (badSet.has(e.a) || badSet.has(e.b)));
  });
  // fence corners get a small joint; a loose end gets a spark star so the player sees where the fence is still open
  const gJ = G.layers.gJoints; gJ.innerHTML = '';
  for (let v = 0; v < an.deg.length; v++) {
    if (!an.deg[v]) continue;
    const V = G.board.verts[v], x = (V.x * S).toFixed(1), y = (V.y * S).toFixed(1);
    if (an.deg[v] === 1) drawSpark(el('g', { class: 'loose', transform: `translate(${x} ${y})` }, gJ));
    else el('circle', { cx: x, cy: y, r: 3.3, class: 'joint' }, gJ);
  }
  G.clueEls.forEach(ce => {
    const used = an.clueCounts[ce.cell];
    ce.pips.forEach((p, k) => p.classList.toggle('used', k < used));
    ce.g.classList.toggle('over', an.clueState[ce.cell] === 'over');
    ce.num.textContent = used + '/' + ce.clue;
  });
  if (!silent && G.prevClue) {
    let chimed = false, buzzed = false;
    G.clueEls.forEach(ce => {
      const was = G.prevClue[ce.cell], now = an.clueState[ce.cell];
      if (now === 'done' && was !== 'done' && ce.clue > 0 && !chimed) { chimed = true; const p = cellXY(ce.cell); burst(p.x, p.y, ['#BDEBFF', '#F2FBFF'], 7, 'star'); }
      if (now === 'over' && was !== 'over') buzzed = true;
    });
    if (chimed && !an.solved) setTimeout(() => Sfx.chime(), 70);
    if (buzzed) Sfx.buzz();
  }
  G.prevClue = an.clueState.slice();
  updateArrows();
  // the hand goes once its edge has been changed (a walker hint also after any other move: the walkers have moved)
  const t = G.hintTarget;
  if (t && (G.st[t.e] === t.v || (t.timing && G.moves !== t.moves))) { clearHint(); if (t.guide) setTimeout(guideNext, 350); }
  if (!G.solved && an.solved) win();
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

// A closed fence that is not the answer: say so, but never show where it is wrong (the Hint button is for help).
function checkClosure() {
  const an = G.an;
  if (G.solved || !an.closed || an.solved) { if (!an.closed) G.wasClosedKey = ''; return; }
  const key = Array.from(G.st).join('') + '|' + G.actors.map(a => a.cell).join(',');
  if (key === G.wasClosedKey) return;
  G.wasClosedKey = key;
  wrongFence(wrongWhy(an));
}
// What the card says about a closed fence that is not the answer: the kind of mistake, never where it is.
function wrongWhy(an) {
  if (an.loops > 1) return 'It has to be only <b>one</b> continuous fence!';
  if (an.clueState.some(s => s === 'under')) return 'Not enough energy! Use up <b>all</b> the bolts.';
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
function snapshot() { return { st: G.st.slice(), actors: G.actors.map(a => ({ idx: a.idx, dir: a.dir, cell: a.cell })) }; }
function restore(s) {
  G.st.set(s.st);
  G.actors.forEach((a, i) => { const x = s.actors[i]; a.idx = x.idx; a.dir = x.dir; a.cell = x.cell; a.anim = null; a.pos = cellXY(a.cell); placeActor(a, a.pos); updateFacing(a); });
}
// One change to an edge. Placing or removing a fence is a move: every walker then takes its turn.
// X marks are only notes: they are free and nobody moves.
function changeEdge(e, v) {
  const was = G.st[e];
  if (was === v) return false;
  G.st[e] = v;
  if (was === 1 || v === 1) { G.moves++; stepWalkers(); }
  return true;
}
function feedback(e, v, n, fromV) {
  const E = G.board.edges[e];
  if (v === 1) {
    Sfx.fence(n);
    const cls = fromV === E.b ? 'popr' : 'pop', lines = [G.edgeEls[e].f[1], G.edgeEls[e].f[2]];
    lines.forEach(l => { l.classList.remove('pop', 'popr'); void l.getBoundingClientRect(); l.classList.add(cls); });
    setTimeout(() => lines.forEach(l => l.classList.remove(cls)), 260);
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
// Fence mode: a tap builds a fence, or removes the fence or X that is there.
// X mode (also press-and-hold, or right-click): a tap marks an X, or removes the X that is there.
function applyTap(e, xmode) {
  const s = G.st[e];
  const v = xmode ? (s === 2 ? 0 : 2) : (s === 0 ? 1 : 0);
  if (changeEdge(e, v)) { P.changed = true; feedback(e, v, nextNote()); refresh(); }
}
function dragEdge(e, fromV) {
  const s = G.st[e];
  if (!P.op) P.op = P.xmode ? (s === 2 ? 'unx' : 'x') : (s === 1 ? 'erase' : 'draw');
  let v;
  if (P.op === 'draw') v = 1;
  else if (P.op === 'erase') { if (s !== 1) return; v = 0; }
  else if (P.op === 'x') { if (s === 1) return; v = 2; }
  else { if (s !== 2) return; v = 0; }
  if (s === v) return;
  if (changeEdge(e, v)) { P.changed = true; feedback(e, v, nextNote(), fromV); refresh(); }
}
function finishGesture() {
  if (P.changed) {
    G.undo.push(P.snapshot);
    if (G.undo.length > 400) G.undo.shift();
    checkClosure();
  }
  P.changed = false;
}

function setupInput() {
  const svg = $('#board');
  svg.addEventListener('pointerdown', ev => {
    if (G.solved || !G.level) return;
    Sfx.unlock();
    ev.preventDefault();
    try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    const p = svgPoint(ev);
    Object.assign(P, { active: true, id: ev.pointerId, start: p, last: p, sx: ev.clientX, sy: ev.clientY, drag: false, longFired: false,
      xmode: ev.button === 2 || G.mode === 'x', snapshot: snapshot(), changed: false, op: null });
    P.lastV = nearestVertex(p, 0.45 * S);
    if (G.tipKind === 'mistake') hideTip();
    clearTimeout(P.timer);
    if (ev.pointerType !== 'mouse') {
      P.timer = setTimeout(() => {
        if (P.active && !P.drag) {
          P.longFired = true;
          const e = nearestEdge(P.start);
          if (e >= 0) { applyTap(e, true); if (navigator.vibrate) navigator.vibrate(12); }
        }
      }, 450);
    }
  });
  svg.addEventListener('pointermove', ev => {
    if (!P.active) { if (ev.pointerType === 'mouse' && G.level && !G.solved) hover(nearestEdge(svgPoint(ev))); return; }
    if (ev.pointerId !== P.id) return;
    const p = svgPoint(ev);
    if (!P.drag) {
      if (P.longFired || Math.hypot(ev.clientX - P.sx, ev.clientY - P.sy) < 9) return;
      P.drag = true; clearTimeout(P.timer); hover(-1);
    }
    const dx = p.x - P.last.x, dy = p.y - P.last.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (0.12 * S)));
    for (let k = 1; k <= n; k++) {
      const q = { x: P.last.x + dx * k / n, y: P.last.y + dy * k / n };
      const v = nearestVertex(q, 0.3 * S);
      if (v < 0 || v === P.lastV) continue;
      if (P.lastV >= 0) { const e = edgeBetweenVerts(P.lastV, v); if (e >= 0) dragEdge(e, P.lastV); }
      P.lastV = v; // non-adjacent jumps just re-anchor: no accidental edges
    }
    P.last = p;
  });
  const end = ev => {
    if (!P.active || ev.pointerId !== P.id) return;
    clearTimeout(P.timer);
    if (!P.drag && !P.longFired && ev.type === 'pointerup') { const e = nearestEdge(P.start); if (e >= 0) applyTap(e, P.xmode); }
    P.active = false;
    finishGesture();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('pointerleave', () => hover(-1));
  svg.addEventListener('contextmenu', e => e.preventDefault());
}
let hovered = -1;
function hover(e) {
  if (e === hovered) return;
  if (hovered >= 0 && G.edgeEls[hovered]) G.edgeEls[hovered].g.classList.remove('hover');
  hovered = e;
  if (e >= 0) G.edgeEls[e].g.classList.add('hover');
}

/* ================= actions ================= */
// The player flips the switch. Flipping to X while the level 1 guide is showing means they are playing on their
// own: the guide and its hand go away (the guide would otherwise flip the switch back to fence).
function pickMode(m) {
  if (m === 'x' && (G.guide || (G.hintTarget && G.hintTarget.guide))) { G.guide = null; if (G.hintTarget && G.hintTarget.guide) clearHint(); }
  setMode(m);
}
function setMode(m) {
  G.mode = m;
  $('#modeFence').classList.toggle('sel', m === 'fence');
  $('#modeX').classList.toggle('sel', m === 'x');
  Sfx.click();
}
// Undo takes back the last gesture and walks the walkers back with it. It still counts as one move for the score.
function undo() {
  if (G.solved) return;
  if (!G.undo.length) { toast('Nothing to undo'); return; }
  restore(G.undo.pop());
  G.moves++;
  clearHint();
  Sfx.erase();
  refresh(true);
  G.wasClosedKey = '';
}
// Restart button: clears the board and puts the walkers back. Undo brings everything back.
function resetLevel() {
  if (G.solved) return;
  const dirty = G.st.some(v => v !== 0) || G.actors.some(a => { const s = Engine.moverStart(a); return a.cell !== a.startCell || a.idx !== s.idx || a.dir !== s.dir; });
  if (!dirty) { toast('Already fresh!'); return; }
  G.undo.push(snapshot());
  G.st.fill(0);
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
    if (e >= 0) set.add(e);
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
  clearHint();
  const E = G.board.edges[p.e], A = G.board.verts[E.a], B = G.board.verts[E.b];
  const x1 = A.x * S, y1 = A.y * S, x2 = B.x * S, y2 = B.y * S, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const gH = G.layers.gHint;
  // the dashed ring marks the bolt tile the hint counts from; never a zombie, robot or empty tile (a ring there reads as "fence this one tile in")
  if (p.cell != null && G.board.cells[p.cell].clue != null) el('polygon', { points: hexPts(G.board.cells[p.cell], .88), class: 'hint-ring' }, gH);
  if (p.vert != null) { const V = G.board.verts[p.vert]; el('circle', { cx: V.x * S, cy: V.y * S, r: 11, class: 'hint-ring' }, gH); }
  el('line', { x1, y1, x2, y2, class: 'hint-line' + (p.v === 'remove' ? ' wrong' : '') }, gH);
  if (p.v === 'fence') el('line', { x1, y1, x2, y2, class: 'hint-ghost' }, gH);
  const g = el('g', { class: 'hand-at', transform: `translate(${mx.toFixed(1)} ${my.toFixed(1)})` }, G.layers.gHand);
  el('circle', { class: 'tap-ring', r: 9 }, g);
  drawHand(el('g', { class: 'hand-move' }, el('g', { transform: 'scale(1.25)' }, g)));
  // the switch at the bottom follows, so one plain tap does it (a tap in fence mode also takes a fence or X away)
  if (G.mode !== 'fence') setMode('fence');
  G.hintTarget = { e: p.e, v: HINT_V[p.v], timing: !!p.timing, moves: G.moves, guide: !!p.guide };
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
  let spare = -1;
  for (let e = 0; e < sol.length; e++) {
    const on = G.st[e] === 1, want = sol[e] === 1;
    if (G.st[e] === 2 && want) return null;
    if (on === want || (want && paths.has(e))) continue;
    if (on && !paths.has(e) && spare < 0) { spare = e; continue; }
    return null;
  }
  if (spare < 0) { // a free edge away from the fence, so the spare never touches it
    const sdeg = new Int8Array(b.verts.length);
    b.edges.forEach(E => { if (sol[E.i] === 1) { sdeg[E.a]++; sdeg[E.b]++; } });
    const ok = E => sol[E.i] !== 1 && !paths.has(E.i) && G.st[E.i] === 0;
    spare = b.edges.findIndex(E => ok(E) && !sdeg[E.a] && !sdeg[E.b]);
    if (spare < 0) spare = b.edges.findIndex(ok);
  }
  const keys = [...paths].filter(e => sol[e] === 1);
  if (spare >= 0) keys.push(spare);
  const movers = G.actors.filter(a => a.mode !== 'static'), sitters = G.actors.filter(a => a.mode === 'static').map(a => ({ type: a.type, cell: a.cell }));
  const shaped = st => keys.every(e => (st[e] === 1) === (sol[e] === 1));
  const solved = (st, ms) => Engine.analyze(b, st, sitters.concat(ms.map((m, i) => ({ type: movers[i].type, cell: m.route[m.idx] })))).solved;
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
function hint(free) {
  if (G.solved || !G.level) return;
  Sfx.unlock();
  const sol = G.solSt;
  if (!sol) { toast('No unique solution: no hints available'); return; }
  if (!free) G.hints++;
  if (G.level.moving) { const m = timingMove(); if (m) { pointAt({ ...m, timing: true, free }); return; } }
  for (let e = 0; e < G.st.length; e++) {
    const s = G.st[e];
    if ((s === 1 && sol[e] !== 1) || (s === 2 && sol[e] === 1)) { pointAt({ e, v: 'remove', free }); return; }
  }
  const missing = [];
  for (let e = 0; e < sol.length; e++) if (sol[e] === 1 && G.st[e] !== 1) missing.push(e);
  if (!missing.length) { toast('Everything is in place!'); return; }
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
  const hs = Engine.humanSolve(G.board, { zombies: staticOf('zombie'), robots: staticOf('robot'), initial: G.st.slice() });
  const paths = G.level.moving ? walkerPathEdges() : null;
  let held = null;
  for (const step of hs.steps) {
    const fences = step.edges.filter(x => x.v === 1 && G.st[x.e] !== 1 && sol[x.e] === 1).map(x => x.e);
    if (!fences.length) continue;
    const off = paths ? fences.filter(e => !paths.has(e)) : fences; // a gap on a walker's path waits until last
    if (!off.length) { if (!held) held = { step, e: pick(fences) }; continue; }
    pointAt({ e: pick(off), v: 'fence', cell: step.cell, vert: step.vert });
    return;
  }
  if (held) { pointAt({ e: held.e, v: 'fence', cell: held.step.cell, vert: held.step.vert }); return; }
  pointAt({ e: pick(missing), v: 'fence' }); // no named deduction from here: show a fence of the answer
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
// Stars: 1 for saving the zombies, 2 for doing it without hints, 3 for no hints and within the level's move and time targets.
function calcStars(secs) {
  if (G.hints > 0) return 1;
  return G.moves <= G.par.moves && secs <= G.par.secs ? 3 : 2;
}
function win() {
  G.solved = true;
  hover(-1); clearHint(); hideTip(); hushVillain(); setNudge(false);
  const L = G.level, secs = Math.round((performance.now() - G.t0) / 1000), bonusWasOpen = bonusOpen(), stars = calcStars(secs);
  const old = progress[L.id] || {};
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
    const vb = svg.viewBox.baseVal, cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2;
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
    // the title hops in letter by letter
    $('#winTitle').innerHTML = [...'Zombies saved!'].map((ch, i) => '<span style="animation-delay:' + (.42 + i * .04).toFixed(2) + 's">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>').join('');
    $('#winOf').textContent = levelLabel(L);
    $('#winNote').textContent = bonusNew ? 'Bonus level unlocked: Brainstein’s Lair!' : last ? 'That was the last one. Thanks for playtesting!' : '';
    $('#winStars').innerHTML = [0, 1, 2].map(k => starSVG(k < stars)).join('');
    $('#winStats').innerHTML = `<div title="Time">${icon('clock')}<span id="wsTime">${fmtTime(0)}</span></div><div title="Moves">${icon('hand')}<span id="wsMoves">0</span></div><div title="Hints used">${icon('bulb')}${G.hints}</div>`;
    $('#nextBtn').textContent = bonusNew ? 'Bonus' : last ? 'Levels' : 'Next';
    openOv('winOv');
    Sfx.drop(); setTimeout(() => Sfx.win(), 380);
    winParty(stars, secs, loadToken);
    renderDev();
  }, Math.max(1500, robotsDone + 900));
}
// The win scene for robots: once the power has run round, every robot sets off at the same moment and hops up to the nearest
// piece of fence, touches it, flickers with the shock, jumps back and is left burnt gray and smoking.
// Returns when (ms after the win) the last robot is burnt, so the win screen can wait for it.
function robotsTouchFence(token) {
  const b = G.board, live = () => G.solved && token === G.loadToken;
  const fences = b.edges.filter(e => G.st[e.i] === 1).map(e => { const A = b.verts[e.a], B = b.verts[e.b]; return { x: (A.x + B.x) / 2 * S, y: (A.y + B.y) / 2 * S }; });
  let end = 0;
  // robots that act at the same moment make one sound, not one each
  const heard = {}, sfx = name => { const now = performance.now(); if (now - (heard[name] || -1e9) > 80) { heard[name] = now; Sfx[name](); } };
  G.actors.filter(a => a.type === 'robot').forEach(a => {
    const from = cellXY(a.cell);
    const mid = fences.reduce((best, m) => Math.hypot(m.x - from.x, m.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y) ? m : best, fences[0]);
    if (!mid) return;
    const dist = Math.hypot(mid.x - from.x, mid.y - from.y), ux = (mid.x - from.x) / dist, uy = (mid.y - from.y) / dist;
    const reach = Math.max(0, dist - 15), to = { x: from.x + ux * reach, y: from.y + uy * reach }; // its face just touches the wire
    const start = 1050, walk = Math.min(1100, Math.max(420, reach * 14)), hops = Math.max(1, Math.round(reach / 16));
    const shockAt = start + walk, burntAt = shockAt + 620;
    end = Math.max(end, burntAt);
    const at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, ms);
    at(start, () => { if (Math.abs(ux) > .2) a.el.classList.toggle('flip', ux > 0); sfx('step'); glide(a, from, to, walk, hops, 6); });
    at(shockAt, () => {
      sfx('zap');
      const g = el('g', { transform: `translate(${mid.x.toFixed(1)} ${mid.y.toFixed(1)})` }, G.layers.gFx);
      el('path', { d: 'M0 -14 L3.5 -3.5 L14 0 L3.5 3.5 L0 14 L-3.5 3.5 L-14 0 L-3.5 -3.5z', class: 'lzap' }, g);
      setTimeout(() => g.remove(), 600);
      burst(mid.x, mid.y, ['#ffffff', '#8FD8FF', '#FFD23F'], 14, 'star');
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
function glide(a, from, to, dur, hops, height) {
  const t0 = performance.now(), el0 = a.el;
  const step = now => {
    if (a.el !== el0 || !el0.isConnected) return;
    const t = Math.max(0, Math.min(1, (now - t0) / dur)), hop = Math.abs(Math.sin(Math.PI * t * hops)) * height;
    a.pos = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    placeActor(a, { x: a.pos.x, y: a.pos.y - hop });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// Everything on the win screen after it drops in: confetti, stars landing one by one with sparkles, hearts, stats counting up.
const STAR_AT = [.95, 1.3, 1.65]; // seconds after the screen opens that each star lands (matches the CSS)
function winParty(stars, secs, token) {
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
  for (let k = 0; k < stars; k++) at(STAR_AT[k] * 1000 + 220, () => {
    Sfx.star(k);
    const r = row.children[k].getBoundingClientRect(), o = ov.getBoundingClientRect(), x = r.left + r.width / 2 - o.left, y = r.top + r.height / 2 - o.top, size = r.width * (k === 2 ? 1.2 : 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + rnd(-.2, .2), d = rnd(.6, 1) * size; piece('wspark', x, y, '--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;background:' + ['#FFD23F', '#ffffff', '#FFE98A'][i % 3] + ';color:' + ['#FFD23F', '#ffffff', '#FFE98A'][i % 3]); }
    row.classList.remove('thud'); void row.offsetWidth; row.classList.add('thud');
  });
  // after the last star: a giggle and hearts floating up from the zombie
  const done = (STAR_AT[Math.max(0, stars - 1)] + .4) * 1000;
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
  const seq = loopSeq(), svg = $('#board');
  if (!seq.length) return;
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
function hushVillain() {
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
  later(260, () => b.classList.add('show'));
  letters.forEach((s, i) => later(typeStart + i * per, () => { s.style.visibility = ''; if (i % 2 === 0 && s.textContent.trim()) Sfx.blab(); }));
  const typed = typeStart + letters.length * per, hold = 1300 + Math.max(0, letters.length - 28) * 30;
  later(typed + hold, () => b.classList.remove('show'));
  later(typed + hold + 150, () => doc.classList.remove('show'));
  later(typed + hold + 380, () => { talk.classList.remove('talking'); if (done) done(); });
}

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
  hushVillain();
  if (!ovStack.length && G.level && !G.solved && !G.pausedAt) G.pausedAt = performance.now(); // the level clock stops while a menu is open
  if (ovStack[ovStack.length - 1] !== id) ovStack.push(id);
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
  lastInputAt = performance.now();
}
const overlayOpen = () => !!document.querySelector('.overlay.open');
function startLevel(i) {
  const list = campaign(), L = list[Math.max(0, Math.min(i, list.length - 1))];
  const seen = howSeen(), fresh = levelNeeds(L).filter(k => !seen.includes(k));
  closeOv(); loadLevel(i);
  if (fresh.length) openHow(fresh, true); // something new in this level: its lesson pops up over the board
}

function renderLevelList() {
  const list = campaign(), box = $('#levelList');
  box.innerHTML = '';
  list.forEach((L, i) => {
    const pr = progress[L.id], done = pr && pr.done, open = isUnlocked(i), stars = done ? (pr.stars || 1) : 0;
    const b = document.createElement('button');
    b.className = 'lvl' + (G.level === L ? ' cur' : '');
    b.disabled = !open;
    b.title = L.name; b.setAttribute('aria-label', levelLabel(L) + ': ' + L.name + (open ? '' : ' (locked)'));
    b.innerHTML = open ? `<span>${L.bonus ? '★' : i + 1}</span><span class="ministars">${[0, 1, 2].map(k => starSVG(k < stars)).join('')}</span>` : icon('lock', 'lock');
    b.onclick = () => { Sfx.click(); startLevel(i); };
    box.appendChild(b);
  });
  $('#levelHint').textContent = bonusOpen() ? 'The star level is the bonus: Brainstein’s Lair.' : 'Finish a level to open the next one.';
}
function syncToggles() {
  document.querySelectorAll('[data-toggle="sound"]').forEach(b => { b.classList.toggle('off', !Sfx.enabled); b.setAttribute('aria-pressed', Sfx.enabled); });
  document.querySelectorAll('[data-toggle="music"]').forEach(b => { b.classList.toggle('off', !musicOn); b.setAttribute('aria-pressed', musicOn); });
  $('#optNums').setAttribute('aria-checked', showNums); $('#optUnlock').setAttribute('aria-checked', unlockAll); $('#optDev').setAttribute('aria-checked', devMode);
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
];
// A small board for the How to play pages. spec: cells [[q, r, clue]], inside [cells] (fence = their outline),
// fences / xs [[cell, side]] with side 0 upper-right, 1 right, 2 lower-right, 3 lower-left, 4 left, 5 upper-left.
// The board can change while it is shown: set() a fence or X and the fences and bolts are drawn again.
function miniBoard(spec) {
  const b = Engine.buildBoard(spec.cells.map(([q, r, clue]) => ({ q, r, clue: clue == null ? null : clue })));
  const st = new Int8Array(b.edges.length);
  if (spec.inside) Engine.edgesFromInside(b, b.cells.map(c => spec.inside.includes(c.i))).forEach((v, e) => { if (v === 1) st[e] = 1; });
  (spec.fences || []).forEach(([c, k]) => { st[b.cells[c].edges[k]] = 1; });
  (spec.xs || []).forEach(([c, k]) => { st[b.cells[c].edges[k]] = 2; });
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
  ['basel', 'tiles', 'lits', 'deco', 'edges', 'glows', 'outs', 'cores', 'mids', 'joints', 'pips', 'actors', 'arrows', 'fx', 'handl', 'badges'].forEach(n => { L[n] = el('g', { class: n }, svg); });
  L.glows.setAttribute('filter', 'url(#hblur)');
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
  let fresh = new Set();
  const bad = new Set();
  function redraw() {
    ['edges', 'glows', 'outs', 'cores', 'mids', 'joints', 'pips'].forEach(n => { L[n].innerHTML = ''; });
    const deg = new Int8Array(b.verts.length);
    b.edges.forEach(e => {
      const A = b.verts[e.a], B = b.verts[e.b];
      if (st[e.i] === 1) {
        const ls = fenceLines(A, B, [L.glows, L.outs, L.cores, L.mids]);
        ls.forEach(l => l.classList.add('on'));
        if (fresh.has(e.i)) { ls[1].classList.add('pop'); ls[2].classList.add('pop'); }
        if (bad.has(e.i)) ls[2].classList.add('bad');
        deg[e.a]++; deg[e.b]++;
      }
      if (st[e.i] === 2) drawX(el('g', { class: 'edge x' }, L.edges), (A.x + B.x) / 2 * S, (A.y + B.y) / 2 * S);
    });
    b.verts.forEach(V => {
      if (deg[V.i] === 1) drawSpark(el('g', { class: 'loose', transform: `translate(${(V.x * S).toFixed(1)} ${(V.y * S).toFixed(1)})` }, L.joints));
      else if (deg[V.i] > 1) el('circle', { cx: V.x * S, cy: V.y * S, r: 3.3, class: 'joint' }, L.joints);
    });
    b.cells.forEach(c => {
      if (c.clue == null) return;
      const ce = drawClue(L.pips, c, 'h'), used = c.edges.filter(e => st[e] === 1).length;
      ce.pips.forEach((p, k) => p.classList.toggle('used', k < used));
      if (used > c.clue) ce.g.classList.add('over');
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
  const M = { svg, b, st, L, xy, mid, set, redraw };
  M.actor = (type, c) => {
    const g = drawFace(L.actors, type), p = xy(c);
    g.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 2).toFixed(1)}px)`;
    return g;
  };
  if (spec.track) drawTrack(L.deco, spec.track.map(xy), spec.loop);
  if (spec.arrow) drawArrow(L.arrows, xy(spec.arrow[0]), xy(spec.arrow[1]));
  (spec.actors || []).forEach(([type, c]) => M.actor(type, c));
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
function lessonPlay(page, box) {
  lessonStop();
  const run = lesson.run;
  let round = 0;
  const go = () => {
    if (run !== lesson.run) return;
    const t0 = performance.now(); // step times count from the start of the round, even when a step is added from inside another
    const at = (ms, fn) => lesson.timers.push(setTimeout(() => { if (run === lesson.run) fn(); }, Math.max(0, t0 + ms - performance.now())));
    const first = round === 0;
    const sfx = (name, arg) => { if (first) Sfx[name](arg); };
    const show = M => { box.innerHTML = ''; box.appendChild(M.svg); return M; };
    const total = page.anim({ at, sfx, show });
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
// Page 2: on one board the hand taps two fences next to a 2 bolt (tick), then a third (one too many: cross).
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
    at(1150, () => hand.to(M.mid(0, 1)));
    tap(1550, 1, 1);
    at(2050, () => { lessonBadge(M, true); sfx('chime'); });
    at(3100, () => { M.L.badges.innerHTML = ''; hand.to(M.mid(0, 2)); });
    tap(3500, 2, 2);
    at(3900, () => { hand.hide(); lessonBadge(M, false); sfxWrong(sfx); });
  });
  return 6000;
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

const levelNeeds = L => ['goal', 'bolt'].concat(L.cells.some(c => c.clue === 0) ? ['zero'] : [], L.moving ? ['walk'] : []);
const howSeen = () => store.get('howSeen', store.get('seenHow', false) ? HOW.map(h => h.key) : []);
const howKnown = () => ['goal', 'bolt'].concat(howSeen());
let howPage = 0, howPages = HOW, howThen = false;
function showHow(page) {
  howPage = page;
  const P = howPages[page], box = $('#howPic');
  lessonStop(); box.innerHTML = '';
  if (P.anim) lessonPlay(P, box); else box.appendChild(howPicture(P.pic));
  $('#howText').textContent = P.text;
  // one dot per page; tapping a dot goes to that page
  $('#howDots').innerHTML = howPages.length > 1 ? howPages.map((h, k) => '<button data-k="' + k + '" aria-label="Page ' + (k + 1) + '"' + (k === page ? ' class="on" aria-current="step"' : '') + '><i></i></button>').join('') : '';
  $('#howNext').textContent = page < howPages.length - 1 ? 'Next' : howThen ? 'Let’s play!' : 'Got it';
}
// then = true when the pop-up opens at the start of a level: closing it starts that level's intro
function openHow(keys, then) { howPages = HOW.filter(h => keys.includes(h.key)); howThen = !!then; showHow(0); openOv('helpOv'); }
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
  store.set('taughtX', {}); store.set('seenHow', false); store.set('howSeen', []);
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
  on('#modeX', () => pickMode('x'));
  on('#undoBtn', undo);
  on('#resetBtn', resetLevel);
  on('#hintBtn', hint);
  on('#tipnext', () => { Sfx.click(); showTip(G.tipIdx + 1); });
  on('#tipclose', () => { Sfx.click(); hideTip(); });
  // play screen menu button opens the pause menu
  on('#menuBtn', () => { Sfx.click(); $('#pauseLvl').textContent = levelLabel(G.level); syncToggles(); openOv('pauseOv'); });
  on('#resumeBtn', () => { Sfx.click(); closeOv(); });
  on('#pauseRestart', () => { Sfx.click(); startLevel(G.idx); });
  on('#pauseLevels', () => { Sfx.click(); renderLevelList(); openOv('levelsOv'); });
  on('#pauseHow', () => { Sfx.click(); openHow(howKnown()); });
  on('#pauseHome', () => { Sfx.click(); closeOv(); openOv('titleOv'); }); // back to the home page; Play picks up from the first unfinished level
  // title screen
  on('#playGo', () => { Sfx.click(); startLevel(firstOpenLevel()); });
  on('#levelsGo', () => { Sfx.click(); renderLevelList(); openOv('levelsOv'); });
  on('#howGo', () => { Sfx.click(); openHow(howKnown()); });
  on('#settingsGo', () => { Sfx.click(); syncToggles(); openOv('settingsOv'); });
  $('#howDots').onclick = e => { const d = e.target.closest('button[data-k]'); if (d && +d.dataset.k !== howPage) { Sfx.click(); showHow(+d.dataset.k); } };
  on('#howNext', () => { Sfx.click(); if (howPage < howPages.length - 1) showHow(howPage + 1); else howDone(); });
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => { Sfx.click(); if (b.closest('#helpOv')) howDone(); else backOv(); }; });
  // sound and music buttons (pause menu and settings). Music has nothing to play yet.
  document.querySelectorAll('[data-toggle="sound"]').forEach(b => { b.onclick = () => { Sfx.enabled = !Sfx.enabled; syncToggles(); if (Sfx.enabled) Sfx.click(); }; });
  document.querySelectorAll('[data-toggle="music"]').forEach(b => { b.onclick = () => { musicOn = !musicOn; store.set('music', musicOn); syncToggles(); Sfx.click(); }; });
  on('#optNums', () => { showNums = !showNums; store.set('nums', showNums); syncToggles(); Sfx.click(); });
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
  // Levels on the win screen: pick any level; closing the list goes to the home page
  on('#winLevelsBtn', () => { Sfx.click(); closeOv(); openOv('titleOv'); renderLevelList(); openOv('levelsOv'); });
  on('#nextBtn', () => {
    Sfx.click();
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
    else if (k === 'h') hint();
    else if (k === 'escape') $('#menuBtn').click();
    else if (k === '`') { devMode = !devMode; store.set('dev', devMode); syncToggles(); renderDev(); }
  });
  drawHand(document.querySelector('.nudge-hand .hand-move'), 0);
  syncToggles();
  fitUI(); window.addEventListener('resize', fitUI);
  requestAnimationFrame(tick);
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => { lastInputAt = performance.now(); setNudge(false); }, { capture: true, passive: true }));
  setInterval(checkIdle, 500);
  // a board is ready behind the title screen
  loadLevel(firstOpenLevel());
}
wire();
