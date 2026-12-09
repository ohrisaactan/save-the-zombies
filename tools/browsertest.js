// Cross-browser play test: node tools/browsertest.js [firefox] [webkit] [iphone]
// Plays the built game (Save_the_Baby_Zombies.html) in Firefox and in WebKit, the engine Safari is built on,
// once at desktop size and once pretending to be an iPhone with a touch screen.
// One-time setup:  npm install   then   node tools/browsertest.js --install
// Screenshots land in browser-test-shots/. Exit code is 1 if any check fails.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');

// Keep the test browsers inside this project (node_modules/playwright-core/.local-browsers) instead of the
// per-user AppData folder. Apps installed from the Microsoft Store, the Claude desktop app included, get a
// private copy of AppData, so browsers downloaded from inside one are invisible to a normal terminal.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
if (process.argv.includes('--install')) {
  const cli = path.join(__dirname, '..', 'node_modules', 'playwright', 'cli.js');
  process.exit(spawnSync(process.execPath, [cli, 'install', 'firefox', 'webkit'], { stdio: 'inherit' }).status || 0);
}
const { firefox, webkit, devices } = require('playwright');

const ROOT = path.join(__dirname, '..');
const PORT = 8791; // not the preview port (8765), so saves made here never mix with real play
const URL = 'http://localhost:' + PORT + '/';
const SHOTS = path.join(ROOT, 'browser-test-shots');

const TARGETS = {
  firefox: { label: 'Firefox, desktop', type: firefox, ctx: { viewport: { width: 1280, height: 720 } } },
  webkit: { label: 'Safari engine (WebKit), desktop', type: webkit, ctx: { viewport: { width: 1280, height: 720 } } },
  iphone: { label: 'Safari engine (WebKit), iPhone 14 size with touch', type: webkit, ctx: { ...devices['iPhone 14'] }, touch: true },
};

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'serve.js'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
    child.stdout.on('data', d => { if (String(d).includes('serving on')) resolve(child); });
    child.on('error', reject);
    child.on('exit', code => reject(new Error('server stopped early, code ' + code)));
  });
}

