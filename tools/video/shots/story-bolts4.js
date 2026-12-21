// Story video clip: shots 5 and 6, a slow fence: the bolt tiles light up as their fences go on
//   node tools/video/make.js story-bolts4
const S = require('./_story');
module.exports = {
  level: 4, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(400);
    await S.dragAnswer(v, { ms: 300, seed: 4 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
