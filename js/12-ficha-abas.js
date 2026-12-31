/* Defesa Base (fixa) e Defesa (DF) sempre lado a lado, com a conta. Usado na ficha, no combate e na Mesa. */
function defHtml12(di,{conta=true}={}){
  return`<div class="def-duo"><span class="def-num def-base"><span class="def-k">Defesa Base:</span> <b>${di.DB}</b> <small>fixa</small></span><span class="def-num def-df"><span class="def-k">Defesa:</span> <b>${di.DF}</b></span></div>${conta?`<p class="def-conta sub">Defesa = ${esc(E.defenseFormula(di))}</p>`:''}`;
}
/* versão curta para cartões e HUDs: duas etiquetas, a conta fica no texto de apoio */
function defChips12(di){
  const t=esc(`Defesa Base ${di.DB} (fixa). Defesa = ${E.defenseFormula(di)}`);
  return`<span class="pill def-chip def-chip-base" title="${t}">Base ${di.DB}</span><span class="pill def-chip" title="${t}" aria-label="${t}">Defesa ${di.DF}</span>`;
}
/* ===== TULPA · ETAPA 3 — abas da ficha ===== */
const TABS=[['combat','Combate'],['states','Estados'],['mind','Mente'],['rest','Descanso'],['inventory','Inventário']];
function ensureTabs(){
  if($('tab-inventory'))return;
  const main=$q('.main'),side=$q('.side'),before=$q('[data-tab="records"]');
  TABS.forEach(([id,label])=>{
    const sec=document.createElement('section');sec.className='tab';sec.id='tab-'+id;main.insertBefore(sec,$('tab-records'));
    const b=document.createElement('button');b.className='navbtn';b.dataset.tab=id;b.textContent=label;side.insertBefore(b,before);
    b.onclick=()=>{$$('.navbtn').forEach(x=>x.classList.toggle('active',x===b));$$('.tab').forEach(x=>x.classList.toggle('active',x.id==='tab-'+id))};
  });
  
  sec('inventory','<div id="invBody"></div><div class="panel"><div class="panel-head"><h2>Adicionar item</h2><select id="addKind" class="search" aria-label="Tipo de item"><option value="weapon">Armas (manual)</option><option value="prot">Proteções (manual)</option><option value="gear">Equipamentos / bolso</option><option value="mine">Meus itens e da campanha</option><option value="custom">Criar item novo</option></select></div><input class="search" id="addSearch" placeholder="Buscar item" aria-label="Buscar item para adicionar"><div id="addList" class="skill-grid t3-scroll"></div></div>');
  sec('states','<div id="stActive"></div><div class="panel"><div class="panel-head"><h2>Aplicar estado</h2><span class="pill" id="stCount"></span></div><p class="sub">O efeito entra sozinho nas rolagens, na Defesa e no combate até você tirar. Veneno, sangramento, fogo e afogamento descontam no início do seu turno.</p><div class="fi-busca"><input class="search" id="stSearch" placeholder="Buscar estado" aria-label="Buscar estado"><select id="stGroup" class="search" aria-label="Grupo de estados"><option value="">Todos</option><option value="manual">Tabela de Estado</option><option value="sistema">Sistema</option></select></div><div id="stList" class="t3-list"></div></div>');
  sec('mind','<div id="mindBody"></div>');
  sec('combat','<div id="combatTabBody"></div>');
  sec('rest','<div id="restBody"></div>');
  $('addKind').onchange=renderAddList;$('addSearch').oninput=renderAddList;$('stSearch').oninput=renderStatesList;$('stGroup').onchange=renderStatesList;
  function sec(id,html){$('tab-'+id).innerHTML=html}
  NAV.mo&&$$('.tab').forEach(t=>NAV.mo.observe(t,{attributes:true,attributeFilter:['class']}));
}
T3.renderSheetTabs=function(){
  ensureTabs();T3.loadItemRows?.();
  try{renderInventory();renderAddList();renderStatesTab();renderMind();renderCombatTab();renderRest();T3.renderOverviewExtra()}catch(e){console.error('[T3] render abas',e)}
};

/* ---------- visão geral ---------- */
T3.renderOverviewExtra=function(){
  const box=$('overviewExtra');if(!box)return;
  const m=E.computeMods(data),di=E.defenseInfo(data),ci=E.cargaInfo(data,E.hasEffect(data,'Força do Cotidiano'));
  const eff=(data.activeEffects||[]).map(e=>`<span class="tag t3-chip-good">${esc(e.name)}</span>`).join('');
  const av=$('ovAviso'),ah=data.collapsePending?`<div class="notice t3-alert">Lucidez em 0. O <b>Protocolo de Colapso</b> ainda não foi resolvido. <button class="btn primary small" id="ovCollapse">Rolar agora</button></div>`:'';
  if(av&&av.innerHTML!==ah)av.innerHTML=ah;
  box.innerHTML=`<div class="panel"><div class="panel-head"><h2>Contas em vigor</h2></div>${defHtml12(di)}<p class="sub">Carga ${ci.carga} de ${ci.limit}, ${esc(ci.label.toLowerCase())}.${m.sources.length?` Modificadores: ${m.sources.map(esc).join(' · ')}.`:''}${data.extase?.on?` Êxtase: ${esc(EXTASE_BY_ID[data.extase.bonus]?.name||'escolha um bônus em Mente')}.`:''}</p>${eff?`<div class="inline">${eff}</div>`:''}</div>`;
  $('ovCollapse')&&($('ovCollapse').onclick=()=>T3.collapseModal());
};

