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
  headEls.bal=h('b',{text:''});headEls.net=h('span',{});headEls.last=h('ul',{class:'ca-last','aria-label':'Últimas 5 jogadas'});
  return h('div',{class:'ca-head'},h('h3',{text:'Casa de Apostas do Véu'}),
    h('div',{class:'ca-sess'},h('span',{class:'ca-chip'},'🪙 ',headEls.bal),headEls.net,headEls.last));
}
function paintHead(){
  if(!root||!api)return;
  const b=fmt(api.getBalance());if(headEls.bal.textContent!==b)headEls.bal.textContent=b;
  const n=api.net(),t=(n>0?'Lucro da sessão: ':n<0?'Prejuízo da sessão: ':'Sessão: ')+(n===0?'zerada':signed(n)+' 🪙');
  if(headEls.net.textContent!==t){headEls.net.textContent=t;headEls.net.className='ca-chip '+(n>0?'ca-pos':n<0?'ca-neg':'')}
  const rows=api.history().slice(0,5);
  headEls.last.replaceChildren(...(rows.length?rows:[null]).map(r=>r?h('li',{class:r.net>0?'ca-pos':r.net<0?'ca-neg':''},(GAMES.find(g=>g.id===r.game)?.ico||'🎰')+' '+(r.net>0?'▲ ':r.net<0?'▼ ':'● ')+signed(r.net)):h('li',{text:'Últimas 5 jogadas: nenhuma ainda'})));
}
function showLobby(){
  stage.replaceChildren(h('p',{class:'ca-note'},'Escolha um jogo. A aposta sai do seu saldo de Óbolos na hora e o prêmio volta na resolução. Óbolos são moeda fora das regras do RPG.'),
    h('div',{class:'ca-grid',role:'list'},GAMES.map(g=>h('button',{type:'button',class:'ca-card',role:'listitem',onclick:()=>openGame(g.id)},
      h('span',{class:'ca-ico','aria-hidden':'true'},g.ico),h('strong',{},g.name),h('span',{},g.desc),h('em',{},g.tag)))));
  stage.querySelector('.ca-card')?.focus({preventScroll:true});
}
async function closeGame(){
  const g=cur;cur=null;curId='';
  try{if(g&&g.unmount)await g.unmount()}catch(e){console.warn('[casa] unmount',e)}
  [...scopes].forEach(s=>s.dispose());scopes.clear();
  try{api&&api.forfeit()}catch(e){}
}
async function openGame(id){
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
  stage.replaceChildren(h('div',{class:'ca-gamehead'},back,h('h4',{text:meta.ico+' '+meta.name})),box);
  cur=mod;curId=id;
  try{await mod.mount(box,Object.assign(Object.create(api),{kit}))}
  catch(e){console.warn('[casa] mount',id,e);api.toast('Esse jogo falhou ao abrir.');await closeGame();showLobby()}
}
async function goBack(){
  if(api.hold()){api.toast('🎰 Termine a rodada antes de voltar: sair agora perde a aposta.');return}
  token++;await closeGame();if(root)showLobby();
}
export function mount(host,a,o){
  unmount();api=a;opts=o||{};
  if(!document.getElementById('casaCss')){const s=document.createElement('style');s.id='casaCss';s.textContent=CSS;document.head.appendChild(s)}
  root=h('div',{class:'ca-root'});stage=h('div',{class:'ca-stage'});
  root.append(sessionHead(),stage);host.replaceChildren(root);
  off=[api.on('change',paintHead)];paintHead();showLobby();
}
export function unmount(){
  token++;
  const g=cur;cur=null;curId='';
  try{g&&g.unmount&&g.unmount()}catch(e){console.warn('[casa] unmount',e)}
  [...scopes].forEach(s=>s.dispose());scopes.clear();
  try{api&&api.forfeit()}catch(e){}
  off.forEach(f=>{try{f()}catch(e){}});off=[];
  if(root){root.remove();root=null}
  stage=null;api=null;headEls={};
}
