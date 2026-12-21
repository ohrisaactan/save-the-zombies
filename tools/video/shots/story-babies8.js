// Story video clip: shot 7, the fence wraps two babies side by side
//   node tools/video/make.js story-babies8
const S = require('./_story');
module.exports = {
  level: 8, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(400);
    await S.dragAnswer(v, { ms: 220, seed: 8 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
