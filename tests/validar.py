"""Verificação rápida do TULPA RPG (sem Node nem Playwright).

    python tests/validar.py      (da raiz do repositório; veja tests/README.md)
    TULPA_REPO=<pasta>           (opcional: testar outra cópia do site)
    python validar.py --capturas   (salva todas as capturas; um pouco mais lento)
    python validar.py --so NOME    (um roteiro: desktop, desktop-docs, jogador-pc, jogador-celular, celular, extras)
Outros scripts desta pasta (mais lentos, fora do limite): profundo.py (aba em segundo
plano, rede lenta, larguras intermediárias), teclado.py, contraste.py, onda2.py.

1. sintaxe de todos os js/*.js (Runtime.compileScript, equivalente ao node --check);
2. abre o site (Supabase FALSO em memória, nenhum host externo) em 1440x900 e 390x844,
   como Mestre e como jogador, e percorre Mesa, Fichas, Manual, Bancada, Quadro, Guia,
   Alterações, Perseus e Arcade;
3. exige zero erros de console/exceções e zero rolagem/estouro horizontal;
4. confere barra lateral (aberta/fechada), ajuda "?", Modo Intervalo, mudo, rajadas de
   tempo real e ausência de laço de redesenho com a tela parada.
Saída != 0 quando algo falha. Capturas em tests/_saida/shots/validar/.
Arquivos auxiliares: tulpa_cdp.py (servidor + CDP) e fake_supabase.js.
"""
import glob, json, os, sys, threading, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, REPO, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'validar')
res_lock = threading.Lock()
FALHAS, TOTAL = [], [0]
EXTRA = {'n': 0}
CAPTURAS = '--capturas' in sys.argv
CHAVE = {'1440-master-intervalo-mestre', '1440-player-intervalo-mesa', '1440-player-intervalo-ficha', '1440-master-bancada-ajuda',
         '390-player-intervalo-mesa', '390-player-intervalo-ficha', '390-master-ficha-ajuda', '1000-player-gaveta'}


def check(cond, nome, detalhe=''):
    with res_lock:
        TOTAL[0] += 1
        if not cond:
            FALHAS.append('%s %s' % (nome, detalhe))
    return bool(cond)


def sintaxe(br):
    pg = br.page()
    files = sorted(glob.glob(os.path.join(REPO, 'js', '*.js')))
    ruins = 0
    for f in files:
        src = open(f, encoding='utf-8').read()
        r = pg.call('Runtime.compileScript', {'expression': src, 'sourceURL': os.path.basename(f), 'persistScript': False})
        if 'exceptionDetails' in r:
            ruins += 1
            d = r['exceptionDetails']
            check(False, 'sintaxe ' + os.path.basename(f), '%s linha %s' % (d.get('exception', {}).get('description', d.get('text'))[:200], d.get('lineNumber')))
    check(ruins == 0, 'sintaxe')
    br.call('Target.closeTarget', {'targetId': pg.tid})
    return len(files)


def index_confere():
    """todo js/css do index existe e usa o mesmo token ?v=; 61-init é o último"""
    import re
    html = open(os.path.join(REPO, 'index.html'), encoding='utf-8').read()
    refs = re.findall(r'(?:src|href)="((?:js|css)/[^"?]+)\?v=([^"]+)"', html)
    toks = {t for _, t in refs}
    check(len(toks) == 1, 'token ?v= único', str(toks))
    for p, _ in refs:
        check(os.path.isfile(os.path.join(REPO, p)), 'arquivo referenciado existe', p)
    scripts = [p for p, _ in refs if p.startswith('js/')]
    check(scripts[-1] == 'js/61-init.js', '61-init é o último', scripts[-1])
    lazy = open(os.path.join(REPO, 'js', '60d-arcade-loader.js'), encoding='utf-8').read()
    tok = next(iter(toks))
    check(tok in lazy, 'VER reserva do 60d igual ao token', tok)
    lazy += open(os.path.join(REPO, 'js', '37-perseus-animator.js'), encoding='utf-8').read()  # baixa o 36 na 1ª reação
    fora = [os.path.basename(f) for f in glob.glob(os.path.join(REPO, 'js', '*.js'))
            if 'js/' + os.path.basename(f) not in scripts and os.path.basename(f)[:3] not in lazy and ("'" + os.path.basename(f)[:-3]) not in lazy and os.path.basename(f) not in lazy]
    check(not fora, 'todo js está no index ou na fila do Arcade', str(fora))
    return tok


