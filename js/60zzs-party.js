/* ==========================================================================
   TULPA RPG · Fase 4 · Barra do Grupo na Mesa
   Carrega ANTES de js/61-init.js. IIFE estrita: publica T3.party.

   Faixa recolhível sobre o mapa com os personagens dos jogadores ativos:
   retrato, Vital, Essência, Lucidez e condições. Só leitura do que a pessoa
   já pode ver (status ocultos continuam ocultos). Nada é gravado na mesa.
   Outros módulos acrescentam ações ao menu do retrato com T3.party.add().
   ========================================================================== */
(()=>{
'use strict';
if(window.__party)return;window.__party=true;
const ICONE={ansioso:'😰',envenenado:'☠️',tenso:'😬',agarrado:'✊',caido:'⤵️',suprimido:'🔻',atordoado:'💫',exausto:'🥵',confuso:'❓',amedrontado:'😨',sangrando:'🩸',cego:'🙈',surdo:'🔇',silenciado:'🤐',enlouquecido:'🌀',paralisado:'⚡',congelado:'❄️',queimando:'🔥',desmaiado:'💫',almavazia:'🕳'};
const KEY='tulpa_party';
const acoes=[];
let el=null,menuDe='';

const lerAberta=()=>{try{const v=localStorage.getItem(KEY);if(v==='1')return true;if(v==='0')return false}catch(e){}return window.innerWidth>=1100};
const nomeEstado=id=>{try{return(STATUS_DEFS.find(s=>s.id===id)||{}).name||id}catch(e){return id}};
const estados=d=>(d&&d.statuses||[]).map(s=>typeof s==='string'?s:s&&s.id).filter(Boolean);

function linhas(){
  const me=uid3(),gm=isGM6();
  return T3.mesaSeats().players.filter(s=>gm||s.uid===me||inScene(s.ch)).map(s=>{
    const ch=s.ch,d=dOf6(ch),oculto=!!d.hideStats&&!gm&&ch.ownerId!==me,mx=dmax(d);
    const foto=avOk(d.tokenAvatar)?d.tokenAvatar:avOk(d.avatar)?d.avatar:'';
    return{id:ch.id,n:nm(ch),foto,meu:s.uid===me,presente:s.present,oculto,
      r:oculto?[]:[['Vital','vt',Number(d.vital)||0,mx.vt],['Lucidez','luc',Number(d.lucidity)||0,mx.luc],['Essência','es',Number(d.essence)||0,mx.es]],
      st:oculto?[]:estados(d)};
  });
}
const iniciais=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
function cartao(r){
  const rec=r.r.map(([nome,cls,v,mx])=>{
    const p=mx?Math.max(0,Math.min(100,v/mx*100)):0;
    return'<span class="pb-bar '+cls+'" role="img" aria-label="'+nome+' '+v+' de '+mx+'" title="'+nome+' '+v+'/'+mx+'"><i style="width:'+p+'%"></i></span>';
  }).join('');
  const est=r.st.slice(0,4).map(id=>'<span class="pb-st" role="img" aria-label="'+esc(nomeEstado(id))+'" title="'+esc(nomeEstado(id))+'">'+(ICONE[id]||'●')+'</span>').join('')+(r.st.length>4?'<span class="pb-st">+'+(r.st.length-4)+'</span>':'');
  const vt=r.r[0];
  const ferido=vt&&vt[3]&&vt[2]/vt[3]<=.3;
  return'<li class="pb-it'+(r.meu?' meu':'')+(r.presente?'':' ausente')+(ferido?' ferido':'')+'" data-pb="'+esc(r.id)+'">'+
    '<button type="button" class="pb-face" data-pbm="'+esc(r.id)+'" aria-haspopup="menu" aria-expanded="'+(menuDe===r.id)+'" aria-label="'+esc(r.n)+(r.presente?'':', ausente')+': abrir ações">'+(r.foto?'<img src="'+r.foto+'" alt="">':'<b>'+esc(iniciais(r.n))+'</b>')+'</button>'+
    '<span class="pb-info"><span class="pb-n">'+esc(r.n)+'</span>'+(r.oculto?'<span class="pb-hid">Status ocultos</span>':rec)+(est?'<span class="pb-sts">'+est+'</span>':'')+'</span></li>';
}
function noMapa(chId){return(M6.state.tokens||[]).find(t=>t.charId===chId)}
function centraliza(chId){
  const t=noMapa(chId);if(!t){toast('Esse personagem ainda não está no mapa.');return false}
  const g=mapCfg7(),v=mapView7(),p=tokPos7(t),meio=(t.s||1)/2;
  mapCam7({z:Math.max(MAP7.cam.z,1.4),x:(g.ox+(p.x+meio)*g.cell)/v.W,y:(g.oy+(p.y+meio)*g.cell)/v.H});
  MAP7.sel=t.id;actButton10();mapDraw7();
  return true;
}
/* ações do menu: {id,label,show(ch),run(ch)} */
const BASE=[
  {id:'mapa',label:'📍 Ver no mapa',show:ch=>!!noMapa(ch.id),run:ch=>centraliza(ch.id)},
  {id:'mini',label:'📋 Mini-ficha',show:ch=>!!T3.gaveta&&T3.gaveta.pode(ch),run:ch=>T3.gaveta.open(ch.id)},
  {id:'ficha',label:'📄 Abrir a ficha',show:ch=>isGM6()||ch.ownerId===uid3(),run:ch=>loadCharacter(ch.id)}
];
const menuItens=ch=>BASE.concat(acoes).filter(a=>!a.show||a.show(ch));
function fechaMenu(foco){
  if(!menuDe)return;
  const id=menuDe;menuDe='';
  const m=el&&el.querySelector('.pb-menu');if(m)m.remove();
  const b=el&&el.querySelector('[data-pbm="'+CSS.escape(id)+'"]');
  if(b){b.setAttribute('aria-expanded','false');if(foco)b.focus()}
}
function abreMenu(id){
  const era=menuDe;fechaMenu(false);
  if(era===id)return;
  const ch=charById(id);if(!ch)return;
  const l=menuItens(ch);if(!l.length)return;
  menuDe=id;
  const m=document.createElement('div');m.className='pb-menu';m.setAttribute('role','menu');m.setAttribute('aria-label','Ações de '+nm(ch));
  m.innerHTML='<b>'+esc(nm(ch))+'</b>'+l.map(a=>'<button type="button" role="menuitem" data-pba="'+a.id+'">'+a.label+'</button>').join('');
  el.appendChild(m);
  const face=el.querySelector('[data-pbm="'+CSS.escape(id)+'"]');
  face.setAttribute('aria-expanded','true');
  const topo=face.getBoundingClientRect().top-el.getBoundingClientRect().top;
  m.style.top=Math.max(0,Math.min(topo,Math.max(0,el.parentNode.clientHeight-el.offsetTop-m.offsetHeight-8)))+'px';
  m.querySelectorAll('[data-pba]').forEach(b=>b.onclick=()=>{
    const a=l.find(x=>x.id===b.dataset.pba);fechaMenu(false);
    try{a.run(ch)}catch(e){console.warn('[grupo]',e);toast('Não foi possível abrir.')}
  });
  m.querySelector('[data-pba]').focus({preventScroll:true});
}
function monta(st){
  if(el&&el.parentNode===st)return el;
  if(el)el.remove();
  el=document.createElement('aside');el.id='partyBar';el.setAttribute('aria-label','Grupo');
  el.innerHTML='<button type="button" class="pb-toggle" aria-expanded="false" aria-controls="pbList"><span aria-hidden="true">👥</span><span class="pb-tl">Grupo</span><em></em></button><ul class="pb-list" id="pbList" hidden></ul>';
  el.querySelector('.pb-toggle').onclick=()=>{
    const v=!lerAberta();try{localStorage.setItem(KEY,v?'1':'0')}catch(e){}
    fechaMenu(false);paint();
  };
  el.addEventListener('click',e=>{const b=e.target.closest('[data-pbm]');if(b){e.stopPropagation();abreMenu(b.dataset.pbm)}});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuDe){e.preventDefault();e.stopPropagation();fechaMenu(true)}});
  el.addEventListener('pointerdown',e=>e.stopPropagation());
  el.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  st.appendChild(el);
  return el;
}
function paint(){
  if(!camp3()||viewKey()!=='hub:table')return;
  const st=MAP7&&MAP7.stage;if(!st||!st.isConnected||!st.querySelector('canvas'))return;
  const n=monta(st),l=linhas(),aberta=lerAberta();
  const vazio=!l.length;if(n.hidden!==vazio)n.hidden=vazio;
  const t=n.querySelector('.pb-toggle'),ul=n.querySelector('.pb-list'),cont=n.querySelector('em');
  if(t.getAttribute('aria-expanded')!==String(aberta))t.setAttribute('aria-expanded',String(aberta));
  if(ul.hidden===aberta)ul.hidden=!aberta;
  if(cont.textContent!==String(l.length))cont.textContent=String(l.length);
  const rot=(aberta?'Recolher':'Mostrar')+' o grupo ('+l.length+')';
  if(t.getAttribute('aria-label')!==rot)t.setAttribute('aria-label',rot);
  const sig=JSON.stringify(aberta?l:[]);
  if(ul.__sig===sig)return;ul.__sig=sig;
  const foco=document.activeElement&&ul.contains(document.activeElement)?document.activeElement.dataset.pbm:'';
  ul.innerHTML=aberta?l.map(cartao).join(''):'';
  if(foco){const b=ul.querySelector('[data-pbm="'+CSS.escape(foco)+'"]');if(b)b.focus({preventScroll:true})}
}
const seguro=()=>{try{paint()}catch(e){console.warn('[grupo]',e)}};
{const _l=layoutMesa6;layoutMesa6=function(){const out=_l.apply(this,arguments);seguro();return out};T3.mesaLayout=layoutMesa6}
{const _r=renderCombatUI;renderCombatUI=function(){const out=_r.apply(this,arguments);seguro();return out}}
onState6(seguro);
/* recursos mudam por várias vias (ficha, mesa, tempo real): conferência leve */
setInterval(()=>{if(!document.hidden)seguro()},1500);
document.addEventListener('click',e=>{if(menuDe&&el&&!el.contains(e.target))fechaMenu(false)});
M6.hooks.leave.push(()=>{menuDe='';if(el){el.remove();el=null}});

T3.party={paint:seguro,center:centraliza,close:()=>fechaMenu(false),add:a=>{if(!acoes.some(x=>x.id===a.id))acoes.push(a)}};
})();
