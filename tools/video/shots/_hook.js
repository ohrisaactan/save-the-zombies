// Openings that start in the middle of the action, for the "-hook" versions of the videos. The fence is drawn before the
// video starts (those frames are thrown away), and the first frame comes just before the big moment.
const wait = ms => new Promise(r => setTimeout(r, ms));
// page coordinates of a point on the board
const toScreen = ([x, y]) => { const s = document.getElementById('board'), p = s.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; };
module.exports = {
  wait,
  // Draws the winning fence; gives the moment of the shock (page clock) and where the robot touches the fence (on screen).
  // The win screen stays away.
  async winning(v, path) {
    await v.run(() => {
      const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') openWin(id); }; window.__openWin = openWin;
      const w = window.win; window.win = function () { window.win = w; window.__wonAt = performance.now(); return w(); };
    });
    await v.drag(path, { ms: 60, seed: 5 });
    await v.until(() => G.solved);
    return v.run(src => {
      const toScreen = eval('(' + src + ')'), a = G.actors.find(x => x.type === 'robot'), from = cellXY(a.cell), hit = fenceInWay(from);
      const reach = Math.max(0, Math.hypot(hit.x - from.x, hit.y - from.y) - 15), walk = Math.min(1100, Math.max(420, reach * 14)); // as in robotsTouchFence
      return { shockAt: window.__wonAt + 1050 + walk, hit: toScreen([hit.x, hit.y]) };
    }, toScreen.toString());
  },
  // Draws a wrong fence that lets the robot reach the baby; gives the moment the robot sets off (the baby cries 0.26 s later,
  // when they are neighbours). longer: ms the crying lasts longer than in the game.
  async crying(v, path, longer = 0) {
    await v.run(longer => {
      const start = robotsReachBabies, st = window.setTimeout;
      window.robotsReachBabies = function (an) {
        window.__cryAt = performance.now();
        window.setTimeout = (f, d, ...a) => st(f, d > 2000 ? d + longer : d, ...a);
        try { return start(an); } finally { window.setTimeout = st; window.robotsReachBabies = start; }
      };
    }, longer);
    await v.drag(path, { ms: 60, seed: 5 });
    await v.until(() => window.__cryAt);
    return v.run(() => window.__cryAt + 900);
  },
  // wait for a moment of the page clock
  pageTime: (v, ms) => v.until(ms => performance.now() >= ms, ms),
  // cut to the board as it is at the start of the level
  async restart(v) {
    await v.run(() => {
      VID.white(); VID.hook(null); VID.clearBig(); VID.bubble(null); VID.zoom(1, 0, 0, 0, 0, .001);
      document.getElementById('board').classList.remove('won', 'flash', 'closed', 'flicker', 'shake');
      loadLevel(G.idx); clearHint();
      if (window.__openWin) { window.openOv = window.__openWin; window.__openWin = null; }
    });
  },
};
