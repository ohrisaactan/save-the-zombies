// Story video, shots 1 and 8: Dr. Brainstein taunts, the fence goes round both babies, both robots get ZAPPED.
//   node tools/video/make.js story-zap13
const S = require('./_story');
module.exports = {
  level: 13, noMusic: true, seconds: 12, cover: 7,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); },
  async play(v) {
    v.mark('villain');
    await v.run(() => villainSay(G.level.taunt));
    await v.at(3200);
    await S.dragAnswer(v, { ms: 175 });
    v.mark('solved', await v.until(() => G.solved, null, 15000));
    const won = await v.until(() => window.__endAt, null, 15000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 3000;
  },
};
