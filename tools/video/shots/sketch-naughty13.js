// Sketch for video 06 "Naughty list": Level 13 (2 babies, 2 robots) with snow and Santa hats, played to the zaps.
// Only for storyboard stills (drafts/video/sketches/06-*.jpg).   node tools/video/make.js sketch-naughty13
const S = require('./_story');
module.exports = {
  level: 13, noMusic: true, seconds: 14, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); await v.ui('christmas'); },
  async play(v) {
    await v.at(600);
    await S.dragAnswer(v, { ms: 260, seed: 13 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 3200;
  },
};
