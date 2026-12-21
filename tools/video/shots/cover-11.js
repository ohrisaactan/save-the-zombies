// Cover of video 11: close on the gear of Level 26 as its iron knocks the fence off.  node tools/video/make.js cover-11
const quiet = require('./_quiet'), F = require('./_fast'), { words } = require('./_cover');
module.exports = {
  level: 26, seconds: 2.5, cover: 1,
  async before(v) {
    await v.ui('warm'); await quiet(v);
    // as in the video: the gear tile's three sides without iron already fenced (not as moves)
    const cell = this.cell = await v.run(() => {
      const sp = G.board.spinners[0], now = Engine.spinIron(sp, G.rot[0]);
      sp.edges.filter(e => !now.includes(e)).forEach(e => { G.st[e] = 1; });
      refresh(true); // no closure check: it would send the robot to the baby (a closed fence that is not the answer)
      return sp.cell;
    });
    await v.run(() => { const k = window.knockOff; window.knockOff = function () { if (G.fx && G.fx.knocks && G.fx.knocks.length && !window.__knockAt) window.__knockAt = performance.now(); return k(); }; });
    await F.sleep(1500);
    const [x, y] = v.xy(cell);
    await words(v, 'HEY! I just<br><b>built that!</b>', 70);
    await F.zoom(v, 2.5, x - 10, y - 30, 216, 500, .001);
    await F.sleep(300);
  },
  async play(v) {
    await v.at(200);
    await F.tap(v, v.xy(this.cell), 80);
    const knock = await v.until(() => window.__knockAt, null, 5000);
    this.cover = (knock + 90) / 1000;
    return knock + 1000;
  },
};
