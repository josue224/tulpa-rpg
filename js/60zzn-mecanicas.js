/* ==========================================================================
   TULPA RPG — Mecânicas de mesa da Fase 3
   - Relógios de progresso no palco do mapa. Os visíveis vão no estado da mesa
     (state.relogios); os ocultos ficam só no registro do Mestre (chave
     'relogios', audience=[Mestre]), nunca no estado.
   - Gravador K7: fitas guardadas só para o Mestre (chave 'fitas'); "Play para
     a Mesa" manda o conteúdo da fita escolhida pelo canal ao vivo.
   - Vínculos, cicatrizes de Colapso e objetivos na ficha, com desfazer.
   - Preparo temático de itens (marca e registro; sem efeito no motor).
   - 20 e 1 naturais: destaque na rolagem e "Sortear Efeito Dramático".
   Nenhuma regra de combate muda. Sem SQL.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.relogios, T3.fita,
   T3.lacos, T3.preparo e T3.drama.
   ========================================================================== */
(()=>{
'use strict';
if(window.__mecanicas)return;window.__mecanicas=true;

const gm=()=>typeof isGM6==='function'&&isGM6();
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clip=(s,n)=>String(s==null?'':s).slice(0,n);
const int=(v,a,b)=>Math.max(a,Math.min(b,Math.trunc(Number(v)||0)));
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- registro só do Mestre ---------- */
const BOX={};
const lsk=k=>'tulpa_mec_'+k+'_'+(camp3()?.id||'')+'_'+(uid3()||'');
async function load(key){
  const cid=camp3()?.id;if(!gm()||!cid)return null;
  const k=cid+'|'+key;if(BOX[k])return BOX[k];
  let local=null;try{local=lsGet6(lsk(key),null)}catch(e){}
  let remote=null;
  if(M6.backend==='store'){try{remote=await stGet6(key)}catch(e){console.warn('[mecânicas]',key,e);return local||{list:[]}}}
  const v=!remote||(local&&(local.upd||0)>(remote.upd||0))?local:remote;
  return(BOX[k]=BOX[k]||v||{list:[]});
}
const timers={};
function save6(key,val){
  if(!gm()||!camp3())return;
  const cid=camp3().id;val.upd=Date.now();BOX[cid+'|'+key]=val;
  try{lsSet6(lsk(key),val)}catch(e){}
  clearTimeout(timers[key]);
  timers[key]=setTimeout(()=>{if(M6.backend==='store'&&camp3()?.id===cid&&gm())stPut6(key,key,val,[uid3()]).catch(e=>console.warn('[mecânicas] salvar',key,e))},900);
}

S5.rlTick=t=>{o5('square',140,t,.06,{gain:.07,wet:.2});n5(t,.03,{freq:2600,gain:.16,wet:.1});o5('sine',70,t+.08,.3,{to:44,gain:.16,wet:.4})};
S5.rlFull=t=>{[110,116.5,165].forEach(f=>o5('sawtooth',f,t,1.4,{to:f*1.5,gain:.05,wet:.7}));n5(t+.2,1.1,{freq:300,to:3000,gain:.18,wet:.6})};
S5.k7Click=t=>{n5(t,.04,{freq:900,type:'lowpass',gain:.35,wet:.1});n5(t+.12,.06,{freq:1500,gain:.2,wet:.1})};

/* ===================== relógios ===================== */
const CL={hidden:[],cid:'',seen:{},el:null,open:true};
const pub=()=>(Array.isArray(M6.state&&M6.state.relogios)?M6.state.relogios:[]).filter(c=>c&&c.id).slice(0,12);
const clean=c=>({id:clip(c.id,24),t:clip(c.t,70),n:[4,6,8,12].includes(+c.n)?+c.n:6,v:int(c.v,0,[4,6,8,12].includes(+c.n)?+c.n:6),on:['','cartao','suspense','trovao','sino','coracao'].includes(c.on)?c.on:''});
const all=()=>gm()?[...pub().map(c=>({...c,oculto:false})),...CL.hidden.map(c=>({...c,oculto:true}))]:pub().map(c=>({...c,oculto:false}));
async function loadHidden(){
  const cid=camp3()?.id;if(!gm()||!cid){CL.hidden=[];CL.cid='';return}
  if(CL.cid===cid)return;CL.cid=cid;CL.hidden=[];
  const v=await load('relogios');if(camp3()?.id===cid&&v&&Array.isArray(v.list))CL.hidden=v.list.map(clean);
  paintClocks();
}
function commit(pubList,hidList){
  if(!gm())return false;
  if(hidList){CL.hidden=hidList;save6('relogios',{list:hidList})}
  if(pubList)setState6({relogios:pubList.length?pubList:null});
  paintClocks();return true;
}
function addClock(o){
  if(!gm())return null;
  const c=clean({id:nid('r'),t:clip(o&&o.t,70).trim()||'Relógio',n:o&&o.n,v:0,on:o&&o.on});
  if(o&&o.oculto){if(CL.hidden.length>=12)return null;commit(null,[...CL.hidden,c])}else{if(pub().length>=12)return null;commit([...pub(),c])}
  return c.id;
}
function patchClock(id,fn){
  if(!gm())return false;
  const P=pub(),i=P.findIndex(c=>c.id===id);
  if(i>=0){const L=P.slice();const nx=fn({...L[i]});if(nx)L[i]=nx;else L.splice(i,1);return commit(L)}
  const j=CL.hidden.findIndex(c=>c.id===id);if(j<0)return false;
  const L=CL.hidden.slice();const nx=fn({...L[j]});if(nx)L[j]=nx;else L.splice(j,1);return commit(null,L);
}
function step(id,d){
  const c=all().find(q=>q.id===id);if(!c||!gm())return false;
  const v=int(c.v+d,0,c.n);if(v===c.v)return false;
  patchClock(id,q=>({...q,v}));
  const full=d>0&&v===c.n;
  fx5(full?'rlFull':'rlTick');
  if(!c.oculto)cast6({t:'relogio',id,full});
  if(full){pulse(id);
    if(c.on==='cartao')T3.direcao?.cartao({title:c.t,sub:'O relógio se completou.',style:'alerta'});
    else if(c.on)T3.direcao?.som(c.on);
    window.dispatchEvent(new CustomEvent('tulpa:relogio-cheio',{detail:{t:c.t,oculto:c.oculto}}))}
  return true;
}
function reveal(id){
  if(!gm())return false;
  const h0=CL.hidden.find(c=>c.id===id),p0=pub().find(c=>c.id===id);
  if(h0){if(pub().length>=12)return false;return commit([...pub(),h0],CL.hidden.filter(c=>c.id!==id))}
  if(p0){if(CL.hidden.length>=12)return false;return commit(pub().filter(c=>c.id!==id),[...CL.hidden,p0])}
  return false;
}
function pulse(id){
  const el=CL.el&&CL.el.querySelector('[data-clk="'+id+'"]');if(!el||quieto())return;
  el.classList.remove('mc-full');void el.offsetWidth;el.classList.add('mc-full');
}
function ring(n,v,full){
  let s='';const R=18,C=22;
  for(let i=0;i<n;i++){
    const a0=i/n*Math.PI*2-Math.PI/2,a1=(i+1)/n*Math.PI*2-Math.PI/2;
    s+=`<path d="M${C} ${C}L${(C+R*Math.cos(a0)).toFixed(2)} ${(C+R*Math.sin(a0)).toFixed(2)}A${R} ${R} 0 0 1 ${(C+R*Math.cos(a1)).toFixed(2)} ${(C+R*Math.sin(a1)).toFixed(2)}Z" class="${i<v?'on':''}"/>`;
  }
  return `<svg viewBox="0 0 44 44" class="mc-ring${full?' full':''}" aria-hidden="true">${s}</svg>`;
}
function paintClocks(){
  const st=typeof MAP7!=='undefined'&&MAP7.stage;if(!st)return;
  const list=all(),isG=gm();
  /* sem relógio nenhum, nada fica sobre o mapa (o Mestre cria o primeiro pelo 🎞 da barra) */
  if(!list.length){if(CL.el){CL.el.remove();CL.el=null}return}
  if(!CL.el||!st.contains(CL.el)){
    CL.el&&CL.el.remove();CL.el=document.createElement('div');CL.el.className='mc-stage';
    CL.el.addEventListener('pointerdown',e=>e.stopPropagation());
    CL.el.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    CL.el.addEventListener('dblclick',e=>e.stopPropagation());
    CL.el.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.mc==='toggle'){CL.open=!CL.open;CL.sig='';paintClocks()}
      else if(b.dataset.mc==='novo')clockDialog();
      else if(b.dataset.mc==='fita')deck();
      else if(b.dataset.clkGo&&gm())step(b.dataset.clkGo,e.shiftKey?-1:1);
      else if(b.dataset.clkBack)step(b.dataset.clkBack,-1);
      else if(b.dataset.clkEdit)clockDialog(b.dataset.clkEdit);
    });
    CL.el.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-clk-go]');if(!b||!gm())return;e.preventDefault();e.stopPropagation();step(b.dataset.clkGo,-1)});
    pilhaDeCena(st).appendChild(CL.el);CL.sig='';
  }
  const sig=JSON.stringify([isG,CL.open,list]);if(sig===CL.sig)return;CL.sig=sig;
  let o='<div class="mc-head">';
  o+=`<button type="button" class="mc-tg" data-mc="toggle" aria-expanded="${CL.open}" aria-label="Relógios de progresso">◔${list.length?' '+list.length:''}</button>`;
  if(isG&&CL.open)o+='<button type="button" class="mc-tg" data-mc="novo" aria-label="Novo relógio">＋</button><button type="button" class="mc-tg" data-mc="fita" aria-label="Gravador K7">📼</button>';
  o+='</div>';
  if(CL.open&&list.length){
    o+='<ul class="mc-list">'+list.map(c=>{
      const label=`${c.t}: ${c.v} de ${c.n}${c.oculto?' (oculto, só o Mestre)':''}`,full=c.v>=c.n;
      const body=ring(c.n,c.v,full)+`<span class="mc-t">${h(c.t)}<small>${c.v}/${c.n}${c.oculto?' · só Mestre':''}</small></span>`;
      return `<li class="mc-clk${c.oculto?' oculto':''}${full?' cheio':''}" data-clk="${h(c.id)}">`+(isG
        ?`<button type="button" class="mc-go" data-clk-go="${h(c.id)}" aria-label="${h(label)}. Clique avança, botão direito volta.">${body}</button><span class="mc-side"><button type="button" data-clk-back="${h(c.id)}" aria-label="Voltar um segmento de ${h(c.t)}">−</button><button type="button" data-clk-edit="${h(c.id)}" aria-label="Editar o relógio ${h(c.t)}">✎</button></span>`
        :`<span class="mc-go" role="img" aria-label="${h(label)}">${body}</span>`)+'</li>';
    }).join('')+'</ul>';
  }
  CL.el.innerHTML=o;
}
function clockDialog(id){
  if(!gm())return;
  const c=id?all().find(q=>q.id===id):null;
  openModal('RELÓGIO DE PROGRESSO',c?'Editar relógio':'Novo relógio',
    `<div class="field"><label for="mcT">Título</label><input id="mcT" maxlength="70" value="${h(c?c.t:'')}" placeholder="A Entidade descobre o grupo"></div>
     <div class="field"><label for="mcN">Segmentos</label><select id="mcN">${[4,6,8,12].map(n=>`<option ${((c?c.n:6)===n)?'selected':''}>${n}</option>`).join('')}</select></div>
     <div class="field"><label for="mcO">Quando completar</label><select id="mcO">${[['','Só o pulso'],['cartao','Cartão de cena'],['suspense','Som: suspense'],['trovao','Som: trovão'],['sino','Som: sino'],['coracao','Som: batimento']].map(([v,n])=>`<option value="${v}" ${(c&&c.on)===v?'selected':''}>${n}</option>`).join('')}</select></div>
     <label class="mc-check"><input type="checkbox" id="mcH" ${c&&c.oculto?'checked':''}> Oculto (só o Mestre vê)</label>
     ${c?'<button type="button" class="btn small" id="mcDel">Excluir relógio</button>':''}`,
    c?'Salvar':'Criar relógio',()=>{
      const t=$('mcT').value.trim()||'Relógio',n=+$('mcN').value,on=$('mcO').value,oc=$('mcH').checked;
      if(c){patchClock(c.id,q=>clean({...q,t,n,on,v:Math.min(q.v,n)}));if(oc!==c.oculto)reveal(c.id)}else addClock({t,n,on,oculto:oc});
      closeModal();
    });
  const del=$('mcDel');if(del)del.onclick=()=>{patchClock(c.id,()=>null);closeModal()};
}
T3.relogios={novo:()=>clockDialog(),add:addClock,step,reveal,remove:id=>patchClock(id,()=>null),list:all,paint:paintClocks};

