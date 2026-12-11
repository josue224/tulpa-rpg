/* ===================================================================
   TULPA · CASA DE APOSTAS — lobby e kit compartilhado
   Módulo ES carregado por import() quando a pessoa abre a Casa (ponte em
   js/60zq-vila-areas.js). Cada jogo é outro módulo (crash, mines, plinko,
   dice, keno, roulette, hilo) importado só quando escolhido, com
   mount(container, api) e unmount(). Nada aqui toca o escopo global.
   =================================================================== */
const GAMES=[
  {id:'crash',name:'Crash · Sobrecarga',ico:'📈',desc:'O multiplicador sobe até colapsar. Retire antes.',tag:'Tempo real'},
  {id:'mines',name:'Mines · Campo de Interferência',ico:'💣',desc:'Grade 5×5: revele casas seguras e fuja das minas.',tag:'Risco à escolha'},
  {id:'plinko',name:'Plinko · Queda do Oráculo',ico:'🔮',desc:'Solte esferas por uma pirâmide de pinos.',tag:'Várias esferas'},
  {id:'dice',name:'Dice · Dado do Destino',ico:'🎲',desc:'Abaixo ou acima? Você define a chance.',tag:'Chance livre'},
  {id:'keno',name:'Keno · Tábua dos Símbolos',ico:'🔢',desc:'Marque até 10 números de 40 e veja o sorteio.',tag:'Sorteio de 10'},
  {id:'roulette',name:'Roleta do Perseus',ico:'🎡',desc:'Roleta europeia com mesa completa de fichas.',tag:'Mesa de fichas'},
  {id:'hilo',name:'Hi-Lo · Cartas da Fortuna',ico:'🃏',desc:'Maior ou menor? Encadeie acertos e retire.',tag:'Sequência'}
];
const CSS=`
.ca-root{--ca-bg:#150b20;--ca-bg2:#1f1130;--ca-bg3:#2b1a42;--ca-line:#4a3069;--ca-txt:#f6edff;--ca-mut:#cdbce3;--ca-gold:#f4c95d;--ca-gold2:#c98f1e;--ca-vio:#9b6bff;--ca-ok:#7be3a0;--ca-bad:#ff8c9a;
  /* o salão é escuro em qualquer estética: as regras de texto da estética calculam em cima destas cores */
  --text:#f6edff;--accent:#f4c95d;--panel:#150b20;--panel2:#1f1130;--line:#4a3069;--head-text:#f4c95d;
  display:flex;flex-direction:column;gap:12px;color:var(--ca-txt);background:linear-gradient(180deg,var(--ca-bg),#0e0716);border:1px solid var(--ca-line);border-radius:14px;padding:12px;font-size:15px;line-height:1.4;min-width:0}
.ca-root *{box-sizing:border-box}
.ca-root button,.ca-root input,.ca-root select{font:inherit;color:inherit}
.ca-root button{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:1px solid var(--ca-line);background:var(--ca-bg3);cursor:pointer;font-weight:700}
.ca-root button:hover:not(:disabled){border-color:var(--ca-gold);background:#37215a}
.ca-root button:focus-visible,.ca-root input:focus-visible,.ca-root select:focus-visible{outline:3px solid var(--ca-gold);outline-offset:2px}
.ca-root button:disabled{opacity:.5;cursor:not-allowed}
.ca-root .ca-primary{background:linear-gradient(180deg,var(--ca-gold),var(--ca-gold2));color:#2a1700;border-color:#ffe9a8}
.ca-root .ca-primary:hover:not(:disabled){background:linear-gradient(180deg,#ffe08a,var(--ca-gold2))}
.ca-root .ca-danger{background:#6a1f3a;border-color:#ff8c9a}
.ca-root input[type=text],.ca-root input[type=number],.ca-root select{min-height:44px;width:100%;padding:6px 10px;border-radius:10px;border:1px solid var(--ca-line);background:#0e0716}
.ca-root input[type=range]{width:100%;min-height:44px;accent-color:var(--ca-gold)}
.ca-head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
.ca-head h3{margin:0;font-size:18px;color:var(--ca-gold)}
.ca-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:99px;background:var(--ca-bg2);border:1px solid var(--ca-line);font-weight:700;white-space:nowrap}
.ca-chip b{color:var(--ca-gold)}
.ca-pos{color:var(--ca-ok)}.ca-neg{color:var(--ca-bad)}
.ca-sess{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:13px;color:var(--ca-mut)}
.ca-last{display:flex;gap:6px;flex-wrap:wrap;margin:0;padding:0;list-style:none}
.ca-last li{padding:2px 8px;border-radius:8px;background:var(--ca-bg2);border:1px solid var(--ca-line);font-size:12px}
.ca-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.ca-card{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:14px!important;min-height:120px;background:linear-gradient(160deg,#2b1a42,#1a0f2a)!important}
.ca-card .ca-ico{font-size:30px;line-height:1}.ca-card strong{font-size:15px;color:var(--ca-gold)}.ca-card span{font-weight:400;color:var(--ca-mut);font-size:13px}
.ca-card em{font-style:normal;font-size:12px;padding:1px 8px;border-radius:99px;border:1px solid var(--ca-vio);color:#dcc9ff;margin-top:auto}
.ca-stage{display:flex;flex-direction:column;gap:12px;min-width:0}
.ca-gamehead{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ca-gamehead h4{margin:0;font-size:16px;flex:1;min-width:0}
.ca-panel{background:var(--ca-bg2);border:1px solid var(--ca-line);border-radius:12px;padding:10px;min-width:0}
.ca-two{display:grid;grid-template-columns:minmax(240px,300px) minmax(0,1fr);gap:12px;align-items:start}
.ca-lbl{display:block;font-size:13px;color:var(--ca-mut);margin:0 0 4px;font-weight:700}
.ca-bet{display:flex;flex-direction:column;gap:8px}
.ca-bet .ca-quick{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.ca-bet .ca-quick button{padding:4px;font-size:13px}
.ca-msg{min-height:20px;font-size:13px;color:var(--ca-bad)}.ca-msg.ok{color:var(--ca-ok)}
.ca-bal{font-size:13px;color:var(--ca-mut)}.ca-bal b{color:var(--ca-gold)}
.ca-hist{display:flex;gap:6px;flex-wrap:wrap;margin:0;padding:0;list-style:none;min-height:26px}
.ca-hist li{padding:2px 8px;border-radius:8px;border:1px solid var(--ca-line);background:var(--ca-bg);font-size:12px;font-weight:700}
.ca-big{font-size:clamp(28px,6vw,46px);font-weight:900;text-align:center;font-variant-numeric:tabular-nums;color:var(--ca-gold)}
.ca-result{min-height:26px;text-align:center;font-weight:800}
.ca-result.win{color:var(--ca-ok)}.ca-result.lose{color:var(--ca-bad)}
.ca-canvas{display:block;width:100%;background:#0b0612;border:1px solid var(--ca-line);border-radius:10px}
.ca-row{display:flex;gap:8px;flex-wrap:wrap;align-items:end}.ca-row>*{flex:1 1 120px;min-width:0}
.ca-seg{display:flex;gap:6px}.ca-seg button{flex:1}.ca-seg button[aria-pressed=true]{background:var(--ca-vio);border-color:#e1d2ff;color:#fff}
.ca-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ca-note{font-size:12px;color:var(--ca-mut);margin:0}

.ca-tabs{display:flex;gap:8px;flex-wrap:wrap}.ca-tabs button{flex:1 1 150px}.ca-tabs button[aria-pressed=true]{background:linear-gradient(180deg,var(--ca-gold),var(--ca-gold2));color:#2a1700;border-color:#ffe9a8}
.ca-root .ca-help{flex:0 0 44px;border-radius:99px;font-weight:900;color:var(--ca-gold);border-color:var(--ca-gold)}
.cp-list{display:flex;flex-direction:column;gap:8px}.cp-row{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;padding:8px;border:1px solid var(--ca-line);border-radius:10px;background:var(--ca-bg)}
.cp-row .cp-g{display:flex;flex-direction:column;flex:1 1 150px;min-width:0}.cp-row small{color:var(--ca-mut)}
.cp-h{margin:12px 0 6px;font-size:14px;color:var(--ca-gold)}.cp-online{margin-top:8px}.cp-recent li{flex:1 1 100%;font-size:13px}.cp-ha{white-space:nowrap}
.cp-notice{border-color:var(--ca-bad)!important;margin-top:8px}
.ca-cd{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(14,7,22,.78);border-radius:12px}
.ca-cd b{font-size:clamp(64px,18vw,120px);color:var(--ca-gold);line-height:1;font-variant-numeric:tabular-nums}.ca-cd span{color:var(--ca-txt);font-weight:700}
.ca-stage{position:relative}
.ca-shake{animation:ca-treme .45s}
@keyframes ca-treme{20%{transform:translate(-7px,2px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,0)}}
.ca-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4}
.ca-fx i{position:absolute;left:50%;top:45%;width:8px;height:8px;border-radius:50%;background:var(--ca-gold);box-shadow:0 0 10px var(--ca-gold);animation:ca-voa .9s ease-out forwards}
@keyframes ca-voa{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
.ca-fx b{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:clamp(30px,8vw,64px);color:var(--ca-gold);text-shadow:0 0 18px #000,0 0 30px var(--ca-gold);animation:ca-sobe 1.1s ease-out forwards}
@keyframes ca-sobe{0%{transform:scale(.4);opacity:0}25%{transform:scale(1.1);opacity:1}100%{transform:translateY(-24px);opacity:0}}
@media (max-width:700px){.ca-two{grid-template-columns:minmax(0,1fr)}.ca-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
@media (prefers-reduced-motion:reduce){.ca-root *{transition-duration:0s!important;animation-duration:0s!important}}
`;
const scopes=new Set();
let root=null,api=null,cur=null,curId='',stage=null,off=[],token=0,opts={},headEls={};

