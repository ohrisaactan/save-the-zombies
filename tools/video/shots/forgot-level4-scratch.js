// "I forgot the BABY!": the opening of forgot-level4-hook.js, then a fresh board and the right fence first time.
// Make it with:  node tools/video/make.js forgot-level4-scratch      (tiles: see forgot-level4.js)
const { zapThenHome } = require('./_end'), hook = require('./forgot-level4-hook'), { restart } = require('./_hook');
module.exports = {
  level: 4,
  seconds: 13, // replaced by the real length once the shot list has played
  cover: .7,
  before: v => hook.before(v),

  async play(v) {
    await v.at(180); v.ui('zoom', 2.3, v.xy(3)[0] - 12, v.xy(3)[1] - 14, 216, 400, .3); // a punch-in as the baby starts to cry
    await v.at(700); await v.ui('check', 'Robot outside');
    await v.at(1000); await v.ui('check', 'All bolts used');
    await v.at(1300); await v.ui('check', 'Baby… outside', true);
    await v.at(2350); await v.ui('clearList');
    await v.at(2500);
    await restart(v);
    await v.ui('label', 'OK. Let’s<br><b>try again</b>…');
    await zapThenHome(v, [216, 590]);
    await v.at(2850);
    const path = v.walk(v.fenceOf([0, 2, 3]), v.corner(0, 0), v.corner(0, 1)), n = path.length - 1; // from the top, clockwise: past the robot, round the baby
    await v.drag(path, { ms: 200, seed: 11, pause: { [n]: 260 }, onSide: i => {
      if (i === 4) v.ui('check', 'Robot outside');
      if (i === n - 1) v.ui('check', 'All bolts used');
    } });
    const won = await v.until(() => G.solved);
    await v.at(won + 30); await v.ui('check', 'Baby <b style="color:#FFD23F">INSIDE</b>!');
    await v.at(won + 1000); await v.ui('clearList'); await v.ui('label', null);
    return await v.until(() => window.__endAt) + 3100;
  },
};
