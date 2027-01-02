/* ===================================================================
   TULPA · ETAPA 20 — 🐱 VISITAR O PERSEUS
   ------------------------------------------------------------------
   - Camada de "game feel" para todos os mini-games (C.fx):
       burst(x,y,o) partículas · float(x,y,txt,o) números de combo ·
       shake(força,duração) tremor de tela · flash(cor) clarão.
   - Perseus de estimação (estilo Pou / Talking Tom), um por jogador,
     salvo na ficha (d.perseus) e no aparelho:
       barras 🍖 Fome · 🧼 Higiene · 🧶 Diversão · 💤 Energia (0–100),
       comida da cozinha, banho com sabonete/esponja/chuveiro, carinho
       com ronronar, abajur para cochilar, falas da lore e expressões.
   - Óbolos (moedas): mini-games, cuidados e conquistas pagam.
   - 🛍 Loja de Visual: pelagens, chapéus/acessórios e cenários.
     A pelagem e o chapéu aparecem no gato do jogador nos mini-games.
   - Abas 🏆 Conquistas (cards com progresso e recompensa) e
     📊 Ranking da Mesa, dentro da tela do Perseus.
   =================================================================== */

/* ===================== game feel (todos os jogos) ===================== */
const FX20={p:[],f:[],sh:0,shT:0,shD:1,fl:null};
T3.fx20=FX20;
const fx20={
  burst(x,y,{n=14,col='#ffd36b',sp=170,life=.6,size=3,grav=260,kind='dot',spread=Math.PI*2,ang=0}={}){
    const cols=Array.isArray(col)?col:[col];
    for(let i=0;i<n&&FX20.p.length<420;i++){const a=ang+(Math.random()-.5)*spread,v=sp*(.35+Math.random()*.75);
      FX20.p.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:life*(.6+Math.random()*.6),s:size*(.6+Math.random()*.8),col:cols[i%cols.length],g:grav,k:kind,r:Math.random()*6})}
  },
  float(x,y,txt,{col='#fff',size=22,life=.9,rise=60}={}){if(FX20.f.length<40)FX20.f.push({x,y,txt:String(txt),col,size,life,t:0,rise})},
  shake(m=6,d=.25){if(m>FX20.sh){FX20.sh=m;FX20.shD=d}FX20.shT=Math.max(FX20.shT,d)},
  flash(col='#fff',a=.35){FX20.fl={col,a,t:0}},
  reset(){FX20.p=[];FX20.f=[];FX20.sh=0;FX20.shT=0;FX20.fl=null}
};
T3.fxApi=fx20;
function fxStep20(dt){
  FX20.p.forEach(p=>{p.t+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*1.2;p.r+=dt*5});
  FX20.p=FX20.p.filter(p=>p.t<p.life);
  FX20.f.forEach(f=>f.t+=dt);FX20.f=FX20.f.filter(f=>f.t<f.life);
  if(FX20.shT>0){FX20.shT=Math.max(0,FX20.shT-dt);if(!FX20.shT)FX20.sh=0}
  if(FX20.fl){FX20.fl.t+=dt;if(FX20.fl.t>.3)FX20.fl=null}
}
function fxOff20(){if(!FX20.shT||!FX20.sh)return[0,0];const k=FX20.sh*(FX20.shT/Math.max(.01,FX20.shD));return[(Math.random()*2-1)*k,(Math.random()*2-1)*k]}
function star20(x,cx,cy,r,rot){x.beginPath();for(let i=0;i<8;i++){const a=rot+i*Math.PI/4,rr=i%2?r*.42:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath();x.fill()}
function heart20(x,cx,cy,r){x.beginPath();x.moveTo(cx,cy+r*.9);x.bezierCurveTo(cx-r*1.5,cy-r*.1,cx-r*.7,cy-r*1.3,cx,cy-r*.4);x.bezierCurveTo(cx+r*.7,cy-r*1.3,cx+r*1.5,cy-r*.1,cx,cy+r*.9);x.fill()}
function fxDraw20(x,W,H){
  FX20.p.forEach(p=>{const a=1-p.t/p.life;x.globalAlpha=Math.max(0,a);x.fillStyle=p.col;
    if(p.k==='star')star20(x,p.x,p.y,p.s*1.8,p.r);
    else if(p.k==='heart')heart20(x,p.x,p.y,p.s*1.6);
    else if(p.k==='ring'){x.strokeStyle=p.col;x.lineWidth=1.5;x.beginPath();x.arc(p.x,p.y,p.s*(1+p.t*6),0,7);x.stroke()}
    else if(p.k==='bubble'){x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.4;x.fillStyle='rgba(190,230,255,.25)';x.beginPath();x.arc(p.x,p.y,p.s*2.2,0,7);x.fill();x.stroke()}
    else{x.beginPath();x.arc(p.x,p.y,p.s,0,7);x.fill()}});
  x.globalAlpha=1;
  FX20.f.forEach(f=>{const k=f.t/f.life,a=k<.7?1:1-(k-.7)/.3,sc=k<.12?.6+k/.12*.5:1.1-Math.min(.1,(k-.12));
    x.save();x.globalAlpha=Math.max(0,a);x.translate(f.x,f.y-f.rise*k);x.scale(sc,sc);x.font=`900 ${f.size}px "IBM Plex Sans",system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';
    x.lineWidth=Math.max(3,f.size/5);x.strokeStyle='rgba(0,0,0,.7)';x.strokeText(f.txt,0,0);x.fillStyle=f.col;x.fillText(f.txt,0,0);x.restore()});
  if(FX20.fl){x.globalAlpha=FX20.fl.a*(1-FX20.fl.t/.3);x.fillStyle=FX20.fl.col;x.fillRect(-20,-20,W+40,H+40);x.globalAlpha=1}
}
/* o laço dos jogos ganha tremor, partículas e clarão por cima de qualquer jogo */
mgLoop=function(now){
  MG.raf=requestAnimationFrame(mgLoop);
  const dt=Math.min(.05,Math.max(0,(now-MG.last)/1000));MG.last=now;
  const g=MG.g,x=MG.x;if(!g||!x)return;
  MG.drawn={};
  if(MG.thawAt&&Date.now()>=MG.thawAt)mgUnhold();
  try{
    if(!MG.over&&!MG.thawAt)g.step(dt);fxStep20(dt);
    const [ox,oy]=fxOff20();x.setTransform(MG.sc,0,0,MG.sc,ox*MG.sc,oy*MG.sc);
    if(ox||oy){x.fillStyle='#000';x.fillRect(-30,-30,MG.W+60,MG.H+60)}
    g.draw(x);fxDraw20(x,MG.W,MG.H);x.setTransform(MG.sc,0,0,MG.sc,0,0);mgOverlay(x);
  }catch(e){console.warn('[T20] jogo',e)}
};
{const _msl20=mgStartLocal;mgStartLocal=function(room){fx20.reset();const out=_msl20.apply(this,arguments);if(MG.C){MG.C.fx=fx20;MG.C.pet=()=>PET}return out}}
/* sons extras */
S5.meow=t=>{o5('sawtooth',620,t,.12,{to:880,gain:.025,wet:.25});o5('sine',880,t+.12,.28,{to:520,gain:.05,wet:.3})};
S5.purr=t=>{for(let i=0;i<6;i++)n5(t+i*.085,.07,{freq:180,type:'lowpass',gain:.16,wet:.05})};
S5.chomp=t=>{n5(t,.06,{freq:700,type:'bandpass',q:2,gain:.18});n5(t+.11,.06,{freq:560,type:'bandpass',q:2,gain:.16})};
S5.bubble=t=>o5('sine',520+Math.random()*300,t,.09,{to:1300,gain:.035,wet:.2});
S5.splash=t=>n5(t,.35,{freq:4200,type:'highpass',gain:.08,wet:.3});
S5.lamp=t=>{n5(t,.03,{freq:3000,gain:.12});o5('square',1600,t,.02,{gain:.015,wet:0})};
S5.coin20=t=>{o5('triangle',1175,t,.07,{gain:.05});o5('triangle',1568,t+.07,.12,{gain:.05});o5('sine',2349,t+.14,.18,{gain:.025,wet:.4})};
S5.buy20=t=>[784,988,1175,1568].forEach((f,i)=>o5('triangle',f,t+i*.06,.18,{gain:.05,wet:.4}));
S5.yawn=t=>o5('sine',420,t,.7,{to:180,gain:.05,wet:.4});
for(let i=0;i<8;i++)S5['bb'+i]=t=>{const f=330*Math.pow(2,i/5);o5('triangle',f,t,.12,{gain:.06,wet:.3});o5('sine',f*2,t+.04,.2,{gain:.03,wet:.5});if(i>2)n5(t,.18,{freq:1800+i*300,gain:.05,wet:.4})};

/* ===================== catálogo da Loja de Visual ===================== */
const SHOP20={
  sk:{t:'Pelagens',items:{
    orig:{n:'Perseus Original',ico:'🐱',p:0,d:'O azul de sempre, sem gravata.'},
    cosmico:{n:'Perseus Cósmico',ico:'🌌',p:120,d:'Pelagem de nebulosa com estrelas presas no pelo.'},
    esqueleto:{n:'Perseus Esqueleto (Supremacia)',ico:'💀',p:160,d:'Pelo escuro e ossos à mostra. Ele jura que é só estilo.'},
    fantasma:{n:'Perseus Fantasma',ico:'👻',p:140,d:'Translúcido, frio e brilhante. Atravessa o Véu.'},
    dourado:{n:'Perseus Dourado',ico:'✨',p:260,d:'Ouro de verdade. Ou Ilusão bem feita.'},
    ciber:{n:'Perseus Cibernético',ico:'🤖',p:190,d:'Circuitos no pelo e visor vermelho.'},
  }},
  ht:{t:'Chapéus',items:{
    detetive:{n:'Chapéu de Detetive',ico:'🕵',p:60,d:'Para investigar cenas e potes de ração.'},
    coroa:{n:'Coroa do Mestre',ico:'👑',p:220,d:'Quem usa decide quando acaba o Intervalo. Ou não.'},
    capuz:{n:'Capuz Ocultista',ico:'🧙',p:95,d:'Roxo, pontudo e cheio de segredos.'},
  }},
  ac:{t:'Acessórios',items:{
    oculos:{n:'Óculos Escuros',ico:'🕶',p:45,d:'Contra o brilho da Verdade.'},
    gravata:{n:'Gravata Borboleta',ico:'🎀',p:55,d:'Um toque de gala no pescoço.'},
  }},
  bg:{t:'Cenários',items:{
    quarto:{n:'Quarto do Perseus',ico:'🛏',p:0,d:'Almofada, janela com lua e o abajur.'},
    biblioteca:{n:'Biblioteca Antiga',ico:'📚',p:85,d:'Estantes até o teto e uma vela que nunca apaga.'},
    laboratorio:{n:'Laboratório',ico:'🧪',p:85,d:'Frascos borbulhando Essência.'},
    astral:{n:'Plano Astral',ico:'🌠',p:150,d:'Uma ilha flutuando entre as estrelas.'},
  }},
};
T3.shop20=SHOP20;
const FOOD20={
  racao:{n:'Ração Astral',ico:'🥣',p:0,cd:90,f:22,d:0,e:0,h:0,dsc:'Tigela grátis a cada 1 min 30 s.'},
  peixe:{n:'Peixe Etéreo',ico:'🐟',p:8,f:45,d:6,e:0,h:0,dsc:'+45 Fome · +6 Diversão'},
  cafe:{n:'Café de Investigador',ico:'☕',p:6,f:10,d:0,e:32,h:0,dsc:'+10 Fome · +32 Energia'},
  bolo:{n:'Bolo de Essência',ico:'🍰',p:10,f:24,d:24,e:0,h:-6,dsc:'+24 Fome · +24 Diversão · suja um pouco'},
  leite:{n:'Leite da Lua',ico:'🥛',p:5,f:18,d:0,e:10,h:0,dsc:'+18 Fome · +10 Energia'},
};

/* ===================== estado do Perseus ===================== */
const PETK20=()=>'tulpa_pet_'+(uid3()||'anon');
const PET0=()=>({v:1,rev:0,coins:60,bars:{f:80,h:80,d:80,e:80},at:Date.now(),own:{sk:{orig:1},ht:{},ac:{},bg:{quarto:1}},eq:{sk:'orig',ht:'',ac:'',bg:'quarto'},xp:0,ap:0,best:{},st:{baths:0,feeds:0,pet:0,sleeps:0,buys:0,earned:0,games:0},cd:{},paid:{}});
let PET=null;
const PS20={saveAt:0,timer:0,mode:'',tool:'soap',sleep:false,raf:0,last:0,tab:'room',bubbles:[],soaped:0,rinsed:0,mood:'',say:null,sayNext:0,tap:0,bounce:0,purrAt:0,petDist:0,mouth:0,flying:null,drag:null,pp:null,hover:false,achF:'all',achV:'vitrine',achSel:null,rkSort:'total'};
T3.pet=()=>PET;T3.petState=PS20;
function petFix20(p){
  const b=PET0();p={...b,...(p||{})};
  p.bars={...b.bars,...(p.bars||{})};p.own={sk:{orig:1,...(p.own?.sk||{})},ht:{...(p.own?.ht||{})},ac:{...(p.own?.ac||{})},bg:{quarto:1,...(p.own?.bg||{})}};
  p.eq={...b.eq,...(p.eq||{})};p.st={...b.st,...(p.st||{})};p.best={...(p.best||{})};p.cd={...(p.cd||{})};p.paid={...(p.paid||{})};
  ['f','h','d','e'].forEach(k=>p.bars[k]=clamp12(Number(p.bars[k])||0,0,100));
  p.coins=Math.max(0,Math.floor(Number(p.coins)||0));return p;
}
function petLoad20(){
  let loc=null;try{loc=JSON.parse(localStorage.getItem(PETK20())||'null')}catch(e){}
  const ch=myArcChar(),cl=ch&&d14(ch).perseus;
  const pick=(cl&&(!loc||(Number(cl.rev)||0)>=(Number(loc.rev)||0)))?cl:loc;
  if(!PET||PET.__k!==PETK20()||(pick&&(Number(pick.rev)||0)>(Number(PET.rev)||0))){PET=petFix20(pick);PET.__k=PETK20()}
  petDecay20();return PET;
}
function petPlain20(){const o=JSON.parse(JSON.stringify(PET));delete o.__k;return o}
/* ---------- mesma conta em duas abas ----------
   O que outra aba gravou entra NO MESMO objeto (PET e PET.x30 não trocam de
   referência), para recompensa diária, venda e troca nunca valerem duas vezes. */
function petAdopt20(o){
  if(!PET||!o||typeof o!=='object')return false;
  const x=PET.x30&&typeof PET.x30==='object'?PET.x30:null,next=petFix20(o),nx=next.x30;
  Object.keys(PET).forEach(k=>{if(k!=='__k'&&!(k in next))delete PET[k]});
  Object.assign(PET,next);
  if(x&&nx&&typeof nx==='object'){Object.keys(x).forEach(k=>{if(!(k in nx))delete x[k]});Object.assign(x,nx);PET.x30=x}
  return true;
}
function petSync20(force){
  if(!PET||PET.__k!==PETK20())return false;
  let o=null;try{o=JSON.parse(localStorage.getItem(PETK20())||'null')}catch(e){}
  if(!o)return false;
  const a=Number(o.rev)||0,b=Number(PET.rev)||0;
  return a>b||(force&&a===b)?petAdopt20(o):false;
}
/* ler, mudar e gravar de uma vez só (fila entre abas). fn devolve false para não gravar. */
function petTx20(fn){
  const run=()=>{petLoad20();petSync20(true);const r=fn(PET);if(r!==false){petSave20(true);try{petHeader20()}catch(e){}}return r};
  try{if(navigator.locks?.request)return navigator.locks.request('tulpa-pet:'+uid3(),async()=>run())}catch(e){}
  return Promise.resolve().then(run);
}
window.addEventListener('storage',e=>{try{if(PET&&e.key===PET.__k){petSync20(false);petHeader20()}}catch(x){}});
function petSave20(now){
  if(!PET)return;PET.rev=(Number(PET.rev)||0)+1;
  try{localStorage.setItem(PETK20(),JSON.stringify(petPlain20()))}catch(e){}
  clearTimeout(PS20.timer);
  const go=()=>{PS20.saveAt=Date.now();const ch=myArcChar();if(ch&&(ch._sheetAvailable||ch.id===activeCharacterId))try{const o=petPlain20();mutateChar(ch,d=>{d.perseus=o})}catch(e){console.warn('[T20] salvar Perseus',e)}};
  if(now||Date.now()-PS20.saveAt>4000)go();else PS20.timer=setTimeout(go,2500);
}
/* as barras caem com o tempo, mesmo com o app fechado (por hora) */
const DECAY20={f:7,h:4,d:5,e:3.5};
function petDecay20(){
  const now=Date.now(),hrs=Math.max(0,(now-(Number(PET.at)||now))/36e5);PET.at=now;if(!hrs)return;
  Object.entries(DECAY20).forEach(([k,v])=>{if(k==='e'&&PS20.sleep)return;PET.bars[k]=clamp12(PET.bars[k]-v*hrs,0,100)});
}
const petLvl20=p=>1+Math.floor(Math.sqrt((Number(p?.xp)||0)/40));
const petAvg20=p=>p?Math.round((p.bars.f+p.bars.h+p.bars.d+p.bars.e)/4):0;
function petGain20(k,v){if(!PET)return 0;const o=PET.bars[k];PET.bars[k]=clamp12(o+v,0,100);return PET.bars[k]-o}
/* Óbolos */
function petEarn20(n,why,{x,y}={}){
  petLoad20();n=Math.max(0,Math.round(n));if(!n)return 0;PET.coins+=n;PET.st.earned=(PET.st.earned||0)+n;fx5('coin20');
  if(MG.open&&MG.view==='pet'&&x!=null)fx20.float(x,y,'+'+n+' 🪙',{col:'#ffd36b',size:20});
  else if(why)toast(`🪙 +${n} Óbolos · ${why}`);
  if(PET.coins>=500)try{achieve('rico')}catch(e){}
  petHeader20();petSave20();return n;
}
function petCd20(k,sec){const now=Date.now(),t=Number(PET.cd[k])||0;if(now<t)return false;PET.cd[k]=now+sec*1000;return true}
T3.petEarn=(n,why)=>petEarn20(n,why);

/* ===================== pelagens e chapéus (também nos mini-games) ===================== */
const SKC20={};
/* EYE20, MOUTH20 e HEAD20 estão no "espaço do rosto". SPRUV20 leva desse espaço para o sprite
   (0 a 1). Quem desenha acessório OU expressão tem de passar por ele: sem isso a boca ia para a testa. */
const EYE20=[[.277,.328],[.603,.316]],MOUTH20=[.44,.346],HEAD20=[.446,.07];
const SPRUV20=(u,v)=>[.02+u*.92,.17+(v-.03)*.856];
/* pelagens, chapéus e acessórios acrescentados por outras camadas (js/60zk) */
const SKX20={},HTX20={},ACX20={};
/* traço preto de uma arte do gato (contorno e patas), para a roupa não apagá-lo; light = halo claro */
const INK20=new WeakMap();
function ink20(img,light){
  let m=INK20.get(img);if(!m)INK20.set(img,m={});const k=light?'l':'d';if(m[k])return m[k];
  const c=document.createElement('canvas');c.width=img.naturalWidth||img.width||200;c.height=img.naturalHeight||img.height||200;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);
  const im=x.getImageData(0,0,c.width,c.height),d=im.data;
  for(let i=0;i<d.length;i+=4){const on=d[i+3]>60&&d[i]+d[i+1]+d[i+2]<180;if(!on)d[i+3]=0;else{d[i]=d[i+1]=d[i+2]=light?235:8}}
  x.putImageData(im,0,0);return m[k]=c;
}
/* o "kit" que toda pintura de pelagem, chapéu e acessório recebe. A mesma pintura serve ao sprite
   antigo (quarto e jogos) e às poses da Vila (js/60zs): muda só a arte, o mapa P e os olhos. */
function kit20(b,o){
  const K={b,view:'f',eyes:EYE20,...o};
  K.tint=(col,op='color')=>{b.globalCompositeOperation=op;b.fillStyle=col;b.fillRect(0,0,128,128);b.globalCompositeOperation='destination-in';b.drawImage(K.art,K.ox,K.oy,K.aw,K.ah);b.globalCompositeOperation='source-over'};
  K.atop=f=>{b.save();b.globalCompositeOperation='source-atop';f();b.restore()};
  /* pelo novo com o volume e os fios da arte; roupa com as sombras do corpo (js/33b) */
  K.ramp=cols=>K.atop(()=>b.drawImage(ramp20(K.art,cols),K.ox,K.oy,K.aw,K.ah));
  K.cloth=fn=>cloth20(K,fn);
  return K;
}
/* ---------- pelagens, chapéus e acessórios originais ---------- */
SKX20.cosmico={fur(K){const{b,P,sz,rnd}=K;K.ramp(['#170d4a','#3c249a','#7450d4','#b98cff','#f2e2ff']);K.atop(()=>{
  [[.3,.6,.55,'rgba(255,80,190,.6)'],[.75,.35,.4,'rgba(70,190,255,.5)'],[.62,.85,.35,'rgba(255,170,90,.35)']].forEach(([u,v,r,c])=>{const[a,d]=P(u,v),g=b.createRadialGradient(a,d,1,a,d,sz*r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=g;b.fillRect(0,0,128,128)});
  for(let i=0;i<60;i++){const r=rnd()<.1?1.3:rnd()<.4?.75:.45;b.globalAlpha=.5+rnd()*.5;b.fillStyle=rnd()<.2?'#ffe6a8':'#fff';b.beginPath();b.arc(K.ox+rnd()*K.aw,K.oy+rnd()*K.ah,r,0,7);b.fill()}b.globalAlpha=1;
  b.fillStyle='#fff';for(let i=0;i<4;i++)star20(b,K.ox+(.15+rnd()*.7)*K.aw,K.oy+(.5+rnd()*.42)*K.ah,2.2+rnd()*1.6,0)});b.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah)}};
SKX20.esqueleto={fur(K){const{b,P,sz}=K;K.ramp(['#0c0b13','#1a1926','#2b2a3c','#454563','#8f93bd']);K.atop(()=>{b.lineCap='round';
  const osso=(pts,w)=>{[['#07060c',w+2.2,0],['#cfc8b4',w,0],['#fffdf2',w*.42,-.6]].forEach(([c,l,dy])=>{b.strokeStyle=c;b.lineWidth=l;b.beginPath();b.moveTo(...P(pts[0][0],pts[0][1]));b.quadraticCurveTo(P(...pts[1])[0],P(...pts[1])[1]+dy,P(...pts[2])[0],P(...pts[2])[1]+dy);b.stroke()})};
  [[.54,.62],[.63,.6],[.72,.57]].forEach(([y,w],i)=>{osso([[.21+i*.02,y+.02],[.3,y-.045],[.4,y]],2.6);osso([[.51,y],[.61,y-.045],[w+.07-i*.02,y+.02]],2.6)});
  for(let v=.53;v<.8;v+=.06){b.fillStyle='#07060c';b.beginPath();b.arc(...P(.455,v),sz*.03,0,7);b.fill();b.fillStyle='#e9e3d0';b.beginPath();b.arc(...P(.455,v),sz*.021,0,7);b.fill()}
  osso([[.1,.38],[.15,.42],[.2,.47]],2.2);osso([[.82,.38],[.77,.42],[.72,.47]],2.2);
  K.eyes.forEach(([u,v])=>{b.fillStyle='#040308';b.beginPath();b.ellipse(...P(u,v),sz*.056,sz*.05,0,0,7);b.fill();b.strokeStyle='#d8d2c0';b.lineWidth=1.2;b.stroke();b.fillStyle='#ff3b3b';b.beginPath();b.arc(...P(u,v),sz*.017,0,7);b.fill();b.fillStyle='#ffd0c8';b.beginPath();b.arc(...P(u-.006,v-.006),sz*.006,0,7);b.fill()})})}};
SKX20.fantasma={glow:'#8fe8ff',alpha:.72,fur(K){const{b}=K;K.ramp(['#2f7fae','#6fc0e0','#b4eaf8','#ddfaff','#ffffff']);K.atop(()=>{const g=b.createLinearGradient(0,K.oy+K.ah*.58,0,K.oy+K.ah);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(120,220,255,.75)');b.fillStyle=g;b.fillRect(0,0,128,128);
  b.strokeStyle='rgba(255,255,255,.55)';b.lineCap='round';for(let i=0;i<4;i++){const px=K.ox+K.aw*(.2+i*.2),py=K.oy+K.ah*.96;b.lineWidth=2.6-i*.3;b.beginPath();b.moveTo(px,py);b.bezierCurveTo(px-7,py-9,px+8,py-16,px-1,py-27-i*3);b.stroke()}})}};
SKX20.dourado={fur(K){const{b,rnd}=K;K.ramp(['#5c2f02','#9a5a05','#dc9a12','#ffd541','#fff4bd']);K.atop(()=>{
  [[.3,.5],[.58,.22],[.86,.3]].forEach(([p,a])=>{const g=b.createLinearGradient(K.ox,K.oy,K.ox+K.aw,K.oy+K.ah*.7);g.addColorStop(p-.09,'rgba(255,255,255,0)');g.addColorStop(p,'rgba(255,252,225,'+a+')');g.addColorStop(p+.09,'rgba(255,255,255,0)');b.fillStyle=g;b.fillRect(0,0,128,128)});
  b.fillStyle='#fffbe0';for(let i=0;i<5;i++)star20(b,K.ox+(.15+rnd()*.7)*K.aw,K.oy+(.15+rnd()*.7)*K.ah,2+rnd()*2.4,0)});b.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah)}};
SKX20.ciber={fur(K){const{b,rnd}=K;K.ramp(['#052d34','#0c5f66','#17a9a2','#5fe8d4','#dcfff8']);K.atop(()=>{b.lineWidth=1;
  /* placas do chassi e trilhas do circuito */
  [.53,.74].forEach(v=>{const y=K.oy+v*K.ah;b.strokeStyle='rgba(0,28,34,.6)';b.beginPath();b.moveTo(K.ox,y);b.quadraticCurveTo(K.ox+K.aw*.45,y+7,K.ox+K.aw,y-2);b.stroke();b.strokeStyle='rgba(220,255,250,.45)';b.beginPath();b.moveTo(K.ox,y+1.3);b.quadraticCurveTo(K.ox+K.aw*.45,y+8.3,K.ox+K.aw,y-.7);b.stroke()});
  for(let i=0;i<9;i++){let x0=K.ox+rnd()*K.aw,y0=K.oy+(.45+rnd()*.5)*K.ah;b.strokeStyle='rgba(0,34,40,.7)';b.lineWidth=1.2;b.beginPath();b.moveTo(x0,y0);for(let j=0;j<3;j++){if(j%2)x0+=(rnd()-.5)*22;else y0+=(rnd()-.5)*18;b.lineTo(x0,y0)}b.stroke();b.fillStyle='rgba(124,255,243,.4)';b.beginPath();b.arc(x0,y0,2.6,0,7);b.fill();b.fillStyle='#d8fffb';b.beginPath();b.arc(x0,y0,1.1,0,7);b.fill()}});b.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah)},
  wear(x,K){const{P,sz}=K,[ax,ay]=P(.18,.28),[bx]=P(.7,.28),h=sz*.07,box=(m,f)=>{x.fillStyle=f;x.beginPath();x.roundRect?x.roundRect(ax-m,ay-m,bx-ax+m*2,h+m*2,(h+m*2)/2):x.rect(ax-m,ay-m,bx-ax+m*2,h+m*2);x.fill()};
    box(2,'#0d1a22');x.save();x.shadowColor='#ff2a3a';x.shadowBlur=9;box(0,grad20(x,0,ay,0,ay+h,['#ff8a8f','#ff2338','#8a0616']));x.restore();x.fillStyle='rgba(255,255,255,.7)';x.fillRect(ax+(bx-ax)*.12,ay+h*.18,(bx-ax)*.22,h*.18)}};
ACX20.gravata=(x,K)=>{const{P,sz}=K,[cx,cy]=P(.45,.455),r=sz*.085;x.lineWidth=1.4;x.strokeStyle='#3d070f';
  [-1,1].forEach(s=>{x.fillStyle=grad20(x,cx,cy,cx+s*r*1.5,cy,['#8d0f20','#f0394f','#b3162b']);x.beginPath();x.moveTo(cx,cy-r*.3);x.bezierCurveTo(cx+s*r*.7,cy-r*.6,cx+s*r*1.1,cy-r*1.1,cx+s*r*1.5,cy-r*.8);x.quadraticCurveTo(cx+s*r*1.75,cy,cx+s*r*1.5,cy+r*.8);x.bezierCurveTo(cx+s*r*1.1,cy+r*1.1,cx+s*r*.7,cy+r*.6,cx,cy+r*.3);x.closePath();x.fill();x.stroke();
    x.strokeStyle='rgba(60,0,10,.55)';x.beginPath();x.moveTo(cx+s*r*.4,cy-r*.05);x.quadraticCurveTo(cx+s*r*.9,cy-r*.3,cx+s*r*1.25,cy-r*.45);x.moveTo(cx+s*r*.4,cy+r*.1);x.quadraticCurveTo(cx+s*r*.9,cy+r*.35,cx+s*r*1.25,cy+r*.45);x.stroke();x.strokeStyle='#3d070f'});
  x.fillStyle=grad20(x,cx,cy-r*.5,cx,cy+r*.5,['#ff6b7c','#a01127']);x.beginPath();x.roundRect?x.roundRect(cx-r*.38,cy-r*.46,r*.76,r*.92,r*.3):x.arc(cx,cy,r*.42,0,7);x.fill();x.stroke()};
ACX20.oculos=(x,K)=>{const{P,sz}=K,E=K.eyes,w=sz*.185,h=sz*.115;x.lineJoin='round';
  const[l]=P(E[0][0]+.08,E[0][1]),[r]=P(E[1][0]-.08,E[1][1]),[,yy]=P((E[0][0]+E[1][0])/2,(E[0][1]+E[1][1])/2-.025);
  x.strokeStyle='#d8b45a';x.lineWidth=1.8;x.beginPath();x.moveTo(l,yy);x.quadraticCurveTo((l+r)/2,yy-sz*.03,r,yy);x.stroke();
  E.forEach(([u,v],i)=>{const[cx,cy]=P(u,v),s=i?1:-1;x.beginPath();x.moveTo(cx+s*w*.45,cy-h*.25);x.lineTo(cx+s*w*.75,cy-h*.5);x.strokeStyle='#d8b45a';x.lineWidth=1.6;x.stroke();
    x.beginPath();x.moveTo(cx-w/2,cy-h*.42);x.quadraticCurveTo(cx,cy-h*.62,cx+w/2,cy-h*.42);x.quadraticCurveTo(cx+w*.48,cy+h*.62,cx,cy+h*.55);x.quadraticCurveTo(cx-w*.48,cy+h*.62,cx-w/2,cy-h*.42);x.closePath();
    x.fillStyle=grad20(x,cx-w/2,cy-h/2,cx+w/2,cy+h/2,['#46506e','#0b0c16','#241636']);x.fill();x.strokeStyle='#d8b45a';x.lineWidth=1.5;x.stroke();
    x.strokeStyle='rgba(190,220,255,.8)';x.lineWidth=1.5;x.beginPath();x.moveTo(cx-w*.3,cy+h*.05);x.lineTo(cx-w*.08,cy-h*.3);x.moveTo(cx-w*.12,cy+h*.12);x.lineTo(cx-w*.02,cy-h*.04);x.stroke()})};
HTX20.detetive=(x,K)=>{const{P,sz}=K,[cx,cy]=P(HEAD20[0],HEAD20[1]+.06);x.lineWidth=1.8;x.strokeStyle='#2a1a0b';
  const copa=()=>{x.beginPath();x.moveTo(cx-sz*.19,cy-sz*.01);x.bezierCurveTo(cx-sz*.2,cy-sz*.17,cx-sz*.08,cy-sz*.18,cx,cy-sz*.135);x.bezierCurveTo(cx+sz*.08,cy-sz*.18,cx+sz*.2,cy-sz*.17,cx+sz*.19,cy-sz*.01);x.closePath()};
  x.fillStyle=grad20(x,0,cy-sz*.03,0,cy+sz*.07,['#8c6a40','#4d3519']);x.beginPath();x.ellipse(cx,cy+sz*.005,sz*.31,sz*.062,-.04,0,7);x.fill();x.stroke();
  copa();x.fillStyle=grad20(x,cx-sz*.16,cy-sz*.17,cx+sz*.18,cy,['#b8915c','#7d5c34','#543a1e']);x.fill();
  x.save();copa();x.clip();x.strokeStyle='rgba(50,30,10,.35)';x.lineWidth=.8;for(let i=-6;i<=6;i++){x.beginPath();x.moveTo(cx+i*sz*.04,cy-sz*.2);x.lineTo(cx+i*sz*.04+sz*.07,cy);x.stroke();x.beginPath();x.moveTo(cx+i*sz*.04,cy-sz*.2);x.lineTo(cx+i*sz*.04-sz*.07,cy);x.stroke()}
  x.fillStyle=grad20(x,cx-sz*.2,0,cx+sz*.2,0,['#241407','#4a3016','#241407']);x.fillRect(cx-sz*.21,cy-sz*.056,sz*.42,sz*.042);x.restore();copa();x.stroke();
  x.fillStyle='#d8b45a';x.beginPath();x.arc(cx+sz*.115,cy-sz*.035,sz*.019,0,7);x.fill();x.stroke()};
HTX20.coroa=(x,K)=>{const{P,sz}=K,[cx,cy]=P(HEAD20[0],HEAD20[1]+.05),w=sz*.38,h=sz*.18;x.lineWidth=1.6;x.strokeStyle='#5c3a00';
  x.fillStyle=grad20(x,cx-w/2,cy-h,cx+w/2,cy,['#fff3a8','#f4bc22','#a96d04','#ffd95a']);x.beginPath();x.moveTo(cx-w*.46,cy);x.lineTo(cx-w/2,cy-h*.85);x.quadraticCurveTo(cx-w*.36,cy-h*.4,cx-w*.25,cy-h*.45);x.quadraticCurveTo(cx-w*.08,cy-h*.6,cx,cy-h*1.08);x.quadraticCurveTo(cx+w*.08,cy-h*.6,cx+w*.25,cy-h*.45);x.quadraticCurveTo(cx+w*.36,cy-h*.4,cx+w/2,cy-h*.85);x.lineTo(cx+w*.46,cy);x.quadraticCurveTo(cx,cy+h*.2,cx-w*.46,cy);x.closePath();x.fill();x.stroke();
  x.fillStyle=grad20(x,0,cy-h*.24,0,cy+h*.12,['#ffe27a','#b87a08']);x.beginPath();x.moveTo(cx-w*.47,cy-h*.2);x.quadraticCurveTo(cx,cy-h*.02,cx+w*.47,cy-h*.2);x.lineTo(cx+w*.46,cy);x.quadraticCurveTo(cx,cy+h*.2,cx-w*.46,cy);x.closePath();x.fill();x.stroke();
  const joia=(a,b,r,c,c2)=>{const g=x.createRadialGradient(a-r*.35,b-r*.4,0,a,b,r);g.addColorStop(0,'#fff');g.addColorStop(.3,c);g.addColorStop(1,c2);x.fillStyle=g;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.lineWidth=1;x.stroke()};
  joia(cx,cy-h*.28,sz*.033,'#ff4a64','#7d0018');joia(cx-w*.27,cy-h*.18,sz*.021,'#3fd8f4','#045a78');joia(cx+w*.27,cy-h*.18,sz*.021,'#3fe08a','#04582c');
  [[-.5,.85],[0,1.08],[.5,.85]].forEach(([a,b])=>joia(cx+a*w,cy-b*h,sz*.019,'#ffe48a','#a96d04'))};
HTX20.capuz=(x,K)=>{const{P,sz}=K,[cx,cy]=P(.42,.27);x.strokeStyle='#14071f';x.lineWidth=1.8;
  x.fillStyle=grad20(x,...P(.1,0),...P(.8,.5),['#7a45a8','#47226f','#220e3c']);x.beginPath();x.moveTo(...P(.06,.5));x.quadraticCurveTo(...P(.04,.05),...P(.44,-.08));x.quadraticCurveTo(...P(.82,.05),...P(.8,.5));x.lineTo(...P(.68,.44));
  x.lineTo(...P(.16,.44));x.closePath();x.moveTo(cx+sz*.25,cy+sz*.012);x.ellipse(cx,cy+sz*.012,sz*.25,sz*.165,0,0,Math.PI*2);x.fill('evenodd');x.stroke();
  /* forro, dobras e a borda bordada */
  x.strokeStyle='rgba(10,2,24,.55)';x.lineWidth=sz*.03;x.beginPath();x.ellipse(cx,cy+sz*.012,sz*.235,sz*.15,0,Math.PI*.95,Math.PI*2.05);x.stroke();
  x.strokeStyle='#d8a83c';x.lineWidth=1.3;x.beginPath();x.ellipse(cx,cy+sz*.012,sz*.265,sz*.18,0,Math.PI*.9,Math.PI*2.1);x.stroke();
  x.strokeStyle='rgba(255,220,255,.22)';x.lineWidth=1.4;x.beginPath();x.moveTo(...P(.44,-.05));x.quadraticCurveTo(...P(.18,.06),...P(.11,.4));x.moveTo(...P(.46,-.04));x.quadraticCurveTo(...P(.66,.03),...P(.73,.3));x.stroke();
  x.fillStyle='#ffd36b';star20(x,...P(.44,.0),sz*.042,0)};
/* onde o sprite fica dentro do canvas de 128 px (com chapéu ele encolhe para o chapéu caber) */
const geo20=hat=>{const sz=hat?110:128;return{sz,ox:(128-sz)/2+(hat?2:0),oy:hat?128-sz-1:0}};
const hatOf20=eq=>!!(eq&&SHOP20.ht.items[eq.ht]);
function petImg20(eq,ci){
  if(!SPR.ok)return null;eq=eq||{};const sk=SHOP20.sk.items[eq.sk]?eq.sk:'orig',ht=SHOP20.ht.items[eq.ht]?eq.ht:'',ac=SHOP20.ac.items[eq.ac]?eq.ac:'';
  const key=[sk,ht,ac,sk==='orig'?ci:''].join('|');if(SKC20[key])return SKC20[key];
  /* o canvas tem RES vezes os 128 px lógicos em que tudo é desenhado: o gato não borra no quarto */
  const S=128,RES=3,{sz,ox,oy}=geo20(!!ht),P=(u,v)=>{const q=SPRUV20(u,v);return[ox+q[0]*sz,oy+q[1]*sz]};
  const base=document.createElement('canvas');base.width=base.height=S*RES;const b=base.getContext('2d');b.scale(RES,RES);
  if(sk==='orig'&&ci!=null&&ci>=0&&MG_COLORS[ci]){const tin=_spr20(ci);b.drawImage(tin,ox,oy,sz,sz)}else b.drawImage(SPR.img,ox,oy,sz,sz);
  const X20=SKX20[sk],K20=kit20(b,{P,sz,ox,oy,aw:sz,ah:sz,art:SPR.img,hat:!!ht,rnd:mb32(key.length*7919+sk.charCodeAt(0))});
  if(X20?.fur)X20.fur(K20);
  const out=document.createElement('canvas');out.width=out.height=S*RES;const x=out.getContext('2d');x.scale(RES,RES);
  if(X20?.glow){x.save();x.shadowColor=X20.glow;x.shadowBlur=10*RES;x.globalAlpha=X20.alpha||1;x.drawImage(base,0,0,S,S);x.restore()}else x.drawImage(base,0,0,S,S);
  /* cada peça na própria camada (volume e sombra, js/33b); acessórios antes, chapéu por cima */
  const paint=fn=>{if(fn)lay20(x,l=>fn(l,K20))};
  paint(X20?.wear);paint(ACX20[ac]);paint(HTX20[ht]);
  out._geo={sz,ox,oy,hat:!!ht,sk,ht,ac,gear:!!(ht||X20?.gear)};
  SKC20[key]=out;return out;
}
T3.petImg=petImg20;
/* quem é o dono de cada cor dentro da sala: o gato dele aparece com a pelagem e o chapéu equipados */
function eqOfUid20(u){
  if(!u)return null;if(u===uid3()){petLoad20();return PET.eq}
  const ch=(chars3()||[]).find(c=>c.ownerId===u&&!gmChar6(c));const p=ch&&(d14(ch).perseus||d14(ch).pt);return p&&p.eq?p.eq:null;
}
const _spr20=spr;
spr=function(ci){
  try{const r=MG.room,pl=r&&r.players&&r.players.find(p=>p.c===ci&&!String(p.u||'').startsWith('~'));
    const eq=pl&&eqOfUid20(pl.u);if(eq&&(eq.sk&&eq.sk!=='orig'||eq.ht||eq.ac)){const im=petImg20(eq,ci);if(im)return im}}catch(e){}
  return _spr20(ci);
};

/* ===================== falas do Perseus ===================== */
const LORE20=[
  'Sabia que o Véu é mais fino durante o Intervalo? Por isso eu durmo tanto.',
  'Uma Tulpa é um pensamento que aprendeu a andar. Eu aprendi a andar E a pedir ração.',
  'Os 5 Elementos: Natureza, Inexistência, Ilusão, Verdade e Fé. E o sexto: Sachê.',
  'O Mestre acha que controla a mesa. Eu controlo o Mestre. Miau.',
  'Lucidez baixa? Já tentou carinho atrás da orelha? Funciona em gatos. Talvez em investigadores.',
  'Uma vez eu olhei para a Inexistência. Ela piscou primeiro.',
  'Essência é igual a ração: acaba quando você mais precisa.',
  'Não confie em portas que rangem. Nem em quem fecha devagar demais.',
  'Eu vi a Verdade uma vez. Ela tinha cheiro de peixe.',
  'Suturas seguram o que o Véu rasga. Gravatas seguram o que a dignidade rasga.',
  'Se eu sumir, procure dentro de uma caixa. Ou em outro plano. Geralmente caixa.',
  'A Ilusão é só a Verdade usando chapéu. Eu entendo de chapéus.',
  'Teosofia é o estudo das coisas que não deviam existir. Tipo segunda-feira.',
  'O Plano Astral é lindo. Mas não tem almofada.',
  'Fé é acreditar que a tigela vai encher de novo. Eu tenho muita Fé.',
  'Um Trauma marchou até o Santuário ontem. Eu sentei nele.',
  'Às vezes eu ronrono em código. Se decifrar, me avisa.',
  'Quem escreveu a ficha de vocês? Faltou a perícia Fazer Carinho.',
  'Nas Trilhas, quem anda sozinho anda rápido. Quem anda com gato anda feliz.',
  'Nunca deixe o Mestre ver você sorrindo depois de rolar 1.',
];
const MOODSAY20={
  hungry:['Minha barriga está fazendo um ritual sozinha.','Fome. Muita fome. Fome de Peixe Etéreo.','Se eu desmaiar, a culpa é da tigela vazia.'],
  dirty:['Estou com cheiro de Trilha. Banho, por favor?','Tem Ilusão grudada no meu pelo.','Até a Inexistência se afastou do meu cheiro.'],
  sad:['Ninguém brinca comigo… nem o Mestre.','Quero jogar alguma coisa no Arcade.','Faz carinho? Só um pouquinho?'],
  tired:['Meus olhos estão pesando como um Tomo Maior.','Apaga o abajur, vai…','Bocejo nível Pesadelo.'],
  happy:['Hoje eu acordei com a Essência cheia.','Você é o meu investigador favorito. Não conta pros outros.','Que vida boa a de Tulpa.'],
  purr:['Prrrrr… continua…','Isso. Bem aí. Perfeito.','Prrr. Esqueci até da Inexistência.'],
  wake:['Ei! Eu estava sonhando com sardinhas cósmicas!','Hmpf. Acordado contra a minha vontade.'],
  full:['Estou cheio. Nem mais um grão.','Se eu comer mais, eu viro uma lua.'],
  bath:['Água?! Traição!','Tá… tá… mas só porque é você.','Bolhas! Ninguém me avisou das bolhas.'],
  clean:['Cheiroso como um templo recém-varrido.','Brilhando mais que o Perseus Dourado.'],
};
function petSay20(t,ms=3200){PS20.say={t,until:Date.now()+ms};PS20.sayNext=Date.now()+9000+Math.random()*7000}

/* ===================== desenho do quarto ===================== */
const PW20=480,PH20=420,CX20=214,CY20=262,CS20=228;
function drawBg20(x,bg,W,H,t,lampOn){
  if(bg==='biblioteca'){x.fillStyle='#2a1a12';x.fillRect(0,0,W,H);
    const cols=['#7a2a2a','#2a4a7a','#2f6a3a','#8a6a2a','#5a2a6a','#a0522d'];
    for(let s=0;s<4;s++){const y=20+s*72;x.fillStyle='#4a2e1c';x.fillRect(0,y+56,W,10);let bx=6;let i=s*7;while(bx<W-6){const w=10+((i*37)%12),h=34+((i*53)%20);x.fillStyle=cols[i%cols.length];x.fillRect(bx,y+56-h,w,h);x.fillStyle='rgba(255,220,150,.25)';x.fillRect(bx+2,y+56-h+6,w-4,2);bx+=w+2;i++}}
    x.fillStyle='#3a2416';x.fillRect(0,H*.78,W,H*.22);x.fillStyle='#5a3a24';x.fillRect(0,H*.78,W,4);
    const fl=Math.sin(t*9)*1.5+Math.sin(t*13)*1;x.fillStyle='#efe6cf';x.fillRect(40,H*.78-40,10,40);const g=x.createRadialGradient(45,H*.78-50,2,45,H*.78-50,60);g.addColorStop(0,'rgba(255,200,90,.45)');g.addColorStop(1,'rgba(255,200,90,0)');x.fillStyle=g;x.fillRect(0,H*.78-120,120,120);x.fillStyle='#ffb43a';x.beginPath();x.ellipse(45,H*.78-50+fl*.3,4,8+fl,0,0,7);x.fill();return}
  if(bg==='laboratorio'){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0f2420');g.addColorStop(1,'#1d3a33');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(120,255,200,.08)';x.lineWidth=1;for(let i=0;i<W;i+=24){x.beginPath();x.moveTo(i,0);x.lineTo(i,H*.72);x.stroke()}
    x.fillStyle='#2b3d38';x.fillRect(0,H*.72,W,H*.28);x.fillStyle='#3f5a52';x.fillRect(0,H*.72,W,5);
    [[50,'#5fd6ff'],[92,'#ff5a9e'],[130,'#9bff6b']].forEach(([px,c],i)=>{const by=H*.72;x.fillStyle='rgba(255,255,255,.15)';x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;x.beginPath();x.moveTo(px-6,by-60);x.lineTo(px-6,by-30);x.lineTo(px-18,by);x.lineTo(px+18,by);x.lineTo(px+6,by-30);x.lineTo(px+6,by-60);x.closePath();x.fill();x.stroke();x.fillStyle=c;x.beginPath();x.moveTo(px-12,by-12);x.lineTo(px-17,by-1);x.lineTo(px+17,by-1);x.lineTo(px+12,by-12);x.closePath();x.fill();
      for(let k=0;k<3;k++){const ph=(t*.8+k*.33+i*.2)%1;x.globalAlpha=1-ph;x.beginPath();x.arc(px+Math.sin(ph*9+k)*4,by-14-ph*60,2+k,0,7);x.fill();x.globalAlpha=1}});
    return}
  if(bg==='astral'){const g=x.createRadialGradient(W*.5,H*.4,10,W*.5,H*.4,W*.8);g.addColorStop(0,'#3b1f6e');g.addColorStop(.6,'#160b33');g.addColorStop(1,'#05030f');x.fillStyle=g;x.fillRect(0,0,W,H);
    for(let i=0;i<90;i++){const a=.35+.65*Math.abs(Math.sin(t*.8+i));x.globalAlpha=a;x.fillStyle=i%7?'#fff':'#ffd36b';x.fillRect((i*97)%W,(i*61)%(H*.8),i%9?1.5:2.5,i%9?1.5:2.5)}x.globalAlpha=1;
    const ng=x.createRadialGradient(W*.8,H*.2,4,W*.8,H*.2,90);ng.addColorStop(0,'rgba(255,110,200,.35)');ng.addColorStop(1,'rgba(255,110,200,0)');x.fillStyle=ng;x.fillRect(0,0,W,H);
    const fy=H*.78+Math.sin(t*1.2)*3;x.fillStyle='#4b3a7a';x.beginPath();x.ellipse(W*.47,fy,190,26,0,0,7);x.fill();x.fillStyle='#2a1f4a';x.beginPath();x.moveTo(W*.47-180,fy+6);x.lineTo(W*.47,fy+90);x.lineTo(W*.47+180,fy+6);x.closePath();x.fill();x.fillStyle='#8f7ad6';x.fillRect(W*.47-150,fy-6,300,3);return}
  /* quarto */
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3a2440');g.addColorStop(1,'#5a3446');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<W;i+=36)x.fillRect(i,0,18,H*.74);
  x.fillStyle='#1b2a52';x.fillRect(300,40,120,96);const mg=x.createRadialGradient(380,72,2,380,72,30);mg.addColorStop(0,'#fff8d8');mg.addColorStop(1,'rgba(255,248,216,0)');x.fillStyle=mg;x.fillRect(340,40,80,70);x.fillStyle='#fff6cf';x.beginPath();x.arc(380,72,12,0,7);x.fill();x.fillStyle='#1b2a52';x.beginPath();x.arc(386,68,11,0,7);x.fill();
  x.strokeStyle='#7a4a3a';x.lineWidth=6;x.strokeRect(300,40,120,96);x.beginPath();x.moveTo(360,40);x.lineTo(360,136);x.moveTo(300,88);x.lineTo(420,88);x.lineWidth=3;x.stroke();
  x.fillStyle='#6b3f2e';x.fillRect(0,H*.74,W,H*.26);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=2;for(let i=0;i<W;i+=48){x.beginPath();x.moveTo(i,H*.74);x.lineTo(i-30,H);x.stroke()}
  x.fillStyle='#8e3e64';x.beginPath();x.ellipse(CX20,H*.86,150,26,0,0,7);x.fill();x.strokeStyle='#d07aa8';x.lineWidth=2;x.beginPath();x.ellipse(CX20,H*.86,132,20,0,0,7);x.stroke();
}
function drawLamp20(x,on,t){
  if(window.T3?.quartoArte?.abajur(x,on))return;
  const tx=420,ty=262;x.fillStyle='#4a2c1e';x.fillRect(tx-34,ty+38,68,10);x.fillRect(tx-28,ty+48,8,60);x.fillRect(tx+20,ty+48,8,60);
  if(on){const g=x.createRadialGradient(tx,ty+10,4,tx,ty+10,130);g.addColorStop(0,'rgba(255,214,120,.42)');g.addColorStop(1,'rgba(255,214,120,0)');x.fillStyle=g;x.fillRect(tx-140,ty-120,280,260)}
  x.fillStyle='#c9a35a';x.fillRect(tx-4,ty-6,8,44);x.fillStyle='#8a6a30';x.beginPath();x.ellipse(tx,ty+38,16,5,0,0,7);x.fill();
  x.fillStyle=on?'#ffe7a6':'#6d5a3a';x.strokeStyle='#5a3a1a';x.lineWidth=2;x.beginPath();x.moveTo(tx-30,ty);x.lineTo(tx-18,ty-38);x.lineTo(tx+18,ty-38);x.lineTo(tx+30,ty);x.closePath();x.fill();x.stroke();
  x.fillStyle='rgba(0,0,0,.25)';x.fillRect(tx-14,ty+48,28,3);
}
const LAMPHIT20={x:384,y:216,w:72,h:96};
/* ponto do rosto (u,v no espaço de EYE20/MOUTH20) em coordenadas do quarto; (cx,cy) é o centro do gato */
function ptP20(u,v,cx,cy,size,hat){const g=geo20(hat),q=SPRUV20(u,v),k=size/128;return[cx-size/2+(g.ox+q[0]*g.sz)*k,cy-size/2+(g.oy+q[1]*g.sz)*k]}
/* o mesmo ponto dentro do canvas de 128 px do gato */
function ptC20(u,v,g){const q=SPRUV20(u,v);return[g.ox+q[0]*g.sz,g.oy+q[1]*g.sz]}
/* ---------- expressões ----------
   Desenhadas no espaço do próprio sprite: acompanham respiração, pulo, chapéu, pelagem e qualquer tamanho. */
const FACES20=['happy','surprise','angry','tired','sleep','love','scared','eat','party','wink','purr','sad','hungry','dirty'];
/* apaga o olho original copiando o pelo logo abaixo dele (vale para pelagem lisa, degradê ou estampada) */
function coverEye20(x,im,ex,ey,side,k){
  x.save();x.beginPath();x.ellipse(ex,ey,6.6*k,4.4*k,0,0,7);x.clip();
  const q=(im.width||128)/128;x.drawImage(im,(ex+side*2.5*k-6.6*k)*q,(ey+6.2*k-3*k)*q,13.2*k*q,6*k*q,ex-7*k,ey-4.8*k,14*k,9.6*k);x.restore();
}
function face20(x,mood,eq,im,t=0){
  if(!mood||mood==='normal'||!im)return;
  const g=im._geo||{...geo20(hatOf20(eq)),sk:eq?.sk||'orig',ac:eq?.ac||''},k=g.sz/128;
  const E=EYE20.map(([u,v])=>ptC20(u,v,g)),M=ptC20(MOUTH20[0],MOUTH20[1],g),glasses=g.ac==='oculos'||g.sk==='ciber',hid=SKX20[g.sk]?.hideEye;
  const ink=g.sk==='esqueleto'||SKX20[g.sk]?.dark?'#f4f0e8':'#14101a';
  x.save();x.lineCap='round';x.lineJoin='round';x.strokeStyle=ink;x.fillStyle=ink;
  const eyes=(fn,only)=>{if(glasses)return;E.forEach(([ex,ey],i)=>{if(i===hid||(only!=null&&only!==i))return;coverEye20(x,im,ex,ey,i?1:-1,k);x.save();x.strokeStyle=ink;x.fillStyle=ink;fn(ex,ey,i);x.restore()})};
  const arcUp=(ex,ey)=>{x.lineWidth=2.4*k;x.beginPath();x.arc(ex,ey+2.2*k,4.4*k,Math.PI*1.12,Math.PI*1.88);x.stroke()};
  const dot=(cx,cy,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(cx,cy,r*k,0,7);x.fill()};
  /* brilho que dá vida ao olho aberto */
  const glint=(cx,cy,r)=>{if(ink!=='#14101a')return;dot(cx-r*.3*k,cy-r*.34*k,r*.36,'#fff');dot(cx+r*.32*k,cy+r*.36*k,r*.17,'rgba(255,255,255,.8)')};
  const blush=a=>{x.fillStyle=`rgba(255,110,145,${a})`;E.forEach(([ex,ey],i)=>{x.beginPath();x.ellipse(ex+(i?6:-6)*k,ey+6.5*k,4.2*k,2.4*k,0,0,7);x.fill()})};
  /* a boca aberta fica logo abaixo do focinho original */
  const mouthOpen=(rx,ry,dy)=>{x.fillStyle='#3a0e14';x.strokeStyle='#14101a';x.lineWidth=1.4*k;x.beginPath();x.ellipse(M[0],M[1]+dy*k,rx*k,ry*k,0,0,7);x.fill();x.stroke();x.fillStyle='#e86a7a';x.beginPath();x.ellipse(M[0],M[1]+(dy+ry*.45)*k,rx*.6*k,ry*.4*k,0,0,7);x.fill()};
  const frown=dy=>{x.strokeStyle=ink;x.lineWidth=2*k;x.beginPath();x.arc(M[0],M[1]+(dy+4)*k,4*k,Math.PI*1.2,Math.PI*1.8);x.stroke()};
  const drop=(cx,cy,s)=>{x.fillStyle='#7cc8ff';x.strokeStyle='#1f6a9a';x.lineWidth=.8*k;x.beginPath();x.moveTo(cx,cy-s*2*k);x.quadraticCurveTo(cx+s*1.7*k,cy+s*.4*k,cx,cy+s*k);x.quadraticCurveTo(cx-s*1.7*k,cy+s*.4*k,cx,cy-s*2*k);x.fill();x.stroke()};
  const heart=(cx,cy,r,col)=>{x.fillStyle=col;x.strokeStyle='#5a0818';x.lineWidth=.9*k;x.beginPath();x.moveTo(cx,cy+r*.9*k);x.bezierCurveTo(cx-r*1.5*k,cy-r*.1*k,cx-r*.7*k,cy-r*1.3*k,cx,cy-r*.4*k);x.bezierCurveTo(cx+r*.7*k,cy-r*1.3*k,cx+r*1.5*k,cy-r*.1*k,cx,cy+r*.9*k);x.fill();x.stroke()};
  /* de vez em quando, parado, ele abre os olhos e espia os lados (idleAnim20) */
  if(mood==='peek'){eyes((ex,ey)=>{const dx=Math.sin(t*1.7)*1.3*k;dot(ex+dx,ey,3.5,ink);glint(ex+dx,ey,3.5)})}
  else if(mood==='happy'||mood==='purr'){eyes(arcUp);blush(.5)}
  else if(mood==='sleep'){eyes((ex,ey)=>{x.lineWidth=2.2*k;x.beginPath();x.arc(ex,ey-1.8*k,4.4*k,Math.PI*.15,Math.PI*.85);x.stroke()})}
  else if(mood==='tired'){eyes((ex,ey)=>{x.lineWidth=2.4*k;x.beginPath();x.moveTo(ex-4.6*k,ey-.6*k);x.lineTo(ex+4.6*k,ey-.6*k);x.stroke();x.beginPath();x.arc(ex,ey,2*k,0,Math.PI);x.fill()});mouthOpen(2.6,3.2,9.5)}
  else if(mood==='sad'||mood==='hungry'){eyes((ex,ey,i)=>{dot(ex,ey+.8*k,3,ink);glint(ex,ey+.8*k,3);x.lineWidth=1.8*k;x.beginPath();x.moveTo(ex-4.8*k,ey-(i?3.4:6)*k);x.lineTo(ex+4.8*k,ey-(i?6:3.4)*k);x.stroke()});
    if(mood==='sad'){drop(E[0][0]-1*k,E[0][1]+9*k,2.6);frown(8)}else drop(M[0]+7*k,M[1]+9*k,1.8)}
  else if(mood==='surprise'){eyes((ex,ey)=>{dot(ex,ey,4.8,'#fff');x.strokeStyle='#14101a';x.lineWidth=1.4*k;x.beginPath();x.arc(ex,ey,4.8*k,0,7);x.stroke();dot(ex,ey+.3*k,2.5,'#14101a');dot(ex+1*k,ey-.8*k,.9,'#fff')});
    mouthOpen(3.2,3.8,9.5);x.fillStyle='#ffd36b';x.strokeStyle='#14101a';x.lineWidth=2.4*k;x.font=`900 ${15*k}px "IBM Plex Sans",system-ui,sans-serif`;x.textAlign='center';x.strokeText('!',E[1][0]+16*k,E[1][1]-9*k);x.fillText('!',E[1][0]+16*k,E[1][1]-9*k)}
  else if(mood==='angry'){eyes((ex,ey,i)=>{dot(ex,ey+1*k,3,ink);glint(ex,ey+1*k,3);x.lineWidth=2.6*k;x.beginPath();x.moveTo(ex-5*k,ey-(i?2:6.4)*k);x.lineTo(ex+5*k,ey-(i?6.4:2)*k);x.stroke()});frown(8.5);
    const ax=E[1][0]+13*k,ay=E[1][1]-12*k;x.strokeStyle='#e0233b';x.lineWidth=1.8*k;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([i,j])=>{x.beginPath();x.moveTo(ax+i*1.4*k,ay+j*5*k);x.quadraticCurveTo(ax+i*1.4*k,ay+j*1.4*k,ax+i*5*k,ay+j*1.4*k);x.stroke()})}
  else if(mood==='love'){eyes((ex,ey)=>heart(ex,ey,5,'#ff3b6b'));blush(.62);mouthOpen(3.2,2.4,9);heart(E[1][0]+16*k,E[1][1]-12*k+Math.sin(t*5)*1.5*k,3.6,'#ff7ab6')}
  else if(mood==='scared'){eyes((ex,ey)=>{dot(ex,ey,5.2,'#fff');x.strokeStyle='#14101a';x.lineWidth=1.2*k;x.beginPath();x.arc(ex,ey,5.2*k,0,7);x.stroke();dot(ex+Math.sin(t*30)*.5*k,ey,1.3,'#14101a')});
    x.strokeStyle=ink;x.lineWidth=1.8*k;x.beginPath();for(let i=0;i<=6;i++){const px=M[0]+(i-3)*2*k,py=M[1]+(i%2?8:10.5)*k;i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();drop(E[0][0]-11*k,E[0][1]-6*k,3)}
  else if(mood==='eat'){eyes(arcUp);const o=Math.abs(Math.sin(t*14));mouthOpen(4.8,2.2+o*2.8,9)}
  else if(mood==='party'){eyes(arcUp);blush(.55);x.fillStyle='#3a0e14';x.strokeStyle='#14101a';x.lineWidth=1.4*k;x.beginPath();x.moveTo(M[0]-6*k,M[1]+6*k);x.quadraticCurveTo(M[0],M[1]+18*k,M[0]+6*k,M[1]+6*k);x.closePath();x.fill();x.stroke();
    const C=['#ffd36b','#ff5a8a','#7fe3ff','#7dffa8','#c58bff'],mid=(E[0][0]+E[1][0])/2;for(let i=0;i<14;i++){const px=mid+Math.cos(i*2.4+1)*(26+(i%4)*7)*k,py=E[0][1]-(18+(i*5)%22)*k+((t*18+i*7)%14)*k;x.save();x.translate(px,py);x.rotate(i+t*3);x.fillStyle=C[i%C.length];x.fillRect(-1.8*k,-1*k,3.6*k,2*k);x.restore()}}
  else if(mood==='wink'){eyes(arcUp,hid===0?1:0);x.fillStyle='#e86a7a';x.strokeStyle='#7a1c2a';x.lineWidth=1*k;x.beginPath();x.ellipse(M[0]+1.5*k,M[1]+9.5*k,2.8*k,3.4*k,0,0,7);x.fill();x.stroke();blush(.35)}
  else if(mood==='dirty'){x.fillStyle='rgba(90,60,30,.55)';[[.25,.62],[.6,.7],[.4,.82],[.7,.5]].forEach(([u,v])=>{const [sx,sy]=ptC20(u,v,g);x.beginPath();x.ellipse(sx,sy,5.5*k,3.6*k,.4,0,7);x.fill()});
    x.strokeStyle='rgba(140,200,90,.75)';x.lineWidth=1.6*k;for(let i=0;i<3;i++){const sx=g.ox+g.sz*.86+i*5*k,sy=g.oy+g.sz*.32;x.beginPath();for(let j=0;j<5;j++)x.lineTo(sx+Math.sin(t*2.5+j+i)*2.4*k,sy-j*4*k);x.stroke()}}
  x.restore();
}
/* ---------- orelhas e cauda ----------
   O sprite é uma imagem só: a ponta da orelha e a cauda são recortadas e giradas pouco, em torno da base. */
const EARS20=[{cut:[[.12,.225],[.13,.12],[.25,.10],[.325,.225]],part:[[.12,.255],[.13,.12],[.25,.10],[.325,.235],[.30,.255]],at:[.225,.245]},
  {cut:[[.525,.225],[.60,.10],[.70,.12],[.745,.225]],part:[[.52,.235],[.60,.10],[.70,.12],[.745,.255],[.55,.255]],at:[.635,.245]}];
function drawCat20(x,im,size,{mood='normal',eq=null,t=0,tail=0,ear=[0,0],peek=false}={}){
  const g=im._geo||geo20(false),k=size/128,R=(u,v)=>[g.ox+u*g.sz,g.oy+v*g.sz];
  x.save();x.translate(-size/2,-size);x.scale(k,k);
  const earOn=!g.gear&&!!(ear[0]||ear[1]);
  const path=pts=>{pts.forEach(([u,v],i)=>{const [px,py]=R(u,v);i?x.lineTo(px,py):x.moveTo(px,py)});x.closePath()};
  if(!tail&&!earOn)x.drawImage(im,0,0,128,128);
  else{
    x.save();x.beginPath();x.rect(-4,-4,136,136);
    if(tail){const [a,b]=R(.862,.70),[c,d]=R(1.03,.965);x.rect(a,b,c-a,d-b)}
    if(earOn)EARS20.forEach((e,i)=>{if(ear[i])path(e.cut)});
    x.clip('evenodd');x.drawImage(im,0,0,128,128);x.restore();
    if(tail){const [px,py]=R(.862,.855),[a,b]=R(.85,.70),[c,d]=R(1.03,.965);x.save();x.translate(px,py);x.rotate(tail);x.translate(-px,-py);x.beginPath();x.rect(a,b,c-a,d-b);x.clip();x.drawImage(im,0,0,128,128);x.restore()}
    if(earOn)EARS20.forEach((e,i)=>{if(!ear[i])return;const [px,py]=R(...e.at);x.save();x.translate(px,py);x.rotate(ear[i]);x.translate(-px,-py);x.beginPath();path(e.part);x.clip();x.drawImage(im,0,0,128,128);x.restore()});
  }
  face20(x,peek&&mood==='normal'?'peek':mood,eq,im,t);
  if(g.sk)brilho20(x,g,(u,v)=>ptC20(u,v,g),g.sz,t);
  x.restore();
}
/* movimento parado: cauda balança devagar e de vez em quando uma orelha treme. Com "reduzir movimento", tudo para. */
function idleAnim20(t,mood,seed=0){
  let red=false;try{red=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  if(red)return{tail:0,ear:[0,0]};
  const fast=mood==='happy'||mood==='party'||mood==='love'||mood==='purr',slow=mood==='sleep'||mood==='tired';
  const tail=slow?Math.sin(t*1.1+seed)*.03:Math.sin(t*(fast?7:2.2)+seed)*(fast?.1:.065);
  const c=(t+seed)%5.3,w=c<.45?Math.sin(c/.45*Math.PI*3)*.13:0,side=Math.floor((t+seed)/5.3)%2;
  const up=mood==='scared'?Math.sin(t*38)*.05:mood==='angry'?.07:0;
  return{tail,ear:[(side?0:-w)-up,(side?w:0)+up],peek:(t+seed*2.3)%9.4>7.6};
}
/* reação passageira (o quarto próprio e a visita usam a mesma lista) */
function petReact20(m,ms=1600){
  PS20.rx={m,until:Date.now()+ms};
  try{if(PET&&FACES20.includes(m)){const x=PET.x30=PET.x30||{};const f=x.face=x.face||{};if(!f[m]){f[m]=1;T3.o7Check?.()}}}catch(e){}
}
function moodOf20(){
  if(PS20.sleep)return'sleep';if(PS20.mouth>0)return'eat';
  if(PS20.rx&&Date.now()<PS20.rx.until)return PS20.rx.m;
  if(Date.now()-PS20.purrAt<700)return'purr';
  const b=PET.bars;if(b.e<20)return'tired';if(b.f<25)return'hungry';if(b.h<25)return'dirty';if(b.d<25)return'sad';
  if(petAvg20(PET)>=70)return'happy';return'normal';
}
function bubble20(x,txt,W){
  x.save();x.font='600 14px "IBM Plex Sans",system-ui,sans-serif';const bw=Math.min(W-40,320),words=txt.split(' '),lines=[];let cur='';
  words.forEach(w=>{const t=cur?cur+' '+w:w;if(x.measureText(t).width>bw-24&&cur){lines.push(cur);cur=w}else cur=t});if(cur)lines.push(cur);
  const bh=14+lines.length*19,bx=Math.max(12,Math.min(W-bw-12,CX20-bw/2+30)),by=14;
  x.fillStyle='rgba(255,252,240,.97)';x.strokeStyle='#8e3e34';x.lineWidth=2;x.beginPath();x.roundRect?x.roundRect(bx,by,bw,bh,10):x.rect(bx,by,bw,bh);x.fill();x.stroke();
  x.beginPath();x.moveTo(CX20-6,by+bh);x.lineTo(CX20+4,by+bh+14);x.lineTo(CX20+14,by+bh);x.closePath();x.fill();x.stroke();x.fillStyle='rgba(255,252,240,.97)';x.fillRect(CX20-4,by+bh-3,16,5);
  x.fillStyle='#2a1c14';x.textAlign='left';x.textBaseline='top';lines.forEach((l,i)=>x.fillText(l,bx+12,by+8+i*19));x.restore();
}
function petDraw20(x,t){
  const W=PW20,H=PH20,eq=PET.eq,on=!PS20.sleep;
  drawBg20(x,eq.bg,W,H,t,on);drawLamp20(x,on,t);
  const im=petImg20(eq,-1),mood=moodOf20();
  const breathe=1+Math.sin(t*(PS20.sleep?1.4:2.6))*(PS20.sleep?.02:.012),bo=PS20.bounce>0?Math.sin(PS20.bounce*Math.PI)*-26:0,jit=mood==='purr'?Math.sin(t*60)*1.2:0;
  const cx=CX20+jit,cy=CY20+bo,size=CS20*(mood==='eat'?1.02:1);
  x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(CX20,CY20+size*.47,size*.32*(1+bo/120),12,0,0,7);x.fill();
  const shiver=mood==='scared'&&!PS20.sleep?Math.sin(t*52)*1.4:0;
  if(im){x.save();x.translate(cx+shiver,cy+size*.5);x.scale(1/breathe,breathe);drawCat20(x,im,size,{mood,eq,t,...idleAnim20(t,mood)});x.restore()}
  /* banho: banheira e bolhas presas no pelo */
  if(PS20.mode==='bath'){x.fillStyle='rgba(255,255,255,.92)';x.strokeStyle='#9ab';x.lineWidth=3;x.beginPath();x.ellipse(CX20,CY20+size*.36,size*.48,size*.16,0,0,Math.PI);x.lineTo(CX20-size*.48,CY20+size*.36);x.closePath();x.fill();x.stroke();
    x.fillStyle='rgba(140,200,255,.55)';x.beginPath();x.ellipse(CX20,CY20+size*.36,size*.46,size*.05,0,0,7);x.fill()}
  PS20.bubbles.forEach(b=>{const bx=CX20+b.dx,by=CY20+b.dy,r=b.r*(1+Math.sin(t*3+b.dx)*.06);x.fillStyle='rgba(235,248,255,.78)';x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=1.2;x.beginPath();x.arc(bx,by,r,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(bx-r*.35,by-r*.35,r*.22,0,7);x.fill()});
  if(PS20.flying){const f=PS20.flying,k=Math.min(1,f.t/f.d),px=f.from[0]+(f.to[0]-f.from[0])*k,py=f.from[1]+(f.to[1]-f.from[1])*k-Math.sin(k*Math.PI)*90;x.font='34px system-ui,"Apple Color Emoji","Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillText(f.ico,px,py)}
  if(PS20.sleep){x.fillStyle='rgba(6,6,28,.66)';x.fillRect(0,0,W,H);const mg=x.createRadialGradient(360,88,2,360,88,90);mg.addColorStop(0,'rgba(170,190,255,.18)');mg.addColorStop(1,'rgba(170,190,255,0)');x.fillStyle=mg;x.fillRect(0,0,W,H);
    for(let i=0;i<3;i++){const ph=(t*.45+i/3)%1;x.globalAlpha=1-ph;x.font=`800 ${16+i*6}px "IBM Plex Sans",system-ui,sans-serif`;x.fillStyle='#cfd8ff';x.textAlign='center';x.fillText('Z',CX20+60+ph*40+i*8,CY20-90-ph*60);x.globalAlpha=1}}
  fxDraw20(x,W,H);
  if(PS20.say&&Date.now()<PS20.say.until)bubble20(x,PS20.say.t,W);
  if(PS20.mode==='bath'&&PS20.drag&&PS20.drag.tool){const d=PS20.drag;x.font='38px system-ui,"Apple Color Emoji","Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillText(d.tool==='shower'?'🚿':d.tool==='sponge'?'🧽':'🧼',d.x,d.y-6)}
}

/* ===================== lógica do quarto ===================== */
const onCat20=(px,py)=>((px-CX20)/(CS20*.42))**2+((py-(CY20+8))/(CS20*.48))**2<=1;
function petStep20(dt){
  const now=Date.now();petDecay20();
  if(PS20.bounce>0)PS20.bounce=Math.max(0,PS20.bounce-dt*2.6);
  if(PS20.mouth>0)PS20.mouth=Math.max(0,PS20.mouth-dt);
  if(PS20.sleep){petGain20('e',dt*1.6);if(PET.bars.e>=100){petWake20(true)}}
  if(PS20.flying){const f=PS20.flying;f.t+=dt;if(f.t>=f.d){PS20.flying=null;petEat20(f.id)}}
  if(PS20.mode==='bath'&&PS20.drag&&PS20.drag.tool==='shower'&&Math.random()<.9)fx20.burst(PS20.drag.x+(Math.random()-.5)*26,PS20.drag.y+10,{n:2,col:['#8fd3ff','#cfefff'],sp:60,life:.5,size:2.2,grav:900,ang:Math.PI/2,spread:.5});
  if(!PS20.sleep&&now>PS20.sayNext&&(!PS20.say||now>PS20.say.until)){const m=moodOf20(),pool=MOODSAY20[m]&&Math.random()<.6?MOODSAY20[m]:LORE20;petSay20(pick12(pool),4200)}
  fxStep20(dt);
  if(PET.bars.f>=90&&PET.bars.h>=90&&PET.bars.d>=90&&PET.bars.e>=90)try{achieve('cuidado')}catch(e){}
}
function petLoop20(now){
  if(!MG.open||MG.view!=='pet'||PS20.tab!=='room'){PS20.raf=0;return}
  PS20.raf=requestAnimationFrame(petLoop20);
  const dt=Math.min(.05,Math.max(0,(now-PS20.last)/1000));PS20.last=now;
  const cv=$('ptCv');if(!cv)return;const x=cv.getContext('2d'),sc=cv.width/PW20;
  try{petStep20(dt);x.setTransform(sc,0,0,sc,0,0);x.clearRect(0,0,PW20,PH20);petDraw20(x,now/1000)}catch(e){console.warn('[T20] quarto',e)}
  if(now-(PS20.uiAt||0)>250){PS20.uiAt=now;petBars20()}
}
function petWake20(natural){
  PS20.sleep=false;fx5('lamp');petReact20(natural?'party':Math.random()<.5?'angry':'surprise',2200);
  if(natural){PET.st.sleeps++;PET.xp+=6;petSay20('Dormi o suficiente. Acordei renovado!');if(petCd20('sleep',240))petEarn20(3,'',{x:CX20,y:CY20-120});try{achieve('sono')}catch(e){}}
  else{petSay20(pick12(MOODSAY20.wake));petGain20('d',-4)}
  petActs20();petSave20();
}
function petLamp20(){
  if(PS20.mode==='bath'){petSay20('Dormir na banheira? Nem pensar.');return}
  if(PS20.sleep){petWake20(false);return}
  PS20.sleep=true;fx5('lamp');setTimeout(()=>fx5('yawn'),250);PS20.say=null;PS20.mode='';petActs20();petSave20();
}
function petTap20(px,py){
  if(PS20.sleep){petWake20(false);return}
  PS20.bounce=1;
  const now=Date.now();PS20.taps=(PS20.taps||[]).filter(v=>now-v<3500);PS20.taps.push(now);
  const rx=PS20.taps.length>=5?'angry':PS20.taps.length===1&&Math.random()<.3?'surprise':pick12(['happy','wink','happy','love']);
  if(T3.perseusVoz)T3.perseusVoz.humor(rx);else fx5('meow');
  petReact20(rx,1500);fx20.burst(px,py,{n:6,col:['#ff8fb1','#ffd36b'],kind:'heart',sp:90,life:.8,size:4,grav:-60});
  if(petCd20('tap',4)){petGain20('d',2);PET.xp+=1}
  petSay20(Math.random()<.35&&MOODSAY20[moodOf20()]?pick12(MOODSAY20[moodOf20()]):pick12(LORE20),4200);petSave20();
}
function petStroke20(px,py,dist){
  if(PS20.sleep){if(dist>60){petWake20(false);PS20.pp=null}return}
  PS20.petDist+=dist;const now=Date.now();
  if(now-PS20.purrAt>420){fx5('purr');fx20.burst(px,py-10,{n:2,col:['#ff8fb1','#ff5a8a','#ffd1e0'],kind:'heart',sp:70,life:.9,size:4,grav:-80})}
  PS20.purrAt=now;
  while(PS20.petDist>=28){PS20.petDist-=28;petGain20('d',1.1);PET.st.pet++;PET.xp+=.4;if(PET.st.pet%60===0&&petCd20('pet',25))petEarn20(1,'',{x:px,y:py-30})}
  if(PET.st.pet>=300)try{achieve('carinho')}catch(e){}
  if(Math.random()<.02)petSay20(pick12(MOODSAY20.purr));
  petSave20();
}
function petBathMove20(px,py,dist){
  const d=PS20.drag;if(!d)return;d.x=px;d.y=py;d.acc=(d.acc||0)+dist;
  if(d.tool==='soap'||d.tool==='sponge'){
    if(onCat20(px,py)&&d.acc>=(d.tool==='sponge'?8:12)){d.acc=0;
      if(PS20.bubbles.length<80){PS20.bubbles.push({dx:px-CX20+(Math.random()-.5)*14,dy:py-CY20+(Math.random()-.5)*14,r:(d.tool==='sponge'?7:5)+Math.random()*6});PS20.soaped++;fx5('bubble')}
      if(Math.random()<.4)fx20.burst(px,py,{n:1,kind:'bubble',col:'#fff',sp:30,life:1.4,size:3,grav:-50})}
  }else if(d.tool==='shower'){
    if(Math.random()<.15)fx5('splash');
    const before=PS20.bubbles.length;PS20.bubbles=PS20.bubbles.filter(b=>Math.hypot(CX20+b.dx-px,CY20+b.dy-(py+30))>38);
    const n=before-PS20.bubbles.length;
    if(n&&!PS20.splashed){PS20.splashed=1;petReact20('scared',1100)}
    if(n){PS20.rinsed+=n;petGain20('h',n*(PS20.soaped>0?1.6:.2));fx20.burst(px,py+30,{n:n*2,kind:'bubble',col:'#fff',sp:80,life:.8,size:2.4,grav:-40})}
    if(!PS20.bubbles.length&&PS20.rinsed>=12){
      PS20.splashed=0;petReact20('party',2200);PET.st.baths++;PET.xp+=8;petGain20('h',10);PS20.rinsed=0;PS20.soaped=0;fx5('mgWin');
      fx20.burst(CX20,CY20-40,{n:24,kind:'star',col:['#fff','#bfe8ff','#ffd36b'],sp:200,life:1,size:4,grav:120});
      petSay20(pick12(MOODSAY20.clean));if(petCd20('bath',90))petEarn20(3,'',{x:CX20,y:CY20-130});
      if(PET.st.baths>=5)try{achieve('banho')}catch(e){}
      petSave20();
    }
  }
}
function petFeed20(id){
  const f=FOOD20[id];if(!f)return;
  if(PS20.sleep){petSay20('Zzz… (ele está dormindo. Acenda o abajur primeiro.)');return}
  if(PS20.flying)return;
  if(PET.bars.f>=97){petSay20(pick12(MOODSAY20.full));fx5('error');return}
  if(f.p){if(PET.coins<f.p){toast(`🪙 Faltam ${f.p-PET.coins} Óbolos para ${f.n}.`);fx5('error');return}}
  else{const left=(Number(PET.cd['food_'+id])||0)-Date.now();if(left>0){petSay20(`A tigela enche de novo em ${Math.ceil(left/1000)} s.`);return}PET.cd['food_'+id]=Date.now()+f.cd*1000}
  if(f.p){PET.coins-=f.p;fx5('buy20')}
  if(PS20.mode==='bath')PS20.mode='';
  const M=ptP20(MOUTH20[0],MOUTH20[1],CX20,CY20,CS20,!!PET.eq.ht);
  PS20.flying={id,ico:f.ico,t:0,d:.55,from:[CX20+150,PH20-10],to:M};petHeader20();petPanel20();petSave20();
}
function petEat20(id){
  const f=FOOD20[id];if(!f)return;PS20.mouth=.7;fx5('chomp');
  const M=ptP20(MOUTH20[0],MOUTH20[1],CX20,CY20,CS20,!!PET.eq.ht);fx20.burst(M[0],M[1],{n:12,col:['#d9a066','#f2d28a','#fff'],sp:140,life:.6,size:2.6,grav:500});
  const gf=petGain20('f',f.f);petGain20('d',f.d);petGain20('e',f.e);petGain20('h',f.h);
  fx20.float(M[0]+40,M[1]-20,'+'+Math.round(gf)+' 🍖',{col:'#ffd36b',size:18});
  if(id==='peixe'||id==='bolo')setTimeout(()=>petReact20(id==='peixe'?'love':'party',1800),720);
  PET.st.feeds++;PET.xp+=3;if(PET.st.feeds>=20)try{achieve('chef')}catch(e){}
  if(Math.random()<.5)petSay20(pick12(['Nham!','Isso tinha gosto de Verdade.','Mais um? Brincadeira. Ou não.','Delícia teosófica.']));
  petSave20();
}

/* ===================== interface ===================== */
const TABS20=[['room','🏠 Quarto'],['shop','🛍 Loja'],['ach','🏆 Conquistas'],['rank','📊 Ranking']];
function petOpen20(tab){
  arcFree12();
  if(!arcOk12()){toast('Com a call ativa, o Perseus recebe visitas só no ⏸ Intervalo.');return}
  actx();mgJoinCh();sprLoad();mgRootEl().classList.add('show');MG.open=true;document.body.classList.add('mg-on');
  mgLeaveRoom();mgStop();fx20.reset();petLoad20();PS20.tab=tab||PS20.tab||'room';PS20.sayNext=Date.now()+1200;
  petRender20();
}
T3.petOpen=petOpen20;
function petRender20(){
  MG.view='pet';mgTitle('🐱 Perseus');const m=$('mgMain');if(!m)return;petLoad20();
  m.innerHTML=`<div class="pt"><div class="pt-head"><div class="pt-purse" aria-live="polite"><span class="pt-coin" aria-hidden="true">🪙</span><b id="ptCoins">${PET.coins}</b><span>Óbolos</span></div><div class="pt-lvl" id="ptLvl"></div>
    <div class="pt-tabs" role="tablist" aria-label="Seções do Perseus">${TABS20.map(([k,l])=>`<button type="button" role="tab" class="pt-tab${PS20.tab===k?' on':''}" aria-selected="${PS20.tab===k}" data-ptab="${k}">${l}</button>`).join('')}</div></div><div class="pt-body" id="ptBody"></div></div>`;
  $$('[data-ptab]',m).forEach(b=>b.onclick=()=>{PS20.tab=b.dataset.ptab;PS20.mode='';PS20.drag=null;petRender20()});
  petHeader20();
  const body=$('ptBody');
  if(PS20.tab==='shop')body.innerHTML=shopHtml20(),shopBind20();
  else if(PS20.tab==='ach')body.innerHTML=achHtml20(),achBind20();
  else if(PS20.tab==='rank')body.innerHTML=rankHtml20(),rankBind20();
  else roomMount20(body);
}
function petHeader20(){const c=$('ptCoins');if(c&&PET)c.textContent=PET.coins;const l=$('ptLvl');if(l&&PET){const lv=petLvl20(PET),need=40*lv*lv,prev=40*(lv-1)*(lv-1),k=Math.round(100*(PET.xp-prev)/Math.max(1,need-prev));l.innerHTML=`<span>Cuidado <b>Nv ${lv}</b></span><i class="pt-xp"><em style="width:${clamp12(k,0,100)}%"></em></i>`}}
const BARS20=[['f','🍖','Fome','Alimentado'],['h','🧼','Higiene','Limpeza'],['d','🧶','Diversão','Felicidade'],['e','💤','Energia','Disposição']];
function roomMount20(body){
  body.innerHTML=`<div class="pt-room"><div class="pt-stage"><canvas id="ptCv" width="${PW20*2}" height="${PH20*2}" aria-label="Quarto do Perseus. Toque no gato para ele falar, passe o dedo para fazer carinho, toque no abajur para ele dormir."></canvas></div>
    <div class="pt-side"><div class="pt-bars">${BARS20.map(([k,ico,n,s])=>`<div class="pt-bar" data-b="${k}"><span class="pt-bl"><span aria-hidden="true">${ico}</span> ${n}</span><span class="pt-bt" role="meter" aria-label="${n}" aria-valuemin="0" aria-valuemax="100"><em></em></span><b>0%</b></div>`).join('')}</div>
    <div class="pt-acts" id="ptActs"></div><div class="pt-panel" id="ptPanel"></div></div></div>`;
  const cv=$('ptCv'),pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*PW20/r.width,(e.clientY-r.top)*PH20/r.height]};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();actx();try{cv.setPointerCapture(e.pointerId)}catch(x){}const [px,py]=pt(e);
    if(px>=LAMPHIT20.x&&px<=LAMPHIT20.x+LAMPHIT20.w&&py>=LAMPHIT20.y&&py<=LAMPHIT20.y+LAMPHIT20.h){petLamp20();return}
    if(PS20.mode==='bath'){PS20.drag={tool:PS20.tool,x:px,y:py,lx:px,ly:py,acc:0};petBathMove20(px,py,0);return}
    if(onCat20(px,py))PS20.pp={x:px,y:py,lx:px,ly:py,t:Date.now(),dist:0}});
  cv.addEventListener('pointermove',e=>{const [px,py]=pt(e);
    if(PS20.drag){const d=PS20.drag,dd=Math.hypot(px-d.lx,py-d.ly);d.lx=px;d.ly=py;petBathMove20(px,py,dd);return}
    if(PS20.pp){const p=PS20.pp,dd=Math.hypot(px-p.lx,py-p.ly);p.lx=px;p.ly=py;p.dist+=dd;if(p.dist>14&&onCat20(px,py))petStroke20(px,py,dd)}});
  const up=e=>{const [px,py]=pt(e);if(PS20.drag){PS20.drag=null;return}const p=PS20.pp;PS20.pp=null;if(p&&p.dist<14&&Date.now()-p.t<500)petTap20(px,py)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{PS20.pp=null;PS20.drag=null});
  petActs20();petPanel20();petBars20();
  cancelAnimationFrame(PS20.raf);PS20.last=performance.now();PS20.raf=requestAnimationFrame(petLoop20);
}
function petBars20(){
  if(!PET)return;BARS20.forEach(([k])=>{const e=$q(`.pt-bar[data-b="${k}"]`);if(!e)return;const v=Math.round(PET.bars[k]);
    const em=e.querySelector('em');em.style.width=v+'%';e.classList.toggle('low',v<25);e.classList.toggle('mid',v>=25&&v<55);e.querySelector('b').textContent=v+'%';e.querySelector('[role=meter]').setAttribute('aria-valuenow',v)});
  petHeader20();
}
function petActs20(){
  const e=$('ptActs');if(!e)return;const sl=PS20.sleep,ba=PS20.mode==='bath',fd=PS20.mode==='food';
  e.innerHTML=`<button type="button" class="btn pt-act${fd?' on':''}" data-pa="food" ${sl?'disabled':''}>🍖 Cozinha</button><button type="button" class="btn pt-act${ba?' on':''}" data-pa="bath" ${sl?'disabled':''}>🧼 Banho</button><button type="button" class="btn pt-act${sl?' on':''}" data-pa="lamp">${sl?'💡 Acender':'🌙 Apagar abajur'}</button><button type="button" class="btn pt-act" data-pa="arc">🏘 Vila</button>`;
  $$('[data-pa]',e).forEach(b=>b.onclick=()=>{const a=b.dataset.pa;
    if(a==='lamp')petLamp20();
    else if(a==='arc'){mgClose();T3.vilaOpen?.()}
    else{PS20.mode=PS20.mode===a?'':a;if(a==='bath'&&PS20.mode==='bath'){PS20.tool='soap';petSay20(pick12(MOODSAY20.bath))}if(PS20.mode!=='bath'&&PS20.bubbles.length){PS20.bubbles=[];PS20.soaped=0}petActs20();petPanel20()}});
}
function petPanel20(){
  const e=$('ptPanel');if(!e)return;
  if(PS20.mode==='food'){
    e.innerHTML=`<p class="pt-hint">Toque num prato ou arraste até a boca do Perseus.</p><div class="pt-food">${Object.entries(FOOD20).map(([k,f])=>{const cd=!f.p&&(Number(PET.cd['food_'+k])||0)>Date.now();return`<button type="button" class="pt-fd" data-food="${k}" ${f.p>PET.coins||cd?'aria-disabled="true"':''}><span class="pt-fi" aria-hidden="true">${f.ico}</span><b>${f.n}</b><span class="sub">${f.dsc}</span><span class="pt-price">${f.p?`🪙 ${f.p}`:cd?'⏳ enchendo':'Grátis'}</span></button>`}).join('')}</div>`;
    $$('[data-food]',e).forEach(b=>foodDrag20(b,b.dataset.food));
  }else if(PS20.mode==='bath'){
    e.innerHTML=`<p class="pt-hint">Esfregue o sabonete ou a esponja no Perseus para fazer bolhas. Depois enxágue tudo com o chuveiro.</p><div class="pt-tools" role="radiogroup" aria-label="Ferramenta do banho">${[['soap','🧼','Sabonete'],['sponge','🧽','Esponja'],['shower','🚿','Chuveiro']].map(([k,i,n])=>`<button type="button" role="radio" aria-checked="${PS20.tool===k}" class="pt-tool${PS20.tool===k?' on':''}" data-tool="${k}"><span aria-hidden="true">${i}</span>${n}</button>`).join('')}</div><p class="pt-hint sub" id="ptBathInfo"></p>`;
    $$('[data-tool]',e).forEach(b=>b.onclick=()=>{PS20.tool=b.dataset.tool;petPanel20()});
  }else{
    e.innerHTML=`<p class="pt-hint">${PS20.sleep?'💤 O Perseus está cochilando e recuperando Energia. Toque no abajur para acordá-lo.':'Toque no Perseus para ele falar. Passe o dedo ou o mouse nele para fazer carinho. O abajur ao lado põe ele para dormir.'}</p><p class="pt-hint sub">Mini-games do Arcade também deixam o Perseus feliz e pagam Óbolos.</p>`;
  }
}
function foodDrag20(btn,id){
  let st=null;
  btn.addEventListener('pointerdown',e=>{st={x:e.clientX,y:e.clientY,g:null,id:e.pointerId};try{btn.setPointerCapture(e.pointerId)}catch(x){}});
  btn.addEventListener('pointermove',e=>{if(!st)return;if(!st.g&&Math.hypot(e.clientX-st.x,e.clientY-st.y)>12){st.g=document.createElement('div');st.g.className='pt-ghost';st.g.textContent=FOOD20[id].ico;document.body.append(st.g)}
    if(st.g){st.g.style.left=e.clientX+'px';st.g.style.top=e.clientY+'px'}});
  const end=e=>{if(!st)return;const s=st;st=null;if(s.g){s.g.remove();const cv=$('ptCv');if(cv){const r=cv.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)petFeed20(id)}}else if(e.type==='pointerup')petFeed20(id)};
  btn.addEventListener('pointerup',end);btn.addEventListener('pointercancel',end);
  btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();petFeed20(id)}});
}

/* ===================== 🛍 Loja de Visual ===================== */
function owned20(cat,k){return!!PET.own[cat]?.[k]}
function shopHtml20(){
  const sec=cat=>{const S=SHOP20[cat];return`<section class="pt-shop-sec"><h3>${S.t}</h3><div class="pt-shop">${Object.entries(S.items).map(([k,it])=>{const own=owned20(cat,k),eq=PET.eq[cat]===k;
    return`<article class="pt-item${eq?' eq':''}"><canvas class="pt-prev" width="160" height="${cat==='bg'?110:160}" data-prev="${cat}|${k}" aria-hidden="true"></canvas><div class="pt-itx"><b>${it.ico} ${esc(it.n)}</b><span class="sub">${esc(it.d)}</span></div>
      <button type="button" class="btn small ${own||it.excl?'':'primary'}" data-buy="${cat}|${k}" ${!own&&it.excl?'disabled':!own&&it.p>PET.coins?'aria-disabled="true"':''}>${eq?(cat==='ht'||cat==='ac'?'Tirar':'✓ Equipado'):own?'Equipar':it.excl?esc(it.excl):`Comprar · 🪙 ${it.p}`}</button></article>`}).join('')}</div></section>`};
  return`<div class="pt-shopwrap"><p class="pt-hint">Gaste Óbolos em visuais para o seu Perseus. A pelagem e o chapéu aparecem no seu gato dentro dos mini-games.</p>${['sk','ht','ac','bg'].map(sec).join('')}</div>`;
}
function shopBind20(){
  $$('[data-prev]').forEach(cv=>{const [cat,k]=cv.dataset.prev.split('|'),x=cv.getContext('2d');
    if(cat==='bg'){x.save();x.scale(160/PW20,110/PH20*1.0);drawBg20(x,k,PW20,PH20,1,true);x.restore();const im=petImg20(PET.eq,-1);if(im)x.drawImage(im,48,30,64,64);return}
    const eq={...PET.eq,[cat]:k};const draw=()=>{const im=petImg20(eq,-1);x.clearRect(0,0,160,160);if(im)x.drawImage(im,8,8,144,144)};if(SPR.ok)draw();else setTimeout(draw,400)});
  $$('[data-buy]').forEach(b=>b.onclick=()=>{const [cat,k]=b.dataset.buy.split('|'),it=SHOP20[cat].items[k];
    if(!owned20(cat,k)){if(it.excl)return;if(PET.coins<it.p){toast(`🪙 Faltam ${it.p-PET.coins} Óbolos para ${it.n}.`);fx5('error');return}
      PET.coins-=it.p;PET.own[cat][k]=1;PET.st.buys++;PET.eq[cat]=k;fx5('buy20');if(cat!=='bg')setTimeout(()=>T3.perseusVoz?.veste(cat,k),220);toast(`🛍 ${it.n} é seu! Já está equipado.`);
      petReact20('party',2200);const bought=['sk','ht','ac','bg'].reduce((n,c)=>n+Object.keys(PET.own[c]).filter(q=>SHOP20[c].items[q]?.p>0).length,0);if(bought>=5)try{achieve('estilo')}catch(e){}}
    else if(PET.eq[cat]===k){if(cat==='ht'||cat==='ac'){PET.eq[cat]='';T3.perseusVoz?.veste(cat,'')}}else{PET.eq[cat]=k;PS20.bounce=1;if(cat==='bg'||!T3.perseusVoz)fx5('confirm');else T3.perseusVoz.veste(cat,k)}
    petSave20(true);petRender20()});
}

/* ===================== 🏆 Conquistas ===================== */
Object.assign(ACH,{
  banho:{ico:'🛁',n:'Gato Cheiroso',d:'Dê 5 banhos completos no Perseus (bolhas e enxágue).'},
  chef:{ico:'🍖',n:'Chef do Véu',d:'Alimente o Perseus 20 vezes.'},
  carinho:{ico:'💜',n:'Ronronar Eterno',d:'Faça muito carinho: 300 afagos no Perseus.'},
  sono:{ico:'💤',n:'Guardião do Sono',d:'Deixe o Perseus dormir até a Energia encher.'},
  cuidado:{ico:'🐱',n:'Melhor Amigo',d:'Deixe as 4 barras do Perseus acima de 90%.'},
  estilo:{ico:'🎩',n:'Fashionista Astral',d:'Compre 5 itens na Loja de Visual.'},
  rico:{ico:'🪙',n:'Tesouro de Óbolos',d:'Junte 500 Óbolos de uma vez.',secret:true},
  sudoku:{ico:'🔢',n:'Mente Teosófica',d:'Resolva um Sudoku Teosófico no Difícil ou no Pesadelo.'},
  corredor:{ico:'🦖',n:'Corredor do Vazio',d:'Corra 1500 m no Corredor do Vazio.'},
  blast:{ico:'🧱',n:'Explosão Astral',d:'Faça um combo x4 no Block Blast Astral.'},
});
const REW20={gato:80,inabalavel:100,mente:80,dedo:60,rico:60,guardiao:50,ascensao:40,asas:40,combo:40,cuidado:40,sudoku:40,corredor:40,blast:40,vicio:50,estilo:30};
const achRew20=k=>REW20[k]||25;
const stA20=k=>{arcLoad();return Number(ARC.stats[k])||0};
const PROG20={
  vicio:()=>[stA20('played'),25],dedo:()=>[stA20('clicks'),1000],asas:()=>[PET?.best?.voo||0,20],ascensao:()=>[PET?.best?.salto||0,2000],
  banho:()=>[PET?.st.baths||0,5],chef:()=>[PET?.st.feeds||0,20],carinho:()=>[PET?.st.pet||0,300],corredor:()=>[PET?.best?.runner||0,1500],
  estilo:()=>[['sk','ht','ac','bg'].reduce((n,c)=>n+Object.keys(PET?.own?.[c]||{}).filter(q=>SHOP20[c].items[q]?.p>0).length,0),5],
  rico:()=>[PET?.coins||0,500],cuidado:()=>[Math.min(...['f','h','d','e'].map(k=>Math.round(PET?.bars[k]||0))),90],
};
/* toda conquista nova paga Óbolos (uma vez só por conquista) */
const _ach20=achieve;
achieve=function(id){const r=_ach20.apply(this,arguments);if(r){try{petLoad20();if(!PET.paid[id]){PET.paid[id]=1;petEarn20(achRew20(id),'conquista '+(ACH[id]?.n||''))}}catch(e){}}return r};
T3.achieve=achieve;
achOpen=function(){petOpen20('ach')};
function achHtml20(){
  arcLoad();const keys=Object.keys(ACH),got=keys.filter(k=>ARC.ach[k]),earned=got.reduce((n,k)=>n+achRew20(k),0),f=PS20.achF,V=PS20.achV||'vitrine';
  const list=keys.filter(k=>f==='all'||(f==='got'?ARC.ach[k]:!ARC.ach[k])).sort((a,b)=>(!!ARC.ach[b]-!!ARC.ach[a])||((PROG20[b]?.()[0]/PROG20[b]?.()[1]||0)-(PROG20[a]?.()[0]/PROG20[a]?.()[1]||0)));
  const info=k=>{const a=ACH[k],ok=!!ARC.ach[k],hide=!!a.secret&&!ok,pr=!ok&&!hide&&PROG20[k]?PROG20[k]():null,pc=pr?clamp12(Math.floor(100*pr[0]/pr[1]),0,99):ok?100:0;return{a,ok,hide,pr,pc}};
  const selK=PS20.achSel&&ACH[PS20.achSel]?PS20.achSel:(got[got.length-1]||keys[0]);
  const pct=Math.round(100*got.length/Math.max(1,keys.length));
  const sum=`<div class="pt-achsum"><div class="pt-ring" style="--p:${pct}" role="meter" aria-label="Conquistas desbloqueadas" aria-valuenow="${got.length}" aria-valuemin="0" aria-valuemax="${keys.length}"><span><b>${got.length}</b><small>de ${keys.length}</small></span></div><div class="pt-achtx"><b>${pct}% da coleção</b><span class="sub">🪙 ${earned} Óbolos ganhos com conquistas</span></div></div>`;
  const filt=`<div class="pt-filt pt-filt2" role="radiogroup" aria-label="Filtrar conquistas">${[['all','Todas'],['got','Desbloqueadas'],['lock','Bloqueadas']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${f===k}" class="pt-chip${f===k?' on':''}" data-achf="${k}">${l}</button>`).join('')}<span class="pt-spacer" aria-hidden="true"></span>${[['vitrine','🏅 Vitrine'],['lista','📋 Lista']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${V===k}" class="pt-chip${V===k?' on':''}" data-achv="${k}">${l}</button>`).join('')}</div>`;
  const medal=k=>{const I=info(k);return`<button type="button" class="pt-medal${I.ok?' got':''}${I.hide?' secret':''}${selK===k?' on':''}" data-achsel="${k}" aria-pressed="${selK===k}" aria-label="${I.hide?'Conquista secreta':esc(I.a.n)}${I.ok?' (desbloqueada)':' (bloqueada)'}"><span class="pt-mwrap"><span class="pt-mico" aria-hidden="true">${I.hide?'❔':I.a.ico}</span>${I.ok?'':'<span class="pt-lock" aria-hidden="true">🔒</span>'}</span><span class="pt-mname">${I.hide?'???':esc(I.a.n)}</span>${I.pr?`<i class="pt-mbar" aria-hidden="true"><em style="width:${I.pc}%"></em></i>`:''}</button>`};
  const I=info(selK),det=`<div class="pt-detail${I.ok?' got':''}" aria-live="polite"><div class="pt-dico" aria-hidden="true">${I.hide?'❔':I.a.ico}</div><div class="pt-dtx"><small>${I.ok?'🏆 Desbloqueada em '+new Date(ARC.ach[selK]).toLocaleDateString('pt-BR'):I.hide?'Conquista secreta':'🔒 Ainda bloqueada'}</small><b>${I.hide?'Conquista secreta':esc(I.a.n)}</b><span class="sub">${I.hide?'Descubra jogando.':esc(I.a.d)}</span>${I.pr?`<span class="pt-acprog" role="meter" aria-label="Progresso" aria-valuenow="${I.pc}" aria-valuemin="0" aria-valuemax="100"><em style="width:${I.pc}%"></em></span><span class="pt-acn">${Math.min(I.pr[0],I.pr[1]).toLocaleString('pt-BR')} / ${I.pr[1].toLocaleString('pt-BR')}</span>`:''}</div><span class="pt-rew">🪙 ${achRew20(selK)}<span class="sub">${I.ok?'recebidos':'ao desbloquear'}</span></span></div>`;
  const body=!list.length?'<p class="pt-hint">Nenhuma conquista neste filtro.</p>':V==='vitrine'
    ?`<div class="pt-case" role="group" aria-label="Vitrine de conquistas">${list.map(medal).join('')}</div>`
    :`<ul class="pt-achgrid">${list.map(k=>{const I=info(k);return`<li class="pt-ac${I.ok?' got':''}"><span class="pt-acico" aria-hidden="true">${I.ok?I.a.ico:I.hide?'❔':'🔒'}</span><div class="pt-actx"><b>${I.hide?'Conquista secreta':esc(I.a.n)}</b><span class="sub">${I.hide?'Descubra jogando.':esc(I.a.d)}</span>${I.pr?`<span class="pt-acprog" role="meter" aria-label="Progresso" aria-valuenow="${I.pc}" aria-valuemin="0" aria-valuemax="100"><em style="width:${I.pc}%"></em></span><span class="pt-acn">${Math.min(I.pr[0],I.pr[1]).toLocaleString('pt-BR')} / ${I.pr[1].toLocaleString('pt-BR')}</span>`:''}</div><span class="pt-rew">${I.ok?`<span class="pt-trophy" aria-hidden="true">🏆</span><span class="sub">${new Date(ARC.ach[k]).toLocaleDateString('pt-BR')}</span>`:`🪙 ${achRew20(k)}`}</span></li>`}).join('')}</ul>`;
  return`<div class="pt-ach">${sum}${filt}${V==='vitrine'&&list.length?det:''}${body}</div>`;
}
function achBind20(){$$('[data-achf]').forEach(b=>b.onclick=()=>{PS20.achF=b.dataset.achf;petRender20()});$$('[data-achv]').forEach(b=>b.onclick=()=>{PS20.achV=b.dataset.achv;petRender20()});$$('[data-achsel]').forEach(b=>b.onclick=()=>{PS20.achSel=b.dataset.achsel;petRender20()})}
function achRender20(){if(MG.view==='pet'&&PS20.tab==='ach'){const b=$('ptBody');if(b){b.innerHTML=achHtml20();achBind20()}}}
{const _ar20=achRender;achRender=function(){try{_ar20()}catch(e){}achRender20()}}

/* ===================== 📊 Ranking da Mesa ===================== */
function rankRows20(){
  petLoad20();const me=uid3(),rows=[];
  (chars3()||[]).filter(c=>c.ownerId&&!gmChar6(c)).forEach(c=>{const d=d14(c),p=c.ownerId===me?PET:(d.perseus||(d.pt&&d.pt.bars?d.pt:null));
    rows.push({u:c.ownerId,n:nm(c)||d.name||'?',ap:Math.round(p?.ap||0),lv:p?petLvl20(p):0,avg:p?petAvg20(p):0,ach:Object.keys(d.achievements||{}).filter(k=>ACH[k]).length,me:c.ownerId===me,has:!!p})});
  if(!rows.some(r=>r.me)){arcLoad();rows.push({u:me,n:mgName(),ap:Math.round(PET.ap||0),lv:petLvl20(PET),avg:petAvg20(PET),ach:Object.keys(ARC.ach||{}).filter(k=>ACH[k]).length,me:true,has:true})}
  rows.forEach(r=>{r.care=r.lv*10+Math.round(r.avg/10);r.total=r.ap+r.care*5+r.ach*20});
  const s=PS20.rkSort;rows.sort((a,b)=>(b[s]-a[s])||(b.total-a.total));return rows;
}
function rankHtml20(){
  const rows=rankRows20(),mx=k=>Math.max(1,...rows.map(r=>r[k]));
  const head=[['total','Geral'],['ap','🕹 Mini-games'],['care','🐱 Cuidado'],['ach','🏆 Conquistas']];
  return`<div class="pt-rank"><div class="pt-filt" role="radiogroup" aria-label="Ordenar ranking">${head.map(([k,l])=>`<button type="button" role="radio" aria-checked="${PS20.rkSort===k}" class="pt-chip${PS20.rkSort===k?' on':''}" data-rks="${k}">${l}</button>`).join('')}</div>
    <ol class="pt-rk">${rows.map((r,i)=>`<li class="${r.me?'me':''}"><span class="pt-pos">${i<3?['🥇','🥈','🥉'][i]:i+1}</span><div class="pt-rkn"><b>${esc(r.n)}${r.me?' <span class="sub">(você)</span>':''}</b>${r.has?'':'<span class="sub">Ainda não visitou o Perseus</span>'}</div>
      <div class="pt-rkc"><span title="Pontos do Arcade">🕹 <b>${r.ap.toLocaleString('pt-BR')}</b></span><i class="pt-rkb"><em style="width:${Math.round(100*r.ap/mx('ap'))}%"></em></i></div>
      <div class="pt-rkc"><span title="Nível de cuidado com o Perseus">🐱 <b>Nv ${r.lv}</b> · ${r.avg}%</span><i class="pt-rkb care"><em style="width:${Math.round(100*r.care/mx('care'))}%"></em></i></div>
      <div class="pt-rkc"><span title="Conquistas">🏆 <b>${r.ach}</b></span><i class="pt-rkb ach"><em style="width:${Math.round(100*r.ach/Math.max(1,Object.keys(ACH).length))}%"></em></i></div></li>`).join('')}</ol>
    <p class="pt-hint sub">Pontos do Arcade: 10 por partida, +15 por vitória e +10 por recorde pessoal. Cuidado sobe com comida, banho, carinho e cochilos.</p>
    <div class="mg-board" id="mgBoardHub"></div></div>`;
}
function rankBind20(){$$('[data-rks]').forEach(b=>b.onclick=()=>{PS20.rkSort=b.dataset.rks;petRender20()});boardRender()}

/* ===================== ligação com o Arcade e o Intervalo ===================== */
/* fim de partida: Óbolos, pontos do ranking, recorde pessoal e diversão */
const _mso20=mgShowOver;
mgShowOver=function(res){
  const out=_mso20.apply(this,arguments);
  try{const r=MG.room,mine=(res.rows||[]).find(q=>q.u===uid3());
    if(r&&mine){petLoad20();const g=r.g,s=Number(mine.s)||0,rec=s>0&&s>(Number(PET.best[g])||0);
      if(rec)PET.best[g]=s;const zero=s<=0&&!mine.w,pts=zero?2:10+(mine.w?15:0)+(rec?10:0);PET.ap=(PET.ap||0)+pts;PET.st.games++;
      petGain20('d',zero?4:12);petGain20('e',-5);petGain20('f',-3);
      const coins=zero?1:4+(mine.w?6:0)+(rec?5:0);petEarn20(coins,mine.w?'vitória no Arcade':rec?'recorde pessoal':'partida no Arcade');
      petSave20(true);
      const e=$('mgOver')?.querySelector('.mg-ocard h3');if(e&&!e.parentElement.querySelector('.pt-earn'))e.insertAdjacentHTML('afterend',`<p class="pt-earn">🪙 +${coins} Óbolos · 🕹 +${pts} pontos${rec?' · recorde pessoal!':''}</p>`);
    }}catch(e){console.warn('[T20] fim de partida',e)}
  return out;
};
const _mgc20=mgClose;
mgClose=function(){cancelAnimationFrame(PS20.raf);PS20.raf=0;if(PET&&PS20.sleep)PS20.sleep=false;PS20.mode='';PS20.bubbles=[];if(PET)petSave20(true);return _mgc20.apply(this,arguments)};
T3.mgClose=mgClose;
/* sair do Arcade para o saguão antigo (hoje a Vila) para o laço do quarto */
const _hub20=mgHub;
mgHub=function(){
  cancelAnimationFrame(PS20.raf);PS20.raf=0;PS20.mode='';
  return _hub20.apply(this,arguments);
};
/* mgBack a partir do Perseus volta à Vila */
const _mgb20=mgBack;mgBack=function(){if(MG.view==='pet'){mgHub();return}return _mgb20.apply(this,arguments)};
T3.mgBack=mgBack;
T3.sprOf=ci=>spr(ci);

