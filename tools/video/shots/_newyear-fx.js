// More New Year for video 12 (designer, 21 Dec 2026: "not New Year enough", "make the fireworks cooler", "make him
// angry"): real fireworks (a rocket that whistles up, a round burst of glowing streaks, a flash, a crackle of
// twinkles), confetti from the top of the screen, a party horn for the baby, and an angry Dr. Brainstein (a red
// cartoon anger vein on his head, steam puffs, shaking). All video-only, drawn in the game's outlined style.
module.exports = v => v.run(() => {
  const NS = 'http://www.w3.org/2000/svg', mk = (n, at, p) => { const x = document.createElementNS(NS, n); for (const k in at) x.setAttribute(k, at[k]); if (p) p.appendChild(x); return x; };
  const st = document.createElement('style');
  st.textContent =
    '.vconf{position:fixed;will-change:transform;top:-20px;z-index:25;pointer-events:none;border-radius:2px;animation:vconf linear infinite}' +
    '@keyframes vconf{0%{transform:translate(0,0) rotate(0deg) scaleY(1)}25%{transform:translate(calc(var(--dx)*.25),205px) rotate(calc(var(--r)*.25)) scaleY(-1)}50%{transform:translate(calc(var(--dx)*.5),410px) rotate(calc(var(--r)*.5)) scaleY(1)}75%{transform:translate(calc(var(--dx)*.75),615px) rotate(calc(var(--r)*.75)) scaleY(-1)}100%{transform:translate(var(--dx),820px) rotate(var(--r)) scaleY(1)}}' +
    '.vsteam{position:fixed;will-change:transform,opacity;z-index:31;border-radius:50%;background:#fff;border:2.5px solid #4A1D3D;pointer-events:none;animation:vsteam .9s ease-out forwards}' +
    '@keyframes vsteam{0%{opacity:1;transform:translate(0,0) scale(.5)}60%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-52px) scale(1.5)}}' +
    '@keyframes vangry{0%,100%{rotate:0deg;translate:0 0}25%{rotate:-2.5deg;translate:-3px 0}75%{rotate:2.5deg;translate:3px 0}}' +
    '#doc.vangry{animation:vangry .13s linear infinite;will-change:transform,rotate,translate}' + // rotate and translate: apart from the game's own transform
    '.vvein{position:fixed;will-change:transform;z-index:32;pointer-events:none;overflow:visible;animation:vvein .32s ease-in-out infinite alternate}' +
    '@keyframes vvein{from{transform:scale(.85)}to{transform:scale(1.2)}}';
  document.head.appendChild(st);

  // ---- sounds, made the way the game makes its own (they go to the speakers, so the recorder copies them)
  const ac = () => Sfx.context();
  // lp: a soft low-pass (Hz) to take the buzz off; the volume fades in and out gently (no clicks)
  const beep = (type, f0, f1, dur, vol, at = 0, lp) => {
    const c = ac(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
    let out = o;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); out = f; }
    out.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .05);
  };
  // the rocket going up: a soft rising whistle (v2's was high and sharp)
  window.fxWhistle = () => beep('triangle', 620, 1350, .42, .022);
  // the party horn: a short reedy "brrp-brrrp", buzz rounded off
  window.fxToot = () => { beep('sawtooth', 392, 380, .15, .03, 0, 1400); beep('sawtooth', 392, 415, .3, .03, .19, 1400); };

  // ---- fireworks: drawn on the board (they zoom with it), on top of everything; or, once fwOnScreen() is called,
  // in a layer over the whole screen in screen pixels (for the end card, over the dimmed board)
  let screenLayer = null;
  window.fwOnScreen = z => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 432 768');
    s.style.cssText = `position:fixed;left:0;top:0;width:432px;height:768px;z-index:${z};pointer-events:none;overflow:visible`;
    document.body.appendChild(s); screenLayer = mk('g', {}, s);
  };
  const layer = () => { if (screenLayer) return screenLayer; let g = document.getElementById('vfw'); if (!g) { g = mk('g', { id: 'vfw' }); G.layers.gFx.parentNode.appendChild(g); } return g; };
  const PAL = [['#FFD23F', '#FF5252'], ['#5BB8FF', '#ffffff'], ['#FF7FD0', '#FFD23F'], ['#5BD16B', '#ffffff'], ['#FF5252', '#5BB8FF']];
  let pal = 0;
  const live = [];
  let last = 0;
  const tick = now => {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    for (let i = live.length - 1; i >= 0; i--) { const p = live[i]; p.t += dt; if (p.step(dt) === false) { p.done(); live.splice(i, 1); } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // one firework: a rocket from (x, y) up to (x + dx, y - h), then the burst. quiet: no sound (for the warm-up)
  window.firework2 = (x, y, h = 150, dx = 0, quiet) => {
    const g = layer(), [c1, c2] = PAL[pal++ % PAL.length], tx = x + dx, ty = y - h;
    // (no whistle as it goes up: the designer didn't like it, 21 Dec; only the bang)
    const trail = mk('line', { stroke: '#FFE9A8', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .8 }, g), head = mk('circle', { r: 3.4, fill: '#fff' }, g);
    const up = .42;
    live.push({ t: 0, step(dt) {
      const u = Math.min(1, this.t / up), e = 1 - Math.pow(1 - u, 2.2), px = x + (tx - x) * e, py = y + (ty - y) * e;
      const u0 = Math.max(0, (this.t - .1) / up), e0 = 1 - Math.pow(1 - u0, 2.2);
      head.setAttribute('cx', px); head.setAttribute('cy', py);
      trail.setAttribute('x1', x + (tx - x) * e0); trail.setAttribute('y1', y + (ty - y) * e0); trail.setAttribute('x2', px); trail.setAttribute('y2', py);
      if (u >= 1) { boom(tx, ty, c1, c2, quiet); return false; }
    }, done() { trail.remove(); head.remove(); } });
  };
  const boom = (x, y, c1, c2, quiet) => {
    const g = layer();
    if (!quiet) { Sfx.boom(); setTimeout(() => Sfx.pop(), 520); }
    // the flash
    const fl = mk('circle', { cx: x, cy: y, r: 6, fill: '#fff' }, g);
    live.push({ t: 0, step() { const u = this.t / .22; fl.setAttribute('r', 6 + u * 34); fl.setAttribute('opacity', Math.max(0, .9 - u)); if (u >= 1) return false; }, done() { fl.remove(); } });
    // two rings of streaks: the outer one in the first colour, a smaller inner one in the second
    [[24, 300, c1, 3.6], [12, 165, c2, 3]].forEach(([n, sp, col, w]) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + Math.random() * .08, s = sp * (.92 + Math.random() * .16);
        const core = mk('line', { stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
        const p = { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, max: 1.25 + Math.random() * .25, twinkled: false };
        live.push({ t: 0, step(dt) {
          const k = Math.pow(.05, dt); p.vx *= k; p.vy = p.vy * k + 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; // air slows it, then it droops
          const tl = .07 + Math.min(.06, this.t * .2), f = Math.max(0, 1 - Math.pow(this.t / p.max, 2.2));
          core.setAttribute('x1', p.x - p.vx * tl); core.setAttribute('y1', p.y - p.vy * tl); core.setAttribute('x2', p.x); core.setAttribute('y2', p.y);
          core.setAttribute('opacity', f);
          if (!p.twinkled && this.t > p.max * .62 && Math.random() < .5) { p.twinkled = true; twinkle(p.x, p.y); }
          if (this.t >= p.max) return false;
        }, done() { core.remove(); } });
      }
    });
  };
  // a crackle: a tiny white star that blinks a few times
  const twinkle = (x, y) => {
    const s = mk('path', { d: 'M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1z', fill: '#fff', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, layer());
    live.push({ t: 0, step() { s.setAttribute('opacity', Math.floor(this.t / .06) % 2 ? .2 : 1); if (this.t > .45) return false; }, done() { s.remove(); } });
  };

  // ---- confetti: paper bits in the party colours, falling and flipping over the whole screen from now on
  // (one canvas for all of them: 50 separate moving pieces made the recorder drop frames)
  window.confetti = (n = 70) => {
    const C = ['#FF5252', '#FFD23F', '#5BD16B', '#5BB8FF', '#FF7FD0', '#ffffff'], W = 432, H = 768, dpr = devicePixelRatio || 1;
    const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:1;pointer-events:none`;
    const talk = document.getElementById('talk'); talk.insertBefore(cv, talk.firstChild); // over the board, under his bubble and him (and the video words)
    const cx = cv.getContext('2d'), R = Math.random;
    const bit = (i, first) => ({ x: R() * W, y: first ? -20 - R() * 260 : -20, vy: 120 + R() * 90, sway: 20 + R() * 30, ph: R() * 6.3, sp: 2 + R() * 3,
      rot: R() * 6.3, vr: (R() - .5) * 6, flip: R() * 6.3, vf: 6 + R() * 8, w: 6 + R() * 5, c: C[i % C.length] });
    const bits = Array.from({ length: n }, (_, i) => bit(i, true));
    let last = 0;
    const go = now => {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      bits.forEach((b, i) => {
        b.y += b.vy * dt; b.ph += b.sp * dt; b.rot += b.vr * dt; b.flip += b.vf * dt;
        if (b.y > H + 20) bits[i] = bit(i);
        cx.save(); cx.translate(b.x + Math.sin(b.ph) * b.sway, b.y); cx.rotate(b.rot); cx.scale(1, Math.cos(b.flip));
        cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.w * .8, b.w, b.w * 1.6); cx.restore();
      });
      if (cv.isConnected) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
    return cv;
  };

  // ---- the baby's party horn: a striped paper tongue that rolls out from its mouth with a toot, then rolls back
  window.partyHorn = a => {
    const bob = a.el.querySelector('.bob'), bb = a.__bodyBox || bob.getBBox(), k = bb.width / 60; // without the party hat, so the mouthpiece is at the mouth (designer, 21 Dec: it was on the nose)
    // while he blows it, his open mouth is closed over with his own skin green, so his lips are round the horn (designer,
    // 21 Dec). It stops short of his right eye; the green is the skin right round the mouth. The patch is drawn in the face picture's pixels (zombie_face.webp is 400 x 399) and laid over the picture
    const face = bob.querySelector('image.face'), fx = +face.getAttribute('x'), fy = +face.getAttribute('y'), fw = +face.getAttribute('width'), fh = +face.getAttribute('height');
    const lips = mk('g', { transform: `translate(${fx} ${fy}) scale(${fw / 400} ${fh / 399})` }, bob);
    mk('path', { d: 'M92 291 C120 285 165 286 188 290 C196 300 199 318 194 336 C186 357 168 371 147 372 C121 372 103 359 95 339 C89 320 89 303 92 291 Z', fill: window.__lipsDebug ? 'rgba(255,0,0,.55)' : '#BDEBBE', stroke: window.__lipsDebug ? 'none' : '#BDEBBE', 'stroke-width': 5, 'stroke-linejoin': 'round' }, lips);
    lips.style.opacity = 0;
    const g = mk('g', { transform: `translate(${bb.x + bb.width * .27} ${bb.y + bb.height * .82}) rotate(160) scale(${k})` }, bob);
    mk('path', { d: 'M-2 -3.5 L9 -5.5 L9 5.5 L-2 3.5 Z', fill: '#FFD23F', stroke: '#4A1D3D', 'stroke-width': 2, 'stroke-linejoin': 'round' }, g); // the mouthpiece
    // his lips: just two short lines in the face's outline colour, curving over the end of the horn (designer, 21 Dec)
    mk('path', { d: 'M-3.2 -5.2 Q-0.2 -6.4 1.6 -3.6 M-3.2 5.2 Q-0.2 6.4 1.6 3.6', fill: 'none', stroke: '#4E0B2D', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    const roll = mk('g', { transform: 'translate(9 0) scale(0 1)' }, g);
    mk('rect', { x: 0, y: -5, width: 34, height: 10, rx: 2, fill: '#FF5252', stroke: '#4A1D3D', 'stroke-width': 2 }, roll);
    mk('path', { d: 'M8 -5 L13 5 M18 -5 L23 5 M28 -5 L32 3', stroke: '#fff', 'stroke-width': 3 }, roll);
    mk('circle', { cx: 34, cy: 0, r: 5.5, fill: '#FF5252', stroke: '#4A1D3D', 'stroke-width': 2 }, roll);
    g.style.opacity = 0;
    const out = (on, ms) => { const t0 = performance.now(); const go = n => { const u = Math.min(1, (n - t0) / ms), s = on ? u : 1 - u; roll.setAttribute('transform', `translate(9 0) scale(${s.toFixed(3)} 1)`); if (u < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
    return { toot() { g.style.opacity = 1; lips.style.opacity = 1; window.fxToot(); out(true, 120); setTimeout(() => out(false, 120), 170); setTimeout(() => out(true, 120), 200); setTimeout(() => out(false, 160), 520); setTimeout(() => { g.style.opacity = 0; lips.style.opacity = 0; }, 700); } };
  };

  // ---- Dr. Brainstein angry: a red anger vein on his head (pulsing), steam puffs from his head, shaking.
  // mild: only the vein, a little smaller and pulsing slower; no steam, no shaking (designer, 21 Dec: "too angry")
  window.angryOn = (o = {}) => {
    const doc = document.getElementById('doc');
    if (!o.mild) doc.classList.add('vangry');
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-20 -20 40 40'); s.setAttribute('class', 'vvein'); if (o.mild) s.style.animationDuration = '.55s';
    const arcs = 'M-3 -15 C-3 -6 -6 -3 -15 -3 M3 -15 C3 -6 6 -3 15 -3 M-3 15 C-3 6 -6 3 -15 3 M3 15 C3 6 6 3 15 3';
    s.innerHTML = `<path d="${arcs}" fill="none" stroke="#4A1D3D" stroke-width="8.5" stroke-linecap="round"/><path d="${arcs}" fill="none" stroke="#FF3B3B" stroke-width="4.5" stroke-linecap="round"/>`;
    document.body.appendChild(s);
    let on = true;
    const go = () => {
      if (!on) return;
      const b = doc.getBoundingClientRect(), W = b.width * (o.mild ? .28 : .36);
      s.style.width = s.style.height = W + 'px'; s.style.left = (b.left + b.width * .76 - W / 2) + 'px'; s.style.top = (b.top + b.height * .2 - W / 2) + 'px';
      requestAnimationFrame(go);
    };
    go();
    const puff = () => {
      if (!on) return;
      const b = doc.getBoundingClientRect();
      [[.14, -1], [.86, 1]].forEach(([fx, side]) => {
        const d = document.createElement('div'), z = 15 + Math.random() * 8;
        d.className = 'vsteam'; d.style.cssText = `width:${z}px;height:${z}px;left:${b.left + b.width * fx}px;top:${b.top + b.height * .26}px;--dx:${side * (18 + Math.random() * 12)}px`;
        document.body.appendChild(d); setTimeout(() => d.remove(), 950);
      });
      setTimeout(puff, 230);
    };
    if (!o.mild) puff();
    return () => { on = false; s.remove(); doc.classList.remove('vangry'); };
  };
});
