// Cover for video 12 "Countdown" (New Year): close on the baby in its party hat tooting its horn, confetti falling, the
// robots shooting up as fireworks behind the big "Happy New Year!" (words low enough for the 3:4 profile crop).
//   node tools/video/make.js cover-12   (then pick the frame with the biggest bursts)
const { setup, preBuild } = require('./_newyear');
const fx = require('./_newyear-fx');
const { words } = require('./_cover');
module.exports = {
  level: 10, seconds: 3, cover: 2,
  async before(v) {
    await setup(v); await fx(v);
    this.draw = await preBuild(v, 1);
    await v.run(() => {
      G.actors.forEach(a => partyHat(a, a.type === 'zombie' ? 8 : -10));
      window.__horn = partyHorn(G.actors.find(a => a.type === 'zombie'));
      const ys = G.board.cells.map(c => c.y * S), mid = (Math.min(...ys) + Math.max(...ys)) / 2;
      window.onShock = a => { const p = cellXY(a.cell), top = p.y < mid; firework2(p.x, p.y, top ? 60 : 120, top ? 0 : 45); }; // the bottom one bursts beside the baby
    });
    // the middle between the baby and the robot below it, unzoomed
    this.mid = await v.run(() => {
      const z = G.actors.find(a => a.type === 'zombie').el.getBoundingClientRect();
      const r = G.actors.filter(a => a.type === 'robot').map(a => a.el.getBoundingClientRect()).sort((a, b) => b.top - a.top)[0];
      return [(z.left + z.right + r.left + r.right) / 4, (z.top + z.bottom + r.top + r.bottom) / 4];
    });
    await words(v, 'Happy<br><b>New Year!</b>', 92);
    await v.run(() => document.getElementById('talk').classList.remove('hud-off')); // the big words hide it; the confetti lives there
    await new Promise(r => setTimeout(r, 400));
  },
  async play(v) {
    await v.at(100);
    await v.drag(this.draw, { ms: 200 });
    await v.until(() => G.solved, null, 6000);
    await v.run(() => { confetti(70); });
    await v.ui('zoom', 1.5, this.mid[0] + 10, this.mid[1] - 20, 216, 540, .25);
    const z = await v.until(() => window.__shocked.length > 0, null, 6000);
    v.mark('zap', z);
    await v.at(z + 500);
    await v.run(() => window.__horn.toot());
    return z + 1600;
  },
};
