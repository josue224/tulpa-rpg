"""Arcade, Onda 6: salas sem bots, Modo Espectador, botões de toque, inclinação do celular,
trilha sonora própria e a pausa local da música da mesa.

    python tests/onda6.py                 (da raiz do repositório)
    python tests/onda6.py --so jogos|som|ritmo|mesa|bots|espectador|giro|controles
    python tests/onda6.py --capturas      salva as telas em tests/_saida/shots/onda6/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. Entre as duas páginas (Mestre anfitrião e jogadora convidada) o próprio teste
leva as mensagens de tempo real. O som é medido (renderização offline e analisador), não ouvido.
"""
import json, os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda6')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
FALHAS, TOTAL, NOTAS = [], [0], []
JOGOS = ['rhythm', 'fuga', 'julgamento', 'poco', 'trono', 'uno', 'clicker', 'rinha', 'corrida', 'doom', 'vazio', 'abismo',
         'sudoku', 'runner', 'blast', 'santuario', 'volley', 'voo', 'salto', 'coleta', 'eco', 'velha',
         'blackjack', 'stop', 'codenames', 'gartic', 'elemental_duo', 'ice_breaker', 'diner', 'pacman',
         'termo', 'slither', 'agar', 'buckshot', 'dama', 'tank_boom', 'battletabs', 'card_jitsu', 'sinal', 'arena', 'vinteum', 'ritmo', 'frequencia', 'torneio', 'vigilia']
COM_BOTOES = ['rhythm', 'fuga', 'runner', 'vazio', 'corrida', 'doom', 'julgamento', 'rinha', 'abismo', 'volley', 'salto', 'coleta', 'elemental_duo', 'ice_breaker', 'pacman', 'slither', 'agar']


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


