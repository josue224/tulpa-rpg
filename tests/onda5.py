"""Mapa tático: menu do token só com dois cliques, seleção e movimento em grupo, copiar/colar/duplicar
(token de jogador é único) e visão por sala com a porta aberta.

    python tests/onda5.py                 (da raiz do repositório)
    python tests/onda5.py --so menu|grupo|combate|copiar|visao|jogador|janela
    python tests/onda5.py --capturas      salva as telas em tests/_saida/shots/onda5/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. 1440x900 (mouse) e 390x844 (toque), como Mestre e como jogador. Cliques, toques,
arrastos e teclas são eventos reais do navegador.
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda5')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
FALHAS, TOTAL = [], [0]
TELAS = [(1440, 900, False), (390, 844, True)]
CTRL, SHIFT = 2, 8
C = 70  # lado do quadrado do mapa em branco, em pixels do mapa


def ok(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, str(det)[:600]))
    return bool(cond)


def espera(pg, expr, nome, t=8):
    try:
        pg.wait(expr, t, nome)
        return ok(True, nome)
    except Falha as e:
        return ok(False, nome, e)


def nova(br, url, role, w, h, mob):
    pg = br.page()
    pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce' if mob else 'no-preference'}]})
    abrir_app(pg, url, role, w, h, mob)
    pg.eval("document.querySelector('#appRail60 [data-id=mesa]').click()")
    pg.wait("viewKey()==='hub:table'&&M6.loaded&&MAP7.cv&&document.querySelector('#mesaHud')", 10, 'abrir a Mesa')
    pg.pause(300)
    pg.eval("T3.resShown()&&T3.mesaHud.toggleRes()")
    # o guia do mapa em branco fica no centro e cobriria os tokens de teste
    pg.eval("(()=>{const s=document.createElement('style');s.textContent='.map-guide20{display:none!important}';document.head.appendChild(s)})()")
    return pg


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def tela(pg, tag, nome):
    pg.frames(3)
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], '[%s] sem estouro horizontal em %s' % (tag, nome), ov)
    if CAPTURAS:
        pg.shot(os.path.join(SHOTS, '%s-%s.png' % (tag, nome)))


def alvos(pg, sel, tag):
    r = pg.eval("""[...document.querySelectorAll(%s)].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return[e.dataset.sb||e.textContent.trim().slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[1]<43.5||x[2]<43.5)""" % json.dumps(sel))
    ok(not r, '[%s] alvos de 44 px em %s' % (tag, sel), r)


# ------------------------------------------------------------------ cena e ponteiro
class Cena:
    """uma página na Mesa; coordenadas em quadrados do mapa"""

    def __init__(self, pg, mob):
        self.pg, self.mob, self.j = pg, mob, pg.eval

    def camera(self, cx=11, cy=8):
        z = 2.5 if self.mob else 1.5
        self.j("(()=>{MAP7.stage.scrollIntoView({block:'center'});T3.mapCam({x:%f,y:%f,z:%f});mapDraw7()})()" % (cx * C / 2100, cy * C / 1260, z))
        self.pg.pause(120)

    def xy(self, cx, cy):
        """ponto da tela do centro do quadrado (cx,cy) — aceita frações"""
        r = self.j("""(()=>{const [sx,sy]=T3.w2s(%f,%f),r=MAP7.cv.getBoundingClientRect(),x=r.left+sx,y=r.top+sy,e=document.elementFromPoint(x,y);return{x,y,livre:e===MAP7.cv,topo:e&&(e.id||e.className)}})()"""
                   % ((cx + .5) * C, (cy + .5) * C))
        if not r['livre']:
            raise Falha('quadrado (%s,%s) coberto por %s' % (cx, cy, r['topo']))
        return r['x'], r['y']

    def tok(self, tid):
        return self.j("(()=>{const t=M6.state.tokens.find(t=>t.id===%s);return t?{x:t.x,y:t.y,s:t.s||1,charId:t.charId}:null})()" % json.dumps(tid))

    def pos(self, *ids):
        return [None if not t else (t['x'], t['y']) for t in map(self.tok, ids)]

    def mouse(self, tipo, x, y, buttons=0, mods=0, count=1):
        self.pg.call('Input.dispatchMouseEvent', {'type': tipo, 'x': x, 'y': y, 'button': 'left' if tipo != 'mouseMoved' or buttons else 'none', 'buttons': buttons, 'clickCount': count, 'modifiers': mods})

    def toque(self, tipo, pontos):
        self.pg.call('Input.dispatchTouchEvent', {'type': tipo, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pontos)]})

    def clique(self, cx, cy, mods=0):
        x, y = self.xy(cx, cy)
        if self.mob:
            self.toque('touchStart', [(x, y)])
            self.toque('touchEnd', [])
        else:
            self.mouse('mouseMoved', x, y)
            self.mouse('mousePressed', x, y, 1, mods)
            self.mouse('mouseReleased', x, y, 0, mods)
        self.pg.pause(50)

    def duplo(self, cx, cy):
        self.clique(cx, cy)
        self.clique(cx, cy)
        self.pg.pause(120)

    def arrasta(self, de, ate, mods=0, passos=14, solta=True):
        x0, y0 = self.xy(*de)
        r = self.j("(()=>{const [a,b]=T3.w2s(0,0),[c]=T3.w2s(%d,0);return c-a})()" % C)  # lado do quadrado na tela
        x1, y1 = x0 + (ate[0] - de[0]) * r, y0 + (ate[1] - de[1]) * r
        if self.mob:
            self.toque('touchStart', [(x0, y0)])
        else:
            self.mouse('mouseMoved', x0, y0)
            self.mouse('mousePressed', x0, y0, 1, mods)
        for i in range(1, passos + 1):
            x, y = x0 + (x1 - x0) * i / passos, y0 + (y1 - y0) * i / passos
            if self.mob:
                self.toque('touchMove', [(x, y)])
            else:
                self.mouse('mouseMoved', x, y, 1, mods)
        self.pg.frames(2)
        if solta:
            if self.mob:
                self.toque('touchEnd', [])
            else:
                self.mouse('mouseReleased', x1, y1, 0, mods)
        self.pg.pause(120)

    def tecla(self, key, code, vk, mods=0, text=None):
        self.pg.key(key, code, vk, mods, text)
        self.pg.pause(120)

    def menu(self):
        return self.j("(()=>{const m=document.getElementById('mapMenu');return{menu:!!m&&!m.hidden,card:!!document.querySelector('.npc-card')}})()")

    def fecha_menu(self):
        self.j("(()=>{mapMenu7(null);document.querySelector('.npc-card .npc-x')?.click()})()")

    def sel(self):
        return sorted(self.j("T3.sel.get()"))

    def estado(self, patch):
        self.j("T3.mesaSet(%s)" % json.dumps(patch))
        self.pg.pause(150)

    def salvo(self):
        self.pg.wait("!M6.saveTimer&&JSON.stringify(__fake.db.campaign_store.find(x=>x.key==='state').value.tokens)===JSON.stringify(M6.state.tokens)", 8, 'estado gravado')

    def toasts(self):
        return self.j("[...document.querySelectorAll('#toast,.toast,#t3Toast,[class*=toast]')].map(e=>e.textContent).join(' | ')")


NPC = {'n': 'Guarda', 'r': 'hostile', 'c': '#a8553a', 'g': 'G', 'pub': 'porta dos fundos', 'hid': False, 'im': 0}


def tk(i, cid, x, y, **kw):
    d = {'id': i, 'charId': cid, 'x': x, 'y': y, 's': 1, 'a': 0}
    d.update(kw)
    return d


def base_tokens():
    """jogadores à esquerda; Sombra (ficha do Mestre) e dois NPCs rápidos no meio"""
    return [tk('tk-1', 'ch-1', 8, 6), tk('tk-2', 'ch-2', 8, 10),
            tk('tk-3', 'ch-3', 10, 7), tk('n1', 'npc:n1', 10, 8, npc=dict(NPC)),
            tk('n2', 'npc:n2', 13, 9, npc=dict(NPC, n='Cofre', g='📦', r='neutral'))]


def monta(c, toks=None, **extra):
    patch = {'tokens': toks or base_tokens(), 'geo': {}, 'fog': {'on': False, 'open': []}}
    patch.update(extra)
    c.estado(patch)
    c.camera()
    c.j("T3.sel.multi(false);T3.sel.set([])")
    c.pg.pause(500)


def parede(i, a, b, door=None):
    w = {'id': i, 'a': [a[0] * C, a[1] * C], 'b': [b[0] * C, b[1] * C]}
    if door is not None:
        w['door'] = {'open': door, 'locked': False}
    return w


def duas_salas(aberta):
    """sala A: x 6..11; sala B: x 11..16; porta de um quadrado na parede comum, linha 7"""
    walls = [parede('a-n', (6, 5), (16, 5)), parede('a-s', (6, 10), (16, 10)), parede('a-o', (6, 5), (6, 10)), parede('b-l', (16, 5), (16, 10)),
             parede('m1', (11, 5), (11, 7)), parede('porta', (11, 7), (11, 8), aberta), parede('m2', (11, 8), (11, 10))]
    ret = lambda x0, x1: [[x0 * C, 5 * C], [x1 * C, 5 * C], [x1 * C, 10 * C], [x0 * C, 10 * C]]
    rooms = [{'id': 'sa', 'name': 'Sala A', 'pts': ret(6, 11), 'open': False, 'reset': 0}, {'id': 'sb', 'name': 'Sala B', 'pts': ret(11, 16), 'open': False, 'reset': 0}]
    return {'~blank': {'walls': walls, 'rooms': rooms, 'lamps': [], 'sws': [], 'dark': False}}


def combate(pg, ordem, vez=0, ativo=True):
    pg.eval("""(()=>{const r=__fake.db.campaign_runtime[0];r.combat_state=%s?{active:true,phase:'active',round:1,turnIndex:%d,
      order:%s.map(id=>({characterId:id,name:id,done:false})),participants:%s.map(id=>({characterId:id,name:id,rolled:true}))}:{};__fake.emit('campaign_runtime','UPDATE',r)})()"""
            % ('true' if ativo else 'false', vez, json.dumps(ordem), json.dumps(ordem)))
    pg.wait("!!(camp3().combat&&camp3().combat.active)===%s" % ('true' if ativo else 'false'), 8, 'combate ' + ('ativo' if ativo else 'encerrado'))
    pg.pause(700)


# ------------------------------------------------------------------ 1. menu só com dois cliques
def menu(br, url):
    for w, h, mob in TELAS:
        tag = '%d-menu' % w
        pg = nova(br, url, 'master', w, h, mob)
        c = Cena(pg, mob)
        monta(c)
        c.clique(10, 7)
        pg.pause(200)
        r = c.menu()
        ok(not r['menu'] and not r['card'] and c.j("MAP7.sel==='tk-3'"), '[%s] um clique só seleciona a ficha' % tag, r)
        pg.pause(500)
        c.duplo(10, 7)
        r = c.menu()
        ok(r['menu'] and c.j("!!document.querySelector('#mapMenu [data-dup]')&&document.getElementById('mapMenu').getAttribute('role')==='dialog'"), '[%s] dois cliques abrem o menu, com Duplicar Token' % tag, r)
        pg.pause(400)
        ok(c.j("M6.state.tokens.length") == 5 and c.menu()['menu'], '[%s] o segundo toque não aciona um botão do menu' % tag, c.j("M6.state.tokens.length"))
        tela(pg, tag, 'menu')
        if mob:
            alvos(pg, '#mapMenu [data-dup]', tag)
        c.fecha_menu()
        pg.pause(500)
        c.clique(10, 8)
        r = c.menu()
        ok(not r['menu'] and not r['card'], '[%s] um clique no NPC não abre o card' % tag, r)
        pg.pause(500)
        c.duplo(10, 8)
        ok(c.menu()['card'] and c.j("!!document.querySelector('.npc-card [data-act=dup]')"), '[%s] dois cliques abrem o card do NPC, com Duplicar' % tag)
        tela(pg, tag, 'card')
        pg.pause(500)
        c.clique(7, 8)
        ok(not c.menu()['card'], '[%s] um clique fora fecha o card' % tag)
        # dois cliques em tokens diferentes não contam
        pg.pause(500)
        c.clique(10, 7)
        c.clique(10, 8)
        r = c.menu()
        ok(not r['menu'] and not r['card'], '[%s] um clique em cada token não abre menu' % tag, r)
        # cliques separados no tempo não contam
        pg.pause(600)
        c.clique(10, 7)
        pg.pause(600)
        c.clique(10, 7)
        ok(not c.menu()['menu'], '[%s] dois cliques separados não abrem menu' % tag)
        # arrastar não abre, nem o clique logo depois
        pg.pause(500)
        c.clique(10, 7)
        c.arrasta((10, 7), (12, 7))
        ok(c.pos('tk-3') == [(12, 7)] and not c.menu()['menu'], '[%s] arrastar move e não abre o menu' % tag, c.pos('tk-3'))
        c.clique(12, 7)
        ok(not c.menu()['menu'], '[%s] clique logo depois do arrasto não abre o menu' % tag)
        # pinça no meio de um arrasto desfaz o arrasto
        if mob:
            pg.pause(500)
            x, y = c.xy(12, 7)
            x2, y2 = c.xy(8, 8)
            c.toque('touchStart', [(x, y)])
            c.toque('touchMove', [(x + 20, y)])
            c.toque('touchMove', [(x + 45, y)])
            c.toque('touchStart', [(x + 45, y), (x2, y2)])
            c.toque('touchEnd', [])
            pg.pause(250)
            r = c.j("({live:!!MAP7.live['tk-3'],z:MAP7.cam.z})")
            ok(c.pos('tk-3') == [(12, 7)] and not r['live'] and not c.menu()['menu'], '[%s] pinça cancela o arrasto sem mover nem abrir menu' % tag, [r, c.pos('tk-3')])
            c.camera()
        # régua: dois toques no token não abrem menu
        c.j("document.querySelector('#mapTools [data-mt=ruler]').click()")
        pg.pause(500)
        c.duplo(12, 7)
        ok(not c.menu()['menu'], '[%s] com a régua, dois cliques não abrem menu' % tag)
        c.j("document.querySelector('#mapTools [data-mt=move]').click()")
        # teclado
        c.j("T3.sel.set([]);MAP7.sel=null;MAP7.cv.focus()")
        c.tecla('.', 'Period', 190, text='.')
        s1 = c.j("MAP7.sel")
        c.tecla('.', 'Period', 190, text='.')
        s2 = c.j("MAP7.sel")
        c.tecla(',', 'Comma', 188, text=',')
        ok(s1 and s2 and s1 != s2 and c.j("MAP7.sel") == s1, '[%s] ponto e vírgula trocam de token' % tag, [s1, s2])
        c.j("T3.sel.set(['tk-3']);MAP7.cv.focus()")
        c.tecla('Enter', 'Enter', 13, text='\r')
        r = c.j("({m:!document.getElementById('mapMenu').hidden,f:document.getElementById('mapMenu').contains(document.activeElement)})")
        ok(r['m'] and r['f'], '[%s] Enter abre o menu e leva o foco' % tag, r)
        c.tecla('Escape', 'Escape', 27)
        ok(c.j("document.getElementById('mapMenu').hidden&&document.activeElement===MAP7.cv"), '[%s] Esc fecha e devolve o foco ao mapa' % tag)
        c.tecla('m', 'KeyM', 77, text='m')
        ok(c.menu()['menu'], '[%s] M abre o menu' % tag)
        c.tecla('Escape', 'Escape', 27)
        c.j("T3.sel.set(['n1']);MAP7.cv.focus()")
        c.tecla('Enter', 'Enter', 13, text='\r')
        ok(c.j("!!document.activeElement.closest('.npc-card')"), '[%s] Enter no NPC abre o card com foco' % tag)
        c.tecla('Escape', 'Escape', 27)
        ok(not c.menu()['card'] and c.j("document.activeElement===MAP7.cv"), '[%s] Esc fecha o card' % tag)
        # traçando a rota de um inimigo, Enter só conclui a rota
        c.j("T3.sel.set(['tk-3']);AI22.routeFor='ch-3';AI22.route=[];MAP7.cv.focus()")
        c.tecla('Enter', 'Enter', 13, text='\r')
        ok(c.j("!AI22.routeFor&&document.getElementById('mapMenu').hidden"), '[%s] Enter ao traçar rota não abre o menu' % tag)
        fecha(br, pg, tag)


# ------------------------------------------------------------------ 2. grupo
def grupo(br, url):
    for w, h, mob in TELAS:
        tag = '%d-grupo' % w
        pg = nova(br, url, 'master', w, h, mob)
        c = Cena(pg, mob)
        monta(c)
        ok(c.j("!!document.querySelector('#mapTools [data-mt=multi]')"), '[%s] botão de seleção múltipla na barra do mapa' % tag)
        if mob:
            c.j("document.querySelector('#mapTools [data-mt=multi]').click()")
            pg.pause(200)
            c.clique(10, 7)
            c.clique(10, 8)
        else:
            c.clique(10, 7)
            c.clique(10, 8, SHIFT)
        ok(c.sel() == ['n1', 'tk-3'], '[%s] %s soma tokens à seleção' % (tag, 'toque no modo ▣' if mob else 'Shift + clique'), c.sel())
        r = c.j("""(()=>{const b=document.querySelector('#mapStage>.sel-bar');if(!b||b.hidden)return null;const R=b.getBoundingClientRect(),S=MAP7.stage.getBoundingClientRect();
          return{t:b.querySelector('b').textContent,dentro:R.left>=S.left-1&&R.right<=S.right+1&&R.top>=S.top-1&&R.bottom<=S.bottom+1,frac:R.height/S.height,sel:MAP7.sel}})()""")
        ok(r and r['t'] == '2 selecionados' and r['dentro'] and r['frac'] < .4 and r['sel'] is None, '[%s] barra da seleção dentro do mapa, sem tomar a tela' % tag, r)
        alvos(pg, '.sel-bar .sel-btn', tag)
        tela(pg, tag, 'selecao')
        if mob:
            c.clique(10, 8)
            ok(c.sel() == ['tk-3'], '[%s] tocar de novo desmarca' % tag, c.sel())
            c.clique(10, 8)
        # mover o grupo: uma gravação só, formação mantida
        c.salvo()
        n0 = c.j("__fake.stats.byTable['campaign_store:upsert']||0")
        c.j("__fake.outbox.length=0")
        pg.pause(500)
        c.arrasta((10, 7), (12, 6))
        p = c.pos('tk-3', 'n1', 'n2')
        ok(p == [(12, 6), (12, 7), (13, 9)], '[%s] grupo andou junto, mantendo a formação' % tag, p)
        pg.pause(600)
        r = c.j("""({g:(__fake.stats.byTable['campaign_store:upsert']||0),toks:__fake.outbox.filter(m=>m.type==='bc'&&m.payload.t==='toks').length,um:__fake.outbox.filter(m=>m.type==='bc'&&m.payload.t==='tok').length})""")
        ok(r['g'] - n0 == 1 and r['toks'] >= 1 and r['um'] == 0, '[%s] uma gravação e avisos em lote (sem um por token)' % tag, [n0, r])
        ok(not c.menu()['menu'] and c.sel() == ['n1', 'tk-3'], '[%s] arrastar o grupo não abre menu nem perde a seleção' % tag, c.sel())
        # desfazer
        c.tecla('z', 'KeyZ', 90, CTRL) if not mob else c.j("document.querySelector('.sel-bar [data-sb=undo]').click()")
        pg.pause(200)
        ok(c.pos('tk-3', 'n1') == [(10, 7), (10, 8)], '[%s] desfazer devolve o grupo' % tag, c.pos('tk-3', 'n1'))
        # teclado
        c.j("MAP7.cv.focus()")
        c.tecla('ArrowRight', 'ArrowRight', 39)
        ok(c.pos('tk-3', 'n1') == [(11, 7), (11, 8)], '[%s] setas movem o grupo um quadrado' % tag, c.pos('tk-3', 'n1'))
        c.j("T3.sel.undo()")
        c.j("T3.sel.set(['tk-3','n1'])")
        # parede: o grupo para junto
        monta(c, geo={'~blank': {'walls': [parede('p', (12, 7), (12, 8))], 'rooms': [], 'lamps': [], 'sws': [], 'dark': False}})
        c.j("T3.sel.set(['tk-3','n1'])")
        pg.pause(300)
        c.arrasta((10, 7), (14, 7), solta=False)
        r = c.j("({a:MAP7.live['tk-3'],b:MAP7.live['n1'],hit:MAP7.drag&&MAP7.drag.G&&MAP7.drag.G.hit&&MAP7.drag.G.hit.t.id})")
        ok(r['hit'] == 'tk-3' and r['a']['x'] < 11.2 and abs(r['a']['x'] - r['b']['x']) < .01, '[%s] parede: o grupo para junto e aponta quem esbarrou' % tag, r)
        tela(pg, tag, 'parede')
        if mob:
            c.toque('touchEnd', [])
        else:
            c.mouse('mouseReleased', *c.xy(14, 7))
        pg.pause(250)
        p = c.pos('tk-3', 'n1')
        ok(p == [(11, 7), (11, 8)], '[%s] parede: ninguém atravessa e a formação fica' % tag, p)
        c.j("T3.sel.nudge(1,0)")
        pg.pause(150)
        ok(c.pos('tk-3', 'n1') == [(11, 7), (11, 8)], '[%s] parede: setas também não atravessam' % tag, c.pos('tk-3', 'n1'))
        # porta fechada bloqueia; aberta deixa passar em fila
        fila = [tk('tk-3', 'ch-3', 9, 7), tk('n1', 'npc:n1', 10, 7, npc=dict(NPC))]
        for aberta in (False, True):
            monta(c, toks=fila, geo=duas_salas(aberta))
            c.j("T3.sel.set(['tk-3','n1'])")
            pg.pause(300)
            c.arrasta((10, 7), (13, 7))
            p = c.pos('tk-3', 'n1')
            if aberta:
                ok(p == [(12, 7), (13, 7)], '[%s] porta aberta: o grupo passa em fila' % tag, p)
            else:
                ok(p == [(9, 7), (10, 7)], '[%s] porta fechada segura o grupo' % tag, p)
        # borda do mapa
        monta(c, toks=[tk('tk-3', 'ch-3', 9, 2), tk('n1', 'npc:n1', 10, 4, npc=dict(NPC))])
        c.camera(10, 5)
        c.j("T3.sel.set(['tk-3','n1'])")
        pg.pause(300)
        c.arrasta((10, 4), (10, 0))
        p = c.pos('tk-3', 'n1')
        ok(p == [(9, 0), (10, 2)], '[%s] borda do mapa segura o grupo sem desmontar' % tag, p)
        if mob:
            monta(c)
            c.j("T3.sel.multi(true);T3.sel.set(['tk-3','n1'])")
            pg.pause(300)
            x, y = c.xy(10, 7)
            x2, y2 = c.xy(8, 8)
            c.toque('touchStart', [(x, y)])
            c.toque('touchMove', [(x + 25, y)])
            c.toque('touchMove', [(x + 55, y)])
            c.toque('touchStart', [(x + 55, y), (x2, y2)])
            c.toque('touchEnd', [])
            pg.pause(250)
            r = c.j("({l:Object.keys(MAP7.live).filter(k=>k==='tk-3'||k==='n1')})")
            ok(c.pos('tk-3', 'n1') == [(10, 7), (10, 8)] and not r['l'] and c.sel() == ['n1', 'tk-3'], '[%s] pinça cancela o arrasto do grupo' % tag, [r, c.pos('tk-3', 'n1'), c.sel()])
            c.j("T3.sel.multi(false);MAP7.cv.focus()")
            c.camera()
        # caixa de seleção
        monta(c)
        if mob:
            c.j("T3.sel.multi(true)")
            pg.pause(300)
        pg.pause(200)
        c.arrasta((9, 6), (11, 9))
        ok(c.sel() == ['n1', 'tk-3'], '[%s] caixa no fundo seleciona' % tag, c.sel())
        c.j("T3.sel.multi(false)")
        # Intervalo não afrouxa nem trava o Mestre
        c.estado({'pause': {'on': True, 'since': 1}})
        c.j("T3.sel.set(['tk-3','n1'])")
        ok(c.j("T3.sel.nudge(0,1)") == 2, '[%s] Intervalo não trava o Mestre' % tag)
        c.estado({'pause': {'on': False, 'since': 0}})
        fecha(br, pg, tag)


# ------------------------------------------------------------------ 3. combate: trava de turno
def combates(br, url):
    for w, h, mob in TELAS:
        tag = '%d-combate' % w
        pg = nova(br, url, 'master', w, h, mob)
        c = Cena(pg, mob)
        monta(c)
        combate(pg, ['ch-3', 'ch-1'])
        c.camera()
        c.j("T3.sel.set(['tk-3','n1','tk-1'])")
        pg.pause(300)
        c.arrasta((10, 7), (12, 7))
        p = c.pos('tk-3', 'n1', 'tk-1')
        ok(p[0] != (10, 7) and p[1:] == [(10, 8), (8, 6)], '[%s] em combate o grupo move só o token da vez' % tag, p)
        ok(c.j("CB14.mv.cid==='ch-3'&&CB14.mv.used>0"), '[%s] e ele gasta os metros do turno' % tag, c.j("CB14.mv"))
        antes = c.pos('tk-3', 'n1', 'tk-1')
        pg.pause(300)
        c.arrasta((10, 8), (12, 9))
        ok(c.pos('tk-3', 'n1', 'tk-1') == antes, '[%s] arrastar um travado não move ninguém' % tag, c.pos('tk-3', 'n1', 'tk-1'))
        ok(c.j("T3.sel.nudge(1,0)") == 0 and c.pos('tk-3', 'n1', 'tk-1') == antes, '[%s] setas em grupo não andam no combate' % tag)
        c.j("T3.sel.set(['tk-3','n1']);T3.vttKey('x')")
        pg.pause(250)
        r = c.j("({t:M6.state.tokens.map(t=>t.id),clip:T3.sel.clip()&&T3.sel.clip().items.map(i=>i.id)})")
        ok('n1' in r['t'] and 'tk-3' not in r['t'] and r['clip'] == ['tk-3'], '[%s] recortar em combate leva só o da vez' % tag, r)
        c.j("T3.vttKey('esc')")
        # vez de um jogador: o Mestre fica travado
        monta(c)
        combate(pg, ['ch-3', 'ch-1'], 1)
        c.camera()
        c.j("T3.sel.set(['tk-3','n1','tk-1'])")
        pg.pause(300)
        antes = c.pos('tk-3', 'n1', 'tk-1')
        for de in ((8, 6), (10, 7)):
            c.arrasta(de, (de[0] + 2, de[1]))
        ok(c.pos('tk-3', 'n1', 'tk-1') == antes, '[%s] vez de jogador: nada se move, nem em grupo' % tag, c.pos('tk-3', 'n1', 'tk-1'))
        c.j("T3.sel.undo()")
        ok(c.pos('tk-3', 'n1', 'tk-1') == antes, '[%s] desfazer não fura a trava' % tag)
        c.j("T3.vttKey('c')")
        c.j("T3.sel.set(['n1']);T3.vttKey('x')")
        pg.pause(200)
        ok('n1' in c.j("M6.state.tokens.map(t=>t.id)"), '[%s] vez de jogador: nem recortar' % tag)
        # destravar (emergência): o grupo anda, ainda respeitando paredes
        c.j("document.getElementById('cbUnlock26').click()")
        pg.pause(200)
        c.j("T3.sel.set(['tk-3','n1'])")
        c.estado({'geo': {'~blank': {'walls': [parede('p', (12, 7), (12, 8))], 'rooms': [], 'lamps': [], 'sws': [], 'dark': False}}})
        pg.pause(200)
        c.arrasta((10, 7), (14, 7))
        ok(c.pos('tk-3', 'n1') == [(11, 7), (11, 8)], '[%s] destravado: o grupo anda e para na parede' % tag, c.pos('tk-3', 'n1'))
        combate(pg, [], 0, False)
        # recortado antes do combate: colar durante a luta também é mover, e a trava segura
        monta(c)
        c.j("T3.sel.set(['n2']);T3.vttKey('x')")
        pg.pause(250)
        combate(pg, ['ch-3', 'ch-1'])
        c.camera()
        c.j("T3.resShown()&&T3.mesaHud.toggleRes()")  # o quadro de recursos do combate cobriria o destino
        pg.pause(300)
        c.j("T3.vttKey('v')")
        c.clique(11, 9)
        pg.pause(200)
        ok(c.j("!M6.state.tokens.some(t=>t.id==='n2')&&!T3.sel.paste()&&T3.sel.clip().cut"), '[%s] colar um recorte fora da vez é barrado e o recorte continua guardado' % tag, c.j("M6.state.tokens.map(t=>t.id)"))
        combate(pg, [], 0, False)
        c.camera()
        pg.pause(300)
        c.j("T3.vttKey('v')")
        c.clique(11, 9)
        pg.pause(200)
        ok(c.pos('n2') == [(11, 9)], '[%s] fim do combate: o recorte é colado' % tag, c.pos('n2'))
        fecha(br, pg, tag)


# ------------------------------------------------------------------ 4. copiar, colar e duplicar
FOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
SEM_SOBRA = "(()=>{const a=M6.state.tokens,o=[];for(let i=0;i<a.length;i++)for(let k=i+1;k<a.length;k++){const p=a[i],q=a[k],s=p.s||1,z=q.s||1;if(p.x<q.x+z-.01&&q.x<p.x+s-.01&&p.y<q.y+z-.01&&q.y<p.y+s-.01)o.push([p.id,q.id])}return o})()"


def copiar(br, url):
    for w, h, mob in TELAS:
        tag = '%d-copiar' % w
        pg = nova(br, url, 'master', w, h, mob)
        c = Cena(pg, mob)
        monta(c)
        com_foto = base_tokens()
        com_foto[3] = tk('n1', 'npc:n1', 10, 8, npc=dict(NPC, im=1), lt=True)
        c.j("__fake.db.campaign_blobs.push({campaign_id:'camp-1',key:'npcimg:n1',data:%s,audience:null})" % json.dumps(FOTO))
        monta(c, toks=com_foto, ai={'npc:n1': {'h': 0, 'mode': 'fixed'}})
        espera(pg, "charById('npc:n1').data.tokenAvatar===%s" % json.dumps(FOTO), '[%s] foto do NPC carregada' % tag)
        blobs = c.j("__fake.db.campaign_blobs.length")
        c.clique(10, 8)
        c.tecla('c', 'KeyC', 67, CTRL)
        ok(c.j("T3.sel.clip()&&T3.sel.clip().items.length===1&&!T3.sel.clip().cut"), '[%s] Ctrl+C copia o NPC' % tag)
        c.tecla('v', 'KeyV', 86, CTRL)
        r = c.j("""(()=>{const a=M6.state.tokens,n=a.filter(t=>t.npc&&t.npc.n==='Guarda 2')[0];return n&&{id:n.id,cid:n.charId,x:n.x,y:n.y,ph:n.npc.ph,im:n.npc.im,n:a.length,sel:T3.sel.get(),lt:n.lt}})()""")
        ok(r and r['cid'] not in ('npc:n1', 'npc:n2') and r['id'] != 'n1' and r['n'] == 6 and r['sel'] == [r['id']], '[%s] Ctrl+V duplica na hora, com identidade nova' % tag, r)
        ok(r and max(abs(r['x'] - 10), abs(r['y'] - 8)) == 1 and not c.j(SEM_SOBRA), '[%s] cópia um quadrado ao lado, em lugar livre' % tag, [r, c.j(SEM_SOBRA)])
        ok(r and r['ph'] == 'n1' and r['im'] == 1 and c.j("__fake.db.campaign_blobs.length") == blobs and not c.j("JSON.stringify(M6.state).includes('data:image')"), '[%s] foto reaproveitada: nenhum arquivo novo e nada binário no estado' % tag, r)
        espera(pg, "charById(%s).data.tokenAvatar===%s" % (json.dumps(r['cid']), json.dumps(FOTO)), '[%s] a cópia mostra a mesma foto' % tag)
        c.tecla('v', 'KeyV', 86, CTRL)
        r2 = c.j("({n:M6.state.tokens.length,nomes:M6.state.tokens.filter(t=>t.npc).map(t=>t.npc.n).sort()})")
        ok(r2['n'] == 7 and r2['nomes'] == ['Cofre', 'Guarda', 'Guarda 2', 'Guarda 3'] and not c.j(SEM_SOBRA), '[%s] repetir cria outra, sem sobrepor' % tag, r2)
        c.tecla('z', 'KeyZ', 90, CTRL)
        ok(c.j("M6.state.tokens.length===6&&!T3.npc.list().some(n=>n.n==='Guarda 3')&&__fake.db.campaign_blobs.some(b=>b.key==='npcimg:n1')"), '[%s] desfazer tira a cópia e mantém a foto do original' % tag)
        # card do NPC: duplicar; a foto compartilhada sobrevive à troca e à exclusão do original
        monta(c, toks=com_foto)
        c.camera()
        pg.pause(400)
        c.duplo(10, 8)
        c.j("document.querySelector('.npc-card [data-act=dup]').click()")
        pg.pause(300)
        ok(c.j("M6.state.tokens.length===6&&!document.querySelector('.npc-card')"), '[%s] "Duplicar" no card do NPC' % tag)
        copia = c.j("M6.state.tokens[5].charId.slice(4)")
        c.j("T3.npc.openCard('n1');document.querySelector('.npc-card [data-act=edit]').click()")
        pg.wait("document.getElementById('npName')", 5)
        c.j("document.getElementById('npPhotoX').click();document.getElementById('npOk').click()")
        pg.pause(500)
        r = c.j("({b:__fake.db.campaign_blobs.some(b=>b.key==='npcimg:n1'),o:M6.state.tokens.find(t=>t.charId==='npc:n1').npc.im,c:T3.npcLiteChar('npc:%s').data.tokenAvatar})" % copia)
        ok(r['b'] and r['o'] == 0 and r['c'] == FOTO, '[%s] tirar a foto do original não tira a da cópia' % tag, {'b': r['b'], 'o': r['o'], 'c': r['c'][:30]})
        monta(c)
        c.j("T3.npc.forget(%s)" % json.dumps(copia))
        pg.pause(300)
        ok(c.j("__fake.db.campaign_blobs.some(b=>b.key==='npcimg:n1')"), '[%s] enquanto outra cópia salva usa, o arquivo fica' % tag)
        c.j("T3.npc.list().filter(n=>T3.npc.photoKey(n.id)==='n1'&&n.id!=='n1').forEach(n=>T3.npc.forget(n.id))")
        pg.pause(300)
        ok(c.j("!__fake.db.campaign_blobs.some(b=>b.key==='npcimg:n1')"), '[%s] sem ninguém usando, o arquivo é apagado' % tag)
        monta(c)
        # jogador nunca é duplicado
        c.j("T3.sel.set(['tk-1'])")
        c.tecla('c', 'KeyC', 67, CTRL)
        c.tecla('v', 'KeyV', 86, CTRL)
        ok(c.j("M6.state.tokens.length===5&&M6.state.tokens.filter(t=>t.charId==='ch-1').length===1&&camp3().characters.length===3"), '[%s] token de jogador não é duplicado' % tag, c.toasts())
        c.j("T3.sel.set(['tk-1','tk-2','n2'])")
        pg.pause(200)
        c.j("document.querySelector('.sel-bar [data-sb=dup]').click()")
        pg.pause(300)
        r = c.j("({n:M6.state.tokens.length,p:M6.state.tokens.filter(t=>t.charId==='ch-1'||t.charId==='ch-2').length,cofre:M6.state.tokens.some(t=>t.npc&&t.npc.n==='Cofre 2')})")
        ok(r == {'n': 6, 'p': 2, 'cofre': True}, '[%s] grupo misto: duplica o objeto e deixa os jogadores' % tag, r)
        c.j("T3.sel.set(['tk-1'])")
        pg.pause(500)
        c.camera()
        c.duplo(8, 6)
        ok(c.menu()['menu'] and c.j("!document.querySelector('#mapMenu [data-dup]')"), '[%s] menu do jogador não oferece duplicar' % tag)
        c.fecha_menu()
        # campo de texto e texto selecionado ficam com o navegador
        monta(c)
        c.clique(10, 8)
        c.j("(()=>{window.__def=[];addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.length===1)window.__def.push(e.defaultPrevented)});const i=document.createElement('input');i.id='__t';i.value='abc';document.body.appendChild(i);i.focus()})()")
        c.j("localStorage.removeItem('tulpa_vtt_clip_camp-1')")
        clip0 = c.j("JSON.stringify(T3.sel.clip())")
        c.tecla('c', 'KeyC', 67, CTRL)
        c.tecla('v', 'KeyV', 86, CTRL)
        ok(c.j("JSON.stringify(T3.sel.clip())") == clip0 and c.j("M6.state.tokens.length===5&&window.__def.every(d=>!d)"), '[%s] Ctrl+C e Ctrl+V num campo de texto não são capturados' % tag, c.j("window.__def"))
        c.j("(()=>{document.getElementById('__t').remove();const p=document.createElement('p');p.id='__p';p.textContent='um texto qualquer';document.body.appendChild(p);const r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r);window.__def=[]})()")
        c.tecla('c', 'KeyC', 67, CTRL)
        ok(c.j("JSON.stringify(T3.sel.clip())") == clip0 and c.j("window.__def.every(d=>!d)"), '[%s] com texto selecionado, Ctrl+C é do navegador' % tag, c.j("window.__def"))
        c.j("getSelection().removeAllRanges();document.getElementById('__p').remove()")
        # criatura do Bestiário: ficha e Vital próprios
        monta(c, toks=[tk('tk-1', 'ch-1', 8, 6)])
        c.j("T3.bestia.invoke('bb-santo',{hidden:false})")
        espera(pg, "M6.state.tokens.length===2", '[%s] criatura no mapa' % tag)
        c.j("(()=>{const t=M6.state.tokens[1];T3.mesaSet({tokens:M6.state.tokens.map(q=>q.id===t.id?{...q,x:10,y:6}:q)});adjustResource(t.charId,'vital',-5)})()")
        pg.pause(700)
        o = c.j("(()=>{const t=M6.state.tokens[1],d=charById(t.charId).data;return{id:t.id,cid:t.charId,s:t.s,vt:d.vital,av:d.tokenAvatar.slice(-40),hid:d.hideStats}})()")
        c.camera()
        pg.pause(400)
        c.duplo(10.5, 6.5)
        c.j("document.querySelector('#mapMenu [data-dup]').click()")
        espera(pg, "M6.state.tokens.length===3&&!T3.sel.busy()", '[%s] "Duplicar Token" cria a criatura' % tag, 12)
        r = c.j("""(()=>{const t=M6.state.tokens[2],d=charById(t.charId).data,b=T3.beasts().find(b=>b.id==='bb-santo');
          return{id:t.id,cid:t.charId,s:t.s,vt:d.vital,cheio:d.vital+(d.vitalTemp||0)===b.vital,beast:d.beastId,n:d.name,av:d.tokenAvatar.slice(-40),orig:charById(%s).data.vital,x:t.x,y:t.y}})()""" % json.dumps(o['cid']))
        ok(r['cid'] != o['cid'] and r['id'] != o['id'] and r['beast'] == 'bb-santo' and r['n'] == 'Santo Sem Nome 2' and r['s'] == o['s'] == 2 and r['av'] == o['av'], '[%s] cópia com ficha própria, mesmo tamanho e retrato' % tag, r)
        ok(r['cheio'] and r['orig'] == o['vt'] and r['vt'] != o['vt'] and not c.j(SEM_SOBRA), '[%s] Vital independente: a cópia nasce cheia, ao lado' % tag, [o, r])
        c.j("adjustResource(%s,'vital',-1)" % json.dumps(r['cid']))
        pg.pause(500)
        ok(c.j("charById(%s).data.vital" % json.dumps(o['cid'])) == o['vt'], '[%s] ferir a cópia não fere o original' % tag)
        c.j("T3.sel.undo()")
        pg.pause(200)
        ok(c.j("M6.state.tokens.length===2&&camp3().characters.length===5"), '[%s] desfazer tira o token e mantém a ficha' % tag, c.j("camp3().characters.length"))
        # o que o Mestre editou na ficha da criatura vai para a cópia (ficha própria, Vital cheio)
        c.j("(()=>{const d=charById(%s).data;d.notes='NOTA DO MESTRE';d.attributes['Força']=5})()" % json.dumps(o['cid']))
        c.j("T3.sel.set([M6.state.tokens[1].id]);T3.vttKey('c');T3.vttKey('v')")
        espera(pg, "M6.state.tokens.length===3&&!T3.sel.busy()", '[%s] copiar e colar a criatura editada' % tag, 12)
        r = c.j("""(()=>{const d=charById(M6.state.tokens[2].charId).data,b=T3.beasts().find(b=>b.id==='bb-santo');
          return{n:d.notes,f:d.attributes['Força'],cheio:d.vital+(d.vitalTemp||0)===b.vital,st:d.statuses.length}})()""")
        ok(r == {'n': 'NOTA DO MESTRE', 'f': 5, 'cheio': True, 'st': 0}, '[%s] a cópia leva a ficha editada, com Vital cheio' % tag, r)
        c.j("T3.sel.undo()")
        pg.pause(200)
        # lista de personagens da campanha mostra o retrato da criatura
        r = c.j("""(()=>{renderCharacters();const i=[...document.querySelectorAll('#characterList .campaign-item')].filter(e=>/Santo Sem Nome/.test(e.textContent));
          return{n:i.length,img:i.every(e=>{const m=e.querySelector('img.ci-av');return !!m&&m.src.startsWith('data:image/')})}})()""")
        ok(r['n'] >= 2 and r['img'], '[%s] cartões das criaturas têm o retrato' % tag, r)
        # ficha do Mestre: cópia dos dados
        monta(c, toks=[tk('tk-3', 'ch-3', 10, 7)])
        c.j("T3.sel.set(['tk-3']);T3.vttKey('c');T3.vttKey('v')")
        espera(pg, "M6.state.tokens.length===2&&!T3.sel.busy()", '[%s] ficha do Mestre duplicada' % tag, 12)
        r = c.j("(()=>{const t=M6.state.tokens[1],c2=charById(t.charId);return{cid:t.charId,n:c2.data.name,owner:c2.ownerId,stage:c2.data.stage}})()")
        ok(r['cid'] != 'ch-3' and r['n'] == 'Sombra do Porão 2' and r['owner'] == 'u-gm' and r['stage'] == 4, '[%s] ficha própria, do Mestre, com os mesmos dados' % tag, r)
        # recortar e colar continua movendo
        monta(c)
        c.j("T3.sel.set(['n2','tk-1']);T3.vttKey('x')")
        pg.pause(200)
        ok(c.j("M6.state.tokens.length===3&&!document.querySelector('.sel-bar [data-sb=cancel]')"), '[%s] Ctrl+X tira do mapa' % tag)
        c.j("T3.vttKey('v')")
        pg.pause(200)
        ok(c.j("!!document.querySelector('.sel-bar [data-sb=cancel]')"), '[%s] Ctrl+V do recorte pede o destino, com Cancelar' % tag)
        c.camera()
        c.clique(12, 7)
        pg.pause(200)
        r = c.j("({n:M6.state.tokens.length,ids:M6.state.tokens.map(t=>t.id).sort(),p:T3.sel.paste()})")
        ok(r['n'] == 5 and r['ids'] == ['n1', 'n2', 'tk-1', 'tk-2', 'tk-3'] and not r['p'], '[%s] colar o recorte move (mesmos tokens, jogador incluso)' % tag, r)
        c.camera()
        tela(pg, tag, 'colado')
        fecha(br, pg, tag)


# ------------------------------------------------------------------ 5. visão por sala com porta
def visto(c, cx, cy):
    """o jogador enxerga o centro do quadrado?"""
    return c.j("T3.computeView().mine.some(m=>m.views.some(v=>T3.inPoly(%f,%f,v.poly)))" % ((cx + .5) * C, (cy + .5) * C))


def entrega_estado(pg, patch):
    pg.eval("""(p=>{const row=__fake.db.campaign_store.find(x=>x.key==='state');row.value=Object.assign({},row.value,p,{rev:(M6.state.rev||0)+10});__fake.emit('campaign_store','UPDATE',row)})(%s)""" % json.dumps(patch))
    pg.pause(600)


def brilho(c, cx, cy):
    """luminosidade média do canvas num quadradinho em volta do centro da célula"""
    return c.j("""(()=>{const [sx,sy]=T3.w2s(%f,%f),d=MAP7.dpr||1,p=MAP7.cv.getContext('2d').getImageData(Math.round(sx*d)-3,Math.round(sy*d)-3,6,6).data;let s=0;for(let i=0;i<p.length;i+=4)s+=p[i]+p[i+1]+p[i+2];return s/(p.length/4*3)})()""" % ((cx + .5) * C, (cy + .5) * C))


def visao(br, url):
    for w, h, mob in TELAS:
        tag = '%d-visao' % w
        pg = nova(br, url, 'player', w, h, mob)
        c = Cena(pg, mob)
        outros = [tk('porta-b', 'npc:pb', 14, 7, npc=dict(NPC, n='Na mira')), tk('canto-b', 'npc:cb', 12, 5, npc=dict(NPC, n='Canto B')),
                  tk('fundo-a', 'npc:fa', 7, 7, npc=dict(NPC, n='Atrás')), tk('canto-a', 'npc:ca', 9, 5, npc=dict(NPC, n='Canto A'))]

        def cena(x, y, a, aberta=True, modo='room', fov=200):
            c.j("(()=>{for(const k in MAP7.live)delete MAP7.live[k]})()")
            entrega_estado(pg, {'tokens': [tk('tk-1', 'ch-1', x, y, a=a)] + outros, 'geo': duas_salas(aberta), 'fog': {'on': False, 'open': []}, 'vision': {'mode': modo, 'fov': fov, 'rng': 0}})
            c.camera()
            pg.pause(500)

        vis = lambda i: c.j("T3.tokVisible(M6.state.tokens.find(t=>t.id===%s))&&mapTokVisible7(M6.state.tokens.find(t=>t.id===%s))" % (json.dumps(i), json.dumps(i)))
        # dentro da sala A olhando pela porta aberta
        cena(9, 7, 0)
        r = {k: visto(c, *p) for k, p in {'a_atras': (6, 7), 'a_canto': (6, 5), 'b_porta': (14, 7), 'b_canto': (12, 5), 'b_canto2': (12, 9)}.items()}
        ok(r['a_atras'] and r['a_canto'], '[%s] na sala A vê a sala inteira, até atrás de si' % tag, r)
        ok(r['b_porta'] and not r['b_canto'] and not r['b_canto2'], '[%s] pela porta aberta vê a faixa da sala B, não os cantos' % tag, r)
        ok(vis('porta-b') and not vis('canto-b') and vis('fundo-a') and vis('canto-a'), '[%s] tokens: o da mira aparece, o do canto de B não' % tag,
           [vis(i) for i in ('porta-b', 'canto-b', 'fundo-a', 'canto-a')])
        ok(c.j("T3.computeView().fog.map(r=>r.id)") == ['sb'], '[%s] só a sala B está sob névoa' % tag)
        pg.pause(400)
        lum = [brilho(c, 14.2, 7), brilho(c, 12, 5.2), brilho(c, 6.3, 5.2)]
        ok(lum[0] > lum[1] + 8 and lum[2] > lum[1] + 8, '[%s] na tela: faixa pela porta clara, canto de B escuro' % tag, lum)
        tela(pg, tag, 'sala-a-porta-aberta')
        # virado para o outro lado: a porta não é mais olhada
        cena(9, 7, 3.14159)
        ok(not visto(c, 14, 7) and visto(c, 15, 7) is False and visto(c, 6, 5), '[%s] de costas para a porta não espia, mas vê a própria sala' % tag)
        # porta fechada
        cena(9, 7, 0, aberta=False)
        ok(not visto(c, 14, 7) and not vis('porta-b') and visto(c, 6, 5), '[%s] porta fechada não deixa ver' % tag)
        pg.pause(300)
        tela(pg, tag, 'sala-a-porta-fechada')
        # barricada: porta fechada com barricada
        entrega_estado(pg, {'barricades': [{'id': 'b1', 'map': '~blank', 'kind': 'porta', 'wall': 'porta', 'dt': 14, 'by': 'ch-3', 'byName': 'Sombra', 'at': 1}]})
        ok(not visto(c, 14, 7) and not vis('porta-b'), '[%s] porta barricada não deixa ver' % tag)
        entrega_estado(pg, {'barricades': []})
        # encostado (ou posto pelo Mestre em cima) da porta fechada: não enxerga através
        cena(10.3, 7, 0, aberta=False)
        ok(not visto(c, 12, 7) and not visto(c, 14, 7), '[%s] token colado na porta fechada não vê o outro lado' % tag)
        # atravessou: A volta à névoa
        cena(12, 7, 0)
        ok(c.j("T3.computeView().fog.map(r=>r.id)") == ['sa'], '[%s] ao entrar em B, a sala A volta à névoa' % tag)
        r = {k: visto(c, *p) for k, p in {'b_atras': (11, 5), 'b_canto': (15, 9), 'a_porta': (8, 7), 'a_canto': (9, 5)}.items()}
        ok(r['b_atras'] and r['b_canto'] and not r['a_porta'] and not r['a_canto'], '[%s] em B vê B inteira e, de costas, nada de A' % tag, r)
        ok(not vis('fundo-a') and not vis('canto-a'), '[%s] de costas, os de A somem' % tag)
        # olhando de volta pela porta
        cena(12, 7, 3.14159)
        r = {k: visto(c, *p) for k, p in {'b_atras': (15, 7), 'b_canto': (15, 5), 'a_porta': (7, 7), 'a_canto': (9, 5), 'a_canto2': (9, 9)}.items()}
        ok(r['b_atras'] and r['b_canto'] and r['a_porta'] and not r['a_canto'] and not r['a_canto2'], '[%s] olhando de volta: B inteira e só a faixa de A' % tag, r)
        ok(vis('fundo-a') and not vis('canto-a'), '[%s] olhando de volta, o token na faixa reaparece' % tag)
        pg.pause(500)
        lum = [brilho(c, 8.2, 7), brilho(c, 9, 5.2), brilho(c, 15, 5.2)]
        ok(lum[0] > lum[1] + 8 and lum[2] > lum[1] + 8, '[%s] na tela: A escura com a faixa clara' % tag, lum)
        tela(pg, tag, 'sala-b-olhando-de-volta')
        # modo cone continua como era
        cena(9, 7, 0, modo='cone')
        ok(not visto(c, 6, 5) and not visto(c, 6, 7) and visto(c, 14, 7), '[%s] modo cone: sem a sala inteira' % tag)
        # abertura estreita vale também pela porta
        cena(9, 7, 1.5708, fov=60)
        ok(visto(c, 6, 5) and not visto(c, 14, 7), '[%s] sala + porta usa a abertura do cone' % tag)
        # desempenho: o cálculo reaproveita o cache
        cena(9, 7, 0)
        ms = c.j("(()=>{T3.computeView();const t=performance.now();for(let i=0;i<200;i++)T3.computeView();return(performance.now()-t)/200})()")
        ok(ms < 2, '[%s] visão por sala barata por quadro (%.3f ms)' % (tag, ms), ms)
        fecha(br, pg, tag)
    # Mestre: a janela explica o modo novo e mantém os ajustes do cone
    pg = nova(br, url, 'master', 1440, 900, False)
    c = Cena(pg, False)
    pg.wait("document.querySelector('.vis-fab')", 5)
    c.j("document.querySelector('.vis-fab').click();(()=>{const r=document.querySelector('input[name=vm][value=room]');r.click()})()")
    r = c.j("({t:document.querySelector('.npc-box').textContent,cone:document.getElementById('vmCone').offsetParent!==null})")
    ok('Sala inteira + portas' in r['t'] and 'porta aberta' in r['t'] and r['cone'], '[mestre-visao] janela descreve a visão por sala e mostra o cone', r)
    tela(pg, 'mestre-visao', 'janela')
    fecha(br, pg, 'mestre-visao')


# ------------------------------------------------------------------ 6. jogador
def jogador(br, url):
    for w, h, mob in TELAS:
        tag = '%d-jogador' % w
        pg = nova(br, url, 'player', w, h, mob)
        c = Cena(pg, mob)
        entrega_estado(pg, {'tokens': base_tokens(), 'geo': {}})
        c.camera()
        pg.pause(400)
        ok(c.j("!document.querySelector('#mapTools [data-mt=multi]')"), '[%s] sem botão de seleção múltipla' % tag)
        c.clique(8, 6)
        r = c.menu()
        ok(not r['menu'] and c.j("MAP7.sel==='tk-1'"), '[%s] um clique só seleciona o próprio token' % tag, r)
        pg.pause(500)
        c.duplo(8, 6)
        ok(c.menu()['menu'] and c.j("!document.querySelector('#mapMenu [data-dup],#mapMenu [data-rm]')"), '[%s] dois cliques abrem o menu, sem duplicar nem tirar' % tag)
        c.fecha_menu()
        pg.pause(500)
        c.clique(10, 7)
        ok(not c.menu()['menu'], '[%s] um clique no token alheio não abre menu' % tag)
        if not mob:
            c.clique(10, 8, SHIFT)
            c.arrasta((9, 5), (14, 10))
        ok(c.j("!document.querySelector('#mapStage>.sel-bar:not([hidden])')&&T3.sel.get().length===0"), '[%s] jogador não seleciona vários' % tag, c.sel())
        c.camera()
        c.j("T3.vttKey&&null;MAP7.sel='n1';MAP7.cv.focus()")
        n = c.j("JSON.stringify(M6.state.tokens)")
        c.tecla('c', 'KeyC', 67, CTRL)
        c.tecla('v', 'KeyV', 86, CTRL)
        ok(c.j("JSON.stringify(M6.state.tokens)") == n and c.j("!T3.sel.clip()") and c.j("T3.sel.duplicate(['n1']).then?true:true"), '[%s] jogador não copia nem duplica' % tag)
        pg.pause(200)
        ok(c.j("JSON.stringify(M6.state.tokens)") == n and c.j("T3.sel.nudge(1,0)") == 0, '[%s] jogador não grava a mesa' % tag)
        # só o próprio token se move
        pg.pause(500)
        c.arrasta((10, 7), (12, 7))
        ok(c.j("!MAP7.live['tk-3']"), '[%s] não arrasta token alheio' % tag)
        c.camera()
        c.arrasta((8, 6), (8, 8))
        ok(c.j("!!MAP7.live['tk-1']&&Math.abs(MAP7.live['tk-1'].y-8)<.2"), '[%s] arrasta o próprio token' % tag, c.j("MAP7.live['tk-1']"))
        # aviso de grupo do Mestre chega ao vivo
        canal = c.j("M6.ch.name")
        c.j("__fake.apply([{type:'bc',channel:%s,event:'m',payload:{t:'toks',from:'u-gm',list:[['tk-3',11,7,null],['n1',11,8,null]]}}])" % json.dumps(canal))
        pg.pause(100)
        ok(c.j("MAP7.live['tk-3']&&MAP7.live['tk-3'].x===11&&MAP7.live['n1'].x===11"), '[%s] vê o grupo do Mestre se mover ao vivo' % tag)
        c.j("__fake.apply([{type:'bc',channel:%s,event:'m',payload:{t:'toks',from:'u-p2',list:[['n2',1,1,null]]}}])" % json.dumps(canal))
        pg.pause(100)
        ok(c.j("!MAP7.live['n2']"), '[%s] ignora aviso de grupo de quem não é o Mestre' % tag)
        # Intervalo e combate travam o jogador
        entrega_estado(pg, {'tokens': base_tokens(), 'pause': {'on': True, 'since': 1}})
        ok(c.j("!T3.canMove(M6.state.tokens[0])"), '[%s] Intervalo trava o token' % tag)
        entrega_estado(pg, {'pause': {'on': False, 'since': 0}})
        combate(pg, ['ch-2', 'ch-1'])
        ok(c.j("!T3.canMove(M6.state.tokens[0])"), '[%s] fora da vez o token não se move' % tag)
        fecha(br, pg, tag)


def janela(br, url):
    """em combate, a janela Tokens e o menu do token não tiram nem reposicionam quem já está no mapa"""
    for w, h, mob in TELAS:
        tag = '%d-janela' % w
        pg = nova(br, url, 'master', w, h, mob)
        c = Cena(pg, mob)
        toks = [t for t in base_tokens() if t['id'] != 'tk-2']  # ch-2 fica de fora: chega no meio da luta
        monta(c, toks)
        antes = c.pos('tk-1', 'tk-3', 'n1')
        estado = """(()=>{const q=s=>document.querySelector(s),d=s=>q(s)?q(s).disabled:null;return{
            mover3:d('#tkList [data-tkmove="ch-3"]'),tirar3:d('#tkList [data-tk="ch-3"]'),tirar1:d('#tkList [data-tk="ch-1"]'),
            todos:d('#tkClear'),novo:d('#tkList [data-tkplace="ch-2"]'),aviso:(q('#tkLock')&&!q('#tkLock').hidden)?q('#tkLock').textContent:''}})()"""
        c.j("mapTokensModal7()")
        pg.pause(200)
        r = c.j(estado)
        ok(r['mover3'] is False and r['tirar3'] is False and r['todos'] is False and not r['aviso'], '[%s] fora do combate a janela funciona como antes' % tag, r)
        c.j("closeModal()")
        # vez da Sombra (token do Mestre): nem o token da vez sai pela janela
        combate(pg, ['ch-3', 'ch-1'])
        c.camera()
        c.j("mapTokensModal7()")
        pg.pause(200)
        r = c.j(estado)
        ok(r['mover3'] is True and r['tirar3'] is True and r['tirar1'] is True and r['todos'] is True, '[%s] em combate: mudar de lugar, tirar e tirar todos desligados' % tag, r)
        ok('Destravar' in r['aviso'], '[%s] a janela explica a trava e aponta a saída' % tag, r['aviso'])
        ok(r['novo'] is False, '[%s] quem ainda não está no mapa pode entrar' % tag, r)
        tela(pg, tag, 'tokens-travados')
        # mesmo forçando os botões (combate começou com a janela aberta), nada muda
        c.j("""['#tkList [data-tkmove="ch-3"]','#tkList [data-tk="ch-1"]','#tkClear'].forEach(s=>{const b=document.querySelector(s);b.disabled=false;b.click()})""")
        pg.pause(200)
        c.j("mapToggleToken7('ch-3');T3.placeToken('ch-1')")
        pg.pause(200)
        ok(c.pos('tk-1', 'tk-3', 'n1') == antes, '[%s] os cliques em combate não tiram ninguém' % tag, c.pos('tk-1', 'tk-3', 'n1'))
        ok(c.j("!TAC10.placing&&MAP7.tool!=='place'"), '[%s] e não entram no modo de reposicionar' % tag, c.j("[TAC10.placing,MAP7.tool]"))
        c.j("closeModal()")
        pg.pause(150)
        # menu do token
        c.j("mapMenu7(M6.state.tokens.find(t=>t.id==='tk-1'))")
        r = c.j("(()=>{const b=document.querySelector('#mapMenu [data-rm]');return{d:b&&b.disabled,txt:document.getElementById('mapMenu').textContent}})()")
        ok(r['d'] is True and 'Destravar' in r['txt'], '[%s] menu do token: Tirar do mapa desligado, com o motivo' % tag, r)
        c.j("mapMenu7(null)")
        # posicionamento pedido antes da luta e clicado durante ela
        combate(pg, [], ativo=False)
        c.camera()
        c.j("T3.placeToken('ch-3')")
        combate(pg, ['ch-3', 'ch-1'])
        c.camera()
        c.clique(9, 9)
        pg.pause(200)
        ok(c.pos('tk-1', 'tk-3', 'n1') == antes and c.j("!TAC10.placing"), '[%s] clique pendente não reposiciona quando a luta começou' % tag, c.pos('tk-1', 'tk-3', 'n1'))
        # reforço entra pela janela
        c.j("T3.placeToken('ch-2')")
        pg.pause(200)
        c.clique(9, 9)
        pg.pause(200)
        ok(c.j("M6.state.tokens.filter(t=>t.charId==='ch-2').length") == 1, '[%s] reforço é colocado no mapa em combate' % tag)
        # trava de emergência
        c.j("document.getElementById('cbUnlock26').click()")
        pg.pause(250)
        c.j("mapTokensModal7()")
        pg.pause(200)
        r = c.j(estado)
        ok(r['mover3'] is False and r['tirar3'] is False and r['todos'] is False and not r['aviso'], '[%s] com a trava destravada a janela volta a valer' % tag, r)
        c.j("""document.querySelector('#tkList [data-tk="ch-1"]').click()""")
        pg.pause(200)
        ok(c.j("!M6.state.tokens.some(t=>t.charId==='ch-1')"), '[%s] destravado: tirar do mapa funciona' % tag)
        c.j("closeModal()")
        fecha(br, pg, tag)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('menu', menu), ('grupo', grupo), ('combate', combates), ('copiar', copiar), ('visao', visao), ('jogador', jogador), ('janela', janela)):
            if SO and SO != nome:
                continue
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, 'roteiro %s interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-1400:]))
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' -', f)
    return 1 if FALHAS else 0


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    sys.exit(main())
