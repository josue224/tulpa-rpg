"""Contraste (>= 4,5:1) dos elementos novos em todas as estéticas da galeria.
    python contraste.py
O fundo efetivo é calculado compondo os fundos dos ancestrais (degradês entram pela
primeira cor); imagens de fundo e desfoque não entram na conta.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import *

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

GRUPOS = [
    ("T3.ajuda.open('mapa')", ['#ajPop h4', '#ajPop li', '#ajPop .aj-x', 'button.aj-btn[data-aj=mesa]', '#mesaBar .aj-titulo h2', '#mesaDock .aj-head h3', '#appRail60 .rl-cap']),
    ("T3.ajuda.close();togglePause6(true)", ['#mesaPause h2', '#mesaPause .pause-card>p', '#pauseTime', '#mesaPause .pause-vol span', '#pauseMute .iv-lbl', '#mgBoardPause h3', '#mgBoardPause .sub', '#pauseMin']),
    ("document.getElementById('pauseMin').click()", ['#ivDock .iv-go .iv-lbl', '#ivDock .iv-mute .iv-lbl', '#ivDock .iv-resume .iv-lbl']),
    ("T3.musicOut.mute(true)", ['#ivDock .iv-mute .iv-lbl']),
    ("T3.musicOut.mute(false);togglePause6(false);T3.bancada.open('shared','docs');", ['.bn-scope button[aria-pressed=true] small', '.bn-scope button[aria-pressed=false] small']),
    ("T3.ajuda.open('escopo')", ['#ajPop .aj-k', '#ajPop p b']),
]


def main():
    srv, br = Server(), Browser()
    piores, faltando = [], set()
    try:
        pg = br.page()
        abrir_app(pg, srv.url, 'master', 1440, 900, False, ls={'t60b.rail': '1'})
        pg.eval("document.querySelector('#appRail60 [data-id=mesa]').click()"); pg.pause(1500)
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
                    else:
                        if c < menor[0]:
                            menor = (c, sel)
                        if c < 4.5:
                            piores.append((c, tema, sel))
            print('%-28s menor %.2f  %s' % (tema, menor[0], menor[1]))
        print('\nabaixo de 4,5:1:', len(piores))
        for p in sorted(piores):
            print('  ', p)
        if faltando:
            print('não encontrados (não medidos):', sorted(faltando))
        print('erros', pg.errors[:5])
    finally:
        br.close(); srv.close()
    sys.exit(1 if piores else 0)


main()
