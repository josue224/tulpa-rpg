/* ===================================================================
   TULPA · ARCADE · Banda dos jogos de ritmo (T3.banda)
   Sob demanda (js/60d), só com Rhythm, Fuga e Ritmo da Ressonância.
   1. Amostras: cada peça de bateria e cada instrumento é calculado uma
      vez, em JavaScript puro, e guardado como AudioBuffer. Na partida só
      se tocam amostras: som cheio e custo baixo no celular.
   2. Palco: canais por instrumento, grupos (bateria, base, vozes),
      saturação, compressão, espaço (sala + eco) e o bumbo abrindo lugar.
   3. Partituras: progressões, baixos, viradas e melodias escritas à mão;
      o gráfico do Rhythm e do Ritmo sai destas mesmas melodias.
   Tudo sai pelo destino recebido (a trilha, js/60zh, que passa por A5.out).
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.banda)return;
  const SR=32000,TAU=Math.PI*2,hz=m=>440*Math.pow(2,(m-69)/12);
  const sorte=s=>{let a=s>>>0||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
  const novo=s=>new Float32Array(Math.max(1,Math.ceil(s*SR)));
  /* ---------- ferramentas de síntese ---------- */
  /* biquad (RBJ); f pode ser função do tempo, atualizada a cada 32 amostras */
  function filtra(a,tipo,f,q=.7){
    let x1=0,x2=0,y1=0,y2=0,b0=1,b1=0,b2=0,a1=0,a2=0;const fn=typeof f==='function';
    const calc=F=>{const w=TAU*Math.min(SR*.46,Math.max(20,F))/SR,c=Math.cos(w),s=Math.sin(w)/(2*q),n=1/(1+s);a1=-2*c*n;a2=(1-s)*n;
      if(tipo==='lp'){b0=b2=(1-c)/2*n;b1=(1-c)*n}else if(tipo==='hp'){b0=b2=(1+c)/2*n;b1=-(1+c)*n}else{b0=s*n;b1=0;b2=-s*n}};
    if(!fn)calc(f);
    for(let i=0;i<a.length;i++){if(fn&&i%32===0)calc(f(i/SR));const x=a[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;a[i]=y}
    return a}
  const soma=(a,b,g=1,off=0)=>{const n=Math.min(a.length-off,b.length);for(let i=0;i<n;i++)a[i+off]+=b[i]*g;return a};
  const ruido=(s,seed)=>{const a=novo(s),r=sorte(seed);for(let i=0;i<a.length;i++)a[i]=r()*2-1;return a};
  const env=(a,f)=>{for(let i=0;i<a.length;i++)a[i]*=f(i/SR);return a};
  const satura=(a,k)=>{const n=1/Math.tanh(k);for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*k)*n;return a};
  /* nivela pelo pico e apaga o fim para não estalar */
  const fecha=(a,pico=1,fim=.012)=>{let m=0;for(let i=0;i<a.length;i++){const v=Math.abs(a[i]);if(v>m)m=v}const g=m?pico/m:0,k=Math.min(a.length,Math.floor(fim*SR));for(let i=0;i<a.length;i++)a[i]*=g*Math.min(1,(a.length-i)/k);return a};
  const seno=(s,f,amp)=>{const a=novo(s);let p=0;for(let i=0;i<a.length;i++){const t=i/SR;p+=(typeof f==='function'?f(t):f)/SR;a[i]=Math.sin(TAU*p)*amp(t)}return a};
  /* serra sem serrilhado (polyBLEP) */
  const serra=(s,f,{ph=0,vib=0,vf=5.3,vd=.25,quad=0}={})=>{const a=novo(s);let p=ph%1;const blep=(t,d)=>t<d?(t/=d,t+t-t*t-1):t>1-d?(t=(t-1)/d,t*t+t+t+1):0;
    for(let i=0;i<a.length;i++){const t=i/SR,d=f*(vib?1+vib*Math.min(1,Math.max(0,(t-vd)/.3))*Math.sin(TAU*vf*t):1)/SR;let y=2*p-1-blep(p,d);if(quad){const p2=(p+quad)%1;y-=2*p2-1-blep(p2,d)}a[i]=y;p+=d;if(p>=1)p-=1}return a};
  /* corda dedilhada (Karplus-Strong) com ponto de ataque e brilho */
  function corda(f,s,{brilho=.5,queda=.996,ponto=.18,seed=7}={}){
    const N=Math.max(2,Math.round(SR/f)),buf=new Float32Array(N),r=sorte(seed+N),a=novo(s);let y=0;
    for(let i=0;i<N;i++){y+=(.25+brilho*.7)*((r()*2-1)-y);buf[i]=y}
    const k=Math.max(1,Math.floor(N*ponto)),b2=buf.slice();for(let i=0;i<N;i++)buf[i]=b2[i]-b2[(i+k)%N]*.8;
    let i0=0,ant=0;for(let i=0;i<a.length;i++){const v=buf[i0];a[i]=v;const m=(v*(.5+brilho*.45)+ant*(.5-brilho*.45))*queda;ant=v;buf[i0]=m;i0=(i0+1)%N}
    return a}
  /* parciais somadas: [[razão, volume, queda], …] */
  function parciais(f,s,lista,at=.002){const a=novo(s);for(const[r,g,q]of lista){const F=f*r;if(F>SR*.45)continue;const w=TAU*F/SR,c=2*Math.cos(w);let s1=Math.sin(-w),s2=Math.sin(-2*w);const d=Math.exp(-q/SR);let e=g;for(let i=0;i<a.length;i++){const y=c*s1-s2;s2=s1;s1=y;a[i]+=y*e;e*=d}}
    const n=Math.floor(at*SR);for(let i=0;i<n;i++)a[i]*=i/n;return a}
  /* voz cantada: harmônicos com o contorno de uma vogal */
  const VOGAL={a:[[820,1,130],[1250,.7,150],[2800,.32,260],[3700,.2,300]],e:[[460,1,90],[1900,.55,170],[2600,.42,220],[3600,.2,300]],i:[[320,1,70],[2250,.5,180],[3000,.4,240],[3700,.2,300]],o:[[480,1,90],[900,.75,110],[2600,.18,240],[3400,.1,300]]};
  function voz(f,s,vg,{ar=.05,seed=3,vib=.011,esc=1}={}){
    const a=novo(s),F=VOGAL[vg],n=Math.min(28,Math.floor(9000/f)),N=2048,tab=new Float32Array(N+1);
    for(let h=1;h<=n;h++){const q=h*f;let g=.05/h;for(const[c,v,l]of F){const d=(q-c*esc)/(l*esc*1.25);g+=v/(1+d*d)}g*=Math.pow(h,-.42);for(let i=0;i<=N;i++)tab[i]+=Math.sin(TAU*h*i/N+h*h*.7)*g}
    let p=0;for(let i=0;i<a.length;i++){const t=i/SR,F0=f*(1-.035*Math.exp(-t*30)+vib*Math.min(1,Math.max(0,(t-.18)/.25))*Math.sin(TAU*5.6*t));p+=F0/SR;if(p>=1)p-=1;const x=p*N,j=x|0;a[i]=tab[j]+(tab[j+1]-tab[j])*(x-j)}
    const r=filtra(ruido(s,seed),'bp',2600*esc,.8);fecha(a);soma(a,fecha(r),ar);return env(a,t=>Math.min(1,t/.018)*(.86+.14*Math.exp(-t*9)))}

  /* ---------- bateria ---------- */
  const METAL=[205.3,304.4,369.6,522.7,540,800];
  const metal=(s,mult,seed)=>{const a=novo(s);METAL.forEach((f,k)=>{const F=f*mult;let p=k*.13;for(let i=0;i<a.length;i++){p+=F/SR;if(p>=1)p-=1;a[i]+=p<.5?.17:-.17}});return a};
  const BAT={
    /* bumbo: ataque de madeira, corpo com queda de tom e saturação */
    k(){const a=seno(.42,t=>52+150*Math.exp(-t*34)+650*Math.exp(-t*260),t=>Math.exp(-t*9.5));const c=env(filtra(ruido(.03,11),'bp',3400,.6),t=>Math.exp(-t*230));return fecha(filtra(satura(soma(a,c,.6),1.9),'hp',34,.6))},
    /* bumbo macio, para jazz e valsa */
    kj(){const a=seno(.34,t=>58+46*Math.exp(-t*30),t=>Math.min(1,t/.003)*Math.exp(-t*11));return fecha(soma(a,env(filtra(ruido(.05,12),'lp',900),t=>Math.exp(-t*90)),.35))},
    s(){const a=soma(seno(.3,t=>188+70*Math.exp(-t*60),t=>Math.exp(-t*21)),seno(.3,t=>332+40*Math.exp(-t*80),t=>.55*Math.exp(-t*30)));
      const n=filtra(filtra(ruido(.3,21),'hp',1700),'lp',9800);soma(a,env(n,t=>.95*Math.exp(-t*15)+.6*Math.exp(-t*90)));soma(a,env(filtra(ruido(.02,22),'hp',5200),t=>Math.exp(-t*300)),.9);return fecha(satura(a,1.7))},
    /* caixa funda (compasso pela metade) */
    sg(){const a=seno(.5,t=>150+60*Math.exp(-t*50),t=>Math.exp(-t*12));soma(a,env(filtra(ruido(.5,23),'bp',2300,.45),t=>1.7*Math.exp(-t*8)));return fecha(satura(a,2.4))},
    c(){const a=novo(.32);[0,.0105,.0215,.031].forEach((d,i)=>soma(a,env(filtra(ruido(.29,31+i),'bp',1450,1.1),t=>Math.exp(-t*(i<3?170:17))),i<3?.8:1,Math.floor(d*SR)));return fecha(satura(filtra(a,'hp',620),1.5))},
    h(){return fecha(env(filtra(soma(metal(.09,8,1),ruido(.09,41),.5),'hp',7600,.8),t=>Math.exp(-t*62)))},
    h2(){return fecha(env(filtra(soma(metal(.07,8.6,1),ruido(.07,42),.7),'hp',8200,.8),t=>Math.exp(-t*85)))},
    o(){return fecha(env(filtra(soma(metal(.42,8,2),ruido(.42,43),.55),'hp',7000,.8),t=>Math.exp(-t*8.5)))},
    r(){const a=env(filtra(metal(1.1,11,3),'hp',5200),t=>.7*Math.exp(-t*3.6));soma(a,parciais(1,.9,[[3150,.32,9],[4720,.24,7],[6240,.18,8]]));return fecha(soma(a,env(filtra(ruido(.02,44),'hp',6000),t=>Math.exp(-t*260)),.8))},
    x(){const a=env(filtra(soma(metal(1.9,9.3,4),ruido(1.9,45),1.3),'hp',3600),t=>Math.exp(-t*2.3)+.5*Math.exp(-t*14));return fecha(a,1,.3)},
    t1(){return fecha(satura(soma(seno(.42,t=>150+90*Math.exp(-t*24),t=>Math.exp(-t*8)),env(filtra(ruido(.05,51),'bp',1800),t=>Math.exp(-t*110)),.5),1.4))},
    t2(){return fecha(satura(soma(seno(.5,t=>98+70*Math.exp(-t*22),t=>Math.exp(-t*7)),env(filtra(ruido(.05,52),'bp',1300),t=>Math.exp(-t*100)),.5),1.4))},
    /* conga aberta e abafada */
    g1(){return fecha(soma(seno(.32,t=>262+30*Math.exp(-t*60),t=>Math.exp(-t*13)),env(filtra(ruido(.03,61),'bp',2100),t=>Math.exp(-t*180)),.45))},
    g2(){return fecha(soma(seno(.16,t=>330+50*Math.exp(-t*70),t=>Math.exp(-t*36)),env(filtra(ruido(.04,62),'bp',2900),t=>Math.exp(-t*140)),.8))},
    z(){return fecha(env(filtra(ruido(.11,71),'bp',6400,.9),t=>Math.min(1,t/.022)*Math.exp(-Math.max(0,t-.022)*48)))},
    p(){const a=novo(.2);[2310,3420,5210,7130].forEach((f,i)=>soma(a,seno(.2,f,t=>(.5-.08*i)*Math.exp(-t*24))));return fecha(filtra(soma(a,env(ruido(.2,72),t=>.35*Math.exp(-t*34))),'hp',4200))},
    b(){return fecha(soma(seno(.07,1720,t=>Math.exp(-t*95)),env(filtra(ruido(.05,73),'bp',3000,1.6),t=>Math.exp(-t*160)),.9))},
    /* vassourinha */
    w(){return fecha(env(filtra(filtra(ruido(.24,81),'hp',1800),'lp',7200),t=>Math.min(1,t/.012)*(Math.exp(-t*13)+.4*Math.exp(-t*60))))},
    /* varredura e baque de entrada de seção */
    up(){return fecha(env(filtra(ruido(2,91),'bp',t=>380*Math.pow(18,t/2),1.6),t=>Math.pow(t/2,1.8)),1,.02)},
    imp(){const a=seno(1.5,t=>40+60*Math.exp(-t*9),t=>Math.exp(-t*3));return fecha(satura(soma(a,env(filtra(ruido(1.5,92),'lp',1400),t=>.6*Math.exp(-t*4))),1.5),1,.2)},
    /* toque do acerto: seco e agudo, para o ouvido ligar o dedo à nota */
    ok(){return fecha(soma(env(filtra(ruido(.045,93),'bp',3900,1.1),t=>Math.exp(-t*170)),seno(.045,1480,t=>Math.exp(-t*110)),.45))}
  };
  /* ---------- instrumentos (nota MIDI -> amostra) ---------- */
  const conjunto=(f,s,vozes,det,{seed=1,vib=0}={})=>{const a=novo(s),r=sorte(seed*97+Math.round(f));for(let i=0;i<vozes;i++){const d=vozes>1?(i/(vozes-1)*2-1)*det:0;soma(a,serra(s,f*Math.pow(2,d/1200),{ph:r(),vib,vf:4.7+r()*1.3,vd:.1+r()*.2}),1/Math.sqrt(vozes))}return a};
  const PIANO=[1,.62,.4,.3,.2,.16,.1,.08,.05,.04,.03,.02];
  const INS={
    /* [duração da amostra, solta, função] */
    baixo:[1.5,.05,f=>{const a=serra(1.5,f);filtra(a,'lp',t=>f*2.2+1500*Math.exp(-t*13),1.1);soma(a,seno(1.5,f,()=>1),.9);return satura(env(a,t=>Math.min(1,t/.003)*(.45+.55*Math.exp(-t*5))*Math.exp(-t*.7)),1.5)}],
    synb:[1.3,.04,f=>{const a=conjunto(f,1.3,2,9,{seed:4});filtra(a,'lp',t=>180+f*2+2600*Math.exp(-t*17),2.6);soma(a,serra(1.3,f/2,{quad:.5}),.35);return filtra(satura(env(a,t=>Math.min(1,t/.003)*(.5+.5*Math.exp(-t*6))),2.2),'lp',5200)}],
    reese:[1.6,.05,f=>{const a=conjunto(f,1.6,4,26,{seed:5});filtra(a,'lp',t=>520+900*Math.exp(-t*5)+160*Math.sin(TAU*1.4*t),1.4);satura(a,3.4);filtra(a,'lp',3200);return soma(a,seno(1.6,f,()=>1),.95)}],
    contra:[1.2,.1,f=>{const a=corda(f,1.2,{brilho:.22,queda:.9945,ponto:.3});fecha(a);soma(a,seno(1.2,f,t=>.8*Math.exp(-t*4.5)));soma(a,env(filtra(ruido(.04,101),'lp',900),t=>Math.exp(-t*100)),.5);return filtra(a,'lp',2600)}],
    rhodes:[2.2,.14,f=>{const a=novo(2.2);let p=0,q=0,b=0;for(let i=0;i<a.length;i++){const t=i/SR;p+=f/SR;q+=f*1.0007/SR;b+=f*14.02/SR;a[i]=Math.sin(TAU*p+(1.35*Math.exp(-t*3.4)+.25)*Math.sin(TAU*q))*(.75*Math.exp(-t*1.5)+.25*Math.exp(-t*6))+(f*14<SR*.4?.13*Math.sin(TAU*b)*Math.exp(-t*22):0)}return satura(env(a,t=>Math.min(1,t/.002)*(1+.09*Math.sin(TAU*4.6*t))),1.25)}],
    piano:[2,.12,f=>{const L=[];PIANO.forEach((g,i)=>{const h=i+1,r=h*Math.sqrt(1+.0004*h*h);L.push([r,g,1.1+h*.62+f/900],[r*1.0011,g*.7,1.4+h*.7+f/900])});const a=fecha(parciais(f,2,L));return soma(a,env(filtra(ruido(.05,111),'bp',Math.min(4200,f*5),.7),t=>Math.exp(-t*85)),.22)}],
    orgao:[2.8,.05,f=>{const a=novo(2.8),D=[[.5,.45],[1,1],[1.5,.4],[2,.55],[3,.3],[4,.24],[6,.12],[8,.1]];D.forEach(([r,g],k)=>{const F=f*r;if(F>12000)return;let p=k*.21;for(let i=0;i<a.length;i++){const t=i/SR;p+=F*(1+.0032*Math.sin(TAU*6.4*t))/SR;a[i]+=Math.sin(TAU*p)*g}});return satura(env(fecha(a),t=>Math.min(1,t/.006)*(1+.11*Math.sin(TAU*6.4*t+1))),1.6)}],
    kalimba:[1.1,.2,f=>{const a=fecha(parciais(f,1.1,[[1,1,5],[2.01,.12,9],[5.4,.22,24],[6.3,.12,30]]));return soma(a,env(filtra(ruido(.02,121),'bp',2400),t=>Math.exp(-t*240)),.3)}],
    marimba:[.9,.15,f=>{const a=fecha(parciais(f,.9,[[1,1,6.5],[3.93,.3,17],[9.2,.1,42]]));return soma(a,env(filtra(ruido(.02,122),'bp',1500),t=>Math.exp(-t*260)),.28)}],
    harpa:[1.8,.35,f=>corda(f,1.8,{brilho:.62,queda:.9972,ponto:.24,seed:9})],
    viola:[1.6,.12,f=>{const a=corda(f,1.6,{brilho:.8,queda:.996,ponto:.13,seed:17});return soma(filtra(a.slice(),'bp',210,1.2),a,1)}],
    pizz:[.55,.12,f=>{const a=corda(f,.55,{brilho:.42,queda:.982,ponto:.35,seed:23});fecha(a);return soma(a,seno(.55,f,t=>.5*Math.exp(-t*16)))}],
    sanfona:[2.4,.06,f=>{const a=soma(serra(2.4,f*1.0045,{quad:.3}),serra(2.4,f*.9955,{quad:.36,ph:.4}));soma(a,serra(2.4,f*2.003,{quad:.4}),.35);filtra(a,'lp',4200,.7);filtra(a,'hp',220);return env(a,t=>Math.min(1,t/.03)*(1+.07*Math.sin(TAU*5.2*t)))}],
    cordas:[3,.22,(f,v)=>{const a=conjunto(f,3,5,15,{seed:7+v,vib:.0032});filtra(a,'lp',t=>1100+1900*Math.min(1,t/.35),.6);filtra(a,'hp',160);return env(a,t=>Math.min(1,t/.11))},2],
    colchao:[3.2,.5,(f,v)=>{const a=conjunto(f,3.2,6,19,{seed:13+v});filtra(a,'lp',t=>700+1500*Math.min(1,t/1.1),.7);return env(a,t=>Math.min(1,t/.28))},2],
    coro:[3.2,.4,(f,v)=>{const a=voz(f*1.004,3.2,'o',{ar:.12,seed:31+v,vib:.006});soma(a,voz(f*.995,3.2,'a',{ar:.12,seed:37+v,vib:.008}),.6);return env(a,t=>Math.min(1,t/.22))},2],
    metais:[1.6,.09,f=>{const a=conjunto(f,1.6,3,9,{seed:19});filtra(a,'lp',t=>500+f+3600*Math.min(1,t/.05)*Math.exp(-t*1.6),1);return satura(env(a,t=>Math.min(1,t/.018)),1.5)}],
    solo:[2.4,.08,f=>{const a=conjunto(f,2.4,5,17,{seed:29,vib:.0055});filtra(a,'lp',t=>2600+4200*Math.exp(-t*4),.9);soma(a,serra(2.4,f,{quad:.5,vib:.0055}),.4);return env(a,t=>Math.min(1,t/.006))}],
    chip:[1.2,.03,f=>{const a=serra(1.2,f,{quad:.25,vib:.007,vf:6});return filtra(env(a,t=>Math.min(1,t/.002)*(.55+.45*Math.exp(-t*7))),'lp',7000)}],
    sino:[2.4,.6,f=>{const a=novo(2.4);let p=0,q=0;for(let i=0;i<a.length;i++){const t=i/SR;p+=f/SR;q+=f*3.51/SR;a[i]=Math.sin(TAU*p+2.1*Math.exp(-t*5)*Math.sin(TAU*q))*Math.exp(-t*2.2)}return env(a,t=>Math.min(1,t/.002))}],
    caixinha:[1.6,.5,f=>{const a=fecha(parciais(f,1.6,[[1,.8,3.4],[2,.3,5],[3.01,.22,8],[6.2,.16,20]]));return soma(a,env(filtra(ruido(.01,131),'hp',4500),t=>Math.exp(-t*400)),.25)}],
    vibra:[2.2,.25,f=>{const a=fecha(parciais(f,2.2,[[1,1,1.9],[3.98,.24,6],[9.8,.07,30]]));return env(a,t=>1+.22*Math.sin(TAU*5.4*t))}],
    trompete:[2.2,.07,f=>{const a=novo(2.2),n=Math.min(16,Math.floor(8000/f));for(let h=1;h<=n;h++){let p=0;const g=Math.pow(h,-.7)*(1+1.4*Math.exp(-Math.pow((h*f-1650)/650,2)));for(let i=0;i<a.length;i++){const t=i/SR;p+=h*f*(1-.012*Math.exp(-t*28)+.006*Math.min(1,Math.max(0,(t-.22)/.3))*Math.sin(TAU*5.1*t))/SR;a[i]+=Math.sin(TAU*p)*g*Math.min(1,t/(.012+h*.0035))}}filtra(a,'hp',420);return satura(fecha(a),1.3)}],
    vozA:[2.4,.06,(f,v)=>voz(f,2.4,'aeoi'[v],{ar:.05,seed:41+v}),4],
    vozB:[2.4,.06,(f,v)=>{const a=voz(f,2.4,'oaei'[v],{ar:.03,seed:47+v,esc:.86});return satura(a,1.6)},4]
  };
  const PASSO=4,CACHE=new Map();let ms=0;
  const guarda=(k,fn)=>{let b=CACHE.get(k);if(b)return b;const t=performance.now(),d=fn();b=new AudioBuffer({length:d.length,sampleRate:SR,numberOfChannels:1});b.copyToChannel(d,0);CACHE.set(k,b);ms+=performance.now()-t;return b};
  const peca=n=>guarda('b:'+n,()=>BAT[n]());
  const base=m=>Math.round(m/PASSO)*PASSO;
  const nota=(n,m,v=0)=>{const I=INS[n],b=base(m);return guarda(`${n}:${b}:${v}`,()=>fecha(I[2](hz(b),v),.9,.03))};

  /* sala: primeiras reflexões e cauda que escurece; igual em todo aparelho */
  const SALAS=new Map();
  function sala(SR){let SALA=SALAS.get(SR);if(SALA)return SALA;const n=Math.floor(1.5*SR);SALA=new AudioBuffer({length:n,sampleRate:SR,numberOfChannels:2});SALAS.set(SR,SALA);
    for(let c=0;c<2;c++){const d=new Float32Array(n),r=sorte(900+c);let y=0;for(let i=0;i<n;i++){const t=i/SR,k=.75-.6*Math.min(1,t/1.1);y+=k*((r()*2-1)-y);d[i]=t<.012?0:y*Math.exp(-t*4.4)}[.013,.019,.027,.036,.047].forEach((t,j)=>{d[Math.floor((t+c*.0021)*SR)]+=(.8-j*.13)*(j%2?-1:1)});SALA.copyToChannel(d,c)}return SALA}
  let CURVA=null;
  const curva=()=>{if(!CURVA){CURVA=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;CURVA[i]=Math.tanh(x*1.6)/Math.tanh(1.6)}}return CURVA};

  /* ---------- palco: a mesa de som ---------- */
  function palco(c,dest,o={}){
    const G=(v,to)=>{const g=c.createGain();g.gain.value=v;if(to)g.connect(to);return g};
    const mix=G(o.vol==null?1:o.vol,dest),comp=(th,ra,at,re)=>{const k=c.createDynamicsCompressor();k.threshold.value=th;k.ratio.value=ra;k.knee.value=6;k.attack.value=at;k.release.value=re;return k};
    /* bateria: compressor com ataque lento (deixa o estalo passar) e saturação leve */
    const bc=comp(-9,2.6,.018,.12),bw=c.createWaveShaper();bw.curve=curva();const be=G(.62,bw);bc.connect(be);bw.connect(G(1.02,mix));const bat=G(1,bc);
    /* base harmônica: filtro da seção e o bumbo abrindo espaço */
    const duck=G(1,mix),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;lp.Q.value=.4;lp.connect(duck);const tom=G(1,lp),bx=G(1),bd=G(1,mix);bx.connect(bd);
    const cv=c.createConvolver();cv.buffer=sala(c.sampleRate);const rh=c.createBiquadFilter();rh.type='highpass';rh.frequency.value=260;const rev=G(1,rh);rh.connect(cv);cv.connect(G(o.sala==null?.75:o.sala,mix));
    /* eco que alterna os lados */
    const eco=G(1),e1=c.createDelay(1.5),e2=c.createDelay(1.5),el=c.createBiquadFilter(),fb=G(.34);el.type='lowpass';el.frequency.value=3400;const lado=v=>{if(!c.createStereoPanner)return G(1,mix);const p=c.createStereoPanner();p.pan.value=v;p.connect(mix);return p};
    eco.connect(el);el.connect(e1);e1.connect(e2);e2.connect(fb);fb.connect(e1);e1.connect(lado(-.6));e2.connect(lado(.6));const tempo=s=>{e1.delayTime.value=e2.delayTime.value=Math.min(1.4,s)};tempo(o.eco||.36);
    const voz=[G(1,mix),G(1,mix)],canais={};
    /* canal fixo por instrumento: volume, posição, sala e eco */
    function canal(n,{v=1,pan=0,rv=.12,ec=0,g='tom'}={}){
      if(canais[n])return canais[n];const e=G(v),d=g==='bat'?bat:g==='bx'?bx:g==='voz0'?voz[0]:g==='voz1'?voz[1]:g==='mix'?mix:tom;
      if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;e.connect(p);p.connect(d)}else e.connect(d);
      if(rv)e.connect(G(rv,g==='voz0'?rv0:g==='voz1'?rv1:rev));if(ec)e.connect(G(ec,g==='voz0'?ec0:g==='voz1'?ec1:eco));return canais[n]=e}
    /* a sala das vozes também cala quando a voz cala */
    const rv0=G(1,rev),rv1=G(1,rev),ec0=G(1,eco),ec1=G(1,eco);
    function som(buf,t,v,ch,rate=1){const s=c.createBufferSource(),g=c.createGain();s.buffer=buf;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(ch);s.start(Math.max(0,t));return[s,g]}
    const B={k:{v:.62,rv:0},kj:{v:.75,rv:.06},s:{v:.66,rv:.18},sg:{v:.74,rv:.34},c:{v:.56,rv:.28,pan:.12},h:{v:.34,rv:.02,pan:.42},h2:{v:.3,rv:.02,pan:.42},o:{v:.3,rv:.06,pan:.42},r:{v:.32,rv:.1,pan:-.5},x:{v:.42,rv:.24,pan:-.26},t1:{v:.62,rv:.16,pan:.36},t2:{v:.66,rv:.16,pan:-.4},g1:{v:.5,rv:.18,pan:-.55},g2:{v:.42,rv:.16,pan:-.5},z:{v:.3,rv:.05,pan:.62},p:{v:.27,rv:.14,pan:-.62},b:{v:.4,rv:.18,pan:.5},w:{v:.4,rv:.14,pan:.16},up:{v:.26,rv:.3},imp:{v:.42,rv:.3},ok:{v:.3,rv:0,g:'mix'}};
    return{c,mix,bat,tom,bx,voz,canal,tempo,
      filtro(f,t,k=.4){lp.frequency.setTargetAtTime(f,t,k)},
      /* o bumbo empurra a base por um instante (o "respiro" das músicas de pista) */
      respira(t,fundo){if(!fundo)return;duck.gain.setTargetAtTime(1-fundo,t,.006);duck.gain.setTargetAtTime(1,t+.05,.09);bd.gain.setTargetAtTime(1-fundo*.55,t,.004);bd.gain.setTargetAtTime(1,t+.045,.06)},
      b(n,t,v=1,rate=1){som(peca(n),t,v,canal('b'+n,{g:'bat',...B[n]}),rate)},
      i(n,t,m,d,v,ch,va){const I=INS[n];
        /* pares estéreo: duas gravações diferentes, uma de cada lado */
        const lados=I[3]===2?[0,1]:[va||0];
        for(const k of lados){const bf=nota(n,m,k),r=Math.pow(2,(m-base(m))/12),[s,g]=som(bf,t,v,typeof ch==='function'?ch(k):ch,r),fim=t+d;if(d<bf.duration/r){g.gain.setValueAtTime(v,fim);g.gain.setTargetAtTime(0,fim,I[1]/2.5);s.stop(fim+I[1]*3)}}},
      /* cala ou devolve a voz de um lado (errou: a voz some até o próximo acerto) */
      cala(l,on,t){const a=t==null?c.currentTime:t;for(const g of l?[voz[1],rv1,ec1]:[voz[0],rv0,ec0]){g.gain.cancelScheduledValues(a);g.gain.setTargetAtTime(on?0:1,a,on?.012:.008)}},
      fim(f=.1){try{mix.gain.setTargetAtTime(0,c.currentTime,f/3)}catch(e){}setTimeout(()=>{try{mix.disconnect()}catch(e){}},f*1000+400)}};
  }
  T3.banda={palco,peca,nota,ins:INS,bat:BAT,hz,sorte,base,
    /* prepara as amostras aos poucos, para não prender a tela */
    aquece(l){let i=0;return new Promise(ok=>{const f=()=>{const t=performance.now();while(i<l.length&&performance.now()-t<9){const[n,m,v]=l[i++];try{n==='b'?peca(m):nota(n,m,v||0)}catch(e){console.warn('[banda]',n,e)}}if(i<l.length)setTimeout(f,4);else ok(true)};f()})},
    /* esquece instrumentos que a música nova não usa (a bateria fica) */
    limpa(usa){for(const k of CACHE.keys())if(k[0]!=='b'||k[1]!==':'){if(!usa.has(k.split(':')[0]))CACHE.delete(k)}},
    conta:()=>{let s=0;CACHE.forEach(b=>s+=b.length*4);return{n:CACHE.size,mb:+(s/1048576).toFixed(1),ms:Math.round(ms)}}};
})();

