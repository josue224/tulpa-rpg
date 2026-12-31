"""Expansão do Tulpa Arcade, onda 3: Chama & Abismo e Sorvete Quebrado (js/60s-arcade-lote9.js).

    python tests/onda10.py                 (da raiz do repositório)
    python tests/onda10.py --so carga|ed_regras|ed_fases|ed_solo|ed_mesa|ib_regras|ib_fases|ib_solo|ib_mesa|telas
    python tests/onda10.py --capturas      salva as telas em tests/_saida/shots/onda10/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção. Dados
inventados. Os auxiliares vêm do onda6.py (nova, Sala, estouro...) e do onda8.py (contraste...).

Os dois jogos rodam em passo fixo, então o teste prova as fases com a física e as regras REAIS:
os robôs do tests/onda10_robos.js resolvem os 6 templos e jogam o Sorvete, e as partidas são
dirigidas pelos controles do próprio jogo (MG.g.key, o mesmo caminho do teclado e dos botões de
toque), um passo fixo de cada vez. Teclado e toque de verdade (CDP) conferem os controles.
"""
import json, os, random, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, fecha, estouro, abrir_jogo, Sala, MEDE_PAD  # noqa: E402
import onda8  # noqa: E402
from onda8 import contraste, escuta, abrir_pelo_hub  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda10')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
ROBOS = open(os.path.join(AQUI, 'onda10_robos.js'), encoding='utf-8').read()
TAMANHOS = [(1440, 900, False), (390, 844, True)]
J = json.dumps
NOTAS = []
ED, IB = 'elemental_duo', 'ice_breaker'
VK = {'KeyA': ('a', 65), 'KeyD': ('d', 68), 'KeyW': ('w', 87), 'KeyS': ('s', 83), 'KeyR': ('r', 82), 'KeyZ': ('z', 90), 'Space': (' ', 32), 'Tab': ('Tab', 9),
      'ArrowLeft': ('ArrowLeft', 37), 'ArrowUp': ('ArrowUp', 38), 'ArrowRight': ('ArrowRight', 39), 'ArrowDown': ('ArrowDown', 40), 'Enter': ('Enter', 13)}


# ------------------------------------------------------------------ auxiliares
def baixa(pg, code, shift=False):
    k, v = VK[code]
    pg.call('Input.dispatchKeyEvent', {'type': 'rawKeyDown', 'key': k, 'code': code, 'windowsVirtualKeyCode': v, 'modifiers': 8 if shift else 0})


def sobe(pg, code, shift=False):
    k, v = VK[code]
    pg.call('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': k, 'code': code, 'windowsVirtualKeyCode': v, 'modifiers': 8 if shift else 0})


def toca(pg, code, shift=False):
    baixa(pg, code, shift)
    sobe(pg, code, shift)


def segura(pg, ms, *codes):
    for c in codes:
        baixa(pg, c)
    pg.pause(ms)
    for c in codes:
        sobe(pg, c)
    pg.pause(180)   # o boneco freia


def clica(pg, sel, nome=None):
    pg.call('Page.bringToFront')
    return onda8.clica(pg, sel, nome)


def centro(pg, sel):
    return pg.eval("(()=>{const e=document.querySelector(%s);e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()" % J(sel))


def dedo(pg, sel, ms):
    """encosta o dedo num botão de toque por alguns milissegundos"""
    x, y = centro(pg, sel)
    pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    pg.pause(ms)
    pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def foto(pg, nome):
    if CAPTURAS:
        pg.call('Page.bringToFront')
        pg.pause(350)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def fim_pg(br, pg, tag):
    ruins = [w for w in pg.warnings if any(k in w for k in ('[lote 9]', '[T12] jogo', '[GFX60]', '[T38]'))]
    ok(not ruins, '[%s] sem avisos dos jogos novos' % tag, ' | '.join(ruins[:5]))
    fecha(br, pg, tag)


def robos(pg):
    pg.eval(ROBOS + '\n;1')


SOBRE_JS = r"""(()=>{const c=document.getElementById('mgCv').getBoundingClientRect(),sobre=[];
 for(const e of document.querySelectorAll('#mgMain .l9-bar button,#mgMain .l9-bar p,#mgPad [data-k],#mgHud .g60-chip')){if(!e.getClientRects().length)continue;const r=e.getBoundingClientRect();
  if(r.left<c.right-1&&r.right>c.left+1&&r.top<c.bottom-1&&r.bottom>c.top+1)sobre.push(e.dataset.k||e.dataset.act||e.textContent.slice(0,14))}
 const peq=[...document.querySelectorAll('#mgMain .l9-bar button,#mgPad [data-k]')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return[e.dataset.k||e.dataset.act,Math.round(r.width),Math.round(r.height)]}).filter(q=>q[1]<47.5||q[2]<47.5);
 const fora=[...document.querySelectorAll('#mgMain .l9-bar button,#mgPad [data-k],#mgCv')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<-1}).map(e=>e.dataset.k||e.dataset.act||e.id);
 return{cv:[Math.round(c.width),Math.round(c.height)],sobre,peq,fora}})()"""


def tela(pg, tag, minimo):
    pg.call('Page.bringToFront')
    pg.frames(5)
    estouro(pg, tag)
    r = pg.eval(SOBRE_JS)
    ok(not r['peq'], '[%s] botões com 48 px ou mais' % tag, r['peq'])
    ok(not r['sobre'], '[%s] nada fica sobre o jogo' % tag, r['sobre'])
    ok(not r['fora'], '[%s] jogo e botões cabem na tela' % tag, r['fora'])
    ok(r['cv'][0] >= minimo[0] and r['cv'][1] >= minimo[1], '[%s] o jogo é grande o bastante' % tag, r['cv'])
    return r['cv']


def abrir(pg, g, opt=None, gd=None):
    if gd:
        pg.eval("gdSet(%s)" % J(gd))
    abrir_jogo(pg, g, opt)


def sim(pg, expr):
    return pg.eval("(()=>{const g=MG.g,S=g.sim(),L=g.local();return %s})()" % expr)


def correr(pg, passos):
    pg.eval("MG.g.run(%d)" % passos, 60)


def ate_o_fim(pg, bloco=1200, maximo=200000):
    n = 0
    while n < maximo and not pg.eval("!!MG.over"):
        correr(pg, bloco)
        n += bloco
    return pg.eval("MG.over")


# alimenta o jogo passo a passo com o registro do solucionador, só pelas teclas do jogo.
# 'duas': WASD (Chama) e setas (Abismo); 'toque': botões de toque, trocando de boneco quando preciso
FEED_ED = r"""(modo,log)=>{
 const held=new Set(),set=want=>{for(const k of [...held])if(!want.has(k)){MG.g.key(k,false);held.delete(k)}for(const k of want)if(!held.has(k)){MG.g.key(k,true);held.add(k)}};
 window.__trocas=0;
 window.__edFeed=n=>{const v=n<=log.length?log[n-1]:0,a=v&7,b=v>>3,w=new Set();
  if(modo==='duas'){if(a&1)w.add('KeyA');if(a&2)w.add('KeyD');if(a&4)w.add('KeyW');if(b&1)w.add('ArrowLeft');if(b&2)w.add('ArrowRight');if(b&4)w.add('ArrowUp')}
  else{const m=a||b;if(m){const quem=a?0:1;if(MG.g.me()!==quem){set(new Set());MG.g.key('PadSwap',true);MG.g.key('PadSwap',false);__trocas++}if(m&1)w.add('PadL');if(m&2)w.add('PadR');if(m&4)w.add('PadJ')}}
  set(w)}}"""

# robô do Sorvete apertando as teclas dos jogadores deste aparelho
FEED_IB = r"""(quais)=>{
 const MAPA=[['KeyW','KeyD','KeyS','KeyA','Space'],['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Enter']],held=new Set(),mem=[{},{}];
 window.__ibFeed=()=>{const S=MG.g.sim(),want=new Set();
  for(const[jog,teclas]of quais){const o=IB_ROBO.brain(T3.lote9.ib,S,jog,mem[jog]),k=MAPA[teclas];['u','r','d','l','b'].forEach((c,i)=>{if(o[c])want.add(k[i])})}
  for(const k of [...held])if(!want.has(k)){MG.g.key(k,false);held.delete(k)}
  for(const k of want)if(!held.has(k)){MG.g.key(k,true);held.add(k)}}}"""


# ================================================================== carga
def carga(br, url):
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    ok('src="js/60s-arcade-lote9' not in html, '[carga] o lote não tem <script> no index.html')
    ok('css/41-arcade-lote9.css' in html, '[carga] a folha de estilos do lote está ligada')
    ok('js/60s-quadro-investigacao.js' in open(os.path.join(RAIZ, 'js', '60d-arcade-loader.js'), encoding='utf-8').read(), '[carga] o outro arquivo de mesmo número continua no pacote da Bancada (js/60d)')
    ld = open(os.path.join(RAIZ, 'js', '60d-arcade-loader.js'), encoding='utf-8').read()
    fila = ld[ld.index('var QUEUE'):ld.index('];', ld.index('var QUEUE'))]
    ok(fila.index('60f-arcade-gfx') < fila.index('60s-arcade-lote9') and fila.index('60r-arcade-lote8') < fila.index('60s-arcade-lote9'), '[carga] o lote entra depois dos anteriores, no fim da fila da época')
    pg = br.page()
    abrir_app(pg, url, 'player', 1440, 900, False)
    r = pg.eval("[!window.T3.lote9,['elemental_duo','ice_breaker'].map(g=>GAMES12[g]&&GAMES12[g].status),!!document.querySelector('script[src*=\"60s-arcade-lote9\"]')]")
    ok(r == [True, ['soon', 'soon'], False], '[carga] antes de abrir o Arcade nada do lote é baixado, mas os convites já conhecem os jogos', r)
    pg.eval("T3.ensureArcadeLoaded()")
    pg.wait("window.T3.lote9", 20, 'lote carregado')
    r = pg.eval("['elemental_duo','ice_breaker'].map(g=>{const d=GAMES12[g];return[d.status,d.modes.join(),d.max,!!d.make,!!d.setup,!!d.desc,!!d.rule,!!d.keys,!!d.touch,!!T3.ost.themes[g],d.rec,d.pad]})")
    ok(r == [['ready', 'solo,pvp', 2, True, True, True, True, True, True, True, True, 'ed61'], ['ready', 'solo,pvp', 2, True, True, True, True, True, True, True, True, 'ib61']], '[carga] registro completo, no máximo 2 por sala, com tema de trilha', r)
    r = pg.eval("(()=>{const ids=T3.lote9.ach;return{n:ids.length,s:ids.filter(i=>ACH[i].secret).length,semAch:ids.filter(i=>!ACH[i]),semProg:ids.filter(i=>!PROG20[i]),prog:ids.map(i=>PROG20[i]()).filter(p=>!(p[1]>0)),nomes:Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i),jogo:['o7g_elemental_duo','o7g_ice_breaker'].filter(i=>!ACH[i])}})()")
    ok(r['n'] == 16 and r['s'] == 5 and not r['semAch'] and not r['semProg'] and not r['prog'] and not r['nomes'] and not r['jogo'], '[carga] 16 conquistas novas (5 secretas), com progresso e sem nome repetido', r)
    ok(pg.eval("MS30.some(m=>m.id==='play_ed')&&MS30.some(m=>m.id==='play_ib')&&!BETG30.includes('elemental_duo')&&!BETG30.includes('ice_breaker')"), '[carga] missões do dia; cooperativos ficam fora da aposta')
    ok(pg.eval("['ed2s','ed2i','ib2s','ib2i'].every(t=>MG_FAST.has(t))"), '[carga] o tráfego novo vai pelo canal da sala')
    pg.eval("T3.mgOpen()")
    pg.wait("MG.open&&MG.view==='hub'", 8, 'Arcade aberto')
    r = pg.eval("['elemental_duo','ice_breaker'].flatMap(g=>GAMES12[g].modes.map(m=>g+'|'+m))")
    ok(r == ['elemental_duo|solo', 'elemental_duo|pvp', 'ice_breaker|solo', 'ice_breaker|pvp'] and pg.eval("GAMES12.elemental_duo.pvpLabel.endsWith('Co-op 2')"), '[carga] os dois jogos e seus modos', r)
    pg.eval("mgCreate('elemental_duo','pvp')")
    ok(pg.eval("MG.room.max===2&&!MG.room.bet&&MG.room.opt.lv==='0'&&MG.room.opt.h==='0'&&!!document.querySelector('[data-s38=\"h|1\"]')&&!document.querySelector('[data-s38^=\"c|\"]')&&!!document.querySelector('.bots60.sem')"), '[carga] sala do Chama & Abismo: 2 vagas, quem joga com quem, sem bots nem aposta')
    ok(pg.eval("[...document.querySelectorAll('[data-s38^=\"lv|\"]')].length<=1&&document.querySelectorAll('.s38-o.lock').length===5"), '[carga] os templos 2 a 6 começam trancados')
    foto(pg, 'sala-ed')
    pg.eval("mgLeaveRoom();mgCreate('ice_breaker','pvp')")
    ok(pg.eval("MG.room.max===2&&MG.room.opt.m==='camp'&&!document.querySelector('[data-s38^=\"pl|\"]')&&!!document.querySelector('[data-s38=\"m|inf\"]')"), '[carga] sala do Sorvete: campanha ou infinito')
    pg.eval("mgLeaveRoom();mgIdle();mgCreate('ice_breaker',false)")
    ok(pg.eval("MG.view==='setup'&&!!document.querySelector('[data-s38=\"pl|2\"]')&&document.querySelectorAll('.s38-o.lock').length===7"), '[carga] solo do Sorvete: um ou dois no teclado, fases em sequência')
    clica(pg, '[data-s38="m|inf"]')
    ok(pg.eval("!!document.querySelector('[data-s38=\"sd|dia\"]')&&!document.querySelector('[data-s38^=\"lv|\"]')"), '[carga] Infinito escolhe a semente')
    estouro(pg, 'carga preparação')
    pg.eval("mgClose()")
    fim_pg(br, pg, 'carga')


