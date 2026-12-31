/* ==========================================================================
   TULPA RPG — Ficha: acabamento das áreas (depois da faixa e da Visão geral,
   que moram no js/60c). Só arruma o que as outras camadas já desenharam:
   nada de regra, nada gravado. Carrega ANTES de js/61-init.js. IIFE.
   ========================================================================== */
(()=>{
'use strict';
if(window.__fi72)return;window.__fi72=true;
const depois=(nome,fn)=>{try{fn()}catch(e){console.warn('[ficha] '+nome,e)}};

/* ---------- Atributos: o mesmo desenho da Visão geral ao lado da lista ---------- */
function atributos(){
  const box=$('attributes');if(!box)return;
  let p=$('atPr');
  if(!p){p=document.createElement('div');p.id='atPr';box.before(p);
    p.addEventListener('click',e=>{const b=e.target.closest('[data-at]');if(b)rollAttr6(charById(activeCharacterId)||null,b.dataset.at).catch(x=>fail3('rolagem',x))})}
  const h=T3.ficha.prancha();if(p.__h!==h){p.__h=h;p.innerHTML=h}
  box.querySelectorAll('.attr-roll').forEach((b,i)=>{b.textContent=b.textContent.replace(/^[^\d]*/,'');b.setAttribute('aria-label','Rolar '+(ATTRS[i]||'atributo')+' puro, '+b.textContent)});
  const n=attrPointsLeft(),l=$('attrPoints');if(l&&!E.isCreature(data))l.textContent=n<0?`${-n} a mais que o estágio permite`:n===1?'1 ponto livre':n+' pontos livres';
}
/* ---------- Perícias: uma linha por perícia; o botão já traz a conta ---------- */
function linhaPericia(row){
  const b=row.querySelector('[data-roll]');if(!b)return;
  const s=b.dataset.roll,sel=row.querySelector('.skill-attr-sel'),c=skillCalc3({data,vocations,tracks},s,sel?.value);
  b.textContent=`${Math.max(1,c.n)}d20${c.bonus?' '+sign(c.bonus):''}`;
  b.setAttribute('aria-label',`Rolar ${s}, ${b.textContent}`);
  row.classList.toggle('on',c.tier>0||c.voc>0);
  row.title=[c.tier?'treino +'+c.tier:'',c.voc?'vocação +'+c.voc:'',c.persistent+c.once?'talentos '+sign(c.persistent+c.once):''].filter(Boolean).join(', ');
}
function pericias(){
  const g=$('skillGrid');if(!g)return;
  g.querySelectorAll('.skill').forEach(linhaPericia);
  if(!g.__ch){g.__ch=true;g.addEventListener('change',e=>{const r=e.target.closest('.skill');if(r&&e.target.matches('.skill-attr-sel'))linhaPericia(r)})}
  if(!g.children.length)g.innerHTML='<p class="u-mut">Nenhuma perícia com esse nome.</p>';
}
/* ---------- Vocação: abre já mostrando a que está escolhida ---------- */
function vocacao(){
  const s=$('vocSelect');
  if(s&&s.value&&s.value===data.vocation&&$('vocPreview').querySelector('.empty'))previewVoc();
}
/* ---------- Inventário: em cada linha, só o que se usa sempre; o resto em Mais ---------- */
function inventario(){
  document.querySelectorAll('#invBody .t3-item .it-ac').forEach(ac=>{
    if(ac.querySelector('.it-mais'))return;
    const it=ac.closest('.t3-item'),nome=it.querySelector('b')?.textContent||'item',b=document.createElement('button');
    /* aprimorar arma também é ação de vez em quando */
    it.querySelectorAll('.grow [data-mod35],.grow [data-fav]').forEach(x=>ac.querySelector('select').before(x));
    b.type='button';b.className='btn small it-mais';b.textContent='Mais';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Mais ações: '+nome);
    b.onclick=()=>{const on=it.classList.toggle('ab');b.setAttribute('aria-expanded',on);b.textContent=on?'Menos':'Mais'};
    ac.append(b);
  });
}
/* ---------- Combate: a tabela do Bloqueio fica recolhida ---------- */
function combate(){
  document.querySelectorAll('#cacSheet>.t3-table').forEach(t=>{const d=document.createElement('details');d.className='fi-det';d.innerHTML='<summary>Como o Bloqueio é resolvido</summary>';t.before(d);d.append(t)});
}
/* ---------- Registros: rituais ou textos ---------- */
function verRegistros(v){
  const t=$('tab-records');t.dataset.v=v;
  $('rgVer').querySelectorAll('[data-rg]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rg===v)));
}
function rituais(){
  const known=data.knownRituals||[];
  document.querySelectorAll('#ritualCatalog .ritual-card').forEach(c=>{const id=c.querySelector('[data-learn]')?.dataset.learn;c.classList.toggle('sabe',known.includes(id))});
  const n=$('ritualCount');if(n)n.textContent=known.length===1?'1 conhecido':known.length+' conhecidos';
}
$('rgVer')?.addEventListener('click',e=>{const b=e.target.closest('[data-rg]');if(b)verRegistros(b.dataset.rg)});
verRegistros('rituais');
T3.ficha.registros=verRegistros;

{const f=renderAttributes;renderAttributes=function(){const o=f.apply(this,arguments);depois('atributos',atributos);return o}}
{const f=renderSkills;renderSkills=function(){const o=f.apply(this,arguments);depois('perícias',pericias);return o}}
{const f=renderVocations;renderVocations=function(){const o=f.apply(this,arguments);depois('vocação',vocacao);return o}}
{const f=renderInventory;renderInventory=function(){const o=f.apply(this,arguments);depois('inventário',inventario);return o}}
{const f=renderCombatTab;renderCombatTab=function(){const o=f.apply(this,arguments);depois('combate',combate);return o}}
{const f=renderRituals;renderRituals=function(){const o=f.apply(this,arguments);depois('rituais',rituais);return o}}
})();
