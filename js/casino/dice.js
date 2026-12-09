/* Dice · Dado do Destino — 10 000 resultados (0,00 a 99,99); multiplicador = 0,97 / chance. */
let sc=null,A=null,K=null,st=null;
const TOTAL=10000;
function wins(mode,t){const c=Math.round(t*100);return mode==='under'?c:TOTAL-1-c}
const multOf=nWin=>Math.floor(97*TOTAL/nWin)/100;     /* truncado: nunca paga mais que 97% */
const limits=mode=>mode==='under'?[2,95]:[4.99,97.99];  /* chance 2%–95% nos dois sentidos */
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={mode:'under',t:50,busy:false,pend:null};
  const bar=K.betBar(A,sc,{start:10});
  const modeB=['under','over'].map(m=>h('button',{type:'button','aria-pressed':String(m===st.mode),onclick:()=>{st.mode=m;st.t=m==='under'?50:50;clamp();paint()}},m==='under'?'Abaixo de (<)':'Acima de (>)'));
  const slider=h('input',{type:'range',min:0,max:100,step:.01,value:50,'aria-label':'Valor alvo'});
  const num=h('input',{type:'text',inputmode:'decimal',value:'50.00','aria-label':'Valor alvo exato'});
  const roll=h('button',{type:'button',class:'ca-primary',onclick:()=>go()},'Rolar o dado');
  const stats=h('div',{class:'ca-row'},...['Chance de vitória','Multiplicador','Prêmio'].map(t=>h('div',{class:'ca-panel'},h('span',{class:'ca-lbl'},t),h('b',{class:'ca-big',style:{fontSize:'22px'},text:'—'}))));
  const track=h('div',{class:'cd-track','aria-hidden':'true'},h('i',{class:'cd-win'}),h('b',{class:'cd-mark'}));
  const scale=h('div',{class:'cd-scale','aria-hidden':'true'},...[0,25,50,75,100].map(n=>h('span',{text:n})));
  const big=h('div',{class:'ca-big',role:'status','aria-live':'polite',text:'—'});
  const res=h('div',{class:'ca-result',role:'status'});
  if(!document.getElementById('casaDiceCss')){const s=document.createElement('style');s.id='casaDiceCss';s.textContent=`
.cd-track{position:relative;height:30px;border-radius:99px;background:#6a1f3a;border:1px solid #4a3069;margin:18px 6px 4px}
.cd-win{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#2e7d55,#52c487);border-radius:99px}
.cd-mark{position:absolute;left:0;top:-10px;width:6px;height:50px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 12px #fff;transition:left .9s cubic-bezier(.15,.8,.25,1)}
.cd-scale{display:flex;justify-content:space-between;font-size:12px;color:#cdbce3;padding:0 4px}`;document.head.appendChild(s);st.css=s}
  st={...st,bar,modeB,slider,num,roll,stats,track,big,res};
  sc.on(slider,'input',()=>{st.t=Number(slider.value);clamp();paint(true)});
  sc.on(num,'change',()=>{const v=Number(String(num.value).replace(',','.'));st.t=Number.isFinite(v)?v:st.t;clamp();paint()});
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{},h('span',{class:'ca-lbl'},'Sentido'),h('div',{class:'ca-seg',role:'group','aria-label':'Sentido da aposta'},modeB)),
      h('div',{},h('label',{class:'ca-lbl'},'Valor alvo (0.00–100.00)'),slider,num),roll,K.histStrip(A,'dice',sc)),
    h('div',{class:'ca-panel'},stats,track,scale,big,res)));
  sc.on(bar.input,'input',()=>paint(true));
  paint();
}
function clamp(){const[lo,hi]=limits(st.mode);st.t=Math.min(hi,Math.max(lo,Math.round(st.t*100)/100))}
function paint(fromSlider){
  clamp();const n=wins(st.mode,st.t),chance=n/100,m=multOf(n),bet=st.bar.value();
  st.modeB.forEach((b,i)=>b.setAttribute('aria-pressed',String((i===0?'under':'over')===st.mode)));
  if(!fromSlider)st.slider.value=st.t;
  if(document.activeElement!==st.num)st.num.value=st.t.toFixed(2);
  const[a,b,c]=[...st.stats.querySelectorAll('b')];
  a.textContent=chance.toFixed(2)+'%';b.textContent=m.toFixed(2)+'×';c.textContent='🪙 '+K.fmt(Math.floor(bet*m));
  const win=st.track.querySelector('.cd-win');
  if(st.mode==='under'){win.style.left='0';win.style.width=st.t+'%'}else{win.style.left=st.t+'%';win.style.width=(100-st.t)+'%'}
}
async function go(){
  if(st.busy)return;
  const n=st.bar.read();if(!n)return;
  st.busy=true;st.roll.disabled=true;st.bar.lock(true);
  try{
    const tk=await A.bet(n,'dice');if(!tk)return;
    if(sc.dead){tk.pay(0,'abandonada');return}
    const idx=K.randInt(TOTAL),roll=idx/100;
    const win=st.mode==='under'?idx<Math.round(st.t*100):idx>Math.round(st.t*100);
    const mult=multOf(wins(st.mode,st.t)),payout=win?n*mult:0;
    st.pend={tk,roll,win,payout,mult};
    st.res.textContent='';st.res.className='ca-result';A.sfx('spin');
    const mark=st.track.querySelector('.cd-mark');
    const dur=K.still()?0:900;mark.style.transitionDuration=dur+'ms';mark.style.left=roll+'%';
    const t0=performance.now();
    await new Promise(r=>{
      const stop=sc.raf(now=>{const u=dur?Math.min(1,(now-t0)/dur):1;st.big.textContent=u<1?(K.rand()*100).toFixed(2):roll.toFixed(2);if(u>=1){r();return false}});
      sc.after(()=>{stop();r()},dur+80);
    });
    if(sc.dead)return;
    await settle();
  }finally{if(st){st.busy=false;st.roll.disabled=false;st.bar.lock(false)}}
}
async function settle(){
  const p=st.pend;if(!p)return;st.pend=null;
  const paid=await p.tk.pay(p.payout,(p.win?'Venceu ':'Perdeu ')+p.roll.toFixed(2));
  if(!st)return;
  st.big.textContent=p.roll.toFixed(2);
  st.res.textContent=p.win?'✅ Acertou! '+p.roll.toFixed(2)+' · prêmio 🪙 '+K.fmt(paid)+' ('+K.signed(paid-p.tk.amount)+')':'❌ Saiu '+p.roll.toFixed(2)+'. Aposta perdida.';
  st.res.className='ca-result '+(p.win?'win':'lose');A.sfx(p.win?(p.mult>=5?'big':'win'):'lose');paint();
}
export function unmount(){
  if(!st)return;
  /* resultado já sorteado: paga ao sair (idempotente) */
  if(st.pend){const p=st.pend;st.pend=null;p.tk.pay(p.payout,'saída')}
  sc&&sc.dispose();sc=null;const c=st.css;st=null;A=null;K=null;c&&c.remove();
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: só as escolhas da mesa (o dado é sorteado e pago no ato). */
export function getState(){return st?{bet:betNow(),mode:st.mode,t:st.t}:null}
export function restoreState(s){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(s.mode==='under'||s.mode==='over')st.mode=s.mode;
  if(Number.isFinite(s.t))st.t=s.t;paint();
}
export function thaw(){}
