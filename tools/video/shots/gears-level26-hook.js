// Video 09 "What does this gear do?" (was "This level un-builds my fence"): Level 26, close on the gear. The three sides of the gear's tile that its iron
// does not cover are already fenced (set before the video starts, without moves); the gear is tapped, its iron swings round and knocks
// one of those fences off. Then the trick: let the iron be part of the fence,
// played by the game's hints, and ZAP. Make it with:  node tools/video/make.js gears-level26-hook
const quiet = require('./_quiet'), F = require('./_fast');
module.exports = {
  level: 26,
  seconds: 15, // replaced by the real length once the shot list has played
  cover: 1.6,

  async before(v) {
    await v.ui('warm'); await quiet(v); await F.watchRobots(v);
    // the gear's tile and its sides without iron: they get fences, set straight into the board (not as moves), so the
    // walkers stay where the level starts them. The closed tile lights up.
    this.cell = await v.run(() => {
      const sp = G.board.spinners[0], now = Engine.spinIron(sp, G.rot[0]);
      sp.edges.filter(e => !now.includes(e)).forEach(e => { G.st[e] = 1; });
      refresh(true); // no closure check: it would send the robot to the baby (a closed fence that is not the answer)
      return sp.cell;
    });
    await F.sleep(1500);
    // the knock-off moment (page clock)
    await v.run(() => { const k = window.knockOff; window.knockOff = function () { if (G.fx && G.fx.knocks && G.fx.knocks.length && !window.__knockAt) window.__knockAt = performance.now(); return k(); }; });
    const [x, y] = v.xy(this.cell);
    await v.ui('hook', 'What does this<br><b>gear</b> do?', 58);
    await F.zoom(v, 2, x - 10, y - 30, 216, 470, .001);
    await F.sleep(300);
  },

  async play(v) {
    await v.at(900);
    await F.tap(v, v.xy(this.cell), 80); // the gear turns
    const knock = await v.until(() => window.__knockAt, null, 5000);
    v.mark('knock', knock);
    await v.ui('hook', 'HEY! I just<br><b>built that!</b>', 64);
    // a second turn: the gear spins its piece of fence round again
    await v.at(knock + 1500);
    await F.tap(v, v.xy(this.cell), 80);
    await v.at(knock + 1650); await v.ui('hook', 'Oh! It <b>spins</b><br>the fence!', 64);
    await v.until(() => !G.spinQ, null, 5000);
    const turned = v.now();
    v.mark('turn2', turned);
    await v.at(turned + 1300);
    // pull back to the whole board for the trick
    await F.zoom(v, 1, 0, 0, 0, 0, .3);
    await v.ui('hook', 'Fine, gear.<br>YOU build <b>that part</b>.', 46);
    await v.at(turned + 1900);
    v.mark('moves');
    await F.hints(v, { gap: 300, hold: 60 });
    const won = await v.until(() => G.solved, null, 30000);
    v.mark('solved', won);
    const zap = await v.until(() => window.__zaps.length > 0, null, 10000);
    v.mark('zap', zap);
    await v.ui('hook', null); await F.noHud(v);
    await v.ui('big', 'ZAP!', 216, 610);
    const burnt = await v.until(() => window.__burnt.length === window.__robots, null, 10000);
    await v.at(burnt + 300); await v.ui('clearBig');
    await v.ui('label', 'Gears: the<br><b>last twist.</b>');
    await v.at(burnt + 700); await v.ui('endCard', { over: true });
    return burnt + 3600;
  },
};
