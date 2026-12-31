"""Infra de teste do TULPA RPG sem Node/Playwright (só biblioteca padrão).

- servidor HTTP local do repositório (index.html com Supabase falso no lugar do CDN);
- Microsoft Edge headless controlado por CDP (WebSocket feito à mão);
- coleta de erros de console/exceções.
Nenhum host externo é resolvido (--host-resolver-rules), então a produção nunca é tocada.
"""
import base64, hashlib, http.server, json, mimetypes, os, re, shutil, socket, struct, subprocess, tempfile, threading, time, urllib.parse

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get('TULPA_REPO') or os.path.dirname(AQUI)
# capturas e áudios gerados pelos testes (fora do git: ver tests/.gitignore)
SAIDA = os.environ.get('TULPA_SAIDA') or os.path.join(AQUI, '_saida')
_EDGES = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
          r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
EDGE = os.environ.get('TULPA_EDGE') or next((e for e in _EDGES if os.path.isfile(e)), _EDGES[0])


# ---------------------------------------------------------------- servidor
class _Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        try:
            self.wfile.write(body)
        except OSError:
            pass

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        p = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
        if p == '/__fake/supabase.js':
            with open(os.path.join(AQUI, 'fake_supabase.js'), 'rb') as f:
                return self._send(200, f.read(), 'application/javascript; charset=utf-8')
        if p == '/favicon.ico':
            return self._send(200, b'', 'image/x-icon')
        if p in ('/', ''):
            p = '/index.html'
        full = os.path.normpath(os.path.join(REPO, p.lstrip('/')))
        if not full.startswith(os.path.normpath(REPO)) or not os.path.isfile(full):
            return self._send(404, b'nao encontrado', 'text/plain')
        with open(full, 'rb') as f:
            body = f.read()
        if p == '/index.html':
            s = body.decode('utf-8')
            s = re.sub(r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js@2"></script>',
                       '<script src="/__fake/supabase.js"></script>', s)
            s = re.sub(r'<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>', '', s)
            body = s.encode('utf-8')
        ctype = {'.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
                 '.html': 'text/html; charset=utf-8'}.get(os.path.splitext(full)[1], mimetypes.guess_type(full)[0] or 'application/octet-stream')
        self._send(200, body, ctype)


class _HTTP(http.server.ThreadingHTTPServer):
    request_queue_size = 256  # várias abas pedindo ~100 arquivos: a fila padrão (5) recusava conexões


class Server:
    def __init__(self):
        self.httpd = _HTTP(('127.0.0.1', 0), _Handler)
        self.httpd.daemon_threads = True
        self.httpd.handle_error = lambda *a: None  # o navegador encerra conexões abertas ao fechar
        self.url = 'http://127.0.0.1:%d/' % self.httpd.server_address[1]
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def close(self):
        self.httpd.shutdown()


