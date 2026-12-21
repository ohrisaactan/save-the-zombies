// Story Short, version 3: calm. Paper on a desk and a pencil for the story (scenes3.html), the real game for the game:
// one slow camera move per shot, captions that fade, only a few real sounds (pencil, the game's own sounds).
// (v2, edit2.js, had a sound and an effect on every word: too busy.)
//   node tools/video/story/align.js <voice.wav> <line starts>      first: when each word is said
//   node tools/video/story/edit3.js --voice <voice.wav> --words <words.json> --out story-v3 [--keep-scenes]
// lines.txt must say what the voice says. Needs the game clips (node tools/video/make.js story-<name>) and the sounds
// (node tools/video/story/sfx.js).
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..', '..'), VID = path.join(root, 'videos'), SFX = path.join(VID, 'sfx');
const GIF = path.join(VID, 'gif-cat-typing.mp4');
// more meme GIFs from the designer: they slide up into the middle on a line and fly off up (looped while on screen) // "why not make my own version of it?" (the designer's cat-typing GIF; GIFBOX in scenes3.html: centre 216,345, 360 x 292 -> 900 x 730 px at 90,498)
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const voiceFile = path.resolve(arg('voice')), wordsFile = path.resolve(arg('words')), outName = arg('out', 'story-v3');
const log = (...a) => console.log('[edit3]', ...a);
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
const voiceDur = probe(voiceFile), TOTAL = +(voiceDur + 1.4).toFixed(3); // ends on the itch.io card

// ---------------------------------------------------------------- the moments everything is tied to
const tThis = W(0, 'this', 2), L1 = start(1), L2 = start(2), L3 = start(3), L4 = start(4), L5 = start(5), L6 = start(6);
const endAt = start(6); // the end card comes in on "You can join the playtest"
const tCute = W(2, 'cute'), hookedEnd = W(2, 'thought') - .25, ZAP2 = W(3, 'robots') + .55, tFrom = W(3, 'from') - .05, tNew = W(4, 'new'), tCrazy = W(5, 'crazy');
const marks = n => { const f = path.join(VID, `story-${n}-marks.json`); const m = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; const o = {}; for (const k in m) o[k] = Array.isArray(m[k]) ? m[k] : m[k] / 1000; return o; };
const M = Object.fromEntries(['zap13', 'bolts4', 'babies8', 'tiny1', 'zero6', 'iron11', 'walk16', 'patrol21', 'gears26', 'lair', 'end', 'levels'].map(n => [n, marks(n)]));

// ---------------------------------------------------------------- the animated scenes, drawn to the voice's timing
const rel = (t, a) => r2(t - a);
const SCENES = [
  ['hook', 0, tThis, { ...Object.fromEntries(['i', 'saw', 'this', 'old', 'japanese', 'puzzle'].map((w, i) => ['w' + i, W(0, w)])), typeEnd: W(0, 'on') - .12, drawStart: W(0, 'show'), drawEnd: W(0, 'turned') }],
  ['rule', L1, L2, { you: W(1, 'you'), drawEnd: W(1, 'you') + 1.2, numbers: W(1, 'numbers'), gave: W(1, 'clues') }], // the 1's side lights up on "clues"
  ['hooked', L2 - .03, hookedEnd, {}],
  ['cute', hookedEnd, L3, { gifIn: W(2, 'why') - .25, gifOut: tCute - .5, cute: tCute }],
  ['transform', L3, L4, { squares: W(3, 'squares'), hexagon: W(3, 'hexagons'), electric: W(3, 'electric'), baby: W(3, 'baby'), robots: W(3, 'robots'), zap: ZAP2 }],
];
const sceneFile = n => path.join(VID, `story-3-${n}.mp4`);
if (!process.argv.includes('--keep-scenes')) for (const [n, a, b, p] of SCENES) {
  const q = [`scene=${n}`, `dur=${r2(b - a + .05)}`, ...Object.entries(p).map(([k, v]) => `${k}=${rel(v, a)}`)].join('&');
  log('drawing', n, q); sh('node', [path.join(__dirname, 'render.js'), 'scenes3', q, '3-' + n], { stdio: 'inherit' });
}

