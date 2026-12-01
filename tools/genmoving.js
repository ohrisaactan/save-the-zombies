// Moving-level design assistant. Picks a target loop, places walker routes that cross it, then adds clues and
// sitting characters until the static fence is solvable by named rules (walkers ignored) and unique.
// Usage: node tools/genmoving.js <M1|M2|M3> [attempts] [seed] [show]
const E = require('../src/engine.js');
const G = require('./generate.js');

const ALL = null;
const EASY = new Set(['known', 'spread', 'side', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead']);

const CONFIGS = {
  // bridge level: one wandering baby on a small board
  M1: { cells: G.brick([3, 4, 3, 4, 3]), fill: [0.35, 0.55], clueValues: [0, 1, 2, 3, 4], rules: EASY, maxEls: 7,
    w: { clue: 2, zombie: 1, robot: 1 }, routes: [{ type: 'zombie', shape: 'pair' }], sitters: { zombie: 1, robot: 1 } },
  // two patrolling robots
  M2: { cells: E.hexRadiusCells(2), fill: [0.4, 0.6], clueValues: [0, 1, 2, 3, 4], rules: ALL, maxEls: 9,
    w: { clue: 2, zombie: 1, robot: 1 }, routes: [{ type: 'robot', shape: 'tri' }, { type: 'robot', shape: 'line3' }], sitters: { zombie: 1, robot: 0 } },
  // complex: two wandering babies and two patrolling robots on a bigger board
  M3: { cells: E.hexRadiusCells(3), fill: [0.4, 0.55], clueValues: [0, 1, 2, 3, 4, 5], rules: ALL, maxEls: 16,
    w: { clue: 2, zombie: 1, robot: 1 },
    routes: [{ type: 'zombie', shape: 'line3' }, { type: 'zombie', shape: 'pair' }, { type: 'robot', shape: 'tri' }, { type: 'robot', shape: 'line3' }],
    sitters: { zombie: 1, robot: 1 } },
};

function routeCandidates(b, inside, shape) {
  const mixed = cells => new Set(cells.map(c => !!inside[c])).size === 2;
  const out = [];
  if (shape === 'pair') b.edges.forEach(e => { if (e.c1 >= 0 && mixed([e.c0, e.c1])) out.push([e.c0, e.c1]); });
  if (shape === 'tri') b.verts.forEach(v => { if (v.cells.length === 3 && mixed(v.cells)) out.push(v.cells.slice()); });
  if (shape === 'line3') b.cells.forEach(m => {
    const nb = m.nbr.filter(x => x >= 0);
    for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) {
      const a = nb[i], c = nb[j];
      if (b.cells[a].nbr.includes(c)) continue; // must be a bent or straight line, not a triangle
      if (mixed([a, m.i, c])) out.push([a, m.i, c]);
    }
  });
  return out;
}

function pickRoutes(b, inside, rng, specs) {
  const used = new Set(), near = new Set(), routes = [];
  for (const sp of specs) {
    const cands = routeCandidates(b, inside, sp.shape).filter(r => r.every(c => !used.has(c) && !near.has(c)));
    if (!cands.length) return null;
    const cells = cands[Math.floor(rng() * cands.length)];
    // babies start outside (they must wander in), robots start inside (they must wander out)
    const startCell = cells.find(c => !!inside[c] === (sp.type === 'robot')) ?? cells[0];
    routes.push({ type: sp.type, cells, mode: sp.shape === 'tri' ? 'loop' : 'pingpong', startCell });
    cells.forEach(c => { used.add(c); b.cells[c].nbr.forEach(nb => { if (nb >= 0) near.add(nb); }); });
  }
  return routes;
}

function run(id, attempts, seed, show) {
  const cfg = CONFIGS[id], rng = G.mkRng(seed);
  const found = [];
  for (let a = 0; a < attempts; a++) {
    let routes = null;
    const gcfg = {
      cells: cfg.cells, fill: cfg.fill, clueValues: cfg.clueValues, rules: cfg.rules, w: cfg.w,
      exclude: (b, inside, r) => { routes = pickRoutes(b, inside, r, cfg.routes); return routes ? routes.flatMap(x => x.cells) : null; },
      seed: (b, inside, cand, r) => {
        const els = [], usedC = new Set();
        for (const type of ['zombie', 'robot']) for (let k = 0; k < (cfg.sitters[type] || 0); k++) {
          const pool = cand.filter(c => c.kind === type && !usedC.has(c.cell));
          if (!pool.length) return null;
          const p = pool[Math.floor(r() * pool.length)];
          usedC.add(p.cell); els.push({ ...p, locked: true });
        }
        return els;
      },
    };
    const g = G.generate(gcfg, rng);
    if (!g || g.bad || g.els.length > cfg.maxEls) continue;
    g.routes = routes;
    g.score = -g.els.length + Object.keys(g.usage).length * 0.6 + Math.min(g.steps, 60) * 0.03;
    found.push(g);
  }
  found.sort((x, y) => y.score - x.score);
  console.log(id, 'accepted', found.length, 'of', attempts);
  found.slice(0, show).forEach((g, k) => {
    const extra = {};
    g.routes.forEach(r => r.cells.forEach(c => { extra[c] = r.type === 'zombie' ? 'b' : 'r'; }));
    console.log('#' + k, 'score', g.score.toFixed(2), 'elements', g.els.length, 'steps', g.steps, JSON.stringify(g.usage));
    console.log(G.ascii(cfg.cells, g.inside, g.els, extra));
    console.log(JSON.stringify({ inside: g.inside.map((x, i) => x ? i : -1).filter(i => i >= 0), els: g.els.map(({ kind, cell, value }) => ({ kind, cell, value })), routes: g.routes }));
  });
}

if (require.main === module) run(process.argv[2] || 'M1', +process.argv[3] || 400, +process.argv[4] || 5, +process.argv[5] || 3);
