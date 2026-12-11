// Packs the game for itch.io: node tools/itchpack.js
// Builds the game, then writes itch/save-the-baby-zombies.zip holding one file, index.html (itch.io plays the
// index.html inside the zip). The game is a single file with all art, sound and font inside, so nothing else is needed.
// itch/ is kept out of git (see .gitignore). Pictures for the page come from tools/itchshots.js.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');
const out = path.join(root, 'itch'), stage = path.join(out, 'game');

const build = spawnSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' });
if (build.status) process.exit(build.status);

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.copyFileSync(path.join(root, 'Save_the_Baby_Zombies.html'), path.join(stage, 'index.html'));

const zip = path.join(out, 'save-the-baby-zombies.zip');
fs.rmSync(zip, { force: true });
// Windows has no zip command, but PowerShell can make one
const ps = spawnSync('powershell', ['-NoProfile', '-Command',
  `Compress-Archive -Path '${path.join(stage, 'index.html')}' -DestinationPath '${zip}' -Force`], { stdio: 'inherit' });
if (ps.status) process.exit(ps.status);
console.log('itch.io zip: ' + zip + ' (' + Math.round(fs.statSync(zip).size / 1024) + ' KB)');
