/* ==========================================================================
   TULPA · VILA 3.0 (sob demanda, com a Vila, pelo js/60d)
   Dia, pôr do sol e noite · mascotes que seguem o Perseus · eventos
   relâmpago no Intervalo · álbum de selos que libera títulos.
   Tudo é visual ou gasta/ganha só Óbolos (por petTx20). Nada toca regra do
   RPG, estado da mesa ou banco. Liga-se ao js/60zq por T3.vila3.
   IIFE: publica só T3.vila3.
   ========================================================================== */
(()=>{
'use strict';
if(window.__vila3)return;window.__vila3=true;

const TAU=Math.PI*2;
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const lsg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
const lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pet=()=>{try{petLoad20();return PET}catch(e){return null}};
const v3=p=>{p=p||PET;const o=p.v3&&typeof p.v3==='object'?p.v3:(p.v3={});o.pets=o.pets||{};o.pet=o.pet||'';o.st=o.st||{};o.ev=o.ev||{};return o};

/* ===================== hora do dia ===================== */
const HORAS=[['auto','🕒 Automático'],['manha','🌤 Manhã'],['tarde','🌇 Tarde'],['noite','🌙 Noite']];
const modo=()=>{const m=lsg('tulpa_vila_hora','auto');return HORAS.some(x=>x[0]===m)?m:'auto'};
/* lida a cada quadro: guarda por 1 s (o localStorage não pode ser consultado 60 vezes por segundo) */
let horaV='',horaT=-1e9;
const hora=d=>{if(d)return horaDe(d);const n=performance.now();if(n-horaT>1000){horaT=n;horaV=horaDe(new Date())}return horaV};
const horaDe=d=>{const m=modo();if(m!=='auto')return m;const n=d.getHours();return n>=6&&n<16?'manha':n>=16&&n<19?'tarde':'noite'};
const setModo=m=>{lss('tulpa_vila_hora',m);horaT=-1e9;hud()};

/* luzes: postes (só desenho, sem colisão), janelas e portas */
const POSTES=[[600,640],[1330,640],[760,1080],[1440,1080],[300,640],[1950,640],[1100,1180]];
/* um clarão pronto por cor, só carimbado depois: criar gradiente por luz e por quadro pesava no celular */
const GLOW=new Map();
function glow(x,a,b,r,rgb,al){
  let c=GLOW.get(rgb);
  if(!c){c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),g=q.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(1,'rgba('+rgb+',0)');q.fillStyle=g;q.fillRect(0,0,128,128);GLOW.set(rgb,c)}
  const o=x.globalAlpha;x.globalAlpha=o*clamp(al,0,1);x.drawImage(c,a-r,b-r,r*2,r*2);x.globalAlpha=o;
}
function posts(x,list){
  const art=T3.vilaCena&&T3.vilaCena.ready()?T3.vilaCena:null;
  POSTES.forEach(([a,b])=>list.push({y:b,f(){if(art){art.obj(x,'poste',a,b);return}x.fillStyle='rgba(20,12,30,.25)';x.beginPath();x.ellipse(a,b+2,16,6,0,0,TAU);x.fill();x.fillStyle='#2b2136';x.fillRect(a-4,b-92,8,94);x.fillStyle=hora()==='manha'?'#cfc2a0':'#ffd978';x.beginPath();x.roundRect?x.roundRect(a-11,b-112,22,24,6):x.rect(a-11,b-112,22,24);x.fill();x.strokeStyle='#1b1226';x.lineWidth=3;x.stroke()}}));
}
function sky(x,sc,t,cx,cy,vw,vh){
  const hr=hora();if(hr==='manha')return;
  const out=sc.id==='vila',noite=hr==='noite';
  x.save();
  if(out){x.globalCompositeOperation='multiply';x.fillStyle=noite?(T3.vilaCena&&T3.vilaCena.ready()?'#969fd2':'#7d86bd'):'#ffd2ac';x.fillRect(cx,cy,vw,vh)}
  x.globalCompositeOperation='lighter';
  const warm='255,196,102',vis=(a,b,r)=>a>cx-r&&a<cx+vw+r&&b>cy-r&&b<cy+vh+r;
  if(out){
    POSTES.forEach(([a,b],i)=>{if(!vis(a,b-50,180))return;const f=quieto()?0:Math.sin(t*2.3+i)*.025;glow(x,a,b-100,noite?130:80,warm,(noite?.4:.18)+f);glow(x,a,b,noite?90:50,warm,noite?.2:.08)});
    sc.objs.forEach(o=>{const s=o.solid;if(!s||!s.w||!o.door||!vis(s.x+s.w/2,s.y+s.h/2,s.w))return;const m=s.x+s.w/2,wy=s.y+s.h-68;[-1,1].forEach(k=>glow(x,m+k*s.w*.3,wy,noite?64:40,warm,noite?.5:.22));glow(x,o.door[0],s.y+s.h-20,noite?70:36,warm,noite?.28:.1)});
    /* vaga-lumes */
    const n=Math.round((noite?34:12)*(window.tulpaQF??1));
    for(let i=0;i<n;i++){const w=quieto()?0:t,a=((i*397)%sc.w)+Math.sin(w*.35+i*1.7)*46,b=((i*613)%sc.h)+Math.cos(w*.27+i*2.3)*34;if(a<cx-20||a>cx+vw+20||b<cy-20||b>cy+vh+20)continue;
      const al=quieto()?.7:.35+.55*Math.max(0,Math.sin(t*1.6+i*3.1));glow(x,a,b,11,'196,255,128',al);x.fillStyle='rgba(240,255,200,'+al+')';x.fillRect(a-1.5,b-1.5,3,3)}
  }else if(noite){glow(x,cx+vw/2,cy+vh/2,Math.max(vw,vh)*.6,'90,70,160',.12)}
  x.restore();
}

/* ===================== mascotes ===================== */
const PETS={
  sombra:{n:'Gato Sombra',ico:'🐈‍⬛',p:220,d:'Anda sem fazer barulho. Quase sempre.'},
  tulpa:{n:'Mini-Tulpa Luminosa',ico:'✨',p:300,d:'Um pensamento pequeno que ganhou luz própria.'},
  corvo:{n:'Corvo da D.S.I.',ico:'🐦‍⬛',p:260,d:'Observa tudo e finge que não anota.'},
  fogo:{n:'Fogo-Fátuo',ico:'🔥',p:350,d:'Grátis com 5 medalhas do Arcade.',free:()=>medalhas()>=5},
  coelho:{n:'Coelho da Sorte',ico:'🐇',p:320,d:'Grátis depois de 7 dias seguidos de visita ou 10 selos.',free:()=>streak()>=7||stampsGot().length>=10}
};
const medalhas=()=>{try{return T3.medalhas?T3.medalhas.medals():0}catch(e){return 0}};
const streak=()=>{try{pet();return Number(x30().login?.streak||0)}catch(e){return 0}};
const owned=id=>{const p=pet();return!!p&&(!!v3(p).pets[id]||!!PETS[id]?.free?.())};
const myPet=()=>{const p=pet();const id=p?v3(p).pet:'';return PETS[id]&&owned(id)?id:''};
const price=id=>{const e=eventNow();return e&&e.type==='desconto'?Math.ceil(PETS[id].p*.7):PETS[id].p};
async function buyOrEquip(id){
  if(!PETS[id])return false;let msg='';
  const ok=await petTx20(p=>{
    const o=v3(p);
    if(!o.pets[id]){
      if(PETS[id].free?.())o.pets[id]=1;
      else{const c=price(id);if(p.coins<c){msg='🪙 Faltam '+(c-p.coins)+' Óbolos.';return false}p.coins-=c;o.pets[id]=1;msg='🐾 '+PETS[id].n+' agora anda com você!'}
      o.pet=id;
    }else o.pet=o.pet===id?'':id;
  });
  if(msg)toast(msg);if(ok!==false){try{fx5('buy20')}catch(e){}}
  return ok!==false;
}
const TRAIL=new Map();
function drawPet(x,id,a,b,t,face,hop){
  const bob=quieto()?0:Math.sin(t*3)*3,j=hop>0&&!quieto()?Math.abs(Math.sin(hop*9))*18:0;
  x.save();x.translate(a,b);
  x.fillStyle='rgba(20,12,30,.28)';x.beginPath();x.ellipse(0,2,17,6,0,0,TAU);x.fill();
  x.translate(0,-j);x.scale(face<0?-1:1,1);x.lineWidth=2.5;x.strokeStyle='#1b1226';x.lineJoin='round';
  const el=(cx,cy,rx,ry,f,s=true)=>{x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,TAU);x.fillStyle=f;x.fill();s&&x.stroke()};
  const tri=(p,f)=>{x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[2],p[3]);x.lineTo(p[4],p[5]);x.closePath();x.fillStyle=f;x.fill();x.stroke()};
  if(id==='sombra'){
    x.beginPath();x.moveTo(-14,-12);x.quadraticCurveTo(-30,-18-bob,-24,-34-bob);x.lineWidth=6;x.strokeStyle='#2b2238';x.stroke();x.lineWidth=2.5;x.strokeStyle='#1b1226';
    el(-2,-12,15,11,'#2b2238');el(9,-25,11,10,'#2b2238');tri([2,-30,1,-44,10,-34],'#2b2238');tri([12,-34,19,-43,19,-29],'#2b2238');
    el(6,-26,2.4,3,'#ffd36b',false);el(14,-26,2.4,3,'#ffd36b',false);
  }else if(id==='tulpa'){
    glow(x,0,-30+bob,34,'160,220,255',.5);el(0,-30+bob,13,14,'#d7f2ff');tri([-9,-40+bob,-8,-54+bob,0,-43+bob],'#d7f2ff');tri([9,-40+bob,8,-54+bob,0,-43+bob],'#d7f2ff');
    el(-5,-31+bob,2.2,3,'#2a3a66',false);el(5,-31+bob,2.2,3,'#2a3a66',false);x.beginPath();x.arc(0,-25+bob,3,0,Math.PI);x.stroke();
  }else if(id==='corvo'){
    el(-2,-18,15,11,'#1d1a29');tri([-14,-20,-30,-12,-14,-10],'#1d1a29');el(11,-29,9,8.5,'#1d1a29');tri([18,-31,31,-27,18,-25],'#e0a93a');el(13,-31,2.2,2.2,'#fff',false);
    tri([-8,-22,6,-16,-12,-6+bob],'#2f2a42');x.beginPath();x.moveTo(-5,-8);x.lineTo(-5,0);x.moveTo(4,-8);x.lineTo(4,0);x.stroke();
  }else if(id==='fogo'){
    glow(x,0,-28+bob,38,'255,170,80',.55);const f=quieto()?0:Math.sin(t*9)*3;
    x.beginPath();x.moveTo(f,-52+bob);x.bezierCurveTo(18,-32+bob,15,-14+bob,0,-14+bob);x.bezierCurveTo(-15,-14+bob,-18,-32+bob,f,-52+bob);x.fillStyle='#ff9b3d';x.fill();x.stroke();
    el(0,-23+bob,6,8,'#ffe9a8',false);el(-3,-25+bob,1.8,2.4,'#5a2400',false);el(3,-25+bob,1.8,2.4,'#5a2400',false);
  }else{
    el(-3,-12,14,11,'#f4efe6');el(9,-24,10,9,'#f4efe6');el(5,-41+bob/2,3.6,11,'#f4efe6');el(13,-40+bob/2,3.6,11,'#f4efe6');el(5,-41+bob/2,1.4,7,'#ff9bb8',false);el(13,-40+bob/2,1.4,7,'#ff9bb8',false);
    el(12,-25,2,2.6,'#3a2230',false);el(18,-21,2,1.6,'#ff7d9c',false);el(-17,-14,5,5,'#fff');
  }
  x.restore();
}
/* o mascote persegue um ponto atrás do dono; reage a falas e emotes */
function petFor(c,dt,now){
  const key=c.u||'';let s=TRAIL.get(key);
  const bx=c.x+(c.dir==='left'?46:c.dir==='right'?-46:-38),by=c.y+(c.dir==='up'?30:c.dir==='down'?-14:6);
  if(!s){s={x:bx,y:by,face:1,say:'',hop:0};TRAIL.set(key,s)}
  if(Math.hypot(bx-s.x,by-s.y)>500){s.x=bx;s.y=by}
  const k=1-Math.exp(-dt*3.2),dx=bx-s.x,dy=by-s.y;s.x+=dx*k;s.y+=dy*k;if(Math.abs(dx)>4)s.face=dx<0?-1:1;
  const say=c.say||'';if(say&&say!==s.say)s.hop=1.4;s.say=say;if(s.hop>0)s.hop-=dt;
  return s;
}

