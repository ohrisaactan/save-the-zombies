// Helpers for the story video's game clips (tools/video/shots/story-*.js). Each clip plays one level by itself:
// a drag along the answer fence on still levels, or the game's own hint moves (one tap each) on walker and gear
// levels, where the order matters. No captions: those are added when the clips are cut to the voice.
const sleep = ms => new Promise(r => setTimeout(r, ms));

// the win screen never opens: the board stays in view with the zapped robots and the happy babies
async function noWinScreen(v) {
  // where the board is on screen (CSS pixels), so the edit can zoom in on it
  const xs = v.geo.verts.map(p => p[0]), ys = v.geo.verts.map(p => p[1]);
  v.marks.board = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round);
  await v.run(() => {
    // the moment the first robot gets zapped
    G.actors.filter(a => a.type === 'robot').forEach(r => new MutationObserver((m, ob) => { if (r.el.classList.contains('shocked')) { ob.disconnect(); if (!window.__shockAt) window.__shockAt = performance.now(); } }).observe(r.el, { attributes: true, attributeFilter: ['class'] }));
    const openWin = window.openOv;
    window.openOv = function (id) {
      if (id !== 'winOv') return openWin(id);
      window.openOv = openWin;
      G.loadToken++; // the win screen's star party stays away
      window.__endAt = performance.now();
    };
  });
}

// the answer fence as one drag, from a corner of the first side that still needs building
async function dragAnswer(v, o = {}) {
  const { edges, start } = await v.run(() => {
    const es = []; G.solSt.forEach((s, e) => { if (s === 1) es.push(e); });
    const first = es.find(e => G.st[e] !== 1 && !G.fixed.has(e));
    return { edges: es, start: G.board.edges[first].a };
  });
  const path = v.walk(edges, o.start ?? start);
  v.mark('drag');
  await v.drag(path, { ms: o.ms || 190, seed: o.seed || 9, press: 110, pause: o.pause });
}

// the game's next hint, without showing the hand: { e, v: 'fence' | 'remove' | 'x' } or { spin }
const nextMove = v => v.run(() => {
  let m = null;
  const orig = window.pointAt;
  window.pointAt = p => { m = p; };
  const h = G.hints;
  try { hint(false, true); } finally { window.pointAt = orig; G.hints = h; }
  return m && { e: m.e, v: m.v, spin: m.spin };
});

// where on screen an edge's middle and a gear's cog are
const edgeMid = (v, e) => { const [a, b] = v.geo.edges[e], A = v.geo.verts[a], B = v.geo.verts[b]; return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
async function tap(v, [x, y], hold) {
  await v.touch('touchStart', x, y); await sleep(hold || 90); await v.touch('touchEnd');
}

// play by the game's hints, one tap per move, until the level is won (gap: time between moves, for the walkers)
async function playByHints(v, o = {}) {
  v.mark('moves');
  for (let i = 0; i < 120; i++) {
    if (await v.run(() => G.solved)) return;
    const m = await nextMove(v);
    if (!m) throw new Error('no hint move');
    if (m.spin != null) {
      const cell = await v.run(i => G.board.spinners[i].cell, m.spin);
      if (v.marks.spin == null) v.mark('spin');
      await tap(v, v.xy(cell));
    } else if (m.v === 'x') {
      await tap(v, edgeMid(v, m.e), 600); // press and hold: an X
      await v.run(() => setMode('fence'));
    } else await tap(v, edgeMid(v, m.e));
    await sleep(o.gap || 520);
  }
}

// after a win: when the first robot got zapped, as a mark ('zap')
async function markZap(v) {
  const ago = await v.run(() => (window.__shockAt ? performance.now() - window.__shockAt : null));
  if (ago != null) v.mark('zap', v.now() - ago);
}

module.exports = { markZap, sleep, noWinScreen, dragAnswer, nextMove, playByHints, tap, edgeMid };
