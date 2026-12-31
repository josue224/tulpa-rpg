"""Rodada 3: Trégua dura, Graus de Colapso, Essência 0, Despertar elemental e Dissonância de rituais.

    python tests/onda15.py                 (da raiz do repositório)
    python tests/onda15.py --so regras|trilhas|ui

Edge sem janela e Supabase falso; nada toca a produção.
"""
import os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser, abrir_app  # noqa: E402
from onda6 import ok, espera, FALHAS, TOTAL  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''


def pagina(br, url, w=1440, h=900, mob=False):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    abrir_app(pg, url, 'master', w, h, mob)
    return pg


def limpa(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:4]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def regras(br, url):
    pg = pagina(br, url)
    # Trégua: tabela nova
    t = pg.eval("JSON.stringify(REST_TABLE)")
    ok('"es":"1d6"' in t and '"luc":"1d4+I"' in t and '"luc":"0"' in t, '[regras] tabela de Trégua endurecida', t)
    # 400 descansos no Patamar 3 nunca passam do teto novo; no 0 e no 1 a Lucidez é sempre 0
    r = pg.eval("""(()=>{const d=clone(data);let mx=0,mxl=0,l1=0,l0=0;
      for(let i=0;i<400;i++){const a=E.restRoll(d,3,3,{intuicao:2});mx=Math.max(mx,a.es);mxl=Math.max(mxl,a.luc);
        l1+=E.restRoll(d,1,1,{intuicao:2}).luc;l0+=E.restRoll(d,0,0,{intuicao:2}).luc}
      return{mx,mxl,l1,l0}})()""")
    ok(r['mx'] <= 6 and r['mxl'] <= 6 and r['l1'] == 0 and r['l0'] == 0, '[regras] ES ≤ 1d6, Lucidez Patamar 3 ≤ 1d4+PER÷2, 0/1 nunca recuperam Lucidez', r)
    # PER ÷ 2 arredondado para baixo
    ok(pg.eval("(()=>{const d=clone(data);d.attributes['Percepção']=3;return E.restLucBonus(d)})()") == 1, '[regras] bônus de Percepção da Trégua é ⌊PER÷2⌋')
    # Colapso: Lucidez máxima cai por Grau e Mente Estilhaçada com 2 Colapsos
    r = pg.eval("""(()=>{const d=clone(data);d.stage=5;const m0=E.maxStats(d).luc;d.collapseCount=1;const m1=E.maxStats(d).luc;d.collapseCount=3;const m3=E.maxStats(d).luc;
      d.collapseCount=2;d.lucidity=18;const p=E.restPatamar(d,{base:3});return{m0,m1,m3,p:p.final,loss:E.collapseLucLoss(d)}})()""")
    ok(r['m0'] - r['m1'] == 2 and r['m0'] - r['m3'] == 6 and r['loss'] == 4, '[regras] cada Grau de Colapso tira 2 de Lucidez máxima', r)
    ok(r['p'] == 1, '[regras] 2 Colapsos: Patamar 3 vira 1 (Mente Estilhaçada)', r)
    # Criatura nunca é afetada
    ok(pg.eval("(()=>{const d=clone(data);d.beastId='x';d.collapseCount=3;return E.collapseLucLoss(d)})()") == 0, '[regras] criatura não perde Lucidez máxima')
    # Essência zerada liga Alma Esvaziada e recuperar tira
    r = pg.eval("""(()=>{const d=clone(data);d.statuses=[];d.essence=5;E.essenceSync(d);d.essence=0;E.essenceSync(d);const on=d.statuses.some(s=>s.id==='almavazia');
      d.essence=1;E.essenceSync(d);const off=!d.statuses.some(s=>s.id==='almavazia');
      const n=clone(data);n.statuses=[];n.essence=0;delete n.esSeen;E.essenceSync(n);return{on,off,novo:n.statuses.length}})()""")
    ok(r['on'] and r['off'] and r['novo'] == 0, '[regras] Alma Esvaziada liga com ES 0 e some ao recuperar; ficha nova não é punida', r)
    ok(pg.eval("!!STATUS_BY_ID.almavazia&&STATUS_BY_ID.almavazia.allDice===-1&&STATUS_BY_ID.almavazia.dot.fixed===1"), '[regras] estado tira 1d20 e 1 Vital por rodada')
    limpa(br, pg, 'regras')


