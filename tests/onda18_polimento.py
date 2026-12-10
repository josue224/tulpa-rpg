"""Onda 18 · polimento: abertura leve, Mesa viva (números, faixa da vez, aura, Ações
rápidas do Mestre).

    python tests/onda18_polimento.py            (da raiz do repositório)
    python tests/onda18_polimento.py --so carga|mesa|jogador
    python tests/onda18_polimento.py --capturas

Cobre também a busca rápida (Ctrl+K), os diálogos próprios e os efeitos curtos.
Edge sem janela e Supabase falso; nada toca a produção.
"""
import os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser, SAIDA, OVERFLOW_JS, abrir_app  # noqa: E402
from onda6 import ok, FALHAS, TOTAL  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
CAPTURAS = '--capturas' in sys.argv
SHOTS = os.path.join(SAIDA, 'shots', 'onda18')
ANIMA = {'features': [{'name': 'prefers-reduced-motion', 'value': 'no-preference'}]}


def abre(br, url, role='master', w=1440, h=900, mob=False):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    pg.call('Emulation.setEmulatedMedia', ANIMA)
    abrir_app(pg, url, role, w, h, mob)
    return pg


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def foto(pg, nome):
    if CAPTURAS:
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


def tela_ok(pg, nome):
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], 'sem estouro horizontal em ' + nome, ov)


def mesa_aberta(pg):
    pg.eval("(()=>{const b=document.querySelector('#appRail60 [data-id=\"mesa\"]')||document.querySelector('#appMore60 [data-mid=\"mesa\"]');b.click()})()")
    pg.wait("viewKey()==='hub:table'&&MAP7.cv&&MAP7.cv.getClientRects().length&&MAP7.cv.width>100&&M6.live", 12, 'Mesa aberta')
    pg.pause(900)


def tecla(pg, code, key, shift=False, alvo=None):
    pg.eval("(%s||document.body).dispatchEvent(new KeyboardEvent('keydown',{code:'%s',key:'%s',shiftKey:%s,bubbles:true,cancelable:true}))"
            % (alvo or 'document.activeElement', code, key, 'true' if shift else 'false'))


def vt(pg, cid='ch-1'):
    return pg.eval("(()=>{const c=charById('%s');return Number(dOf6(c).vital)})()" % cid)


# espiona os números que sobem sobre os tokens
ESPIA = "window.__txt=[];(()=>{const o=addFx14;addFx14=function(f){if(f.kind==='txt')__txt.push([f.cid,String(f.txt)]);return o.apply(this,arguments)}})()"


def carga(br, url):
    pg = abre(br, url)
    ok(pg.eval("typeof PGIF24") == 'undefined', '[carga] animações do Perseus fora da abertura')
    ok(pg.eval("!performance.getEntriesByType('resource').some(e=>/js\\/(games|casino)\\//.test(e.name))"), '[carga] nenhum jogo na abertura')
    pg.eval("sessionStorage.setItem('tulpa_pa_hi','1');T3.perseusAnim.hide();T3.perseusAnim.react('nat20')")
    pg.wait("document.querySelector('#pa24.show .pa24-img')&&document.querySelector('.pa24-img').src.startsWith('data:image/webp')", 10, 'reação animada')
    ok(pg.eval("typeof PGIF24") == 'object', '[carga] a 1ª reação baixa as animações')
    mesa_aberta(pg)
    pg.eval("document.querySelector('#appRail60 [data-id=\"fichas\"]').click()")
    pg.pause(400)
    n = pg.eval("new Promise(r=>{let n=0;const o=requestAnimationFrame;window.requestAnimationFrame=f=>{if((new Error().stack||'').includes('21-mapa'))n++;return o(f)};setTimeout(()=>{window.requestAnimationFrame=o;r(n)},1200)})")
    ok(n <= 3, '[carga] mapa escondido não fica redesenhando', n)
    mesa_aberta(pg)
    ok(pg.eval("MAP7.cv.width>100&&MAP7.cv.height>100"), '[carga] o mapa volta no tamanho certo')
    fecha(br, pg, 'carga')


