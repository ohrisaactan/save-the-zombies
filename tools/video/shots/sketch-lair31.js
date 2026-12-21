// Sketch for idea 10 "6 robots, 5 babies, 1 fence": the bonus level played by hints, then the zaps.
//   node tools/video/make.js sketch-lair31
const S = require('./_story');
module.exports = {
  level: 'bonus', noMusic: true, seconds: 40, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(500);
    await S.playByHints(v, { gap: 260 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
