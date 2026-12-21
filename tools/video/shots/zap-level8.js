// "Why won't it zap?" on Level 8 (No Power Here). Make it with:  node tools/video/make.js zap-level8
// The tempting fence hugs both babies: babies in, robot out, fence closed... but the 2-bolt tile next to the robot
// only touches 1 fence, so the power stalls. Taking down the 2 sides by the empty tile on the right and wrapping
// 4 fences round that tile gives the bolt its second fence: ZAP.
//
// Level 8 tiles: 0 top baby, 1 empty (left), 2 lower baby, 3 empty (right), 4 crossed-out bolt, 5 robot,
// 6 two-bolt tile, 7 empty (bottom right). Corners: 0 top, 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left.
module.exports = {
  level: 8,
  seconds: 16, // replaced by the real length once the shot list has played
  cover: 2.1, // the cover picture: the fence nearly closed, title on screen

  async before(v) {
    await v.ui('warm');
    await v.ui('title', true); // on screen from the very first frame
    await new Promise(r => setTimeout(r, 700));
  },

  async play(v) {
    const wrong = v.fenceOf([0, 2]), right = v.fenceOf([0, 2, 3]);
    const takeDown = wrong.filter(e => !right.includes(e)), build = right.filter(e => !wrong.includes(e));
    const wrongPath = v.walk(wrong, v.corner(0, 0), v.corner(0, 1)); // from the top baby's top corner, clockwise
    const erasePath = v.walk(takeDown, v.corner(0, 2));
    const fixPath = v.walk(build, erasePath[erasePath.length - 1]);

    // 1. the tempting fence, in one stroke; a little stop before the last side
    await v.ui('titleOffOnMistake');
    await v.at(250);
    await v.drag(wrongPath, { ms: 160, seed: 11, pause: { 10: 260 }, onSide: i => { if (i === 6) v.ui('check', 'Robot outside'); } });
    const closed = await v.until(() => G.an.closed);
    await v.ui('check', 'Babies inside');
    await v.at(closed + 330); await v.ui('check', 'Fence closed');
    await v.ui('title', false); // fades away before the game's warning card drops in (about 0.6 s after closing)
    // 2. ...the power stalls (the game does that about 0.6 s after closing)
    await v.at(closed + 1900); await v.ui('clearList');
    await v.at(closed + 2000); await v.ui('caption', 'Can you see why?');
    // 3. zoom in on the 2-bolt tile; its one fence side glows
    const z = closed + 3050;
    await v.at(z);
    await v.ui('caption', null);
    await v.run(() => hideTip());
    const [bx, by] = v.xy(6), K = 1.8, tx = 216, ty = 330;
    const zp = ([x, y]) => [tx + (x - bx) * K, ty + (y - by) * K]; // where a point ends up in the zoom
    const side = v.geo.cells[2].verts.filter(i => v.geo.cells[6].verts.includes(i)).map(i => zp(v.geo.verts[i])); // lower baby | bolt tile
    await v.ui('zoom', K, bx, by, tx, ty, .55);
    await v.at(z + 560); await v.ui('ring', tx, ty, v.geo.tile * K * .64);
    await v.at(z + 620); await v.ui('caption', '<b>2 bolts</b> = needs 2 fences');
    await v.at(z + 1650); await v.ui('caption', 'It only has <b class=sp>1</b>!'); await v.ui('glow', side[0][0], side[0][1], side[1][0], side[1][1]);
    await v.at(z + 2750); await v.ui('ring', 0); await v.ui('glow'); await v.ui('caption', null); await v.ui('zoom', 1, 0, 0, 0, 0, .5);
    // 4. the fix: take down 2 sides, then wrap 4 round the empty tile on the right
    await v.at(z + 3250);
    await v.drag(erasePath, { ms: 240, seed: 5, press: 140 });
    await new Promise(r => setTimeout(r, 170));
    // the robot's zap gets a big ZAP!, at the very moment the game shocks it
    await v.run(() => {
      const r = G.actors.find(a => a.type === 'robot');
      new MutationObserver((m, ob) => {
        if (!r.el.classList.contains('shocked')) return;
        ob.disconnect();
        const b = r.el.getBoundingClientRect();
        VID.big('ZAP!', b.left + b.width / 2 + 10, b.bottom + 52); // under the robot, clear of the fence
        setTimeout(() => VID.clearBig(), 1150); // gone just before the end screen fades in
      }).observe(r.el, { attributes: true, attributeFilter: ['class'] });
      // 5. the end card comes when the game would show its win screen (with the game's own drop and victory
      // tune): the home screen instead, with where to play it
      const openWin = window.openOv;
      window.openOv = function (id) {
        if (id !== 'winOv') return openWin(id);
        window.openOv = openWin;
        G.loadToken++; // the win screen's star party stays away
        const home = document.getElementById('titleOv');
        home.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
        home.classList.add('open');
        VID.endCard();
        window.__endAt = performance.now();
      };
    });
    await v.drag(fixPath, { ms: 180, seed: 3, press: 110, onSide: i => { if (i === 1) v.ui('caption', 'Now it has <b class=sp>2</b>!'); } });
    const won = await v.until(() => G.solved);
    await v.at(won + 500); await v.ui('caption', null);
    const end = await v.until(() => window.__endAt);
    return end + 3100;
  },
};
