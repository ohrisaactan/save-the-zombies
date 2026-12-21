// Pictures for the itch.io page: node tools/itchshots.js   (only the cover: node tools/itchshots.js cover;
// only the moving level pictures: node tools/itchshots.js gifs)
// Writes into itch/: cover.gif (the moving cover, 630 x 500, itch.io's cover size), cover.png (its first moment,
// 1260 x 1000) and phone screenshots shot-1.png ... from the built game in the Safari engine at iPhone 14 size.
// The cover is its own page, tools/itchcover.html. level-1.gif ... are whole levels being played, cut from the
// recordings videos/page-levelN.mp4 (node tools/video/make.js page-level1). Making a GIF needs ffmpeg.
// Play data is switched off and the Google Sheet address is blocked, so nothing reaches the designer's sheet.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0'; // see browsertest.js
const { webkit, devices } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, 'itch');
const GAME = pathToFileURL(path.join(root, 'Save_the_Baby_Zombies.html')).href;
fs.mkdirSync(out, { recursive: true });

async function open(browser, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  await ctx.route(/script\.google\.com/, r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('stz:share', 'false');
    localStorage.setItem('stz:unlockAll', 'true');
    localStorage.setItem('stz:music', 'false');
  });
  const page = await ctx.newPage();
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForSelector('#titleOv.open', { timeout: 10000 });
  await page.evaluate(() => store.set('howSeen', HOW.map(h => h.key)));
  return { ctx, page };
}

// freeze animations at a nice moment and hide things that should not be in a picture
const still = page => page.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;transition:none!important}' });

// The cover: the title scene (tools/itchcover.html) moving for TITLE seconds, then short game clips, each showing
// one thing the game does. The clips are cut from the story video's recordings in videos/ (make a missing one with
// node tools/video/make.js story-zap13). The first frame is the title scene: itch.io shows it still in lists and
// plays the rest when the pointer is over it. itch.io takes covers up to 3 MB, so the film is short and 10 frames a second.
const FPS = +process.env.FPS || 10, TITLE = 1.4, CW = 630, CH = 500;
// [recording, start (s), length (s), speed]: fence closes and the robots get zapped / babies that walk /
// an old iron fence, tapped / a gear turns its iron
const CLIPS = [['story-zap13', 8.3, 3.6, 2.2], ['story-walk16', 6.4, 4.0, 2.5], ['story-iron11', 0.4, 1.6, 1.2], ['story-gears26', 0.4, 3.75, 2.5]];
async function cover(browser) {
  const ctx = await browser.newContext({ viewport: { width: CW, height: CH }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(__dirname, 'itchcover.html')).href, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'itchcover-'));
  // each frame is set by hand (the page's clock is stopped and moved), so the film is the same every time
  for (let i = 0; i < Math.round(TITLE * FPS); i++) {
    await page.evaluate(ms => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, i * 1000 / FPS);
    await page.screenshot({ path: path.join(tmp, 'f' + String(i).padStart(3, '0') + '.png') });
  }
  fs.copyFileSync(path.join(tmp, 'f000.png'), path.join(out, 'cover.png'));
  await ctx.close();

  const vid = path.join(root, 'videos'), ins = ['-framerate', String(FPS), '-i', path.join(tmp, 'f%03d.png')];
  const size = 'scale=' + CW + ':' + CH + ':flags=lanczos,setsar=1';
  const parts = ['[0:v]' + size + '[v0]'];
  CLIPS.forEach(([name, start, len, speed], i) => {
    const file = path.join(vid, name + '.mp4');
    if (!fs.existsSync(file)) throw new Error('missing ' + file + ' (make it with: node tools/video/make.js ' + name + ')');
    // the recordings are 1080 x 1920 (2.5 x the game's own pixels); cut the cover's shape out around the board
    const m = JSON.parse(fs.readFileSync(path.join(vid, name + '-marks.json'), 'utf8')).board;
    const h = Math.round(1080 * CH / CW / 2) * 2, y = Math.max(0, Math.min(1920 - h, Math.round((m[1] + m[3]) / 2 * 2.5 - h / 2)));
    ins.push('-ss', String(start), '-t', String(len), '-i', file);
    parts.push('[' + (i + 1) + ':v]setpts=PTS/' + speed + ',fps=' + FPS + ',crop=1080:' + h + ':0:' + y + ',' + size + '[v' + (i + 1) + ']');
  });
  const n = CLIPS.length + 1;
  // one set of 256 colours for the whole film; the "bayer" pattern keeps still parts identical from frame to frame,
  // which keeps the file small
  parts.push(Array.from({ length: n }, (_, i) => '[v' + i + ']').join('') + 'concat=n=' + n + ':v=1:a=0,split[a][b]',
    '[a]palettegen=stats_mode=full:max_colors=' + (process.env.COLORS || 256) + '[p]', '[b][p]paletteuse=dither=bayer:bayer_scale=' + (process.env.BAYER || 4) + ':diff_mode=rectangle');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...ins, '-filter_complex', parts.join(';'), '-loop', '0', path.join(out, 'cover.gif')], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  const mb = fs.statSync(path.join(out, 'cover.gif')).size / 1e6;
  console.log('cover.gif: ' + mb.toFixed(2) + ' MB' + (mb > 3 ? '  <-- TOO BIG: itch.io takes covers up to 3 MB' : ''));
}

