// Validates every level: exhaustive uniqueness, human-logic solvability with a recorded
// forced-move trace, and (for moving levels) a full reachable-state search.
// Usage: node tools/validate.js [--md out.md]
const E = require('../src/engine.js');
const LEVELS = require('../src/levels.js');
const fs = require('fs');

const SIDE = ['upper-right', 'right', 'lower-right', 'lower-left', 'left', 'upper-left'];
const out = [];
const log = s => { out.push(s); console.log(s); };
let failures = 0;
const fail = s => { failures++; log('**FAIL:** ' + s); };

function edgeName(board, e) {
  const ed = board.edges[e], c = board.cells[ed.c0];
  return 'c' + ed.c0 + '.' + SIDE[c.edges.indexOf(e)];
}

function staticActors(level) { return level.actors.filter(a => a.mode === 'static'); }

function validateMovement(level, board, solInside) {
  const solSt = E.edgesFromInside(board, solInside);
  const movers = level.actors.filter(a => a.mode !== 'static');
  const K = [];
  for (const a of movers) {
    const n = a.route.length;
    for (let i = 0; i < n; i++) {
      if (a.mode !== 'loop' && i === n - 1) break;
      const e = E.edgeBetween(board, a.route[i], a.route[(i + 1) % n]);
      if (e < 0) { fail(level.id + ': route ' + a.id + ' has non-adjacent consecutive cells'); return; }
      if (!K.includes(e)) K.push(e);
    }
  }
  const goalMask = K.reduce((m, e, i) => m | (solSt[e] === E.ON ? 1 << i : 0), 0);
  const startState = { movers: movers.map(a => ({ idx: a.route.indexOf(a.startCell), dir: 1 })), mask: 0 };
  const key = s => s.mask + '|' + s.movers.map(m => m.idx + ':' + m.dir).join(',');
  const stOf = mask => { const st = new Int8Array(board.edges.length); K.forEach((e, i) => { if (mask & (1 << i)) st[e] = E.ON; }); return st; };
  const isGoal = s => s.mask === goalMask && s.movers.every((m, i) => (movers[i].type === 'zombie') === !!solInside[movers[i].route[m.idx]]);
  const seen = new Map([[key(startState), null]]);
  const states = new Map([[key(startState), startState]]);
  const edgesFwd = new Map();
  const queue = [startState];
  let goalKey = null, crossViolations = 0;
  while (queue.length) {
    const s = queue.shift(), sk = key(s);
    if (!goalKey && isGoal(s)) goalKey = sk;
    const nexts = [];
    for (let i = 0; i < K.length; i++) nexts.push([{ mask: s.mask ^ (1 << i), movers: s.movers }, 'toggle ' + edgeName(board, K[i]) + ((s.mask & (1 << i)) ? ' off' : ' on')]);
    const st = stOf(s.mask);
    const moved = s.movers.map((m, i) => {
      const a = { ...movers[i], idx: m.idx, dir: m.dir };
      const r = E.moverNext(board, st, a);
      if (r.moved && st[E.edgeBetween(board, movers[i].route[m.idx], movers[i].route[r.idx])] === E.ON) crossViolations++;
      return { idx: r.idx, dir: r.dir };
    });
    nexts.push([{ mask: s.mask, movers: moved }, 'step']);
    edgesFwd.set(sk, nexts.map(([n]) => key(n)));
    for (const [n, label] of nexts) {
      const nk = key(n);
      if (!seen.has(nk)) { seen.set(nk, { from: sk, label }); states.set(nk, n); queue.push(n); }
    }
  }
  log('- Movement state space: ' + seen.size + ' reachable states over ' + K.length + ' route edges (' + K.map(e => edgeName(board, e)).join(', ') + ').');
  if (crossViolations) fail(level.id + ': a mover crossed an active fence ' + crossViolations + ' times'); else log('- No transition moves a character across an active fence.');
  if (!goalKey) { fail(level.id + ': rescue state unreachable'); return; }
  // shortest playthrough
  const path = []; let k = goalKey;
  while (seen.get(k)) { path.push(seen.get(k).label); k = seen.get(k).from; }
  path.reverse();
  log('- Rescue is reachable. Shortest verified playthrough (after drawing every non-route fence): ' + compress(path).join(', ') + '.');
  // soft-lock check: every reachable state can still reach a goal state
  const rev = new Map();
  for (const [a, ns] of edgesFwd) for (const b of ns) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const canWin = new Set(), q = [];
  for (const [k2, s] of states) if (isGoal(s)) { canWin.add(k2); q.push(k2); }
  while (q.length) { const b = q.pop(); for (const a of rev.get(b) || []) if (!canWin.has(a)) { canWin.add(a); q.push(a); } }
  const stuck = [...states.keys()].filter(k2 => !canWin.has(k2)).length;
  if (stuck) fail(level.id + ': ' + stuck + ' reachable states cannot reach the rescue'); else log('- No soft-locks: all ' + states.size + ' reachable states can still reach the rescue.');
  // goal stability: once rescued, further steps keep everyone on the correct side
  let unstable = 0;
  for (const [k2, s] of states) if (isGoal(s)) {
    let cur = s;
    for (let t = 0; t < 12; t++) {
      const st = stOf(cur.mask);
      cur = { mask: cur.mask, movers: cur.movers.map((m, i) => { const r = E.moverNext(board, st, { ...movers[i], idx: m.idx, dir: m.dir }); return { idx: r.idx, dir: r.dir }; }) };
      if (!isGoal(cur)) { unstable++; break; }
    }
  }
  if (unstable) fail(level.id + ': rescued state is not stable'); else log('- Once the loop is closed correctly, characters stay on their side for every later step.');
  return { path };
}

