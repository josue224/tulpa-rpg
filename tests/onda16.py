"""Casa de Apostas da Vila do Perseus: lobby e os 7 jogos (js/casino/*.js, import() sob demanda).

    python tests/onda16.py                 (da raiz do repositório)
    python tests/onda16.py --so carga|economia|jogos|telas

Edge sem janela e Supabase falso; nada toca a produção. Confere carga sob demanda (cada jogo só
ao ser escolhido), economia (valores inválidos, saldo, pagamento único, cliques duplos), a conta
saldo = saldo inicial + soma dos resultados em cada jogo, limpeza de laços ao trocar de jogo e telas.
"""
import os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402
from onda6 import ok, espera, FALHAS, TOTAL, estouro  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
JOGOS = ['crash', 'mines', 'plinko', 'dice', 'keno', 'roulette', 'hilo']
RES = "performance.getEntriesByType('resource').map(e=>e.name).filter(n=>n.includes('/js/casino/')).map(n=>n.split('/js/casino/')[1].split('?')[0])"
BAL = "(()=>{petLoad20();return PET.coins})()"


def pagina(br, url, w=1440, h=900, mob=False):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    abrir_app(pg, url, 'player', w, h, mob)
    # o padrão guarda só 250 downloads: com o limite estourado, o registro de js/casino/ sumia
    pg.eval("performance.setResourceTimingBufferSize(3000)")
    # conta de laços: rAF e setInterval pendentes
    pg.eval("""(()=>{const R=new Set(),I=new Set(),r=window.requestAnimationFrame.bind(window),c=window.cancelAnimationFrame.bind(window),si=window.setInterval.bind(window),ci=window.clearInterval.bind(window);
      window.requestAnimationFrame=f=>{const id=r(t=>{R.delete(id);f(t)});R.add(id);return id};window.cancelAnimationFrame=id=>{R.delete(id);c(id)};
      window.setInterval=(f,m,...a)=>{const id=si(f,m,...a);I.add(id);return id};window.clearInterval=id=>{I.delete(id);ci(id)};
      window.__loops=()=>({raf:R.size,iv:I.size})})()""")
    return pg


def entrar(pg, coins=500):
    pg.eval("petLoad20();PET.coins=%d;petSave20(true)" % coins)
    pg.eval("T3.vilaOpen()")
    espera(pg, "T3.vila&&T3.vila.state()&&T3.vila.state().run", '[casa] a Vila abre', 20)
    pg.eval("T3.vila.go('cassino')")
    espera(pg, "T3.vila.state().scene==='cassino'&&!T3.vila.state().busy", '[casa] entra no Cassino', 20)
    pg.eval("T3.casaApostas.open()")
    espera(pg, "document.querySelectorAll('.ca-card').length===7", '[casa] o lobby mostra os 7 jogos', 20)


