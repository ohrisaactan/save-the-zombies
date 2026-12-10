// Level generator: board shape -> answer region -> characters -> bolts carved down to a target difficulty.
const { E, LS, KEY, build, measure, draw, summary } = require('./lv.js');
function RNG(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const pick = (rnd, items, w) => { const tot = w.reduce((a, b) => a + b, 0); let x = rnd() * tot; for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1]; };
const shuffle = (rnd, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const between = (v, [lo, hi]) => (v < lo ? lo - v : v > hi ? v - hi : 0);

function blob(N, rnd, compact) {
  const set = new Map([['0,0', [0, 0]]]);
  while (set.size < N) {
    const front = new Map();
    for (const [q, r] of set.values()) for (const [a, b] of DIRS) { const k = KEY(q + a, r + b); if (!set.has(k)) front.set(k, (front.get(k) || 0) + 1); }
    const items = [...front.keys()], w = items.map(k => Math.pow(front.get(k), compact));
    const k = pick(rnd, items, w), [q, r] = k.split(',').map(Number);
    set.set(k, [q, r]);
  }
  return [...set.values()].map(([q, r]) => ({ q, r }));
}
function rows(lens) {
  const out = [];
  lens.forEach((L, r) => { const q0 = Math.round(-(L - 1) / 2 - r / 2); for (let i = 0; i < L; i++) out.push({ q: q0 + i, r }); });
  return out;
}
function oneLoop(board, inside) { const an = E.analyze(board, E.edgesFromInside(board, inside), []); return an.closed && an.loops === 1; }
function region(board, size, rnd, snaky) {
  const n = board.cells.length, inside = new Array(n).fill(false);
  inside[Math.floor(rnd() * n)] = true;
  for (let count = 1; count < size; count++) {
    const front = new Map();
    for (let i = 0; i < n; i++) if (inside[i]) for (const nb of board.cells[i].nbr) if (nb >= 0 && !inside[nb]) front.set(nb, (front.get(nb) || 0) + 1);
    if (!front.size) break;
    const items = [...front.keys()], w = items.map(c => Math.pow(front.get(c), snaky));
    inside[pick(rnd, items, w)] = true;
  }
  return oneLoop(board, inside) ? inside : null;
}
// a walker route: len tiles in a row of touching tiles (loop: three tiles that all touch)
function route(board, len, mode, rnd, ok) {
  const n = board.cells.length;
  for (let tries = 0; tries < 60; tries++) {
    const r = [Math.floor(rnd() * n)];
    while (r.length < len) {
      const last = r[r.length - 1], opts = board.cells[last].nbr.filter(x => x >= 0 && !r.includes(x) && (mode !== 'loop' || r.every(y => board.cells[y].nbr.includes(x))));
      if (!opts.length) break;
      r.push(opts[Math.floor(rnd() * opts.length)]);
    }
    if (r.length === len && ok(r)) return r;
  }
  return null;
}
/* spec: { cells(rnd) -> [{q,r}], inside:[lo,hi], snaky, babies, robots, walkers:[{type,len,mode,cross}], noGuess, guess,
           want:{rounds,think,tricks,bolts,glance}, filter(b, m, state), final(b, m, state) } */
function attempt(spec, rnd) {
  const cellsQR = spec.cells(rnd);
  const board = E.buildBoard(cellsQR.map(c => ({ q: c.q, r: c.r, clue: null })));
  const n = board.cells.length;
  const size = spec.inside[0] + Math.floor(rnd() * (spec.inside[1] - spec.inside[0] + 1));
  const inside = region(board, size, rnd, spec.snaky == null ? 0 : spec.snaky);
  if (!inside) return null;
  const used = new Set(), walkers = [];
  for (const w of spec.walkers || []) {
    const good = c => inside[c] === (w.type === 'zombie');
    const r = route(board, w.len, w.mode, rnd, r => r.every(c => !used.has(c)) && r.some(good) && (w.cross ? r.some(c => !good(c)) : r.every(good)));
    if (!r) return null;
    r.forEach(c => used.add(c));
    walkers.push({ type: w.type, route: r, start: r[Math.floor(rnd() * r.length)], mode: w.mode });
  }
  const who = new Array(n).fill(null);
  const place = (type, count) => {
    for (let k = 0; k < count; k++) {
      const opts = []; for (let i = 0; i < n; i++) if (!used.has(i) && inside[i] === (type === 'zombie')) opts.push(i);
      if (!opts.length) return false;
      // spread them out: prefer tiles far from characters already placed
      const placed = [...used].filter(i => who[i] === type);
      const w = opts.map(i => placed.length ? Math.pow(Math.min(...placed.map(j => Math.hypot(board.cells[i].x - board.cells[j].x, board.cells[i].y - board.cells[j].y))), 2) : 1);
      const c = pick(rnd, opts, w); who[c] = type; used.add(c);
    }
    return true;
  };
  if (!place('zombie', spec.babies || 0) || !place('robot', spec.robots || 0)) return null;
  const keyOf = i => KEY(board.cells[i].q, board.cells[i].r);
  const state = { name: '', tiles: {}, walkers: walkers.map(w => ({ type: w.type, route: w.route.map(keyOf), start: keyOf(w.start), mode: w.mode })) };
  for (let i = 0; i < n; i++) state.tiles[keyOf(i)] = { q: board.cells[i].q, r: board.cells[i].r, who: who[i], bolt: !used.has(i), inside: !!inside[i] };
  const free = Object.keys(state.tiles).filter(k => state.tiles[k].bolt);
  const W = spec.want || {};
  const evalNow = () => {
    const { b, m } = measure(state, { maxNodes: spec.maxNodes || 150000, skipWalkers: true });
    if (!m || !m.unique) return null;
    if (spec.noGuess && !m.noGuess) return null;
    return { b, m };
  };
  const dist = (b, m) => (W.rounds ? between(m.rounds, W.rounds) * .6 : 0) + (W.think ? between(m.think, W.think) * 2 : 0) + (W.tricks ? between(m.tricks, W.tricks) * 3 : 0)
    + (W.bolts ? between(b.bolts, W.bolts) * 1.5 : 0) + (W.glance ? between(m.glanceFences, W.glance) * .5 : 0);
  let cur = evalNow();
  if (!cur) return null;
  let best = null;
  const record = () => {
    if (spec.guess && cur.m.noGuess) return;
    if (spec.filter && !spec.filter(cur.b, cur.m, state)) return;
    const d = dist(cur.b, cur.m);
    if (!best || d < best.d) best = { d, state: JSON.parse(JSON.stringify(state)) };
  };
  record();
  for (const k of shuffle(rnd, free)) {
    state.tiles[k].bolt = false;
    const nx = evalNow();
    if (!nx) { state.tiles[k].bolt = true; continue; }
    cur = nx; record();
  }
  if (!best) return null;
  // the full check, walkers included
  const full = measure(best.state, { maxNodes: 3e6, maxStates: 150000 });
  if (!full.m || !full.m.unique) return null;
  if (full.m.walkers && !(full.m.walk && full.m.walk.ok)) return null;
  if (spec.final && !spec.final(full.b, full.m, best.state)) return null;
  return { d: best.d, state: best.state, b: full.b, m: full.m };
}
function run(spec, seed, tries, keep) {
  const rnd = RNG(seed), out = [];
  for (let i = 0; i < tries; i++) { const a = attempt(spec, rnd); if (a) out.push(a); }
  out.sort((a, c) => a.d - c.d);
  return out.slice(0, keep || 5);
}
module.exports = { RNG, blob, rows, run, attempt, draw, summary, measure, build };
