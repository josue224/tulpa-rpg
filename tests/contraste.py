"""Contraste (>= 4,5:1) dos elementos novos em todas as estéticas da galeria.
    python tests/contraste.py
    python tests/contraste.py --autoteste   (confere que a medição por pixels reprova e aprova)

1. Triagem rápida: o fundo é estimado compondo os fundos dos ancestrais (degradês entram
   pela primeira cor; imagens e desfoque não entram). Erra em estéticas com degradê.
2. Confirmação: só o que a triagem aponta é fotografado, e a cor do texto é comparada com
   o fundo real sob cada letra. Vale a segunda medida; só ela faz o script falhar.
"""
import json, os, struct, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import *

LARGURA = 1440

MEDIR = r"""(sels=>{
 const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});
 const rgba=c=>{x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
 const over=(t,b)=>[0,1,2].map(i=>t[i]*t[3]+b[i]*(1-t[3])).concat(1);
 const lum=c=>{const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const grad=s=>{const m=s.match(/linear-gradient\((?:[\d.]+deg,\s*|to [a-z ]+,\s*)?((?:rgba?|color|oklab|oklch|hsl)\([^)]*\)|#[0-9a-f]+)/i);return m?m[1]:null};
 const fundo=el=>{const pilha=[];for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);const g=s.backgroundImage&&s.backgroundImage!=='none'?grad(s.backgroundImage):null;if(g)pilha.push(rgba(g));const c=rgba(s.backgroundColor);if(c[3]>0)pilha.push(c);if(pilha.length&&pilha[pilha.length-1][3]>=.99)break}
   let base=rgba(getComputedStyle(document.body).backgroundColor);base=over(base,[255,255,255,1]);for(let i=pilha.length-1;i>=0;i--)base=over(pilha[i],base);return base};
 const out=[];for(const sel of sels){const el=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length);if(!el){out.push([sel,null]);continue}
   const s=getComputedStyle(el),bg=fundo(el),fg=over(rgba(s.color),bg),a=lum(fg),b=lum(bg);out.push([sel,Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100])}
 return out})"""

# caixas das letras do elemento visível, cor computada do texto e opacidade acumulada
LETRAS = r"""(sel=>{
 const el=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length);if(!el)return null;
 el.scrollIntoView({block:'nearest',inline:'nearest'});
 const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});
 const rgba=c=>{x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
 const caixas=[];const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())caixas.push([q.left,q.top,q.right,q.bottom])}
 let op=1;for(let e=el;e;e=e.parentElement)op*=+getComputedStyle(e).opacity;
 return {caixas,fg:rgba(getComputedStyle(el).color),op}})"""

# pinta o texto do elemento de uma cor só (sem sombra nem transição); cor=null desfaz
PINTAR = r"""((sel,cor)=>{
 const props=['color','-webkit-text-fill-color','text-shadow','transition','caret-color'];
 if(cor===null){document.querySelectorAll('[data-cx]').forEach(el=>{[el,...el.querySelectorAll('*')].forEach(e=>{
   const antes=e.__cx;if(antes===undefined)return;if(antes===null)e.removeAttribute('style');else e.setAttribute('style',antes);delete e.__cx});el.removeAttribute('data-cx')});return 1}
 const el=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length);if(!el)return 0;
 [el,...el.querySelectorAll('*')].forEach(e=>{if(e.__cx===undefined)e.__cx=e.getAttribute('style');
   props.forEach((p,i)=>e.style.setProperty(p,i<2||i===4?cor:'none','important'))});
 el.setAttribute('data-cx','1');return 1})"""


def ler_png(path, ate_linha):
    """PNG 8 bits sem entrelaçamento (o que o Edge gera). Devolve (largura, bytes por pixel, linhas)."""
    with open(path, 'rb') as f:
        d = f.read()
    assert d[:8] == b'\x89PNG\r\n\x1a\n', 'não é PNG'
    pos, idat = 8, []
    while pos < len(d):
        n, tipo = struct.unpack('>I4s', d[pos:pos + 8])
        corpo = d[pos + 8:pos + 8 + n]
        pos += 12 + n
        if tipo == b'IHDR':
            w, h, bits, cor, _, _, entrelacado = struct.unpack('>IIBBBBB', corpo)
        elif tipo == b'IDAT':
            idat.append(corpo)
    assert bits == 8 and cor in (2, 6) and not entrelacado, 'formato de PNG não tratado'
    bpp = 3 if cor == 2 else 4
    cru, passo = zlib.decompress(b''.join(idat)), w * bpp
    linhas, anterior, i = [], bytearray(passo), 0
    for _ in range(min(h, ate_linha)):
        filtro, linha = cru[i], bytearray(cru[i + 1:i + 1 + passo])
        i += passo + 1
        if filtro == 1:
            for x in range(bpp, passo):
                linha[x] = (linha[x] + linha[x - bpp]) & 255
        elif filtro == 2:
            for x in range(passo):
                linha[x] = (linha[x] + anterior[x]) & 255
        elif filtro == 3:
            for x in range(passo):
                a = linha[x - bpp] if x >= bpp else 0
                linha[x] = (linha[x] + ((a + anterior[x]) >> 1)) & 255
        elif filtro == 4:
            for x in range(passo):
                a = linha[x - bpp] if x >= bpp else 0
                c = anterior[x - bpp] if x >= bpp else 0
                b = anterior[x]
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                linha[x] = (linha[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        linhas.append(linha)
        anterior = linha
    return w, bpp, linhas


def _lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2])


