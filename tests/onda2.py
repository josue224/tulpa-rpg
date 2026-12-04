"""Testes da Onda 2 (Bloco 1): um só dono do áudio entre abas, música por arquivos e
aviso de mão levantada. Edge headless via CDP, Supabase falso, nada sai da máquina.

    python onda2.py [--so abas|musica|mao|visual]
"""
import json, math, os, struct, sys, time, traceback, wave

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, REPO, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda2')
MEDIA = os.path.join(SAIDA, 'media')
FALHAS, TOTAL, REQS = [], [0], []
FLAGS = ('--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream')


def check(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, det))
        print('   x', nome, str(det)[:400], flush=True)
    return bool(cond)


def wav(path, secs, freq, rate=8000):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        n = int(secs * rate)
        w.writeframes(b''.join(struct.pack('<h', int(3000 * math.sin(2 * math.pi * freq * i / rate))) for i in range(n)))


def media():
    os.makedirs(MEDIA, exist_ok=True)
    f = {'longa': ('Tema do porao.wav', 70, 220), 'curta': ('Combate curto.wav', 9, 440), 'iv': ('Espera.wav', 12, 330)}
    out = {}
    for k, (n, s, hz) in f.items():
        out[k] = os.path.join(MEDIA, n)
        wav(out[k], s, hz)
    out['grande'] = os.path.join(MEDIA, 'Grande demais.wav'); wav(out['grande'], 40, 200, 128000)
    out['txt'] = os.path.join(MEDIA, 'anotacoes.txt'); open(out['txt'], 'w').write('nao e audio')
    out['falso'] = os.path.join(MEDIA, 'quebrado.mp3'); open(out['falso'], 'wb').write(b'isto nao e um mp3' * 50)
    return out


class Mundo:
    """páginas ligadas pela ponte do Supabase falso (como o Realtime entre aparelhos)"""

    def __init__(self):
        self.pages = []
        self.frozen = set()

    def pump(self):
        for p in list(self.pages):
            if p in self.frozen:
                continue
            msgs = p.eval('window.__fake?__fake.outbox.splice(0):[]')
            if not msgs:
                continue
            for q in list(self.pages):
                if q is not p and q not in self.frozen:
                    q.eval('window.__fake&&__fake.apply(%s)' % json.dumps(msgs))

    def wait(self, pg, expr, nome, t=10, quiet=False):
        t0 = time.time()
        v = None
        while True:
            self.pump()
            try:
                v = pg.eval('!!(%s)' % expr)
            except Falha as e:
                v = False
            if v:
                if not quiet:
                    check(True, nome)
                return True
            if time.time() - t0 > t:
                check(False, nome, 'tempo esgotado: %s' % expr[:200])
                return False
            time.sleep(.05)

    def espera(self, seg):
        t0 = time.time()
        while time.time() - t0 < seg:
            self.pump()
            time.sleep(.08)

    def drop(self, pg, close=True):
        self.pages.remove(pg)
        if close:
            pg.br.call('Target.closeTarget', {'targetId': pg.tid})


def vigia_rede(pg):
    """anota todo pedido de rede da página (para provar que nada vai a sites de vídeo)"""
    old = pg.on_event

    def ev(method, p):
        if method == 'Network.requestWillBeSent':
            REQS.append(p.get('request', {}).get('url', ''))
        return old(method, p)
    pg.on_event = ev
    pg.call('Network.enable')


def abrir(mundo, br, url, role='master', w=1440, h=900, mob=False, limpa=True, extra='', ls=None, seed=None):
    pg = br.page_nova()
    vigia_rede(pg)
    pg.viewport(w, h, mob)
    ini = "window.__FAKE_ROLE=%s;%s;try{if(!sessionStorage.getItem('__t_ini')){%ssessionStorage.setItem('__t_ini','1');const L=%s;for(const k in L)localStorage.setItem(k,L[k])}}catch(e){}" % (
        json.dumps(role), extra, 'localStorage.clear();' if limpa else '', json.dumps(ls or {}))
    if seed:
        ini = "try{if(!sessionStorage.getItem('__t_seed')){sessionStorage.setItem('__t_seed','1');localStorage.setItem('__fake_seed',%s)}}catch(e){};" % json.dumps(json.dumps(seed)) + ini
        if limpa:
            ini = ini.replace('localStorage.clear();', "(()=>{const s=localStorage.getItem('__fake_seed');localStorage.clear();if(s)localStorage.setItem('__fake_seed',s)})();")
    pg.init_script(ini)
    pg.goto(url)
    entrar(pg)
    mundo.pages.append(pg)
    return pg


def entrar(pg):
    pg.wait("document.querySelector('#campaignList [data-campaign]')", 20, 'lista de campanhas')
    pg.eval("document.querySelector('#campaignList [data-campaign]').click()")
    pg.wait("typeof camp3==='function'&&camp3()&&camp3().characters.length>0&&M6.campId===camp3().id&&M6.live&&document.body.classList.contains('has-shell')", 15, 'campanha aberta')


def nova_janela(br):
    tid = br.call('Target.createTarget', {'url': 'about:blank', 'newWindow': True})['targetId']
    sid = br.call('Target.attachToTarget', {'targetId': tid, 'flatten': True})['sessionId']
    from tulpa_cdp import Page
    pg = Page(br, tid, sid)
    br.pages[sid] = pg
    for d in ('Page.enable', 'Runtime.enable', 'Log.enable', 'DOM.enable'):
        pg.call(d)
    return pg


Browser.page_nova = nova_janela


def mesa(m, pg, dock=None):
    pg.eval("(()=>{const b=document.querySelector('#appRail60 [data-id=\"mesa\"]')||document.querySelector('#appMore60 [data-mid=\"mesa\"]');b&&b.click()})()")
    m.wait(pg, "viewKey()==='hub:table'&&document.querySelector('#mesaBar')", 'abrir a Mesa', quiet=True)
    if dock:
        pg.eval("(()=>{if(!document.body.classList.contains('mesa-dock-on')){const b=[...document.querySelectorAll('#mesaBar button')].find(b=>/Painel/.test(b.textContent+b.getAttribute('aria-label')));b&&b.click()}setDock6('%s',true)})()" % dock)
        pg.frames(2)


def clicar(pg, sel):
    r = pg.eval("""(async()=>{const e=document.querySelector(%s);if(!e)return null;e.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const q=e.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2,t=document.elementFromPoint(x,y);return {x,y,w:q.width,h:q.height,livre:!!t&&(t===e||e.contains(t)),top:t&&(t.id||String(t.className))}})()""" % json.dumps(sel))
    if not check(bool(r) and r['livre'], 'elemento clicável ' + sel, str(r)):
        return r
    pg.click(r['x'], r['y'])
    return r


def arquivos(pg, sel, paths):
    doc = pg.call('DOM.getDocument', {'depth': 0})['root']['nodeId']
    nid = pg.call('DOM.querySelector', {'nodeId': doc, 'selector': sel})['nodeId']
    pg.call('DOM.setFileInputFiles', {'files': paths, 'nodeId': nid})


def sem_estouro(pg, nome):
    ov = pg.eval(OVERFLOW_JS)
    check(not ov['bad'] and ov['sw'] <= ov['W'], 'sem estouro horizontal em ' + nome, str(ov))


def shot(pg, nome):
    pg.frames(2)
    pg.shot(os.path.join(SHOTS, nome + '.png'))


def erros(pg, nome, ignora=()):
    e = [x for x in pg.errors if not any(i in x for i in ignora)]
    check(not e, 'sem erros de console em ' + nome, ' | '.join(e[:5]))


A = "T3.abaAudio.state()"


