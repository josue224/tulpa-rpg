"""Arcade por jogo (cada um baixa só o próprio módulo), tela de carregamento, limpeza da
partida e a Vila do Perseus (andar, cenas, lojas, Dojo, mapa, presença, pausa durante jogos).

    python tests/onda12.py                 (da raiz do repositório)
    python tests/onda12.py --so carga|convite|vila|telas
    python tests/onda12.py --capturas

Edge sem janela e Supabase falso; nada toca a produção.
"""
import os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402
from onda6 import ok, espera, FALHAS, TOTAL, JOGOS, CONTRASTE_JS  # noqa: E402,F401
from onda6 import estouro, contraste  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda12')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
BAIXADOS = "performance.getEntriesByType('resource').map(e=>e.name.split('/js/')[1]).filter(Boolean).map(s=>'js/'+s.split('?')[0])"
SOB_DEMANDA = "T3.arcLoader.queue.concat(['js/60zo-arcade-meta.js','js/60zp-vila-motor.js','js/60zs-vila-guarda-roupa.js','js/60zq-vila-areas.js'])"


def foto(pg, nome):
    if CAPTURAS:
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def pagina(br, url, w=1440, h=900, mob=False, role='master', ls=None):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    abrir_app(pg, url, role, w, h, mob, ls)
    return pg


