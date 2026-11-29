/* ===================================================================
   TULPA · Mapa tático: HUD nos tokens, seleção múltipla (mover o grupo,
   Ctrl+A/C/X/V/Z, duplicar) e vários mapas com Modo Espectador
   -------------------------------------------------------------------
   Onde os dados ficam (Supabase):
   - campaign_store, chave 'state' (o estado da mesa que já existe):
       state.map      → o mapa em exibição (o "current_map_id" é state.map.key)
       state.tokens   → os tokens do mapa em exibição (todo o resto do
                        código continua lendo só este array)
       state.parked   → { [chave do mapa]: {name, tokens:[…], fog} }
                        os tokens que ficaram nos outros mapas
   - Espelho opcional (tulpa-multimapas.sql): campaigns.maps e
     campaign_runtime.current_map_id, gravados pela função
     set_current_map. Sem o SQL aplicado, tudo funciona pelo 'state'.
   =================================================================== */
const SEL19={set:new Set(),multi:false,clip:null,paste:null,box:null,ctx:false,over:false,mirror:null,undo:[],queue:Promise.resolve(),pending:0,flash:0,flashT:0};
const BLANK19='~blank';
const curKey19=()=>M6.state.map?.key||BLANK19;
const mapName19=k=>k===BLANK19?'Mesa em branco':(M6.maps.find(m=>m.key===k)?.name||M6.state.parked?.[k]?.name||'outro mapa');
const toksNow19=()=>M6.state.tokens||[];

/* ===================== MÓDULO 1 · HUD nos tokens ===================== */
const HUD19={on:lsGet6('tulpa_tok_hud',true)!==false};
T3.tokHud=function(x,t,ch,d,cx,cy,r,sz){
  /* seleção múltipla: anel tracejado dourado */
  if(SEL19.set.has(t.id)&&(SEL19.set.size>1||SEL19.multi)){x.beginPath();x.arc(cx,cy,r+4,0,Math.PI*2);x.setLineDash([6,4]);x.lineWidth=2.5;x.strokeStyle='#ffd36b';x.stroke();x.setLineDash([])}
  if(!HUD19.on||!ch||!d||ch.npcLite)return;  /* NPC rápido não tem status */
  if(T3.resShown&&!T3.resShown())return;     /* "Recursos" desligado nesta tela (js/60zf) */
  /* mapa limpo: barras e números só no token em foco (selecionado, sob o cursor ou na vez) */
  if(T3.tokFocus&&!T3.tokFocus(t,ch)&&!SEL19.set.has(t.id))return;
  const isM=isGM6(),own=ch.ownerId&&ch.ownerId===uid3(),npc=gmChar6(ch);
  if(npc&&!isM)return;                       /* os jogadores não leem a ficha dos inimigos */
  if(d.hideStats&&!isM&&!own)return;         /* ficha escondida pelo dono */
  let mx;try{mx=dmax(d)}catch(e){mx={}}
  const vt=Math.max(0,Number(d.vital)||0),tmp=Math.max(0,Number(d.vitalTemp)||Number(d.temp)||0),vMax=Math.max(1,Number(mx.vt)||vt||1);
  const lu=Math.max(0,Number(d.lucidity)||0),es=Math.max(0,Number(d.essence)||0);
  /* barra de Vital: vermelho = Vital; azul-claro listrado = Vital Temporário, por cima do que sobra e além do máximo */
  const bw=Math.max(34,Math.min(96,r*2.2)),bh=Math.max(4,Math.min(7,sz*.09)),bx=cx-bw/2,by=cy-r-bh-6;
  const full=vMax+tmp,fv=bw*Math.min(1,vt/full),ft=bw*Math.min(1,tmp/full);
  x.save();
  x.fillStyle='rgba(12,8,6,.82)';x.beginPath();x.roundRect?x.roundRect(bx-1.5,by-1.5,bw+3,bh+3,3):x.rect(bx-1.5,by-1.5,bw+3,bh+3);x.fill();
  const pct=vt/vMax;x.fillStyle=pct>.5?'#4cc46a':pct>.25?'#e8b43a':'#e2483d';x.fillRect(bx,by,fv,bh);
  if(ft>0){x.fillStyle='#7fd6ff';x.fillRect(bx+fv,by,ft,bh);
    x.save();x.beginPath();x.rect(bx+fv,by,ft,bh);x.clip();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.2;for(let k=-bh;k<ft+bh;k+=4){x.beginPath();x.moveTo(bx+fv+k,by+bh);x.lineTo(bx+fv+k+bh,by);x.stroke()}x.restore()}
  x.restore();
  /* ícones com os valores (com o token grande o bastante, ou selecionado) */
  if(sz<30&&MAP7.sel!==t.id&&!SEL19.set.has(t.id))return;
  const fs=Math.max(9,Math.min(12,sz*.17)),parts=[['❤',vt+(tmp?'+'+tmp:''),tmp?'#bfeaff':'#ffd0cc'],['🧠',String(lu),'#e3d4ff'],['🌀',String(es),'#cfe7ff']];
  x.font=`700 ${fs}px "IBM Plex Sans",system-ui,sans-serif`;x.textBaseline='middle';
  const ws=parts.map(([i,v])=>x.measureText(i+v).width+6),tw=ws.reduce((a,b)=>a+b,0)+4,ty=by-fs/2-5;
  x.fillStyle='rgba(12,8,6,.78)';x.beginPath();x.roundRect?x.roundRect(cx-tw/2,ty-fs/2-2,tw,fs+4,6):x.rect(cx-tw/2,ty-fs/2-2,tw,fs+4);x.fill();
  let px=cx-tw/2+5;x.textAlign='left';
  parts.forEach(([i,v,c],k)=>{x.fillStyle='#fff';x.fillText(i,px,ty);const iw=x.measureText(i).width;x.fillStyle=c;x.fillText(v,px+iw+1,ty);px+=ws[k]});
};
T3.tokHudToggle=on=>{HUD19.on=on==null?!HUD19.on:!!on;lsSet6('tulpa_tok_hud',HUD19.on);mapDraw7();return HUD19.on};

/* ===================== MÓDULO 2 · seleção, grupo, copiar, colar e duplicar =====================
   Só o Mestre seleciona vários. Mover o grupo mantém a formação: parede, porta fechada ou borda
   param o grupo inteiro; quem canMove7 trava (em combate, todos menos o da vez) fica parado.
   Token de jogador é único: nunca é duplicado (Ctrl+X leva ele para outro mapa). */
function selSync19(){
  const ids=new Set(toksNow19().map(t=>t.id));[...SEL19.set].forEach(id=>{if(!ids.has(id))SEL19.set.delete(id)});
  if(!isGM6())return;
  if(SEL19.multi||SEL19.set.size>1)MAP7.sel=null;
  else if(SEL19.set.size===1&&MAP7.sel&&!SEL19.set.has(MAP7.sel))SEL19.set=new Set([MAP7.sel]); /* outra parte do mapa escolheu outro token */
}
function selSet19(ids){SEL19.set=new Set(ids);MAP7.sel=!SEL19.multi&&SEL19.set.size===1?[...SEL19.set][0]:null;selSync19();selRefresh19()}
function selRefresh19(){try{actButton10()}catch(e){}bar19();mapDraw7()}
const selIds19=()=>SEL19.multi||SEL19.set.size>1?[...SEL19.set]:MAP7.sel?[MAP7.sel]:[...SEL19.set];
const selToks19=ids=>toksNow19().filter(t=>ids.includes(t.id));
function multi19(on){
  if(!isGM6())return false;
  const keep=on&&!SEL19.multi&&MAP7.sel&&!SEL19.set.size?[MAP7.sel]:[...SEL19.set];
  SEL19.multi=!!on;if(SEL19.paste)pasteCancel19();
  if(SEL19.multi&&MAP7.tool!=='move')mapTool7('move');
  selSet19(SEL19.multi||keep.length===1?keep:[]);mapTools7();
  if(SEL19.multi)toast('▣ Seleção múltipla ligada: toque para marcar e arraste um marcado para mover o grupo.');
  return SEL19.multi;
}
T3.selMulti=()=>SEL19.multi;T3.selMultiSet=multi19;
T3.sel={get:()=>[...SEL19.set],set:selSet19,clip:()=>SEL19.clip,paste:()=>SEL19.paste,multi:multi19,
  duplicate:ids=>dupe19(selToks19(ids||selIds19())),undo:()=>undo19(),nudge:(dx,dy)=>nudge19(dx,dy),
  busy:()=>SEL19.pending>0,undoSize:()=>SEL19.undo.length};
