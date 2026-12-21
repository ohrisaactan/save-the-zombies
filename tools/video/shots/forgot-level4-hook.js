// "I forgot the BABY!" with a stronger opening: it starts on the crying baby, with no fence building first.
// Make it with:  node tools/video/make.js forgot-level4-hook      (tiles: see forgot-level4.js)
const { zapThenHome } = require('./_end'), quiet = require('./_quiet'), { wait, crying, pageTime } = require('./_hook');
module.exports = {
  level: 4,
  seconds: 13, // replaced by the real length once the shot list has played
  cover: .7,

  async before(v) {
    await v.ui('warm'); await quiet(v);
    const off = await crying(v, v.walk(v.fenceOf([0, 2, 4]), v.corner(0, 0), v.corner(0, 1)), 900);
    const [bx, by] = v.xy(3);
    await v.ui('hook', 'Who forgot<br>the <b>BABY</b>?!', 62);
    await v.ui('zoom', 1.95, bx - 12, by - 14, 216, 392, .001);
    await pageTime(v, off + 60); // the robot is in the air
  },

  async play(v) {
    const wrong = v.fenceOf([0, 2, 4]), right = v.fenceOf([0, 2, 3]);
    const only = (a, b) => a.filter(e => !b.includes(e)), shared = v.fenceOf([3]).filter(e => v.fenceOf([4]).includes(e));
    const Q = v.corner(2, 1), T = v.corner(2, 3);
    const erasePath = v.walk([...only(wrong, right), ...shared], Q), fixPath = v.walk([...only(right, wrong), ...shared], T);
    await v.at(180); v.ui('zoom', 2.3, v.xy(3)[0] - 12, v.xy(3)[1] - 14, 216, 400, .3); // a punch-in as the baby starts to cry
    await v.at(800); await v.ui('check', 'Robot outside');
    await v.at(1150); await v.ui('check', 'All bolts used');
    await v.at(1500); await v.ui('check', 'Baby… outside', true);
    await v.at(2650); await v.ui('clearList'); await v.ui('hook', null); await v.ui('zoom', 1, 0, 0, 0, 0, .4);
    // the fix: one stroke down, one stroke up round the baby
    await v.at(2850); await v.ui('caption', 'Let’s fix that…');
    await v.at(3150);
    await v.drag(erasePath, { ms: 150, seed: 5, press: 120 });
    await wait(150);
    await zapThenHome(v, [216, 580]);
    await v.drag(fixPath, { ms: 195, seed: 3, press: 110, pause: { 6: 160 }, onSide: i => { if (i === 2) v.ui('caption', null); if (i === 3) v.ui('caption', 'Baby <b>INSIDE</b> this time!'); } });
    const won = await v.until(() => G.solved);
    await v.at(won + 450); await v.ui('caption', null);
    return await v.until(() => window.__endAt) + 3100;
  },
};
