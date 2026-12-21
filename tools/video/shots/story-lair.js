// Story video, shot 10: the reveal. Starts close on one tile of the Genius bonus level, Brainstein's Lair,
// then pulls back to the whole 61-tile board while Dr. Brainstein taunts.
//   node tools/video/make.js story-lair
const S = require('./_story');
module.exports = {
  level: 'bonus', noMusic: true, seconds: 7, cover: 3,
  async before(v) {
    await v.ui('warm');
    const [x, y] = v.xy(30);
    await v.ui('zoom', 4, x, y, 216, 330, .01);
    await S.sleep(300);
  },
  async play(v) {
    await v.at(500);
    v.mark('zoom');
    await v.ui('zoom', 1, 0, 0, 0, 0, 1.6);
    await v.at(1400);
    await v.run(() => villainSay(G.level.taunt));
    return 7000;
  },
};
