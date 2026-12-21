// Story video clip: shot 9 WALKERS: the baby takes a step for every fence
//   node tools/video/make.js story-walk16
const S = require('./_story');
module.exports = {
  level: 16, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(500);
    await S.playByHints(v, { gap: 650 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
