/* Mines · Campo de Interferência — grade 5×5, multiplicador = 0,97 · C(25,k)/C(25−m,k). */
let sc=null,A=null,K=null,st=null;
const N=25,HOUSE=0.97;
/* produto exato (25−i)/(25−m−i) para k casas seguras */
function mult(k,m){let p=1;for(let i=0;i<k;i++)p*=(N-i)/(N-m-i);return p*HOUSE}
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={phase:'idle',ticket:null,mines:new Set(),open:new Set(),m:3,busy:false,cells:[],pend:false};
  const bar=K.betBar(A,sc,{start:10});
  const mIn=h('input',{type:'number',id:'cm-n',min:1,max:24,step:1,value:3,inputmode:'numeric'});
  const bet=h('button',{type:'button',class:'ca-primary',onclick:()=>start()},'Apostar');
  const cash=h('button',{type:'button',class:'ca-primary',disabled:true,onclick:()=>cashout()},'Retirar');
  const info=h('div',{class:'ca-panel',role:'status','aria-live':'polite'});
  const res=h('div',{class:'ca-result',role:'status'});
  const grid=h('div',{class:'cm-grid',role:'group','aria-label':'Campo de Interferência 5 por 5'});
  const cells=[];
  for(let i=0;i<N;i++){const b=h('button',{type:'button',class:'cm-c',disabled:true,'aria-label':'Casa '+'ABCDE'[i%5]+(Math.floor(i/5)+1)+', fechada',onclick:()=>reveal(i)},'');cells.push(b);grid.append(b)}
  if(!document.getElementById('casaMinesCss')){const s=document.createElement('style');s.id='casaMinesCss';s.textContent=`
.cm-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;max-width:420px;margin:0 auto}
.ca-root .cm-c{aspect-ratio:1;min-height:52px;font-size:clamp(20px,5vw,30px);padding:0;background:linear-gradient(160deg,#37215a,#22123a);border-radius:12px}
.ca-root .cm-c[data-s=safe]{background:linear-gradient(160deg,#2e7d55,#1d5538);border-color:#7be3a0;opacity:1}
.ca-root .cm-c[data-s=mine]{background:linear-gradient(160deg,#a02847,#5e1428);border-color:#ff8c9a;opacity:1}
.ca-root .cm-c[data-s=ghost]{opacity:.6}`;document.head.appendChild(s);st.css=s}
  st={...st,bar,mIn,bet,cash,info,res,cells};
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{},h('label',{class:'ca-lbl',for:'cm-n'},'Minas (1 a 24)'),mIn),bet,cash,K.histStrip(A,'mines',sc)),
    h('div',{class:'ca-panel'},info,grid,res)));
  paintInfo();
}
function paintInfo(){
  const k=st.open.size,m=st.phase==='idle'?clampM():st.m,safe=N-m,cur=k?mult(k,m):1;
  const next=k<safe?mult(k+1,m):null;
  const bet=st.ticket?st.ticket.amount:0;
  st.info.textContent='Multiplicador atual: '+K.fmtX(cur)+(next?' · próxima casa segura: '+K.fmtX(next):' · todas as casas seguras reveladas')+(bet&&k?' · retirar agora: 🪙 '+K.fmt(Math.floor(bet*cur)):'')+' · Casas seguras: '+(safe-k)+' de '+safe;
}
function clampM(){const v=Number(st.mIn.value);return Number.isInteger(v)&&v>=1&&v<=24?v:3}
async function start(){
  if(st.busy||st.phase!=='idle')return;
  const raw=st.mIn.value.trim(),m=Number(raw);
  if(!/^\d{1,2}$/.test(raw)||m<1||m>24)return st.bar.fail('Escolha de 1 a 24 minas.');
  const n=st.bar.read();if(!n)return;
  st.busy=true;
  try{
    const tk=await A.bet(n,'mines');if(!tk||sc.dead){if(tk&&sc.dead)tk.pay(0,'abandonada');return}
    st.ticket=tk;st.m=m;st.mines=new Set(K.shuffle([...Array(N).keys()]).slice(0,m));st.open=new Set();st.phase='play';
    st.cells.forEach((b,i)=>{b.disabled=false;b.textContent='';delete b.dataset.s;b.setAttribute('aria-label','Casa '+'ABCDE'[i%5]+(Math.floor(i/5)+1)+', fechada')});
    st.bar.lock(true);st.mIn.disabled=true;st.bet.disabled=true;st.cash.disabled=true;st.res.textContent='';st.res.className='ca-result';A.sfx('chip');paintInfo();
  }finally{st.busy=false}
}
function reveal(i){
  if(st.phase!=='play'||st.open.has(i)||st.pend)return;
  const b=st.cells[i],name='Casa '+'ABCDE'[i%5]+(Math.floor(i/5)+1);
  if(st.mines.has(i)){
    st.phase='done';const tk=st.ticket;st.ticket=null;tk.pay(0,'Pisou numa mina ('+st.open.size+' seguras)');
    b.dataset.s='mine';b.textContent='💥';b.setAttribute('aria-label',name+': mina');
    finish(false,'💥 Mina! Aposta perdida.');A.sfx('boom');return;
  }
  st.open.add(i);b.dataset.s='safe';b.textContent='💎';b.disabled=true;b.setAttribute('aria-label',name+': segura');
  const k=st.open.size;A.sfx('up',1+k*.6);st.cash.disabled=false;paintInfo();
  if(k>=N-st.m){cashout(true)}
}
async function cashout(){
  if(st.phase!=='play'||!st.open.size||st.pend)return;
  st.pend=true;st.phase='done';const tk=st.ticket,k=st.open.size;st.ticket=null;
  const mu=mult(k,st.m),paid=await tk.pay(tk.amount*mu,'Retirou em '+K.fmtX(mu));
  st.pend=false;if(!st||sc.dead)return;
  finish(true,'✅ Retirou em '+K.fmtX(mu)+' · prêmio 🪙 '+K.fmt(paid)+' ('+K.signed(paid-tk.amount)+')');A.sfx(mu>=5?'big':'win');
}
function finish(win,msg){
  st.cells.forEach((b,i)=>{b.disabled=true;if(!b.dataset.s){if(st.mines.has(i)){b.dataset.s='ghost';b.textContent='💣'}else{b.dataset.s='ghost';b.textContent='·'}}});
  st.res.textContent=msg;st.res.className='ca-result '+(win?'win':'lose');
  st.bar.lock(false);st.mIn.disabled=false;st.bet.disabled=false;st.cash.disabled=true;st.phase='idle';
  const t=st.info.textContent;paintInfo();st.info.textContent=t;
}
export function unmount(){
  if(!st)return;
  if(st.ticket){const t=st.ticket;st.ticket=null;t.pay(0,'abandonada')}
  st.phase='done';sc&&sc.dispose();sc=null;
  const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: guarda só as casas já abertas. As minas NUNCA são guardadas: ao retomar, são
   sorteadas de novo entre as casas ainda fechadas (a mesma informação que a pessoa tem). */
export function getState(){
  if(!st)return null;
  const o={bet:betNow(),m:clampM()};
  if(st.phase==='play'&&st.ticket)o.run={m:st.m,open:[...st.open]};
  return o;
}
export function restoreState(s,o){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(Number.isInteger(s.m)&&s.m>=1&&s.m<=24)st.mIn.value=String(s.m);
  const r=s.run;if(!r||!o||!o.ticket||st.phase!=='idle')return false;
  const m=r.m,open=Array.isArray(r.open)?[...new Set(r.open.filter(i=>Number.isInteger(i)&&i>=0&&i<N))]:null;
  if(!Number.isInteger(m)||m<1||m>24||!open||open.length>=N-m)return false;
  st.ticket=o.ticket;st.m=m;st.open=new Set(open);
  st.mines=new Set(K.shuffle([...Array(N).keys()].filter(i=>!st.open.has(i))).slice(0,m));
  st.phase='play';
  st.cells.forEach((b,i)=>{
    const name='Casa '+'ABCDE'[i%5]+(Math.floor(i/5)+1);
    if(st.open.has(i)){b.dataset.s='safe';b.textContent='💎';b.disabled=true;b.setAttribute('aria-label',name+': segura')}
    else{b.disabled=false;b.textContent='';delete b.dataset.s;b.setAttribute('aria-label',name+', fechada')}});
  st.bar.lock(true);st.mIn.disabled=true;st.bet.disabled=true;st.cash.disabled=!st.open.size;paintInfo();return true;
}
export function thaw(){}
