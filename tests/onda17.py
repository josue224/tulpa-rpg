"""Vila do Perseus: Área Casual x Casa de Apostas, mesas PvP (lance fixo, pote, custódia),
tutoriais de todos os jogos e Guarda-Memória.

    python tests/onda17.py                 (da raiz do repositório)
    python tests/onda17.py --so casual|pvp|tutoriais|memoria

Edge sem janela e Supabase falso; nada toca a produção. Duas páginas (Mestre anfitrião e
jogadora convidada); o próprio teste leva as mensagens de tempo real entre elas.
"""
import os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tulpa_cdp  # noqa: E402
from tulpa_cdp import Server, Browser  # noqa: E402
tulpa_cdp.COM_TUTORIAIS = True  # esta suíte testa o próprio tutorial
from onda6 import ok, espera, FALHAS, TOTAL, nova, fecha, Sala  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
BAL = "(()=>{petLoad20();return PET.coins})()"


def saldo(pg, v):
    pg.eval("petLoad20();PET.coins=%d;petSave20(true)" % v)


def casual(br, url):
    pg = nova(br, url, 'master')
    ok(pg.eval("BETG30.length>=20"), '[casual] a lista de jogos com aposta cobre os jogos competitivos', pg.eval("BETG30.length"))
    ok(pg.eval("betOk30({mode:'multi',casa:1,g:BETG30[0]})") is True, '[casual] sala da Casa aceita aposta')
    ok(pg.eval("betOk30({mode:'multi',g:BETG30[0]})") is False, '[casual] sala casual nunca aposta')
    ok(pg.eval("betOk30({mode:'ai',casa:1,g:BETG30[0]})") is False, '[casual] contra o Perseus nunca aposta')
    ok(pg.eval("T3.casaPvp.games().length>=10"), '[casual] a Casa lista os jogos PvP', pg.eval("T3.casaPvp.games().length"))
    ok(pg.eval("T3.casaPvp.games().every(g=>GAMES12[g.id])"), '[casual] só jogos existentes')
    fecha(br, pg, 'casual')


def pvp(br, url):
    s = Sala(br, url)
    h, g = s.h, s.g
    saldo(h, 300)
    saldo(g, 300)
    h.eval("T3.casaPvp.create({g:'velha',bet:50,max:2})")
    s.ate(h, "MG.room&&MG.room.casa===1&&MG.room.bet===50&&MG.view==='lobby'", '[pvp] anfitrião cria a mesa e cai na sala de espera', 20)
    ok(h.eval(BAL) == 300, '[pvp] criar a mesa não cobra nada', h.eval(BAL))
    ok(h.eval("MG.room.bots===false"), '[pvp] mesa sem bots')
    s.ate(g, "T3.casaPvp.tables().length===1", '[pvp] a mesa aparece no salão da convidada', 15)
    ok(g.eval("T3.casaPvp.tables()[0].bet") == 50, '[pvp] o salão mostra o lance')
    g.eval("T3.casaPvp.join(T3.casaPvp.tables()[0].id)")
    s.ate(g, "MG.room&&MG.room.casa===1&&MG.view==='lobby'", '[pvp] convidada senta', 15)
    s.ate(h, "MG.room.players.length===2", '[pvp] anfitrião vê as duas pessoas', 10)
    ok(h.eval("document.getElementById('mgStart').disabled") is True, '[pvp] começar bloqueado sem Pronto')
    h.eval("document.getElementById('cpReady').click()")
    s.passa(300)
    ok(h.eval("document.getElementById('mgStart').disabled") is True, '[pvp] com só um Pronto continua bloqueado')
    # mudar o lance zera todos os Prontos
    h.eval("document.querySelector('.cp-chips [data-v=\"25\"]').click()")
    s.ate(g, "MG.room.bet===25", '[pvp] convidada vê o lance novo', 10)
    ok(h.eval("Object.keys(MG.room.rdy||{}).length") == 0, '[pvp] mudar o lance zera os Prontos')
    s.ate(g, "!!document.querySelector('.cp-warn')", '[pvp] a convidada é avisada da mudança', 6)
    # lance inválido
    for v in ('0', '-5', '1.5', 'abc', '999999999'):
        h.eval("document.getElementById('cpBet').value=%r;document.getElementById('cpSet').click()" % v)
        ok(h.eval("MG.room.bet") == 25, '[pvp] lance %r é recusado' % v)
    # saldo insuficiente impede o Pronto
    saldo(g, 10)
    g.eval("document.getElementById('cpReady')&&document.getElementById('cpReady').click()")
    s.passa(300)
    ok(not h.eval("(MG.room.rdy||{})[MG.room.players[1].u]"), '[pvp] sem saldo não dá Pronto')
    saldo(g, 300)
    s.passa(200)
    g.eval("document.getElementById('cpReady').click()")
    h.eval("document.getElementById('cpReady').click()")
    s.ate(h, "!document.getElementById('mgStart').disabled", '[pvp] todos prontos libera o começo', 10)
    ok(h.eval(BAL) == 300 and g.eval(BAL) == 300, '[pvp] Pronto não cobra', (h.eval(BAL), g.eval(BAL)))
    h.eval("document.getElementById('mgStart').click()")
    s.ate(h, "MG.view==='game'&&MG.room.st==='play'", '[pvp] a partida começa', 15)
    s.ate(g, "MG.view==='game'", '[pvp] convidada na partida', 15)
    s.passa(500)
    ok(h.eval(BAL) == 275 and g.eval(BAL) == 275, '[pvp] o lance (25) sai de cada saldo uma vez ao começar', (h.eval(BAL), g.eval(BAL)))
    ok(h.eval("!!document.querySelector('.cp-pot')"), '[pvp] o pote aparece durante a partida')
    ok(h.eval("document.querySelector('.cp-pot').textContent.includes('50')"), '[pvp] pote = 2 x 25', h.eval("document.querySelector('.cp-pot').textContent"))
    # a convidada sai no meio: perde o lance e o anfitrião vence por W.O. levando o pote
    g.eval("mgLeaveRoom();mgClose()")
    s.ate(h, "MG.over||document.querySelector('#mgOver')", '[pvp] W.O.: resultado aparece para o anfitrião', 15)
    s.passa(400)
    ok(325 <= h.eval(BAL) <= 340, '[pvp] o vencedor por W.O. leva o pote (275+50, mais o prêmio comum)', h.eval(BAL))
    ok(g.eval(BAL) == 275, '[pvp] quem desistiu perde o lance', g.eval(BAL))
    ok(h.eval("!!document.querySelector('#mgOver .cp-res')"), '[pvp] cartão de resultado com o lucro')
    ok(h.eval("[...document.querySelectorAll('#mgOver .mg-lbtn button')].some(b=>b.textContent.includes('Revanche'))"), '[pvp] botão de revanche')
    ok(h.eval("T3.casaPvp.recent().length>=1"), '[pvp] histórico recente registra a partida')
    fecha(br, h, 'pvp host')
    fecha(br, g, 'pvp guest')


