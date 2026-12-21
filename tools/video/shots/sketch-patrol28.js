// Sketch for idea 13 "the level that took players longest": Level 28 played by hints, then the zaps.
//   node tools/video/make.js sketch-patrol28
const S = require('./_story');
module.exports = {
  level: 28, noMusic: true, seconds: 40, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(500);
    await S.playByHints(v, { gap: 450 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
