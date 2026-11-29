"""Mesa com o mapa limpo, palco de quem está falando, botões rápidos (Rolagens e Recursos),
NPC rápido sem status e Bestiário como token.

    python tests/onda4.py                 (da raiz do repositório)
    python tests/onda4.py --so mestre|jogador|npc|bestiario|manual
    python tests/onda4.py --capturas      salva as telas em tests/_saida/shots/onda4/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. 1440x900 e 390x844, como Mestre e como jogador. Entre Mestre e jogador o
próprio teste leva o estado da mesa e os arquivos de uma página para a outra.
"""
import json, os, struct, sys, traceback, zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda4')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
FALHAS, TOTAL = [], [0]
TELAS = [(1440, 900, False), (390, 844, True)]


def ok(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, str(det)[:500]))
    return bool(cond)


def espera(pg, expr, nome, t=8):
    try:
        pg.wait(expr, t, nome)
        return ok(True, nome)
    except Falha as e:
        return ok(False, nome, e)


def nova(br, url, role, w, h, mob, ls=None):
    pg = br.page()
    pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce' if mob else 'no-preference'}]})
    abrir_app(pg, url, role, w, h, mob, ls)
    return pg


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def tela(pg, tag, nome):
    pg.frames(2)
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], '[%s] sem estouro horizontal em %s' % (tag, nome), ov)
    if CAPTURAS:
        pg.shot(os.path.join(SHOTS, '%s-%s.png' % (tag, nome)))


def mesa(pg):
    pg.eval("document.querySelector('#appRail60 [data-id=mesa]').click()")
    pg.wait("viewKey()==='hub:table'&&M6.loaded&&document.querySelector('#mesaPalco')&&document.querySelector('#mesaHud')", 10, 'abrir a Mesa')
    pg.pause(250)


def clica(pg, sel):
    """clique de verdade (mouse ou toque) no centro do elemento visível; falha se algo o cobre"""
    r = pg.eval("""(async()=>{const fim=performance.now()+3000,q2=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let ult=null;
      for(;;){const e=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);
        if(e){e.scrollIntoView({block:'center',inline:'nearest'});await q2();
          if(e.isConnected&&e.getClientRects().length){const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);
            ult={x,y,w:b.width,h:b.height,livre:t===e||e.contains(t),topo:t&&(t.id||t.className)};if(ult.livre)return ult}}
        if(performance.now()>fim)return ult;await new Promise(r=>setTimeout(r,60))}})()""" % json.dumps(sel))
    if not ok(bool(r) and r['livre'], 'clicável: %s' % sel, r):
        return None
    if pg.eval("matchMedia('(pointer:coarse)').matches"):
        pg.tap(r['x'], r['y'])
    else:
        pg.click(r['x'], r['y'])
    pg.pause(60)
    return r


def alvos(pg, sel, tag):
    r = pg.eval("""[...document.querySelectorAll(%s)].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return[e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[1]<43.5||x[2]<43.5)""" % json.dumps(sel))
    ok(not r, '[%s] alvos de 44 px em %s' % (tag, sel), r)


def limpa(pg):
    """fecha as janelas de rolagem que cobrem a tela por alguns segundos (um toque nelas passa adiante)"""
    for _ in range(12):
        if not pg.eval("(()=>{const a=document.getElementById('t3Roll'),b=document.getElementById('rollPopup');if(a&&a.classList.contains('show')){a.click();return 1}if(b&&b.classList.contains('show')){b.classList.remove('show');return 1}return 0})()"):
            break
        pg.pause(250)
    pg.pause(200)


