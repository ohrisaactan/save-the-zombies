// Video 08 "6 robots. 5 babies. ONE fence.": the bonus level (Brainstein's Lair, 61 tiles) built at speed by the game's own
// hints, one real tap per move, each with the game's fence tick. The last piece waits a moment, then the six zaps play in
// slow motion (done on the finished video, see slowmo.js). Make it with:  node tools/video/make.js bonus-lair31-hook
const quiet = require('./_quiet'), F = require('./_fast');
const lastPiece = (v, m) => m.v === 'fence' && v.run(() => G.solSt.reduce((n, s, e) => n + (s === 1 && G.st[e] !== 1 && !G.iron.has(e) ? 1 : 0), 0) === 1);
module.exports = {
  level: 'bonus', noMusic: false,
  seconds: 15, // replaced by the real length once the shot list has played
  cover: 3,
  startAt: 45, // moves made before the video starts (of about 83), so it opens with the fence racing along

  async before(v) {
    await v.ui('warm'); await quiet(v); await F.watchRobots(v);
    await F.hints(v, { n: this.startAt, gap: 40, hold: 30 });
    await v.until(() => !G.spinQ, null, 5000);
    await v.ui('hook', '6 robots. 5 babies.<br><b>ONE fence.</b>', 50);
    await F.sleep(250);
  },

  async play(v) {
    v.mark('build');
    let hookOff = false;
    await F.hints(v, {
      gap: 70, hold: 30,
      before: async (i, m) => {
        if (!hookOff && v.now() > 2300) { hookOff = true; await v.ui('hook', null); await F.noHud(v); }
        if (await lastPiece(v, m)) { v.mark('last'); await F.sleep(650); }
      },
    });
    const won = await v.until(() => G.solved, null, 30000);
    v.mark('solved', won);
    if (!hookOff) { await v.ui('hook', null); await F.noHud(v); }
    // the zaps: the first and the last one (page clock), then when the last robot is burnt
    const first = await v.until(() => window.__zaps.length > 0, null, 10000);
    v.mark('zap', first);
    await v.ui('big', 'ZAP!', 216, 610);
    await v.until(() => window.__zaps.length === window.__robots, null, 10000);
    v.mark('lastZap', await v.run(() => Math.max(...window.__zaps) - window.__t0));
    const burnt = await v.until(() => window.__burnt.length === window.__robots, null, 10000);
    v.mark('burnt', burnt);
    await v.at(burnt + 300); await v.ui('clearBig');
    await v.ui('label', 'The bonus level.<br><b>Can you?</b>');
    await v.at(burnt + 700); await v.ui('endCard', { over: true });
    return burnt + 3600;
  },

  // slow motion from just before the first zap to just after the last one
  after(file, m) { require('../slowmo')(file, (m.zap - 250) / 1000, (m.lastZap + 650) / 1000, 2.5); },
};
