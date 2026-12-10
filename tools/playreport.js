// Play-test report: reads playtests/playlog.jsonl (recorded by the game, see Rec in src/game.js) and writes
// playtests/report.md with one row per level: the first try and how it went, then later tries.
//   node tools/playreport.js            all recordings
//   node tools/playreport.js --since 2026-12-10   only tries started on or after that day
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const file = path.join(root, 'playtests', 'playlog.jsonl');
if (!fs.existsSync(file)) { console.log('No recordings yet (playtests/playlog.jsonl). Play the game from http://localhost:8765 first.'); process.exit(0); }
const si = process.argv.indexOf('--since'), since = si > 0 ? process.argv[si + 1] : '';
// a try is written several times while it is played: keep the latest line of each
const byId = new Map();
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  try { const r = JSON.parse(line); if (!since || r.started >= since) byId.set(r.id, r); } catch (e) { /* half-written line */ }
}
const tries = [...byId.values()].sort((a, b) => a.started.localeCompare(b.started));
const LEVELS = require('../src/levels.js');
const SEEN = { played: 'played before', made: 'made by you', new: 'new to you' };
const sec = ms => Math.round(ms / 1000);
const mmss = s => (s == null ? '' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));

// what one try looks like in numbers
function sum(t) {
  const c = {}; t.ev.forEach(e => c[e[1]] = (c[e[1]] || 0) + 1);
  // thinking time: the longest stretch with no action, not counting time with a menu open
  let last = 0, longest = 0, menu = false, firstMove = null;
  for (const [ms, code] of t.ev) {
    if (code === 'O') { if (!menu) longest = Math.max(longest, ms - last); menu = true; continue; }
    if (code === 'o') { menu = false; last = ms; continue; }
    if (!menu) longest = Math.max(longest, ms - last);
    last = ms;
    if (firstMove == null && 'FfXx'.includes(code)) firstMove = ms;
  }
  const menuMs = (() => { let open = null, total = 0; for (const [ms, code] of t.ev) { if (code === 'O' && open == null) open = ms; if (code === 'o' && open != null) { total += ms - open; open = null; } } return total; })();
  return {
    result: t.result, secs: t.secs != null ? t.secs : sec((t.ms || 0) - menuMs), moves: t.moves, stars: t.stars,
    fences: c.F || 0, removed: c.f || 0, xs: c.X || 0, undos: c.U || 0, restarts: c.R || 0, hints: c.H || 0, hands: c.h || 0,
    wrong: c.W || 0, wrongWhy: t.ev.filter(e => e[1] === 'W').map(e => e[2]), tips: c.T || 0,
    firstMove: firstMove == null ? null : sec(firstMove), longestPause: sec(longest),
  };
}
const RESULT = { won: 'won', left: 'left for another level', closed: 'closed the game', playing: 'still playing' };

const lines = ['# Play-test report', '', 'Made by `node tools/playreport.js` on ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' from ' + tries.length + ' tries' + (since ? ' since ' + since : '') + '.', '',
  'Time is the game\'s own clock (menus do not count). "Longest pause" is the longest time without doing anything: a sign of being stuck or thinking hard. "Wrong" counts closed fences that were not the answer.', '',
  '| # | Level | You knew it | Try | Result | Time | Moves | Fences placed / removed | X | Undo | Restart | Hints | Wrong | Longest pause | First move after |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
const notes = [];
LEVELS.forEach((L, i) => {
  const mine = tries.filter(t => (t.name ? t.name === L.name : t.level === L.id)); // by name, so tries follow a level that moved slot
  if (!mine.length) { lines.push(`| ${i + 1} | ${L.name} | ${SEEN[L.seen] || ''} | | not played | | | | | | | | | | |`); return; }
  // the first try counts most; then any tries after it in a short line
  mine.forEach((t, k) => {
    const s = sum(t);
    lines.push(`| ${k ? '' : i + 1} | ${k ? '' : L.name} | ${k ? '' : SEEN[L.seen] || ''} | ${t.try || k + 1} | ${RESULT[s.result] || s.result}${s.stars ? ' ' + '★'.repeat(s.stars) : ''} | ${mmss(s.secs)} | ${s.moves ?? ''} | ${s.fences} / ${s.removed} | ${s.xs} | ${s.undos} | ${s.restarts} | ${s.hints}${s.hands ? ' (+' + s.hands + ' free)' : ''} | ${s.wrong} | ${mmss(s.longestPause)} | ${s.firstMove == null ? '' : mmss(s.firstMove)} |`);
    if (s.wrongWhy.length) notes.push(`- Level ${i + 1} ${L.name}, try ${t.try || k + 1}: wrong fences: ${s.wrongWhy.join('; ')}`);
  });
});
if (notes.length) lines.push('', '## Wrong fences', '', ...notes);
fs.writeFileSync(path.join(root, 'playtests', 'report.md'), lines.join('\n') + '\n');
console.log(lines.slice(6).join('\n'));
console.log('\nwrote playtests/report.md');
