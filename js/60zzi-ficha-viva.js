/* ==========================================================================
   TULPA RPG — Ficha viva
   - Conjuração: card com símbolo, custo pago, relação no Ciclo Elemental com
     o alvo (informativa: o Mestre decide o efeito) e Desfazer. A mesa vê a
     animação, sem os números.
   - Ações favoritas no topo da ficha (armas, perícias e rituais).
   - Carregador visual das armas de fogo (não bloqueia o tiro).
   - Busca, categoria e Equipar/Guardar no inventário.
   - Chips e favoritos no repertório de rituais.
   - Dossiê da ficha para imprimir ou salvar em PDF.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.conj, T3.favoritos e
   T3.dossie.
   ========================================================================== */
(()=>{
'use strict';
if(window.__fichaViva)return;window.__fichaViva=true;

const POT=['Base','Avançada','Próspera'];
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const inFight=()=>!!(camp3()?.combat?.active&&camp3().combat.phase==='active');

/* ===================== conjuração ===================== */
const primals=n=>{const els=CY33.els.map(e=>e.n),i=els.indexOf(n);if(i>=0)return[i];const s=CY33.subs.findIndex(x=>x.n===n);return s>=0?[s,(s+1)%els.length]:[]};
function cycleText(elem,target){
  const a=primals(elem),b=primals(target),n=CY33.els.length,names=CY33.els.map(e=>e.n);
  if(!a.length||!b.length)return'';
  if(a.length===1&&b.length===1){
    const d=(b[0]-a[0]+n)%n;
    if(!d)return`mesmo Elemento (${names[a[0]]})`;
    if(d===1)return`${names[a[0]]} → ${names[b[0]]}: o alvo vem logo depois no Ciclo`;
    if(d===n-1)return`${names[b[0]]} → ${names[a[0]]}: o alvo vem logo antes no Ciclo`;
    return`${names[a[0]]} e ${names[b[0]]} não são vizinhos no Ciclo`;
  }
  return a.some(i=>b.includes(i))?`${elem} e ${target} compartilham um Elemento de origem`:`${elem} e ${target} não compartilham origem`;
}
const elementOf=ch=>{
  const d=ch.id===activeCharacterId?data:(ch.data||{});
  if(d.baseElement)return d.baseElement;
  const b=d.beastId&&T3.beasts?.().find(x=>x.id===d.beastId);
  return b?.element||b?.elemento||'';
};
let card=null,cardT=0;
function closeCard(){clearTimeout(cardT);card?.remove();card=null}
function showCard(r,{who,power,lines=[],undo=null}){
  closeCard();
  const el=document.createElement('section');
  el.className='conj-card'+(calm()?' calm':'');el.setAttribute('role','status');el.dataset.el=EL32[r.element]||'etc';
  el.innerHTML=`<div class="conj-sym">${ritSym32(r,'lg')||''}</div><div class="conj-txt"><span class="conj-eye">${esc(who)} conjurou</span><b>${esc(r.name)}</b><span>${esc(r.element||'')}${power!=null?' · '+POT[power]:''}</span>${lines.map(l=>`<span class="conj-l">${esc(l)}</span>`).join('')}</div><div class="conj-b">${undo?'<button type="button" class="btn small" data-conj="undo">Desfazer</button>':''}<button type="button" class="btn small" data-conj="x" aria-label="Fechar o cartão da conjuração">✕</button></div>`;
  el.querySelector('[data-conj="x"]').onclick=closeCard;
  const u=el.querySelector('[data-conj="undo"]');if(u)u.onclick=()=>{closeCard();undo()};
  document.body.append(el);card=el;
  cardT=setTimeout(closeCard,undo?9000:5000);
}
function refundCast(entry){
  if(!entry||!entry.refund)return false;
  if(inFight()){toast('Em combate a conjuração não pode ser desfeita.');return false}
  const i=(data.ritualHistory||[]).indexOf(entry);if(i<0){toast('Essa conjuração já não está no histórico.');return false}
  const max=E.maxStats(data);
  data.essence=Math.min(Math.max(max.es,data.essence),(Number(data.essence)||0)+entry.refund.es);
  if(entry.refund.luc)data.lucidity=Math.min(max.luc,(Number(data.lucidity)||0)+entry.refund.luc);
  data.ritualHistory.splice(i,1);
  save();renderRituals();render();toast(`Conjuração desfeita: +${entry.refund.es} ES.`);return true;
}
const _cr=castRitual;
castRitual=async function(id){
  const r=RITUALS.find(x=>x.id===id),before={es:Number(data.essence)||0,luc:Number(data.lucidity)||0,vt:Number(data.vital)||0,n:(data.ritualHistory||[]).length,top:data.ritualHistory?.[0]};
  let targets=[],touched=false;
  const _pt=pickTargets,_sf=sendFx;
  pickTargets=async function(){const p=await _pt.apply(this,arguments);if(p?.ids)targets=p.ids.slice();return p};
  sendFx=function(){touched=true;return _sf.apply(this,arguments)};
  const mine=pickTargets,mineFx=sendFx;
  let out;
  try{out=await _cr.apply(this,arguments)}
  finally{if(pickTargets===mine)pickTargets=_pt;if(sendFx===mineFx)sendFx=_sf}
  try{
    const e=data.ritualHistory?.[0];
    if(!r||!e||e===before.top||e.name!==r.name)return out;
    const es=Math.max(0,before.es-(Number(data.essence)||0)),luc=Math.max(0,before.luc-(Number(data.lucidity)||0)),vt=Math.max(0,before.vt-(Number(data.vital)||0));
    const power=[5,10,20].indexOf(Number(e.cost));
    const others=targets.filter(t=>t!==activeCharacterId);
    const lines=[`Custo: ${es} ES${vt?` · ${vt} VT (Combustão)`:''}${luc?` · ${luc} de Lucidez`:''}`];
    others.forEach(t=>{const ch=charById(t);if(!ch)return;const c=cycleText(r.element,elementOf(ch));if(c&&(!isGM6()?!ch.data?.beastId:true))lines.push(`${nm(ch)}: ${c}`)});
    e.cost=es||e.cost;e.targets=targets.filter(t=>charById(t)).map(t=>nm(charById(t)));
    if(!touched&&!vt)e.refund={es,luc};
    save();
    showCard(r,{who:nm(charById(activeCharacterId))||data.name||'Você',power:power<0?null:power,lines,undo:e.refund&&!inFight()?()=>refundCast(e):null});
    if(camp3())cast6({t:'conj',id:r.id,who:String(nm(charById(activeCharacterId))||data.name||'').slice(0,60),p:power});
    paintHistory();
  }catch(err){console.warn('[conjuração]',err)}
  return out;
};
onCast6(p=>{
  if(p.t!=='conj'||p.from===uid3())return;
  const r=RITUALS.find(x=>x.id===p.id);if(!r||!p.who)return;
  showCard(r,{who:String(p.who).slice(0,60),power:p.p>=0&&p.p<3?p.p:null});
});
function paintHistory(){
  const cat=$('ritualCatalog');if(!cat)return;
  let box=$('conjHist');
  const L=(data.ritualHistory||[]).slice(0,5);
  if(!L.length){box?.remove();return}
  if(!box){box=document.createElement('details');box.id='conjHist';box.className='conj-hist';cat.before(box)}
  box.innerHTML=`<summary>Últimas conjurações</summary><ul>${L.map((e,i)=>`<li><span><b>${esc(e.name)}</b> <span class="sub">${esc(e.element||'')} · ${Number(e.cost)||0} ES${e.targets?.length?' · '+esc(e.targets.join(', ')):''} · ${esc(e.date||'')}</span></span>${i===0&&e.refund?'<button type="button" class="btn small" data-conj-undo="0">Desfazer</button>':''}</li>`).join('')}</ul>`;
  box.querySelector('[data-conj-undo]')?.addEventListener('click',()=>refundCast(data.ritualHistory[0]));
}
T3.conj={cycleText,undo:()=>refundCast(data.ritualHistory?.[0]),card:showCard,close:closeCard};

/* ===================== chips e favoritos dos rituais ===================== */
const FIL={fav:false,pay:false};
function paintChips(){
  const cat=$('ritualCatalog'),sel=$('ritualElement');if(!cat||!sel)return;
  let bar=$('ritChips');
  if(!bar){bar=document.createElement('div');bar.id='ritChips';bar.className='fv-chips';bar.setAttribute('role','group');bar.setAttribute('aria-label','Filtros rápidos de rituais');cat.before(bar)}
  const els=[...CY33.els,...CY33.subs].map(e=>e.n);
  const chip=(k,l,on)=>`<button type="button" class="fv-chip" data-rc="${esc(k)}" aria-pressed="${on}">${esc(l)}</button>`;
  bar.innerHTML=chip('fav','★ Favoritos',FIL.fav)+chip('pay','Posso pagar',FIL.pay)+els.map(n=>chip('el:'+n,n,sel.value===n)).join('');
  bar.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.rc;
    if(k==='fav')FIL.fav=!FIL.fav;else if(k==='pay')FIL.pay=!FIL.pay;else{const n=k.slice(3);sel.value=sel.value===n?'':n}
    renderRituals();
    $('ritChips')?.querySelector(`[data-rc="${CSS.escape(k)}"]`)?.focus({preventScroll:true});
  });
}
const _rr=renderRituals;
renderRituals=function(){
  _rr.apply(this,arguments);
  try{
    paintChips();
    const favs=data.favRituals||[],cat=$('ritualCatalog');let shown=0;
    cat.querySelectorAll('.ritual-card').forEach(c=>{
      const id=c.querySelector('[data-learn]')?.dataset.learn;if(!id)return;
      const on=favs.includes(id),b=document.createElement('button');
      b.type='button';b.className='fv-star';b.setAttribute('aria-pressed',on);b.textContent=on?'★':'☆';
      b.setAttribute('aria-label',(on?'Tirar dos favoritos: ':'Favoritar: ')+(RITUALS.find(r=>r.id===id)?.name||id));
      b.onclick=()=>{data.favRituals=on?favs.filter(x=>x!==id):[...favs,id];save();renderRituals()};
      c.querySelector('h4')?.after(b);
      const hide=(FIL.fav&&!on)||(FIL.pay&&!((data.knownRituals||[]).includes(id)&&data.essence>=5));
      c.hidden=hide;if(!hide)shown++;
    });
    let none=$('ritNone');
    if(!shown&&cat.querySelector('.ritual-card')){if(!none){none=document.createElement('p');none.id='ritNone';none.className='sub';cat.before(none)}none.textContent='Nenhum ritual passa nestes filtros.'}else none?.remove();
    paintHistory();
  }catch(e){console.warn('[ficha] rituais',e)}
};