/* ===================== selos e títulos ===================== */
const ach=id=>{try{arcLoad();return!!(ARC.ach&&ARC.ach[id])}catch(e){return false}};
const dojoXp=()=>{try{return Number(JSON.parse(localStorage.getItem('tulpa_dojo_'+(uid3()||'anon'))||'{}').xp)||0}catch(e){return 0}};
const STAMPS=[
  {id:'cacador',ico:'📡',n:'Caçador de Interferências',d:'Resolva um caso no Sinal de Interferência.',ok:()=>ach('si_primeiro'),tt:'cacador'},
  {id:'dojo',ico:'🥋',n:'Mestre do Dojo',d:'Chegue a Mestre do Véu no Dojo (500 XP).',ok:()=>dojoXp()>=500,tt:'mdojo'},
  {id:'obolos',ico:'🪙',n:'Rei dos Óbolos',d:'Tenha 1.000 Óbolos ao mesmo tempo.',ok:()=>(pet()?.coins||0)>=1000,tt:'robolos'},
  {id:'ritmo',ico:'🎼',n:'Maestria Rítmica',d:'Tire S no Ritmo da Ressonância.',ok:()=>ach('rt_s'),tt:'maestria'},
  {id:'arena',ico:'⚔',n:'Sobrevivente da Arena',d:'Derrube um chefe na Arena Elemental.',ok:()=>ach('ar_chefe'),tt:'sobrevivente'},
  {id:'vinte',ico:'🃏',n:'Vinte e Um Exato',d:'Feche 21 em cheio no 21 da Interferência.',ok:()=>ach('vt_exato')},
  {id:'integro',ico:'🧠',n:'Mente no Lugar',d:'Feche um caso do Sinal quase sem se abalar.',ok:()=>ach('si_integro')},
  {id:'sinergia',ico:'✴',n:'Cinco em Um',d:'Faça uma sinergia na Arena.',ok:()=>ach('ar_sinergia')},
  {id:'combo',ico:'🔥',n:'Febre da Ressonância',d:'Entre em Ressonância no jogo de ritmo.',ok:()=>ach('rt_febre')},
  {id:'medalhas',ico:'🏅',n:'Colecionador de Medalhas',d:'Junte 10 medalhas no Arcade.',ok:()=>medalhas()>=10},
  {id:'mascote',ico:'🐾',n:'Companhia',d:'Adote um mascote.',ok:()=>Object.keys(v3(pet()).pets).length>0},
  {id:'bicharada',ico:'🦜',n:'Bicharada',d:'Tenha três mascotes.',ok:()=>Object.keys(v3(pet()).pets).length>=3},
  {id:'chuva',ico:'🌟',n:'Mão Rápida',d:'Pegue uma moeda de uma Chuva de Óbolos.',ok:()=>!!v3(pet()).chuva},
  {id:'bau',ico:'🎁',n:'Caça-Tesouro',d:'Abra um Baú Misterioso.',ok:()=>!!v3(pet()).bau},
  {id:'mesa',ico:'🎰',n:'Dono da Mesa',d:'Leve o pote de uma Mesa PvP da Casa de Apostas.',ok:()=>Number(x30().n_pvpwin)>0},
  {id:'sessao',ico:'🕯',n:'Presença na Sessão',d:'Passe pela Vila durante um Intervalo da sessão.',ok:()=>paused()}
];
const stampsGot=()=>{const p=pet();return p?Object.keys(v3(p).st):[]};
/* guarda selos novos e libera os títulos (grátis, sem trocar o que está em uso) */
async function claim(silent){
  const p=pet();if(!p)return[];
  const novos=STAMPS.filter(s=>{if(v3(p).st[s.id])return false;try{return s.ok()}catch(e){return false}});
  if(!novos.length)return[];
  await petTx20(q=>{const o=v3(q);let any=false;novos.forEach(s=>{if(o.st[s.id])return;o.st[s.id]=1;any=true;if(s.tt){const c=x30().cos;c.own.tt[s.tt]=1}});return any?undefined:false});
  if(!silent)novos.forEach(s=>toast('📔 Selo novo: '+s.n+(s.tt?' · título liberado':'')));
  return novos.map(s=>s.id);
}
const myTitle=()=>{try{const k=x30().cos.eq.tt;return TT30[k]?k:''}catch(e){return''}};

