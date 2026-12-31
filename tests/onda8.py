"""Expansão do Tulpa Arcade, em ondas. Cada onda acrescenta os seus roteiros aqui.

    python tests/onda8.py                 (da raiz do repositório)
    python tests/onda8.py --so carga|bj_regras|bj_solo|bj_ritual|bj_mesa|stp_regras|stp_solo|stp_mesa|telas
    python tests/onda8.py --capturas      salva as telas em tests/_saida/shots/onda8/

Onda 1 (js/60q-arcade-lote7.js): Blackjack Ritual e Stop! do Véu.

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. Os auxiliares (nova, abrir_jogo, Sala, estouro...) vêm do onda6.py. As partidas são
dirigidas pelos controles reais (cliques do mouse, toque e teclado); as cartas e as letras são
escolhidas pelos ganchos de teste dos jogos (window.__bjShoe, __stpLetter, __l7Fast).
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, fecha, estouro, Sala  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda8')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAMANHOS = [(1440, 900, False), (390, 844, True)]
J = json.dumps


def foto(pg, nome):
    if CAPTURAS:
        pg.pause(350)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


# contraste com a cor convertida pelo canvas (o tema usa color-mix, que a leitura por texto não entende)
CONTRASTE_JS = r"""(sel=>{const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});
 const rgb=c=>{cx.clearRect(0,0,1,1);cx.fillStyle='rgba(0,0,0,0)';cx.fillStyle=c;cx.fillRect(0,0,1,1);const d=cx.getImageData(0,0,1,1).data;return{r:d[0],g:d[1],b:d[2],a:d[3]/255}};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const mix=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
 const fundo=e=>{const pilha=[];for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p),c=rgb(s.backgroundColor);if(s.backgroundImage.includes('gradient'))return null;if(c.a>0){pilha.push(c);if(c.a>=1)break}}return pilha.reverse().reduce((b,c)=>mix(c,b),{r:18,g:13,b:24,a:1})};
 const ruins=[];let n=0;
 for(const e of document.querySelectorAll(sel)){if(!e.getClientRects().length||e.closest('button:disabled'))continue;
   const txt=e.matches('input')?e.value:[...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim().length>1)?e.textContent.trim():'';if(!txt)continue;const b=fundo(e);if(!b)continue;n++;
   const t=mix(rgb(getComputedStyle(e).color),b),a=lum(t),z=lum(b),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(r<4.5)ruins.push([txt.slice(0,28),+r.toFixed(2),e.className])}
 return{n,ruins:ruins.slice(0,6)}})"""
TEMAS_JS = "[''].concat(['cyber','aero','academia','webcore'].map(k=>AES.find(a=>a.id.includes(k))).filter(Boolean).map(a=>'ae:'+a.id),['light','dark'])"


def contraste(pg, sel, tag, temas=False):
    lista = pg.eval(TEMAS_JS) if temas else [None]
    for tema in lista:
        if tema:
            pg.eval("prefs.theme=%s;T3.applyPrefs();1" % J(tema))
            pg.pause(200)
        r = pg.eval('%s(%s)' % (CONTRASTE_JS, J(sel)))
        ok(r['n'] > 0 and not r['ruins'], '[%s %s] contraste de 4,5:1 ou mais' % (tag, tema or 'padrão'), r)


def clica(pg, sel, nome=None):
    """clique de verdade no centro do elemento; falha se ele estiver coberto, desligado ou ausente"""
    r = pg.eval("""(()=>{const e=document.querySelector(%s);if(!e)return{erro:'ausente'};if(e.disabled)return{erro:'desligado'};
      e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);
      return t&&(t===e||e.contains(t))?{x,y}:{erro:'coberto por '+(t&&(t.id||t.className))}})()""" % J(sel))
    if 'erro' in r:
        return ok(False, nome or ('clique em ' + sel), r['erro'])
    pg.click(r['x'], r['y'])
    return True


def ato(pg, a):
    return clica(pg, '.l7-panel [data-act="%s"]' % a)


ALVOS_JS = r"""(()=>[...document.querySelectorAll('#mgMain .l7-panel button, #mgMain .l7-panel input')].filter(e=>e.getClientRects().length)
  .map(e=>{const r=e.getBoundingClientRect();return[e.dataset.act||e.id,Math.round(r.width),Math.round(r.height)]}).filter(q=>q[1]<47.5||q[2]<47.5))()"""
SOBRE_JS = r"""(()=>{const c=document.getElementById('mgCv').getBoundingClientRect(),p=document.querySelector('#mgMain .l7-panel');
  if(!p||!p.getClientRects().length)return{cv:[c.width,c.height],sobre:false};const r=p.getBoundingClientRect();
  return{cv:[Math.round(c.width),Math.round(c.height)],sobre:r.left<c.right-1&&r.right>c.left+1&&r.top<c.bottom-1&&r.bottom>c.top+1}})()"""


def tela(pg, tag, minimo=(240, 120)):
    estouro(pg, tag)
    r = pg.eval(ALVOS_JS)
    ok(not r, '[%s] botões e campos com 48 px ou mais' % tag, r)
    r = pg.eval(SOBRE_JS)
    ok(not r['sobre'] and r['cv'][0] >= minimo[0] and r['cv'][1] >= minimo[1], '[%s] o jogo é grande e nada fica sobre ele' % tag, r)


def abrir_pelo_hub(pg, g, modo):
    """abre o jogo como a Vila abre: a janela do Arcade e a sala (ou a dificuldade do Perseus)"""
    pg.eval("if(!MG.open)T3.mgOpen();mgLeaveRoom();mgIdle()")
    pg.wait("MG.open&&MG.view==='hub'", 20, 'Arcade aberto')
    if modo == 'ai':
        pg.eval("mgDiffPick(%s)" % json.dumps(g))
    else:
        pg.eval("mgCreate(%s,%s)" % (json.dumps(g), json.dumps('pvp' if modo == 'pvp' else modo == 'mesa')))


def comecar_solo(pg, opcoes):
    pg.wait("MG.view==='setup'", 5, 'tela de preparação')
    for k, v in opcoes:
        clica(pg, '[data-s38="%s|%s"]' % (k, v))
    clica(pg, '#s38Go')
    pg.wait("MG.view==='game'&&MG.g&&MG.g.l7", 8, 'partida')
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(4)


def escuta(pg):
    """guarda tudo o que a página recebe pelo canal do Arcade"""
    pg.eval("(()=>{window.__rx=[];if(window.__escuta)return;window.__escuta=1;const o=mgOnMsg;mgOnMsg=function(p){__rx.push(JSON.parse(JSON.stringify(p)));return o.apply(this,arguments)}})()")


# ================================================================== carga
def carga(br, url):
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    ok('src="js/60q-arcade-lote7' not in html, '[carga] o lote não tem <script> no index.html')
    ok('css/39-arcade-lote7.css' in html, '[carga] a folha de estilos do lote está ligada')
    ld = open(os.path.join(RAIZ, 'js', '60d-arcade-loader.js'), encoding='utf-8').read()
    fila = ld[ld.index('var QUEUE'):ld.index('];', ld.index('var QUEUE'))]
    ok(fila.index('60f-arcade-gfx') < fila.index('60q-arcade-lote7') and fila.index('60zj-') < fila.index('60q-arcade-lote7'), '[carga] o lote entra no fim da fila do carregador')
    pg = br.page()
    abrir_app(pg, url, 'player', 1440, 900, False)
    r = pg.eval("[!window.T3.lote7,['blackjack','stop'].map(g=>GAMES12[g]&&GAMES12[g].status),!!document.querySelector('script[src*=\"60q-arcade-lote7\"]')]")
    ok(r == [True, ['soon', 'soon'], False], '[carga] antes de abrir o Arcade nada do lote é baixado, mas os convites já conhecem os jogos', r)
    pg.eval("T3.ensureArcadeLoaded()")
    pg.wait("window.T3.lote7", 20, 'lote carregado')
    r = pg.eval("['blackjack','stop'].map(g=>{const d=GAMES12[g];return[d.status,d.modes.join(),!!d.make,!!d.setup,!!d.desc,!!d.rule,!!d.keys,!!d.touch,!!T3.ost.themes[g],d.rec]})")
    ok(r == [['ready', 'solo,mesa', True, True, True, True, True, True, True, True], ['ready', 'ai,mesa', True, True, True, True, True, True, True, True]], '[carga] registro completo e tema de trilha', r)
    r = pg.eval("(()=>{const ids=T3.lote7.ach;return{n:ids.length,semAch:ids.filter(i=>!ACH[i]),semProg:ids.filter(i=>!PROG20[i]),prog:ids.map(i=>PROG20[i]()).filter(p=>!(p[1]>0)),nomes:Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i),jogo:['o7g_blackjack','o7g_stop'].filter(i=>!ACH[i])}})()")
    ok(r['n'] == 13 and not r['semAch'] and not r['semProg'] and not r['prog'] and not r['nomes'] and not r['jogo'], '[carga] conquistas novas com progresso, sem nome repetido', r)
    pg.eval("T3.mgOpen()")
    pg.wait("MG.open&&MG.view==='hub'", 8, 'Arcade aberto')
    r = pg.eval("['blackjack','stop'].flatMap(g=>GAMES12[g].modes.map(m=>g+'|'+m))")
    ok(r == ['blackjack|solo', 'blackjack|mesa', 'stop|ai', 'stop|mesa'], '[carga] os dois jogos e seus modos', r)
    ok(pg.eval("BETG30.includes('blackjack')&&BETG30.includes('stop')"), '[carga] aposta amistosa disponível nas salas')
    pg.eval("mgCreate('blackjack',true)")
    ok(pg.eval("!MG.room.bet&&!document.getElementById('bots60Sw')&&document.querySelector('.bots60.sem')!==null"), '[carga] aposta começa em 0 e a sala avisa que não há bots')
    pg.eval("mgLeaveRoom();mgCreate('stop',true)")
    ok(pg.eval("!MG.room.bet&&MG.room.opt.m==='classico'&&!document.querySelector('[data-s38^=\"b|\"]')"), '[carga] sala do Stop! sem escolha de rivais')
    pg.eval("mgClose()")
    fecha(br, pg, 'carga')


# ================================================================== Blackjack
def bj_regras(br, url):
    pg = nova(br, url)
    r = pg.eval("""(()=>{const b=T3.lote7.bj,c=(r,s=0)=>s*13+'A23456789TJQK'.indexOf(r),H=s=>[...s].map((x,i)=>c(x,i%5)),
      pay=(h,d,extra)=>b.pay({cards:H(h),bet:10,...extra},H(d));
      return{v:[b.val(H('A6')),b.val(H('A6K')),b.val(H('AA')),b.val(H('AAA8')),b.val(H('KQ2'))].map(q=>[q.t,q.soft]),
        n:[b.nat(H('AK')),b.nat(H('A5')),b.nat(H('773'))],
        p:[pay('AK','T9'),pay('AK','AQ'),pay('TQ','AK'),pay('AK','T9',{split:true}),pay('AK','T9',{swapped:true}),pay('TQ9','T9'),pay('TQ','T6K'),pay('T8','T8'),pay('T7','T8'),pay('T9','T8'),pay('777','AK')].map(q=>q.res+':'+q.pay)}})()""")
    ok(r['v'] == [[17, True], [17, False], [12, True], [21, True], [22, False]], '[bj regras] Ás vale 1 ou 11 sozinho', r['v'])
    ok(r['n'] == [True, False, False], '[bj regras] natural só com duas cartas', r['n'])
    ok(r['p'] == ['bj:25', 'push:10', 'lose:0', 'win:20', 'win:20', 'lose:0', 'win:20', 'push:10', 'lose:0', 'win:20', 'lose:0'],
       '[bj regras] 3:2, empate, 21 de divisão ou troca paga 1:1, estouro e Blackjack da casa', r['p'])
    r = pg.eval("(()=>{const s=T3.lote7.bj.shoe(),n={};s.forEach(c=>n[c]=(n[c]||0)+1);const t=T3.lote7.bj.shoe();return[s.length,Object.keys(n).length,[...new Set(Object.values(n))],s.join()!==t.join(),T3.lote7.bj.name(0),T3.lote7.bj.name(64)]})()")
    ok(r[:4] == [260, 65, [4], True], '[bj regras] sapato de 4 baralhos de 5 Elementos, embaralhado de verdade', r)
    ok(r[4] == 'A de Natureza' and r[5] == 'K de Fé', '[bj regras] os naipes são os 5 Elementos', r[4:])
    fecha(br, pg, 'bj regras')


def C(r, s=0):
    return s * 13 + 'A23456789TJQK'.index(r)


def sapato(pg, cartas):
    pg.eval("window.__bjShoe=%s" % J([C(x[0], int(x[1:] or 0)) for x in cartas]))


def fase(pg, ph, nome, t=10):
    return espera(pg, "MG.g.view()&&MG.g.view().ph===%s" % J(ph), nome, t)


ME = "MG.g.view().seats.find(s=>s.u===MG.C.me)"


def bj_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'bj solo %d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval("window.__l7Fast=true")
        abrir_pelo_hub(pg, 'blackjack', 'solo')
        sapato(pg, ['A', '9', 'K', '7'])
        comecar_solo(pg, [('r', '5')])
        fase(pg, 'bet', t + ' começa nas apostas')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:10\"]')", 5)
        tela(pg, t + ' apostas')
        r = pg.eval("[%s.chips,[...document.querySelectorAll('.l7-panel [data-act^=\"bet:\"]')].map(b=>b.disabled),!!document.querySelector('#mgPad')]" % ME)
        ok(r == [200, [False] * 4, False], '[%s] 200 fichas e quatro apostas' % t, r)
        saldo = pg.eval("(petLoad20(),PET.coins)")
        foto(pg, t.replace(' ', '-') + '-1-apostas')
        # rodada 1: Blackjack natural paga 3:2
        ato(pg, 'bet:10')
        fase(pg, 'pay', t + ' natural resolve sozinho')
        r = pg.eval("[%s.chips,%s.net,%s.hands[0].res,MG.g.view().hide,MG.g.view().dealer.length]" % (ME, ME, ME))
        ok(r == [215, 15, 'bj', False, 2], '[%s] Blackjack paga 3:2' % t, r)
        espera(pg, "ARC.ach.bj_natural&&prog38().bj.bj_natural===1", '[%s] conquista do natural' % t)
        foto(pg, t.replace(' ', '-') + '-2-natural')
        # rodada 2: dividir o par, dobrar uma das mãos, casa estoura
        sapato(pg, ['8', '6', '81', 'T', '3', 'T1', 'T2', 'T3'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 2')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:20\"]')", 5)
        ato(pg, 'bet:20')
        fase(pg, 'play', t + ' sua vez')
        pg.wait("document.querySelector('.l7-panel [data-act=split]:not(:disabled)')", 5)
        r = pg.eval("[MG.g.view().dealer.length,MG.g.view().hide,JSON.stringify(MG.g.view()).includes('reserved')]")
        ok(r == [1, True, False], '[%s] a carta fechada não aparece no retrato' % t, r)
        tela(pg, t + ' decisão')
        contraste(pg, '#mgRoot .l7-panel *', t + ' decisão', temas=not mob)
        foto(pg, t.replace(' ', '-') + '-3-decisao')
        ato(pg, 'split')
        espera(pg, "%s.hands.length===2&&%s.chips===175" % (ME, ME), '[%s] dividir o par custa outra aposta' % t)
        ok(pg.eval("document.querySelector('.l7-panel [data-act=split]').disabled&&!document.querySelector('.l7-panel [data-act=double]').disabled"), '[%s] uma divisão por rodada; dobrar vale depois de dividir' % t)
        pg.frames(3)
        foto(pg, t.replace(' ', '-') + '-4-divisao')
        ato(pg, 'double')
        espera(pg, "%s.hi===1&&%s.hands[0].dbl&&%s.hands[0].cards.length===3" % (ME, ME, ME), '[%s] dobrar dá uma carta só e passa para a outra mão' % t)
        ok(pg.eval("document.querySelector('.l7-panel [data-act=double]')!==null"), '[%s] painel acompanha a segunda mão' % t)
        pg.eval("document.activeElement.blur()")
        pg.key('s', 'KeyS', 83, text='s')
        fase(pg, 'pay', t + ' parar pelo teclado encerra')
        r = pg.eval("[%s.chips,%s.net,%s.hands.map(h=>h.res),MG.g.view().dealer.length]" % (ME, ME, ME))
        ok(r == [275, 60, ['win', 'win'], 3], '[%s] as duas mãos vencem a casa estourada' % t, r)
        espera(pg, "ARC.ach.bj_split&&ARC.ach.bj_dobro", '[%s] conquistas de dividir e dobrar' % t)
        # rodada 3: seguro contra o Ás, casa com Blackjack
        sapato(pg, ['T', 'A', '7', 'K'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 3')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:10\"]')", 5)
        ato(pg, 'bet:10')
        fase(pg, 'ins', t + ' Ás da casa oferece seguro')
        pg.wait("document.querySelector('.l7-panel [data-act=\"ins:1\"]')", 5)
        tela(pg, t + ' seguro')
        foto(pg, t.replace(' ', '-') + '-5-seguro')
        ato(pg, 'ins:1')
        fase(pg, 'pay', t + ' casa confere a carta fechada')
        r = pg.eval("[%s.chips,%s.net,%s.insPay,%s.hands[0].res]" % (ME, ME, ME, ME))
        ok(r == [275, 0, 15, 'lose'], '[%s] seguro paga 2:1' % t, r)
        espera(pg, "ARC.ach.bj_seguro", '[%s] conquista do seguro' % t)
        # rodada 4: pedir e estourar (a casa não compra)
        sapato(pg, ['T', 'T1', '6', '7', 'K'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 4')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:50\"]')", 5)
        ato(pg, 'bet:50')
        fase(pg, 'play', t + ' sua vez')
        pg.wait("document.querySelector('.l7-panel [data-act=hit]:not(:disabled)')", 5)
        ato(pg, 'hit')
        fase(pg, 'pay', t + ' estouro encerra a rodada')
        r = pg.eval("[%s.chips,%s.hands[0].st,MG.g.view().dealer.length]" % (ME, ME))
        ok(r == [225, 'bust', 2], '[%s] estourar perde a aposta e a casa não compra' % t, r)
        # rodada 5: tempo esgotado aposta e para sozinho; empate no 17 mole
        sapato(pg, ['T', '6', '7', 'A'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 5')
        pg.eval("MG.g.st().dl=0")
        fase(pg, 'play', t + ' sem resposta, aposta a anterior')
        ok(pg.eval("%s.bet===50" % ME), '[%s] aposta automática repete a última' % t, pg.eval("%s.bet" % ME))
        pg.eval("MG.g.st().seats[0].dl=0")
        fase(pg, 'pay', t + ' sem resposta, para sozinho')
        r = pg.eval("[%s.chips,%s.hands[0].res,MG.g.view().dealer.length,T3.lote7.bj.val(MG.g.view().dealer)]" % (ME, ME))
        ok(r == [225, 'push', 2, {'t': 17, 'soft': True}], '[%s] a casa para no 17 mole' % t, r)
        pg.wait("document.querySelector('.l7-panel [data-act=next]')", 5)
        ato(pg, 'next')
        espera(pg, "MG.over&&!document.getElementById('mgOver').hidden", '[%s] termina com C.finish depois das 5 rodadas' % t)
        r = pg.eval("[MG.over.rows.map(q=>[q.s,q.w]),MG.over.unit,!!document.querySelector('#mgOver .r38-t'),!!document.querySelector('#mgOver .r38-earn'),getComputedStyle(document.querySelector('.l7-panel')).display]")
        ok(r == [[[225, True]], 'fichas', True, True, 'none'], '[%s] resultado, tabela, recompensa e controles fora do caminho' % t, r)
        ok(pg.eval("(petLoad20(),PET.coins)") >= saldo, '[%s] as fichas de brinquedo não debitam Óbolos' % t)
        estouro(pg, t + ' fim')
        pg.frames(6)
        foto(pg, t.replace(' ', '-') + '-6-fim')
        # jogar de novo monta tudo outra vez; ficar sem fichas encerra
        clica(pg, '#mgAgain')
        pg.wait("MG.view==='game'&&!MG.over&&MG.g.l7==='blackjack'", 8)
        pg.eval("MG.C.t0=Date.now()-1")
        fase(pg, 'bet', t + ' jogar de novo')
        ok(pg.eval("document.querySelectorAll('.l7-panel').length===1&&%s.chips===200" % ME), '[%s] um painel só, fichas novas' % t)
        pg.eval("MG.g.st().seats[0].chips=5;MG.g.st().S")
        pg.eval("(()=>{const S=MG.g.st();S.ph='pay';S.next=0})()")
        espera(pg, "MG.over&&MG.over.rows[0].s===5&&!MG.over.rows[0].w", '[%s] sem fichas a mesa encerra' % t)
        pg.eval("mgClose()")
        fecha(br, pg, t)


def bj_ritual(br, url):
    for w, h, mob in TAMANHOS:
        t = 'bj ritual %d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval("window.__l7Fast=true")
        abrir_pelo_hub(pg, 'blackjack', 'solo')
        sapato(pg, ['5', '9', '6', '8', 'T3', '2'])
        comecar_solo(pg, [('m', 'ritual'), ('r', '5')])
        fase(pg, 'bet', t + ' apostas')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:10\"]')", 5)
        ok(pg.eval("JSON.stringify(%s.rit)" % ME) == J({'e': 1, 't': 1, 'p': 1}).replace(' ', ''), '[%s] começa com um ritual de cada' % t)
        ato(pg, 'bet:10')
        fase(pg, 'play', t + ' sua vez')
        pg.wait("document.querySelector('.l7-panel [data-act=e]:not(:disabled)')", 5)
        tela(pg, t + ' rituais')
        ato(pg, 'e')
        espera(pg, "document.querySelector('.l7-peek')&&document.querySelector('.l7-peek').textContent.includes('10 de Verdade')", '[%s] Espiar mostra a próxima carta' % t)
        r = pg.eval("[MG.g.st().reserved===undefined,MG.g.st().seats[0].reserved,%s.rit.e,['t','p'].map(a=>document.querySelector('.l7-panel [data-act='+a+']').disabled),JSON.stringify(MG.g.view()).includes('reserved')]" % ME)
        ok(r == [True, C('T', 3), 0, [True, True], False], '[%s] a carta fica guardada, um ritual por rodada, fora do retrato' % t, r)
        pg.frames(4)
        foto(pg, t.replace(' ', '-') + '-1-espiar')
        ato(pg, 'hit')
        fase(pg, 'pay', t + ' compra a carta espiada')
        r = pg.eval("[%s.hands[0].cards,%s.hands[0].res,!!document.querySelector('.l7-peek')]" % (ME, ME))
        ok(r == [[C('5'), C('6'), C('T', 3)], 'win', False], '[%s] a carta espiada é a que chega' % t, r)
        espera(pg, "ARC.ach.bj_ritual", '[%s] conquista do ritual' % t)
        # Pacto: dobra depois de já ter pedido
        sapato(pg, ['2', 'T', '3', '8', '4', 'T1'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 2')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:20\"]')", 5)
        ato(pg, 'bet:20')
        fase(pg, 'play', t + ' sua vez')
        pg.wait("document.querySelector('.l7-panel [data-act=hit]:not(:disabled)')", 5)
        ato(pg, 'hit')
        espera(pg, "%s.hands[0].cards.length===3&&!document.querySelector('.l7-panel [data-act=p]').disabled" % ME, '[%s] Pacto continua disponível com três cartas' % t)
        ato(pg, 'p')
        espera(pg, "%s.hands[0].pact&&%s.hands[0].bet===40&&%s.hands[0].st==='play'" % (ME, ME, ME), '[%s] Pacto dobra e a mão segue aberta' % t)
        ato(pg, 'hit')
        espera(pg, "%s.hands[0].cards.length===4" % ME, '[%s] segue pedindo depois do Pacto' % t)
        ato(pg, 'stand')
        fase(pg, 'pay', t + ' 19 contra 18')
        ok(pg.eval("%s.net===40" % ME), '[%s] Pacto paga em dobro' % t, pg.eval("%s.net" % ME))
        # Trocar mão
        sapato(pg, ['T', 'T1', '6', '7', 'A', 'K'])
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 3')
        pg.wait("document.querySelector('.l7-panel [data-act=\"bet:10\"]')", 5)
        ato(pg, 'bet:10')
        fase(pg, 'play', t + ' sua vez')
        pg.wait("document.querySelector('.l7-panel [data-act=t]:not(:disabled)')", 5)
        ato(pg, 't')
        fase(pg, 'pay', t + ' a troca dá 21')
        r = pg.eval("[%s.hands[0].cards,%s.hands[0].res,%s.net]" % (ME, ME, ME))
        ok(r == [[C('A'), C('K')], 'win', 10], '[%s] 21 por troca não é natural (paga 1:1)' % t, r)
        # reabastece na rodada 4 (a cada 3 rodadas no médio)
        soma = pg.eval("Object.values(%s.rit).reduce((a,b)=>a+b,0)" % ME)
        ato(pg, 'next')
        fase(pg, 'bet', t + ' rodada 4')
        ok(pg.eval("Object.values(%s.rit).reduce((a,b)=>a+b,0)" % ME) == soma + 1, '[%s] ganha um ritual novo na 4ª rodada' % t)
        pg.eval("mgClose()")
        fecha(br, pg, t)


def bj_mesa(br, url):
    for mob in (False, True):
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        t = 'bj mesa %d' % (390 if mob else 1440)
        for pg in (h, g):
            pg.eval("window.__l7Fast=true")
        escuta(g)
        escuta(h)
        s.criar('blackjack', opt={'m': 'ritual', 'r': '5'})
        if not mob:
            sapato(h, ['T', '5', '9', '7', '6', '8', 'K4', '21', '91'])
        else:
            sapato(h, ['T', '5', '9', '7', '6', '8', 'K4', '21', '91'])
        s.comecar('blackjack')
        h.eval("MG.C.t0=Date.now()-1")
        g.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.g.view()&&MG.g.view().ph==='bet'&&document.querySelector('.l7-panel [data-act=\"bet:10\"]')", t + ' a convidada recebe a rodada')
        s.ate(h, "MG.g.st().seats[1].key", t + ' o anfitrião recebe a chave da convidada')
        h.pause(100)
        s.ate(h, "document.querySelector('.l7-panel [data-act=\"bet:20\"]')", t + ' anfitrião pode apostar')
        ato(h, 'bet:20')
        ato(g, 'bet:10')
        s.ate(g, "MG.g.view().ph==='play'", t + ' todos apostaram: mesa ao mesmo tempo')
        s.ate(g, "document.querySelector('.l7-panel [data-act=e]:not(:disabled)')", t + ' convidada decide')
        s.ate(h, "document.querySelector('.l7-panel [data-act=hit]:not(:disabled)')", t + ' anfitrião decide ao mesmo tempo')
        r = g.eval("(()=>{const q=__rx.filter(p=>p.t==='bj21s');return{n:q.length,fechada:q.filter(p=>p.s.hide!==false&&p.s.dealer.length>1&&p.s.hide).length,vaza:q.filter(p=>p.s.ph!=='pay'&&p.s.ph!=='dealer'&&p.s.dealer.length>1).length,baralho:q.some(p=>typeof p.s.shoe!=='number'||JSON.stringify(p).includes('reserved'))}})()")
        ok(r['n'] > 0 and r['vaza'] == 0 and not r['baralho'], '[%s] baralho e carta fechada nunca chegam à convidada' % t, r)
        tela(g, t + ' convidada')
        tela(h, t + ' anfitrião')
        foto(g, t.replace(' ', '-') + '-1-convidada')
        # espiada cifrada, só para quem usou
        ato(g, 'e')
        s.ate(g, "document.querySelector('.l7-peek')&&MG.g.local().peek", t + ' a convidada vê a própria espiada')
        r = h.eval("[MG.g.st().seats[1].reserved,!!document.querySelector('.l7-peek'),MG.g.local().peek]")
        ok(r[0] == C('K', 4) and r[1:] == [False, None], '[%s] o anfitrião não vê a espiada alheia na tela' % t, r)
        ok(g.eval("MG.g.local().peek.c") == C('K', 4), '[%s] a carta decifrada é a reservada' % t)
        r = g.eval("(()=>{const q=__rx.filter(p=>p.t==='bj21s').map(p=>p.s.seats[1].peek).filter(Boolean);return{n:q.length,claro:q.some(k=>k.p!==undefined||k.c!==undefined),caixa:q.every(k=>k.b&&k.b.d&&k.b.k)}})()")
        ok(r['n'] > 0 and not r['claro'] and r['caixa'], '[%s] a espiada viaja cifrada' % t, r)
        foto(g, t.replace(' ', '-') + '-2-espiada')
        # comandos repetidos, atrasados e de fora não valem
        antes = h.eval("MG.g.st().seats[1].hands[0].cards.length")
        h.eval("(()=>{const S=MG.g.st(),q=S.seats[1],m={t:'bj21a',id:MG.room.id,a:'hit',r:S.r,ver:q.ver,from:q.u};mgOnMsg(m);mgOnMsg(m);mgOnMsg({...m,ver:q.ver-5});mgOnMsg({...m,r:99,ver:q.ver});mgOnMsg({...m,ver:q.ver,from:'u-intruso'});mgOnMsg({...m,ver:q.ver,a:'next'})})()")
        r = h.eval("[MG.g.st().seats[1].hands[0].cards,MG.g.st().ph]")
        ok(len(r[0]) == antes + 1 and r[0][-1] == C('K', 4), '[%s] repetido ou atrasado não compra duas vezes' % t, r)
        s.ate(g, "MG.g.view().seats[1].hands[0].cards.length===%d" % (antes + 1), t + ' a convidada vê a própria carta')
        s.ate(h, "document.querySelector('.l7-panel [data-act=stand]:not(:disabled)')", t + ' anfitrião para')
        ato(h, 'stand')
        s.ate(g, "(()=>{const m=MG.g.view().seats[1];return m.done||document.querySelector('.l7-panel [data-act=stand]:not(:disabled)')})()", t + ' convidada segue')
        if not g.eval("MG.g.view().seats[1].done"):
            ato(g, 'stand')
        s.ate(g, "MG.g.view().ph==='pay'", t + ' a casa joga e paga')
        s.passa(300)
        a = h.eval("MG.g.view().seats.map(q=>[q.u,q.chips,q.net])")
        b = g.eval("MG.g.view().seats.map(q=>[q.u,q.chips,q.net])")
        ok(a == b, '[%s] o mesmo placar nos dois' % t, (a, b))
        r = g.eval("(()=>{const q=__rx.filter(p=>p.t==='bj21s'),velho=q.find(p=>p.s.ph==='bet'),antes=MG.g.view().ph;mgOnMsg(velho);mgOnMsg(q[q.length-1]);const depois=MG.g.view().ph;mgOnMsg({...velho,from:'u-intruso',n:1e9});return[velho.n>0,antes,depois,MG.g.view().ph]})()")
        ok(r == [True, 'pay', 'pay', 'pay'], '[%s] retrato atrasado, repetido ou de fora não muda a tela' % t, r)
        foto(g, t.replace(' ', '-') + '-3-pagamento')
        foto(h, t.replace(' ', '-') + '-3-pagamento-anfitriao')
        ok(g.eval("!document.querySelector('.l7-panel [data-act=next]')"), '[%s] só o anfitrião adianta a rodada' % t)
        # a convidada não fecha a partida
        g.eval("window.__fin=0;MG.C.finish=()=>{__fin++}")
        s.enviadas = []
        fim = time.time() + 40
        while time.time() < fim and not h.eval("!!MG.over"):
            h.eval("(()=>{const S=MG.g.st();if(!S)return;if(['bet','ins'].includes(S.ph))S.dl=0;if(S.ph==='play')S.seats.forEach(q=>q.dl=0);if(S.ph==='pay')S.next=0})()")
            s.passa(150)
        s.ate(h, "MG.over", t + ' o anfitrião fecha a mesa')
        s.ate(g, "MG.over&&!document.getElementById('mgOver').hidden", t + ' a convidada recebe o resultado')
        a = h.eval("JSON.stringify(MG.over.rows)")
        ok(a == g.eval("JSON.stringify(MG.over.rows)") and h.eval("MG.over.rows.length===2&&MG.over.rows.some(q=>q.w)"), '[%s] mesmo resultado, com vencedor' % t, a)
        ok(g.eval("__fin===0") and 'over' not in s.enviadas, '[%s] só o anfitrião chama C.finish' % t, s.enviadas[:20])
        estouro(g, t + ' fim')
        foto(g, t.replace(' ', '-') + '-4-fim')
        s.fim()
        # quem sai no meio não prende a mesa; quem perde o começo entra pelo retrato
        s.criar('blackjack', extra=[('u-p2', 'Rafael')], opt={'m': 'classico', 'r': '5'})
        s.cortar = {'start'}
        h.eval("mgStartHost()")
        h.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l7==='blackjack'&&MG.g.view()&&MG.g.view().ph==='bet'", t + ' sem o aviso de início, o retrato monta a partida')
        s.cortar = set()
        g.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "document.querySelector('.l7-panel [data-act=\"bet:10\"]')", t + ' e ela pode apostar')
        s.ate(h, "document.querySelector('.l7-panel [data-act=\"bet:10\"]')", t + ' anfitrião aposta')
        tela(g, t + ' três na mesa')
        sapato(h, [])
        ato(h, 'bet:10')
        ato(g, 'bet:10')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
        s.ate(g, "['play','ins','dealer','pay'].includes(MG.g.view().ph)", t + ' quem saiu não segura as apostas')
        foto(h, t.replace(' ', '-') + '-5-tres-na-mesa')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
        fim = time.time() + 40
        while time.time() < fim and not h.eval("!!MG.over"):
            h.eval("(()=>{const S=MG.g.st();if(!S)return;if(['bet','ins'].includes(S.ph))S.dl=0;if(S.ph==='play')S.seats.forEach(q=>q.dl=0);if(S.ph==='pay')S.next=0})()")
            h.pause(120)
        ok(h.eval("!!MG.over&&MG.over.rows.length===3"), '[%s] sozinho na mesa, a partida ainda termina' % t)
        s.fim()
        # convidada que aceita o convite com o Arcade ainda carregando
        if not mob:
            s.criar('blackjack')
            s.g.eval("mgClose()")
            br.call('Target.closeTarget', {'targetId': g.tid})
            g = br.page()
            abrir_app(g, url, 'player', 1440, 900, False)
            g.pause(300)
            g.eval("""(()=>{const ap=document.body.appendChild.bind(document.body);window.__presos=[];document.body.appendChild=function(n){if(n.tagName==='SCRIPT'&&n.src.includes('60q-arcade-lote7')){__presos.push(()=>ap(n));return n}return ap(n)}})()""")
            g.eval("__fake.outbox.length=0")
            s.g = g
            h.eval("mgLeaveRoom();mgCreate('blackjack',true)")
            rid = h.eval("MG.room.id")
            s.passa(3000)
            # sem esperar a promessa: ela só termina quando o arquivo preso chegar
            g.eval("T3.mgOpen();MG.rooms[%s]={r:{id:%s,g:'blackjack',hn:'Mestre',players:[],st:'lobby'},seen:Date.now()};mgJoinRoom(%s);1" % (J(rid), J(rid), J(rid)))
            s.ate(g, "__presos.length===1", t + ' o arquivo do jogo ficou preso no caminho', 20)
            s.passa(600)
            ok(h.eval("MG.room.players.length===1") and g.eval("T3.carga.visible()"), '[%s] enquanto o jogo baixa, ela vê o carregamento e ainda não entrou' % t)
            g.eval("__presos[0]()")
            s.ate(h, "MG.room.players.length===2", t + ' quando o lote chega, ela entra na sala')
            h.eval("mgStartHost()")
            h.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "window.T3.lote7&&MG.view==='game'&&MG.g&&MG.g.l7==='blackjack'&&MG.g.view()&&MG.g.view().seats.length===2", t + ' e a partida aparece para ela', 20)
            s.fim()
        fecha(br, s.h, t + ' anfitrião')
        fecha(br, s.g, t + ' convidada')


# ================================================================== Stop!
def stp_regras(br, url):
    pg = nova(br, url)
    r = pg.eval(r"""(()=>{const s=T3.lote7.stp,cats=[...new Set([...s.CATS.classico,...s.CATS.investigacao].map(c=>c[0]))],ruins=[];let n=0;
      cats.forEach(c=>{[...s.LETTERS].forEach(l=>{const L=(s.BANK[c]||{})[l]||[];if(L.length<3)ruins.push([c,l,'poucas',L.length]);
        if(new Set(L.map(s.norm)).size!==L.length)ruins.push([c,l,'repetida']);
        L.forEach(w=>{n++;if(s.check(w,l)!=='')ruins.push([c,l,w,'letra']);if(w.length>30)ruins.push([c,l,w,'longa']);if(!s.inBank(c,l,w.toUpperCase()))ruins.push([c,l,w,'banco']);
          if(c==='verbo'&&!/(ar|er|ir|or)$/.test(s.norm(w)))ruins.push([c,l,w,'não é verbo'])})});
        Object.keys(s.BANK[c]).forEach(l=>{if(!s.LETTERS.includes(l))ruins.push([c,l,'letra fora do sorteio'])})});
      return{cats:cats.length,n,ruins:ruins.slice(0,12),letras:s.LETTERS,por:['facil','medio','dificil','pesadelo'].map(g=>s.lettersFor(g).join('')),seis:Object.values(s.CATS).map(c=>c.length)}})()""")
    ok(r['cats'] == 9 and r['seis'] == [6, 6] and r['n'] > 700 and not r['ruins'], '[stp regras] banco cobre cada letra x categoria com palavras que começam certo', r)
    ok(not set('KWY') & set(r['letras']) and all(not set('KWY') & set(p) for p in r['por']) and len(r['por'][0]) < len(r['por'][1]) < len(r['por'][2]) == len(r['letras']),
       '[stp regras] K, W e Y nunca saem; o fácil tira as difíceis', r['por'])
    r = pg.eval("(()=>{const c=T3.lote7.stp.check;return[c('Índia','I'),c('  árvore ','A'),c('ÉGUA','E'),c('Casa','B'),c('','A'),c('a','A'),c('...','A'),c('Çapo','C'),c('\"Bola\"','B')]})()")
    ok(r == ['', '', '', 'letra', 'vazia', 'curta', 'vazia', '', ''], '[stp regras] acentos e maiúsculas não atrapalham a conferência', r)
    r = pg.eval("""(()=>{const s=T3.lote7.stp,cats=s.CATS.classico,P=(u,no,ai)=>({u,no:no||[],gone:false,ai:!!ai}),pts=(res,u)=>res[u].map(q=>q.pts);
      const base={a:['Bruno','Belém','Guarda-chuva','Boi','Babá','Qq'],b:['bruno ','BELEM','Balde','','Bombeiro','Beber']};
      base.a[2]='Bau';base.b[2]='baú';
      const ai=s.score({answers:{a:base.a,b:base.b},letter:'B',cats,players:[P('a'),P('b',[],true)],judge:'ai'});
      const lixo=s.score({answers:{a:['Bxqz','Bbbbb','Bru9','Beluga','Barqueiro','Bolar']},letter:'B',cats,players:[P('a')],judge:'ai'});
      const duas=s.score({answers:{a:['Bruno','Blorptown','','','',''],b:['','','','','','']},letter:'B',cats,players:[P('a'),P('b',['a|0','a|1'])],judge:'vote'});
      const eu=s.score({answers:{a:['Blorp','','','','',''],b:[]},letter:'B',cats,players:[P('a',['a|0']),P('b')],judge:'vote'});
      const tres=n=>s.score({answers:{a:['Bruno','','','','','']},letter:'B',cats,players:[P('a'),P('b',['a|0']),P('c',n>1?['a|0']:[])],judge:'vote'}).a[0].pts;
      const quatro=n=>s.score({answers:{a:['Bruno','','','','','']},letter:'B',cats,players:[P('a'),...['b','c','d'].map((u,i)=>P(u,i<n?['a|0']:[]))],judge:'vote'}).a[0].pts;
      const hif=s.score({answers:{a:['','','Guarda-chuva','','',''],b:['','','guardachuva','','','']},letter:'G',cats,players:[P('a'),P('b')],judge:'vote'});
      return{ai:[pts(ai,'a'),pts(ai,'b')],lixo:lixo.a.map(q=>q.why),duas:duas.a.slice(0,2).map(q=>[q.pts,q.why]),eu:eu.a[0].pts,tres:[tres(1),tres(2)],quatro:[quatro(1),quatro(2)],hif:[hif.a[2].pts,hif.b[2].pts]}})()""")
    ok(r['ai'] == [[5, 5, 5, 10, 10, 0], [5, 5, 5, 0, 10, 10]], '[stp regras] 10 única, 5 repetida, 0 inválida ou vazia', r['ai'])
    ok(r['lixo'] == ['perseus', 'perseus', 'perseus', 'única', 'única', 'única'], '[stp regras] o Perseus recusa o que não tem cara de palavra', r['lixo'])
    ok(r['duas'] == [[10, 'única'], [0, 'voto']] and r['eu'] == 10, '[stp regras] mesa de 2: voto não derruba palavra do dicionário; ninguém vota em si', (r['duas'], r['eu']))
    ok(r['tres'] == [10, 0] and r['quatro'] == [10, 0] and r['hif'] == [5, 5], '[stp regras] cai com mais da metade contra; hífen não disfarça repetição', r)
    r = pg.eval("""(()=>{const s=T3.lote7.stp,out=[];for(let d=0;d<4;d++){let v=0,e=0,c=0,N=0;for(const l of s.LETTERS)for(let k=0;k<12;k++)for(const m of ['classico','investigacao']){
      const a=s.botAnswers(s.CATS[m],l,d);a.forEach((w,i)=>{N++;if(!w)v++;else if(s.check(w,l))e++;else if(s.inBank(s.CATS[m][i][0],l,w))c++})}out.push([v/N,e/N,c/N,1-(v+e+c)/N])}return out})()""")
    ok(all(abs(x[3]) < 1e-9 for x in r) and r[0][0] > r[1][0] > r[2][0] > r[3][0] and r[3][1] == 0 and r[0][1] > .05,
       '[stp regras] o Perseus responde com palavras reais; vazios e erros caem com a dificuldade', [[round(v, 3) for v in x] for x in r])
    fecha(br, pg, 'stp regras')


PAL = {'B': ['Bartolomeu', 'Belém', 'Baú', 'Besouro', 'Barbeiro', 'Beber'], 'C': ['Catarina', 'Cuiabá', 'Cálice', 'Coruja', 'Coveiro', 'Cavar'],
       'M': ['Madalena', 'Manaus', 'Mapa', 'Morcego', 'Médico', 'Mentir']}


def digita(pg, i, texto):
    clica(pg, '#l7st%d' % i)
    pg.eval("document.getElementById('l7st%d').select()" % i)
    pg.call('Input.insertText', {'text': texto})


def stp_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'stp solo %d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval("window.__l7Fast=true;window.__stpLetter='B';window.__stpNoBotStop=true")
        abrir_pelo_hub(pg, 'stop', 'ai')
        pg.wait("MG.view==='diff'", 5)
        clica(pg, '[data-diff="medio"]')
        comecar_solo(pg, [('r', '3'), ('b', '2')])
        fase(pg, 'type', t + ' sorteia a letra e abre a folha')
        pg.wait("document.querySelector('#l7st0:not(:disabled)')", 5)
        r = pg.eval("[MG.g.view().letter,MG.g.view().players.length,[...document.querySelectorAll('.l7-field span')].map(e=>e.textContent),[...document.querySelectorAll('.l7-field')].every(l=>l.control&&l.querySelector('span').getClientRects().length),document.querySelector('.l7-stopbtn').disabled]")
        ok(r[0] == 'B' and r[1] == 3 and len(r[2]) == 6 and r[2][0] == 'Nome' and r[3] and r[4] is False, '[%s] seis campos com rótulo visível e dois rivais' % t, r)
        tela(pg, t + ' folha')
        contraste(pg, '#mgRoot .l7-panel *, #mgRoot .g60-chip *', t + ' folha', temas=not mob)
        foto(pg, t.replace(' ', '-') + '-1-folha')
        # digitar não dispara atalhos do jogo nem do site
        pg.eval("window.__k=[];const k=MG.g.key;MG.g.key=(c,d)=>{if(d)__k.push(c);return k(c,d)}")
        clica(pg, '#l7st0')
        for ch, code, vk in [('B', 'KeyB', 66), ('s', 'KeyS', 83), (' ', 'Space', 32), ('h', 'KeyH', 72), ('m', 'KeyM', 77), (',', 'Comma', 188)]:
            pg.key(ch, code, vk, text=ch)
        r = pg.eval("[document.getElementById('l7st0').value,__k.length,MG.view,MG.open]")
        ok(r == ['Bs hm,', 0, 'game', True], '[%s] o que se digita fica no campo' % t, r)
        pg.key('Enter', 'Enter', 13, text='\r')
        ok(pg.eval("document.activeElement.id==='l7st1'&&MG.g.view().stop===null"), '[%s] Enter passa para o próximo campo' % t)
        ok(pg.eval("(()=>{const p=document.querySelector('.l7-stopbtn');p.click();return MG.g.view().stop===null&&document.getElementById('l7stMsg').textContent.includes('preencha')||document.getElementById('l7stMsg').textContent.includes('STOP!')})()"), '[%s] STOP! incompleto não vale' % t)
        digita(pg, 0, 'Casa')
        ok(pg.eval("document.getElementById('l7st0').getAttribute('aria-invalid')==='true'"), '[%s] letra errada é marcada' % t)
        # teclado virtual aberto: a área encolhe e o campo continua à vista
        if mob:
            pg.viewport(390, 460, True)
            pg.pause(150)
            clica(pg, '#l7st5')
            pg.pause(450)
            r = pg.eval("(()=>{const r=document.getElementById('l7st5').getBoundingClientRect();return[Math.round(r.top),Math.round(r.bottom),innerHeight]})()")
            ok(r[0] >= 40 and r[1] <= r[2], '[%s] com o teclado virtual o campo fica visível' % t, r)
            estouro(pg, t + ' teclado')
            foto(pg, t.replace(' ', '-') + '-2-teclado')
            pg.viewport(390, 844, True)
            pg.pause(200)
        for i, p in enumerate(PAL['B']):
            digita(pg, i, p)
        pg.wait("document.querySelector('.l7-stopbtn.ready')", 5)
        pg.eval("MG.g.st().bots['~ai1'].a=['Bartolomeu','Bauru','','Boi','Bombeiro','Brincar'];MG.g.st().bots['~ai2'].a=['','Berlim','','','','']")
        foto(pg, t.replace(' ', '-') + '-3-completa')
        clica(pg, '.l7-stopbtn')
        espera(pg, "MG.g.view().stop&&MG.g.view().stop.u===MG.C.me&&MG.g.view().left<=3000&&MG.g.view().left>1500", '[%s] STOP! dá 3 segundos de aviso' % t)
        ok(pg.eval("!document.getElementById('l7st0').disabled&&document.querySelector('.l7-panel.warn')!==null"), '[%s] no aviso ainda dá para digitar' % t)
        foto(pg, t.replace(' ', '-') + '-4-aviso')
        ini = time.time()
        fase(pg, 'score', t + ' fecha e pontua', 8)
        ok(time.time() - ini > 1.2, '[%s] o aviso dura de verdade' % t, time.time() - ini)
        r = pg.eval("MG.g.view().res[MG.C.me].map(q=>q.pts)")
        ok(r == [5, 10, 10, 10, 10, 10], '[%s] repetida com o Perseus vale 5, única vale 10' % t, r)
        espera(pg, "ARC.ach.st_grito&&ARC.ach.st_cheia&&ARC.ach.st_relampago&&!ARC.ach.st_unicas", '[%s] conquistas do STOP!' % t)
        pg.wait("document.querySelector('.l7-panel [data-act=ready]')", 5)
        tela(pg, t + ' placar')
        contraste(pg, '#mgRoot .l7-panel *', t + ' placar')
        foto(pg, t.replace(' ', '-') + '-5-placar')
        # rodada 2: o tempo acaba com a folha pela metade
        pg.eval("window.__stpLetter='C'")
        ato(pg, 'ready')
        espera(pg, "MG.g.view().r===2&&MG.g.view().ph==='type'&&document.querySelector('#l7st0:not(:disabled)')", '[%s] rodada 2 com folha nova' % t)
        ok(pg.eval("[...document.querySelectorAll('.l7-field input')].every(e=>e.value==='')"), '[%s] campos limpos' % t)
        digita(pg, 0, 'Catarina')
        digita(pg, 1, 'xis errado')
        digita(pg, 2, 'Bola')
        pg.eval("MG.g.st().dl=Date.now()+300")
        fase(pg, 'score', t + ' o tempo encerra sozinho')
        r = pg.eval("MG.g.view().res[MG.C.me].map(q=>q.why)")
        ok(r[0] in ('única', 'repetida') and r[2:] == ['letra', 'vazia', 'vazia', 'vazia'], '[%s] letra errada e vazias valem zero' % t, r)
        # rodada 3: o Perseus grita
        pg.eval("window.__stpLetter='M'")
        pg.wait("document.querySelector('.l7-panel [data-act=ready]')", 5)
        ato(pg, 'ready')
        espera(pg, "MG.g.view().r===3&&MG.g.view().ph==='type'", '[%s] rodada 3' % t)
        pg.eval("MG.g.st().bots['~ai1']={a:T3.lote7.stp.CATS.classico.map(c=>T3.lote7.stp.BANK[c[0]].M[0]),at:Date.now()}")
        espera(pg, "MG.g.view().stop&&MG.g.view().stop.u==='~ai1'&&document.getElementById('l7stMsg').textContent.includes('Perseus gritou STOP!')", '[%s] o Perseus também grita STOP!' % t)
        fase(pg, 'score', t + ' pontua', 8)
        pg.wait("document.querySelector('.l7-panel [data-act=ready]')", 5)
        ato(pg, 'ready')
        espera(pg, "MG.over&&!document.getElementById('mgOver').hidden", '[%s] termina com C.finish' % t)
        r = pg.eval("[MG.over.rows.length,MG.over.rows.map(q=>q.s),MG.over.unit,document.querySelectorAll('#mgOver .r38-t tbody tr').length,MG.over.rows.filter(q=>q.w).length>0]")
        ok(r[0] == 3 and r[1] == sorted(r[1], reverse=True) and r[2] == 'pts' and r[3] == 3 and r[4], '[%s] classificação e tabela por rodada' % t, r)
        estouro(pg, t + ' fim')
        pg.frames(6)
        foto(pg, t.replace(' ', '-') + '-6-fim')
        # investigação oculta
        pg.eval("window.__stpLetter='C';delete window.__stpNoBotStop")
        abrir_pelo_hub(pg, 'stop', 'ai')
        pg.wait("MG.view==='diff'", 5)
        clica(pg, '[data-diff="pesadelo"]')
        comecar_solo(pg, [('m', 'investigacao'), ('r', '2'), ('b', '3')])
        fase(pg, 'type', t + ' investigação')
        pg.wait("document.querySelector('#l7st0:not(:disabled)')", 5)
        r = pg.eval("[[...document.querySelectorAll('.l7-field span')].map(e=>e.textContent),MG.g.view().players.length,MG.g.view().time]")
        ok(r[0] == ['Nome do Suspeito', 'Local da Cena', 'Pista ou Arma', 'Motivo', 'Ofício do Suspeito', 'O que ele fez (verbo)'] and r[1:] == [4, 90000], '[%s] categorias de mistério, três rivais' % t, r)
        tela(pg, t + ' investigação')
        foto(pg, t.replace(' ', '-') + '-7-investigacao')
        for rodada in (1, 2):
            espera(pg, "MG.g.view().r===%d&&MG.g.view().ph==='type'&&document.querySelector('#l7st0:not(:disabled)')" % rodada, '[%s] investigação, rodada %d' % (t, rodada))
            for i, p in enumerate(['Catarina', 'Cemitério', 'Corda', 'Cobiça', 'Coveiro', 'Cavar']):
                digita(pg, i, p)
            pg.eval("Object.values(MG.g.st().bots).forEach(b=>{b.at=0;b.a=b.a.map(()=>'')})")
            pg.wait("document.querySelector('.l7-stopbtn:not(:disabled)')", 5)
            clica(pg, '.l7-stopbtn')
            fase(pg, 'score', t + ' pontua a investigação', 8)
            pg.wait("document.querySelector('.l7-panel [data-act=ready]')", 5)
            ato(pg, 'ready')
        espera(pg, "MG.over&&MG.over.rows[0].u===MG.C.me&&MG.over.rows[0].s===120&&MG.over.rows[0].w", '[%s] vitória com 120 pontos' % t)
        espera(pg, "ARC.ach.st_unicas&&ARC.ach.st_vence&&ARC.ach.st_detetive", '[%s] conquistas de mente única, vitória e detetive' % t)
        pg.eval("mgClose()")
        fecha(br, pg, t)


def stp_mesa(br, url):
    for mob in (False, True):
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        t = 'stp mesa %d' % (390 if mob else 1440)
        for pg in (h, g):
            pg.eval("window.__l7Fast=true;window.__stpLetter='B'")
        escuta(g)
        s.criar('stop', extra=[('u-p2', 'Rafael')], opt={'r': '2'})
        s.comecar('stop')
        h.eval("MG.C.t0=Date.now()-1")
        g.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.g.view()&&MG.g.view().ph==='type'&&document.querySelector('#l7st0:not(:disabled)')", t + ' a folha abre para a convidada', 12)
        s.ate(h, "document.querySelector('#l7st0:not(:disabled)')", t + ' e para o anfitrião')
        hosts = ['Bianca', 'Bahia', 'Blorptila', 'Boi', 'Biólogo', 'Brincar']
        minhas = ['Bianca', 'Bauru', 'Bengala', 'Baleia', 'Bordadeiro', 'Bocejar']
        for i, p in enumerate(hosts):
            digita(h, i, p)
        for i, p in enumerate(minhas):
            digita(g, i, p)
        s.passa(400)
        r = g.eval("(()=>{const q=__rx.filter(p=>p.t==='stps');return{n:q.length,ans:q.filter(p=>p.s.ph!=='vote'&&p.s.ph!=='score'&&p.s.ans).length,texto:/Bahia|Blorptila/.test(JSON.stringify(q)),spin:q.filter(p=>p.s.ph==='spin'&&p.s.letter).length}})()")
        ok(r['n'] > 0 and r == {'n': r['n'], 'ans': 0, 'texto': False, 'spin': 0}, '[%s] digitando, ninguém recebe respostas; a letra só sai depois do sorteio' % t, r)
        tela(g, t + ' folha da convidada')
        foto(g, t.replace(' ', '-') + '-1-folha')
        s.cargas = []
        s.ate(g, "document.querySelector('.l7-stopbtn:not(:disabled)')", t + ' convidada pode gritar')
        clica(g, '.l7-stopbtn')
        s.ate(h, "MG.g.st().stop&&MG.g.st().stop.u==='u-p1'", t + ' o anfitrião confere e aceita o STOP! da convidada')
        s.ate(g, "document.getElementById('l7stMsg')&&document.getElementById('l7stMsg').textContent.includes('Você gritou STOP!')", t + ' aviso nos dois')
        s.ate(h, "MG.g.st().ph==='collect'||MG.g.st().ph==='vote'", t + ' fecha a digitação', 8)
        s.ate(h, "MG.g.st().players.find(p=>p.u==='u-p1').got", t + ' a folha da convidada chega')
        enviado = J(s.cargas)
        ok('stpa' in enviado and '"box"' in enviado and not any(p in enviado for p in minhas), '[%s] as respostas viajam cifradas até o anfitrião' % t, enviado[:300])
        # quem não responde não prende a mesa; folha repetida ou de fora não troca nada
        h.eval("mgOnMsg({t:'stpa',id:MG.room.id,from:'u-p2',k:'sub',r:1,plain:{a:['Bruno','Bahia','','','Barbeiro','Beber']}})")
        h.eval("mgOnMsg({t:'stpa',id:MG.room.id,from:'u-p2',k:'sub',r:1,plain:{a:['Trocado','','','','','']}});mgOnMsg({t:'stpa',id:MG.room.id,from:'u-intruso',k:'sub',r:1,plain:{a:[]}})")
        s.ate(g, "MG.g.view().ph==='vote'&&document.querySelector('.l7-panel [data-act=ready]')", t + ' abre a votação', 10)
        ok(h.eval("MG.g.st().ans['u-p2'][0]==='Bruno'&&Object.keys(MG.g.st().ans).length===3"), '[%s] folha repetida não substitui a primeira' % t)
        r = g.eval("[[...document.querySelectorAll('.l7-vote')].filter(b=>b.dataset.act.startsWith('v:u-p1|')).length,document.querySelectorAll('.l7-vote').length,document.querySelector('.l7-note').textContent]")
        ok(r[0] == 0 and r[1] == 10 and 'mais da metade' in r[2], '[%s] vota nos outros, nunca na própria resposta' % t, r)
        tela(g, t + ' votação')
        contraste(g, '#mgRoot .l7-panel *', t + ' votação')
        foto(g, t.replace(' ', '-') + '-2-votacao')
        s.ate(h, "document.querySelector('.l7-vote')", t + ' anfitrião também vota')
        foto(h, t.replace(' ', '-') + '-2-votacao-anfitriao')
        clica(g, '.l7-vote[data-act="v:u-gm|2"]')
        clica(g, '.l7-vote[data-act="v:u-gm|1"]')
        ok(g.eval("document.querySelector('.l7-vote[data-act=\"v:u-gm|2\"]').getAttribute('aria-pressed')==='true'"), '[%s] o voto fica marcado' % t)
        s.passa(1300)
        ok(h.eval("MG.g.st().players.find(p=>p.u==='u-p1').no.includes('u-gm|2')"), '[%s] o voto chega antes do "pronto"' % t)
        h.eval("mgOnMsg({t:'stpa',id:MG.room.id,from:'u-p2',k:'vote',r:1,no:['u-gm|2','u-p2|0','lixo'],done:true})")
        ok(h.eval("MG.g.st().players.find(p=>p.u==='u-p2').no.join()==='u-gm|2'"), '[%s] voto em si mesmo ou inválido é descartado' % t)
        ato(g, 'ready')
        s.ate(h, "MG.g.st().players.find(p=>p.u==='u-p1').ready", t + ' pronto da convidada')
        ato(h, 'ready')
        s.ate(g, "MG.g.view().ph==='score'&&document.querySelector('.l7-panel [data-act=ready]')", t + ' todos prontos: placar')
        r = h.eval("['u-gm','u-p1','u-p2'].map(u=>MG.g.st().res[u].map(q=>q.pts))")
        ok(r == [[5, 5, 0, 10, 10, 10], [5, 10, 10, 10, 10, 10], [10, 5, 0, 0, 10, 10]], '[%s] dois votos de três derrubam; um só não' % t, r)
        ok(g.eval("JSON.stringify(MG.g.view().res)") == h.eval("JSON.stringify(MG.g.view().res)"), '[%s] o mesmo placar nos dois' % t)
        tela(g, t + ' placar')
        foto(g, t.replace(' ', '-') + '-3-placar')
        g.eval("window.__fin=0;MG.C.finish=()=>{__fin++}")
        s.enviadas = []
        h.eval("window.__stpLetter='M'")
        ato(g, 'ready')
        s.ate(h, "MG.g.st().players.find(p=>p.u==='u-p1').ready", t + ' convidada pronta para a próxima')
        h.eval("mgOnMsg({t:'stpa',id:MG.room.id,from:'u-p2',k:'ready',r:1,ph:'score'})")
        ato(h, 'ready')
        s.ate(g, "MG.g.view().r===2&&MG.g.view().ph==='type'&&document.querySelector('#l7st0:not(:disabled)')", t + ' rodada 2', 12)
        for i, p in enumerate(PAL['M']):
            digita(g, i, p)
        h.eval("MG.g.st().dl=Date.now()+600")
        s.ate(h, "MG.g.st().ph==='collect'", t + ' tempo esgotado recolhe', 8)
        h.eval("MG.g.st().ph==='collect'&&(MG.g.st().dl=Date.now()+900)")
        s.ate(g, "MG.g.view().ph==='vote'", t + ' quem sumiu não prende a coleta', 8)
        ok(h.eval("MG.g.st().ans['u-p1'][0]==='Madalena'"), '[%s] a folha sem STOP! também chega' % t)
        h.eval("MG.g.st().dl=0")
        s.ate(g, "MG.g.view().ph==='score'", t + ' votação tem prazo', 8)
        h.eval("MG.g.st().dl=0")
        s.ate(h, "MG.over", t + ' o anfitrião fecha a partida', 8)
        s.ate(g, "MG.over&&!document.getElementById('mgOver').hidden", t + ' a convidada recebe o resultado')
        a = h.eval("JSON.stringify(MG.over.rows)")
        ok(a == g.eval("JSON.stringify(MG.over.rows)") and h.eval("MG.over.rows[0].u==='u-p1'&&MG.over.rows[0].w"), '[%s] mesmo resultado nos dois' % t, a)
        ok(g.eval("__fin===0") and 'over' not in s.enviadas, '[%s] só o anfitrião chama C.finish' % t)
        estouro(g, t + ' fim')
        foto(g, t.replace(' ', '-') + '-4-fim')
        s.fim()
        # dois jogadores: a convidada sai no meio e a partida termina
        s.criar('stop', opt={'r': '3', 'm': 'investigacao'})
        h.eval("window.__stpLetter='B'")
        s.cortar = {'start'}
        h.eval("mgStartHost()")
        h.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l7==='stop'&&MG.g.view()&&MG.g.view().mode==='investigacao'", t + ' sem o aviso de início, o retrato monta a folha', 10)
        s.cortar = set()
        s.ate(h, "MG.g.st().ph==='type'", t + ' digitando')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
        s.ate(h, "MG.over&&MG.over.rows.length===2", t + ' sozinho na mesa, a partida termina')
        s.fim()
        fecha(br, s.h, t + ' anfitrião')
        fecha(br, s.g, t + ' convidada')


# ================================================================== outras telas
def telas(br, url):
    """deitado, celular estreito e tablet: nada estoura, nada fica sobre o jogo, tudo alcançável"""
    for w, h in [(844, 390), (360, 740), (740, 360), (768, 1024), (1024, 700)]:
        mob = min(w, h) < 500
        pg = nova(br, url, 'player', w, h, mob)
        pg.eval("window.__stpLetter='B';window.__stpNoBotStop=true")
        for g in ('blackjack', 'stop'):
            for opt in ([{'m': 'classico'}, {'m': 'ritual'}] if g == 'blackjack' else [{'b': '3'}]):
                t = 'telas %dx%d %s %s' % (w, h, g, opt.get('m', ''))
                sapato(pg, ['8', '6', '81', 'T'])
                base.abrir_jogo(pg, g, opt)
                if g == 'blackjack':
                    pg.wait("document.querySelector('.l7-panel [data-act=\"bet:10\"]')", 5)
                    pg.pause(250)
                    pg.frames(4)
                    tela(pg, t + ' apostas', (200, 110))
                    ato(pg, 'bet:10')
                    pg.wait("document.querySelector('.l7-panel [data-act=stand]')", 8)
                else:
                    pg.wait("document.querySelector('#l7st0:not(:disabled)')", 8)
                pg.pause(300)
                pg.frames(6)
                tela(pg, t, (200, 110))
                r = pg.eval("""(()=>{const m=document.getElementById('mgMain'),p=document.querySelector('.l7-panel'),b=[...p.querySelectorAll('button:not(:disabled),input')],out=[];
                  for(const e of b){e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!(x&&(x===e||e.contains(x))))out.push(e.dataset.act||e.id)}
                  m.scrollTop=0;p.scrollTop=0;return out})()""")
                ok(not r, '[%s] todos os controles alcançáveis' % t, r)
                pg.frames(3)
                foto(pg, 'telas-%dx%d-%s%s' % (w, h, g, opt.get('m', '')))
                pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
                pg.pause(400)
                estouro(pg, t + ' fim')
                ok(pg.eval("(()=>{const b=document.getElementById('mgToHub');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===b})()"), '[%s] o cartão de resultado é alcançável' % t)
                foto(pg, 'telas-%dx%d-%s%s-fim' % (w, h, g, opt.get('m', '')))
                pg.eval("mgLeaveRoom();mgIdle()")
        # tela cheia em pé
        if w == 360:
            for g in ('blackjack', 'stop'):
                base.abrir_jogo(pg, g)
                pg.eval("mgFull(true)")
                pg.pause(400)
                pg.frames(6)
                tela(pg, 'telas cheia %s' % g, (200, 110))
                foto(pg, 'telas-cheia-%s' % g)
                pg.eval("mgFull(false);mgLeaveRoom();mgIdle()")
        # movimento reduzido: o jogo segue igual
        if w == 768:
            pg.eval("GFX60.force.reduced=true")
            base.abrir_jogo(pg, 'stop')
            espera(pg, "MG.g.view().ph==='type'", '[telas] movimento reduzido: o sorteio termina no mesmo tempo', 6)
            pg.eval("GFX60.force.reduced=null;mgLeaveRoom();mgIdle()")
        pg.eval("mgClose()")
        fecha(br, pg, 'telas %dx%d' % (w, h))


# ================================================================== execução
ROTEIROS = [('carga', carga), ('bj_regras', bj_regras), ('bj_solo', bj_solo), ('bj_ritual', bj_ritual), ('bj_mesa', bj_mesa),
            ('stp_regras', stp_regras), ('stp_solo', stp_solo), ('stp_mesa', stp_mesa), ('telas', telas)]


def main():
    base.CAPTURAS = False
    srv = Server()
    br = Browser(('--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
                  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'))
    try:
        for nome, fn in ROTEIROS:
            if SO and SO != nome:
                continue
            t0 = time.time()
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, '[%s] roteiro interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-900:]))
            print('%s: %.0f s, %d verificações, %d falhas' % (nome, time.time() - t0, base.TOTAL[0], len(base.FALHAS)), flush=True)
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (base.TOTAL[0], len(base.FALHAS)))
    for f in base.FALHAS:
        print(' -', f)
    sys.exit(1 if base.FALHAS else 0)


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    main()
