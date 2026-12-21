// Make the raw pickup takes (voice05, 07, 08) sound like the Adobe-enhanced voice03: for each take, compare the
// tone (energy per third-octave band) of the same words in both recordings, and EQ the raw take to match, plus
// voice03's gentle evenness (a soft compressor). The original files are never changed; the copies go to
// videos/voice-enhanced/.   node tools/video/story/enhance.js
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const D = 'C:/Users/isaac/Documents/Youtube Baby Zombies/', OUT = path.join(__dirname, '..', '..', '..', 'videos', 'voice-enhanced');
const F = [80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500];
const band = (f, a, b, c) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-ss', a, '-to', b, '-i', f, '-af', `bandpass=f=${c}:width_type=q:w=4.3,bandpass=f=${c}:width_type=q:w=4.3,astats=measure_overall=RMS_level:measure_perchannel=none`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +r.match(/RMS level dB: (-?[\d.]+|-inf)/)[1]; };
const shape = (f, a, b) => { const v = F.map(c => band(f, a, b, c)), ref = v.slice(8, 15).reduce((x, y) => x + y) / 7; return v.map(x => x - ref); };
// [raw take, [voice03 from, to, raw from, to] for the same words...]
const TAKES = [
  ['voice05.wav', [5.0, 19.0, 0.05, 11.4]],                              // lines 2-3, said in both
  ['voice07 - slitherlink.wav', [6.3, 7.6, 0.02, 0.68]],                 // "Slitherlink"
  ['voice08 - numbers hexagons.wav', [9.55, 10.05, 0.35, 0.93], [21.26, 21.86, 2.09, 2.86]], // "number", "hexagon"
];
fs.mkdirSync(OUT, { recursive: true });
for (const [file, ...pairs] of TAKES) {
  const diffs = pairs.map(([a, b, c, d]) => { const t = shape(D + 'voice03.wav', a, b), r = shape(D + file, c, d); return t.map((v, i) => v - r[i]); });
  let g = F.map((_, i) => diffs.reduce((s, x) => s + x[i], 0) / diffs.length);
  g = g.map((_, i) => (g[Math.max(0, i - 1)] + 2 * g[i] + g[Math.min(g.length - 1, i + 1)]) / 4);   // smooth
  g = g.map((v, i) => Math.max(-9, Math.min(F[i] <= 100 ? 0 : 6, v)));                                 // no wild boosts, no boosted rumble
  const eq = 'firequalizer=gain_entry=\'' + F.map((c, i) => `entry(${c},${g[i].toFixed(1)})`).join(';') + '\'';
  const out = path.join(OUT, file.replace(/\.wav$/, ' - enhanced.wav'));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', D + file, '-af', `highpass=f=70,${eq},acompressor=threshold=0.12:ratio=2:attack=8:release=120:knee=6:makeup=1`, '-ar', '48000', '-ac', '1', out], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  console.log(file.padEnd(32), 'EQ', F.map((c, i) => `${c >= 1000 ? c / 1000 + 'k' : c}:${g[i] >= 0 ? '+' : ''}${g[i].toFixed(0)}`).join(' '));
}