def _razao(a, b):
    a, b = _lum(a), _lum(b)
    return (max(a, b) + .05) / (min(a, b) + .05)


def medir_pixels(pg, sel):
    """Contraste no 5º percentil entre a cor do texto e o fundo sob as letras; None se não deu para medir."""
    pg.eval('(%s)(%s)' % (LETRAS, json.dumps(sel)))
    pg.pause(250)
    d = pg.eval('(%s)(%s)' % (LETRAS, json.dumps(sel)))
    if not d or not d['caixas']:
        return None
    pasta = os.path.join(SAIDA, 'shots', 'contraste')
    fotos = {}
    try:
        # preto e branco marcam onde há letra, qualquer que seja o contraste real; transparente mostra o fundo
        for nome, cor in (('preto', '#000'), ('branco', '#fff'), ('fundo', 'transparent')):
            pg.eval('(%s)(%s,%s)' % (PINTAR, json.dumps(sel), json.dumps(cor)))
            pg.pause(120)
            fotos[nome] = pg.shot(os.path.join(pasta, nome + '.png'))
    finally:
        pg.eval('(%s)(null,null)' % PINTAR)
    ate = int(max(c[3] for c in d['caixas'])) * 2 + 4  # folga para telas com escala 2
    imgs = {k: ler_png(v, ate) for k, v in fotos.items()}
    w, bpp, linhas = imgs['fundo']
    k = w / LARGURA
    fg, alfa, razoes = d['fg'], d['fg'][3] * d['op'], []
    for esq, topo, dir_, base in d['caixas']:
        for y in range(max(0, int(topo * k)), min(len(linhas), int(base * k))):
            for x in range(max(0, int(esq * k)), min(w, int(dir_ * k))):
                i = x * bpp
                p, b = imgs['preto'][2][y], imgs['branco'][2][y]
                if sum(abs(p[i + j] - b[i + j]) for j in range(3)) < 150:
                    continue  # não é o miolo de uma letra
                fundo = linhas[y][i:i + 3]
                texto = [fg[j] * alfa + fundo[j] * (1 - alfa) for j in range(3)]
                razoes.append(_razao(texto, fundo))
    if len(razoes) < 20:
        return None
    razoes.sort()
    return round(razoes[int(len(razoes) * .05)], 2)


GRUPOS = [
    # palco, botões rápidos e painéis sobre o mapa (Onda 4)
    ("T3.palco.select('char','ch-3');T3.palco.open()", ['#mesaPalco .palco-name b', '#mesaPalco .palco-name small', '#mesaPalco .palco-open', '#palcoSelT', '#palcoSel .ps-it[aria-pressed=false] b', '#palcoSel .ps-it[aria-pressed=false] small', '#palcoSel .ps-it[aria-pressed=true] b', '#palcoSel .ps-it[aria-pressed=true] small', '#palcoSel h4', '#palcoSel .ps-ficha summary', '.mh-btn[data-hud=rolls] .mh-lbl', '.mh-btn[aria-pressed=true] .mh-lbl']),
    ("T3.palco.close();T3.mesaHud.openRolls()", ['#mesaRollsT', '#mesaRolls h4', '#mesaRolls .mesa-skill b', '#mesaRolls .mesa-skill small', '#mesaRolls .mr-main', '#mesaRolls .mr-hist .empty']),
    ("T3.mesaHud.closeRolls();document.body.classList.add('mesa-seats-off');if(!T3.resShown())T3.mesaHud.toggleRes()", ['#partyBar .pb-n', '#partyBar .pb-toggle', '#partyBar .pb-more', '#mesaDock .aj-head h3']),
    ("document.body.classList.remove('mesa-seats-off')", []),
    # barra da seleção de tokens (Onda 5): ações ligadas e desligadas
    ("T3.sel.multi(true);T3.sel.set([M6.state.tokens[2].id])", ['#mapStage .sel-bar .sel-txt b', '#mapStage .sel-bar .sel-txt span', '#mapStage .sel-bar [data-sb=dup]', '#mapStage .sel-bar [data-sb=done]', '#mapStage .sel-bar [data-sb=paste]', '#mapStage .sel-bar [data-sb=undo]']),
    ("T3.sel.multi(false);T3.sel.set([])", []),
    ("T3.ajuda.open('mapa')", ['#ajPop h4', '#ajPop li', '#ajPop .aj-x', 'button.aj-btn[data-aj=mesa]', '#mesaBar .aj-titulo h2', '#appRail60 .rl-cap']),
    ("T3.ajuda.close();togglePause6(true)", ['#mesaPause h2', '#mesaPause .pause-card>p', '#pauseTime', '#mesaPause .pause-vol span', '#pauseMute .iv-lbl', '#mgBoardPause h3', '#mgBoardPause .sub', '#pauseMin']),
    ("document.getElementById('pauseMin').click()", ['#ivDock .iv-go .iv-lbl', '#ivDock .iv-mute .iv-lbl', '#ivDock .iv-resume .iv-lbl']),
    ("T3.musicOut.mute(true)", ['#ivDock .iv-mute .iv-lbl']),
    ("T3.musicOut.mute(false);togglePause6(false);T3.bancada.open('shared','docs');", ['.bn-scope button[aria-pressed=true] small', '.bn-scope button[aria-pressed=false] small']),
    ("T3.ajuda.open('escopo')", ['#ajPop .aj-k', '#ajPop p b']),
]


