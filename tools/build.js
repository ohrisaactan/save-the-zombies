// Builds the single offline game file: inlines the styles, font, character art, engine, levels and game code
// from src/ into the page template (src/game.html) and writes Save_the_Baby_Zombies.html.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const b64 = f => fs.readFileSync(path.join(root, f)).toString('base64');
let html = read('src/game.html');
const put = (marker, content) => {
  if (!html.includes(marker)) throw new Error('marker missing: ' + marker);
  html = html.replace(marker, () => content);
};
const script = file => {
  const code = read(file);
  if (code.includes('</script')) throw new Error(file + ' contains </script');
  return '<script>\n' + code + '\n</script>';
};
// character art (WebP, shrunk from design/characters by ffmpeg; see README) and the Fredoka font (OFL licence)
const ART = { zombieFace: 'zombie_face', robotFace: 'robot_face', robotAlarm: 'robot_face_alarm', zombieFull: 'zombie_full', robotFull: 'robot_full',
  homeBg: 'home_bg', homeZombie: 'home_zombie', homeRobot: 'home_robot', homeAlarm: 'home_robot_alarm', homeDoctor: 'home_doctor', homeLogo: 'home_logo' };
const art = {};
for (const k in ART) art[k] = 'data:image/webp;base64,' + b64('src/assets/' + ART[k] + '.webp');
// optional mood faces for the How to play lessons: used when the file is there, otherwise the plain face is used
const MOODS = { zombieFaceHappy: 'zombie_face_happy', zombieFaceSad: 'zombie_face_sad' };
for (const k in MOODS) if (fs.existsSync(path.join(root, 'src/assets/' + MOODS[k] + '.webp'))) art[k] = 'data:image/webp;base64,' + b64('src/assets/' + MOODS[k] + '.webp');
const font = "@font-face{font-family:'Fredoka';font-style:normal;font-weight:300 700;font-display:block;src:url(data:font/woff2;base64," + b64('src/assets/fredoka.woff2') + ") format('woff2')}";
put('<!--STYLE-->', '<style>\n' + font + '\n' + read('src/style.css') + '\n</style>');
// Dr. Brainstein in the levels uses the same (newer) picture as on the home page
put('<!--ASSETS-->', '<script>\nwindow.ART = ' + JSON.stringify(art) + ';\nART.doctor = ART.homeDoctor;\n</script>');
put('<!--ENGINE-->', script('src/engine.js'));
put('<!--LEVELS-->', script('src/levels.js'));
put('<!--GAME-->', script('src/game.js'));
const out = path.join(root, 'Save_the_Baby_Zombies.html');
fs.writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(1) + ' KB');

// The level maker (src/maker.html + maker.js), also one offline file. It sits next to the game file, so its
// "Play it" button can open the game with the level in the address (#play=...).
html = read('src/maker.html');
put('<!--STYLE-->', '<style>\n' + font + '\n</style>');
put('<!--ASSETS-->', '<script>\nwindow.ART = ' + JSON.stringify({ zombieFace: art.zombieFace, robotFace: art.robotFace }) + ';\n</script>');
put('<!--ENGINE-->', script('src/engine.js'));
put('<!--LEVELS-->', script('src/levels.js'));
put('<!--STATS-->', script('src/levelstats.js'));
put('<!--MAKER-->', script('src/maker.js'));
const makerOut = path.join(root, 'Level_Maker.html');
fs.writeFileSync(makerOut, html);
console.log('wrote', makerOut, (html.length / 1024).toFixed(1) + ' KB');
