// Cover for video 07 "How to wrap a present": the ribbon round the baby, the bow on top, the robot zapped.
//   node tools/video/make.js cover-07   (then take the last frame)
const bow = v => v.run(() => {
  let top = null;
  G.solSt.forEach((s, e) => { if (s !== 1) return; const E = G.board.edges[e]; [E.a, E.b].forEach(i => { const p = G.board.verts[i]; if (!top || p.y < top.y) top = p; }); });
  VID.bow(top.x, top.y - .05);
});
module.exports = require('./_cover').zap(5, 'How to wrap<br>a <b>present</b>', 64, [1.7, 0, -40, 540], {
  before: async v => { await v.ui('christmas', false, true); await v.ui('ribbon'); },
  burnt: async v => { await bow(v); },
});