/* ===================== ações favoritas ===================== */
const favs=()=>Array.isArray(data.macros)?data.macros:[];
const weapons=()=>E.quickWeapons(data).concat(E.packWeapons(data));
function resolve(m){
  if(m.t==='skill')return BASE_SKILLS.includes(m.id)||data.skills?.[m.id]!=null?{label:m.id,icon:'🎲'}:null;
  if(m.t==='ritual'){const r=RITUALS.find(x=>x.id===m.id);return r&&(data.knownRituals||[]).includes(m.id)?{label:r.name,icon:'✦'}:null}
  const it=weapons().find(i=>i.id===m.id);return it?{label:it.name,icon:'⚔'}:null;
}
function runMacro(m){
  if(m.t==='skill')return rollSkill(m.id);
  if(m.t==='ritual')return castRitual(m.id);
  const it=weapons().find(i=>i.id===m.id);if(!it)return toast('Essa arma não está mais com você.');
  const ch=charById(activeCharacterId);
  if(inFight()&&ch&&TURN.actor===activeCharacterId){startAttack(ch);setTimeout(()=>document.querySelector(`#modalBody [data-w="${CSS.escape(it.id)}"]`)?.click(),40);return}
  rollSkill(it.w.skill,undefined,{label:`${it.name} (ataque)`});
}
function paintFavs(){
  const head=$('sheetHead60');if(!head)return;
  let bar=$('favBar');
  if(!bar){bar=document.createElement('div');bar.id='favBar';bar.className='fv-bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Ações favoritas');head.after(bar)}
  const list=favs().map((m,i)=>({m,i,v:resolve(m)})).filter(x=>x.v);
  const sig=JSON.stringify([head.hidden,list.map(x=>[x.m.t,x.m.id,x.v.label])]);
  bar.hidden=head.hidden;bar.dataset.n=list.length;
  if(bar.dataset.sig===sig)return;bar.dataset.sig=sig;
  bar.innerHTML=list.map(x=>`<button type="button" class="fv-act" data-fv="${x.i}">${esc(x.v.label)}</button>`).join('')+`<button type="button" class="fv-act fv-edit" data-fv="edit">${list.length?'Editar':'Escolher ações favoritas'}</button>`;
  bar.querySelectorAll('[data-fv]').forEach(b=>b.onclick=()=>b.dataset.fv==='edit'?editFavs():runMacro(favs()[+b.dataset.fv]));
}
function editFavs(){
  const has=(t,id)=>favs().some(m=>m.t===t&&m.id===id);
  const group=(title,items,t)=>items.length?`<fieldset class="fv-set"><legend>${title}</legend>${items.map(([id,l])=>`<label class="t3-check"><input type="checkbox" data-fvk="${t}" value="${esc(id)}" ${has(t,id)?'checked':''}> ${esc(l)}</label>`).join('')}</fieldset>`:'';
  openModal('AÇÕES FAVORITAS',data.name||'Ficha',`<p class="sub">Escolha até 8. Elas ficam no topo da ficha.</p>`+group('Armas',weapons().map(i=>[i.id,i.name]),'atk')+group('Rituais',RITUALS.filter(r=>(data.knownRituals||[]).includes(r.id)).map(r=>[r.id,r.name]),'ritual')+group('Perícias',BASE_SKILLS.map(s=>[s,s]),'skill'),'Salvar',()=>{
    const sel=$$('#modalBody [data-fvk]:checked').map(c=>({t:c.dataset.fvk,id:c.value}));
    if(sel.length>8){toast('Escolha no máximo 8 ações.');return}
    data.macros=sel;closeModal();save();paintFavs();
  });
}
T3.favoritos={edit:editFavs,run:i=>runMacro(favs()[i]),faz:runMacro,lista:()=>favs().filter(resolve),paint:paintFavs};