def mesa(br, url):
    pg = abre(br, url)
    mesa_aberta(pg)
    pg.eval(ESPIA)
    ok(pg.eval("!!document.querySelector('#mapTools .mv-open')"), '[mesa] botão ⚡ na barra do mapa')
    # R abre, sem alvo os botões ficam desligados
    pg.eval("T3.sel.set([]);MAP7.cv.focus()")
    tecla(pg, 'KeyR', 'r')
    ok(pg.eval("!document.querySelector('.mv-quick').hidden"), '[mesa] R abre as Ações rápidas')
    ok(pg.eval("document.querySelector('.mv-quick [data-q=minus]').disabled"), '[mesa] sem alvo, nada para aplicar')
    pg.eval("T3.sel.set(['tk-1','tk-2'])")
    pg.pause(700)
    ok(pg.eval("/Helena/.test(document.querySelector('.mv-who').textContent)&&/Caio/.test(document.querySelector('.mv-who').textContent)"), '[mesa] mostra os alvos marcados')
    a1, a2 = vt(pg), vt(pg, 'ch-2')
    pg.eval("__txt.length=0;document.querySelector('.mv-quick [data-q=minus]').click()")
    ok(vt(pg) == a1 - 5 and vt(pg, 'ch-2') == a2 - 5, '[mesa] dano de 5 nos dois', (a1, vt(pg), a2, vt(pg, 'ch-2')))
    pg.wait("__txt.some(t=>t[0]==='ch-1'&&t[1]==='−5 VT')", 5, 'número de dano')
    ok(True, '[mesa] número vermelho sobe no token')
    foto(pg, 'mesa-acoes')
    pg.eval("__txt.length=0;document.querySelector('.mv-quick [data-q=undo]').click()")
    ok(vt(pg) == a1 and vt(pg, 'ch-2') == a2, '[mesa] Desfazer devolve o Vital', (vt(pg), vt(pg, 'ch-2')))
    pg.wait("__txt.some(t=>t[1]==='+5 VT')", 5, 'número de cura')
    ok(True, '[mesa] número de cura sobe no token')
    # estados
    pg.eval("(()=>{const s=document.querySelector('.mv-quick [data-in=st]');s.value='atordoado';s.dispatchEvent(new Event('input',{bubbles:true}))})();document.querySelector('.mv-quick [data-q=on]').click()")
    tem = "(dOf6(charById('ch-1')).statuses||[]).some(s=>s.id==='atordoado')"
    ok(pg.eval(tem), '[mesa] estado aplicado em um clique')
    pg.eval("document.querySelector('.mv-quick [data-q=off]').click()")
    ok(not pg.eval(tem), '[mesa] estado removido')
    # Essência nunca fica negativa
    pg.eval("(()=>{const s=document.querySelector('.mv-quick [data-in=res]');s.value='essence';s.dispatchEvent(new Event('input',{bubbles:true}));const n=document.querySelector('.mv-quick [data-in=n]');n.value='999';n.dispatchEvent(new Event('input',{bubbles:true}))})();document.querySelector('.mv-quick [data-q=minus]').click()")
    ok(pg.eval("Number(dOf6(charById('ch-1')).essence)") == 0, '[mesa] Essência para em zero')
    # digitando num campo, R não fecha nem abre nada
    pg.eval("document.querySelector('.mv-quick [data-in=n]').focus()")
    tecla(pg, 'KeyR', 'r')
    ok(pg.eval("!document.querySelector('.mv-quick').hidden"), '[mesa] atalho ignorado dentro de campo')
    tecla(pg, 'Escape', 'Escape')
    ok(pg.eval("document.querySelector('.mv-quick').hidden"), '[mesa] Esc fecha')
    # combate: iniciativa em dois toques, faixa da vez e Shift+N
    pg.eval("T3.sel.set(['tk-1','tk-2']);T3.mesaViva.open()")
    pg.eval("document.querySelector('.mv-quick [data-q=init]').click()")
    ok(pg.eval("!(camp3().combat&&camp3().combat.active)"), '[mesa] 1º toque só pede confirmação')
    pg.eval("document.querySelector('.mv-quick [data-q=init]').click()")
    pg.wait("camp3().combat&&camp3().combat.active&&camp3().combat.phase==='active'", 10, 'combate iniciado')
    pg.wait("document.querySelector('.mv-turn')&&!document.querySelector('.mv-turn').hidden", 5, 'faixa da vez')
    ok(pg.eval("getComputedStyle(document.querySelector('.mv-turn')).pointerEvents==='none'"), '[mesa] a faixa não pega cliques')
    foto(pg, 'mesa-faixa')
    pg.pause(7000)
    ok(pg.eval("camp3().combat.active&&!M6.state.aiCb"), '[mesa] o combate do Mestre não se encerra sozinho')
    ok(pg.eval("(()=>{const b=document.querySelector('.mv-quick [data-q=next]');return keyOk10({target:b,code:'ArrowUp',key:'ArrowUp'})===false})()"), '[mesa] teclas no painel não movem token')
    k = pg.eval("camp3().combat.round+':'+camp3().combat.turnIndex")
    tecla(pg, 'KeyN', 'N', shift=True)
    pg.pause(600)
    ok(pg.eval("camp3().combat.round+':'+camp3().combat.turnIndex") == k, '[mesa] com janela aberta o atalho não vale')
    pg.eval("closeModal();T3.mesaViva.close();MAP7.cv.focus()")
    tecla(pg, 'KeyN', 'N', shift=True)
    pg.wait("camp3().combat.round+':'+camp3().combat.turnIndex!=='%s'" % k, 8, 'turno passou')
    ok(True, '[mesa] Shift+N passa o turno')
    # aura e colapso desenham sem erro
    pg.eval("T3.mesaViva.aura('ch-1','Verdade')")
    ok(pg.eval("CB14.fx.some(f=>f.kind==='aura')"), '[mesa] aura no token')
    pg.eval("__txt.length=0;mutateChar(charById('ch-2'),d=>{d.collapseCount=(d.collapseCount||0)+1})")
    pg.wait("__txt.some(t=>t[1]==='COLAPSO')", 5, 'colapso')
    ok(pg.eval("CB14.fx.some(f=>f.kind==='pulse')"), '[mesa] pulso sombrio no Colapso')
    pg.frames(4)
    tela_ok(pg, 'Mesa 1440')
    pg.viewport(1366, 768)
    pg.pause(300)
    pg.eval("T3.mesaViva.open()")
    d = pg.eval("(()=>{const b=document.querySelector('.mv-quick').getBoundingClientRect(),s=MAP7.stage.getBoundingClientRect();return {l:b.left-s.left,r:s.right-b.right,t:b.top-s.top,b:s.bottom-b.bottom}})()")
    ok(min(d.values()) >= -1, '[mesa] painel dentro do mapa em 1366x768', d)
    tela_ok(pg, 'Mesa 1366')
    fecha(br, pg, 'mesa')
    # celular
    pg = abre(br, url, 'master', 390, 844, True)
    mesa_aberta(pg)
    pg.eval("T3.sel.set(['tk-1']);T3.mesaViva.open()")
    pg.pause(300)
    ok(pg.eval("(()=>{const b=document.querySelector('#mapTools .mv-open').getBoundingClientRect();return b.left>=0&&b.right<=innerWidth})()"), '[mesa] botão ✦ visível no celular')
    d = pg.eval("(()=>{const b=document.querySelector('.mv-quick').getBoundingClientRect();return {l:b.left,r:innerWidth-b.right,h:Math.min(...[...document.querySelectorAll('.mv-quick button,.mv-quick select,.mv-quick input')].map(e=>e.getBoundingClientRect().height))}})()")
    ok(d['l'] >= 0 and d['r'] >= 0 and d['h'] >= 43, '[mesa] painel cabe no celular com alvos de toque', d)
    tela_ok(pg, 'Mesa 390')
    foto(pg, 'mesa-acoes-390')
    fecha(br, pg, 'mesa390')


