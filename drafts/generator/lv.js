// shared helpers: maker state <-> game level, measuring, text drawing
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'src/engine.js'));
const LS = require(path.join(ROOT, 'src/levelstats.js'));
const KEY = (q, r) => q + ',' + r;
function build(state) {
  const list = Object.values(state.tiles).sort((a, b) => a.r - b.r || a.q - b.q);
  const index = new Map(list.map((t, i) => [KEY(t.q, t.r), i]));
  const cells = list.map(t => ({ q: t.q, r: t.r, clue: null }));
  const board = list.length ? E.buildBoard(cells) : null;
  const inside = list.map(t => (t.who === 'zombie' ? true : t.who === 'robot' ? false : !!t.inside));
  const hasAnswer = inside.some(Boolean);
  const st = hasAnswer ? E.edgesFromInside(board, inside) : null;
  list.forEach((t, i) => { if (t.bolt && st) cells[i].clue = board.cells[i].edges.filter(e => st[e] === 1).length; });
  const actors = [];
  let nz = 0, nr = 0, nw = 0;
  list.forEach((t, i) => {
    if (t.who === 'zombie') actors.push({ id: 'z' + (++nz), type: 'zombie', startCell: i, route: [i], mode: 'static' });
    if (t.who === 'robot') actors.push({ id: 'r' + (++nr), type: 'robot', startCell: i, route: [i], mode: 'static' });
  });
  for (const w of state.walkers || []) {
    const route = w.route.map(k => index.get(k));
    if (route.length < 2 || route.some(x => x == null)) continue;
    const start = index.has(w.start) && route.includes(index.get(w.start)) ? index.get(w.start) : route[0];
    actors.push({ id: (w.type === 'zombie' ? 'zw' : 'rw') + (++nw), type: w.type, startCell: start, route, mode: w.mode });
  }
  let valid = false;
  if (hasAnswer) { const an = E.analyze(board, st, []); valid = an.closed && an.loops === 1; }
  const level = { id: 'MAKER', name: state.name || '', difficulty: 'Custom', teach: '', tips: [], moving: nw > 0, cells, actors, rules: null, solution: inside.map((v, i) => (v ? i : -1)).filter(i => i >= 0) };
  return { list, index, board, inside, hasAnswer, st, valid, level, bolts: list.filter(t => t.bolt).length };
}
function measure(state, opts) {
  const b = build(state);
  if (!b.valid) return { b, m: null };
  return { b, m: LS.measure(b.level, Object.assign({ maxNodes: 3e6, maxStates: 150000 }, opts || {})) };
}
// text picture: [x] = inside the answer fence, Z/R = baby/robot, digit = bolt number, o = plain tile
function draw(state) {
  const b = build(state), ts = b.list;
  if (!ts.length) return '(empty)';
  const wk = new Map();
  (state.walkers || []).forEach((w, i) => w.route.forEach(k => wk.set(k, (w.type === 'zombie' ? 'z' : 'r') + (k === (w.start || w.route[0]) ? '*' : ''))));
  const rs = ts.map(t => t.r), minR = Math.min(...rs), maxR = Math.max(...rs);
  const xs = ts.map(t => 2 * t.q + t.r), minX = Math.min(...xs);
  const lines = [];
  for (let r = minR; r <= maxR; r++) {
    let line = '';
    const row = ts.filter(t => t.r === r).sort((a, c) => a.q - c.q);
    for (const t of row) {
      const col = (2 * t.q + t.r - minX) * 3;
      while (line.length < col) line += ' ';
      const i = b.index.get(KEY(t.q, t.r));
      let ch = t.who === 'zombie' ? 'Z' : t.who === 'robot' ? 'R' : b.level.cells[i].clue != null ? String(b.level.cells[i].clue) : 'o';
      const w = wk.get(KEY(t.q, t.r)); if (w) ch += w[0] + (w[1] || '');
      const s = b.inside[i] ? '[' + ch + ']' : ' ' + ch + ' ';
      line += s.padEnd(6, ' ');
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.join('\n');
}
function summary(m) {
  if (!m) return 'NO CLOSED ANSWER';
  if (!m.unique) return (m.searchComplete ? 'MORE THAN ONE ANSWER' : 'too open to check') + ' (answers ' + m.answers + ')';
  return `fences ${m.fences}, moves ${m.moves}, glance ${m.glanceFences}/${m.fences}, rounds ${m.rounds}, think ${m.think}, tricks ${m.tricks}` + (m.noGuess ? '' : ', NEEDS A GUESS (unknown ' + m.unknown + ')') + (m.walkers ? `, walkers ${m.walkers}` + (m.walk ? ' walk ' + (m.walk.ok ? 'ok' : 'FAIL ' + (m.walk.reason || '')) : '') : '');
}
// For a level that needs a guess: how big is the guess? undecided = tiles whose side logic leaves open,
// ways = fillings of those tiles that fit every bolt and character (one of them is the answer),
// openOn = real fences among the open edges (0 means the "guess" is only an empty corner).
function riddle(b, m) {
  const open = b.board.edges.filter(e => m.logicState[e.i] === 0);
  const cells = new Set(); open.forEach(e => { cells.add(e.c0); if (e.c1 >= 0) cells.add(e.c1); });
  const cl = [...cells];
  if (cl.length > 14) return { undecided: cl.length, ways: 99, openOn: open.filter(e => m.solSt[e.i] === 1).length };
  let ways = 0;
  for (let mask = 0; mask < (1 << cl.length); mask++) {
    const ins = b.inside.slice(); cl.forEach((c, k) => { ins[c] = !!(mask & (1 << k)); });
    const s2 = E.edgesFromInside(b.board, ins);
    if (b.level.cells.every((c, ci) => c.clue == null || b.board.cells[ci].edges.filter(e => s2[e] === 1).length === c.clue)
      && b.level.actors.filter(a => a.mode === 'static').every(a => ins[a.startCell] === (a.type === 'zombie'))) ways++;
  }
  return { undecided: cl.length, ways, openOn: open.filter(e => m.solSt[e.i] === 1).length };
}
module.exports = { E, LS, KEY, build, measure, draw, summary, riddle, ROOT };
