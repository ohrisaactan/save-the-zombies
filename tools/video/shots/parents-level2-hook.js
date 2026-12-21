// "3 types of zombie parents" with a stronger opening: it starts on the baby crying, shut in with the robot ("What kind of
// parent does THIS?!"), then the three parents. Make it with:  node tools/video/make.js parents-level2-hook
// (tiles: see parents-level2.js)
const { zapThenHome } = require('./_end'), quiet = require('./_quiet'), { wait, crying, restart, pageTime } = require('./_hook');
module.exports = {
  level: 2,
  seconds: 20, // replaced by the real length once the shot list has played
  cover: .7,

  async before(v) {
    await v.ui('warm'); await quiet(v);
    const off = await crying(v, v.walk(v.fenceOf([0, 1, 2]), v.corner(0, 0), v.corner(0, 1)));
    const [bx, by] = v.xy(2);
    await v.ui('hook', 'What kind of<br>parent does <b>THIS</b>?!', 47);
    await v.ui('zoom', 2, bx - 16, by - 20, 216, 415, .001);
    await pageTime(v, off + 60); // the robot is in the air
  },

  async play(v) {
    const fresh = () => v.run(() => resetLevel()); // a fresh board for the next parent
    await v.at(180); v.ui('zoom', 2.35, v.xy(2)[0] - 16, v.xy(2)[1] - 20, 216, 425, .3); // a punch-in as the baby starts to cry
    await v.at(1850);
    await restart(v);
    // 1. only the baby
    await v.ui('label', '3 types of<br><b>zombie parents</b>'); await v.ui('caption', '1. The <b>Cuddler</b>');
    await v.at(2150);
    await v.drag(v.walk(v.fenceOf([2]), v.corner(2, 0), v.corner(2, 1)), { ms: 135, seed: 11 });
    let closed = await v.until(() => G.an.closed);
    await v.ui('label', '1. The <b>Cuddler</b>'); await v.ui('caption', 'So cozy!');
    await v.at(closed + 750); await v.ui('ring', ...v.xy(3), v.geo.tile * .8); await v.ui('caption', '<b>1 bolt</b> left over.<br>No power!');
    await v.at(closed + 2150);
    await v.ui('ring', 0);

    // 2. everybody in, the robot too
    await fresh(); await v.ui('caption', null);
    await v.ui('label', '2. The <b>“Everyone’s<br>welcome!”</b> parent');
    await wait(300);
    await v.drag(v.walk(v.fenceOf([0, 1, 2]), v.corner(0, 0), v.corner(0, 1)), { ms: 115, seed: 5, onSide: i => { if (i === 5) v.ui('caption', 'Room for everybody!'); } });
    closed = await v.until(() => G.an.closed);
    await v.at(closed + 900); await v.ui('caption', null);
    const [bx, by] = v.xy(2);
    await v.at(closed + 1100); await v.ui('zoom', 1.7, bx - 14, by - 12, 216, 370, .35);
    await v.at(closed + 1250); await v.ui('caption', '<span style="font-size:44px">Not <b class=sp>HIM</b>!</span>');
    await v.at(closed + 2450); await v.ui('caption', null); await v.ui('zoom', 1, 0, 0, 0, 0, .4);
    await v.at(closed + 2850);

    // 3. the right fence
    await fresh();
    await v.ui('label', '3. The <b>Genius</b>');
    await wait(300);
    await zapThenHome(v, [216, 590], { ask: 'So… <b>1</b>, <b>2</b> or <b>3</b>?' });
    await v.drag(v.walk(v.fenceOf([1, 2]), v.corner(1, 0), v.corner(1, 1)), { ms: 130, seed: 3, pause: { 10: 240 } });
    return await v.until(() => window.__endAt) + 3100;
  },
};
