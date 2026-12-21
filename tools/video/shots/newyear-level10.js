// Video 12 "Countdown" (New Year's Day, Level 10: 1 baby, 3 robots, everyone in party hats). Most of the fence is up
// before it starts (set, not as moves). The finger draws the last 5 sides while the countdown runs 5-4-3-2-1, one
// number per side. The fence closes on midnight: HAPPY NEW YEAR! under the board, confetti, the baby toots its party
// horn. Each robot that touches the fence shoots up as a firework (a whistling rocket, a round burst of glowing
// streaks, a crackle). Dr. Brainstein in a party hat, ANGRY (red anger vein, steam, shaking): "Those were MY ROBOTS!"
// Ends: Happy 2027! + itch.io, more fireworks, the confetti still falling.
// v2 (designer, 21 Dec: "not New Year enough", "cooler fireworks", "make him angry", "ROBOTS in capitals").
// Hats, horn, confetti, fireworks, vein and words are video-only.   node tools/video/make.js newyear-level10
const { setup, preBuild } = require('./_newyear');
const fx = require('./_newyear-fx');
const GOLD = '#FFD23F';
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = {
  level: 10,
  seconds: 14, // replaced by the real length once the shot list has played
  cover: 6,

  async before(v) {
    await setup(v); await fx(v); if (process.env.NOCONF) await v.run(() => { window.__noConf = true; });
    this.draw = await preBuild(v, 5);
    await v.run(() => {
      G.actors.forEach(a => partyHat(a, a.type === 'zombie' ? 8 : -10));
      // 3 more baby zombies (video-only copies, party hats on) fill the other hexes inside the answer fence: a party
      // (designer, 21 Dec). Inside = the cells you can't reach from the edge of the board without crossing the fence.
      {
        const B = G.board, out = new Set(), todo = [];
        B.edges.forEach((e, i) => { if (e.boundary && G.solSt[i] !== 1 && !out.has(e.c0)) { out.add(e.c0); todo.push(e.c0); } });
        while (todo.length) { const c = todo.pop(); B.cells[c].edges.forEach(i => { const e = B.edges[i]; if (G.solSt[i] === 1 || e.boundary) return; const o = e.c0 === c ? e.c1 : e.c0; if (!out.has(o)) { out.add(o); todo.push(o); } }); }
        const taken = new Set(G.actors.map(x => x.cell)), z = G.actors.find(x => x.type === 'zombie');
        const free = B.cells.filter(c => !out.has(c.i) && !taken.has(c.i)).map(c => c.i);
        window.__party = free.map((c, k) => {
          const p = cellXY(c), tr = `translate(${p.x.toFixed(1)} ${(p.y - 2).toFixed(1)})` + (k % 2 ? '' : ' scale(-1 1)');
          if (z.shadowEl) { const s = z.shadowEl.cloneNode(true); s.setAttribute('transform', tr); z.shadowEl.parentNode.insertBefore(s, z.shadowEl); }
          const g = z.el.cloneNode(true); g.removeAttribute('id'); g.setAttribute('transform', tr); z.el.parentNode.insertBefore(g, z.el);
          g.querySelectorAll('.bob').forEach(b => b.style.animationDelay = (-0.3 * (k + 1)) + 's'); // not bobbing in step
          return g;
        });
        window.__partyCells = free;
      }
      window.__horn = partyHorn(G.actors.find(a => a.type === 'zombie'));
      // every fence side that changes from here on, for the check after the drawing
      window.__edgeLog = []; let was = [...G.st];
      const look = () => { G.st.forEach((x, e) => { if (x !== was[e]) window.__edgeLog.push([e, x, G.solSt[e]]); }); was = [...G.st]; requestAnimationFrame(look); };
      look();
    });
    // draw every new look once (the first drawing is slow and would stutter the video): a number, the big label,
    // his bubble, his anger, the horn, a firework, the zap and burnt looks on the robots
    await v.run(G0 => {
      VID.stamp('5', 216, 92, G0, 116); VID.label('HAPPY<br>NEW YEAR!');
      document.querySelectorAll('#vid .big,#vid .label').forEach(b => { b.style.opacity = '.01'; });
      const z = cellXY(G.actors.find(a => a.type === 'zombie').cell);
      firework2(z.x, z.y + 2000, 100, 0, true); // far below the board: drawn, not seen
      window.__horn.toot();
    }, GOLD);
    for (const f of ['url(#bzapf)', 'url(#bburnt)', 'url(#bzapf)', 'url(#bburnt)', '']) {
      await v.run(f => G.actors.filter(a => a.type === 'robot').forEach(a => a.el.querySelector('.bob').setAttribute('filter', f)), f);
      await wait(180);
    }
    await v.run(() => { docSay('x'); document.getElementById('bubble').style.opacity = '.01'; window.__calm = angryOn(); });
    await wait(600);
    await v.run(() => { window.__calm(); docSay(null); document.getElementById('bubble').style.opacity = ''; VID.stamp(null); VID.label(null); });
    // the board's corners (board units), for where the fireworks go
    this.box = await v.run(() => { const xs = G.board.cells.map(c => c.x * S), ys = G.board.cells.map(c => c.y * S); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
    // each robot that gets shocked shoots up as a firework, and the picture gives a quick bump
    await v.run(([x0, y0, x1, y1]) => {
      const cx = (x0 + x1) / 2;
      window.onShock = a => {
        const p = cellXY(a.cell), top = p.y < (y0 + y1) / 2;
        firework2(p.x, p.y, top ? 115 : 235, (cx - p.x) * (top ? .3 : 0));
        setTimeout(() => { const r = a.el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top; VID.zoom(1.06, x, y, x, y, .05); setTimeout(() => VID.zoom(1, 0, 0, 0, 0, .12), 50); }, 420); // with the bang, over before he turns burnt (620 ms after the shock)
      };
    }, this.box);
    await v.ui('zoom', 1.06, 216, 300, 216, 300, .06); await wait(150); await v.ui('zoom', 1, 0, 0, 0, 0, .25); // the bump, once
    await v.run(() => { confetti(3).remove(); Sfx.boom(); Sfx.pop(); fxWhistle(); }); // the confetti canvas and the bang sounds, once
    await wait(1800); // the warm-up firework is over before the first frame
    await v.ui('stamp', '5', 216, 92, GOLD, 116); // the 5 is already up on the first frame
    await wait(700);
  },

  async play(v) {
    // the countdown rides on the game's own fence sound: each side placed (click + spark) changes the number in that
    // same moment, 5 -> 4 -> 3 -> 2 -> 1, and the 5th side is midnight (designer, 21 Dec: no offset)
    await v.run(G0 => {
      const fence = Sfx.fence; let n = 0;
      Sfx.fence = (...a) => {
        const r = fence.apply(Sfx, a); n++;
        document.querySelectorAll('#vid .big').forEach(b => b.remove());
        if (n < 5) VID.stamp(String(5 - n), 216, 92, G0, 116);
        else if (n === 5) {
          VID.label('HAPPY<br><b>NEW YEAR!</b>'); const l = document.querySelector('#vid .label'); l.style.top = '590px'; l.style.fontSize = '50px';
          Sfx.chime(); if (!window.__noConf) confetti(70); window.__horn.toot(); window.__midnight = performance.now();
        }
        return r;
      };
    }, GOLD);
    await v.at(150);
    console.log('[shot] party babies in cells', JSON.stringify(await v.run(() => window.__partyCells)));
    v.mark('drag');
    await v.drag(this.draw, {
      ms: 520, seed: 10, press: 120, pause: { 2: 170, 3: 170, 4: 170, 5: 170 },
    });
    const solved = await v.until(() => G.solved, null, 8000);
    v.mark('solved', solved);
    const wrong = await v.run(() => window.__edgeLog.filter(([e, x, sol]) => x === 1 && sol !== 1));
    console.log('[shot] fence sides drawn:', await v.run(() => window.__edgeLog.length), '| wrong sides:', JSON.stringify(wrong));
    // midnight: the words under the board (the sky above it is for the fireworks), confetti, the horn
    // (midnight itself happened on the 5th fence sound, above)
    v.mark('midnight');
    // the zaps, as fireworks
    const zap = await v.until(() => window.__shocked.length > 0, null, 8000);
    v.mark('zap', zap);
    const burnt = await v.until(() => window.__burnt.length >= 3, null, 8000);
    v.mark('burnt', burnt);
    console.log('[shot] shocked at (ms after the first):', JSON.stringify(await v.run(() => window.__shocked.map(t => Math.round(t - window.__shocked[0])))));
    // Dr. Brainstein, a little cross (not furious: designer, 21 Dec): only the anger vein
    await v.at(burnt + 500);
    await v.ui('label', null);
    await v.run(() => { docSay('Oh no! <b>MY ROBOTS!!</b>', true); setTimeout(() => { window.__calm = angryOn({ mild: true }); }, 250); });
    v.mark('doc');
    await v.at(burnt + 3200);
    await v.run(() => { window.__calm(); docSay(null); });
    // the end card: the board dims; the baby zombie from the home page, full body, big in the middle (party hat on);
    // "Happy 2027!" at the top over its head, "Play FREE on itch.io" at the bottom; fireworks and confetti over it all
    await v.at(burnt + 3400);
    await v.run(() => {
      const dim = document.createElement('div');
      dim.style.cssText = 'position:fixed;inset:0;z-index:24;background:#0D252E;opacity:0;pointer-events:none;transition:opacity .25s';
      document.body.appendChild(dim); requestAnimationFrame(() => { dim.style.opacity = '.82'; });
      fwOnScreen(26);
      const cv = document.querySelector('#talk canvas'); if (cv) { cv.style.position = 'fixed'; cv.style.zIndex = '27'; document.body.appendChild(cv); } // the confetti comes out in front
      const z = document.createElement('img'); z.src = document.querySelector('.home-cast .hz').src; z.className = 'vbigz';
      const st = document.createElement('style');
      st.textContent = '.vbigz{position:fixed;left:50%;top:236px;height:330px;width:auto;z-index:28;pointer-events:none;transform-origin:50% 100%;translate:-50% 0;animation:vbigz .5s cubic-bezier(.2,1.6,.4,1) both,vwad 1s ease-in-out .5s infinite alternate}' +
        '@keyframes vbigz{0%{scale:.3;opacity:0}100%{scale:1;opacity:1}}@keyframes vwad{from{rotate:-3deg}to{rotate:3deg}}';
      document.head.appendChild(st); document.body.appendChild(z);
      z.onload = () => {}; // the picture is already loaded on the page (same file)
      setTimeout(() => partyHatOn(z, .5, .1, .36, -8), 30);
      Sfx.whoosh();
    });
    await v.ui('endCard', { center: true }); // (it clears the words at the top, so they come after it)
    await v.run(() => { document.querySelector('#vid .end').style.top = '592px'; });
    await v.ui('label', 'Happy <b>2027</b>!');
    await v.run(() => { const l = document.querySelector('#vid .label'); l.style.top = '58px'; l.style.fontSize = '62px'; });
    await v.run(() => {
      [[90, 300, 0], [342, 280, 380], [216, 230, 760], [60, 250, 1150]].forEach(([x, y, t]) => setTimeout(() => firework2(x, 800, 800 - y, 0), t)); // from below the screen, bursting round the zombie
    });
    v.mark('end');
    return burnt + 3400 + 3200;
  },
};