/* ===================== gravador K7 ===================== */
const K={el:null,tape:null,audio:null,hiss:null,raf:0,t0:0,dur:0,ate:0};
const cleanTape=x=>({id:clip(x.id,24)||nid('f'),num:clip(x.num,12),title:clip(x.title,80),text:clip(x.text,1600),url:/^https:\/\/[^\s"'<>]{4,400}$/i.test(String(x.url||''))?String(x.url):'',voz:!!x.voz});
async function tapes(){const v=await load('fitas');return(v&&Array.isArray(v.list)?v.list:[]).map(cleanTape)}
function saveTape(t){
  return load('fitas').then(v=>{if(!v)return null;const c=cleanTape(t),L=(v.list||[]).filter(x=>x.id!==c.id);L.unshift(c);save6('fitas',{list:L.slice(0,60)});return c.id});
}
async function delTape(id){const v=await load('fitas');if(!v)return;save6('fitas',{list:(v.list||[]).filter(x=>x.id!==id)})}
/* *palavra* vira destaque */
const marks=s=>h(s).replace(/\*([^*\n]{1,60})\*/g,'<mark>$1</mark>');
function hissStart(){
  try{
    if(window.tulpaAbaMuda&&window.tulpaAbaMuda())return;
    const v=(typeof musicVol6==='function'?musicVol6()/100:.6)*(typeof vol5==='function'?vol5():1);if(!v||MU6.hold)return;
    const c=actx();if(!c||!A5.out)return;
    const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(Math.random()<.0006?3:1);
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;f.type='highpass';f.frequency.value=3200;g.gain.value=.035*v;
    s.connect(f);f.connect(g);g.connect(A5.out);s.start();K.hiss={s,g};
  }catch(e){}
}
function stopTape(){
  cancelAnimationFrame(K.raf);K.raf=0;
  if(K.hiss){try{K.hiss.s.stop();K.hiss.g.disconnect()}catch(e){}K.hiss=null}
  if(K.audio){try{K.audio.pause();K.audio.src=''}catch(e){}K.audio=null}
  try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}
  if(K.el){K.el.remove();K.el=null;fx5('k7Click')}
  K.tape=null;
}
function playHere(tape,localSrc){
  const t=cleanTape(tape);stopTape();K.tape=t;
  const el=document.createElement('section');el.className='mc-k7';el.setAttribute('role','dialog');el.setAttribute('aria-label','Fita K7: '+(t.title||'sem título'));
  el.innerHTML=`<header><b>📼 FITA ${h(t.num||'—')}</b><span>${h(t.title)}</span><button type="button" class="mc-x" aria-label="Fechar a fita">✕</button></header>
    <svg viewBox="0 0 200 96" class="mc-tape" aria-hidden="true"><rect x="4" y="4" width="192" height="88" rx="10" class="body"/><rect x="28" y="16" width="144" height="42" rx="8" class="win"/>
    ${[64,136].map(x=>`<g class="reel" style="transform-origin:${x}px 37px"><circle cx="${x}" cy="37" r="16"/>${[0,60,120,180,240,300].map(a=>`<line x1="${x}" y1="37" x2="${(x+15*Math.cos(a*Math.PI/180)).toFixed(1)}" y2="${(37+15*Math.sin(a*Math.PI/180)).toFixed(1)}"/>`).join('')}<circle cx="${x}" cy="37" r="5" class="hub"/></g>`).join('')}
    <path d="M52 92l10-22h76l10 22z" class="foot"/></svg>
    <canvas class="mc-wave" width="320" height="44" aria-hidden="true"></canvas>
    <p class="mc-sub" aria-hidden="true"></p><p class="sr-only" aria-live="polite">${h(t.text.replace(/\*/g,''))}</p>
    ${gm()?'<button type="button" class="btn small" data-k7="stop">Parar para todos</button>':''}`;
  (document.fullscreenElement||document.body).appendChild(el);K.el=el;
  el.querySelector('.mc-x').onclick=stopTape;
  const bs=el.querySelector('[data-k7="stop"]');if(bs)bs.onclick=()=>{cast6({t:'fita-stop'});stopTape()};
  fx5('k7Click');hissStart();
  K.dur=Math.max(4,t.text.length/15);K.t0=performance.now()+500;
  const muda=window.tulpaAbaMuda&&window.tulpaAbaMuda(),vol=typeof musicVol6==='function'?musicVol6()/100:.6;
  const src=localSrc||t.url;
  if(src&&!muda&&!MU6.hold){
    const a=new Audio(src);K.audio=a;a.volume=Math.max(0,Math.min(1,vol));
    a.addEventListener('loadedmetadata',()=>{if(K.audio===a&&isFinite(a.duration)&&a.duration>2)K.dur=a.duration});
    a.play().catch(()=>toast('Toque na fita para ouvir o áudio.'));
    el.addEventListener('click',()=>{if(K.audio&&K.audio.paused)K.audio.play().catch(()=>{})});
  }else if(t.voz&&!muda&&vol&&window.speechSynthesis){
    try{const u=new SpeechSynthesisUtterance(t.text.replace(/\*/g,''));u.lang='pt-BR';u.rate=.92;u.pitch=.8;u.volume=Math.min(1,vol);speechSynthesis.speak(u)}catch(e){}
  }
  T3.direcao?.duck(K.dur+1,.3);
  const sub=el.querySelector('.mc-sub'),cv=el.querySelector('.mc-wave'),x=cv.getContext('2d');
  /* legendas em trechos de cerca de 90 letras */
  const parts=[];let cur='';t.text.split(/\s+/).forEach(w=>{if((cur+' '+w).length>90&&cur){parts.push(cur);cur=w}else cur=cur?cur+' '+w:w});if(cur)parts.push(cur);
  const total=t.text.length||1;let shown=-1;
  const accent=getComputedStyle(el).getPropertyValue('--accent').trim()||'#e8b83c';
  (function frame(){
    if(K.el!==el)return;K.raf=requestAnimationFrame(frame);
    const k=Math.max(0,Math.min(1,(performance.now()-K.t0)/1000/K.dur));
    let acc=0,idx=parts.length-1;for(let i=0;i<parts.length;i++){acc+=parts[i].length+1;if(k*total<acc){idx=i;break}}
    if(idx!==shown){shown=idx;sub.innerHTML=marks(parts[idx]||'')}
    const on=k<1;el.classList.toggle('mc-rolando',on&&!quieto());
    x.clearRect(0,0,320,44);x.fillStyle=accent;
    const now=quieto()?0:performance.now()/130;
    for(let i=0;i<64;i++){const amp=on?3+Math.abs(Math.sin(now+i*.7)*Math.sin(now/3+i*.23))*19:2;x.fillRect(i*5,22-amp,3,amp*2)}
    if(!on&&K.hiss){try{K.hiss.s.stop()}catch(e){}K.hiss=null}
  })();
}
function playAll(tape,localSrc){
  if(!gm())return false;
  const t=cleanTape(tape);if(!t.title&&!t.text)return false;
  cast6({t:'fita',tape:t});playHere(t,localSrc);return true;
}
let localAudio=null;/* arquivo do aparelho do Mestre: toca só aqui */
async function deck(editId){
  if(!gm())return;
  const L=await tapes(),cur=L.find(x=>x.id===editId)||null;
  openModal('GRAVADOR K7','Fitas da campanha',
    `<ul class="mc-fitas">${L.map(x=>`<li><span><b>${h(x.num||'—')}</b> ${h(x.title)}</span><span><button type="button" class="btn small primary" data-f-play="${h(x.id)}">▶ Play para a Mesa</button><button type="button" class="btn small" data-f-edit="${h(x.id)}">✎</button><button type="button" class="btn small" data-f-del="${h(x.id)}" aria-label="Excluir a fita ${h(x.title)}">🗑</button></span></li>`).join('')||'<li class="empty">Nenhuma fita ainda.</li>'}</ul>
     <h3>${cur?'Editar fita':'Nova fita'}</h3>
     <div class="field"><label for="k7N">Número</label><input id="k7N" maxlength="12" value="${h(cur?cur.num:'')}" placeholder="07-B"></div>
     <div class="field"><label for="k7T">Título</label><input id="k7T" maxlength="80" value="${h(cur?cur.title:'')}" placeholder="Depoimento da zeladora"></div>
     <div class="field"><label for="k7X">Texto (use *asteriscos* para destacar)</label><textarea id="k7X" rows="4" maxlength="1600">${h(cur?cur.text:'')}</textarea></div>
     <div class="field"><label for="k7U">Áudio por link https (opcional, ouvido por todos)</label><input id="k7U" type="url" value="${h(cur?cur.url:'')}" placeholder="https://..."></div>
     <div class="field"><label for="k7F">Ou arquivo deste aparelho (toca só no seu)</label><input id="k7F" type="file" accept="audio/*"></div>
     <label class="mc-check"><input type="checkbox" id="k7V" ${cur&&cur.voz?'checked':''}> Leitura dramatizada pela voz do aparelho de cada um</label>`,
    cur?'Salvar fita':'Gravar fita',async()=>{
      const t={id:cur?cur.id:'',num:$('k7N').value,title:$('k7T').value.trim(),text:$('k7X').value.trim(),url:$('k7U').value.trim(),voz:$('k7V').checked};
      if(!t.title){toast('Dê um título à fita.');$('k7T').focus();return}
      if(t.url&&!cleanTape(t).url){toast('O link precisa começar com https://');return}
      await saveTape(t);toast('📼 Fita gravada.');deck();
    });
  $('k7F').onchange=e=>{const f=e.target.files[0];if(localAudio)URL.revokeObjectURL(localAudio);localAudio=f?URL.createObjectURL(f):null};
  $('modalBody').querySelectorAll('[data-f-play]').forEach(b=>b.onclick=()=>{const x=L.find(q=>q.id===b.dataset.fPlay);if(x){closeModal();playAll(x,localAudio)}});
  $('modalBody').querySelectorAll('[data-f-edit]').forEach(b=>b.onclick=()=>deck(b.dataset.fEdit));
  $('modalBody').querySelectorAll('[data-f-del]').forEach(b=>b.onclick=async()=>{const x=L.find(q=>q.id===b.dataset.fDel);if(!await T3.dlg.confirm(`Excluir a fita “${x.title}”?`,{ok:'Excluir',perigo:true}))return;await delTape(x.id);deck()});
}
T3.fita={open:deck,save:saveTape,list:tapes,play:playAll,stop:stopTape,mostra:playHere};

onCast6(p=>{
  if(!p||p.from!==gmUid7()||p.from===uid3())return;
  if(p.t==='fita'&&p.tape)playHere(p.tape);
  else if(p.t==='fita-stop')stopTape();
  else if(p.t==='relogio'){fx5(p.full?'rlFull':'rlTick');setTimeout(()=>pulse(String(p.id)),500)}
});
onState6(()=>{loadHidden();paintClocks()});
setInterval(()=>{try{if(!camp3())return;loadHidden();paintClocks();bancadaBtn()}catch(e){}},1200);
function bancadaBtn(){
  const tools=document.querySelector('#bn60rBox .bn-tools');if(!tools)return;
  let b=tools.querySelector('#bnK7');
  if(!gm()){b&&b.remove();return}
  if(b)return;
  b=document.createElement('button');b.type='button';b.id='bnK7';b.className='btn small';b.textContent='📼 Gravador K7';b.onclick=()=>deck();tools.appendChild(b);
}

/* ===================== vínculos, cicatrizes e objetivos ===================== */
const CICATRIZES=[
  ['Ouvido que não desliga','Ouve chiado de fita quando o silêncio é completo.'],['Mãos que lembram','Os dedos desenham um selo que ninguém ensinou.'],
  ['Medo de espelhos','Evita reflexos; jura que um deles piscou depois.'],['Frio no peito','Uma marca gelada no ponto onde a Essência acabou.'],
  ['Nome esquecido','Perdeu o rosto de alguém querido e sabe disso.'],['Olhar vigia','Conta as portas de todo lugar onde entra.'],
  ['Sono partido','Acorda sempre no mesmo minuto da noite do Colapso.'],['Voz emprestada','Em momentos de pânico, fala com a entonação de outra pessoa.'],
  ['Cheiro de mofo','Sente o porão do Colapso onde não há porão.'],['Fé rachada','Precisa de um ritual pequeno antes de confiar em si.']];
const pick=()=>({vinculos:data.vinculos||[],cicatrizes:data.cicatrizes||[],objetivos:data.objetivos||[]});
/* o desfazer/refazer é o da própria ficha (js/60zv): ele guarda tudo o que passa por save() */
function edit(fn){
  const v=JSON.parse(JSON.stringify(pick()));
  if(fn(v)===false)return false;
  data.vinculos=v.vinculos;data.cicatrizes=v.cicatrizes;data.objetivos=v.objetivos;save();paintBonds();return true;
}
const pips=(id,k,v,label)=>`<span class="mc-pips" role="group" aria-label="${label}"><em>${label}</em>${[1,2,3,4,5].map(i=>`<button type="button" class="${i<=v?'on':''}" data-pip="${k}" data-id="${h(id)}" data-v="${i}" aria-label="${label} ${i} de 5" aria-pressed="${i<=v}"></button>`).join('')}</span>`;
function paintBonds(){
  const tab=$('tab-records');if(!tab)return;
  let box=$('mcLacos');
  if(!box){box=document.createElement('div');box.id='mcLacos';box.className='panel mc-lacos';
    const conn=$('connections')&&$('connections').closest('.panel');conn?conn.before(box):tab.appendChild(box);
    box.addEventListener('click',onBond);box.addEventListener('change',onBondChange);
    box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input[data-new]')){e.preventDefault();addFrom(e.target.dataset.new)}})}
  const v=pick();
  const sig=JSON.stringify([typeof activeCharacterId!=='undefined'?activeCharacterId:data.name,v,data.collapse]);if(box.__sig===sig&&box.firstChild)return;box.__sig=sig;
  const add=(k,ph,label)=>`<div class="mc-add"><input type="text" maxlength="90" data-new="${k}" placeholder="${ph}" aria-label="${label}"><button type="button" class="btn small" data-add="${k}">＋ Adicionar</button></div>`;
  box.innerHTML=`<div class="panel-head"><h2>Vínculos, cicatrizes e objetivos</h2><small class="sub">Ctrl+Z desfaz, Ctrl+Y refaz</small></div>
    <h3>Vínculos</h3><ul class="mc-ul">${v.vinculos.map(b=>`<li><b>${h(b.n)}</b>${pips(b.id,'conf',b.conf||0,'Confiança')}${pips(b.id,'tens',b.tens||0,'Tensão')}<button type="button" class="mc-rm" data-rm="vinculos" data-id="${h(b.id)}" aria-label="Remover o vínculo ${h(b.n)}">✕</button></li>`).join('')||'<li class="empty">Nenhum vínculo anotado.</li>'}</ul>${add('vinculos','Nome do personagem ou NPC','Novo vínculo')}
    <h3>Cicatrizes de Colapso <small class="sub">(Colapso atual: ${Number(data.collapse)||0})</small></h3><ul class="mc-ul">${v.cicatrizes.map(c=>`<li><span><b>${h(c.t)}</b>${c.d?`<small>${h(c.d)}</small>`:''}</span><button type="button" class="mc-rm" data-rm="cicatrizes" data-id="${h(c.id)}" aria-label="Remover a cicatriz ${h(c.t)}">✕</button></li>`).join('')||'<li class="empty">Nenhuma cicatriz.</li>'}</ul>${add('cicatrizes','Descreva a cicatriz','Nova cicatriz')}<button type="button" class="btn small" data-sug="1">🎲 Sugerir uma cicatriz</button>
    <h3>Objetivos pessoais</h3><ul class="mc-ul">${v.objetivos.map(o=>`<li class="${o.done?'done':''}"><label><input type="checkbox" data-done="${h(o.id)}" ${o.done?'checked':''}> <span>${h(o.t)}</span></label><button type="button" class="mc-rm" data-rm="objetivos" data-id="${h(o.id)}" aria-label="Remover o objetivo ${h(o.t)}">✕</button></li>`).join('')||'<li class="empty">Nenhum objetivo.</li>'}</ul>${add('objetivos','O que este personagem quer?','Novo objetivo')}`;
}
function addFrom(kind){
  const inp=$('mcLacos').querySelector(`input[data-new="${kind}"]`),t=inp.value.trim().slice(0,90);if(!t){inp.focus();return}
  edit(v=>{if(v[kind].length>=24)return false;v[kind].push(kind==='vinculos'?{id:nid('v'),n:t,conf:0,tens:0}:kind==='cicatrizes'?{id:nid('c'),t,d:''}:{id:nid('o'),t,done:false})});
  $('mcLacos').querySelector(`input[data-new="${kind}"]`)?.focus();
}
function onBond(e){
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.add)addFrom(b.dataset.add);
  else if(b.dataset.rm)edit(v=>{v[b.dataset.rm]=v[b.dataset.rm].filter(x=>x.id!==b.dataset.id)});
  else if(b.dataset.pip)edit(v=>{const x=v.vinculos.find(q=>q.id===b.dataset.id);if(!x)return false;const n=+b.dataset.v;x[b.dataset.pip]=x[b.dataset.pip]===n?n-1:n});
  else if(b.dataset.sug){const used=new Set(pick().cicatrizes.map(c=>c.t)),pool=CICATRIZES.filter(c=>!used.has(c[0]));if(!pool.length){toast('Você já tem todas as sugestões.');return}
    const[t,d]=pool[Math.floor(Math.random()*pool.length)];edit(v=>{v.cicatrizes.push({id:nid('c'),t,d})})}
}
function onBondChange(e){const id=e.target.dataset.done;if(id)edit(v=>{const o=v.objetivos.find(q=>q.id===id);if(!o)return false;o.done=e.target.checked})}
T3.lacos={add:(k,t)=>{paintBonds();const i=$('mcLacos').querySelector(`input[data-new="${k}"]`);i.value=t;addFrom(k)},paint:paintBonds};
{const _r=render;render=function(){const out=_r.apply(this,arguments);try{paintBonds()}catch(e){console.warn('[laços]',e)}return out}}

/* ===================== preparo de itens ===================== */
const PREPS={
  uv:['🔦','Lanterna UV Calibrada','Revela marcas e rastros que a luz comum não mostra.',/lanterna|uv|luz/i],
  consagrada:['✝','Munição Consagrada','Projéteis marcados com selos de Fé.',/muni|pistola|rev[oó]lver|fuzil|rifle|espingarda|arco|flecha|besta/i],
  afiada:['🗡','Lâmina Afiada','Fio refeito durante a Trégua.',/faca|l[âa]mina|espada|machado|fac[ãa]o|adaga|katana|punhal/i],
  curativo:['🩹','Curativo Reforçado','Ataduras trocadas e esterilizadas.',/curativo|atadura|medic|socorro|kit|venda/i],
  amuleto:['🧿','Amuleto Elemental','Um sinal do seu Elemento preso ao item.',/./]};
function prep(itemId,mod){
  const inv=E.ensureInv(data),it=inv.items.find(i=>i.id===itemId);if(!it||!PREPS[mod])return false;
  it.prep=Array.isArray(it.prep)?it.prep:[];
  const had=it.prep.includes(mod);
  if(!had&&it.prep.length>=2){toast('No máximo 2 preparos por item.');return false}
  it.prep=had?it.prep.filter(x=>x!==mod):[...it.prep,mod];
  data.prepLog=[{at:Date.now(),item:clip(it.name,60),mod,on:!had},...(data.prepLog||[])].slice(0,30);
  save();toast(had?`${PREPS[mod][1]} removido de ${it.name}.`:`${PREPS[mod][1]} aplicado em ${it.name}.`);
  return true;
}
function prepDialog(itemId){
  const it=E.ensureInv(data).items.find(i=>i.id===itemId);if(!it)return;
  const have=new Set(it.prep||[]),order=Object.keys(PREPS).sort((a,b)=>PREPS[b][3].test(it.name)-PREPS[a][3].test(it.name));
  const log=(data.prepLog||[]).slice(0,6).map(l=>`<li>${new Date(l.at).toLocaleDateString('pt-BR')} · ${l.on?'aplicou':'retirou'} ${h(PREPS[l.mod]?.[1]||l.mod)} em ${h(l.item)}</li>`).join('');
  openModal('PREPARO NA TRÉGUA',it.name,
    `<p class="sub">Marcas narrativas: o Mestre decide o que cada preparo muda na cena. Nenhum número de combate é alterado.</p>
     <div class="mc-preps">${order.map(k=>`<button type="button" class="mc-prep${have.has(k)?' on':''}" data-prep="${k}" aria-pressed="${have.has(k)}"><span>${PREPS[k][0]}</span><b>${PREPS[k][1]}</b><small>${PREPS[k][2]}</small></button>`).join('')}</div>
     ${log?`<h3>Registro</h3><ul class="mc-log">${log}</ul>`:''}`,'Concluir',()=>closeModal());
  $('modalBody').querySelectorAll('[data-prep]').forEach(b=>b.onclick=()=>{if(prep(itemId,b.dataset.prep))prepDialog(itemId)});
}
function decoratePrep(){
  const inv=E.ensureInv(data);
  document.querySelectorAll('#invBody .t3-item').forEach(line=>{
    if(line.querySelector('.mc-prepbtn'))return;
    const sel=line.querySelector('[data-move]'),it=sel&&inv.items.find(i=>i.id===sel.dataset.move);if(!it)return;
    const b=document.createElement('button');b.type='button';b.className='btn small mc-prepbtn';b.textContent='🔧 Preparar';b.setAttribute('aria-label','Preparar '+it.name);b.onclick=()=>prepDialog(it.id);sel.before(b);
    if(Array.isArray(it.prep)&&it.prep.length){const t=document.createElement('div');t.className='mc-tags';t.innerHTML=it.prep.filter(k=>PREPS[k]).map(k=>`<span>${PREPS[k][0]} ${PREPS[k][1]}</span>`).join('');line.append(t)}
  });
}
{const _ri2=renderInventory;renderInventory=function(){const out=_ri2.apply(this,arguments);try{decoratePrep()}catch(e){console.warn('[preparo]',e)}return out}}
T3.preparo={apply:prep,open:prepDialog,lista:PREPS};

/* ===================== efeitos dramáticos ===================== */
const BONS=['A cena abre uma brecha: um aliado pode se reposicionar sem ser notado.','Um detalhe antes invisível salta aos olhos: uma pista extra.','O inimigo hesita e entrega o que ia fazer a seguir.',
  'O feito vira história: um NPC presente passa a confiar mais em você.','Sua calma contagia: um aliado se recompõe na narrativa.','O ambiente colabora: algo cai, fecha ou acende a seu favor.',
  'Você percebe a saída antes de precisar dela.','A Entidade nota você e, por um instante, recua.','Um objeto comum se revela útil de um jeito que ninguém esperava.','O golpe de sorte deixa uma marca que pode ser usada depois.'];
const RUINS=['Algo importante escorrega: um item vai ao chão ou fica preso.','O barulho foi alto demais: alguém, ou algo, vem verificar.','A luz falha no pior momento.','Você diz uma coisa que não queria dizer.',
  'Um aliado precisa interromper o que fazia para te cobrir.','A pista se contamina: parte da verdade fica ambígua.','O relógio anda: o perigo fica um passo mais perto.','Por um segundo, o reflexo faz o gesto errado antes de você.',
  'A porta que estava aberta agora não está.','Fica uma impressão: o Mestre pode cobrar isto mais tarde.'];
const sortear=bom=>{const l=bom?BONS:RUINS;return l[Math.floor(Math.random()*l.length)]};
function drama(box,bom){
  if(!box||box.querySelector('.mc-drama'))return;
  const d=document.createElement('div');d.className='mc-drama '+(bom?'bom':'ruim');
  d.innerHTML=`<strong>${bom?'✨ 20 NATURAL':'💀 FALHA CRÍTICA'}</strong><button type="button" class="btn small">🎲 Sortear Efeito Dramático</button><p aria-live="polite"></p>`;
  d.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('button')){d.querySelector('p').textContent=sortear(bom);fx5(bom?'sfx_sino':'sfx_radio')}});
  box.appendChild(d);
}
{const _fx=window.tulpaRollFx;window.tulpaRollFx=function(box,o={}){
  const out=_fx?_fx.apply(this,arguments):undefined;
  try{
    if(!box)return out;
    box.querySelector('.mc-drama')?.remove();
    const first=box.querySelector('.dice'),fv=first?[...first.querySelectorAll('.die')].map(e=>Number(e.textContent)).filter(Number.isFinite):[];
    /* o popup pode ainda estar embaralhando: espera o valor final */
    setTimeout(()=>{try{
      const now=first?[...first.querySelectorAll('.die')].map(e=>Number(e.textContent)).filter(Number.isFinite):fv;
      const best=now.length?Math.max(...now):0;
      const crit=o.crit!==undefined?!!o.crit:!!o.d20&&best===20,fum=o.fumble!==undefined?!!o.fumble:!!o.d20&&now.length>0&&best===1;
      if(box.isConnected&&(crit||fum))drama(box,crit);
    }catch(e){}},quieto()?30:560);
  }catch(e){console.warn('[drama]',e)}
  return out;
}}
T3.drama={sortear,mostra:drama};
})();