/* ---------- inventário ---------- */
const LOCS={maos:'Mãos',cintura:'Cintura / Coldre (saque rápido)',bandoleira:'Bandoleira (saque rápido)',bolso:'Bolsos',mochila:'Mochila / Maleta',vestido:'Vestido (no corpo)',chao:'Largado / fora do corpo'};
/* bônus de FOR/DES no dano, calculado pelo motor */
function wDmgTag(w,peso){const b=E.damageBonus(data,{...w,peso:w.peso||peso});return b.bonus?`<span class="tag t3-chip-good" title="Bônus de ${b.attr} no dano">dano ${sign(b.bonus)} ${b.attr.slice(0,3).toUpperCase()}</span>`:''}
function itemLine(it){
  let info='';
  if(it.kind==='weapon'){const w=it.w||{};info=`<span class="tag">${esc(w.skill||'—')}</span><span class="tag">${esc(w.dado)}</span>${wDmgTag(w,it.peso)}<span class="tag">crít. ${w.critMin>=20?'20':w.critMin+'-20'}</span>${w.area?'<span class="tag">área</span>':''}${(w.effects||[]).map(e=>`<span class="tag t3-chip-bad">${STATUS_BY_ID[e.status]?.name||e.status} (${e.when==='crit'?'crítico':'acerto'})</span>`).join('')}${w.note?`<span class="sub">${esc(w.note)}</span>`:''}`}
  if(it.kind==='weapon'){
    const favTrack=['Arsenal Mental','Lâmina Psíquica'].includes(data.track);
    if(favTrack)info+=`<button class="btn small ${data.favWeaponId===it.id?'primary':''}" data-fav="${it.id}" title="Devastador Mental / Espada do Pensamento: no Estágio 10 a Arma Favorita ganha +1 dado de dano e +2 na margem de ameaça">${data.favWeaponId===it.id?'★ Favorita':'☆ Marcar favorita'}${data.favWeaponId===it.id&&(Number(data.stage)||1)<10?' (ativa no Estágio 10)':''}</button>`;
    if(it.w?.cat==='Distância'&&it.w?.skill==='Armas de Disparo')info+=`<label class="t3-check" title="Cada ataque gasta 1 Munição solta do inventário"><input type="checkbox" data-ammo="${it.id}" ${it.useAmmo?'checked':''}> controlar munição</label>`;
  }
  if(it.kind==='prot')info=`<span class="tag">Defesa +${it.p.def}</span><span class="tag">${esc(SLOT_LABEL[it.p.slot])}</span>${it.loc==='vestido'&&it.p.def>0?(E.autoProficient(data)?'<span class="tag t3-chip-good">proficiente (arquétipo/vocação)</span>':`<label class="t3-check" title="Sem proficiência, a retaliação só acontece se a Esquiva/Reflexo superar a sua DF"><input type="checkbox" data-prof="${it.id}" ${it.prof?'checked':''}> tenho proficiência</label>`):''}`;
  const locs=it.kind==='prot'?['vestido','mochila','maos','chao']:it.kind==='weapon'?['maos','cintura','bandoleira','bolso','mochila','chao']:['maos','cintura','bolso','mochila','chao'];
  const qty=it.peso==='Bolso'||it.kind==='gear'?`<span class="inline"><button class="btn small" data-qty="${it.id}|-1" aria-label="Tirar um de ${esc(it.name)}">−</button><b>${it.qty||1}</b><button class="btn small" data-qty="${it.id}|1" aria-label="Somar um em ${esc(it.name)}">+</button></span>`:'';
  /* o trecho <div class="inline" style="margin-top:4px"> é a marca que o js/49 procura para pôr Aprimorar e Usar */
  const pq=it.peso==='Bolso'?'bolso, não pesa':`${String(it.peso||'').toLowerCase()}, ${E.itemCarga(it)} de carga`;
  return `<div class="t3-item"><div class="grow"><b>${esc(it.name)}</b> <span class="it-peso">${esc(pq)}</span><div class="inline" style="margin-top:4px">${info}</div>${it.note&&it.note!=='personalizada'?`<div class="sub">${esc(it.note)}</div>`:''}</div><div class="it-ac">${qty}${camp3()&&chars3().length>1?`<button class="btn small" data-give="${it.id}" title="Entregar a outro personagem">Dar</button>`:''}<select data-move="${it.id}" class="search" aria-label="Onde está ${esc(it.name)}">${locs.map(l=>`<option value="${l}" ${it.loc===l?'selected':''}>${LOCS[l]}</option>`).join('')}</select><button class="btn danger small" data-del-item="${it.id}" aria-label="Excluir ${esc(it.name)}">Excluir</button></div></div>`;
}
function renderInventory(){
  const inv=E.ensureInv(data),ci=E.cargaInfo(data,E.hasEffect(data,'Força do Cotidiano')),di=E.defenseInfo(data);
  const pen=['Sem penalidades.','<b>Pesado:</b> −1 dado em Acrobacia, Atletismo, Escalada, Esquiva, Furtividade, Natação e Reflexo; −2 na Defesa.','<b>Sobrecarregado:</b> não corre nem salta; Exausto; −2 dados em Esquiva e Reflexo; −5 na Defesa.','<b>Imobilizado:</b> não avança, não ataca nem esquiva.'][ci.level];
  const zones=Object.keys(LOCS).map(l=>{const its=inv.items.filter(i=>i.loc===l);return its.length||['maos','cintura','vestido'].includes(l)?`<div class="t3-zone"><h4>${LOCS[l]}${l==='maos'?` <span class="sub">(${E.handsUsed(data)}/2 mãos)</span>`:''}</h4>${its.map(itemLine).join('')||'<div class="sub">Vazio.</div>'}</div>`:''}).join('');
  $('invBody').innerHTML=`<div class="fi-lado"><div class="panel"><div class="panel-head"><h2>Com você</h2><span class="u-mut">${inv.items.length} ${inv.items.length===1?'item':'itens'}</span></div><div class="t3-zones">${zones}</div></div><div><div class="panel"><div class="panel-head"><h2>Carga</h2><span class="u-mut">${ci.label}</span></div><p class="fi-num"><b>${ci.carga}</b> de ${ci.limit}</p><i class="u-medidor${ci.limit<=40?' cs':''}" style="--v:${Math.min(ci.carga,ci.limit)};--n:${Math.max(1,ci.limit)}" aria-hidden="true"></i><p class="sub">${E.regra('cargaBase')} + Força${E.regra('cargaPorFor')===1?'':' × '+E.regra('cargaPorFor')}${inv.mochila?' + '+E.regra('cargaMochila')+' da mochila':''}. ${pen}</p><label class="t3-check"><input type="checkbox" id="invMochila" ${inv.mochila?'checked':''}> Mochila ou maleta, +${E.regra('cargaMochila')} de carga</label><label class="t3-check"><input type="checkbox" id="invBand" ${inv.bandoleira?'checked':''}> Bandoleira, leva 1 arma Pesada</label><button class="btn small" id="invDump" ${inv.mochila?'':'disabled'}>Largar a mochila inteira</button><details class="fi-det"><summary>Onde cabe cada coisa</summary><p class="sub">2 mãos. Cintura e coldre: até 2 itens Leves ou Médios. Bolsos: até 2 Leves. Itens minúsculos não pesam (a cada 5, 1 de carga). Sacar da cintura ou bandoleira é ação livre, 1 vez por turno; da mochila, 1 Ação Padrão.</p></details></div><div class="panel"><div class="panel-head"><h2>Defesa</h2></div>${defHtml12(di)}<p class="sub">Contam as proteções vestidas (a melhor de cada encaixe), a Destreza e os estados. A Base não muda nunca.${di.dexWhy==='protecao-pesada'?' Proteção Pesada vestida: a Destreza não soma.':di.dexWhy==='sobrecarga'?' Excesso de carga: a Destreza não soma.':''}</p></div></div></div>`;
  $('invMochila').onchange=e=>{if(!e.target.checked&&inv.items.some(i=>i.loc==='mochila')){toast('Retire os itens da mochila antes.');e.target.checked=true;return}inv.mochila=e.target.checked;save()};
  $('invBand').onchange=e=>{if(!e.target.checked&&inv.items.some(i=>i.loc==='bandoleira')){toast('Retire a arma da bandoleira antes.');e.target.checked=true;return}inv.bandoleira=e.target.checked;save()};
  $('invDump').onclick=async()=>{if(!await T3.dlg.confirm('Descartar TODO o conteúdo da mochila?',{ok:'Descartar',perigo:true}))return;inv.items.forEach(i=>{if(i.loc==='mochila')i.loc='chao'});inv.mochila=false;save();toast('Mochila descartada.')};
  $$('[data-move]').forEach(s=>s.onchange=()=>moveItem(s.dataset.move,s.value));
  $$('[data-give]').forEach(b=>b.onclick=()=>giveItem(b.dataset.give));
  $$('[data-fav]').forEach(b=>b.onclick=()=>{data.favWeaponId=data.favWeaponId===b.dataset.fav?'':b.dataset.fav;save();toast(data.favWeaponId?'Arma Favorita marcada.':'Arma Favorita desmarcada.')});
  $$('[data-ammo]').forEach(c=>c.onchange=()=>{const it=inv.items.find(i=>i.id===c.dataset.ammo);if(it){it.useAmmo=c.checked;save()}});
  $$('[data-prof]').forEach(c=>c.onchange=()=>{const it=inv.items.find(i=>i.id===c.dataset.prof);if(it){it.prof=c.checked;save()}});
  $$('[data-del-item]').forEach(b=>b.onclick=()=>{inv.items=inv.items.filter(i=>i.id!==b.dataset.delItem);save()});
  $$('[data-qty]').forEach(b=>b.onclick=()=>{const [id,dl]=b.dataset.qty.split('|'),it=inv.items.find(i=>i.id===id);if(!it)return;it.qty=Math.max(0,(Number(it.qty)||1)+Number(dl));if(!it.qty)inv.items=inv.items.filter(i=>i.id!==id);save()});
}
function moveItem(id,loc){
  const inv=E.ensureInv(data),it=inv.items.find(i=>i.id===id);if(!it)return;
  if(loc==='vestido'&&it.kind==='prot'){
    const occ=inv.items.find(x=>x.id!==id&&x.loc==='vestido'&&x.p?.slot===it.p.slot);
    if(occ){toast(`Já há ${occ.name} no espaço ${SLOT_LABEL[it.p.slot]}. Remova-o antes.`);renderInventory();return}
    if(it.p.slot==='escudo'&&E.handsUsed(data)+1>2){toast('Sem mão livre para o escudo.');renderInventory();return}
  }
  if(it.kind==='prot'&&loc==='maos'&&E.handsUsed(data)+1>2){toast('Suas mãos estão ocupadas.');renderInventory();return}
  const v=it.kind==='prot'&&['vestido','mochila','maos','chao'].includes(loc)?(loc==='mochila'?E.validPlacement(data,it,'mochila'):{ok:true}):E.validPlacement(data,it,loc);
  if(!v.ok){toast(v.msg);renderInventory();return}
  it.loc=loc;save();
}
T3.moveItem=moveItem;
const ITEM_KEY=()=>'tulpa_items_'+(uid3()||'local');
const localItems=()=>{try{return JSON.parse(localStorage.getItem(ITEM_KEY())||'[]')}catch(e){return[]}};
const saveLocalItems=a=>{try{localStorage.setItem(ITEM_KEY(),JSON.stringify(a))}catch(e){}};
T3.items={campaign:[],loadedFor:null};
const allCustomItems=()=>{const m=new Map();[...localItems(),...T3.items.campaign].forEach(i=>m.set(i.id,i));return[...m.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))};
T3.allCustomItems=allCustomItems;
const toInv=ci=>{const b={kind:ci.kind,name:ci.name,peso:ci.peso,note:ci.note||''};if(ci.kind==='weapon')b.w={...ci.w,effects:(ci.w.effects||[]).map(e=>({...e}))};if(ci.kind==='prot')b.p={...ci.p};if(ci.kind==='gear')b.qty=1;return b};
function saveCustomItem(ci,share=true){
  const a=localItems().filter(x=>x.id!==ci.id);a.push(ci);saveLocalItems(a);
  if(!T3.items.campaign.some(x=>x.id===ci.id))T3.items.campaign.push(ci);
  if(share)T3.shareItem?.('add',ci);
}
function deleteCustomItem(id){
  saveLocalItems(localItems().filter(x=>x.id!==id));T3.items.campaign=T3.items.campaign.filter(x=>x.id!==id);T3.shareItem?.('del',{id});renderAddList();
}
const KINDLBL={weapon:'Arma',prot:'Proteção',gear:'Equipamento'};
function renderAddList(){
  const k=$('addKind')?.value||'weapon',q=($('addSearch')?.value||'').toLowerCase(),box=$('addList');if(!box)return;
  $('addSearch').style.display=k==='custom'?'none':'';
  if(k==='custom'){
    box.className='t3-form';
    box.innerHTML=`<div class="field"><label>Tipo de item</label><select id="ciKind"><option value="weapon">Arma</option><option value="prot">Proteção (Defesa)</option><option value="gear">Equipamento / objeto</option></select></div><div class="field"><label>Nome</label><input id="ciName" placeholder="Ex.: Facão enferrujado"></div><div class="field"><label>Peso</label><select id="ciPeso"><option>Leve</option><option selected>Médio</option><option>Pesado</option><option value="Bolso">Bolso (minúsculo, 0 de carga)</option></select></div>
    <div class="field ci-w"><label>Categoria</label><select id="ciCat"><option>Corpo a corpo</option><option>Distância</option><option>Especial</option></select></div><div class="field ci-w"><label>Perícia de ataque</label><select id="ciSkill"><option>Armas Brancas</option><option>Armas de Disparo</option><option>Briga</option><option>Arremesso</option></select></div><div class="field ci-w"><label>Dano (ex.: 1d8, 2d6+1)</label><input id="ciDado" value="1d6"></div><div class="field ci-w"><label>Margem de crítico</label><select id="ciCrit"><option value="20">20</option><option value="19">19–20</option><option value="18">18–20</option></select></div><div class="field ci-w"><label>Estado causado</label><select id="ciStatus"><option value="">Nenhum</option>${STATUS_DEFS.filter(s=>s.group==='manual').map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</select></div><div class="field ci-w"><label>Quando aplica</label><select id="ciWhen"><option value="crit">No crítico</option><option value="hit">Em todo acerto</option></select></div><label class="t3-check ci-w"><input type="checkbox" id="ciArea"> Dano em área</label>
    <div class="field ci-p" style="display:none"><label>Defesa que concede</label><input id="ciDef" type="number" min="0" max="20" value="2"></div><div class="field ci-p" style="display:none"><label>Espaço no corpo</label><select id="ciSlot">${Object.entries(SLOT_LABEL).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></div>
    <div class="field" style="grid-column:1/-1"><label>Descrição / observações (opcional)</label><textarea id="ciNote" rows="2" placeholder="Efeito narrativo, origem, regras especiais..."></textarea></div>
    <label class="t3-check"><input type="checkbox" id="ciAdd" checked> Adicionar ao meu inventário agora</label><label class="t3-check"><input type="checkbox" id="ciShare" checked> Salvar na lista (aparece para todos da campanha)</label><button class="btn primary" id="ciCreate">Criar item</button>`;
    const sync=()=>{const kd=$('ciKind').value;$$('.ci-w',box).forEach(e=>e.style.display=kd==='weapon'?'':'none');$$('.ci-p',box).forEach(e=>e.style.display=kd==='prot'?'':'none')};
    $('ciKind').onchange=sync;sync();
    $('ciCreate').onclick=()=>{
      const name=$('ciName').value.trim();if(!name){toast('Dê um nome ao item.');return}
      const kind=$('ciKind').value,ci={id:rid(),kind,name,peso:$('ciPeso').value,note:$('ciNote').value.trim(),by:(data.name||'Jogador'),byId:uid3()};
      if(kind==='weapon'){const dado=$('ciDado').value.trim();if(!/^\d+d\d+([+-]\d+)?$/i.test(dado)){toast('Dano inválido. Use algo como 1d8 ou 2d6+1.');return}
        ci.w={name,cat:$('ciCat').value,peso:ci.peso,dado,critMin:+$('ciCrit').value,skill:$('ciSkill').value,area:$('ciArea').checked,effects:$('ciStatus').value?[{status:$('ciStatus').value,when:$('ciWhen').value}]:[],note:ci.note||'personalizada'}}
      if(kind==='prot')ci.p={def:Math.max(0,Number($('ciDef').value)||0),slot:$('ciSlot').value};
      saveCustomItem(ci,$('ciShare').checked);
      if($('ciAdd').checked)addItem(toInv(ci));else toast(name+' criado e salvo na lista.');
      $('ciName').value='';$('ciNote').value='';
    };
    return;
  }
  box.className='skill-grid t3-scroll';
  let list=[];
  if(k==='mine')list=allCustomItems().map(ci=>({n:ci.name,sub:`${KINDLBL[ci.kind]} · ${ci.peso}${ci.kind==='weapon'?' · '+ci.w.dado:''}${ci.kind==='prot'?' · Defesa '+ci.p.def:''} · por ${ci.by||'—'}`,mk:()=>toInv(ci),ci}));
  if(k==='weapon')list=WEAPONS.map(w=>({n:w.name,sub:`${w.cat} · ${w.peso} · ${w.dado} · crít ${w.critMin>=20?'20':w.critMin+'-20'}${w.note?' · '+w.note:''}`,mk:()=>({kind:'weapon',name:w.name,peso:w.peso,w:{...w,effects:w.effects.map(e=>({...e}))}})}));
  if(k==='prot')list=PROTECTIONS.map(p=>({n:p.name,sub:`${p.cat} · ${p.peso} · Defesa ${p.def} · ${SLOT_LABEL[p.slot]}`,mk:()=>({kind:'prot',name:p.name,peso:p.peso,p:{def:p.def,slot:p.slot}})}));
  if(k==='gear')list=GEAR.map(g=>({n:g.name,sub:g.peso==='Bolso'?'Bolso (0 de carga)':g.peso,mk:()=>({kind:'gear',name:g.name,peso:g.peso,qty:g.qty||1})}));
  list=list.filter(x=>x.n.toLowerCase().includes(q));
  box.innerHTML=list.map((x,i)=>`<div class="skill"><div class="skill-info"><div class="skill-name">${esc(x.n)}</div><div class="skill-attr">${esc(x.sub)}</div></div><div class="skill-right">${x.ci&&(x.ci.byId===uid3()||role3()==='master')?`<button class="btn small danger" data-delci="${i}" title="Apagar da lista">🗑</button>`:''}<button class="roll" data-add="${i}" aria-label="Adicionar ${esc(x.n)}">Adicionar</button></div></div>`).join('')||`<div class="empty">${k==='mine'?'Nenhum item criado ainda. Escolha “Criar item novo” ao lado.':'Nada encontrado.'}</div>`;
  $$('[data-add]',box).forEach(b=>b.onclick=()=>addItem(list[+b.dataset.add].mk()));
  $$('[data-delci]',box).forEach(b=>b.onclick=async()=>{if(await T3.dlg.confirm('Apagar este item da lista? (itens já no inventário não são afetados)',{ok:'Apagar',perigo:true}))deleteCustomItem(list[+b.dataset.delci].ci.id)});
}
function addItem(base){
  const inv=E.ensureInv(data);const it={id:rid(),qty:1,loc:'mochila',...base};
  const ok=E.autoPlace(data,it);
  if(!ok)toast('Sem espaço no corpo: '+it.name+' foi para "Largado". Mova-o quando liberar espaço.');
  save();toast(it.name+' adicionado ('+LOCS[it.loc]+').');
}
async function giveItem(id){
  const inv=E.ensureInv(data),it=inv.items.find(i=>i.id===id);if(!it)return;
  const p=await pickTargets({title:'Dar '+it.name,multi:false,exclude:[activeCharacterId],onlyScene:false,hint:'Quem recebe o item? Ele vai para a mochila ou espaço livre do outro personagem.'});
  if(!p||!p.ids.length)return;
  const copy=JSON.parse(JSON.stringify(it));delete copy.id;
  inv.items=inv.items.filter(i=>i.id!==id);save();
  await sendFx(p.ids,[{t:'item',item:copy}],`${data.name||'Alguém'} entregou ${it.name} para ${nm(charById(p.ids[0]))}`,charById(activeCharacterId));
}
/* ---------- estados ---------- */
function toggleStatus(id){
  const had=(data.statuses||[]).some(s=>s.id===id);
  data.statuses=had?data.statuses.filter(s=>s.id!==id):[...(data.statuses||[]),{id,at:Date.now()}];
  save();toast((STATUS_BY_ID[id]?.name||id)+(had?' removido.':' aplicado.'));
}
T3.toggleStatus=toggleStatus;
function renderStatesTab(){
  const act=(data.statuses||[]),eff=(data.activeEffects||[]),m=E.computeMods(data);
  const nada=!act.length&&!eff.length;
  $('stActive').innerHTML=`<div class="panel"><div class="panel-head"><h2>Em vigor agora</h2></div>${nada?'<p class="u-mut">Nenhum estado. Aplique um da lista abaixo quando a cena pedir.</p>':`<ul class="u-lista">${act.map(s=>{const d=STATUS_BY_ID[s.id];return`<li><span class="u-tx"><span class="u-estado" style="--t:var(--c-vital)">${esc(d?.name||s.id)}${s.id==='agonia'?', '+(s.turns??3)+' turnos':''}${s.turnsLeft?', '+s.turnsLeft+' turno(s)':''}</span><span class="fo-ef">${esc(d?.text||'')}</span></span>${s.id==='sonolento'?`<button type="button" class="u-btn" data-sono="1" title="Marcar uma falha em Concentração (3 falhas = adormece)">Falhou, ${Number(s.fails)||0} de 3</button>`:''}<button type="button" class="u-btn" data-rm-status="${s.id}" aria-label="Tirar ${esc(d?.name||s.id)}">Tirar</button></li>`}).join('')}${eff.map(e=>`<li><span class="u-tx"><span class="u-estado" style="--t:var(--c-essencia)">${esc(e.name)}</span><span class="fo-ef u-mut">Habilidade${e.type==='rounds'?', '+e.left+' rodada(s)':e.type==='scene'?', até o fim da cena':''}</span></span><button type="button" class="u-btn" data-rm-eff="${e.id}" aria-label="Encerrar ${esc(e.name)}">Encerrar</button></li>`).join('')}</ul>`}${m.sources.length?`<p class="sub">De onde vêm os modificadores: ${m.sources.map(esc).join(' · ')}</p>`:''}</div>`;
  $$('[data-rm-status]').forEach(b=>b.onclick=()=>toggleStatus(b.dataset.rmStatus));
  $$('[data-sono]').forEach(b=>b.onclick=()=>sonoFail(data));
  $$('[data-rm-eff]').forEach(b=>b.onclick=()=>{data.activeEffects=data.activeEffects.filter(e=>e.id!==b.dataset.rmEff);data.activeTalents=(data.activeTalents||[]).filter(id=>data.activeEffects.some(e=>e.source===id));save()});
  renderStatesList();
}
function renderStatesList(){
  const q=($('stSearch')?.value||'').toLowerCase(),g=$('stGroup')?.value||'',box=$('stList');if(!box)return;
  const list=STATUS_DEFS.filter(s=>(!g||s.group===g)&&(s.name+' '+s.text).toLowerCase().includes(q));
  $('stCount').textContent=list.length+' estados';
  box.innerHTML=list.map(s=>{const on=(data.statuses||[]).some(x=>x.id===s.id);return `<div class="t3-st ${on?'on':''}"><div class="grow"><b>${esc(s.name)}</b> ${s.dot?'<span class="it-peso">dano por turno</span>':''}<div>${esc(s.text)}</div><div class="sub">${esc(s.narr)}</div></div><button class="btn small" data-st="${s.id}" aria-label="${on?'Remover':'Aplicar'} ${esc(s.name)}">${on?'Remover':'Aplicar'}</button></div>`}).join('')||'<div class="empty">Nenhum estado.</div>';
  $$('[data-st]',box).forEach(b=>b.onclick=()=>toggleStatus(b.dataset.st));
}

