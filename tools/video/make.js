// Make a short vertical video (1080 x 1920, 60 fps, YouTube Shorts / TikTok) from the real game:
//   node tools/video/make.js zap-level8          (the shot list is tools/video/shots/zap-level8.js)
// Writes videos/zap-level8.mp4 and videos/zap-level8-cover.jpg.
//
// How it works: the built game (Save_the_Baby_Zombies.html) runs in Microsoft Edge at phone size, with the video
// layer (tools/video/overlay.js) on top for captions, the finger dot, zooms and the end card. The shot list plays
// the level with real finger drags, so the game reacts exactly as it does for a player. Every frame the browser draws
// is captured, and so is the game's sound (it is made live in code, so it is copied straight from the game's
// speaker output). ffmpeg then lines the two up and makes the MP4.
// Play data is switched off and the Google Sheet address is blocked, so nothing reaches the designer's sheet.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');

const root = path.join(__dirname, '..', '..');
const GAME = pathToFileURL(path.join(root, 'Save_the_Baby_Zombies.html')).href;
const name = process.argv[2] || 'zap-level8';
const SHOT = require(path.join(__dirname, 'shots', name + '.js'));
const outDir = path.join(root, 'videos');
const FPS = 60, W = 432, H = 768, DSF = 2.5; // 432 x 768 CSS pixels x 2.5 = 1080 x 1920
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log('[video]', ...a);

