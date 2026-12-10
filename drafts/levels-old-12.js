/* Save the Baby Zombies! — level data.
 * cells: [{q,r,clue|null}] in axial coordinates; actors reference cell indices.
 * actors: {id, type:'zombie'|'robot', startCell, route:[cells], mode:'static'|'pingpong'|'loop'}
 * Walking is turn-based: walkers take one turn for every fence the player places or removes (see Engine.moverNext).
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
  const custom = list => list.map(([q, r, clue]) => ({ q, r, clue: clue == null ? null : clue }));
  const walk = (id, type, route, startCell, mode) => ({ id, type, startCell, route, mode });
  const TUTORIAL_RULES = ['known', 'spread', 'side', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'];

  const levels = [
    {
      id: 'T1', name: 'Fence Them In', difficulty: 'Tutorial', tutorial: true,
      teach: 'Draw a closed fence',
      tips: [],
      cells: custom([[-1, 0, 1], [0, 0], [1, 0]]),
      actors: [still('z1', 'zombie', 1), still('r1', 'robot', 2)],
      rules: TUTORIAL_RULES,
      solution: [1],
    },
    {
      id: 'T3', name: 'Power Up', difficulty: 'Tutorial', tutorial: true,
      teach: 'Energy tiles inside the fence',
      tips: ['The number of bolts shows how many fences a tile needs. Use them all!'],
      cells: custom([[-1, 0, 1], [0, 0], [1, 0, 5], [0, 1]]),
      actors: [still('z1', 'zombie', 1), still('r1', 'robot', 3)],
      rules: TUTORIAL_RULES,
      solution: [1, 2],
    },
    {
      id: 'L2', name: 'Zero Power', difficulty: 'Beginner',
      teach: 'Zero clues, X marks and corners',
      tips: ['Hold an edge to mark an X where no fence can go.'],
      cells: hex(2, { 3: 0, 16: 0, 4: 3, 5: 1, 10: 1 }),
      actors: [still('z1', 'zombie', 18), still('r1', 'robot', 14)],
      rules: ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'],
      solution: [1, 2, 5, 6, 9, 10, 11, 15, 18],
    },
    {
      id: 'L3', name: 'Power Grid', difficulty: 'Easy',
      teach: 'Combine patterns',
      tips: ['A fence between two tiles counts for both.'],
      cells: brick([4, 3, 4, 3, 4, 3, 4], { 15: 2, 19: 1, 22: 0, 9: 0, 0: 0, 6: 3, 8: 1, 20: 5 }),
      actors: [still('z1', 'zombie', 13), still('r1', 'robot', 14)],
      rules: ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead', 'pair1', 'loop'],
      solution: [5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 20],
    },
    {
      id: 'M1', name: 'Little Wanderer', difficulty: 'Easy', moving: true,
      teach: 'A wandering baby',
      tips: ['Close the last gap when the baby is inside.'],
      cells: brick([3, 4, 3, 4, 3], { 10: 0, 3: 2, 4: 2, 12: 1 }),
      actors: [still('z1', 'zombie', 6), still('r1', 'robot', 0), walk('zw', 'zombie', [8, 9], 8, 'pingpong')],
      rules: ['known', 'spread', 'side', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'],
      solution: [1, 2, 4, 5, 6, 9],
    },
    {
      id: 'L4', name: 'Patrol Panic', difficulty: 'Medium', moving: true,
      teach: 'Wanderers and patrols',
      tips: ['Close a gap when the robot is outside.'],
      cells: hex(2, { 0: 1, 3: 2, 6: 1, 5: 1, 13: 1, 17: 2 }),
      actors: [
        still('z1', 'zombie', 12), still('r1', 'robot', 1),
        { id: 'zw', type: 'zombie', startCell: 7, route: [7, 8], mode: 'pingpong' },
        { id: 'rp', type: 'robot', startCell: 11, route: [10, 11, 15], mode: 'loop' },
      ],
      rules: null,
      solution: [4, 8, 11, 12, 13, 14, 15, 16, 17, 18],
    },
    {
      id: 'M2', name: 'Robot Parade', difficulty: 'Medium', moving: true,
      teach: 'Two patrols',
      tips: ['Close each robot\u2019s gap when it is outside.'],
      cells: hex(2, { 13: 0, 17: 3, 5: 1, 1: 1, 10: 2 }),
      actors: [still('z1', 'zombie', 7), walk('rp1', 'robot', [3, 4, 8], 3, 'loop'), walk('rp2', 'robot', [11, 15, 14], 14, 'pingpong')],
      rules: null,
      solution: [0, 3, 7, 8, 9, 12, 13, 14, 16, 17],
    },
    {
      id: 'M3', name: 'Rush Hour', difficulty: 'Hard', moving: true,
      teach: 'Everyone on the move',
      tips: ['Need two more steps? Add a fence, then take it off.'],
      cells: hex(3, { 20: 0, 16: 0, 30: 0, 31: 3, 8: 0, 33: 4, 10: 2, 11: 1, 1: 1 }),
      actors: [
        still('z1', 'zombie', 12), still('r1', 'robot', 27),
        walk('zw1', 'zombie', [3, 7, 6], 3, 'pingpong'), walk('zw2', 'zombie', [25, 26], 26, 'pingpong'),
        walk('rp1', 'robot', [22, 23, 28], 22, 'loop'), walk('rp2', 'robot', [0, 4, 9], 9, 'pingpong'),
      ],
      rules: null,
      solution: [6, 9, 10, 11, 12, 15, 16, 17, 18, 22, 23, 24, 25, 29, 30, 31, 33, 34, 35],
    },
  ];

  // Bonus "Insane" level: the GDD section 07 board (radius 4, 61 cells). Shown once every other level is complete
  // (or with "Unlock all levels"). The GDD notes it is guess-heavy, so it is labelled honestly.
  const fixtureClues = [-1, 3, -1, -1, -1, 2, -1, 3, 3, 3, 4, -1, -1, -1, -1, -1, 1, 3, -1, 1, -1, 4, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 3, -1, 2, 2, -1, 2, 3, 4, 3, 5, 3, -1, -1, -1, -1, -1, -1, 1, -1, -1, -1, -1, -1, -1, -1, 0];
  const fixtureCells = hex(4, {});
  fixtureCells.forEach((c, i) => { c.clue = fixtureClues[i] < 0 ? null : fixtureClues[i]; });
  levels.push({
    id: 'X61', name: 'Brainstein\u2019s Lair', difficulty: 'Insane', bonus: true, moving: true,
    teach: '61 tiles, everyone on the move',
    tips: ['Solve the fence from the bolts first. Good luck!'],
    cells: fixtureCells,
    actors: [11, 18, 22, 39].map((c, i) => still('z' + i, 'zombie', c)).concat([14, 32, 53, 56].map((c, i) => still('r' + i, 'robot', c))).concat([
      // walkers sit on empty tiles and cross the unique fence; the sitting characters and clues alone fix its shape
      { id: 'zw1', type: 'zombie', startCell: 20, route: [6, 12, 20], mode: 'pingpong' },
      { id: 'zw2', type: 'zombie', startCell: 55, route: [49, 55], mode: 'pingpong' },
      { id: 'rp1', type: 'robot', startCell: 24, route: [24, 25, 33], mode: 'loop' },
      { id: 'rp2', type: 'robot', startCell: 51, route: [58, 57, 51], mode: 'pingpong' },
    ]),
    rules: null,
    solution: null,
  });
  // early ramp added after playtest feedback
  const TUTORIAL_ZERO_RULES = ['known', 'spread', 'side', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'];
  levels.push(
    {
      id: 'T4', name: 'No Power Here', difficulty: 'Tutorial', tutorial: true,
      teach: 'Zero tiles: no power here',
      tips: ['No fence can touch a crossed-out bolt.'],
      cells: custom([[0, 0], [1, 0], [2, 0], [-1, 1, 0], [0, 1], [1, 1, 2], [2, -1]]),
      actors: [still('z1', 'zombie', 1), still('z2', 'zombie', 6), still('r1', 'robot', 4)],
      rules: TUTORIAL_ZERO_RULES,
      solution: [1, 2, 6],
    },
    {
      id: 'R1', name: 'First Rescue', difficulty: 'Beginner',
      teach: 'One fence around babies far apart',
      tips: ['One fence has to reach around both babies.'],
      cells: custom([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1, 4], [2, 1, 1], [-1, 2], [0, 2], [1, 2], [2, 2]]),
      actors: [still('z1', 'zombie', 9), still('z2', 'zombie', 7), still('r1', 'robot', 0), still('r2', 'robot', 3)],
      rules: TUTORIAL_ZERO_RULES,
      solution: [1, 4, 7, 8, 9],
    },
    {
      id: 'C1', name: 'Mind the Corners', difficulty: 'Beginner',
      teach: 'Corners: no dead ends, no branches',
      tips: ['Fences never stop or split at a corner.'],
      cells: custom([[0, 0], [1, 0, 0], [2, 0], [3, 0], [0, 1], [1, 1, 3], [2, 1], [-1, 2], [0, 2, 4], [1, 2, 1], [2, 2], [-1, 3], [0, 3], [1, 3]]),
      actors: [still('z1', 'zombie', 12), still('r1', 'robot', 3)],
      rules: ['known', 'zero', 'full', 'need', 'vtx2', 'vtxCont', 'vtxDead'],
      solution: [6, 8, 9, 10, 12, 13],
    },
  );
  // play order: 11 regular levels, then the bonus
  const ORDER = ['T1', 'T3', 'T4', 'R1', 'C1', 'L2', 'L3', 'M1', 'L4', 'M2', 'M3', 'X61'];
  const byId = new Map(levels.map(l => [l.id, l]));
  const out = ORDER.map(id => byId.get(id));
  // Draft levels, playable on their own at Save_the_Baby_Zombies.html#test (slot: where each would sit in the
  // planned order). Empty for now: the designer is making the new levels in Level_Maker.html.
  out.tests = [];
  return out;
});
