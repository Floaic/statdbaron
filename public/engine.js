/* Stadtbaron – Spielregeln. Dieselbe Datei läuft im Browser (window.Engine) und auf dem Server (require). */
(function (root) {
  'use strict';
  var E = {};
  E.GROUP_COLORS = ['#8a5a3c', '#5cb8e6', '#d9569b', '#f08a24', '#e0453a', '#f2c230', '#2f9e63', '#3558c9'];
  E.PLAYER_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#ffa94d', '#38d9a9', '#f783ac'];
  E.SKINS = [
    { id: 'blob', name: 'Klecks', price: 0 }, { id: 'katze', name: 'Katze', price: 60 }, { id: 'robo', name: 'Roboter', price: 80 },
    { id: 'geist', name: 'Geist', price: 100 }, { id: 'cool', name: 'Sonnenbrille', price: 120 }, { id: 'pirat', name: 'Pirat', price: 140 },
    { id: 'teufel', name: 'Teufelchen', price: 160 }, { id: 'alien', name: 'Alien', price: 200 }, { id: 'krone', name: 'Baron', price: 300 }
  ];
  E.BOARDS = {
    welt: { title: 'Weltreise', sym: '$', gn: ['Ägypten', 'Thailand', 'Spanien', 'Italien', 'Deutschland', 'Australien', 'Japan', 'USA'],
      cities: ['Alexandria', 'Kairo', 'Chiang Mai', 'Phuket', 'Bangkok', 'Sevilla', 'Valencia', 'Madrid', 'Neapel', 'Mailand', 'Rom',
        'Hamburg', 'München', 'Berlin', 'Perth', 'Melbourne', 'Sydney', 'Osaka', 'Kyoto', 'Tokio', 'Los Angeles', 'New York'],
      air: ['Flughafen Bangkok', 'Flughafen Madrid', 'Flughafen Berlin', 'Flughafen Tokio'], airIcon: '✈', util: ['Stromwerk', 'Wasserwerk'] },
    at: { title: 'Österreich', sym: '€', gn: ['Mühlviertel', 'Oberösterreich', 'Niederösterreich', 'Süden', 'Vorarlberg', 'Landeshauptstädte', 'Urlaubsorte', 'Spitze'],
      cities: ['Freistadt', 'Perg', 'Gmunden', 'Steyr', 'Wels', 'Krems', 'St. Pölten', 'Wr. Neustadt', 'Eisenstadt', 'Villach', 'Klagenfurt',
        'Feldkirch', 'Dornbirn', 'Bregenz', 'Linz', 'Graz', 'Innsbruck', 'Zell am See', 'Hallstatt', 'Kitzbühel', 'Salzburg', 'Wien'],
      air: ['Bahnhof Linz', 'Bahnhof Graz', 'Bahnhof Salzburg', 'Bahnhof Wien'], airIcon: '▣', util: ['Donaukraftwerk', 'Wasserwerk'] },
    de: { title: 'Deutschland', sym: '€', gn: ['Ruhrgebiet', 'Mitte', 'Norden', 'Sachsen & Thüringen', 'Rheinland', 'Süden', 'Metropolen', 'Hauptstadt'],
      cities: ['Bochum', 'Duisburg', 'Halle', 'Magdeburg', 'Kassel', 'Kiel', 'Rostock', 'Bremen', 'Erfurt', 'Leipzig', 'Dresden',
        'Dortmund', 'Düsseldorf', 'Köln', 'Nürnberg', 'Stuttgart', 'Freiburg', 'Frankfurt', 'Hamburg', 'München', 'Potsdam', 'Berlin'],
      air: ['Hbf Köln', 'Hbf Frankfurt', 'Hbf München', 'Hbf Berlin'], airIcon: '▣', util: ['Stadtwerke', 'Wasserwerk'] },
    eu: { title: 'Europa', sym: '€', gn: ['Portugal', 'Polen', 'Griechenland', 'Niederlande', 'Schweden', 'Schweiz', 'Frankreich', 'Großbritannien'],
      cities: ['Porto', 'Lissabon', 'Danzig', 'Krakau', 'Warschau', 'Thessaloniki', 'Santorin', 'Athen', 'Utrecht', 'Rotterdam', 'Amsterdam',
        'Malmö', 'Göteborg', 'Stockholm', 'Basel', 'Genf', 'Zürich', 'Lyon', 'Nizza', 'Paris', 'Edinburgh', 'London'],
      air: ['Flughafen Lissabon', 'Flughafen Athen', 'Flughafen Zürich', 'Flughafen London'], airIcon: '✈', util: ['Windpark', 'Wasserwerk'] },
    us: { title: 'USA', sym: '$', gn: ['Texas', 'Florida', 'Mittlerer Westen', 'Südstaaten', 'Nordwesten', 'Ostküste', 'Kalifornien', 'New York'],
      cities: ['Houston', 'Dallas', 'Tampa', 'Orlando', 'Miami', 'Detroit', 'Denver', 'Chicago', 'Nashville', 'Atlanta', 'New Orleans',
        'Portland', 'Seattle', 'Las Vegas', 'Philadelphia', 'Boston', 'Washington', 'San Diego', 'San Francisco', 'Los Angeles', 'Brooklyn', 'Manhattan'],
      air: ['Airport Dallas', 'Airport Chicago', 'Airport Seattle', 'Airport JFK'], airIcon: '✈', util: ['Solarpark', 'Wasserwerk'] }
  };
  var LAYOUT = ['go', 'p0', 'bonus', 'p0', 'tax200', 'air', 'p1', 'event', 'p1', 'p1', 'jail', 'p2', 'util', 'p2', 'p2', 'air', 'p3', 'bonus', 'p3', 'p3',
    'park', 'p4', 'event', 'p4', 'p4', 'air', 'p5', 'p5', 'util', 'p5', 'gojail', 'p6', 'p6', 'bonus', 'p6', 'air', 'event', 'p7', 'tax100', 'p7'];
  var PRICES = [60, 60, 100, 100, 120, 140, 140, 160, 180, 180, 200, 220, 220, 240, 260, 260, 280, 300, 300, 320, 350, 400];
  var HOUSE = [50, 50, 100, 100, 150, 150, 200, 200];
  var MULT = [1, 5, 15, 40, 48, 56];
  var r10 = function (n) { return Math.round(n / 10) * 10; };
  var cache = {};
  E.tiles = function (key) {
    if (cache[key]) return cache[key];
    var B = E.BOARDS[key] || E.BOARDS.welt, ci = 0, ai = 0, ui = 0, out = [];
    LAYOUT.forEach(function (k) {
      if (/^p\d$/.test(k)) {
        var g = +k[1], price = PRICES[ci], b = price / 10 - 4;
        out.push({ t: 'prop', name: B.cities[ci], g: g, price: price, house: HOUSE[g], rent: MULT.map(function (m, i) { return i ? r10(b * m) : b; }) });
        ci++;
      } else if (k === 'air') out.push({ t: 'air', name: B.air[ai++], price: 200, icon: B.airIcon });
      else if (k === 'util') out.push({ t: 'util', name: B.util[ui], price: 150, icon: ui++ ? '≈' : '⚡' });
      else if (k === 'tax200') out.push({ t: 'tax', name: 'Ein­kom­men­steuer', amt: 200 });
      else if (k === 'tax100') out.push({ t: 'tax', name: 'Lu­xus­steuer', amt: 100 });
      else if (k === 'bonus') out.push({ t: 'card', name: 'Bonus', deck: 'bonus' });
      else if (k === 'event') out.push({ t: 'card', name: 'Ereignis', deck: 'event' });
      else if (k === 'go') out.push({ t: 'go', name: 'Start' });
      else if (k === 'jail') out.push({ t: 'jail', name: 'Gefängnis' });
      else if (k === 'park') out.push({ t: 'park', name: 'Urlaub' });
      else out.push({ t: 'gojail', name: 'Ab ins Gefängnis' });
    });
    return (cache[key] = out);
  };
  E.DECKS = {
    bonus: [
      { x: 'Dein Straßenfest war ein voller Erfolg.', k: 'gain', n: 100 },
      { x: 'Die Bank hat sich zu deinen Gunsten verrechnet.', k: 'gain', n: 200 },
      { x: 'Du verkaufst alte Möbel am Flohmarkt.', k: 'gain', n: 50 },
      { x: 'Steuerrückzahlung.', k: 'gain', n: 80 },
      { x: 'Du hast Geburtstag. Alle anderen schenken dir etwas.', k: 'each', n: 20 },
      { x: 'Arztrechnung.', k: 'lose', n: 60 },
      { x: 'Der Stadtrat ruft dich zurück zum Start.', k: 'goto', n: 0 },
      { x: 'Zweiter Platz beim Stadtlauf.', k: 'gain', n: 30 }
    ],
    event: [
      { x: 'Geblitzt! Strafzettel bezahlen.', k: 'lose', n: 40 },
      { x: 'Rohrbruch: Reparaturen an deinen Gebäuden.', k: 'repair', n: 30 },
      { x: 'Falsch abgebogen: drei Felder zurück.', k: 'back', n: 3 },
      { x: 'Du wirst bei krummen Geschäften erwischt.', k: 'jail' },
      { x: 'Weiter zum nächsten Verkehrsknoten.', k: 'next' },
      { x: 'Dein Aktienpaket zahlt Dividende.', k: 'gain', n: 120 },
      { x: 'Du gewinnst ein Preisausschreiben.', k: 'gain', n: 60 },
      { x: 'Vorrücken bis zum Start.', k: 'goto', n: 0 },
      { x: 'Schulgeld für die Kinder.', k: 'lose', n: 100 },
      { x: 'Stadtfest: Du gibst eine Runde für alle aus.', k: 'pot', n: 50 }
    ]
  };

  E.newGame = function (hostId) {
    return { gid: Math.random().toString(36).slice(2, 8), v: 0, phase: 'lobby', host: hostId, board: 'welt',
      set: { cash: 1500, auction: true, pot: true, doubleSet: true, jailNoRent: false, mortgage: true, evenBuild: true, shuffle: true, max: 6, priv: true }, players: [], turn: 0, rolled: false, dbl: 0, dice: [0, 0],
      own: {}, hs: {}, mort: {}, pot: 0, pend: null, trades: [], log: [], seq: {}, tid: 1, card: null, winner: -1 };
  };
  function log(S, m) { S.log.push(m); if (S.log.length > 30) S.log.shift(); }
  function sym(S) { return (E.BOARDS[S.board] || E.BOARDS.welt).sym; }
  function fm(S, n) { return sym(S) + n; }
  E.fmt = fm;
  function alive(S) { return S.players.filter(function (p) { return !p.out; }); }
  function groupOf(T, g) { var a = []; T.forEach(function (t, i) { if (t.t === 'prop' && t.g === g) a.push(i); }); return a; }
  E.groupOf = groupOf;
  function ownsSet(S, T, pi, g) { return groupOf(T, g).every(function (i) { return S.own[i] === pi; }); }
  E.ownsSet = ownsSet;
  function countOwned(S, T, pi, type) { var n = 0; T.forEach(function (t, i) { if (t.t === type && S.own[i] === pi) n++; }); return n; }
  E.rent = function (S, T, pos, diceSum) {
    var t = T[pos], o = S.own[pos];
    if (o === undefined || S.mort[pos]) return 0;
    if (t.t === 'prop') { var h = S.hs[pos] || 0; return h ? t.rent[h] : t.rent[0] * (S.set.doubleSet !== false && ownsSet(S, T, o, t.g) ? 2 : 1); }
    if (t.t === 'air') return 25 * Math.pow(2, countOwned(S, T, o, 'air') - 1);
    if (t.t === 'util') return (diceSum || 7) * (countOwned(S, T, o, 'util') === 2 ? 10 : 4);
    return 0;
  };
  function pay(S, from, to, amt) {
    var p = S.players[from]; p.cash -= amt;
    if (to >= 0) S.players[to].cash += amt; else if (to === -2 && S.set.pot) S.pot += amt;
    if (p.cash < 0) p.debtTo = to >= 0 ? to : -1;
  }
  function jail(S, pi) { var p = S.players[pi]; p.pos = 10; p.jail = 1; S.dbl = 0; S.rolled = true; log(S, p.name + ' muss ins Gefängnis.'); }
  function moveTo(S, pi, pos, collect) {
    var p = S.players[pi];
    if (collect && pos < p.pos) { p.cash += 200; log(S, p.name + ' kommt über Start und erhält ' + fm(S, 200) + '.'); }
    p.pos = pos;
  }
  function land(S, T, pi, ctx, depth) {
    var p = S.players[pi], pos = p.pos, t = T[pos], sum = S.dice[0] + S.dice[1];
    if (t.t === 'prop' || t.t === 'air' || t.t === 'util') {
      var o = S.own[pos];
      if (o === undefined) S.pend = { k: 'buy', pos: pos };
      else if (o !== pi && !S.mort[pos] && S.set.jailNoRent && S.players[o].jail > 0) log(S, S.players[o].name + ' sitzt im Gefängnis und bekommt keine Miete.');
      else if (o !== pi && !S.mort[pos]) {
        var r = E.rent(S, T, pos, sum); pay(S, pi, o, r);
        log(S, p.name + ' zahlt ' + fm(S, r) + ' Miete an ' + S.players[o].name + ' (' + plain(t.name) + ').');
      }
    } else if (t.t === 'tax') { pay(S, pi, -2, t.amt); log(S, p.name + ' zahlt ' + fm(S, t.amt) + ' ' + plain(t.name) + '.'); }
    else if (t.t === 'gojail') jail(S, pi);
    else if (t.t === 'park') {
      if (S.set.pot && S.pot > 0) { p.cash += S.pot; log(S, p.name + ' macht Urlaub und räumt die Urlaubskasse ab: ' + fm(S, S.pot) + '.'); S.pot = 0; }
    } else if (t.t === 'card' && depth < 3) {
      var deck = E.DECKS[t.deck], c = deck[Math.floor(ctx.rng() * deck.length)];
      S.card = { d: t.deck, x: c.x, by: p.name, n: S.v };
      log(S, p.name + ' zieht: ' + c.x);
      if (c.k === 'gain') p.cash += c.n;
      else if (c.k === 'lose' || c.k === 'pot') pay(S, pi, -2, c.n);
      else if (c.k === 'each') S.players.forEach(function (q, qi) { if (qi !== pi && !q.out) { var a = Math.max(0, Math.min(c.n, q.cash)); q.cash -= a; p.cash += a; } });
      else if (c.k === 'goto') { moveTo(S, pi, c.n, true); if (c.n === 0 && p.pos === 0) { /* Startgeld kam über moveTo */ } }
      else if (c.k === 'back') { p.pos = (p.pos + 40 - c.n) % 40; land(S, T, pi, ctx, depth + 1); }
      else if (c.k === 'jail') jail(S, pi);
      else if (c.k === 'next') { var q2 = p.pos; do { q2 = (q2 + 1) % 40; } while (T[q2].t !== 'air'); moveTo(S, pi, q2, true); land(S, T, pi, ctx, depth + 1); }
      else if (c.k === 'repair') { var cost = 0; T.forEach(function (tt, i) { if (S.own[i] === pi) { var h = S.hs[i] || 0; cost += h === 5 ? c.n * 4 : h * c.n; } }); if (cost) pay(S, pi, -2, cost); }
    }
  }
  function plain(s) { return String(s).replace(/­/g, ''); }
  E.plain = plain;
  function nextTurn(S) {
    var n = S.players.length, i = S.turn;
    for (var k = 0; k < n; k++) { i = (i + 1) % n; if (!S.players[i].out) break; }
    S.turn = i; S.rolled = false; S.dbl = 0; S.pend = S.pend && S.pend.k === 'auc' ? S.pend : null;
  }
  function checkWin(S) {
    var a = alive(S);
    if (S.phase === 'play' && a.length <= 1) { S.phase = 'over'; S.winner = S.players.indexOf(a[0]); S.pend = null; S.trades = []; if (a[0]) log(S, a[0].name + ' gewinnt das Spiel!'); }
  }
  function tradable(S, T, pos, owner) {
    var t = T[pos]; if (!t || S.own[pos] !== owner) return false;
    if (t.t === 'prop') return groupOf(T, t.g).every(function (i) { return !(S.hs[i] > 0); });
    return t.t === 'air' || t.t === 'util';
  }
  E.tradable = tradable;
  function validTrade(S, T, tr) {
    var A = S.players[tr.from], B = S.players[tr.to];
    if (!A || !B || A.out || B.out || tr.from === tr.to) return false;
    if (tr.gc < 0 || tr.rc < 0 || tr.gc > A.cash || tr.rc > B.cash) return false;
    if (!tr.gp.length && !tr.rp.length && !tr.gc && !tr.rc) return false;
    return tr.gp.every(function (i) { return tradable(S, T, i, tr.from); }) && tr.rp.every(function (i) { return tradable(S, T, i, tr.to); });
  }
  var int = function (n) { n = Math.floor(+n); return isFinite(n) ? n : 0; };
  var arr = function (a) { return Array.isArray(a) ? a.slice(0, 28).map(int) : []; };

  /* Wendet eine Aktion an. Gibt true zurück, wenn sich der Zustand geändert hat. */
  E.act = function (S, a, ctx) {
    ctx = ctx || {}; ctx.rng = ctx.rng || Math.random; ctx.now = ctx.now || Date.now();
    var T = E.tiles(S.board), P = S.players, pi = a.p, p = P[pi], t, pos = int(a.pos);
    if (a.t === 'chat') {
      var msg = String(a.x || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      if (!p || !msg) return false;
      S.chat = (S.chat || []).concat({ n: p.name, c: p.color, x: msg }).slice(-40); return true;
    }
    if (S.phase === 'lobby') {
      if (a.t === 'join') {
        if (P.length >= Math.min(8, S.set.max || 8) || P.some(function (q) { return q.id === a.id; })) return false;
        var used = P.map(function (q) { return q.color; });
        var col = E.PLAYER_COLORS.indexOf(a.color) >= 0 && used.indexOf(a.color) < 0 ? a.color : E.PLAYER_COLORS.filter(function (c) { return used.indexOf(c) < 0; })[0];
        P.push({ id: a.id, name: String(a.name || 'Spieler').slice(0, 14).trim() || 'Spieler', color: col, skin: E.SKINS.some(function (k) { return k.id === a.skin; }) ? a.skin : 'blob', bot: !!a.bot, cash: 0, pos: 0, jail: 0, out: false, debtTo: -1 });
        return true;
      }
      if (a.t === 'kick') { if (!P[a.i] || P[a.i].id === S.host) return false; P.splice(a.i, 1); return true; }
      if (a.t === 'set') {
        if (a.k === 'board' && E.BOARDS[a.val]) S.board = a.val;
        else if (a.k === 'cash' && [500, 1000, 1500, 2000, 2500, 3000].indexOf(a.val) >= 0) S.set.cash = a.val;
        else if (['auction', 'pot', 'doubleSet', 'jailNoRent', 'mortgage', 'evenBuild', 'shuffle', 'priv'].indexOf(a.k) >= 0) S.set[a.k] = !!a.val;
        else if (a.k === 'max' && a.val >= Math.max(2, P.length) && a.val <= 8) S.set.max = Math.floor(a.val);
        else return false;
        return true;
      }
      if (a.t === 'look') {
        if (!p) return false;
        var taken = P.some(function (q, qi) { return qi !== pi && q.color === a.color; });
        if (E.PLAYER_COLORS.indexOf(a.color) >= 0 && !taken) p.color = a.color;
        if (E.SKINS.some(function (k) { return k.id === a.skin; })) p.skin = a.skin;
        return true;
      }
      if (a.t === 'start') {
        if (P.length < 2) return false;
        if (S.set.shuffle) for (var si = P.length - 1; si > 0; si--) { var sj = Math.floor(ctx.rng() * (si + 1)), tmp = P[si]; P[si] = P[sj]; P[sj] = tmp; }
        P.forEach(function (q) { q.cash = S.set.cash; q.pos = 0; q.jail = 0; q.out = false; q.debtTo = -1; });
        S.phase = 'play'; S.turn = 0; S.rolled = false; S.dbl = 0; S.own = {}; S.hs = {}; S.mort = {}; S.pot = 0; S.pend = null; S.trades = []; S.card = null; S.winner = -1; S.dice = [0, 0];
        S.log = ['Das Spiel beginnt' + (S.set.shuffle ? ' in ausgeloster Reihenfolge' : '') + '. ' + P[0].name + ' fängt an.'];
        return true;
      }
      return false;
    }
    if (S.phase === 'over') { if (a.t === 'again') { S.phase = 'lobby'; S.log = []; S.own = {}; S.hs = {}; S.mort = {}; S.card = null; S.pend = null; return true; } return false; }
    var auc = S.pend && S.pend.k === 'auc';
    if (a.t !== 'aucEnd' && (!p || p.out)) return false;
    var mine = S.turn === pi;

    if (a.t === 'bid') {
      var amt = int(a.amount);
      if (!auc || amt <= S.pend.bid || amt > p.cash || S.pend.by === pi) return false;
      S.pend.bid = amt; S.pend.by = pi; S.pend.end = ctx.now + 8000; return true;
    }
    if (a.t === 'aucEnd') {
      if (!auc) return false;
      var A = S.pend; t = T[A.pos];
      if (A.by >= 0 && !P[A.by].out && P[A.by].cash >= A.bid) { S.own[A.pos] = A.by; P[A.by].cash -= A.bid; log(S, P[A.by].name + ' ersteigert ' + plain(t.name) + ' für ' + fm(S, A.bid) + '.'); }
      else log(S, plain(t.name) + ' bleibt ohne Gebot bei der Bank.');
      S.pend = null; return true;
    }
    if (a.t === 'tOffer') {
      var tr = { id: S.tid++, from: pi, to: int(a.to), gc: int(a.gc), rc: int(a.rc), gp: arr(a.gp), rp: arr(a.rp) };
      if (!validTrade(S, T, tr)) return false;
      S.trades = S.trades.filter(function (x) { return x.from !== pi; }); S.trades.push(tr);
      log(S, p.name + ' schlägt ' + P[tr.to].name + ' einen Handel vor.'); return true;
    }
    if (a.t === 'tDecline' || a.t === 'tAccept') {
      var tx = S.trades.filter(function (x) { return x.id === a.id; })[0];
      if (!tx || (tx.to !== pi && !(a.t === 'tDecline' && tx.from === pi))) return false;
      S.trades = S.trades.filter(function (x) { return x !== tx; });
      if (a.t === 'tDecline') { log(S, 'Handel zwischen ' + P[tx.from].name + ' und ' + P[tx.to].name + ' abgelehnt.'); return true; }
      if (!validTrade(S, T, tx)) return true;
      P[tx.from].cash += tx.rc - tx.gc; P[tx.to].cash += tx.gc - tx.rc;
      tx.gp.forEach(function (i) { S.own[i] = tx.to; }); tx.rp.forEach(function (i) { S.own[i] = tx.from; });
      S.trades = S.trades.filter(function (x) { return validTrade(S, T, x); });
      log(S, P[tx.from].name + ' und ' + P[tx.to].name + ' schließen einen Handel ab.'); return true;
    }
    if (a.t === 'bankrupt') {
      var c = p.cash < 0 && p.debtTo >= 0 && !P[p.debtTo].out ? p.debtTo : -1;
      T.forEach(function (tt, i) { if (S.own[i] === pi) { delete S.hs[i]; if (c >= 0) S.own[i] = c; else { delete S.own[i]; delete S.mort[i]; } } });
      p.out = true; p.cash = 0;
      S.trades = S.trades.filter(function (x) { return x.from !== pi && x.to !== pi; });
      log(S, p.name + ' ist bankrott' + (c >= 0 ? '. Der Besitz geht an ' + P[c].name + '.' : '.'));
      if (auc && S.pend.by === pi) { S.pend.by = -1; S.pend.bid = 0; }
      checkWin(S);
      if (S.phase === 'play' && mine) { if (S.pend && S.pend.k === 'buy') S.pend = null; nextTurn(S); }
      return true;
    }
    if (!mine || auc) return false;

    if (a.t === 'roll') {
      if (S.rolled || S.pend || p.cash < 0) return false;
      var d = Array.isArray(a.dice) && a.dice.length === 2 && a.dice.every(function (x) { return x >= 1 && x <= 6 && x === Math.floor(x); }) ? a.dice
        : [1 + Math.floor(ctx.rng() * 6), 1 + Math.floor(ctx.rng() * 6)];
      S.dice = [d[0], d[1]]; S.rn = (S.rn || 0) + 1; var dbl = d[0] === d[1], sum = d[0] + d[1]; S.card = null;
      if (p.jail > 0) {
        S.rolled = true;
        if (dbl) { p.jail = 0; log(S, p.name + ' würfelt einen Pasch und ist frei.'); }
        else if (++p.jail > 3) { pay(S, pi, -2, 50); p.jail = 0; log(S, p.name + ' zahlt ' + fm(S, 50) + ' und verlässt das Gefängnis.'); }
        else { log(S, p.name + ' bleibt im Gefängnis (' + d[0] + ' + ' + d[1] + ').'); return true; }
        moveTo(S, pi, (p.pos + sum) % 40, true); land(S, T, pi, ctx, 0); return true;
      }
      if (dbl && ++S.dbl === 3) { log(S, p.name + ' würfelt den dritten Pasch in Folge.'); jail(S, pi); return true; }
      log(S, p.name + ' würfelt ' + d[0] + ' + ' + d[1] + '.');
      moveTo(S, pi, (p.pos + sum) % 40, true); land(S, T, pi, ctx, 0);
      S.rolled = !dbl || p.jail > 0; if (!dbl) S.dbl = 0;
      return true;
    }
    if (a.t === 'payJail') { if (!p.jail || S.rolled || p.cash < 50) return false; pay(S, pi, -2, 50); p.jail = 0; log(S, p.name + ' zahlt ' + fm(S, 50) + ' Kaution.'); return true; }
    if (a.t === 'buy') {
      if (!S.pend || S.pend.k !== 'buy') return false; t = T[S.pend.pos];
      if (p.cash < t.price) return false;
      p.cash -= t.price; S.own[S.pend.pos] = pi; S.pend = null; log(S, p.name + ' kauft ' + plain(t.name) + ' für ' + fm(S, t.price) + '.'); return true;
    }
    if (a.t === 'pass') {
      if (!S.pend || S.pend.k !== 'buy') return false;
      if (S.set.auction) { S.pend = { k: 'auc', pos: S.pend.pos, bid: 0, by: -1, end: ctx.now + 12000 }; log(S, plain(T[S.pend.pos].name) + ' wird versteigert.'); }
      else S.pend = null;
      return true;
    }
    if (a.t === 'end') { if (!S.rolled || S.pend || p.cash < 0) return false; nextTurn(S); return true; }
    t = T[pos]; if (!t || S.own[pos] !== pi) return false;
    var grp = t.t === 'prop' ? groupOf(T, t.g) : [pos], hs = function (i) { return S.hs[i] || 0; };
    if (a.t === 'build') {
      if (t.t !== 'prop' || !ownsSet(S, T, pi, t.g) || grp.some(function (i) { return S.mort[i]; }) || hs(pos) >= 5 || p.cash < t.house) return false;
      if (S.set.evenBuild !== false && hs(pos) > Math.min.apply(null, grp.map(hs))) return false;
      S.hs[pos] = hs(pos) + 1; p.cash -= t.house; log(S, p.name + ' baut in ' + plain(t.name) + (S.hs[pos] === 5 ? ' ein Hotel.' : ' ein Haus.')); return true;
    }
    if (a.t === 'sellH') {
      if (t.t !== 'prop' || hs(pos) < 1 || (S.set.evenBuild !== false && hs(pos) < Math.max.apply(null, grp.map(hs)))) return false;
      S.hs[pos] = hs(pos) - 1; p.cash += t.house / 2; return true;
    }
    if (a.t === 'mort') { if (S.set.mortgage === false || S.mort[pos] || grp.some(function (i) { return hs(i) > 0; })) return false; S.mort[pos] = 1; p.cash += t.price / 2; log(S, p.name + ' nimmt eine Hypothek auf ' + plain(t.name) + ' auf.'); return true; }
    if (a.t === 'unmort') { var cst = Math.ceil(t.price * 0.55); if (!S.mort[pos] || p.cash < cst) return false; delete S.mort[pos]; p.cash -= cst; return true; }
    return false;
  };

  /* Nächste Aktion für einen Bot, oder null. */
  E.bot = function (S, ctx) {
    if (S.phase !== 'play') return null;
    var T = E.tiles(S.board), P = S.players, i, rng = (ctx && ctx.rng) || Math.random;
    function completes(pi, pos) { var t = T[pos]; return t.t === 'prop' && groupOf(T, t.g).every(function (j) { return j === pos || S.own[j] === pi; }); }
    function has(pi, pos) { var t = T[pos]; return t.t === 'prop' && groupOf(T, t.g).some(function (j) { return j !== pos && S.own[j] === pi; }); }
    for (i = 0; i < S.trades.length; i++) {
      var tr = S.trades[i], B = P[tr.to];
      if (!B.bot && !B.away) continue;
      var give = tr.rc, get = tr.gc;
      tr.rp.forEach(function (j) { give += T[j].price * (S.mort[j] ? 0.5 : 1) * (completes(tr.from, j) ? 3 : has(tr.to, j) ? 1.6 : 1); });
      tr.gp.forEach(function (j) { get += T[j].price * (S.mort[j] ? 0.5 : 1) * (completes(tr.to, j) ? 2 : 1); });
      return { p: tr.to, t: get >= give * 1.1 ? 'tAccept' : 'tDecline', id: tr.id };
    }
    if (S.pend && S.pend.k === 'auc') {
      var A = S.pend, t = T[A.pos];
      for (i = 0; i < P.length; i++) {
        var b = P[i]; if (!(b.bot || b.away) || b.out || A.by === i) continue;
        var worth = t.price * (completes(i, A.pos) ? 1.6 : has(i, A.pos) ? 1.1 : 0.8), next = A.bid + (A.bid < t.price / 2 ? 20 : 10);
        if (next <= worth && next <= b.cash - 80 && rng() < 0.6) return { p: i, t: 'bid', amount: next };
      }
      return null;
    }
    var pi = S.turn, p = P[pi]; if (!p || !(p.bot || p.away) || p.out) return null;
    var mine = []; T.forEach(function (tt, j) { if (S.own[j] === pi) mine.push(j); });
    if (p.cash < 0) {
      var withH = mine.filter(function (j) { return S.hs[j] > 0; }).sort(function (x, y) { return S.hs[y] - S.hs[x]; });
      if (withH.length) return { p: pi, t: 'sellH', pos: withH[0] };
      var free = mine.filter(function (j) { return !S.mort[j]; }).sort(function (x, y) { return T[x].price - T[y].price; });
      if (free.length && S.set.mortgage !== false) return { p: pi, t: 'mort', pos: free[0] };
      return { p: pi, t: 'bankrupt' };
    }
    if (S.pend && S.pend.k === 'buy') {
      var tb = T[S.pend.pos];
      return { p: pi, t: p.cash - tb.price >= (completes(pi, S.pend.pos) ? 0 : 60) ? 'buy' : 'pass' };
    }
    if (!S.rolled) {
      var freeTiles = T.filter(function (tt, j) { return tt.price && S.own[j] === undefined; }).length;
      if (p.jail && p.cash > 400 && freeTiles > 6) return { p: pi, t: 'payJail' };
      return { p: pi, t: 'roll' };
    }
    var best = -1;
    mine.forEach(function (j) {
      var t2 = T[j]; if (t2.t !== 'prop' || !ownsSet(S, T, pi, t2.g)) return;
      var g = groupOf(T, t2.g), h = S.hs[j] || 0;
      if (g.some(function (q) { return S.mort[q]; }) || h >= 5 || p.cash - t2.house < 200) return;
      if (h > Math.min.apply(null, g.map(function (q) { return S.hs[q] || 0; }))) return;
      if (best < 0 || t2.price > T[best].price) best = j;
    });
    if (best >= 0) return { p: pi, t: 'build', pos: best };
    var m = mine.filter(function (j) { return S.mort[j] && p.cash - Math.ceil(T[j].price * 0.55) > 400; });
    if (m.length) return { p: pi, t: 'unmort', pos: m[0] };
    return { p: pi, t: 'end' };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.Engine = E;
})(typeof window !== 'undefined' ? window : this);
