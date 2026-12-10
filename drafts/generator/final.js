// Put the chosen puzzles and names together, re-check every one, and write x/new-levels.json for the maker.
const fs = require('fs'), path = require('path');
const { measure, draw, summary, riddle } = require('./lv.js');
const X = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'x', f), 'utf8'));
const PICK = {
  12: ['cand-12-11.json', 2, 'In or Out?'],
  13: ['cand-13-11.json', 3, 'High Fives'],
  14: ['cand-14-11.json', 0, 'Inside Job'],
  21: ['cand-21-5.json', 1, 'Robot on Patrol'],
  22: ['cand-22-5.json', 3, 'Back and Forth'],
  24: ['cand-24-9.json', 1, 'Think Twice'],
  26: ['cand-26-5.json', 1, 'Nap Time'],
  27: ['cand-27-4.json', 3, 'Crowded Street'],
  28: ['cand-28-9.json', 3, 'Brain Teaser'],
  29: ['cand-29-4.json', 0, 'Busy Lab'],
};
// names that no longer fit the level sitting in that slot: [name it has now, new name]
const RENAME = { 7: ['First Steps', 'Zero to Five'], 16: ['Loop Trap', 'First Steps'], 17: ['Bolt Buddies', 'Best Guess'], 18: ['Wander Review', 'Round and Round'] };
const before = X('slots-before.json').slots;
const fills = {};
let bad = 0;
for (const [n, [file, i, name]] of Object.entries(PICK)) {
  const st = X(file)[i]; st.name = name;
  fills[n] = st;
}
const all = {};
for (let n = 1; n <= 31; n++) {
  all[n] = fills[n] || JSON.parse(JSON.stringify(before[n]));
  if (RENAME[n] && all[n].name === RENAME[n][0]) all[n].name = RENAME[n][1];
}
console.log('#  | name | tiles | bolts | fences | moves | glance | rounds | think | tricks | walkers | note');
for (let n = 1; n <= 31; n++) {
  const st = all[n], { b, m } = measure(st);
  const ok = m && m.unique && (!m.walkers || (m.walk && m.walk.ok));
  if (!ok) bad++;
  const rd = m && !m.noGuess && b.list.length < 40 ? riddle(b, m) : null;
  console.log([n + (fills[n] ? '*' : ''), st.name, b.list.length, b.bolts, m.fences, m.moves, m.glanceFences, m.rounds, m.think, m.tricks, m.walkers,
    (ok ? '' : 'PROBLEM ') + (m.noGuess ? '' : 'guess' + (rd ? ' (' + rd.undecided + ' tiles open, ' + rd.ways + ' ways)' : ''))].join(' | '));
}
for (const n of Object.keys(fills)) { console.log('\n== ' + n + '. ' + fills[n].name); for (const w of fills[n].walkers) console.log('   walker ' + w.type + ' ' + w.mode + ' ' + w.route.join(' > ') + ' start ' + w.start); console.log(draw(fills[n])); }
fs.writeFileSync(path.join(__dirname, 'x', 'new-levels.json'), JSON.stringify({ fills, rename: RENAME }));
fs.writeFileSync(path.join(__dirname, 'x', 'all-after.json'), JSON.stringify(all));
console.log('\nproblems: ' + bad);
