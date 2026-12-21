// Draw an animation page frame by frame and make it an MP4 (1080 x 1920, 60 fps, no sound).
//   node tools/video/story/render.js morph        -> videos/story-morph.mp4  (page: tools/video/story/morph.html)
//   node tools/video/story/render.js paper "dur=4&full=1" paper-hook   -> videos/story-paper-hook.mp4 (times in the address)
// The page must have a render(t) function (t in seconds) and a DUR constant (its length in seconds).
// Frames are drawn one at a time, so the animation is perfectly smooth however slow the computer is.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');

const name = process.argv[2] || 'morph', query = process.argv[3] || '', outName = process.argv[4] || name, FPS = 60;
const root = path.join(__dirname, '..', '..', '..');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--force-device-scale-factor=2.5', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
  await page.goto(pathToFileURL(path.join(__dirname, name + '.html')).href + (query ? '?' + query : ''), { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]));
  const dur = await page.evaluate(() => DUR), n = Math.round(dur * FPS);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-anim-'));
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => render(t), i / FPS);
    await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, '0')}.png`) });
  }
  await browser.close();
  const out = path.join(root, 'videos', 'story-' + outName + '.mp4');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-y', '-framerate', String(FPS), '-i', 'f%04d.png', '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', out], { cwd: tmp, encoding: 'utf8' });
  if (r.status) { console.error(r.stderr.slice(-2000)); process.exit(1); }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('made', path.relative(root, out), n, 'frames');
})().catch(e => { console.error(e); process.exit(1); });
