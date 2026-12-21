// Sketch for video 12 idea C "10,000 steps" (New Year): Level 21, the patrolling robot's New Year's resolution. His
// bubble counts his steps as the fence goes up (one move = one step for him), the fence closes, ZAP, the count stops.
// Only for storyboard stills.   node tools/video/make.js sketch-ny-steps21
const { setup } = require('./_newyear');
const S = require('./_story');
module.exports = {
  level: 21, seconds: 20, cover: 1,
  async before(v) {
    await setup(v);
    await v.run(() => {
      const r = G.actors.find(a => a.type === 'robot');
      partyHat(r);
      window.__steps = 0; let cell = r.cell;
      const look = () => { if (r.cell !== cell) { cell = r.cell; window.__steps++; if (window.__count) VID.bubble('<b>' + window.__steps + '</b> / 10,000', 'robot', true); } requestAnimationFrame(look); };
      look();
    });
    await new Promise(r => setTimeout(r, 400));
  },
  async play(v) {
    await v.at(150);
    await v.ui('bubble', 'Resolution:<br><b>10,000</b> steps<br>a day.', 'robot', true);
    v.mark('resolution');
    await v.at(2400);
    await v.run(() => { window.__count = true; VID.bubble('<b>0</b> / 10,000', 'robot', true); });
    v.mark('moves');
    await S.playByHints(v, { gap: 560 });
    const solved = await v.until(() => G.solved, null, 8000);
    v.mark('solved', solved);
    await v.run(() => { window.__count = false; });
    const zap = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', zap);
    await v.ui('big', 'ZAP!', 300, 200);
    const burnt = await v.until(() => window.__burnt.length >= 1, null, 8000);
    v.mark('burnt', burnt);
    await v.ui('clearBig');
    const n = await v.run(() => window.__steps);
    console.log('[shot] steps:', n);
    await v.ui('bubble', '<b>' + n + '</b> / 10,000', 'robot', true);
    await v.at(burnt + 1500);
    await v.ui('bubble', '…starting<br>Monday.', 'robot', true);
    v.mark('monday');
    await v.at(burnt + 3300);
    await v.ui('bubble', null);
    await v.ui('label', 'What’s <b>YOUR</b><br>resolution<br>this year?');
    await v.ui('endCard', { over: true });
    v.mark('end');
    return burnt + 5500;
  },
};
