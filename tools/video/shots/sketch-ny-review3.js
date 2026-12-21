// Sketch for video 12 idea B "Dr. Brainstein's 2026" (New Year): the ending on Level 3, after a fast run of every zap
// from videos 01-11 (those stills come from the finished videos). The counter at the top goes up once more in 2027.
// Only for storyboard stills.   node tools/video/make.js sketch-ny-review3
const { setup, preBuild } = require('./_newyear');
const N = 18; // robots zapped in videos 01-11: a rough count, to be counted properly if this idea is made
module.exports = {
  level: 3, seconds: 14, cover: 1,
  async before(v) {
    await setup(v);
    this.draw = await preBuild(v, 4);
    await v.run(() => G.actors.filter(a => a.type === 'robot').forEach(a => partyHat(a)));
    await new Promise(r => setTimeout(r, 400));
  },
  async play(v) {
    await v.at(150);
    await v.ui('label', 'Robots zapped: <b>' + N + '</b>');
    await v.run(() => docSay('2027 is <b>MY</b> year! Mwahaha!'));
    v.mark('doc');
    await v.at(2600);
    await v.run(() => docSay(null));
    v.mark('drag');
    await v.drag(this.draw, { ms: 300, seed: 3 });
    const solved = await v.until(() => G.solved, null, 8000);
    v.mark('solved', solved);
    const zap = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', zap);
    await v.ui('label', 'Robots zapped: <b>' + (N + 1) + '</b>');
    await v.ui('big', 'ZAP!', 300, 260);
    const burnt = await v.until(() => window.__burnt.length >= 1, null, 8000);
    v.mark('burnt', burnt);
    await v.ui('clearBig');
    await v.at(burnt + 400);
    await v.run(() => docSay('…it’s been <b>ONE</b> second.'));
    v.mark('second');
    await v.at(burnt + 2800);
    await v.run(() => docSay(null));
    await v.ui('label', 'Happy New Year!');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return burnt + 4800;
  },
};
