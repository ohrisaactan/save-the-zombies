// Static early-level design assistant (tutorial-to-campaign ramp).
// Usage: node tools/genstatic.js <S3|S4|S5> [attempts] [seed] [show]
const E = require('../src/engine.js');
const G = require('./generate.js');

const TUT = new Set(['known', 'spread', 'side', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead']);
const BASIC = new Set(['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead']);
const custom = list => list.map(([q, r]) => ({ q, r }));
const pick = (arr, rng) => arr.length ? arr[Math.floor(rng() * arr.length)] : null;

// seed helpers: lock a zero clue (outside the fence) and a set of characters
function seedWith(opts) {
  return (b, inside, cand, rng) => {
    const els = [], used = new Set();
    const take = c => { used.add(c.cell); els.push({ ...c, locked: true }); };
    if (opts.zero) {
      const z = pick(cand.filter(c => c.kind === 'clue' && c.value === 0 && !inside[c.cell]), rng);
      if (!z) return null; take(z);
    }
    if (opts.twoBabies) {
      const pairs = b.edges.filter(e => e.c1 >= 0 && inside[e.c0] && inside[e.c1] && !used.has(e.c0) && !used.has(e.c1));
      const e = pick(pairs, rng); if (!e) return null;
      take({ kind: 'zombie', cell: e.c0, w: 1 }); take({ kind: 'zombie', cell: e.c1, w: 1 });
    }
    for (const [type, n] of [['zombie', opts.babies || 0], ['robot', opts.robots || 0]]) for (let k = 0; k < n; k++) {
      const c = pick(cand.filter(x => x.kind === type && !used.has(x.cell)), rng);
      if (!c) return null; take(c);
    }
    return els;
  };
}

const CONFIGS = {
  // level 3: "No Power Here" - zero tile, two babies side by side
  S3: { shapes: [custom([[0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1]]), custom([[0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, -1]]), G.brick([3, 4])],
    fill: [0.25, 0.45], clueValues: [0, 1, 2, 3], rules: TUT, w: { clue: 2, zombie: 0.6, robot: 1 },
    seed: seedWith({ zero: true, twoBabies: true, robots: 1 }),
    accept: g => g.usage.zero && g.els.length <= 6 && g.steps >= 6 && g.steps <= 25 },
  // level 4: harder First Rescue
  S4: { shapes: [G.brick([3, 4, 3]), G.brick([4, 3, 4])], fill: [0.35, 0.55], clueValues: [0, 1, 2, 3, 4], rules: TUT, w: { clue: 2, zombie: 1, robot: 1 },
    seed: seedWith({ babies: 2, robots: 2 }),
    accept: g => g.els.filter(e => e.kind === 'clue').length >= 2 && g.els.length <= 8 && g.steps >= 15 },
  // level 5: "Mind the Corners" - bridge into Zero Power, corner logic on a mid-size board
  S5: { shapes: [G.brick([3, 4, 3, 4]), G.brick([4, 3, 4, 3])], fill: [0.35, 0.55], clueValues: [0, 1, 2, 3, 4], rules: BASIC, w: { clue: 2, zombie: 1, robot: 1 },
    seed: seedWith({ babies: 1, robots: 1 }),
    accept: g => (g.usage.vtxCont || 0) + (g.usage.vtxDead || 0) >= 6 && g.els.length <= 8 && g.els.every(e => !(e.kind === 'clue' && e.value === 0 && g.inside[e.cell])) },
};

function run(id, attempts, seed, show) {
  const cfg = CONFIGS[id], rng = G.mkRng(seed), found = [];
  for (let a = 0; a < attempts; a++) {
    const shape = cfg.shapes[a % cfg.shapes.length];
    const g = G.generate({ cells: shape, fill: cfg.fill, clueValues: cfg.clueValues, rules: cfg.rules, w: cfg.w, seed: cfg.seed }, rng);
    if (!g || g.bad || !cfg.accept(g)) continue;
    g.shape = shape;
    g.score = -g.els.length + Object.keys(g.usage).length * 0.6 + Math.min(g.steps, 50) * 0.04;
    found.push(g);
  }
  found.sort((x, y) => y.score - x.score);
  console.log(id, 'accepted', found.length, 'of', attempts);
  found.slice(0, show).forEach((g, k) => {
    console.log('#' + k, 'score', g.score.toFixed(2), 'elements', g.els.length, 'steps', g.steps, JSON.stringify(g.usage));
    console.log(G.ascii(g.shape, g.inside, g.els));
    console.log(JSON.stringify({ cells: g.shape.map(c => [c.q, c.r]), inside: g.inside.map((x, i) => x ? i : -1).filter(i => i >= 0), els: g.els.map(({ kind, cell, value }) => ({ kind, cell, value })) }));
  });
}
if (require.main === module) run(process.argv[2] || 'S3', +process.argv[3] || 400, +process.argv[4] || 3, +process.argv[5] || 3);
