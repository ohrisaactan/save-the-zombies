// Minimal static server for local playtesting: node tools/serve.js [port]
// It also keeps the Level Maker's levels in a real file. The maker page sends them here (PUT /maker-levels.json) and
// they are written to maker-levels.json in the project folder, with dated safety copies in drafts/backups.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), port = +process.env.PORT || +process.argv[2] || 8765; // the preview tool may pick a free port through PORT
const LEVELS = path.join(root, 'maker-levels.json'), BACKUPS = path.join(root, 'drafts', 'backups');
const made = d => Object.values((d && d.slots) || {}).filter(s => s && s.tiles && Object.keys(s.tiles).length > 1).length;
const pad = n => String(n).padStart(2, '0');
const stamp = (d, time) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + (time ? '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) : '');

function saveLevels(req, res) {
  // only this computer may write
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) { res.writeHead(403); return res.end('local only'); }
  const parts = []; let size = 0;
  req.on('data', d => { size += d.length; if (size > 5e6) req.destroy(); else parts.push(d); });
  req.on('end', () => {
    try {
      const text = Buffer.concat(parts).toString('utf8'), data = JSON.parse(text);
      if (!data || typeof data.slots !== 'object' || !Object.keys(data.slots).length) throw new Error('no levels in it');
      if (fs.existsSync(LEVELS)) {
        let old = null; try { old = JSON.parse(fs.readFileSync(LEVELS, 'utf8')); } catch (e) { /* unreadable: the daily copy has it */ }
        // the page says which version of the file it started from; if the file has moved on since (another window
        // saved), refuse, so older levels are never written over newer ones
        const base = req.headers['x-base-saved'];
        if (old && base !== undefined && (old.saved || '') !== base) { res.writeHead(409, { 'Content-Type': 'text/plain' }); return res.end('changed elsewhere'); }
        fs.mkdirSync(BACKUPS, { recursive: true });
        const now = new Date(), daily = path.join(BACKUPS, 'maker-levels-' + stamp(now) + '.json');
        if (!fs.existsSync(daily)) fs.copyFileSync(LEVELS, daily); // the first save of a day keeps the version from before it
        // several made levels gone at once (a wiped browser, a slip): keep the version from just before
        if (old && made(data) < made(old) - 2) fs.copyFileSync(LEVELS, path.join(BACKUPS, 'maker-levels-' + stamp(now, true) + '-before-levels-removed.json'));
      }
      fs.writeFileSync(LEVELS + '.tmp', text);
      fs.renameSync(LEVELS + '.tmp', LEVELS);
      res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('saved');
    } catch (e) { res.writeHead(400, { 'Content-Type': 'text/plain' }); res.end('not saved: ' + e.message); }
  });
}

// Play-test recordings from the game (see Rec in src/game.js): one line per save of a try, in playtests/playlog.jsonl.
// A try is saved several times while it is played; tools/playreport.js keeps the latest line of each.
function savePlay(req, res) {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) { res.writeHead(403); return res.end('local only'); }
  const parts = []; let size = 0;
  req.on('data', d => { size += d.length; if (size > 1e6) req.destroy(); else parts.push(d); });
  req.on('end', () => {
    try {
      const rec = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (!rec || !rec.id || !rec.level) throw new Error('not a recording');
      fs.mkdirSync(path.join(root, 'playtests'), { recursive: true });
      fs.appendFileSync(path.join(root, 'playtests', 'playlog.jsonl'), JSON.stringify(rec) + '\n');
      console.log(new Date().toTimeString().slice(0, 8) + ' recorded: level ' + rec.n + ' ' + rec.name + ', try ' + rec.try + ', ' + rec.result + ', ' + rec.ev.length + ' actions');
      res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('kept');
    } catch (e) { res.writeHead(400, { 'Content-Type': 'text/plain' }); res.end('not kept: ' + e.message); }
  });
}

// A pretend Google Sheet for testing play data on this computer (tools/fakesheet.js runs the real sheet script).
// Rows live in memory until the server stops. Point the game at it with localStorage stz:sheetUrl, and open it from
// a name like http://test.localhost:<port>/ so the game treats it as the live site. Read it back with key "test".
let fake = null;
function mockSheet(req, res) {
  if (!fake) fake = require('./fakesheet.js').makeSheet('test');
  const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' };
  if (req.method === 'GET') {
    const out = fake.get(new URL(req.url, 'http://x').searchParams.get('key'));
    res.writeHead(200, cors); return res.end(out.text);
  }
  const parts = [];
  req.on('data', d => parts.push(d));
  req.on('end', () => { res.writeHead(200, cors); res.end(fake.post(Buffer.concat(parts).toString('utf8'))); });
}

http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  if (req.method === 'PUT' && p === '/maker-levels.json') return saveLevels(req, res);
  if (req.method === 'POST' && p === '/playlog') return savePlay(req, res);
  if (p === '/mock-sheet') return mockSheet(req, res);
  // the levels as published: maker-levels.json in the last version sent to GitHub (the live site), else the last commit
  if (req.method === 'GET' && p === '/published-levels') {
    const { execFileSync } = require('child_process');
    for (const ref of ['origin/main', 'HEAD']) {
      try { const text = execFileSync('git', ['show', ref + ':maker-levels.json'], { cwd: root, maxBuffer: 2e7 }).toString('utf8'); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(text); } catch (e) { /* try the next */ }
    }
    res.writeHead(404); return res.end();
  }
  // the Level Maker's "Hold: before" button picks from these backup copies, newest first
  if (req.method === 'GET' && p === '/backups-list') {
    let names = [];
    try { names = fs.readdirSync(BACKUPS).filter(f => /^maker-levels.*\.json$/.test(f)).map(f => ({ f, t: fs.statSync(path.join(BACKUPS, f)).mtimeMs })).sort((a, b) => b.t - a.t).map(x => x.f); } catch (e) { /* no backups yet */ }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(names));
  }
  const f = path.join(root, p === '/' ? 'Save_the_Baby_Zombies.html' : p);
  if (req.method === 'GET' && /\.html$|^\/$/.test(p)) console.log(new Date().toTimeString().slice(0, 8) + ' opened ' + (p === '/' ? '/ (the game)' : p) + ' in ' + ((req.headers['user-agent'] || '').match(/Edg|Chrome|Firefox|Safari/) || ['a browser'])[0]);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, () => console.log('serving on http://localhost:' + port));
