"""Perseus, Onda 7: rosto e expressões, quarto, fotos, álbum (venda), trocas entre jogadores,
visitas, login diário, missões e conquistas.

    python tests/onda7.py                 (da raiz do repositório)
    python tests/onda7.py --so rosto|quarto|fotos|album|troca|visita|banco|diario|conquistas|telas
    python tests/onda7.py --capturas      salva as telas em tests/_saida/shots/onda7/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. Cada pessoa abre em um contexto separado do navegador (armazenamento
próprio) e o próprio teste leva as mensagens e as linhas de uma página para as outras.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, OVERFLOW_JS, Server, Browser, Page, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda7')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
FALHAS, TOTAL, NOTAS = [], [0], []
UIDS = {'master': 'u-gm', 'player': 'u-p1', 'player2': 'u-p2'}


def ok(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, str(det)[:700]))
    return bool(cond)


def espera(pg, expr, nome, t=8):
    try:
        pg.wait(expr, t, nome)
        return ok(True, nome)
    except Falha as e:
        return ok(False, nome, e)


def pagina_isolada(br):
    """página num contexto próprio: localStorage e sessão separados, como outro aparelho"""
    ctx = br.call('Target.createBrowserContext')['browserContextId']
    tid = br.call('Target.createTarget', {'url': 'about:blank', 'browserContextId': ctx})['targetId']
    sid = br.call('Target.attachToTarget', {'targetId': tid, 'flatten': True})['sessionId']
    pg = Page(br, tid, sid)
    br.pages[sid] = pg
    for d in ('Page.enable', 'Runtime.enable', 'Log.enable'):
        pg.call(d)
    pg.ctx = ctx
    return pg


def nova(br, url, role='player', w=1440, h=900, mob=False, ls=None, banco=False):
    pg = pagina_isolada(br)
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    # como no banco real, cada jogador só lê a própria ficha: os outros chegam pelo resumo público
    pre = 'window.__FAKE_SHEET_RLS=true;' + ('window.__FAKE_PSOC=true;' if banco else '')
    orig = pg.init_script
    pg.init_script = lambda src: orig(pre + src)
    abrir_app(pg, url, role, w, h, mob, ls)
    pg.role, pg.url = role, url
    pg.wait("window.T3&&T3.soc&&T3.col&&T3.diario&&T3.quarto", 10, 'camadas da Onda 7')
    return pg


def recarrega(pg):
    """F5: mesmo aparelho; o banco (falso) continua como estava"""
    pg.pause(350)
    pg.eval("sessionStorage.setItem('__fake_db',JSON.stringify(__fake.db))")
    pg.goto(pg.url)
    pg.wait("document.querySelector('#campaignList [data-campaign]')", 15, 'lista de campanhas')
    pg.eval("document.querySelector('#campaignList [data-campaign]').click()")
    pg.wait("typeof camp3==='function'&&camp3()&&camp3().characters.length>0&&M6.campId===camp3().id&&M6.live&&T3.soc", 10, 'campanha reaberta')


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    ruins = [w for w in pg.warnings if any(k in w for k in ('[social]', '[diário]', '[quarto]', '[T20]', '[T30]', '[T6]')) and not any(k in w for k in getattr(pg, 'esperados', ()))]
    ok(not ruins, '[%s] sem avisos das camadas do Perseus' % tag, ' | '.join(ruins[:5]))
    br.call('Target.disposeBrowserContext', {'browserContextId': pg.ctx})


def foto(pg, nome):
    if CAPTURAS:
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def abrir_pet(pg, tab='room', sub=None):
    pg.eval("if(!MG.open||MG.view!=='pet')T3.petOpen('room')")
    pg.wait("MG.open&&MG.view==='pet'&&SPR.ok", 10, 'Perseus aberto')
    pg.eval("PS30.visit=null;PS20.tab=%s;%sPS20.mode='';petRender20()" % (json.dumps(tab), ('PS30.gtab=%s;' % json.dumps(sub)) if sub else ''))
    pg.frames(2)


def estado(pg):
    return pg.eval("(()=>{petLoad20();const x=x30();return{coins:PET.coins,cards:x.cards,esc:Object.keys(x.esc||{}).length,tr:Object.keys(x.tr||{}).length,packs:x.packs||0,x}})()")


def prepara(pg, coins=300, cards=None, extra=''):
    # prêmios de conquista já "pagos": a conta de Óbolos do teste fica exata
    pg.eval("petTx20(()=>{const x=x30();Object.keys(ACH).forEach(k=>PET.paid[k]=1);PET.coins=%d;x.cards=%s;x.esc={};x.tr={};%s})" % (coins, json.dumps(cards or {}), extra))


def toasts(pg):
    return pg.eval("(()=>{window.__T=window.__T||[];if(!window.__wt){window.__wt=1;const o=toast;toast=function(m){window.__T.push(String(m));return o.apply(this,arguments)}}return window.__T.slice()})()")


# ------------------------------------------------------------ ponte entre aparelhos
def leva(frm, tos):
    """mensagens de tempo real, registros da mesa/arquivos e pedidos (campaign_rolls) de uma página às outras"""
    msgs = frm.eval("__fake.outbox.splice(0)")
    rolls = frm.eval("__fake.db.campaign_rolls.filter(r=>!r.__ida&&r.detail&&r.detail.cmb==='psocreq'&&r.roller_id===__fake.user.id).map(r=>{r.__ida=1;return r})")
    for t in tos:
        if msgs:
            t.eval("__fake.apply(%s)" % json.dumps(msgs))
        for r in rolls:
            # no banco real o id é um uuid; o falso numera por página, então o teste torna o id único
            r = dict(r, id='%s-%s' % (frm.role, r['id']))
            t.eval("__fake.client.from('campaign_rolls').insert(%s)" % json.dumps(r))
    return len(msgs), len(rolls)


def ciclo(pags, n=3, ms=420):
    """roda a ponte em todas as direções algumas vezes"""
    for _ in range(n):
        for p in pags:
            leva(p, [q for q in pags if q is not p])
        pags[0].pause(ms)


def presenca(pags):
    for p in pags:
        p.eval("trackMe6()")
    ciclo(pags, 2, 150)


def publica(dono, outros):
    """o quarto do dono (ficha para o Mestre, resumo público para os jogadores) chega às outras páginas"""
    cid = dono.eval("myArcChar().id")
    dono.eval("(()=>{petLoad20();petSave20(true)})()")
    dono.wait("(()=>{const r=__fake.db.characters.find(c=>c.id===%s),p=r.public_data.pt;return p&&JSON.stringify(p)===JSON.stringify(T3.petPublic(PET))})()" % json.dumps(cid), 8, 'perfil público gravado')
    row = dono.eval("__fake.db.characters.find(c=>c.id===%s).public_data" % json.dumps(cid))
    sheet = dono.eval("__fake.db.character_sheets.find(c=>c.character_id===%s).sheet_data" % json.dumps(cid))
    for t in outros:
        t.eval("(()=>{const r=__fake.db.characters.find(c=>c.id===%s),s=__fake.db.character_sheets.find(c=>c.character_id===%s);r.public_data=%s;s.sheet_data=%s;__fake.emit('character_sheets','UPDATE',s);__fake.emit('characters','UPDATE',r)})()" % (
            json.dumps(cid), json.dumps(cid), json.dumps(row), json.dumps(sheet)))
        t.wait("(()=>{const c=charById(%s),d=c&&c.data;if(!d)return false;if(isGM6())return d.perseus&&d.perseus.rev===%d;return JSON.stringify(d.pt)===JSON.stringify(%s)})()" % (json.dumps(cid), sheet['perseus']['rev'], json.dumps(row['pt'])), 8, 'perfil público recebido')
    return row


# ------------------------------------------------------------ rosto
ROSTO_JS = r"""
window.__r={
 /* há tinta escura do desenho original perto do ponto? (confere o mapeamento contra a arte) */
 escuro(im,x,y,r){const q=im.width/128,l=Math.round((r*2+1)*q),d=im.getContext('2d').getImageData(Math.round((x-r)*q),Math.round((y-r)*q),l,l).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>180&&d[i]+d[i+1]+d[i+2]<150)n++;return Math.round(n/(q*q))},
 /* pixels que a expressão muda, em coordenadas do canvas de 128 px do gato */
 muda(eq,mood){const im=petImg20(eq,-1),a=document.createElement('canvas'),b=document.createElement('canvas');
   [a,b].forEach((c,i)=>{c.width=c.height=128;const x=c.getContext('2d');x.translate(64,128);drawCat20(x,im,128,{mood:i?mood:'normal',eq,t:1})});
   const p=a.getContext('2d').getImageData(0,0,128,128).data,q=b.getContext('2d').getImageData(0,0,128,128).data,out=[];
   for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])+Math.abs(p[i+3]-q[i+3])>60)out.push([(i/4)%128,(i/4/128)|0]);
   return{out,geo:im._geo,E:EYE20.map(([u,v])=>ptC20(u,v,im._geo)),M:ptC20(MOUTH20[0],MOUTH20[1],im._geo)}}
};1
"""


def rosto(br, url):
    pg = nova(br, url)
    abrir_pet(pg)
    pg.eval(ROSTO_JS)
    base = pg.eval("(()=>{const eq={sk:'orig',ht:'',ac:''},im=petImg20(eq,-1),g=im._geo;return{E:EYE20.map(([u,v])=>__r.escuro(im,...ptC20(u,v,g),2)),M:__r.escuro(im,...ptC20(...MOUTH20,g),4),velho:EYE20.map(([u,v])=>__r.escuro(im,u*128,v*128,2)),velhaBoca:__r.escuro(im,MOUTH20[0]*128,MOUTH20[1]*128,3)}})()")
    ok(all(n >= 4 for n in base['E']) and base['M'] >= 6, '[rosto] olhos e boca das expressões caem sobre os olhos e a boca da arte', base)
    ok(sum(base['velho']) == 0, '[rosto] o mapeamento antigo caía no pelo da testa (defeito reproduzido)', base)
    ok(pg.eval("(()=>{const [x,y]=ptP20(...MOUTH20,100,100,128,false),q=ptC20(...MOUTH20,geo20(false));return Math.abs(x-(36+q[0]))<.01&&Math.abs(y-(36+q[1]))<.01})()"), '[rosto] a comida voa até a boca (mesmo mapeamento)')
    moods = pg.eval("FACES20")
    ok(all(m in moods for m in ['happy', 'surprise', 'angry', 'tired', 'love', 'scared', 'eat', 'party', 'wink', 'sleep']), '[rosto] todas as expressões pedidas existem', moods)
    # em cada expressão, nada na faixa central acima dos olhos (testa) e algo no lugar certo
    com_boca = ['eat', 'surprise', 'tired', 'love', 'scared', 'party', 'wink', 'sad', 'angry']
    for hat in ['', 'coroa', 'cartola']:
        for m in moods:
            r = pg.eval("__r.muda({sk:'orig',ht:%s,ac:''},%s)" % (json.dumps(hat), json.dumps(m)))
            mx, my = r['M']
            ey = min(e[1] for e in r['E'])
            tag = '[rosto %s %s]' % (m, hat or 'sem chapéu')
            ok(len(r['out']) > 15, tag + ' muda o desenho', len(r['out']))
            if m == 'dirty':
                ok(all(y >= ey - 9 for x, y in r['out'] if abs(x - mx) <= 5), tag + ' sujeira não vai para a testa')
                continue
            centro = [(x, y) for x, y in r['out'] if abs(x - mx) <= 5]
            if m != 'party':
                ok(all(y >= ey - 9 for x, y in centro), tag + ' nada desenhado na testa', sorted(centro, key=lambda p: p[1])[:3])
            if m in com_boca:
                baixo = [(x, y) for x, y in centro if y >= my + 4]
                ok(len(baixo) >= 4 and all(y <= my + 22 for x, y in baixo), tag + ' a boca fica logo abaixo do focinho', [len(baixo), my])
            if m in ('happy', 'sleep', 'love', 'surprise', 'angry'):
                for ex, ey2 in r['E']:
                    ok(any(abs(x - ex) <= 4 and abs(y - ey2) <= 4 for x, y in r['out']), tag + ' muda em cima do olho', [ex, ey2])
    # todas as combinações desenham, e o rosto continua visível nas pelagens e chapéus
    r = pg.eval("""(()=>{const bad=[],sem=[];for(const sk in SHOP20.sk.items)for(const ht of ['',...Object.keys(SHOP20.ht.items)])for(const ac of ['',...Object.keys(SHOP20.ac.items)]){
        try{const eq={sk,ht,ac},im=petImg20(eq,-1);if(!im){bad.push(sk+ht+ac);continue}const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,128);FACES20.forEach(m=>drawCat20(x,im,128,{mood:m,eq,t:2,tail:.1,ear:[.1,-.1]}))}catch(e){bad.push([sk,ht,ac,e.message].join('|'))}}
        for(const ht of ['',...Object.keys(SHOP20.ht.items)]){const im=petImg20({sk:'orig',ht,ac:''},-1);EYE20.forEach(([u,v],i)=>{if(__r.escuro(im,...ptC20(u,v,im._geo),2)<3)sem.push(ht+':'+i)})}
        return{bad,sem,sk:Object.keys(SHOP20.sk.items),ht:Object.keys(SHOP20.ht.items).length,ac:Object.keys(SHOP20.ac.items).length}})()""", 120)
    ok(not r['bad'], '[rosto] toda combinação de pelagem, chapéu e acessório desenha', r['bad'][:5])
    ok(not r['sem'], '[rosto] nenhum chapéu cobre os olhos', r['sem'])
    ok(all(k in r['sk'] for k in ['noir', 'neon', 'ocultista', 'arqueologo', 'astronomo', 'samurai', 'pirata', 'chef', 'boo']), '[rosto] pelagens temáticas novas na loja', r['sk'])
    # reações
    pg.eval("(()=>{PS20.rx=null;PS20.mouth=0;petReact20('surprise',900)})()")
    ok(pg.eval("moodOf20()") == 'surprise', '[rosto] reação passageira vale')
    pg.eval("PS20.rx.until=0")
    ok(pg.eval("moodOf20()") != 'surprise', '[rosto] reação passageira acaba')
    pg.eval("(()=>{PS20.taps=[];PS20.sleep=false;for(let i=0;i<6;i++)petTap20(200,260)})()")
    ok(pg.eval("moodOf20()") == 'angry', '[rosto] muitos toques seguidos irritam')
    pg.eval("(()=>{PS20.rx=null;PET.bars.f=10;PET.coins=50;petFeed20('peixe')})()")
    espera(pg, "moodOf20()==='eat'", '[rosto] comendo')
    espera(pg, "moodOf20()==='love'", '[rosto] apaixonado depois do peixe')
    # cauda e orelhas
    d = pg.eval("""(()=>{const eq={sk:'orig',ht:'',ac:''},im=petImg20(eq,-1),f=(tail,ear)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,128);drawCat20(x,im,128,{eq,tail,ear});return x.getImageData(0,0,128,128).data};
        const a=f(0,[0,0]),dif=b=>{const o=[];for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+3]-b[i+3])+Math.abs(a[i]-b[i])>60)o.push([(i/4)%128,(i/4/128)|0]);return o};
        return{t:dif(f(.12,[0,0])),e:dif(f(0,[.13,-.13]))}})()""")
    ok(len(d['t']) > 20 and all(x > 100 and y > 80 for x, y in d['t']), '[rosto] a cauda balança só na região da cauda', [len(d['t']), d['t'][:3]])
    ok(len(d['e']) > 20 and all(y < 40 for x, y in d['e']), '[rosto] as orelhas mexem só no alto da cabeça', [len(d['e']), max(y for x, y in d['e'])])
    pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce'}]})
    ok(pg.eval("[0,1.1,5.4,9].every(t=>{const a=idleAnim20(t,'happy');return a.tail===0&&!a.ear[0]&&!a.ear[1]})"), '[rosto] com "reduzir movimento" a cauda e as orelhas param')
    foto(pg, 'rosto-quarto')
    fecha(br, pg, 'rosto')


# ------------------------------------------------------------ quarto e migração
def quarto(br, url):
    velho = {'v': 1, 'rev': 7, 'coins': 432, 'bars': {'f': 70, 'h': 70, 'd': 70, 'e': 70}, 'own': {'sk': {'orig': 1, 'dourado': 1}, 'ht': {'coroa': 1}, 'ac': {}, 'bg': {'quarto': 1, 'astral': 1}},
             'eq': {'sk': 'dourado', 'ht': 'coroa', 'ac': '', 'bg': 'quarto'}, 'xp': 90, 'paid': {'banho': 1},
             'x30': {'mv': {'own': {'poster': 1, 'planta': 1}, 'on': {'poster': 1, 'planta': 1}}, 'cards': {'nat': 4, 'tulpa': 1}, 'caps': 9, 'cos': {'own': {'fr': {'neon': 1}, 'tt': {}, 'dx': {}}, 'eq': {'fr': 'neon', 'tt': '', 'dx': ''}},
                     'miss': {'day': 'HOJE', 'list': [{'id': 'feed', 'p': 3, 'done': True, 'paid': True}, {'id': 'play3', 'p': 1, 'done': False, 'paid': False}, {'id': 'caps', 'p': 0, 'done': False, 'paid': False}]}}}
    hoje = time.strftime('%Y-%m-%d')
    velho['x30']['miss']['day'] = hoje
    pg = nova(br, url, ls={'tulpa_pet_u-p1': json.dumps(velho)})
    abrir_pet(pg, 'miss')
    e = estado(pg)
    ok(e['coins'] >= 432 and e['cards'] == {'nat': 4, 'tulpa': 1}, '[migração] saldo e figurinhas preservados', e['coins'])
    s = pg.eval("({own:PET.own,eq:PET.eq,mv:x30().mv,cos:x30().cos,miss:x30().miss,caps:x30().caps,paid:PET.paid})")
    ok(s['own']['sk'].get('dourado') and s['own']['ht'].get('coroa') and s['eq']['sk'] == 'dourado', '[migração] pelagens e chapéus preservados', s['own'])
    ok(s['mv']['on'] == {'poster': 1, 'planta': 1} and s['cos']['eq']['fr'] == 'neon' and s['caps'] == 9 and s['paid'].get('banho'), '[migração] móveis, molduras e contadores preservados', s['mv'])
    L = s['miss']['list']
    ok(len(L) == 4 and [m['id'] for m in L[:3]] == ['feed', 'play3', 'caps'] and L[0]['paid'] and L[1]['p'] == 1 and len({m['id'] for m in L}) == 4, '[migração] as 3 missões de hoje ganham a 4ª sem perder progresso', L)
    pg.pause(3200)  # conquistas que a ficha antiga já merece pagam uma vez
    ganho = pg.eval("Object.keys(PET.paid).filter(k=>k!=='banho').reduce((a,k)=>a+achRew20(k),0)")
    ok(estado(pg)['coins'] == 432 + ganho, '[migração] o saldo só muda pelos prêmios de conquista', [estado(pg)['coins'], ganho])
    recarrega(pg)
    abrir_pet(pg, 'miss')
    pg.pause(3200)
    ok(estado(pg)['coins'] == 432 + ganho, '[migração] F5 não paga nem apaga nada', [estado(pg)['coins'], ganho])
    # loja: compra e exclusivo
    pg.eval("petTx20(()=>{PET.coins=2000})")
    abrir_pet(pg, 'shop')
    ok(pg.eval("document.querySelector('[data-buy=\"sk|aurora\"]').disabled&&document.querySelector('[data-buy=\"ht|laurel\"]').disabled"), '[quarto] itens exclusivos do Dia 7 não se compram')
    pg.eval("document.querySelector('[data-buy=\"sk|noir\"]').click()")
    ok(pg.eval("PET.own.sk.noir===1&&PET.eq.sk==='noir'&&PET.coins===1790"), '[quarto] compra pelagem nova', pg.eval('PET.coins'))
    pg.eval("document.querySelector('[data-buy=\"bg|telhado\"]').click()")
    espera(pg, "PET.eq.bg==='telhado'", '[quarto] cenário novo equipado')
    # decorar: categorias, um por vaga
    abrir_pet(pg, 'deco')
    cats = pg.eval("T3.quarto.cats.map(c=>[c[0],Object.values(MV30).filter(m=>m.cat===c[0]).length])")
    ok(all(n >= 5 for c, n in cats), '[quarto] várias peças em cada categoria', cats)

    def clica_item(cat, k):
        pg.eval("document.querySelector('[data-cat=\"%s\"]').click()" % cat)
        pg.eval("document.querySelector('[data-mv30=\"%s\"]').click()" % k)
        pg.pause(180)

    clica_item('tapete', 'rpersa')
    clica_item('tapete', 'rpenta')
    on = pg.eval("Object.keys(x30().mv.on)")
    ok('rpenta' in on and 'rpersa' not in on, '[quarto] só um tapete por vez', on)
    clica_item('parede', 'pestrelas')
    clica_item('janela', 'jvitral')
    clica_item('planta', 'cacto')
    clica_item('movel', 'lareira')
    antes = pg.eval('PET.coins')
    pg.eval("(()=>{document.querySelector('[data-cat=\"movel\"]').click();const b=document.querySelector('[data-mv30=\"bau\"]');b.click();b.click()})()")
    pg.pause(250)
    ok(pg.eval('PET.coins') == antes - 100, '[quarto] clique duplo compra uma vez', [antes, pg.eval('PET.coins')])
    pg.eval("document.querySelector('[data-cat=\"trofeu\"]').click()")
    ok(pg.eval("document.querySelector('[data-mv30=\"tf_veu\"]').disabled"), '[quarto] taça de conjunto não se compra')
    d = pg.eval("""(()=>{const bad=[];Object.keys(MV30).forEach(k=>{const c=document.createElement('canvas');c.width=480;c.height=420;try{T3.quarto.drawItem(c.getContext('2d'),k,1.7);const p=c.getContext('2d').getImageData(0,0,480,420).data;let n=0;for(let i=3;i<p.length;i+=16)if(p[i])n++;if(n<8)bad.push(k)}catch(e){bad.push(k+' '+e.message)}});
        const bg=[];Object.keys(SHOP20.bg.items).forEach(k=>{const c=document.createElement('canvas');c.width=480;c.height=420;try{drawBg20(c.getContext('2d'),k,480,420,2,true);if(!c.getContext('2d').getImageData(5,5,1,1).data[3])bg.push(k)}catch(e){bg.push(k+' '+e.message)}});return{bad,bg,n:Object.keys(MV30).length}})()""")
    ok(not d['bad'] and not d['bg'], '[quarto] todas as peças e cenários desenham', d)
    foto(pg, 'quarto-decorar')
    recarrega(pg)
    abrir_pet(pg, 'room')
    ok(pg.eval("x30().mv.on.rpenta===1&&x30().mv.own.bau===1&&PET.eq.sk==='noir'"), '[quarto] decoração sobrevive ao F5')
    # o quarto leva à Vila (o Arcade é um lugar dela)
    pg.eval("document.querySelector('[data-pa=\"arc\"]').click()")
    espera(pg, "!MG.open&&window.T3.vila&&T3.vila.state()&&T3.vila.state().run", '[quarto] o botão Vila fecha o quarto e abre a Vila', 20)
    pg.eval("T3.vila.close()")
    abrir_pet(pg, 'room')
    # duas "abas": o que outra grava entra sem trocar o objeto
    ok(pg.eval("""(()=>{petLoad20();const ref=PET,xref=x30();const o=JSON.parse(localStorage.getItem(PETK20()));o.rev+=5;o.coins=77;o.x30.packs=3;localStorage.setItem(PETK20(),JSON.stringify(o));window.dispatchEvent(new StorageEvent('storage',{key:PETK20()}));return ref===PET&&xref===PET.x30&&PET.coins===77&&xref.packs===3})()"""), '[quarto] gravação de outra aba entra no mesmo objeto')
    fecha(br, pg, 'quarto')


# ------------------------------------------------------------ fotos
FOTO_JS = r"""window.__foto=cor=>{const c=document.createElement('canvas');c.width=600;c.height=400;const x=c.getContext('2d');x.fillStyle=cor;x.fillRect(0,0,600,400);x.fillStyle='#fff';x.beginPath();x.arc(300,200,110,0,7);x.fill();
 return new Promise(r=>c.toBlob(b=>r(new File([b],'f.png',{type:'image/png'})),'image/png'))};1"""


def fotos(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'fotos %d' % w
        gm = nova(br, url, 'master', w, h, mob)
        p1 = nova(br, url, 'player', w, h, mob)
        p2 = nova(br, url, 'player2', w, h, mob)
        pags = [gm, p1, p2]
        abrir_pet(p1, 'deco')
        p1.eval(FOTO_JS)
        ok(p1.eval("document.querySelectorAll('input[type=file][data-ph]').length===4&&[...document.querySelectorAll('input[data-ph]')].every(i=>i.accept==='image/*')"), '[%s] quatro quadros aceitam qualquer foto do aparelho' % tag)
        p1.eval("(async()=>{const dt=new DataTransfer();dt.items.add(await __foto('#3a6ad0'));const i=document.querySelector('input[data-ph=\"1\"]');i.files=dt.files;i.dispatchEvent(new Event('change'))})()")
        espera(p1, "document.querySelector('.cr-wrap #crOk')", '[%s] abre o recortador C.R.I.S.' % tag)
        p1.pause(150)
        foto(p1, 'fotos-recorte-%d' % w)
        p1.eval("document.getElementById('crOk').click()")
        espera(p1, "x30().ph&&x30().ph[1]&&T3.quarto.localPhoto(1)", '[%s] foto pendurada' % tag)
        d = p1.eval("T3.quarto.localPhoto(1).d")
        ok(d.startswith('data:image/webp') and len(d) <= 60000, '[%s] WebP leve' % tag, [d[:24], len(d)])
        ok(p1.eval("!JSON.stringify(petPlain20()).includes('data:image')"), '[%s] a imagem não vai para a ficha' % tag)
        p1.pause(400)
        espera(p1, "/Mestre/.test(document.querySelector('[data-phst=\"1\"]').textContent)", '[%s] avisa que depende do Mestre sem o SQL' % tag)
        ok(p1.eval("!__fake.db.campaign_blobs.some(b=>b.key.startsWith('pfoto:'))"), '[%s] o jogador não grava arquivo direto sem o SQL' % tag)
        presenca(pags)
        for _ in range(12):
            p1.eval("T3.soc.share()")
            ciclo(pags, 1, 250)
            if p1.eval("T3.soc.photoStatus(1,x30().ph[1])==='Compartilhada com a mesa.'"):
                break
        ok(gm.eval("__fake.db.campaign_blobs.some(b=>b.key==='pfoto:u-p1:1'&&b.data.startsWith('v:')&&b.audience===null)"), '[%s] o aparelho do Mestre guarda a foto em campaign_blobs' % tag)
        ok(p1.eval("T3.soc.photoStatus(1,x30().ph[1])") == 'Compartilhada com a mesa.', '[%s] confirmação volta para o dono' % tag)
        ok(all(p.eval("!JSON.stringify(__fake.db.campaign_store).includes('data:image')") for p in pags), '[%s] nada de imagem no campaign_store' % tag)
        row = publica(p1, [gm, p2])
        ok(row['pt']['x30']['ph'].get('1') and 'data:image' not in json.dumps(row['pt']), '[%s] o resumo público leva só a versão da foto' % tag, row.get('pt', {}).get('x30'))
        # quem visita vê a foto
        abrir_pet(p2, 'visit')
        p2.wait("document.querySelector('[data-v30=\"u-p1\"]')", 8, 'amiga na lista')
        p2.eval("document.querySelector('[data-v30=\"u-p1\"]').click()")
        espera(p2, "document.querySelector('.o7-gallery img')", '[%s] a visita mostra o quadro' % tag, 10)
        p2.eval("document.querySelector('[data-big=\"1\"]').click()")
        espera(p2, "document.querySelector('.o7-big')", '[%s] dá para ampliar a foto' % tag)
        foto(p2, 'fotos-visita-%d' % w)
        # remetente estranho ou imagem inválida não passam
        gm.eval("(()=>{const f=p=>M6.hooks.cast.forEach(h=>h(p));f({t:'pfoto',from:'intruso',slot:1,v:5,data:'data:image/webp;base64,AAAA'});f({t:'pfoto',from:'u-p2',slot:9,v:5,data:'data:image/webp;base64,AAAA'});f({t:'pfoto',from:'u-p2',slot:2,v:5,data:'data:text/html;base64,AAAA'})})()")
        gm.pause(500)
        ok(gm.eval("!__fake.db.campaign_blobs.some(b=>/intruso|u-p2/.test(b.key))"), '[%s] Mestre recusa foto de fora da mesa, vaga inválida e arquivo que não é imagem' % tag)
        # tirar
        abrir_pet(p1, 'deco')
        p1.eval("document.querySelector('[data-phx=\"1\"]').click()")
        espera(p1, "!x30().ph[1]&&!T3.quarto.localPhoto(1)", '[%s] tirar a foto' % tag)
        for _ in range(10):
            p1.eval("(()=>{T3.soc.state.sentAt={};T3.soc.share()})()")
            ciclo(pags, 1, 250)
            if gm.eval("!__fake.db.campaign_blobs.some(b=>b.key==='pfoto:u-p1:1')"):
                break
        ok(gm.eval("!__fake.db.campaign_blobs.some(b=>b.key==='pfoto:u-p1:1')"), '[%s] a remoção chega à mesa' % tag)
        for p in pags:
            fecha(br, p, '%s %s' % (tag, p.role))


# ------------------------------------------------------------ álbum
def album(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'álbum %d' % w
        pg = nova(br, url, 'player', w, h, mob)
        abrir_pet(pg, 'gacha', 'alb')
        c = pg.eval("({sets:T3.col.sets.map(s=>[s.n,T3.col.setCards(s.k).length]),n:CARDS30.length,u:new Set(CARDS30.map(c=>c.id)).size,r:[...new Set(CARDS30.map(c=>c.r))].sort(),ev:Object.values(RAR30).reduce((a,r)=>a+r.w*r.sell,0)/Object.values(RAR30).reduce((a,r)=>a+r.w,0),cap:CAP30,pk:T3.col.PACK})")
        nomes = [n for n, q in c['sets']]
        ok(all(n in nomes for n in ['Relíquias do Véu', 'Bestiário em Miniatura', 'Artefatos Arqueológicos', 'Cartuchos Retrô', 'Selos Elementais', 'Memórias do Perseus']) and all(q >= 10 for n, q in c['sets']), '[%s] seis conjuntos novos' % tag, c['sets'])
        ok(c['n'] == c['u'] == 90 and c['r'] == ['c', 'e', 'm', 'r', 'u'], '[%s] 90 figurinhas e cinco raridades' % tag, c)
        ok(c['ev'] * 2 < c['cap'] and c['ev'] * 3 < c['pk'], '[%s] vender não dá lucro sobre comprar' % tag, c['ev'])
        prepara(pg, 100, {'nat': 3, 'ine': 1, 'v_coroa': 2, 'ampola': 5})
        abrir_pet(pg, 'gacha', 'alb')
        # venda individual com confirmação na última
        pg.eval("document.querySelector('[data-card=\"ine\"]').click()")
        pg.eval("document.querySelector('[data-sell=\"ine\"]').click()")
        pg.pause(200)
        ok(estado(pg)['cards'].get('ine') == 1 and pg.eval("/Confirmar/.test(document.querySelector('[data-sell=\"ine\"]').textContent)"), '[%s] a última pede confirmação' % tag)
        pg.eval("document.querySelector('[data-sell=\"ine\"]').click()")
        espera(pg, "!x30().cards.ine&&PET.coins===105", '[%s] vende a Comum por 5' % tag)
        pg.eval("document.querySelector('[data-card=\"v_coroa\"]').click()")
        pg.eval("(()=>{const b=document.querySelector('[data-sell=\"v_coroa\"]');b.click();b.click();b.click()})()")
        pg.pause(350)
        e = estado(pg)
        ok(e['cards'].get('v_coroa') == 1 and e['coins'] == 195, '[%s] clique repetido vende uma só (Mítica 90)' % tag, [e['cards'], e['coins']])
        # vender repetidos: nat 2x5 + ampola 4x5 = 30
        pg.eval("document.getElementById('o7dups').click()")
        ok(estado(pg)['coins'] == 195 and pg.eval("/Confirmar: vender 6 por/.test(document.getElementById('o7dups').textContent)"), '[%s] Vender Repetidos mostra o total antes' % tag, pg.eval("document.getElementById('o7dups').textContent"))
        pg.eval("(()=>{const b=document.getElementById('o7dups');b.click();b.click()})()")
        pg.pause(350)
        e = estado(pg)
        ok(e['coins'] == 225 and e['cards'] == {'nat': 1, 'v_coroa': 1, 'ampola': 1}, '[%s] vende só as repetidas, uma vez' % tag, [e['coins'], e['cards']])
        ok(pg.eval("document.getElementById('o7dups').disabled"), '[%s] sem repetidas o botão desliga' % tag)
        ok(pg.eval("Promise.all([T3.col.sellDups(),T3.col.sellDups(),T3.col.sell('zzz')]).then(r=>r[0].n+r[1].n+r[2])") == 0 and estado(pg)['coins'] == 225, '[%s] vender de novo não paga' % tag)
        # pacotes e cápsula
        prepara(pg, 100, {}, 'x.packs=1;')
        abrir_pet(pg, 'gacha', 'pack')
        pg.eval("document.querySelector('[data-pset=\"selos\"]').click()")
        pg.eval("(()=>{const b=document.querySelector('[data-pack=\"free\"]');b.click();b.click()})()")
        pg.pause(400)
        e = estado(pg)
        ok(sum(e['cards'].values()) == 3 and e['coins'] == 100 and e['packs'] == 0 and all(k.startswith('s_') for k in e['cards']), '[%s] pacote grátis: 3 do conjunto escolhido, uma vez' % tag, e['cards'])
        ok(pg.eval("document.querySelectorAll('#o7res .x30-card').length") == 3, '[%s] revela as três' % tag)
        foto(pg, 'album-pacote-%d' % w)
        pg.eval("document.querySelector('[data-pack=\"buy\"]').click()")
        pg.pause(400)
        e = estado(pg)
        ok(sum(e['cards'].values()) == 6 and e['coins'] == 40, '[%s] pacote comprado custa 60' % tag, e['coins'])
        ok(pg.eval("(()=>{for(let i=0;i<300;i++){const r=T3.col.roll('selos','u');if(r.r==='c'||r.set!=='selos')return false}return true})()"), '[%s] a terceira carta é Incomum ou melhor' % tag)
        ok(pg.eval("T3.col.openPack('selos',false).then(r=>r===null)") and estado(pg)['coins'] == 40, '[%s] sem Óbolos não abre' % tag)
        prepara(pg, 30, {})
        abrir_pet(pg, 'gacha', 'cap')
        pg.eval("(()=>{const b=document.getElementById('x30open');b.click();b.click()})()")
        espera(pg, "document.querySelector('#x30res .x30-card')", '[%s] cápsula revela a figurinha' % tag)
        e = estado(pg)
        ok(sum(e['cards'].values()) == 1 and e['coins'] == 5, '[%s] cápsula custa 25 e abre uma vez' % tag, [e['cards'], e['coins']])
        # conjunto completo: prêmio uma vez só
        cartas = pg.eval("Object.fromEntries(T3.col.setCards('veu').map(c=>[c.id,1]))")
        ult = list(cartas)[-1]
        del cartas[ult]
        prepara(pg, 0, cartas, 'x.packs=0;x.setDone={};')
        pg.eval("petTx20(()=>{const x=x30();x.cards[%s]=1;T3.col.awards()})" % json.dumps(ult))
        e = estado(pg)
        ok(e['coins'] == 120 and e['packs'] == 1 and e['x']['mv']['own'].get('tf_veu') and e['x']['setDone'].get('veu'), '[%s] conjunto completo: 120 Óbolos, pacote e taça' % tag, [e['coins'], e['packs']])
        pg.eval("T3.col.sell(%s,1).then(()=>petTx20(()=>{x30().cards[%s]=1;T3.col.awards()}))" % (json.dumps(ult), json.dumps(ult)))
        pg.pause(200)
        e = estado(pg)
        ok(e['packs'] == 1 and e['coins'] == 120 + pg.eval("RAR30[T3.col.card(%s).r].sell" % json.dumps(ult)), '[%s] vender e recompletar não paga de novo' % tag, [e['coins'], e['packs']])
        recarrega(pg)
        abrir_pet(pg, 'gacha', 'alb')
        ok(estado(pg)['packs'] == 1 and len(estado(pg)['cards']) == 10, '[%s] F5 mantém o álbum' % tag)
        foto(pg, 'album-%d' % w)
        fecha(br, pg, tag)


# ------------------------------------------------------------ troca (sem o SQL: pelo Mestre)
def mesa_de_troca(br, url, banco=False, w=1440, h=900, mob=False):
    gm = nova(br, url, 'master', w, h, mob, banco=banco)
    p1 = nova(br, url, 'player', w, h, mob, banco=banco)
    p2 = nova(br, url, 'player2', w, h, mob, banco=banco)
    for p, cards in [(p1, {'nat': 2, 'b_sapo': 1}), (p2, {'ine': 1, 'v_coroa': 1})]:
        abrir_pet(p, 'gacha', 'trade')
        prepara(p, 100, cards)
        toasts(p)
    publica(p1, [gm, p2])
    publica(p2, [gm, p1])
    return gm, p1, p2


def total(pags):
    out = {}
    for p in pags:
        for k, v in estado(p)['cards'].items():
            out[k] = out.get(k, 0) + v
    return out


def resolve(pags, cond_pg, cond, nome, t=14):
    fim = time.time() + t
    while time.time() < fim:
        ciclo(pags, 1, 300)
        if cond_pg.eval('!!(%s)' % cond):
            return ok(True, nome)
    return ok(False, nome, [(p.role, estado(p)['cards'], estado(p)['esc'], p.eval("T3.soc.list().filter(r=>r.k==='trade').map(r=>[r.v.st,r.p||0])"), toasts(p)[-3:]) for p in pags])


def troca(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'troca %d' % w
        gm, p1, p2 = mesa_de_troca(br, url, False, w, h, mob)
        pags = [gm, p1, p2]
        ok(p1.eval("T3.soc.mode()") == 'relay', '[%s] sem o SQL vale o modo pelo Mestre' % tag)
        inicio = total([p1, p2])
        presenca(pags)
        # A propõe pela tela, com clique duplo
        abrir_pet(p1, 'gacha', 'trade')
        p1.wait("document.querySelector('[data-compose=\"u-p2\"]')", 8, 'formulário de troca')
        p1.eval("(()=>{const f=document.querySelector('[data-compose]');f.give.value='nat';f.want.value='ine';f.requestSubmit();f.requestSubmit();T3.soc.propose('u-p2','nat','ine')})()")
        p1.pause(500)
        e = estado(p1)
        ok(e['cards'].get('nat') == 1 and e['esc'] == 1, '[%s] clique duplo reserva uma figurinha só' % tag, [e['cards'], e['esc']])
        ok(p1.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb==='psocreq'&&r.detail.op.op==='propose').length") == 1, '[%s] um pedido só' % tag)
        espera(p1, "/Aguardando o Mestre/.test(document.querySelector('.o7-trades').textContent)", '[%s] mostra que espera o Mestre' % tag)
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] a proposta chega ao amigo' % tag)
        ok(any('propôs uma troca' in t for t in toasts(p2)), '[%s] aviso de proposta em tempo real' % tag, toasts(p2)[-3:])
        abrir_pet(p2, 'gacha', 'trade')
        p2.wait("document.querySelector('[data-tr^=\"accept|\"]')", 8, 'botão aceitar')
        foto(p2, 'troca-recebida-%d' % w)
        ok(gm.eval("!JSON.stringify(__fake.db.campaign_store.find(r=>r.key==='psocial').value).includes('data:')"), '[%s] registro do Mestre sem binário' % tag)
        # B aceita com clique duplo
        tid = p2.eval("T3.soc.incoming()[0].id")
        p2.eval("(()=>{const b=document.querySelector('[data-tr^=\"accept|\"]');b.click();b.click();T3.soc.act(%s,'accept')})()" % json.dumps(tid))
        p2.pause(500)
        e = estado(p2)
        ok(not e['cards'].get('ine') and e['esc'] == 1, '[%s] quem aceita reserva a figurinha uma vez' % tag, [e['cards'], e['esc']])
        ok(p2.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb==='psocreq'&&r.detail.op.action==='accept').length") == 1, '[%s] um aceite só' % tag)
        resolve(pags, p1, "x30().cards.ine===1&&!Object.keys(x30().esc).length", '[%s] quem propôs recebe a figurinha' % tag)
        resolve(pags, p2, "x30().cards.nat===1&&!Object.keys(x30().esc).length", '[%s] quem aceitou recebe a figurinha' % tag)
        ciclo(pags, 3)
        for p in (p1, p2):
            p.eval("T3.soc.load(true).then(()=>T3.soc.settle())")
        ciclo(pags, 1)
        ok(total([p1, p2]) == inicio and estado(p1)['cards'] == {'nat': 1, 'b_sapo': 1, 'ine': 1}, '[%s] nada duplicou nem sumiu' % tag, [inicio, total([p1, p2]), estado(p1)['cards']])
        # F5 em quem propôs e no Mestre: não aplica de novo
        recarrega(p1)
        p1.eval("T3.soc.load(true)")
        recarrega(gm)
        gm.eval("T3.soc.load(true).then(()=>T3.soc.scan())")
        p1.pause(600)
        ok(estado(p1)['cards'] == {'nat': 1, 'b_sapo': 1, 'ine': 1}, '[%s] F5 não aplica a troca de novo' % tag, estado(p1)['cards'])
        publica(p1, [gm, p2])
        publica(p2, [gm, p1])
        presenca(pags)
        # recusa
        p1.eval("T3.soc.load(true)")
        p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')")
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] segunda proposta chega' % tag)
        p2.eval("(()=>{const id=T3.soc.incoming()[0].id;T3.soc.act(id,'decline');T3.soc.act(id,'decline')})()")
        resolve(pags, p1, "x30().cards.b_sapo===1&&!Object.keys(x30().esc).length", '[%s] recusa devolve a figurinha' % tag)
        ok(estado(p2)['cards'].get('v_coroa') == 1, '[%s] recusa não mexe em quem recebeu' % tag)
        # cancelamento
        p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')")
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] terceira proposta chega' % tag)
        p1.eval("T3.soc.act(T3.soc.outgoing()[0].id,'cancel')")
        resolve(pags, p1, "x30().cards.b_sapo===1&&!Object.keys(x30().esc).length", '[%s] quem propôs cancela e recupera' % tag)
        resolve(pags, p2, "T3.soc.incoming().length===0", '[%s] some para quem recebeu' % tag)
        # item sumiu antes do aceite
        p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')")
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] quarta proposta chega' % tag)
        p2.eval("T3.col.sell('v_coroa',1)")
        antes = estado(p2)
        p2.eval("T3.soc.act(T3.soc.incoming()[0].id,'accept')")
        p2.pause(400)
        ok(estado(p2)['cards'] == antes['cards'] and estado(p2)['esc'] == 0 and any('não tem mais' in t for t in toasts(p2)), '[%s] aceite com figurinha vendida é barrado' % tag, [estado(p2)['cards'], toasts(p2)[-2:]])
        abrir_pet(p2, 'gacha', 'trade')
        espera(p2, "document.querySelector('[data-tr^=\"accept|\"]')?.disabled", '[%s] botão Aceitar fica desligado' % tag)
        p2.eval("T3.soc.act(T3.soc.incoming()[0].id,'decline')")
        resolve(pags, p1, "x30().cards.b_sapo===1&&!Object.keys(x30().esc).length", '[%s] e a reserva volta' % tag)
        # corrida: cancelar e aceitar antes de o Mestre aplicar
        p2.eval("petTx20(()=>{x30().cards.v_coroa=1})")
        publica(p2, [gm, p1])
        base = total([p1, p2])
        p1.eval("T3.soc.load(true).then(()=>T3.soc.propose('u-p2','b_sapo','v_coroa'))")
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] quinta proposta chega' % tag)
        tid = p2.eval("T3.soc.incoming()[0].id")
        p1.eval("T3.soc.act(%s,'cancel')" % json.dumps(tid))
        p2.eval("T3.soc.act(%s,'accept')" % json.dumps(tid))
        p1.pause(300)
        leva(p1, [gm])
        leva(p2, [gm])
        resolve(pags, p2, "!Object.keys(x30().esc).length&&x30().cards.v_coroa===1", '[%s] corrida cancelar x aceitar: vale a primeira, aceite desfeito' % tag)
        resolve(pags, p1, "!Object.keys(x30().esc).length&&x30().cards.b_sapo===1", '[%s] corrida: reserva de quem propôs volta' % tag)
        ok(total([p1, p2]) == base, '[%s] corrida não duplica nem some' % tag, [base, total([p1, p2])])
        # duas propostas pela única cópia
        p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')")
        ok(p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')") is False and estado(p1)['esc'] == 1, '[%s] não propõe a cópia que já está reservada' % tag)
        resolve(pags, p2, "T3.soc.incoming().length===1&&!T3.soc.incoming()[0].p", '[%s] sexta proposta chega' % tag)
        tid = p2.eval("T3.soc.incoming()[0].id")
        # aceite com o Mestre fora, F5 em quem aceitou
        p2.eval("T3.soc.act(%s,'accept')" % json.dumps(tid))
        p2.pause(300)
        pend = p2.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb==='psocreq'&&!r.__ida)")
        recarrega(p2)
        p2.eval("T3.soc.load(true)")
        p2.pause(300)
        e = estado(p2)
        ok(e['esc'] == 1 and not e['cards'].get('v_coroa'), '[%s] aceite com o Mestre fora fica reservado após F5' % tag, [e['cards'], e['esc']])
        for r in pend:
            gm.eval("__fake.client.from('campaign_rolls').insert(%s)" % json.dumps(dict(r, id='p2off-' + r['id'])))
        resolve([gm, p1, p2], gm, "T3.soc.list().some(r=>r.id===%s&&r.v.st==='ok')" % json.dumps(tid), '[%s] o Mestre aplica quando volta' % tag)
        p2.eval("__fake.apply(%s)" % json.dumps([{'type': 'db', 'table': 'campaign_store', 'op': 'UPDATE', 'row': gm.eval("__fake.db.campaign_store.find(r=>r.key==='psocial')")}]))
        p2.eval("T3.soc.load(true)")
        resolve(pags, p2, "x30().cards.b_sapo===1&&!Object.keys(x30().esc).length", '[%s] aceite offline conclui uma vez' % tag)
        resolve(pags, p1, "x30().cards.v_coroa===1&&!Object.keys(x30().esc).length", '[%s] e o outro lado também' % tag)
        gm.eval("T3.soc.scan()")
        ciclo(pags, 2)
        ok(total([p1, p2]) == base, '[%s] aceite offline não duplica nem some' % tag, [base, total([p1, p2])])
        # regras do Mestre contra pedido forjado
        r = gm.eval("""(()=>{const f=T3.soc.applyOp,R={};const a=f(R,{op:'propose',rec:{id:'trade:u-p2:u-p1:abcdef',v:{give:'nat',want:'ine',st:'ok'}}},'u-p1');
          const st=R['trade:u-p2:u-p1:abcdef'].v.st;const b=f(R,{op:'act',id:'trade:u-p2:u-p1:abcdef',action:'accept'},'u-p1'),c=f(R,{op:'act',id:'trade:u-p2:u-p1:abcdef',action:'accept'},'outro');
          const d=f(R,{op:'propose',rec:{id:'trade:u-p2:u-p1:zzzzzz',v:{give:'nat',want:'ine'}}},'u-p2');
          const e=f(R,{op:'put',rec:{id:'visit:u-p2:u-p1:2026-01-01',k:'visit',a:'u-p1',t:'u-p2',v:{day:'2026-01-01'}}},'u-p2');
          const g=f(R,{op:'put',rec:{id:'trade:x:y:z',k:'trade',a:'u-p1',t:'u-p2',v:{day:'2026-01-01',st:'ok'}}},'u-p1');
          const h=f(R,{op:'put',rec:{id:'note:u-p2:u-p1:2026-01-01',k:'note',a:'u-p1',t:'u-p2',v:{day:'2026-01-01',txt:'x'.repeat(999),n:'y'.repeat(99)}}},'u-p1');
          const i=f(R,{op:'del',id:'note:u-p2:u-p1:2026-01-01'},'outro');
          return{a,st,b,c,d,e,g,h,i,len:R['note:u-p2:u-p1:2026-01-01'].v.txt.length,n:R['note:u-p2:u-p1:2026-01-01'].v.n.length}})()""")
        ok(r['st'] == 'pend' and not r['b'] and not r['c'] and not r['d'] and not r['e'] and not r['g'] and not r['i'], '[%s] pedido forjado não muda estado' % tag, r)
        ok(r['len'] == 140 and r['n'] == 40, '[%s] recado e nome limitados' % tag, r)
        for p in pags:
            fecha(br, p, '%s %s' % (tag, p.role))


# ------------------------------------------------------------ visitas
def visita(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'visita %d' % w
        gm, p1, p2 = mesa_de_troca(br, url, False, w, h, mob)
        pags = [gm, p1, p2]
        presenca(pags)
        abrir_pet(p1, 'visit')
        p1.wait("document.querySelector('[data-v30=\"u-p2\"]')", 8, 'amigo na lista')
        p1.eval("document.querySelector('[data-v30=\"u-p2\"]').click()")
        espera(p1, "x30().o_visit&&x30().o_visit['u-p2']&&PET.coins===110", '[%s] primeira visita do dia: +10' % tag)
        p1.pause(300)
        foto(p1, 'visita-quarto-%d' % w)
        p1.eval("(()=>{window.__pet=petOfUid30;petOfUid30=u=>u==='u-p2'?{x30:{cos:{eq:{tt:'cacador'}}}}:window.__pet(u);petRender20()})()")
        espera(p1, "(document.querySelector('.o7-visit .x30-vhead .tt30')||{}).textContent==='Caçador de Interferências'", '[%s] o título aparece na casa do amigo' % tag, 4)
        p1.eval("petOfUid30=window.__pet;petRender20()")
        p1.eval("Promise.all([T3.soc.visit('u-p2'),T3.soc.visit('u-p2')])")
        p1.eval("document.getElementById('x30back').click()")
        p1.eval("document.querySelector('[data-v30=\"u-p2\"]').click()")
        p1.pause(500)
        ok(estado(p1)['coins'] == 110, '[%s] visitar de novo no dia não paga' % tag, estado(p1)['coins'])
        # carinho, petisco, curtida e recado
        p1.eval("(()=>{const b=document.querySelector('[data-care=\"care\"]');b.click();b.click();T3.soc.care('u-p2')})()")
        espera(p1, "document.querySelector('[data-care=\"care\"]').disabled&&PET.coins===112", '[%s] carinho uma vez por dia (+2)' % tag)
        espera(p1, "T3.soc.state.view.rx&&T3.soc.state.view.rx.m==='love'", '[%s] o gato do amigo reage' % tag, 4)
        p1.eval("(()=>{const b=document.querySelector('[data-care=\"treat\"]');b.click();b.click();T3.soc.treat('u-p2')})()")
        espera(p1, "document.querySelector('[data-care=\"treat\"]').disabled&&PET.coins===107", '[%s] petisco custa 5, uma vez' % tag)
        p1.eval("document.querySelector('[data-care=\"star\"]').click()")
        espera(p1, "document.querySelector('[data-care=\"star\"]').getAttribute('aria-pressed')==='true'", '[%s] curtida liga' % tag)
        xss = '<img src=x onerror="window.__xss=1">Oi!'
        p1.eval("(()=>{const t=document.getElementById('o7note');t.value=%s;document.getElementById('o7noteform').requestSubmit()})()" % json.dumps(xss))
        espera(p1, "document.querySelector('.o7-notes .o7-txt')", '[%s] recado assinado' % tag)
        ok(p1.eval("document.querySelector('.o7-notes .o7-txt').textContent===%s&&!document.querySelector('.o7-notes img')" % json.dumps(xss)), '[%s] recado aparece como texto' % tag)
        ok(p1.eval("document.getElementById('o7note').maxLength===140"), '[%s] recado limitado a 140 letras' % tag)
        ok(estado(p1)['x']['af'].get('u-p2') == 6, '[%s] afinidade do visitante' % tag, estado(p1)['x'].get('af'))
        base = estado(p2)['coins']
        resolve(pags, p2, "PET.coins===%d" % (base + 5 + 2 + 4 + 5 + 1), '[%s] o dono ganha uma vez por gentileza (+17)' % tag)
        ok(estado(p2)['x']['af'].get('u-p1') == 5 and estado(p2)['x']['recv'] == 5, '[%s] afinidade e contador do dono' % tag, [estado(p2)['x'].get('af'), estado(p2)['x'].get('recv')])
        ciclo(pags, 2)
        p2.eval("T3.soc.load(true).then(()=>T3.soc.settle())")
        recarrega(p2)
        p2.eval("T3.soc.load(true)")
        p2.pause(600)
        ok(estado(p2)['coins'] == base + 17, '[%s] F5 do dono não paga de novo' % tag, estado(p2)['coins'])
        abrir_pet(p2, 'visit')
        espera(p2, "document.querySelector('.o7-notes .o7-txt')&&document.querySelector('[data-ndel]')", '[%s] o dono lê o recado no próprio quarto' % tag)
        ok(p2.eval("!window.__xss&&!document.querySelector('.o7-notes img')"), '[%s] nada do recado vira código' % tag)
        foto(p2, 'visita-meu-quarto-%d' % w)
        p2.eval("(()=>{const b=document.querySelector('[data-ndel]');b.click()})()")
        ok(p2.eval("document.querySelector('[data-ndel]').textContent") == 'Confirmar', '[%s] apagar recado pede confirmação' % tag)
        p2.eval("document.querySelector('[data-ndel]').click()")
        resolve(pags, p2, "T3.soc.list().filter(r=>r.k==='note').length===0", '[%s] o dono apaga o recado' % tag)
        # F5 e outra "aba" do visitante: nada repete
        recarrega(p1)
        publica(p2, [gm, p1])
        abrir_pet(p1, 'visit')
        p1.wait("document.querySelector('[data-v30=\"u-p2\"]')", 8, 'amigo de volta')
        c = estado(p1)['coins']
        p1.eval("document.querySelector('[data-v30=\"u-p2\"]').click()")
        p1.eval("Promise.all([T3.soc.visit('u-p2'),T3.soc.care('u-p2'),T3.soc.treat('u-p2')])")
        p1.pause(500)
        ok(estado(p1)['coins'] == c, '[%s] F5 não repete bônus do dia' % tag, [c, estado(p1)['coins']])
        # falha no envio desfaz
        p1.eval("(()=>{window.__f=__fake.client.from;__fake.client.from=t=>{const q=window.__f(t);if(t==='campaign_rolls')q.insert=()=>Promise.resolve({error:{message:'rede caiu'}});return q};petTx20(()=>{const x=x30();delete x.o_care['u-p2']})})()")
        c = estado(p1)['coins']
        ok(p1.eval("T3.soc.care('u-p2')") is False and estado(p1)['coins'] == c and not estado(p1)['x']['o_care'].get('u-p2'), '[%s] envio que falha não paga nem gasta o dia' % tag)
        p1.eval("__fake.client.from=window.__f")
        p1.esperados = ('[social] care',)
        # visita pela tela do Mestre também vale
        abrir_pet(gm, 'visit')
        gm.wait("document.querySelector('[data-v30=\"u-p2\"]')", 8, 'Mestre vê os quartos')
        gm.eval("document.querySelector('[data-v30=\"u-p2\"]').click()")
        espera(gm, "T3.soc.list().some(r=>r.k==='visit'&&r.a==='u-gm')", '[%s] o Mestre grava direto' % tag)
        # a casa do Mestre aparece para os jogadores
        gm.eval("(()=>{petLoad20();petSave20(true);T3.soc.publishProfile()})()")
        resolve(pags, p1, "friends30().some(f=>f.u==='u-gm'&&f.n==='Mestre')", '[%s] o jogador enxerga a casa do Mestre' % tag)
        abrir_pet(p1, 'visit')
        espera(p1, "document.querySelector('[data-v30=\"u-gm\"]')", '[%s] a casa do Mestre está na lista' % tag)
        c = estado(p1)['coins']
        p1.eval("document.querySelector('[data-v30=\"u-gm\"]')?.click()")
        espera(p1, "document.getElementById('x30vroom')&&PET.coins===%d" % (c + 10), '[%s] o jogador visita o Mestre e ganha o bônus' % tag)
        for p in pags:
            fecha(br, p, '%s %s' % (tag, p.role))


# ------------------------------------------------------------ com o SQL
def sync_banco(pags):
    """a tabela perseus_social é uma só: o teste junta as linhas das páginas (vale a mais nova)"""
    todas = {}
    for p in pags:
        for r in p.eval("__fake.db.perseus_social||[]"):
            cur = todas.get(r['id'])
            resolvida = r.get('value', {}).get('st') not in (None, 'pend')
            if not cur or r['updated_at'] > cur['updated_at'] or (resolvida and cur.get('value', {}).get('st') == 'pend'):
                todas[r['id']] = r
    for p in pags:
        p.eval("(()=>{__fake.db.perseus_social=%s;__fake.emit('perseus_social','UPDATE',__fake.db.perseus_social[0]||{campaign_id:__fake.cid})})()" % json.dumps(list(todas.values())))
    pags[0].pause(500)


def banco(br, url):
    gm, p1, p2 = mesa_de_troca(br, url, True)
    pags = [gm, p1, p2]
    tag = 'com SQL'
    p1.eval("T3.soc.load(true)")
    ok(p1.eval("T3.soc.mode()") == 'db', '[%s] detecta a tabela nova' % tag)
    inicio = total([p1, p2])
    p1.eval("Promise.all([T3.soc.propose('u-p2','nat','ine'),T3.soc.propose('u-p2','nat','ine')])")
    p1.pause(400)
    ok(p1.eval("__fake.db.perseus_social.filter(r=>r.kind==='trade').length") == 1 and estado(p1)['esc'] == 1, '[%s] proposta pela função do banco, uma vez' % tag)
    sync_banco(pags)
    espera(p2, "T3.soc.incoming().length===1", '[%s] chega em tempo real, sem o Mestre' % tag)
    p2.eval("(()=>{const id=T3.soc.incoming()[0].id;T3.soc.act(id,'accept');T3.soc.act(id,'accept')})()")
    espera(p2, "x30().cards.nat===1&&!Object.keys(x30().esc).length", '[%s] aceite conclui na hora para quem aceita' % tag)
    sync_banco(pags)
    espera(p1, "x30().cards.ine===1&&!Object.keys(x30().esc).length", '[%s] e para quem propôs' % tag)
    ok(total([p1, p2]) == inicio, '[%s] nada duplicou nem sumiu' % tag, [inicio, total([p1, p2])])
    # o banco recusa quando a figurinha não está na ficha de um dos lados
    publica(p1, [gm, p2])
    publica(p2, [gm, p1])
    p1.eval("T3.soc.propose('u-p2','b_sapo','v_coroa')")
    p1.pause(300)
    sync_banco(pags)
    p2.wait("T3.soc.incoming().length===1", 8, 'proposta')
    p2.eval("__fake.db.character_sheets.find(s=>s.character_id==='ch-1').sheet_data.perseus={x30:{cards:{},esc:{}}}")
    antes = estado(p2)['cards']
    p2.eval("T3.soc.act(T3.soc.incoming()[0].id,'accept')")
    p2.pause(700)
    ok(estado(p2)['cards'] == antes and estado(p2)['esc'] == 0, '[%s] item indisponível: aceite desfeito, nada se perde' % tag, [antes, estado(p2)['cards'], estado(p2)['esc']])
    ok(any('não está mais disponível' in t for t in toasts(p2)), '[%s] avisa o motivo' % tag, toasts(p2)[-3:])
    p2.eval("T3.soc.act(T3.soc.incoming()[0].id,'decline')")
    p2.pause(300)
    sync_banco(pags)
    espera(p1, "x30().cards.b_sapo===1&&!Object.keys(x30().esc).length", '[%s] recusa devolve' % tag)
    # falha de rede na gravação de visita
    abrir_pet(p1, 'visit')
    publica(p2, [gm, p1])
    p1.esperados = ('[social] visit',)
    p2.esperados = ('[social] responder',)
    p1.eval("__fake.failSocial=1")
    c = estado(p1)['coins']
    ok(p1.eval("T3.soc.visit('u-p2')") is False and estado(p1)['coins'] == c, '[%s] falha do banco não paga' % tag)
    ok(p1.eval("T3.soc.visit('u-p2')") is True and estado(p1)['coins'] == c + 10, '[%s] tentar de novo funciona' % tag)
    ok(p1.eval("__fake.db.perseus_social.some(r=>r.kind==='visit'&&r.author==='u-p1')") and p1.eval("!__fake.db.campaign_rolls.some(r=>r.detail&&r.detail.cmb==='psocreq')"), '[%s] grava na tabela própria, sem pedir ao Mestre' % tag)
    sync_banco(pags)
    espera(p2, "(x30().recv||0)>=1", '[%s] o dono recebe sem o Mestre' % tag)
    ok(p1.eval("sb().from('perseus_social').upsert({campaign_id:camp3().id,id:'visit:u-p1:u-p2:2026-01-01',kind:'visit',author:'u-p2',target:'u-p1',value:{}}).then(r=>!!r.error)"), '[%s] (falso) não se grava em nome de outro' % tag)
    # foto direto no campaign_blobs
    abrir_pet(p1, 'deco')
    p1.eval(FOTO_JS)
    p1.eval("(()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,40,40);return T3.quarto.setPhoto(2,c.toDataURL('image/webp'))})()")
    espera(p1, "__fake.db.campaign_blobs.some(b=>b.key==='pfoto:u-p1:2')&&T3.soc.photoStatus(2,x30().ph[2])==='Compartilhada com a mesa.'", '[%s] a foto vai direto para campaign_blobs' % tag)
    sql = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'supabase', 'migrations', 'tulpa-perseus-social.sql'), encoding='utf-8').read().lower()
    codigo = '\n'.join(l.split('--')[0] for l in sql.splitlines())
    ok(all(s not in codigo for s in ('drop ', 'truncate', 'delete from', 'alter column')) and codigo.count('alter table') == 1, '[%s] migração sem drop, truncate nem delete' % tag)
    ok(codigo.count('security definer') == 4 and codigo.count('set search_path = public') == 5 and 'for update' in codigo and 'enable row level security' in codigo, '[%s] funções protegidas, trava de linha e RLS' % tag, [codigo.count('security definer'), codigo.count('set search_path = public')])
    for p in pags:
        fecha(br, p, '%s %s' % (tag, p.role))


# ------------------------------------------------------------ login e missões
RELOGIO = r"""(()=>{if(window.__RD)return 1;window.__RD=Date;window.__off=0;Date=class extends window.__RD{constructor(...a){if(a.length)super(...a);else super(window.__RD.now()+window.__off)}static now(){return window.__RD.now()+window.__off}};return 1})()"""


def diario(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        tag = 'diário %d' % w
        pg = nova(br, url, 'player', w, h, mob)
        abrir_pet(pg, 'miss')
        pg.eval(RELOGIO)
        prepara(pg, 0, {}, 'x.login=null;x.miss={};x.packs=0;')
        dias = lambda n: pg.eval("window.__off=%d*864e5;1" % n)
        espera(pg, "T3.diario.pending().login===1", '[%s] há recompensa para resgatar' % tag)
        pg.eval("T3.diario.badge()")
        ok(pg.eval("document.querySelector('[data-ptab=\"miss\"]').classList.contains('o7-dot')"), '[%s] ponto discreto na aba' % tag)
        ok(pg.eval("(()=>{const b=document.querySelector('.rl-item[data-id=\"vila\"]');return b.classList.contains('o7-dot')&&/recompensa/.test(b.getAttribute('aria-label'))})()"), '[%s] ponto no item da Vila, com texto para leitor de tela' % tag)
        abrir_pet(pg, 'miss')
        pg.eval("(()=>{const b=document.getElementById('o7claim');b.click();b.click();T3.diario.claimLogin();T3.diario.claimLogin()})()")
        pg.pause(400)
        e = estado(pg)
        ok(e['coins'] == 20 and e['x']['login']['streak'] == 1, '[%s] dia 1 paga uma vez' % tag, [e['coins'], e['x']['login']])
        ok(pg.eval("!document.getElementById('o7claim')&&document.querySelectorAll('.o7-cal li').length===7&&document.querySelectorAll('.o7-cal li.got').length===1"), '[%s] calendário de 7 dias marca o resgatado' % tag)
        recarrega(pg)
        pg.eval(RELOGIO)
        ok(pg.eval("T3.diario.claimLogin()") is None and estado(pg)['coins'] == 20, '[%s] F5 não repete' % tag)
        for d, moedas, pacotes in [(1, 50, 0), (2, 50, 1), (3, 90, 1), (4, 105, 2), (5, 165, 2)]:
            dias(d)
            r = pg.eval("T3.diario.claimLogin()")
            e = estado(pg)
            ok(r and r['day'] == d + 1 and e['coins'] == moedas and e['packs'] == pacotes, '[%s] dia %d da sequência' % (tag, d + 1), [r, e['coins'], e['packs']])
        dias(6)
        r = pg.eval("T3.diario.claimLogin()")
        e = estado(pg)
        ok(r['day'] == 7 and r['item'] == 'Perseus Aurora' and e['coins'] == 245 and e['packs'] == 3 and pg.eval("PET.own.sk.aurora===1"), '[%s] Dia 7 entrega o item exclusivo' % tag, r)
        dias(7)
        r = pg.eval("T3.diario.claimLogin()")
        ok(r['day'] == 1 and r['streak'] == 8, '[%s] depois do 7 volta ao Dia 1 e a sequência segue' % tag, r)
        dias(10)
        r = pg.eval("T3.diario.claimLogin()")
        ok(r['day'] == 1 and r['streak'] == 1 and estado(pg)['x']['login']['best'] == 8, '[%s] faltar um dia zera a sequência e guarda o recorde' % tag, r)
        dias(4)
        ok(pg.eval("T3.diario.claimLogin()") is None, '[%s] voltar o relógio não paga' % tag)
        # missões
        dias(20)
        prepara(pg, 0, {'nat': 6}, 'x.miss={};x.packs=0;x.missN=0;x.dayPerfect=0;')
        abrir_pet(pg, 'miss')
        L = pg.eval("T3.diario.missions().map(m=>[m.id,m.def.k,m.def.g])")
        ok(len(L) == 4 and len({i for i, k, g in L}) == 4 and len({(k, g) for i, k, g in L}) == 4, '[%s] quatro missões diferentes' % tag, L)
        ok(pg.eval("T3.diario.missions().map(m=>m.id).join()") == ','.join(i for i, k, g in L), '[%s] as mesmas missões no mesmo dia' % tag)
        pg.eval("petTx20(()=>{const x=x30();x.miss={day:day30(),list:['sell3','play3','dist3','play_eco'].map(id=>({id,p:0,done:false,paid:false})),bonus:false,swap:false}})")
        pg.eval("T3.col.sellDups()")
        espera(pg, "x30().miss.list[0].done", '[%s] vender conta para a missão' % tag)
        pg.eval("(()=>{['eco','voo','eco'].forEach(g=>{T3.diario.progress('play',{g});T3.diario.progress('distinct',{g})})})()")
        ok(pg.eval("(()=>{const m=x30().miss.list;return m[1].done&&m[3].done&&!m[2].done&&m[2].p===2})()"), '[%s] progresso por jogo e por jogos diferentes' % tag, pg.eval('x30().miss.list'))
        c = estado(pg)['coins']
        abrir_pet(pg, 'miss')
        ok(estado(pg)['coins'] == c and pg.eval("document.querySelectorAll('[data-claim]').length===3"), '[%s] resgate manual' % tag)
        ok(pg.eval("document.getElementById('o7bonus').disabled"), '[%s] bônus só com as quatro' % tag)
        pg.eval("(()=>{const b=document.querySelector('[data-claim=\"sell3\"]');b.click();b.click();T3.diario.claimMission('sell3')})()")
        pg.pause(350)
        ok(estado(pg)['coins'] == c + 20, '[%s] missão paga uma vez' % tag, [c, estado(pg)['coins']])
        pg.eval("T3.diario.swap('dist3')")
        pg.pause(200)
        s = pg.eval("({l:x30().miss.list.map(m=>m.id),sw:x30().miss.swap})")
        ok('dist3' not in s['l'] and s['sw'] and pg.eval("T3.diario.swap(x30().miss.list[2].id)") is False, '[%s] uma troca de missão por dia' % tag, s)
        pg.eval("petTx20(()=>{const m=x30().miss.list;m[2].done=true;m[2].p=99})")
        pg.eval("(async()=>{for(const m of x30().miss.list.slice())await T3.diario.claimMission(m.id)})()")
        pg.pause(300)
        c = estado(pg)['coins']
        pg.eval("Promise.all([T3.diario.claimBonus(),T3.diario.claimBonus()])")
        e = estado(pg)
        ok(e['coins'] == c + 60 and e['packs'] == 1 and e['x']['dayPerfect'] == 1 and e['x']['missN'] == 4, '[%s] bônus do dia uma vez' % tag, [c, e['coins'], e['packs'], e['x'].get('missN')])
        foto(pg, 'diario-%d' % w)
        # virada do dia paga o que ficou para trás
        pg.eval("petTx20(()=>{const x=x30();x.miss.list[0].paid=false;x.miss.list[0].done=true})")
        c = estado(pg)['coins']
        dias(21)
        L2 = pg.eval("T3.diario.missions().map(m=>[m.done,m.paid])")
        ok(estado(pg)['coins'] > c and len(L2) == 4 and not any(d for d, p in L2), '[%s] virada paga o pendente e sorteia de novo' % tag, [c, estado(pg)['coins'], L2])
        dias(20)
        ok(pg.eval("T3.diario.missions().every(m=>!m.done)&&x30().miss.day>day30()"), '[%s] voltar o relógio não sorteia nem paga de novo' % tag)
        dias(0)
        # uma partida de verdade conta (com o Arcade carregado sob demanda)
        prepara(pg, 50, {}, "x.miss={day:day30(),list:['play_eco','dist3','play3','multi1'].map(id=>({id,p:0,done:false,paid:false}))};x.plays={};x.spec=null;x.gyro=null;")
        pg.eval("T3.ensureArcadeLoaded()")
        pg.wait("window.GFX60&&T3.ost&&T3.arcSpec&&T3.giro", 25, 'Arcade carregado')

        def joga(g, extra=''):
            pg.eval("(()=>{if(!MG.open)T3.mgOpen();mgLeaveRoom();mgIdle();mgCreate(%s,false)})()" % json.dumps(g))
            if pg.eval("MG.view==='setup'"):
                pg.eval("document.getElementById('s38Go').click()")
            pg.wait("MG.view==='game'&&MG.g&&MG.room.g===%s" % json.dumps(g), 10, 'partida de ' + g)
            pg.eval("MG.C.t0=Date.now()-1")
            if extra:
                pg.eval(extra)
                pg.pause(2400)
            pg.eval("MG.C.finish({title:'Fim',rows:[{u:MG.C.me,n:'Eu',c:0,s:5,w:true}]})")
            pg.pause(600)

        joga('eco')
        s = estado(pg)['x']
        ok(s['plays'].get('eco') == 1 and s['miss']['list'][0]['done'] and s['miss']['list'][1]['p'] == 1 and s['miss']['list'][2]['p'] == 1, '[%s] fim de partida conta para missões e conquistas' % tag, [s['plays'], s['miss']['list']])
        # espectador e inclinação (estado simulado; o modo em si é coberto pelo onda6.py)
        joga('sudoku', "(()=>{MG.spec=true;window.__sp=T3.arcSpec.state;T3.arcSpec.state=()=>({on:true,target:window.__alvo=(window.__alvo==='a'?'b':'a')});window.__gy=T3.giro.state;T3.giro.state=()=>({listening:true,raw:3})})()")
        pg.eval("(()=>{T3.arcSpec.state=window.__sp;T3.giro.state=window.__gy;MG.spec=false})()")
        pg.pause(400)
        s = estado(pg)['x']
        ok(s.get('spec', {}).get('n') == 1 and s['spec'].get('multi') == 1 and s.get('gyro', {}).get('n') == 1 and s['gyro']['g'].get('sudoku'), '[%s] espectador e inclinação são contados uma vez por partida' % tag, [s.get('spec'), s.get('gyro')])
        ok(s['miss']['list'][2]['p'] == 2 and s['miss']['list'][1]['p'] == 2, '[%s] cada partida conta uma vez' % tag, s['miss']['list'])
        ok(pg.eval("T3.diario.flawless('sudoku',{w:false})") is False, '[%s] derrota nunca é impecável' % tag)
        fecha(br, pg, tag)


# ------------------------------------------------------------ conquistas
def conquistas(br, url):
    pg = nova(br, url)
    abrir_pet(pg, 'ach')
    pg.wait("typeof prog38==='function'&&Object.keys(GAMES12).length>=45&&/de 345/.test(document.querySelector('.pt-ring')?.parentElement.textContent||'')", 25, 'conquistas completas')
    r = pg.eval("({n:Object.keys(ACH).length,s:Object.values(ACH).filter(a=>a.secret).length,o:T3.diario.achievements,j:Object.keys(GAMES12).filter(g=>GAMES12[g].status!=='soon'),dup:new Set(Object.values(ACH).map(a=>a.n)).size})")
    ok(r['n'] == 345 and r['s'] == 71, '[conquistas] 345 no total, 71 secretas', [r['n'], r['s']])
    ok(len(r['o']) == 84 and len(r['j']) == 45 and all('o7g_' + g in r['o'] for g in r['j']), '[conquistas] uma para cada um dos 45 jogos', len(r['o']))
    reps = pg.eval("Object.values(ACH).map(a=>a.n).filter((n,i,L)=>L.indexOf(n)!==i)")
    ok(not reps, '[conquistas] nomes não se repetem', reps)
    for g in ('spec', 'gir', '_p', '_v', '_c', '_set', '_t', '_l', '_m'):
        ok(any(g in a for a in r['o']), '[conquistas] há conquistas do grupo ' + g)
    claude = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'CLAUDE.md'), encoding='utf-8').read()
    ok('%d no total, %d secretas' % (r['n'], r['s']) in claude, '[conquistas] a contagem do CLAUDE.md confere')
    pg.eval("(()=>{ARC.ach={};arcSave();petTx20(()=>{const x=x30();Object.assign(x,{plays:{},spec:null,gyro:null,face:{},ph:{},n_visit:0,n_treat:0,n_note:0,n_star:0,recv:0,nightVisit:0,sold:0,packsOpen:0,trN:0,trMyth:0,login:null,dayPerfect:0,missN:0,flawDone:0,af:{},setDone:{},cards:{}});x.mv.on={};PET.eq={sk:'orig',ht:'',ac:'',bg:'quarto'};PET.own.sk={orig:1}})})()")
    pg.pause(500)
    pg.eval("T3.diario.check()")
    pg.pause(500)
    ok(pg.eval("T3.diario.achievements.filter(a=>ARC.ach[a]).length") == 0, '[conquistas] conta nova não ganha nada de graça', pg.eval("T3.diario.achievements.filter(a=>ARC.ach[a])"))
    pg.eval("""petTx20(()=>{const x=x30(),games=Object.keys(GAMES12).filter(g=>GAMES12[g].status!=='soon');
      Object.assign(x,{plays:Object.fromEntries(games.map(g=>[g,10])),spec:{n:10,multi:1},gyro:{n:10,g:{salto:1,corrida:1,coleta:1}},face:Object.fromEntries(FACES20.slice(0,6).map(f=>[f,1])),ph:{1:1,2:2,3:3,4:4},
       n_visit:10,n_treat:5,n_note:1,n_star:1,recv:10,nightVisit:1,sold:50,packsOpen:10,trN:5,trMyth:1,login:{best:14,total:30,streak:14,last:'2000-01-01'},dayPerfect:1,missN:25,flawDone:1,af:{a:20},setDone:{veu:1,arqueo:1,retro:1},cards:Object.fromEntries(CARDS30.slice().sort((a,b)=>(b.r==='m')-(a.r==='m')).slice(0,70).map(c=>[c.id,1]))});
      x.mv.on=Object.fromEntries(Object.keys(MV30).slice(0,10).map(k=>[k,1]));PET.eq={sk:'noir',ht:'',ac:'',bg:'telhado'};PET.own.sk={orig:1,noir:1,neon:1,pirata:1,chef:1,samurai:1}})""")
    pg.pause(300)
    pg.eval("T3.diario.check()")
    pg.pause(900)
    falta = pg.eval("T3.diario.achievements.filter(a=>!ARC.ach[a])")
    ok(not falta, '[conquistas] todas as 83 do diário têm gatilho que dá para cumprir', falta)
    abrir_pet(pg, 'ach')
    ok(pg.eval("document.querySelectorAll('.pt-medal').length") == 345, '[conquistas] vitrine mostra todas', pg.eval("document.querySelectorAll('.pt-medal').length"))
    ok(pg.eval("(()=>{ARC.ach={};petRender20();return[...document.querySelectorAll('.pt-medal.secret')].length})()") == 71, '[conquistas] secretas escondidas')
    fecha(br, pg, 'conquistas')


# ------------------------------------------------------------ telas
TOQUE_JS = r"""(()=>{const ruins=[];document.querySelectorAll('#ptBody button,#ptBody select,#ptBody textarea,#ptBody .o7-file').forEach(e=>{if(!e.closest('.o7-deco,.o7-album,.o7-packs,.o7-trview,.o7-visit,.o7-diario,.x30-sub'))return;const r=e.getBoundingClientRect();if(!r.width)return;if(r.height<43.5||r.width<43.5)ruins.push((e.className||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height))});return ruins})()"""
CONTRASTE_JS = r"""(()=>{
 /* o canvas converte qualquer cor CSS (oklab, color-mix...) para RGBA */
 const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});
 const rgb=c=>{cx.clearRect(0,0,1,1);cx.fillStyle='rgba(0,0,0,0)';cx.fillStyle=c;cx.fillRect(0,0,1,1);const d=cx.getImageData(0,0,1,1).data;return{r:d[0],g:d[1],b:d[2],a:d[3]/255}};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const mix=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
 const fundo=e=>{const pilha=[];for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p),c=rgb(s.backgroundColor);if(s.backgroundImage.includes('gradient'))return null;if(c.a>0){pilha.push(c);if(c.a>=1)break}}return pilha.reverse().reduce((b,c)=>mix(c,b),{r:18,g:13,b:24,a:1})};
 const ruins=[];let n=0;
 for(const e of document.querySelectorAll('#ptBody *,.pt-head *')){if(!e.getClientRects().length||![...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim().length>1))continue;if(e.closest('button:disabled,.lock,[aria-hidden="true"],.o7-sr,select'))continue;const b=fundo(e);if(!b)continue;n++;
   const t=mix(rgb(getComputedStyle(e).color),b),a=lum(t),z=lum(b),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(r<4.5)ruins.push([e.textContent.trim().slice(0,28),+r.toFixed(2),e.className])}
 return{n,ruins:ruins.slice(0,6)}})()"""


def telas(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        gm, p1, p2 = mesa_de_troca(br, url, False, w, h, mob)
        pg = p1
        prepara(pg, 500, {'nat': 3, 'v_fio': 1, 'b_dragao': 1}, 'x.packs=2;')
        p1.eval("T3.soc.propose('u-p2','nat','ine')")
        p1.pause(300)
        temas = pg.eval("[''].concat(['cyber','aero','academia','webcore'].map(k=>AES.find(a=>a.id.includes(k))).filter(Boolean).map(a=>'ae:'+a.id),['light','dark'])")
        for tema in temas:
            if tema:
                pg.eval("prefs.theme=%s;T3.applyPrefs();1" % json.dumps(tema))
                pg.pause(150)
            for tab, sub in [('room', None), ('shop', None), ('deco', None), ('visit', None), ('visit-room', None), ('gacha', 'cap'), ('gacha', 'pack'), ('gacha', 'alb'), ('gacha', 'trade'), ('miss', None), ('ach', None), ('rank', None)]:
                if tab == 'visit-room':
                    abrir_pet(pg, 'visit')
                    pg.wait("document.querySelector('[data-v30]')", 8, 'amigo')
                    pg.eval("document.querySelector('[data-v30]').click()")
                else:
                    abrir_pet(pg, tab, sub)
                if tab == 'gacha' and sub == 'alb':
                    pg.eval("document.querySelector('[data-card=\"nat\"]')?.click()")
                pg.pause(250)
                tag = 'telas %d %s%s%s' % (w, tab, '-' + sub if sub else '', ' ' + tema if tema else '')
                ov = pg.eval(OVERFLOW_JS)
                ok(not ov['bad'] and ov['sw'] <= ov['W'], '[%s] sem estouro horizontal' % tag, ov)
                ok(pg.eval("document.getElementById('mgMain').scrollWidth<=document.getElementById('mgMain').clientWidth+1"), '[%s] sem rolagem lateral no painel' % tag)
                if mob and tab not in ('room', 'shop', 'ach', 'rank'):
                    t = pg.eval(TOQUE_JS)
                    ok(not t, '[%s] alvos de toque de 44 px' % tag, t[:5])
                if tab not in ('shop',):
                    c = pg.eval(CONTRASTE_JS)
                    ok(c['n'] > 0 and not c['ruins'], '[%s] contraste de 4,5:1 ou mais' % tag, c)
                if not tema:
                    foto(pg, 'tela-%d-%s%s' % (w, tab, '-' + sub if sub else ''))
                    if tab in ('visit-room', 'deco', 'miss') and CAPTURAS:
                        pg.eval("document.getElementById('mgMain').scrollTop=620")
                        foto(pg, 'tela-%d-%s-baixo' % (w, tab))
        # teclado: dá para chegar e acionar
        abrir_pet(pg, 'gacha', 'alb')
        pg.eval("document.querySelector('[data-card=\"nat\"]').focus()")
        pg.key('Enter', 'Enter', 13, text='\r')
        espera(pg, "document.querySelector('.o7-detail')&&document.activeElement.dataset.card==='nat'", '[telas %d] álbum pelo teclado, foco preservado' % w)
        for p in (gm, p1, p2):
            fecha(br, p, 'telas %d %s' % (w, p.role))


def main():
    srv = Server()
    br = Browser(('--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'))
    try:
        for nome, fn in [('rosto', rosto), ('quarto', quarto), ('fotos', fotos), ('album', album), ('troca', troca),
                         ('visita', visita), ('banco', banco), ('diario', diario), ('conquistas', conquistas), ('telas', telas)]:
            if SO and SO != nome:
                continue
            t0 = time.time()
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, '[%s] roteiro interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-1100:]))
            print('%s: %.0f s, %d verificações, %d falhas' % (nome, time.time() - t0, TOTAL[0], len(FALHAS)), flush=True)
    finally:
        br.close()
        srv.close()
    for n in NOTAS:
        print('nota:', n)
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' -', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    main()
