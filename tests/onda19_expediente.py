"""Onda 19 · expediente: direção de cena, mapa tático, ferramentas do Mestre,
ficha, bancada, Vila e resiliência.

    python tests/onda19_expediente.py            (da raiz do repositório)
    python tests/onda19_expediente.py --so cena
    python tests/onda19_expediente.py --capturas

Edge sem janela e Supabase falso; nada toca a produção.
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser, SAIDA, OVERFLOW_JS  # noqa: E402
from onda6 import ok, FALHAS, TOTAL  # noqa: E402
from onda18_polimento import abre, mesa_aberta, tecla  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
CAPTURAS = '--capturas' in sys.argv
SHOTS = os.path.join(SAIDA, 'shots', 'onda19')


def foto(pg, nome):
    if CAPTURAS:
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def tela_ok(pg, nome):
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], 'sem estouro horizontal em ' + nome, ov)


def leva(de, para):
    """Entrega no aparelho `para` o que `de` mandou (canal ao vivo e banco)."""
    msgs = de.eval("__fake.outbox.splice(0)")
    if msgs:
        para.eval("__fake.apply(%s)" % json.dumps(msgs))
    return msgs


def par(br, url, w=1440, h=900):
    """Mestre e jogadora, cada um na sua página, já na Mesa."""
    gm = abre(br, url, 'master')
    pl = abre(br, url, 'player', w, h, w < 900)
    for p in (gm, pl):
        mesa_aberta(p)
        p.eval("__fake.outbox.length=0")
    return gm, pl


# ------------------------------------------------------------------ fase 1
def cena(br, url):
    gm, pl = par(br, url)
    ok(gm.eval("!!document.querySelector('#mapTools .dc-open')&&!!window.T3.direcao"), '[cena] botão 🎬 no mapa')
    gm.eval("document.querySelector('#mapTools .dc-open').click()")
    ok(gm.eval("document.querySelectorAll('.dc-painel [data-clima]').length===6&&document.querySelectorAll('.dc-painel [data-sfx]').length===8"), '[cena] seis climas e oito sons')
    gm.eval("document.querySelector('.dc-painel [data-clima=chuva]').click()")
    ok(gm.eval("M6.state.clima.id==='chuva'&&!!document.querySelector('#mapStage>.dc-chuva')"), '[cena] clima aplicado no Mestre')
    ok(gm.eval("M6.state.music&&M6.state.music.amb==='rain'"), '[cena] a trilha de chuva entra junto')
    ok(gm.eval("getComputedStyle(document.querySelector('#mapStage>.dc-clima')).pointerEvents==='none'"), '[cena] o clima não pega cliques')
    ok(gm.eval("(()=>{const b=document.querySelector('#mapTools .mt-btn'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()"), '[cena] ferramentas continuam por cima do clima')
    foto(gm, 'cena-mestre')
    gm.eval("flushState6()")
    gm.pause(500)
    leva(gm, pl)
    pl.wait("document.querySelector('#mapStage>.dc-chuva')", 8, 'clima na jogadora')
    ok(True, '[cena] o clima chega à jogadora')
    # a jogadora desliga só no aparelho dela
    pl.eval("document.querySelector('#mapTools .dc-open').click()")
    ok(pl.eval("!document.querySelector('.dc-painel [data-clima]')&&!document.querySelector('.dc-painel [data-sfx]')"), '[cena] jogadora não comanda clima nem sons')
    pl.eval("document.querySelector('.dc-painel [data-in=ver]').click()")
    pl.pause(200)
    ok(pl.eval("!document.querySelector('#mapStage>.dc-clima')&&M6.state.clima.id==='chuva'"), '[cena] desligar é só local')
    ok(pl.eval("T3.direcao.clima('breu')") is False and pl.eval("T3.direcao.som('sino')") is False, '[cena] jogadora não envia')
    # cartão de cena
    gm.eval("T3.direcao.cartao({title:'CENA 02: A <b>mansão</b>',sub:'Noite',style:'cena'})")
    ok(gm.eval("document.querySelector('.dc-card b').textContent==='CENA 02: A <b>mansão</b>'"), '[cena] cartão escapa o texto')
    leva(gm, pl)
    pl.wait("document.querySelector('.dc-card')", 5, 'cartão na jogadora')
    ok(pl.eval("getComputedStyle(document.querySelector('.dc-card')).pointerEvents==='none'"), '[cena] cartão não bloqueia a tela')
    foto(pl, 'cena-cartao')
    pl.wait("!document.querySelector('.dc-card')", 9, 'cartão some')
    ok(True, '[cena] cartão some sozinho')
    # sons e música abaixando
    gm.eval("prefs.sound='on';prefs.autoDuck=true;T3.direcao.som('trovao')")
    gm.wait("MU6.soft<0.6", 3, 'abaixar')
    ok(True, '[cena] a música abaixa com o efeito')
    gm.wait("MU6.soft>0.99", 8, 'voltar')
    ok(True, '[cena] e volta sozinha')
    leva(gm, pl)
    ok(not pl.errors, '[cena] efeito remoto toca sem erro')
    # nenhum dos 8 sons e o sussurro quebram
    ok(gm.eval("(()=>{try{T3.direcao.sons.forEach(s=>S5['sfx_'+s[0]](actx().currentTime+.01));S5.whisper(actx().currentTime);return true}catch(e){return e.message}})()") is True, '[cena] os sons são sintetizados sem erro')
    # palavra: fila numerada
    pl.eval("handSet13(true)")
    leva(pl, gm)
    gm.wait("document.querySelector('#maoAlerta .ma-talk')", 6, 'mão')
    ok(gm.eval("/1º/.test(document.querySelector('#maoAlerta .ma-n').textContent)"), '[cena] fila numerada')
    gm.eval("__fake.outbox.length=0;document.querySelector('#maoAlerta .ma-talk').click()")
    leva(gm, pl)
    pl.wait("!M6.myHand&&/palavra/.test(document.getElementById('toast').textContent)", 6, 'palavra')
    ok(True, '[cena] dar a palavra avisa a jogadora e baixa a mão')
    # sussurro
    gm.eval("chSend9('só para você', seats6().players[0].uid)")
    leva(gm, pl)
    pl.eval("setDock6('chat')")
    pl.wait("document.querySelector('#chatList .chat-msg.priv')", 6, 'sussurro')
    ok(pl.eval("getComputedStyle(document.querySelector('#chatList .chat-msg.priv')).borderTopStyle==='dashed'"), '[cena] sussurro inconfundível')
    # limpar o clima
    gm.eval("T3.direcao.clima('')")
    ok(gm.eval("!M6.state.clima&&!document.querySelector('#mapStage>.dc-clima')"), '[cena] limpar tira o clima')
    fecha(br, gm, 'cena-gm')
    fecha(br, pl, 'cena-pl')
    pg = abre(br, url, 'master', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("T3.direcao.open()")
    pg.pause(300)
    d = pg.eval("(()=>{const b=document.querySelector('.dc-painel').getBoundingClientRect();return {l:b.left,r:innerWidth-b.right,h:Math.min(...[...document.querySelectorAll('.dc-painel button')].map(e=>e.getBoundingClientRect().height))}})()")
    ok(d['l'] >= 0 and d['r'] >= 0 and d['h'] >= 43, '[cena] painel cabe no celular', d)
    tela_ok(pg, 'direção 390')
    foto(pg, 'cena-390')
    fecha(br, pg, 'cena390')


# ------------------------------------------------------------------ fase 2
TOKENS = """(()=>{const pl=seats6().players[0].uid,all=chars3(),a=all.find(c=>c.ownerId===pl),b=all.find(c=>c.ownerId!==pl);
  setState6({tokens:[{id:'tkA',charId:a.id,x:2,y:2,s:1},{id:'tkB',charId:b.id,x:5,y:2,s:1}],fog:{on:false,open:[]}});return !!(a&&b)})()"""
PONTEIRO = """((x0,y0,x1,y1,extra)=>{const cv=MAP7.cv,r=cv.getBoundingClientRect(),v=mapView7(),g=mapCfg7();
  const pt=(x,y)=>{const [sx,sy]=w2s7(v,g.ox+x*g.cell,g.oy+y*g.cell);return{clientX:r.left+sx,clientY:r.top+sy,pointerId:7,button:0,buttons:1,bubbles:true,...extra}};
  cv.dispatchEvent(new PointerEvent('pointerdown',pt(x0,y0)));cv.dispatchEvent(new PointerEvent('pointermove',pt(x1,y1)));cv.dispatchEvent(new PointerEvent('pointerup',pt(x1,y1)));return true})(%s)"""


def mapa(br, url):
    gm, pl = par(br, url)
    ok(gm.eval(TOKENS), '[mapa] dois tokens no mapa')
    gm.eval("mapDraw7()")
    gm.frames(3)
    ok(gm.eval("['tpl','mping'].every(i=>document.querySelector('#mapTools [data-m2='+i+']'))"), '[mapa] botões de molde e ping')
    # névoa: retângulo e revelar tudo
    gm.eval("mapTool7('fog')")
    gm.pause(150)
    gm.eval("document.querySelector('#mapTools [data-m2=rect]').click()")
    gm.eval(PONTEIRO % "1.2,1.2,3.5,2.5,{}")
    gm.pause(150)
    ok(gm.eval("M6.state.fog.open.length===6"), '[mapa] retângulo revela 3×2 quadrados', gm.eval("M6.state.fog.open.length"))
    gm.eval("T3.mapa2.revealAll()")
    ok(gm.eval("M6.state.fog.open.length===mapCfg7().cols*mapCfg7().rows"), '[mapa] revelar tudo')
    gm.eval("setState6({fog:{on:true,open:[]}});mapTool7('move')")
    ok(gm.eval("(()=>{mapTool7('fog');const a=document.querySelector('#mapTools>.mt-row').getBoundingClientRect(),b=document.querySelector('#mapTools>.mt-fog').getBoundingClientRect();return(b.top>=a.bottom-1||b.left>=a.right-1||b.bottom<=a.top+1)&&!!document.querySelector('.mt-fog [data-m2=rect]')})()"), '[mapa] a faixa da névoa não cobre a barra')
    foto(gm, 'mapa-nevoa')
    gm.eval("mapTool7('move')")
    # luz no token abre a névoa para a jogadora
    gm.eval("T3.mapa2.setLight('tkB',9)")
    ok(gm.eval("M6.state.tokens.find(t=>t.id==='tkB').lr===9"), '[mapa] luz gravada no token')
    gm.eval("flushState6()")
    gm.pause(500)
    leva(gm, pl)
    pl.wait("(M6.state.tokens||[]).some(t=>t.id==='tkB'&&t.lr===9)", 6, 'luz na jogadora')
    ok(pl.eval("mapTokVisible7(M6.state.tokens.find(t=>t.id==='tkB'))"), '[mapa] token iluminado aparece para a jogadora')
    ok(pl.eval("T3.mapa2.setLight('tkB',0)") is False and pl.eval("T3.mapa2.revealAll()") is False, '[mapa] jogadora não grava luz nem névoa')
    gm.eval("mapMenu7(M6.state.tokens.find(t=>t.id==='tkA'),{clientX:200,clientY:200})")
    ok(gm.eval("!!document.querySelector('#mapMenu select[data-mmlux]')"), '[mapa] luz no menu do token')
    gm.eval("mapMenu7(null)")
    # moldes
    gm.eval("document.querySelector('#mapTools [data-m2=tpl]').click()")
    ok(gm.eval("MAP7.tool==='tpl'&&!!document.querySelector('#mapTools .mt-m2 [data-m2=cone]')"), '[mapa] opções do molde')
    gm.eval("__fake.outbox.length=0")
    gm.eval(PONTEIRO % "2.5,2.5,6,2.5,{}")
    ok(gm.eval("Object.keys(T3.mapa2.tpls).length===1"), '[mapa] molde fica no mapa')
    ok(gm.eval("T3.mapa2.measure('circ',mapCfg7().cell*2.5,mapCfg7().cell*2.5,mapCfg7().cell*6,mapCfg7().cell*2.5).length===2"), '[mapa] círculo pega os dois tokens')
    ok(gm.eval("T3.mapa2.measure('cone',mapCfg7().cell*2.5,mapCfg7().cell*2.5,mapCfg7().cell*2.5,mapCfg7().cell*8).includes('tkB')") is False, '[mapa] cone para baixo não pega o da direita')
    ok(gm.eval("T3.mapa2.measure('line',mapCfg7().cell*2.5,mapCfg7().cell*2.5,mapCfg7().cell*7,mapCfg7().cell*2.5).includes('tkB')"), '[mapa] linha pega o da direita')
    gm.frames(3)
    foto(gm, 'mapa-molde')
    leva(gm, pl)
    pl.wait("Object.keys(T3.mapa2.tpls).length===1", 5, 'molde na jogadora')
    ok(True, '[mapa] a jogadora vê o molde')
    gm.eval("T3.mapa2.clear()")
    leva(gm, pl)
    pl.wait("Object.keys(T3.mapa2.tpls).length===0", 5, 'molde some')
    ok(True, '[mapa] limpar tira o molde')
    # pings
    gm.eval("mapTool7('move')")
    pl.eval("__fake.outbox.length=0;mapDraw7()")
    pl.frames(3)
    pl.eval(PONTEIRO % "3,3,3,3,{shiftKey:true}")
    ok(pl.eval("T3.mapa2.pings.length===1"), '[mapa] jogadora marca um ponto com Shift+clique')
    leva(pl, gm)
    gm.wait("T3.mapa2.pings.length===1", 5, 'ping no Mestre')
    ok(gm.eval("T3.mapa2.pings[0].name!=='Você'&&T3.mapa2.pings[0].name.length>0"), '[mapa] ping chega com nome')
    gm.frames(3)
    foto(gm, 'mapa-ping')
    # barricada com integridade
    gm.eval("setState6({barricades:[{id:'b-t',map:geoKey10(),kind:'cobertura',x:4,y:4,dt:10,byName:'Teste'}]})")
    gm.wait("T3.barricadas.list().length===1", 3, 'barricada')
    gm.eval("document.querySelector('#mapTools [data-m2=bars]')||mapTools7()")
    gm.wait("T3.barricadas.damage && (T3.barricadas.tick(),true)", 3, 'motor')
    gm.pause(400)
    gm.eval("T3.barricadas.damage('b-t',15)")
    gm.wait("T3.barricadas.list()[0].hp===5", 4, 'dano')
    ok(gm.eval("T3.barricadas.stateOf(T3.barricadas.list()[0])==='avariada'"), '[mapa] barricada fica avariada')
    gm.eval("T3.mapa2.bars()")
    ok(gm.eval("!!document.querySelector('#modalBody .m2-bar progress')"), '[mapa] lista de barricadas')
    foto(gm, 'mapa-barricada')
    gm.eval("closeModal();T3.barricadas.damage('b-t',99)")
    gm.wait("T3.barricadas.list().length===0", 4, 'quebra')
    ok(True, '[mapa] sem integridade, a barricada sai do mapa')
    fecha(br, gm, 'mapa-gm')
    fecha(br, pl, 'mapa-pl')
    pg = abre(br, url, 'master', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("MAP7.tool='tpl';mapTools7()")
    pg.pause(200)
    ok(pg.eval("[...document.querySelectorAll('#mapTools .mt-m2 [data-m2]')].every(b=>{const r=b.getBoundingClientRect();return r.height>=43&&r.left>=0&&r.right<=innerWidth})"), '[mapa] opções cabem no celular', pg.eval("[...document.querySelectorAll('#mapTools [data-m2]')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.m2,Math.round(r.left),Math.round(r.right),Math.round(r.height)]})"))
    tela_ok(pg, 'mapa 390')
    foto(pg, 'mapa-390')
    fecha(br, pg, 'mapa390')


# ------------------------------------------------------------------ fase 3
def escudo(br, url):
    gm, pl = par(br, url)
    gm.eval(TOKENS)
    ok(gm.eval("!!document.querySelector('#mapTools .es-open')"), '[escudo] botão no mapa')
    ok(pl.eval("!document.querySelector('#mapTools .es-open')"), '[escudo] jogadora não tem o botão')
    pl.eval("tecla=0;document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',key:'S',shiftKey:true,bubbles:true}))")
    pl.pause(200)
    ok(pl.eval("!document.querySelector('#esRoot')"), '[escudo] atalho não abre para a jogadora')
    gm.eval("document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',key:'S',shiftKey:true,bubbles:true}))")
    gm.wait("document.querySelector('#esRoot .es-t')", 5, 'escudo')
    ok(gm.eval("document.querySelectorAll('#esRoot [data-es-tab]').length===7&&/Barricada/.test(document.querySelector('.es-body').textContent)"), '[escudo] sete abas e as dificuldades em vigor')
    for aba, achar in (('ciclo', 'Desrealização'), ('cond', 'Envenenado'), ('colapso', 'Pleno')):
        gm.eval("document.querySelector('[data-es-tab=%s]').click()" % aba)
        ok(gm.eval("document.querySelector('.es-body').textContent.includes('%s')" % achar), '[escudo] aba ' + aba)
    foto(gm, 'escudo-colapso')
    gm.eval("document.querySelector('[data-es-tab=imp]').click();['npc','pista','complicacao','estranho'].forEach(k=>document.querySelector('[data-es-gen='+k+']').click())")
    ok(gm.eval("document.querySelectorAll('#esOut li').length===4&&[...document.querySelectorAll('#esOut li')].every(l=>l.textContent.length>10)"), '[escudo] improviso')
    # encontros
    gm.eval("document.querySelector('[data-es-tab=enc]').click()")
    gm.eval("document.querySelector('[data-es=add]').click();document.querySelector('[data-es=add]').click()")
    ok(gm.eval("/Perigo:/.test(document.querySelector('.es-danger').textContent)&&!!document.querySelector('.es-meter')"), '[escudo] termômetro de perigo')
    gm.eval("document.querySelector('#esName').value='Cais';document.querySelector('[data-es=save]').click()")
    gm.wait("document.querySelector('.es-preset')", 5, 'preset')
    ok(gm.eval("document.querySelector('.es-preset b').textContent==='Cais'"), '[escudo] preset salvo')
    gm.pause(1800)
    ok(gm.eval("T3.escudo.presets().then(v=>v.list.length===1)"), '[escudo] preset relido')
    gm.eval("T3.escudo.setPick({})")
    gm.eval("document.querySelector('[data-es-load=\"0\"]').click()")
    ok(gm.eval("Object.values(ENC36).reduce((a,b)=>a+b,0)===2"), '[escudo] carregar preset')
    foto(gm, 'escudo-encontro')
    antes = gm.eval("M6.state.tokens.length")
    gm.eval("closeModal();T3.escudo.toMap(Object.fromEntries(Object.entries(ENC36)))")
    gm.wait("M6.state.tokens.length===%d" % (antes + 2), 15, 'criaturas no mapa')
    ok(True, '[escudo] preset vai para o mapa')
    # diário
    gm.eval("T3.sessao.load()")
    gm.eval("T3.sessao.watch();T3.sessao.watch()")
    gm.eval("T3.narrateRoll({name:'Helena',skill:'Percepção',dice:[20,4],total:22})")
    gm.eval("T3.narrateRoll({name:'Helena',skill:'Dano',dice:[1],total:1,sides:6})")
    gm.eval("T3.direcao.cartao({title:'O porão',sub:'Meia-noite',style:'cena'})")
    gm.eval("setState6({map:{key:'x',name:'Cais velho',w:2100,h:1260}})")
    gm.eval("T3.sessao.watch()")
    md = gm.eval("T3.sessao.markdown()")
    ok('20 natural: Helena' in md and 'O porão' in md and 'Cais velho' in md, '[escudo] diário em Markdown', md)
    ok('Falha crítica' not in md, '[escudo] dado de dano não conta como falha crítica')
    gm.eval("setState6({map:null});T3.escudo.open('diario')")
    gm.wait("document.querySelector('.es-diary li')", 5, 'linha do tempo')
    ok(True, '[escudo] linha do tempo')
    foto(gm, 'escudo-diario')
    gm.eval("closeModal()")
    ok(pl.eval("T3.sessao.note('nota','x')") is False and pl.eval("T3.escudo.savePreset('x').then(v=>v)") is False, '[escudo] jogadora não grava nada')
    # perfis de IA
    ids = gm.eval("T3.beasts().slice(0,1).map(b=>b.id)")
    ok(gm.eval("(()=>{const t=M6.state.tokens.find(t=>charById(t.charId)?.data?.beastId);if(!t)return false;const ch=charById(t.charId);camp3().combat={active:true,phase:'active',round:1,turnIndex:0,order:[{characterId:ch.id,name:'c'},{characterId:M6.state.tokens[0].charId,name:'a'},{characterId:M6.state.tokens[1].charId,name:'b'}]};return['tatico','suporte','furtivo','agressivo'].every(p=>{ch.data.aiProfile=p;const a=T3.advise(ch);return a&&a.ai===p&&a.text.length>8})})()"), '[escudo] três perfis novos dão conselho')
    gm.eval("camp3().combat=null")
    fecha(br, gm, 'escudo-gm')
    fecha(br, pl, 'escudo-pl')
    pg = abre(br, url, 'master', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("T3.escudo.open('enc')")
    pg.wait("document.querySelector('#esRoot .es-meter')", 5, 'escudo no celular')
    tela_ok(pg, 'escudo 390')
    foto(pg, 'escudo-390')
    fecha(br, pg, 'escudo390')


# ------------------------------------------------------------------ fase 4
def ficha(br, url):
    pg = abre(br, url, 'player', 1440, 900)
    mesa_aberta(pg)
    cid = pg.eval("chars3().find(c=>c.ownerId===uid3()).id")
    pg.eval("loadCharacter('%s')" % cid)
    pg.wait("viewKey().startsWith('sheet')&&document.querySelector('#favBar')", 10, 'ficha')
    ok(pg.eval("/Escolher ações/.test(document.querySelector('#favBar').textContent)&&!!document.querySelector('#dossieBtn')"), '[ficha] faixa de favoritos e dossiê no topo')
    # inventário e munição
    pg.eval("""(()=>{const inv=E.ensureInv(data);inv.mochila=true;inv.items=[
      {id:'w1',kind:'weapon',name:'Pistola Calibre 38',peso:'Leve',loc:'cintura',useAmmo:true,w:{skill:'Armas de Disparo',cat:'Distância',dado:'1d8',critMin:19,effects:[]}},
      {id:'g1',kind:'gear',name:'Lanterna velha',peso:'Leve',loc:'mochila',qty:1},
      {id:'a1',kind:'gear',name:'Munição solta',peso:'Minúsculo',loc:'bolso',qty:20}];save()})()""")
    pg.eval("document.querySelector('.side [data-tab=inventory]').click()")
    pg.wait("document.querySelector('#invQ')", 5, 'filtro do inventário')
    pg.eval("(()=>{const q=document.querySelector('#invQ');q.value='municao';q.dispatchEvent(new Event('input'))})()")
    ok(pg.eval("[...document.querySelectorAll('#invBody .t3-zones .t3-item')].filter(l=>!l.hidden).length===1"), '[ficha] busca sem acento no inventário')
    pg.eval("(()=>{const q=document.querySelector('#invQ');q.value='';q.dispatchEvent(new Event('input'));const k=document.querySelector('#invKind');k.value='weapon';k.dispatchEvent(new Event('change'))})()")
    ok(pg.eval("[...document.querySelectorAll('#invBody .t3-zones .t3-item')].filter(l=>!l.hidden).length===1"), '[ficha] filtro por categoria')
    pg.eval("(()=>{const k=document.querySelector('#invKind');k.value='';k.dispatchEvent(new Event('change'))})()")
    pg.eval("document.querySelector('.fv-on').click()")
    ok(pg.eval("E.ensureInv(data).items.find(i=>i.id==='w1').loc==='maos'"), '[ficha] botão Equipar')
    pg.eval("document.querySelector('[data-mg=cap]').click()")
    pg.wait("document.querySelector('.tdlg input, #tdlg input, dialog input')", 5, 'diálogo do carregador')
    pg.eval("(()=>{const i=document.querySelector('.tdlg input, #tdlg input, dialog input');i.value='6';i.dispatchEvent(new Event('input'));i.closest('form')?i.closest('form').requestSubmit():i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))})()")
    pg.wait("E.ensureInv(data).items.find(i=>i.id==='w1').mag?.cap===6", 5, 'carregador')
    pg.eval("E.ensureInv(data).items.find(i=>i.id==='w1').mag.cur=1;save();renderInventory()")
    ok(pg.eval("/1\\/6/.test(document.querySelector('.fv-mag').textContent)"), '[ficha] balas no carregador')
    pg.eval("document.querySelector('[data-mg=reload]').click()")
    ok(pg.eval("E.ensureInv(data).items.find(i=>i.id==='w1').mag.cur===6&&E.ensureInv(data).items.find(i=>i.id==='a1').qty===20"), '[ficha] recarregar enche o pente sem gastar munição')
    foto(pg, 'ficha-inventario')
    # rituais
    pg.eval("data.knownRituals=[RITUALS[0].id];data.essence=E.maxStats(data).es;data.ritualHistory=[];save();render()")
    pg.eval("document.querySelector('.side [data-tab=records]').click()")
    pg.wait("document.querySelector('#ritChips')", 5, 'chips')
    total = pg.eval("document.querySelectorAll('#ritualCatalog .ritual-card:not([hidden])').length")
    pg.eval("document.querySelector('.fv-star').click()")
    pg.eval("document.querySelector('#ritChips [data-rc=fav]').click()")
    ok(pg.eval("document.querySelectorAll('#ritualCatalog .ritual-card:not([hidden])').length") == 1 and total > 1, '[ficha] favoritar e filtrar rituais')
    pg.eval("document.querySelector('#ritChips [data-rc=fav]').click()")
    pg.eval("void castRitual(RITUALS[0].id)")
    pg.wait("document.querySelector('#ritualPower')", 5, 'diálogo de conjuração')
    pg.eval("document.querySelector('#modalConfirm').click()")
    for _ in range(4):
        pg.pause(300)
        pg.eval("document.querySelector('#modalWrap.open #modalConfirm')?.click()")
    pg.wait("document.querySelector('.conj-card')", 6, 'cartão da conjuração')
    ok(pg.eval("data.essence===E.maxStats(data).es-5&&/Custo: 5 ES/.test(document.querySelector('.conj-card').textContent)"), '[ficha] custo gasto e cartão')
    foto(pg, 'ficha-conjuracao')
    tem = pg.eval("!!data.ritualHistory[0]?.refund")
    ok(pg.eval("!!document.querySelector('#conjHist li')"), '[ficha] histórico das conjurações')
    if tem:
        pg.eval("T3.conj.undo()")
        ok(pg.eval("data.essence===E.maxStats(data).es&&data.ritualHistory.length===0"), '[ficha] desfazer devolve a Essência', pg.eval("data.essence+'/'+data.ritualHistory.length+'/'+E.maxStats(data).es"))
        pg.pause(900)  # o histórico da ficha junta alterações muito próximas num passo só
        pg.eval("void castRitual(RITUALS[0].id)")
        pg.wait("document.querySelector('#ritualPower')", 5, 'diálogo')
        pg.eval("document.querySelector('#modalConfirm').click()")
        pg.pause(900)
        pg.eval("document.querySelector('#modalWrap.open #modalConfirm')?.click()")
        pg.pause(900)
        pg.eval("T3.conj.close();document.querySelector('#hist60 [data-h=u]').click()")
        ok(pg.eval("data.essence===E.maxStats(data).es&&data.ritualHistory.length===0"), '[ficha] Desfazer da ficha também devolve', pg.eval("data.essence+'/'+data.ritualHistory.length"))
    ok(pg.eval("T3.conj.cycleText('Fé','Natureza').includes('logo depois')&&T3.conj.cycleText('Fé','Ilusão').includes('não são vizinhos')"), '[ficha] relação no Ciclo')
    # favoritos
    pg.eval("void T3.favoritos.edit()")
    pg.wait("document.querySelector('[data-fvk]')", 5, 'escolha de favoritos')
    pg.eval("document.querySelector('[data-fvk=ritual]').checked=true;document.querySelector('[data-fvk=skill]').checked=true;document.querySelector('[data-fvk=atk]').checked=true;document.querySelector('#modalConfirm').click()")
    ok(pg.eval("data.macros.length===3&&document.querySelectorAll('#favBar [data-fv]').length===4"), '[ficha] três favoritos na faixa')
    pg.eval("document.querySelector('#favBar [data-fv=\"2\"]').click()")
    pg.wait("document.querySelector('#modalWrap.open')", 5, 'rolagem do favorito')
    ok(True, '[ficha] favorito rola a perícia')
    pg.eval("closeModal()")
    h = pg.eval("T3.dossie.html()")
    ok('Pistola Calibre 38' in h and 'Elemento Base' in h and 'Graus de Colapso' in h and 'undefined' not in h and 'NaN' not in h, '[ficha] dossiê completo')
    pg.eval("(()=>{const f=document.createElement('iframe');f.id='prova';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99999;background:#fff';document.body.append(f);f.srcdoc=T3.dossie.html()})()")
    pg.pause(500)
    foto(pg, 'ficha-dossie')
    pg.eval("document.querySelector('#prova').remove()")
    fecha(br, pg, 'ficha')
    pg = abre(br, url, 'player', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("loadCharacter('%s')" % cid)
    pg.wait("viewKey().startsWith('sheet')&&document.querySelector('#favBar')", 10, 'ficha no celular')
    pg.eval("data.macros=[{t:'skill',id:'Acrobacia'},{t:'skill',id:'Armas de Disparo'}];save()")
    tela_ok(pg, 'ficha 390')
    foto(pg, 'ficha-390')
    fecha(br, pg, 'ficha390')


# ------------------------------------------------------------------ fase 5
def bancada(br, url):
    pg = abre(br, url, 'master', 1440, 900)
    mesa_aberta(pg)
    pg.eval("T3.bancada.open(undefined,'docs')")
    pg.pause(600)
    r = pg.eval("""(()=>{const d=T3.bancada.deliver({title:'Laudo do cais',cat:T3.bancada.categories[0].id,text:'O corpo foi encontrado no cais velho.',tags:[]});return d&&d.then?d.then(x=>x.id):d.id})()""")
    pg.pause(400)
    pg.eval("T3.bancada.show({id:'%s',scope:'shared'})" % r)
    pg.wait("document.querySelector('[data-act=read]')", 8, 'botão de leitura')
    pg.eval("document.querySelector('[data-act=read]').click()")
    ok(pg.eval("!!document.querySelector('.lt[role=dialog]')&&/cais velho/.test(document.querySelector('.lt-text').textContent)"), '[bancada] leitura imersiva abre o documento')
    pg.eval("(()=>{const s=document.querySelector('.lt-style');s.value='papel';s.dispatchEvent(new Event('change'));document.querySelector('[data-lt=mais]').click();document.querySelector('[data-lt=nota]').click();const t=document.querySelector('#ltNote');t.value='conferir maré';t.dispatchEvent(new Event('input'))})()")
    ok(pg.eval("document.querySelector('.lt').dataset.estilo==='papel'&&document.querySelector('.lt-text').style.fontSize==='20px'"), '[bancada] aparência e tamanho')
    foto(pg, 'leitura')
    pg.eval("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))")
    ok(pg.eval("!document.querySelector('.lt')&&T3.bancada.isOpen()"), '[bancada] Esc fecha só a leitura')
    pg.eval("document.querySelector('[data-act=read]').click()")
    ok(pg.eval("document.querySelector('#ltNote').value==='conferir maré'&&/cais velho/.test(document.querySelector('.lt-text').textContent)"), '[bancada] post-it pessoal guardado sem mudar o original')
    pg.eval("(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;const x=c.getContext('2d');x.fillStyle='#ccc';x.fillRect(0,0,400,300);x.fillStyle='#000';x.font='30px serif';x.fillText('PROVA 7',40,150);T3.leitura.open({id:'img',title:'Foto',html:'<p>Foto</p>',img:c.toDataURL()})})()")
    pg.pause(300)
    pg.eval("document.querySelector('[data-lt=lupa]').click();(()=>{const i=document.querySelector('.lt-img'),r=i.getBoundingClientRect();i.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width/3,clientY:r.top+r.height/2,bubbles:true}))})()")
    ok(pg.eval("!document.querySelector('.lt-lens').hidden&&!!document.querySelector('.lt-lens').style.backgroundImage"), '[bancada] lupa sobre a imagem')
    foto(pg, 'leitura-lupa')
    pg.eval("T3.leitura.close()")
    # mural: busca, minimapa, fios
    pg.eval("T3.bancada.setView('bancadas')")
    pg.pause(900)
    pg.eval("T3.quadro.open()")
    pg.wait("document.querySelector('.qd .qd-q')", 8, 'mural')
    pg.pause(600)
    pg.eval("(()=>{const q=[...document.querySelectorAll('.qd-q')].find(e=>e.offsetParent);q.closest('.qd').id='qdProva'})()")
    ok(pg.eval("!!document.querySelector('#qdProva .qd-q')"), '[bancada] busca na barra do mural')
    pg.eval("(()=>{T3.quadro.instance().addNode('suspect',{text:'Testemunha ocular'});return true})()")
    pg.pause(900)
    pg.eval("(()=>{const q=document.querySelector('#qdProva .qd-q');q.value='ocular';q.dispatchEvent(new Event('input'))})()")
    pg.pause(400)
    ok(pg.eval("document.querySelectorAll('#qdProva .qd-n.qd-hit').length>=1&&/1\\//.test(document.querySelector('#qdProva .qd-qn').textContent)"), '[bancada] busca destaca e conta')
    pg.eval("document.querySelector('#qdProva [data-q=mini]').click()")
    ok(pg.eval("document.querySelector('#qdProva').classList.contains('qd-nomini')"), '[bancada] minimapa recolhido')
    pg.eval("document.querySelector('#qdProva [data-q=mini]').click();document.querySelector('#qdProva [data-q=zin]').click()")
    pg.pause(400)
    ok(pg.eval("document.querySelector('#qdProva .qd-zr').textContent!=='100%'"), '[bancada] zoom suave')
    foto(pg, 'mural-busca')
    tela_ok(pg, 'mural 1440')
    fecha(br, pg, 'bancada')
    pg = abre(br, url, 'master', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("T3.leitura.open({id:'t',title:'Recorte',code:'DOC-02',html:'<p>%s</p>',img:''})" % ('texto longo ' * 60))
    tela_ok(pg, 'leitura 390')
    foto(pg, 'leitura-390')
    pg.eval("T3.leitura.close();T3.sob('bancada').then(()=>T3.quadro.open())")
    pg.pause(1200)
    tela_ok(pg, 'mural 390')
    foto(pg, 'mural-390')
    fecha(br, pg, 'bancada390')


# ------------------------------------------------------------------ fase 6
def vila(br, url):
    pg = abre(br, url, 'player', 1440, 900)
    mesa_aberta(pg)
    pg.eval("(()=>{void T3.vilaOpen();return true})()")
    pg.wait("window.T3&&T3.vila&&T3.vila.state()&&T3.vila.state().run", 25, 'Vila')
    pg.wait("document.querySelector('#vilaRoot .pv-say')", 6, 'fala do Perseus')
    ok(True, '[vila] Perseus recebe na primeira visita do dia')
    foto(pg, 'vila-fala')
    ok(pg.eval("['casa3','pvp1','decor2','card1'].every(i=>MS30.some(m=>m.id===i))"), '[vila] missões novas no catálogo')
    # visuais salvos
    pg.eval("T3.vila.teleport('boutique')")
    pg.pause(900)
    pg.eval("document.querySelector('#vlPanel [data-t=wear]')?.click()")
    pg.wait("document.querySelector('#vlPanel [data-of]')", 8, 'guarda-roupa')
    pg.eval("document.querySelector('#vlPanel [data-of^=save]').click()")
    pg.wait("document.querySelector('#vlPanel [data-of^=use]')", 5, 'visual salvo')
    ok(pg.eval("x30().looks.length===1"), '[vila] visual atual salvo')
    pg.eval("document.querySelector('#vlPanel [data-of^=use]').click()")
    pg.pause(300)
    foto(pg, 'vila-guarda-roupa')
    pg.eval("document.querySelector('#vlPanel [data-of^=del]').click()")
    pg.pause(500)
    ok(pg.eval("x30().looks.length===0"), '[vila] visual apagado')
    # estante de troféus e missões
    pg.eval("(()=>{void achieve('gato');return true})()")
    pg.pause(400)
    pg.eval("(()=>{T3.petOpen('room');return true})()")
    pg.wait("MG.open&&MG.view==='pet'&&SPR.ok", 10, 'Perseus')
    pg.eval("PS30.visit=null;PS20.tab='deco';PS20.mode='';petRender20()")
    pg.wait("document.querySelector('.pv-shelf [data-vt]')", 5, 'estante')
    pg.eval("(document.querySelector('.pv-cup:not(.off)')||document.querySelector('.pv-cup')).click()")
    ok(pg.eval("/conquistado/.test(document.querySelector('.pv-info').textContent)"), '[vila] troféu conta como e quando', pg.eval("JSON.stringify([document.querySelectorAll('.pv-shelf').length,document.querySelector('.pv-info').textContent,document.querySelectorAll('.pv-cup').length,document.querySelectorAll('.pv-cup:not(.off)').length])"))
    pg.eval("document.querySelector('.pv-shelf').scrollIntoView()")
    foto(pg, 'vila-estante')
    pg.eval("(()=>{T3.vitrine.note('card','Lua de Prata');return true})()")
    ok(pg.eval("T3.vitrine.line().includes('Lua de Prata')"), '[vila] Perseus reage à figurinha nova')
    antes = pg.eval("(missions=>missions)(T3.diario.missions().length)")
    ok(antes == 4, '[vila] quatro missões por dia continuam', antes)
    fecha(br, pg, 'vila')
    pg = abre(br, url, 'player', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("(()=>{void T3.vilaOpen();return true})()")
    pg.wait("window.T3&&T3.vila&&T3.vila.state()&&T3.vila.state().run", 25, 'Vila no celular')
    pg.wait("document.querySelector('#vilaRoot .pv-say')", 6, 'fala')
    tela_ok(pg, 'vila 390')
    foto(pg, 'vila-390')
    fecha(br, pg, 'vila390')


# ------------------------------------------------------------------ fase 7
CORTA = """(()=>{const sb=window.tulpaSupabase,o=sb.from.bind(sb);window.__from=o;window.__off=false;
 const falha=()=>{const q={then:(a,b)=>Promise.resolve({data:null,error:{message:'TypeError: Failed to fetch',code:''}}).then(a,b)};
  ['select','eq','upsert','update','insert','delete','maybeSingle','single','limit','order','in','like'].forEach(m=>q[m]=()=>q);return q};
 sb.from=t=>window.__off&&['characters','character_sheets','campaign_store','campaign_items'].includes(t)?falha():o(t);return true})()"""
LE = "(async()=>(await window.__from('character_sheets').select('sheet_data').eq('character_id','%s').maybeSingle()).data.sheet_data.%s)()"


def rede(br, url):
    pg = abre(br, url, 'player', 1440, 900)
    mesa_aberta(pg)
    cid = pg.eval("chars3().find(c=>c.ownerId===uid3()).id")
    pg.eval("loadCharacter('%s')" % cid)
    pg.pause(900)
    pg.eval(CORTA)
    pg.eval("(()=>{window.__off=true;data.notas19='offline';save();return true})()")
    pg.wait("T3.fila.count()===1", 8, 'fila')
    ok(True, '[rede] ficha vai para a fila quando a gravação falha')
    ok(pg.eval("!!localStorage.getItem('tulpa_fila_'+uid3())"), '[rede] fila sobrevive neste aparelho')
    pg.eval("(()=>{window.__off=false;void T3.fila.flush();return true})()")
    pg.wait("T3.fila.count()===0", 8, 'reenvio')
    ok(pg.eval(LE % (cid, 'notas19')) == 'offline', '[rede] reenvio grava na nuvem')
    # conflito: a nuvem mudou enquanto a edição esperava
    for escolha, esperado in (('nao', 'mestre-nao'), ('ok', 'minha-ok')):
        pg.pause(2500)
        pg.eval("(()=>{window.__off=true;data.notas19='minha-%s';save();return true})()" % escolha)
        pg.wait("T3.fila.count()===1", 8, 'fila')
        pg.eval("""(async()=>{const o=window.__from,r=await o('character_sheets').select('*').eq('character_id','%s').maybeSingle();
          await o('character_sheets').upsert({...r.data,sheet_data:{...r.data.sheet_data,notas19:'mestre-%s'}},{onConflict:'character_id'});window.__off=false;void T3.fila.flush();return true})()""" % (cid, escolha))
        pg.pause(1500)
        pg.wait("document.querySelector('.tdlg-ok')", 8, 'pergunta')
        if escolha == 'nao':
            foto(pg, 'rede-conflito')
        pg.eval("document.querySelector('.tdlg-%s').click()" % escolha)
        pg.wait("T3.fila.count()===0", 8, 'fila vazia')
        pg.pause(400)
        ok(pg.eval(LE % (cid, 'notas19')) == esperado, '[rede] conflito: %s respeita a escolha' % escolha, pg.eval(LE % (cid, 'notas19')))
    ok(pg.eval("!!localStorage.getItem('tulpa_fila_bkp_'+uid3()+'_%s')" % cid), '[rede] versão recusada fica em cópia')
    fecha(br, pg, 'rede')
    gm = abre(br, url, 'master', 1440, 900)
    mesa_aberta(gm)
    gm.pause(800)
    gm.eval(CORTA)
    gm.eval("(()=>{window.__off=true;T3.mesaSet({notaFila:1});return true})()")
    gm.wait("M6.fails>=1", 8, 'falha da mesa')
    gm.eval("(()=>{window.__off=false;window.dispatchEvent(new Event('online'));return true})()")
    gm.wait("!M6.fails", 12, 'mesa salva')
    ok(True, '[rede] estado da mesa é regravado depois da queda')
    fecha(br, gm, 'rede-gm')


# ------------------------------------------------------------------ telas críticas
PEQUENOS = r"""(sel=>[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
 return r.width&&r.height&&s.visibility!=='hidden'&&!e.closest('[hidden],[inert]')&&(r.width<32||r.height<32)})
 .map(e=>(e.className||e.id)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)).slice(0,6))"""
NOVOS = '.fv-chip, #favBar button, #dossieBtn, .pv-cup, .pv-say, .vl-look .btn, .qd-q, .dc-painel button, [data-of]'


def telas(br, url):
    for w, h, mob in [(1366, 768, False), (768, 1024, True), (390, 844, True)]:
        t = '%dx%d' % (w, h)
        pg = abre(br, url, 'master', w, h, mob)
        mesa_aberta(pg)

        def ver(nome):
            pg.pause(600)
            tela_ok(pg, nome + ' ' + t)
            miudos = pg.eval(PEQUENOS + '(%s)' % json.dumps(NOVOS))
            ok(not miudos, 'alvos de toque novos em %s %s' % (nome, t), miudos)
            foto(pg, 'tela-%s-%s' % (nome, t))

        ver('mesa')
        pg.eval("document.querySelector('#mapTools .dc-open').click()")
        ver('cena')
        pg.eval("document.querySelector('#mapTools .dc-open').click()")
        pg.eval("(()=>{void T3.escudo.open('dts');return true})()")
        ver('escudo')
        pg.eval("closeModal()")
        pg.eval("loadCharacter(chars3()[0].id)")
        ver('ficha')
        pg.eval("T3.bancada.open(undefined,'docs')")
        ver('bancada')
        pg.eval("(()=>{T3.bancada.close&&T3.bancada.close();T3.casaApostas&&0;void T3.vilaOpen();return true})()")
        pg.wait("window.T3&&T3.vila&&T3.vila.state()&&T3.vila.state().run", 25, 'Vila')
        ver('vila')
        pg.wait("T3.casaApostas", 10, 'Casa')
        pg.eval("(()=>{T3.casaApostas.open();return true})()")
        ver('casa')
        fecha(br, pg, 'telas ' + t)


ROTEIROS = [('cena', cena), ('mapa', mapa), ('escudo', escudo), ('ficha', ficha), ('bancada', bancada), ('vila', vila), ('rede', rede), ('telas', telas)]


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in ROTEIROS:
            if SO and SO != nome:
                continue
            print('==', nome, flush=True)
            try:
                fn(br, srv.url)
            except Exception:
                FALHAS.append('[%s] o roteiro quebrou: %s' % (nome, traceback.format_exc()[-1500:]))
    finally:
        br.close()
        srv.close()
    print('%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' ✗', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    main()
