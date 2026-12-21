// Story Short, version 2 (drafts/video/story-v2-plan.md): animated scenes (scenes.html) + tight game clips + sound effects,
// all cut to the words of the voice.
//   node tools/video/story/align.js <voice.wav> <line starts>      first: when each word is said
//   node tools/video/story/edit2.js --voice <voice.wav> --words <words.json> --out story-v2 [--keep-scenes]
// lines.txt must say what the voice says. Needs the game clips (node tools/video/make.js story-<name>) and the sounds
// (node tools/video/story/sfx.js).
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..', '..'), VID = path.join(root, 'videos'), SFX = path.join(VID, 'sfx');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const voiceFile = path.resolve(arg('voice')), wordsFile = path.resolve(arg('words')), outName = arg('out', 'story-v2');
const log = (...a) => console.log('[edit2]', ...a);
const sh = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...o }); if (r.status) { console.error((r.stderr || '').slice(-4000)); throw new Error(cmd + ' failed'); } return r; };
const probe = f => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.trim();
const loud = f => { const e = sh('ffmpeg', ['-hide_banner', '-i', f, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']).stderr; return +JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)).input_i; };
const r2 = x => (+x).toFixed(2);

// ---------------------------------------------------------------- the words
const LINES = fs.readFileSync(path.join(__dirname, 'lines.txt'), 'utf8').trim().split(/\r?\n/);
const words = JSON.parse(fs.readFileSync(wordsFile, 'utf8').replace(/^﻿/, ''));
const norm = w => w.toLowerCase().replace(/[^a-z0-9'-]/g, '');
const byLine = LINES.map((_, i) => words.filter(w => w.line === i).sort((a, b) => a.t - b.t));
function W(line, word, nth = 1) { const hit = byLine[line].filter(w => norm(w.w) === norm(word))[nth - 1]; if (!hit) throw new Error(`word "${word}" (${nth}) not in line ${line + 1}`); return hit.t; }
const start = i => byLine[i][0].t - .05;
const voiceDur = probe(voiceFile), TOTAL = +(voiceDur + .9).toFixed(3);

// ---------------------------------------------------------------- the moments everything is tied to
const tThis = W(0, 'this', 2), L1 = start(1), L2 = start(2), L3 = start(3), L4 = start(4), L5 = start(5), L6 = start(6);
const tCute = W(2, 'cute'), hookedEnd = W(2, 'thought') - .25, ZAP2 = W(3, 'robots') + .55, tNew = W(4, 'new'), tCrazy = W(5, 'crazy');
const tPlay = W(6, 'play') - .05, tThink = W(6, 'think'), outroAt = tThink + .55;
const marks = n => { const f = path.join(VID, `story-${n}-marks.json`); const m = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; const o = {}; for (const k in m) o[k] = Array.isArray(m[k]) ? m[k] : m[k] / 1000; return o; };
const M = Object.fromEntries(['zap13', 'bolts4', 'babies8', 'tiny1', 'zero6', 'iron11', 'walk16', 'patrol21', 'gears26', 'lair', 'end'].map(n => [n, marks(n)]));

// ---------------------------------------------------------------- the animated scenes, drawn to the voice's timing
const rel = (t, a) => r2(t - a);
const slaps = [W(2, 'i'), W(2, 'like') + .05, W(2, 'game') + .1, W(2, "couldn't") + .05, W(2, 'playing')].map(t => rel(t, L2 - .03));
const SCENES = [
  ['hook', 0, tThis, { net: W(0, 'netflix'), turn: W(0, 'turned'), drawEnd: W(0, 'netflix') + .6 }],
  ['rule', L1, L2, { slither: W(1, 'slitherlink'), you: W(1, 'you'), loop: W(1, 'loop'), based: W(1, 'based'), gave: W(1, 'gave') }],
  ['hooked', L2 - .03, hookedEnd, {}],
  ['cute', hookedEnd, L3, { thought: W(2, 'thought'), why: W(2, 'why'), version: W(2, 'version'), cute: tCute }],
  ['transform', L3, L4, { squares: W(3, 'squares'), hexagon: W(3, 'hexagon'), loop: W(3, 'loop'), electric: W(3, 'electric'), fence: W(3, 'fence'), baby: W(3, 'baby'), evil: W(3, 'evil'), robots: W(3, 'robots'), zap: ZAP2 }],
  ['levels', L5, tCrazy, { one: W(5, 'one') }],
  ['outro', outroAt, TOTAL, {}],
];
const sceneFile = n => path.join(VID, `story-2-${n}.mp4`);
if (!process.argv.includes('--keep-scenes')) for (const [n, a, b, p] of SCENES) {
  const q = [`scene=${n}`, `dur=${r2(b - a + .05)}`, ...Object.entries(p).map(([k, v]) => `${k}=${rel(v, a)}`), n === 'hooked' ? `slaps=${slaps.join(',')}` : ''].filter(Boolean).join('&');
  log('drawing', n, q); sh('node', [path.join(__dirname, 'render.js'), 'scenes', q, '2-' + n], { stdio: 'inherit' });
}

// ---------------------------------------------------------------- the cut list
// kind: scene (an animation), game (a game clip, board cut out big over a blurred copy, slow push-in), full (whole screen)
const TWISTS = [['zero6', M.zero6.x + .3], ['iron11', M.iron11.tap - .2], ['walk16', M.walk16.moves + 2.5], ['patrol21', M.patrol21.moves + .7], ['gears26', M.gears26.spin - .3]];
const twStep = (L5 - tNew) / TWISTS.length;
const cuts = [
  [0, 'scene', 'hook'],
  [tThis, 'game', 'zap13', M.zap13.zap - .7],                      // "...into THIS": ZAP
  [L1, 'scene', 'rule'],
  [L2 - .03, 'scene', 'hooked'],
  [hookedEnd, 'scene', 'cute'],
  [L3, 'scene', 'transform'],
  [L4, 'game', 'bolts4', M.bolts4.drag - .05, 1.6],                // "And as you play": a fence going round, fast
  ...TWISTS.map(([c, f], i) => [tNew + i * twStep, 'game', c, f, 1.2]), // "new twists unlock": a quick look at each
  [L5, 'scene', 'levels'],
  [tCrazy, 'full', 'lair', M.lair.zoom - .15],                      // "crazy bonus level": the Lair zooms out
  [L6, 'full', 'end', M.end.card - .2],                             // the playtest on itch.io
  [tPlay, 'game', 'tiny1', M.tiny1.zap - (tThink + .05 - tPlay) * 1.5, 1.5], // "Play it...": a quick solve, ZAP on "think"
  [outroAt, 'scene', 'outro'],
];
const segs = cuts.map(([at, kind, clip, from = 0, speed = 1], i) => {
  const next = i + 1 < cuts.length ? cuts[i + 1][0] : TOTAL, s = { at: +at.toFixed(3), dur: +(next - at).toFixed(3), kind, clip, from: Math.max(0, from), speed };
  s.file = kind === 'scene' ? sceneFile(clip) : path.join(VID, `story-${clip}.mp4`);
  if (!fs.existsSync(s.file)) throw new Error('missing ' + s.file);
  if (s.dur <= .05) throw new Error(`cut ${i + 1} (${clip}) has no time`);
  if (kind === 'scene') s.from = 0;
  return s;
});

// ---------------------------------------------------------------- the words on screen
// pieces split by "|"; *yellow*; "#n" = the piece covers n spoken words; "~" at the end = timed but not shown
const CAPS = [
  'I saw this | old Japanese puzzle | on the Netflix show | and I turned it | into *THIS*',
  'So this puzzle | is called | Slitherlink~ | You draw | a *loop* | based on | the *numbers* | they gave you',
  "I really like | this game | I *couldn't stop* | playing | so I thought… | why not make | my own version | of it? | But *CUTE*",
  'I changed the squares | to *HEXAGONS* | and the loop | to an *electric fence* | that protects | *baby zombies* | from *evil robots*',
  'And as you play | new *twists* unlock',
  'There are | *30 levels* | plus one | *crazy bonus level* | at the end',
  'You can join | the *playtest* | on *itch.io* now#5 | Play it | and tell me | what you think',
];
const items = [];
CAPS.forEach((spec, li) => {
  const pieces = spec.split('|').map(p => p.trim()), ws = byLine[li];
  const counts = pieces.map(p => /#(\d+)$/.test(p) ? +p.match(/#(\d+)$/)[1] : p.replace(/[*~]/g, '').split(/\s+/).length), total = counts.reduce((a, b) => a + b, 0);
  if (total !== ws.length) throw new Error(`line ${li + 1}: captions have ${total} words, the voice ${ws.length}`);
  let k = 0;
  pieces.forEach((p, pi) => {
    const first = ws[k], lastW = ws[k + counts[pi] - 1]; k += counts[pi];
    const t0 = first.t - .05, t1 = Math.min(k < ws.length ? ws[k].t - .22 : Infinity, lastW.t + .7);
    if (!/~$/.test(p)) items.push({ t0, t1, cls: 'cap', y: 600, html: p.replace(/#\d+$/, '').replace(/\*([^*]+)\*/g, '<b>$1</b>') });
  });
});
const endSeg = segs.find(s => s.clip === 'end');
for (const it of items) if (it.t0 >= endSeg.at - .1 && it.t0 < endSeg.at + endSeg.dur) it.y = 170;
items.push({ t0: tThis + .55, t1: L1 - .1, cls: 'big', y: 110, html: 'ZAP!' });
items.push({ t0: ZAP2 + .02, t1: L4 - .05, cls: 'big', y: 110, html: 'ZAP!' });
items.push({ t0: tThink + .4, t1: outroAt - .02, cls: 'big', y: 110, html: 'ZAP!' });
items.push({ t0: tPlay, t1: TOTAL + 1, cls: 'tag', y: 64, html: '▶ Free playtest on <b>itch.io</b>' });
items.push({ t0: tThink + .75, t1: TOTAL + 1, cls: 'cap', y: 600, html: 'Thanks for <b>playing!</b> 💛' });
const TL = { items, flashes: [tThis - .02, ZAP2 - .01] };

// ---------------------------------------------------------------- the sound effects: [when, sound, dB, length (cut short)]
const cues = [];
const cue = (t, s, db = -10, len) => cues.push([t, s, db, len]);
// hook
cue(.05, 'pencil', -15, W(0, 'netflix') + .4); cue(W(0, 'netflix') - .1, 'whoosh_big', -11); cue(W(0, 'turned'), 'whoosh_big', -9); cue(tThis - .05, 'whoosh', -8);
// rule
for (let i = 0; i < 9; i++) cue(L1 + .05 + i * .07, 'tick', -17);
cue(W(1, 'slitherlink'), 'stamp', -6); cue(W(1, 'you') + .05, 'pencil', -15, W(1, 'loop') - W(1, 'you') + .3);
cue(W(1, 'based') + .05, 'whoosh', -16); for (let i = 0; i < 3; i++) cue(W(1, 'based') + .36 + i * .17, 'pop', -11);
cue(W(1, 'based') + .78, 'ding', -13); cue(W(1, 'gave'), 'whoosh', -16); cue(W(1, 'gave') + .28, 'pop', -11); cue(W(1, 'gave') + .4, 'ding', -13);
cue(W(1, 'gave') + .45, 'buzz', -11); cue(W(1, 'gave') + 1.0, 'chime', -13);
// hooked
slaps.forEach((s, i) => { cue(L2 - .03 + +s + .14, 'slap', -5); cue(L2 - .03 + +s + .14, 'pop', -17); });
// cute
cue(W(2, 'thought') - .05, 'sparkle', -15); cue(W(2, 'why') - .1, 'pencil', -15, W(2, 'version') - W(2, 'why') + .45); cue(tCute - .12, 'boing', -6); cue(tCute, 'sparkle', -12);
// transform
for (let i = 0; i < 9; i++) cue(W(3, 'squares') + i * .06, 'tick', -16);
cue(W(3, 'hexagon') - .3, 'whoosh_big', -10); cue(W(3, 'hexagon') + .4, 'pop', -13); cue(W(3, 'loop') + .05, 'ding', -16);
cue(W(3, 'electric') - .1, 'crackle', -8); cue(W(3, 'fence'), 'crackle', -11);
for (let i = 0; i < 3; i++) cue(W(3, 'baby') + .13 + i * .12, 'pop', -8);
cue(W(3, 'evil') - .1, 'whir', -8); cue(W(3, 'robots'), 'pop', -14); cue(ZAP2, 'zap', -4); cue(ZAP2, 'slam', -9);
// game part
cue(L4, 'whoosh', -12); TWISTS.forEach((_, i) => cue(tNew + i * twStep - .05, 'whoosh', -12));
for (let i = 0; i < 10; i++) cue(L5 + .05 + i * .084, 'tick', -17);
cue(W(5, 'one') - .2, 'whoosh_big', -11); cue(W(5, 'one'), 'slam', -4); cue(tCrazy - .05, 'whoosh', -10);
cue(L6, 'pop', -10); cue(tPlay - .05, 'whoosh', -11); cue(outroAt - .05, 'whoosh', -12); cue(TOTAL - 1.25, 'pencil', -17, 1.2);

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
    if (key !== last || i === 0) { if (i > 0) list.push([`w${files - 1}.png`, count]); await page.screenshot({ path: path.join(tmp, `w${files}.png`), omitBackground: true }); files++; count = 0; last = key; }
    count++;
  }
  list.push([`w${files - 1}.png`, count]);
  await browser.close();
  fs.writeFileSync(path.join(tmp, 'words.txt'), list.map(([f, c]) => `file '${f}'\nduration ${(c / FPS).toFixed(6)}\n`).join('') + `file '${list[list.length - 1][0]}'\n`);
  log('words layer:', files, 'pictures for', n, 'frames');
}

// ---------------------------------------------------------------- pictures of one cut
function picture(s, k, i) {
  const take = `[${k}:v]tpad=stop_mode=clone:stop_duration=20,trim=start=${s.from.toFixed(3)}:duration=${(s.dur * s.speed + .1).toFixed(3)},setpts=(PTS-STARTPTS)/${s.speed},fps=60,trim=duration=${s.dur.toFixed(3)}`;
  const D = s.dur.toFixed(3);
  if (s.kind === 'scene') return [`${take},setsar=1,format=yuv420p[v${i}]`];
  // a ZAP inside this cut shakes the picture
  const z = M[s.clip] && M[s.clip].zap != null ? (M[s.clip].zap - s.from) / s.speed : -9, sx = z > 0 && z < s.dur ? `+if(between(t,${z.toFixed(3)},${(z + .35).toFixed(3)}),16*sin((t-${z.toFixed(3)})*97)*(1-(t-${z.toFixed(3)})/0.35),0)` : '';
  if (s.kind === 'full') return [`${take},scale=w='trunc(1080*(1+0.05*t/${D})/2)*2':h=-2:eval=frame,crop=1080:1920:(iw-1080)/2:(ih-1920)/2,setsar=1,format=yuv420p[v${i}]`];
  // game: the board, cut out big, over a blurred copy of the same clip
  const b = M[s.clip].board, bw = b[2] - b[0], bh = b[3] - b[1], kz = Math.max(1, Math.min(1.55, 400 / bw, 360 / bh));
  const cw = Math.round(432 / kz * 2.5 / 2) * 2, chh = Math.round(560 / kz * 2.5 / 2) * 2, cx = (b[0] + b[2]) / 2 * 2.5, cy = (b[1] + b[3]) / 2 * 2.5;
  const x = Math.round(Math.max(0, Math.min(1080 - cw, cx - cw / 2)) / 2) * 2, y = Math.round(Math.max(0, Math.min(1920 - chh, cy - chh / 2)) / 2) * 2;
  const fgH = Math.round(1080 * chh / cw / 2) * 2;
  return [`${take},split[a${i}][b${i}]`,
    `[b${i}]crop=486:864:(iw-486)/2:${Math.round(Math.max(0, Math.min(1920 - 864, cy - 432)))},scale=1080:1920,boxblur=28:2,eq=brightness=-0.1[bg${i}]`,
    `[a${i}]crop=${cw}:${chh}:${x}:${y},scale=1080:${fgH},scale=w='trunc(1080*(1+0.06*t/${D})/2)*2':h=-2:eval=frame[fg${i}]`,
    `[bg${i}][fg${i}]overlay=x='(W-w)/2${sx}':y='825-h/2${sx ? sx.replace('sin', 'cos') : ''}':eval=frame,setsar=1,format=yuv420p[v${i}]`];
}

// ---------------------------------------------------------------- put it all together
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-edit2-'));
  await drawWords(tmp);
  const music = path.join(VID, 'story-music.wav');
  const vGain = -16 - loud(voiceFile), mGain = -26 - loud(music);
  const inputs = [], fc = []; let nIn = 0;
  const input = (f, pre = []) => { inputs.push(...pre, '-i', f); return nIn++; };
  segs.forEach((s, i) => { s.k = input(s.file); fc.push(...picture(s, s.k, i)); });
  fc.push(segs.map((_, i) => `[v${i}]`).join('') + `concat=n=${segs.length}:v=1:a=0[base]`);
  const w = input(path.join(tmp, 'words.txt'), ['-f', 'concat', '-safe', '0']);
  fc.push(`[${w}:v]format=rgba,scale=1080:1920,fps=60[wl]`, `[base][wl]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`);
  // sound: voice; the game clips' own sounds; the effects; the music ducked under the voice
  const vi = input(voiceFile);
  fc.push(`[${vi}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vGain.toFixed(2)}dB,apad,atrim=0:${TOTAL}[voice]`, `[voice]asplit=2[voiceA][voiceB]`);
  const parts = [];
  segs.forEach((s, i) => {
    if (s.kind === 'scene') return;
    const d = Math.round(s.at * 1000), tempo = s.speed !== 1 ? `,atempo=${s.speed}` : '';
    fc.push(`[${s.k}:a]atrim=${s.from.toFixed(3)}:${(s.from + s.dur * s.speed).toFixed(3)},asetpts=PTS-STARTPTS${tempo},aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, s.dur - .06).toFixed(3)}:d=0.06,adelay=${d}|${d},volume=-10dB[g${i}]`);
    parts.push(`[g${i}]`);
  });
  const sfxIn = {};
  cues.forEach(([t, name, db, len], i) => {
    if (sfxIn[name] == null) sfxIn[name] = input(path.join(SFX, name + '.wav'));
    const d = Math.max(0, Math.round(t * 1000)), cut = len ? `,atrim=0:${len.toFixed(3)},afade=t=out:st=${Math.max(0, len - .08).toFixed(3)}:d=0.08` : '';
    fc.push(`[i${i}]asetpts=PTS-STARTPTS${cut},aformat=channel_layouts=stereo,volume=${db}dB,adelay=${d}|${d}[x${i}]`);
    parts.push(`[x${i}]`);
  });
  // each sound file is used by several cues: split it
  const uses = {}; cues.forEach(([, n]) => uses[n] = (uses[n] || 0) + 1);
  for (const [n, k] of Object.entries(sfxIn)) { const labels = []; cues.forEach(([, m], i) => { if (m === n) labels.push(`[i${i}]`); }); fc.push(`[${k}:a]asplit=${uses[n]}${labels.join('')}`); }
  fc.push(parts.join('') + `amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${TOTAL}[fx]`);
  const mi = input(music);
  fc.push(`[${mi}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${TOTAL},volume=${mGain.toFixed(2)}dB,afade=t=out:st=${(TOTAL - 1).toFixed(2)}:d=1[mraw]`,
    `[mraw][voiceB]sidechaincompress=threshold=0.05:ratio=3:attack=20:release=350:makeup=1[music]`,
    `[voiceA][fx][music]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);
  fs.writeFileSync(path.join(tmp, 'graph.txt'), fc.join(';\n'));
  const out = path.join(VID, outName + '.mp4');
  log('cutting', segs.length, 'shots,', cues.length, 'sound effects,', TOTAL.toFixed(1), 's');
  sh('ffmpeg', ['-hide_banner', '-y', ...inputs, '-filter_complex_script', path.join(tmp, 'graph.txt'), '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '60',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', TOTAL.toFixed(3), out]);
  sh('ffmpeg', ['-hide_banner', '-y', '-ss', (tThis + .8).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '2', path.join(VID, outName + '-cover.jpg')]);
  fs.writeFileSync(path.join(VID, outName + '-cuts.json'), JSON.stringify(segs.map(({ at, dur, kind, clip, from, speed }) => ({ at, dur, kind, clip, from: +from.toFixed(2), speed })), null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  log('made', path.relative(root, out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
