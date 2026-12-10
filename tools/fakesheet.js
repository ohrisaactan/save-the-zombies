// A stand-in for Google Sheets, for testing tools/google-sheet-script.gs on this computer.
// It runs the real script with pretend SpreadsheetApp, LockService and ContentService that keep rows in memory.
// Used by tools/serve.js (/mock-sheet, so the game and Play_Results.html can be tried end to end) and by
//   node tools/fakesheet.js     a quick self-test
const fs = require('fs'), path = require('path'), vm = require('vm');

function makeSheet(key) {
  const rows = [];
  const range = (r, c, nr, nc) => ({
    setValues(v) { for (let i = 0; i < nr; i++) rows[r - 1 + i] = v[i].slice(0, nc); },
    getValues() { return rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)); },
    createTextFinder(text) {
      let whole = false;
      return {
        matchEntireCell(b) { whole = b; return this; },
        findNext() {
          for (let i = 0; i < nr; i++) {
            const v = String(rows[r - 1 + i][c - 1]);
            if (whole ? v === text : v.includes(text)) return { getRow: () => r + i };
          }
          return null;
        },
      };
    },
  });
  const sheet = {
    getLastRow: () => rows.length,
    appendRow: r => rows.push(r.slice()),
    setFrozenRows() {},
    getRange: (r, c, nr = 1, nc = 1) => range(r, c, nr, nc),
    getDataRange: () => range(1, 1, rows.length, rows[0] ? rows[0].length : 0),
  };
  const out = text => ({ text, type: 'text', setMimeType(t) { this.type = t; return this; } });
  const context = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: out, MimeType: { JSON: 'json' } },
    JSON, Date, String,
  };
  const code = fs.readFileSync(path.join(__dirname, 'google-sheet-script.gs'), 'utf8').replace("'PUT-YOUR-SECRET-KEY-HERE'", JSON.stringify(key));
  vm.runInNewContext(code, context);
  return {
    rows,
    post: body => context.doPost({ postData: { contents: body } }).text,
    get: k => context.doGet({ parameter: { key: k } }),
  };
}
module.exports = { makeSheet };

if (require.main === module) {
  const s = makeSheet('k1');
  const ok = (cond, msg) => { if (!cond) { console.error('FAIL: ' + msg); process.exit(1); } };
  ok(s.post(JSON.stringify({ kind: 'try', id: 'abc-1', player: 'p1', result: 'playing', secs: 5 })) === 'kept', 'first post kept');
  ok(s.post(JSON.stringify({ kind: 'try', id: 'abc-1', player: 'p1', result: 'won', secs: 9, name: '=HACK()' })) === 'kept', 'repeat post kept');
  ok(s.post(JSON.stringify({ kind: 'try', id: 'abc-2', player: 'p1', result: 'left' })) === 'kept', 'second try kept');
  ok(s.post('nonsense') === 'not json', 'junk refused');
  ok(s.post(JSON.stringify({ kind: 'spam', id: 'x' })) === 'not a play record', 'wrong kind refused');
  ok(s.rows.length === 3, 'header + 2 rows, the repeat replaced its row (got ' + s.rows.length + ')');
  ok(s.get('wrong').text === 'wrong key', 'reading needs the key');
  const data = JSON.parse(s.get('k1').text).rows;
  ok(data[0].result === 'won' && data[0].secs === 9, 'repeat replaced the row');
  ok(data[0].name === "'=HACK()", 'formula text is made harmless');
  console.log('fakesheet: the sheet script works (' + data.length + ' rows).');
}
