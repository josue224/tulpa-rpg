"""Rodada 2: música da Vila por cena (troca limpa, sem vazar) e Bancadas (ACL de documentos e tokens).

    python tests/onda14.py                 (da raiz do repositório)
    python tests/onda14.py --so musica|bancadas

Edge sem janela e Supabase falso; nada toca a produção.
"""
import os, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, Server, Browser, Falha, abrir_app  # noqa: E402
from onda6 import ok, espera, FALHAS, TOTAL  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''


def pagina(br, url, w=1440, h=900, mob=False, role='master'):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    abrir_app(pg, url, role, w, h, mob)
    return pg


def limpa(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:4]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def musica(br, url):
    pg = pagina(br, url)
    pg.eval("T3.vilaOpen()")
    espera(pg, "!!document.getElementById('vilaRoot')&&T3.ost&&T3.ost.vilaOn&&T3.ost.vilaOn()", '[musica] a Vila abre e a trilha a reconhece', 15)
    ok(pg.eval("!!document.getElementById('vlOst')"), '[musica] há botão de música da Vila')
    # a Vila nunca deixa a música da mesa tocando junto
    ok(pg.eval("!!(MU6&&MU6.hold)"), '[musica] música da mesa em silêncio local na Vila')
    for cena in ('vila', 'salao', 'cassino', 'dojo', 'vila'):
        pg.eval("T3.vila.go(%r)" % cena)
        espera(pg, "document.getElementById('vilaRoot').dataset.scene===%r" % cena, '[musica] cena %s' % cena, 8)
        try:
            espera(pg, "(T3.ost.state()||{}).id===%r" % cena, '[musica] trilha %s' % cena, 8)
        except Exception:
            pass
        st = pg.eval("T3.ost.state()")
        ok(st and st.get('id') == cena, '[musica] tema da cena %s' % cena, st)
    # clicar em Salão e voltar rápido não deixa duas trilhas
    pg.eval("T3.vila.go('salao');T3.vila.go('dojo');T3.vila.go('cassino')")
    time.sleep(1.2)
    st = pg.eval("T3.ost.state()")
    cena = pg.eval("document.getElementById('vilaRoot').dataset.scene")
    ok(st and st.get('id') == cena, '[musica] troca rápida: a trilha acompanha a cena em que ficou (%s)' % cena, st)
    # silenciar pelo botão do aparelho não dá erro e pára o temporizador
    pg.eval("T3.vila.close()")
    time.sleep(1.0)
    st = pg.eval("T3.ost.state()")
    ok(not st.get('id') and not st.get('timer'), '[musica] fechar a Vila encerra trilha e temporizador', st)
    ok(pg.eval("!(MU6&&MU6.hold)"), '[musica] a música da mesa é liberada ao sair da Vila')
    limpa(br, pg, 'musica')


ACL_JS = r"""
(function(){
  var A=T3.bancadasX._acl, ps=seats6().players.map(function(s){return s.uid});
  if(ps.length<2) return {erro:'menos de 2 jogadores',n:ps.length};
  var a=ps[0], b=ps[1], all=ps.slice();
  var old=M6.docs;
  function doc(aud){M6.docs=[{key:'doc:x',title:'X',at:1,audience:aud}];return 'doc:x'}
  var r={};
  // 1 jogador: só ele
  var k=doc([a]);
  r.pessoalA=A.docMissing(k,[a]).length===0;
  r.pessoalB=A.docMissing(k,[b]).length===0;
  r.compartilhada1=A.docMissing(k,A.partsOf({kind:'shared'})).length===0;
  r.customAB_com1=A.docMissing(k,A.partsOf({kind:'custom',owner:a,members:[{u:b}]})).length===0;
  // 2 jogadores (a,b): par ok, grupo todo não (se houver terceiro)
  k=doc([a,b]);
  r.parAB=A.docMissing(k,A.partsOf({kind:'custom',owner:a,members:[{u:b}]})).length===0;
  r.compartilhada2=A.docMissing(k,A.partsOf({kind:'shared'})).length===0;
  // grupo todo (audience nula)
  k=doc(null);
  r.compartilhadaTodos=A.docMissing(k,A.partsOf({kind:'shared'})).length===0;
  // sigilo em UI/inserção
  M6.docs=[{key:'doc:x',title:'X',at:1,audience:[a]}];
  r.uiShared=T3.bancadasX.docAllowed('shared','doc:x');
  r.docInexistente=T3.bancadasX.docAllowed('shared','doc:nao');
  M6.docs=old;
  r.n=ps.length;
  return r;
})()
"""


