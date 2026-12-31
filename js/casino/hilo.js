/* Hi-Lo · Cartas da Fortuna — baralho de 52 sem reposição, A baixo e K alto, empate vale.
   Multiplicador do passo = 0,97 / probabilidade exata com as cartas que ainda restam. */
let sc=null,A=null,K=null,st=null;
const HOUSE=.97,RANK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SUIT=['♠','♥','♦','♣'],SUITN=['espadas','copas','ouros','paus'],MAXSKIP=3;
const newDeck=()=>K.shuffle([...Array(52).keys()].map(i=>({r:(i%13)+1,s:Math.floor(i/13)})));
function odds(deck,c){
  const N=deck.length;let hi=0,lo=0;
  for(const x of deck){if(x.r>=c.r)hi++;if(x.r<=c.r)lo++}
  const f=n=>{const p=N?n/N:0;return{p,m:p>0?HOUSE/p:0}};
  return{hi:f(hi),lo:f(lo),N};
}
function cardEl(c,cls){
  return K.h('div',{class:'ch-card '+(cls||'')+(c.s===1||c.s===2?' red':''),role:'img','aria-label':RANK[c.r-1]+' de '+SUITN[c.s]},K.h('b',{text:RANK[c.r-1]}),K.h('span',{'aria-hidden':'true',text:SUIT[c.s]}));
}
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={phase:'idle',deck:[],card:null,trail:[],total:1,wins:0,skips:0,ticket:null,busy:false,pend:false};
  const bar=K.betBar(A,sc,{start:10});
  const start=h('button',{type:'button',class:'ca-primary',onclick:()=>begin()},'Apostar e jogar');
  const hiB=h('button',{type:'button',onclick:()=>guess(true)}),loB=h('button',{type:'button',onclick:()=>guess(false)});
  const skipB=h('button',{type:'button',onclick:()=>skip()},'Pular carta');
  const cash=h('button',{type:'button',class:'ca-primary',disabled:true,hidden:true,onclick:()=>cashout()},'Retirar');
  const curEl=h('div',{class:'ch-cur'});
  const trail=h('div',{class:'ch-trail',role:'list','aria-label':'Sequência de cartas'});
  const info=h('p',{class:'ca-note',role:'status','aria-live':'polite'});
  const res=h('div',{class:'ca-result',role:'status','aria-live':'polite'});
  if(!document.getElementById('casaHiloCss')){const s=document.createElement('style');s.id='casaHiloCss';s.textContent=`
.ch-card{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:124px;height:174px;border-radius:12px;background:#fbf4e4;color:#1a1a24;font-size:46px;line-height:1.05;flex:none}
.ch-card.red{color:#b3142f}.ch-card b{font-size:56px;font-weight:600}.ch-card.sm{width:52px;height:74px;font-size:20px;border-radius:7px}.ch-card.sm b{font-size:22px}.ch-card.ghost{opacity:.5}
.ch-cur .ch-card{animation:ch-vira .28s ease-out;box-shadow:7px 6px 0 -1px rgba(255,255,255,.28),13px 11px 0 -2px rgba(255,255,255,.14)}@keyframes ch-vira{from{transform:rotateY(88deg)}to{transform:none}}
.ch-cur{display:flex;justify-content:center;padding:8px}.ch-trail{display:flex;gap:6px;overflow-x:auto;padding:6px 0;min-height:86px}.ch-trail:empty{display:none}
.ch-order{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;font-size:14px;color:#f7f3e8}.ch-order span{padding:2px 6px;border-radius:6px;background:rgba(255,255,255,.12)}.ch-order span[data-on=true]{background:#ffd873;color:#241a02;font-weight:700}
.ch-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ca-root .ch-opts button{min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:rgba(255,255,255,.16);color:#f7f3e8;font-size:16px}.ca-root .ch-opts button:not(:disabled){background:#f7f3e8;color:#2a1329}@media (hover:hover){.ca-root .ch-opts button:hover:not(:disabled){background:#ffd873}}.ch-opts small{font-weight:400;font-size:14px}
@media (max-height:500px){.ch-cur{padding:2px}.ch-cur .ch-card{width:80px;height:104px;font-size:28px}.ch-cur .ch-card b{font-size:36px}}`;document.head.appendChild(s);st.css=s}
  const order=h('div',{class:'ch-order','aria-label':'Ordem das cartas: A é a menor e K a maior'},...RANK.map((r,i)=>h('span',{'data-i':i,'aria-hidden':'true',text:r})));
  Object.assign(st,{bar,start,hiB,loB,skipB,cash,curEl,trailEl:trail,info,res,order});
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{class:'ca-acao ca-bet'},start,cash),skipB,K.histStrip(A,'hilo',sc)),
    h('div',{class:'ca-mesa'},order,curEl,h('div',{class:'ch-opts'},hiB,loB),info,res,trail)));
  deal();
}
function deal(){st.deck=newDeck();st.card=st.deck.pop();st.trail=[];st.total=1;st.wins=0;st.skips=0;paint()}
function optLabel(b,name,o,play){
  const ok=play&&o.p>0&&o.m>=1;
  b.disabled=!ok;b.replaceChildren(K.h('span',{text:name}),K.h('small',{text:o.p>0?(o.p*100).toFixed(1)+'% · '+(o.m>0?o.m.toFixed(2)+'×':'—'):'impossível'}));
  b.setAttribute('aria-label',name+': chance '+(o.p*100).toFixed(1)+' por cento, multiplicador '+o.m.toFixed(2)+(play&&o.p>0&&o.m<1?', sem lucro, indisponível':''));
}
function paint(){
  const play=st.phase==='play',o=odds(st.deck,st.card);
  st.curEl.replaceChildren(cardEl(st.card));
  st.order.querySelectorAll('span').forEach(s=>s.dataset.on=String(+s.dataset.i===st.card.r-1));
  optLabel(st.hiB,'Maior ou igual ▲',o.hi,play);optLabel(st.loB,'Menor ou igual ▼',o.lo,play);
  st.trailEl.replaceChildren(...st.trail.map(x=>h2(x)));st.trailEl.scrollLeft=st.trailEl.scrollWidth;
  st.cash.disabled=!(play&&st.wins>0&&!st.pend);
  st.start.hidden=play;st.cash.hidden=!play;st.cash.textContent=play&&st.wins>0?'Retirar 🪙 '+K.fmt(Math.floor(st.ticket.amount*st.total)):play?'Acerte uma carta para poder retirar':'Retirar';
  const left=MAXSKIP-st.skips;
  st.skipB.disabled=st.pend||(play&&left<=0);
  st.skipB.textContent=play?'Pular carta (restam '+left+')':'Pular carta';
  st.info.textContent=play?'Acumulado: '+K.fmtX(st.total)+' · restam '+o.N+' cartas no baralho.':'Aposte para jogar com esta carta, ou pule até gostar de uma.';
}
const h2=x=>K.h('div',{role:'listitem'},cardEl(x.c,'sm'+(x.skip?' ghost':'')));