const cellOf19=(wx,wy)=>{const g=mapCfg7();return[(wx-g.ox)/g.cell,(wy-g.oy)/g.cell]};
const tokCenterCell19=t=>{const s=t.s||1;return[t.x+s/2,t.y+s/2]};
const tokName19=t=>{const ch=charById(t.charId);return ch?nm(ch):(t.npc&&t.npc.n)||'token'};
const isPlayerTok19=t=>{const ch=t&&charById(t.charId);return!!(ch&&ch.ownerId&&!gmChar6(ch))};
const turnLock19=()=>inCb14()&&!T3.cbFree?.();
const plural19=(n,um,varios)=>`${n} ${n===1?um:varios}`;
const r3_19=v=>+(+v).toFixed(3);

T3.selDown=function(e,p){
  if(!isGM6())return false;
  SEL19.ctx=true;
  /* colando um recorte: o clique escolhe o destino */
  if(SEL19.paste){if(e.button===0||e.pointerType!=='mouse'){paste19(p);}return true}
  if(MAP7.tool!=='move')return false;
  const mouse=e.pointerType==='mouse';if(mouse&&e.button!==0)return false;
  const t=mapHit7(p.wx,p.wy),add=SEL19.multi||e.shiftKey||e.ctrlKey||e.metaKey;
  if(t&&add){
    if(!SEL19.multi&&MAP7.sel&&!SEL19.set.size)SEL19.set.add(MAP7.sel);
    const had=SEL19.set.has(t.id);MAP7.lastTap=null;
    if(!had)selSet19([...SEL19.set,t.id]);
    groupDrag19(t,p,e,{add:true,had});return true;
  }
  if(t&&SEL19.set.has(t.id)&&SEL19.set.size>1){groupDrag19(t,p,e,{});return true}
  if(t){SEL19.set=new Set([t.id]);bar19();return false}   /* um token só: segue o caminho normal (arrastar; dois cliques abrem o menu) */
  MAP7.lastTap=null;
  if(add||mouse){boxDrag19(p,add);return true}
  SEL19.set.clear();bar19();return false;                 /* toque no fundo: continua movendo a câmera */
};
function boxDrag19(p,add){
  const base=add?new Set(SEL19.set):new Set();
  const d={kind:'box',a:{x:p.wx,y:p.wy},b:{x:p.wx,y:p.wy},sx:p.sx,sy:p.sy,ext:{}};MAP7.drag=d;SEL19.box=d;
  d.ext.move=q=>{d.b={x:q.wx,y:q.wy};mapDraw7()};
  d.ext.cancel=()=>{SEL19.box=null};
  d.ext.up=q=>{
    SEL19.box=null;
    if(Math.hypot(q.sx-d.sx,q.sy-d.sy)<8){if(!add){MAP7.ring=null;selSet19([])}return}
    const g=mapCfg7(),x0=Math.min(d.a.x,q.wx),x1=Math.max(d.a.x,q.wx),y0=Math.min(d.a.y,q.wy),y1=Math.max(d.a.y,q.wy);
    toksNow19().forEach(t=>{if(!mapTokVisible7(t))return;const [cx,cy]=tokCenterCell19(t),wx=g.ox+cx*g.cell,wy=g.oy+cy*g.cell;if(wx>=x0&&wx<=x1&&wy>=y0&&wy<=y1)base.add(t.id)});
    selSet19(base);if(base.size>1&&!SEL19.multi)toast(`${base.size} tokens selecionados · arraste um deles para mover o grupo`);
  };
  mapDraw7();
}