class Cena:
    def __init__(self, br, url, role, w, h, mob):
        self.role, self.w, self.h, self.mob = role, w, h, mob
        self.tag = '%d-%s' % (w, role)
        self.pg = br.page()
        # computador com animações; celular com "reduzir movimento" (cobre os dois caminhos)
        self.pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce' if mob else 'no-preference'}]})
        t0 = time.time()
        abrir_app(self.pg, url, role, w, h, mob)
        if os.environ.get('TULPA_TEMPOS'):
            print('%6.2fs [%s] abrir' % (time.time() - t0, self.tag))

    def ok(self, cond, nome, det=''):
        return check(cond, '[%s] %s' % (self.tag, nome), det)

    def js(self, e):
        t = time.time()
        v = self.pg.eval(e)
        if os.environ.get('TULPA_TEMPOS') and time.time() - t > .35:
            print('lento %.2fs [%s] %s' % (time.time() - t, self.tag, ' '.join(e[:110].split())))
        return v

    def quadros(self, ms=0):
        self.pg.frames(2)
        if ms:
            self.pg.pause(ms)

    def tela(self, nome, shot=False):
        self.quadros()
        ov = self.js(OVERFLOW_JS)
        self.ok(not ov['bad'] and ov['sw'] <= ov['W'], 'sem estouro horizontal em ' + nome, str(ov))
        if shot and (CAPTURAS or '%s-%s' % (self.tag, nome) in CHAVE):
            self.pg.shot(os.path.join(SHOTS, '%s-%s.png' % (self.tag, nome)))

    def nav(self, i):
        self.js("(()=>{const b=document.querySelector('#appRail60 [data-id=\"%s\"]')||document.querySelector('#appMore60 [data-mid=\"%s\"]');if(b)b.click();return !!b})()" % (i, i))

    def espera(self, e, nome, t=6):
        try:
            t0 = time.time()
            self.pg.wait(e, t, nome)
            if os.environ.get('TULPA_TEMPOS'):
                print('%6.2fs [%s] espera %s' % (time.time() - t0, self.tag, nome))
            return True
        except Falha as x:
            self.ok(False, nome, str(x)[:200])
            return False

    # ---- ajuda "?"
    def ajuda(self, chave, onde):
        # esperar o botão e medi-lo é UMA chamada só: um redesenho da tela no meio não derruba o roteiro
        r = self.js("""(async()=>{const fim=performance.now()+3000,q2=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          for(;;){
            const b=[...document.querySelectorAll('.aj-btn[data-aj="%s"]')].find(b=>b.getClientRects().length);
            if(b){
              b.scrollIntoView({block:'center',inline:'nearest'});await q2();
              /* o clique é outra chamada: só mede com o botão parado há três leituras */
              let antes='',iguais=0;
              while(iguais<3&&performance.now()<fim){const p=b.getBoundingClientRect(),k=p.left+','+p.top;iguais=k===antes?iguais+1:0;antes=k;await new Promise(r=>setTimeout(r,60))}
              if(b.isConnected&&b.getClientRects().length){
                const q=b.getBoundingClientRect(),cx=q.left+q.width/2,cy=q.top+q.height/2;
                /* área de toque: 21 px para cada lado do centro ainda é o botão (quando nada legítimo fica por cima) */
                const hit=[[0,0],[-20,0],[20,0],[0,-20],[0,20]].filter(([dx,dy])=>{const e=document.elementFromPoint(cx+dx,cy+dy);return e===b||b.contains(e)}).length;
                const top=document.elementFromPoint(cx,cy);
                return {x:cx,y:cy,hit,livre:top===b||b.contains(top),top:top&&(top.id||top.className),label:b.getAttribute('aria-label')};
              }
            }
            if(performance.now()>fim)return null;
            await new Promise(r=>setTimeout(r,30));
          }})()""" % chave)
        if not self.ok(bool(r), '"?" %s em %s' % (chave, onde)):
            return
        self.ok(bool(r['label']), 'aria-label do "?" ' + chave)
        self.ok(r['livre'], '"?" %s não está coberto' % chave, str(r['top']))
        self.ok(r['hit'] >= 4, 'alvo de toque 44px do "?" ' + chave, 'acertos %s/5' % r['hit'])
        if self.mob:
            self.pg.tap(r['x'], r['y'])
        else:
            self.pg.click(r['x'], r['y'])
        if not self.espera("(()=>{const p=document.getElementById('ajPop');return p&&!p.hidden})()", 'ajuda %s abre' % chave, 2):
            return
        self.quadros(40)
        p = self.js("""(()=>{const p=document.getElementById('ajPop'),r=p.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,W:document.documentElement.clientWidth,H:innerHeight,txt:p.innerText.length,
           exp:document.querySelector('.aj-btn[aria-expanded="true"]')?.dataset.aj||''}})()""")
        self.ok(p['l'] >= 0 and p['t'] >= 0 and p['r'] <= p['W'] + .5 and p['b'] <= p['H'] + .5, 'caixa de ajuda %s dentro da tela' % chave, str(p))
        self.ok(p['txt'] > 60 and p['exp'] == chave, 'ajuda %s tem texto e aria-expanded' % chave, str(p))
        return r

    def fechar_ajuda(self):
        self.pg.key('Escape', 'Escape', 27)
        self.quadros(30)
        self.ok(self.js("document.getElementById('ajPop').hidden&&!document.querySelector('.aj-btn[aria-expanded=\"true\"]')"), 'Esc fecha a ajuda')

    # ---- barra lateral
    def rail(self, onde, sel):
        for aberto in (True, False):
            self.js("(()=>{const r=document.getElementById('appRail60');if(r.classList.contains('open')!==%s)r.querySelector('.rl-brand').click()})()" % ('true' if aberto else 'false'))
            self.espera("Math.abs(document.getElementById('appRail60').getBoundingClientRect().right-%d)<=1" % (228 if aberto else 76), 'barra termina de abrir/fechar em ' + onde, 3)
            self.quadros()
            m = self.js("""(()=>{const r=document.getElementById('appRail60'),R=r.getBoundingClientRect();
              const alvo=[%s].map(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return [s,Math.round(b.left),Math.round(b.right)]}).filter(Boolean);
              return {rail:Math.round(R.right),open:r.classList.contains('open'),exp:r.querySelector('.rl-brand').getAttribute('aria-expanded'),alvo,W:document.documentElement.clientWidth,
              topo:(()=>{const e=document.elementFromPoint(20,200);return !!(e&&e.closest('#appRail60'))})()}})()""" % ','.join(json.dumps(s) for s in sel))
            estado = 'aberta' if aberto else 'fechada'
            larg = 228 if aberto else 76
            self.ok(m['open'] == aberto and m['exp'] == str(aberto).lower(), 'barra %s mantém o estado em %s' % (estado, onde), str(m))
            self.ok(abs(m['rail'] - larg) <= 1, 'largura da barra %s em %s' % (estado, onde), str(m))
            self.ok(len(m['alvo']) > 0 and all(l >= larg - 1 and r <= m['W'] + 1 for _, l, r in m['alvo']), 'conteúdo alinhado à barra %s em %s' % (estado, onde), str(m))
            self.ok(m['topo'], 'nada cobre a barra %s em %s' % (estado, onde))
            if aberto:  # fechada é o estado das demais telas, já conferido nelas
                self.tela('%s-%s' % (onde, estado))

    def parado(self, onde):
        # releituras de abertura (regras, Manual) redesenham uma vez; um laço repete sempre
        for tentativa in range(4):
            n = self._mutacoes()
            if n < 9:
                break
            self.pg.pause(450)
        self.ok(n < 9, 'sem laço de redesenho parado em ' + onde, '%s mutações em 350 ms' % n)

    def _mutacoes(self):
        return self.js("""new Promise(r=>{let n=0;const mo=new MutationObserver(m=>n+=m.length);mo.observe(document.getElementById('appRail60'),{subtree:true,attributes:true,childList:true});
          const s=document.querySelector('.shell');if(s)mo.observe(s,{subtree:true,attributes:true,childList:true});setTimeout(()=>{mo.disconnect();r(n)},350)})""")

    def emitir_estado(self, js_patch):
        self.js("""(()=>{const r=__fake.db.campaign_store.find(x=>x.key==='state');r.value=JSON.parse(JSON.stringify(r.value));Object.assign(r.value,%s);r.value.rev=Math.max(Date.now(),(Number(M6.state.rev)||0)+1);__fake.emit('campaign_store','UPDATE',r);return 1})()""" % js_patch)

    def mute(self, onde):
        """clica no mudo visível e confere efeito local"""
        antes = self.js('T3.musicOut.muted()')
        self.js("[...document.querySelectorAll('[data-iv-mute]')].find(b=>b.getClientRects().length).click()")
        d = self.js("""(()=>{const b=[...document.querySelectorAll('[data-iv-mute]')].find(b=>b.getClientRects().length);const r=b.getBoundingClientRect();
          return {m:T3.musicOut.muted(),v:T3.musicOut.vol(),p:b.getAttribute('aria-pressed'),l:b.getAttribute('aria-label'),h:r.height,w:r.width}})()""")
        self.ok(d['m'] != antes and d['p'] == str(d['m']).lower() and (d['v'] == 0) == d['m'], 'mudo rápido em %s' % onde, str(d))
        self.ok(d['h'] >= 36 and d['w'] >= 40 and bool(d['l']), 'mudo com nome e tamanho em %s' % onde, str(d))


