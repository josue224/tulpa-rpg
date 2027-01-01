"""Vigília das Formas: simulação (um robô vence as noites) e o jogo no navegador.

    python tests/onda27_vigilia.py            (da raiz do repositório)
    python tests/onda27_vigilia.py --capturas telas em tests/_saida/shots/onda27/

Edge sem janela e Supabase falso; nada toca a produção. O som não é ouvido.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda6 as base  # noqa: E402
from onda6 import ok, nova, estouro, abrir_jogo, fecha  # noqa: E402
from tulpa_cdp import SAIDA, REPO, Server, Browser  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda27')
CAPTURAS = '--capturas' in sys.argv

SIM = """(()=>{const V=T3.vigilia;const joga=(n,seed,bot,c)=>{const s=V.cria(n,seed,c);let k=0;while(!s.fim){if(bot&&k%4==0)V.robo(s);V.passo(s,1/20);k++;s.ev.length=0}return s};
 const r={};for(let n=1;n<=6;n++){let w=0,p=0;for(let i=1;i<=40;i++){if(joga(n,i*7919,true).fim==='vitoria')w++;if(joga(n,i*31,false).fim==='vitoria')p++}r[n]=[w,p]}
 let m=0;for(let i=1;i<=60;i++)if(joga(6,i,true,Object.fromEntries(V.IDS.map(x=>[x,20]))).fim==='vitoria')m++;r.max=m;
 const a=joga(3,99,true),b=joga(3,99,true);r.igual=a.t===b.t&&a.energia===b.energia;return r})()"""


def foto(pg, nome):
    if CAPTURAS:
        os.makedirs(SHOTS, exist_ok=True)
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def botao(pg, cod):
    pg.eval("MG.g.key(%s,true);MG.g.key(%s,false)" % (json.dumps(cod), json.dumps(cod)))
    pg.pause(350)


def arte(pg):
    meta = json.load(open(os.path.join(REPO, 'assets', 'vigilia', 'meta.json'), encoding='utf-8'))
    nomes = ['o_base', 'o_mesa', 'o_esq', 'o_dir', 'o_corredor', 'o_duto', 'o_portas', 'c07b', 'c07c', 'c07d']
    nomes += ['c%02d' % i for i in range(1, 11)]
    ids = pg.eval('T3.vigilia.IDS')
    nomes += ['p_' + i for i in ids] + ['s_' + i for i in ids]
    falta = [n for n in nomes if not os.path.exists(os.path.join(REPO, 'assets', 'vigilia', n + '.webp'))]
    ok(not falta, '[arte] todas as imagens existem', falta)
    ok(all(k in meta for k in ['o_base', 'o_mesa', 'spr', 'ppu'] + ['p_' + i for i in ids]), '[arte] meta.json completo')


def jogo(br, url, w, h, mob):
    tag = 'vigilia %d' % w
    pg = nova(br, url, 'master', w, h, mob)
    abrir_jogo(pg, 'vigilia', {'n': 1})
    pg.wait("MG.g.st().META&&MG.g.st().fase==='noite'", 15, 'arte carregada')
    pg.pause(4200)
    foto(pg, '%d-sala' % w)
    estouro(pg, tag)
    botao(pg, 'Enter')
    botao(pg, 'KeyA')
    botao(pg, 'KeyE')
    s = pg.eval("({p:MG.g.st().s.porta,l:MG.g.st().s.luz})")
    ok(s['p']['esq'] and s['l']['dir'], '[%s] porta e luz respondem' % tag, s)
    pg.pause(600)
    foto(pg, '%d-porta-luz' % w)
    botao(pg, 'KeyA')
    botao(pg, 'KeyE')
    botao(pg, 'Space')
    ok(pg.eval("MG.g.st().s.monitor"), '[%s] monitor sobe' % tag)
    for d, cam in [('Digit1', 'c01'), ('Digit2', 'c02'), ('Digit7', 'c07'), ('Digit8', 'c08'), ('Digit9', 'c09')]:
        botao(pg, d)
        ok(pg.eval("MG.g.st().s.cam") == cam, '[%s] câmera %s' % (tag, cam))
        foto(pg, '%d-%s' % (w, cam))
    botao(pg, 'Space')
    botao(pg, 'KeyS')
    ok(pg.eval("MG.g.st().s.mascara"), '[%s] máscara' % tag)
    foto(pg, '%d-mascara' % w)
    botao(pg, 'KeyS')
    # visitas nas aberturas
    pg.eval("(()=>{const s=MG.g.st().s;s.niv.bento=s.niv.lila=1;s.a.bento.at='porta_esq';s.a.bento.e=99;s.a.lila.at='porta_dir';s.a.lila.e=99;s.a.estanho.at='corr_perto';s.niv.estanho=1;s.a.estanho.t=99;s.niv.nina=1;s.a.nina.at='no_duto';s.a.nina.e=99})()")
    pg.eval("MG.g.key('KeyQ',true);MG.g.key('KeyE',true);MG.g.key('KeyF',true);MG.g.key('KeyW',true)")
    pg.pause(700)
    foto(pg, '%d-visitas' % w)
    pg.eval("MG.g.key('KeyF',false);MG.g.key('KeyW',false)")
    # guarda a partida e volta
    ok(pg.eval("(()=>{const o=MG.g.getState();return!!o&&MG.g.restoreState(JSON.parse(JSON.stringify(o)))})()"), '[%s] salva e restaura' % tag)
    # susto e derrota
    pg.eval("(()=>{const s=MG.g.st().s;s.a.bento.e=.1;s.porta.esq=false})()")
    pg.wait("MG.g.st().fase==='susto'", 8, 'susto')
    pg.pause(500)
    foto(pg, '%d-susto' % w)
    pg.wait("MG.over", 10, 'fim')
    foto(pg, '%d-fim' % w)
    # vitória
    abrir_jogo(pg, 'vigilia', {'n': 1})
    pg.wait("MG.g.st().META&&MG.g.st().fase==='noite'", 15, 'arte carregada')
    pg.eval("MG.g.st().s.t=359.5")
    pg.wait("MG.g.st().fase==='seis'", 8, '6 AM')
    pg.pause(3200)
    foto(pg, '%d-6am' % w)
    pg.wait("MG.over", 12, 'fim')
    ok(pg.eval("!!ARC.ach.vg_n1&&!!ARC.ach.vg_econ"), '[%s] conquistas da vitória' % tag, pg.eval("Object.keys(ARC.ach).join()"))
    # noite personalizada
    pg.eval("localStorage.setItem('tulpa_vig_'+uid3(),JSON.stringify({max:6,feitas:{1:1,5:1},sustos:{}}))")
    abrir_jogo(pg, 'vigilia', {'n': 7})
    pg.wait("MG.g.st().fase==='niveis'", 8, 'personalizada')
    pg.pause(600)
    foto(pg, '%d-personalizada' % w)
    botao(pg, 'Enter')
    ok(pg.eval("MG.g.st().fase==='noite'&&MG.g.st().s.custom"), '[%s] personalizada começa' % tag)
    pg.eval("(()=>{try{mgLeaveRoom()}catch(e){}})()")
    fecha(br, pg, tag)


def main():
    srv, br = Server(), Browser()
    try:
        pg = nova(br, srv.url, 'master')
        pg.eval("T3.arcLoader.ensureGame('vigilia')", 30)
        r = pg.eval(SIM, 120)
        minimo = {'1': 40, '2': 38, '3': 38, '4': 38, '5': 32, '6': 18}
        for n, m in minimo.items():
            ok(r[n][0] >= m and r[n][1] == 0, '[sim] noite %s: robô vence (%d/40) e parado perde' % (n, r[n][0]), r[n])
        ok(r['max'] < 30, '[sim] tudo no 20 é bem difícil', r['max'])
        ok(r['igual'], '[sim] mesma semente, mesma noite')
        arte(pg)
        fecha(br, pg, 'sim')
        for w, h, mob in [(1440, 900, False), (390, 844, True)]:
            try:
                jogo(br, srv.url, w, h, mob)
            except Exception as e:
                traceback.print_exc()
                ok(False, 'vigilia %d' % w, e)
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (base.TOTAL[0], len(base.FALHAS)))
    for f in base.FALHAS:
        print(' -', f)
    sys.exit(1 if base.FALHAS else 0)


if __name__ == '__main__':
    main()