# =====================================================================  abas
def t_abas(url):
    print('== abas', flush=True)
    br = Browser(FLAGS)
    m = Mundo()
    try:
        spy = ("(()=>{const md=navigator.mediaDevices;if(!md)return;const o=md.getUserMedia.bind(md);window.__gum=[];md.getUserMedia=c=>{window.__gum.push(JSON.parse(JSON.stringify(c)));return o(c)}})()")
        a = abrir(m, br, url, 'master')
        a.eval(spy)
        m.wait(a, A + "==='owner'", 'aba sozinha vira dona do áudio')
        m.espera(1.8)
        check(a.eval("!T3.abaAudio.muted()&&!document.getElementById('abaAudio')&&!document.body.classList.contains('aba-muda')"), 'aba sozinha: nem muda nem banner')
        a.eval("fx5('confirm')")
        check(a.eval("A5.out.gain.value>.8"), 'dona: saída WebAudio ligada', a.eval('A5.out&&A5.out.gain.value'))
        mesa(m, a)

        # outro usuário no mesmo navegador não disputa o áudio
        p = abrir(m, br, url, 'player', limpa=False)
        m.wait(p, A + "==='owner'", 'outro usuário (jogador) também é dono do próprio áudio')
        check(a.eval(A) == 'owner' and p.eval("!document.getElementById('abaAudio')"), 'usuários diferentes não se silenciam')
        m.drop(p)

        # duplicada
        b = abrir(m, br, url, 'master', limpa=False)
        b.eval(spy)
        m.wait(b, A + "==='other'", 'segunda aba fica muda')
        m.espera(4.2)  # passa o prazo da conferência: a dona responde e continua dona
        check(a.eval(A) == 'owner' and b.eval(A) == 'other', 'a dona responde e as duas não viram principais', '%s %s' % (a.eval(A), b.eval(A)))
        txt = b.eval("(document.getElementById('abaAudio')||{}).innerText||''")
        check('Áudio ativo em outra aba' in txt and 'clique para assumir aqui' in txt, 'texto do banner', txt)
        check(a.eval("!document.getElementById('abaAudio')"), 'a principal não vê o banner')
        b.eval("fx5('crit');T3.ambient.start('rain','local')")
        check(b.eval("A5.out.gain.value===0"), 'aba muda: WebAudio (efeitos, ambientes, Arcade) em zero', b.eval('A5.out&&A5.out.gain.value'))
        b.eval("T3.ambient.stop('local')")
        # um <audio> de verdade tocando na página e uma tentativa de religar o som
        b.eval("(()=>{const r=8000,n=r*3,u=new Uint8Array(44+n),d=new DataView(u.buffer),w=(o,s)=>[...s].forEach((c,i)=>u[o+i]=c.charCodeAt(0));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,r,true);d.setUint32(28,r,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);u.fill(128,44);const v=document.createElement('audio');v.id='tv';v.loop=true;v.src=URL.createObjectURL(new Blob([u],{type:'audio/wav'}));document.body.append(v);return v.play().then(()=>1)})()")
        m.wait(b, "!document.getElementById('tv').paused&&document.getElementById('tv').muted", 'aba muda: <audio> que começa a tocar é silenciado')
        b.eval("document.getElementById('tv').muted=false")
        m.wait(b, "document.getElementById('tv').muted", 'aba muda: reativar o som do elemento não fura o silêncio')

        # call
        a.eval("voiceStart8()")
        m.wait(a, "V8.on&&V8.stream&&!V8.joining", 'principal entra na call', 12)
        m.wait(b, "M6.state.call.on", 'estado da call chega à outra aba')
        m.espera(.6)
        check(b.eval("!V8.on&&!V8.stream&&(window.__gum||[]).length===0&&V8.peers.size===0"), 'aba muda não entra na call nem abre o microfone', b.eval("JSON.stringify({on:V8.on,g:(window.__gum||[]).length})"))
        mesa(m, b)
        m.wait(b, "/outra aba/i.test(document.getElementById('mbCall').textContent)&&document.getElementById('vcHere')", 'barra da call avisa "outra aba"')
        g = a.eval("window.__gum")
        au = (g or [{}])[0].get('audio', {})
        check(au.get('echoCancellation') is True and au.get('noiseSuppression') is True and au.get('autoGainControl') is True and g[0].get('video') is False, 'getUserMedia com cancelamento de eco, ruído e ganho', str(g))
        s = a.eval("(()=>{const t=V8.stream.getAudioTracks()[0],s=t.getSettings();return {ec:s.echoCancellation,ns:s.noiseSuppression,ag:s.autoGainControl,id:t.id,els:[...document.querySelectorAll('audio,video')].filter(e=>e.srcObject&&e.srcObject.getTracks().some(x=>x.id===t.id||x.kind==='audio'&&x.label===t.label)).length}})()")
        check(s['ec'] is True and s['ns'] is True and s['ag'] is True, 'trilha do microfone realmente com os três filtros', str(s))
        check(s['els'] == 0, 'o próprio microfone não está em nenhum elemento de áudio', str(s))
        a.eval("voiceMute8(true)")
        shot(b, 'desk-aba-muda-mesa')
        sem_estouro(b, 'aba muda (computador)')
        # assumir com clique de verdade
        b.call('Page.bringToFront')
        clicar(b, '#abaAudioBtn')
        m.wait(b, A + "==='owner'&&!document.getElementById('abaAudio')", 'clique no banner assume o áudio')
        m.wait(b, "/som agora toca nesta aba/i.test(document.getElementById('toast').textContent)", 'quem assume recebe a confirmação', 4)
        m.wait(a, A + "==='other'&&document.getElementById('abaAudio')", 'a antiga fica muda e ganha o banner')
        m.wait(b, "V8.on&&V8.stream&&!V8.joining", 'a call passa para a aba nova', 12)
        m.wait(b, "V8.muted===true", 'quem estava mudo continua mudo na transferência')
        check(a.eval("!V8.on&&!V8.stream&&M6.state.call.on===true"), 'a antiga solta o microfone sem encerrar a call da mesa', a.eval("JSON.stringify({on:V8.on,c:M6.state.call})"))
        check(b.eval("M6.state.call.on===true&&A5.out.gain.value>.8&&document.getElementById('tv').muted===false"), 'a nova ganha o som de volta (WebAudio e elementos)')

        # transmitir só o áudio: a própria aba fica fora da captura, e a outra aba minha não ouve de volta
        r = b.eval("""(async()=>{const md=navigator.mediaDevices,o=md.getDisplayMedia;let got=null;md.getDisplayMedia=c=>{got=c;return Promise.reject(new Error('teste'))};await T3.screenStart(true);md.getDisplayMedia=o;return got})()""")
        check(bool(r) and r.get('selfBrowserSurface') == 'exclude' and r.get('audio', {}).get('restrictOwnAudio') is True, 'captura de áudio exclui a própria aba', str(r))
        a.eval("scMsg28({k:'start',from:uid3(),fs:'outraaba',name:'Mestre',audio:1,since:Date.now()});scMsg28({k:'offer',from:uid3(),fs:'x',ts:'zzz',sdp:{}})")
        check(a.eval("!SC28.view&&!document.getElementById('sc28')&&SC28.sharer!==uid3()"), 'a transmissão da minha outra aba não é tocada aqui (sem retorno)')
        # fechar a principal
        m.drop(b)
        m.wait(a, A + "==='owner'&&!document.getElementById('abaAudio')", 'fechou a principal: a outra assume sozinha', 8)
        m.wait(a, "V8.on&&V8.stream", 'e volta para a call', 12)
        check(a.eval("A5.out.gain.value>.8"), 'som religado na aba herdeira')

        # recarregar a principal (F5): continua principal, a muda continua muda
        c = abrir(m, br, url, 'master', limpa=False)
        m.wait(c, A + "==='other'", 'nova aba muda antes do F5')
        a.loaded = False
        a.call('Page.reload')
        time.sleep(.4)
        entrar(a)
        m.wait(a, A + "==='owner'", 'principal recarregada retoma o áudio', 10)
        m.espera(2)
        check(c.eval(A) == 'other', 'depois do F5 só há uma principal', '%s %s' % (a.eval(A), c.eval(A)))
        # atualização forçada (location.replace) com a principal
        a.loaded = False
        a.eval("setTimeout(()=>{const u=new URL(location.href);u.searchParams.set('u','x1');location.replace(u)},20)")
        time.sleep(.6)
        entrar(a)
        m.wait(a, A + "==='owner'", 'atualização forçada: a principal retoma', 10)
        m.espera(1.5)
        check(c.eval(A) == 'other', 'após a atualização forçada continua uma só principal', c.eval(A))

        # principal travada (a linha principal presa por 25 s: não responde a nada)
        d = abrir(m, br, url, 'master', limpa=False)
        m.wait(d, A + "==='other'", 'nova aba muda antes do travamento')
        a.eval("setTimeout(()=>{const t=Date.now();while(Date.now()-t<14000);},30)")
        m.frozen.add(a)
        time.sleep(.3)
        d.call('Page.bringToFront')
        d.eval("window.dispatchEvent(new Event('focus'))")
        m.wait(d, A + "==='owner'&&!document.getElementById('abaAudio')", 'principal travada: a aba à vista assume', 9)
        time.sleep(11)
        m.frozen.discard(a)
        m.wait(a, A + "==='other'", 'a que travou volta muda', 10)
        m.espera(1)
        check([x.eval(A) for x in (a, c, d)].count('owner') == 1, 'três abas, exatamente uma principal', str([x.eval(A) for x in (a, c, d)]))
        m.drop(d); m.drop(c)
        m.wait(a, A + "==='owner'&&!document.getElementById('abaAudio')", 'sobrou uma aba: sem banner', 10)
        # assumir justamente enquanto a aba herda a vez, e outra assumir depois: nunca duas principais
        e1 = abrir(m, br, url, 'master', limpa=False)
        e2 = abrir(m, br, url, 'master', limpa=False)
        m.wait(e1, A + "==='other'", 'herança: duas abas mudas', quiet=True)
        m.drop(a)
        m.wait(e1, A + "==='grace'||" + A + "==='owner'", 'herança: a primeira da fila recebe a vez', 8)
        e1.eval("T3.abaAudio.takeover()")
        m.wait(e1, A + "==='owner'", 'herança: assumir na hora')
        e2.eval("T3.abaAudio.takeover()")
        m.wait(e2, A + "==='owner'", 'herança: a outra assume depois')
        m.wait(e1, A + "==='other'", 'herança: quem assumiu durante a espera também cede')
        for x in m.pages:
            erros(x, 'abas')
    finally:
        br.close()

    # reservas: sem navigator.locks (BroadcastChannel) e sem os dois (evento storage)
    for nome, extra in (('sem locks', 'window.__semLocks=1'), ('sem locks nem BroadcastChannel', 'window.__semLocks=1;window.__semBC=1')):
        br = Browser()
        m = Mundo()
        try:
            a = abrir(m, br, url, 'master', extra=extra)
            m.wait(a, A + "==='owner'&&!document.getElementById('abaAudio')", nome + ': aba sozinha é a dona')
            b = abrir(m, br, url, 'master', extra=extra, limpa=False)
            m.wait(b, A + "==='other'&&document.getElementById('abaAudio')", nome + ': segunda aba muda')
            m.espera(2.5)
            check(a.eval(A) == 'owner' and b.eval(A) == 'other', nome + ': uma só principal', '%s %s' % (a.eval(A), b.eval(A)))
            b.call('Page.bringToFront'); clicar(b, '#abaAudioBtn')
            m.wait(b, A + "==='owner'", nome + ': assumir')
            m.wait(a, A + "==='other'", nome + ': a antiga cede')
            m.drop(b)
            m.wait(a, A + "==='owner'&&!document.getElementById('abaAudio')", nome + ': fechou a principal, a outra assume', 16)
            a.loaded = False
            a.call('Page.reload'); time.sleep(.4); entrar(a)
            m.wait(a, A + "==='owner'", nome + ': aba sozinha recarregada continua com som', 8)
            erros(a, nome)
        finally:
            br.close()


