/* ===================================================================
   TULPA · CASA DE APOSTAS — lobby e kit compartilhado
   Módulo ES carregado por import() quando a pessoa abre a Casa (ponte em
   js/60zq-vila-areas.js). Cada jogo é outro módulo (crash, mines, plinko,
   dice, keno, roulette, hilo) importado só quando escolhido, com
   mount(container, api) e unmount(). Nada aqui toca o escopo global.
   =================================================================== */
/* panos e pedras pintados em tools/casino/arte.py (só visual) */
const ARTE='f3eabbf19b';
const pint=n=>'url("'+new URL('../../assets/casino/'+n+'.webp?a='+ARTE,import.meta.url).href+'")';
const GAMES=[
  {id:'crash',name:'Crash · Sobrecarga',curto:'Sobrecarga',desc:'O valor sobe até colapsar. Retire antes.',felt:'#1b1c3d'},
  {id:'mines',name:'Mines · Campo de Interferência',curto:'Campo de Interferência',desc:'Abra casas seguras e fuja das minas.',felt:'#12363b'},
  {id:'plinko',name:'Plinko · Queda do Oráculo',curto:'Queda do Oráculo',desc:'Solte esferas por uma pirâmide de pinos.',felt:'#2d1d4b'},
  {id:'dice',name:'Dice · Dado do Destino',curto:'Dado do Destino',desc:'Abaixo ou acima? Você escolhe a chance.',felt:'#4a1f2c'},
  {id:'keno',name:'Keno · Tábua dos Símbolos',curto:'Tábua dos Símbolos',desc:'Marque até 10 números e veja o sorteio.',felt:'#17315a'},
  {id:'roulette',name:'Roleta do Perseus',curto:'Roleta do Perseus',desc:'Roleta europeia com mesa de fichas.',felt:'#114232'},
  {id:'hilo',name:'Hi-Lo · Cartas da Fortuna',curto:'Cartas da Fortuna',desc:'Maior ou menor? Encadeie e retire.',felt:'#41213f'}
];
/* desenho de cada cartão do lobby: o próprio jogo em miniatura, sobre o pano dele */
const G='#ffd873',B='#f7f3e8';
const MINI={
  crash:()=>'<path d="M8 88C70 84 112 66 150 20" fill="none" stroke="'+G+'" stroke-width="5" stroke-linecap="round"/><path d="M8 88C70 84 112 66 150 20V100H8z" fill="'+G+'" opacity=".16"/><circle cx="150" cy="20" r="7" fill="'+B+'"/><path d="M168 14l8-8M172 24h11M166 34l8 7" stroke="'+B+'" stroke-width="3" stroke-linecap="round"/>',
  mines:()=>[0,1,2,3,4,5,6,7].map(i=>{const x=36+(i%4)*32,y=18+(i>>2)*34;return'<rect x="'+x+'" y="'+y+'" width="28" height="28" rx="6" fill="#fff" opacity="'+(i===2||i===5?.0:.16)+'"/>'+(i===2?'<path d="M'+(x+14)+' '+(y+4)+'l10 10-10 11-10-11z" fill="#8ff0b2"/>':i===5?'<circle cx="'+(x+14)+'" cy="'+(y+15)+'" r="9" fill="#ff8f98"/><path d="M'+(x+14)+' '+(y+2)+'v26M'+(x+1)+' '+(y+15)+'h26" stroke="#ff8f98" stroke-width="3"/>':'')}).join(''),
  plinko:()=>{let o='';for(let r=0;r<5;r++)for(let k=0;k<r+3;k++)o+='<circle cx="'+(100+(k-(r+2)/2)*22)+'" cy="'+(16+r*15)+'" r="3" fill="'+B+'"/>';for(let i=0;i<6;i++)o+='<rect x="'+(35+i*22)+'" y="86" width="19" height="10" rx="3" fill="'+(i===0||i===5?'#ff9a5c':i===1||i===4?G:'#a89af2')+'"/>';return o+'<circle cx="111" cy="38" r="7" fill="'+G+'"/>'},
  dice:()=>'<rect x="20" y="58" width="160" height="16" rx="8" fill="#ff8f98"/><rect x="20" y="58" width="92" height="16" rx="8" fill="#8ff0b2"/><rect x="64" y="46" width="6" height="40" rx="3" fill="'+B+'"/><text x="67" y="36" text-anchor="middle" font-size="24" font-weight="600" fill="'+G+'">29.41</text>',
  keno:()=>[3,7,12,18,21,25,30,34,39,40].map((n,i)=>{const x=36+(i%5)*32,y=34+(i>4)*36,h=i===1||i===6||i===8;return'<circle cx="'+x+'" cy="'+y+'" r="14" fill="'+(h?G:'#fff')+'" opacity="'+(h?1:.16)+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="14" font-weight="600" fill="'+(h?'#241a02':B)+'">'+n+'</text>'}).join(''),
  roulette:()=>{let o='';for(let i=0;i<18;i++){const a=i*Math.PI/9,b=a+Math.PI/9,p=t=>(100+Math.cos(t)*44).toFixed(1)+' '+(52+Math.sin(t)*44).toFixed(1);o+='<path d="M100 52L'+p(a)+'A44 44 0 0 1 '+p(b)+'z" fill="'+(i===0?'#2fa36b':i%2?'#c43a4e':'#14141f')+'"/>'}return o+'<circle cx="100" cy="52" r="27" fill="#114232" stroke="'+G+'" stroke-width="3"/><circle cx="128" cy="32" r="5" fill="'+B+'"/>'},
  hilo:()=>'<g transform="rotate(-9 70 54)"><rect x="46" y="18" width="50" height="70" rx="7" fill="'+B+'"/><text x="71" y="62" text-anchor="middle" font-size="28" font-weight="600" fill="#b3142f">7</text></g><g transform="rotate(8 126 54)"><rect x="102" y="18" width="50" height="70" rx="7" fill="'+B+'"/><text x="127" y="62" text-anchor="middle" font-size="28" font-weight="600" fill="#1a1a24">K</text></g><path d="M172 58V34m-8 8l8-9 8 9" fill="none" stroke="'+G+'" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  pvp:()=>'<ellipse cx="100" cy="58" rx="62" ry="28" fill="#fff" opacity=".14"/><circle cx="100" cy="56" r="13" fill="'+G+'"/><circle cx="24" cy="46" r="12" fill="'+B+'"/><path d="M6 86c0-24 36-24 36 0z" fill="'+B+'"/><circle cx="176" cy="46" r="12" fill="'+B+'"/><path d="M158 86c0-24 36-24 36 0z" fill="'+B+'"/>'
};
const pano=(id,felt)=>{const s=h('span',{class:'ca-pano','aria-hidden':'true',style:{'--felt':felt}});if(id!=='pvp')s.style.setProperty('--pint',pint(id));s.innerHTML='<svg viewBox="0 0 200 104" preserveAspectRatio="xMidYMid meet">'+MINI[id]()+'</svg>';return s};
const CSS=`
/* A casca (abas, controles, textos) segue a estética do site. Só a mesa de jogo (.ca-mesa) é cena:
   tem o pano próprio de cada jogo e textos claros fixos, em qualquer estética. */
.ca-root{--ca-bg:var(--panel);--ca-bg2:var(--panel2);--ca-line:var(--line);--ca-txt:var(--text);--ca-mut:var(--text-secondary,var(--text));--ca-gold:var(--text);--ca-ok:var(--success-text,var(--text));--ca-bad:var(--danger-text,var(--text));
  display:flex;flex-direction:column;gap:var(--sp-3);color:var(--ca-txt);font-size:15px;line-height:1.4;min-width:0}
.ca-mesa,.ca-pano{--ca-bg:#0d0d1c;--ca-bg2:rgba(255,255,255,.1);--ca-line:rgba(255,255,255,.24);--ca-txt:#f7f3e8;--ca-mut:#d9d5e2;--ca-gold:#ffd873;--ca-ok:#8ff0b2;--ca-bad:#ffb0b6;
  --text:#f7f3e8;--text-primary:#f7f3e8;--text-secondary:#d9d5e2;--text-muted:#d9d5e2;--head-text:#f7f3e8;--panel:#1b1c3d;--panel2:#2a2b52;--line:#6a6b92;--accent:#ffd873;--text-on-accent:#241a02;
  --success-text:#8ff0b2;--danger-text:#ffb0b6;--gold-text:#ffd873;background:var(--felt,#1b1c3d);color:#f7f3e8}
.ca-stage .ca-mesa,.ca-card>.ca-pano{background-image:var(--pint,none);background-size:cover;background-position:center}
.ca-root .ca-stage .cm-c[data-s=safe],.ca-root .ca-stage .cm-c[data-s=mine]{font-size:0;background-repeat:no-repeat;background-position:center;background-size:78%}
.ca-root .ca-stage .cm-c[data-s=safe]{background-image:var(--cm-gema)}.ca-root .ca-stage .cm-c[data-s=mine]{background-image:var(--cm-mina)}
.ca-mesa{border-radius:min(var(--ae-rad,12px),16px);padding:var(--sp-4);min-width:0;display:flex;flex-direction:column;gap:var(--sp-3)}
.ca-root *{box-sizing:border-box}
.ca-root button,.ca-root input,.ca-root select{font:inherit;color:inherit}
.ca-root button{min-height:44px;min-width:44px;margin:0;padding:6px 12px;border-radius:min(var(--ae-brad,8px),14px);border:0;background:var(--ca-bg2);color:var(--ca-txt);cursor:pointer;font-weight:600}
@media (hover:hover){.ca-root button:hover:not(:disabled){background:color-mix(in srgb,var(--ca-txt) 18%,var(--ca-bg2))}}
.ca-root button:focus-visible,.ca-root input:focus-visible,.ca-root select:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.ca-root button:disabled{opacity:.55;cursor:not-allowed}
.ca-root button[hidden]{display:none}
.ca-root .ca-primary{background:var(--accent);color:var(--text-on-accent);min-height:52px;font-size:16px}
@media (hover:hover){.ca-root .ca-primary:hover:not(:disabled){background:color-mix(in srgb,var(--accent) 86%,var(--text))}}
.ca-root .ca-primary:disabled{background:var(--ca-bg2);color:var(--ca-txt)}
.ca-root :is(input[type=text],input[type=number],select){min-height:44px;width:100%;margin:0;padding:6px 10px;border-radius:8px;border:1px solid var(--ca-line);background:var(--campo,var(--panel));font-size:16px}
.ca-root input[type=range]{width:100%;min-height:44px;accent-color:var(--accent)}
.ca-chip{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:2px 10px;border-radius:8px;background:var(--ca-bg2);font-weight:600;white-space:nowrap;font-size:13px}
.ca-chip b{color:var(--ca-gold)}
.ca-root .ca-pos{color:var(--ca-ok)}.ca-root .ca-neg{color:var(--ca-bad)}
.ca-sess{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px}
.ca-last{display:flex;gap:6px;flex-wrap:wrap;margin:0;padding:0;list-style:none}
.ca-last li{padding:3px 8px;border-radius:8px;background:var(--ca-bg2);font-size:13px}
/* sem rodada ainda não há número para mostrar */
.ca-root[data-vazio] :is(.ca-s-mult,.ca-s-seq,.ca-head .ca-last){display:none}
/* com um jogo aberto a tela é dele: saem as abas e os números da sessão */
.ca-root[data-jogo] :is(.ca-tabs,.ca-s-mult,.ca-s-seq,.ca-head .ca-last){display:none}
.ca-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--sp-3)}
.ca-root :is(.ca-card,.ca-card8){display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left;padding:0 0 var(--sp-3);overflow:hidden;font-weight:400}
.ca-card>.ca-pano,.ca-card8>.ca-pano{display:block;height:112px;margin-bottom:var(--sp-2)}
.ca-pano svg{display:block;width:100%;height:100%}
.ca-root :is(.ca-card,.ca-card8)>:is(strong,.ca-ds){padding:0 var(--sp-3)}
.ca-root :is(.ca-card,.ca-card8) strong{font-size:16px;font-weight:600;line-height:1.25}.ca-ds{font-size:13px;color:var(--ca-mut)}
.ca-stage{display:flex;flex-direction:column;gap:var(--sp-3);min-width:0;position:relative}
.ca-gamehead{display:flex;align-items:center;gap:var(--sp-2)}.ca-gamehead h4{margin:0;font:400 20px/1.2 var(--f-display);flex:1;min-width:0;color:inherit}
.ca-panel{background:var(--ca-bg2);border-radius:min(var(--ae-rad,12px),16px);padding:var(--sp-3);min-width:0}
.ca-panel :is(button,.ca-chip,.ca-last li,.ca-hist li):not(.ca-primary){background:var(--panel)}
.ca-mesa .ca-panel{background:rgba(255,255,255,.1)}
.ca-two{display:grid;grid-template-columns:minmax(240px,288px) minmax(0,1fr);gap:var(--sp-3);align-items:start}
.ca-lbl{display:block;font-size:13px;color:var(--ca-mut);margin:0 0 4px;font-weight:600}
.ca-bet{display:flex;flex-direction:column;gap:var(--sp-2)}
.ca-bet .ca-quick{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.ca-bet .ca-quick button{padding:4px;font-size:14px}
.ca-msg{font-size:13px;color:var(--ca-bad)}.ca-msg:empty{display:none}.ca-msg.ok{color:var(--ca-ok)}
.ca-bal{font-size:13px;color:var(--ca-mut)}.ca-bal b{color:var(--ca-gold)}
.ca-hist{display:flex;gap:6px;flex-wrap:wrap;margin:0;padding:0;list-style:none;min-height:26px}
.ca-hist li{padding:2px 8px;border-radius:8px;background:var(--ca-bg2);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.ca-mesa .ca-hist{flex-wrap:nowrap;overflow:hidden}.ca-mesa .ca-hist li{flex:none}
.ca-big{font:600 clamp(40px,7vw,68px)/1 var(--f-ui);text-align:center;font-variant-numeric:tabular-nums;color:var(--ca-gold)}
.ca-result{min-height:26px;text-align:center;font-weight:600;font-size:16px}
.ca-result.win{color:var(--ca-ok)}.ca-result.lose{color:var(--ca-bad)}
.ca-canvas{display:block;width:100%;border-radius:10px}
.ca-row{display:flex;gap:var(--sp-2);flex-wrap:wrap;align-items:end}.ca-row>*{flex:1 1 100px;min-width:0}
.ca-seg{display:flex;gap:4px}.ca-seg button{flex:1;padding:4px 6px}
.ca-root .ca-seg button[aria-pressed=true],.ca-root .ca-tabs button[aria-pressed=true]{background:var(--accent);color:var(--text-on-accent)}
.ca-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ca-note{font-size:13px;color:var(--ca-mut);margin:0}
/* números da rodada: o que vale agora, o que vem depois */
.ca-num{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--sp-2);text-align:center}
.ca-num span{display:block;font-size:13px;color:var(--ca-mut)}.ca-num b{display:block;font-size:20px;line-height:1.2;font-variant-numeric:tabular-nums;font-weight:600}.ca-num .ag b{color:var(--ca-gold)}
.ca-tabs{display:flex;gap:var(--sp-2)}.ca-tabs button{flex:1 1 0}
.ca-root .ca-help{flex:0 0 44px;border-radius:50%;padding:0}
.cp-list{display:flex;flex-direction:column;gap:8px}.cp-row{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;padding:8px;border-radius:10px;background:var(--panel)}
.cp-row .cp-g{display:flex;flex-direction:column;flex:1 1 150px;min-width:0}.cp-row small{color:var(--ca-mut)}
.cp-h{margin:var(--sp-3) 0 var(--sp-2);font:600 15px/1.3 var(--f-ui);color:inherit}.cp-h:first-child{margin-top:0}.cp-online{margin-top:var(--sp-3)}.cp-recent li{flex:1 1 100%;font-size:13px}.cp-ha{white-space:nowrap}
.cp-notice{border:2px solid var(--ca-bad);margin-top:8px}
.ca-cd{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(13,13,28,.86);border-radius:12px}
.ca-cd b{font-size:clamp(64px,18vw,120px);color:#ffd873;line-height:1;font-variant-numeric:tabular-nums}.ca-cd span{color:#f7f3e8;font-weight:600}
.ca-shake{animation:ca-treme .45s}
@keyframes ca-treme{20%{transform:translate(-7px,2px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,0)}}
.ca-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4}
.ca-fx i{position:absolute;left:50%;top:45%;width:8px;height:8px;border-radius:50%;background:#ffd873;animation:ca-voa .9s ease-out forwards}
@keyframes ca-voa{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
.ca-fx b{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:clamp(30px,8vw,64px);color:#ffd873;text-shadow:0 2px 0 #0d0d1c,0 0 18px #0d0d1c;animation:ca-sobe 1.1s ease-out forwards}
@keyframes ca-sobe{0%{transform:scale(.4);opacity:0}25%{transform:scale(1.1);opacity:1}100%{transform:translateY(-24px);opacity:0}}
@media (max-width:860px){
  .ca-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ca-card>.ca-pano,.ca-card8>.ca-pano{height:84px}
  /* a mesa vem primeiro; a ação fica presa embaixo, ao alcance do polegar */
  .ca-two{display:flex;flex-direction:column;align-items:stretch}.ca-two>.ca-mesa{order:-1;padding:var(--sp-3)}
  .ca-root[data-jogo] .ca-two>.ca-panel{display:contents}
  .ca-root[data-jogo] :is(button,.ca-hist li):not(.ca-primary,[aria-pressed=true],.ca-mesa *){background:var(--panel2)}
  .ca-acao{position:sticky;bottom:calc(-1*var(--sp-3));z-index:3;margin:0 calc(-1*var(--sp-3));padding:var(--sp-2) var(--sp-3) var(--sp-3);background:var(--panel);border-top:1px solid var(--line)}
  .ca-aposta{display:grid;grid-template-columns:minmax(64px,1fr) repeat(4,46px);gap:4px;align-items:end}
  .ca-aposta .ca-quick{display:contents}.ca-aposta .ca-lbl{grid-column:1/-1;margin:0}
  .ca-root[data-jogo] .ca-bal{display:none}
  .ca-gamehead h4{font-size:18px}
}
/* celular deitado: mesa de um lado, controles do outro */
@media (max-width:950px) and (max-height:500px){
  .ca-root[data-jogo]{gap:var(--sp-1)}.ca-root[data-jogo] .ca-head{display:none}
  .ca-root[data-jogo] .ca-two{display:grid;grid-template-columns:minmax(0,1fr) 250px;align-items:start}
  .ca-root[data-jogo] .ca-two>.ca-mesa{order:0;grid-column:1;grid-row:1;padding:var(--sp-2)}
  .ca-root[data-jogo] .ca-two>.ca-panel{display:flex;grid-column:2;grid-row:1;position:sticky;top:0}
  .ca-root[data-jogo] .ca-bal{display:block}
  .ca-acao{position:static;margin:0;padding:0;border:0;background:none}
  .ca-aposta{grid-template-columns:repeat(4,1fr)}.ca-aposta>input{grid-column:1/-1}
}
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
    else if(k==='style'&&typeof v==='object')for(const[p,q]of Object.entries(v))p.startsWith('--')?el.style.setProperty(p,q):(el.style[p]=q);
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
  const el=h('div',{class:'ca-bet'},h('div',{class:'ca-bet ca-aposta'},h('label',{class:'ca-lbl',for:id},o.label||'Aposta (Óbolos)'),input,quick),bal,msg);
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
  const w=Math.max(120,Math.min(max||900,Math.floor(cv.parentElement?.clientWidth||cv.clientWidth||320))),dpr=Math.min(2,window.devicePixelRatio||1),hh=Math.round(w*ratio);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(hh*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(hh*dpr)}
  cv.style.height=hh+'px';const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return{w,h:hh,x};
}
const kit={h,fmt,fmtX,signed,rand,randInt,shuffle,still,scope,betBar,histStrip,fit};

/* ---------- lobby ---------- */
function sessionHead(){
  headEls.bal=h('b',{text:''});headEls.net=h('span',{});headEls.mult=h('span',{class:'ca-chip ca-s-mult'});headEls.seq=h('span',{class:'ca-chip ca-s-seq'});headEls.last=h('ul',{class:'ca-last','aria-label':'Últimas 5 jogadas'});
  return h('div',{class:'ca-head'},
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
  const rows=api.history().slice(0,5);root.toggleAttribute('data-vazio',!rows.length);
  headEls.last.replaceChildren(...(rows.length?rows:[null]).map(r=>r?h('li',{class:r.net>0?'ca-pos':r.net<0?'ca-neg':''},(GAMES.find(g=>g.id===r.game)?.curto||'Casa')+' '+(r.net>0?'▲ ':r.net<0?'▼ ':'● ')+signed(r.net)):h('li',{text:'Últimas 5 jogadas: nenhuma ainda'})));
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
    h('button',{type:'button','data-v':'games',onclick:()=>{if(guard())return;goTab('games')}},'Jogos da Casa'),
    h('button',{type:'button','data-v':'pvp',onclick:()=>{if(guard())return;goTab('pvp')}},'Mesas entre jogadores'),
    h('button',{type:'button','data-v':'help',class:'ca-help',onclick:()=>api.tuto('casa-pvp'),'aria-label':'Como funciona a Casa de Apostas'},'?'));
  return tabsEl;
}
const guard=()=>{if(api.hold()){api.toast('Termine a rodada antes de trocar de área: sair agora perde a aposta.');return true}return false};
async function goTab(v){
  token++;await closeGame();if(!root)return;
  if(pvpSc){pvpSc.dispose();pvpSc=null}
  view=v;setTabs();v==='pvp'?showPvp():showLobby();
}
function showLobby(){
  view='games';setTabs();
  stage.replaceChildren(h('p',{class:'ca-note'},'Você aposta contra a banca: a aposta sai do saldo na hora e o prêmio volta no fim da rodada. Óbolos não mexem nas regras do RPG.'),
    h('div',{class:'ca-grid',role:'list'},GAMES.map(g=>h('button',{type:'button',class:'ca-card',role:'listitem',onclick:()=>openGame(g.id)},
      pano(g.id,g.felt),h('strong',{},g.curto),h('span',{class:'ca-ds'},g.desc))),
      h('button',{type:'button',class:'ca-card8',role:'listitem',onclick:()=>goTab('pvp')},pano('pvp','#3a3420'),h('strong',{},'Mesas entre jogadores'),h('span',{class:'ca-ds'},'Mesmo lance para todos; quem vence leva o pote.'))));
  stage.querySelector('.ca-card')?.focus({preventScroll:true});
}
async function closeGame(){
  const g=cur;cur=null;curId='';clearTimeout(cdT);cdT=null;if(root)delete root.dataset.jogo;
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
  if(api.hold()){api.toast('Termine a rodada antes de trocar de jogo: sair agora perde a aposta.');return}
  const my=++token,meta=GAMES.find(g=>g.id===id);if(!meta)return;
  await closeGame();
  stage.replaceChildren(h('p',{class:'ca-note',role:'status'},'Abrindo '+meta.name+'…'));
  let mod;
  try{mod=await import(new URL('./'+id+'.js?v='+encodeURIComponent(opts.ver||''),import.meta.url).href)}
  catch(e){console.warn('[casa] módulo',id,e);if(my===token){api.toast('Não deu para abrir esse jogo agora.');showLobby()}return}
  if(my!==token||!root)return;
  const box=h('div',{class:'ca-stage',role:'region','aria-label':meta.name,style:{'--felt':meta.felt,'--pint':pint(id),'--cm-gema':pint('gema'),'--cm-mina':pint('bomba')}});
  const back=h('button',{type:'button',onclick:()=>goBack(),'aria-label':'Voltar aos jogos da Casa'},'← Jogos');
  const how=h('button',{type:'button',class:'ca-help','aria-label':'Como jogar '+meta.name,title:'Como jogar',onclick:()=>openHow(id)},'?');
  stage.replaceChildren(h('div',{class:'ca-gamehead'},back,h('h4',{text:meta.curto,title:meta.name}),how),box);
  cur=mod;curId=id;root.dataset.jogo=id;const rolo=root.closest('.vl-body');if(rolo)rolo.scrollTop=0;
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
  if(api.hold()){api.toast('Termine a rodada antes de voltar: sair agora perde a aposta.');return}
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
    h('b',{text:'Aqui não se aposta contra o Perseus'}),
    h('p',{class:'ca-note',text:'Na Casa de Apostas os Óbolos só vão a jogo contra outras pessoas. Contra o Perseus ou bots, jogue na Área Casual: é de graça e rende conquistas.'}),
    h('div',{class:'ca-row'},h('button',{type:'button',class:'ca-primary',onclick:()=>api.toCasual(pvpDraft.g)},'Ir à Área Casual'),h('button',{type:'button',onclick:()=>{notice.hidden=true}},'Entendi')));
  const perseus=h('button',{type:'button',onclick:()=>{notice.hidden=false;api.sfx('error');notice.scrollIntoView&&notice.scrollIntoView({block:'nearest'})}},'Jogar contra o Perseus');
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
    online.replaceChildren(h('span',{class:'ca-lbl',text:'Na Vila agora ('+on.length+')'}),h('p',{class:'ca-note',text:on.length?on.join(' · '):'Ninguém mais por aqui. Abra uma mesa e avise a campanha.'}));
    recent.replaceChildren(...(rc.length?rc:[null]).map(r=>r?h('li',{},'🏆 '+r.t,h('small',{class:'cp-ha',text:' · '+ha(r.at)})):h('li',{text:'Nada por enquanto: a primeira vitória do salão fica aqui.'})));
  }
  paintForm();
  stage.replaceChildren(
    h('p',{class:'ca-note'},'Todos colocam o mesmo lance e quem vence leva o pote inteiro. Só entre pessoas.'),
    h('div',{class:'ca-two'},
      h('div',{class:'ca-panel ca-bet'},
        h('label',{class:'ca-lbl',for:'cp-g'},'Jogo competitivo'),gsel,gd,
        h('label',{class:'ca-lbl',for:'cp-b'},'Lance fixo por jogador (Óbolos)'),bet,chips,msg,
        h('span',{class:'ca-lbl'},'Jogadores'),sizeSeg,potInfo,create,perseus,notice),
      h('div',{class:'ca-panel cp-lado'},h('h4',{class:'cp-h',text:'Mesas abertas'}),list,online,h('h4',{class:'cp-h',text:'Últimas partidas'}),recent)));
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
