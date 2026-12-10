// For a guess level: which fences does step-by-step logic leave open, and how many ways could they still go?
const fs = require('fs'), path = require('path');
const { E, measure, draw, summary, KEY } = require('./lv.js');
const [file, idxs] = [process.argv[2], (process.argv[3] || '0').split(',').map(Number)];
const arr = JSON.parse(fs.readFileSync(path.join(__dirname, 'x', file), 'utf8'));
const list = Array.isArray(arr) ? arr : Object.values(arr.slots);
for (const i of idxs) {
  const st = list[i], { b, m } = measure(st);
  console.log('\n#' + i + ' ' + summary(m));
  console.log(draw(st));
  const name = c => (c < 0 ? 'edge' : KEY(b.board.cells[c].q, b.board.cells[c].r) + (b.inside[c] ? '(in)' : '(out)'));
  const open = b.board.edges.filter(e => m.logicState[e.i] === 0);
  console.log('open after logic: ' + open.map(e => name(e.c0) + '|' + name(e.c1) + (m.solSt[e.i] === 1 ? ' =FENCE' : ' =none')).join('; '));
  // tiles whose side logic has not settled: any tile touching an open edge
  const cells = new Set(); open.forEach(e => { cells.add(e.c0); if (e.c1 >= 0) cells.add(e.c1); });
  // how many answers fit the bolts if the "one closed fence" rule and characters are all that is known (trial count)
  let fits = 0; const cl = [...cells];
  for (let mask = 0; mask < (1 << Math.min(cl.length, 16)); mask++) {
    const ins = b.inside.slice(); cl.forEach((c, k) => { ins[c] = !!(mask & (1 << k)); });
    const s2 = E.edgesFromInside(b.board, ins);
    const ok = b.level.cells.every((c, ci) => c.clue == null || b.board.cells[ci].edges.filter(e => s2[e] === 1).length === c.clue)
      && b.level.actors.filter(a => a.mode === 'static').every(a => ins[a.startCell] === (a.type === 'zombie'));
    if (ok) fits++;
  }
  console.log('undecided tiles: ' + cl.length + ' (' + cl.map(name).join(' ') + '), bolt-fitting ways to fill them: ' + fits + ' (only 1 makes a single fence)');
}