# =====================================================================  música
def snapshot(pg):
    return pg.eval("({campaign_store:__fake.db.campaign_store,campaign_blobs:__fake.db.campaign_blobs})")


D = "T3.musica.debug()"
LIVRE = "!T3.musica.upload().busy"
AVISO = "/%s/i.test(document.getElementById('toast').textContent)"
SEM_GRAVAR = "window.__sp=stPut6;stPut6=(k,...r)=>k==='state'?Promise.reject(new Error('rede de teste')):__sp(k,...r);true"
SOLTAR = """((sel)=>{const dt=new DataTransfer();dt.items.add(new File(['x'],'solto.txt'));const t=document.querySelector(sel);
  const o=new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true});t.dispatchEvent(o);
  const d=new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true});t.dispatchEvent(d);return [o.defaultPrevented,d.defaultPrevented]})"""


def enviar(m, a, paths, nome):
    arquivos(a, '#mxFile', paths)
    m.wait(a, "document.querySelector('#modalWrap.open .mx-files input[data-i]')", nome, 10)
    a.eval("document.getElementById('modalConfirm').click()")


def t_musica_lacunas(m, a, p, f):
    mesa(m, a, 'musica'); mesa(m, p, 'musica')
    m.wait(a, LIVRE, 'livre', quiet=True)
    # mais de 20 arquivos de uma vez: avisa quantos ficaram de fora
    t = a.eval("T3.musica.pick(Array.from({length:22},(_,i)=>new File(['x'],'n'+i+'.txt'))).then(()=>document.getElementById('modalBody').innerText)")
    check('2 ficaram de fora' in t and t.count('Não será enviado') == 20, 'mais de 20 arquivos: avisa o que ficou de fora', t[:300])
    a.eval("closeModal()")
    # soltar arquivo em qualquer ponto da aba: não navega para o arquivo
    r = a.eval(SOLTAR + "('#mesaMusic .mx-now')")
    m.wait(a, "document.querySelector('#modalWrap.open')&&/solto\\.txt/.test(document.getElementById('modalBody').innerText)", 'arquivo solto fora da área de envio é aceito')
    check(r == [True, True], 'soltar fora da área não abre o arquivo no navegador', str(r))
    a.eval("closeModal()")
    r = p.eval(SOLTAR + "('#mesaMusic .mx-now')")
    m.espera(.5)
    check(r[0] and r[1] and p.eval("!document.querySelector('#modalWrap.open')"), 'jogador soltando arquivo: nada acontece', str(r))
    # erro de envio pode ser dispensado
    a.eval("__fake.failBlob=9")
    enviar(m, a, [f['curta']], 'confirmar envio que vai falhar')
    m.wait(a, "document.querySelector('#mesaMusic [data-a=dismiss]')", 'erro de envio com "Dispensar"', 25)
    a.eval("__fake.failBlob=0;document.querySelector('[data-a=dismiss]').click()")
    m.wait(a, "!document.querySelector('#mesaMusic .mx-upst')&&document.activeElement.dataset.a==='add'", 'dispensar limpa o erro e devolve o foco')
    # cancelar depois de uma faixa pronta: o aviso diz o que ficou
    n = a.eval("M6.state.playlist.length")
    a.eval("__fake.latency=700")
    enviar(m, a, [f['curta'], f['iv']], 'confirmar envio que será cancelado')
    m.wait(a, "M6.state.playlist.length===%d&&document.querySelector('#mesaMusic [data-a=cancel]')" % (n + 1), 'primeira faixa pronta', 20)
    a.eval("document.querySelector('#mesaMusic [data-a=cancel]').click()")
    m.wait(a, LIVRE + "&&" + AVISO % 'cancelado.*já enviada continua', 'cancelar avisa que a faixa pronta continua', 15)
    a.eval("__fake.latency=4")
    check(a.eval("M6.state.playlist.length") == n + 1, 'a segunda não entrou', a.eval("M6.state.playlist.length"))
    # a mesa não grava: o envio não finge que deu certo
    a.eval(SEM_GRAVAR)
    enviar(m, a, [f['curta']], 'confirmar envio sem gravação da mesa')
    m.wait(a, LIVRE + "&&" + AVISO % 'não consegui confirmar', 'envio sem gravação da playlist é avisado', 20)
    anotado = "(()=>{const f=M6.state.playlist.filter(t=>t.f).pop().f.k;return JSON.parse(localStorage.getItem('tulpa_aud_pend_camp-1')||'[]').some(x=>x.k===f)})()"
    check(a.eval(anotado), 'o arquivo fica anotado para conferência', a.eval("localStorage.getItem('tulpa_aud_pend_camp-1')"))
    a.eval("stPut6=__sp;T3.music.loop('one');true")
    m.espera(1)
    # excluir sem conseguir gravar a mesa: o arquivo não é apagado antes da hora
    alvo = a.eval("(()=>{const t=M6.state.playlist.filter(t=>t.f).pop();return {id:t.id,k:t.f.k}})()")
    tem = "__fake.db.campaign_blobs.some(b=>b.key.includes('%s'))" % alvo['k']
    check(a.eval(tem), 'faixa de teste está no banco')
    a.eval(SEM_GRAVAR)
    a.eval("T3.musica.remove('%s')" % alvo['id'])
    m.espera(1.5)
    check(a.eval(tem), 'mesa não gravada: o arquivo continua no banco')
    check(a.eval("JSON.parse(localStorage.getItem('tulpa_aud_pend_camp-1')||'[]').some(x=>x.k==='%s')" % alvo['k']), 'exclusão pendente anotada')
    a.eval("stPut6=__sp;T3.music.play(M6.state.playlist.find(t=>t.f).id);true")
    m.wait(a, "!" + tem, 'gravou de novo: o arquivo pendente é apagado', 12)
    a.eval("T3.music.stop()")
    m.wait(p, "M6.state.music===null", 'parada', quiet=True)