/* ---------- kit ---------- */
function h(tag,props,...kids){
  const el=document.createElement(tag);
  if(props)for(const[k,v]of Object.entries(props)){
    if(v==null||v===false)continue;
    if(k==='class')el.className=v;else if(k==='text')el.textContent=v;
    else if(k.startsWith('on')&&typeof v==='function')el.addEventListener(k.slice(2),v);
    else if(k==='style'&&typeof v==='object')Object.assign(el.style,v);
    else el.setAttribute(k,v===true?'':String(v));
  }
  kids.flat(9).forEach(c=>{if(c==null||c===false)return;el.append(c.nodeType?c:document.createTextNode(String(c)))});
  return el;
}
const fmt=n=>Math.floor(Number(n)||0).toLocaleString('pt-BR');
const fmtX=m=>(Math.floor((Number(m)||0)*100+1e-9)/100).toFixed(2)+'×';
const signed=n=>(n>0?'+':n<0?'−':'±')+fmt(Math.abs(n));
function rand(){const a=new Uint32Array(2);crypto.getRandomValues(a);return(a[0]*2097152+(a[1]>>>11))/9007199254740992}
function randInt(n){return Math.floor(rand()*n)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=randInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const still=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function scope(){
  const raf=new Set(),to=new Set(),iv=new Set(),ls=[];let dead=false;
  const s={
    raf(fn){if(dead)return()=>{};const q={id:0,on:true};
      const loop=t=>{if(!q.on||dead)return;if(fn(t)===false){q.on=false;raf.delete(q);return}q.id=requestAnimationFrame(loop)};
      raf.add(q);q.id=requestAnimationFrame(loop);return()=>{q.on=false;cancelAnimationFrame(q.id);raf.delete(q)}},
    after(fn,ms){if(dead)return()=>{};const id=setTimeout(()=>{to.delete(id);if(!dead)fn()},ms);to.add(id);return()=>{clearTimeout(id);to.delete(id)}},
    every(fn,ms){if(dead)return()=>{};const id=setInterval(()=>{if(!dead)fn()},ms);iv.add(id);return()=>{clearInterval(id);iv.delete(id)}},
    on(t,ev,fn,o){t.addEventListener(ev,fn,o);ls.push([t,ev,fn,o]);return()=>t.removeEventListener(ev,fn,o)},
    dispose(){dead=true;raf.forEach(q=>{q.on=false;cancelAnimationFrame(q.id)});raf.clear();to.forEach(clearTimeout);to.clear();iv.forEach(clearInterval);iv.clear();ls.forEach(([t,e,f,o])=>t.removeEventListener(e,f,o));ls.length=0;scopes.delete(s)},
    get dead(){return dead}
  };
  scopes.add(s);return s;
}
let uidN=0;
/* barra de aposta padrão: Mín, 1/2, 2x, Máx, saldo sempre visível. read() valida (inteiro, >=1, <= saldo) */
function betBar(A,sc,o={}){
  const id='cab'+(++uidN),input=h('input',{type:'text',inputmode:'numeric',autocomplete:'off',id,'aria-describedby':id+'m',value:String(Math.max(1,Math.min(o.start||10,A.getBalance()||1)))});
  const msg=h('div',{class:'ca-msg',id:id+'m',role:'status','aria-live':'polite'});
  const bal=h('div',{class:'ca-bal'},'Saldo: ',h('b',{text:'🪙 '+fmt(A.getBalance())}));
  const cur=()=>{const n=Number(input.value.replace(/\D/g,''));return Number.isFinite(n)?n:0};
  const set=n=>{n=Math.max(1,Math.min(Math.floor(n),Math.max(1,A.getBalance())));input.value=String(n);msg.textContent='';A.sfx('click')};
  const btn=(t,label,fn)=>h('button',{type:'button','aria-label':label,onclick:fn},t);
  const quick=h('div',{class:'ca-quick'},btn('Mín','Aposta mínima',()=>set(1)),btn('½','Metade da aposta',()=>set(cur()/2)),btn('2×','Dobrar a aposta',()=>set(cur()*2)),btn('Máx','Apostar todo o saldo',()=>set(A.getBalance())));
  sc.on(input,'input',()=>{const v=input.value.replace(/\D/g,'').slice(0,9);if(v!==input.value)input.value=v;msg.textContent=''});
  const el=h('div',{class:'ca-bet'},h('label',{class:'ca-lbl',for:id},o.label||'Aposta (Óbolos)'),input,quick,bal,msg);
  const offB=A.on('change',()=>{const b=bal.querySelector('b'),t='🪙 '+fmt(A.getBalance());if(b.textContent!==t)b.textContent=t});
  const _d=sc.dispose;sc.dispose=function(){offB();_d()};
  const ui={el,input,msg,
    fail(t){msg.className='ca-msg';msg.textContent=t;A.sfx('error');return null},
    ok(t){msg.className='ca-msg ok';msg.textContent=t||''},
    read(){const s=input.value.trim();
      if(!/^\d{1,9}$/.test(s))return ui.fail('Digite um valor inteiro de Óbolos.');
      const n=Number(s);if(!Number.isSafeInteger(n)||n<1)return ui.fail('A aposta mínima é 1 Óbolo.');
      if(n>A.getBalance())return ui.fail('Saldo insuficiente: você tem 🪙 '+fmt(A.getBalance())+'.');
      msg.textContent='';return n},
    lock(on){input.disabled=on;quick.querySelectorAll('button').forEach(b=>b.disabled=on)},
    value:cur,set};
  return ui;
}
/* histórico recente do jogo (esta sessão) */
function histStrip(A,game,sc,n=8){
  const ul=h('ul',{class:'ca-hist','aria-label':'Resultados recentes'});
  const paint=()=>{const rows=A.history(game).slice(0,n);ul.replaceChildren(...(rows.length?rows:[null]).map(r=>r?h('li',{class:r.net>0?'ca-pos':r.net<0?'ca-neg':'',title:r.label||''},(r.net>0?'▲ ':r.net<0?'▼ ':'● ')+signed(r.net)):h('li',{text:'Sem jogadas ainda'})))};
  paint();const o=A.on('change',paint);const _d=sc.dispose;sc.dispose=function(){o();_d()};
  return ul;
}
function fit(cv,ratio,max){
  const w=Math.max(200,Math.min(max||900,Math.floor(cv.parentElement?.clientWidth||cv.clientWidth||320))),dpr=Math.min(2,window.devicePixelRatio||1),hh=Math.round(w*ratio);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(hh*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(hh*dpr)}
  cv.style.height=hh+'px';const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return{w,h:hh,x};
}
const kit={h,fmt,fmtX,signed,rand,randInt,shuffle,still,scope,betBar,histStrip,fit};

/* ---------- lobby ---------- */
function sessionHead(){
  headEls.bal=h('b',{text:''});headEls.net=h('span',{});headEls.mult=h('span',{class:'ca-chip ca-s-mult'});headEls.seq=h('span',{class:'ca-chip ca-s-seq'});headEls.last=h('ul',{class:'ca-last','aria-label':'Últimas 5 jogadas'});
  return h('div',{class:'ca-head'},h('h3',{text:'Casa de Apostas do Véu'}),
    h('div',{class:'ca-sess'},h('span',{class:'ca-chip'},'🪙 ',headEls.bal),headEls.net,headEls.mult,headEls.seq,headEls.last));
}
function paintHead(){
  if(!root||!api)return;
  const b=fmt(api.getBalance());if(headEls.bal.textContent!==b)headEls.bal.textContent=b;
  const n=api.net(),t=(n>0?'Lucro da sessão: ':n<0?'Prejuízo da sessão: ':'Sessão: ')+(n===0?'zerada':signed(n)+' 🪙');
  if(headEls.net.textContent!==t){headEls.net.textContent=t;headEls.net.className='ca-chip '+(n>0?'ca-pos':n<0?'ca-neg':'')}
  contas();
  const mt='Maior: '+(stats.mult?fmtX(stats.mult):'—'),sq='Melhor sequência: '+stats.seq;
  if(headEls.mult.textContent!==mt)headEls.mult.textContent=mt;
  if(headEls.seq.textContent!==sq)headEls.seq.textContent=sq;
  const topo=api.history()[0];
  if(topo&&topo.t!==visto){visto=topo.t;juice(topo)}
  const rows=api.history().slice(0,5);
  headEls.last.replaceChildren(...(rows.length?rows:[null]).map(r=>r?h('li',{class:r.net>0?'ca-pos':r.net<0?'ca-neg':''},(GAMES.find(g=>g.id===r.game)?.ico||'🎰')+' '+(r.net>0?'▲ ':r.net<0?'▼ ':'● ')+signed(r.net)):h('li',{text:'Últimas 5 jogadas: nenhuma ainda'})));
}
/* ---------- números da sessão e festa dos grandes prêmios (só visual) ---------- */
const stats={mult:0,seq:0};
let visto=0,fxT=null;
function contas(){
  const rows=api.history().slice().reverse();let s=0;
  for(const r of rows){
    s=r.net>0?s+1:r.net<0?0:s;if(s>stats.seq)stats.seq=s;
    const m=r.bet>0?r.payout/r.bet:0;if(r.net>0&&m>stats.mult)stats.mult=m;
  }
}
const calmo=()=>still()||window.tulpaQ==='leve';
function treme(){
  if(!stage||calmo())return;
  stage.classList.remove('ca-shake');void stage.offsetWidth;stage.classList.add('ca-shake');
  setTimeout(()=>stage&&stage.classList.remove('ca-shake'),480);
}
function festa(mult){
  if(!stage||calmo())return;
  clearTimeout(fxT);stage.querySelector('.ca-fx')?.remove();
  const fx=h('div',{class:'ca-fx','aria-hidden':'true'},h('b',{text:fmtX(mult)}));
  const n=Math.round(Math.min(60,18+mult*2)*(window.tulpaQF==null?1:window.tulpaQF));
  for(let i=0;i<n;i++){const a=rand()*6.283,d=80+rand()*190,p=h('i',{});p.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');p.style.setProperty('--dy',Math.round(Math.sin(a)*d)+'px');p.style.animationDelay=Math.round(rand()*160)+'ms';fx.append(p)}
  stage.append(fx);fxT=setTimeout(()=>fx.remove(),1300);
  if(mult>=10)[6,11,17].forEach((v,i)=>setTimeout(()=>api&&api.sfx('up',v),180+i*110));
}
function juice(r){
  if(!r||r.label==='abandonada')return;
  const m=r.bet>0?r.payout/r.bet:0;
  if(m>=5&&r.net>0)festa(m);
  else if(r.payout===0&&(r.game==='crash'||r.game==='mines'))treme();
}
/* ---------- abas: Jogos da Casa (solo, contra a banca) e Mesas PvP (só entre pessoas) ---------- */
let view='games',tabsEl=null,pvpDraft={g:'',bet:25,max:2},pvpSc=null,cdT=null;
function setTabs(){
  if(!tabsEl)return;
  tabsEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===view)));
}
function mkTabs(){
  tabsEl=h('div',{class:'ca-tabs',role:'group','aria-label':'Áreas da Casa de Apostas'},
    h('button',{type:'button','data-v':'games',onclick:()=>{if(guard())return;goTab('games')}},'🎰 Jogos da Casa'),
    h('button',{type:'button','data-v':'pvp',onclick:()=>{if(guard())return;goTab('pvp')}},'🏆 Mesas PvP'),
    h('button',{type:'button','data-v':'help',class:'ca-help',onclick:()=>api.tuto('casa-pvp'),'aria-label':'Como funciona a Casa de Apostas'},'?'));
  return tabsEl;
}
const guard=()=>{if(api.hold()){api.toast('🎰 Termine a rodada antes de trocar de área: sair agora perde a aposta.');return true}return false};
async function goTab(v){
  token++;await closeGame();if(!root)return;
  if(pvpSc){pvpSc.dispose();pvpSc=null}
  view=v;setTabs();v==='pvp'?showPvp():showLobby();
}
function showLobby(){
  view='games';setTabs();
  stage.replaceChildren(h('p',{class:'ca-note'},'Jogos da Casa: você aposta contra a banca. A aposta sai do seu saldo de Óbolos na hora e o prêmio volta na resolução. Óbolos são moeda fora das regras do RPG.'),
    h('div',{class:'ca-grid',role:'list'},GAMES.map(g=>h('button',{type:'button',class:'ca-card',role:'listitem',onclick:()=>openGame(g.id)},
      h('span',{class:'ca-ico','aria-hidden':'true'},g.ico),h('strong',{},g.name),h('span',{},g.desc),h('em',{},g.tag)))));
  stage.querySelector('.ca-card')?.focus({preventScroll:true});
}
async function closeGame(){
  const g=cur;cur=null;curId='';clearTimeout(cdT);cdT=null;
  try{if(g&&g.unmount)await g.unmount()}catch(e){console.warn('[casa] unmount',e)}
  [...scopes].forEach(s=>{if(s!==pvpSc)s.dispose()});
  try{api&&api.forfeit()}catch(e){}
}
/* contagem 3-2-1 antes de soltar a rodada retomada; tudo fica congelado atrás */
function countdown(host){
  return new Promise(res=>{
    const ov=h('div',{class:'ca-cd',role:'status','aria-live':'assertive'});host.append(ov);
    let n=3;const tick=()=>{
      if(!root||!ov.isConnected){res();return}
      ov.replaceChildren(h('b',{text:String(n)}),h('span',{text:'Retomando… prepare-se'}));api.sfx('tick');
      if(n===0){ov.remove();res();return}
      n--;cdT=setTimeout(tick,1000);
    };
    /* 3, 2, 1 em 3 s exatos; o "0" só fecha o overlay */
    tick();
  });
}
async function openGame(id,rs){
  if(!root)return;
  if(api.hold()){api.toast('🎰 Termine a rodada antes de trocar de jogo: sair agora perde a aposta.');return}
  const my=++token,meta=GAMES.find(g=>g.id===id);if(!meta)return;
  await closeGame();
  stage.replaceChildren(h('p',{class:'ca-note',role:'status'},'Abrindo '+meta.name+'…'));
  let mod;
  try{mod=await import(new URL('./'+id+'.js?v='+encodeURIComponent(opts.ver||''),import.meta.url).href)}
  catch(e){console.warn('[casa] módulo',id,e);if(my===token){api.toast('Não deu para abrir esse jogo agora.');showLobby()}return}
  if(my!==token||!root)return;
  const box=h('div',{class:'ca-stage',role:'region','aria-label':meta.name});
  const back=h('button',{type:'button',onclick:()=>goBack(),'aria-label':'Voltar ao lobby'},'← Lobby');
  const how=h('button',{type:'button',class:'ca-help','aria-label':'Como jogar '+meta.name,title:'Como jogar',onclick:()=>openHow(id)},'?');
  stage.replaceChildren(h('div',{class:'ca-gamehead'},back,h('h4',{text:meta.ico+' '+meta.name}),how),box);
  cur=mod;curId=id;
  try{await mod.mount(box,Object.assign(Object.create(api),{kit}))}
  catch(e){console.warn('[casa] mount',id,e);api.toast('Esse jogo falhou ao abrir.');await closeGame();showLobby();return}
  if(rs){
    /* retomada do Guarda-Memória: restaura congelado, conta 3-2-1 e só então solta */
    let tk=null,adopted=true;
    try{
      if(rs.ticket)tk=api.resume(rs.ticket);
      if(mod.restoreState){const r=mod.restoreState(rs.game,{ticket:tk});if(tk)adopted=r!==false}
    }catch(e){console.warn('[casa] restaurar',e);adopted=!tk}
    /* estado ilegível: o lance volta inteiro (nunca se perde por defeito do checkpoint) */
    if(tk&&!adopted){try{await tk.pay(tk.amount,'devolvida (retomada)');api.toast('Não deu para retomar a rodada: seu lance voltou.')}catch(e){}}
    if(tk&&adopted&&my===token){await countdown(box);if(my===token&&root)try{mod.thaw&&mod.thaw()}catch(e){console.warn('[casa] thaw',e)}}
    else try{mod.thaw&&mod.thaw()}catch(e){}
  }else if(!api.tutoSeen(id)){openHow(id,true)}
}
/* tutorial: abre pausando a rodada e retoma suave ao fechar */
function openHow(id,auto){
  const m=cur;
  api.tuto(id,{auto:!!auto,pause:()=>{try{m&&m.pause&&m.pause()}catch(e){}},resume:()=>{try{m&&m.resume&&m.resume()}catch(e){}}});
}
async function goBack(){
  if(api.hold()){api.toast('🎰 Termine a rodada antes de voltar: sair agora perde a aposta.');return}
  token++;await closeGame();if(root)showLobby();
}