def abrir_mesa(c):
    c.nav('mesa')
    c.espera("viewKey()==='hub:table'&&document.querySelector('#mesaBar #ajMesaT')&&M6.live", 'abrir a Mesa')
    c.quadros(120)


def rolagens_em_ordem(c):
    """campaign_rolls é uma fila: cada linha tem de chegar, na ordem"""
    r = c.js("""new Promise(res=>{const seen=[];const o=window.tulpaOnCombatRow;window.tulpaOnCombatRow=function(row){if(String(row.id).startsWith('fila-'))seen.push(row.id);return o&&o.apply(this,arguments)};
      for(let i=0;i<12;i++){const row={id:'fila-'+i,campaign_id:__fake.cid,character_id:'ch-1',character_name:'Helena',skill:'Teste',dice:[i+1],bonus:0,total:i+1,created_at:new Date(Date.now()+i).toISOString(),detail:{cmb:'rollx',quiet:true,sides:20}};__fake.db.campaign_rolls.push(row);__fake.emit('campaign_rolls','INSERT',row)}
      setTimeout(()=>{window.tulpaOnCombatRow=o;res({seen,hist:document.querySelectorAll('#rollHistoryList .roll-hist-item').length})},250)})""")
    c.ok(r['seen'] == ['fila-%d' % i for i in range(12)], 'fila de rolagens completa e em ordem', str(r))
    c.ok(r['hist'] >= 12, 'histórico redesenhado depois da rajada', str(r))