def autoteste(pg):
    """A medição por pixels precisa reprovar texto ilegível e aprovar texto legível."""
    pg.eval("""(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:200px;top:200px;z-index:2147483647;font:700 24px sans-serif';
      d.innerHTML='<p id="cxRuim" style="margin:0;padding:16px;background:rgb(40,40,40);color:rgb(70,70,70)">Texto quase invisível</p><p id="cxBom" style="margin:0;padding:16px;background:linear-gradient(90deg,#000,#222);color:#fff">Texto legível</p>';
      document.body.append(d)})()""")
    ruim, bom = medir_pixels(pg, '#cxRuim'), medir_pixels(pg, '#cxBom')
    certo = ruim is not None and bom is not None and ruim < 2 and bom > 12
    print('autoteste: ilegível %s (esperado < 2) · legível %s (esperado > 12) · %s' % (ruim, bom, 'OK' if certo else 'FALHOU'))
    return certo


def main():
    srv, br = Server(), Browser()
    piores, alarmes, faltando = [], [], set()
    try:
        pg = br.page()
        abrir_app(pg, srv.url, 'master', LARGURA, 900, False, ls={'t60b.rail': '1'})
        pg.eval("document.querySelector('#appRail60 [data-id=mesa]').click()"); pg.pause(1500)
        if '--autoteste' in sys.argv:
            sys.exit(0 if autoteste(pg) else 1)
        temas = pg.eval("['light','dark'].concat(AES.map(a=>'ae:'+a.id))")
        print(len(temas), 'temas')
        for tema in temas:
            pg.eval("T3.bancada.close();T3.ajuda.close();prefs.theme=%s;T3.applyPrefs()" % json.dumps(tema))
            pg.eval("document.querySelector('#appRail60 [data-id=mesa]').click()")
            pg.pause(120)
            menor = (99, '')
            for acao, sels in GRUPOS:
                pg.eval(acao); pg.pause(90)
                for sel, c in pg.eval('(%s)(%s)' % (MEDIR, json.dumps(sels))):
                    if c is None:
                        faltando.add(sel)
                        continue
                    if c < 4.5:
                        pg.pause(700)  # deixa a troca de estética assentar antes de fotografar
                        real = medir_pixels(pg, sel)
                        if real is None:
                            piores.append((c, tema, sel, 'não deu para confirmar pelos pixels'))
                        elif real < 4.5:
                            piores.append((real, tema, sel, 'confirmado pelos pixels'))
                            c = real
                        else:
                            alarmes.append((c, real, tema, sel))
                            c = real
                    if c < menor[0]:
                        menor = (c, sel)
            print('%-28s menor %.2f  %s' % (tema, menor[0], menor[1]))
        if alarmes:
            print('\nalarmes falsos da triagem (estimado -> medido nos pixels):', len(alarmes))
            for estimado, real, tema, sel in alarmes:
                print('   %.2f -> %.2f  %s  %s' % (estimado, real, tema, sel))
        print('\nabaixo de 4,5:1:', len(piores))
        for p in sorted(piores):
            print('  ', p)
        if faltando:
            print('não encontrados (não medidos):', sorted(faltando))
        print('erros', pg.errors[:5])
    finally:
        br.close(); srv.close()
    sys.exit(1 if piores else 0)


if __name__ == '__main__':
    main()