/* ---------- Mesas PvP ---------- */
function validBet(raw,api){
  const s=String(raw).trim();
  if(!/^\d{1,6}$/.test(s))return{err:'Digite um lance inteiro de Óbolos (de 1 a 100.000).'};
  const n=Number(s);
  if(!Number.isSafeInteger(n)||n<1)return{err:'O lance mínimo é 1 Óbolo.'};
  if(n>100000)return{err:'O lance máximo por mesa é 🪙 100.000.'};
  if(n>api.getBalance())return{err:'Saldo insuficiente: você tem 🪙 '+fmt(api.getBalance())+'.'};
  return{n};
}
async function showPvp(){
  view='pvp';setTabs();
  const P=api.pvp;
  if(!P){stage.replaceChildren(h('p',{class:'ca-note'},'As Mesas PvP não carregaram. Feche e abra a Casa de novo.'));return}
  stage.replaceChildren(h('p',{class:'ca-note',role:'status'},'Abrindo o salão de mesas…'));
  const ok=await P.ensure();
  if(!root||view!=='pvp')return;
  if(!ok){stage.replaceChildren(h('p',{class:'ca-note'},'Não deu para abrir o salão de mesas agora. Tente de novo em instantes.'));return}
  const sc=pvpSc=scope();
  const games=P.games();if(!pvpDraft.g||!games.some(g=>g.id===pvpDraft.g))pvpDraft.g=(opts.game&&games.some(g=>g.id===opts.game)?opts.game:games[0]&&games[0].id)||'';
  const gsel=h('select',{id:'cp-g','aria-describedby':'cp-gd'},games.map(g=>h('option',{value:g.id,selected:g.id===pvpDraft.g},g.ico+' '+g.name)));
  const gd=h('p',{class:'ca-note',id:'cp-gd'});
  const bet=h('input',{type:'text',inputmode:'numeric',autocomplete:'off',id:'cp-b',value:String(pvpDraft.bet),'aria-describedby':'cp-bm'});
  const msg=h('div',{class:'ca-msg',id:'cp-bm',role:'status','aria-live':'polite'});
  const chips=h('div',{class:'ca-quick'},[10,25,50,100].map(v=>h('button',{type:'button',onclick:()=>{bet.value=String(v);pvpDraft.bet=v;msg.textContent='';api.sfx('click');paintForm()}},String(v))));
  const sizeSeg=h('div',{class:'ca-seg',role:'group','aria-label':'Número de jogadores'});
  const create=h('button',{type:'button',class:'ca-primary',onclick:()=>doCreate()},'Criar mesa de aposta');
  const potInfo=h('p',{class:'ca-note',role:'status','aria-live':'polite'});
  const list=h('div',{class:'cp-list',role:'list','aria-label':'Mesas abertas'});
  const online=h('div',{class:'cp-online'}),recent=h('ul',{class:'ca-last cp-recent','aria-label':'Histórico recente do salão'});
  const notice=h('div',{class:'ca-panel cp-notice',hidden:true,role:'alert'},
    h('b',{text:'🤖 Aqui não se aposta contra o Perseus'}),
    h('p',{class:'ca-note',text:'Na Casa de Apostas os Óbolos só vão a jogo contra outras pessoas. Contra o Perseus ou bots, jogue na Área Casual: é de graça e rende conquistas.'}),
    h('div',{class:'ca-row'},h('button',{type:'button',class:'ca-primary',onclick:()=>api.toCasual(pvpDraft.g)},'🎮 Ir à Área Casual'),h('button',{type:'button',onclick:()=>{notice.hidden=true}},'Entendi')));
  const perseus=h('button',{type:'button',onclick:()=>{notice.hidden=false;api.sfx('error');notice.scrollIntoView&&notice.scrollIntoView({block:'nearest'})}},'🤖 Jogar contra o Perseus');
  function curGame(){return games.find(g=>g.id===gsel.value)||games[0]}
  function paintForm(){
    const g=curGame();if(!g)return;pvpDraft.g=g.id;
    gd.textContent=g.desc+' · '+(g.max>2?'de 2 a '+g.max+' jogadores':'1 contra 1');
    if(pvpDraft.max<2||pvpDraft.max>g.max)pvpDraft.max=Math.min(2,g.max);
    sizeSeg.replaceChildren(...(g.max>2?Array.from({length:g.max-1},(_,i)=>i+2):[2]).map(n=>h('button',{type:'button','aria-pressed':String(n===pvpDraft.max),onclick:()=>{pvpDraft.max=n;api.sfx('click');paintForm()}},n===2?'1v1':'até '+n)));
    const v=validBet(bet.value,api);
    potInfo.textContent=v.n?('Cada jogador coloca 🪙 '+fmt(v.n)+'. Com '+pvpDraft.max+' jogadores o pote é de 🪙 '+fmt(v.n*pvpDraft.max)+': quem vencer leva tudo.'):'';
  }
  sc.on(gsel,'change',()=>{pvpDraft.g=gsel.value;paintForm()});
  sc.on(bet,'input',()=>{const v=bet.value.replace(/\D/g,'').slice(0,6);if(v!==bet.value)bet.value=v;msg.textContent='';if(v)pvpDraft.bet=Number(v);paintForm()});
  let busy=false;
  async function doCreate(){
    if(busy)return;const v=validBet(bet.value,api);
    if(!v.n){msg.className='ca-msg';msg.textContent=v.err;api.sfx('error');return}
    busy=true;create.disabled=true;
    try{await P.create({g:gsel.value,bet:v.n,max:pvpDraft.max})}
    catch(e){console.warn('[casa] mesa',e);api.toast('Não deu para criar a mesa agora.');busy=false;create.disabled=false}
  }
  let sig='';
  function paintLive(){
    if(!root||view!=='pvp')return;
    const t=P.tables(),on=P.online(),rc=P.recent(),bal=api.getBalance();
    const ha=at=>{const m=Math.floor((Date.now()-at)/60000);return !at||m<1?'agora':m<60?'há '+m+' min':'há '+Math.floor(m/60)+' h'};
    const sg=JSON.stringify([t.map(x=>[x.id,x.n,x.bet,x.max]),on,rc.map(x=>x.t+ha(x.at)),bal]);
    if(sg===sig)return;sig=sg;
    list.replaceChildren(...(t.length?t.map(x=>{
      const g=games.find(q=>q.id===x.g)||{ico:'🎲',name:x.g},poor=bal<x.bet;
      return h('div',{class:'cp-row',role:'listitem'},
        h('span',{class:'cp-g'},h('b',{text:g.ico+' '+g.name}),h('small',{text:'de '+x.hn})),
        h('span',{class:'ca-chip'},'Lance ',h('b',{text:'🪙 '+fmt(x.bet)})),
        h('span',{class:'ca-chip'},'Vagas ',h('b',{text:x.n+'/'+x.max})),
        h('span',{class:'ca-chip'},'Pote ',h('b',{text:'🪙 '+fmt(x.bet*x.n)})),
        h('button',{type:'button',class:'ca-primary',disabled:poor,title:poor?'Você precisa de 🪙 '+fmt(x.bet):'Entrar na mesa',onclick:()=>P.join(x.id)},poor?'Sem saldo':'Entrar'));
    }):[h('p',{class:'ca-note',text:'Nenhuma mesa aberta agora. Crie a sua acima e chame alguém da Vila.'})]));
    online.replaceChildren(h('span',{class:'ca-lbl',text:'🟢 Online na Vila agora ('+on.length+')'}),h('p',{class:'ca-note',text:on.length?on.join(' · '):'Ninguém mais por aqui. Abra uma mesa e avise a campanha.'}));
    recent.replaceChildren(...(rc.length?rc:[null]).map(r=>r?h('li',{},'🏆 '+r.t,h('small',{class:'cp-ha',text:' · '+ha(r.at)})):h('li',{text:'Nada por enquanto: a primeira vitória do salão fica aqui.'})));
  }
  paintForm();
  stage.replaceChildren(
    h('p',{class:'ca-note'},'Mesas PvP: todos colocam o mesmo lance fixo e o vencedor leva o pote inteiro. Só entre pessoas: nada de apostar contra o Perseus.'),
    h('div',{class:'ca-two'},
      h('div',{class:'ca-panel ca-bet'},
        h('label',{class:'ca-lbl',for:'cp-g'},'Jogo competitivo'),gsel,gd,
        h('label',{class:'ca-lbl',for:'cp-b'},'Lance fixo por jogador (Óbolos)'),bet,chips,msg,
        h('span',{class:'ca-lbl'},'Jogadores'),sizeSeg,potInfo,create,perseus,notice),
      h('div',{class:'ca-panel'},h('h4',{class:'cp-h',text:'🎲 Salão de Mesas Abertas'}),list,online,h('h4',{class:'cp-h',text:'📜 Histórico recente do Salão'}),recent)));
  paintLive();sc.every(paintLive,1200);
  const offC=api.on('change',()=>{sig='';paintLive()});const d=sc.dispose;sc.dispose=function(){offC();d()};
  gsel.focus({preventScroll:true});
}