/* ---------- Lucidez, Êxtase e Trauma ---------- */
T3.collapseModal=function(){
  T3.perseusReact?.('collapse');
  const max=dmax(data).luc,n=E.collapseNext(data),pl=Number(data.penaltyLevel)||0,ex=!!data.extase?.on;
  const auto=n>=3&&pl>=2&&!ex;
  const rule=n===1?'1d6: <b>4–6</b> = Êxtase · <b>1–3</b> = Penalidade Nível 1. Lucidez volta para Máx ÷ 2 ('+Math.floor(max/2)+').':n===2?'1d6: <b>4–6</b> mantém Êxtase / resiste · <b>1–3</b> aumenta a Penalidade em 1. Lucidez volta para Máx ÷ 3 ('+Math.floor(max/3)+').':auto?'Você está em Penalidade Nível 2 ou superior: o Terceiro Colapso vira <b>Trauma Permanente</b>. Lucidez fica em 0.':'Terceiro Colapso: 1d6 — <b>4–6</b> mantém o estado · <b>1–3</b> Trauma Permanente. Lucidez fica em 0.';
  openModal('PROTOCOLO DE COLAPSO',`Colapso #${Math.min(n,3)}`,`<div class="notice">Sua Lucidez chegou a 0.</div><p>${rule}</p>`,auto?'Prosseguir':'Rolar 1d6',()=>{
    const roll=auto?0:E.die(6);fx3('dice');
    if(!auto)T3.announceRoll?.(T3.charById?.(activeCharacterId)||{id:null,data},'Protocolo de Colapso',{dice:[roll],sides:6,total:roll,popup:false,eyebrow:'LUCIDEZ',note:roll>=4?'4–6':'1–3'});
    const st=E.collapseStep(data,roll,max);
    data.collapseCount=Math.min(3,st.n);data.penaltyLevel=st.penalty;data.lucidity=st.luc;data.collapsePending=false;
    const wasEx=!!data.extase?.on;data.extase={on:st.extase,bonus:st.extase?(data.extase?.bonus||''):'',escudoUsado:false};
    closeModal();save();
    openModal('RESULTADO DO COLAPSO',auto?'Trauma Permanente':`Dado: ${roll}`,`<div class="roll-result"><div class="bigresult">${auto?'—':roll}</div><div>${st.notes.map(esc).join('<br>')}</div><div class="sub" style="margin-top:6px">Lucidez agora: ${data.lucidity} / ${max}</div></div>`,'Continuar',()=>{
      closeModal();
      if(st.trauma)T3.traumaModal();
      else if(st.extase&&!wasEx||st.extase&&!data.extase.bonus)T3.extaseBonusModal();
    });
  });
};
T3.extaseBonusModal=function(){
  const opts=g=>EXTASE_DEFS.filter(x=>x.grp===g).map(x=>`<option value="${x.id}" ${data.extase?.bonus===x.id?'selected':''}>${x.name} — ${x.text}</option>`).join('');
  openModal('ÊXTASE','Escolha o bônus de Êxtase',`<p class="sub">Dura até o fim da cena ou até um novo Colapso.</p><div class="field"><label>Bônus</label><select id="exSel"><optgroup label="Combate">${opts('Combate')}</optgroup><optgroup label="Fora de combate">${opts('Fora de combate')}</optgroup></select></div>`,'Confirmar',()=>{data.extase={...(data.extase||{}),on:true,bonus:$('exSel').value,escudoUsado:false,sobrevidaUsada:false};T3.perseusReact?.('extase');closeModal();save();toast('Êxtase: '+EXTASE_BY_ID[data.extase.bonus].name)});
};
T3.extaseTest=function(loss){
  openModal('ÊXTASE',`Você perdeu ${loss} de Lucidez`,`<p>Em Êxtase, cada dano de Lucidez exige um teste: <b>1d6 · 4–6</b> mantém o Êxtase; <b>1–3</b> encerra o Êxtase e aumenta a Penalidade em 1.</p><div class="inline"><button class="btn danger" id="exGiveUp">Desistência</button><span class="sub">Perde o Êxtase, fica com Lucidez 0 sem recuperar pontos, sem Trauma, e incapacitado até o fim da cena.</span></div>`,'Rolar 1d6',()=>{
    const r=E.die(6);fx3('dice');closeModal();
    T3.announceRoll?.(T3.charById?.(activeCharacterId)||{id:null,data},'Teste de Êxtase',{dice:[r],sides:6,total:r,popup:false,eyebrow:'LUCIDEZ',note:r>=4?'Êxtase mantido':'Êxtase perdido'});
    if(r>=4){toast('Êxtase mantido (rolou '+r+').');return}
    data.extase={on:false,bonus:'',escudoUsado:false};data.penaltyLevel=(Number(data.penaltyLevel)||0)+1;save();
    openModal('ÊXTASE',`Falhou (${r})`,`<p>O Êxtase se desfez. Penalidade de Lucidez agora no <b>Nível ${data.penaltyLevel}</b>.</p>`,'Ok',closeModal);
  });
  $('exGiveUp').onclick=()=>{closeModal();data.extase={on:false,bonus:'',escudoUsado:false};data.lucidity=0;if(!data.statuses.some(s=>s.id==='desistente'))data.statuses.push({id:'desistente',at:Date.now()});save();toast('Desistência: incapacitado até o fim da cena.')};
};
T3.traumaModal=function(){
  const opt=g=>TRAUMA_DEFS.filter(x=>x.grp===g).map(x=>`<option value="${x.id}">${x.name} — ${x.text}</option>`).join('');
  openModal('TRAUMA PERMANENTE','Descreva o seu Trauma',`<p class="sub">O Trauma é fruto de sucessivos colapsos mentais: medos profundos, fissuras emocionais ou convicções distorcidas. Escolha a penalidade e escreva a cena narrada que descreve o impacto na vida do personagem. O texto fica salvo nas suas Anotações.</p><div class="field"><label>Tipo de Trauma</label><select id="trSel"><optgroup label="Combate">${opt('Combate')}</optgroup><optgroup label="Fora de combate">${opt('Fora de combate')}</optgroup></select></div><div class="field"><label>Descrição do Trauma</label><textarea id="trText" rows="5" placeholder="O que aconteceu? Como isso aparece na vida do personagem?"></textarea></div>`,'Registrar Trauma',()=>{
    const id=$('trSel').value,text=$('trText').value.trim();if(!text){toast('Descreva o seu Trauma antes de registrar.');return}
    const def=TRAUMA_BY_ID[id],stamp=new Date().toLocaleDateString('pt-BR');
    data.traumas=data.traumas||[];data.traumas.push({id,text,date:stamp});
    data.notes=(data.notes?data.notes+'\n\n':'')+`[TRAUMA — ${def.name} · ${stamp}] ${text}\nPenalidade: ${def.text}`;
    data.collapsePending=false;closeModal();save();toast('Trauma registrado e salvo em Anotações.');
  });
};
function renderMind(){
  const max=dmax(data).luc,ex=data.extase||{},n=Number(data.collapseCount)||0;
  const cur=EXTASE_BY_ID[ex.bonus];
  const pode=data.lucidity<=0&&data.collapsePending,mestre=role3()==='master';
  $('mindBody').innerHTML=`<div class="fi-lado"><div class="panel"><div class="panel-head"><h2>Lucidez</h2></div>${pode?'<div class="notice t3-alert">Lucidez em 0. Resolva o Protocolo de Colapso.</div>':''}<ul class="u-lista mn-l"><li><span class="u-tx"><b>Colapsos</b><span class="u-mut">${n?'Cada grau reduz a Lucidez máxima':'Nenhum até agora'}</span></span><i class="u-medidor cs" style="--v:${Math.min(3,n)};--n:3" aria-hidden="true"></i><span class="mn-v">${n} de 3</span></li><li><span class="u-tx"><b>Penalidade</b><span class="u-mut">${data.penaltyLevel?`−${data.penaltyLevel} dado(s) em Inteligência, Percepção, Presença, Carisma e Aparência`:'Nenhuma'}</span></span><span class="mn-v">nível ${data.penaltyLevel||0}</span></li><li><span class="u-tx"><b>Êxtase</b><span class="u-mut">${ex.on?esc(cur?cur.name+': '+cur.text:'Escolha um bônus'):'Inativo'}</span></span><span class="mn-v">${ex.on?'ativo':''}</span></li></ul><div class="u-ferr"><button type="button" class="btn primary" id="mdCollapse" ${pode?'':'hidden disabled'}>Rolar Protocolo de Colapso</button><button type="button" class="btn" id="mdBonus" ${ex.on?'':'hidden disabled'}>Trocar bônus de Êxtase</button><button type="button" class="btn" id="mdEndEx" ${ex.on?'':'hidden disabled'}>Encerrar Êxtase</button><button type="button" class="btn danger" id="mdGive" ${ex.on?'':'hidden disabled'}>Desistência</button></div><details class="fi-det"><summary>O que acontece em 0 de Lucidez</summary><p class="sub">Role 1d6: 4 a 6 dá Êxtase, 1 a 3 dá Penalidade 1, e a Lucidez volta para metade do máximo. No 2º Colapso volta para um terço. No 3º, com Penalidade 2 ou mais, vem o Trauma Permanente; senão, nova rolagem. Em Êxtase, cada dano de Lucidez pede 1d6: de 1 a 3, ele acaba.</p></details>${mestre?'<p class="u-via mn-gm"><span>Só você vê</span><button type="button" class="btn small" id="mdReset">Zerar Colapsos e Penalidade</button></p>':''}</div><div class="panel"><div class="panel-head"><h2>Traumas</h2><button type="button" class="btn small" id="mdAddTrauma">Registrar Trauma</button></div>${(data.traumas||[]).length?`<ul class="u-lista">${data.traumas.map((t,i)=>`<li><span class="u-tx"><b>${esc(TRAUMA_BY_ID[t.id]?.name||t.id)}</b><span>${esc(t.text)}</span><span class="fo-ef u-mut">${esc(TRAUMA_BY_ID[t.id]?.text||'')}${t.date?' · '+esc(t.date):''}</span></span>${mestre?`<button type="button" class="btn small" data-cure="${i}" title="Encerra o Trauma por um arco narrativo">Curar</button>`:''}</li>`).join('')}</ul>`:'<p class="u-mut">Nenhum trauma.</p>'}</div></div>`;
  $('mdCollapse').onclick=()=>T3.collapseModal();$('mdBonus').onclick=()=>T3.extaseBonusModal();
  $('mdEndEx').onclick=()=>{data.extase={on:false,bonus:'',escudoUsado:false};save()};
  $('mdGive').onclick=()=>T3.extaseTest(0);$('mdAddTrauma').onclick=()=>T3.traumaModal();
  $$('[data-cure]').forEach(b=>b.onclick=()=>{data.traumas.splice(+b.dataset.cure,1);save()});
  $('mdReset')&&($('mdReset').onclick=()=>{data.collapseCount=0;data.penaltyLevel=0;data.extase={on:false,bonus:''};data.collapsePending=false;save()});
}

