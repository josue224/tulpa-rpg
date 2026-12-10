/* ==========================================================================
   TULPA RPG — Mapa Tático 3.0 (por cima de js/21, js/23 e js/60zzg)
   - Zonas de gatilho secretas: retângulos que só o Mestre vê, ligados a uma
     anotação, cartão, som e revelação de névoa. Quando um personagem de
     jogador entra, o Mestre recebe um aviso discreto com botões. Guardadas só
     para o Mestre (chave 'gatilhos'): nunca vão para o estado da mesa.
   - Auras no token (t.au, só o Mestre grava) com raio em metros.
   - Rastro do turno em combate: pontilhado e distância total, em cada
     aparelho; zera quando o turno muda. Só informa: não limita movimento.
   - "Puxar câmera para cá": leva suavemente a visão de todos ao mesmo ponto.
   - Cenas prontas: clima + trilha + tom de cor + cartão em um clique.
   Nenhuma regra, colisão ou trava de turno muda.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.mapa3.
   ========================================================================== */
(()=>{
'use strict';
if(window.__mapa3)return;window.__mapa3=true;

const gm=()=>typeof isGM6==='function'&&isGM6();
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mapKey=()=>(M6.state.map&&M6.state.map.key)||'__grade';
const AURAS={uv:['UV','#a77bff','Feixe ultravioleta'],emf:['EMF','#ffb83d','Leitura EMF'],el:['Elemento','#5fd0ff','Aura do Elemento Base'],perigo:['Perigo','#ff4d4d','Zona de perigo']};
const ELC={'Fé':'#6fb8ff','Natureza':'#5fd07a','Inexistência':'#a98bff','Ilusão':'#f08ae8','Verdade':'#ffd36b'};
const M={zones:{},cid:'',alerts:[],inside:{},draw:null,trail:{id:'',pts:[]},tint:null,camAnim:0};
T3.mapa3=M;

/* ---------- registros do Mestre ---------- */
const BOX={},timers={};
const lsk=k=>'tulpa_m3_'+k+'_'+(camp3()?.id||'')+'_'+(uid3()||'');
async function load(key,empty){
  const cid=camp3()?.id;if(!gm()||!cid)return null;
  const k=cid+'|'+key;if(BOX[k])return BOX[k];
  let local=null;try{local=lsGet6(lsk(key),null)}catch(e){}
  let remote=null;
  if(M6.backend==='store'){try{remote=await stGet6(key)}catch(e){console.warn('[mapa3]',key,e);return local||empty()}}
  const v=!remote||(local&&(local.upd||0)>(remote.upd||0))?local:remote;
  return(BOX[k]=BOX[k]||v||empty());
}
function store(key,val){
  if(!gm()||!camp3())return;
  const cid=camp3().id;val.upd=Date.now();BOX[cid+'|'+key]=val;
  try{lsSet6(lsk(key),val)}catch(e){}
  clearTimeout(timers[key]);
  timers[key]=setTimeout(()=>{if(M6.backend==='store'&&camp3()?.id===cid&&gm())stPut6(key,key,val,[uid3()]).catch(e=>console.warn('[mapa3] salvar',key,e))},900);
}

/* ===================== zonas de gatilho ===================== */
const zlist=()=>M.zones[mapKey()]||[];
async function loadZones(){
  const cid=camp3()?.id;if(!gm()||!cid){M.zones={};M.cid='';return}
  if(M.cid===cid)return;M.cid=cid;M.zones={};
  const v=await load('gatilhos',()=>({maps:{}}));if(camp3()?.id!==cid||!v)return;
  M.zones=v.maps||{};M.inside={};mapDraw7();
}
const persistZones=()=>store('gatilhos',{maps:M.zones});
const clean=z=>({id:String(z.id||nid('z')),x:+z.x||0,y:+z.y||0,w:Math.max(1,+z.w||1),h:Math.max(1,+z.h||1),name:String(z.name||'Zona').slice(0,60),note:String(z.note||'').slice(0,300),
  card:String(z.card||'').slice(0,80),sfx:String(z.sfx||''),reveal:!!z.reveal,once:z.once!==false,done:!!z.done});
function addZone(z){
  if(!gm())return null;const k=mapKey(),c=clean(z);
  M.zones[k]=[...zlist(),c].slice(0,40);
  /* quem já está dentro não dispara na criação */
  M.inside[c.id]=new Set(inZone(c).map(t=>t.id));
  persistZones();mapDraw7();return c.id;
}
function editZone(id,patch){const k=mapKey(),L=zlist(),i=L.findIndex(z=>z.id===id);if(i<0)return false;if(patch)L[i]=clean({...L[i],...patch});else L.splice(i,1);M.zones[k]=L.slice();persistZones();mapDraw7();return true}
function isPlayerTok(t){
  if(!t||String(t.charId).startsWith('npc:'))return false;
  const ch=charById(t.charId);return!!ch&&!!ch.ownerId&&ch.ownerId!==gmUid7();
}
function inZone(z){
  return(M6.state.tokens||[]).filter(t=>{if(!isPlayerTok(t))return false;const p=pos10(t),cx=p.x+(t.s||1)/2,cy=p.y+(t.s||1)/2;return cx>=z.x&&cx<z.x+z.w&&cy>=z.y&&cy<z.y+z.h});
}
function checkZones(){
  if(!gm())return;
  for(const z of zlist()){
    const now=inZone(z),was=M.inside[z.id];
    M.inside[z.id]=new Set(now.map(t=>t.id));
    if(!was||(z.once&&z.done))continue;
    const novo=now.find(t=>!was.has(t.id));if(!novo)continue;
    if(z.once){z.done=true;persistZones()}
    alertZone(z,nm(charById(novo.charId)));
  }
}
S5.zonaAlerta=t=>{o5('sine',880,t,.12,{gain:.05,wet:.4});o5('sine',587,t+.14,.2,{gain:.05,wet:.4})};
function alertZone(z,who){
  fx5('zonaAlerta');
  let box=document.getElementById('m3Alerts');
  if(!box){box=document.createElement('div');box.id='m3Alerts';box.setAttribute('aria-live','polite');}
  const host=document.fullscreenElement||document.body;if(box.parentNode!==host)host.appendChild(box);
  const el=document.createElement('div');el.className='m3-alert';
  el.innerHTML=`<b>⚑ ${h(z.name)}</b><span>${h(who)} entrou.${z.note?' '+h(z.note):''}</span><div>${z.card?'<button type="button" class="btn small" data-a="card">🎬 Cartão</button>':''}${z.sfx?'<button type="button" class="btn small" data-a="sfx">🔊 Som</button>':''}${z.reveal?'<button type="button" class="btn small" data-a="fog">🌫 Revelar área</button>':''}<button type="button" class="btn small" data-a="x">Dispensar</button></div>`;
  el.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='card')T3.direcao?.cartao({title:z.card,sub:'',style:'cena'});
    else if(a==='sfx')T3.direcao?.som(z.sfx);
    else if(a==='fog')T3.mapa2?.fogRect([z.x,z.y],[z.x+z.w-1,z.y+z.h-1],true);
    else el.remove()};
  box.appendChild(el);while(box.children.length>4)box.firstChild.remove();
}
function zoneDialog(z,rect){
  const sons=(T3.direcao?.sons||[]).map(s=>`<option value="${s[0]}" ${z&&z.sfx===s[0]?'selected':''}>${h(s[1])}</option>`).join('');
  openModal('ZONA SECRETA',z?'Editar zona':'Nova zona',
    `<div class="field"><label for="m3n">Nome (só você vê)</label><input id="m3n" maxlength="60" value="${h(z?z.name:'')}" placeholder="Berçário"></div>
     <div class="field"><label for="m3t">Anotação para você</label><textarea id="m3t" rows="2" maxlength="300" placeholder="Choro na cabeça de quem entra">${h(z?z.note:'')}</textarea></div>
     <div class="field"><label for="m3c">Título do cartão de cena (opcional)</label><input id="m3c" maxlength="80" value="${h(z?z.card:'')}"></div>
     <div class="field"><label for="m3s">Som (opcional)</label><select id="m3s"><option value="">Nenhum</option>${sons}</select></div>
     <label class="mc-check"><input type="checkbox" id="m3r" ${z&&z.reveal?'checked':''}> Oferecer revelar a névoa da área</label>
     <label class="mc-check"><input type="checkbox" id="m3o" ${!z||z.once?'checked':''}> Avisar só uma vez</label>
     ${z?'<button type="button" class="btn small" id="m3del">Excluir zona</button>':''}`,
    z?'Salvar':'Criar zona',()=>{
      const p={name:$('m3n').value.trim()||'Zona',note:$('m3t').value.trim(),card:$('m3c').value.trim(),sfx:$('m3s').value,reveal:$('m3r').checked,once:$('m3o').checked,done:false};
      if(z)editZone(z.id,p);else addZone({...rect,...p});closeModal();
    });
  const del=$('m3del');if(del)del.onclick=()=>{editZone(z.id,null);closeModal()};
}
function zonesPanel(){
  if(!gm())return;
  openModal('ZONAS SECRETAS','Gatilhos deste mapa',
    `<p class="sub">Só você vê. Quando um personagem de jogador entra, aparece um aviso para você.</p>
     <ul class="mc-fitas">${zlist().map(z=>`<li><span><b>${h(z.name)}</b>${z.once&&z.done?' · já disparou':''}</span><span><button type="button" class="btn small" data-z-edit="${h(z.id)}">✎</button>${z.once&&z.done?`<button type="button" class="btn small" data-z-arm="${h(z.id)}">Rearmar</button>`:''}</span></li>`).join('')||'<li class="empty">Nenhuma zona neste mapa.</li>'}</ul>`,
    '＋ Desenhar zona no mapa',()=>{closeModal();M.draw={};toast('Arraste sobre o mapa para marcar a zona.')});
  $('modalBody').querySelectorAll('[data-z-edit]').forEach(b=>b.onclick=()=>zoneDialog(zlist().find(z=>z.id===b.dataset.zEdit)));
  $('modalBody').querySelectorAll('[data-z-arm]').forEach(b=>b.onclick=()=>{editZone(b.dataset.zArm,{done:false});zonesPanel()});
}
M.addZone=addZone;M.zonesNow=zlist;M.check=checkZones;M.panel=zonesPanel;

