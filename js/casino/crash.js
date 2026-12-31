/* Crash · Sobrecarga — multiplicador contínuo em canvas, colapso sorteado (≈3% de vantagem da casa). */
let sc=null,A=null,K=null,st=null;
const RATE=0.14;                  /* multiplicador = e^(RATE·t) */
const HOUSE=0.97;
/* P(colapso ≥ x) = 0,97/x; abaixo de 1,00× cai direto (≈3%) */
function crashPoint(){const r=K.rand();return Math.min(1000,Math.max(1,Math.floor(HOUSE/(1-r)*100)/100))}
const tier=c=>c<2?'low':c<10?'mid':'high';
const tierCss={low:'#ffb0b6',mid:'#ffd873',high:'#c9b4ff'};
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={phase:'idle',ticket:null,t0:0,point:1,m:1,auto:0,hist:[],busy:false,stopRaf:null,lastTick:1,result:'',cv:null};
  const bar=K.betBar(A,sc,{start:10});
  const autoIn=h('input',{type:'text',inputmode:'decimal',id:'cc-auto',autocomplete:'off',placeholder:'Ex.: 2.00','aria-describedby':'cc-auto-h'});
  const bet=h('button',{type:'button',class:'ca-primary',onclick:()=>start()},'Apostar');
  const cash=h('button',{type:'button',class:'ca-primary',disabled:true,hidden:true,onclick:()=>cashout(false)},'Retirar');
  const big=h('div',{class:'ca-big','aria-hidden':'true',text:'1.00×'});
  const live=h('div',{class:'ca-sr',role:'status','aria-live':'polite'});
  const res=h('div',{class:'ca-result',role:'status'});
  const hist=h('ul',{class:'ca-hist','aria-label':'Últimas 10 rodadas'});
  const cv=h('canvas',{class:'ca-canvas','aria-label':'Gráfico do multiplicador'});st.cv=cv;
  st.el={bet,cash,big,live,res,hist,autoIn};
  if(!document.getElementById('casaCrashCss')){const s=document.createElement('style');s.id='casaCrashCss';s.textContent='.cc-tela{position:relative}.cc-tela .ca-big{position:absolute;left:0;right:0;top:14%;pointer-events:none;text-shadow:0 2px 0 #0d0d1c}';document.head.appendChild(s);st.css=s}
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{class:'ca-acao ca-bet'},bet,cash),
      h('div',{},h('label',{class:'ca-lbl',for:'cc-auto'},'Retirar sozinho em (opcional)'),autoIn,h('p',{class:'ca-note',id:'cc-auto-h'},'Ao chegar nesse multiplicador, o prêmio é seu sem precisar tocar. Mínimo 1.01.')),
      K.histStrip(A,'crash',sc)),
    h('div',{class:'ca-mesa'},hist,h('div',{class:'cc-tela'},cv,big),res,live)));
  st.bar=bar;paintHist();
  sc.on(window,'resize',draw);sc.after(draw,30);
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>draw());ro.observe(box);const d=sc.dispose;sc.dispose=function(){ro.disconnect();d()}}
}
function paintHist(){
  const{h}=K;st.el.hist.replaceChildren(...(st.hist.length?st.hist:[null]).map(c=>c==null?h('li',{text:'Sem rodadas ainda'}):h('li',{style:{color:tierCss[tier(c)],borderColor:tierCss[tier(c)]}},c.toFixed(2)+'×')));
}
async function start(){
  if(st.busy||st.phase!=='idle')return;
  const n=st.bar.read();if(!n)return;
  let auto=0;const raw=st.el.autoIn.value.trim().replace(',','.');
  if(raw){auto=Number(raw);if(!/^\d+(\.\d{1,2})?$/.test(raw)||!(auto>=1.01)||auto>1000)return st.bar.fail('Auto-Cashout inválido: use um valor entre 1.01 e 1000.')}
  st.busy=true;
  try{
    const tk=await A.bet(n,'crash');if(!tk||sc.dead){if(tk&&sc.dead)tk.pay(0,'abandonada');return}
    st.ticket=tk;st.auto=auto;st.point=crashPoint();st.m=1;st.lastTick=1;st.phase='run';
    st.bar.lock(true);st.el.autoIn.disabled=true;st.el.bet.disabled=true;botao(true);st.el.cash.disabled=false;st.el.res.textContent='';st.el.res.className='ca-result';
    A.sfx('chip');st.t0=performance.now();
    st.stopRaf=sc.raf(frame);
  }finally{st.busy=false}
}
function frame(now){
  if(st.phase!=='run')return false;
  const t=(now-st.t0)/1000,raw=Math.exp(RATE*t);
  /* auto-cashout vale no valor pedido, mesmo que o quadro tenha pulado (aba escondida) */
  if(st.auto&&st.auto<=st.point&&raw>=st.auto){st.m=st.auto;paintM();cashout(true);return false}
  if(raw>=st.point){st.m=st.point;paintM();bust();return false}
  st.m=raw;paintM();
  if(raw-st.lastTick>=.25){st.lastTick=raw;A.sfx('up',raw)}
  draw();
}
function paintM(){
  const m=Math.floor(st.m*100)/100,t=m.toFixed(2)+'×';
  if(st.el.big.textContent!==t)st.el.big.textContent=t;
  /* o botão diz quanto sai agora */
  const b=st.ticket?'Retirar 🪙 '+K.fmt(Math.floor(st.ticket.amount*m)):'Retirar';if(st.el.cash.textContent!==b)st.el.cash.textContent=b;
}
/* um botão só por vez: apostar antes, retirar durante */
function botao(run){st.el.bet.hidden=run;st.el.cash.hidden=!run}
async function cashout(auto){
  if(st.phase!=='run'||!st.ticket)return;
  st.phase='done';st.stopRaf&&st.stopRaf();
  const m=auto?st.auto:Math.floor(st.m*100)/100,tk=st.ticket;st.ticket=null;
  const paid=await tk.pay(tk.amount*m,'Retirou em '+m.toFixed(2)+'×');
  st.m=m;paintM();
  end(true,'Retirou em '+m.toFixed(2)+'× · prêmio 🪙 '+K.fmt(paid)+' ('+K.signed(paid-tk.amount)+')',st.point);
  A.sfx(m>=5?'big':'win');
}
function bust(){
  if(st.phase!=='run')return;
  st.phase='done';const tk=st.ticket;st.ticket=null;
  tk&&tk.pay(0,'Colapsou em '+st.point.toFixed(2)+'×');
  end(false,'Colapsou em '+st.point.toFixed(2)+'×. A aposta se perdeu.',st.point);A.sfx('boom');
}
function end(win,msg,point){
  st.hist.unshift(point);st.hist.length=Math.min(10,st.hist.length);paintHist();
  st.el.res.textContent=msg;st.el.res.className='ca-result '+(win?'win':'lose');st.el.live.textContent=msg;
  st.el.big.style.color=win?'#8ff0b2':'#ffb0b6';botao(false);if(!win)st.boom=performance.now();
  st.bar.lock(false);st.el.autoIn.disabled=false;st.el.bet.disabled=false;st.el.cash.disabled=true;st.phase='idle';
  draw(win?null:'crash');
  if(!win&&!still())sc.raf(t=>{if(!st||st.phase!=='idle')return false;draw('crash');if(t-st.boom>700)return false});
  sc.after(()=>{if(st&&st.el.big)st.el.big.style.color=''},1600);
}
function draw(flag){
  if(!st||!st.cv||sc.dead)return;
  const{w,h:hh,x}=K.fit(st.cv,innerHeight<500?.42:innerWidth<861?.74:.56,820);
  x.clearRect(0,0,w,hh);
  x.fillStyle='#121329';x.fillRect(0,0,w,hh);
  const m=Math.max(st.m,1),maxM=Math.max(2,m*1.15),pad=34,pw=w-pad-10,ph=hh-pad-10;
  const t=Math.log(m)/RATE,T=Math.max(6,t*1.1);
  x.strokeStyle='rgba(247,243,232,.12)';x.fillStyle='#d9d5e2';x.font='12px system-ui,sans-serif';x.lineWidth=1;
  for(let i=0;i<=4;i++){const v=1+(maxM-1)*i/4,y=10+ph-(Math.log(v)/Math.log(maxM))*ph;x.beginPath();x.moveTo(pad,y);x.lineTo(w-10,y);x.stroke();x.textAlign='right';x.fillText(v.toFixed(1)+'×',pad-4,y+4)}
  x.textAlign='center';for(let i=0;i<=4;i++){const s=T*i/4;x.fillText(s.toFixed(0)+'s',pad+pw*i/4,hh-12)}
  const crashed=flag==='crash'||(st.phase==='idle'&&st.hist.length&&st.el.res.className.includes('lose'));
  const N=70,pt=i=>{const s=t*i/N;return[pad+(s/T)*pw,10+ph-(Math.log(Math.exp(RATE*s))/Math.log(maxM))*ph]};
  const cor=crashed?'#ff7f8a':st.el.res.className.includes('win')?'#8ff0b2':'#ffd873';
  /* a área sob a curva é o que está em jogo */
  x.beginPath();x.moveTo(pad,10+ph);for(let i=0;i<=N;i++)x.lineTo(...pt(i));x.lineTo(pad+(t/T)*pw,10+ph);x.closePath();x.globalAlpha=crashed?.1:.2;x.fillStyle=cor;x.fill();x.globalAlpha=1;
  x.beginPath();for(let i=0;i<=N;i++)i?x.lineTo(...pt(i)):x.moveTo(...pt(i));
  x.lineWidth=4;x.lineJoin='round';x.strokeStyle=cor;x.stroke();
  const X=pad+(t/T)*pw,Y=10+ph-(Math.log(m)/Math.log(maxM))*ph;
  x.fillStyle=crashed?'#ff7f8a':'#fff';x.beginPath();x.arc(X,Y,crashed?7:6,0,6.283);x.fill();
  /* o colapso estilhaça a ponta */
  if(crashed&&st.boom&&!still()){const p=Math.min(1,(performance.now()-st.boom)/700);if(p<1){x.lineWidth=3;x.globalAlpha=1-p;for(let i=0;i<12;i++){const a=i*.5236+.2,r0=10+p*34,r1=r0+16*(1-p);x.beginPath();x.moveTo(X+Math.cos(a)*r0,Y+Math.sin(a)*r0);x.lineTo(X+Math.cos(a)*r1,Y+Math.sin(a)*r1);x.stroke()}x.globalAlpha=1}}
  if(st.auto>1&&st.phase==='run'){const ya=10+ph-(Math.log(Math.min(st.auto,maxM))/Math.log(maxM))*ph;x.setLineDash([6,5]);x.lineWidth=2;x.strokeStyle='#c9b4ff';x.beginPath();x.moveTo(pad,ya);x.lineTo(w-10,ya);x.stroke();x.setLineDash([])}
}
function still(){return K&&K.still()}
export function unmount(){
  if(!st)return;
  /* sair no meio da subida perde a aposta (o lobby barra a saída com rodada ativa) */
  if(st.ticket){const t=st.ticket;st.ticket=null;t.pay(0,'abandonada')}
  st.phase='done';sc&&sc.dispose();sc=null;const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: só o que a pessoa já vê (multiplicador atual). O ponto de colapso NUNCA é guardado:
   ao retomar, sorteia-se um novo condicionado a ter sobrevivido até aqui (P(colapso ≥ x | vivo em m) = m/x). */
export function getState(){
  if(!st)return null;
  const base={bet:betNow(),auto:st.el.autoIn.value.slice(0,8),hist:st.hist.slice(0,10)};
  if(st.phase==='run'&&st.ticket)base.run={m:Math.min(1000,Math.max(1,Math.floor(st.m*100)/100)),auto:st.auto||0};
  return base;
}
export function restoreState(s,o){
  if(!st||!s||typeof s!=='object')return;
  if(Array.isArray(s.hist)){st.hist=s.hist.map(Number).filter(x=>Number.isFinite(x)&&x>=1&&x<=1000).slice(0,10);paintHist()}
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(typeof s.auto==='string'&&/^\d{1,4}([.,]\d{1,2})?$/.test(s.auto))st.el.autoIn.value=s.auto;
  const r=s.run;if(!r||!o||!o.ticket||st.phase!=='idle')return false;
  const m=Math.min(1000,Math.max(1,Number(r.m)||1)),auto=Number(r.auto)||0;
  st.ticket=o.ticket;st.auto=auto>=1.01&&auto<=1000?auto:0;st.m=m;st.lastTick=m;
  st.point=Math.max(m,Math.min(1000,Math.floor(m/(1-K.rand())*100)/100));
  st.phase='frozen';st.bar.lock(true);st.el.autoIn.disabled=true;st.el.bet.disabled=true;st.el.cash.disabled=true;botao(true);
  paintM();draw();return true;
}
export function thaw(){
  if(!st||st.phase!=='frozen')return;
  st.phase='run';st.el.cash.disabled=false;st.t0=performance.now()-Math.log(Math.max(1,st.m))/RATE*1000;st.stopRaf=sc.raf(frame);
}
export function pause(){if(st&&st.phase==='run'&&!st.pausedAt){st.pausedAt=performance.now();st.stopRaf&&st.stopRaf()}}
export function resume(){if(st&&st.pausedAt){st.t0+=performance.now()-st.pausedAt;st.pausedAt=0;st.stopRaf=sc.raf(frame)}}
