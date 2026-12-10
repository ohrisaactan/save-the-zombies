// Play data set-up (see PLAYDATA.md).
//   node tools/sheetsetup.js           makes playtests/google-sheet-script.gs: the script to paste into your Google
//                                      Sheet, with a random secret key filled in (made once, then reused)
//   node tools/sheetsetup.js <url>     after deploying: puts the web-app address into the game (SHEET_URL in
//                                      src/game.js), rebuilds, and writes your private results link to
//                                      playtests/results-link.txt
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'playtests');
const mine = path.join(dir, 'google-sheet-script.gs');
fs.mkdirSync(dir, { recursive: true });

let key;
if (fs.existsSync(mine)) {
  key = (fs.readFileSync(mine, 'utf8').match(/const KEY = '([^']+)'/) || [])[1];
}
if (!key || key.startsWith('PUT-')) {
  key = crypto.randomBytes(12).toString('base64url');
  const tpl = fs.readFileSync(path.join(__dirname, 'google-sheet-script.gs'), 'utf8');
  fs.writeFileSync(mine, tpl.replace("'PUT-YOUR-SECRET-KEY-HERE'", "'" + key + "'"));
  console.log('Made ' + path.relative(root, mine) + ' with a new secret key.');
} else {
  console.log('Your script is ' + path.relative(root, mine) + ' (secret key already made).');
}

const url = process.argv[2];
if (url) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
    console.error('That does not look like a web-app address. It should look like https://script.google.com/macros/s/.../exec');
    process.exit(1);
  }
  const gamePath = path.join(root, 'src', 'game.js');
  const game = fs.readFileSync(gamePath, 'utf8');
  if (!/const SHEET_URL = '[^']*';/.test(game)) { console.error('Could not find SHEET_URL in src/game.js'); process.exit(1); }
  fs.writeFileSync(gamePath, game.replace(/const SHEET_URL = '[^']*';/, "const SHEET_URL = '" + url + "';"));
  execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' });
  const link = url + '?key=' + key;
  fs.writeFileSync(path.join(dir, 'results-link.txt'), link + '\n');
  console.log('The game now sends play data to your sheet (after you publish).');
  console.log('Your private results link (paste it into Play_Results.html once): ' + link);
}
