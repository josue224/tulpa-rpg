"""Expansão do Tulpa Arcade, onda 2: Código do Véu e Esboço Oculto (js/60r-arcade-lote8.js).

    python tests/onda9.py                 (da raiz do repositório)
    python tests/onda9.py --so carga|cd_regras|cd_solo|cd_mesa|gt_regras|gt_solo|gt_classico|gt_telefone|telas
    python tests/onda9.py --capturas      salva as telas em tests/_saida/shots/onda9/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção. Dados
inventados. Os auxiliares vêm do onda6.py (nova, Sala, estouro...) e do onda8.py (clica, contraste,
escuta). As partidas são dirigidas pelos controles reais (mouse, toque e teclado); o tabuleiro e as
palavras são escolhidos pelos ganchos de teste (window.__cdnDeal, __gtWord, __gtChoices, __l8Fast).
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, fecha, estouro, Sala  # noqa: E402
import onda8  # noqa: E402
from onda8 import contraste, escuta, abrir_pelo_hub  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda9')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAMANHOS = [(1440, 900, False), (390, 844, True)]
J = json.dumps
NOTAS = []


def clica(pg, sel, nome=None):
    """clique real; a aba vai para a frente, senão o navegador demora para tratar o evento"""
    pg.call('Page.bringToFront')
    return onda8.clica(pg, sel, nome)


def foto(pg, nome):
    if CAPTURAS:
        pg.call('Page.bringToFront')
        pg.pause(350)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def fim_pg(br, pg, tag):
    ruins = [w for w in pg.warnings if any(k in w for k in ('[lote 8]', '[codigo]', '[esboco]'))]
    ok(not ruins, '[%s] sem avisos dos jogos novos' % tag, ' | '.join(ruins[:5]))
    fecha(br, pg, tag)


ALVOS_JS = r"""(()=>[...document.querySelectorAll('#mgMain .l8-panel button, #mgMain .l8-panel input, #mgMain .l8-panel select, #mgMain .l8-panel summary')].filter(e=>e.getClientRects().length)
  .map(e=>{const r=e.getBoundingClientRect();return[e.dataset.act||e.id||e.textContent.trim().slice(0,12),Math.round(r.width),Math.round(r.height)]}).filter(q=>q[1]<47.5||q[2]<47.5))()"""
SOBRE_JS = r"""(()=>{const c=document.getElementById('mgCv').getBoundingClientRect(),p=document.querySelector('#mgMain .l8-panel');
  if(!p||!p.getClientRects().length)return{cv:[c.width,c.height],sobre:false};const r=p.getBoundingClientRect();
  return{cv:[Math.round(c.width),Math.round(c.height)],sobre:r.left<c.right-1&&r.right>c.left+1&&r.top<c.bottom-1&&r.bottom>c.top+1}})()"""
ALCANCE_JS = r"""(()=>{const m=document.getElementById('mgMain'),p=document.querySelector('.l8-panel'),out=[];
  for(const e of p.querySelectorAll('button:not(:disabled),input:not(:disabled),select')){if(!e.getClientRects().length)continue;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!(x&&(x===e||e.contains(x))))out.push(e.dataset.act||e.id)}
  m.scrollTop=0;p.scrollTop=0;return out})()"""


def tela(pg, tag, minimo=(300, 220)):
    pg.call('Page.bringToFront')
    pg.frames(4)
    estouro(pg, tag)
    r = pg.eval(ALVOS_JS)
    ok(not r, '[%s] botões e campos com 48 px ou mais' % tag, r)
    r = pg.eval(SOBRE_JS)
    ok(not r['sobre'] and r['cv'][0] >= minimo[0] and r['cv'][1] >= minimo[1], '[%s] o jogo é grande e nada fica sobre ele' % tag, r)


def ato(pg, a):
    return clica(pg, '.l8-panel [data-act="%s"]' % a)


def ponto(pg, x, y):
    """ponto lógico do canvas -> coordenada da tela (com o canvas à vista)"""
    pg.call('Page.bringToFront')
    return pg.eval("(()=>{const c=document.getElementById('mgCv');c.scrollIntoView({block:'nearest'});const r=c.getBoundingClientRect();return[r.x+%f*r.width/MG.W,r.y+%f*r.height/MG.H]})()" % (x, y))


def traco(pg, pontos, toque=False, passos=1):
    """arrasta o mouse (ou o dedo) de verdade sobre a lousa"""
    pts = [ponto(pg, *p) for p in pontos]
    cheio = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        for i in range(1, passos + 1):
            cheio.append([a[0] + (b[0] - a[0]) * i / passos, a[1] + (b[1] - a[1]) * i / passos])
    if toque:
        pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cheio[0][0], 'y': cheio[0][1]}]})
        for x, y in cheio[1:]:
            pg.call('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else:
        pg.call('Input.dispatchMouseEvent', {'type': 'mousePressed', 'x': cheio[0][0], 'y': cheio[0][1], 'button': 'left', 'buttons': 1, 'clickCount': 1})
        for x, y in cheio[1:]:
            pg.call('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': x, 'y': y, 'button': 'left', 'buttons': 1})
        pg.call('Input.dispatchMouseEvent', {'type': 'mouseReleased', 'x': cheio[-1][0], 'y': cheio[-1][1], 'button': 'left', 'buttons': 0, 'clickCount': 1})


def pixel(pg, x, y):
    return pg.eval("(()=>{const v=MG.g.board().buf[%d*640+%d];return[v&255,(v>>>8)&255,(v>>>16)&255]})()" % (y, x))


def digita(pg, sel, texto):
    clica(pg, sel)
    pg.eval("document.querySelector(%s).select()" % J(sel))
    pg.call('Input.insertText', {'text': texto})


def abrir_solo(pg, g, modo, opcoes, diff=True):
    abrir_pelo_hub(pg, g, modo)
    if diff:
        pg.wait("MG.view==='diff'", 5)
        clica(pg, '[data-diff="medio"]')
    pg.wait("MG.view==='setup'", 5, 'tela de preparação')
    for k, v in opcoes:
        clica(pg, '[data-s38="%s|%s"]' % (k, v))
    clica(pg, '#s38Go')
    pg.wait("MG.view==='game'&&MG.g&&MG.g.l8", 8, 'partida')
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(4)


# ================================================================== carga
def carga(br, url):
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    ok('src="js/60r-arcade-lote8' not in html, '[carga] o lote não tem <script> no index.html')
    ok('css/40-arcade-lote8.css' in html, '[carga] a folha de estilos do lote está ligada')
    ok('js/60r-bancada-investigacao.js' in html, '[carga] a Bancada (outro 60r) continua no index.html')
    ld = open(os.path.join(RAIZ, 'js', '60d-arcade-loader.js'), encoding='utf-8').read()
    fila = ld[ld.index('var QUEUE'):ld.index('];', ld.index('var QUEUE'))]
    ok(fila.index('60q-arcade-lote7') < fila.index('60r-arcade-lote8'), '[carga] o lote entra na fila depois do lote 7, de quem usa a cifra')
    pg = br.page()
    abrir_app(pg, url, 'player', 1440, 900, False)
    r = pg.eval("[!window.T3.lote8,['codenames','gartic'].map(g=>GAMES12[g]&&GAMES12[g].status),!!document.querySelector('script[src*=\"60r-arcade-lote8\"]')]")
    ok(r == [True, ['soon', 'soon'], False], '[carga] antes de abrir o Arcade nada do lote é baixado, mas os convites já conhecem os jogos', r)
    pg.eval("T3.ensureArcadeLoaded()")
    pg.wait("window.T3.lote8", 20, 'lote carregado')
    r = pg.eval("['codenames','gartic'].map(g=>{const d=GAMES12[g];return[d.status,d.modes.join(),!!d.make,!!d.setup,!!d.desc,!!d.rule,!!d.keys,!!d.touch,!!T3.ost.themes[g],d.max]})")
    ok(r == [['ready', 'ai,mesa', True, True, True, True, True, True, True, 6], ['ready', 'solo,mesa', True, True, True, True, True, True, True, 6]], '[carga] registro completo e tema de trilha', r)
    r = pg.eval("(()=>{const ids=T3.lote8.ach;return{n:ids.length,s:ids.filter(i=>ACH[i].secret).length,semAch:ids.filter(i=>!ACH[i]),semProg:ids.filter(i=>!PROG20[i]),prog:ids.map(i=>PROG20[i]()).filter(p=>!(p[1]>0)),nomes:Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i),jogo:['o7g_codenames','o7g_gartic'].filter(i=>!ACH[i])}})()")
    ok(r['n'] == 16 and r['s'] == 4 and not r['semAch'] and not r['semProg'] and not r['prog'] and not r['nomes'] and not r['jogo'], '[carga] 16 conquistas novas (4 secretas), com progresso e sem nome repetido', r)
    pg.eval("T3.mgOpen()")
    pg.wait("MG.open&&MG.view==='hub'", 8, 'Arcade aberto')
    r = pg.eval("['codenames','gartic'].flatMap(g=>GAMES12[g].modes.map(m=>g+'|'+m))")
    ok(r == ['codenames|ai', 'codenames|mesa', 'gartic|solo', 'gartic|mesa'], '[carga] os dois jogos e seus modos', r)
    ok(pg.eval("BETG30.includes('codenames')&&BETG30.includes('gartic')&&MS30.some(m=>m.id==='play_cdn')&&MS30.some(m=>m.id==='play_gartic')"), '[carga] aposta amistosa e missões do dia')
    ok(pg.eval("['cdns','cdna','gts','gtq','gtk','gtl','gtd'].every(t=>MG_FAST.has(t))"), '[carga] o tráfego novo vai pelo canal da sala')
    pg.eval("mgCreate('codenames',true)")
    ok(pg.eval("!MG.room.bet&&MG.room.opt.m==='equipes'&&MG.room.bots===true&&!!document.getElementById('bots60Sw')&&document.getElementById('bots60Info').textContent.includes('Perseus')&&!!document.querySelector('.l8-seats')"), '[carga] sala do Código: aposta 0, interruptor de bots e escolha de papéis')
    pg.eval("mgOnMsg({t:'join',id:MG.room.id,n:'Rafael',from:'u-p2'})")
    clica(pg, '#bots60Sw')
    r = pg.eval("[MG.room.bots,document.getElementById('mgStart').disabled,document.querySelector('.l8-seats').textContent.includes('Sem bots, falta gente')]")
    ok(r == [False, True, True], '[carga] sem bots, as equipes só começam com os quatro papéis ocupados', r)
    pg.eval("mgStartHost()")
    ok(pg.eval("MG.view==='lobby'&&!MG.g"), '[carga] e forçar o começo volta para a sala')
    pg.eval("mgOnMsg({t:'join',id:MG.room.id,n:'Bia',from:'u-p3'});mgOnMsg({t:'join',id:MG.room.id,n:'Davi',from:'u-p4'})")
    ok(pg.eval("!document.getElementById('mgStart').disabled"), '[carga] com 4 pessoas pode começar sem bots')
    clica(pg, '#bots60Sw')
    pg.eval("mgLeaveRoom();mgCreate('gartic',true)")
    ok(pg.eval("!MG.room.bet&&MG.room.opt.m==='classico'&&MG.room.opt.r==='2'&&!document.querySelector('[data-s38^=\"m|rascunho\"]')"), '[carga] sala do Esboço: Clássico ou Telefone')
    pg.eval("mgOnMsg({t:'join',id:MG.room.id,n:'Rafael',from:'u-p2'})")
    clica(pg, '[data-s38="m|telefone"]')
    r = pg.eval("[document.getElementById('mgStart').disabled,document.querySelector('.l8-tel').textContent,!!document.querySelector('[data-s38^=\"r|\"]')]")
    ok(r[0] is True and 'mínimo de 3' in r[1] and r[2] is False, '[carga] Telefone com 2 pessoas: a sala avisa e não deixa começar', r)
    pg.eval("mgStartHost()")
    ok(pg.eval("MG.view==='lobby'&&!MG.g"), '[carga] e forçar o começo também volta para a sala')
    foto(pg, 'sala-telefone-2')
    pg.eval("mgOnMsg({t:'join',id:MG.room.id,n:'Bia',from:'u-p3'})")
    ok(pg.eval("!document.getElementById('mgStart').disabled&&document.querySelector('.l8-tel').textContent.includes('um desenho')"), '[carga] com 3 pessoas pode começar, com o aviso de corrente curta')
    estouro(pg, 'sala telefone')
    pg.eval("mgClose()")
    fim_pg(br, pg, 'carga')


# ================================================================== Código do Véu: regras
MAR = 'NAVIO ÂNCORA ONDA PIRATA CORAL TUBARÃO BALEIA POLVO FAROL'.split()
OFI = 'MARTELO SERRA PREGO ALICATE FURADEIRA CIMENTO TIJOLO PARAFUSO'.split()
CIV = 'MAÇÃ BANANA UVA MORANGO ABACAXI MANGA CAJU'.split()
ASS = 'CAVEIRA'
PALAVRAS = MAR + OFI + CIV + [ASS]
MAPA = [0] * 9 + [1] * 8 + [2] * 7 + [3]


def tabuleiro(pg):
    pg.eval("window.__cdnDeal={words:%s,map:%s}" % (J(PALAVRAS), J(MAPA)))


def cd_regras(br, url):
    for w, h, mob in TAMANHOS:
        pg = nova(br, url, 'master', w, h, mob)
        t = 'cd regras %d' % w
        if not mob:
            r = pg.eval("""(()=>{const c=T3.lote8.cdn,w=c.WORDS,n=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
              return{n:w.length,uniq:new Set(w.map(n)).size,ruins:w.filter(x=>x.length>10||!/^[A-ZÀ-Ü]+(-[A-ZÀ-Ü]+)?$/.test(x)),sem:w.filter(x=>!c.tags(x).length),multi:w.filter(x=>c.tags(x).length>1).length,temas:Object.keys(c.THEMES).length}})()""")
            ok(r['n'] >= 300 and r['uniq'] == r['n'] and not r['ruins'] and not r['sem'], '[%s] %d palavras distintas, curtas e todas com associações' % (t, r['n']), r)
            NOTAS.append('Código do Véu: %d palavras, %d temas, %d palavras com 2 ou mais associações' % (r['n'], r['temas'], r['multi']))
            r = pg.eval("""(()=>{const c=T3.lote8.cdn,ruim=[];for(let i=0;i<300;i++){const d=c.deal(),n=[0,0,0,0];d.map.forEach(k=>n[k]++);if(d.words.length!==25||new Set(d.words).size!==25||n.join()!=='9,8,7,1'||d.words.some(w=>!c.WORDS.includes(w)))ruim.push([d.words.length,n.join()])}
              const a=c.deal(),b=c.deal();return{ruim:ruim.slice(0,3),dif:a.words.join()!==b.words.join()}})()""")
            ok(not r['ruim'] and r['dif'], '[%s] 25 palavras: 9 Carmesim, 8 Safira, 7 Civis e 1 Entidade, sorteadas' % t, r)
            casos = [('', 'Escreva'), ('mar aberto', 'uma palavra só'), ('abc1', 'só letras'), ('a', '2 a 20'), ('navio', 'no tabuleiro'), ('Navios', 'no tabuleiro'),
                     ('ancora', 'no tabuleiro'), ('supernavio', 'não pode conter'), ('fura', 'não pode conter'), ('pregador', 'derivar'), ('martelada', 'derivar'), ('guarda-onda', 'ONDA')]
            for dica, parte in casos:
                r = pg.eval("T3.lote8.cdn.check(%s,%s)" % (J(dica), J(PALAVRAS)))
                ok('err' in r and parte in r['err'], '[%s] dica recusada: %r' % (t, dica), r)
            for dica in ('OCEANO', 'guarda-roupa', 'frutaria', 'Água'):
                r = pg.eval("T3.lote8.cdn.check(%s,%s)" % (J(dica), J(PALAVRAS)))
                ok(r.get('word') == dica.upper(), '[%s] dica aceita: %r' % (t, dica), r)
            ok(pg.eval("T3.lote8.cdn.check('navios',%s).word==='NAVIOS'" % J(PALAVRAS[1:])), '[%s] palavra já revelada não trava a dica' % t)
            r = pg.eval("(()=>{const s=T3.lote8.cdn.senses;return[s('xqzw'),Object.keys(s('mar')),Object.keys(s('Ferramentas')),Object.keys(s('navio')).sort(),!!s('pirataria')]})()")
            ok(r[0] is None and r[1] == ['mar'] and 'ferramenta' in r[2] and 'mar' in r[3] and 'viagem' in r[3] and r[4], '[%s] o Perseus entende tema, sinônimo, plural, palavra do banco e derivada' % t, r)
            r = pg.eval("""(()=>{const c=T3.lote8.cdn,w=%s,rev=Array(25).fill(-1),k=c.rank(w,rev,'oceano').slice(0,9).map(q=>q[0]).sort((a,b)=>a-b);
              const g=[0,1,2,3,4,5].map(i=>c.agent({words:w,rev,clue:'OCEANO',n:3,made:i%%3,err:0}));
              return{k,g,nada:c.agent({words:w,rev,clue:'XQZW',n:2,made:0,err:0}),zero:c.agent({words:w,rev,clue:'OCEANO',n:0,made:0,err:0}),zero2:c.agent({words:w,rev,clue:'OCEANO',n:0,made:1,err:0}),passa:c.agent({words:w,rev,clue:'OCEANO',n:2,made:2,err:0})}})()""" % J(PALAVRAS))
            ok(r['k'] == list(range(9)) and all(0 <= i < 9 for i in r['g']) and r['nada'] == -1 and r['zero'] >= 9 and r['zero2'] == -1 and r['passa'] == -1,
               '[%s] como agente, o Perseus segue a dica, evita no 0 e passa quando não entende ou já bastou' % t, r)
            r = pg.eval("(()=>{const c=T3.lote8.cdn,q=c.clue({words:%s,map:%s,rev:Array(25).fill(-1),team:0,cap:3});return[q,c.check(q.w,%s).err||'']})()" % (J(PALAVRAS), J(MAPA), J(PALAVRAS)))
            ok(r[0]['n'] == 3 and all(i < 9 for i in r[0]['targets']) and not r[1], '[%s] como espião, o Perseus liga 3 palavras da equipe com uma dica válida' % t, r)
            r = pg.eval("""(()=>{const c=T3.lote8.cdn;let dicas=0,soma=0,ruins=[],fim=0,ent=0,maus=0,palp=0;const N=150;
              for(let g=0;g<N;g++){const d=c.deal(),rev=Array(25).fill(-1),used=[];let team=0,over=false,t=0;
                while(!over&&t<30){t++;const q=c.clue({words:d.words,map:d.map,rev,team,used,cap:3});used.push(q.w);dicas++;soma+=q.n;const v=c.check(q.w,d.words.filter((x,i)=>rev[i]<0));if(v.err||q.n<1||q.n>3)ruins.push([q.w,q.n,v.err]);
                  for(let made=0;made<=q.n&&!over;){const i=c.agent({words:d.words,rev,clue:q.w,n:q.n,made,err:.07});if(i<0)break;if(rev[i]>=0){ruins.push('repetida');over=true;break}rev[i]=d.map[i];made++;palp++;
                    if(d.map[i]===3){over=true;ent++;break}const resta=k=>d.map.some((m,j)=>m===k&&rev[j]<0);if(d.map[i]!==team){maus++;if(d.map[i]<2&&!resta(d.map[i]))over=true;break}if(!resta(team))over=true}
                  team=1-team}
                if(over)fim++}
              return{media:soma/dicas,ruins:ruins.slice(0,4),fim,N,ent:ent/N,maus:maus/palp}})()""")
            ok(not r['ruins'] and r['fim'] >= r['N'] * .95 and r['media'] >= 1.1 and r['maus'] < .3 and r['ent'] < .3,
               '[%s] 150 partidas Perseus contra Perseus: dicas válidas, quase todas terminam antes do limite de turnos' % t, r)
            NOTAS.append('Perseus contra Perseus (erro 7%%): número médio da dica %.2f, palpites errados %.0f%%, Entidade em %.0f%% das partidas, %d/%d terminam antes de 30 turnos'
                         % (r['media'], r['maus'] * 100, r['ent'] * 100, r['fim'], r['N']))
            P = lambda n: J([{'u': 'u%d' % i} for i in range(n)])
            A = lambda n, m='equipes', c={}: pg.eval("T3.lote8.cdn.assign(%s,%s,%s).map(s=>(s.team?'s':'c')+(s.role==='spy'?'s':'a'))" % (P(n), J(m), J(c)))
            r = [A(2), A(3), A(4), A(6), A(4, 'equipes', {'u0': 'sa', 'u1': 'ss'}), A(3, 'equipes', {'u0': 'cs', 'u1': 'cs'}), A(3, 'dupla'), A(2, 'dupla', {'u1': 'cs'})]
            ok(r[0] == ['cs', 'ca'] and r[1] == ['cs', 'ca', 'sa'] and sorted(r[2]) == ['ca', 'cs', 'sa', 'ss'] and r[3].count('cs') == 1 and r[3].count('ss') == 1 and len(r[3]) == 6,
               '[%s] distribuição automática de 2 a 6 pessoas, um espião por equipe' % t, r[:4])
            ok(r[4][:2] == ['sa', 'ss'] and r[5][0] == 'cs' and r[5][1] == 'ca' and r[6] == ['cs', 'ca', 'ca'] and r[7] == ['ca', 'cs'],
               '[%s] a escolha do anfitrião vale; a Dupla tem um espião' % t, r[4:])
        # todas as palavras cabem na carta, neste tamanho
        pg.eval("window.__cdnDeal=null")
        base.abrir_jogo(pg, 'codenames')
        pg.pause(300)
        pg.frames(5)
        r = pg.eval("(()=>{const m=T3.lote8.cdn.WORDS.map(w=>[w,MG.g.measure(w)]);return{min:Math.min(...m.map(q=>q[1].px)),aperto:Math.min(...m.map(q=>q[1].squeeze)),pior:m.sort((a,b)=>a[1].squeeze-b[1].squeeze).slice(0,3).map(q=>q[0]),carta:m[0][1].card}})()")
        ok(r['min'] >= 10.4 and r['aperto'] >= .82 and r['carta'][0] >= 44 and r['carta'][1] >= 44, '[%s] as palavras cabem na carta (letra de 10,5 px ou mais) e a carta é tocável' % t, r)
        NOTAS.append('Código %d px: carta de %.0f x %.0f px, menor letra %.1f px, maior aperto %.2f (%s)' % (w, r['carta'][0], r['carta'][1], r['min'], r['aperto'], r['pior'][0]))
        fim_pg(br, pg, t)


# ================================================================== Código do Véu: solo
CD = "MG.g.view()"


def carta(pg, i, toque=False):
    x, y = pg.eval("(()=>{const c=MG.g.cells()[%d];return[c.x+c.w/2,c.y+c.h/2]})()" % i)
    px, py = ponto(pg, x, y)
    if toque:
        pg.tap(px, py)
    else:
        pg.click(px, py)


def revela(pg, i, toque=False):
    antes = pg.eval("MG.g.view().rev.filter(k=>k>=0).length")
    carta(pg, i, toque)
    try:
        pg.wait("document.querySelector('.l8-panel [data-act=reveal]:not(:disabled)')&&MG.g.local().sel===%d" % i, 4)
    except Falha as e:
        return ok(False, 'escolher a carta %d' % i, e)
    ato(pg, 'reveal')
    return espera(pg, "MG.g.view().rev[%d]>=0" % i, 'carta %d revelada' % i)


def minha_vez(pg, nome, ph='guess', t=15):
    return espera(pg, "MG.g.view().ph===%s&&MG.g.view().turn===0" % J(ph), nome, t)


def cd_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'cd solo %d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval("window.__l8Fast=true")
        # o Perseus erra de propósito por sorteio: aqui o sorteio fica na faixa alta (nunca erra),
        # senão ele pode achar a Entidade ou parar antes e o roteiro muda a cada rodada
        pg.eval("(()=>{let a=%d;Math.random=()=>{a=(a*48271)%%2147483647;return .9+.099*(a/2147483647)}})()" % w)
        tabuleiro(pg)
        abrir_solo(pg, 'codenames', 'ai', [('p', 'agente')])
        minha_vez(pg, t + ' o Perseus dá a primeira dica')
        r = pg.eval("[MG.g.view().remain,MG.g.view().clue,MG.g.view().seats.length,MG.g.local().map,MG.g.view().full,JSON.stringify(MG.g.view()).includes('\"map\"')]")
        ok(r[0] == [9, 8] and r[1]['n'] == 3 and r[1]['by'] == '~ai' and r[3] is None and r[4] is None and r[5] is False, '[%s] Carmesim com 9 começa; o agente não recebe o mapa' % t, r)
        pg.wait("document.querySelector('.l8-panel [data-act=pass]')", 5)
        ok(pg.eval("document.querySelector('.l8-panel [data-act=pass]').disabled&&document.querySelector('.l8-panel [data-act=reveal]').disabled"), '[%s] não passa sem abrir carta nem revela sem escolher' % t)
        tela(pg, t + ' agente')
        contraste(pg, '#mgRoot .l8-panel *, #mgRoot .g60-chip *', t + ' agente', temas=not mob)
        foto(pg, t.replace(' ', '-') + '-1-agente')
        carta(pg, 0, mob)
        espera(pg, "MG.g.local().sel===0&&document.querySelector('.l8-panel [data-act=reveal]').textContent.includes('NAVIO')", '[%s] tocar escolhe e o botão diz a palavra' % t)
        ato(pg, 'cancel')
        ok(pg.eval("MG.g.local().sel===-1&&MG.g.view().rev[0]===-1"), '[%s] dá para soltar a carta' % t)
        revela(pg, 0, mob)
        r = pg.eval("[MG.g.view().rev[0],MG.g.view().remain[0],MG.g.view().left,MG.g.view().ph]")
        ok(r == [0, 8, 3, 'guess'], '[%s] acerto: continua, até número + 1 palpites' % t, r)
        # teclado: seta e Enter duas vezes
        pg.eval("document.activeElement.blur();MG.g.local().cur=0")
        pg.key('ArrowRight', 'ArrowRight', 39)
        pg.key('Enter', 'Enter', 13, text='\r')
        ok(pg.eval("MG.g.local().sel===1"), '[%s] setas e Enter escolhem' % t, pg.eval("[MG.g.local().cur,MG.g.local().sel]"))
        pg.key('Enter', 'Enter', 13, text='\r')
        espera(pg, "MG.g.view().rev[1]===0", '[%s] Enter de novo confirma' % t)
        pg.pause(200)
        foto(pg, t.replace(' ', '-') + '-2-aberta')
        # civil encerra a vez e o rival joga sozinho
        revela(pg, 17, mob)
        ok(pg.eval("MG.g.view().rev[17]===2&&MG.g.view().log.some(e=>e.picks.some(p=>p[0]===17))"), '[%s] Civil encerra a vez' % t)
        espera(pg, "MG.g.view().log.some(e=>e.team===1&&e.picks.length>0)", '[%s] a equipe do Perseus dá dica e revela' % t, 12)
        for _ in range(12):
            if pg.eval("MG.over||MG.g.view().ph==='end'"):
                break
            # o rival pode demorar a jogar, ou encerrar a partida enquanto esperamos
            if not espera(pg, "MG.over||MG.g.view().ph==='end'||(MG.g.view().ph==='guess'&&MG.g.view().turn===0)", '[%s] a vez volta' % t, 40):
                break
            if pg.eval("MG.over||MG.g.view().ph==='end'"):
                break
            while pg.eval("!MG.over&&MG.g.view().ph==='guess'&&MG.g.view().turn===0"):
                falta = pg.eval("MG.g.view().rev.map((k,i)=>k<0&&i<9?i:-1).filter(i=>i>=0)")
                if not falta:
                    break
                if not revela(pg, falta[0], mob):
                    break
        espera(pg, "MG.over&&!document.getElementById('mgOver').hidden", '[%s] chega a C.finish pelos controles' % t, 12)
        r = pg.eval("[MG.over.title,MG.over.rows.map(q=>[q.u,q.w,q.s]),!!document.querySelector('#mgOver .r38-t'),!!document.querySelector('#mgOver .r38-earn'),getComputedStyle(document.querySelector('.l8-panel')).display,prog38().cdn]")
        ok(r[0] == 'Equipe Carmesim venceu' and r[1][0][:2] == [pg.eval('MG.C.me'), True] and r[1][1][0] == '~cd1' and r[1][1][1] is False and r[2] and r[3] and r[4] == 'none' and r[5].get('cd_vence'),
           '[%s] resultado, tabela de dicas, recompensa e conquista' % t, r)
        estouro(pg, t + ' fim')
        foto(pg, t.replace(' ', '-') + '-3-fim')
        # a Entidade termina na hora
        tabuleiro(pg)
        pg.eval("mgLeaveRoom();mgIdle()")
        base.abrir_jogo(pg, 'codenames', {'p': 'agente'})
        minha_vez(pg, t + ' nova partida')
        pg.wait("document.querySelector('.l8-panel [data-act=reveal]')", 5)
        revela(pg, 24, mob)
        espera(pg, "MG.over", '[%s] a Entidade encerra' % t)
        r = pg.eval("[MG.over.title,MG.over.rows.find(q=>q.u===MG.C.me).w,ARC.ach.cd_entidade>0]")
        ok(r == ['Equipe Safira venceu', False, True], '[%s] quem a revela perde (e há a conquista secreta)' % t, r)
        # como Mestre Espião
        tabuleiro(pg)
        pg.eval("ARC.ach={};progPut38(o=>delete o.cdn);mgLeaveRoom();mgIdle()")
        abrir_solo(pg, 'codenames', 'ai', [('p', 'espiao')])
        minha_vez(pg, t + ' o espião escolhe a dica', 'clue')
        pg.wait("!document.getElementById('l8cdForm').hidden", 5)
        ok(pg.eval("JSON.stringify(MG.g.local().map)===JSON.stringify(%s)" % J(MAPA)), '[%s] o espião vê o mapa' % t)
        tela(pg, t + ' espião')
        contraste(pg, '#mgRoot .l8-panel *', t + ' espião', temas=not mob)
        foto(pg, t.replace(' ', '-') + '-4-espiao')
        digita(pg, '#l8cdWord', 'navio')
        ato(pg, 'send')
        espera(pg, "!document.getElementById('l8cdWarn').hidden&&document.getElementById('l8cdWarn').textContent.includes('tabuleiro')", '[%s] dica inválida explica o motivo' % t)
        ok(pg.eval("MG.g.view().ph==='clue'&&document.getElementById('l8cdForce').hidden&&document.getElementById('l8cdWord').value==='navio'"), '[%s] sem gastar a vez e sem apagar o texto' % t)
        digita(pg, '#l8cdWord', 'Xqzwk')
        ato(pg, 'send')
        espera(pg, "!document.getElementById('l8cdForce').hidden&&document.getElementById('l8cdWarn').textContent.includes('não conhece')", '[%s] palavra que o Perseus não conhece é avisada' % t)
        tela(pg, t + ' aviso')
        foto(pg, t.replace(' ', '-') + '-5-desconhecida')
        ato(pg, 'force')
        espera(pg, "MG.g.view().log.some(e=>e.w==='XQZWK'&&!e.picks.length)&&MG.g.view().note.includes('não ligou')||MG.g.view().turn===1", '[%s] enviada assim mesmo, ele passa a vez sem travar' % t, 8)
        minha_vez(pg, t + ' a vez volta ao espião', 'clue', 20)
        pg.wait("!document.getElementById('l8cdForm').hidden", 5)
        # digitar não dispara atalhos
        pg.eval("window.__k=[];const k=MG.g.key;MG.g.key=(c,d)=>{if(d)__k.push(c);return k(c,d)}")
        digita(pg, '#l8cdWord', '')
        for ch, code, vk in [('p', 'KeyP', 80), (' ', 'Space', 32), ('m', 'KeyM', 77)]:
            pg.key(ch, code, vk, text=ch)
        ok(pg.eval("document.getElementById('l8cdWord').value==='p m'&&__k.length===0&&MG.view==='game'"), '[%s] o que se digita fica no campo' % t)
        falta = pg.eval("MG.g.view().rev.slice(0,9).filter(k=>k<0).length")
        digita(pg, '#l8cdWord', 'oceano')
        pg.eval("(()=>{const s=document.getElementById('l8cdNum');s.value='-1';s.dispatchEvent(new Event('change'))})()")
        pg.key('Enter', 'Enter', 13, text='\r')
        espera(pg, "MG.g.view().log.some(e=>e.w==='OCEANO'&&e.n===-1)", '[%s] Enter envia a dica com número livre' % t)
        ate = espera(pg, "MG.over", '[%s] o Perseus decifra e a partida termina' % t, 25)
        if not pg.eval("MG.over&&MG.over.rows.find(q=>q.u===MG.C.me).w"):
            NOTAS.append('%s: a vitória como espião não saiu nesta rodada (o rival do Perseus venceu antes)' % t)
        r = pg.eval("[MG.over.title,!!ARC.ach.cd_vence,!!ARC.ach.cd_felina,!!ARC.ach.cd_tres]")
        ok(ate and r == ['Equipe Carmesim venceu', True, True, True], '[%s] conquistas do espião (%d palavras numa dica)' % (t, falta), r)
        # relógios: sem resposta, o Perseus dá a dica; sem palpites, a partida acaba sozinha
        tabuleiro(pg)
        pg.eval("mgLeaveRoom();mgIdle()")
        base.abrir_jogo(pg, 'codenames', {'p': 'espiao'})
        minha_vez(pg, t + ' espião parado', 'clue')
        pg.eval("MG.g.st().dl=0")
        espera(pg, "MG.g.view().log.some(e=>e.team===0&&e.auto)", '[%s] tempo esgotado: o Perseus dá a dica no seu lugar' % t)
        tabuleiro(pg)
        pg.eval("mgLeaveRoom();mgIdle()")
        base.abrir_jogo(pg, 'codenames', {'p': 'agente'})
        pg.eval("window.__idle=setInterval(()=>{const s=MG.g&&MG.g.st&&MG.g.st();if(!s)return;if(s.ph==='guess'&&s.turn===0)s.dl=0;if(s.turn===1&&s.ph==='guess')s.dl=0},60)")
        espera(pg, "MG.over", '[%s] ninguém abrindo carta, a partida termina' % t, 30)
        ok(pg.eval("MG.g.st().idle>=4&&MG.g.st().why==='parada'"), '[%s] quatro turnos parados encerram' % t, pg.eval("[MG.g.st().idle,MG.g.st().why,MG.g.st().turns]"))
        pg.eval("clearInterval(__idle);mgLeaveRoom();mgIdle()")
        tabuleiro(pg)
        base.abrir_jogo(pg, 'codenames', {'p': 'agente'})
        minha_vez(pg, t + ' limite de turnos')
        pg.eval("MG.g.st().turns=29;MG.g.st().dl=0")
        espera(pg, "MG.over&&MG.g.st().why==='limite'", '[%s] o limite de 30 turnos encerra' % t, 10)
        pg.eval("mgClose()")
        fim_pg(br, pg, t)


# ================================================================== Código do Véu: mesa
def seg(h, u, v):
    return clica(h, '[data-seat="%s|%s"]' % (u, v))


def cd_mesa(br, url):
    for mob in (False, True):
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        t = 'cd mesa %d' % (390 if mob else 1440)
        for pg in (h, g):
            pg.eval("window.__l8Fast=true")
        escuta(g)
        s.criar('codenames')
        r = h.eval("[[...document.querySelectorAll('.l8-seats li')].map(l=>l.querySelector('.on').dataset.seat),document.querySelector('.l8-seats p.sub').textContent]")
        ok(r[0] == ['u-gm|cs', 'u-p1|ca'] and 'Safira' in r[1], '[%s] distribuição automática e aviso de quem o Perseus assume' % t, r)
        # o anfitrião troca: convidada vira a espiã Carmesim
        seg(h, 'u-p1', 'cs')
        ok(h.eval("MG.room.opt.seats['u-p1']==='cs'&&MG.room.opt.seats['u-gm']==='ca'"), '[%s] pedir o posto de espião troca os dois de lugar' % t, h.eval("MG.room.opt.seats"))
        s.ate(g, "MG.room.opt.seats&&MG.room.opt.seats['u-p1']==='cs'&&document.querySelector('.l8-seats')&&!document.querySelector('[data-seat]')", t + ' a convidada vê os papéis, sem poder mudar')
        estouro(g, t + ' sala')
        estouro(h, t + ' sala anfitrião')
        foto(g, t.replace(' ', '-') + '-0-sala-convidada')
        foto(h, t.replace(' ', '-') + '-0-sala-anfitriao')
        seg(h, 'u-p1', 'ca')
        seg(h, 'u-gm', 'cs')
        s.passa(200)
        s.cargas = []
        tabuleiro(h)
        s.comecar('codenames')
        for pg in (h, g):
            pg.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.g.view()&&MG.g.view().ph==='clue'&&MG.g.view().words.length===25", t + ' tabuleiro nos dois')
        s.ate(h, "!document.getElementById('l8cdForm').hidden", t + ' o anfitrião é o espião')
        r = g.eval("[MG.g.view().seats.map(q=>q.u+':'+q.team+q.role),MG.g.local().map,MG.g.view().words.join()]")
        ok(r[0] == ['u-gm:0spy', 'u-p1:0agent'] and r[1] is None and r[2] == ','.join(PALAVRAS), '[%s] a agente não tem o mapa' % t, r)
        s.passa(600)
        rx = g.eval("JSON.stringify(__rx.filter(m=>m.t==='cdns'))")
        ok(J(MAPA).replace(' ', '') not in rx and '"pm":[' not in rx and '"box":{' not in rx and '"full":[' not in rx, '[%s] nenhum retrato leva o mapa para quem é agente' % t)
        tela(g, t + ' agente esperando')
        # dica do anfitrião; comandos falsos da convidada são ignorados
        g.eval("MG.C.send('cdna',{a:'clue',tv:MG.g.view().tv,w:'TRAPAÇA',n:9})")
        s.passa(300)
        ok(h.eval("MG.g.st().ph==='clue'"), '[%s] agente não dá dica' % t)
        digita(h, '#l8cdWord', 'oceano')
        h.eval("document.getElementById('l8cdNum').value='2'")
        ato(h, 'send')
        s.ate(g, "MG.g.view().ph==='guess'&&MG.g.view().clue.w==='OCEANO'&&document.querySelector('.l8-panel [data-act=reveal]')", t + ' a dica chega à agente')
        tela(g, t + ' agente na vez')
        contraste(g, '#mgRoot .l8-panel *', t + ' agente')
        g.eval("window.__fin=0;MG.C.finish=()=>{__fin++}")
        s.enviadas = []
        tv = g.eval("MG.g.view().tv")
        carta(g, 0, mob)
        g.wait("MG.g.local().sel===0", 4)
        ato(g, 'reveal')
        s.ate(h, "MG.g.st().rev[0]===0", t + ' a carta da convidada abre no anfitrião')
        s.ate(g, "MG.g.view().rev[0]===0&&MG.g.view().left===2", t + ' e volta para ela')
        # repetido, atrasado, de fora e com carta inválida não valem
        h.eval("mgOnMsg({t:'cdna',id:MG.room.id,from:'u-p1',a:'pick',tv:%d,i:1});mgOnMsg({t:'cdna',id:MG.room.id,from:'u-intruso',a:'pick',tv:MG.g.st().tv,i:1});mgOnMsg({t:'cdna',id:MG.room.id,from:'u-p1',a:'pick',tv:MG.g.st().tv,i:99});mgOnMsg({t:'cdna',id:MG.room.id,from:'u-p1',a:'pick',tv:MG.g.st().tv,i:0})" % tv)
        ok(h.eval("MG.g.st().rev[1]===-1&&MG.g.st().made===1"), '[%s] comando atrasado, de intruso ou inválido não muda nada' % t)
        revela_mesa(s, g, 1, mob)
        ato(g, 'pass')
        s.ate(h, "MG.g.st().turn===1", t + ' a convidada passa a vez')
        s.ate(h, "MG.g.st().turn===0&&MG.g.st().ph==='clue'", t + ' o Perseus joga pela Safira e devolve', 20)
        # o espião humano sai: o Perseus assume (aqui, a convidada vira espiã numa nova partida)
        s.fim()
        s.criar('codenames', opt={'seats': {'u-p1': 'cs', 'u-gm': 'ca'}})
        tabuleiro(h)
        s.cargas = []
        g.eval("__rx.length=0")
        s.comecar('codenames')
        for pg in (h, g):
            pg.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.g.local().map&&MG.g.view().ph==='clue'&&!document.getElementById('l8cdForm').hidden", t + ' a espiã convidada abre o mapa cifrado', 12)
        ok(g.eval("JSON.stringify(MG.g.local().map)===JSON.stringify(%s)" % J(MAPA)), '[%s] o mapa dela é o do anfitrião' % t)
        rx = g.eval("JSON.stringify(__rx.filter(m=>m.t==='cdns'))")
        ok('"box":{' in rx and J(MAPA).replace(' ', '') not in rx, '[%s] o mapa viaja cifrado' % t)
        ok(h.eval("MG.g.local().map===null&&!MG.g.view().full"), '[%s] a tela do anfitrião agente não mostra o mapa' % t)
        s.passa(400)
        tela(g, t + ' espiã')
        foto(g, t.replace(' ', '-') + '-1-espia')
        digita(g, '#l8cdWord', 'oceano')
        g.eval("document.getElementById('l8cdNum').value='9'")
        ato(g, 'send')
        s.ate(h, "MG.g.st().ph==='guess'&&MG.g.st().clue.by==='u-p1'", t + ' a dica da convidada vale')
        foto(h, t.replace(' ', '-') + '-1-agente-anfitriao')
        for i in range(9):
            if h.eval("MG.g.st().rev[%d]<0" % i):
                revela_mesa(s, h, i, False, h)
        s.ate(g, "MG.over&&!document.getElementById('mgOver').hidden", t + ' vitória chega à convidada', 12)
        a = h.eval("JSON.stringify(MG.over.rows)")
        ok(a == g.eval("JSON.stringify(MG.over.rows)") and h.eval("MG.over.rows.filter(r=>r.w).length===2&&MG.over.title==='Equipe Carmesim venceu'"), '[%s] mesmo resultado nos dois' % t, a)
        ok(g.eval("__fin===0") and 'over' not in s.enviadas, '[%s] só o anfitrião chama C.finish' % t)
        s.passa(500)
        ok(g.eval("ARC.ach.cd_vence&&ARC.ach.cd_tres&&ARC.ach.cd_limpo&&ARC.ach.cd_golpe") , '[%s] conquistas da espiã no aparelho dela' % t, g.eval("prog38().cdn"))
        estouro(g, t + ' fim')
        foto(g, t.replace(' ', '-') + '-2-fim')
        s.fim()
        # quatro pessoas; sem o aviso de início; espião que sai
        s.criar('codenames', extra=[('u-p2', 'Rafael'), ('u-p3', 'Bia')])
        ok(h.eval("document.querySelector('.l8-seats p.sub').textContent.includes('Todos os papéis')"), '[%s] com 4 pessoas ninguém é o Perseus' % t)
        tabuleiro(h)
        s.cortar = {'start'}
        h.eval("mgStartHost()")
        h.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l8==='codenames'&&MG.g.view()&&MG.g.view().words.length===25", t + ' sem o aviso de início, o retrato monta o tabuleiro', 10)
        s.cortar = set()
        s.passa(800)
        ok(h.eval("MG.g.st().ph==='clue'"), '[%s] a espiã Safira ainda não jogou' % t)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-gm'});mgOnMsg({t:'leave',id:MG.room.id,from:'u-p3'})")
        r = h.eval("MG.g.st().seats.map(q=>[q.u,q.team,q.role,q.gone])")
        spy_s = [q for q in r if q[1] == 1 and q[2] == 'spy'][0]
        digita(h, '#l8cdWord', 'oceano')
        ato(h, 'send')
        s.ate(h, "MG.g.st().ph==='guess'", t + ' dica')
        revela_mesa(s, g, 17, mob)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:%s})" % J(spy_s[0]))
        s.ate(h, "MG.g.st().log.some(e=>e.team===1&&e.by==='~ai')", t + ' o espião saiu e o Perseus assumiu o posto', 15)
        ok(h.eval("!MG.over"), '[%s] a partida continua' % t)
        s.fim()
        # sem bots: o agente herda o posto do espião; sem ninguém para o papel, o outro lado vence
        s.criar('codenames', extra=[('u-p2', 'Rafael'), ('u-p3', 'Bia'), ('u-p4', 'Davi')], opt={'seats': {'u-gm': 'ss', 'u-p1': 'ca', 'u-p2': 'cs', 'u-p3': 'sa', 'u-p4': 'ca'}})
        h.eval("MG.room.bots=false;mgPublish()")
        s.passa(200)
        tabuleiro(h)
        s.comecar('codenames')
        for pg in (h, g):
            pg.eval("MG.C.t0=Date.now()-1")
        s.ate(h, "MG.g.st().ph==='clue'", t + ' sem bots')
        s.passa(900)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
        s.ate(g, "MG.g.view().seats.find(q=>q.u==='u-p1').role==='spy'&&MG.g.local().map&&!document.getElementById('l8cdForm').hidden", t + ' sem bots, a agente assume como espiã e recebe o mapa', 10)
        h.eval("MG.g.st().dl=0")
        s.ate(h, "MG.g.st().turn===1&&!MG.g.st().log.length", t + ' sem bots, ninguém dá a dica no lugar: a vez passa', 8)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p3'})")
        s.ate(g, "MG.over&&MG.over.rows.every(r=>r.u[0]!=='~')", t + ' sem agente Safira, a Carmesim vence', 10)
        ok(h.eval("MG.g.st().why==='saiu'&&MG.g.st().winner===0"), '[%s] motivo registrado' % t)
        s.fim()
        # Cooperativo Dupla
        s.criar('codenames', opt={'m': 'dupla'})
        ok(h.eval("[...document.querySelectorAll('.l8-seats .on')].map(b=>b.dataset.seat).join()==='u-gm|cs,u-p1|ca'"), '[%s] Dupla: um espião e um agente' % t)
        tabuleiro(h)
        s.comecar('codenames')
        for pg in (h, g):
            pg.eval("MG.C.t0=Date.now()-1")
        s.ate(h, "MG.g.st().ph==='clue'&&!document.getElementById('l8cdForm').hidden", t + ' dupla começa')
        r = h.eval("[MG.g.st().deadline-Date.now()]")
        ok(410000 < r[0] <= 420000, "[%s] relógio de 7 minutos no médio" % t, r)
        digita(h, '#l8cdWord', 'fruta')
        ato(h, 'send')
        s.ate(g, "MG.g.view().ph==='guess'&&document.querySelector('.l8-panel [data-act=reveal]')", t + ' agente da dupla')
        antes = h.eval("MG.g.st().deadline")
        revela_mesa(s, g, 17, mob)
        s.ate(h, "MG.g.st().ph==='clue'", t + ' civil encerra o turno')
        ok(abs(antes - h.eval("MG.g.st().deadline") - 20000) < 5 and h.eval("MG.g.st().turn===0"), '[%s] Civil custa 20 s e a vez continua da dupla' % t)
        ato_ok = digita(h, '#l8cdWord', 'ferramenta')
        ato(h, 'send')
        s.ate(g, "MG.g.view().ph==='guess'", t + ' segundo turno')
        antes = h.eval("MG.g.st().deadline")
        revela_mesa(s, g, 9, mob)
        s.ate(h, "MG.g.st().ph==='clue'", t + ' armadilha encerra o turno')
        ok(abs(antes - h.eval("MG.g.st().deadline") - 30000) < 5, '[%s] carta Safira custa 30 s' % t)
        s.passa(300)
        tela(g, t + ' dupla')
        foto(g, t.replace(' ', '-') + '-3-dupla')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
        digita(h, '#l8cdWord', 'oceano')
        ato(h, 'send')
        s.ate(h, "MG.g.st().log.some(e=>e.picks.some(p=>p[2]==='~ai'))||MG.over", t + ' o parceiro saiu: o Perseus assume como agente', 12)
        h.eval("MG.g.st().deadline=Date.now()-1")
        s.ate(h, "MG.over", t + ' o relógio zerado termina a partida', 8)
        ok(h.eval("['tempo','completo','entidade'].includes(MG.g.st().why)"), '[%s] motivo registrado' % t, h.eval("MG.g.st().why"))
        s.fim()
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


def revela_mesa(s, quem, i, toque, h=None):
    h = h or s.h
    s.ate(quem, "MG.g.view().ph==='guess'&&MG.g.view().rev[%d]<0&&document.querySelector('.l8-panel [data-act=reveal]')&&!MG.g.local().pend" % i, 'pronto para abrir %d' % i)
    carta(quem, i, toque)
    s.ate(quem, "MG.g.local().sel===%d&&document.querySelector('.l8-panel [data-act=reveal]:not(:disabled)')" % i, 'carta %d escolhida' % i, 4)
    ato(quem, 'reveal')
    s.ate(h, "MG.g.st().rev[%d]>=0" % i, 'carta %d aberta' % i)
    s.passa(150)


# ================================================================== Esboço: regras da lousa
def gt_regras(br, url):
    pg = nova(br, url)
    t = 'gt regras'
    JS = """(()=>{const G=T3.lote8.gt;
      const ops=[['s',1,0,2,[100,100,300,100,300,300,100,300,100,100]],['s',2,3,0,[320,60,600,420,330,400,320,60]],['f',5,200,200],['f',8,5,5],['s',3,6,1,[10,10,630,470]],['c'],['s',4,9,3,[50,50,590,60]],['u'],['u'],['f',11,200,200]];
      const a=G.board(),b=G.board();ops.forEach(o=>a.apply(o));
      /* os mesmos traços picados em muitos lotes */
      ops.forEach(o=>{if(o[0]!=='s')return b.apply(o);for(let i=0;i<o[4].length;i+=2)b.apply(['s',o[1],o[2],o[3],o[4].slice(i,i+2)])});
      return[a.hash(),b.hash(),a.ops.length,b.ops.length,a.points]})()"""
    r = pg.eval(JS)
    ok(r[0] == r[1] and r[2] == r[3], '[%s] o mesmo livro de operações dá a mesma imagem, em qualquer divisão de lotes' % t, r)
    outro = nova(br, url, 'player', 390, 844, True)
    ok(outro.eval(JS)[0] == r[0], '[%s] e a mesma imagem em outro aparelho' % t)
    fim_pg(br, outro, t + ' celular')
    r = pg.eval("""(()=>{const G=T3.lote8.gt,b=G.board(),px=(x,y)=>{const v=b.buf[y*640+x];return'#'+[v&255,(v>>>8)&255,(v>>>16)&255].map(n=>n.toString(16).padStart(2,'0')).join('')};
      b.apply(['s',1,0,1,[100,100,300,100,300,300,100,300,100,100]]);const antes=b.hash();
      b.apply(['f',3,200,200]);const dentro=[px(200,200),px(110,110),px(290,290),px(50,50),px(200,100)];
      /* halo: pixels claros sobrando entre o preenchimento e a borda */
      let halo=0;for(let y=100;y<=300;y++)for(let x=100;x<=300;x++){const v=b.buf[y*640+x],R=v&255,Gg=(v>>>8)&255,B=(v>>>16)&255;if(R>200&&Gg>150&&B>150)halo++}
      b.apply(['u']);const volta=b.hash()===antes;
      b.apply(['c']);const limpo=px(100,100);b.apply(['u']);const volta2=b.hash()===antes;
      const mesma=b.apply(['f',2,10,10]),h2=b.hash()===antes;b.apply(['u']);
      return{dentro,halo,volta,limpo,volta2,h2}})()""")
    ok(r['dentro'] == ['#d7263d', '#d7263d', '#d7263d', '#ffffff', '#14121a'], '[%s] o balde pinta só a área fechada' % t, r)
    ok(r['halo'] == 0, '[%s] sem contorno claro entre a tinta e o traço (tolerância ao antialias)' % t, r)
    ok(r['volta'] and r['limpo'] == '#ffffff' and r['volta2'] and r['h2'], '[%s] desfazer reverte balde e limpar; balde da mesma cor não muda nada' % t, r)
    r = pg.eval("""(()=>{const G=T3.lote8.gt,b=G.board();let t=performance.now();b.apply(['f',9,0,0]);const cheio=performance.now()-t;const tudo=b.buf.every(v=>v===b.buf[0]);
      b.reset();const p=[];for(let i=0,x=10;x<630;x+=14,i++){p.push(x,i%2?470:10,x,i%2?10:470)}b.apply(['s',1,0,0,p.slice(0,400)]);t=performance.now();b.apply(['f',5,2,240]);const labirinto=performance.now()-t;
      b.reset();t=performance.now();for(let i=0;i<1000;i++){const a=i/20;b.apply(['s',2,i%12,1,[Math.round(320+Math.cos(a)*(i%230)),Math.round(240+Math.sin(a)*(i%230)),Math.round(320+Math.cos(a+.1)*(i%230)),Math.round(240+Math.sin(a+.1)*(i%230))]])}const segs=performance.now()-t;
      /* 60 operações para passar pelos pontos de retorno do desfazer */
      b.reset();for(let i=0;i<60;i++)b.apply(['s',i+10,i%12,2,[10+i*9,20,10+i*9,400]]);for(let i=0;i<27;i++)b.apply(['u']);
      const c=G.board();for(let i=0;i<33;i++)c.apply(['s',i+10,i%12,2,[10+i*9,20,10+i*9,400]]);t=performance.now();b.apply(['u']);const desf=performance.now()-t;c.apply(['u']);
      return{cheio,tudo,labirinto,segs,igual:b.hash()===c.hash(),desf}})()""")
    ok(r['tudo'] and r['cheio'] < 120 and r['labirinto'] < 150, '[%s] balde na folha inteira e num labirinto, sem estourar a pilha' % t, r)
    ok(r['segs'] < 700 and r['igual'] and r['desf'] < 120, '[%s] traço leve e desfazer fiel depois de 60 operações' % t, r)
    NOTAS.append('Lousa (esta máquina): balde da folha %.0f ms, 1000 trechos %.0f ms (%.2f ms cada), desfazer %.0f ms' % (r['cheio'], r['segs'], r['segs'] / 1000, r['desf']))
    r = pg.eval("""(()=>{const G=T3.lote8.gt,b=G.board();b.apply(['s',1,3,2,[10,10,200,220,40,300]]);b.apply(['f',5,600,10]);b.apply(['c']);b.apply(['s',2,0,0,[1,1]]);b.apply(['u']);b.apply(['s',3,9,3,[600,400,5,5]]);
      const p=G.pack(b.ops),q=G.board().load(G.unpack(JSON.parse(JSON.stringify(p))));
      const ruins=[['s',1,99,0,[1,1]],['s',1,0,9,[1,1]],['s',1,0,0,[1]],['s',1,0,0,[640,1]],['s',1,0,0,[-1,1]],['s',1,0,0,[1.5,1]],['f',0,999,1],['x'],null,'u',['s',1,0,0,Array(402).fill(1)]].filter(d=>b.apply(d));
      const lixo=G.unpack([['s',0,0,[0,0,9999,0]],['s',99,0,[1,1]],['f',1,-5,0],null,5,['s',0,0,'x'],['c']]);
      const m=G.board();let n=0;while(m.apply(['s',++n,0,0,Array(400).fill(5)]))if(n>200)break;
      return{igual:q.hash()===b.hash(),ruins:ruins.length,lixo:JSON.stringify(lixo),max:m.points,lim:G.MAXPTS}})()""")
    ok(r['igual'] and r['ruins'] == 0 and r['lixo'] == '[{"k":"c"}]' and r['max'] <= r['lim'], '[%s] desenho compactado volta igual; dados inválidos ou demais são recusados' % t, r)
    casos = [('MAÇÃ', 'maca', 'ok'), ('GUARDA-CHUVA', 'guarda chuva', 'ok'), ('CASTELO', 'castello', 'near'), ('CASTELO', 'castleo', 'near'), ('CASTELO', 'um castelo grande', 'near'), ('GATO', 'gatos', 'near'),
             ('GATO', 'pato', 'near'), ('HELICÓPTERO', 'helicoptro', 'near'), ('TARTARUGA', 'tartarug', 'near'), ('GATO', 'cachorro', 'no'), ('SOL', 'lua', 'no'), ('CASTELO', 'torre', 'no'), ('CASTELO', '', 'no')]
    r = pg.eval("%s.map(c=>T3.lote8.gt.judge(c[0],c[1]))" % J(casos))
    ok(r == [c[2] for c in casos], '[%s] acerto sem acento, "perto" por distância de edição e erro' % t, list(zip(casos, r)))
    r = pg.eval("""(()=>{const w=T3.lote8.gt.WORDS;return{n:w.length,u:new Set(w).size,longas:w.filter(x=>x.length>16),f:T3.lote8.gt.PHRASES.length}})()""")
    ok(r['n'] >= 180 and r['u'] == r['n'] and not r['longas'] and r['f'] >= 15, '[%s] %d temas de desenho distintos' % (t, r['n']), r)
    r = pg.eval("""(()=>{const G=T3.lote8.gt,S=b=>G.score(b),b=G.board(),vazio=S(b);b.apply(['f',3,5,5]);const balde=S(b);b.reset();b.apply(['s',1,0,1,[10,10,60,60]]);const pouco=S(b);b.reset();
      for(let i=0;i<14;i++)b.apply(['s',i+2,[0,3,6,9][i%4],2,[30+i*42,40+(i%3)*30,60+i*40,430-(i%4)*40]]);const rico=S(b);b.apply(['c']);const limpo=S(b);
      b.reset();for(let i=0;i<10;i++)b.apply(['s',i+40,2,3,[10,10+i*40,630,10+i*40]]);const borracha=S(b);return{vazio,balde,pouco,rico,limpo,borracha}})()""")
    ok(r['vazio']['total'] == 0 and r['balde']['total'] <= 8 and r['limpo']['total'] == 0 and r['borracha']['total'] == 0 and 0 < r['pouco']['total'] < 30 and r['rico']['total'] >= 70 and r['rico']['total'] <= 100,
       '[%s] nota honesta: vazio e só balde quase nada; traço variado vale muito' % t, {k: v['total'] for k, v in r.items()})
    r = pg.eval("""(async()=>{const G=T3.lote8.gt,B=T3.lote7.box,k=await B.pair();const fila=[],obj={o:Array.from({length:900},(_,i)=>['s',0,0,[i%600,5,3,4,5,6,7,8]]),t:'segredo do desenho'};
      window.__l8Fast=true;const c=G.courier(m=>fila.push(m));await c.put('x1',obj,k.pub,{to:'u'});while(c.busy()){c.tick();await new Promise(r=>setTimeout(r,17))}
      let got=null;const m=G.mailbox(()=>k.priv,(x,o)=>got=o);const total=fila.length,claro=JSON.stringify(fila).includes('segredo'),maior=Math.max(...fila.map(q=>JSON.stringify(q).length));
      fila.forEach((q,i)=>{if(i!==1&&i!==0)m.take(q)});const falta=m.miss('x1');const antes=got;fila.length=0;c.again('x1',falta);while(c.busy()){c.tick();await new Promise(r=>setTimeout(r,17))}
      const reenvio=fila.length;fila.forEach(q=>{m.take(q);m.take(q)});await new Promise(r=>setTimeout(r,200));window.__l8Fast=false;
      return{total,claro,maior,falta,antes,reenvio,ok:!!got&&JSON.stringify(got)===JSON.stringify(obj)}})()""")
    ok(r['total'] >= 3 and not r['claro'] and r['maior'] < 6500 and r['falta'] == [0, 1] and r['antes'] is None and r['reenvio'] == 2 and r['ok'],
       '[%s] desenho grande vai cifrado em pedaços; só o que faltou é reenviado e repetido não atrapalha' % t, r)
    fim_pg(br, pg, t)


# ================================================================== Rascunho Rápido
RABISCO = [(40, 60), (200, 400), (260, 80), (380, 420), (470, 70), (600, 380), (330, 240), (60, 300), (560, 150), (120, 100)]


def desenha_bem(pg, toque):
    for c, a in [(0, RABISCO[:6]), (3, [(60, 440), (600, 430), (580, 30), (50, 40)]), (6, RABISCO[5:]), (9, [(100, 200), (500, 210), (300, 60), (300, 440)])]:
        ato(pg, 'c:%d' % c)
        traco(pg, a, toque, 3)
    for k in range(6):
        traco(pg, [(80 + k * 80, 100), (110 + k * 80, 380)], toque, 3)


def gt_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'rascunho %d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval("window.__gtWord='GATO'")
        abrir_solo(pg, 'gartic', 'solo', [('r', '3')], diff=False)
        pg.wait("MG.g.st().ph==='draw'&&document.querySelector('.l8-tools [data-act=\"c:3\"]:not(:disabled)')", 8)
        r = pg.eval("[MG.W,MG.H,getComputedStyle(document.getElementById('mgCv')).touchAction,document.querySelector('.l8-msg').textContent,[...document.querySelectorAll('.l8-ink')].length,document.querySelector('.l8-panel').textContent.includes('não reconhece')]")
        ok(r[0] == 640 and r[1] == 480 and r[2] == 'none' and 'GATO' in r[3] and r[4] == 12 and r[5], '[%s] resolução fixa, toque sem rolar a página, tema e aviso da nota' % t, r)
        tela(pg, t + ' lousa', (300, 225))
        contraste(pg, '#mgRoot .l8-panel *, #mgRoot .g60-chip *', t + ' lousa', temas=not mob)
        rolagem = pg.eval("[scrollY,document.getElementById('mgMain').scrollTop]")
        traco(pg, [(100, 100), (300, 100)], mob, 8)
        pg.frames(3)
        ok(pixel(pg, 200, 100) == [20, 18, 26] and pixel(pg, 200, 140) == [255, 255, 255], '[%s] o arrasto desenha onde o dedo passa' % t, [pixel(pg, 200, 100), pixel(pg, 100, 100)])
        traco(pg, [(320, 60), (320, 440)], mob, 12)
        ok(pg.eval("[scrollY,document.getElementById('mgMain').scrollTop]") == rolagem and pg.eval("MG.g.board().ops.length") == 2, '[%s] arrastar na vertical não rola a página' % t)
        r = pg.eval("(()=>{const v=document.getElementById('mgCv').getContext('2d');const c=document.getElementById('mgCv'),s=c.width/640;return[...v.getImageData(Math.round(200*s),Math.round(100*s),1,1).data].slice(0,3)})()")
        ok(sum(r) < 150, '[%s] o traço aparece no canvas' % t, r)
        ato(pg, 'c:3')
        ato(pg, 't:f')
        px, py = ponto(pg, 600, 440)
        (pg.tap if mob else pg.click)(px, py)
        espera(pg, "MG.g.board().ops.length===3", '[%s] balde' % t)
        ok(pixel(pg, 600, 440) == [215, 38, 61], '[%s] o balde pinta' % t, pixel(pg, 600, 440))
        pg.eval("document.activeElement.blur()")
        pg.call('Input.dispatchKeyEvent', {'type': 'rawKeyDown', 'key': 'z', 'code': 'KeyZ', 'windowsVirtualKeyCode': 90, 'modifiers': 2})
        pg.call('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': 'z', 'code': 'KeyZ', 'windowsVirtualKeyCode': 90, 'modifiers': 2})
        espera(pg, "MG.g.board().ops.length===2", '[%s] Ctrl+Z desfaz' % t)
        ato(pg, 'undo')
        espera(pg, "MG.g.board().ops.length===1", '[%s] botão desfazer' % t)
        for ch, code, vk, tool in [('e', 'KeyE', 69, 'e'), ('b', 'KeyB', 66, 'b'), ('g', 'KeyG', 71, 'f')]:
            pg.key(ch, code, vk, text=ch)
            ok(pg.eval("MG.g.kit.K.tool===%s" % J(tool)), '[%s] atalho %s' % (t, ch.upper()))
        pg.key('4', 'Digit4', 52, text='4')
        ok(pg.eval("MG.g.kit.K.s===3"), '[%s] atalhos de tamanho' % t)
        ato(pg, 't:e')
        traco(pg, [(180, 100), (220, 100)], mob, 4)
        ok(pixel(pg, 200, 100) == [255, 255, 255], '[%s] borracha' % t)
        ato(pg, 'clear')
        ok(pg.eval("MG.g.board().ops.length===2&&document.querySelector('.l8-clear').textContent.includes('Limpar?')"), '[%s] limpar pede confirmação' % t)
        ato(pg, 'clear')
        espera(pg, "MG.g.board().ops[MG.g.board().ops.length-1].k==='c'", '[%s] segundo toque limpa' % t)
        ato(pg, 'undo')
        ok(pg.eval("MG.g.board().ops.length===2"), '[%s] e dá para desfazer a limpeza' % t)
        ato(pg, 't:b')
        ato(pg, 's:1')
        # quadros por segundo enquanto se desenha
        pg.eval("window.__f=[];window.__go=true;(()=>{let a=performance.now();const f=n=>{__f.push(n-a);a=n;if(__go)requestAnimationFrame(f)};requestAnimationFrame(f)})()")
        desenha_bem(pg, mob)
        traco(pg, [(20, 20), (620, 460), (20, 460), (620, 20)], mob, 60)
        r = pg.eval("(()=>{__go=false;const f=__f.slice(2).sort((a,b)=>a-b);return[f.length,f[f.length>>1]||0,f[Math.floor(f.length*.95)]||0]})()")
        ok(r[1] < 24, '[%s] a lousa segue fluida desenhando (quadro mediano abaixo de 24 ms)' % t, r)
        NOTAS.append('%s: quadro mediano %.1f ms, 95%% em %.1f ms desenhando (headless)' % (t, r[1], r[2]))
        pg.pause(200)
        foto(pg, t.replace(' ', '-') + '-1-desenho')
        ato(pg, 'deliver')
        pg.wait("MG.g.st().ph==='score'&&document.querySelector('.l8-panel [data-act=next]')", 5)
        r = pg.eval("[MG.g.st().cur.total,document.querySelector('.l8-msg').textContent,document.querySelectorAll('.l8-score li').length,document.querySelector('.l8-panel').textContent.includes('não reconhece')]")
        ok(r[0] >= 60 and 'nota' in r[1] and r[2] >= 4 and r[3], '[%s] nota detalhada e honesta' % t, r)
        n = pg.eval("MG.g.board().ops.length")
        traco(pg, [(10, 10), (100, 100)], mob, 3)
        ok(pg.eval("MG.g.board().ops.length") == n, '[%s] depois de entregar a folha não muda' % t)
        tela(pg, t + ' nota', (300, 225))
        foto(pg, t.replace(' ', '-') + '-2-nota')
        ato(pg, 'next')
        pg.wait("MG.g.st().ph==='draw'&&MG.g.st().r===2", 5)
        ok(pg.eval("MG.g.board().ops.length===0"), '[%s] folha limpa no tema seguinte' % t)
        pg.eval("MG.g.st().dl=0")
        espera(pg, "MG.g.st().ph==='score'&&MG.g.st().cur.total===0", '[%s] tempo esgotado entrega sozinho' % t)
        pg.wait("document.querySelector('.l8-panel [data-act=next]')", 5)
        ato(pg, 'next')
        pg.wait("MG.g.st().ph==='draw'&&MG.g.st().r===3&&document.querySelector('.l8-panel [data-act=deliver]:not(:disabled)')", 5)
        traco(pg, [(100, 100), (400, 300)], mob, 5)
        ato(pg, 'deliver')
        pg.wait("document.querySelector('.l8-panel [data-act=next]')&&MG.g.st().ph==='score'", 5)
        ato(pg, 'next')
        espera(pg, "MG.over&&!document.getElementById('mgOver').hidden", '[%s] três temas e C.finish' % t)
        r = pg.eval("[MG.over.rows[0].s,MG.over.unit,document.querySelectorAll('#mgOver .l8-mini').length,!!document.querySelector('#mgOver .r38-earn'),!!ARC.ach.gt_traco,!!ARC.ach.gt_nota]")
        ok(r[0] > 0 and r[1] == 'pts' and r[2] == 3 and r[3] and r[4], '[%s] resultado com miniaturas, recompensa e conquista' % t, r)
        estouro(pg, t + ' fim')
        foto(pg, t.replace(' ', '-') + '-3-fim')
        pg.eval("mgClose()")
        fim_pg(br, pg, t)


# ================================================================== Gartic Clássico
def hashes(s):
    return s.h.eval("MG.g.board().hash()"), s.g.eval("MG.g.board().hash()")


def sincroniza(s, nome, t=12):
    fim = time.time() + t
    while time.time() < fim:
        s.passa(250)
        a, b = hashes(s)
        if a == b:
            return ok(True, nome)
    return ok(False, nome, (hashes(s), s.h.eval("[MG.g.net().next,MG.g.board().ops.length]"), s.g.eval("[MG.g.net().next,MG.g.board().ops.length,Object.keys(MG.g.net().buf).length]")))


def gt_classico(br, url):
    for mob in (False, True):
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        t = 'gartic %d' % (390 if mob else 1440)
        for pg in (h, g):
            pg.eval("window.__l8Fast=true;window.__gtChoices=['CASTELO','MORCEGO','FOGUETE']")
        escuta(g)
        s.criar('gartic', opt={'r': '1'})
        s.cargas = []
        s.comecar('gartic')
        for pg in (h, g):
            pg.eval("MG.C.t0=Date.now()-1")
        s.ate(h, "MG.g.st().ph==='pick'&&document.querySelector('.l8-panel [data-act=\"w:0\"]')", t + ' o anfitrião escolhe a primeira palavra', 12)
        s.ate(g, "MG.g.view().ph==='pick'&&MG.g.view().drawer==='u-gm'", t + ' a convidada espera')
        h.eval("window.__gtChoices=null")
        s.passa(300)
        rx = g.eval("JSON.stringify(__rx)")
        ok('CASTELO' not in rx and 'MORCEGO' not in rx and g.eval("MG.g.local().words===null"), '[%s] as opções não chegam em claro a quem adivinha' % t)
        tela(h, t + ' escolha')
        ato(h, 'w:0')
        s.ate(g, "MG.g.view().ph==='draw'&&document.querySelector('#l8gtGuess:not(:disabled)')", t + ' desenhando')
        r = g.eval("[MG.g.view().pattern,MG.g.view().word,document.querySelector('.l8-pattern').textContent]")
        ok(r[0] == '_______' and r[1] is None and '7 letras' in r[2], '[%s] só o tamanho da palavra aparece' % t, r)
        s.ate(h, "document.querySelector('.l8-msg').textContent.includes('CASTELO')&&document.querySelector('.l8-tools [data-act=undo]:not(:disabled)')", t + ' quem desenha vê a palavra e as ferramentas')
        # o desenhista desenha com o mouse; a convidada recebe igual
        s.cargas = []
        h.eval("__fake.outbox.length=0;window.__tx=[];window.__send=MG.C.send;MG.C.send=(t,o)=>{__tx.push([t,Date.now(),JSON.stringify(o).length]);return __send(t,o)}")
        ini = time.time()
        for k in range(5):
            traco(h, [(60 + k * 100, 60), (110 + k * 100, 420), (150 + k * 90, 80)], False, 40)
        ato(h, 'c:3')
        traco(h, [(30, 440), (610, 450)], False, 30)
        h.pause(150)
        r = h.eval("(()=>{const k=__tx.filter(q=>q[0]==='gtk'),t=k.map(q=>q[1]);let pico=0;t.forEach((a,i)=>{pico=Math.max(pico,t.filter(b=>b>=a&&b<a+1000).length)});let min=1e9;for(let i=1;i<t.length;i++)min=Math.min(min,t[i]-t[i-1]);return{n:k.length,pico,min,maior:Math.max(...k.map(q=>q[2])),dur:t[t.length-1]-t[0],pontos:MG.g.board().points}})()")
        dur = time.time() - ini
        ok(r['n'] >= 3 and r['pico'] <= 17 and r['min'] >= 55 and r['maior'] < 2200, '[%s] lotes a cada ~60 ms: no máximo 17 por segundo e pequenos' % t, r)
        NOTAS.append('%s: desenhando %.1f s, %d mensagens de traço (pico %d/s, intervalo mínimo %d ms, maior %d bytes), %d pontos' % (t, dur, r['n'], r['pico'], r['min'], r['maior'], r['pontos']))
        sincroniza(s, '[%s] a lousa da convidada fica idêntica' % t)
        r = h.eval("(()=>{const k=__tx.filter(q=>q[0]==='gts');return k.length})()")
        ok(r <= (time.time() - ini) * 10 + 5, '[%s] o retrato não inunda o canal' % t, r)
        s.passa(300)
        tela(g, t + ' adivinhando')
        tela(h, t + ' desenhando', (500, 375))
        contraste(g, '#mgRoot .l8-panel *', t + ' adivinhando')
        foto(g, t.replace(' ', '-') + '-1-adivinhando')
        foto(h, t.replace(' ', '-') + '-1-desenhando')
        # lote perdido: o canal come os traços e a convidada se recupera
        s.cortar = {'gtk'}
        traco(h, [(100, 200), (500, 220)], False, 25)
        ato(h, 'c:9')
        traco(h, [(300, 20), (320, 460)], False, 25)
        s.passa(500)
        ok(hashes(s)[0] != hashes(s)[1], '[%s] (traços cortados de propósito)' % t)
        s.cortar = set()
        sincroniza(s, '[%s] lote perdido é pedido de novo e a lousa volta a bater' % t)
        # intruso e lote repetido não desenham
        antes = hashes(s)[1]
        g.eval("mgOnMsg({t:'gtk',id:MG.room.id,from:'u-p2',turn:MG.g.view().turn,n:MG.g.net().next,d:[['s',9,6,3,[5,5,600,400]]]});mgOnMsg({t:'gtk',id:MG.room.id,from:'u-gm',turn:MG.g.view().turn,n:0,d:[['s',9,6,3,[5,5,600,400]]]})")
        h.eval("mgOnMsg({t:'gtk',id:MG.room.id,from:'u-p1',turn:MG.g.st().turn,n:MG.g.net().next,d:[['c']]})")
        ok(g.eval("MG.g.board().hash()") == antes and h.eval("MG.g.board().ops[MG.g.board().ops.length-1].k==='s'"), '[%s] só quem desenha mexe na lousa; lote repetido é ignorado' % t)
        # desfazer e limpar chegam iguais
        ato(h, 'undo')
        ato(h, 'clear')
        ato(h, 'clear')
        sincroniza(s, '[%s] desfazer e limpar chegam à convidada' % t)
        ato(h, 'undo')
        sincroniza(s, '[%s] desfazer a limpeza também' % t)
        # chutes: errado aparece, perto só para quem chutou, certo sem texto
        s.cargas = []
        digita(g, '#l8gtGuess', 'torre')
        g.key('Enter', 'Enter', 13, text='\r')
        s.ate(h, "MG.g.st().chat.some(c=>c.x==='torre')&&document.querySelector('.l8-chat').textContent.includes('torre')", t + ' chute errado aparece na mesa')
        s.passa(700)
        digita(g, '#l8gtGuess', 'castello')
        ato(g, 'guess')
        s.ate(g, "document.querySelector('.l8-msg').textContent.includes('Está perto')&&document.querySelector('.l8-chat li.near')", t + ' "Está perto!" para quem chutou')
        s.passa(300)
        ok(h.eval("!JSON.stringify(MG.g.st().chat).includes('castello')&&!document.querySelector('.l8-chat').textContent.includes('castello')"), '[%s] o chute perto não aparece para os outros' % t)
        foto(g, t.replace(' ', '-') + '-2-perto')
        s.passa(700)
        digita(g, '#l8gtGuess', 'Castelo')
        ato(g, 'guess')
        s.ate(h, "MG.g.st().ph==='reveal'", t + ' todos acertaram: o turno acaba')
        enviado = J(s.cargas).lower()
        ok('"box"' in enviado and 'castel' not in enviado and 'torre' not in enviado, '[%s] os chutes viajam cifrados até o anfitrião' % t, enviado[:300])
        r = h.eval("[MG.g.st().seats.map(q=>q.score),MG.g.st().chat.slice(-1)[0].t,MG.g.st().chat.slice(-1)[0].x||'']")
        ok(200 < r[0][1] <= 300 and r[0][0] == 80 and r[1] == 'ok' and r[2] == '', '[%s] pontos pela velocidade e pontos de quem desenhou' % t, r)
        s.ate(g, "MG.g.view().word==='CASTELO'&&document.querySelector('.l8-msg').textContent.includes('CASTELO')", t + ' a palavra é revelada no fim do turno')
        s.ate(g, "ARC.ach.gt_acerto&&ARC.ach.gt_rapido", t + ' conquistas de quem acertou')
        s.ate(h, "ARC.ach.gt_artista", t + ' conquista de quem desenhou')
        # turno da convidada: palavras cifradas, escolha e desenho por toque
        h.eval("window.__gtChoices=['MORCEGO','SINO','PIPA']")
        g.eval("__rx.length=0")
        s.ate(g, "MG.g.view().ph==='pick'&&MG.g.view().drawer==='u-p1'&&document.querySelector('.l8-panel [data-act=\"w:1\"]')", t + ' a convidada recebe as três opções', 14)
        ok(g.eval("!JSON.stringify(__rx).includes('MORCEGO')&&MG.g.local().words.join()==='MORCEGO,SINO,PIPA'"), '[%s] as opções dela vieram cifradas' % t)
        h.eval("window.__gtChoices=null")
        tela(g, t + ' escolha da convidada')
        ato(g, 'w:1')
        s.ate(h, "MG.g.st().ph==='draw'&&MG.g.st().word==='SINO'", t + ' a escolha dela vale')
        s.ate(g, "document.querySelector('.l8-msg').textContent.includes('SINO')&&document.querySelector('.l8-tools [data-act=undo]:not(:disabled)')", t + ' ferramentas dela')
        for k in range(4):
            traco(g, [(80 + k * 120, 80), (140 + k * 110, 400)], mob, 20)
            s.passa(200)
        ato(g, 'c:6')
        ato(g, 't:f')
        px, py = ponto(g, 20, 20)
        (g.tap if mob else g.click)(px, py)
        sincroniza(s, '[%s] o desenho da convidada chega igual ao anfitrião' % t)
        # o anfitrião perde lotes e pede de volta a quem desenha
        s.cortar = {'gtk'}
        ato(g, 't:b')
        traco(g, [(40, 240), (600, 250)], mob, 20)
        s.passa(500)
        s.cortar = set()
        sincroniza(s, '[%s] o anfitrião recupera os últimos traços' % t)
        tela(g, t + ' ferramentas da convidada')
        foto(g, t.replace(' ', '-') + '-3-desenhando-convidada')
        foto(h, t.replace(' ', '-') + '-3-adivinhando-anfitriao')
        s.ate(h, "document.querySelector('#l8gtGuess:not(:disabled)')", t + ' anfitrião chuta')
        digita(h, '#l8gtGuess', 'sino')
        ato(h, 'guess')
        g.eval("window.__fin=0;MG.C.finish=()=>{__fin++}")
        s.enviadas = []
        s.ate(g, "MG.over&&!document.getElementById('mgOver').hidden", t + ' depois da rodada, resultado nos dois', 16)
        a = h.eval("JSON.stringify(MG.over.rows)")
        ok(a == g.eval("JSON.stringify(MG.over.rows)") and h.eval("MG.over.rows.length===2&&MG.over.rows[0].s>=MG.over.rows[1].s"), '[%s] mesmo placar nos dois' % t, a)
        ok(g.eval("__fin===0") and 'over' not in s.enviadas, '[%s] só o anfitrião chama C.finish' % t)
        estouro(g, t + ' fim')
        foto(g, t.replace(' ', '-') + '-4-fim')
        s.fim()
        # sem o aviso de início, entrada atrasada no meio do desenho, saída de quem desenha
        s.criar('gartic', extra=[('u-p2', 'Rafael')], opt={'r': '1', 'h': 's'})
        h.eval("window.__gtChoices=['FAROL','SINO','PIPA']")
        s.cortar = {'start', 'gts', 'gtk', 'gtl'}
        h.eval("mgStartHost()")
        h.eval("MG.C.t0=Date.now()-1")
        h.wait("MG.g.st().ph!=='wait'||true", 3)
        s.passa(4600)
        s.ate(h, "MG.g.st().ph==='pick'&&document.querySelector('.l8-panel [data-act=\"w:0\"]')", t + ' sem esperar para sempre por quem não carregou', 10)
        ato(h, 'w:0')
        s.ate(h, "MG.g.st().ph==='draw'&&document.querySelector('.l8-tools [data-act=undo]:not(:disabled)')", t + ' desenhando')
        traco(h, [(100, 100), (500, 300), (200, 380)], False, 30)
        h.eval("window.__gtChoices=null")
        s.passa(500)
        ok(g.eval("MG.view!=='game'"), '[%s] (a convidada ainda não montou a partida)' % t)
        s.cortar = {'start'}
        s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l8==='gartic'&&MG.g.view()&&MG.g.view().ph==='draw'", t + ' o retrato monta a partida de quem chegou atrasado', 10)
        g.eval("MG.C.t0=Date.now()-1")
        s.cortar = set()
        sincroniza(s, '[%s] e a lousa inteira chega pela ressincronização' % t, 15)
        # a caixa cifrada de um chute não vale na boca de outra pessoa
        s.cargas = []
        digita(g, '#l8gtGuess', 'ponte')
        ato(g, 'guess')
        s.ate(h, "MG.g.st().chat.some(c=>c.u==='u-p1'&&c.x==='ponte')", t + ' chute dela')
        copia = [c for c in s.cargas if c.get('t') == 'gtq' and c.get('a') == 'guess'][-1]
        h.eval("mgOnMsg(Object.assign(%s,{from:'u-p2'}))" % J(copia))
        s.passa(500)
        ok(h.eval("!MG.g.st().chat.some(c=>c.u==='u-p2')&&!(MG.g.st().ack['u-p2']||[]).length"), '[%s] chute copiado de outra pessoa é ignorado' % t)
        h.eval("MG.g.st().dl=Date.now()+20000")
        s.ate(h, "MG.g.st().pattern.replace(/_/g,'').length>=1", t + ' dica de letra com o tempo', 6)
        s.ate(g, "MG.g.view().pattern.replace(/_/g,'').length>=1&&MG.g.view().word===null", t + ' a letra aparece sem revelar a palavra')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
        h.eval("MG.g.st().dl=0")
        s.ate(g, "MG.g.view().ph==='pick'&&MG.g.view().drawer==='u-p1'", t + ' tempo esgotado passa ao próximo', 14)
        s.ate(h, "MG.g.st().ph==='draw'||MG.g.st().ph==='pick'", t + ' turno dela')
        h.eval("MG.g.st().ph==='pick'&&(MG.g.st().dl=0)")
        s.ate(h, "MG.g.st().ph==='draw'", t + ' quem não escolhe recebe a primeira palavra', 6)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
        s.ate(h, "MG.over", t + ' sobrou uma pessoa: a partida termina', 8)
        s.fim()
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


# ================================================================== Telefone Sem Fio
class Sala3(Sala):
    """anfitrião e duas pessoas de verdade; o teste leva as mensagens de cada uma para as outras"""

    def __init__(self, br, url, mob=False):
        Sala.__init__(self, br, url, mob)
        self.g2 = nova(br, url, 'player2', 390, 844, True)
        self.g2.eval("T3.mgOpen()")
        self.g2.wait("MG.live", 8, 'canal do Arcade')
        self.g2.eval("__fake.outbox.length=0")

    def passa(self, ms=300):
        fim = time.time() + ms / 1000.0
        pgs = (self.h, self.g, self.g2)
        while True:
            for a in pgs:
                msgs = a.eval("__fake.outbox.splice(0).filter(m=>m.type==='bc')")
                if a is not self.h:
                    arc = [m['payload'] for m in msgs if m['channel'].startswith('tulpa-m')]
                    self.enviadas += [p.get('t') for p in arc]
                    self.cargas += arc
                msgs = [m for m in msgs if m['payload'].get('t') not in self.cortar]
                if msgs:
                    for b in pgs:
                        if b is not a:
                            b.eval("__fake.apply(%s)" % json.dumps(msgs))
            if time.time() >= fim:
                return
            time.sleep(.02)

    def sala(self, opt):
        for pg in (self.h, self.g, self.g2):
            pg.eval("if(!MG.open)T3.mgOpen();mgLeaveRoom();mgIdle();window.__l8Fast=true")
        self.passa(200)
        self.h.eval("mgCreate('gartic',true)")
        self.h.eval("Object.assign(MG.room.opt,%s);mgPublish()" % json.dumps(opt))
        rid = self.h.eval("MG.room.id")
        for pg in (self.g, self.g2):
            self.ate(pg, "MG.rooms[%s]" % J(rid), '[telefone] a sala aparece')
            pg.eval("mgJoinRoom(%s)" % J(rid))
            self.ate(pg, "MG.room&&MG.view==='lobby'", '[telefone] entra')
        self.ate(self.h, "MG.room.players.length===3", '[telefone] três na sala')

    def comeca(self):
        self.h.eval("mgStartHost()")
        for pg in (self.g, self.g2):
            self.ate(pg, "MG.view==='game'&&MG.g&&MG.g.l8==='gartic'", '[telefone] a partida começa')
        for pg in (self.h, self.g, self.g2):
            pg.eval("MG.C.t0=Date.now()-1")


def passo(s, k, t, view):
    for pg in (s.h, s.g, s.g2):
        s.ate(pg, "MG.g.view()&&MG.g.view().ph==='step'&&MG.g.view().k===%d&&document.querySelector('.l8-game,.mg-game').dataset.view===%s" % (k, J(view)), '%s passo %d (%s)' % (t, k + 1, view), 16)


def gt_telefone(br, url):
    for mob in (True, False):
        s = Sala3(br, url, mob)
        h, g, g2 = s.h, s.g, s.g2
        t = 'telefone %d' % (390 if mob else 1440)
        tres = (h, g, g2)
        escuta(g)
        escuta(g2)
        s.sala({'m': 'telefone'})
        s.cargas = []
        s.comeca()
        passo(s, 0, t, 'text')
        r = h.eval("[MG.g.st().N,MG.g.st().order.slice().sort()]")
        ok(r == [3, ['u-gm', 'u-p1', 'u-p2']], '[%s] três correntes' % t, r)
        frases = {'u-gm': 'Um gato astronauta', 'u-p1': 'Polvo tocando sino', 'u-p2': 'Dragão <b>chorando</b> na chuva'}
        tela(g, t + ' frase')
        contraste(g, '#mgRoot .l8-panel *', t + ' frase')
        foto(g, t.replace(' ', '-') + '-1-frase')
        digita(g, '#l8gtText', '')
        ato(g, 'submit') if False else None
        clica(g, '.l8-panel button[type=submit]')
        s.passa(300)
        ok(g.eval("document.querySelector('.l8-msg').textContent.includes('Escreva alguma coisa')&&!MG.g.local().sent"), '[%s] frase vazia não é enviada' % t)
        for pg, u in zip(tres, ('u-gm', 'u-p1', 'u-p2')):
            digita(pg, '#l8gtText', frases[u])
            if u == 'u-p1':
                pg.key('Enter', 'Enter', 13, text='\r')
            else:
                clica(pg, '.l8-panel button[type=submit]')
            s.passa(150)
        passo(s, 1, t, 'draw')
        ordem = h.eval("MG.g.st().order")
        # cada um recebe só o item anterior da própria corrente
        for pg, u in zip(tres, ('u-gm', 'u-p1', 'u-p2')):
            ant = ordem[(ordem.index(u) - 1) % 3]
            msg = pg.eval("document.querySelector('.l8-msg').textContent")
            ok(frases[ant] in msg, '[%s] %s desenha a frase de quem veio antes' % (t, u), [msg, frases[ant]])
        ok(g.eval("!document.querySelector('.l8-msg b')"), '[%s] texto de outra pessoa não vira HTML' % t)
        for pg, u in ((g, 'u-p1'), (g2, 'u-p2')):
            rx = pg.eval("JSON.stringify(__rx)")
            vaza = [f for q, f in frases.items() if q != u and f in rx]
            ok(not vaza, '[%s] nenhuma frase chega em claro a %s' % (t, u), vaza)
        enviado = json.dumps(s.cargas, ensure_ascii=False)
        ok(not any(f in enviado for f in frases.values()), '[%s] as folhas sobem cifradas' % t)
        # um desenho grande (precisa de vários pedaços) e perda de pedaços
        g.eval("(()=>{const b=MG.g.board();for(let k=0;k<28;k++){const p=[];for(let i=0;i<200;i++)p.push((i*7+k*13)%%620+10,(i*11+k*29)%%460+10);b.apply(['s',500+k,k%%12,k%%3,p])}})()".replace('%%', '%'))
        traco(g, [(40, 40), (600, 440)], mob, 20)
        tela(g, t + ' desenho', (300, 220))
        foto(g, t.replace(' ', '-') + '-2-desenho')
        hg = {}
        for pg, u in ((h, 'u-gm'), (g2, 'u-p2')):
            for k in range(3):
                ato(pg, 'c:%d' % (3 + k * 3))
                traco(pg, [(60 + k * 160, 80), (200 + k * 130, 380), (80 + k * 150, 400)], pg is g2, 10)
        for pg, u in zip(tres, ('u-gm', 'u-p1', 'u-p2')):
            hg[u] = pg.eval("MG.g.board().hash()")
        s.cortar = {'gtd'}
        ato(g, 'send')
        s.passa(1300)
        # quem copiar os pedaços de outra pessoa não consegue entregar o desenho dela como seu
        for m in [c for c in s.cargas if c.get('t') == 'gtd' and c.get('from') == 'u-p1' and '.1.u-p1' in c.get('x', '')]:
            copia = dict(m, x=m['x'].replace('.u-p1', '.u-p2'))
            copia['from'] = 'u-p2'
            h.eval("mgOnMsg(%s)" % json.dumps(copia))
        h.pause(500)
        ok(h.eval("!MG.g.st().seats.find(q=>q.u==='u-p2').done"), '[%s] folha copiada de outra pessoa é recusada' % t)
        # e a folha verdadeira dela, com o mesmo nome, continua sendo aceita logo abaixo
        s.cortar = set()
        ato(g2, 'send')
        ato(h, 'send')
        passo(s, 2, t, 'text')
        pedacos = [m for m in s.cargas if m.get('t') == 'gtd' and str(m.get('x', '')).startswith('u') and m.get('from') != 'u-gm']
        maior = max(m.get('z', 0) for m in pedacos)
        ok(maior >= 3 and all(len(m.get('d', '')) <= 4800 for m in pedacos), '[%s] o desenho grande viajou em %d pedaços e se recuperou da perda' % (t, maior), maior)
        NOTAS.append('%s: maior desenho em %d pedaços de até 4800 caracteres' % (t, maior))
        for pg, u in zip(tres, ('u-gm', 'u-p1', 'u-p2')):
            ant = ordem[(ordem.index(u) - 1) % 3]
            ok(pg.eval("MG.g.board().hash()") == hg[ant], '[%s] %s vê o desenho idêntico ao original' % (t, u))
        tela(g, t + ' descrição', (300, 220))
        foto(g, t.replace(' ', '-') + '-3-descreve')
        g.eval("window.__fin=0;MG.C.finish=()=>{__fin++}")
        s.enviadas = []
        h.eval("window.__l8Fast=false")  # álbum no ritmo normal enquanto as primeiras páginas são conferidas
        for pg, u in zip(tres, ('u-gm', 'u-p1', 'u-p2')):
            digita(pg, '#l8gtText', 'Descrito por ' + u)
            clica(pg, '.l8-panel button[type=submit]')
            s.passa(150)
        s.ate(h, "MG.g.view().ph==='album'", t + ' álbum', 16)
        h.eval("MG.g.st().dl=Date.now()+60000")
        for pg in tres:
            s.ate(pg, "MG.g.view().ph==='album'", t + ' álbum em todos', 16)
        s.ate(g, "document.querySelector('.l8-page')&&document.querySelector('.l8-page').textContent.includes(%s)" % J(frases[ordem[0]].split('<')[0].strip()), t + ' primeira página igual para todos', 10)
        ok(g.eval("!document.querySelector('.l8-page b')&&!document.querySelector('[data-act=next]')") and h.eval("!!document.querySelector('[data-act=next]')"), '[%s] só o anfitrião passa as páginas' % t)
        tela(g, t + ' álbum', (300, 220))
        foto(g, t.replace(' ', '-') + '-4-album-frase')
        ato(h, 'next')
        h.eval("MG.g.st().dl=Date.now()+60000")
        s.ate(g, "MG.g.view().page===1&&document.querySelector('.l8-page').textContent.includes('desenhou')", t + ' página do desenho', 10)
        autor = ordem[1]
        s.ate(g2, "MG.g.view().page===1&&MG.g.local().anim===null&&MG.g.board().hash()===%d" % hg[autor], t + ' o desenho é animado até ficar completo', 12)
        foto(g, t.replace(' ', '-') + '-5-album-desenho')
        foto(h, t.replace(' ', '-') + '-5-album-anfitriao')
        # as demais páginas passam sozinhas
        h.eval("window.__l8Fast=true;MG.g.st().dl=0")
        for pg in tres:
            s.ate(pg, "MG.g.view().ph==='vote'", t + ' as páginas passam sozinhas até a votação', 30)
        for pg in tres:
            s.ate(pg, "document.querySelectorAll('.l8-scene img').length===3", t + ' galeria com as três cenas', 15)
        r = g.eval("[document.querySelectorAll('.l8-scene').length,document.querySelectorAll('.l8-scene:disabled').length]")
        ok(r == [3, 1], '[%s] não vota no próprio desenho' % t, r)
        s.passa(300)
        tela(g, t + ' votação', (180, 130))
        tela(h, t + ' votação anfitrião', (300, 220))
        contraste(g, '#mgRoot .l8-panel *', t + ' votação')
        ok(not g.eval(ALCANCE_JS), '[%s] toda a galeria é alcançável' % t, g.eval(ALCANCE_JS))
        foto(g, t.replace(' ', '-') + '-6-votacao')
        foto(h, t.replace(' ', '-') + '-6-votacao-anfitriao')
        alvo = g.eval("[...document.querySelectorAll('.l8-scene:not(:disabled)')].map(b=>b.dataset.act.slice(2)).find(id=>MG.g.view().authors[id]==='u-gm')")
        proprio = g.eval("Object.keys(MG.g.view().authors).find(id=>MG.g.view().authors[id]==='u-p1')")
        g.eval("MG.C.send('gtq',{a:'vote',v:%s})" % J(proprio))
        s.passa(300)
        ok(h.eval("MG.g.st().seats.find(q=>q.u==='u-p1').voted===false"), '[%s] voto no próprio desenho é recusado pelo anfitrião' % t)
        clica(g, '.l8-scene[data-act="v:%s"]' % alvo)
        s.ate(h, "MG.g.st().votes['u-p1']===%s" % J(alvo), t + ' voto registrado')
        alvo2 = g2.eval("Object.keys(MG.g.view().authors).find(id=>MG.g.view().authors[id]==='u-gm')")
        clica(g2, '.l8-scene[data-act="v:%s"]' % alvo2)
        s.ate(h, "MG.g.st().votes['u-p2']", t + ' segundo voto')
        alvo3 = h.eval("Object.keys(MG.g.view().authors).find(id=>MG.g.view().authors[id]==='u-p1')")
        clica(h, '.l8-scene[data-act="v:%s"]' % alvo3)
        for pg in (g, g2):
            s.ate(pg, "MG.over&&!document.getElementById('mgOver').hidden", t + ' resultado em todos', 10)
        a = h.eval("JSON.stringify(MG.over.rows)")
        ok(a == g.eval("JSON.stringify(MG.over.rows)") and h.eval("MG.over.rows[0].u==='u-gm'&&MG.over.rows[0].w&&MG.over.rows[0].s===220&&MG.over.title.includes('Melhor cena')"), '[%s] vence a cena mais votada' % t, a)
        ok(g.eval("__fin===0") and 'over' not in s.enviadas, '[%s] só o anfitrião chama C.finish' % t)
        s.passa(600)
        ok(h.eval("!!ARC.ach.gt_album&&!!ARC.ach.gt_voto") and g.eval("!!prog38().gt.gt_album&&!prog38().gt.gt_voto"), '[%s] conquistas do álbum e do voto' % t, [h.eval("prog38().gt"), g.eval("prog38().gt")])
        estouro(g, t + ' fim')
        ok(g.eval("!document.querySelector('#mgOver .r38 b')"), '[%s] o resumo escapa o texto' % t)
        foto(g, t.replace(' ', '-') + '-7-fim')
        # tempo esgotado, preenchimento automático, quem sai e quem não envia
        s.fim()
        s.sala({'m': 'telefone'})
        s.comeca()
        passo(s, 0, t + ' (2)', 'text')
        digita(g, '#l8gtText', 'Sem apertar enviar')
        g2.eval("mgStop();MG.g.step=()=>{}")
        h.eval("MG.g.st().dl=Date.now()+700")
        for pg in (h, g):
            s.ate(pg, "MG.g.view().k===1", t + ' tempo esgotado: quem sumiu não trava', 16)
        r = h.eval("(()=>{const S=MG.g.st();return S.chains.map(c=>[c[0].u,c[0].v,c[0].auto])})()")
        d = {q[0]: q for q in r}
        ok(d['u-p1'][1] == 'Sem apertar enviar' and not d['u-p1'][2] and d['u-p2'][2] and d['u-p2'][1] and d['u-gm'][2], '[%s] o que estava escrito é enviado; o resto o Véu preenche' % t, r)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
        s.ate(h, "document.querySelector('.l8-tools [data-act=undo]:not(:disabled)')", t + ' desenhando')
        traco(h, [(100, 100), (400, 300)], False, 8)
        ato(h, 'send')
        h.eval("MG.g.st().dl=Date.now()+500")
        s.ate(g, "MG.g.view().k===2", t + ' quem saiu tem a folha preenchida na hora', 16)
        h.eval("MG.g.st().dl=Date.now()+500")
        s.ate(g, "MG.g.view().ph==='album'", t + ' chega ao álbum', 16)
        ato(h, 'toVote')
        s.ate(g, "MG.g.view().ph==='vote'", t + ' o anfitrião pode pular o álbum')
        s.ate(g, "document.querySelectorAll('.l8-scene img').length===3", t + ' as cenas puladas chegam mesmo assim', 15)
        h.eval("MG.g.st().dl=0")
        s.ate(g, "MG.over", t + ' a votação tem prazo', 10)
        s.fim()
        # sobrou uma pessoa
        s.sala({'m': 'telefone'})
        s.comeca()
        passo(s, 0, t + ' (3)', 'text')
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
        ok(h.eval("!MG.over"), '[%s] com duas pessoas o telefone continua' % t)
        h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
        espera(h, "MG.over", '[%s] sozinho, encerra' % t)
        s.fim()
        for pg, n in zip(tres, ('anfitrião', 'convidada', 'convidado 2')):
            fim_pg(br, pg, t + ' ' + n)


# ================================================================== outras telas
def telas(br, url):
    """deitado, celular estreito e tablet: nada estoura, nada fica sobre o jogo, tudo alcançável"""
    for w, h in [(844, 390), (360, 740), (740, 360), (768, 1024), (1024, 700)]:
        mob = min(w, h) < 500
        pg = nova(br, url, 'player', w, h, mob)
        pg.eval("window.__gtWord='CASTELO'")
        for g, opt, nome in [('codenames', {'p': 'agente'}, 'agente'), ('codenames', {'p': 'espiao'}, 'espiao'), ('gartic', {'r': '3'}, 'rascunho')]:
            t = 'telas %dx%d %s %s' % (w, h, g, nome)
            tabuleiro(pg) if g == 'codenames' else None
            base.abrir_jogo(pg, g, opt)
            if g == 'codenames':
                pg.eval("window.__l8Fast=true")
                pg.wait("MG.g.view().turn===0&&MG.g.view().ph===%s" % J('guess' if nome == 'agente' else 'clue'), 10)
            else:
                pg.wait("document.querySelector('.l8-tools [data-act=undo]:not(:disabled)')", 8)
                pg.eval("(()=>{const k=MG.g.kit;k.ptr('down',80,80,{pointerId:7});for(let i=1;i<40;i++)k.ptr('move',80+i*12,240+Math.sin(i/4)*160,{pointerId:7});k.ptr('up',0,0,{pointerId:7})})()")
            pg.pause(400)
            pg.frames(6)
            tela(pg, t, (200, 150))
            r = pg.eval(ALCANCE_JS)
            ok(not r, '[%s] todos os controles alcançáveis' % t, r)
            pg.frames(3)
            foto(pg, 'telas-%dx%d-%s-%s' % (w, h, g, nome))
            pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
            pg.pause(400)
            estouro(pg, t + ' fim')
            ok(pg.eval("(()=>{const b=document.getElementById('mgToHub');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===b})()"), '[%s] o cartão de resultado é alcançável' % t)
            pg.eval("mgLeaveRoom();mgIdle()")
        if w == 360:
            for g in ('codenames', 'gartic'):
                base.abrir_jogo(pg, g)
                pg.eval("mgFull(true)")
                pg.pause(500)
                pg.frames(6)
                tela(pg, 'telas cheia %s' % g, (200, 150))
                foto(pg, 'telas-cheia-%s' % g)
                pg.eval("mgFull(false);mgLeaveRoom();mgIdle()")
        if w == 768:
            pg.eval("GFX60.force.reduced=true;window.__l8Fast=true")
            tabuleiro(pg)
            base.abrir_jogo(pg, 'codenames', {'p': 'agente'})
            espera(pg, "MG.g.view().ph==='guess'", '[telas] movimento reduzido: o jogo segue igual', 8)
            pg.eval("GFX60.force.reduced=null;mgLeaveRoom();mgIdle()")
        pg.eval("mgClose()")
        fim_pg(br, pg, 'telas %dx%d' % (w, h))


# ================================================================== execução
ROTEIROS = [('carga', carga), ('cd_regras', cd_regras), ('cd_solo', cd_solo), ('cd_mesa', cd_mesa), ('gt_regras', gt_regras),
            ('gt_solo', gt_solo), ('gt_classico', gt_classico), ('gt_telefone', gt_telefone), ('telas', telas)]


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
                ok(False, '[%s] roteiro interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-1400:]))
            print('%s: %.0f s, %d verificações, %d falhas' % (nome, time.time() - t0, base.TOTAL[0], len(base.FALHAS)), flush=True)
    finally:
        br.close()
        srv.close()
    for n in NOTAS:
        print(' *', n)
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