/* ===================== eventos relâmpago (Intervalo) ===================== */
const SLOT=5*60e3,LIVE=75e3;
const seed=s=>{let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619)}return n>>>0};
const EVS={chuva:'Chuva de Óbolos na Praça',bau:'Um baú misterioso apareceu na Praça',desconto:'Mascotes com 30% de desconto por pouco tempo'};
let forced=null;
const paused=()=>{try{const p=M6.state.pause;return p===true||!!p?.on}catch(e){return false}};
function eventNow(now=Date.now()){
  if(forced&&now<forced.end)return forced;
  if(!paused())return null;
  const slot=Math.floor(now/SLOT),off=now-slot*SLOT;if(off>LIVE)return null;
  const s=seed((camp3()?.id||'')+':'+slot);
  return{type:['chuva','bau','desconto'][s%3],slot:String(slot),end:slot*SLOT+LIVE,seed:s};
}
const rng=n=>()=>(n=(Math.imul(n^(n>>>15),2246822519)+3266489917)>>>0)/4294967296;
const EV={key:'',coins:[],chest:null,gain:0,busy:false};
/* ponto andável da Praça: nada nasce dentro de fonte, árvore ou casa */
function livre(sc,r,x0,y0,w,h){let x=x0+w/2,y=y0+h/2;for(let i=0;i<40;i++){x=x0+r()*w;y=y0+r()*h;if(!T3.vilaKit.blockedAt(sc,x,y))break}return{x,y}}
function eventPrep(e,sc){
  const key=e.type+e.slot;if(EV.key===key)return;EV.key=key;EV.coins=[];EV.chest=null;EV.gain=0;
  const r=rng(e.seed||seed(key)),done=v3(pet()).ev[key];
  if(e.type==='chuva'&&!done)EV.coins=Array.from({length:14},(_,i)=>({...livre(sc,r,760,700,700,380),d:i*.18,got:false,t0:performance.now()}));
  if(e.type==='bau'&&!done)EV.chest={...livre(sc,r,820,760,560,300),coins:10+Math.floor(r()*31),open:false};
}
async function reward(n,mark){
  await petTx20(p=>{const o=v3(p);p.coins+=n;if(mark)o[mark]=1;const keys=Object.keys(o.ev);if(keys.length>20)delete o.ev[keys[0]];o.ev[EV.key]=(o.ev[EV.key]||0)+n});
}
function eventStep(me,sc,now){
  const e=eventNow();banner(e);if(!e||sc.id!=='vila'||!me){return}
  eventPrep(e,sc);
  for(const c of EV.coins){
    if(c.got||(now-c.t0)/1000<c.d)continue;
    if(Math.hypot(me.x-c.x,me.y-c.y)<34){c.got=true;EV.gain+=2;try{fx5('click')}catch(x){}reward(2,'chuva').catch(()=>{})}
  }
  const b=EV.chest;
  if(b&&!b.open&&Math.hypot(me.x-b.x,me.y-b.y)<44){b.open=true;try{fx5('buy20')}catch(x){}reward(b.coins,'bau').then(()=>toast('🎁 O baú tinha '+b.coins+' Óbolos!')).catch(()=>{})}
}
function eventDraw(x,sc,t,now){
  if(sc.id!=='vila'||!eventNow())return;
  for(const c of EV.coins){
    if(c.got)continue;const k=clamp(((now-c.t0)/1000-c.d)/.7,0,1);if(!k)continue;
    const y=c.y-(1-k)*(quieto()?0:240),w=quieto()?10:Math.abs(Math.cos(t*4+c.x))*9+2;
    glow(x,c.x,y,24,'255,214,90',.45);x.beginPath();x.ellipse(c.x,y,w,11,0,0,TAU);x.fillStyle='#ffd36b';x.fill();x.lineWidth=2.5;x.strokeStyle='#8a5a10';x.stroke();
  }
  const b=EV.chest;
  if(b){x.save();x.translate(b.x,b.y);glow(x,0,-18,50,'255,214,90',b.open?.2:.4);x.lineWidth=3;x.strokeStyle='#1b1226';x.fillStyle='#8a4b20';x.fillRect(-24,-28,48,28);x.strokeRect(-24,-28,48,28);
    x.fillStyle='#a45e2a';x.beginPath();const up=b.open?-20:0;x.rect(-26,-42+up,52,15);x.fill();x.stroke();x.fillStyle='#ffd36b';x.fillRect(-5,-26,10,12);x.restore()}
}
function banner(e){
  const root=VR;if(!root)return;let el=root.querySelector('.v3-banner');
  if(!e){el&&el.remove();return}
  if(!el){el=document.createElement('div');el.className='v3-banner';el.setAttribute('role','status');root.appendChild(el)}
  const base=EVS[e.type];if(el.dataset.k!==base+e.slot){el.dataset.k=base+e.slot;el.innerHTML='<span></span><small></small>';el.firstChild.textContent=base;try{fx5('sfx_sino')}catch(x){}}
  const s=Math.max(0,Math.ceil((e.end-Date.now())/1000))+' s';if(el.lastChild.textContent!==s)el.lastChild.textContent=s;
}

