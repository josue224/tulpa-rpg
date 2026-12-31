/* ===================================================================
   TULPA · RODADA 3 — Despertar elemental
   - Ao Despertar o personagem escolhe o ELEMENTO BASE (Fé, Natureza,
     Inexistência, Ilusão ou Verdade); a TRILHA vem desse elemento
     (TRACK_ELEMENT, js/09). O ARQUÉTIPO deixou de filtrar a Trilha.
   - Rituais fora do Elemento Base (e dos Sub-Elementos que o têm como
     origem) viram DISSONÂNCIA: custo de ES maior e dano de Lucidez.
   - Essência em 0 liga o estado Alma Esvaziada; Graus de Colapso
     diminuem a Lucidez máxima (E.collapseLucLoss, js/10).
   - Fichas antigas: o Elemento Base sai da Trilha que já tinham.
   Tudo em IIFE; só publica T3.elemental.
   =================================================================== */
(function(){
'use strict';
const EL=ELEMENTOS_PRIM;
const ARQ={
  'Lutador':'Combate: proficiência automática com armas e a linha de frente.',
  'Gênio':'Investigação e pesquisa: +1d20 em Investigação e Pesquisa.',
  'Ritualista':'Rituais: a Dissonância Elemental custa menos e não abala a Lucidez.'
};
const elOf=t=>TRACK_ELEMENT[t.name]||t.element||'';
const tagTracks=()=>{[tracks,ORIGINAL_TRACKS].forEach(l=>l.forEach(t=>{if(TRACK_ELEMENT[t.name])t.element=TRACK_ELEMENT[t.name]}))};
const subNames=()=>(typeof SUBEL_BASE!=='undefined'?SUBEL_BASE:[]).map(s=>s.name);
const awake=d=>(typeof awk27==='function'?awk27(d):true);
const isEl=x=>EL.includes(x)||subNames().includes(x);
/* ritual livre para quem tem este Elemento Base? (sem Elemento Base ou elemento fora do sistema: sempre livre) */
function livre(d,el){
  const b=d&&d.baseElement;
  if(!b||!EL.includes(b)||!awake(d)||E.isCreature(d))return true;
  if(!isEl(el))return true;
  return el===b||subsDoElemento(b).includes(el);
}
function dissonancia(d,r){
  if(livre(d,r.element))return null;
  const rit=d.archetype==='Ritualista';
  return{mult:E.regra(rit?'dissCustoRitualista':'dissCustoMult'),luc:rit?0:E.regra('dissLuc'),rit};
}
const f1=n=>String(n).replace('.',',');

/* ---------- migração e sincronias que valem para qualquer ficha ---------- */
{const _mig=E.migrateSheet;
 E.migrateSheet=function(d){
  let ch=_mig.apply(this,arguments);
  try{
    if(d&&!E.isCreature(d)&&!d._publico&&d.attributes){
      if(!d.baseElement&&d.track&&(d.awakened===true||d.awakened==null)){const el=TRACK_ELEMENT[d.track];if(el){d.baseElement=el;ch=true}}
      if(E.essenceSync(d))ch=true;
      if(E.collapseLucLoss(d)){const mx=E.maxStats(d).luc;if((Number(d.lucidity)||0)>mx){d.lucidity=mx;ch=true}}
    }
  }catch(e){console.warn('[R3] migração',e)}
  return ch;
 }}
/* o Arquétipo Gênio rende +1d20 em Investigação e Pesquisa (só com Elemento Base: ficha despertada) */
{const _cm=E.computeMods;
 E.computeMods=function(d){
  const m=_cm.apply(this,arguments);
  try{if(d&&d.archetype==='Gênio'&&d.baseElement&&!E.isCreature(d))['Investigação','Pesquisa'].forEach(k=>{m.skillDice[k]=(m.skillDice[k]||0)+1})}catch(e){}
  return m;
 }}
/* Essência em 0 liga a Alma Esvaziada antes de gravar */
{const _po=persistOnly,_sv=save;
 persistOnly=function(){try{E.essenceSync(data)}catch(e){}return _po.apply(this,arguments)};
 save=function(){try{E.essenceSync(data)}catch(e){}return _sv.apply(this,arguments)}}

/* ---------- rituais fora do Elemento Base ---------- */
let DISS=null;
{const _pe=payEssence;
 payEssence=function(cost,label){if(DISS&&DISS.on)cost=Math.ceil((Number(cost)||0)*DISS.mult);return _pe.call(this,cost,label)}}
T3.dissNote=function(r){
  const x=dissonancia(data,r);if(!x)return'';
  return`<div class="notice" id="dissNote60"><b>⚠ Dissonância Elemental.</b> ${esc(r.element)} não é o seu Elemento Base (<b>${esc(data.baseElement)}</b>). O custo de Essência vira <b>×${f1(x.mult)}</b> (Base ${Math.ceil(5*x.mult)} · Avançada ${Math.ceil(10*x.mult)} · Próspera ${Math.ceil(20*x.mult)})${x.luc?` e a conjuração abala a mente: <b>−${x.luc} de Lucidez</b>`:' (como Ritualista, a mente não é abalada)'}.</div>`;
};
{const _cr=castRitual;
 castRitual=async function(id){
  const r=RITUALS.find(x=>x.id===id),x=r?dissonancia(data,r):null,n=(data.ritualHistory||[]).length;
  if(x)DISS={on:true,mult:x.mult};
  let out;
  try{out=await _cr.apply(this,arguments)}finally{DISS=null}
  try{
    if(x&&(data.ritualHistory||[]).length>n){
      data.ritualHistory[0].dissonant=true;
      if(x.luc>0){
        const res=E.applyLucidityDamage(data,x.luc);
        if(res.before>0&&res.after<=0)data.collapsePending=true;
        save();toast(`Dissonância Elemental: −${res.final} de Lucidez.`);
      }else save();
    }
  }catch(e){console.warn('[R3] dissonância',e)}
  return out;
 }}
/* aviso dentro da conjuração (o modal vem do js/13): o aviso entra depois que ele abre */
{const _am=askModal;
 askModal=function(eyebrow,title,body,confirmText){
  if(eyebrow==='CONJURAÇÃO RITUALÍSTICA'){const r=RITUALS.find(x=>x.name===title);const n=r&&T3.dissNote(r);if(n)body+=n}
  return _am.call(this,eyebrow,title,body,confirmText)}}
/* etiqueta nas cartas do catálogo de rituais */
{const _rr=renderRituals;
 renderRituals=function(){
  const out=_rr.apply(this,arguments);
  try{
    if(data.baseElement&&awake(data)){
      const cat=$('ritualCatalog');if(cat)cat.querySelectorAll('.ritual-card').forEach(card=>{
        const b=card.querySelector('[data-learn]');const r=b&&RITUALS.find(x=>x.id===b.dataset.learn);if(!r)return;
        const row=card.querySelector('.inline:nth-of-type(2)')||card.querySelector('.inline');if(!row)return;
        const t=document.createElement('span');t.className='tag';
        if(livre(data,r.element)){t.textContent=r.element===data.baseElement?'★ Elemento Base':'✓ Sub-Elemento do seu Elemento'}
        else{t.textContent='⚠ Fora do Elemento Base';t.title='Custo de Essência maior e dano de Lucidez ao conjurar (Ritualista sofre menos).'}
        row.appendChild(t);
      });
      const h=$('ritualCount');if(h&&!h.dataset.el60){h.dataset.el60='1';h.insertAdjacentHTML('afterend','<span class="sub" id="ritualEl60"></span>')}
      const s=$('ritualEl60');if(s){const nt=`Elemento Base: ${data.baseElement} · livres também: ${subsDoElemento(data.baseElement).join(', ')||'—'}`;if(s.textContent!==nt)s.textContent=nt}
    }
  }catch(e){console.warn('[R3] cartas',e)}
  return out;
 }}

/* ---------- Trilha por Elemento (aba Trilha) ---------- */
let pendEl='';
const fmtStages=(t,st)=>t.stages.filter(s=>s.stage<=st).map(s=>s.name).join(', ');
function trilhasDe(el){return tracks.filter(t=>!el||!elOf(t)||elOf(t)===el).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))}
function trackHtml(t,el){
  const aff=data.archetype&&t.archetype===data.archetype;
  const why=TRACK_ELEMENT_WHY[t.name]||'';
  return`<h4>${escapeHtml(t.name)}</h4><p>${escapeHtml(t.desc)}</p>${why?`<p class="sub"><b>Por que ${escapeHtml(elOf(t)||el||'este Elemento')}:</b> ${escapeHtml(why)}</p>`:''}<div class="meta"><span class="tag">${escapeHtml(elOf(t)||'Sem Elemento')}</span><span class="tag">Origem: ${escapeHtml(t.archetype)}</span>${aff?'<span class="tag">★ Afinidade com seu Arquétipo</span>':''}<span class="tag">Habilidades nos estágios 3, 5, 8 e 10</span></div>${t.stages.map(s=>`<p style="margin-top:10px"><b>Estágio ${s.stage} — ${escapeHtml(s.name)}</b> — ${escapeHtml(s.desc)}</p>`).join('')}`;
}
previewTrack=function(){
  const sel=$('elSelect60'),el=sel?sel.value:'';
  const t=tracks.find(x=>x.name===$('trackSelect').value&&(!el||!elOf(x)||elOf(x)===el))||null;
  pendingTrack=t;
  const st=Number(data.stage)||1,can=st>=3||data.freeMode,ok=awake(data)||data.freeMode,btn=$('confirmTrack');
  const elOnly=!t&&!!el&&!data.baseElement&&ok;
  btn.disabled=!(ok&&el&&((t&&can)||elOnly));
  btn.textContent=(!t&&elOnly)?'Confirmar Elemento Base':'Confirmar trilha';
  $('trackPreview').innerHTML=t?trackHtml(t,el):(el?`<div class="empty">Elemento <b>${escapeHtml(el)}</b>: escolha uma das ${trilhasDe(el).length} trilhas ao lado.</div>`:'<div class="empty">Escolha o Elemento Base e depois a trilha dele.</div>');
  renderTrackStages();
};
function fillTab(){
  const grid=$('archSelect')&&$('archSelect').closest('.grid');if(!grid)return;
  let f=$('elField60');
  if(!f){
    f=document.createElement('div');f.className='field';f.id='elField60';
    f.innerHTML='<label for="elSelect60">Elemento Base</label><select id="elSelect60"></select><span class="sub" id="elHint60"></span>';
    grid.insertBefore(f,grid.firstChild);
    $('elSelect60').onchange=()=>{pendEl=$('elSelect60').value;fillTracks();previewTrack()};
  }
  const sel=$('elSelect60'),locked=!!data.baseElement&&!data.freeMode;
  const cur=data.baseElement||pendEl||'';
  sel.innerHTML='<option value="">Selecione</option>'+EL.map(e=>`<option value="${e}">${e}</option>`).join('');
  sel.value=cur;sel.disabled=locked;
  $('elHint60').textContent=locked?'Fixo depois do Despertar. Para trocar, o personagem reverte o Despertar.':'Define as trilhas e os rituais que o personagem domina.';
  const ar=$('archSelect');ar.value=data.archetype||'';
  ar.onchange=()=>{data.archetype=ar.value;save()};
  const lab=ar.parentElement.querySelector('label');if(lab)lab.textContent='Arquétipo (identidade — não filtra a trilha)';
  ar.title=ARQ[ar.value]||'';
  let hint=$('arqHint60');if(!hint){hint=document.createElement('span');hint.className='sub';hint.id='arqHint60';ar.parentElement.appendChild(hint)}
  hint.textContent=ARQ[ar.value]||'Lutador, Gênio ou Ritualista: o papel do personagem na mesa.';
  const lt=$('trackSelect').parentElement.querySelector('label');if(lt)lt.textContent='Trilha (do Elemento escolhido)';
  const p=$('tab-track').querySelector('.panel:not(#awk27) .sub');
  if(p&&!p.dataset.r3){p.dataset.r3='1';p.textContent='No Despertar, escolha o Elemento Base e a Trilha que pertence a ele. O Arquétipo é a identidade do personagem (Lutador, Gênio ou Ritualista) e vale com qualquer Elemento. Trilhas do mesmo Arquétipo do personagem ganham a marca de Afinidade.'}
  fillTracks();
}
function fillTracks(){
  const el=$('elSelect60').value,ts=$('trackSelect'),list=el?trilhasDe(el):[];
  ts.innerHTML=list.map(t=>`<option value="${escapeAttr(t.name)}">${escapeHtml(t.name)}${data.archetype&&t.archetype===data.archetype?' ★':''}</option>`).join('');
  if(data.track&&list.some(t=>t.name===data.track))ts.value=data.track;else ts.selectedIndex=-1;
  $('trackCount').textContent=`${tracks.length} trilhas · ${el||'5 Elementos'}`;
}
{const _rt=renderTracks;
 renderTracks=function(){
  tagTracks();
  const out=_rt.apply(this,arguments);
  try{
    fillTab();previewTrack();
    $('trackSelect').onchange=previewTrack;
    $('confirmTrack').onclick=confirmar;
    const sub=document.querySelector('#awk27 .awk27-row .sub');
    if(sub&&data.baseElement&&!sub.dataset.el60){sub.dataset.el60='1';sub.insertAdjacentHTML('beforeend',` <b>Elemento Base: ${escapeHtml(data.baseElement)}.</b>`)}
  }catch(e){console.warn('[R3] aba trilha',e)}
  return out;
 }}