// ---------------------------------------------------------------- the cut list
// kind: scene (an animation), game (a game clip, board cut out big over a blurred copy, slow push-in), full (whole screen)
const TWISTS = [['iron11', M.iron11.tap - .2], ['walk16', M.walk16.moves + 2.5], ['gears26', M.gears26.spin + .07]];
const twStep = (L5 - tNew) / TWISTS.length;
const cuts = [
  [0, 'scene', 'hook'],
  [tThis, 'game', 'zap13', M.zap13.zap - .7],                      // "...into THIS": the real game, ZAP
  [L1, 'scene', 'rule'],
  [L2 - .03, 'scene', 'hooked'],
  [hookedEnd, 'scene', 'cute'],
  [L3, 'scene', 'transform'],
  [L4, 'game', 'bolts4', M.bolts4.zap - 1.25],                      // "And as you play": the end of a solve, ZAP
  ...TWISTS.map(([c, f], i) => [tNew + i * twStep, 'game', c, f]), // "new twists unlock": three of them
  [L5, 'full', 'levels', M.levels.scroll + 1.8 - (W(5, 'one') + .1 - L5)], // the game's Levels screen scrolls down to the star
  [tCrazy, 'full', 'lair', M.lair.zoom - .15],                      // "crazy bonus level": the Lair
  [endAt, 'full', 'end', M.end.card - .2],                          // the end card (blinking "Play FREE on itch.io"), to the end
];
const POPS = [
  // x, y: top-left corner (px) when in; dir: slides in from (and back out to) the right (1) or the left (-1)
  { file: 'gif-gaming-eyes.gif', a: W(2, "couldn't") - .15, b: hookedEnd - .1, w: 640, x: 1080 - 36 - 676, y: 56, dir: 1 },  // "I couldn't stop playing", top right
  { file: 'gif-giggle-hehe.gif', a: tCute + .25, b: L3, w: 560, x: 1080 - 36 - 596, y: 70, dir: 1, once: 1.43 }, // after "But cute": in from the right, giggles behind her hand once, cut to the hexagons
  { file: 'gif-dog-wait-what.gif', a: tCrazy + 2.25, b: endAt, w: 620, x: 36, y: 56, dir: -1, once: 2.0, skip: .25 }, // after Dr. Brainstein's line (it ends 2.25 s into the Lair shot); plays once: from the tongue-out to just after the head turn, into the cut
];
const DROP_FALL = .26; // seconds the game takes to fall in on "this"
const segs = cuts.map(([at, kind, clip, from = 0, speed = 1], i) => {
  const next = i + 1 < cuts.length ? cuts[i + 1][0] : TOTAL, s = { at: +at.toFixed(3), dur: +(next - at).toFixed(3), kind, clip, from: Math.max(0, from), speed };
  s.file = kind === 'scene' ? sceneFile(clip) : path.join(VID, `story-${clip}.mp4`);
  if (!fs.existsSync(s.file)) throw new Error('missing ' + s.file);
  if (s.dur <= .05) throw new Error(`cut ${i + 1} (${clip}) has no time`);
  if (kind === 'scene') s.from = 0;
  if (clip === 'zap13') { s.drop = true; s.focus = .68; s.push = .07; } // push in towards the lit-up fence on the right
  return s;
});

