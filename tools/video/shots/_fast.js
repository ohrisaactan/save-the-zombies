// Helpers for videos 08-10: play a level by the game's own hints with real taps, as fast as wanted, while the
// picture may be zoomed in (taps are moved to where the zoomed board shows the spot).
const { nextMove, edgeMid, sleep } = require('./_story');

// the zoom now on screen: k, x, y, tx, ty as given to VID.zoom (k = 1: none)
const Z = { k: 1, x: 0, y: 0, tx: 0, ty: 0 };
async function zoom(v, k, x, y, tx, ty, secs) {
  Object.assign(Z, { k, x, y, tx, ty });
  await v.ui('zoom', k, x, y, tx, ty, secs);
}
// a point of the unzoomed screen, where the zoomed picture shows it
const onScreen = ([px, py]) => (Z.k === 1 ? [px, py] : [Z.tx + (px - Z.x) * Z.k, Z.ty + (py - Z.y) * Z.k]);
async function tap(v, p, hold = 60) {
  const [x, y] = onScreen(p);
  await v.touch('touchStart', x, y); await sleep(hold); await v.touch('touchEnd');
}
// where a hint move is tapped (null: an X, which these videos never need)
async function spotOf(v, m) {
  if (m.spin != null) return v.xy(await v.run(i => G.board.spinners[i].cell, m.spin));
  if (m.v === 'x') return null;
  return edgeMid(v, m.e);
}
// play n hint moves (all: until solved). gap: ms between moves, or a function of the move's index; hold: ms the finger is down.
// before(i, m): called before move i (may wait); stop(i, m): true to stop before move i. Gives the number of moves made.
async function hints(v, { n = 999, gap = 300, hold = 60, before, stop } = {}) {
  let i = 0;
  for (; i < n; i++) {
    if (await v.run(() => G.solved)) break;
    // a gear still turning: wait for it, as a player would
    await v.until(() => !G.spinQ, null, 5000).catch(() => {});
    const m = await nextMove(v);
    if (!m) throw new Error('no hint move');
    if (stop && await stop(i, m)) break;
    if (before) await before(i, m);
    const at = await spotOf(v, m);
    if (at) await tap(v, at, hold);
    await sleep(typeof gap === 'function' ? gap(i, m) : gap);
  }
  return i;
}
// true when move m builds the last missing piece of the answer
const lastPiece = (v, m) => m.v === 'fence' && v.run(() => G.solSt.reduce((n, s, e) => n + (s === 1 && G.st[e] !== 1 && !G.iron.has(e) ? 1 : 0), 0) === 1);
// the win screen stays away; the moments of the first zap and of the last robot burnt are noted (page clock)
const watchRobots = v => v.run(() => {
  const rs = G.actors.filter(a => a.type === 'robot');
  window.__zaps = []; window.__burnt = [];
  rs.forEach(r => new MutationObserver(() => {
    if (r.el.classList.contains('shocked') && !r.__z) { r.__z = 1; window.__zaps.push(performance.now()); }
    if (r.el.classList.contains('burnt') && !r.__b) { r.__b = 1; window.__burnt.push(performance.now()); }
  }).observe(r.el, { attributes: true, attributeFilter: ['class'] }));
  window.__robots = rs.length;
  const openWin = window.openOv;
  window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; };
});
// hide the level name and buttons for the whole video (VID.hook(null) would bring them back)
const noHud = v => v.run(() => { document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); }); document.body.classList.add('nohud'); });
// a running clock under the board, like the game's own timer: start() / stop()
const clock = (v, top) => v.run(top => {
  const d = document.createElement('div'); d.className = 't'; d.id = 'vclock';
  d.style.cssText = `top:${top}px;font-size:46px;font-variant-numeric:tabular-nums;-webkit-text-stroke:10px #241A45`;
  document.getElementById('vid').appendChild(d);
  let t0 = null, stopAt = null;
  const show = ms => { const s = Math.floor(ms / 1000); d.innerHTML = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  show(0);
  const loop = () => { if (t0 != null) show((stopAt ?? performance.now()) - t0); if (d.isConnected) requestAnimationFrame(loop); };
  loop();
  window.VCLOCK = { start() { t0 = performance.now(); }, stop() { stopAt = performance.now(); }, hide() { d.remove(); } };
}, top);

module.exports = { lastPiece, Z, zoom, onScreen, tap, hints, watchRobots, noHud, clock, sleep, edgeMid };