def rajada_fichas(c):
    r = c.js("""new Promise(res=>{const q0=__fake.stats.byTable['characters:select']||0;const db=__fake.db;
      for(let i=0;i<20;i++){const s=db.character_sheets[1];s.sheet_data=Object.assign({},s.sheet_data,{vital:i%9+1});s.updated_by='u-outro';__fake.emit('character_sheets','UPDATE',s)}
      setTimeout(()=>res({leituras:(__fake.stats.byTable['characters:select']||0)-q0,vital:charById('ch-2').data.vital,esperado:19%9+1}),700)})""")
    c.ok(r['vital'] == r['esperado'], 'rajada de fichas termina no valor certo', str(r))
    c.ok(1 <= r['leituras'] <= 4, 'rajada de 20 avisos vira poucas leituras', str(r))


def desktop(br, url):
    # -------- Mestre
    c = Cena(br, url, 'master', 1440, 900, False)
    abrir_mesa(c)
    c.rail('mesa', ['#mesaBar', '#mesaWrap'])
    c.parado('mesa')
    c.ajuda('mapa', 'Mesa'); c.fechar_ajuda()
    c.ajuda('mesa', 'Mesa'); c.fechar_ajuda()
    c.js("renderTable()"); c.quadros(20)
    c.espera("document.querySelectorAll('#ajMesaT').length===1&&document.querySelectorAll('#mapStage>.aj-btn').length===1", '"?" de volta na Mesa', 3)
    c.ok(c.js("document.querySelectorAll('#ajMesaT').length===1&&document.querySelectorAll('#mapStage>.aj-btn').length===1"), '"?" sobrevive (sem duplicar) ao redesenho da Mesa')
    rolagens_em_ordem(c)
    rajada_fichas(c)
    c.tela('mesa', True)
    c.nav('fichas'); c.espera("viewKey()==='hub:chars'", 'lista de fichas')
    c.rail('fichas', ['#campaignHub'])
    c.ajuda('personagens', 'Fichas'); c.fechar_ajuda()
    c.js("loadCharacter('ch-1')"); c.espera("viewKey().startsWith('sheet')&&document.querySelector('#sheetHead60 .aj-btn')", 'abrir ficha')
    c.rail('ficha', ['.topbar', '#sheetHead60', '.side', '.main'])
    c.parado('ficha')
    c.ajuda('ficha', 'ficha'); c.fechar_ajuda()
    c.js("document.querySelector('.side [data-tab=inventory]').click()"); c.ajuda('f-inventory', 'aba Inventário'); c.fechar_ajuda()
    c.js("render()"); c.quadros(20)
    c.espera("document.querySelector('#tab-inventory .aj-btn[data-aj=f-inventory]')", '"?" de volta na ficha', 3)
    c.ok(c.js("document.querySelectorAll('#tab-inventory .aj-btn[data-aj=f-inventory]').length===1"), '"?" sobrevive ao redesenho da ficha')
    c.ok(not c.pg.errors, 'sem erros de console', ' | '.join(c.pg.errors[:5]))
    c.pg.br.call('Target.closeTarget', {'targetId': c.pg.tid})