def jogador(br, url):
    pg = abre(br, url, 'player')
    mesa_aberta(pg)
    ok(pg.eval("!document.querySelector('#mapTools .mv-open')"), '[jogador] sem botão de ações do Mestre')
    pg.eval("MAP7.cv.focus()")
    tecla(pg, 'KeyR', 'r')
    ok(pg.eval("!document.querySelector('.mv-quick')||document.querySelector('.mv-quick').hidden"), '[jogador] R não abre nada')
    ok(pg.eval("T3.mesaViva.open()") is False, '[jogador] painel recusado')
    pg.eval(ESPIA)
    pg.pause(900)
    # criatura do Mestre: o jogador não vê número
    pg.eval("mutateChar(charById('ch-3'),d=>{d.vital=(Number(d.vital)||0)-3})")
    pg.pause(1500)
    ok(not pg.eval("__txt.some(t=>t[0]==='ch-3')"), '[jogador] ficha do Mestre não solta número')
    fecha(br, pg, 'jogador')


def ctrlk(pg):
    pg.eval("(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK',key:'k',ctrlKey:true,bubbles:true,cancelable:true}))")


def procura(pg, q):
    pg.eval("(()=>{const i=document.querySelector('.pal-in');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))})()" % repr(q))
    return pg.eval("[...document.querySelectorAll('.pal-list li')].map(l=>l.querySelector('small').textContent+': '+l.querySelector('b').textContent)")