def limpa(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:4]))
    ruins = [w for w in pg.warnings if any(k in w for k in ('[T12]', '[carga]', '[vila]', '[sala]', '[OST]', '[T38]'))]
    ok(not ruins, '[%s] sem avisos do Arcade ou da Vila' % tag, ' | '.join(ruins[:4]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


# ------------------------------------------------------------------ cada jogo isolado
def carga(br, url):
    pg = pagina(br, url)
    antes = pg.eval("(%s).filter(f=>(%s).includes(f))" % (BAIXADOS, SOB_DEMANDA))
    ok(antes == [], '[carga] nada do Arcade é baixado na entrada', antes)
    pg.eval("T3.mgOpen()")
    espera(pg, "MG.open&&MG.view==='hub'", '[carga] o Arcade abre')
    nucleo = pg.eval("(%s).filter(f=>(%s).includes(f))" % (BAIXADOS, SOB_DEMANDA))
    ok(sorted(nucleo) == sorted(pg.eval('T3.arcLoader.core')), '[carga] só o núcleo é baixado', nucleo)
    ids = pg.eval("Object.keys(GAMES12).filter(k=>GAMES12[k].status!=='soon')")
    ok(sorted(ids) == sorted(JOGOS), '[carga] lista de jogos completa só com o núcleo', ids)
    ok(pg.eval("Object.keys(ACH).length") == 296, '[carga] 296 conquistas conhecidas antes dos módulos', pg.eval("Object.keys(ACH).length"))
    ok(pg.eval("!document.querySelector('#mgRoot .mg-card,#mgRoot .mg-grid')"), '[carga] não existe mais vitrine de jogos')
    limpa(br, pg, 'carga')

    for g in JOGOS:
        tag = 'jogo ' + g
        pg = pagina(br, url)
        try:
            pg.eval("T3.mgOpen()")
            pg.wait("MG.open&&MG.view==='hub'", 20)
            pg.eval("mgCreate(%r,false)" % g)
            pg.wait("MG.view==='game'||MG.view==='setup'", 20, 'preparação ou partida')
            if pg.eval("MG.view==='setup'"):
                pg.eval("document.getElementById('s38Go').click()")
            pg.wait("MG.view==='game'&&MG.g", 10, 'partida')
            pg.eval("(()=>{['Space','ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyD','KeyW','KeyJ','Digit1'].forEach(c=>{MG.g.key?.(c,true);MG.g.key?.(c,false)});MG.g.ptr?.('down',MG.W/2,MG.H/2);MG.g.ptr?.('up',MG.W/2,MG.H/2)})()")
            pg.pause(700)
            tem = pg.eval("(%s).filter(f=>(%s).includes(f))" % (BAIXADOS, SOB_DEMANDA))
            quer = pg.eval("T3.arcLoader.core.concat(T3.arcLoader.games[%r]||[])" % g)
            ok(sorted(tem) == sorted(quer), '[%s] baixa o núcleo e o próprio módulo, nada mais' % tag, tem)
            ok(pg.eval("!T3.carga.visible()||!MG.over"), '[%s] a tela de carregamento sai' % tag)
            ok(pg.eval("MGR.id===''"), '[%s] partida local não abre canal de sala' % tag)
            pg.eval("MG.C.finish({title:'Fim',rows:[{u:MG.C.me,n:'Teste',c:0,s:1,w:true}]})")
            pg.wait("MG.over", 5, 'resultado')
            cv = pg.eval("(window.__cv=MG.cv,1)")
            pg.eval("mgLeaveRoom();mgIdle()")
            ok(pg.eval("!MG.g&&!MG.raf&&!MG.cv&&__cv.width===1"), '[%s] sair descarta laço, jogo e canvas' % tag)
            if pg.eval("GAMES12[%r].modes.some(m=>m==='mesa'||m==='pvp')" % g):
                pg.eval("mgCreate(%r,true)" % g)
                pg.wait("MG.view==='lobby'&&MG.room&&MG.room.mode==='multi'", 8, 'sala')
                pg.eval("mgLeaveRoom();mgIdle()")
        except Falha as e:
            ok(False, '[%s] abre isolado' % tag, str(e) + ' | ' + ' | '.join(pg.errors[:3]))
        limpa(br, pg, tag)
        print('.', end='', flush=True)
    print()


def convite(br, url):
    pg = pagina(br, url, role='player')
    pg.wait("MG.ch", 8, 'canal de convites')
    pg.eval("mgOnMsg({t:'inv',id:'r_conv',g:'gartic',hn:'Mestre',from:'outro'})")
    espera(pg, "!!document.getElementById('mgInvOk')", '[convite] o aviso aparece sem o Arcade carregado')
    ok(pg.eval("!window.GFX60"), '[convite] o aviso não baixa nada')
    pg.eval("document.getElementById('mgInvOk').click()")
    espera(pg, "MG.open&&MG.pend==='r_conv'&&T3.arcLoader.ready('gartic')", '[convite] aceitar baixa o jogo e pede a entrada', 20)
    limpa(br, pg, 'convite')


# ------------------------------------------------------------------ Vila
def vila(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'vila %d' % w
        pg = pagina(br, url, w, h, mob, 'player')
        pg.eval("T3.vilaOpen()")
        espera(pg, "T3.vila&&T3.vila.state()&&T3.vila.state().run", '[%s] abre' % tag, 20)
        # a trilha da Vila usa o motor do núcleo (js/60zh); nenhum módulo de jogo é baixado
        jogos = pg.eval("(%s).filter(f=>(T3.arcLoader.queue.indexOf(f)>=0)&&T3.arcLoader.core.indexOf(f)<0)" % BAIXADOS)
        ok(jogos == [], '[%s] entrar na Vila não baixa nenhum jogo' % tag, jogos)
        pg.pause(900)
        foto(pg, 'praca-%d' % w)
        estouro(pg, tag)
        a = pg.eval("T3.vila.state()")
        pg.key('d', 'KeyD', 68) if False else None
        pg.call('Input.dispatchKeyEvent', {'type': 'rawKeyDown', 'key': 'a', 'code': 'KeyA', 'windowsVirtualKeyCode': 65})
        pg.pause(350)
        b = pg.eval("T3.vila.state()")
        pg.call('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': 'a', 'code': 'KeyA', 'windowsVirtualKeyCode': 65})
        ok(b['x'] < a['x'] - 30 and b['dir'] == 'left' and b['moving'], '[%s] anda com o teclado para a esquerda' % tag, (a, b))
        pg.pause(200)
        s = pg.eval("T3.vila.screen(T3.vila.state().x+140,T3.vila.state().y+10)")
        a = pg.eval("T3.vila.state()")
        (pg.tap if mob else pg.click)(s[0], s[1])
        pg.pause(900)
        b = pg.eval("T3.vila.state()")
        ok(b['x'] > a['x'] + 80, '[%s] clicar no chão faz andar até o ponto' % tag, (a['x'], b['x']))
        # caminho com obstáculo no meio (a fonte)
        ok(pg.eval("(()=>{T3.vila.walk(1100,700);return true})()"), '[%s] caminho' % tag)
        pg.pause(3200)
        b = pg.eval("T3.vila.state()")
        ok(abs(b['x'] - 1100) < 40 and abs(b['y'] - 700) < 50, '[%s] contorna a fonte e chega' % tag, b)
        # presença
        pg.eval("T3.vila.receive({t:'p',u:'amigo1',n:'Amiga',s:'vila',x:T3.vila.state().x+120,y:T3.vila.state().y,d:'down',mv:0,eq:{sk:'dourado',ht:'coroa',ac:''},say:'Oi!',sid:1})")
        pg.pause(500)
        ok(pg.eval("T3.vila.state().peers.length") == 1, '[%s] mostra o outro Perseus' % tag)
        foto(pg, 'presenca-%d' % w)
        s = pg.eval("(()=>{const q=T3.vila.state().peers[0];return T3.vila.screen(q.x,q.y-40)})()")
        (pg.tap if mob else pg.click)(s[0], s[1])
        espera(pg, "document.querySelectorAll('#vlPanel [data-p]').length===3", '[%s] clicar no outro abre visitar, convidar e trocar' % tag)
        pg.eval("document.querySelector('#vlPanel .vl-x').click()")
        # lojas
        for nome, sel in [('padaria', '[data-buy]'), ('spa', '[data-buy]'), ('boutique', '[data-t]'), ('mural', '[data-t]'), ('casa', '[data-home]')]:
            pg.eval("T3.vila.teleport(%r)" % nome)
            espera(pg, "T3.vila.state().panel&&!T3.vila.state().busy&&document.querySelector('#vlPanel %s')" % sel, '[%s] teleporte abre %s' % (tag, nome))
            pg.pause(500)
            estouro(pg, tag + ' ' + nome)
            contraste(pg, '#vlPanel *', tag + ' ' + nome)
            foto(pg, '%s-%d' % (nome, w))
            if nome == 'padaria':
                pg.eval("petLoad20();PET.bars.f=30;x30().miss={day:day30(),list:[{id:'feed',p:0,done:false,paid:false}],bonus:false,swap:false};petSave20(true)")
                c = pg.eval("PET.coins")
                pg.eval("document.querySelector('#vlPanel [data-buy=leite]').click()")
                pg.pause(500)
                ok(pg.eval("PET.coins") == c - 5 and pg.eval("PET.bars.f") > 40, '[%s] comprar comida cobra e alimenta' % tag, (c, pg.eval("PET.coins"), pg.eval("PET.bars.f")))
                ok(pg.eval("x30().miss.list.find(m=>m.id==='feed').p") == 1, '[%s] comida da Padaria conta na missão de alimentar' % tag, pg.eval("x30().miss.list"))
            if nome == 'spa':
                pg.eval("petLoad20();PET.coins+=50;petSave20(true)")
                a = pg.eval("[PET.st.baths,PET.st.sleeps]")
                pg.eval("document.querySelector('#vlPanel [data-buy=espuma]').click()")
                pg.pause(500)
                pg.eval("document.querySelector('#vlPanel [data-buy=rede]').click()")
                pg.pause(500)
                b = pg.eval("[PET.st.baths,PET.st.sleeps]")
                ok(b == [a[0] + 1, a[1] + 1], '[%s] banho e cochilo do Spa contam como no quarto' % tag, (a, b))
        pg.eval("document.querySelector('#vlPanel .vl-x').click()")
        # interiores
        for nome, n in [('salao', 40), ('cassino', 12), ('dojo', 4)]:
            pg.eval("T3.vila.teleport(%r)" % nome)
            espera(pg, "T3.vila.state().scene===%r&&!T3.vila.state().busy" % nome, '[%s] entra em %s' % (tag, nome), 20)
            pg.pause(700)
            ok(pg.eval("T3.vila.objects().length") == n, '[%s] %s tem %d pontos' % (tag, nome, n), pg.eval("T3.vila.objects().length"))
            foto(pg, '%s-%d' % (nome, w))
            ruins = pg.eval("T3.vila.objects().filter(o=>{const d=o.door;return T3.vilaKit.blockedAt({w:9999,h:9999,solids:[]},d[0],d[1])}).map(o=>o.id)")
            ok(ruins == [], '[%s] portas dentro do mapa' % tag, ruins)
        # o Arcade só pela Vila: nenhum atalho direto, e o balcão do Salão mostra salas e placar
        r = pg.eval("[!!document.querySelector('#appRail60 [data-id=arcade]'),!!document.querySelector('#appRail60 [data-id=vila]'),typeof T3.arcGo,[...document.querySelectorAll('.t26-arc,#arcBtn26')].every(b=>/Vila/.test(b.textContent))]")
        ok(r == [False, True, 'undefined', True], '[%s] o Arcade não tem mais atalho direto' % tag, r)
        pg.eval("T3.vila.teleport('salao')")
        espera(pg, "T3.vila.state().scene==='salao'&&!T3.vila.state().busy", '[%s] volta ao Salão' % tag, 20)
        pg.pause(700)
        d = pg.eval("T3.vila.objects().find(o=>o.id==='balcao').door")
        pg.eval("T3.vila.walk(%d,%d)" % (d[0], d[1]))
        espera(pg, "Math.hypot(T3.vila.state().x-%d,T3.vila.state().y-%d)<30" % (d[0], d[1]), '[%s] anda até o balcão' % tag, 20)
        pg.pause(300)
        foto(pg, 'balcao-%d' % w)
        pg.key('e', 'KeyE', 69)
        espera(pg, "!MG.open&&T3.vila.state().panel&&!!document.getElementById('vlRooms')&&!!document.getElementById('mgBoardHub')", '[%s] o balcão abre o painel, sem vitrine' % tag, 20)
        pg.eval("MG.rooms.r_balc={r:{id:'r_balc',g:'uno',hn:'Ana',players:[{u:'ana',n:'Ana',c:0}],st:'lobby',max:6},seen:Date.now()}")
        espera(pg, "!!document.querySelector('#vlRooms [data-join=\"r_balc\"]')", '[%s] a sala aberta aparece no balcão' % tag, 10)
        foto(pg, 'balcao-painel-%d' % w)
        pg.eval("delete MG.rooms.r_balc;T3.vila.ui.closePanel()")
        pg.eval("T3.vila.teleportGame('velha')")
        espera(pg, "T3.vila.state().panel&&document.querySelectorAll('#vlPanel [data-gd]').length===4", '[%s] a máquina oferece a dificuldade do jogo' % tag, 20)
        pg.eval("document.querySelector('#vlPanel [data-gd=\"dificil\"]').click()")
        ok(pg.eval("gdGet()==='dificil'&&document.querySelector('#vlPanel [data-gd=\"dificil\"]').getAttribute('aria-pressed')==='true'"), '[%s] a dificuldade escolhida fica salva e marcada' % tag)
        pg.eval("gdSet('medio');T3.vila.play('velha','ai')")
        pg.wait("MG.open&&MG.view==='diff'", 20, 'dificuldade do Perseus')
        pg.eval("document.querySelector('[data-diff]').click()")
        espera(pg, "MG.open&&(MG.view==='game'||MG.view==='setup')&&!T3.vila.state().run", '[%s] a partida abre a partir da Vila' % tag, 20)
        pg.eval("mgHub()")
        espera(pg, "!MG.open&&T3.vila.state().run&&document.querySelectorAll('#vilaRoot').length===1", '[%s] sair do jogo devolve a Vila' % tag, 20)
        pg.eval("T3.vila.teleport('salao')")
        espera(pg, "T3.vila.state().scene==='salao'&&!T3.vila.state().busy", '[%s] Salão de novo' % tag, 20)
        pg.pause(300)
        pg.eval("T3.vila.teleport('dojo')")
        espera(pg, "T3.vila.state().scene==='dojo'&&!T3.vila.state().busy", '[%s] volta ao Dojo' % tag, 20)
        pg.pause(700)
        # dojo: partida inteira
        s = pg.eval("T3.vila.screen(550,270)")
        (pg.tap if mob else pg.click)(s[0], s[1])
        espera(pg, "T3.vila.state().panel&&document.querySelector('#vlPanel [data-start]')", '[%s] clicar no Sensei leva até ele e abre o treino' % tag, 8)
        contraste(pg, '#vlPanel *', tag + ' dojo')
        pg.eval("document.querySelector('#vlPanel [data-start]').click()")
        for i in range(60):
            if not pg.eval("!!document.querySelector('#vlPanel [data-c]')"):
                break
            pg.eval("document.querySelector('#vlPanel [data-c=\"%d\"]').click()" % (i % 5))
            if i == 2:
                estouro(pg, tag + ' treino')
                contraste(pg, '#vlPanel *', tag + ' treino')
                foto(pg, 'cardjitsu-%d' % w)
        ok(pg.eval("!!document.querySelector('#vlPanel [data-again]')"), '[%s] o treino termina com vencedor' % tag)
        ok(pg.eval("(()=>{const s=JSON.parse(localStorage.getItem('tulpa_dojo_'+uid3()));return s.w+s.l})()") == 1, '[%s] o resultado conta para a faixa' % tag)
        ok(pg.eval("T3.vila.duel({el:0,v:2},{el:1,v:12})===1&&T3.vila.duel({el:0,v:2},{el:4,v:12})===-1&&T3.vila.duel({el:0,v:9},{el:2,v:4})===1"), '[%s] regra do ciclo' % tag)
        ok(pg.eval("T3.vila.trio([{el:0,col:0},{el:1,col:1},{el:2,col:2}])&&!T3.vila.trio([{el:0,col:0},{el:1,col:0},{el:2,col:0}])&&T3.vila.trio([{el:3,col:0},{el:3,col:1},{el:3,col:2}])"), '[%s] condições de vitória' % tag)
        pg.eval("document.querySelector('#vlPanel .vl-x').click()")
        # mapa
        pg.eval("T3.vila.map()")
        espera(pg, "document.querySelectorAll('#vlPanel .vl-pin').length===9&&new Set([...document.querySelectorAll('#vlPanel [data-mg]')].map(b=>b.dataset.mg)).size===38", '[%s] mapa com 9 lugares e 38 minigames' % tag)
        pg.pause(400)
        estouro(pg, tag + ' mapa')
        contraste(pg, '#vlPanel *', tag + ' mapa')
        foto(pg, 'mapa-%d' % w)
        pg.eval("document.querySelector('#vlPanel [data-mg=doom]').click()")
        espera(pg, "T3.vila.state().scene==='salao'&&T3.vila.state().panel&&document.querySelector('#vlPanel [data-how=solo]')", '[%s] mapa teleporta até o minigame' % tag, 20)
        pg.eval("document.querySelector('#vlPanel [data-how=solo]').click()")
        espera(pg, "MG.open&&(MG.view==='game'||MG.view==='setup')", '[%s] joga pelo fliperama' % tag, 20)
        pg.pause(300)
        st = pg.eval("T3.vila.state()")
        ok(not st['run'] and not st['raf'] and not st['online'], '[%s] com o jogo aberto a Vila para e sai do canal' % tag, st)
        pg.eval("mgClose()")
        espera(pg, "T3.vila.state().run&&T3.vila.state().raf", '[%s] fechar o jogo devolve a Vila' % tag)
        visual(pg, tag, w, mob)
        # casa pela Vila
        pg.eval("document.getElementById('vlHome').click()")
        espera(pg, "MG.open&&MG.view==='pet'&&!T3.vila.state().run", '[%s] Minha Casa abre o quarto' % tag)
        pg.eval("mgClose()")
        espera(pg, "T3.vila.state().run", '[%s] volta da casa' % tag)
        pg.eval("T3.vila.close()")
        ok(pg.eval("!document.getElementById('vilaRoot')&&T3.vila.state()===null&&!document.body.classList.contains('vila-on')"), '[%s] sair desmonta tudo' % tag)
        pg.eval("T3.vilaOpen()")
        espera(pg, "T3.vila.state()&&T3.vila.state().run&&document.querySelectorAll('#vilaRoot').length===1", '[%s] reabre uma vez só' % tag)
        pg.eval("T3.vila.close()")
        limpa(br, pg, tag)


def visual(pg, tag, w, mob):
    """Aparência nas quatro direções, guarda-roupa, necessidades na HUD e Perseus centralizado."""
    pg.eval("T3.vila.teleport('praca')")
    espera(pg, "T3.vila.state().scene==='vila'&&!T3.vila.state().busy", '[%s] volta à Praça' % tag, 20)
    # cada pelagem, chapéu e acessório muda o desenho nas três poses (a direita é o lado espelhado)
    r = pg.eval(r"""(()=>{const K=T3.vilaKit,falhas=[];
      const px=(pose,eq)=>{const f=K.frame(pose,eq);return f.c.getContext&&f.c.getContext('2d').getImageData(0,0,f.c.width,f.c.height).data};
      const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3])>40)n++;return n};
      const itens=[...Object.keys(SHOP20.sk.items).filter(k=>k!=='orig').map(k=>({sk:k})),...Object.keys(SHOP20.ht.items).map(k=>({sk:'orig',ht:k})),...Object.keys(SHOP20.ac.items).map(k=>({sk:'orig',ac:k}))];
      for(const pose of ['frente','costas','lado']){const base=px(pose,{sk:'orig'});
        for(const e of itens){const d=px(pose,e);if(!d||diff(base,d)<12)falhas.push(pose+' '+JSON.stringify(e))}}
      return{falhas,n:itens.length}})()""")
    ok(r['falhas'] == [] and r['n'] >= 28, '[%s] %d peças aparecem de frente, de costas e de lado' % (tag, r['n']), r['falhas'])
    # presença: só ids viajam, e a peça nova do outro é desenhada
    pg.eval("T3.vila.receive({t:'p',u:'amigo2',n:'Vestida',s:'vila',x:T3.vila.state().x-130,y:T3.vila.state().y,d:'up',mv:0,eq:{sk:'noir',ht:'coroa',ac:'cachecol',img:'data:'+'x'.repeat(5000)}})")
    q = pg.eval("T3.vila.state().peers.find(p=>p.u==='amigo2').eq")
    ok(q == {'sk': 'noir', 'ht': 'coroa', 'ac': 'cachecol'}, '[%s] a presença guarda só os ids do visual' % tag, q)
    pg.pause(300)
    foto(pg, 'visual-praca-%d' % w)
    # guarda-roupa
    pg.eval("petTx20(P=>{P.own.sk.noir=1;P.own.ht.coroa=1;P.own.ac.cachecol=1;P.eq.sk='orig';P.eq.ht='';P.eq.ac='';return true})")
    pg.eval("T3.vila.teleport('boutique')")
    espera(pg, "T3.vila.state().panel&&!T3.vila.state().busy&&document.querySelector('#vlPanel [data-t=wear]')", '[%s] Boutique oferece o Guarda-Roupa' % tag)
    pg.eval("document.querySelector('#vlPanel [data-t=wear]').click()")
    espera(pg, "document.querySelectorAll('#vlPanel [data-look]').length===4", '[%s] o Guarda-Roupa mostra os quatro lados' % tag)
    for k in ('sk|noir', 'ht|coroa', 'ac|cachecol'):
        pg.eval("document.querySelector('#vlPanel [data-w=\"%s\"]').click()" % k)
        espera(pg, "document.querySelector('#vlPanel [data-w=\"%s\"][aria-pressed=true]')" % k, '[%s] veste %s' % (tag, k))
    ok(pg.eval("JSON.stringify([PET.eq.sk,PET.eq.ht,PET.eq.ac])") == '["noir","coroa","cachecol"]', '[%s] a troca é gravada no Perseus' % tag)
    estouro(pg, tag + ' guarda-roupa')
    contraste(pg, '#vlPanel *', tag + ' guarda-roupa')
    foto(pg, 'guarda-roupa-%d' % w)
    pg.eval("document.querySelector('#vlPanel .vl-x').click()")
    # necessidades na HUD
    pg.eval("petTx20(P=>{P.bars.f=12;P.bars.h=80;P.bars.e=80;P.bars.d=80;return true})")
    espera(pg, "document.querySelector('[data-need=f].low')&&!document.getElementById('vlNeedMsg').hidden", '[%s] a HUD avisa a fome' % tag, 6)
    ok(pg.eval("document.querySelectorAll('.vl-need').length===4&&document.querySelectorAll('.vl-need.low').length===1&&/fome/.test(document.getElementById('vlNeedMsg').textContent)"), '[%s] só a necessidade baixa é marcada' % tag)
    estouro(pg, tag + ' HUD')
    contraste(pg, '#vilaRoot .vl-needs *', tag + ' HUD')
    foto(pg, 'necessidades-%d' % w)
    pg.eval("T3.vila.map()")
    espera(pg, "document.querySelector('#vlPanel .vl-pin.need[data-to=padaria]')&&document.querySelector('#vlPanel .vl-tiles button.need[data-to=padaria]')", '[%s] o mapa marca onde resolver' % tag)
    contraste(pg, '#vlPanel .vl-tiles *', tag + ' serviços')
    foto(pg, 'mapa-necessidades-%d' % w)
    pg.eval("document.querySelector('#vlPanel .vl-x').click()")
    pg.eval("document.getElementById('vlNeedMsg').click()")
    espera(pg, "T3.vila.state().panel&&!T3.vila.state().busy&&document.querySelector('#vlPanel [data-buy=leite]')", '[%s] o aviso leva à Padaria' % tag)
    pg.eval("document.querySelector('#vlPanel .vl-x').click()")
    # a janela do Perseus mostra só as abas do lugar e devolve a Vila
    pg.eval("T3.vila.teleport('boutique')")
    espera(pg, "T3.vila.state().panel&&!T3.vila.state().busy&&document.querySelector('#vlPanel [data-t=shop]')", '[%s] Boutique' % tag)
    pg.eval("document.querySelector('#vlPanel [data-t=shop]').click()")
    espera(pg, "MG.open&&MG.view==='pet'&&document.getElementById('ptVila')", '[%s] a loja abre por cima da Vila' % tag, 20)
    abas = pg.eval("[...document.querySelectorAll('#mgMain [data-ptab]')].filter(b=>!b.hidden&&b.getClientRects().length).map(b=>b.dataset.ptab).sort().join()")
    ok(abas == 'cos,deco,gacha,shop', '[%s] na Boutique só as abas dela' % tag, abas)
    ok(pg.eval("/Boutique/.test(document.getElementById('mgTitle').textContent)"), '[%s] título do lugar' % tag)
    estouro(pg, tag + ' loja na boutique')
    foto(pg, 'janela-boutique-%d' % w)
    pg.eval("document.getElementById('mgBack').click()")
    espera(pg, "!MG.open&&T3.vila.state().run", '[%s] voltar devolve a Vila' % tag)
    r = pg.eval("[!!document.querySelector('#appRail60 [data-id=perseus]'),!!document.getElementById('petBtn26'),!!document.getElementById('ptOpenBtn')]")
    ok(r == [False, False, False], '[%s] não há mais entrada do Perseus fora da Vila' % tag, r)


def telas(br, url):
    for ae in ('cyberpunk', 'frutigeraero', 'darkacademia', 'webcore'):
        pg = pagina(br, url, 390, 844, True, 'player')
        pg.eval("(()=>{try{prefs.aesthetic=%r;T3.applyAesthetic&&T3.applyAesthetic()}catch(e){}document.body.dataset.aesthetic=%r})()" % (ae, ae))
        pg.eval("T3.vilaOpen()")
        pg.wait("T3.vila&&T3.vila.state()&&T3.vila.state().run", 20)
        contraste(pg, '#vilaRoot .vl-top *', ae + ' topo')
        pg.eval("T3.vila.teleport('padaria')")
        pg.wait("T3.vila.state().panel", 8)
        pg.pause(500)
        contraste(pg, '#vlPanel *', ae + ' loja')
        estouro(pg, ae)
        foto(pg, 'estetica-' + ae)
        limpa(br, pg, ae)
    for w, h in ((844, 390), (360, 640), (1024, 768)):
        pg = pagina(br, url, w, h, w < 900, 'player')
        pg.eval("T3.vilaOpen()")
        pg.wait("T3.vila&&T3.vila.state()&&T3.vila.state().run", 20)
        pg.pause(600)
        estouro(pg, 'tela %d' % w)
        foto(pg, 'tela-%d' % w)
        pg.eval("T3.vila.map()")
        pg.wait("document.querySelector('#vlPanel .vl-pin')", 15)
        estouro(pg, 'mapa %d' % w)
        foto(pg, 'tela-mapa-%d' % w)
        limpa(br, pg, 'tela %d' % w)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('carga', carga), ('convite', convite), ('vila', vila), ('telas', telas)):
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