/* ===================== auras ===================== */
function setAura(tokId,kind,meters){
  if(!gm())return false;
  const toks=(M6.state.tokens||[]).map(t=>{if(t.id!==tokId)return t;const nx={...t};if(AURAS[kind])nx.au={k:kind,r:Math.max(.5,Math.min(30,+meters||3))};else delete nx.au;return nx});
  setState6({tokens:toks});mapDraw7();return true;
}
M.setAura=setAura;
const auraColor=t=>{if(t.au.k==='el'){const ch=charById(t.charId);return ELC[ch?.data?.baseElement]||AURAS.el[1]}return AURAS[t.au.k][1]};
function auraDialog(){
  if(!gm())return;
  const toks=(M6.state.tokens||[]);if(!toks.length){toast('Não há tokens no mapa.');return}
  const sel=MAP7.sel&&toks.some(t=>t.id===MAP7.sel)?MAP7.sel:toks[0].id;
  openModal('AURA DE TOKEN','Auras e áreas',
    `<div class="field"><label for="m3tk">Token</label><select id="m3tk">${toks.map(t=>`<option value="${h(t.id)}" ${t.id===sel?'selected':''}>${h(nm(charById(t.charId))||'Token')}${t.au?' · '+AURAS[t.au.k]?.[0]:''}</option>`).join('')}</select></div>
     <div class="field"><label for="m3k">Aura</label><select id="m3k"><option value="">Nenhuma</option>${Object.entries(AURAS).map(([k,a])=>`<option value="${k}">${a[2]}</option>`).join('')}</select></div>
     <div class="field"><label for="m3rr">Raio em metros</label><input id="m3rr" type="number" min="0.5" max="30" step="0.5" value="3"></div>`,
    'Aplicar',()=>{setAura($('m3tk').value,$('m3k').value,$('m3rr').value);closeModal()});
  const sync=()=>{const t=toks.find(q=>q.id===$('m3tk').value);$('m3k').value=t?.au?.k||'';$('m3rr').value=t?.au?.r||3};
  $('m3tk').onchange=sync;sync();
}

