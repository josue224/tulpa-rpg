/* ==========================================================================
   TULPA RPG · Fase 4 · Dock do mapa e densidade da interface
   Carrega ANTES de js/61-init.js. IIFE estrita: publica T3.dock e T3.dens.

   - Dock: as ferramentas do mapa continuam sendo os mesmos botões (mesmos
     data-mt, data-m2 e classes), só agrupados por categoria em menus. Nada é
     recriado, então os cliques e os outros módulos continuam valendo.
   - Densidade: preferência deste aparelho (localStorage tulpa_dens).
   ========================================================================== */
(()=>{
'use strict';
if(window.__repag)return;window.__repag=true;

/* ===================== dock ===================== */
const CATS=[
  {id:'mapa',   nome:'Mapa e tokens', itens:[['[data-mt=tokens]','Tokens'],['.npc-fab:not(.vis-fab)','Novo Token NPC'],['[data-mt=maps]','Mapas'],['[data-mt=grid]','Grade'],['[data-mt=edit]','Paredes e portas'],['[data-mt=follow]','Seguir token']]},
  {id:'luz',    nome:'Névoa e luz', itens:[['[data-mt=fog]','Névoa'],['.vis-fab','Visão dos jogadores'],['[data-mt=dark]','Escuridão'],['[data-mt=power]','Queda de luz'],['[data-mt=torch]','Lanterna']]},
  {id:'moldes', nome:'Moldes',        itens:[['[data-m2=tpl]','Molde de área'],['[data-m2=mping]','Ping'],['[data-mt=laser]','Laser'],['[data-m2=bars]','Barricadas']]},
  {id:'cena',   nome:'Direção',       itens:[['.ck-open','Mesa ao vivo'],['.pr-open','Prontuário'],['.dc-open','Clima e cartões'],['.m3-open','Zonas e câmera']]},
  {id:'mestre', nome:'Do Mestre', itens:[['.mv-open','Ações rápidas'],['.es-open','Escudo do Mestre']]}
];
/* ver o mapa não é ferramenta: zoom e tela cheia ficam num conjunto próprio, no canto do palco */
const ZOOM=['[data-mt=zin]','[data-mt=zout]','[data-mt=fit]','[data-mt=full]'];
/* cada botão ganha o ícone de linha, venha do módulo que vier */
const ICO={'npc-fab':'npc','vis-fab':'visao','ck-open':'vivo','pr-open':'pront','dc-open':'clima','m3-open':'zonas','es-open':'mestre','mv-open':'rapida'};
const icoDe=b=>b.dataset.mt||b.dataset.m2||ICO[Object.keys(ICO).reverse().find(c=>b.classList.contains(c))]||'';
function veste(b){
  if(b.querySelector('.mic')||b.classList.contains('dk-cat'))return;
  const h=T3.mesaIc(icoDe(b)==='maps'?'mapa':icoDe(b));
  if(!h.includes('d=""'))b.innerHTML=h;
}
/* os botões do Mestre que antes ficavam soltos no mapa nascem aqui */
function proprios(row){
  const gm=isGM6()&&!!camp3();
  [['npc-fab','npc','Criar um novo token de NPC',()=>T3.npcForm?.()],['npc-fab vis-fab','visao','Configurar a visão dos jogadores',()=>T3.visionCfg?.open()]].forEach(([cls,ico,rot,run])=>{
    const sel=cls.includes('vis-fab')?'.vis-fab':'.npc-fab:not(.vis-fab)';
    let b=row.querySelector(sel);
    if(!gm){b?.remove();return}
    if(b)return;
    b=document.createElement('button');b.type='button';b.className='mt-btn '+cls;b.innerHTML=T3.mesaIc(ico);b.setAttribute('aria-label',rot);b.title=rot;b.onclick=run;
    row.appendChild(b);
  });
}
let aberta='',obs=null,alvo=null,visto=null;
/* barra em duas linhas (celular do Mestre): o que flutua logo abaixo desce junto */
const vendo=window.ResizeObserver?new ResizeObserver(es=>{
  const row=es[es.length-1].target,b=row.querySelector('.mt-btn'),st=document.getElementById('mapStage');
  if(!b||!st||!b.offsetHeight)return;
  const d=Math.round(row.offsetHeight-b.offsetHeight),v=d>24?d-10+'px':'0px';
  if(st.style.getPropertyValue('--dk-extra')!==v)st.style.setProperty('--dk-extra',v);
}):null;

function pop(row,cat){
  let g=row.querySelector(':scope>.dk[data-dk="'+cat.id+'"]');
  if(g)return g;
  g=document.createElement('span');g.className='dk';g.dataset.dk=cat.id;
  g.innerHTML='<button type="button" class="mt-btn dk-cat" aria-haspopup="true" aria-expanded="false" aria-label="'+cat.nome+'" title="'+cat.nome+'">'+T3.mesaIc(cat.id)+'<span class="dk-l">'+cat.nome+'</span></button><span class="dk-pop" role="group" aria-label="'+cat.nome+'" hidden></span>';
  g.firstChild.onclick=e=>{e.stopPropagation();abre(aberta===cat.id?'':cat.id)};
  row.appendChild(g);
  return g;
}
function estado(row){
  row.querySelectorAll(':scope>.dk').forEach(g=>{
    const p=g.lastChild,b=g.firstChild,on=aberta===g.dataset.dk;
    if(p.hidden===on)p.hidden=!on;
    if(b.getAttribute('aria-expanded')!==String(on))b.setAttribute('aria-expanded',String(on));
    /* seguir e escuridão são ajustes ligados, não a ferramenta em uso */
    const ativo=!!p.querySelector('[aria-pressed="true"]:not([data-mt=follow]):not([data-mt=dark]):not([data-mt=torch])');
    if(b.classList.contains('on')!==ativo)b.classList.toggle('on',ativo);
  });
}
function abre(id){
  aberta=id;
  const row=document.querySelector('#mapTools>.mt-row:not(.mt-view)');
  if(!row)return;
  estado(row);
  encosta(row.querySelector(':scope>.dk>.dk-pop:not([hidden])'));
}
/* o menu aberto nunca sai da tela (barra estreita ou encostada num canto) */
function encosta(p){
  if(!p)return;
  p.style.marginLeft='';p.style.marginTop='';
  const r=p.getBoundingClientRect(),W=document.documentElement.clientWidth,q=MAP7.stage?MAP7.stage.getBoundingClientRect():null;
  if(q&&W>860){const dy=Math.min(0,q.bottom-8-r.bottom);if(dy)p.style.marginTop=Math.round(Math.max(dy,q.top+8-r.top))+'px'}
  const dx=r.left<8?8-r.left:r.right>W-8?W-8-r.right:0;
  if(dx)p.style.marginLeft=Math.round(dx)+'px';
}
function dock(){
  const box=document.getElementById('mapTools');if(!box)return;
  const row=box.querySelector(':scope>.mt-row:not(.mt-view)');if(!row)return;
  proprios(row);
  for(const cat of CATS){
    const achados=[];
    for(const [sel,rot] of cat.itens){
      const b=row.querySelector(sel);
      if(b){achados.push(b);if(b.dataset.dkLabel!==rot)b.dataset.dkLabel=rot}
    }
    let g=row.querySelector(':scope>.dk[data-dk="'+cat.id+'"]');
    /* um único botão não vira menu: fica solto na barra */
    /* o Escudo é um grupo por si: vale mesmo com um botão só */
    if(achados.length<(cat.id==='mestre'?1:2)&&!g)continue;
    if(!achados.length){g.remove();if(aberta===cat.id)aberta='';continue}
    g=g||pop(row,cat);
    const p=g.lastChild;
    achados.forEach(b=>{if(b.parentNode!==p)p.appendChild(b)});
    /* ordem fixa, só mexe no DOM se mudou */
    achados.forEach((b,i)=>{if(p.children[i]!==b)p.insertBefore(b,p.children[i]||null)});
  }
  row.querySelectorAll('.mt-btn').forEach(veste);
  let z=box.querySelector(':scope>.mt-zoom');
  if(!z){z=document.createElement('div');z.className='mt-zoom';z.setAttribute('role','group');z.setAttribute('aria-label','Zoom do mapa');box.appendChild(z)}
  ZOOM.forEach(q=>{const b=row.querySelector(q);if(b)z.appendChild(b)});
  row.querySelectorAll(':scope>.mt-sep').forEach(s=>{if(!s.classList.contains('dk-off'))s.classList.add('dk-off')});
  if(!row.classList.contains('dk-on'))row.classList.add('dk-on');
  estado(row);
  if(vendo&&visto!==row){vendo.disconnect();vendo.observe(row);visto=row}
}
function vigia(){
  const box=document.getElementById('mapTools');
  if(box===alvo)return;
  if(obs){obs.disconnect();obs=null}
  alvo=box;
  if(!box)return;
  obs=new MutationObserver(()=>{try{dock()}catch(e){console.warn('[dock]',e)}});
  obs.observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
}
{const _mt=mapTools7;mapTools7=function(){const out=_mt.apply(this,arguments);try{vigia();dock()}catch(e){console.warn('[dock]',e)}return out}}
document.addEventListener('click',e=>{
  if(!aberta)return;
  const g=e.target.closest&&e.target.closest('.dk');
  /* escolher uma ferramenta fecha o menu; o botão da categoria já cuida de si */
  if(g&&e.target.closest('.dk-cat'))return;
  abre('');
},true);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!aberta)return;
  const row=document.querySelector('#mapTools>.mt-row:not(.mt-view)');
  const b=row?.querySelector(':scope>.dk[data-dk="'+aberta+'"]>.dk-cat');
  const dentro=row&&row.contains(document.activeElement);
  abre('');
  if(dentro&&b)b.focus();
},true);
T3.dock={open:abre,paint:()=>{vigia();dock()}};

