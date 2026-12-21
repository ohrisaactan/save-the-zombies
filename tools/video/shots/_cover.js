// Cover pictures: a very short clip of one big moment, for picking one frame. The words sit lower than in the videos,
// because profile pages show only the middle of the picture (3:4: about 96 px of the 768 are cut off at the top and bottom).
const quiet = require('./_quiet'), { winning, crying, pageTime } = require('./_hook');
const words = async (v, html, size) => { await v.ui('hook', html, size); await v.run(() => { document.querySelector('#vid .hook').style.top = '108px'; }); };
const loop = async (v, first) => { // the solved fence, as corners; first: start corner
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  return v.walk(sol, first ?? v.geo.edges[sol[0]][0]);
};
module.exports = {
  words, loop,
  // the robot gets to the baby: tiles: the wrong fence; baby: its tile; at: [zoom, dx, dy, y on screen]
  cry: (level, tiles, baby, html, size, [k, dx, dy, y]) => ({
    level, seconds: 1.2, cover: .6,
    async before(v) {
      await v.ui('warm'); await quiet(v);
      const off = await crying(v, v.walk(v.fenceOf(tiles), v.corner(0, 0), v.corner(0, 1)));
      const [x, y0] = v.xy(baby);
      await words(v, html, size); await v.ui('zoom', k, x + dx, y0 + dy, 216, y, .001);
      await pageTime(v, off + 20);
    },
    async play() { return 1200; },
  }),
  // the robot gets zapped. extra(v): more to draw when he is burnt
  zap: (level, html, size, [k, dx, dy, y], { before, burnt } = {}) => ({
    level, seconds: 2, cover: 1,
    async before(v) {
      await v.ui('warm'); await quiet(v); if (before) await before(v);
      const { shockAt, hit: [x, y0] } = await winning(v, await loop(v));
      if (before) await v.ui('lightsOn');
      await words(v, html, size); await v.ui('zoom', k, x + dx, y0 + dy, 216, y, .001);
      await pageTime(v, shockAt - 150);
    },
    async play(v) {
      await v.until(() => G.actors.some(a => a.el.classList.contains('shocked')));
      await v.ui('big', 'ZAP!', 216, 638);
      const b = await v.until(() => G.actors.some(a => a.el.classList.contains('burnt')));
      if (burnt) { await v.ui('clearBig'); await burnt(v); }
      return b + 1000;
    },
  }),
};
