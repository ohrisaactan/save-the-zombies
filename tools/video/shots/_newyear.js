// Helpers for the New Year sketches (video 12 ideas, 21 Dec 2026): party hats in the Santa hat's outlined style,
// fireworks made of the game's own spark bursts, Dr. Brainstein's talk kept up after a win, the win screen kept away.
const quiet = require('./_quiet');

// the party hat: a striped cone with a pompom, outlined like the Santa hat (band at 0,0; about 46 wide)
const HAT = '<path d="M-17 0 L1 -40 L17 0 Z" fill="#5BB8FF" stroke="#4A1D3D" stroke-width="2.4" stroke-linejoin="round"/>' +
  '<path d="M-11.5 -12 L12 -12 M-6 -24 L6.5 -24" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M-17 0 L1 -40 L17 0 Z" fill="none" stroke="#4A1D3D" stroke-width="2.4" stroke-linejoin="round"/>' +
  '<rect x="-20" y="-3" width="40" height="7" rx="3.5" fill="#FF7FD0" stroke="#4A1D3D" stroke-width="2.2"/>' +
  '<circle cx="1" cy="-41" r="6" fill="#FFD23F" stroke="#4A1D3D" stroke-width="2.2"/>';

async function setup(v, o = {}) {
  await v.ui('warm'); await quiet(v);
  await v.run(({ HAT, keepAway }) => {
    // the win screen never opens; the moments the robots are shocked and burnt are kept
    const openWin = window.openOv; window.openOv = id => { if (id !== 'winOv') return openWin(id); window.openOv = openWin; G.loadToken++; window.__endAt = performance.now(); };
    window.__shocked = []; window.__burnt = [];
    G.actors.filter(a => a.type === 'robot').forEach(a => new MutationObserver(() => {
      if (a.el.classList.contains('shocked') && !a.__x) { a.__x = 1; window.__shocked.push(performance.now()); if (window.onShock) window.onShock(a); }
      if (a.el.classList.contains('burnt') && !a.__b) { a.__b = 1; window.__burnt.push(performance.now()); }
    }).observe(a.el, { attributes: true, attributeFilter: ['class'] }));
    document.body.classList.add('nohud');
    document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); });
    // a party hat on a character on the board (it moves and burns with it)
    window.partyHat = (a, rot = -10) => {
      const bob = a.el.querySelector('.bob'), bb = bob.getBBox(), NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g');
      a.__bodyBox = a.__bodyBox || bb; // the character's size without the hat (the party horn is placed by it)
      g.setAttribute('transform', 'translate(' + (bb.x + bb.width * .5) + ' ' + (bb.y + bb.height * .16) + ') rotate(' + rot + ') scale(' + (bb.width / 70) + ')');
      g.innerHTML = HAT; bob.appendChild(g);
    };
    // a party hat on an HTML picture (Dr. Brainstein): fx, fy where its band sits, w its width as a share of the picture
    window.partyHatOn = (el, fx, fy, w, rot = -12) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '-24 -50 48 58'); s.innerHTML = '<g transform="rotate(' + rot + ')">' + HAT + '</g>';
      s.style.cssText = 'position:fixed;z-index:30;pointer-events:none;overflow:visible';
      document.body.appendChild(s);
      const go = () => {
        if (!s.isConnected) return;
        const b = el.getBoundingClientRect(), W = b.width * w;
        s.style.width = W + 'px'; s.style.left = (b.left + b.width * fx - W / 2) + 'px'; s.style.top = (b.top + b.height * fy - W * 50 / 48) + 'px';
        s.style.opacity = b.width > 2 && getComputedStyle(el).opacity > .05 ? 1 : 0;
        requestAnimationFrame(go);
      };
      go(); return s;
    };
    // fireworks: the game's own spark bursts, in party colours, a few rings over (x, y) in board units
    window.firework = (x, y, loud) => {
      const C = [['#FF5252', '#FFD23F'], ['#5BD16B', '#5BB8FF'], ['#FF7FD0', '#ffffff']];
      C.forEach((c, i) => setTimeout(() => {
        const from = parts.length;
        burst(x + (i - 1) * 22, y - 40 - i * 22, c, 36, 'star');
        for (let k = from; k < parts.length; k++) { parts[k].s = 2.4; parts[k].vx *= 1.5; parts[k].vy *= 1.5; parts[k].g = 60; parts[k].max = 1.1; } // bigger, slower to fall: a firework
        if (loud) (i === 0 ? Sfx.boom : Sfx.pop)();
      }, i * 160));
    };
    // Dr. Brainstein's talk, as in the game, kept up after the win (the game hushes him then)
    const talk = document.getElementById('talk'), doc = document.getElementById('doc'), b = document.getElementById('bubble'), bt = document.getElementById('bubbleText');
    talk.classList.remove('hud-off');
    new MutationObserver(() => { if (window.__keepDoc) { if (!doc.classList.contains('show')) doc.classList.add('show'); if (!talk.classList.contains('talking')) talk.classList.add('talking'); if (!b.classList.contains('show')) b.classList.add('show'); } })
      .observe(talk, { attributes: true, subtree: true, attributeFilter: ['class'] });
    // html: what he says (null: he goes back down); typed: the words type out with his gibberish voice, as in the game
    window.docSay = (html, typed) => {
      window.__keepDoc = !!html;
      if (!html) { b.classList.remove('show'); talk.classList.remove('talking'); doc.classList.remove('show'); return; }
      bt.innerHTML = html; b.style.width = '300px'; b.style.fontSize = '24px'; b.style.fontWeight = '700'; b.style.lineHeight = '1.15';
      if (!doc.classList.contains('show') && typed) Sfx.whoosh();
      talk.classList.add('talking'); doc.classList.add('show'); b.classList.add('show');
      if (!window.__docHat) window.__docHat = window.partyHatOn(doc, .45, .14, .42);
      if (typed) { // every letter hidden, then shown one by one
        const letters = [], hide = n => { if (n.nodeType === 3) { const f = document.createDocumentFragment(); [...n.textContent].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.visibility = 'hidden'; f.appendChild(s); letters.push(s); }); n.replaceWith(f); } else [...n.childNodes].forEach(hide); };
        [...bt.childNodes].forEach(hide);
        letters.forEach((s, i) => setTimeout(() => { s.style.visibility = ''; if (i % 2 === 0 && s.textContent.trim()) Sfx.blab(34); }, 160 + i * 34));
      }
    };
  }, { HAT, keepAway: !!o.keepAway });
}

// the answer loop as corners, starting so that the last `last` sides are drawn on screen and the rest are set before
async function preBuild(v, last, pick) {
  const sol = await v.run(() => [...G.solSt].map((s, e) => (s === 1 ? e : -1)).filter(e => e >= 0));
  const fixed = await v.run(() => [...G.fixed]);
  const path = v.walk(sol, v.geo.edges[sol[0]][0]), n = path.length - 1, ring = path.slice(0, n);
  const edgeOf = new Map(v.geo.edges.map(([a, b], e) => [[a, b].sort((x, y) => x - y).join(), e]));
  const sideEdge = k => edgeOf.get([ring[k % n], ring[(k + 1) % n]].sort((x, y) => x - y).join());
  const s = pick ? pick(ring, n, sideEdge) : 0;
  const draw = Array.from({ length: last + 1 }, (_, j) => ring[(s + j) % n]);
  const drawn = new Set(Array.from({ length: last }, (_, j) => sideEdge(s + j)));
  const pre = sol.filter(e => !drawn.has(e) && !fixed.includes(e));
  await v.run(pre => { pre.forEach(e => { G.st[e] = 1; }); refresh(true); }, pre);
  return draw;
}

module.exports = { setup, preBuild };
