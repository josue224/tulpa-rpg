/* ===================================================================
   TULPA · VILA DO PERSEUS — a praça viva (sob demanda, pelo js/60d)
   Arte pré-renderizada (assets/vila, gerada por tools/vila/arte.py),
   céu e clima, bichos, água e o som ambiente (tools/vila/audio.py).
   Tudo aqui é só imagem e som: posições, colisões, presença e economia
   continuam no js/60zq. Se a arte não chegar, a Vila desenha como antes.
   IIFE: publica só T3.vilaCena.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.vilaCena)return;
  const ARTE='298fccb950';
  const P=T3.estudio.pacote('vila',ARTE);
  const TAU=Math.PI*2;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
  const qf=()=>window.tulpaQF??1;

  const CASAS=['salao','cassino','dojo','boutique','padaria','spa','casa'];
  const POSTES=[[600,640],[1330,640],[760,1080],[1440,1080],[300,640],[1950,640],[1100,1180]];
  let META=null,pronta=false,carga=null;

  function espera(img){return new Promise(ok=>{if(P.pronta(img))return ok(true);img.addEventListener('load',()=>ok(true),{once:true});img.addEventListener('error',()=>ok(false),{once:true})})}
  function load(){
    if(carga)return carga;
    const tarefa=P.json('meta').then(async m=>{
      if(!m)return false;
      const r=await Promise.all(Object.keys(m).concat('chao').map(n=>espera(P.img(n))));
      if(!r.every(Boolean))return false;
      META=m;pronta=true;return true;
    }).catch(e=>{console.warn('[vila] arte',e);return false});
    /* rede ruim: não segura a entrada na Vila para sempre */
    carga=Promise.race([tarefa,new Promise(ok=>setTimeout(()=>ok(false),9000))]);
    tarefa.then(ok=>{if(!ok)carga=null});
    return carga;
  }

  const ground=x=>x.drawImage(P.img('chao'),0,0,2200,1500);
  function obj(x,n,dx=0,dy=0){const m=META[n];x.drawImage(P.img(n),m[0]+dx,m[1]+dy,m[2],m[3])}

  /* ===================== céu ===================== */
  const CEUS=[['auto','🎲 Do dia'],['limpo','☀ Limpo'],['vento','🍃 Ventania'],['nublado','☁ Nublado'],['chuva','🌧 Chuva']];
  const modoCeu=()=>{try{const m=localStorage.getItem('tulpa_vila_ceu');return CEUS.some(c=>c[0]===m)?m:'auto'}catch(e){return'auto'}};
  let ceuV='limpo',ceuT=-1e9;
  /* o mesmo céu para a mesa inteira: sai da campanha e da hora do relógio (troca a cada 12 minutos) */
  function sorteio(){
    const s=(typeof camp3==='function'&&camp3()?.id||'')+':'+Math.floor(Date.now()/72e4);
    let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619)}
    const v=(n>>>0)%100;return v<56?'limpo':v<72?'vento':v<85?'nublado':'chuva';
  }
  function clima(){const n=performance.now();if(n-ceuT>1000){ceuT=n;const m=modoCeu();ceuV=m==='auto'?sorteio():m}return ceuV}
  function setClima(m){try{localStorage.setItem('tulpa_vila_ceu',m)}catch(e){}ceuT=-1e9}
  const hora=()=>{try{return T3.vila3?T3.vila3.hora():'manha'}catch(e){return'manha'}};

  /* ===================== som ===================== */
  let R=null,somT=0,piar=3,trov=0;
  const radio=()=>R||(R=P.radio());
  function toca(n,o){try{radio().toca(n,o)}catch(e){console.warn('[vila] som',e)}}
  /* volume e lado pelo lugar de quem ouve */
  function perto(n,px,py,g,alc=620){
    const d=Math.hypot(px-EU.x,py-EU.y),v=g*clamp(1-d/alc,0,1);
    if(v>.03)toca(n,{g:v,pan:clamp((px-EU.x)/420,-.8,.8),taxa:rnd(.93,1.07)});
  }
  function ambiente(dt){
    const c=clima(),noite=hora()==='noite',r=radio();
    somT-=dt;
    if(somT<=0){
      somT=.15;
      const chove=c==='chuva';
      r.laco('dia',!noite&&!chove?(c==='nublado'?.27:.45):0);
      r.laco('noite',noite&&!chove?.45:0);
      r.laco('chuva',chove?.5:0);
      r.laco('vento',c==='vento'?.48:c==='nublado'?.18:0);
      const df=Math.hypot(EU.x-1100,EU.y-836),dl=Math.hypot(EU.x-380,(EU.y-1298)*1.5);
      const a=Math.max(clamp(1-(df-90)/430,0,1),clamp(1-(dl-190)/420,0,1)*.6);
      r.laco('agua',a>.02?a*.48:0);
    }
    piar-=dt;
    if(piar<=0){piar=rnd(3.5,9);if(!noite&&c!=='chuva')toca('passaro'+(Math.random()*4|0),{g:rnd(.11,.3),pan:rnd(-.8,.8),taxa:rnd(.92,1.1)})}
  }

  /* ===================== chão pisado ===================== */
  const RUAS=[[[430,470],[430,590],[1770,590],[1770,470],88],[[1100,470],[1100,860],100],[[360,1020],[360,1100],[870,1100],[1100,900],78],
    [[1100,900],[1300,990],[1300,1330],[1960,1330],78],[[1300,990],[1600,975],[1815,950],72],[[1100,590],[870,800],58],
    [[1815,900],[1815,950],60],[[1500,1262],[1500,1330],56],[[1815,1262],[1815,1330],56]];
  function naRua(x,y){
    for(const r of RUAS){const w=r[r.length-1]/2;for(let i=0;i<r.length-2;i++){
      const[ax,ay]=r[i],[bx,by]=r[i+1],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
      if(Math.hypot(x-ax-dx*t,y-ay-dy*t)<w)return true}}
    return false;
  }
  function superficie(x,y){
    if(Math.abs(x-430)<78&&y>430&&y<502)return'madeira';
    const pedra=((x-1100)/296)**2+((y-850)/202)**2<=1||naRua(x,y);
    return clima()==='chuva'?'poca':pedra?'pedra':'grama';
  }
  const POEIRA={grama:['118,176,80','182,214,104'],pedra:['214,196,162','176,160,140'],madeira:['196,150,100','150,108,70'],poca:['190,226,250','240,250,255']};
  function passo(x,y){const s=superficie(x,y);toca('passo_'+s+(Math.random()*3|0),{g:.6,taxa:rnd(.9,1.12)});return POEIRA[s]}

  /* ===================== bichos, folhas e água ===================== */
  const EU={x:1100,y:1000};
  const POMBOS=[[960,930],[1010,975],[1225,920],[1190,985],[945,800],[1265,805]].map(([x,y],i)=>({cx:x,cy:y,x,y,z:0,vx:0,vy:0,voa:0,some:0,d:i%2?1:-1,t:i*1.7,alvo:x}));
  const ARV=new Map();            /* balanço de cada árvore: 'x,y' -> tremor */
  const FOLHAS=[],ANEIS=[],GOTAS=[];
  const COR_FOLHA=[['#8cc04e','#4f8a38'],['#5fb8a4','#2f7a74'],['#ff9fc4','#ffd0e0']];
  let peixeT=5,peixe=null,sapoT=6,sapoPulo=0,folhaT=1,pingoT=0,flash=0,fonteT=0;

  function solta(px,py,k,n){
    if(quieto())return;
    for(let i=0;i<n&&FOLHAS.length<90*qf();i++)FOLHAS.push({x:px+rnd(-46,46),y:py+rnd(-6,14),z:rnd(50,120),c:COR_FOLHA[k][Math.random()*2|0],t:rnd(0,6),v:rnd(22,40),vida:0});
  }
  const anel=(x,y,r,vida=1.2)=>{if(ANEIS.length<60)ANEIS.push({x,y,r,t:0,vida})};

  /* um passo do mundo: cats = quem está na praça (o primeiro é você) */
  function step(dt,cats){
    const eu=cats[0];EU.x=eu.x;EU.y=eu.y;
    ambiente(dt);
    const c=clima(),parado=quieto(),vento=c==='vento'?1:c==='chuva'?.5:.15;
    for(const p of POMBOS){
      p.t+=dt;
      if(p.some>0){p.some-=dt;if(p.some<=0&&!cats.some(g=>Math.hypot(g.x-p.cx,g.y-p.cy)<170)&&c!=='chuva'&&hora()!=='noite'){p.x=p.cx;p.y=p.cy;p.z=0;p.voa=0}else if(p.some<=0)p.some=2;continue}
      if((c==='chuva'||hora()==='noite')&&!p.voa){p.some=3;continue}
      if(!p.voa){
        const g=cats.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<78);
        if(g){p.voa=.001;p.d=p.x>=g.x?1:-1;p.vx=p.d*rnd(110,190);p.vy=rnd(-70,20);perto('asas',p.x,p.y,.8,420)}
        else if(Math.random()<dt*.35){p.alvo=p.cx+rnd(-34,34);p.d=p.alvo>p.x?1:-1}
        if(!p.voa&&Math.abs(p.alvo-p.x)>1)p.x+=Math.sign(p.alvo-p.x)*Math.min(Math.abs(p.alvo-p.x),26*dt);
      }else{p.voa+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=(60+p.voa*120)*dt;if(p.voa>2.2)p.some=rnd(9,18)}
    }
    /* quem roça numa árvore balança os galhos */
    ARV.forEach(a=>{a.s=Math.max(0,a.s-dt*1.6);const g=cats.find(g=>g.moving&&Math.abs(g.x-a.x)<34&&Math.abs(g.y-a.y)<24);
      if(g&&!a.dentro){a.s=1;solta(a.x,a.y,a.k,7);perto('folhas',a.x,a.y,.9,320)}a.dentro=!!g});
    folhaT-=dt*(1+vento*6);
    if(folhaT<=0){folhaT=1.4;const l=[...ARV.values()].filter(a=>Math.hypot(a.x-EU.x,a.y-EU.y)<900);const a=l[Math.random()*l.length|0];if(a)solta(a.x,a.y,a.k,1)}
    for(let i=FOLHAS.length-1;i>=0;i--){const f=FOLHAS[i];f.t+=dt;
      if(f.z>0){f.z-=f.v*dt;f.x+=(Math.sin(f.t*3)*22+vento*95)*dt}else{f.vida+=dt;if(f.vida>2)FOLHAS.splice(i,1)}}
    if(!parado){
      peixeT-=dt;
      if(peixeT<=0){peixeT=rnd(6,14);peixe={x:rnd(260,500),y:rnd(1270,1330),t:0,d:Math.random()<.5?-1:1};anel(peixe.x,peixe.y,26);perto('peixe',peixe.x,peixe.y,.8)}
      if(peixe){peixe.t+=dt;if(peixe.t>.75){anel(peixe.x+peixe.d*38,peixe.y,30);peixe=null}}
      fonteT-=dt;if(fonteT<=0){fonteT=.22;anel(1100+rnd(-66,66),836+rnd(-20,26),rnd(7,16),.9)}
      if(c==='chuva'){pingoT-=dt;while(pingoT<=0){pingoT+=.018;if(GOTAS.length<70*qf())GOTAS.push({x:EU.x+rnd(-800,800),y:EU.y+rnd(-500,460),t:0})}
        if(Math.random()<dt*9)anel(rnd(240,520),rnd(1260,1340),rnd(8,16),.8)}
      for(let i=GOTAS.length-1;i>=0;i--){GOTAS[i].t+=dt;if(GOTAS[i].t>.35)GOTAS.splice(i,1)}
    }
    for(let i=ANEIS.length-1;i>=0;i--){ANEIS[i].t+=dt;if(ANEIS[i].t>ANEIS[i].vida)ANEIS.splice(i,1)}
    sapoT-=dt;sapoPulo=Math.max(0,sapoPulo-dt);
    const perto_=Math.hypot(EU.x-424,EU.y-1334)<190;
    if(sapoT<=0||perto_&&sapoT<3&&!sapoPulo){sapoT=rnd(7,15);sapoPulo=.9;perto('sapo',424,1334,.9,700)}
    if(flash>0)flash-=dt;
    if(c==='chuva'){trov-=dt;if(trov<=0){if(trov>-1){flash=parado?0:.5;setTimeout(()=>{if(R)toca('trovao',{g:.8,pan:rnd(-.6,.6)})},rnd(500,1400))}trov=rnd(24,55)}}
    if(Math.random()<dt*.07&&c!=='chuva')perto('pato',PATOS[0].x,PATOS[0].y,.7,640);
  }

  function elip(x,a,b,rx,ry,f,s,lw){x.beginPath();x.ellipse(a,b,rx,ry,0,0,TAU);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||2;x.stroke()}}
  const PATOS=[{f:0,x:380,y:1296},{f:2.7,x:380,y:1296}];
  function pato(x,p,t,i){
    const a=(quieto()?0:t*(.16+i*.03))+p.f,px=380+Math.cos(a)*(118-i*26),py=1298+Math.sin(a)*(46-i*10),d=-Math.sin(a)<0?-1:1,b=Math.sin(t*2.4+i)*1.4;
    p.x=px;p.y=py;
    elip(x,px,py+4,19,7,'rgba(6,34,52,.35)');
    if(!quieto()){x.strokeStyle='rgba(220,246,255,.45)';x.lineWidth=1.6;x.beginPath();x.moveTo(px-d*14,py+2);x.quadraticCurveTo(px-d*30,py+1,px-d*40,py-5);x.moveTo(px-d*14,py+5);x.quadraticCurveTo(px-d*30,py+9,px-d*38,py+13);x.stroke()}
    x.save();x.translate(px,py+b*.5);x.scale(d,1);
    const pena=i?['#fff3c4','#f0c850']:['#ffffff','#cfd8e8'],g=x.createLinearGradient(0,-14,0,6);g.addColorStop(0,pena[0]);g.addColorStop(1,pena[1]);
    x.beginPath();x.moveTo(-17,-9);x.quadraticCurveTo(-14,7,2,5);x.quadraticCurveTo(18,3,14,-7);x.quadraticCurveTo(0,-11,-17,-9);x.fillStyle=g;x.fill();x.strokeStyle='#1b1226';x.lineWidth=2;x.stroke();
    elip(x,11,-15,8,7.5,pena[0],'#1b1226',2);elip(x,20,-13,6,3,'#ff9b2e','#1b1226',1.6);elip(x,13.5,-17,1.6,1.8,'#1b1226');
    x.beginPath();x.moveTo(-9,-4);x.quadraticCurveTo(0,-9,7,-3);x.quadraticCurveTo(-1,2,-9,-4);x.fillStyle=pena[1];x.fill();x.stroke();
    x.restore();
  }
  function sapo(x,t){
    const k=sapoPulo,papo=k?Math.abs(Math.sin(k*13))*4:Math.sin(t*2)*.6;
    x.save();x.translate(424,1331);
    elip(x,0,3,13,5,'rgba(6,34,30,.35)');
    const g=x.createLinearGradient(0,-16,0,4);g.addColorStop(0,'#9be05a');g.addColorStop(1,'#3f8f3a');
    elip(x,-9,0,6,4,'#3f8f3a','#1b1226',1.6);elip(x,9,0,6,4,'#3f8f3a','#1b1226',1.6);
    elip(x,0,-5,11,9,g,'#1b1226',2);elip(x,0,-1+papo*.3,6+papo,3.5+papo*.8,'#f2f7b0');
    [-5,5].forEach(a=>{elip(x,a,-13,4,4,'#9be05a','#1b1226',1.6);elip(x,a,-13,1.7,(t%4.3)<.14?.3:2,'#1b1226')});
    x.restore();
  }
  function pombo(x,p,t){
    const voando=p.voa>0,al=voando?clamp(1-(p.voa-1.5)/.7,0,1):1,bica=!voando&&Math.abs(p.alvo-p.x)<2&&(p.t%3.1)<.6?Math.abs(Math.sin(p.t*16)):0,anda=!voando&&Math.abs(p.alvo-p.x)>2;
    x.save();x.globalAlpha=al;
    elip(x,p.x,p.y+2,10*(1-clamp(p.z/300,0,.7)),4,'rgba(20,12,30,.28)');
    x.translate(p.x,p.y-p.z);x.scale(p.d*1.1,1.1);x.lineWidth=1.5;x.lineCap='round';const tinta='#1b1226';
    if(!voando){x.strokeStyle='#e0606a';x.beginPath();const a=anda?Math.sin(p.t*18)*3:0;x.moveTo(-2,-5);x.lineTo(-2+a,1);x.lineTo(1+a,1);x.moveTo(3,-5);x.lineTo(3-a,1);x.lineTo(6-a,1);x.stroke()}
    x.strokeStyle=tinta;
    x.beginPath();x.moveTo(-8,-13);x.lineTo(-19,-8);x.lineTo(-17,-4);x.lineTo(-5,-6);x.closePath();x.fillStyle='#5d6378';x.fill();x.stroke();   /* cauda reta */
    const g=x.createLinearGradient(0,-17,0,-2);g.addColorStop(0,'#c4c9d6');g.addColorStop(1,'#767d93');
    elip(x,-1,-9,11,7.5,g,tinta,1.6);
    const hx=8+bica*4,hy=-19+bica*11+(anda?Math.sin(p.t*18):0);
    x.beginPath();x.moveTo(2,-14);x.quadraticCurveTo(hx-5,hy+1,hx-2,hy-3);x.lineTo(hx+4,hy+1);x.quadraticCurveTo(12,-9,8,-6);x.closePath();x.fillStyle='#7d8398';x.fill();   /* pescoço */
    elip(x,6.5,-12+bica*4,3.6,3,'#5fa08c');elip(x,7.5,-10+bica*3,2.6,2.2,'#9a6cae');
    elip(x,hx,hy,4.4,4.4,'#8c92a8',tinta,1.5);
    x.beginPath();x.moveTo(hx+3.6,hy-1);x.lineTo(hx+8.5,hy+1);x.lineTo(hx+3.6,hy+2);x.closePath();x.fillStyle='#3c3346';x.fill();elip(x,hx+4,hy-1,1.5,1,'#fff');
    elip(x,hx+1,hy-.8,1.5,1.5,'#ff8a2e');elip(x,hx+1.2,hy-.8,.7,.7,tinta);
    const bate=voando?Math.sin(p.voa*34):0,ponta=voando?-14-bate*20:-6;
    x.beginPath();x.moveTo(5,-12);x.quadraticCurveTo(-1,voando?-16-bate*16:-15,-14,ponta);x.quadraticCurveTo(-5,voando?-8:-4,5,-12);x.fillStyle='#a6acbd';x.fill();x.stroke();
    x.strokeStyle='#3c3346';x.lineWidth=1.8;x.beginPath();const wy=voando?(ponta+8)*.4:0;x.moveTo(-8,-9+wy);x.lineTo(-4,-6+wy*.5);x.moveTo(-4,-11+wy*.7);x.lineTo(0,-8+wy*.4);x.stroke();   /* as duas barras da asa */
    x.restore();
  }

  /* antes de quem anda: tudo que fica rente ao chão */
  function under(x,t,seen){
    const c=clima();
    if(c==='chuva'){                                   /* poças no calçamento */
      for(const[a,b,rx]of[[700,592,38],[1380,596,30],[1100,720,34],[940,905,44],[1255,940,32],[620,1102,36],[1298,1180,28],[1680,1332,40]]){
        if(!seen(a-50,b-20,100,40))continue;
        elip(x,a,b,rx,rx*.36,'rgba(70,110,170,.34)','rgba(224,240,255,.45)',1.4);elip(x,a-rx*.3,b-rx*.1,rx*.34,rx*.08,'rgba(240,250,255,.5)');
      }
    }
    if(seen(180,1200,400,200)){
      if(!quieto())for(let i=0;i<3;i++){const a=t*(.22+i*.07)+i*2.4,px=380+Math.cos(a)*(90+i*22),py=1298+Math.sin(a*1.3)*(34+i*6);
        x.save();x.translate(px,py);x.rotate(Math.atan2(Math.cos(a*1.3)*50,-Math.sin(a)*110));elip(x,0,0,13,4.5,'rgba(8,36,60,.34)');x.beginPath();x.moveTo(-11,0);x.lineTo(-20,-5);x.lineTo(-20,5);x.closePath();x.fillStyle='rgba(8,36,60,.34)';x.fill();x.restore()}
      sapo(x,t);PATOS.forEach((p,i)=>pato(x,p,t,i));
    }
    for(const r of ANEIS){const p=r.t/r.vida;elip(x,r.x,r.y,r.r*(.25+p),r.r*(.25+p)*.42,null,'rgba(230,248,255,'+(.6*(1-p))+')',1.6)}
    for(const g of GOTAS){const p=g.t/.35;elip(x,g.x,g.y,2+p*7,1+p*3,null,'rgba(220,240,255,'+(.55*(1-p))+')',1.2)}
    for(const f of FOLHAS)if(f.z<=0){x.globalAlpha=clamp(2-f.vida,0,1);elip(x,f.x,f.y,5,2.6,f.c);x.globalAlpha=1}
  }

  /* na mesma fila de profundidade de quem anda: pombos */
  function sprites(x,list,t){
    if(hora()!=='noite')for(const p of POMBOS)if(p.some<=0)list.push({y:p.y,f:()=>pombo(x,p,t)});
  }

  /* copa de uma árvore: balança no vento e quando alguém passa */
  function copa(x,tx,ty,k,t,alpha){
    const key=tx+','+ty;let a=ARV.get(key);if(!a){a={x:tx,y:ty,k,s:0,f:(tx+ty)%7};ARV.set(key,a)}
    const c=clima(),forca=c==='vento'?.07:c==='chuva'?.04:.016;
    const sway=quieto()?0:Math.sin(t*(c==='vento'?3:1.4)+a.f)*forca+Math.sin(t*17)*a.s*.07;
    x.save();if(alpha<1)x.globalAlpha=alpha;x.translate(tx,ty-45);x.transform(1,0,-sway,1,0,0);obj(x,'copa'+k,0,45);x.restore();
  }

  /* depois da luz do dia: janelas e lampiões acesos (sem pintar por cima de quem está na frente) */
  function luzes(x,cats,seen,cx,cy,vw,vh){
    const h=hora(),c=clima();
    const a=h==='noite'?1:h==='tarde'?.6:c==='chuva'?.5:0;
    if(!a)return;
    x.save();
    for(const g of cats){if(!seen(g.x-60,g.y-140,120,180))continue;x.beginPath();x.rect(cx-50,cy-50,vw+100,vh+100);x.ellipse(g.x,g.y-44,38,52,0,0,TAU);x.clip('evenodd')}
    x.globalAlpha=a;
    for(const n of CASAS){const m=META[n+'_n'];if(m&&seen(m[0],m[1],m[2],m[3]))obj(x,n+'_n')}
    for(const[px,py]of POSTES)if(seen(px-20,py-140,40,60))obj(x,'poste_n',px,py);
    x.restore();
  }

  /* ---------- o céu por cima de tudo ---------- */
  let NUVEM=null;
  function nuvem(){
    if(NUVEM)return NUVEM;
    const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d');
    for(const[a,b,r]of[[80,90,62],[140,70,68],[190,96,56],[120,104,54]]){const q=g.createRadialGradient(a,b,4,a,b,r);q.addColorStop(0,'rgba(20,30,60,.5)');q.addColorStop(1,'rgba(20,30,60,0)');g.fillStyle=q;g.fillRect(0,0,256,160)}
    return NUVEM=c;
  }
  function tempo(x,t,cx,cy,vw,vh){
    const c=clima(),h=hora(),w=quieto()?0:t;
    if(h!=='noite'){                                   /* sombras de nuvem atravessando a praça */
      const n=c==='nublado'||c==='chuva'?7:c==='vento'?4:2;
      for(let i=0;i<n;i++){const px=((i*677+w*(c==='vento'?60:16))%3100)-600,py=(i*431)%1500-100;
        if(px+640>cx&&px<cx+vw&&py+400>cy&&py<cy+vh){x.globalAlpha=c==='limpo'?.28:.46;x.drawImage(nuvem(),px,py,640,400);x.globalAlpha=1}}
    }
    if(c==='nublado'||c==='chuva'){x.save();x.globalCompositeOperation='multiply';x.fillStyle=c==='chuva'?'#a8b6d4':'#cdd3e2';x.fillRect(cx,cy,vw,vh);x.restore()}
    for(const f of FOLHAS)if(f.z>0){x.save();x.translate(f.x,f.y-f.z);x.rotate(Math.sin(f.t*4)*1.2);elip(x,0,0,5.5,2.8,f.c,'rgba(27,18,38,.5)',1);x.restore()}
    if(c==='chuva'){
      if(!quieto()){
        x.strokeStyle='rgba(224,240,255,.62)';x.lineWidth=1.8;x.beginPath();
        const n=Math.round(170*qf()*clamp(vw*vh/9e5,.5,1.4));
        for(let i=0;i<n;i++){const p=(t*(1.5+(i%5)*.12)+i*.618)%1,px=cx+((i*263.7)%(vw+120))-p*60,py=cy+p*(vh+60)-40;x.moveTo(px,py);x.lineTo(px-5,py+22)}
        x.stroke();
      }
      if(flash>0){x.fillStyle='rgba(225,232,255,'+clamp(flash-.2,0,.3)+')';x.fillRect(cx,cy,vw,vh)}
    }
    if(c==='vento'&&!quieto()){x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=2;x.lineCap='round';
      for(let i=0;i<5;i++){const p=(t*.28+i*.21)%1,px=cx+p*(vw+240)-160,py=cy+((i*197)%vh)+Math.sin(p*9+i)*14;x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px+30,py-10,px+60,py+10,px+90*Math.sin(p*Math.PI)+20,py);x.stroke()}}
  }

  function evento(n){toca(n,{g:.8})}
  const cala=()=>{if(R)R.cala()};
  function fim(){if(R){R.fim();R=null}FOLHAS.length=ANEIS.length=GOTAS.length=0;ARV.clear();NUVEM=null;flash=0}

  T3.vilaCena={load,ready:()=>pronta,ground,obj,copa,under,sprites,luzes,tempo,step,passo,evento,cala,fim,clima,setClima,modoCeu,CEUS,superficie,
    P,toca,radio,estado:()=>({pronta,clima:clima(),pombos:POMBOS.filter(p=>p.some<=0&&!p.voa).length,voando:POMBOS.filter(p=>p.voa>0&&p.some<=0).length,folhas:FOLHAS.length})};
})();
