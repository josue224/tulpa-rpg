"""Call: credenciais TURN, reconexão e transmissão. Duas páginas com WebRTC de verdade, Supabase falso
e um mini servidor TURN (UDP) nesta máquina; nada sai para a internet.

    python tests/onda23_turn.py
"""
import hashlib, hmac, os, select, socket, struct, sys, threading, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onda2 as o2  # noqa: E402
from tulpa_cdp import Server, Browser  # noqa: E402

check = o2.check
FLAGS = o2.FLAGS + ('--allow-loopback-in-peer-connection', '--autoplay-policy=no-user-gesture-required',
                    '--disable-features=WebRtcHideLocalIpsWithMdns')
USER, SENHA, REALM = 'u1', 's1', 'tulpa'
MAGIC = 0x2112A442


class Turn(threading.Thread):
    """TURN mínimo (RFC 5766) em UDP, só para 127.0.0.1"""

    def __init__(self):
        super().__init__(daemon=True)
        self.s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.s.bind(('127.0.0.1', 0))
        self.port = self.s.getsockname()[1]
        self.al, self.dados, self.key = {}, 0, hashlib.md5(('%s:%s:%s' % (USER, REALM, SENHA)).encode()).digest()

    @staticmethod
    def xaddr(a):
        return struct.pack('!BBHI', 0, 1, a[1] ^ (MAGIC >> 16), struct.unpack('!I', socket.inet_aton(a[0]))[0] ^ MAGIC)

    @staticmethod
    def unx(v):
        _, _, p, ip = struct.unpack('!BBHI', v[:8])
        return socket.inet_ntoa(struct.pack('!I', ip ^ MAGIC)), p ^ (MAGIC >> 16)

    @staticmethod
    def at(t, v):
        return struct.pack('!HH', t, len(v)) + v + b'\0' * (-len(v) % 4)

    def msg(self, typ, tid, attrs, sign=True):
        b = b''.join(self.at(t, v) for t, v in attrs)
        if sign:
            h = struct.pack('!HHI', typ, len(b) + 24, MAGIC) + tid
            b += self.at(8, hmac.new(self.key, h + b, hashlib.sha1).digest())
        return struct.pack('!HHI', typ, len(b), MAGIC) + tid + b

    def cliente(self, d, a):
        if len(d) >= 4 and d[0] & 0xC0 == 0x40:
            ch, n = struct.unpack('!HH', d[:4])
            al = self.al.get(a)
            if al and ch in al['ch']:
                self.dados += 1
                al['s'].sendto(d[4:4 + n], al['ch'][ch])
            return
        if len(d) < 20:
            return
        typ, n, _ = struct.unpack('!HHI', d[:8])
        tid, i, A = d[8:20], 20, {}
        while i + 4 <= len(d):
            t, l = struct.unpack('!HH', d[i:i + 4])
            A.setdefault(t, d[i + 4:i + 4 + l])
            i += 4 + l + (-l % 4)
        if typ == 0x0016:
            al = self.al.get(a)
            if al and 0x12 in A and 0x13 in A:
                self.dados += 1
                al['s'].sendto(A[0x13], self.unx(A[0x12]))
            return
        if typ == 0x0001:
            return self.s.sendto(self.msg(0x0101, tid, [(0x20, self.xaddr(a))], False), a)
        if typ not in (3, 4, 8, 9):
            return
        if A.get(6) != USER.encode():
            return self.s.sendto(self.msg(typ | 0x110, tid, [(9, b'\0\0\x04\x01Unauthorized'), (0x14, REALM.encode()), (0x15, b'n0nce')], False), a)
        out = []
        if typ == 3:
            if a not in self.al:
                r = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                r.bind(('127.0.0.1', 0))
                self.al[a] = {'s': r, 'ch': {}}
            out = [(0x16, self.xaddr(self.al[a]['s'].getsockname())), (0x20, self.xaddr(a)), (0xD, struct.pack('!I', 600))]
        elif typ == 4:
            life = struct.unpack('!I', A.get(0xD, b'\0\0\x02\x58'))[0]
            if not life and a in self.al:
                self.al.pop(a)['s'].close()
            out = [(0xD, struct.pack('!I', life))]
        elif typ == 9 and a in self.al:
            self.al[a]['ch'][struct.unpack('!H', A[0xC][:2])[0]] = self.unx(A[0x12])
        self.s.sendto(self.msg(typ | 0x100, tid, out), a)

    def run(self):
        while True:
            try:
                rel = {al['s']: a for a, al in list(self.al.items())}
                for s in select.select([self.s] + list(rel), [], [], .05)[0]:
                    d, a = s.recvfrom(65535)
                    if s is self.s:
                        self.cliente(d, a)
                        continue
                    al = self.al.get(rel[s])
                    if not al:
                        continue
                    ch = next((c for c, p in al['ch'].items() if p == a), None)
                    if ch:
                        self.s.sendto(struct.pack('!HH', ch, len(d)) + d, rel[s])
                    else:
                        self.s.sendto(self.msg(0x0017, os.urandom(12), [(0x12, self.xaddr(a)), (0x13, d)], False), rel[s])
            except (OSError, ValueError):
                pass  # Windows: ICMP de porta fechada ou alocação encerrada no meio do select


