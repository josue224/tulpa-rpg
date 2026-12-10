/* ==========================================================================
   TULPA RPG — Escudo do Mestre, presets de encontro e diário da sessão
   - Escudo (Shift+S ou 🛡 no mapa): dificuldades em vigor, Ciclo Elemental,
     condições, Colapso e Trégua, improviso, encontros e diário. Os números
     vêm de E.regra e dos catálogos; nada é repetido aqui.
   - Encontros salvos e diário são só do Mestre: campaign_store com
     audience=[Mestre] (chaves 'encontros' e 'diario'); sem a tabela, ficam só
     neste aparelho.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.escudo e T3.diario.
   ========================================================================== */
(()=>{
'use strict';
if(window.__escudo)return;window.__escudo=true;

const gm=()=>isGM6()&&!!camp3();
const lsk=k=>`tulpa_${k}_${camp3()?.id||'x'}_${uid3()||'eu'}`;

/* ===================== guardar o que é só do Mestre ===================== */
const BOX={};
async function load(key){
  const cid=camp3()?.id;if(!gm()||!cid)return null;
  const k=cid+'|'+key;if(BOX[k])return BOX[k];
  let local=null;try{local=lsGet6(lsk(key),null)}catch(e){}
  let remote=null;
  if(M6.backend==='store'){try{remote=await stGet6(key)}catch(e){console.warn('[escudo]',key,e);return local||{list:[]}}}
  const newer=!remote||(local&&(local.upd||0)>(remote.upd||0))?local:remote;
  return(BOX[k]=BOX[k]||newer||{list:[]});
}
const timers={};
function save(key,val){
  if(!gm())return;
  val.upd=Date.now();BOX[camp3().id+'|'+key]=val;
  try{lsSet6(lsk(key),val)}catch(e){}
  clearTimeout(timers[key]);
  const cid=camp3().id;
  timers[key]=setTimeout(()=>{if(M6.backend==='store'&&camp3()?.id===cid&&gm())stPut6(key,key,val,[uid3()]).catch(e=>console.warn('[escudo] salvar',key,e))},1500);
}

/* ===================== diário da sessão ===================== */
const D={list:[],ready:false,cid:'',snap:null,recent:{}};
const MAXD=600;
async function diaryLoad(){
  const cid=camp3()?.id;if(!gm()||!cid){D.ready=false;D.cid='';return false}
  if(D.ready&&D.cid===cid)return true;
  const v=await load('diario');if(!v||camp3()?.id!==cid)return false;
  D.list=Array.isArray(v.list)?v.list:[];D.mark=Number(v.mark)||0;D.cid=cid;D.ready=true;D.snap=null;
  return true;
}
function note(kind,text){
  if(!gm()||!D.ready||!text)return false;
  const now=Date.now(),k=kind+'|'+text;
  if(now-(D.recent[k]||0)<6000)return false;D.recent[k]=now;
  D.list.push({at:now,k:kind,t:String(text).slice(0,300)});
  if(D.list.length>MAXD)D.list.splice(0,D.list.length-MAXD);
  save('diario',{list:D.list,mark:D.mark});
  return true;
}
const ICON={combate:'⚔',critico:'✨',falha:'💀',mente:'🧠',despertar:'🌟',doc:'📄',cena:'🎬',mapa:'🗺',queda:'☠',nota:'📝'};
const since=()=>D.list.filter(e=>e.at>=(D.mark||0));
function markdown(list){
  const L=list||since();
  if(!L.length)return'# Resumo da sessão\n\n_Nenhum marco registrado ainda._\n';
  let out=`# Resumo da sessão · ${camp3()?.name||'Campanha'}\n`,day='';
  L.forEach(e=>{
    const dt=new Date(e.at),d=dt.toLocaleDateString('pt-BR');
    if(d!==day){day=d;out+=`\n## ${d}\n\n`}
    out+=`- **${dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}** ${ICON[e.k]||'•'} ${e.t}\n`;
  });
  const n=k=>L.filter(e=>e.k===k).length;
  out+=`\n---\n${n('critico')} crítico(s) · ${n('falha')} falha(s) crítica(s) · ${n('queda')} queda(s)\n`;
  return out;
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true}catch(e){}
  const a=document.createElement('textarea');a.value=text;a.style.position='fixed';a.style.opacity='0';document.body.append(a);a.select();
  let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();return ok;
}
T3.diario={note,markdown,load:diaryLoad,list:()=>D.list.slice(),newSession(){if(!gm()||!D.ready)return false;D.mark=Date.now();save('diario',{list:D.list,mark:D.mark});return true}};

/* 20 natural e falha crítica nas rolagens de d20 que este aparelho vê */
function onRoll(o){
  if(!o||(o.sides&&Number(o.sides)!==20)||!Array.isArray(o.dice)||!o.dice.length||!o.dice.every(n=>n>=1&&n<=20))return;
  const best=Math.max(...o.dice),who=`${o.name||'Alguém'} · ${o.skill||'rolagem'}`;
  if(best===20)note('critico',`20 natural: ${who}`);
  else if(best===1)note('falha',`Falha crítica: ${who}`);
}
const wrapRoll=f=>function(o){try{onRoll(o)}catch(e){console.warn('[diário]',e)}return f?.apply(this,arguments)};
if(T3.narrateRoll)T3.narrateRoll=wrapRoll(T3.narrateRoll);
if(window.tulpaNarrateRoll)window.tulpaNarrateRoll=wrapRoll(window.tulpaNarrateRoll);
const _pr=processRow;
processRow=function(row,live=true){
  const dt=row&&row.detail,old=!!(row&&CB.seen.has(row.id));
  const out=_pr.apply(this,arguments);
  if(dt&&live&&!old&&dt.cmb==='res'){
    try{
      if(dt.crit&&dt.hit)note('critico',`Acerto crítico: ${dt.attackerName} em ${dt.targetName} (${dt.weapon})`);
      const st=dt.statuses||[];
      if(st.includes('morto'))note('queda',`${dt.targetName} morreu`);else if(st.includes('agonia'))note('queda',`${dt.targetName} caiu e está Morrendo`);
    }catch(e){console.warn('[diário]',e)}
  }
  return out;
};
window.addEventListener('tulpa:cartao',e=>{const c=e.detail||{};if(c.title)note('cena',`Cena: ${c.title}${c.sub?' · '+c.sub:''}`)});
const _cast=cast6;
cast6=function(o){try{if(o&&o.t==='bancada'&&o.new?.title)note('doc',`Documento entregue: ${o.new.title}`)}catch(e){}return _cast.apply(this,arguments)};

/* combate, mapa, Lucidez, Colapsos e Despertares: comparados com a leitura anterior */
function snapshot(){
  const s={combat:!!(camp3()?.combat?.active&&camp3().combat.phase==='active'),map:M6.state.map?.name||'',ch:{}};
  chars3().forEach(c=>{if(gmChar6(c)||!(c._sheetAvailable||c.id===activeCharacterId))return;const d=dOf6(c);if(!d)return;
    s.ch[c.id]={n:nm(c),luc:Number(d.lucidity),col:Number(d.collapseCount)||0,awk:d.awakened===true}});
  return s;
}
function watch(){
  if(!gm())return;
  if(!D.ready||D.cid!==camp3().id){diaryLoad();return}
  const s=snapshot(),o=D.snap;D.snap=s;if(!o)return;
  if(s.combat!==o.combat)note('combate',s.combat?`Combate começou: ${(camp3().combat.order||[]).map(x=>x.name).join(', ')}`:'Combate encerrado');
  if(s.map!==o.map&&s.map)note('mapa',`Mudança de cena: ${s.map}`);
  Object.entries(s.ch).forEach(([id,c])=>{
    const a=o.ch[id];if(!a)return;
    if(isFinite(c.luc)&&isFinite(a.luc)&&c.luc<a.luc)note('mente',`${c.n} perdeu ${a.luc-c.luc} de Lucidez (agora ${c.luc})`);
    if(c.col>a.col)note('mente',`${c.n} sofreu um Colapso (grau ${c.col})`);
    if(c.awk&&!a.awk)note('despertar',`${c.n} Despertou`);
  });
}
T3.diario.watch=watch;
setInterval(()=>{try{watch()}catch(e){console.warn('[diário] leitura',e)}},3000);
M6.hooks.leave.push(()=>{D.ready=false;D.cid='';D.snap=null;D.list=[]});

/* ===================== improviso ===================== */
const IMP={
  nome:['Amaro Vidal','Berenice Lins','Custódio Ferraz','Dália Monteiro','Elias Sabino','Firmina Rocha','Gaspar Nogueira','Helena Brandão','Irineu Paiva','Jurema Castilho','Lázaro Peixoto','Mirtes Albuquerque','Nestor Quaresma','Olímpia Serrano','Plínio Barreto','Quitéria Alencar','Rufino Teles','Salete Moraes','Tobias Arantes','Úrsula Veiga','Valdemar Coutinho','Zulmira Pontes'],
  papel:['vigia do turno da noite','bibliotecária aposentada','técnico de antenas','enfermeiro do posto','taxista que não dorme','dona da pensão','locutor de rádio comunitária','coveiro','perito sem laboratório','vendedor de fitas usadas','sacristão','barqueiro','fotógrafa de aniversários','escrivão de cartório'],
  tique:['repete a última palavra que ouviu','não olha para espelhos','confere o relógio parado','fala baixo perto de tomadas','tem as unhas sujas de giz','chama os outros pelo nome errado, sempre o mesmo','assobia a mesma vinheta de TV','guarda recibos de lugares que fecharam'],
  pista:['Marcas de arrasto que começam no meio do cômodo.','Um calendário com um dia que não existe circulado.','Fita K7 sem rótulo, rebobinada até o mesmo ponto.','Pegadas molhadas que só aparecem quando a luz apaga.','Foto da família com uma pessoa a mais, desfocada.','Giz branco desenhando uma porta onde não há porta.','Bilhete escrito com a letra de um dos personagens.','Cheiro de incenso num lugar fechado há anos.','Rádio sintonizado numa estação desativada.','Relógios da casa marcando a mesma hora errada.','Recibo datado de amanhã.','Um espelho coberto, e o pano ainda se mexe.'],
  complicacao:['A luz do andar inteiro cai.','Alguém de confiança chega na pior hora.','A saída por onde vieram está trancada por fora.','Um celular toca com o número de um morto.','A testemunha muda a história e acredita nela.','A polícia recebe uma denúncia com a descrição do grupo.','Começa a chover dentro de um único cômodo.','O item que carregavam não está mais na mochila.','Um inocente entra na linha de tiro.','O tempo passou: já é noite e ninguém percebeu.'],
  estranho:['A TV desligada mostra a sala, com um segundo de atraso.','Todos ouvem o próprio nome vindo do andar de cima.','As sombras apontam para a mesma parede.','Um corredor fica três passos mais comprido na volta.','O interfone pede para confirmar quantos vocês são.','As páginas de um livro estão em branco só para um do grupo.','Um desconhecido cumprimenta como se fossem velhos amigos.','A água da torneira sai morna e com gosto de moeda.','Por um instante, ninguém lembra por que veio.','O mapa da cidade ganhou uma rua nova.']
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const GEN={npc:()=>`${pick(IMP.nome)}, ${pick(IMP.papel)}: ${pick(IMP.tique)}.`,pista:()=>pick(IMP.pista),complicacao:()=>pick(IMP.complicacao),estranho:()=>pick(IMP.estranho)};
const gens=[['npc','👤 Pessoa'],['pista','🔍 Pista'],['complicacao','⚠ Complicação'],['estranho','👁 Evento estranho']];

/* ===================== encontros salvos e termômetro ===================== */
function danger(pickList){
  const L=T3.beasts(),threat=pickList.reduce((a,[id,n])=>a+(TIERPTS36[(L.find(b=>b.id===id)||{}).tier]||2)*n,0);
  const P=party36(),power=P.reduce((a,s)=>a+1+s/2,0)||1,r=threat/power;
  const lab=!pickList.length?'Vazio':r<.5?'Fácil':r<.9?'Equilibrado':r<1.4?'Difícil':'Mortal';
  return{threat,power,r,lab,party:P.length};
}
const meter=d=>`<div class="es-meter" role="meter" aria-valuemin="0" aria-valuemax="200" aria-valuenow="${Math.min(200,Math.round(d.r*100))}" aria-label="Perigo do encontro: ${d.lab}"><i style="width:${Math.min(100,d.r/2*100).toFixed(0)}%"></i></div><p class="es-danger">Perigo: <b>${d.lab}</b> <span class="sub">(ameaça ${d.threat} contra ${d.party} personage${d.party===1?'m':'ns'}, força ${d.power.toFixed(1)})</span></p>`;
const picked=()=>Object.entries(ENC36).filter(([,n])=>n>0);
const setPick=m=>{Object.keys(ENC36).forEach(k=>delete ENC36[k]);Object.entries(m||{}).forEach(([id,n])=>{if(Number(n)>0)ENC36[id]=Math.min(20,Math.floor(Number(n)))})};
async function presets(){const v=await load('encontros');return v&&Array.isArray(v.list)?v:{list:[]}}
async function savePreset(name){
  if(!gm()||!picked().length)return false;
  const v=await presets(),n=String(name||'').trim().slice(0,60)||'Encontro';
  v.list=[{n,c:Object.fromEntries(picked()),at:Date.now()},...v.list.filter(p=>p.n!==n)].slice(0,40);save('encontros',v);return true;
}
async function toMap(counts){
  if(!gm()||!T3.bestia)return 0;
  let made=0;
  for(const [id,q] of Object.entries(counts))for(let i=0;i<q;i++){try{await T3.bestia.invoke(id);made++}catch(e){console.warn('[escudo] invocar',e)}}
  return made;
}

/* ===================== o painel ===================== */
let tab='dts';
const TABS=[['dts','Dificuldades'],['ciclo','Ciclo'],['cond','Condições'],['colapso','Colapso e Trégua'],['imp','Improviso'],['enc','Encontros'],['diario','Diário']];
const table=(head,rows)=>`<table class="es-t"><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const BODY={
  dts(){
    const rows=REGRA_DEFS.filter(r=>/\bDT\b/.test(r.l)).map(r=>[esc(r.l),`<b>${E.regra(r.id)}</b>`]);
    return`<p class="sub">Valores em vigor (editáveis na central ⚙️). Defesa Base: <b>${E.DB}</b>. Cobertura parcial <b>+${E.COVER.parcial}</b>, pesada <b>+${E.COVER.pesada}</b>.</p>`+table(['Situação','DT'],rows);
  },
  ciclo(){
    const els=CY33.els.map(e=>e.n);
    return`<p class="es-cycle">${[...els,els[0]].map(n=>`<b>${esc(n)}</b>`).join(' → ')}</p>`+table(['Entre','Sub-Elemento','O que é'],els.map((n,i)=>{const s=subInfo33(i);return[`${esc(n)} e ${esc(els[(i+1)%els.length])}`,`<b>${esc(s.name)}</b>`,esc(s.desc)]}));
  },
  cond(){return`<input type="search" class="search" id="esBusca" aria-label="Buscar condição" placeholder="Buscar condição...">`+`<div id="esCond">${table(['Condição','Efeito'],STATUS_DEFS.map(s=>[`<b>${esc(s.name)}</b>`,esc(s.text||'')]))}</div>`},
  colapso(){
    return table(['Patamar da Trégua','Essência','Lucidez','Consequência'],Object.values(REST_TABLE).map(r=>[`<b>${esc(r.label)}</b>`,esc(r.es),esc(r.luc),esc(r.consequence)]))+
      `<p class="sub">Cada Grau de Colapso tira <b>${E.regra('colapsoLucMax')}</b> da Lucidez máxima; com 2 ou mais Colapsos a Trégua cai 2 Patamares. Essência 0 liga o estado Alma Vazia.</p>`;
  },
  imp(){return`<div class="es-gen">${gens.map(([id,l])=>`<button type="button" class="btn" data-es-gen="${id}">${l}</button>`).join('')}</div><ul id="esOut" class="es-out" aria-live="polite"></ul>`},
  enc(){
    const L=T3.beasts();
    return`<div class="es-enc-add"><label>Criatura <select id="esBeast">${L.map(b=>`<option value="${esc(b.id)}">${esc(b.name)} (${esc(b.tier||'Inimigo')})</option>`).join('')}</select></label><button type="button" class="btn small" data-es="add">＋ Juntar</button></div>
      <div class="es-picked">${picked().map(([id,n])=>{const b=L.find(x=>x.id===id);return b?`<button type="button" class="btn small" data-es-less="${esc(id)}" aria-label="Tirar um ${esc(b.name)}">${n}× ${esc(b.name)} −</button>`:''}).join('')||'<span class="sub">Nenhuma criatura escolhida.</span>'}</div>
      ${meter(danger(picked()))}
      <div class="es-row"><label>Nome <input id="esName" maxlength="60" placeholder="Ex.: Emboscada no cais"></label><button type="button" class="btn small" data-es="save">💾 Salvar preset</button><button type="button" class="btn small primary" data-es="map" ${picked().length?'':'disabled'}>🗺 Colocar no mapa</button></div>
      <div id="esPresets"><p class="sub">Carregando presets...</p></div>`;
  },
  diario(){
    const L=since();
    return`<div class="es-row"><button type="button" class="btn small primary" data-es="copy">📋 Gerar resumo da sessão (copiar)</button><button type="button" class="btn small" data-es="new">Começar nova sessão</button></div>
      ${L.length?`<ol class="es-diary">${L.slice(-80).reverse().map(e=>`<li><time>${new Date(e.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</time> <span aria-hidden="true">${ICON[e.k]||'•'}</span> ${esc(e.t)}</li>`).join('')}</ol>`:'<p class="sub">Os marcos aparecem aqui sozinhos: combates, críticos, perdas de Lucidez, Despertares, documentos e trocas de cena.</p>'}
      <div class="es-row"><label>Anotar um marco <input id="esNote" maxlength="200"></label><button type="button" class="btn small" data-es="note">Anotar</button></div>
      <textarea id="esMd" class="es-md" readonly hidden aria-label="Resumo em Markdown"></textarea>`;
  }
};
async function paintPresets(){
  const box=$('esPresets');if(!box)return;
  const v=await presets(),L=T3.beasts();if(!$('esPresets'))return;
  $('esPresets').innerHTML=v.list.length?`<h4 class="rp6-h">Presets salvos</h4>${v.list.map((p,i)=>{const items=Object.entries(p.c),d=danger(items);return`<div class="es-preset"><div><b>${esc(p.n)}</b><span class="sub">${items.map(([id,n])=>`${n}× ${esc(L.find(b=>b.id===id)?.name||'?')}`).join(', ')} · ${d.lab}</span></div><button type="button" class="btn small" data-es-load="${i}">Carregar</button><button type="button" class="btn small" data-es-del="${i}" aria-label="Excluir o preset ${esc(p.n)}">Excluir</button></div>`}).join('')}`:'<p class="sub">Nenhum preset salvo.</p>';
  $$('#esPresets [data-es-load]').forEach(b=>b.onclick=()=>{setPick(v.list[+b.dataset.esLoad].c);paint()});
  $$('#esPresets [data-es-del]').forEach(b=>b.onclick=async()=>{const p=v.list[+b.dataset.esDel];if(!await T3.dlg.confirm(`Excluir o preset “${p.n}”?`,{ok:'Excluir',perigo:true}))return;v.list=v.list.filter(x=>x!==p);save('encontros',v);open('enc')});
}
function paint(){
  const root=$('esRoot');if(!root)return;
  root.querySelectorAll('[data-es-tab]').forEach(b=>{const on=b.dataset.esTab===tab;b.setAttribute('aria-selected',String(on));b.classList.toggle('on',on)});
  const body=root.querySelector('.es-body');
  try{body.innerHTML=BODY[tab]()}catch(e){console.warn('[escudo]',tab,e);body.innerHTML='<p class="sub">Não consegui montar esta aba.</p>';return}
  body.querySelector('#esBusca')?.addEventListener('input',e=>{const q=normTxt(e.target.value);body.querySelectorAll('#esCond tbody tr').forEach(tr=>{tr.hidden=!!q&&!normTxt(tr.textContent).includes(q)})});
  body.querySelectorAll('[data-es-gen]').forEach(b=>b.onclick=()=>{const li=document.createElement('li');li.textContent=GEN[b.dataset.esGen]();const out=$('esOut');out.prepend(li);while(out.children.length>8)out.lastChild.remove()});
  body.querySelectorAll('[data-es-less]').forEach(b=>b.onclick=()=>{const id=b.dataset.esLess;if(--ENC36[id]<=0)delete ENC36[id];paint()});
  body.querySelectorAll('[data-es]').forEach(b=>b.onclick=()=>act(b.dataset.es));
  if(tab==='enc')paintPresets();
}
async function act(id){
  if(id==='add'){const v=$('esBeast').value;ENC36[v]=Math.min(20,(ENC36[v]||0)+1);paint()}
  else if(id==='save'){const n=$('esName').value;if(await savePreset(n)){toast('Preset salvo.');paintPresets()}else toast('Escolha ao menos uma criatura.')}
  else if(id==='map'){const c=Object.fromEntries(picked()),n=Object.values(c).reduce((a,b)=>a+b,0);if(!n)return;if(!await T3.dlg.confirm(`Colocar ${n} criatura${n>1?'s':''} no mapa?`,{ok:'Colocar'})){open('enc');return}const m=await toMap(c);toast(`${m} criatura${m===1?'':'s'} no mapa.`)}
  else if(id==='copy'){const md=markdown(),ta=$('esMd');if(ta){ta.hidden=false;ta.value=md}toast(await copy(md)?'📋 Resumo copiado em Markdown.':'Selecione o texto abaixo e copie.')}
  else if(id==='new'){if(await T3.dlg.confirm('Começar uma nova sessão? Os marcos antigos continuam guardados, mas saem do resumo.',{ok:'Começar'}))T3.diario.newSession();open('diario')}
  else if(id==='note'){const v=$('esNote').value.trim();if(v&&note('nota',v))paint()}
}
async function open(which){
  if(!gm()){toast('O Escudo é só do Mestre.');return false}
  if(which&&BODY[which])tab=which;
  await diaryLoad();
  openModal('ESCUDO DO MESTRE','Consulta rápida',`<div id="esRoot"><div class="es-tabs" role="tablist">${TABS.map(([id,l])=>`<button type="button" role="tab" class="mt-chip" data-es-tab="${id}">${l}</button>`).join('')}</div><div class="es-body" role="tabpanel"></div></div>`,'Fechar',()=>closeModal());
  $$('#esRoot [data-es-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.esTab;paint()});
  paint();return true;
}
T3.escudo={open,savePreset,presets,setPick,danger,toMap,gerar:k=>GEN[k]?.()};

document.addEventListener('keydown',e=>{
  if(e.code!=='KeyS'||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!gm())return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  const m=$('modalWrap');if(m&&m.classList.contains('show'))return;
  if(document.querySelector('#mgRoot.open,#mgRoot.show'))return;
  e.preventDefault();open();
});
/* botão no mapa e na aba de Notas */
function decorate(){
  const row=document.querySelector('#mapTools>.mt-row');
  const has=row?.querySelector('.es-open');
  if(row&&gm()&&!has){const b=document.createElement('button');b.type='button';b.className='mt-btn es-open';b.textContent='🛡';b.title='Escudo do Mestre (Shift+S)';b.setAttribute('aria-label','Escudo do Mestre');b.onclick=()=>open();row.insertBefore(b,row.querySelector('.mt-sep'))}
  else if(has&&!gm())has.remove();
}
const _mt=mapTools7;
mapTools7=function(){_mt.apply(this,arguments);try{decorate()}catch(e){console.warn('[escudo]',e)}};
const _sd=setDock6;
setDock6=function(id){
  const out=_sd.apply(this,arguments);
  try{
    const pane=document.querySelector('.dock-pane[data-pane="notas"]');
    if(pane&&id==='notas'&&gm()&&!pane.querySelector('.es-notes')){const b=document.createElement('button');b.type='button';b.className='btn small es-notes';b.textContent='📖 Diário e resumo da sessão';b.onclick=()=>open('diario');pane.prepend(b)}
  }catch(e){console.warn('[escudo]',e)}
  return out;
};
onState6(()=>setTimeout(()=>{try{decorate();if(gm())diaryLoad()}catch(e){}},50));
})();
