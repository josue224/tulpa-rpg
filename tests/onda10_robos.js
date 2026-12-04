/* Robôs da onda 10 (usados pelo tests/onda10.py dentro da página; nada disto vai para o site).
   1. ED_ROBO: solucionador do Chama & Abismo. Faz busca A* sobre a física REAL do jogo
      (T3.lote9.ed), em passo fixo, um comando de cada vez, e devolve o registro de comandos
      por passo (bits: 1 esquerda, 2 direita, 4 pulo; Chama nos 3 bits baixos, Abismo nos altos).
   2. ED_PLANOS: a sequência de comandos de cada um dos 6 templos.
   3. IB_ROBO: jogador do Sorvete Quebrado, que usa só os comandos de um jogador. */
/* Solucionador do Chama & Abismo: roda a física REAL do jogo (T3.lote9.ed) em passo fixo. */
(function (root) {
  const CHUNK = 8;
  const MASKS = [0, 1, 2, 4, 5, 6];
  const inp = m => ({ l: !!(m & 1), r: !!(m & 2), j: !!(m & 4) });

  function heap() {
    const a = [];
    return {
      size: () => a.length,
      push(n) { a.push(n); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
      pop() { const t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= a[i].f) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return t; }
    };
  }
  /* distância em ladrilhos (ignora a física): só orienta a busca */
  function field(ED, L, tc, tr) {
    const d = Array.from({ length: ED.ROWS }, () => new Array(ED.COLS).fill(99));
    const q = [[tc, tr]]; d[tr][tc] = 0;
    while (q.length) {
      const [c, r] = q.shift();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c + dc, y = r + dr;
        if (x < 0 || y < 0 || x >= ED.COLS || y >= ED.ROWS || d[y][x] < 99 || '#FWT'.includes(ED.tile(L, x, y))) continue;
        d[y][x] = d[r][c] + 1; q.push([x, y]);
      }
    }
    return d;
  }
  function target(ED, S, who, g) {
    const T = ED.T;
    if (g.at) return [g.at[0], g.at[1]];
    if (g.gem !== undefined) { const m = S.L.gems[g.gem]; return [m.c, m.r]; }
    if (g.door) { const d = S.L.door[who]; return [d.c, d.r]; }
    if (g.lever !== undefined) { const v = S.L.levers[g.lever]; return [v.x, v.y]; }
    return null;
  }
  function done(ED, S, who, g) {
    const p = S.p[who], T = ED.T;
    if (g.at) {
      const cx = p.x + ED.PW / 2, foot = p.y + ED.PH;
      return p.g && Math.abs(p.vx) < 1 && Math.abs(cx - (g.at[0] * T + T / 2)) <= (g.tol || 9) && Math.floor((foot - 1) / T) === g.at[1] && (g.on === undefined || p.pf === g.on);
    }
    if (g.gem !== undefined) return S.gem[g.gem] && p.g && Math.abs(p.vx) < 1 && !ED.hazard(S, who);
    if (g.door) return p.door && Math.abs(p.vx) < 1;
    if (g.lever !== undefined) return S.lev[g.lever] === !!g.on;
    return false;
  }
  function key(ED, S, who, extra) {
    const p = S.p[who];
    let k = (p.x / 4 | 0) + ',' + (p.y / 4 | 0) + ',' + Math.round(p.vx / 60) + ',' + Math.round(p.vy / 90) + ',' + (p.g ? 1 : 0) + (p.jh ? 1 : 0);
    for (const q of S.plat) k += ';' + (q.x / 8 | 0) + ',' + (q.y / 8 | 0) + ',' + q.dir;
    for (const o of S.gate) k += ':' + Math.round(o * 3);
    for (const v of S.lev) k += v ? 'L' : 'l';
    return k + (extra || '');
  }
  function goto(ED, S0, who, g, opt) {
    opt = opt || {};
    const t = target(ED, S0, who, g), f = t ? field(ED, S0.L, t[0], t[1]) : null;
    const h = S => {
      if (!f) return 0;
      const p = S.p[who], c = Math.max(0, Math.min(ED.COLS - 1, (p.x + ED.PW / 2) / ED.T | 0)), r = Math.max(0, Math.min(ED.ROWS - 1, (p.y + ED.PH / 2) / ED.T | 0));
      const tx = t[0] * ED.T + ED.T / 2, ty = t[1] * ED.T + ED.T / 2;
      return (f[r][c] * ED.T * 0.8 + Math.hypot(p.x + ED.PW / 2 - tx, p.y + ED.PH / 2 - ty) * 0.2) / ED.RUN;
    };
    if (done(ED, S0, who, g)) return { S: S0, log: [] };
    const open = heap(), seen = new Set();
    open.push({ S: S0, par: null, m: 0, n: 0, time: 0, f: h(S0) });
    let nodes = 0;
    const max = opt.max || 90000;
    while (open.size() && nodes < max) {
      const node = open.pop();
      for (const m of MASKS) {
        const S = ED.clone(node.S), I = [inp(0), inp(0)];
        I[who] = inp(m);
        let n = 0, ok = false;
        for (; n < CHUNK; n++) {
          ED.step(S, I);
          if (S.dead) break;
          if (done(ED, S, who, g) || S.win) { ok = true; n++; break; }
        }
        if (S.dead) continue;
        const child = { S, par: node, m, n, time: node.time + n * ED.DT };
        if (ok) {
          const log = [];
          for (let c = child; c.par; c = c.par) for (let k = 0; k < c.n; k++) log.push(c.m);
          log.reverse();
          return { S, log, nodes };
        }
        const k = key(ED, S, who);
        if (seen.has(k)) continue;
        seen.add(k);
        nodes++;
        child.f = child.time + h(S) * 1.6;
        open.push(child);
      }
    }
    return null;
  }
  /* plano: lista de [quem, objetivo] ou ['wait', segundos]. Quem não está andando fica parado. */
  function solve(ED, li, plan) {
    let S = ED.create(li);
    const log = [];
    const push = (a, b) => log.push(a | (b << 3));
    for (let i = 0; i < plan.length; i++) {
      const c = plan[i];
      if (c[0] === 'wait') {
        for (let k = 0; k < c[1] / ED.DT; k++) { ED.step(S, [inp(0), inp(0)]); push(0, 0); if (S.dead) return { ok: false, why: 'morreu esperando, comando ' + i, S }; if (S.win) break; }
        continue;
      }
      if (c[0] === 'plat' || c[0] === 'platx' || c[0] === 'until') {
        /* espera parado: ['plat', n, y] até a plataforma n chegar à altura y; ['until', quem, linha] até o boneco chegar àquele andar */
        const ok = () => c[0] === 'plat' ? Math.abs(S.plat[c[1]].y - c[2] * ED.T) < 0.5 : c[0] === 'platx' ? Math.abs(S.plat[c[1]].x - c[2] * ED.T) < 0.5 : S.p[c[1]].g && Math.floor((S.p[c[1]].y + ED.PH - 1) / ED.T) === c[2];
        let k = 0;
        /* numa plataforma de vai e vem, espera a PRÓXIMA chegada, para ter a parada inteira */
        if (c[0] !== 'until' && S.L.plats[c[1]].auto) while (ok() && k++ < 2400 && !S.dead) { ED.step(S, [inp(0), inp(0)]); push(0, 0); }
        while (!ok() && k++ < 2400 && !S.dead && !S.win) { ED.step(S, [inp(0), inp(0)]); push(0, 0); }
        if (!ok() || S.dead) return { ok: false, why: 'espera falhou, comando ' + i + ' ' + JSON.stringify(c), S };
        continue;
      }
      const [who, g] = c, r = goto(ED, S, who, g);
      if (!r) return { ok: false, why: 'comando ' + i + ' sem caminho: ' + JSON.stringify(c), S };
      S = r.S;
      for (const m of r.log) who ? push(0, m) : push(m, 0);
      if (S.win) break;
      /* assenta: freia e cai antes do próximo comando */
      for (let k = 0; k < 30; k++) { ED.step(S, [inp(0), inp(0)]); push(0, 0); if (S.dead) return { ok: false, why: 'morreu assentando depois do comando ' + i, S }; if (S.win) break; }
    }
    for (let k = 0; k < 120 && !S.win && !S.dead; k++) { ED.step(S, [inp(0), inp(0)]); push(0, 0); }
    return { ok: !!S.win, why: S.win ? '' : 'plano terminou sem vitória', S, log };
  }
  /* repete um registro de comandos numa partida nova: a prova de verdade */
  function replay(ED, li, log) {
    const S = ED.create(li);
    let n = 0;
    for (const v of log) { ED.step(S, [inp(v & 7), inp(v >> 3)]); n++; if (S.dead || S.win) break; }
    return { win: S.win, dead: S.dead, gems: S.gem.filter(Boolean).length, total: S.gem.length, steps: n, time: S.t, S };
  }
  root.ED_ROBO = { goto, solve, replay, done };
})(typeof window !== 'undefined' ? window : globalThis);

