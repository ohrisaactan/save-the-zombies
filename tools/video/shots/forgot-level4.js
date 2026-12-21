// "I forgot the BABY!" on Level 4 (Double Bolt). Make it with:  node tools/video/make.js forgot-level4
// The fence uses every bolt, keeps the robot out and closes... but it runs straight past the baby. The robot walks over
// and the baby cries (the game's own scene). Then the bottom of the fence comes down in one stroke and goes back up
// round the baby in one stroke: ZAP.
//
// Level 4 tiles: 0 five-bolt tile (top left), 1 robot (top right), 2 four-bolt tile (middle), 3 baby (right),
// 4 empty (bottom). Corners: 0 top, 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left.
const { zapThenHome } = require('./_end');
module.exports = {
  level: 4,
  seconds: 17, // replaced by the real length once the shot list has played
  cover: 6, // replaced below: the robot on the crying baby, with the punchline on screen

  async before(v) {
    await v.ui('warm');
    await v.ui('title', true, 'Perfect fence…<br><span class="zap">right?</span>'); // on screen from the very first frame
    await new Promise(r => setTimeout(r, 700));
  },

  async play(v) {
    const wrong = v.fenceOf([0, 2, 4]), right = v.fenceOf([0, 2, 3]);
    const wrongPath = v.walk(wrong, v.corner(0, 0), v.corner(0, 1)); // from the top, clockwise: past the robot, past the baby
    // both fences run between Q (where robot, bolts and baby meet) and T (the outer corner between bolts and empty tile)
    const only = (a, b) => a.filter(e => !b.includes(e)), shared = v.fenceOf([3]).filter(e => v.fenceOf([4]).includes(e));
    const Q = v.corner(2, 1), T = v.corner(2, 3);
    const erasePath = v.walk([...only(wrong, right), ...shared], Q), fixPath = v.walk([...only(right, wrong), ...shared], T);

    // 1. the confident fence, in one stroke, with a little stop before the last side
    await v.ui('titleOffOnMistake');
    // the baby cries 0.9 s longer than in the game, so there is time to read the punchline: the game plans the whole
    // scene with timers the moment the fence closes, and the ones for the robot walking back are put off
    await v.run(() => {
      const start = robotsReachBabies, st = window.setTimeout;
      window.robotsReachBabies = function (an) {
        window.setTimeout = (f, d, ...a) => st(f, d > 2000 ? d + 900 : d, ...a);
        try { return start(an); } finally { window.setTimeout = st; window.robotsReachBabies = start; }
      };
    });
    await v.at(350);
    await v.drag(wrongPath, { ms: 205, seed: 11, pause: { 14: 280 }, onSide: i => { if (i === 4) v.ui('check', 'Robot outside'); } });
    const closed = await v.until(() => G.an.closed);
    await v.ui('check', 'All bolts used');
    await v.at(closed + 300); await v.ui('check', 'Fence closed');
    await v.ui('title', false); // fades away before the game's warning card drops in
    // 2. the power dies, the card drops in, and the robot sets off (0.9 s after closing)
    await v.at(closed + 1290); await v.ui('clearList');
    // 3. he reaches the baby: zoom in on the crying, with the punchline
    await v.at(closed + 1330);
    await v.run(() => { hideTip(); G.tipKind = 'mistake'; }); // (the game shows the card again after 1.6 s unless it thinks it is still up)
    const [bx, by] = v.xy(3), K = 1.75;
    await v.ui('zoom', K, bx, by, 226, 372, .4);
    await v.at(closed + 1470); await v.ui('caption', '<span style="font-size:43px">I forgot the <b class=sp>BABY</b>!</span>', true); // above them, clear of the fence
    module.exports.cover = (closed + 2350) / 1000;
    await v.at(closed + 3660); await v.ui('caption', null); await v.ui('zoom', 1, 0, 0, 0, 0, .45);
    // 4. the fix: one stroke down, one stroke up round the baby
    await v.at(closed + 4200); await v.ui('caption', 'Let’s fix that…');
    await v.at(closed + 4400);
    await v.drag(erasePath, { ms: 165, seed: 5, press: 120 });
    await new Promise(r => setTimeout(r, 180));
    await zapThenHome(v, [216, 580]);
    await v.drag(fixPath, { ms: 205, seed: 3, press: 110, pause: { 6: 160 }, onSide: i => { if (i === 2) v.ui('caption', null); if (i === 3) v.ui('caption', 'Baby <b>INSIDE</b> this time!'); } });
    const won = await v.until(() => G.solved);
    await v.at(won + 450); await v.ui('caption', null);
    const end = await v.until(() => window.__endAt);
    return end + 3100;
  },
};
