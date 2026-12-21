// Story video clip: sketch for idea 09 (Robot Day 2): Level 15, where the robot walks into an iron fence on the win
//   node tools/video/make.js sketch-iron15
const S = require('./_story');
module.exports = {
  level: 15, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(500);
    const e = await v.run(() => [...G.fixed][0]);
    v.mark('tap');
    await S.tap(v, S.edgeMid(v, e));
    await S.sleep(1300);
    await S.dragAnswer(v, { ms: 200, seed: 11 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
