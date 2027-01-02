/* ===================================================================
   TULPA · MATERIAL DO PERSEUS
   O que dá volume às vestimentas, no quarto, nos jogos e nas poses da
   Vila. Nada aqui muda ids, coordenadas nem o que trafega pela rede.
   - ramp20: troca a cor do pelo pela luminância da própria arte, então
     sombra, luz e fios continuam lá (pelagem escura não vira mancha).
   - cloth20: roupa que recebe as sombras do corpo que está embaixo.
   - lay20: cada peça numa camada, com borda iluminada, borda sombreada
     e a sombra que ela deita sobre o gato.
   - brilho20: brilhos e fumacinhas que se mexem (parados com "reduzir
     movimento").
   =================================================================== */
const MAT20=new WeakMap();
const canvas20=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const sizeOf20=img=>[img.naturalWidth||img.width||200,img.naturalHeight||img.height||200];
/* leitura única de cada arte: pixels e sombras prontas para a roupa */
function mat20(img){
  let m=MAT20.get(img);if(m)return m;
  const[w,h]=sizeOf20(img),c=canvas20(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);
  const src=x.getImageData(0,0,w,h).data;
  const dark=canvas20(w,h),light=canvas20(w,h),D=new ImageData(w,h),L=new ImageData(w,h),REF=208;
  for(let i=0;i<src.length;i+=4){
    const a=src[i+3];if(!a||src[i]+src[i+1]+src[i+2]<180)continue;
    const l=src[i]*.3+src[i+1]*.59+src[i+2]*.11;
    if(l<REF){D.data[i]=24;D.data[i+1]=8;D.data[i+2]=52;D.data[i+3]=Math.min(190,(REF-l)/REF*330)*a/255}
    else{L.data[i]=255;L.data[i+1]=248;L.data[i+2]=236;L.data[i+3]=Math.min(120,(l-REF)/(255-REF)*150)*a/255}
  }
  dark.getContext('2d').putImageData(D,0,0);light.getContext('2d').putImageData(L,0,0);
  m={w,h,src,dark,light,ramps:new Map()};MAT20.set(img,m);return m;
}
/* cols: 5 cores, da sombra funda ao brilho */
function ramp20(img,cols){
  const m=mat20(img),key=cols.join();let c=m.ramps.get(key);if(c)return c;
  const STOP=[0,.34,.68,.86,1],rgb=cols.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))),lut=new Uint8ClampedArray(256*3);
  for(let l=0;l<256;l++){
    const t=Math.max(0,Math.min(1,(l-112)/(240-112)));let k=0;while(k<3&&t>STOP[k+1])k++;
    const f=(t-STOP[k])/(STOP[k+1]-STOP[k]);for(let j=0;j<3;j++)lut[l*3+j]=rgb[k][j]+(rgb[k+1][j]-rgb[k][j])*f;
  }
  const out=new ImageData(m.w,m.h),d=out.data,s=m.src;
  for(let i=0;i<s.length;i+=4){
    const a=s[i+3];if(!a)continue;
    const r=s[i],g=s[i+1],b=s[i+2],l=(r*.3+g*.59+b*.11)|0;
    /* o traço escuro fica como está; a passagem até o pelo é suave */
    const ink=Math.max(0,Math.min(1,(118-l)/52));
    let R=lut[l*3],G=lut[l*3+1],B=lut[l*3+2];
    /* orelhas e bochechas continuam rosadas */
    const pink=Math.max(0,Math.min(1,(r-g-26)/44))*(r>=b-6?1:0)*.72;
    if(pink){R+=(r-R)*pink;G+=(g-G)*pink;B+=(b-B)*pink}
    d[i]=R+(14-R)*ink;d[i+1]=G+(10-G)*ink;d[i+2]=B+(26-B)*ink;d[i+3]=a;
  }
  c=canvas20(m.w,m.h);c.getContext('2d').putImageData(out,0,0);m.ramps.set(key,c);return c;
}
/* camada do tamanho do destino, com a mesma transformação */
function layer20(x){
  const c=canvas20(x.canvas.width,x.canvas.height),l=c.getContext('2d');
  l.setTransform(x.getTransform());l.lineCap='round';l.lineJoin='round';return l;
}
/* faixa da borda de uma camada virada para (dx,dy), pintada de uma cor só */
function rim20(src,dx,dy,color){
  const c=canvas20(src.width,src.height),x=c.getContext('2d');
  x.drawImage(src,0,0);x.globalCompositeOperation='destination-out';x.drawImage(src,dx,dy);
  x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);return c;
}
/* volume da peça e sombra de contato. s = pixels por unidade lógica */
function model20(x,layer,{shadow=.3,bevel=1}={}){
  const c=layer.canvas,s=c.width/128;
  x.save();x.setTransform(1,0,0,1,0,0);
  if(shadow){
    const sil=canvas20(c.width,c.height),q=sil.getContext('2d');
    q.drawImage(c,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#140828';q.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='source-atop';
    x.globalAlpha=shadow*.6;x.drawImage(sil,.6*s,2.6*s);x.globalAlpha=shadow*.5;x.drawImage(sil,.2*s,1.2*s);
  }
  if(bevel){
    const hi=rim20(c,1.5*s,1.7*s,'#fffaf0'),lo=rim20(c,-1.6*s,-2*s,'#170a30');
    const l=layer;l.save();l.setTransform(1,0,0,1,0,0);
    l.globalCompositeOperation='source-atop';l.globalAlpha=.34*bevel;l.drawImage(lo,0,0);l.globalAlpha=.16*bevel;l.drawImage(rim20(c,-3*s,-3.6*s,'#170a30'),0,0);
    /* overlay clareia o tecido sem acinzentar o traço preto; a máscara já está dentro da peça */
    l.globalCompositeOperation='overlay';l.globalAlpha=.95*bevel;l.drawImage(hi,0,0);
    l.globalCompositeOperation='source-atop';l.globalAlpha=.2*bevel;l.drawImage(hi,0,0);
    l.restore();
  }
  x.globalAlpha=1;x.globalCompositeOperation='source-over';x.drawImage(c,0,0);x.restore();
}
/* uma peça (chapéu, acessório, detalhe de roupa): fn(camada) desenha */
function lay20(x,fn,opts){if(!fn)return;const l=layer20(x);fn(l);model20(x,l,opts)}
/* tecido preso ao corpo: recebe as sombras da arte e só aparece dentro do gato */
function cloth20(K,fn){
  const b=K.b,l=layer20(b),m=mat20(K.art);fn(l);
  l.globalCompositeOperation='source-atop';
  l.drawImage(m.dark,K.ox,K.oy,K.aw,K.ah);l.drawImage(m.light,K.ox,K.oy,K.aw,K.ah);
  /* trama do pano */
  l.globalAlpha=.07;
  for(let i=-128;i<128;i+=2.6){l.strokeStyle=(i/2.6&1)?'#fff':'#000';l.lineWidth=.6;l.beginPath();l.moveTo(i,0);l.lineTo(i+128,128);l.stroke()}
  b.save();b.globalCompositeOperation='source-atop';b.setTransform(1,0,0,1,0,0);
  const s=b.canvas.width/128,seam=rim20(l.canvas,0,1.8*s,'#140828');
  b.globalAlpha=.4;b.drawImage(seam,0,-1.4*s);b.globalAlpha=1;b.drawImage(l.canvas,0,0);b.restore();
  b.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah);
}
/* degradê curto: stops = cores igualmente espaçadas */
function grad20(x,x0,y0,x1,y1,stops){const g=x.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g}