/* ---------- mover o grupo ---------- */
/* o grupo é rígido: cada token anda a mesma distância (em quadrados) a partir de onde está */
function groupMake19(list){
  const g=mapCfg7(),movers=[],locked=[],now=Date.now();
  list.forEach(t=>{
    if(!canMove7(t)){locked.push(t);return}
    const l=MAP7.live[t.id],f=l&&l.until>now;movers.push({t,o:{x:f?l.x:t.x,y:f?l.y:t.y,a:f&&l.a!=null?l.a:t.a}});
  });
  const lim={x0:-Infinity,x1:Infinity,y0:-Infinity,y1:Infinity};
  movers.forEach(m=>{const s=m.t.s||1;lim.x0=Math.max(lim.x0,Math.min(0,-m.o.x));lim.x1=Math.min(lim.x1,Math.max(0,g.cols-s-m.o.x));lim.y0=Math.max(lim.y0,Math.min(0,-m.o.y));lim.y1=Math.min(lim.y1,Math.max(0,g.rows-s-m.o.y))});
  return{movers,locked,lim,cur:{x:0,y:0},hit:null,warned:false,cast:0};
}
function segCross19(ax,ay,bx,by,s){
  const o=(px,py,qx,qy,rx,ry)=>Math.sign((qx-px)*(ry-py)-(qy-py)*(rx-px));
  return o(ax,ay,bx,by,s.ax,s.ay)*o(ax,ay,bx,by,s.bx,s.by)<0&&o(s.ax,s.ay,s.bx,s.by,ax,ay)*o(s.ax,s.ay,s.bx,s.by,bx,by)<0;
}
/* o token pode ir em linha reta de A a B (em quadrados) sem cruzar parede ou porta fechada nem entrar mais nela? */
function pathFree19(t,ax,ay,bx,by,segs){
  const g=mapCfg7(),h=(t.s||1)/2,R=tokR10(t);
  const x0=g.ox+(ax+h)*g.cell,y0=g.oy+(ay+h)*g.cell,x1=g.ox+(bx+h)*g.cell,y1=g.oy+(by+h)*g.cell;
  const near=segs.filter(s=>Math.max(s.ax,s.bx)>=Math.min(x0,x1)-R&&Math.min(s.ax,s.bx)<=Math.max(x0,x1)+R&&Math.max(s.ay,s.by)>=Math.min(y0,y1)-R&&Math.min(s.ay,s.by)<=Math.max(y0,y1)+R);
  const n=Math.max(1,Math.ceil(hyp10(x1-x0,y1-y0)/(R*.35)));let px=x0,py=y0;
  for(let i=1;i<=n&&near.length;i++){
    const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;
    for(const s of near){
      if(segCross19(px,py,x,y,s))return false;
      const d=distSeg10(x,y,s);if(d<R-.5&&d<distSeg10(px,py,s)-.01)return false; /* quem já encostava pode se afastar */
    }
    px=x;py=y;
  }
  return true;
}
/* primeiro token do grupo que não consegue ir do deslocamento atual até (x,y); null = todos conseguem */
function groupBlock19(G,x,y,segs){
  return G.movers.find(m=>!pathFree19(m.t,m.o.x+G.cur.x,m.o.y+G.cur.y,m.o.x+x,m.o.y+y,segs))||null;
}
function groupAdvance19(G,tx,ty){
  const L=G.lim,segs=blockers10();
  tx=Math.max(L.x0,Math.min(L.x1,tx));ty=Math.max(L.y0,Math.min(L.y1,ty));
  const b=groupBlock19(G,tx,ty,segs);
  if(!b){G.cur={x:tx,y:ty};G.hit=null;return true}
  /* desliza: tenta um eixo de cada vez, o grupo inteiro junto */
  if(!groupBlock19(G,tx,G.cur.y,segs))G.cur={x:tx,y:G.cur.y};
  if(!groupBlock19(G,G.cur.x,ty,segs))G.cur={x:G.cur.x,y:ty};
  G.hit=Math.abs(G.cur.x-tx)+Math.abs(G.cur.y-ty)>.05?b:null;
  if(G.hit&&!G.warned){G.warned=true;toast(`🧱 Parede ou porta fechada no caminho de ${tokName19(b.t)}: o grupo parou junto.`)}
  return!G.hit;
}
/* um aviso só para o grupo inteiro (e não um por token) */
function groupCast19(G,off){
  cast6({t:'toks',list:G.movers.map(m=>[m.t.id,r3_19(m.o.x+off.x),r3_19(m.o.y+off.y),m.o.a!=null?r3_19(m.o.a):null])});
}
function groupLive19(G){
  const now=Date.now();
  G.movers.forEach(m=>{MAP7.live[m.t.id]={x:m.o.x+G.cur.x,y:m.o.y+G.cur.y,a:m.o.a,until:now+60000}});
  if(now-G.cast>90){G.cast=now;groupCast19(G,G.cur)}
}
function groupRevert19(G){G.movers.forEach(m=>delete MAP7.live[m.t.id]);groupCast19(G,{x:0,y:0});mapDraw7()}
/* grava o grupo de uma vez (um único salvamento) e guarda o passo para o Desfazer */
function groupSave19(G,off){
  const toks=toksNow19(),moved=[];
  G.movers.forEach(m=>{
    const q=toks.find(k=>k.id===m.t.id);
    if(!q||!canMove7(q)){delete MAP7.live[m.t.id];return} /* o combate começou no meio do arrasto: fica onde estava */
    const x=r3_19(m.o.x+off.x),y=r3_19(m.o.y+off.y);
    if(Math.abs(x-q.x)<.001&&Math.abs(y-q.y)<.001){delete MAP7.live[q.id];return}
    moved.push({id:q.id,x:q.x,y:q.y,nx:x,ny:y,a:m.o.a});
  });
  if(!moved.length){groupCast19(G,{x:0,y:0});mapDraw7();return 0}
  const by=new Map(moved.map(i=>[i.id,i]));
  moved.forEach(i=>{MAP7.live[i.id]={x:i.nx,y:i.ny,a:i.a,until:Date.now()+4000}});
  setState6({tokens:toks.map(q=>{const i=by.get(q.id);return i?{...q,x:i.nx,y:i.ny}:q})});
  cast6({t:'toks',list:moved.map(i=>[i.id,i.nx,i.ny,null])});
  undoPush19({type:'move',items:moved});mapDraw7();
  return moved.length;
}
/* solta o grupo: encaixa o deslocamento na grade, o mesmo para todos (a formação não muda) */
function groupCommit19(G){
  const segs=blockers10(),c=G.cur,L=G.lim,opts=[];
  [Math.round(c.x),Math.floor(c.x),Math.ceil(c.x)].forEach(x=>[Math.round(c.y),Math.floor(c.y),Math.ceil(c.y)].forEach(y=>{if(x>=L.x0-1e-6&&x<=L.x1+1e-6&&y>=L.y0-1e-6&&y<=L.y1+1e-6)opts.push({x,y})}));
  opts.sort((a,b)=>hyp10(a.x-c.x,a.y-c.y)-hyp10(b.x-c.x,b.y-c.y));
  return groupSave19(G,opts.find(o=>!groupBlock19(G,o.x,o.y,segs))||c);
}
function groupDrag19(t,p,e,{add=false,had=false}){
  const d={kind:'group',sx:p.sx,sy:p.sy,w0:{x:p.wx,y:p.wy},moved:false,ids:[],G:null,ext:{}};MAP7.drag=d;
  d.ext.move=(q,ev)=>{
    if(!d.moved){
      if(Math.hypot(q.sx-d.sx,q.sy-d.sy)<(ev&&ev.pointerType==='touch'?9:5))return;
      d.moved=true;MAP7.lastTap=null;groupStart19(d,t,p,ev);
      if(MAP7.drag!==d)return;
    }
    if(!d.G)return;
    const g=mapCfg7();groupAdvance19(d.G,(q.wx-d.w0.x)/g.cell,(q.wy-d.w0.y)/g.cell);groupLive19(d.G);mapDraw7();
  };
  d.ext.up=()=>{
    if(!d.moved){
      if(add){if(had)selSet19([...SEL19.set].filter(id=>id!==t.id))}
      else{selSet19([t.id]);tapTok7(t,e)}
      return;
    }
    if(d.G)groupCommit19(d.G);
  };
  d.ext.cancel=()=>{if(d.G)groupRevert19(d.G)};
}
/* o primeiro movimento decide quem anda */
function groupStart19(d,t,p,ev){
  const list=selToks19([...SEL19.set]),cur=list.find(q=>q.id===t.id);
  if(!cur||!canMove7(cur)){if(cur)toast(`🔒 ${tokName19(cur)} está ${turnLock19()?'fora da vez':'travado'}: o grupo não se moveu.`);return}
  const G=groupMake19(list);
  /* em combate só o token da vez anda, com colisão e gasto de metros: é o arrasto comum dele */
  if(G.movers.length===1&&inCb14()){
    const m=G.movers[0],g=mapCfg7();moveCancel10(cur.id);
    MAP7.drag={kind:'tok',id:cur.id,ox:p.wx-(g.ox+m.o.x*g.cell),oy:p.wy-(g.oy+m.o.y*g.cell),from:{x:m.o.x,y:m.o.y},moved:true,sx:p.sx,sy:p.sy};
    if(list.length>1)toast(`🔒 Em combate só o token da vez anda: ${plural19(list.length-1,'ficou parado','ficaram parados')}.`);
    if(ev)mapMove7(ev);return;
  }
  if(G.locked.length)toast(`🔒 ${plural19(G.locked.length,'token travado ficou','tokens travados ficaram')} no lugar.`);
  G.movers.forEach(m=>moveCancel10(m.t.id));d.G=G;d.ids=G.movers.map(m=>m.t.id);
}
/* setas ou WASD com vários selecionados: um quadrado por toque */
function nudge19(dx,dy){
  const list=selToks19([...SEL19.set]);if(!isGM6()||!list.length)return 0;
  if(turnLock19()){toast('🔒 Em combate o grupo não anda: selecione só o token da vez.');return 0}
  const G=groupMake19(list);if(!G.movers.length){toast('🔒 Os tokens selecionados estão travados.');return 0}
  if(G.locked.length)toast(`🔒 ${plural19(G.locked.length,'token travado ficou','tokens travados ficaram')} no lugar.`);
  const L=G.lim;if(dx<L.x0-1e-6||dx>L.x1+1e-6||dy<L.y0-1e-6||dy>L.y1+1e-6){toast('Borda do mapa: o grupo não se moveu.');return 0}
  const b=groupBlock19(G,dx,dy,blockers10());if(b){toast(`🧱 Parede ou porta fechada no caminho de ${tokName19(b.t)}: o grupo não se moveu.`);return 0}
  G.movers.forEach(m=>moveCancel10(m.t.id));
  return groupSave19(G,{x:dx,y:dy});
}