# ================================================================== Chama & Abismo: regras
def ed_regras(br, url):
    pg = nova(br, url)
    r = pg.eval("""(()=>{const E=T3.lote9.ed,T=E.T,nada=[{},{}],r={};
      const poe=(S,i,c,rr)=>{const p=S.p[i];p.x=c*T+6;p.y=(rr+1)*T-E.PH;p.vx=p.vy=0;p.g=true};
      /* cada poça do templo 2 (lodo) e do templo 1 (fogo e água) com cada boneco */
      const poca=(li,ch)=>{const L=E.parse(li);for(let y=0;y<18;y++)for(let x=0;x<24;x++)if(L.g[y][x]===ch&&L.g[y][x+1]===ch)return[x,y]};
      for(const[li,ch]of[[0,'F'],[0,'W'],[1,'T']]){r[ch]=[0,1].map(i=>{const S=E.create(li),[x,y]=poca(li,ch);poe(S,i,x,y-1);for(let n=0;n<30;n++)E.step(S,nada);return !!S.dead&&S.dead.who===i})}
      /* gema só para o dono */
      {const S=E.create(0),g=S.L.gems.findIndex(m=>m.o===0),m=S.L.gems[g];poe(S,1,m.c,m.r);E.step(S,nada);const outro=S.gem[g];poe(S,0,m.c,m.r);E.step(S,nada);r.gema=[outro,S.gem[g]]}
      /* as duas portas juntas, por 0,4 s */
      {const S=E.create(0),d=S.L.door;poe(S,0,d[0].c,d[0].r);for(let n=0;n<120;n++)E.step(S,nada);const um=S.win;poe(S,1,d[1].c,d[1].r);for(let n=0;n<20;n++)E.step(S,nada);const cedo=S.win;for(let n=0;n<40;n++)E.step(S,nada);r.porta=[um,cedo,S.win]}
      /* portas trocadas não valem */
      {const S=E.create(0),d=S.L.door;poe(S,0,d[1].c,d[1].r);poe(S,1,d[0].c,d[0].r);for(let n=0;n<120;n++)E.step(S,nada);r.troca=S.win}
      /* botão segura o portão; sem ninguém em cima ele fecha; nunca em cima de alguém */
      {const S=E.create(1),L=S.L,b=L.btns[0],g=L.gates[0];poe(S,1,b.x,b.y);for(let n=0;n<60;n++)E.step(S,nada);const abre=S.gate[0];
        poe(S,0,g.x,g.y+g.h-1);poe(S,1,b.x+3,b.y);for(let n=0;n<90;n++)E.step(S,nada);const preso=S.gate[0];poe(S,0,g.x-5,g.y+g.h-1);for(let n=0;n<90;n++)E.step(S,nada);r.portao=[abre,preso,S.gate[0]]}
      /* alavanca: só puxa no sentido da seta e fica puxada */
      {const S=E.create(2),v=S.L.levers[0],p=S.p[1];poe(S,1,v.x+1,v.y);for(let n=0;n<40;n++)E.step(S,[{},{l:1}]);const contra=S.lev[0];poe(S,1,v.x-1,v.y);for(let n=0;n<40;n++)E.step(S,[{},{r:1}]);const certo=S.lev[0];for(let n=0;n<60;n++)E.step(S,[{},{l:1}]);r.alavanca=[contra,certo,S.lev[0]]}
      /* botões gêmeos: um só não abre; os dois abrem e travam aberto */
      {const S=E.create(4),L=S.L,i=L.gates.findIndex(g=>g.all&&g.latch),k=L.gates[i].all,a=L.btns.find(b=>b.ch===k[0]),b=L.btns.find(b=>b.ch===k[1]);
        poe(S,0,a.x,a.y);for(let n=0;n<60;n++)E.step(S,nada);const um=S.gate[i];poe(S,1,b.x,b.y);for(let n=0;n<60;n++)E.step(S,nada);const dois=S.gate[i];poe(S,0,a.x+2,a.y);poe(S,1,b.x-2,b.y);for(let n=0;n<60;n++)E.step(S,nada);r.gemeas=[um,dois,S.gate[i]]}
      /* plataforma sobe com o passageiro enquanto o botão está apertado */
      {const S=E.create(3),L=S.L,i=L.plats.findIndex(p=>p.ch&&!p.auto),b=L.btns.find(b=>b.ch===L.plats[i].ch),q=S.plat[i];poe(S,0,L.plats[i].x,15);for(let n=0;n<10;n++)E.step(S,nada);poe(S,1,b.x,b.y);for(let n=0;n<400;n++)E.step(S,nada);r.elevador=[Math.round(S.p[0].y+E.PH),L.plats[i].to[1]*T,S.p[0].g,S.p[0].pf===i]}
      /* pulo: altura, e não repete segurando o botão */
      {const S=E.create(0),y0=S.p[0].y;let alto=y0,pulos=0;for(let n=0;n<360;n++){E.step(S,[{j:1},{}]);alto=Math.min(alto,S.p[0].y);pulos+=S.ev.filter(e=>e.k==='jump').length;S.ev.length=0}r.pulo=[Math.round(y0-alto),pulos]}
      /* rampas: sobe e desce sem sair do chão */
      {const S=E.create(1),L=S.L;let rx,ry;for(let y=0;y<18;y++)for(let x=0;x<24;x++)if(L.g[y][x]==='/'&&L.g[y][x+1]==='#'&&ry===undefined&&y===15){rx=x;ry=y}poe(S,0,rx-1,ry);let ar=0,topo=1e9;for(let n=0;n<130;n++){E.step(S,[{r:1},{}]);if(!S.p[0].g)ar++;topo=Math.min(topo,S.p[0].y+E.PH)}r.rampa=[ry*T,Math.round(topo),ar,Math.round(S.p[0].y+E.PH),(ry+1)*T,!!S.dead]}
      /* passo fixo: os mesmos comandos dão a mesma partida */
      {const faz=()=>{const S=E.create(5);let s=7;for(let n=0;n<3000&&!S.dead;n++){if(!(n%24))s=(s*31+11)%997;E.step(S,[{r:s&1,l:s&2,j:s&4},{r:s&8,l:s&16,j:s&32}])}return JSON.stringify([S.p,S.plat,S.gate,S.lev,S.t,S.dead])};r.fixo=faz()===faz()}
      return r})()""", 60)
    ok(r['F'] == [False, True], '[ed regras] o fogo só derruba o Abismo', r['F'])
    ok(r['W'] == [True, False], '[ed regras] a água só derruba a Chama', r['W'])
    ok(r['T'] == [True, True], '[ed regras] o lodo derruba os dois', r['T'])
    ok(r['gema'] == [False, True], '[ed regras] cada um colhe só a própria gema', r['gema'])
    ok(r['porta'] == [False, False, True] and r['troca'] is False, '[ed regras] só vence com os dois na própria porta, juntos', (r['porta'], r['troca']))
    ok(r['portao'][0] == 1 and .25 < r['portao'][1] < 1 and r['portao'][2] == 0, '[ed regras] portão abre no botão, não esmaga ninguém e fecha depois', r['portao'])
    ok(r['alavanca'] == [False, True, True], '[ed regras] alavanca puxa no sentido da seta e fica puxada', r['alavanca'])
    ok(r['gemeas'] == [0, 1, 1], '[ed regras] portão gêmeo pede os dois botões e continua aberto', r['gemeas'])
    ok(r['elevador'][0] == r['elevador'][1] and r['elevador'][2] and r['elevador'][3], '[ed regras] o elevador leva o passageiro até o andar de cima', r['elevador'])
    ok(66 <= r['pulo'][0] <= 82 and r['pulo'][1] == 1, '[ed regras] pulo de mais de dois ladrilhos (aqui limitado pelo teto), uma vez por aperto', r['pulo'])
    ok(r['rampa'][1] == r['rampa'][0] and r['rampa'][2] <= 3 and not r['rampa'][5], '[ed regras] rampa se sobe andando', r['rampa'])
    ok(r['fixo'], '[ed regras] passo fixo: mesmos comandos, mesma partida')
    # a velocidade não muda com a taxa de quadros
    medidas = []
    for quadro in (0, 90):
        abrir(pg, ED, {'lv': '0'})
        if quadro:
            pg.eval("window.__raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),%d);1" % quadro)
            pg.pause(300)
        pg.eval("window.__m=null;new Promise(r=>{const a=performance.now(),x=MG.g.sim().p[0].x,n=MG.g.local().steps;MG.g.key('KeyD',true);setTimeout(()=>{MG.g.key('KeyD',false);__m={dt:(performance.now()-a)/1000,passos:MG.g.local().steps-n,dx:MG.g.sim().p[0].x-x};r(1)},800)})", 20)
        medidas.append(pg.eval("__m"))
        if quadro:
            pg.eval("window.requestAnimationFrame=window.__raf;1")
        pg.eval("mgLeaveRoom();mgIdle()")
    taxas = [m['passos'] / m['dt'] for m in medidas]
    ok(all(95 <= t <= 135 for t in taxas), '[ed regras] 120 passos por segundo com tela rápida ou a 11 quadros', [round(t) for t in taxas])
    NOTAS.append('Chama & Abismo: passos por segundo %.0f (tela normal) e %.0f (a cerca de 11 quadros por segundo)' % tuple(taxas))
    pg.eval("mgClose()")
    fim_pg(br, pg, 'ed regras')


