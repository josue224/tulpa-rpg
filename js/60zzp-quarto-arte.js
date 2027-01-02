/* ============================================================
   Quarto do Perseus: arte pintada (tools/quarto/arte.py)
   Cenários, móveis, plantas, tapetes, papéis de parede e troféus entram como imagens;
   fogo, pêndulo, velas, peixes, chuva e o resto continuam animados por código.
   Só visual: preços, donos, o que está ligado e o salvo não mudam. Sem a imagem
   (carregando ou falha), vale o desenho antigo.
   ============================================================ */
(()=>{
  const ARTE='bb8b6a592a';
  const TAU=Math.PI*2,URL0='assets/quarto/';
  const imgs={};let meta=null,pedido=false;
  function carrega(){
    if(pedido)return;pedido=true;
    fetch(URL0+'meta.json?v='+ARTE).then(r=>r.ok?r.json():Promise.reject(r.status)).then(m=>{
      meta=m;
      Object.keys(m).forEach(n=>{const i=new Image();i.onload=()=>{imgs[n]=i;aviso()};i.src=URL0+n+'.webp?v='+ARTE});
    }).catch(e=>{pedido=false;console.warn('[quarto] arte',e)});
  }
  /* prévias paradas são redesenhadas quando a arte chega */
  let t0=0;
  function aviso(){clearTimeout(t0);t0=setTimeout(()=>{
    document.querySelectorAll('canvas[data-mvp]').forEach(c=>{try{T3.quarto?.preview?.(c,c.dataset.mvp)}catch(e){}})},150)}
  const tem=n=>{if(!pedido)carrega();return!!(meta&&imgs[n])};
  function poe(x,n,dx=0,dy=0){if(!tem(n))return false;const r=meta[n];x.drawImage(imgs[n],r[0]+dx,r[1]+dy,r[2],r[3]);return true}

  const el=(x,a,b,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,Math.abs(ry),0,0,TAU);x.fill()};
  function halo(x,a,b,r,cor,f=1){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=f;const g=x.createRadialGradient(a,b,1,a,b,r);g.addColorStop(0,cor);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2);x.restore()}
  function chama(x,a,b,w,h,t,i){const s=Math.sin(t*11+i*2.3)*w*.35;x.fillStyle='#ff8a2a';x.beginPath();x.moveTo(a-w,b);x.quadraticCurveTo(a-w,b-h*.5,a+s,b-h);x.quadraticCurveTo(a+w,b-h*.5,a+w,b);x.quadraticCurveTo(a,b+w*.5,a-w,b);x.fill();el(x,a,b-h*.22,w*.45,h*.22,'#ffe27a')}
  function ceu(x,t,n,caixa,cor='#fff'){const[a,b,w,h]=caixa;for(let i=0;i<n;i++){x.globalAlpha=.2+.8*Math.abs(Math.sin(t*(.6+i%3*.3)+i));x.fillStyle=i%6?cor:'#ffd36b';const s=i%7?1.3:2.2;x.fillRect(a+(i*83+31)%w,b+(i*47+7)%h,s,s)}x.globalAlpha=1}

  /* ---------- cenários ---------- */
  const VIVO={
    quarto(x,t){ceu(x,t,9,[308,48,58,40])},
    biblioteca(x,t){chama(x,45,286,4.5,15+Math.sin(t*9)*2,t,0);halo(x,45,276,66,'rgba(255,180,80,.34)',.85+Math.sin(t*7)*.15);
      for(let i=0;i<14;i++){const p=(t*.04+i*.071)%1;x.globalAlpha=Math.sin(p*Math.PI)*.5;el(x,40+(i*71)%400+Math.sin(t*.5+i)*8,300-p*260,1.2,1.2,'#ffe9b0')}x.globalAlpha=1},
    laboratorio(x,t){[[50,'#bff0ff'],[92,'#ffc4e4'],[129,'#dcffc4']].forEach(([a,c],i)=>{for(let k=0;k<4;k++){const p=(t*.7+k*.25+i*.2)%1;x.globalAlpha=1-p;el(x,a+Math.sin(p*9+k)*4,282-p*58,1.4+k*.4,1.4+k*.4,c)}x.globalAlpha=1;halo(x,a,266,22,'rgba(150,230,255,.18)',.7+Math.sin(t*2+i)*.3)});
      x.strokeStyle='#d8fff0';x.lineWidth=1.6;x.beginPath();for(let i=0;i<=54;i+=3){const v=Math.sin(i*.35+t*5)*5*Math.sin(i/54*Math.PI)+((i+Math.floor(t*30))%27<3?-7:0);i?x.lineTo(145+i,93+v):x.moveTo(145,93+v)}x.stroke()},
    astral(){},
    dojo(x,t){for(let i=0;i<12;i++){const p=(t*.07+i*.083)%1,a=(i*97)%470+Math.sin(t+i)*18;x.globalAlpha=Math.sin(p*Math.PI)*.85;x.save();x.translate(a,p*330);x.rotate(t*1.4+i);el(x,0,0,3.4,1.9,'#f4b8cc');x.restore()}x.globalAlpha=1},
    navio(x,t){x.strokeStyle='rgba(255,255,255,.65)';x.lineWidth=1.6;for(let i=0;i<14;i++){const a=(i*71+t*14)%500-10,b=238+(i%3)*9+Math.sin(t*1.6+i)*2;x.globalAlpha=.3+.6*Math.abs(Math.sin(t*1.3+i));x.beginPath();x.moveTo(a-7,b);x.quadraticCurveTo(a,b-3,a+7,b);x.stroke()}x.globalAlpha=1;
      for(let i=0;i<3;i++){const a=(t*16+i*170)%540-30,b=70+i*26+Math.sin(t*2+i)*4,w=4+Math.sin(t*6+i)*3;x.strokeStyle='#2a3a4a';x.lineWidth=1.8;x.beginPath();x.moveTo(a-9,b-w);x.quadraticCurveTo(a-3,b-2,a,b);x.quadraticCurveTo(a+3,b-2,a+9,b-w);x.stroke()}},
    observatorio(x,t){x.save();x.beginPath();x.ellipse(240,158,205,138,0,0,TAU);x.clip();ceu(x,t,55,[38,22,404,272]);
      const p=(t*.16)%1;if(p<.16){const a=390-p*1500,b=40+p*600;x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1.4;x.beginPath();x.moveTo(a,b);x.lineTo(a+26,b-10);x.stroke()}x.restore()},
    cafeteria(x,t){x.fillStyle='#f0ecdf';x.font='700 15px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='left';x.textBaseline='alphabetic';['CAFÉ  6','LEITE  5','BOLO  10'].forEach((s,i)=>x.fillText(s,320,76+i*24));
      [60,150].forEach((a,i)=>halo(x,a,106,74,'rgba(255,190,90,.34)',.85+Math.sin(t*1.3+i*2)*.1))},
    telhado(x,t){for(let i=0;i<14;i++){if(Math.sin(t*.4+i*2.1)>.2){x.fillStyle='rgba(255,214,120,.8)';x.fillRect((i*61+17)%470,220+(i*29)%70,5,7)}}
      for(let i=0;i<55;i++){const a=(i*53+t*30)%W20,b=(i*97+t*(210+i%4*30))%420;x.strokeStyle='rgba(190,215,255,.34)';x.lineWidth=1;x.beginPath();x.moveTo(a,b);x.lineTo(a-3,b+11);x.stroke()}},
  };
  const W20=480;
  function fundo(x,bg,t){
    const n='bg_'+(VIVO[bg]?bg:'quarto'),k=VIVO[bg]?bg:'quarto';
    if(!tem(n))return false;
    x.save();x.lineCap='round';
    if(k==='astral'){
      const g=x.createRadialGradient(240,170,10,240,170,390);g.addColorStop(0,'#3b1f6e');g.addColorStop(.6,'#160b33');g.addColorStop(1,'#05030f');x.fillStyle=g;x.fillRect(0,0,480,420);
      ceu(x,t,90,[0,0,480,330]);halo(x,384,84,90,'rgba(255,110,200,.34)');
      poe(x,n,0,Math.sin(t*1.2)*3);
    }else{poe(x,n);VIVO[k](x,t)}
    x.restore();return true;
  }

  /* ---------- enfeites: imagem + o que se mexe ---------- */
  const ANIMA={
    lareira(x,t){for(let i=0;i<6;i++)chama(x,34+i*9,343,5,17+Math.sin(t*7+i*1.7)*8+(i%2)*6,t,i);halo(x,56,330,92,'rgba(255,140,50,.34)',.8+Math.sin(t*8)*.2)},
    pendulo(x,t){const a=Math.sin(t*2.2)*.32,px=28+Math.sin(a)*34,py=232+Math.cos(a)*34;x.strokeStyle='#e0b24a';x.lineWidth=2;x.beginPath();x.moveTo(28,232);x.lineTo(px,py);x.stroke();el(x,px,py,6,6,'#ffd36b');el(x,px-1.6,py-1.6,2,2,'#fff3c4')},
    mesaritual(x,t){[82,106,130].forEach((a,i)=>{const b=370+(i%2)*4;chama(x,a,b,3,9+Math.sin(t*11+i)*1.6,t,i);halo(x,a,b-4,30,'rgba(255,180,80,.36)')})},
    pocoes(x,t){[388,414,440,462].forEach((a,i)=>{const p=(t*.5+i*.27)%1;x.globalAlpha=1-p;el(x,a+Math.sin(p*8)*2,180-p*18,1.4,1.4,'#fff');x.globalAlpha=1})},
    cogumelos(x,t){[[282,399,'rgba(127,227,255,.5)'],[302,389,'rgba(197,139,255,.5)'],[320,403,'rgba(125,255,168,.5)']].forEach(([a,b,c],i)=>halo(x,a,b,30,c,.7+Math.sin(t*2+i)*.3))},
    luaprata(x,t){halo(x,448,120,42,'rgba(223,232,255,.45)',.75+Math.sin(t*1.4)*.25)},
    neon(x,t){const liga=Math.sin(t*3)>-.93&&Math.sin(t*23)>-.995,a=232,b=44;x.save();x.font='700 23px "IBM Plex Mono",monospace';x.textAlign='center';x.textBaseline='middle';
      if(liga){x.shadowColor='#ff4fd8';x.shadowBlur=11;x.fillStyle='#ffd9f6'}else x.fillStyle='#7a4a78';x.fillText('TULPA',a,b);x.restore();if(liga)halo(x,a,b,66,'rgba(255,79,216,.3)')},
    aquario(x,t){const m=meta.it_aquario,cx=m[0]+m[2]/2,cy=m[1]+m[3]*.46;[['#ffb43a',0],['#ff6a9e',2.6]].forEach(([c,f],i)=>{const a=cx+Math.sin(t*.9+f)*12,b=cy+i*11-4+Math.sin(t*1.7+f)*2,s=Math.cos(t*.9+f)<0?-1:1;el(x,a,b,5,3,c);x.beginPath();x.moveTo(a-s*4,b);x.lineTo(a-s*9,b-3.4);x.lineTo(a-s*9,b+3.4);x.closePath();x.fill();el(x,a+s*2.4,b-.8,.9,.9,'#14081c')});
      const p=(t*.4)%1;x.globalAlpha=1-p;el(x,cx+8,cy+14-p*30,1.5,1.5,'#fff');x.globalAlpha=1},
    globo(x,t){const m=meta.it_globo,cx=m[0]+m[2]/2,cy=m[1]+m[3]*.36;halo(x,cx,cy,30,'rgba(160,140,255,.4)',.7+Math.sin(t*1.6)*.3);for(let i=0;i<3;i++){const a=t*.8+i*2.1;el(x,cx+Math.cos(a)*11,cy+Math.sin(a)*7,1.4,1.4,'#fff')}},
    fliperama(x,t){const a=46,b=274;x.fillStyle=['#2a1a58','#3a1448','#103a4a'][Math.floor(t*.6)%3];x.fillRect(a-14,b-12,28,22);el(x,a+Math.sin(t*3)*9,b+Math.cos(t*2.3)*6,3,3,'#ffd36b');x.fillStyle='#7fe3ff';x.fillRect(a-7+Math.sin(t*1.9)*5,b+6,14,2.4);halo(x,a,b,34,'rgba(140,120,255,.24)')},
    vitrola(x,t){x.fillStyle='#ffe9b0';x.font='700 13px system-ui';x.textAlign='center';for(let i=0;i<2;i++){const p=(t*.35+i*.5)%1;x.globalAlpha=Math.sin(p*Math.PI)*.9;x.fillText(i?'♪':'♫',390+Math.sin(p*6+i)*9,330-p*36)}x.globalAlpha=1},
    telescopio(x,t){if(Math.sin(t*1.1)>.86)el(x,169,340,2,2,'#fff')},
  };
  /* símbolo gravado em cada taça */
  const SIMB={tf_classico:'★',tf_veu:'✦',tf_bestiario:'♣',tf_arqueo:'▲',tf_retro:'■',tf_selos:'◆',tf_memorias:'♥'};
  Object.keys(MV30).forEach(k=>{
    const m=MV30[k],n='it_'+k,antigo=m.draw,box=m.box;
    if(m.cat==='parede'||m.cat==='tapete'){ /* pintados: o nome da imagem é o próprio id */
      m.draw=(x,t)=>{if(!poe(x,k))antigo?.(x,t)};return;
    }
    if(m.cat==='janela')return;
    const desenha=(x,t)=>{
      if(!poe(x,n)){
        if(antigo)return antigo(x,t);
        x.font=`${m.s}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(m.ico,m.x,m.y);return;
      }
      ANIMA[k]?.(x,t||0);
      if(SIMB[k]){const r=meta[n];x.fillStyle='#fff8e0';x.font='700 10px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(SIMB[k],r[0]+r[2]/2,r[1]+r[3]*.34)}
    };
    m.draw=desenha;
    /* a prévia da loja enquadra a imagem quando ela já chegou */
    Object.defineProperty(m,'box',{configurable:true,enumerable:true,get:()=>tem(n)?meta[n]:box});
  });

  function abajur(x,on){
    if(!(tem('it_lampada')&&tem('it_cupula')&&tem('it_cupula_off')))return false;
    poe(x,'it_lampada');
    if(on){const g=x.createRadialGradient(420,268,4,420,268,132);g.addColorStop(0,'rgba(255,214,120,.4)');g.addColorStop(1,'rgba(255,214,120,0)');x.save();x.globalCompositeOperation='lighter';x.fillStyle=g;x.fillRect(284,136,272,264);x.restore()}
    poe(x,on?'it_cupula':'it_cupula_off');return true;
  }
  /* a arte começa a baixar quando a janela do Perseus é desenhada, não na abertura do site */
  if(typeof petRender20==='function'){const _r=petRender20;petRender20=function(){carrega();return _r.apply(this,arguments)}}

  T3.quartoArte={fundo,abajur,janela:x=>poe(x,'it_janela'),poe,tem,carrega};
})();
