/* ==========================================================================
   TULPA RPG — Ficha: faixa fixa, áreas e Visão geral
   Carrega ANTES de js/61-init.js, depois de js/60b-app-shell.js.
   - Faixa (#sheetHead60): retrato ou selo, nome, estados, Defesa Base e
     Defesa, e os três recursos com menos e mais (tudo por setResource).
   - Áreas: as 13 abas de sempre (.navbtn[data-tab]) em três grupos, com o
     dado atual ao lado do nome; no celular, uma lista (#shArea60) que clica
     na mesma aba.
   - Visão geral (#fo60): atributos em forma-pensamento com botões de rolar,
     perícias, ações, estados e inventário.
   Nenhuma regra mora aqui: números vêm de E.*, skillCalc3 e setResource.
   Pinta depois de render() e de renderStats(); sem temporizador. IIFE.
   Publica só T3.ficha = {go, paint, prancha}.
   ========================================================================== */
(function(){
'use strict';
if(window.__fi60)return;window.__fi60=true;

const RES=[['vital','Vital','vt','--c-vital'],['essence','Essência','es','--c-essencia'],['lucidity','Lucidez','luc','--c-lucidez']];
const GRUPOS=[
  [['overview','Visão geral'],['attributes','Atributos'],['skills','Perícias'],['vocation','Vocação'],['track','Trilha'],['talents','Talentos']],
  [['combat','Combate'],['states','Estados'],['mind','Mente'],['rest','Descanso']],
  [['inventory','Inventário'],['docs','Documentos'],['records','Registros']]];
const S3=a=>String(a||'').slice(0,3).toUpperCase();
const id$=i=>document.getElementById(i);
const naFicha=()=>document.body.classList.contains('sheet-view');
const ficha=()=>({data,vocations,tracks});
const eu=()=>charById(activeCharacterId)||null;
const desperto=()=>{try{return awk27(data)}catch(e){return !!data.track}};
const dados=c=>`${Math.max(1,c.n)}d20${c.bonus?' '+sign(c.bonus):''}`;
/* só escreve quando muda: quem observa a ficha não é acordado à toa */
const poe=(el,html)=>{if(el&&el.__h!==html){el.__h=html;el.innerHTML=html;return true}return false};

/* ---------- ir para uma área ---------- */
function go(tab,foco){
  const b=document.querySelector('.side .navbtn[data-tab="'+tab+'"]');if(b)b.click();
  const t=foco&&id$(foco);if(!t)return;
  const d=t.closest('details');if(d)d.open=true;
  if(t.closest('.rg-tx'))T3.ficha.registros?.('textos');
  requestAnimationFrame(()=>{t.scrollIntoView({block:'center'});if(t.matches('input,select,textarea,button'))t.focus({preventScroll:true})});
}

/* ---------- faixa ---------- */
let head=null,aberto='';
function build(){
  const shell=document.querySelector('.shell'),layout=shell&&shell.querySelector('.layout');
  if(!layout||id$('sheetHead60'))return;
  head=document.createElement('section');
  head.id='sheetHead60';head.hidden=true;head.setAttribute('aria-label','Resumo do personagem');
  head.innerHTML=`<div class="sh-a">
    <button type="button" class="sh-av" id="shAv60" data-go="overview|avBtn"></button>
    <div class="sh-id"><h1 class="sh-name" id="shName60"></h1><div class="sh-lin">
      <span class="u-leg" id="shEl60" hidden></span>
      <button type="button" id="shStage60" data-go="overview|stageList" title="Ver a progressão de estágio"></button>
      <button type="button" id="shVoc60" data-go="vocation" title="Abrir a vocação" hidden></button>
      <button type="button" id="shTrack60" data-go="track" title="Abrir a trilha" hidden></button>
      <span id="shDono60" hidden></span></div></div>
    <div class="sh-est" id="shEst60"></div>
    <button type="button" class="sh-def" id="shDef60" data-go="combat" title="Abrir Combate"></button>
    <div class="sh-chips"></div>
  </div>
  <label class="sh-area"><span class="sr-only">Área da ficha</span><select id="shArea60"></select></label>
  <div class="sh-res">${RES.map(r=>`<div class="sh-rc" style="--t:var(${r[3]})"><button type="button" class="sh-m" data-k="${r[0]}" aria-expanded="false" aria-controls="shEd60" title="Ajustar ${r[1]}"><span class="sh-n"><i class="u-am"></i>${r[1]}</span><span class="sh-v"></span></button><span class="sh-pm"><button type="button" class="u-btn so" data-sd="${r[0]}|-1" aria-label="Tirar 1 de ${r[1]}">−</button><button type="button" class="u-btn so" data-sd="${r[0]}|1" aria-label="Somar 1 em ${r[1]}">+</button></span><i class="u-medidor cs" aria-hidden="true"></i></div>`).join('')}</div>
  <div class="sh-ed" id="shEd60" role="group" hidden></div>`;
  shell.insertBefore(head,layout);
  head.addEventListener('click',e=>{
    const q=e.target.closest('[data-sd]');
    if(q){const [k,d]=q.dataset.sd.split('|');setResource(k,d==='max'?9999:(Number(data[k])||0)+Number(d));return}
    const m=e.target.closest('.sh-m');if(m){editor(aberto===m.dataset.k?'':m.dataset.k);return}
    if(e.target.closest('[data-shx]')){const k=aberto;editor('');head.querySelector(`.sh-m[data-k="${k}"]`)?.focus();return}
    const g=e.target.closest('[data-go]');if(g){const p=g.dataset.go.split('|');go(p[0],p[1])}
  });
  head.addEventListener('change',e=>{
    if(e.target.id==='shArea60')go(e.target.value);
    else if(e.target.matches('[data-sn]'))setResource(e.target.dataset.sn,e.target.value);
  });
  id$('charName')?.addEventListener('input',()=>nome());
  const side=document.querySelector('.side');
  side.setAttribute('role','navigation');side.setAttribute('aria-label','Áreas da ficha');
  side.addEventListener('keydown',e=>{
    const dir={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!dir||!naFicha())return;
    const L=[...side.querySelectorAll('.navbtn:not([hidden])')],i=L.indexOf(document.activeElement);if(i<0)return;
    e.preventDefault();const n=L[(i+dir+L.length)%L.length];n.focus();n.click();
  });
  side.addEventListener('click',e=>{if(e.target.closest('.navbtn')){marca();scrollTo(0,0)}});
}
function editor(k){
  aberto=k;const box=id$('shEd60'),r=RES.find(x=>x[0]===k);
  head.querySelectorAll('.sh-m').forEach(m=>m.setAttribute('aria-expanded',String(m.dataset.k===k)));
  box.hidden=!r;if(!r)return;
  const max=dmax(data)[r[2]],b=(d,t)=>`<button type="button" class="u-btn" data-sd="${k}|${d}">${t}</button>`;
  box.setAttribute('aria-label','Ajustar '+r[1]);
  box.innerHTML=`<span class="sh-edn">${r[1]}</span>${b(-5,'−5')}${b(-1,'−1')}<input type="number" inputmode="numeric" min="0" max="${max}" data-sn="${k}" aria-label="Valor de ${r[1]}" value="${Number(data[k])||0}">${b(1,'+1')}${b(5,'+5')}${b('max','Máximo')}<button type="button" class="u-btn nu" data-shx>Fechar</button>`;
}
function nome(){
  const n=(id$('charName')?.value||data.name||'').trim()||'Personagem sem nome',el=id$('shName60');
  if(el&&el.textContent!==n)el.textContent=n;
}
function conta(di){
  if(di.dexWhy==='publico')return'';
  const p=[];if(di.dex)p.push(`${sign(di.dex)} da Destreza`);if(di.equip)p.push(`${sign(di.equip)} de proteções`);if(di.mods)p.push(`${sign(di.mods)} de estados`);
  return p.join(', ');
}
const nomeEstado=s=>(STATUS_BY_ID[s.id]?.name||s.id)+(s.id==='agonia'?', '+(s.turns??3)+' turnos':'');
function faixa(){
  nome();
  const foto=typeof data.avatar==='string'&&data.avatar.length>20;
  const av=id$('shAv60');
  if(poe(av,foto?`<img src="${esc(data.avatar)}" alt="">`:Forma.selo({...data,hideStats:false})))av.setAttribute('aria-label',foto?'Trocar a foto':'Escolher uma foto');
  const el=desperto()&&data.baseElement,le=id$('shEl60');
  le.hidden=!el;if(el)poe(le,`<i class="u-am" style="--t:${Forma.cor(el)}"></i>${esc(el)}`);
  const txt=(i,t)=>{const e=id$(i);t=String(t||'');if(e.hidden!==!t)e.hidden=!t;if(e.textContent!==t)e.textContent=t};
  txt('shStage60','Estágio '+(Number(data.stage)||1));txt('shVoc60',data.vocation);txt('shTrack60',data.track);
  const ch=eu();txt('shDono60',ch&&isGM6()?ch.ownerLabel:'');
  const st=data.statuses||[],ver=st.slice(0,2);
  poe(id$('shEst60'),ver.map(s=>`<button type="button" class="u-estado" style="--t:var(--c-vital)" data-go="states" title="${esc(STATUS_BY_ID[s.id]?.text||'')}">${esc(nomeEstado(s))}</button>`).join('')+(st.length>2?`<button type="button" class="u-btn nu" data-go="states">e mais ${st.length-2}</button>`:'')+`<button type="button" class="u-btn" data-go="states|stSearch"><span aria-hidden="true">+</span> Estado</button>`);
  const di=E.defenseInfo(data);
  poe(id$('shDef60'),`<span class="sh-dc"><span>Base ${di.DB} fixa</span> <span>${esc(conta(di))}</span></span> <span class="sh-dn"><span>Defesa</span> <b>${di.DF}</b></span>`);
  const mx=dmax(data);
  RES.forEach(r=>{
    const m=head.querySelector(`.sh-m[data-k="${r[0]}"]`),v=Math.max(0,Number(data[r[0]])||0),n=mx[r[2]],b=m.parentNode.querySelector('.u-medidor');
    poe(m.querySelector('.sh-v'),`<b>${v}</b> de ${n}${r[0]==='vital'&&Number(data.vitalTemp)?` <small>+${Number(data.vitalTemp)} temporário</small>`:''}`);
    const s=v+'|'+n;if(b.__s!==s){b.__s=s;b.style.setProperty('--v',v);b.style.setProperty('--n',Math.max(1,n));b.classList.toggle('cs',n<=40)}
    const low=n&&v/n<=.25?'1':'0';if(m.dataset.low!==low)m.dataset.low=low;
  });
  if(aberto){const i=head.querySelector('[data-sn]'),v=String(Number(data[aberto])||0);if(i&&document.activeElement!==i&&i.value!==v)i.value=v}
}

/* ---------- áreas ---------- */
function dado(t){
  const c={
    attributes(){const n=E.isCreature(data)?0:attrPointsLeft();if(n>0)return n+(n===1?' livre':' livres');const a=ATTRS.reduce((x,y)=>(data.attributes[y]||1)>(data.attributes[x]||1)?y:x);return S3(a)+' '+(data.attributes[a]||1)},
    skills(){const n=BASE_SKILLS.filter(s=>{const k=skillCalc3(ficha(),s);return k.tier>0||k.voc>0}).length;return n?n+(n===1?' treinada':' treinadas'):''},
    vocation(){return data.vocation||''},
    track(){return data.track||(desperto()?data.baseElement||'':'')},
    talents(){const n=(data.activeTalents||[]).length;return n?n+(n===1?' ativo':' ativos'):''},
    combat(){return'Defesa '+E.defenseInfo(data).DF},
    states(){const s=data.statuses||[];return s.length>1?s.length+' em vigor':s.length?STATUS_BY_ID[s[0].id]?.name||s[0].id:''},
    mind(){return data.collapsePending?'Colapso':'Lucidez '+(Number(data.lucidity)||0)},
    inventory(){const c=E.cargaInfo(data,E.hasEffect(data,'Força do Cotidiano'));return c.carga+' de '+c.limit},
    docs(){const n=(data.docs||[]).filter(x=>x&&x.id).length;return n?String(n):''},
    records(){const n=(data.knownRituals||[]).length;return n?n+(n===1?' ritual':' rituais'):''}
  }[t];
  try{return c?String(c()):''}catch(e){return''}
}
function areas(){
  const side=document.querySelector('.side');if(!side)return;
  const novos=[...side.querySelectorAll('.navbtn:not([data-ok])')];
  if(novos.length){
    GRUPOS.forEach((g,gi)=>{
      let sec=side.querySelector(`.sd-g[data-g="${gi}"]`);
      if(!sec){sec=document.createElement('div');sec.className='sd-g';sec.dataset.g=gi;side.append(sec)}
      g.forEach(([t,l])=>{const b=side.querySelector(`.navbtn[data-tab="${t}"]`);if(!b)return;
        if(!b.dataset.ok){b.dataset.ok='1';b.type='button';b.innerHTML=`<span class="nv-n">${l}</span><span class="nv-d"></span>`}
        sec.append(b)});
    });
  }
  let op='';
  GRUPOS.forEach(g=>g.forEach(([t,l])=>{const b=side.querySelector(`.navbtn[data-tab="${t}"]`);if(!b)return;const d=dado(t),e=b.querySelector('.nv-d');
    if(e&&e.textContent!==d)e.textContent=d;op+=`<option value="${t}">${esc(l+(d?', '+d:''))}</option>`}));
  poe(id$('shArea60'),op);marca();
}
function marca(){
  const a=document.querySelector('.side .navbtn.active'),s=id$('shArea60');if(!a||!s)return;
  if(s.value!==a.dataset.tab)s.value=a.dataset.tab;
  document.querySelectorAll('.side .navbtn').forEach(b=>{const on=b===a;if((b.getAttribute('aria-current')==='page')!==on)on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
}

/* ---------- Visão geral ---------- */
function atributos(d,temp){
  const svg=Forma.prancha({...d,hideStats:false},{eixos:true,lucMax:dmax(d).luc});
  /* cada valor fica na ponta da sua pétala: o desenho já diz onde está o rótulo */
  const pts=[...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"/g)];
  return`<div class="fo-pr">${svg}${ATTRS.map((a,i)=>{const p=pts[i];if(!p)return'';
    const n=attrDice6(d,a,temp),v=d.attributes[a]||1;
    return`<button type="button" class="fo-at" data-at="${a}" style="left:${((+p[1]+18)/2.36).toFixed(1)}%;top:${((+p[2]+10)/2.3).toFixed(1)}%" aria-label="Rolar ${a}, ${n}d20"><b>${v}</b><span>${S3(a)}</span></button>`}).join('')}</div>`;
}
function pericias(){
  const linha=s=>{const at=M6.skAttr?.[s],c=skillCalc3(ficha(),s,at),t=c.tier>0||c.voc>0;
    return`<button type="button" class="fo-pe${t?' on':''}" data-pe="${esc(s)}" aria-label="Rolar ${esc(s)}, ${S3(c.attr)}, ${dados(c)}${t?', treinada':''}"><span>${esc(s)}</span><i>${S3(c.attr)}</i><b>${dados(c)}</b></button>`};
  if(E.isCreature(data))return`<div class="fo-pg">${['Briga','Armas Brancas','Armas de Disparo','Reflexo','Esquiva'].map(linha).join('')}</div>`;
  const defs=E.periciaDefs(),usadas=new Set(),gr=[...new Set(defs.map(p=>p.grupo))];
  let h=gr.map(g=>`<div class="fo-pg">${defs.filter(p=>p.grupo===g).map(p=>{const s=p.skills.find(x=>BASE_SKILLS.includes(x));if(!s)return'';usadas.add(s);return linha(s)}).join('')}</div>`).join('');
  const outras=BASE_SKILLS.filter(s=>!usadas.has(s)&&(()=>{const c=skillCalc3(ficha(),s);return c.tier>0||c.voc>0})());
  if(outras.length)h+=`<div class="fo-pg">${outras.map(linha).join('')}</div>`;
  return h;
}
function acoes(){
  const fav=T3.favoritos?.lista?.()||[],tem=(t,i)=>fav.some(m=>m.t===t&&m.id===i);
  const L=[...fav,...E.quickWeapons(data).filter(i=>!tem('atk',i.id)).map(i=>({t:'atk',id:i.id})),...(data.knownRituals||[]).filter(i=>!tem('ritual',i)).map(id=>({t:'ritual',id}))].slice(0,Math.max(6,fav.length));
  let pri=false;
  const h=L.map(m=>{
    let n='',s='',b='Rolar',p=false;
    if(m.t==='skill'){n=m.id;s=dados(skillCalc3(ficha(),m.id))}
    else if(m.t==='ritual'){const r=RITUALS.find(x=>x.id===m.id);if(!r)return'';n=r.name;s='Ritual de '+r.element;b='Conjurar'}
    else{const it=E.quickWeapons(data).concat(E.packWeapons(data)).find(i=>i.id===m.id);if(!it)return'';const w=it.w,db=E.damageBonus(data,{...w,peso:w.peso||it.peso}).bonus;
      n=it.name;s=`${dados(skillCalc3(ficha(),w.skill))}, dano ${w.dado}${db?' '+sign(db):''}`;b='Atacar';p=!pri;pri=true}
    return`<li><span class="u-tx"><b>${esc(n)}</b><span class="u-mut">${esc(s)}</span></span><button type="button" class="u-btn${p?' pri':''}" data-ac="${m.t}|${esc(m.id)}" aria-label="${b}: ${esc(n)}">${b}</button></li>`;
  }).join('');
  return(pri||L.some(m=>m.t==='atk')?'':`<div class="u-vazio"><span>Nenhuma arma à mão. Sem arma, o ataque é no soco.</span><span class="u-ferr"><button type="button" class="u-btn" data-ac="skill|Briga">Rolar Briga</button><button type="button" class="u-btn" data-go="inventory|addSearch">Adicionar arma</button></span></div>`)+(h?`<ul class="u-lista">${h}</ul>`:'')+
    `<div class="fo-df"><span class="u-mut">Defender</span>${['Esquiva','Reflexo'].map(s=>`<button type="button" class="u-btn" data-ac="skill|${s}">${s} <span class="fo-dd">${dados(skillCalc3(ficha(),s))}</span></button>`).join('')}</div>`;
}
function estados(){
  const st=data.statuses||[],ef=data.activeEffects||[];
  if(!st.length&&!ef.length)return'<p class="u-mut fo-ok">Nenhum estado em vigor.</p>';
  return`<ul class="u-lista">${st.map(s=>`<li><span class="u-tx"><span class="u-estado" style="--t:var(--c-vital)">${esc(nomeEstado(s))}</span><span class="u-mut fo-ef">${esc(STATUS_BY_ID[s.id]?.text||'')}</span></span><button type="button" class="u-btn" data-tira="${esc(s.id)}" aria-label="Tirar ${esc(nomeEstado(s))}">Tirar</button></li>`).join('')}${ef.map(e=>`<li><span class="u-tx"><span class="u-estado" style="--t:var(--c-essencia)">${esc(e.name)}</span></span><span class="u-mut">habilidade</span></li>`).join('')}</ul>`;
}
function mochila(){
  const it=E.ensureInv(data).items.filter(i=>i.loc!=='chao');
  if(!it.length)return'<div class="u-vazio"><span>Nada com você ainda.</span><button type="button" class="u-btn" data-go="inventory|addSearch">Adicionar item</button></div>';
  return`<ul class="u-lista">${it.slice(0,5).map(i=>`<li><span class="u-tx">${esc(i.name)}</span><span class="u-mut">${(Number(i.qty)||1)>1?i.qty+' · ':''}${esc({maos:'nas mãos',cintura:'na cintura',bandoleira:'na bandoleira',bolso:'no bolso',mochila:'na mochila',vestido:'vestido'}[i.loc]||'')}</span></li>`).join('')}</ul>${it.length>5?`<button type="button" class="u-btn nu" data-go="inventory">Ver os outros ${it.length-5}</button>`:''}`;
}
function visao(){
  const ov=id$('tab-overview');if(!ov)return;
  let fo=id$('fo60');
  if(!fo){
    fo=document.createElement('div');fo.id='fo60';fo.className='fo';
    fo.innerHTML=`<section class="fo-a"><div class="u-cab"><h2>Atributos</h2><span class="u-mut u-dir" id="foLiv"></span></div><div id="foAt"></div><p class="u-tom2 fo-dica">Toque num atributo ou perícia para rolar.</p></section>
    <section class="fo-p"><div class="u-cab"><h2>Perícias</h2><button type="button" class="u-btn nu u-dir" data-go="skills">Ver todas</button></div><div id="foPe"></div></section>
    <div class="fo-d"><section><div class="u-cab"><h2>Ações</h2><button type="button" class="u-btn nu u-dir" data-favs>Escolher</button></div><div id="foAc"></div></section>
    <section><div class="u-cab"><h2>Estados</h2><button type="button" class="u-btn nu u-dir" data-go="states|stSearch">Aplicar</button></div><div id="foEs"></div></section>
    <section><div class="u-cab"><h2>Inventário</h2><span class="u-mut u-dir" id="foCa"></span></div><div id="foIn"></div></section></div>`;
    ov.insertBefore(fo,id$('ovMais'));
    fo.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.go){const p=d.go.split('|');go(p[0],p[1])}
      else if(d.at)rollAttr6(eu(),d.at).catch(x=>fail3('rolagem',x));
      else if(d.pe)rollSkill(d.pe,M6.skAttr?.[d.pe]);
      else if(d.ac){const i=d.ac.indexOf('|');T3.favoritos.faz({t:d.ac.slice(0,i),id:d.ac.slice(i+1)})}
      else if(d.tira)T3.toggleStatus(d.tira);
      else if('favs'in d)T3.favoritos.edit();
    });
  }
  const livres=E.isCreature(data)?0:attrPointsLeft(),ci=E.cargaInfo(data,E.hasEffect(data,'Força do Cotidiano'));
  poe(id$('foLiv'),livres>0?`<button type="button" class="u-btn" data-go="attributes">Distribuir ${livres} ${livres===1?'ponto':'pontos'}</button>`:'');
  poe(id$('foAt'),atributos(data,E.computeMods(data)));poe(id$('foPe'),pericias());poe(id$('foAc'),acoes());poe(id$('foEs'),estados());
  poe(id$('foCa'),`Carga ${ci.carga} de ${ci.limit}${ci.level?', '+esc(ci.label.toLowerCase()):''}`);poe(id$('foIn'),mochila());
  /* ficha recém-criada abre já no que falta preencher */
  const m=id$('ovMais'),k=String(activeCharacterId||'');
  if(m&&m.dataset.de!==k){m.dataset.de=k;m.open=!String(data.name||'').trim();ov.classList.toggle('nova',m.open)}
}

/* ---------- quando pintar ---------- */
let q=0;
function paint(){
  try{
    build();if(!head)return;
    const on=naFicha();if(head.hidden!==!on)head.hidden=!on;
    if(!on){if(aberto)editor('');return}
    areas();faixa();visao();
  }catch(e){console.warn('[ficha]',e)}
}
const logo=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;paint()})};
function start(){
  paint();
  {const _r=render;render=function(){const o=_r.apply(this,arguments);logo();return o}}
  {const _r=renderStats;renderStats=function(){const o=_r.apply(this,arguments);logo();return o}}
  let era=naFicha();
  new MutationObserver(()=>{const a=naFicha();if(a!==era){era=a;logo()}else if(a)marca()}).observe(document.body,{attributes:true,attributeFilter:['class']});
}
start();
T3.ficha={go,paint,prancha:()=>atributos(data,E.computeMods(data))};
})();
