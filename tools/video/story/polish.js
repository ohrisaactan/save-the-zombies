// Polish a voice track the designer edited by hand (voice09.wav): the new, raw recordings in it get the tone of the
// Adobe-enhanced voice03 (an EQ worked out from the same words said in both), the same soft compressor, and the
// loudness of the old parts around them. The timing is kept exactly: nothing moves (the EQ's 15 ms delay is taken back). The original file is not changed.
//   node tools/video/story/polish.js   -> <DIR>/voice09 - polished.wav
const { spawnSync } = require('child_process');
const D = 'C:/Users/isaac/Documents/Youtube Baby Zombies/', IN = D + 'voice09.wav', OUT = D + 'voice09 - polished.wav';
// the new recordings in voice09 (found by matching it against the track it was edited from)
// [from, to, (recorded again later: [file, from, to] used in its place)]
const NEW = [[6.17, 12.13, [D + 'voice11.wav', 0.22, 6.27]], [22.66, 24.475], [40.52, 41.82, [D + 'voice10 - think.wav', 0.19, 1.41]]];
// extra pauses the designer asked for: [at (in voice09), seconds of silence added]
const INSERT = [[19.45, 1.0], [36.6, 1.3]]; // after "But cute": the zombie, then the HEHE GIF; before "You can join": a longer Lair shot (Dr. Brainstein speaks, then the dog)
// the same words in voice03 and in the new recordings: [voice03 from, to, voice09 from, to]
const PAIRS = [[22.06, 24.02, 22.66, 24.475], [40.06, 41.00, 40.82, 41.75], [5.0, 8.7, 6.17, 12.13]];
const F = [80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500];
const ff = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) throw new Error(r.stderr.slice(-2000)); return r.stderr; };
const band = (f, a, b, c) => +ff(['-ss', a, '-to', b, '-i', f, '-af', `bandpass=f=${c}:width_type=q:w=4.3,bandpass=f=${c}:width_type=q:w=4.3,astats=measure_overall=RMS_level:measure_perchannel=none`, '-f', 'null', '-']).match(/RMS level dB: (-?[\d.]+)/)[1];
const shape = (f, a, b) => { const v = F.map(c => band(f, a, b, c)), ref = v.slice(8, 15).reduce((x, y) => x + y) / 7; return v.map(x => x - ref); };
const lufs = (f, a, b, af = 'anull') => { const e = ff(['-ss', a, '-to', b, '-i', f, '-af', af + ',loudnorm=print_format=json', '-f', 'null', '-']); return +JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1)).input_i; };

// one EQ for the new session (same mic and room), from all the word pairs together
const diffs = PAIRS.map(([a, b, c, d]) => { const t = shape(D + 'voice03.wav', a, b), r = shape(IN, c, d); return t.map((v, i) => v - r[i]); });
let g = F.map((_, i) => diffs.reduce((s, x) => s + x[i], 0) / diffs.length);
g = g.map((_, i) => (g[Math.max(0, i - 1)] + 2 * g[i] + g[Math.min(g.length - 1, i + 1)]) / 4);
g = g.map((v, i) => Math.max(-9, Math.min(F[i] <= 100 ? 0 : 6, v)));
console.log('EQ', F.map((c, i) => `${c >= 1000 ? c / 1000 + 'k' : c}:${g[i] >= 0 ? '+' : ''}${g[i].toFixed(0)}`).join(' '));
const TONE = `highpass=f=70,firequalizer=gain_entry='${F.map((c, i) => `entry(${c},${g[i].toFixed(1)})`).join(';')}',acompressor=threshold=0.12:ratio=2:attack=8:release=120:knee=6:makeup=1`;

// the loudness to match: the old parts of the track
const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', IN], { encoding: 'utf8' }).stdout;
const regions = [];
let at = 0;
for (const [a, b, src] of NEW) { regions.push({ a: at, b: a }, { a, b, isNew: true, src }); at = b; }
regions.push({ a: at, b: dur });
// split old regions where a pause is added, and put the silence in between
for (const [t, len] of INSERT) { const k = regions.findIndex(r => !r.isNew && r.a < t && t < r.b), r = regions[k]; regions.splice(k, 1, { a: r.a, b: t }, { silence: len }, { a: t, b: r.b }); }
const old = regions.filter(r => !r.isNew && !r.silence && r.b - r.a > 2), target = old.reduce((s, r) => s + lufs(IN, r.a, r.b) * (r.b - r.a), 0) / old.reduce((s, r) => s + r.b - r.a, 0);
for (const r of regions.filter(r => r.isNew)) { r.gain = target - (r.src ? lufs(r.src[0], r.src[1], r.src[2], TONE) : lufs(IN, r.a, r.b, TONE)); console.log(`new ${r.a}-${r.b}: +${r.gain.toFixed(1)} dB to ${target.toFixed(1)} LUFS`); }

// put it back together in order, sample-exact, each part exactly as long as before
const srcs = [...new Set(regions.filter(r => r.src).map(r => r.src[0]))], fromIn = regions.filter(r => !r.silence && !r.src);
const fc = [`[0:a]asplit=${fromIn.length}${fromIn.map(r => `[s${regions.indexOf(r)}]`).join('')}`];
regions.forEach((r, i) => r.silence ? fc.push(`anullsrc=r=48000:cl=mono,atrim=duration=${r.silence}[r${i}]`) : fc.push(`${r.src ? `[${1 + srcs.indexOf(r.src[0])}:a]atrim=start=${r.src[1]}:end=${r.src[2]}` : `[s${i}]atrim=start=${r.a}:end=${r.b}`},aresample=48000,aformat=channel_layouts=mono,asetpts=PTS-STARTPTS${r.isNew ? `,${TONE},volume=${r.gain.toFixed(2)}dB,atrim=start=0.015,asetpts=PTS-STARTPTS,apad,atrim=end=${(r.src ? r.src[2] - r.src[1] : r.b - r.a).toFixed(5)}` : ''}[r${i}]`));
fc.push(regions.map((_, i) => `[r${i}]`).join('') + `concat=n=${regions.length}:v=0:a=1,alimiter=limit=0.89:level=false[out]`);
ff(['-y', '-i', IN, ...srcs.flatMap(f => ['-i', f]), '-filter_complex', fc.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '1', OUT]);
console.log('made', OUT);
