// Clips for the itch.io page's moving pictures (tools/itchshots.js gifs turns them into itch/level-N.gif).
// One level played straight through with a finger drag along the answer fence, no captions and no music. Only the
// board is wanted in these pictures, so the tip card, small messages and the hint hand stay away, and so does the
// win screen: the clip ends on the zapped robots and the happy babies.
//   node tools/video/make.js page-level1
const S = require('./_story'), quiet = require('./_quiet');
module.exports = level => ({
  level, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await quiet(v); await S.noWinScreen(v); },
  async play(v) {
    await v.at(500);
    await S.dragAnswer(v, { ms: 230, seed: level });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 1200;
  },
});