def enter(pg):
    tecla(pg, 'Enter', 'Enter', alvo="document.querySelector('.pal-in')")


def busca(br, url):
    for role, w, h, mob in (('master', 1440, 900, False), ('player', 390, 844, True)):
        tag = 'busca %s %d' % (role, w)
        pg = abre(br, url, role, w, h, mob)
        mesa_aberta(pg)
        ctrlk(pg)
        ok(pg.eval("!!document.querySelector('.pal')&&document.activeElement.classList.contains('pal-in')"), '[%s] Ctrl+K abre com o campo em foco' % tag)
        tela_ok(pg, 'busca %d' % w)
        foto(pg, 'busca-%s' % role)
        fichas = [x for x in procura(pg, '') if x.startswith('Ficha:')]
        if role == 'master':
            ok(len(fichas) >= 3, '[%s] Mestre vê todas as fichas' % tag, fichas)
            ok(any('Iniciar combate' in x for x in procura(pg, 'combate')), '[%s] tem ações do Mestre' % tag)
        else:
            ok(len(fichas) == 1 and 'Helena' in fichas[0], '[%s] jogador só vê a própria ficha' % tag, fichas)
            tudo = pg.eval("T3.paleta.items().map(i=>i.tipo+': '+i.t)")
            ok(not [x for x in tudo if x.startswith('Criatura:') or 'Iniciar combate' in x or 'Alterações do Sistema' in x or 'Sombra do Porão' in x and x.startswith('Ficha')], '[%s] nada do Mestre na lista' % tag)
        ok(any('Manual:' in x for x in procura(pg, 'cobertura')), '[%s] acha regra do Manual' % tag)
        ok(procura(pg, 'xyzzy123') == [] and pg.eval("/Nada encontrado/.test(document.querySelector('.pal-n').textContent)"), '[%s] aviso quando não há resultado' % tag)
        # acento não importa e Enter leva à ficha
        ok(procura(pg, 'helena')[0].startswith('Ficha:'), '[%s] a ficha vem primeiro' % tag)
        enter(pg)
        pg.wait("!document.querySelector('.pal')&&/Helena/.test((data&&data.name)||'')&&viewKey().startsWith('sheet')", 8, 'ficha aberta')
        ok(True, '[%s] Enter abre a ficha' % tag)
        # ritual abre o Manual já procurando
        ctrlk(pg)
        r = pg.eval("T3.paleta.items().find(i=>i.tipo==='Ritual').t")
        procura(pg, r)
        enter(pg)
        pg.wait("document.querySelector('#man31:not(.hide)')&&document.querySelector('#m31q').value===%s" % repr(r), 8, 'ritual no Manual')
        ok(True, '[%s] ritual abre no Manual' % tag)
        ctrlk(pg)
        tecla(pg, 'Escape', 'Escape', alvo="document.querySelector('.pal-in')")
        ok(pg.eval("!document.querySelector('.pal')&&!!document.querySelector('#man31:not(.hide)')"), '[%s] Esc fecha só a busca' % tag)
        # o item do menu abre a busca sem fechar o Manual
        pg.eval("(document.querySelector('#appRail60 [data-id=buscar]')||document.querySelector('#appMore60 [data-mid=buscar]')).click()")
        ok(pg.eval("!!document.querySelector('.pal')&&!!document.querySelector('#man31:not(.hide)')"), '[%s] menu abre a busca' % tag)
        pg.eval("T3.paleta.close()")
        fecha(br, pg, tag)


