/* Save the Baby Zombies! — core engine.
 * Pure logic, no DOM. Shared by the game page and the Node validation tools.
 * Pointy-top hexes, axial coordinates (q, r).
 * Edge numbering per GDD: 0 upper-right, 1 right, 2 lower-right, 3 lower-left, 4 left, 5 upper-left.
 */
(function (root, factory) {
  const E = factory();
  if (typeof module === 'object' && module.exports) module.exports = E;
  else root.Engine = E;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SQ3 = Math.sqrt(3);
  // neighbour across edge k
  const DIRS = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
  const UNK = 0, ON = 1, OFF = 2;

  function cellCenter(q, r) { return [SQ3 * (q + r / 2), 1.5 * r]; }
  // corner k sits at angle -90 + 60k degrees: 0 top, 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left
  function cornerOf(x, y, k) {
    const a = Math.PI / 180 * (-90 + 60 * k);
    return [x + Math.cos(a), y + Math.sin(a)];
  }

  /* ---------- board ---------- */
  function buildBoard(cellSpecs) {
    const cells = [], index = new Map(), verts = [], vmap = new Map(), edges = [], emap = new Map();
    cellSpecs.forEach((s, i) => {
      const [x, y] = cellCenter(s.q, s.r);
      cells.push({ i, q: s.q, r: s.r, clue: (s.clue == null || s.clue < 0) ? null : s.clue, x, y, verts: [], edges: [], nbr: [] });
      index.set(s.q + ',' + s.r, i);
    });
    for (const c of cells) {
      for (let k = 0; k < 6; k++) {
        const [vx, vy] = cornerOf(c.x, c.y, k);
        const key = Math.round(vx * 1000) + ',' + Math.round(vy * 1000);
        let v = vmap.get(key);
        if (v === undefined) { v = verts.length; verts.push({ i: v, x: vx, y: vy, edges: [], cells: [] }); vmap.set(key, v); }
        c.verts.push(v); verts[v].cells.push(c.i);
      }
    }
    for (const c of cells) {
      for (let k = 0; k < 6; k++) {
        const a = c.verts[k], b = c.verts[(k + 1) % 6];
        const key = Math.min(a, b) + '-' + Math.max(a, b);
        let e = emap.get(key);
        if (e === undefined) {
          e = edges.length; edges.push({ i: e, a, b, cells: [] }); emap.set(key, e);
          verts[a].edges.push(e); verts[b].edges.push(e);
        }
        edges[e].cells.push(c.i); c.edges.push(e);
        const n = index.get((c.q + DIRS[k][0]) + ',' + (c.r + DIRS[k][1]));
        c.nbr.push(n === undefined ? -1 : n);
      }
    }
    for (const e of edges) { e.c0 = e.cells[0]; e.c1 = e.cells.length > 1 ? e.cells[1] : -1; e.boundary = e.c1 === -1; }
    for (const c of cells) c.nearGear = false; // set by levelBoard: the tile shares a side with a gear tile
    return { cells, verts, edges, index, spinners: [], spinOf: new Int16Array(edges.length).fill(-1) };
  }

  function edgeBetween(board, c1, c2) {
    const c = board.cells[c1];
    for (let k = 0; k < 6; k++) if (c.nbr[k] === c2) return c.edges[k];
    return -1;
  }

  function hexRadiusCells(R) {
    const out = [];
    for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++)
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= R) out.push({ q, r });
    return out;
  }

  /* ---------- analysis of a (partial) player state ---------- */
  // st: Int8Array of edge states. actors: [{type:'zombie'|'robot', cell}]. iron: a Set of the edges where the gears'
  // iron is now (needed on a board with gears: iron is fence, but it never counts for a bolt).
  function analyze(board, st, actors, iron) {
    const { cells, verts, edges } = board;
    const deg = new Int8Array(verts.length);
    let onCount = 0;
    for (const e of edges) if (st[e.i] === ON) { deg[e.a]++; deg[e.b]++; onCount++; }
    const clueCounts = cells.map(c => { let n = 0; for (const e of c.edges) if (st[e] === ON && !(iron && iron.has(e))) n++; return n; });
    let ends = 0, branches = 0;
    const badVerts = [];
    for (let v = 0; v < verts.length; v++) {
      if (deg[v] === 1) ends++;
      if (deg[v] > 2) { branches++; badVerts.push(v); }
    }
    let loops = 0;
    const closed = onCount > 0 && ends === 0 && branches === 0;
    if (closed) {
      const seen = new Uint8Array(edges.length);
      for (const e0 of edges) {
        if (st[e0.i] !== ON || seen[e0.i]) continue;
        loops++;
        const stack = [e0.i]; seen[e0.i] = 1;
        while (stack.length) {
          const e = edges[stack.pop()];
          for (const v of [e.a, e.b]) for (const f of verts[v].edges)
            if (st[f] === ON && !seen[f]) { seen[f] = 1; stack.push(f); }
        }
      }
    }
    // flood from exterior over inactive edges
    const reach = new Uint8Array(cells.length);
    const q = [];
    for (const e of edges) if (e.boundary && st[e.i] !== ON && !reach[e.c0]) { reach[e.c0] = 1; q.push(e.c0); }
    while (q.length) {
      const c = cells[q.pop()];
      for (let k = 0; k < 6; k++) {
        const n = c.nbr[k];
        if (n >= 0 && !reach[n] && st[c.edges[k]] !== ON) { reach[n] = 1; q.push(n); }
      }
    }
    const inside = Array.from(reach, x => !x);
    let allClues = true;
    const clueState = cells.map((c, i) => {
      if (c.clue == null) return null;
      const n = clueCounts[i];
      if (n !== c.clue) allClues = false;
      return n > c.clue ? 'over' : n === c.clue ? 'done' : 'under';
    });
    const wrongActors = actors.filter(a => (a.type === 'zombie') !== inside[a.cell]);
    const solved = closed && loops === 1 && allClues && wrongActors.length === 0;
    return { deg, onCount, clueCounts, clueState, ends, branches, badVerts, loops, closed, inside, allClues, wrongActors, solved };
  }

  /* ---------- exhaustive solver (cell membership search) ---------- */
  // opts: {zombies:[cell], robots:[cell], fixed:[edge], limit:2, maxNodes}
  // fixed: old fences, already built when the level starts: they must be part of the answer, so the two tiles
  // either side of each are on different sides (an old fence on the board's rim has its tile inside).
  // Each valid fence = boundary of an inside set that is connected, whose complement plus the exterior is connected.
  // Edge active <=> memberships differ (exterior = outside). Distinct inside sets <=> distinct edge sets.
  // Gears: their iron is fence wherever it is turned, and it never counts for a bolt (like old fences). So every turn
  // of the gears is tried as its own board, with the iron built like old fences. solutions[k] comes with rots[k],
  // the gears' turns for it. Turns that put the iron on the same sides count once.
  function solve(board, opts) {
    const sps = board.spinners || [];
    if (!sps.length) return solveCore(board, opts);
    const limit = opts.limit || 2, solutions = [], rots = [], seenIron = new Set();
    let nodes = 0, complete = true, budget = opts.maxNodes || 5e7;
    const combos = [[]];
    for (let i = 0; i < sps.length; i++) { const next = []; for (const c of combos) for (let r = 0; r < 6; r++) next.push(c.concat(r)); combos.splice(0, combos.length, ...next); }
    for (const combo of combos) {
      const iron = [...new Set(combo.flatMap((r, i) => spinIron(sps[i], r)))].sort((a, b) => a - b), key = iron.join();
      if (seenIron.has(key)) continue;
      seenIron.add(key);
      const saved = board.cells.map(c => c.clue);
      for (const e of iron) for (const ci of board.edges[e].cells) if (board.cells[ci].clue != null) board.cells[ci].clue++;
      const res = solveCore(board, { ...opts, fixed: (opts.fixed || []).concat(iron), limit: limit - solutions.length, maxNodes: Math.max(1, budget) });
      board.cells.forEach((c, i) => { c.clue = saved[i]; });
      nodes += res.nodes; budget -= res.nodes; if (!res.complete) complete = false;
      res.solutions.forEach(x => { solutions.push(x); rots.push(combo.slice()); });
      if (solutions.length >= limit || budget <= 0) { if (budget <= 0 && solutions.length < limit) complete = false; break; }
    }
    return { count: solutions.length, solutions, rots, nodes, complete };
  }
  function solveCore(board, opts) {
    const { cells } = board;
    const n = cells.length;
    const limit = opts.limit || 2;
    const maxNodes = opts.maxNodes || 5e7;
    const m = new Int8Array(n).fill(-1);
    const fixed = new Uint8Array(n);
    for (const z of opts.zombies || []) { if (m[z] === 0) return { count: 0, solutions: [], nodes: 0, complete: true }; m[z] = 1; fixed[z] = 1; }
    for (const r of opts.robots || []) { if (m[r] === 1) return { count: 0, solutions: [], nodes: 0, complete: true }; m[r] = 0; fixed[r] = 1; }
    const boundaryCell = cells.map(c => c.nbr.some(x => x < 0));
    const differ = cells.map(() => []);
    for (const e of opts.fixed || []) {
      const E = board.edges[e];
      if (E.c1 < 0) { if (m[E.c0] === 0) return { count: 0, solutions: [], nodes: 0, complete: true }; m[E.c0] = 1; fixed[E.c0] = 1; }
      else { differ[E.c0].push(E.c1); differ[E.c1].push(E.c0); }
    }
    for (let c = 0; c < n; c++) for (const o of differ[c]) if (fixed[c] && fixed[o] && m[c] === m[o]) return { count: 0, solutions: [], nodes: 0, complete: true };

    // affected clue cells per cell
    const affected = cells.map(c => {
      const out = [];
      if (c.clue != null) out.push(c.i);
      for (const nb of c.nbr) if (nb >= 0 && cells[nb].clue != null) out.push(nb);
      return out;
    });
    function clueOK(ci) {
      const c = cells[ci], k = c.clue, mc = m[ci];
      let act = 0, und = 0;
      for (let s = 0; s < 6; s++) {
        const nb = c.nbr[s]; const mn = nb < 0 ? 0 : m[nb];
        if (mc < 0 || mn < 0) und++; else if (mc !== mn) act++;
      }
      return act <= k && k <= act + und;
    }
    const seen = new Int32Array(n); let stamp = 0;
    const qbuf = new Int32Array(n);
    function connOK() {
      // (1) every inside cell connected via non-outside cells
      stamp++;
      let first = -1, insideCount = 0;
      for (let i = 0; i < n; i++) if (m[i] === 1) { insideCount++; if (first < 0) first = i; }
      if (first >= 0) {
        let h = 0, t = 0, got = 0; qbuf[t++] = first; seen[first] = stamp;
        while (h < t) {
          const c = qbuf[h++]; if (m[c] === 1) got++;
          for (const nb of cells[c].nbr) if (nb >= 0 && seen[nb] !== stamp && m[nb] !== 0) { seen[nb] = stamp; qbuf[t++] = nb; }
        }
        if (got !== insideCount) return false;
      }
      // (2) every outside cell reaches exterior via non-inside cells
      stamp++;
      let outCount = 0; for (let i = 0; i < n; i++) if (m[i] === 0) outCount++;
      if (outCount) {
        let h = 0, t = 0, got = 0;
        for (let i = 0; i < n; i++) if (boundaryCell[i] && m[i] !== 1) { seen[i] = stamp; qbuf[t++] = i; }
        while (h < t) {
          const c = qbuf[h++]; if (m[c] === 0) got++;
          for (const nb of cells[c].nbr) if (nb >= 0 && seen[nb] !== stamp && m[nb] !== 1) { seen[nb] = stamp; qbuf[t++] = nb; }
        }
        if (got !== outCount) return false;
      }
      return true;
    }
    // order: BFS from the most clue-dense cell so clue neighbourhoods close early
    let start = 0, best = -1;
    for (const c of cells) {
      const s = affected[c.i].length + (fixed[c.i] ? 1 : 0);
      if (s > best) { best = s; start = c.i; }
    }
    const order = [], inOrder = new Uint8Array(n);
    const bq = [start]; inOrder[start] = 1;
    while (bq.length) {
      const c = bq.shift(); order.push(c);
      for (const nb of cells[c].nbr) if (nb >= 0 && !inOrder[nb]) { inOrder[nb] = 1; bq.push(nb); }
    }
    for (let i = 0; i < n; i++) if (!inOrder[i]) order.push(i);

    for (const c of cells) if (c.clue != null && !clueOK(c.i)) return { count: 0, solutions: [], nodes: 0, complete: true };
    const solutions = [];
    let nodes = 0, aborted = false;
    function rec(pos) {
      if (solutions.length >= limit || aborted) return;
      if (++nodes > maxNodes) { aborted = true; return; }
      if (pos === n) {
        let any = false; for (let i = 0; i < n; i++) if (m[i] === 1) { any = true; break; }
        if (any && connOK()) solutions.push(Array.from(m));
        return;
      }
      const c = order[pos];
      if (fixed[c]) { rec(pos + 1); return; }
      for (const v of [1, 0]) {
        m[c] = v;
        let ok = true;
        for (const a of affected[c]) if (!clueOK(a)) { ok = false; break; }
        if (ok) for (const o of differ[c]) if (m[o] === v) { ok = false; break; }
        if (ok && (pos % 3 === 0 || pos > n - 4)) ok = connOK();
        if (ok) rec(pos + 1);
        if (solutions.length >= limit || aborted) { m[c] = -1; return; }
      }
      m[c] = -1;
    }
    rec(0);
    return { count: solutions.length, solutions, nodes, complete: !aborted };
  }

  // a level's old fences, given as [[cell, side]] (side 0 upper-right ... 5 upper-left), as edge indices
  function fixedEdges(board, list) {
    return (list || []).map(([c, k]) => board.cells[c].edges[k]);
  }
  // A level's board. Old fences have no power, so a bolt tile's number counts only the fences the player builds.
  // Inside the engine a tile's clue is the total number of fences around it (so every rule and the solvers work
  // unchanged): the number shown is kept as c.shown, and c.old says how many old fences the tile has.
  // spinners: gears [{cell, pattern:[sides], start}]. pattern: the sides that carry iron at turn 0 (the answer's
  // turn); at turn r the iron is on sides (k + r) % 6. A tap turns the iron 60° clockwise (r + 1). The tile itself
  // stays put: the player can build on its other sides. Iron never counts for a bolt.
  function levelBoard(cells, list, spinners) {
    const board = buildBoard(cells);
    for (const c of board.cells) { c.shown = c.clue; c.old = 0; }
    for (const e of fixedEdges(board, list)) for (const ci of board.edges[e].cells) {
      const c = board.cells[ci]; c.old++;
      if (c.clue != null) c.clue++;
    }
    (spinners || []).forEach((s, si) => {
      const c = board.cells[s.cell], has = [0, 1, 2, 3, 4, 5].map(k => s.pattern.includes(k));
      board.spinners.push({ i: si, cell: s.cell, pattern: s.pattern.slice(), start: s.start || 0, has, edges: c.edges });
      for (const e of c.edges) { board.spinOf[e] = si; board.edges[e].cells.forEach(ci => { board.cells[ci].nearGear = true; }); }
    });
    return board;
  }
  // the edges carrying iron when spinner sp is at turn r
  function spinIron(sp, r) { return sp.edges.filter((e, k) => sp.has[(k - r + 6) % 6]); }
  // build every gear's iron into st for the turns rots[i]
  function spinState(board, st, rots) {
    board.spinners.forEach((sp, i) => spinIron(sp, rots[i]).forEach(e => { st[e] = ON; }));
    return st;
  }
  // the turns of gear sp that put its iron on the same sides as turn g (more than one when the iron is symmetric),
  // and the fewest taps from turn from to one of them
  function sameTurns(sp, g) { const k = spinIron(sp, g).sort().join(); return [0, 1, 2, 3, 4, 5].filter(r => spinIron(sp, r).sort().join() === k); }
  function spinTaps(sp, from, g) { return Math.min(...sameTurns(sp, g).map(r => (r - from + 6) % 6)); }
  // the edges carrying iron for the turns rots
  function ironSet(board, rots) { return new Set(board.spinners.flatMap((sp, i) => spinIron(sp, rots[i]))); }
  // The turns of gear sp that agree with st. exact: st is a whole board: every iron side must be fenced.
  // Otherwise st is partly worked out (UNK = not known yet): no iron side may be X, every corner of the tile must
  // still be able to get 0 or 2 fences, and a bolt next to the gear must still be able to get its number (iron does
  // not count for it; a bolt that also touches another gear is not checked).
  function spinTurns(board, st, sp, exact) {
    const out = [], cell = board.cells[sp.cell];
    for (let r = 0; r < 6; r++) {
      const iron = new Set(spinIron(sp, r));
      let ok = true;
      for (const e of iron) if (exact ? st[e] !== ON : st[e] === OFF) ok = false;
      if (ok && !exact) {
        for (let k = 0; k < 6 && ok; k++) {
          const v = board.verts[cell.verts[k]];
          let n = 0, unk = 0;
          for (const e of v.edges) { if (iron.has(e) || st[e] === ON) n++; else if (st[e] === UNK) unk++; }
          if (n > 2 || (n === 1 && unk === 0)) ok = false;
        }
        for (const e of sp.edges) for (const ci of board.edges[e].cells) {
          const c = board.cells[ci];
          if (!ok || c.clue == null || ci === sp.cell) continue;
          if (board.spinners.some(o => o !== sp && c.edges.some(x => board.spinOf[x] === o.i))) continue;
          let n = 0, u = 0, k = c.clue;
          for (const x of c.edges) { if (iron.has(x)) { n++; k++; } else if (st[x] === ON) n++; else if (st[x] === UNK) u++; }
          if (n > k || n + u < k) ok = false;
        }
      }
      if (ok) out.push(r);
    }
    return out;
  }
  // What is known about the gears from st: the turns still possible for each, the edges that are iron in every one
  // of them (sure) or in only some (unsure), and for each bolt tile the fewest (lo) and most (hi) fences it can end up
  // with, counting the gears' iron (iron uses no bolts, so it comes on top of the number); eff = lo when lo = hi.
  // allow (optional): for each gear, the only turns to consider
  function gearInfo(board, st, allow) {
    const turns = board.spinners.map((sp, i) => spinTurns(board, st, sp, false).filter(r => !allow || !allow[i] || allow[i].includes(r))), sure = new Set(), unsure = new Set();
    board.spinners.forEach((sp, i) => sp.edges.forEach((e, k) => {
      const t = turns[i]; if (!t.length) return;
      const n = t.filter(r => sp.has[(k - r + 6) % 6]).length;
      if (n === t.length) sure.add(e); else if (n) unsure.add(e);
    }));
    const lo = board.cells.map(c => c.clue), hi = lo.slice();
    board.spinners.forEach((sp, i) => {
      if (!turns[i].length) return;
      const near = new Set(); sp.edges.forEach(e => board.edges[e].cells.forEach(ci => { if (board.cells[ci].clue != null) near.add(ci); }));
      for (const ci of near) {
        const counts = turns[i].map(r => spinIron(sp, r).filter(e => board.cells[ci].edges.includes(e)).length);
        lo[ci] += Math.min(...counts); hi[ci] += Math.max(...counts);
      }
    });
    const eff = lo.map((v, i) => (v != null && v === hi[i] ? v : null));
    return { turns, sure, unsure, eff, lo, hi };
  }
  // a whole board is a win for some turn of the gears that has all their iron fenced
  function solvedAnyTurn(board, st, actors) {
    if (!board.spinners.length) return analyze(board, st, actors).solved;
    const lists = board.spinners.map(sp => spinTurns(board, st, sp, true));
    let ok = false;
    const rec = (i, rots) => { if (ok) return; if (i === lists.length) { ok = analyze(board, st, actors, ironSet(board, rots)).solved; return; } for (const r of lists[i]) rec(i + 1, rots.concat(r)); };
    rec(0, []);
    return ok;
  }
  // the edge states a level starts with: its old fences built, everything else empty
  function startState(board, list) {
    const st = new Int8Array(board.edges.length);
    for (const e of fixedEdges(board, list)) st[e] = ON;
    return st;
  }

  function edgesFromInside(board, inside) {
    const st = new Int8Array(board.edges.length);
    for (const e of board.edges) {
      const a = inside[e.c0] ? 1 : 0, b = e.c1 < 0 ? 0 : (inside[e.c1] ? 1 : 0);
      st[e.i] = a !== b ? ON : OFF;
    }
    return st;
  }

  /* ---------- human-logic solver ---------- */
  const RULES = {
    known:   { name: 'Inside vs outside', level: 1 },
    zero:    { name: 'Zero clue', level: 1 },
    full:    { name: 'Clue complete', level: 1 },
    need:    { name: 'Clue needs every edge', level: 1 },
    vtx2:    { name: 'No branches', level: 1 },
    vtxCont: { name: 'No dead ends (continue)', level: 1 },
    vtxDead: { name: 'No dead ends (blocked corner)', level: 1 },
    spin:    { name: 'Gear iron fits', level: 1 },
    spinTry: { name: 'Try the gear', level: 3 },
    spread:  { name: 'Inside/outside spreads', level: 1 },
    side:    { name: 'Clue picks a side', level: 1 },
    pair1:   { name: 'Pair 1+1 / 1+2', level: 2 },
    loop:    { name: 'No premature loop', level: 2 },
    reach:   { name: 'Inside joins up', level: 2 },
    walker:  { name: 'Walker path', level: 2 },
    whatif:  { name: 'Short what-if', level: 3 },
  };
  // A short what-if: "if this tile were inside, then ... and that can't be". The player follows only the simple
  // steps and decides only a few more tiles (tracing fences along the way is free) before seeing it fail.
  // Anything longer counts as a guess.
  const WHATIF_TILES = +((typeof process !== 'undefined' && process.env && process.env.WHATIF_TILES) || 3);
  const WHATIF_INNER = ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead', 'spin', 'spread', 'side', 'walker'];

  // opts: {zombies, robots, initial (Int8Array edge states, X treated as OFF), rules:Set|null, maxSteps, stopAtFirstEdge}
  function humanSolve(board, opts) {
    const { cells, verts, edges } = board;
    const st = new Int8Array(edges.length);
    if (opts.initial) for (let i = 0; i < st.length; i++) st[i] = opts.initial[i];
    const mem = new Int8Array(cells.length).fill(-1);
    if (opts.mem) opts.mem.forEach((v, i) => { if (v >= 0) mem[i] = v; }); // tiles already known to be inside (1) or outside (0)
    const charAt = new Array(cells.length).fill(null);
    for (const z of opts.zombies || []) { mem[z] = 1; charAt[z] = 'zombie'; }
    for (const r of opts.robots || []) { mem[r] = 0; charAt[r] = 'robot'; }
    const allow = opts.rules || null;
    const steps = [];
    let contradiction = null;
    const memOf = c => (c < 0 ? 0 : mem[c]);
    const clueCells = cells.filter(c => c.clue != null);
    const spinners = board.spinners || [];
    // a bolt tile's clue counting the gears' iron that is sure by now (null: not known yet), worked out once per step
    let gi = null;
    // the turns of each gear still possible (null: any); narrowed by trying the gear's turns (spinTry)
    const allowT = opts.gearTurns ? opts.gearTurns.map(t => (t ? t.slice() : null)) : spinners.map(() => null);
    const effOf = c => (gi ? gi.eff[c.i] : c.clue), loOf = c => (gi ? gi.lo[c.i] : c.clue), hiOf = c => (gi ? gi.hi[c.i] : c.clue);
    const pairs = [];
    for (const e of edges) if (e.c1 >= 0) {
      if (cells[e.c0].nearGear || cells[e.c1].nearGear) continue; // next to a gear: the trick does not hold
      const a = cells[e.c0].clue, b = cells[e.c1].clue;
      if (a != null && b != null && ((a === 1 && (b === 1 || b === 2)) || (b === 1 && (a === 1 || a === 2)))) pairs.push(e);
    }
    const on = allowName => !allow || allow.has(allowName);
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

    const rules = [
      ['known', () => {
        for (const c of cells) {
          if (mem[c.i] < 0) continue;
          const ed = [];
          for (let k = 0; k < 6; k++) {
            const e = c.edges[k]; if (st[e] !== UNK) continue;
            const mn = memOf(c.nbr[k]); if (mn < 0) continue;
            ed.push({ e, v: mn !== mem[c.i] ? ON : OFF });
          }
          if (!ed.length) continue;
          const ch = charAt[c.i];
          let text;
          const boundaryOnly = ed.every(x => edges[x.e].boundary);
          if (ch && boundaryOnly) text = ch === 'zombie'
            ? 'This baby sits at the edge of the board. Everything beyond the board is outside, so its open edges need fences.'
            : 'This robot sits at the edge of the board and is already outside, so its open edges stay unfenced.';
          else if (ch && ed.every(x => { const o = edges[x.e].c0 === c.i ? edges[x.e].c1 : edges[x.e].c0; return o >= 0 && charAt[o]; }))
            text = 'Babies go inside and robots outside: a baby next to a robot needs a fence between them; two neighbours of the same kind share none.';
          else text = 'This tile is ' + (mem[c.i] ? 'inside' : 'outside') + '. Its neighbours’ sides are known, so each shared edge is fenced exactly when the two sides differ.';
          return { rule: 'known', cell: c.i, edges: ed, text };
        }
        return null;
      }],
      ['zero', () => {
        for (const c of clueCells) if (hiOf(c) === 0) {
          const ed = c.edges.filter(e => st[e] === UNK).map(e => ({ e, v: OFF }));
          if (ed.length) return { rule: 'zero', cell: c.i, edges: ed, text: 'A crossed-out bolt means zero: none of this tile’s six edges can be fenced.' };
        }
        return null;
      }],
      ['full', () => {
        for (const c of clueCells) {
          let n = 0; const u = [];
          const k = hiOf(c);
          for (const e of c.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (k > 0 && n === k && u.length) return { rule: 'full', cell: c.i, edges: u.map(e => ({ e, v: OFF })), text: 'This tile already has all ' + plural(k, 'fence') + ' it needs, so its other edges are X.' };
        }
        return null;
      }],
      ['need', () => {
        for (const c of clueCells) {
          let n = 0; const u = [];
          const k = loOf(c);
          for (const e of c.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (u.length && n + u.length === k) return { rule: 'need', cell: c.i, edges: u.map(e => ({ e, v: ON })), text: 'This tile needs ' + plural(k, 'fence') + ' and has exactly that many usable edges, so every open edge is fenced.' };
        }
        return null;
      }],
      ['vtx2', () => {
        for (const v of verts) {
          let n = 0; const u = [];
          for (const e of v.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (n === 2 && u.length) return { rule: 'vtx2', vert: v.i, edges: u.map(e => ({ e, v: OFF })), text: 'Two fences already meet at this corner. A third would make a branch, so the remaining edge is X.' };
        }
        return null;
      }],
      ['vtxCont', () => {
        for (const v of verts) {
          let n = 0; const u = [];
          for (const e of v.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (n === 1 && u.length === 1) return { rule: 'vtxCont', vert: v.i, edges: [{ e: u[0], v: ON }], text: 'A fence cannot stop at a corner. This is the only edge left for it to continue along.' };
        }
        return null;
      }],
      ['vtxDead', () => {
        for (const v of verts) {
          let n = 0; const u = [];
          for (const e of v.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (n === 0 && u.length === 1) return { rule: 'vtxDead', vert: v.i, edges: [{ e: u[0], v: OFF }], text: 'Every other edge at this corner is X, so a fence here would hit a dead end.' };
        }
        return null;
      }],
      ['spin', () => {
        for (const sp of spinners) {
          if (!sp.edges.some(e => st[e] === UNK)) continue;
          const turns = gi.turns[sp.i];
          if (!turns.length) continue;
          // a side that has iron in every turn that still fits is fenced (a side with no iron could still get the player's fence)
          const ed = sp.edges.filter(e => st[e] === UNK && gi.sure.has(e)).map(e => ({ e, v: ON }));
          if (ed.length) return { rule: 'spin', cell: sp.cell, edges: ed, text: turns.length === 1 ? 'The gear’s iron fits the fence in only one turn.' : 'In every turn where the gear’s iron fits, these sides have iron.' };
        }
        return null;
      }],
      ['spread', () => {
        for (const e of edges) {
          if (st[e.i] === UNK) continue;
          const a = mem[e.c0], b = memOf(e.c1);
          if ((a < 0) === (b < 0)) continue;
          const tgt = a < 0 ? e.c0 : e.c1, known = a < 0 ? b : a;
          const v = st[e.i] === ON ? 1 - known : known;
          return { rule: 'spread', cell: tgt, cells: [{ c: tgt, v }], edges: [], text: 'Crossing a fence swaps inside and outside; crossing an X keeps the same side. So this tile is ' + (v ? 'inside' : 'outside') + '.' };
        }
        return null;
      }],
      ['side', () => {
        for (const c of clueCells) {
          if (mem[c.i] >= 0) continue;
          let inMin = 0, inMax = 0, outMin = 0, outMax = 0;
          const K = effOf(c), lo = loOf(c), hi = hiOf(c);
          for (let k = 0; k < 6; k++) {
            const mn = memOf(c.nbr[k]);
            if (mn < 0) { inMax++; outMax++; } else if (mn === 0) { inMin++; inMax++; } else { outMin++; outMax++; }
          }
          const inOK = hi >= inMin && lo <= inMax, outOK = hi >= outMin && lo <= outMax;
          if (inOK !== outOK) {
            const v = inOK ? 1 : 0;
            return { rule: 'side', cell: c.i, cells: [{ c: c.i, v }], edges: [], text: 'If this tile were ' + (v ? 'outside' : 'inside') + ' it could not have ' + (K == null ? 'the fences it needs' : 'exactly ' + plural(K, 'fence')) + ' with its neighbours, so it must be ' + (v ? 'inside' : 'outside') + '.' };
          }
        }
        return null;
      }],
      ['pair1', () => {
        for (const e of pairs) if (st[e.i] === UNK) {
          const a = cells[e.c0].clue, b = cells[e.c1].clue;
          return { rule: 'pair1', cell: e.c0, edges: [{ e: e.i, v: OFF }], text: 'A ' + a + ' next to a ' + b + ' can never share a fence: each end of that fence would need another fence on one of the two tiles, overfilling them.' };
        }
        return null;
      }],
      ['loop', () => {
        // label ON-edge chains
        const deg = new Int8Array(verts.length);
        let onCount = 0;
        for (const e of edges) if (st[e.i] === ON) { deg[e.a]++; deg[e.b]++; onCount++; }
        if (!onCount) return null;
        const comp = new Int32Array(verts.length).fill(-1);
        const compSize = [];
        for (const e0 of edges) {
          if (st[e0.i] !== ON || comp[e0.a] >= 0) continue;
          const id = compSize.length; let size = 0;
          const stack = [e0.a]; comp[e0.a] = id;
          while (stack.length) {
            const v = stack.pop();
            for (const f of verts[v].edges) if (st[f] === ON) {
              size++;
              const o = edges[f].a === v ? edges[f].b : edges[f].a;
              if (comp[o] < 0) { comp[o] = id; stack.push(o); }
            }
          }
          compSize.push(size / 2);
        }
        for (const e of edges) {
          if (st[e.i] !== UNK) continue;
          if (deg[e.a] !== 1 || deg[e.b] !== 1 || comp[e.a] !== comp[e.b]) continue;
          if (compSize[comp[e.a]] !== onCount) return { rule: 'loop', edges: [{ e: e.i, v: OFF }], vert: e.a, text: 'Fencing this edge would close a small loop and leave other fences outside it. There must be only one loop, so it is X.' };
          // closing completes everything placed so far: is that a full solution?
          const trial = new Int8Array(st.length);
          for (let i = 0; i < st.length; i++) trial[i] = st[i] === ON ? ON : OFF;
          trial[e.i] = ON;
          const actors = [];
          for (let i = 0; i < cells.length; i++) if (charAt[i]) actors.push({ type: charAt[i], cell: i });
          if (!solvedAnyTurn(board, trial, actors)) return { rule: 'loop', edges: [{ e: e.i, v: OFF }], vert: e.a, text: 'Fencing this edge would close the loop too early: some clue or character would still be wrong. So it is X.' };
        }
        return null;
      }],
    ];

    // Inside joins up: a bolt tile whose side is known needs some more of its unknown neighbours on the other side.
    // Try every way to choose them; a way that cuts an inside tile off from the other inside tiles (or traps an outside
    // tile away from the edge of the board) can't be right. If every way left puts a tile on the same side, it is there.
    const joinedUp = m => {
      const n = cells.length, seen = new Uint8Array(n);
      let first = -1, ins = 0;
      for (let i = 0; i < n; i++) if (m[i] === 1) { ins++; if (first < 0) first = i; }
      if (first >= 0) {
        const q = [first]; seen[first] = 1; let got = 0;
        while (q.length) { const c = q.pop(); if (m[c] === 1) got++; for (const nb of cells[c].nbr) if (nb >= 0 && !seen[nb] && m[nb] !== 0) { seen[nb] = 1; q.push(nb); } }
        if (got !== ins) return false;
      }
      seen.fill(0);
      let outs = 0; const q = [];
      for (let i = 0; i < n; i++) { if (m[i] === 0) outs++; if (m[i] !== 1 && cells[i].nbr.some(x => x < 0)) { seen[i] = 1; q.push(i); } }
      let got = 0;
      while (q.length) { const c = q.pop(); if (m[c] === 0) got++; for (const nb of cells[c].nbr) if (nb >= 0 && !seen[nb] && m[nb] !== 1) { seen[nb] = 1; q.push(nb); } }
      return got === outs;
    };
    // A walking baby has to end up inside, so its path needs an inside tile: if every tile of its path but one is
    // outside, that one is inside. A patrolling robot is the other way round.
    rules.push(['walker', () => {
      for (const w of opts.walkers || []) {
        const want = w.type === 'zombie' ? 1 : 0, route = [...new Set(w.route)];
        if (route.some(c => mem[c] === want)) continue;
        const open = route.filter(c => mem[c] < 0);
        if (open.length === 1) return { rule: 'walker', cell: open[0], cells: [{ c: open[0], v: want }], edges: [], text: w.type === 'zombie' ? 'The walking baby has to end up inside, and the rest of its path is outside, so this tile is inside.' : 'The patrolling robot has to end up outside, and the rest of its path is inside, so this tile is outside.' };
      }
      return null;
    }]);
    rules.push(['reach', () => {
      for (const c of clueCells) {
        // the bolt tile's own side too, when it is not known yet: try it both ways
        const K = effOf(c); if (K == null) continue;
        const nbrs = c.nbr;
        const unk = nbrs.filter(nb => memOf(nb) < 0);
        if (!unk.length || unk.length > 6) continue;
        const ways = [];
        for (const own of mem[c.i] >= 0 ? [mem[c.i]] : [0, 1]) {
          let differ = 0;
          for (const nb of nbrs) { const mn = memOf(nb); if (mn >= 0 && mn !== own) differ++; }
          const need = K - differ;
          if (need < 0 || need > unk.length) continue;
          for (let pick = 0; pick < (1 << unk.length); pick++) {
            let bits = 0; for (let k = 0; k < unk.length; k++) if (pick & (1 << k)) bits++;
            if (bits !== need) continue;
            const m = mem.slice(); m[c.i] = own;
            unk.forEach((u, k) => { m[u] = pick & (1 << k) ? 1 - own : own; });
            if (joinedUp(m)) ways.push([own].concat(unk.map(u => m[u])));
          }
        }
        if (!ways.length) continue;
        const who = [c.i].concat(unk);
        const sure = who.map((u, k) => ({ c: u, v: ways[0][k] })).filter((x, k) => mem[x.c] < 0 && ways.every(w => w[k] === x.v));
        if (sure.length) return { rule: 'reach', cell: c.i, cells: sure, edges: [], text: 'This bolt tile can get its fences in only one way that keeps the inside in one piece, so ' + (sure.length === 1 ? 'this tile is ' + (sure[0].v ? 'inside.' : 'outside.') : 'these tiles are decided.') };
      }
      return null;
    }]);

    // a board that can no longer be right: a bolt with too many or too few fences possible, a corner with three
    // fences or a dead end, or a fence that disagrees with the tiles on its two sides
    const broken = (s2, m2) => {
      const g2 = spinners.length ? gearInfo(board, s2, allowT) : null;
      if (g2 && g2.turns.some(t => !t.length)) return true;
      for (const c of clueCells) {
        const lo = g2 ? g2.lo[c.i] : c.clue, hi = g2 ? g2.hi[c.i] : c.clue;
        let n = 0, u = 0; for (const e of c.edges) { if (s2[e] === ON) n++; else if (s2[e] === UNK) u++; }
        if (n > hi || n + u < lo) return true;
        // the bolt tile can be neither inside nor outside with the neighbours known so far
        let inMin = 0, inMax = 0, outMin = 0, outMax = 0;
        for (const nb of c.nbr) { const mn = nb < 0 ? 0 : m2[nb]; if (mn < 0) { inMax++; outMax++; } else if (mn === 0) { inMin++; inMax++; } else { outMin++; outMax++; } }
        const inOK = hi >= inMin && lo <= inMax, outOK = hi >= outMin && lo <= outMax;
        if (m2[c.i] === 1 ? !inOK : m2[c.i] === 0 ? !outOK : !inOK && !outOK) return true;
      }
      for (const v of verts) { let n = 0, u = 0; for (const e of v.edges) { if (s2[e] === ON) n++; else if (s2[e] === UNK) u++; } if (n > 2 || (n === 1 && u === 0)) return true; }
      for (const E2 of edges) {
        if (s2[E2.i] === UNK) continue;
        const a = m2[E2.c0], b = E2.c1 < 0 ? 0 : m2[E2.c1];
        if (a >= 0 && b >= 0 && (s2[E2.i] === ON) !== (a !== b)) return true;
      }
      return false;
    };
    // try each turn of a gear that could still fit: a turn after which something soon can't fit is out, and the
    // iron that every turn left over has is fenced
    rules.push(['spinTry', () => {
      if (opts.noWhatIf || !gi) return null;
      const inner = new Set(WHATIF_INNER.filter(k => opts.whatIfAll || on(k)));
      for (const sp of spinners) {
        const turns = gi.turns[sp.i];
        if (turns.length < 2) continue;
        const ok = turns.filter(r => {
          const allow = allowT.map((t, j) => (j === sp.i ? [r] : t));
          const hs = humanSolve(board, { initial: st, mem: Array.from(mem), zombies: [], robots: [], walkers: opts.walkers, rules: inner, gearTurns: allow, maxSteps: 400, maxTileSteps: WHATIF_TILES, stopIfBroken: true, noWhatIf: true });
          if (hs.contradiction) return false;
          // the whole fence is worked out: it must also be one loop with the babies in and the robots out
          if (hs.unknown === 0) {
            const g2 = gearInfo(board, hs.state, allow), actors = (opts.zombies || []).map(c => ({ type: 'zombie', cell: c })).concat((opts.robots || []).map(c => ({ type: 'robot', cell: c })));
            let ok = false;
            const rec = (j, rots) => { if (ok) return; if (j === spinners.length) { ok = analyze(board, hs.state, actors, ironSet(board, rots)).solved; return; } for (const t of g2.turns[j]) rec(j + 1, rots.concat(t)); };
            rec(0, []);
            return ok;
          }
          return true;
        });
        if (!ok.length || ok.length === turns.length) continue;
        const ed = sp.edges.filter(e => st[e] === UNK && ok.every(r => spinIron(sp, r).includes(e))).map(e => ({ e, v: ON }));
        allowT[sp.i] = ok; // remembered from now on
        const out = turns.length - ok.length === 1 ? 'one of its turns' : 'some of its turns';
        return { rule: 'spinTry', cell: sp.cell, edges: ed, cells: [], turns: ok, text: 'Try turning the gear: in ' + out + ' something soon can’t fit, so ' + (ok.length === 1 ? 'only one turn is left.' : 'those turns are out.') + (ed.length ? ' Every turn left has iron on ' + (ed.length === 1 ? 'this side.' : 'these sides.') : '') };
      }
      return null;
    }]);
    rules.push(['whatif', () => {
      if (opts.noWhatIf) return null;
      const inner = new Set(WHATIF_INNER.filter(k => opts.whatIfAll || on(k)));
      for (const c of cells) {
        if (mem[c.i] >= 0) continue;
        // a player starts a what-if next to something already known
        if (!c.nbr.some(nb => memOf(nb) >= 0) && !c.edges.some(e => st[e] !== UNK)) continue;
        for (const v of [1, 0]) {
          const m0 = Array.from(mem); m0[c.i] = v;
          const hs = humanSolve(board, { initial: st, mem: m0, zombies: [], robots: [], walkers: opts.walkers, rules: inner, gearTurns: allowT, maxSteps: 400, maxTileSteps: WHATIF_TILES, stopIfBroken: true, noWhatIf: true });
          if (hs.contradiction)
            return { rule: 'whatif', cell: c.i, cells: [{ c: c.i, v: 1 - v }], edges: [], text: 'If this tile were ' + (v ? 'inside' : 'outside') + ', a few steps later something can’t fit. So it is ' + (v ? 'outside.' : 'inside.') };
        }
      }
      return null;
    }]);

    const maxSteps = opts.maxSteps || 100000;
    while (steps.length < maxSteps) {
      let found = null;
      gi = spinners.length ? gearInfo(board, st, allowT) : null;
      for (const [id, fn] of rules) {
        if (!on(id)) continue;
        const s = fn();
        if (s) { found = s; break; }
      }
      if (!found) break;
      for (const { e, v } of found.edges) st[e] = v;
      for (const { c, v } of (found.cells || [])) {
        if (mem[c] >= 0 && mem[c] !== v) contradiction = contradiction || { cell: c };
        mem[c] = v;
      }
      steps.push(found);
      if (opts.stopIfBroken && !contradiction && broken(st, mem)) contradiction = { broken: true };
      if (opts.stopIfBroken && contradiction) break;
      if (opts.maxTileSteps != null && steps.filter(s => s.cells && s.cells.length).length >= opts.maxTileSteps) break;
      if (opts.stopAtFirstEdge && found.edges.length) break;
    }
    let unknown = 0; for (let i = 0; i < st.length; i++) if (st[i] === UNK) unknown++;
    return { state: st, mem, steps, solved: unknown === 0, unknown, contradiction };
  }

  /* ---------- movement (turn-based) ---------- */
  // Walkers take one turn each time the player places or removes a fence.
  // actor: {route:[cells], mode:'pingpong'|'loop', idx, dir}. Returns what the walker does on its next turn:
  // {idx, dir, moved:true} steps to the next tile of its route, or {moved:false, turned:true} spends the turn
  // turning around on the spot (at the end of a back-and-forth route, or when a fence blocks the way).
  function moverNext(board, st, a) {
    const n = a.route.length;
    if (n < 2) return { idx: a.idx, dir: a.dir, moved: false };
    let j = a.idx + a.dir;
    if (a.mode === 'loop') j = (j + n) % n;
    else if (j < 0 || j >= n) return { idx: a.idx, dir: -a.dir, moved: false, turned: true };
    const e = edgeBetween(board, a.route[a.idx], a.route[j]);
    if (st[e] === ON) return { idx: a.idx, dir: -a.dir, moved: false, turned: true, blockedEdge: e };
    return { idx: j, dir: a.dir, moved: true };
  }
  // where a walker stands and which way it faces when a level starts (never facing off the end of its route)
  function moverStart(a) {
    const idx = Math.max(0, a.route.indexOf(a.startCell));
    return { idx, dir: a.mode !== 'loop' && a.route.length > 1 && idx === a.route.length - 1 ? -1 : 1 };
  }

  return { SQ3, DIRS, UNK, ON, OFF, RULES, cellCenter, cornerOf, buildBoard, edgeBetween, hexRadiusCells, analyze, solve, fixedEdges, startState, levelBoard, spinIron, spinState, ironSet, sameTurns, spinTaps, spinTurns, gearInfo, solvedAnyTurn, edgesFromInside, humanSolve, moverNext, moverStart };
});
