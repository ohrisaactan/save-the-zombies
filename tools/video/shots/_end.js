// The ending shared by the "I got it wrong" videos: a big ZAP! at the very moment the game shocks the robot, then the
// home screen with where to play it instead of the game's win screen (with the game's own drop and victory tune).
// Call zapThenHome before the last stroke; the video ends a few seconds after window.__endAt.
module.exports = {
  // at: [x, y] on screen for the ZAP! (default: under the robot)
  // card: options for the end card (see VID.endCard)
  zapThenHome: (v, at, card) => v.run(([at, card]) => {
    const r = G.actors.find(a => a.type === 'robot');
    new MutationObserver((m, ob) => {
      if (!r.el.classList.contains('shocked')) return;
      ob.disconnect();
      const b = r.el.getBoundingClientRect(), p = at || [b.left + b.width / 2 + 10, b.bottom + 52];
      VID.big('ZAP!', p[0], p[1]);
      setTimeout(() => VID.clearBig(), 1150); // gone just before the end screen fades in
    }).observe(r.el, { attributes: true, attributeFilter: ['class'] });
    const openWin = window.openOv;
    window.openOv = function (id) {
      if (id !== 'winOv') return openWin(id);
      window.openOv = openWin;
      G.loadToken++; // the win screen's star party stays away
      const home = document.getElementById('titleOv');
      home.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      home.classList.add('open');
      VID.endCard(card || {});
      window.__endAt = performance.now();
    };
  }, [at, card]),
};