/* ===================== rastro do turno ===================== */
const turnTok=()=>{
  try{if(typeof lock26!=='function'||!lock26())return null;const c=cur14();return c?(M6.state.tokens||[]).find(t=>t.charId===c.id)||null:null}catch(e){return null}
};
function track(){
  const t=turnTok(),T=M.trail;
  if(!t){T.id='';T.pts=[];return}
  const p=pos10(t),pt=[p.x+(t.s||1)/2,p.y+(t.s||1)/2];
  if(T.id!==t.id){T.id=t.id;T.pts=[pt];return}
  const last=T.pts[T.pts.length-1];
  if(Math.hypot(pt[0]-last[0],pt[1]-last[1])>=.2&&T.pts.length<600)T.pts.push(pt);
}
const trailMeters=()=>{const g=mapCfg7(),P=M.trail.pts;let d=0;for(let i=1;i<P.length;i++)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return d*g.mpc};
M.trailMeters=trailMeters;

/* ===================== desenho ===================== */
function paint(x,v){
  const g=mapCfg7(),W=(cx,cy)=>w2s7(v,g.ox+cx*g.cell,g.oy+cy*g.cell),u=g.cell*v.s;
  for(const t of M6.state.tokens||[]){
    if(!t.au||!AURAS[t.au.k])continue;
    if(!gm()&&typeof mapTokVisible7==='function'&&!mapTokVisible7(t))continue;
    const p=pos10(t),[sx,sy]=W(p.x+(t.s||1)/2,p.y+(t.s||1)/2),r=t.au.r/g.mpc*u,col=auraColor(t);
    x.save();x.globalAlpha=.16;x.fillStyle=col;x.beginPath();x.arc(sx,sy,r,0,Math.PI*2);x.fill();x.globalAlpha=.85;x.strokeStyle=col;x.lineWidth=2;if(t.au.k==='perigo')x.setLineDash([8,5]);x.stroke();x.restore();
  }
  track();
  const P=M.trail.pts;
  if(P.length>1){
    x.save();x.setLineDash([2,7]);x.lineCap='round';x.lineWidth=4;x.strokeStyle='#ffe08a';x.beginPath();P.forEach((q,i)=>{const[sx,sy]=W(q[0],q[1]);i?x.lineTo(sx,sy):x.moveTo(sx,sy)});x.stroke();
    const[ex,ey]=W(...P[P.length-1]),label=trailMeters().toFixed(1).replace('.',',')+' m';
    x.setLineDash([]);x.font='bold 13px system-ui';const w=x.measureText(label).width+12;x.fillStyle='rgba(15,10,22,.88)';x.fillRect(ex-w/2,ey+u*.55,w,20);x.fillStyle='#ffe08a';x.textAlign='center';x.textBaseline='middle';x.fillText(label,ex,ey+u*.55+10);x.restore();
  }
  if(gm()){
    for(const z of zlist()){const[sx,sy]=W(z.x,z.y);x.save();x.setLineDash([6,5]);x.lineWidth=2;x.strokeStyle=z.once&&z.done?'rgba(180,180,190,.7)':'rgba(255,92,200,.95)';x.fillStyle=z.once&&z.done?'rgba(150,150,160,.07)':'rgba(255,92,200,.10)';x.fillRect(sx,sy,z.w*u,z.h*u);x.strokeRect(sx,sy,z.w*u,z.h*u);x.setLineDash([]);x.font='bold 12px system-ui';x.fillStyle='#fff';x.strokeStyle='rgba(0,0,0,.8)';x.lineWidth=3;x.textAlign='left';x.textBaseline='top';x.strokeText('⚑ '+z.name,sx+4,sy+4);x.fillText('⚑ '+z.name,sx+4,sy+4);x.restore()}
    if(M.draw&&M.draw.a){const a=M.draw.a,b=M.draw.b,[sx,sy]=W(Math.min(a[0],b[0]),Math.min(a[1],b[1]));x.save();x.setLineDash([6,5]);x.lineWidth=2;x.strokeStyle='#ff5cc8';x.strokeRect(sx,sy,(Math.abs(a[0]-b[0])+1)*u,(Math.abs(a[1]-b[1])+1)*u);x.restore()}
  }
}
const _mp=mapPaint7;
mapPaint7=function(){
  _mp.apply(this,arguments);
  const x=MAP7.x;if(!x||!MAP7.cv?.isConnected)return;
  try{paint(x,mapView7())}catch(e){console.warn('[M3] desenho',e)}
};
const _td=tacDown10;
tacDown10=function(e,p){
  if(M.draw&&gm()&&e.button===0){
    const cell=q=>{const g=mapCfg7(),[cx,cy]=mapCellAt7(q.wx,q.wy);return[Math.max(0,Math.min(g.cols-1,cx)),Math.max(0,Math.min(g.rows-1,cy))]};
    const a=cell(p);M.draw={a,b:a};
    MAP7.drag={kind:'ext',ext:{move(q){if(M.draw){M.draw.b=cell(q);mapDraw7()}},up(q){const b=cell(q);M.draw=null;mapDraw7();zoneDialog(null,{x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0])+1,h:Math.abs(a[1]-b[1])+1})},cancel(){M.draw=null;mapDraw7()}}};
    mapDraw7();return true;
  }
  return _td.apply(this,arguments);
};