/* ===================== inventário: busca, filtro, equipar e carregador ===================== */
const INV={q:'',kind:''};
function filterInv(){
  const q=normTxt(INV.q),items=E.ensureInv(data).items;
  $$('#invBody .t3-zones .t3-item').forEach(line=>{
    const id=line.querySelector('[data-move]')?.dataset.move,it=items.find(i=>i.id===id);if(!it)return;
    line.hidden=!!((INV.kind&&it.kind!==INV.kind)||(q&&!normTxt(it.name+' '+(it.note||'')+' '+(it.w?.skill||'')).includes(q)));
  });
  $$('#invBody .t3-zone').forEach(z=>{z.hidden=!!(INV.q||INV.kind)&&![...z.querySelectorAll('.t3-item')].some(l=>!l.hidden)});
}
async function magAsk(it){
  const v=await T3.dlg.prompt(`Quantas balas cabem no carregador de ${it.name}? (0 desliga o contador)`,it.mag?.cap?String(it.mag.cap):'',{ok:'Salvar'});
  if(v===null||v===undefined)return;
  const n=Math.max(0,Math.min(200,Math.floor(Number(v)||0)));
  if(!n)delete it.mag;else it.mag={cap:n,cur:Math.min(n,loose()||n)};
  save();
}
const loose=()=>E.ensureInv(data).items.filter(i=>/muni[çc][ãa]o/i.test(i.name)&&i.loc!=='chao').reduce((a,i)=>a+(Number(i.qty)||0),0);
function reload(it){
  if(!it.mag)return;
  const have=loose();
  if(!have){toast('Sem munição solta para recarregar.');return}
  it.mag.cur=Math.min(it.mag.cap,have);save();toast(`${it.name} recarregada: ${it.mag.cur}/${it.mag.cap}.`);
}
function decorateInv(){
  const zones=document.querySelector('#invBody .t3-zones');if(!zones)return;
  const inv=E.ensureInv(data);
  const bar=document.createElement('div');bar.className='fv-filter';
  bar.innerHTML=`<label class="fv-f"><span class="sr-only">Buscar no inventário</span><input type="search" class="search" id="invQ" placeholder="Buscar item..." value="${esc(INV.q)}"></label><label class="fv-f"><span class="sr-only">Categoria</span><select id="invKind"><option value="">Tudo</option><option value="weapon">Armas</option><option value="prot">Proteções</option><option value="gear">Equipamentos</option></select></label>`;
  zones.before(bar);
  bar.querySelector('#invKind').value=INV.kind;
  bar.querySelector('#invQ').oninput=e=>{INV.q=e.target.value;filterInv()};
  bar.querySelector('#invKind').onchange=e=>{INV.kind=e.target.value;filterInv()};
  zones.querySelectorAll('.t3-item').forEach(line=>{
    const sel=line.querySelector('[data-move]'),it=sel&&inv.items.find(i=>i.id===sel.dataset.move);if(!it||it.loc==='chao')return;
    const add=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn small '+cls;b.textContent=label;b.onclick=fn;sel.before(b);return b};
    if(it.kind==='weapon'||it.kind==='prot'){
      const slot=it.kind==='weapon'?'maos':'vestido',on=it.loc===slot;
      add(on?'Guardar':'Equipar',on?'fv-off':'primary fv-on',()=>moveItem(it.id,on?(inv.mochila?'mochila':it.kind==='weapon'?'cintura':'maos'):slot));
    }
    if(it.kind==='weapon'&&it.useAmmo){
      const box=document.createElement('div');box.className='fv-mag';
      if(it.mag){
        box.innerHTML=`<span class="${it.mag.cur?'':'fv-empty'}">Carregador <b>${it.mag.cur}/${it.mag.cap}</b>${it.mag.cur?'':' · vazio'}</span><span class="fv-pips" aria-hidden="true">${it.mag.cap<=30?Array.from({length:it.mag.cap},(_,i)=>`<i class="${i<it.mag.cur?'on':''}"></i>`).join(''):''}</span><button type="button" class="btn small" data-mg="reload">Recarregar</button><button type="button" class="btn small" data-mg="cap" aria-label="Mudar a capacidade do carregador de ${esc(it.name)}">⚙</button>`;
      }else box.innerHTML='<button type="button" class="btn small" data-mg="cap">＋ Contar carregador</button>';
      box.querySelector('[data-mg="cap"]').onclick=()=>magAsk(it);
      box.querySelector('[data-mg="reload"]')?.addEventListener('click',()=>reload(it));
      line.append(box);
    }
  });
  filterInv();
}
const _ri=renderInventory;
renderInventory=function(){_ri.apply(this,arguments);try{decorateInv()}catch(e){console.warn('[ficha] inventário',e)}};