def nova(br, url, role='master', w=1440, h=900, mob=False, ls=None):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    abrir_app(pg, url, role, w, h, mob, ls)
    pg.eval("T3.ensureArcadeLoaded()")
    pg.wait("window.GFX60&&T3.ost&&T3.arcSpec&&T3.giro", 20, 'Arcade carregado')
    return pg


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    ruins = [w for w in pg.warnings if any(k in w for k in ('[OST]', '[sala]', '[espectador]', '[giro]', '[T12] jogo', '[GFX60]'))]
    ok(not ruins, '[%s] sem avisos dos jogos ou da Onda 6' % tag, ' | '.join(ruins[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def foto(pg, nome):
    if CAPTURAS:
        pg.frames(3)
        pg.shot(os.path.join(SHOTS, nome + '.png'))


CONTRASTE_JS = r"""(sel=>{
 /* color-mix pode vir como oklab()/color(): o canvas devolve sempre os canais sRGB */
 const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 const sr=c=>{if(/^rgb/.test(c))return c;cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return'rgba('+d[0]+','+d[1]+','+d[2]+','+d[3]/255+')'};
 const rgb=c=>{const m=sr(c).match(/[\d.]+/g)||[0,0,0,0];return{r:+m[0],g:+m[1],b:+m[2],a:m[3]===undefined?1:+m[3]}};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const mix=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
 const fundo=e=>{const pilha=[];for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p),c=rgb(s.backgroundColor);if(s.backgroundImage.includes('gradient'))return null;if(c.a>0){pilha.push(c);if(c.a===1)break}}
   return pilha.reverse().reduce((b,c)=>mix(c,b),{r:18,g:13,b:24,a:1})};
 const ruins=[];let n=0;
 for(const e of document.querySelectorAll(sel)){if(!e.getClientRects().length||![...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()))continue;const b=fundo(e);if(!b)continue;n++;
   const t=mix(rgb(getComputedStyle(e).color),b),a=lum(t),z=lum(b),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(r<4.5)ruins.push([e.textContent.trim().slice(0,30),+r.toFixed(2)])}
 return{n,ruins}})"""


def contraste(pg, sel, tag):
    r = pg.eval('%s(%s)' % (CONTRASTE_JS, json.dumps(sel)))
    ok(r['n'] > 0 and not r['ruins'], '[%s] contraste de 4,5:1 ou mais' % tag, r)


def estouro(pg, tag):
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], '[%s] sem estouro horizontal' % tag, ov)


def abrir_jogo(pg, g, opt=None):
    """abre uma partida solo (ou contra o Perseus) e pula a contagem regressiva"""
    pg.eval("(()=>{if(!MG.open)T3.mgOpen();mgLeaveRoom();mgIdle();mgCreate(%s,false)})()" % json.dumps(g))
    if pg.eval("MG.view==='setup'"):
        if opt:
            pg.eval("Object.assign(MG.room.opt,%s)" % json.dumps(opt))
        pg.eval("document.getElementById('s38Go').click()")
    pg.wait("MG.view==='game'&&MG.g&&MG.room.g===%s" % json.dumps(g), 8, 'partida de ' + g)
    pg.eval("MG.C.t0=Date.now()-1")
    pg.frames(4)


# ------------------------------------------------------------------ todos os jogos
def jogos(br, url):
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        pg = nova(br, url, 'master', w, h, mob)
        ids = pg.eval("T3.ost&&Object.keys(GAMES12).filter(k=>GAMES12[k].status!=='soon')")
        ok(sorted(ids) == sorted(JOGOS), '[jogos %d] são os %d jogos' % (w, len(JOGOS)), ids)
        for g in JOGOS:
            tag = 'jogos %d %s' % (w, g)
            antes = len(pg.errors)
            try:
                abrir_jogo(pg, g)
                pg.pause(250)
                pg.eval("(()=>{const k=['Space','ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyD','KeyW','KeyJ','Digit1'];k.forEach(c=>{MG.g.key?.(c,true);MG.g.key?.(c,false)});const r=[MG.W/2,MG.H/2];MG.g.ptr?.('down',...r,{pointerId:1,pointerType:'mouse'});MG.g.ptr?.('up',...r,{pointerId:1,pointerType:'mouse'})})()")
                pg.pause(450)
                if g not in ('rhythm', 'fuga', 'ritmo', 'vigilia'):
                    # com a máquina carregada a troca de tema pode demorar um pouco
                    try:
                        pg.wait("T3.ost.state().id===%s" % json.dumps(g), 4)
                    except Exception:
                        pass
                st = pg.eval("T3.ost.state()")
                if g in ('rhythm', 'fuga', 'ritmo', 'vigilia'):
                    ok(st['id'] is None, '[%s] toca a própria música (sem tema por cima)' % tag, st)
                else:
                    # nos jogos de arena um bot pode encerrar a partida logo no começo: aí vale o tema do salão
                    acabou = st['id'] == 'hub' and pg.eval("!!MG.over")
                    ok(st['id'] == g or acabou, '[%s] toca o próprio tema' % tag, st)
                ok(pg.eval("!document.getElementById('spec60')"), '[%s] solo não abre o Modo Espectador' % tag)
                if mob:
                    estouro(pg, tag)
                foto(pg, 'jogo-%d-%s' % (w, g))
                pg.eval("MG.C.finish({title:'Fim do teste',rows:[{u:MG.C.me,n:'Teste',c:0,s:1,w:true}]})")
                espera(pg, "MG.over&&!document.getElementById('mgOver').hidden&&T3.ost.state().id==='hub'", '[%s] encerra com resultado e volta o tema da vitrine' % tag)
                pg.eval("mgLeaveRoom();mgIdle()")
            except Falha as e:
                ok(False, '[%s] abre e encerra' % tag, e)
            ok(len(pg.errors) == antes, '[%s] sem erro de console' % tag, pg.errors[antes:antes + 3])
        pg.eval("mgClose()")
        espera(pg, "T3.ost.state().id===null&&!T3.ost.state().timer", '[jogos %d] fechar o Arcade para a trilha e o agendador' % w)
        fecha(br, pg, 'jogos %d' % w)


# ------------------------------------------------------------------ trilha
MEDIR_JS = r"""
/* dois renders: "cru" (só o tema, no ganho máximo 1,25) e a saída real (compressor, volume máximo e limitador) */
window.__medir=async(fn,seg)=>{
  const um=async real=>{const c=new OfflineAudioContext(1,Math.ceil(22050*seg),22050);let dest;
    if(real)dest=T3.ost.chain(c,c.destination,1.25).input;else{dest=c.createGain();dest.gain.value=1.25;dest.connect(c.destination)}
    fn(c,dest);const b=await c.startRendering(),d=b.getChannelData(0);
    let pico=0,soma=0,ativos=0,fora=0;const jan=2205;
    for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pico)pico=a;if(a>.99)fora++;soma+=d[i]*d[i]}
    for(let i=0;i+jan<=d.length;i+=jan){let s=0;for(let k=0;k<jan;k++)s+=d[i+k]*d[i+k];if(Math.sqrt(s/jan)>.004)ativos++}
    return{pico,rms:Math.sqrt(soma/d.length),ativos:ativos/Math.floor(d.length/jan),fora}};
  const cru=await um(false),s=await um(true);
  return{pico:s.pico,rms:s.rms,ativos:s.ativos,fora:s.fora,cru:cru.pico};
};1
"""


def som(br, url):
    pg = nova(br, url)
    pg.eval(MEDIR_JS)
    th = pg.eval("T3.ost.themes")
    ok(all(g in th for g in JOGOS) and 'hub' in th, '[som] há tema para os %d jogos e a vitrine' % len(JOGOS), [g for g in JOGOS if g not in th])
    chave = lambda t: (t['bpm'], t['raiz'], t['modo'], t['baixo'][0], t['acomp'][0], t['sino'])
    ok(len({chave(t) for t in th.values()}) == len(th), '[som] andamento, tom e instrumentos não se repetem')
    ok(len({tuple(t['a'] + t['b']) for t in th.values()}) == len(th), '[som] cada tema tem a própria melodia')
    bad = [(k, l) for k, t in th.items() for l in t['a'] + t['b'] if len(l) != 8] + \
          [(k, p) for k, t in th.items() for p in [t['baixo'][1], t['acomp'][1]] + list(t['bat'].values()) + list(t.get('bat2', {}).values()) if len(p) != 16]
    ok(not bad, '[som] padrões com o tamanho certo (8 colcheias, 16 semicolcheias)', bad)
    res = {}
    for k, t in th.items():
        seg = 60.0 / t['bpm'] * 4 * 2   # 2 compassos da parte A (passo 0) e 2 da parte B (passo 128)
        partes = [pg.eval("__medir((c,g)=>T3.ost.schedule(c,g,%s,%f,%d),%f)" % (json.dumps(k), seg, ini, seg + .4), 60) for ini in (0, 128)]
        r = {c: (max if c in ('pico', 'cru', 'fora') else min)(p[c] for p in partes) for c in ('pico', 'rms', 'ativos', 'fora', 'cru')}
        res[k] = r
        ok(r['rms'] > .006 and r['ativos'] > (.35 if k in ('eco', 'sudoku') else .8), '[som] %s tem som do começo ao fim' % k, r)
        ok(r['pico'] <= .96 and r['fora'] == 0 and r['cru'] < 1.5, '[som] %s sem clipar no volume máximo' % k, r)
    NOTAS.append('picos dos temas no volume máximo (saída / sem compressor): ' + ', '.join('%s %.2f/%.2f' % (k, v['pico'], v['cru']) for k, v in res.items()))
    # Rhythm: 15 faixas (trecho no começo do clímax); Fuga: 6 fases
    pior = [0, 0]
    for w in range(5):
        for t in range(3):
            r = pg.eval("""__medir((c,g)=>T3.ost.scheduleStage(c,g,b=>{const T=rhTrack38(%d,%d),tm=tempo38(T,16,1),ns=chart38(T,16,3,tm),k0=tm.b2*16,z=tm.at(k0/4);
              for(let k=k0;k<64*4;k++){const t=.02+tm.at(k/4)-z;if(t>6)break;b.rhythm(T,tm,k,t,tm.spbAt(Math.floor(k/16)))}
              ns.forEach(n=>{const t=.02+n.t-z;if(n.k!=='x'&&t>=0&&t<6)b.note(T,n,t,n.len||tm.spbAt(0)*.42,n.owner===1)});return 1}),6.4)""" % (w, t), 60)
            pior[0] = max(pior[0], r['cru'])
            ok(r['rms'] > .02 and r['ativos'] > .85 and r['pico'] <= .96 and r['fora'] == 0 and r['cru'] < 1.5, '[som] Rhythm %d-%d com banda cheia e sem clipar' % (w, t), r)
    for si in range(6):
        r = pg.eval("""__medir((c,g)=>T3.ost.scheduleStage(c,g,b=>{const s=FU38[%d],spb=60/s.bpm;
          for(let k=0;k*spb/4<6;k++)b.fuga(%d,s,k+128,.02+k*spb/4,spb,{ship:k>24,fast:k>40});return 1}),6.4)""" % (si, si), 60)
        pior[1] = max(pior[1], r['cru'])
        ok(r['rms'] > .02 and r['ativos'] > .85 and r['pico'] <= .96 and r['fora'] == 0 and r['cru'] < 1.5, '[som] Fuga fase %d com banda cheia e sem clipar' % (si + 1), r)
    NOTAS.append('maior pico sem compressor: Rhythm %.2f · Fuga %.2f (na saída, até 0,95)' % tuple(pior))
    # agendamento ao vivo: instantes = início + passo x duração
    pg.eval("T3.mgOpen();T3.ost.trace(true);T3.ost.stop(0);T3.ost.sync()")
    espera(pg, "A5.ctx&&A5.ctx.state==='running'&&T3.ost.state().id==='hub'&&A5.ctx.currentTime>0", '[som] o contexto de áudio roda')
    pg.pause(2500)
    r = pg.eval("""(()=>{const s=T3.ost.state(),th=T3.ost.themes[s.id],d=60/th.bpm/4,l=T3.ost.traced().filter(x=>x[0]===s.id);
      let m=0,gap=0;l.forEach((x,i)=>{m=Math.max(m,Math.abs(x[2]-(s.start+x[1]*d)));if(i&&x[1]!==l[i-1][1]+1)gap++});return{n:l.length,m,gap}})()""")
    ok(r['n'] > 12 and r['m'] < 1e-6 and r['gap'] == 0, '[som] passos no relógio do áudio, sem deriva nem buracos', r)
    nos = pg.eval("""(async()=>{const o=BaseAudioContext.prototype.createOscillator,b=BaseAudioContext.prototype.createBufferSource;let n=0;
      BaseAudioContext.prototype.createOscillator=function(){n++;return o.call(this)};BaseAudioContext.prototype.createBufferSource=function(){n++;return b.call(this)};
      T3.ost.play('corrida');await new Promise(r=>setTimeout(r,3000));BaseAudioContext.prototype.createOscillator=o;BaseAudioContext.prototype.createBufferSource=b;return n/3})()""")
    ok(0 < nos < 130, '[som] leve: poucas fontes por segundo no tema mais denso', nos)
    NOTAS.append('fontes de áudio por segundo no tema Corrida: %.0f' % nos)
    # botão e painel
    pg.eval("T3.ost.sync();document.getElementById('mgOst').click()")
    ok(pg.eval("!!document.getElementById('ostPop')&&document.getElementById('mgOst').getAttribute('aria-expanded')==='true'&&document.activeElement.id==='ostOn'"), '[som] painel abre com foco no interruptor')
    foto(pg, 'som-painel')
    pg.eval("document.getElementById('ostOn').click()")
    espera(pg, "T3.ost.state().id===null&&!T3.ost.prefs().on&&JSON.parse(localStorage.tulpa_arc_som).on===false", '[som] desligar a trilha fica salvo')
    pg.eval("document.getElementById('ostOn').click()")
    espera(pg, "T3.ost.state().id==='hub'", '[som] religar volta a tocar')
    pg.eval("(()=>{const r=document.getElementById('ostVol');r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}))})()")
    ok(abs(pg.eval("T3.ost.level()") - 1.45 * .4 * pg.eval("musicVol6()/100*vol5()")) < 1e-6, '[som] volume próprio multiplica o volume de música')
    pg.key('Escape', 'Escape', 27)
    ok(pg.eval("!document.getElementById('ostPop')&&MG.open&&MG.view==='hub'"), '[som] Esc fecha só o painel')
    pg.eval("muteMusic6(true)")
    espera(pg, "T3.ost.level()===0&&document.getElementById('mgOst').getAttribute('aria-label').includes('silenciada')", '[som] o mudo da música cala a trilha')
    pg.eval("document.getElementById('mgOst').click()")
    ok(pg.eval("document.getElementById('ostUnmute').getClientRects().length>0"), '[som] o painel oferece tirar do mudo')
    pg.eval("document.getElementById('ostUnmute').click()")
    ok(pg.eval("!musicMuted6()&&T3.ost.level()>0"), '[som] tirar do mudo volta o som')
    ok(pg.eval("document.getElementById('ostUnmute').getClientRects().length===0"), '[som] sem mudo, o botão some')
    pg.eval("prefs.sound='off';T3.ost.sync()")
    ok(pg.eval("T3.ost.level()===0"), '[som] sons do site desligados calam a trilha')
    pg.eval("prefs.sound='on';T3.ost.sync()")
    # aba muda: nada é agendado
    pg.eval("window.__muda=window.tulpaAbaMuda;window.tulpaAbaMuda=()=>true;T3.ost.trace(true)")
    pg.pause(700)
    ok(pg.eval("T3.ost.traced().length===0"), '[som] aba muda não agenda notas')
    pg.eval("window.tulpaAbaMuda=window.__muda")
    # teclado: Espaço aciona o botão do painel durante a partida, sem ir para o jogo
    abrir_jogo(pg, 'runner')
    pg.eval("window.__k=0;const k=MG.g.key;MG.g.key=(c,d)=>{if(d)__k++;return k(c,d)};if(!document.getElementById('ostPop'))document.getElementById('mgOst').click();document.getElementById('ostOn').focus()")
    pg.key(' ', 'Space', 32, text=' ')
    espera(pg, "!T3.ost.prefs().on&&window.__k===0", '[som] Espaço no painel liga e desliga sem mexer no jogo', 3)
    pg.key(' ', 'Space', 32, text=' ')
    espera(pg, "T3.ost.prefs().on", '[som] e religa', 3)
    pg.key('Escape', 'Escape', 27)
    r = pg.eval("[!!document.getElementById('ostPop'),MG.view,MG.open,document.activeElement&&document.activeElement.id]")
    ok(r[:3] == [False, 'game', True], '[som] Esc na partida fecha o painel sem sair do jogo', r)
    # eco abaixa durante a sequência
    abrir_jogo(pg, 'eco', {'m': 'inf'})
    espera(pg, "['show','spin','input'].includes(MG.g.st().ph)", '[som] Eco começa a sequência')
    ok(pg.eval("T3.ost.wanted().gain<=.35"), '[som] Eco baixa a trilha para as notas da sequência aparecerem')
    pg.eval("mgClose()")
    fecha(br, pg, 'som')
    # painel no celular
    pg = nova(br, url, 'player', 390, 844, True)
    pg.eval("T3.mgOpen()")
    pg.wait("document.getElementById('mgOst')", 5)
    pg.eval("document.getElementById('mgOst').click()")
    r = pg.eval("(()=>{const p=document.getElementById('ostPop').getBoundingClientRect();return[p.left,p.right,[...document.querySelectorAll('#ostPop button:not([hidden]),#ostPop input,#mgRoot .mg-top button:not([hidden])')].filter(e=>e.getBoundingClientRect().height<37.5).map(e=>e.id||e.className)]})()")
    ok(r[0] >= 0 and r[1] <= 390 and not r[2], '[som] painel cabe em 390 px com alvos de toque', r)
    estouro(pg, 'som 390')
    contraste(pg, '#ostPop *', 'som painel')
    foto(pg, 'som-390')
    fecha(br, pg, 'som 390')


# ------------------------------------------------------------------ Rhythm e Fuga: sincronia
def ritmo(br, url):
    pg = nova(br, url)
    pg.eval("window.__rhBars=12")
    abrir_jogo(pg, 'rhythm', {'mode': 'one', 'wk': '0', 'tr': '2'})
    pg.eval("T3.ost.trace(true)")
    espera(pg, "MG.g.st().S.ac&&T3.ost.traced().filter(x=>x[0]==='rhythm').length>80", '[ritmo] a banda toca na partida', 20)
    r = pg.eval("""(()=>{const s=MG.g.st(),l=T3.ost.traced().filter(x=>x[0]==='rhythm');let m=0,gap=0;
      l.forEach((x,i)=>{m=Math.max(m,Math.abs(x[2]-(s.S.start+s.tm.at(x[1]/4))));if(i&&x[1]!==l[i-1][1]+1)gap++});
      return{n:l.length,m,gap,notas:s.notes.filter(n=>n.played).length,bpm:s.bpm}})()""")
    ok(r['m'] < 1e-6 and r['gap'] == 0 and r['notas'] > 0, '[ritmo] banda e notas no mesmo mapa de tempo', r)
    NOTAS.append('Rhythm: %d passos agendados, desvio máximo %.2e s em relação ao mapa das notas, %d falhas de sequência' % (r['n'], r['m'], r['gap']))
    # as notas continuam seguindo o relógio do áudio e as janelas não mudaram
    j = pg.eval("""(async()=>{const s=MG.g.st();for(let i=0;i<200;i++){const t=s.S.ac.currentTime-s.S.start;const n=s.notes.find(n=>n.owner===s.ME&&!n.j&&n.k!=='x'&&n.t>t+.15);
      if(n){await new Promise(r=>{const f=()=>{if(s.S.ac.currentTime-s.S.start>=n.t-.012)r();else setTimeout(f,3)};f()});MG.g.key(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'][n.lane],true);MG.g.key(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'][n.lane],false);return n.j}
      await new Promise(r=>setTimeout(r,50))}return null})()""", 30)
    ok(j in ('PERFEITO', 'ÓTIMO'), '[ritmo] apertar na hora da nota continua valendo acerto', j)
    pg.eval("MG.g.st().S.end||MG.C.finish({title:'Fim',rows:[{u:MG.C.me,n:'T',c:0,s:1,w:true}]})")
    pg.eval("mgLeaveRoom();mgIdle()")
    # Fuga
    abrir_jogo(pg, 'fuga', {'st': '0', 'm': 'fase'})
    pg.eval("T3.ost.trace(true)")
    espera(pg, "T3.ost.traced().filter(x=>x[0]==='fuga').length>20", '[ritmo] a Fuga toca a música da fase', 12)
    r = pg.eval("""(()=>{const l=T3.ost.traced().filter(x=>x[0]==='fuga'),spb=60/FU38[0].bpm;let m=0,reinicios=0;
      for(let i=1;i<l.length;i++){if(l[i][1]===l[i-1][1]+1)m=Math.max(m,Math.abs(l[i][2]-l[i-1][2]-spb/4));else reinicios++}return{n:l.length,m,reinicios}})()""")
    ok(r['m'] < 1e-6, '[ritmo] Fuga: passos no andamento da fase', r)
    pg.eval("mgClose()")
    fecha(br, pg, 'ritmo')


# ------------------------------------------------------------------ música da mesa
def mesa(br, url):
    pg = nova(br, url)
    pg.eval("""(()=>{actx();window.__an=A5.ctx.createAnalyser();__an.fftSize=2048;A5.out.connect(__an);
      window.__rms=async()=>{let m=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,90));const d=new Float32Array(2048);__an.getFloatTimeDomainData(d);m=Math.max(m,Math.sqrt(d.reduce((a,v)=>a+v*v,0)/d.length))}return m}})()""")
    pg.eval("playAmbient6('sanct')||playAmbient6(T3.ambient.list[0][0])")
    pg.pause(2500)
    antes = pg.eval("__rms()")
    estado = pg.eval("JSON.stringify([M6.state.music&&M6.state.music.amb,prefs.musicVol,!!prefs.musicMuted])")
    ok(antes > .001, '[mesa] o ambiente da mesa soa antes do Arcade', antes)
    pg.eval("T3.ost.set({on:false});T3.mgOpen()")
    espera(pg, "T3.musicOut.held()", '[mesa] abrir o Arcade segura a música da mesa')
    pg.pause(1800)
    dentro = pg.eval("__rms()")
    ok(dentro < antes * .08, '[mesa] dentro do Arcade a música da mesa fica em silêncio', (antes, dentro))
    ok(pg.eval("JSON.stringify([M6.state.music&&M6.state.music.amb,prefs.musicVol,!!prefs.musicMuted])") == estado, '[mesa] nada muda na mesa nem no mudo do aparelho')
    ok(pg.eval("musicVol6()>0"), '[mesa] o volume do aparelho continua o mesmo')
    pg.eval("mgClose()")
    espera(pg, "!T3.musicOut.held()", '[mesa] sair solta a música')
    pg.pause(1500)
    depois = pg.eval("__rms()")
    ok(depois > antes * .25, '[mesa] a música volta depois de sair', (antes, depois))
    # fechamento forçado: a call começa
    pg.eval("T3.mgOpen()")
    espera(pg, "T3.musicOut.held()", '[mesa] segura de novo')
    pg.eval("setState6({call:{on:true,id:'c1',whisper:null}})")
    espera(pg, "!MG.open&&!T3.musicOut.held()&&T3.ost.state().id===null", '[mesa] a call fecha o Arcade e a música volta')
    ok(pg.eval("![...document.querySelectorAll('audio')].some(a=>a.dataset.arcHold!==undefined)"), '[mesa] o áudio da call não é tocado')
    pg.eval("setState6({call:{on:false,id:'',whisper:null}})")
    # só áudio transmitido: cala e volta como estava
    pg.eval("(()=>{const p=scPanel28('u-x','Teste',true);p.querySelector('video').muted=false;T3.mgOpen()})()")
    espera(pg, "document.querySelector('#sc28 video').muted", '[mesa] o "Só áudio" cala junto')
    pg.eval("mgClose()")
    espera(pg, "!document.querySelector('#sc28 video').muted", '[mesa] e volta como estava')
    pg.eval("document.getElementById('sc28').remove();T3.ost.set({on:true});stopMusic6()")
    fecha(br, pg, 'mesa')


# ------------------------------------------------------------------ duas páginas
class Sala:
    """anfitrião (Mestre) e convidada, com o teste levando as mensagens de uma para a outra"""

    def __init__(self, br, url, mob=False):
        w, h = (390, 844) if mob else (1440, 900)
        self.h = nova(br, url, 'master', 1440, 900, False)
        self.g = nova(br, url, 'player', w, h, mob)
        self.cortar = set()
        self.enviadas = []
        self.cargas = []
        for pg in (self.h, self.g):
            pg.eval("T3.mgOpen()")
            pg.wait("MG.live", 8, 'canal do Arcade')
            pg.eval("__fake.outbox.length=0")

    def passa(self, ms=300):
        fim = time.time() + ms / 1000.0
        while True:
            for a, b in ((self.h, self.g), (self.g, self.h)):
                msgs = a.eval("__fake.outbox.splice(0).filter(m=>m.type==='bc')")
                if a is self.g:
                    doarcade = [m['payload'] for m in msgs if m['channel'].startswith('tulpa-m')]
                    self.enviadas += [p.get('t') for p in doarcade]
                    self.cargas += doarcade
                msgs = [m for m in msgs if m['payload'].get('t') not in self.cortar]
                if msgs:
                    b.eval("__fake.apply(%s)" % json.dumps(msgs))
            if time.time() >= fim:
                return
            time.sleep(.02)

    def ate(self, pg, expr, nome, t=8):
        fim = time.time() + t
        while time.time() < fim:
            self.passa(80)
            try:
                if pg.eval('!!(%s)' % expr):
                    return ok(True, nome)
            except Falha:
                pass
        return ok(False, nome, 'tempo esgotado: ' + expr)

    def criar(self, g, extra=(), modo=True, opt=None):
        for pg in (self.h, self.g):
            pg.eval("if(!MG.open)T3.mgOpen();mgLeaveRoom();mgIdle()")
        self.passa(200)
        self.h.eval("mgCreate(%s,%s)" % (json.dumps(g), json.dumps(modo)))
        if opt:
            self.h.eval("Object.assign(MG.room.opt,%s);mgPublish()" % json.dumps(opt))
        rid = self.h.eval("MG.room.id")
        self.ate(self.g, "MG.rooms[%s]" % json.dumps(rid), '[%s] a convidada vê a sala' % g)
        self.g.eval("mgJoinRoom(%s)" % json.dumps(rid))
        self.ate(self.g, "MG.room&&MG.view==='lobby'&&MG.room.players.length>=2", '[%s] a convidada entra' % g)
        for i, (u, n) in enumerate(extra):
            self.h.eval("mgOnMsg({t:'join',id:%s,n:%s,from:%s})" % (json.dumps(rid), json.dumps(n), json.dumps(u)))
        self.passa(200)
        return rid

    def comecar(self, g):
        self.h.eval("mgStartHost()")
        self.ate(self.g, "MG.view==='game'&&MG.g&&MG.room.g===%s" % json.dumps(g), '[%s] a partida começa nos dois' % g)

    def fim(self):
        for pg in (self.h, self.g):
            pg.eval("mgLeaveRoom();mgIdle()")
        self.passa(200)


def bots(br, url):
    s = Sala(br, url)
    h, g = s.h, s.g
    # padrão ligado (comportamento de antes)
    s.criar('uno')
    r = h.eval("(()=>{const b=document.getElementById('bots60Sw');return b&&[b.getAttribute('role'),b.getAttribute('aria-checked'),MG.room.bots]})()")
    ok(r == ['switch', 'true', True], '[bots] interruptor ligado por padrão', r)
    ok(g.eval("!document.getElementById('bots60Sw')&&document.querySelector('.bots60-st').textContent==='Ligado'"), '[bots] a convidada só vê o estado')
    s.comecar('uno')
    espera(h, "MG.g.st().seats.length===4&&MG.g.st().seats.filter(x=>x.bot).length===2", '[bots] ligado: UNO completa até 4 com Perseus')
    s.fim()
    # desligado
    s.criar('uno', extra=[('u-p2', 'Rafael')])
    h.eval("document.getElementById('bots60Sw').click()")
    s.ate(g, "MG.room.bots===false&&document.querySelector('.bots60-st').textContent==='Desligado'", '[bots] a escolha chega à convidada')
    ok(h.eval("localStorage.tulpa_arc_bots==='0'&&MG.room.bots===false"), '[bots] a escolha do anfitrião fica salva')
    ok(h.eval("document.querySelector('.mg-rule').textContent.startsWith('Sem bots')"), '[bots] o texto da regra acompanha')
    foto(h, 'bots-uno-lobby')
    s.comecar('uno')
    s.ate(g, "MG.g.st().seats.length===3", '[bots] desligado: só as 3 pessoas à mesa')
    ok(h.eval("MG.g.st().seats.every(x=>!x.bot&&!x.u.startsWith('~'))"), '[bots] nenhum Perseus')
    cartas = h.eval("(()=>{const S=MG.g.st();return S.seats.find(x=>x.u==='u-p2').hand.length})()")
    h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
    s.ate(g, "MG.g.st().seats.length===2", '[bots] quem sai leva a cadeira')
    ok(h.eval("(()=>{const S=MG.g.st();return !S.over&&S.turn>=0&&S.turn<2&&!!S.seats[S.turn]})()") and cartas > 0, '[bots] a vez continua válida')
    for i in range(6):
        h.eval("(()=>{const S=MG.g.st();if(!S.rover&&!S.over){S.act('draw');if(S.drew)S.act('pass')}})()")
        s.passa(120)
    ok(not h.errors, '[bots] jogadas depois da saída sem erro', h.errors[:3])
    h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
    s.ate(h, "MG.over&&MG.over.rows.length===1&&MG.over.rows[0].w", '[bots] sozinho à mesa: vence e a partida termina')
    h.eval("document.getElementById('mgAgain').click()")
    ok(h.eval("MG.view==='lobby'&&MG.room.st==='lobby'&&document.getElementById('mgStart').disabled&&document.getElementById('toast')!==undefined"), '[bots] Jogar de novo sozinho volta à sala em vez de começar', h.eval("MG.view"))
    s.fim()
    # a escolha é lembrada na próxima sala
    s.criar('volley', extra=[('u-p2', 'Rafael')])
    ok(h.eval("MG.room.bots===false"), '[bots] a próxima sala lembra a escolha')
    ok(h.eval("!document.querySelector('[data-ldiff]')&&document.getElementById('bots60Info').textContent.includes('2 × 1')"), '[bots] Volley sem bots mostra os times e esconde a dificuldade do Perseus', h.eval("document.getElementById('bots60Info').textContent"))
    foto(h, 'bots-volley-lobby')
    contraste(h, '#mgRoot .mg-lobby>p.sub,#mgRoot .bots60 *', 'bots sala')
    s.comecar('volley')
    s.ate(g, "MG.g.ps().length===3", '[bots] Volley 2 × 1 só com pessoas')
    ok(h.eval("MG.g.ps().every(p=>!p.ai)") and g.eval("MG.g.ps().every(p=>!p.ai)"), '[bots] sem Perseus nos dois aparelhos')
    h.eval("MG.C.t0=Date.now()-1")
    h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
    s.ate(g, "MG.g.ps().length===2", '[bots] saiu um: ninguém entra no lugar, também na convidada')
    ok(h.eval("!MG.over"), '[bots] com os dois times de pé a partida segue')
    h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p1'})")
    s.ate(h, "MG.over&&MG.over.rows.length===1&&MG.over.rows[0].w", '[bots] time vazio: o outro vence')
    s.fim()
    # Volley com bots continua como antes; sala antiga (sem o campo) também
    s.criar('volley', extra=[('u-p2', 'Rafael')])
    h.eval("document.getElementById('bots60Sw').click()")
    s.comecar('volley')
    ok(h.eval("MG.g.ps().length===4&&MG.g.ps().filter(p=>p.ai).length===1"), '[bots] ligado: Perseus completa o time menor')
    h.eval("mgOnMsg({t:'leave',id:MG.room.id,from:'u-p2'})")
    ok(h.eval("MG.g.ps().filter(p=>p.ai).length===2"), '[bots] ligado: quem sai vira Perseus, como antes')
    s.fim()
    s.criar('volley', extra=[('u-p2', 'Rafael')])
    h.eval("delete MG.room.bots")
    s.comecar('volley')
    ok(h.eval("MG.g.ps().filter(p=>p.ai).length===1"), '[bots] sala sem o campo (versão antiga) completa com Perseus')
    s.fim()
    # jogo sem bots e mínimo de pessoas
    h.eval("mgCreate('corrida',true)")
    ok(h.eval("!document.getElementById('bots60Sw')&&document.querySelector('.bots60.sem').textContent.includes('não usa bots')&&document.getElementById('mgStart').disabled"), '[bots] jogo sem bots avisa e o Começar espera 2 pessoas')
    h.eval("mgLeaveRoom();mgCreate('uno',true);if(MG.room.bots!==false)document.getElementById('bots60Sw').click()")
    ok(h.eval("document.getElementById('mgStart').disabled&&document.querySelector('#mgMain').textContent.includes('pelo menos 2')"), '[bots] sem bots e sozinho: avisa antes e não trava a sala')
    h.eval("mgStartHost&&document.getElementById('mgStart').click()")
    ok(h.eval("MG.view==='lobby'"), '[bots] continua na sala')
    s.fim()
    fecha(br, s.h, 'bots anfitrião')
    fecha(br, s.g, 'bots convidada')


def espectador(br, url):
    tres = [('u-p2', 'Rafael')]
    for mob in (False, True):
        s = Sala(br, url, mob)
        h, g = s.h, s.g
        tag = '390' if mob else '1440'
        casos = [
            ('voo', {'m': 'jor', 'sk': '0'}, "MG.g.finish(false)", "(()=>{const S=MG.g.st();S.y=222;S.d=900;S.score=7})()", "v.d===900&&v.score===7"),
            ('salto', {'m': 'esc', 'tw': '0'}, "MG.g.finish(false)", "(()=>{const S=MG.g.st();S.x=111;S.y=800;S.cam=520;S.maxY=800;S.score=80})()", "v.x===111&&v.y===800&&v.cam===520"),
            ('runner', {}, "(()=>{const S=MG.g.st();S.dead=true;MG.C.send('dead',{s:5})})()", "(()=>{const S=MG.g.st();S.d=1500;S.y=-40;S.score=33})()", "v.d===1500&&v.y===-40"),
            ('fuga', {'st': '0', 'm': 'fase'}, "MG.g.key('KeyQ',true)", "(()=>{const G=MG.g.st();G.S.d=640;G.S.y=300})()", "v.S.d===640&&v.S.y===300"),
            ('vazio', {'cap': '0'}, "MG.g.key('KeyQ',true)", "(()=>{const G=MG.g.st();G.S.x=210;G.S.y=120})()", "v.S.x===210&&v.S.y===120&&v.i===0"),
        ]
        if mob:
            casos = [casos[0], casos[1], casos[3]]
        for jogo, opt, sair, estado, confere in casos:
            t = '[espectador %s %s]' % (tag, jogo)
            s.criar(jogo, extra=tres, opt=opt)
            s.comecar(jogo)
            # o anfitrião fica parado na contagem (continua na disputa) com um estado conhecido
            h.eval("MG.C.t0=Date.now()+600000")
            h.eval(estado)
            g.eval("MG.C.t0=Date.now()-1")
            s.passa(250)
            g.eval(sair)
            s.ate(g, "T3.arcSpec.state()&&T3.arcSpec.state().on&&document.getElementById('spec60')", t + ' quem sai passa a assistir')
            r = g.eval("T3.arcSpec.state()")
            ok(r and sorted(r['alive']) == ['u-gm', 'u-p2'] and r['target'] in r['alive'], t + ' lista quem ainda joga', r)
            g.eval("T3.arcSpec.follow('u-gm')")
            s.ate(g, "(()=>{const q=T3.arcSpec.state().view;if(!q||!q.live)return false;const v=q.v;return %s})()" % confere, t + ' recebe o estado ao vivo de quem acompanha', 10)
            ok(h.eval("T3.arcSpec.state().watched"), t + ' o acompanhado sabe que é assistido')
            antes = g.eval("JSON.stringify((()=>{const q=MG.g.st(),S=q.S&&q.fins?q:q;const S2=q.fins?{fin:q.fin,d:q.S.d,t:q.time>=0,i:q.i,x:q.S.x}:{dead:q.dead,y:q.y,d:q.d,x:q.x,score:q.score,name:MG.C.players.map(p=>p.n+p.c)};return S2})())")
            s.enviadas = []
            s.passa(600)
            g.eval("(()=>{['Space','KeyW','ArrowUp','KeyK','KeyQ','KeyR','KeyE'].forEach(c=>{MG.g.key(c,true);MG.g.key(c,false)});MG.g.ptr('down',100,100,{pointerId:1})})()")
            s.passa(400)
            depois = g.eval("JSON.stringify((()=>{const q=MG.g.st(),S=q.S&&q.fins?q:q;const S2=q.fins?{fin:q.fin,d:q.S.d,t:q.time>=0,i:q.i,x:q.S.x}:{dead:q.dead,y:q.y,d:q.d,x:q.x,score:q.score,name:MG.C.players.map(p=>p.n+p.c)};return S2})())")
            ok(antes == depois, t + ' assistir não mexe no próprio estado', (antes, depois))
            proib = [m for m in s.enviadas if m not in ('spw', 'spf', 'board', 'room', 'rj', 'bres', 'board?')]
            ok(not proib, t + ' não envia comandos do jogo', proib)
            ok(g.eval("document.querySelectorAll('#spec60 .spec-chip').length===2&&document.querySelector('#spec60 .spec-chip[aria-pressed=true]').dataset.u==='u-gm'&&getComputedStyle(document.getElementById('mgPad')||document.body).display!=='x'"), t + ' barra com um botão por jogador')
            if mob:
                r = g.eval("[...document.querySelectorAll('#spec60 button')].filter(b=>{const r=b.getBoundingClientRect();return r.height<43.5||r.width<43.5}).length")
                ok(r == 0, t + ' alvos de 44 px na barra', r)
                estouro(g, 'espectador ' + jogo)
                ok(g.eval("(()=>{const a=document.getElementById('spec60').getBoundingClientRect(),c=document.getElementById('mgCv').getBoundingClientRect();return a.bottom<=c.top+1&&c.height>150})()"), t + ' a barra não cobre o jogo')
            foto(g, 'spec-%s-%s' % (tag, jogo))
            contraste(g, '#spec60 *', 'espectador barra %s %s' % (tag, jogo))
            # troca de jogador por botão e por seta
            g.eval("document.querySelector('#spec60 [data-sp=\"1\"]').click()")
            ok(g.eval("T3.arcSpec.state().target==='u-p2'&&document.querySelector('#spec60 .spec-chip[aria-pressed=true]').dataset.u==='u-p2'"), t + ' ▶ troca de jogador')
            g.eval("MG.g.key('ArrowLeft',true);MG.g.key('ArrowLeft',false)")
            ok(g.eval("T3.arcSpec.state().target==='u-gm'"), t + ' seta do teclado troca de jogador')
            # versão antiga do outro lado: sem retratos, segue o fantasma
            if jogo in ('voo', 'salto', 'runner'):
                s.cortar = {'spf'}
                pos = {'voo': "{d:1234,y:150,s:9}", 'salto': "{x:90,y:1000,s:100}", 'runner': "{d:2000,y:0,k:0,s:50}"}[jogo]
                g.eval("(()=>{const p=%s;mgOnMsg({t:'pos',id:MG.room.id,from:'u-gm',...p})})()" % pos)
                s.passa(1500)
                g.eval("(()=>{const p=%s;mgOnMsg({t:'pos',id:MG.room.id,from:'u-gm',...p})})()" % pos)
                r = g.eval("T3.arcSpec.state().view")
                alvo = {'voo': ('d', 1234), 'salto': ('x', 90), 'runner': ('d', 2000)}[jogo]
                ok(r and r['live'] is False and abs(r['v'].get(alvo[0], -999) - alvo[1]) < 160, t + ' sem retrato, segue a posição do fantasma', r)
                ok(g.eval("document.querySelector('#spec60 .spec-now').textContent.includes('só a posição')"), t + ' avisa que é só a posição')
                s.cortar = set()
            # quem é acompanhado sai: passa para o próximo
            g.eval("mgOnMsg({t:%s,id:MG.room.id,from:'u-gm',s:0,n:0,t2:0,done:0,best:0})" % json.dumps({'fuga': 'fufin', 'vazio': 'svfin'}.get(jogo, 'dead')))
            s.ate(g, "T3.arcSpec.state().target==='u-p2'&&T3.arcSpec.state().alive.length===1", t + ' passa para quem sobrou', 4)
            # o anfitrião encerra: a barra some
            h.eval("MG.C.finish({title:'Fim',rows:MG.C.players.map((p,i)=>({u:p.u,n:p.n,c:p.c,s:3-i,w:!i}))})")
            s.ate(g, "MG.over&&!document.getElementById('spec60')&&!document.querySelector('.mg-game.spec-on')", t + ' fim da partida tira a barra')
            ok(g.eval("MG.over.rows.map(r=>r.s).join()==='3,2,1'"), t + ' resultado é o do anfitrião')
            s.fim()
        # Corrida: a câmera segue o carro escolhido
        t = '[espectador %s corrida]' % tag
        s.criar('corrida', opt={'m': 'one', 'tr': '0'})
        s.comecar('corrida')
        h.eval("MG.C.t0=Date.now()-1")
        g.eval("MG.C.t0=Date.now()-1")
        s.passa(500)
        g.eval("(()=>{const S=MG.g.st();S.me.done=true;S.me.ft=20;MG.C.send('kfin',{ri:S.ri,tm:20})})()")
        s.ate(g, "T3.arcSpec.state().on&&T3.arcSpec.state().target==='u-gm'", t + ' quem chega passa a assistir')
        cam = g.eval("JSON.stringify(MG.g.st().cam)")
        s.passa(500)
        ok(g.eval("T3.arcSpec.state().view.v.x!=null&&MG.g.st().me.done===true"), t + ' segue a posição ao vivo sem mexer na chegada')
        foto(g, 'spec-%s-corrida' % tag)
        s.fim()
        # arenas compartilhadas
        for jogo, extra, tirar in [
            ('coleta', tres, "(()=>{const p=MG.g.ps().find(p=>p.u==='u-p1');p.l=0;p.out=true})()"),
            ('eco', tres, "(()=>{const S=MG.g.st();S.dead.add('u-p1');MG.C.send('eres',{r:S.r,out:['u-p1'],over:false})})()"),
            ('abismo', (), "(()=>{const p=MG.g.st().ps.find(p=>p.u==='u-p1');p.dead=true;p.hp=0})()"),
        ]:
            t = '[espectador %s %s]' % (tag, jogo)
            s.criar(jogo, extra=extra, modo='pvp' if jogo == 'abismo' else True)
            s.comecar(jogo)
            for pg in (h, g):
                pg.eval("MG.C.t0=Date.now()-1")
            s.passa(500)
            h.eval(tirar)
            s.ate(g, "T3.arcSpec.state()&&T3.arcSpec.state().on&&T3.arcSpec.state().shared", t + ' eliminado passa a assistir', 12)
            ok(g.eval("T3.arcSpec.state().alive.includes('u-gm')&&!T3.arcSpec.state().alive.includes('u-p1')&&document.querySelectorAll('#spec60 .spec-chip').length>=1"), t + ' lista quem sobrou')
            g.eval("T3.arcSpec.follow('u-gm')")
            s.passa(400)
            s.enviadas, s.cargas = [], []
            g.eval("(()=>{['Space','KeyA','KeyE','Digit1'].forEach(c=>{MG.g.key(c,true);MG.g.key(c,false)});MG.g.ptr('down',100,300,{pointerId:1})})()")
            s.passa(500)
            ok(not [m for m in s.enviadas if m in ('in', 'eans', 'eprog', 'tmove')], t + ' não envia comandos', s.enviadas)
            # o Abismo mantém um "estou aqui" periódico; ele não pode levar nenhum comando
            com = [q['inp'] for q in s.cargas if q.get('t') == 'ain' and (any(q['inp'].get(k) for k in 'lrudf') or 'ax' in q['inp'] or any(q['inp'].get('cnt', {}).values()))]
            ok(not com, t + ' nenhuma entrada vai junto', com)
            ok(g.eval("document.querySelector('#spec60 .spec-now').textContent.startsWith('Assistindo')"), t + ' diz quem está sendo acompanhado')
            if mob:
                estouro(g, 'espectador ' + jogo)
            foto(g, 'spec-%s-%s' % (tag, jogo))
            s.fim()
        # celular deitado: a barra não fica sob os botões do topo nem sobre o jogo
        if mob:
            g.viewport(844, 390, True)
            for jogo, opt in [('voo', None), ('salto', None)]:
                t = '[espectador deitado %s]' % jogo
                s.criar(jogo, extra=tres, opt=opt)
                s.comecar(jogo)
                h.eval("MG.C.t0=Date.now()+600000")
                g.eval("MG.C.t0=Date.now()-1")
                s.passa(200)
                g.eval("MG.g.finish(false)")
                s.ate(g, "T3.arcSpec.state().on&&document.body.classList.contains('mg-land')", t + ' assiste em tela deitada')
                s.ate(g, "(()=>{const v=T3.arcSpec.state().view;return !!v&&v.live})()", t + ' recebe o retrato deitado', 8)
                r = g.eval("""(()=>{const q=e=>e.getBoundingClientRect(),cz=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
                  const bar=q(document.getElementById('spec60')),cv=q(document.getElementById('mgCv'));
                  const topo=[...document.querySelectorAll('#mgRoot .mg-top button')].filter(e=>e.getClientRects().length).some(e=>cz(q(e),bar));
                  const pad=[...document.querySelectorAll('#mgPad .mg-pb')].filter(e=>e.getClientRects().length).length;
                  return{topo,jogo:cz(bar,cv),dentro:cv.bottom<=innerHeight+1&&bar.right<=innerWidth+1,h:Math.round(cv.height),pad}})()""")
                ok(not r['topo'] and not r['jogo'] and r['dentro'] and r['h'] >= 140 and r['pad'] == 0, t + ' barra, topo e jogo sem sobrepor', r)
                foto(g, 'spec-deitado-' + jogo)
                s.fim()
            g.viewport(390, 844, True)
        # o anfitrião também assiste (à convidada), e o jogo dela segue igual
        t = '[espectador %s anfitrião]' % tag
        s.criar('voo', extra=tres)
        s.comecar('voo')
        g.eval("MG.C.t0=Date.now()+600000;(()=>{const S=MG.g.st();S.d=700;S.score=4})()")
        h.eval("MG.C.t0=Date.now()-1")
        s.passa(200)
        h.eval("MG.g.finish(false)")
        s.ate(h, "T3.arcSpec.state().on", t + ' passa a assistir')
        h.eval("T3.arcSpec.follow('u-p1')")
        s.ate(h, "(()=>{const q=T3.arcSpec.state().view;return !!q&&q.live&&q.v.d===700&&q.v.score===4})()", t + ' vê a convidada ao vivo', 10)
        ok(g.eval("MG.g.st().d===700&&!MG.g.st().dead&&MG.C.players.find(p=>p.u==='u-gm').n==='Mestre'"), t + ' o jogo dela não muda')
        s.fim()
        # quem chega no meio não entra nem quebra
        s.criar('voo')
        s.comecar('voo')
        h.eval("mgOnMsg({t:'join',id:MG.room.id,n:'Atrasado',from:'u-p9'});mgOnMsg({t:'spw',id:MG.room.id,to:'u-gm',from:'u-p9'});mgOnMsg({t:'spf',id:MG.room.id,from:'u-p9',d:{y:1}})")
        ok(h.eval("MG.room.players.length===2&&!T3.arcSpec.state().watched&&T3.arcSpec.state().frames.length===0"), '[espectador %s] estranho à sala é ignorado' % tag)
        s.fim()
        fecha(br, s.h, 'espectador anfitrião ' + tag)
        fecha(br, s.g, 'espectador convidada ' + tag)


# ------------------------------------------------------------------ inclinação
def giro(br, url):
    pg = nova(br, url, 'player', 390, 844, True)
    ev = lambda gamma=0, beta=0: pg.eval("window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:%f,gamma:%f}))" % (beta, gamma))

    def segura(ms, gamma=0, beta=0):
        fim = time.time() + ms / 1000.0
        while time.time() < fim:
            ev(gamma, beta)
            pg.pause(40)

    abrir_jogo(pg, 'salto')
    ok(pg.eval("!!document.getElementById('giroOn')&&!T3.giro.state().listening&&T3.giro.value()===null"), '[giro] botão no Salto, desligado de início')
    pg.eval("document.getElementById('giroOn').click()")
    espera(pg, "T3.giro.state().listening", '[giro] ligar começa a ouvir o sensor')
    ev(2)
    ok(pg.eval("T3.giro.state().zero===2&&T3.giro.value()===0"), '[giro] a primeira posição vira o centro')
    ev(22)
    ok(pg.eval("T3.giro.value()>.9"), '[giro] inclinar para a direita vale positivo', pg.eval("T3.giro.value()"))
    ev(-8)
    v = pg.eval("T3.giro.value()")
    ok(-.6 < v < -.25, '[giro] inclinação parcial é proporcional', v)
    ev(3.5)
    ok(pg.eval("T3.giro.value()===0"), '[giro] zona morta no centro')
    # move o personagem; o toque ganha (a partida recomeça para o Perseus não cair no meio da medida)
    def anda(antes=''):
        abrir_jogo(pg, 'salto')
        pg.wait("T3.giro.state().listening", 5)
        ev(2)
        if antes:
            pg.eval(antes)
        pg.eval("window.__x=MG.g.st().x")
        segura(260, 24)
        return pg.eval("[MG.g.st().vx,MG.g.st().x-window.__x,MG.g.st().dead]")
    r = anda()
    ok(r[0] > 280 and r[1] > 20, '[giro] o Perseus anda para onde o celular inclina', r)
    r = anda("MG.g.key('KeyA',true)")
    ok(r[0] < -280 and r[1] < -20, '[giro] botão apertado manda na inclinação', r)
    r = anda("MG.g.ptr('down',60,300,{pointerId:1})")
    ok(r[0] < -280, '[giro] dedo na tela também manda', r)
    abrir_jogo(pg, 'salto')
    pg.wait("T3.giro.state().listening", 5)
    pg.eval("(()=>{const S=MG.g.st();S.inv=999;S.sh=1})()")
    ok(pg.eval("!document.getElementById('giroCal').hidden&&!document.querySelector('.giro-s').hidden"), '[giro] centralizar e sensibilidade aparecem')
    ev(12)
    pg.eval("document.getElementById('giroCal').click()")
    ev(12)
    ok(pg.eval("T3.giro.state().zero===12&&T3.giro.value()===0"), '[giro] Centralizar marca o centro atual')
    ev(22)
    a = pg.eval("T3.giro.value()")
    pg.eval("(()=>{const r=document.getElementById('giroSens');r.value=200;r.dispatchEvent(new Event('input',{bubbles:true}))})()")
    b = pg.eval("T3.giro.value()")
    ok(b > a and pg.eval("JSON.parse(localStorage.tulpa_giro).sens===200"), '[giro] sensibilidade aumenta a resposta e fica salva', (a, b))
    r = pg.eval("[...document.querySelectorAll('#giro60 button,#giro60 input')].map(e=>e.getBoundingClientRect()).filter(r=>r.height<43.5).length")
    ok(r == 0, '[giro] alvos de 44 px')
    ok(pg.eval("(()=>{const a=document.getElementById('giro60').getBoundingClientRect(),c=document.getElementById('mgCv').getBoundingClientRect(),p=document.getElementById('mgPad').getBoundingClientRect();return a.bottom<=c.top+1&&p.top>=c.bottom-1})()"), '[giro] não cobre o jogo')
    estouro(pg, 'giro 390')
    contraste(pg, '#giro60 *', 'giro barra')
    foto(pg, 'giro-390')
    # sinal parado: volta ao toque
    pg.pause(1200)
    ok(pg.eval("T3.giro.value()===null"), '[giro] sem sinal por 1 s, o toque assume')
    # sair remove o ouvinte
    abrir_jogo(pg, 'salto')
    pg.wait("T3.giro.state().listening", 5)
    pg.eval("(()=>{const r=window.removeEventListener;window.__rem=0;window.removeEventListener=function(t,...a){if(t==='deviceorientation')window.__rem++;return r.call(this,t,...a)}})()")
    pg.eval("mgLeaveRoom();mgIdle()")
    ok(pg.eval("window.__rem>0&&!T3.giro.state().listening&&!document.getElementById('giro60')"), '[giro] sair da partida remove o ouvinte')
    ev(30)
    ok(pg.eval("T3.giro.value()===null"), '[giro] fora do jogo o sensor é ignorado')
    # preferência lembrada: liga sozinho (sem pedido de permissão) e paisagem usa beta
    pg.viewport(844, 390, True)
    pg.call('Emulation.setDeviceMetricsOverride', {'width': 844, 'height': 390, 'deviceScaleFactor': 1, 'mobile': True, 'screenOrientation': {'type': 'landscapePrimary', 'angle': 90}})
    abrir_jogo(pg, 'coleta')
    espera(pg, "T3.giro.state().listening", '[giro] a preferência liga sozinho na Coleta')
    ok(pg.eval("screen.orientation.angle") == 90, '[giro] tela deitada (90°)')
    ev(beta=0, gamma=-80)
    ev(beta=18, gamma=-80)
    ok(pg.eval("T3.giro.value()>.5"), '[giro] deitado a 90°, a direita vem do beta', pg.eval("T3.giro.value()"))
    pg.eval("MG.g.ps()[0].x=240")
    segura(300, beta=22, gamma=-80)
    ok(pg.eval("MG.g.ps()[0].x>270"), '[giro] a Coleta anda com a inclinação', pg.eval("MG.g.ps()[0].x"))
    foto(pg, 'giro-paisagem')
    pg.call('Emulation.setDeviceMetricsOverride', {'width': 844, 'height': 390, 'deviceScaleFactor': 1, 'mobile': True, 'screenOrientation': {'type': 'landscapeSecondary', 'angle': 270}})
    ev(beta=0, gamma=80)
    ev(beta=18, gamma=80)
    ok(pg.eval("T3.giro.value()<-.5"), '[giro] virado para o outro lado (270°), o sinal inverte', pg.eval("T3.giro.value()"))
    # deitado: ligada, a barra não cobre o jogo nem os botões, e o jogo não perde altura
    r = pg.eval("""(()=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
      const cv=q('#mgCv')[0],cz=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,g=q('#giro60 button,#giro60 input'),p=q('#mgPad .mg-pb');
      return{jogo:g.some(a=>cz(a,cv)),botoes:g.some(a=>p.some(b=>cz(a,b))),h:Math.round(cv.height),n:g.length,fora:g.some(a=>a.right>innerWidth+1||a.bottom>innerHeight+1)}})()""")
    ok(r['n'] == 3 and not r['jogo'] and not r['botoes'] and not r['fora'] and r['h'] >= 280, '[giro] deitado: controles de lado, jogo alto', r)
    pg.viewport(390, 844, True)
    # Corrida: a inclinação vira o volante
    abrir_jogo(pg, 'corrida', {'m': 'one', 'tr': '0'})
    pg.wait("T3.giro.state().listening", 5)
    ev(0)
    a = pg.eval("MG.g.st().me.a")
    pg.eval("MG.g.key('KeyW',true)")
    segura(700, 25)
    b = pg.eval("MG.g.st().me.a")
    pg.eval("MG.g.key('KeyW',false)")
    ok(b > a + .1, '[giro] a Corrida vira para a direita', (a, b))
    # Voo não tem inclinação
    abrir_jogo(pg, 'voo')
    ok(pg.eval("!document.getElementById('giro60')&&!T3.giro.state().listening"), '[giro] jogo sem movimento lateral não mostra o botão')
    # sem sensor: avisa e segue no toque
    abrir_jogo(pg, 'salto')
    espera(pg, "!T3.giro.state().listening&&T3.giro.state().note.includes('não mandou sinal')", '[giro] sem eventos, avisa e desliga', 5)
    fecha(br, pg, 'giro')
    # iPhone: permissão só por toque (página nova, sem permissão concedida antes)
    pg = nova(br, url, 'player', 390, 844, True)
    pg.eval("window.__ask=0;window.__resp='denied';DeviceOrientationEvent.requestPermission=async()=>{window.__ask++;return window.__resp}")
    abrir_jogo(pg, 'salto')
    ok(pg.eval("window.__ask===0&&!T3.giro.state().listening"), '[giro] iPhone: nada é pedido sem toque')
    pg.eval("document.getElementById('giroOn').click()")
    espera(pg, "window.__ask===1&&!T3.giro.state().listening&&T3.giro.state().note.includes('não liberou')&&!T3.giro.state().on", '[giro] negado: explica e fica no toque')
    pg.eval("window.__resp='granted';document.getElementById('giroOn').click()")
    espera(pg, "window.__ask===2&&T3.giro.state().listening", '[giro] liberado: liga')
    abrir_jogo(pg, 'coleta')
    ok(pg.eval("window.__ask===2&&T3.giro.state().listening"), '[giro] liberado uma vez, as próximas partidas ligam sem pedir de novo')
    pg.eval("mgClose()")
    ok(pg.eval("!T3.giro.state().listening"), '[giro] fechar o Arcade desliga')
    fecha(br, pg, 'giro')
    pc = nova(br, url)
    abrir_jogo(pc, 'salto')
    ok(pc.eval("!document.getElementById('giro60')"), '[giro] no computador não aparece')
    fecha(br, pc, 'giro 1440')


# ------------------------------------------------------------------ botões de toque
MEDE_PAD = r"""(()=>{
 const cv=document.getElementById('mgCv').getBoundingClientRect(),W=innerWidth,H=innerHeight;
 const bs=[...document.querySelectorAll('#mgPad .mg-pb')].filter(b=>b.getClientRects().length&&!b.hidden);
 const R=bs.map(b=>{const r=b.getBoundingClientRect();return{k:b.dataset.k,x:r.left,y:r.top,X:r.right,Y:r.bottom,w:b.offsetWidth,h:b.offsetHeight,lab:!!b.getAttribute('aria-label')}});
 const cruza=(a,b)=>a.x<b.X-1&&b.x<a.X-1&&a.y<b.Y-1&&b.y<a.Y-1;
 const jogo={x:cv.left,y:cv.top,X:cv.right,Y:cv.bottom};
 const sob=[];R.forEach((a,i)=>R.slice(i+1).forEach(b=>{if(cruza(a,b))sob.push(a.k+'+'+b.k)}));
 const def=document.createElement('div');def.innerHTML=padHtml(GAMES12[MG.room.g].pad);
 return{n:R.length,peq:R.filter(r=>r.w<48||r.h<48).map(r=>r.k+' '+r.w+'x'+r.h),sob,sobreJogo:R.filter(r=>cruza(r,jogo)).map(r=>r.k),
  fora:R.filter(r=>r.x<-1||r.X>W+1||r.y<-1||r.Y>H+1).map(r=>r.k),semNome:R.filter(r=>!r.lab).map(r=>r.k),
  ks:[...document.querySelectorAll('#mgPad [data-k]')].map(b=>b.dataset.k).sort(),orig:[...def.querySelectorAll('[data-k]')].map(b=>b.dataset.k).sort(),
  cv:[Math.round(cv.width),Math.round(cv.height)],meio:(cv.left+cv.right)/2,esq:R.filter(r=>(r.x+r.X)/2<cv.left).length,dir:R.filter(r=>(r.x+r.X)/2>cv.right).length,
  aspecto:GAMES12[MG.room.g].W/GAMES12[MG.room.g].H}})()"""


def controles(br, url):
    for w, h in [(390, 844), (844, 390), (360, 740), (740, 360)]:
        pg = nova(br, url, 'player', w, h, True)
        telas = []
        for g in COM_BOTOES:
            t = '[botões %dx%d %s]' % (w, h, g)
            abrir_jogo(pg, g)
            pg.frames(6)
            pg.pause(120)
            r = pg.eval(MEDE_PAD)
            ok(r['n'] > 0 and not r['peq'], t + ' alvos de 48 px', r['peq'])
            ok(not r['sob'], t + ' botões não se sobrepõem', r['sob'])
            ok(not r['sobreJogo'], t + ' nenhum botão sobre o jogo', (r['sobreJogo'], r['cv']))
            ok(not r['fora'], t + ' tudo dentro da tela', r['fora'])
            ok(r['ks'] == r['orig'] and not r['semNome'], t + ' mesmos comandos (data-k) e com nome', (r['ks'], r['orig']))
            minimo = (200, 110) if w > h else (230, 120)
            ok(r['cv'][0] >= (minimo[0] if r['aspecto'] > 1 else 150) and r['cv'][1] >= minimo[1], t + ' o jogo continua grande o bastante', r['cv'])
            if w > h:
                ok(r['esq'] > 0 and r['dir'] > 0, t + ' deitado: um grupo de cada lado do jogo', (r['esq'], r['dir']))
            estouro(pg, 'botões %dx%d %s' % (w, h, g))
            telas.append((g, r['cv']))
            if w in (390, 844):
                foto(pg, 'pad-%dx%d-%s' % (w, h, g))
        NOTAS.append('área do jogo em %dx%d: ' % (w, h) + ', '.join('%s %dx%d' % (g, c[0], c[1]) for g, c in telas))
        # toque de verdade: o botão afunda e o jogo recebe a tecla
        abrir_jogo(pg, 'volley')
        pg.frames(4)
        pg.eval("window.__k=[];const k=MG.g.key;MG.g.key=(c,d)=>{__k.push([c,d]);return k(c,d)}")
        pg.eval("window.__vib=[];navigator.vibrate=v=>{__vib.push(v);return true}")
        x, y = pg.eval("(()=>{const r=document.querySelector('#mgPad [data-k=KeyA]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()")
        pg.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        pg.pause(80)
        r = pg.eval("[document.querySelector('#mgPad [data-k=KeyA]').classList.contains('on'),__k,__vib]")
        pg.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        pg.pause(80)
        ok(r[0] and ['KeyA', True] in r[1] and r[2], '[botões %dx%d] toque acende, envia a tecla e vibra' % (w, h), r)
        ok(pg.eval("__k.some(a=>a[0]==='KeyA'&&a[1]===false)&&!document.querySelector('#mgPad [data-k=KeyA]').classList.contains('on')"), '[botões %dx%d] soltar libera' % (w, h))
        # checkpoint da prática da Fuga aparece quando é prática
        abrir_jogo(pg, 'fuga', {'st': '0', 'm': 'pratica'})
        espera(pg, "document.querySelector('#mgPad [data-k=KeyC]').getClientRects().length>0", '[botões %dx%d] prática da Fuga mostra os checkpoints' % (w, h))
        r = pg.eval(MEDE_PAD)
        ok(not r['peq'] and not r['sob'] and not r['sobreJogo'] and not r['fora'], '[botões %dx%d] prática sem sobrepor' % (w, h), r)
        if w == 390:
            pg.eval("mgFull(true)")
            pg.frames(6)
            pg.pause(250)
            r = pg.eval(MEDE_PAD)
            ok(not r['sobreJogo'] and not r['fora'] and not r['peq'], '[botões] tela cheia em pé não cobre o jogo', r)
            pg.eval("mgFull(false)")
        pg.eval("mgClose()")
        fecha(br, pg, 'botões %dx%d' % (w, h))


def main():
    srv = Server()
    br = Browser(('--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
                  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'))
    try:
        for nome, fn in [('jogos', jogos), ('som', som), ('ritmo', ritmo), ('mesa', mesa), ('bots', bots),
                         ('espectador', espectador), ('giro', giro), ('controles', controles)]:
            if SO and SO != nome:
                continue
            t0 = time.time()
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, '[%s] roteiro interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-900:]))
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
