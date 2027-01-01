"""Retomar exatamente de onde parou: partida local fechada fica congelada e volta como estava, em todos os jogos.

    python tests/onda26_retomar.py        (da raiz do repositório)
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser  # noqa: E402
from onda6 import ok, espera, FALHAS, TOTAL, JOGOS, nova, fecha, abrir_jogo  # noqa: E402

# o que a pessoa vê: placar e painel do jogo, mais o relógio das partidas
FOTO = """(()=>{const g=document.querySelector('#mgMain .mg-game');
 return JSON.stringify({agora:mgNow(),hud:document.getElementById('mgHud')?.innerHTML||'',
 painel:[...(g?.querySelectorAll('.mg-ui')||[])].map(e=>e.textContent).join('|'),
 st:MG.g&&MG.g.getState?MG.g.getState():null})})()"""


def dif(a, b):
    out = []
    for k in a:
        x, y = str(a[k]), str(b[k])
        if x != y:
            i = next((i for i in range(min(len(x), len(y))) if x[i] != y[i]), min(len(x), len(y)))
            out.append('%s: «%s» ≠ «%s»' % (k, x[max(0, i - 60):i + 60], y[max(0, i - 60):i + 60]))
    return ' ; '.join(out)


def todos(br, url):
    pg = nova(br, url, 'master')
    for g in JOGOS:
        antes = len(pg.errors)
        try:
            abrir_jogo(pg, g)
            pg.eval("(()=>{['Space','ArrowRight','KeyD'].forEach(c=>{MG.g.key?.(c,true);MG.g.key?.(c,false)})})()")
            pg.pause(700)
            if pg.eval("!!MG.over"):
                pg.eval("mgLeaveRoom();mgIdle()")
                continue
            pg.eval("window.__g=MG.g;mgClose()")
            a = json.loads(pg.eval(FOTO))
            pg.pause(1500)
            b = json.loads(pg.eval(FOTO))
            ok(a == b, '[%s] fechado, nada anda' % g, dif(a, b))
            pg.eval("T3.mgOpen()")
            pg.pause(600)
            c = json.loads(pg.eval(FOTO))
            ok(pg.eval("MG.g===window.__g&&MG.view==='game'&&!!MG.raf"), '[%s] volta a mesma partida' % g)
            ok(a == c, '[%s] volta exatamente como estava' % g, dif(a, c))
            pg.wait("!MG.thawAt", 8, 'contagem')
            pg.pause(300)
            ok(pg.eval("mgNow()-%d<2000" % a['agora']), '[%s] o tempo fechado não conta' % g, pg.eval("mgNow()-%d" % a['agora']))
            ok(len(pg.errors) == antes, '[%s] sem erro de console' % g, pg.errors[antes:antes + 3])
        except Exception as e:
            ok(False, '[%s] roteiro' % g, e)
        pg.eval("mgLeaveRoom();mgIdle()")
    ok(pg.eval("!MG.frozen&&!MG.holdAt&&!MG.lag"), '[todos] sair da sala zera o relógio')
    fecha(br, pg, 'todos')


def memoria(br, url):
    """o caminho do botão: Mestre encerra o Intervalo, a pessoa volta à Vila e toca em Retomar"""
    pg = nova(br, url, 'master')
    for g in ('blast', 'sudoku', 'slither'):
        pg.eval("T3.vilaOpen()")
        espera(pg, "T3.gm&&T3.vila&&T3.vila.state()&&T3.vila.state().run!==undefined", '[%s] Vila aberta' % g, 20)
        pg.eval("T3.gm.clear()")
        abrir_jogo(pg, g)
        pg.pause(700)
        pg.eval("window.__g=MG.g;T3.gm.save('interval');T3.gm.hold=true;T3.mgClose();T3.vila.close('interval');T3.gm.hold=false")
        a = json.loads(pg.eval(FOTO))
        pg.pause(900)
        pg.eval("T3.vilaOpen()")
        espera(pg, "[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Retomar de onde parou'))", '[%s] oferta Retomar' % g, 20)
        pg.eval("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Retomar de onde parou')).click()")
        espera(pg, "MG.open&&MG.g===window.__g", '[%s] Retomar devolve a mesma partida' % g, 20)
        c = json.loads(pg.eval(FOTO))
        ok(a == c, '[%s] Retomar: exatamente como estava' % g, dif(a, c))
        pg.eval("mgLeaveRoom();mgClose();T3.vila&&T3.vila.close('x');T3.gm.clear()")
    fecha(br, pg, 'memoria')


def main():
    srv = Server()
    br = Browser()
    try:
        for fn in (todos, memoria):
            try:
                fn(br, srv.url)
            except Exception:
                FALHAS.append('[%s] o roteiro quebrou: %s' % (fn.__name__, traceback.format_exc()[-900:]))
    finally:
        br.close()
        srv.close()
    print('%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' ✗', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