/* ===================== janela: mascotes, selos e hora ===================== */
let VR=null,dlg=null,back=null;
function hud(){
  if(!VR)return;
  let b=VR.querySelector('.v3-btn');const host=VR.querySelector('.vl-mais')||VR.querySelector('.vl-top')||VR;
  if(!b){b=document.createElement('button');b.type='button';b.className='vl-btn v3-btn';b.setAttribute('aria-label','Mascotes, selos e hora do dia');b.innerHTML='<i aria-hidden="true"></i> <span>Mascotes e selos</span>';b.onclick=()=>{VR.classList.remove('vl-aberto');open()};host.insertBefore(b,host.querySelector('#vlOst'))}
  const ico={manha:'🌤',tarde:'🌇',noite:'🌙'}[hora()],i=b.firstChild;if(i.textContent!==ico)i.textContent=ico
}
function close(){if(!dlg)return;dlg.remove();dlg=null;back&&back.isConnected&&back.focus()}
function render(tab){
  const p=pet(),o=v3(p),got=new Set(Object.keys(o.st)),body=dlg.querySelector('.v3-body');
  dlg.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
  dlg.querySelector('.v3-coins').textContent='🪙 '+p.coins;
  if(tab==='pets'){
    const off=eventNow()?.type==='desconto';
    body.innerHTML='<p class="sub">Só visual: o mascote anda com você na Vila e reage aos seus emotes.'+(off?' <strong>Promoção relâmpago: 30% de desconto!</strong>':'')+'</p><div class="v3-grid">'+Object.entries(PETS).map(([k,d])=>{
      const has=owned(k),on=o.pet===k;
      return '<article class="v3-card'+(on?' on':'')+'"><canvas width="120" height="100" data-pet="'+k+'" aria-hidden="true"></canvas><b>'+h(d.n)+'</b><small>'+h(d.d)+'</small><button type="button" class="btn small'+(on?'':' primary')+'" data-buy="'+k+'">'+(on?'Guardar':has?'Levar junto':'🪙 '+price(k))+'</button></article>'}).join('')+'</div>';
    body.querySelectorAll('[data-pet]').forEach(c=>{const x=c.getContext('2d');drawPet(x,c.dataset.pet,60,86,0,1,0)});
    body.querySelectorAll('[data-buy]').forEach(b=>b.onclick=async()=>{await buyOrEquip(b.dataset.buy);await claim();dlg&&render('pets');dlg?.querySelector('[data-buy="'+b.dataset.buy+'"]')?.focus()});
  }else if(tab==='selos'){
    const cos=x30().cos;
    body.innerHTML='<p class="sub">'+got.size+' de '+STAMPS.length+' selos. Os títulos aparecem em cima do seu Perseus na Vila e embaixo do seu nome na mesa.</p><div class="v3-grid">'+STAMPS.map(s=>{
      const has=got.has(s.id),on=s.tt&&cos.eq.tt===s.tt;
      return '<article class="v3-card v3-stamp'+(has?' has':'')+'"><span class="v3-ico" aria-hidden="true">'+(has?s.ico:'🔒')+'</span><b>'+h(s.n)+'</b><small>'+h(s.d)+(has?' ✔':'')+'</small>'+(s.tt&&has?'<button type="button" class="btn small" data-tt="'+s.tt+'" aria-pressed="'+!!on+'">'+(on?'Tirar título':'Usar título')+'</button>':'')+'</article>'}).join('')+'</div>';
    body.querySelectorAll('[data-tt]').forEach(b=>b.onclick=async()=>{await petTx20(()=>{const c=x30().cos;c.own.tt[b.dataset.tt]=1;c.eq.tt=c.eq.tt===b.dataset.tt?'':b.dataset.tt});try{cosApply30(true)}catch(e){}render('selos');dlg.querySelector('[data-tt="'+b.dataset.tt+'"]')?.focus()});
  }else{
    const C=T3.vilaCena;
    body.innerHTML='<p class="sub">Muda só a luz e o céu da Vila neste aparelho. No automático a luz segue o relógio e o céu é o do dia, igual para a mesa.</p><div class="v3-horas" role="group" aria-label="Hora do dia">'+HORAS.map(([k,n])=>'<button type="button" class="btn" data-h="'+k+'" aria-pressed="'+(modo()===k)+'">'+n+'</button>').join('')+'</div>'+
      (C?'<h3>Céu</h3><div class="v3-horas" role="group" aria-label="Céu da Vila">'+C.CEUS.map(([k,n])=>'<button type="button" class="btn" data-ceu="'+k+'" aria-pressed="'+(C.modoCeu()===k)+'">'+n+'</button>').join('')+'</div>':'');
    body.querySelectorAll('[data-ceu]').forEach(b=>b.onclick=()=>{C.setClima(b.dataset.ceu);render('hora');dlg.querySelector('[data-ceu="'+b.dataset.ceu+'"]').focus()});
    body.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{setModo(b.dataset.h);render('hora');dlg.querySelector('[data-h="'+b.dataset.h+'"]').focus()});
  }
}
async function open(tab='pets'){
  if(!VR||!pet())return;
  close();back=document.activeElement;await claim();
  dlg=document.createElement('div');dlg.className='v3-dlg';
  dlg.innerHTML='<div class="v3-sheet" role="dialog" aria-modal="true" aria-label="Mascotes, selos e hora"><header><h2>Mascotes e selos</h2><span class="v3-coins"></span><button type="button" class="btn small" data-x aria-label="Fechar">✕</button></header><nav><button type="button" class="btn small" data-tab="pets">🐾 Mascotes</button><button type="button" class="btn small" data-tab="selos">📔 Álbum de selos</button><button type="button" class="btn small" data-tab="hora">🌗 Hora e céu</button></nav><div class="v3-body"></div></div>';
  dlg.querySelector('[data-x]').onclick=close;
  dlg.onpointerdown=e=>{e.stopPropagation();if(e.target===dlg)close()};
  dlg.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='Tab'){const f=[...dlg.querySelectorAll('button:not([disabled])')],a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  });
  dlg.addEventListener('keyup',e=>e.stopPropagation());
  dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>render(b.dataset.tab));
  VR.appendChild(dlg);render(tab);dlg.querySelector('[data-tab="'+tab+'"]').focus();
}