def png(path, w=320, h=240):
    """foto inventada: duas faixas de cor"""
    rows = b''.join(b'\x00' + (b'\x20\x60\xa0' if y < h // 2 else b'\xc0\x50\x30') * w for y in range(h))

    def bloco(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + bloco(b'IDAT', zlib.compress(rows)) + bloco(b'IEND', b''))
    return path


SALVO = "(()=>{const r=__fake.db.campaign_store.find(x=>x.key==='state');return JSON.stringify(r.value.speaker)===JSON.stringify(M6.state.speaker)&&!M6.saveTimer})()"


def pacote(gm):
    gm.wait(SALVO, 8, 'estado gravado')
    return gm.eval("JSON.stringify({s:__fake.db.campaign_store.find(x=>x.key==='state').value,b:__fake.db.campaign_blobs})")


def entrega(pl, dados):
    """o que o banco e o tempo real fariam: arquivos primeiro, depois o aviso do estado"""
    pl.eval("""(d=>{d=JSON.parse(d);const db=__fake.db;d.b.forEach(r=>{const i=db.campaign_blobs.findIndex(x=>x.key===r.key);if(i>=0)db.campaign_blobs[i]=r;else db.campaign_blobs.push(r)});
      const row=db.campaign_store.find(x=>x.key==='state');row.value=d.s;__fake.emit('campaign_store','UPDATE',row)})(%s)""" % json.dumps(dados))
    pl.pause(250)


def combate(pg, ordem, ativo=True):
    pg.eval("""(()=>{const r=__fake.db.campaign_runtime[0];r.combat_state=%s?{active:true,phase:'active',round:1,turnIndex:0,
      order:%s.map(id=>({characterId:id,name:id,done:false})),participants:%s.map(id=>({characterId:id,name:id,rolled:true}))}:{};__fake.emit('campaign_runtime','UPDATE',r)})()"""
            % ('true' if ativo else 'false', json.dumps(ordem), json.dumps(ordem)))
    pg.wait("!!(camp3().combat&&camp3().combat.active)===%s" % ('true' if ativo else 'false'), 8, 'combate ' + ('ativo' if ativo else 'encerrado'))
    pg.pause(200)


# ------------------------------------------------------------------ Mestre
def mestre(br, url):
    for w, h, mob in TELAS:
        tag = '%d-mestre' % w
        pg = nova(br, url, 'master', w, h, mob)
        j = pg.eval
        mesa(pg)
        r = j("""(()=>{const m=document.getElementById('mapStage').getBoundingClientRect(),c=document.getElementById('mesaCenter').getBoundingClientRect();
          return{velho:!!document.querySelector('#mesaM,.mesa-m,.m-cast,.m-chip'),mw:m.width,cw:c.width,mh:m.height,mode:M6.state.speaker.mode,
          card:!!document.querySelector('.palco-card:not([hidden])'),gm:!!document.querySelector('.palco-gm:not([hidden])')}})()""")
        ok(not r['velho'], '[%s] caixa e fichas de NPC do topo removidas' % tag, r)
        ok(r['mh'] >= (600 if not mob else 300), '[%s] mapa protagonista (altura)' % tag, r)
        ok(not r['card'] and r['gm'], '[%s] sem falante escolhido: só o botão "Quem fala" (legado narrando não cobre o mapa)' % tag, r)
        tela(pg, tag, 'mesa-limpa')
        alvos(pg, '.palco-open,.mh-btn', tag)
        # seletor
        clica(pg, '.palco-open')
        espera(pg, "!document.getElementById('palcoSel').hidden&&document.getElementById('palcoSel').contains(document.activeElement)", '[%s] seletor abre com foco dentro' % tag)
        r = j("""(()=>{const s=document.getElementById('palcoSel'),sec=k=>s.querySelectorAll('[data-sec="'+k+'"] .ps-it').length;
          return{jog:sec('jog'),gm:sec('gm'),beast:sec('beast'),total:T3.beasts().length,quick:[...s.querySelectorAll('.ps-quick [data-sel]')].map(b=>b.dataset.sel)}})()""")
        ok(r['jog'] == 2 and r['gm'] == 1 and r['beast'] == r['total'] == 18, '[%s] lista personagens, fichas do Mestre e o Bestiário' % tag, r)
        ok(r['quick'] == ['narrator|', 'none|'], '[%s] Narrador e Ninguém' % tag, r)
        j("(()=>{const q=document.querySelector('.ps-q');q.value='porao';q.dispatchEvent(new Event('input',{bubbles:true}))})()")
        ok(j("[...document.querySelectorAll('#palcoSel .ps-list .ps-it')].map(b=>b.dataset.sel).join()") == 'char|ch-3', '[%s] busca filtra pelo nome' % tag)
        clica(pg, '#palcoSel [data-sel="char|ch-3"]')
        espera(pg, "M6.state.speaker.img==='spk:char:ch-3'&&__fake.db.campaign_blobs.some(b=>b.key==='spk:char:ch-3')", '[%s] retrato da ficha publicado' % tag)
        r = j("""(()=>{const s=M6.state.speaker,b=__fake.db.campaign_blobs.find(x=>x.key===s.img),img=document.querySelector('.palco-face img');
          return{s,len:JSON.stringify(s).length,bin:/data:/.test(JSON.stringify(M6.state)),aud:b.audience,igual:img.getAttribute('src')===b.data,
          nome:document.querySelector('.palco-name b').textContent,papel:document.querySelector('.palco-name small').textContent,
          press:document.querySelector('#palcoSel [data-sel="char|ch-3"]').getAttribute('aria-pressed'),aberto:!document.getElementById('palcoSel').hidden,
          ficha:!!document.querySelector('#palcoSel .ps-ficha:not([hidden])')}})()""")
        ok(r['s']['mode'] == 'char' and r['s']['id'] == 'ch-3' and r['len'] < 260 and not r['bin'], '[%s] estado guarda só a referência leve' % tag, r)
        ok(r['aud'] is None and r['igual'] and r['nome'] == 'Sombra do Porão', '[%s] palco mostra o retrato e o nome' % tag, r)
        ok(r['press'] == 'true' and r['aberto'] and r['ficha'], '[%s] troca sem fechar o seletor; ações da ficha disponíveis' % tag, r)
        # ações da ficha que antes ficavam no topo
        j("document.querySelector('#palcoSel .ps-ficha details').open=true")
        antes = j("Number(charById('ch-3').data.vital)")
        j("document.querySelector('#palcoSel [data-pres=\"vital|-1\"]').click()"); pg.pause(250)
        ok(j("Number(charById('ch-3').data.vital)") == antes - 1, '[%s] Vital da ficha ajustado pelo seletor' % tag, antes)
        tela(pg, tag, 'seletor')
        # outros falantes
        j("(()=>{const q=document.querySelector('.ps-q');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))})()")
        clica(pg, '#palcoSel [data-sel="narrator|"]')
        ok(j("M6.state.speaker.mode==='narrator'&&document.querySelector('.palco-name b').textContent==='Narrador'&&!document.querySelector('.palco-card').hidden"), '[%s] Narrador no palco' % tag)
        clica(pg, '#palcoSel [data-sel="none|"]')
        ok(j("M6.state.speaker.mode==='none'&&document.querySelector('.palco-card').hidden"), '[%s] Ninguém esvazia o palco' % tag)
        j("document.querySelector('#palcoSel details.ps-sec').open=true"); pg.pause(100)
        clica(pg, '#palcoSel [data-sel="beast|bb-santo"]')
        pg.pause(200)
        r = j("""({s:M6.state.speaker,blob:__fake.db.campaign_blobs.some(b=>b.key==='spk:beast:bb-santo'),src:document.querySelector('.palco-face img').getAttribute('src').slice(0,23),
          n:document.querySelector('.palco-name b').textContent})""")
        ok(r['s']['mode'] == 'beast' and r['s']['el'] == 'Fé' and not r['blob'] and r['src'] == 'data:image/jpeg;base64,' and r['n'] == 'Santo Sem Nome', '[%s] criatura sem foto usa o ícone desenhado, sem arquivo' % tag, r)
        pg.key('Escape', 'Escape', 27); pg.pause(100)
        ok(j("document.getElementById('palcoSel').hidden&&document.activeElement===document.querySelector('.palco-open')"), '[%s] Esc fecha e devolve o foco' % tag)
        r = j("""(()=>{T3.palco.open();const st=document.getElementById('mapStage');st.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
          const k=(el,code)=>keyOk10({target:el,code});const o={painel:k(document.querySelector('#palcoSel [data-sel]'),'ArrowDown'),botaoEspaco:k(document.querySelector('.mh-btn'),'Space'),
          botaoAndar:k(document.querySelector('.mh-btn'),'KeyW'),mapa:k(document.getElementById('mapCanvas'),'Space')};T3.palco.close();document.querySelector('.palco-open').focus();return o})()""")
        ok(r == {'painel': False, 'botaoEspaco': False, 'botaoAndar': True, 'mapa': True}, '[%s] teclas dos painéis não movem o token nem engolem o botão' % tag, r)
        # teclado
        pg.key('Enter', 'Enter', 13, text='\r'); pg.pause(150)
        ok(j("!document.getElementById('palcoSel').hidden"), '[%s] Enter abre o seletor' % tag)
        j("T3.palco.close()")
        # recentes: um toque alterna
        sel = '.palco-recent [data-sel="char|ch-3"]'
        if mob:
            ok(j("!document.querySelector('%s').getClientRects().length&&!!document.querySelector('.palco-off').getClientRects().length" % sel), '[%s] no celular só o "Ninguém" ao lado do botão' % tag)
            j("T3.palco.select('char','ch-3')")
        else:
            clica(pg, sel)
        ok(j("M6.state.speaker.id==='ch-3'"), '[%s] voltar a um falante recente' % tag)
        pg.pause(150)
        tela(pg, tag, 'palco')
        alvos(pg, '.palco-min,.palco-open,.palco-rec', tag)
        # retrato abre o seletor para o Mestre
        clica(pg, '.palco-face')
        ok(j("!document.getElementById('palcoSel').hidden"), '[%s] tocar no retrato abre o seletor' % tag)
        # um painel por vez
        j("T3.mesaHud.openRolls()")
        ok(j("document.getElementById('palcoSel').hidden&&!document.getElementById('mesaRolls').hidden"), '[%s] um painel por vez' % tag)
        j("T3.mesaHud.closeRolls()")
        # ficha no palco renomeada: o nome segue
        j("mutateChar(charById('ch-3'),d=>{d.name='Sombra Renomeada'})")
        espera(pg, "M6.state.speaker.name==='Sombra Renomeada'&&document.querySelector('.palco-name b').textContent==='Sombra Renomeada'", '[%s] nome da ficha atualizado no palco' % tag, 6)
        # recursos: o Mestre começa vendo
        ok(j("T3.resShown()&&!document.body.classList.contains('mesa-res-off')"), '[%s] Mestre começa com os recursos à vista' % tag)
        clica(pg, '[data-hud=res]')
        ok(j("!T3.resShown()&&[...document.querySelectorAll('#tableCharacters .resource-row')].every(e=>!e.getClientRects().length)&&document.getElementById('mesaRes').hidden"), '[%s] Recursos escondidos' % tag)
        clica(pg, '[data-hud=res]')
        # menu do token com as ações da ficha
        j("mapMenu7(M6.state.tokens.find(t=>t.charId==='ch-3'))"); pg.pause(120)
        r = j("""(()=>{const m=document.getElementById('mapMenu'),R=m.getBoundingClientRect(),S=document.getElementById('mapStage').getBoundingClientRect();
          return{b:[...m.querySelectorAll('.mm-ficha [data-mm]')].map(b=>b.dataset.mm),res:m.querySelectorAll('[data-mres]').length,dentro:R.top>=S.top-1&&R.bottom<=S.bottom+1&&R.left>=S.left-1&&R.right<=S.right+1}})()""")
        ok(r['b'] == ['palco', 'roll', 'sheet', 'st', 'hide', 'scene'] and r['res'] == 12 and r['dentro'], '[%s] menu do token traz as ações da ficha, dentro do mapa' % tag, r)
        v0 = j("Number(charById('ch-3').data.essence)")
        j("document.querySelector('#mapMenu [data-mres=\"essence|-1\"]').click()"); pg.pause(300)
        ok(j("Number(charById('ch-3').data.essence)") == v0 - 1, '[%s] Essência ajustada pelo menu do token' % tag, v0)
        j("mapMenu7(null)")
        # combate: a barra ocupa a linha e o mapa continua grande
        combate(pg, ['ch-1', 'ch-3'])
        r = j("""(()=>{const b=document.getElementById('cbBar').getBoundingClientRect(),m=document.getElementById('mapStage').getBoundingClientRect();return{bw:b.width,mw:m.width,ov:b.bottom<=m.top+1,mh:m.height}})()""")
        ok(r['bw'] >= r['mw'] - 2 and r['ov'] and r['mh'] >= (500 if not mob else 300), '[%s] ordem de combate em uma linha acima do mapa' % tag, r)
        j("mapMenu7(M6.state.tokens.find(t=>t.charId==='ch-2'))"); pg.pause(100)
        ok(j("!!document.querySelector('#mapMenu [data-mm=init]')&&document.querySelector('#mapMenu [data-mm=scene]').disabled"), '[%s] em combate: adicionar à ordem e cena travada' % tag)
        j("mapMenu7(null)")
        tela(pg, tag, 'combate')
        combate(pg, [], False)
        fecha(br, pg, tag)


# ------------------------------------------------------------------ jogador
def jogador(br, url):
    for w, h, mob in TELAS:
        tag = '%d-jogador' % w
        gm = nova(br, url, 'master', 1440, 900, False)
        mesa(gm)
        pl = nova(br, url, 'player', w, h, mob)
        j = pl.eval
        mesa(pl)
        ok(j("!document.querySelector('#mesaPalco').getClientRects().length&&document.querySelector('.palco-gm').hidden"), '[%s] sem falante: nada no mapa' % tag)
        tela(pl, tag, 'mesa-limpa')
        gm.eval("T3.palco.select('char','ch-3')")
        gm.wait("!!M6.state.speaker.img", 8, 'retrato publicado')
        entrega(pl, pacote(gm))
        espera(pl, "document.querySelector('.palco-card:not([hidden]) img')&&document.querySelector('.palco-face img').getAttribute('src')===__fake.db.campaign_blobs.find(b=>b.key==='spk:char:ch-3').data", '[%s] jogador vê o retrato publicado' % tag)
        r = j("""({n:document.querySelector('.palco-name b').textContent,papel:!!document.querySelector('.palco-name small').getClientRects().length,
          gm:[...document.querySelectorAll('.palco-gm,#palcoSel,.palco-open,.palco-rec')].some(e=>e.getClientRects().length),
          sel:T3.palco.select('narrator',''),abre:(T3.palco.open(),!document.getElementById('palcoSel').hidden),
          larg:document.querySelector('.palco-card').getBoundingClientRect().width})""")
        ok(r['n'] == 'Sombra do Porão' and not r['papel'] and not r['gm'], '[%s] só retrato e nome, sem controles do Mestre' % tag, r)
        ok(r['sel'] is False and not r['abre'], '[%s] jogador não troca o falante' % tag, r)
        ok(r['larg'] >= (170 if not mob else 108), '[%s] retrato grande' % tag, r)
        tela(pl, tag, 'palco')
        clica(pl, '.palco-min')
        ok(j("document.getElementById('mesaPalco').classList.contains('mini')&&localStorage.getItem('tulpa_palco_mini')==='true'&&document.querySelector('.palco-card').getBoundingClientRect().height<70"), '[%s] jogador reduz o retrato' % tag)
        tela(pl, tag, 'palco-reduzido')
        clica(pl, '.palco-face')
        ok(j("!document.getElementById('mesaPalco').classList.contains('mini')&&document.getElementById('palcoSel').hidden"), '[%s] tocar no retrato amplia (sem seletor)' % tag)
        # ficha que o jogador não recebe (oculta no banco): nome do estado e retrato do arquivo
        j("(()=>{const c=camp3();c.characters=c.characters.filter(x=>x.id!=='ch-3');window.__c3=1;T3.palco.paint()})()")
        ok(j("document.querySelector('.palco-name b').textContent==='Sombra do Porão'&&document.querySelector('.palco-face img').getAttribute('src').startsWith('data:image/')"), '[%s] ficha oculta no palco continua com nome e retrato' % tag)
        # NPC rápido com foto e nota secreta
        gm.eval("""(async()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#a33';x.fillRect(0,0,64,64);window.__foto=c.toDataURL('image/webp',.8);
          await blobPut6('npcimg:nfoto',window.__foto);localStorage.setItem('tulpa_npcsec_camp-1_u-gm',JSON.stringify({nfoto:'SEGREDO-DO-MESTRE'}));
          setState6({tokens:M6.state.tokens.concat([{id:'k-npc',charId:'npc:nfoto',x:1,y:1,s:1,a:0,npc:{n:'Dona Cida',r:'suspect',c:'#7a4fa3',g:'DC',pub:'Vende pastel',hid:true,im:1}}])})})()""")
        gm.wait("T3.npc.list().some(n=>n.id==='nfoto')", 6, 'NPC na lista')
        gm.eval("T3.palco.select('npc','nfoto')")
        gm.wait("M6.state.speaker.img==='npcimg:nfoto'", 8, 'NPC no palco')
        d = pacote(gm)
        ok('SEGREDO-DO-MESTRE' not in json.dumps(json.loads(d)['s']), '[%s] nota secreta não vai para o estado' % tag)
        entrega(pl, d)
        espera(pl, "document.querySelector('.palco-name b').textContent==='Dona Cida'&&document.querySelector('.palco-face img').getAttribute('src')===__fake.db.campaign_blobs.find(b=>b.key==='npcimg:nfoto').data", '[%s] NPC escolhido aparece mesmo com o token oculto' % tag)
        ok(j("!document.body.textContent.includes('SEGREDO-DO-MESTRE')&&!document.getElementById('mesaPalco').textContent.includes('Suspeito')&&!mapTokVisible7(M6.state.tokens.find(t=>t.id==='k-npc'))"), '[%s] sem nota, sem papel, e o token oculto segue oculto' % tag)
        gm.eval("T3.palco.select('none','')")
        entrega(pl, pacote(gm))
        espera(pl, "!document.querySelector('#mesaPalco').getClientRects().length", '[%s] Ninguém limpa a tela do jogador' % tag)
        j("window.tulpaResyncCharacters()"); pl.wait("!!charById('ch-3')", 8)
        # rolagens sem sair da Mesa
        alvos(pl, '.mh-btn', tag)
        clica(pl, '[data-hud=rolls]')
        espera(pl, "!document.getElementById('mesaRolls').hidden&&document.getElementById('mesaRolls').contains(document.activeElement)", '[%s] painel de Rolagens abre' % tag)
        r = j("""({main:!!document.querySelector('#mesaRolls [data-mr=picker]'),attr:document.querySelectorAll('#mesaRolls [data-attr]').length,who:document.querySelectorAll('#mesaRolls [data-who]').length,
          vk:viewKey()})""")
        ok(r['main'] and r['attr'] == 8 and r['who'] == 0 and r['vk'] == 'hub:table', '[%s] rola pelo próprio personagem, sem sair da Mesa' % tag, r)
        tela(pl, tag, 'rolagens')
        alvos(pl, '#mesaRolls button', tag)
        n0 = j("__fake.db.campaign_rolls.length")
        clica(pl, '#mesaRolls [data-attr="Força"]')
        espera(pl, "__fake.db.campaign_rolls.length>%d&&__fake.db.campaign_rolls.some(r=>r.character_id==='ch-1'&&r.roller_id==='u-p1')" % n0, '[%s] rolagem registrada para a mesa' % tag)
        espera(pl, "document.querySelector('#mesaRolls .mr-hist .roll-hist-item')", '[%s] histórico no painel atualiza' % tag)
        pl.pause(300)
        j("(()=>{const p=document.getElementById('rollPopup');if(p)p.classList.remove('show')})()")
        j("document.querySelector('#mesaRolls [data-mr=picker]').click()"); pl.pause(300)
        ok(j("document.getElementById('modalWrap').classList.contains('open')&&!!document.querySelector('#rp6Grid [data-skill]')"), '[%s] perícias e especializações pelo mesmo painel' % tag)
        j("closeModal()")
        limpa(pl)
        j("document.querySelector('#mesaRolls [data-mr=picker]').focus()")
        pl.key('Escape', 'Escape', 27); pl.pause(100)
        ok(j("document.getElementById('mesaRolls').hidden&&document.activeElement.dataset.hud==='rolls'"), '[%s] Esc fecha as Rolagens e devolve o foco' % tag)
        # recursos
        limpa(pl)
        r = j("""({off:document.body.classList.contains('mesa-res-off'),s:T3.resShown(),rows:[...document.querySelectorAll('#tableCharacters .resource-row')].filter(e=>e.getClientRects().length).length,
          ov:!!document.getElementById('mesaRes').getClientRects().length,p:document.querySelector('[data-hud=res]').getAttribute('aria-pressed')})""")
        ok(r['off'] and not r['s'] and r['rows'] == 0 and not r['ov'] and r['p'] == 'false', '[%s] recursos começam recolhidos para o jogador' % tag, r)
        clica(pl, '[data-hud=res]')
        r = j("""({s:T3.resShown(),ls:localStorage.getItem('tulpa_res_u-p1'),ov:!!document.getElementById('mesaRes').getClientRects().length,
          itens:[...document.querySelectorAll('#mesaRes .mres-it>b')].map(b=>b.textContent),txt:document.getElementById('mesaRes').textContent,
          rows:[...document.querySelectorAll('#tableCharacters .resource-row')].filter(e=>e.getClientRects().length).length})""")
        ok(r['s'] and r['ls'] == '1', '[%s] mostrar recursos fica salvo neste aparelho' % tag, r)
        if mob:
            ok(r['ov'] and len(r['itens']) == 2 and 'VT' in r['txt'] and 'ES' in r['txt'] and 'LU' in r['txt'], '[%s] quadro de recursos sobre o mapa' % tag, r)
        else:
            ok(r['rows'] >= 6 and not r['ov'], '[%s] com os cartões à vista, os recursos aparecem neles' % tag, r)
            j("document.getElementById('mbSeats60').click()"); pl.pause(250)
            ok(j("!!document.getElementById('mesaRes').getClientRects().length&&document.querySelectorAll('#mesaRes .mres-it').length===2"), '[%s] cartões recolhidos: quadro sobre o mapa' % tag)
        tela(pl, tag, 'recursos')
        clica(pl, '[data-hud=res]')
        ok(j("!T3.resShown()&&localStorage.getItem('tulpa_res_u-p1')==='0'"), '[%s] esconder de novo' % tag)
        # combate liga sozinho e depois volta à preferência
        combate(pl, ['ch-1', 'ch-3'])
        espera(pl, "T3.resShown()&&!document.body.classList.contains('mesa-res-off')&&!!document.querySelector('#mesaRes .mres-it')", '[%s] combate: recursos aparecem sozinhos' % tag)
        ok(j("!document.getElementById('mesaRes').textContent.includes('Sombra')&&localStorage.getItem('tulpa_res_u-p1')==='0'"), '[%s] criatura do Mestre fora do quadro; preferência intacta' % tag)
        limpa(pl)
        tela(pl, tag, 'recursos-combate')
        clica(pl, '[data-hud=res]')
        ok(j("!T3.resShown()&&localStorage.getItem('tulpa_res_u-p1')==='0'"), '[%s] dá para esconder durante o combate' % tag)
        combate(pl, [], False)
        ok(j("!T3.resShown()&&document.body.classList.contains('mesa-res-off')"), '[%s] fim do combate: volta recolhido' % tag)
        combate(pl, ['ch-1'])
        ok(j("T3.resShown()"), '[%s] combate seguinte liga de novo' % tag)
        combate(pl, [], False)
        ok(j("!T3.resShown()"), '[%s] e volta à preferência' % tag)
        # ficha com status ocultos continua oculta
        j("(()=>{const s=__fake.db.character_sheets.findIndex(x=>x.character_id==='ch-2');__fake.db.character_sheets.splice(s,1);const c=__fake.db.characters.find(x=>x.id==='ch-2');c.public_data=Object.assign({},c.public_data,{hideStats:true,vital:0,essence:0,lucidity:0});return window.tulpaResyncCharacters()})()")
        pl.wait("charById('ch-2').data.hideStats", 8)
        limpa(pl)
        clica(pl, '[data-hud=res]'); pl.pause(200)
        r = j("""({q:[...document.querySelectorAll('#mesaRes .mres-it')].map(e=>e.textContent),cartao:[...document.querySelectorAll('.table-char[data-cid="ch-2"] .resource-row')].length})""")
        ok(any('Status ocultos' in t and 'VT' not in t for t in r['q']) and r['cartao'] == 0, '[%s] status ocultos continuam ocultos' % tag, r)
        # intervalo: palco e botões ficam travados com o mapa
        j("(()=>{const row=__fake.db.campaign_store.find(x=>x.key==='state');row.value=Object.assign({},row.value,{pause:{on:true,since:Date.now()},rev:Date.now()});__fake.emit('campaign_store','UPDATE',row)})()")
        espera(pl, "document.body.classList.contains('iv-lock')&&!!document.querySelector('#mesaHud').closest('[inert]')&&!!document.querySelector('#mesaPalco').closest('[inert]')", '[%s] Intervalo trava palco e botões do mapa' % tag)
        fecha(br, pl, tag)
        fecha(br, gm, tag + '/mestre')


# ------------------------------------------------------------------ NPC rápido
def npc(br, url):
    for w, h, mob in TELAS:
        tag = '%d-npc' % w
        pg = nova(br, url, 'master', w, h, mob)
        j = pg.eval
        mesa(pg)
        j("T3.npc.create()"); pg.wait("document.getElementById('npName')", 5)
        r = j("""({campos:['npVt','npVm','npDf','npRf'].filter(i=>document.getElementById(i)),txt:document.querySelector('.npc-box').textContent,
          tem:['npName','npPhoto','npSigla','npPub','npSec'].filter(i=>document.getElementById(i)).length,tam:document.querySelectorAll('input[name=npSize]').length,
          papel:document.querySelectorAll('input[name=npRole]').length,vis:document.querySelectorAll('input[name=npVis]').length})""")
        ok(not r['campos'] and 'Defesa (DF)' not in r['txt'] and 'VT ' not in r['txt'], '[%s] criador sem VT, DF ou Reflexo' % tag, r)
        ok(r['tem'] == 5 and r['tam'] == 3 and r['papel'] == 5 and r['vis'] == 2, '[%s] nome, foto, ícone, papel, tamanho, notas e visibilidade' % tag, r)
        tela(pg, tag, 'criador')
        j("document.getElementById('npName').value='Seu Nonato';document.getElementById('npSigla').value='SN';document.getElementById('npSec').value='é o culpado';document.getElementById('npOk').click()")
        espera(pg, "M6.state.tokens.some(t=>t.npc&&t.npc.n==='Seu Nonato')", '[%s] token criado' % tag)
        r = j("""(()=>{const t=M6.state.tokens.find(t=>t.npc&&t.npc.n==='Seu Nonato');return{k:Object.keys(t.npc).sort(),sec:JSON.stringify(M6.state).includes('culpado'),id:t.id,nid:t.charId.slice(4),
          lista:T3.npc.list().map(n=>n.n)}})()""")
        ok(not set(r['k']) & {'vt', 'vm', 'df', 'rf'} and not r['sec'], '[%s] token sem status e sem nota secreta no estado' % tag, r)
        ok('Seu Nonato' in r['lista'], '[%s] NPC disponível no seletor' % tag, r)
        j("T3.npc.openCard('%s')" % r['id']); pg.pause(150)
        c = j("""({txt:document.querySelector('.npc-card').textContent,acts:[...document.querySelectorAll('.npc-card [data-act]')].map(b=>b.dataset.act)})""")
        ok('VT' not in c['txt'] and 'Defesa' not in c['txt'] and c['acts'] == ['palco', 'dup', 'vis', 'edit', 'rm'], '[%s] cartão sem status nem iniciativa' % tag, c)
        j("document.querySelector('.npc-card [data-act=palco]').click()"); pg.pause(200)
        ok(j("M6.state.speaker.mode==='npc'&&M6.state.speaker.id==='%s'&&document.querySelector('.palco-name b').textContent==='Seu Nonato'" % r['nid']), '[%s] "Pôr para falar" pelo cartão' % tag)
        tela(pg, tag, 'cartao')
        # editar o NPC que está falando atualiza o palco
        j("document.querySelector('.npc-card [data-act=edit]').click()"); pg.wait("document.getElementById('npName')", 5)
        j("document.getElementById('npName').value='Nonato Velho';document.getElementById('npOk').click()")
        espera(pg, "document.querySelector('.palco-name b').textContent==='Nonato Velho'", '[%s] edição reflete no palco' % tag)
        # excluir da biblioteca tira do palco
        j("mapTokensModal7()"); pg.pause(200)
        j("(()=>{const b=document.querySelector('#npcLibBox [data-lib=del][data-id=\"%s\"]');b.click();b.click()})()" % r['nid']); pg.pause(300)
        ok(j("M6.state.speaker.mode==='none'&&!T3.npc.list().some(n=>n.id==='%s')" % r['nid']), '[%s] NPC excluído sai do palco' % tag)
        j("closeModal()")
        # NPC salvo por versão antiga
        j("""setState6({tokens:M6.state.tokens.concat([{id:'k-old',charId:'npc:nold',x:6,y:2,s:1,a:0,npc:{n:'Guarda Antigo',r:'hostile',c:'#555b66',g:'GA',vt:3,vm:9,df:14,rf:2,pub:'',hid:false,im:0}}])})""")
        pg.pause(200)
        j("T3.npc.openCard('k-old')"); pg.pause(120)
        ok(j("!/VT|Defesa|Ref /.test(document.querySelector('.npc-card').textContent)"), '[%s] NPC antigo abre sem mostrar status' % tag)
        j("document.querySelector('.npc-card [data-act=edit]').click()"); pg.wait("document.getElementById('npName')", 5)
        j("document.getElementById('npPub').value='ronda a noite';document.getElementById('npOk').click()")
        pg.wait("M6.state.tokens.find(t=>t.id==='k-old').npc.pub==='ronda a noite'", 6)
        k = j("M6.state.tokens.find(t=>t.id==='k-old').npc")
        ok(k.get('vt') == 3 and k.get('df') == 14 and k.get('rf') == 2 and k.get('vm') == 9, '[%s] dados antigos preservados ao editar' % tag, k)
        # combate salvo que ainda o tem na ordem
        combate(pg, ['npc:nold', 'ch-1'])
        pg.pause(1500)
        r = j("""(()=>{const t=M6.state.tokens.find(t=>t.id==='k-old'),ch=charById(t.charId),a={ch:charById('ch-1'),range:30,melee:false,opts:{}};
          return{nm:ch&&ch.data.name,mv:canMove7(t),bar:!!document.getElementById('cbBar').getClientRects().length,alvo:evalAtk14(a,t),pick:pickAllowed14(a,ch),ia:isTarget22(ch),
          ordem:camp3().combat.order.length}})()""")
        ok(r['nm'] == 'Guarda Antigo' and r['mv'] and r['bar'] and r['ordem'] == 2, '[%s] combate salvo com NPC continua funcionando' % tag, r)
        ok(not r['alvo']['ok'] and 'interpretação' in r['alvo']['why'] and not r['pick'] and not r['ia'], '[%s] NPC de interpretação não é alvo' % tag, r)
        tela(pg, tag, 'combate-antigo')
        combate(pg, [], False)
        fecha(br, pg, tag)


# ------------------------------------------------------------------ Bestiário
def bestiario(br, url):
    foto = png(os.path.join(SAIDA, 'onda4-foto.png'))
    for w, h, mob in TELAS:
        tag = '%d-bestiario' % w
        pg = nova(br, url, 'master', w, h, mob, ls={'tulpa_manual_modo': 'rolagem'})
        j = pg.eval
        mesa(pg)
        j("(document.querySelector('#appRail60 [data-id=manual]')).click()")
        espera(pg, "document.querySelector('#m31content [data-tok36]')", '[%s] botões no Bestiário do Manual' % tag, 12)
        r = j("""({n:document.querySelectorAll('#m31content [data-tok36]').length,t:T3.beasts().length,txt:document.querySelector('#m31content [data-tok36]').textContent.trim(),vk:viewKey()})""")
        ok(r['n'] == r['t'] == 18 and r['txt'] == '＋ Adicionar como Token no Mapa', '[%s] um botão em cada criatura' % tag, r)
        n0 = j("camp3().characters.length")
        clica(pg, '#m31content [data-tok36="bb-santo"]')
        espera(pg, "M6.state.tokens.some(t=>{const c=charById(t.charId);return c&&c.data.beastId==='bb-santo'})", '[%s] 1 clique cria a ficha e o token' % tag)
        r = j("""(()=>{const t=M6.state.tokens.find(t=>charById(t.charId)?.data.beastId==='bb-santo'),c=charById(t.charId),d=c.data,b=T3.beasts().find(b=>b.id==='bb-santo');
          return{n:d.name,s:t.s,cena:c.inScene,oc:d.hideStats,av:String(d.tokenAvatar).slice(0,23),vt:d.vital+(d.vitalTemp||0),bvt:b.vital,df:E.defenseInfo(d).DF,bdf:b.def,cr:E.isCreature(d),
            chars:camp3().characters.length,vk:viewKey(),manual:!document.getElementById('man31').classList.contains('hide'),pub:__fake.db.characters.find(x=>x.id===c.id).public_data}})()""")
        ok(r['n'] == 'Santo Sem Nome' and r['s'] == 2 and r['cena'] and r['oc'] and r['av'] == 'data:image/jpeg;base64,', '[%s] nome, tamanho, status ocultos e ícone' % tag, {k: r[k] for k in ('n', 's', 'cena', 'oc', 'av')})
        ok(r['vt'] == r['bvt'] and r['df'] == r['bdf'] and r['cr'] and r['chars'] == n0 + 1, '[%s] status de combate vindos do Bestiário, sem somar atributos' % tag, {k: r[k] for k in ('vt', 'bvt', 'df', 'bdf', 'cr', 'chars')})
        ok(r['vk'] == 'hub:table' and r['manual'], '[%s] continua onde estava (não abre a ficha)' % tag, r['vk'])
        ok(r['pub'].get('vital') == 0 and str(r['pub'].get('tokenAvatar', '')).startswith('data:image/'), '[%s] cópia pública sem números, com o token' % tag, list(r['pub']))
        j("document.querySelector('#m31content [data-tok36=\"bb-santo\"]').click()")
        espera(pg, "chars3().some(c=>c.data.name==='Santo Sem Nome 2')&&M6.state.tokens.filter(t=>charById(t.charId)?.data.beastId==='bb-santo').length===2", '[%s] repetida ganha número' % tag)
        r = j("""(()=>{const a=M6.state.tokens,o=[];for(let i=0;i<a.length;i++)for(let k=i+1;k<a.length;k++){const p=a[i],q=a[k],s=p.s||1,z=q.s||1;if(p.x<q.x+z&&q.x<p.x+s&&p.y<q.y+z&&q.y<p.y+s)o.push([p.id,q.id])}return o})()""")
        ok(not r, '[%s] tokens não nascem um sobre o outro' % tag, r)
        # entrar oculto
        j("(()=>{const i=document.querySelector('#m31content [data-tok36-hid]');i.click()})()")
        j("document.querySelector('#m31content [data-tok36=\"bb-capanga\"]').click()")
        espera(pg, "chars3().some(c=>c.data.beastId==='bb-capanga')&&M6.state.tokens.some(t=>charById(t.charId)?.data.beastId==='bb-capanga')", '[%s] capanga invocado' % tag)
        r = j("""(()=>{const t=M6.state.tokens.find(t=>charById(t.charId)?.data.beastId==='bb-capanga'),c=charById(t.charId);return{s:t.s,cena:c.inScene,oc:c.data.hideStats}})()""")
        ok(r['s'] == 1 and r['cena'] is False and not r['oc'], '[%s] opção de entrar oculto e tamanho pelo tipo' % tag, r)
        tela(pg, tag, 'manual')
        j("document.getElementById('m31x').click()"); pg.pause(300)
        tela(pg, tag, 'mapa-com-criaturas')
        # janela Tokens
        j("mapTokensModal7()"); pg.pause(200)
        ok(j("document.querySelectorAll('#beastTk [data-tok36]').length===18"), '[%s] Bestiário também na janela Tokens' % tag)
        j("document.getElementById('beastTk').open=true;document.getElementById('beastTk').scrollIntoView()"); pg.pause(200)
        tela(pg, tag, 'janela-tokens')
        j("closeModal()")
        # central: tamanho e foto próprios
        j("open29('beast');edit29('beast','bb-cao')")
        espera(pg, "document.getElementById('e29size')&&document.getElementById('e29prev').src.startsWith('data:image/')", '[%s] tamanho e foto na central' % tag)
        doc = pg.call('DOM.getDocument', {'depth': 0})['root']['nodeId']
        nid = pg.call('DOM.querySelector', {'nodeId': doc, 'selector': '#e29file'})['nodeId']
        pg.call('DOM.setFileInputFiles', {'files': [foto], 'nodeId': nid})
        espera(pg, "document.getElementById('crOk')", '[%s] recortador abre' % tag)
        pg.pause(200)
        j("document.getElementById('crOk').click()"); pg.pause(250)
        j("document.getElementById('e29size').value='3'")
        tela(pg, tag, 'central')
        j("document.getElementById('e29f').requestSubmit()")
        espera(pg, "(rules29().beast||[]).some(b=>b.id==='bb-cao'&&b.size===3&&b.im)&&__fake.db.campaign_blobs.some(b=>b.key==='beastimg:bb-cao')", '[%s] tamanho e foto salvos' % tag)
        r = j("""({regra:JSON.stringify(rules29()).includes('data:image'),aud:__fake.db.campaign_blobs.find(b=>b.key==='beastimg:bb-cao').audience,
          row:JSON.stringify(__fake.db.campaign_store.filter(x=>x.kind!=='state').map(x=>x.value)).includes('data:image')})""")
        ok(not r['regra'] and not r['row'] and r['aud'] == ['u-gm'], '[%s] foto só em campaign_blobs, restrita ao Mestre' % tag, r)
        j("document.getElementById('sys29x')&&document.getElementById('sys29x').click()"); pg.pause(200)
        j("document.querySelector('#appRail60 [data-id=mesa]').click()"); pg.pause(300)
        j("T3.bestia.invoke('bb-cao',{hidden:false})")
        espera(pg, "M6.state.tokens.some(t=>charById(t.charId)?.data.beastId==='bb-cao')", '[%s] criatura com foto no mapa' % tag)
        r = j("""(()=>{const t=M6.state.tokens.find(t=>charById(t.charId)?.data.beastId==='bb-cao');return{s:t.s,igual:charById(t.charId).data.tokenAvatar===__fake.db.campaign_blobs.find(b=>b.key==='beastimg:bb-cao').data}})()""")
        ok(r['s'] == 3 and r['igual'], '[%s] usa o tamanho e a foto da criatura' % tag, r)
        j("T3.palco.select('beast','bb-cao')")
        espera(pg, "__fake.db.campaign_blobs.some(b=>b.key==='spk:beast:bb-cao'&&b.audience===null)&&M6.state.speaker.img==='spk:beast:bb-cao'", '[%s] criatura com foto publica o retrato só ao falar' % tag)
        fecha(br, pg, tag)
    # Grimório (modo padrão do Mestre no computador): o botão continua funcionando, sem a opção solta
    pg = nova(br, url, 'master', 1440, 900, False, ls={'tulpa_manual_modo': 'grimorio'})
    mesa(pg)
    pg.eval("document.querySelector('#appRail60 [data-id=manual]').click()")
    pg.wait("document.querySelector('#m31content [data-tok36]')&&T3.manualGrim.state().max>0", 15)
    pg.pause(1500)
    pg.eval("T3.manualGrim.goSection(document.querySelector('#m31content [data-tok36]').closest('.m31-sec').id.replace(/^m31-?/,''))")
    pg.pause(400)
    achou = False
    for _ in range(14):
        if pg.eval("!![...document.querySelectorAll('#grWrap [data-tok36]')].find(b=>b.getClientRects().length)"):
            achou = True
            break
        pg.eval("T3.manualGrim.step(1,true)")
        pg.pause(250)
    if ok(achou, '[1440-bestiario-grimorio] botão presente nas páginas do Bestiário'):
        ok(pg.eval("!document.querySelector('#grWrap .bt-meta')&&!document.querySelector('#grWrap').textContent.includes('Tokens invocados entram')"), '[1440-bestiario-grimorio] sem a opção sem caixa de marcar')
        pg.pause(900)
        n0 = pg.eval("M6.state.tokens.length")
        pg.eval("[...document.querySelectorAll('#grWrap [data-tok36]')].find(b=>b.getClientRects().length).click()")
        espera(pg, "M6.state.tokens.length===%d" % (n0 + 1), '[1440-bestiario-grimorio] um toque põe o token no mapa')
        tela(pg, '1440-bestiario', 'grimorio')
    fecha(br, pg, '1440-bestiario-grimorio')
    # jogador
    pg = nova(br, url, 'player', 390, 844, True, ls={'tulpa_manual_modo': 'rolagem'})
    mesa(pg)
    pg.eval("(document.querySelector('#appRail60 [data-id=manual]')).click()")
    pg.wait("document.querySelector('#m31content .beast36')", 12)
    r = pg.eval("""(async()=>({b:document.querySelectorAll('[data-tok36],[data-tok36-hid]').length,i:await T3.bestia.invoke('bb-santo'),n:camp3().characters.length}))()""")
    ok(r['b'] == 0 and r['i'] is None and r['n'] == 3, '[390-bestiario-jogador] jogador não tem o botão nem invoca', r)
    fecha(br, pg, '390-bestiario-jogador')


# ------------------------------------------------------------------ correções do Manual
def manual(br, url):
    for modo in ('rolagem', 'grimorio'):
        for w, h, mob in [(390, 844, True), (700, 900, True), (1440, 900, False)]:
            tag = '%d-manual-%s' % (w, modo)
            pg = nova(br, url, 'master', w, h, mob, ls={'tulpa_manual_modo': modo})
            j = pg.eval
            j("(document.querySelector('#appRail60 [data-id=manual]')||document.querySelector('#appMore60 [data-mid=manual]')).click()")
            pg.wait("document.querySelector('#m31content .m31-f')&&document.getElementById('m31x').getClientRects().length", 12)
            pg.pause(1500 if modo == 'grimorio' else 400)
            r = j("""(()=>{const x=document.getElementById('m31x'),R=x.getBoundingClientRect(),fora=[];
              for(const fx of [.06,.5,.94])for(const fy of [.08,.5,.92]){const e=document.elementFromPoint(R.left+R.width*fx,R.top+R.height*fy);if(!e||(e!==x&&!x.contains(e)))fora.push(e&&(e.id||e.className))}
              const q=document.getElementById('m31q').getBoundingClientRect();
              return{fora,cruza:q.left<R.right-1&&R.left<q.right-1&&q.top<R.bottom-1&&R.top<q.bottom-1,r:[R.left,R.top,R.width,R.height],peso:getComputedStyle(document.querySelector('#m31content .m31-f')).fontWeight}})()""")
            ok(not r['fora'] and not r['cruza'], '[%s] nada cobre o botão Fechar' % tag, r)
            ok(r['peso'] == '400', '[%s] bloco monoespaçado sem negrito (o "m" não vira quadrado)' % tag, r['peso'])
            tela(pg, tag, 'topo')
            fecha(br, pg, tag)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('mestre', mestre), ('jogador', jogador), ('npc', npc), ('bestiario', bestiario), ('manual', manual)):
            if SO and SO != nome:
                continue
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, 'roteiro %s interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-900:]))
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' -', f)
    return 1 if FALHAS else 0


if __name__ == '__main__':
    sys.exit(main())