# ================================================================== Chama & Abismo: os 6 templos
def ed_fases(br, url):
    for w, h, mob in TAMANHOS:
        pg = nova(br, url, 'master', w, h, mob)
        robos(pg)
        t = 'ed fases %d' % w
        if not mob:
            r = pg.eval("""(()=>{const E=T3.lote9.ed,BS=String.fromCharCode(92),ruim=[],info=[];
              E.LEVELS.forEach((d,li)=>{const L=E.parse(li);
                if(d.map.length!==18||d.map.some(r=>r.length!==24))ruim.push([li,'tamanho']);
                if(!L.spawn[0]||!L.spawn[1]||!L.door[0]||!L.door[1])ruim.push([li,'início ou porta']);
                if(!L.gems.some(g=>g.o===0)||!L.gems.some(g=>g.o===1))ruim.push([li,'gemas de um só']);
                for(let y=0;y<18;y++)for(let x=0;x<24;x++){const k=L.g[y][x];if((k==='/'&&!'#FWT'.includes(L.g[y][x+1]))||(k===BS&&!'#FWT'.includes(L.g[y][x-1])))ruim.push([li,'rampa solta',x,y])}
                const ch=new Set([...L.btns,...L.levers].map(b=>b.ch));for(const g of [...L.gates,...L.plats])for(const k of g.all||(g.ch?[g.ch]:[]))if(!ch.has(k))ruim.push([li,'ligação sem comando',k]);
                info.push([L.gems.length,L.btns.length,L.levers.length,L.gates.length,L.plats.length,d.map.join('').includes('T')?1:0,/[\\/]/.test(d.map.join(''))?1:0])});
              return{n:E.LEVELS.length,ruim,info}})()""")
            ok(r['n'] == 6 and not r['ruim'], '[%s] 6 templos bem formados, cada mecanismo com o seu comando' % t, r)
            soma = [sum(i[k] for i in r['info']) for k in range(7)]
            ok(r['info'][0][1:6] == [0, 0, 0, 0, 0] and r['info'][1][1] and r['info'][2][2] and r['info'][3][4] >= 2 and r['info'][4][3] >= 3 and all(r['info'][5][k] for k in range(1, 7)), '[%s] as mecânicas entram aos poucos e o último templo usa todas' % t, r['info'])
            NOTAS.append('Templos: %d gemas, %d botões, %d alavancas, %d portões, %d plataformas' % tuple(soma[:5]))
        for li in range(6):
            tag = '%s templo %d' % (t, li + 1)
            t0 = time.time()
            r = pg.eval("""(()=>{const E=T3.lote9.ed,s=ED_ROBO.solve(E,%d,ED_PLANOS[%d]);if(!s.ok)return{ok:false,why:s.why};window.__sol=s.log;const p=ED_ROBO.replay(E,%d,s.log);
              return{ok:true,win:p.win,dead:!!p.dead,g:p.gems,t:p.total,passos:p.steps,seg:Math.round(p.time*10)/10}})()""" % (li, li, li), 150)
            if not ok(r['ok'], '[%s] o solucionador chega às duas portas' % tag, r):
                continue
            ok(r['win'] and not r['dead'] and r['g'] == r['t'], '[%s] a repetição do zero vence com TODAS as gemas, sem quedas' % tag, r)
            if not mob:
                NOTAS.append('templo %d: %d passos, %.1f s de jogo, %d/%d gemas (busca em %.1f s)' % (li + 1, r['passos'], r['seg'], r['g'], r['t'], time.time() - t0))
            # a mesma sequência no jogo de verdade, pelos controles, até o C.finish
            pg.eval("if(MG.open){mgLeaveRoom();mgIdle()}(%s)(%s,__sol)" % (FEED_ED, J('toque' if mob else 'duas')))
            abrir(pg, ED, {'lv': str(li), 'c': 'alt' if mob else 'duo'})
            if li in (0, 3, 5):
                correr(pg, 900)
                pg.frames(4)
                tela(pg, tag, (340, 250) if mob else (800, 560))
                foto(pg, '%d-templo-%d' % (w, li + 1))
            res = ate_o_fim(pg)
            o = res and res.get('l9')
            ok(bool(o) and o['win'] and o['gems'] == o['total'] and o['deaths'] == 0 and res['rows'][0]['w'], '[%s] o jogo termina com vitória pelos controles (%s)' % (tag, 'botões de toque' if mob else 'WASD e setas'), o or res)
            if mob:
                ok(pg.eval("__trocas") > 2, '[%s] trocando de personagem no meio' % tag)
            espera(pg, "!document.getElementById('mgOver').hidden&&prog38().ed.done[%d]===1" % li, '[%s] resultado na tela e progresso salvo' % tag)
            if li == 0:
                ok(pg.eval("!!document.getElementById('s38Next')&&document.getElementById('s38Next').textContent.includes('Próximo templo')"), '[%s] oferece o próximo templo' % tag)
                estouro(pg, tag + ' resultado')
                foto(pg, '%d-templo-1-fim' % w)
            pg.eval("window.__edFeed=null;mgLeaveRoom();mgIdle()")
        ok(pg.eval("['ed_primeiro','ed_gemas','ed_intocado','ed_todos'].every(i=>ARC.ach[i])"), '[%s] conquistas dos templos' % t, pg.eval("Object.keys(ARC.ach).filter(k=>k.startsWith('ed_'))"))
        if not mob:
            ok(pg.eval("!!ARC.ach.ed_maos&&!!ARC.ach.ed_ligeiro&&PROG20.ed_todos()[0]===6"), '[%s] conquistas do modo Duas mãos e do tempo ideal' % t)
        pg.eval("mgClose()")
        fim_pg(br, pg, t)


# ================================================================== Chama & Abismo: controles e solo
def ed_solo(br, url):
    pg = nova(br, url, 'master', 1440, 900, False)
    t = 'ed solo 1440'
    abrir_pelo_hub(pg, ED, 'solo')
    pg.wait("MG.view==='setup'", 5)
    foto(pg, 'preparo-ed-1440')
    clica(pg, '#s38Go')
    pg.wait("MG.view==='game'&&MG.g&&MG.g.l9===%s" % J(ED), 8)
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(6)
    x = lambda i: sim(pg, "S.p[%d].x" % i)
    inicio = lambda: pg.eval("(()=>{const S=MG.g.sim();[70,134].forEach((x,i)=>Object.assign(S.p[i],{x,y:484,vx:0,vy:0}));return 1})()")
    a = [x(0), x(1)]
    segura(pg, 350, 'KeyD')
    b = [x(0), x(1)]
    ok(b[0] > a[0] + 25 and b[1] == a[1], '[%s] D move só quem está ativo' % t, (a, b))
    foco = pg.eval("document.activeElement===document.body")
    toca(pg, 'Tab')
    r = pg.eval("[MG.g.me(),document.activeElement===document.body,document.querySelector('.l9-bar [data-act=swap]').textContent]")
    ok(foco and r[0] == 1 and r[1] and 'Abismo' in r[2], '[%s] Tab troca de personagem sem mexer no foco' % t, r)
    segura(pg, 350, 'ArrowRight')
    c = [x(0), x(1)]
    ok(c[1] > b[1] + 25 and abs(c[0] - b[0]) < 6, '[%s] agora as setas movem o Abismo' % t, (b, c))
    y = sim(pg, "S.p[1].y")
    baixa(pg, 'Space')
    pg.pause(220)
    alto = sim(pg, "S.p[1].y")
    sobe(pg, 'Space')
    ok(alto < y - 20 and abs(sim(pg, "S.p[0].y") - 452) < 40, '[%s] Espaço pula só o ativo' % t, (y, alto))
    pg.pause(900)
    toca(pg, 'Tab', shift=True)
    r = pg.eval("[MG.g.me(),document.activeElement!==document.body,document.activeElement.tagName]")
    ok(r[0] == 1 and r[1], '[%s] Shift+Tab não troca: leva o foco aos botões' % t, r)
    pg.eval("document.querySelector('.l9-bar [data-act=swap]').focus()")
    toca(pg, 'Tab')
    r = pg.eval("[MG.g.me(),document.activeElement.dataset.act]")
    ok(r == [1, 'ctl'], '[%s] com o foco num botão, Tab navega normalmente' % t, r)
    pg.eval("document.activeElement.blur()")
    clica(pg, '.l9-bar [data-act="swap"]')
    r = pg.eval("[MG.g.me(),document.activeElement===document.body]")
    ok(r == [0, True], '[%s] o botão Trocar troca e devolve o teclado ao jogo' % t, r)
    pg.eval("document.querySelector('.l9-bar [data-act=swap]').focus()")
    toca(pg, 'Enter') if False else pg.key('Enter', 'Enter', 13, text='\r')
    ok(pg.eval("MG.g.me()===1&&document.activeElement.dataset.act==='swap'"), '[%s] pelo teclado o botão funciona e o foco fica nele' % t)
    pg.eval("document.activeElement.blur()")
    # os dois ao mesmo tempo
    clica(pg, '.l9-bar [data-act="ctl"]')
    ok(pg.eval("MG.g.local().ctl==='duo'&&document.querySelector('.l9-bar [data-act=ctl]').getAttribute('aria-pressed')==='true'"), '[%s] o botão liga o modo Duas mãos' % t)
    inicio()
    a = [x(0), x(1)]
    segura(pg, 350, 'KeyD', 'ArrowRight')
    b = [x(0), x(1)]
    ok(b[0] > a[0] + 25 and b[1] > a[1] + 25, '[%s] WASD e setas movem os dois juntos' % t, (a, b))
    pg.eval("(()=>{const S=MG.g.sim();[150,200].forEach((x,i)=>Object.assign(S.p[i],{x,y:484,vx:0,vy:0}));return 1})()")
    a = [x(0), x(1)]
    segura(pg, 300, 'KeyA')
    b = [x(0), x(1)]
    ok(b[0] < a[0] - 20 and abs(b[1] - a[1]) < 6, '[%s] e A move só a Chama' % t, (a, b))
    # janela perde o foco: nada fica preso
    baixa(pg, 'KeyD')
    pg.eval("window.dispatchEvent(new Event('blur'))")
    ok(pg.eval("MG.g.keys().size===0"), '[%s] perder o foco solta as teclas' % t)
    sobe(pg, 'KeyD')
    # câmera
    toca(pg, 'KeyZ')
    pg.frames(6)
    r = pg.eval("[MG.W,MG.H,localStorage.tulpa_ed_zoom]")
    ok(r == [576, 384, '1'], '[%s] Z aproxima a câmera' % t, r)
    foto(pg, 'ed-zoom-1440')
    clica(pg, '.l9-bar [data-act="zoom"]')
    pg.frames(4)
    ok(pg.eval("MG.W===768&&MG.H===576"), '[%s] e o botão volta ao mapa inteiro' % t)
    # reiniciar em dois toques
    inicio()
    run = sim(pg, "MG.g.st().run")
    toca(pg, 'KeyR')
    pg.pause(150)
    um = sim(pg, "MG.g.st().run")
    toca(pg, 'KeyR')
    pg.pause(200)
    r = pg.eval("[MG.g.st().run,MG.g.st().deaths,Math.round(MG.g.sim().p[0].x),MG.g.st().time>1]")
    ok(um == run and r[0] == run + 1 and r[1] == 0 and r[2] == 70 and r[3], '[%s] R duas vezes reinicia o templo; o relógio continua' % t, (um, r))
    # queda: o templo recomeça sozinho
    pg.eval("(()=>{const p=MG.g.sim().p[0];p.x=14*32+6;p.y=16*32-28;p.vx=p.vy=0})()")
    espera(pg, "MG.g.st().ph==='dead'", '[%s] a Chama cai na água' % t, 3)
    foto(pg, 'ed-queda-1440')
    espera(pg, "MG.g.st().ph==='play'&&MG.g.st().deaths===1&&MG.g.st().gems===0&&Math.round(MG.g.sim().p[0].x)===70", '[%s] e o templo recomeça sem travar' % t, 4)
    toca(pg, 'Tab')
    pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
    pg.frames(4)
    quem = pg.eval("MG.g.me()")
    toca(pg, 'Tab')
    ok(pg.eval("MG.g.me()===%d&&document.activeElement!==document.body" % quem), '[%s] no resultado o Tab volta a navegar' % t)
    ok(pg.eval("!prog38().ed.done"), '[%s] um fim forçado não conta como templo vencido' % t)
    pg.eval("mgLeaveRoom();mgIdle()")
    toca(pg, 'Tab')
    ok(pg.eval("document.activeElement!==document.body"), '[%s] fora do jogo o Tab é do navegador' % t)
    # jogar de novo não deixa ouvintes duplicados
    abrir(pg, ED, {'lv': '0'})
    pg.eval("mgStartHost()")
    if pg.eval("MG.view==='setup'"):
        pg.eval("document.getElementById('s38Go').click()")
    pg.eval("MG.C.t0=Date.now()-1;document.activeElement.blur()")
    pg.frames(4)
    toca(pg, 'Tab')
    ok(pg.eval("MG.g.me()===1"), '[%s] depois de recomeçar, um Tab troca uma vez só' % t)
    # tempo e tentativas: a partida sempre termina
    pg.eval("mgStop()")
    res = ate_o_fim(pg, 6000, 90000)
    ok(bool(res) and not res['rows'][0]['w'] and 'tempo' in res['title'] and res['l9']['time'] >= 480, '[%s] acabado o tempo (8 min no médio), a partida termina' % t, res and res['title'])
    ok(pg.eval("document.getElementById('s38Next').textContent.includes('Tentar de novo')"), '[%s] oferece tentar de novo' % t)
    abrir(pg, ED, {'lv': '0'}, 'pesadelo')
    pg.eval("mgStop()")
    for i in range(4):
        pg.eval("(()=>{const p=MG.g.sim().p[0];p.x=14*32+6;p.y=16*32-28;p.vx=p.vy=0})()")
        correr(pg, 200)
    r = pg.eval("[MG.over&&MG.over.title,MG.g.st().deaths]")
    ok(r[0] == 'Acabaram as tentativas' and r[1] == 4, '[%s] no pesadelo são 4 tentativas' % t, r)
    pg.eval("gdSet('medio');mgClose()")
    fim_pg(br, pg, t)
    # toque de verdade no celular
    pg = nova(br, url, 'player', 390, 844, True)
    t = 'ed solo 390'
    abrir_pelo_hub(pg, ED, 'solo')
    pg.wait("MG.view==='setup'", 5)
    estouro(pg, t + ' preparo')
    foto(pg, 'preparo-ed-390')
    pg.eval("document.getElementById('s38Go').click()")
    pg.wait("MG.view==='game'&&MG.g", 8)
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(6)
    ok(pg.eval("!!document.getElementById('mgPad')&&!document.querySelector('.l9-bar')&&!document.querySelector('.mg-rot')&&[...document.querySelectorAll('#mgPad [data-k]')].every(b=>b.querySelector('svg')&&b.getAttribute('aria-label'))"), '[%s] botões de toque vestidos, sem barra nem aviso de girar' % t)
    tela(pg, t, (340, 250))
    a = x_ = sim(pg, "S.p[0].x")
    dedo(pg, '#mgPad [data-k="PadR"]', 350)
    b = sim(pg, "S.p[0].x")
    ok(b > a + 25 and pg.eval("MG.g.keys().size===0"), '[%s] segurar ▶ anda e soltar para' % t, (a, b))
    dedo(pg, '#mgPad [data-k="PadSwap"]', 60)
    ok(pg.eval("MG.g.me()===1"), '[%s] o botão de troca muda de personagem' % t)
    y = sim(pg, "S.p[1].y")
    x_, y_ = centro(pg, '#mgPad [data-k="PadJ"]')
    pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x_, 'y': y_}]})
    pg.pause(220)
    alto = sim(pg, "S.p[1].y")
    pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    ok(alto < y - 20, '[%s] o botão de pulo pula' % t, (y, alto))
    # dois polegares ao mesmo tempo
    pg.pause(900)
    a = sim(pg, "[S.p[1].x,S.p[1].y]")
    p1, p2 = centro(pg, '#mgPad [data-k="PadR"]'), centro(pg, '#mgPad [data-k="PadJ"]')
    pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': p1[0], 'y': p1[1], 'id': 1}]})
    pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': p1[0], 'y': p1[1], 'id': 1}, {'x': p2[0], 'y': p2[1], 'id': 2}]})
    pg.pause(250)
    b = sim(pg, "[S.p[1].x,S.p[1].y]")
    pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    ok(b[0] > a[0] + 15 and b[1] < a[1] - 15, '[%s] andar e pular ao mesmo tempo, com dois dedos' % t, (a, b))
    dedo(pg, '#mgPad [data-k="PadZoom"]', 60)
    pg.frames(8)
    r = pg.eval("[MG.W,MG.H]")
    ok(r == [448, 576], '[%s] o Zoom aproxima no celular' % t, r)
    cv = tela(pg, t + ' aproximado', (340, 400))
    NOTAS.append('Chama & Abismo em 390x844: mapa inteiro 366x274 (ladrilho de 15 px); aproximado %dx%d (ladrilho de %d px)' % (cv[0], cv[1], round(cv[0] / 14)))
    foto(pg, 'ed-zoom-390')
    dedo(pg, '#mgPad [data-k="PadZoom"]', 60)
    pg.frames(6)
    pg.eval("mgFull(true)")
    pg.pause(500)
    tela(pg, t + ' tela cheia', (340, 250))
    foto(pg, 'ed-cheia-390')
    pg.eval("mgFull(false);mgClose()")
    fim_pg(br, pg, t)


