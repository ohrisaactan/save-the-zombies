// Sketch for idea 11 "This level un-builds my fence": build a fence where the gear's iron is about to land, turn the gear
// (the fence gets knocked off), then play by hints.   node tools/video/make.js sketch-gears26
const S = require('./_story');
module.exports = {
  level: 26, noMusic: true, seconds: 20, cover: 4,
  async before(v) { await v.ui('warm'); await S.noWinScreen(v); await v.run(() => clearHint()); },
  async play(v) {
    await v.at(500);
    const { e, cell } = await v.run(() => {
      const sp = G.board.spinners[0], now = Engine.spinIron(sp, G.rot[0]), next = Engine.spinIron(sp, (G.rot[0] + 1) % 6);
      return { e: next.find(x => !now.includes(x)), cell: sp.cell };
    });
    v.mark('build');
    await S.tap(v, S.edgeMid(v, e));
    await S.sleep(1200);
    v.mark('knock');
    await S.tap(v, v.xy(cell));
    await S.sleep(2000);
    await S.playByHints(v, { gap: 600 });
    v.mark('solved', await v.until(() => G.solved, null, 60000));
    const won = await v.until(() => window.__endAt, null, 60000);
    v.mark('won', won);
    await S.markZap(v);
    return won + 2800;
  },
};