/* planos de cada templo: [quem (0 Chama, 1 Abismo), objetivo], esperas de plataforma e de andar */
(function (root) {
  const G = (w, n) => [w, { gem: n }], A = (w, c, r) => [w, { at: [c, r] }], P = (w, c, r, n) => [w, { at: [c, r], on: n }], D = w => [w, { door: true }], V = (w, n) => [w, { lever: n, on: true }];
  root.ED_PLANOS = [
  /* 1 Aurora */
  [G(0, 6), G(1, 7), G(1, 5), G(0, 4), G(0, 3), G(1, 2), G(0, 0), G(1, 1), D(0), D(1)],
  /* 2 Lodo */
  [G(0, 8), G(1, 9), G(0, 6), G(1, 7), A(1, 14, 11), A(0, 8, 11), A(1, 6, 11), G(1, 4), G(0, 5), G(0, 0), G(1, 1), G(0, 2), G(1, 3), D(0), D(1)],
  /* 3 Alavancas */
  [G(1, 8), G(1, 9), V(1, 0), A(1, 8, 15), G(0, 7), G(0, 5), G(0, 6), V(0, 1), ['wait', 1], G(1, 4), A(1, 19, 11), G(1, 1), G(0, 0), G(0, 3), G(1, 2), D(0), D(1)],
  /* 4 Elevadores */
  [A(0, 7, 15), ['platx', 0, 8], P(0, 8, 15, 0), G(0, 5), ['platx', 0, 14], A(0, 18, 15), A(1, 7, 15), ['platx', 0, 8], P(1, 8, 15, 0), G(1, 6), ['platx', 0, 14], A(1, 16, 15), P(0, 21, 15, 1), A(1, 17, 15), ['until', 0, 11], A(0, 17, 11), A(1, 19, 15), A(0, 15, 11), ['plat', 1, 16], P(1, 21, 15, 1), A(0, 17, 11), ['until', 1, 11], A(1, 18, 11),
    G(0, 3), G(1, 4), G(1, 2), ['plat', 2, 12], P(1, 2, 11, 2), ['until', 1, 7], A(1, 4, 7), G(1, 0), ['plat', 2, 12], P(0, 2, 11, 2), ['until', 0, 7], A(0, 4, 7), G(0, 1), A(0, 14, 7), A(1, 18, 7), A(0, 19, 7), D(0), D(1)],
  /* 5 Portas Gêmeas */
  [G(0, 5), G(0, 4), A(0, 2, 15), G(1, 6), G(1, 7), A(1, 21, 15), ['wait', 1], G(1, 2), G(0, 3), A(0, 20, 11), A(1, 7, 11), ['wait', 1],
    A(1, 7, 7), A(0, 11, 7), G(1, 0), G(0, 1), A(1, 15, 7), A(0, 19, 7), D(0), D(1)],
  /* 6 Véu */
  [G(0, 7), G(1, 8), G(0, 9), V(1, 0), A(0, 18, 15), ['plat', 0, 16], P(0, 21, 15, 0), ['until', 0, 11], A(0, 19, 11), A(1, 18, 15), ['plat', 0, 16], P(1, 21, 15, 0), ['until', 1, 11], A(1, 18, 11),
    G(0, 4), G(1, 6), G(1, 5), V(1, 1), ['wait', 1], A(1, 6, 11), A(0, 8, 11), ['wait', 1],
    G(0, 2), G(1, 3), A(0, 13, 7), A(1, 17, 7), A(0, 16, 7), P(1, 21, 7, 2), A(0, 19, 7), ['until', 1, 3], A(1, 18, 3), A(0, 17, 7), A(1, 13, 3), ['plat', 2, 8], P(0, 21, 7, 2), A(1, 18, 3), ['until', 0, 3], A(0, 19, 3),
    G(0, 0), G(1, 1), D(0), D(1)]
];
})(typeof window !== 'undefined' ? window : globalThis);

