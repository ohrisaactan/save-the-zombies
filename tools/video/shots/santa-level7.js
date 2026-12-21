// Video 08 "Santa Dr. Brainstein" (Christmas Day, Level 7: one baby, one robot). Part 1, the level: Dr. Brainstein in a
// Santa hat zooms up (the game's own talk): "HO HO HO! I've got a present for you!" The Christmas lights go round the
// baby. His robot goes for it, he swoops in behind it: ZAP, both burnt. "How did you know it was ME?" Part 2, the home page as a
// Christmas card: the baby in a Santa hat, the doctor and the robots burnt and smoking, the itch.io box at the bottom.
// A still moment, then the baby looks round and runs off, the robots chase it (off to the left and towards
// the camera), the doctor: "Come back!!" and after them
// Ends on the empty hill: "We wish you a Merry Christmas!" Hats, lights, snow, smoke on the card and the chase are video-only.
//   node tools/video/make.js santa-level7
const quiet = require('./_quiet');
const BURNT = 'brightness(.48) saturate(.2) contrast(1.15)'; // burnt, but not too dark (designer, 21 Dec): the card
const BURNT_DOC = 'brightness(.36) saturate(.2) contrast(1.15)'; // him in the level close-up: a bit darker
const DOCX = 72; // he rests this far right of the game's spot, clear of his robot
const wait = ms => new Promise(r => setTimeout(r, ms));
// the level part, a little zoomed in: the board and him (at the bottom) both fill more of the picture
const PLAY_ZOOM = [1.25, 226, 456, 216, 405];
// a finger drag while the picture is zoomed (VID.zoom k, x, y → tx, ty): the corners are aimed where they show on screen
const zoomedDrag = async (v, [k, x, y, tx, ty], corners, o) => {
  const verts = v.geo.verts;
  v.geo.verts = verts.map(([px, py]) => [px * k + tx - x * k, py * k + ty - y * k]);
  try { await v.drag(corners, o); } finally { v.geo.verts = verts; }
};
const solution = async v => {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const left = sol.flatMap(e => v.geo.edges[e]).sort((a, b) => v.geo.verts[a][0] - v.geo.verts[b][0] || v.geo.verts[a][1] - v.geo.verts[b][1])[0];
  return v.walk(sol, left);
};
// in the page: the helpers this video needs (hat on a picture, smoke, Dr. Brainstein's talk, robot shock watch)
const install = v => v.run(DOCX => {
  const st = document.createElement('style');
  st.textContent = '.vsmoke{position:fixed;z-index:29;border-radius:50%;background:#8B8B95;pointer-events:none;animation:vsmoke 1.1s ease-out forwards}' +
    '@keyframes vsmoke{0%{opacity:.75;transform:translateY(0) scale(.6)}100%{opacity:0;transform:translateY(-34px) scale(1.7)}}' +
    '.vshake{animation:zapShake .09s linear infinite!important}';
  document.head.appendChild(st);
  // a Santa hat (the one the babies wear in the videos) on a picture: fx, fy where its band sits (0-1 of the picture),
  // w its width as a share of the picture's width
  window.hatOn = (el, fx, fy, w, rot = -8) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '-26 -32 60 42');
    s.innerHTML = '<g transform="rotate(' + rot + ')"><path d="M-19 0 C-16 -20 -2 -30 10 -26 C22 -22 27 -10 27 -3 C21 -10 17 -11 15 -9 C18 -5 19 -3 19 1 Z" fill="#E8343F" stroke="#4A1D3D" stroke-width="2.2" stroke-linejoin="round"/><rect x="-23" y="-4" width="45" height="10" rx="5" fill="#fff" stroke="#4A1D3D" stroke-width="2.2"/><circle cx="27" cy="0" r="5.6" fill="#fff" stroke="#4A1D3D" stroke-width="2.2"/></g>';
    s.style.cssText = 'position:fixed;z-index:30;pointer-events:none;overflow:visible';
    document.body.appendChild(s);
    const go = () => {
      if (!s.isConnected) return;
      const b = el.getBoundingClientRect(), W = b.width * w;
      s.style.width = W + 'px'; s.style.left = (b.left + b.width * fx - W * 26 / 60) + 'px'; s.style.top = (b.top + b.height * fy - W * 32 / 60) + 'px';
      s.style.filter = s.black ? 'brightness(0)' : el.style.filter || ''; // burnt with its wearer (black: burnt right through)
      requestAnimationFrame(go);
    };
    go(); return s;
  };
  // a present (video-only, in the hats' style: outlined, flat colours) held beside a picture: fx, fy its middle, w its width
  window.presentOn = (el, fx, fy, w) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), o = 'stroke="#4A1D3D" stroke-width="2.4" stroke-linejoin="round"';
    s.setAttribute('viewBox', '-30 -32 60 62');
    s.innerHTML = '<rect x="-23" y="-6" width="46" height="33" rx="4" fill="#3FBF5A" ' + o + '/><rect x="-26" y="-14" width="52" height="11" rx="3" fill="#5BD16B" ' + o + '/>' +
      '<rect x="-5" y="-14" width="10" height="41" fill="#E8343F" ' + o + '/>' +
      '<path d="M-1 -14 C-10 -30 -25 -26 -20 -17 C-16 -11 -8 -12 -1 -14 Z" fill="#E8343F" ' + o + '/><path d="M1 -14 C10 -30 25 -26 20 -17 C16 -11 8 -12 1 -14 Z" fill="#E8343F" ' + o + '/>' +
      '<circle cx="0" cy="-14" r="4.5" fill="#E8343F" ' + o + '/><path d="M-17 2 L-17 20" stroke="#8BE59A" stroke-width="3" stroke-linecap="round"/>';
    s.style.cssText = 'position:fixed;z-index:30;pointer-events:none;overflow:visible';
    document.body.appendChild(s);
    const go = () => {
      if (!s.isConnected) return;
      const b = el.getBoundingClientRect(), W = b.width * w;
      s.style.width = W + 'px'; s.style.left = (b.left + b.width * fx - W / 2) + 'px'; s.style.top = (b.top + b.height * fy - W * 32 / 60) + 'px';
      s.style.filter = s.black ? 'brightness(0)' : el.style.filter || '';
      requestAnimationFrame(go);
    };
    go(); return s;
  };
  // his Santa suit (video-only, in the hats' style): a red coat with white fur over his lab coat and a fake beard on an
  // elastic, drawn over his picture (its own 500 x 607 grid). ash() burns it: grey, then it falls off in bits
  window.costumeOn = el => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), o = 'stroke="#4A1D3D" stroke-width="8" stroke-linejoin="round"';
    s.setAttribute('viewBox', '0 0 500 607');
    s.innerHTML =
      '<g class="suit"><path d="M116 424 C120 382 132 352 164 336 L328 336 C354 348 366 378 370 424 Z" fill="#E8343F" ' + o + '/>' +
      '<rect x="226" y="336" width="30" height="88" fill="#fff" ' + o + '/><rect x="108" y="402" width="270" height="26" rx="13" fill="#fff" ' + o + '/>' +
      '<path d="M150 360 C160 352 170 350 182 352" fill="none" stroke="#FF8C93" stroke-width="7" stroke-linecap="round"/></g>' +
      '<g class="beard"><path d="M298 300 L322 262" stroke="#4A1D3D" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M124 292 C116 330 134 368 162 388 C176 404 196 400 208 414 C222 402 240 410 254 394 C280 382 300 350 300 298 C276 316 246 320 214 318 C178 320 148 310 124 292 Z" fill="#fff" ' + o + '/>' +
      '<path d="M160 334 C172 344 184 346 196 342 M222 350 C234 360 248 358 258 348 M190 374 C198 382 210 384 220 378" fill="none" stroke="#D9D2EA" stroke-width="6" stroke-linecap="round"/></g>';
    s.style.cssText = 'position:fixed;z-index:29;pointer-events:none;overflow:visible';
    document.body.appendChild(s);
    let follow = true, ash = false;
    const go = () => {
      if (!s.isConnected || !follow) return;
      const b = el.getBoundingClientRect();
      s.style.left = b.left + 'px'; s.style.top = b.top + 'px'; s.style.width = b.width + 'px'; s.style.height = b.height + 'px';
      s.style.filter = ash ? 'brightness(0)' : el.style.filter && el.style.filter.includes('bzapf') ? 'brightness(1.6)' : ''; // flashes with him; light grey ash
      requestAnimationFrame(go);
    };
    go();
    s.ash = () => { // burnt: black at once, then gone in a moment
      ash = true;
      s.animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 650, fill: 'forwards' });
      setTimeout(() => s.remove(), 700);
    };
    return s;
  };
  // grey smoke puffs rising off a picture (like the game's off a burnt robot) at fx, fy, for ms
  window.smokeOn = (el, fx, fy, ms = 1e9) => {
    const end = performance.now() + ms;
    const one = () => {
      if (!el.isConnected || performance.now() > end) return;
      const b = el.getBoundingClientRect(), d = document.createElement('div'), z = 9 + Math.random() * 6;
      d.className = 'vsmoke'; d.style.cssText = `width:${z}px;height:${z}px;left:${b.left + b.width * fx + (Math.random() - .5) * 14}px;top:${b.top + b.height * fy}px`;
      document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
      setTimeout(one, 260 + Math.random() * 120);
    };
    one();
  };
  // Dr. Brainstein's talk, as in the game: he zooms up, the bubble opens, the words type out with his gibberish voice
  const talk = document.getElementById('talk'), doc = document.getElementById('doc'), b = document.getElementById('bubble'), bt = document.getElementById('bubbleText');
  talk.classList.remove('hud-off');
  new MutationObserver(() => { if (window.__keepDoc) { if (!doc.classList.contains('show')) doc.classList.add('show'); if (!talk.classList.contains('talking')) talk.classList.add('talking'); } })
    .observe(talk, { attributes: true, subtree: true, attributeFilter: ['class'] });
  window.docUp = () => { doc.style.translate = DOCX + 'px -62px'; b.style.translate = '0 -62px'; talk.classList.add('talking'); doc.classList.add('show'); Sfx.whoosh(); };
  window.docSay = (parts, per = 34) => { // parts: [text, bold?] pieces
    bt.innerHTML = ''; b.style.width = '300px'; b.style.fontSize = '24px'; b.style.fontWeight = '700'; b.style.lineHeight = '1.15';
    const letters = [];
    parts.forEach(([text, bold]) => { const w = bold ? bt.appendChild(document.createElement('b')) : bt; [...text].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.visibility = 'hidden'; w.appendChild(s); letters.push(s); }); });
    b.classList.add('show');
    letters.forEach((s, i) => setTimeout(() => { s.style.visibility = ''; if (i % 2 === 0 && s.textContent.trim()) Sfx.blab(per); }, 160 + i * per));
  };
  window.docQuiet = () => b.classList.remove('show');
  // the robot's shock and burn, as times
  const a = G.actors.find(x => x.type === 'robot');
  window.__shocked = 0; window.__burnt = 0;
  new MutationObserver(() => {
    if (a.el.classList.contains('shocked') && !window.__shocked) window.__shocked = performance.now();
    if (a.el.classList.contains('burnt') && !window.__burnt) window.__burnt = performance.now();
  }).observe(a.el, { attributes: true, attributeFilter: ['class'] });
}, DOCX);

