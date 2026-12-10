const G = require('./gen.js'), fs = require('fs'), path = require('path');
const SPECS = require('./specs.js');
const slot = process.argv[2], seed = +(process.argv[3] || 1), tries = +(process.argv[4] || 300), keep = +(process.argv[5] || 6);
const spec = SPECS[slot];
const t0 = Date.now(), res = G.run(spec, seed, tries, keep);
console.log('slot ' + slot + ': ' + res.length + ' kept, ' + (Date.now() - t0) + ' ms');
res.forEach((a, i) => {
  console.log('\n-- ' + slot + '#' + seed + '.' + i + '  d=' + a.d.toFixed(1) + '  tiles ' + a.b.list.length + ', bolts ' + a.b.bolts + ' | ' + G.summary(a.m) + (a.m.walk ? ' extra ' + a.m.walk.extra : '') + (a.m.noGuess ? '' : ' riddle ' + JSON.stringify(require('./lv.js').riddle(a.b, a.m))));
  for (const w of a.state.walkers) console.log('   walker ' + w.type + ' ' + w.mode + ' ' + w.route.join(' > ') + ' start ' + w.start);
  console.log(G.draw(a.state).split('\n').map(l => '   ' + l).join('\n'));
});
fs.writeFileSync(path.join(__dirname, 'x', 'cand-' + slot + '-' + seed + '.json'), JSON.stringify(res.map(a => a.state)));