# ================================================================== duas pessoas
class Par(Sala):
    """Sala em que os dois jogos andam em passos fixos, no ritmo do relógio. Numa aba de fundo o
    navegador não desenha quadros, então o teste roda cada aparelho (MG.g.run) e leva as mensagens."""

    RODA = "(()=>{if(!(MG.view==='game'&&MG.g&&MG.g.l9)||MG.over){window.__t=0;return}mgStop();const a=performance.now();if(!window.__t){window.__t=a;return}const n=Math.floor((a-__t)*.12);if(n<1)return;window.__t=n>60?a:__t+n/.12;MG.g.run(Math.min(60,n));if(!MG.over&&MG.g){MG.x.setTransform(MG.sc,0,0,MG.sc,0,0);MG.g.draw(MG.x)}})()"

    atraso = 0.0       # segundos de rede simulada (cada sentido)
    variacao = 0.0     # oscilação em cima do atraso; a ordem das mensagens se mantém

    def passa(self, ms=300):
        fim = time.time() + ms / 1000.0
        while True:
            for p in (self.h, self.g):
                p.eval(self.RODA)
            if self.atraso:
                self.leva()
            else:
                Sala.passa(self, 0)
            if time.time() >= fim:
                return
            time.sleep(.012)

    def leva(self):
        """entrega as mensagens depois do atraso"""
        if not hasattr(self, 'fila'):
            self.fila, self.sorte, self.ultimo = [], random.Random(7), {}
        for a, b in ((self.h, self.g), (self.g, self.h)):
            msgs = a.eval("__fake.outbox.splice(0).filter(m=>m.type==='bc')")
            if msgs:
                quando = max(time.time() + self.atraso + self.sorte.uniform(0, self.variacao), self.ultimo.get(b, 0))
                self.ultimo[b] = quando
                self.fila.append((quando, b, msgs))
        agora = time.time()
        prontos = [q for q in self.fila if q[0] <= agora]
        self.fila = [q for q in self.fila if q[0] > agora]
        for _, b, msgs in prontos:
            b.eval("__fake.apply(%s)" % json.dumps(msgs))


def par(br, url, mob, g, opt, tag):
    s = Par(br, url, mob)
    s.criar(g, modo='pvp', opt=opt)
    s.comecar(g)
    for p in (s.h, s.g):
        p.eval("MG.C.t0=Date.now()-1")
    s.ate(s.g, "MG.g.local().V", '[%s] a convidada recebe o primeiro retrato' % tag)
    s.passa(200)
    return s