def t_musica(url, f):
    print('== musica', flush=True)
    br_m, br_p = Browser(), Browser()
    m = Mundo()
    try:
        # estado antigo salvo com vídeos: não pode quebrar nem ser apagado
        antigo = {"campaign_store": [{"id": "st-1", "campaign_id": "camp-1", "key": "state", "kind": "state", "audience": None, "created_by": "u-gm",
                   "created_at": "2026-01-01T00:00:00Z", "updated_at": "2026-01-01T00:00:00Z",
                   "value": {"v": 1, "rev": 7, "speaker": {"mode": "narrator", "charId": None}, "map": None, "mapCfg": {},
                             "tokens": [{"id": "tk-1", "charId": "ch-1", "x": 3, "y": 3}], "cam": {"x": .5, "y": .5, "z": 1}, "fog": {"on": False, "open": []},
                             "music": {"vid": "dQw4w9WgXcQ", "title": "Faixa velha", "playing": True, "pos": 0, "ts": 1700000000000},
                             "playlist": [{"id": "old1", "vid": "dQw4w9WgXcQ", "title": "Tema antigo", "moment": "Combate"}, {"id": "old2", "vid": "aaaaaaaaaaa", "title": "Pausa antiga", "moment": "Intervalo"}],
                             "pause": {"on": False, "since": 0}, "call": {"on": False, "id": "", "whisper": None}}}], "campaign_blobs": []}
        a = abrir(m, br_m, url, 'master', seed=antigo)
        p = abrir(m, br_p, url, 'player', seed=antigo)
        mesa(m, a, 'musica'); mesa(m, p, 'musica')
        m.wait(a, "document.querySelector('#mesaMusic .mx-old')", 'faixas antigas aparecem separadas para o Mestre')
        d0 = a.eval("({n:M6.state.playlist.length,m:!!M6.state.music,w:wantMusic6()===null,t:document.getElementById('mesaMusic').textContent,p:!document.querySelector('#mesaMusic [data-a=play]')})")
        check(d0['n'] == 2 and d0['m'] and d0['w'] and 'Nada tocando' in d0['t'] and d0['p'], 'dados antigos preservados, sem tocar', str(d0))
        check('Guardadas: 0 KB de' in d0['t'], 'sem arquivos: 0 KB guardados', d0['t'][:600])
        check(not p.eval("!!document.querySelector('#mesaMusic .mx-old,#mesaMusic [data-a=add],#mesaMusic #mxUrl')"), 'jogador não vê envio, link nem faixas antigas')
        a.eval("togglePause6(true)")
        m.wait(p, "M6.state.pause.on&&MU6.synth", 'Intervalo com faixa antiga cai na caixinha de música')
        a.eval("togglePause6(false)")
        m.wait(p, "!M6.state.pause.on&&!MU6.synth", 'fim do Intervalo')
        shot(a, 'desk-musica-antigas')

        # envio: recusas e confirmação
        arquivos(a, '#mxFile', [f['longa'], f['curta'], f['grande'], f['txt'], f['falso']])
        m.wait(a, "document.getElementById('modalWrap').classList.contains('open')&&document.querySelector('.mx-files')", 'confirmação antes de enviar', 20)
        t = a.eval("document.getElementById('modalBody').innerText")
        check(t.count('Não será enviado') == 3 and 'passa de 8,0 MB' in t and 'formato não aceito' in t and 'não consegue tocar' in t and 'no banco da campanha' in t, 'recusas e aviso de espaço', t)
        check(a.eval("__fake.db.campaign_blobs.length===0"), 'nada enviado antes de confirmar')
        shot(a, 'desk-musica-confirmar')
        sem_estouro(a, 'confirmação de envio')
        # falha no envio: nada pela metade
        a.eval("document.getElementById('mxMom').value='Combate';__fake.failBlob=9;document.getElementById('modalConfirm').click()")
        m.wait(a, "!T3.musica.upload().busy&&document.querySelector('#mesaMusic .mx-upst.err')", 'falha de envio avisada com "tentar de novo"', 25)
        check(a.eval("__fake.db.campaign_blobs.length===0&&M6.state.playlist.length===2&&/demorou demais/.test(document.querySelector('.mx-upst.err').innerText)"), 'sem pedaços órfãos nem faixa fantasma', a.eval("JSON.stringify([__fake.db.campaign_blobs.length,M6.state.playlist.length,(document.querySelector('.mx-upst')||{}).innerText])"))
        shot(a, 'desk-musica-falha')
        a.eval("__fake.failBlob=0;document.querySelector('[data-a=again]').click()")
        m.wait(a, "!T3.musica.upload().busy&&M6.state.playlist.length===4", 'tentar de novo envia as duas', 25)
        info = a.eval("(()=>{const pl=M6.state.playlist.filter(t=>t.f);return {pl:pl.map(t=>({id:t.id,title:t.title,moment:t.moment,f:t.f})),keys:__fake.db.campaign_blobs.map(b=>b.key),aud:__fake.db.campaign_blobs.every(b=>b.audience==null),state:JSON.stringify(__fake.db.campaign_store.find(r=>r.key==='state').value).length,pend:localStorage.getItem('tulpa_aud_pend_camp-1')}})()")
        longa = [x for x in info['pl'] if 'porao' in x['title']][0]
        curta = [x for x in info['pl'] if 'Combate' in x['title']][0]
        check(longa['f']['n'] == 2 and curta['f']['n'] == 1 and len(info['keys']) == 3 and all(k.startswith('aud:') for k in info['keys']) and info['aud'], 'pedaços em campaign_blobs, legíveis pela campanha', str(info['keys']))
        check(abs(longa['f']['d'] - 70) < .3 and abs(curta['f']['d'] - 9) < .3 and longa['moment'] == 'Combate', 'duração e momento gravados', str(info['pl']))
        check(info['state'] < 2500, 'estado da mesa continua leve (só metadados)', info['state'])
        check(info['pend'] in ('[]', None), 'sem envio pendente anotado', info['pend'])
        check(a.eval("__fake.stats.byTable['campaign_blobs:select']||0") == 0, 'o Mestre não baixa o que acabou de enviar')

        L, C = json.dumps(longa['id']), json.dumps(curta['id'])
        m.wait(p, "M6.state.playlist.length===4", 'playlist chega ao jogador')
        # tocar (com o download do jogador demorado: ele tem de entrar na posição certa)
        p.eval("__fake.latency=2500")
        a.eval("document.querySelector('[data-a=play][data-id=%s]').click()" % L.replace('"', '\\"'))
        m.wait(p, "/⬇ [0-9]+%/.test(document.getElementById('mbNow').textContent)&&/Baixando/.test(document.getElementById('mesaMusic').textContent)", 'andamento do download visível', 8)
        m.wait(a, D + ".cur&&!%s.cur.paused&&%s.cur.t>.3" % (D, D), 'Mestre toca', 12)
        m.wait(p, D + ".cur&&!%s.cur.paused&&%s.cur.t>.3&&%s.cur.tid===%s" % (D, D, D, L), 'jogador baixa e toca a mesma faixa', 15)
        p.eval("__fake.latency=4")
        m.espera(1.5)
        ta, tp = a.eval(D + '.cur.t'), p.eval(D + '.cur.t')
        check(abs(ta - tp) < 1.0 and tp > 2.5, 'posição sincronizada depois do download demorado', '%.2f x %.2f' % (ta, tp))
        check(p.eval("T3.musica.cache.keys().then(k=>k.some(x=>x.endsWith('/%s')))" % longa['f']['k']), 'faixa guardada no IndexedDB do jogador')
        check(p.eval("T3.musica.cache.persistent()"), 'IndexedDB disponível')
        check(p.eval("__fake.db.campaign_blobs.length===3"), 'blobs relayados (leitura do jogador)')
        n_sel = p.eval("__fake.stats.byTable['campaign_blobs:select']||0")
        check(n_sel == 2, 'baixou uma vez (2 pedaços)', n_sel)
        # pausa
        a.eval("document.querySelector('[data-a=toggle]').click()")
        m.wait(p, "!M6.state.music.playing&&%s.cur.paused" % D, 'pausar para todos')
        m.espera(.6)
        pa, pp, st = a.eval(D + '.cur.t'), p.eval(D + '.cur.t'), a.eval('M6.state.music.pos')
        check(abs(pa - st) < .6 and abs(pp - st) < .6, 'pausa na mesma posição', '%s %s %s' % (pa, pp, st))
        a.eval("document.querySelector('[data-a=toggle]').click()")
        m.wait(p, "M6.state.music.playing&&!%s.cur.paused&&%s.cur.t>%f" % (D, D, st - .2), 'retomar continua de onde parou')
        # posição
        a.eval("(()=>{const r=document.querySelector('[data-k=seek]');r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()")
        m.wait(p, "%s.cur.t>39.5&&%s.cur.t<44" % (D, D), 'mudar a posição vale para o jogador')
        # volume por faixa + volume do aparelho
        a.eval("(()=>{const r=document.querySelector('[data-a=tvol][data-id=%s]');r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()" % L.replace('"', '\\"'))
        m.wait(p, "Math.abs(%s.cur.vol-.6*.4)<.02" % D, 'volume da faixa (Mestre) x volume do aparelho')
        p.eval("(()=>{const r=document.querySelector('#mesaMusic [data-a=dev]');r.value=30;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()")
        m.wait(p, "Math.abs(%s.cur.vol-.3*.4)<.02" % D, 'volume só do aparelho')
        p.eval("document.querySelector('#mesaMusic [data-a=mute]').click()")
        m.wait(p, "%s.cur.muted&&musicMuted6()" % D, 'mudo local')
        check(a.eval("!%s.cur.muted&&Math.abs(%s.cur.vol-.6*.4)<.02" % (D, D)), 'o mudo do jogador não afeta o Mestre')
        p.eval("document.querySelector('#mesaMusic [data-a=mute]').click()")
        # repetição
        check(a.eval(D + '.cur.loop===true'), 'repetir a faixa é o padrão')
        shot(a, 'desk-musica-mestre')
        shot(p, 'desk-musica-jogador')
        sem_estouro(a, 'aba Música (Mestre)'); sem_estouro(p, 'aba Música (jogador)')
        # crossfade
        a.eval("T3.music.play(%s)" % C)
        m.wait(p, "%s.decks.filter(d=>d.src&&!d.paused).length===2" % D, 'transição: duas faixas soando juntas', 12)
        m.espera(.7)
        v = p.eval(D + ".decks.map(d=>d.vol)")
        check(all(x > .005 for x in v), 'transição suave: as duas com volume intermediário', v)
        m.wait(p, "%s.decks.filter(d=>d.src).length===1&&%s.cur.tid===%s&&%s.decks.filter(d=>d.url).length===1" % (D, D, C, D), 'a antiga sai e o endereço temporário é liberado', 8)
        # lista: avança sozinha
        a.eval("(()=>{const s=document.querySelector('[data-a=loop]');s.value='all';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
        m.wait(p, "M6.state.music.loop==='all'&&!%s.cur.loop" % D, 'modo "tocar a lista"')
        a.eval("T3.music.seek(5)")
        m.wait(a, "M6.state.music.tid===%s" % L, 'lista: passa sozinha para a próxima (aparelho do Mestre)', 12)
        m.wait(p, "%s.cur&&%s.cur.tid===%s&&!%s.cur.paused" % (D, D, L, D), 'jogador acompanha a próxima', 12)
        # uma vez
        a.eval("T3.music.loop('off');T3.music.play(%s)" % C)
        m.wait(a, "%s.cur&&%s.cur.tid===%s&&!%s.cur.paused" % (D, D, C, D), 'tocar uma vez', 12)
        a.eval("T3.music.seek(7)")
        m.wait(a, "M6.state.music.playing===false", 'tocar uma vez: para no fim', 10)
        m.wait(p, "M6.state.music.playing===false&&(!%s.cur||%s.cur.paused)" % (D, D), 'jogador também para')
        a.eval("T3.music.loop('one');T3.music.play(%s)" % L)
        m.wait(p, "%s.cur&&%s.cur.tid===%s&&!%s.cur.paused" % (D, D, L, D), 'volta a repetir', 12)
        a.eval("T3.music.seek(33)")
        m.wait(p, "%s.cur.t>32.5" % D, 'seek antes do F5')

        # entra no meio / recarrega: posição certa e sem baixar de novo
        p.eval("localStorage.setItem('__fake_seed',JSON.stringify(%s))" % json.dumps(snapshot(a)))
        p.loaded = False; p.call('Page.reload'); time.sleep(.4); entrar(p); mesa(m, p, 'musica')
        m.wait(p, "%s.cur&&!%s.cur.paused&&%s.cur.t>33" % (D, D, D), 'recarregou: entra na faixa certa', 15)
        m.espera(1)
        ta, tp = a.eval(D + '.cur.t'), p.eval(D + '.cur.t')
        check(abs(ta - tp) < 1.2, 'recarregou: entra na posição certa', '%.2f x %.2f' % (ta, tp))
        check((p.eval("__fake.stats.byTable['campaign_blobs:select']||0")) == 0, 'cache: nenhum download depois de recarregar', p.eval("__fake.stats.byTable['campaign_blobs:select']"))
        erros(p, 'jogador após F5')

        # intervalo com faixa
        arquivos(a, '#mxFile', [f['iv']])
        m.wait(a, "document.querySelector('#modalWrap.open .mx-files input[data-i]')", 'confirmar faixa do Intervalo', 10)
        a.eval("document.getElementById('mxMom').value='Intervalo';document.getElementById('modalConfirm').click()")
        m.wait(a, "!T3.musica.upload().busy&&M6.state.playlist.length===5", 'enviada', 15)
        a.eval("togglePause6(true)")
        m.wait(p, "%s.cur&&!%s.cur.paused&&wantMusic6().wait&&%s.cur.key==='f:'+wantMusic6().f.k&&!MU6.synth" % (D, D, D), 'Intervalo toca a faixa de espera', 15)
        a.eval("togglePause6(false)")
        m.wait(p, "%s.cur&&%s.cur.tid===%s&&!%s.cur.paused" % (D, D, L, D), 'fim do Intervalo volta à música', 12)
        # ambiente e caixinha
        a.eval("document.querySelector('[data-a=amb][data-id=rain]').click()")
        m.wait(p, "T3.ambient.state().id==='rain'&&!%s.decks.some(d=>d.src)" % D, 'ambiente sem arquivo substitui a faixa', 8)
        a.eval("document.querySelector('[data-a=box]').click()")
        m.wait(p, "MU6.synth&&!T3.ambient.state().id", 'caixinha de música', 8)
        a.eval("document.querySelector('[data-a=stop]').click()")
        m.wait(p, "!MU6.synth&&M6.state.music===null", 'parar')

        # aba muda não toca nem baixa; ao assumir entra no ponto
        a.eval("T3.music.play(%s)" % L)
        m.wait(p, "%s.cur&&!%s.cur.paused" % (D, D), 'tocando antes da segunda aba', 12)
        p2 = abrir(m, br_p, url, 'player', limpa=False, seed=snapshot(a))
        m.wait(p2, A + "==='other'", 'segunda aba do jogador muda')
        mesa(m, p2, 'musica')
        m.espera(1.5)
        check(p2.eval("!%s.decks.some(d=>d.src)&&(__fake.stats.byTable['campaign_blobs:select']||0)===0&&/outra aba/.test(document.getElementById('mesaMusic').innerText)" % D), 'aba muda não carrega áudio e explica')
        p2.call('Page.bringToFront'); clicar(p2, '#abaAudioBtn')
        m.wait(p2, "%s.cur&&!%s.cur.paused&&!%s.cur.muted" % (D, D, D), 'assumiu: toca na posição', 10)
        m.wait(p, "!%s.decks.some(d=>d.src)" % D, 'a outra solta os tocadores')
        m.espera(.8)
        check(abs(a.eval(D + '.cur.t') - p2.eval(D + '.cur.t')) < 1.2, 'posição após assumir', '%s %s' % (a.eval(D + '.cur.t'), p2.eval(D + '.cur.t')))
        erros(p2, 'segunda aba'); m.drop(p2)
        m.wait(p, "%s.cur&&!%s.cur.paused" % (D, D), 'fechou a principal: a primeira volta a tocar', 10)

        # autoplay bloqueado
        p.eval("(()=>{const o=HTMLMediaElement.prototype.play;window.__play=o;HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('x','NotAllowedError'))}})()")
        a.eval("T3.music.play(%s)" % C)
        m.wait(p, "MU6.blocked&&document.querySelector('#mesaMusic [data-a=unlock]:not([hidden])')&&document.querySelector('#audioGate.show')", 'autoplay bloqueado: botão para liberar o som', 12)
        shot(p, 'desk-musica-bloqueado')
        p.eval("HTMLMediaElement.prototype.play=window.__play")
        clicar(p, '#audioGate')
        m.wait(p, "!MU6.blocked&&%s.cur&&!%s.cur.paused" % (D, D), 'um toque libera e toca', 10)

        # download falho: aviso e "tentar de novo"
        a.eval("T3.music.stop()")
        m.wait(p, "M6.state.music===null", 'parada')
        p.eval("(async()=>{const k=M6.state.playlist.find(t=>t.id===%s).f.k;window.__bk=__fake.db.campaign_blobs.filter(b=>b.key.includes(k));__fake.db.campaign_blobs=__fake.db.campaign_blobs;for(const b of __bk)__fake.db.campaign_blobs.splice(__fake.db.campaign_blobs.indexOf(b),1);const r=indexedDB.open('tulpa-audio');await new Promise(ok=>r.onsuccess=ok);const t=r.result.transaction('f','readwrite');t.objectStore('f').delete('camp-1/'+k);await new Promise(ok=>t.oncomplete=ok)})()" % L)
        a.eval("T3.music.play(%s)" % L)
        m.wait(p, "MU6.err&&/não toca neste aparelho/.test(document.getElementById('mbNow').textContent)&&document.querySelector('#mesaMusic [data-a=retry]:not([hidden])')", 'download falho avisado, com "tentar de novo"', 15)
        n0 = p.eval("__fake.stats.byTable['campaign_blobs:select']||0")
        a.eval("setState6({speaker:{mode:'narrator',charId:null}})"); m.espera(1.2)
        check(p.eval("__fake.stats.byTable['campaign_blobs:select']||0") == n0, 'outras mudanças da mesa não repetem o download falho')
        p.eval("__fake.db.campaign_blobs.push(...window.__bk);document.querySelector('#mesaMusic [data-a=retry]').click()")
        m.wait(p, "!MU6.err&&%s.cur&&!%s.cur.paused" % (D, D), 'tentar de novo funciona', 12)

        # excluir com confirmação
        a.eval("document.querySelector('[data-a=del][data-id=%s]').click()" % L.replace('"', '\\"'))
        m.wait(a, "document.getElementById('modalWrap').classList.contains('open')&&/sai do banco/.test(document.getElementById('modalBody').innerText)", 'excluir pede confirmação')
        a.eval("document.getElementById('modalCancel').click()")
        check(a.eval("M6.state.playlist.some(t=>t.id===%s)" % L), 'cancelar não exclui')
        a.eval("document.querySelector('[data-a=del][data-id=%s]').click();document.getElementById('modalConfirm').click()" % L.replace('"', '\\"'))
        m.wait(a, "!M6.state.playlist.some(t=>t.id===%s)&&!__fake.db.campaign_blobs.some(b=>b.key.includes('%s'))&&M6.state.music===null" % (L, longa['f']['k']), 'faixa e arquivo excluídos, música parada', 10)
        m.wait(p, "!M6.state.playlist.some(t=>t.id===%s)&&!%s.decks.some(d=>d.src)" % (L, D), 'jogador para')
        m.wait(p, "!M6.state.playlist.some(t=>t.id===%s)" % L, 'ok', quiet=True)
        m.espera(1.2)
        check(p.eval("T3.musica.cache.keys().then(k=>!k.some(x=>x.endsWith('/%s')))" % longa['f']['k']), 'cache do jogador limpo da faixa excluída')
        a.eval("document.querySelector('#mesaMusic .mx-old').open=true;document.querySelector('[data-a=del][data-id=old1]').click();document.getElementById('modalConfirm').click()")
        m.wait(a, "!M6.state.playlist.some(t=>t.id==='old1')&&M6.state.playlist.some(t=>t.id==='old2')", 'faixa antiga só sai quando o Mestre confirma')
        # link direto
        n = a.eval("M6.state.playlist.length")
        check(a.eval("T3.music.add('https://www.exemplo-video.test/watch?v=abc','x','y')") is None and a.eval("M6.state.playlist.length") == n, 'link de página (não é arquivo) é recusado')
        check(bool(a.eval("T3.music.add('https://cdn.exemplo.test/tema.mp3','','Calmaria')")), 'link direto de arquivo aceito')
        # Perseus
        r = a.eval("T3.mesaCommand('toca a música para combate').then(r=>r&&r.html)")
        check(bool(r) and 'Tocando para a mesa' in r, 'Perseus toca pelo momento', r)
        # jogador não grava arquivo (RLS emulado) e o Mestre é o único comandante
        check(p.eval("blobPut6('aud:x:0','AAAA',null).then(()=>false,()=>true)") and p.eval("!T3.music.play(%s)" % C), 'jogador não grava arquivo nem comanda')
        a.eval("T3.music.stop()")

        # webm sem duração no cabeçalho (gravação do navegador)
        d = a.eval("""(async()=>{const c=new AudioContext(),o=c.createOscillator(),dst=c.createMediaStreamDestination();o.connect(dst);o.start();await c.resume();
          const r=new MediaRecorder(dst.stream,{mimeType:'audio/webm'}),parts=[];r.ondataavailable=e=>parts.push(e.data);r.start(200);await new Promise(ok=>setTimeout(ok,2200));
          await new Promise(ok=>{r.onstop=ok;r.stop()});c.close();await T3.musica.pick([new File(parts,'gravado.webm',{type:'audio/webm'})]);return document.getElementById('modalBody').innerText})()""", 40)
        check('gravado.webm' in d and 'Não será enviado' not in d, '.webm gravado é aceito', d)
        a.eval("document.getElementById('modalConfirm').click()")
        m.wait(a, "!T3.musica.upload().busy&&M6.state.playlist.some(t=>t.title==='gravado'&&t.f.d>1)", '.webm: duração descoberta', 15)

        t_musica_lacunas(m, a, p, f)

        # celular
        c = abrir(m, br_p, url, 'player', 390, 844, True, limpa=False, seed=snapshot(a))
        c.call('Page.bringToFront'); mesa(m, c, 'musica')
        m.wait(c, "document.querySelector('#mesaMusic .mx')", 'Música no celular (jogador)')
        m.wait(c, A + "!=='wait'", 'estado', quiet=True)
        shot(c, 'cel-musica-aba-muda'); sem_estouro(c, 'Música no celular, aba muda')
        erros(c, 'celular jogador'); m.drop(c)
        g = abrir(m, br_m, url, 'master', 390, 844, True, limpa=False, seed=snapshot(a))
        g.call('Page.bringToFront'); m.wait(g, A + "==='other'", 'muda'); clicar(g, '#abaAudioBtn'); mesa(m, g, 'musica')
        g.eval("T3.music.play(M6.state.playlist.find(t=>t.f).id)")
        m.wait(g, "%s.cur&&!%s.cur.paused" % (D, D), 'toca no celular', 12)
        m.espera(1)
        shot(g, 'cel-musica-mestre'); sem_estouro(g, 'Música no celular (Mestre)')
        small = g.eval("[...document.querySelectorAll('#mesaMusic button,#mesaMusic select,#mesaMusic summary')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43.5).map(e=>e.outerHTML.slice(0,90))")
        check(not small, 'alvos de 44px na aba Música', small[:4])
        g.eval("document.querySelector('#mesaMusic .mx-list').scrollIntoView()"); shot(g, 'cel-musica-playlist')
        arquivos(g, '#mxFile', [f['curta'], f['grande']])
        m.wait(g, "document.querySelector('#modalWrap.open .mx-files')", 'confirmação no celular', 10)
        shot(g, 'cel-musica-confirmar'); sem_estouro(g, 'confirmação no celular')
        g.eval("closeModal()")
        erros(g, 'celular Mestre')
        erros(a, 'Mestre'); erros(p, 'jogador', ignora=('[T6] música',))
        m.drop(g)

        # sem IndexedDB (janela anônima antiga): memória
        s = abrir(m, br_p, url, 'player', limpa=False, extra='window.__semIDB=1', seed=snapshot(a))
        s.call('Page.bringToFront'); m.wait(s, A + "!=='wait'", 'estado', quiet=True)
        s.eval("T3.abaAudio.takeover()")
        a.eval("T3.music.play(M6.state.playlist.find(t=>t.f).id)")
        m.wait(s, "%s.cur&&!%s.cur.paused&&T3.musica.cache.persistent()===false" % (D, D), 'sem IndexedDB: toca guardando na memória', 15)
        erros(s, 'sem IndexedDB')
    finally:
        br_m.close(); br_p.close()


# =====================================================================  mão
def t_mao(url):
    print('== mao', flush=True)
    br_m, br_p = Browser(), Browser()
    m = Mundo()
    card = "document.querySelector('#maoAlerta .ma-card')"
    try:
        a = abrir(m, br_m, url, 'master')
        a.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'no-preference'}]})
        p = abrir(m, br_p, url, 'player')
        mesa(m, a); mesa(m, p)
        m.wait(p, "document.getElementById('handBtn')", 'botão Levantar a Mão')
        check(not a.eval(card), 'sem aviso antes')
        clicar(p, '#handBtn')
        m.wait(a, card, 'aviso grande no Mestre')
        m.espera(1.5)
        i = a.eval("""(()=>{const c=document.querySelector('#maoAlerta .ma-card'),r=c.getBoundingClientRect(),b=c.querySelector('.ma-ok'),br=b.getBoundingClientRect();return {w:r.width,h:r.height,txt:c.innerText,av:!!c.querySelector('.av'),btn:b.textContent,bh:br.height,
          top:document.elementFromPoint(br.left+br.width/2,br.top+br.height/2)===b,live:document.getElementById('maoLive').textContent,al:document.getElementById('maoLive').getAttribute('aria-live'),beeps:HAND13.beeps,focus:document.activeElement.closest('#maoAlerta')?1:0,an:getComputedStyle(document.getElementById('maoAlerta'),'::before').animationName}})()""")
        check(i['w'] >= 340 and i['h'] >= 220 and i['av'] and 'Helena' in i['txt'] and 'Atender / Baixar Mão' in i['btn'] and i['bh'] >= 44 and i['top'], 'cartão grande com avatar, nome e botão', str(i))
        check('levantou a mão' in i['live'] and i['al'] == 'assertive' and i['focus'] == 0, 'anúncio aria-live sem roubar o foco', str(i))
        check(i['beeps'] == 1 and i['an'] == 'ma-pulse', 'um sino e pulso', str(i))
        check(p.eval("!document.getElementById('maoAlerta')&&!document.getElementById('maoLive')&&!!document.querySelector('.hand-badge,.hand-btn.up')&&!HAND13.beeps"), 'jogador só vê o indicador discreto')
        shot(a, 'desk-mao-mesa'); shot(p, 'desk-mao-jogador'); sem_estouro(a, 'aviso na Mesa')
        a.eval("for(let i=0;i<6;i++){handPaint13();renderTable()}")
        m.espera(2.2)
        check(a.eval("HAND13.beeps===1&&document.querySelectorAll('#maoAlerta').length===1"), 'redesenhos não repetem o sino')
        n = a.eval("new Promise(r=>{let n=0;const o=new MutationObserver(x=>n+=x.filter(y=>!(y.target.nodeType===1&&y.target.hasAttribute('data-at'))).length);o.observe(document.getElementById('maoAlerta'),{subtree:true,childList:true,attributes:true});setTimeout(()=>{o.disconnect();r(n)},2100)})")
        check(n < 4, 'aviso parado não se redesenha', n)

        # todas as telas
        a.eval("loadCharacter('ch-1')"); m.wait(a, "viewKey().startsWith('sheet')", 'ficha', quiet=True); m.espera(.5)
        for nome, cmd in (('ficha', ''), ('manual', "document.querySelector('#appRail60 [data-id=manual]').click()"),
                          ('bancada', "document.querySelector('#appRail60 [data-id=bancada]').click()"),
                          ('alteracoes', "T3.bancada.close();T3.sysOpen()"), ('arcade', "document.getElementById('sys29x')?.click();T3.mgOpen()")):
            if cmd:
                a.eval(cmd)
                m.espera(1.6 if nome == 'arcade' else .8)
            v = a.eval("""(()=>{const b=document.querySelector('#maoAlerta .ma-ok');if(!b)return null;const r=b.getBoundingClientRect();const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {ok:t===b,l:r.left,t:r.top,r:r.right,b:r.bottom,top:t&&(t.id||String(t.className))}})()""")
            check(bool(v) and v['ok'] and v['t'] >= 0 and v['r'] <= 1440 and v['b'] <= 900, 'aviso visível e clicável em ' + nome, str(v))
            shot(a, 'desk-mao-' + nome)
        a.eval("T3.mgClose()")
        # a tela continua usável: clicar fora do cartão chega à página
        check(a.eval("(()=>{const e=document.elementFromPoint(120,500);return !!e&&!e.closest('#maoAlerta')})()"), 'não é modal')
        # tela cheia do mapa
        mesa(m, a)
        fs = a.eval("document.getElementById('mapStage').requestFullscreen().then(()=>new Promise(r=>setTimeout(()=>r(!!document.fullscreenElement&&document.getElementById('maoAlerta').parentNode===document.fullscreenElement),150)),()=>'sem')")
        check(fs in (True, 'sem'), 'em tela cheia o aviso vai junto', fs)
        a.eval("document.fullscreenElement&&document.exitFullscreen()"); m.espera(.4)

        # minimizar
        clicar(a, '#maoAlerta .ma-min')
        m.wait(a, "document.querySelector('#maoAlerta.min .ma-pill')&&document.activeElement.classList.contains('ma-pill')", 'minimiza e mantém o foco no selo')
        shot(a, 'desk-mao-minimizado')
        # segunda mão: fila na ordem, reabre e toca de novo (outra mão)
        at = a.eval("Date.now()")
        a.eval("__fake.apply([{type:'pres',channel:'tulpa-mesa-camp-1',key:'u-p2',p:{uid:'u-p2',name:'Rafael',charId:'ch-2',role:'player',at:5,hand:%d}},{type:'bc',channel:'tulpa-mesa-camp-1',event:'m',payload:{t:'hand',on:true,at:%d,from:'u-p2'}}])" % (at, at))
        m.wait(a, "document.querySelectorAll('#maoAlerta .ma-item').length===2&&!document.querySelector('#maoAlerta.min')", 'mão nova reabre o aviso em fila')
        q = a.eval("[...document.querySelectorAll('#maoAlerta .ma-item b')].map(b=>b.textContent)")
        check('Helena' in q[0] and 'Caio' in q[1] and a.eval("HAND13.beeps===2&&!!document.querySelector('#maoAlerta .ma-all')"), 'ordem de quem levantou e segundo sino', str(q))
        shot(a, 'desk-mao-fila')
        o = a.eval("(()=>{const h=document.getElementById('mbHand');if(!h||!h.getClientRects().length)return 'oculta';const q=h.getBoundingClientRect();return [...document.querySelectorAll('#mesaBar button')].filter(b=>!h.contains(b)&&b.getClientRects().length).filter(b=>{const r=b.getBoundingClientRect();return r.left<q.right-1&&r.right>q.left+1&&r.top<q.bottom-1&&r.bottom>q.top+1}).map(b=>b.textContent.trim().slice(0,30))})()")
        check(o == 'oculta' or not o, 'lista de mãos da barra não cobre os botões vizinhos', str(o))
        # F5 do Mestre: volta sem tocar
        a.loaded = False; a.call('Page.reload'); time.sleep(.4); entrar(a)
        p.eval("trackMe6()")  # o Realtime real reenvia a presença de todos a quem entra
        m.wait(a, card, 'depois do F5 o aviso volta', 12)
        m.espera(1.5)
        check(a.eval("!HAND13.beeps&&document.querySelectorAll('#maoAlerta .ma-item').length>=1"), 'F5 não toca o sino de novo para a mesma mão', a.eval("JSON.stringify([HAND13.beeps,HAND13.hands])"))
        # Atender
        clicar(a, '#maoAlerta .ma-item.first .ma-ok')
        m.wait(p, "!M6.myHand&&/Levantar/.test(document.getElementById('handBtn').textContent)", 'Atender baixa a mão no jogador')
        m.espera(5)
        check(a.eval("![...document.querySelectorAll('#maoAlerta .ma-item b')].some(b=>/Helena/.test(b.textContent))"), 'a mão atendida não volta')
        # o jogador baixa sozinho: o aviso some
        clicar(p, '#handBtn')
        m.wait(a, "document.querySelector('#maoAlerta .ma-card')&&[...document.querySelectorAll('.ma-item b')].some(b=>/Helena/.test(b.textContent))", 'levanta de novo')
        check(a.eval("HAND13.beeps>=1"), 'mão nova toca')
        clicar(p, '#handBtn')
        m.wait(a, "![...document.querySelectorAll('#maoAlerta .ma-item b')].some(b=>/Helena/.test(b.textContent))", 'jogador abaixa: some do aviso')

        # sem conexão: ninguém recebe aviso de sucesso falso
        p.eval("M6.live=false")
        clicar(p, '#handBtn')
        m.wait(p, "/Sem conexão/.test(document.getElementById('toast').textContent)", 'jogador sem conexão é avisado de que o Mestre ainda não recebeu', 4)
        check(p.eval("!/foi avisado/.test(document.getElementById('toast').textContent)&&M6.myHand>0"), 'a mão fica levantada para quando reconectar')
        p.eval("M6.live=true;trackMe6();cast6({t:'hand',on:true,at:M6.myHand})")
        m.wait(a, "[...document.querySelectorAll('#maoAlerta .ma-item b')].some(b=>/Helena/.test(b.textContent))", 'reconectou: o Mestre recebe')
        a.eval("M6.live=false")
        a.eval("(()=>{const i=[...document.querySelectorAll('#maoAlerta .ma-item')].find(i=>/Helena/.test(i.textContent));i.querySelector('.ma-ok').click()})()")
        m.espera(.4)
        check(a.eval("/Sem conexão/.test(document.getElementById('toast').textContent)&&[...document.querySelectorAll('#maoAlerta .ma-item b')].some(b=>/Helena/.test(b.textContent))") and p.eval("M6.myHand>0"),
              'Mestre sem conexão: o aviso continua e explica o motivo', a.eval("document.getElementById('toast').textContent"))
        a.eval("M6.live=true")
        clicar(p, '#handBtn')
        m.wait(a, "![...document.querySelectorAll('#maoAlerta .ma-item b')].some(b=>/Helena/.test(b.textContent))", 'baixa depois de reconectar', quiet=True)
        check(a.eval("/aviso grande/.test(T3.ajuda.topics.mesa.h())") and p.eval("!/aviso grande/.test(T3.ajuda.topics.mesa.h())"), 'ajuda da Mesa explica o aviso só para o Mestre')

        # aba muda do Mestre: vê, mas não toca
        b2 = abrir(m, br_m, url, 'master', limpa=False)
        m.wait(b2, A + "==='other'", 'segunda aba do Mestre muda')
        clicar(p, '#handBtn'); p.eval("trackMe6()")
        m.wait(b2, card, 'aba muda também mostra o aviso', 10)
        m.wait(a, "[...document.querySelectorAll('.ma-item b')].some(b=>/Helena/.test(b.textContent))", 'principal mostra', quiet=True)
        m.espera(1)
        check(b2.eval("!HAND13.beeps&&A5.out?A5.out.gain.value===0:!HAND13.beeps"), 'aba muda não toca o sino')
        m.drop(b2)
        a.call('Page.bringToFront')

        # celular + movimento reduzido
        c = abrir(m, br_m, url, 'master', 390, 844, True, limpa=False)
        c.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce'}]})
        c.call('Page.bringToFront'); mesa(m, c)
        p.call('Page.bringToFront'); clicar(p, '#handBtn'); m.espera(.8); clicar(p, '#handBtn'); c.call('Page.bringToFront'); p.eval("trackMe6()")
        m.wait(c, card, 'aviso no celular', 12)
        r = c.eval("(()=>{const q=document.querySelector('.ma-card').getBoundingClientRect();return {l:q.left,r:q.right,t:q.top,b:q.bottom,an:getComputedStyle(document.getElementById('maoAlerta'),'::before').animationName,h:getComputedStyle(document.querySelector('.ma-hand')).animationName,btn:[...document.querySelectorAll('#maoAlerta button')].every(b=>b.getBoundingClientRect().height>=43.5)}})()")
        check(r['l'] >= 15 and r['r'] <= 375.5 and r['t'] >= 0 and r['b'] < 700 and r['btn'], 'celular: dentro da tela, alvos 44px', str(r))
        check(r['an'] == 'none' and r['h'] == 'none', 'movimento reduzido: sem pulso nem aceno', str(r))
        shot(c, 'cel-mao-mesa'); sem_estouro(c, 'aviso no celular')
        c.eval("loadCharacter('ch-1')"); m.espera(1); shot(c, 'cel-mao-ficha'); sem_estouro(c, 'aviso na ficha (celular)')
        clicar(c, '#maoAlerta .ma-min'); m.espera(.4); shot(c, 'cel-mao-minimizado'); sem_estouro(c, 'selo no celular')
        v = c.eval("(()=>{const q=document.querySelector('.ma-pill').getBoundingClientRect(),n=document.getElementById('appRail60').getBoundingClientRect();return {b:q.bottom,nav:n.top,h:q.height}})()")
        check(v['b'] <= v['nav'] + .5 and v['h'] >= 44, 'selo acima da barra de navegação', str(v))
        for x in (a, c, p):
            erros(x, 'mão')
    finally:
        br_m.close(); br_p.close()