/* ---------- desfazer (mover o grupo e duplicar) ---------- */
function undoPush19(u){u.map=curKey19();SEL19.undo.push(u);if(SEL19.undo.length>20)SEL19.undo.shift();barFlash19()}
function undo19(){
  if(!isGM6())return false;
  const u=SEL19.undo[SEL19.undo.length-1];if(!u){toast('Nada para desfazer.');return false}
  if(u.map!==curKey19()){toast(`Volte a ${mapName19(u.map)} para desfazer.`);return false}
  SEL19.undo.pop();const toks=toksNow19();
  if(u.type==='move'){
    const by=new Map();let skip=0;
    u.items.forEach(i=>{const q=toks.find(k=>k.id===i.id);if(q&&canMove7(q)&&Math.abs(q.x-i.nx)<.01&&Math.abs(q.y-i.ny)<.01)by.set(i.id,i);else skip++});
    if(by.size){
      by.forEach((i,id)=>{delete MAP7.live[id]});
      setState6({tokens:toks.map(q=>{const i=by.get(q.id);return i?{...q,x:i.x,y:i.y}:q})});
      cast6({t:'toks',list:[...by.values()].map(i=>[i.id,i.x,i.y,null])});
    }
    toast(by.size?`⤺ ${plural19(by.size,'token voltou','tokens voltaram')}${skip?` · ${skip} ficou onde está (já se moveu de novo ou está travado)`:''}.`:'Não deu para desfazer: os tokens já se moveram de novo ou estão travados.');
  }else{
    const ids=new Set(u.ids),gone=toks.filter(q=>ids.has(q.id)),sheets=gone.filter(q=>!q.npc).length;
    setState6({tokens:toks.filter(q=>!ids.has(q.id))});
    gone.forEach(q=>{delete MAP7.live[q.id];if(q.npc){try{T3.npc.forget(q.charId.slice(4))}catch(e){}}});
    toast(`⤺ ${plural19(gone.length,'cópia retirada','cópias retiradas')} do mapa${sheets?' · as fichas criadas continuam na campanha':''}.`);
  }
  if(u.type==='move')selRefresh19();else selSet19([]); /* o grupo continua marcado para tentar de novo */
  return true;
}

/* ---------- copiar, recortar e colar ---------- */
function clipFrom19(list,cut){
  if(!list.length)return null;
  const cs=list.map(tokCenterCell19),mx=cs.reduce((a,c)=>a+c[0],0)/cs.length,my=cs.reduce((a,c)=>a+c[1],0)/cs.length;
  return{from:curKey19(),fromName:mapName19(curKey19()),cut:!!cut,at:Date.now(),
    items:list.map((t,i)=>({...t,dx:cs[i][0]-mx,dy:cs[i][1]-my}))};
}
const clipKey19=()=>'tulpa_vtt_clip_'+(camp3()?.id||'x');
const clipNow19=()=>SEL19.clip||lsGet6(clipKey19(),null);
function copy19(cut){
  let list=selToks19(selIds19());
  if(!list.length){toast('Selecione tokens primeiro (clique, Shift + clique, caixa de seleção ou Ctrl+A).');return}
  if(cut){
    const free=list.filter(canMove7);
    if(!free.length){toast('🔒 Em combate, só o token da vez pode ser recortado.');return}
    if(free.length<list.length)toast(`🔒 ${plural19(list.length-free.length,'token travado ficou','tokens travados ficaram')} no mapa.`);
    list=free;
  }
  const c=clipFrom19(list,cut);SEL19.clip=c;lsSet6(clipKey19(),c);
  const n=c.items.length,pl=c.items.filter(isPlayerTok19).length;
  if(cut){const out=new Set(list.map(t=>t.id));setState6({tokens:toksNow19().filter(t=>!out.has(t.id))});out.forEach(id=>delete MAP7.live[id]);SEL19.set.clear();MAP7.sel=null}
  fx5('click');
  toast(cut?`✂️ Recortado: ${plural19(n,'token','tokens')}. Ctrl+V e clique no destino (pode ser em outro mapa).`
    :pl===n?'🔒 Token de jogador é único: não pode ser duplicado. Para levar a outro mapa, use Ctrl+X.'
    :`📋 Copiado: ${plural19(n,'token','tokens')}. Ctrl+V duplica ao lado${pl?' (jogadores ficam de fora)':''}.`);
  selRefresh19();
}
/* Ctrl+V: o recorte pede o destino; a cópia duplica na hora */
function pasteStart19(){
  const c=clipNow19();
  if(!c||!c.items?.length){toast('A área de transferência está vazia. Use Ctrl+C ou Ctrl+X antes.');return}
  SEL19.clip=c;if(MAP7.tool!=='move')mapTool7('move');
  if(!c.cut){dupe19(c.items,{from:c.from});return}
  SEL19.paste={at:null};document.body.classList.add('vtt-pasting');bar19();
  toast(`📌 Clique no mapa onde ${c.items.length===1?'o token deve aparecer':`os ${c.items.length} tokens devem aparecer`} · Esc cancela`);mapDraw7();
}
function pasteCancel19(){SEL19.paste=null;document.body.classList.remove('vtt-pasting');bar19();mapDraw7()}
/* posições finais da colagem: formação mantida, encaixada na grade e dentro do mapa */
function pastePlan19(wx,wy){
  const g=mapCfg7(),[cx,cy]=cellOf19(wx,wy),c=SEL19.clip;
  return c.items.map(it=>{const s=it.s||1;return{...it,x:Math.max(0,Math.min(g.cols-s,Math.round(cx+it.dx-s/2))),y:Math.max(0,Math.min(g.rows-s,Math.round(cy+it.dy-s/2)))}});
}
/* colar um recorte: move os tokens para o destino (um personagem fica em um mapa só) */
function paste19(p){
  const c=SEL19.clip;if(!c)return pasteCancel19();
  const plan=pastePlan19(p.wx,p.wy),toks=toksNow19(),byChar=new Map(toks.map(t=>[t.charId,t])),out=toks.slice(),newIds=[],put=new Set();let moved=0,miss=0,held=0;
  plan.forEach(it=>{
    if(!it.npc&&!charById(it.charId)){miss++;return}
    const {dx,dy,...tok}=it,ex=byChar.get(it.charId);
    /* em combate colar também é mover: só o token da vez */
    if(turnLock19()&&!(ex?canMove7(ex):cur14()?.id===it.charId)){held++;return}
    put.add(it.charId);
    if(ex){const i=out.indexOf(ex);out[i]={...ex,x:tok.x,y:tok.y,s:tok.s||ex.s,a:tok.a!=null?tok.a:ex.a};newIds.push(ex.id);moved++;return}
    const id=c.cut&&!toks.some(t=>t.id===tok.id)?tok.id:'k'+rid();
    out.push({...tok,id});newIds.push(id);
  });
  if(!newIds.length){pasteCancel19();toast(held?'🔒 Em combate, só o token da vez pode ser colado.':'Essas fichas não existem mais.');return}
  /* um personagem só pode estar num mapa: ao colar, sai dos mapas guardados */
  const parked={...(M6.state.parked||{})};let fromOther=0;
  for(const k in parked){if(k===curKey19())continue;const before=parked[k].tokens?.length||0;const left=(parked[k].tokens||[]).filter(t=>!put.has(t.charId));if(left.length!==before){fromOther+=before-left.length;parked[k]={...parked[k],tokens:left}}}
  setState6({tokens:out,parked});
  newIds.forEach(id=>delete MAP7.live[id]);
  /* o que a trava segurou continua recortado; o resto vira cópia (colar de novo duplica) */
  const rest=c.items.filter(i=>!put.has(i.charId));
  SEL19.clip=held&&rest.length?{...c,items:rest}:{...c,cut:false};lsSet6(clipKey19(),SEL19.clip);
  pasteCancel19();selSet19(newIds);fx5('confirm');
  toast(`✅ ${plural19(newIds.length,'token colado','tokens colados')} em ${mapName19(curKey19())}${moved?` · ${moved} já estava${moved>1?'m':''} aqui e mudou de lugar`:''}${fromOther?` · saiu de outro mapa`:''}${held?` · ${held} travado(s) pela vez`:''}${miss?` · ${miss} ficha(s) não existem mais`:''}.`);
}