/* ===================== câmera ===================== */
function flyTo(c){
  const x=Math.max(0,Math.min(1,+c.x)),y=Math.max(0,Math.min(1,+c.y)),z=Math.max(.3,Math.min(6,+c.z||1));
  if(!isFinite(x+y+z))return;
  cancelAnimationFrame(M.camAnim);MAP7.target=null;
  const from={...MAP7.cam},t0=performance.now(),dur=quieto()?0:900;
  (function step(){
    const k=dur?Math.min(1,(performance.now()-t0)/dur):1,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    MAP7.cam.x=from.x+(x-from.x)*e;MAP7.cam.y=from.y+(y-from.y)*e;MAP7.cam.z=from.z+(z-from.z)*e;mapDraw7();
    if(k<1)M.camAnim=requestAnimationFrame(step);
  })();
}
function pullCamera(tokId){
  if(!gm())return false;
  let c={x:MAP7.cam.x,y:MAP7.cam.y,z:MAP7.cam.z};
  const t=tokId&&(M6.state.tokens||[]).find(q=>q.id===tokId);
  if(t){const g=mapCfg7(),{W,H}=mapWorld7(),p=pos10(t);c={x:(g.ox+(p.x+(t.s||1)/2)*g.cell)/W,y:(g.oy+(p.y+(t.s||1)/2)*g.cell)/H,z:Math.max(1.6,c.z)};
    /* um token oculto não vira destino para os jogadores */
    if(typeof t.hid!=='undefined'&&t.hid){toast('Esse token está oculto: a câmera dos jogadores não foi movida.');return false}
    flyTo(c)}
  cast6({t:'cam',k:mapKey(),c});toast('🎥 Câmera dos jogadores puxada.');return true;
}
M.pull=pullCamera;M.flyTo=flyTo;
onCast6(p=>{
  if(!p||p.from!==gmUid7()||p.from===uid3()||p.t!=='cam'||!p.c||p.k!==mapKey())return;
  flyTo(p.c);toast('🎥 O Mestre mostrou um ponto do mapa.');
});