# ---------------------------------------------------------------- WebSocket / CDP
class _WS:
    def __init__(self, url):
        u = urllib.parse.urlparse(url)
        self.s = socket.create_connection((u.hostname, u.port), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        req = ('GET %s HTTP/1.1\r\nHost: %s:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
               'Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n') % (u.path, u.hostname, u.port, key)
        self.s.sendall(req.encode())
        self.buf = b''
        while b'\r\n\r\n' not in self.buf:
            chunk = self.s.recv(4096)
            if not chunk:
                raise RuntimeError('handshake interrompido')
            self.buf += chunk
        head, self.buf = self.buf.split(b'\r\n\r\n', 1)
        if b' 101 ' not in head.split(b'\r\n')[0]:
            raise RuntimeError('handshake recusado: %r' % head[:200])

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(262144)
            if not chunk:
                raise RuntimeError('conexão fechada')
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text, op=1):
        data = text.encode() if isinstance(text, str) else text
        n = len(data)
        head = bytearray([0x80 | op])
        if n < 126:
            head.append(0x80 | n)
        elif n < 65536:
            head.append(0x80 | 126); head += struct.pack('>H', n)
        else:
            head.append(0x80 | 127); head += struct.pack('>Q', n)
        mask = os.urandom(4)
        head += mask
        if n:
            m = (mask * (n // 4 + 1))[:n]
            data = (int.from_bytes(data, 'big') ^ int.from_bytes(m, 'big')).to_bytes(n, 'big')
        self.s.sendall(bytes(head) + data)

    def recv(self):
        parts = []
        while True:
            b0, b1 = self._read(2)
            fin, op, n = b0 & 0x80, b0 & 0x0f, b1 & 0x7f
            if n == 126:
                n = struct.unpack('>H', self._read(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', self._read(8))[0]
            data = self._read(n)
            if op == 8:
                raise RuntimeError('websocket fechado pelo navegador')
            if op == 9:
                self.send(data, 10); continue
            if op == 10:
                continue
            parts.append(data)
            if fin:
                return b''.join(parts).decode('utf-8', 'replace')


# máquina ocupada: TULPA_FOLGA=3 triplica os prazos de espera (não muda nenhuma verificação)
FOLGA = float(os.environ.get('TULPA_FOLGA') or 1)


class Falha(Exception):
    pass


class Browser:
    def __init__(self, extra=()):
        self.dir = tempfile.mkdtemp(prefix='tulpa-edge-')
        args = [EDGE, '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + self.dir,
                '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
                '--disable-background-networking', '--disable-component-update', '--disable-sync',
                '--hide-scrollbars', '--force-device-scale-factor=1',
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', *extra, 'about:blank']
        self.p = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        pf = os.path.join(self.dir, 'DevToolsActivePort')
        t = time.time()
        while True:
            try:
                with open(pf) as f:  # o Edge pode estar escrevendo neste instante
                    lines = f.read().split()
                if len(lines) >= 2:
                    break
            except OSError:
                pass
            if time.time() - t > 20:
                self.close(); raise RuntimeError('Edge não abriu a porta de depuração')
            time.sleep(0.05)
        self.ws = _WS('ws://127.0.0.1:%s%s' % (lines[0], lines[1]))
        self.n = 0
        self.pages = {}

    def call(self, method, params=None, session=None, timeout=40):
        self.n += 1
        mid = self.n
        msg = {'id': mid, 'method': method, 'params': params or {}}
        if session:
            msg['sessionId'] = session
        self.ws.send(json.dumps(msg))
        self.ws.s.settimeout(timeout)
        while True:
            m = json.loads(self.ws.recv())
            if m.get('id') == mid:
                if 'error' in m:
                    raise Falha('%s: %s' % (method, m['error'].get('message')))
                return m.get('result', {})
            self._event(m)

    def _event(self, m):
        pg = self.pages.get(m.get('sessionId'))
        if pg and 'method' in m:
            pg.on_event(m['method'], m.get('params', {}))

    def page(self):
        tid = self.call('Target.createTarget', {'url': 'about:blank'})['targetId']
        sid = self.call('Target.attachToTarget', {'targetId': tid, 'flatten': True})['sessionId']
        pg = Page(self, tid, sid)
        self.pages[sid] = pg
        for d in ('Page.enable', 'Runtime.enable', 'Log.enable'):
            pg.call(d)
        return pg

    def close(self):
        try:
            self.n += 1
            self.ws.send(json.dumps({'id': self.n, 'method': 'Browser.close'}))
        except Exception:
            pass
        try:
            self.p.wait(timeout=5)
        except Exception:
            subprocess.run(['taskkill', '/T', '/F', '/PID', str(self.p.pid)], capture_output=True)
        for _ in range(20):
            shutil.rmtree(self.dir, ignore_errors=True)
            if not os.path.exists(self.dir):
                break
            time.sleep(0.15)


class Page:
    def __init__(self, br, tid, sid):
        self.br, self.tid, self.sid = br, tid, sid
        self.errors, self.warnings, self.loaded, self.dialogs = [], [], False, []
        self.script_ids = []

    def call(self, method, params=None, timeout=40):
        return self.br.call(method, params, self.sid, timeout)

    def on_event(self, method, p):
        if method == 'Runtime.exceptionThrown':
            d = p.get('exceptionDetails', {})
            ex = d.get('exception', {})
            self.errors.append('EXCEÇÃO %s @ %s:%s' % ((ex.get('description') or d.get('text', '?'))[:400], d.get('url', '')[-60:], d.get('lineNumber')))
        elif method == 'Runtime.consoleAPICalled':
            if p.get('type') in ('error', 'assert', 'warning'):
                txt = ' '.join(str(a.get('value', a.get('description', ''))) for a in p.get('args', []))[:500]
                (self.errors if p['type'] != 'warning' else self.warnings).append('console.%s %s' % (p['type'], txt))
        elif method == 'Log.entryAdded':
            e = p.get('entry', {})
            if e.get('level') == 'error':
                url = e.get('url', '')
                if e.get('source') == 'network' and url and not url.startswith('http://127.0.0.1'):
                    return  # host externo bloqueado de propósito
                self.errors.append('LOG %s %s' % (e.get('text', ''), url[-80:]))
        elif method == 'Page.loadEventFired':
            self.loaded = True
        elif method == 'Page.javascriptDialogOpening':
            self.dialogs.append(p.get('message', ''))
            self.br.n += 1
            self.br.ws.send(json.dumps({'id': self.br.n, 'method': 'Page.handleJavaScriptDialog', 'params': {'accept': True}, 'sessionId': self.sid}))

    # ---- utilidades
    def eval(self, expr, timeout=40):
        r = self.call('Runtime.evaluate', {'expression': expr, 'returnByValue': True, 'awaitPromise': True, 'userGesture': True}, timeout)
        if 'exceptionDetails' in r:
            d = r['exceptionDetails']
            raise Falha('JS: %s\n  em: %s' % ((d.get('exception', {}).get('description') or d.get('text'))[:600], expr[:200]))
        return r.get('result', {}).get('value')

    def wait(self, expr, timeout=8, what=None):
        timeout *= FOLGA
        t = time.time()
        while True:
            try:
                v = self.eval('!!(' + expr + ')')
            except Falha:
                v = None
            if v:
                return v
            if time.time() - t > timeout:
                raise Falha('tempo esgotado esperando: %s' % (what or expr))
            time.sleep(0.03)

    def pause(self, ms):
        """Espera dentro da página (mantém os eventos CDP fluindo)."""
        self.eval('new Promise(r=>setTimeout(()=>r(1),%d))' % ms)

    def frames(self, n=2):
        self.eval('new Promise(r=>{let n=%d;const f=()=>--n<0?r(1):requestAnimationFrame(f);f()})' % n)

    def viewport(self, w, h, mobile=False):
        self.call('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': mobile, 'screenWidth': w, 'screenHeight': h})
        self.call('Emulation.setTouchEmulationEnabled', {'enabled': mobile, 'maxTouchPoints': 5 if mobile else 1})

    def init_script(self, source):
        for i in self.script_ids:
            self.call('Page.removeScriptToEvaluateOnNewDocument', {'identifier': i})
        self.script_ids = [self.call('Page.addScriptToEvaluateOnNewDocument', {'source': source})['identifier']]

    def goto(self, url, timeout=20):
        timeout *= FOLGA
        self.loaded = False
        self.call('Page.navigate', {'url': url})
        t = time.time()
        while not self.loaded:
            time.sleep(0.02)
            self.eval('1')
            if time.time() - t > timeout:
                raise Falha('a página não carregou')

    def click(self, x, y):
        for t in ('mousePressed', 'mouseReleased'):
            self.call('Input.dispatchMouseEvent', {'type': t, 'x': x, 'y': y, 'button': 'left', 'clickCount': 1})

    def hover(self, x, y):
        self.call('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': x, 'y': y})

    def tap(self, x, y):
        self.call('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        self.call('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    def key(self, key, code=None, vk=0, modifiers=0, text=None):
        base = {'key': key, 'code': code or key, 'windowsVirtualKeyCode': vk, 'modifiers': modifiers}
        down = dict(base, type='keyDown' if text else 'rawKeyDown')
        if text:
            down['text'] = text
        self.call('Input.dispatchKeyEvent', down)
        self.call('Input.dispatchKeyEvent', dict(base, type='keyUp'))

    def shot(self, path):
        data = self.call('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})['data']
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(base64.b64decode(data))
        return path


# ---------------------------------------------------------------- app
OVERFLOW_JS = r"""(()=>{
 const W=document.documentElement.clientWidth,H=innerHeight,bad=[];
 const sw=Math.max(document.documentElement.scrollWidth,document.body.scrollWidth);
 const clipped=el=>{for(let p=el.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
   const s=getComputedStyle(p);if(s.overflowX!=='visible'){const r=p.getBoundingClientRect();if(r.right<=W+1&&r.left>=-1)return true}}return false};
 for(const el of document.body.querySelectorAll('*')){
   const r=el.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>H*3)continue;
   if(r.right<=W+1.5&&r.left>=-1.5)continue;
   const s=getComputedStyle(el);if(s.visibility==='hidden'||+s.opacity===0)continue;
   if(el.closest('[inert],[hidden],[aria-hidden="true"],svg,#aeTex,#mesaYTBox'))continue;
   if(clipped(el))continue;
   bad.push((el.id?'#'+el.id:el.tagName.toLowerCase()+'.'+[...el.classList].slice(0,3).join('.'))+' ['+Math.round(r.left)+'..'+Math.round(r.right)+']');
   if(bad.length>=6)break;
 }
 return {W,sw,bad};
})()"""


# O tutorial abre sozinho na 1ª vez de cada jogo e cobriria os botões que os testes clicam.
# Só quem testa o próprio tutorial (onda17) liga isto.
COM_TUTORIAIS = False
SEM_TUTORIAL_JS = ("(()=>{let t=window.T3&&T3.tuto;const vistos=o=>{if(o)o.seen=()=>true;return o};vistos(t);"
                   "if(window.T3)Object.defineProperty(T3,'tuto',{configurable:true,enumerable:true,get:()=>t,set:o=>{t=vistos(o)}})})()")


def abrir_app(pg, url, role='master', w=1440, h=900, mobile=False, ls=None):
    """Abre o app com o Supabase falso já logado e entra na campanha falsa."""
    pg.viewport(w, h, mobile)
    ini = "window.__FAKE_ROLE=%s;try{if(!sessionStorage.getItem('__t_ini')){localStorage.clear();sessionStorage.setItem('__t_ini','1');const L=%s;for(const k in L)localStorage.setItem(k,L[k])}}catch(e){}" % (
        json.dumps(role), json.dumps(ls or {}))
    pg.init_script(ini)
    pg.goto(url)
    try:
        pg.wait("document.querySelector('#campaignList [data-campaign]')", 15, 'lista de campanhas')
    except Falha as e:
        diag = pg.eval("JSON.stringify({href:location.href,rs:document.readyState,role:window.__FAKE_ROLE,fake:!!window.__fake,u:!!window.tulpaCloudUser,st:window.__fake&&__fake.stats,s:document.getElementById('tulpaCloudStatus')&&document.getElementById('tulpaCloudStatus').textContent,n:document.scripts.length,t3:typeof T3})")
        raise Falha('%s | %s | erros: %s' % (e, diag, pg.errors[:6]))
    pg.eval("document.querySelector('#campaignList [data-campaign]').click()")
    # espera a entrada na mesa (entrar nela fecha o Manual que estiver aberto)
    pg.wait("typeof camp3==='function'&&camp3()&&camp3().characters.length>0&&!document.getElementById('campaignHub').classList.contains('hide')&&M6.campId===camp3().id&&M6.live&&document.body.classList.contains('has-shell')", 10, 'campanha aberta')
    if not COM_TUTORIAIS:
        pg.eval(SEM_TUTORIAL_JS)


def nova_aba_limpa(br):
    return br.page()
