// "How to hang Christmas lights" on Level 7 (Zero to Five). Make it with:  node tools/video/make.js xmas-level7
// A Christmas edit: every fence side gets two coloured bulbs, the baby a Santa hat, and it snows (VID.christmas: drawn on
// for the video, not in the game). The answer fence goes up in one stroke, the power comes on, the robot finds out.
//
// Level 7: the five-bolt tiles left and right of the baby are inside with it, so the lights make a long cracker shape.
const { zapThenHome } = require('./_end'), quiet = require('./_quiet');
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = {
  level: 7,
  seconds: 13, // replaced by the real length once the shot list has played
  cover: 5, // replaced below: the lights just on

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    await v.ui('label', 'How to hang<br><b>Christmas lights</b>'); // on screen from the very first frame
    await wait(700);
  },

  async play(v) {
    const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
    const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
    await v.at(900);
    await v.drag(v.walk(sol, left), { ms: 215, seed: 11, pause: { 14: 650 }, onSide: i => {
      if (i === 1) v.ui('caption', '1. Hang them<br>round the <b>baby</b>');
      if (i === 8) v.ui('caption', '2. Keep the <b>robot</b> out');
      if (i === 13) v.ui('caption', '3. Plug it in…');
    } });
    const won = await v.until(() => G.solved);
    await zapLater(v);
    await v.at(won + 330); await v.ui('lightsOn'); await v.ui('label', null); await v.ui('caption', null);
    await v.at(won + 480); await v.ui('label', '<span style="font-size:46px">Merry <b>ZAP</b>-mas!</span>');
    module.exports.cover = (won + 1000) / 1000;
    const end = await v.until(() => window.__endAt);
    return end + 3000;
  },
};
const zapLater = v => zapThenHome(v, [216, 610], { ask: 'Merry <b>Christmas</b>!' });
