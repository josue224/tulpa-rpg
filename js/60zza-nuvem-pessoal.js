/* ===================================================================
   TULPA · NUVEM PESSOAL
   O que antes ficava só no aparelho (Perseus do Mestre, progresso do
   Arcade e faixa do Dojo) passa a ser guardado também na nuvem, para a
   mesma conta mostrar o mesmo conteúdo no celular e no computador.

   Onde fica:
   - Mestre: campaign_store, chave `pessoal:<uid>`, kind `pessoal`,
     audience [uid] (só ele lê e grava; o Mestre já pode gravar o store).
     Leva `pet` (Perseus inteiro), `arc2` e `dojo`.
   - Jogador: dentro da própria ficha (`d.pessoal`), com `arc2` e `dojo`.
     O Perseus do jogador já ia na ficha (`d.perseus`, js/33), não muda.
   - Sem tabela nova e sem SQL. Sem a ficha ou sem a mesa, nada acontece
     e o aparelho segue como antes (localStorage).

   Como combina (três vias, para um zerar do dia não ressuscitar):
   - guarda-se a última versão sincronizada de cada item;
   - só o aparelho mudou  → sobe;  só a nuvem mudou → desce;
   - os dois mudaram      → mescla (maior número, união de listas).
   - Perseus: vale o de maior `rev` (como já era entre ficha e aparelho).
   Escreve só quando o valor muda; pausa com a aba escondida.
   =================================================================== */
(function () {
  'use strict';

  var IDS_GM = ['pet', 'arc2', 'dojo', 'med'], IDS_PL = ['arc2', 'dojo', 'med'];
  var busy = false, lastRun = 0, timer = 0;

  function uid() { return (window.tulpaCloudUser && window.tulpaCloudUser.id) || null; }
  function lsKey(id, u) { return id === 'pet' ? 'tulpa_pet_' + u : id === 'arc2' ? 'tulpa_arc2_' + u : id === 'med' ? 'tulpa_med_' + u : 'tulpa_dojo_' + u; }
  function lastKey(id, u) { return 'tulpa_np_last_' + id + '_' + u; }
  function parse(s) { if (s == null || s === '') return null; try { return JSON.parse(s); } catch (e) { return null; } }
  function str(o) { return o == null ? '' : JSON.stringify(o); }
  function rev(o) { return Number(o && o.rev) || 0; }
  function isGM() { try { return typeof isGM6 === 'function' && isGM6(); } catch (e) { return false; } }

  /* maior número, OR de booleanos, união de listas simples, objetos chave a chave */
  function merge(a, b) {
    if (a == null) return b;
    if (b == null) return a;
    var t = typeof a;
    if (t !== typeof b) return a;
    if (t === 'number') return Math.max(a, b);
    if (t === 'boolean') return a || b;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b)) return a;
      var simple = a.concat(b).every(function (x) { return x == null || typeof x !== 'object'; });
      if (simple) { var seen = {}, out = []; a.concat(b).forEach(function (x) { var k = typeof x + ':' + x; if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }
      return b.length > a.length ? b : a;
    }
    if (t === 'object') {
      var o = {}, ks = {};
      Object.keys(a).concat(Object.keys(b)).forEach(function (k) { ks[k] = 1; });
      Object.keys(ks).forEach(function (k) { o[k] = merge(a[k], b[k]); });
      return o;
    }
    return a;
  }

  function ready() {
    try {
      var c = typeof camp3 === 'function' ? camp3() : null;
      return !!(uid() && c && typeof M6 !== 'undefined' && M6.loaded && M6.backend && M6.backend !== 'local');
    } catch (e) { return false; }
  }

  /* ---- leitura e escrita na nuvem ---- */
  function playerChar() {
    try {
      var ch = typeof myArcChar === 'function' ? myArcChar() : null;
      return ch && (ch._sheetAvailable || ch.id === activeCharacterId) ? ch : null;
    } catch (e) { return null; }
  }
  async function readCloud(gm) {
    if (gm) {
      var v = await stGet6('pessoal:' + uid());
      return v && typeof v === 'object' && v.d && typeof v.d === 'object' ? v.d : {};
    }
    var ch = playerChar();
    if (!ch) return null;
    var p = (typeof d14 === 'function' ? d14(ch) : (ch.data || {})).pessoal;
    return p && typeof p === 'object' && p.d && typeof p.d === 'object' ? p.d : {};
  }
  async function writeCloud(gm, obj) {
    var pack = { t: Date.now(), d: obj };
    if (gm) { await stPut6('pessoal:' + uid(), 'pessoal', pack, [uid()]); return true; }
    var ch = playerChar();
    if (!ch) return false;
    mutateChar(ch, function (d) { d.pessoal = pack; });
    return true;
  }

  function adoptPet() {
    try { if (typeof petSync20 === 'function') petSync20(false); } catch (e) {}
    try { if (typeof petHeader20 === 'function') petHeader20(); } catch (e) {}
  }

  async function tick() {
    if (busy || !ready()) return;
    busy = true;
    try {
      var u = uid(), gm = isGM(), ids = gm ? IDS_GM : IDS_PL;
      var cloud = await readCloud(gm);
      if (cloud === null) return;                       // jogador sem ficha carregada: tenta depois
      var out = Object.assign({}, cloud), push = false, marks = {};
      ids.forEach(function (id) {
        var k = lsKey(id, u), L = parse(localStorage.getItem(k)), C = cloud[id] == null ? null : cloud[id];
        if (id === 'pet') {
          var r = rev(L), c = rev(C);
          if (C && c > r) { try { localStorage.setItem(k, JSON.stringify(C)); } catch (e) {} adoptPet(); }
          else if (L && r > c) { out.pet = L; push = true; }
          return;
        }
        var ls = str(L), cs = str(C), last = localStorage.getItem(lastKey(id, u)) || '';
        if (ls === cs) { marks[id] = ls; return; }
        var lch = ls !== last, cch = cs !== last;
        if (!lch && cch) { try { localStorage.setItem(k, cs); } catch (e) {} marks[id] = cs; }
        else if (lch && !cch) { out[id] = L; push = true; marks[id] = ls; }
        else {
          var M = merge(L, C);
          try { localStorage.setItem(k, JSON.stringify(M)); } catch (e) {}
          out[id] = M; push = true; marks[id] = str(M);
        }
      });
      if (push) { if (!(await writeCloud(gm, out))) return; }
      Object.keys(marks).forEach(function (id) { try { localStorage.setItem(lastKey(id, u), marks[id]); } catch (e) {} });
    } catch (e) {
      console.warn('[nuvem pessoal]', e);
    } finally {
      busy = false; lastRun = Date.now();
    }
  }

  function soon(ms) {
    clearTimeout(timer);
    var wait = Math.max(ms || 0, 5000 - (Date.now() - lastRun), 0);
    timer = setTimeout(tick, wait);
  }

  window.addEventListener('tulpa:sync', function () { soon(1500); });
  window.addEventListener('pagehide', function () { tick(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') soon(300); else tick(); });
  window.addEventListener('online', function () { soon(1000); });
  setInterval(function () { if (document.visibilityState === 'visible') tick(); }, 30000);
  setTimeout(tick, 6000);

  try { T3.nuvemPessoal = { sync: tick }; } catch (e) {}
})();