/* ---------- aba Combate & Defesa ---------- */
function renderCombatTab(){
  const di=E.defenseInfo(data),m=E.computeMods(data),qw=E.quickWeapons(data);
  const flagsTxt=[['semAgir','Não pode agir'],['semMover','Não pode se mover'],['semAtacar','Não pode atacar'],['semDefender','Não pode se defender'],['semReacao','Sem reações'],['alvoAleatorio','Ataca alvos aleatórios'],['confuso','50% de errar a ação']].filter(([k])=>m.flags.has(k)).map(([,t])=>t);
  $('combatTabBody').innerHTML=`<div class="panel" id="cbArmas"><div class="panel-head"><h2>Armas prontas</h2></div>${flagsTxt.length?`<div class="notice t3-alert">${flagsTxt.join(' · ')}</div>`:''}${qw.length?`<ul class="u-lista">${qw.map((it,i)=>{const w=it.w,c=skillCalc3({data,vocations,tracks},w.skill),db=E.damageBonus(data,{...w,peso:w.peso||it.peso}).bonus;return `<li><span class="u-tx"><b>${esc(it.name)}</b><span class="u-mut">${esc(w.skill)}, ${c.n}d20 ${sign(c.bonus)}, dano ${esc(w.dado)}${db?' '+sign(db):''}, crítico em ${w.critMin>=20?'20':w.critMin+' a 20'}${(w.effects||[]).map(e=>`, ${esc(STATUS_BY_ID[e.status]?.name||e.status)} ${e.when==='crit'?'no crítico':'no acerto'}`).join('')}</span></span><button type="button" class="u-btn${i?'':' pri'}" data-atq="${esc(it.id)}" aria-label="Atacar com ${esc(it.name)}">Atacar</button></li>`}).join('')}</ul>`:`<div class="u-vazio"><span>Nenhuma arma nas mãos, na cintura ou na bandoleira. Sem arma, o ataque é no soco (1d2, Briga).</span><button type="button" class="u-btn" id="cbInv">Abrir o inventário</button></div>`}<h3>Rolar</h3><div class="u-ferr">${['Esquiva','Reflexo','Briga','Armas Brancas','Armas de Disparo'].map(k=>`<button type="button" class="u-btn" data-q="${k}">${k}</button>`).join('')}</div></div>
  <div class="panel" id="cbDefesa"><div class="panel-head"><h2>Defesa</h2></div>${defHtml12(di)}<ul class="u-lista cb-p"><li><span class="u-tx">Proteções vestidas</span><b>${sign(di.equip)}</b></li><li><span class="u-tx">Destreza</span><b>${sign(di.dex||0)}</b></li><li><span class="u-tx">Estados e habilidades</span><b>${sign(di.mods)}</b></li></ul><p class="sub">Cobertura, Disparada e Caído entram na hora do confronto.</p></div>
  <details class="fi-mais" id="cbRegras"><summary>Como o confronto é resolvido</summary><p class="sub">Quem ataca rola ATA: dados de Força ou Destreza mais o bônus da perícia. Quem defende rola RF: dados de Destreza mais Esquiva, se está vendo, ou Reflexo, se foi pego desprevenido.</p><div class="t3-table"><div><b>Esquiva ou bloqueio</b><span>RF maior que ATA e que a Base: desvia, ou a proteção segura o golpe.</span></div><div><b>Acerto normal</b><span>ATA igual ou maior que RF e que a Defesa: acerta e consome 1 ação.</span></div><div><b>Acerto violento</b><span>RF abaixo da Base e ATA acima dela: fere com brutalidade e o atacante ganha 1 ação. A proteção não vale.</span></div><div><b>Retaliação</b><span>RF acima da Base e ATA abaixo dela: desvia com folga e ganha 1 ação para reagir.</span></div></div></details>`;
  $$('[data-atq]',$('combatTabBody')).forEach(b=>b.onclick=()=>T3.favoritos.faz({t:'atk',id:b.dataset.atq}));
  $('cbInv')&&($('cbInv').onclick=()=>T3.ficha.go('inventory','addSearch'));
  $$('[data-q]',$('combatTabBody')).forEach(b=>b.onclick=()=>rollSkill(b.dataset.q));
}

