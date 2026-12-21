// Video 06 "Naughty list" (Christmas, Level 13: 2 babies, 2 robots). Opens on the zap: "Who's on the naughty list?",
// then from the start: Santa's list unrolls, each baby gets a green tick as the fence goes round it, the robots touch
// the Christmas lights and get red crosses, burnt black: "Santa didn't even need the coal." Ends on the question.
// Lights, hats, snow, the scroll and the badges are video-only ("Christmas edit").
//   node tools/video/make.js naughty-level13-hook
const quiet = require('./_quiet'), { winning, restart, pageTime } = require('./_hook'), St = require('./_story');
const solution = async v => {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
  return v.walk(sol, left);
};
// in the page: a red cross on every robot the moment it is shocked (with a buzz); onFirst/onLast: called once
const watchRobots = v => v.run(() => {
  const rs = G.actors.map((a, i) => [a, i]).filter(([a]) => a.type === 'robot');
  window.__shocked = [];
  rs.forEach(([a, i]) => new MutationObserver((m, ob) => {
    if (!a.el.classList.contains('shocked')) return;
    ob.disconnect(); VID.badge(i, true); Sfx.buzz(); window.__shocked.push(performance.now());
  }).observe(a.el, { attributes: true, attributeFilter: ['class'] }));
  return rs.length;
});
module.exports = {
  level: 13,
  seconds: 14, // replaced by the real length once the shot list has played
  cover: .9,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    // draw the scroll once, unseen: the first drawing of new shapes is slow and would stutter the video
    await v.run(() => { VID.scroll('Santa’s list', 'x'); VID.scrollRow('x'); document.querySelector('#vid .scroll').style.opacity = '.01'; });
    await v.run(() => VID.badge(G.actors.findIndex(a => a.type === 'zombie'))); // and a badge, taken off again below
    await new Promise(r => setTimeout(r, 600)); await v.ui('scroll', null);
    await v.run(() => document.querySelectorAll('.vbadge').forEach(b => b.parentNode.remove()));
    this.path = await solution(v);
    const { shockAt, hit } = await winning(v, this.path);
    await v.ui('lightsOn');
    this.robots = await watchRobots(v);
    await v.ui('hook', 'Who’s on the<br><b>naughty list</b>?', 54);
    const [x, y] = this.hit = hit;
    await v.ui('zoom', 1.95, x + 8, y - 8, 216, 375, .001);
    await pageTime(v, shockAt - 330);
  },

  async play(v) {
    await v.until(() => G.actors.some(a => a.el.classList.contains('shocked')));
    v.ui('zoom', 2.3, this.hit[0] + 8, this.hit[1] - 8, 216, 375, .25); // a punch-in on the zap
    await v.at(2000);

    // ---- from the start
    await restart(v); await v.ui('christmas', true);
    await v.run(() => document.body.classList.add('nohud')); // no buttons in this video: room for the scroll
    await St.noWinScreen(v);
    await watchRobots(v);
    await v.at(2250);
    await v.run(() => { VID.scroll('Santa’s list', 'Checking it twice…'); Sfx.whoosh(); });
    v.mark('scroll');

    // the side of the drag that finishes the fence round each baby (its last side touching the baby's tile)
    const babies = await v.run(() => G.actors.map((a, i) => [a, i]).filter(([a]) => a.type === 'zombie').map(([a, i]) => [i, a.cell]));
    const sideOf = new Map();
    babies.forEach(([i, cell]) => {
      const cv = new Set(v.geo.cells[cell].verts); let last = 0;
      for (let k = 1; k < this.path.length; k++) if (cv.has(this.path[k - 1]) && cv.has(this.path[k])) last = k;
      sideOf.set(last, i);
    });
    const lines = ['Said please', 'Shared his brains'];
    let nice = 0;
    const second = Math.max(...sideOf.keys()), pause = { [second]: 700 }; // a beat between the two ticks
    await v.at(3300);
    v.mark('drag');
    await v.drag(this.path, { ms: 150, seed: 13, pause, onSide: k => {
      if (!sideOf.has(k)) return;
      const i = sideOf.get(k), line = lines[nice++];
      v.mark('nice' + nice);
      v.run(([i, line]) => { VID.badge(i); VID.scrollRow(line); Sfx.chime(); }, [i, line]);
    } });
    v.mark('solved', await v.until(() => G.solved));
    await v.ui('lightsOn');

    // the robots touch the lights
    const first = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', first);
    await v.ui('scrollRow', 'Touched the lights', true);
    await v.until(n => window.__shocked.length >= n, this.robots, 8000);

    // the punchline, close on the two burnt robots
    await v.at(v.now() + 950);
    await v.ui('scroll', null);
    const mid = await v.run(() => {
      const bs = G.actors.filter(a => a.type === 'robot').map(a => a.el.getBoundingClientRect());
      return [bs.reduce((s, b) => s + b.left + b.width / 2, 0) / bs.length, bs.reduce((s, b) => s + b.top + b.height / 2, 0) / bs.length];
    });
    await v.ui('zoom', 1.8, mid[0], mid[1], 216, 370, .3);
    await v.ui('caption', 'Santa didn’t even<br>need the <b>coal</b>.');
    const coal = v.now(); v.mark('coal', coal);
    await v.at(coal + 2300);
    await v.ui('caption', null);
    await v.ui('label', 'Are <b>YOU</b> on the<br>naughty list<br>this year?');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return coal + 2300 + 3000;
  },
};
