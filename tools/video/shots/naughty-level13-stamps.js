// Video 06 "Naughty list", version 2 (21 Dec 2026, after the designer found the scroll version confusing): one place to
// look. Opens on the zap: "Naughty or nice?" + NAUGHTY!. From the start, with the left side of the Christmas lights
// already up (set before, not as moves): the camera goes to each baby, one line at the top and a big NICE! on it. Then
// only the right side is drawn, the lights come on, the robots touch them: NAUGHTY!, burnt black, and the punchline
// "Santa didn't even need the coal." Ends on the question. Lights, hats, snow, words: video-only ("Christmas edit").
//   node tools/video/make.js naughty-level13-stamps
const quiet = require('./_quiet'), { winning, restart, pageTime } = require('./_hook');
const GREEN = '#5BD16B', RED = '#FF4B4B';
const stampOff = v => v.run(() => document.querySelectorAll('#vid .big').forEach(b => b.remove())); // gone at once, no fade
const solution = async v => {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
  return v.walk(sol, left);
};
// in the page: a red cross on every robot the moment it is shocked, and the moment kept (first: NAUGHTY! under the robots)
const watchRobots = (v, at) => v.run(([RED, at]) => { // at: where NAUGHTY! goes (default: under the robots)
  const rs = G.actors.map((a, i) => [a, i]).filter(([a]) => a.type === 'robot');
  window.__shocked = []; window.__burnt = [];
  rs.forEach(([a, i]) => new MutationObserver(() => {
    if (a.el.classList.contains('shocked') && !a.__x) {
      a.__x = 1; VID.badge(i, true); window.__shocked.push(performance.now());
      if (window.__shocked.length === 1) {
        const bs = rs.map(([r]) => r.el.getBoundingClientRect());
        const x = bs.reduce((s, b) => s + b.left + b.width / 2, 0) / bs.length, y = Math.max(...bs.map(b => b.bottom));
        if (at) VID.stamp('NAUGHTY!', at[0], at[1], RED, 72); else VID.stamp('NAUGHTY!', Math.min(Math.max(x + 40, 150), 282), y + 56, RED, 62);
        Sfx.buzz();
      }
    }
    if (a.el.classList.contains('burnt') && !a.__b) { a.__b = 1; window.__burnt.push(performance.now()); }
  }).observe(a.el, { attributes: true, attributeFilter: ['class'] }));
  return rs.length;
}, [RED, at]);
module.exports = {
  level: 13,
  seconds: 14, // replaced by the real length once the shot list has played
  cover: .9,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    // draw a stamp and a badge once, unseen: the first drawing of new shapes is slow and would stutter the video
    await v.run(([G_]) => { VID.stamp('NICE!', 200, 300, G_); VID.big('x', 100, 100); VID.stamp('NAUGHTY!', 200, 400, '#FF4B4B'); VID.badge(G.actors.findIndex(a => a.type === 'zombie')); document.querySelectorAll('#vid .big').forEach(b => { b.style.opacity = '.01'; }); }, [GREEN]);
    await new Promise(r => setTimeout(r, 600));
    await v.run(() => { document.querySelectorAll('#vid .big').forEach(b => b.remove()); document.querySelectorAll('.vbadge').forEach(b => b.parentNode.remove()); });

    this.path = await solution(v);
    // the part drawn in the video: the 6 sides furthest right (the rest, with the iron fence, is up before it starts)
    const n = this.path.length - 1, N = 6, xs = [];
    for (let k = 1; k <= n; k++) xs.push((v.geo.verts[this.path[k - 1]][0] + v.geo.verts[this.path[k]][0]) / 2);
    let best = 0, bestX = -1e9;
    for (let s = 0; s < n; s++) { let t = 0; for (let j = 0; j < N; j++) t += xs[(s + j) % n]; if (t > bestX) { bestX = t; best = s; } }
    const ring = this.path.slice(0, n); // the loop's corners without the repeated first one
    this.draw = Array.from({ length: N + 1 }, (_, j) => ring[(best + j) % n]);
    const drawSet = new Set(); for (let j = 0; j < N; j++) drawSet.add([this.draw[j], this.draw[j + 1]].sort((a, b) => a - b).join());
    this.pre = await v.run(([drawSet]) => {
      const keep = new Set(drawSet), out = [];
      G.solSt.forEach((s, e) => { if (s !== 1 || G.fixed.has(e)) return; const k = [G.board.edges[e].a, G.board.edges[e].b].sort((a, b) => a - b).join(); if (!keep.has(k)) out.push(e); });
      return out;
    }, [[...drawSet]]);

    const { shockAt, hit } = await winning(v, this.path);
    await v.ui('lightsOn');
    await watchRobots(v, [216, 560]);
    await v.ui('hook', 'Naughty<br>or <b>nice</b>?', 60);
    const [x, y] = this.hit = hit;
    await v.ui('zoom', 1.95, x + 8, y - 8, 216, 375, .001);
    await pageTime(v, shockAt - 330);
  },

  async play(v) {
    await v.until(() => window.__shocked.length > 0);
    v.ui('zoom', 2.3, this.hit[0] + 8, this.hit[1] - 8, 216, 375, .25); // a punch-in on the zap
    await v.at(1900);

    // ---- from the start: the left side of the lights is already up
    await stampOff(v);
    await restart(v);
    await v.run(pre => { pre.forEach(e => { G.st[e] = 1; }); refresh(true); }, this.pre);
    await v.ui('christmas', true);
    await v.run(() => document.body.classList.add('nohud'));
    await v.run(() => { // the win screen never opens
      const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
    });
    const robots = await watchRobots(v);

    // the camera goes to each baby: its good deed at the top, a big NICE! on it
    const babies = await v.run(() => G.actors.map((a, i) => [a, i]).filter(([a]) => a.type === 'zombie').map(([a, i]) => [i, a.cell]));
    babies.sort((a, b) => v.xy(a[1])[0] - v.xy(b[1])[0]);
    const lines = ['Said please', 'Shared his brains'];
    let t = 2150;
    for (let j = 0; j < babies.length; j++) {
      const [i, cell] = babies[j], [x, y] = v.xy(cell);
      await v.at(t);
      await stampOff(v);
      await v.ui('zoom', 2, x, y, 216, 360, .3);
      await v.ui('label', lines[j]);
      await v.at(t + 380);
      await v.run(([i, G_]) => { VID.stamp('NICE!', 216, 486, G_); VID.badge(i); Sfx.chime(); }, [i, GREEN]);
      v.mark('nice' + (j + 1));
      t += 1300;
    }
    await v.at(t);
    await stampOff(v); await v.ui('label', null);
    await v.ui('zoom', 1, 0, 0, 0, 0, .3);

    // only the right side is drawn: the lights come on
    await v.at(t + 350);
    v.mark('drag');
    await v.drag(this.draw, { ms: 140, seed: 13 });
    const solved = await v.until(() => G.solved);
    v.mark('solved', solved);
    await v.ui('lightsOn');
    await v.at(solved + 700); // the camera moves in on the robots as they set off
    const rm = await v.run(() => {
      const bs = G.actors.filter(a => a.type === 'robot').map(a => a.el.getBoundingClientRect());
      return [bs.reduce((s, b) => s + b.left + b.width / 2, 0) / bs.length, bs.reduce((s, b) => s + b.top + b.height / 2, 0) / bs.length];
    });
    await v.ui('zoom', 1.5, rm[0] + 45, rm[1], 216, 370, .3);
    await v.at(solved + 1050);
    await v.ui('label', 'Robots…');
    const first = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', first);
    await v.ui('label', 'Touched the <b>lights</b>');
    await v.until(n => window.__burnt.length >= n, robots, 8000);

    // the punchline: a beat on the two black robots, then the line
    const burnt = v.now(); v.mark('burnt', burnt);
    await v.at(burnt + 350);
    await stampOff(v); await v.ui('label', null);
    const mid = await v.run(() => { // the robots' middle, unzoomed (taken back through the zoom now on the screen)
      const bs = G.actors.filter(a => a.type === 'robot').map(a => a.el.getBoundingClientRect());
      const m = new DOMMatrix(getComputedStyle(document.getElementById('app')).transform).inverse();
      const p = m.transformPoint(new DOMPoint(bs.reduce((s, b) => s + b.left + b.width / 2, 0) / bs.length, bs.reduce((s, b) => s + b.top + b.height / 2, 0) / bs.length));
      return [p.x, p.y];
    });
    await v.ui('zoom', 2, mid[0], mid[1], 216, 390, .3);
    await v.at(burnt + 750);
    await v.ui('label', 'Santa didn’t even<br>need the <b>coal</b>.');
    v.mark('coal');
    await v.at(burnt + 1500); await v.run(() => Sfx.giggle());
    await v.at(burnt + 2900);
    await v.ui('label', 'Are <b>YOU</b> on the<br>naughty list<br>this year?');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return burnt + 2900 + 3000;
  },
};