async function record() {
  // HEADED=1: a real browser window (with the graphics card), placed off screen so it does not get in the way
  const headed = process.env.HEADED === '1';
  const browser = await chromium.launch({ channel: 'msedge', headless: !headed, args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--force-device-scale-factor=' + DSF, // frames at full 1080 x 1920, not 432 x 768
   
    '--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(headed ? ['--window-position=-3000,0', '--window-size=480,900', '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] : [])] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, isMobile: true });
  await ctx.route(/script\.google\.com/, r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('stz:share', 'false');
    localStorage.setItem('stz:unlockAll', 'true');
    // Sound capture: whatever the game connects to the speakers is also copied, block by block, with the
    // AudioContext time of each block. A clock list pairs the page clock with the AudioContext clock.
    const A = window.__audio = { chunks: [], clock: [], on: false, rate: 0, ctx: null };
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      const r = orig.call(this, dest, ...rest);
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const c = this.context, sp = c.createScriptProcessor(4096, 2, 2), mute = c.createGain();
        mute.gain.value = 0; orig.call(this, sp); orig.call(sp, mute); orig.call(mute, c.destination);
        A.rate = c.sampleRate; A.ctx = c; A.keep = sp;
        sp.onaudioprocess = e => {
          if (!A.on) return;
          A.chunks.push([e.playbackTime, new Float32Array(e.inputBuffer.getChannelData(0)), new Float32Array(e.inputBuffer.getChannelData(1))]);
        };
        setInterval(() => { if (A.on) A.clock.push([performance.now(), c.currentTime]); }, 15);
      }
      return r;
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => log('page error:', e.message));
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForSelector('#titleOv.open', { timeout: 15000 });
  await page.evaluate(() => store.set('howSeen', HOW.map(h => h.key)));
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'overlay.js'), 'utf8') });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 9, radiusY: 9, force: 1, id: 1 }] });
  // a first touch on the home screen's empty sky, so the browser lets the sound start (as on a phone)
  await touch('touchStart', W / 2, 320); await touch('touchEnd');
  await sleep(300);
  await page.evaluate(n => { const i = campaign().findIndex(l => (n === 'bonus' ? l.bonus : levelNum(l, campaign().indexOf(l)) == n)); startLevel(i); }, SHOT.level);
  await page.waitForFunction(() => !document.querySelector('.overlay.open') && G.level, null, { timeout: 15000 });
  await sleep(1800);
  await page.evaluate(() => { hushVillain(); hideTip(); });
  await sleep(500);

  // ---- the board's corners on screen (CSS pixels), for the finger and the zooms
  const geo = await page.evaluate(() => {
    const svg = document.getElementById('board'), m = svg.getScreenCTM();
    const scr = (x, y) => { const pt = svg.createSVGPoint(); pt.x = x * S; pt.y = y * S; const p = pt.matrixTransform(m); return [p.x, p.y]; };
    return {
      verts: G.board.verts.map(v => scr(v.x, v.y)),
      cells: G.board.cells.map(c => ({ verts: c.verts, xy: scr(c.x, c.y) })),
      edges: G.board.edges.map(e => [e.a, e.b]),
      tile: Math.hypot(...[0, 1].map(i => scr(G.board.verts[0].x, G.board.verts[0].y)[i] - scr(G.board.cells[0].x, G.board.cells[0].y)[i])), // corner to centre
    };
  });
  // the fence sides around a set of inside tiles
  const fenceOf = inside => {
    const set = new Set(inside), out = [];
    geo.edges.forEach(([a, b], i) => {
      const cs = geo.cells.map((c, ci) => (c.verts.includes(a) && c.verts.includes(b) ? ci : -1)).filter(x => x >= 0);
      const ins = cs.filter(c => set.has(c)).length;
      if (ins === 1 && (cs.length === 1 || cs.length === 2)) out.push(i);
    });
    return out;
  };
  // walk a set of fence sides from corner `start` (first toward corner `toward`, if given): the corners in order
  const walk = (edgeIds, start, toward) => {
    const left = new Set(edgeIds), order = [start];
    let cur = start;
    for (;;) {
      const cand = [...left].filter(i => geo.edges[i].includes(cur));
      if (!cand.length) break;
      let e = cand[0];
      if (order.length === 1 && toward != null) e = cand.find(i => geo.edges[i].includes(toward)) ?? e;
      left.delete(e); cur = geo.edges[e][0] === cur ? geo.edges[e][1] : geo.edges[e][0]; order.push(cur);
      if (cur === start) break;
    }
    return order;
  };

  // ---- sound check: with the music down, three fence notes at known moments show how late the copied sound is
  // NOMUSIC=1 (or a shot list with noMusic: true): the game's music stays off, for clips that get their own music later
  await page.evaluate(async noMusic => {
    const A = window.__audio, c = Sfx.context();
    A.cal = []; A.vol = Music.volume; Music.volume = 0;
    await new Promise(r => setTimeout(r, 700));
    A.on = true;
    await new Promise(r => setTimeout(r, 250));
    for (let i = 0; i < 3; i++) { A.cal.push(c.currentTime); Sfx.fence(0); await new Promise(r => setTimeout(r, 420)); }
    Music.volume = noMusic ? 0 : A.vol;
  }, !!(process.env.NOMUSIC === '1' || SHOT.noMusic));

  // ---- capture every frame
  const frames = [];
  cdp.on('Page.screencastFrame', f => { frames.push({ t: f.metadata.timestamp * 1000, got: Date.now(), data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });
  await sleep(400);

  // ---- warm-up, before the video starts (these frames are thrown away). The first time the browser draws some
  // of the game's effects it stops for up to 0.2 s to get them ready, which would show as a stutter in the video:
  // a bolt being used, the win look and flash, the shock ring, sparkles, the robot's zap and burnt looks, a zoom.
  // Each one is shown for a moment and then put back exactly as it was.
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), svg = document.getElementById('board');
    G.clueEls.forEach(ce => ce.pips.forEach(p => p.classList.add('used')));
    svg.classList.add('won', 'flash', 'flicker', 'shake', 'closed');
    G.litEls.forEach(t => t.classList.add('inside'));
    const c = G.board.cells[0], x = c.x * S, y = c.y * S;
    ['heart', 'star', 'smoke', 'spark'].forEach(k => burst(x, y, ['#ffffff', '#FFD23F'], 2, k));
    const ring = el('circle', { cx: x, cy: y, r: 40, class: 'shock', 'stroke-width': 5 }, G.layers.gFx);
    const bobs = G.actors.filter(a => a.type === 'robot').map(a => a.el.querySelector('.bob'));
    bobs.forEach(b => b.setAttribute('filter', 'url(#bzapf)'));
    VID.zoom(1.6, 200, 400, 216, 330, .2);
    await wait(250);
    bobs.forEach(b => b.setAttribute('filter', 'url(#bburnt)'));
    VID.zoom(1, 0, 0, 0, 0, .2);
    await wait(350);
    bobs.forEach(b => b.removeAttribute('filter'));
    ring.remove();
    svg.classList.remove('won', 'flash', 'flicker', 'shake');
    G.litEls.forEach(t => t.classList.remove('inside'));
    refresh(true); // puts the bolts and the board back as the fences say
    await wait(1200); // let the sparkles finish
  });
  // ---- picture delay: a white patch drawn into the board at a known moment shows how long the browser takes to
  // put a change of the board on screen (longer at full size), so the sound can wait for the picture
  const flashAt = await page.evaluate(async () => {
    const b = G.board.cells[0], r = el('rect', { x: b.x * S - 60, y: b.y * S - 60, width: 120, height: 120, fill: '#ffffff' }, null);
    await new Promise(res => requestAnimationFrame(() => setTimeout(res, 5)));
    const at = performance.timeOrigin + performance.now();
    G.layers.gFx.appendChild(r);
    await new Promise(res => setTimeout(res, 300));
    r.remove();
    await new Promise(res => setTimeout(res, 300));
    return at;
  });
  const flashXY = geo.cells[0].xy.map(p => Math.round(p * DSF));

  // ---- the shot list
  let t0 = 0;
  const v = {
    page, geo, fenceOf, walk, touch,
    xy: c => geo.cells[c].xy,
    corner: (c, k) => geo.cells[c].verts[k],
    ui: (fn, ...args) => page.evaluate(([fn, args]) => VID[fn](...args), [fn, args]),
    run: (fn, arg) => page.evaluate(fn, arg),
    // the video clock: milliseconds since the first frame of the video
    now: () => Date.now() - t0,
    // named moments of the video (ms), saved next to it as <name>-marks.json, for cutting clips together later
    marks: {},
    mark(k, ms) { v.marks[k] = Math.round(ms ?? Date.now() - t0); },
    at: async ms => { const d = ms - (Date.now() - t0); if (d > 0) await sleep(d); },
    until: async (fn, arg, timeout) => { await page.waitForFunction(fn, arg, { timeout: timeout || 10000, polling: 10 }); return Date.now() - t0; },
    // A finger drag through corners (corner ids). ms: time per side. Like a real finger it starts a touch slower,
    // wobbles a pixel or two off the line, and can stop for a moment before a side (pause: {sideIndex: ms}).
    async drag(corners, o = {}) {
      const pts = corners.map(i => geo.verts[i]).map(o.map || (q => q)), ms = o.ms || 180; // o.map: where a board point is on screen (through a camera zoom)
      let rnd = o.seed || 7; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
      const jit = () => (rand() - .5) * 2.4;
      await touch('touchStart', pts[0][0] + jit(), pts[0][1] + jit());
      await sleep(o.press || 90);
      for (let i = 1; i < pts.length; i++) {
        if (o.pause && o.pause[i]) await sleep(o.pause[i]);
        const dur = ms * (i === 1 ? 1.35 : 1) * (0.88 + rand() * .24), t = Date.now();
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1, bow = (rand() - .5) * 3; // a slight curve, like a thumb
        for (;;) {
          const u = Math.min(1, (Date.now() - t) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const b = Math.sin(Math.PI * e) * bow;
          await touch('touchMove', x0 + (x1 - x0) * e + nx / nl * b, y0 + (y1 - y0) * e + ny / nl * b);
          if (u >= 1) break;
          await sleep(10);
        }
        if (o.onSide) o.onSide(i);
      }
      await sleep(o.hold || 70);
      await touch('touchEnd');
    },
  };
  await SHOT.before(v);
  t0 = Date.now();
  const t0perf = await page.evaluate(() => { const c = Sfx.context(); window.__t0 = performance.now(); window.__stalls = []; let last = performance.now(); const loop = n => { if (n - last > 40) window.__stalls.push([Math.round(last - window.__t0), Math.round(n - last)]); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); return { perf: window.__t0, origin: performance.timeOrigin, ctx: c.currentTime }; });
  t0 = t0perf.origin + t0perf.perf; // the video starts here (page clock, as an epoch time)
  const endMs = await SHOT.play(v); // the shot list says how long the video is
  if (Object.keys(v.marks).length) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, name + '-marks.json'), JSON.stringify(v.marks, null, 1)); }
  if (endMs) SHOT.seconds = endMs / 1000;
  await v.at(SHOT.seconds * 1000 + 300);
  await cdp.send('Page.stopScreencast');
  const audio = await page.evaluate(() => {
    const A = window.__audio; A.on = false;
    const ch = A.chunks, n = ch[0][1].length, rate = A.rate;
    const first = Math.min(...ch.map(c => c[0])), lastAt = Math.max(...ch.map(c => c[0]));
    const total = Math.round((lastAt - first) * rate) + n;
    const L = new Float32Array(total), R = new Float32Array(total);
    // every node that plays to the speakers is copied on its own (the game's sound, and any sound a shot list adds):
    // added together, as the speakers do (writing one over another chopped the sound into blocks)
    for (const [pt, l, r] of ch) { const o = Math.round((pt - first) * rate); for (let k = 0; k < l.length; k++) { L[o + k] += l[k]; R[o + k] += r[k]; } }
    const pcm = new Int16Array(total * 2);
    for (let i = 0; i < total; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let s = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return { stalls: window.__stalls, rate, first, cal: A.cal, clock: A.clock, origin: performance.timeOrigin, b64: btoa(s) };
  });
  await browser.close();
  return { frames, audio, t0, flashAt, flashXY };
}

