// Pace a voice recording for the story Short: set every pause by hand, speed up the slower lines a little
// (pitch unchanged), even out the loudness, light compression, -16 LUFS. For a voice that is already cleaned up
// (Adobe Enhance), so there is no EQ here.
//   node tools/video/story/pace.js "C:\...\voice02-enhanced-v2.wav"     -> ...-paced.wav and ...-paced-words.json
// The spoken parts are found from the pauses (as polish.js does); PLAN below lists, for that recording, which line each
// part belongs to, how long the pause after it becomes, and how much faster each line plays.
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
const src = path.resolve(process.argv[2]);
const sh = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.error(r.stderr.slice(-3000)); throw new Error('ffmpeg failed'); } return r.stderr; };
const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' }).stdout;

// voice02 (designer's second take, Adobe-enhanced). 18 parts; the script lines as said:
const LINES = [
  "I saw this old Japanese puzzle on the Netflix show and I turned it into this.",
  "It's called Slitherlink. You draw one loop, and the number in each box tells you how many lines go around it.",
  "I couldn't stop playing it, so I thought, why not make my own version? But cute.",
  "I change the squares to hexagon and the loop to an electric fence that protects baby zombies from evil robots.",
  "And as you play, new twists unlock.",
  "There are thirty levels plus one crazy bonus level at the end.",
  "You can join the playtest on itch dot io now. Play it and tell me what you think.",
];
const PLAN = {
  line: [0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 5, 6, 6], // which line each part is
  // the pause after each part (s); null keeps the recording's own (the short, natural ones inside a sentence)
  gap: [.4,  // "...Netflix show... | and I turned it into this": a little held breath before the reveal
    .75,     // after "into THIS": the snap into the game and the ZAP need a moment
    .35, null, null, .5,                   // "Slitherlink. | You draw..."; end of the rule
    null, .45, .5,                          // "...my own version? | But cute." keeps a small comic beat
    null, null, null, .8,                   // after "evil robots": the second ZAP
    null, 1.1,                              // after "new twists unlock": room for the quick montage of twists
    .5,                                     // after "bonus level at the end"
    .4, .6],                                // "...itch dot io now. | Play it and tell me what you think." then the end
  tempo: [1, 1, 1, 1.06, 1, 1.07, 1],      // per line: 4 and 6 were the slowest (about 2.8 words a second)
};

// ---- the spoken parts (as polish.js finds them)
const sil = []; sh(['-i', src, '-af', 'silencedetect=n=-42dB:d=0.3', '-f', 'null', '-']).replace(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g, (_, a, b) => sil.push([+a, +b]));
const parts = []; let at = 0;
for (const [a, b] of sil) { if (a - at > .05) parts.push([at, a]); at = b; }
if (dur - at > .05) parts.push([at, dur]);
const PAD = .06;
parts.forEach(p => { p[0] = Math.max(0, p[0] - PAD); p[1] = Math.min(dur, p[1] + PAD); });
if (parts.length !== PLAN.line.length) throw new Error(`found ${parts.length} spoken parts, the plan has ${PLAN.line.length}: check the plan for this recording`);
const loud = (a, b) => { const e = sh(['-ss', a.toFixed(3), '-t', (b - a).toFixed(3), '-i', src, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']); return +JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)).input_i; };
parts.forEach(p => { p.i = loud(p[0], p[1]); });
const ref = parts.filter(p => p[1] - p[0] > .8).map(p => p.i).sort((a, b) => a - b), mid = ref[Math.floor(ref.length / 2)];
parts.forEach(p => { const cap = p[1] - p[0] < .8 ? 3 : 5; p.gain = Math.max(-cap, Math.min(cap, .8 * (mid - p.i))); });

// ---- lay the parts out: new pauses, faster lines
let t = .3;
parts.forEach((p, k) => {
  const tempo = PLAN.tempo[PLAN.line[k]], len = (p[1] - p[0]) / tempo;
  p.at = t; p.len = len; p.tempo = tempo;
  const own = k + 1 < parts.length ? Math.max(0, parts[k + 1][0] - p[1]) : .6;
  t += len + (PLAN.gap[k] ?? own);
});
const total = t;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-pace-'));
const fc = [`[0:a]asplit=${parts.length}` + parts.map((_, k) => `[s${k}]`).join('')];
parts.forEach((p, k) => {
  const d = Math.round(p.at * 1000);
  fc.push(`[s${k}]atrim=${p[0].toFixed(4)}:${p[1].toFixed(4)},asetpts=PTS-STARTPTS,${p.tempo !== 1 ? `atempo=${p.tempo},` : ''}volume=${p.gain.toFixed(2)}dB,afade=t=in:d=0.012,afade=t=out:st=${(p.len - .02).toFixed(4)}:d=0.02,adelay=${d}[p${k}]`);
});
fc.push(parts.map((_, k) => `[p${k}]`).join('') + `amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${total.toFixed(3)},highpass=f=60,acompressor=threshold=-22dB:ratio=2:attack=8:release=140:knee=4:makeup=2[out]`);
fs.writeFileSync(path.join(tmp, 'g.txt'), fc.join(';\n'));
const mid1 = path.join(tmp, 'mid.wav'), out = src.replace(/\.wav$/i, '') + '-paced.wav';
sh(['-y', '-i', src, '-filter_complex_script', path.join(tmp, 'g.txt'), '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s24le', mid1]);
const e = sh(['-i', mid1, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-']), m = JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1));
sh(['-y', '-i', mid1, '-af', `loudnorm=I=-16:TP=-1.5:LRA=7:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,alimiter=limit=0.84:attack=2:release=50:level=false`, '-ar', '48000', '-c:a', 'pcm_s16le', out]);
fs.rmSync(tmp, { recursive: true, force: true });

// ---- report: speed of each line (words a second, before -> after) and the new length
const words = s => s.split(/\s+/).length;
LINES.forEach((L, li) => {
  const ps = parts.filter((_, k) => PLAN.line[k] === li), before = ps.reduce((a, p) => a + (p[1] - p[0]), 0), after = ps.reduce((a, p) => a + p.len, 0);
  console.log(`line ${li + 1}: ${words(L)} words, ${(words(L) / before).toFixed(1)} -> ${(words(L) / after).toFixed(1)} words/s  (${after.toFixed(1)} s)`);
});
console.log('made', out, `${dur.toFixed(1)} s -> ${total.toFixed(1)} s`);
// where each part now sits, for cutting the video to it
fs.writeFileSync(out.replace(/\.wav$/, '-parts.json'), JSON.stringify(parts.map((p, k) => ({ line: PLAN.line[k], at: +p.at.toFixed(3), len: +p.len.toFixed(3) })), null, 1));
