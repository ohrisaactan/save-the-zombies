// Level design assistant. Searches target loops + clue/character sets that are
// (a) solvable from an empty board by the named human rules alone, and (b) unique per the exhaustive solver.
// Usage: node tools/generate.js <L1|L2|L3|L4> [attempts] [seed]
const E = require('../src/engine.js');

function mkRng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function brick(rowsWidths) { // odd rows shifted right half a cell
  const out = [];
  rowsWidths.forEach((w, r) => { for (let col = 0; col < w; col++) out.push({ q: col - (r - (r & 1)) / 2, r }); });
  return out;
}

function trueClue(board, inside, ci) {
  const c = board.cells[ci]; let n = 0;
  for (const nb of c.nbr) if ((nb < 0 ? 0 : inside[nb]) !== inside[ci]) n++;
  return n;
}

function outsideConnected(board, inside) {
  const n = board.cells.length, seen = new Uint8Array(n), q = [];
  board.cells.forEach(c => { if (!inside[c.i] && c.nbr.some(x => x < 0)) { seen[c.i] = 1; q.push(c.i); } });
  while (q.length) { const c = board.cells[q.pop()]; for (const nb of c.nbr) if (nb >= 0 && !seen[nb] && !inside[nb]) { seen[nb] = 1; q.push(nb); } }
  return board.cells.every(c => inside[c.i] || seen[c.i]);
}

function randomRegion(board, size, rng) {
  for (let tries = 0; tries < 200; tries++) {
    const n = board.cells.length, inside = new Array(n).fill(0);
    let cur = [Math.floor(rng() * n)]; inside[cur[0]] = 1;
    while (cur.length < size) {
      const fr = [];
      cur.forEach(c => board.cells[c].nbr.forEach(nb => { if (nb >= 0 && !inside[nb]) fr.push(nb); }));
      if (!fr.length) break;
      const pick = fr[Math.floor(rng() * fr.length)];
      inside[pick] = 1;
      if (!outsideConnected(board, inside)) { inside[pick] = 0; continue; }
      cur.push(pick);
    }
    if (cur.length === size && outsideConnected(board, inside)) return inside;
  }
  return null;
}

function elementsToOpts(els) {
  return {
    zombies: els.filter(e => e.kind === 'zombie').map(e => e.cell),
    robots: els.filter(e => e.kind === 'robot').map(e => e.cell),
    clues: new Map(els.filter(e => e.kind === 'clue').map(e => [e.cell, e.value])),
  };
}
function boardWith(cellsBase, els) {
  const o = elementsToOpts(els);
  return { board: E.buildBoard(cellsBase.map((c, i) => ({ q: c.q, r: c.r, clue: o.clues.has(i) ? o.clues.get(i) : null }))), o };
}
function human(cellsBase, els, rules) {
  const { board, o } = boardWith(cellsBase, els);
  return E.humanSolve(board, { zombies: o.zombies, robots: o.robots, rules });
}

