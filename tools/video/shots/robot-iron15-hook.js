// "Robot's Day 2" (follows video 05, robot-level9-hook). Level 15: the robot stands next to an iron fence and thinks it
// has no power. The fence is nearly done from the start: only the last 2 sides get drawn. It does once the loop is closed: on the win he walks straight into the iron fence. Make it with:
//   node tools/video/make.js robot-iron15-hook
const quiet = require('./_quiet'), { wait, restart } = require('./_hook'), S = require('./_story');
module.exports = {
  level: 15,
  seconds: 14, // replaced by the real length once the shot list has played
  cover: .5,

  async before(v) {
    await v.ui('warm'); await quiet(v);
    // video only: no padlock when the iron fence is tapped (it still wobbles and clunks), and the robot faces right
    await v.run(() => {
      const st = document.createElement('style');
      st.textContent = '.padlock{display:none!important}' +
        '.actor.robot .face{transform:scaleX(-1)!important}' +
        '.actor.robot .alarm{transform:scaleX(-1)!important;transform-box:fill-box;transform-origin:130.4% 50%}';
      document.head.appendChild(st);
    });
    const { sol, fixed, robot } = await v.run(() => ({
      sol: [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0),
      fixed: [...G.fixed], robot: G.actors.find(a => a.type === 'robot').cell,
    }));
    const [rx, ry] = v.xy(robot), mid = e => S.edgeMid(v, e);
    this.robotXY = [rx, ry];
    // the iron fence right next to the robot
    this.iron = fixed.sort((a, b) => Math.hypot(mid(a)[0] - rx, mid(a)[1] - ry) - Math.hypot(mid(b)[0] - rx, mid(b)[1] - ry))[0];
    const [ix, iy] = mid(this.iron);
    this.focus = [(rx + ix) / 2, (ry + iy) / 2];
    // the answer as one drag, ending with the 2 sides that meet at the corner nearest the robot (below the bolt tiles),
    // so the loop closes right next to him
    const at = c => sol.filter(e => v.geo.edges[e].includes(c)), other = (e, c) => v.geo.edges[e].find(x => x !== c);
    const corners = [...new Set(sol.flatMap(e => v.geo.edges[e]))].filter(c => at(c).every(e => !fixed.includes(e)));
    const d = c => Math.hypot(v.geo.verts[c][0] - rx, v.geo.verts[c][1] - ry);
    const c = corners.sort((a, b) => d(a) - d(b))[0], [eA] = at(c), a = other(eA, c);
    const away = at(a).find(e => e !== eA);
    this.path = v.walk(sol, a, other(away, a)); // a ... b, c, a: the last 2 sides go through c
    // most of the fence is already built when the video starts: only the last 2 sides are left to draw
    await v.drag(this.path.slice(0, -2), { ms: 40, seed: 5 });
    await wait(300);
    // the win screen stays away; the zap and the burn are noted
    await v.run(() => {
      const r = G.actors.find(a => a.type === 'robot');
      new MutationObserver(() => {
        if (r.el.classList.contains('shocked') && !window.__zapAt) window.__zapAt = performance.now();
        if (r.el.classList.contains('burnt') && !window.__burntAt) window.__burntAt = performance.now();
      }).observe(r.el, { attributes: true, attributeFilter: ['class'] });
      // a second's pause after the power runs round, before the robot sets off (video only)
      const touch = window.robotsTouchFence;
      window.robotsTouchFence = function (t) {
        const st = window.setTimeout; window.setTimeout = (f, d, ...a) => st(f, d + 1000, ...a);
        try { return touch(t) + 1000; } finally { window.setTimeout = st; }
      };
      const openWin = window.openOv;
      window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; };
    });
    // the first frame: the iron fence is being tapped (wobble and padlock), close up, with the question
    await v.ui('hook', 'Is this<br>iron fence <b>ON</b>?', 50);
    await S.tap(v, [ix, iy]);
    await v.ui('zoom', 2.3, this.focus[0], this.focus[1], 216, 430, .001);
    await wait(60);
  },

  async play(v) {
    await v.at(1500);
    await v.run(() => { VID.hook(null); });
    await v.ui('zoom', 1, 0, 0, 0, 0, .25); // a quick pull back to the whole board
    await v.ui('label', 'Evil robot: <b>Day 2</b>');
    await v.at(1700); await v.ui('bubble', 'Iron fence?<br>No power. <b>Easy.</b>');
    await v.at(3300); await v.ui('bubble', null);
    await v.drag(this.path.slice(-3), { ms: 230, seed: 11 });
    const won = await v.until(() => G.solved);
    await v.at(won + 350); await v.ui('bubble', '…why is it<br><b>glowing?</b>');
    const zap = await v.until(() => window.__zapAt, null, 8000);
    const hit = await v.run(() => {
      const h = fenceInWay(cellXY(G.actors.find(a => a.type === 'robot').cell)), s = document.getElementById('board'), p = s.createSVGPoint();
      p.x = h.x; p.y = h.y; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y];
    });
    await v.ui('bubble', null);
    v.ui('zoom', 2.2, hit[0], hit[1], 216, 430, .25); // a punch-in on the zap
    await v.ui('big', 'ZAP!', 216, 640);
    const burnt = await v.until(() => window.__burntAt, null, 8000);
    await v.at(burnt + 150); await v.ui('clearBig');
    await v.ui('bubble', 'Iron fences<br><b>ZAP</b> too?!');
    // a new day: the board as it was at the start, with where to play
    await v.at(burnt + 1900);
    await restart(v);
    await v.ui('label', 'Evil robot: <b>Day 3</b>');
    await v.at(burnt + 2200); await v.ui('bubble', 'New plan…');
    await v.at(burnt + 2350); await v.ui('endCard', { over: true });
    v.mark('zap', zap);
    return burnt + 5100;
  },
};
