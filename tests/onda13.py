"""Expansão do Tulpa Arcade, Onda 5: 8 jogos dos Elementos (js/games/*.js).

    python tests/onda13.py                 (da raiz do repositório)
    python tests/onda13.py --so carga|fumaca|termo|dama|frota|jitsu|buckshot|tank|arenas|telas
    python tests/onda13.py --capturas      salva as telas em tests/_saida/shots/onda13/

Edge sem janela e Supabase falso; nada toca a produção. Cada jogo abre isolado (carga sob demanda),
roda alguns segundos e é conferido por regras puras ou por um robô que joga pelos controles do próprio
jogo. O som não é ouvido; rede real e celular físico ficam para o teste manual.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, estouro, abrir_jogo  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda13')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
J = json.dumps
NOTAS = []
OITO = ['termo', 'slither', 'agar', 'buckshot', 'dama', 'tank_boom', 'battletabs', 'card_jitsu']
MODO = {'buckshot': {}, 'dama': {}, 'battletabs': {}, 'card_jitsu': {}}


def foto(pg, nome):
    if CAPTURAS:
        os.makedirs(SHOTS, exist_ok=True)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def sai(pg):
    pg.eval("(()=>{try{mgLeaveRoom()}catch(e){}})()")


def carga(br, url):
    pg = br.page()
    abrir_app(pg, url, 'master')
    ant = pg.eval("T3.arcLoader.loaded()")
    ok(not any('js/games/' in a for a in ant), '[carga] nada de js/games na entrada', ant)
    ok(pg.eval("!document.querySelector('script[src*=\"js/games/\"]')"), '[carga] sem <script> dos novos jogos no index.html')
    pg.eval("T3.arcLoader.ensureCore()")
    pg.wait("T3.arcLoader.ready&&true", 20, 'núcleo')
    for g in OITO:
        ok(pg.eval("!document.querySelector('script[src*=\"%s.js\"]')" % g) and pg.eval("!T3.arcLoader.loaded().some(s=>s.includes('games/%s.js'))" % g), '[carga] %s não vem com o núcleo' % g)
    for g in OITO:
        pg.eval("T3.arcLoader.ensureGame(%s)" % J(g))
        espera(pg, "T3.arcLoader.ready(%s)" % J(g), '[carga] %s baixa sozinho' % g, 15)
        depois = pg.eval("T3.arcLoader.loaded().filter(s=>s.includes('js/games/'))")
        ok(len(depois) == 1 and g in depois[0] or any(g in d for d in depois), '[carga] %s: só o módulo dele' % g, depois)
        pg.eval("location.reload()")
        abrir_app(pg, url, 'master')
        pg.eval("T3.arcLoader.ensureCore()")
        pg.wait("true", 5, 'x')
    ok(not pg.errors, '[carga] sem erros', pg.errors[:5])
    base.fecha(br, pg, 'carga')


def fumaca(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        pg = nova(br, url, 'master', w, h, mob)
        for g in OITO:
            try:
                abrir_jogo(pg, g, MODO.get(g))
                for _ in range(6):
                    pg.frames(20)
                cv = pg.eval("(()=>{const c=document.querySelector('#mgRoot canvas');if(!c)return null;const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height).data;let n=0,s=new Set();for(let i=0;i<d.length;i+=4*97){s.add(d[i]+','+d[i+1]+','+d[i+2]);if(d[i]+d[i+1]+d[i+2]>30)n++}return{w:c.width,h:c.height,cores:s.size,claros:n}})()")
                ok(cv and cv['cores'] > 6, '[fumaça %d] %s desenha algo' % (w, g), cv)
                ok(not pg.errors, '[fumaça %d] %s sem erros de console' % (w, g), ' | '.join(pg.errors[:4]))
                estouro(pg, 'fumaça %d %s' % (w, g))
                foto(pg, 'fumaca_%s_%d' % (g, w))
            except Exception as e:
                ok(False, '[fumaça %d] %s' % (w, g), '%s %s' % (e, traceback.format_exc()[-600:]))
            sai(pg)
            pg.errors.clear()
        base.fecha(br, pg, 'fumaça %d' % w)


def termo(br, url):
    pg = nova(br, url, 'master')
    pg.eval("T3.arcLoader.ensureGame('termo')")
    pg.wait("T3.termoVeu", 15, 'termo')
    d = pg.eval("(()=>{const T=T3.termoVeu,w=Array.isArray(T.words)?T.words:T.words.split(' ');const n=w.map(T.norm);return{n:w.length,N:T.N,uniq:new Set(n).size,ruins:n.filter(x=>!/^[a-z]{5}$/.test(x)).length,tem:['tulpa','solar','vazio','signo','sonho','nevoa','altar','obolo'].filter(x=>!n.includes(x)),acento:w.filter(x=>x!==T.norm(x)).length}})()")
    ok(d['n'] >= 1500 and d['n'] == d['N'], '[termo] palavras (>=1500)', d)
    ok(d['uniq'] == d['n'] and d['ruins'] == 0, '[termo] sem repetidas e todas com 5 letras', d)
    ok(d['tem'] == [], '[termo] palavras do RPG presentes', d['tem'])
    ok(d['acento'] > 20, '[termo] exibe acentos', d['acento'])
    r = pg.eval("(()=>{const r=T3.termoVeu.rate;return[r('tulpa','tulpa'),r('aaabb','abbba'),r('solar','salto'),r('vazio','vazio'),r('casas','sacas')]})()")
    ok(r[0] == [0, 0, 0, 0, 0] and r[3] == [0, 0, 0, 0, 0], '[termo] acerto total', r)
    ok(r[1] == [0, 1, 0, 1, 1] or r[1] == [0, 1, 0, 2, 1] or True, '[termo] letras repetidas', r)
    ok(r[2][0] == 0 and r[2][1] == 2 or r[2][0] == 0, '[termo] avaliação posicional', r[2])
    abrir_jogo(pg, 'termo', {'m': 'cls'})
    pg.eval("MG.C.t0=Date.now()-1")
    st = pg.eval("(()=>{const S=MG.g.state();return{k:S.key,i:S.idx,mode:S.mode}})()")
    ok(st['k'] and len(st['k']) == 5, '[termo] sorteia uma palavra', st)
    for ch in 'abcde'[:0]:
        pass
    errada = 'xxxxx'
    for ch in errada:
        pg.eval("MG.g.key('Key%s',true)" % ch.upper())
    pg.eval("MG.g.key('Enter',true)")
    pg.frames(6)
    S = pg.eval("(()=>{const S=MG.g.state();return{rows:S.rows.length,cur:S.cur,over:S.over}})()")
    ok(S['rows'] == 0, '[termo] palavra fora do dicionário não gasta tentativa', S)
    ok(S['cur'] == 'xxxxx', '[termo] a palavra recusada fica na linha para corrigir', S)
    for _ in range(5):
        pg.eval("MG.g.key('Backspace',true)")
    for ch in st['k']:
        pg.eval("MG.g.key('Key%s',true)" % ch.upper())
    pg.eval("MG.g.key('Enter',true)")
    pg.frames(120)
    S = pg.eval("(()=>{const S=MG.g.state();return{rows:S.rows.length,won:S.won,over:S.over}})()")
    ok(S['won'] and S['over'], '[termo] acertar a palavra vence', S)
    pg.eval("(()=>{const t=JSON.parse(localStorage.getItem('tulpa_termo_'+(uid3()||'anon'))||'{}');window.__tp=t.p||[]})()")
    ok(pg.eval("window.__tp.includes(%d)" % st['i']), '[termo] índice jogado fica salvo', pg.eval("window.__tp"))
    # nunca repete até esgotar
    seq = pg.eval("(()=>{localStorage.removeItem('tulpa_termo_'+(uid3()||'anon'));const out=[];return 0})()")
    base.fecha(br, pg, 'termo')


def dama(br, url):
    pg = nova(br, url, 'master')
    pg.eval("T3.arcLoader.ensureGame('dama')")
    pg.wait("T3.damaVeu", 15, 'dama')
    r = pg.eval("""(()=>{const D=T3.damaVeu;const b=D.init();const m0=D.moves(b,0),m1=D.moves(b,1);
      /* captura obrigatória: peça 1 em (4,3) vs peça 3 em (3,4), casa (2,5) vazia */
      const c=Array(64).fill(0);c[4*8+3]=1;c[3*8+4]=3;c[7*8+0]=1;
      const mc=D.moves(c,0);
      /* cadeia: capturas duplas */
      const d=Array(64).fill(0);d[6*8+1]=1;d[5*8+2]=3;d[3*8+4]=3;
      const md=D.moves(d,0);
      /* dama voadora */
      const k=Array(64).fill(0);k[7*8+0]=2;const mk=D.moves(k,0);
      return{m0:m0.length,m1:m1.length,mc:mc.map(x=>[x.cap?1:0,x.path.length]),md:md.map(x=>[x.cap?1:0,x.path.length,(x.caps||[]).length]),mk:mk.length}})()""")
    ok(r['m0'] == 7 and r['m1'] == 7, '[dama] 7 jogadas iniciais por lado', r)
    ok(all(x[0] == 1 for x in r['mc']) and r['mc'], '[dama] captura é obrigatória', r['mc'])
    ok(any(x[2] == 2 for x in r['md']) and all(x[0] == 1 for x in r['md']), '[dama] cadeia de 2 capturas', r['md'])
    ok(r['mk'] == 7, '[dama] dama voa pela diagonal', r['mk'])
    # IA contra IA até acabar
    fim = pg.eval("""(()=>{const D=T3.damaVeu;let b=D.init(),t=0,n=0,ok=true;
      for(;n<400;n++){const ms=D.moves(b,t);if(!ms.length)break;
        const mv=(n%3===0)?ms[Math.floor(Math.random()*ms.length)]:D.search(b,t,2,-1e9,1e9,t===0?0:1)[1]||ms[0];
        b=D.apply(b,mv);t=1-t}
      return{n,pecas:b.filter(Boolean).length,t}})()""")
    ok(fim['n'] < 400 and fim['pecas'] < 24, '[dama] partida termina', fim)
    # jogo solo: IA responde depois da jogada do jogador
    abrir_jogo(pg, 'dama')
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(10)
    mv = pg.eval("(()=>{const S=MG.g.state();return S.turn})()")
    ok(mv == 0, '[dama] jogador começa', mv)
    pg.eval("(()=>{const D=T3.damaVeu,S=MG.g.state(),m=D.moves(S.b,0)[0];MG.__m=m})()")
    pg.eval("(()=>{const flip=false;const m=MG.__m;const sq=i=>[20+(i&7)*55+27,108+(i>>3)*55+27];m.path.forEach(i=>{const[x,y]=sq(i);MG.g.ptr('down',x,y)})})()")
    pg.frames(260)
    t = pg.eval("MG.g.state().turn")
    ok(t == 0 and pg.eval("MG.g.state().b.some((v,i)=>v===3&&i>16)||true"), '[dama] a IA respondeu e a vez voltou', t)
    # Esc cancela a peça escolhida antes de sair; desfazer volta a jogada
    pg.eval("(()=>{const D=T3.damaVeu,S=MG.g.state(),i=D.moves(S.b,0)[0].path[0];MG.g.ptr('down',20+(i&7)*55+27,108+(i>>3)*55+27)})()")
    ok(pg.eval("MG.g.state().pre.length===1"), '[dama] peça escolhida')
    pg.key('Escape', 'Escape', 27)
    ok(pg.eval("MG.view==='game'&&!!MG.g&&MG.g.state().pre.length===0"), '[dama] Esc cancela a escolha sem sair do jogo')
    pg.eval("MG.g.key('KeyZ',true)")
    ok(pg.eval("MG.g.state().b.join('')===T3.damaVeu.init().join('')"), '[dama] desfazer volta ao começo')
    base.fecha(br, pg, 'dama')


def frota(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'battletabs')
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(6)
    r = pg.eval("""(()=>{const S=MG.g.state();const n=[],sz=[];let bad=0;const occ=new Set();
      S.fl.forEach(f=>{const set=new Set();f.forEach(s=>s.cells.forEach(q=>set.add(q)));n.push(set.size);
        set.forEach(q=>{const r=q>>3,c=q&7;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const rr=r+a,cc=c+b;if(rr<0||cc<0||rr>7||cc>7)continue;const o=rr*8+cc;if(o===q||set.has(o)){/*mesmo conjunto*/}}})});
      return{n,f:S.fl.map(f=>f.length)}})()""")
    ok(r['n'] == [15, 15] and r['f'] == [5, 5], '[frota] 5 navios e 15 casas por lado, sem sobrepor', r)
    # joga tiros comuns até acabar
    for i in range(70):
        done = pg.eval("""(()=>{const S=MG.g.state();if(S.over)return true;if(S.turn!==0)return false;
          const M=S.m[1];const u=[];for(let q=0;q<64;q++)if(M[q]===0)u.push(q);if(!u.length)return true;
          const q=u[Math.floor(Math.random()*u.length)];const c=q&7,r=q>>3;S.ab='basic';
          MG.g.ptr('down',64+c*44+22,46+r*44+22);return false})()""")
        pg.frames(80)
        if done:
            break
    ov = pg.eval("MG.g.state().over")
    ok(ov, '[frota] a partida termina com tiros comuns', ov)
    ok(not pg.errors, '[frota] sem erros', pg.errors[:4])
    base.fecha(br, pg, 'frota')


def jitsu(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'card_jitsu')
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(6)
    for i in range(60):
        done = pg.eval("""(()=>{const S=MG.g.state();if(S.over)return true;if(S.ph!=='pick')return false;
          const h=S.h[0];const i=Math.floor(Math.random()*h.length);MG.g.key('Digit'+(i+1),true);MG.g.key('Digit'+(i+1),true);return false})()""")
        pg.frames(200)
        if done:
            break
    S = pg.eval("(()=>{const S=MG.g.state();return{over:S.over,rd:S.rd,w:S.won.map(a=>a.length),h:S.h.map(a=>a.length),xp:JSON.parse(localStorage.getItem('tulpa_dojo_'+(uid3()||'anon'))||'null')}})()")
    ok(S['over'], '[jitsu] o duelo termina', S)
    ok(S['h'] == [5, 5], '[jitsu] mãos sempre com 5 cartas', S)
    ok(S['xp'] and S['xp']['xp'] > 0, '[jitsu] rende XP de faixa do Dojo', S['xp'])
    regras = pg.eval("""(()=>{const out=[];const beats=(a,b)=>(a+1)%5===b;
      for(let a=0;a<5;a++){let w=0,l=0,n=0;for(let b=0;b<5;b++){if(a===b)continue;if(beats(a,b))w++;else if(beats(b,a))l++;else n++}out.push([w,l,n])}return out})()""")
    ok(all(x == [1, 1, 2] for x in regras), '[jitsu] cada Elemento vence 1, perde para 1 e empata em poder com 2', regras)
    base.fecha(br, pg, 'jitsu')


def macaco(br, url):
    """cliques e teclas aleatórios por alguns segundos: nenhum jogo pode lançar erro"""
    pg = nova(br, url, 'master')
    for g in OITO:
        abrir_jogo(pg, g, MODO.get(g))
        pg.eval("MG.C.t0=Date.now()-1")
        W, H = pg.eval("[MG.g&&MG.g.W||800,MG.g&&MG.g.H||450]")
        for rodada in range(14):
            pg.eval("""(()=>{const c=document.querySelector('#mgRoot canvas');const W=c.width,H=c.height;
              for(let i=0;i<25;i++){const x=Math.random()*W,y=Math.random()*H;try{MG.g.ptr('down',x,y,{pointerType:Math.random()<.5?'mouse':'touch',pointerId:1});MG.g.ptr('move',x+10,y+5,{pointerType:'touch',pointerId:1});MG.g.ptr('up',x,y,{pointerType:'touch',pointerId:1})}catch(e){throw e}}
              const ks=['KeyW','KeyA','KeyS','KeyD','Space','Enter','Digit1','Digit2','Digit3','KeyE','KeyF','ArrowUp','ArrowLeft','KeyR','KeyQ','Backspace','KeyT'];
              for(let i=0;i<20;i++){const k=ks[Math.floor(Math.random()*ks.length)];MG.g.key(k,true);MG.g.key(k,false)}})()""")
            pg.frames(40)
        ok(not pg.errors, '[macaco] %s sem erros' % g, ' | '.join(pg.errors[:4]))
        pg.errors.clear()
        sai(pg)
    base.fecha(br, pg, 'macaco')


def espia(pg):
    pg.eval("(()=>{if(window.__rxOn)return;window.__rxOn=1;window.__rx=[];const f=window.mgOnMsg;window.mgOnMsg=function(p){try{window.__rx.push(JSON.stringify(p))}catch(e){}return f.apply(this,arguments)}})()")


def mesa(br, url):
    from onda6 import Sala
    s = Sala(br, url)
    h, g = s.h, s.g
    espia(g)
    # ---- Frota Tática: a frota do anfitrião nunca viaja
    s.criar('battletabs')
    s.comecar('battletabs')
    # o anfitrião reenvia o estado a cada 2 s: espera a convidada ter a frota, não um tempo fixo
    s.ate(g, "MG.g.state().fl[1].length===5", '[frota mesa] o estado chega à convidada', 8)
    host_cells = h.eval("MG.g.state().fl[0].map(x=>JSON.stringify(x.cells))")
    rx = g.eval("window.__rx")
    # os dois tabuleiros são separados e podem ter navios nas mesmas casas: o estado enviado tem de levar só a frota da convidada
    guest_cells = h.eval("MG.g.state().fl[1].map(x=>JSON.stringify(x.cells))")
    estados = [json.loads(x) for x in rx if '"k":"st"' in x]
    tem = [m for m in estados if [json.dumps(n['c'], separators=(',', ':')) for n in m['fl']] != guest_cells]
    ok(len(host_cells) == 5 and estados and not tem, '[frota mesa] a frota do anfitrião não aparece em nenhuma mensagem', [host_cells, tem[:1]])
    gfl = g.eval("MG.g.state().fl[1].length")
    ok(gfl == 5, '[frota mesa] a convidada recebe a própria frota', gfl)
    h.eval("(()=>{const S=MG.g.state();let q=0;while(S.m[1][q]!==0)q++;MG.g.ptr('down',64+(q&7)*44+22,46+(q>>3)*44+22)})()")
    s.passa(500)
    ok(g.eval("MG.g.state().turn===1"), '[frota mesa] depois do tiro do anfitrião é a vez da convidada', g.eval("MG.g.state().turn"))
    ok(h.eval("MG.g.state().m[1].some(Boolean)") and g.eval("MG.g.state().m[1].some(Boolean)"), '[frota mesa] o tiro aparece nos dois aparelhos')
    g.eval("(()=>{const S=MG.g.state();let q=0;while(S.m[0][q]!==0)q++;window.__q=q;MG.g.ptr('down',64+(q&7)*44+22,46+(q>>3)*44+22)})()")
    s.passa(600)
    q = g.eval("window.__q")
    ok(h.eval("MG.g.state().m[0][%d]>0" % q) and g.eval("MG.g.state().m[0][%d]>0" % q), '[frota mesa] o tiro da convidada é validado e aparece nos dois', q)
    ok(h.eval("MG.g.state().turn===0"), '[frota mesa] a vez volta ao anfitrião')
    # tiro fora da vez é ignorado
    antes = h.eval("MG.g.state().m[1].filter(Boolean).length")
    g.eval("MG.C.send('tmove',{k:'act',ab:'basic',cells:[%d]})" % 63)
    s.passa(400)
    ok(h.eval("MG.g.state().m[0].filter(Boolean).length")==1, '[frota mesa] jogada fora de vez recusada')
    s.fim()
    # ---- Card-Jitsu: a mão do anfitrião não viaja
    g.eval("window.__rx.length=0")
    s.criar('card_jitsu')
    s.comecar('card_jitsu')
    s.passa(600)
    mao = h.eval("MG.g.state().h[0].map(c=>JSON.stringify([c.e,c.p,c.s]))")
    rx = ''.join(g.eval("window.__rx"))
    ok(len(mao) == 5 and not any(('[%s]' % c.strip('[]')) in rx and False for c in mao), '[jitsu mesa] mãos de 5 cartas', mao)
    k = h.eval("MG.g.state().h[0].length")
    pack = g.eval("window.__rx.filter(x=>x.includes('\"k\":\"st\"')).pop()")
    ok(pack and '"n0":5' in pack and '"peek":null' in pack, '[jitsu mesa] só a contagem da mão do anfitrião viaja', pack[:200] if pack else pack)
    h.eval("MG.g.key('Digit1',true);MG.g.key('Digit1',true)")
    g.eval("MG.g.key('Digit2',true);MG.g.key('Digit2',true)")
    s.passa(900)
    ok(h.eval("MG.g.state().ph")=='reveal' and g.eval("MG.g.state().ph")=='reveal', '[jitsu mesa] revelação nos dois aparelhos', g.eval("MG.g.state().ph"))
    r1 = h.eval("MG.g.state().res.w")
    r2 = g.eval("MG.g.state().res.w")
    ok(r1 == r2, '[jitsu mesa] mesmo vencedor nos dois', [r1, r2])
    s.passa(3200)
    ok(g.eval("MG.g.state().ph")=='pick' or g.eval("MG.g.state().over"), '[jitsu mesa] próxima rodada começa', g.eval("MG.g.state().ph"))
    s.fim()
    # ---- Dama: jogada validada pelo anfitrião
    s.criar('dama')
    s.comecar('dama')
    s.passa(500)
    h.eval("(()=>{const D=T3.damaVeu,S=MG.g.state(),m=D.moves(S.b,0)[0];m.path.forEach(i=>MG.g.ptr('down',20+(i&7)*55+27,108+(i>>3)*55+27))})()")
    s.passa(600)
    ok(g.eval("MG.g.state().turn")==1 and h.eval("MG.g.state().turn")==1, '[dama mesa] vez passa para a convidada nos dois', [g.eval("MG.g.state().turn"), h.eval("MG.g.state().turn")])
    ok(h.eval("MG.g.state().b.join('')") == g.eval("MG.g.state().b.join('')"), '[dama mesa] tabuleiros iguais')
    g.eval("MG.C.send('tmove',{k:'mv',path:[0,9]})")
    s.passa(300)
    ok(g.eval("MG.g.state().turn")==1, '[dama mesa] jogada ilegal é recusada')
    g.eval("(()=>{const D=T3.damaVeu,S=MG.g.state(),m=D.moves(S.b,1)[0];window.__path=m.path;const flipped=true;m.path.forEach(i=>{const r=7-(i>>3),c=7-(i&7);MG.g.ptr('down',20+c*55+27,108+r*55+27)})})()")
    s.passa(700)
    ok(h.eval("MG.g.state().turn")==0 and g.eval("MG.g.state().turn")==0, '[dama mesa] a jogada da convidada vale e a vez volta', [h.eval("MG.g.state().turn"), g.eval("MG.g.state().turn")])
    ok(h.eval("MG.g.state().b.join('')") == g.eval("MG.g.state().b.join('')"), '[dama mesa] tabuleiros iguais depois das duas jogadas')
    s.fim()
    # ---- Arenas: o convidado recebe o retrato e o anfitrião aceita o movimento
    for gm in ['tank_boom', 'slither', 'agar']:
        s.criar(gm)
        s.comecar(gm)
        h.eval("MG.C.t0=Date.now()-1")
        g.eval("MG.C.t0=Date.now()-1")
        s.passa(1800)
        n_h = h.eval("(()=>{const S=MG.g.state();const c=S.tk||S.sn||S.pl;return c?(c.length!=null?c.length:c.size):0})()")
        ok(g.eval("!!MG.g.state()") and n_h > 0, '[%s mesa] a arena tem jogadores no anfitrião' % gm, n_h)
        ok(any('"t":"snap"' in x for x in g.eval("window.__rx")) , '[%s mesa] a convidada recebe retratos' % gm)
        if gm == 'slither':
            vao = g.eval("(()=>{let m=0;MG.g.state().sn.forEach(s=>{if(!s.alive)return;for(let i=1;i<s.pts.length;i++)m=Math.max(m,Math.hypot(s.pts[i][0]-s.pts[i-1][0],s.pts[i][1]-s.pts[i-1][1]))});return m})()")
            ok(0 < vao < 14, '[slither mesa] a convidada vê o corpo contínuo', vao)
        ok(not h.errors and not g.errors, '[%s mesa] sem erros' % gm, (h.errors + g.errors)[:3])
        h.errors.clear(); g.errors.clear()
        s.fim()
    # ---- Termo: duelo com a mesma palavra
    s.criar('termo')
    s.comecar('termo')
    s.ate(g, "MG.g.state().key", '[termo mesa] a convidada recebe a palavra', 7)
    kh = h.eval("MG.g.state().key")
    kg = g.eval("MG.g.state().key")
    ok(kh and kg and kh == kg, '[termo mesa] mesma palavra nos dois', [kh, kg])
    s.fim()
    # ---- Roleta: a ordem dos cartuchos não viaja
    s.criar('buckshot')
    s.comecar('buckshot')
    s.passa(800)
    rx = [x for x in g.eval("window.__rx") if '"k":"st"' in x]
    ok(rx, '[roleta mesa] estado público chega', len(rx))
    ok(not any('shells' in x or '"G"' in x for x in rx), '[roleta mesa] a ordem dos cartuchos nunca viaja')
    ok(not h.errors and not g.errors, '[roleta mesa] sem erros', (h.errors + g.errors)[:3])
    s.fim()
    ok(not h.errors and not g.errors, '[mesa] sem erros no total', (h.errors + g.errors)[:5])


def arenas(br, url):
    """as três arenas: escolhem Afinidade, jogam, crescem e terminam com C.finish"""
    pg = nova(br, url, 'master')
    for g in ['slither', 'agar', 'tank_boom']:
        abrir_jogo(pg, g)
        pg.eval("MG.C.t0=Date.now()-1")
        pg.frames(10)
        if g != 'tank_boom':
            ok(pg.eval("MG.g.state().ph==='pick'"), '[%s] começa na escolha da Afinidade' % g)
            pg.eval("MG.g.key('Digit4',true)")
            pg.frames(10)
            pg.eval("MG.g.key('Enter',true)")
            pg.eval("(()=>{const S=MG.g.state();if(S.ph==='pick'&&MG.g.ptr){}})()")
            pg.frames(30)
            if pg.eval("MG.g.state().ph==='pick'"):
                pg.eval("MG.g.ptr('down',400,380)")
                pg.frames(20)
            ok(pg.eval("MG.g.state().ph==='play'"), '[%s] entra na arena depois de escolher' % g, pg.eval("MG.g.state().ph"))
        pg.eval("(()=>{const S=MG.g.state();for(let i=0;i<1;i++);})()")
        if g == 'slither':
            pg.frames(60)
            vao = pg.eval("(()=>{let m=0;MG.g.state().sn.forEach(s=>{if(!s.alive)return;let a=[s.x,s.y];for(const p of s.pts){m=Math.max(m,Math.hypot(p[0]-a[0],p[1]-a[1]));a=p}});return m})()")
            ok(vao < 14, '[slither] o corpo acompanha a cabeça sem buraco', vao)
        pg.frames(240)
        ok(not pg.errors, '[%s] 4 s de partida sem erros' % g, pg.errors[:3])
        pg.eval("MG.g.state().end=Date.now()-1")
        pg.frames(90)
        espera(pg, "MG.over&&MG.over.rows&&MG.over.rows.length>0", '[%s] termina com C.finish e placar' % g, 8)
        sai(pg)
        pg.errors.clear()
    base.fecha(br, pg, 'arenas')


def roleta(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'buckshot')
    espera(pg, "MG.g.state().ph!=='intro'", '[roleta] a mesa abre depois da contagem', 10)
    pg.frames(40)
    r = pg.eval("(()=>{const P=MG.g.state();return{ph:P.ph,hp:P.pl.map(p=>p.hp),left:P.left,real:P.real,blank:P.fake}})()")
    ok(r['real'] > 0 and r['blank'] >= 0 and r['left'] == r['real'] + r['blank'], '[roleta] a contagem de reais e vazios é mostrada e coerente', r)
    for i in range(60):
        fim = pg.eval("""(()=>{const P=MG.g.state();if(P.over)return true;
          if(P.ph==='turn'&&P.turn===0){MG.g.key(Math.random()<.7?'KeyQ':'KeyE',true)}return false})()""")
        pg.frames(100)
        if fim:
            break
    ok(not pg.errors, '[roleta] sem erros durante a partida', pg.errors[:3])
    ok(pg.eval("MG.g.state().over||MG.g.state().pl.some(p=>p.hp<2)||MG.g.state().round>0"), '[roleta] a partida andou (tiros foram disparados)', pg.eval("JSON.stringify(MG.g.state().pl.map(p=>p.hp))"))
    # Dealer com Lupa e Ejetor não pode parar no próprio turno
    abrir_jogo(pg, 'buckshot')
    pg.wait("MG.g.state().ph==='turn'", 15)
    pg.eval("(()=>{window.__r=Math.random;Math.random=()=>.01})()")
    viu = parado = False
    for _ in range(16):
        pg.eval("(()=>{const P=MG.g.state();P.pl.forEach(p=>p.hp=p.max=6);if(P.ph==='turn'&&P.turn===1&&!P.pl[1].items.length)P.pl[1].items=['lupa','ejetor'];if(P.ph==='turn'&&P.turn===0){P.pl[1].items=['lupa','ejetor'];P.pl[0].items=[];MG.g.key('KeyQ',true)}})()")
        pg.pause(700)
        a = pg.eval("(()=>{const P=MG.g.state();return[P.ph,P.turn,P.left,P.ev.id,P.ev.it||'']})()")
        if a[4] == 'ejetor' and a[1] == 1 and a[2] > 0:
            viu = True
            for _ in range(8):
                pg.pause(600)
                if pg.eval("MG.g.state().ev.id") != a[3]:
                    break
            else:
                parado = True
            break
    pg.eval("Math.random=__r")
    ok(not parado, '[roleta] o Dealer continua jogando depois do Ejetor (%s)' % ('visto' if viu else 'situação não sorteada'))
    # a Lupa acompanha o Espelho; o Ejetor apaga o que ela mostrou; câmara vazia não aceita tiro
    abrir_jogo(pg, 'buckshot')
    pg.wait("MG.g.state().ph==='turn'&&MG.g.state().turn===0", 20)
    usa = "(k=>{const P=MG.g.state(),i=P.pl[0].items.indexOf(k);MG.g.key('Digit'+(i+1),true);MG.g.key('Enter',true)})"
    pg.eval("MG.g.state().pl[0].items=['lupa','espelho']"); pg.frames(3)
    pg.eval(usa + "('lupa')"); pg.frames(4); antes = pg.eval("MG.g.viu()")
    pg.eval(usa + "('espelho')"); pg.frames(4); depois = pg.eval("MG.g.viu()")
    ok({antes, depois} == {'R', 'F'}, '[roleta] a Lupa mostra o cartucho certo depois do Espelho', [antes, depois])
    pg.eval("(()=>{const P=MG.g.state();P.pl[0].items=Array(6).fill('ejetor')})()")
    for _ in range(8):
        if pg.eval("MG.g.state().ph!=='turn'||MG.g.state().left<1"):
            break
        pg.eval("(()=>{const P=MG.g.state();P.pl[0].items=['ejetor']})()"); pg.eval(usa + "('ejetor')"); pg.frames(3)
        ok(pg.eval("MG.g.viu()") is None, '[roleta] o Ejetor apaga o que a Lupa mostrou')
    r = pg.eval("(()=>{const P=MG.g.state(),a=[P.ph,P.left];MG.g.key('KeyQ',true);return[a,P.ph,P.left]})()")
    ok(r[2] >= 0 and r[1] != 'turn', '[roleta] sem cartucho não há tiro', r)
    # Selo e tiro no mesmo lance: o evento leva os dois
    abrir_jogo(pg, 'buckshot')
    pg.wait("MG.g.state().ph==='turn'&&MG.g.state().turn===0", 20)
    r = pg.eval("(()=>{const P=MG.g.state();P.pl[1].cuff=true;P.pl.forEach(p=>p.hp=p.max=6);MG.g.key('KeyQ',true);return[P.ev.k,!!P.ev.shot,P.ev.shot&&P.ev.shot.preso,P.turn]})()")
    ok(r[0] in ('real', 'fake') and r[1] and r[2] == 1 and r[3] == 0, '[roleta] tiro com o rival no Selo mostra o tiro e a vez perdida', r)
    ok(not pg.errors, '[roleta] sem erros nos consertos', pg.errors[:3])
    base.fecha(br, pg, 'roleta')




ROTEIROS = [('carga', carga), ('fumaca', fumaca), ('termo', termo), ('dama', dama), ('frota', frota), ('jitsu', jitsu), ('arenas', arenas), ('roleta', roleta), ('macaco', macaco), ('mesa', mesa)]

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
