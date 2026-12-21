// Test pictures of an animation page at a few moments, side by side in one image (to check a scene without rendering it).
//   node tools/video/story/stills.js scenes "scene=hook&dur=4.5&net=2.3&turn=3.8" 0,1,2.4,3,4.3 out.jpg
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');
const [name, query, times, out] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--force-device-scale-factor=1', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(pathToFileURL(path.join(__dirname, name + '.html')).href + '?' + query, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-still-')), ts = times.split(',').map(Number);
  for (const [i, t] of ts.entries()) { await page.evaluate(t => render(t), t); await page.screenshot({ path: path.join(tmp, `s${i}.png`) }); }
  await browser.close();
  if (errs.length) console.log('page errors:', errs.join(' | '));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', 's%d.png', '-vf', `scale=216:384,tile=${ts.length}x1:padding=4:color=white`, '-frames:v', '1', path.resolve(out)], { cwd: tmp, encoding: 'utf8' });
  if (r.status) console.error(r.stderr);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('made', out);
})().catch(e => { console.error(e); process.exit(1); });
