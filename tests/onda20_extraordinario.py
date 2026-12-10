"""Fase 3 · Evolução Extraordinária: jogos novos, melhorias do Arcade e o que veio depois.

    python tests/onda20_extraordinario.py            (da raiz do repositório)
    python tests/onda20_extraordinario.py --so arcade|sinal|arena|vinteum|ritmo|modos|memoria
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
    ok(meta == 42, '[arcade] 42 jogos', meta)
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


ROTEIROS = [('arcade', arcade), ('sinal', sinal), ('arena', arena), ('vinteum', vinteum), ('ritmo', ritmo), ('modos', modos), ('memoria', memoria)]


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
