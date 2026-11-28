"""Testes mais fundos (fora do limite de 25 s): aba em segundo plano, fidelidade do
agrupamento do tempo real, barra lateral lembrada, música/mudo e larguras intermediárias.
    python profundo.py
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import *

FALHAS, N = [], [0]
SHOTS = os.path.join(SAIDA, 'shots', 'profundo')


def ok(c, nome, det=''):
    N[0] += 1
    if not c:
        FALHAS.append('%s %s' % (nome, det))
    print(('  ok ' if c else '  X  ') + nome + ('' if c else '  ' + str(det)))


OCULTA = """(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));return document.hidden})()"""


def main():
    srv, br = Server(), Browser()
    try:
        pg = br.page()
        abrir_app(pg, srv.url, 'master', 1440, 900)
        pg.eval("document.getElementById('openTable').click()")
        pg.wait("document.getElementById('mesaPause')===null&&document.getElementById('mesaWrap')", 8)
        pg.pause(2500)
        print('Mestre com a aba em segundo plano')
        ok(pg.eval(OCULTA), 'aba marcada como oculta')
        pg.eval("window.__ai=0;const _a=aiTick22;aiTick22=function(){__ai++;return _a.apply(this,arguments)};1")
        pg.pause(600)
        ok(pg.eval('__ai') >= 5, 'IA dos inimigos continua rodando', pg.eval('__ai'))
        r = pg.eval("""new Promise(res=>{const s=__fake.db.character_sheets[1];s.sheet_data=Object.assign({},s.sheet_data,{vital:7});s.updated_by='u-outro';__fake.emit('character_sheets','UPDATE',s);
          setTimeout(()=>{s.sheet_data=Object.assign({},s.sheet_data,{vital:3});__fake.emit('character_sheets','UPDATE',s)},30);setTimeout(()=>res(charById('ch-2').data.vital),500)})""")
        ok(r == 3, 'ficha de outro aparelho chega com a aba oculta', r)
        r = pg.eval("""new Promise(res=>{const seen=[];const o=window.tulpaOnCombatRow;window.tulpaOnCombatRow=function(row){seen.push(row.id);return o&&o.apply(this,arguments)};
          for(let i=0;i<8;i++){const row={id:'oc-'+i,campaign_id:__fake.cid,character_id:'ch-1',character_name:'H',skill:'T',dice:[1],bonus:0,total:i,created_at:new Date().toISOString(),detail:{cmb:'rollx',quiet:true}};__fake.db.campaign_rolls.push(row);__fake.emit('campaign_rolls','INSERT',row)}
          setTimeout(()=>{window.tulpaOnCombatRow=o;res(seen)},300)})""")
        ok(r == ['oc-%d' % i for i in range(8)], 'fila de combate processada inteira e em ordem', r)
        ok(pg.eval("togglePause6(true);M6.state.pause.on"), 'Mestre muda o estado da mesa com a aba oculta')
        pg.pause(500)
        ok(pg.eval("__fake.db.campaign_store.find(x=>x.key==='state').value.pause.on"), 'estado gravado na nuvem (falsa)')
        pg.eval("togglePause6(false)")
        pg.eval("delete document.hidden;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))")

        print('Agrupamento do tempo real com a rede lenta')
        r = pg.eval("""new Promise(res=>{__fake.latency=180;let ativos=0,pico=0,total=0;const C=__fake.client,_f=C.from;
          C.from=function(t){const q=_f.call(C,t);if(t==='characters'){const th=q.then;q.then=function(a,b){if(q.op==='select'){total++;ativos++;pico=Math.max(pico,ativos)}return th.call(q,v=>{if(q.op==='select')ativos--;return a?a(v):v},b)}}return q};
          const s=__fake.db.character_sheets[1];let i=0;const f=()=>{i++;s.sheet_data=Object.assign({},s.sheet_data,{vital:i});s.updated_by='u-outro';__fake.emit('character_sheets','UPDATE',s);if(i<12)setTimeout(f,60);else setTimeout(()=>{C.from=_f;__fake.latency=4;res({pico,total,vital:charById('ch-2').data.vital})},2500)};f()})""")
        ok(r['vital'] == 12, 'termina no último valor mesmo com avisos durante a leitura', r)
        ok(r['pico'] == 1, 'nunca duas leituras ao mesmo tempo (resposta velha não passa por cima)', r)
        ok(r['total'] < 12, 'menos leituras que avisos', r)

        print('Ficha aberta recebe mudança de outro aparelho')
        pg.eval("loadCharacter('ch-1')"); pg.pause(800)
        r = pg.eval("""new Promise(res=>{const s=__fake.db.character_sheets[0];s.sheet_data=Object.assign({},s.sheet_data,{vital:4});s.updated_by='u-p1';__fake.emit('character_sheets','UPDATE',s);setTimeout(()=>res([data.vital,document.querySelector('#stats [data-res-box=vital] .value').textContent,document.querySelector('#sheetHead60 .sh-m[data-k=vital] .sh-v').textContent]),600)})""")
        ok(r[0] == 4 and r[1].startswith('4') and r[2].startswith('4'), 'ficha, estatísticas e cabeçalho atualizados', r)
        r = pg.eval("""new Promise(res=>{setResource('vital',9);setTimeout(()=>res(document.querySelector('#sheetHead60 .sh-m[data-k=vital] .sh-v').textContent),250)})""")
        ok(r.startswith('9'), 'cabeçalho da ficha segue as mudanças locais', r)

        print('Histórico: apagar em massa relê uma vez')
        r = pg.eval("""new Promise(res=>{const q0=__fake.stats.byTable['campaign_rolls:select']||0;for(let i=0;i<40;i++)__fake.emit('campaign_rolls','DELETE',{id:'z'+i,campaign_id:__fake.cid});setTimeout(()=>res((__fake.stats.byTable['campaign_rolls:select']||0)-q0),700)})""")
        ok(1 <= r <= 3, '40 exclusões viram poucas releituras', r)

        print('Mudo rápido e fontes de áudio')
        d = pg.eval("""(()=>{T3.musicOut.set(70);const a=[T3.musicOut.vol(),T3.musicOut.muted()];T3.musicOut.mute(true);const b=[T3.musicOut.vol(),T3.musicOut.muted(),prefs.musicVol];
          T3.musicOut.mute(false);const c=[T3.musicOut.vol(),T3.musicOut.muted()];T3.musicOut.set(0);T3.musicOut.mute(false);const d=[T3.musicOut.vol()];T3.musicOut.mute(true);return {a,b,c,d,salvo:JSON.stringify(localStorage).includes('musicMuted')}})()""")
        ok(d['a'] == [70, False] and d['b'] == [0, True, 70] and d['c'] == [70, False] and d['d'] == [60] and d['salvo'], 'mudo guarda o volume e fica salvo no aparelho', d)
        d = pg.eval("""new Promise(res=>{document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}));actx();T3.ambient.start('sanct','local');setTimeout(()=>{const s=T3.ambient.state();T3.ambient.stop();T3.musicOut.mute(false);res(s)},200)})""")
        ok(d['id'] == 'sanct', 'ambiente sintetizado toca com o mudo ligado (em volume zero)', d)

        print('Barra lateral lembrada e larguras intermediárias')
        pg.eval("sessionStorage.setItem('__t_ini','1');localStorage.setItem('t60b.rail','1')")
        pg.goto(srv.url)
        pg.wait("document.querySelector('#campaignList [data-campaign]')", 15)
        pg.eval("document.querySelector('#campaignList [data-campaign]').click()")
        pg.wait("M6.live&&document.body.classList.contains('has-shell')", 8)
        ok(pg.eval("document.body.classList.contains('rail-open')&&document.querySelector('.rl-brand').getAttribute('aria-expanded')==='true'"), 'barra fixa volta aberta depois de recarregar')
        for w, h in ((1100, 700), (1200, 760), (1280, 720), (1920, 1080), (861, 900)):
            pg.viewport(w, h)
            pg.pause(300)
            for nome, acao in (('mesa', "document.querySelector('#appRail60 [data-id=mesa]').click()"), ('ficha', "loadCharacter('ch-1')"),
                               ('bancada', "document.querySelector('#appRail60 [data-id=bancada]').click()"), ('manual', "document.querySelector('#appRail60 [data-id=manual]').click()")):
                pg.eval(acao); pg.pause(500)
                aberta = pg.eval("document.getElementById('appRail60').classList.contains('open')")
                ov = pg.eval(OVERFLOW_JS)
                ok(not ov['bad'] and ov['sw'] <= ov['W'] and aberta == (w >= 1100), '%dx%d %s (barra %s)' % (w, h, nome, 'fixa' if w >= 1100 else 'recolhida'), ov)
                pg.shot(os.path.join(SHOTS, '%d-%s.png' % (w, nome)))
            if w >= 1100:
                pg.eval("togglePause6(true)"); pg.eval("document.querySelector('#appRail60 [data-id=fichas]').click()"); pg.pause(400)
                fora = pg.eval("(()=>{const r=document.getElementById('appRail60').getBoundingClientRect();return [...document.querySelectorAll('#appRail60 button')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().bottom>r.bottom+1).map(b=>b.dataset.id||b.className)})()")
                ok(not fora, '%dx%d: itens do menu cabem durante o Intervalo' % (w, h), fora)
                pg.shot(os.path.join(SHOTS, '%d-intervalo-menu.png' % w))
                pg.eval("togglePause6(false)")
        pg.viewport(390, 844, True); pg.pause(400)
        ok(pg.eval("!document.body.classList.contains('rail-open')&&!document.getElementById('appRail60').classList.contains('open')"), 'no celular a barra nunca fica "aberta"')
        ok(not pg.errors, 'sem erros de console', pg.errors[:5])
    finally:
        br.close(); srv.close()
    print('\n%d verificações, %d falhas' % (N[0], len(FALHAS)))
    for f in FALHAS:
        print('  x', f)
    sys.exit(1 if FALHAS else 0)


main()