/* ---------- duplicar ---------- */
/* lugares livres ao lado dos originais: primeiro o grupo inteiro deslocado, senão o quadrado livre mais perto de cada um.
   reach: o caminho do original até a cópia não pode atravessar parede (só no mesmo mapa) */
function spots19(list,reach){
  const g=mapCfg7(),segs=blockers10(),taken=toksNow19().map(t=>({x:t.x,y:t.y,s:t.s||1}));
  const hits=(x,y,s,a)=>x<a.x+a.s-.01&&a.x<x+s-.01&&y<a.y+a.s-.01&&a.y<y+s-.01;
  const ok=(t,x,y,near,more)=>{const s=t.s||1;return x>=0&&y>=0&&x<=g.cols-s&&y<=g.rows-s&&!taken.some(a=>hits(x,y,s,a))&&!(more||[]).some(a=>hits(x,y,s,a))&&(!near||pathFree19(t,t.x,t.y,x,y,segs))};
  const x0=Math.min(...list.map(t=>Math.round(t.x))),y0=Math.min(...list.map(t=>Math.round(t.y)));
  const w=Math.max(...list.map(t=>Math.round(t.x)+(t.s||1)))-x0,h=Math.max(...list.map(t=>Math.round(t.y)+(t.s||1)))-y0;
  for(const [dx,dy] of [[w,0],[-w,0],[0,h],[0,-h]]){
    const plan=[];
    if(list.every(t=>{const x=Math.round(t.x)+dx,y=Math.round(t.y)+dy;if(!ok(t,x,y,reach,plan))return false;plan.push({x,y,s:t.s||1});return true}))return plan;
  }
  return list.map(t=>{
    const bx=Math.round(t.x),by=Math.round(t.y),R=Math.max(g.cols,g.rows);
    for(const near of reach?[true,false]:[false])for(let r=0;r<=R;r++){
      const ring=[];for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))===r)ring.push([dx,dy]);
      ring.sort((a,b)=>hyp10(...a)-hyp10(...b)||b[0]-a[0]||b[1]-a[1]);
      for(const [dx,dy] of ring)if(ok(t,bx+dx,by+dy,near)){const s={x:bx+dx,y:by+dy,s:t.s||1};taken.push(s);return s}
    }
    return null;
  });
}
/* NPC rápido nasce na hora; ficha (criatura do Bestiário ou NPC do Mestre) ganha ficha própria antes do token */
function dupe19(items,{from}={}){
  if(!isGM6()||!items||!items.length)return Promise.resolve([]);
  const players=items.filter(isPlayerTok19);
  if(players.length)toast(`🔒 Token de jogador é único: ${players.map(tokName19).join(', ')} não ${players.length>1?'foram duplicados':'foi duplicado'}.`);
  const here=(!from||from===curKey19())&&items.every(t=>isFinite(t.x)||toksNow19().some(q=>q.id===t.id));
  let src=items.filter(t=>!isPlayerTok19(t)&&(t.npc||charById(t.charId)))
    .map(t=>{const now=here&&toksNow19().find(q=>q.id===t.id);const {dx,dy,...q}=now||t;return{...q,x:Number(q.x)||0,y:Number(q.y)||0}});
  if(!src.length){if(!players.length)toast('Esses tokens não existem mais.');return Promise.resolve([])}
  if(!here){ /* cópia vinda de outro mapa: a formação aparece no centro da sua tela */
    const g=mapCfg7(),W=mapWorld7(),cx=(MAP7.cam.x*W.W-g.ox)/g.cell,cy=(MAP7.cam.y*W.H-g.oy)/g.cell,m=src.reduce((a,t)=>{const c=tokCenterCell19(t);return[a[0]+c[0]/src.length,a[1]+c[1]/src.length]},[0,0]);
    src=src.map(t=>({...t,x:Math.max(0,Math.min(g.cols-(t.s||1),Math.round(t.x+cx-m[0]))),y:Math.max(0,Math.min(g.rows-(t.s||1),Math.round(t.y+cy-m[1])))}));
  }
  const camp=camp3()?.id,map=curKey19(),sheets=src.filter(t=>!t.npc);
  if(!sheets.length)return Promise.resolve(dupCommit19(src.map(t=>({src:t})),here));
  SEL19.pending++;bar19();toast(`⧉ Criando ${sheets.length===1?'a ficha da cópia':`as ${sheets.length} fichas das cópias`}…`);
  const job=SEL19.queue.then(async()=>{
    const ready=[];
    for(const t of src){
      if(t.npc){ready.push({src:t});continue}
      if(camp3()?.id!==camp)break;
      const id=T3.bestia?await T3.bestia.cloneSheet(t.charId):null;
      if(id)ready.push({src:t,charId:id});
    }
    if(camp3()?.id!==camp||!isGM6())return[];
    if(curKey19()!==map){toast('O mapa mudou: as cópias não foram colocadas. As fichas criadas continuam na campanha.');return[]}
    return dupCommit19(ready,here);
  }).catch(e=>{console.warn('[T19] duplicar',e);toast('Não consegui duplicar: '+(e?.message||'erro')+'.');return[]})
    .then(r=>{SEL19.pending--;bar19();return r});
  SEL19.queue=job;return job;
}
function dupCommit19(ready,reach){
  if(!ready.length)return[];
  const spots=spots19(ready.map(r=>r.src),reach),add=[],ai={...(M6.state.ai||{})};let full=0,aiNew=false;
  ready.forEach((r,i)=>{
    const s=spots[i];if(!s){full++;return}
    const {id,charId,x,y,npc,...rest}=r.src;let cid=r.charId,light=null;
    if(npc){const k=T3.npc&&T3.npc.clone(r.src);if(!k)return;cid=k.charId;light=k.npc}
    if(!cid)return;
    if(ai[charId]){ai[cid]=JSON.parse(JSON.stringify(ai[charId]));aiNew=true}
    add.push({...rest,id:'k'+rid(),charId:cid,x:s.x,y:s.y,...(light?{npc:light}:{})});
  });
  if(!add.length){toast(full?'Não há quadrado livre para a cópia neste mapa.':'Não consegui criar a cópia.');return[]}
  setState6({tokens:toksNow19().concat(add),...(aiNew?{ai}:{})});
  const ids=add.map(t=>t.id);undoPush19({type:'add',ids});selSet19(ids);fx5('confirm');
  toast(`⧉ ${add.length===1?'Cópia criada: '+tokName19(add[0]):add.length+' cópias criadas'}${full?` · ${full} sem espaço`:''}.`);
  return ids;
}