/* ===================== o que se mexe ===================== */
let RED20=null;
function still20(){try{RED20=RED20||matchMedia('(prefers-reduced-motion: reduce)');return RED20.matches}catch(e){return false}}
/* look={sk,ht,ac}; P(u,v) leva do espaço do rosto para o desenho; view: 'f','b','s' */
function brilho20(x,look,P,sz,t,view='f'){
  if(!look||still20())return;
  const{sk,ht,ac}=look,TAU=Math.PI*2,fr=v=>v-Math.floor(v);
  const spark=(u,v,r,ph,col='#fffbe6')=>{const k=Math.max(0,Math.sin(ph*TAU));if(k<.05)return;const[a,b]=P(u,v),R=sz*r*k;x.globalAlpha=k;x.fillStyle=col;
    x.beginPath();x.moveTo(a,b-R);x.quadraticCurveTo(a,b,a+R,b);x.quadraticCurveTo(a,b,a,b+R);x.quadraticCurveTo(a,b,a-R,b);x.quadraticCurveTo(a,b,a,b-R);x.fill();x.globalAlpha=1};
  const glow=(u,v,r,col,a)=>{const[px,py]=P(u,v),R=sz*r,g=x.createRadialGradient(px,py,0,px,py,R);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=a;x.fillStyle=g;x.fillRect(px-R,py-R,R*2,R*2);x.globalAlpha=1};
  /* uma vez a cada "cada" segundos, um reflexo rápido */
  const glint=(u,v,r,cada,ph=0)=>{const k=fr(t/cada+ph)*cada;if(k<.5)spark(u,v,r,k)};
  /* partículas que sobem do corpo */
  const rise=(n,cols,vel,v0,alt,r)=>{for(let i=0;i<n;i++){const k=fr(t*vel+i/n),u=.12+fr(i*.618+.13)*.68+Math.sin(t*2+i*2)*.03;const[a,b]=P(u,v0-k*alt);x.globalAlpha=Math.sin(k*Math.PI)*.8;x.fillStyle=cols[i%cols.length];x.beginPath();x.arc(a,b,sz*r*(1-k*.4),0,TAU);x.fill()}x.globalAlpha=1};
  x.save();
  if(sk==='cosmico'){[[.2,.55],[.66,.5],[.4,.78],[.7,.8],[.3,.18],[.16,.86]].forEach(([u,v],i)=>spark(u,v,.05,fr(t*.45+i*.31),i%2?'#fff':'#ffd9ff'))}
  else if(sk==='dourado'){[[.24,.2],[.72,.52],[.34,.72],[.6,.2]].forEach(([u,v],i)=>glint(u,v,.085,2.6,i*.27))}
  else if(sk==='aurora'){rise(6,['#c8ffe8','#b9d8ff','#f0c8ff'],.24,.92,.8,.016)}
  else if(sk==='fantasma'){rise(5,['#d8fbff','#a8ecff'],.3,1,.36,.034)}
  else if(sk==='boo'){rise(4,['#f2eaff','#d8c8ff'],.22,1,.3,.026)}
  else if(sk==='chef'&&view!=='b'){rise(3,['#ffffff'],.4,.0,.22,.022)}
  else if(sk==='ciber'&&view!=='b'){const k=.5+.5*Math.sin(t*3.2),u=view==='s'?.24+k*.28:.24+k*.4,v=view==='s'?.3+k*.03:.317;glow(u,v,.09,'rgba(255,235,235,.95)',.9)}
  else if(sk==='esqueleto'&&view==='f'){const a=.35+.45*(.5+.5*Math.sin(t*2.4));EYE20.forEach(([u,v])=>glow(u,v,.085,'rgba(255,60,60,.9)',a))}
  else if(sk==='neon'){const a=.25+.35*(.5+.5*Math.sin(t*4))*(fr(t*.37)>.04?1:.2);(view==='s'?[[.6,.3]]:[[.09,.31],[.8,.29]]).forEach(([u,v])=>glow(u,v,.14,'rgba(255,43,214,.9)',ht?0:a));glow(.44,.8,.26,'rgba(0,240,255,.7)',a*.5)}
  else if(sk==='ocultista'){const cu=view==='s'?.66:.45;for(let i=0;i<3;i++){const a=t*1.3+i*TAU/3;spark(cu+Math.cos(a)*.18,.78+Math.sin(a)*.08,.045,.25,'#e0b8ff')}glow(cu,.78,.2,'rgba(197,139,255,.8)',.2+.15*Math.sin(t*2))}
  else if(sk==='astronomo'){const a=t*1.6;spark(.62+Math.cos(a)*.13,-.12+Math.sin(a)*.05,.05,.25);glint(.3,.8,.06,3.1)}
  else if(sk==='samurai'){glint(.27,-.09,.09,3.4);glint(.61,-.09,.09,3.4,.5)}
  else if(sk==='vampiro'){glint(.44,.585,.07,2.8)}
  else if(sk==='ninja'&&!ht){glint(.445,.21,.07,3.8)}
  if(ht==='aureola'){const a=t*2.1;spark(.445+Math.cos(a)*.17,-.005+Math.sin(a)*.04,.06,.25,'#fff4c0');glow(.445,-.005,.3,'rgba(255,214,110,.8)',.16+.08*Math.sin(t*2))}
  else if(ht==='coroa'){glint(.35,.02,.08,2.9);glint(.55,.05,.06,2.9,.55)}
  else if(ht==='laurel'){[[.23,.125],[.33,.08],[.445,.055],[.56,.08],[.66,.125]].forEach(([u,v],i)=>spark(u,v,.055,fr(t*.5+i*.2)))}
  else if(ht==='capuz'){glint(.44,view==='b'?.36:.0,.08,2.4)}
  else if(ht==='flores'){for(let i=0;i<2;i++){const k=fr(t*.16+i*.5),[a,b]=P(.24+i*.4+Math.sin(k*9+i)*.07,.13+k*.6);x.globalAlpha=(1-k)*.9;x.fillStyle=i?'#ffd0e0':'#e6d0ff';x.beginPath();x.ellipse(a,b,sz*.022,sz*.012,k*7,0,TAU);x.fill()}x.globalAlpha=1}
  else if(ht==='headphones'&&view!=='b'){for(let i=0;i<2;i++){const k=fr(t*.5+i*.5),[a,b]=P((i?.9:-.02)+(i?k:-k)*.1,.2-k*.24);x.globalAlpha=Math.sin(k*Math.PI);x.fillStyle=i?'#7fe3ff':'#ffd36b';x.beginPath();x.arc(a,b,sz*.022,0,TAU);x.fill();x.fillRect(a+sz*.015,b-sz*.08,sz*.01,sz*.08)}x.globalAlpha=1}
  if(view!=='b'){
    if(ac==='medalha')glint(view==='s'?.31:.43,.68,.07,3.3,.2);
    else if(ac==='oculos')glint(view==='s'?.27:.24,.3,.07,4.1);
    else if(ac==='monoculo'){const[u,v]=view==='s'?[.47,.31]:EYE20[1];glint(u+.04,v-.04,.07,3.7)}
  }
  x.restore();
}
