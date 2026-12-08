"""Os oito jogos de js/games/: regras, partida solo nas duas larguras, sala com anfitrião e
convidada, segredos que não podem viajar abertos, Dojo (faixas e prêmios) e teleporte.

    python tests/onda13.py                 (da raiz do repositório)
    python tests/onda13.py --so regras|solo|sala|dojo|vila
    python tests/onda13.py --capturas      salva as telas em tests/_saida/shots/onda13/

Edge sem janela e Supabase falso; nada toca a produção.
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, fecha, estouro, Sala, FALHAS, TOTAL  # noqa: E402
from onda8 import contraste, clica, escuta  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda13')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
NOVOS = ['termo', 'slither', 'agar', 'buckshot', 'dama', 'tank_boom', 'battletabs', 'card_jitsu']
CONTRA = ['buckshot', 'dama', 'battletabs', 'card_jitsu']
ARENAS = ['slither', 'agar', 'tank_boom']
ALVOS = r"""(()=>[...document.querySelectorAll('#mgMain .j8-panel button, #mgMain .mg-pad button')].filter(e=>e.getClientRects().length)
  .map(e=>{const r=e.getBoundingClientRect();return[e.dataset.act||e.dataset.k,Math.round(r.width),Math.round(r.height)]})
  .filter(q=>q[2]<47.5||q[1]<(/^k:/.test(q[0])?27:47.5)))()"""


def foto(pg, nome):
    if CAPTURAS:
        pg.pause(250)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def abrir(pg, g, dif='medio', opt=None):
    pg.eval("(()=>{if(!MG.open)T3.mgOpen();mgLeaveRoom();mgHub()})()")
    if g in CONTRA:
        pg.eval("mgDiffPick(%r)" % g)
        pg.wait("document.querySelector('#mgMain [data-diff], #mgMain [data-gd]')||MG.view!=='hub'", 8)
        pg.eval("mgCreate(%r,false);if(MG.room)MG.room.diff=%r" % (g, dif))
    else:
        pg.eval("mgCreate(%r,false)" % g)
    pg.wait("MG.view==='setup'||(MG.view==='game'&&MG.g)||MG.view==='lobby'", 8, 'preparação de ' + g)
    if pg.eval("MG.view==='setup'"):
        if opt:
            pg.eval("Object.assign(MG.room.opt,%s)" % json.dumps(opt))
        pg.eval("document.getElementById('s38Go').click()")
    if pg.eval("MG.view==='lobby'"):
        pg.eval("mgStartHost()")
    pg.wait("MG.view==='game'&&MG.g&&MG.room.g===%r" % g, 8, 'partida de ' + g)
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(4)


# ------------------------------------------------------------------ regras puras
def regras(br, url):
    pg = nova(br, url)
    L = 'T3.j8.logic'
    r = pg.eval("(()=>{const b=T3.j8Palavras.montar();return[b.lista.length,new Set(b.lista).size,b.sorteio,b.lista.every(w=>/^[A-Z]{5}$/.test(w)),b.lista.every(w=>T3.j8Palavras.norm(b.mapa.get(w))===w)]})()")
    ok(r[0] >= 1500 and r[0] == r[1] and r[2] >= 1500 and r[3] and r[4], '[regras] termo: banco amplo, sem repetidas, com grafia', r)
    ok(pg.eval(L + ".termo.marcar('CASAL','AAAAA').join('')") == '02020', '[regras] termo: letra repetida conta uma vez')
    r = pg.eval("(()=>{localStorage.removeItem('tulpa_termo_'+uid3());const s=new Set();for(let i=0;i<300;i++)s.add(%s.termo.sortear(300));return[s.size,Math.max(...s)]})()" % L)
    ok(r == [300, 299], '[regras] termo: não repete enquanto houver inédita', r)
    r = pg.eval("""(()=>{const D=T3.j8.logic.dama,v=()=>new Array(64).fill(0),at=(r,c)=>r*8+c;
      const ini=D.lances(D.inicial(),1).length;
      let b=v();b[at(5,2)]=1;b[at(4,3)]=-1;b[at(2,3)]=-1;b[at(5,6)]=1;const cadeia=D.lances(b,1);
      b=v();b[at(3,3)]=1;b[at(4,4)]=-1;const tras=D.lances(b,1);
      b=v();b[at(1,2)]=1;D.faz(b,D.lances(b,1)[0]);const prom=b.filter(x=>x===2).length;
      b=v();b[at(7,0)]=2;const voo=D.lances(b,1).length;
      return[ini,cadeia.length,cadeia[0].caps.length,tras.length&&tras[0].caps.length,prom,voo]})()""")
    ok(r == [7, 1, 2, 1, 1, 7], '[regras] dama: abertura, cadeia obrigatória, captura para trás, promoção e voo', r)
    r = pg.eval("""(()=>{const D=T3.j8.logic.dama;let fim=0,erro=0;for(let g=0;g<3;g++){const b=D.inicial();let s=1;for(let i=0;i<200;i++){const m=D.busca(b.slice(),s,g?1:0);if(!m){fim++;break}if(!D.lances(b,s).some(q=>q.from===m.from&&q.path.join()===m.path.join())){erro++;break}D.faz(b,m);s=-s}}return[fim,erro]})()""")
    ok(r[1] == 0, '[regras] dama: a IA só faz lances válidos', r)
    r = pg.eval("""(()=>{const B=T3.j8.logic.buckshot;let ok=0,ruim=[];for(let g=0;g<40;g++){const S=B.novo([{u:'a',n:'A',c:0},{u:'b',n:'B',c:1}]);S.solo=g%2===0;let t=1000;B.fase(S,t,0);
      for(let i=0;i<900&&S.ph!=='over';i++){t+=4000;if(B.avanca(S,t))continue;if(S.ph!=='turn')continue;if(!B.jogar(S,S.turn,B.dealer(S,g%4,Math.random),t)&&!B.jogar(S,S.turn,{a:'shoot',t:'opp'},t)){ruim.push('preso');break}}
      if(S.ph==='over')ok++;if(S.p.some(p=>p.hp<0||p.items.length>8))ruim.push('limite')}
      const c=Array.from({length:200},(_,i)=>B.carga(i%3));return[ok,ruim.slice(0,3),c.every(s=>s.some(v=>v)&&s.some(v=>!v)&&s.length<=8)]})()""")
    ok(r == [40, [], True], '[regras] roleta: 40 duelos terminam e toda recarga tem real e festim', r)
    r = pg.eval("""(()=>{const F=T3.j8.logic.frota;const turnos=[];let ruim=0;for(let g=0;g<24;g++){const S=F.novo();F.posiciona(S,0,F.sorteia());F.posiciona(S,1,F.sorteia());let i=0;
      for(;i<300&&S.phase==='play';i++){const s=S.turn;if(!F.age(S,s,F.ia(S,s,g%4))){ruim++;let j=0;while(j<81&&!F.age(S,s,{a:'shot',i:j}))j++}}turnos.push(i);if(S.phase!=='over')ruim+=100}
      const inval=!F.monta([{k:'sonar',i:8,h:true}])&&!F.monta(F.sorteia().map(q=>({...q,i:0})));return[ruim,Math.max(...turnos),inval]})()""")
    ok(r[0] == 0 and r[1] < 140 and r[2], '[regras] frota: a IA termina as batalhas com ações válidas e frota inválida é recusada', r)
    r = pg.eval("""(()=>{const J=T3.j8.logic.jitsu,c=(el,v,cor=0,p=null,id=0)=>({el,v,c:cor,p,id});
      const ciclo=[J.duelo(c(0,2),c(2,12)).r,J.duelo(c(2,2),c(1,12)).r,J.duelo(c(1,2),c(0,12)).r,J.duelo(c(0,9),c(0,4)).r,J.duelo(c(1,5),c(1,5)).r];
      const v=[!!J.trio([c(0,2,0),c(1,2,0),c(2,2,0)]),!!J.trio([c(1,2,0),c(1,2,1),c(1,2,2)]),!!J.trio([c(1,2,0),c(1,3,0),c(1,4,0)]),!!J.trio([c(0,2,0),c(0,3,1),c(1,2,2)])];
      const troca=J.duelo(c(2,5),c(0,5),{mod:0,bloq:null,troca:null},{mod:-2,bloq:null,troca:0}).e[1];
      let fim=0;for(let g=0;g<40;g++){const S=J.novo();for(let i=0;i<200&&S.phase!=='over';i++){for(const s of[0,1])if(S.phase==='pick')J.escolhe(S,s,J.ia(S.hand[s],S.won[s],S.won[1-s],S.fx[s],S.fx[1-s],g%4).id);J.segue(S)}if(S.phase==='over')fim++}
      return[ciclo,v,[troca.el,troca.v],fim]})()""")
    ok(r == [[0, 0, 0, 0, -1], [True, True, False, False], [2, 3], 40], '[regras] card-jitsu: ciclo, condições de vitória, poderes e 40 duelos completos', r)
    r = pg.eval("""(()=>{const T=T3.j8.logic.tank;let ruim=0;for(let s=1;s<40;s++){const g=T.mapa(s*977),d=T.distancias(g,1,1,false);if(!T.SPAWN.every(([a,b])=>d[b*T.GW+a]>=0))ruim++;if(!g.every((v,i)=>v===g[g.length-1-i]))ruim++}return ruim})()""")
    ok(r == 0, '[regras] tanques: mapas simétricos e com todas as bases ligadas', r)
    r = pg.eval("""(()=>{const a=T3.j8.logic.agar;return[a.come({m:200,x:0,y:0},{m:50,x:10,y:0}),a.come({m:55,x:0,y:0},{m:50,x:0,y:0})]})()""")
    ok(r == [True, False], '[regras] essência: só absorve quem é bem maior', r)
    r = pg.eval("[Object.keys(ACH).length,Object.values(ACH).filter(a=>a.secret).length,Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i)]")
    ok(r == [295, 59, []], '[regras] 295 conquistas, 59 secretas, nomes sem repetir', r)
    fecha(br, pg, 'regras')


# ------------------------------------------------------------------ solo, nas duas larguras
def solo(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        for g in NOVOS:
            tag = 'solo %d %s' % (w, g)
            pg = nova(br, url, 'master', w, h, mob)
            try:
                abrir(pg, g)
                pg.pause(900)
                foto(pg, '%s-%d-inicio' % (g, w))
                if g in ARENAS:
                    pg.eval("(()=>{MG.g.key('KeyD',true);MG.g.key('Space',true);MG.g.run(900);MG.g.key('Space',false);MG.g.key('KeyW',true);MG.g.key('KeyW',false);MG.g.key('KeyE',true)})()")
                    pg.pause(900)
                    pg.eval("MG.g&&!MG.over&&MG.g.run(900)")
                    pg.pause(400)
                    foto(pg, '%s-%d-jogando' % (g, w))
                    pg.eval("MG.over||MG.g.run(20000)")
                    if not pg.eval("MG.over"):
                        pg.eval("MG.C.t0=Date.now()-1000000;MG.g.run(200)")
                    espera(pg, "MG.over", '[%s] a partida termina com placar' % tag, 10)
                elif g == 'termo':
                    for palavra in ('CASAL', 'ZZZZZ'):
                        pg.eval("[...%r].forEach(c=>MG.g.key('Key'+c,true));MG.g.key('Enter',true)" % palavra)
                        pg.pause(500)
                    r = pg.eval("[MG.g.mine().rows.length,MG.g.st().p[uid3()].rows.length]")
                    ok(r == [1, 1] or pg.eval("MG.over"), '[%s] palpite válido conta, inventado não' % tag, r)
                    pg.eval("(()=>{for(let i=0;i<5;i++)MG.g.type('<');const w=MG.g.st().word;[...w].forEach(c=>MG.g.type(c));MG.g.type('ok')})()")
                    pg.pause(900)
                    foto(pg, '%s-%d-jogando' % (g, w))
                    espera(pg, "MG.over", '[%s] acertar encerra' % tag, 10)
                elif g == 'buckshot':
                    espera(pg, "MG.g.view()&&MG.g.view().ph==='turn'&&document.querySelector('.j8-panel [data-act=\"shoot:opp\"]:not(:disabled)')", '[%s] a recarga termina e é a sua vez' % tag, 12)
                    foto(pg, '%s-%d-jogando' % (g, w))
                    clica(pg, '.j8-panel [data-act="shoot:opp"]')
                    espera(pg, "MG.g.view().spent.live+MG.g.view().spent.blank>=1", '[%s] o tiro sai' % tag, 6)
                elif g == 'dama':
                    pg.eval("(()=>{const m=T3.j8.logic.dama.lances(MG.g.view().b,1)[0];MG.g.toque(m.from);m.path.forEach(i=>MG.g.toque(i))})()")
                    espera(pg, "MG.g.view().n>=2&&MG.g.view().turn===1", '[%s] você joga e o Perseus responde' % tag, 12)
                    foto(pg, '%s-%d-jogando' % (g, w))
                elif g == 'battletabs':
                    clica(pg, '.j8-panel [data-act="rand"]')
                    foto(pg, '%s-%d-posicionando' % (g, w))
                    clica(pg, '.j8-panel [data-act="ready"]')
                    espera(pg, "MG.g.view().phase==='play'&&MG.g.view().turn===0", '[%s] batalha começa' % tag, 8)
                    pg.eval("MG.g.mira(40,'shot')")
                    espera(pg, "MG.g.view().marks[1][40]>0&&MG.g.view().turn===0&&MG.g.view().n>=4", '[%s] tiro e resposta do Perseus' % tag, 12)
                    clica(pg, '.j8-panel [data-act="m:sonar"]')
                    pg.eval("MG.g.mira(20,'sonar')")
                    espera(pg, "Object.keys(MG.g.priv().sonar).length>=9", '[%s] o sonar revela a área' % tag, 8)
                    pg.pause(1400)
                    foto(pg, '%s-%d-jogando' % (g, w))
                else:
                    espera(pg, "document.querySelectorAll('.j8-hand button:not(:disabled)').length>0", '[%s] mão de cartas pronta' % tag, 8)
                    clica(pg, '.j8-hand button:not(:disabled)')
                    espera(pg, "MG.g.view().phase==='show'", '[%s] as cartas são reveladas' % tag, 8)
                    pg.pause(600)
                    foto(pg, '%s-%d-jogando' % (g, w))
                    espera(pg, "MG.g.view().phase==='pick'||MG.g.view().phase==='over'", '[%s] a rodada seguinte começa' % tag, 8)
                if not pg.eval("MG.over"):
                    estouro(pg, tag)
                    r = pg.eval(ALVOS)
                    ok(not r, '[%s] botões com tamanho de toque' % tag, r)
                    if pg.eval("!!document.querySelector('#mgMain .j8-panel')"):
                        contraste(pg, '#mgMain .j8-panel *', tag)
                    r = pg.eval("(()=>{const c=MG.cv.getBoundingClientRect(),p=document.querySelector('#mgMain .j8-panel');const s=p&&p.getBoundingClientRect();return[Math.round(c.width),Math.round(c.height),!!s&&s.top<c.bottom-2&&s.bottom>c.top+2&&s.left<c.right-2&&s.right>c.left+2]})()")
                    ok(r[0] >= 220 and r[1] >= 150 and not r[2], '[%s] o jogo é grande e nada fica sobre ele' % tag, r)
                    pg.eval("mgLeaveRoom();mgHub()")
                else:
                    pg.pause(500)
                    foto(pg, '%s-%d-fim' % (g, w))
            except Falha as e:
                ok(False, '[%s] roteiro' % tag, str(e) + ' | ' + ' | '.join(pg.errors[:3]))
            fecha(br, pg, tag)
            print('.', end='', flush=True)
    print()


# ------------------------------------------------------------------ sala
def sala(br, url):
    for g in NOVOS:
        tag = 'sala ' + g
        s = None
        try:
            s = Sala(br, url)
            h, c = s.h, s.g
            escuta(c)
            s.criar(g, modo=True)
            s.comecar(g)
            for pg in (h, c):
                pg.eval("MG.C.t0=Date.now()-1")
            s.passa(900)
            if g in ARENAS:
                s.ate(c, "MG.g.st().%s.length>=2" % ('snakes' if g == 'slither' else 'tanks' if g == 'tank_boom' else 'players'), '[%s] a convidada recebe a arena' % tag)
                alvo = {'slither': "MG.g.st().snakes.find(q=>q.u===%s)", 'agar': "MG.g.st().players.find(q=>q.u===%s).cells[0]", 'tank_boom': "MG.g.st().tanks.find(q=>q.u===%s)"}[g]
                u = c.eval("uid3()")
                a = h.eval("(()=>{const q=%s;return[q.x,q.y,q.a||0]})()" % (alvo % json.dumps(u)))
                for k in ('KeyA', 'KeyS'):
                    c.eval("MG.g.key(%r,true)" % k)
                s.passa(1600)
                b = h.eval("(()=>{const q=%s;return[q.x,q.y,q.a||0]})()" % (alvo % json.dumps(u)))
                ok(abs(a[0] - b[0]) + abs(a[1] - b[1]) > 5, '[%s] o comando da convidada move no anfitrião' % tag, (a, b))
                foto(c, 'sala-' + g)
            elif g == 'termo':
                s.ate(c, "MG.g.view()", '[%s] retrato chega' % tag)
                s.passa(900)
                c.eval("[...'CASAL'].forEach(k=>MG.g.type(k));MG.g.type('ok')")
                s.ate(c, "MG.g.mine().rows.length===1", '[%s] a convidada recebe as próprias cores' % tag, 12)
                w = h.eval("MG.g.st().word")
                r = c.eval("__rx.filter(p=>p.t==='tm8s').some(p=>JSON.stringify(p.s).includes(%r)||p.s.answer)" % w)
                ok(not r and 'CASAL' not in json.dumps([p for p in s.cargas if p.get('t') == 'tm8a']), '[%s] palavra e palpite não viajam abertos' % tag)
                foto(c, 'sala-' + g)
            elif g == 'buckshot':
                s.ate(c, "MG.g.view()&&MG.g.view().ph==='turn'", '[%s] mesa carregada' % tag, 12)
                quem = h.eval("MG.g.st().turn")
                a, b = (h, c) if quem == 0 else (c, h)
                s.passa(1200)
                h.eval("MG.g.st().p.forEach(p=>p.items=['lupa'])")
                s.ate(a, "document.querySelector('.j8-panel [data-act=\"item:lupa\"]:not(:disabled)')", '[%s] a Lupa está disponível' % tag, 8)
                clica(a, '.j8-panel [data-act="item:lupa"]')
                s.ate(a, "/Na câmara/.test(document.querySelector('.j8-panel').textContent)", '[%s] quem usou vê o cartucho' % tag, 10)
                s.passa(600)
                ok(not b.eval("/Na câmara/.test(document.querySelector('.j8-panel').textContent)"), '[%s] o rival não vê' % tag)
                ok(not c.eval("__rx.filter(p=>p.t==='bk8s').some(p=>p.s.shells||p.s.known)"), '[%s] a ordem dos cartuchos não viaja' % tag)
                foto(c, 'sala-' + g)
                s.ate(a, "document.querySelector('.j8-panel [data-act=\"shoot:opp\"]:not(:disabled)')", '[%s] pode atirar' % tag, 8)
                clica(a, '.j8-panel [data-act="shoot:opp"]')
                s.ate(b, "MG.g.view().spent.live+MG.g.view().spent.blank>=1", '[%s] o rival vê o tiro' % tag, 8)
            elif g == 'dama':
                s.ate(c, "MG.g.view()", '[%s] tabuleiro chega' % tag)
                for pg in (h, c):
                    pg.eval("(()=>{window.__joga=()=>{const v=MG.g.view(),eu=v.u[1]===uid3()?-1:1;if(v.turn!==eu)return false;const m=T3.j8.logic.dama.lances(v.b,eu)[0];MG.g.toque(m.from);m.path.forEach(i=>MG.g.toque(i));return true}})()")
                s.passa(900)
                ok(h.eval("__joga()"), '[%s] o anfitrião joga' % tag)
                s.ate(c, "MG.g.view().turn===-1", '[%s] vez da convidada' % tag)
                c.eval("__joga()")
                s.ate(h, "MG.g.st().n===2", '[%s] o lance da convidada vale' % tag, 10)
                foto(c, 'sala-' + g)
                c.eval("document.querySelector('.j8-panel [data-act=quit]').click()")
                s.passa(200)
                c.eval("document.querySelector('.j8-panel [data-act=quit]').click()")
                s.ate(h, "MG.over", '[%s] desistir encerra para os dois' % tag, 10)
                s.ate(c, "MG.over", '[%s] a convidada vê o fim' % tag, 10)
            elif g == 'battletabs':
                s.ate(c, "MG.g.view()", '[%s] mar chega' % tag)
                s.passa(1500)
                for pg in (h, c):
                    pg.eval("MG.g.comando('rand');MG.g.comando('ready')")
                s.ate(c, "MG.g.view().phase==='play'", '[%s] as duas frotas entram' % tag, 12)
                h.eval("MG.g.mira(10,'shot')")
                s.ate(c, "MG.g.view().turn===1", '[%s] vez da convidada' % tag)
                c.eval("MG.g.mira(20,'sonar')")
                s.ate(c, "MG.g.priv()&&Object.keys(MG.g.priv().sonar).length>=9", '[%s] sonar só para quem usou' % tag, 12)
                r = c.eval("__rx.filter(p=>p.t==='bt8s').some(p=>p.s.aberto||p.s.fleet||p.s.sonar||Object.values(p.p).some(q=>q.c))")
                ok(not r and 'cells' not in json.dumps([p for p in s.cargas if p.get('t') == 'bt8a']), '[%s] frota e sonar viajam cifrados' % tag)
                foto(c, 'sala-' + g)
            else:
                s.ate(c, "MG.g.view()&&MG.g.priv()&&document.querySelectorAll('.j8-hand button:not(:disabled)').length>0", '[%s] a convidada recebe a mão' % tag, 12)
                r = c.eval("__rx.filter(p=>p.t==='cj8s').some(p=>p.s.hand||p.s.pick||(p.s.phase==='pick'&&p.s.show)||Object.values(p.p).some(q=>q.c))")
                ok(not r, '[%s] as mãos viajam cifradas' % tag)
                foto(c, 'sala-' + g)
                c.eval("document.querySelector('.j8-hand button:not(:disabled)').click()")
                s.passa(600)
                h.eval("document.querySelector('.j8-hand button:not(:disabled)').click()")
                s.ate(c, "MG.g.view().phase==='show'", '[%s] revelam juntas' % tag, 12)
                s.ate(h, "MG.g.view().round===2||MG.over", '[%s] rodada seguinte' % tag, 12)
            for pg, quem in ((h, 'anfitrião'), (c, 'convidada')):
                ok(not pg.errors, '[%s] %s sem erros de console' % (tag, quem), pg.errors[:4])
        except Exception:
            ok(False, '[%s] roteiro' % tag, traceback.format_exc()[-700:] + ' | ' + str(s and (s.h.errors[:3], s.g.errors[:3])))
        if s:
            for pg in (s.h, s.g):
                br.call('Target.closeTarget', {'targetId': pg.tid})
        print('.', end='', flush=True)
    print()


# ------------------------------------------------------------------ Dojo e prêmios
def dojo(br, url):
    pg = nova(br, url)
    pg.wait("T3.dojo", 10)
    pg.eval("localStorage.setItem('tulpa_dojo_'+uid3(),JSON.stringify({w:5,l:2}))")
    ok(pg.eval("T3.dojo.load().xp") == 500, '[dojo] vitórias antigas viram XP')
    pg.eval("T3.dojo.add(true,100)")
    espera(pg, "petLoad20()||PET.own.ht.faixaninja", '[dojo] a Faixa Verde entrega a faixa', 6)
    ok(pg.eval("!PET.own.sk.ninja"), '[dojo] o traje Ninja ainda não')
    pg.eval("T3.dojo.add(true,3200)")
    espera(pg, "PET.own.sk.ninja", '[dojo] a Faixa Preta entrega o traje', 6)
    r = pg.eval("[SHOP20.sk.items.ninja.excl,SHOP20.ht.items.faixaninja.excl,T3.dojo.BELTS[T3.dojo.beltOf(T3.dojo.load().xp)][1]]")
    ok(r[0] and r[1] and r[2] == 'Preta', '[dojo] cosméticos exclusivos', r)
    fecha(br, pg, 'dojo')


# ------------------------------------------------------------------ prédios e teleporte
def vila(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        pg = nova(br, url, 'player', w, h, mob)
        pg.eval("T3.vilaOpen()")
        pg.wait("T3.vila&&T3.vila.state()&&T3.vila.state().run", 20)
        for g in NOVOS:
            lugar = 'dojo' if g == 'card_jitsu' else 'cassino' if g in ('buckshot', 'dama', 'battletabs') else 'salao'
            tag = 'vila %d %s' % (w, g)
            pg.eval("T3.vila.teleportGame(%r)" % g)
            espera(pg, "T3.vila.state().scene===%r&&T3.vila.state().panel&&!T3.vila.state().busy&&document.querySelector('#vlPanel [data-how]')" % lugar, '[%s] teleporta para %s' % (tag, lugar), 20)
            pg.pause(500)
            estouro(pg, tag)
            foto(pg, 'teleporte-%s-%d' % (g, w))
            pg.eval("document.querySelector('#vlPanel .vl-x').click()")
        for lugar in ('salao', 'cassino', 'dojo'):
            pg.eval("T3.vila.teleport(%r)" % lugar)
            pg.wait("T3.vila.state().scene===%r&&!T3.vila.state().busy" % lugar, 20)
            pg.pause(900)
            foto(pg, 'predio-%s-%d' % (lugar, w))
        pg.eval("T3.vila.map()")
        espera(pg, "%s.every(g=>document.querySelector('#vlPanel [data-mg='+g+']'))" % json.dumps(NOVOS), '[vila %d] o mapa lista os oito' % w)
        contraste(pg, '#vlPanel *', 'vila %d mapa' % w)
        foto(pg, 'mapa-%d' % w)
        fecha(br, pg, 'vila %d' % w)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('regras', regras), ('solo', solo), ('sala', sala), ('dojo', dojo), ('vila', vila)):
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
        print(' x', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
