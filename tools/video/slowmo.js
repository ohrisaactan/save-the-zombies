// Slow motion for part of a finished video: slowmo(file, from, to, factor) plays from..to (seconds) `factor` times
// slower and rewrites the file. The sound of that part is slowed the same way, so it also drops in pitch
// (a deep "slow-motion" zap). Everything after it starts later by the added time.
const { spawnSync } = require('child_process'), fs = require('fs');
module.exports = (file, from, to, factor) => {
  const tmp = file.replace(/\.mp4$/, '.slow.mp4'), f = from.toFixed(3), t = to.toFixed(3);
  const fc = [
    `[0:v]trim=0:${f},setpts=PTS-STARTPTS[v0]`, `[0:v]trim=${f}:${t},setpts=(PTS-STARTPTS)*${factor},fps=60[v1]`, `[0:v]trim=${t},setpts=PTS-STARTPTS[v2]`,
    `[0:a]atrim=0:${f},asetpts=PTS-STARTPTS[a0]`, `[0:a]atrim=${f}:${t},asetpts=PTS-STARTPTS,asetrate=48000/${factor},aresample=48000[a1]`, `[0:a]atrim=${t},asetpts=PTS-STARTPTS[a2]`,
    '[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]',
  ].join(';');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('slow motion failed');
  fs.renameSync(tmp, file);
  console.log('[video] slow motion ' + factor + 'x from ' + f + ' s to ' + t + ' s');
};
