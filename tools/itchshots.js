// Pictures for the itch.io page: node tools/itchshots.js
// Writes into itch/: cover.png (1260 x 1000, itch.io's 630 x 500 cover at double size) and phone screenshots
// shot-1.png ... from the built game in the Safari engine at iPhone 14 size.
// Play data is switched off and the Google Sheet address is blocked, so nothing reaches the designer's sheet.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0'; // see browsertest.js
const { webkit, devices } = require('playwright');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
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

async function cover(browser) {
  const { ctx, page } = await open(browser, { viewport: { width: 630, height: 500 }, deviceScaleFactor: 2 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.home-menu,#resetGo{visibility:hidden!important}' });
  await still(page);
  await page.screenshot({ path: path.join(out, 'cover.png') });
  await ctx.close();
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
  const play = async (num, part) => { // open level number `num`, then build `part` (0..1) of its answer
    const id = await page.evaluate(k => { const i = campaign().findIndex(l => levelNum(l, campaign().indexOf(l)) == k); startLevel(i); return campaign()[i].id; }, num);
    await page.waitForFunction(id => !document.querySelector('.overlay.open') && G.level && G.level.id === id, id, { timeout: 15000 });
    await page.waitForTimeout(800);
    if (await page.evaluate(() => document.getElementById('talk').classList.contains('talking'))) {
      await page.locator('#talk').tap().catch(() => {}); await page.waitForTimeout(200);
      await page.locator('#talk').tap().catch(() => {}); await page.waitForTimeout(600);
    }
    const sol = await page.evaluate(() => Array.from(G.solSt).map((v, i) => (v === 1 ? i : -1)).filter(i => i >= 0));
    const upto = Math.round(sol.length * part);
    for (const e of sol.slice(0, upto)) {
      if (await page.evaluate(() => G.solved)) break;
      for (let k = 0; k < 3 && !(await page.evaluate(i => G.st[i] === 1 || G.solved, e)); k++) {
        const p = await edgeMid(e);
        await page.touchscreen.tap(p.x, p.y);
        await page.waitForFunction(i => G.st[i] === 1 || G.solved, e, { timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(150);
      }
    }
    return page.evaluate(() => G.level.name);
  };
  for (const [num, part] of (process.argv[2] ? JSON.parse(process.argv[2]) : [[5, 0.5], [13, 0.4], [26, 0.3], [9, 1]])) {
    const name = await play(num, part);
    if (part >= 1) await page.waitForSelector('#winOv.open', { timeout: 15000 }).then(() => page.waitForTimeout(2500)).catch(() => {});
    await shot();
    console.log('shot-' + n + ': level ' + num + ' (' + name + ')');
  }
  await ctx.close();
}

(async () => {
  const browser = await webkit.launch();
  try { await cover(browser); await shots(browser); }
  finally { await browser.close(); }
  console.log('pictures in ' + out);
})();