def dialogos(br, url):
    pg = abre(br, url)
    mesa_aberta(pg)
    pg.eval("window.__r=[];window.confirm=window.prompt=()=>{__r.push('nativo');return true};T3.dlg.confirm('Apagar isto?',{ok:'Apagar',perigo:true}).then(v=>__r.push(v));0")
    ok(pg.eval("document.activeElement.classList.contains('tdlg-nao')"), '[dialogos] em ação destrutiva o foco fica no Cancelar')
    foto(pg, 'dialogo')
    tecla(pg, 'KeyR', 'r')
    ok(pg.eval("!document.querySelector('.mv-quick')||document.querySelector('.mv-quick').hidden"), '[dialogos] atalhos não vazam para o mapa')
    ctrlk(pg)
    ok(pg.eval("!document.querySelector('.pal')"), '[dialogos] busca não abre por cima')
    tecla(pg, 'Escape', 'Escape')
    pg.wait("__r.length===1&&__r[0]===false&&!document.querySelector('.tdlg')", 4, 'cancelado')
    ok(True, '[dialogos] Esc cancela')
    pg.eval("__r.length=0;T3.dlg.confirm('A?').then(v=>__r.push(v));T3.dlg.prompt('B?','velho').then(v=>__r.push(v));0")
    ok(pg.eval("document.querySelectorAll('.tdlg').length===1"), '[dialogos] um por vez')
    pg.eval("document.querySelector('.tdlg-ok').click()")
    pg.wait("document.querySelector('.tdlg-in')", 4, 'segundo')
    pg.eval("document.querySelector('.tdlg-in').value='novo'")
    tecla(pg, 'Enter', 'Enter', alvo="document.querySelector('.tdlg-in')")
    pg.wait("__r.join()==='true,novo'", 4, 'respostas')
    ok(True, '[dialogos] confirmar e responder devolvem os valores')
    pg.eval("T3.fxTela.despertar('Verdade')")
    ok(pg.eval("getComputedStyle(document.querySelector('.fxt')).pointerEvents==='none'"), '[dialogos] efeito do Despertar não pega cliques')
    pg.pause(500)
    foto(pg, 'despertar')
    pg.wait("!document.querySelector('.fxt')", 5, 'efeito some')
    ok(pg.eval("__r.indexOf('nativo')<0"), '[dialogos] nenhum diálogo nativo')
    fecha(br, pg, 'dialogos')


def vila(br, url):
    pg = abre(br, url)
    pg.eval("T3.vilaOpen()")
    pg.wait("T3.vila&&T3.vila.state()&&T3.vila.state().run", 25, 'Vila aberta')
    pg.pause(800)
    pg.eval("T3.gm&&T3.gm.clear&&T3.gm.clear()")
    ok(pg.eval("document.querySelectorAll('.vl-emotes [aria-keyshortcuts]').length===6"), '[vila] emotes anunciam a tecla')
    tecla(pg, 'Digit3', '3', alvo="document.querySelector('#vilaRoot canvas')")
    ok(pg.eval("T3.vila.state().say==='❤️'"), '[vila] tecla 3 solta o emote')
    for cena in ('salao', 'cassino', 'dojo', 'vila'):
        pg.eval("T3.vila.go(%r)" % cena)
        pg.pause(500)
    foto(pg, 'vila')
    pg.eval("T3.fxTela.obolos(1500)")
    ok(pg.eval("getComputedStyle(document.querySelector('.fxt-obolos')).pointerEvents==='none'&&document.querySelectorAll('.fxt-obolos i').length===28&&/1[.]500/.test(document.querySelector('.fxt-obolos b').textContent)"), '[vila] chuva de Óbolos do pote')
    pg.pause(700)
    foto(pg, 'obolos')
    pg.wait("!document.querySelector('.fxt')", 6, 'efeito some')
    pg.eval("T3.vila.close()")
    pg.pause(900)
    ok(pg.eval("!document.querySelector('#vilaRoot canvas')||!T3.vila.state()||!T3.vila.state().run"), '[vila] fecha sem deixar laço')
    fecha(br, pg, 'vila')