/* ===================== cenas prontas ===================== */
const TINTS=[['','Sem tom'],['sangue','Vermelho sangue'],['gelo','Azul gelo'],['toxico','Verde tóxico'],['sepia','Sépia antigo'],['violeta','Violeta do Véu']];
const tintId=()=>{const t=M6.state&&M6.state.tint;return t&&TINTS.some(q=>q[0]===t)?t:''};
function paintTint(){
  const st=MAP7.stage;if(!st||!MAP7.cv||MAP7.cv.parentNode!==st)return;
  const id=(typeof prefs!=='undefined'&&prefs.climaOff)?'':tintId();
  if(M.tint&&(!M.tint.isConnected||M.tint.parentNode!==st))M.tint=null;
  if(!id){if(M.tint){M.tint.remove();M.tint=null}return}
  if(!M.tint){M.tint=document.createElement('div');M.tint.setAttribute('aria-hidden','true');st.insertBefore(M.tint,MAP7.cv.nextSibling)}
  const cls='m3-tint m3-t-'+id;if(M.tint.className!==cls)M.tint.className=cls;
}
const scenes=async()=>{const v=await load('cenas',()=>({list:[]}));return v&&Array.isArray(v.list)?v.list:[]};
async function saveScene(s){
  if(!gm())return null;const v=await load('cenas',()=>({list:[]}));if(!v)return null;
  const c={id:s.id||nid('s'),name:String(s.name||'Cena').slice(0,50),clima:String(s.clima||''),tint:TINTS.some(q=>q[0]===s.tint)?s.tint:'',amb:String(s.amb||''),title:String(s.title||'').slice(0,80),sub:String(s.sub||'').slice(0,160),style:String(s.style||'cena')};
  v.list=[c,...(v.list||[]).filter(q=>q.id!==c.id)].slice(0,30);store('cenas',v);return c.id;
}
function applyScene(c){
  if(!gm()||!c)return false;
  setState6({tint:c.tint||null});paintTint();
  T3.direcao?.clima(c.clima||'',!c.amb);
  if(c.amb&&typeof playAmbient6==='function')playAmbient6(c.amb);
  if(c.title)T3.direcao?.cartao({title:c.title,sub:c.sub,style:c.style});
  toast(`🎞 Cena “${c.name}” aplicada.`);return true;
}
M.saveScene=saveScene;M.scenes=scenes;M.apply=async id=>applyScene((await scenes()).find(s=>s.id===id));M.applyScene=applyScene;
async function scenesPanel(editId){
  if(!gm())return;
  const L=await scenes(),c=L.find(s=>s.id===editId)||null;
  const climas=(T3.direcao?.climas||[]).map(k=>`<option value="${k[0]}" ${c&&c.clima===k[0]?'selected':''}>${h(k[1])}</option>`).join('');
  const ambs=[['','A do clima'],['rain','Chuva e trovões'],['noir','Investigação noir'],['terror','Tensão e terror'],['combat','Combate pulsante'],['sanct','Santuário místico']];
  openModal('CENAS PRONTAS','Clima, trilha, cor e cartão em um clique',
    `<ul class="mc-fitas">${L.map(s=>`<li><span><b>${h(s.name)}</b></span><span><button type="button" class="btn small primary" data-s-go="${h(s.id)}">▶ Aplicar</button><button type="button" class="btn small" data-s-edit="${h(s.id)}">✎</button><button type="button" class="btn small" data-s-del="${h(s.id)}" aria-label="Excluir a cena ${h(s.name)}">🗑</button></span></li>`).join('')||'<li class="empty">Nenhuma cena salva.</li>'}</ul>
     <h3>${c?'Editar cena':'Nova cena'}</h3>
     <div class="field"><label for="sc_n">Nome</label><input id="sc_n" maxlength="50" value="${h(c?c.name:'')}" placeholder="Porão alagado"></div>
     <div class="field"><label for="sc_c">Clima</label><select id="sc_c">${climas}</select></div>
     <div class="field"><label for="sc_a">Trilha</label><select id="sc_a">${ambs.map(([v,n])=>`<option value="${v}" ${c&&c.amb===v?'selected':''}>${n}</option>`).join('')}</select></div>
     <div class="field"><label for="sc_t">Tom de cor</label><select id="sc_t">${TINTS.map(([v,n])=>`<option value="${v}" ${c&&c.tint===v?'selected':''}>${n}</option>`).join('')}</select></div>
     <div class="field"><label for="sc_h">Cartão de abertura (opcional)</label><input id="sc_h" maxlength="80" value="${h(c?c.title:'')}"></div>
     <div class="field"><label for="sc_s">Linha de baixo do cartão</label><input id="sc_s" maxlength="160" value="${h(c?c.sub:'')}"></div>`,
    c?'Salvar cena':'Criar cena',async()=>{
      const name=$('sc_n').value.trim();if(!name){toast('Dê um nome à cena.');$('sc_n').focus();return}
      await saveScene({id:c?c.id:'',name,clima:$('sc_c').value,amb:$('sc_a').value,tint:$('sc_t').value,title:$('sc_h').value.trim(),sub:$('sc_s').value.trim()});scenesPanel();
    });
  $('modalBody').querySelectorAll('[data-s-go]').forEach(b=>b.onclick=()=>{const s=L.find(q=>q.id===b.dataset.sGo);closeModal();applyScene(s)});
  $('modalBody').querySelectorAll('[data-s-edit]').forEach(b=>b.onclick=()=>scenesPanel(b.dataset.sEdit));
  $('modalBody').querySelectorAll('[data-s-del]').forEach(b=>b.onclick=async()=>{const s=L.find(q=>q.id===b.dataset.sDel);if(!await T3.dlg.confirm(`Excluir a cena “${s.name}”?`,{ok:'Excluir',perigo:true}))return;const v=await load('cenas',()=>({list:[]}));v.list=v.list.filter(q=>q.id!==s.id);store('cenas',v);scenesPanel()});
}

