// Sound effects for the story Short, made from scratch with ffmpeg's tone and noise makers (no downloads, no licences).
//   node tools/video/story/sfx.js      -> videos/sfx/<name>.wav  (48 kHz mono, peak about -3 dB)
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const OUT = path.join(__dirname, '..', '..', '..', 'videos', 'sfx');
fs.mkdirSync(OUT, { recursive: true });
const tone = (expr, d) => ['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${d}`];
const noise = (c, d) => ['-f', 'lavfi', '-i', `anoisesrc=c=${c}:r=48000:a=0.8:d=${d}:s=7`];
// name: [inputs, filter after mixing the inputs]
const S = {
  whoosh: [noise('pink', .45), 'highpass=f=350,lowpass=f=4500,afade=t=in:d=0.2:curve=exp,afade=t=out:st=0.2:d=0.25:curve=exp'],
  whoosh_big: [noise('pink', .7), 'highpass=f=150,lowpass=f=3000,afade=t=in:d=0.35:curve=exp,afade=t=out:st=0.35:d=0.35:curve=exp'],
  pop: [tone('sin(2*PI*(500+900*exp(-t*35))*t)*exp(-t*28)', .18), 'lowpass=f=5000'],
  tick: [tone('sin(2*PI*1900*t)*exp(-t*70)+0.4*sin(2*PI*3800*t)*exp(-t*90)', .08), 'anull'],
  ding: [tone('0.6*sin(2*PI*1568*t)*exp(-t*5)+0.3*sin(2*PI*3136*t)*exp(-t*9)+0.15*sin(2*PI*2352*t)*exp(-t*7)', 1), 'anull'],
  chime: [tone('0.5*sin(2*PI*1047*t)*exp(-t*4)+0.5*gt(t,0.09)*sin(2*PI*1319*(t-0.09))*exp(-(t-0.09)*4)+0.6*gt(t,0.18)*sin(2*PI*1568*(t-0.18))*exp(-(t-0.18)*3)', 1.3), 'anull'],
  buzz: [tone('0.5*(gt(sin(2*PI*120*t),0)*2-1)*exp(-t*5)+0.3*(gt(sin(2*PI*127*t),0)*2-1)*exp(-t*5)', .4), 'lowpass=f=1800,afade=t=in:d=0.01'],
  stamp: [[...tone('sin(2*PI*(55+140*exp(-t*18))*t)*exp(-t*9)', .45), ...noise('white', .45)], '[0]volume=1[a];[1]highpass=f=1500,afade=t=out:st=0:d=0.06,volume=0.5[b];[a][b]amix=inputs=2:normalize=0'],
  slap: [[...noise('white', .25), ...tone('sin(2*PI*(80+120*exp(-t*30))*t)*exp(-t*16)', .25)], '[0]highpass=f=900,lowpass=f=7000,afade=t=out:st=0:d=0.12:curve=exp[a];[1]volume=0.7[b];[a][b]amix=inputs=2:normalize=0'],
  pencil: [noise('white', 3), 'bandpass=f=4200:w=3000,tremolo=f=13:d=0.85,tremolo=f=3.1:d=0.4,volume=0.6,afade=t=in:d=0.05'],
  boing: [tone('sin(2*PI*(260+160*sin(2*PI*9*t)*exp(-t*5))*t)*exp(-t*3.2)', .7), 'lowpass=f=3000'],
  sparkle: [tone('0.3*sin(2*PI*2637*t)*exp(-t*8)+0.3*gt(t,0.07)*sin(2*PI*3136*t)*exp(-(t-0.07)*8)+0.3*gt(t,0.14)*sin(2*PI*3951*t)*exp(-(t-0.14)*8)+0.25*gt(t,0.21)*sin(2*PI*5274*t)*exp(-(t-0.21)*9)', .8), 'anull'],
  crackle: [noise('white', .9), 'highpass=f=1200,tremolo=f=37:d=1,tremolo=f=11:d=0.9,lowpass=f=8000,afade=t=in:d=0.05,afade=t=out:st=0.5:d=0.4'],
  zap: [[...tone('0.6*(gt(sin(2*PI*(900*exp(-t*6)+90)*t),0)*2-1)*exp(-t*4)', .55), ...noise('white', .55)], '[0]lowpass=f=4000[a];[1]bandpass=f=3000:w=2500,tremolo=f=45:d=1,afade=t=out:st=0:d=0.5,volume=0.7[b];[a][b]amix=inputs=2:normalize=0'],
  whir: [tone('0.5*sin(2*PI*(150+35*sin(2*PI*14*t))*t)+0.25*sin(2*PI*(300+70*sin(2*PI*14*t))*t)', .6), 'afade=t=in:d=0.08,afade=t=out:st=0.35:d=0.25,lowpass=f=1500'],
  slam: [[...tone('sin(2*PI*(45+120*exp(-t*12))*t)*exp(-t*5)', .9), ...noise('brown', .9)], '[0]volume=1[a];[1]lowpass=f=900,afade=t=out:st=0:d=0.5:curve=exp,volume=0.8[b];[a][b]amix=inputs=2:normalize=0'],
};
for (const [name, [ins, f]] of Object.entries(S)) {
  const multi = f.includes('[0]');
  const graph = multi ? `${f},aformat=channel_layouts=mono[o]` : `[0]${f},aformat=channel_layouts=mono[o]`;
  const out = path.join(OUT, name + '.wav');
  let r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', graph, '-map', '[o]', '-ar', '48000', path.join(OUT, '_raw.wav')], { encoding: 'utf8' });
  if (r.status) { console.error(name, r.stderr); process.exit(1); }
  // peak to -3 dB
  const m = spawnSync('ffmpeg', ['-hide_banner', '-i', path.join(OUT, '_raw.wav'), '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/max_volume: (-?[\d.]+)/);
  r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(OUT, '_raw.wav'), '-af', `volume=${(-3 - (m ? +m[1] : 0)).toFixed(1)}dB`, '-c:a', 'pcm_s16le', out], { encoding: 'utf8' });
  if (r.status) { console.error(name, r.stderr); process.exit(1); }
}
fs.unlinkSync(path.join(OUT, '_raw.wav'));
console.log('made', Object.keys(S).length, 'sounds in', path.relative(process.cwd(), OUT));