function median(a) { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

function build({ frames, audio, t0, flashAt, flashXY }) {
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-video-'));
  const D = SHOT.seconds * 1000;
  // ---- frames: are the frame times page-clock epoch times? (they should be within a few ms of arrival)
  log('page stalls [at ms, length ms]:', JSON.stringify(audio.stalls));
  const lagMs = median(frames.map(f => f.got - f.t));
  log('frames:', frames.length, 'frame clock vs arrival (ms):', lagMs.toFixed(0));
  if (Math.abs(lagMs) > 400) { log('frame times look odd; using arrival times'); frames.forEach(f => { f.t = f.got - 30; }); }
  frames.sort((a, b) => a.t - b.t);
  const n = Math.round(D / 1000 * FPS), pick = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const T = t0 + i * 1000 / FPS + 4;
    while (j + 1 < frames.length && frames[j + 1].t <= T) j++;
    pick.push(j);
  }
  // gaps: how often the same frame had to be shown twice in a row (a stutter)
  const inside = frames.filter(f => f.t >= t0 && f.t <= t0 + D), gaps = inside.slice(1).map((f, i) => f.t - inside[i].t);
  const long = gaps.map((g, i) => [g, (inside[i].t - t0) / 1000]).filter(([g]) => g > 40);
  log('frames in the video:', inside.length, 'for', n, 'output frames; gaps over 40 ms:', long.map(([g, at]) => Math.round(g) + 'ms@' + at.toFixed(2) + 's').join(' ') || 'none');
  const used = [...new Set(pick)];
  used.forEach(k => fs.writeFileSync(path.join(tmp, `f${k}.jpg`), Buffer.from(frames[k].data, 'base64')));
  let list = '';
  for (let i = 0; i < n;) { let k = i; while (k + 1 < n && pick[k + 1] === pick[i]) k++; list += `file 'f${pick[i]}.jpg'\nduration ${((k - i + 1) / FPS).toFixed(6)}\n`; i = k + 1; }
  list += `file 'f${pick[n - 1]}.jpg'\n`;
  fs.writeFileSync(path.join(tmp, 'list.txt'), list);
  const coverK = pick[Math.min(n - 1, Math.round((SHOT.cover || 1) * FPS))];
  fs.writeFileSync(path.join(outDir, name + '-cover.jpg'), Buffer.from(frames[coverK].data, 'base64'));

  const ff = (args, quiet) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0 && !quiet) { console.error(r.stderr.slice(-3000)); throw new Error('ffmpeg failed'); } return r.stderr; };

  // ---- picture delay: the first frame that shows the white test patch
  const near = frames.filter(f => f.t >= flashAt - 40 && f.t <= flashAt + 400);
  near.forEach((f, i) => fs.writeFileSync(path.join(tmp, `p${String(i).padStart(3, '0')}.jpg`), Buffer.from(f.data, 'base64')));
  const sr = spawnSync('ffmpeg', ['-hide_banner', '-i', 'p%03d.jpg', '-vf', `crop=60:60:${flashXY[0] - 30}:${flashXY[1] - 30},signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-`, '-f', 'null', '-'], { cwd: tmp, encoding: 'utf8' }), stats = sr.stdout + sr.stderr;
  const lum = []; stats.replace(/YAVG=([\d.]+)/g, (_, v) => lum.push(+v));
  const hit = lum.findIndex(v => v > 200);
  const picDelay = hit >= 0 ? near[hit].t - flashAt : 0;
  log('picture delay (ms):', picDelay.toFixed(0), hit < 0 ? '(test patch not found: none used)' : '');

  // ---- sound: find the three test notes, then line the sound up with the page clock
  const pcm =Buffer.from(audio.b64, 'base64'), samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), rate = audio.rate;
  const amp = i => Math.max(Math.abs(samples[2 * i]), Math.abs(samples[2 * i + 1])) / 32767;
  const onsets = []; let quiet = 0;
  for (let i = 0; i < samples.length / 2 && onsets.length < 3; i++) {
    if (amp(i) > 0.004) { if (quiet > rate * .15) onsets.push(i); quiet = 0; } else quiet++;
  }
  const late = onsets.map((s, k) => audio.first + s / rate - audio.cal[k]); // copied-sound time minus play time (s)
  const L = median(late);
  const off = median(audio.clock.map(([p, c]) => p - c * 1000)); // page ms = context s * 1000 + off
  log('sound: test notes found', onsets.length, 'delay (ms)', late.map(x => (x * 1000).toFixed(1)).join(', '), '| clock pairs', audio.clock.length);
  // sample index of the video's first frame: a sound made at page time P is heard when its picture shows, at P + picDelay
  const ctxAt = ((t0 - picDelay - audio.origin) - off) / 1000, startIdx = Math.round((ctxAt + L - audio.first) * rate);
  const len = Math.round(D / 1000 * rate), wav = Buffer.alloc(44 + len * 4);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + len * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(len * 4, 40);
  for (let i = 0; i < len; i++) {
    const s = startIdx + i, ok = s >= 0 && s < samples.length / 2;
    wav.writeInt16LE(ok ? samples[2 * s] : 0, 44 + i * 4); wav.writeInt16LE(ok ? samples[2 * s + 1] : 0, 46 + i * 4);
  }
  fs.writeFileSync(path.join(tmp, 'a.wav'), wav);

  // ---- loudness: social apps play at about -14 LUFS; measure first, then set it in one clean pass
  const meas = ff(['-i', 'a.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const m = JSON.parse(meas.slice(meas.lastIndexOf('{'), meas.lastIndexOf('}') + 1));
  const silent = !isFinite(+m.input_i) || +m.input_i < -70; // a clip with no sound at all: nothing to set
  const af = (silent ? '' : `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,`) + `afade=t=in:d=0.04,afade=t=out:st=${(D / 1000 - 0.25).toFixed(2)}:d=0.25`;
  const out = path.join(outDir, name + '.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-i', 'a.wav', '-af', af, '-ar', '48000',
    '-vf', `fps=${FPS},scale=1080:1920:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', (D / 1000).toFixed(3), out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  log('made', path.relative(root, out), '(' + (fs.statSync(out).size / 1e6).toFixed(1) + ' MB) and', name + '-cover.jpg', '| loudness was', m.input_i, 'LUFS');
}

(async () => {
  const take = await record();
  build(take);
  // a shot list can change the finished video (slow motion, for one): after(file of the video, its marks)
  if (SHOT.after) SHOT.after(path.join(outDir, name + '.mp4'), fs.existsSync(path.join(outDir, name + '-marks.json')) ? JSON.parse(fs.readFileSync(path.join(outDir, name + '-marks.json'), 'utf8')) : {});
})().catch(e => { console.error(e); process.exit(1); });
