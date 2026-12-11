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

// Turn-based movement: every fence the player places or removes is one move, and after each move every walker
// takes one turn (a step, or a turn-around on the spot). X marks are free and move nobody.
// The search plays the level the way a careful player would: first draw every fence that is not on a walker's
// route (the walkers stroll freely meanwhile), then explore every order of route-fence moves and "spare" moves.
// A spare move is placing or removing any other fence; spare moves must come in pairs so the board ends up right,
// which the search tracks as odd/even.
function validateMovement(level, board, solInside, goalIron) {
  const solSt = E.edgesFromInside(board, solInside);
  const old = new Set(E.fixedEdges(board, level.fixed)); // old fences: always there, never moved
  const movers = level.actors.filter(a => a.mode !== 'static');
  const K = [];
  for (const a of movers) {
    const n = a.route.length;
    for (let i = 0; i < n; i++) {
      if (a.mode !== 'loop' && i === n - 1) break;
      const e = E.edgeBetween(board, a.route[i], a.route[(i + 1) % n]);
      if (e < 0) { fail(level.id + ': route ' + a.id + ' has non-adjacent consecutive cells'); return; }
      if (!K.includes(e) && !old.has(e)) K.push(e);
    }
  }
  const goalMask = K.reduce((m, e, i) => m | (solSt[e] === E.ON ? 1 << i : 0), 0);
  const offRoute = solSt.reduce((n, v, e) => n + (v === E.ON && !K.includes(e) && !old.has(e) && !goalIron.has(e) ? 1 : 0), 0); // the gears' iron: turned, not built
  const stOf = mask => { const st = E.startState(board, level.fixed); K.forEach((e, i) => { if (mask & (1 << i)) st[e] = E.ON; }); return st; };
  const turn = (ms, st) => ms.map((m, i) => { const r = E.moverNext(board, st, { ...movers[i], idx: m.idx, dir: m.dir }); return { idx: r.idx, dir: r.dir }; });
  let first = movers.map(a => E.moverStart(a));
  const empty = stOf(0); // the first fences are drawn with only the old fences in the walkers' way
  for (let t = 0; t < offRoute; t++) first = turn(first, empty);
  const startState = { movers: first, mask: 0, odd: 0 };
  const key = s => s.mask + '|' + s.odd + '|' + s.movers.map(m => m.idx + ':' + m.dir).join(',');
  const isGoal = s => s.mask === goalMask && !s.odd && s.movers.every((m, i) => (movers[i].type === 'zombie') === !!solInside[movers[i].route[m.idx]]);
  const seen = new Map([[key(startState), null]]);
  const states = new Map([[key(startState), startState]]);
  const edgesFwd = new Map();
  const queue = [startState];
  let goalKey = null;
  for (let qi = 0; qi < queue.length; qi++) {
    const s = queue[qi], sk = key(s);
    if (isGoal(s)) { if (!goalKey) goalKey = sk; edgesFwd.set(sk, []); continue; } // the level ends here
    const nexts = [];
    for (let i = 0; i < K.length; i++) {
      const mask = s.mask ^ (1 << i);
      nexts.push([{ mask, odd: s.odd, movers: turn(s.movers, stOf(mask)) }, (s.mask & (1 << i) ? 'remove ' : 'place ') + edgeName(board, K[i])]);
    }
    nexts.push([{ mask: s.mask, odd: s.odd ^ 1, movers: turn(s.movers, stOf(s.mask)) }, 'spare move']);
    edgesFwd.set(sk, nexts.map(([n]) => key(n)));
    for (const [n, label] of nexts) {
      const nk = key(n);
      if (!seen.has(nk)) { seen.set(nk, { from: sk, label }); states.set(nk, n); queue.push(n); }
    }
  }
  log('- Turn-based movement: ' + seen.size + ' reachable states over ' + K.length + ' route edges (' + K.map(e => edgeName(board, e)).join(', ') + '), after ' + offRoute + ' moves spent drawing the fences that are not on a route.');
  if (!goalKey) { fail(level.id + ': rescue state unreachable with turn-based movement'); return; }
  const path = []; let k = goalKey;
  while (seen.get(k)) { path.push(seen.get(k).label); k = seen.get(k).from; }
  path.reverse();
  log('- Rescue is reachable. Shortest verified finish (' + path.length + ' more moves): ' + compress(path).join(', ') + '.');
  level.bestMoves = offRoute + path.length; // fewest moves to win (fences plus waiting), for the star-moves check
  // soft-lock check: every reachable state can still reach a goal state
  const rev = new Map();
  for (const [x, ns] of edgesFwd) for (const y of ns) { if (!rev.has(y)) rev.set(y, []); rev.get(y).push(x); }
  const canWin = new Set(), q = [];
  for (const [k2, st] of states) if (isGoal(st)) { canWin.add(k2); q.push(k2); }
  while (q.length) { const y = q.pop(); for (const x of rev.get(y) || []) if (!canWin.has(x)) { canWin.add(x); q.push(x); } }
  const stuck = [...states.keys()].filter(k2 => !canWin.has(k2)).length;
  if (stuck) fail(level.id + ': ' + stuck + ' reachable states cannot reach the rescue'); else log('- No soft-locks: all ' + states.size + ' reachable states can still reach the rescue.');
  return { path, moves: offRoute + path.length };
}

