/* Save the Baby Zombies! — Level Maker.
 * The designer paints a board, places babies, robots, bolts and walkers, and paints the answer (the inside tiles).
 * Bolt numbers are filled in from the answer, and every change is checked straight away with the same code the
 * game's validation uses (src/levelstats.js): one answer only, no guessing, walkers winnable, and how hard it is.
 */
(function () {
  'use strict';
  const E = window.Engine, LS = window.LevelStats, LV = window.LEVELS, ART = window.ART || {};
  const { ON, UNK } = E;
  const $ = s => document.querySelector(s);
  const SZ = 30, GRID = 10; // pixels per hex radius; grey tiles to build on reach 10 tiles from the middle
  const KEY = (q, r) => q + ',' + r;
  const unkey = k => k.split(',').map(Number);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('stz-maker:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('stz-maker:' + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
  };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  /* ---------- the levels file ----------
   * Browser storage alone can be wiped, so when the page is opened through the local server (tools/serve.js) every
   * change is also written to maker-levels.json in the project folder, and that file is read back when the page
   * opens. Opened as a plain file (file://), the page can only use this browser's storage. */
  const FILE = 'maker-levels.json';
  let fileState = location.protocol.startsWith('http') ? 'unknown' : 'none'; // none | unknown | ok | pending | error | conflict
  let fileTimer = 0;
  // The file's "saved" time as this page last read or wrote it ('none' = no file yet). The server refuses a save when
  // the file has a different time: another window changed it, and this page must not write its older levels over it.
  let fileBase = 'none';
  const fileOff = () => fileState === 'none' || fileState === 'unknown' || fileState === 'conflict';
  function fileText(when) { // one level per line, so the file is easy to compare between versions
    const lines = o => Object.keys(o).map(k => JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(',\n');
    return '{\n"saved": ' + JSON.stringify(when) + ',\n"slots": {\n' + lines(slots) + '\n},\n"mine": {\n' + lines(store.get('mine', {})) + '\n}\n}\n';
  }
  async function saveFile(leaving) {
    clearTimeout(fileTimer); fileTimer = 0;
    if (fileOff() || !slots) return;
    try {
      const when = new Date(store.get('saved', 0) || Date.now()).toISOString(), body = fileText(when);
      const r = await fetch(FILE, { method: 'PUT', body, headers: { 'X-Base-Saved': fileBase }, keepalive: !!leaving && body.length < 60000 });
      if (r.ok) { fileState = fileTimer ? 'pending' : 'ok'; fileBase = when; }
      else if (r.status === 409) { fileState = 'conflict'; store.set('conflict', 1); } // the next opening takes the file
      else fileState = 'error';
    } catch (e) { fileState = 'error'; }
    showSaved();
  }
  // something changed: note when, and write the file a moment later
  function touch() {
    store.set('saved', Date.now());
    if (fileOff()) return;
    fileState = 'pending'; showSaved();
    clearTimeout(fileTimer); fileTimer = setTimeout(saveFile, 700);
  }
  const savedText = () => (fileState === 'ok' || fileState === 'pending' ? '' : fileState === 'error' ? '⚠ Could not write maker-levels.json (kept in this browser)'
    : fileState === 'conflict' ? '⚠ The levels were changed in another window. Reload this page before going on.' : '✓ Saved in this browser only');
  function showSaved() { const el = $('#slots .saved'); if (el) { el.textContent = savedText(); el.classList.toggle('bad', fileState === 'error' || fileState === 'conflict'); } }

  /* ---------- editor state ----------
   * tiles: key -> {q, r, who: null|'zombie'|'robot', bolt: bool, inside: bool}
   * walkers: [{type: 'zombie'|'robot', route: [key], start: key, mode: 'pingpong'|'loop'}]
   * old: old (iron) fences, already built when the level starts: ["q,r,side"], side 0 upper-right ... 5 upper-left.
   *   Only fences of the answer can be old; one that is no longer on the answer is left out of the level.
   * spin: gears [{cell: "q,r", turns}]. The old fences on the gear tile's sides are its iron, which the player turns;
   *   turns (1-5) is how many taps it needs, so its iron starts turned back that far. The player builds the tile's
   *   other sides. Nobody sits or walks on it and it has no bolt. */
  const blank = () => ({ name: '', tiles: {}, walkers: [], old: [], spin: [] });
  // 31 level slots in the planned order: the game's levels where they exist, the planned new ones by name.
  // Each slot keeps its own level in this browser (stz-maker:slots). 10, 20 and 30 are bosses, 31 the Genius bonus.
  const PLAN = Array.from({ length: 31 }, (_, i) => [i + 1, 'S' + String(i + 1).padStart(2, '0')]); // the game's levels S01..S31 (tools/importlevels.js)
  const BOSS = new Set([10, 20, 30]);
  const gameLevel = ref => LV.find(L => L.id === ref);
  const planName = n => { const ref = PLAN[n - 1][1], L = gameLevel(ref); return L ? L.name : ref; };
  const placeholder = name => ({ name, tiles: { '0,0': { q: 0, r: 0, who: 'zombie', bolt: false, inside: true } }, walkers: [] });
  const isPlaceholder = st => Object.keys(st.tiles).length <= 1;
  let slots = null, slot = Math.min(31, Math.max(1, +store.get('slot', 1) || 1));
  let S = blank();
  let shownCode = '', tool = 'tile', drawing = -1, paint = null, undoStack = [], analysis = null, suggestions = null, busy = 0;

  const TOOLS = [
    { id: 'tile', label: 'Tiles', help: 'Click or drag on the grey grid to add tiles. Click or drag on a tile to remove it.' },
    { id: 'zombie', label: 'Baby', help: 'Click a tile to sit a baby zombie there (click again to remove). Babies are always inside the fence.' },
    { id: 'robot', label: 'Robot', help: 'Click a tile to put a robot there (click again to remove). Robots are always outside the fence.' },
    { id: 'bolt', label: 'Bolt', help: 'Click a tile to add or remove a bolt. You don’t type the number: it is counted from your answer fence.' },
    { id: 'inside', label: 'Answer', help: 'Paint the tiles that should be INSIDE the fence (click or drag). Painting the grey grid adds new inside tiles. This is your answer, and the bolt numbers come from it. Babies are inside and robots outside by themselves.' },
    { id: 'wzombie', label: 'Walking baby', help: 'Click an empty tile to start a walking baby, then click the next tiles of its path. Click the last tile again to finish, or click the first tile to make a loop. Click a walker’s start tile to remove it.' },
    { id: 'wrobot', label: 'Patrol robot', help: 'Click an empty tile to start a patrolling robot, then click the next tiles of its path. Click the last tile again to finish, or click the first tile to make a loop. Click a walker’s start tile to remove it.' },
    { id: 'old', label: 'Old fence', help: 'Click a side of your answer fence to make it an old iron fence: it is already built when the level starts and the player can’t remove it. Click it again to make it a normal fence.' },
    { id: 'spin', label: 'Gear', help: 'Click a tile to put a gear on it, then give it iron with the Old fence tool: the old fences on the gear tile’s sides are the iron the player turns. The player builds its other sides. Point at the cog to see where its iron starts; click the cog to turn that start (with any tool). Click the gear tile away from the cog to take the gear off. It can’t have a bolt, a baby, a robot or a walker path.' },
    { id: 'erase', label: 'Clear tile', help: 'Click a tile to clear its baby, robot, bolt, answer paint and any walker starting there.' },
  ];
  const BOLT_PATH = 'M3.5 -16 L-9 2 L-1 2 L-4 16 L9 -3 L1 -3 Z';
  // the iron cog of a gear, drawn round 0,0 at size k (1 = icon size)
  const COG = k => { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = (i % 4 < 2 ? 11 : 9) * k; pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="#A2AEB8" stroke="#241A45" stroke-width="${1.4 * k}"/><circle r="${6 * k}" fill="#8994A0" stroke="#241A45" stroke-width="${1.2 * k}"/><circle r="${2.4 * k}" fill="#6B7580"/>`; };
  const hexPts = (x, y, k) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (-90 + 60 * i); return ((x + Math.cos(a) * k) * SZ).toFixed(1) + ',' + ((y + Math.sin(a) * k) * SZ).toFixed(1); }).join(' ');
  const icon = id => {
    if (id === 'zombie' || id === 'wzombie') return ART.zombieFace ? `<img src="${ART.zombieFace}" alt="">` : 'B';
    if (id === 'robot' || id === 'wrobot') return ART.robotFace ? `<img src="${ART.robotFace}" alt="">` : 'R';
    if (id === 'bolt') return `<svg viewBox="-12 -18 24 36" width="18" height="26"><path d="${BOLT_PATH}" fill="#2BA8FF"/></svg>`;
    if (id === 'tile') return `<svg viewBox="-12 -12 24 24" width="24" height="24"><polygon points="${hexPts(0, 0, 0.36)}" fill="#1F6068"/></svg>`;
    if (id === 'inside') return `<svg viewBox="-12 -12 24 24" width="24" height="24"><polygon points="${hexPts(0, 0, 0.36)}" fill="#3E8E5A" stroke="#2B8CE0" stroke-width="2.5"/></svg>`;
    if (id === 'spin') return '<svg viewBox="-13 -13 26 26" width="24" height="24">' + COG(1) + '</svg>';
    if (id === 'old') return '<svg viewBox="-13 -8 26 16" width="26" height="16"><path d="M-9 0 H9" stroke="#241A45" stroke-width="7"/><path d="M-9 0 H9" stroke="#A2AEB8" stroke-width="4"/><rect x="-12" y="-4" width="7" height="8" rx="1.5" fill="#6B7580" stroke="#241A45" stroke-width="1.5"/><rect x="5" y="-4" width="7" height="8" rx="1.5" fill="#6B7580" stroke="#241A45" stroke-width="1.5"/></svg>';
    return '<svg viewBox="-12 -12 24 24" width="22" height="22"><path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="#E5484D" stroke-width="3.5" stroke-linecap="round"/></svg>';
  };

  function note(text) { const n = $('#note'); n.textContent = text; n.classList.add('show'); clearTimeout(note.t); note.t = setTimeout(() => n.classList.remove('show'), 2200); }
  // a yes/no question shown on the page (pop-up confirm() boxes are blocked in some browsers, such as Claude's panel)
  function ask(text, yes) {
    const box = $('#ask');
    $('#askText').textContent = text; box.hidden = false;
    $('#askYes').onclick = () => { box.hidden = true; yes(); };
    $('#askNo').onclick = () => { box.hidden = true; };
  }
  function snapshot() { undoStack.push(JSON.stringify(S)); if (undoStack.length > 150) undoStack.shift(); }
  /* ---------- hold to see before ---------- */
  // The local server lists the backup copies in drafts/backups. Holding the button shows the open slot as it is in the
  // chosen copy (nothing can be changed and nothing is saved while held); letting go shows it as it is now.
  let before = null, beforeName = '', peeking = null;
  async function listBackups() {
    const sel = $('#beforeSel'), bb = $('#beforeBtn');
    let names = [];
    try { const r = await fetch('backups-list?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) names = await r.json(); } catch (e) { /* no server */ }
    if (!names.length) { bb.hidden = sel.hidden = true; return; }
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const nice = f => { // maker-levels-2026-12-11-before-iron-pass.json -> "11 Dec: before iron pass"
      const m = f.replace(/^maker-levels-?/, '').replace(/\.json$/, '').match(/^(?:(\d{4})-(\d\d)-(\d\d)(?:-(\d\d)(\d\d)\d\d)?-?)?(.*)$/);
      const day = m[1] ? +m[3] + ' ' + MON[+m[2] - 1] + (m[4] ? ' ' + m[4] + ':' + m[5] : '') : '';
      const what = m[6].replace(/-/g, ' ') || 'start of the day';
      return day ? day + ': ' + what : what;
    };
    sel.innerHTML = '<option value="@published">Live site (published)</option>' + names.map(f => `<option value="${esc(f)}">${esc(nice(f))}</option>`).join('');
    const want = store.get('beforeFile', '');
    sel.value = names.includes(want) || want === '@published' ? want : (names.find(f => /before-iron-pass/.test(f)) || names[0]);
    loadBefore(sel.value);
  }
  async function loadBefore(name) {
    before = null; beforeName = name;
    const url = name === '@published' ? 'published-levels' : 'drafts/backups/' + encodeURIComponent(name);
    try { const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) before = (await r.json()).slots; } catch (e) { /* unreadable */ }
  }
  function peek(on) {
    if (on) {
      if (peeking) return;
      if (!before) { note('That backup could not be read.'); return; }
      const old = before[slot];
      if (!old || !old.tiles) { note('Level ' + slot + ' is not in that backup.'); return; }
      peeking = { S, analysis, drawing };
      S = JSON.parse(JSON.stringify(old)); S.walkers = S.walkers || []; S.old = S.old || []; S.spin = S.spin || [];
      analysis = null; drawing = -1;
      $('#peekTag').textContent = 'BEFORE: ' + (S.name || 'Level ' + slot) + ' in ' + $('#beforeSel').selectedOptions[0].textContent;
      document.body.classList.add('peek'); render();
    } else if (peeking) {
      S = peeking.S; analysis = peeking.analysis; drawing = peeking.drawing; peeking = null;
      document.body.classList.remove('peek'); render();
    }
  }

  function changed() { suggestions = null; shownCode = ''; saveSlot(); render(); schedule(); }
  function saveSlot() { if (!slots) return; slots[slot] = S; store.set('slots', slots); touch(); renderSlots(); }

  /* ---------- level slots ---------- */
  function seedSlots() {
    const out = {}, mine = store.get('mine', {}), cur = store.get('current', null);
    for (const [n, ref] of PLAN) { const L = gameLevel(ref); out[n] = L ? fromLevel(L) : placeholder(ref); }
    // work made before slots existed: a level saved or open under a slot number goes into that slot
    const take = (st) => { const n = +String(st.name).trim(); if (!Number.isInteger(n) || !out[n]) return false; out[n] = JSON.parse(JSON.stringify(st)); out[n].name = planName(n); return true; };
    for (const st of Object.values(mine)) take(st);
    if (cur && Object.keys(cur.tiles || {}).length && !take(cur)) { mine['Unsaved work'] = cur; store.set('mine', mine); }
    return out;
  }
  function renderSlots() {
    const box = $('#slots'); if (!box || !slots) return;
    const btn = n => `<button draggable="true" data-slot="${n}" class="slot${n === slot ? ' sel' : ''}${isPlaceholder(slots[n]) ? ' ph' : ''}${BOSS.has(n) ? ' boss' : ''}" title="${esc(slots[n].name || planName(n))}${isPlaceholder(slots[n]) ? ' (not made yet)' : ''}. Drag to move it.">${BOSS.has(n) ? '<span class="crown">👑</span>' : ''}${n}</button>`;
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => btn(a + i)).join('');
    box.innerHTML = `<span class="ch">Chapter 1</span>${range(1, 10)}<span class="ch">Chapter 2</span>${range(11, 20)}<span class="ch">Chapter 3</span>${range(21, 30)}<span class="ch">Genius</span>${btn(31)}`
      + `<span class="slotname">${slot}. ${esc(S.name || planName(slot))}${isPlaceholder(S) ? ' <em>not made yet</em>' : ''}</span><span class="saved${fileState === 'error' || fileState === 'conflict' ? ' bad' : ''}">${savedText()}</span>`;
    box.querySelectorAll('[data-slot]').forEach(el => {
      el.onclick = () => switchSlot(+el.dataset.slot);
      el.ondragstart = e => { dragFrom = +el.dataset.slot; e.dataTransfer.setData('text/plain', el.dataset.slot); e.dataTransfer.effectAllowed = 'move'; };
      el.ondragover = e => { if (dragFrom) { e.preventDefault(); el.classList.add('over'); } };
      el.ondragleave = () => el.classList.remove('over');
      el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); const from = dragFrom; dragFrom = 0; moveSlot(from, +el.dataset.slot); };
      el.ondragend = () => { dragFrom = 0; };
    });
  }
  // Moves the level in slot "from" to slot "to"; the levels in between shift by one to make room.
  // The level you are editing stays open (at its new number). Undo puts the order back.
  let dragFrom = 0;
  function moveSlot(from, to) {
    if (!from || !to || from === to) return;
    if (drawing >= 0) finishDrawing();
    undoStack.push({ all: JSON.stringify(slots), slot });
    const list = PLAN.map(([n]) => slots[n]), refs = PLAN.map(([n]) => REF[n]);
    const [it] = list.splice(from - 1, 1); list.splice(to - 1, 0, it);
    const [rr] = refs.splice(from - 1, 1); refs.splice(to - 1, 0, rr);
    list.forEach((st, i) => { slots[i + 1] = st; });
    refs.forEach((r, i) => { if (r) { r.n = i + 1; REF[i + 1] = r; } else delete REF[i + 1]; });
    slot = list.indexOf(S) + 1; store.set('slot', slot);
    note('Moved “' + (it.name || 'level') + '” to level ' + to + '. Undo puts it back.');
    changed();
  }
  function switchSlot(n) {
    if (drawing >= 0) finishDrawing();
    slot = n; store.set('slot', n);
    S = slots[n]; undoStack = []; analysis = null; busy++;
    $('#name').value = S.name || '';
    suggestions = null; shownCode = ''; renderSlots(); render(); schedule();
  }

  /* ---------- turning the editor state into a game level ---------- */
  function build(state) {
    const list = Object.values(state.tiles).sort((a, b) => a.r - b.r || a.q - b.q);
    const index = new Map(list.map((t, i) => [KEY(t.q, t.r), i]));
    const cells = list.map(t => ({ q: t.q, r: t.r, clue: null }));
    const board = list.length ? E.buildBoard(cells) : null;
    const inside = list.map(t => (t.who === 'zombie' ? true : t.who === 'robot' ? false : !!t.inside));
    const hasAnswer = inside.some(Boolean);
    const st = hasAnswer ? E.edgesFromInside(board, inside) : null;
    const actors = [];
    let nz = 0, nr = 0, nw = 0;
    list.forEach((t, i) => {
      if (t.who === 'zombie') actors.push({ id: 'z' + (++nz), type: 'zombie', startCell: i, route: [i], mode: 'static' });
      if (t.who === 'robot') actors.push({ id: 'r' + (++nr), type: 'robot', startCell: i, route: [i], mode: 'static' });
    });
    for (const w of state.walkers) {
      const route = w.route.map(k => index.get(k));
      if (route.length < 2 || route.some(x => x == null)) continue;
      const start = index.has(w.start) && route.includes(index.get(w.start)) ? index.get(w.start) : route[0];
      actors.push({ id: (w.type === 'zombie' ? 'zw' : 'rw') + (++nw), type: w.type, startCell: start, route, mode: w.mode });
    }
    let valid = false;
    if (hasAnswer) { const an = E.analyze(board, st, []); valid = an.closed && an.loops === 1; }
    // old fences: the ones not on the answer fence are left out (and counted in lost)
    const oldEdges = new Set();
    let lost = 0;
    for (const key of state.old || []) {
      const e = edgeOfKey(board, index, key);
      if (e < 0 || !st || st[e] !== ON) { lost++; continue; }
      oldEdges.add(e);
    }
    // gears: the old fences on the gear tile's sides are its iron (turn 0); it starts turned back by its taps
    const spinners = [], spinEdges = new Set(), spinBad = [];
    for (const sp of state.spin || []) {
      const c = index.get(sp.cell), t = list[c];
      if (c == null || !st) { spinBad.push('A gear has no answer around it yet'); continue; }
      if (t.who || t.bolt || state.walkers.some(w => w.route.includes(sp.cell))) { spinBad.push('A gear has a bolt, a character or a walker path on it'); continue; }
      const pattern = [0, 1, 2, 3, 4, 5].filter(k => oldEdges.has(board.cells[c].edges[k]));
      if (!pattern.length) { spinBad.push('A gear has no iron: put old fences on its sides with the Old fence tool'); continue; }
      const start = (6 - (sp.turns || 1) % 6) % 6, moved = pattern.map(k => (k + start) % 6).sort().join();
      if (moved === pattern.slice().sort().join()) spinBad.push('A gear’s iron looks the same after ' + sp.turns + ' tap' + (sp.turns > 1 ? 's' : '') + ': click it again for another number');
      spinners.push({ cell: c, pattern, start });
      pattern.forEach(k => spinEdges.add(board.cells[c].edges[k]));
    }
    // old fences for the game, [cell, side]: the ones that are not a gear's iron
    const fixed = [];
    for (const e of oldEdges) if (!spinEdges.has(e)) { const c = board.edges[e].c0; fixed.push([c, board.cells[c].edges.indexOf(e)]); }
    // a bolt tile's number: the answer's fences around it that the player builds (old fences have no power)
    list.forEach((t, i) => { if (t.bolt && st) cells[i].clue = board.cells[i].edges.filter(e => st[e] === ON && !oldEdges.has(e) && !spinEdges.has(e)).length; });
    const level = {
      id: 'MAKER', label: 'Your level', name: state.name || 'Your level', difficulty: 'Custom', teach: '', tips: [],
      moving: nw > 0, cells, actors, rules: null, fixed, spinners, solution: inside.map((v, i) => (v ? i : -1)).filter(i => i >= 0),
    };
    return { list, index, board, inside, hasAnswer, st, valid, level, oldEdges, lostOld: lost, spinEdges, spinBad, bolts: list.filter(t => t.bolt).length };
  }
  // "q,r,side" -> the board's edge (looked up from the tile, or from the tile across that side), -1 if neither is there
  function edgeOfKey(board, index, key) {
    if (!board) return -1;
    const [q, r, k] = key.split(',').map(Number);
    let c = index.get(KEY(q, r)), side = k;
    if (c == null) { c = index.get(KEY(q + E.DIRS[k][0], r + E.DIRS[k][1])); side = (k + 3) % 6; }
    return c == null ? -1 : board.cells[c].edges[side];
  }
  // an edge as "q,r,side", seen from its first tile
  function keyOfEdge(b, e) { const c = b.board.edges[e].c0, t = b.list[c]; return KEY(t.q, t.r) + ',' + b.board.cells[c].edges.indexOf(e); }
  function toggleOld(e) {
    const b = build(S);
    if (!b.st || b.st[e] !== ON) { note('Old fences go on your answer fence. Paint the answer first.'); return; }
    snapshot();
    S.old = (S.old || []).filter(k => edgeOfKey(b.board, b.index, k) !== e);
    if (!b.oldEdges.has(e)) S.old.push(keyOfEdge(b, e));
    changed();
  }

  /* ---------- checking ---------- */
  function schedule() { clearTimeout(schedule.t); schedule.t = setTimeout(analyse, 120); }
  function analyse() {
    if (peeking) { schedule(); return; } // showing the "before" version: measure the real one once it is let go
    const b = build(S);
    analysis = { b, m: null };
    if (b.list.length && b.valid) {
      const t0 = performance.now();
      analysis.m = LS.measure(b.level, { maxNodes: 3e6, maxStates: 150000 });
      analysis.ms = performance.now() - t0;
    }
    // keep this slot's row in the comparison table up to date
    if (slots) REF[slot] = isPlaceholder(S) ? { sig: JSON.stringify(S), n: slot, ph: true }
      : analysis.m ? refOf(slot, S, analysis.m, b.list.length) : { sig: JSON.stringify(S), n: slot, name: S.name, tiles: b.list.length, broken: true };
    render(); report();
  }

  // a quick look at a changed copy of the level, for the "ideas" buttons
  function quick(state) {
    const b = build(state);
    if (!b.valid) return null;
    const m = LS.measure(b.level, { maxNodes: 4e5, skipWalkers: true });
    return { unique: m.unique, noGuess: m.noGuess, think: m.think, tricks: m.tricks };
  }
  function runIdeas(kind) {
    const b = analysis && analysis.b;
    if (!b || !b.valid) { note('Paint the answer first (Answer tool).'); return; }
    const keys = Object.keys(S.tiles).filter(k => (kind === 'add' ? !S.tiles[k].bolt && !S.tiles[k].who : S.tiles[k].bolt));
    if (!keys.length) { note(kind === 'add' ? 'No empty tiles to try.' : 'There are no bolts to try removing.'); return; }
    suggestions = { kind, items: [], done: 0, total: keys.length };
    const token = ++busy;
    let i = 0;
    const step = () => {
      if (token !== busy) return;
      const t0 = performance.now();
      while (i < keys.length && performance.now() - t0 < 40) {
        const k = keys[i++], copy = JSON.parse(JSON.stringify(S));
        copy.tiles[k].bolt = kind === 'add';
        const r = quick(copy);
        if (r && r.unique) suggestions.items.push({ key: k, ...r });
        suggestions.done = i;
      }
      render(); report();
      if (i < keys.length) setTimeout(step, 0);
    };
    step();
  }

  /* ---------- editing ---------- */
  const adjacent = (a, b) => { const [q1, r1] = unkey(a), [q2, r2] = unkey(b); return E.DIRS.some(([dq, dr]) => q1 + dq === q2 && r1 + dr === r2); };
  const walkerAt = k => S.walkers.findIndex(w => w.start === k);
  function finishDrawing() {
    if (drawing < 0) return;
    const w = S.walkers[drawing];
    if (w && w.route.length < 2) { S.walkers.splice(drawing, 1); note('A path needs at least 2 tiles.'); }
    drawing = -1; changed();
  }
  function addTile(k) { if (!S.tiles[k]) { const [q, r] = unkey(k); S.tiles[k] = { q, r, who: null, bolt: false, inside: false }; } }
  function removeTile(k) {
    delete S.tiles[k];
    S.spin = (S.spin || []).filter(x => x.cell !== k);
    const before = S.walkers.length;
    S.walkers = S.walkers.filter(w => !w.route.includes(k));
    if (S.walkers.length < before) { drawing = -1; note('Removed a walker whose path used that tile.'); }
  }
  function paintAt(k) {
    if (tool === 'tile') { if (paint) addTile(k); else if (S.tiles[k]) removeTile(k); }
    else if (tool === 'inside') {
      if (!S.tiles[k]) { if (paint) { addTile(k); S.tiles[k].inside = true; } } // painting the empty grid builds inside tiles
      else if (!S.tiles[k].who) S.tiles[k].inside = paint;
    }
  }
  function pressAt(k, isGhost) {
    const t = S.tiles[k];
    if (tool === 'tile' || tool === 'inside') {
      if (tool === 'inside' && t && t.who) { note(t.who === 'zombie' ? 'Babies are always inside.' : 'Robots are always outside.'); return; }
      snapshot();
      paint = tool === 'tile' ? isGhost : !t || !t.inside;
      paintAt(k); render(); return;
    }
    if (tool === 'zombie' || tool === 'robot') {
      if (walkerAt(k) >= 0) { note('A walker starts here. Clear it first.'); return; }
      if ((S.spin || []).some(x => x.cell === k)) { note('That tile has a gear. Click it with the Gear tool until the gear goes.'); return; }
      snapshot(); addTile(k);
      const tt = S.tiles[k];
      if (tt.who === tool) tt.who = null; else { tt.who = tool; tt.bolt = false; tt.inside = tool === 'zombie'; }
      changed(); return;
    }
    if (tool === 'bolt') {
      if ((S.spin || []).some(x => x.cell === k)) { note('That tile has a gear: it has no bolt.'); return; }
      snapshot(); addTile(k);
      const tt = S.tiles[k];
      tt.bolt = !tt.bolt; if (tt.bolt) tt.who = null;
      changed(); return;
    }
    if (tool === 'old') { note('Click a side of the answer fence (between two tiles, or on the edge of the board).'); return; }
    if (tool === 'spin') {
      if (!t) { note('Gears go on tiles. Add the tile first.'); return; }
      S.spin = S.spin || [];
      const at = S.spin.findIndex(x => x.cell === k);
      if (at < 0) {
        if (t.who || t.bolt) { note('Clear the bolt, baby or robot first: a gear tile has none.'); return; }
        if (S.walkers.some(w => w.route.includes(k))) { note('A walker’s path goes here. Gears stay off walker paths.'); return; }
        if (S.spin.some(x => adjacent(x.cell, k))) { note('Two gears can’t touch: they would share a side.'); return; }
        snapshot(); S.spin.push({ cell: k, turns: 2 }); note('Gear: the player needs 2 taps. Give it iron with the Old fence tool, then point at the cog to see where the iron starts.');
      } else { snapshot(); S.spin.splice(at, 1); gearPeek = null; note('Gear taken off (its old fences stay). Click the tile again to put it back.'); }
      changed(); return;
    }
    if (tool === 'erase') {
      if (!t) return;
      snapshot(); t.who = null; t.bolt = false; t.inside = false;
      S.walkers = S.walkers.filter(w => w.start !== k); drawing = -1;
      S.spin = (S.spin || []).filter(x => x.cell !== k);
      changed(); return;
    }
    if (tool === 'wzombie' || tool === 'wrobot') {
      if (!t) { note('Walkers need tiles. Add tiles first.'); return; }
      if (drawing >= 0) {
        const w = S.walkers[drawing], last = w.route[w.route.length - 1];
        if (k === last) { finishDrawing(); return; }
        if (k === w.route[0] && w.route.length >= 3 && adjacent(last, k)) { snapshot(); w.mode = 'loop'; drawing = -1; note('Loop path made.'); changed(); return; }
        if (w.route.includes(k)) { note('The path already uses that tile.'); return; }
        if ((S.spin || []).some(x => x.cell === k)) { note('That tile has a gear: walkers go around it.'); return; }
        if (!adjacent(last, k)) { note('Pick a tile next to the end of the path.'); return; }
        snapshot(); w.route.push(k); changed(); return;
      }
      const at = walkerAt(k);
      if (at >= 0) { snapshot(); S.walkers.splice(at, 1); note('Walker removed.'); changed(); return; }
      if (t.who) { note('Pick a tile without a baby or robot.'); return; }
      if ((S.spin || []).some(x => x.cell === k)) { note('That tile has a gear: walkers go around it.'); return; }
      snapshot();
      S.walkers.push({ type: tool === 'wzombie' ? 'zombie' : 'robot', route: [k], start: k, mode: 'pingpong' });
      drawing = S.walkers.length - 1; changed();
    }
  }

  /* ---------- drawing the board ---------- */
  const center = k => { const [q, r] = unkey(k); return E.cellCenter(q, r); };
  // The view zooms to the level plus a margin of grey tiles to grow into (at least the middle 3 rings). It stays
  // still while you drag, so tiles don't slide away under the pointer.
  let lastView = null;
  function viewBox() {
    if (paint != null && lastView) return lastView;
    const pts = [];
    for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 3) pts.push(E.cellCenter(q, r));
    for (const k in S.tiles) pts.push(center(k));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 2.4;
    const x0 = (Math.min(...xs) - m) * SZ, y0 = (Math.min(...ys) - m) * SZ;
    lastView = `${x0.toFixed(0)} ${y0.toFixed(0)} ${((Math.max(...xs) + m) * SZ - x0).toFixed(0)} ${((Math.max(...ys) + m) * SZ - y0).toFixed(0)}`;
    return lastView;
  }
  // Pointing at a gear's cog shows its iron where it starts; clicking the cog turns that start one step clockwise,
  // like a tap in the game (so the player needs one tap fewer; after the last tap it goes back to 5)
  let gearPeek = null;
  function gearClick(k) {
    const g = (S.spin || []).find(x => x.cell === k), b = build(S), sp = g && b.level.spinners.find(x => x.cell === b.index.get(k));
    if (!g) return;
    snapshot();
    const same = t => sp && sp.pattern.map(s => (s + 6 - t % 6) % 6).sort().join() === sp.pattern.slice().sort().join();
    let t = g.turns;
    for (let n = 0; n < 6; n++) { t = t <= 1 ? 5 : t - 1; if (!same(t)) break; }
    g.turns = t;
    note(sp ? 'The iron starts here: the player needs ' + t + ' tap' + (t > 1 ? 's' : '') + '.' : 'Give the gear iron first: old fences on its sides (Old fence tool).');
    changed();
  }
  function render() {
    const svg = $('#board'), p = [];
    const b = build(S);
    const m = analysis && analysis.m;
    for (let r = -GRID; r <= GRID; r++) for (let q = -GRID; q <= GRID; q++) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > GRID || S.tiles[KEY(q, r)]) continue;
      const [x, y] = E.cellCenter(q, r);
      p.push(`<polygon class="ghost" data-key="${KEY(q, r)}" data-ghost="1" points="${hexPts(x, y, 0.97)}"/>`);
    }
    b.list.forEach((t, i) => {
      const [x, y] = E.cellCenter(t.q, t.r);
      p.push(`<polygon class="tile${b.inside[i] ? ' in' : ''}" data-key="${KEY(t.q, t.r)}" points="${hexPts(x, y, 0.97)}"/>`);
    });
    // walker paths
    S.walkers.forEach((w, wi) => {
      const pts = w.route.map(k => center(k)).map(([x, y]) => (x * SZ).toFixed(1) + ',' + (y * SZ).toFixed(1));
      if (w.mode === 'loop' && w.route.length > 2) pts.push(pts[0]);
      p.push(`<polyline class="route ${w.type}${wi === drawing ? ' drawing' : ''}" points="${pts.join(' ')}"/>`);
      w.route.forEach(k => { const [x, y] = center(k); p.push(`<circle cx="${(x * SZ).toFixed(1)}" cy="${(y * SZ).toFixed(1)}" r="4" fill="${wi === drawing ? '#FFD23F' : w.type === 'zombie' ? '#A8F0B0' : '#C9D3E0'}" pointer-events="none"/>`); });
    });
    // answer fence: blue = seen at a glance, orange = found by thinking, purple dashed = needs a guess
    const fresh = m && analysis.b.list.length === b.list.length && JSON.stringify(analysis.b.level.cells) === JSON.stringify(b.level.cells);
    const peekSp = gearPeek && b.level.spinners.find(x => x.cell === b.index.get(gearPeek));
    const ironAt = (sp, r) => sp.pattern.map(k => b.board.cells[sp.cell].edges[(k + r) % 6]);
    const peekIron = peekSp ? { answer: new Set(ironAt(peekSp, 0)), start: ironAt(peekSp, peekSp.start) } : null;
    if (b.st) for (const e of b.board.edges) if (b.st[e.i] === ON) {
      const A = b.board.verts[e.a], B = b.board.verts[e.b];
      let cls = 'plain';
      if (fresh && m.unique) cls = m.logicState[e.i] === UNK ? 'guess' : m.edgeRound[e.i] === 1 ? 'r1' : 'later';
      if (b.oldEdges.has(e.i) || b.spinEdges.has(e.i)) cls = 'old';
      if (peekIron && peekIron.answer.has(e.i)) cls = 'plain'; // pointing at the cog: its iron is shown where it starts
      p.push(`<line class="fence ${cls}" x1="${(A.x * SZ).toFixed(1)}" y1="${(A.y * SZ).toFixed(1)}" x2="${(B.x * SZ).toFixed(1)}" y2="${(B.y * SZ).toFixed(1)}"/>`);
    }
    // another answer that also fits (red dashed)
    if (fresh && m.answers > 1) {
      const other = m.sol.solutions.find(s => s.some((v, i) => (v === 1) !== b.inside[i]));
      if (other) {
        const ost = E.edgesFromInside(b.board, other.map(v => v === 1));
        for (const e of b.board.edges) if (ost[e.i] === ON && b.st[e.i] !== ON) {
          const A = b.board.verts[e.a], B = b.board.verts[e.b];
          p.push(`<line class="alt" x1="${(A.x * SZ).toFixed(1)}" y1="${(A.y * SZ).toFixed(1)}" x2="${(B.x * SZ).toFixed(1)}" y2="${(B.y * SZ).toFixed(1)}"/>`);
        }
      }
    }
    // tile contents
    b.list.forEach((t, i) => {
      const [x, y] = E.cellCenter(t.q, t.r), X = x * SZ, Y = y * SZ;
      if (t.bolt) {
        const n = b.level.cells[i].clue;
        p.push(`<g transform="translate(${(X - 13).toFixed(1)} ${(Y - 1).toFixed(1)}) scale(.75)"><path class="boltico" d="${BOLT_PATH}"/></g>`);
        p.push(`<text class="boltnum" x="${(X + 6).toFixed(1)}" y="${(Y + 1).toFixed(1)}">${n == null ? '?' : n}</text>`);
        if (n === 0) p.push(`<line class="zero" x1="${(X - 18).toFixed(1)}" y1="${(Y + 12).toFixed(1)}" x2="${(X + 18).toFixed(1)}" y2="${(Y - 12).toFixed(1)}"/>`);
      }
      if (t.who) {
        const img = t.who === 'zombie' ? ART.zombieFace : ART.robotFace;
        if (img) p.push(`<image href="${img}" x="${(X - 21).toFixed(1)}" y="${(Y - 21).toFixed(1)}" width="42" height="42" pointer-events="none"/>`);
        else p.push(`<text class="boltnum" x="${X.toFixed(1)}" y="${Y.toFixed(1)}">${t.who === 'zombie' ? 'B' : 'R'}</text>`);
      }
    });
    // pointing at a cog: its iron where it starts
    if (peekIron) for (const e of peekIron.start) {
      const E2 = b.board.edges[e], A = b.board.verts[E2.a], B = b.board.verts[E2.b];
      p.push(`<line class="fence old startiron" x1="${(A.x * SZ).toFixed(1)}" y1="${(A.y * SZ).toFixed(1)}" x2="${(B.x * SZ).toFixed(1)}" y2="${(B.y * SZ).toFixed(1)}"/>`);
    }
    // gears: a cog (point at it to see where its iron starts, click it to turn that), and how many taps the player needs
    (S.spin || []).forEach(sp => {
      if (!S.tiles[sp.cell]) return;
      const [x, y] = center(sp.cell), X = x * SZ, Y = y * SZ, on = gearPeek === sp.cell;
      p.push(`<g class="gearhit${on ? ' on' : ''}" data-gear="${sp.cell}" transform="translate(${X.toFixed(1)} ${(Y - 4).toFixed(1)})"><circle r="17" class="gearring"/>${COG(1.25)}</g><text class="boltnum spintaps" x="${X.toFixed(1)}" y="${(Y + 17).toFixed(1)}">${on ? 'start' : '↻' + sp.turns}</text>`);
    });
    S.walkers.forEach(w => {
      const [x, y] = center(w.start), X = x * SZ, Y = y * SZ;
      const img = w.type === 'zombie' ? ART.zombieFace : ART.robotFace;
      p.push(`<circle class="ring" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="22"/>`);
      if (img) p.push(`<image href="${img}" x="${(X - 18).toFixed(1)}" y="${(Y - 18).toFixed(1)}" width="36" height="36" pointer-events="none"/>`);
    });
    // old fence tool: every side of the answer fence can be clicked
    if (tool === 'old' && b.st) for (const e of b.board.edges) if (b.st[e.i] === ON) {
      const A = b.board.verts[e.a], B = b.board.verts[e.b];
      p.push(`<line class="ehit" data-edge="${e.i}" x1="${(A.x * SZ).toFixed(1)}" y1="${(A.y * SZ).toFixed(1)}" x2="${(B.x * SZ).toFixed(1)}" y2="${(B.y * SZ).toFixed(1)}"/>`);
    }
    // ideas
    if (suggestions) for (const s of suggestions.items) {
      const ok = s.noGuess;
      if (!ok && suggestions.kind === 'drop') continue;
      const [x, y] = center(s.key), X = x * SZ, Y = y * SZ;
      p.push(`<polygon class="suggest${suggestions.kind === 'drop' ? ' drop' : ''}" points="${hexPts(x, y, 0.78)}"${ok ? '' : ' stroke-dasharray="5 4" opacity=".7"'}/>`);
      p.push(`<text class="sugtext" x="${X.toFixed(1)}" y="${(Y + 22).toFixed(1)}">${ok ? s.think + ' think' : 'guess'}</text>`);
    }
    svg.setAttribute('viewBox', viewBox());
    svg.innerHTML = p.join('');
  }

  /* ---------- the report panel ---------- */
  // Numbers for all 31 slots, for the comparison table and "feels closest to". Measured once in the background;
  // the slot you are editing is updated from its own check as you go. sig notices a slot that has changed.
  const REF = {};
  const refOf = (n, st, m, tiles) => ({ sig: JSON.stringify(st), n, name: st.name || planName(n), tiles, ok: m.unique, noGuess: m.noGuess, think: m.think, tricks: m.tricks, walkers: m.walkers, rounds: m.rounds });
  function measureRefs() {
    let n = 1;
    const step = () => {
      if (n > PLAN.length) return;
      const st = slots[n], sig = JSON.stringify(st);
      if (!REF[n] || REF[n].sig !== sig) {
        if (isPlaceholder(st)) REF[n] = { sig, n, ph: true };
        else {
          const b = build(st);
          REF[n] = b.valid ? refOf(n, st, LS.measure(b.level, { maxNodes: 2e6, skipWalkers: true }), b.list.length) : { sig, n, name: st.name, tiles: b.list.length, broken: true };
        }
      }
      n++; report(); setTimeout(step, 20);
    };
    setTimeout(step, 300);
  }
  function feelsLike(x) {
    let best = null, bd = 1e9;
    for (const r of Object.values(REF)) {
      if (r.n === slot || r.ph || r.broken || !r.ok) continue;
      const d = 3 * Math.abs(r.think - x.think) + 3 * Math.abs(r.tricks - x.tricks) + Math.abs(r.tiles - x.tiles) / 4 + 2 * Math.abs(r.walkers - x.walkers) + Math.abs(r.rounds - x.rounds) / 6;
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  }
  const status = (kind, title, sub) => `<div class="status ${kind}"><span class="dot">${kind === 'ok' ? '✓' : kind === 'bad' ? '✕' : kind === 'warn' ? '!' : 'i'}</span><div>${title}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  function report() {
    const box = $('#report'), out = [];
    const b = analysis ? analysis.b : build(S), m = analysis && analysis.m;
    out.push('<h3 style="margin-top:0">Check</h3>');
    if (!b.list.length) out.push(status('info', 'Start by adding tiles', 'Pick Tiles and click or drag on the grey grid.'));
    else if (!b.level.actors.some(a => a.type === 'zombie')) out.push(status('info', 'Add a baby zombie', 'Every level needs at least one baby to save.'));
    else if (!b.hasAnswer) out.push(status('info', 'Paint the answer', 'Pick Answer and paint the tiles that should be inside the fence.'));
    else if (!b.valid) out.push(status('bad', 'The answer is not one closed fence', 'The inside tiles must be one connected group with no holes (no outside tiles trapped in the middle).'));
    else if (m) {
      if (!m.searchComplete) out.push(status('warn', 'Too open to check fully', 'Add bolts or characters so there are fewer possible fences.'));
      else if (m.unique) out.push(status('ok', 'Only one answer', 'Your fence is the only one that fits.'));
      else out.push(status('bad', 'More than one answer fits', 'The red dashed line shows another fence that also works. Add a bolt or a character where they differ, or try “Where could a bolt go?”.'));
      if (m.unique) out.push(m.noGuess ? status('ok', 'No guessing needed', 'It can be worked out step by step.')
        : status('bad', 'A player would have to guess', 'The purple dashed fences can’t be worked out by logic. Add a bolt near them.'));
      if (!b.bolts) out.push(status('warn', 'No bolts yet', 'Every level needs at least one bolt.'));
      if (m.walk) out.push(m.walk.ok ? status('ok', 'Walkers work', 'The level can always still be won' + (m.walk.extra > 0 ? `, and walkers cost ${m.walk.extra} extra move${m.walk.extra > 1 ? 's' : ''}.` : '.'))
        : status('bad', 'Walker problem', esc(m.walk.reason)));
      [...new Set(b.spinBad)].forEach(t => out.push(status('warn', t, 'Use the Gear and Old fence tools on it, or the Clear tile tool to take it away.')));
      if (b.lostOld) out.push(status('warn', b.lostOld + ' old fence' + (b.lostOld > 1 ? 's are' : ' is') + ' not on the answer fence', 'They are left out of the level. Put the answer back, or use the Old fence tool again.'));
      if (S.walkers.some(w => w.route.length < 2)) out.push(status('warn', 'A walker path is still being drawn', 'Click the last tile again to finish it.'));
    }
    if (m && m.fences != null) {
      out.push('<h3>Numbers</h3><table class="nums">');
      const row = (a, v) => out.push(`<tr><td>${a}</td><td>${v}</td></tr>`);
      row('Tiles', b.list.length);
      const painted = b.st.reduce((n, v) => n + (v === ON ? 1 : 0), 0); // your answer (the solver may have found another)
      const spunIron = b.st.reduce((n, v, e) => n + (v === ON && b.spinEdges.has(e) ? 1 : 0), 0), extra = [b.oldEdges.size - spunIron ? b.oldEdges.size - spunIron + ' old' : '', spunIron ? spunIron + ' gear iron' : ''].filter(Boolean).join(', ');
      row('Fences in the answer', painted + (extra ? ` <span class="small">(${extra})</span>` : ''));
      row('Moves to win', m.unique ? m.moves + (m.walk && m.walk.extra > 0 ? ` <span class="small">(+${m.walk.extra} for walkers)</span>` : '') : painted);
      if (m.unique) {
        row('Fences known at a glance', m.glanceFences + ' of ' + m.fences);
        row('Thinking rounds', m.rounds);
        row('Stop-and-think moments', m.think);
        row('Tricks', m.tricks ? m.tricks + ' <span class="small">(' + Object.keys(m.usedAll).filter(k => LS.TIER[k] === 'trick').map(k => LS.RULE_SHORT[k]).join(', ') + ')</span>' : 0);
      }
      out.push('</table>');
      if (m.unique) {
        const f = feelsLike({ think: m.think, tricks: m.tricks, tiles: b.list.length, walkers: m.walkers, rounds: m.rounds });
        if (f) out.push(`<div class="feels">Feels closest to: Level ${f.n}, ${esc(slots[f.n].name || planName(f.n))}</div>`);
      }
      out.push('<div class="legend"><span><i style="background:var(--blue)"></i>seen at a glance</span><span><i style="background:var(--orange)"></i>found by thinking</span><span><i style="background:var(--guess)"></i>needs a guess</span><span><i style="background:var(--alt)"></i>another answer</span><span><i style="background:#A2AEB8;outline:2px solid #241A45"></i>old fence or gear iron</span></div>');
    }
    if (S.walkers.length) {
      out.push('<h3>Walkers</h3>');
      S.walkers.forEach((w, i) => out.push(`<div class="walker">${w.type === 'zombie' ? 'Baby' : 'Robot'} · ${w.route.length} tiles <button data-wmode="${i}">${w.mode === 'loop' ? '⟳ loop' : '↔ back and forth'}</button><button data-wstart="${i}" title="Move where it starts along its path">start ▸</button><button data-wdel="${i}">✕</button></div>`));
    }
    out.push('<h3>Ideas</h3><div class="ideas"><button id="ideaAdd">Where could a bolt go?</button><button id="ideaDrop">Which bolts can go?</button><button id="clearAnswer">Clear answer</button></div>');
    if (suggestions) {
      const good = suggestions.items.filter(s => s.noGuess).length;
      out.push(`<div class="small">${suggestions.done < suggestions.total ? `Checking ${suggestions.done} of ${suggestions.total}…` : suggestions.kind === 'add'
        ? `${good} tile${good === 1 ? '' : 's'} would give one answer with no guessing (green, with stop-and-think count).` + (suggestions.items.length > good ? ' Dashed green: one answer, but needs a guess.' : '') + (suggestions.items.length ? '' : ' No single bolt is enough: try adding a robot or baby, or two bolts.')
        : `${good} bolt${good === 1 ? '' : 's'} can be removed and the level still works (red rings).`}</div>`);
    }
    if (shownCode) out.push('<h3>Level code (paste this to Claude)</h3><textarea readonly id="codeBox">' + esc(shownCode) + '</textarea>');
    out.push('<h3>Your 31 levels, for comparison</h3><table id="ref"><tr><th>#</th><th>Level</th><th>Tiles</th><th>Think</th><th>Tricks</th></tr>');
    for (const [n] of PLAN) {
      const r = REF[n], cls = (n === slot ? 'cur' : '') + (r && r.ph ? ' ph' : ''), num = (BOSS.has(n) ? '👑' : '') + n;
      const name = esc((slots[n] && slots[n].name) || planName(n));
      if (!r) out.push(`<tr class="${cls}" data-goto="${n}"><td>${num}</td><td>${name}</td><td colspan="3" class="small">measuring…</td></tr>`);
      else if (r.ph) out.push(`<tr class="${cls}" data-goto="${n}"><td>${num}</td><td>${name}</td><td colspan="3" class="small">not made yet</td></tr>`);
      else if (r.broken) out.push(`<tr class="${cls}" data-goto="${n}"><td>${num}</td><td>${name}</td><td>${r.tiles}</td><td colspan="2" class="small">no closed fence</td></tr>`);
      else out.push(`<tr class="${cls}" data-goto="${n}"><td>${num}</td><td>${name}</td><td>${r.tiles}</td><td>${r.ok ? r.think : '–'}</td><td>${r.ok ? r.tricks || '' : '<span class="small">2+ answers</span>'}${r.ok && !r.noGuess ? ' <span class="small">guess</span>' : ''}</td></tr>`);
    }
    out.push('</table>');
    box.innerHTML = out.join('');
    $('#ideaAdd').onclick = () => runIdeas('add');
    $('#ideaDrop').onclick = () => runIdeas('drop');
    $('#clearAnswer').onclick = () => { snapshot(); for (const k in S.tiles) S.tiles[k].inside = false; changed(); };
    box.querySelectorAll('[data-wmode]').forEach(el => el.onclick = () => {
      const w = S.walkers[+el.dataset.wmode];
      if (w.mode === 'pingpong' && !(w.route.length > 2 && adjacent(w.route[0], w.route[w.route.length - 1]))) { note('A loop needs the last tile next to the first.'); return; }
      snapshot(); w.mode = w.mode === 'loop' ? 'pingpong' : 'loop'; changed();
    });
    box.querySelectorAll('[data-wstart]').forEach(el => el.onclick = () => { const w = S.walkers[+el.dataset.wstart]; snapshot(); w.start = w.route[(w.route.indexOf(w.start) + 1) % w.route.length]; changed(); });
    box.querySelectorAll('[data-goto]').forEach(el => el.onclick = () => { const n = +el.dataset.goto; if (n !== slot) switchSlot(n); });
    box.querySelectorAll('[data-wdel]').forEach(el => el.onclick = () => { snapshot(); S.walkers.splice(+el.dataset.wdel, 1); drawing = -1; changed(); });
  }

  /* ---------- tools, open/save, play, copy ---------- */
  function renderTools() {
    const box = $('#tools');
    box.innerHTML = TOOLS.map((t, i) => `<button data-tool="${t.id}" class="${t.id === tool ? 'sel' : ''}"><span class="ico">${icon(t.id)}</span>${t.label}<span class="k">${(i + 1) % 10}</span></button>`).join('')
      + `<div class="help">${TOOLS.find(t => t.id === tool).help}</div><div class="help small" style="margin-top:8px">Every change saves by itself${fileState === 'none' ? ' in this browser' : ' to the file maker-levels.json in the game’s folder'}, so you never need to press Save. “Save a copy” keeps an extra copy in My levels (in the Open list).</div>`;
    box.querySelectorAll('[data-tool]').forEach(el => el.onclick = () => pickTool(el.dataset.tool));
  }
  function pickTool(id) { if (drawing >= 0) finishDrawing(); tool = id; renderTools(); render(); } // render: the Old fence tool shows its clickable fence sides

  function fromLevel(L) {
    const s = blank(); s.name = L.name;
    const board = E.levelBoard(L.cells, L.fixed, L.spinners);
    const sa = L.actors.filter(a => a.mode === 'static');
    const sol = E.solve(board, { zombies: sa.filter(a => a.type === 'zombie').map(a => a.startCell), robots: sa.filter(a => a.type === 'robot').map(a => a.startCell), fixed: E.fixedEdges(board, L.fixed), limit: 1, maxNodes: 5e6 });
    const inside = sol.count ? sol.solutions[0].map(x => x === 1) : L.cells.map((c, i) => (L.solution || []).includes(i));
    const keys = L.cells.map(c => KEY(c.q, c.r));
    L.cells.forEach((c, i) => { s.tiles[keys[i]] = { q: c.q, r: c.r, who: null, bolt: c.clue != null, inside: !!inside[i] }; });
    for (const a of L.actors) {
      if (a.mode === 'static') s.tiles[keys[a.startCell]].who = a.type;
      else s.walkers.push({ type: a.type, route: a.route.map(i => keys[i]), start: keys[a.startCell], mode: a.mode });
    }
    s.old = (L.fixed || []).map(([c, k]) => keys[c] + ',' + k).concat((L.spinners || []).flatMap(sp => sp.pattern.map(k => keys[sp.cell] + ',' + k))); // a gear's iron is old fences on its sides
    s.spin = (L.spinners || []).map(sp => ({ cell: keys[sp.cell], turns: (6 - sp.start) % 6 || 6 }));
    return s;
  }
  function fillOpen() {
    const sel = $('#openSel'), mine = store.get('mine', {});
    const opts = ['<option value="">Open…</option>', '<optgroup label="Copy a game level into this slot">'];
    LV.forEach((L, i) => opts.push(`<option value="g:${i}">${L.bonus ? 'Bonus' : i + 1}. ${esc(L.name)}</option>`));
    opts.push('</optgroup>');
    if ((LV.tests || []).length) { opts.push('<optgroup label="Draft levels">'); LV.tests.forEach((L, i) => opts.push(`<option value="t:${i}">${esc(L.name)}</option>`)); opts.push('</optgroup>'); }
    const names = Object.keys(mine).sort();
    if (names.length) { opts.push('<optgroup label="Copy one of My levels into this slot">'); names.forEach(n => opts.push(`<option value="m:${esc(n)}">${esc(n)}</option>`)); opts.push('</optgroup><optgroup label="Delete from My levels">'); names.forEach(n => opts.push(`<option value="d:${esc(n)}">✕ ${esc(n)}</option>`)); opts.push('</optgroup>'); }
    sel.innerHTML = opts.join('');
  }
  function load(s) { snapshot(); S = s; drawing = -1; $('#name').value = S.name || ''; changed(); }

  // one level in src/levels.js format; m is its measurement (null = not measured)
  function levelCode(state, n, m) {
    const b = build(state), L = b.level;
    const cells = L.cells.map(c => '[' + c.q + ', ' + c.r + (c.clue != null ? ', ' + c.clue : '') + ']').join(', ');
    const actors = L.actors.map(a => a.mode === 'static' ? `still('${a.id}', '${a.type}', ${a.startCell})` : `walk('${a.id}', '${a.type}', [${a.route.join(', ')}], ${a.startCell}, '${a.mode}')`).join(', ');
    const stats = isPlaceholder(state) ? '  // placeholder: not made yet\n'
      : m && m.unique ? `  // ${b.list.length} tiles, ${m.fences} fences, ${m.moves} moves, ${m.glanceFences} at a glance, ${m.think} stop-and-think, ${m.tricks} tricks${m.noGuess ? '' : ', NEEDS A GUESS'}\n`
      : m ? '  // CHECK FAILED: ' + (m.searchComplete ? 'more than one answer' : 'too open to check') + '\n' : !b.valid ? '  // CHECK FAILED: the answer is not one closed fence\n' : '';
    return `{ // slot ${n}${BOSS.has(n) ? ' (boss)' : n === 31 ? ' (Genius bonus)' : ''}\n  id: 'S${n}', name: ${JSON.stringify(state.name || planName(n))}, difficulty: '',${L.moving ? ' moving: true,' : ''}\n${stats}  teach: '', tips: [],\n  cells: custom([${cells}]),\n  actors: [${actors}],\n${L.fixed.length ? '  fixed: ' + JSON.stringify(L.fixed).replace(/,/g, ', ') + ',\n' : ''}${L.spinners.length ? '  spinners: ' + JSON.stringify(L.spinners).replace(/,/g, ', ') + ',\n' : ''}  rules: null,\n  solution: [${L.solution.join(', ')}],\n},`;
  }
  // every slot at once, measured quickly (big boards may say "too open to check" here but pass in the full check)
  function allCode() {
    return PLAN.map(([n]) => {
      const st = slots[n], b = build(st);
      const m = !isPlaceholder(st) && b.valid ? LS.measure(b.level, { maxNodes: 1e6, skipWalkers: true }) : null;
      return levelCode(st, n, m);
    }).join('\n');
  }

  function wire() {
    slots = store.get('slots', null);
    if (!slots || PLAN.some(([n]) => !slots[n])) { const seeded = seedSlots(); slots = Object.assign(seeded, slots || {}); store.set('slots', slots); }
    S = slots[slot];
    $('#name').value = S.name || '';
    $('#name').oninput = () => { S.name = $('#name').value; saveSlot(); };
    $('#newBtn').onclick = () => { load(placeholder(planName(slot))); note('Slot ' + slot + ' cleared. Undo brings it back.'); };
    $('#copyAllBtn').onclick = async () => {
      note('Checking all 31 levels…');
      await new Promise(r => setTimeout(r, 30));
      shownCode = allCode(); report();
      try { await navigator.clipboard.writeText(shownCode); note('All 31 levels copied. Paste them to Claude.'); }
      catch (e) { const box = $('#codeBox'); box.focus(); box.select(); note('Press Ctrl+C to copy the selected code.'); }
    };
    $('#undoBtn').onclick = () => {
      if (!undoStack.length) return note('Nothing to undo.');
      const u = undoStack.pop();
      if (typeof u === 'object') { slots = JSON.parse(u.all); slot = u.slot; store.set('slot', slot); S = slots[slot]; note('Level order put back.'); setTimeout(measureRefs, 0); }
      else S = JSON.parse(u);
      drawing = -1; $('#name').value = S.name || ''; changed();
    };
    $('#saveBtn').onclick = () => {
      if (!S.name) { S.name = 'My level ' + new Date().toLocaleString(); $('#name').value = S.name; }
      const mine = store.get('mine', {}); mine[S.name] = S; store.set('mine', mine); touch(); fillOpen(); note('Extra copy kept in My levels: ' + S.name);
    };
    $('#openSel').onchange = e => {
      const v = e.target.value; e.target.value = '';
      if (!v) return;
      const [kind, id] = [v.slice(0, 1), v.slice(2)];
      if (kind === 'g') load(fromLevel(LV[+id]));
      else if (kind === 't') load(fromLevel(LV.tests[+id]));
      else if (kind === 'm') load(JSON.parse(JSON.stringify(store.get('mine', {})[id])));
      else if (kind === 'd') ask('Delete “' + id + '” from My levels?', () => { const mine = store.get('mine', {}); delete mine[id]; store.set('mine', mine); touch(); fillOpen(); note('Deleted “' + id + '”.'); });
    };
    $('#playBtn').onclick = () => {
      const b = build(S);
      if (!b.valid) return note('Paint a closed answer fence first.');
      b.level.label = slot === 31 ? 'Genius level' : 'Level ' + slot;
      window.open('Save_the_Baby_Zombies.html#play=' + encodeURIComponent(JSON.stringify(b.level)), '_blank');
    };
    $('#copyBtn').onclick = async () => {
      shownCode = levelCode(S, slot, analysis && analysis.m); report();
      try { await navigator.clipboard.writeText(shownCode); note('Level code copied. Paste it to Claude.'); }
      catch (e) { const box = $('#codeBox'); box.focus(); box.select(); note('Press Ctrl+C to copy the selected code.'); }
    };
    const svg = $('#board');
    const keyAt = (x, y) => { const el = document.elementFromPoint(x, y); const t = el && el.closest && el.closest('[data-key]'); return t ? { k: t.dataset.key, ghost: !!t.dataset.ghost } : null; };
    svg.addEventListener('pointerdown', e => {
      if (peeking) return;
      const gear = e.target.closest && e.target.closest('[data-gear]');
      if (gear) { e.preventDefault(); gearClick(gear.dataset.gear); return; }
      const hit = e.target.closest && e.target.closest('[data-edge]');
      if (hit) { e.preventDefault(); toggleOld(+hit.dataset.edge); return; }
      const h = keyAt(e.clientX, e.clientY); if (!h) return; e.preventDefault(); pressAt(h.k, h.ghost); });
    svg.addEventListener('pointermove', e => {
      const el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest && el.closest('[data-gear]'), k = g ? g.dataset.gear : null;
      if (k !== gearPeek && !(paint != null && (e.buttons & 1))) { gearPeek = k; render(); }
    });
    svg.addEventListener('pointerleave', () => { if (gearPeek) { gearPeek = null; render(); } });
    window.addEventListener('pointermove', e => {
      if (paint == null || !(e.buttons & 1)) return;
      const h = keyAt(e.clientX, e.clientY); if (h) { paintAt(h.k); render(); }
    });
    window.addEventListener('pointerup', () => { if (paint != null) { paint = null; changed(); } });
    // Hold to see before: press and hold the button (or the B key) to see this level as it was in a backup copy
    const bb = $('#beforeBtn');
    bb.addEventListener('pointerdown', e => { e.preventDefault(); peek(true); });
    window.addEventListener('pointerup', () => peek(false));
    window.addEventListener('blur', () => peek(false));
    document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'b') peek(false); });
    $('#beforeSel').onchange = () => { store.set('beforeFile', $('#beforeSel').value); loadBefore($('#beforeSel').value); };
    listBackups();
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey) { if (!e.repeat) peek(true); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('#undoBtn').click(); return; }
      if (e.key === 'Escape') finishDrawing();
      const n = e.key === '0' ? 10 : +e.key; if (n >= 1 && n <= TOOLS.length) pickTool(TOOLS[n - 1].id);
    });
    window.addEventListener('pagehide', () => { if (fileTimer) saveFile(true); });
    renderTools(); fillOpen(); renderSlots(); render(); analyse(); measureRefs();
  }
  // Start: read maker-levels.json if the local server has it, and use whichever is newer, the file or this browser's
  // copy. A browser with nothing saved (new, or wiped) always takes the file.
  async function boot() {
    let file = null;
    if (fileState === 'unknown') {
      try {
        const r = await fetch(FILE + '?t=' + Date.now(), { cache: 'no-store' });
        if (r.ok) { file = await r.json(); fileState = 'ok'; fileBase = file.saved || ''; }
        else fileState = r.status === 404 ? 'ok' : 'none'; // no file yet: the first save makes it
      } catch (e) { fileState = 'none'; } // no answer, or a file that cannot be read: leave it alone
    }
    const fileTime = file && file.slots ? Date.parse(file.saved) || 1 : 0, localTime = store.get('slots', null) ? store.get('saved', 0) : -1;
    const conflict = store.get('conflict', 0); // last time this browser was refused a save: its copy is the older one
    if (conflict) store.set('conflict', 0);
    const useFile = fileTime > 0 && (conflict || fileTime >= localTime);
    if (useFile) { store.set('slots', file.slots); store.set('mine', file.mine || {}); store.set('saved', fileTime); }
    wire();
    if (fileState === 'ok' && !useFile) { fileState = 'pending'; saveFile(); } // this browser has the newer copy, or there is no file yet
    showSaved();
  }
  boot();
})();