/* ===================== ganchos do js/60zq ===================== */
let last=0,slowAt=0;
const api={
  /* chamado no começo de cada quadro: devolve nada; só anota a raiz */
  frame(root,me,sc){
    const now=performance.now();
    if(VR!==root){VR=root;slowAt=0}
    if(now-slowAt>1000){slowAt=now;hud();claim().catch(()=>{});const live=eventNow();if(!live)banner(null)}
    try{eventStep(me,sc,now)}catch(e){console.warn('[vila3] evento',e)}
  },
  /* antes de ordenar: postes e mascotes entram na mesma lista de profundidade */
  sprites(x,list,cats,sc,t){
    const now=performance.now(),dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;
    if(sc.id==='vila')posts(x,list);
    const mine=myPet();
    cats.forEach(c=>{const id=c.u?(PETS[c.pt]?c.pt:''):mine;if(!id)return;const s=petFor(c,dt,now);list.push({y:s.y,f:()=>drawPet(x,id,s.x,s.y,t,s.face,s.hop)})});
  },
  /* depois das personagens: luz do dia, evento e títulos */
  after(x,cats,sc,t,cx,cy,vw,vh){
    eventDraw(x,sc,t,performance.now());
    sky(x,sc,t,cx,cy,vw,vh);
    const mine=myTitle();
    cats.forEach(c=>{const k=c.u?c.tt:mine,d=k&&typeof TT30==='object'?TT30[k]:null;if(!d)return;
      x.font='700 13px "IBM Plex Sans",system-ui,sans-serif';const w=x.measureText(d.n).width+16,y=c.y-118;
      x.fillStyle='rgba(22,14,32,.86)';x.beginPath();x.roundRect?x.roundRect(c.x-w/2,y-10,w,20,10):x.rect(c.x-w/2,y-10,w,20);x.fill();x.strokeStyle='#ffd36b';x.lineWidth=1.5;x.stroke();
      x.fillStyle='#ffd36b';x.textAlign='center';x.textBaseline='middle';x.fillText(d.n,c.x,y+1)});
  },
  presence:()=>({pt:myPet(),tt:myTitle()}),
  petOk:id=>PETS[id]?id:'',
  close(){close();banner(null);TRAIL.clear();EV.key='';EV.coins=[];EV.chest=null;VR=null},
  open,hora,setModo,eventNow,force(type,ms=60000){forced=type?{type,slot:'f'+Date.now(),end:Date.now()+ms,seed:seed(type)}:null},
  state:()=>({coins:EV.coins.filter(c=>!c.got).length,chest:EV.chest&&{x:EV.chest.x,y:EV.chest.y,open:EV.chest.open},gain:EV.gain}),
  coinsAt:()=>EV.coins.filter(c=>!c.got).map(c=>[c.x,c.y]),
  claim,buy:buyOrEquip,PETS,STAMPS
};
T3.vila3=api;
})();