# =====================================================================  visual (contraste em estéticas)
CONTRASTE = r"""(sels=>{
 const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});
 const rgba=c=>{x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const over=(t,b)=>[0,1,2].map(i=>t[i]*t[3]+b[i]*(1-t[3])).concat(1);
 const bg=e=>{const st=[];for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);
   /* o painel lateral é pintado em camadas de gradiente (cantos + painel): o fundo do texto é a cor --panel */
   if(p.id==='mesaDock'&&document.body.classList.contains('t3-pal')){st.push(rgba(getComputedStyle(document.body).getPropertyValue('--panel').trim()));break}const c=rgba(s.backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=.999)break}
   if(s.backgroundImage!=='none'){const m=s.backgroundImage.match(/(rgba?\([^)]*\)|#[0-9a-f]{3,8}|color\([^)]*\))/i);if(m){const k=rgba(m[0]);if(k[3]>.6){st.push(k);break}}}}
   let out=rgba(getComputedStyle(document.body).backgroundColor);if(out[3]<1)out=[20,20,20,1];for(let i=st.length-1;i>=0;i--)out=over(st[i],out);return out};
 const bad=[];let n=0;
 for(const sel of sels)for(const e of document.querySelectorAll(sel)){
   if(!e.getClientRects().length||e.disabled)continue;const own=[...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim());if(!own)continue;
   const b=bg(e),f=over(rgba(getComputedStyle(e).color),b),a=lum(f),c=lum(b),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);n++;
   if(r<4.5)bad.push([sel,e.textContent.trim().slice(0,30),+r.toFixed(2)])}
 return {n,bad:bad.slice(0,12)}})"""