function confirmar(){
  const el=$('elSelect60').value,t=pendingTrack,st=Number(data.stage)||1,can=st>=3||data.freeMode;
  if(!el)return;
  if(t&&can){
    openModal('CONFIRMAR TRILHA',t.name,`<p>${escapeHtml(t.desc)}</p><div class="notice">Elemento Base: <b>${escapeHtml(el)}</b>. Arquétipo: <b>${escapeHtml($('archSelect').value||data.archetype||t.archetype)}</b>. Os poderes dos estágios já alcançados (até o ${st}) são liberados agora; os seguintes chegam com a evolução. O Elemento Base fica fixo até reverter o Despertar.</div>`,'Confirmar escolha',()=>{
      data.baseElement=el;data.track=t.name;data.archetype=$('archSelect').value||data.archetype||t.archetype;
      data.activeTalents=(data.activeTalents||[]).filter(x=>!String(x).startsWith('track:'));
      closeModal();save();toast('Trilha confirmada: '+t.name+' ('+el+').');
    });
  }else if(!data.baseElement){
    data.baseElement=el;save();toast('Elemento Base definido: '+el+'. A trilha dele fica disponível no Estágio 3.');
  }
}

/* ---------- o Despertar já pede Elemento, Arquétipo e Trilha ---------- */
function despertar(){
  const n=data.name||'Este personagem',st=Number(data.stage)||1,can=st>=3||data.freeMode;
  openModal('DESPERTAR','✨ '+n+' desperta?',`<p>Use quando o Despertar acontecer na narrativa. O personagem escolhe o <b>Elemento Base</b> e, dele, a <b>Trilha</b>. Os rituais do Elemento Base são os que ele domina.</p>
   <div class="grid two"><div class="field"><label for="awEl60">Elemento Base</label><select id="awEl60"><option value="">Selecione</option>${EL.map(e=>`<option>${e}</option>`).join('')}</select></div>
   <div class="field"><label for="awArq60">Arquétipo</label><select id="awArq60"><option value="">Selecione</option>${Object.keys(ARQ).map(a=>`<option${data.archetype===a?' selected':''}>${a}</option>`).join('')}</select></div></div>
   <div class="field"><label for="awTr60">Trilha ${can?'':'(disponível a partir do Estágio 3)'}</label><select id="awTr60" ${can?'':'disabled'}></select></div>
   <div class="notice" id="awPrev60">Escolha o Elemento Base.</div>`,'✨ Despertar agora',()=>{
    const el=$('awEl60').value,arq=$('awArq60').value,tn=$('awTr60').value;
    if(!el||!arq){toast('Escolha o Elemento Base e o Arquétipo.');return}
    if(can&&!tn){toast('Escolha a Trilha do Elemento.');return}
    data.awakened=true;data.awakenStage=st;data.awakenedAt=new Date().toISOString();
    data.baseElement=el;data.archetype=arq;
    if(can&&tn){data.track=tn;data.activeTalents=(data.activeTalents||[]).filter(x=>!String(x).startsWith('track:'))}
    closeModal();save();
    toast('✨ '+n+' despertou: '+el+(can?' · '+tn:'')+'.');
    try{T3.fxTela?.despertar(el)}catch(e){}
    try{T3.perseusAnim?.react('extase')}catch(e){}
    try{const ch=charById(activeCharacterId);if(ch&&camp3()&&typeof insertRow==='function')insertRow(ch,'Despertar',{detail:{cmb:'log',text:`✨ ${n} despertou no Estágio ${data.awakenStage} (${el}${can?' · '+tn:''}).`}}).catch(()=>{})}catch(e){}
  });
  setTimeout(()=>{
    const e=$('awEl60'),tr=$('awTr60'),pv=$('awPrev60');if(!e||!tr)return;
    const upd=()=>{
      const el=e.value;tr.innerHTML=el?trilhasDe(el).map(t=>`<option value="${escapeAttr(t.name)}">${escapeHtml(t.name)} — ${escapeHtml(t.archetype)}</option>`).join(''):'';tr.selectedIndex=-1;
      pv.textContent=el?`Rituais de ${el} e dos Sub-Elementos ${subsDoElemento(el).join(' e ')} são livres. Os demais custam mais Essência e abalam a Lucidez.`:'Escolha o Elemento Base.';
    };
    const showT=()=>{const t=tracks.find(x=>x.name===tr.value);if(t){pv.innerHTML=`<b>${escapeHtml(t.name)}</b> — ${escapeHtml(t.desc)}${st>=3?`<br>Poderes liberados agora: ${escapeHtml(fmtStages(t,st)||'nenhum')}.`:''}`}};
    e.onchange=upd;tr.onchange=showT;e.focus();
  },0);
}
awkAsk27=despertar;T3.awaken=despertar;

T3.elemental={ELEMENTOS:EL,livre:d=>r=>livre(d||data,r.element),dissonancia:(d,r)=>dissonancia(d||data,r),trilhasDe,ARQ};
console.info('[Tulpa] Rodada 3 · Despertar elemental carregado');
})();
