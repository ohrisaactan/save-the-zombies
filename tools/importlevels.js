// Puts the Level Maker's levels into the game: reads maker-levels.json (all 31 slots, in order) and writes src/levels.js.
// Run it again after changing levels in the maker:  node tools/importlevels.js   then   node tools/build.js
// Tips, hint focus and Dr. Brainstein's lines are looked up by level name below, so they follow a level when it moves slot.
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js');
const root = path.join(__dirname, '..');
const src = JSON.parse(fs.readFileSync(path.join(root, 'maker-levels.json'), 'utf8'));

// name -> Dr. Brainstein's line at the start (say), the tips shown when stuck (the most important first; "Next tip"
// shows the others), and what the Hint button shows first (focus, in order): robot = the fence between a baby and a
// robot, zero = an X beside a zero, 5/4/... = a fence of a tile with that many bolts, shared = a fence between two bolt
// tiles, outside = a fence of a bolt tile outside the fence, corner = a fence a corner rule decides, inside = a fence
// from working out which tiles are inside. Walker levels need no focus: their hints already save the timing for last.
// name -> the most moves that still earn the moves star (set 2026-12-12 with the designer): levels 1-3 by hand;
// levels with play data from their current version: the middle (median) player's moves + 10%, rounded up; levels
// changed since testing: fewest moves to win + 10%, plus the extra their tested neighbours in the chapter get (at
// least 2). A level missing here uses the old rule in src/game.js (G.par). tools/validate.js fails a number below
// the fewest moves to win, so re-check these after changing a level in the Level Maker.
// 2026-12-21: all doubled, with the time star, after the first itch.io players (Dec 19-20): only 41% of first tries
// earned the moves star. Now about 71% of brand-new players and 91% of earlier testers get 3 stars first time.
const STAR_MOVES = {
  "Fence Them In": 16, "Robot Next Door": 24, "Power Up": 28, "Double Bolt": 36, "Side by Side": 40,
  "Zero Zone": 14, "Zero to Five": 32, "No Power Here": 28, "Corner Path": 36, "Mind the Corners": 66,
  "First Rescue": 56, "In or Out?": 38, "High Fives": 56, "Inside Job": 46, "Zero Power": 58,
  "First Steps": 50, "Wait for It": 38, "Round and Round": 50, "Little Wanderer": 54, "Power Grid": 70,
  "Robot on Patrol": 28, "Nap Time": 32, "Back and Forth": 42, "Think Twice": 46, "Crowded Street": 60,
  "Brain Teaser": 32, "Busy Lab": 64, "Patrol Panic": 74, "Robot Parade": 64, "Rush Hour": 78,
  "Brainstein’s Lair": 592,
};

// name -> the time star in seconds (set 2026-12-12 with the designer): twice the middle (median) player's time on
// the level's current version, rounded up to 5 s, at least 15 s; levels changed since testing: their fewest moves x the
// seconds per move of their tested chapter neighbours' middle player, doubled. A level missing here uses the old rule.
// 2026-12-21: all doubled after the first itch.io players, with the moves change above.
const STAR_TIME = {
  "Fence Them In": 30, "Robot Next Door": 30, "Power Up": 30, "Double Bolt": 30, "Side by Side": 50,
  "Zero Zone": 30, "Zero to Five": 30, "No Power Here": 30, "Corner Path": 40, "Mind the Corners": 100,
  "First Rescue": 80, "In or Out?": 30, "High Fives": 140, "Inside Job": 80, "Zero Power": 100,
  "First Steps": 110, "Wait for It": 80, "Round and Round": 110, "Little Wanderer": 120, "Power Grid": 160,
  "Robot on Patrol": 60, "Nap Time": 70, "Back and Forth": 90, "Think Twice": 110, "Crowded Street": 140,
  "Brain Teaser": 80, "Busy Lab": 160, "Patrol Panic": 180, "Robot Parade": 160, "Rush Hour": 240,
  "Brainstein’s Lair": 1790,
};
// name -> hints a player may use and still get the hint star (the designer's picks, 2026-12-12); every other level 0.
// The game asks before the hint that would lose the star.
const STAR_HINTS = { "Fence Them In": 1, "Mind the Corners": 1, "Power Grid": 1, "Rush Hour": 1, "Brainstein’s Lair": 5 };