module.exports = {
  level: 7,
  seconds: 18, // replaced by the real length once the shot list has played
  cover: 9,

  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    await v.run(() => {
      document.body.classList.add('nohud'); document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); });
      const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
    });
    await install(v);
    // draw the new looks once, unseen (the first drawing is slow and would stutter): the zap and burnt looks on him,
    // the hat, a big bubble, smoke
    await v.run(() => {
      const doc = document.getElementById('doc'); window.docUp(); window.__docHat = window.hatOn(doc, .43, .15, .46); window.__docPresent = window.presentOn(doc, .86, .58, .3); window.__costume = window.costumeOn(doc);
      VID.bubble('x', doc, true); document.querySelector('#vid .bub').style.opacity = '.01';
      window.smokeOn(doc, .45, .1, 500);
    });
    for (const fl of ['url(#bzapf)', 'url(#bburnt)', 'url(#bzapf)', 'url(#bburnt)', '']) { await v.run(f => { document.getElementById('doc').style.filter = f; }, fl); await wait(200); }
    await v.run(() => { VID.bubble(null); document.getElementById('talk').classList.remove('talking'); document.getElementById('doc').classList.remove('show'); });
    this.path = await solution(v);
    this.fenceY = await v.run(DX => { // the lowest point of the answer fence above him
      const bd = document.getElementById('board'), m = bd.getScreenCTM(), S_ = window.__S || 40; let y = 0;
      G.solSt.forEach((s, e) => { if (s !== 1) return; const E = G.board.edges[e]; [E.a, E.b].forEach(i => { const pt = bd.createSVGPoint(); pt.x = G.board.verts[i].x * S_; pt.y = G.board.verts[i].y * S_; const q = pt.matrixTransform(m); if (Math.abs(q.x - (216 + DX)) < 70) y = Math.max(y, q.y); }); });
      return y;
    }, DOCX);
    await v.ui('zoom', ...PLAY_ZOOM, .001);
    await wait(800); // he is back down out of sight: the first frame is the plain level, zoomed
  },

  async play(v) {
    // ---- Part 1: the level
    await v.at(300);
    await v.run(() => { window.docUp(); window.__keepDoc = true; });
    await v.at(560);
    await v.run(() => { window.__docTop = document.getElementById('doc').getBoundingClientRect().top; });
    await v.run(() => window.docSay([['HO HO HO! I’ve got a '], ['present', true], [' for you!']]));
    v.mark('hohoho');
    await v.at(2900);
    await v.run(() => window.docQuiet());
    await v.at(3100);
    v.mark('drag');
    await zoomedDrag(v, PLAY_ZOOM, this.path, { ms: 140, seed: 7, pause: { 3: 150 } });
    const solved = await v.until(() => G.solved);
    v.mark('solved', solved);
    await v.ui('lightsOn');
    // as his robot goes for the baby he reaches up too, just to the fence: zapped the moment he touches it
    await v.at(solved + 1000);
    await v.run(([fy, DX]) => {
      const doc = document.getElementById('doc'), d = doc.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(document.getElementById('app')).transform), k = m.a;
      const top = m.inverse().transformPoint(new DOMPoint(0, window.__docTop)).y, dy = fy - (top + d.height / k * .1); // from where he rests, unzoomed
      doc.style.transition = 'translate .26s cubic-bezier(.5,0,.8,.6)'; doc.style.translate = DX + 'px ' + (dy - 62).toFixed(0) + 'px';
      setTimeout(() => {
        doc.classList.add('vshake'); Sfx.zap();
        for (let i = 0; i < 6; i++) setTimeout(() => { doc.style.filter = i % 2 ? '' : 'url(#bzapf)'; }, i * 95);
        window.__docZap = performance.now();
      }, 260);
    }, [this.fenceY, DOCX]);
    const shock = await v.until(() => window.__shocked, null, 6000);
    v.mark('zap', shock);
    await v.run(() => { const r = G.actors.find(x => x.type === 'robot').el.getBoundingClientRect(); VID.big('ZAP!', 108, Math.min(560, r.bottom + 64)); });
    const burnt = await v.until(() => window.__burnt, null, 6000);
    v.mark('burnt', burnt);
    await v.run(B => {
      const doc = document.getElementById('doc'); doc.classList.remove('vshake'); doc.style.filter = B; window.__costume.ash(); [window.__docHat, window.__docPresent].forEach(h => { h.black = true; h.animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 650, fill: 'forwards' }); setTimeout(() => h.remove(), 700); }); // the hat and the present burn too
      window.smokeOn(doc, .45, .12);
    }, BURNT_DOC);
    // close on him, burnt
    await v.at(burnt + 350);
    await v.run(() => document.querySelectorAll('#vid .big').forEach(b => b.remove()));
    const dc = await v.run(() => { // his middle, unzoomed
      const b = document.getElementById('doc').getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(document.getElementById('app')).transform).inverse();
      const q = m.transformPoint(new DOMPoint(b.left + b.width / 2, b.top + b.height * .4)); return [q.x, q.y];
    });
    await v.ui('zoom', 1.6, dc[0], dc[1], 216, 520, .3);
    await v.at(burnt + 800);
    await v.run(() => VID.bubble('How did you know<br>it was <b>ME</b>?', document.getElementById('doc')));
    v.mark('hoho');

    // ---- Part 2: the Christmas card (the home page)
    await v.at(burnt + 2500);
    await v.run(B => {
      VID.bubble(null); VID.zoom(1, 0, 0, 0, 0, .001);
      document.querySelectorAll('svg[viewBox="-26 -32 60 42"],svg[viewBox="-30 -32 60 62"]').forEach(h => h.remove()); // his hat and present from the level
      document.getElementById('talk').classList.remove('talking'); document.getElementById('doc').classList.remove('show');
      window.openOv('titleOv');
      document.querySelector('#titleOv .home-menu').style.visibility = 'hidden';
      document.getElementById('resetGo').style.visibility = 'hidden';
      const cast = document.querySelector('.home-cast'), hd = cast.querySelector('.hd img'), hz = cast.querySelector('.hz');
      window.hatOn(hz, .5, .1, .55); // the baby's hat (his burnt off in the level)
      hd.style.filter = B; window.smokeOn(hd, .42, .12);
      cast.querySelectorAll('.hr').forEach(r => { r.querySelector('img').style.filter = B; r.querySelector('.alarm').style.display = 'none'; window.smokeOn(r, .5, .05); });
      VID.endCard(); document.querySelector('#vid .end').style.top = '600px'; // the itch.io box at the bottom, all through the card
    }, BURNT);
    const card = await v.until(() => true); // the video's clock (the page's performance.now counts from page load)
    v.mark('card', card);
    // hold still… then the baby looks left, right, and runs
    const hz = '.home-cast .hz';
    await v.at(card + 2100);
    await v.run(s => { document.querySelector(s).style.scale = '-1 1'; }, hz);
    await v.at(card + 2400);
    await v.run(s => { document.querySelector(s).style.scale = '1 1'; }, hz);
    await v.at(card + 2700);
    await v.run(s => {
      const z = document.querySelector(s); document.querySelector('.hs-z').style.visibility = 'hidden';
      z.style.transition = 'translate .6s cubic-bezier(.45,0,.85,.55), scale .6s cubic-bezier(.45,0,.85,.55)'; z.style.translate = '-380px 100px'; z.style.scale = '1.6 1.6'; Sfx.giggle();
    }, hz);
    v.mark('run');
    // the robots chase it: off to the left and a little towards the camera (down and bigger)
    await v.at(card + 3000);
    await v.run(() => {
      document.querySelectorAll('.hs').forEach(x => { x.style.visibility = 'hidden'; });
      [...document.querySelectorAll('.home-cast .hr')].forEach((r, i) => setTimeout(() => {
        r.style.transition = 'translate .6s cubic-bezier(.45,0,.85,.55), scale .6s cubic-bezier(.45,0,.85,.55)'; r.style.translate = '-480px 120px'; r.style.scale = '1.9';
        if (i === 0) Sfx.whoosh();
      }, i * 110));
    });
    // the doctor
    await v.at(card + 3450);
    await v.run(() => VID.bubble('Come <b>back</b>!!', document.querySelector('.home-cast .hd img'), true));
    v.mark('wait');
    await v.at(card + 4150);
    await v.run(() => {
      const hd = document.querySelector('.home-cast .hd');
      hd.style.transition = 'translate .6s cubic-bezier(.45,0,.85,.55), scale .6s cubic-bezier(.45,0,.85,.55)'; hd.style.translate = '-480px 190px'; hd.style.scale = '1.9'; Sfx.whoosh();
      setTimeout(() => VID.bubble(null), 250);
    });
    // they've all gone: the card's words, in the middle
    await v.at(card + 5000);
    await v.run(() => { VID.label('We wish you a<br><b>Merry Christmas</b>!'); const l = document.querySelector('#vid .label'); l.style.top = '300px'; l.style.fontSize = '46px'; Sfx.chime && Sfx.chime(); });
    v.mark('end');
    return card + 5000 + 2800;
  },
};
