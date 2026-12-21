// "How to hang Christmas lights" with a stronger opening: the robot touches the lights and gets zapped, then how it is done.
// Make it with:  node tools/video/make.js xmas-level7-hook      (see xmas-level7.js)
const { zapThenHome } = require('./_end'), quiet = require('./_quiet'), { winning, restart, pageTime } = require('./_hook');
const solution = async v => {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
  return v.walk(sol, left);
};
module.exports = {
  level: 7,
  seconds: 13, // replaced by the real length once the shot list has played
  cover: .5,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    const { shockAt, hit } = await winning(v, await solution(v));
    await v.ui('lightsOn');
    await v.ui('hook', 'Who touched my<br><b>Christmas lights</b>?!', 46);
    const [x, y] = this.hit = hit;
    await v.ui('zoom', 1.95, x + 8, y - 8, 216, 375, .001);
    await pageTime(v, shockAt - 330);
  },

  async play(v) {
    const path = await solution(v);
    await v.until(() => G.actors.some(a => a.el.classList.contains('shocked')));
    v.ui('zoom', 2.3, this.hit[0] + 8, this.hit[1] - 8, 216, 375, .25); // a punch-in on the zap
    await v.ui('big', 'ZAP!', 216, 610);
    await v.at(1800);
    await restart(v); await v.ui('christmas', true);
    await v.ui('label', 'How to hang<br><b>Christmas lights</b>');
    await v.at(2050);
    await v.drag(path, { ms: 190, seed: 11, pause: { 14: 600 }, onSide: i => {
      if (i === 1) v.ui('caption', '1. Hang them<br>round the <b>baby</b>');
      if (i === 8) v.ui('caption', '2. Keep the <b>robot</b> out');
      if (i === 13) v.ui('caption', '3. Plug it in…');
    } });
    const won = await v.until(() => G.solved);
    await zapThenHome(v, [216, 610], { ask: 'Merry <b>Christmas</b>!' });
    await v.at(won + 330); await v.ui('lightsOn'); await v.ui('label', null); await v.ui('caption', null);
    await v.at(won + 480); await v.ui('label', '<span style="font-size:46px">Merry <b>ZAP</b>-mas!</span>');
    return await v.until(() => window.__endAt) + 3000;
  },
};