def ed_mesa(br, url):
    for mob in (False, True):
        t = 'ed mesa %s' % ('390' if mob else '1440')
        s = par(br, url, mob, ED, {'lv': '0', 'h': '0'}, t)
        h, g = s.h, s.g
        for p in (h, g):
            robos(p)
        ok(h.eval("MG.g.me()===0") and g.eval("MG.g.me()===1&&MG.C.host===false"), '[%s] anfitrião é a Chama e a convidada é o Abismo' % t)
        ok(g.eval("!document.querySelector('.l9-bar [data-act=swap]')") and h.eval("!document.querySelector('.l9-bar [data-act=swap]')&&!document.querySelector('.l9-bar [data-act=ctl]')"), '[%s] em dupla não há troca de personagem' % t)
        if mob:
            g.call('Page.bringToFront')
            ok(g.eval("document.querySelector('#mgPad [data-k=PadSwap]').hidden"), '[%s] o botão de troca some no toque' % t)
            tela(g, t, (340, 250))
        foto(g, t.replace(' ', '-') + '-convidada')
        # predição: o próprio boneco responde sem esperar a rede
        s.passa(200)
        a = [g.eval("MG.g.sim().p[1].x"), h.eval("MG.g.sim().p[1].x")]
        g.eval("MG.g.key(%s,true);MG.g.run(36)" % J('PadR' if mob else 'ArrowRight'))
        b = [g.eval("MG.g.sim().p[1].x"), h.eval("MG.g.sim().p[1].x")]
        ok(b[0] > a[0] + 20 and b[1] == a[1], '[%s] a convidada anda na hora, antes de a mensagem chegar' % t, (a, b))
        s.passa(200)
        g.eval("MG.g.key(%s,false)" % J('PadR' if mob else 'ArrowRight'))
        s.passa(700)
        c = [g.eval("MG.g.sim().p[1].x"), h.eval("MG.g.sim().p[1].x")]
        ok(abs(c[0] - c[1]) < 3 and h.eval("MG.g.local().reject") == 0, '[%s] o anfitrião aceita o caminho e os dois concordam' % t, (c, h.eval("MG.g.local().reject")))
        # o anfitrião anda e a convidada vê
        h.eval("MG.g.key('KeyD',true)")
        s.passa(500)
        h.eval("MG.g.key('KeyD',false)")
        s.passa(500)
        r = [h.eval("MG.g.sim().p[0].x"), g.eval("MG.g.sim().p[0].x")]
        ok(r[0] > 110 and abs(r[0] - r[1]) < 4, '[%s] a convidada acompanha o anfitrião' % t, r)
        if not mob:
            # entradas inválidas
            base_ = h.eval("(()=>{const q=MG.g.sim().p[1],L=MG.g.local();return{x:q.x,y:q.y,n:L.lastN,rej:L.reject}})()")
            forja = "(()=>{const S=MG.g.st(),L=MG.g.local(),q=MG.g.sim().p[1];const m={t:'ed2i',id:MG.room.id,from:'u-p1',gid:MG.g.gid(),run:S.run,tp:S.tp,n:L.lastN+1,x:q.x,y:q.y,vx:0,vy:0,f:1,rs:-1};Object.assign(m,%s);mgOnMsg(m);return{x:q.x,y:q.y,n:L.lastN,rej:L.reject,tp:MG.g.st().tp,dead:!!MG.g.sim().dead}})()"
            r = h.eval(forja % "{from:'u-x',x:q.x+20}")
            ok(r['x'] == base_['x'] and r['n'] == base_['n'], '[%s] comando de quem não é a dupla é ignorado' % t, r)
            r = h.eval(forja % "{n:1,x:q.x+20}")
            ok(r['x'] == base_['x'], '[%s] comando atrasado ou repetido é ignorado' % t, r)
            r = h.eval(forja % "{gid:123,x:q.x+20}")
            ok(r['x'] == base_['x'], '[%s] comando de outra partida é ignorado' % t, r)
            tp0 = h.eval("MG.g.st().tp")
            r = h.eval(forja % "{x:400,y:100}")
            ok(r['x'] == base_['x'] and r['rej'] == base_['rej'] + 1 and r['tp'] == tp0 + 1, '[%s] teleporte é recusado' % t, r)
            s.passa(700)
            ok(g.eval("Math.abs(MG.g.sim().p[1].x-%f)<3" % base_['x']), '[%s] e a convidada volta para o lugar certo' % t)
            r = h.eval(forja % "{y:q.y+30}")
            ok(r['y'] == base_['y'], '[%s] atravessar o chão é recusado' % t, r)
            s.passa(700)
            r = h.eval(forja % "{x:'a',y:null}")
            ok(r['x'] == base_['x'] and r['y'] == base_['y'], '[%s] valores que não são número são recusados' % t, r)
            s.passa(700)
            ok(g.eval("(()=>{const r=MG.g.sim();return !r.dead&&MG.g.st().ph==='play'})()"), '[%s] a convidada segue jogando' % t)
            # queda da convidada: o anfitrião decide e os dois recomeçam
            run = h.eval("MG.g.st().run")
            g.eval("(()=>{window.__ed_pos=1;const p=MG.g.sim().p[1];p.x=8*32+6;p.y=16*32-28;p.vx=p.vy=0})()")
            h.eval("(()=>{const q=MG.g.sim().p[1];q.x=8*32-30;q.y=16*32-28;q.vx=q.vy=0})()")
            g.eval("(()=>{const p=MG.g.sim().p[1];p.x=8*32-30})()")
            g.eval("MG.g.key('ArrowRight',true)")
            s.ate(h, "MG.g.st().ph==='dead'&&MG.g.sim().dead.who===1&&MG.g.sim().dead.k==='F'", '[%s] o fogo derruba o Abismo da convidada' % t, 6)
            s.ate(g, "MG.g.st().ph==='dead'", '[%s] ela vê a queda' % t)
            g.eval("MG.g.key('ArrowRight',false)")
            s.ate(g, "MG.g.st().ph==='play'&&MG.g.st().run===%d&&Math.round(MG.g.sim().p[1].x)===134" % (run + 1), '[%s] e o templo recomeça nos dois' % t, 6)
            ok(h.eval("MG.g.st().deaths===1") and g.eval("MG.g.st().deaths===1"), '[%s] uma queda contada nos dois' % t)
            # a convidada pede para reiniciar
            g.eval("MG.g.key('KeyR',true);MG.g.key('KeyR',true)")
            s.ate(h, "MG.g.st().run===%d" % (run + 2), '[%s] a convidada também pode reiniciar (dois toques)' % t, 6)
            s.ate(g, "MG.g.st().run===%d" % (run + 2), '[%s] e recebe o templo novo' % t)
            ok(h.eval("MG.g.st().deaths===1"), '[%s] reiniciar não conta como queda' % t)
        # taxa de mensagens com os dois andando
        s.passa(200)
        s.enviadas.clear()
        g.eval("MG.g.key('PadR',true)")
        t0 = time.time()
        while time.time() - t0 < 2:
            s.passa(60)
        g.eval("MG.g.key('PadR',false)")
        taxa = s.enviadas.count('ed2i') / (time.time() - t0)
        ok(0 < taxa <= 21, '[%s] a convidada manda no máximo 20 mensagens por segundo' % t, round(taxa, 1))
        ok(set(s.enviadas) <= {'ed2i', 'board?', 'board', 'join'}, '[%s] e nenhuma outra' % t, sorted(set(s.enviadas)))
        NOTAS.append('Chama & Abismo em dupla (%s): %.1f mensagens por segundo da convidada' % (t.split()[-1], taxa))
        # partida cooperativa inteira, cada um no seu aparelho, até o resultado nos dois
        s.fim()
        s.criar(ED, modo='pvp', opt={'lv': '0', 'h': '0'})
        s.comecar(ED)
        sol = h.eval("(()=>{const r=ED_ROBO.solve(T3.lote9.ed,0,ED_PLANOS[0]);return r.ok?r.log:null})()", 150)
        feed = "(log=>{const held=new Set();window.__edFeed=n=>{const v=n<=log.length?log[n-1]:0,m=%s,w=new Set();if(m&1)w.add(%s);if(m&2)w.add(%s);if(m&4)w.add(%s);for(const k of [...held])if(!w.has(k)){MG.g.key(k,false);held.delete(k)}for(const k of w)if(!held.has(k)){MG.g.key(k,true);held.add(k)}}})(%s)"
        h.eval(feed % ('v&7', "'KeyA'", "'KeyD'", "'KeyW'", J(sol)))
        g.eval(feed % ('v>>3', J('PadL' if mob else 'ArrowLeft'), J('PadR' if mob else 'ArrowRight'), J('PadJ' if mob else 'ArrowUp'), J(sol)))
        h.eval("MG.C.t0=Date.now()-1")
        g.eval("MG.C.t0=Date.now()-1")
        s.ate(g, "MG.over&&MG.over.l9", '[%s] a convidada recebe o resultado' % t, len(sol) / 120.0 + 25)
        r = [h.eval("MG.over&&MG.over.l9"), g.eval("MG.over&&MG.over.l9"), h.eval("[MG.g.local().reject,MG.g.st().deaths]")]
        ok(bool(r[0]) and r[0]['win'] and r[0]['gems'] == r[0]['total'] and r[0]['multi'], '[%s] a dupla vence o templo com todas as gemas' % t, r)
        ok(r[0] == r[1] and h.eval("MG.over.rows.length===2&&MG.over.rows.every(q=>q.w)"), '[%s] o mesmo resultado nos dois, os dois vencedores' % t, r[1])
        NOTAS.append('Chama & Abismo cooperativo (%s): %d passos recusados pelo anfitrião' % (t.split()[-1], r[2][0]))
        for p in (h, g):
            espera(p, "ARC.ach.ed_dupla&&ARC.ach.ed_primeiro&&prog38().ed.done[0]===1", '[%s] conquistas e progresso nos dois aparelhos' % t)
        ok(g.eval("!document.getElementById('mgAgain')&&document.getElementById('mgOver').textContent.includes('Aguardando o anfitrião')"), '[%s] só o anfitrião recomeça' % t)
        estouro(g, t + ' resultado')
        foto(g, t.replace(' ', '-') + '-fim')
        for p in (h, g):
            p.eval("window.__edFeed=null")
        h.eval("document.getElementById('s38Next').click()")
        s.ate(g, "MG.view==='game'&&!MG.over&&MG.room.opt.lv==='1'&&MG.g.sim().li===1", '[%s] o próximo templo começa nos dois' % t, 10)
        if not mob:
            # um mecanismo apertado pelo anfitrião abre o portão na tela da convidada
            h.eval("MG.C.t0=Date.now()-1")
            g.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.g.local().V", '[%s] retrato do templo 2' % t)
            h.eval("(()=>{const q=MG.g.sim().p[0],b=MG.g.sim().L.btns[0];q.x=b.x*32+6;q.y=(b.y+1)*32-28;q.vx=q.vy=0})()")
            s.ate(g, "MG.g.sim().gate[0]===1&&MG.g.sim().press[0]", '[%s] o botão do anfitrião abre o portão na tela da convidada' % t)
            # rede lenta (180 a 260 ms em cada sentido): a partida inteira sem devolver a convidada
            s.fim()
            s.criar(ED, modo='pvp', opt={'lv': '0', 'h': '0'})
            s.comecar(ED)
            sol = h.eval("(()=>{const r=ED_ROBO.solve(T3.lote9.ed,0,ED_PLANOS[0]);return r.ok?r.log:null})()", 150)
            h.eval(feed % ('v&7', "'KeyA'", "'KeyD'", "'KeyW'", J(sol)))
            g.eval(feed % ('v>>3', "'ArrowLeft'", "'ArrowRight'", "'ArrowUp'", J(sol)))
            s.atraso, s.variacao = .18, .08
            for p in (h, g):
                p.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.over&&MG.over.l9", '[%s] com 180 a 260 ms de atraso a partida termina nos dois' % t, len(sol) / 120.0 + 30)
            r = h.eval("[MG.over&&MG.over.l9,MG.g.local().reject]")
            ok(bool(r[0]) and r[0]['win'] and r[0]['gems'] == r[0]['total'] and r[1] == 0, '[%s] rede lenta: vitória com todas as gemas e nenhum passo recusado' % t, r)
            NOTAS.append('Chama & Abismo com 180-260 ms de atraso: %d passos recusados' % r[1])
            s.atraso, s.variacao = 0.0, 0.0
            s.passa(400)
            for p in (h, g):
                p.eval("window.__edFeed=null")
            # convidada em plataforma móvel: a posição atrasada da plataforma não pode devolvê-la
            for li, nome in ((3, 'plataforma sobre o lodo'), (3, 'elevador')):
                s.fim()
                s.criar(ED, modo='pvp', opt={'lv': str(li), 'h': '0'})
                s.comecar(ED)
                for p in (h, g):
                    p.eval("MG.C.t0=Date.now()-1")
                s.ate(g, "MG.g.local().V", '[%s] retrato do templo 4' % t)
                s.passa(300)
                if nome == 'plataforma sobre o lodo':
                    for p in (h, g):
                        p.eval("(()=>{const S=MG.g.sim(),q=S.p[1],f=S.plat[0];q.x=f.x+20;q.y=f.y-28;q.vx=q.vy=0;q.pf=0;q.g=true})()")
                    x0 = g.eval("MG.g.sim().plat[0].x")
                    s.passa(2600)
                    r = [g.eval("[Math.round(MG.g.sim().p[1].x),Math.round(MG.g.sim().plat[0].x),!!MG.g.sim().dead]"), h.eval("[Math.round(MG.g.sim().p[1].x),Math.round(MG.g.sim().plat[0].x),!!MG.g.sim().dead,MG.g.local().reject,MG.g.st().deaths]")]
                    ok(abs(r[1][1] - x0) > 60 and abs(r[0][0] - r[1][0]) < 20 and not r[1][2] and r[1][3] == 0 and r[1][4] == 0, '[%s] a convidada atravessa na %s sem ser recusada nem cair' % (t, nome), (x0, r))
                else:
                    for p in (h, g):
                        p.eval("(()=>{const S=MG.g.sim(),q=S.p[1],f=S.plat[1];q.x=f.x+22;q.y=f.y-28;q.vx=q.vy=0;q.pf=1;q.g=true})()")
                    s.passa(200)
                    h.eval("(()=>{const q=MG.g.sim().p[0],b=MG.g.sim().L.btns[0];q.x=b.x*32+6;q.y=(b.y+1)*32-28;q.vx=q.vy=0})()")
                    s.passa(3200)
                    r = [g.eval("Math.round(MG.g.sim().p[1].y+28)"), h.eval("[Math.round(MG.g.sim().p[1].y+28),MG.g.local().reject,Math.round(MG.g.sim().plat[1].y)]")]
                    ok(abs(r[0] - 384) <= 2 and abs(r[1][0] - 384) <= 6 and r[1][2] == 384 and r[1][1] == 0, '[%s] o botão do anfitrião leva a convidada de %s até o andar de cima' % (t, nome), r)
            s.fim()
            s.criar(ED, modo='pvp', opt={'lv': '1', 'h': '0'})
            s.comecar(ED)
            for p in (h, g):
                p.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.g.local().V", '[%s] retrato do templo 2 de novo' % t)
            # a convidada sai: quem fica controla os dois
            h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
            r = h.eval("[MG.g.st().alone,MG.g.me(),!!document.querySelector('.l9-bar [data-act=swap]')]")
            ok(r == [True, 0, True], '[%s] a dupla saiu: o anfitrião passa a controlar os dois' % t, r)
            h.eval("document.activeElement.blur()")
            h.call('Page.bringToFront')
            toca(h, 'Tab')
            a = h.eval("mgStop(),MG.g.sim().p[1].x")
            baixa(h, 'KeyD')
            h.eval("MG.g.run(36)")
            sobe(h, 'KeyD')
            ok(h.eval("MG.g.me()===1&&MG.g.sim().p[1].x>%f" % (a + 15)), '[%s] e o Tab troca para o Abismo, que anda' % t)
            res = h.eval("(()=>{const S=MG.g.sim(),d=S.L.door;[0,1].forEach(i=>{const p=S.p[i];p.x=d[i].c*32+6;p.y=(d[i].r+1)*32-28;p.vx=p.vy=0});mgStop();MG.g.run(300);return MG.over})()")
            ok(res['l9']['win'] and not res['l9']['multi'] and len(res['rows']) == 1, '[%s] a partida termina só com quem ficou' % t, res)
            s.fim()
            # convidada que perdeu o começo (ou entrou com o Arcade carregando)
            s.cortar = {'start'}
            s.criar(ED, modo='pvp', opt={'lv': '0', 'h': '1'})
            h.eval("mgStartHost()")
            s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l9==='elemental_duo'&&MG.g.local().V", '[%s] sem o aviso de começo, o retrato monta a partida' % t, 8)
            s.cortar = set()
            ok(h.eval("MG.g.me()===1") and g.eval("MG.g.me()===0"), '[%s] anfitrião pode escolher o Abismo' % t)
            # a dupla some sem avisar
            h.eval("MG.C.t0=Date.now()-1")
            s.passa(300)
            h.eval("MG.g.local().lastIn=performance.now()-16000;MG.g.run(1)")
            ok(h.eval("MG.g.st().alone&&MG.g.st().quiet"), '[%s] 15 s sem notícias: o anfitrião assume os dois' % t)
            # e ela volta (celular que trocou de aplicativo): cada um retoma o seu
            s.ate(h, "!MG.g.st().alone&&MG.g.me()===1&&!document.querySelector('.l9-bar [data-act=swap]')", '[%s] ao voltar a responder, a convidada retoma o boneco dela' % t, 8)
            s.ate(g, "!MG.g.st().alone&&MG.g.me()===0", '[%s] e a tela dela volta a controlar' % t)
            a = g.eval("MG.g.sim().p[0].x")
            g.eval("MG.g.key('KeyD',true)")
            s.passa(250)
            g.eval("MG.g.key('KeyD',false)")
            s.passa(600)
            r = [g.eval("MG.g.sim().p[0].x"), h.eval("MG.g.sim().p[0].x")]
            ok(r[0] > a + 10 and abs(r[0] - r[1]) < 4, '[%s] andando de novo nos dois aparelhos' % t, (a, r))
            h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
            s.passa(600)
            ok(h.eval("MG.g.st().alone&&!MG.g.st().quiet"), '[%s] quem sai da sala não volta' % t)
            s.fim()
            ok(not s.g.errors and not s.h.errors, '[%s] sem erros na mesa' % t, (s.h.errors + s.g.errors)[:4])
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


# ================================================================== Sorvete: regras
MONTA_JS = r"""window.__fase=(linhas,o)=>{const I=T3.lote9.ib,m=[...linhas];while(m.length<11)m.push('.............');return I.create({n:'teste',limit:60,map:m},{gd:1,seed:5,...o})};
window.__anda=(S,s,inp)=>{const I=T3.lote9.ib;for(let n=0;n<Math.round(s*120)&&!S.over;n++)I.step(S,inp?[inp]:[{}]);return S};1"""


