// Put the upright drafts of levels 14 and 25 into maker-levels.json (run only when the Level Maker is closed or idle).
// node drafts/upright/merge.js   then: node tools/importlevels.js && node tools/build.js && node tools/validate.js --md VALIDATION.md
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const file = path.join(root, 'maker-levels.json');
let txt = fs.readFileSync(file, 'utf8');
fs.writeFileSync(path.join(root, 'drafts', 'backups', 'maker-levels-' + new Date().toISOString().slice(0, 10) + '-before-upright-14-25.json'), txt);
const lines = txt.split('\n');
for (const n of ['14', '25']) {
  const slot = JSON.parse(fs.readFileSync(path.join(__dirname, 'slot' + n + '.json'), 'utf8'));
  const i = lines.findIndex(l => l.startsWith('"' + n + '": '));
  if (i < 0) throw new Error('slot ' + n + ' not found');
  const cur = JSON.parse(lines[i].replace(/^"\d+": /, '').replace(/,\s*$/, ''));
  if (cur.name !== slot.name) throw new Error('slot ' + n + ' now holds "' + cur.name + '", not "' + slot.name + '": levels were moved, merge by hand');
  const comma = lines[i].trimEnd().endsWith(',') ? ',' : '';
  lines[i] = '"' + n + '": ' + JSON.stringify(slot) + comma;
}
const out = lines.join('\n').replace(/"saved": "[^"]*"/, '"saved": "' + new Date().toISOString() + '"');
JSON.parse(out);
fs.writeFileSync(file, out);
console.log('merged upright 14 and 25');
