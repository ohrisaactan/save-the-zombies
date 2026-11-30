// Cross-checks the fast solver against brute force over all 2^n inside sets (radius-2 boards).
const E = require('../src/engine.js');
let rng = 12345; const rand = () => (rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648;
const base = E.hexRadiusCells(2);
let mismatches = 0; const counts = [];
for (let trial = 0; trial < 40; trial++) {
  const cells = base.map(c => ({ ...c, clue: rand() < 0.3 ? Math.floor(rand() * 5) : null }));
  const b = E.buildBoard(cells);
  const zombies = [], robots = [];
  b.cells.forEach(c => { const x = rand(); if (c.clue == null && x < 0.08) zombies.push(c.i); else if (c.clue == null && x < 0.14) robots.push(c.i); });
  const actors = zombies.map(c => ({ type: 'zombie', cell: c })).concat(robots.map(c => ({ type: 'robot', cell: c })));
  const n = b.cells.length; let brute = 0;
  for (let mask = 1; mask < (1 << n); mask++) {
    const inside = []; for (let i = 0; i < n; i++) inside.push((mask >> i) & 1);
    const st = E.edgesFromInside(b, inside);
    if (E.analyze(b, st, actors).solved) brute++;
  }
  const fast = E.solve(b, { zombies, robots, limit: 1e9 }).count;
  counts.push(brute);
  if (fast !== brute) { mismatches++; console.log('MISMATCH trial', trial, fast, brute); }
}
console.log("selftest done, mismatches:", mismatches, "solution counts:", counts.join(" "));
