// Video 06, version 3 "Dear Santa" (21 Dec 2026): the evil robot writes to Santa. Level 13 with the Christmas lights; the
// part of the lights away from the two 5 tiles is up before the video starts (set, not as moves), so the fence round
// both 5s is drawn on screen. The robot: "Dear Santa, I've been VERY good this year." / "I would NEVER chase a baby."
// The lights close, "…just ONE baby.", he goes for it: ZAP. Burnt: "…does this count?" NAUGHTY LIST! Ends on the question.
// Lights, hats, snow and words are video-only ("Christmas edit").   node tools/video/make.js santa-level13-robot
const quiet = require('./_quiet'), { winning, restart, pageTime } = require('./_hook');
const RED = '#FF4B4B';
const stampOff = v => v.run(() => document.querySelectorAll('#vid .big').forEach(b => b.remove())); // gone at once, no fade
// the robots' middle on screen, unzoomed (taken back through the zoom now on the screen); which: one robot only
const robotXY = (v, which) => v.run(which => {
  const rs = G.actors.filter(a => a.type === 'robot'), bs = (which == null ? rs : [rs[which]]).map(a => a.el.getBoundingClientRect());
  const m = new DOMMatrix(getComputedStyle(document.getElementById('app')).transform).inverse();
  const p = m.transformPoint(new DOMPoint(bs.reduce((s, b) => s + b.left + b.width / 2, 0) / bs.length, bs.reduce((s, b) => s + b.top + b.height / 2, 0) / bs.length));
  return [p.x, p.y];
}, which);
// a finger drag while the picture is zoomed (VID.zoom k, x, y → tx, ty): the corners are aimed where they show on screen
const zoomedDrag = async (v, [k, x, y, tx, ty], corners, o) => {
  const verts = v.geo.verts;
  v.geo.verts = verts.map(([px, py]) => [px * k + tx - x * k, py * k + ty - y * k]);
  try { await v.drag(corners, o); } finally { v.geo.verts = verts; }
};
const DRAW_ZOOM = [1, 0, 0, 0, 0]; // the picture while the lights are drawn: the whole board, not zoomed (designer, 21 Dec)
module.exports = {
  level: 13,
  seconds: 15, // replaced by the real length once the shot list has played
  cover: 1,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    // draw a stamp and a big bubble once, unseen: the first drawing of new shapes is slow and would stutter the video
    await v.run(R => { VID.stamp('NAUGHTY LIST!', 200, 400, R, 54); VID.big('ZAP!', 100, 100); VID.bubble('x', 'robot', true); document.querySelectorAll('#vid .big,#vid .bub').forEach(b => { b.style.opacity = '.01'; }); }, RED);
    await new Promise(r => setTimeout(r, 600));
    await v.run(() => { document.querySelectorAll('#vid .big').forEach(b => b.remove()); VID.bubble(null); });

    // the answer loop, and the stretch of it drawn on screen: the shortest run of sides that holds every side of the two 5s
    const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
    const { fives, fixed } = await v.run(() => ({
      fives: G.board.cells.filter(c => c.clue === 5).flatMap(c => c.edges),
      fixed: [...G.fixed],
    }));
    const path = v.walk(sol, v.geo.edges[sol[0]][0]), n = path.length - 1, ring = path.slice(0, n);
    const edgeOf = new Map(v.geo.edges.map(([a, b], e) => [[a, b].sort((x, y) => x - y).join(), e]));
    const sideEdge = k => edgeOf.get([ring[k % n], ring[(k + 1) % n]].sort((x, y) => x - y).join()); // side k: ring[k] → ring[k+1]
    const need = new Set(fives.filter(e => sol.includes(e)));
    let best = null;
    for (let s = 0; s < n; s++) for (let len = 1; len <= n; len++) {
      const es = Array.from({ length: len }, (_, j) => sideEdge(s + j));
      if (es.some(e => fixed.includes(e))) break; // never draw over the iron fence: it is already there
      if ([...need].every(e => es.includes(e))) { if (!best || len < best.len) best = { s, len }; break; }
    }
    if (!best) throw new Error('no stretch of the loop holds both 5s without the iron fence');
    this.draw = Array.from({ length: best.len + 1 }, (_, j) => ring[(best.s + j) % n]);
    const drawn = new Set(Array.from({ length: best.len }, (_, j) => sideEdge(best.s + j)));
    this.pre = sol.filter(e => !drawn.has(e) && !fixed.includes(e));
    console.log('[shot] sides drawn on screen:', best.len, 'set before:', this.pre.length);
    await v.run(pre => { pre.forEach(e => { G.st[e] = 1; }); refresh(true); }, this.pre);
    await v.run(() => { // every fence side that changes from here on, for the check after the drawing
      window.__edgeLog = []; let was = [...G.st];
      const look = () => { G.st.forEach((x, e) => { if (x !== was[e]) window.__edgeLog.push([e, x, G.solSt[e]]); }); was = [...G.st]; requestAnimationFrame(look); };
      look();
    });

    // the win screen never opens; the moments the robots are shocked and burnt are kept, with NAUGHTY! on the first
    await v.run(() => {
      const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
      window.__shocked = []; window.__burnt = [];
      G.actors.filter(a => a.type === 'robot').forEach(a => new MutationObserver(() => {
        if (a.el.classList.contains('shocked') && !a.__x) {
          a.__x = 1; window.__shocked.push(performance.now());
          if (window.__zaps) { // ZAP! beside this robot: above the top one, below the other
            const rs = G.actors.filter(x => x.type === 'robot'), b = a.el.getBoundingClientRect(), top = rs.every(x => x === a || x.el.getBoundingClientRect().top >= b.top);
            VID.big('ZAP!', Math.min(330, Math.max(110, b.left + b.width / 2 + 50)), top ? b.top - 45 : b.bottom + 55);
          }
        }
        if (a.el.classList.contains('burnt') && !a.__b) { a.__b = 1; window.__burnt.push(performance.now()); }
      }).observe(a.el, { attributes: true, attributeFilter: ['class'] }));
      document.body.classList.add('nohud');
      document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); });
    });
    // the talking robot: the one the bubble follows (the first robot)
    this.r = await robotXY(v, 0);
    await v.ui('zoom', 2, this.r[0], this.r[1] - 10, 216, 450, .001);
    await new Promise(r => setTimeout(r, 300));
  },

  async play(v) {
    const few = this.few; // the fewer-words version (santa-level13-few): only the letter, no other lines
    // the letter
    await v.at(150);
    await v.ui('bubble', 'Dear Santa,<br>I’ve been <b>VERY</b><br>good this year.', 'robot', true);
    v.mark('letter');
    await v.at(2700);
    await v.ui('bubble', null);
    await v.ui('zoom', ...DRAW_ZOOM, .3);
    await v.at(3000);
    if (!few) await v.ui('bubble', 'I would <b>NEVER</b><br>chase a baby.');
    // the lights round the two 5s
    await v.at(3300);
    v.mark('drag');
    // one stroke (a new stroke that starts on the end of a fence can count as erasing), aimed through the zoom (aimed at
    // the unzoomed board it cut across a wrong side), with the finger stopping for a
    // moment at two corners, so it is not one even beat
    await zoomedDrag(v, DRAW_ZOOM, this.draw, { ms: 140, seed: 13, pause: { 4: 170, 7: 110 } });
    const solved = await v.until(() => G.solved);
    v.mark('solved', solved);
    const wrong = await v.run(() => window.__edgeLog.filter(([e, x, sol]) => x === 1 && sol !== 1));
    console.log('[shot] fence sides drawn:', await v.run(() => window.__edgeLog.length), '| wrong sides:', JSON.stringify(wrong));
    await v.run(() => { window.__zaps = true; });
    await v.ui('lightsOn'); await v.ui('bubble', null);
    await v.at(solved + 350);
    if (!few) await v.ui('bubble', '…just <b>ONE</b> baby.');
    await v.at(solved + 1050); // he goes for it
    const first = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', first);
    await v.ui('bubble', null);
    const burnt = await v.until(() => window.__burnt.length >= 2, null, 8000);
    v.mark('burnt', burnt);
    await stampOff(v);

    // the verdict
    const r = await robotXY(v); // both robots in the middle of the picture
    await v.ui('zoom', 2.8, r[0], r[1], 250, 380, .3); // close on the two robots; the baby beside the top one is pushed off the right edge
    if (!few) {
      await v.at(burnt + 450);
      await v.ui('bubble', '…does this<br><b>count</b>?', 'robot', true);
      v.mark('count');
    }
    const t = few ? burnt + 650 : burnt + 1900; // the verdict comes straight away when he says nothing
    await v.at(t);
    await v.run(R => { VID.stamp('NAUGHTY<br>LIST!', 245, 385, R, 60); document.querySelector('#vid .big').style.lineHeight = '.95'; // over the robots only, not the baby
      G.actors.forEach((a, i) => { if (a.type === 'robot') VID.badge(i, true); }); Sfx.buzz(); }, RED);
    v.mark('naughty');
    await v.at(t + 1400);
    await v.ui('bubble', null); await stampOff(v);
    await v.ui('zoom', 2.1, r[0], r[1], 236, 350, .45); // eased back a little: room for the question and the end card
    await v.ui('label', 'Are <b>YOU</b> on the<br>naughty list<br>this year?');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return t + 1400 + 3000;
  },
};