const WORDS = {
  // optional  time: <seconds>  sets the level's star time by hand when it is not in STAR_TIME above; without
  // either the game uses a generous default, see G.par in src/game.js
  "Fence Them In": { say: "Robot! Catch that baby zombie! Mwahaha!",
    tips: [], focus: ["robot"] },
  "Robot Next Door": { say: "My robot lives right next door! Mwahaha!",
    tips: ["Every bolt needs a fence touching it. Use up both bolts!","Robots must stay outside the fence. Put a fence between the baby and the robot."], focus: ["robot"] },
  "Power Up": { say: "I’ll lock you in my lab, little zombie! Mwahaha!",
    tips: ["The number of bolts shows how many fences a tile needs. Use them all!"], focus: ["5"] },
  "Double Bolt": { say: "Two bolts won’t save you! Mwahaha!",
    tips: ["Start with the 5: it needs a fence on every side but one.","Two tiles on the same side of the fence never have a fence between them."], focus: ["5"] },
  "Side by Side": { say: "Side by side, you can’t hide! Mwahaha!",
    tips: ["A bolt tile can be outside the fence too. Its fences still count."], focus: ["outside"] },
  "Zero Zone": { say: "No power for you here! Mwahaha!",
    tips: ["No fence can touch a crossed-out bolt. Mark its sides with an X."], focus: ["zero"] },
  "Zero to Five": { say: "From zero to five, I’ll get you! Mwahaha!",
    tips: ["A 5 needs fences on five of its six sides.","No fence can touch a crossed-out bolt."], focus: ["5","zero"] },
  "No Power Here": { say: "Two of them? Grab them both! Mwahaha!",
    tips: ["No fence can touch a crossed-out bolt.","One fence goes around both babies."], focus: ["zero"] },
  "Corner Path": { say: "Round the corner, robot! Mwahaha!",
    tips: ["Fences never stop or split at a corner."], focus: ["corner"] },
  "Mind the Corners": { say: "Three robots on guard! You’ll never get past! Mwahaha!",
    tips: ["Fences never stop or split at a corner."], focus: ["corner"] },
  "First Rescue": { say: "Two babies, far apart? I’ll grab one for sure! Mwahaha!",
    tips: ["Iron fences are already built. Join your fence to them and reach around both babies.","One fence has to reach around both babies."], focus: ["3"] },
  "In or Out?": { say: "In or out, I’ll catch you! Mwahaha!",
    tips: ["Work out which tiles must be inside, then fence around them."], focus: ["inside"] },
  "High Fives": { say: "High five, robots! Mwahaha!",
    tips: ["A 5 has only one side without a fence."], focus: ["5"] },
  "Inside Job": { say: "Zero means zero! Not one spark for you! Mwahaha!",
    tips: ["A crossed-out bolt has no fence on any side. Mark its sides with an X first."], focus: ["zero"] },
  "Zero Power": { say: "You’ve got nowhere to hide this time! Mwahaha!",
    tips: ["Flip the switch at the bottom to X to mark sides where no fence can go, like around a zero.","Stuck? Try one way. If it goes wrong, undo and try the other."], focus: ["zero"] },
  "First Steps": { say: "A walking one! What an easy catch! Mwahaha!",
    tips: ["The baby takes one step every time you place or remove a fence.","Close the last gap once the baby is inside."], focus: [] },
  "Wait for It": { say: "Wait all you like! My robot is waiting too! Mwahaha!",
    tips: ["Close the last gap when the baby is inside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Round and Round": { say: "Round and round it goes! Mwahaha!",
    tips: ["Close the last gap when the baby is inside."], focus: [] },
  "Little Wanderer": { say: "Wander off, little one, right to my robot! Mwahaha!",
    tips: ["Close the last gap when the baby is inside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Power Grid": { say: "My power grid is switched on! Mwahaha!",
    tips: ["Start from the 5 and the zeros, then follow the fence around.","Leave the gap on the baby’s path until it walks inside.","Stuck? Try one way. If it goes wrong, undo and try the other."], focus: ["5","zero"] },
  "Robot on Patrol": { say: "My patrol bot never sleeps! Mwahaha!",
    tips: ["Patrol robots walk too. Close the last gap when the robot is outside."], focus: [] },
  "Nap Time": { say: "Nap time is over! Mwahaha!",
    tips: ["Get the baby in first, then shut the robot out."], focus: [] },
  "Back and Forth": { say: "Back and forth, back and forth! Mwahaha!",
    tips: ["Close the last gap when the robot is outside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Think Twice": { say: "Think twice, little zombie! Mwahaha!",
    tips: ["Solve the fence from the bolts first.","Close the last gap when the robot is outside."], focus: [] },
  "Crowded Street": { say: "The street is full of my robots! Mwahaha!",
    tips: ["Leave the gaps on the walkers’ paths until last. Close each when its walker is on the right side."], focus: [] },
  "Brain Teaser": { say: "My gears will turn your head! Mwahaha!",
    tips: ["Tap the gear to turn its iron. Turn it until the iron joins your fence.","Turning the gear is a move too: the walkers take a step.","Iron that turns onto your fence knocks it off."], focus: ["spin"] },
  "Busy Lab": { say: "Welcome to my busy lab! Mwahaha!",
    tips: ["Iron fences use no bolts, so they can touch a crossed-out bolt.","Solve the fence from the bolts first, then time the walkers."], focus: [] },
  "Patrol Panic": { say: "Panic! My patrol bot is on the loose! Mwahaha!",
    tips: ["Close the last gap when the baby is in and the robot is out.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Robot Parade": { say: "Robots, march! Find that zombie! Mwahaha!",
    tips: ["Close each robot’s gap when it is outside.","Stuck? Try one way. If it goes wrong, undo and try the other.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Rush Hour": { say: "Everybody out! Catch them ALL! Mwahaha!",
    tips: ["Leave the gaps on the walkers’ paths until last, then close them one by one."], focus: [] },
  "Brainstein’s Lair": { say: "You found my lair? You’ll never escape! Mwahaha!",
    tips: ["Solve the fence from the bolts first. Good luck!"], focus: [] },
};
// How well the designer already knows each level, so play-test numbers can be read fairly:
// played = in the game before the 31-level set (played many times), made = designed by them in the Level Maker
// (they know the answer), anything else = new to them (made by Claude), a true first look.
const PLAYED = ['Fence Them In', 'Power Up', 'No Power Here', 'Zero Power', 'Little Wanderer', 'Power Grid', 'Robot Parade', 'Patrol Panic', 'Rush Hour', 'Brainstein’s Lair'];
const MADE = ['Robot Next Door', 'Double Bolt', 'Side by Side', 'Zero Zone', 'Zero to Five', 'Corner Path', 'Mind the Corners', 'First Rescue', 'First Steps', 'Wait for It', 'Round and Round'];
const seenOf = name => (PLAYED.includes(name) ? 'played' : MADE.includes(name) ? 'made' : 'new');
const TUTORIAL = new Set([1, 2, 3]); // the first levels get the free helping hand when stuck
const CHAPTER = n => (n === 31 ? 'Genius' : n <= 10 ? 'Chapter 1' : n <= 20 ? 'Chapter 2' : 'Chapter 3');

// the same conversion the Level Maker uses (src/maker.js build): tiles in rows, babies inside, robots outside
function toLevel(state, n) {
  const KEY = (q, r) => q + ',' + r;
  const list = Object.values(state.tiles).sort((a, b) => a.r - b.r || a.q - b.q);
  const index = new Map(list.map((t, i) => [KEY(t.q, t.r), i]));
  const board = E.buildBoard(list.map(t => ({ q: t.q, r: t.r, clue: null })));
  const inside = list.map(t => (t.who === 'zombie' ? true : t.who === 'robot' ? false : !!t.inside));
  const st = E.edgesFromInside(board, inside);
  const actors = []; let nz = 0, nr = 0, nw = 0;
  list.forEach((t, i) => {
    if (t.who === 'zombie') actors.push(`still('z${++nz}', 'zombie', ${i})`);
    if (t.who === 'robot') actors.push(`still('r${++nr}', 'robot', ${i})`);
  });
  for (const w of state.walkers || []) {
    const route = w.route.map(k => index.get(k));
    if (route.length < 2 || route.some(x => x == null)) continue;
    const start = index.has(w.start) && route.includes(index.get(w.start)) ? index.get(w.start) : route[0];
    actors.push(`walk('${w.type === 'zombie' ? 'zw' : 'rw'}${++nw}', '${w.type}', [${route.join(', ')}], ${start}, '${w.mode}')`);
  }
  const solution = inside.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
  // old fences: "q,r,side" in the maker, [cell, side] in the game. Only fences of the answer can be old.
  const oldEdges = [];
  for (const key of state.old || []) {
    const [q, r, k] = key.split(',').map(Number);
    let c = index.get(KEY(q, r)), side = k;
    if (c == null) { c = index.get(KEY(q + E.DIRS[k][0], r + E.DIRS[k][1])); side = (k + 3) % 6; }
    if (c == null || st[board.cells[c].edges[side]] !== E.ON) { console.log('level ' + n + ': old fence ' + key + ' is not on the fence, left out'); continue; }
    const e = board.cells[c].edges[side];
    if (!oldEdges.some(x => x.e === e)) oldEdges.push({ e, c, side });
  }
  // gears: {cell: "q,r", turns} in the maker. The old fences on a gear tile's sides are its iron, which the gear turns;
  // the player builds the tile's other sides. In the game {cell, pattern, start}: pattern is the sides with iron in
  // the answer (turn 0) and it starts turned back by the taps it needs.
  const spinners = [], spinEdges = new Set();
  for (const sp of state.spin || []) {
    const c = index.get(sp.cell);
    if (c == null) { console.log('level ' + n + ': gear ' + sp.cell + ' is not on a tile, left out'); continue; }
    const pattern = [0, 1, 2, 3, 4, 5].filter(k => oldEdges.some(x => x.e === board.cells[c].edges[k]));
    if (!pattern.length) { console.log('level ' + n + ': gear ' + sp.cell + ' has no old fence on its sides to turn, left out'); continue; }
    spinners.push({ cell: c, pattern, start: (6 - (sp.turns || 1) % 6) % 6 });
    pattern.forEach(k => spinEdges.add(board.cells[c].edges[k]));
  }
  const fixed = oldEdges.filter(x => !spinEdges.has(x.e)).map(x => [x.c, x.side]);
  // a bolt tile's number: the fences of the answer around it that the player builds (old fences use no bolts)
  const oldSet = new Set(E.fixedEdges(board, fixed));
  const clues = list.map((t, i) => (t.bolt ? board.cells[i].edges.filter(e => st[e] === E.ON && !oldSet.has(e) && !spinEdges.has(e)).length : null));
  // does it need a guess? (the checker allows that only on levels marked guess or bonus)
  const sa = list.map((t, i) => ({ t, i })).filter(x => x.t.who);
  const hs = E.humanSolve(E.levelBoard(list.map((t, i) => ({ q: t.q, r: t.r, clue: clues[i] })), fixed, spinners), { zombies: sa.filter(x => x.t.who === 'zombie').map(x => x.i), robots: sa.filter(x => x.t.who === 'robot').map(x => x.i), rules: null, initial: E.startState(board, fixed), walkers: (state.walkers || []).map(w => ({ type: w.type, route: w.route.map(k => index.get(k)) })).filter(w => w.route.length > 1 && w.route.every(x => x != null)) });
  const name = state.name || 'Level ' + n, words = WORDS[name] || { say: '', tips: [], focus: [] };
  return {
    n, name, guess: !hs.solved,
    code: `    { // ${n}${n % 10 === 0 ? ' (boss)' : ''}\n` +
      `      id: 'S${String(n).padStart(2, '0')}', name: ${JSON.stringify(name)}, difficulty: '${CHAPTER(n)}',` +
      (TUTORIAL.has(n) ? ' tutorial: true,' : '') + (nw ? ' moving: true,' : '') + (n === 31 ? ' bonus: true,' : !hs.solved ? ' guess: true,' : '') + '\n' +
      `      seen: '${seenOf(name)}', taunt: ${JSON.stringify(words.say)},${(STAR_TIME[name] || words.time) ? ' time: ' + (STAR_TIME[name] || words.time) + ',' : ''}${STAR_HINTS[name] ? ' starHints: ' + STAR_HINTS[name] + ',' : ''}${STAR_MOVES[name] ? ' starMoves: ' + STAR_MOVES[name] + ',' : ''}\n      tips: ${JSON.stringify(words.tips)}, focus: ${JSON.stringify(words.focus)},\n` +
      `      cells: custom([${list.map((t, i) => '[' + t.q + ', ' + t.r + (clues[i] != null ? ', ' + clues[i] : '') + ']').join(', ')}]),\n` +
      `      actors: [${actors.join(', ')}],\n` +
      (fixed.length ? `      fixed: ${JSON.stringify(fixed).replace(/,/g, ', ')},\n` : '') +
      (spinners.length ? `      spinners: [${spinners.map(x => `{ cell: ${x.cell}, pattern: [${x.pattern.join(', ')}], start: ${x.start} }`).join(', ')}],\n` : '') +
      `      rules: null,\n` +
      `      solution: [${solution.join(', ')}],\n    },`,
  };
}

const slots = Object.keys(src.slots).map(Number).sort((a, b) => a - b);
const made = slots.filter(n => Object.keys(src.slots[n].tiles).length > 1);
if (made.length !== slots.length) { console.error('Not every slot is made yet: ' + slots.filter(n => !made.includes(n)).join(', ')); process.exit(1); }
const levels = slots.map(n => toLevel(src.slots[n], n));
const missing = levels.filter(l => !WORDS[l.name]).map(l => l.n + '. ' + l.name);

const out = `/* Save the Baby Zombies! — level data.
 * GENERATED by tools/importlevels.js from maker-levels.json (the Level Maker) on ${new Date().toISOString().slice(0, 10)}.
 * Change levels in Level_Maker.html, then run  node tools/importlevels.js  and  node tools/build.js.
 * cells: [{q,r,clue|null}] in axial coordinates; actors reference cell indices.
 * actors: {id, type:'zombie'|'robot', startCell, route:[cells], mode:'static'|'pingpong'|'loop'}
 * Walking is turn-based: walkers take one turn for every fence the player places or removes (see Engine.moverNext).
 * solution: inside cell indices (debug only, never shown in play). Verified by tools/validate.js.
 * fixed: old fences [[cell, side]] (side 0 upper-right ... 5 upper-left): built when the level starts, never removed.
 *   Old fences have no power: a bolt tile's number counts only the fences the player builds (see Engine.levelBoard).
 * spinners: gears [{cell, pattern, start}]: iron on the tile's sides in pattern at turn 0 (the answer's turn); a tap
 *   turns the iron 60° clockwise (turn + 1), and it starts at turn start. The player builds the tile's other sides;
 *   iron that turns onto a fence knocks it off. Iron never counts for a bolt.
 * guess: the designer meant this level to need one trial-and-error step. bonus: shown once every other level is done.
 */
(function (root, factory) {
  const L = factory();
  if (typeof module === 'object' && module.exports) module.exports = L;
  else root.LEVELS = L;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const still = (id, type, cell) => ({ id, type, startCell: cell, route: [cell], mode: 'static' });
  const custom = list => list.map(([q, r, clue]) => ({ q, r, clue: clue == null ? null : clue }));
  const walk = (id, type, route, startCell, mode) => ({ id, type, startCell, route, mode });

  const levels = [
${levels.map(l => l.code).join('\n')}
  ];
  // Draft levels, playable on their own at Save_the_Baby_Zombies.html#test. Empty: levels are made in Level_Maker.html.
  levels.tests = [];
  return levels;
});
`;
fs.writeFileSync(path.join(root, 'src', 'levels.js'), out);
console.log('wrote src/levels.js: ' + levels.length + ' levels' + (levels.filter(l => l.guess).length ? ', guess levels: ' + levels.filter(l => l.guess).map(l => l.n).join(', ') : ''));
if (missing.length) console.log('no tip or taunt written yet for: ' + missing.join('; '));
const noStar = levels.filter(l => !STAR_MOVES[l.name]).map(l => l.n + '. ' + l.name);
if (noStar.length) console.log('no star moves set (the game uses the old rule) for: ' + noStar.join('; '));
