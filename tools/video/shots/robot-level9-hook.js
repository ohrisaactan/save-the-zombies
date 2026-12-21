// "Robot's first day" with a stronger opening. Day 1 is over in two seconds: he touches the fence, ZAP. Day 2: he waits for
// a gap (the story of robot-level9.js), and gets zapped again. Make it with:  node tools/video/make.js robot-level9-hook
const quiet = require('./_quiet'), { wait, winning, restart, pageTime } = require('./_hook');
module.exports = {
  level: 9,
  seconds: 17, // replaced by the real length once the shot list has played
  cover: .5,

  async before(v) {
    await v.ui('warm'); await quiet(v);
    const { sol, baby, robot } = await v.run(() => ({ sol: [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0), baby: G.actors.find(a => a.type === 'zombie').cell, robot: G.actors.find(a => a.type === 'robot').cell }));
    // the gap: the side of the baby's tile nearest the robot
    const far = e => Math.hypot(...[0, 1].map(k => (v.geo.verts[v.geo.edges[e][0]][k] + v.geo.verts[v.geo.edges[e][1]][k]) / 2 - v.xy(robot)[k]));
    const gap = sol.filter(e => v.geo.edges[e].every(c => v.geo.cells[baby].verts.includes(c))).sort((a, b) => far(a) - far(b))[0];
    this.path = v.walk(sol.filter(e => e !== gap), v.geo.edges[gap][0]);
    const { shockAt, hit } = await winning(v, [...this.path, this.path[0]]);
    await v.ui('hook', 'Is this fence<br><b>ON</b>?', 60);
    const [x, y] = this.hit = hit;
    await v.ui('zoom', 2.1, x - 4, y, 216, 400, .001);
    await pageTime(v, shockAt - 420);
  },

  async play(v) {
    const path = this.path;
    const shocked = await v.until(() => G.actors.some(a => a.el.classList.contains('shocked')));
    v.ui('zoom', 2.5, this.hit[0] - 4, this.hit[1], 216, 400, .25); // a punch-in on the zap
    await v.ui('big', 'ZAP!', 216, 610);
    await v.at(shocked + 800); await v.ui('hook', 'Evil robot:<br><b>Day 1</b>', 60); await v.ui('bubble', '…yes.', 'robot', true); await v.ui('clearBig');
    await v.at(shocked + 2000);
    await restart(v);
    await v.ui('label', 'Evil robot: <b>Day 2</b>'); await v.ui('bubble', 'New plan:<br>find a <b>gap</b>.');
    await v.at(shocked + 2300);
    await v.drag(path, { ms: 145, seed: 11 });
    await wait(150); await v.ui('bubble', 'HA! You left<br>a <b>gap</b>!');
    const g = v.now();
    // the win screen stays away, and the moments of the zap are noted
    await v.run(() => {
      const r = G.actors.find(a => a.type === 'robot');
      new MutationObserver(() => {
        if (r.el.classList.contains('shocked') && !window.__zapAt) {
          window.__zapAt = performance.now(); VID.bubble(null);
          VID.big('ZAP!', 216, 590); setTimeout(() => VID.clearBig(), 1000);
        }
        if (r.el.classList.contains('burnt') && !window.__burntAt) window.__burntAt = performance.now();
      }).observe(r.el, { attributes: true, attributeFilter: ['class'] });
      const openWin = window.openOv;
      window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; };
    });
    await v.at(g + 1300);
    await v.drag([path[path.length - 1], path[0]], { ms: 260, seed: 3, press: 160 });
    const won = await v.until(() => G.solved);
    await v.at(won + 120); await v.ui('bubble', '…oh.');
    await v.at(won + 1000); await v.ui('bubble', 'Maybe it’s<br>off today?');
    const burnt = await v.until(() => window.__burntAt);
    await v.at(burnt + 250); await v.ui('bubble', 'Still <b>on</b>.');
    // a new day: the board as it was at the start, with where to play
    await v.at(burnt + 1900);
    await restart(v);
    await v.ui('label', 'Evil robot: <b>Day 3</b>');
    await v.at(burnt + 2200); await v.ui('bubble', 'I need a<br>new job.');
    await v.at(burnt + 2350); await v.ui('endCard', { over: true });
    return burnt + 5300;
  },
};