/* ===================== botão na barra do mapa (Mestre) ===================== */
/* um só botão na barra: nada flutua sobre as casas do mapa */
function menu(){
  if(!gm())return;
  const opts=[['cenas','🎞 Cenas prontas'],['zonas','⚑ Zonas secretas'],['aura','◎ Auras de token'],['cam','🎥 Puxar câmera para cá'],['foco','🎯 Puxar para o token selecionado'],['relogio','◔ Novo relógio de progresso'],['fita','📼 Gravador K7']];
  openModal('FERRAMENTAS DE CENA','Mapa 3.0',`<div class="m3-menu">${opts.map(([k,n])=>`<button type="button" class="btn" data-m3="${k}">${n}</button>`).join('')}</div>`,'Fechar',()=>closeModal());
  $('modalBody').querySelectorAll('[data-m3]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.m3;closeModal();
    if(k==='cenas')scenesPanel();else if(k==='zonas')zonesPanel();else if(k==='aura')auraDialog();else if(k==='cam')pullCamera();
    else if(k==='relogio')T3.relogios?.novo();else if(k==='fita')T3.fita?.open();
    else if(MAP7.sel)pullCamera(MAP7.sel);else toast('Toque num token primeiro.');
  });
}
function botao(){
  const box=$('mapTools');if(!box)return;
  const b=box.querySelector('.m3-open');
  if(!gm()){b&&b.remove();return}
  if(b)return;
  const n=document.createElement('button');n.type='button';n.className='mt-btn m3-open';n.textContent='🎞';n.title='Ferramentas de cena (zonas, auras, câmera, cenas, relógios, K7)';n.setAttribute('aria-label',n.title);n.onclick=menu;
  (box.querySelector('.mt-row')||box).appendChild(n);
}
{const _mt=mapTools7;mapTools7=function(){const out=_mt.apply(this,arguments);try{botao()}catch(e){}return out}}
M.menu=menu;
M.scenesPanel=scenesPanel;M.auraDialog=auraDialog;

let lastSig='';
onState6(()=>{loadZones();setTimeout(()=>{try{checkZones();paintTint();botao()}catch(e){console.warn('[M3]',e)}},60)});
setInterval(()=>{try{
  if(!camp3())return;loadZones();botao();paintTint();
  /* posições ao vivo (arrasto) também contam para zonas e rastro */
  const sig=(M6.state.tokens||[]).map(t=>{const p=pos10(t);return t.id+':'+p.x.toFixed(1)+','+p.y.toFixed(1)}).join('|');
  if(sig!==lastSig){lastSig=sig;checkZones();if(turnTok())mapDraw7()}
}catch(e){}},400);
})();