function generate(cfg, rng) {
  const board0 = E.buildBoard(cfg.cells);
  const n = board0.cells.length;
  const inside = cfg.inside || randomRegion(board0, Math.round(n * (cfg.fill[0] + rng() * (cfg.fill[1] - cfg.fill[0]))), rng);
  if (!inside) return null;
  const excluded = new Set(cfg.exclude ? cfg.exclude(board0, inside, rng) || [] : []);
  if (cfg.exclude && excluded.size === 0) return null;
  const cand = [];
  for (let i = 0; i < n; i++) {
    if (excluded.has(i)) continue;
    const v = trueClue(board0, inside, i);
    if (cfg.clueValues.includes(v)) cand.push({ kind: 'clue', cell: i, value: v, w: cfg.w.clue * (cfg.w.byValue ? (cfg.w.byValue[v] ?? 1) : 1) });
    if (inside[i] && cfg.w.zombie > 0) cand.push({ kind: 'zombie', cell: i, w: cfg.w.zombie });
    if (!inside[i] && cfg.w.robot > 0) cand.push({ kind: 'robot', cell: i, w: cfg.w.robot });
  }
  let els = [];
  if (cfg.seed) { const s = cfg.seed(board0, inside, cand, rng); if (!s) return null; els = s; }
  const used = () => new Set(els.map(e => e.cell));
  let res = human(cfg.cells, els, cfg.rules);
  let guard = 0;
  while (!res.solved && guard++ < n) {
    const u = used();
    const base = n * 10 - res.unknown; // progress proxy
    let best = null, bestScore = -1;
    for (const c of cand) {
      if (u.has(c.cell)) continue;
      const r = human(cfg.cells, els.concat([c]), cfg.rules);
      const prog = (r.solved ? 1000 : 0) + (res.unknown - r.unknown);
      const score = prog * c.w + rng() * 0.9;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    if (!best) break;
    els.push(best);
    res = human(cfg.cells, els, cfg.rules);
  }
  if (!res.solved) return null;
  // prune redundant elements (try removing low-priority kinds first)
  const order = els.slice().sort((a, b) => (a.w - b.w) + (rng() - 0.5) * 0.5);
  for (const e of order) {
    if (e.locked) continue;
    const trial = els.filter(x => x !== e);
    if (human(cfg.cells, trial, cfg.rules).solved) els = trial;
  }
  const { board, o } = boardWith(cfg.cells, els);
  const sol = E.solve(board, { zombies: o.zombies, robots: o.robots, limit: 2 });
  if (sol.count !== 1) return { bad: 'not unique', count: sol.count };
  const final = E.humanSolve(board, { zombies: o.zombies, robots: o.robots, rules: cfg.rules });
  const usage = {};
  final.steps.forEach(s => usage[s.rule] = (usage[s.rule] || 0) + 1);
  return { inside, els, excluded: [...excluded], usage, steps: final.steps.length, board };
}

function ascii(cells, inside, els, extra) {
  const map = new Map(els.map(e => [e.cell, e]));
  const rows = new Map();
  cells.forEach((c, i) => { if (!rows.has(c.r)) rows.set(c.r, []); rows.get(c.r).push(i); });
  const minX = Math.min(...cells.map(c => c.q + c.r / 2));
  let out = '';
  [...rows.keys()].sort((a, b) => a - b).forEach(r => {
    let line = ''; const ids = rows.get(r).sort((a, b) => cells[a].q - cells[b].q);
    ids.forEach(i => {
      const x = Math.round((cells[i].q + cells[i].r / 2 - minX) * 4);
      while (line.length < x) line += ' ';
      const e = map.get(i);
      let t = e ? (e.kind === 'clue' ? String(e.value) : e.kind === 'zombie' ? 'Z' : 'R') : (extra && extra[i]) || '.';
      line += inside[i] ? '[' + t + ']' : ' ' + t + ' ';
    });
    out += line + '\n';
  });
  return out;
}

const BASIC = new Set(['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead', 'spread', 'side']);
const ALL = null;
const L3RULES = new Set(['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead', 'pair1', 'loop']);

const CONFIGS = {
  L1: {
    cells: E.hexRadiusCells(1), fill: [0.4, 0.6], clueValues: [1, 2, 3, 4],
    w: { clue: 2, zombie: 2, robot: 2 }, rules: new Set(['known', 'spread', 'side', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead']),
    accept: g => g.els.filter(e => e.kind === 'zombie').length >= 2 && g.els.filter(e => e.kind === 'robot').length >= 2 && g.els.some(e => e.kind === 'clue') && adjacentZR(g) && g.els.length <= 6,
    score: g => -g.els.length + Object.keys(g.usage).length * 0.5,
  },
  L2: {
    cells: E.hexRadiusCells(2), fill: [0.35, 0.55], clueValues: [0, 1, 2, 3, 4],
    w: { clue: 2, zombie: 1.2, robot: 1.2, byValue: { 0: 1.5 } }, rules: new Set(['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead']),
    seed: (b, inside, cand, rng) => { const z = cand.filter(c => c.kind === 'clue' && c.value === 0); if (!z.length) return null; const p = z[Math.floor(rng() * z.length)]; return withChars([{ ...p, locked: true }], cand, rng); },
    accept: g => g.usage.zero && g.els.every(e => !(e.kind === 'clue' && e.value === 0 && g.inside[e.cell])) && (g.usage.vtxDead || 0) + (g.usage.vtxCont || 0) >= 2 && g.els.length <= 10 && g.els.some(e => e.kind === 'zombie') && g.els.some(e => e.kind === 'robot'),
    score: g => -g.els.length * 1.5 + Object.keys(g.usage).length + Math.min(g.steps, 25) * 0.15,
  },
  L3: {
    cells: brick([4, 3, 4, 3, 4, 3, 4]), fill: [0.4, 0.55], clueValues: [0, 1, 2, 3, 4, 5],
    w: { clue: 2, zombie: 0.7, robot: 0.7 }, rules: L3RULES,
    seed: (b, inside, cand, rng) => {
      const val = new Map(cand.filter(c => c.kind === 'clue').map(c => [c.cell, c]));
      const prs = [];
      b.edges.forEach(e => { if (e.c1 < 0) return; const a = val.get(e.c0), c = val.get(e.c1); if (a && c && a.value === 1 && (c.value === 1 || c.value === 2)) prs.push([a, c]); else if (a && c && c.value === 1 && a.value === 2) prs.push([a, c]); });
      if (!prs.length) return null;
      const p = prs[Math.floor(rng() * prs.length)];
      return withChars([{ ...p[0], locked: true }, { ...p[1], locked: true }], cand, rng);
    },
    accept: g => g.usage.pair1 && g.usage.full && !human(CONFIGS.L3.cells, g.els, new Set([...L3RULES].filter(r => r !== 'pair1'))).solved && g.els.length <= 13,
    score: g => -g.els.length + Object.keys(g.usage).length * 1.2 + Math.min(g.steps, 40) * 0.1,
  },
  L4: {
    cells: E.hexRadiusCells(2), fill: [0.4, 0.55], clueValues: [1, 2, 3, 4],
    w: { clue: 2, zombie: 1, robot: 1 }, rules: ALL,
    seed: (b, inside, cand, rng) => withChars([], cand, rng),
    exclude: (b, inside, rng) => {
      // pick a 2-cell baby route across the loop and a 3-cell robot triangle across the loop
      const cross = b.edges.filter(e => e.c1 >= 0 && inside[e.c0] !== inside[e.c1]);
      const tri = b.verts.filter(v => v.cells.length === 3 && new Set(v.cells.map(c => inside[c])).size === 2);
      if (!cross.length || !tri.length) return null;
      for (let t = 0; t < 50; t++) {
        const e = cross[Math.floor(rng() * cross.length)], v = tri[Math.floor(rng() * tri.length)];
        const babyCells = [e.c0, e.c1], robotCells = v.cells.slice();
        if (babyCells.some(c => robotCells.includes(c))) continue;
        // keep routes apart (no adjacency) for readability
        if (babyCells.some(c => b.cells[c].nbr.some(nb => robotCells.includes(nb)))) continue;
        CONFIGS.L4._routes = { babyCells, robotCells };
        return babyCells.concat(robotCells);
      }
      return null;
    },
    accept: g => g.els.length <= 10,
    score: g => -g.els.length + Object.keys(g.usage).length + Math.min(g.steps, 25) * 0.1,
  },
};

function pickOne(arr, rng) { return arr.length ? arr[Math.floor(rng() * arr.length)] : null; }
function withChars(els, cand, rng) {
  const used = new Set(els.map(e => e.cell));
  const z = pickOne(cand.filter(c => c.kind === 'zombie' && !used.has(c.cell)), rng);
  const r = pickOne(cand.filter(c => c.kind === 'robot' && !used.has(c.cell)), rng);
  if (!z || !r) return null;
  return els.concat([{ ...z, locked: true }, { ...r, locked: true }]);
}
function adjacentZR(g) {
  const z = g.els.filter(e => e.kind === 'zombie').map(e => e.cell), r = g.els.filter(e => e.kind === 'robot').map(e => e.cell);
  return z.some(a => g.board.cells[a].nbr.some(nb => r.includes(nb)));
}

if (require.main === module) {
  const id = process.argv[2] || 'L2', attempts = +process.argv[3] || 300, seed = +process.argv[4] || 7;
  const cfg = CONFIGS[id], rng = mkRng(seed);
  const found = [];
  for (let a = 0; a < attempts; a++) {
    const g = generate(cfg, rng);
    if (!g || g.bad || !cfg.accept(g)) continue;
    if (id === 'L4') g.routes = CONFIGS.L4._routes;
    g.score = cfg.score(g);
    found.push(g);
  }
  found.sort((a, b) => b.score - a.score);
  console.log(id, 'accepted', found.length, 'of', attempts);
  found.slice(0, +process.argv[5] || 3).forEach((g, k) => {
    const extra = {};
    if (g.routes) { g.routes.babyCells.forEach(c => extra[c] = 'b'); g.routes.robotCells.forEach(c => extra[c] = 'r'); }
    console.log('#' + k, 'score', g.score.toFixed(2), 'elements', g.els.length, 'steps', g.steps, JSON.stringify(g.usage));
    console.log(ascii(cfg.cells, g.inside, g.els, extra));
    console.log(JSON.stringify({ inside: g.inside.map((x, i) => x ? i : -1).filter(i => i >= 0), els: g.els.map(({ kind, cell, value }) => ({ kind, cell, value })), routes: g.routes }));
  });
}
module.exports = { CONFIGS, generate, ascii, brick, mkRng, BASIC };