def ib_regras(br, url):
    pg = nova(br, url)
    pg.eval(MONTA_JS)
    r = pg.eval("""(()=>{const I=T3.lote9.ib,r={};const linha=S=>S.g.slice(0,13).join('');
      /* erguer: fileira em cascata até a rocha */
      {const S=__fase(['1.....#......','A'.padEnd(13,'.'),'.............','.............','.............','.............','.............','.............','.............','.............','............2']);S.p[0].dir=1;S.p[0].inv=0;
        I.step(S,[{b:1}]);const a=linha(S);__anda(S,.1);const b=linha(S);__anda(S,.5);const c=linha(S);I.step(S,[{b:1}]);const d=linha(S);__anda(S,.6);r.fileira=[a,b,c,d,linha(S),S.p[0].mk,S.p[0].br]}
      /* para no inimigo; rocha à frente não faz nada */
      {const S=__fase(['1....p.......','###########..','A............']);S.e[0].wait=99;S.p[0].dir=1;I.step(S,[{b:1}]);__anda(S,.6);const a=linha(S);const antes=S.g.join('');S.p[0].dir=0;__anda(S,.3);I.step(S,[{b:1}]);__anda(S,.3);r.para=[a,antes===S.g.join('')]}
      /* toque curto só vira; segurando, anda */
      {const S=__fase(['1............','A............']);const x=()=>[S.p[0].x,S.p[0].y,S.p[0].dir,S.p[0].mv];for(let n=0;n<6;n++)I.step(S,[{r:1}]);__anda(S,.4);const a=x();__anda(S,.5,{r:1});__anda(S,.3);r.vira=[a,x()[0]>=1]}
      /* buffer de curva: o toque pouco antes da esquina vale */
      {const S=__fase(['.#.#.#.......','1............','A#.#.#.......']);S.p[0].x=0;S.p[0].y=1;S.p[0].tx=0;S.p[0].ty=1;S.p[0].dir=1;
        for(let n=0;n<200;n++){const p=S.p[0],perto=p.mv&&p.tx===2&&p.pr>.4&&p.pr<.6;if(perto)S.__t=3;const u=S.__t>0?1:0;if(S.__t)S.__t--;I.step(S,[{r:p.y===1?1:0,u}]);if(p.y===0)break}r.curva=[S.p[0].x,S.p[0].y]}
      /* fruta congelada só depois de quebrar; ondas; vitória */
      {const S=__fase(['1X...........','B............','C............']);__anda(S,.5,{r:1});const preso=[S.p[0].x,S.fr[0].got,S.g[1]];S.p[0].dir=1;I.step(S,[{b:1}]);__anda(S,.5);__anda(S,.45,{r:1});const w1=[S.wave,S.fr.length,S.fr[0].x,S.fr[0].y];Object.assign(S.p[0],{x:0,y:0,tx:0,ty:0,mv:false});__anda(S,.6,{d:1});const w2=[S.wave,S.over];r.ondas=[preso,w1,w2]}
      /* morte, vidas, renascer protegido e inimigo devolvido */
      {const S=__fase(['1............','.............','.............','.............','.............','..........p.A']);S.p[0].inv=0;const v=S.lives,e=S.e[0];Object.assign(e,{x:0,y:0,tx:0,ty:0});I.step(S,[{}]);const a=[v-S.lives,S.p[0].alive];__anda(S,1.7);r.morte=[a,S.p[0].alive,S.p[0].inv>1.5,[e.hx,e.hy,Math.abs(S.e[0].x-0)+Math.abs(S.e[0].y-0)>=4],S.p[0].tp]}
      {const S=__fase(['1............','A............'],{lives:1});S.p[0].inv=0;S.e.push({id:9,k:'p',x:0,y:0,tx:0,ty:0,pr:0,mv:false,dir:1,hx:9,hy:9,brk:0,wait:9,caged:false});I.step(S,[{}]);r.fim=[S.over,S.why]}
      {const S=__fase(['1...........A']);S.limit=2;__anda(S,2.2);r.tempo=[S.over,S.why]}
      /* inimigos nas regras deles, em muitas partidas */
      {let fora=0,fant=0,quebras=0,atravessou=0,cacou=0;
        for(let s=1;s<=40;s++){const S=I.create(I.LEVELS[3+s%5],{gd:1,seed:s,lives:99});S.limit=999;for(let n=0;n<3600;n++){I.step(S,[{}]);for(const e of S.e){const c=S.g[e.y*13+e.x],d=e.mv?S.g[e.ty*13+e.tx]:c;if(e.k==='g'){if(c==='#'||d==='#')fant++;if(c==='i')atravessou++}else if(c!=='.'||(e.mv&&d==='#'))fora++}quebras+=S.ev.filter(q=>q.k==='crack'&&q.i<0).length;cacou+=S.ev.filter(q=>q.k==='die').length;S.ev.length=0}}r.ia=[fora,fant,quebras,atravessou,cacou]}
      /* o Quebrador abre caminho; o Caçador contorna e alcança */
      {const S=__fase(['1.i.b........','###..........','A............'],{lives:9});S.p[0].inv=0;__anda(S,6);r.quebra=S.died>0||S.g[2]==='.'}
      {const S=__fase(['1.....c......','.............','............A'],{lives:9});S.p[0].inv=0;__anda(S,6);r.caca=S.died>0}
      /* cercar um Vagante conta */
      {const S=__fase(['1....p......A','#####.#######']);S.e[0].wait=99;S.e[0].x=S.e[0].tx=8;S.g[1*13+8]='#';Object.assign(S.e[0],{x:11,tx:11});S.g[1*13+11]='#';S.g[12]='#';S.p[0].dir=1;S.p[0].x=S.p[0].tx=4;I.step(S,[{b:1}]);__anda(S,.8);S.p[0].dir=1;r.cela=S.p[0].cg}
      /* mesma semente e mesmos comandos: mesma partida */
      {const faz=s=>{const S=I.create(I.LEVELS[5],{gd:2,seed:s,lives:9});let k=3;for(let n=0;n<4000&&!S.over;n++){if(!(n%30))k=(k*37+5)%101;I.step(S,[{u:k&1,r:k&2,d:k&4,l:k&8,b:k&16}])}return JSON.stringify([S.g,S.p,S.e,S.lives,S.t])};r.det=[faz(4)===faz(4),faz(4)!==faz(5)]}
      return r})()""", 90)
    f = r['fileira']
    ok(f[0] == '.i....#......' and f[1].startswith('.iii') and f[1] != f[2] and f[2] == '.iiiii#......', '[ib regras] sopro ergue a fileira em cascata até a rocha', f[:3])
    ok(f[3] == '..iiii#......' and f[4] == '......#......' and f[5] == 5 and f[6] == 5, '[ib regras] o segundo sopro quebra a fileira em cascata', f[3:])
    ok(r['para'][0] == '.iii.........' or r['para'][0][:5] == '.iiii' and r['para'][0][5] == '.', '[ib regras] o gelo para no inimigo', r['para'])
    ok(r['para'][1], '[ib regras] soprar contra a rocha não faz nada', r['para'])
    ok(r['vira'][0] == [0, 0, 1, False] and r['vira'][1], '[ib regras] toque curto só vira; segurando, anda', r['vira'])
    ok(r['curva'] == [2, 0], '[ib regras] buffer de curva: o toque antes da esquina é obedecido', r['curva'])
    o = r['ondas']
    ok(o[0] == [0, False, 'i'] and o[1] == [1, 1, 0, 1] and o[2] == [3, 'win'], '[ib regras] fruta congelada exige quebrar; as ondas vêm em sequência', o)
    ok(r['morte'][0] == [1, False] and r['morte'][1] and r['morte'][2] and r['morte'][3][2] and r['morte'][4] == 1, '[ib regras] encostar derrete; renasce protegido e o inimigo é afastado', r['morte'])
    ok(r['fim'] == ['lose', 'vidas'] and r['tempo'] == ['lose', 'tempo'], '[ib regras] sem vidas ou sem tempo, a fase acaba', (r['fim'], r['tempo']))
    ia = r['ia']
    ok(ia[0] == 0 and ia[1] == 0 and ia[2] > 0 and ia[3] > 0, '[ib regras] só o Fantasma entra no gelo, ninguém entra na rocha e o Quebrador quebra', ia)
    ok(r['quebra'] and r['caca'], '[ib regras] o Quebrador abre caminho e o Caçador alcança', (r['quebra'], r['caca']))
    ok(r['det'] == [True, True], '[ib regras] mesma semente e mesmos comandos, mesma partida', r['det'])
    fim_pg(br, pg, 'ib regras')


# ================================================================== Sorvete: fases justas e robô
CONFERE_JS = r"""window.__confere=d=>{
 const W=13,H=11,g=d.map.join(''),D=[[0,-1],[1,0],[0,1],[-1,0]],bad=[];
 if(d.map.length!==H||d.map.some(r=>r.length!==W))return['tamanho'];
 const at=(x,y)=>x<0||y<0||x>=W||y>=H?'#':g[y*W+x],sp=['1','2'].map(c=>{const i=g.indexOf(c);return[i%W,(i/W)|0]});
 /* caminho sobre tudo o que não é rocha (o gelo se quebra) */
 const vis=new Set([sp[0][1]*W+sp[0][0]]),q=[sp[0]];
 while(q.length){const[x,y]=q.shift();for(const[a,b]of D){const u=x+a,v=y+b;if(at(u,v)!=='#'&&!vis.has(v*W+u)){vis.add(v*W+u);q.push([u,v])}}}
 /* na largada há o gelo do mapa e o das frutas congeladas da 1ª onda ('X') */
 const livre=(x,y)=>!'#iX'.includes(at(x,y));
 let frutas=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=at(x,y);
  if('ABCXYZ'.includes(c)){frutas++;if(!vis.has(y*W+x))bad.push('fruta inalcançável '+x+','+y)}
  if('pcbg'.includes(c)){if(!vis.has(y*W+x))bad.push('inimigo isolado');if(c!=='g'&&!D.some(([a,b])=>livre(x+a,y+b)))bad.push('inimigo preso '+x+','+y);
   for(const[a,b]of sp)if(Math.abs(a-x)+Math.abs(b-y)<5)bad.push('inimigo colado no início')}}
 for(const[x,y]of sp){if(!vis.has(y*W+x))bad.push('início isolado');if(!D.some(([a,b])=>livre(x+a,y+b)))bad.push('jogador preso')}
 if(frutas<6)bad.push('poucas frutas');return bad};1"""


def ib_fases(br, url):
    pg = nova(br, url)
    pg.eval(CONFERE_JS)
    robos(pg)
    r = pg.eval("(()=>{const I=T3.lote9.ib;return{n:I.LEVELS.length,bad:I.LEVELS.map((d,i)=>[i+1,[...__confere(d),...I.validate(d)]]).filter(q=>q[1].length),inim:I.LEVELS.map(d=>[...new Set(d.map.join('').replace(/[^pcbg]/g,''))].sort().join('')),ondas:I.LEVELS.map(d=>I.parse(d).waves.length),tam:[I.GW,I.GH]}})()")
    ok(r['n'] == 8 and r['tam'] == [13, 11] and not r['bad'], '[ib fases] 8 fases 13×11 sem fruta inalcançável nem ninguém preso', r)
    ok(r['inim'][0] == 'p' and r['inim'][7] == 'bcgp' and all(o >= 2 for o in r['ondas']), '[ib fases] inimigos entram aos poucos e há ondas de frutas', (r['inim'], r['ondas']))
    r = pg.eval("""(()=>{const I=T3.lote9.ib,bad=[];let n=0,fb=0;
      for(let s=1;s<=700;s++)for(const lv of [1,2,3,4,5,7,10,16,33,50]){const d=I.generate(s*104729+13,lv);n++;if(d.fallback)fb++;const e=__confere(d);if(e.length&&bad.length<6)bad.push([s,lv,e])}
      const a=I.generate(42,6),b=I.generate(42,6),c=I.generate(43,6),e=I.generate(42,7);return{n,fb,bad,det:a.map.join()===b.map.join(),dif:a.map.join()!==c.map.join()&&a.map.join()!==e.map.join()}})()""", 150)
    ok(r['n'] == 7000 and not r['bad'] and r['fb'] == 0, '[ib fases] 7.000 fases do Infinito: todas válidas, sem recorrer à reserva', r)
    ok(r['det'] and r['dif'], '[ib fases] a semente define a fase', r)
    # ninguém nasce em morte imediata: parado, protegido, e sem inimigo ao alcance quando a proteção acaba
    r = pg.eval("""(()=>{const I=T3.lote9.ib,ruim=[];let n=0;
      const prova=(d,gd,seed,tag)=>{const S=I.create(d,{gd,seed,players:2});for(let k=0;k<Math.round(2.4*120);k++)I.step(S,[{},{}]);n++;if(S.died&&ruim.length<6)ruim.push([tag,gd,seed,'morreu protegido']);for(const p of S.p){const perto=S.e.some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<1);if(perto&&ruim.length<6)ruim.push([tag,gd,seed,'inimigo em cima'])}};
      I.LEVELS.forEach((d,i)=>{for(let gd=0;gd<4;gd++)for(let s=1;s<=15;s++)prova(d,gd,s,'fase '+(i+1))});
      for(let s=1;s<=60;s++)for(const lv of [1,3,6,12])prova(I.generate(s*7,lv),3,s,'inf '+lv);return{n,ruim}})()""", 150)
    ok(r['n'] == 720 and not r['ruim'], '[ib fases] em 720 largadas ninguém nasce em perigo imediato', r)
    # o robô vence as 8 fases no jogo de verdade, só pelas teclas, até o C.finish
    tentativas = []
    for li in range(8):
        venceu = None
        for tent in range(1, 7):
            pg.eval("if(MG.open){mgLeaveRoom();mgIdle()}(%s)([[0,0]])" % FEED_IB)
            abrir(pg, IB, {'m': 'camp', 'lv': str(li), 'pl': '1'})
            if li in (0, 7) and tent == 1:
                correr(pg, 500)
                pg.frames(4)
                foto(pg, 'ib-fase-%d' % (li + 1))
            res = ate_o_fim(pg, 1200, 40000)
            if res and res['l9']['win']:
                venceu = res
                break
        ok(bool(venceu) and venceu['rows'][0]['w'] and venceu['title'] == 'Fase %d concluída!' % (li + 1), '[ib fases] o robô vence a fase %d pelas teclas (médio)' % (li + 1), res)
        if venceu:
            tentativas.append((li + 1, tent, round(venceu['l9']['time']), venceu['l9']['fruits']))
            espera(pg, "!document.getElementById('mgOver').hidden&&prog38().ib.done[%d]===1" % li, '[ib fases] resultado e progresso da fase %d' % (li + 1))
    NOTAS.append('Sorvete, robô no médio (fase, tentativa, segundos, frutas): %s' % tentativas)
    ok(pg.eval("['ib_primeiro','ib_campanha','ib_estilhaco'].filter(i=>!ARC.ach[i]).length<=1&&!!ARC.ach.ib_primeiro&&!!ARC.ach.ib_campanha"), '[ib fases] conquistas da campanha', pg.eval("Object.keys(ARC.ach).filter(k=>k.startsWith('ib_'))"))
    # infinito: várias fases seguidas na mesma partida
    melhor = None
    for tent in range(1, 6):
        pg.eval("if(MG.open){mgLeaveRoom();mgIdle()}(%s)([[0,0]])" % FEED_IB)
        abrir(pg, IB, {'m': 'inf', 'pl': '1'}, 'facil')
        for k in range(60):
            correr(pg, 1200)
            if pg.eval("!!MG.over||MG.g.st().cleared>=5"):
                break
        st = pg.eval("({c:MG.g.st().cleared,n:MG.g.st().n,l:MG.g.sim().lives,seed:MG.g.seed(),over:!!MG.over})")
        if not melhor or st['c'] > melhor['c']:
            melhor = st
        if st['c'] >= 5:
            break
    ok(melhor['c'] >= 4, '[ib fases] Infinito: o robô atravessa 4 fases ou mais na mesma partida', melhor)
    # se o robô parou bem na troca de fase, o limite zerado cai na fase já vencida: zera de novo na seguinte
    for _ in range(6):
        if pg.eval("!!MG.over"):
            break
        pg.eval("(()=>{window.__ibFeed=null;MG.g.keys().clear();MG.g.sim().limit=0;MG.g.run(600)})()")
    r = pg.eval("MG.over")
    ok(bool(r) and r['l9']['mode'] == 'inf' and r['l9']['cleared'] == melhor['c'] and 'fase' in r['title'], '[ib fases] a corrida termina com o total de fases', r)
    espera(pg, "prog38().ib.inf>=4&&ARC.ach.ib_infinito", '[ib fases] recorde e conquista do Infinito')
    ok(pg.eval("!document.getElementById('s38Next')"), '[ib fases] o Infinito não oferece "próxima fase"')
    NOTAS.append('Infinito: %d fases na melhor corrida do robô (semente %d)' % (melhor['c'], melhor['seed']))
    # dupla no mesmo teclado
    venceu = None
    for tent in range(1, 6):
        pg.eval("if(MG.open){mgLeaveRoom();mgIdle()}window.__ibFeed=null;gdSet('medio');(%s)([[0,0],[1,1]])" % FEED_IB)
        abrir(pg, IB, {'m': 'camp', 'lv': '2', 'pl': '2'})
        ok(pg.eval("MG.g.sim().p.length===2&&MG.g.sim().lives===5"), '[ib fases] dupla no teclado: dois sorvetes e uma vida a mais') if tent == 1 else None
        res = ate_o_fim(pg, 1200, 40000)
        if res and res['l9']['win']:
            venceu = res
            break
    ok(bool(venceu) and venceu['l9']['coop'] and len(venceu['rows']) == 1 and venceu['rows'][0]['n'].endswith('+ 1'), '[ib fases] a dupla vence no mesmo teclado (WASD+Espaço e setas+Enter)', res)
    espera(pg, "ARC.ach.ib_dupla", '[ib fases] conquista da dupla')
    pg.eval("window.__ibFeed=null;gdSet('medio');mgClose()")
    fim_pg(br, pg, 'ib fases')


