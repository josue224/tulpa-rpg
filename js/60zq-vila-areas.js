/* ===================================================================
   TULPA · VILA DO PERSEUS — cenas, HUD, lojas, mapa e Dojo
   (sob demanda, pelo js/60d; motor no js/60zp)
   - Cada pessoa anda na própria Vila. O canal "tulpa-vila-<campanha>"
     só leva posição, pose, visual, emote e fala curta, e é desligado ao
     abrir um jogo, o quarto ou ao sair. Jogos continuam locais: só uma
     sala criada ou um convite liga o multijogador.
   - Economia: a mesma do quarto (PET, sempre por petTx20).
   - Visitas, trocas, loja de visual, álbum e missões são as telas que já
     existiam (js/33, js/60zk–60zn); a Vila só leva você até elas.
   - O Card-Jitsu do Dojo é treino local contra o Perseus: não vale
     Óbolos nem mexe em regra do RPG.
   IIFE: publica só T3.vila.
   =================================================================== */
(function(){
  'use strict';
  if(window.__vilaAreas60zq)return;
  window.__vilaAreas60zq=true;
  const K=T3.vilaKit,{clamp,clean}=K;
  const TAU=Math.PI*2,SPEED=250;
  const still=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
  const touchy=()=>{try{return matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<=860}catch(e){return false}};
  const FONT='"IBM Plex Sans",system-ui,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

  /* ===================== pincéis ===================== */
  function box(x,a,b,w,h,r,f,s,lw){x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||3;x.stroke()}}
  function oval(x,a,b,rx,ry,f,s,lw){x.beginPath();x.ellipse(a,b,rx,ry,0,0,TAU);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||3;x.stroke()}}
  function poly(x,pts,f,s,lw){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||3;x.lineJoin='round';x.stroke()}}
  function text(x,t,a,b,size,color,weight){x.font=(weight||700)+' '+size+'px '+FONT;x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.fillText(t,a,b)}
  function plate(x,t,cx,cy,size){x.font='800 '+size+'px '+FONT;const w=x.measureText(t).width+22;box(x,cx-w/2,cy-size*.95,w,size*1.9,size*.8,'rgba(22,14,32,.92)','#ffd36b',2);text(x,t,cx,cy+1,size,'#fff6df',800)}
  const OUT='#1b1226';

  /* casa vista de frente, um pouco de cima. (x,y,w,h) = área sólida */
  function house(o){
    return(x)=>{
      const{x:a,y:b,w,h}=o.solid,top=b-70;
      oval(x,a+w/2,b+h+4,w*.56,22,'rgba(20,12,30,.25)');
      box(x,a,b+30,w,h-30,14,o.wall,OUT,4);
      poly(x,[[a-22,b+52],[a+34,top],[a+w-34,top],[a+w+22,b+52]],o.roof,OUT,4);
      x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=3;for(let i=1;i<4;i++){const yy=top+i*(b+52-top)/4;x.beginPath();x.moveTo(a+34-i*14,yy);x.lineTo(a+w-34+i*14,yy);x.stroke()}
      const dx=a+w/2;box(x,dx-34,b+h-92,68,92,[34,34,4,4],o.door2||'#3b2416',OUT,4);oval(x,dx+17,b+h-44,4.5,4.5,'#ffd36b');
      [-1,1].forEach(s=>{const wx=dx+s*w*.3;box(x,wx-32,b+h-94,64,52,10,o.glass||'#ffe9a8',OUT,4);x.strokeStyle=OUT;x.lineWidth=3;x.beginPath();x.moveTo(wx,b+h-94);x.lineTo(wx,b+h-42);x.moveTo(wx-32,b+h-68);x.lineTo(wx+32,b+h-68);x.stroke()});
      box(x,dx-w*.42,b+54,w*.84,46,12,'#fff4da',OUT,4);let fs=24;x.font='800 '+fs+'px '+FONT;while(fs>14&&x.measureText(o.sign).width>w*.84-20){fs--;x.font='800 '+fs+'px '+FONT}text(x,o.sign,dx,b+78,fs,'#2a1830',800);
    };
  }
  /* de noite o nome dos lugares é repintado por cima da sombra, para continuar legível */
  function signBoard(x,o){
    const{x:a,y:b,w}=o.solid,dx=a+w/2,art=cena(),W=w*(art?.74:.84),H=art?40:46,top=b+(art?53:54);
    if(art){box(x,dx-W/2+3,top+5,W,H,10,'rgba(20,12,30,.35)');box(x,dx-W/2,top,W,H,10,'#7a4a2a',OUT,4);box(x,dx-W/2+5,top+5,W-10,H-10,6,'#fdeecb','#c9953f',2.5);
      [-1,1].forEach(s=>oval(x,dx+s*(W/2-2.5),top+H/2,2.6,2.6,'#ffd36b',OUT,1.5))}
    else box(x,dx-W/2,top,W,H,12,'#fff4da',OUT,4);
    let fs=art?22:24;x.font='800 '+fs+'px '+FONT;while(fs>13&&x.measureText(o.sign).width>W-22){fs--;x.font='800 '+fs+'px '+FONT}text(x,o.sign,dx,top+H/2+1,fs,'#2a1830',800);
  }
  const RUAS=[['⬆ Salão Arcade',1100,560,16],['⬅ Dojo · Casa',700,590,16],['Cassino ➡',1450,590,16],['Distrito das Lojas ➡',1560,1330,16],['PRAÇA CENTRAL',1100,662,16],['MURAL',870,594,16],['MINHA CASA',360,736,19]];
  function nightSigns(x,seen){
    V.scene.objs.forEach(o=>{if(o.sign&&seen(o.solid.x,o.solid.y,o.solid.w,120))signBoard(x,o)});
    RUAS.forEach(([t,a,b,s])=>{if(seen(a-140,b-20,280,40))plate(x,t,a,b,s)});
  }
  /* placa que encolhe a letra até caber em max */
  function plateFit(x,t,cx,cy,size,max){x.font='800 '+size+'px '+FONT;while(size>11&&x.measureText(t).width+22>max){size--;x.font='800 '+size+'px '+FONT}plate(x,t,cx,cy,size)}
  /* a arte da praça (js/60zzp-vila-cena.js); sem ela, os desenhos simples de antes */
  const cena=()=>T3.vilaCena&&T3.vilaCena.ready()?T3.vilaCena:null;
  function place(o){
    const s=o.solid,flat=house(o),o2=Object.assign({hit:[s.x-24,s.y-76,s.w+48,s.h+86],door:[s.x+s.w/2,s.y+s.h+34],sort:s.y+s.h},o);
    o2.draw=x=>{const a=cena();if(a){a.obj(x,o2.id);signBoard(x,o2)}else flat(x)};
    return o2;
  }
  function tree(tx,ty,k){
    /* três copas: carvalho, azulada e, aqui e ali, uma florida */
    const tipo=(Math.floor(tx/10)+Math.floor(ty/10))%6===0?2:k%2?0:1;
    return{solid:{x:tx,y:ty,r:16},hit:[tx-80,ty-150,160,176],sort:ty,pass:true,draw(x){
      const a=cena();if(a){a.obj(x,'tronco'+tipo,tx,ty);return}
      oval(x,tx,ty+4,46,14,'rgba(20,12,30,.22)');box(x,tx-11,ty-46,22,50,6,'#6b4427',OUT,3);
      const c=k%2?['#2f7d55','#47a06c']:['#356f78','#4f9aa0'];oval(x,tx,ty-66,48,38,c[0],OUT,3);oval(x,tx-12,ty-90,34,28,c[1],OUT,3);oval(x,tx+16,ty-76,22,18,c[1])},
      live(x,t,al){const a=cena();if(a)a.copa(x,tx,ty,tipo,t,al)}};
  }
  const rnd=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

  /* ===================== a Vila (área externa) ===================== */
  const DOORS={praca:[1100,980],mural:[870,790],salao:[1100,474],cassino:[1770,474],dojo:[430,474],casa:[360,1024],boutique:[1815,934],padaria:[1500,1294],spa:[1815,1294]};
  function vilaScene(){
    const objs=[];
    objs.push(place({id:'salao',label:'Salão Arcade',sign:'SALÃO ARCADE',solid:{x:890,y:180,w:420,h:260},wall:'#5d4a9e',roof:'#2d2260',glass:'#9ff3ff',act:()=>go('salao')}));
    objs.push(place({id:'cassino',label:'Cassino do Véu',sign:'CASSINO DO VÉU',solid:{x:1560,y:180,w:420,h:260},wall:'#8e2f4c',roof:'#43142c',glass:'#ffd36b',act:()=>go('cassino'),
      live(x,t){const s=this.solid;for(let i=0;i<15;i++){const on=still()||(i+Math.floor(t*3))%3===0;oval(x,s.x+18+i*27.5,s.y+114,6,6,on?'#fff0b0':'#a0702c',OUT,2)}}}));
    objs.push(place({id:'dojo',label:'Dojo do Véu',sign:'DOJO DO VÉU',solid:{x:220,y:180,w:420,h:260},wall:'#e7dcc3',roof:'#8c2f23',door2:'#7a2b20',glass:'#fff7e2',act:()=>go('dojo')}));
    objs.push(place({id:'boutique',label:'Boutique & Marcenaria',sign:'BOUTIQUE & MARCENARIA',solid:{x:1655,y:690,w:320,h:210},wall:'#b8845a',roof:'#6a4a86',act:()=>shopBoutique()}));
    objs.push(place({id:'padaria',label:'Padaria do Perseus',sign:'PADARIA & CAFÉ',solid:{x:1360,y:1060,w:280,h:200},wall:'#f0c98a',roof:'#b5532f',act:()=>shopFood(),live(x,t){smoke(x,1580,1022,t)}}));
    objs.push(place({id:'spa',label:'Spa & Cuidados',sign:'SPA & CUIDADOS',solid:{x:1675,y:1060,w:280,h:200},wall:'#bfe6e2',roof:'#2f7f8c',act:()=>shopSpa(),live(x,t){steam(x,1885,1030,t)}}));
    /* iglu: a porta de casa */
    objs.push({id:'casa',label:'Portal da Casa',solid:{x:230,y:800,w:260,h:180},hit:[210,730,300,260],door:DOORS.casa,sort:980,act:()=>homePanel(),draw(x){
      const art=cena();if(art){art.obj(x,'casa');plate(x,'MINHA CASA',360,736,19);return}
      oval(x,360,986,160,26,'rgba(20,12,30,.25)');
      x.beginPath();x.ellipse(360,975,142,215,0,Math.PI,TAU);x.closePath();x.fillStyle='#e9f6ff';x.fill();x.strokeStyle=OUT;x.lineWidth=4;x.stroke();
      x.strokeStyle='rgba(70,120,170,.45)';x.lineWidth=3;[[132,925],[112,872],[78,822]].forEach(([rw,yy])=>{x.beginPath();x.moveTo(360-rw,yy);x.lineTo(360+rw,yy);x.stroke()});
      x.beginPath();x.ellipse(360,976,56,92,0,Math.PI,TAU);x.closePath();x.fillStyle='#3a2550';x.fill();x.strokeStyle=OUT;x.lineWidth=4;x.stroke();
      plate(x,'MINHA CASA',360,742,20)}});
    objs.push({id:'mural',label:'Mural do Dia',solid:{x:800,y:700,w:140,h:44},hit:[786,610,168,140],door:DOORS.mural,sort:744,act:()=>muralPanel(),draw(x){
      const art=cena();if(art){art.obj(x,'mural');plate(x,'MURAL',870,594,16);return}
      oval(x,870,746,86,13,'rgba(20,12,30,.25)');box(x,812,680,14,66,4,'#6b4427',OUT,3);box(x,914,680,14,66,4,'#6b4427',OUT,3);box(x,794,622,152,94,10,'#c99a5b',OUT,4);
      [['#fff4da',808,634],['#ffd7e2',856,642],['#d7ecff',900,632],['#e2ffd9',826,672],['#fff1a8',884,674]].forEach(([c,a,b])=>box(x,a,b,34,30,3,c,OUT,2));plate(x,'MURAL',870,610,17)}});
    objs.push({id:'fonte',label:'Fazer um pedido na fonte',verb:'',solid:{x:1100,y:830,r:78},hit:[1000,720,200,170],door:DOORS.praca,sort:840,pass:true,act:()=>wish(),draw(x){
      const art=cena();if(art){art.obj(x,'fonte');plate(x,'PRAÇA CENTRAL',1100,662,16);return}
      oval(x,1100,846,112,52,'rgba(20,12,30,.22)');oval(x,1100,836,106,48,'#b9b2c9',OUT,4);oval(x,1100,830,88,37,'#69c6e6',OUT,3);box(x,1086,760,28,70,8,'#cfc9dc',OUT,3);oval(x,1100,760,40,15,'#b9b2c9',OUT,3);plate(x,'PRAÇA CENTRAL',1100,718,17)},
      live(x,t){if(still())return;for(let i=0;i<14;i++){const p=(t*.8+i/14)%1,s=i%2?1:-1,rr=14+(i%5)*11;oval(x,1100+s*rr*p*1.4,752-Math.sin(p*Math.PI)*46+p*70,3.4,4.4,'rgba(220,248,255,'+(1-p*.6)+')')}}});
    [[90,230,0],[720,150,1],[760,330,0],[1440,150,0],[1450,380,1],[2090,210,1],[2110,520,0],[110,520,1],[680,1130,0],[120,1160,1],[1180,1210,1],[1010,1380,0],[2100,860,0],[2110,1380,1],[1380,800,1],[560,720,1],[660,900,0],[90,1400,0]].forEach(([a,b,k])=>objs.push(tree(a,b,k)));
    const sc={id:'vila',name:'Vila do Perseus',w:2200,h:1500,spawn:[1100,1064],objs,
      paint(x){
        const art=cena();if(art){art.ground(x);RUAS.slice(0,4).forEach(([t,a,b,s])=>plate(x,t,a,b,s));return}
        const g=x.createLinearGradient(0,0,0,1500);g.addColorStop(0,'#5f9a6d');g.addColorStop(1,'#4c8a68');x.fillStyle=g;x.fillRect(0,0,2200,1500);
        const r=rnd(4021);for(let i=0;i<1500;i++){const a=r()*2200,b=r()*1500;x.fillStyle=r()<.5?'rgba(255,255,255,.07)':'rgba(10,40,25,.12)';x.fillRect(a,b,3,6)}
        for(let i=0;i<150;i++){const a=r()*2200,b=r()*1500,c=['#ffd36b','#ff9fc0','#d9ccff'][i%3];oval(x,a,b,4,3,c)}
        /* ruas */
        const road=(pts,w)=>{x.lineJoin=x.lineCap='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.strokeStyle='#8a735a';x.lineWidth=w+12;x.stroke();x.strokeStyle='#d8c29a';x.lineWidth=w;x.stroke()};
        road([[430,470],[430,590],[1770,590],[1770,470]],84);road([[1100,470],[1100,860]],96);road([[360,1020],[360,1100],[870,1100],[1100,900]],76);
        road([[1100,900],[1300,990],[1300,1330],[1960,1330]],76);road([[1300,990],[1600,975],[1815,950]],70);road([[1100,590],[870,800]],56);
        oval(x,1100,850,300,205,'#8a735a');oval(x,1100,850,290,196,'#e2cfa8');
        x.strokeStyle='rgba(138,115,90,.45)';x.lineWidth=3;for(let i=1;i<4;i++){x.beginPath();x.ellipse(1100,850,290-i*62,196-i*42,0,0,TAU);x.stroke()}
        /* lago */
        oval(x,380,1300,200,100,'#3d6f66');oval(x,380,1296,186,90,'#5cb2cf');[[300,1280],[420,1330],[470,1270]].forEach(([a,b])=>oval(x,a,b,24,10,'#3f9a63'));
        /* placas de rua */
        RUAS.slice(0,4).forEach(([t,a,b,s])=>plate(x,t,a,b,s));
      }};
    sc.solids=objs.map(o=>o.solid).filter(Boolean).concat([{x:380,y:1300,r:150}]);
    return sc;
  }

  /* ===================== vida na cena (barato: sem alocar, só o que está à vista) ===================== */
  /* fumaça da chaminé e vapor do spa: círculos que sobem e somem */
  function smoke(x,a,b,t){if(still())return;for(let i=0;i<5;i++){const p=(t*.3+i/5)%1;oval(x,a+Math.sin(p*5+i)*10+p*22,b-p*70,5+p*11,4+p*8,'rgba(238,232,244,'+(.5*(1-p))+')')}}
  function steam(x,a,b,t){if(still())return;for(let i=0;i<4;i++){const p=(t*.35+i/4)%1;oval(x,a+Math.sin(p*7+i*2)*8,b-p*60,4+p*9,3+p*6,'rgba(200,245,240,'+(.55*(1-p))+')')}}
  /* clima por cena, em coordenadas da tela do mundo visível (cx,cy,vw,vh) */
  const AMB={vila:{n:9,c:['#ffb3d1','#ffe27a','#bda8ff'],k:'bf'},salao:{n:14,c:['#9ff3ff','#ff9fe0','#fff0a0'],k:'px'},cassino:{n:12,c:['#ffd36b','#fff0b0'],k:'sp'},dojo:{n:10,c:['#ffc2d6','#ffe3ec'],k:'pt'}};
  function ambient(x,t,cx,cy,vw,vh,id){
    if(still())return;const A=AMB[id];if(!A)return;
    for(let i=0;i<A.n;i++){
      const r1=((i*7919)%97)/97,r2=((i*104729)%89)/89,col=A.c[i%A.c.length];
      if(A.k==='bf'){ /* borboletas passeando */
        if(T3.vilaCena&&T3.vilaCena.ready()&&T3.vilaCena.clima()==='chuva')return;
        const px=cx+vw*(.1+.8*((r1+Math.sin(t*.13+i)*.08+1)%1)),py=cy+vh*(.15+.6*((r2+Math.cos(t*.11+i*2)*.1+1)%1))+Math.sin(t*2.2+i)*10,f=Math.abs(Math.sin(t*9+i*3));
        x.fillStyle=col;x.strokeStyle='rgba(27,18,38,.7)';x.lineWidth=1.5;
        for(const sd of[-1,1]){x.beginPath();x.ellipse(px+sd*5*f,py,6*f+1,8,sd*.5,0,TAU);x.fill();x.stroke()}
      }else if(A.k==='pt'){ /* pétalas descendo */
        const p=(t*.06+r1)%1,px=cx+((r2+p*.3+Math.sin(t*.7+i)*.03+1)%1)*vw,py=cy+p*vh;oval(x,px,py,5,3,col);
      }else if(A.k==='sp'){ /* brilhos dourados piscando */
        const a=Math.max(0,Math.sin(t*1.6+i*2.1)),px=cx+r1*vw,py=cy+r2*vh;
        if(a>.2){x.fillStyle='rgba(255,226,140,'+a*.8+')';x.fillRect(px-1,py-5*a,2,10*a);x.fillRect(px-5*a,py-1,10*a,2)}
      }else{ /* pixels subindo, clima de fliperama */
        const p=(t*.05+r1)%1,px=cx+r2*vw,py=cy+vh*(1-p);x.fillStyle=col;x.globalAlpha=.55*Math.sin(p*Math.PI);x.fillRect(px,py,4,4);x.globalAlpha=1;
      }
    }
  }
  /* faíscas do pedido na fonte */
  function wish(){
    if(!V||V.panel)return;stopWalk();
    const n=reduced()?0:26;for(let i=0;i<n;i++){const a=Math.random()*TAU,sp=60+Math.random()*120;V.sparks.push({x:1100,y:810,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-120,t:0})}
    const art=cena();if(art)art.evento('moeda');else try{fx5('confirm')}catch(e){}
    const w=['✨ Pedi para o Perseus ganhar um petisco!','✨ Pedi uma sala cheia de amigos!','✨ Pedi sorte nos dados!','✨ Pedi um dia sem Trauma!'];
    say(w[Math.floor(Math.random()*w.length)]);announce('Você fez um pedido na fonte.');
  }
  const reduced=still;

  /* ===================== interiores ===================== */
  function room(id,name,w,h,floor,wall,deco,objs,back){
    const exit={id:'sair',label:'Voltar à Vila',verb:'',solid:null,hit:[w/2-90,h-110,180,110],door:[w/2,h-70],sort:0,act:()=>go('vila',back),draw(x){if(int()){box(x,w/2-92,h-96,184,96,[92,92,0,0],'#7a4a2a',OUT,5);box(x,w/2-74,h-80,148,80,[74,74,0,0],'#ffe2a8','#c9953f',4);box(x,w/2-60,h-14,120,14,4,'#b23a4e',OUT,3)}
      else box(x,w/2-80,h-70,160,70,[18,18,0,0],'#2a1830','#ffd36b',3);plate(x,'Voltar à Vila',w/2,h-(int()?100:78),17)}};
    const sc={id,name,w,h,spawn:[w/2,h-156],objs:objs.concat(exit),
      paint(x){x.fillStyle=floor[0];x.fillRect(0,0,w,h);for(let i=0;i<w/80;i++)for(let j=0;j<h/80;j++)if((i+j)%2){x.fillStyle=floor[1];x.fillRect(i*80,j*80,80,80)}
        x.fillStyle=wall;x.fillRect(0,0,w,130);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(0,130,w,12);plate(x,deco,w/2,92,28)}};
    sc.solids=objs.map(o=>o.solid).filter(Boolean).concat([{x:0,y:0,w,h:120}]);
    return sc;
  }
  const int=()=>T3.vilaInt&&T3.vilaInt.ready()?T3.vilaInt:null;
  /* lojas por dentro: ícones, cenário e cenas (js/60zzp-vila-lojas) */
  const loja=()=>T3.vilaLoja&&T3.vilaLoja.ready()?T3.vilaLoja:null;
  const ico=(k,emoji)=>loja()?loja().icone(k,emoji):'<span class="vl-gi" aria-hidden="true">'+emoji+'</span>';
  const cenaHtml=(id,alt)=>loja()?loja().palco(id,alt):'';
  const montaCena=b=>{const c=b.querySelector('[data-cena]'),p=mine();if(c&&p)loja().monta(c,c.dataset.cena,p.eq,K.drawCat)};
  function cabinet(g,i,cx,cy){
    const d=GAMES12[g],hue=(i*47)%360;
    return{id:'g:'+g,game:g,label:d.name,verb:'Jogar ',solid:{x:cx-48,y:cy-34,w:96,h:48},hit:[cx-70,cy-140,140,178],door:[cx,cy+48],sort:cy+14,n:i,act:()=>{int()&&int().ficha();gamePanel(g)},
      live(x,t){const a=int();if(a)a.tela(x,t,g,i,cx,cy)},draw(x){
      const a=int();if(a){a.gabinete(x,i,cx,cy);plateFit(x,String(d.short||d.name),cx,cy+16,17,128);return}
      oval(x,cx,cy+18,62,13,'rgba(0,0,0,.3)');box(x,cx-48,cy-112,96,128,[20,20,6,6],'hsl('+hue+',46%,36%)',OUT,4);box(x,cx-36,cy-96,72,58,8,'#10162a',OUT,3);
      x.font='34px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(d.ico||'🎮',cx,cy-66);
      box(x,cx-40,cy-30,80,22,5,'hsl('+hue+',40%,22%)',OUT,3);oval(x,cx-18,cy-19,6,6,'#ff5d73',OUT,2);oval(x,cx+4,cy-19,5,5,'#ffd36b',OUT,2);oval(x,cx+20,cy-19,5,5,'#69e6b0',OUT,2);
      plateFit(x,String(d.short||d.name),cx,cy+32,18,156)}};
  }
  const TABLEG=['blackjack','uno','velha','stop','rinha','volley','pacman','buckshot','dama','battletabs','vinteum','torneio'],DOJOG=['card_jitsu'];
  function table(g,i,cx,cy){
    const d=GAMES12[g];
    return{id:'g:'+g,game:g,label:'Mesa de aposta: '+d.name,verb:'',solid:{x:cx,y:cy,r:62},hit:[cx-100,cy-100,200,185],door:[cx,cy+86],sort:cy+30,act:()=>openCasa({tab:'pvp',game:g}),
      live(x,t){const a=int();if(a)a.tela(x,t,g,i,cx,cy)},draw(x){
      const a=int();if(a){const dj=g==='card_jitsu';a.obj(x,dj?'mesa_dojo':'mesa'+(i%2),cx,cy,dj?0:104);a.tela(x,0,g,i,cx,cy);plateFit(x,String(d.short||d.name),cx,cy+44,18,190);return}
      oval(x,cx,cy+36,96,24,'rgba(0,0,0,.34)');box(x,cx-14,cy-6,28,46,6,'#4a2c18',OUT,3);oval(x,cx,cy-14,90,46,'#6b3a1e',OUT,4);oval(x,cx,cy-18,76,36,i%2?'#1f7a55':'#7a2140',OUT,3);
      x.font='34px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(d.ico||'🎲',cx,cy-22);
      oval(x,cx-44,cy-16,9,6,'#ffd36b',OUT,2);oval(x,cx+46,cy-24,9,6,'#ffd36b',OUT,2);plateFit(x,String(d.short||d.name),cx,cy+50,18,190)}};
  }
  const readyGames=()=>Object.keys(GAMES12).filter(g=>GAMES12[g].status!=='soon');
  /* ---------- setores das salas: cada um com tapete e placa ---------- */
  const SALAO=[
    {t:'🏃 CORRIDA E PULO',c:'#9ff3ff',g:['rhythm','fuga','runner','vazio','corrida','voo','salto','elemental_duo','coleta','ritmo']},
    {t:'⚔ AÇÃO E ARENA',c:'#ff9fb8',g:['doom','julgamento','rinha','abismo','tank_boom','slither','agar','pacman','volley','ice_breaker','arena']},
    {t:'🧩 RACIOCÍNIO E CALMA',c:'#c9b6ff',g:['sudoku','blast','termo','eco','dama','velha','battletabs','santuario','trono','poco','clicker','sinal','frequencia','vigilia']},
    {t:'🎲 MESA E GRUPO',c:'#ffe27a',g:['uno','blackjack','buckshot','card_jitsu','stop','codenames','gartic','diner','vinteum']}];
  const CASSINO=[
    {t:'🃏 CARTAS E MESA',c:'#69e6b0',x:270,g:['blackjack','uno','stop','velha','dama','vinteum']},
    {t:'⚔ DUELOS',c:'#ffb36b',x:830,g:['rinha','volley','pacman','buckshot','battletabs','torneio']}];
  function rug(x,a,b,w,h,c){x.save();x.globalAlpha=.1;box(x,a,b,w,h,26,c);x.globalAlpha=.55;box(x,a,b,w,h,26,null,c,4);x.restore()}
  const BUILD={
    vila:vilaScene,
    salao(){
      /* jogo sem setor (novo no Arcade) entra no menor deles, para nunca sumir do Salão */
      const ready=readyGames(),sec=SALAO.map(s=>({t:s.t,c:s.c,g:s.g.filter(g=>ready.includes(g))}));
      ready.filter(g=>!sec.some(s=>s.g.includes(g))).forEach(g=>sec.slice().sort((p,q)=>p.g.length-q.g.length)[0].g.push(g));
      const w=1500,objs=[],decor=[];let top=170,i=0;
      for(let r=0;r<sec.length;r+=2){
        const pair=sec.slice(r,r+2),hh=Math.max(1,...pair.map(s=>Math.ceil(s.g.length/4)))*200+20;
        pair.forEach((s,side)=>{
          const left=side?832:24,mid=left+322;decor.push({s,left,mid,top,hh});
          s.g.forEach((g,k)=>{
            const row=Math.floor(k/4),inRow=Math.min(4,s.g.length-row*4); /* fileira incompleta fica centralizada */
            objs.push(cabinet(g,i++,mid+(k%4-(inRow-1)/2)*164,top+160+row*200));
          });
        });
        top+=hh+30;
      }
      const h=top+210;
      const desk={id:'balcao',label:'Balcão: salas abertas e ranking',verb:'',solid:{x:430,y:h-150,w:220,h:50},hit:[420,h-220,240,140],door:[540,h-70],sort:h-100,act:()=>openHall(),draw(x){
        const a=int();if(a){a.balcao(x,540,h-122);plate(x,'Balcão: salas e ranking',540,h-232,18);return}
        oval(x,540,h-96,128,18,'rgba(0,0,0,.3)');box(x,430,h-168,220,70,12,'#6b3a8e',OUT,4);box(x,442,h-156,196,22,6,'#2d2260',OUT,3);plate(x,'Balcão: salas e ranking',540,h-184,18)}};
      const sc=room('salao','Salão Arcade',w,h,['#2b2145','#33284f'],'#171030','SALÃO ARCADE',objs.concat(desk),DOORS.salao);
      const base=sc.paint,simples=sc.solids;sc.paint=x=>{const a=int();
        if(a){const cor=['rgba(90,230,255,','rgba(255,95,196,','rgba(170,130,255,','rgba(255,205,90,'];
          a.fundo(x,sc,'SALÃO ARCADE',objs.map(o=>[o.door[0],o.door[1]-16,86,cor[o.n%4]]));
          sc.solids=simples.concat(a.solidos(w,'salao'));
          decor.forEach(d=>{a.tapete(x,d.left,d.top,644,d.hh,d.s.c);plate(x,d.s.t,d.mid,d.top-9,20)});return}
        base(x);decor.forEach(d=>{rug(x,d.left,d.top,644,d.hh,d.s.c);plate(x,d.s.t,d.mid,d.top+6,20)})};
      return sc},
    cassino(){
      const casa={id:'casa-apostas',label:'Casa de Apostas',solid:{x:415,y:200,w:270,h:70},hit:[395,130,310,220],door:[550,340],sort:270,act:()=>openCasa(),live(x,t){if(!int()||still())return;const p=Math.floor(t*5);for(let k=0;k<16;k++){if((k+p)%4)continue;const an=k*Math.PI/8;oval(x,550+Math.cos(an)*43,270-108-30-Math.sin(an)*43,3.5,3.5,'#fff6cf')}},draw(x){
        const a=int();if(a){a.obj(x,'casa_apostas',550,270,150);plate(x,'CASA DE APOSTAS · 7 jogos e mesas',550,288,15);return}
        oval(x,550,284,150,26,'rgba(0,0,0,.34)');box(x,415,190,270,92,14,'#2a1240',OUT,4);box(x,429,202,242,26,8,'#ffd36b',OUT,3);
        text(x,'CASA DE APOSTAS',550,216,17,'#2a1240',900);[['📈',460],['💣',510],['🔮',560],['🎲',610],['🃏',660]].forEach(([e,cx])=>text(x,e,cx,252,24,'#fff'));
        plate(x,'7 jogos e mesas entre jogadores',550,168,15)}};
      /* duas colunas por setor (2 · 2 · 1), corredor livre do balcão à saída */
      const tables=[];let i=0;
      CASSINO.forEach(s=>s.g.filter(g=>GAMES12[g]).forEach((g,k,l)=>{
        const row=Math.floor(k/2),alone=k===l.length-1&&k%2===0;
        tables.push(table(g,i++,s.x+(alone?0:(k%2?100:-100)),430+row*180));
      }));
      const sc=room('cassino','Cassino do Véu',1100,900,['#4b1730','#551c37'],'#250a19','CASSINO DO VÉU',tables.concat(casa),DOORS.cassino);
      const base=sc.paint,simples=sc.solids;sc.paint=x=>{const a=int();
        if(a){a.fundo(x,sc,'CASSINO DO VÉU',tables.map(o=>[o.door[0],o.door[1]-100,130,'rgba(255,190,90,']).concat([[550,250,210,'rgba(255,200,110,']]));sc.solids=simples.concat(a.solidos(sc.w,'cassino'));
          box(x,505,300,90,600,14,'#8c1d3a','#d6a650',4);box(x,517,310,66,580,8,null,'rgba(255,214,140,.5)',2);
          CASSINO.forEach(s=>{a.tapete(x,s.x-210,298,420,574,s.c);plate(x,s.t,s.x,300,18)});return}
        base(x);box(x,505,290,90,610,14,'#7a1f3d','#ffd36b',3);
        CASSINO.forEach(s=>{rug(x,s.x-210,336,420,536,s.c);plate(x,s.t,s.x,338,20)})};
      return sc},
    dojo(){
      const sensei={id:'sensei',label:'Treinar Card-Jitsu',verb:'',solid:{x:550,y:320,r:46},hit:[450,170,200,230],door:[550,420],sort:330,act:()=>dojoPanel(),draw(x){
        if(int())int().obj(x,'almofada',550,332,114);else oval(x,550,332,110,34,'#7a2b20',OUT,4);K.drawCat(x,550,330,{dir:'down',phase:0,eq:{sk:'orig'}},true);plate(x,'Sensei Perseus: Card-Jitsu',550,378,18)}};
      const belts={id:'faixas',label:'Ver o quadro de faixas',verb:'',solid:{x:150,y:190,w:200,h:34},hit:[140,130,220,110],door:[250,262],sort:224,act:()=>dojoPanel('faixas'),draw(x){
        if(int())int().obj(x,'faixas',250,224,112);else box(x,150,144,200,80,8,'#caa66d',OUT,4);BELTS.forEach((b,i)=>box(x,160+i*18.4,160,13,50,3,b[2],OUT,2));plate(x,'Faixas',250,138,18)}};
      const mesa=GAMES12.card_jitsu&&GAMES12.card_jitsu.status!=='soon'?[table('card_jitsu',0,830,520)]:[];
      const sc=room('dojo','Dojo do Véu',1100,860,['#c9b57f','#bfa970'],'#5a1f18','DOJO DO VÉU',[sensei,belts].concat(mesa),DOORS.dojo);
      const base=sc.paint,simples=sc.solids;sc.paint=x=>{const a=int();if(!a)return base(x);
        a.fundo(x,sc,'DOJO DO VÉU',[[550,320,260,'rgba(255,214,140,'],[830,520,170,'rgba(255,190,110,']]);sc.solids=simples.concat(a.solidos(sc.w,'dojo'));
        a.tapete(x,330,250,440,210,'#d85a4a')};
      return sc}
  };

  /* ===================== estado ===================== */
  let V=null;
  const mine=()=>{try{petLoad20();return PET}catch(e){return null}};
  const myName=()=>{try{return clean(mgName(),32)}catch(e){return'Perseus'}};
  function snapshot(){const p=mine();return{s:V.scene.id,x:V.me.x,y:V.me.y,d:V.me.dir,mv:V.me.moving?1:0,n:myName(),eq:p?{sk:p.eq.sk,ht:p.eq.ht,ac:p.eq.ac}:{},say:V.me.sayUntil>performance.now()?V.me.say:'',sid:V.me.sid}}

  /* ===================== cenas ===================== */
  function sceneOf(id){return V.cache[id]||(V.cache[id]=BUILD[id]())}
  function bake(sc){
    if(V.baked===sc)return;
    freeBake();
    const k=V.lite?.7:sc.id==='vila'&&cena()?1.25:1,bg=document.createElement('canvas');bg.width=Math.round(sc.w*k);bg.height=Math.round(sc.h*k);
    const x=bg.getContext('2d');x.scale(k,k);sc.paint(x);V.bg=bg;
    V.sprites=sc.objs.map(o=>{const[a,b,w,h]=o.hit,p=40,c=document.createElement('canvas');c.width=Math.ceil((w+p*2)*k*1.25);c.height=Math.ceil((h+p*2)*k*1.25);
      const y=c.getContext('2d');y.scale(c.width/(w+p*2),c.height/(h+p*2));y.translate(p-a,p-b);o.draw(y);return{o,c,x:a-p,y:b-p,w:w+p*2,h:h+p*2}});
    V.baked=sc;
  }
  function freeBake(){if(!V)return;if(V.bg){V.bg.width=V.bg.height=1;V.bg=null}(V.sprites||[]).forEach(s=>{s.c.width=s.c.height=1});V.sprites=[];V.baked=null}
  function enter(id,pos){
    const sc=sceneOf(id);V.scene=sc;V.hover=null;bake(sc);T3.vilaCena&&T3.vilaCena.cala();
    sc.objs.forEach(o=>{if(o.act&&!o.__gm){o.__gm=1;const a=o.act;o.act=function(){if(V)V.lastAct=o.id;return a.apply(this,arguments)}}});
    const p=pos||sc.spawn;V.me.x=p[0];V.me.y=p[1];V.me.path=[];V.me.goal=null;V.dust.length=0;V.sparks.length=0;V.cam=null;
    V.root.querySelector('#vlName').textContent=sc.name;V.root.dataset.scene=id;musicSync();
    announce('Você está em: '+sc.name);V.net.now();
  }
  /* trilha: o T3.ost (js/60zh, núcleo do Arcade) lê body.vila-on e data-scene; aqui só pedimos a conferência */
  function musicSync(){try{T3.ost&&T3.ost.sync()}catch(e){console.warn('[vila] música',e)}}
  async function musicInit(){try{if(await T3.arcLoader.ensureCore()===false||!V)return;musicSync();const b=V.root.querySelector('#vlOst');if(b&&!b.firstChild){b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5V6l11-2.5V15"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="15" r="2.5"/></svg>'}}catch(e){console.warn('[vila] música',e)}}
  /* troca de cena com a tela de carregamento. Interiores precisam da lista de jogos. */
  async function go(id,pos,then,label){
    if(!V||V.busy)return;V.busy=true;closePanel(true);stopWalk();
    const C=T3.carga;C.show({t:label||({vila:'Voltando à Vila',salao:'Salão Arcade',cassino:'Cassino do Véu',dojo:'Dojo do Véu'})[id],s:'Mudando de cena',p:.3});
    try{
      if(id==='salao'||id==='cassino'){if(await T3.arcLoader.ensureCore()===false)return}
      await new Promise(r=>setTimeout(r,still()?0:140));
      if(!V)return;if(id!=='vila'&&V.scene.id==='vila'&&cena())cena().evento('porta');enter(id,pos);if(then)then();
    }catch(e){console.warn('[vila] cena',e);toast('Não deu para abrir esse lugar.')}
    finally{C.hide(260);if(V)V.busy=false}
  }

  /* ===================== andar ===================== */
  function stopWalk(){if(!V)return;V.me.path=[];V.me.goal=null;V.keys.clear();V.stick=null;const n=V.root.querySelector('#vlStick i');if(n)n.style.transform=''}
  function walkTo(p,goal){
    const m=V.me;m.path=K.path(V.scene,[m.x,m.y],p);m.goal=goal||null;
    V.mark={x:p[0],y:p[1],t:0};
    if(!m.path.length&&goal&&Math.hypot(m.x-goal.door[0],m.y-goal.door[1])<40){m.goal=null;goal.act()}
  }
  function inputVec(){
    let dx=0,dy=0;const k=V.keys;
    if(k.has('ArrowLeft')||k.has('KeyA'))dx--;if(k.has('ArrowRight')||k.has('KeyD'))dx++;
    if(k.has('ArrowUp')||k.has('KeyW'))dy--;if(k.has('ArrowDown')||k.has('KeyS'))dy++;
    if(V.stick&&(Math.abs(V.stick[0])>.18||Math.abs(V.stick[1])>.18)){dx=V.stick[0];dy=V.stick[1]}
    const l=Math.hypot(dx,dy);return l>1?[dx/l,dy/l]:[dx,dy];
  }
  function step(dt){
    const m=V.me,sc=V.scene;let[vx,vy]=V.panel?[0,0]:inputVec();
    if(vx||vy){m.path=[];m.goal=null}
    else if(m.path.length){const t=m.path[0],dx=t[0]-m.x,dy=t[1]-m.y,d=Math.hypot(dx,dy);
      if(d<=SPEED*dt){m.x=t[0];m.y=t[1];m.path.shift();if(!m.path.length&&m.goal){const g=m.goal;m.goal=null;if(Math.hypot(m.x-g.door[0],m.y-g.door[1])<60){m.dir='up';g.act()}}}
      else{vx=dx/d;vy=dy/d}
    }
    const moving=!!(vx||vy);
    if(moving){
      if(!m.path.length){const nx=m.x+vx*SPEED*dt,ny=m.y+vy*SPEED*dt;
        /* desliza na parede quando um dos eixos ainda está livre */
        if(!K.blockedAt(sc,nx,m.y))m.x=nx;if(!K.blockedAt(sc,m.x,ny))m.y=ny}
      else{m.x+=vx*SPEED*dt;m.y+=vy*SPEED*dt}
      m.dir=Math.abs(vx)>Math.abs(vy)*.9?(vx<0?'left':'right'):(vy<0?'up':'down');
      const before=Math.floor(m.phase/Math.PI);m.phase+=dt*11;
      if(Math.floor(m.phase/Math.PI)!==before){
        /* na praça o passo soa e levanta o que está no chão: grama, pedra, madeira ou poça */
        let cor=null;const art=sc.id==='vila'&&cena();
        try{if(art)cor=art.passo(m.x,m.y);else if(sc.id!=='vila'&&int())cor=int().passo(sc.id);else T3.perseusVoz&&T3.perseusVoz.passo()}catch(e){}
        if(!still()&&V.dust.length<40)for(let i=0;i<3;i++)V.dust.push({x:m.x+(Math.random()-.5)*34,y:m.y+(Math.random()-.5)*8,vx:-vx*30+(Math.random()-.5)*30,vy:-vy*14-Math.random()*22,t:0,c:cor&&cor[i%2]});}
    }else m.phase+=dt*3;
    if(m.moving!==moving){m.moving=moving;V.net.now()}
    for(let i=V.dust.length-1;i>=0;i--){const p=V.dust[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>.5)V.dust.splice(i,1)}
    for(let i=V.sparks.length-1;i>=0;i--){const p=V.sparks[i];p.t+=dt;p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>.9)V.sparks.splice(i,1)}
    if(V.mark){V.mark.t+=dt;if(V.mark.t>.7)V.mark=null}
    V.net.step(dt);V.net.tick();
    if(sc.id==='vila'&&cena()){const cats=[m];V.net.peers.forEach(q=>{if(q.s==='vila')cats.push(q)});try{cena().step(dt,cats)}catch(e){console.warn('[vila] praça',e)}}
    if(sc.id!=='vila'&&int())int().step(sc.id);
    near();
  }
  function near(){
    const m=V.me;let best=null,bd=74;
    for(const o of V.scene.objs){if(!o.act)continue;const d=Math.hypot(m.x-o.door[0],m.y-o.door[1]);if(d<bd){bd=d;best=o}}
    if(best===V.near)return;V.near=best;const b=V.root.querySelector('#vlUse');
    b.hidden=!best;if(best)b.querySelector('span').textContent=(best.verb===undefined?'Entrar: ':best.verb)+best.label;
  }
  const use=()=>{if(V&&V.near&&!V.panel){stopWalk();V.near.act()}};

  /* ===================== desenho ===================== */
  function fit(){
    const cv=V.cv,w=V.root.clientWidth||innerWidth,h=V.root.clientHeight||innerHeight,dpr=Math.min(window.tulpaQ==='leve'||(navigator.deviceMemory||8)<=4?1.25:V.lite?1.5:1.75,devicePixelRatio||1);
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);V.vw=w;V.vh=h;V.dpr=dpr;
    V.zoom=w<=600?.7:w<=1000?.82:clamp(w/1500,.9,1.25);V.cam=null;
  }
  function camera(dt){
    const sc=V.scene,vw=V.vw/V.zoom,vh=V.vh/V.zoom;
    const cx=sc.w<=vw?(sc.w-vw)/2:clamp(V.me.x-vw/2,0,sc.w-vw),cy=sc.h<=vh?(sc.h-vh)/2:clamp(V.me.y-40-vh/2,-70,sc.h-vh+90);
    if(!V.cam||still())V.cam=[cx,cy];else{const k=1-Math.exp(-dt*8);V.cam[0]+=(cx-V.cam[0])*k;V.cam[1]+=(cy-V.cam[1])*k}
  }
  /* o que está debaixo do ponteiro: o mesmo teste vale para o toque e para o realce do mouse */
  function pick(e){
    const r=V.cv.getBoundingClientRect(),wx=(e.clientX-r.left)/V.zoom+V.cam[0],wy=(e.clientY-r.top)/V.zoom+V.cam[1];
    for(const q of V.net.peers.values())if(q.s===V.scene.id&&Math.abs(wx-q.x)<44&&wy<q.y+16&&wy>q.y-100)return{q,wx,wy};
    const o=V.scene.objs.filter(k=>k.act&&!(k.pass)&&wx>=k.hit[0]&&wx<=k.hit[0]+k.hit[2]&&wy>=k.hit[1]&&wy<=k.hit[1]+k.hit[3]).sort((a,b)=>b.sort-a.sort)[0];
    return{o,wx,wy};
  }
  function nameTag(x,n,px,py,me){x.font='700 15px '+FONT;const w=x.measureText(n).width+16;box(x,px-w/2,py+10,w,23,11,me?'rgba(255,211,107,.96)':'rgba(22,14,32,.86)');text(x,n,px,py+22,15,me?'#2a1830':'#fff6df',700)}
  function bubble(x,t,px,py){
    x.font='600 17px '+FONT;const words=t.split(' '),lines=[];let cur='';words.forEach(w=>{const s=cur?cur+' '+w:w;if(x.measureText(s).width>210&&cur){lines.push(cur);cur=w}else cur=s});if(cur)lines.push(cur);
    const bw=Math.min(250,Math.max(...lines.map(l=>x.measureText(l).width))+26),bh=lines.length*21+16,top=py-122-bh;
    box(x,px-bw/2,top,bw,bh,14,'#fffaf0','#2a1830',3);poly(x,[[px-8,top+bh-1],[px+8,top+bh-1],[px,top+bh+11]],'#fffaf0');
    lines.forEach((l,i)=>text(x,l,px,top+18+i*21,17,'#2a1830',600));
  }
  function draw(t){
    const x=V.cv.getContext('2d'),sc=V.scene,[cx,cy]=V.cam,k=V.zoom*V.dpr;
    x.setTransform(1,0,0,1,0,0);x.fillStyle=sc.id==='vila'?'#2f5644':'#120c1e';x.fillRect(0,0,V.cv.width,V.cv.height);
    x.setTransform(k,0,0,k,-cx*k,-cy*k);
    x.drawImage(V.bg,0,0,sc.w,sc.h);
    if(V.mark){const p=V.mark.t/.7;x.strokeStyle='rgba(255,246,223,'+(1-p)+')';x.lineWidth=3;x.beginPath();x.ellipse(V.mark.x,V.mark.y,10+p*20,5+p*10,0,0,TAU);x.stroke()}
    const vw=V.vw/V.zoom,vh=V.vh/V.zoom,seen=(a,b,w,h)=>a+w>cx&&a<cx+vw&&b+h>cy&&b<cy+vh;
    const art=sc.id==='vila'?cena():null;art&&art.under(x,t,seen);
    if(sc.id!=='vila'&&int())int().vivo(x,t,sc.w,sc.id);
    V.dust.forEach(p=>p.c?oval(x,p.x,p.y,2.5+p.t*5,2+p.t*3,'rgba('+p.c+','+(.9-p.t*1.7)+')'):oval(x,p.x,p.y,5+p.t*10,4+p.t*7,'rgba(238,222,190,'+(.55-p.t)+')'));
    const list=V.sprites.map(s=>({y:s.o.sort,f(){if(!seen(s.x,s.y,s.w,s.h))return;
      /* quem passa por trás de uma árvore continua à vista */
      const hide=s.o.pass&&V.me.y<s.o.sort&&V.me.y>s.y+20&&Math.abs(V.me.x-(s.x+s.w/2))<s.w/3;
      if(hide)x.globalAlpha=.55;x.drawImage(s.c,s.x,s.y,s.w,s.h);x.globalAlpha=1;s.o.live&&s.o.live(x,t,hide?.55:1)}}));
    art&&art.sprites(x,list,t);
    const cats=[{u:null,x:V.me.x,y:V.me.y,dir:V.me.dir,moving:V.me.moving,phase:V.me.phase,eq:mine()?.eq,n:myName(),say:V.me.sayUntil>performance.now()?V.me.say:''}];
    V.net.peers.forEach(q=>{if(q.s===sc.id)cats.push({...q,say:q.sayUntil>performance.now()?q.say:''})});
    cats.forEach(c=>list.push({y:c.y,f(){if(!seen(c.x-60,c.y-140,120,180))return;if(!c.u)dojoAura(x,c);K.drawCat(x,c.x,c.y,c,still());if(!c.u)dojoBelt(x,c)}}));
    const v3=T3.vila3;v3&&v3.sprites(x,list,cats,sc,t);
    list.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
    v3&&v3.after(x,cats,sc,t,cx,cy,vw,vh);
    art&&art.luzes(x,cats,seen,cx,cy,vw,vh);
    if(v3&&sc.id==='vila'&&v3.hora()!=='manha')nightSigns(x,seen);
    art&&art.tempo(x,t,cx,cy,vw,vh);
    /* lugar em destaque: contorno claro no que o ponteiro ou o Perseus alcança */
    const alvo=!V.panel&&(V.hover||V.near);if(alvo&&alvo.hit&&alvo.id!=='sair'){const q=alvo.hit;x.globalAlpha=.9;box(x,q[0]+6,q[1]+6,q[2]-12,q[3]-12,18,null,'#ffd36b',4);x.globalAlpha=1}
    cats.forEach(c=>{if(seen(c.x-60,c.y-140,120,180))nameTag(x,c.n,c.x,c.y,!c.u)});
    cats.forEach(c=>{if(c.say)bubble(x,c.say,c.x,c.y)});
    ambient(x,t,cx,cy,vw,vh,sc.id);
    V.sparks.forEach(p=>oval(x,p.x,p.y,3,3,'rgba(255,230,140,'+(1-p.t/.9)+')'));
    if(V.near&&!V.panel){const d=V.near.door,b=still()?0:Math.sin(t*5)*5;poly(x,[[d[0]-12,d[1]-132+b],[d[0]+12,d[1]-132+b],[d[0],d[1]-114+b]],'#ffd36b',OUT,3)}
  }
  function loop(now){
    if(!V||!V.run)return;V.raf=requestAnimationFrame(loop);
    const dt=Math.min(.05,Math.max(0,(now-V.last)/1000));V.last=now;
    try{step(dt);if(!V||!V.run)return;T3.vila3&&T3.vila3.frame(V.root,V.me,V.scene);camera(dt);draw(now/1000)}catch(e){console.warn('[vila] quadro',e)}
  }
  /* com um jogo, o quarto ou outra janela do Arcade por cima, a Vila para por completo */
  function setRun(on){
    if(!V||V.run===on)return;V.run=on;
    if(on){V.net.join();V.last=performance.now();V.root.removeAttribute('inert');V.root.classList.remove('off');fit();purse();V.raf=requestAnimationFrame(loop);musicSync()}
    else{cancelAnimationFrame(V.raf);V.raf=0;stopWalk();T3.vilaCena&&T3.vilaCena.cala();V.net.leave();V.root.setAttribute('inert','');V.root.classList.add('off');musicSync()}
  }
  const covered=()=>!!(typeof MG!=='undefined'&&MG.open);

  /* ===================== janelas ===================== */
  const $v=s=>V.root.querySelector(s);
  function announce(t){const e=$v('#vlLive');if(e)e.textContent=t}
  function panel(title,html,bind,cls){
    stopWalk();const p=$v('#vlPanel');
    if(!V.panel)V.back=document.activeElement;
    V.panel=true;p.hidden=false;p.className='vl-panel'+(cls?' '+cls:'');
    p.innerHTML='<div class="vl-sheet" role="dialog" aria-modal="true" aria-labelledby="vlPT"><header><h2 id="vlPT">'+title+'</h2><button type="button" class="btn small vl-x" aria-label="Fechar janela">✕</button></header><div class="vl-body">'+html+'</div></div>';
    p.querySelector('.vl-x').onclick=()=>closePanel();
    p.onpointerdown=e=>{if(e.target===p)closePanel()};
    bind&&bind(p.querySelector('.vl-body'));
    (p.querySelector('[data-first]')||p.querySelector('.vl-body button:not([disabled])')||p.querySelector('.vl-x')).focus({preventScroll:true});
  }
  function closePanel(quiet){
    if(!V||!V.panel)return;
    if(!quiet&&V.hold&&V.hold()){toast('Termine a rodada antes de sair: sair agora perde a aposta.');return}
    V.panel=false;V.lastAct=null;if(V.onClose){const f=V.onClose;V.onClose=null;V.hold=null;V.casaGet=null;try{f()}catch(e){console.warn('[casa] saída',e)}}const p=$v('#vlPanel');p.hidden=true;p.innerHTML='';
    clearTimeout(V.dojoT);
    if(!quiet){const b=V.back;(b&&b.isConnected&&V.root.contains(b)?b:V.cv).focus({preventScroll:true})}
  }
  const on=(el,sel,fn)=>el.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
  function purse(){const p=mine(),e=V&&$v('#vlCoins');if(p&&e&&e.textContent!==String(p.coins))e.textContent=p.coins;if(p&&V)needs(p)}
  /* ---------- necessidades do Perseus na HUD ---------- */
  const LOW=35;
  const NEEDS=[['f','🍖','Fome','padaria','está com fome'],['h','🧼','Higiene','spa','precisa de banho'],['e','💤','Energia','spa','precisa descansar'],['d','🧶','Diversão','spa','quer brincar']];
  const spotName=id=>SPOTS.find(s=>s[0]===id)[2];
  /* {lugar: motivo} do que está baixo, o mais urgente primeiro */
  function lowNeeds(p){
    const out={};if(!p)return out;
    NEEDS.filter(n=>p.bars[n[0]]<LOW).sort((a,b)=>p.bars[a[0]]-p.bars[b[0]]).forEach(([,,,spot,msg])=>(out[spot]=out[spot]||[]).push(msg));
    return out;
  }
  /* só escreve no DOM quando o valor muda */
  function needs(p){
    let worst=null;
    NEEDS.forEach(n=>{const[k,,name,spot,msg]=n,b=$v('[data-need="'+k+'"]');if(!b)return;const v=Math.round(p.bars[k]),low=v<LOW;
      if(low&&(!worst||v<worst.v))worst={v,msg,spot};
      if(b.dataset.v===String(v))return;b.dataset.v=v;b.classList.toggle('low',low);b.querySelector('em').style.width=v+'%';
      const t=name+': '+v+' de 100'+(low?' — o Perseus '+msg:'')+'. Ir para '+spotName(spot);b.setAttribute('aria-label',t);b.title=t});
    const m=$v('#vlNeedMsg');if(!m)return;const t=worst?'O Perseus '+worst.msg+' →':'';
    if(m.dataset.t!==t){m.dataset.t=t;m.textContent=t;m.hidden=!t;m.dataset.to=worst?worst.spot:'';if(t)announce('O Perseus '+worst.msg+'.')}
  }
  const needsHtml=()=>'<div class="vl-needs" role="group" aria-label="Necessidades do Perseus">'+NEEDS.map(([k,i])=>'<button type="button" class="vl-need" data-need="'+k+'"><span aria-hidden="true">'+i+'</span><i aria-hidden="true"><em></em></i></button>').join('')+'<button type="button" class="vl-btn vl-needmsg" id="vlNeedMsg" hidden></button></div>';
  const bars=()=>{const p=mine();if(!p)return'';return'<ul class="vl-bars">'+[['f','🍖','Fome'],['h','🧼','Higiene'],['d','🧶','Diversão'],['e','💤','Energia']].map(([k,i,n])=>{const v=Math.round(p.bars[k]);return'<li><span>'+i+' '+n+'</span><meter min="0" max="100" low="30" high="70" optimum="100" value="'+v+'" aria-label="'+n+'"></meter><b>'+v+'</b></li>'}).join('')+'</ul>'};

  /* telas que já existem (quarto, loja, álbum, missões): abrem por cima da Vila */
  function pet(tab,opt){
    closePanel(true);
    if(opt?.visit!==undefined)PS30.visit=opt.visit;
    if(opt?.gtab)PS30.gtab=opt.gtab;
    T3.petOpen(tab);
  }

  /* ---------- lojas ---------- */
  const CARE={
    escova:{n:'Escovada Rápida',ico:'🪮',p:0,cd:120,h:14,d:4,e:0,s:'higiene'},
    espuma:{n:'Banho de Espuma',ico:'🛁',p:6,h:45,d:0,e:0,s:'higiene'},
    spa:{n:'Spa Completo',ico:'🧖',p:14,h:95,d:10,e:6,s:'higiene'},
    rede:{n:'Cochilo na Rede',ico:'🌙',p:7,h:0,d:0,e:45,s:'descanso'},
    futon:{n:'Pernoite no Futon',ico:'🛌',p:15,h:0,d:6,e:100,s:'descanso'},
    novelo:{n:'Novelo de Lã',ico:'🧶',p:5,h:0,d:30,e:-4,s:'brinquedos'},
    pena:{n:'Varinha de Pena',ico:'🪶',p:11,h:-4,d:65,e:-8,s:'brinquedos'}
  };
  const effects=f=>[['f','Fome'],['h','Higiene'],['d','Diversão'],['e','Energia']].filter(([k])=>f[k]).map(([k,n])=>(f[k]>0?'+':'')+f[k]+' '+n).join(' · ');
  const goods=(list,verb)=>'<div class="vl-goods">'+Object.entries(list).map(([k,f])=>{const left=f.p?0:Math.ceil(((Number(mine()?.cd?.[(f.s?'vl_':'food_')+k])||0)-Date.now())/1000);
    return'<article>'+ico(k,f.ico)+'<div><b>'+f.n+'</b><small>'+effects(f)+'</small></div><button type="button" class="btn small'+(f.p?' primary':'')+'" data-buy="'+k+'"'+(left>0?' disabled':'')+'>'+(left>0?'volta em '+left+' s':f.p?verb+' · 🪙 '+f.p:verb+' · grátis')+'</button></article>'}).join('')+'</div>';
  async function consume(list,k,food){
    const f=list[k];if(!f||V.buying)return false;V.buying=true;
    /* o cuidado da Vila vale o mesmo que o do quarto: banho completo e cochilo */
    const bath=k==='espuma'||k==='spa',nap=f.s==='descanso';
    try{
      const why=await petTx20(P=>{
        if(food&&P.bars.f>=97){toast('O Perseus está cheio. Volte quando a barriga roncar.');return false}
        const key=(food?'food_':'vl_')+k;
        if(f.p){if(P.coins<f.p){toast('🪙 Faltam '+(f.p-P.coins)+' Óbolos.');return false}P.coins-=f.p}
        else{if((Number(P.cd[key])||0)>Date.now())return false;P.cd[key]=Date.now()+f.cd*1000}
        ['f','h','d','e'].forEach(b=>{if(f[b])P.bars[b]=clamp(P.bars[b]+f[b],0,100)});
        if(food){P.st.feeds++;P.xp+=3}
        if(bath){P.st.baths++;P.xp+=8}
        if(nap){P.st.sleeps++;P.xp+=6}
        return true;
      });
      if(why!==false){fx5(food?'chomp':f.p?'buy20':'confirm');announce(f.n+' aplicado.');
        if(food){try{progress30('feed')}catch(e){}if(mine().st.feeds>=20)try{achieve('chef')}catch(e){}}
        if(bath&&mine().st.baths>=5)try{achieve('banho')}catch(e){}
        if(nap)try{achieve('sono')}catch(e){}
        loja()?.acao(k);say(food?f.ico+' Nham!':f.ico+' ✨');try{T3.o7Check&&T3.o7Check()}catch(e){}}
      return why!==false;
    }finally{if(V)V.buying=false;if(V)purse()}
  }
  function shopFood(){
    loja()?.entra('padaria');
    const paint=focus=>panel('🥐 Padaria & Café do Perseus',cenaHtml('padaria','Seu Perseus no balcão da padaria')+'<p class="sub">Comida e petiscos repõem a Fome (e um pouco do resto). O Perseus come na hora.</p>'+bars()+goods(FOOD20,'Comer'),b=>{
      montaCena(b);on(b,'[data-buy]',async el=>{await consume(FOOD20,el.dataset.buy,true);if(V&&V.panel)paint(el.dataset.buy)});
      if(focus)b.querySelector('[data-buy="'+focus+'"]')?.setAttribute('data-first','');
    });
    paint();
  }
  function shopSpa(){
    loja()?.entra('spa');
    const paint=focus=>panel('🛁 Spa & Cuidados',cenaHtml('spa','Seu Perseus no spa')+'<p class="sub">Higiene, Descanso e Brinquedos para as necessidades do Perseus. O banho de esfregar continua no quarto.</p>'+bars()+
      [['higiene','🧼 Higiene'],['descanso','💤 Descanso'],['brinquedos','🧶 Brinquedos']].map(([s,t])=>'<h3>'+t+'</h3>'+goods(Object.fromEntries(Object.entries(CARE).filter(([,f])=>f.s===s)),'Usar')).join('')+
      '<p class="vl-acts"><button type="button" class="btn" data-room>🏠 Dar banho no meu quarto</button></p>',b=>{
      montaCena(b);on(b,'[data-buy]',async el=>{await consume(CARE,el.dataset.buy,false);if(V&&V.panel)paint(el.dataset.buy)});
      on(b,'[data-room]',()=>pet('room'));
      if(focus)b.querySelector('[data-buy="'+focus+'"]')?.setAttribute('data-first','');
    });
    paint();
  }
  const tiles=list=>'<div class="vl-tiles">'+list.map(([k,i,n,d])=>'<button type="button" data-t="'+k+'"><span aria-hidden="true">'+i+'</span><b>'+n+'</b><small>'+d+'</small></button>').join('')+'</div>';
  function shopBoutique(){
    loja()?.entra('boutique');
    panel('🧵 Boutique & Marcenaria',cenaHtml('boutique','Seu Perseus na boutique')+tiles([['wear','👗','Guarda-Roupa','Vestir o que já é seu e ver os quatro lados'],['shop','🎩','Pelagens e acessórios','Pelagens, chapéus, acessórios e cenários'],['deco','🪑','Marcenaria','Móveis, plantas, tapetes e quadros'],['pack','🎁','Pacotes de colecionáveis','Figurinhas em pacotes temáticos'],['alb','📒','Meu álbum','Vender repetidas e ver os conjuntos'],['cos','✨','Visual da Mesa','Molduras, títulos e efeitos de dado']]),b=>
      {montaCena(b);if(loja())b.querySelectorAll('[data-t]').forEach(t=>t.firstElementChild.innerHTML=ico(t.dataset.t,''));on(b,'[data-t]',el=>{const k=el.dataset.t;if(k==='wear')wardrobe();else if(k==='pack'||k==='alb')pet('gacha',{gtab:k});else pet(k)})});
  }
  /* ---------- guarda-roupa: troca na hora, com o Perseus visto de todos os lados ---------- */
  const SIDES=[['down','Frente'],['left','Esquerda'],['up','Costas'],['right','Direita']];
  const WEAR=[['sk','Pelagens e roupas'],['ht','Chapéus'],['ac','Acessórios']];
  /* os quatro espelhos: o Perseus respira, brilha e, ao trocar de peça, dá um pulinho com faíscas */
  let trocou=-1e9;
  function espelho(list,eq){
    let red=false;try{red=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
    const cats=[...list].map(c=>({c,x:c.getContext('2d'),a:{dir:c.dataset.look,moving:false,phase:0,eq,born:0}}));
    let antes=0;
    const tick=now=>{
      if(!cats.length||!cats[0].c.isConnected)return;
      if(!red)requestAnimationFrame(tick);
      if(now-antes<33)return;antes=now;
      const k=red?1:(now-trocou)/700;
      cats.forEach(({c,x,a},i)=>{
        x.setTransform(2,0,0,2,0,0);x.clearRect(0,0,c.width,c.height);x.save();
        if(k<1){const j=Math.sin(k*Math.PI*3)*(1-k)*.16;x.translate(60,128);x.scale(1-j,1+j);x.translate(-60,-128)}
        K.drawCat(x,60,128,a,red);x.restore();
        if(k<1)for(let n=0;n<12;n++){const g=n*.53+i,r=14+k*44+(n%3)*6,px=60+Math.cos(g)*r,py=76+Math.sin(g)*r*.9,t=3.6*(1-k);
          x.fillStyle=['#ffd36b','#fff6d0','#c58bff','#7fe3ff'][n%4];x.beginPath();x.moveTo(px,py-t);x.lineTo(px+t*.35,py);x.lineTo(px,py+t);x.lineTo(px-t*.35,py);x.closePath();x.moveTo(px-t,py);x.lineTo(px,py+t*.35);x.lineTo(px+t,py);x.lineTo(px,py-t*.35);x.closePath();x.fill()}
      });
    };
    tick(performance.now());
  }
  function wardrobe(){
    const paint=focus=>{
      const p=mine();if(!p)return;
      const section=([cat,title])=>{const all=Object.entries(SHOP20[cat].items),mineOf=all.filter(([k])=>p.own[cat]?.[k]),
        list=(cat==='sk'?[]:[['',{n:'Nenhum',ico:'🚫'}]]).concat(mineOf);
        return'<h3>'+title+' <small>('+mineOf.length+' de '+all.length+')</small></h3><div class="vl-chips" role="group" aria-label="'+title+'">'+list.map(([k,it])=>'<button type="button" class="btn small vl-wear" data-w="'+cat+'|'+k+'" aria-pressed="'+((p.eq[cat]||'')===k)+'">'+it.ico+' '+esc(it.n)+'</button>').join('')+'</div>'};
      panel('👗 Guarda-Roupa','<div class="vl-looks">'+SIDES.map(([d,n])=>'<figure><canvas width="240" height="280" data-look="'+d+'" role="img" aria-label="Seu Perseus visto de: '+n+'"></canvas><figcaption>'+n+'</figcaption></figure>').join('')+'</div>'+
        WEAR.map(section).join('')+outfitHtml()+'<p class="vl-acts"><button type="button" class="btn primary" data-shop>🛍 Comprar mais na loja</button></p>',b=>{
        espelho(b.querySelectorAll('[data-look]'),p.eq);
        on(b,'[data-w]',el=>dress(...el.dataset.w.split('|')));
        on(b,'[data-shop]',()=>pet('shop'));
        on(b,'[data-of]',el=>outfit(...el.dataset.of.split('|')));
        if(focus)b.querySelector('[data-w="'+focus+'"]')?.setAttribute('data-first','');
      },'wide');
    };
    /* visuais salvos: só ids; veste apenas o que ainda é seu */
    const looks=()=>Array.isArray(x30().looks)?x30().looks:[];
    const lookName=L=>['sk','ht','ac'].map(c=>L[c]&&SHOP20[c].items[L[c]]?.n).filter(Boolean).join(' + ')||'Original';
    const outfitHtml=()=>'<h3>Visuais salvos <small>('+looks().length+' de 8)</small></h3><div class="vl-chips" role="group" aria-label="Visuais salvos">'+looks().map((L,i)=>'<span class="vl-look"><button type="button" class="btn small" data-of="use|'+i+'">👕 '+esc(lookName(L))+'</button><button type="button" class="btn small" data-of="del|'+i+'" aria-label="Apagar o visual '+esc(lookName(L))+'">✕</button></span>').join('')+'<button type="button" class="btn small" data-of="save|0">💾 Salvar o visual atual</button></div>';
    async function outfit(what,i){
      let msg='';
      await petTx20(P=>{
        const x=x30(),L=looks().slice(),n=+i;
        if(what==='save'){
          const cur={sk:P.eq.sk||'',ht:P.eq.ht||'',ac:P.eq.ac||''};
          if(L.some(o=>o.sk===cur.sk&&o.ht===cur.ht&&o.ac===cur.ac)){msg='Esse visual já está salvo.';return false}
          if(L.length>=8){msg='Apague um visual antes: cabem 8.';return false}
          x.looks=[...L,cur];msg='Visual salvo.';
        }else if(what==='del'){x.looks=L.filter((_,j)=>j!==n)}
        else{const o=L[n];if(!o)return false;['sk','ht','ac'].forEach(c=>{if(!o[c]){if(c!=='sk')P.eq[c]=''}else if(P.own[c]?.[o[c]])P.eq[c]=o[c]})}
      });
      if(msg)toast(msg);
      if(!V)return;
      if(what==='use'){trocou=performance.now();T3.perseusVoz?.veste('sk',mine()?.eq.sk);V.net.now();announce('Visual trocado.')}
      if(V.panel){const top=$v('#vlPanel .vl-body')?.scrollTop||0;paint();const body=$v('#vlPanel .vl-body');if(body)body.scrollTop=top}
    }
    async function dress(cat,k){
      const done=await petTx20(P=>{if(k&&!P.own[cat]?.[k])return false;if((P.eq[cat]||'')===k)return false;P.eq[cat]=k;return true});
      if(!V)return;
      if(done!==false){trocou=performance.now();T3.perseusVoz?.veste(cat,k);V.net.now();announce('Visual trocado.')}
      if(V.panel){const top=$v('#vlPanel .vl-body')?.scrollTop||0;paint(cat+'|'+k);const body=$v('#vlPanel .vl-body');if(body)body.scrollTop=top}
    }
    paint();
  }
  function muralPanel(){
    let n=0;try{n=Number(T3.diario?.pending?.())||0}catch(e){}
    panel('📌 Mural da Praça','<p class="sub">Login de 7 dias e 4 missões por dia.'+(n?' <b>Há '+n+' prêmio(s) esperando por você.</b>':'')+'</p>'+tiles([['miss','📅','Login e missões','Resgatar o prêmio de hoje'],['ach','🏆','Conquistas','Sala de troféus'],['rank','📊','Ranking','Placar da mesa'],['visit','🏘','Visitar casas','Quartos dos amigos']]),b=>
      on(b,'[data-t]',el=>pet(el.dataset.t,el.dataset.t==='visit'?{visit:null}:null)));
  }

  /* ---------- casas e outros jogadores ---------- */
  const friends=()=>{try{return friends30()}catch(e){return[]}};
  const houseList=()=>{const f=friends();return f.length?'<ul class="vl-list">'+f.map(q=>'<li><span>🏠 <b>'+esc(q.n)+'</b></span><button type="button" class="btn small" data-house="'+esc(q.u)+'">Visitar</button></li>').join('')+'</ul>':'<p class="sub">Nenhuma casa de amigo disponível ainda. Ela aparece depois que a pessoa abre o próprio Perseus uma vez.</p>'};
  const bindHouses=b=>on(b,'[data-house]',el=>pet('visit',{visit:el.dataset.house}));
  function homePanel(){
    panel('🏠 Portal da Casa',bars()+'<p class="vl-acts"><button type="button" class="btn primary" data-home data-first>🛏 Entrar na minha casa</button><button type="button" class="btn" data-wear>👗 Guarda-Roupa</button></p><h3>👥 Casas dos amigos</h3>'+houseList(),b=>{on(b,'[data-home]',()=>pet('room'));on(b,'[data-wear]',wardrobe);bindHouses(b)});
  }
  function housesPanel(){panel('👥 Visitar casas',houseList(),bindHouses)}
  function playerPanel(q){
    const has=friends().some(f=>f.u===q.u),why=has?'':'<p class="sub">Visita e troca ficam disponíveis depois que essa pessoa abrir o próprio Perseus uma vez.</p>';
    panel('🐱 '+esc(q.n),why+'<div class="vl-tiles"><button type="button" data-p="visit" '+(has?'':'disabled')+'><span aria-hidden="true">🏠</span><b>Visitar Casa</b><small>Ver o quarto e deixar recado</small></button><button type="button" data-p="invite"><span aria-hidden="true">🎮</span><b>Convidar para Jogo</b><small>Cria uma sala e chama só essa pessoa</small></button><button type="button" data-p="trade" '+(has?'':'disabled')+'><span aria-hidden="true">🔁</span><b>Propor Troca</b><small>Figurinhas do álbum</small></button></div>',b=>
      on(b,'[data-p]',el=>{const k=el.dataset.p;
        if(k==='invite')return invitePanel(q.u,q.n);
        pet('visit',{visit:q.u});
        if(k==='trade')setTimeout(()=>{const h=[...document.querySelectorAll('#ptBody h3')].find(e=>/Trocar figurinhas/.test(e.textContent));h?.scrollIntoView({block:'start'});h?.parentElement.querySelector('select,button')?.focus({preventScroll:true})},450)}));
  }
  const multi=d=>(d.modes||[]).some(m=>m==='mesa'||m==='pvp');
  async function invitePanel(u,n){
    if(await T3.arcLoader.ensureCore()===false||!V)return;
    panel('🎮 Convidar '+esc(n),'<p class="sub">Escolha o jogo. A sala é criada e o convite vai só para essa pessoa.</p><div class="vl-chips">'+readyGames().filter(g=>multi(GAMES12[g])).map(g=>'<button type="button" class="btn small" data-g="'+g+'">'+GAMES12[g].ico+' '+esc(GAMES12[g].short||GAMES12[g].name)+'</button>').join('')+'</div>',b=>
      on(b,'[data-g]',el=>playGame(el.dataset.g,'room',u)));
  }
  /* ---------- jogos ---------- */
  /* Balcão do Salão: salas abertas da mesa e o placar */
  const openRooms=()=>{const now=Date.now();return Object.values(MG.rooms||{}).filter(x=>now-x.seen<9000&&x.r.st==='lobby'&&!x.r.casa&&GAMES12[x.r.g]&&x.r.players.length<(x.r.max||MG_MAX)&&!x.r.players.some(p=>p.u===uid3())).map(x=>x.r)};
  async function openHall(){
    if(!T3.canAccessArcade()){toast('Com a call ativa, o Arcade abre só no ⏸ Intervalo.');return}
    if(await T3.arcLoader.ensureCore()===false||!V)return;
    mgJoinCh();
    panel('📋 Balcão do Salão','<p class="vl-acts"><button type="button" class="btn primary" data-med>🏅 Medalhas e Desafio do Dia</button></p><h3>Salas abertas</h3><div id="vlRooms" aria-live="polite"></div><div class="mg-board" id="mgBoardHub"></div>'+tiles([['ach','🏆','Conquistas','Sala de troféus'],['rank','📊','Ranking','Placar da mesa']]),b=>{
      on(b,'[data-t]',el=>pet(el.dataset.t));on(b,'[data-med]',()=>T3.medalhas&&T3.medalhas.open());boardRender();
      const box=b.querySelector('#vlRooms');
      const paint=()=>{
        if(!box.isConnected)return;
        const list=openRooms(),h=list.length?'<ul class="vl-list">'+list.map(r=>'<li><span>'+GAMES12[r.g].ico+' <b>'+esc(GAMES12[r.g].name)+'</b><small> de '+esc(r.hn)+' · '+r.players.length+'/'+(r.max||MG_MAX)+'</small></span><button type="button" class="btn small primary" data-join="'+esc(r.id)+'">Entrar</button></li>').join('')+'</ul>':'<p class="sub">Nenhuma sala aberta agora. Toque numa máquina, crie uma e convide a mesa.</p>';
        if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h;on(box,'[data-join]',el=>joinRoom(el.dataset.join))}
        V.dojoT=setTimeout(paint,1000);
      };
      paint();
    });
  }
  async function joinRoom(id){
    const x=(MG.rooms||{})[id];if(!x){toast('Essa sala não existe mais.');return}
    closePanel(true);
    if(await T3.arcLoader.ensureGame(x.r.g)===false)return;
    await T3.mgOpen();if(MG.open)mgJoinRoom(id);
  }
  async function playGame(g,how,invite){
    if(!T3.canAccessArcade()){toast('Com a call ativa, o Arcade abre só no ⏸ Intervalo.');return}
    closePanel(true);
    if(await T3.arcLoader.ensureGame(g)===false)return;
    await T3.mgOpen();
    if(!MG.open)return;
    if(how==='ai')mgDiffPick(g);
    else await mgCreate(g,how==='room');
    if(how==='room'&&MG.room){
      if(invite){const id=MG.room.id;let n=0;const send=()=>{if(!MG.room||MG.room.id!==id)return;if(!MG.live&&n++<20){setTimeout(send,150);return}mgSend('inv',{id,g,hn:mgName(),to:[invite]});toast('Convite enviado.')};send()}
      else mgInvitePanel();
    }
  }
  function gamePanel(g,casino,focus){
    const d=GAMES12[g];if(!d)return;const m=d.modes||[],bet=typeof BETG30!=='undefined'&&BETG30.includes(g);
    const b=[];
    if(m.includes('solo'))b.push(['solo','🎯 Jogar sozinho']);
    if(m.includes('ai'))b.push(['ai','🤖 Contra o Perseus']);
    if(multi(d))b.push(['room','👥 Criar sala e convidar']);
    const gd='<h3>Dificuldade do jogo</h3><div class="vl-chips" role="group" aria-label="Dificuldade do jogo">'+Object.entries(DIFF12).map(([k,q])=>'<button type="button" class="btn small vl-wear" data-gd="'+k+'" aria-pressed="'+(gdGet()===k)+'">'+q.ico+' '+q.n+'</button>').join('')+'</div>';
    panel((d.ico||'🎮')+' '+esc(d.name),'<p>'+(d.desc||'')+'</p>'+(bet?'<p class="vl-note">🎮 Área Casual: sem Óbolos em jogo.'+(g==='blackjack'?' As fichas da mesa são só do jogo.':'')+' Para apostar contra outras pessoas, use a Mesa PvP do Cassino do Véu.</p>':'')+
      '<p class="vl-acts">'+b.map(([k,l],i)=>'<button type="button" class="btn'+(i?'':' primary')+'" data-how="'+k+'"'+(i||focus?'':' data-first')+'>'+l+'</button>').join('')+'</p>'+gd+'<p class="sub">Sozinho ou contra o Perseus o jogo roda só no seu aparelho. Só uma sala conecta outras pessoas.</p><p class="vl-acts"><button type="button" class="btn small" data-tuto>❓ Como jogar</button></p>',body=>{
      on(body,'[data-how]',el=>playGame(g,el.dataset.how));on(body,'[data-tuto]',()=>{T3.tuto&&T3.tuto.open(g)});
      on(body,'[data-gd]',el=>{gdSet(el.dataset.gd);gamePanel(g,casino,el.dataset.gd)});
      if(focus)body.querySelector('[data-gd="'+focus+'"]')?.setAttribute('data-first','');
    });
  }

  /* ---------- Dojo: Card-Jitsu de treino ---------- */
  const EL=[['Fé','🕯'],['Natureza','🌿'],['Inexistência','🕳'],['Ilusão','🌫'],['Verdade','👁']];
  /* faixa por XP (o Card-Jitsu em sala e o treino rendem XP; sem xp salvo, vale vitórias × 10) */
  const BELTS=[[0,'Branca','#f4f1e8'],[10,'Amarela','#f4d03f'],[30,'Laranja','#f08a2c'],[60,'Verde','#3aa76d'],[100,'Azul','#3b78d8'],[150,'Vermelha','#d24141'],[210,'Roxa','#8456c9'],[280,'Marrom','#80512f'],[360,'Preta','#17141c'],[500,'Mestre do Véu','#ffd36b']];
  const DK=()=>'tulpa_dojo_'+(uid3()||'anon');
  const dojoLoad=()=>{const o=lsGet6(DK(),null)||{};const w=Math.max(0,o.w|0);return{w,l:Math.max(0,o.l|0),xp:o.xp==null?w*10:Math.max(0,o.xp|0)}};
  const beltOf=w=>{let i=0;BELTS.forEach((b,k)=>{if(w>=b[0])i=k});return i};
  /* 1 = a ganha, -1 = b ganha, 0 = empate. Cada Elemento vence o seguinte do Ciclo. */
  function duel(a,b){if((a.el+1)%5===b.el)return 1;if((b.el+1)%5===a.el)return -1;return Math.sign(a.v-b.v)}
  function trio(won){
    for(let e=0;e<5;e++)if(new Set(won.filter(c=>c.el===e).map(c=>c.col)).size>=3)return true;
    const pick=(from,els,cols)=>{if(els.size===3)return true;for(let i=from;i<won.length;i++){const c=won[i];if(els.has(c.el)||cols.has(c.col))continue;if(pick(i+1,new Set(els).add(c.el),new Set(cols).add(c.col)))return true}return false};
    return pick(0,new Set(),new Set());
  }
  const COLS=[['Ouro','#f2c14e'],['Mar','#4db6ac'],['Rubi','#e57373'],['Lilás','#b39ddb']];
  const card=()=>({el:Math.random()*5|0,v:2+(Math.random()*11|0),col:Math.random()*4|0});
  const cardHtml=(c,attr)=>'<'+(attr?'button type="button" '+attr:'span')+' class="vl-card" style="--cc:'+COLS[c.col][1]+'" aria-label="'+EL[c.el][0]+' '+c.v+', cor '+COLS[c.col][0]+'"><i aria-hidden="true">'+EL[c.el][1]+'</i><b>'+c.v+'</b><small>'+EL[c.el][0]+'</small><em>'+COLS[c.col][0]+'</em></'+(attr?'button':'span')+'>';
  /* Cosmético do Dojo, só no seu próprio Perseus (a presença não carrega nada novo): faixa na cintura a partir da Amarela e aura elemental
     a partir da Verde; a Preta e o Mestre do Véu ganham aura que percorre os 5 Elementos. */
  const AURA=['#3fae5a','#7a5ab8','#d060e6','#e8b83c','#5aa7e8'];
  const dojoBelt=(x,c)=>{const i=beltOf(dojoLoad().xp);if(i<1)return;const b=BELTS[i];x.fillStyle=b[2];x.fillRect(c.x-13,c.y-34,26,5);x.strokeStyle='#1c1410';x.lineWidth=1.5;x.strokeRect(c.x-13,c.y-34,26,5);x.fillRect(c.x+8,c.y-30,4,10)};
  const dojoAura=(x,c)=>{const i=beltOf(dojoLoad().xp);if(i<3)return;const t=performance.now()/1000,mestre=i>=9,red=window.GFX60&&GFX60.reduced&&GFX60.reduced();
    const n=i>=8?3:1;x.save();for(let k=0;k<n;k++){const col=i>=8?AURA[(Math.floor(t/(red?99:1.4))+k*2)%5]:AURA[(i+k)%5];x.globalAlpha=(mestre?.34:.22)-k*.05;x.strokeStyle=col;x.lineWidth=5-k;x.beginPath();x.ellipse(c.x,c.y+4,46+k*8+(red?0:Math.sin(t*2+k)*3),16+k*3,0,0,6.283);x.stroke();
      x.fillStyle=col;x.globalAlpha=.1;x.fill()}x.restore()};
  function beltHtml(){
    const s=dojoLoad(),i=beltOf(s.xp),nx=BELTS[i+1];
    return'<div class="vl-belt"><span class="vl-strip" style="--cc:'+BELTS[i][2]+'" aria-hidden="true"></span><div><b>Faixa '+BELTS[i][1]+'</b><small>'+s.w+' vitória(s) · '+s.l+' derrota(s)'+(nx?' · '+s.xp+' XP · faltam '+(nx[0]-s.xp)+' para a '+(nx[1]==='Mestre do Véu'?'':'Faixa ')+nx[1]:' · grau máximo')+'</small></div></div>';
  }
  function dojoPanel(view){
    if(view==='faixas')return panel('🥋 Faixas do Dojo',beltHtml()+'<ul class="vl-list">'+BELTS.map(b=>'<li><span><span class="vl-strip sm" style="--cc:'+b[2]+'" aria-hidden="true"></span> '+(b[1]==='Mestre do Véu'?'':'Faixa ')+b[1]+'</span><small>'+b[0]+' XP</small></li>').join('')+'</ul><p class="vl-acts"><button type="button" class="btn primary" data-train data-first>Treinar agora</button></p>',b=>on(b,'[data-train]',()=>dojoPanel()));
    panel('🥋 Dojo do Véu · Card-Jitsu',beltHtml()+'<p>Treino contra o Sensei Perseus. Cada Elemento vence o seguinte do Ciclo: <b>Fé → Natureza → Inexistência → Ilusão → Verdade → Fé</b>. Nos outros pares, vence o número maior.</p><p>Ganha quem juntar três cartas vencedoras: de <b>três Elementos e três cores diferentes</b>, ou do <b>mesmo Elemento em três cores</b>.</p><p class="sub">O treino é só neste aparelho e não vale Óbolos.</p><p class="vl-acts"><button type="button" class="btn primary" data-start data-first>Começar treino</button></p>',b=>on(b,'[data-start]',()=>match()));
  }
  function match(){
    const M={me:[card(),card(),card(),card(),card()],cpu:[card(),card(),card(),card(),card()],w:[],l:[],last:null,over:0};
    const pile=a=>a.length?a.map(c=>'<span class="vl-won" style="--cc:'+COLS[c.col][1]+'" title="'+EL[c.el][0]+' · '+COLS[c.col][0]+'">'+EL[c.el][1]+'</span>').join(''):'<small>nenhuma</small>';
    const paint=()=>{
      const last=M.last;
      panel('🥋 Treino de Card-Jitsu','<div class="vl-piles"><div><b>Suas vitórias</b>'+pile(M.w)+'</div><div><b>Sensei Perseus</b>'+pile(M.l)+'</div></div>'+
        '<div class="vl-arena" aria-live="polite">'+(last?'<div>'+cardHtml(last.a)+'<small>Você</small></div><b>'+['Ponto do Sensei','Empate','Ponto seu!'][last.r+1]+'</b><div>'+cardHtml(last.b)+'<small>Sensei</small></div>':'<p class="sub">Escolha uma carta.</p>')+'</div>'+
        (M.over?'<p class="vl-note">'+(M.over>0?'🎉 Vitória! O Sensei fez uma reverência.':'O Sensei venceu desta vez. Respire e tente de novo.')+'</p>'+beltHtml()+'<p class="vl-acts"><button type="button" class="btn primary" data-again data-first>Treinar de novo</button></p>'
          :'<div class="vl-hand" role="group" aria-label="Sua mão">'+M.me.map((c,i)=>cardHtml(c,'data-c="'+i+'"')).join('')+'</div>'),b=>{
        on(b,'[data-c]',el=>play(+el.dataset.c));on(b,'[data-again]',()=>match());
      },'dojo');
    };
    const play=i=>{
      if(M.over||!M.me[i])return;const a=M.me[i];
      /* o Sensei joga a melhor de duas cartas sorteadas; quanto maior a sua faixa, mais ele pensa */
      let j=Math.random()*5|0;const tries=1+Math.floor(beltOf(dojoLoad().xp)/3);
      for(let t=0;t<tries;t++){const q=Math.random()*5|0;if(M.cpu[q].v>M.cpu[j].v)j=q}
      const b=M.cpu[j],r=duel(a,b);M.last={a,b,r};
      if(r>0)M.w.push(a);if(r<0)M.l.push(b);
      M.me[i]=card();M.cpu[j]=card();
      const end=trio(M.w)?1:trio(M.l)?-1:0;
      if(end){M.over=end;const s=dojoLoad();if(end>0){s.w++;s.xp+=10}else{s.l++;s.xp+=3}lsSet6(DK(),s);fx5(end>0?'mgWin':'mgLose')}else fx5('confirm');
      paint();$v('.vl-hand button:nth-child('+(i+1)+')')?.focus({preventScroll:true});
    };
    paint();
  }

  /* ---------- mapa e teleporte ---------- */
  const SPOTS=[
    ['praca','✦','Praça Central','vila',null],['mural','📌','Mural do Dia','vila',muralPanel],['salao','🕹','Salão Arcade','salao',null],['cassino','🎰','Cassino do Véu','cassino',null],['dojo','⛩','Dojo do Véu','dojo',null],
    ['padaria','🥐','Padaria & Café','vila',shopFood],['spa','🛁','Spa & Cuidados','vila',shopSpa],['boutique','🧵','Boutique & Marcenaria','vila',shopBoutique],['casa','🏠','Portal da Casa','vila',homePanel]
  ];
  function teleport(id){
    const s=SPOTS.find(q=>q[0]===id);if(!s)return;
    go(s[3],s[3]==='vila'?DOORS[id]:null,s[4],'Teleporte · '+s[2]);
  }
  async function teleportGame(g,pvp){
    /* o mapa leva ao fliperama (casual) pelo Salão; a mesa PvP é a do Cassino */
    const where=DOJOG.includes(g)?'dojo':(pvp&&TABLEG.includes(g))?'cassino':'salao';
    if(await T3.arcLoader.ensureCore()===false||!V)return;
    const o=sceneOf(where).objs.find(q=>q.game===g);if(!o)return;
    go(where,o.door.slice(),()=>where==='cassino'?openCasa({tab:'pvp',game:g}):gamePanel(g,where==='dojo'),'Teleporte · '+(GAMES12[g].short||GAMES12[g].name));
  }
  const SERVES={praca:'Ponto de encontro da mesa',mural:'Login, missões, conquistas e ranking',salao:'Fliperamas e o balcão das salas',cassino:'Casa de Apostas: mesas PvP e jogos da Casa, só em Óbolos',dojo:'Card-Jitsu de treino',padaria:'Comida: repõe a Fome',spa:'Higiene, Energia e Diversão',boutique:'Guarda-roupa, loja, móveis e pacotes',casa:'Seu quarto e as casas dos amigos'};
  const PINS=[['praca',1100,850],['mural',870,660],['salao',1100,290],['cassino',1770,290],['dojo',430,290],['padaria',1500,1150],['spa',1815,1150],['boutique',1815,780],['casa',360,870]];
  async function mapPanel(){
    if(await T3.arcLoader.ensureCore()===false||!V)return;
    const games=list=>'<div class="vl-chips">'+list.map(g=>'<button type="button" class="btn small" data-mg="'+g+'">'+GAMES12[g].ico+' '+esc(GAMES12[g].short||GAMES12[g].name)+'</button>').join('')+'</div>';
    const here=V.scene.id,all=readyGames(),low=lowNeeds(mine());
    panel('🗺 Mapa da Vila','<p class="vl-acts"><button type="button" class="btn primary" data-home data-first>🏠 Minha Casa</button><button type="button" class="btn" data-houses>👥 Visitar Casas</button></p>'+
      '<div class="vl-map"><canvas width="880" height="600" aria-hidden="true"></canvas>'+PINS.map(([id,a,b])=>{const s=SPOTS.find(q=>q[0]===id);return'<button type="button" class="vl-pin'+(low[id]?' need':'')+'" data-to="'+id+'" style="left:'+(a/22).toFixed(2)+'%;top:'+(b/15).toFixed(2)+'%" aria-label="Teleportar: '+s[2]+(low[id]?' (o Perseus '+low[id].join(' e ')+')':'')+'"><span aria-hidden="true">'+s[1]+'</span><b>'+s[2]+'</b></button>'}).join('')+'</div>'+
      '<h3>📍 Lugares e serviços</h3><div class="vl-tiles">'+SPOTS.map(s=>'<button type="button" data-to="'+s[0]+'"'+(low[s[0]]?' class="need"':'')+'><span aria-hidden="true">'+s[1]+'</span><b>'+s[2]+'</b><small>'+(low[s[0]]?'⚠ O Perseus '+low[s[0]].join(' e ')+'. ':'')+SERVES[s[0]]+'</small></button>').join('')+'</div>'+
      '<h3>🎰 Mesas PvP no Cassino do Véu (apostas em Óbolos)</h3><div data-pvp>'+games(TABLEG.filter(g=>GAMES12[g]))+'</div><h3>🕹 Salão Arcade (Área Casual, sem Óbolos)</h3>'+games(all.filter(g=>!DOJOG.includes(g)))+
      '<h3>🥋 No Dojo</h3><div class="vl-chips"><button type="button" class="btn small" data-to="dojo">🥋 Card-Jitsu (treino)</button></div>'+games(DOJOG.filter(g=>GAMES12[g]&&GAMES12[g].status!=='soon'))+'',b=>{
      const c=b.querySelector('canvas'),x=c.getContext('2d'),sc=sceneOf('vila');x.scale(.4,.4);sc.paint(x);sc.objs.slice().sort((p,q)=>p.sort-q.sort).forEach(o=>o.draw(x));
      if(here==='vila'){oval(x,V.me.x,V.me.y,30,30,'#ff4d6d','#fff',10)}
      on(b,'[data-to]',el=>teleport(el.dataset.to));on(b,'[data-mg]',el=>teleportGame(el.dataset.mg,el.closest('[data-pvp]')?'pvp':''));on(b,'[data-home]',()=>pet('room'));on(b,'[data-houses]',housesPanel);
    },'wide');
  }
  function helpPanel(){
    panel('❔ Como andar pela Vila','<ul class="vl-help"><li><b>Clique ou toque no chão</b> para andar até lá. Clique num prédio, fliperama ou mesa para ir e abrir.</li><li><b>WASD ou setas</b> andam no teclado; <b>E</b> ou Enter abre o que estiver na frente; <b>M</b> abre o mapa; <b>Esc</b> fecha.</li><li>No celular, use o <b>controle redondo</b> no canto ou toque no chão.</li><li>Toque no Perseus de outra pessoa para <b>visitar, convidar ou trocar</b>.</li><li>Quem está na Vila vê só a sua posição, o seu visual e o que você disser aqui. Abrir um jogo tira você da Vila até voltar.</li></ul>');
  }

  /* ---------- falas e emotes ---------- */
  function say(t){if(!V)return;t=clean(t,60).trim();if(!t)return;V.me.say=t;V.me.sid=Date.now();V.me.sayUntil=performance.now()+4500;announce('Você: '+t);V.net.now()}

  /* ===================== abrir e fechar ===================== */
  const EMOTES=[['👋','Acenar'],['😺','Feliz'],['❤️','Coração'],['❓','Dúvida'],['🎲','Bora jogar'],['💤','Sono']];
  async function open(){
    if(V){setRun(!covered());return}
    if(!camp3()){toast('Entre numa campanha primeiro.');return}
    const root=document.createElement('div');root.id='vilaRoot';root.setAttribute('aria-label','Vila do Perseus');
    root.innerHTML='<canvas id="vlCv" tabindex="0" role="application" aria-label="Mapa da Vila. Clique para andar, ou use WASD e setas. E abre o lugar à frente."></canvas>'+
      '<header class="vl-top"><div class="vl-chip vl-where"><h1 id="vlName">Vila do Perseus</h1><span aria-label="Óbolos">🪙 <b id="vlCoins">0</b></span></div><nav aria-label="Atalhos da Vila">'+
      '<button type="button" class="vl-btn vl-mapbtn" id="vlMap">🗺 <span>Mapa</span></button><span class="vl-mais" id="vlMais"><button type="button" class="vl-btn" id="vlHome" aria-label="Minha Casa">🏠 <span>Minha Casa</span></button><button type="button" class="vl-btn" id="vlHouses" aria-label="Visitar Casas">👥 <span>Casas</span></button>'+
      '<button type="button" class="vl-btn" id="vlOst" aria-haspopup="dialog" aria-expanded="false" aria-label="Música da Vila"></button><button type="button" class="vl-btn" id="vlHelp" aria-label="Ajuda da Vila"><b>?</b></button></span><button type="button" class="vl-btn vl-cel" id="vlMaisBtn" aria-expanded="false" aria-controls="vlMais" aria-label="Mais opções da Vila">Mais</button><button type="button" class="vl-btn" id="vlExit" aria-label="Sair da Vila">✕</button></nav>'+needsHtml()+'</header>'+
      '<button type="button" class="vl-btn vl-use" id="vlUse" hidden><kbd aria-hidden="true">E</kbd><span></span></button><button type="button" class="vl-btn vl-cel" id="vlFala" aria-expanded="false" aria-controls="vlBaixo">Conversar</button>'+
      '<div class="vl-bottom" id="vlBaixo"><div class="vl-emotes" role="group" aria-label="Emotes">'+EMOTES.map(([e,n],i)=>'<button type="button" class="vl-btn" data-em="'+e+'" title="'+n+' (tecla '+(i+1)+')" aria-keyshortcuts="'+(i+1)+'" aria-label="'+n+'">'+e+'</button>').join('')+'</div>'+
      '<form class="vl-say" id="vlSay"><label class="vl-sr" for="vlText">Dizer na Vila</label><input id="vlText" maxlength="60" autocomplete="off" placeholder="Diga algo…"><button type="submit" class="vl-btn">Falar</button></form></div>'+
      (touchy()?'<div id="vlStick" aria-hidden="true"><i></i></div>':'')+'<div id="vlPanel" class="vl-panel" hidden></div><p id="vlLive" class="vl-sr" aria-live="polite"></p>';
    document.body.append(root);document.body.classList.add('vila-on');
    const ac=new AbortController(),sig={signal:ac.signal};
    V={root,ac,cv:root.querySelector('#vlCv'),cache:{},scene:null,sprites:[],baked:null,bg:null,dust:[],sparks:[],keys:new Set(),stick:null,run:false,raf:0,panel:false,near:null,busy:false,buying:false,
      lite:innerWidth<=860||(navigator.deviceMemory||8)<=4||window.tulpaQ==='leve',me:{x:0,y:0,dir:'down',moving:false,phase:0,path:[],goal:null,say:'',sayUntil:0,sid:0},prev:document.activeElement};
    V.net=K.presence(()=>({...snapshot(),...(T3.vila3?T3.vila3.presence():{})}));
    const mineV=V;
    await Promise.all([K.loadSprites(),T3.vilaCena?T3.vilaCena.load():null]);
    if(V!==mineV)return;
    /* a arte antiga do gato (pelagens e chapéus) pode chegar depois */
    fit();enter('vila');V.me.dir='down';

    root.querySelector('#vlMap').onclick=()=>mapPanel();
    root.querySelector('#vlHome').onclick=()=>pet('room');
    root.querySelector('#vlHouses').onclick=()=>housesPanel();
    root.querySelector('#vlHelp').onclick=()=>helpPanel();
    root.querySelector('#vlOst').onclick=()=>{if(T3.ost)T3.ost.togglePop()};
    /* autoplay: o primeiro toque ou tecla destrava o áudio, se o navegador tiver segurado */
    const wake=()=>{try{if(window.A5&&A5.ctx&&A5.ctx.state==='suspended')A5.ctx.resume()}catch(e){}};
    root.addEventListener('pointerdown',wake,sig);window.addEventListener('keydown',wake,sig);
    root.querySelector('#vlExit').onclick=()=>close();
    /* celular: atalhos e conversa ficam recolhidos para a Vila aparecer */
    const abre=(b,c)=>{const n=!root.classList.contains(c);root.classList.remove('vl-aberto','vl-fala');root.classList.toggle(c,n);['#vlMaisBtn','#vlFala'].forEach(q=>{const e=root.querySelector(q);e.setAttribute('aria-expanded',String(e===b&&n))})};
    root.querySelector('#vlMaisBtn').onclick=e=>abre(e.currentTarget,'vl-aberto');
    root.querySelector('#vlFala').onclick=e=>{abre(e.currentTarget,'vl-fala');e.currentTarget.textContent=root.classList.contains('vl-fala')?'Fechar conversa':'Conversar'};
    root.querySelector('#vlMais').addEventListener('click',()=>root.classList.remove('vl-aberto'));
    root.querySelector('#vlUse').onclick=use;
    on(root,'[data-need]',b=>teleport(NEEDS.find(n=>n[0]===b.dataset.need)[3]));
    root.querySelector('#vlNeedMsg').onclick=e=>teleport(e.currentTarget.dataset.to);
    on(root,'[data-em]',b=>say(b.dataset.em));
    root.querySelector('#vlSay').onsubmit=e=>{e.preventDefault();const i=root.querySelector('#vlText');say(i.value);i.value='';V.cv.focus({preventScroll:true})};
    V.cv.addEventListener('pointerdown',e=>{
      if(V.panel||V.busy)return;e.preventDefault();V.cv.focus({preventScroll:true});
      root.classList.remove('vl-aberto');
      const{q,o,wx,wy}=pick(e);if(q)return playerPanel(q);
      if(o)walkTo(o.door,o);else walkTo([wx,wy]);
    },sig);
    V.cv.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||V.panel||V.busy||!V.cam)return;const{q,o}=pick(e);
      V.hover=o||null;const c=q||o?'pointer':'default';if(V.cv.style.cursor!==c)V.cv.style.cursor=c;
    },sig);
    V.cv.addEventListener('pointerleave',()=>{V&&(V.hover=null)},sig);
    const stick=root.querySelector('#vlStick');
    if(stick){
      let pid=null;const move=e=>{const r=stick.getBoundingClientRect();let dx=(e.clientX-r.left-r.width/2)/(r.width/2.6),dy=(e.clientY-r.top-r.height/2)/(r.height/2.6);const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}V.stick=[dx,dy];stick.firstChild.style.transform='translate('+dx*34+'px,'+dy*34+'px)'};
      const end=e=>{if(e.pointerId!==pid)return;pid=null;V.stick=null;stick.firstChild.style.transform=''};
      stick.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;try{stick.setPointerCapture(pid)}catch(x){}move(e)},sig);
      stick.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e)},sig);
      stick.addEventListener('pointerup',end,sig);stick.addEventListener('pointercancel',end,sig);
    }
    const MOVE=/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/;
    window.addEventListener('keydown',e=>{
      if(!V||!V.run||covered())return;
      const tg=e.target,typing=tg&&(tg.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
      if(e.code==='Escape'){e.preventDefault();e.stopPropagation();if(T3.ost&&document.getElementById('ostPop')){T3.ost.closePop(true);return}if(V.panel)closePanel();else if(typing)V.cv.focus();else close();return}
      if(e.code==='Tab'&&V.panel){const f=[...$v('#vlPanel').querySelectorAll('button:not([disabled]),input,select,textarea')];if(f.length){const i=f.indexOf(document.activeElement),n=(i+(e.shiftKey?-1:1)+f.length)%f.length;e.preventDefault();f[n].focus()}return}
      if(typing||V.panel||e.ctrlKey||e.metaKey||e.altKey)return;
      if(MOVE.test(e.code)){e.preventDefault();e.stopPropagation();V.keys.add(e.code);return}
      const em=/^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      if(em){e.preventDefault();e.stopPropagation();if(!e.repeat)say(EMOTES[em[1]-1][0]);return}
      const onBtn=tg&&tg.closest&&tg.closest('button');
      if(e.code==='KeyE'||((e.code==='Enter'||e.code==='Space')&&!onBtn)){e.preventDefault();e.stopPropagation();use()}
      else if(e.code==='KeyM'){e.preventDefault();e.stopPropagation();mapPanel()}
    },{capture:true,signal:ac.signal});
    window.addEventListener('keyup',e=>{V&&V.keys.delete(e.code)},{capture:true,signal:ac.signal});
    window.addEventListener('blur',()=>V&&stopWalk(),sig);
    window.addEventListener('resize',()=>V&&V.run&&fit(),sig);
    document.addEventListener('visibilitychange',()=>{if(!V||!V.run)return;if(document.hidden){stopWalk();V.net.leave()}else{V.last=performance.now();V.net.join()}},sig);
    let mg=null;try{mg=mgRootEl()}catch(e){}
    if(mg){V.obs=new MutationObserver(()=>{const c=covered();if(V&&V.run===c){setRun(!c);if(!c){purse();V.cv.focus({preventScroll:true})}}});V.obs.observe(mg,{attributes:true,attributeFilter:['class']})}
    V.purseT=setInterval(()=>{if(V&&V.run)purse()},1500);
    musicInit();setRun(!covered());purse();try{T3.o7Check&&T3.o7Check()}catch(e){}V.cv.focus({preventScroll:true});
    setTimeout(()=>{try{if(V&&T3.gm)T3.gm.offer()}catch(e){console.warn('[gm] oferta',e)}},450);
  }
  /* ===================== Casa de Apostas =====================
     Lobby e 7 jogos são módulos ES em js/casino/*.js, baixados por import() só
     quando a pessoa abre a Casa (o lobby) ou escolhe um jogo. Toda a economia
     passa por esta ponte: saldo = PET.coins, sempre por petTx20. A rodada é um
     "bilhete": o débito sai no início e o crédito só uma vez (pay), na
     resolução ou no cashout. Sem SQL, nada vai à mesa. */
  const CASA={log:[],net:0,tk:new Set(),subs:new Set(),freeze:false,used:new Set()};
  /* Livro de rodadas abertas (só o valor do lance, nunca resultado): é com ele que a retomada confere o lance
     do Guarda-Memória, para um checkpoint editado não inventar Óbolos nem repetir um pagamento. */
  const LED=()=>'tulpa_casa_led_'+(uid3()||'anon');
  const ledGet=()=>{const o=lsGet6(LED(),null);return o&&typeof o==='object'?o:{}};
  const ledPut=o=>lsSet6(LED(),o);
  (function ledClean(){try{const o=ledGet(),lim=Date.now()-3*864e5;let ch=false;for(const k in o)if(!(o[k]&&o[k].t>lim)){delete o[k];ch=true}if(ch)ledPut(o)}catch(e){}})();

  const casaInt=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0&&n<=1e9;
  const casaBal=()=>{try{petLoad20();return Math.max(0,Math.floor(Number(PET.coins)||0))}catch(e){return 0}};
  const casaTell=()=>{try{purse()}catch(e){}CASA.subs.forEach(f=>{try{f()}catch(e){}})};
  async function casaDebit(n){
    if(!casaInt(n))return false;let ok=false;
    await petTx20(p=>{const b=Math.floor(Number(p.coins)||0);if(b<n)return false;p.coins=b-n;ok=true;return true});
    casaTell();return ok;
  }
  async function casaCredit(n){
    if(!casaInt(n))return false;
    await petTx20(p=>{p.coins=Math.floor(Number(p.coins)||0)+n;return true});
    casaTell();return true;
  }
  const CSFX={
    chip:t=>{n5(t,.05,{freq:3200,q:4,gain:.14});o5('triangle',1500,t,.05,{gain:.04,wet:.1})},
    tick:t=>o5('square',1800,t,.025,{gain:.02,wet:.05}),
    up:(t,m)=>o5('triangle',Math.min(1800,380+(Number(m)||1)*70),t,.09,{gain:.045,wet:.15}),
    win:t=>[523,659,784,1047].forEach((f,i)=>o5('triangle',f,t+i*.07,.22,{gain:.06})),
    big:t=>S5.crit(t),
    lose:t=>o5('sawtooth',220,t,.3,{to:110,gain:.05,wet:.2}),
    boom:t=>{n5(t,.35,{freq:900,to:90,type:'lowpass',gain:.3,wet:.3});o5('sine',120,t,.4,{to:40,gain:.22,wet:.2})},
    spin:t=>n5(t,.55,{freq:400,to:2600,q:1,gain:.06,wet:.3}),
    flip:t=>n5(t,.08,{freq:2400,q:2,gain:.1}),
    click:t=>S5.click(t),
    error:t=>S5.error(t)
  };
  function casaSfx(k,m){try{if(!vol5()||T3.som?.casa(k,m,([...CASA.tk].pop()||CASA.log[0]||{}).game))return;const c=actx();if(!c||!CSFX[k])return;CSFX[k](c.currentTime+.01,m)}catch(e){}}
  /* vitórias seguidas sobem o tom; prêmio de 2x faz chover Óbolos e de 5x treme o painel */
  function casaJuice(n,total){
    if(total<=n){if(total<n)CASA.streak=0;return}
    CASA.streak=(CASA.streak||0)+1;
    if(CASA.streak>=2){casaSfx('up',Math.min(20,CASA.streak*3));toast(CASA.streak+'x seguidas')}
    if(total<2*n)return;
    T3.fxTela?.obolos(total-n);navigator.vibrate?.(30);
    const p=document.getElementById('vlPanel');
    if(p&&total>=5*n&&window.tulpaQ!=='leve'){p.classList.remove('casa-treme');void p.offsetWidth;p.classList.add('casa-treme');setTimeout(()=>p.classList.remove('casa-treme'),500)}
  }
  function mkTicket(game,n,safe,tid){
    let done=false;
    const t={id:tid,game,amount:n,safe,get done(){return done},
      async pay(total,label){
        /* rodada congelada pelo Guarda-Memória não é "abandonada": segue viva no checkpoint */
        if(CASA.freeze&&label==='abandonada')return 0;
        if(done)return 0;done=true;CASA.tk.delete(t);
        const l=ledGet();if(l[tid]){delete l[tid];ledPut(l)}
        total=Math.max(0,Math.min(1e9,Math.floor(Number(total)||0)));
        if(total>0)await casaCredit(total);
        CASA.log.unshift({game,bet:n,payout:total,net:total-n,label:String(label||'').slice(0,40),t:Date.now()});CASA.log.length=Math.min(CASA.log.length,60);
        CASA.net+=total-n;casaTell();
        /* prêmio de pelo menos o dobro: chuva de Óbolos (só visual) */
        if(label!=='abandonada')try{casaJuice(n,total)}catch(e){}
        return total}};
    CASA.tk.add(t);return t;
  }
  function casaApi(){
    const api={
      getBalance:casaBal,
      debit:casaDebit,
      credit:casaCredit,
      /* aposta de uma rodada: devolve o bilhete ou null (valor inválido ou sem saldo) */
      async bet(n,game,o){
        if(!casaInt(n)){casaSfx('error');return null}
        if(CASA.busyBet)return null;/* clique duplo: só uma aposta por vez */
        CASA.busyBet=true;
        try{
          if(!(await casaDebit(n))){casaSfx('error');toast('🪙 Saldo insuficiente para essa aposta.');return null}
          const tid='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
          if(!(o&&o.safe)){const l=ledGet();l[tid]={a:n,g:String(game).slice(0,16),t:Date.now()};ledPut(l)}
          return mkTicket(game,n,!!(o&&o.safe),tid);
        }finally{CASA.busyBet=false}
      },
      /* Guarda-Memória: congela a rodada em vez de perdê-la ao desmontar o jogo */
      freeze(){CASA.freeze=true},
      thaw(){CASA.freeze=false},
      frozenTickets(){return[...CASA.tk].filter(t=>!t.safe&&!t.done).map(t=>({id:t.id,game:t.game,amount:t.amount}))},
      release(){CASA.tk.clear();CASA.freeze=false},
      /* retoma uma rodada congelada sem debitar de novo; confere o livro e só funciona uma vez por rodada */
      resume(td){
        if(!td||typeof td.id!=='string'||CASA.used.has(td.id))return null;
        const l=ledGet(),e=l[td.id];
        if(!e||e.a!==td.amount||e.g!==td.game||!casaInt(e.a))return null;
        CASA.used.add(td.id);return mkTicket(e.g,e.a,false,td.id);
      },
      /* "Entrar normalmente": a rodada congelada vale como abandonada. O lance já estava debitado: não volta, não se repete */
      discard(td){
        if(!td||typeof td.id!=='string')return false;
        const l=ledGet(),e=l[td.id];if(!e)return false;
        delete l[td.id];ledPut(l);
        CASA.log.unshift({game:e.g,bet:e.a,payout:0,net:-e.a,label:'abandonada',t:Date.now()});CASA.log.length=Math.min(CASA.log.length,60);CASA.net-=e.a;casaTell();return true;
      },
      get pvp(){return window.T3&&T3.casaPvp||null},
      toCasual(g){closePanel(true);if(g)teleportGame(g);else teleport('salao')},
      tuto:(id,o)=>T3.tuto&&T3.tuto.open(id,o),
      tutoSeen:id=>!!(T3.tuto&&T3.tuto.seen(id)),
      tutoMark:id=>{T3.tuto&&T3.tuto.mark(id)},
      history:game=>CASA.log.filter(r=>!game||r.game===game).slice(),
      net:()=>CASA.net,
      hold:()=>[...CASA.tk].some(t=>!t.safe),
      /* rodada abandonada ao sair: perde a aposta (os jogos instantâneos pagam antes) */
      forfeit(){if(CASA.freeze)return;[...CASA.tk].forEach(t=>t.pay(0,'abandonada'))},
      on(_e,fn){CASA.subs.add(fn);return()=>CASA.subs.delete(fn)},
      sfx:casaSfx,
      toast:m=>toast(m),
      still
    };
    return api;
  }
  let casaBusy=false;
  async function openCasa(opt){
    if(!V||casaBusy||V.panel)return;casaBusy=true;opt=opt&&typeof opt==='object'&&!opt.target?opt:{};
    T3.som?.pre('casa','arcade');const C=T3.carga;C.show({t:'Casa de Apostas',s:'Preparando as mesas',p:.4});
    /* a tela de carregamento fecha uma vez só; na retomada, antes de a contagem 3-2-1 começar */
    let tapada=true;const destapa=min=>{if(tapada){tapada=false;C.hide(min)}};
    try{
      const ver=(T3.arcLoader&&T3.arcLoader.version)||'';
      const mod=await import(new URL('js/casino/lobby.js?v='+encodeURIComponent(ver),document.baseURI).href);
      if(!V)return;
      const api=casaApi();
      panel('Casa de Apostas','<div class="ca-host"></div>',b=>{
        V.hold=()=>api.hold();V.onClose=()=>{try{mod.unmount()}finally{api.forfeit()}};
        V.casaGet=()=>mod.getState?mod.getState():null;
        V.lastAct='casa-apostas';
        if(opt.countdown)destapa(0);
        mod.mount(b.querySelector('.ca-host'),api,{ver,tab:opt.tab,game:opt.game,restore:opt.restore||null,tickets:opt.tickets||null,countdown:!!opt.countdown});
      },'wide vl-casa');
    }catch(e){console.warn('[casa] abrir',e);toast('Não deu para abrir a Casa de Apostas agora.')}
    finally{destapa(300);casaBusy=false}
  }
  T3.casaApostas={open:openCasa,api:casaApi,closePanel:q=>closePanel(q)};

  /* sai de vez: laço, canal, ouvintes, timers e canvases */
  function close(reason){
    if(!V)return;const v=V;
    try{T3.vila3&&T3.vila3.close()}catch(e){}
    try{T3.vilaCena&&T3.vilaCena.fim()}catch(e){}
    /* Guarda-Memória: guarda onde a pessoa estava (e congela rodada de aposta) antes de desmontar tudo */
    try{if(window.T3&&T3.gm)T3.gm.save(typeof reason==='string'?reason:'manual')}catch(e){console.warn('[gm] salvar',e)}
    if(v.onClose){const f=v.onClose;v.onClose=null;v.hold=null;v.casaGet=null;try{f()}catch(e){}}
    setRun(false);v.net.leave();v.ac.abort();v.obs&&v.obs.disconnect();clearInterval(v.purseT);clearTimeout(v.dojoT);
    freeBake();v.cv.width=v.cv.height=1;v.root.remove();document.body.classList.remove('vila-on');
    V=null;K.release();musicSync();
    const p=v.prev;if(p&&p.isConnected)try{p.focus({preventScroll:true})}catch(e){}
  }
  onState6(()=>{if(V&&!T3.canAccessArcade()){close('forcado');toast('📞 A call começou. De volta à mesa!')}});
  M6.hooks.leave.push(()=>close('saida'));

  /* Guarda-Memória (js/60zz): estado atual da Vila e como voltar a ele */
  function gmCapture(){
    if(!V||!V.scene)return null;
    let casa=null;try{casa=V.casaGet?V.casaGet():null}catch(e){console.warn('[gm] casa',e)}
    const o=V.panel&&V.lastAct?V.scene.objs.find(q=>q.id===V.lastAct):null;
    return{scene:V.scene.id,sceneName:V.scene.name,x:Math.round(V.me.x),y:Math.round(V.me.y),dir:V.me.dir,act:V.panel?V.lastAct||null:null,actLabel:o?String(o.label||''):'',panel:!!V.panel,casa};
  }
  const SCENES_OK=id=>['vila','salao','cassino','dojo'].includes(id);
  async function gmRestore(s,extra){
    if(!V||!s||!SCENES_OK(s.scene))return false;
    let pos=[Number(s.x),Number(s.y)];const sc=sceneOf(s.scene);
    if(!pos.every(Number.isFinite)||K.blockedAt(sc,pos[0],pos[1]))pos=null;
    await go(s.scene,pos,()=>{
      if(s.dir)V.me.dir=s.dir;
      if(s.act){const o=V.scene.objs.find(q=>q.id===s.act&&q.act);
        if(o){if(s.act==='casa-apostas')openCasa({restore:s.casa,tickets:extra&&extra.tickets,countdown:!!(extra&&extra.countdown)});else o.act()}}
    },'Retomando de onde você parou');
    return true;
  }
  T3.vila={open,close:r=>close(r),gmCapture,gmRestore,ui:{panel:(t,h,b,c)=>panel(t,h,b,c),closePanel:q=>closePanel(q),toast:m=>toast(m)},casa:openCasa,teleport,teleportGame,say,duel,trio,go:(id,pos)=>go(id,pos),map:()=>mapPanel(),use,play:playGame,
    state:()=>V?{scene:V.scene?.id,x:V.me.x,y:V.me.y,dir:V.me.dir,moving:V.me.moving,run:V.run,raf:V.raf,panel:V.panel,online:V.net.on,peers:[...V.net.peers.values()],near:V.near?.id||null,busy:V.busy,say:V.me.say||''}:null,
    objects:()=>V?V.scene.objs.map(o=>({id:o.id,door:o.door,hit:o.hit})):[],
    walk:(x,y)=>V&&walkTo([x,y]),
    screen:(x,y)=>V&&[(x-V.cam[0])*V.zoom,(y-V.cam[1])*V.zoom],
    receive:p=>V&&V.net.receive(p)};
})();
