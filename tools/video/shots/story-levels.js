// Story video v3: the game's own Levels screen, all 30 levels played (stars on them) and the bonus star level open.
//   node tools/video/make.js story-levels
const S = require('./_story');
module.exports = {
  level: 1, noMusic: true, seconds: 6, cover: 2,
  async before(v) {
    await v.ui('warm');
    await v.run(() => {
      clearHint(); G.loadToken++;
      const list = campaign(), stars = [3, 2, 3, 3, 1, 3, 2, 3, 3, 2, 3, 1, 3, 2, 3, 3, 2, 3, 3, 2, 1, 3, 3, 2, 3, 2, 3, 1, 2, 3];
      list.forEach((L, i) => { if (!L.bonus) progress[L.id] = { done: true, stars: stars[i % stars.length] }; });
      unlockAll = true; // only in this recording: nothing is saved
      document.getElementById('titleOv').classList.add('open');
    });
    await S.sleep(400);
  },
  async play(v) {
    await v.at(200);
    await v.run(() => { renderLevelList(); openOv('levelsOv'); });
    v.mark('open');
    await v.at(900);
    v.mark('scroll');
    // a slow scroll to the bottom of the list, where the star (bonus) level is
    await v.run(() => { const el = [document.querySelector('#levelsOv .inner'), document.getElementById('levelsOv'), document.getElementById('levelList')].find(e => e && e.scrollHeight > e.clientHeight + 4);
      if (!el) return; const to = el.scrollHeight - el.clientHeight, t0 = performance.now(), D = 1800;
      const step = now => { const u = Math.min(1, (now - t0) / D), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; el.scrollTop = to * e; if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
    return 6000;
  },
};