// Moving pictures of whole levels, for the page's screenshots or its description: just the board, in the middle
// of a square picture (no level name, tip card or buttons), cut from the recording videos/page-levelN.mp4 at the
// game's real speed. itch.io takes GIFs up to 3 MB.
function levelGifs(levels) {
  const vid = path.join(root, 'videos'), GF = 12.5, EDGE = 45, PX = 540; // EDGE: room round the board (game pixels); PX: picture size
  for (const n of levels) {
    const file = path.join(vid, 'page-level' + n + '.mp4'), gif = path.join(out, 'level-' + n + '.gif');
    if (!fs.existsSync(file)) throw new Error('missing ' + file + ' (make it with: node tools/video/make.js page-level' + n + ')');
    // where the board is on the 432 x 768 screen; the recording is 2.5 x that
    const [x0, y0, x1, y1] = JSON.parse(fs.readFileSync(path.join(vid, 'page-level' + n + '-marks.json'), 'utf8')).board;
    const side = Math.min(432, Math.max(x1 - x0, y1 - y0) + 2 * EDGE);
    const cx = Math.max(0, Math.min(432 - side, (x0 + x1) / 2 - side / 2)), cy = Math.max(0, Math.min(768 - side, (y0 + y1) / 2 - side / 2));
    const px = v => Math.round(v * 2.5 / 2) * 2;
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '0.15', '-i', file, '-filter_complex',
      'fps=' + GF + ',crop=' + px(side) + ':' + px(side) + ':' + px(cx) + ':' + px(cy) + ',scale=' + PX + ':' + PX + ':flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-loop', '0', gif], { stdio: 'inherit' });
    const mb = fs.statSync(gif).size / 1e6;
    console.log('level-' + n + '.gif: ' + mb.toFixed(2) + ' MB' + (mb > 3 ? '  <-- TOO BIG: itch.io takes GIFs up to 3 MB' : ''));
  }
}

async function shots(browser) {
  const { ctx, page } = await open(browser, { ...devices['iPhone 14'] });
  let n = 0;
  const shot = async () => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, 'shot-' + (++n) + '.png') }); };
  await page.waitForTimeout(1200);
  await shot(); // home screen

  const edgeMid = e => page.evaluate(i => {
    const E = G.board.edges[i], A = G.board.verts[E.a], B = G.board.verts[E.b];
    const svg = document.getElementById('board'), pt = svg.createSVGPoint();
    pt.x = (A.x + B.x) / 2 * S; pt.y = (A.y + B.y) / 2 * S;
    const p = pt.matrixTransform(svg.getScreenCTM());
    return { x: p.x, y: p.y };
  }, e);
  // open level number `num`, then build `part` (0..1) of its answer. For a win picture, `secs` and `moves` make the
  // win screen show a typical player's time and moves instead of the robot-fast ones of this script
  const play = async (num, part, secs, moves) => {
    const id = await page.evaluate(k => { const i = campaign().findIndex(l => levelNum(l, campaign().indexOf(l)) == k); startLevel(i); return campaign()[i].id; }, num);
    await page.waitForFunction(id => !document.querySelector('.overlay.open') && G.level && G.level.id === id, id, { timeout: 15000 });
    await page.waitForTimeout(800);
    if (await page.evaluate(() => document.getElementById('talk').classList.contains('talking'))) {
      await page.locator('#talk').tap().catch(() => {}); await page.waitForTimeout(200);
      await page.locator('#talk').tap().catch(() => {}); await page.waitForTimeout(600);
    }
    const sol = await page.evaluate(() => Array.from(G.solSt).map((v, i) => (v === 1 ? i : -1)).filter(i => i >= 0));
    const upto = Math.round(sol.length * part);
    for (const [j, e] of sol.slice(0, upto).entries()) {
      if (await page.evaluate(() => G.solved)) break;
      if (j === upto - 1 && part >= 1 && secs) { // just before the last fence: set the clock and the move count
        await page.evaluate(([s, m]) => { G.t0 = performance.now() - s * 1000; G.moves = Math.max(G.moves, m - 1); }, [secs, moves || 0]);
      }
      for (let k = 0; k < 3 && !(await page.evaluate(i => G.st[i] === 1 || G.solved, e)); k++) {
        const p = await edgeMid(e);
        await page.touchscreen.tap(p.x, p.y);
        await page.waitForFunction(i => G.st[i] === 1 || G.solved, e, { timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(150);
      }
    }
    return page.evaluate(() => G.level.name);
  };
  // [level, part built, win time in seconds, win moves]: the level 10 boss, typical time (its time star is 50 s, twice the typical player)
  for (const [num, part, secs, moves] of (process.argv[2] ? JSON.parse(process.argv[2]) : [[5, 0.5], [13, 0.4], [26, 0.3], [10, 1, 24, 31]])) {
    const name = await play(num, part, secs, moves);
    if (part >= 1) await page.waitForSelector('#winOv.open', { timeout: 15000 }).then(() => page.waitForTimeout(2500)).catch(() => {});
    await shot();
    console.log('shot-' + n + ': level ' + num + ' (' + name + ')');
  }
  await ctx.close();
}

(async () => {
  const only = ['cover', 'gifs'].includes(process.argv[2]) ? process.argv.splice(2, 1)[0] : null;
  if (only === 'gifs') return levelGifs([1, 2, 3]);
  const browser = await webkit.launch();
  try { await cover(browser); if (!only) { await shots(browser); levelGifs([1, 2, 3]); } }
  finally { await browser.close(); }
  console.log('pictures in ' + out);
})();