/* ---------- ciclo de vida e Guarda-Memória ---------- */
export function getState(){
  if(!root)return null;
  let game=null;try{game=cur&&cur.getState?cur.getState():null}catch(e){console.warn('[casa] estado',e)}
  return{v:view,id:curId||'',game,pvp:{g:pvpDraft.g,bet:pvpDraft.bet,max:pvpDraft.max}};
}
async function restoreFrom(rs,tickets,cd){
  if(rs&&rs.pvp&&typeof rs.pvp==='object'){
    const b=Number(rs.pvp.bet);if(Number.isSafeInteger(b)&&b>0&&b<=100000)pvpDraft.bet=b;
    if(typeof rs.pvp.g==='string')pvpDraft.g=rs.pvp.g.slice(0,20);
    const m=Number(rs.pvp.max);if(Number.isInteger(m)&&m>=2&&m<=8)pvpDraft.max=m;
  }
  if(rs&&rs.v==='games'&&rs.id&&GAMES.some(g=>g.id===rs.id)){
    const tk=(tickets||[]).find(t=>t&&t.game===rs.id)||null;
    await openGame(rs.id,{game:rs.game,ticket:tk});return true;
  }
  if(rs&&rs.v==='pvp'){view='pvp';await showPvp();return true}
  return false;
}
export function mount(host,a,o){
  unmount();api=a;opts=o||{};view='games';
  if(!document.getElementById('casaCss')){const s=document.createElement('style');s.id='casaCss';s.textContent=CSS;document.head.appendChild(s)}
  root=h('div',{class:'ca-root'});stage=h('div',{class:'ca-stage'});
  root.append(sessionHead(),mkTabs(),stage);host.replaceChildren(root);
  visto=api.history()[0]?.t||0;
  off=[api.on('change',paintHead)];paintHead();
  if(opts.restore){
    showLobby();
    restoreFrom(opts.restore,opts.tickets,opts.countdown).then(ok=>{if(!ok&&root&&view==='games')showLobby()}).catch(e=>{console.warn('[casa] retomada',e);if(root)showLobby()});
  }else if(opts.tab==='pvp'){showPvp()}
  else showLobby();
}
export function unmount(){
  token++;
  const g=cur;cur=null;curId='';clearTimeout(cdT);cdT=null;
  try{g&&g.unmount&&g.unmount()}catch(e){console.warn('[casa] unmount',e)}
  [...scopes].forEach(s=>s.dispose());scopes.clear();pvpSc=null;
  try{api&&api.forfeit()}catch(e){}
  try{api&&api.pvp&&api.pvp.idle()}catch(e){}
  off.forEach(f=>{try{f()}catch(e){}});off=[];clearTimeout(fxT);
  if(root){root.remove();root=null}
  stage=null;api=null;headEls={};tabsEl=null;
}
