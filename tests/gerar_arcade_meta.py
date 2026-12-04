"""Gera js/60zo-arcade-meta.js: nome, modos e conquistas dos jogos que ficam fora do núcleo do Arcade.

    python tests/gerar_arcade_meta.py            regrava o arquivo
    python tests/gerar_arcade_meta.py --conferir só confere (falha se estiver desatualizado)

Rodar sempre que mudar nome, descrição, modos ou conquistas de um jogo.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import REPO, Server, Browser, abrir_app  # noqa: E402

ALVO = os.path.join(REPO, 'js', '60zo-arcade-meta.js')
CAMPOS = ['name', 'short', 'ico', 'desc', 'rule', 'status', 'modes', 'max', 'rec', 'unit', 'pad', 'keys', 'touch', 'solo', 'ai']

MODELO = """/* ===================================================================
   GERADO por tests/gerar_arcade_meta.py — não edite à mão.
   Ficha de identidade dos jogos que ficam fora do núcleo do Arcade
   (nome, descrição, modos) e as conquistas deles. Assim a vitrine e a
   sala de troféus ficam completas antes de o jogo ser baixado; quando o
   módulo chega, ele define o jogo de novo por cima.
   =================================================================== */
(function(){
  'use strict';
  const L=window.T3&&T3.arcLoader;
  const G=%s;
  const A=%s;
  Object.keys(G).forEach(id=>{
    if(L&&L.ready(id))return;
    const d=GAMES12[id]||(GAMES12[id]={W:800,H:450,make:()=>({step(){},draw(){},key(){},ptr(){}})});
    Object.assign(d,G[id]);
  });
  Object.keys(A).forEach(k=>{if(!ACH[k])ACH[k]=A[k]});
})();
"""


def gerar():
    srv = Server()
    br = Browser()
    try:
        pg = br.page()
        # o núcleo sozinho diz quais conquistas já vêm com ele
        abrir_app(pg, srv.url, 'master')
        pg.eval('T3.arcLoader.ensureCore()', 60)
        nucleo = pg.eval('Object.keys(ACH)')
        pg.eval('T3.ensureArcadeLoaded()', 60)
        d = pg.eval('({g:Object.keys(T3.arcLoader.games).map(id=>{const d=GAMES12[id],o={};%s.forEach(k=>{if(d[k]!==undefined&&typeof d[k]!=="function")o[k]=d[k]});return[id,o]}),a:Object.entries(ACH)})' % json.dumps(CAMPOS))
    finally:
        br.close()
        srv.close()
    g = {k: v for k, v in d['g']}
    # o que o próprio arquivo acrescentou ao núcleo numa rodada anterior também conta como "de fora"
    antes = open(ALVO, encoding='utf-8').read() if os.path.exists(ALVO) else ''
    fora = {k: v for k, v in d['a'] if k not in nucleo or ('"%s":' % k) in antes}
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'), sort_keys=False)
    return MODELO % (dump(g), dump(fora)), antes


if __name__ == '__main__':
    if not os.path.exists(ALVO):
        open(ALVO, 'w', encoding='utf-8', newline='\n').write(MODELO % ('{}', '{}'))
    novo, antes = gerar()
    if '--conferir' in sys.argv:
        if novo != antes:
            print('js/60zo-arcade-meta.js está desatualizado: rode python tests/gerar_arcade_meta.py')
            sys.exit(1)
        print('meta do Arcade em dia')
    else:
        open(ALVO, 'w', encoding='utf-8', newline='\n').write(novo)
        print('gravado', len(novo), 'bytes')