def t_visual(url, f):
    print('== visual', flush=True)
    br_m = Browser()
    m = Mundo()
    try:
        a = abrir(m, br_m, url, 'master')
        mesa(m, a, 'musica')
        arquivos(a, '#mxFile', [f['curta'], f['iv']])
        m.wait(a, "document.querySelector('#modalWrap.open .mx-files input[data-i]')", 'enviar', 10)
        a.eval("document.getElementById('modalConfirm').click()")
        m.wait(a, "!T3.musica.upload().busy&&M6.state.playlist.length===2", 'enviadas', 15)
        a.eval("T3.music.play(M6.state.playlist[0].id)")
        at = a.eval('Date.now()')
        for u, n, c in (('u-p1', 'Jogadora Teste', 'ch-1'), ('u-p2', 'Rafael', 'ch-2')):
            a.eval("__fake.apply([{type:'pres',channel:'tulpa-mesa-camp-1',key:'%s',p:{uid:'%s',name:'%s',charId:'%s',role:'player',at:5,hand:%d}},{type:'bc',channel:'tulpa-mesa-camp-1',event:'m',payload:{t:'hand',on:true,at:%d,from:'%s'}}])" % (u, u, n, c, at, at, u))
            at += 10
        m.wait(a, "document.querySelectorAll('.ma-item').length===2", 'duas mãos')
        b = abrir(m, br_m, url, 'master', limpa=False, seed=snapshot(a))
        m.wait(b, A + "==='other'", 'aba muda')
        b.call('Page.bringToFront'); mesa(m, b, 'musica')
        ids = a.eval("(()=>{const l=typeof AE!=='undefined'?AE:(typeof ESTETICAS!=='undefined'?ESTETICAS:null);return l?(Array.isArray(l)?l.map(x=>x.id):Object.keys(l)):[]})()")
        quer = ['', 'cyberpunk', 'frutiger', 'academia', 'webcore']
        temas = ['classico'] + [i for q in quer[1:] for i in ids if q in i.lower()][:6]
        if len(temas) < 3:
            temas = ['classico', 'ae:cyberpunk', 'ae:frutiger-aero', 'ae:dark-academia', 'ae:webcore']
        for t in temas:
            val = '' if t == 'classico' else (t if t.startswith('ae:') else 'ae:' + t)
            for pg in (a, b):
                if val:
                    pg.call('Page.bringToFront')
                    pg.eval("prefs.theme=%s;savePrefs();T3.initTheme();true" % json.dumps(val))
                    pg.frames(3); pg.pause(250)
            a.call('Page.bringToFront'); a.pause(150)
            r = a.eval(CONTRASTE + "(['#maoAlerta h2','#maoAlerta .ma-who b','#maoAlerta .ma-who small','#maoAlerta .ma-who small span','#maoAlerta .btn','#mesaMusic .mx-ttl small','#mesaMusic .mx-ttl b','#mesaMusic .mx-note','#mesaMusic .mx-t b','#mesaMusic .mx-t small','#mesaMusic h4','#mesaMusic h5','#mesaMusic .sub','#mesaMusic label span','#mesaMusic summary','#mesaMusic .mx-quick .btn','#mesaMusic .mx-time span'])")
            check(not r['bad'] and r['n'] > 10, 'contraste >= 4,5 (aviso e Música) em ' + t, str(r))
            ov = a.eval(OVERFLOW_JS)
            check(not ov['bad'] and ov['sw'] <= ov['W'], 'sem estouro em ' + t, str(ov))
            shot(a, 'tema-%s-mestre' % t.replace(':', '-'))
            b.call('Page.bringToFront'); b.pause(150)
            r = b.eval(CONTRASTE + "(['#abaAudio span','#abaAudio b','#mbCall .sub'])")
            check(not r['bad'] and r['n'] >= 2, 'contraste do banner em ' + t, str(r))
            shot(b, 'tema-%s-aba-muda' % t.replace(':', '-'))
        a.call('Page.bringToFront')
        for w in (1100, 900):
            a.viewport(w, 800); a.pause(500)
            for t in ('ae:dark-academia', 'ae:cyberpunk'):
                a.eval("prefs.theme=%s;savePrefs();T3.initTheme();true" % json.dumps(t)); a.pause(250)
                sem_estouro(a, 'barra com mãos em %d (%s)' % (w, t)); shot(a, 'barra-%d-%s' % (w, t.replace(':', '-')))
                fora = a.eval("(()=>{const p=document.querySelector('#mesaDock [data-pane=musica]');if(!p||!p.getClientRects().length)return [];const r=p.getBoundingClientRect();return [...p.querySelectorAll('.mx *')].filter(e=>e.getClientRects().length&&!e.closest('svg')&&e.getBoundingClientRect().right>r.right+1).slice(0,4).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right)+'>'+Math.round(r.right))})()")
                check(not fora, 'nada cortado no painel Música em %d (%s)' % (w, t), str(fora))
        a.viewport(1440, 900)
        for pg in (a, b):
            pg.viewport(390, 844, True)
        b.pause(500)
        shot(b, 'cel-aba-muda-mesa'); sem_estouro(b, 'banner no celular')
        v = b.eval("(()=>{const q=document.getElementById('abaAudioBtn').getBoundingClientRect(),n=document.getElementById('appRail60').getBoundingClientRect();return {l:q.left,r:q.right,b:q.bottom,nav:n.top,h:q.height}})()")
        check(v['b'] <= v['nav'] + .5 and v['h'] >= 44 and v['l'] >= 0 and v['r'] <= 390.5, 'banner acima da barra no celular', str(v))
        b.eval("loadCharacter('ch-1')"); b.pause(600); shot(b, 'cel-aba-muda-ficha'); sem_estouro(b, 'banner na ficha')
        clicar(b, '#abaAudioMin'); b.pause(200)
        v = b.eval("(()=>{const e=document.getElementById('abaAudio'),q=e.getBoundingClientRect(),k=document.getElementById('abaAudioBtn');return {w:q.width,h:q.height,l:k.getAttribute('aria-label'),f:document.activeElement===k}})()")
        check(v['w'] <= 60 and v['h'] >= 44 and 'Mostrar' in (v['l'] or '') and v['f'], 'aviso recolhe para um botão pequeno e acessível', str(v))
        shot(b, 'cel-aba-muda-recolhido')
        clicar(b, '#abaAudioBtn'); b.pause(200)
        check(b.eval(A) == 'other' and b.eval("!document.getElementById('abaAudio').classList.contains('mini')"), 'tocar no botão recolhido só reabre o aviso')
        erros(a, 'visual'); erros(b, 'visual aba 2')
    finally:
        br_m.close()


