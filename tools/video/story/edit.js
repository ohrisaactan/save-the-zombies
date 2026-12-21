// Cut the story Short ("I turned a 1989 Japanese puzzle into a cozy zombie game") to the voice.
//   node tools/video/story/align.js my.wav <line starts>  first: when each word is said (my-words.json)
//   node tools/video/story/edit.js --voice my.wav --words my-words.json --out story-v1
// Needs the clips first: node tools/video/make.js story-<name> for each shot list in tools/video/shots/story-*.js,
// node tools/video/story/music.js and node tools/video/story/render.js morph (the paper shots are drawn here).
// Words: a list of {w, t, line} (t in seconds, line = the line of lines.txt), as tools/video/story/tts.ps1 writes.
// Every cut, caption and label is tied to a word of the script, so a new voice recording re-times everything.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..', '..'), VID = path.join(root, 'videos');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const voiceFile = path.resolve(arg('voice', path.join(VID, 'story-scratch.wav')));
const wordsFile = path.resolve(arg('words', path.join(VID, 'story-scratch-words.json')));
const outName = arg('out', 'story-draft');
const log = (...a) => console.log('[edit]', ...a);
const sh = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...o }); if (r.status) { console.error((r.stderr || '').slice(-4000)); throw new Error(cmd + ' failed'); } return r; };
const probe = f => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.trim();
const loud = f => { const e = sh('ffmpeg', ['-hide_banner', '-i', f, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']).stderr; return +JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)).input_i; };

// ---------------------------------------------------------------- the voice and its words
const LINES = fs.readFileSync(path.join(__dirname, 'lines.txt'), 'utf8').trim().split(/\r?\n/);
const words = JSON.parse(fs.readFileSync(wordsFile, 'utf8').replace(/^﻿/, ''));
const norm = w => w.toLowerCase().replace(/[^a-z0-9'-]/g, '');
const byLine = LINES.map((_, i) => words.filter(w => w.line === i).sort((a, b) => a.t - b.t));
byLine.forEach((ws, i) => { if (!ws.length) throw new Error('no words for line ' + (i + 1)); });
// extra breathing room after some lines (seconds), for a voice that is not paced yet. The designer's own cut is: none.
const GAP = {};
const extra = i => { let s = 0; for (let k = 0; k < i; k++) s += GAP[k] || 0; return s; };
const lineStart = i => byLine[i][0].t + extra(i);
function W(line, word, nth = 1) { // when a word of the script is said (on the spread-out timeline)
  const hit = byLine[line].filter(w => norm(w.w) === norm(word))[nth - 1];
  if (!hit) throw new Error(`word "${word}" (${nth}) not found in line ${line + 1}`);
  return hit.t + extra(line);
}
const voiceDur = probe(voiceFile), TOTAL = +(voiceDur + extra(LINES.length) + .8).toFixed(3);

// ---------------------------------------------------------------- the clips and their marked moments
const marks = n => { const f = path.join(VID, `story-${n}-marks.json`); const m = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; const o = {}; for (const k in m) o[k] = Array.isArray(m[k]) ? m[k] : m[k] / 1000; return o; };
const M = Object.fromEntries(['zap13', 'bolts4', 'babies8', 'tiny1', 'zero6', 'iron11', 'walk16', 'patrol21', 'gears26', 'lair', 'end'].map(n => [n, marks(n)]));

// ---------------------------------------------------------------- the paper shots, drawn to the voice's timing
const tThis = W(0, 'this', 2), L1 = lineStart(1), L2 = lineStart(2), tSquares = W(3, 'squares');
const r2 = x => x.toFixed(2);
const renders = [
  ['paper', `dur=${r2(tThis + .1)}&full=1&z0=1&z1=1.12`, 'paper-hook'],
  ['paper', `dur=${r2(L2 - L1 + .1)}&draw0=${r2(W(1, 'draw') - L1)}&draw1=${r2(W(1, 'loop') + .9 - L1)}&three=${r2(W(1, 'box') - L1)}&one=${r2(W(1, 'lines') - L1)}&z0=1.1&z1=1`, 'paper-rule'],
  ['paper', `dur=${r2(tSquares - L2 + .1)}&full=1&cute=${r2(W(2, 'cute') - L2)}&z0=1.12&z1=1`, 'paper-cute'],
];
if (!process.argv.includes('--keep-paper')) for (const [page, q, out] of renders) { log('drawing', out); sh('node', [path.join(__dirname, 'render.js'), page, q, out], { stdio: 'inherit' }); }

// ---------------------------------------------------------------- the cut list: [when, clip, from (s in the clip), zoom]
// zoom: a number (1 = the whole phone screen), or left out to frame the clip's board
// the twists, one quick look each with no words (about 0.6 s): spread from "as you PLAY" to the next line
const TWISTS = [['zero6', M.zero6.x + .3], ['iron11', M.iron11.tap - .25], ['walk16', M.walk16.moves + 2.4], ['patrol21', M.patrol21.moves + .6], ['gears26', (M.gears26.spin ?? M.gears26.moves + 1) - .35]];
const tw0 = W(4, 'play'), twStep = (lineStart(5) - tw0) / TWISTS.length;
const ZAP2 = W(3, 'robots') + .65;                              // the second ZAP: just after "evil robots"
const cuts = [
  [0, 'paper-hook', 0, 1],
  [tThis, 'zap13', M.zap13.zap - .75],                        // "...and I turned it into THIS": the fence closes, ZAP
  [L1, 'paper-rule', 0, 1],                                    // Slitherlink on paper: the loop, the 3 and the 1
  [L2, 'paper-cute', 0, 1],                                    // "I couldn't stop playing it" ... a baby zombie pops up: "But cute"
  [tSquares, 'morph', 0, 1],                                   // squares -> hexagons
  [W(3, 'loop'), 'bolts4', M.bolts4.drag - .1],                // the loop -> an electric fence
  [W(3, 'baby'), 'babies8', M.babies8.zap - (ZAP2 - W(3, 'baby'))], // baby zombies inside, the robots get zapped
  ...TWISTS.map(([clip, from], i) => [tw0 + i * twStep, clip, from]), // "new twists unlock"
  [lineStart(5), 'tiny1', M.tiny1.drag - .2],                  // thirty levels...
  [W(5, 'crazy'), 'lair', M.lair.zoom - .1, 1],                // ...plus one crazy bonus level
  [lineStart(6), 'end', M.end.card - .35, 1],                  // the playtest on itch.io
];
const FILE = n => path.join(VID, `story-${n}.mp4`);
const segs = [];
cuts.forEach(([at, clip, from, zoom], i) => {
  const next = i + 1 < cuts.length ? cuts[i + 1][0] : TOTAL;
  if (from === '+') { const p = segs[segs.length - 1]; from = p.from + (at - p.at); }
  const s = { at: +at.toFixed(3), dur: +(next - at).toFixed(3), clip, from: Math.max(0, from), zoom };
  if (!fs.existsSync(FILE(clip))) throw new Error('missing clip ' + FILE(clip));
  if (s.dur <= .05) throw new Error(`cut ${i + 1} (${clip}) has no time: the cut after it comes too soon`);
  segs.push(s);
});
// the crop window (1080 x 1920 frame) for a zoom: frame the board in the upper middle, captions go below it
function crop(s) {
  let k = s.zoom, bx = 216, by = 384, ty = 384;
  const b = M[s.clip] && M[s.clip].board;
  if (b && (k == null || k === 'punch')) {
    const bw = b[2] - b[0], bh = b[3] - b[1];
    const fit = Math.max(1, Math.min(1.75, 370 / bw, 330 / bh));
    k = k === 'punch' ? fit * 1.35 : fit; bx = (b[0] + b[2]) / 2; by = (b[1] + b[3]) / 2; ty = 300;
  }
  if (typeof k !== 'number') k = 1;
  const w = Math.round(1080 / k / 2) * 2, h = Math.round(1920 / k / 2) * 2;
  const x = Math.round(Math.max(0, Math.min(1080 - w, bx * 2.5 - 216 * 2.5 / k)) / 2) * 2, y = Math.round(Math.max(0, Math.min(1920 - h, by * 2.5 - ty * 2.5 / k)) / 2) * 2;
  return { w, h, x, y, k };
}
// when something marked in a clip shows on the final timeline (to time the ZAP! labels)
const when = (clip, t) => { const s = segs.find(s => s.clip === clip && t >= s.from && t < s.from + s.dur); return s ? s.at + (t - s.from) : null; };

// ---------------------------------------------------------------- the words on screen
// captions: each line of the script in short pieces ("|"), key words in *stars* (yellow). Each piece shows from its first word.
// "#n" at the end of a piece: it covers n spoken words (itch.io is said "itch dot io")
const CAPS = [
  'I saw this | old Japanese puzzle | on the Netflix show | and I turned it | into *THIS*',
  "It's called | *SLITHERLINK* | You draw | one loop | and the number | in each box | tells you | how many lines | go around it",
  "I couldn't | stop playing it | so I thought… | why not make | my own version? | But *CUTE*",
  'I changed the squares | to *HEXAGONS* | and the loop | to an *electric fence* | that protects | *baby zombies* | from *evil robots*',
  'And as you play | new *twists* unlock',
  'There are | *30 levels* | plus one | *crazy bonus level* | at the end',
  'You can join | the *playtest* | on *itch.io* now#5 | Play it | and tell me | what you think',
];
const items = [];
CAPS.forEach((spec, li) => {
  const pieces = spec.split('|').map(p => p.trim()), ws = byLine[li];
  const counts = pieces.map(p => /#(\d+)$/.test(p) ? +p.match(/#(\d+)$/)[1] : p.replace(/\*/g, '').split(/\s+/).length);
  pieces.forEach((p, i) => { pieces[i] = p.replace(/#\d+$/, ''); }), total = counts.reduce((a, b) => a + b, 0);
  if (total !== ws.length) log(`line ${li + 1}: captions have ${total} words, the voice ${ws.length}; timing by share`);
  let k = 0;
  pieces.forEach((p, pi) => {
    const first = total === ws.length ? ws[k] : ws[Math.floor(k / total * ws.length)];
    const lastW = total === ws.length ? ws[k + counts[pi] - 1] : ws[Math.min(ws.length - 1, Math.floor((k + counts[pi]) / total * ws.length) - 1)];
    k += counts[pi];
    const t0 = first.t + extra(li) - .05, nextT = pi + 1 < pieces.length ? (total === ws.length ? ws[k].t : ws[Math.floor(k / total * ws.length)].t) + extra(li) - .05 : Infinity;
    const t1 = Math.min(nextT, lastW.t + extra(li) + .75);
    items.push({ t0, t1, cls: 'cap', y: 600, html: p.replace(/\*([^*]+)\*/g, '<b>$1</b>') });
  });
});
items.push({ t0: 0, t1: tThis - .05, cls: 'title', y: 70, html: 'Netflix puzzle<br><b>→</b> my own game' });
items.push({ t0: W(1, 'slitherlink') - .05, t1: W(1, 'loop'), cls: 'tag', y: 150, html: 'Japan · 1989' });
for (const [clip, t] of [['zap13', M.zap13.zap], ['babies8', M.babies8.zap]]) for (const s of segs.filter(s => s.clip === clip)) {
  if (t >= s.from && t < s.from + s.dur) items.push({ t0: s.at + (t - s.from) + .05, t1: Math.min(s.at + s.dur, s.at + (t - s.from) + 1.1) - .05, cls: 'big', y: 110, html: 'ZAP!' });
}
// on the end card the captions go up top, clear of the Play button
const endSeg = segs.find(s => s.clip === 'end');
for (const it of items) if (it.cls === 'cap' && it.t0 >= endSeg.at - .1 && it.t0 < endSeg.at + endSeg.dur) it.y = 170;
// and when the voice is done: a thank-you
items.push({ t0: W(6, 'think') + .8, t1: TOTAL + 1, cls: 'cap', y: 170, html: 'Thanks for <b>playing!</b> 💛' });
const TL = { items, flashes: [tThis - .02] };

// ---------------------------------------------------------------- draw the words layer (see-through frames)
async function drawWords(tmp) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ channel: 'msedge', args: ['--force-device-scale-factor=2.5', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
  await page.goto(pathToFileURL(path.join(__dirname, 'captions.html')).href, { waitUntil: 'load' });
  await page.evaluate(tl => { window.TL = tl; return document.fonts.ready; }, TL);
  await page.evaluate(() => { document.getElementById('root').innerHTML = '<div class="t cap">x<b>y</b></div>'; return document.fonts.load('700 38px Fredoka'); });
  const FPS = 30, n = Math.ceil(TOTAL * FPS), list = [];
  let last = null, count = 0, files = 0;
  for (let i = 0; i < n; i++) {
    const key = await page.evaluate(t => render(t), i / FPS);
    if (key !== last || i === 0) {
      if (last !== null || i > 0) list.push([`w${files - 1}.png`, count]);
      await page.screenshot({ path: path.join(tmp, `w${files}.png`), omitBackground: true });
      files++; count = 0; last = key;
    }
    count++;
  }
  list.push([`w${files - 1}.png`, count]);
  await browser.close();
  let txt = list.map(([f, c]) => `file '${f}'\nduration ${(c / FPS).toFixed(6)}\n`).join('') + `file '${list[list.length - 1][0]}'\n`;
  fs.writeFileSync(path.join(tmp, 'words.txt'), txt);
  log('words layer:', files, 'pictures for', n, 'frames');
}

// ---------------------------------------------------------------- put it all together
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-edit-'));
  await drawWords(tmp);
  const music = path.join(VID, 'story-music.wav');
  const vGain = -16 - loud(voiceFile), mGain = fs.existsSync(music) ? -31 - loud(music) : 0;
  log('voice gain', vGain.toFixed(1), 'dB, music gain', mGain.toFixed(1), 'dB');
  const inputs = [], fc = [];
  let nInputs = 0;
  const input = (f, pre = []) => { inputs.push(...pre, '-i', f); return nInputs++; };
  // pictures
  segs.forEach((s, i) => {
    const k = input(FILE(s.clip)), c = crop(s);
    fc.push(`[${k}:v]tpad=stop_mode=clone:stop_duration=20,trim=start=${s.from.toFixed(3)}:duration=${s.dur.toFixed(3)},setpts=PTS-STARTPTS,fps=60,crop=${c.w}:${c.h}:${c.x}:${c.y},scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p[v${i}]`);
    s.k = k;
  });
  fc.push(segs.map((s, i) => `[v${i}]`).join('') + `concat=n=${segs.length}:v=1:a=0[base]`);
  const w = input(path.join(tmp, 'words.txt'), ['-f', 'concat', '-safe', '0']);
  fc.push(`[${w}:v]format=rgba,scale=1080:1920,fps=60[wl]`, `[base][wl]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`);
  // sound: the voice line by line (spread out), the clips' game sounds, the music ducked under the voice
  const vi = input(voiceFile);
  fc.push(`[${vi}:a]asplit=${LINES.length}` + LINES.map((_, i) => `[vl${i}]`).join(''));
  LINES.forEach((_, i) => {
    const a = Math.max(0, byLine[i][0].t - .12), b = i + 1 < LINES.length ? byLine[i + 1][0].t - .12 : voiceDur, d = Math.round((a + extra(i)) * 1000);
    fc.push(`[vl${i}]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,adelay=${d}|${d},volume=${vGain.toFixed(2)}dB[vo${i}]`);
  });
  fc.push(LINES.map((_, i) => `[vo${i}]`).join('') + `amix=inputs=${LINES.length}:normalize=0,apad,atrim=0:${TOTAL}[voice]`, `[voice]asplit=2[voiceA][voiceB]`);
  const sfx = [];
  segs.forEach((s, i) => {
    if (/^paper|^morph/.test(s.clip)) return;
    const d = Math.round(s.at * 1000);
    fc.push(`[${s.k}:a]atrim=${s.from.toFixed(3)}:${(s.from + s.dur).toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, s.dur - .05).toFixed(3)}:d=0.05,adelay=${d}|${d},volume=-9dB[sx${i}]`);
    sfx.push(`[sx${i}]`);
  });
  fc.push(sfx.join('') + `amix=inputs=${sfx.length}:normalize=0,apad,atrim=0:${TOTAL}[sfx]`);
  let mix = `[voiceA][sfx]`, nIn = 2;
  if (fs.existsSync(music)) {
    const mi = input(music);
    fc.push(`[${mi}:a]aresample=48000,atrim=0:${TOTAL},volume=${mGain.toFixed(2)}dB,afade=t=out:st=${(TOTAL - 1.2).toFixed(2)}:d=1.2[mraw]`,
      `[mraw][voiceB]sidechaincompress=threshold=0.04:ratio=4:attack=30:release=450:makeup=1[music]`);
    mix += '[music]'; nIn = 3;
  }
  fc.push(`${mix}amix=inputs=${nIn}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);
  fs.writeFileSync(path.join(tmp, 'graph.txt'), fc.join(';\n'));
  const out = path.join(VID, outName + '.mp4');
  log('cutting', segs.length, 'shots,', TOTAL.toFixed(1), 's');
  sh('ffmpeg', ['-hide_banner', '-y', ...inputs, '-filter_complex_script', path.join(tmp, 'graph.txt'), '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '60',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', TOTAL.toFixed(3), out]);
  // the cover: just after the paper snaps into the game
  sh('ffmpeg', ['-hide_banner', '-y', '-ss', (tThis + .9).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '2', path.join(VID, outName + '-cover.jpg')]);
  fs.writeFileSync(path.join(VID, outName + '-cuts.json'), JSON.stringify(segs.map(({ at, dur, clip, from, zoom }) => ({ at, dur, clip, from: +from.toFixed(2), zoom })), null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  log('made', path.relative(root, out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
