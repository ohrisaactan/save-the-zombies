// Story video, shot 11: the end card. The game's home screen (logo and characters) with where to play it.
//   node tools/video/make.js story-end
const S = require('./_story');
module.exports = {
  level: 1, noMusic: true, seconds: 9, cover: 2,
  async before(v) {
    await v.ui('warm');
    await v.run(() => { clearHint(); G.loadToken++; document.getElementById('titleOv').classList.add('open'); });
    await S.sleep(600);
  },
  async play(v) {
    await v.at(250);
    v.mark('card');
    await v.ui('endCard', { center: true, blink: true });
    return 9000; // long enough for the last line (the playtest call)
  },
};
