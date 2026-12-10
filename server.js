/* Stadtbaron – Server. Liefert die Seite aus und rechnet alle Spiele über WebSockets.
   Start: npm install && npm start   →   http://localhost:3000 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const E = require('./public/engine.js');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA, 'users.json');
const BOTS = ['Greta', 'Kasimir', 'Ottilie', 'Balduin', 'Wilma', 'Ferdl', 'Resi'];
const REWARD_PLAY = 15, REWARD_WIN = 40, START_COINS = 50;

/* ---------- Konten (Datei data/users.json) ---------- */
let users = {};
try { users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch (e) { users = {}; }
const tokens = new Map();               // sha256(token) -> Benutzerschlüssel
for (const k in users) (users[k].tokens || []).forEach(h => tokens.set(h, k));
let saveTimer = null;
function saveUsers() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(USERS_FILE + '.tmp', JSON.stringify(users)); fs.renameSync(USERS_FILE + '.tmp', USERS_FILE); }
    catch (e) { console.error('Konten konnten nicht gespeichert werden:', e.message); }
  }, 300);
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
function newToken(key) {
  const t = crypto.randomBytes(24).toString('hex'), h = sha(t), u = users[key];
  u.tokens = (u.tokens || []).slice(-4).concat(h); tokens.set(h, key); saveUsers(); return t;
}
function meMsg(ws, token) {
  const u = ws.user ? users[ws.user] : null;
  return { t: 'me', user: u ? u.name : null, coins: u ? u.coins : null, skins: u ? u.skins : null, skin: u ? u.skin : null, color: u ? u.color : null, played: u ? u.played : null, wins: u ? u.wins : null, token: token || undefined, pid: ws.pid };
}