/* ---------- partituras e regência ----------
   Melodia: um caractere por semicolcheia (no Ritmo, por colcheia em duas músicas). 0 a g = grau do modo
   (7 = oitava), "-" sustenta, "." silêncio. Bateria: 1 a 9 = força. Baixo: r fundamental, t terça,
   q quinta, o oitava, a aproximação do acorde seguinte. Arpejo: posição dentro do acorde aberto. */
(function(){
  'use strict';
  const K=window.T3&&T3.banda;if(!K||K.rhythm)return;
  const MODO={ion:[0,2,4,5,7,9,11],dor:[0,2,3,5,7,9,10],phr:[0,1,3,5,7,8,10],lyd:[0,2,4,6,7,9,11],aeo:[0,2,3,5,7,8,10],harm:[0,2,3,5,7,8,11]};
  const G='0123456789abcdefg',mod=(a,n)=>((a%n)+n)%n,hz=K.hz;
  const grau=(modo,d,sens)=>MODO[modo][mod(d,7)]+12*Math.floor(d/7)+(sens?1:0);
  const frase=s=>{const l=[];for(let i=0;i<s.length;i++){const d=G.indexOf(s[i]);if(d<0||s[i]==='-')continue;let n=1;while(s[i+n]==='-')n++;l.push({p:i,d,l:n})}return l};
  const segura=(s,i)=>{let n=1;while(s[i+n]==='-')n++;return n};
  /* acorde aberto perto do centro da mão: as vozes andam pouco de um acorde para o outro */
  const abre=(modo,raiz,ac,centro,set,sens)=>{const l=[0,2,4].concat(set?[6]:[]).map(x=>{let m=raiz+grau(modo,ac+x,sens&&ac===4&&mod(ac+x,7)===6);while(m>=centro+7)m-=12;while(m<centro-5)m+=12;return m});return[...new Set(l)].sort((a,b)=>a-b)};
  const grave=m=>{while(m>45)m-=12;while(m<33)m+=12;return m};
  /* níveis e lugar de cada instrumento na mistura */
  const CAN={baixo:{v:.25,g:'bx',rv:0},synb:{v:.22,g:'bx',rv:0},reese:{v:.2,g:'bx',rv:0},contra:{v:.34,g:'bx',rv:.06},
    rhodes:{v:.39,pan:-0.38,rv:.18,ec:.06},piano:{v:.39,pan:0.42,rv:.18},orgao:{v:.22,pan:-0.42,rv:.16},kalimba:{v:.39,pan:0.55,rv:.22,ec:.12},marimba:{v:.42,pan:-0.46,rv:.2,ec:.08},harpa:{v:.39,pan:0.55,rv:.26,ec:.1},
    viola:{v:.34,pan:-0.63,rv:.14},pizz:{v:.44,pan:0.46,rv:.24},sanfona:{v:.20,pan:-0.50,rv:.16},cordas:{v:.22,rv:.3},colchao:{v:.26,rv:.26},coro:{v:.22,rv:.4},metais:{v:.29,pan:0.29,rv:.2},
    solo:{v:.46,rv:.16,ec:.14},chip:{v:.3,pan:0.38,rv:.1,ec:.16},sino:{v:.26,pan:0.50,rv:.3,ec:.2},caixinha:{v:.31,pan:0.55,rv:.3,ec:.12},vibra:{v:.42,pan:0.25,rv:.24,ec:.06},trompete:{v:.34,rv:.2,ec:.05},arpa2:{v:.2}};
  const canal=(P,n)=>{const q=CAN[n]||{v:.3};return K.ins[n][3]===2?k=>P.canal(n+k,{...q,pan:k?.85:-.85}):P.canal(n,q)};

  /* um passo do arranjo (sec) sobre um acorde; é o mesmo regente para os três jogos */
  function passo(P,S,sec,x){
    const{s,t,d,ac,prox,raiz,modo,bar,vira,forca=1,corta}=x,n=x.n||16;
    if(!corta)for(const k in sec.d){const v=sec.d[k][s];if(v>0){P.b(k,t,(v/9)*forca,k==='h'||k==='z'?.97+((bar*7+s*5)%7)*.01:1);if((k==='k'||k==='kj')&&sec.duck)P.respira(t,sec.duck)}}
    if(vira&&s>=n-4){const q=s-(n-4);P.b(['t1','t1','t2','s'][q]||'s',t,.55+.12*q);if(q===3)P.b('s',t+d/2,.5)}
    const bs=sec.b;if(bs){const c=bs[1][s];if(c&&c!=='.'&&c!=='-'){let m=grave(raiz+grau(modo,ac));const f=grau(modo,ac+4)-grau(modo,ac),te=grau(modo,ac+2)-grau(modo,ac);
      if(c==='q')m+=m+f>46?f-12:f;else if(c==='t')m+=te;else if(c==='o')m+=12;else if(c==='a'){const a=grave(raiz+grau(modo,prox));m=a>m?a-1:a+1}
      P.i(bs[0],t,m,d*segura(bs[1],s)*.94,(bs[2]||1)*(s%4?.88:1),canal(P,bs[0]))}}
    const seg=S.set||sec.set,A=abre(modo,raiz,ac,x.centro||60,seg,S.sens);
    if(sec.pad&&s===0)A.forEach(m=>P.i(sec.pad[0],t,m,d*n*.97,(sec.pad[1]||1)/Math.sqrt(A.length)*1.5,canal(P,sec.pad[0])));
    for(const a of sec.ac||[]){const c=a[1][s];if(c&&c!=='.'&&c!=='-'){const l=d*segura(a[1],s)*.92,v=(+c>0?+c/9:1)*(a[2]||1);A.forEach((m,i)=>P.i(a[0],t+(a[3]||0)*i,m+(a[4]||0),l,v/Math.sqrt(A.length)*1.5,canal(P,a[0])))}}
    for(const a of sec.arp||[]){const c=a[1][s];if(c&&c!=='.'&&c!=='-'){const i=+c,m=A[i%A.length]+12*Math.floor(i/A.length)+(a[3]||0);P.i(a[0],t,m,d*Math.max(1.6,segura(a[1],s)),(a[2]||1)*(s%4?.8:1),canal(P,a[0]))}}
  }

  /* ===================== Rhythm: 5 Semanas x 3 faixas ===================== */
  /* a = acordes dos 4 compassos de verso (dois da chamada, dois da resposta, em dupla), r = refrão, k = clímax */
  const FAIXA={
    'fe-0':{a:[0,4,5,3],v:['0---2-4-4---2---1---4-6-4-------','5---4-2-5---7---5---3-1-0-------'],r:[3,4,5,0],c:['7-.7-.5-7-9-7-5-8-.8-.6-4-6-8---','9-.9-.7-9-b-9-7-7-.4-.2-4---7---'],k:[3,4],z:'7.7.9.7.5.7.9.a.8.8.b.8.6.8.b---'},
    'fe-1':{a:[0,3,5,4],v:['4-.4-.2-0-2-4---5-.5-.3-0-3-5---','7-.5-.2-5-7-9---8-.6-.4-1-4-6---'],r:[0,4,5,3],c:['4-5-7---4-5-7-9-8-7-6---4-6-8---','9-8-7---5-7-9-b-a-9-7---5-3-0---'],k:[0,4],z:'7.9.b.9.7.4.7.9.8.6.8.b.8.6.4.6.'},
    'fe-2':{a:[5,3,0,4],v:['5.5-7.5-2-5-7---5.5-3.5-0-3-5---','4.4-7.4-2-4-7---6.6-8.6-4-6-8---'],r:[3,4,2,5],c:['7.7.a---7.5.7.a-8.8.b---8.6.8.b-','9.9.b---9.6.9.b-c-b-9-7-9-------'],k:[3,4],z:'7.7.a.a.c.a.7.5.8.8.b.b.d.b.8.6.'},
    'nat-0':{a:[0,5,3,6],v:['0-..4-..3-2-0---0-..5-..4-2-0---','3-..5-..7-5-3---3-..6-..8-6-3---'],r:[0,6,5,4],c:['7---4-.5-.7-9---8---6-.3-.6-8---','7---5-.7-.9-7---6---4-.6-.8-b---'],k:[0,6],z:'7.4.7.9.b.9.7.4.6.3.6.8.a.8.6.3.'},
    'nat-1':{a:[0,2,5,6],v:['4.2.0.2.4-4-2-0-6.4.2.4.6-6-4-2-','7.5.2.5.7-7-5-2-8.6.3.6.8-8-6-3-'],r:[5,6,0,0],c:['9-7-9-a-9---7-5-a-8-a-b-a---8-6-','b-9-b-c-b---9-7-7.9.b.9.7---4---'],k:[5,6],z:'9.99.7.9a.9.7.5.a.aa.8.ab.a.8.6.'},
    'nat-2':{a:[0,3,5,4],v:['0.0-7.0-6-4-2---3.3-7.3-5-3-2---','5.5-9.5-7-5-4---4.4-8.4-6-4-1---'],r:[2,6,5,4],c:['9-.9-.b-9-8-6---8-.8-.a-8-6-3---','7-.7-.9-7-5-9---8-.8-.b-8-6-b---'],k:[2,6],z:'9.b.99b.9.6.4.6.8.a.88a.8.6.3.6.'},
    'ine-0':{a:[0,1,0,6],v:['0-----4-...3-2--1-----5-...4-3--','7-----4-...5-4--6-----3-...1-3--'],r:[0,1,6,0],c:['7-7-.4.7-8-7-4--8-8-.5.8-a-8-5--','6-6-.3.6-8-6-a--7-4-.2.4-7------'],k:[0,1],z:'7.7.47.7.9.7.4.2.8.58.8.a.8.5.3.'},
    'ine-1':{a:[0,5,1,0],v:['0.2.4---...4.5.40.2.5---...5.4.2','1.3.5---...5.8.54.2.0---....2.4.'],r:[5,1,0,6],c:['7-5-9---7-5-7---8-5-a---8-5-8---','7-4-9---7-4-2---6-3-8---a-8-6---'],k:[5,1],z:'9.9-7.5.9.c-9.7.a.a-8.5.a.c-a.8.'},
    'ine-2':{a:[0,6,5,1],v:['0..0..4-..2..0--3..3..1-..6..3--','5..5..7-..9..7--5..5..8-..a..8--'],r:[0,1,6,5],c:['4.7.9-7.4.7.b---5.8.a-8.5.8.c---','6.8.a-8.6.8.d---5.7.9-7.5.2.0---'],k:[0,1],z:'77.9.77.b.9.7.4.88.a.88.c.a.8.5.'},
    'ilu-0':{a:[0,4,3,4],v:['4-4.3-4.7-4.2.0-4-4.3-4.6-4.3.1-','5-5.4-5.7-5.3.5-6-6.5-6.8-6.4.6-'],r:[0,5,3,4],c:['7.9.b---a.9.7---7.9.c---b.9.7---','7.a.c---a.7.5---8.6.4---6.8.b---'],k:[0,4],z:'b.b9b.9.7.9.b.7.b.b8b.8.6.8.b.8.'},
    'ilu-1':{a:[0,3,5,4],v:['0.4.2.4.7-4-2-0-0.5.3.5.7-5-3-0-','2.7.5.7.9-7-5-2-1.6.4.6.8-6-4-6-'],r:[5,0,3,4],c:['9-.7.9.c-b.9.7-.9-.7.9.b-9.7.4-.','a-.7.a.c-a.7.5-.b-.8.b.d-b.8.6-.'],k:[5,0],z:'9.97.9.c.b.9.7.59.97.9.b.9.7.4.2'},
    'ilu-2':{a:[0,0,4,0],v:['7-..4-..7.9.7.4.7-..4-..2.4.2.0.','8-..6-..8.b.8.6.7-..4-..7-------'],r:[3,0,4,0],c:['c.a.7.a.c---a-7-b.9.7.9.b---9-7-','b.8.6.8.b---8-6-7.9.b.9.7---7---'],k:[3,0],z:'c.ca7.a.c.a.7.5.b.b97.9.b.9.7.4.'},
    'ver-0':{a:[0,1,5,4],v:['4-.2-.4-7---4---5-.3-.5-8---5---','7-.5-.7-9---7---6-.4-.6-8---6---'],r:[5,1,0,4],c:['9.7.9.b---9-7-5-a.8.a.c---a-8-5-','b.9.b.e---b-9-7-b.8.b.d---b-8-6-'],k:[5,1],z:'9.b.9.7.9.b.c.9.a.c.a.8.a.c.a.8.'},
    'ver-1':{a:[5,0,1,4],v:['2.5-2.5-7-5-2---2.4-2.4-7-4-2---','3.5-3.5-8-5-3---4.6-4.6-8-6-4---'],r:[0,1,5,4],c:['7-b-9-7-9-b---9-8-c-a-8-a-c---a-','9-c-b-9-b-c---b-b---d---b-8-6---'],k:[0,1],z:'7.b.7.9.b.9.7.9.8.c.8.a.c.a.8.a.'},
    'ver-2':{a:[0,1,5,4],v:['0.4.7.4.0.4.7.9.1.5.8.5.1.5.8.a.','2.5.9.5.2.5.9.b.4.6.8.6.4.6.8.b.'],r:[5,0,1,4],c:['c---b-9-b---9-7-b---9-7-9---7-4-','c---a-8-a---c-a-d---b-8-b-------'],k:[5,0],z:'9.c.b.9.c.b.9.7.9.b.9.7.b.9.7.4.'}};
  const WMODO={fe:'ion',nat:'aeo',ine:'phr',ilu:'harm',ver:'lyd'};
  /* v = verso, c = refrão, k = clímax */
  const SEMANA={
    fe:{v:{d:{k:'9.....5.8.......',b:'....8.......8...',h:'6.3.5.3.6.3.5.34'},b:['baixo','r--.r-..q-..r-a-',1],ac:[['orgao','x-----x---x-----',.9]],pad:['coro',.7]},
      c:{d:{k:'9...8...9...8...',c:'....9.......9..4',p:'4.7.4.7.4.7.4.7.',o:'..5...5...5...5.'},duck:.34,b:['baixo','r-.r.r-.q-.q.r-a',1],ac:[['orgao','x-.x-.x-x-.x-.x-',1],['piano','9--.7-..8--.7-..',.8]],pad:['coro',1]},
      k:{d:{k:'9...8...9...8.5.',s:'....8.......8...',c:'....8.......8.5.',p:'6474647464746474',o:'..7...7...7...7.'},duck:.42,b:['baixo','r.rr.rr.q.qq.r.a',1],ac:[['orgao','x-.x-.x-x-.x-.x-',1.1],['piano','9--.7-..8--.7-..',.9],['metais','9-......7-..8-..',.8]],pad:['coro',1.1]}},
    nat:{v:{d:{k:'8.........6.....',g1:'..5...7...5..7..',g2:'6..4....6..4...3',z:'6.4.6.4.6.4.6.44'},b:['contra','r---..r-q---..a-',1],arp:[['kalimba','0.2.3.4.5.4.3.2.',.9]],ac:[['viola','6-------5-----..',.7,.014]],pad:['cordas',.55]},
      c:{d:{k:'9...7...9...7...',s:'....8.......8...',g1:'..6..6....6..6..',z:'7464746474647464',p:'....6.......6...'},duck:.24,b:['contra','r--r..r-q--q..a-',1.05],arp:[['kalimba','0.2.4.3.5.3.4.2.',1],['harpa','0246420602464206',.5]],ac:[['viola','8.36.86.8.36.86.',.8,.009]],pad:['cordas',.95]},
      k:{d:{k:'9..69...9..69...',s:'....9.......9..5',g1:'.36.63..36.63.36',z:'7575757575757575',p:'6.7.6.7.6.7.6.7.'},duck:.3,b:['contra','r-rr..r-q-qq.ra-',1.1],arp:[['marimba','0242353202423532',.9],['harpa','4.5.4.3.4.5.4.3.',.5,12]],ac:[['viola','9.37.86.9.37.867',.9,.008]],pad:['cordas',1.1]}},
    ine:{v:{d:{k:'9.....6.........',sg:'........8.......',h:'5.3.5.3.5.3.5.33'},b:['reese','r-------..r-..a-',1],pad:['coro',.9],arp:[['sino','4...2...5...2...',.55]]},
      c:{d:{k:'9..7..9...7.....',sg:'........9.......',h:'7464746474647464',o:'......6.......6.',b:'..4..4....4..4..'},duck:.38,b:['reese','r-.r-.r-.r-.r-a-',1],pad:['coro',1.05],ac:[['synb','7..7..7.........',.45,0,12]],arp:[['chip','0.2.4.2.5.4.2.0.',.8]]},
      k:{d:{k:'9...8...9...8.6.',s:'....9.......9..5',c:'....7.......7...',h:'8585858585858585',o:'..7...7...7...7.'},duck:.46,b:['reese','r.rr.rr.r.rr.r.a',1.05],pad:['coro',1.15],arp:[['chip','0245424502454245',.9],['sino','4...5...4...7...',.5]],ac:[['metais','8..8..8.........',.7]]}},
    ilu:{v:{d:{kj:'9.......7.......',w:'....7.......7..4',b:'..3..4....3..4..',h:'..4...4...4...4.'},b:['contra','r...q...r...q.a.',1],ac:[['sanfona','..7-..7-..7-..7-',.95]],arp:[['caixinha','0...2...4...2...',.6,12]]},
      c:{d:{k:'9...8...9...8...',s:'....8.......8..4',h:'..7...7...7...7.',p:'3.5.3.5.3.5.3.5.'},duck:.26,b:['synb','r-.rq-.rr-.rq-a.',1],ac:[['sanfona','..8-..8-..8-..88',1.05],['pizz','7..7..7.7..7..7.',.8]],arp:[['caixinha','0.2.4.2.5.2.4.2.',.7,12]],pad:['cordas',.6]},
      k:{d:{k:'9..68...9..68.6.',s:'....9.......9.47',h:'7575757575757575',o:'..6...6...6...6.',t2:'......5.......5.'},duck:.34,b:['synb','r.rrq.qrr.rrq.qa',1.05],ac:[['sanfona','..9-..9-..9-..99',1.1],['metais','8..8..8.....7.7.',.75]],arp:[['caixinha','0242524202425242',.7,12]],pad:['cordas',.85]}},
    ver:{v:{d:{k:'9.........7.....',b:'....7.......7...',h:'6464646464646464'},b:['synb','r.....r...q...a.',.95],pad:['cordas',.9],arp:[['sino','0.4.2.5.0.4.2.5.',.6]]},
      c:{d:{k:'9.........9.....',s:'....9..4.4..9...',h2:'8464846484648464',r:'7.4.7.4.7.4.7.4.'},duck:.3,b:['synb','r--.r-.r--.q--a-',1],pad:['cordas',1.15],arp:[['sino','0.2.4.2.5.4.2.4.',.6],['piano','0.4.3.5.4.3.5.4.',.6]]},
      k:{d:{k:'9.....8...9..6..',s:'....9..5.5..9.45',h2:'8585858585858585',r:'8.5.8.5.8.5.8.5.',c:'....6.......6...'},duck:.38,b:['synb','rr.rr.rrq.qqr.ra',1.05],pad:['cordas',1.25],arp:[['sino','0425425404254254',.55],['piano','0.4.3.5.4.3.5.4.',.75]],ac:[['metais','9-......8-......',.7]]}}};
  const secao=(tm,bar)=>bar>=tm.b2?'k':bar>=tm.b1?'c':'v';
  const inicio=(tm,q)=>q==='k'?tm.b2:q==='c'?tm.b1:0;
  /* acorde de um compasso e a frase do bloco de 4 compassos */
  function bloco(T,tm,bar){const F=FAIXA[T.wk.k+'-'+T.t],q=secao(tm,bar),j=Math.floor((bar-inicio(tm,q))/4),par=j%2;
    if(q==='v')return{q,j,ac:F.a[par*2+bar%2],fr:F.v[par]};if(q==='c')return{q,j,ac:F.r[par*2+bar%2],fr:F.c[par]};
    /* clímax: frase nova e as do refrão se alternam */
    return j%2?{q,j,ac:F.r[(j>>1)%2*2+bar%2],fr:F.c[(j>>1)%2]}:{q,j,ac:F.k[bar%2],fr:F.z}}
  const peso=p=>p%8===0?0:p%4===0?1:p%2===0?2:3;
  /* gráfico: a chamada (2 compassos) é a melodia da música; a resposta, 2 compassos depois, é sua.
     Subir na melodia = ir para a direita. O que a dificuldade tira das suas mãos a banda canta baixinho (gh). */
  function grafico(T,bars,li,tm){
    const R=K.sorte((9973*(T.w*3+T.t+1)+li*31+7)>>>0),modo=WMODO[T.wk.k],ev=[],gh=[];
    for(let bar=0;bar<bars;bar+=4){
      const B=bloco(T,tm,bar);let L=frase(B.fr);
      /* da segunda volta em diante a frase ganha ornamento: nota comprida repetida ou final em arpejo */
      if(B.j>1){const sai=[];L.forEach(e=>{if(e.l>=3&&e.p%4===0&&R()<.34){sai.push({...e,l:2},{p:e.p+2,d:e.d,l:e.l-2})}else sai.push(e)});L=sai}
      const mn=Math.min(...L.map(e=>e.d)),mx=Math.max(...L.map(e=>e.d));let ant=null;
      const keep=[],raiz=T.root;
      /* quantas notas da frase ficam para as mãos: primeiro as dos tempos fortes e as compridas */
      const alvo=Math.round([7.5,9.5,12,15][li]*(B.q==='v'?.82:B.q==='c'?1.08:1.22)*(.94+.05*T.w)*(bar===0?.6:1)),vao=[4,2,1,1][li],pega=[];
      for(const e of L.slice().sort((a,b)=>peso(a.p)*10-Math.min(8,a.l)-(peso(b.p)*10-Math.min(8,b.l))||a.p-b.p))if(pega.length<alvo&&!pega.some(z=>Math.abs(z.p-e.p)<vao))pega.push(e);
      const fica=new Set(pega),comp=pega.slice().sort((a,b)=>b.l-a.l)[0];
      let rep=0;
      for(const e of L){const m=raiz+grau(modo,e.d);
        if(!fica.has(e)){gh.push({b:bar*4+e.p/4,m,l:e.l/4,owner:0},{b:bar*4+e.p/4+8,m,l:e.l/4,owner:1});continue}
        let lane=Math.min(3,Math.floor((e.d-mn)/(mx-mn+1)*4));
        if(ant){if(e.d===ant.d){rep++;lane=ant.lane;if(e.p-ant.p<2||rep>2){lane=lane<2?lane+1:lane-1;rep=0}}else{rep=0;if(lane===ant.lane)lane+=e.d>ant.d?1:-1;if(lane>3)lane=2;if(lane<0)lane=1}}
        const longa=bar>0&&(e.l>=7||e===comp&&e.l>=(li?4:6));
        const n={b:bar*4+e.p/4,lane,k:longa?'h':'n',len:longa?e.l/4-.3:0,deg:e.d,m};keep.push(n);
        /* duas juntas nos tempos fortes do refrão */
        if((li>=2&&B.q!=='v'&&e.p%(li===2?16:8)===0||li===3&&B.q==='k'&&e.p%8===4)&&!longa)keep.push({b:n.b,lane:(lane+2)%4,k:'n',len:0,deg:e.d,m:raiz+grau(modo,e.d+2),leve:1});
        ant={p:e.p,d:e.d,lane}}
      /* pesadelo: notas de passagem entre duas colcheias */
      if(li===3&&B.q!=='v'){const pr=keep.filter(n=>!n.leve);for(let i=0;i+1<pr.length;i++)if(Math.abs(pr[i+1].b-pr[i].b-.5)<.01&&pr[i].k==='n'&&R()<.16)keep.push({b:pr[i].b+.25,lane:[0,1,2,3].filter(l=>l!==pr[i].lane&&l!==pr[i+1].lane)[R()<.5?0:1],k:'n',len:0,deg:pr[i].deg,m:raiz+grau(modo,pr[i].deg+(pr[i+1].deg>pr[i].deg?1:-1)),leve:1})}
      if(bar>0)for(let h=0;h<2;h++)if(R()<.24){const c=keep.filter(n=>n.k==='n'&&!n.leve&&n.b>=bar*4+h*4&&n.b<bar*4+h*4+4);if(c.length)c[Math.floor(R()*c.length)].k='g'}
      const pc=[.05,.14,.2,.27,.34][T.w]*[.5,1,1.2,1.4][li]*(bar===0?.3:1);
      for(let h=0;h<2;h++){let q=(R()<pc?1:0)+(R()<pc*.4?1:0);for(let v=0;q>0&&v<14;v++){const b=bar*4+h*4+Math.floor(R()*8)/2,l=Math.floor(R()*4);
        if(keep.some(k=>k.lane===l&&(Math.abs(k.b-b)<.75||k.len&&b>=k.b-.5&&b<=k.b+k.len+.5))||keep.filter(k=>Math.abs(k.b-b)<.01).length>=2)continue;keep.push({b,lane:l,k:'x',len:0,deg:0,m:0});q--}}
      keep.forEach(n=>ev.push({...n,owner:0},{...n,b:n.b+8,owner:1}));
    }
    ev.sort((a,b)=>a.b-b.b||a.lane-b.lane);
    const N=ev.map((e,i)=>({i,b:e.b,t:tm.at(e.b),lane:e.lane,owner:e.owner,k:e.k,len:e.len?tm.at(e.b+e.len)-tm.at(e.b):0,deg:e.deg,m:e.m,leve:e.leve,j:null}));
    N.gh=gh.map(e=>({t:tm.at(e.b),m:e.m,d:tm.at(e.b+e.l)-tm.at(e.b),owner:e.owner}));
    return N}
  /* lista de amostras de um arranjo, para preparar antes de tocar */
  function amostras(secs,raiz,modo,acs,extra=[]){
    const L=[],v=new Set(),poe=(...a)=>{const k=a.join();if(!v.has(k)){v.add(k);L.push(a)}};['k','s','x','t1','t2','up','imp','ok'].forEach(k=>poe('b',k));
    for(const S of secs){Object.keys(S.d).forEach(k=>poe('b',k));
      for(const ac of acs){const A=abre(modo,raiz,ac,60,S.set),nt=(n,m)=>{for(let q=0;q<(K.ins[n][3]===2?2:1);q++)poe(n,K.base(m),q)};
        if(S.b){const m=grave(raiz+grau(modo,ac));nt(S.b[0],m);nt(S.b[0],m+7);nt(S.b[0],m-5)}
        if(S.pad)A.forEach(m=>nt(S.pad[0],m));(S.ac||[]).forEach(a=>A.forEach(m=>nt(a[0],m+(a[4]||0))));
        (S.arp||[]).forEach(a=>new Set(a[1].replace(/[.-]/g,'')).forEach(c=>nt(a[0],A[+c%A.length]+12*Math.floor(+c/A.length)+(a[3]||0))))}}
    extra.forEach(e=>poe(...e));return L}
  function preparaRhythm(T,notas){const F=FAIXA[T.wk.k+'-'+T.t],S=SEMANA[T.wk.k],vz=notas.filter(n=>n.k!=='x').map(n=>n.owner?['vozA',K.base(n.m),n.lane]:['vozB',K.base(n.m-12),n.lane]);
    const L=amostras([S.v,S.c,S.k],T.root,WMODO[T.wk.k],[...new Set([...F.a,...F.r,...F.k])],vz);K.limpa(new Set(L.map(a=>a[0])));
    /* primeiro o que toca antes */
    return K.aquece(L)}

  /* ===================== Fuga: 6 fases ===================== */
  const FASE=[
    {modo:'ion',a:[0,4,5,3],b:[3,4,0,5],la:'4-.4-.5-4-2-0---4-.4-.6-8-6-4---5-.5-.7-9-7-5---7-5-3-5-7---....',lb:'7-7-5-3-5-7-9-7-8-8-6-4-6-8-b---7-9-b---9-7-4---5-7-9-7-5---2---',solo:'solo',
      A:{d:{k:'9...9...9...9...',c:'....8.......8...',h:'..7...7...7...7.',p:'4.5.4.5.4.5.4.5.'},duck:.36,b:['synb','r.r.r.o.r.r.q.a.',1],pad:['colchao',.9],arp:[['piano','0.2.4.2.0.2.4.2.',.6]]},
      B:{d:{k:'9...9...9...9.5.',c:'....9.......9..4',o:'..7...7...7...7.',h2:'6464646464646464'},duck:.44,b:['synb','r.rr.ro.r.rr.qoa',1],pad:['colchao',1.15],arp:[['harpa','0242464202424642',.7]],ac:[['orgao','x-.x-.x-x-.x-.x-',.8]]}},
    {modo:'aeo',a:[0,5,2,6],b:[3,5,0,6],la:'0.2.4-7-4.2.0-4-5.7.9-7-5.7.5---6.4.6-9-6.4.2---8.6.3-6-8---6---',lb:'a-7-5.7.a-c-a---9-7-5.7.9-c-9---b-9-7.9.b-9-7---a-8-6.8.a-d-a-8-',solo:'marimba',
      A:{d:{k:'9...9...9...9...',s:'....7.......7...',g1:'..6..6....6..6..',z:'6464646464646464'},duck:.28,b:['baixo','r..r..r.q..q..a.',1],pad:['cordas',.8],arp:[['kalimba','0.2.4.2.5.2.4.2.',.9]]},
      B:{d:{k:'9..69...9..69...',s:'....9.......9..4',z:'7575757575757575',o:'..5...5...5...5.',p:'....6.......6...'},duck:.36,b:['baixo','r-rr..r-q-qq..a-',1],pad:['cordas',1.1],arp:[['harpa','0243543202435432',.7]],ac:[['viola','8.36.86.8.36.86.',.9,.008]]}},
    {modo:'harm',a:[0,3,4,0],b:[5,3,0,4],la:'7.6.7.9.7-4-2---7.6.7.a.7-5-3---8.6.8.b.8-6-4---7-..4-..2.4.7---',lb:'c-9-7.9.c-b-9---a-c-a.7.5-7-a---b-9-7.4.7-9-b---b.d.b.8.6-8-b---',solo:'chip',
      A:{d:{k:'9...9...9...9...',b:'....8.......8...',h:'..6...6...6...6.',w:'..3..3....3..3..'},duck:.3,b:['synb','r...q...r...q.a.',1],ac:[['sanfona','..8-..8-..8-..8-',1]],arp:[['caixinha','0...4...2...4...',.8,12]]},
      B:{d:{k:'9...9...9...9.6.',s:'....8.......8..4',h2:'7464746474647464',o:'..6...6...6...6.'},duck:.38,b:['synb','r.rrq.qrr.rrq.qa',1],ac:[['sanfona','..9-..9-..9-..99',1],['pizz','7..7..7.7..7..7.',.8]],arp:[['caixinha','0.2.4.2.5.2.4.2.',.8,12]],pad:['cordas',.7]}},
    {modo:'lyd',a:[0,1,5,4],b:[5,1,0,4],la:'4.7.b-9-7.9.7-4-5.8.c-a-8.a.8-5-5.9.c-b-9.b.9-7-8---6-8-b---....',lb:'c-..b.9.c-..b.9.c-..a.8.c-..a---b-..9.7.b-..e-d-b-d-b-8-6---8---',solo:'solo',
      A:{d:{k:'9...9...9...9...',c:'....8.......8...',o:'..7...7...7...7.',h2:'4.4.4.4.4.4.4.4.'},duck:.46,b:['synb','..r...r...r...a.',1],pad:['cordas',1],arp:[['sino','0.4.2.5.0.4.2.5.',.7]]},
      B:{d:{k:'9...9...9...9..5',c:'....9.......9...',s:'....6.......6.36',o:'..8...8...8...8.',h2:'6464646464646464'},duck:.5,b:['synb','.rrr.rrr.rrr.qqa',1],pad:['cordas',1.25],arp:[['sino','0425425404254254',.6],['piano','0.4.3.5.4.3.5.4.',.6]]}},
    {modo:'phr',a:[0,1,0,6],b:[5,6,0,1],la:'0.0.7.0.4.3.1.0.1.1.8.1.5.4.3.1.0.0.7.0.9.7.4.7.6.6.3.6.8-6-3---',lb:'9-7-5.7.9-c-9-7-a-8-6.8.a-d-a-8-b-9-7.9.b---9-7-c.a.8.a.c-a-8---',solo:'solo',
      A:{d:{k:'9..8..9...8.....',s:'....9.......9...',h2:'8484848484848484',b:'..4..4....4..4..'},duck:.34,b:['reese','r.r.r.r.r.r.r.a.',1],pad:['coro',.9],arp:[['chip','0...2...4...2...',.8]]},
      B:{d:{k:'9.8...8.9.8...6.',s:'....9..4....9.46',h2:'8585858585858585',o:'..7...7...7...7.'},duck:.42,b:['reese','r.rr.rr.r.rr.r.a',1.05],pad:['coro',1.2],arp:[['chip','0245424502454245',.9]],ac:[['metais','8..8..8.........',.8]]}},
    {modo:'harm',a:[0,5,3,4],b:[3,0,5,4],la:'7-4-2-4-7.9.b---7-5-2-5-7.9.c---a-7-5-7-a.c.a-7-b-8-6-8-b---8-6-',lb:'c-a-7.a.c.a.7-5-b-9-7.9.b.9.7-4-c-9-7.9.c-e-c-9-d-b-8.b.d---b-8-',solo:'solo',
      A:{d:{k:'9...9...9...9...',c:'....8.......8...',h2:'7474747474747474',t2:'......4.......4.'},duck:.42,b:['synb','r.r.r.o.r.r.q.a.',1],pad:['coro',1],arp:[['harpa','0.2.4.5.4.2.0.2.',.8]]},
      B:{d:{k:'9...9...9...9.7.',s:'....9.......9..5',c:'....7.......7...',o:'..8...8...8...8.',h2:'6565656565656565'},duck:.5,b:['synb','r.rr.ro.r.rr.qoa',1.05],pad:['coro',1.25],arp:[['harpa','0245424502454245',.7],['sino','4...5...4...7...',.5]],ac:[['metais','9-......8-......',.8]]}}];

  /* ===================== o que o js/60zh chama ===================== */
  /* mesma forma do palco antigo: rhythm(passo), note(nota), fuga(passo) e mais o que as mãos pedem */
  function palcoJogo(c,dest,{rec=()=>{},ouve=()=>true}={}){
    const P=K.palco(c,dest,{vol:.44}),vz=[P.canal('voz0',{v:.42,pan:-.16,rv:.2,ec:.1,g:'voz0'}),P.canal('voz1',{v:.46,pan:.1,rv:.18,ec:.12,g:'voz1'})];let eco=0,acorde=null;
    const ec=s=>{if(Math.abs(s-eco)>.002){eco=s;P.tempo(s)}};
    return{palco:P,
      rhythm(T,tm,k,t,spb){
        rec('rhythm',k,t);if(!ouve())return;
        const s=k%16,bar=Math.floor(k/16),q=secao(tm,bar),B=bloco(T,tm,bar),pr=bloco(T,tm,Math.min(tm.bars-1,bar+1)),S=SEMANA[T.wk.k],sec=S[q],d=spb/4,troca=bar+1===tm.b1||bar+1===tm.b2,entra=bar===inicio(tm,q);
        if(s===0){ec(spb*.75);P.filtro(q==='v'?bar<4?1500+bar*700:5200:q==='c'?14000:17000,t,.25);
          if(entra){P.b('x',t,bar?1:.6);if(bar)P.b('imp',t,.9)}else if(bar%8===4&&q!=='v')P.b('x',t,.6);
          if(troca)P.b('up',t+Math.max(0,spb*4-2),1)}
        /* primeiro compasso: só a base; um tempo de silêncio antes do refrão */
        const sc=bar<2?{...sec,d:{h:sec.d.h||sec.d.z||sec.d.h2||'5.3.5.3.5.3.5.3.',...(sec.d.kj?{kj:sec.d.kj}:{k:'8.......8.......'})}}:sec;
        passo(P,S,sc,{s,t,d,ac:B.ac,prox:pr.ac,raiz:T.root,modo:WMODO[T.wk.k],bar,vira:(bar+1)%8===0&&!troca,corta:troca&&s>=12})},
      /* a voz da nota; dur já em segundos */
      note(T,n,t,dur,mine){if(!ouve())return;const l=n.owner===0?0:1,m=(n.m||T.root)-(l?0:12);
        P.i(l?'vozA':'vozB',t,m,Math.max(.09,dur*.92),(mine?1.12:1)*(n.leve?.5:1),vz[l],n.lane);
        if(n.k==='g')P.i('sino',t,m+12,.5,1,canal(P,'sino'))},
      fundo(n,t){if(!ouve())return;P.i(n.owner?'vibra':'rhodes',t,n.m-(n.owner?0:12),n.d*.9,.42,canal(P,n.owner?'vibra':'rhodes'))},
      cala:(l,on)=>P.cala(l,on),
      /* estalo do acerto, na hora do dedo */
      acerto(j,ouro){if(!ouve())return;const t=c.currentTime;P.b('ok',t,j===0?1:j===1?.7:.45,j===0?1.12:1);if(ouro)P.i('caixinha',t,88,.3,.8,canal(P,'caixinha'))},
      fuga(si,stg,k,t,spb,mode){
        rec('fuga',k,t);if(!ouve())return;
        const F=FASE[si%FASE.length],s=k%16,bar=Math.floor(k/16),d=spb/4,ref=Math.floor(bar/8)%2===1,H=ref?F.b:F.a,sec=ref?F.B:F.A,ac=H[bar%4],raiz=stg.root;acorde={F,ac,raiz};
        if(s===0){ec(spb*.75);P.filtro(mode.ship?6500:ref?17000:bar<4?4200:9000,t,.2);if(bar%8===0)P.b('x',t,.9);if(bar%8===0&&ref)P.b('imp',t,.8);if(bar%16===7)P.b('up',t+Math.max(0,spb*4-2),1)}
        /* Nave: bateria pela metade e o arpejo na frente; velocidade alta: chimbal dobrado */
        const sc=mode.ship?{...sec,d:{k:'9.....6.........',sg:'........8.......',h:'5.3.5.3.5.3.5.3.'},arp:(F.B.arp||[]).concat([['harpa','0.2.4.5.4.2.4.5.',.7]])}:sec;
        passo(P,F,sc,{s,t,d,ac,prox:H[(bar+1)%4],raiz,modo:F.modo,bar,vira:bar%8===7&&!mode.ship,corta:bar%16===7&&s>=12});
        if(mode.fast&&s%2)P.b('h2',t,.6);
        const l=(ref?F.lb:F.la),p=(bar%4)*16+s,g=G.indexOf(l[p]);if(g>=0&&l[p]!=='-')P.i(F.solo,t,raiz+(raiz<57?12:0)+grau(F.modo,g),d*segura(l,p)*.93,bar<4&&!ref?.8:1.05,canal(P,F.solo))},
      /* o pulo da Fuga toca uma nota do acorde da hora, cada vez um degrau acima */
      pulo(n){if(!ouve()||!acorde)return;const A=abre(acorde.F.modo,acorde.raiz,acorde.ac,72);P.i('kalimba',c.currentTime,A[n%A.length]+12*(Math.floor(n/A.length)%2),.25,.55,canal(P,'kalimba'))}}}
  const preparaFuga=(si,raiz)=>{const F=FASE[si%FASE.length],n=[...new Set([...F.la,...F.lb].map(x=>G.indexOf(x)).filter(x=>x>=0))].map(g=>[F.solo,K.base(raiz+(raiz<57?12:0)+grau(F.modo,g)),0]);
    const L=amostras([F.A,F.B],raiz,F.modo,[...new Set([...F.a,...F.b])],n.concat([['b','sg'],['b','h'],['b','h2'],['kalimba',72,0],['kalimba',76,0],['kalimba',80,0],['kalimba',84,0]]));K.limpa(new Set(L.map(a=>a[0])));return K.aquece(L)};

  /* ===================== Ritmo da Ressonância: 3 músicas inteiras ===================== */
  /* gr = divisões por tempo; mel = um compasso por item, a partir do 3º; ac = acorde de cada compasso */
  const rep=(...l)=>l.flat();
  const JZ={A:['1.3.5.8-','7-65.4..','2.4.7.6-','5-..4.2.'],A2:['1.3.5.8-','a-98.6..','7.6.4.2-','0---....'],B:['7.a.9.7-','6.9.8.6-','5.8.7.5-','4.6.8.a-'],C:['.8.5.3.1','4-6.8.7.','9-7.4.2.','5-4-2-..'],D:['8.75.3.5','6.86.4.1','2.47.9.7','8.75.4.2'],E:['1.35.8.a','9.86.4.6','7-.4.2.4','5-..7.9.']};
  const VL={A:['4.4.4.','3-2.1.','2.4.7.','6---4.','5.5.5.','4-3.2.','1-4-1.','0-----'],A2:['7.7.7.','8-7.6.','7.9.b.','a-9.8.','a.a.a.','9-8.7.','8-6-4.','7-----'],B:['9-b-9.','8.6.8.','9-b-d.','a---..','9.7.5.','4.6.9.','7.5.3.','4---6.'],B2:['b-9-6.','8-a-6.','9.8.9.','6---..','7.9.c.','b.9.6.','a.9.8.','8-6-4.']};
  const CL={A:['0.0.4.3.1.0.3---','1.1.5.4.3.1.5---','6.6.3.1.6.5.3---','0...4...7.8.7-4-'],A2:['0.0.7.4.3.4.7---','1.1.8.5.4.5.8---','a.8.6.5.6.8.a---','7..7..7.4.3.1.0-'],B:['b-9-7.b.9.7.4-7-','c-a-8.c.a.8.5-8-','d-a-8.d.a.8.6-8-','b.9.b.9.b.c.b-7-'],B2:['b-9-7.b.9.7.4-7-','c-a-8.c.a.8.5-8-','a.b.c.a.8.a.6.8.','7.7.9.9.b.b.e---'],Q:['7-------4-------','8-------5-------','6-------a-------','7...7...7.7.7.7.']};
  const vA=[0,4,0,4,3,0,4,0],vB=[2,6,2,6,5,2,3,4];
  const RITMO={
    jazz:{modo:'ion',raiz:60,set:1,gr:2,swing:.32,solo:'trompete',centro:60,
      intro:[1,4],mel:rep(JZ.A,JZ.A2,JZ.B,JZ.C,JZ.D,JZ.E,['7-4-2-0-','7-------']),ac:rep([1,4,0,5],[1,4,0,5],[3,2,1,4],[1,4,0,5],[1,4,0,5],[1,4,0,5],[0,0]),
      sec:{a:{d:{r:'8.56845.',kj:'7...5...',w:'..6...7.'},b:['contra','r.t.q.a.',1],ac:[['rhodes','6-.5-...',.9]]},b:{d:{r:'9.57956.',kj:'8.3.6..3',w:'..7...8.',s:'...2..3.'},b:['contra','r.t.q.a.',1.05],ac:[['rhodes','7-.6-.5.',1]]}},ref:[2,4,5]},
    valsa:{modo:'aeo',raiz:57,sens:1,gr:2,swing:0,solo:'caixinha',solo2:'cordas',centro:60,
      intro:[0,4],mel:rep(VL.A,VL.A2,VL.B,VL.B2,VL.A,VL.A2,['7.4.2.','4.6.8.','7.9.b.','8.6.4.','7---4.','7-----']),ac:rep(vA,vA,vB,vB,vA,vA,[0,4,0,4,0,0]),
      sec:{a:{d:{kj:'8.....',w:'..5.5.'},b:['contra','r-....',1],ac:[['pizz','..7.7.',1]],pad:['cordas',.45]},b:{d:{kj:'9.....',w:'..7.7.',p:'..4.4.'},b:['contra','r-....',1.1],ac:[['pizz','..8.8.',1],['harpa','6.....',.7,.03]],pad:['cordas',.95]}},ref:[2,3],form:8},
    colapso:{modo:'phr',raiz:52,gr:4,swing:0,solo:'solo',centro:58,
      intro:[0,1],mel:rep(CL.A,CL.A2,CL.A,CL.B,CL.B2,CL.Q,CL.B,CL.B2,['7.4.2.0.7.4.2.0.','7---------------']),ac:rep([0,1,6,0],[0,1,6,0],[0,1,6,0],[0,1,6,0],[0,1,6,0],[0,1,6,0],[0,1,6,0],[0,1,6,0],[0,0]),
      sec:{a:{d:{k:'9..8..9...8.....',s:'....9.......9...',h2:'7474747474747474'},duck:.34,b:['reese','r.r.r.r.r.r.r.a.',1],pad:['coro',.8],arp:[['chip','0...2...4...2...',.7]]},
        b:{d:{k:'9...9...9...9.6.',s:'....9.......9..5',c:'....7.......7...',o:'..7...7...7...7.',h2:'6565656565656565'},duck:.46,b:['reese','r.rr.rr.r.rr.r.a',1.05],pad:['coro',1.15],arp:[['chip','0245424502454245',.8]],ac:[['metais','8..8..8.........',.8]]},
        q:{d:{k:'8...............',h:'....4.......4...'},b:['reese','r---------------',.8],pad:['coro',1.2],arp:[['sino','0...4...2...5...',.8]]}},ref:[3,4,6,7],calma:[5]}};
  /* ===================== atraso do som ===================== */
  /* um só valor por aparelho, medido por quem joga (a chave é a que o Ritmo já usava, em ms); sem medida, vale o que o navegador informa */
  const CHAVE='tulpa_ritmo_cal';
  const atraso={
    medido(){try{const v=localStorage.getItem(CHAVE);return v==null||!isFinite(+v)?null:Math.max(-250,Math.min(400,Math.round(+v)))}catch(e){return null}},
    ms(c){const m=atraso.medido();return m!=null?m:Math.round(1000*Math.max(0,Math.min(.35,Number(c?.outputLatency)||Number(c?.baseLatency)||0)))},
    guarda(v){try{localStorage.setItem(CHAVE,String(Math.round(v)))}catch(e){}},
    /* batida a cada 0,6 s no relógio do áudio; dez toques, os dois primeiros não contam */
    medir(c,dest){
      const P=K.palco(c,dest,{vol:.9,sala:0}),t0=c.currentTime+.7;let n=0;const h=[];
      return{h,quer:8,vezes:()=>Math.max(0,h.length-2),fase:()=>((c.currentTime-t0)/.6%1+1)%1,
        passo(){while(t0+n*.6<c.currentTime+.15){const t=t0+n*.6;if(t>c.currentTime-.02){P.b('ok',t,2.4,n%4?.9:1.2);P.b('b',t,1.5)}n++}},
        toque(){const d=c.currentTime-t0;if(d<-.1||h.length>=10)return false;const q=((d+.2)%.6+.6)%.6-.2;h.push(q*1000);return h.length>=10},
        fim(){P.fim(.1);const o=h.slice(2).sort((a,b)=>a-b);if(!o.length)return null;const m=(o[Math.floor((o.length-1)/2)]+o[Math.floor(o.length/2)])/2,esp=o[Math.floor(o.length*.8)]-o[Math.floor(o.length*.2)];return{ms:Math.round(m),firme:esp<90}}}},
    tela(x,W,H,M,GX,toque){
      x.fillStyle='rgba(10,7,16,.94)';x.fillRect(0,0,W,H);const n=Math.min(8,M.vezes()),k=M.fase(),red=GX.reduced(),yy=H*.54;
      GX.hud.text(x,'Ajuste do atraso',W/2,H*.2,{size:26,min:18,al:'center',stroke:0});
      GX.linhas(x,`${toque?'Toque na tela':'Aperte qualquer tecla do jogo'} junto com a batida que você OUVE. Não olhe para a tela: siga o som.`.replace('OUVE','ouve'),W/2,H*.27,Math.min(420,W-48),{size:16,min:13,al:'center',col:'#e6dcf0',max:4});
      x.fillStyle='#ffd36b';x.beginPath();x.arc(W/2,yy,red?34:34+16*Math.max(0,1-k*3),0,7);x.fill();GX.hud.text(x,`${n} de 8`,W/2,yy+1,{size:18,min:14,al:'center',col:'#1b1424',stroke:0});
      const w=Math.min(300,W-80);x.strokeStyle='rgba(244,234,214,.35)';x.lineWidth=2;x.beginPath();x.moveTo(W/2-w/2,yy+76);x.lineTo(W/2+w/2,yy+76);x.stroke();x.fillStyle='#8cc4ff';for(let i=2;i<M.h.length;i++)x.fillRect(W/2-w/2+w*(M.h[i]+200)/600-2,yy+64,4,24);
      GX.hud.text(x,toque?'':'Esc cancela',W/2,H*.84,{size:15,min:13,al:'center',col:'#cbbfd6',w:500,stroke:0})}};
  Object.assign(K,{atraso,rhythm:{grafico,prepara:preparaRhythm,faixa:FAIXA,bloco},fuga:{prepara:preparaFuga,fase:FASE},palcoJogo,passo,canal,frase,grau,abre,amostras,ritmo:RITMO});
})();