async function runTarget(key) {
  const T = TARGETS[key], results = [], errors = [];
  const browser = await T.type.launch();
  const context = await browser.newContext(T.ctx);
  // Record every audio engine the page creates, so the test can see whether sound started.
  await context.addInitScript(() => {
    window.__audio = [];
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      const Real = window[name];
      if (!Real) continue;
      window[name] = function (...a) { const c = new Real(...a); window.__audio.push(c); return c; };
      window[name].prototype = Real.prototype;
    }
  });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(String(e.message || e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  const press = sel => (T.touch ? page.locator(sel).tap() : page.locator(sel).click());
  const tapAt = p => (T.touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y));
  const shot = name => page.screenshot({ path: path.join(SHOTS, key + '-' + name + '.png') });
  // Screen position of the middle of an edge, the same spot a player would tap.
  const edgeMid = e => page.evaluate(i => {
    const E = G.board.edges[i], A = G.board.verts[E.a], B = G.board.verts[E.b];
    const svg = document.getElementById('board'), pt = svg.createSVGPoint();
    pt.x = (A.x + B.x) / 2 * S; pt.y = (A.y + B.y) / 2 * S;
    const p = pt.matrixTransform(svg.getScreenCTM());
    return { x: p.x, y: p.y };
  }, e);
  const check = async (name, fn) => {
    try { const note = await fn(); results.push(note && note.skip ? { name, ok: true, skip: true, note: note.skip } : { name, ok: true, note: note || '' }); }
    catch (err) { results.push({ name, ok: false, note: String(err.message || err).split('\n')[0] }); }
  };
  const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
  const SKIP = why => ({ skip: why });
  const waitWin = () => page.waitForSelector('#winOv.open', { timeout: 15000 });

  let solution = [];
  await check('The game loads and shows the title screen', async () => {
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForSelector('#titleOv.open', { timeout: 10000 });
    expect(errors.length === 0, 'script errors on load: ' + errors.join(' | '));
  });
  await check('First Play shows How to play (4 pages), then starts the first level', async () => {
    await press('#playGo');
    await page.waitForSelector('#helpOv.open', { timeout: 5000 });
    await shot('0-how-to-play');
    let pages = 0;
    while (await page.evaluate(() => !!document.querySelector('#helpOv.open')) && pages < 6) { await press('#howNext'); pages++; await page.waitForTimeout(150); }
    expect(pages === 2, 'How to play showed ' + pages + ' pages before level 1 (expected 2)');
    await page.waitForFunction(() => !document.querySelector('.overlay.open') && !!G.level, null, { timeout: 5000 });
    solution = await page.evaluate(() => Array.from(G.solSt).map((v, i) => (v === 1 ? i : -1)).filter(i => i >= 0));
    expect(solution.length > 0, 'the level has no solution loaded');
    return await page.evaluate(() => G.level.name);
  });
  await check('Tapping an edge draws a fence', async () => {
    await tapAt(await edgeMid(solution[0]));
    await page.waitForFunction(e => G.st[e] === 1, solution[0], { timeout: 3000 });
  });
  await check('Sound starts after the first tap', async () => {
    // Playwright's WebKit build for Windows ships without Web Audio, so there is nothing to test there.
    if (!(await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext)))) return SKIP('this test browser has no sound support; the game carried on without it');
    const states = await page.evaluate(() => window.__audio.map(c => c.state));
    expect(states.length > 0, 'the game never created its sound engine');
    expect(states.every(s => s === 'running'), 'sound engine state: ' + states.join(', '));
  });
  await check('Undo removes that fence', async () => {
    await press('#undoBtn');
    await page.waitForFunction(e => G.st[e] === 0, solution[0], { timeout: 3000 });
  });
  await check('An X mark is free: it is not a fence and nobody moves', async () => {
    await press('#modeX');
    await tapAt(await edgeMid(solution[0]));
    // this step has failed now and then (2026-12-09) without a known cause: on failure, print what the game was doing
    try { await page.waitForFunction(e => G.st[e] === 2, solution[0], { timeout: 3000 }); }
    catch (err) { throw new Error(err.message.split('\n')[0] + ' STATE ' + JSON.stringify(await page.evaluate(e => ({ edge: G.st[e], mode: G.mode, moves: G.moves, talking: document.getElementById('talk').classList.contains('talking'), guide: G.guide, hint: G.hintTarget, overlays: [...document.querySelectorAll('.overlay.open')].map(o => o.id) }), solution[0]))); }
    expect(await page.evaluate(() => G.moves) === 2, 'an X mark was counted as a move'); // 1 fence + 1 undo so far
    await press('#modeFence');
    await tapAt(await edgeMid(solution[0])); // a tap in fence mode removes the X
    await page.waitForFunction(e => G.st[e] === 0, solution[0], { timeout: 3000 });
  });
  await check('A closed but wrong fence shows what is wrong and stays', async () => {
    const wrong = await page.evaluate(() => { const c = G.board.cells.find(x => G.actors.some(a => a.type === 'robot' && a.cell === x.i)); return c.edges.slice(); });
    for (const e of wrong) { await tapAt(await edgeMid(e)); await page.waitForFunction(i => G.st[i] === 1, e, { timeout: 3000 }); }
    await page.waitForFunction(() => document.querySelector('#tip.show.mistake'), null, { timeout: 5000 });
    await shot('1-wrong-fence');
    expect(await page.evaluate(w => w.every(e => G.st[e] === 1), wrong), 'the wrong fence was removed');
    for (const e of wrong) { await tapAt(await edgeMid(e)); await page.waitForFunction(i => G.st[i] === 0, e, { timeout: 3000 }); }
  });
  await check('Everything fits on the screen', async () => {
    const r = await page.evaluate(() => {
      const w = window.innerWidth, h = window.innerHeight, out = [];
      if (document.documentElement.scrollWidth > w + 1) out.push('page is wider than the screen');
      for (const el of document.querySelectorAll('#col button:not([hidden]), #board')) {
        const b = el.getBoundingClientRect();
        if (b.left < -1 || b.right > w + 1 || b.top < -1 || b.bottom > h + 1) out.push((el.id || el.tagName) + ' is partly off screen');
      }
      return { out, w, h };
    });
    expect(r.out.length === 0, r.out.join('; '));
    return r.w + ' x ' + r.h;
  });
  await check('Drawing the whole fence wins the level', async () => {
    for (const e of solution) {
      await tapAt(await edgeMid(e));
      await page.waitForFunction(i => G.st[i] === 1, e, { timeout: 3000 });
    }
    await page.waitForTimeout(700);
    await shot('2-solved-board');
    await waitWin();
    await page.waitForTimeout(2600);
    await shot('3-between-levels');
    const stars = await page.evaluate(() => document.querySelectorAll('#winStars .star.on').length);
    expect(stars >= 1 && stars <= 3, 'star count ' + stars);
    return stars + ' star(s)';
  });
  await check('The win is saved and survives a reload', async () => {
    const id = await page.evaluate(() => G.level.id);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('#titleOv.open', { timeout: 10000 });
    const done = await page.evaluate(k => { const p = JSON.parse(localStorage.getItem('stz:progress') || '{}'); return !!(p[k] && p[k].done); }, id);
    expect(done, 'level ' + id + ' was not marked complete after reloading');
  });
  await check('The Hint button can solve the next level', async () => {
    await press('#playGo');
    await page.waitForFunction(() => !document.querySelector('.overlay.open') && !!G.level, null, { timeout: 5000 });
    const name = await page.evaluate(() => G.level.name);
    let taps = 0;
    // each hint shows one edge with the hand; the player taps it
    while (taps < 80 && !(await page.evaluate(() => G.solved))) {
      await press('#hintBtn'); taps++;
      const t = await page.evaluate(() => G.hintTarget && G.hintTarget.e);
      expect(t != null, 'the hint showed no edge');
      if (taps === 1) { await page.waitForTimeout(500); await shot('3b-hint-hand'); }
      await tapAt(await edgeMid(t));
      await page.waitForTimeout(90);
    }
    expect(await page.evaluate(() => G.solved), 'not solved after ' + taps + ' hints');
    await waitWin();
    return name + ', ' + taps + ' hints';
  });
  await check('Walkers take one step for each fence placed, and stand still otherwise', async () => {
    const name = await page.evaluate(() => { unlockAll = true; store.set('howSeen', HOW.map(h => h.key)); const i = campaign().findIndex(l => l.moving && !l.bonus); startLevel(i); return G.level.name; });
    const walkers = () => page.evaluate(() => G.actors.filter(a => a.mode !== 'static').map(a => a.cell + (a.dir > 0 ? '+' : '-')).join(','));
    const before = await walkers();
    expect(before.length > 0, 'no walkers on ' + name);
    await page.waitForTimeout(1500);
    expect(await walkers() === before, 'a walker moved without the player making a move');
    const spare = await page.evaluate(() => { const p = walkerPathEdges(); return [...Array(G.st.length).keys()].filter(e => !p.has(e)).slice(0, 3); });
    const seen = [before];
    for (const e of spare) { await tapAt(await edgeMid(e)); await page.waitForFunction(i => G.st[i] === 1, e, { timeout: 3000 }); seen.push(await walkers()); }
    expect(seen[1] !== seen[0] && seen[2] !== seen[1] && seen[3] !== seen[2], 'walkers did not take a turn after each fence: ' + seen.join(' > '));
    await press('#undoBtn');
    expect(await walkers() === seen[2], 'Undo did not walk the walkers back');
    await page.waitForTimeout(3500); // Dr. Brainstein has left
    await shot('4-walker-level');
    return name + ': ' + seen.join(' > ');
  });
  await check('The pause menu, Levels and Settings open and close', async () => {
    await press('#menuBtn');
    await page.waitForSelector('#pauseOv.open', { timeout: 3000 });
    await page.waitForTimeout(300); await shot('5-pause');
    await press('#pauseLevels');
    await page.waitForSelector('#levelsOv.open', { timeout: 3000 });
    await page.waitForTimeout(300); await shot('6-levels');
    await press('#levelsOv [data-back]');
    await page.waitForSelector('#pauseOv.open', { timeout: 3000 });
    await press('#resumeBtn');
    await page.waitForFunction(() => !document.querySelector('.overlay.open'), null, { timeout: 3000 });
  });
  await check('No script errors during the whole run', async () => {
    expect(errors.length === 0, errors.slice(0, 3).join(' | '));
  });

  await browser.close();
  return { label: T.label, results };
}

(async () => {
  const picked = process.argv.slice(2).filter(a => TARGETS[a]);
  const keys = picked.length ? picked : Object.keys(TARGETS);
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer();
  let failed = 0;
  try {
    for (const key of keys) {
      let run;
      try { run = await runTarget(key); }
      catch (err) {
        const msg = String(err.message || err).split('\n')[0];
        const missing = /Executable doesn't exist/.test(msg);
        run = { label: TARGETS[key].label, results: [{ name: missing ? 'Test browser is not installed yet' : 'Browser could not start', ok: false,
          note: missing ? 'run this once: node tools/browsertest.js --install' : msg }] };
      }
      console.log('\n' + run.label);
      for (const r of run.results) {
        if (!r.ok) failed++;
        console.log('  ' + (r.skip ? 'SKIP' : r.ok ? 'PASS' : 'FAIL') + '  ' + r.name + (r.note ? '  (' + r.note + ')' : ''));
      }
    }
  } finally { server.removeAllListeners('exit'); server.kill(); }
  console.log('\n' + (failed ? failed + ' check(s) failed.' : 'All checks passed.') + ' Screenshots: browser-test-shots/');
  process.exit(failed ? 1 : 0);
})();
