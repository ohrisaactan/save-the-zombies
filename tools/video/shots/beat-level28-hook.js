// Video 10 "Can you beat this level?": Level 28 (Patrol Panic), the main level the play-testers took longest on (typically
// 1:48 in the play data, Dec 2026). A clock runs under the board while the game's hints solve it fast, both robots get
// zapped, then the question. Make it with:  node tools/video/make.js beat-level28-hook
const quiet = require('./_quiet'), F = require('./_fast');
module.exports = {
  level: 28,
  seconds: 16, // replaced by the real length once the shot list has played
  cover: 1,

  async before(v) {
    await v.ui('warm'); await quiet(v); await F.watchRobots(v);
    await v.ui('hook', 'Playtesters took<br><b>almost 2 minutes</b>.', 48);
    await F.clock(v, 548);
    await F.sleep(300);
  },

  async play(v) {
    await v.run(() => VCLOCK.start());
    await v.at(80);
    let second = false;
    await F.hints(v, {
      gap: 210, hold: 60,
      before: async () => { if (!second && v.now() > 2800) { second = true; await v.ui('hook', '2 robots on patrol.<br>A <b>gear</b>. Go!', 48); } },
    });
    const won = await v.until(() => G.solved, null, 30000);
    await v.run(() => VCLOCK.stop());
    v.mark('solved', won);
    await v.ui('hook', null); await F.noHud(v);
    const zap = await v.until(() => window.__zaps.length > 0, null, 10000);
    v.mark('zap', zap);
    await v.ui('big', 'ZAP!', 216, 650);
    const burnt = await v.until(() => window.__burnt.length === window.__robots, null, 10000);
    await v.at(burnt + 300); await v.ui('clearBig'); await v.run(() => VCLOCK.hide());
    await v.ui('label', 'Can <b>you</b> beat<br>this level?');
    await v.at(burnt + 700); await v.ui('endCard', { over: true });
    return burnt + 3600;
  },
};
