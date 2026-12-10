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
    ok(gm.eval("(()=>{mapTool7('fog');const a=document.querySelector('#mapTools>.mt-row').getBoundingClientRect(),b=document.querySelector('#mapTools>.mt-fog').getBoundingClientRect();return b.top>=a.bottom-1&&!!document.querySelector('.mt-fog [data-m2=rect]')})()"), '[mapa] a faixa da névoa não cobre a barra')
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


ROTEIROS = [('cena', cena), ('mapa', mapa)]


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