def desktop_docs(br, url):
    c = Cena(br, url, 'master', 1440, 900, False)
    c.js("loadCharacter('ch-1')"); c.espera("viewKey().startsWith('sheet')&&document.querySelector('#sheetHead60 .aj-btn')", 'abrir ficha')
    # barra fixa não fecha ao navegar nem ao clicar fora
    c.js("(()=>{const r=document.getElementById('appRail60');if(!r.classList.contains('open'))r.querySelector('.rl-brand').click();document.querySelector('.main').click()})()")
    c.nav('manual'); c.espera("document.body.classList.contains('doc-open')&&document.querySelector('#man31 .aj-btn')", 'abrir Manual')
    c.ok(c.js("document.getElementById('appRail60').classList.contains('open')&&localStorage.getItem('t60b.rail')==='1'"), 'barra fixa continua aberta e lembrada')
    c.rail('manual', ['#man31'])
    c.parado('manual')
    c.ajuda('manual', 'Manual'); c.tela('manual-ajuda', True); c.fechar_ajuda()
    c.ok(c.js("document.body.classList.contains('doc-open')"), 'Esc na ajuda não fecha o Manual')
    c.nav('bancada'); c.espera("document.querySelector('#bn60r:not(.hide) .aj-btn[data-aj=escopo]')", 'abrir Bancada')
    c.rail('bancada', ['#bn60r'])
    c.ajuda('escopo', 'Bancada')
    c.ok(c.js("/Caderno Pessoal/.test(document.getElementById('ajPopB').innerText)&&/compartilhada com todos/i.test(document.getElementById('ajPopB').innerText)"), 'ajuda explica Bancada geral x pessoal')
    c.tela('bancada-ajuda', True); c.fechar_ajuda()
    for v in ('bancadas', 'guia'):
        c.js("T3.bancada.setView('%s')" % v); c.quadros(120); c.rail(v, ['#bn60r']); c.ajuda('bancada', v); c.fechar_ajuda()
    c.nav('sistema'); c.espera("document.querySelector('#sys29:not(.hide) .aj-btn')", 'abrir Alterações')
    c.rail('sistema', ['#sys29'])
    c.ajuda('alteracoes', 'Alterações'); c.fechar_ajuda()
    c.ok(not c.pg.errors, 'sem erros de console', ' | '.join(c.pg.errors[:5]))
    c.pg.br.call('Target.closeTarget', {'targetId': c.pg.tid})


def intervalo_mestre(br, url):
    c = Cena(br, url, 'master', 1440, 900, False)
    c.js("document.querySelector('#appRail60 .rl-brand').click()")
    abrir_mesa(c)
    c.js("togglePause6(true)"); c.espera("document.querySelector('#mesaCenter>#mesaPause.show')", 'tela do Intervalo na Mesa')
    c.quadros(180)
    d = c.js("""(()=>{const o=document.getElementById('mesaPause'),r=o.getBoundingClientRect(),dk=document.getElementById('mesaDock').getBoundingClientRect(),rl=document.getElementById('appRail60').getBoundingClientRect();
      const h=(x,y)=>document.elementFromPoint(x,y);return {l:r.left,r:r.right,dl:dk.left,rr:rl.right,chat:!!h(dk.left+dk.width/2,dk.top+dk.height/2)?.closest('#mesaDock'),res:!!document.getElementById('pauseResume').getClientRects().length,
      arc:!!document.getElementById('mgOpenBtn'),inert:!!document.getElementById('mapStage').inert,dock:getComputedStyle(document.getElementById('ivDock')).display}})()""")
    c.ok(d['l'] >= d['rr'] and d['r'] <= d['dl'] + 1 and d['chat'], 'Intervalo cobre só a área tática (menu e chat livres)', str(d))
    c.ok(d['res'] and not d['inert'] and d['arc'] and d['dock'] == 'none', 'Mestre: retomar, Arcade e mapa não travado', str(d))
    c.mute('tela do Intervalo'); c.mute('tela do Intervalo')
    c.tela('intervalo-mestre', True)
    c.js("document.getElementById('pauseMin').click()"); c.quadros(100)
    c.ok(c.js("!document.getElementById('mesaPause').getClientRects().length&&getComputedStyle(document.getElementById('ivDock')).display!=='none'&&canMove7(M6.state.tokens[0])"), 'Mestre usa a Mesa durante o Intervalo')
    c.js("loadCharacter('ch-1')"); c.quadros(120)
    c.mute('menu lateral'); c.mute('menu lateral')
    c.tela('intervalo-ficha', False)
    c.js("document.querySelector('#ivDock .iv-resume').click()"); c.espera("!M6.state.pause.on&&!document.body.classList.contains('iv-on')", 'Mestre encerra pelo menu')
    c.ok(not c.pg.errors, 'sem erros de console', ' | '.join(c.pg.errors[:5]))
    c.pg.br.call('Target.closeTarget', {'targetId': c.pg.tid})