/* ---------- barra da seleção (é por ela que o celular faz o que o Ctrl faz no computador) ---------- */
function barFlash19(){SEL19.flash=Date.now()+8000;bar19();clearTimeout(SEL19.flashT);SEL19.flashT=setTimeout(bar19,8100)}
function bar19(){
  const st=MAP7.stage;if(!st)return;let el=st.querySelector(':scope>.sel-bar');
  const gm=!!camp3()&&isGM6()&&MAP7.tool==='move';
  const n=SEL19.set.size,full=gm&&(SEL19.multi||n>1||!!SEL19.paste),flash=gm&&!full&&!!SEL19.undo.length&&Date.now()<SEL19.flash;
  if(st.classList.contains('sel-on')!==!!full)st.classList.toggle('sel-on',!!full);
  if(!full&&!flash){if(el&&!el.hidden)el.hidden=true;return}
  if(!el){
    el=document.createElement('div');el.className='sel-bar';el.setAttribute('role','toolbar');el.setAttribute('aria-label','Tokens selecionados');
    el.innerHTML='<p class="sel-txt" role="status"><b></b> <span></span></p><div class="sel-act"></div>';st.append(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-sb]');if(b&&!b.disabled)barAct19(b.dataset.sb)});
  }
  const sel=selToks19([...SEL19.set]),dupable=sel.some(t=>!isPlayerTok19(t)),clip=clipNow19(),btn=(k,l,off,tip)=>`<button type="button" class="sel-btn" data-sb="${k}" ${off?'disabled':''} title="${tip}">${l}</button>`;
  const undo=btn('undo','Desfazer',!SEL19.undo.length,'Desfazer o último movimento em grupo ou a última cópia (Ctrl+Z)');
  let title,hint,acts;
  if(SEL19.paste){title='Colar';hint='Toque no mapa onde os tokens recortados devem aparecer.';acts=btn('cancel','Cancelar',false,'Cancelar a colagem (Esc)')}
  else if(!full){title=SEL19.pending?'Duplicando…':'Feito.';hint='';acts=undo}
  else{
    title=SEL19.pending?'Duplicando…':plural19(n,'selecionado','selecionados');
    hint=SEL19.multi?'Toque marca ou desmarca; arraste um marcado para mover o grupo.':'Arraste um deles para mover o grupo.';
    acts=btn('dup','Duplicar',!dupable,'Criar cópias ao lado (jogadores nunca são duplicados)')+btn('copy','Copiar',!n,'Copiar (Ctrl+C)')+btn('cut','Recortar',!n,'Tirar do mapa para colar em outro lugar (Ctrl+X)')+btn('paste','Colar',!clip?.items?.length,'Colar (Ctrl+V)')+undo+btn('done',SEL19.multi?'Concluir':'Limpar',false,SEL19.multi?'Sair da seleção múltipla':'Desmarcar todos (Esc)');
  }
  const sig=title+'|'+hint+'|'+acts;
  if(el.dataset.sig!==sig){
    const f=document.activeElement&&el.contains(document.activeElement)?document.activeElement.dataset.sb:'';
    el.dataset.sig=sig;el.querySelector('b').textContent=title;el.querySelector('span').textContent=hint;el.querySelector('.sel-act').innerHTML=acts;
    if(f){const b=el.querySelector(`[data-sb="${f}"]:not(:disabled)`)||el.querySelector('[data-sb]:not(:disabled)');b?.focus({preventScroll:true})}
  }
  if(el.hidden)el.hidden=false;
}
function barAct19(k){
  if(k==='dup')dupe19(selToks19([...SEL19.set]));else if(k==='copy')copy19(false);else if(k==='cut')copy19(true);else if(k==='paste')pasteStart19();
  else if(k==='undo')undo19();else if(k==='cancel')pasteCancel19();else if(k==='done'){if(SEL19.multi)multi19(false);selSet19([])}
}

T3.selHover=function(e,p){if(SEL19.paste){SEL19.paste.at={x:p.wx,y:p.wy};mapDraw7()}};
T3.selPaint=function(x,v,g){
  const b=SEL19.box;
  if(b&&MAP7.drag===b){const [ax,ay]=w2s7(v,b.a.x,b.a.y),[bx,by]=w2s7(v,b.b.x,b.b.y);x.save();x.fillStyle='rgba(255,211,107,.12)';x.strokeStyle='#ffd36b';x.lineWidth=1.5;x.setLineDash([6,4]);x.fillRect(Math.min(ax,bx),Math.min(ay,by),Math.abs(bx-ax),Math.abs(by-ay));x.strokeRect(Math.min(ax,bx)+.5,Math.min(ay,by)+.5,Math.abs(bx-ax),Math.abs(by-ay));x.restore()}
  /* grupo sendo arrastado: de onde saiu, quem esbarrou, quem está travado e a distância */
  const d=MAP7.drag,G=d&&d.kind==='group'&&d.G;
  if(G){
    const cs=g.cell*v.s,at=(t,cx,cy)=>{const s=t.s||1,[sx,sy]=w2s7(v,g.ox+(cx+s/2)*g.cell,g.oy+(cy+s/2)*g.cell);return[sx,sy,s*cs/2]};
    x.save();
    G.movers.forEach(m=>{const [sx,sy,r]=at(m.t,m.o.x,m.o.y);x.beginPath();x.arc(sx,sy,Math.max(3,r-3),0,Math.PI*2);x.setLineDash([3,5]);x.lineWidth=1.5;x.strokeStyle='rgba(255,211,107,.75)';x.stroke()});
    if(G.hit){const [sx,sy,r]=at(G.hit.t,G.hit.o.x+G.cur.x,G.hit.o.y+G.cur.y);x.beginPath();x.arc(sx,sy,r+6,0,Math.PI*2);x.setLineDash([]);x.lineWidth=3.5;x.strokeStyle='#ff5a4a';x.stroke()}
    x.setLineDash([]);x.font=`${Math.max(13,Math.min(20,cs*.34))}px system-ui`;x.textAlign='center';x.textBaseline='middle';
    G.locked.forEach(t=>{const [sx,sy,r]=at(t,t.x,t.y);x.fillStyle='rgba(12,8,6,.82)';x.beginPath();x.arc(sx+r*.65,sy-r*.65,Math.max(10,r*.34),0,Math.PI*2);x.fill();x.fillStyle='#fff';x.fillText('🔒',sx+r*.65,sy-r*.65+1)});
    x.restore();
    const lead=G.movers[0];
    if(lead){const h=(lead.t.s||1)/2;mapRuler7(v,g,{x:g.ox+(lead.o.x+h)*g.cell,y:g.oy+(lead.o.y+h)*g.cell},{x:g.ox+(lead.o.x+Math.round(G.cur.x)+h)*g.cell,y:g.oy+(lead.o.y+Math.round(G.cur.y)+h)*g.cell})}
  }
  const P=SEL19.paste;
  if(P&&P.at&&SEL19.clip){
    const cs=g.cell*v.s;x.save();x.globalAlpha=.6;
    pastePlan19(P.at.x,P.at.y).forEach(it=>{const ch=charById(it.charId),sz=(it.s||1)*cs,[sx,sy]=w2s7(v,g.ox+it.x*g.cell,g.oy+it.y*g.cell),cx=sx+sz/2,cy=sy+sz/2,r=sz/2-2;
      x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.save();x.clip();const im=ch&&mapTokImg7(ch);if(im)x.drawImage(im,cx-r,cy-r,r*2,r*2);else{x.fillStyle='#6b4fa0';x.fillRect(cx-r,cy-r,r*2,r*2)}x.restore();
      x.setLineDash([5,4]);x.lineWidth=2;x.strokeStyle='#7dffa8';x.stroke();x.setLineDash([])});
    x.restore();
    const [px,py]=w2s7(v,P.at.x,P.at.y);x.font='700 12px "IBM Plex Sans",system-ui,sans-serif';const tx=`Colar ${SEL19.clip.items.length} aqui`,tw=x.measureText(tx).width+12;
    x.fillStyle='rgba(12,8,6,.85)';x.fillRect(px+14,py+12,tw,20);x.fillStyle='#7dffa8';x.textAlign='left';x.textBaseline='middle';x.fillText(tx,px+20,py+22);
  }
  return false;
};

