"""Onda 21 · Fase 4 · repaginação: dock, Barra do Grupo, densidade, modos de
trabalho, mini-ficha, Zen, atalhos e o cockpit do Mestre.

    python tests/onda21_repaginacao.py            (da raiz do repositório)
    python tests/onda21_repaginacao.py --so fase1
    python tests/onda21_repaginacao.py --capturas

Edge sem janela e Supabase falso; nada toca a produção.
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser, SAIDA, OVERFLOW_JS  # noqa: E402
from onda6 import ok, FALHAS, TOTAL  # noqa: E402
from onda18_polimento import abre, mesa_aberta, tecla  # noqa: E402
from onda19_expediente import par, leva  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
CAPTURAS = '--capturas' in sys.argv
SHOTS = os.path.join(SAIDA, 'shots', 'onda21')
TELAS = [(390, 844), (768, 1024), (1366, 768), (1440, 900)]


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


def dentro(pg, sel):
    return pg.eval("(()=>{const e=document.querySelector(%s);if(!e||!e.getClientRects().length)return false;const r=e.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()" % json.dumps(sel))


# ------------------------------------------------------------------ fase 1
def fase1(br, url):
    gm, pl = par(br, url)
    gm.pause(300)
    cats = gm.eval("[...document.querySelectorAll('#mapTools>.mt-row>.dk')].map(g=>g.dataset.dk)")
    ok(cats == ['mapa', 'luz', 'moldes', 'cena', 'mestre'], '[dock] cinco categorias para o Mestre', cats)
    soltos = gm.eval("[...document.querySelectorAll('#mapTools>.mt-row:not(.mt-view)>.mt-btn')].length")
    ok(soltos <= 6, '[dock] poucos botões soltos na barra', soltos)
    ok(gm.eval("['edit','fog','grid','maps','tokens','zin','zout','fit'].every(i=>document.querySelector('#mapTools [data-mt='+i+']'))"), '[dock] todos os botões antigos continuam')
    ok(gm.eval("['tpl','mping'].every(i=>document.querySelector('#mapTools [data-m2='+i+']'))&&!!document.querySelector('#mapTools .dc-open')&&!!document.querySelector('#mapTools .es-open')"), '[dock] e os das camadas novas')
    gm.eval("document.querySelector('.dk[data-dk=mapa]>.dk-cat').click()")
    gm.pause(200)
    ok(gm.eval("!document.querySelector('.dk[data-dk=mapa]>.dk-pop').hidden") and dentro(gm, '.dk[data-dk=mapa]>.dk-pop'), '[dock] menu abre dentro da tela')
    foto(gm, 'dock-aberto')
    gm.eval("document.querySelector('.dk-pop [data-mt=grid]').click()")
    ok(gm.eval("document.getElementById('modalWrap').classList.contains('open')&&document.querySelector('.dk[data-dk=mapa]>.dk-pop').hidden"), '[dock] a ferramenta funciona e o menu fecha')
    gm.eval("closeModal()")
    gm.eval("document.querySelector('.dk[data-dk=mapa]>.dk-cat').click()")
    tecla(gm, 'Escape', 'Escape')
    ok(gm.eval("document.querySelector('.dk[data-dk=mapa]>.dk-pop').hidden"), '[dock] Esc fecha o menu')
    ok(not pl.eval("!!document.querySelector('#mapTools [data-mt=tokens], #mapTools [data-mt=maps], #mapTools .npc-fab, #mapTools .es-open')"), '[dock] jogadora sem ferramentas do Mestre')

    # barra do grupo
    gm.wait("document.querySelectorAll('#partyBar .pb-it').length===2", 6, 'grupo')
    ok(gm.eval("[...document.querySelectorAll('#partyBar .pb-it')].every(li=>li.querySelectorAll('.pb-bar').length===3)"), '[grupo] três barras por personagem')
    gm.eval("(()=>{const c=chars3().find(c=>nm(c)==='Helena Prado');adjustResource(c.id,'vital',-3)})()")
    gm.wait("[...document.querySelectorAll('#partyBar .pb-bar.vt')].some(b=>b.getAttribute('aria-label')==='Vital 9 de 27')", 6, 'vital ao vivo')
    ok(True, '[grupo] recurso muda ao vivo')
    gm.eval("document.querySelector('#partyBar .pb-more').click()")
    ok(gm.eval("[...document.querySelectorAll('.pb-menu [data-pba]')].map(b=>b.dataset.pba)").__contains__('ficha'), '[grupo] menu do personagem')
    foto(gm, 'grupo-menu')
    gm.eval("T3.party.close();document.querySelector('#partyBar .pb-toggle').click()")
    ok(gm.eval("document.querySelector('#partyBar .pb-list').hidden"), '[grupo] recolhe')
    gm.eval("document.querySelector('#partyBar .pb-toggle').click()")
    # status ocultos
    gm.eval("toggleHideStats(chars3().find(c=>nm(c)==='Dr. Caio Montenegro de Albuquerque'))")
    gm.pause(1800)
    ok(gm.eval("!document.querySelector('#partyBar .pb-hid')"), '[grupo] o Mestre continua vendo')

    # densidade
    antes = gm.eval("document.getElementById('mapStage').getBoundingClientRect().height")
    gm.eval("T3.openSettings()")
    ok(gm.eval("document.querySelectorAll('#modalBody [data-dens-op]').length===2"), '[densidade] seletor na Aparência')
    gm.eval("document.querySelector('#modalBody [data-dens-op=compacta]').click();closeModal()")
    gm.pause(500)
    ok(gm.eval("document.body.dataset.dens==='compacta'&&localStorage.getItem('tulpa_dens')==='compacta'"), '[densidade] guardada no aparelho')
    depois = gm.eval("document.getElementById('mapStage').getBoundingClientRect().height")
    ok(depois >= antes, '[densidade] o mapa não encolhe', (antes, depois))
    gm.eval("T3.dens.set('conforto')")
    tela_ok(gm, 'mesa do Mestre 1440')
    fecha(br, gm, 'f1 gm')
    fecha(br, pl, 'f1 jogadora')


# ------------------------------------------------------------------ fase 2
def fase2(br, url):
    gm, pl = par(br, url)
    gm.pause(300)
    gm.eval("document.getElementById('wsBtn').click()")
    ok(gm.eval("document.querySelectorAll('#wsMenu [data-ws]').length>=4"), '[modos] quatro modos')
    foto(gm, 'modos')
    for modo, aba in (('narrativa', 'chat'), ('combate', 'combate'), ('investigacao', 'docs'), ('intervalo', 'chat')):
        gm.eval("T3.trabalho.set(%s)" % json.dumps(modo))
        gm.pause(350)
        ok(gm.eval("M6.tab===%s&&T3.trabalho.get()===%s" % (json.dumps(aba), json.dumps(modo))), '[modos] %s abre a aba %s' % (modo, aba))
    gm.eval("T3.trabalho.set('investigacao')")
    gm.pause(300)
    ok(dentro(gm, '#wsBar'), '[modos] alternância da investigação à vista')
    gm.eval("[...document.querySelectorAll('#wsBar button')].find(b=>b.textContent.includes('Bancada')).click()")
    gm.wait("!!document.querySelector('#bn60r:not(.hide)')", 6, 'bancada')
    ok(dentro(gm, '#wsBar'), '[modos] continua à vista com a Bancada aberta')
    gm.eval("[...document.querySelectorAll('#wsBar button')].find(b=>b.textContent.includes('Mesa')).click()")
    gm.wait("viewKey()==='hub:table'&&!document.querySelector('#bn60r:not(.hide)')", 6, 'volta à mesa')
    ok(True, '[modos] volta para a Mesa')
    gm.eval("T3.trabalho.set('')")

    # mini-ficha
    ok(not pl.eval("T3.gaveta.open(chars3().find(c=>c.ownerId!==uid3()).id)"), '[gaveta] jogadora não abre a de outra pessoa')
    pl.eval("document.getElementById('gvBtn').click()")
    pl.wait("!!document.querySelector('#fichaDrawer .gv-res')", 6, 'gaveta')
    ok(pl.eval("viewKey()==='hub:table'&&document.querySelectorAll('#fichaDrawer [data-gva]').length===8"), '[gaveta] abre sem sair do mapa, com os atributos')
    antes = pl.eval("document.querySelectorAll('#rollHistoryList>*').length")
    pl.eval("document.querySelector('#fichaDrawer [data-gva]').click()")
    pl.wait("__fake.db.campaign_rolls.length>0", 6, 'rolagem')
    ok(True, '[gaveta] rolagem registrada na mesa')
    v = pl.eval("Number(dOf6(charById(T3.gaveta.aberta)).vital)")
    pl.eval("document.querySelector('#fichaDrawer [data-gvr=\"vital|-1\"]').click()")
    pl.wait("Number(dOf6(charById(T3.gaveta.aberta)).vital)===%d" % (v - 1), 6, 'recurso')
    ok(True, '[gaveta] ajusta o recurso')
    foto(pl, 'gaveta')
    tecla(pl, 'Escape', 'Escape')
    pl.eval("document.querySelector('#fichaDrawer [data-gvx]')&&T3.gaveta.close()")
    ok(pl.eval("!document.getElementById('fichaDrawer')"), '[gaveta] fecha')

    # zen
    gm.eval("document.activeElement&&document.activeElement.blur()")
    tecla(gm, 'KeyF', 'F', True)
    gm.pause(500)
    ok(gm.eval("T3.zen.on&&(()=>{const r=document.getElementById('mapStage').getBoundingClientRect();return r.width>=innerWidth-1&&r.height>=innerHeight-1})()"), '[zen] Shift+F: o mapa ocupa a tela')
    ok(dentro(gm, '#zenSair'), '[zen] botão para sair à vista')
    foto(gm, 'zen')
    tecla(gm, 'Escape', 'Escape')
    ok(gm.eval("!T3.zen.on&&!document.getElementById('zenSair')"), '[zen] Esc restaura')

    # atalhos
    tecla(gm, 'Slash', '?', True)
    gm.wait("!!document.querySelector('#modalBody .kb')", 4, 'atalhos')
    ok(gm.eval("document.querySelectorAll('#modalBody .kb section').length>=4"), '[atalhos] por área')
    foto(gm, 'atalhos')
    gm.eval("closeModal()")
    gm.eval("(()=>{const i=document.createElement('input');i.id='t21';document.body.appendChild(i);i.focus()})()")
    tecla(gm, 'Slash', '?', True)
    tecla(gm, 'KeyF', 'F', True)
    gm.pause(300)
    ok(gm.eval("!document.querySelector('#modalWrap.open')&&!T3.zen.on"), '[atalhos] nada dispara ao digitar num campo')
    gm.eval("document.getElementById('t21').remove()")
    fecha(br, gm, 'f2 gm')
    fecha(br, pl, 'f2 jogadora')


# ------------------------------------------------------------------ fase 3: cockpit
def envia(de, para):
    de.eval("flushState6&&isGM6()&&flushState6()")
    de.pause(450)
    leva(de, para)


def pedidos_de(de, para, cmb):
    r = de.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb===%s)" % json.dumps(cmb))
    para.eval("%s.forEach(r=>tulpaOnCombatRow(r))" % json.dumps(r))


def pedidos(de, para):
    """Entrega no Mestre as linhas de pedido gravadas pela jogadora (o tempo real)."""
    linhas = de.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb==='cockresp')")
    para.eval("%s.forEach(r=>tulpaOnCombatRow(r))" % json.dumps(linhas))


def cockpit(br, url):
    gm, pl = par(br, url)
    gm.pause(300)
    ok(gm.eval("!!document.querySelector('#mapTools .ck-open')"), '[cockpit] botão no mapa')
    gm.eval("T3.cockpit.open()")
    ok(gm.eval("document.querySelectorAll('#modalBody [data-ckt]').length===4&&document.querySelectorAll('.ck-quem input').length===2"), '[cockpit] janela com as quatro ferramentas')
    foto(gm, 'cockpit-janela')
    gm.eval("closeModal()")

    # teste em grupo
    gm.eval("T3.cockpit.pedir({kind:'skill',key:BASE_SKILLS[0],cd:5})")
    ok(gm.eval("document.querySelectorAll('#ckRoll li').length===2"), '[teste] o Mestre vê todos os personagens')
    envia(gm, pl)
    pl.wait("!!document.querySelector('#ckRoll [data-ck^=rolar]')", 8, 'pedido na jogadora')
    ok(pl.eval("document.querySelectorAll('#ckRoll li').length===1&&!document.querySelector('#ckRoll').textContent.includes('DT ')"), '[teste] jogadora vê só o dela, sem a DT')
    foto(pl, 'cockpit-teste-jogadora')
    pl.eval("document.querySelector('#ckRoll [data-ck^=rolar]').click()")
    pl.wait("!!document.querySelector('#ckRoll li.ck-feito')", 8, 'rolou')
    pedidos(pl, gm)
    gm.wait("Object.keys(M6.state.cockpit.roll.res).length===1", 8, 'resposta no Mestre')
    ok(gm.eval("/1 de 2/.test(document.querySelector('#ckRoll').textContent)&&!!document.querySelector('#ckRoll li.ck-passou,#ckRoll li.ck-crit,#ckRoll li.ck-falha')"), '[teste] o Mestre vê quem passou, ao vivo')
    gm.eval("document.querySelector('#ckRoll [data-ck^=rolar]').click()")
    gm.wait("Object.keys(M6.state.cockpit.roll.res).length===2", 8, 'Mestre rola por quem falta')
    foto(gm, 'cockpit-teste-mestre')
    # uma resposta de quem não é dono é ignorada
    ok(gm.eval("T3.cockpit.registra(Object.keys(M6.state.cockpit.roll.res)[0],{id:M6.state.cockpit.roll.id,total:99,best:20})===false"), '[teste] a primeira resposta vale')
    gm.eval("document.querySelector('#ckRoll [data-ck=roll-x]').click()")
    ok(gm.eval("!M6.state.cockpit.roll&&document.getElementById('ckRoll').hidden"), '[teste] o Mestre encerra')

    # enquete
    gm.eval("T3.cockpit.enquete('Por onde vão?',['Porão','Sótão','Rua'])")
    envia(gm, pl)
    pl.wait("document.querySelectorAll('#ckPoll [data-ck^=voto]').length===3", 8, 'enquete na jogadora')
    pl.eval("document.querySelector('#ckPoll [data-ck=\\'voto|1\\']').click()")
    pl.pause(400)
    pedidos(pl, gm)
    gm.wait("Object.values(M6.state.cockpit.poll.votes).includes(1)", 8, 'voto no Mestre')
    gm.eval("document.querySelector('#ckPoll [data-ck=\\'voto|0\\']').click()")
    ok(gm.eval("Object.keys(M6.state.cockpit.poll.votes).length===2"), '[enquete] um voto por pessoa')
    envia(gm, pl)
    pl.wait("/2 votos/.test(document.querySelector('#ckPoll').textContent)", 8, 'barras na jogadora')
    ok(True, '[enquete] barras ao vivo para os dois')
    foto(pl, 'cockpit-enquete')
    gm.eval("document.querySelector('#ckPoll [data-ck=poll-fim]').click()")
    ok(gm.eval("M6.state.cockpit.poll.closed&&[...document.querySelectorAll('#ckPoll [data-ck^=voto]')].every(b=>b.disabled)"), '[enquete] encerra')
    gm.eval("document.querySelector('#ckPoll [data-ck=poll-x]').click()")
    envia(gm, pl)
    pl.wait("document.getElementById('ckPoll').hidden", 8, 'some na jogadora')
    pl.eval("T3.cockpit.enquete('Descansamos?',['Sim','Não'])")
    pl.pause(500)
    pedidos(pl, gm)
    gm.wait("M6.state.cockpit.poll&&M6.state.cockpit.poll.q==='Descansamos?'", 8, 'proposta')
    ok(True, '[enquete] jogadora propõe e o Mestre recebe')
    gm.eval("T3.cockpit.limpar()")

    # cronômetro
    gm.eval("T3.cockpit.timer(20,{label:'A porta cede',tick:true})")
    envia(gm, pl)
    pl.wait("!!document.querySelector('#ckTimer .ck-clock')", 8, 'cronômetro na jogadora')
    ok(not pl.eval("!!document.querySelector('#ckTimer button')"), '[tempo] jogadora não comanda')
    pl.wait("document.getElementById('ckTimer').classList.contains('urgente')", 10, 'alerta')
    ok(True, '[tempo] alerta nos 15 segundos finais')
    gm.eval("document.querySelector('#ckTimer [data-ck=pausa]').click()")
    parado = gm.eval("document.querySelector('#ckTimer .ck-clock').textContent")
    gm.pause(1300)
    ok(gm.eval("document.querySelector('#ckTimer .ck-clock').textContent") == parado, '[tempo] pausa segura o relógio', parado)
    gm.eval("document.querySelector('#ckTimer [data-ck=mais]').click()")
    ok(gm.eval("M6.state.cockpit.timer.left>30"), '[tempo] soma 30 segundos')
    foto(gm, 'cockpit-tempo')
    gm.eval("T3.cockpit.limpar()")

    # chefe
    gm.eval("T3.cockpit.chefe({name:'O Zelador',sub:'O que sobrou',phases:3,max:90,hide:false,lair:'As luzes piscam'})")
    envia(gm, pl)
    pl.wait("/90 \\/ 90/.test(document.querySelector('#ckBoss')?.textContent||'')", 8, 'barra na jogadora')
    gm.eval("T3.cockpit.golpe(-40)")
    envia(gm, pl)
    pl.wait("/50 \\/ 90/.test(document.querySelector('#ckBoss').textContent)&&/Fase 2 de 3/.test(document.querySelector('#ckBoss').textContent)&&/Ferido/.test(document.querySelector('#ckBoss').textContent)", 8, 'dano')
    ok(True, '[chefe] dano, fase e estágio')
    foto(pl, 'cockpit-chefe')
    cand = gm.eval("(()=>{const t=(M6.state.tokens||[]).map(t=>charById(t.charId)).find(c=>c&&gmChar6(c));return t?t.id:''})()")
    if cand:
        gm.eval("T3.cockpit.chefe({charId:%s,name:'A Sombra',phases:2,hide:true})" % json.dumps(cand))
        ok(gm.eval("M6.state.cockpit.boss.hp===null&&M6.state.cockpit.boss.max===null&&M6.state.cockpit.boss.pct>0"), '[chefe] números ocultos não vão para a mesa')
        pct = gm.eval("M6.state.cockpit.boss.pct")
        gm.eval("adjustResource(%s,'vital',-5)" % json.dumps(cand))
        gm.wait("M6.state.cockpit.boss.pct<%d" % pct, 6, 'acompanha a ficha')
        ok(True, '[chefe] a barra segue o Vital da criatura')
        envia(gm, pl)
        pl.wait("/Intacto|Ferido|Descontrolado|Colapso/.test(document.querySelector('#ckBoss').textContent)&&!/\\d+ \\/ \\d+/.test(document.querySelector('#ckBoss').textContent)", 8, 'oculto na jogadora')
        ok(True, '[chefe] jogadora não vê números')
    else:
        ok(False, '[chefe] a campanha de teste tem criatura no mapa')
    tela_ok(gm, 'cockpit no Mestre')
    tela_ok(pl, 'cockpit na jogadora')
    fecha(br, gm, 'cockpit gm')
    fecha(br, pl, 'cockpit jogadora')

    # celular
    gm, pl = par(br, url, 390, 844)
    gm.eval("T3.cockpit.chefe({name:'O Zelador do Porão Alagado',sub:'Uma frase longa o bastante para quebrar',phases:3,max:90,lair:''});T3.cockpit.timer(90);T3.cockpit.pedir({kind:'attr',key:'Força',cd:10});T3.cockpit.enquete('Uma pergunta comprida para o grupo inteiro?',['Primeira opção','Segunda','Terceira','Quarta'])")
    envia(gm, pl)
    pl.wait("!!document.querySelector('#ckRoll [data-ck^=rolar]')&&!!document.querySelector('#ckPoll button')&&!!document.querySelector('#ckBoss .ck-bar')", 8, 'tudo no celular')
    pl.pause(500)
    ok(dentro(pl, '#ckBoss') and dentro(pl, '#ckTimer'), '[celular] barra e cronômetro dentro da tela')
    tela_ok(pl, 'cockpit 390')
    foto(pl, 'cockpit-390')
    fecha(br, gm, 'cockpit 390 gm')
    fecha(br, pl, 'cockpit 390 jogadora')


# ------------------------------------------------------------------ fase 4: prontuário e trocas
def linhas(de, para, cmb):
    r = de.eval("__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb===%s)" % json.dumps(cmb))
    para.eval("%s.forEach(r=>{const t=__fake.db.campaign_rolls;if(!t.some(x=>x.id===r.id))t.push(r);tulpaOnCombatRow(r)})" % json.dumps(r))


def prontuario(br, url):
    gm, pl = par(br, url)
    gm.pause(500)
    gm.eval("T3.prontuario.open('caso')")
    gm.eval("document.querySelector('#prRoot [data-pr=novo]').click()")
    ok(gm.eval("document.querySelectorAll('#prRoot .pr-ev li').length===6&&M6.state.caso.status==='aberto'"), '[caso] abre com a lista de evidências')
    gm.eval("document.querySelector('#prRoot [data-pr^=\\'ev|\\']').click()")
    ok(gm.eval("M6.state.caso.ev.filter(e=>e.on).length===1"), '[caso] marca evidência')
    envia(gm, pl)
    pl.wait("/1\\/6/.test(document.getElementById('prHud')?.textContent||'')", 8, 'selo na jogadora')
    gm.eval("document.querySelector('#prRoot [data-pr^=\\'ev|\\']:not([aria-pressed=true])').click()")
    envia(gm, pl)
    pl.wait("document.getElementById('prHud')?.classList.contains('novo')", 8, 'pulso')
    ok(True, '[caso] o selo pulsa a cada evidência nova')
    pl.eval("T3.prontuario.open('caso')")
    ok(pl.eval("!document.querySelector('#prRoot [data-pr^=\\'ev|\\'],#prRoot #prT,#prRoot #prH')"), '[caso] jogadora só lê')
    pl.eval("document.getElementById('prTipo').value='Possessão';document.getElementById('prTx').value='O zelador não é ele <b>';document.querySelector('#prRoot [data-pr=susp]').click()")
    pl.pause(500)
    pedidos_de(pl, gm, 'casoreq')
    gm.wait("Object.values(M6.state.caso.notas).some(n=>n.tipo==='Possessão')", 8, 'suspeita no Mestre')
    ok(gm.eval("document.querySelector('#prRoot .pr-notas').textContent.includes('<b>')&&!document.querySelector('#prRoot .pr-notas li span b')"), '[caso] a suspeita chega e vai escapada')
    foto(gm, 'caso-mestre')
    gm.eval("document.querySelector('#prRoot #prS').value='proximo';document.querySelector('#prRoot #prS').dispatchEvent(new Event('change',{bubbles:true}))")
    ok(gm.eval("M6.state.caso.status==='proximo'"), '[caso] situação do caso')

    # facções e pessoas: o oculto não vai para a mesa
    gm.eval("document.querySelector('#prRoot [data-pr=\\'aba|fac\\']').click()")
    gm.eval("T3.prontuario.faccao('A Ordem do Véu',2,false);T3.prontuario.faccao('Vizinhos',3,true);T3.prontuario.pessoa('Dona Irene','Suspeito','Guarda as chaves',true);T3.prontuario.pessoa('Segredo Total','Morto','',false)")
    ok(gm.eval("M6.state.registro.fac.length===1&&M6.state.registro.npc.length===1&&!JSON.stringify(M6.state).includes('Segredo Total')&&!JSON.stringify(M6.state).includes('Ordem do')"), '[registro] só o visível vai para a mesa')
    envia(gm, pl)
    pl.eval("closeModal();T3.prontuario.open('fac')")
    pl.wait("document.querySelector('#prRoot').textContent.includes('Vizinhos')", 8, 'facções')
    ok(pl.eval("!document.querySelector('#prRoot').textContent.includes('Ordem')&&!document.querySelector('#prRoot .pr-acoes')"), '[registro] jogadora vê só o liberado')
    pl.eval("document.querySelector('#prRoot [data-pr=\\'aba|npc\\']').click()")
    ok(pl.eval("document.querySelector('#prRoot').textContent.includes('Dona Irene')&&document.querySelector('#prRoot').textContent.includes('Suspeito')"), '[registro] pessoas e situação')
    foto(pl, 'registro-jogadora')
    pl.eval("closeModal()")
    gm.eval("closeModal()")

    # sinergia
    ok(gm.eval("T3.prontuario.afinidade('Fé','Natureza').sub==='Sol'&&T3.prontuario.afinidade('Verdade','Fé').sub==='Metáfora'&&T3.prontuario.afinidade('Ilusão','Ilusão').tipo==='ressonancia'&&T3.prontuario.afinidade('Fé','Ilusão').tipo==='sem'"), '[sinergia] Ciclo Elemental')
    ids = pl.eval("(()=>{const m=T3.mesaSeats().players.map(s=>s.ch);return [m.find(c=>c.ownerId===uid3()).id,m.find(c=>c.ownerId!==uid3()).id]})()")
    meu, outro = ids
    vital = pl.eval("JSON.stringify(dOf6(charById(%s)))" % json.dumps(meu))
    pl.eval("T3.prontuario.ajudar(%s)" % json.dumps(outro))
    ok(pl.eval("!!document.querySelector('#syAf b')"), '[sinergia] mostra a afinidade antes de registrar')
    pl.eval("document.getElementById('modalConfirm').click()")
    pl.wait("__fake.db.campaign_rolls.some(r=>r.skill==='Sinergia')", 8, 'registro')
    ok(pl.eval("JSON.stringify(dOf6(charById(%s)))" % json.dumps(meu)) == vital, '[sinergia] não mexe na ficha')
    tela_ok(pl, 'prontuário na jogadora')

    # trocas: item da jogadora para o outro personagem
    dono = pl.eval("charById(%s).ownerId" % json.dumps(outro))
    pl.eval("mutateChar(charById(%s),d=>{const i=E.ensureInv(d);i.items=[...i.items,{id:'it-t21',name:'Lanterna de Teste',kind:'gear',peso:'Leve',qty:3,loc:'mochila'}];i.mochila=true})" % json.dumps(meu))
    saldo = pl.eval("petTx20(p=>{p.coins=100;return true}).then(()=>PET.coins)")
    ok(saldo == 100, '[troca] carteira de teste', saldo)
    itens = "E.ensureInv(dOf6(charById(%s))).items.filter(i=>i.name==='Lanterna de Teste')" % json.dumps(meu)
    ok(pl.eval("T3.trocas.oferecer({de:%s,para:%s,coins:500})" % (json.dumps(meu), json.dumps(outro))) is None, '[troca] não oferece mais do que tem')
    t1 = pl.eval("T3.trocas.oferecer({de:%s,para:%s,itemId:'it-t21',qtd:2})" % (json.dumps(meu), json.dumps(outro)))
    ok(t1 and pl.eval(itens + "[0].qty===1"), '[troca] o item oferecido fica reservado', t1)
    t2 = pl.eval("T3.trocas.oferecer({de:%s,para:%s,coins:40})" % (json.dumps(meu), json.dumps(outro)))
    ok(t2 and pl.eval("PET.coins===60"), '[troca] os Óbolos também')
    resp = ("__fake.db.campaign_rolls.push({id:'r-'+%s,campaign_id:camp3().id,roller_id:%s,created_at:new Date().toISOString(),detail:{cmb:'trade',t:%s,tid:%s}})")
    pl.eval(resp % (json.dumps(t1), json.dumps(dono), json.dumps('refuse'), json.dumps(t1)))
    pl.eval("T3.trocas.confere()")
    pl.wait(itens + ".reduce((a,i)=>a+i.qty,0)===3", 8, 'devolvido')
    ok(True, '[troca] recusou: o item volta')
    pl.eval(resp % (json.dumps(t2), json.dumps(dono), json.dumps('accept'), json.dumps(t2)))
    pl.eval("T3.trocas.confere()")
    pl.wait("(PET.esc2||[]).length===0", 8, 'entregue')
    ok(pl.eval("PET.coins===60"), '[troca] aceitou: os Óbolos não voltam')
    pl.eval("T3.trocas.confere()")
    pl.pause(500)
    ok(pl.eval("PET.coins===60&&" + itens + ".reduce((a,i)=>a+i.qty,0)===3"), '[troca] conferir de novo não duplica')
    t3 = pl.eval("T3.trocas.oferecer({de:%s,para:%s,coins:10})" % (json.dumps(meu), json.dumps(outro)))
    pl.eval("T3.trocas.cancelar(%s)" % json.dumps(t3))
    pl.wait("PET.coins===60&&(PET.esc2||[]).length===0", 8, 'cancelada')
    ok(True, '[troca] cancelar devolve')
    pl.eval(resp % (json.dumps(t3 + 'x'), json.dumps(dono), json.dumps('accept'), json.dumps(t3)))
    pl.eval("T3.trocas.confere()")
    pl.pause(400)
    ok(pl.eval("PET.coins===60"), '[troca] aceitar depois do cancelamento não vale')
    # alguém me dá: aceito uma vez
    pl.eval("__fake.db.campaign_rolls.push({id:'o-in',campaign_id:camp3().id,roller_id:%s,created_at:new Date().toISOString(),detail:{cmb:'trade',t:'offer',tid:'in1',fromU:%s,toU:uid3(),fromC:%s,toC:%s,fromN:'Caio',toN:'Helena',coins:25}})" % (json.dumps(dono), json.dumps(dono), json.dumps(outro), json.dumps(meu)))
    pl.eval("T3.trocas.open()")
    pl.wait("!!document.querySelector('#trRoot [data-tr=\\'sim|in1\\']')", 8, 'oferta recebida')
    foto(pl, 'trocas')
    pl.eval("document.querySelector('#trRoot [data-tr=\\'sim|in1\\']').click()")
    pl.wait("!!document.querySelector('.dlg-ok,.t3dlg [data-ok],[data-dlg=ok]')||!!document.querySelector('[role=alertdialog] button,[role=dialog] .btn.primary')", 5, 'confirmação')
    pl.eval("(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Aceitar'&&b.getClientRects().length);b[b.length-1].click()})()")
    pl.wait("PET.coins===85", 8, 'recebido')
    pl.eval("T3.trocas.confere()")
    pl.pause(500)
    ok(pl.eval("PET.coins===85&&PET.trk.length===1"), '[troca] recebe uma única vez')
    ok(pl.eval("!!document.querySelector('#trRoot .tr-log li')"), '[troca] registro da sessão')
    tela_ok(pl, 'trocas')
    fecha(br, gm, 'caso gm')
    fecha(br, pl, 'caso jogadora')


# ------------------------------------------------------------------ fase 5: frequência e casa
def frequencia(br, url):
    import onda20_extraordinario as e20
    pg = e20.nova(br, url, 'player')
    e20.abrir_jogo(pg, 'frequencia', {'n': 1, 'm': 'livre'})
    pg.pause(300)
    ok(pg.eval("T3.frequencia.avalia([0,1,2,3],[0,2,1,4]).join()==='1,2'&&T3.frequencia.avalia([0,0,1,2],[0,1,0,0]).join()==='1,2'"), '[freq] LEDs')
    ok(pg.eval("T3.frequencia.codigoDoDia(3,'2026-12-10').join()===T3.frequencia.codigoDoDia(3,'2026-12-10').join()&&T3.frequencia.codigoDoDia(3,'2026-12-10').join()!==T3.frequencia.codigoDoDia(3,'2026-12-11').join()"), '[freq] desafio do dia determinístico')
    ok(pg.eval("new Set(MG.g.state().cod).size===4"), '[freq] Sinal Fraco não repete selo')
    cod = pg.eval("MG.g.state().cod")
    errado = [cod[1], cod[0], cod[2], cod[3]]
    for c in errado:
        tecla(pg, 'Digit%d' % (c + 1), str(c + 1))
    tecla(pg, 'Enter', 'Enter')
    ok(pg.eval("MG.g.state().rows.length===1&&MG.g.state().rows[0].v===2&&MG.g.state().rows[0].a===2"), '[freq] transmite pelo teclado', pg.eval("JSON.stringify(MG.g.state().rows)"))
    st = pg.eval("MG.g.getState()")
    ok(st and st['rows'], '[freq] getState')
    pg.eval("MG.g.state().rows=[]")
    ok(pg.eval("MG.g.restoreState(%s)&&MG.g.state().rows.length===1" % json.dumps(st)), '[freq] restoreState')
    ok(pg.eval("!MG.g.restoreState({nv:3})"), '[freq] estado de outro nível é recusado')
    foto(pg, 'frequencia')
    moedas = pg.eval("PET.coins")
    for c in cod:
        tecla(pg, 'Digit%d' % (c + 1), str(c + 1))
    tecla(pg, 'Enter', 'Enter')
    pg.wait("MG.over", 8, 'vitória')
    ok(pg.eval("MG.g.reward().ob>0&&prog38().fq.ok===1"), '[freq] vitória paga e registra', pg.eval("JSON.stringify(MG.g.reward())"))
    ok(pg.eval("!!ARC.ach.fq_primeiro&&!!ARC.ach.fq_relampago"), '[freq] conquistas')
    e20.sai(pg)
    pg.viewport(390, 844, True)
    e20.abrir_jogo(pg, 'frequencia', {'n': 3, 'm': 'diario'})
    pg.pause(600)
    # o Dia de cada nível vale uma vez; a segunda é treino
    for vez in (1, 2):
        pg.eval("(()=>{const S=MG.g.state();S.cur=S.cod.slice();MG.g.key('Enter',true)})()"); pg.wait("MG.over", 8, 'dia decifrado')
        ok(pg.eval("MG.over.rows[0].s>0") == (vez == 1), '[freq] Desafio do Dia, vez %d' % vez, pg.eval("MG.over.rows[0].s"))
        e20.sai(pg); e20.abrir_jogo(pg, 'frequencia', {'n': 3, 'm': 'diario'}); pg.pause(400)
    ok(pg.eval("MG.g.state().cod.join()===T3.frequencia.codigoDoDia(3).join()&&MG.g.state().cod.length===5"), '[freq] nível Colapso no desafio do dia')
    pg.pause(300)
    pg.eval("MG.g.state().rest=.05")
    pg.wait("MG.over", 8, 'tempo esgotado')
    ok(pg.eval("MG.g.reward().ob<=2"), '[freq] o tempo encerra a partida')
    e20.sai(pg)
    e20.abrir_jogo(pg, 'frequencia', {'n': 2})
    pg.pause(700)
    foto(pg, 'frequencia-390')
    tela_ok(pg, 'frequência 390')
    e20.sai(pg)
    fecha(br, pg, 'frequencia')


def casa(br, url):
    import onda16 as c
    pg = c.pagina(br, url)
    pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'no-preference'}]})
    c.entrar(pg, 500)
    pg.eval("window.tulpaQ='alto';window.tulpaQF=1")
    ok(pg.eval("document.querySelector('.ca-s-mult').textContent==='Maior: —'&&document.querySelector('.ca-s-seq').textContent==='Melhor sequência: 0'"), '[casa] números da sessão começam zerados')
    api = "T3.casaApostas.api()"
    for jogo, paga in (('dice', 20), ('keno', 60)):
        pg.eval("%s.bet(10,'%s').then(t=>t.pay(%d,'teste'))" % (api, jogo, paga))
        pg.pause(500)
    ok(pg.eval("document.querySelector('.ca-s-mult').textContent==='Maior: 6.00×'&&document.querySelector('.ca-s-seq').textContent==='Melhor sequência: 2'"), '[casa] maior multiplicador e melhor sequência', pg.eval("document.querySelector('.ca-sess').textContent"))
    ok(pg.eval("document.querySelectorAll('.ca-fx i').length>10&&document.querySelector('.ca-fx b').textContent==='6.00×'"), '[casa] prêmio grande solta partículas')
    pg.wait("!document.querySelector('.ca-fx')", 5, 'partículas somem')
    pg.eval("%s.bet(10,'crash').then(t=>t.pay(0,'Colapsou'))" % api)
    pg.wait("!!document.querySelector('.ca-stage.ca-shake')", 3, 'tremor')
    ok(True, '[casa] o colapso treme a mesa')
    pg.eval("window.tulpaQ='leve';%s.bet(10,'dice').then(t=>t.pay(200,'teste'))" % api)
    pg.pause(500)
    ok(pg.eval("!document.querySelector('.ca-fx')&&document.querySelector('.ca-s-mult').textContent==='Maior: 20.00×'"), '[casa] em qualidade Leve não há festa, só o número')
    pg.eval("window.tulpaQ='alto'")
    tela_ok(pg, 'casa')
    # roleta e plinko continuam girando e pagando com o brilho novo
    c.abrir_jogo(pg, 'plinko')
    pg.eval("[...document.querySelectorAll('.ca-stage button')].find(b=>/Soltar|Lançar|Largar/.test(b.textContent)).click()")
    pg.wait("%s.history('plinko').length>=1" % api, 15, 'plinko paga')
    ok(True, '[casa] plinko')
    c.voltar(pg)
    c.abrir_jogo(pg, 'roulette')
    pg.eval("(()=>{const b=document.querySelector('.ca-stage table button, .ca-stage .cr-cell, .ca-stage [data-k]');b&&b.click()})();[...document.querySelectorAll('.ca-stage button')].find(b=>b.textContent==='Girar a roleta').click()")
    pg.wait("%s.history('roulette').length>=1" % api, 20, 'roleta paga')
    pg.pause(2200)
    ok(True, '[casa] roleta')
    c.limpa(br, pg, 'casa')


def acesso(br, url):
    for w, h in [(390, 844), (768, 1024)]:
        pg = abre(br, url, 'player', w, h, True)
        mesa_aberta(pg)
        tag = '[acesso %d]' % w
        barra = pg.eval("[...document.querySelectorAll('#appRail60 .rl-item')].filter(e=>e.getClientRects().length).map(e=>[e.dataset.id||'mais',Math.round(e.getBoundingClientRect().height),Math.round(e.getBoundingClientRect().width)])")
        ok([b[0] for b in barra] == ['campanha', 'mesa', 'fichas', 'manual', 'vila', 'mais'], tag + ' barra inferior com os 5 destinos e Mais', barra)
        ok(all(b[1] >= 44 and b[2] >= 44 for b in barra), tag + ' alvos de 44 px', barra)
        pg.eval("document.querySelector('#appRail60 .rl-more').click()")
        ok(pg.eval("!!document.querySelector('#appMore60 [data-mid=bancada]').getClientRects().length"), tag + ' Bancada está em "Mais"')
        pg.eval("document.querySelector('#appRail60 .rl-more').click()")
        antes = pg.eval("parseFloat(getComputedStyle(document.body).fontSize)")
        pg.eval("T3.acesso.set('fonte','grande');T3.acesso.set('contraste','alto')")
        pg.pause(700)
        ok(pg.eval("parseFloat(getComputedStyle(document.body).fontSize)") > antes, tag + ' letra grande')
        ok(pg.eval("localStorage.getItem('tulpa_fonte')==='grande'&&document.documentElement.dataset.contraste==='alto'"), tag + ' preferências no aparelho')
        ok(pg.eval("getComputedStyle(document.querySelector('#partyBar .pb-bar.es i')||document.body).backgroundImage.includes('gradient')||!document.querySelector('#partyBar .pb-bar.es i')"), tag + ' barras por padrão')
        tela_ok(pg, 'letra grande %d' % w)
        foto(pg, 'acesso-%d' % w)
        pg.eval("T3.openSettings()")
        ok(pg.eval("document.querySelectorAll('.ac-bloco [data-ac]').length===4"), tag + ' opções na tela de Aparência')
        pg.eval("document.querySelector('[data-ac=\\'fonte|padrao\\']').click();document.querySelector('[data-ac=\\'contraste|normal\\']').click();closeModal()")
        ok(pg.eval("document.documentElement.dataset.fonte==='padrao'&&document.documentElement.dataset.contraste==='normal'"), tag + ' volta ao padrão')
        # tour
        pg.eval("T3.tour.start()")
        for n in range(1, 6):
            ok(pg.eval("T3.tour.passo===%d" % n), tag + ' passo %d' % n)
            dentro = pg.eval("(()=>{const r=document.getElementById('tourCaixa').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()")
            ok(dentro, tag + ' cartão %d dentro da tela' % n)
            if n == 3:
                foto(pg, 'tour-%d' % w)
            pg.eval("document.querySelector('#tourCaixa [data-t=a]').click()")
            pg.pause(150)
        ok(pg.eval("!document.getElementById('tourCaixa')"), tag + ' conclui')
        pg.eval("T3.tour.start()")
        tecla(pg, 'Escape', 'Escape')
        ok(pg.eval("!document.getElementById('tourCaixa')"), tag + ' Esc pula')
        ok(pg.eval("T3.ajuda.topics.mesa.h().includes('data-tour')"), tag + ' reabre pela Ajuda')
        fecha(br, pg, 'acesso %d' % w)


# aperta o Elemento certo assim que o selo aparece (atraso em ms)
ROBO = """clearInterval(window.__tr);window.__trn=-1;window.__tr=setInterval(()=>{const g=MG.g;if(!g||!g.state)return;const P=g.state();
  if(P.fase!=='alvo'||P.n===window.__trn||!P.pairs[P.m].includes(uid3())||!g.pronta())return;window.__trn=P.n;const k=g.certa()+1,n=P.n;
  setTimeout(()=>MG.g&&MG.g.key&&MG.g.key('Digit'+k,true),%d)},20)"""


def torneio(br, url):
    import onda20_extraordinario as e20
    import onda6 as o6
    pg = e20.nova(br, url, 'player')
    e20.abrir_jogo(pg, 'torneio')
    pg.eval("(()=>{const st=MG.g.state();window.__seats=st.seats.map(x=>x&&x.u)})()")
    ok(pg.eval("__seats.length===4&&__seats.filter(u=>u&&u[0]==='~').length===3"), '[torneio] solo: chave de quatro com 3 Perseus')
    pg.eval(ROBO % 60)
    pg.wait("MG.g&&MG.g.state().fase==='alvo'", 15, 'primeiro selo')
    foto(pg, 'torneio')
    pg.wait("MG.over", 90, 'fim do torneio')
    ok(pg.eval("MG.g.reward().ob>0"), '[torneio] solo termina e paga', pg.eval("JSON.stringify(MG.g.reward())"))
    ok(pg.eval("!!ARC.ach.tr_campeao&&!!ARC.ach.tr_invicto"), '[torneio] quem acerta sempre é campeão sem ceder ponto', pg.eval("JSON.stringify(MG.g.state().win)"))
    ok(pg.eval("!ARC.ach.tr_mesa"), '[torneio] só com bots não vale a conquista de mesa')
    e20.sai(pg)
    pg.viewport(390, 844, True)
    e20.abrir_jogo(pg, 'torneio')
    pg.pause(900)
    foto(pg, 'torneio-390')
    tela_ok(pg, 'torneio 390')
    e20.sai(pg)
    fecha(br, pg, 'torneio solo')

    sala = o6.Sala(br, url)
    h, g = sala.h, sala.g
    sala.criar('torneio')
    sala.comecar('torneio')
    sala.ate(g, "MG.g.state().seats&&MG.g.state().pairs[0].filter(Boolean).length===2", '[torneio] a convidada recebe a chave', 8)
    ok(h.eval("MG.g.state().seats.filter(p=>p&&p.bot).length===2"), '[torneio] casual: Perseus completa a chave')
    ok(h.eval("MG.g.state().seats.map(p=>p.u).join()") == g.eval("MG.g.state().seats.map(p=>p.u).join()"), '[torneio] mesma chave nos dois aparelhos')
    h.eval(ROBO % 700)
    g.eval(ROBO % 80)
    sala.ate(g, "MG.over", '[torneio] a partida em rede termina', 100)
    sala.ate(h, "MG.over", '[torneio] também no anfitrião', 5)
    ok(g.eval("MG.g.state().win[2]===uid3()"), '[torneio] a reação mais rápida da convidada vence, apesar da rede', h.eval("JSON.stringify(MG.g.state().win)"))
    for p in (h, g):
        p.eval("clearInterval(window.__tr)")

    # Casa: só pessoas, quatro lugares
    h.eval("mgLeaveRoom();mgIdle();mgCreate('torneio',true);Object.assign(MG.room,{casa:1,bet:10,max:4,bots:false,rdy:{}});MG.room.players.push({u:'x1',n:'Ana',c:1});mgStartHost()")
    h.pause(400)
    ok(h.eval("MG.view==='lobby'&&MG.room.st==='lobby'"), '[torneio] a Casa não começa com menos de quatro')
    ok(h.eval("BETG30.includes('torneio')&&Object.keys(GAMES12).includes('torneio')"), '[torneio] aceita aposta na Casa')
    o6.fecha(br, h, 'torneio anfitrião')
    o6.fecha(br, g, 'torneio convidada')


# ------------------------------------------------------------------ telas
def telas(br, url):
    for w, h in TELAS:
        mob = w < 900
        for role in ('master', 'player'):
            pg = abre(br, url, role, w, h, mob)
            mesa_aberta(pg)
            pg.pause(500)
            tag = '%s %dx%d' % (role, w, h)
            tela_ok(pg, tag)
            ok(pg.eval("!!document.getElementById('wsBtn')&&!!document.querySelector('#partyBar .pb-toggle')"), '[telas] controles presentes em ' + tag)
            ok(dentro(pg, '#partyBar .pb-toggle'), '[telas] grupo visível em ' + tag)
            ok(pg.eval("[...document.querySelectorAll('#mapTools>.mt-row:not(.mt-view) .mt-btn')].filter(b=>b.getClientRects().length).every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth%s})" % ('&&r.height>=43' if mob else '')), '[telas] ferramentas dentro da tela em ' + tag)
            foto(pg, 'mesa-%s-%dx%d' % (role, w, h))
            pg.eval("document.querySelector('#mapTools .dk>.dk-cat').click()")
            pg.pause(150)
            ok(dentro(pg, '#mapTools .dk>.dk-pop:not([hidden])'), '[telas] menu do dock cabe em ' + tag)
            foto(pg, 'dock-%s-%dx%d' % (role, w, h))
            tecla(pg, 'Escape', 'Escape')
            # os painéis das outras fases, na mesma largura
            abertos = [('prontuário', "T3.prontuario.open()"), ('mini-ficha', "document.getElementById('gvBtn').click()"),
                       ('tour', "T3.tour.start()"), ('aparência', "T3.openSettings()")]
            if role == 'master':
                abertos.append(('mesa ao vivo', "document.querySelector('#mapTools .ck-open').click()"))
            for nome, js in abertos:
                pg.eval(js)
                pg.pause(250)
                tela_ok(pg, '%s aberto em %s' % (nome, tag))
                tecla(pg, 'Escape', 'Escape')
                pg.eval("T3.tour.close();typeof closeModal==='function'&&closeModal()")
                pg.pause(120)
            fecha(br, pg, 'telas ' + tag)


ROTEIROS = [('fase1', fase1), ('fase2', fase2), ('cockpit', cockpit), ('prontuario', prontuario), ('frequencia', frequencia), ('torneio', torneio), ('casa', casa), ('acesso', acesso), ('telas', telas)]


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
            except Exception as e:
                ok(False, '[%s] roteiro interrompido' % nome, e)
                traceback.print_exc()
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print('  -', f)
    return 1 if FALHAS else 0


if __name__ == '__main__':
    sys.exit(main())