def extras(br, url):
    """sintaxe de todos os arquivos e a barra lateral em tela média (gaveta)"""
    EXTRA['n'] = sintaxe(br)
    m = Cena(br, url, 'player', 1000, 800, False)
    m.nav('manual'); m.espera("document.body.classList.contains('doc-open')", 'Manual em 1000px')
    m.js("document.querySelector('#appRail60 .rl-brand').click()")
    m.espera("Math.abs(document.getElementById('appRail60').getBoundingClientRect().right-228)<=1", 'gaveta aberta', 6)
    m.quadros()
    d = m.js("""(()=>{const h=(x,y)=>document.elementFromPoint(x,y);const M=document.getElementById('man31');return {rail:!!h(150,300)?.closest('#appRail60'),fundo:h(700,300)?.id,man:Math.round(M.getBoundingClientRect().left),cls:M.className,larg:Math.round(M.getBoundingClientRect().width),body:document.body.className,left:getComputedStyle(M).left,anim:M.getAnimations({subtree:false}).map(a=>a.animationName)}})()""")
    m.ok(d['rail'] and d['fundo'] == 'appRailBg60' and d['man'] == 76, 'gaveta por cima do Manual, sem empurrar', str(d))
    m.tela('gaveta', True)
    m.pg.click(700, 300)
    m.espera("!document.getElementById('appRail60').classList.contains('open')", 'gaveta fechada', 3)
    m.quadros()
    m.ok(m.js("!document.getElementById('appRail60').classList.contains('open')&&document.getElementById('appRailBg60').hidden&&document.body.classList.contains('doc-open')"), 'toque no fundo fecha só a gaveta')
    m.ok(not m.pg.errors, 'sem erros de console', ' | '.join(m.pg.errors[:5]))
    m.pg.br.call('Target.closeTarget', {'targetId': m.pg.tid})
    intervalo_mestre(br, url)



def jogador_pc(br, url):
    jogador(br, url, 1440, 900, False)


def jogador_celular(br, url):
    jogador(br, url, 390, 844, True)