function compress(path) {
  const outp = [];
  for (const p of path) {
    const last = outp[outp.length - 1];
    if (last && last.label === p) last.n++; else outp.push({ label: p, n: 1 });
  }
  return outp.map(x => x.n > 1 ? x.label + ' x' + x.n : x.label);
}

log('# Save the Baby Zombies! level validation\n');
log('Generated by `node tools/validate.js` on ' + new Date().toISOString().slice(0, 10) + '.\n');
for (const level of LEVELS.concat(LEVELS.tests || [])) {
  const board = E.levelBoard(level.cells, level.fixed, level.spinners);
  const sa = staticActors(level);
  const zombies = sa.filter(a => a.type === 'zombie').map(a => a.startCell), robots = sa.filter(a => a.type === 'robot').map(a => a.startCell);
  const clueCount = level.cells.filter(c => c.clue != null).length;
  // every level needs at least one energy tile: it is where the fence's power comes from
  if (!clueCount) fail(level.id + ': has no energy tile');
  log('## ' + level.id + ' ' + level.name + (level.bonus ? ' (bonus level)' : level.guess ? ' (needs a guess on purpose)' : ''));
  log('- Board: ' + board.cells.length + ' cells, ' + board.edges.length + ' edges, ' + clueCount + ' numbered clues, ' + zombies.length + ' sitting babies, ' + robots.length + ' sitting robots' + (level.moving ? ', ' + level.actors.filter(a => a.mode !== 'static').length + ' moving characters (ignored by the static solver)' : '') + '.');
  const t0 = Date.now();
  const fixed = E.fixedEdges(board, level.fixed);
  if (fixed.length) log('- Old fences: ' + fixed.length + ' (' + fixed.map(e => edgeName(board, e)).join(', ') + '), already built and never removed.');
  // gears: iron that turns. Nobody sits or walks on a gear tile, it has no bolt, and every old fence on its sides is its iron.
  for (const sp of board.spinners) {
    log('- Gear on c' + sp.cell + ': iron on sides ' + sp.pattern.join(', ') + ' (turn 0), starts at turn ' + sp.start + '.');
    if (level.cells[sp.cell].clue != null) fail(level.id + ': gear c' + sp.cell + ' has a bolt');
    if (level.actors.some(a => a.route.includes(sp.cell))) fail(level.id + ': a character sits or walks on gear c' + sp.cell);
    if (fixed.some(e => board.spinOf[e] >= 0)) fail(level.id + ': an old fence is on a gear tile’s side');
    if (!sp.pattern.length) fail(level.id + ': gear c' + sp.cell + ' has no iron');
    if (board.spinners.some(o => o !== sp && board.cells[sp.cell].nbr.includes(o.cell))) fail(level.id + ': two gears touch (they would share a side)');
  }
  const sol = E.solve(board, { zombies, robots, fixed, limit: 2 });
  log('- Exhaustive solver: ' + sol.count + ' solution(s) found with search capped at 2, ' + sol.nodes + ' nodes, ' + (Date.now() - t0) + ' ms, search ' + (sol.complete ? 'complete' : 'ABORTED') + '.');
  if (!sol.complete) fail(level.id + ': search incomplete');
  if (sol.count !== 1) { fail(level.id + ': expected exactly one solution'); continue; }
  const inside = sol.solutions[0].map(x => x === 1);
  const insideIdx = inside.map((x, i) => x ? i : -1).filter(i => i >= 0);
  if (level.solution && insideIdx.join() !== level.solution.join()) fail(level.id + ': stored debug solution differs from solver: ' + insideIdx.join());
  else if (level.solution) log('- Stored debug solution matches the solver (inside cells ' + insideIdx.join(', ') + ').');
  const solSt = E.edgesFromInside(board, inside);
  const goalIron = sol.rots ? E.ironSet(board, sol.rots[0]) : new Set();
  const an = E.analyze(board, solSt, level.actors.filter(a => a.mode === 'static').map(a => ({ type: a.type, cell: a.startCell })), goalIron);
  board.spinners.forEach((sp, i) => { const g = sol.rots[0][i], taps = E.spinTaps(sp, sp.start, g); if (!taps) fail(level.id + ': gear c' + sp.cell + ' already starts in the answer turn'); else log('- Gear c' + sp.cell + ' fits the answer at turn ' + E.sameTurns(sp, g).join(' or ') + ' (' + taps + ' taps).'); });
  if (!an.solved) fail(level.id + ': analyze() rejects the solver solution'); else log('- Game win-check accepts the solution (' + an.onCount + ' fence edges, 1 loop).');
  const rules = level.rules ? new Set(level.rules) : null;
  const hs = E.humanSolve(board, { zombies, robots, rules, initial: E.startState(board, level.fixed), walkers: level.actors.filter(a => a.mode !== 'static').map(a => ({ type: a.type, route: a.route })) });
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
    if (level.bonus || level.guess) log('- ' + msg + ' (expected: the designer made this level need a guess on purpose).'); else fail(msg);
  }
  if (level.moving) {
    // movers must sit on clue-free, character-free cells and must cross the solution fence
    for (const a of level.actors.filter(x => x.mode !== 'static')) {
      const sides = new Set(a.route.map(c => inside[c]));
      log('- Mover ' + a.id + ' (' + a.type + ', ' + a.mode + ' route ' + a.route.join('>') + ', starts ' + (inside[a.startCell] ? 'inside' : 'outside') + ' the target fence) ' + (sides.size === 2 ? 'crosses the fence, so the order of moves matters.' : 'stays on one side.'));
      if (!a.route.some(c => inside[c] === (a.type === 'zombie'))) fail(level.id + ': ' + a.id + ' can never reach its required side');
    }
    validateMovement(level, board, inside, goalIron);
  }
  // the moves star: the level's own number (tools/importlevels.js) must leave room for a perfect solve
  if (level.starMoves) {
    const built = solSt.reduce((n, v, e) => n + (v === E.ON && !goalIron.has(e) ? 1 : 0), 0) - fixed.length;
    const taps = board.spinners.reduce((n, sp, i) => n + E.spinTaps(sp, sp.start, sol.rots[0][i]), 0);
    const best = (level.moving && level.bestMoves != null ? level.bestMoves : built) + taps;
    if (level.starMoves < best) fail(level.id + ': star moves ' + level.starMoves + ' is below the fewest moves to win (' + best + ')');
    else log('- Moves star: ' + level.starMoves + ' moves or fewer (fewest to win: ' + best + ').');
  }
  log('');
}
log(failures ? '**' + failures + ' FAILURE(S)**' : '**All checks passed.**');
const mdIdx = process.argv.indexOf('--md');
if (mdIdx > 0) fs.writeFileSync(process.argv[mdIdx + 1], out.join('\n') + '\n');
process.exit(failures ? 1 : 0);