def memoria(br, url):
    """rodada aberta na Casa, o Mestre encerra o Intervalo, retomada com 3-2-1"""
    from onda16 import entrar, abrir_jogo, setbet, click_txt, BAL
    pg = abre(br, url, 'player')
    # a Vila abre para o jogador no Intervalo
    pg.eval("M6.state.pause={on:true};applyState6('teste')")
    entrar(pg, 500)
    pg.eval("T3.gm.clear()")
    abrir_jogo(pg, 'mines')
    setbet(pg, '40')
    pg.eval("document.querySelector('#cm-n').value='1'")
    click_txt(pg, 'Apostar')
    pg.wait("!document.querySelector('.cm-c').disabled", 10, 'rodada aberta')
    ok(pg.eval(BAL) == 460, '[memoria] o lance sai uma vez', pg.eval(BAL))
    # o Intervalo termina pelo estado da mesa, como no aparelho do jogador
    pg.eval("M6.state.pause={on:false};applyState6('teste')")
    pg.pause(900)
    ok(pg.eval("(()=>{const s=T3.vila.state();return !s||!s.run})()"), '[memoria] a Vila fecha quando o Intervalo termina')
    ok(pg.eval("!!(T3.gm.get()&&T3.gm.get().tickets.length)"), '[memoria] a rodada aberta fica guardada')
    ok(pg.eval(BAL) == 460, '[memoria] nem cobra nem devolve ao guardar', pg.eval(BAL))
    pg.eval("T3.vilaOpen()")
    pg.wait("[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Retomar de onde parou'))", 25, 'oferta')
    pg.eval("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Retomar de onde parou')).click()")
    pg.wait("document.querySelector('.ca-cd b')&&document.querySelector('.ca-cd b').textContent==='3'", 15, 'contagem')
    foto(pg, 'contagem')
    pg.wait("document.querySelector('.ca-cd b')&&document.querySelector('.ca-cd b').textContent==='1'", 6, 'contagem 1')
    pg.wait("!document.querySelector('.ca-cd')", 6, 'contagem some')
    ok(True, '[memoria] contagem 3, 2, 1 e a rodada volta')
    ok(pg.eval(BAL) == 460, '[memoria] retomar não cobra de novo', pg.eval(BAL))
    pg.wait("!document.querySelector('.cm-c').disabled", 6, 'grade solta')
    click_txt(pg, 'Retirar')
    pg.pause(600)
    ok(pg.eval(BAL) >= 460, '[memoria] a rodada retomada pode ser encerrada', pg.eval(BAL))
    pg.eval("T3.vila.close()")
    pg.pause(900)
    ok(pg.eval("!T3.ost.vilaOn()"), '[memoria] nenhum áudio da Vila fica para trás')
    fecha(br, pg, 'memoria')


def notebook(br, url):
    """1366×768: telas principais sem estouro, com a navegação aberta e fechada"""
    pg = abre(br, url, 'master', 1366, 768)
    mesa_aberta(pg)
    nav = lambda i: pg.eval("document.querySelector('#appRail60 [data-id=\"%s\"]').click()" % i)
    for rail in ('fechada', 'aberta'):
        for tela in ('mesa', 'fichas', 'ficha', 'manual', 'bancada'):
            if tela == 'ficha':
                pg.eval("loadCharacter('ch-1')")
            else:
                nav(tela)
            pg.pause(700)
            tela_ok(pg, '%s 1366 (navegação %s)' % (tela, rail))
        nav('mesa')
        pg.pause(300)
        if rail == 'fechada':
            pg.eval("document.querySelector('#appRail60 .rl-brand').click()")
            pg.pause(500)
    ctrlk(pg)
    ok(pg.eval("(()=>{const b=document.querySelector('.pal-box').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight})()"), '[notebook] a busca cabe na altura')
    fecha(br, pg, 'notebook')


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('carga', carga), ('mesa', mesa), ('jogador', jogador), ('busca', busca), ('dialogos', dialogos), ('vila', vila), ('memoria', memoria), ('notebook', notebook)):
            if SO and SO != nome:
                continue
            print('==', nome, flush=True)
            try:
                fn(br, srv.url)
            except Exception:
                FALHAS.append('[%s] o roteiro quebrou: %s' % (nome, traceback.format_exc()[-1200:]))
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
