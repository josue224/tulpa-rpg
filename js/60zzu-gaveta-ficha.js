/* ==========================================================================
   TULPA RPG · Fase 4 · Gaveta da mini-ficha sobre a Mesa
   Carrega ANTES de js/61-init.js. IIFE estrita: publica T3.gaveta.

   Só quem pode abrir a ficha completa abre a gaveta (o Mestre qualquer uma,
   o jogador a própria). Rolagens saem pelas funções da Mesa; conjurar e as
   ações favoritas usam a ficha ativa, carregada sem sair do mapa.
   ========================================================================== */
(()=>{
'use strict';
if(window.__gaveta)return;window.__gaveta=true;

let el=null,quem='';
const extras=[];
const pode=ch=>!!ch&&!ch.npcLite&&(isGM6()||(ch.ownerId===uid3()&&ch._sheetAvailable!==false));
const emLuta=ch=>!!(camp3()?.combat?.active&&camp3().combat.phase==='active'&&TURN.actor===ch.id);

/* deixa o personagem como ficha ativa, sem trocar de tela (mesma barreira do loadCharacter) */
function ativa(ch){
  if(!pode(ch))return false;
  if(activeCharacterId!==ch.id){
    activeCharacterId=ch.id;data={...blank(),...clone(ch.data)};
    vocations=clone(ch.vocations||vocations);tracks=clone(ch.tracks||tracks);
    try{localStorage.setItem('tulpa-rpg-character',JSON.stringify(data))}catch(e){}
    render();
  }
  return true;
}
function pericias(ch){
  const src={data:dOf6(ch),vocations:ch.vocations||vocations,tracks:ch.tracks||tracks};
  return BASE_SKILLS.map(n=>{try{const c=skillCalc3(src,n,SKILL_ATTR[n]);return{n,b:(c.base||0)+(c.bonus||0),t:c.base||0}}catch(e){return{n,b:0,t:0}}})
    .filter(x=>x.t>0).sort((a,b)=>b.b-a.b||a.n.localeCompare(b.n,'pt-BR')).slice(0,10);
}
function conteudo(ch){
  const d=dOf6(ch),mx=dmax(d),m=E.computeMods(d);
  const foto=avOk(d.tokenAvatar)?d.tokenAvatar:avOk(d.avatar)?d.avatar:'';
  const rec=[['Vital','vital',mx.vt,'vt'],['Lucidez','lucidity',mx.luc,'luc'],['Essência','essence',mx.es,'es']].map(([n,k,max,cls])=>{
    const v=Number(d[k])||0,p=max?Math.max(0,Math.min(100,v/max*100)):0;
    return'<div class="gv-res"><span class="gv-rn">'+n+' <b>'+v+'/'+max+'</b></span><span class="pb-bar '+cls+'" aria-hidden="true"><i style="width:'+p+'%"></i></span><span class="gv-pm">'+
      [-5,-1,1,5].map(x=>'<button type="button" data-gvr="'+k+'|'+x+'" aria-label="'+n+' '+(x>0?'mais ':'menos ')+Math.abs(x)+'">'+(x>0?'+':'−')+Math.abs(x)+'</button>').join('')+'</span></div>';
  }).join('');
  const favs=(Array.isArray(d.macros)?d.macros:[]);
  const rotFav=f=>f.t==='skill'?f.id:f.t==='ritual'?(RITUALS.find(r=>r.id===f.id)||{}).name:(E.ensureInv(d).items.find(i=>i.id===f.id)||{}).name;
  const armas=E.quickWeapons(d).filter(i=>i.w);
  const rit=(d.knownRituals||[]).map(id=>RITUALS.find(r=>r.id===id)).filter(Boolean);
  const per=pericias(ch);
  const sec=(t,html)=>html?'<section><h4>'+t+'</h4>'+html+'</section>':'';
  return'<header><span class="gv-face">'+(foto?'<img src="'+foto+'" alt="">':'')+'</span><div><h3 id="gvT">'+esc(nm(ch))+'</h3><span class="sub">Estágio '+(d.stage||1)+' · Base '+E.defenseInfo(d).DB+' · Defesa '+E.defenseInfo(d).DF+'</span></div><button type="button" class="mp-x" data-gvx aria-label="Fechar a mini-ficha">✕</button></header>'+
    '<div class="gv-body">'+
    sec('Recursos',rec)+
    sec('Ações favoritas',favs.map((f,i)=>{const r=rotFav(f);return r?'<button type="button" class="btn small" data-gvf="'+i+'">★ '+esc(r)+'</button>':''}).join(''))+
    sec('Atributos',ATTR8.map(a=>'<button type="button" class="mesa-skill" data-gva="'+a+'"><b>'+a+'</b><small>'+attrDice6(d,a,m)+'d20</small></button>').join(''))+
    sec('Perícias principais',per.map(x=>'<button type="button" class="btn small" data-gvs="'+esc(x.n)+'">🎲 '+esc(x.n)+' <small>+'+x.b+'</small></button>').join('')+'<button type="button" class="btn small primary" data-gvall>Todas as perícias…</button>')+
    sec('Armas',armas.map(i=>'<button type="button" class="btn small" data-gvw="'+esc(i.id)+'">⚔ '+esc(i.name)+(i.mag?' <small class="'+(i.mag.cur?'':'gv-vazio')+'">'+i.mag.cur+'/'+i.mag.cap+'</small>':'')+'</button>').join(''))+
    sec('Rituais',rit.map(r=>'<button type="button" class="btn small" data-gvc="'+esc(r.id)+'">✦ '+esc(r.name)+'</button>').join(''))+
    extras.map(x=>{try{return sec(x.titulo,x.html(ch))}catch(e){return''}}).join('')+
    '<button type="button" class="btn small gv-full" data-gvfull>Abrir a ficha completa</button></div>';
}
function paint(){
  if(!el)return;
  const ch=charById(quem);
  if(!ch||!pode(ch)||viewKey()!=='hub:table'){fecha();return}
  const html=conteudo(ch);
  if(el.__h===html)return;el.__h=html;
  const sc=el.querySelector('.gv-body')?.scrollTop||0;
  const foco=document.activeElement&&el.contains(document.activeElement)?[...el.querySelectorAll('button')].indexOf(document.activeElement):-1;
  el.innerHTML=html;
  const b=el.querySelector('.gv-body');if(b)b.scrollTop=sc;
  if(foco>=0)el.querySelectorAll('button')[foco]?.focus({preventScroll:true});
}
const rola=p=>Promise.resolve(p).catch(e=>fail3('rolagem',e));
function clique(e){
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-gvx')){fecha(true);return}
  const ch=charById(quem);if(!ch||!pode(ch))return;
  const d=b.dataset;
  if(d.gvr){const[k,n]=d.gvr.split('|');adjustResource(ch.id,k,Number(n));setTimeout(paint,60);return}
  if(d.gva){rola(rollAttr6(ch,d.gva));return}
  if(d.gvs){rola(rollSkillAs6(ch,d.gvs));return}
  if(b.hasAttribute('data-gvall')){openRollPicker6(ch);return}
  if(d.gvw){
    const it=E.quickWeapons(dOf6(ch)).find(i=>i.id===d.gvw);if(!it)return;
    if(emLuta(ch)){startAttack(ch);setTimeout(()=>document.querySelector('#modalBody [data-w="'+CSS.escape(it.id)+'"]')?.click(),40);return}
    rola(rollSkillAs6(ch,it.w.skill));return;
  }
  if(d.gvc){if(ativa(ch))rola(Promise.resolve(castRitual(d.gvc)).then(paint));return}
  if(d.gvf){if(ativa(ch))rola(Promise.resolve(T3.favoritos.run(Number(d.gvf))).then(paint));return}
  if(b.hasAttribute('data-gvfull')){fecha();loadCharacter(ch.id);return}
  if(d.gvt)extras.forEach(y=>y.click?.(b,ch));
}
/* a gaveta ocupa a borda esquerda do mapa e acompanha o tamanho dele */
let ro=null;
function encaixaMapa(){
  if(!el)return;const r=$('mapStage')?.getBoundingClientRect();if(!r||!r.width)return;
  el.style.setProperty('--gv-l',Math.round(r.left)+'px');
  el.style.setProperty('--gv-t',Math.round(r.top)+'px');
  el.style.setProperty('--gv-b',Math.max(0,Math.round(innerHeight-r.bottom))+'px');
}
function abre(id){
  const ch=charById(id);
  if(!pode(ch)){toast('Você só pode abrir a sua própria mini-ficha.');return false}
  if(viewKey()!=='hub:table')return false;
  quem=id;
  if(!el){
    el=document.createElement('aside');el.id='fichaDrawer';el.setAttribute('role','dialog');el.setAttribute('aria-labelledby','gvT');
    el.addEventListener('click',clique);
    el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fecha(true)}});
    document.body.appendChild(el);
  }
  el.__h='';document.body.classList.add('gaveta-on');
  paint();encaixaMapa();
  const palco=$('mapStage');ro?.disconnect();
  if(palco&&window.ResizeObserver){ro=new ResizeObserver(encaixaMapa);ro.observe(palco)}
  el.querySelector('[data-gvx]')?.focus({preventScroll:true});
  return true;
}
let volta=null;
function fecha(foco){
  if(!el)return;
  ro?.disconnect();ro=null;el.remove();el=null;quem='';document.body.classList.remove('gaveta-on');
  if(foco)(volta&&volta.isConnected?volta:$('gvBtn'))?.focus?.({preventScroll:true});
}
function minha(){
  if(isGM6()){
    const t=MAP7.sel&&(M6.state.tokens||[]).find(x=>x.id===MAP7.sel);
    const ch=t&&charById(t.charId);if(ch&&!ch.npcLite)return ch;
    return T3.mesaSeats().players[0]?.ch||null;
  }
  return charById(M6.myChar)||chars3().find(c=>c.ownerId===uid3())||null;
}
/* botão na barra da Mesa */
function botao(){
  const bar=$('mesaBar');if(!bar)return;
  const velho=$('gvBtn');if(velho){T3.trabalho?.encaixa(velho,$('wsBtn')||$('mbMoreBtn60'));return}
  const b=document.createElement('button');b.type='button';b.id='gvBtn';b.className='btn small';
  b.innerHTML='<span aria-hidden="true">📋</span><span class="ws-l"> Mini-ficha</span>';
  b.setAttribute('aria-label','Mini-ficha');b.title='Mini-ficha sobre o mapa';
  b.onclick=()=>{if(el){fecha();return}const ch=minha();if(!ch){toast(isGM6()?'Selecione um token ou use o menu da Barra do Grupo.':'Você ainda não tem personagem nesta mesa.');return}volta=b;abre(ch.id)};
  T3.trabalho?T3.trabalho.encaixa(b,$('wsBtn')||$('mbMoreBtn60')):bar.appendChild(b);
}
const pinta=()=>{try{if(!camp3())return;botao();paint()}catch(e){console.warn('[gaveta]',e)}};
{const _l=layoutMesa6;layoutMesa6=function(){const out=_l.apply(this,arguments);pinta();return out};T3.mesaLayout=layoutMesa6}
onState6(pinta);
setInterval(()=>{if(!document.hidden)pinta()},1200);
M6.hooks.leave.push(()=>fecha());

T3.gaveta={open:id=>{volta=document.activeElement;return abre(id)},close:fecha,pode,get aberta(){return quem},add:x=>{if(!extras.some(y=>y.titulo===x.titulo))extras.push(x)},paint};
})();