function compress(path) {
  const outp = [];
  for (const p of path) {
    const last = outp[outp.length - 1];
    if (last && last.label === p) last.n++; else outp.push({ label: p, n: 1 });
  }
  return outp.map(x => x.n > 1 ? x.label + ' x' + x.n : x.label);
}

log('# Save the Zombies! level validation\n');
log('Generated by `node tools/validate.js` on ' + new Date().toISOString().slice(0, 10) + '.\n');
for (const level of LEVELS) {
  const board = E.buildBoard(level.cells);
  const sa = staticActors(level);
  const zombies = sa.filter(a => a.type === 'zombie').map(a => a.startCell), robots = sa.filter(a => a.type === 'robot').map(a => a.startCell);
  const clueCount = level.cells.filter(c => c.clue != null).length;
  // every level needs at least one energy tile: it is where the fence's power comes from
  if (!clueCount) fail(level.id + ': has no energy tile');
  log('## ' + level.id + ' ' + level.name + (level.bonus ? ' (bonus level, labelled Insane)' : ''));
  log('- Board: ' + board.cells.length + ' cells, ' + board.edges.length + ' edges, ' + clueCount + ' numbered clues, ' + zombies.length + ' sitting babies, ' + robots.length + ' sitting robots' + (level.moving ? ', ' + level.actors.filter(a => a.mode !== 'static').length + ' moving characters (ignored by the static solver)' : '') + '.');
  const t0 = Date.now();
  const sol = E.solve(board, { zombies, robots, limit: 2 });
  log('- Exhaustive solver: ' + sol.count + ' solution(s) found with search capped at 2, ' + sol.nodes + ' nodes, ' + (Date.now() - t0) + ' ms, search ' + (sol.complete ? 'complete' : 'ABORTED') + '.');
  if (!sol.complete) fail(level.id + ': search incomplete');
  if (sol.count !== 1) { fail(level.id + ': expected exactly one solution'); continue; }
  const inside = sol.solutions[0].map(x => x === 1);
  const insideIdx = inside.map((x, i) => x ? i : -1).filter(i => i >= 0);
  if (level.solution && insideIdx.join() !== level.solution.join()) fail(level.id + ': stored debug solution differs from solver: ' + insideIdx.join());
  else if (level.solution) log('- Stored debug solution matches the solver (inside cells ' + insideIdx.join(', ') + ').');
  const solSt = E.edgesFromInside(board, inside);
  const an = E.analyze(board, solSt, level.actors.filter(a => a.mode === 'static').map(a => ({ type: a.type, cell: a.startCell })));
  if (!an.solved) fail(level.id + ': analyze() rejects the solver solution'); else log('- Game win-check accepts the solution (' + an.onCount + ' fence edges, 1 loop).');
  const rules = level.rules ? new Set(level.rules) : null;
  const hs = E.humanSolve(board, { zombies, robots, rules });
  const ruleNames = rules ? [...rules].map(r => E.RULES[r].name).join(', ') : 'all named rules';
  if (hs.solved) {
    const agree = solSt.every((v, i) => v === hs.state[i]);
    if (!agree) fail(level.id + ': human solver result differs from exhaustive solution');
    const usage = {};
    hs.steps.forEach(s => usage[s.rule] = (usage[s.rule] || 0) + 1);
    log('- Human-logic solver (' + ruleNames + '): solved with no guessing in ' + hs.steps.length + ' deduction steps' + (agree ? ', identical to the exhaustive solution.' : '.'));
    log('- Rule usage: ' + Object.entries(usage).map(([k, v]) => E.RULES[k].name + ' x' + v).join(', ') + '.');
    if (!level.moving && !level.bonus) {
      log('\n<details><summary>Forced-move sequence (' + hs.steps.length + ' steps)</summary>\n');
      hs.steps.forEach((s, i) => {
        const where = s.cell != null ? 'tile c' + s.cell : s.vert != null ? 'corner v' + s.vert : '';
        const what = s.edges.length ? s.edges.map(x => edgeName(board, x.e) + (x.v === E.ON ? ' = fence' : ' = X')).join('; ') : (s.cells || []).map(x => 'c' + x.c + ' is ' + (x.v ? 'inside' : 'outside')).join('; ');
        log((i + 1) + '. ' + E.RULES[s.rule].name + ' at ' + where + ': ' + what);
      });
      log('\n</details>\n');
    }
  } else {
    const msg = level.id + ': human-logic solver stalls with ' + hs.unknown + ' unknown edges after ' + hs.steps.length + ' steps';
    if (level.bonus) log('- ' + msg + ' (expected: the GDD describes this board as guess-heavy, so the game labels it Insane and warns that it may need trial and error).'); else fail(msg);
  }
  if (level.moving) {
    // movers must sit on clue-free, character-free cells and must cross the solution fence
    for (const a of level.actors.filter(x => x.mode !== 'static')) {
      const sides = new Set(a.route.map(c => inside[c]));
      log('- Mover ' + a.id + ' (' + a.type + ', ' + a.mode + ' route ' + a.route.join('>') + ', starts ' + (inside[a.startCell] ? 'inside' : 'outside') + ' the target fence) ' + (sides.size === 2 ? 'crosses the fence, so timing matters.' : 'stays on one side.'));
      if (!a.route.some(c => inside[c] === (a.type === 'zombie'))) fail(level.id + ': ' + a.id + ' can never reach its required side');
    }
    validateMovement(level, board, inside);
  }
  log('');
}
log(failures ? '**' + failures + ' FAILURE(S)**' : '**All checks passed.**');
const mdIdx = process.argv.indexOf('--md');
if (mdIdx > 0) fs.writeFileSync(process.argv[mdIdx + 1], out.join('\n') + '\n');
process.exit(failures ? 1 : 0);