# ================================================================== Sorvete: controles e solo
def ib_solo(br, url):
    pg = nova(br, url, 'master', 1440, 900, False)
    t = 'ib solo 1440'
    abrir_pelo_hub(pg, IB, 'solo')
    pg.wait("MG.view==='setup'", 5)
    foto(pg, 'preparo-ib-1440')
    clica(pg, '#s38Go')
    pg.wait("MG.view==='game'&&MG.g&&MG.g.l9===%s" % J(IB), 8)
    pg.eval("MG.C.t0=Date.now()-1;MG.g.sim().e.forEach(e=>e.wait=999)")
    pg.frames(6)
    tela(pg, t, (700, 600))
    P = lambda i=0: sim(pg, "[S.p[%d].x,S.p[%d].y,S.p[%d].dir]" % (i, i, i))
    toca(pg, 'ArrowRight')
    pg.pause(350)
    ok(P() == [0, 10, 1], '[%s] um toque na seta só vira' % t, P())
    segura(pg, 450, 'ArrowRight')
    pg.pause(350)
    p = P()
    ok(p[0] >= 1 and p[1] == 10, '[%s] segurando, anda' % t, p)
    segura(pg, 1500, 'KeyA')
    pg.pause(300)
    ok(P() == [0, 10, 3], '[%s] WASD também anda' % t, P())
    segura(pg, 40, 'KeyW')
    pg.pause(250)
    toca(pg, 'Space')
    pg.pause(600)
    r = sim(pg, "[S.g[9*13],S.g[8*13],S.g[7*13],S.p[0].mk]")
    ok(r[0] == 'i' and r[1] == 'i' and r[3] >= 2, '[%s] Espaço ergue a fileira' % t, r)
    foto(pg, 'ib-sopro-1440')
    pg.key(' ', 'Space', 32, text=' ')
    pg.pause(600)
    r = sim(pg, "[S.g[9*13],S.g[8*13]]")
    ok(r == ['.', '.'], '[%s] e o segundo Espaço quebra' % t, r)
    toca(pg, 'Tab')
    ok(pg.eval("document.activeElement!==document.body"), '[%s] o Tab continua do navegador' % t)
    pg.eval("document.activeElement.blur();mgLeaveRoom();mgIdle()")
    # dupla no mesmo teclado, com teclas de verdade
    abrir(pg, IB, {'m': 'camp', 'lv': '0', 'pl': '2'})
    pg.eval("MG.g.sim().e.forEach(e=>e.wait=999)")
    segura(pg, 450, 'KeyD')
    pg.pause(300)
    a = [P(0), P(1)]
    ok(a[0][0] >= 1 and a[1] == [12, 10, 0], '[%s] WASD move só o jogador 1' % t, a)
    segura(pg, 450, 'ArrowLeft')
    pg.pause(300)
    b = [P(0), P(1)]
    ok(b[1][0] <= 11 and b[0] == a[0], '[%s] setas movem só o jogador 2' % t, b)
    pg.key('Enter', 'Enter', 13, text='\r')
    pg.pause(600)
    r = sim(pg, "[S.p[1].mk,S.p[0].mk,MG.view]")
    ok(r[0] > 0 and r[1] == 0 and r[2] == 'game', '[%s] Enter sopra o jogador 2' % t, r)
    segura(pg, 40, 'KeyW')
    pg.pause(250)
    toca(pg, 'Space')
    pg.pause(600)
    ok(sim(pg, "S.p[0].mk+S.p[0].br>0"), '[%s] Espaço sopra o jogador 1' % t)
    foto(pg, 'ib-dupla-1440')
    # derrota e nova tentativa
    pg.eval("mgStop();MG.g.sim().limit=1")
    res = ate_o_fim(pg, 600, 3000)
    ok(bool(res) and not res['rows'][0]['w'] and res['title'] == 'O tempo acabou', '[%s] o tempo encerra a fase' % t, res)
    ok(pg.eval("document.getElementById('s38Next').textContent.includes('Tentar de novo')"), '[%s] oferece tentar de novo' % t)
    pg.eval("document.getElementById('s38Next').click()")
    ok(pg.eval("MG.view==='game'&&!MG.over&&MG.room.opt.lv==='0'&&MG.g.sim().p.length===2"), '[%s] recomeça com a mesma escolha' % t)
    pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
    ok(pg.eval("!(prog38().ib&&prog38().ib.done)"), '[%s] um fim forçado não conta como fase vencida' % t)
    pg.eval("mgClose()")
    fim_pg(br, pg, t)
    # toque
    pg = nova(br, url, 'player', 390, 844, True)
    t = 'ib solo 390'
    abrir_pelo_hub(pg, IB, 'solo')
    pg.wait("MG.view==='setup'", 5)
    estouro(pg, t + ' preparo')
    foto(pg, 'preparo-ib-390')
    pg.eval("document.getElementById('s38Go').click()")
    pg.wait("MG.view==='game'&&MG.g", 8)
    pg.eval("MG.C.t0=Date.now()-1;MG.g.sim().e.forEach(e=>e.wait=999)")
    pg.frames(6)
    ok(pg.eval("!!document.getElementById('mgPad')&&!document.querySelector('.mg-rot')&&[...document.querySelectorAll('#mgPad [data-k]')].every(b=>b.querySelector('svg')&&b.getAttribute('aria-label'))"), '[%s] direcional e botão de sopro vestidos' % t)
    tela(pg, t, (340, 280))
    dedo(pg, '#mgPad [data-k="KeyD"]', 450)
    pg.pause(300)
    p = sim(pg, "[S.p[0].x,S.p[0].y]")
    ok(p[0] >= 1 and p[1] == 10, '[%s] o direcional anda' % t, p)
    dedo(pg, '#mgPad [data-k="KeyW"]', 40)
    pg.pause(250)
    dedo(pg, '#mgPad [data-k="Space"]', 60)
    pg.pause(600)
    r = sim(pg, "[S.p[0].dir,S.p[0].mk]")
    ok(r[0] == 0, '[%s] toque curto vira o sorvete' % t, r)
    dedo(pg, '#mgPad [data-k="KeyD"]', 40)
    pg.pause(250)
    dedo(pg, '#mgPad [data-k="Space"]', 60)
    pg.pause(600)
    ok(sim(pg, "S.p[0].mk>0"), '[%s] o botão grande sopra' % t)
    foto(pg, 'ib-jogo-390')
    # partida inteira no celular, pelos mesmos botões, até o resultado
    robos(pg)
    venceu = None
    for tent in range(1, 5):
        pg.eval("if(MG.open){mgLeaveRoom();mgIdle()}(%s)([[0,0]])" % FEED_IB)
        abrir(pg, IB, {'m': 'camp', 'lv': '0', 'pl': '1'})
        res = ate_o_fim(pg, 1200, 40000)
        if res and res['l9']['win']:
            venceu = res
            break
    ok(bool(venceu), '[%s] a fase 1 termina com vitória no celular' % t, res)
    pg.frames(4)
    estouro(pg, t + ' resultado')
    ok(pg.eval("(()=>{const b=document.getElementById('s38Next');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===b})()"), '[%s] o botão da próxima fase é alcançável' % t)
    foto(pg, 'ib-fim-390')
    pg.eval("window.__ibFeed=null;document.getElementById('s38Next').click()")
    ok(pg.eval("MG.view==='game'&&MG.room.opt.lv==='1'&&MG.g.sim().d.n===T3.lote9.ib.LEVELS[1].n"), '[%s] a fase 2 começa' % t)
    pg.eval("mgFull(true)")
    pg.pause(500)
    tela(pg, t + ' tela cheia', (340, 280))
    foto(pg, 'ib-cheia-390')
    pg.eval("mgFull(false);GFX60.force.reduced=true;MG.C.t0=Date.now()-1")
    pg.pause(400)
    ok(pg.eval("MG.g.sim().t>0.1"), '[%s] com movimento reduzido o jogo segue igual' % t)
    pg.eval("GFX60.force.reduced=null;mgClose()")
    fim_pg(br, pg, t)


