const fs = require('fs'), path = require('path');
const { measure, draw, summary } = require('./lv.js');
const file = process.argv[2] || 'slots-before.json';
const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'x', file), 'utf8'));
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
for (let n = 1; n <= 31; n++) {
  if (only && !only.includes(n)) continue;
  const st = d.slots[n], nt = Object.keys(st.tiles).length;
  if (nt <= 1) { console.log(`\n== ${n}. ${st.name}  (not made)`); continue; }
  const { b, m } = measure(st);
  console.log(`\n== ${n}. ${st.name}  tiles ${nt}, bolts ${b.bolts}, babies ${b.list.filter(t => t.who === 'zombie').length}, robots ${b.list.filter(t => t.who === 'robot').length}`);
  console.log('   ' + summary(m));
  if (m && m.unique) console.log('   steps: ' + Object.entries(m.ruleKinds || {}).map(([k, v]) => k + ':' + v).join(' ') + ' | tiers ' + JSON.stringify(m.tiers));
  for (const w of st.walkers || []) console.log(`   walker ${w.type} ${w.mode} route ${w.route.join(' > ')} start ${w.start}`);
  console.log(draw(st).split('\n').map(l => '   ' + l).join('\n'));
}
