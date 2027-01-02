"""Versão do pacote de arte e som de um jogo: marca o conteúdo de assets/<jogo>/ e grava em
`const ARTE='…'` no js/games/<jogo>.js. Assim o navegador só baixa de novo o que mudou.

    python tools/estudio/versao.py vigilia
    python tools/estudio/versao.py vila js/60zzp-vila-cena.js   (arquivo que não mora em js/games)
"""
import hashlib, os, re, sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
jogo = sys.argv[1]
base = os.path.join(REPO, 'assets', jogo)
h = hashlib.sha256()
total = 0
for raiz, dirs, arqs in sorted(os.walk(base)):
    dirs.sort()
    for a in sorted(arqs):
        dados = open(os.path.join(raiz, a), 'rb').read()
        if a.endswith('.json'):
            dados = dados.replace(b'\r\n', b'\n')
        total += len(dados)
        h.update(os.path.relpath(os.path.join(raiz, a), base).replace('\\', '/').encode() + dados)
v = h.hexdigest()[:10]
js = os.path.join(REPO, sys.argv[2]) if len(sys.argv) > 2 else os.path.join(REPO, 'js', 'games', jogo + '.js')
s = open(js, encoding='utf-8', newline='').read()
s, n = re.subn(r"const ARTE='[^']*'", "const ARTE='%s'" % v, s)
if n != 1:
    sys.exit('não achei exatamente um const ARTE= em ' + js)
open(js, 'w', encoding='utf-8', newline='').write(s)
print(jogo, v, '%.1f MB' % (total / 1e6))
