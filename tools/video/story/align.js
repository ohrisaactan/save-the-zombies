// When is each word of the script said? Makes the words list edit.js cuts to (--words), from a finished voice recording.
//   node tools/video/story/align.js "<voice.wav>" 5.5,13.3,19.5,27.4,30.7,35.3
// The numbers are where each new line of lines.txt starts (seconds, anywhere in the pause before it).
// Each line is cut out and handed to Windows' own speech recognizer, held to that line's exact words (align.ps1).
// The recognizer puts a word that follows a pause a little early, inside the pause, so such words are moved to where
// the sound starts again.  Out: <voice>-words.json next to the voice file.
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
const src = path.resolve(process.argv[2]);
const breaks = (process.argv[3] || '').split(',').filter(Boolean).map(Number);
const LINES = fs.readFileSync(path.join(__dirname, 'lines.txt'), 'utf8').trim().split(/\r?\n/);
if (breaks.length !== LINES.length - 1) throw new Error(`give ${LINES.length - 1} line starts (lines.txt has ${LINES.length} lines)`);
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.error(r.stdout, r.stderr); throw new Error(cmd + ' failed'); } return r; };
const dur = +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).stdout;

// pauses (as pace.js finds them)
const sil = []; run('ffmpeg', ['-hide_banner', '-nostats', '-i', src, '-af', 'silencedetect=n=-42dB:d=0.2', '-f', 'null', '-']).stderr
  .replace(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g, (_, a, b) => sil.push([+a, +b]));
// each line's clip starts just before its speech (a long pause at the start of a clip throws the recognizer's timing off)
const speech = t => { const p = sil.find(([a, b]) => t >= a && t < b); return p ? Math.max(0, p[1] - .08) : t; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stz-align-'));
const edges = [speech(0), ...breaks.map(speech), dur];
const job = LINES.map((text, i) => {
  const wav = path.join(tmp, `line${i}.wav`);
  run('ffmpeg', ['-v', 'error', '-y', '-ss', String(edges[i]), '-to', String(edges[i + 1]), '-i', src, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]);
  return { line: i, wav, at: edges[i], text };
});
fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify(job));
const raw = path.join(tmp, 'words.json');
console.log(run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'align.ps1'), path.join(tmp, 'job.json'), raw]).stdout.trim());
const words = JSON.parse(fs.readFileSync(raw, 'utf8').replace(/^﻿/, ''));
if (words.length !== LINES.join(' ').replace(/[^A-Za-z0-9' ]/g, ' ').trim().split(/\s+/).length) throw new Error('some lines did not match the recording: check lines.txt says what was said');

// a word starting inside a pause moves to its end; the words after it keep their order
let moved = 0;
words.forEach((w, i) => {
  const p = sil.find(([a, b]) => w.t >= a - .02 && w.t < b); if (p) { w.t = +(p[1] - .02).toFixed(3); moved++; }
  const prev = words[i - 1]; if (prev && prev.line === w.line && w.t < prev.t + .08) w.t = +(prev.t + .08).toFixed(3);
});
const out = src.replace(/\.wav$/i, '') + '-words.json';
fs.writeFileSync(out, JSON.stringify(words, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${words.length} words, ${moved} moved to the end of a pause -> ${out}`);