def jogador(br, url, w, h, mob):
    c = Cena(br, url, 'player', w, h, mob)
    abrir_mesa(c)
    c.ok(c.js("!document.querySelector('.aj-btn[data-aj=alteracoes]')"), 'jogador não tem Alterações')
    c.ajuda('mapa', 'Mesa (jogador)')
    c.ok(c.js("/só o token do seu personagem/.test(document.getElementById('ajPopB').innerText)"), 'texto do mapa muda para o jogador')
    c.fechar_ajuda()
    c.tela('mesa', True)
    c.ok(c.js("canMove7(M6.state.tokens[0])"), 'antes do Intervalo o jogador move o próprio token')
    up0 = c.js("(__fake.stats.byTable['campaign_store:upsert']||0)")
    c.emitir_estado("{pause:{on:true,since:Date.now()-65000}}")
    c.espera("document.querySelector('#mesaCenter>#mesaPause.show')&&document.body.classList.contains('iv-lock')", 'Intervalo chega ao jogador')
    c.quadros(150)
    d = c.js("""(()=>{const I=i=>!!document.querySelector(i)?.closest('[inert]');const t=M6.state.tokens[0];return {mapa:I('#mapStage'),comb:I('#mesaDock [data-pane=combate]'),rol:I('#mesaDock [data-pane=rolagens]'),cards:I('#tableCharacters'),
      chat:I('#mesaDock [data-pane=chat]'),barra:I('#mesaBar'),mover:canMove7(t),res:!!document.getElementById('pauseResume').getClientRects().length,min:!!document.getElementById('pauseMin').getClientRects().length,arc:!!document.getElementById('mgOpenBtn'),pet:!!document.getElementById('ptOpenBtn')}})()""")
    c.ok(d['mapa'] and d['comb'] and d['rol'] and d['cards'] and not d['mover'], 'jogador: mapa e controles táticos travados', str(d))
    c.ok(not d['chat'] and not d['barra'] and not d['res'] and not d['min'], 'jogador: chat e barra livres, sem encerrar/minimizar', str(d))
    c.ok(d['arc'] and not d['pet'], 'a Vila segue na tela do Intervalo, sem atalho solto do Perseus', str(d))
    c.js("document.querySelector('#mesaDock [data-dock=chat]').click()"); c.quadros(80)
    c.ok(c.js("(()=>{const t=document.getElementById('chatText');if(!t)return false;t.focus();return document.activeElement===t})()"), 'chat aceita digitação no Intervalo')
    c.js("document.activeElement.blur()")
    c.mute('tela do Intervalo'); c.mute('tela do Intervalo')
    c.tela('intervalo-mesa', True)
    # ficha editável
    c.js("loadCharacter('ch-1')"); c.espera("viewKey().startsWith('sheet')", 'ficha durante o Intervalo')
    c.quadros(150)
    d = c.js("""(()=>{document.getElementById('ovMais').open=true;const i=document.getElementById('charName');i.scrollIntoView({block:'center'});const r=i.getBoundingClientRect(),e=document.elementFromPoint(r.left+20,r.top+r.height/2);i.focus();i.value='Helena Intervalo';i.dispatchEvent(new Event('input',{bubbles:true}));
      return {livre:e===i,foco:document.activeElement===i,nome:data.name,aviso:!!document.getElementById('ivDock').getClientRects().length,tela:!!document.getElementById('mesaPause').getClientRects().length}})()""")
    c.ok(d['livre'] and d['foco'] and d['nome'] == 'Helena Intervalo' and d['aviso'] and not d['tela'], 'ficha liberada e editável no Intervalo', str(d))
    c.js("scrollTo(0,0)")
    c.mute('aviso do Intervalo')
    c.ok(c.js("(__fake.stats.byTable['campaign_store:upsert']||0)") == up0, 'mudo é local: jogador não grava nada na mesa')
    c.tela('intervalo-ficha', True)
    c.nav('manual'); c.espera("document.body.classList.contains('doc-open')", 'Manual no Intervalo'); c.quadros(120)
    d = c.js("""(()=>{const m=document.getElementById('man31').getBoundingClientRect(),i=document.getElementById('ivDock').getBoundingClientRect();return {livre:!!document.elementFromPoint(m.left+m.width/2,m.top+m.height/2)?.closest('#man31'),aviso:i.height>0,sobre:!(i.top>=m.bottom-1||i.right<=m.left+1)}})()""")
    c.ok(d['livre'] and d['aviso'] and not d['sobre'], 'Manual livre e aviso sem cobrir o conteúdo', str(d))
    c.tela('intervalo-manual', mob)
    c.nav('bancada'); c.espera("document.querySelector('#bn60r:not(.hide) .bn-top')", 'Bancada no Intervalo'); c.quadros(100)
    c.ajuda('escopo', 'Bancada (jogador)'); c.tela('bancada-ajuda', mob); c.fechar_ajuda()
    c.js("T3.bancada.close()")
    # Arcade
    c.js("T3.mgOpen()"); c.espera("MG.open&&document.querySelector('#mgRoot .mg-main')&&document.getElementById('ivMgMute')", 'Arcade no Intervalo com mudo', 8)
    c.quadros(120); c.mute('Arcade'); c.tela('intervalo-arcade', False)
    c.js("T3.mgClose();T3.petOpen('room')"); c.espera("MG.open&&MG.view==='pet'", 'Perseus no Intervalo'); c.quadros(150); c.tela('perseus', False)
    c.js("T3.mgClose()")
    # fim do Intervalo
    abrir_mesa(c)
    c.emitir_estado("{pause:{on:false,since:0}}")
    c.espera("!document.body.classList.contains('iv-on')", 'fim do Intervalo'); c.quadros(150)
    c.ok(c.js("!document.querySelector('[data-iv-inert]')&&!document.getElementById('mapStage').inert&&canMove7(M6.state.tokens[0])&&!document.getElementById('mesaPause').getClientRects().length&&!document.getElementById('ivMgMute')"), 'tudo destravado depois do Intervalo')
    c.ok(not c.pg.errors, 'sem erros de console', ' | '.join(c.pg.errors[:5]))
    c.pg.br.call('Target.closeTarget', {'targetId': c.pg.tid})


