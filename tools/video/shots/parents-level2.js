// "3 types of zombie parents" on Level 2 (Robot Next Door). Make it with:  node tools/video/make.js parents-level2
// One board, three fences, each one tile different from the last: only the baby (1 bolt left over, no power), baby +
// robot + empty tile (the robot is shut in with the baby, who cries: the game's own scene), baby + empty tile (ZAP).
//
// Level 2 tiles: 0 robot (top), 1 empty (left), 2 baby (right), 3 two-bolt tile (bottom).
// Corners: 0 top, 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left.
const { zapThenHome } = require('./_end'), quiet = require('./_quiet');
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = {
  level: 2,
  seconds: 18, // replaced by the real length once the shot list has played
  cover: .9,

  async before(v) {
    await v.ui('warm'); await quiet(v);
    await v.ui('label', '3 types of<br><b>zombie parents</b>'); // on screen from the very first frame
    await v.ui('caption', 'Which one are <b>you</b>?');
    await wait(700);
  },

  async play(v) {
    // a fresh board for the next parent
    const fresh = () => v.run(() => resetLevel());
    // 1. only the baby
    await v.at(1150);
    await v.ui('label', '1. The <b>Cuddler</b>'); await v.ui('caption', null);
    await v.at(1400);
    await v.drag(v.walk(v.fenceOf([2]), v.corner(2, 0), v.corner(2, 1)), { ms: 135, seed: 11 });
    let closed = await v.until(() => G.an.closed);
    await v.at(closed + 150); await v.ui('caption', 'So cozy!');
    await v.at(closed + 850); await v.ui('ring', ...v.xy(3), v.geo.tile * .8); await v.ui('caption', '<b>1 bolt</b> left over.<br>No power!');
    await v.at(closed + 2350);
    await v.ui('ring', 0);

    // 2. everybody in, the robot too
    await fresh(); await v.ui('caption', null);
    await v.ui('label', '2. The <b>“Everyone’s<br>welcome!”</b> parent');
    await wait(350);
    await v.drag(v.walk(v.fenceOf([0, 1, 2]), v.corner(0, 0), v.corner(0, 1)), { ms: 125, seed: 5, onSide: i => { if (i === 5) v.ui('caption', 'Room for everybody!'); } });
    closed = await v.until(() => G.an.closed);
    await v.at(closed + 900); await v.ui('caption', null);
    const [bx, by] = v.xy(2);
    await v.at(closed + 1100); await v.ui('zoom', 1.7, bx - 14, by - 12, 216, 370, .35);
    await v.at(closed + 1250); await v.ui('caption', '<span style="font-size:44px">Not <b class=sp>HIM</b>!</span>');
    await v.at(closed + 2550); await v.ui('caption', null); await v.ui('zoom', 1, 0, 0, 0, 0, .4);
    await v.at(closed + 2950);

    // 3. the right fence
    await fresh();
    await v.ui('label', '3. The <b>Genius</b>');
    await wait(350);
    await zapThenHome(v, [216, 590], { ask: 'So… <b>1</b>, <b>2</b> or <b>3</b>?' });
    await v.drag(v.walk(v.fenceOf([1, 2]), v.corner(1, 0), v.corner(1, 1)), { ms: 135, seed: 3, pause: { 10: 240 } });
    const end = await v.until(() => window.__endAt);
    return end + 3100;
  },
};