/* ===================== densidade ===================== */
const lerDens=()=>{try{return localStorage.getItem('tulpa_dens')==='compacta'?'compacta':'conforto'}catch(e){return'conforto'}};
function aplicaDens(v){if(document.body.dataset.dens!==v)document.body.dataset.dens=v}
function setDens(v){
  v=v==='compacta'?'compacta':'conforto';
  try{localStorage.setItem('tulpa_dens',v)}catch(e){}
  aplicaDens(v);
  requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}
function blocoDens(){
  const body=$('modalBody');if(!body||body.querySelector('.dens-bloco'))return;
  const v=lerDens(),d=document.createElement('section');d.className='q-bloco dens-bloco';
  d.innerHTML='<h3 id="densT">Densidade da interface</h3><div class="q-ops dens-ops" role="group" aria-labelledby="densT">'+
    [['conforto','Confortável'],['compacta','Compacta']].map(([k,n])=>'<button type="button" class="btn small" data-dens-op="'+k+'" aria-pressed="'+(k===v)+'">'+n+'</button>').join('')+
    '</div><p class="sub">Compacta dá mais área ao mapa e à ficha em notebooks. Vale só neste aparelho.</p>';
  d.onclick=e=>{const b=e.target.closest('[data-dens-op]');if(!b)return;setDens(b.dataset.densOp);d.querySelectorAll('[data-dens-op]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};
  const bk=body.querySelector('.t3-backup');bk?bk.before(d):body.appendChild(d);
}
{const _os=openSettings;openSettings=function(){const out=_os.apply(this,arguments);try{blocoDens()}catch(e){console.warn('[densidade]',e)}return out};T3.openSettings=openSettings;
  document.querySelectorAll('.t3-setbtn').forEach(b=>b.onclick=openSettings)}
aplicaDens(lerDens());
T3.dens={get:lerDens,set:setDens};
})();
