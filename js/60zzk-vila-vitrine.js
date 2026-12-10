/* ==========================================================================
   TULPA RPG — Vitrine do Perseus
   - Estante de troféus no quarto (taças dos conjuntos e conquistas, com quando
     e como cada uma veio).
   - Missões da Casa de Apostas, do quarto e do álbum.
   - Perseus reage ao que aconteceu há pouco (Casa, item novo, figurinha,
     primeira visita do dia), com falas locais: nada de IA nem rede.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.vitrine.
   ========================================================================== */
(()=>{
'use strict';
if(window.__vitrine)return;window.__vitrine=true;

/* ---------- missões novas ---------- */
const M=(id,t,g,k,n,r)=>{if(!MS30.some(q=>q.id===id))MS30.push({id,t,g,k,n,r})};
M('casa3','Faça 3 rodadas na Casa de Apostas','pet','casa',3,25);
M('pvp1','Dispute uma mesa da Casa de Apostas com alguém','pet','multi_casa',1,40);
M('decor2','Arrume 2 enfeites no quarto do Perseus','pet','decor',2,30);
M('card1','Consiga uma figurinha que você ainda não tinha','pet','card',1,30);

const prog=(k)=>{try{T3.diario?.progress(k,{g:'pet'})}catch(e){}};

/* ---------- o que mudou: item, figurinha, enfeite ---------- */
const recent=[];
const note=(k,v)=>{recent.unshift({k,v:String(v||''),at:Date.now()});recent.length=Math.min(recent.length,6)};
const snap=()=>{try{const x=x30();return{
  cards:Object.keys(x.cards||{}).filter(k=>x.cards[k]),
  mv:Object.keys(x.mv?.own||{}),on:Object.keys(x.mv?.on||{}),
  wear:['sk','ht','ac'].flatMap(c=>Object.keys(PET?.own?.[c]||{}).map(k=>c+':'+k))}}catch(e){return null}};
const _tx=petTx20;
petTx20=function(fn){
  let before=null,after=null;
  const out=_tx.call(this,function(){before=snap();const r=fn.apply(this,arguments);after=r===false?null:snap();return r});
  return Promise.resolve(out).then(v=>{
    try{
      if(before&&after){
        const novo=(a,b)=>b.filter(k=>!a.includes(k));
        const c=novo(before.cards,after.cards),w=novo(before.wear,after.wear),m=novo(before.mv,after.mv),on=novo(before.on,after.on);
        if(c.length){note('card',T3.col?.card(c[0])?.n||'');prog('card')}
        if(w.length){const[cat,k]=w[0].split(':');note('item',SHOP20[cat]?.items[k]?.n||'')}
        if(m.length)note('item',MV30[m[0]]?.n||'');
        if(on.length)prog('decor');
      }
    }catch(e){console.warn('[vitrine]',e)}
    return v;
  });
};
const _so=mgShowOver;
mgShowOver=function(res){
  const out=_so.apply(this,arguments);
  try{
    const mine=(res?.rows||[]).find(r=>r.u===uid3());
    if(mine&&MG.room?.casa&&(MG.room.players||[]).length>=2){prog('multi_casa');note(mine.w?'win':'lose','')}
  }catch(e){}
  return out;
};
/* rodadas da Casa: cada rodada nova no histórico conta uma vez */
let lastBet=Date.now();
function watchCasa(){
  try{
    const top=T3.casaApostas?.api?.().history()[0];
    if(top&&top.t>lastBet){lastBet=top.t;prog('casa');note(top.net>0?'win':'lose','')}
  }catch(e){}
}

/* ---------- estante de troféus ---------- */
const when=t=>new Date(t).toLocaleDateString('pt-BR');
function trophies(){
  const x=x30(),own=x.mv?.own||{},got=(typeof ARC!=='undefined'&&ARC.ach)||{};
  const cups=Object.entries(MV30).filter(([,m])=>m.cat==='trofeu'&&m.need).map(([k,m])=>({id:k,icon:own[k]?'🏆':'🔒',name:m.n,how:m.need,at:null,have:!!own[k]}));
  const feats=Object.entries(got).filter(([k])=>ACH[k]).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,16).map(([k,t])=>{const a=ACH[k];return{id:k,icon:a.ico||'🎖️',name:a.n||k,how:a.d||'',at:Number(t)>1e11?Number(t):null,have:true}});
  return{cups,feats,total:Object.keys(got).filter(k=>ACH[k]).length};
}
function shelf(body){
  const deco=body.querySelector('.o7-deco');if(!deco)return;
  const T=trophies(),all=[...T.cups,...T.feats];
  const sec=document.createElement('section');sec.className='pt-shop-sec pv-shelf';
  sec.innerHTML=`<h3>Estante de troféus <span class="sub">${T.cups.filter(c=>c.have).length} de ${T.cups.length} taças · ${T.total} conquista${T.total===1?'':'s'}</span></h3><div class="pv-grid" role="list">${all.map((t,i)=>`<span role="listitem"><button type="button" class="pv-cup${t.have?'':' off'}" data-vt="${i}" title="${esc(t.name+' · '+t.how+(t.at?' · em '+when(t.at):''))}" aria-label="${esc(t.name+(t.have?'':' (ainda não conquistado)'))}"><span aria-hidden="true">${esc(t.icon)}</span></button></span>`).join('')}</div><p class="pv-info" aria-live="polite">${all.length?'Toque num troféu para ver como e quando ele veio.':'Ainda vazia. Complete conjuntos no Álbum e conquistas no Arcade.'}</p>`;
  sec.querySelectorAll('[data-vt]').forEach(b=>b.onclick=()=>{
    const t=all[+b.dataset.vt];
    sec.querySelector('.pv-info').innerHTML=`<b>${esc(t.name)}</b> · ${esc(t.how)}${t.have?(t.at?` · conquistado em ${when(t.at)}`:' · conquistado'):' · ainda não conquistado'}`;
  });
  deco.append(sec);
}
if(typeof decoTab30==='function'){const _d=decoTab30;decoTab30=function(body){_d.apply(this,arguments);try{shelf(body)}catch(e){console.warn('[vitrine] estante',e)}}}

/* ---------- Perseus reage ---------- */
const FALAS={
  first:['Bom te ver! A Praça acordou agora.','Primeira visita do dia: eu estava esperando.','Chegou cedo. Já tem missão nova no Mural.'],
  win:['Você saiu ganhando na Casa. Guarda um pouco, vai.','Que mão! Eu vi daqui.','Vitória! Merece um petisco… pra mim.'],
  lose:['A Casa levou essa. Respira e volta depois.','Perder faz parte. Quer fazer um carinho pra compensar?','Hoje não foi. Os Óbolos voltam.'],
  item:['{v}? Ficou ótimo, quero ver no quarto.','Adorei {v}.','Novidade: {v}. Já me imaginei usando.'],
  card:['Figurinha nova: {v}!','{v} foi pro álbum. Está cada vez mais cheio.','Essa eu não tinha visto: {v}.']
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const day=()=>new Date().toLocaleDateString('pt-BR');
function line(){
  const k=`tulpa_vitrine_${uid3()||'eu'}`;
  let first=false;
  try{first=localStorage.getItem(k)!==day();if(first)localStorage.setItem(k,day())}catch(e){}
  const ev=recent.find(r=>Date.now()-r.at<15*60000&&!r.said);
  if(ev){ev.said=true;return pick(FALAS[ev.k]).replace('{v}',ev.v||'isso')}
  return first?pick(FALAS.first):'';
}
function bubble(text){
  const root=$('vilaRoot');if(!root||!text)return false;
  root.querySelector('.pv-say')?.remove();
  const b=document.createElement('button');b.type='button';b.className='pv-say';b.setAttribute('aria-label','Perseus diz: '+text+' (toque para fechar)');
  b.innerHTML=`<span aria-hidden="true">🐱</span><span>${esc(text)}</span>`;
  b.onclick=()=>b.remove();root.append(b);setTimeout(()=>b.remove(),7000);
  try{petSay20(text,6000)}catch(e){}
  return true;
}
let inVila=false,timer=0;
new MutationObserver(()=>{
  const on=document.body.classList.contains('vila-on');
  if(on===inVila)return;inVila=on;
  if(on)timer=setTimeout(()=>{try{bubble(line())}catch(e){console.warn('[vitrine] fala',e)}},900);
  else clearTimeout(timer);
}).observe(document.body,{attributes:true,attributeFilter:['class']});
setInterval(()=>{if(T3.casaApostas&&!document.hidden)watchCasa()},2500);
T3.vitrine={trophies,line,say:bubble,note,recent:()=>recent.slice()};
})();
