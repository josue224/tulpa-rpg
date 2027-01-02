"""Folha de conferência do Perseus no navegador: poses, expressões, pelagens, chapéus e acessórios.
    python tools/perseus/folha.py saida.png
"""
import os, sys, base64
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'tests'))
from tulpa_cdp import Server, Browser, abrir_app  # noqa: E402

JS = r"""(async()=>{
  await T3.arcLoader.ensureCore(); T3.vilaOpen();
  for(let i=0;i<300&&!(T3.vilaWear&&T3.vilaKit&&T3.vilaKit.IMG.lado&&typeof SKX20.samurai!=='undefined');i++)await new Promise(r=>setTimeout(r,100));
  await T3.vilaKit.loadSprites(); sprLoad(); for(let i=0;i<100&&!SPR.ok;i++)await new Promise(r=>setTimeout(r,50));
  const C=170,cols=9,skins=Object.keys(SHOP20.sk.items),hats=Object.keys(SHOP20.ht.items),accs=Object.keys(SHOP20.ac.items);
  const moods=['normal',...FACES20];
  const looks=[...skins.map(sk=>({sk})),...hats.map(ht=>({sk:'orig',ht})),...accs.map(ac=>({sk:'orig',ac}))];
  const rows=Math.ceil(moods.length/cols)+Math.ceil(looks.length/cols)*4+1;
  const c=document.createElement('canvas');c.width=cols*C;c.height=rows*C;const x=c.getContext('2d');
  x.fillStyle='#4a3a63';x.fillRect(0,0,c.width,c.height);x.font='11px sans-serif';x.fillStyle='#fff';
  let i=0;const cell=()=>{const p=[(i%cols)*C,Math.floor(i/cols)*C];i++;return p},nl=()=>{i=Math.ceil(i/cols)*cols};
  const quarto=(eq,mood,label,t)=>{const[a,b]=cell(),im=petImg20(eq,-1);x.save();x.translate(a+C/2,b+C-14);drawCat20(x,im,150,{mood,eq,t:t||.3});x.restore();x.fillStyle='#fff';x.fillText(label,a+4,b+12)};
  moods.forEach(m=>quarto({},m,m));nl();
  looks.forEach(e=>quarto(e,'normal',e.ht||e.ac||e.sk));nl();
  for(const pose of ['frente','costas','lado']){looks.forEach(e=>{const[a,b]=cell(),f=T3.vilaKit.frame(pose,e);const k=130/T3.vilaKit.POSE[pose].h;x.drawImage(f.c,a+C/2-f.cx*k,b+C-14-f.foot*k,f.w*k,f.h*k);x.fillStyle='#fff';x.fillText(pose+' '+(e.ht||e.ac||e.sk),a+4,b+12)});nl()}
  ['down','left','right','up'].forEach((d,k)=>{[0,1,2].forEach(j=>{const[a,b]=cell();x.save();x.translate(a+C/2,b+C-20);x.scale(1.4,1.4);T3.vilaKit.drawCat(x,0,0,{dir:d,moving:j>0,phase:j*1.3,eq:{}},false);x.restore();x.fillStyle='#fff';x.fillText(d+' '+j,a+4,b+12)})});
  return c.toDataURL('image/png').split(',')[1];
})()"""

saida = sys.argv[1]
srv = Server()
br = Browser()
try:
    pg = br.page()
    abrir_app(pg, srv.url, 'player', 1440, 900, False, None)
    open(saida, 'wb').write(base64.b64decode(pg.eval(JS, timeout=90)))
    print(pg.errors[:5])
finally:
    br.close()
    srv.close()