def celular(br, url):
    c = Cena(br, url, 'master', 390, 844, True)
    abrir_mesa(c); c.tela('mesa', True)
    c.ajuda('mesa', 'Mesa'); c.fechar_ajuda()
    c.js("togglePause6(true)"); c.espera("document.querySelector('#mesaCenter>#mesaPause.show')", 'Intervalo no celular'); c.quadros(150)
    c.ok(c.js("!document.getElementById('mapStage').getClientRects().length&&!!document.getElementById('pauseResume').getClientRects().length"), 'celular: tela do Intervalo no lugar do mapa')
    c.tela('intervalo-mestre', False)
    c.js("document.getElementById('pauseMin').click()"); c.quadros(150)
    c.ok(c.js("!!document.getElementById('mapStage').getClientRects().length&&document.getElementById('mapStage').getBoundingClientRect().height>200"), 'celular: Mestre volta ao mapa')
    c.tela('intervalo-mestre-min', True)
    c.js("togglePause6(false)"); c.quadros(100)
    c.nav('fichas'); c.espera("viewKey()==='hub:chars'", 'fichas'); c.tela('fichas')
    c.js("loadCharacter('ch-1')"); c.espera("viewKey().startsWith('sheet')&&document.querySelector('#sheetHead60 .aj-btn')", 'ficha'); c.tela('ficha')
    c.ajuda('ficha', 'ficha'); c.tela('ficha-ajuda', True)
    # toque fora e segundo toque fecham
    b = c.js("(()=>{const q=document.querySelector('#sheetHead60 .aj-btn').getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2}})()")
    c.pg.tap(b['x'], b['y']); c.quadros(60)
    c.ok(c.js("document.getElementById('ajPop').hidden"), 'segundo toque fecha a ajuda')
    c.nav('manual'); c.espera("document.querySelector('#man31 .aj-btn')", 'Manual'); c.tela('manual'); c.ajuda('manual', 'Manual'); c.fechar_ajuda()
    c.nav('bancada'); c.espera("document.querySelector('#bn60r:not(.hide) .aj-btn[data-aj=escopo]')", 'Bancada'); c.tela('bancada'); c.ajuda('escopo', 'Bancada'); c.fechar_ajuda()
    c.js("T3.bancada.setView('guia')"); c.quadros(120); c.tela('guia')
    c.js("T3.bancada.close()")
    c.js("T3.sysOpen()"); c.espera("document.querySelector('#sys29:not(.hide) .aj-btn')", 'Alterações'); c.tela('sistema'); c.ajuda('alteracoes', 'Alterações'); c.fechar_ajuda()
    c.ok(not c.pg.errors, 'sem erros de console', ' | '.join(c.pg.errors[:5]))
    c.pg.br.call('Target.closeTarget', {'targetId': c.pg.tid})


def main():
    t0 = time.time()
    srv = Server()
    tok = index_confere()

    # navegadores em paralelo (TULPA_NAVEGADORES reduz em máquina fraca, mas demora mais)
    vagas = threading.Semaphore(int(os.environ.get('TULPA_NAVEGADORES', '6')))

    def rodar(fn, nome):
        vagas.acquire()
        br = None
        try:
            br = Browser()
            t1 = time.time()
            fn(br, srv.url)
            if os.environ.get('TULPA_TEMPOS'):
                print('== roteiro %s: %.1fs (total %.1fs)' % (nome, time.time() - t1, time.time() - t0))
        except Exception as e:
            check(False, 'roteiro %s interrompido' % nome, '%s\n%s' % (e, traceback.format_exc(limit=4)))
        finally:
            if br:
                br.close()
            vagas.release()

    roteiros = [(jogador_celular, 'jogador-celular'), (desktop_docs, 'desktop-docs'), (jogador_pc, 'jogador-pc'), (celular, 'celular'), (desktop, 'desktop'), (extras, 'extras')]
    if '--so' in sys.argv:
        roteiros = [r for r in roteiros if r[1] == sys.argv[sys.argv.index('--so') + 1]]
    ts = [threading.Thread(target=rodar, args=r) for r in roteiros]
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    srv.close()
    print('TULPA · validação rápida  (token ?v=%s, repo %s)' % (tok, REPO))
    print('  arquivos js compilados : %d' % EXTRA['n'])
    print('  verificações           : %d' % TOTAL[0])
    print('  falhas                 : %d' % len(FALHAS))
    for f in FALHAS:
        print('   x ' + f)
    print('  tempo                  : %.1f s' % (time.time() - t0))
    print('  capturas               : %s' % SHOTS)
    print('RESULTADO: ' + ('OK' if not FALHAS else 'FALHOU'))
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
