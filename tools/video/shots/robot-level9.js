// "Robot's first day" on Level 9 (Corner Path). Make it with:  node tools/video/make.js robot-level9
// The evil robot tells the story in speech bubbles. The fence goes up with one side missing, right between him and the
// baby. He is delighted. The gap closes, he touches the fence to see if it is on... ZAP. Then it is Day 2 on a fresh board,
// which is how the video starts, so it loops.
//
// Level 9 has the robot (left), a bolt tile, the baby and the rest in one row: the last fence side faces the robot.
const quiet = require('./_quiet');
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = {
  level: 9,
  seconds: 17, // replaced by the real length once the shot list has played
  cover: 5, // replaced below: the robot and the gap

  async before(v) {
    await v.ui('warm'); await quiet(v);
    await v.ui('label', 'Evil robot: <b>Day 1</b>'); // on screen from the very first frame
    await v.ui('bubble', 'My first day<br>at work!');
    await wait(700);
  },

  async play(v) {
    const { sol, baby, robot } = await v.run(() => ({ sol: [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0), baby: G.actors.find(a => a.type === 'zombie').cell, robot: G.actors.find(a => a.type === 'robot').cell }));
    // the gap: the side of the baby's tile nearest the robot
    const far = e => Math.hypot(...[0, 1].map(k => (v.geo.verts[v.geo.edges[e][0]][k] + v.geo.verts[v.geo.edges[e][1]][k]) / 2 - v.xy(robot)[k]));
    const gap = sol.filter(e => v.geo.edges[e].every(c => v.geo.cells[baby].verts.includes(c))).sort((a, b) => far(a) - far(b))[0];
    const path = v.walk(sol.filter(e => e !== gap), v.geo.edges[gap][0]);

    await v.at(1350); await v.ui('bubble', 'Job: get<br>the <b>baby</b>.');
    await v.at(2300);
    await v.drag(path, { ms: 145, seed: 11, onSide: i => { if (i === 5) v.ui('bubble', 'Hm. Cute<br>fence.'); } });
    await wait(150); await v.ui('bubble', 'HA! You left<br>a <b>gap</b>!');
    const g = v.now();
    module.exports.cover = (g + 700) / 1000;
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
      window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
    });
    await v.at(g + 1500);
    await v.drag([path[path.length - 1], path[0]], { ms: 260, seed: 3, press: 160 });
    const won = await v.until(() => G.solved);
    await v.at(won + 120); await v.ui('bubble', '…oh.');
    await v.at(won + 1000); await v.ui('bubble', 'Maybe<br>it’s off?');
    const burnt = await v.until(() => window.__burntAt);
    await v.at(burnt + 250); await v.ui('bubble', 'It was <b>on</b>.');
    // a new day: the board as it was at the start, with where to play
    await v.at(burnt + 2150);
    await v.ui('bubble', null); await v.ui('label', null);
    await v.run(() => { document.getElementById('board').classList.remove('won', 'flash', 'closed'); loadLevel(G.idx); clearHint(); });
    await v.ui('label', 'Evil robot: <b>Day 2</b>');
    await v.at(burnt + 2500); await v.ui('bubble', 'New plan…');
    await v.at(burnt + 2650); await v.ui('endCard', { over: true });
    return burnt + 5600;
  },
};