def tutoriais(br, url):
    pg = nova(br, url, 'master')
    ids = pg.eval("Object.keys(GAMES12)")
    sem = [i for i in ids if not pg.eval("(()=>{try{return !!T3.tuto.open&&true}catch(e){return false}})()")]
    ok(not sem, '[tuto] API existe')
    faltam = pg.eval("""(()=>{const bad=[];for(const id of Object.keys(GAMES12)){T3.tuto.open(id,{nopause:true});const m=document.querySelector('.tt-box');
      const t=m?m.textContent:'';if(!/Objetivo/i.test(t)||!/Controle|Como jogar/i.test(t)||!/Recompensa|Risco/i.test(t))bad.push(id);T3.tuto.close()}return bad})()""")
    ok(not faltam, '[tuto] todo jogo tem os três blocos', faltam)
    pg.eval("localStorage.clear()")
    ok(pg.eval("T3.tuto.seen('termo')") is False, '[tuto] ainda não visto')
    pg.eval("T3.tuto.mark('termo')")
    ok(pg.eval("T3.tuto.seen('termo')") is True, '[tuto] marcado como visto')
    fecha(br, pg, 'tutoriais')


def memoria(br, url):
    pg = nova(br, url, 'master')
    pg.eval("T3.vilaOpen()")
    espera(pg, "T3.gm&&T3.vila&&T3.vila.state()&&T3.vila.state().run", '[memoria] Vila e Guarda-Memória carregam', 20)
    pg.eval("T3.gm.clear()")
    ok(pg.eval("T3.gm.get()") in (None, False), '[memoria] começa sem ponto salvo', pg.eval("T3.gm.get()"))
    pg.eval("T3.gm.save('teste')")
    pg.eval("T3.gm.clear()")
    ok(pg.eval("T3.gm.get()") in (None, False), '[memoria] limpar remove o ponto')
    fecha(br, pg, 'memoria')


def memoria2(br, url):
    from onda16 import pagina, entrar
    pg = pagina(br, url)
    entrar(pg, 500)
    pg.eval("T3.gm.clear()")
    # rodada solo aberta na Casa (lance 40) e o Mestre encerra o Intervalo: guarda, fecha e devolve
    pg.eval("(async()=>{window.__t=await T3.casaApostas.api().bet(40,'crash')})()")
    pg.wait("window.__t", 5, 'bilhete')
    ok(pg.eval(BAL) == 460, '[memoria] lance debitado uma vez', pg.eval(BAL))
    pg.eval("T3.gm.save('interval');T3.gm.hold=true;T3.vila.close('interval');T3.gm.hold=false")
    pg.pause(400)
    s = pg.eval("T3.gm.get()")
    ok(s and s.get('tickets'), '[memoria] o ponto guarda a rodada aberta', s)
    ok(pg.eval(BAL) == 460, '[memoria] guardar não devolve nem cobra de novo', pg.eval(BAL))
    ok(pg.eval("!document.getElementById('mgRoot')||!document.getElementById('mgRoot').classList.contains('open')"), '[memoria] Arcade/Vila fechados depois do Intervalo')
    # reabre a Vila: aparece a oferta
    pg.eval("T3.vilaOpen()")
    espera(pg, "[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Retomar de onde parou'))", '[memoria] a oferta Retomar aparece', 20)
    ok(pg.eval("[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Entrar normalmente'))"), '[memoria] opção Entrar normalmente')
    pg.eval("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Retomar de onde parou')).click()")
    pg.pause(1500)
    ok(pg.eval("T3.gm.get()") is None, '[memoria] o ponto é consumido ao retomar')
    ok(pg.eval(BAL) == 460, '[memoria] retomar não cobra de novo', pg.eval(BAL))
    # segunda vez: Entrar normalmente abandona a rodada (dois toques)
    pg.eval("T3.vila.close('x')")
    pg.eval("(async()=>{petLoad20();PET.coins=500;petSave20(true)})()")
    fecha(br, pg, 'memoria2')


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('casual', casual), ('pvp', pvp), ('tutoriais', tutoriais), ('memoria', memoria), ('memoria2', memoria2)):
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
