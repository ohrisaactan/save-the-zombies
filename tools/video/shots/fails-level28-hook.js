// Video 10 "3 ways to fail Level 28" (Patrol Panic, the main level the play-testers took longest on). Opens on the third
// fail (the right fence closed too early: the patrolling robot is still inside, the baby cries), then the list:
//  1. too many fences (one tile too many: a bolt goes red)   2. not enough bolts (the 4-bolt tile left out)
//  3. closing too early (the robot is still inside)           then the trick: wait for him to step out, close, ZAP.
// Each fail starts from a nearly finished fence put straight on the board (walkers where they would be), and the finger
// puts on the last piece, so the game's own reaction is what shows. Make it with:  node tools/video/make.js fails-level28-hook
const quiet = require('./_quiet'), F = require('./_fast');
const TOO_MANY = [7], TOO_FEW = [9, 12]; // tiles changed from the answer (checked in the game: one reason each, no robot inside)

// set up a board state (in the page): 'early' (the answer minus its last piece, everyone where the level starts them) or
// a list of tiles to change from the answer (from the moment just before its last piece)
const put = (v, kind) => v.run(kind => {
  const X = window.__S10, B = G.board;
  let base;
  if (kind === 'early') base = { st: X.sol.slice(), rot: X.solRot.slice(), actors: X.fresh.actors };
  else {
    const ins = X.inside.slice(); kind.forEach(t => { ins[t] = !ins[t]; });
    const st = Engine.edgesFromInside(B, ins);
    base = { st: Array.from(st, s => (s === 1 ? 1 : 0)), rot: X.pre.rot.slice(), actors: X.pre.actors };
  }
  base.st[X.last] = 0;
  const svg = document.getElementById('board'); svg.classList.remove('won', 'flash', 'closed', 'flicker', 'shake');
  restore(base); G.wasClosedKey = ''; G.cry = null; refresh(true);
}, kind);

// where to look when the robot goes for a baby: between the walking robot and the baby nearest to it, nearer the baby (screen, unzoomed)
const cryFocus = v => v.run(() => {
  const mid = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const r = mid(G.actors.find(a => a.type === 'robot' && a.mode !== 'static').el);
  const z = G.actors.filter(a => a.type === 'zombie').map(a => mid(a.el)).sort((a, b) => Math.hypot(a[0] - r[0], a[1] - r[1]) - Math.hypot(b[0] - r[0], b[1] - r[1]))[0];
  return [r[0] * .35 + z[0] * .65, r[1] * .35 + z[1] * .65]; // nearer the baby, where it ends
});

