"""Fase 3 · Evolução Extraordinária: jogos novos, melhorias do Arcade e o que veio depois.

    python tests/onda20_extraordinario.py            (da raiz do repositório)
    python tests/onda20_extraordinario.py --so arcade|sinal|arena|vinteum|ritmo|modos|memoria|mecanicas|mapa3|vila3|qualidade|lacunas
    python tests/onda20_extraordinario.py --capturas  telas em tests/_saida/shots/onda20/

Edge sem janela e Supabase falso; nada toca a produção. O som não é ouvido.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, espera, nova, estouro, abrir_jogo  # noqa: E402
from tulpa_cdp import SAIDA, Server, Browser  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda20')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
J = json.dumps
NOVOS = ['sinal', 'arena', 'vinteum', 'ritmo']
TELAS = [(1366, 768, False), (768, 1024, True), (390, 844, True)]


def foto(pg, nome):
    if CAPTURAS:
        os.makedirs(SHOTS, exist_ok=True)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def sai(pg):
    pg.eval("(()=>{try{mgLeaveRoom()}catch(e){}})()")


def roda(pg, ms=900):
    pg.pause(ms)


def desenha(pg, tag):
    d = pg.eval("""(()=>{const c=document.getElementById('mgCv');if(!c)return null;const t=document.createElement('canvas');t.width=64;t.height=64;
      const x=t.getContext('2d');x.drawImage(c,0,0,64,64);const p=x.getImageData(0,0,64,64).data,s=new Set();for(let i=0;i<p.length;i+=16)s.add((p[i]>>4)+','+(p[i+1]>>4)+','+(p[i+2]>>4));
      const r=c.getBoundingClientRect();return{cores:s.size,w:Math.round(r.width),h:Math.round(r.height)}})()""")
    ok(d and d['cores'] > 5 and d['w'] > 200, '[%s] desenha na tela' % tag, d)


def cv(pg, x, y):
    """toca no canvas em coordenadas lógicas do jogo"""
    pg.eval("MG.g.ptr('down',%s,%s,{pointerId:1})" % (x, y))
    pg.eval("MG.g.ptr('up',%s,%s,{pointerId:1})" % (x, y))


# ------------------------------------------------------------------ registro, carga e telas
def arcade(br, url):
    pg = nova(br, url, 'master')
    meta = pg.eval("T3.ost&&Object.keys(GAMES12).filter(k=>GAMES12[k].status!=='soon').length")
    ok(meta == 44, '[arcade] 44 jogos', meta)
    for g in NOVOS:
        ok(pg.eval("!!ACH && T3.arcLoader.ready(%s)" % J(g)), '[arcade] %s carregado' % g)
        ok(pg.eval("!document.querySelector('script[src*=\"games/%s.js\"][data-boot]')" % g), '[arcade] %s fora do boot' % g)
        d = pg.eval("(()=>{const t=T3.tuto;return{t:!!t,desc:GAMES12[%s].desc,rule:GAMES12[%s].rule,keys:GAMES12[%s].keys}})()" % (J(g), J(g), J(g)))
        ok(d['t'] and d['desc'] and d['rule'] and d['keys'], '[arcade] %s tem texto de tutorial' % g, d)
    for w, h, mob in TELAS:
        pg.viewport(w, h, mob)
        for g in NOVOS:
            abrir_jogo(pg, g)
            roda(pg, 500)
            tag = 'arcade %dx%d %s' % (w, h, g)
            desenha(pg, tag)
            estouro(pg, tag)
            foto(pg, '%s-%d' % (g, w))
            sai(pg)
            ok(pg.eval("!MG.g"), '[%s] saiu limpo' % tag)
    base.fecha(br, pg, 'arcade')


# ------------------------------------------------------------------ cada jogo
def sinal(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'sinal')
    roda(pg, 400)
    pg.eval("MG.g.key('Digit1',true)")
    ok(pg.eval("MG.g.state().tool==='cam'"), '[sinal] liga a câmera pela tecla')
    pg.eval("MG.g.key('KeyQ',true)")
    ok(pg.eval("MG.g.state().tool===null"), '[sinal] desliga tudo')
    pg.eval("(()=>{const s=MG.g.state();s.view=s.room;s.tool='emf';s.move=99;s.obs=1.59;s.ent='eco'})()")
    roda(pg, 300)
    ok(pg.eval("!!MG.g.state().found.emf"), '[sinal] indício anotado no cômodo certo', pg.eval("JSON.stringify(MG.g.state().found)"))
    st = pg.eval("MG.g.getState()")
    ok(st and st['ent'] == 'eco', '[sinal] getState', st)
    pg.eval("(()=>{const s=MG.g.state();s.round=3;MG.g.restoreState(%s)})()" % J(st))
    ok(pg.eval("MG.g.state().round===%d&&MG.g.state().ent==='eco'" % st['round']), '[sinal] restoreState')
    pg.eval("(()=>{MG.g.key('Enter',true);MG.g.key('Digit1',true);MG.g.key('Enter',true)})()")
    ok(pg.eval("MG.g.state().round===%d" % (st['round'] + 1)), '[sinal] carimbo certo avança o caso', pg.eval("MG.g.state().round"))
    # a porta continua ao alcance do dedo com o dossiê aberto; Esc fecha só o dossiê
    pg.eval("(()=>{const s=MG.g.state();s.dossier=true;s.door=false;s.bat=80})()"); pg.frames(3)
    pg.eval("(()=>{for(let y=0;y<MG.H;y+=12)for(let x=0;x<MG.W;x+=24)if(!MG.g.state().door&&y>MG.H*.5){const a=JSON.stringify(MG.g.state().risc),e=MG.g.state().sel,d=MG.g.state().dossier;MG.g.ptr('down',x,y);MG.g.ptr('up',x,y);const s=MG.g.state();if(!s.door){s.risc=JSON.parse(a);s.sel=null;s.dossier=true}}})()")
    ok(pg.eval("MG.g.state().door"), '[sinal] a porta fecha pelo toque com o dossiê aberto')
    pg.eval("MG.g.state().dossier=true"); pg.key('Escape', 'Escape', 27)
    ok(pg.eval("MG.view==='game'&&!!MG.g&&!MG.g.state().dossier"), '[sinal] Esc fecha o dossiê sem sair do jogo')
    pg.eval("(()=>{const s=MG.g.state();s.door=false;s.sel=null;s.round=Math.min(s.round,5);s.over=false})()")
    # três erros encerram
    for _ in range(3):
        pg.eval("(()=>{const s=MG.g.state();if(s.over)return;s.dossier=true;s.sel=s.ent==='eco'?'som':'eco';MG.g.key('Enter',true)})()")
    espera(pg, "MG.over", '[sinal] derrota termina a partida', 6)
    sai(pg)
    base.fecha(br, pg, 'sinal')


def arena(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'arena')
    pg.eval("MG.g.key('KeyD',true)")
    x0 = pg.eval("MG.g.state().px")
    roda(pg, 700)
    pg.eval("MG.g.key('KeyD',false)")
    ok(pg.eval("MG.g.state().px") > x0 + 20, '[arena] anda com o teclado')
    # no canto, ninguém nasce em cima de quem joga
    r = pg.eval("(async()=>{const S=MG.g.state(),p=[];S.max=S.hp=1e9;const ids=new Set();for(let i=0;i<140;i++){S.px=20;S.py=20;S.inv=9;S.spawn=0;S.t=Math.max(S.t,46);S.en.forEach(e=>{if(!ids.has(e.id)){ids.add(e.id);p.push(Math.hypot(e.x-20,e.y-20))}});S.en.length=0;if(S.choose)MG.g.key('Digit1',true);await new Promise(r=>requestAnimationFrame(r))}S.hp=S.max=100;S.t=5;S.xp=0;return[p.length,Math.min(...p)]})()")
    ok(r[0] > 40 and r[1] > 200, '[arena] inimigo não nasce em cima do jogador no canto', r)
    pg.eval("MG.g.state().xp=99")
    espera(pg, "MG.g.state().choose&&MG.g.state().choose.length===3", '[arena] três cartas ao subir de nível', 4)
    foto(pg, 'arena-cartas')
    t = pg.eval("MG.g.state().t")
    roda(pg, 300)
    ok(pg.eval("MG.g.state().t") == t, '[arena] o tempo para enquanto escolhe')
    pg.eval("MG.g.key('Digit1',true)")
    ok(pg.eval("!MG.g.state().choose"), '[arena] carta escolhida')
    pg.eval("(()=>{const s=MG.g.state();s.choose=null;s.xp=0;s.need=1e9;s.pow={nat:3,fe:2,ine:3,ilu:2,ver:2};s.boss=.01;s.hp=s.max=1e6})()")
    roda(pg, 1500)
    ok(pg.eval("MG.g.state().en.some(e=>e.kind==='chefe')||MG.g.state().bosses>0"), '[arena] chefe aparece')
    st = pg.eval("MG.g.getState()")
    ok(st and st['pow']['nat'] >= 3 and len(json.dumps(st)) < 90000, '[arena] getState enxuto', st and len(json.dumps(st)))
    ok(pg.eval("MG.g.restoreState(%s)" % J(st)), '[arena] restoreState')
    pg.eval("(()=>{const s=MG.g.state();s.choose=null;s.xp=0;s.need=1e9;s.hp=1;s.inv=0;s.shield=0;s.pow={};s.en.push({id:9999,kind:'sombra',x:s.px,y:s.py,r:11,hp:1e9,max:1e9,v:0,d:50,c:'#000',psn:0,psnT:0,hit:0,fire:9})})()")
    espera(pg, "MG.over", '[arena] derrota termina a partida', 6)
    sai(pg)
    base.fecha(br, pg, 'arena')


def vinteum(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'vinteum')
    espera(pg, "MG.g.state().ph==='play'", '[21] rodada começa', 6)
    # joga a partida inteira: para sempre; o Perseus e o relógio fazem o resto
    fim = time.time() + 70
    while time.time() < fim and not pg.eval("!!MG.over"):
        pg.eval("(()=>{const p=MG.g.state();if(p.ph==='play'&&p.turn===0)MG.g.key('KeyS',true)})()")
        pg.pause(250)
    ok(pg.eval("!!MG.over"), '[21] a partida termina', pg.eval("JSON.stringify(MG.g.state())"))
    sai(pg)
    abrir_jogo(pg, 'vinteum')
    espera(pg, "MG.g.state().ph==='play'", '[21] nova partida', 6)
    st = pg.eval("MG.g.getState()")
    ok(st and len(st['P']['up']) == 2 and len(st['G']['hid']) == 2, '[21] getState solo')
    ok(pg.eval("MG.g.restoreState(%s)" % J(st)), '[21] restoreState')
    ok(pg.eval("T3.casaPvp&&BETG30.includes('vinteum')"), '[21] aceito na Casa PvP')
    sai(pg)
    base.fecha(br, pg, '21')


def ritmo(br, url):
    pg = nova(br, url, 'master')
    abrir_jogo(pg, 'ritmo', {'m': 'valsa'})
    ok(pg.eval("MG.room.opt.m==='valsa'"), '[ritmo] música escolhida')
    # robô: bate cada nota na hora
    pg.eval("""(()=>{const ch=T3.ritmoChart('valsa');window.__bot=setInterval(()=>{const g=MG.g;if(!g||!g.state)return;const s=g.state();
      ch.notes.forEach((n,i)=>{if(!s.judged[i]&&Math.abs(n.t-s.t)<.05)g.key(['KeyD','KeyF','KeyJ','KeyK'][n.lane],true)})},12)})()""")
    pg.pause(9000)
    s = pg.eval("(()=>{const s=MG.g.state();return{p:s.perf,g:s.good,m:s.miss,score:s.score}})()")
    ok(s['p'] + s['g'] > 8 and s['m'] <= (s['p'] + s['g']) / 3, '[ritmo] notas acertadas pelo teclado', s)
    st = pg.eval("MG.g.getState()")
    ok(st and st['score'] == pg.eval("MG.g.state().score") or st['score'] > 0, '[ritmo] getState')
    ok(pg.eval("MG.g.restoreState(%s)" % J(st)), '[ritmo] restoreState')
    foto(pg, 'ritmo-jogando')
    pg.eval("(()=>{clearInterval(window.__bot);MG.g.state().t=999})()")
    espera(pg, "MG.over", '[ritmo] música termina com nota', 6)
    sai(pg)
    base.fecha(br, pg, 'ritmo')


# ------------------------------------------------------------------ modos da Fase 1 e medalhas
def modos(br, url):
    pg = nova(br, url, 'master')
    for g, opt, cond in [('buckshot', {'fm': 'inf'}, 'inf'), ('card_jitsu', {'fm': 'mestre'}, 'mestre'), ('tank_boom', {'fm': 'ondas'}, 'ondas'),
                         ('termo', {'m': 'tema'}, 'tema'), ('termo', {'m': 'dia'}, 'dia'), ('dama', {}, ''), ('battletabs', {}, ''), ('slither', {}, ''), ('agar', {}, '')]:
        tag = 'modos %s %s' % (g, cond)
        try:
            abrir_jogo(pg, g, opt)
            roda(pg, 900)
            desenha(pg, tag)
            foto(pg, ('%s-%s' % (g, cond)).strip('-'))
            if cond:
                ok(cond in pg.eval("JSON.stringify(MG.room.opt)"), '[%s] formato aplicado' % tag, pg.eval("JSON.stringify(MG.room.opt)"))
        except Exception as e:
            ok(False, '[%s] roteiro interrompido' % tag, e)
        sai(pg)
    pg.eval("T3.medalhas.open('hoje')")
    n = pg.eval("T3.medalhas.goals(new Date()).length")
    ok(n == 3, '[medalhas] três metas por dia', n)
    ok(pg.eval("JSON.stringify(T3.medalhas.goals('2026-12-10'))===JSON.stringify(T3.medalhas.goals('2026-12-10'))"), '[medalhas] metas fixas pela data')
    ok(pg.eval("!!document.querySelector('[role=dialog]')"), '[medalhas] diálogo aberto')
    foto(pg, 'medalhas')
    for w, h, mob in TELAS:
        pg.viewport(w, h, mob)
        pg.frames(2)
        estouro(pg, 'medalhas %d' % w)
    pg.eval("T3.medalhas.close()")
    base.fecha(br, pg, 'modos')


# ------------------------------------------------------------------ Guarda-Memória
def memoria(br, url):
    pg = nova(br, url, 'player')
    pg.eval("T3.vilaOpen()")
    espera(pg, "T3.gm&&T3.vila", '[memória] Vila e Guarda-Memória', 20)
    abrir_jogo(pg, 'arena')
    pg.eval("(()=>{const s=MG.g.state();s.lv=7;s.pow={fe:4};s.score=1234})()")
    snap = pg.eval("T3.gm.save('manual')")
    ok(snap and snap['mg'] and snap['mg'].get('st', {}).get('lv') == 7, '[memória] guarda o estado da Arena', snap and snap.get('mg'))
    sai(pg)
    pg.eval("T3.gm.restore(%s)" % J(snap))
    espera(pg, "MG.view==='setup'||MG.view==='game'", '[memória] volta ao jogo', 15)
    if pg.eval("MG.view==='setup'"):
        pg.eval("document.getElementById('s38Go').click()")
    espera(pg, "MG.view==='game'&&MG.g&&MG.g.state().lv===7&&MG.g.state().pow.fe===4", '[memória] Arena restaurada', 10)
    sai(pg)
    base.fecha(br, pg, 'memória')


# ------------------------------------------------------------------ fase 3: relógios, fitas, ficha, preparo, drama
def mecanicas(br, url):
    import onda19_expediente as ex
    gm, pl = ex.par(br, url)
    gm.pause(1500)
    ok(gm.eval("!!T3.relogios.add({t:'A Entidade descobre',n:6})&&!!T3.relogios.add({t:'Segredo do porao',n:4,oculto:true})"), '[relogio] criar visível e oculto')
    ok(gm.eval("M6.state.relogios.length===1&&!JSON.stringify(M6.state).includes('Segredo do porao')"), '[relogio] o oculto não entra no estado da mesa')
    gm.wait("document.querySelectorAll('.mc-clk').length===2", 5, 'dois relógios')
    gm.eval("document.querySelector('.mc-clk:not(.oculto) [data-clk-go]').click()")
    ok(gm.eval("M6.state.relogios[0].v===1"), '[relogio] clique avança')
    gm.eval("document.querySelector('.mc-clk:not(.oculto) [data-clk-go]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))")
    ok(gm.eval("M6.state.relogios[0].v===0"), '[relogio] botão direito volta')
    gm.eval("for(let i=0;i<6;i++)T3.relogios.step(M6.state.relogios[0].id,1)")
    ok(gm.eval("!!document.querySelector('.mc-clk.cheio')"), '[relogio] completo marcado')
    gm.eval("flushState6()")
    gm.pause(500)
    ex.leva(gm, pl)
    pl.wait("document.querySelectorAll('.mc-clk').length===1", 8, 'relógio na jogadora')
    ok(pl.eval("!document.querySelector('.mc-stage [data-mc=novo],.mc-stage button[data-clk-go]')"), '[relogio] jogadora só lê')
    ok(pl.eval("T3.relogios.add({t:'x'})") is None, '[relogio] jogadora não cria')
    foto(gm, 'relogios')
    # fita K7
    gm.eval("T3.fita.save({num:'7',title:'Zeladora',text:'Ouvi o *choro* no porao.',url:'http://nao.seguro/x.mp3'})")
    gm.pause(300)
    ok(gm.eval("(async()=>(await T3.fita.list()).length===1&&(await T3.fita.list())[0].url==='')()"), '[fita] guardada e link sem https recusado')
    gm.eval("__fake.outbox.length=0")
    gm.eval("T3.fita.play({num:'7',title:'Zeladora <i>',text:'Ouvi o *choro* no porao.'})")
    ok(gm.eval("!!document.querySelector('.mc-k7 [data-k7=stop]')&&!document.querySelector('.mc-k7 header i')"), '[fita] toca no Mestre e escapa o texto')
    ex.leva(gm, pl)
    pl.wait("document.querySelector('.mc-k7')", 6, 'fita na jogadora')
    pl.wait("document.querySelector('.mc-sub mark')", 8, 'palavra destacada')
    ok(pl.eval("!document.querySelector('.mc-k7 [data-k7=stop]')"), '[fita] jogadora só fecha a própria')
    foto(pl, 'fita')
    gm.eval("document.querySelector('.mc-k7 [data-k7=stop]').click()")
    ex.leva(gm, pl)
    pl.wait("!document.querySelector('.mc-k7')", 6, 'fita parada')
    ok(gm.eval("!document.querySelector('.mc-k7')"), '[fita] parar encerra para todos')
    # ficha da jogadora
    cid = pl.eval("chars3().find(c=>c.ownerId===uid3()).id")
    pl.eval("loadCharacter('%s')" % cid)
    pl.wait("viewKey().startsWith('sheet')&&document.getElementById('mcLacos')", 10, 'ficha com laços')
    pl.eval("document.querySelector('[data-tab=records]').click()")
    pl.eval("T3.lacos.add('objetivos','Achar o irmão');T3.lacos.add('vinculos','Dona Cida <b>')")
    ok(pl.eval("data.objetivos.length===1&&data.vinculos.length===1&&!document.querySelector('#mcLacos li b b')"), '[ficha] objetivo e vínculo salvos e escapados')
    pl.pause(900)  # o histórico da ficha junta mudanças feitas em menos de 0,7 s
    pl.eval("document.querySelector('#mcLacos [data-pip=conf][data-v=\"3\"]').click()")
    ok(pl.eval("data.vinculos[0].conf===3"), '[ficha] confiança marcada')
    pl.eval("document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))")
    ok(pl.eval("data.vinculos[0].conf===0"), '[ficha] Ctrl+Z desfaz', pl.eval('JSON.stringify(data.vinculos)'))
    pl.eval("document.dispatchEvent(new KeyboardEvent('keydown',{key:'y',ctrlKey:true,bubbles:true}))")
    ok(pl.eval("data.vinculos[0].conf===3"), '[ficha] Ctrl+Y refaz')
    pl.eval("document.querySelector('#mcLacos [data-sug]').click()")
    ok(pl.eval("data.cicatrizes.length===1&&!!data.cicatrizes[0].d"), '[ficha] cicatriz sugerida')
    foto(pl, 'ficha-lacos')
    # preparo de item
    pl.eval("E.autoPlace(data,{id:'it_prep',name:'Lanterna de bolso',kind:'item',peso:'Bolso',qty:1});save()")
    pl.pause(300)
    ok(pl.eval("T3.preparo.apply('it_prep','uv')&&T3.preparo.apply('it_prep','amuleto')"), '[preparo] dois preparos')
    ok(pl.eval("T3.preparo.apply('it_prep','afiada')===false"), '[preparo] o terceiro é recusado')
    ok(pl.eval("E.ensureInv(data).items.find(i=>i.id==='it_prep').prep.length===2&&data.prepLog.length===2"), '[preparo] marca e registro gravados')
    pl.eval("document.querySelector('[data-tab=inventory]')?.click()")
    ok(pl.eval("!!document.querySelector('#invBody .mc-prepbtn')&&!!document.querySelector('#invBody .mc-tags')"), '[preparo] botão e etiqueta no inventário')
    pl.eval("document.querySelector('#invBody .mc-prepbtn').click()")
    ok(pl.eval("document.querySelectorAll('.mc-prep').length===5"), '[preparo] cinco opções na janela')
    pl.eval("closeModal()")
    # efeito dramático
    for nome, v, cls in (('20', 20, 'bom'), ('1', 1, 'ruim')):
        gm.eval("(()=>{document.getElementById('dBox')?.remove();const d=document.createElement('div');d.id='dBox';d.innerHTML='<div class=\"dice\"><span class=\"die\">%d</span></div>';document.body.append(d);tulpaRollFx(d,{d20:true})})()" % v)
        gm.wait("document.querySelector('#dBox .mc-drama.%s')" % cls, 5, 'drama ' + nome)
        gm.eval("document.querySelector('#dBox .mc-drama button').click()")
        ok(gm.eval("document.querySelector('#dBox .mc-drama p').textContent.length>10"), '[drama] %s natural sorteia um efeito' % nome)
    gm.eval("(()=>{const d=document.getElementById('dBox');d.innerHTML='<div class=\"dice\"><span class=\"die\">11</span></div>';tulpaRollFx(d,{d20:true})})()")
    gm.pause(900)
    ok(gm.eval("!document.querySelector('#dBox .mc-drama')"), '[drama] rolagem comum não mostra nada')
    ex.fecha(br, gm, 'mecanicas-gm')
    ex.fecha(br, pl, 'mecanicas-pl')


# ------------------------------------------------------------------ fase 4: mapa 3.0
def mapa3(br, url):
    import onda19_expediente as ex
    import onda5
    gm, pl = ex.par(br, url)
    ok(gm.eval(ex.TOKENS), '[mapa3] dois tokens')
    gm.pause(1500)
    ok(gm.eval("!document.querySelector('.mc-stage')&&!!document.querySelector('#mapTools .m3-open')"), '[mapa3] nada flutua sobre o mapa sem relógio')
    gm.eval("document.querySelector('#mapTools .m3-open').click()")
    ok(gm.eval("document.querySelectorAll('.m3-menu [data-m3]').length===7"), '[mapa3] menu de cena com sete ferramentas')
    gm.eval("closeModal()")
    gm.eval("T3.mapa3.addZone({x:6,y:6,w:2,h:2,name:'Bercario',note:'Choro',card:'Silêncio',sfx:'sino',reveal:true})")
    ok(gm.eval("T3.mapa3.zonesNow().length===1&&!JSON.stringify(M6.state).includes('Bercario')"), '[zona] só o Mestre guarda')
    gm.eval("setState6({tokens:M6.state.tokens.map(t=>t.id==='tkA'?{...t,x:6,y:6}:t)})")
    gm.wait("document.querySelector('.m3-alert')", 6, 'aviso')
    ok(gm.eval("document.querySelectorAll('.m3-alert [data-a]').length===4"), '[zona] aviso com cartão, som, névoa e dispensar')
    foto(gm, 'zona')
    gm.eval("document.querySelector('.m3-alert [data-a=fog]').click()")
    ok(gm.eval("M6.state.fog.open.length===4"), '[zona] revela a área')
    gm.eval("document.querySelector('.m3-alert [data-a=x]').click();setState6({fog:{on:false,open:[]}})")
    gm.eval("setState6({tokens:M6.state.tokens.map(t=>t.id==='tkA'?{...t,x:2,y:2}:t)})")
    gm.pause(600)
    gm.eval("setState6({tokens:M6.state.tokens.map(t=>t.id==='tkA'?{...t,x:6,y:6}:t)})")
    gm.pause(900)
    ok(gm.eval("!document.querySelector('.m3-alert')"), '[zona] avisa só uma vez')
    # auras
    gm.eval("T3.mapa3.setAura('tkA','uv',3);flushState6()")
    gm.pause(500)
    ex.leva(gm, pl)
    pl.wait("(M6.state.tokens||[]).some(t=>t.au&&t.au.k==='uv')", 6, 'aura na jogadora')
    ok(pl.eval("T3.mapa3.setAura('tkA','')===false&&!document.querySelector('.m3-open,.m3-alert')"), '[aura] jogadora vê e não comanda')
    ok(not pl.errors, '[aura] desenha sem erro')
    # câmera
    gm.eval("__fake.outbox.length=0;MAP7.cam={x:.2,y:.3,z:2};T3.mapa3.pull()")
    ex.leva(gm, pl)
    pl.wait("Math.abs(MAP7.cam.x-.2)<.01&&Math.abs(MAP7.cam.z-2)<.05", 6, 'câmera')
    ok(True, '[camera] a visão da jogadora vai ao ponto do Mestre')
    # cena pronta
    gm.eval("(async()=>{const id=await T3.mapa3.saveScene({name:'Porão',clima:'chuva',tint:'gelo',title:'O porão',sub:'Noite'});await T3.mapa3.apply(id)})()")
    gm.wait("M6.state.clima&&M6.state.clima.id==='chuva'&&M6.state.tint==='gelo'&&!!document.querySelector('.m3-t-gelo')", 6, 'cena')
    ok(gm.eval("(async()=>(await T3.mapa3.scenes()).length===1)()"), '[cena] salva e aplicada em um clique')
    gm.eval("T3.mapa3.scenesPanel()")
    gm.wait("document.querySelector('[data-s-go]')", 5, 'painel de cenas')
    gm.eval("closeModal()")
    # rastro em combate
    ids = gm.eval("M6.state.tokens.map(t=>t.charId)")
    onda5.combate(gm, ids)
    gm.pause(900)
    gm.eval("setState6({tokens:M6.state.tokens.map(t=>t.charId===cur14().id?{...t,x:t.x+3}:t)})")
    gm.wait("Math.abs(T3.mapa3.trailMeters()-4.5)<.2", 8, 'rastro')
    ok(gm.eval("Math.abs(T3.mapa3.trailMeters()-4.5)<.2"), '[rastro] 3 quadrados = 4,5 m', gm.eval("T3.mapa3.trailMeters()"))
    foto(gm, 'rastro')
    onda5.combate(gm, ids, ativo=False)
    gm.pause(900)
    ok(gm.eval("T3.mapa3.trailMeters()===0"), '[rastro] some quando o combate acaba')
    ex.fecha(br, gm, 'mapa3-gm')
    ex.fecha(br, pl, 'mapa3-pl')


# ------------------------------------------------------------------ fase 5: Vila 3.0
def vila3(br, url):
    import onda19_expediente as ex
    for w, h, mob in [(1366, 768, False), (390, 844, True)]:
        tag = 'vila3 %d' % w
        pg = ex.abre(br, url, 'player', w, h, mob)
        ex.mesa_aberta(pg)
        pg.eval("(()=>{void T3.vilaOpen();return true})()")
        pg.wait("window.T3&&T3.vila3&&T3.vila&&T3.vila.state()&&T3.vila.state().run&&document.querySelector('.v3-btn')", 25, 'Vila 3')
        for hr in ('manha', 'tarde', 'noite'):
            pg.eval("T3.vila3.setModo('%s')" % hr)
            pg.pause(500)
            ok(pg.eval("T3.vila3.hora()==='%s'" % hr), '[%s] %s' % (tag, hr))
            foto(pg, 'vila3-%s-%d' % (hr, w))
        pg.eval("petTx20(p=>{p.coins=2000})")
        pg.eval("T3.vila3.open('pets')")
        pg.wait("document.querySelector('.v3-dlg [data-buy=sombra]')", 5, 'loja')
        pg.eval("document.querySelector('.v3-dlg [data-buy=sombra]').click()")
        pg.wait("PET.v3&&PET.v3.pet==='sombra'&&PET.coins===1780", 6, 'mascote comprado')
        ok(pg.eval("document.querySelectorAll('.v3-card canvas').length===5"), '[%s] cinco mascotes' % tag)
        d = pg.eval("(()=>{const r=document.querySelector('.v3-sheet').getBoundingClientRect();return{l:r.left,r:innerWidth-r.right,sw:document.documentElement.scrollWidth,W:innerWidth}})()")
        ok(d['l'] >= 0 and d['r'] >= 0 and d['sw'] <= d['W'], '[%s] janela cabe na tela' % tag, d)
        foto(pg, 'vila3-pets-%d' % w)
        pg.eval("document.querySelector('.v3-dlg [data-tab=selos]').click()")
        pg.wait("document.querySelectorAll('.v3-stamp').length===16&&document.querySelector('.v3-dlg [data-tt=robolos]')", 6, 'álbum')
        pg.eval("document.querySelector('.v3-dlg [data-tt=robolos]').click()")
        pg.wait("x30().cos.eq.tt==='robolos'", 5, 'título')
        ok(pg.eval("T3.vila3.presence().tt==='robolos'&&T3.vila3.presence().pt==='sombra'"), '[%s] título e mascote vão na presença' % tag)
        foto(pg, 'vila3-selos-%d' % w)
        pg.eval("document.querySelector('.v3-dlg [data-x]').click()")
        ok(pg.eval("!document.querySelector('.v3-dlg')"), '[%s] fecha a janela' % tag)
        # outro morador com mascote
        pg.eval("T3.vila.receive({t:'p',u:'u-x',s:T3.vila.state().scene,x:1100,y:900,d:'down',n:'Bia',eq:{},pt:'corvo',tt:'mdojo'})")
        pg.pause(700)
        ok(pg.eval("T3.vila.state().peers.some(q=>q.pt==='corvo'&&q.tt==='mdojo')"), '[%s] vê mascote e título do outro' % tag)
        # eventos
        pg.eval("T3.vila3.force('chuva')")
        pg.pause(2800)
        ok(pg.eval("!!document.querySelector('.v3-banner')&&T3.vila3.coinsAt().length>0"), '[%s] chuva anunciada' % tag)
        antes = pg.eval("PET.coins")
        pg.eval("(()=>{const c=T3.vila3.coinsAt()[0];T3.vila.walk(c[0],c[1])})()")
        pg.wait("PET.coins>%d" % antes, 12, 'moeda')
        ok(True, '[%s] pega moeda e ganha Óbolos' % tag)
        foto(pg, 'vila3-chuva-%d' % w)
        pg.eval("T3.vila.teleport('praca')")
        pg.pause(900)
        pg.eval("T3.vila3.force('bau')")
        pg.pause(600)
        ok(pg.eval("!T3.vila3.state().chest.open"), '[%s] o baú espera fechado' % tag)
        antes = pg.eval("PET.coins")
        pg.eval("(()=>{const b=T3.vila3.state().chest;T3.vila.walk(b.x,b.y)})()")
        pg.wait("T3.vila3.state().chest.open&&PET.coins>%d" % antes, 15, 'baú')
        ok(True, '[%s] baú abre uma vez' % tag)
        pg.eval("T3.vila3.force('desconto');T3.vila3.open('pets')")
        pg.wait("/210/.test(document.querySelector('.v3-dlg')?.textContent||'')", 5, 'desconto')
        ok(True, '[%s] 30%% de desconto nos mascotes' % tag)
        pg.eval("document.querySelector('.v3-dlg [data-x]').click();T3.vila3.force('')")
        pg.wait("!document.querySelector('.v3-banner')", 6, 'a faixa sumir')
        ok(True, '[%s] a faixa some' % tag)
        pg.eval("T3.vila.close('manual')")
        pg.pause(400)
        ok(pg.eval("!document.querySelector('.v3-btn,.v3-banner,.v3-dlg,#vilaRoot')"), '[%s] a Vila sai limpa' % tag)
        ex.fecha(br, pg, tag)


# ------------------------------------------------------------------ fase 6: qualidade visual e Novidades
def qualidade(br, url):
    import onda19_expediente as ex
    for w, h, mob in TELAS:
        tag = 'qualidade %dx%d' % (w, h)
        pg = ex.abre(br, url, 'player', w, h, mob)
        ex.mesa_aberta(pg)
        ok(pg.eval("T3.qualidade.get()==='alto'&&document.body.dataset.q==='alto'&&window.tulpaQF===1"), '[%s] começa no Alto' % tag)
        pg.eval("T3.openSettings()")
        pg.wait("document.querySelectorAll('.q-ops [data-q]').length===3", 6, 'seletor')
        pg.eval("document.querySelector('.q-ops [data-q=leve]').click()")
        ok(pg.eval("document.body.dataset.q==='leve'&&window.tulpaQF<.2&&localStorage.getItem('tulpa_qualidade')==='leve'"), '[%s] Leve aplicado e lembrado' % tag)
        ok(pg.eval("getComputedStyle(document.querySelector('#modalWrap .modal')).boxShadow==='none'"), '[%s] Leve tira as sombras' % tag)
        d = pg.eval("(()=>{const b=document.querySelector('.q-ops');const r=b.getBoundingClientRect();return{l:r.left,r:innerWidth-r.right,sw:document.documentElement.scrollWidth,W:innerWidth}})()")
        ok(d['l'] >= 0 and d['r'] >= 0 and d['sw'] <= d['W'], '[%s] seletor cabe na tela' % tag, d)
        foto(pg, 'qualidade-%d' % w)
        pg.eval("document.querySelector('.q-ops [data-q=alto]').click();closeModal()")
        # Novidades
        pg.eval("(()=>{const b=document.querySelector('[data-id=novidades],[data-go=novidades],[data-i=novidades]');if(b)b.click();else T3.openGuide('new')})()")
        pg.wait("!!document.querySelector('#modalWrap .modal.gd')", 6, 'guia')
        ok(pg.eval("/Mapa 3\\.0|Vila 3\\.0|relógios/i.test(document.getElementById('gdList').textContent)"), '[%s] Novidades lista as mudanças desta versão' % tag)
        foto(pg, 'novidades-%d' % w)
        pg.eval("closeModal()")
        ex.fecha(br, pg, tag)


# ------------------------------------------------------------------ lacunas do pedido: K7 na Bancada, selos novos, jogos de aposta
def lacunas(br, url):
    import onda19_expediente as ex
    gm, pl = ex.par(br, url)
    gm.eval("T3.bancada.open()")
    gm.wait("document.querySelector('#bn60rK7:not([hidden])')", 6, 'botão K7')
    pl.eval("T3.bancada.open()")
    pl.pause(500)
    ok(pl.eval("document.getElementById('bn60rK7').hidden"), '[k7] jogadora não vê o botão na Bancada')
    pl.eval("T3.bancada.close()")
    gm.eval("document.getElementById('bn60rK7').click()")
    gm.wait("!!document.querySelector('#modalWrap .mc-fitas')", 6, 'gravador')
    d = gm.eval("(()=>{const m=document.querySelector('#modalWrap .modal'),r=m.getBoundingClientRect();return m.contains(document.elementFromPoint(r.x+r.width/2,r.y+20))})()")
    ok(d, '[k7] o gravador abre por cima, pela Bancada')
    gm.eval("closeModal()")
    # selo da sessão e da mesa PvP
    pl.eval("M6.state.pause=true;T3.vilaOpen()")
    pl.wait("PET.v3&&PET.v3.st&&PET.v3.st.sessao===1", 12, 'selo da sessão')
    ok(not pl.eval("!!PET.v3.st.mesa"), '[selo] a Mesa só vale depois de vencer')
    pl.eval("(()=>{x30().n_pvpwin=1;save30()})()")
    pl.wait("PET.v3.st.mesa===1", 8, 'selo da mesa')
    ok(True, '[selo] sessão e Casa PvP liberam selos')
    # jogos de aposta: sequência
    pl.eval("T3.casaApostas.open()")
    pl.eval("PET.coins=500")
    r = pl.eval("(async()=>{const a=T3.casaApostas.api();let t=await a.bet(2,'teste');await t.pay(3);t=await a.bet(2,'teste');await t.pay(10);return[document.getElementById('toast').textContent,!!document.querySelector('.fxt-obolos'),document.getElementById('vlPanel')?.classList.contains('casa-treme')]})()")
    ok('2x seguidas' in r[0] and r[1], '[casa] sequência e chuva no prêmio alto', r)
    ex.fecha(br, gm, 'lacunas gm')
    ex.fecha(br, pl, 'lacunas jogadora')


ROTEIROS = [('arcade', arcade), ('sinal', sinal), ('arena', arena), ('vinteum', vinteum), ('ritmo', ritmo), ('modos', modos), ('memoria', memoria), ('mecanicas', mecanicas), ('mapa3', mapa3), ('vila3', vila3), ('qualidade', qualidade), ('lacunas', lacunas)]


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
