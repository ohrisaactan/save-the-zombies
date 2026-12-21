// Put one voice track together from pieces of several takes (a pickup recording dropped into an older take),
// with the pause after each piece set by hand, every piece levelled to the same loudness; a gentle compressor
// takes the edge off the loudest syllables (instead of the limiter squashing them). A draft: no EQ or cleanup.
//   node tools/video/story/assemble.js          -> <DIR>/voice-v4-spaced.wav, and prints the line starts for align.js
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
const DIR = 'C:/Users/isaac/Documents/Youtube Baby Zombies';
// the raw pickup takes are used through their enhanced copies (tone matched to the Adobe voice03 by enhance.js)
const ENH = path.relative(DIR, path.join(__dirname, '..', '..', '..', 'videos', 'voice-enhanced')).replace(/\\/g, '/') + '/';
const OUT = path.join(DIR, 'voice-v4-spaced.wav');
// [take, from s, to s, pause after s, starts a new line of lines.txt?, level as if it were the piece [from, to] (+ dB), speed]
const V3 = 'voice03.wav', V4 = 'voice04-somepartsredo.wav', V5 = ENH + 'voice05 - enhanced.wav', V6 = 'voice06.wav', V7 = ENH + 'voice07 - slitherlink - enhanced.wav', V8 = ENH + 'voice08 - numbers hexagons - enhanced.wav';
const L2 = [V5, 0.05, 5.58]; // line 2 is levelled as one piece, though "Slitherlink" comes from voice06
// v3 spacing: longer pauses where the picture needs time (the pencil, the marker, the change to hexagons, the twists)
const PIECES = [
  [V3, 0.00, 5.16, .95, 1],   // I saw this old Japanese puzzle on the Netflix show and I turned it into this.   (then: the game, ZAP)
  [V5, 0.05, 1.96, .30, 1, L2],        // So this puzzle is called
  [V7, 0.03, 0.68, 0, 0, L2, -1.6, 1, "volume=volume='if(lt(t,0.075),2.5,1)':eval=frame"],  //   Slitherlink   (voice07, the re-recorded word; recorded louder than voice05, so turned down to sit with it)
  [V5, 2.62, 4.40, 0, 0, L2],             // You draw a loop based on the
  [V8, 0.40, 1.06, 0, 0, L2, 6.8, 1.2],    //   numbers   (voice08, re-recorded with the "s"; said on its own so a bit slow: 1.2x)
  [V5, 4.85, 5.58, .62, 0, L2],            // they gave you.
  [V5, 6.15, 11.40, .45, 1],  // I really like this game, I couldn't stop playing, so I thought, why not make my own version of it?
  [V3, 18.62, 19.25, .70],    // But cute.                  (the baby zombie)
  [V3, 19.70, 21.20, 0, 1],   // I change the squares to
  [V8, 2.09, 3.00, .30, 0, [V3, 19.70, 21.90], 20.3], //   hexagons   (voice08, re-recorded; raw, so much quieter than the Adobe take)
  [V3, 22.06, 22.70, .20],    // and the loop
  [V3, 22.88, 24.02, .10],    // to an electric fence
  [V3, 24.22, 26.94, 1.00],   // that protects baby zombies from evil robots.   (ZAP)
  [V3, 27.68, 28.79, .35, 1], // And as you play,
  [V3, 29.00, 30.10, 1.60],   // new twists unlock.         (three twists)
  [V3, 31.17, 35.06, .80, 1], // There are thirty levels plus one crazy bonus level at the end.   (the Lair)
  [V3, 35.47, 38.50, .55, 1], // You can join the playtest on itch dot io now.
  [V3, 40.06, 41.00, .40],    // Tell me what you think.   ("Play it and" is cut)
];
const sh = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.error(r.stderr.slice(-3000)); throw new Error('ffmpeg failed'); } return r.stderr; };
const loud = (f, a, b) => { const e = sh(['-ss', a.toFixed(3), '-to', b.toFixed(3), '-i', path.join(DIR, f), '-af', 'loudnorm=print_format=json', '-f', 'null', '-']); return +JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)).input_i; };

const takes = [...new Set(PIECES.map(p => p[0]))];
// one gain per recording (from its spoken parts), so the pieces of one take keep their natural levels
const takeGain = Object.fromEntries(takes.map(f => { const ps = PIECES.filter(p => p[0] === f && p[2] - p[1] >= .5); /* tiny pieces are too short to measure */ return [f, -16 - ps.reduce((s, p) => s + loud(f, p[1], p[2]) * (p[2] - p[1]), 0) / ps.reduce((s, p) => s + p[2] - p[1], 0)]; }));
const fc = [], starts = [];
let t = .15;
PIECES.forEach(([f, a, b, gap, newLine, like, plus = 0, speed = 1, extra], k) => {
  // each piece of 2 s or more is nudged toward -16 LUFS too, by at most 1.5 dB from its take's gain (so they all sound as loud,
  // without jumps; shorter pieces keep the take's gain)
  const [lf, la, lb] = like || [f, a, b], own = len0 => len0 >= 2 ? -16 - loud(lf, la, lb) : takeGain[lf];
  const gain = Math.max(takeGain[lf] - 1.5, Math.min(takeGain[lf] + 1.5, own(lb - la))) + plus, d = Math.round(t * 1000), len = (b - a) / speed;
  if (newLine && k) starts.push(+(t - Math.min(.25, PIECES[k - 1][3] / 2)).toFixed(2));
  fc.push(`[${takes.indexOf(f)}:a]atrim=${a}:${b},asetpts=PTS-STARTPTS${speed !== 1 ? ',atempo=' + speed : ''}${extra ? ',' + extra : ''},highpass=f=70,volume=${Math.max(-6, Math.min(24, gain)).toFixed(2)}dB,acompressor=threshold=0.35:ratio=2.5:attack=5:release=90:knee=4,afade=t=in:d=0.015,afade=t=out:st=${(len - .025).toFixed(3)}:d=0.025,adelay=${d}[p${k}]`);
  t += len + gap;
});
// a take used more than once needs its own copy per piece
const uses = takes.map(f => PIECES.filter(p => p[0] === f).length);
const split = takes.map((f, i) => `[${i}:a]asplit=${uses[i]}` + PIECES.map((p, k) => p[0] === f ? `[s${k}]` : '').join(''));
const graph = [...split, ...fc.map((x, k) => x.replace(/^\[\d+:a\]/, `[s${k}]`)), PIECES.map((_, k) => `[p${k}]`).join('') + `amix=inputs=${PIECES.length}:normalize=0,apad,atrim=0:${t.toFixed(3)},alimiter=limit=0.89:level=false[out]`];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-asm-'));
fs.writeFileSync(path.join(tmp, 'g.txt'), graph.join(';\n'));
sh(['-y', ...takes.flatMap(f => ['-i', path.join(DIR, f)]), '-filter_complex_script', path.join(tmp, 'g.txt'), '-map', '[out]', '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', OUT]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('made', OUT, t.toFixed(1) + ' s');
console.log('line starts for align.js:', starts.join(','));
