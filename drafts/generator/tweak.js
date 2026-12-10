// What-if on one of the designer's levels: add a bolt to each plain tile, or drop each bolt, and re-measure.
const fs = require('fs'), path = require('path');
const { measure, summary } = require('./lv.js');
const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'x', 'slots-before.json'), 'utf8'));
const n = +process.argv[2], mode = process.argv[3];
const base = d.slots[n];
console.log('level ' + n + ' now: ' + summary(measure(base).m));
for (const k of Object.keys(base.tiles)) {
  const t = base.tiles[k];
  if (t.who) continue;
  if ((mode === 'add') === !!t.bolt) continue;
  const st = JSON.parse(JSON.stringify(base)); st.tiles[k].bolt = mode === 'add';
  const { b, m } = measure(st);
  const clue = mode === 'add' ? b.level.cells[b.index.get(k)].clue : '';
  console.log('  ' + mode + ' ' + k + (mode === 'add' ? ' (shows ' + clue + ')' : '') + ': ' + summary(m));
}