def bancadas(br, url):
    pg = pagina(br, url)
    espera(pg, "!!(T3.bancadasX&&T3.bancadasX.pronta)", '[bancadas] o pacote da Bancada chega sozinho ao Mestre', 20)
    r = pg.eval(ACL_JS)
    ok(not r.get('erro'), '[bancadas] campanha tem 2+ jogadores', r)
    if not r.get('erro'):
        ok(r['pessoalA'] and not r['pessoalB'], '[bancadas] doc de 1 jogador: só na bancada dele', r)
        ok(not r['compartilhada1'], '[bancadas] doc de 1 jogador não entra na Compartilhada', r)
        ok(not r['customAB_com1'], '[bancadas] doc de 1 jogador não entra numa Personalizada com outro', r)
        ok(r['parAB'], '[bancadas] doc de 2 jogadores entra na Personalizada deles', r)
        ok(r['compartilhada2'] == (r['n'] == 2), '[bancadas] doc de 2 jogadores só vai à Compartilhada se são todos', r)
        ok(r['compartilhadaTodos'], '[bancadas] doc do grupo todo entra na Compartilhada', r)
        ok(not r['uiShared'] and not r['docInexistente'], '[bancadas] trava da inserção (UI) bloqueia o que não é de todos / inexistente', r)
    # Mestre abre a aba, vê a visão Bancadas sem erros
    pg.eval("T3.bancada.open()")
    espera(pg, "!!document.getElementById('bnBancadas')", '[bancadas] a visão Bancadas existe', 10)
    pg.eval("T3.bancada.setView('bancadas')")
    time.sleep(0.8)
    ok(pg.eval("!!document.querySelector('#bnBancadas *')"), '[bancadas] a visão Bancadas desenha para o Mestre')
    # o token aparece com o retrato (lista e card), sem precisar salvar liberações antes
    pg.eval("""(function(){var c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').fillRect(0,0,16,16);
      var ch=chars3()[0];ch.data.tokenAvatar=c.toDataURL('image/png');window.__tid=ch.id;
      document.querySelector('#bnBancadas [data-tab="toks"]').click()})()""")
    espera(pg, "!!document.querySelector('#bxPanel [data-face=\"'+__tid+'\"] img')", '[bancadas] a lista de tokens mostra o retrato', 6)
    pg.eval("document.querySelector('#bxPanel [data-ins=\"tok\"][data-k=\"'+__tid+'\"]').click()")
    espera(pg, "!!document.querySelector('#bxCanvas .bx-tok .bx-face img')", '[bancadas] o token inserido mostra o retrato', 8)
    # a aba do Quadro saiu; o atalho antigo e o "Fixar no mural" caem na Compartilhada
    ok(pg.eval("!document.querySelector('#bn60r [data-view=quadro]')"), '[bancadas] não há mais a aba Quadro de Pesquisa')
    pg.eval("T3.bancada.setView('docs');T3.quadro.pin({ref:{scope:'shared',id:'x1'},title:'Pista',code:'DOC-01'});T3.quadro.open()")
    espera(pg, "T3.bancada.view()==='bancadas'&&T3.bancadasX.state().cur==='shared'", '[bancadas] o atalho do mural abre a Compartilhada', 6)
    espera(pg, "!!document.querySelector('#bxCanvas .qd')", '[bancadas] o mural aparece', 8)
    pg.eval("T3.bancada.setView('bancadas');window.dispatchEvent(new CustomEvent('tulpa:bancada-view',{detail:{view:'bancadas',host:T3.bancada.bancadasHost()}}))")
    time.sleep(0.5)
    ok(pg.eval("!!document.querySelector('#bxCanvas .qd')"), '[bancadas] reabrir a visão não esvazia o mural')
    limpa(br, pg, 'bancadas-mestre')
    # jogador: não vê a bancada do Mestre
    pj = pagina(br, url, role='player')
    pj.eval("T3.bancada.open()")
    espera(pj, "!!document.getElementById('bnBancadas')", '[bancadas] jogador também tem a visão', 10)
    pj.eval("T3.bancada.setView('bancadas')")
    time.sleep(0.8)
    ok(pj.eval("!T3.bancadasX.benches().some(function(b){return b.kind==='gm'})"), '[bancadas] jogador não recebe a Bancada do Mestre')
    # 390 px sem rolagem lateral
    pj.viewport(390, 844, True)
    time.sleep(0.5)
    ok(pj.eval("document.documentElement.scrollWidth<=window.innerWidth+1"), '[bancadas] sem rolagem horizontal em 390 px')
    limpa(br, pj, 'bancadas-jogador')


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('musica', musica), ('bancadas', bancadas)):
            if SO and SO != nome:
                continue
            print('==', nome, flush=True)
            try:
                fn(br, srv.url)
            except Exception:
                FALHAS.append('[%s] o roteiro quebrou: %s' % (nome, traceback.format_exc()[-900:]))
    finally:
        br.close()
        srv.close()
    print('%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' ✗', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
