/* Save the Baby Zombies! — the video layer, put on top of the real game by tools/video/make.js.
 * Captions, the finger dot, zooms and the end card. Nothing here changes how the game plays: it only draws over
 * it (pointer-events: none) and moves the whole game picture (#app) for a zoom.
 * Positions are in CSS pixels of the 432 x 768 phone screen the video is recorded at (x 2.5 = 1080 x 1920).
 */
window.VID = (() => {
  const BOLT = 'M2.5,-8 L-5,1.5 L-0.5,1.5 L-2.5,8 L5,-1.5 L0.5,-1.5 Z'; // the game's own bolt
  const css = `
  #vid{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:var(--font);font-weight:700;color:#fff;overflow:hidden}
  #vid .t{position:absolute;left:0;right:0;text-align:center;line-height:1.02;letter-spacing:.2px;
    paint-order:stroke fill;-webkit-text-stroke:9px #241A45;text-shadow:0 5px 0 #241A45,0 9px 14px rgba(0,0,0,.35)}
  #vid .title{top:66px;font-size:47px}
  #vid .title .zap{color:#FFD23F;font-size:64px;display:inline-flex;align-items:center;gap:2px}
  #vid .title svg{width:44px;height:58px;margin-left:4px;overflow:visible;filter:drop-shadow(0 5px 0 #241A45)}
  #vid .pop{animation:vpop .42s cubic-bezier(.2,1.6,.4,1) both}
  #vid .out{animation:vout .16s ease-in both}
  #vid .cap.pop{animation-delay:.1s}
  #vid svg.glow{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  #vid svg.glow line{stroke:#FFD23F;stroke-linecap:round;animation:vglow .5s ease-in-out 4 alternate both}
  @keyframes vglow{from{opacity:.15}to{opacity:1}}
  #vid .end.blink{animation:vpop .42s cubic-bezier(.2,1.6,.4,1) both,vblink .8s steps(1,end) .6s 2}
  @keyframes vblink{0%{visibility:visible}55%{visibility:hidden}100%{visibility:visible}}
  @keyframes vpop{0%{opacity:0;transform:scale(.55) translateY(10px)}100%{opacity:1;transform:none}}
  @keyframes vout{to{opacity:0;transform:scale(.85) translateY(-6px)}}
  #vid .list{position:absolute;left:0;right:0;top:508px;display:flex;flex-direction:column;align-items:center;gap:7px}
  #vid .li{display:flex;align-items:center;gap:10px;font-size:27px;paint-order:stroke fill;-webkit-text-stroke:7px #241A45;text-shadow:0 4px 0 #241A45}
  #vid .li svg{width:30px;height:30px;flex:none;filter:drop-shadow(0 3px 0 #241A45)}
  #vid .cap{top:540px;font-size:33px;padding:0 22px}
  #vid .cap b{color:#FFD23F}
  #vid .cap b.sp{margin-right:.11em} /* before a "!": room so its dark outline never covers the yellow number */
  #vid .quick{animation:vout .07s ease-in both}
  #vid .cap.hi{top:118px}
  #vid .big{position:absolute;font-size:92px;color:#FFD23F;transform:translate(-50%,-50%) rotate(-7deg);paint-order:stroke fill;
    -webkit-text-stroke:12px #241A45;text-shadow:0 8px 0 #241A45,0 0 40px rgba(255,210,63,.6);animation:vbig .5s cubic-bezier(.2,1.8,.4,1) both}
  @keyframes vbig{0%{opacity:0;transform:translate(-50%,-50%) rotate(-7deg) scale(.3)}100%{opacity:1;transform:translate(-50%,-50%) rotate(-7deg) scale(1)}}
  #vid .dot{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.34);
    border:2.5px solid rgba(255,255,255,.75);box-shadow:0 2px 10px rgba(0,0,0,.25);opacity:0;transform:scale(1.5);transition:opacity .12s,transform .12s}
  #vid .dot.down{opacity:1;transform:scale(1)}
  #vid svg.ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  #vid svg.ring path{fill:none;stroke:#FF4B4B;stroke-width:6;stroke-linecap:round;filter:drop-shadow(0 3px 0 #241A45)}
  #vid .end{position:absolute;left:16px;right:44px;top:468px;padding:13px 8px 15px;border-radius:26px;background:rgba(36,26,69,.88);
    box-shadow:0 6px 0 rgba(0,0,0,.25);text-align:center}
  #vid .end .l1{font-size:34px;color:#fff;-webkit-text-stroke:0;text-shadow:none}
  #vid .end .l1 b{color:#FFD23F}
  #vid .end .l2{margin-top:5px;font-size:19.5px;font-weight:600;color:#D9D2F2;display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap}
  #vid .end .l2 svg{width:21px;height:21px;vertical-align:-3px}
  #vid .end .l2 i{width:5px;height:5px;border-radius:50%;background:#8C7FBF;display:inline-block}
  #vid .label{top:78px;font-size:40px;line-height:1.06;padding:0 14px}
  #vid .label b,#vid .ask b{color:#FFD23F}
  #vid .ask{top:590px;font-size:38px}
  #vid .bub{position:absolute;left:0;top:0;width:max-content;max-width:270px;background:#fff;color:#3A1D3D;font-size:28px;line-height:1.12;padding:12px 18px 13px;border-radius:24px;
    border:4px solid #241A45;box-shadow:0 5px 0 rgba(36,26,69,.5);text-align:center}
  #vid .bub b{color:#C2274B}
  #vid .bub i{position:absolute;left:var(--tail,50%);bottom:-14px;margin-left:-9px;width:18px;height:18px;background:#fff;border:solid #241A45;border-width:0 4px 4px 0;transform:rotate(45deg);border-radius:0 0 5px 0}
  #vid .hook{top:58px;line-height:1.04;-webkit-text-stroke:11px #241A45}
  #vid .hook b{color:#FFD23F}
  #vid .bub.bigb{font-size:40px;max-width:330px;padding:13px 24px 15px}
  #vid .white{position:absolute;inset:0;background:#fff}
  .nohud .hud-off{visibility:hidden!important}
  #vid .flake{position:absolute;border-radius:50%;background:#fff;animation:vsnow linear infinite}
  @keyframes vsnow{from{transform:translate(0,-20px)}to{transform:translate(var(--dx),790px)}}
  .xl .halo{opacity:0} .xl .bulb{opacity:.72}
  .xl.on .bulb{opacity:1} .xl.on .halo{animation:vtwink .9s ease-in-out infinite alternate} .xl.on:nth-child(even) .halo{animation-delay:-.9s}
  @keyframes vtwink{from{opacity:.25}to{opacity:.95}}
  #vid .scroll{position:absolute;left:40px;right:40px;top:470px;color:#3A1D3D;-webkit-text-stroke:0;text-shadow:none}
  #vid .scroll .roll{position:relative;z-index:1;height:22px;margin:0 -12px;border-radius:11px;background:#F2DDB0;border:4px solid #241A45;box-shadow:0 5px 0 rgba(36,26,69,.5)}
  #vid .scroll .roll::before,#vid .scroll .roll::after{content:"";position:absolute;top:2px;width:10px;height:10px;border-radius:50%;background:#C2274B;border:3px solid #241A45}
  #vid .scroll .roll::before{left:-9px} #vid .scroll .roll::after{right:-9px}
  #vid .scroll .paper{margin:-4px 0;background:#FFF6E2;border:solid #241A45;border-width:0 4px;overflow:hidden;max-height:0;transition:max-height .5s cubic-bezier(.3,0,.2,1)}
  #vid .scroll.open .paper{max-height:260px}
  #vid .scroll .in{padding:12px 16px 14px}
  #vid .scroll h3{margin:0;text-align:center;font-size:31px;line-height:1.05;color:#C2274B}
  #vid .scroll .sub{text-align:center;font-size:19px;font-weight:600;color:#8C7FBF;margin-top:2px}
  #vid .scroll .row{display:flex;align-items:center;gap:10px;font-size:23px;margin-top:9px}
  #vid .scroll .row svg{width:30px;height:30px;flex:none;filter:drop-shadow(0 3px 0 rgba(36,26,69,.45))}
  #vid .scroll .row span{color:#8C7FBF;font-weight:600;font-size:19px;margin-right:-3px}
  .vbadge{transform-box:fill-box;transform-origin:center;animation:vbadge .42s cubic-bezier(.2,1.8,.4,1) both}
  @keyframes vbadge{from{transform:scale(0) rotate(-30deg)}to{transform:none}}
  #app{transition:transform var(--zt,.55s) cubic-bezier(.45,0,.2,1);transform-origin:0 0}
  `;
  let root, dot;
  const $ = (h, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = h; root.appendChild(d); return d; };
  const gone = el => { if (!el) return; el.classList.remove('pop'); el.classList.add('out'); setTimeout(() => el.remove(), 200); };
  const tick = '<svg viewBox="-16 -16 32 32"><circle r="14" fill="#5BD16B" stroke="#241A45" stroke-width="3"/><path d="M-6.5 0.5 L-2 5 L7 -5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const cross = '<svg viewBox="-16 -16 32 32"><circle r="14" fill="#FF4B4B" stroke="#241A45" stroke-width="3"/><path d="M-5 -5 L5 5 M5 -5 L-5 5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/></svg>';
  const boltSvg = `<svg viewBox="-6 -9 12 18"><path d="${BOLT}" fill="#FFD23F" stroke="#241A45" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const icons = {
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="#D9D2F2" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18h3"/></svg>',
    pc: '<svg viewBox="0 0 24 24" fill="none" stroke="#D9D2F2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/></svg>',
  };
  // S_: the game's board scale (set by the shot helper; otherwise the game's own S, read from the page). A wrong scale puts
  // the Christmas bulbs off the fence, as happened in a sketch on 21 Dec 2026.
  const S = {}, S_ = () => window.__S || (() => { try { return (0, eval)('S'); } catch (e) { return 40; } })();
  return {
    init() {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      root = document.createElement('div'); root.id = 'vid'; document.body.appendChild(root);
      dot = $('', 'dot');
      // the finger: a soft dot wherever the screen is touched, like a phone's "show taps"
      const at = e => { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; };
      addEventListener('pointerdown', e => { at(e); dot.classList.add('down'); }, true);
      addEventListener('pointermove', e => at(e), true);
      addEventListener('pointerup', () => dot.classList.remove('down'), true);
      addEventListener('pointercancel', () => dot.classList.remove('down'), true);
    },
    // draw every kind of caption once, nearly invisible, before the video starts: the first time the browser
    // draws text with these outlines and shadows it is slow, and that would show as a stutter in the video
    warm() {
      const w = $(`<div class="t title">Why won't it<br><span class="zap">ZAP?${boltSvg}</span></div><div class="list"><div class="li">${tick}<span>Robot outside</span></div></div>
        <div class="t cap">Can you see <b>why</b>?</div><div class="big" style="left:200px;top:300px">ZAP!</div>
        <svg class="ring"><path d="M100 100 L200 200"/></svg><svg class="glow"><line x1="0" y1="0" x2="50" y2="50" stroke-width="22" style="filter:blur(7px)"/></svg>
        <div class="end"><div class="l1">Play <b>FREE</b> on itch.io</div><div class="l2">${icons.phone}Phone <i></i> ${icons.pc}PC</div></div>`, '');
      w.style.opacity = '.01';
      return new Promise(r => setTimeout(() => { w.remove(); r(); }, 600));
    },
    title(on, html) { // html: another title than video 01's
      if (!on) { gone(S.title); S.title = null; return; }
      S.title = $(html || `Why won't it<br><span class="zap">ZAP?${boltSvg}</span>`, 't title pop');
    },
    // the first line of a video that opens in the middle of the action (null: gone): bigger than the others, no pop-in,
    // and the level name and buttons are hidden while it is up
    hook(html, size = 52) {
      document.querySelectorAll('#col > *').forEach(x => { if (!x.contains(document.getElementById('board'))) x.classList.add('hud-off'); });
      document.body.classList.toggle('nohud', !!html);
      if (S.hook) S.hook.remove(); S.hook = null;
      if (html) { S.hook = $(html, 't hook'); S.hook.style.fontSize = size + 'px'; }
    },
    // a quick white flash, to cut from the opening to the start of the story
    white(ms = 240) { const w = $('', 'white'); w.animate([{ opacity: .95 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => w.remove(), ms + 60); },
    check(text, bad) { // bad: a red cross instead of the green tick
      if (!S.list) S.list = $('', 'list');
      const li = document.createElement('div'); li.className = 'li pop'; li.innerHTML = (bad ? cross : tick) + '<span>' + text + '</span>'; S.list.appendChild(li);
    },
    clearList() { gone(S.list); S.list = null; },
    caption(html, hi) {
      gone(S.cap); S.cap = null;
      if (html) S.cap = $(html, 't cap pop' + (hi ? ' hi' : ''));
    },
    // the big line at the top, swapped for the next one (null: gone)
    label(html) {
      if (S.label) S.label.remove(); S.label = null;
      if (html) S.label = $(html, 't label pop');
    },
    // what a character says: a white speech bubble that stays over it, also while it walks (null: gone)
    bubble(html, type = 'robot', big) { // type: 'robot' / 'zombie', or any element on the page (Dr. Brainstein)
      if (S.bub) S.bub.remove(); S.bub = null;
      if (!html) return;
      const b = S.bub = $('<span>' + html + '</span><i></i>', 'bub' + (big ? ' bigb' : '')), w = b.offsetWidth, h = b.offsetHeight;
      const follow = () => {
        if (S.bub !== b) return;
        const a = (type instanceof Element ? type : G.actors.find(x => x.type === type).el).getBoundingClientRect(), x = a.left + a.width / 2;
        const left = Math.max(14, Math.min(432 - 14 - w, x - w / 2));
        b.style.left = left + 'px'; b.style.top = (a.top - h - 20) + 'px';
        b.style.setProperty('--tail', Math.max(26, Math.min(w - 34, x - left - 4)) + 'px');
        requestAnimationFrame(follow);
      };
      follow();
      b.animate([{ opacity: 0, transform: 'scale(.6) translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    },
    // Christmas: a coloured bulb on every built fence side (dim until the fence has power), a Santa hat on every baby, slow snow
    christmas(again, noLights) { // again: after the board was loaded a second time (the snow is already falling); noLights: hats and snow only
      const C = ['#FF5252', '#FFD23F', '#5BD16B', '#5BB8FF', '#FF7FD0'], NS = 'http://www.w3.org/2000/svg';
      const mk = (n, at, p) => { const x = document.createElementNS(NS, n); for (const k in at) x.setAttribute(k, at[k]); p.appendChild(x); return x; };
      const g = document.createElementNS(NS, 'g'); G.layers.gActors.parentNode.insertBefore(g, G.layers.gActors);
      const defs = mk('defs', {}, g); C.forEach((c, i) => { const r = mk('radialGradient', { id: 'xh' + i }, defs); mk('stop', { offset: '.25', 'stop-color': c, 'stop-opacity': .95 }, r); mk('stop', { offset: '1', 'stop-color': c, 'stop-opacity': 0 }, r); });
      const have = new Map(); let n = 0;
      const sync = () => {
        for (const e of G.board.edges) {
          const on = G.st[e.i] === 1;
          if (on && !have.has(e.i)) {
            const A = G.board.verts[e.a], B = G.board.verts[e.b];
            have.set(e.i, [.27, .73].map(k => {
              const x = (A.x + (B.x - A.x) * k) * S_(), y = (A.y + (B.y - A.y) * k) * S_(), c = n++ % C.length, b = mk('g', { class: 'xl' }, g);
              mk('circle', { cx: x, cy: y, r: 17, fill: 'url(#xh' + c + ')', class: 'halo' }, b);
              mk('circle', { cx: x, cy: y, r: 6.6, fill: C[c], stroke: '#241A45', 'stroke-width': 2, class: 'bulb' }, b);
              mk('circle', { cx: x - 2, cy: y - 2.2, r: 1.7, fill: '#fff', opacity: .85 }, b);
              return b;
            }));
          } else if (!on && have.has(e.i)) { have.get(e.i).forEach(b => b.remove()); have.delete(e.i); }
        }
        if (g.isConnected && !document.getElementById('winOv').classList.contains('open')) requestAnimationFrame(sync);
      };
      if (!noLights) sync();
      VID.lightsOn = () => have.forEach(bs => bs.forEach(b => b.classList.add('on')));
      G.actors.filter(a => a.type === 'zombie').forEach(a => {
        const bob = a.el.querySelector('.bob'), bb = bob.getBBox(), h = mk('g', { transform: 'translate(' + (bb.x + bb.width * .47) + ' ' + (bb.y + bb.height * .2) + ') rotate(-8) scale(' + (bb.width / 62) + ')' }, bob);
        mk('path', { d: 'M-19 0 C-16 -20 -2 -30 10 -26 C22 -22 27 -10 27 -3 C21 -10 17 -11 15 -9 C18 -5 19 -3 19 1 Z', fill: '#E8343F', stroke: '#4A1D3D', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, h);
        mk('rect', { x: -23, y: -4, width: 45, height: 10, rx: 5, fill: '#fff', stroke: '#4A1D3D', 'stroke-width': 2.2 }, h);
        mk('circle', { cx: 27, cy: 0, r: 5.6, fill: '#fff', stroke: '#4A1D3D', 'stroke-width': 2.2 }, h);
      });
      if (again) return;
      let r = 11; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 26; i++) { const d = $('', 'flake'), z = 3 + rnd() * 4; d.style.cssText = 'left:' + (rnd() * 432).toFixed(0) + 'px;top:0;width:' + z + 'px;height:' + z + 'px;opacity:' + (.25 + rnd() * .4).toFixed(2) + ';--dx:' + (rnd() * 70 - 35).toFixed(0) + 'px;animation-duration:' + (9 + rnd() * 8).toFixed(1) + 's;animation-delay:-' + (rnd() * 17).toFixed(1) + 's'; }
    },
    // Santa's list: a paper scroll (title, small line under it) that unrolls downward; rows are added with scrollRow (null: gone)
    scroll(title, sub) {
      if (!title) { gone(S.scroll); S.scroll = null; return; }
      const s = S.scroll = $(`<div class="roll"></div><div class="paper"><div class="in"><h3>${title}</h3>${sub ? '<div class="sub">' + sub + '</div>' : ''}</div></div><div class="roll"></div>`, 'scroll');
      s.animate([{ opacity: 0, transform: 'translateY(-14px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      setTimeout(() => s.classList.add('open'), 120);
    },
    scrollRow(html, bad) { // bad: the red cross instead of the green tick
      if (!S.scroll) return;
      const r = document.createElement('div'); r.className = 'row'; r.innerHTML = (bad ? cross : tick) + '<div>' + html + '</div>';
      S.scroll.querySelector('.in').appendChild(r);
      r.animate([{ opacity: 0, transform: 'scale(.6) translateX(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    },
    // a green tick (or a red cross) that pops onto a character on the board, beside its head, and moves with it
    badge(i, bad) {
      const a = G.actors[i], bob = a.el.querySelector('.bob') || a.el, bb = bob.getBBox(), k = bb.width / 52;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('transform', 'translate(' + (bb.x + bb.width * .88) + ' ' + (bb.y + bb.height * .22) + ') scale(' + k + ')');
      g.innerHTML = '<g class="vbadge">' + (bad ? cross : tick).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
      a.el.appendChild(g); // beside the face, not in it: the burnt filter on the face would turn the badge black
    },
    // the fence as a ribbon: the Santa hat's red with a white stripe down the middle and a gold glow (video only)
    ribbon() {
      const st = document.createElement('style');
      st.textContent = '#board .fcore.on{stroke:#E8343F}#board.won .fcore.on,.won #board .fcore.on{stroke:#F2404B}#board .fglow.on{stroke:#FF4D58}#board .fmid.on{stroke:#fff;opacity:.95!important}';
      document.head.appendChild(st);
    },
    // a ribbon bow, in the Santa hat's style, that pops onto the board at board point (x, y) (in board units); null: gone
    bow(x, y) {
      document.querySelectorAll('.vbow').forEach(b => b.remove());
      if (x == null) return;
      const NS = 'http://www.w3.org/2000/svg', k = S_() / 40, g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'vbow'); g.setAttribute('transform', 'translate(' + x * S_() + ' ' + y * S_() + ') scale(' + k + ')');
      const o = 'fill="#E8343F" stroke="#4A1D3D" stroke-width="2.4" stroke-linejoin="round"';
      g.innerHTML = '<g class="vbadge">' +
        '<path d="M-3 4 L-13 24 L-7 22 L-4 27 L1 6 Z" ' + o + '/><path d="M3 4 L13 24 L7 22 L4 27 L-1 6 Z" ' + o + '/>' + // the tails
        '<path d="M-3 0 C-14 -16 -28 -12 -27 -2 C-26 8 -12 8 -3 3 Z" ' + o + '/><path d="M3 0 C14 -16 28 -12 27 -2 C26 8 12 8 3 3 Z" ' + o + '/>' + // the loops
        '<path d="M-20 -4 C-15 -8 -10 -6 -7 -2" fill="none" stroke="#FF8C93" stroke-width="2.2" stroke-linecap="round"/><path d="M20 -4 C15 -8 10 -6 7 -2" fill="none" stroke="#FF8C93" stroke-width="2.2" stroke-linecap="round"/>' + // shine
        '<rect x="-6" y="-5" width="12" height="11" rx="4" ' + o + '/></g>'; // the knot
      G.layers.gActors.parentNode.appendChild(g);
    },
    // zoom the whole game picture so the point (x, y) lands at (tx, ty), scaled by k
    zoom(k, x, y, tx, ty, secs) {
      const app = document.getElementById('app');
      app.style.setProperty('--zt', (secs || .55) + 's');
      app.style.transform = k === 1 ? 'translate(0px,0px) scale(1)' : `translate(${tx - x * k}px,${ty - y * k}px) scale(${k})`;
    },
    // a quick hand-drawn red circle around (x, y)
    ring(x, y, r) {
      if (!r) { gone(S.ring); S.ring = null; return; }
      const n = 40, pts = [];
      for (let i = 0; i <= n + 6; i++) { // a little over one turn, slightly wobbly, like a marker
        const a = -2.1 + i / n * Math.PI * 2, rr = r * (1 + .06 * Math.sin(i * .9) + i / n * .07);
        pts.push((x + Math.cos(a) * rr * 1.08).toFixed(1) + ' ' + (y + Math.sin(a) * rr * .92).toFixed(1));
      }
      const d = 'M' + pts.join(' L');
      const w = document.createElement('div'); w.innerHTML = `<svg class="ring"><path d="${d}"/></svg>`; root.appendChild(w);
      const p = w.querySelector('path'), len = p.getTotalLength();
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      S.ring = w;
    },
    // a glowing yellow line along one fence side (x1, y1)-(x2, y2), pulsing a few times
    glow(x1, y1, x2, y2) {
      if (x1 == null) { gone(S.glow); S.glow = null; return; }
      const w = document.createElement('div');
      w.innerHTML = `<svg class="glow"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="22" style="filter:blur(7px)"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="7"/></svg>`;
      root.appendChild(w); S.glow = w;
    },
    // the game's own wrong-fence card: the title makes way for it the moment it shows
    titleOffOnMistake() {
      const tip = document.getElementById('tip');
      new MutationObserver((m, ob) => { if (tip.classList.contains('mistake')) { ob.disconnect(); if (S.title) { S.title.classList.remove('pop'); S.title.classList.add('quick'); setTimeout(() => S.title && S.title.remove(), 80); } } }).observe(tip, { attributes: true, attributeFilter: ['class'] });
    },
    big(text, x, y) { const b = $(text, 'big'); b.style.left = x + 'px'; b.style.top = y + 'px'; S.big = b; },
    clearBig() { gone(S.big); S.big = null; },
    // a stamp in the style of the big ZAP!, in another colour (NICE! in green, NAUGHTY! in red); null: gone
    stamp(text, x, y, color, size = 70) {
      gone(S.stamp); S.stamp = null;
      if (!text) return;
      const b = S.stamp = $(text, 'big'); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.fontSize = size + 'px';
      b.style.color = color; b.style.textShadow = '0 8px 0 #241A45,0 0 34px ' + color + '99';
    },
    // the end card: the game's own home screen with where to play it
    endCard(opt = {}) { // opt.center: centred box (the default leaves room on the right); opt.blink: the box blinks fully off and on twice, then stays
      (opt.over ? ['cap'] : ['cap', 'list', 'title', 'label', 'big', 'ring', 'glow']).forEach(k => { gone(S[k]); S[k] = null; });
      const end = $(`<div class="l1">Play <b>FREE</b> on itch.io</div>
        <div class="l2">${icons.phone}Phone <i></i> ${icons.pc}PC <i></i> No download</div>`, 'end pop');
      if (opt.ask) { $(opt.ask, 't ask pop'); const st = document.createElement('style'); st.textContent = '#titleOv #playGo{visibility:hidden}'; document.head.appendChild(st); } // a question to the viewer under the box, where the home screen's Play button would be
      if (opt.over) { end.style.top = '508px'; end.style.right = '16px'; end.querySelector('.l2').style.fontSize = '25px'; end.querySelector('.l1').innerHTML = '<span style="font-size:29px">Save the Baby Zombies</span>'; end.querySelector('.l2').innerHTML = '<span>Play <b style="color:#FFD23F">FREE</b> on itch.io</span> <i></i> ' + icons.phone + icons.pc; } // over the board instead of the home screen: the game's name too
      if (opt.center) end.style.right = '16px';
      if (opt.blink) end.classList.add('blink');
      S.end = end;
    },
  };
})();
VID.init();