/* Fim da cena: o Vital Temporário se dissipa, a Sutura Bruta pode rasgar e o sangramento suspenso volta */
function endSceneEffects(d){
  const notes=[];d.statuses=d.statuses||[];
  if(Number(d.vitalTemp)>0){notes.push('O Vital Temporário se dissipou ('+d.vitalTemp+').');d.vitalTemp=0}
  if(d.statuses.some(s=>s.suspended)){d.statuses.forEach(s=>{delete s.suspended});notes.push('O sangramento suspenso voltou a correr.')}
  if(d.suturaAtiva&&d.suturaRompe&&!d.statuses.some(s=>s.id==='feridaexposta')){d.statuses.push({id:'feridaexposta',at:Date.now()});notes.push('Os grampos da Sutura Bruta rasgaram a pele: Ferida Exposta (+3 na DT da cirurgia).')}
  d.suturaAtiva=false;d.suturaRompe=false;
  E.resetSceneFlags(d);
  const volta=E.recoverAmmo(d);if(volta)notes.push(`Munição recuperada intacta: ${volta} (Arcos & Balestras).`);
  return notes;
}
/* ---------- Descanso, Combustão e Medicina de campo ---------- */
T3.rest=T3.rest||{base:1,vigilia:false,sedacao:false,ancorado:false,fortificado:false,operador:false,tests:{}};
function attrTest(attr){const n=Math.max(1,Number(data.attributes[attr])||1),dice=Array.from({length:n},()=>E.die(20)),best=Math.max(...dice);return{attr,dice,best,ok:best>=15}}
function renderRest(){
  const R=T3.rest,pr=E.restPatamar(data,{...R,operador:R.operador||!!data.operou}),T=REST_TABLE;
  const row=(k,label,hint)=>`<label class="t3-check"><input type="checkbox" data-rest="${k}" ${R[k]?'checked':''}> <b>${label}</b> <span class="sub">${hint}</span></label>`;
  $('restBody').innerHTML=`<div class="fi-lado"><div class="panel"><div class="panel-head"><h2>Cena de Trégua</h2></div><p class="sub">De 1 a 4 horas sem confronto. Devolve pouca Essência e quase nenhuma Lucidez; o Vital só volta com cuidado médico.</p><div class="field"><label for="restBase">Onde vocês estão (o Mestre define)</label><select id="restBase"><option value="1" ${R.base==1?'selected':''}>1 · Hostil / Precário</option><option value="2" ${R.base==2?'selected':''}>2 · Protegido / Improvisado</option><option value="3" ${R.base==3?'selected':''}>3 · Refúgio Seguro</option></select></div><h3>O que foi feito antes de dormir</h3>${row('fortificado','Fortificar Perímetro','teste de Inteligência ou Força (DT 15); o Patamar 1 vira 2 para o grupo')}${row('ancorado','Fui ancorado por um aliado','Intuição ou Artes (DT 15); anula 1 ponto de penalidade de Lucidez')}${row('vigilia','Montar Vigília','impede emboscadas; não recupero Lucidez e minha Essência sofre −1 Patamar')}${row('sedacao','Sedação Química','ignoro penalidades de Lucidez, mas recebo Torpor na cena seguinte')}${row('operador','Operei alguém (Síntese Cirúrgica)','minha recuperação sofre −1 Patamar'+(data.operou?'; marcado automaticamente':''))}${E.supportBonus()?row('apoio','Recebi apoio psicológico',`de um aliado com a especialização de apoio; +${E.supportBonus()} de Lucidez`):''}${data.suturaAtiva?row('extremo','Fiz esforço físico extremo com a Sutura Bruta','os grampos rasgam: Ferida Exposta (+3 DT da cirurgia)'):''}<div class="u-ferr ds-t"><button type="button" class="btn small" id="rtFort">Fortificar com Inteligência</button><button type="button" class="btn small" id="rtFort2">Fortificar com Força</button><button type="button" class="btn small" id="rtAnc">Ancorar com Intuição</button><span class="sub" id="rtTestOut"></span></div></div><div class="u-tom2 ds-r"><h2>Patamar ${pr.final}, ${esc(String(T[pr.final].label).toLowerCase())}</h2><ul class="u-lista"><li><span class="u-tx">Essência</span><b>${T[pr.es].es.replace('E','Estágio '+data.stage)}</b></li><li><span class="u-tx">Lucidez</span><b>${pr.noLuc?'nenhuma (vigília)':T[pr.luc].luc.replace('I','Percepção ÷ 2')}</b></li></ul><p>${T[pr.final].consequence}</p>${pr.notes.length||pr.intTest||data.essence<=0?`<p class="sub">${pr.notes.map(esc).join('<br>')}${pr.intTest?'<br>Mente Estilhaçada: exige teste de Intuição (DT 15). Falha dá 0 de Lucidez e no máximo 1 ES.':''}${data.essence<=0?'<br>Alma Esvaziada: a Essência está em 0; o descanso só tira você disso se render ao menos 1 ES.':''}</p>`:''}<button type="button" class="btn primary" id="restGo">Realizar o descanso</button></div></div><div class="fi-2">
  <div class="panel"><div class="panel-head"><h2>Medicina de campo</h2><span class="pill">Medicina ${data.attributes['Inteligência']||1}d20 ${sign(skillCalc3({data,vocations,tracks},'Medicina').bonus)}</span></div><div class="inline"><button type="button" class="btn" id="medSutura">Sutura Bruta</button><button type="button" class="btn" id="medSintese">Síntese Cirúrgica</button></div><p class="sub">Sutura: 1 Ação Padrão, estanca e dá Vital Temporário. Síntese: na Trégua, devolve Vital de verdade.</p><details class="fi-det"><summary>Regras da Sutura e da Síntese</summary><p class="sub"><b>Sutura Bruta</b> (1 ação padrão — também no menu de combate —, adjacente, 1 Suprimento de Emergência, DT ${E.regra('suturaDT')}, com Inteligência+Medicina, Inteligência pura ou Destreza pura): sucesso = 2d6 + INT de Vital Temporário e suspende Sangramento até o fim da cena (+1d6 se 20+); falha = 1d4. O VT Temporário não acumula (vale o maior), absorve dano primeiro e some no fim da cena; um acerto crítico ou esforço extremo rasga os grampos. <b>Síntese Cirúrgica</b> (Ação Preparatória na Trégua, Kit Cirúrgico, DT ${E.regra('sinteseDT')} — ${E.regra('sinteseDTGrave')} com Ferida Exposta/0 VT): sucesso 2d8 + INT + Estágio de Vital Permanente e remove Sangrando/Lacerado/Ferida Exposta; +5 na DT = 3d8; falha = 1d6 + INT e Infecção Tecidual. Patamar 0–1 dá −1d20; Patamar 3 dá +1d20; autocirurgia −1d20.</p></details></div><div class="panel"><div class="panel-head"><h2>Combustão Vital</h2></div><p>Sem Essência para uma habilidade, você paga com o corpo: 2 de Vital por 1 ES, até <b>${E.combustionLimit(data)} ES</b> por turno. A oferta aparece sozinha quando faltar.</p><details class="fi-det"><summary>Regras da Combustão</summary><p class="sub">Limite por turno: ${E.regra('combBase')} + Constituição. Ignora armadura, resistência e Vital Temporário e deixa Estigmas de Sobrecarga até o fim da cena. <b>A Última Centelha</b> permite zerar o próprio Vital: +1d20 na ação, mas você desaba Morrendo.</p></details></div></div>`;
  $$('[data-rest]').forEach(c=>c.onchange=()=>{R[c.dataset.rest]=c.checked;renderRest()});
  $('restBase').onchange=e=>{R.base=+e.target.value;renderRest()};
  const out=t=>{$('rtTestOut').textContent=t};
  $('rtFort').onclick=()=>{const r=attrTest('Inteligência');out(`INT: ${r.dice.join(', ')} → ${r.best} ${r.ok?'✓ sucesso (marque Fortificar)':'✗ falha'}`)};
  $('rtFort2').onclick=()=>{const r=attrTest('Força');out(`FOR: ${r.dice.join(', ')} → ${r.best} ${r.ok?'✓ sucesso (marque Fortificar)':'✗ falha'}`)};
  $('rtAnc').onclick=()=>{const car=E.socialBonus(data,'Intuição',{ancorar:true}),c=doRoll({data,vocations,tracks},'Intuição',{extraBonus:car.bonus});out(`Intuição: ${c.dice.join(', ')} ${sign(c.bonus)}${car.bonus?` (inclui +${car.bonus} de Carisma)`:''} = ${c.total} ${c.total>=15?'✓ sucesso (o aliado marca Ancorado)':'✗ falha'}`)};
  $('restGo').onclick=doRest;
  $('medSutura').onclick=()=>T3.fieldMedicine?.('sutura');$('medSintese').onclick=()=>T3.fieldMedicine?.('sintese');
}
function doRest(){
  const R=T3.rest;if(R.extremo)data.suturaRompe=true;
  const sceneNotes=endSceneEffects(data);
  const pr=E.restPatamar(data,{...R,operador:R.operador||!!data.operou});let intFailed=false,intTxt='';
  if(pr.intTest){const c=doRoll({data,vocations,tracks},'Intuição');intFailed=c.total<15;intTxt=`Teste de Intuição (DT 15): ${c.total} — ${intFailed?'falhou':'passou'}.`}
  const r=E.restRoll(data,pr.es,pr.luc,{stage:data.stage,intFailed,noLuc:pr.noLuc});
  const apoio=R.apoio&&!pr.noLuc?E.supportBonus():0; /* o apoio de um aliado funciona até para uma mente estilhaçada */if(apoio){r.luc+=apoio;r.det.push(`Apoio psicológico: +${apoio} de Lucidez.`)}
  const s=dmax(data);
  {const meC=T3.charById?.(activeCharacterId)||{id:null,data},sd=e=>+((String(e).match(/d(\d+)/)||[])[1]||6);
   if(r.esR.rolls.length)T3.announceRoll?.(meC,'Descanso · Essência',{dice:r.esR.rolls,sides:sd(REST_TABLE[pr.es].es),bonus:r.esR.mod,total:r.es,popup:false,eyebrow:'DESCANSO'});
   if(r.lucR.rolls.length&&!pr.noLuc)T3.announceRoll?.(meC,'Descanso · Lucidez',{dice:r.lucR.rolls,sides:sd(REST_TABLE[pr.luc].luc),bonus:r.lucR.mod,total:r.luc,popup:false,eyebrow:'DESCANSO'})}
  data.essence=Math.min(s.es,(Number(data.essence)||0)+r.es);
  const wasZero=data.lucidity<=0;
  data.lucidity=Math.min(s.luc,(Number(data.lucidity)||0)+r.luc);
  if(wasZero&&data.lucidity>0)data.collapsePending=false;
  const notes=[];
  if(pr.final<=0&&!data.statuses.some(x=>x.id==='exaurido')){data.statuses.push({id:'exaurido',at:Date.now()});notes.push('Despertou Exaurido (−1d20 no primeiro teste).')}
  if(pr.final>=2){const before=data.statuses.length;data.statuses=data.statuses.filter(x=>!PASSING_STATUSES.includes(x.id));if(before!==data.statuses.length)notes.push('Condições passageiras removidas.')}
  if(pr.final>=3){data.activeEffects=data.activeEffects||[];data.activeEffects.push({id:'once-'+rid(),name:'Mente revigorada',type:'once',dieDelta:1,left:0,desc:'+1d20 no primeiro teste.'});notes.push('Mente revigorada: +1d20 no primeiro teste.')}
  if(R.sedacao){data.statuses.push({id:'torpor',at:Date.now()});notes.push('Torpor na cena seguinte.')}
  data.statuses=data.statuses.filter(x=>x.id!=='desistente');
  R.sedacao=R.vigilia=R.ancorado=R.fortificado=R.operador=R.extremo=R.apoio=false;data.operou=false;data.agoniaAnulada=false;notes.push(...sceneNotes);save();
  openModal('DESCANSO CONCLUÍDO',`Patamar ${pr.final} · ${r.esLabel}`,`<div class="roll-result"><div>Essência: <b>+${r.es}</b> (${r.esR.rolls.join('+')||0}${r.esR.mod?'+'+r.esR.mod:''})</div><div>Lucidez: <b>+${r.luc}</b> ${r.lucR.rolls.length?'('+r.lucR.rolls.join('+')+(r.lucR.mod?'+'+r.lucR.mod:'')+')':''}</div>${intTxt?'<div class="sub">'+esc(intTxt)+'</div>':''}${r.det.map(x=>'<div class="sub">'+esc(x)+'</div>').join('')}${notes.map(x=>'<div class="sub">'+esc(x)+'</div>').join('')}</div>`,'Fechar',closeModal);
}

