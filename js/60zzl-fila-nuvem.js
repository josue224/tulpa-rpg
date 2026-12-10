/* ==========================================================================
   TULPA RPG — Fila de salvamento das fichas
   Quando a gravação falha por falta de rede, a ficha fica guardada neste
   aparelho e é reenviada com espera crescente (2, 4, 8 … 60 s) e assim que a
   rede volta. Se a ficha mudou na nuvem nesse meio-tempo (outro aparelho ou o
   Mestre), nada é sobrescrito sem perguntar; a versão recusada fica em cópia.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.fila.
   ========================================================================== */
(()=>{
'use strict';
if(window.__filaNuvem)return;window.__filaNuvem=true;

const sb=()=>window.tulpaSupabase;
const uid=()=>window.tulpaCloudUser?.id||'';
const KEY=()=>'tulpa_fila_'+uid();
const BASE={};            /* ficha como a nuvem a tinha da última vez */
let timer=0,tries=0,busy=false,asking=false;

const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=sort(v[k]),o),{}):v;
const stable=v=>v==null?'':JSON.stringify(sort(JSON.parse(JSON.stringify(v))));
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY())||'{}')||{}}catch(e){return{}}};
const mem={};             /* reserva se o armazenamento estiver cheio */
const all=()=>({...load(),...mem});
function put(id,item){
  const o=load();
  if(item)o[id]=item;else delete o[id];
  delete mem[id];
  try{localStorage.setItem(KEY(),JSON.stringify(o))}catch(e){if(item)mem[id]=item}
  paint();
}
const count=()=>uid()?Object.keys(all()).length:0;

function paint(){
  const el=document.getElementById('syncStatus60');if(!el)return;
  const n=count(),v=n?String(n):null;
  if(el.getAttribute('data-fila')===v)return;
  if(v){el.setAttribute('data-fila',v);el.title=`${n} ficha(s) guardada(s) neste aparelho, esperando a rede.`}
  else el.removeAttribute('data-fila');
}
const say=m=>{try{toast(m)}catch(e){}};

/* erro que vale tentar de novo: rede, tempo esgotado, sessão vencida ou servidor fora */
function retryable(e){
  if(navigator.onLine===false)return true;
  const code=String(e?.code||''),msg=String(e?.message||e||'');
  if(code==='42501'||/row-level|permission denied|violates/i.test(msg))return false;
  return !code||/^(PGRST30[01]|57014|5\d\d)$/.test(code)||/fetch|network|timeout|timed out|load failed|abort|offline/i.test(msg);
}
function push(s){
  if(!uid()||!s?.id)return;
  const old=all()[s.id];
  put(s.id,{id:s.id,data:s.data,pub:s.pub,vocations:s.vocations,tracks:s.tracks,
    base:old?old.base:(BASE[s.id]??null),at:Date.now()});
  if(!old)say('Sem rede: a ficha ficou guardada neste aparelho e será enviada sozinha.');
  plan();
}
function plan(now){
  clearTimeout(timer);
  paint();
  if(!count())return;
  timer=setTimeout(flush,now?50:Math.min(60000,2000*2**Math.min(tries,5)));
}
async function send(item){
  const {data:row,error}=await sb().from('character_sheets').select('sheet_data').eq('character_id',item.id).maybeSingle();
  if(error)throw error;
  const server=row?stable(row.sheet_data):'';
  if(server&&server!==item.base&&server!==stable(item.data)){
    if(!T3.dlg||asking)return false;
    asking=true;
    const mine=await T3.dlg.confirm(`A ficha de ${item.data?.name||'um personagem'} mudou na nuvem depois da edição que ficou guardada aqui. Enviar a sua versão por cima?`,
      {titulo:'Duas versões da ficha',ok:'Enviar a minha',nao:'Ficar com a da nuvem',perigo:true});
    asking=false;
    if(!mine){
      try{localStorage.setItem(`tulpa_fila_bkp_${uid()}_${item.id}`,JSON.stringify(item))}catch(e){}
      put(item.id,null);BASE[item.id]=server;
      window.tulpaResyncCharacters?.();
      say('Fiquei com a versão da nuvem. A sua foi guardada em cópia neste aparelho.');
      return true;
    }
  }
  const now=new Date().toISOString();
  const a=await sb().from('characters').update({public_data:item.pub,updated_at:now}).eq('id',item.id);
  if(a.error)throw a.error;
  const b=await sb().from('character_sheets').upsert({character_id:item.id,sheet_data:item.data,vocations:item.vocations,tracks:item.tracks,updated_by:uid(),updated_at:now},{onConflict:'character_id'});
  if(b.error)throw b.error;
  BASE[item.id]=stable(item.data);
  if(all()[item.id]?.at===item.at)put(item.id,null); /* se editaram durante o envio, a nova fica na fila */
  window.tulpaResyncCharacters?.();
  say('Ficha guardada foi enviada para a nuvem.');
  return true;
}
async function flush(){
  if(busy||!uid()||!sb()||!count())return;
  if(navigator.onLine===false){plan();return}
  busy=true;let failed=false;
  for(const item of Object.values(all())){
    try{await send(item)}
    catch(e){
      console.warn('[fila] reenvio',e);
      if(retryable(e))failed=true;
      else{ /* recusa definitiva: guarda a cópia e para de insistir */
        try{localStorage.setItem(`tulpa_fila_bkp_${uid()}_${item.id}`,JSON.stringify(item))}catch(x){}
        put(item.id,null);say('A nuvem recusou uma ficha guardada. Ficou uma cópia neste aparelho.');
      }
    }
  }
  busy=false;
  tries=failed?tries+1:0;
  plan();
}
window.addEventListener('online',()=>{tries=0;plan(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&count()){tries=0;plan(true)}});

T3.fila={
  push,retryable,flush,count,paint,
  has:id=>!!uid()&&!!all()[id],
  saw(id,data){BASE[id]=stable(data)},
  sent(id,data){BASE[id]=stable(data);if(all()[id])put(id,null)},
  /* ao reler a nuvem: se ela não mudou, a tela continua com a edição que está na fila */
  loaded(id,server){
    const s=stable(server),item=uid()?all()[id]:null;
    BASE[id]=s;
    if(!item)return null;
    plan(true);
    return item.base===s?item.data:null;
  }
};
})();