/* Robô do Sorvete Quebrado: joga pelas regras reais (T3.lote9.ib), só com os comandos de um jogador. */
(function (root) {
  function brain(IB, S, i, mem) {
    const out = { u: 0, r: 0, d: 0, l: 0, b: 0 }, p = S.p[i], { GW, GH, DX, DY, idx, cell } = IB;
    const KEY = ['u', 'r', 'd', 'l'];
    if (!p.alive) return out;
    mem.cool = Math.max(0, (mem.cool || 0) - 1);
    /* perigo: distância (em passos do inimigo) até cada casa */
    const danger = new Array(IB.N).fill(0);
    for (const e of S.e) {
      const start = e.mv ? [[e.x, e.y], [e.tx, e.ty]] : [[e.x, e.y]];
      const seen = new Map(), q = [];
      for (const [x, y] of start) { seen.set(idx(x, y), 0); q.push([x, y, 0]); }
      while (q.length) {
        const [x, y, n] = q.shift();
        const w = n === 0 ? 200 : n === 1 ? 90 : n === 2 ? 28 : 8;
        danger[idx(x, y)] = Math.max(danger[idx(x, y)], w);
        if (n >= 3) continue;
        for (let d = 0; d < 4; d++) {
          const a = x + DX[d], b = y + DY[d], k = cell(S, a, b);
          if (k === '#' || (k === 'i' && e.k !== 'g' && !(e.k === 'b' && n === 0)) || seen.has(idx(a, b))) continue;
          seen.set(idx(a, b), n + 1); q.push([a, b, n + 1]);
        }
      }
    }
    const x = p.mv ? p.tx : p.x, y = p.mv ? p.ty : p.y, here = idx(x, y);
    /* caminho mais barato até a fruta mais próxima */
    const goals = new Set(S.fr.filter(f => !f.got).map(f => idx(f.x, f.y)));
    const best = new Array(IB.N).fill(1e9), first = new Array(IB.N).fill(-1), open = [here];
    best[here] = 0;
    let target = -1;
    while (open.length) {
      let m = 0; for (let k = 1; k < open.length; k++) if (best[open[k]] < best[open[m]]) m = k;
      const c = open.splice(m, 1)[0];
      if (goals.has(c) && (c !== here || cell(S, x, y) === '.')) { if (c !== here) { target = c; break; } }
      const cx = c % GW, cy = (c / GW) | 0;
      for (let d = 0; d < 4; d++) {
        const a = cx + DX[d], b = cy + DY[d], k = cell(S, a, b);
        if (k === '#') continue;
        const n = idx(a, b), v = best[c] + (k === 'i' ? 2.6 : 1) + danger[n] * (c === here ? 1 : 0.35);
        if (v < best[n]) { if (best[n] === 1e9) open.push(n); best[n] = v; first[n] = c === here ? d : first[c]; }
      }
    }
    const safeStep = () => {
      let bd = -1, bv = danger[here];
      for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (cell(S, a, b) === '.' && danger[idx(a, b)] < bv) { bv = danger[idx(a, b)]; bd = d; } }
      return bd;
    };
    let d = target >= 0 ? first[target] : -1;
    if (p.mv) {
      const nd = d >= 0 && cell(S, x + DX[d], y + DY[d]) === '.' && danger[idx(x + DX[d], y + DY[d])] < 60 ? d : undefined;
      out.u = out.r = out.d = out.l = 0;
      if (nd !== undefined) out[KEY[nd]] = 1;
      mem.next = nd;
      return out;
    }
    mem.next = undefined;
    /* defesa: inimigo vindo em linha reta -> ergue gelo entre os dois */
    if (!mem.cool && p.cd <= 0) {
      for (let k = 0; k < 4; k++) {
        const a = x + DX[k], b = y + DY[k];
        if (cell(S, a, b) !== '.' || IB.occupied(S, a, b)) continue;
        let threat = false;
        for (let n = 2; n <= 4; n++) {
          const c = x + DX[k] * n, e = y + DY[k] * n;
          if (cell(S, c, e) !== '.') break;
          if (S.e.some(q => q.k !== 'g' && ((q.x === c && q.y === e) || (q.mv && q.tx === c && q.ty === e)))) { threat = true; break; }
        }
        if (threat && !S.fr.some(f => !f.got && f.x === a && f.y === b)) {
          if (p.dir !== k) { out[KEY[k]] = 1; mem.cool = 1; return out; }
          out.b = 1; mem.cool = 40; return out;
        }
      }
    }
    if (d < 0) { const s = safeStep(); if (s >= 0) out[KEY[s]] = 1; return out; }
    const a = x + DX[d], b = y + DY[d];
    if (cell(S, a, b) === 'i') {
      if (danger[here] >= 90) { const s = safeStep(); if (s >= 0) { out[KEY[s]] = 1; return out; } }
      if (p.dir !== d) out[KEY[d]] = 1;
      else if (!mem.cool && p.cd <= 0 && !S.ops.length) { out.b = 1; mem.cool = 18; }
      return out;
    }
    if (danger[idx(a, b)] >= 60 && danger[idx(a, b)] >= danger[here]) { const s = safeStep(); if (s >= 0) out[KEY[s]] = 1; return out; }
    out[KEY[d]] = 1;
    return out;
  }
  /* joga uma fase inteira; devolve o estado final e o registro de comandos */
  function play(IB, level, opt) {
    const S = IB.create(level, opt), mem = S.p.map(() => ({})), log = [];
    let n = 0;
    while (!S.over && n++ < (opt.max || 120 * 400)) {
      const inp = S.p.map((_, i) => brain(IB, S, i, mem[i]));
      if (opt.keep) log.push(inp);
      IB.step(S, inp);
      S.ev.length = 0;
    }
    return { S, log, steps: n };
  }
  root.IB_ROBO = { brain, play };
})(typeof window !== 'undefined' ? window : globalThis);
