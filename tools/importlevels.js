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
const WORDS = {
  "Fence Them In": { say: "Robot! Catch that baby zombie! Mwahaha!",
    tips: [], focus: ["robot"] },
  "Robot Next Door": { say: "My robot lives right next door! Mwahaha!",
    tips: ["Robots must stay outside the fence. Put a fence between the baby and the robot."], focus: ["robot"] },
  "Power Up": { say: "I’ll lock you in my lab, little zombie! Mwahaha!",
    tips: ["The number of bolts shows how many fences a tile needs. Use them all!"], focus: ["5"] },
  "Double Bolt": { say: "Two bolts won’t save you! Mwahaha!",
    tips: ["Start with the 5: it needs a fence on every side but one.","Two tiles on the same side of the fence never have a fence between them."], focus: ["5"] },
  "Side by Side": { say: "Side by side, you’re both mine! Mwahaha!",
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
    tips: ["One fence has to reach around both babies."], focus: ["4"] },
  "In or Out?": { say: "In or out, I’ll catch you! Mwahaha!",
    tips: ["Work out which tiles must be inside, then fence around them."], focus: ["inside"] },
  "High Fives": { say: "High five, robots! Mwahaha!",
    tips: ["A 5 has only one side without a fence."], focus: ["5"] },
  "Inside Job": { say: "Two zeros! Not one spark for you! Mwahaha!",
    tips: ["A crossed-out bolt has no fence on any side. Mark them with an X first."], focus: ["zero"] },
  "Zero Power": { say: "You’ve got nowhere to hide this time! Mwahaha!",
    tips: ["Flip the switch at the bottom to X to mark sides where no fence can go, like around a zero."], focus: ["zero"] },
  "First Steps": { say: "A walking one! What an easy catch! Mwahaha!",
    tips: ["The baby takes one step every time you place or remove a fence.","Close the last gap once the baby is inside."], focus: [] },
  "Best Guess": { say: "Guess all you like! Mwahaha!",
    tips: ["Stuck? Try one way. If it goes wrong, undo and try the other.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Round and Round": { say: "Round and round it goes! Mwahaha!",
    tips: ["Close the last gap when the baby is inside."], focus: [] },
  "Little Wanderer": { say: "Wander off, little one, right to my robot! Mwahaha!",
    tips: ["Close the last gap when the baby is inside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Power Grid": { say: "My power grid is switched on! Mwahaha!",
    tips: ["Start from the 5 and the zeros, then follow the fence around.","Leave the gap on the baby’s path until it walks inside."], focus: ["5","zero"] },
  "Robot on Patrol": { say: "My patrol bot never sleeps! Mwahaha!",
    tips: ["Patrol robots walk too. Close the last gap when the robot is outside."], focus: [] },
  "Nap Time": { say: "Nap time is over! Mwahaha!",
    tips: ["Get the baby in first, then shut the robot out."], focus: [] },
  "Back and Forth": { say: "Back and forth, back and forth! Mwahaha!",
    tips: ["Close the last gap when the robot is outside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Think Twice": { say: "Think twice, little zombie! Mwahaha!",
    tips: ["Stuck? Try one way. If it goes wrong, undo and try the other."], focus: [] },
  "Crowded Street": { say: "The street is full of my robots! Mwahaha!",
    tips: ["Leave the gaps on the walkers’ paths until last. Close each when its walker is on the right side."], focus: [] },
  "Brain Teaser": { say: "My brain is bigger than yours! Mwahaha!",
    tips: ["Stuck? Try one way. If it goes wrong, undo and try the other."], focus: [] },
  "Busy Lab": { say: "Welcome to my busy lab! Mwahaha!",
    tips: ["Solve the fence from the bolts first, then time the walkers."], focus: [] },
  "Patrol Panic": { say: "Panic! My patrols are everywhere! Mwahaha!",
    tips: ["Close the last gap when the baby is in and the robot is out.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Robot Parade": { say: "Robots, march! Find those zombies! Mwahaha!",
    tips: ["Close each robot’s gap when it is outside.","Need more time? Add a spare fence, then take it off: everyone walks two more steps."], focus: [] },
  "Rush Hour": { say: "Everybody out! Catch them ALL! Mwahaha!",
    tips: ["Leave the gaps on the walkers’ paths until last, then close them one by one."], focus: [] },
  "Brainstein’s Lair": { say: "You found my lair? You’ll never escape! Mwahaha!",
    tips: ["Solve the fence from the bolts first. Good luck!"], focus: [] },
};
// How well the designer already knows each level, so play-test numbers can be read fairly:
// played = in the game before the 31-level set (played many times), made = designed by them in the Level Maker
// (they know the answer), anything else = new to them (made by Claude), a true first look.
const PLAYED = ['Fence Them In', 'Power Up', 'No Power Here', 'Zero Power', 'Little Wanderer', 'Power Grid', 'Robot Parade', 'Patrol Panic', 'Rush Hour', 'Brainstein’s Lair'];
const MADE = ['Robot Next Door', 'Double Bolt', 'Side by Side', 'Zero Zone', 'Zero to Five', 'Corner Path', 'Mind the Corners', 'First Rescue', 'First Steps', 'Best Guess', 'Round and Round'];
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
  const clues = list.map((t, i) => (t.bolt ? board.cells[i].edges.filter(e => st[e] === E.ON).length : null));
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
  // does it need a guess? (the checker allows that only on levels marked guess or bonus)
  const sa = list.map((t, i) => ({ t, i })).filter(x => x.t.who);
  const hs = E.humanSolve(E.buildBoard(list.map((t, i) => ({ q: t.q, r: t.r, clue: clues[i] }))), { zombies: sa.filter(x => x.t.who === 'zombie').map(x => x.i), robots: sa.filter(x => x.t.who === 'robot').map(x => x.i), rules: null });
  const name = state.name || 'Level ' + n, words = WORDS[name] || { say: '', tips: [], focus: [] };
  return {
    n, name, guess: !hs.solved,
    code: `    { // ${n}${n % 10 === 0 ? ' (boss)' : ''}\n` +
      `      id: 'S${String(n).padStart(2, '0')}', name: ${JSON.stringify(name)}, difficulty: '${CHAPTER(n)}',` +
      (TUTORIAL.has(n) ? ' tutorial: true,' : '') + (nw ? ' moving: true,' : '') + (n === 31 ? ' bonus: true,' : !hs.solved ? ' guess: true,' : '') + '\n' +
      `      seen: '${seenOf(name)}', taunt: ${JSON.stringify(words.say)},\n      tips: ${JSON.stringify(words.tips)}, focus: ${JSON.stringify(words.focus)},\n` +
      `      cells: custom([${list.map((t, i) => '[' + t.q + ', ' + t.r + (clues[i] != null ? ', ' + clues[i] : '') + ']').join(', ')}]),\n` +
      `      actors: [${actors.join(', ')}],\n` +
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
