/* Roleta do Perseus — roleta europeia (0–36). Retornos totais: número 36×, dúzia 3×, demais 2×. O número sai de RNG justo; a roda só anima até ele. */
let sc=null,A=null,K=null,st=null;
const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const colorOf=n=>n===0?'verde':RED.has(n)?'vermelho':'preto';
const BETS={red:{t:'Vermelho',m:2,w:n=>RED.has(n)},black:{t:'Preto',m:2,w:n=>n>0&&!RED.has(n)},even:{t:'Par',m:2,w:n=>n>0&&n%2===0},odd:{t:'Ímpar',m:2,w:n=>n%2===1},
  low:{t:'1–18',m:2,w:n=>n>=1&&n<=18},high:{t:'19–36',m:2,w:n=>n>=19},d1:{t:'1ª dúzia',m:3,w:n=>n>=1&&n<=12},d2:{t:'2ª dúzia',m:3,w:n=>n>=13&&n<=24},d3:{t:'3ª dúzia',m:3,w:n=>n>=25}};
const OUT=['low','even','red','black','odd','high'],DOZ=['d1','d2','d3'];
const betName=k=>k[0]==='n'?'Número '+k.slice(2):BETS[k].t;
const betMult=k=>k[0]==='n'?36:BETS[k].m;
const betWins=(k,n)=>k[0]==='n'?+k.slice(2)===n:BETS[k].w(n);
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={bets:new Map(),order:[],last:null,busy:false,pend:null,ang:0,ball:null,win:null,nums:[],cells:{}};
  const bar=K.betBar(A,sc,{start:5,label:'Valor da ficha (Óbolos)'});
  const total=h('div',{class:'ca-chip'},'Na mesa: ',h('b',{text:'🪙 0'}));
  const undo=h('button',{type:'button',onclick:()=>undoChip()},'Desfazer ficha'),clear=h('button',{type:'button',onclick:()=>clearTable()},'Limpar mesa'),rep=h('button',{type:'button',onclick:()=>repeat()},'Repetir aposta');
  const spin=h('button',{type:'button',class:'ca-primary',onclick:()=>go()},'Girar a roleta');
  const cv=h('canvas',{class:'ca-canvas','aria-label':'Roda da roleta europeia'});
  const res=h('div',{class:'ca-result',role:'status','aria-live':'polite',text:'Ponha suas fichas e gire.'});
  const nums=h('ul',{class:'ca-hist','aria-label':'Últimos números'});
  if(!document.getElementById('casaRoulCss')){const s=document.createElement('style');s.id='casaRoulCss';s.textContent=`
.cr-table{display:grid;gap:4px;grid-template-columns:1.1fr repeat(12,1fr);grid-auto-rows:minmax(44px,auto)}
.ca-root .cr-table button{position:relative;min-width:0;padding:2px;font-size:15px;grid-row:var(--hr);grid-column:var(--hc);border-radius:6px;background:rgba(255,255,255,.14);color:#fff}
.ca-root .cr-table button[data-c=red]{background:#b32c40}.ca-root .cr-table button[data-c=black]{background:#14141f}.ca-root .cr-table button[data-c=green]{background:#1f7a4c}
@media (hover:hover){.ca-root .cr-table button:hover:not(:disabled){box-shadow:inset 0 0 0 3px #ffd873}}
.ca-root .cr-table button:disabled{opacity:1}
.ca-root .cr-table button[data-w=true]{outline:4px solid #ffd873;z-index:1}
.cr-chip{position:absolute;right:-3px;top:-7px;min-width:24px;padding:1px 6px;border-radius:99px;background:#ffd873;color:#241a02;font-size:12px;font-weight:700;font-style:normal;border:2px solid #241a02;z-index:2}
.cr-topo{display:grid;grid-template-columns:minmax(150px,260px) minmax(0,1fr);gap:var(--sp-4);align-items:center}.cr-lado{display:flex;flex-direction:column;gap:var(--sp-3);min-width:0}.cr-topo .ca-result{text-align:left;font-size:18px}.cr-topo .ca-hist{flex-wrap:wrap}.cr-topo .ca-hist li{padding:0;background:none}
.cr-ball{display:inline-block;min-width:34px;text-align:center;padding:2px 8px;border-radius:99px;color:#fff;font-weight:600}
.cr-ball[data-c=red]{background:#b32c40}.cr-ball[data-c=black]{background:#14141f}.cr-ball[data-c=green]{background:#1f7a4c;box-shadow:inset 0 0 0 1px #fff}
@media(max-width:860px){.cr-table{grid-template-columns:repeat(3,1fr)}.ca-root .cr-table button{grid-row:var(--vr);grid-column:var(--vc)}.cr-topo{grid-template-columns:150px minmax(0,1fr);gap:var(--sp-3)}.cr-topo .ca-result{font-size:15px}}`;document.head.appendChild(s);st.css=s}
  const table=h('div',{class:'cr-table',role:'group','aria-label':'Mesa da roleta'});
  const add=(key,label,hr,hc,vr,vc,color,aria)=>{
    const b=h('button',{type:'button','data-k':key,'data-c':color||'','aria-label':aria||label,style:{'--hr':hr,'--hc':hc,'--vr':vr,'--vc':vc},onclick:()=>chip(key)},label);
    table.append(b);st.cells[key]=b;return b};
  add('n:0','0','1 / 4','1','1','1 / span 3','green','Número 0, verde');
  for(let n=1;n<=36;n++){const c=Math.floor((n-1)/3),r=3-((n-1)%3);add('n:'+n,String(n),String(r),String(c+2),String(2+c),String(((n-1)%3)+1),colorOf(n)==='vermelho'?'red':'black','Número '+n+', '+colorOf(n))}
  DOZ.forEach((k,i)=>add(k,BETS[k].t,4,(2+4*i)+' / span 4',14,String(i+1)));
  OUT.forEach((k,j)=>add(k,BETS[k].t,5,(2+2*j)+' / span 2',15+Math.floor(j/3),String((j%3)+1),k==='red'?'red':k==='black'?'black':''));
  Object.assign(st,{bar,total,undo,clear,rep,spin,cv,res,numsEl:nums,table});
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{class:'ca-acao ca-bet'},total,spin),h('div',{class:'ca-row'},undo,clear),rep,K.histStrip(A,'roulette',sc)),
    h('div',{class:'ca-mesa'},h('div',{class:'cr-topo'},h('div',{},cv),h('div',{class:'cr-lado'},res,h('div',{},h('span',{class:'ca-lbl'},'Últimos números'),nums))),table,h('p',{class:'ca-note'},'Toque numa casa para pôr uma ficha. Número paga 36×, dúzia 3×, o resto 2×. No 0, só quem apostou no 0 ganha.'))));
  sc.on(window,'resize',()=>paintWheel(performance.now()));
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>paintWheel(performance.now()));ro.observe(box);const d=sc.dispose;sc.dispose=function(){ro.disconnect();d()}}
  refresh();sc.after(()=>paintWheel(performance.now()),30);
}
const sum=()=>{let t=0;st.bets.forEach(v=>t+=v);return t};
function refresh(){
  const t=sum();st.total.querySelector('b').textContent='🪙 '+K.fmt(t);
  Object.entries(st.cells).forEach(([k,b])=>{
    let c=b.querySelector('.cr-chip');const v=st.bets.get(k)||0;
    if(v){if(!c){c=K.h('i',{class:'cr-chip'});b.append(c)}if(c.textContent!==K.fmt(v))c.textContent=K.fmt(v)}else if(c)c.remove();
  });
  st.undo.disabled=st.clear.disabled=st.busy||!st.order.length;st.spin.disabled=st.busy||!t;st.rep.disabled=st.busy||!st.last;
  Object.values(st.cells).forEach(b=>b.disabled=st.busy);
}
function chip(key){
  if(st.busy)return;
  const v=st.bar.value();
  if(!(v>=1))return st.bar.fail('Digite um valor de ficha inteiro de 1 em diante.');
  if(v+sum()>A.getBalance())return st.bar.fail('Saldo insuficiente: a mesa já tem 🪙 '+K.fmt(sum())+' e você tem 🪙 '+K.fmt(A.getBalance())+'.');
  st.bets.set(key,(st.bets.get(key)||0)+v);st.order.push([key,v]);A.sfx('chip');st.res.textContent='';refresh();
}
function undoChip(){
  if(st.busy||!st.order.length)return;const[k,v]=st.order.pop(),n=(st.bets.get(k)||0)-v;n>0?st.bets.set(k,n):st.bets.delete(k);A.sfx('click');refresh();
}
function clearTable(){if(st.busy)return;st.bets.clear();st.order=[];A.sfx('click');refresh()}
function repeat(){
  if(st.busy||!st.last)return;
  const t=st.last.reduce((s,[,v])=>s+v,0);
  if(t>A.getBalance())return st.bar.fail('Saldo insuficiente para repetir (🪙 '+K.fmt(t)+').');
  st.bets=new Map();st.order=[];st.last.forEach(([k,v])=>{st.bets.set(k,(st.bets.get(k)||0)+v);st.order.push([k,v])});A.sfx('chip');refresh();
}
const a37=Math.PI*2/37;
function paintWheel(now){
  if(!st||sc.dead)return;
  const{w,h:hh,x}=K.fit(st.cv,1,300);
  const R=Math.min(w,hh)/2-6,cx=w/2,cy=hh/2;
  x.clearRect(0,0,w,hh);
  const ang=st.spinning?st.spinning.ang(now):st.ang;
  for(let i=0;i<37;i++){
    const n=WHEEL[i],a0=ang+i*a37-Math.PI/2-a37/2,a1=a0+a37;
    x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R,a0,a1);x.closePath();
    x.fillStyle=n===0?'#1f7a4c':RED.has(n)?'#b32c40':'#14141f';x.fill();x.strokeStyle='#ffd873';x.lineWidth=1;x.stroke();
    const am=a0+a37/2;x.save();x.translate(cx+Math.cos(am)*R*.84,cy+Math.sin(am)*R*.84);x.rotate(am+Math.PI/2);x.fillStyle='#fff';x.font='700 '+Math.max(8,R*.075)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,0,0);x.restore();
  }
  if(!st.spinning&&st.win!=null&&st.winAt&&now-st.winAt<1800){
    const i=WHEEL.indexOf(st.win),a0=ang+i*a37-Math.PI/2-a37/2,q=.35+.55*Math.abs(Math.sin((now-st.winAt)/140));
    x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R,a0,a0+a37);x.closePath();x.fillStyle='rgba(244,201,93,'+q+')';x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();
  }
  x.beginPath();x.arc(cx,cy,R*.66,0,6.283);x.fillStyle='#0b2d22';x.fill();x.strokeStyle='#ffd873';x.lineWidth=3;x.stroke();
  x.beginPath();x.arc(cx,cy,R*.1,0,6.283);x.fillStyle='#ffd873';x.fill();
  /* no miolo, o número que saiu */
  if(!st.spinning&&st.win!=null){x.beginPath();x.arc(cx,cy,R*.36,0,6.283);x.fillStyle=st.win===0?'#1f7a4c':RED.has(st.win)?'#b32c40':'#14141f';x.fill();x.fillStyle='#fff';x.font='600 '+R*.4+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(st.win,cx,cy+R*.02)}
  /* ponteiro */
  x.fillStyle='#fff';x.beginPath();x.moveTo(cx-8,2);x.lineTo(cx+8,2);x.lineTo(cx,18);x.closePath();x.fill();
  if(st.spinning){const b=st.spinning.ball(now);x.beginPath();x.arc(cx+Math.cos(b.a-Math.PI/2)*R*b.r,cy+Math.sin(b.a-Math.PI/2)*R*b.r,Math.max(4,R*.045),0,6.283);x.fillStyle='#fff';x.shadowColor='#fff';x.shadowBlur=8;x.fill();x.shadowBlur=0}
  else if(st.win!=null){const i=WHEEL.indexOf(st.win),am=ang+i*a37-Math.PI/2;x.beginPath();x.arc(cx+Math.cos(am)*R*.74,cy+Math.sin(am)*R*.74,Math.max(4,R*.045),0,6.283);x.fillStyle='#fff';x.fill()}
}
async function go(){
  if(st.busy)return;
  const total=sum();if(!total)return st.bar.fail('Coloque ao menos uma ficha na mesa.');
  if(total>A.getBalance())return st.bar.fail('Saldo insuficiente para essa mesa.');
  st.busy=true;refresh();
  try{
    const tk=await A.bet(total,'roulette');if(!tk)return;
    if(sc.dead){tk.pay(0,'abandonada');return}
    const bets=[...st.bets.entries()],num=K.randInt(37);
    st.last=st.order.slice();
    let payout=0;const winning=new Set();
    bets.forEach(([k,v])=>{if(betWins(k,num)){payout+=v*betMult(k);winning.add(k)}});
    st.pend={tk,payout,num,winning,total};
    st.res.textContent='';st.res.className='ca-result';st.win=null;
    Object.values(st.cells).forEach(b=>delete b.dataset.w);
    await animate(num);
    if(sc.dead)return;
    await settle();
  }finally{if(st){st.busy=false;st.spinning=null;refresh();paintWheel(performance.now())}}
}
function animate(num){
  const p=WHEEL.indexOf(num),dur=K.still()?600:5200;
  const th0=st.ang%(Math.PI*2),turns=K.still()?1:5,k=Math.ceil((th0+turns*Math.PI*2+p*a37)/(Math.PI*2)),thF=-p*a37+k*Math.PI*2;
  const t0=performance.now(),ease=u=>1-Math.pow(1-u,3.2),orbit=K.still()?0:6;
  A.sfx('spin');
  st.spinning={
    ang:now=>th0+(thF-th0)*ease(Math.min(1,(now-t0)/dur)),
    ball:now=>{const u=Math.min(1,(now-t0)/dur),e=ease(u);return{a:st.spinning?th0+(thF-th0)*e+p*a37+orbit*Math.PI*2*Math.pow(1-e,2):0,r:u<.62?.93:.93-(.93-.8)*Math.min(1,(u-.62)/.38)}}
  };
  return new Promise(res=>{
    let lastTick=0;
    const stop=sc.raf(now=>{
      paintWheel(now);const u=(now-t0)/dur;
      if(u<1&&now-lastTick>Math.max(70,u*u*500)){lastTick=now;A.sfx('tick')}
      if(u>=1){st.ang=thF;res();return false}
    });
    sc.after(()=>{st&&(st.ang=thF);res()},dur+120);
  });
}
async function settle(){
  const p=st.pend;if(!p)return;st.pend=null;
  st.spinning=null;st.win=p.num;st.winAt=0;
  if(!K.still()&&window.tulpaQ!=='leve'){st.winAt=performance.now();sc.raf(t=>{if(!st||st.spinning)return false;paintWheel(t);if(t-st.winAt>=1800)return false})}
  const paid=await p.tk.pay(p.payout,'Saiu '+p.num+' '+colorOf(p.num));
  if(!st)return;
  p.winning.forEach(k=>{const b=st.cells[k];if(b)b.dataset.w='true'});
  const ball=K.h('span',{class:'cr-ball','data-c':colorOf(p.num)==='vermelho'?'red':colorOf(p.num)==='preto'?'black':'green'},String(p.num));
  st.nums.unshift(p.num);st.nums.length=Math.min(12,st.nums.length);
  st.numsEl.replaceChildren(...st.nums.map(n=>K.h('li',{},K.h('span',{class:'cr-ball','data-c':colorOf(n)==='vermelho'?'red':colorOf(n)==='preto'?'black':'green'},String(n)),K.h('span',{class:'ca-sr',text:' '+colorOf(n)}))));
  const net=paid-p.total;
  st.res.replaceChildren(ball,' '+colorOf(p.num)+' · '+(net>0?'ganhou 🪙 '+K.fmt(paid)+' ('+K.signed(net)+')':paid>0?'voltaram 🪙 '+K.fmt(paid)+' ('+K.signed(net)+')':'sem prêmio. Perdeu 🪙 '+K.fmt(p.total)));
  st.res.className='ca-result '+(net>0?'win':net<0?'lose':'');
  A.sfx(net>0?(paid>=p.total*5?'big':'win'):'lose');
  st.bets=new Map();st.order=[];refresh();paintWheel(performance.now());
}
export function unmount(){
  if(!st)return;
  /* número já sorteado: paga ao sair (idempotente) */
  if(st.pend){const p=st.pend;st.pend=null;p.tk.pay(p.payout,'saída')}
  sc&&sc.dispose();sc=null;const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: fichas posicionadas (ainda não debitadas: o débito é no giro). */
export function getState(){return st?{bet:betNow(),order:st.order.map(([k,v])=>[k,v])}:null}
export function restoreState(s){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(Array.isArray(s.order)&&!st.busy&&!st.pend){
    const ord=s.order.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&x[0].length<24&&Number.isSafeInteger(x[1])&&x[1]>0&&x[1]<=1e6).slice(0,200);
    st.bets=new Map();st.order=[];ord.forEach(([k,v])=>{st.bets.set(k,(st.bets.get(k)||0)+v);st.order.push([k,v])});refresh();
  }
}
export function thaw(){}
