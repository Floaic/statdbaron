/* Stadtbaron – Oberfläche. Spricht per WebSocket mit server.js, der alle Spiele rechnet. */
(function () {
  'use strict';
  var E = window.Engine, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rid = function (n) { var s = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789'; while (s.length < n) s += a[Math.floor(Math.random() * a.length)]; return s; };

  /* ---------- Profil: Gast im Browser, Konto auf dem Server ---------- */
  var g = { gid: rid(16), name: '', color: E.PLAYER_COLORS[0], skin: 'blob', coins: 50, skins: ['blob'], played: 0, wins: 0, token: '', lastReward: '' };
  try { Object.assign(g, JSON.parse(localStorage.getItem('stadtbaron') || '{}')); } catch (e) { }
  function save() { try { localStorage.setItem('stadtbaron', JSON.stringify(g)); } catch (e) { } }
  save();
  var acc = null, pid = null, ws = null, online = false, needJoin = false;
  var S = null, code = '', T = E.tiles('welt');
  var ui = { modal: null, sel: -1, trade: null, hack: false, hd: [0, 0], taps: 0, tapAt: 0, rooms: null, chat: '', tab: 'login', busy: '' };
  var invite = ((/^\/room\/([a-z0-9]{1,8})$/i.exec(location.pathname) || [])[1] || '').toLowerCase();
  function prof() {
    return { name: g.name || (acc ? acc.user : ''), color: acc ? acc.color : g.color, skin: acc ? acc.skin : g.skin, coins: acc ? acc.coins : g.coins,
      skins: acc ? acc.skins : g.skins, played: acc ? acc.played : g.played, wins: acc ? acc.wins : g.wins };
  }
  function lookMsg() { var p = prof(); return { name: p.name || 'Spieler', color: p.color, skin: p.skin }; }
  function setLook(color, skin) {
    if (acc) { acc.color = color; acc.skin = skin; send({ t: 'profile', color: color, skin: skin }); } else { g.color = color; g.skin = skin; save(); }
    if (S && S.phase === 'lobby') act({ t: 'look', color: color, skin: skin });
  }

  /* ---------- Verbindung ---------- */
  function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  function act(a) { send({ t: 'act', a: a }); }
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = function () { online = true; needJoin = true; send({ t: 'hello', gid: g.gid, token: g.token || undefined }); };
    ws.onclose = function () { online = false; render(); setTimeout(connect, 1500); };
    ws.onmessage = function (ev) {
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'me') {
        pid = m.pid; acc = m.user ? m : null;
        if (m.token) { g.token = m.token; save(); if (ui.modal === 'acct') ui.modal = null; }
        if (!m.user && g.token) { g.token = ''; save(); }
        if (needJoin) { needJoin = false; if (code) send(Object.assign({ t: 'join', code: code }, lookMsg())); }
      } else if (m.t === 'state') {
        S = m.S; code = m.code; T = E.tiles(S.board); ui.busy = '';
        if (ui.modal === 'rooms') ui.modal = null;
        if (location.pathname !== '/room/' + code) try { history.replaceState(null, '', '/room/' + code); } catch (e) { }
      } else if (m.t === 'left') {
        S = null; code = ''; invite = ''; ui.modal = null; ui.sel = -1; ui.trade = null; ui.hack = false; shown = {};
        try { history.replaceState(null, '', '/'); } catch (e) { }
        if (m.m) toast(m.m);
      } else if (m.t === 'err') { ui.busy = ''; if (!S) code = ''; toast(m.m); }
      else if (m.t === 'rooms') ui.rooms = m.list;
      else if (m.t === 'reward') {
        if (!acc && g.lastReward !== m.gid) { g.lastReward = m.gid; g.coins += m.coins; g.played++; if (m.win) g.wins++; save(); }
        toast('+' + m.coins + ' Münzen' + (m.win ? ' für deinen Sieg' : ' fürs Mitspielen'));
      }
      render();
    };
  }
  var toastT = null;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3800); }

  /* ---------- Figuren mit Gesichtern ---------- */
  function fig(skin, color, cls) {
    var O = ' stroke="#0a0d18" stroke-width="2" stroke-linejoin="round"', body = '<circle cx="20" cy="22" r="16" fill="' + color + '"' + O + '/>', extra = '', top = '';
    var eyes = '<circle cx="14" cy="20" r="5" fill="#fff"/><circle cx="26" cy="20" r="5" fill="#fff"/><circle cx="15.4" cy="21" r="2.5" fill="#0a0d18"/><circle cx="27.4" cy="21" r="2.5" fill="#0a0d18"/>';
    var mouth = '<path d="M15 30q5 4 10 0" stroke="#0a0d18" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (skin === 'katze') { top = '<path d="M6 17 7 3l10 7zM34 17 33 3 23 10z" fill="' + color + '"' + O + '/>'; mouth = '<path d="M20 27v2m-4 1q2 2 4-1q2 3 4 1" stroke="#0a0d18" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M3 26h7M30 26h7" stroke="#0a0d18" stroke-width="1.2"/>'; }
    else if (skin === 'robo') { top = '<path d="M20 8V2" stroke="#0a0d18" stroke-width="2"/><circle cx="20" cy="2.5" r="2.5" fill="#ffc940"' + O + '/>'; body = '<rect x="4" y="8" width="32" height="29" rx="7" fill="' + color + '"' + O + '/>'; mouth = '<rect x="13" y="28" width="14" height="5" rx="1.5" fill="#0a0d18"/><path d="M17.5 28v5M22.5 28v5" stroke="' + color + '" stroke-width="1.2"/>'; }
    else if (skin === 'geist') { body = '<path d="M4 22a16 16 0 0 1 32 0v16l-5.3-4-5.4 4-5.3-4-5.3 4-5.4-4L4 38z" fill="' + color + '"' + O + '/>'; mouth = '<ellipse cx="20" cy="30" rx="2.6" ry="3.2" fill="#0a0d18"/>'; }
    else if (skin === 'cool') { eyes = '<path d="M6 16h28v4a6 6 0 0 1-12 0h-4a6 6 0 0 1-12 0z" fill="#0a0d18"/><path d="M9 18h6M25 18h6" stroke="#fff" stroke-width="1.2" opacity=".6"/>'; mouth = '<path d="M16 30q5 2 9-1" stroke="#0a0d18" stroke-width="2" fill="none" stroke-linecap="round"/>'; }
    else if (skin === 'pirat') { eyes = '<circle cx="14" cy="20" r="5" fill="#fff"/><circle cx="15.4" cy="21" r="2.5" fill="#0a0d18"/><circle cx="26" cy="20" r="5.5" fill="#0a0d18"/><path d="M5 13 35 22" stroke="#0a0d18" stroke-width="2"/>'; top = '<path d="M5 15q15-16 30 0z" fill="#d6304a"' + O + '/>'; }
    else if (skin === 'teufel') { top = '<path d="M8 13 4 2l10 6zM32 13 36 2 26 8z" fill="#8f1626"' + O + '/>'; extra = '<path d="M9 14l8 3M31 14l-8 3" stroke="#0a0d18" stroke-width="2" stroke-linecap="round"/>'; mouth = '<path d="M14 29q6 5 12 0z" fill="#0a0d18"/>'; }
    else if (skin === 'alien') { top = '<path d="M13 9 9 2M27 9l4-7" stroke="#0a0d18" stroke-width="2"/><circle cx="9" cy="2.5" r="2" fill="' + color + '"' + O + '/><circle cx="31" cy="2.5" r="2" fill="' + color + '"' + O + '/>'; body = '<ellipse cx="20" cy="23" rx="15" ry="16" fill="' + color + '"' + O + '/>'; eyes = '<ellipse cx="13" cy="21" rx="4.5" ry="6.5" transform="rotate(-18 13 21)" fill="#0a0d18"/><ellipse cx="27" cy="21" rx="4.5" ry="6.5" transform="rotate(18 27 21)" fill="#0a0d18"/><circle cx="12" cy="19" r="1.3" fill="#fff"/><circle cx="26" cy="19" r="1.3" fill="#fff"/>'; mouth = '<path d="M17 33h6" stroke="#0a0d18" stroke-width="1.8" stroke-linecap="round"/>'; }
    else if (skin === 'krone') { top = '<path d="M9 11 7 1l7 5 6-6 6 6 7-5-2 10z" fill="#ffc940"' + O + '/>'; extra = '<path d="M13 31q3-3 7-1q4-2 7 1" stroke="#0a0d18" stroke-width="2.2" fill="none" stroke-linecap="round"/>'; mouth = ''; }
    return '<svg class="fig ' + (cls || '') + '" viewBox="0 0 40 40" aria-hidden="true">' + body + top + eyes + extra + mouth + '</svg>';
  }
  function pfig(p, cls) { return fig(p.skin || 'blob', p.color, cls); }

  /* ---------- Hilfen ---------- */
  function myIdx() { return S ? S.players.findIndex(function (p) { return p.id === pid; }) : -1; }
  function ctl(pi) { var p = S && S.players[pi]; return !!p && !p.out && p.id === pid; }
  function isHost() { return !!S && S.host === pid; }
  function fm(n) { return E.fmt(S || { board: 'welt' }, n); }
  var last = {};
  function put(id, html) { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } }
  function btn(a, label, o) {
    o = o || {}; var d = '';
    for (var k in o.data || {}) d += ' data-' + k + '="' + esc(o.data[k]) + '"';
    return '<button type="button" class="btn ' + (o.cls || '') + '" data-act="' + a + '"' + d + (o.off ? ' disabled' : '') + '>' + label + '</button>';
  }
  function cell(i) { if (i <= 10) return [1, 1 + i]; if (i <= 20) return [1 + (i - 10), 11]; if (i <= 30) return [11, 11 - (i - 20)]; return [11 - (i - 30), 1]; }
  function pips(n) {
    var on = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [4], h = '';
    for (var i = 0; i < 9; i++) h += '<i' + (on.indexOf(i) >= 0 ? ' class="on"' : '') + '></i>';
    return '<span class="die">' + h + '</span>';
  }
  function chip(i) { var t = T[i]; return '<i class="chip" style="background:' + (t.t === 'prop' ? E.GROUP_COLORS[t.g] : '#8088ad') + '"></i>' + esc(E.plain(t.name)); }

  /* ---------- Hauptmenü ---------- */
  function menuHTML() {
    var p = prof(), demo = [['katze', 3], ['robo', 1], ['krone', 2], ['geist', 4], ['alien', 6]];
    var h = '<div class="parade">' + demo.map(function (d, i) { return '<span style="animation-delay:-' + (i * 0.35) + 's">' + fig(d[0], E.PLAYER_COLORS[d[1]]) + '</span>'; }).join('') + '</div>' +
      '<h1 class="wordmark">Stadt<span>baron</span></h1><p class="tag">Kaufen. Bauen. Abkassieren.</p>' +
      '<button type="button" class="as" data-act="look">' + fig(p.skin, p.color) + '<span><small>Du spielst als</small><b>' + esc(p.name || 'Namenlos') + '</b></span><em>ändern</em></button>';
    if (invite) h += btn('joinInvite', 'Raum ' + esc(invite) + ' beitreten', { cls: 'pri huge', off: !online }) + '<p class="hint">Du wurdest in einen Raum eingeladen. Wähle oben Namen und Figur, dann tritt bei.</p><div class="pair">' + btn('noInvite', 'Lieber ins Hauptmenü') + '</div>';
    else h += btn('play', '<i class="chev"></i>Spielen', { cls: 'pri huge', off: !online }) + '<div class="pair">' + btn('rooms', 'Alle Räume', { off: !online }) + btn('create', 'Privates Spiel erstellen', { off: !online }) + '</div>' + btn('bots', 'Allein gegen Bots üben', { cls: 'link', off: !online });
    return h + '<p class="conn ' + (online ? 'ok' : '') + '">' + (online ? 'Verbunden' : 'Verbinde mit dem Server …') + '</p>';
  }

  /* ---------- Brett ---------- */
  var shown = {}, animT = null, lastRn = 0;
  function tileHTML(i) {
    var t = T[i], rc = cell(i), side = i % 10 === 0 ? 'c' : i < 10 ? 't' : i < 20 ? 'r' : i < 30 ? 'b' : 'l';
    var o = S.own[i], own = o !== undefined ? S.players[o] : null, hh = S.hs[i] || 0, toks = '';
    if (S.phase !== 'lobby') S.players.forEach(function (p, pi) { if (!p.out && (shown[p.id] === undefined ? p.pos : shown[p.id]) === i) toks += '<b class="tok' + (pi === S.turn ? ' cur' : '') + (p.jail && i === 10 ? ' jailed' : '') + '">' + pfig(p) + '</b>'; });
    var band = t.t === 'prop' ? '<i class="band" style="background:' + E.GROUP_COLORS[t.g] + '">' + (hh === 5 ? '<u class="hotel"></u>' : new Array(hh + 1).join('<u></u>')) + '</i>' : '';
    var icon = t.icon ? t.icon : t.t === 'card' ? (t.deck === 'bonus' ? '✦' : '?') : t.t === 'tax' ? '%' : t.t === 'go' ? '➜' : t.t === 'jail' ? '▥' : t.t === 'park' ? '☀' : t.t === 'gojail' ? '⚑' : '';
    var sub = t.price ? (own ? '' : fm(t.price)) : t.amt ? fm(t.amt) : t.t === 'park' && S.set.pot && S.pot ? fm(S.pot) : '';
    return '<button type="button" class="tile s-' + side + ' k-' + t.t + (t.deck ? ' d-' + t.deck : '') + (own ? ' owned' : '') + (S.mort[i] ? ' mort' : '') + (S.pend && S.pend.pos === i ? ' hot' : '') + '" style="grid-row:' + rc[0] + ';grid-column:' + rc[1] + (own ? ';--own:' + own.color : '') + '" data-act="tile" data-i="' + i + '">' +
      band + '<span class="tb">' + (icon ? '<span class="ic">' + icon + '</span>' : '') + '<span class="nm">' + esc(t.name) + '</span>' + (sub ? '<span class="pr">' + sub + '</span>' : '') + '</span>' + (toks ? '<span class="toks">' + toks + '</span>' : '') + '</button>';
  }
  function syncTokens() {
    var moving = false;
    S.players.forEach(function (p) {
      var s0 = shown[p.id];
      if (s0 === undefined || S.phase !== 'play' || p.out) { shown[p.id] = p.pos; return; }
      if (s0 === p.pos) return;
      if (p.jail > 0 || (p.pos - s0 + 40) % 40 > 12) { shown[p.id] = p.pos; return; }
      shown[p.id] = (s0 + 1) % 40; moving = true;
    });
    return moving;
  }
  function drawTiles() { var h = ''; for (var i = 0; i < 40; i++) h += tileHTML(i); put('tiles', h); }
  function stepTokens() { animT = null; if (!S) return; var m = syncTokens(); drawTiles(); if (m) animT = setTimeout(stepTokens, 110); }

  function centerHTML() {
    var P = S.players, h = '', B = E.BOARDS[S.board];
    if (S.phase === 'lobby') {
      h = '<p class="eyebrow">Warteraum · ' + B.title + '</p><div class="slots">' + P.map(function (p) { return '<span class="slot">' + pfig(p) + '<b>' + esc(p.name) + '</b><small>' + (p.bot ? 'Bot' : p.id === S.host ? 'Gastgeber' : 'bereit') + '</small></span>'; }).join('');
      for (var k = P.length; k < S.set.max; k++) h += '<span class="slot empty"><i></i><b>frei</b><small>&nbsp;</small></span>';
      h += '</div>';
      if (isHost()) h += '<div class="acts">' + btn('start', '<i class="chev"></i>Spiel starten', { cls: 'pri big', off: P.length < 2 }) + btn('addBot', 'Bot hinzufügen', { off: P.length >= S.set.max }) + '</div>' + (P.length < 2 ? '<p class="mute sm">Mindestens zwei Spieler. Schick den Link links an deine Freunde oder füge einen Bot hinzu.</p>' : '');
      else h += '<p class="mute">' + (myIdx() < 0 ? 'Du schaust zu.' : 'Der Gastgeber startet das Spiel, sobald alle da sind.') + '</p>';
      return h;
    }
    h += '<div class="dice">' + pips(S.dice[0]) + pips(S.dice[1]) + '</div>';
    if (S.phase === 'over') { var w = P[S.winner]; return h + '<p class="turn">' + (w ? pfig(w) + '<b style="color:' + w.color + '">' + esc(w.name) + '</b> gewinnt!' : 'Spiel beendet') + '</p><div class="acts">' + (isHost() ? btn('again', 'Neue Runde', { cls: 'pri big' }) : '') + btn('leave', 'Zum Hauptmenü') + '</div>'; }
    var cur = P[S.turn], acts = '';
    if (S.pend && S.pend.k === 'auc') {
      var A = S.pend, t = T[A.pos], mi = myIdx(), me = P[mi];
      h += '<div class="auc"><p><span class="lbl">Versteigerung</span><b>' + esc(E.plain(t.name)) + '</b> <span class="mute">Listenpreis ' + fm(t.price) + '</span></p><p class="bid">' + (A.by >= 0 ? fm(A.bid) + ' <span class="mute">von ' + esc(P[A.by].name) + '</span>' : 'Noch kein Gebot') + '<span id="cd" class="cd"></span></p>';
      if (me && !me.out) { h += '<div class="acts">'; [10, 50, 100].forEach(function (inc) { h += btn('bid', '+' + inc, { data: { amount: A.bid + inc }, off: A.by === mi || me.cash < A.bid + inc }); }); h += '</div>'; }
      h += '</div>';
    } else if (ctl(S.turn)) {
      var p = cur;
      if (p.cash < 0) h += '<p class="warn">Du bist ' + fm(-p.cash) + ' im Minus. Verkaufe Häuser, nimm Hypotheken auf oder handle, bis du wieder im Plus bist.</p>';
      if (S.pend && S.pend.k === 'buy') { var tb = T[S.pend.pos]; acts += btn('buyTile', esc(E.plain(tb.name)) + ' kaufen · ' + fm(tb.price), { cls: 'pri big', off: p.cash < tb.price }) + btn('pass', S.set.auction ? 'Versteigern lassen' : 'Nicht kaufen'); }
      else if (!S.rolled && p.cash >= 0) { acts += btn('roll', 'Würfeln', { cls: 'pri big' }); if (p.jail) acts += btn('payJail', 'Kaution zahlen (' + fm(50) + ')', { off: p.cash < 50 }); }
      else if (S.rolled && p.cash >= 0) acts += btn('end', 'Zug beenden', { cls: 'pri big' });
      if (p.cash < 0) acts += btn('bankrupt', 'Bankrott erklären', { cls: 'danger' });
      h += '<div class="acts">' + acts + '</div>';
      if (ui.hack && isHost() && !S.rolled && !S.pend) {
        h += '<div class="hx">'; [0, 1].forEach(function (d) { h += '<span>'; for (var n = 1; n <= 6; n++) h += '<button type="button" data-act="hd" data-d="' + d + '" data-n="' + n + '"' + (ui.hd[d] === n ? ' class="on"' : '') + '>' + n + '</button>'; h += '</span>'; }); h += '</div>';
      }
    } else h += '<p class="turn">' + pfig(cur) + '<b style="color:' + cur.color + '">' + esc(cur.name) + '</b> ist am Zug' + (cur.jail ? ' (im Gefängnis)' : '') + '</p>';
    if (S.card) h += '<p class="card ' + S.card.d + '"><span>' + (S.card.d === 'bonus' ? 'Bonus' : 'Ereignis') + '</span>' + esc(S.card.x) + '</p>';
    h += '<ol class="log">' + S.log.slice(-5).reverse().map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol>';
    return h;
  }

  /* ---------- Spalten ---------- */
  function leftHTML() {
    var url = location.origin + '/room/' + code, says = S.chat || [];
    return '<section class="box"><h2>Freunde einladen</h2><div class="share"><input id="in-url" readonly value="' + esc(url) + '" aria-label="Einladungslink">' + btn('copy', 'Kopieren', { cls: 'pri' }) + '</div>' +
      '<p class="mute sm">Wer den Link öffnet, landet direkt in diesem Raum. Ein Konto braucht niemand.</p>' + (S.phase !== 'lobby' ? btn('rules', 'Regeln dieses Raums ansehen', { cls: 'ghost' }) : '') + '</section>' +
      '<section class="box chat"><h2>Chat</h2><ol class="feed" id="feed">' + (says.length ? says.map(function (l) { return '<li><b style="color:' + (E.PLAYER_COLORS.indexOf(l.c) >= 0 ? l.c : '') + '">' + esc(l.n) + '</b>' + esc(l.x) + '</li>'; }).join('') : '<li class="none">Noch keine Nachrichten</li>') + '</ol>' +
      (myIdx() >= 0 ? '<div class="share"><input id="in-chat" maxlength="140" autocomplete="off" placeholder="Schreib etwas …" value="' + esc(ui.chat) + '" aria-label="Nachricht">' + btn('chat', 'Senden') + '</div>' : '') + '</section>';
  }
  var RULES = [['max', 'Maximale Spieler', 'Wie viele dem Raum beitreten können', [2, 3, 4, 5, 6, 7, 8]], ['priv', 'Privater Raum', 'Nur über den Link erreichbar, nicht unter „Alle Räume“'],
    ['board', 'Karte', 'Städte, Gruppen und Währung des Bretts', Object.keys(E.BOARDS)], ['cash', 'Startgeld', 'Womit jeder ins Spiel geht', [500, 1000, 1500, 2000, 2500, 3000]],
    ['doubleSet', 'Doppelte Miete bei voller Gruppe', 'Wer eine ganze Farbgruppe hält, kassiert ohne Häuser doppelt'], ['pot', 'Urlaubskasse', 'Steuern und Strafen sammeln sich und gehen an den, der auf Urlaub landet'],
    ['auction', 'Versteigerung', 'Was nicht gekauft wird, geht an den Höchstbietenden'], ['jailNoRent', 'Keine Miete im Gefängnis', 'Wer sitzt, kassiert in der Zeit nichts'],
    ['mortgage', 'Hypotheken', 'Städte für 50 % des Preises beleihen, dafür keine Miete'], ['evenBuild', 'Gleichmäßig bauen', 'Häuser müssen in einer Farbgruppe gleich verteilt werden'],
    ['shuffle', 'Reihenfolge auslosen', 'Beim Start wird gelost, wer anfängt']];
  function rulesHTML(edit) {
    return '<div class="rules">' + RULES.map(function (r) {
      var k = r[0], v = k === 'board' ? S.board : S.set[k], c;
      if (r[3]) c = edit ? '<select id="set-' + k + '" data-set="' + k + '" aria-label="' + esc(r[1]) + '">' + r[3].map(function (o) { return '<option value="' + o + '"' + (o === v ? ' selected' : '') + (k === 'max' && o < S.players.length ? ' disabled' : '') + '>' + (k === 'board' ? E.BOARDS[o].title : k === 'cash' ? fm(o) : o) + '</option>'; }).join('') + '</select>' : '<b class="val">' + (k === 'board' ? E.BOARDS[v].title : k === 'cash' ? fm(v) : v) + '</b>';
      else c = '<button type="button" class="tog' + (v ? ' on' : '') + '" role="switch" aria-checked="' + !!v + '" aria-label="' + esc(r[1]) + '" data-act="set" data-k="' + k + '" data-val="' + (v ? 0 : 1) + '"' + (edit ? '' : ' disabled') + '><i></i></button>';
      return '<div class="rule"><div><b>' + r[1] + '</b><span>' + r[2] + '</span></div>' + c + '</div>';
    }).join('') + '</div>';
  }
  function rightHTML() {
    var P = S.players, mi = myIdx(), h = '';
    if (S.phase === 'lobby') {
      var m = P[mi];
      if (m) h += '<section class="box mecard">' + pfig(m, 'lg') + '<div><b>' + esc(m.name) + '</b>' + (isHost() ? '<span class="badge gold">Gastgeber</span>' : '') + '</div>' + btn('look', 'Aussehen ändern') + '</section>';
      h += '<section class="box"><h2>Spielregeln</h2>' + (isHost() ? '' : '<p class="mute sm">Nur der Gastgeber kann die Regeln ändern.</p>') + rulesHTML(isHost()) + '</section>';
      if (isHost() && P.length > 1) h += '<section class="box"><h2>Mitspieler</h2><ul class="pl">' + P.map(function (p, pi) { return '<li>' + pfig(p) + '<span class="pn">' + esc(p.name) + '</span>' + (p.id !== S.host ? '<button type="button" class="x" data-act="kick" data-i="' + pi + '" aria-label="' + esc(p.name) + ' entfernen">×</button>' : '') + '</li>'; }).join('') + '</ul></section>';
      return h + btn('leave', 'Raum verlassen', { cls: 'ghost wide' });
    }
    h += '<section class="box"><ul class="pl">' + P.map(function (p, pi) {
      return '<li class="' + (p.out ? 'out' : '') + (S.phase === 'play' && pi === S.turn ? ' cur' : '') + '">' + pfig(p) + '<span class="pn">' + esc(p.name) + (p.id === S.host ? '<i class="crown" title="Gastgeber"></i>' : '') + (p.bot ? '<em>Bot</em>' : p.away ? '<em>weg</em>' : '') + '</span><span class="cash' + (p.cash < 0 ? ' neg' : '') + '">' + (p.out ? 'bankrott' : fm(p.cash)) + '</span></li>';
    }).join('') + '</ul></section>';
    var m2 = P[mi], playing = S.phase === 'play' && m2 && !m2.out;
    if (playing) h += '<div class="rowend">' + btn('bankrupt', 'Aufgeben', { cls: 'danger', data: { ask: 1 } }) + '</div>';
    h += '<section class="box"><div class="hrow"><h2>Handel</h2>' + (playing ? btn('trade', '+ Erstellen', { cls: 'pri sm' }) : '') + '</div>';
    var tr = S.trades.filter(function (x) { return x.to === mi || x.from === mi; });
    h += tr.length ? tr.map(function (x) {
      return '<div class="trade"><p><span class="lbl">' + esc(P[x.from].name) + ' gibt</span>' + (x.gc ? fm(x.gc) + ' ' : '') + x.gp.map(chip).join(', ') + (!x.gc && !x.gp.length ? 'nichts' : '') + '</p><p><span class="lbl">' + esc(P[x.to].name) + ' gibt</span>' + (x.rc ? fm(x.rc) + ' ' : '') + x.rp.map(chip).join(', ') + (!x.rc && !x.rp.length ? 'nichts' : '') + '</p><div class="acts l">' +
        (x.to === mi ? btn('tAccept', 'Annehmen', { cls: 'pri sm', data: { id: x.id } }) + btn('tDecline', 'Ablehnen', { cls: 'sm', data: { id: x.id } }) : btn('tDecline', 'Zurückziehen', { cls: 'sm', data: { id: x.id } })) + '</div></div>';
    }).join('') : '<p class="mute sm">Keine offenen Angebote.</p>';
    h += '</section>';
    if (m2) {
      var mine = []; T.forEach(function (t, i) { if (S.own[i] === mi) mine.push(i); });
      h += '<section class="box"><h2>Mein Besitz (' + mine.length + ')</h2>' + (mine.length ? '<ul class="props">' + mine.map(function (i) { var hh = S.hs[i] || 0; return '<li><button type="button" data-act="tile" data-i="' + i + '">' + chip(i) + '<span class="mute">' + (S.mort[i] ? 'Hypothek' : hh === 5 ? 'Hotel' : hh ? hh + ' H.' : '') + '</span></button></li>'; }).join('') + '</ul>' : '<p class="mute sm">Noch nichts gekauft.</p>') + '</section>';
    }
    return h + btn('leave', 'Raum verlassen', { cls: 'ghost wide', data: { ask: playing ? 1 : '' } });
  }

  /* ---------- Dialoge ---------- */
  function dlg(title, body, cls, color) { return '<div class="dlg ' + (cls || '') + '" role="dialog" aria-label="' + esc(title) + '"><div class="dh"' + (color ? ' style="background:' + color + '"' : '') + '><b>' + esc(title) + '</b><button type="button" class="x" data-act="close" aria-label="Schließen">×</button></div><div class="db">' + body + '</div></div>'; }
  function lookDlg() {
    var p = prof(), taken = S && S.phase === 'lobby' ? S.players.filter(function (q) { return q.id !== pid; }).map(function (q) { return q.color; }) : [];
    return dlg('Dein Aussehen', '<div class="lookp">' + fig(p.skin, p.color, 'xl') + '<div><label for="in-name">Spielername</label><input id="in-name" maxlength="14" autocomplete="off" placeholder="Name eingeben" value="' + esc(g.name || (acc ? acc.user : '')) + '"></div></div>' +
      '<span class="lbl">Farbe</span><div class="sw">' + E.PLAYER_COLORS.map(function (c) { return '<button type="button" data-act="color" data-c="' + c + '" style="background:' + c + '"' + (c === p.color ? ' class="on"' : '') + (taken.indexOf(c) >= 0 ? ' disabled' : '') + ' aria-label="Farbe"></button>'; }).join('') + '</div>' +
      '<span class="lbl">Figur</span><div class="skins">' + E.SKINS.filter(function (k) { return p.skins.indexOf(k.id) >= 0; }).map(function (k) { return '<button type="button" data-act="skin" data-s="' + k.id + '"' + (k.id === p.skin ? ' class="on"' : '') + '>' + fig(k.id, p.color) + '<span>' + k.name + '</span></button>'; }).join('') + '</div>' +
      '<div class="acts l">' + btn('close', 'Fertig', { cls: 'pri' }) + btn('shop', 'Mehr Figuren im Shop') + '</div>');
  }
  function shopDlg() {
    var p = prof();
    return dlg('Shop', '<div class="shoptop"><p>Münzen bekommst du fürs Spielen: 15 pro Partie, 40 extra für einen Sieg. Echtes Geld gibt es hier nicht.</p><span class="coins big"><i class="coin"></i><b>' + p.coins + '</b></span></div><div class="shop">' + E.SKINS.map(function (k) {
      var has = p.skins.indexOf(k.id) >= 0;
      return '<article class="' + (k.id === p.skin ? 'on' : '') + '">' + fig(k.id, p.color, 'xl') + '<h3>' + k.name + '</h3>' + (has ? (k.id === p.skin ? '<span class="badge">Ausgewählt</span>' : btn('skin', 'Auswählen', { cls: 'sm', data: { s: k.id } })) : btn('buy', '<i class="coin"></i>' + k.price, { cls: 'gold sm', data: { s: k.id }, off: p.coins < k.price })) + '</article>';
    }).join('') + '</div>', 'wide');
  }
  function roomsDlg() {
    var l = ui.rooms;
    return dlg('Alle Räume', (l === null ? '<p class="mute">Lade Räume …</p>' : l.length ? '<ul class="rooms">' + l.map(function (r) { return '<li><div><b>Raum von ' + esc(r.host) + '</b><span>' + esc(r.board) + ' · ' + r.n + ' von ' + r.max + ' Spielern</span></div>' + btn('joinCode', 'Beitreten', { cls: 'pri sm', data: { code: r.code } }) + '</li>'; }).join('') + '</ul>' : '<p class="mute">Gerade ist kein öffentlicher Raum offen. Erstell einfach selbst einen.</p>') +
      '<div class="acts l">' + btn('createPub', 'Öffentlichen Raum erstellen', { cls: 'pri' }) + btn('rooms', 'Aktualisieren') + '</div>');
  }
  function acctDlg() {
    var p = prof();
    if (acc) return dlg('Dein Konto', '<div class="lookp">' + fig(p.skin, p.color, 'xl') + '<div><b class="big">' + esc(acc.user) + '</b><span class="badge gold">Konto</span></div></div><div class="stats"><div><b>' + p.played + '</b><span>Spiele</span></div><div><b>' + p.wins + '</b><span>Siege</span></div><div><b>' + p.coins + '</b><span>Münzen</span></div></div><p class="mute sm">Münzen, Figuren und Statistik sind in deinem Konto gespeichert und auf jedem Gerät da.</p><div class="acts l">' + btn('close', 'Fertig', { cls: 'pri' }) + btn('logout', 'Abmelden') + '</div>');
    var reg = ui.tab === 'register';
    return dlg(reg ? 'Konto erstellen' : 'Anmelden', '<div class="seg"><button type="button" data-act="tab" data-tab="login"' + (!reg ? ' class="on"' : '') + '>Anmelden</button><button type="button" data-act="tab" data-tab="register"' + (reg ? ' class="on"' : '') + '>Neu registrieren</button></div>' +
      '<form id="authform" class="form"><label for="in-user">Benutzername</label><input id="in-user" maxlength="14" autocomplete="username" required><label for="in-pass">Passwort</label><input id="in-pass" type="password" maxlength="72" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" required>' +
      '<button type="submit" class="btn pri">' + (reg ? 'Konto erstellen' : 'Anmelden') + '</button></form><p class="mute sm">Ein Konto ist freiwillig. Als Gast spielst du genauso, nur liegen Münzen und Figuren dann in diesem Browser.</p>' +
      '<div class="stats"><div><b>' + p.played + '</b><span>Spiele</span></div><div><b>' + p.wins + '</b><span>Siege</span></div><div><b>' + p.coins + '</b><span>Münzen</span></div></div>');
  }
  function tileDlg() {
    var i = ui.sel, t = T[i]; if (!t || !t.price) return '';
    var o = S.own[i], P = S.players, hh = S.hs[i] || 0, B = E.BOARDS[S.board];
    var h = '<p>' + (t.t === 'prop' ? '<span class="lbl">' + esc(B.gn[t.g]) + '</span>' : '') + (o === undefined ? 'Preis ' + fm(t.price) : 'Gehört <b style="color:' + P[o].color + '">' + esc(P[o].name) + '</b>') + (S.mort[i] ? ' · mit Hypothek belastet' : '') + '</p><table>';
    if (t.t === 'prop') { ['Miete', '1 Haus', '2 Häuser', '3 Häuser', '4 Häuser', 'Hotel'].forEach(function (l, k) { h += '<tr' + (o !== undefined && hh === k ? ' class="on"' : '') + '><td>' + l + '</td><td>' + fm(t.rent[k]) + '</td></tr>'; }); h += (S.set.doubleSet ? '<tr><td>Ganze Gruppe ohne Häuser</td><td>' + fm(t.rent[0] * 2) + '</td></tr>' : '') + '<tr><td>Haus oder Hotel bauen</td><td>' + fm(t.house) + '</td></tr>'; }
    else if (t.t === 'air') [1, 2, 3, 4].forEach(function (n) { h += '<tr><td>' + n + ' im Besitz</td><td>' + fm(25 * Math.pow(2, n - 1)) + '</td></tr>'; });
    else h += '<tr><td>1 Werk</td><td>4 × Würfelsumme</td></tr><tr><td>2 Werke</td><td>10 × Würfelsumme</td></tr>';
    if (S.set.mortgage) h += '<tr><td>Hypothek bringt</td><td>' + fm(t.price / 2) + '</td></tr><tr><td>Hypothek ablösen</td><td>' + fm(Math.ceil(t.price * 0.55)) + '</td></tr>';
    h += '</table>';
    if (S.phase === 'play' && o !== undefined && o === S.turn && ctl(o) && !(S.pend && S.pend.k === 'auc')) {
      var p = P[o], grp = t.t === 'prop' ? E.groupOf(T, t.g) : [i], hs = grp.map(function (j) { return S.hs[j] || 0; }), anyH = hs.some(function (x) { return x > 0; }), anyM = grp.some(function (j) { return S.mort[j]; }), ev = S.set.evenBuild;
      h += '<div class="acts l">';
      if (t.t === 'prop') h += btn('build', hh === 4 ? 'Hotel bauen' : 'Haus bauen', { cls: 'pri', data: { pos: i }, off: !E.ownsSet(S, T, o, t.g) || anyM || hh >= 5 || p.cash < t.house || (ev && hh > Math.min.apply(null, hs)) }) + btn('sellH', 'Haus verkaufen (+' + fm(t.house / 2) + ')', { data: { pos: i }, off: hh < 1 || (ev && hh < Math.max.apply(null, hs)) });
      if (S.set.mortgage) h += S.mort[i] ? btn('unmort', 'Hypothek ablösen', { data: { pos: i }, off: p.cash < Math.ceil(t.price * 0.55) }) : btn('mort', 'Hypothek aufnehmen', { data: { pos: i }, off: anyH });
      h += '</div>';
      if (t.t === 'prop' && !E.ownsSet(S, T, o, t.g)) h += '<p class="mute sm">Bauen kannst du erst, wenn dir die ganze Gruppe „' + esc(B.gn[t.g]) + '“ gehört.</p>';
    } else if (o !== undefined && ctl(o)) h += '<p class="mute sm">Bauen und Hypotheken gehen, wenn du am Zug bist.</p>';
    return dlg(E.plain(t.name), h, '', t.t === 'prop' ? E.GROUP_COLORS[t.g] : '');
  }
  function tradeDlg() {
    var tr = ui.trade, m = myIdx(), P = S.players, others = []; P.forEach(function (p, pi) { if (pi !== m && !p.out) others.push(pi); });
    if (m < 0 || !others.length) return '';
    if (others.indexOf(tr.to) < 0) tr.to = others[0];
    var h = '<span class="lbl">Handelspartner</span><div class="seg">' + others.map(function (pi) { return '<button type="button" data-act="tto" data-i="' + pi + '"' + (tr.to === pi ? ' class="on"' : '') + '>' + pfig(P[pi]) + esc(P[pi].name) + '</button>'; }).join('') + '</div><div class="tcols">';
    [['g', m, 'Du gibst'], ['r', tr.to, 'Du bekommst']].forEach(function (s) {
      var list = []; T.forEach(function (t, i) { if (E.tradable(S, T, i, s[1])) list.push(i); });
      h += '<div><h3>' + s[2] + '</h3><label for="in-t' + s[0] + 'c">Geld (max. ' + fm(Math.max(0, P[s[1]].cash)) + ')</label><input id="in-t' + s[0] + 'c" type="number" min="0" step="10" inputmode="numeric" value="' + (tr[s[0] + 'c'] || '') + '"><div class="tp">' +
        (list.length ? list.map(function (i) { return '<button type="button" data-act="tp" data-s="' + s[0] + '" data-i="' + i + '"' + (tr[s[0] + 'p'].indexOf(i) >= 0 ? ' class="on"' : '') + '>' + chip(i) + '</button>'; }).join('') : '<p class="mute sm">Nichts Handelbares.</p>') + '</div></div>';
    });
    return dlg('Handel vorschlagen', h + '</div><div class="acts l">' + btn('tSend', 'Vorschlag senden', { cls: 'pri' }) + btn('close', 'Abbrechen') + '</div>', 'wide');
  }
  function modalHTML() {
    if (ui.modal === 'look') return lookDlg(); if (ui.modal === 'shop') return shopDlg(); if (ui.modal === 'rooms') return roomsDlg(); if (ui.modal === 'acct') return acctDlg();
    if (!S) return '';
    if (ui.modal === 'rules') return dlg('Regeln dieses Raums', rulesHTML(false));
    if (ui.trade) return tradeDlg(); if (ui.sel >= 0) return tileDlg();
    return '';
  }

  function render() {
    var p = prof(), inGame = !!S;
    $('menu').hidden = inGame; $('game').hidden = !inGame; document.body.classList.toggle('ingame', inGame);
    $('coins').textContent = p.coins;
    put('acct', fig(p.skin, p.color) + '<span>' + esc(p.name || 'Gast') + '</span><em>' + (acc ? 'Konto' : 'Anmelden') + '</em>');
    $('logo').classList.toggle('hk', !!(ui.hack && isHost()));
    if (!inGame) put('menuc', menuHTML());
    else {
      if (!animT && syncTokens()) animT = setTimeout(stepTokens, 110);
      drawTiles(); put('center', centerHTML()); put('left', leftHTML()); put('right', rightHTML());
      if (S.rn && S.rn !== lastRn) { lastRn = S.rn; var dc = document.querySelector('#center .dice'); if (dc) dc.classList.add('roll'); }
      var fd = $('feed'); if (fd) fd.scrollTop = fd.scrollHeight;
    }
    var d = modalHTML(); put('modal', d); $('modal').hidden = !d;
  }
  setInterval(function () { var el = $('cd'); if (el && S && S.pend && S.pend.k === 'auc') el.textContent = Math.max(0, Math.ceil((S.pend.end - Date.now()) / 1000)) + ' s'; }, 250);
  setInterval(function () { if (ui.modal === 'rooms') send({ t: 'rooms' }); }, 3000);

  /* ---------- Eingaben ---------- */
  function closeAll() { ui.modal = null; ui.sel = -1; ui.trade = null; }
  function sendChat() { var x = ui.chat.trim(); if (!x) return; ui.chat = ''; last.left = null; act({ t: 'chat', x: x }); render(); var c = $('in-chat'); if (c) c.focus(); }
  document.addEventListener('input', function (e) {
    var id = e.target.id, v = e.target.value;
    if (id === 'in-name') { g.name = v.slice(0, 14); save(); last.menuc = null; last.modal = null; last.acct = null; }
    else if (id === 'in-chat') { ui.chat = v; last.left = null; }
    else if (ui.trade && id === 'in-tgc') { ui.trade.gc = Math.max(0, Math.floor(+v) || 0); last.modal = null; }
    else if (ui.trade && id === 'in-trc') { ui.trade.rc = Math.max(0, Math.floor(+v) || 0); last.modal = null; }
  });
  document.addEventListener('change', function (e) {
    var k = e.target.dataset && e.target.dataset.set; if (!k) return;
    act({ t: 'set', k: k, val: k === 'board' ? e.target.value : +e.target.value });
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'authform') send({ t: ui.tab === 'register' ? 'register' : 'login', user: $('in-user').value.trim(), pass: $('in-pass').value });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && (ui.modal || ui.sel >= 0 || ui.trade)) { closeAll(); render(); return; }
    if (e.key === 'Enter' && e.target.id === 'in-chat') { sendChat(); return; }
    if (e.key === 'Enter' && e.target.id === 'in-name') { closeAll(); render(); return; }
    if (ui.hack && isHost() && /^[1-6]$/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (!ui.hd[0] || ui.hd[1]) ui.hd = [+e.key, 0]; else ui.hd[1] = +e.key; render(); }
  });
  document.addEventListener('click', function (e) {
    if (e.target.id === 'modal') { if (ui.modal === 'look' && S && S.phase === 'lobby') act(Object.assign({ t: 'look' }, lookMsg())); closeAll(); render(); return; }
    if (e.target.closest('#logo')) {
      var now = Date.now(); ui.taps = now - ui.tapAt < 600 ? ui.taps + 1 : 1; ui.tapAt = now;
      if (ui.taps >= 5 && isHost()) { ui.taps = 0; ui.hack = !ui.hack; ui.hd = [0, 0]; render(); }
      return;
    }
    var el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    var a = el.dataset.act, ds = el.dataset, p = prof();
    if (ds.ask && ds.sure !== '1') { ds.sure = '1'; el.textContent = a === 'leave' ? 'Wirklich? Du gehst damit bankrott.' : 'Wirklich aufgeben?'; return; }
    switch (a) {
      case 'play': send(Object.assign({ t: 'play' }, lookMsg())); break;
      case 'create': send(Object.assign({ t: 'create', priv: true }, lookMsg())); break;
      case 'createPub': send(Object.assign({ t: 'create', priv: false }, lookMsg())); break;
      case 'bots': send(Object.assign({ t: 'create', priv: true, bots: 3 }, lookMsg())); break;
      case 'joinInvite': code = invite; send(Object.assign({ t: 'join', code: invite }, lookMsg())); break;
      case 'joinCode': code = ds.code; send(Object.assign({ t: 'join', code: ds.code }, lookMsg())); break;
      case 'noInvite': invite = ''; try { history.replaceState(null, '', '/'); } catch (x) { } render(); break;
      case 'rooms': ui.modal = 'rooms'; ui.rooms = ui.rooms || null; send({ t: 'rooms' }); render(); break;
      case 'leave': send({ t: 'leave' }); break;
      case 'look': case 'shop': case 'acct': case 'rules': ui.modal = a; ui.sel = -1; ui.trade = null; last.modal = null; render(); break;
      case 'close': if (ui.modal === 'look' && S && S.phase === 'lobby') act(Object.assign({ t: 'look' }, lookMsg())); closeAll(); render(); break;
      case 'tab': ui.tab = ds.tab; render(); break;
      case 'logout': send({ t: 'logout', token: g.token, gid: g.gid }); g.token = ''; save(); closeAll(); break;
      case 'color': setLook(ds.c, p.skin); render(); break;
      case 'skin': if (p.skins.indexOf(ds.s) >= 0) { setLook(p.color, ds.s); render(); } break;
      case 'buy':
        var sk = E.SKINS.filter(function (k) { return k.id === ds.s; })[0]; if (!sk) break;
        if (acc) send({ t: 'buy', skin: sk.id });
        else if (g.coins >= sk.price && g.skins.indexOf(sk.id) < 0) { g.coins -= sk.price; g.skins.push(sk.id); setLook(g.color, sk.id); toast(sk.name + ' gehört jetzt dir.'); render(); }
        break;
      case 'copy':
        var url = location.origin + '/room/' + code;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link kopiert. Schick ihn deinen Freunden.'); }, function () { var i = $('in-url'); i.focus(); i.select(); toast('Markiert. Kopiere den Link mit Strg+C.'); });
        break;
      case 'chat': sendChat(); break;
      case 'addBot': case 'start': case 'again': act({ t: a }); break;
      case 'kick': act({ t: 'kick', i: +ds.i }); break;
      case 'set': act({ t: 'set', k: ds.k, val: ds.val === '1' }); break;
      case 'tile': if (S && T[+ds.i].price) { ui.sel = +ds.i; ui.trade = null; ui.modal = null; render(); } break;
      case 'hd': ui.hd[+ds.d] = ui.hd[+ds.d] === +ds.n ? 0 : +ds.n; render(); break;
      case 'trade': ui.trade = { to: -1, gc: 0, rc: 0, gp: [], rp: [] }; ui.sel = -1; ui.modal = null; render(); break;
      case 'tto': ui.trade.to = +ds.i; ui.trade.rp = []; ui.trade.rc = 0; render(); break;
      case 'tp': var arr = ui.trade[ds.s + 'p'], ix = arr.indexOf(+ds.i); if (ix >= 0) arr.splice(ix, 1); else arr.push(+ds.i); render(); break;
      case 'tSend': var tr = ui.trade; ui.trade = null; act({ t: 'tOffer', to: tr.to, gc: tr.gc, rc: tr.rc, gp: tr.gp, rp: tr.rp }); render(); break;
      case 'bid': act({ t: 'bid', amount: +ds.amount }); break;
      case 'tAccept': case 'tDecline': act({ t: a, id: +ds.id }); break;
      case 'build': case 'sellH': case 'mort': case 'unmort': act({ t: a, pos: +ds.pos }); break;
      case 'roll':
        var r = { t: 'roll' }; if (ui.hack && isHost() && ui.hd[0] && ui.hd[1]) { r.dice = ui.hd.slice(); ui.hd = [0, 0]; } act(r); break;
      case 'pass': case 'end': case 'payJail': case 'bankrupt': act({ t: a }); break;
    }
  });
  /* „Kaufen“ im Spiel heißt intern buyTile, damit es sich nicht mit dem Shop-Kauf beißt. */
  document.addEventListener('click', function (e) { var el = e.target.closest('[data-act="buyTile"]'); if (el && !el.disabled) act({ t: 'buy' }); });

  render(); connect();
})();
