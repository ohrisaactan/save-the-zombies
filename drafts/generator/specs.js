const G = require('./gen.js');
const { riddle } = require('./lv.js');
const fair = (lo, hi, on) => (b, m) => { const r = riddle(b, m); return r.undecided >= lo && r.undecided <= hi && r.ways <= 2 && r.openOn >= on; };
const Z = (len, mode, cross) => ({ type: 'zombie', len, mode: mode || 'pingpong', cross: !!cross });
const R = (len, mode, cross) => ({ type: 'robot', len, mode: mode || 'pingpong', cross: !!cross });
module.exports = {
  // chapter 2, still characters only: the step up from 10 tiles (level 11) to 19 tiles (level 15)
  12: { cells: () => G.rows([4, 4, 4]), inside: [4, 6], snaky: -0.5, babies: 2, robots: 1, noGuess: true, want: { rounds: [6, 8], think: [2, 3], tricks: [0, 0], bolts: [3, 4], glance: [3, 8] } },
  13: { cells: () => G.rows([4, 5, 4]), inside: [5, 7], snaky: -0.5, babies: 2, robots: 2, noGuess: true, want: { rounds: [7, 9], think: [2, 3], tricks: [0, 0], bolts: [3, 5], glance: [2, 8] } },
  14: { cells: () => G.rows([5, 6, 5]), inside: [6, 8], snaky: -0.5, babies: 2, robots: 2, noGuess: true, want: { rounds: [8, 10], think: [3, 4], tricks: [0, 0], bolts: [4, 5], glance: [2, 8] } },
  // chapter 3: patrol robots
  21: { cells: rnd => G.blob(8, rnd, 3.5), inside: [3, 4], snaky: 0, babies: 1, robots: 0, walkers: [R(2, 'pingpong', false)], noGuess: true, want: { rounds: [4, 6], think: [1, 2], tricks: [0, 0], bolts: [2, 3] } },
  22: { cells: () => G.rows([3, 4, 3]), inside: [4, 5], snaky: 0, babies: 1, robots: 0, walkers: [R(2, 'pingpong', true)], noGuess: true, want: { rounds: [5, 8], think: [2, 2], tricks: [0, 0], bolts: [3, 4] } },
  24: { cells: rnd => G.blob(10, rnd, 3.5), inside: [3, 5], snaky: 0, babies: 1, robots: 0, walkers: [R(2, 'pingpong', true)], guess: true, want: { bolts: [3, 4] }, final: fair(4, 7, 4) },
  26: { cells: rnd => G.blob(12, rnd, 3.5), inside: [4, 6], snaky: 0, babies: 1, robots: 0, walkers: [Z(2, 'pingpong', true), R(2, 'pingpong', false)], noGuess: true, want: { rounds: [5, 7], think: [1, 2], tricks: [0, 0], bolts: [3, 4] } },
  27: { cells: () => G.rows([5, 6, 5, 6]), inside: [9, 11], snaky: -0.5, babies: 1, robots: 1, walkers: [Z(3, 'pingpong', true), R(3, 'loop', true), R(2, 'pingpong', false)], noGuess: true, want: { rounds: [12, 16], think: [4, 5], tricks: [0, 1], bolts: [6, 7] } },
  28: { cells: () => G.rows([4, 5, 4]), inside: [5, 6], snaky: 0, babies: 0, robots: 1, walkers: [Z(2, 'pingpong', true), R(2, 'pingpong', true)], guess: true, want: { bolts: [4, 5] }, final: fair(6, 10, 5) },
  29: { cells: () => G.rows([5, 6, 7, 6, 5]), inside: [12, 15], snaky: -0.5, babies: 1, robots: 1, walkers: [Z(3, 'pingpong', true), R(3, 'loop', true), R(3, 'pingpong', true)], noGuess: true, want: { rounds: [13, 18], think: [5, 6], tricks: [0, 1], bolts: [7, 8] } },
};