module.exports = {
  level: 28,
  seconds: 20, // replaced by the real length once the shot list has played
  cover: .8,

  async before(v) {
    await v.ui('warm'); await quiet(v); await F.watchRobots(v);
    // the answer, the moment before its last piece, and the board at the start: worked out by the game's own hints
    await v.run(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const next = () => { let m = null; const o = window.pointAt; window.pointAt = q => { m = q; }; const h = G.hints; try { hint(false, true); } finally { window.pointAt = o; G.hints = h; } return m; };
      const lastPiece = m => m.v === 'fence' && G.solSt.reduce((n, s, e) => n + (s === 1 && G.st[e] !== 1 && !G.iron.has(e) ? 1 : 0), 0) === 1;
      const fresh = snapshot();
      let last = null;
      for (let k = 0; k < 80; k++) {
        while (G.spinQ) await wait(50);
        const m = next(); if (lastPiece(m)) { last = m.e; break; }
        if (m.spin != null) spinTap(m.spin); else changeEdge(m.e, m.v === 'fence' ? 1 : 0);
        refresh(true); checkClosure(); await wait(30);
      }
      while (G.spinQ) await wait(50);
      const pre = snapshot(), sol = Array.from(pre.st); sol[last] = 1;
      // which tiles the answer has inside (asked of the engine: putting the last piece on the board would win the level)
      const inside = Array.from(Engine.analyze(G.board, Int8Array.from(sol), [], G.iron).inside).map(Boolean);
      window.__S10 = { fresh, pre, last, sol, solRot: pre.rot.slice(), inside };
      // when a robot sets off for a baby (the crying starts 0.26 s later)
      const reach = window.robotsReachBabies;
      window.robotsReachBabies = function (an) { window.__cryAt = performance.now(); return reach(an); };
    });
    this.last = await v.run(() => window.__S10.last);
    // the opening: closed too early, the robot goes for the baby
    await put(v, 'early');
    await F.sleep(300);
    await F.tap(v, F.edgeMid(v, this.last), 60);
    await v.until(() => window.__cryAt); const cryAt = await v.run(() => window.__cryAt); // page clock
    this.focus = await cryFocus(v);
    await v.ui('hook', 'How did <b>HE</b><br>get in?!', 62);
    await F.zoom(v, 1.9, ...this.focus, 216, 400, .001);
    await v.until(c => performance.now() > c, cryAt + 650);
  },

  async play(v) {
    await v.at(150); await F.zoom(v, 2.2, ...this.focus, 216, 400, .3); // a punch-in as the baby cries
    await v.at(1900);
    // 1. too many fences
    // a cut (not a reload of the level, which would lose the robot watchers): white flash, opening words gone, no zoom
    await v.ui('white'); await v.ui('hook', null); await F.zoom(v, 1, 0, 0, 0, 0, .001); await F.noHud(v);
    await put(v, TOO_MANY);
    await v.ui('label', '3 ways to fail<br><b>Level 28</b>'); await v.ui('caption', '1. Too many <b>fences</b>');
    await v.at(2700);
    await F.tap(v, F.edgeMid(v, this.last), 70);
    let closed = await v.until(() => G.an.closed);
    await v.at(closed + 400); await v.ui('ring', ...v.xy(3), v.geo.tile * .8); await v.ui('caption', 'This bolt is<br>used <b>too much</b>!');
    await v.at(closed + 2000); await v.ui('ring', 0);
    // 2. not enough bolts
    await v.ui('white'); await put(v, TOO_FEW);
    await v.ui('label', '2. Not enough <b>bolts</b>'); await v.ui('caption', null);
    await v.at(closed + 2700);
    await F.tap(v, F.edgeMid(v, this.last), 70);
    closed = await v.until(() => G.an.closed);
    await v.at(closed + 400); await v.ui('ring', ...v.xy(9), v.geo.tile * .8); await v.ui('caption', '4 bolts here.<br><b>No power!</b>');
    await v.at(closed + 2000); await v.ui('ring', 0);
    // 3. the right fence, too early
    await v.ui('white'); await put(v, 'early');
    await v.ui('label', '3. Close it too <b>early</b>'); await v.ui('caption', null);
    await v.run(() => { window.__cryAt = null; });
    await v.at(closed + 2700);
    await F.tap(v, F.edgeMid(v, this.last), 70);
    const cry = await v.until(() => window.__cryAt);
    const f = await cryFocus(v);
    await v.at(cry + 250); await F.zoom(v, 1.8, ...f, 216, 360, .3); await v.ui('caption', 'He was still<br><b>inside</b>!');
    await v.at(cry + 2300);
    // the trick: wait for him to step out
    await v.ui('white'); await F.zoom(v, 1, 0, 0, 0, 0, .001); await put(v, 'early');
    await v.ui('label', 'The trick:<br><b>WAIT</b> for him…'); await v.ui('caption', null);
    await v.at(cry + 2900);
    await F.hints(v, { gap: 520, hold: 60 });
    const won = await v.until(() => G.solved, null, 20000);
    v.mark('solved', won);
    await v.ui('caption', null);
    const zap = await v.until(() => window.__zaps.length > 0, null, 10000);
    v.mark('zap', zap);
    await v.ui('big', 'ZAP!', 216, 620);
    const burnt = await v.until(() => window.__burnt.length === window.__robots, null, 10000);
    await v.at(burnt + 300); await v.ui('clearBig');
    await v.ui('label', 'Which one did<br><b>YOU</b> do?');
    await v.at(burnt + 700); await v.ui('endCard', { over: true });
    return burnt + 3600;
  },
};