async function begin(){
  if(st.busy||st.phase!=='idle')return;
  const n=st.bar.read();if(!n)return;
  st.busy=true;
  try{
    const tk=await A.bet(n,'hilo');if(!tk)return;
    if(sc.dead){tk.pay(0,'abandonada');return}
    st.ticket=tk;st.phase='play';st.trail=[];st.total=1;st.wins=0;st.skips=0;
    st.bar.lock(true);st.start.disabled=true;st.res.textContent='';st.res.className='ca-result';A.sfx('chip');paint();
  }finally{st.busy=false}
}
function draw(){
  if(!st.deck.length)return null;return st.deck.pop();
}
function skip(){
  if(st.pend)return;
  if(st.phase==='idle'){A.sfx('flip');deal();return}
  if(st.skips>=MAXSKIP)return;
  const nx=draw();if(!nx){cashoutOrEnd();return}
  st.skips++;st.trail.push({c:st.card,skip:true});st.card=nx;A.sfx('flip');paint();
}
async function guess(hi){
  if(st.phase!=='play'||st.pend)return;
  const o=odds(st.deck,st.card),opt=hi?o.hi:o.lo;
  if(!(opt.p>0&&opt.m>=1))return;
  st.pend=true;st.hiB.disabled=st.loB.disabled=st.skipB.disabled=st.cash.disabled=true;
  const nx=draw(),prev=st.card,win=hi?nx.r>=prev.r:nx.r<=prev.r;
  A.sfx('flip');
  if(!K.still())await new Promise(r=>sc.after(r,380));
  if(sc.dead||!st)return;
  if(win){
    st.total*=opt.m;st.wins++;st.trail.push({c:prev});st.card=nx;st.pend=false;A.sfx('up',1+st.wins*.7);
    if(!st.deck.length){await cashout(true);return}
    paint();
  }else{
    st.phase='done';const tk=st.ticket;st.ticket=null;st.card=nx;
    tk.pay(0,'Errou na '+(st.wins+1)+'ª carta');
    st.pend=false;finish(false,'Saiu '+RANK[nx.r-1]+SUIT[nx.s]+'. A aposta se perdeu.');A.sfx('lose');
  }
}
function cashoutOrEnd(){if(st.wins>0)cashout(true);else{const tk=st.ticket;st.ticket=null;st.phase='done';tk.pay(tk.amount,'Baralho acabou');finish(false,'O baralho acabou. Aposta devolvida.')}}
async function cashout(){
  if(st.phase!=='play'||!st.wins||st.ticket==null)return;
  st.phase='done';const tk=st.ticket,mu=st.total;st.ticket=null;st.pend=true;
  const paid=await tk.pay(tk.amount*mu,'Retirou em '+K.fmtX(mu));
  if(!st||sc.dead)return;st.pend=false;
  finish(true,'Retirou em '+K.fmtX(mu)+' · prêmio 🪙 '+K.fmt(paid)+' ('+K.signed(paid-tk.amount)+')');A.sfx(mu>=5?'big':'win');
}
function finish(win,msg){
  st.trail.push({c:st.card});st.phase='idle';
  const t=st.trail.slice();
  st.res.textContent=msg;st.res.className='ca-result '+(win?'win':'lose');
  st.bar.lock(false);st.start.disabled=false;
  st.deck=newDeck();const last=st.card;st.card=last;st.skips=0;st.total=1;st.wins=0;
  /* próxima rodada: baralho novo, a carta mostrada vira a carta inicial dele */
  st.deck=st.deck.filter(x=>!(x.r===last.r&&x.s===last.s));
  st.trail=[];paint();
  st.trailEl.replaceChildren(...t.map(x=>h2(x)));
}
export function unmount(){
  if(!st)return;
  if(st.ticket){const t=st.ticket;st.ticket=null;t.pay(0,'abandonada')}
  sc&&sc.dispose();sc=null;const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: carta atual e sequência já vistas. O baralho restante NUNCA é guardado:
   ao retomar, refaz-se o baralho sem as cartas que a pessoa já viu. */
const okCard=c=>c&&Number.isInteger(c.r)&&c.r>=1&&c.r<=13&&Number.isInteger(c.s)&&c.s>=0&&c.s<=3;
export function getState(){
  if(!st)return null;
  const o={bet:betNow()};
  if(st.phase==='play'&&st.ticket)o.run={card:st.card,trail:st.trail.map(x=>({c:x.c,skip:!!x.skip})),total:st.total,wins:st.wins,skips:st.skips};
  return o;
}
export function restoreState(s,o){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  const r=s.run;if(!r||!o||!o.ticket||st.phase!=='idle')return false;
  if(!okCard(r.card)||!Array.isArray(r.trail)||!r.trail.every(x=>x&&okCard(x.c)))return false;
  const total=Number(r.total),wins=r.wins|0,skips=r.skips|0;
  if(!(total>=1&&total<=1e6)||wins<0||wins>52||skips<0||skips>MAXSKIP)return false;
  const seen=new Set([r.card,...r.trail.map(x=>x.c)].map(c=>c.r+':'+c.s));
  st.ticket=o.ticket;st.card={r:r.card.r,s:r.card.s};st.trail=r.trail.map(x=>({c:{r:x.c.r,s:x.c.s},skip:!!x.skip}));st.total=total;st.wins=wins;st.skips=skips;
  st.deck=newDeck().filter(c=>!seen.has(c.r+':'+c.s));st.phase='play';
  st.bar.lock(true);st.start.disabled=true;st.res.textContent='';paint();return true;
}
export function thaw(){}
