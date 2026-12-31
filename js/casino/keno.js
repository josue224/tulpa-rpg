/* Keno · Tábua dos Símbolos — 40 números, escolha 1 a 10, sorteio de 10. Tabela hipergeométrica normalizada para 97%. */
let sc=null,A=null,K=null,st=null;
const NUM=40,DRAW=10,HOUSE=.97;
const choose=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const probs=k=>{const t=choose(NUM,DRAW);return Array.from({length:k+1},(_,hh)=>choose(k,hh)*choose(NUM-k,DRAW-hh)/t)};
const hmin=(k,risk)=>risk==='high'?Math.max(1,Math.ceil(k*.6)):Math.max(1,Math.round(k/3));
export function paytable(k,risk){
  const P=probs(k),b=risk==='high'?1.15:.9,hm=hmin(k,risk),cap=risk==='high'?10000:5000;
  const raw=P.map((p,hh)=>hh>=hm&&p>0?Math.pow(1/p,b):0);
  let s=1;for(let i=0;i<12;i++){const tot=raw.reduce((a,v,hh)=>a+P[hh]*Math.min(cap,v*s),0);s*=HOUSE/tot}
  const m=raw.map(v=>v?Math.floor(Math.min(cap,v*s)*100)/100:0);
  return{m,P,rtp:m.reduce((a,v,hh)=>a+v*P[hh],0)};
}
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={risk:'classic',pick:new Set(),busy:false,pend:null,cells:[],hits:0};
  const bar=K.betBar(A,sc,{start:10});
  const grid=h('div',{class:'ck-grid',role:'group','aria-label':'Tábua de 40 números'});
  const cells=[];
  for(let n=1;n<=NUM;n++){const b=h('button',{type:'button','aria-pressed':'false','aria-label':'Número '+n,onclick:()=>toggle(n)},String(n));cells.push(b);grid.append(b)}
  const riskB=[['classic','Clássico'],['high','Alto']].map(([r,t])=>h('button',{type:'button','aria-pressed':String(r===st.risk),onclick:()=>{if(st.busy)return;st.risk=r;paint()}},t));
  const quick=h('button',{type:'button',onclick:()=>quickPick()},'Escolha rápida'),clear=h('button',{type:'button',onclick:()=>{if(st.busy)return;st.pick.clear();resetMarks();paint()}},'Limpar');
  const go=h('button',{type:'button',class:'ca-primary',onclick:()=>play()},'Apostar e sortear');
  const pay=h('div',{class:'ck-pay',role:'list','aria-label':'Tabela de multiplicadores'});
  const info=h('p',{class:'ca-note',role:'status','aria-live':'polite'});
  const res=h('div',{class:'ca-result',role:'status'});
  if(!document.getElementById('casaKenoCss')){const s=document.createElement('style');s.id='casaKenoCss';s.textContent=`
.ck-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
.ca-root .ck-grid button{min-height:48px;min-width:0;padding:0;background:rgba(255,255,255,.12);color:#f7f3e8;font-size:16px;font-variant-numeric:tabular-nums}
.ca-root .ck-grid button[aria-pressed=true]{background:#a9c7f7;color:#0d1f3c}
.ca-root .ck-grid button[data-d=hit]{background:#ffd873;color:#241a02;transform:scale(1.06)}
.ca-root .ck-grid button[data-d=hit]::after{content:' ★'}
.ca-root .ck-grid button[data-d=miss]{background:rgba(255,255,255,.34);color:#fff}
.ca-root .ck-grid button[data-d=miss]::after{content:' •'}
.ck-pay{display:flex;flex-wrap:wrap;gap:6px}
.ck-pay div{padding:4px 10px;border-radius:8px;background:rgba(255,255,255,.12);font-size:14px;font-weight:600;text-align:center}
.ck-pay div[data-on=true]{background:#ffd873;color:#241a02}
.ck-pay small{display:block;color:inherit;font-weight:400;font-size:12px}
@media(max-width:420px){.ck-grid{gap:4px}.ca-root .ck-grid button{min-height:44px;font-size:15px}.ca-root .ck-grid button[data-d]::after{content:none}.ca-root .ck-grid button[data-d=hit]{text-decoration:underline;text-underline-offset:3px}.ck-pay div{padding:4px 7px}}`;document.head.appendChild(s);st.css=s}
  st={...st,bar,cells,riskB,go,pay,info,res,quick,clear};
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{class:'ca-acao ca-bet'},go),h('div',{},h('span',{class:'ca-lbl'},'Risco'),h('div',{class:'ca-seg',role:'group','aria-label':'Risco'},riskB)),
      h('div',{class:'ca-row'},quick,clear),info,K.histStrip(A,'keno',sc)),
    h('div',{class:'ca-mesa'},grid,h('p',{class:'ca-lbl',style:{margin:'0'}},'Quanto paga cada número de acertos'),pay,res)));
  paint();
}
function toggle(n){
  if(st.busy)return;
  if(st.pick.has(n))st.pick.delete(n);
  else{if(st.pick.size>=10){st.bar.fail('Você pode marcar no máximo 10 números.');return}st.pick.add(n);A.sfx('click')}
  resetMarks();paint();
}
function quickPick(){
  if(st.busy)return;const k=st.pick.size||5;
  st.pick=new Set(K.shuffle([...Array(NUM).keys()].map(i=>i+1)).slice(0,k));A.sfx('flip');resetMarks();paint();
}
function resetMarks(){st.cells.forEach(b=>{delete b.dataset.d});st.hits=0}
function paint(){
  st.cells.forEach((b,i)=>b.setAttribute('aria-pressed',String(st.pick.has(i+1))));
  st.riskB.forEach((b,i)=>b.setAttribute('aria-pressed',String((i?'high':'classic')===st.risk)));
  const k=st.pick.size;
  if(!k){st.pay.replaceChildren(K.h('div',{text:'Marque de 1 a 10 números'}));st.info.textContent='Nenhum número marcado.';return}
  const t=paytable(k,st.risk);
  st.pay.replaceChildren(...t.m.map((m,hh)=>K.h('div',{role:'listitem','data-h':hh,'data-on':String(hh===st.hits&&st.busy)},K.h('small',{text:hh+(hh===1?' acerto':' acertos')}),m?K.fmtX(m):'0×')));
  st.info.textContent=k+' número'+(k>1?'s':'')+' marcado'+(k>1?'s':'')+' · retorno teórico '+(t.rtp*100).toFixed(1)+'%.';
}
function markHits(){[...st.pay.children].forEach(d=>d.dataset.on=String(+d.dataset.h===st.hits))}
async function play(){
  if(st.busy)return;
  const k=st.pick.size;if(!k)return st.bar.fail('Marque de 1 a 10 números antes de apostar.');
  const n=st.bar.read();if(!n)return;
  st.busy=true;st.go.disabled=true;st.bar.lock(true);st.quick.disabled=st.clear.disabled=true;
  try{
    const tk=await A.bet(n,'keno');if(!tk)return;
    if(sc.dead){tk.pay(0,'abandonada');return}
    const tbl=paytable(k,st.risk),draw=K.shuffle([...Array(NUM).keys()].map(i=>i+1)).slice(0,DRAW);
    let hits=0;draw.forEach(x=>{if(st.pick.has(x))hits++});
    const mult=tbl.m[hits]||0;
    st.pend={tk,mult,payout:n*mult,hits};resetMarks();st.res.textContent='';st.res.className='ca-result';
    for(let i=0;i<draw.length;i++){
      const x=draw[i],hit=st.pick.has(x);
      st.cells[x-1].dataset.d=hit?'hit':'miss';if(hit){st.hits++;markHits();A.sfx('up',1+st.hits)}else A.sfx('tick');
      if(!K.still())await new Promise(r=>sc.after(r,i===draw.length-1?200:130));
      if(sc.dead)return;
    }
    await finish();
  }finally{if(st){st.busy=false;st.go.disabled=false;st.bar.lock(false);st.quick.disabled=st.clear.disabled=false;markHits()}}
}
async function finish(){
  const p=st.pend;if(!p)return;st.pend=null;
  const paid=await p.tk.pay(p.payout,p.hits+' acertos · '+K.fmtX(p.mult));
  if(!st)return;
  st.hits=p.hits;markHits();
  const win=paid>p.tk.amount;
  st.res.textContent=p.hits+' acerto'+(p.hits===1?'':'s')+' · '+K.fmtX(p.mult)+' · 🪙 '+K.fmt(paid)+' ('+K.signed(paid-p.tk.amount)+')';
  st.res.className='ca-result '+(win?'win':paid<p.tk.amount?'lose':'');A.sfx(win?(p.mult>=10?'big':'win'):'lose');
}
export function unmount(){
  if(!st)return;
  if(st.pend){const p=st.pend;st.pend=null;p.tk.pay(p.payout,'saída')}
  sc&&sc.dispose();sc=null;const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: números marcados e risco (o sorteio acontece e é pago no ato). */
export function getState(){return st?{bet:betNow(),risk:st.risk,pick:[...st.pick]}:null}
export function restoreState(s){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(s.risk==='classic'||s.risk==='high')st.risk=s.risk;
  if(Array.isArray(s.pick))st.pick=new Set([...new Set(s.pick.filter(n=>Number.isInteger(n)&&n>=1&&n<=NUM))].slice(0,10));
  resetMarks();paint();
}
export function thaw(){}