# ================================================================== Sorvete em dupla na rede
def ib_mesa(br, url):
    for mob in (False, True):
        t = 'ib mesa %s' % ('390' if mob else '1440')
        s = par(br, url, mob, IB, {'m': 'camp', 'lv': '0'}, t)
        h, g = s.h, s.g
        for p in (h, g):
            robos(p)
            p.eval("MG.g.sim().e.forEach(e=>e.wait=999)")
        ok(h.eval("MG.g.me()===0&&MG.g.sim().p.length===2") and g.eval("MG.g.me()===1&&MG.g.sim().p.length===2"), '[%s] a mesma arena com dois sorvetes' % t)
        s.passa(300)
        ok(g.eval("MG.g.sim().g.join('')") == h.eval("MG.g.sim().g.join('')"), '[%s] a grade é a mesma' % t)
        if mob:
            tela(g, t, (340, 280))
        foto(g, t.replace(' ', '-') + '-convidada')
        # predição
        a = [g.eval("MG.g.sim().p[1].x"), h.eval("MG.g.sim().p[1].x")]
        g.eval("MG.g.key('KeyA',true);MG.g.run(54)")
        b = [g.eval("MG.g.sim().p[1].x"), h.eval("MG.g.sim().p[1].x")]
        ok(b[0] < a[0] and b[1] == a[1], '[%s] a convidada anda na hora' % t, (a, b))
        s.passa(600)
        g.eval("MG.g.key('KeyA',false)")
        s.passa(700)
        r = h.eval("[MG.g.sim().p[1].x,MG.g.sim().p[1].y,MG.g.local().reject]")
        c = g.eval("[MG.g.sim().p[1].x,MG.g.sim().p[1].y]")
        ok(r[:2] == c and r[0] < 12 and r[2] == 0, '[%s] o anfitrião aceita o caminho e os dois concordam' % t, (r, c))
        # sopro da convidada: quem resolve é o anfitrião
        g.eval("MG.g.key('KeyW',true);MG.g.run(4);MG.g.key('KeyW',false)")
        s.passa(300)
        g.eval("MG.g.key('Space',true);MG.g.run(4);MG.g.key('Space',false)")
        s.ate(h, "MG.g.sim().p[1].mk>0&&MG.g.local().bseen===1", '[%s] o sopro da convidada ergue gelo no anfitrião' % t, 6)
        s.passa(600)
        ok(g.eval("MG.g.sim().g.join('')") == h.eval("MG.g.sim().g.join('')"), '[%s] e o gelo aparece igual nos dois' % t)
        if not mob:
            antes = h.eval("MG.g.sim().g.join('')")
            forja = "(()=>{const S=MG.g.sim(),L=MG.g.local(),p=S.p[1];const m={t:'ib2i',id:MG.room.id,from:'u-p1',gid:MG.g.gid(),n:L.lastN+1,run:MG.g.st().run,tp:p.tp,x:p.x,y:p.y,tx:p.x,ty:p.y,pr:0,mv:0,dir:p.dir,bn:L.bseen,bat:{x:p.x,y:p.y,d:p.dir}};Object.assign(m,%s);mgOnMsg(m);return{x:p.x,y:p.y,tp:p.tp,rej:L.reject,b:L.bseen,g:S.g.join('')}})()"
            p0 = h.eval("(()=>{const p=MG.g.sim().p[1];return{x:p.x,y:p.y,tp:p.tp,rej:MG.g.local().reject,b:MG.g.local().bseen}})()")
            r = h.eval(forja % "{from:'u-x',bn:L.bseen+1}")
            ok(r['b'] == p0['b'] and r['g'] == antes, '[%s] sopro de quem não é a dupla é ignorado' % t)
            r = h.eval(forja % "{}")
            ok(r['g'] == antes and r['b'] == p0['b'], '[%s] sopro repetido (mesmo número) não vale de novo' % t, r['b'])
            r = h.eval(forja % "{x:6,y:5,tx:6,ty:5}")
            ok([r['x'], r['y']] == [p0['x'], p0['y']] and r['tp'] == p0['tp'] + 1 and r['rej'] == p0['rej'] + 1, '[%s] teleporte é recusado' % t, r)
            s.passa(700)
            ok(g.eval("MG.g.sim().p[1].x===%d&&MG.g.sim().p[1].y===%d&&MG.g.sim().p[1].tp===%d" % (p0['x'], p0['y'], p0['tp'] + 1)), '[%s] a convidada volta para o lugar certo' % t)
            r = h.eval(forja % "{tx:p.x,ty:p.y-1,mv:1}")
            ok([r['x'], r['y']] == [p0['x'], p0['y']] and r['tp'] == p0['tp'] + 2, '[%s] andar para dentro do gelo é recusado' % t, r)
            s.passa(700)
            r = h.eval(forja % "{x:1.5,tx:'a'}")
            ok([r['x'], r['y']] == [p0['x'], p0['y']], '[%s] casas que não são inteiras são ignoradas' % t, r)
            r = h.eval(forja % "{bn:L.bseen+1,bat:{x:0,y:0,d:1}}")
            ok(r['g'] == antes, '[%s] sopro de um lugar onde ela não está é descartado' % t)
            s.passa(300)
        # taxa de mensagens
        s.passa(200)
        s.enviadas.clear()
        t0 = time.time()
        g.eval("MG.g.key('KeyA',true)")
        while time.time() - t0 < 2:
            s.passa(60)
        g.eval("MG.g.key('KeyA',false)")
        taxa = s.enviadas.count('ib2i') / (time.time() - t0)
        ok(0 < taxa <= 18, '[%s] a convidada manda no máximo 17 mensagens por segundo' % t, round(taxa, 1))
        tam = len(json.dumps(h.eval("(()=>{let m;const o=MG.C.send;MG.C.send=(t,p)=>{if(t==='ib2s')m=p;return o(t,p)};MG.g.local().sentAt=0;MG.g.run(1);MG.C.send=o;return m})()")))
        NOTAS.append('Sorvete em dupla (%s): %.1f mensagens/s da convidada; retrato do anfitrião com %d bytes' % (t.split()[-1], taxa, tam))
        ok(tam < 3000, '[%s] o retrato é pequeno' % t, tam)
        # partida inteira: um robô em cada aparelho, pelas teclas, até o resultado nos dois
        venceu = None
        for tent in range(1, 5):
            s.fim()
            h.eval("window.__ibFeed=null")
            g.eval("window.__ibFeed=null")
            s.criar(IB, modo='pvp', opt={'m': 'camp', 'lv': '0'})
            s.comecar(IB)
            h.eval("(%s)([[0,0]])" % FEED_IB)
            g.eval("(%s)([[1,0]])" % FEED_IB)
            h.eval("MG.C.t0=Date.now()-1")
            g.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.over&&MG.over.l9", '[%s] a convidada recebe o resultado' % t, 150)
            res = h.eval("MG.over")
            if res and res['l9']['win']:
                venceu = res
                break
        ok(bool(venceu), '[%s] a dupla vence a fase pela rede' % t, res)
        if venceu:
            ok(g.eval("MG.over.l9") == venceu['l9'] and len(venceu['rows']) == 2 and all(q['w'] for q in venceu['rows']), '[%s] mesmo resultado nos dois, os dois vencedores' % t, venceu)
            frutas = [h.eval("MG.g.sim().p[0].got"), h.eval("MG.g.sim().p[1].got")]
            NOTAS.append('Sorvete cooperativo (%s): vitória na tentativa %d, %d s, frutas por jogador %s, %d passos recusados' % (t.split()[-1], tent, round(venceu['l9']['time']), frutas, h.eval("MG.g.local().reject")))
            for p in (h, g):
                espera(p, "ARC.ach.ib_dupla&&ARC.ach.ib_primeiro&&prog38().ib.done[0]===1", '[%s] conquistas e progresso nos dois' % t)
        estouro(g, t + ' resultado')
        for p in (h, g):
            p.eval("window.__ibFeed=null")
        if not mob:
            venceu = None
            for tent in range(1, 5):
                s.fim()
                s.criar(IB, modo='pvp', opt={'m': 'camp', 'lv': '0'})
                s.comecar(IB)
                h.eval("(%s)([[0,0]])" % FEED_IB)
                g.eval("(%s)([[1,0]])" % FEED_IB)
                s.atraso, s.variacao = .15, .06
                for p in (h, g):
                    p.eval("MG.C.t0=Date.now()-1")
                s.ate(g, "MG.over&&MG.over.l9", '[%s] com 150 a 210 ms de atraso a partida termina nos dois' % t, 150)
                res = h.eval("[MG.over,MG.g.local().reject,MG.g.sim().p[1].got,MG.g.sim().p[1].mk+MG.g.sim().p[1].br]")
                s.atraso, s.variacao = 0.0, 0.0
                s.passa(400)
                for p in (h, g):
                    p.eval("window.__ibFeed=null")
                if res[0] and res[0]['l9']['win']:
                    venceu = res
                    break
            ok(bool(venceu) and venceu[2] > 0, '[%s] rede lenta: a dupla vence e a convidada colhe frutas' % t, venceu or res)
            if venceu:
                ok(venceu[1] <= 6, '[%s] rede lenta: quase nenhum passo recusado' % t, venceu[1])
                NOTAS.append('Sorvete com 150-210 ms de atraso: %d passos recusados, %d frutas colhidas pela convidada, maior fileira dela %d' % (venceu[1], venceu[2], venceu[3]))
            # morte e vidas chegam à convidada; infinito sincroniza a fase seguinte
            s.fim()
            s.criar(IB, modo='pvp', opt={'m': 'inf'})
            s.comecar(IB)
            for p in (h, g):
                p.eval("MG.C.t0=Date.now()-1")
            s.ate(g, "MG.g.local().V", '[%s] retrato do Infinito' % t)
            ok(g.eval("MG.g.sim().g.join('')") == h.eval("MG.g.sim().g.join('')") and h.eval("MG.g.sim().d.n.endsWith(' 1')"), '[%s] a convidada vê a fase gerada pelo anfitrião' % t)
            v = h.eval("MG.g.sim().lives")
            h.eval("(()=>{const S=MG.g.sim();S.p[1].inv=0;T3.lote9.ib.die(S,1)})()")
            s.ate(g, "MG.g.sim().lives===%d&&!MG.g.sim().p[1].alive" % (v - 1), '[%s] a convidada vê que derreteu' % t)
            s.ate(g, "MG.g.sim().p[1].alive&&MG.g.sim().p[1].x===12", '[%s] e renasce no canto dela' % t, 8)
            h.eval("(()=>{const S=MG.g.sim();S.wave=S.waves-1;S.fr=[{x:S.p[0].x,y:S.p[0].y,k:0,got:false}]})()")
            s.ate(h, "MG.g.st().n===2&&MG.g.st().ph==='play'", '[%s] o Infinito passa para a fase 2' % t, 8)
            s.ate(g, "MG.g.st().n===2&&MG.g.st().run===1&&MG.g.sim().g.join('')===%s" % J(h.eval("MG.g.sim().g.join('')")), '[%s] a convidada recebe a grade nova' % t, 8)
            # a convidada sai
            h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
            ok(h.eval("MG.g.st().alone&&MG.g.sim().p[1].gone&&!MG.over"), '[%s] a dupla saiu: o anfitrião segue sozinho' % t)
            res = h.eval("(()=>{MG.g.sim().limit=0;mgStop();MG.g.run(600);return MG.over})()")
            ok(bool(res) and len(res['rows']) == 1 and not res['l9']['coop'], '[%s] e a partida termina só com ele' % t, res)
            s.fim()
            s.cortar = {'start'}
            s.criar(IB, modo='pvp', opt={'m': 'camp', 'lv': '0'})
            h.eval("mgStartHost()")
            s.ate(g, "MG.view==='game'&&MG.g&&MG.g.l9==='ice_breaker'&&MG.g.local().V", '[%s] sem o aviso de começo, o retrato monta a partida' % t, 8)
            s.cortar = set()
            h.eval("MG.C.t0=Date.now()-1")
            s.passa(300)
            h.eval("MG.g.local().lastIn=performance.now()-16000;MG.g.run(1)")
            ok(h.eval("MG.g.st().alone&&MG.g.st().quiet&&MG.g.sim().p[1].gone"), '[%s] 15 s sem notícias: o anfitrião segue sozinho' % t)
            s.ate(h, "!MG.g.st().alone&&MG.g.sim().p[1].alive&&!MG.g.sim().p[1].gone", '[%s] ao voltar a responder, a convidada renasce na arena' % t, 8)
            s.ate(g, "MG.g.sim().p[1].alive&&!MG.g.sim().p[1].gone", '[%s] e ela se vê de volta' % t, 8)
            s.fim()
        ok(not s.g.errors and not s.h.errors, '[%s] sem erros na mesa' % t, (s.h.errors + s.g.errors)[:4])
        fim_pg(br, s.h, t + ' anfitrião')
        fim_pg(br, s.g, t + ' convidada')


# ================================================================== outras telas
def telas(br, url):
    """deitado, celular estreito, tablet e janela baixa: nada estoura, nada sobre o jogo, tudo alcançável"""
    for w, h in [(844, 390), (360, 740), (740, 360), (768, 1024), (1024, 700)]:
        mob = min(w, h) < 800
        pg = nova(br, url, 'player', w, h, mob)
        for g, opt, minimo in [(ED, {'lv': '5'}, (200, 150)), (IB, {'m': 'camp', 'lv': '7'}, (200, 170))]:
            t = 'telas %dx%d %s' % (w, h, g.split('_')[0])
            abrir(pg, g, opt)
            pg.pause(400)
            cv = tela(pg, t, minimo)
            NOTAS.append('%s: jogo %dx%d' % (t, cv[0], cv[1]))
            if not mob and g == ED:
                contraste(pg, '.l9-bar button,.l9-bar small,.l9-bar p', t, temas=(w == 1024))
                pg.eval("prefs.theme='';T3.applyPrefs();1")
            foto(pg, 'telas-%dx%d-%s' % (w, h, g.split('_')[0]))
            pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
            pg.pause(400)
            pg.frames(4)
            estouro(pg, t + ' fim')
            ok(pg.eval("(()=>{const b=document.getElementById('mgToHub');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return x===b})()"), '[%s] o cartão de resultado é alcançável' % t)
            pg.eval("mgLeaveRoom();mgIdle()")
        if w == 360:
            for g in (ED, IB):
                abrir(pg, g)
                pg.eval("mgFull(true)")
                pg.pause(500)
                tela(pg, 'telas cheia %s' % g.split('_')[0], (300, 200))
                foto(pg, 'telas-cheia-%s' % g.split('_')[0])
                pg.eval("mgFull(false);mgLeaveRoom();mgIdle()")
        if w == 844:
            abrir(pg, ED, {'lv': '0'})
            pg.eval("MG.g.setZoom(true)")
            pg.pause(500)
            tela(pg, 'telas deitado aproximado', (300, 200))
            foto(pg, 'telas-844x390-elemental-zoom')
            pg.eval("MG.g.setZoom(false);mgLeaveRoom();mgIdle()")
        pg.eval("mgClose()")
        fim_pg(br, pg, 'telas %dx%d' % (w, h))


# ================================================================== execução
ROTEIROS = [('carga', carga), ('ed_regras', ed_regras), ('ed_fases', ed_fases), ('ed_solo', ed_solo), ('ed_mesa', ed_mesa),
            ('ib_regras', ib_regras), ('ib_fases', ib_fases), ('ib_solo', ib_solo), ('ib_mesa', ib_mesa), ('telas', telas)]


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
