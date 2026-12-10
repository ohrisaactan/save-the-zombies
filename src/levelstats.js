/* Save the Baby Zombies! — level measuring, shared by tools/levelreport.js and the level maker (src/editor.js).
 * measure(level) answers: is there exactly one answer, can it be found without guessing, how much can be seen at a
 * glance, how many stop-and-think moments and tricks it needs, and (with walkers) how many moves it takes.
 */
(function (root, factory) {
  const S = factory(typeof module === 'object' && module.exports ? require('./engine.js') : root.Engine);
  if (typeof module === 'object' && module.exports) module.exports = S;
  else root.LevelStats = S;
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  const { UNK, ON, OFF } = E;

  const RULE_SHORT = {
    known: 'baby/robot sides', zero: 'zero tile', full: 'tile full', need: 'tile needs all', vtx2: 'no branches',
    vtxCont: 'no dead ends', vtxDead: 'blocked corner', spread: 'inside spreads', side: 'tile picks side',
    pair1: '1 next to 1/2', loop: 'no early loop',
  };
  // How hard each kind of step is to spot. "look": read straight off a tile or character. "trace": follow a fence
  // around corners. "think": work out whether an empty tile is inside or outside. "trick": a special pattern.
  const TIER = { known: 'look', zero: 'look', full: 'look', need: 'look', vtx2: 'trace', vtxCont: 'trace', vtxDead: 'trace', spread: 'think', side: 'think', pair1: 'trick', loop: 'trick' };

  // every deduction available from (st, mem) in one look, using only the allowed rules
  function oneRound(board, st, mem, charAt, allow) {
    const { cells, verts, edges } = board;
    const on = r => !allow || allow.has(r);
    const memOf = c => (c < 0 ? 0 : mem[c]);
    const eSet = new Map(), cSet = new Map(), used = {};
    const putE = (e, v, r) => { if (st[e] === UNK && !eSet.has(e)) { eSet.set(e, v); used[r] = (used[r] || 0) + 1; } };
    const putC = (c, v, r) => { if (mem[c] < 0 && !cSet.has(c)) { cSet.set(c, v); used[r] = (used[r] || 0) + 1; } };
    for (const c of cells) {
      if (on('known') && mem[c.i] >= 0) for (let k = 0; k < 6; k++) {
        const e = c.edges[k], mn = memOf(c.nbr[k]);
        if (st[e] === UNK && mn >= 0) putE(e, mn !== mem[c.i] ? ON : OFF, 'known');
      }
      if (c.clue == null) continue;
      let n = 0; const u = [];
      for (const e of c.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
      if (on('zero') && c.clue === 0) u.forEach(e => putE(e, OFF, 'zero'));
      if (on('full') && c.clue > 0 && n === c.clue) u.forEach(e => putE(e, OFF, 'full'));
      if (on('need') && u.length && n + u.length === c.clue) u.forEach(e => putE(e, ON, 'need'));
      if (on('side') && mem[c.i] < 0) {
        let inMin = 0, inMax = 0, outMin = 0, outMax = 0;
        for (const nb of c.nbr) { const mn = memOf(nb); if (mn < 0) { inMax++; outMax++; } else if (mn === 0) { inMin++; inMax++; } else { outMin++; outMax++; } }
        const inOK = c.clue >= inMin && c.clue <= inMax, outOK = c.clue >= outMin && c.clue <= outMax;
        if (inOK !== outOK) putC(c.i, inOK ? 1 : 0, 'side');
      }
    }
    for (const v of verts) {
      let n = 0; const u = [];
      for (const e of v.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
      if (on('vtx2') && n === 2) u.forEach(e => putE(e, OFF, 'vtx2'));
      if (on('vtxCont') && n === 1 && u.length === 1) putE(u[0], ON, 'vtxCont');
      if (on('vtxDead') && n === 0 && u.length === 1) putE(u[0], OFF, 'vtxDead');
    }
    for (const e of edges) {
      if (on('spread') && st[e.i] !== UNK) {
        const a = mem[e.c0], b = memOf(e.c1);
        if ((a < 0) !== (b < 0)) { const known = a < 0 ? b : a; putC(a < 0 ? e.c0 : e.c1, st[e.i] === ON ? 1 - known : known, 'spread'); }
      }
      if (on('pair1') && e.c1 >= 0 && st[e.i] === UNK) {
        const a = cells[e.c0].clue, b = cells[e.c1].clue;
        if (a != null && b != null && ((a === 1 && (b === 1 || b === 2)) || (b === 1 && (a === 1 || a === 2)))) putE(e.i, OFF, 'pair1');
      }
    }
    if (on('loop') && !eSet.size && !cSet.size) {
      // "no early loop" only when nothing simpler is left, as a player would try it last; use the engine's version
      const hs = E.humanSolve(board, { initial: st, zombies: cells.filter(c => charAt[c.i] === 'zombie').map(c => c.i), robots: cells.filter(c => charAt[c.i] === 'robot').map(c => c.i), rules: new Set(['loop']), maxSteps: 1 });
      if (hs.steps.length) for (const x of hs.steps[0].edges) putE(x.e, x.v, 'loop');
    }
    return { eSet, cSet, used };
  }

  // "Thinking rounds": each round adds everything a player could see at once from what is already known.
  // Round 1 is what can be worked out at a glance from the starting board.
  function rounds(board, rules, zombies, robots) {
    const st = new Int8Array(board.edges.length), mem = new Int8Array(board.cells.length).fill(-1);
    const charAt = new Array(board.cells.length).fill(null);
    zombies.forEach(c => { mem[c] = 1; charAt[c] = 'zombie'; });
    robots.forEach(c => { mem[c] = 0; charAt[c] = 'robot'; });
    const allow = rules ? new Set(rules) : null;
    const out = [], edgeRound = new Int16Array(board.edges.length);
    for (let guard = 0; guard < 500; guard++) {
      const r = oneRound(board, st, mem, charAt, allow);
      if (!r.eSet.size && !r.cSet.size) break;
      let fences = 0, xs = 0;
      for (const [e, v] of r.eSet) { st[e] = v; edgeRound[e] = out.length + 1; if (v === ON) fences++; else xs++; }
      for (const [c, v] of r.cSet) mem[c] = v;
      out.push({ fences, xs, tiles: r.cSet.size, used: r.used });
    }
    const unknown = st.reduce((n, v) => n + (v === UNK ? 1 : 0), 0);
    return { rounds: out, st, unknown, edgeRound };
  }

  // Replays the step-by-step solver (it always uses the simplest step available) and counts the moments where no
  // "look" or "trace" step was left, so the player had to stop and think. A run of think steps in a row counts once.
  function thinkMoments(board, rules, zombies, robots) {
    const hs = E.humanSolve(board, { zombies, robots, rules: rules ? new Set(rules) : null });
    let think = 0, tricks = 0, prev = null;
    const tiers = { look: 0, trace: 0, think: 0, trick: 0 };
    for (const st of hs.steps) {
      const t = TIER[st.rule]; tiers[t]++;
      if (t === 'trick') tricks++;
      else if (t === 'think' && prev !== 'think') think++;
      prev = t;
    }
    return { think, tricks, tiers, steps: hs.steps.length, solved: hs.solved };
  }

  // Turn-based walkers (same search as tools/validate.js): fewest moves to finish, and whether any reachable
  // position can no longer be won (a soft-lock). Returns null when there are no walkers.
  function walkerCheck(level, board, solInside, maxStates) {
    const solSt = E.edgesFromInside(board, solInside);
    const movers = level.actors.filter(a => a.mode !== 'static');
    if (!movers.length) return null;
    const K = [];
    for (const a of movers) {
      const n = a.route.length;
      for (let i = 0; i < n; i++) {
        if (a.mode !== 'loop' && i === n - 1) break;
        const e = E.edgeBetween(board, a.route[i], a.route[(i + 1) % n]);
        if (e < 0) return { ok: false, reason: 'A walker’s path jumps between tiles that do not touch.' };
        if (!K.includes(e)) K.push(e);
      }
    }
    for (const a of movers) if (!a.route.some(c => !!solInside[c] === (a.type === 'zombie')))
      return { ok: false, reason: (a.type === 'zombie' ? 'A walking baby never reaches the inside of the fence.' : 'A patrolling robot never leaves the inside of the fence.') };
    if (K.length > 14) return { ok: false, reason: 'Walker paths are too long to check (more than 14 path edges).' };
    const goalMask = K.reduce((m, e, i) => m | (solSt[e] === ON ? 1 << i : 0), 0);
    const offRoute = solSt.reduce((n, v, e) => n + (v === ON && !K.includes(e) ? 1 : 0), 0);
    const stOf = mask => { const st = new Int8Array(board.edges.length); K.forEach((e, i) => { if (mask & (1 << i)) st[e] = ON; }); return st; };
    const turn = (ms, st) => ms.map((m, i) => { const r = E.moverNext(board, st, { ...movers[i], idx: m.idx, dir: m.dir }); return { idx: r.idx, dir: r.dir }; });
    let first = movers.map(a => E.moverStart(a));
    for (let t = 0; t < offRoute; t++) first = turn(first, stOf(0));
    const key = s => s.mask + '|' + s.odd + '|' + s.movers.map(m => m.idx + ':' + m.dir).join(',');
    const isGoal = s => s.mask === goalMask && !s.odd && s.movers.every((m, i) => (movers[i].type === 'zombie') === !!solInside[movers[i].route[m.idx]]);
    const start = { movers: first, mask: 0, odd: 0, d: 0 };
    const states = new Map([[key(start), start]]), fwd = new Map(), queue = [start];
    let best = null;
    for (let qi = 0; qi < queue.length; qi++) {
      if (queue.length > (maxStates || 200000)) return { ok: false, reason: 'Too many walker positions to check.' };
      const s = queue[qi], sk = key(s);
      if (isGoal(s)) { if (best == null) best = s.d; fwd.set(sk, []); continue; }
      const nexts = K.map((_, i) => ({ mask: s.mask ^ (1 << i), odd: s.odd }));
      nexts.push({ mask: s.mask, odd: s.odd ^ 1 });
      const ks = [];
      for (const n of nexts) {
        const ns = { ...n, movers: turn(s.movers, stOf(n.mask)), d: s.d + 1 };
        const k = key(ns); ks.push(k);
        if (!states.has(k)) { states.set(k, ns); queue.push(ns); }
      }
      fwd.set(sk, ks);
    }
    if (best == null) return { ok: false, reason: 'The walkers can never all end up on the right side.' };
    const rev = new Map();
    for (const [x, ns] of fwd) for (const y of ns) { if (!rev.has(y)) rev.set(y, []); rev.get(y).push(x); }
    const canWin = new Set(), q = [];
    for (const [k, s] of states) if (isGoal(s)) { canWin.add(k); q.push(k); }
    while (q.length) { const y = q.pop(); for (const x of rev.get(y) || []) if (!canWin.has(x)) { canWin.add(x); q.push(x); } }
    const stuck = states.size - canWin.size;
    return { ok: !stuck, moves: offRoute + best, extra: best - K.filter(e => solSt[e] === ON).length, stuck, reason: stuck ? 'Some move orders leave the walkers stuck where the level can no longer be won.' : '' };
  }

  // Everything about one level. opts.maxNodes caps the exhaustive search (the level maker uses a small cap).
  function measure(level, opts) {
    opts = opts || {};
    const board = E.buildBoard(level.cells);
    const sa = level.actors.filter(a => a.mode === 'static');
    const zombies = sa.filter(a => a.type === 'zombie').map(a => a.startCell), robots = sa.filter(a => a.type === 'robot').map(a => a.startCell);
    const sol = E.solve(board, { zombies, robots, limit: 2, maxNodes: opts.maxNodes });
    const inside = sol.count >= 1 ? sol.solutions[0].map(x => x === 1) : null;
    const solSt = inside ? E.edgesFromInside(board, inside) : null;
    const fences = solSt ? solSt.reduce((n, v) => n + (v === ON ? 1 : 0), 0) : null;
    const rr = rounds(board, level.rules, zombies, robots);
    const tm = thinkMoments(board, level.rules, zombies, robots);
    const usedAll = {};
    rr.rounds.forEach(r => Object.entries(r.used).forEach(([k, v]) => usedAll[k] = (usedAll[k] || 0) + v));
    const walk = inside && sol.count === 1 && !opts.skipWalkers ? walkerCheck(level, board, inside, opts.maxStates) : null;
    const r1 = rr.rounds[0] || { fences: 0, xs: 0 };
    return {
      board, sol, inside, solSt, fences, zombies, robots,
      unique: sol.complete && sol.count === 1, answers: sol.count, searchComplete: sol.complete,
      clues: level.cells.filter(c => c.clue != null).map(c => c.clue),
      walkers: level.actors.filter(a => a.mode !== 'static').length,
      glanceFences: r1.fences, glanceXs: r1.xs,
      rounds: rr.rounds.length, roundList: rr.rounds.map(r => r.fences + r.xs + r.tiles), edgeRound: rr.edgeRound,
      logicState: rr.st, noGuess: rr.unknown === 0, unknown: rr.unknown,
      think: tm.think, tricks: tm.tricks, tiers: tm.tiers, steps: tm.steps,
      usedAll, ruleKinds: Object.keys(usedAll).length,
      walk, moves: walk && walk.moves != null ? walk.moves : fences,
    };
  }

  return { RULE_SHORT, TIER, oneRound, rounds, thinkMoments, walkerCheck, measure };
});
