// Video 13 "10,000 steps" (Sun 3 Jan 2027, New Year): Level 21. The patrolling robot, in a party hat, has a New
// Year's resolution: 10,000 steps a day. In the game he takes one step for every fence move, so as the finger draws
// the last sides his bubble counts his steps (a tick each). The fence closes, ZAP, and the count stops at a handful:
// "…starting Monday." Ends: "What's YOUR resolution this year?" over the board with the itch.io box.
//   node tools/video/make.js newyear-steps21
const { setup, preBuild } = require('./_newyear');

// the finger draws the whole fence (designer, 21 Dec: more steps, see him walk about): every side is a move, so a
// step for him, unless he has to turn round

module.exports = {
  level: 21, seconds: 14, cover: 6.2,
  async before(v) {
    await setup(v);
    // the finger draws the whole fence, nothing built before: the 6 top sides, over the old fence at the end, then the 6
    // bottom sides (designer, 21 Dec). The ring starts where a top side follows an old fence; the other old fence is
    // already there, so the loop is closed when the bottom 6 are in
    const fixed = await v.run(() => [...G.fixed]);
    this.draw = await preBuild(v, 13, (ring, n, sideEdge) => {
      const y = k => (v.geo.verts[ring[k % n]][1] + v.geo.verts[ring[(k + 1) % n]][1]) / 2;
      const starts = [...Array(n).keys()].filter(k => fixed.includes(sideEdge((k + n - 1) % n)) && !fixed.includes(sideEdge(k)));
      return starts.sort((a, b) => y(a) + y(a + 1) - y(b) - y(b + 1))[0]; // the one that runs along the top
    });
    await v.run(() => {
      G.actors.forEach(a => partyHat(a, a.type === 'zombie' ? 8 : -10));
      const r = G.actors.find(a => a.type === 'robot');
      // he starts on the top tile of his 2-tile track, heading down (designer, 21 Dec): 12 moves (down, turn, up, turn, …)
      // bring him back to the top tile, right under the fence, as the last side goes in
      r.idx = r.route.length - 1; r.cell = r.route[r.idx]; r.dir = -1; r.anim = null; r.pos = cellXY(r.cell); placeActor(r, r.pos); updateFacing(r);
      if (r.arrowEl) { r.arrowEl.remove(); r.arrowEl = null; } showArrow(r);
      // every move he makes is a step on his counter, a turn round too (designer, 21 Dec): the counter rides on the game's
      // fence sound, so it ticks up in the same moment as each side goes in. 12 sides, 12 steps
      window.__steps = 0;
      const fence = Sfx.fence;
      Sfx.fence = (...a) => { const x = fence.apply(Sfx, a); if (window.__count) { window.__steps++; VID.bubble('<b>' + window.__steps + '</b> / 10,000', 'robot', true); Sfx.tick(); } return x; };
      // the camera: the board a little closer (it is a small level), a bit low so his bubble fits above
      const rs = G.edgeEls.map(x => x.f[1].getBoundingClientRect()).filter(b => b.width + b.height > 2);
      const x0 = Math.min(...rs.map(b => b.left)), x1 = Math.max(...rs.map(b => b.right)), y0 = Math.min(...rs.map(b => b.top)), y1 = Math.max(...rs.map(b => b.bottom));
      const k = Math.min(1.5, 335 / (x1 - x0));
      window.__cam = [k, (x0 + x1) / 2, (y0 + y1) / 2, 216, 485];
      VID.zoom(k, (x0 + x1) / 2, (y0 + y1) / 2, 216, 485, .01);
      // draw the bubble and the tick once (the first time is slow)
      VID.bubble('<b>0</b> / 10,000', 'robot', true); Sfx.tick(); VID.bubble(null);
    });
    this.cam = await v.run(() => window.__cam); // [zoom, board x, board y, to screen x, to screen y]
    await new Promise(r => setTimeout(r, 700));
    // on the first frame: his resolution
    await v.ui('label', 'New Year’s<br><b>resolution:</b>'); await v.run(() => { document.querySelector('#vid .label').style.top = '70px'; });
    await v.ui('bubble', '<b>10,000</b> steps<br>a day!', 'robot', true);
    await new Promise(r => setTimeout(r, 300));
  },

  async play(v) {
    v.mark('resolution', 0);
    await v.at(1900);
    await v.run(() => { window.__count = true; VID.bubble('<b>0</b> / 10,000', 'robot', true); VID.label(null); });
    v.mark('count');
    await v.at(2300);
    const [k, x, y, tx, ty] = this.cam;
    await v.drag(this.draw, { map: ([px, py]) => [tx + (px - x) * k, ty + (py - y) * k], ms: 330, seed: 21, press: 110, pause: { 4: 120, 7: 140, 10: 120 } });
    const solved = await v.until(() => G.solved, null, 8000);
    v.mark('solved', solved);
    const zap = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', zap);
    await v.run(() => { window.__count = false; });
    await v.ui('big', 'ZAP!', 250, 560); // under him, clear of his bubble
    const burnt = await v.until(() => window.__burnt.length >= 1, null, 8000);
    v.mark('burnt', burnt);
    await v.ui('clearBig');
    const n = await v.run(() => window.__steps);
    console.log('[shot] steps:', n, '| he is on the top tile when the fence closes:', await v.run(() => { const r = G.actors.find(a => a.type === 'robot'); return r.idx === r.route.length - 1; }));
    await v.ui('bubble', '<b>' + n + '</b> / 10,000', 'robot', true);
    if (this.coverMode) { // the cover (cover-13-steps): his resolution over the burnt robot and his count
      await v.ui('label', 'New Year’s resolution:<br><b>10,000</b> steps a day'); await v.run(() => { document.querySelector('#vid .label').style.fontSize = '34px'; });
      v.mark('cover'); return burnt + 1500;
    }
    await v.at(burnt + 1300);
    await v.ui('bubble', '…I’ll start<br><b>Monday</b>.', 'robot', true);
    v.mark('monday');
    await v.at(burnt + 3300);
    await v.ui('bubble', null);
    await v.ui('zoom', 1, 0, 0, 0, 0, .35); // back out, so the question fits above the board
    await v.ui('endCard', { over: true });
    await v.ui('label', 'What’s <b>YOUR</b><br>resolution this year?'); await v.run(() => { const l = document.querySelector('#vid .label'); l.style.fontSize = '36px'; l.style.top = '30px'; });
    v.mark('end');
    return burnt + 6000;
  },
};