// ---------------------------------------------------------------- the words on screen
// pieces split by "|"; *yellow*; "#n" = the piece covers n spoken words; "~" at the end = timed but not shown
const CAPS = [
  'I saw this old *Japanese* puzzle | on a Netflix show | and I turned it | into *this*',
  'So this puzzle | is called *Slitherlink* | You draw a loop | using the *numbers* as clues',
  "I really liked this game | I couldn't stop *playing* | so I thought | why not make my own version of it? | But *cute*",
  'I changed the squares to *hexagons* | and the loop to an *electric fence* | that protects *baby zombies* | from evil *robots*',
  'And as you play | new twists *unlock*',
  'There are *30 levels* | plus one *crazy* bonus level | at the end',
  'You can join the playtest | on *itch.io* now#5 | and tell me what you *think*',
];
const items = [];
CAPS.forEach((spec, li) => {
  const pieces = spec.split('|').map(p => p.trim()), ws = byLine[li];
  const counts = pieces.map(p => /#(\d+)$/.test(p) ? +p.match(/#(\d+)$/)[1] : p.replace(/[*~]/g, '').split(/\s+/).length), total = counts.reduce((a, b) => a + b, 0);
  if (total !== ws.length) throw new Error(`line ${li + 1}: captions have ${total} words, the voice ${ws.length}`);
  let k = 0;
  pieces.forEach((p, pi) => {
    const spoken = ws.slice(k, k + counts[pi]); k += counts[pi];
    const t0 = spoken[0].t - .05, t1 = Math.min(k < ws.length ? ws[k].t - .2 : Infinity, spoken[spoken.length - 1].t + .8);
    if (/~$/.test(p)) return;
    let hot = false; const shown = p.replace(/#\d+$/, '').split(/\s+/).map(w => { const s = w.startsWith('*'); if (s) hot = true; const o = { w: w.replace(/\*/g, ''), y: hot }; if (w.endsWith('*')) hot = false; return o; });
    shown.forEach((w, j) => { w.t = spoken[Math.floor(j * spoken.length / shown.length)].t; });
    items.push({ t0, t1, y: 535, words: shown });
  });
});
for (let i = items.length - 1; i >= 0; i--) if (items[i].t1 > endAt) { if (items[i].t0 >= endAt - .15) items.splice(i, 1); else items[i].t1 = endAt - .12; } // no words over the end card
for (const it of items) if (it.t0 >= W(5, 'bonus')) it.y = 455;
for (const it of items) if (it.t0 < tCrazy && it.t1 > L5) it.pill = true; // a dark backing over the white tiles of the Levels screen // above the doctor's speech bubble in the Lair
const TL = { items, flashes: [], karaoke: true };

// ---------------------------------------------------------------- the sound effects: [when, sound, dB, length (cut short)]
const cues = [];
const cue = (t, s, db = -10, len) => cues.push([t, s, db, len]);
// only the pencil on paper and the game's own zap; everything else is the game's own sound from its clips
// (no pencil sound: it was a buzzing tone under the voice)
cue(ZAP2 - .02, 'game-zap', -8);
cue(tThis - .12, 'whoosh_big', -7);             // "into THIS": the game rushes at the screen...
cue(tThis + DROP_FALL - .015, 'boom', 0);        // ...and lands: a deep boom
cue(tThis + DROP_FALL - .01, 'slam', -6);       //    with a hit on top

// ---------------------------------------------------------------- draw the words layer (see-through frames)
async function drawWords(tmp) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ channel: 'msedge', args: ['--force-device-scale-factor=2.5', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
  await page.goto(pathToFileURL(path.join(__dirname, 'captions.html')).href, { waitUntil: 'load' });
  await page.evaluate(tl => { window.TL = tl; return document.fonts.ready; }, TL);
  await page.evaluate(() => { document.getElementById('root').innerHTML = '<div class="t cap">x<b>y</b></div>'; return document.fonts.load('700 38px Fredoka'); });
  await page.evaluate(() => { document.getElementById('root').innerHTML = ''; });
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
  if (s.kind === 'full') return [`${take},scale=1080:1920,setsar=1,format=yuv420p[v${i}]`]; // full screen, held still (a push-in drifted off centre)
  // game: the board, cut out (no buttons), on the game's own background colour
  const b = M[s.clip].board, bw = b[2] - b[0], bh = b[3] - b[1], kz = Math.max(1, Math.min(1.45, 400 / bw, 360 / bh));
  const cw = Math.round(432 / kz * 2.5 / 2) * 2, chh = Math.round(540 / kz * 2.5 / 2) * 2, cx = (b[0] + b[2]) / 2 * 2.5, cy = (b[1] + b[3]) / 2 * 2.5;
  const x = Math.round(Math.max(0, Math.min(1080 - cw, cx - cw / 2)) / 2) * 2, y = Math.round(Math.max(0, Math.min(1920 - chh, cy - chh / 2)) / 2) * 2;
  const fgH = Math.round(1080 * chh / cw / 2) * 2;
  const Z = s.zoom || 1;
  return [`${take},crop=${cw}:${chh}:${x}:${y},scale=1080:${fgH},scale=w='trunc(1080*${Z}*(1+${s.push || .03}*t/${D})/2)*2':h=-2:eval=frame[fg${i}]`,
    `color=c=0x13343c:s=1080x1920:r=60:d=${D}[bg${i}]`,
    `[bg${i}][fg${i}]overlay=x='(W-w)*${s.focus || .5}+${s.dx || 0}':y='825-h/2':eval=frame:shortest=1,setsar=1,format=yuv420p[v${i}]`];
}

// ---------------------------------------------------------------- put it all together
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-edit2-'));
  await drawWords(tmp);
  const music = path.join(VID, 'story-music.wav');
  const vGain = -16 - loud(voiceFile), mGain = -36 - loud(music); // one steady level, well under the voice (designer: no ducking; -30 was too loud)
  const inputs = [], fc = []; let nIn = 0;
  const input = (f, pre = []) => { inputs.push(...pre, '-i', f); return nIn++; };
  segs.forEach((s, i) => {
    s.k = input(s.file);
    if (!s.drop) return fc.push(...picture(s, s.k, i));
    // "into THIS": the game comes at the screen from in front (big), drops back onto it over the last picture of the
    // shot before, and lands with a little shake
    fc.push(...picture(s, s.k, i).map(x => x.replace(`[v${i}]`, `[vg${i}]`)));
    const prev = segs[i - 1], hk = input(prev.file), D = s.dur.toFixed(3), F = DROP_FALL;
    fc.push(`[${hk}:v]trim=start=${Math.max(0, probe(prev.file) - .05).toFixed(3)},setpts=PTS-STARTPTS,fps=60,tpad=stop_mode=clone:stop_duration=${D},trim=duration=${D},setsar=1,format=yuv420p[hb${i}]`,
      `[vg${i}]format=yuva420p,scale=w='trunc(1080*if(lt(t,${F}),1+1.5*pow(1-t/${F},2),1)/2)*2':h='trunc(1920*if(lt(t,${F}),1+1.5*pow(1-t/${F},2),1)/2)*2':eval=frame,fade=t=in:st=0:d=0.1:alpha=1[vs${i}]`,
      `[hb${i}][vs${i}]overlay=x='(W-w)/2':y='(H-h)/2+if(lt(t,${F}),0,22*sin((t-${F})*55)*exp(-(t-${F})*9))':eval=frame,format=yuv420p[v${i}]`);
  });
  fc.push(segs.map((_, i) => `[v${i}]`).join('') + `concat=n=${segs.length}:v=1:a=0[base0]`);
  const cuteAt = SCENES.find(s => s[0] === 'cute'), gA = cuteAt[3].gifIn + .4, gB = cuteAt[3].gifOut, gk = input(GIF);
  fc.push(`[${gk}:v]trim=0:${(gB - gA + .35).toFixed(3)},setpts=PTS-STARTPTS,fps=60,scale=900:730:force_original_aspect_ratio=increase,crop=900:730,setsar=1,format=yuv420p,tpad=start_duration=${gA.toFixed(3)}:start_mode=add:color=black[gif]`,
    `[base0][gif]overlay=x=90:y='498-1400*pow(max(0,t-${gB.toFixed(3)})/0.3,3)':eval=frame:eof_action=pass:enable='between(t,${gA.toFixed(3)},${(gB + .3).toFixed(3)})'[bp0]`);
  POPS.forEach((p, i) => {
    const k = input(path.join(VID, p.file), p.once ? [] : ['-stream_loop', '-1']), A = p.a.toFixed(3), B = p.b.toFixed(3);
    fc.push(`[${k}:v]trim=${p.skip || 0}:${(p.once || p.b - p.a + .35).toFixed(3)},setpts=(PTS-STARTPTS)*${p.once ? ((p.b - p.a) / (p.once - (p.skip || 0))).toFixed(4) : 1},fps=60,scale=${p.w}:-2:flags=lanczos,pad=iw+36:ih+36:18:18:color=0xf6f1e5,setsar=1,format=yuv420p,tpad=start_duration=${A}:start_mode=add:color=black[pop${i}]`,
      `[bp${i}][pop${i}]overlay=x='${p.x}+${p.dir * 1300}*pow(1-min(1,max(0,t-${A})/0.3),3)+${p.dir * 1300}*pow(max(0,t-${B})/0.3,3)':y=${p.y}:eval=frame:eof_action=pass:enable='between(t,${A},${(p.once ? p.b : p.b + .3).toFixed(3)})'${i === POPS.length - 1 ? '[base]' : `[bp${i + 1}]`}`);
  });
  const w = input(path.join(tmp, 'words.txt'), ['-f', 'concat', '-safe', '0']);
  fc.push(`[${w}:v]format=rgba,scale=1080:1920,fps=60[wl]`, `[base][wl]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`);
  // sound: voice; the game clips' own sounds; the effects; the music ducked under the voice
  const vi = input(voiceFile);
  fc.push(`[${vi}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vGain.toFixed(2)}dB,apad,atrim=0:${TOTAL}[voice]`, `[voice]asplit=2[voiceA][voiceB]`);
  const parts = [];
  segs.forEach((s, i) => {
    if (s.kind === 'scene') return;
    const d = Math.round(s.at * 1000), tempo = s.speed !== 1 ? `,atempo=${s.speed}` : '';
    // each clip's sound is put in place by a run of silence in front of it (adelay on these clips let their sound play
    // seconds early: the 'into this' zap ended up under the first line)
    fc.push(`[${s.k}:a]atrim=start=${s.from.toFixed(3)}:end=${(s.from + s.dur * s.speed).toFixed(3)},asetpts=PTS-STARTPTS${tempo},aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, s.dur - .06).toFixed(3)}:d=0.06,volume=-8dB[gs${i}]`,
      `anullsrc=r=48000:cl=stereo,atrim=duration=${Math.max(.001, s.at).toFixed(3)}[gz${i}]`, `[gz${i}][gs${i}]concat=n=2:v=0:a=1[g${i}]`);
    parts.push(`[g${i}]`);
  });
  const sfxIn = {};
  cues.forEach(([t, name, db, len], i) => {
    if (sfxIn[name] == null) sfxIn[name] = input(path.join(SFX, name + '.wav'));
    const d = Math.max(0, Math.round(t * 1000)), cut = len ? `,atrim=0:${len.toFixed(3)},afade=t=out:st=${Math.max(0, len - .08).toFixed(3)}:d=0.08` : '';
    fc.push(`[i${i}]asetpts=PTS-STARTPTS${cut},aformat=channel_layouts=stereo,volume=${db}dB,adelay=delays=${d}:all=1[x${i}]`);
    parts.push(`[x${i}]`);
  });
  // each sound file is used by several cues: split it
  const uses = {}; cues.forEach(([, n]) => uses[n] = (uses[n] || 0) + 1);
  for (const [n, k] of Object.entries(sfxIn)) { const labels = []; cues.forEach(([, m], i) => { if (m === n) labels.push(`[i${i}]`); }); fc.push(`[${k}:a]asplit=${uses[n]}${labels.join('')}`); }
  fc.push(parts.join('') + `amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${TOTAL}[fx]`);
  const mi = input(music);
  fc.push(`[${mi}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${TOTAL},volume=${mGain.toFixed(2)}dB,equalizer=f=2000:t=o:w=1.5:g=-4,afade=t=out:st=${(TOTAL - 1).toFixed(2)}:d=1[music]`, `[voiceB]anullsink`,
    `[voiceA][fx][music]amix=inputs=3:normalize=0,aresample=48000[aout]`); // no loudnorm here: it rides the level (the music swelled in pauses)
  fs.writeFileSync(path.join(tmp, 'graph.txt'), fc.join(';\n'));
  const out = path.join(VID, outName + '.mp4');
  log('cutting', segs.length, 'shots,', cues.length, 'sound effects,', TOTAL.toFixed(1), 's');
  sh('ffmpeg', ['-hide_banner', '-y', ...inputs, '-filter_complex_script', path.join(tmp, 'graph.txt'), '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '60',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', TOTAL.toFixed(3), out]);
  // then the whole mix is turned up or down by one fixed amount to -14 LUFS, with a peak limiter only for safety
  const lufs = loud(out), fixed = out.replace(/\.mp4$/, '-lvl.mp4');
  sh('ffmpeg', ['-hide_banner', '-y', '-i', out, '-c:v', 'copy', '-af', `volume=${(-14 - lufs).toFixed(2)}dB,alimiter=limit=0.84:attack=1:release=40:level=false`, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', fixed]);
  fs.renameSync(fixed, out);
  sh('ffmpeg', ['-hide_banner', '-y', '-ss', (tThis + .8).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '2', path.join(VID, outName + '-cover.jpg')]);
  fs.writeFileSync(path.join(VID, outName + '-cuts.json'), JSON.stringify(segs.map(({ at, dur, kind, clip, from, speed }) => ({ at, dur, kind, clip, from: +from.toFixed(2), speed })), null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  log('made', path.relative(root, out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