def trilhas(br, url):
    pg = pagina(br, url)
    c = pg.eval("""(()=>{const o={};tracks.forEach(t=>{const e=TRACK_ELEMENT[t.name]||'?';o[e]=(o[e]||0)+1});return o})()""")
    ok(c.get('?') is None and sorted(c.values()) == [4, 5, 5, 5, 5] and len(c) == 5, '[trilhas] 24 trilhas em 5 Elementos (5/5/5/5/4), nenhuma sem Elemento', c)
    ok(pg.eval("tracks.length")==24, '[trilhas] o catálogo tem 24 trilhas')
    ok(pg.eval("tracks.every(t=>!!TRACK_ELEMENT_WHY[t.name])"), '[trilhas] cada trilha tem a justificativa temática')
    # migração: ficha antiga com trilha ganha o Elemento Base da trilha
    r = pg.eval("""(()=>{const d=clone(data);d.awakened=true;d.track='Entropista';d.archetype='Ritualista';d.baseElement='';E.migrateSheet(d);return d.baseElement})()""")
    ok(r == 'Inexistência', '[trilhas] ficha antiga com Entropista migra para Inexistência', r)
    # sub-elementos livres
    ok(pg.eval("JSON.stringify(subsDoElemento('Fé'))") == '["Sol","Metáfora"]', '[trilhas] Fé domina Sol e Metáfora')
    # Dissonância
    r = pg.eval("""(()=>{const d=clone(data);d.awakened=true;d.baseElement='Fé';d.archetype='Lutador';
      const f=T3.elemental.dissonancia(d,{element:'Fé'}),s=T3.elemental.dissonancia(d,{element:'Sol'}),x=T3.elemental.dissonancia(d,{element:'Ilusão'});
      d.archetype='Ritualista';const y=T3.elemental.dissonancia(d,{element:'Ilusão'});
      const n=clone(data);n.baseElement='';const z=T3.elemental.dissonancia(n,{element:'Ilusão'});
      return{f,s,x,y,z}})()""")
    ok(r['f'] is None and r['s'] is None and r['z'] is None, '[trilhas] ritual do Elemento Base, Sub-Elemento e ficha sem Elemento são livres', r)
    ok(r['x'] and r['x']['mult'] == 2 and r['x']['luc'] == 2, '[trilhas] ritual alheio: ES ×2 e −2 de Lucidez', r)
    ok(r['y'] and r['y']['mult'] == 1.5 and r['y']['luc'] == 0, '[trilhas] Ritualista: ES ×1,5 e sem dano de Lucidez', r)
    # Conjurar de verdade: ES 5 → custo 10 (Base ×2) e Lucidez cai
    pg.eval("""(()=>{data.awakened=true;data.baseElement='Fé';data.archetype='Lutador';data.essence=30;data.lucidity=15;data.knownRituals=['x'];
       const r=RITUALS.find(x=>x.element==='Ilusão'&&!x.auto&&!/alvo|diversos|área|aliado|grupo/i.test(x.alvo||''))||RITUALS.find(x=>x.element==='Ilusão');window.__rid=r.id;data.knownRituals=[r.id];castRitual(r.id)})()""")
    espera(pg, "!!document.getElementById('dissNote60')", '[trilhas] a janela de conjuração avisa da Dissonância', 6)
    pg.eval("document.getElementById('modalConfirm')&&document.getElementById('modalConfirm').click()")
    espera(pg, "(data.ritualHistory||[]).length>0&&data.lucidity<15", '[trilhas] a conjuração termina e a Lucidez cai', 8)
    r = pg.eval("({es:data.essence,luc:data.lucidity})")
    ok(r['es'] == 20 and 13 <= r['luc'] <= 14, '[trilhas] conjurar fora do Elemento: −10 ES (5×2) e −2 de Lucidez (a Blindagem de PRE pode tirar 1)', r)
    limpa(br, pg, 'trilhas')


def ui(br, url):
    pg = pagina(br, url)
    # o Despertar acontece com a ficha aberta (sem ficha na tela, o site não a desenha)
    pg.eval("loadCharacter('ch-1')")
    pg.eval("""(()=>{data.stage=4;data.awakened=false;data.track='';data.baseElement='';data.archetype='';save()})()""")
    pg.eval("T3.awaken()")
    espera(pg, "!!document.getElementById('awEl60')", '[ui] o Despertar pede o Elemento Base', 6)
    ok(pg.eval("document.getElementById('awEl60').options.length")==6, '[ui] 5 Elementos para escolher')
    pg.eval("(()=>{const e=document.getElementById('awEl60');e.value='Verdade';e.onchange()})()")
    n = pg.eval("document.getElementById('awTr60').options.length")
    ok(n == 4, '[ui] Verdade lista só as 4 trilhas dela', n)
    pg.eval("(()=>{document.getElementById('awArq60').value='Gênio';const t=document.getElementById('awTr60');t.selectedIndex=0})()")
    pg.eval("document.getElementById('modalConfirm').click()")
    espera(pg, "data.awakened===true&&data.baseElement==='Verdade'&&!!data.track", '[ui] despertar grava Elemento, Arquétipo e Trilha', 6)
    ok(pg.eval("tracks.find(t=>t.name===data.track&&true).element")=='Verdade', '[ui] a trilha escolhida é de Verdade')
    ok(pg.eval("data.archetype")=='Gênio', '[ui] o Arquétipo fica o escolhido, não o da trilha')
    # a aba mostra o seletor travado e o ofício de Gênio rende +1d20 em Investigação
    pg.eval("T3.nav&&T3.nav('track')||document.querySelector('[data-tab=track]')?.click()")
    ok(pg.eval("!!document.getElementById('elSelect60')&&document.getElementById('elSelect60').disabled"), '[ui] Elemento Base fica fixo depois do Despertar')
    ok(pg.eval("E.computeMods(data).skillDice['Investigação']")==1, '[ui] Gênio ganha +1d20 em Investigação')
    # reverter solta o Elemento
    ok(pg.eval("!!document.querySelector('.awk-rev')"), '[ui] o botão de reverter o Despertar continua lá')
    pg.eval("document.querySelector('.awk-rev').click()")
    pg.eval("document.getElementById('modalConfirm').click()")
    espera(pg, "data.awakened===false&&!data.baseElement&&!data.track", '[ui] reverter limpa Elemento, Trilha e Arquétipo', 6)
    limpa(br, pg, 'ui')


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('regras', regras), ('trilhas', trilhas), ('ui', ui)):
            if SO and SO != nome:
                continue
            print('==', nome, flush=True)
            try:
                fn(br, srv.url)
            except Exception:
                FALHAS.append('[%s] o roteiro quebrou: %s' % (nome, traceback.format_exc()[-900:]))
    finally:
        br.close()
        srv.close()
    print('%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' ✗', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