/* "Duplicar Token" no menu de dois cliques (token de jogador não tem) */
{const _mm19=mapMenu7;mapMenu7=function(t,e){
  const out=_mm19.apply(this,arguments);
  try{
    const m=$('mapMenu'),row=t&&isGM6()&&m&&!m.hidden&&m.querySelector('[data-rm]')?.parentElement;
    if(row&&!isPlayerTok19(t)){const b=document.createElement('button');b.type='button';b.className='mt-chip';b.dataset.dup='';b.textContent='⧉ Duplicar Token';b.onclick=()=>{mapMenu7(null);dupe19([t])};row.prepend(b)}
  }catch(err){console.warn('[T19] menu',err)}
  return out;
}}

/* ---------- teclado ---------- */
/* atalhos: só valem no contexto do mapa (ponteiro sobre ele, o último clique foi nele ou o foco está nele) */
document.addEventListener('pointerdown',e=>{const cv=MAP7.cv;SEL19.ctx=!!(cv&&(e.target===cv||e.target.closest?.('.sel-bar')))},true);
document.addEventListener('focusin',e=>{if(MAP7.cv&&e.target===MAP7.cv){SEL19.ctx=true;TAC10.armed=true}});
const mapBusy19=()=>!!($('modalWrap')?.classList.contains('open')||document.querySelector('.npc-wrap,.cr-wrap'));
function mapCtx19(){
  const cv=MAP7.cv;if(!cv||!cv.isConnected||!cv.offsetParent)return false;
  const a=document.activeElement;if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return false;
  if(mapBusy19())return false;
  return SEL19.ctx||SEL19.over||a===cv;
}
document.addEventListener('keydown',e=>{
  if(!isGM6()||!mapCtx19())return;
  if(e.key==='Escape'&&(SEL19.paste||SEL19.set.size||SEL19.multi)){if(SEL19.paste)pasteCancel19();else if(SEL19.multi)multi19(false);else selSet19([]);return}
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
  if(String(window.getSelection?.()||''))return; /* há texto selecionado: o atalho é do navegador */
  const k=e.key.toLowerCase();
  if(k==='a'){e.preventDefault();const ids=toksNow19().filter(mapTokVisible7).map(t=>t.id);selSet19(ids);toast(ids.length?`${ids.length} tokens selecionados.`:'Não há tokens neste mapa.');return}
  if(k==='c'){e.preventDefault();copy19(false);return}
  if(k==='x'){e.preventDefault();copy19(true);return}
  if(k==='v'){e.preventDefault();if(!e.repeat)pasteStart19();return}
  if(k==='z'&&MAP7.tool==='move'&&SEL19.undo.length){e.preventDefault();undo19()}
});
/* teclado no mapa (todos): , e . trocam de token; Enter, M ou a tecla de menu abrem o menu dele */
function kbPick19(dir){
  const list=toksNow19().filter(mapTokVisible7);if(!list.length){toast('Não há tokens neste mapa.');return}
  const now=MAP7.sel||(SEL19.set.size===1?[...SEL19.set][0]:null),i=list.findIndex(t=>t.id===now),t=list[i<0?(dir>0?0:list.length-1):(i+dir+list.length)%list.length];
  mapMenu7(null);if(isGM6()&&!SEL19.multi)selSet19([t.id]);MAP7.sel=t.id;
  const v=mapView7(),g=mapCfg7(),[cx,cy]=tokCenter10(t),[sx,sy]=w2s7(v,cx,cy);
  if(sx<40||sy<40||sx>v.cw-40||sy>v.ch-40)mapCam7({...MAP7.cam,x:cx/v.W,y:cy/v.H});
  selRefresh19();toast(`Selecionado: ${tokName19(t)} (coluna ${Math.floor((cx-g.ox)/g.cell)+1}, linha ${Math.floor((cy-g.oy)/g.cell)+1}). Enter abre o menu.`);
}
function kbMenu19(){
  const toks=toksNow19(),t=toks.find(q=>q.id===MAP7.sel)||(isGM6()?(SEL19.set.size===1?toks.find(q=>SEL19.set.has(q.id)):null):ctlTok10());
  if(!t||!mapTokVisible7(t)){toast('Escolha um token antes: use as teclas , e .');return}
  MAP7.menuAt=Date.now();mapMenu7(t);
  (document.querySelector('.npc-card .npc-x')||$('mapMenu')?.querySelector('.mm-row button:not(:disabled)'))?.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
  const cv=MAP7.cv;if(!cv||MAP7.tool!=='move'||(e.target!==cv&&e.target!==document.body)||!keyOk10(e)||mapBusy19())return;
  const menu=e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10');
  if(!menu&&(e.ctrlKey||e.metaKey||e.altKey))return;
  if(AI22.routeFor||CB14.aim)return; /* traçando uma rota ou mirando: as teclas são de quem está no meio disso */
  if(menu||e.code==='KeyM'||(e.code==='Enter'&&e.target===cv)){e.preventDefault();if(!e.repeat)kbMenu19();return}
  if(e.code==='Comma'||e.code==='Period'){e.preventDefault();kbPick19(e.code==='Period'?1:-1)}
});
/* setas e WASD com um grupo selecionado: antes do movimento de um token só (js/23) */
document.addEventListener('keydown',e=>{
  const dir=DIRK10[e.code];
  if(!dir||e.ctrlKey||e.metaKey||e.altKey||!isGM6()||!(SEL19.set.size>1||(SEL19.multi&&SEL19.set.size))||MAP7.tool!=='move')return;
  if((e.target!==MAP7.cv&&e.target!==document.body)||!keyOk10(e)||mapBusy19())return;
  e.preventDefault();e.stopPropagation();nudge19(dir[0],dir[1]);
},true);
T3.vttKey=(k,ctrl=true)=>{if(k==='a'){selSet19(toksNow19().map(t=>t.id))}else if(k==='c')copy19(false);else if(k==='x')copy19(true);else if(k==='v')pasteStart19();else if(k==='z')undo19();else if(k==='esc')pasteCancel19()};
function hookCanvas19(){const cv=MAP7.cv;if(!cv||cv.dataset.sel19)return;cv.dataset.sel19='1';cv.addEventListener('pointerenter',()=>SEL19.over=true);cv.addEventListener('pointerleave',()=>{SEL19.over=false;if(SEL19.paste){SEL19.paste.at=null;mapDraw7()}})}
M6.hooks.leave.push(()=>{SEL19.set.clear();SEL19.multi=false;SEL19.clip=null;SEL19.paste=null;SEL19.box=null;SEL19.undo=[];SEL19.flash=0;document.body.classList.remove('vtt-pasting');MAP7.stage?.querySelector(':scope>.sel-bar')?.remove();MAP7.stage?.classList.remove('sel-on')});

