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
    return { cells, verts, edges, index };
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
  // st: Int8Array of edge states. actors: [{type:'zombie'|'robot', cell}]
  function analyze(board, st, actors) {
    const { cells, verts, edges } = board;
    const deg = new Int8Array(verts.length);
    let onCount = 0;
    for (const e of edges) if (st[e.i] === ON) { deg[e.a]++; deg[e.b]++; onCount++; }
    const clueCounts = cells.map(c => { let n = 0; for (const e of c.edges) if (st[e] === ON) n++; return n; });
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
  // opts: {zombies:[cell], robots:[cell], limit:2, maxNodes}
  // Each valid fence = boundary of an inside set that is connected, whose complement plus the exterior is connected.
  // Edge active <=> memberships differ (exterior = outside). Distinct inside sets <=> distinct edge sets.
  function solve(board, opts) {
    const { cells } = board;
    const n = cells.length;
    const limit = opts.limit || 2;
    const maxNodes = opts.maxNodes || 5e7;
    const m = new Int8Array(n).fill(-1);
    const fixed = new Uint8Array(n);
    for (const z of opts.zombies || []) { if (m[z] === 0) return { count: 0, solutions: [], nodes: 0, complete: true }; m[z] = 1; fixed[z] = 1; }
    for (const r of opts.robots || []) { if (m[r] === 1) return { count: 0, solutions: [], nodes: 0, complete: true }; m[r] = 0; fixed[r] = 1; }
    const boundaryCell = cells.map(c => c.nbr.some(x => x < 0));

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
        if (ok && (pos % 3 === 0 || pos > n - 4)) ok = connOK();
        if (ok) rec(pos + 1);
        if (solutions.length >= limit || aborted) { m[c] = -1; return; }
      }
      m[c] = -1;
    }
    rec(0);
    return { count: solutions.length, solutions, nodes, complete: !aborted };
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
    spread:  { name: 'Inside/outside spreads', level: 1 },
    side:    { name: 'Clue picks a side', level: 1 },
    pair1:   { name: 'Pair 1+1 / 1+2', level: 2 },
    loop:    { name: 'No premature loop', level: 2 },
  };

  // opts: {zombies, robots, initial (Int8Array edge states, X treated as OFF), rules:Set|null, maxSteps, stopAtFirstEdge}
  function humanSolve(board, opts) {
    const { cells, verts, edges } = board;
    const st = new Int8Array(edges.length);
    if (opts.initial) for (let i = 0; i < st.length; i++) st[i] = opts.initial[i];
    const mem = new Int8Array(cells.length).fill(-1);
    const charAt = new Array(cells.length).fill(null);
    for (const z of opts.zombies || []) { mem[z] = 1; charAt[z] = 'zombie'; }
    for (const r of opts.robots || []) { mem[r] = 0; charAt[r] = 'robot'; }
    const allow = opts.rules || null;
    const steps = [];
    let contradiction = null;
    const memOf = c => (c < 0 ? 0 : mem[c]);
    const clueCells = cells.filter(c => c.clue != null);
    const pairs = [];
    for (const e of edges) if (e.c1 >= 0) {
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
        for (const c of clueCells) if (c.clue === 0) {
          const ed = c.edges.filter(e => st[e] === UNK).map(e => ({ e, v: OFF }));
          if (ed.length) return { rule: 'zero', cell: c.i, edges: ed, text: 'A crossed-out bolt means zero: none of this tile’s six edges can be fenced.' };
        }
        return null;
      }],
      ['full', () => {
        for (const c of clueCells) {
          let n = 0; const u = [];
          for (const e of c.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (c.clue > 0 && n === c.clue && u.length) return { rule: 'full', cell: c.i, edges: u.map(e => ({ e, v: OFF })), text: 'This tile already has all ' + plural(c.clue, 'fence') + ' it needs, so its other edges are X.' };
        }
        return null;
      }],
      ['need', () => {
        for (const c of clueCells) {
          let n = 0; const u = [];
          for (const e of c.edges) { if (st[e] === ON) n++; else if (st[e] === UNK) u.push(e); }
          if (u.length && n + u.length === c.clue) return { rule: 'need', cell: c.i, edges: u.map(e => ({ e, v: ON })), text: 'This tile needs ' + plural(c.clue, 'fence') + ' and has exactly that many usable edges, so every open edge is fenced.' };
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
          for (const nb of c.nbr) {
            const mn = memOf(nb);
            if (mn < 0) { inMax++; outMax++; } else if (mn === 0) { inMin++; inMax++; } else { outMin++; outMax++; }
          }
          const inOK = c.clue >= inMin && c.clue <= inMax, outOK = c.clue >= outMin && c.clue <= outMax;
          if (inOK !== outOK) {
            const v = inOK ? 1 : 0;
            return { rule: 'side', cell: c.i, cells: [{ c: c.i, v }], edges: [], text: 'If this tile were ' + (v ? 'outside' : 'inside') + ' it could not have exactly ' + plural(c.clue, 'fence') + ' with its neighbours, so it must be ' + (v ? 'inside' : 'outside') + '.' };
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
          const an = analyze(board, trial, actors);
          if (!an.solved) return { rule: 'loop', edges: [{ e: e.i, v: OFF }], vert: e.a, text: 'Fencing this edge would close the loop too early: some clue or character would still be wrong. So it is X.' };
        }
        return null;
      }],
    ];

    const maxSteps = opts.maxSteps || 100000;
    while (steps.length < maxSteps) {
      let found = null;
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

  return { SQ3, DIRS, UNK, ON, OFF, RULES, cellCenter, cornerOf, buildBoard, edgeBetween, hexRadiusCells, analyze, solve, edgesFromInside, humanSolve, moverNext, moverStart };
});