def main():
    t0 = time.time()
    f = media()
    srv = Server()
    todos = [('abas', lambda: t_abas(srv.url)), ('musica', lambda: t_musica(srv.url, f)), ('mao', lambda: t_mao(srv.url)), ('visual', lambda: t_visual(srv.url, f))]
    so = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else None
    for nome, fn in todos:
        if so and nome != so:
            continue
        t = time.time()
        try:
            fn()
        except Exception as e:
            check(False, 'roteiro %s interrompido' % nome, '%s\n%s' % (e, traceback.format_exc(limit=5)))
        print('   %s: %.1fs' % (nome, time.time() - t), flush=True)
    srv.close()
    ruins = [u for u in REQS if any(k in u.lower() for k in ('youtube', 'youtu.be', 'ytimg', 'googlevideo', 'youtube-nocookie'))]
    check(REQS and not ruins, 'nenhum pedido ao YouTube', str(ruins[:5]))
    print('TULPA · testes da Onda 2')
    print('  pedidos de rede observados : %d (para sites de vídeo: %d)' % (len(REQS), len(ruins)))
    print('  verificações               : %d' % TOTAL[0])
    print('  falhas                     : %d' % len(FALHAS))
    for x in FALHAS:
        print('   x ' + x[:600])
    print('  tempo                      : %.1f s' % (time.time() - t0))
    print('  capturas                   : %s' % SHOTS)
    print('RESULTADO: ' + ('OK' if not FALHAS else 'FALHOU'))
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
