"""Tokens de cache ?v= do index.html: um por arquivo, tirado do conteúdo.

    python tests/tokens.py                    aplica: cada js/css ganha o próprio token e tulpa-build sobe
    python tests/tokens.py --build 2026123201 o mesmo, com a versão escolhida
    python tests/tokens.py --conferir         não escreve; sai com erro se algum token não bate com o arquivo
    python tests/tokens.py --unico 2026123201 volta ao token único em todas as tags

Com um token por arquivo, quem volta ao site depois de uma publicação baixa só o que mudou.
Arquivos sem tag (js/60d, js/37) têm o token no mapa <script id="tulpaTokens">; o que não está no
mapa (js/casino, assets) usa a versão do site. O aviso de versão nova (js/22) olha o tulpa-build, que
este script sempre sobe quando algo mudou. O site funciona igual com o token único.
"""
import datetime, glob, hashlib, json, os, re, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = re.compile(r'((?:src|href)=")((?:js|css)/[^"?]+)\?v=([^"]+)(")')
OUTRO = re.compile(r'((?:src|href)="(?!js/|css/)[^"?:]+)\?v=([^"]+)(")')
META = re.compile(r'(<meta name="tulpa-build" content=")([^"]*)(")')
MAPA = re.compile(r'<script type="application/json" id="tulpaTokens">(.*?)</script>\r?\n?', re.S)
VER = re.compile(r"(var VER=')([^']*)(')")
CARREGADOR = 'js/60d-arcade-loader.js'


def le(p):
    with open(os.path.join(REPO, p), encoding='utf-8', newline='') as f:
        return f.read()


def grava(p, s):
    with open(os.path.join(REPO, p), 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def marca(p):
    """10 letras do SHA-256, com fim de linha LF: o Windows guarda CRLF e o site publica LF"""
    return hashlib.sha256(le(p).replace('\r\n', '\n').encode('utf-8')).hexdigest()[:10]


def sem_tag(html):
    com = {m[1] for m in REF.findall(html)}
    todos = [os.path.relpath(f, REPO).replace('\\', '/') for d in ('js', 'js/games') for f in glob.glob(os.path.join(REPO, d, '*.js'))]
    return sorted(p for p in todos if p not in com)


def confere():
    """(modo, versão, problemas). modo: 'unico' ou 'arquivo'"""
    html, ruim = le('index.html'), []
    build = (META.search(html) or [None] * 3)[2] or ''
    ver = (VER.search(le(CARREGADOR)) or [None] * 3)[2]
    if ver != build:
        ruim.append('VER reserva do js/60d (%s) diferente do tulpa-build (%s)' % (ver, build))
    refs, mapa = REF.findall(html), MAPA.search(html)
    for _, p, _, _ in refs:
        if not os.path.isfile(os.path.join(REPO, p)):
            ruim.append('arquivo não existe: ' + p)
    toks = {t for _, _, t, _ in refs}
    if not mapa:
        if len(toks) != 1:
            ruim.append('tokens diferentes sem o mapa tulpaTokens: %s' % sorted(toks)[:6])
        elif toks != {build}:
            ruim.append('token único (%s) diferente do tulpa-build (%s)' % (toks.pop(), build))
        return 'unico', build, ruim
    ruim += ['token velho: ' + p for _, p, t, _ in refs if os.path.isfile(os.path.join(REPO, p)) and t != marca(p)]
    try:
        m = json.loads(mapa[1])
    except ValueError:
        return 'arquivo', build, ruim + ['mapa tulpaTokens ilegível']
    falta = sem_tag(html)
    ruim += ['token velho no mapa: ' + p for p in falta if m.get(p) != marca(p)]
    ruim += ['sobra no mapa: ' + p for p in m if p not in falta]
    return 'arquivo', build, ruim


def proxima(build):
    hoje = datetime.date.today().strftime('%Y%m%d')
    if re.fullmatch(r'\d{10}', build or '') and build[:8] >= hoje:
        return str(int(build) + 1)
    return hoje + '01'


def aplica(build, unico=False):
    grava(CARREGADOR, VER.sub(lambda m: m[1] + build + m[3], le(CARREGADOR), count=1))
    html = le('index.html')
    nl = '\r\n' if '\r\n' in html else '\n'
    html = MAPA.sub('', html)
    html = META.sub(lambda m: m[1] + build + m[3], html, count=1)
    html = OUTRO.sub(lambda m: m[1] + '?v=' + build + m[3], html)
    html = REF.sub(lambda m: m[1] + m[2] + '?v=' + (build if unico else marca(m[2])) + m[4], html)
    if not unico:
        mapa = {p: marca(p) for p in sem_tag(html)}
        linha = re.search(r'<meta name="tulpa-build"[^>]*>\r?\n?', html)
        html = html[:linha.end()] + '<script type="application/json" id="tulpaTokens">' + json.dumps(mapa, separators=(',', ':')) + '</script>' + nl + html[linha.end():]
    grava('index.html', html)


def main():
    a = sys.argv[1:]
    if '--conferir' in a:
        modo, build, ruim = confere()
        print('modo: %s · versão %s' % ('um token por arquivo' if modo == 'arquivo' else 'token único', build))
        for r in ruim:
            print(' ✗', r)
        print('OK' if not ruim else '%d problema(s): rode python tests/tokens.py' % len(ruim))
        sys.exit(1 if ruim else 0)
    if '--unico' in a:
        aplica(a[a.index('--unico') + 1], True)
        print('token único', a[a.index('--unico') + 1])
        return
    modo, build, ruim = confere()
    if '--build' in a:
        novo = a[a.index('--build') + 1]
    elif modo == 'arquivo' and not ruim and '--forcar' not in a:
        print('nada mudou: versão', build)
        return
    else:
        novo = proxima(build)
    if not re.fullmatch(r'[\w.-]+', novo):
        sys.exit('versão inválida: ' + novo)
    antes = {p: t for _, p, t, _ in REF.findall(le('index.html'))}
    aplica(novo)
    depois = {p: t for _, p, t, _ in REF.findall(le('index.html'))}
    print('versão %s · %d de %d arquivos da abertura com token novo' % (novo, sum(antes.get(p) != t for p, t in depois.items()), len(depois)))
    _, _, ruim = confere()
    if ruim:
        sys.exit('algo não bateu: %s' % ruim[:5])


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    main()
