// Record the game's home tune (Monster Parade) straight from the game, as a music bed for a video.
//   node tools/video/story/music.js [seconds]      -> videos/story-music.wav
// The music is made live in code, so it is copied from the game's speaker output, like the clips' sound.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..', '..'), secs = +(process.argv[2] || 62);
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, hasTouch: true, isMobile: true });
  await ctx.route(/script\.google\.com/, r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('stz:share', 'false');
    const A = window.__audio = { chunks: [], on: false, rate: 0 };
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      const r = orig.call(this, dest, ...rest);
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const c = this.context, sp = c.createScriptProcessor(4096, 2, 2), mute = c.createGain();
        mute.gain.value = 0; orig.call(this, sp); orig.call(sp, mute); orig.call(mute, c.destination);
        A.rate = c.sampleRate; A.keep = sp;
        sp.onaudioprocess = e => { if (A.on) A.chunks.push([e.playbackTime, new Float32Array(e.inputBuffer.getChannelData(0)), new Float32Array(e.inputBuffer.getChannelData(1))]); };
      }
      return r;
    };
  });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(root, 'Save_the_Baby_Zombies.html')).href, { waitUntil: 'load' });
  await page.waitForSelector('#titleOv.open', { timeout: 15000 });
  await page.touchscreen.tap(216, 320); // the first touch lets the sound start, as on a phone
  await page.evaluate(() => { Music.home(); window.__audio.on = true; });
  await page.waitForTimeout(secs * 1000);
  const b64 = await page.evaluate(() => {
    const A = window.__audio; A.on = false;
    const ch = A.chunks, first = ch[0][0], n = ch[0][1].length, total = Math.round((ch[ch.length - 1][0] - first) * A.rate) + n;
    const pcm = new Int16Array(total * 2);
    for (const [pt, l, r] of ch) { const o = Math.round((pt - first) * A.rate); for (let i = 0; i < n; i++) { pcm[2 * (o + i)] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[2 * (o + i) + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } }
    let s = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return { b64: btoa(s), rate: A.rate };
  });
  await browser.close();
  const pcm = Buffer.from(b64.b64, 'base64'), wav = Buffer.alloc(44);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(b64.rate, 24); wav.writeUInt32LE(b64.rate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length, 40);
  const out = path.join(root, 'videos', 'story-music.wav');
  fs.writeFileSync(out, Buffer.concat([wav, pcm]));
  console.log('made', path.relative(root, out), (pcm.length / 4 / b64.rate).toFixed(1), 's');
})().catch(e => { console.error(e); process.exit(1); });
