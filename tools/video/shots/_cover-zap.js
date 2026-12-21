// Covers for walker and gear levels (videos 08, 10): the answer is played by the game's hints up to the last piece before the
// clip starts; the clip is the last piece going on and the zap. The cover frame is taken just after the first zap.
// zoom: null (whole board), [k, dy] (whole board scaled k, moved down dy) or { k, y }: close on the first robot's zap at y on screen.
const quiet = require('./_quiet'), F = require('./_fast'), { words } = require('./_cover');
module.exports = ({ level, html, size, zoom, big }) => ({
  level, seconds: 3, cover: 1,
  async before(v) {
    await v.ui('warm'); await quiet(v); await F.watchRobots(v);
    let last = null;
    await F.hints(v, { gap: 40, hold: 30, stop: async (i, m) => (await F.lastPiece(v, m)) && (last = m) });
    await v.until(() => !G.spinQ, null, 5000);
    this.last = last;
    await words(v, html, size);
    if (Array.isArray(zoom)) await F.zoom(v, zoom[0], 216, 384, 216, 384 + zoom[1], .001);
    await F.sleep(400);
  },
  async play(v) {
    await F.tap(v, F.edgeMid(v, this.last.e), 60);
    await v.until(() => G.solved, null, 5000);
    if (zoom && !Array.isArray(zoom)) { // close on where the first robot will touch the fence
      const [x, y] = await v.run(() => {
        const s = document.getElementById('board'), r = G.actors.filter(a => a.type === 'robot').map(a => ({ a, h: fenceInWay(cellXY(a.cell)) })).filter(o => o.h)[0];
        const p = s.createSVGPoint(); p.x = r.h.x; p.y = r.h.y; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y];
      });
      await v.ui('zoom', zoom.k, x, y, 216, zoom.y, .001);
    }
    const zap = await v.until(() => window.__zaps.length > 0, null, 10000);
    if (big) await v.ui('big', 'ZAP!', 216, big);
    this.cover = (zap + 350) / 1000;
    return zap + 900;
  },
});
