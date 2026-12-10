// Save the Baby Zombies! play data: the Google Apps Script behind the designer's Google Sheet.
// The game sends one try at a level (or an error) as a POST; it becomes one row on the "Plays" tab. A try can be sent
// more than once (when the phone hides the game, then when it ends): the row with the same id is replaced.
// Play_Results.html reads the rows back with a GET, which needs the secret key below.
// Set-up steps are in PLAYDATA.md. Your own copy, with a random key already filled in, is made by
//   node tools/sheetsetup.js
// (it is written to playtests/, which stays on this computer). Never commit a copy with the real key.

// This line limits the script to this one spreadsheet, so Google asks for access to it alone, not all your sheets.
/** @OnlyCurrentDoc */

const KEY = 'PUT-YOUR-SECRET-KEY-HERE';
const TAB = 'Plays';
const COLS = ['received', 'id', 'kind', 'player', 'tester', 'day', 'device', 'os', 'sound', 'music',
  'level', 'n', 'name', 'try', 'result', 'secs', 'moves', 'hints', 'helpHands', 'stars', 'fences', 'xs', 'undos',
  'restarts', 'wrong', 'wrongWhy', 'tips', 'firstMove', 'longestPause', 'where', 'events'];

function playSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sh = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); sh.setFrozenRows(1); }
  return sh;
}

// a value as it goes into a cell: short, and never read by Sheets as a formula
function cellValue_(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  let s = String(v).slice(0, 45000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function doPost(e) {
  const text = e && e.postData && e.postData.contents;
  if (!text || text.length > 200000) return ContentService.createTextOutput('too big');
  let d;
  try { d = JSON.parse(text); } catch (err) { return ContentService.createTextOutput('not json'); }
  if (!d || typeof d.id !== 'string' || !/^[a-z0-9-]{3,40}$/i.test(d.id) || (d.kind !== 'try' && d.kind !== 'error')) {
    return ContentService.createTextOutput('not a play record');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = playSheet_();
    const row = COLS.map(c => (c === 'received' ? new Date() : cellValue_(d[c])));
    const last = sh.getLastRow();
    const found = last > 1 ? sh.getRange(2, 2, last - 1, 1).createTextFinder(d.id).matchEntireCell(true).findNext() : null;
    if (found) sh.getRange(found.getRow(), 1, 1, COLS.length).setValues([row]);
    else sh.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('kept');
}

function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== KEY) return ContentService.createTextOutput('wrong key');
  const sh = playSheet_();
  const values = sh.getDataRange().getValues();
  const head = values.shift() || [];
  const rows = values.map(r => {
    const o = {};
    head.forEach((h, i) => { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    return o;
  });
  return ContentService.createTextOutput(JSON.stringify({ rows })).setMimeType(ContentService.MimeType.JSON);
}
