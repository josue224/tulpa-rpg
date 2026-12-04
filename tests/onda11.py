"""Expansão do Tulpa Arcade, onda 4: Taverna do Perseus e Labirinto do Véu (js/60t-arcade-lote10.js).

    python tests/onda11.py                 (da raiz do repositório)
    python tests/onda11.py --so carga|pm_regras|pm_solo|pm_mesa|dn_regras|dn_dias|dn_solo|dn_mesa|oito|telas
    python tests/onda11.py --capturas      salva as telas em tests/_saida/shots/onda11/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção. Dados
inventados. Os auxiliares vêm do onda6.py (nova, Sala, estouro...) e do onda8.py (clique, contraste).

Os dois jogos rodam em passo fixo. Os robôs jogam pelos controles do próprio jogo (MG.g.ptr, o
mesmo caminho do clique e do toque na tela; MG.g.key, o mesmo do teclado e dos botões), um passo
fixo de cada vez. Mouse, toque e teclado de verdade (CDP) conferem esses caminhos.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, estouro, abrir_jogo, Sala  # noqa: E402
import onda8  # noqa: E402
from onda8 import contraste, abrir_pelo_hub  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda11')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
TAMANHOS = [(1440, 900, False), (390, 844, True)]
J = json.dumps
NOTAS = []
PM, DN = 'pacman', 'diner'
OITO = ['blackjack', 'stop', 'codenames', 'gartic', 'elemental_duo', 'ice_breaker', 'diner', 'pacman']
VK = {'ArrowLeft': ('ArrowLeft', 37), 'ArrowUp': ('ArrowUp', 38), 'ArrowRight': ('ArrowRight', 39), 'ArrowDown': ('ArrowDown', 40),
      'KeyS': ('s', 83), 'Digit1': ('1', 49), 'KeyQ': ('q', 81), 'Backspace': ('Backspace', 8), 'Delete': ('Delete', 46), 'Space': (' ', 32), 'Enter': ('Enter', 13)}


# ------------------------------------------------------------------ auxiliares
def baixa(pg, code):
    k, v = VK[code]
    pg.call('Input.dispatchKeyEvent', {'type': 'rawKeyDown', 'key': k, 'code': code, 'windowsVirtualKeyCode': v})


def sobe(pg, code):
    k, v = VK[code]
    pg.call('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': k, 'code': code, 'windowsVirtualKeyCode': v})


def toca(pg, code):
    pg.call('Page.bringToFront')
    baixa(pg, code)
    sobe(pg, code)


def clica(pg, sel, nome=None):
    pg.call('Page.bringToFront')
    return onda8.clica(pg, sel, nome)


def na_tela(pg, x, y):
    """ponto da cena lógica do jogo em coordenadas da janela"""
    return pg.eval("(()=>{const r=document.getElementById('mgCv').getBoundingClientRect();return[r.x+%f/MG.W*r.width,r.y+%f/MG.H*r.height]})()" % (x, y))


def mouse(pg, tipo, x, y):
    extra = {'button': 'left', 'clickCount': 1} if tipo != 'mouseMoved' else {'button': 'left', 'buttons': 1}
    pg.call('Input.dispatchMouseEvent', dict({'type': tipo, 'x': x, 'y': y}, **extra))


def tocar_cena(pg, x, y, mob=False):
    pg.call('Page.bringToFront')
    X, Y = na_tela(pg, x, y)
    if mob:
        pg.tap(X, Y)
    else:
        pg.click(X, Y)
    pg.frames(2)


def arrastar(pg, a, b, mob=False):
    pg.call('Page.bringToFront')
    A, B = na_tela(pg, *a), na_tela(pg, *b)
    pontos = [(A[0] + (B[0] - A[0]) * i / 6.0, A[1] + (B[1] - A[1]) * i / 6.0) for i in range(7)]
    if mob:
        pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': A[0], 'y': A[1]}]})
        for x, y in pontos[1:]:
            pg.call('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else:
        mouse(pg, 'mousePressed', *A)
        for x, y in pontos[1:]:
            mouse(pg, 'mouseMoved', x, y)
        mouse(pg, 'mouseReleased', *B)
    pg.frames(2)


def foto(pg, nome):
    if CAPTURAS:
        pg.call('Page.bringToFront')
        pg.pause(350)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def fim_pg(br, pg, tag):
    ruins = [w for w in pg.warnings if any(k in w for k in ('[lote 10]', '[T12] jogo', '[GFX60]', '[T38]', '[espectador]', '[OST]'))]
    ok(not ruins, '[%s] sem avisos dos jogos novos' % tag, ' | '.join(ruins[:5]))
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


SOBRE_JS = r"""(()=>{const c=document.getElementById('mgCv').getBoundingClientRect(),sobre=[];
 const q='#mgMain .l10-queue button,#mgMain .l10-shop button,#mgPad [data-k]';
 for(const e of document.querySelectorAll(q+',#mgHud .g60-chip')){if(!e.getClientRects().length)continue;const r=e.getBoundingClientRect();
  if(r.left<c.right-1&&r.right>c.left+1&&r.top<c.bottom-1&&r.bottom>c.top+1)sobre.push(e.dataset.k||e.dataset.act||e.textContent.slice(0,14))}
 const peq=[...document.querySelectorAll(q)].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return[e.dataset.k||e.dataset.act,Math.round(r.width),Math.round(r.height)]}).filter(q=>q[1]<47.5||q[2]<47.5);
 const fora=[...document.querySelectorAll('#mgMain .l10-queue button,#mgPad [data-k],#mgCv')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<-1}).map(e=>e.dataset.k||e.dataset.act||e.id);
 return{cv:[Math.round(c.width),Math.round(c.height)],sobre,peq,fora}})()"""


def tela(pg, tag, minimo):
    pg.call('Page.bringToFront')
    pg.pause(250)
    pg.frames(5)
    estouro(pg, tag)
    r = pg.eval(SOBRE_JS)
    ok(not r['peq'], '[%s] botões com 48 px ou mais' % tag, r['peq'])
    ok(not r['sobre'], '[%s] nada fica sobre o jogo' % tag, r['sobre'])
    ok(not r['fora'], '[%s] jogo e botões cabem na tela' % tag, r['fora'])
    ok(r['cv'][0] >= minimo[0] and r['cv'][1] >= minimo[1], '[%s] o jogo é grande o bastante' % tag, r['cv'])
    return r['cv']


def correr(pg, passos):
    pg.eval("MG.g.run(%d)" % passos, 90)


def ate_o_fim(pg, bloco=2400, maximo=200000):
    n = 0
    while n < maximo and not pg.eval("!!MG.over"):
        correr(pg, bloco)
        n += bloco
    return pg.eval("MG.over")


# robô do Labirinto: caminho até a orbe mais próxima, desviando dos espectros; aperta as teclas do jogo
PM_ROBO = r"""window.PM_ROBO=(()=>{
 const P=T3.lote10.pm,KEY=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
 function pick(S){
  const M=P.parse(S.maze),p=S.p,c=(Math.round(p.x)+19)%19,r=Math.round(p.y),danger=new Map();
  for(const g of S.g)if(g.st==='out'&&!g.fr){const a0=(Math.round(g.x)+19)%19,b0=Math.round(g.y),q=[[a0,b0,0]],seen=new Set([a0+','+b0]);while(q.length){const[a,b,d]=q.shift(),k=a+','+b;danger.set(k,Math.min(danger.get(k)??99,d));if(d<4)for(let i=0;i<4;i++){const n=P.next(M,a,b,i);if(n&&!seen.has(n.join())){seen.add(n.join());q.push([...n,d+1])}}}}
  const search=av=>{const q=[],seen=new Set([c+','+r]);for(let i=0;i<4;i++){const n=P.next(M,c,r,i);if(n){q.push([...n,i,1]);seen.add(n.join())}}
   while(q.length){const[a,b,first,d]=q.shift(),dg=danger.get(a+','+b);if(dg!==undefined&&dg<=Math.max(1,av-d*.3))continue;
    if(S.d[b*19+a]||(S.fr>1.5&&S.g.some(g=>g.fr&&Math.round(g.x)===a&&Math.round(g.y)===b)))return first;
    for(let i=0;i<4;i++){const n=P.next(M,a,b,i);if(n&&!seen.has(n.join())){seen.add(n.join());q.push([...n,first,d+1])}}}return -1};
  for(const av of[4,3,2,1]){const d=search(av);if(d>=0)return d}
  let best=-1,bv=-1;for(let i=0;i<4;i++){const n=P.next(M,c,r,i);if(!n)continue;const v=danger.get(n.join())??50;if(v>bv){bv=v;best=i}}return best;
 }
 /* joga até vencer "meta" labirintos; depois fica parado */
 function feed(meta){let last=-1;window.__pmFeed=n=>{const S=MG.g.sim();if(S.st.clears>=meta||S.ph!=='play'){if(last>=0){MG.g.key(KEY[last],false);last=-1}return}
   /* decide só perto do centro de um ladrilho, para não ficar indo e voltando no meio do caminho */
   const p=S.p;if(p.mv&&(Math.abs(p.x-Math.round(p.x))>.1||Math.abs(p.y-Math.round(p.y))>.1))return;const d=pick(S);if(d!==last){if(last>=0)MG.g.key(KEY[last],false);if(d>=0)MG.g.key(KEY[d],true);last=d}}}
 return{pick,feed}})();1"""

# robô da Taverna: um gesto a cada "cada" passos, só pelos cliques do jogo (MG.g.ptr)
DN_ROBO = r"""window.DN_ROBO=(()=>{
 const D=T3.lote10.dn;
 const clique=(x,y)=>{MG.g.ptr('down',x,y,{});MG.g.ptr('up',x,y,{})};
 function gesto(){
  const S=MG.g.sim(),w=S.w[MG.g.me()];
  if(S.ph==='shop'){const b=document.querySelector('#mgMain .l10-up[data-act=open]:not(:disabled)');if(b){__dnG.loja++;b.click()}return}
  if(S.ph!=='open')return;
  if(S.queue.length){const t=S.tables.findIndex((q,i)=>i<S.nt&&q.st==='free');
   if(t>=0){let i=0;S.queue.forEach((c,k)=>{if(c.h<S.queue[i].h)i=k});const a=D.qpos(i),b=D.tpos(t);
    MG.g.ptr('down',a[0],a[1],{});MG.g.ptr('move',(a[0]+b[0])/2,(a[1]+b[1])/2,{});MG.g.ptr('move',b[0],b[1],{});MG.g.ptr('up',b[0],b[1],{});__dnG.arrasto++;return}}
  if(w.q.length)return;
  const o=[],taken=new Set(S.w.flatMap(x=>x.q.map(q=>q.k+q.i)));
  S.tables.forEach((t,i)=>{if(taken.has('t'+i))return;const[X,Y]=D.tpos(i),d=Math.hypot(X-w.x,Y+52-w.y);
   if(t.st==='order')o.push([6-t.c.h+2-d/400,X,Y]);
   if(t.st==='dirty')o.push([2+(S.queue.length?2:0)-d/400,X,Y]);
   if(t.st==='wait'&&w.tray.some(p=>p.cid===t.c.id))o.push([8-t.c.h-d/400,X,Y])});
  if(w.tray.length<D.cap(S))S.counter.forEach((p,i)=>{if(!p||taken.has('d'+p.id))return;const t=D.tableOf(S,p.cid);if(t<0)return;const[X,Y]=D.spos(i);o.push([7-S.tables[t].c.h,X,Y])});
  o.sort((a,b)=>b[0]-a[0]);if(o[0]){clique(o[0][1],o[0][2]);__dnG.clique++}
 }
 function feed(cada){window.__dnG={clique:0,arrasto:0,loja:0};window.__dnFeed=n=>{if(n%cada===0)gesto()}}
 return{gesto,feed}})();1"""


def zera(pg, extra=None):
    pg.eval("(()=>{progPut38(o=>{delete o.dn;delete o.pm;%s});return 1})()" % (extra or ''))


# ================================================================== carga
def carga(br, url):
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    ok('60t-arcade-lote10' not in html, '[carga] o lote não tem <script> no index.html')
    ok('css/42-arcade-lote10.css' in html, '[carga] a folha de estilos do lote está ligada')
    ok('js/60t-guia-mestre.js' in html, '[carga] o Guia do Mestre (outro 60t) continua no index.html')
    ld = open(os.path.join(RAIZ, 'js', '60d-arcade-loader.js'), encoding='utf-8').read()
    fila = ld[ld.index('var QUEUE'):ld.index('];', ld.index('var QUEUE'))]
    ok(fila.index('60f-arcade-gfx') < fila.index('60t-arcade-lote10') and fila.index('60s-arcade-lote9') < fila.index('60t-arcade-lote10') and fila.rstrip().endswith("'js/60t-arcade-lote10.js'"), '[carga] o lote entra no fim da fila')
    pg = br.page()
    abrir_app(pg, url, 'player', 1440, 900, False)
    r = pg.eval("[!window.T3.lote10,['diner','pacman'].map(g=>GAMES12[g]&&GAMES12[g].status),!!document.querySelector('script[src*=\"60t-arcade-lote10\"]')]")
    ok(r == [True, ['soon', 'soon'], False], '[carga] antes de abrir o Arcade nada do lote é baixado, mas os convites já conhecem os jogos', r)
    pg.eval("T3.ensureArcadeLoaded()")
    pg.wait("window.T3.lote10", 20, 'lote carregado')
    r = pg.eval("['diner','pacman'].map(g=>{const d=GAMES12[g];return[d.status,d.modes.join(),d.max,!!d.make,!!d.setup,!!d.desc,!!d.rule,!!d.keys,!!d.touch,!!T3.ost.themes[g],d.rec,d.pad,d.unit]})")
    ok(r == [['ready', 'solo,mesa', 4, True, True, True, True, True, True, True, True, '', 'ób.'], ['ready', 'solo,mesa', 6, True, True, True, True, True, True, True, True, 'pm62', 'pts']], '[carga] registro completo, com tema de trilha', r)
    r = pg.eval("(()=>{const ids=T3.lote10.ach;return{n:ids.length,s:ids.filter(i=>ACH[i].secret).length,semAch:ids.filter(i=>!ACH[i]),semProg:ids.filter(i=>!PROG20[i]),prog:ids.map(i=>PROG20[i]()).filter(p=>!(p[1]>0)),nomes:Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i),jogo:['o7g_diner','o7g_pacman'].filter(i=>!ACH[i])}})()")
    ok(r['n'] == 16 and r['s'] == 4 and not r['semAch'] and not r['semProg'] and not r['prog'] and not r['nomes'] and not r['jogo'], '[carga] 16 conquistas novas (4 secretas), com progresso e sem nome repetido', r)
    r = pg.eval("[Object.keys(ACH).length,Object.values(ACH).filter(a=>a.secret).length,Object.keys(ACH).filter(k=>k.startsWith('o7')).length,Object.values(GAMES12).filter(g=>g.status!=='soon').length,Object.values(GAMES12).filter(g=>g.status==='soon').length]")
    ok(r[0] == 255 and r[1] == 51 and r[3] == 30 and r[4] == 0, '[carga] 255 conquistas (51 secretas) e 30 jogos prontos', r)
    NOTAS.append('conquistas: %d no total, %d secretas, %d do diário; %d jogos' % (r[0], r[1], r[2], r[3]))
    ok(pg.eval("MS30.some(m=>m.id==='play_diner')&&MS30.some(m=>m.id==='play_pm')&&BETG30.includes('pacman')&&!BETG30.includes('diner')"), '[carga] missões do dia; aposta só no duelo')
    ok(pg.eval("['dns','dnc','pms','pmt'].every(t=>MG_FAST.has(t))&&MG_MUST.has('pmf')"), '[carga] tráfego rápido no canal da sala e o relato final é garantido')
    ok(pg.eval("!!T3.arcSpec&&T3.arcSpec.games.solo.includes('pacman')&&!T3.arcSpec.bots.games.includes('pacman')&&!T3.arcSpec.bots.games.includes('diner')"), '[carga] Labirinto tem Modo Espectador; nenhum dos dois usa bots')
    pg.eval("T3.mgOpen()")
    pg.wait("document.querySelector('.af-bar')", 8, 'filtros')
    r = pg.eval("[...document.querySelectorAll('[data-arc^=\"diner|\"],[data-arc^=\"pacman|\"]')].map(b=>[b.dataset.arc,b.textContent])")
    ok([a for a, _ in r] == ['diner|solo', 'diner|mesa', 'pacman|solo', 'pacman|mesa'] and r[1][1].endswith('Mesa até 4') and r[2][1].endswith('Arcade Clássico') and r[3][1].endswith('Mesa até 6'), '[carga] os dois cartões na vitrine', r)
    ok(pg.eval("!document.querySelector('.mg-soonh')"), '[carga] nada mais "Em breve"')
    pg.eval("mgCreate('diner',true)")
    ok(pg.eval("MG.room.max===4&&!MG.room.bet&&MG.room.opt.m==='camp'&&MG.room.opt.day==='0'&&!!document.querySelector('[data-s38=\"m|inf\"]')&&!!document.querySelector('.bots60.sem')"), '[carga] sala da Taverna: 4 vagas, campanha ou infinito, sem bots nem aposta')
    foto(pg, 'sala-diner')
    pg.eval("mgLeaveRoom();mgHub();mgCreate('pacman',true)")
    ok(pg.eval("MG.room.max===6&&!MG.room.bet&&MG.room.opt.d==='1'&&document.querySelectorAll('[data-s38^=\"d|\"]').length===3&&!document.querySelector('[data-s38^=\"lv|\"]')"), '[carga] sala do Labirinto: duração do duelo e aposta começando em 0', pg.eval("[MG.room.max,MG.room.bet,MG.room.opt]"))
    pg.eval("mgLeaveRoom();mgHub();mgCreate('pacman',false)")
    ok(pg.eval("MG.view==='setup'&&document.querySelectorAll('[data-s38^=\"lv|\"]').length===1&&document.querySelectorAll('.s38-o.lock').length===3"), '[carga] solo do Labirinto: 4 labirintos, destravados em sequência')
    pg.eval("mgLeaveRoom();mgHub();mgCreate('diner',false)")
    ok(pg.eval("MG.view==='setup'&&document.querySelectorAll('[data-s38^=\"day|\"]').length===1&&document.querySelectorAll('.s38-o.lock').length===4"), '[carga] solo da Taverna: 5 dias, destravados em sequência')
    estouro(pg, 'carga preparação')
    pg.eval("mgClose()")
    fim_pg(br, pg, 'carga')


# ================================================================== Labirinto: regras
def pm_regras(br, url):
    pg = nova(br, url, 'player', 1440, 900, False)
    pg.eval(PM_ROBO)
    r = pg.eval("T3.lote10.pm.MAZES.map((m,i)=>[m.n,T3.lote10.pm.validate(i)])")
    ok(len(r) == 4 and all(not q[1] for q in r), '[labirinto] 4 labirintos: simétricos, tudo alcançável, sem beco, um Selo por canto, túnel aberto', r)
    r = pg.eval("new Set(T3.lote10.pm.MAZES.map((m,i)=>T3.lote10.pm.rows(i).join(''))).size")
    ok(r == 4, '[labirinto] os 4 são diferentes', r)
    r = pg.eval(r"""(()=>{const P=T3.lote10.pm,go=(S,n,w=-1)=>{for(let i=0;i<n;i++)P.step(S,w)},novo=()=>{const S=P.create({gd:1,seed:5,start:0,lives:3});S.ph='play';return S};
     const out={};
     /* túnel */
     let S=novo();S.g.forEach(g=>{g.st='house';g.rel=1e9});Object.assign(S.p,{x:0,y:9,dir:3,want:3});go(S,40);out.tunel=S.p.x>15;
     /* selo, azul e combo */
     S=novo();const i=19*S.p.y+S.p.x-1;S.d[i]=2;go(S,30,3);out.selo=[S.fr>0,S.g.every(g=>g.fr||g.st==='eyes')];
     const antes=S.score,pts=[];for(let k=0;k<4;k++){const g=S.g[k];Object.assign(g,{st:'out',fr:true,x:S.p.x,y:S.p.y,dir:3});const a=S.score;S.d.fill(0);S.d[0]=0;S.left=50;P.step(S,-1);pts.push(S.score-a)}
     out.combo=pts;out.olhos=S.g.every(g=>g.st!=='out'||!g.fr);
     /* os olhos voltam para a cripta e o espectro sai de novo */
     S.p.x=1;S.p.y=1;S.p.dir=-1;S.p.want=-1;S.fr=0;S.g.forEach(g=>g.fr=false);let voltou=false;for(let n=0;n<1500;n++){S.p.x=1;S.p.y=1;S.lives=9;P.step(S,-1);if(S.ph!=='play')S.ph='play';if(S.g[3].st==='house')voltou=true}out.voltou=voltou;
     /* curva pedida antes da esquina */
     S=novo();S.g.forEach(g=>{g.st='house';g.rel=1e9});Object.assign(S.p,{x:1.3,y:1,dir:3,want:3});S.p.want=2;go(S,20,2);out.curva=[S.p.dir,Math.round(S.p.x),S.p.y>1.2];
     /* pedido de parede não para o gato */
     S=novo();S.g.forEach(g=>{g.st='house';g.rel=1e9});const x0=S.p.x,y0=S.p.y;go(S,60,0);out.segue=Math.hypot(S.p.x-x0,S.p.y-y0)>1;
     /* vida extra e vidas */
     S=novo();S.score=9995;S.d[19*S.p.y+S.p.x-1]=1;go(S,30,3);out.extra=S.lives;
     S=novo();Object.assign(S.g[0],{st:'out',x:S.p.x,y:S.p.y});P.step(S,-1);out.morre=[S.ph,S.lives];go(S,200);out.volta=[S.ph,Math.round(S.p.x),Math.round(S.p.y)];
     /* relíquia */
     S=novo();S.g.forEach(g=>{g.st='house';g.rel=1e9});S.left=S.total-Math.ceil(S.total*.3)+1;S.d[19*S.p.y+S.p.x-1]=1;go(S,30,3);out.rel=!!S.rel;Object.assign(S.p,{x:9,y:11});const a=S.score;go(S,2);out.relpts=S.score-a>=100;
     /* ondas de dispersão e perseguição, pausadas com o selo */
     S=novo();S.g.forEach(g=>{g.st='house';g.rel=1e9});S.p.x=2;S.p.y=1;S.p.dir=-1;S.p.want=-1;const m=[S.mode];go(S,120*10);m.push(S.mode);S.fr=50;const wt=S.wt;go(S,120);out.ondas=[m,S.wt===wt];
     /* passo fixo: mesma semente e mesmos comandos, mesmo resultado */
     const roda=()=>{const S=P.create({gd:2,seed:99,start:1,lives:3});for(let i=0;i<9000;i++)P.step(S,(i/150|0)%4);return JSON.stringify(P.pack(S))};out.det=roda()===roda();
     /* o retrato do Espectador volta a desenhar */
     S=novo();out.pack=!!P.unpack(P.pack(S))&&!P.unpack({m:9})&&!P.unpack(null);
     /* validação dos relatos do duelo */
     const q={s:1000,l:3,lv:0};out.acc=[P.accept(q,{s:1200,l:3,lv:0},20,.3),P.accept(q,{s:900,l:3,lv:0},20,.3),P.accept(q,{s:999999,l:3,lv:0},20,.3),P.accept(q,{s:1200,l:9,lv:0},20,.3),P.accept(q,{s:1200,l:3,lv:30},20,.3),P.accept(q,{s:'9',l:3,lv:0},20,.3),P.accept(q,{s:1200.5,l:3,lv:0},20,.3),P.accept(q,{s:15000,l:3,lv:0},40,.3)];
     return out})()""")
    ok(r['tunel'], '[labirinto] o túnel lateral leva ao outro lado', r)
    ok(r['selo'] == [True, True], '[labirinto] o Selo deixa os 4 espectros vulneráveis', r['selo'])
    ok(r['combo'] == [200, 400, 800, 1600], '[labirinto] combo 200, 400, 800 e 1600', r['combo'])
    ok(r['voltou'], '[labirinto] o espectro banido volta à cripta', r)
    ok(r['curva'] == [2, 1, True], '[labirinto] a curva pedida antes da esquina acontece', r['curva'])
    ok(r['segue'], '[labirinto] pedir uma parede não trava o gato', r)
    ok(r['extra'] == 4, '[labirinto] vida extra aos 10.000', r['extra'])
    ok(r['morre'] == ['die', 2] and r['volta'] == ['play', 9, 15] or r['morre'] == ['die', 2] and r['volta'][0] in ('ready', 'play'), '[labirinto] perder vida e recomeçar do início', (r['morre'], r['volta']))
    ok(r['rel'] and r['relpts'], '[labirinto] a Relíquia aparece e vale pontos', r)
    ok(r['ondas'] == [['scatter', 'chase'], True], '[labirinto] ondas alternam e param durante o Selo', r['ondas'])
    ok(r['det'], '[labirinto] passo fixo determinístico')
    ok(r['pack'], '[labirinto] retrato do espectador valida a entrada')
    ok(r['acc'] == [True, False, False, False, False, False, False, False], '[labirinto] o anfitrião só aceita relatos possíveis', r['acc'])
    # personalidades: cada espectro mira de um jeito
    r = pg.eval(r"""(()=>{const P=T3.lote10.pm,trilhas=[];for(const i of[0,1,2,3]){const S=P.create({gd:1,seed:3,start:0,lives:99});S.ph='play';S.wi=7;S.mode='chase';S.d.fill(0);S.left=99;S.g.forEach((g,k)=>{if(k!==i){g.st='house';g.rel=1e9}else{g.st='out';g.x=1;g.y=19;g.dir=1}});const t=[];for(let n=0;n<1400;n++){S.lives=99;S.p.x=14;S.p.y=3;S.p.dir=3;S.p.want=-1;S.fr=0;S.wt=0;P.step(S,-1);if(S.ph!=='play')S.ph='play';if(n%40===0)t.push(Math.round(S.g[i].x)+','+Math.round(S.g[i].y))}trilhas.push(t.join(' '))}return new Set(trilhas).size})()""")
    ok(r == 4, '[labirinto] os 4 espectros andam de jeitos diferentes', r)
    # robô prova que os 4 labirintos podem ser vencidos, em cada dificuldade
    r = pg.eval(r"""(()=>{const P=T3.lote10.pm,out=[];for(let m=0;m<4;m++)for(let gd=0;gd<4;gd++){let venceu=0,t=0;for(let s=1;s<=12&&!venceu;s++){const S=P.create({gd,seed:s*977,start:m,lives:[5,3,3,2][gd]});let w=-1;for(let i=0;i<120*300&&S.ph!=='over'&&!S.st.clears;i++){if(S.ph==='play'&&i%4===0)w=PM_ROBO.pick(S);P.step(S,w);S.ev.length=0}if(S.st.clears){venceu=s;t=S.t|0}}out.push([m,gd,venceu,t])}return out})()""", 240)
    ok(all(q[2] for q in r), '[labirinto] um robô vence os 4 labirintos nas 4 dificuldades', r)
    NOTAS.append('Labirinto: robô vence (labirinto, dificuldade, semente, segundos): ' + ' '.join('%d/%d s%d %ds' % tuple(q) for q in r))
    fim_pg(br, pg, 'pm_regras')


# ================================================================== Labirinto: solo
def pm_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'labirinto %d' % w
        pg = nova(br, url, 'player', w, h, mob)
        pg.eval(PM_ROBO)
        zera(pg)
        pg.eval("gdSet('medio')")
        abrir_pelo_hub(pg, PM, 'solo')
        pg.wait("MG.view==='setup'", 5)
        estouro(pg, t + ' preparação')
        foto(pg, 'pm-setup-%d' % w)
        clica(pg, '#s38Go')
        pg.wait("MG.view==='game'&&MG.g&&MG.g.l10==='pacman'", 8, 'partida')
        pg.eval("MG.C.t0=Date.now()-1")
        pg.pause(300)
        tela(pg, t, (330, 360) if mob else (430, 470))
        pg.eval("MG.g.run(260)")
        # teclado, deslizar e botões de verdade
        x0 = pg.eval("MG.g.sim().p.x")
        pg.call('Page.bringToFront')
        baixa(pg, 'ArrowRight')
        pg.pause(450)
        sobe(pg, 'ArrowRight')
        r = pg.eval("[MG.g.sim().p.x,MG.g.sim().p.dir,MG.g.sim().score]")
        ok(r[0] > x0 + 1 and r[1] == 1 and r[2] > 0, '[%s] a seta do teclado leva o gato, que colhe orbes' % t, (x0, r))
        pg.eval("(()=>{const S=MG.g.sim();S.p.want=-1;MG.g.local().held=[];return 1})()")
        if mob:
            arrastar(pg, (300, 250), (180, 250), True)
        else:
            arrastar(pg, (300, 250), (180, 250), False)
        ok(pg.eval("MG.g.local().want===3"), '[%s] deslizar para a esquerda pede a esquerda' % t, pg.eval("MG.g.local().want"))
        arrastar(pg, (220, 250), (220, 150), mob)
        ok(pg.eval("MG.g.local().want===0"), '[%s] deslizar para cima pede cima' % t, pg.eval("MG.g.local().want"))
        if mob:
            ok(pg.eval("document.querySelectorAll('#mgPad [data-k]').length===4"), '[%s] direcional de toque com 4 botões' % t)
            for k, d in (('KeyA', 3), ('KeyD', 1), ('KeyW', 0), ('KeyS', 2)):
                x, y = pg.eval("(()=>{const r=document.querySelector('#mgPad [data-k=%s]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()" % k)
                pg.tap(x, y)
                pg.frames(2)
                ok(pg.eval("MG.g.local().want===%d" % d), '[%s] botão de toque %s' % (t, k), pg.eval("MG.g.local().want"))
        foto(pg, 'pm-jogo-%d' % w)
        # o robô joga pelas teclas até vencer o primeiro labirinto e seguir para o segundo
        pg.eval("MG.g.local().held=[];MG.g.sim().lives=5;PM_ROBO.feed(1)")
        n = 0
        while n < 60 and not pg.eval("!!MG.over||MG.g.sim().st.clears>=1"):
            correr(pg, 1200)
            n += 1
        r = pg.eval("[MG.g.sim().st.clears,MG.g.sim().score,MG.g.sim().lives,!!MG.over]")
        ok(r[0] >= 1, '[%s] o robô vence o primeiro labirinto pelas teclas' % t, r)
        correr(pg, 600)
        ok(pg.eval("MG.g.sim().level===1&&MG.g.sim().maze===1&&prog38().pm.done.claustro===1"), '[%s] segue para o labirinto 2 e guarda o progresso' % t)
        foto(pg, 'pm-lab2-%d' % w)
        # selo na tela
        pg.eval("(()=>{const S=MG.g.sim();S.ph='play';S.fr=6;S.g.forEach((g,i)=>{g.st='out';g.fr=i>0;g.x=5+i*2;g.y=15;g.dir=1});S.rel={t:9,k:4};mgStop();MG.g.draw(document.getElementById('mgCv').getContext('2d'));return 1})()")
        if CAPTURAS:
            pg.shot(os.path.join(SHOTS, 'pm-selo-%d.png' % w))
        pg.eval("mgLeaveRoom();mgHub()")
        abrir_jogo(pg, PM, {'lv': '1'})
        pg.eval("window.__pmFeed=null;MG.g.sim().lives=1")
        res = ate_o_fim(pg)
        ok(bool(res) and res['l10']['g'] == 'pacman' and res['rows'][0]['u'] and res['unit'] == 'pts', '[%s] sem vidas a partida termina pelo C.finish' % t, res)
        pg.pause(500)
        estouro(pg, t + ' resultado')
        ok(pg.eval("!!document.getElementById('mgOver').textContent.trim()&&!!document.getElementById('mgAgain')"), '[%s] cartão de resultado com Jogar de novo' % t)
        foto(pg, 'pm-fim-%d' % w)
        clica(pg, '#mgAgain')
        pg.wait("MG.view==='game'&&!MG.over&&MG.g.l10==='pacman'", 8, 'de novo')
        # vitória: último labirinto da sequência
        pg.eval("MG.C.t0=Date.now()-1;(()=>{const S=MG.g.sim();S.cap=1;S.ph='play';S.d.fill(0);S.d[19*S.p.y+S.p.x-1]=1;S.left=1;S.p.dir=3;S.p.want=3;S.st.best=4;S.st.relics=3;S.score=10000;S.st.tunnel=3;S.st.clean=1;return 1})()")
        res = ate_o_fim(pg, 600, 6000)
        ok(bool(res) and res['l10']['won'] and res['rows'][0]['w'], '[%s] vencer o último labirinto encerra com vitória' % t, res)
        r = pg.eval("['pm_primeiro','pm_banquete','pm_reliquia','pm_dez','pm_intacto','pm_tunel','o7g_pacman'].map(k=>[k,!!ARC.ach[k]])")
        ok(all(q[1] for q in r[:6]), '[%s] conquistas concedidas pelos feitos' % t, r)
        pg.eval("mgClose()")
        fim_pg(br, pg, t)


# ================================================================== Labirinto: duelo
def pm_mesa(br, url):
    for mob in (False, True):
        t = 'duelo %d' % (390 if mob else 1440)
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        for p in (h, g):
            p.eval(PM_ROBO)
            zera(p)
        s.criar(PM, opt={'d': '0'})
        s.comecar(PM)
        for p in (h, g):
            p.eval("MG.C.t0=Date.now()-1")
        r = [p.eval("[MG.g.sim().maze,MG.g.sim().seed,MG.g.sim().lives,Object.keys(MG.g.local().acked===false?MG.g.st().tab:{}).length]") for p in (h, g)]
        ok(r[0][:3] == r[1][:3] and r[0][2] == 3 and r[0][3] == 2, '[%s] mesmo labirinto, mesma semente e 3 vidas' % t, r)
        # os espectros fazem o mesmo caminho para quem faz os mesmos movimentos (cópia nova da partida de cada aparelho)
        copia = "(()=>{const P=T3.lote10.pm,S=P.create({gd:MG.C.gd==='facil'?0:MG.C.gd==='medio'?1:MG.C.gd==='dificil'?2:3,seed:MG.g.sim().seed,start:0,lives:3,cap:60});for(let i=0;i<1800;i++)P.step(S,(i/200|0)%4);return JSON.stringify(P.pack(S))})()"
        a, b = h.eval(copia), g.eval(copia)
        ok(a == b, '[%s] mesma semente e mesmos comandos: partidas idênticas nos dois aparelhos' % t, (a[-200:], b[-200:]))
        for p in (h, g):
            p.eval("(()=>{if(!MG.raf){MG.last=performance.now();MG.raf=requestAnimationFrame(mgLoop)}return 1})()")
        # os dois jogam e o placar anda ao vivo
        g.eval("PM_ROBO.feed(99)")
        h.eval("PM_ROBO.feed(99)")
        for i in range(6):
            g.eval("mgStop();MG.g.run(240)")
            h.eval("mgStop();MG.g.run(240)")
            s.passa(450)
        r = [h.eval("[MG.g.st().tab['u-p1'].s,MG.g.st().tab['u-gm'].s,MG.g.sim().score,MG.g.local().reject]"), g.eval("[MG.g.sim().score,MG.g.st().tab['u-gm'].s]")]
        ok(r[1][0] > 200 and r[0][0] > 200 and abs(r[0][0] - r[1][0]) <= 400 and r[1][1] > 200 and r[0][3] == 0, '[%s] placar ao vivo nos dois, sem relato recusado' % t, r)
        for p in (h, g):
            p.eval("window.__pmFeed=null")
        s.passa(400)
        tela(g, t, (330, 360) if mob else (430, 470))
        foto(g, 'pm-duelo-%d' % (390 if mob else 1440))
        # relatos forjados
        base_ = h.eval("MG.g.st().tab['u-p1'].s")
        forja = "(()=>{const q=MG.g.st().tab['u-p1'];mgOnMsg(Object.assign({t:'pms',id:MG.room.id,from:'u-p1',gid:MG.g.gid(),n:99999,s:q.s+10,l:q.l,lv:q.lv},%s));return[q.s,MG.g.local().reject]})()"
        r = h.eval(forja % "{s:9999999}")
        ok(r[0] == base_ and r[1] == 1, '[%s] pontuação impossível é recusada' % t, r)
        r = h.eval(forja % "{from:'u-x'}")
        ok(r[0] == base_, '[%s] relato de quem não joga é ignorado' % t, r)
        r = h.eval(forja % "{gid:5,s:q.s+500}")
        ok(r[0] == base_, '[%s] relato de outra partida é ignorado' % t, r)
        r = h.eval(forja % "{s:0}")
        ok(r[0] == base_, '[%s] pontuação não volta' % t, r)
        ok(not g.eval("(()=>{let chamou=false;const f=MG.C.finish;MG.C.finish=()=>chamou=true;MG.g.msg({t:'pmt',from:'u-x',gid:MG.g.gid(),n:1e9,tab:[],left:0,ph:'play'});MG.C.finish=f;return chamou})()"), '[%s] placar falso não encerra a partida' % t)
        # a convidada perde as vidas e passa a assistir
        g.eval("mgStop();MG.g.sim().lives=1;MG.g.sim().ph='play';Object.assign(MG.g.sim().g[0],{st:'out',fr:false,x:MG.g.sim().p.x,y:MG.g.sim().p.y});MG.g.run(400);MG.last=performance.now();MG.raf=requestAnimationFrame(mgLoop)")
        s.ate(h, "MG.g.st().tab['u-p1'].out&&MG.g.st().tab['u-p1'].final", '[%s] o anfitrião sabe que ela ficou sem vidas' % t)
        ok(h.eval("!MG.over"), '[%s] e a partida segue para quem ainda joga' % t)
        s.ate(g, "T3.arcSpec.state()&&T3.arcSpec.state().on&&document.getElementById('spec60')", '[%s] ela assiste no Modo Espectador' % t)
        h.eval("mgStop();MG.g.sim().p.want=3;MG.g.run(120);MG.last=performance.now();MG.raf=requestAnimationFrame(mgLoop)")
        s.ate(g, "(()=>{const q=T3.arcSpec.state().view;return !!q&&q.live&&!!T3.lote10.pm.unpack(q.v)})()", '[%s] recebe o labirinto ao vivo de quem acompanha' % t, 12)
        s.passa(500)
        estouro(g, t + ' espectador')
        foto(g, 'pm-espectador-%d' % (390 if mob else 1440))
        # acaba o tempo
        h.eval("MG.C.t0=Date.now()-121000")
        s.ate(g, "MG.over&&MG.over.l10", '[%s] o tempo acaba e os dois recebem o resultado' % t, 15)
        r = [h.eval("MG.over&&MG.over.rows.map(q=>[q.u,q.s,q.w])"), g.eval("MG.over&&MG.over.rows.map(q=>[q.u,q.s,q.w])")]
        ok(bool(r[0]) and r[0] == r[1] and len(r[0]) == 2 and r[0][0][1] >= r[0][1][1] and r[0][0][2] and (not r[0][1][2] or r[0][1][1] == r[0][0][1]), '[%s] o mesmo placar nos dois e vence quem fez mais pontos' % t, r)
        espera(h if r[0] and r[0][0][0] == 'u-gm' else g, "ARC.ach.pm_duelo", '[%s] conquista do duelo para quem venceu' % t)
        ok(g.eval("!document.getElementById('mgAgain')"), '[%s] só o anfitrião recomeça' % t)
        estouro(g, t + ' resultado')
        foto(g, 'pm-duelo-fim-%d' % (390 if mob else 1440))
        if not mob:
            # convidada que sai
            s.fim()
            s.criar(PM, opt={'d': '0'})
            s.comecar(PM)
            h.eval("MG.C.t0=Date.now()-1")
            h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
            h.eval("mgStop();MG.g.sim().lives=1;MG.g.sim().ph='play';Object.assign(MG.g.sim().g[0],{st:'out',fr:false,x:MG.g.sim().p.x,y:MG.g.sim().p.y});MG.g.run(400)")
            ok(h.eval("!!MG.over&&MG.over.rows.length===2"), '[%s] quem sai não segura a partida' % t, h.eval("MG.over"))
            # convidada calada (rede caída ou aba fechada)
            s.fim()
            s.criar(PM, opt={'d': '0'})
            s.comecar(PM)
            h.eval("MG.C.t0=Date.now()-1;mgStop();MG.g.run(5);MG.g.local().t0p=performance.now()-20000;MG.g.st().tab['u-p1'].at=performance.now()-13000;MG.g.run(5)")
            ok(h.eval("MG.g.st().tab['u-p1'].gone&&!MG.over"), '[%s] 12 s sem notícias: marcada como fora' % t)
            h.eval("MG.C.t0=Date.now()-128000;MG.g.run(5)")
            ok(h.eval("!!MG.over"), '[%s] a partida sempre termina' % t)
            # anfitrião termina mesmo se a convidada nunca mandar o final
            s.fim()
            s.cortar = {'pmf'}
            s.criar(PM, opt={'d': '0'})
            s.comecar(PM)
            for p in (h, g):
                p.eval("MG.C.t0=Date.now()-121500")
            s.ate(h, "!!MG.over", '[%s] relato final perdido: encerra sozinho após a folga' % t, 14)
            s.ate(g, "!!MG.over", '[%s] e a convidada recebe o resultado' % t)
            s.cortar = set()
            # convidada que perdeu o começo
            s.fim()
            s.cortar = {'start'}
            s.criar(PM, opt={'d': '1'})
            h.eval("mgStartHost()")
            h.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l10==='pacman'&&MG.g.gid()===MG.room.t0||MG.g&&MG.g.l10==='pacman'", '[%s] perdeu o começo: monta a partida pelo placar' % t, 8)
            ok(g.eval("!!MG.g&&MG.g.sim().seed") == h.eval("MG.g.sim().seed"), '[%s] com a mesma semente' % t)
            s.cortar = set()
            s.fim()
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


# ================================================================== Taverna: regras
def dn_regras(br, url):
    pg = nova(br, url, 'player', 1440, 900, False)
    r = pg.eval(r"""(()=>{const D=T3.lote10.dn,go=(S,s)=>{for(let i=0;i<s*120;i++)D.step(S)},novo=o=>D.create({gd:1,seed:7,...o});const out={};
     let S=novo();go(S,1.5);const c=S.queue[0];out.chega=!!c&&c.h<=5;
     out.invalidos=[D.cmd(S,0,{op:'seat',c:999,t:0}),D.cmd(S,0,{op:'seat',c:c.id,t:5}),D.cmd(S,0,{op:'seat',c:c.id,t:'0'}),D.cmd(S,0,{op:'go',k:'t',i:99}),D.cmd(S,0,{op:'go',k:'d',i:1234}),D.cmd(S,3,{op:'clear'}),D.cmd(S,0,null),D.cmd(S,0,{op:'x'})];
     D.cmd(S,0,{op:'seat',c:c.id,t:0});out.senta=[S.tables[0].st,S.queue.length];go(S,3);out.pede=S.tables[0].st;
     D.cmd(S,0,{op:'go',k:'t',i:0});go(S,2);out.anota=[S.tables[0].st,S.kitchen.length];go(S,8);const d=S.counter.find(Boolean);out.pronto=!!d;
     D.cmd(S,0,{op:'go',k:'t',i:0});go(S,2);out.semprato=S.tables[0].st;
     D.cmd(S,0,{op:'go',k:'d',i:d.id});D.cmd(S,0,{op:'go',k:'t',i:0});out.fila=S.w[0].q.length;go(S,4);out.entrega=[S.tables[0].st,S.combo];go(S,13);out.suja=[S.tables[0].st,S.tables[0].coins>0];
     const e=S.earned;D.cmd(S,0,{op:'go',k:'t',i:0});go(S,3);out.gorjeta=[S.tables[0].st,S.earned>e];
     /* fila: limite, cancelar e limpar */
     S=novo();for(let i=0;i<12;i++)D.cmd(S,0,{op:'go',k:'t',i:i%4});out.limite=S.w[0].q.length;const id=S.w[0].q[2].id;D.cmd(S,0,{op:'cancel',q:id});out.cancela=[S.w[0].q.length,S.w[0].q.some(q=>q.id===id)];D.cmd(S,0,{op:'clear'});out.limpa=S.w[0].q.length;
     /* paciência acaba: vai embora e o prato some */
     S=novo();go(S,1.5);S.queue[0].h=.01;go(S,.2);out.fora=[S.lost,S.queue.length];
     /* bandeja */
     S=novo();S.counter[0]={id:1,cid:50,dish:0};S.counter[1]={id:2,cid:51,dish:1};D.cmd(S,0,{op:'go',k:'d',i:1});D.cmd(S,0,{op:'go',k:'d',i:2});go(S,3);out.bandeja=S.w[0].tray.length;
     S=novo({up:{ban:1}});S.counter[0]={id:1,cid:50,dish:0};S.counter[1]={id:2,cid:51,dish:1};D.cmd(S,0,{op:'go',k:'d',i:1});D.cmd(S,0,{op:'go',k:'d',i:2});go(S,3);out.bandeja2=S.w[0].tray.length;
     /* loja */
     S=novo({shop:true,wallet:400,day:1});out.loja=[S.ph,D.buy(S,'pat'),S.wallet,D.buy(S,'zzz'),D.buy(S,'ban'),D.buy(S,'ban'),D.speed(S)>205];go(S,2);out.parado=S.t;D.start(S);out.abre=[S.ph,D.buy(S,'mes')];
     out.limpaUp=D.create({gd:1,seed:1,up:{pat:99,ban:-3,hack:5}}).up;
     /* dias crescem */
     out.dias=D.DAYS.map((d,i)=>{const S=D.create({gd:1,seed:1,day:i});return[S.n,S.goal,S.nt]});
     out.gd=[0,1,2,3].map(g=>D.create({gd:g,seed:1,day:2}).goal);
     /* noite sem ninguém atendendo sempre termina */
     S=novo({day:4});go(S,S.limit+4);out.termina=[S.ph,S.win,S.stars];
     /* infinito: noite vencida abre a loja e a próxima */
     S=D.create({gd:1,seed:3,mode:'inf'});S.earned=9999;S.spawned=S.n;go(S,3);out.inf=[S.ph,S.day,S.passed];D.start(S);go(S,S.limit+4);out.infim=[S.ph,S.passed];
     /* coop: casa mais cheia */
     out.coop=[1,2,4].map(w=>{const S=D.create({gd:1,seed:1,day:2,waiters:['a','b','c','d'].slice(0,w)});return[S.n,S.nt,S.w.length]});
     /* garçom que sai devolve os pratos */
     S=D.create({gd:1,seed:1,waiters:['a','b']});S.w[1].tray=[{id:9,cid:1,dish:0}];D.leave(S,1);out.saiu=[S.w[1].gone,S.kitchen.length,D.cmd(S,1,{op:'clear'})];
     const roda=()=>{const S=D.create({gd:2,seed:44,day:3});go(S,60);return JSON.stringify(S)};out.det=roda()===roda();
     return out})()""", 120)
    ok(r['chega'] and not any(r['invalidos']), '[taverna] comandos inválidos são recusados', r['invalidos'])
    ok(r['senta'] == ['seating', 0] and r['pede'] == 'order', '[taverna] acomodar e a mesa pede', r)
    ok(r['anota'] == ['wait', 1] and r['pronto'], '[taverna] anotar manda o pedido à cozinha', r)
    ok(r['semprato'] == 'wait', '[taverna] sem o prato não entrega', r)
    ok(r['fila'] == 2 and r['entrega'] == ['eat', 1] or r['fila'] == 2 and r['entrega'][0] == 'eat', '[taverna] a fila executa em ordem: pega e entrega', r)
    ok(r['suja'] == ['dirty', True] and r['gorjeta'] == ['free', True], '[taverna] gorjeta na mesa, recolhida vira caixa', r)
    ok(r['limite'] == 7 and r['cancela'] == [6, False] and r['limpa'] == 0, '[taverna] fila com limite, cancelável', r)
    ok(r['fora'] == [1, 0], '[taverna] sem paciência o freguês vai embora', r['fora'])
    ok(r['bandeja'] == 1 and r['bandeja2'] == 2, '[taverna] bandeja dupla', r)
    ok(r['loja'] == ['shop', True, 310, False, True, False, True] and r['parado'] == 0 and r['abre'] == ['open', False], '[taverna] loja só antes de abrir, sem comprar além do máximo', r['loja'])
    ok(r['limpaUp'] == {'pat': 3, 'ban': 0, 'mes': 0, 'mus': 0, 'coz': 0}, '[taverna] melhorias salvas são conferidas', r['limpaUp'])
    ok(all(r['dias'][i][1] > r['dias'][i - 1][1] and r['dias'][i][0] > r['dias'][i - 1][0] for i in range(1, 5)), '[taverna] 5 dias crescentes', r['dias'])
    ok(r['gd'] == sorted(r['gd']) and len(set(r['gd'])) == 4, '[taverna] a meta sobe com a dificuldade', r['gd'])
    ok(r['termina'] == ['over', False, 0], '[taverna] a noite sempre termina', r['termina'])
    ok(r['inf'] == ['shop', 1, 1] and r['infim'] == ['over', 1], '[taverna] infinito: loja entre noites e fim quando a meta escapa', (r['inf'], r['infim']))
    ok(r['coop'][0][0] < r['coop'][1][0] < r['coop'][2][0] and r['coop'][1][1] == 6 and r['coop'][2][2] == 4, '[taverna] mutirão: casa mais cheia', r['coop'])
    ok(r['saiu'] == [True, 1, False], '[taverna] quem sai devolve os pratos', r['saiu'])
    ok(r['det'], '[taverna] passo fixo determinístico')
    fim_pg(br, pg, 'dn_regras')


# ================================================================== Taverna: os 5 dias com cliques
def dn_dias(br, url):
    pg = nova(br, url, 'player', 390, 844, True)
    pg.eval(DN_ROBO)
    zera(pg, "o.dn={done:{0:1,1:1,2:1,3:1,4:1}}")
    linhas = []
    for gd in ('facil', 'medio', 'dificil', 'pesadelo'):
        pg.eval("gdSet(%s)" % J(gd))
        for dia in range(5):
            zera(pg, "o.dn={done:{0:1,1:1,2:1,3:1,4:1}}")
            t = 'taverna %s dia %d' % (gd, dia + 1)
            abrir_jogo(pg, DN, {'day': str(dia), 'm': 'camp'})
            ok(pg.eval("MG.g.sim().day===%d&&MG.g.sim().ph==='open'&&MG.C.gd===%s&&Object.values(MG.g.sim().up).every(v=>!v)" % (dia, J(gd))), '[%s] abre sem nenhuma melhoria' % t)
            pg.eval("mgStop();DN_ROBO.feed(48)")
            res = ate_o_fim(pg, 2400, 60000)
            g = pg.eval("__dnG")
            o = res['l10'] if res else None
            ok(bool(o) and o['win'] and o['earned'] >= o['goal'], '[%s] o robô vence pelos cliques (2,5 gestos por segundo, sem melhorias)' % t, (o, g))
            if o:
                linhas.append('%s d%d %d/%d %d* perdidos %d (%d cliques, %d arrastos)' % (gd, dia + 1, o['earned'], o['goal'], o['stars'], o['lost'], g['clique'], g['arrasto']))
            pg.eval("window.__dnFeed=null")
    NOTAS.extend('Taverna: ' + x for x in linhas)
    # parado ninguém vence: a meta exige jogar
    pg.eval("gdSet('facil')")
    zera(pg)
    abrir_jogo(pg, DN, {'day': '0'})
    pg.eval("mgStop()")
    res = ate_o_fim(pg, 2400, 60000)
    ok(bool(res) and not res['l10']['win'] and res['l10']['earned'] == 0, '[taverna] sem jogar a meta não é batida', res)
    # um jogador vagaroso (um gesto a cada 1,5 s) ainda vence os 5 dias no fácil
    for dia in range(5):
        zera(pg, "o.dn={done:{0:1,1:1,2:1,3:1,4:1}}")
        abrir_jogo(pg, DN, {'day': str(dia)})
        pg.eval("mgStop();DN_ROBO.feed(180)")
        res = ate_o_fim(pg, 2400, 60000)
        ok(bool(res) and res['l10']['win'], '[taverna fácil dia %d] vagaroso (um gesto a cada 1,5 s) também vence' % (dia + 1), res and res['l10'])
        pg.eval("window.__dnFeed=null")
    # campanha desde o começo: caixa, loja e dias em sequência, no médio e com gesto a cada 1 s
    pg.eval("gdSet('medio')")
    zera(pg)
    abrir_jogo(pg, DN)
    for dia in range(5):
        pg.eval("MG.C.t0=Date.now()-1;mgStop();DN_ROBO.feed(120)")
        if pg.eval("MG.g.sim().ph==='shop'"):
            pg.eval("(()=>{for(const k of['pat','ban','coz','mes','mus']){const b=document.querySelector('.l10-up[data-k='+k+']:not(:disabled)');if(b)b.click()}return 1})()")
        res = ate_o_fim(pg, 2400, 60000)
        ok(bool(res) and res['l10']['win'] and res['l10']['day'] == dia, '[taverna campanha] dia %d vencido em sequência (gesto a cada 1 s)' % (dia + 1), res and res['l10'])
        pg.eval("window.__dnFeed=null")
        pg.pause(250)
        if dia < 4:
            ok(pg.eval("!!document.getElementById('s38Next')"), '[taverna campanha] botão Próximo dia')
            pg.eval("document.getElementById('s38Next').click()")
            pg.wait("MG.view==='game'&&!MG.over&&MG.g.sim().day===%d" % (dia + 1), 8, 'próximo dia')
    r = pg.eval("[prog38().dn,['dn_primeiro','dn_semana','dn_estrelas','dn_combo','dn_impecavel'].map(k=>!!ARC.ach[k])]")
    ok(len(r[0]['done']) == 5 and r[1][0] and r[1][1] and r[0]['up']['pat'] >= 1, '[taverna campanha] progresso, melhorias e conquistas guardados', r)
    pg.eval("mgClose()")
    fim_pg(br, pg, 'dn_dias')


# ================================================================== Taverna: solo na tela
def dn_solo(br, url):
    for w, h, mob in TAMANHOS:
        t = 'taverna %d' % w
        pg = nova(br, url, 'player', w, h, mob)
        zera(pg)
        pg.eval("gdSet('medio')")
        abrir_pelo_hub(pg, DN, 'solo')
        pg.wait("MG.view==='setup'", 5)
        estouro(pg, t + ' preparação')
        foto(pg, 'dn-setup-%d' % w)
        clica(pg, '#s38Go')
        pg.wait("MG.view==='game'&&MG.g&&MG.g.l10==='diner'", 8, 'partida')
        pg.eval("MG.C.t0=Date.now()-1")
        pg.pause(400)
        cv = tela(pg, t, (320, 420) if mob else (400, 530))
        NOTAS.append('%s: salão %dx%d' % (t, cv[0], cv[1]))
        esc = cv[0] / 480.0
        ok(min(160 * esc, 110 * esc, 68 * esc, 76 * esc) >= 44, '[%s] mesas, fregueses e pratos têm alvo de 44 px ou mais' % t, esc)
        pg.eval("MG.g.run(400)")
        # mouse ou dedo de verdade: arrastar o freguês até a mesa 2
        D = "T3.lote10.dn"
        q, m = pg.eval("[%s.qpos(0),%s.tpos(1)]" % (D, D))
        ok(pg.eval("MG.g.sim().queue.length>=1"), '[%s] um freguês na porta' % t)
        arrastar(pg, q, m, mob)
        ok(pg.eval("MG.g.sim().tables[1].st!=='free'&&MG.g.sim().queue.length===0"), '[%s] arrastar o freguês até a mesa funciona' % t, pg.eval("[MG.g.sim().tables[1].st,MG.g.sim().queue.length]"))
        # tocar no freguês e depois na mesa
        pg.eval("MG.g.run(1300)")
        pg.wait("MG.g.sim().queue.length>=1", 5)
        tocar_cena(pg, q[0], q[1], mob)
        ok(pg.eval("MG.g.local().sel===MG.g.sim().queue[0].id"), '[%s] tocar no freguês o seleciona' % t)
        foto(pg, 'dn-selecao-%d' % w)
        m2 = pg.eval("%s.tpos(2)" % D)
        tocar_cena(pg, m2[0], m2[1], mob)
        ok(pg.eval("MG.g.sim().tables[2].st!=='free'"), '[%s] e tocar numa mesa livre o acomoda' % t)
        # fila de ações visível e cancelável (com o relógio parado para olhar)
        pg.eval("mgStop();MG.g.run(300)")
        for i in (1, 2, 1):
            p = pg.eval("%s.tpos(%d)" % (D, i))
            tocar_cena(pg, p[0], p[1], mob)
        pg.eval("MG.g.run(1)")
        n = pg.eval("MG.g.sim().w[0].q.length")
        r = pg.eval("[...document.querySelectorAll('.l10-queue button[data-act=cancel]')].map(b=>b.textContent.replace(/\\s+/g,''))")
        ok(n >= 2 and len(r) == n and 'Mesa' in r[0], '[%s] a fila aparece na ordem dos toques' % t, (n, r))
        tela(pg, t + ' fila', (320, 420) if mob else (400, 530))
        foto(pg, 'dn-fila-%d' % w)
        contraste(pg, '.l10-queue button,.l10-queue span,.l10-queue i', t + ' fila', temas=not mob)
        pg.eval("prefs.theme='';T3.applyPrefs();1")
        pg.pause(200)
        clica(pg, '.l10-queue button[data-act=cancel]')
        ok(pg.eval("MG.g.sim().w[0].q.length") == n - 1, '[%s] tocar numa ação a cancela' % t)
        clica(pg, '.l10-queue button[data-act=clear]')
        ok(pg.eval("MG.g.sim().w[0].q.length===0&&document.querySelector('.l10-queue button[data-act=clear]').disabled"), '[%s] Limpar esvazia a fila' % t)
        if not mob:
            toca(pg, 'Digit1')
            pg.eval("MG.g.run(1)")
            ok(pg.eval("MG.g.sim().w[0].q.length<=1"), '[%s] teclas não duplicam a mesma ação' % t)
            toca(pg, 'Backspace')
            ok(pg.eval("MG.g.sim().w[0].q.length===0"), '[%s] Backspace desfaz' % t)
        # a casa cheia, para olhar
        pg.eval("(()=>{const S=MG.g.sim(),D=T3.lote10.dn;S.nt=6;const mk=(i)=>({id:900+i,type:i%6,dish:i%5,h:4.5-i*.6,bonus:0});['order','wait','eat','dirty','read','wait'].forEach((st,i)=>S.tables[i]={st,c:st==='dirty'?null:mk(i),t:3,coins:st==='dirty'?38:0});S.queue=[mk(6),mk(7),mk(8),mk(9),mk(10)];S.counter=[{id:1,cid:901,dish:1},{id:2,cid:905,dish:0},null,{id:3,cid:1,dish:3},null,{id:4,cid:2,dish:4}];S.up.ban=1;S.w[0].tray=[{id:5,cid:901,dish:2},{id:6,cid:905,dish:4}];S.w[0].x=240;S.w[0].y=420;S.w[0].q=[{id:1,k:'t',i:1},{id:2,k:'d',i:2},{id:3,k:'t',i:5}];MG.g.run(0);MG.g.draw(document.getElementById('mgCv').getContext('2d'));return 1})()")
        if CAPTURAS:
            pg.call('Page.bringToFront')
            pg.frames(3)
            pg.eval("MG.g.draw(document.getElementById('mgCv').getContext('2d'))")
            pg.shot(os.path.join(SHOTS, 'dn-cheia-%d.png' % w))
        # fim e resultado
        pg.eval("(()=>{const S=MG.g.sim();S.earned=9999;S.total=9999;S.spawned=S.n;S.queue=[];S.tables.forEach(q=>{q.st='free';q.c=null});return 1})()")
        res = ate_o_fim(pg, 600, 6000)
        ok(bool(res) and res['l10']['win'] and res['l10']['stars'] == 3, '[%s] bater a meta encerra com vitória pelo C.finish' % t, res)
        pg.pause(500)
        estouro(pg, t + ' resultado')
        foto(pg, 'dn-fim-%d' % w)
        pg.wait("document.getElementById('s38Next')", 5)
        clica(pg, '#s38Next')
        pg.wait("MG.view==='game'&&!MG.over&&MG.g.l10==='diner'&&MG.g.sim().day===1", 8, 'dia 2')
        pg.eval("MG.C.t0=Date.now()-1")
        pg.pause(400)
        ok(pg.eval("MG.g.sim().ph==='shop'&&!document.querySelector('.l10-shop').hidden&&document.querySelector('.l10-queue').hidden"), '[%s] a loja abre antes do dia 2' % t)
        tela(pg, t + ' loja', (240, 320) if mob else (300, 400))
        foto(pg, 'dn-loja-%d' % w)
        contraste(pg, '.l10-shop b,.l10-shop small,.l10-shop span,.l10-title', t + ' loja', temas=not mob)
        pg.eval("prefs.theme='';T3.applyPrefs();1")
        pg.pause(200)
        antes = pg.eval("MG.g.sim().wallet")
        clica(pg, '.l10-up[data-k=pat]')
        r = pg.eval("[MG.g.sim().up.pat,MG.g.sim().wallet,prog38().dn.up.pat,prog38().dn.wallet]")
        ok(r[0] == 1 and r[1] == antes - 90 and r[2] == 1 and r[3] == r[1], '[%s] comprar desconta o caixa e guarda' % t, (antes, r))
        clica(pg, '.l10-up[data-act=open]')
        ok(pg.eval("MG.g.sim().ph==='open'&&document.querySelector('.l10-shop').hidden&&!document.querySelector('.l10-queue').hidden"), '[%s] Abrir a taverna começa o dia' % t)
        # infinito: vence uma noite, passa pela loja e termina quando a meta escapa
        pg.eval("mgLeaveRoom();mgHub()")
        abrir_jogo(pg, DN, {'m': 'inf'})
        pg.eval("mgStop();(()=>{const S=MG.g.sim();S.earned=9999;S.total=500;S.spawned=S.n;S.queue=[];return 1})();MG.g.run(600)")
        ok(pg.eval("MG.g.sim().ph==='shop'&&MG.g.sim().day===1&&!MG.over"), '[%s] infinito: loja entre as noites' % t)
        pg.eval("T3.lote10.dn.start(MG.g.sim())")
        res = ate_o_fim(pg, 2400, 60000)
        ok(bool(res) and res['l10']['mode'] == 'inf' and res['l10']['passed'] == 1, '[%s] infinito termina quando a meta escapa' % t, res and res['l10'])
        pg.eval("mgClose()")
        fim_pg(br, pg, t)


# ================================================================== Taverna: mutirão
def dn_mesa(br, url):
    for mob in (False, True):
        t = 'mutirão %d' % (390 if mob else 1440)
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        for p in (h, g):
            p.eval(DN_ROBO)
            zera(p)
        s.criar(DN)
        s.comecar(DN)
        for p in (h, g):
            p.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.g.local().V&&MG.g.sim().w.length===2&&MG.g.me()===1", '[%s] a convidada é o segundo garçom' % t)
        s.ate(g, "MG.g.sim().queue.length>=1", '[%s] vê os fregueses do anfitrião' % t)
        D = "T3.lote10.dn"
        q, m = g.eval("[%s.qpos(0),%s.tpos(3)]" % (D, D))
        arrastar(g, q, m, mob)
        s.ate(h, "MG.g.sim().tables[3].st!=='free'", '[%s] o arrasto da convidada acomoda no anfitrião' % t)
        s.ate(g, "MG.g.sim().tables[3].st==='order'", '[%s] e ela vê o pedido' % t, 10)
        tocar_cena(g, m[0], m[1], mob)
        s.ate(h, "MG.g.sim().tables[3].st==='wait'", '[%s] ela anota o pedido' % t, 10)
        ok(h.eval("MG.g.sim().w[1].x!==MG.g.sim().w[0].x"), '[%s] cada garçom patina sozinho' % t)
        s.passa(300)
        tela(g, t, (320, 420) if mob else (400, 530))
        foto(g, 'dn-mutirao-%d' % (390 if mob else 1440))
        if not mob:
            base_ = h.eval("JSON.stringify([MG.g.sim().w[1].q,MG.g.local().acks])")
            h.eval("mgOnMsg({t:'dnc',id:MG.room.id,from:'u-x',gid:MG.g.gid(),n:50,c:{op:'go',k:'t',i:0}});mgOnMsg({t:'dnc',id:MG.room.id,from:'u-p1',gid:3,n:50,c:{op:'go',k:'t',i:0}});mgOnMsg({t:'dnc',id:MG.room.id,from:'u-p1',gid:MG.g.gid(),n:1,c:{op:'go',k:'t',i:0}});mgOnMsg({t:'dnc',id:MG.room.id,from:'u-p1',gid:MG.g.gid(),n:'9',c:null})")
            ok(h.eval("JSON.stringify([MG.g.sim().w[1].q,MG.g.local().acks])") == base_, '[%s] comando de estranho, de outra partida, repetido ou torto é ignorado' % t)
            ok(g.eval("(()=>{const a=JSON.stringify(MG.g.sim().tables);MG.g.msg({t:'dns',from:'u-x',gid:MG.g.gid(),n:1e9,s:{}});MG.g.msg({t:'dns',from:'u-gm',gid:MG.g.gid(),n:1e9,s:{w:[]},ak:{}});return a===JSON.stringify(MG.g.sim().tables)})()"), '[%s] retrato falso ou torto não muda nada' % t)
            # comando perdido volta pelo reenvio, uma vez só
            s.cortar = {'dnc'}
            n0 = h.eval("MG.g.local().acks['u-p1']")
            g.eval("MG.g.command({op:'go',k:'t',i:0});MG.g.command({op:'go',k:'t',i:1})")
            s.passa(500)
            ok(h.eval("MG.g.local().acks['u-p1']") == n0, '[%s] com a rede cortada nada chega' % t)
            s.cortar = set()
            s.ate(h, "MG.g.local().acks['u-p1']===%d" % (n0 + 2), '[%s] o reenvio entrega na ordem' % t)
            s.ate(g, "MG.g.local().out.length===0", '[%s] e a confirmação limpa a fila de envio' % t)
        # os dois jogando com cliques até o fim
        s.enviadas.clear()
        h.eval("DN_ROBO.feed(90)")
        t0 = time.time()
        n = 0
        g.eval("window.__dnG={clique:0,arrasto:0,loja:0}")
        while time.time() - t0 < 200 and not h.eval("!!MG.over"):
            h.eval("mgStop();MG.g.run(120)")
            s.passa(60)
            g.eval("MG.over||DN_ROBO.gesto()") if n % 2 == 0 else None
            s.passa(60)
            n += 1
        g.eval("0")
        s.ate(g, "MG.over&&MG.over.l10", '[%s] a convidada recebe o resultado' % t, 10)
        r = [h.eval("MG.over&&MG.over.l10"), g.eval("MG.over&&MG.over.l10")]
        ok(bool(r[0]) and r[0] == r[1] and r[0]['win'] and r[0]['multi'], '[%s] a equipe vence a noite e os dois veem o mesmo resultado' % t, r[0])
        ok(h.eval("MG.over.rows.length===2&&MG.over.rows.every(q=>q.w)"), '[%s] os dois vencedores' % t)
        ok('dnc' in s.enviadas, '[%s] a convidada participou' % t)
        for p in (h, g):
            espera(p, "ARC.ach.dn_primeiro&&ARC.ach.dn_equipe&&prog38().dn.done[0]===1", '[%s] conquistas nos dois aparelhos' % t)
        ok(g.eval("!document.getElementById('mgAgain')&&!document.getElementById('s38Next')"), '[%s] só o anfitrião continua' % t)
        estouro(g, t + ' resultado')
        h.eval("window.__dnFeed=null")
        if not mob:
            s.passa(300)
            h.eval("document.getElementById('s38Next').click()")
            s.ate(g, "MG.view==='game'&&!MG.over&&MG.room.opt.day==='1'&&MG.g.sim().day===1", '[%s] o próximo dia começa nos dois' % t, 10)
            h.eval("MG.C.t0=Date.now()-1")
            g.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.g.local().V&&MG.g.sim().ph==='shop'", '[%s] loja da equipe' % t)
            ok(g.eval("[...document.querySelectorAll('.l10-shop button')].every(b=>b.disabled)"), '[%s] só o anfitrião compra' % t)
            foto(g, 'dn-mutirao-loja')
            h.eval("document.querySelector('.l10-up[data-k=pat]').click()")
            s.ate(g, "MG.g.sim().up.pat===1", '[%s] a compra vale para a equipe' % t)
            h.eval("MG.g.local();mgStop();MG.g.run(120*46)")
            ok(h.eval("MG.g.sim().ph==='open'"), '[%s] a loja abre sozinha após 45 s' % t)
            h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
            ok(h.eval("MG.g.sim().w[1].gone&&!MG.over"), '[%s] quem sai deixa o salão e a noite segue' % t)
            res = ate_o_fim(h, 2400, 60000)
            ok(bool(res), '[%s] e a noite termina' % t)
            # convidada que perdeu o começo
            s.fim()
            s.cortar = {'start'}
            s.criar(DN)
            h.eval("mgStartHost()")
            h.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l10==='diner'&&MG.g.local().V", '[%s] perdeu o começo: monta a taverna pelo retrato' % t, 8)
            s.cortar = set()
            s.fim()
        else:
            s.fim()
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


# ================================================================== os 8 jogos do ciclo
def oito(br, url):
    for w, h, mob in TAMANHOS:
        pg = br.page()
        pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
        abrir_app(pg, url, 'player', w, h, mob)
        pg.eval("T3.mgOpen()")
        pg.wait("document.querySelector('[data-arc^=\"pacman|\"]')", 20, 'Arcade aberto')
        estouro(pg, 'oito %d vitrine' % w)
        foto(pg, 'vitrine-%d' % w)
        for g in OITO:
            t = 'oito %d %s' % (w, g)
            modo = pg.eval("GAMES12[%s].modes[0]" % J(g))
            pg.wait("!T3.carga.visible()", 20, 'tela de carregamento fechada')
            abrir_pelo_hub(pg, g, modo)
            # o arquivo do jogo só é baixado agora
            pg.wait("T3.arcLoader.ready(%s)&&!T3.carga.visible()" % J(g), 20, 'módulo de ' + g)
            if modo == 'ai' and pg.eval("MG.view!=='setup'&&!MG.g"):
                pg.eval("document.querySelector('[data-diff],[data-ldiff]')?.click()")
            pg.pause(250)
            estouro(pg, t + ' preparação')
            if pg.eval("MG.view!=='game'"):
                pg.eval("document.getElementById('s38Go')?.click()")
            ok(espera(pg, "MG.view==='game'&&!!MG.g&&MG.room.g===%s" % J(g), '[%s] abre e carrega' % t), t)
            pg.eval("if(MG.C)MG.C.t0=Date.now()-1")
            pg.pause(900)
            estouro(pg, t)
            foto(pg, 'oito-%d-%s' % (w, g))
            pg.eval("mgLeaveRoom();mgHub()")
        pg.eval("mgClose()")
        fim_pg(br, pg, 'oito %d' % w)


# ================================================================== outras telas
def telas(br, url):
    """deitado, celular estreito, tablet e janela baixa"""
    for w, h in [(844, 390), (360, 740), (740, 360), (768, 1024), (1024, 700)]:
        mob = min(w, h) < 800
        pg = nova(br, url, 'player', w, h, mob)
        for g, minimo in [(PM, (180, 200)), (DN, (170, 230))]:
            t = 'telas %dx%d %s' % (w, h, g)
            zera(pg)
            abrir_jogo(pg, g)
            pg.pause(400)
            if g == DN:
                pg.eval("MG.g.run(400);MG.g.command({op:'go',k:'t',i:0});MG.g.command({op:'go',k:'t',i:1});MG.g.run(1)")
            cv = tela(pg, t, minimo)
            NOTAS.append('%s: jogo %dx%d' % (t, cv[0], cv[1]))
            foto(pg, 'telas-%dx%d-%s' % (w, h, g))
            if g == DN:
                pg.eval("(()=>{const S=MG.g.sim();S.ph='shop';S.wallet=500;MG.g.run(0);return 1})()")
                pg.pause(400)
                tela(pg, t + ' loja', (110, 140))
                ok(pg.eval("(()=>{const b=document.querySelector('.l10-up[data-act=open]');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!x&&(x===b||b.contains(x))})()"), '[%s] o botão de abrir a taverna é alcançável' % t)
                foto(pg, 'telas-%dx%d-loja' % (w, h))
            pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
            pg.pause(400)
            pg.frames(4)
            estouro(pg, t + ' fim')
            ok(pg.eval("(()=>{const b=document.getElementById('mgToHub');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===b})()"), '[%s] o cartão de resultado é alcançável' % t)
            pg.eval("mgLeaveRoom();mgHub()")
        if w == 360:
            for g in (PM, DN):
                abrir_jogo(pg, g)
                pg.eval("mgFull(true)")
                pg.pause(500)
                tela(pg, 'telas cheia %s' % g, (250, 280))
                foto(pg, 'telas-cheia-%s' % g)
                pg.eval("mgFull(false);mgLeaveRoom();mgHub()")
        pg.eval("mgClose()")
        fim_pg(br, pg, 'telas %dx%d' % (w, h))


# ================================================================== execução
ROTEIROS = [('carga', carga), ('pm_regras', pm_regras), ('pm_solo', pm_solo), ('pm_mesa', pm_mesa),
            ('dn_regras', dn_regras), ('dn_dias', dn_dias), ('dn_solo', dn_solo), ('dn_mesa', dn_mesa), ('oito', oito), ('telas', telas)]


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
