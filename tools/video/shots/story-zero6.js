// Story video clip: shot 9 ZERO: X marks all round the crossed-out bolt, then the fence
//   node tools/video/make.js story-zero6
const S = require('./_story');
module.exports = {
  level: 6, noMusic: true, seconds: 12, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(400);
    v.mark('x');
    await v.run(() => setMode('x'));
    await v.at(800);
    const zero = await v.run(() => G.board.cells.findIndex(c => c.clue === 0));
    const ring = v.geo.cells[zero].verts;
    await v.drag([...ring, ring[0]], { ms: 170, seed: 6, press: 110 });
    await S.sleep(500);
    await v.run(() => setMode('fence'));
    await S.sleep(400);
    await S.dragAnswer(v, { ms: 200, seed: 2 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
