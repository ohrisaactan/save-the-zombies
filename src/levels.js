/* Save the Zombies! — level data.
 * cells: [{q,r,clue|null}] in axial coordinates; actors reference cell indices.
 * actors: {id, type:'zombie'|'robot', startCell, route:[cells], mode:'static'|'pingpong'|'loop'}
 * solution: inside cell indices (debug only, never shown in play). Verified by tools/validate.js.
 * rules: the human-logic rule set the level must be solvable with (null = all named rules).
 */
(function (root, factory) {
  const L = factory();
  if (typeof module === 'object' && module.exports) module.exports = L;
  else root.LEVELS = L;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function hex(R, clues) {
    const out = [];
    for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++)
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= R) out.push({ q, r, clue: null });
    for (const k in clues) out[k].clue = clues[k];
    return out;
  }
  function brick(widths, clues) { // odd rows shifted right by half a hex
    const out = [];
    widths.forEach((w, r) => { for (let col = 0; col < w; col++) out.push({ q: col - (r - (r & 1)) / 2, r, clue: null }); });
    for (const k in clues) out[k].clue = clues[k];
    return out;
  }
  const still = (id, type, cell) => ({ id, type, startCell: cell, route: [cell], mode: 'static' });

  const levels = [
    {
      id: 'L1', name: 'First Rescue', difficulty: 'Beginner',
      teach: 'Babies inside, robots outside',
      tips: [
        'Draw ONE closed electric fence along the hex edges.',
        'Every baby zombie must end up inside it, and every robot outside.',
        'A baby right next to a robot always needs a fence between them. Everything past the board’s edge counts as outside.',
        'Lightning bolts show how many fences a tile needs, and turn grey as you use them. Close the loop using every bolt to power up the fence!',
      ],
      cells: hex(1, { 5: 2 }),
      actors: [still('z1', 'zombie', 3), still('z2', 'zombie', 4), still('z3', 'zombie', 6), still('r1', 'robot', 0), still('r2', 'robot', 1), still('r3', 'robot', 2)],
      rules: ['known', 'spread', 'side', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'],
      solution: [3, 4, 6],
    },
    {
      id: 'L2', name: 'Zero Power', difficulty: 'Beginner',
      teach: 'Zero clues, X marks and corners',
      tips: [
        'A crossed-out bolt means ZERO: none of its edges can carry a fence.',
        'Switch to X mode (or right-click / long-press) to mark edges that can’t be fences. X marks are free.',
        'At every corner, either 0 or 2 fences meet. No dead ends, no branches.',
        'When a tile has all the fences it needs, the rest of its edges are X.',
      ],
      cells: hex(2, { 3: 0, 16: 0, 4: 3, 5: 1, 10: 1 }),
      actors: [still('z1', 'zombie', 18), still('r1', 'robot', 14)],
      rules: ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'],
      solution: [1, 2, 5, 6, 9, 10, 11, 15, 18],
    },
    {
      id: 'L3', name: 'Power Grid', difficulty: 'Easy',
      teach: 'Combine patterns',
      tips: [
        'A fence between two tiles counts for BOTH of them.',
        'A 1 next to a 1 or a 2 never shares their edge: each end of that fence would need another fence on one of the two tiles.',
        'A zero can be inside the fence too: it only means no fences touch it.',
        'Don’t close the loop early! A closed loop that misses a clue can’t be the answer.',
      ],
      cells: brick([4, 3, 4, 3, 4, 3, 4], { 15: 2, 19: 1, 22: 0, 9: 0, 0: 0, 6: 3, 8: 1, 20: 5 }),
      actors: [still('z1', 'zombie', 13), still('r1', 'robot', 14)],
      rules: ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead', 'pair1', 'loop'],
      solution: [5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 20],
    },
    {
      id: 'L4', name: 'Patrol Panic', difficulty: 'Experimental', moving: true,
      teach: 'Wanderers and patrols',
      tips: [
        'Some characters walk along dotted paths. Nobody can cross a fence.',
        'Their moving positions give no clues: solve the fence from the numbers and the sitting characters first.',
        'Then time it: wait for the robot to step out, close the gap behind it, and guide the wandering baby in.',
        'Trapped someone on the wrong side? Remove a fence (or Undo) and try again. Nothing is lost.',
      ],
      cells: hex(2, { 0: 1, 3: 2, 6: 1, 5: 1, 13: 1, 17: 2 }),
      actors: [
        still('z1', 'zombie', 12), still('r1', 'robot', 1),
        { id: 'zw', type: 'zombie', startCell: 7, route: [7, 8], mode: 'pingpong' },
        { id: 'rp', type: 'robot', startCell: 11, route: [10, 11, 15], mode: 'loop' },
      ],
      rules: null,
      solution: [4, 8, 11, 12, 13, 14, 15, 16, 17, 18],
    },
  ];

  // Bonus "Insane" level: the GDD section 07 board (radius 4, 61 cells). Shown once every other level is complete
  // (or with "Unlock all levels"). The GDD notes it is guess-heavy, so it is labelled honestly.
  const fixtureClues = [-1, 3, -1, -1, -1, 2, -1, 3, 3, 3, 4, -1, -1, -1, -1, -1, 1, 3, -1, 1, -1, 4, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 3, -1, 2, 2, -1, 2, 3, 4, 3, 5, 3, -1, -1, -1, -1, -1, -1, 1, -1, -1, -1, -1, -1, -1, -1, 0];
  const fixtureCells = hex(4, {});
  fixtureCells.forEach((c, i) => { c.clue = fixtureClues[i] < 0 ? null : fixtureClues[i]; });
  levels.push({
    id: 'X61', name: 'Brainstein\u2019s Lair', difficulty: 'Insane', bonus: true,
    teach: '61 tiles, everything at once',
    tips: [
      'Bonus board: 61 tiles, 22 energy tiles, 4 babies and 4 robots. Everything you have learned, all at once.',
      'This one is brutal: long chains of reasoning, and you may need some trial and error. Undo is your friend.',
      'Hints still work, but here they sometimes have to reveal an answer instead of a deduction.',
    ],
    cells: fixtureCells,
    actors: [11, 18, 22, 39].map((c, i) => still('z' + i, 'zombie', c)).concat([14, 32, 53, 56].map((c, i) => still('r' + i, 'robot', c))),
    rules: null,
    solution: null,
  });
  return levels;
});
