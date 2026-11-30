// Inlines engine + levels into the game template -> one standalone offline HTML file.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let html = read('src/game.html');
const inline = (marker, file) => {
  const code = read(file);
  if (code.includes('</script')) throw new Error(file + ' contains </script');
  if (!html.includes(marker)) throw new Error('marker missing: ' + marker);
  html = html.replace(marker, () => '<script>\n' + code + '\n</script>');
};
inline('<!--ENGINE-->', 'src/engine.js');
inline('<!--LEVELS-->', 'src/levels.js');
const out = path.join(root, 'Save_the_Zombies.html');
fs.writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(1) + ' KB');
