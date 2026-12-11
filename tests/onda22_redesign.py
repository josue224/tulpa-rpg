"""Reconstrução do layout: auditoria geométrica e de contraste em TODAS as estéticas.

    python tests/onda22_redesign.py
    python tests/onda22_redesign.py --so mesa            (uma tela)
    python tests/onda22_redesign.py --tam 390            (um tamanho)
    python tests/onda22_redesign.py --temas light,dark   (só estas estéticas)

Para cada tela, em 1440×900, 1366×768 e 390×844, passa por todas as estéticas e confere:
1. nada cobre o centro de um botão, aba ou cartão (elementFromPoint);
2. na Mesa há uma só lista de personagens e um só botão de iniciar combate;
3. contraste do texto >= 4,5:1 (3:1 em texto grande), confirmado pelos pixels;
4. sem rolagem horizontal e sem rodapé cortado nos cartões de comida e loja.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import *
from onda18_polimento import abre, mesa_aberta
import contraste

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
TAM = sys.argv[sys.argv.index('--tam') + 1] if '--tam' in sys.argv else ''
TEMAS = sys.argv[sys.argv.index('--temas') + 1].split(',') if '--temas' in sys.argv else []
TAMANHOS = [(1440, 900, False), (1366, 768, False), (390, 844, True)]

CONTA = {'ok': 0}
FALHAS = {}


def ok(cond, nome, detalhe=''):
    if cond:
        CONTA['ok'] += 1
    else:
        FALHAS.setdefault(nome, []).append(str(detalhe))


# ------------------------------------------------------------------ telas
def clica_rail(pg, item):
    pg.eval("(()=>{const b=document.querySelector('#appRail60 [data-id=\"%s\"]')||document.querySelector('#appMore60 [data-mid=\"%s\"]');b&&b.click()})()" % (item, item))


def t_mesa(pg):
    mesa_aberta(pg)


def t_ficha(pg):
    clica_rail(pg, 'fichas')
    pg.pause(700)
    pg.eval("document.querySelector('#campaignHub [data-open-char]')?.click()")
    pg.wait("document.querySelector('#sheetHead60')?.getClientRects().length", 8, 'ficha')


def t_bancada(pg):
    clica_rail(pg, 'bancada')
    pg.wait("document.querySelector('.bn60r')?.getClientRects().length", 8, 'bancada')


def t_manual(pg):
    clica_rail(pg, 'manual')
    pg.wait("document.querySelector('#man31')?.getClientRects().length", 10, 'manual')


def vila(pg):
    pg.eval("T3.bancada?.close?.();T3.vilaOpen()")
    pg.wait("T3.vila&&T3.vila.state()&&T3.vila.state().run", 20, 'Vila')
    pg.wait("!document.querySelector('#tulpaCarga.on')", 20, 'carregamento da Vila')


def t_vila(pg):
    vila(pg)


def t_cozinha(pg):
    pg.eval("(async()=>{await T3.petOpen('room')})()")
    pg.wait("document.querySelector('#mgMain .pt-act')", 20, 'quarto')
    pg.eval("[...document.querySelectorAll('.pt-act')].find(b=>/Cozinha/.test(b.textContent))?.click()")
    pg.wait("document.querySelector('#mgMain .pt-fd')", 8, 'cozinha')


def t_loja(pg):
    pg.eval("(async()=>{await T3.petOpen('shop')})()")
    pg.wait("document.querySelector('#mgMain .pt-item')", 20, 'loja')


def t_arcade(pg):
    pg.eval("if(MG.open)mgClose()")
    vila(pg)
    pg.eval("T3.vila.go('salao')")
    pg.wait("T3.vila.state().scene==='salao'&&!T3.vila.state().busy", 20, 'salão')
    d = pg.eval("T3.vila.objects().find(o=>o.id==='balcao').door")
    pg.eval("T3.vila.walk(%d,%d)" % (d[0], d[1]))
    pg.wait("Math.hypot(T3.vila.state().x-%d,T3.vila.state().y-%d)<30" % (d[0], d[1]), 20, 'anda até o balcão')
    pg.pause(400)
    pg.key('e', 'KeyE', 69)
    pg.wait("T3.vila.state().panel&&document.getElementById('vlRooms')", 20, 'painel do balcão')


def t_casa(pg):
    pg.eval("if(MG.open)mgClose()")
    vila(pg)
    pg.eval("T3.vila.go('cassino')")
    pg.wait("T3.vila.state().scene==='cassino'&&!T3.vila.state().busy", 20, 'cassino')
    pg.eval("T3.casaApostas.open()")
    pg.wait("document.querySelectorAll('.ca-card').length===7", 20, 'casa de apostas')


# (nome, como abrir, raízes auditadas: a primeira à vista vale)
TELAS = [
    ('mesa', t_mesa, ['body']),
    ('ficha', t_ficha, ['body']),
    ('bancada', t_bancada, ['.bn60r']),
    ('manual', t_manual, ['#man31']),
    ('vila', t_vila, ['#vilaRoot']),
    ('cozinha', t_cozinha, ['#mgRoot']),
    ('loja', t_loja, ['#mgRoot']),
    ('arcade', t_arcade, ['#vilaRoot .vl-panel', '#vilaRoot']),
    ('casa', t_casa, ['#vilaRoot .vl-panel', '#vilaRoot']),
]

# ------------------------------------------------------------------ medições no navegador
COMUM = r"""
const raiz=RAIZES.map(s=>document.querySelector(s)).find(e=>e&&e.getClientRects().length)||document.body;
const W=innerWidth,H=innerHeight;
const nome=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'');
/* retângulo realmente visível: recortado pela janela e por quem rola ou esconde */
const visivel=e=>{
  const s=getComputedStyle(e);if(s.visibility!=='visible'||e.closest('[inert],[hidden]'))return null;
  let r=e.getBoundingClientRect(),l=Math.max(0,r.left),t=Math.max(0,r.top),d=Math.min(W,r.right),b=Math.min(H,r.bottom),op=1;
  for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p);op*=+c.opacity;
    if(p!==e&&(c.overflowX!=='visible'||c.overflowY!=='visible')&&p!==document.body&&p!==document.documentElement){const q=p.getBoundingClientRect();l=Math.max(l,q.left);t=Math.max(t,q.top);d=Math.min(d,q.right);b=Math.min(b,q.bottom)}}
  if(op<.05||d-l<4||b-t<4)return null;
  return {l,t,r:d,b,inteiro:d-l>=r.width*.9&&b-t>=r.height*.9};
};
"""

COBERTOS = r"""((RAIZES)=>{""" + COMUM + r"""
const alvos=raiz.querySelectorAll('button,a[href],[role=tab],[role=button],summary,select,input:not([type=hidden]),.pb-it,.portal-card,.campaign-item,.pt-item,.pt-fd,.ca-card');
const out=[];
for(const e of alvos){
  const v=visivel(e);if(!v||!v.inteiro)continue;
  if(getComputedStyle(e).pointerEvents==='none')continue;
  const livre=(q)=>{const x=(q.l+q.r)/2,y=(q.t+q.b)/2,topo=document.elementFromPoint(x,y);
    return !topo||e===topo||e.contains(topo)||(topo.closest('label')&&topo.closest('label').contains(e))?null:{x,y,topo}};
  if(!livre(v))continue;
  /* passar por baixo de uma barra fixa é rolagem normal: vale o que continua coberto depois de centralizar */
  const rolados=[];for(let p=e.parentElement;p;p=p.parentElement)rolados.push([p,p.scrollTop,p.scrollLeft]);
  e.scrollIntoView({block:'center',inline:'nearest'});
  const v2=visivel(e),c=v2&&livre(v2);
  for(const [p,t,l] of rolados){p.scrollTop=t;p.scrollLeft=l}
  if(!c)continue;
  out.push(nome(e)+' "'+(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,24)+'" coberto por '+nome(c.topo)+' dentro de '+nome(c.topo.parentElement)+' em '+Math.round(c.x)+','+Math.round(c.y));
}
return out.slice(0,12)})"""

TEXTOS = r"""((RAIZES)=>{""" + COMUM + r"""
const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});
const rgba=c=>{x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
const over=(t,b)=>[0,1,2].map(i=>t[i]*t[3]+b[i]*(1-t[3])).concat(1);
const lum=c=>{const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const grad=s=>{const m=s.match(/linear-gradient\((?:[\d.]+deg,\s*|to [a-z ]+,\s*)?((?:rgba?|color|oklab|oklch|hsl)\([^)]*\)|#[0-9a-f]+)/i);return m?m[1]:null};
const fundo=el=>{const pilha=[];for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);const g=s.backgroundImage&&s.backgroundImage!=='none'?grad(s.backgroundImage):null;if(g)pilha.push(rgba(g));const c=rgba(s.backgroundColor);if(c[3]>0)pilha.push(c);if(pilha.length&&pilha[pilha.length-1][3]>=.99)break}
  let base=over(rgba(getComputedStyle(document.body).backgroundColor),[255,255,255,1]);for(let i=pilha.length-1;i>=0;i--)base=over(pilha[i],base);return base};
document.querySelectorAll('[data-cx22]').forEach(e=>e.removeAttribute('data-cx22'));
const out=[],vistos=new Set();let n=0;
const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT);let t;
while((t=w.nextNode())){
  if(!/[\p{L}\p{N}]/u.test(t.textContent))continue;
  const e=t.parentElement;if(!e||vistos.has(e))continue;vistos.add(e);
  if(e.closest('canvas,svg,[aria-hidden=true],:disabled,[aria-disabled=true],.sr-only,.vl-sr,option'))continue;
  const v=visivel(e);if(!v)continue;
  /* texto só para leitor de tela */
  if(e.getBoundingClientRect().width<=2)continue;
  const topo=document.elementFromPoint((v.l+v.r)/2,(v.t+v.b)/2);
  if(topo&&!(e===topo||e.contains(topo)||topo.contains(e)))continue;
  const s=getComputedStyle(e),bg=fundo(e),cor=rgba(s.webkitTextFillColor||s.color);if(cor[3]===0)continue;
  const fg=over(cor,bg),a=lum(fg),b=lum(bg),c=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  const px=parseFloat(s.fontSize),grande=px>=24||(px>=18&&+s.fontWeight>=700),minimo=grande?3:4.5;
  if(c<minimo){e.setAttribute('data-cx22',++n);out.push({i:n,c:Math.round(c*100)/100,min:minimo,onde:nome(e),txt:t.textContent.trim().slice(0,32)})}
}
return out.slice(0,40)})"""

MESA = r"""(()=>{
const ve=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible');
return {listas:ve('#partyBar .pb-list').length+ve('#grupoFichas').length+ve('#mesaPersonagens,.mesa-res').length,
  comecar:ve('button').filter(b=>/iniciar combate/i.test(b.textContent)).length,
  soltos:ve('#mapStage>.npc-fab,#mapStage>.mesa-hud,#mapStage>.mesa-res').length}})()"""

CARTOES = r"""(()=>{
const out=[];
for(const c of document.querySelectorAll('#mgMain .pt-fd,#mgMain .pt-item')){
  if(!c.getClientRects().length)continue;const r=c.getBoundingClientRect();
  if(c.scrollHeight>c.clientHeight+2)out.push('conteúdo cortado em '+c.textContent.trim().slice(0,24));
  const p=c.querySelector('.pt-price,.btn');
  if(p){const q=p.getBoundingClientRect();if(q.bottom>r.bottom+1||q.right>r.right+1)out.push('preço fora do cartão: '+c.textContent.trim().slice(0,24))}
}
return out.slice(0,6)})()"""


# ------------------------------------------------------------------ auditoria
def audita(pg, tela, raizes, tema, w):
    tag = '[%s %d]' % (tela, w)
    onde = tema
    cobertos = pg.eval('(%s)(%s)' % (COBERTOS, json.dumps(raizes)))
    ok(not cobertos, tag + ' nada cobre botões e cartões', '%s: %s' % (onde, cobertos[:4]))
    ov = pg.eval(OVERFLOW_JS)
    ok(ov['sw'] <= ov['W'] + 2, tag + ' sem rolagem horizontal', '%s: %s' % (onde, ov))
    if tela == 'mesa':
        m = pg.eval(MESA)
        ok(m['listas'] <= 1, tag + ' uma só lista de personagens', '%s: %s' % (onde, m))
        ok(m['comecar'] <= 1, tag + ' um só botão de iniciar combate', '%s: %s' % (onde, m))
        ok(m['soltos'] == 0, tag + ' nenhum botão avulso sobre o mapa', '%s: %s' % (onde, m))
    if tela in ('cozinha', 'loja'):
        c = pg.eval(CARTOES)
        ok(not c, tag + ' cartões inteiros', '%s: %s' % (onde, c))
    ruins = pg.eval('(%s)(%s)' % (TEXTOS, json.dumps(raizes)))
    if ruins:
        pg.pause(700)  # a troca de estética assenta antes de fotografar
        ruins = pg.eval('(%s)(%s)' % (TEXTOS, json.dumps(raizes)))
    confirmados = []
    contraste.LARGURA = w
    for r in ruins[:12]:
        sel = '[data-cx22="%d"]' % r['i']
        real = contraste.medir_pixels(pg, sel)
        if real is not None and real < r['min']:
            # só reprova se repetir com o texto no meio da tela: sob o cabeçalho fixo ou num
            # redesenho entre as três fotos a medição sai falsa (1,00 em texto legível)
            pg.eval("document.querySelector(%s)?.scrollIntoView({block:'center'})" % json.dumps(sel))
            pg.pause(500)
            real = contraste.medir_pixels(pg, sel)
        if real is not None and real < r['min']:
            confirmados.append('%.2f %s "%s"' % (real, r['onde'], r['txt']))
    ok(not confirmados, tag + ' contraste do texto', '%s: %s' % (onde, confirmados[:5]))


def tamanho(br, url, w, h, mob):
    pg = abre(br, url, 'master', w, h, mob)
    pg.eval("document.getElementById('abaAudio')?.remove()")
    temas = TEMAS or pg.eval("['light','dark'].concat(AES.map(a=>'ae:'+a.id))")
    for nome, abrir, raizes in TELAS:
        if SO and SO != nome:
            continue
        try:
            abrir(pg)
        except Falha as e:
            ok(False, '[%s %d] tela abre' % (nome, w), str(e)[:200])
            continue
        pg.pause(2500)  # avisos e balões de chegada passam
        for tema in temas:
            pg.eval("prefs.theme=%s;T3.applyPrefs()" % json.dumps(tema))
            pg.pause(160)
            pg.eval("document.querySelectorAll('.toast.show,.pv-say,#abaAudio,.v3-banner').forEach(e=>e.classList.contains('toast')?e.classList.remove('show'):e.remove())")
            pg.wait("!document.querySelector('#tulpaCarga.on')", 20, 'tela de carregamento sai')
            audita(pg, nome, raizes, tema, w)
        pg.eval("prefs.theme='light';T3.applyPrefs()")
        print('  %s %d: %d estéticas' % (nome, w, len(temas)), flush=True)
    ok(not pg.errors, '[%d] sem erros de console' % w, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def main():
    srv, br = Server(), Browser()
    try:
        for w, h, mob in TAMANHOS:
            if TAM and TAM != str(w):
                continue
            tamanho(br, srv.url, w, h, mob)
    finally:
        br.close()
        srv.close()
    total = CONTA['ok'] + sum(len(v) for v in FALHAS.values())
    print('%d verificações, %d falhas em %d tipos' % (total, total - CONTA['ok'], len(FALHAS)))
    for nome, ds in FALHAS.items():
        print(' - %s (%dx)' % (nome, len(ds)))
        for d in ds[:3]:
            print('     %s' % d[:420])
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