/* ---------- Räume ---------- */
const rooms = new Map();
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const err = (ws, m) => send(ws, { t: 'err', m });
function newCode() { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let c; do { c = ''; for (let i = 0; i < 5; i++) c += a[crypto.randomInt(a.length)]; } while (rooms.has(c)); return c; }
function broadcast(room) {
  room.touched = Date.now();
  const msg = JSON.stringify({ t: 'state', code: room.code, S: room.S });
  room.socks.forEach(ws => { if (ws.readyState === 1) ws.send(msg); });
  if (room.S.phase === 'over' && room.rewarded !== room.S.gid) reward(room);
}
function reward(room) {
  const S = room.S; room.rewarded = S.gid;
  S.players.forEach((p, i) => {
    if (p.bot) return;
    const coins = REWARD_PLAY + (i === S.winner ? REWARD_WIN : 0), ws = room.socks.get(p.id);
    if (p.id.startsWith('u:')) {
      const u = users[p.id.slice(2)]; if (!u) return;
      u.coins += coins; u.played++; if (i === S.winner) u.wins++; saveUsers();
      if (ws) send(ws, meMsg(ws));
    }
    if (ws) send(ws, { t: 'reward', coins, win: i === S.winner, gid: S.gid });
  });
}
function humans(room) { return room.S.players.filter(p => !p.bot && !p.away && room.socks.has(p.id)); }
function fixHost(room) {
  const S = room.S;
  if (S.players.some(p => p.id === S.host && !p.away && room.socks.has(p.id))) return;
  const h = humans(room)[0]; if (h) S.host = h.id;
}
function addBot(S) {
  const name = BOTS.find(b => !S.players.some(p => p.name === b)) || 'Bot';
  return E.act(S, { t: 'join', id: 'bot' + crypto.randomBytes(4).toString('hex'), name, bot: true, skin: E.SKINS[1 + crypto.randomInt(E.SKINS.length - 1)].id });
}
function look(ws, m) {
  let skin = String(m.skin || 'blob');
  if (ws.user && users[ws.user].skins.indexOf(skin) < 0) skin = 'blob';
  return { name: String(m.name || '').slice(0, 14), color: String(m.color || ''), skin };
}
function attach(ws, room) {
  if (ws.room && ws.room !== room) detach(ws, true);
  const old = room.socks.get(ws.pid);
  if (old && old !== ws) { old.room = null; send(old, { t: 'left', m: 'Du hast den Raum in einem anderen Fenster geöffnet.' }); }
  room.socks.set(ws.pid, ws); ws.room = room;
  clearTimeout(room.gone.get(ws.pid)); room.gone.delete(ws.pid);
  const p = room.S.players.find(q => q.id === ws.pid);
  if (p && p.away) { p.away = false; }
}
function detach(ws, explicit) {
  const room = ws.room; if (!room) return; ws.room = null;
  if (room.socks.get(ws.pid) !== ws) return;
  room.socks.delete(ws.pid);
  const S = room.S, pid = ws.pid, pi = () => S.players.findIndex(p => p.id === pid);
  const drop = () => {
    if (room.socks.has(pid)) return;
    const i = pi(); if (i < 0) return;
    if (S.phase === 'lobby') { S.players.splice(i, 1); }
    else if (S.phase === 'play') { if (explicit) E.act(S, { t: 'bankrupt', p: i }); else S.players[i].away = true; }
    fixHost(room); broadcast(room);
  };
  if (explicit) drop(); else room.gone.set(pid, setTimeout(drop, S.phase === 'lobby' ? 15000 : 30000));
  fixHost(room); broadcast(room);
}
function createRoom(ws, m, opts) {
  const code = newCode(), S = E.newGame(ws.pid), l = look(ws, m);
  S.set.priv = opts.priv; if (opts.board && E.BOARDS[opts.board]) S.board = opts.board;
  const room = { code, S, socks: new Map(), gone: new Map(), lastBot: 0, touched: Date.now(), rewarded: '' };
  rooms.set(code, room);
  E.act(S, { t: 'join', id: ws.pid, name: l.name || 'Gastgeber', color: l.color, skin: l.skin });
  for (let i = 0; i < (opts.bots || 0); i++) addBot(S);
  attach(ws, room); broadcast(room);
}
function joinRoom(ws, m) {
  const room = rooms.get(String(m.code || '').toLowerCase());
  if (!room) return err(ws, 'Diesen Raum gibt es nicht (mehr).');
  const S = room.S, l = look(ws, m), member = S.players.some(p => p.id === ws.pid);
  if (!member && S.phase === 'lobby') {
    if (!E.act(S, { t: 'join', id: ws.pid, name: l.name || 'Spieler', color: l.color, skin: l.skin })) return err(ws, 'Der Raum ist voll.');
  }
  attach(ws, room); fixHost(room); broadcast(room);
}
function roomList() {
  const out = [];
  rooms.forEach(r => { const S = r.S; if (!S.set.priv && S.phase === 'lobby' && S.players.length < S.set.max) { const h = S.players.find(p => p.id === S.host); out.push({ code: r.code, host: h ? h.name : '?', n: S.players.length, max: S.set.max, board: E.BOARDS[S.board].title }); } });
  return out.slice(0, 40);
}
function onAct(ws, a) {
  const room = ws.room; if (!room || !a || typeof a.t !== 'string') return;
  const S = room.S, host = ws.pid === S.host, pi = S.players.findIndex(p => p.id === ws.pid);
  a = Object.assign({}, a);
  if (a.t === 'join' || a.t === 'aucEnd') return;
  if (['set', 'kick', 'start', 'again', 'addBot'].indexOf(a.t) >= 0 && !host) return;
  if (a.t !== 'roll' || !host) delete a.dice;
  if (a.t === 'look') a.skin = look(ws, a).skin;
  let ok;
  if (a.t === 'addBot') ok = addBot(S);
  else if (a.t === 'kick') {
    const k = S.players[a.i]; ok = E.act(S, a);
    if (ok && k) { const kw = room.socks.get(k.id); if (kw) { room.socks.delete(k.id); kw.room = null; send(kw, { t: 'left', m: 'Der Gastgeber hat dich aus dem Raum entfernt.' }); } }
  } else { if (pi < 0 && ['set', 'start', 'again'].indexOf(a.t) < 0) return; a.p = pi; ok = E.act(S, a, { now: Date.now() }); }
  if (ok) broadcast(room);
}

/* Takt: Bots, abwesende Spieler, Auktionsende, Aufräumen */
setInterval(() => {
  const now = Date.now();
  rooms.forEach((room, code) => {
    const S = room.S;
    if (!room.socks.size && now - room.touched > 10 * 60000) { rooms.delete(code); return; }
    if (S.phase !== 'play') return;
    if (S.pend && S.pend.k === 'auc' && now > S.pend.end) { if (E.act(S, { t: 'aucEnd' }, { now })) broadcast(room); return; }
    if (now - room.lastBot < 900) return;
    const a = E.bot(S); if (!a) return;
    room.lastBot = now; if (E.act(S, a, { now })) broadcast(room);
  });
}, 300);