/* ===================== dossiê para imprimir / PDF ===================== */
function dossieHtml(){
  const d=data,max=E.maxStats(d),df=E.defenseInfo(d),inv=E.ensureInv(d);
  const row=(a,b)=>`<tr><th>${esc(a)}</th><td>${b}</td></tr>`;
  const sec=(t,body)=>body?`<section><h2>${esc(t)}</h2>${body}</section>`:'';
  const known=RITUALS.filter(r=>(d.knownRituals||[]).includes(r.id));
  const abil=(d.activeTalents||[]).map(id=>{try{return findAbility(id)}catch(e){return null}}).filter(Boolean);
  const skills=BASE_SKILLS.map(s=>{try{const c=skillCalc3({data:d,vocations,tracks},s);return c.base>0?`<li><b>${esc(s)}</b> ${c.n}d20 ${sign(c.bonus)}</li>`:''}catch(e){return''}}).join('');
  const items=Object.keys(LOCS).map(l=>{const its=inv.items.filter(i=>i.loc===l);return its.length?`<tr><th>${esc(LOCS[l])}</th><td>${its.map(i=>`${esc(i.name)}${Number(i.qty)>1?' ×'+Number(i.qty):''}${i.mag?` (${i.mag.cur}/${i.mag.cap})`:''}`).join('; ')}</td></tr>`:''}).join('');
  const cond=(d.statuses||[]).map(s=>esc(STATUS_BY_ID[s.id]?.name||s.id)).join(', ');
  return`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Dossiê · ${esc(d.name||'Personagem')}</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11pt/1.4 Georgia,"Times New Roman",serif;color:#111;background:#fff;margin:0}
h1{font-size:22pt;margin:0}h2{font-size:12.5pt;margin:12pt 0 4pt;border-bottom:1.5pt solid #111;text-transform:uppercase;letter-spacing:.06em;break-after:avoid}
.sub{color:#444;margin:2pt 0 0}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:2.5pt 6pt;border-bottom:.5pt solid #bbb}th{width:34%;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5pt;margin-top:8pt}.box{border:1pt solid #111;padding:4pt;text-align:center;break-inside:avoid}.box b{display:block;font-size:15pt}.box span{font-size:8.5pt;text-transform:uppercase}
ul{margin:0;padding-left:14pt}.cols{columns:2;column-gap:18pt}li{break-inside:avoid}article{break-inside:avoid;margin-bottom:6pt}article p{margin:1pt 0}
</style></head><body>
<header><h1>${esc(d.name||'Personagem sem nome')}</h1><p class="sub">Dossiê de investigação · ${esc(camp3()?.name||'Tulpa RPG')} · ${new Date().toLocaleDateString('pt-BR')}</p></header>
<section><table>${row('Estágio',esc(d.stage||1))}${row('Vocação',esc(d.vocation||'—'))}${row('Elemento Base',esc(d.baseElement||'—'))}${row('Trilha em Teosofia',esc(d.track||'—'))}${row('Arquétipo',esc(d.archetype||'—'))}${row('Graus de Colapso',esc(Number(d.collapseCount)||0))}${row('Condições',cond||'nenhuma')}</table>
<div class="grid">${[['Vital',`${Number(d.vital)||0}/${max.vt}`],['Essência',`${Number(d.essence)||0}/${max.es}`],['Lucidez',`${Number(d.lucidity)||0}/${max.luc}`],['Defesa (DF)',esc(df.DF)]].map(([l,v])=>`<div class="box"><span>${l}</span><b>${v}</b></div>`).join('')}</div></section>
${sec('Atributos',`<div class="grid">${Object.entries(d.attributes||{}).map(([k,v])=>`<div class="box"><span>${esc(k)}</span><b>${Number(v)||0}</b></div>`).join('')}</div>`)}
${sec('Perícias treinadas',skills?`<ul class="cols">${skills}</ul>`:'')}
${sec('Habilidades ativas',abil.length?abil.map(a=>`<article><b>${esc(a.name)}</b><p>${esc(a.desc||'')}</p></article>`).join(''):'')}
${sec('Inventário',items?`<table>${items}</table>`:'<p>Nada registrado.</p>')}
${sec('Rituais',known.length?known.map(r=>`<article><b>${esc(r.name)}</b> · ${esc(r.element||'')}${r.exec?' · '+esc(r.exec):''}<p>${esc((r.levels||[r.desc])[0]||'')}</p>${r.levels?`<p><i>Avançada:</i> ${esc(r.levels[1])}</p><p><i>Próspera:</i> ${esc(r.levels[2])}</p>`:''}</article>`).join(''):'')}
</body></html>`;
}
function printDossie(){
  document.getElementById('dossieFrame')?.remove();
  const fr=document.createElement('iframe');fr.id='dossieFrame';fr.title='Dossiê para impressão';fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.append(fr);
  const doc=fr.contentDocument;doc.open();doc.write(dossieHtml());doc.close();
  setTimeout(()=>{try{fr.contentWindow.focus();fr.contentWindow.onafterprint=()=>setTimeout(()=>fr.remove(),400);fr.contentWindow.print()}catch(e){toast('Não foi possível abrir a impressão neste navegador.')}},150);
}
T3.dossie={html:dossieHtml,print:printDossie};

/* ===================== ligação com a ficha ===================== */
function decorateHead(){
  const chips=document.querySelector('#sheetHead60 .sh-chips');
  if(chips&&!document.getElementById('dossieBtn')){
    const b=document.createElement('button');b.type='button';b.id='dossieBtn';b.className='sh-chip';b.innerHTML='<svg class="u-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/></svg>';b.title='Imprimir ou salvar a ficha em PDF';b.setAttribute('aria-label',b.title);b.onclick=printDossie;chips.append(b);
  }
  paintFavs();
}
const _r=render;
render=function(){const out=_r.apply(this,arguments);try{decorateHead()}catch(e){console.warn('[ficha] topo',e)}return out};
const _sv=save;
save=function(){const out=_sv.apply(this,arguments);try{paintFavs()}catch(e){}return out};
let seen=null;
const watchHead=()=>{
  const h=$('sheetHead60');if(!h){setTimeout(watchHead,500);return}
  if(seen)return;seen=new MutationObserver(()=>{try{decorateHead()}catch(e){}});seen.observe(h,{attributes:true,attributeFilter:['hidden']});decorateHead();
};
setTimeout(watchHead,300);
})();