/* ===================== MÓDULO 3 · vários mapas e Modo Espectador ===================== */
/* trocar de mapa: os tokens (e a névoa) ficam guardados no mapa antigo e os do mapa novo voltam */
const _use19=mapUse7;
mapUse7=function(key){
  if(!isGM6())return false;
  const from=curKey19(),to=key||BLANK19;
  if(key&&!M6.maps.find(x=>x.key===key))return false;
  if(from===to)return _use19(key);
  const parked={...(M6.state.parked||{})};
  parked[from]={name:mapName19(from),tokens:toksNow19(),fog:M6.state.fog||{on:false,open:[]},at:Date.now()};
  const back=parked[to];delete parked[to];
  const m=key?M6.maps.find(x=>x.key===key):null;
  SEL19.set.clear();MAP7.sel=null;MAP7.live={};if(SEL19.paste)pasteCancel19();
  setState6({map:m?{key:m.key,name:m.name,w:m.w,h:m.h}:null,tokens:back?.tokens||[],fog:back?.fog||{on:false,open:[]},parked});
  mirror19();
  const n=back?.tokens?.length||0,left=parked[from].tokens.length;
  toast(`🗺 ${mapName19(to)}${n?` · ${n} token${n>1?'s':''} guardado${n>1?'s':''} aqui voltaram`:''}${left?` · ${left} ficaram em ${mapName19(from)}`:''}`);
  return true;
};
T3.mapUse=mapUse7;

/* espelho opcional no Supabase: campaigns.maps + campaign_runtime.current_map_id */
async function mirror19(){
  if(!cloud6()||typeof sb()?.rpc!=='function'||SEL19.mirror===false)return;
  const c=camp3();if(!c)return;
  const maps=M6.maps.map(m=>({id:m.key,name:m.name,w:m.w,h:m.h,tokens:(m.key===curKey19()?toksNow19():M6.state.parked?.[m.key]?.tokens||[]).length}));
  const sig=JSON.stringify(maps.map(m=>[m.id,m.name,m.w,m.h]));const sendMaps=sig!==SEL19.mapsSig;
  try{const {error}=await sb().rpc('set_current_map',{p_campaign_id:c.id,p_map_id:curKey19(),p_maps:sendMaps?maps:null});if(!error)SEL19.mapsSig=sig;
    if(error){if(noFn10(error)||/does not exist|schema cache/i.test(error.message||''))SEL19.mirror=false;else console.warn('[T19] espelho do mapa',error)}else SEL19.mirror=true}
  catch(e){SEL19.mirror=false}
}

/* onde está cada personagem: no mapa atual, guardado em outro mapa ou em nenhum */
function charWhere19(charId){
  if(toksNow19().some(t=>t.charId===charId))return{here:true};
  const p=M6.state.parked||{};for(const k in p){if(k!==BLANK19&&M6.maps.length&&!M6.maps.some(m=>m.key===k))continue;/* mapa apagado */if((p[k].tokens||[]).some(t=>t.charId===charId))return{here:false,key:k,name:p[k].name||mapName19(k)}}
  return null;
}
T3.charWhere=charWhere19;
/* estado de espectador de um usuário: todos os personagens dele ficaram em outro mapa */
function specOf19(u){
  const mine=chars3().filter(ch=>ch.ownerId===u&&!gmChar6(ch));if(!mine.length)return null;
  const w=mine.map(ch=>charWhere19(ch.id));if(w.some(x=>x&&x.here))return null;
  const away=w.find(x=>x&&!x.here);return away||null;
}
T3.specOf=specOf19;
let wasSpec19=null;
function specPaint19(){
  if(!camp3())return;
  hookCanvas19();
  const st=$('mapStage');
  /* jogador */
  if(st){
    const me=isGM6()?null:specOf19(uid3());let ov=$('specOv');
    st.classList.toggle('spec-on',!!me);
    if(me){
      if(!ov){ov=document.createElement('div');ov.id='specOv';ov.className='spec-ov';ov.setAttribute('role','status');st.append(ov)}
      const sig=me.key+'|'+mapName19(curKey19());
      if(ov.dataset.sig!==sig){ov.dataset.sig=sig;ov.innerHTML=`<div class="spec-box"><div class="spec-eye" aria-hidden="true"></div><b>Modo Espectador</b><p>O Mestre está mostrando <b>${esc(mapName19(curKey19()))}</b>. O seu personagem ficou em <b>${esc(me.name)}</b>.</p><p class="sub">Você volta a jogar quando o Mestre retornar para lá ou trouxer o seu token para cá.</p><div class="inline"><button type="button" class="btn primary small" id="specArc">🕹 Jogar no Tulpa Arcade</button><button type="button" class="btn small" id="specWait">Só assistir</button></div></div>`;
        $('specArc').onclick=()=>{if(T3.mgOpen)T3.mgOpen();else document.getElementById('mgOpenBtn')?.click()};
        $('specWait').onclick=()=>ov.classList.add('mini')}
    }else ov?.remove();
    if(wasSpec19!==null&&wasSpec19&&!me){toast('🎲 Você está de volta à cena!');fx5('confirm')}
    if(wasSpec19!==null&&!wasSpec19&&me){toast(`👁 Modo Espectador: o seu personagem ficou em ${me.name}.`)}
    wasSpec19=!!me;MG.specWas=!!me;
  }
  /* olho riscado nos assentos de quem está assistindo */
  $$('#tableCharacters .table-char[data-uid]').forEach(card=>{
    const u=card.dataset.uid,sp=card.classList.contains('seat')?specOf19(u):null;let b=card.querySelector('.spec-badge');
    card.classList.toggle('spec',!!sp);
    if(!sp){b?.remove();return}
    const t=`Espectador · personagem em ${sp.name}`;
    if(!b){b=document.createElement('span');b.className='spec-badge';b.setAttribute('role','img');card.append(b)}
    if(b.title!==t){b.title=t;b.setAttribute('aria-label',t);b.innerHTML='<span class="spec-eye sm" aria-hidden="true"></span>'}
  });
}
onState6(()=>{selSync19();bar19();specPaint19()});
M6.hooks.layout.push(specPaint19,bar19);
setInterval(()=>{try{if(camp3()&&$('mapStage'))specPaint19()}catch(e){}},1200);
/* a lista de mapas mostra quantos tokens ficaram em cada um */
const _list19=mapListHtml7;
mapListHtml7=function(){
  _list19();M6.mapsLoaded19=true;const l=$('mapList');if(!l)return;
  $$('li',l).forEach(li=>{const b=li.querySelector('[data-muse]');if(!b)return;const k=b.dataset.muse,n=k===curKey19()?toksNow19().length:(M6.state.parked?.[k]?.tokens||[]).length;
    if(n&&!li.querySelector('.mu-n')){const s=document.createElement('small');s.className='mu-n';s.textContent=` · ${n} token${n>1?'s':''}`;li.querySelector('.mu-t')?.append(s)}});
};
T3.charById=charById;T3.mapCfg=()=>mapCfg7();T3.mapCam=c=>mapCam7(c);
T3.vttCtx=()=>{const cv=MAP7.cv,a=document.activeElement,m=$('modalWrap');return{cv:!!cv,conn:cv?.isConnected,op:!!cv?.offsetParent,act:a&&a.tagName+'#'+a.id,modal:m?{cls:m.className,op:!!m.offsetParent}:null,ctx:SEL19.ctx,over:SEL19.over,gm:isGM6(),tool:MAP7.tool}};
T3.vttDbg=()=>({sel:[...SEL19.set],clip:SEL19.clip,paste:!!SEL19.paste,parked:M6.state.parked,cur:curKey19(),mirror:SEL19.mirror});

