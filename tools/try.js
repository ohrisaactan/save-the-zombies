// Quick checker for a hand-designed layout: node tools/try.js '<json {cells,zombies,robots}>' [rules|basic]
const E = require('../src/engine.js'); const G = require('./generate.js');
const spec = JSON.parse(process.argv[2]);
const b = E.buildBoard(spec.cells);
const s = E.solve(b, { zombies: spec.zombies, robots: spec.robots, limit: 2 });
const h = E.humanSolve(b, { zombies: spec.zombies, robots: spec.robots, rules: process.argv[3] === 'basic' ? G.BASIC : null });
console.log('solutions', s.count, 'human solved', h.solved, 'unknown', h.unknown);
h.steps.forEach((st, i) => console.log(i + 1, st.rule, 'cell', st.cell, 'vert', st.vert, st.edges.map(x => x.e + (x.v === 1 ? '+' : 'x')).join(' ')));
if (s.count) { const els = []; spec.cells.forEach((c, i) => { if (c.clue != null) els.push({ kind: 'clue', cell: i, value: c.clue }); });
  spec.zombies.forEach(c => els.push({ kind: 'zombie', cell: c })); spec.robots.forEach(c => els.push({ kind: 'robot', cell: c }));
  console.log(G.ascii(spec.cells, s.solutions[0], els)); }
