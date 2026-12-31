/* Plinko · Queda do Oráculo — o destino de cada esfera sai de R lançamentos de moeda justos; a animação só desenha o caminho. */
let sc=null,A=null,K=null,st=null;
const HOUSE=0.97;
const RISK={low:{lo:.5,hi:5.6,g:1.5,p:2.2},mid:{lo:.4,hi:13,g:3,p:3.4},high:{lo:.2,hi:29,g:5.1,p:4.5}};
const RISK_NAME={low:'Baixo',mid:'Médio',high:'Alto'};
function choose(n,k){let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
/* tabela de multiplicadores: perfil por risco, renormalizado para o retorno teórico de 97% */
function table(R,risk){
  const c=RISK[risk],prob=[],raw=[];
  for(let i=0;i<=R;i++){prob.push(choose(R,i)/Math.pow(2,R));const x=Math.abs(i-R/2)/(R/2);raw.push(c.lo+(c.hi*Math.pow(R/8,c.g)-c.lo)*Math.pow(x,c.p))}
  /* normaliza com o piso de 0,10× já dentro da conta e arredonda sempre para baixo: o retorno nunca passa de 97% */
  let k=1;for(let it=0;it<40;it++){const t=raw.reduce((s,v,i)=>s+Math.max(.1,v*k)*prob[i],0);k*=HOUSE/t}
  const m=raw.map(v=>Math.max(.1,Math.floor(v*k*100)/100));
  return{m,prob,rtp:m.reduce((s,v,i)=>s+v*prob[i],0)};
}
const slotColor=(i,R)=>{const x=Math.abs(i-R/2)/(R/2);return x<.34?'#b9acf5':x<.67?'#ffd873':'#ff9a5c'};
export function mount(box,api){
  A=api;K=api.kit;sc=K.scope();const{h}=K;
  st={risk:'mid',rows:12,balls:[],tbl:null,busy:false,last:0,cv:null,flash:{},stop:null};
  const bar=K.betBar(A,sc,{start:10});
  const riskB=Object.keys(RISK).map(r=>h('button',{type:'button','aria-pressed':String(r===st.risk),'data-r':r,onclick:()=>{st.risk=r;sync()}},RISK_NAME[r]));
  const rowB=[8,12,16].map(n=>h('button',{type:'button','aria-pressed':String(n===st.rows),'data-n':n,onclick:()=>{st.rows=n;sync()}},String(n)));
  const drop=h('button',{type:'button',class:'ca-primary',onclick:()=>dropBall()},'Soltar esfera');
  const info=h('p',{class:'ca-note',role:'status'});
  const res=h('div',{class:'ca-result',role:'status','aria-live':'polite'});
  const cv=h('canvas',{class:'ca-canvas','aria-label':'Pirâmide de pinos do Plinko'});
  st={...st,bar,riskB,rowB,info,res,cv};
  box.append(h('div',{class:'ca-two'},
    h('div',{class:'ca-panel ca-bet'},bar.el,h('div',{class:'ca-acao ca-bet'},drop),h('div',{},h('span',{class:'ca-lbl'},'Risco'),h('div',{class:'ca-seg',role:'group','aria-label':'Risco'},riskB)),
      h('div',{},h('span',{class:'ca-lbl'},'Linhas'),h('div',{class:'ca-seg',role:'group','aria-label':'Linhas'},rowB)),info,K.histStrip(A,'plinko',sc)),
    h('div',{class:'ca-mesa'},cv,res)));
  sync();sc.on(window,'resize',()=>{st.dirty=true});
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>{st.dirty=true});ro.observe(box);const d=sc.dispose;sc.dispose=function(){ro.disconnect();d()}}
  st.stop=sc.raf(loop);
}
function sync(){
  st.tbl=table(st.rows,st.risk);st.dirty=true;
  st.riskB.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.r===st.risk)));st.rowB.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===st.rows)));
  st.info.textContent='Retorno teórico: '+(st.tbl.rtp*100).toFixed(1)+'% · melhor canaleta: '+K.fmtX(Math.max(...st.tbl.m))+'. Pode soltar várias esferas seguidas.';
}
async function dropBall(){
  const now=performance.now();
  if(st.busy||now-st.last<140||st.balls.length>=24)return;
  st.busy=true;st.last=now;
  try{
    const n=st.bar.read();if(!n)return;
    const tk=await A.bet(n,'plinko',{safe:true});if(!tk)return;
    if(sc.dead){tk.pay(0,'abandonada');return}
    const R=st.rows,tbl=st.tbl,path=[];let j=0;
    for(let i=0;i<R;i++){const r=K.rand()<.5?1:0;j+=r;path.push(j)}
    const mult=tbl.m[j];
    st.balls.push({tk,R,path,j,mult,t0:performance.now(),dur:Math.max(.9,R*.115)*1000*(K.still()?.25:1),done:false,lastRow:-1});
    A.sfx('chip');
  }finally{st.busy=false}
}
function geo(w,hh,R){
  const top=30,bottom=hh-44,dx=Math.min((w-40)/(R+2),46),dy=(bottom-top)/(R+0.6);
  return{cx:w/2,top,dx,dy,slotY:top+dy*R+6};
}
function pos(g,R,path,u){/* u em [0,R]: progresso em linhas */
  const r=Math.min(R-1,Math.floor(u)),f=u-r;
  const j0=r?path[r-1]:0,j1=path[r];
  const x0=g.cx+(2*j0-r)*g.dx/2,x1=g.cx+(2*j1-(r+1))*g.dx/2;
  const y0=g.top+g.dy*r,y1=g.top+g.dy*(r+1);
  return{x:x0+(x1-x0)*f,y:y0+(y1-y0)*f-Math.sin(Math.PI*f)*g.dy*.32,row:r};
}
function loop(now){
  if(!st||sc.dead)return false;
  const active=st.balls.length||st.dirty||Object.values(st.flash).some(v=>v>now-40);
  if(!active)return;st.dirty=false;
  const{w,h:hh,x}=K.fit(st.cv,.9,560);
  const R=st.rows,g=geo(w,hh,R),tbl=st.tbl;
  x.clearRect(0,0,w,hh);x.fillStyle='#1d1233';x.fillRect(0,0,w,hh);
  x.fillStyle='#d9d5e2';
  for(let r=0;r<R;r++)for(let k=0;k<r+3;k++){const px=g.cx+(k-(r+2)/2)*g.dx,py=g.top+g.dy*r;x.beginPath();x.arc(px,py,Math.max(2.5,g.dx*.08),0,6.283);x.fill()}
  /* pinos que a esfera acabou de tocar acendem */
  x.fillStyle='#ffd873';for(const b of st.balls){if(b.done||b.lastRow<0)continue;const q=pos(g,b.R,b.path,b.lastRow),r=b.lastRow;x.beginPath();x.arc(q.x,g.top+g.dy*r,Math.max(4,g.dx*.13),0,6.283);x.fill()}
  /* canaletas */
  const sw=g.dx*.9,sh=26;x.font='700 '+Math.max(9,Math.min(13,g.dx*.31))+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let i=0;i<=R;i++){
    const cx=g.cx+(2*i-R)*g.dx/2,fl=st.flash[i]&&st.flash[i]>now?1:0;
    const alto=fl&&tbl.m[i]>=5&&!K.still()&&window.tulpaQ!=='leve';
    if(alto){const p=1-(st.flash[i]-now)/1600;x.strokeStyle='rgba(244,201,93,'+Math.max(0,1-p)+')';x.lineWidth=3;x.beginPath();x.arc(cx,g.slotY+sh/2,sw*(.5+Math.max(0,p)*1.6),0,6.283);x.stroke();x.shadowColor='#f4c95d';x.shadowBlur=18}
    x.fillStyle=fl?'#fff6c8':slotColor(i,R);x.beginPath();x.roundRect?x.roundRect(cx-sw/2,g.slotY+(fl?4:0),sw,sh,6):x.rect(cx-sw/2,g.slotY,sw,sh);x.fill();x.shadowBlur=0;
    x.fillStyle='#1d1233';const m=tbl.m[i];x.fillText(m>=100?Math.round(m)+'':m>=10?m.toFixed(1):m.toFixed(2),cx,g.slotY+sh/2+(fl?4:0));
  }
  /* esferas */
  for(const b of st.balls){
    if(b.done)continue;
    const u=Math.min(b.R,(now-b.t0)/b.dur*b.R);
    const p=pos(g,b.R,b.path,Math.min(u,b.R-.0001));
    let X=p.x,Y=p.y;
    if(u>=b.R){const f=Math.min(1,(now-b.t0-b.dur)/120);X=g.cx+(2*b.j-b.R)*g.dx/2;Y=g.top+g.dy*b.R+(g.slotY+12-g.top-g.dy*b.R)*f}
    if(p.row!==b.lastRow&&u<b.R){b.lastRow=p.row;if(p.row%2===0)A.sfx('tick')}
    x.fillStyle='#ffd873';x.beginPath();x.arc(X,Y,Math.max(5,g.dx*.2),0,6.283);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(X-g.dx*.06,Y-g.dx*.06,Math.max(1.5,g.dx*.06),0,6.283);x.fill();
    if(now-b.t0>=b.dur+120)land(b,now);
  }
  st.balls=st.balls.filter(b=>!b.done);
}
function land(b,now){
  if(b.done)return;b.done=true;
  st.flash[b.j]=now+(b.mult>=5?1600:700);
  const stake=b.tk.amount;
  b.tk.pay(stake*b.mult,'Canaleta '+K.fmtX(b.mult)).then(paid=>{
    if(!st||sc.dead)return;
    st.res.textContent=(paid>stake?'Ganhou ':paid===stake?'Empatou ':'Caiu em ')+K.fmtX(b.mult)+' · 🪙 '+K.fmt(paid)+' ('+K.signed(paid-stake)+')';
    st.res.className='ca-result '+(paid>stake?'win':paid<stake?'lose':'');
  });
  A.sfx(b.mult>=5?'big':b.mult>=1?'win':'lose');
}
export function unmount(){
  if(!st)return;
  /* o destino de cada esfera já está sorteado: paga todas ao sair, sem perder nem duplicar (pay é idempotente) */
  st.balls.forEach(b=>{if(!b.done){b.done=true;b.tk.pay(b.tk.amount*b.mult,'Canaleta '+K.fmtX(b.mult))}});
  st.balls=[];sc&&sc.dispose();sc=null;st=null;A=null;K=null;
}
const betNow=()=>{try{return st.bar.value()}catch(e){return 0}};

/* Guarda-Memória: só as escolhas da mesa. Esferas em queda já têm resultado sorteado e são pagas ao sair. */
export function getState(){return st?{bet:betNow(),risk:st.risk,rows:st.rows}:null}
export function restoreState(s){
  if(!st||!s||typeof s!=='object')return;
  if(Number.isSafeInteger(s.bet)&&s.bet>0)st.bar.set(s.bet);
  if(RISK[s.risk])st.risk=s.risk;if([8,12,16].includes(s.rows))st.rows=s.rows;sync();
}
export function thaw(){}