def limpa(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:4]))
    ruins = [w for w in pg.warnings if '[casa]' in w]
    ok(not ruins, '[%s] sem avisos da Casa' % tag, ' | '.join(ruins[:4]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def carga(br, url):
    pg = pagina(br, url)
    pg.eval("T3.vilaOpen()")
    espera(pg, "T3.vila.state()&&T3.vila.state().run", '[carga] Vila abre', 20)
    ok(pg.eval(RES) == [], '[carga] entrar na Vila não baixa nada da Casa', pg.eval(RES))
    pg.eval("T3.vila.go('cassino')")
    espera(pg, "T3.vila.state().scene==='cassino'&&!T3.vila.state().busy", '[carga] Cassino', 20)
    ok(pg.eval(RES) == [], '[carga] estar no Cassino não baixa nada da Casa', pg.eval(RES))
    ok(pg.eval("T3.vila.objects().some(o=>o.id==='casa-apostas')"), '[carga] a Casa de Apostas existe no Cassino')
    pg.eval("T3.casaApostas.open()")
    espera(pg, "document.querySelectorAll('.ca-card').length===7", '[carga] lobby', 20)
    ok(pg.eval(RES) == ['lobby.js'], '[carga] só o lobby é baixado ao entrar', pg.eval(RES))
    for g in JOGOS:
        pg.eval("[...document.querySelectorAll('.ca-card')][%d].click()" % JOGOS.index(g))
        espera(pg, "document.querySelector('.ca-stage [role=region] .ca-two')", '[carga] %s monta' % g, 10)
        baixados = sorted(pg.eval(RES))
        ok(baixados == sorted(['lobby.js'] + [x + '.js' for x in JOGOS[:JOGOS.index(g) + 1]]), '[carga] %s: só os jogos escolhidos foram baixados' % g, baixados)
        pg.eval("[...document.querySelectorAll('.ca-gamehead button')][0].click()")
        espera(pg, "document.querySelectorAll('.ca-card').length===7", '[carga] %s volta ao lobby' % g, 10)
    estouro(pg, 'casa')
    limpa(br, pg, 'carga')


def economia(br, url):
    pg = pagina(br, url)
    entrar(pg, 100)
    api = "T3.casaApostas.api()"
    ok(pg.eval("(async()=>{const a=T3.casaApostas.api(),t=await a.bet(2,'teste');await t.pay(6);const f=!!document.querySelector('.fxt-obolos');document.querySelector('.fxt-obolos')?.remove();await a.debit(4);return f})()"), '[economia] prêmio alto faz chover Óbolos')
    inval = pg.eval("""(async()=>{const a=%s,out=[];for(const v of [0,-5,NaN,1.5,'10',null,undefined,Infinity,1e12,1000])out.push(await a.bet(v,'x'));return out.map(x=>x===null)})()""" % api)
    ok(all(inval), '[economia] valores inválidos e acima do saldo são recusados', inval)
    ok(pg.eval(BAL) == 100, '[economia] recusas não mexem no saldo', pg.eval(BAL))
    r = pg.eval("""(async()=>{const a=%s,t=await a.bet(40,'x');const b1=PET.coins;const p=await Promise.all([t.pay(100),t.pay(100),t.pay(100)]);return[b1,PET.coins,p]})()""" % api)
    ok(r[0] == 60 and r[1] == 160 and sorted(r[2]) == [0, 0, 100], '[economia] o prêmio é pago uma única vez', r)
    r = pg.eval("""(async()=>{const a=%s;petLoad20();PET.coins=100;petSave20(true);const rs=await Promise.all([a.bet(100,'x'),a.bet(100,'x'),a.bet(100,'x')]);return[rs.map(x=>!!x),PET.coins]})()""" % api)
    ok(sorted(r[0]) == [False, False, True] and r[1] == 0, '[economia] três apostas simultâneas com saldo para uma: só uma passa e o saldo não fica negativo', r)
    pg.eval("T3.casaApostas.api().forfeit()")
    r = pg.eval("""(async()=>{const a=%s;petLoad20();PET.coins=50;petSave20(true);const t=await a.bet(50,'x');const h=a.hold();await a.forfeit();return[h,a.hold(),PET.coins,a.history('x')[0].net]})()""" % api)
    ok(r == [True, False, 0, -50], '[economia] rodada aberta segura a saída e abandonar perde a aposta', r)
    r = pg.eval("""(async()=>{const a=%s;petLoad20();PET.coins=10;petSave20(true);const c=await a.credit(-5),d=await a.credit(2.5),e=await a.debit(0),f=await a.debit(11);return[c,d,e,f,PET.coins]})()""" % api)
    ok(r == [False, False, False, False, 10], '[economia] debit/credit validam o valor', r)
    # barra de aposta: entradas ruins
    pg.eval("T3.casaApostas.open&&0")
    limpa(br, pg, 'economia')


def invariante(pg, tag, antes, n0):
    depois = pg.eval(BAL)
    soma = pg.eval("T3.casaApostas.api().history().slice(0,%d).reduce((s,r)=>s+r.net,0)" % (pg.eval("T3.casaApostas.api().history().length") - n0))
    ok(depois == antes + soma, '[%s] saldo final = saldo inicial + resultados registrados' % tag, (antes, depois, soma))
    ok(depois >= 0, '[%s] saldo nunca negativo' % tag, depois)


def abrir_jogo(pg, g):
    pg.eval("[...document.querySelectorAll('.ca-card')][%d].click()" % JOGOS.index(g))
    espera(pg, "document.querySelector('.ca-stage [role=region] .ca-two')", '[%s] monta' % g, 10)


def voltar(pg):
    pg.eval("[...document.querySelectorAll('.ca-gamehead button')][0].click()")
    espera(pg, "document.querySelectorAll('.ca-card').length===7", 'volta ao lobby', 10)


def setbet(pg, v):
    pg.eval("(()=>{const i=document.querySelector('.ca-bet input[type=text]');i.value='%s';i.dispatchEvent(new Event('input',{bubbles:true}))})()" % v)


def click_txt(pg, txt):
    return pg.eval("(()=>{const b=[...document.querySelectorAll('.ca-stage button')].find(b=>b.textContent.trim().startsWith(%r)&&!b.disabled);if(b){b.click();return true}return false})()" % txt)


def jogos(br, url):
    pg = pagina(br, url)
    entrar(pg, 2000)
    base = pg.eval("window.__loops()")
    for g in JOGOS:
        abrir_jogo(pg, g)
        antes = pg.eval(BAL)
        n0 = pg.eval("T3.casaApostas.api().history().length")
        setbet(pg, '10')
        if g == 'crash':
            pg.eval("document.querySelector('#cc-auto').value='1.05'")
            click_txt(pg, 'Apostar')
            click_txt(pg, 'Apostar')  # clique duplo: não pode debitar de novo
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[crash] a rodada termina (auto-cashout ou colapso)', 30)
            ok(pg.eval("T3.casaApostas.api().history().length") == n0 + 1, '[crash] clique duplo gera uma única rodada')
            espera(pg, "document.querySelectorAll('.ca-stage .ca-hist li').length>0", '[crash] histórico', 5)
        elif g == 'mines':
            pg.eval("document.querySelector('#cm-n').value='1'")
            click_txt(pg, 'Apostar')
            espera(pg, "!document.querySelector('.cm-c').disabled", '[mines] grade liberada', 10)
            pg.eval("document.querySelectorAll('.cm-c')[0].click();document.querySelectorAll('.cm-c')[0].click()")
            pg.pause(200)
            click_txt(pg, 'Retirar')
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[mines] rodada resolvida', 10)
        elif g == 'plinko':
            for _ in range(3):
                click_txt(pg, 'Soltar'); pg.pause(220)
            espera(pg, "T3.casaApostas.api().history().length>=%d" % (n0 + 3), '[plinko] as 3 esferas pousam', 20)
        elif g == 'dice':
            click_txt(pg, 'Rolar')
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[dice] rolou', 10)
        elif g == 'keno':
            click_txt(pg, 'Escolha rápida')
            click_txt(pg, 'Apostar')
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[keno] sorteio terminou', 15)
        elif g == 'roulette':
            pg.eval("document.querySelector('[data-k=\"n:17\"]').click();document.querySelector('[data-k=red]').click()")
            click_txt(pg, 'Girar')
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[roulette] roda parou', 20)
        elif g == 'hilo':
            click_txt(pg, 'Apostar')
            espera(pg, "!document.querySelector('.ch-opts button:not([disabled])')===false", '[hilo] opções liberadas', 5)
            pg.eval("(()=>{const b=document.querySelector('.ch-opts button:not([disabled])');b&&b.click()})()")
            pg.pause(700)
            if not click_txt(pg, 'Retirar'):
                pass
            espera(pg, "T3.casaApostas.api().history().length>%d" % n0, '[hilo] rodada resolvida', 8)
        pg.pause(300)
        invariante(pg, g, antes, n0)
        ok(pg.eval("T3.casaApostas.api().hold()") is False, '[%s] nenhuma rodada fica aberta' % g)
        voltar(pg)
        pg.pause(200)
        depois = pg.eval("window.__loops()")
        ok(depois['raf'] <= base['raf'] + 1 and depois['iv'] <= base['iv'], '[%s] sair do jogo solta rAF e intervalos' % g, (base, depois))
        ok(pg.eval("document.querySelectorAll('.ca-canvas').length") == 0, '[%s] o canvas sai do DOM' % g)
        ok(pg.eval("!document.getElementById('casaMinesCss')&&!document.getElementById('casaDiceCss')&&!document.getElementById('casaKenoCss')&&!document.getElementById('casaHiloCss')&&!document.getElementById('casaRoulCss')"), '[%s] estilos do jogo removidos' % g)
    # fechar a Casa solta tudo
    pg.eval("document.querySelector('#vlPanel .vl-x').click()")
    pg.pause(300)
    ok(pg.eval("document.querySelectorAll('.ca-root').length") == 0, '[casa] fechar a Casa remove a interface')
    fim = pg.eval("window.__loops()")
    ok(fim['raf'] <= base['raf'] + 1, '[casa] fechar a Casa não deixa laços', (base, fim))
    estouro(pg, 'casa jogos')
    limpa(br, pg, 'jogos')


def telas(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True), (768, 1024, False)]:
        pg = pagina(br, url, w, h, mob)
        entrar(pg, 800)
        tag = 'telas %d' % w
        estouro(pg, tag + ' lobby')
        for g in JOGOS:
            abrir_jogo(pg, g)
            pg.pause(250)
            estouro(pg, '%s %s' % (tag, g))
            alvo = pg.eval("[...document.querySelectorAll('.ca-stage button:not([disabled])')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<36}).map(b=>b.textContent.trim().slice(0,12)+':'+Math.round(b.getBoundingClientRect().height)).slice(0,5)")
            ok(not alvo, '[%s %s] alvos de toque >= 36px' % (tag, g), alvo)
            voltar(pg)
        limpa(br, pg, tag)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('carga', carga), ('economia', economia), ('jogos', jogos), ('telas', telas)):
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