/* ---------- HTTP ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/' || /^\/room\/[a-z0-9]{1,8}$/i.test(p)) p = '/index.html';
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
  });
});

/* ---------- WebSocket ---------- */
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
wss.on('connection', ws => {
  ws.pid = null; ws.user = null; ws.room = null; ws.tries = 0; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('close', () => detach(ws, false));
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'hello') {
      const key = m.token ? tokens.get(sha(String(m.token))) : null;
      if (key && users[key]) { ws.user = key; ws.pid = 'u:' + key; }
      else { ws.user = null; ws.pid = 'g:' + (String(m.gid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || crypto.randomBytes(8).toString('hex')); }
      return send(ws, meMsg(ws));
    }
    if (!ws.pid) return;
    switch (m.t) {
      case 'register': case 'login': {
        if (ws.room) return err(ws, 'Verlasse zuerst den Raum.');
        if (++ws.tries > 8) return err(ws, 'Zu viele Versuche. Lade die Seite neu.');
        const name = String(m.user || ''), pw = String(m.pass || ''), key = name.toLowerCase();
        if (m.t === 'register') {
          if (!/^[A-Za-z0-9_]{3,14}$/.test(name)) return err(ws, 'Benutzername: 3 bis 14 Zeichen, nur Buchstaben, Ziffern und _.');
          if (pw.length < 6 || pw.length > 72) return err(ws, 'Das Passwort braucht mindestens 6 Zeichen.');
          if (users[key]) return err(ws, 'Dieser Benutzername ist schon vergeben.');
          const salt = crypto.randomBytes(16).toString('hex');
          users[key] = { name, salt, hash: hashPw(pw, salt), coins: START_COINS, skins: ['blob'], skin: 'blob', color: E.PLAYER_COLORS[0], played: 0, wins: 0, tokens: [] };
        } else {
          const u = users[key];
          if (!u || !crypto.timingSafeEqual(Buffer.from(hashPw(pw, u.salt), 'hex'), Buffer.from(u.hash, 'hex'))) return err(ws, 'Benutzername oder Passwort stimmt nicht.');
        }
        ws.user = key; ws.pid = 'u:' + key; return send(ws, meMsg(ws, newToken(key)));
      }
      case 'logout': {
        if (ws.room) return err(ws, 'Verlasse zuerst den Raum.');
        if (ws.user && m.token) { const h = sha(String(m.token)); tokens.delete(h); users[ws.user].tokens = (users[ws.user].tokens || []).filter(x => x !== h); saveUsers(); }
        ws.user = null; ws.pid = 'g:' + (String(m.gid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || crypto.randomBytes(8).toString('hex'));
        return send(ws, meMsg(ws));
      }
      case 'profile': {
        if (!ws.user) return; const u = users[ws.user];
        if (u.skins.indexOf(m.skin) >= 0) u.skin = m.skin;
        if (E.PLAYER_COLORS.indexOf(m.color) >= 0) u.color = m.color;
        saveUsers(); return send(ws, meMsg(ws));
      }
      case 'buy': {
        if (!ws.user) return; const u = users[ws.user], sk = E.SKINS.find(k => k.id === m.skin);
        if (!sk || u.skins.indexOf(sk.id) >= 0) return;
        if (u.coins < sk.price) return err(ws, 'Dafür fehlen dir Münzen.');
        u.coins -= sk.price; u.skins.push(sk.id); u.skin = sk.id; saveUsers(); return send(ws, meMsg(ws));
      }
      case 'rooms': return send(ws, { t: 'rooms', list: roomList() });
      case 'create': return createRoom(ws, m, { priv: m.priv !== false, bots: Math.max(0, Math.min(5, m.bots | 0)) });
      case 'play': {
        const open = roomList()[0];
        if (open) { m.code = open.code; return joinRoom(ws, m); }
        return createRoom(ws, m, { priv: false, bots: 2 });
      }
      case 'join': return joinRoom(ws, m);
      case 'leave': detach(ws, true); return send(ws, { t: 'left' });
      case 'act': return onAct(ws, m.a);
    }
  });
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 25000);

server.listen(PORT, () => console.log('Stadtbaron läuft auf http://localhost:' + PORT));