LIG = "(V8.peers.size===1&&[...V8.peers.values()][0].pc.connectionState==='connected')"
CHEGA = "(async()=>{const p=[...V8.peers.values()][0];if(!p)return -1;const a=await vStats8(p);await new Promise(r=>setTimeout(r,700));const b=await vStats8(p);return b.pin-a.pin})()"
ROTA = "(async()=>{const p=[...V8.peers.values()][0];const s=await vStats8(p);return s.route+'|'+s.rp})()"
CID = "[...V8.peers.values()][0]?.cid||''"


def ligados(m, a, p, nome, t=30):
    ok = m.wait(a, LIG, nome + ' (Mestre)', t) and m.wait(p, LIG, nome + ' (jogador)', t)
    if ok:
        m.espera(.5)
        check(a.eval(CHEGA) > 5 and p.eval(CHEGA) > 5, nome + ': a voz chega nos dois lados')
    return ok


def roteiro(url, turn):
    br, m = Browser(FLAGS), o2.Mundo()
    try:
        srv = "[{urls:['turn:127.0.0.1:%d'],username:'%s',credential:'%s'}]" % (turn.port, USER, SENHA)
        fn = "window.__inv=0;__fake.client.functions.invoke=(n,o)=>{if(n!=='turn-credentials')return Promise.resolve({data:null,error:{message:'x'}});__inv++;window.__body=o.body;return Promise.resolve({data:{iceServers:%s,provedores:['Cloudflare'],ttl:86400},error:null})}" % srv
        a = o2.abrir(m, br, url, 'master')
        p = o2.abrir(m, br, url, 'player', limpa=False)
        o2.mesa(m, a)
        o2.mesa(m, p)

        print('== sem o serviço de credenciais', flush=True)
        check(a.eval("iceServers8().length===ICE8.length&&turnSrc8()==='nenhum'"), 'sem função: só STUN')
        a.eval("voiceStart8()")
        ligados(m, a, p, 'call conecta sem TURN')

        print('== credenciais automáticas', flush=True)
        for g in (a, p):
            g.eval(fn)
            g.eval("T3.turnEnsure(true)")
        check(p.eval("turnList8().length===1&&turnSrc8().includes('Cloudflare')&&__body.campaign_id===camp3().id"), 'jogador recebe a própria credencial')
        check(p.eval("[...V8.peers.values()][0].pc.getConfiguration().iceServers.some(s=>s.username==='u1')"), 'credencial nova entra na conexão aberta')
        check(p.eval("(async()=>{const n=__inv;await T3.turnEnsure();return __inv===n})()"), 'credencial válida não é pedida de novo')
        check(a.eval("!JSON.stringify(M6.state).includes('credential')"), 'nenhuma credencial fica no estado da mesa')
        r = p.eval("T3.turnTest()")
        check(len(r) == 1 and r[0]['ms'] is not None, 'teste do servidor: caminho responde', r)
        r = p.eval("vProbe8({username:'errado',credential:'x'},'turn:127.0.0.1:%d')" % turn.port)
        check(r is None, 'teste do servidor: credencial errada é acusada', r)

        print('== voz só pelo TURN', flush=True)
        n0 = turn.dados
        for g in (a, p):
            g.eval("V8.peers.forEach((x,u)=>{V8.tries[u]=2})")
        a.eval("V8.peers.forEach((x,u)=>vRebuild8(u))")
        m.espera(1)
        ligados(m, a, p, 'conecta só pelo TURN')
        rota = a.eval(ROTA)
        check('servidor TURN' in rota and rota.endswith('|udp'), 'rota mostrada é o TURN', rota)
        check(turn.dados - n0 > 50, 'os pacotes passaram pelo servidor', turn.dados - n0)

        print('== quedas', flush=True)
        for g, nome in ((a, 'Mestre'), (p, 'jogador')):
            c0 = g.eval(CID)
            g.eval("vRetry8([...V8.peers.keys()][0])")
            m.wait(g, LIG + "&&(%s)!==%r" % (CID, c0), 'falha no lado do %s: conexão nova' % nome, 25)
            ligados(m, a, p, 'depois da falha no %s' % nome)
        c0 = p.eval(CID)
        for g in (a, p):
            g.eval("[...V8.peers.values()][0].riAt=0;window.dispatchEvent(new Event('online'))")
        m.espera(3)
        ligados(m, a, p, 'troca de rede')
        check(p.eval(CID) == c0, 'troca de rede renova o caminho sem refazer a conexão')
        # respostas perdidas: a conexão fica parada sem o navegador acusar falha
        menor, maior = (a, p) if a.eval("uid3()<[...V8.peers.keys()][0]") else (p, a)
        maior.eval("window.__vs=vSend8;vSend8=o=>{if(o.t!=='answer')__vs(o)};0")
        menor.eval("vRetry8([...V8.peers.keys()][0])")
        m.espera(6)
        check(not menor.eval(LIG), 'sem resposta, não conecta')
        maior.eval("vSend8=__vs;0")
        menor.eval("V8.peers.forEach(x=>{x.made-=30000;x.resent=3;x.offerAt=Date.now()+1e6})")
        ligados(m, a, p, 'oferta presa é refeita sozinha')
        # canal da sinalização cai
        p.eval("window.__ch=V8.ch;const c=__ch;Object.getPrototypeOf(c);const o=__fake.client.channel;window.__novo=0;__fake.client.channel=(n,x)=>{if(n.startsWith('tulpa-voice'))__novo++;return o(n,x)};0")
        p.eval("(()=>{const o=sb().channel;const P=Object.getPrototypeOf(V8.ch),s=P.subscribe;P.subscribe=function(cb){if(this.name.startsWith('tulpa-voice')&&!window.__caiu){window.__caiu=1;setTimeout(()=>cb('CHANNEL_ERROR'),5);return this}return s.call(this,cb)};vChan8(V8.callId,camp3().id)})()")
        m.wait(p, "window.__caiu&&!V8.live", 'canal caído é percebido', 3)
        m.wait(p, "V8.live&&V8.ch!==__ch", 'canal é refeito sozinho', 8)
        ligados(m, a, p, 'conversa segue após a queda do canal')

        print('== telas', flush=True)
        for g, w, nome in ((a, 1440, 'Mestre'), (p, 390, 'jogador')):
            if w == 390:
                g.viewport(390, 844, True)
            g.eval("vDiagModal8()" if w == 390 else "vTurnModal8()")
            m.wait(g, "document.getElementById('vcTest')", nome + ': botão de teste', 4)
            g.eval("document.getElementById('vcTest').click()")
            m.wait(g, "document.getElementById('vcTestOut').innerText.includes('funciona nesta rede')", nome + ': resultado do teste', 12)
            check(g.eval("(()=>{const b=document.getElementById('modalBody');return b.scrollWidth<=b.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth})()"), nome + ': sem rolagem lateral')
            os.makedirs(os.path.join(o2.SAIDA, 'shots', 'onda23'), exist_ok=True)
            g.shot(os.path.join(o2.SAIDA, 'shots', 'onda23', '%d.png' % w)) if hasattr(g, 'shot') else None
            g.eval("closeModal()")

        print('== transmissão', flush=True)
        a.eval("(()=>{const c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d');setInterval(()=>{x.fillStyle='hsl('+Date.now()/20%360+',80%,50%)';x.fillRect(0,0,320,180)},60);navigator.mediaDevices.getDisplayMedia=()=>Promise.resolve(c.captureStream(15))})()")
        a.eval("T3.screenStart()")
        ve = "SC28.view&&SC28.view.pc.connectionState==='connected'&&document.querySelector('#sc28 video')?.videoWidth>0"
        m.wait(p, ve, 'jogador vê a tela', 20)
        p.eval("window.__v=SC28.view;scSend28({k:'want',ts:SC28.sharerSid});0")
        m.wait(p, ve + "&&SC28.view!==__v", 'transmissão reiniciada conecta de novo', 20)
        a.eval("T3.screenStop()")
        m.wait(p, "!SC28.view&&!document.getElementById('sc28')", 'encerrar fecha para o jogador')

        a.eval("voiceEnd8()")
        m.wait(p, "!V8.on&&V8.peers.size===0&&!V8.ch", 'encerrar a call limpa tudo')
        for g, nome in ((a, 'Mestre'), (p, 'jogador')):
            e = [x for x in g.erros] if hasattr(g, 'erros') else [x for x in getattr(g, 'errors', [])]
            check(not e, 'sem erro de console: ' + nome, e[:3])
    finally:
        br.close()


if __name__ == '__main__':
    t = Turn()
    t.start()
    srv = Server()
    try:
        roteiro(srv.url, t)
    except Exception:
        traceback.print_exc()
        o2.FALHAS.append('exceção no roteiro')
    print('%d verificações, %d falhas' % (o2.TOTAL[0], len(o2.FALHAS)))
    for f in o2.FALHAS:
        print(' -', f)
    sys.exit(1 if o2.FALHAS else 0)
