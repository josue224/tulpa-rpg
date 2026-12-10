/* ==========================================================================
   TULPA RPG — Mapa Tático 2.0
   Por cima do mapa que já existe (js/21 e js/23), sem tocar nas regras:
   - névoa por retângulo e "Revelar tudo";
   - luz presa ao token (t.lr, em metros; só o Mestre grava): abre a névoa;
   - moldes de área (linha, círculo, cone) com contorno nos tokens dentro;
   - pings animados de qualquer pessoa da mesa;
   - lista das barricadas do mapa (Mestre) e coleta rápida de itens no chão.
   Moldes e pings são avisos efêmeros no canal da mesa: nada é gravado.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.mapa2.
   ========================================================================== */
(()=>{
'use strict';
if(window.__mapa2)return;window.__mapa2=true;

const M={rect:false,box:null,shape:'circ',fov:90,share:true,tpls:{},pings:[],lastPing:0,lastCast:0,floor:null};
T3.mapa2=M;

const meKey=()=>uid3()||'eu';
const num=v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e6;
const COLORS=['#5fd0ff','#7ee081','#ff9be0','#c7a2ff','#ff9a52','#7ff3d3','#ff7b7b','#b8e04a'];
function colorOf(uid){
  if(uid&&uid===gmUid7())return'#ffd36b';
  let h=0;for(const c of String(uid||''))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length];
}
/* o nome vem do que este aparelho sabe, nunca do aviso recebido */
function nameOf(uid){
  if(!uid||uid===gmUid7())return uid?'Mestre':'';
  const t=(M6.state.tokens||[]).find(q=>charById(q.charId)?.ownerId===uid),ch=t&&charById(t.charId);
  return ch?nm(ch):'Jogador';
}
const lightPx=t=>{const g=mapCfg7();return(Number(t.lr)||0)/g.mpc*g.cell};

/* ===================== luz presa ao token ===================== */
function lights(isM){
  const out=[];
  (M6.state.tokens||[]).forEach(t=>{
    if(!(Number(t.lr)>0)||(!isM&&t.npc?.hid))return;
    const [cx,cy]=tokCenter10(t),R=lightPx(t);
    out.push({t,cx,cy,r:R,poly:visPoly10(cx,cy,0,TAU10,R),ox:cx,oy:cy,soft:true});
  });
  return out;
}
const _fv=fogVision7;
fogVision7=function(fx,v,isM){
  _fv.apply(this,arguments);
  try{lights(isM).forEach(o=>lightCut10(fx,v,o,isM?.55:1))}catch(e){console.warn('[M2] luz',e)}
};
const _fs=fogSeen7;
fogSeen7=function(t){
  if(_fs.apply(this,arguments))return true;
  try{const [x,y]=tokCenter10(t);return lights(false).some(o=>inPoly10(x,y,o.poly))}catch(e){return false}
};
function setLight(id,m){
  if(!isGM6())return false;
  const v=Math.max(0,Math.min(60,Number(m)||0));
  setState6({tokens:(M6.state.tokens||[]).map(t=>{if(t.id!==id)return t;const n={...t};if(v)n.lr=v;else delete n.lr;return n})});
  mapDraw7();return true;
}
function lightAllies(m){
  if(!isGM6())return false;
  let n=0;
  setState6({tokens:(M6.state.tokens||[]).map(t=>{const ch=charById(t.charId);if(!ch||!ch.ownerId||gmChar6(ch))return t;n++;const o={...t};if(m)o.lr=m;else delete o.lr;return o})});
  toast(n?(m?`🔆 Luz de ${m} m em ${n} token${n>1?'s':''} aliado${n>1?'s':''}.`:'Luz dos aliados apagada.'):'Não há token de jogador neste mapa.');
  mapDraw7();return true;
}
M.setLight=setLight;M.lightAllies=lightAllies;

/* ===================== névoa: retângulo e revelar tudo ===================== */
function fogRect(a,b,reveal){
  if(!isGM6())return false;
  const g=mapCfg7(),set=new Set(M6.state.fog?.open||[]);
  const x0=Math.max(0,Math.min(a[0],b[0])),x1=Math.min(g.cols-1,Math.max(a[0],b[0])),y0=Math.max(0,Math.min(a[1],b[1])),y1=Math.min(g.rows-1,Math.max(a[1],b[1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=y*g.cols+x;reveal?set.add(k):set.delete(k)}
  setState6({fog:{on:true,open:[...set].sort((p,q)=>p-q)}});mapDraw7();return true;
}
function revealAll(){
  if(!isGM6())return false;
  const g=mapCfg7(),n=g.cols*g.rows;
  setState6({fog:{on:true,open:Array.from({length:n},(_,i)=>i)}});mapDraw7();return true;
}
M.fogRect=fogRect;M.revealAll=revealAll;

/* ===================== moldes de área ===================== */
/* geometria em coordenadas do mapa: o mesmo teste desenha o contorno em todos os aparelhos */
function insideShape(tp,x,y){
  const g=mapCfg7(),dx=tp.bx-tp.ax,dy=tp.by-tp.ay,len=Math.hypot(dx,dy),px=x-tp.ax,py=y-tp.ay;
  if(tp.s==='circ')return Math.hypot(px,py)<=len+1;
  if(len<1)return false;
  const along=(px*dx+py*dy)/len,side=Math.abs(px*dy-py*dx)/len;
  if(tp.s==='line')return along>=-g.cell*.25&&along<=len+1&&side<=g.cell*.5;
  const ang=Math.acos(Math.max(-1,Math.min(1,along/(Math.hypot(px,py)||1))));
  return along>0&&Math.hypot(px,py)<=len+1&&ang<=(tp.f||90)*Math.PI/360+1e-3;
}
function targets(tp){
  return(M6.state.tokens||[]).filter(t=>{
    if(!mapTokVisible7(t))return false;
    const [cx,cy]=tokCenter10(t);
    /* o token na origem de um cone ou de uma linha é quem lança, não alvo */
    return insideShape(tp,cx,cy);
  });
}
function distLabel(tp){
  const g=mapCfg7(),cells=Math.hypot(tp.bx-tp.ax,tp.by-tp.ay)/g.cell,m=Math.round(cells*g.mpc*2)/2,q=Math.round(cells*10)/10,n=targets(tp).length;
  return`${m.toLocaleString('pt-BR')} m · ${q.toLocaleString('pt-BR')} quadrado${q===1?'':'s'}${n?` · ${n} alvo${n>1?'s':''}`:''}`;
}
function sendTpl(tp,force){
  if(!M.share)return;
  const now=Date.now();if(!force&&now-M.lastCast<110)return;M.lastCast=now;
  cast6(tp?{t:'tpl',s:tp.s,ax:+tp.ax.toFixed(1),ay:+tp.ay.toFixed(1),bx:+tp.bx.toFixed(1),by:+tp.by.toFixed(1),f:tp.f}:{t:'tpl',off:1});
}
function setTpl(tp){
  if(tp)M.tpls[meKey()]={...tp,at:Date.now(),from:uid3()};else delete M.tpls[meKey()];
  mapDraw7();
}
function clearTpl(){if(M.tpls[meKey()]){setTpl(null);sendTpl(null,true)}}
M.measure=(s,ax,ay,bx,by,f)=>{const tp={s,ax,ay,bx,by,f:f||M.fov};setTpl(tp);sendTpl(tp,true);return targets(tp).map(t=>t.id)};
M.clear=()=>{clearTpl();if(isGM6()){M.tpls={};mapDraw7()}};
onCast6(p=>{
  if(p.t!=='tpl'||!p.from||p.from===uid3())return;
  if(p.off){delete M.tpls[p.from];mapDraw7();return}
  if(!['circ','cone','line'].includes(p.s)||![p.ax,p.ay,p.bx,p.by].every(num))return;
  M.tpls[p.from]={s:p.s,ax:p.ax,ay:p.ay,bx:p.bx,by:p.by,f:p.f===60?60:90,at:Date.now(),from:p.from};
  mapDraw7();
});
function tagAt(x,v,sx,sy,text,col){
  x.font='700 13px "IBM Plex Sans",system-ui,sans-serif';
  const w=x.measureText(text).width+16,lx=Math.max(4,Math.min(v.cw-w-4,sx+12)),ly=Math.max(4,Math.min(v.ch-28,sy-30));
  x.fillStyle='rgba(16,12,10,.9)';x.beginPath();x.roundRect?x.roundRect(lx,ly,w,23,7):x.rect(lx,ly,w,23);x.fill();
  x.lineWidth=1.5;x.strokeStyle=col;x.stroke();x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';x.fillText(text,lx+8,ly+12);
}
function paintTpls(x,v){
  const now=Date.now(),g=mapCfg7();
  Object.entries(M.tpls).forEach(([k,tp])=>{
    if(now-tp.at>120000){delete M.tpls[k];return}
    const col=colorOf(tp.from),[ax,ay]=w2s7(v,tp.ax,tp.ay),[bx,by]=w2s7(v,tp.bx,tp.by),len=Math.hypot(bx-ax,by-ay),ang=Math.atan2(by-ay,bx-ax);
    x.save();
    x.beginPath();
    if(tp.s==='circ')x.arc(ax,ay,len,0,Math.PI*2);
    else if(tp.s==='cone'){const h=(tp.f||90)*Math.PI/360;x.moveTo(ax,ay);x.arc(ax,ay,len,ang-h,ang+h);x.closePath()}
    else{const w=g.cell*v.s/2,nx=-Math.sin(ang)*w,ny=Math.cos(ang)*w;x.moveTo(ax+nx,ay+ny);x.lineTo(bx+nx,by+ny);x.lineTo(bx-nx,by-ny);x.lineTo(ax-nx,ay-ny);x.closePath()}
    x.globalAlpha=.2;x.fillStyle=col;x.fill();x.globalAlpha=1;
    x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.55)';x.stroke();x.lineWidth=2;x.strokeStyle=col;x.setLineDash([8,5]);x.stroke();x.setLineDash([]);
    targets(tp).forEach(t=>{
      const [cx,cy]=tokCenter10(t),[sx,sy]=w2s7(v,cx,cy),r=(t.s||1)*g.cell*v.s/2+3;
      x.beginPath();x.arc(sx,sy,r,0,Math.PI*2);x.lineWidth=5;x.strokeStyle='rgba(0,0,0,.6)';x.stroke();x.lineWidth=2.5;x.strokeStyle=col;x.stroke();
    });
    const who=tp.from&&tp.from!==uid3()?nameOf(tp.from)+' · ':'';
    tagAt(x,v,bx,by,who+distLabel(tp),col);
    x.restore();
  });
}

/* ===================== pings ===================== */
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function addPing(wx,wy,from){
  M.pings.push({wx,wy,from,t0:performance.now(),col:colorOf(from),name:from===uid3()?'Você':nameOf(from)});
  if(M.pings.length>12)M.pings.shift();
  try{fx5('mping')}catch(e){}
  mapDraw7();
}
function ping(wx,wy){
  if(!num(wx)||!num(wy)||Date.now()-M.lastPing<600)return false;
  M.lastPing=Date.now();
  cast6({t:'mping',x:+wx.toFixed(1),y:+wy.toFixed(1)});addPing(wx,wy,uid3());return true;
}
M.ping=ping;
const heard={};
onCast6(p=>{
  if(p.t!=='mping'||!p.from||p.from===uid3()||!num(p.x)||!num(p.y))return;
  if(Date.now()-(heard[p.from]||0)<400)return;heard[p.from]=Date.now();
  addPing(p.x,p.y,p.from);
});
if(typeof S5==='object'&&S5&&!S5.mping)S5.mping=t=>{o5('sine',880,t,.18,{gain:.05,wet:.4});o5('sine',1320,t+.09,.24,{gain:.045,wet:.5})};
function paintPings(x,v){
  const now=performance.now(),still=calm();
  M.pings=M.pings.filter(p=>now-p.t0<2600);
  M.pings.forEach(p=>{
    const k=(now-p.t0)/2600,[sx,sy]=w2s7(v,p.wx,p.wy);
    x.save();
    for(let i=0;i<3;i++){
      const f=still?(i+1)/3:(k*2.2+i/3)%1,r=8+f*36;
      x.globalAlpha=Math.max(0,(still?.8:1-f))*(1-k*.5);
      x.beginPath();x.arc(sx,sy,r,0,Math.PI*2);x.lineWidth=4.5;x.strokeStyle='rgba(0,0,0,.55)';x.stroke();x.lineWidth=2.5;x.strokeStyle=p.col;x.stroke();
    }
    x.globalAlpha=1;x.beginPath();x.arc(sx,sy,5,0,Math.PI*2);x.fillStyle=p.col;x.fill();x.lineWidth=1.5;x.strokeStyle='#000';x.stroke();
    if(p.name)tagAt(x,v,sx,sy,p.name,p.col);
    x.restore();
  });
}

/* ===================== desenho e ponteiro ===================== */
const _mp=mapPaint7;
mapPaint7=function(){
  _mp.apply(this,arguments);
  const x=MAP7.x;if(!x||!MAP7.cv?.isConnected)return;
  try{
    const v=mapView7();
    if(M.box){const g=mapCfg7(),[a,b]=M.box,[sx,sy]=w2s7(v,g.ox+Math.min(a[0],b[0])*g.cell,g.oy+Math.min(a[1],b[1])*g.cell),w=(Math.abs(a[0]-b[0])+1)*g.cell*v.s,h=(Math.abs(a[1]-b[1])+1)*g.cell*v.s;
      x.save();x.globalAlpha=.18;x.fillStyle=MAP7.tool==='reveal'?'#ffd36b':'#8a8fa8';x.fillRect(sx,sy,w,h);x.globalAlpha=1;x.setLineDash([7,4]);x.lineWidth=2;x.strokeStyle='#ffd36b';x.strokeRect(sx,sy,w,h);x.restore()}
    paintTpls(x,v);paintPings(x,v);
  }catch(e){console.warn('[M2] desenho',e)}
  if(M.pings.length&&MAP7.cv.getClientRects().length)mapDraw7();
};
const cellOf=p=>{const g=mapCfg7(),[cx,cy]=mapCellAt7(p.wx,p.wy);return[Math.max(0,Math.min(g.cols-1,cx)),Math.max(0,Math.min(g.rows-1,cy))]};
const _td=tacDown10;
tacDown10=function(e,p){
  if(e.button===0){
    /* ping: Alt+clique para todos; Shift+clique só para o jogador (no Mestre o Shift seleciona) */
    if(!TAC10.placing&&(e.altKey||MAP7.tool==='mping'||(e.shiftKey&&!isGM6()&&MAP7.tool==='move'))){ping(p.wx,p.wy);if(MAP7.tool==='mping'){MAP7.tool='move';mapTools7();actButton10()}return true}
    if(isGM6()&&M.rect&&(MAP7.tool==='reveal'||MAP7.tool==='hide')){
      const a=cellOf(p),reveal=MAP7.tool==='reveal';M.box=[a,a];
      MAP7.drag={kind:'ext',ext:{move(q){M.box=[a,cellOf(q)];mapDraw7()},up(q){M.box=null;fogRect(a,cellOf(q),reveal)},cancel(){M.box=null;mapDraw7()}}};
      mapDraw7();return true;
    }
    if(MAP7.tool==='tpl'){
      const g=mapCfg7(),[cx,cy]=mapCellAt7(p.wx,p.wy),hit=mapHit7(p.wx,p.wy);
      /* a origem gruda no centro do token tocado ou do quadrado */
      const [ax,ay]=hit?tokCenter10(hit):[g.ox+(cx+.5)*g.cell,g.oy+(cy+.5)*g.cell],base={s:M.shape,ax,ay,f:M.fov};
      setTpl({...base,bx:ax,by:ay});
      MAP7.drag={kind:'ext',ext:{move(q){const tp={...base,bx:q.wx,by:q.wy};setTpl(tp);sendTpl(tp)},
        up(q){if(Math.hypot(q.wx-ax,q.wy-ay)<g.cell*.3){clearTpl();return}const tp={...base,bx:q.wx,by:q.wy};setTpl(tp);sendTpl(tp,true)},cancel(){clearTpl()}}};
      return true;
    }
  }
  return _td.apply(this,arguments);
};

/* ===================== barra de ferramentas ===================== */
function decorate(){
  const box=$('mapTools');if(!box)return;
  const row=box.querySelector('.mt-row');if(!row)return;
  const isM=isGM6(),tool=MAP7.tool,sep=row.querySelector('.mt-sep');
  const add=(id,ico,label,on)=>{
    let b=row.querySelector(`[data-m2="${id}"]`);
    if(!b){b=document.createElement('button');b.type='button';b.className='mt-btn';b.dataset.m2=id;b.textContent=ico;b.title=label;b.setAttribute('aria-label',label);b.onclick=()=>act(id);row.insertBefore(b,sep)}
    const o=!!on;if(b.classList.contains('on')!==o){b.classList.toggle('on',o)}
    if(b.getAttribute('aria-pressed')!==String(o))b.setAttribute('aria-pressed',String(o));
  };
  add('tpl','📐','Molde de área: linha, círculo ou cone',tool==='tpl');
  add('mping','📍','Chamar atenção num ponto do mapa (Alt+clique)',tool==='mping');
  const bars=isM&&T3.barricadas&&(T3.barricadas.list?.()||[]).some(b=>b.map===geoKey10());
  if(bars)add('bars','🧱','Barricadas deste mapa: danificar, reparar ou tirar',false);
  else row.querySelector('[data-m2="bars"]')?.remove();
  /* faixa de opções da ferramenta ativa: a névoa ganha os botões na faixa que ela já tem */
  const want=tool==='tpl'?'tpl':isM&&(tool==='reveal'||tool==='hide')?'fog':'';
  let r=box.querySelector('.mt-m2');
  if(want!=='tpl')r?.remove();
  if(!want)return;
  const chip=(id,l,on)=>`<button type="button" class="mt-chip ${on?'on':''}" data-m2="${id}" aria-pressed="${on?'true':'false'}">${l}</button>`;
  const html=want==='tpl'
    ?chip('circ','⭕ Círculo',M.shape==='circ')+chip('cone','◣ Cone',M.shape==='cone')+chip('line','／ Linha',M.shape==='line')+(M.shape==='cone'?chip('fov',M.fov+'° de abertura',false):'')+chip('share','👁 Mesa vê',M.share)+chip('clear','✕ Limpar',false)
    :chip('rect','▭ Retângulo',M.rect)+chip('all','Revelar tudo',false)+chip('lux','🔆 Luz nos aliados (6 m)',false)+chip('luxoff','Apagar a luz',false);
  const bind=el=>el.querySelectorAll('[data-m2]').forEach(b=>b.onclick=()=>act(b.dataset.m2));
  if(want==='fog'){
    const f=box.querySelector('.mt-fog');if(!f)return;
    let s=f.querySelector(':scope>.m2-extra');
    if(!s){s=document.createElement('span');s.className='m2-extra';f.append(s)}
    if(s.dataset.html!==html){s.dataset.html=html;s.innerHTML=html;bind(s)}
    return;
  }
  if(!r){r=document.createElement('div');r.className='mt-row mt-m2';box.querySelector('.mt-row').after(r)}
  if(r.dataset.html!==html){r.dataset.html=html;r.innerHTML=html;bind(r)}
}
async function act(id){
  if(id==='tpl'||id==='mping'){MAP7.tool=MAP7.tool===id?'move':id;TAC10.placing=null;MAP7.ruler=null;if(MAP7.tool!=='tpl')clearTpl()}
  else if(['circ','cone','line'].includes(id)){M.shape=id;const m=M.tpls[meKey()];if(m){setTpl({...m,s:id,f:M.fov});sendTpl(M.tpls[meKey()],true)}}
  else if(id==='fov'){M.fov=M.fov===90?60:90;const m=M.tpls[meKey()];if(m){setTpl({...m,f:M.fov});sendTpl(M.tpls[meKey()],true)}}
  else if(id==='share'){M.share=!M.share;if(!M.share)cast6({t:'tpl',off:1})}
  else if(id==='clear')M.clear();
  else if(id==='rect')M.rect=!M.rect;
  else if(id==='all'){if(await T3.dlg.confirm('Revelar o mapa inteiro para os jogadores?',{title:'Revelar tudo',ok:'Revelar'}))revealAll()}
  else if(id==='lux')lightAllies(6);
  else if(id==='luxoff')lightAllies(0);
  else if(id==='bars'){barsModal();return}
  mapTools7();decorate();actButton10();if(MAP7.cv&&(MAP7.tool==='tpl'||MAP7.tool==='mping'))MAP7.cv.style.cursor='crosshair';mapDraw7();
}
const _mt=mapTools7;
mapTools7=function(){_mt.apply(this,arguments);try{decorate()}catch(e){console.warn('[M2] barra',e)}};
const _mt7=mapTool7;
mapTool7=function(id){
  if(id!=='tpl'&&id!=='mping'&&(MAP7.tool==='tpl'||MAP7.tool==='mping')&&['move','ruler','fog','laser','edit'].includes(id))clearTpl();
  return _mt7.apply(this,arguments);
};

/* ===================== barricadas do mapa (Mestre) ===================== */
function barsModal(){
  const B=T3.barricadas;if(!B||!isGM6())return;
  const L=(B.list()||[]).filter(b=>b.map===geoKey10());
  const html=L.length?`<div class="bar-opts">${L.map((b,i)=>{const hp=B.hpOf(b),max=B.hpMaxOf(b);return`<div class="m2-bar"><div><b>${esc(B.kind[b.kind])}</b><span>${esc(B.stateOf(b))} · ${hp}/${max} · DT ${b.dt}${b.byName?' · '+esc(b.byName):''}</span><progress max="${max}" value="${hp}" aria-label="Integridade"></progress></div><div class="m2-btns"><button type="button" class="btn small" data-bi="${i}" data-n="1">−1</button><button type="button" class="btn small" data-bi="${i}" data-n="5">−5</button><button type="button" class="btn small" data-bi="${i}" data-n="${-max}">Reparar</button><button type="button" class="btn small" data-bi="${i}" data-n="${max}">Quebrar</button></div></div>`}).join('')}</div>`:'<p class="sub">Não há barricadas neste mapa. Elas são montadas pelo menu do token (🧱 Barricar ou forçar).</p>';
  openModal('BARRICADAS','Deste mapa',html,'Fechar',()=>closeModal());
  $$('#modalBody [data-bi]').forEach(b=>b.onclick=async()=>{await B.damage(L[+b.dataset.bi].id,Number(b.dataset.n));barsModal();mapTools7()});
}
M.bars=barsModal;

/* ===================== luz no menu do token (Mestre) ===================== */
const _mm=mapMenu7;
mapMenu7=function(t,e){
  const out=_mm.apply(this,arguments);
  try{
    const m=$('mapMenu');
    if(m&&!m.hidden&&t&&isGM6()&&!m.querySelector('[data-mmlux]')){
      const cur=Number(t.lr)||0,row=document.createElement('div');row.className='mm-row';
      row.innerHTML=`<label class="mt-chip">🔆 Luz do token <select data-mmlux aria-label="Raio de luz deste token em metros">${[0,3,6,9,12,18].map(n=>`<option value="${n}" ${cur===n?'selected':''}>${n?n+' m':'apagada'}</option>`).join('')}</select></label>`;
      m.append(row);row.querySelector('select').onchange=ev=>{setLight(t.id,ev.target.value);toast(Number(ev.target.value)?'🔆 Luz acesa no token.':'Luz do token apagada.')};
      m.style.top=Math.max(6,Math.min(m.offsetTop,(MAP7.stage?.clientHeight||0)-m.offsetHeight-6))+'px';
    }
  }catch(err){console.warn('[M2] menu',err)}
  return out;
};

/* ===================== itens no chão: coleta rápida e aviso animado ===================== */
function grab(dropId){
  const list=(M6.state.drops||[]).filter(e=>e&&e.st==='floor'&&e.map===geoKey10()&&(!dropId||e.id===dropId));
  for(const e of list){
    const o=(T3.itens?.options?.(e)||[]).find(q=>!q.why&&!q.wait);
    if(o){T3.itemPick(e.id,o.ch.id);return true}
  }
  const first=list[0]&&(T3.itens?.options?.(list[0])||[])[0];
  toast(first?.why||(list.length?'Chegue a até 1 célula do item para pegar.':'Não há item no chão neste mapa.'));return false;
}
M.grab=grab;
document.addEventListener('dblclick',e=>{const b=e.target.closest?.('.drop-ico');if(!b)return;e.preventDefault();grab(b.dataset.drop)},true);
document.addEventListener('keydown',e=>{
  if((e.key!=='g'&&e.key!=='G')||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.target!==MAP7.cv)return;
  e.preventDefault();grab();
});
/* quem acompanha o mapa vê o item subir sobre o token que o pegou */
function watchPicks(){
  const L=Array.isArray(M6.state.drops)?M6.state.drops:[],floor=new Map(L.filter(e=>e&&e.st==='floor').map(e=>[e.id,e]));
  if(M.floor){
    M.floor.forEach((old,id)=>{
      const now=L.find(e=>e&&e.id===id);
      if(!now||now.st==='floor'||!now.by||!MAP7.cv)return;
      const t=(M6.state.tokens||[]).find(q=>q.charId===now.by);
      if(t&&mapTokVisible7(t)){floatTxt14(now.by,'🎒 + '+now.name,'#ffd36b');try{fx5('success')}catch(e){}}
    });
  }
  M.floor=floor;
}
onState6((st,why)=>{if(why==='carga'){M.floor=null;M.tpls={};M.pings=[]}setTimeout(()=>{try{watchPicks();if(MAP7.cv?.isConnected){decorate();mapDraw7()}}catch(e){console.warn('[M2] estado',e)}},30)});
M6.hooks.leave.push(()=>{M.floor=null;M.tpls={};M.pings=[];M.box=null;M.rect=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(MAP7.tool==='tpl'||MAP7.tool==='mping')){MAP7.tool='move';clearTpl();mapTools7();actButton10();mapDraw7()}});
})();
