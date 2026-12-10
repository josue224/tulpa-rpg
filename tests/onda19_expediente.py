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


ROTEIROS = [('cena', cena)]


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
