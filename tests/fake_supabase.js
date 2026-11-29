/* Supabase FALSO em memória para os testes locais do TULPA RPG (validar.py).
   Nada sai da máquina. Papel escolhido por window.__FAKE_ROLE ('master' | 'player'). */
(function () {
  'use strict';
  var NOW = function () { return new Date().toISOString(); };
  var ROLE = window.__FAKE_ROLE || 'master';
  var GM = 'u-gm', P1 = 'u-p1', P2 = 'u-p2', CID = 'camp-1';
  var USERS = {
    master: { id: GM, email: 'mestre@teste.local', user_metadata: { display_name: 'Mestre Teste' } },
    player: { id: P1, email: 'jogador@teste.local', user_metadata: { display_name: 'Jogadora Teste' } },
    player2: { id: P2, email: 'rafael@teste.local', user_metadata: { display_name: 'Rafael' } }
  };
  var user = USERS[ROLE];
  var chars = [
    { id: 'ch-1', owner_id: P1, owner_label: 'Jogadora Teste', name: 'Helena Prado', stage: 3 },
    { id: 'ch-2', owner_id: P2, owner_label: 'Rafael', name: 'Dr. Caio Montenegro de Albuquerque', stage: 2 },
    { id: 'ch-3', owner_id: GM, owner_label: 'Mestre', name: 'Sombra do Porão', stage: 4 }
  ];
  var DB = {
    profiles: [
      { id: GM, display_name: 'Mestre Teste', role: 'master' },
      { id: P1, display_name: 'Jogadora Teste', role: 'player' },
      { id: P2, display_name: 'Rafael', role: 'player' }
    ],
    campaigns: [{ id: CID, name: 'Ecos de Ribeirão', description: 'Campanha falsa de teste', invite_code: 'ABC123', created_by: GM, created_at: NOW(), updated_at: NOW() }],
    campaign_members: [
      { campaign_id: CID, user_id: GM, role: 'master' },
      { campaign_id: CID, user_id: P1, role: 'player' },
      { campaign_id: CID, user_id: P2, role: 'player' }
    ],
    characters: chars.map(function (c) {
      return { id: c.id, campaign_id: CID, owner_id: c.owner_id, owner_label: c.owner_label, in_scene: true, created_at: NOW(), updated_at: NOW(),
        public_data: { name: c.name, stage: c.stage, vital: 12, lucidity: 10, essence: 10 } };
    }),
    character_sheets: chars.map(function (c) {
      var px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      return { character_id: c.id, sheet_data: Object.assign({ name: c.name, stage: c.stage, vital: 12, lucidity: 10, essence: 10 }, window.__FAKE_NOPHOTO ? {} : { avatar: px, tokenAvatar: px }), vocations: null, tracks: null, updated_by: c.owner_id, updated_at: NOW() };
    }),
    campaign_runtime: [{ campaign_id: CID, combat_state: {} }],
    campaign_reflex_rolls: [],
    campaign_rolls: [],
    campaign_items: [],
    campaign_blobs: [],
    campaign_store: [{
      id: 'st-1', campaign_id: CID, key: 'state', kind: 'state', audience: null, created_by: GM, created_at: NOW(), updated_at: NOW(),
      value: { v: 1, rev: 5, speaker: { mode: 'narrator', charId: null }, map: null, mapCfg: {},
        tokens: [
          { id: 'tk-1', charId: 'ch-1', x: 3, y: 3 },
          { id: 'tk-2', charId: 'ch-2', x: 5, y: 4 },
          { id: 'tk-3', charId: 'ch-3', x: 9, y: 6 }
        ],
        cam: { x: .5, y: .5, z: 1 }, fog: { on: false, open: [] }, music: null, playlist: [], pause: { on: false, since: 0 }, call: { on: false, id: '', whisper: null } }
    }]
  };
  var chans = [], stats = { queries: 0, byTable: {} }, seq = 0;
  /* Onda 2: ponte entre abas/usuários (o teste drena a outbox de uma página e entrega nas outras) */
  var outbox = [], remotePres = {};
  try {
    var seed = JSON.parse(localStorage.getItem('__fake_seed') || 'null');
    if (seed) { if (seed.campaign_store) DB.campaign_store = seed.campaign_store; if (seed.campaign_blobs) DB.campaign_blobs = seed.campaign_blobs; }
  } catch (e) {}
  /* o teste pode "recarregar" a página mantendo o banco, como no servidor real (onda7.py) */
  try {
    var kept = JSON.parse(sessionStorage.getItem('__fake_db') || 'null');
    if (kept) { Object.assign(DB, kept); seq = 100000; sessionStorage.removeItem('__fake_db'); }
  } catch (e) {}

  function clone(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  function path(row, col) {
    var parts = String(col).split(/->>|->/), v = row;
    for (var i = 0; i < parts.length && v != null; i++) v = v[parts[i]];
    return v === undefined ? null : v;
  }
  function project(row, cols) {
    if (!cols || cols.trim() === '*') return clone(row);
    var out = {};
    cols.split(',').forEach(function (c) {
      c = c.trim(); if (!c) return;
      var m = c.split(':');
      if (m.length === 2) out[m[0]] = clone(path(row, m[1]));
      else out[c] = clone(row[c] === undefined ? null : row[c]);
    });
    return out;
  }
  function emit(table, type, row, old, quiet) {
    if (!quiet && (table === 'campaign_store' || table === 'campaign_blobs')) outbox.push({ type: 'db', table: table, op: type, row: clone(row) });
    var payload = { eventType: type, table: table, schema: 'public', new: type === 'DELETE' ? {} : clone(row), old: clone(old || (type === 'DELETE' ? row : {})) };
    chans.slice().forEach(function (ch) {
      ch.subs.forEach(function (s) {
        if (s.type !== 'postgres_changes') return;
        var f = s.filter;
        if (f.table !== table) return;
        if (f.event !== '*' && f.event !== type) return;
        if (f.filter) {
          var mm = /^([a-z_]+)=eq\.(.+)$/.exec(f.filter);
          if (mm && row && String(row[mm[1]]) !== mm[2]) return;
        }
        setTimeout(function () { if (chans.indexOf(ch) >= 0) s.cb(payload); }, 3);
      });
    });
  }
  function Query(table) {
    this.t = table; this.f = []; this.op = 'select'; this.cols = '*'; this.ord = null; this.lim = null; this.one = 0; this.body = null; this.opts = null; this.ret = false;
  }
  var Q = Query.prototype;
  Q.select = function (c) { this.cols = c || '*'; this.ret = true; return this; };
  Q.insert = function (b) { this.op = 'insert'; this.body = b; return this; };
  Q.update = function (b) { this.op = 'update'; this.body = b; return this; };
  Q.upsert = function (b, o) { this.op = 'upsert'; this.body = b; this.opts = o || {}; return this; };
  Q.delete = function () { this.op = 'delete'; return this; };
  Q.eq = function (c, v) { this.f.push(function (r) { return String(path(r, c)) === String(v); }); return this; };
  Q.neq = function (c, v) { this.f.push(function (r) { return path(r, c) !== null && String(path(r, c)) !== String(v); }); return this; };
  Q.is = function (c, v) { this.f.push(function (r) { return path(r, c) === v; }); return this; };
  Q.in = function (c, a) { this.f.push(function (r) { return a.map(String).indexOf(String(path(r, c))) >= 0; }); return this; };
  Q.like = function (c, v) { var p = String(v).replace(/%$/, ''); this.f.push(function (r) { return String(path(r, c)).indexOf(p) === 0; }); return this; };
  Q.gte = function (c, v) { this.f.push(function (r) { return path(r, c) >= v; }); return this; };
  Q.not = function () { return this; };
  Q.order = function (c, o) { this.ord = [c, !o || o.ascending !== false]; return this; };
  Q.limit = function (n) { this.lim = n; return this; };
  Q.single = function () { this.one = 1; return this; };
  Q.maybeSingle = function () { this.one = 2; return this; };
  Q.run = function () {
    var self = this, T = DB[this.t] || (DB[this.t] = []);
    stats.queries++; stats.byTable[this.t + ':' + this.op] = (stats.byTable[this.t + ':' + this.op] || 0) + 1;
    var match = function (r) { return self.f.every(function (fn) { return fn(r); }); };
    if (this.t === 'campaign_blobs' && this.op !== 'select') {
      /* como no RLS real (tulpa-mesa.sql): só o Mestre grava e apaga arquivos */
      /* com tulpa-perseus-social.sql (window.__FAKE_PSOC), cada um grava só os próprios 4 quadros */
      var own = window.__FAKE_PSOC && ownPhoto(this);
      if (user.id !== GM && !own) return { data: null, error: { code: '42501', message: 'new row violates row-level security policy' } };
      if (this.op !== 'delete' && window.__fake.failBlob > 0) { window.__fake.failBlob--; return { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }; }
    }
    /* Perseus (Onda 7): sem o SQL a tabela não existe; com ele valem as regras da migração */
    if (this.t === 'perseus_social') {
      if (!window.__FAKE_PSOC) return { data: null, error: { code: '42P01', message: 'relation "public.perseus_social" does not exist' } };
      if (window.__fake.failSocial > 0 && this.op !== 'select') { window.__fake.failSocial--; return { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }; }
      if (this.op === 'insert' || this.op === 'upsert') {
        var bad = (Array.isArray(this.body) ? this.body : [this.body]).some(function (b) { return b.author !== user.id || b.target === user.id || b.kind === 'trade' || String(b.id).indexOf(b.kind + ':' + b.target + ':' + b.author + ':') !== 0; });
        if (bad) return { data: null, error: { code: '42501', message: 'new row violates row-level security policy for table "perseus_social"' } };
      }
      if (this.op === 'delete') { var base = match; match = function (r) { return base(r) && r.kind !== 'trade' && (r.author === user.id || user.id === GM || (r.kind === 'note' && r.target === user.id)); }; }
    }
    if (this.t === 'campaign_store' && this.op !== 'select' && user.id !== GM && this.body && this.body.key === 'psocial') return { data: null, error: { code: '42501', message: 'new row violates row-level security policy' } };
    var rows = [];
    /* com window.__FAKE_SHEET_RLS o jogador só lê a própria ficha, como no banco real */
    if (this.t === 'character_sheets' && this.op === 'select' && window.__FAKE_SHEET_RLS && user.id !== GM) { var m0 = match; match = function (r) { return m0(r) && DB.characters.some(function (c) { return c.id === r.character_id && c.owner_id === user.id; }); }; }
    if (this.op === 'select') rows = T.filter(match);
    else if (this.op === 'insert' || this.op === 'upsert') {
      var keys = this.op === 'upsert' ? String((this.opts && this.opts.onConflict) || 'id').split(',') : null;
      (Array.isArray(this.body) ? this.body : [this.body]).forEach(function (b) {
        b = clone(b);
        var cur = keys ? T.filter(function (r) { return keys.every(function (k) { return String(r[k]) === String(b[k]); }); })[0] : null;
        if (cur) { Object.assign(cur, b); rows.push(cur); emit(self.t, 'UPDATE', cur); }
        else {
          if (!b.id) b.id = self.t + '-' + (++seq);
          if (!b.created_at) b.created_at = NOW();
          if (self.t === 'campaign_store' && !b.created_by) b.created_by = user.id;
          T.push(b); rows.push(b); emit(self.t, 'INSERT', b);
        }
      });
    } else if (this.op === 'update') {
      rows = T.filter(match);
      rows.forEach(function (r) { Object.assign(r, clone(self.body)); emit(self.t, 'UPDATE', r); });
    } else if (this.op === 'delete') {
      rows = T.filter(match);
      rows.forEach(function (r) { T.splice(T.indexOf(r), 1); emit(self.t, 'DELETE', r); });
    }
    if (this.ord) {
      var c = this.ord[0], asc = this.ord[1];
      rows = rows.slice().sort(function (a, b) { return (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1); });
    }
    if (this.lim != null) rows = rows.slice(0, this.lim);
    var data = rows.map(function (r) { return project(r, self.cols); });
    if (this.one) {
      if (!data.length) return { data: null, error: this.one === 1 ? { code: 'PGRST116', message: 'sem linha' } : null };
      return { data: data[0], error: null };
    }
    return { data: (this.op === 'select' || this.ret) ? data : null, error: null };
  };
  Q.then = function (ok, no) {
    var self = this;
    return new Promise(function (res) { setTimeout(function () { res(self.run()); }, window.__fake.latency); }).then(ok, no);
  };
  Q.catch = function (no) { return this.then(null, no); };

  function ownPhoto(q) {
    var re = new RegExp('^pfoto:' + user.id + ':[1-4]$');
    if (q.op === 'delete') return DB.campaign_blobs.filter(function (r) { return q.f.every(function (fn) { return fn(r); }); }).every(function (r) { return re.test(r.key); });
    return (Array.isArray(q.body) ? q.body : [q.body]).every(function (b) { return re.test(b.key) && b.audience == null && String(b.data || '').length <= 90000; });
  }
  /* cópia das validações das funções perseus_trade_* da migração */
  function sheetHas(uid, tradeId, card) {
    var seen = false, ok = DB.characters.filter(function (c) { return c.owner_id === uid; }).some(function (c) {
      var sh = DB.character_sheets.filter(function (s) { return s.character_id === c.id; })[0], x = sh && sh.sheet_data && sh.sheet_data.perseus && sh.sheet_data.perseus.x30;
      if (!x) return false; seen = true;
      return !!((x.esc && x.esc[tradeId] && x.esc[tradeId].card === card) || (x.cards && x.cards[card] >= 1));
    });
    return !seen || ok;
  }
  function tradeRpc(name, a) {
    var T = DB.perseus_social || (DB.perseus_social = []);
    var cur = T.filter(function (r) { return r.campaign_id === a.p_campaign && r.id === a.p_id; })[0];
    var err = function (m) { return { data: null, error: { code: 'P0001', message: m } }; };
    if (name === 'perseus_trade_propose') {
      if (cur) return { data: cur.value.st, error: null };
      if (a.p_to === user.id || String(a.p_id).indexOf('trade:' + a.p_to + ':' + user.id + ':') !== 0) return err('perseus: pedido invalido');
      if (T.filter(function (r) { return r.kind === 'trade' && r.author === user.id && r.value.st === 'pend'; }).length >= 5) return err('perseus: limite de propostas');
      if (!sheetHas(user.id, a.p_id, a.p_give)) return err('perseus: item indisponivel');
      var row = { campaign_id: a.p_campaign, id: a.p_id, kind: 'trade', author: user.id, target: a.p_to, value: { give: a.p_give, want: a.p_want, n: a.p_from_name, tn: a.p_to_name, st: 'pend' }, created_at: NOW(), updated_at: NOW() };
      T.push(row); emit('perseus_social', 'INSERT', row); return { data: 'pend', error: null };
    }
    if (!cur) {
      var m = /^trade:([^:]+):([^:]+):/.exec(a.p_id);
      if (a.p_action !== 'cancel' || !m || m[2] !== user.id) return err('perseus: troca nao encontrada');
      var tomb = { campaign_id: a.p_campaign, id: a.p_id, kind: 'trade', author: user.id, target: m[1], value: { st: 'cancel' }, created_at: NOW(), updated_at: NOW() };
      T.push(tomb); emit('perseus_social', 'INSERT', tomb); return { data: 'cancel', error: null };
    }
    if (cur.value.st !== 'pend') return { data: cur.value.st, error: null };
    var st = a.p_action === 'accept' && user.id === cur.target ? 'ok' : a.p_action === 'decline' && user.id === cur.target ? 'no' : a.p_action === 'cancel' && user.id === cur.author ? 'cancel' : '';
    if (!st) return err('perseus: sem permissao');
    if (st === 'ok' && !(sheetHas(cur.target, cur.id, cur.value.want) && sheetHas(cur.author, cur.id, cur.value.give))) return err('perseus: item indisponivel');
    cur.value = Object.assign({}, cur.value, { st: st }); cur.updated_at = NOW(); emit('perseus_social', 'UPDATE', cur); return { data: st, error: null };
  }
  function Channel(name, cfg) { this.name = name; this.cfg = cfg || {}; this.subs = []; this.pres = null; }
  var C = Channel.prototype;
  C.on = function (type, filter, cb) { this.subs.push({ type: type, filter: filter || {}, cb: cb }); return this; };
  C.subscribe = function (cb) { var s = this; setTimeout(function () { if (chans.indexOf(s) >= 0 && cb) cb('SUBSCRIBED'); }, 5); return this; };
  C.send = function (m) { if (m && m.type === 'broadcast') outbox.push({ type: 'bc', channel: this.name, event: m.event, payload: clone(m.payload) }); return Promise.resolve('ok'); };
  C.track = function (p) {
    var s = this; this.pres = p;
    if (p && p.uid) outbox.push({ type: 'pres', channel: this.name, key: p.uid, p: clone(p) });
    setTimeout(function () { s.subs.forEach(function (x) { if (x.type === 'presence') x.cb({}); }); }, 3);
    return Promise.resolve('ok');
  };
  C.presenceState = function () { var o = {}; if (this.pres) o[this.pres.uid] = [this.pres]; var r = remotePres[this.name] || {}; Object.keys(r).forEach(function (k) { o[k] = (o[k] || []).concat([r[k]]); }); return o; };
  function apply(msgs) {
    (msgs || []).forEach(function (m) {
      if (m.type === 'db') {
        var T = DB[m.table], i = -1;
        for (var j = 0; j < T.length; j++) if (T[j].campaign_id === m.row.campaign_id && T[j].key === m.row.key) { i = j; break; }
        if (m.op === 'DELETE') { if (i >= 0) T.splice(i, 1); }
        else if (i >= 0) Object.assign(T[i], m.row); else T.push(clone(m.row));
        emit(m.table, m.op, m.row, null, true);
      } else if (m.type === 'bc') {
        chans.slice().forEach(function (ch) { if (ch.name !== m.channel) return; ch.subs.forEach(function (s) { if (s.type === 'broadcast' && s.filter.event === m.event) setTimeout(function () { s.cb({ payload: clone(m.payload) }); }, 1); }); });
      } else if (m.type === 'pres') {
        (remotePres[m.channel] || (remotePres[m.channel] = {}))[m.key] = m.p;
        chans.slice().forEach(function (ch) { if (ch.name !== m.channel) return; ch.subs.forEach(function (s) { if (s.type === 'presence') setTimeout(function () { s.cb({}); }, 1); }); });
      }
    });
    return (msgs || []).length;
  }
  C.unsubscribe = function () { var i = chans.indexOf(this); if (i >= 0) chans.splice(i, 1); return Promise.resolve('ok'); };

  var client = {
    auth: {
      /* como na rede real, a sessão só volta depois que todos os scripts carregaram
         (o app chama openDashboard do js/06; ver relatório) */
      getSession: function () { return new Promise(function (res) { var ok = function () { res({ data: { session: { user: user } }, error: null }); };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ok, { once: true }); else ok(); }); },
      getUser: function () { return Promise.resolve({ data: { user: user }, error: null }); },
      onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
      signOut: function () { return Promise.resolve({ error: null }); }
    },
    from: function (t) { return new Query(t); },
    channel: function (n, c) { var ch = new Channel(n, c); chans.push(ch); return ch; },
    removeChannel: function (ch) { if (ch) ch.unsubscribe(); return Promise.resolve('ok'); },
    getChannels: function () { return chans; },
    rpc: function (name, args) {
      stats.queries++; stats.byTable['rpc:' + name] = (stats.byTable['rpc:' + name] || 0) + 1;
      if (window.__FAKE_PSOC && /^perseus_trade_/.test(name)) return Promise.resolve(clone(tradeRpc(name, args)));
      if (name === 'save_campaign_combat_state') {
        var r = DB.campaign_runtime[0]; r.combat_state = clone(args.p_combat_state); emit('campaign_runtime', 'UPDATE', r);
        return Promise.resolve({ data: clone(r.combat_state), error: null });
      }
      return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'function ' + name + ' not found' } });
    },
    functions: { invoke: function () { return Promise.resolve({ data: null, error: { message: 'IA indisponível no teste' } }); } }
  };
  window.__fake = { failSocial: 0, db: DB, emit: emit, channels: chans, stats: stats, latency: 4, user: user, cid: CID, client: client, outbox: outbox, apply: function (m) { return apply(m); }, failBlob: 0 };
  window.supabase = { createClient: function () { return client; } };
})();
