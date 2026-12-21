// Video 07 "How to wrap a present" (Christmas, Level 5: one baby, the robot right beside it). The fence is a red
// ribbon, the baby is the present. "How to wrap a present": the ribbon goes round the baby, a bow pops on. The robot:
// "Can I just peek?", turns and goes for it: ZAP. Close on him burnt, the baby: "Not until Christmas!" Ends: "Do YOU
// peek at your presents?" Ribbon, bow, hat, snow: video-only.
//   node tools/video/make.js wrap-level5
const quiet = require('./_quiet');
const stampOff = v => v.run(() => document.querySelectorAll('#vid .big').forEach(b => b.remove())); // gone at once, no fade
const solution = async v => {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
  return v.walk(sol, left);
};
// the robot's middle on screen, unzoomed (taken back through the zoom now on the screen)
const robotXY = v => v.run(() => {
  const b = G.actors.find(a => a.type === 'robot').el.getBoundingClientRect();
  const m = new DOMMatrix(getComputedStyle(document.getElementById('app')).transform).inverse();
  const p = m.transformPoint(new DOMPoint(b.left + b.width / 2, b.top + b.height / 2));
  return [p.x, p.y];
});
// the bow's place: just above the top corner of the answer loop (board units)
const bowAt = v => v.run(() => {
  let top = null;
  G.solSt.forEach((s, e) => { if (s !== 1) return; const E = G.board.edges[e]; [E.a, E.b].forEach(i => { const p = G.board.verts[i]; if (!top || p.y < top.y) top = p; }); });
  return [top.x, top.y - .05];
});
// in the page: the moments the robot is shocked and burnt; ZAP! beside him when shocked (once window.__zaps is on)
const watchRobot = v => v.run(() => {
  const a = G.actors.find(x => x.type === 'robot');
  window.__shocked = 0; window.__burnt = 0;
  new MutationObserver(() => {
    if (a.el.classList.contains('shocked') && !window.__shocked) {
      window.__shocked = performance.now();
      if (window.__zaps) { const b = a.el.getBoundingClientRect(); VID.big('ZAP!', Math.min(330, Math.max(110, b.left + b.width / 2)), b.bottom + 60); }
    }
    if (a.el.classList.contains('burnt') && !window.__burnt) window.__burnt = performance.now();
  }).observe(a.el, { attributes: true, attributeFilter: ['class'] });
});
// a finger drag while the picture is zoomed (VID.zoom k, x, y → tx, ty): the corners are aimed where they show on screen
const zoomedDrag = async (v, [k, x, y, tx, ty], corners, o) => {
  const verts = v.geo.verts;
  v.geo.verts = verts.map(([px, py]) => [px * k + tx - x * k, py * k + ty - y * k]);
  try { await v.drag(corners, o); } finally { v.geo.verts = verts; }
};
const WRAP_ZOOM = [1.2, 216, 384, 216, 410]; // the whole little board, a little bigger, under the words
module.exports = {
  level: 5,
  seconds: 13, // replaced by the real length once the shot list has played
  cover: 8.5,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas', false, true); await v.ui('ribbon');
    // draw the bow and a big bubble once, unseen: the first drawing of new shapes is slow and would stutter the video
    await v.run(() => { VID.bow(0, 0); VID.bubble('x', 'robot', true); document.querySelectorAll('#vid .bub,.vbow').forEach(b => { b.style.opacity = '.01'; }); });
    await new Promise(r => setTimeout(r, 600));
    await v.run(() => { VID.bow(null); VID.bubble(null); });

    // and the zap's flicker and the burnt look on the robot, close up: the first one stuttered the opening zap
    const rw = await robotXY(v);
    await v.ui('zoom', 1.8, rw[0], rw[1], 216, 470, .001);
    for (const fl of ['url(#bzapf)', 'url(#bburnt)', 'url(#bzapf)', '']) {
      await v.run(f => G.actors.find(a => a.type === 'robot').el.querySelector('.bob').setAttribute('filter', f), fl);
      await new Promise(r => setTimeout(r, 250));
    }
    await v.ui('zoom', 1, 0, 0, 0, 0, .001);

    this.path = await solution(v);
    this.bow = await bowAt(v);
    await watchRobot(v);
    await v.run(() => {
      document.body.classList.add('nohud'); document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); });
      const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
      window.__zaps = true;
    });
    await v.ui('label', 'How to wrap<br>a <b>present</b>');
    await v.ui('zoom', ...WRAP_ZOOM, .001);
    await new Promise(res => setTimeout(res, 700)); // settled: the first frame of the video is this picture, not the warm-up's close-up
  },

  async play(v) {
    await v.at(500);
    v.mark('drag');
    await zoomedDrag(v, WRAP_ZOOM, this.path, { ms: 150, seed: 5, pause: { 4: 160 } });
    const solved = await v.until(() => G.solved);
    v.mark('solved', solved);
    await v.at(solved + 30);
    await v.run(b => { VID.bow(...b); Sfx.pop(); }, this.bow); // the ribbon's bow
    await v.ui('label', null);
    await v.ui('bubble', 'Can I just<br><b>peek</b>?', 'robot', true); // about a second before he turns and goes for it (the game starts his walk 1.05 s after the fence closes)
    v.mark('peek');
    const shock = await v.until(() => window.__shocked, null, 8000);
    v.mark('zap', shock);
    await v.ui('bubble', null);
    const burnt = await v.until(() => window.__burnt, null, 8000);
    v.mark('burnt', burnt);

    // close on him, burnt
    await v.at(burnt + 250);
    await stampOff(v);
    const r = await robotXY(v);
    await v.ui('zoom', 1.75, r[0], r[1], 216, 520, .3); // robot low: room above the baby for its bubble
    await v.at(burnt + 650);
    await v.ui('bubble', 'Not until<br><b>Christmas</b>!', 'zombie', true); // the present itself tells him off
    v.mark('xmas');
    await v.at(burnt + 2400);
    await v.ui('bubble', null);
    await v.ui('zoom', 1.1, r[0], r[1], 216, 425, .45); // eased back: the question in the clear sky above the present
    await v.ui('label', 'Do <b>YOU</b> peek at<br>your presents?');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return burnt + 2400 + 3000;
  },
};
