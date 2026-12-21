// Sketch for video 12 idea A "Countdown" (New Year): Level 10, the last 5 fence sides count down 5-4-3-2-1, the
// three robots (in party hats) get zapped and burst into fireworks, Dr. Brainstein: "Those were MY robots!"
// Only for storyboard stills.   node tools/video/make.js sketch-ny-countdown10
const { setup, preBuild } = require('./_newyear');
const GOLD = '#FFD23F';
module.exports = {
  level: 10, seconds: 14, cover: 1,
  async before(v) {
    await setup(v);
    this.draw = await preBuild(v, 5);
    await v.run(() => {
      G.actors.filter(a => a.type === 'robot').forEach(a => partyHat(a));
      window.onShock = a => { const p = cellXY(a.cell); firework(p.x, p.y); };
    });
    await new Promise(r => setTimeout(r, 400));
  },
  async play(v) {
    const num = n => v.ui('stamp', String(n), 216, 150, GOLD, 150);
    await v.at(200); await num(5); v.mark('n5');
    await v.at(900);
    v.mark('drag');
    await v.drag(this.draw, { ms: 650, seed: 10, pause: { 2: 250, 3: 250, 4: 250, 5: 250 }, onSide: i => { if (i < 5) num(5 - i); else v.ui('stamp', '1!', 216, 150, GOLD, 150); v.mark('side' + i); } });
    const solved = await v.until(() => G.solved, null, 8000);
    v.mark('solved', solved);
    await v.at(solved + 500);
    await v.ui('stamp', null);
    await v.ui('label', 'HAPPY<br>NEW YEAR!');
    const zap = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', zap);
    const burnt = await v.until(() => window.__burnt.length >= 3, null, 8000);
    v.mark('burnt', burnt);
    await v.at(burnt + 500);
    await v.ui('label', null);
    await v.run(() => docSay('Those were <b>MY</b> robots!'));
    v.mark('doc');
    await v.at(burnt + 3000);
    await v.run(() => docSay(null));
    await v.ui('label', 'Happy New Year!');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return burnt + 5000;
  },
};
