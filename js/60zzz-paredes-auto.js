/* TULPA · paredes e portas automáticas (só o Mestre, no editor ✏ do mapa).
   1. Analisa a imagem no próprio aparelho: parede = faixa de cor uniforme entre dois contornos escuros.
   2. "Sala automática": clique dentro de um cômodo para contornar e completar o que faltou.
   3. Revisão pela IA (opcional; Edge Function perseus-paredes).
   Nada é gravado antes de "Aplicar"; tudo passa por geoSet10 (entra no Desfazer). */
(function(){
'use strict';
const CW=35;                 /* lado do quadrado na imagem de trabalho, em pixels */
const S={prev:null,sens:50,doors:true,pick:false,color:null,key:'',busy:false,cache:null,sig:''};

/* ---------- análise pura (sem DOM): img = {data,width,height} ---------- */
function plane(img,vert){
  const W=vert?img.height:img.width,H=vert?img.width:img.height,d=img.data,iw=img.width;
  const rgb=new Uint8Array(W*H*3),lum=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(vert?x*iw+y:y*iw+x)*4,j=y*W+x,r=d[i],g=d[i+1],b=d[i+2];
    rgb[j*3]=r;rgb[j*3+1]=g;rgb[j*3+2]=b;lum[j]=(r+g+b)/3;
  }
  return{W,H,rgb,lum};
}
const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]};
const diff=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
/* faixas claras entre dois trechos escuros, coluna por coluna, encadeadas na horizontal */
function bands(P,o){
  const{W,H,rgb,lum}=P,open=[],all=[];
  for(let x=0;x<W;x++){
    const runs=[];let from=0,dk=lum[x]<o.dark;
    for(let y=1;y<=H;y++){
      const n=y<H?lum[y*W+x]<o.dark:!dk;
      if(n!==dk){runs.push([from,y,dk]);from=y;dk=n}
    }
    for(let k=open.length-1;k>=0;k--)if(x-open[k].x1>4){all.push(open[k]);open.splice(k,1)}
    for(let i=1;i<runs.length-1;i++){
      const[y0,y1,isDark]=runs[i],t=y1-y0;
      if(isDark||t<o.tMin||t>o.tMax)continue;
      const ch=[[],[],[]];
      for(let y=y0;y<y1;y++){const j=(y*W+x)*3;ch[0].push(rgb[j]);ch[1].push(rgb[j+1]);ch[2].push(rgb[j+2])}
      const col=[med(ch[0]),med(ch[1]),med(ch[2])],c=(y0+y1)/2;
      const s=open.find(q=>x>q.x1&&Math.abs(c-q.c[q.c.length-1])<=2&&Math.abs(t-q.t[q.t.length-1])<=4&&diff(col,q.col[q.col.length-1])<28);
      if(s){s.x1=x;s.c.push(c);s.t.push(t);s.col.push(col)}
      else open.push({x0:x,x1:x,c:[c],t:[t],col:[col]});
    }
  }
  const out=[];
  all.concat(open).forEach(s=>{
    const n=s.x1-s.x0+1;if(n<o.minRun||s.c.length<.8*n)return;
    const mean=s.c.reduce((a,b)=>a+b,0)/s.c.length;
    if(Math.sqrt(s.c.reduce((a,b)=>a+(b-mean)**2,0)/s.c.length)>=2)return;
    out.push({p0:s.x0,p1:s.x1+1,c:med(s.c.slice()),t:med(s.t.slice()),col:[0,1,2].map(k=>med(s.col.map(q=>q[k])))});
  });
  return out;
}
function opts(sens){
  const k=Math.max(0,Math.min(100,sens))/100;
  return{dark:16+16*k,tol:16+22*k,tMin:6,tMax:24,minRun:Math.round(CW*.4),keep:CW*(6.5-3*k)};
}
const both=(img,o)=>['h','v'].flatMap(d=>bands(plane(img,d==='v'),o).map(s=>(s.o=d,s)));
/* a cor de parede é a que soma mais comprimento entre as faixas longas */
function wallColor(segs){
  let best=null,bw=0;
  for(const s of segs){
    const m=(s.col[0]+s.col[1]+s.col[2])/3;
    if(s.p1-s.p0<CW||m<35||Math.max(...s.col)-Math.min(...s.col)>40)continue;
    let w=0;for(const q of segs)if(q.p1-q.p0>=CW&&diff(q.col,s.col)<16)w+=q.p1-q.p0;
    if(w>bw){bw=w;best=s.col}
  }
  return best;
}
function merge(list){
  list.sort((a,b)=>a.c-b.c||a.p0-b.p0);
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j];
    if(a.o!==b.o||Math.abs(a.c-b.c)>6)continue;
    if(Math.max(a.p0,b.p0)-Math.min(a.p1,b.p1)>CW*.45)continue;
    const la=a.p1-a.p0,lb=b.p1-b.p0;
    a.c=(a.c*la+b.c*lb)/(la+lb);a.p0=Math.min(a.p0,b.p0);a.p1=Math.max(a.p1,b.p1);
    list.splice(j,1);j=i;
  }
  return list;
}
const touch=(a,b,tol)=>a.o!==b.o
  ?a.c>=b.p0-tol&&a.c<=b.p1+tol&&b.c>=a.p0-tol&&b.c<=a.p1+tol
  :Math.abs(a.c-b.c)<=tol&&Math.max(a.p0,b.p0)-Math.min(a.p1,b.p1)<=tol;
/* encosta as pontas nas paredes que cruzam */
function snapEnds(list){
  list.forEach(s=>['p0','p1'].forEach(k=>{
    let best=null,bd=CW*.6;
    for(const q of list){
      if(q.o===s.o||s.c<q.p0-CW*.6||s.c>q.p1+CW*.6)continue;
      const d=Math.abs(q.c-s[k]);if(d<bd){bd=d;best=q.c}
    }
    if(best!=null)s[k]=best;
  }));
  return list.filter(s=>s.p1-s.p0>4);
}
/* móveis ficam soltos; parede se liga a parede: fica o grupo ligado que soma comprimento suficiente */
function connected(list,keep){
  const group=list.map((_,i)=>i),root=i=>{while(group[i]!==i)i=group[i]=group[group[i]];return i};
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(touch(list[i],list[j],CW*.35))group[root(i)]=root(j);
  const total={};list.forEach((s,i)=>{total[root(i)]=(total[root(i)]||0)+s.p1-s.p0});
  return list.filter((s,i)=>total[root(i)]>=keep);
}
/* porta = vão de 0,7 a 2,8 quadrados entre duas paredes alinhadas */
function doorGaps(list){
  const out=[];
  for(const a of list){
    let next=null;
    for(const b of list){
      if(b===a||b.o!==a.o||Math.abs(a.c-b.c)>6||b.p0<a.p1)continue;
      if(!next||b.p0<next.p0)next=b;
    }
    if(!next)continue;
    const g=next.p0-a.p1;if(g<CW*.7||g>CW*2.8)continue;
    const cross=list.some(q=>q.o!==a.o&&q.c>a.p1+5&&q.c<next.p0-5&&a.c>=q.p0-5&&a.c<=q.p1+5);
    if(!cross)out.push({o:a.o,c:(a.c+next.c)/2,p0:a.p1,p1:next.p0,door:true});
  }
  return out;
}
const xy=s=>s.o==='h'?[[s.p0,s.c],[s.p1,s.c]]:[[s.c,s.p0],[s.c,s.p1]];
function detect(img,{sens=50,color=null,doors=true}={}){
  const o=opts(sens),raw=both(img,o),col=color||wallColor(raw);
  if(!col)return{segs:[],color:null,raw};
  let list=raw.filter(s=>diff(s.col,col)<=o.tol);
  list=connected(snapEnds(merge(list)),o.keep);
  const all=list.concat(doors?doorGaps(list):[]);
  const segs=all.map(s=>{const[a,b]=xy(s);return{a,b,door:!!s.door}});
  return{segs,color:col,raw};
}

/* ---------- sala por clique: preenche a partir do ponto até encontrar parede ---------- */
function dist(px,py,a,b){
  const ex=b[0]-a[0],ey=b[1]-a[1],l=ex*ex+ey*ey,u=l?Math.max(0,Math.min(1,((px-a[0])*ex+(py-a[1])*ey)/l)):0;
  return Math.hypot(px-a[0]-ex*u,py-a[1]-ey*u);
}
function stroke(mask,W,H,a,b,r){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]))||1;
  for(let i=0;i<=n;i++){
    const cx=Math.round(a[0]+(b[0]-a[0])*i/n),cy=Math.round(a[1]+(b[1]-a[1])*i/n);
    for(let y=Math.max(0,cy-r);y<=Math.min(H-1,cy+r);y++)for(let x=Math.max(0,cx-r);x<=Math.min(W-1,cx+r);x++)mask[y*W+x]=1;
  }
}
function simplify(pts,eps){
  if(pts.length<3)return pts;
  const a=pts[0],b=pts[pts.length-1];let far=0,at=0;
  for(let i=1;i<pts.length-1;i++){const d=dist(pts[i][0],pts[i][1],a,b);if(d>far){far=d;at=i}}
  if(far<=eps)return[a,b];
  return simplify(pts.slice(0,at+1),eps).slice(0,-1).concat(simplify(pts.slice(at),eps));
}
/* contorno externo de um conjunto de blocos (arestas viradas para fora, encadeadas) */
function outline(fill,W,H){
  const next=new Map(),key=(x,y)=>y*(W+1)+x,has=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&fill[y*W+x];
  const add=(x0,y0,x1,y1)=>{const k=key(x0,y0);(next.get(k)||next.set(k,[]).get(k)).push([x1,y1])};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(!fill[y*W+x])continue;
    if(!has(x,y-1))add(x,y,x+1,y);if(!has(x+1,y))add(x+1,y,x+1,y+1);
    if(!has(x,y+1))add(x+1,y+1,x,y+1);if(!has(x-1,y))add(x,y+1,x,y);
  }
  let best=[],ba=0;
  while(next.size){
    const start=next.keys().next().value,loop=[];let k=start;
    for(;;){
      const l=next.get(k);if(!l)break;
      const p=l.pop();if(!l.length)next.delete(k);
      loop.push(p);k=key(p[0],p[1]);if(k===start)break;
    }
    let area=0;loop.forEach((p,i)=>{const q=loop[(i+1)%loop.length];area+=p[0]*q[1]-q[0]*p[1]});
    if(Math.abs(area)>ba){ba=Math.abs(area);best=loop}
  }
  return best;
}
/* walls = [{a,b}] já conhecidas (em pixels de trabalho). Devolve o polígono do cômodo ou null se vazar. */
function room(img,raw,color,px,py,walls,sens){
  const o=opts(sens),B=5,W=Math.ceil(img.width/B),H=Math.ceil(img.height/B);let m=new Uint8Array(W*H);
  const line=(a,b,r)=>stroke(m,W,H,[a[0]/B,a[1]/B],[b[0]/B,b[1]/B],r);
  if(color)raw.forEach(s=>{if(s.p1-s.p0>=CW*1.6&&diff(s.col,color)<=o.tol+6){const[a,b]=xy(s);line(a,b,1)}});
  walls.forEach(w=>line(w.a,w.b,1));
  let sx=Math.floor(px/B),sy=Math.floor(py/B);
  if(sx<0||sy<0||sx>=W||sy>=H)return null;
  /* clicou em cima de um móvel ou de uma linha: usa o ponto livre mais próximo */
  if(m[sy*W+sx]){
    let best=null,bd=1e9;
    for(let y=sy-6;y<=sy+6;y++)for(let x=sx-6;x<=sx+6;x++){const q=Math.hypot(x-sx,y-sy);if(q<bd&&x>=0&&y>=0&&x<W&&y<H&&!m[y*W+x]){bd=q;best=[x,y]}}
    if(!best)return null;[sx,sy]=best;
  }
  const around=i=>{const x=i%W,y=(i/W)|0,l=[];if(x)l.push(i-1);if(x<W-1)l.push(i+1);if(y)l.push(i-W);if(y<H-1)l.push(i+W);return l};
  const flood=bar=>{
    if(bar[sy*W+sx])return null;
    const fill=new Uint8Array(W*H),stack=[sy*W+sx];fill[stack[0]]=1;let n=0;
    while(stack.length){
      const i=stack.pop();n++;
      for(const j of around(i))if(!fill[j]&&!bar[j]){fill[j]=1;stack.push(j)}
    }
    return n<12?null:fill;
  };
  /* lado de fora do prédio: o que se alcança pela borda da imagem com os vãos grandes fechados.
     Quem clica dentro não escapa para lá pela porta da rua; quem clica fora preenche o lado de fora. */
  /* fecha os vãos (engrossa e depois afina) numa grade com folga, para a margem estreita do mapa não sumir */
  const outside=seal=>{
    const pad=seal+1,PW=W+pad*2,PH=H+pad*2;
    const spread=(set,times)=>{
      for(let k=0;k<times;k++){const next=set.slice();
        for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){const i=y*PW+x;if(!set[i])continue;
          if(x)next[i-1]=1;if(x<PW-1)next[i+1]=1;if(y)next[i-PW]=1;if(y<PH-1)next[i+PW]=1}
        set=next}
      return set;
    };
    const big=new Uint8Array(PW*PH);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)big[(y+pad)*PW+x+pad]=m[y*W+x];
    const wide=spread(big,seal),hole=spread(wide.map(v=>v?0:1),seal),shut=hole.map((v,i)=>big[i]||!v?1:0);
    const seen=new Uint8Array(PW*PH),todo=[0];seen[0]=1;
    while(todo.length){const i=todo.pop(),x=i%PW,y=(i/PW)|0;
      for(const j of[x?i-1:-1,x<PW-1?i+1:-1,y?i-PW:-1,y<PH-1?i+PW:-1])if(j>=0&&!seen[j]&&!shut[j]){seen[j]=1;todo.push(j)}}
    const res=new Uint8Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)res[y*W+x]=seen[(y+pad)*PW+x+pad];
    return res;
  };
  let out=null;
  for(const seal of[4,8,12,16]){const o=outside(seal);if(!o[sy*W+sx]&&o.some(v=>v)){out=o;break}}
  const solid=m;
  if(out)m=m.map((v,i)=>v||out[i]);
  /* engrossa as paredes aos poucos para fechar vãos; só corta quando o preenchimento tomou quase meio mapa (vazamento) */
  let thick=m;const tries=[];
  for(let k=0;k<=7;k++){
    const f=flood(thick);
    if(f)tries.push({k,f,n:f.reduce((a,v)=>a+v,0)});
    const next=thick.slice();
    for(let i=0;i<thick.length;i++)if(thick[i])for(const j of around(i))next[j]=1;
    thick=next;
  }
  if(!tries.length)return null;
  let pick=tries[0];
  for(let i=1;i<tries.length;i++)if(tries[i].n<tries[i-1].n*.7&&tries[i-1].n>W*H*.4&&tries[i].n>W*H*.02)pick=tries[i];
  let fill=pick.f;const r=pick.k;
  for(let k=0;k<r;k++){
    const next=fill.slice();
    for(let i=0;i<fill.length;i++)if(fill[i])for(const j of around(i))if(!m[j])next[j]=1;
    fill=next;
  }
  const loop=outline(fill,W,H);if(loop.length<4)return null;
  /* divide o laço no ponto mais distante para simplificar as duas metades */
  let at=0,far=0;loop.forEach((p,i)=>{const d=Math.hypot(p[0]-loop[0][0],p[1]-loop[0][1]);if(d>far){far=d;at=i}});
  let eps=1.6,pts;
  /* 60 pontos: o cômodo aceita até 64 */
  do{
    pts=simplify(loop.slice(0,at+1),eps).slice(0,-1).concat(simplify(loop.slice(at).concat([loop[0]]),eps).slice(0,-1));
    eps*=1.4;
  }while(pts.length>60);
  if(pts.length<3)return null;
  const clamp=(v,max)=>Math.min(v,max),res=pts.map(p=>[clamp(p[0]*B,img.width),clamp(p[1]*B,img.height)]);
  /* solid(x,y): há parede de verdade ali? (contorno em vão aberto ou na borda não vira parede) */
  res.solid=(x,y)=>{if(x<CW*.5||y<CW*.5||x>img.width-CW*.5||y>img.height-CW*.5)return false;
    const cx=Math.floor(x/B),cy=Math.floor(y/B);
    for(let j=cy-3;j<=cy+3;j++)for(let i=cx-3;i<=cx+3;i++)if(i>=0&&j>=0&&i<W&&j<H&&solid[j*W+i])return true;
    return false};
  return res;
}
/* trechos do segmento que ainda não têm parede por perto */
function uncovered(a,b,walls,tol){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len/4)),out=[];let from=null;
  const at=i=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];
  for(let i=0;i<=n;i++){
    const p=at(i),free=!walls.some(w=>dist(p[0],p[1],w.a,w.b)<=tol);
    if(free&&from==null)from=i;
    if((!free||i===n)&&from!=null){const q=at(from),r=at(free?i:i-1);if(Math.hypot(r[0]-q[0],r[1]-q[1])>=CW*.7)out.push({a:q,b:r});from=null}
  }
  return out;
}
T3.paredes={detect,room,uncovered,CW};

/* ---------- ligação com o mapa ---------- */
function work(){
  if(!MAP7.img||!M6.state.map)return null;
  const g=mapCfg7(),{W,H}=mapWorld7();
  const k=Math.min(CW/g.cell,2000/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),sig=MAP7.imgKey+'|'+w+'x'+h;
  if(S.cache?.sig!==sig){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const x=cv.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(MAP7.img,0,0,w,h);
    S.cache={sig,cv,img:x.getImageData(0,0,w,h),k:w/W};
  }
  return S.cache;
}
const toWorld=(p,k)=>[p[0]/k,p[1]/k];
const toWork=(w,k)=>({a:[w.a[0]*k,w.a[1]*k],b:[w.b[0]*k,w.b[1]*k]});
function run(){
  const c=work();if(!c){toast('Carregue a imagem do mapa primeiro.');return}
  const r=detect(c.img,{sens:S.sens,color:S.color,doors:S.doors}),have=geo10().walls.map(w=>toWork(w,c.k));
  /* o que já está desenhado não volta na prévia */
  const segs=r.segs.filter(s=>uncovered(s.a,s.b,have,CW*.35).length).map(s=>({a:toWorld(s.a,c.k),b:toWorld(s.b,c.k),door:s.door}));
  S.prev=segs;S.key=geoKey10();
  panel();mapDraw7();
}
function stop(){S.prev=null;S.pick=false;S.color=null;panel();mapDraw7()}
function apply(){
  if(!S.prev||S.key!==geoKey10())return stop();
  const g=geo10(),room=800-g.walls.length,add=S.prev.slice(0,Math.max(0,room));
  add.forEach(s=>g.walls.push({id:'w'+rid(),a:s.a,b:s.b,...(s.door?{door:{open:false,locked:false}}:{})}));
  geoSet10(g);
  toast(add.length<S.prev.length?`Limite de 800 paredes: ${add.length} de ${S.prev.length} aplicadas.`:`${add.length} paredes e portas aplicadas. Desfazer (Ctrl+Z) tira tudo.`);
  stop();
}
function autoRoom(wx,wy){
  const c=work();if(!c){toast('Carregue a imagem do mapa primeiro.');return}
  const g=geo10(),det=detect(c.img,{sens:S.sens,color:S.color}),have=g.walls.map(w=>toWork(w,c.k));
  /* os vãos de porta detectados também fecham o contorno, senão o preenchimento vaza */
  const pts=room(c.img,det.raw,det.color,wx*c.k,wy*c.k,have.concat(det.segs),S.sens);
  if(!pts){toast('Não há piso livre aqui. Clique num ponto vazio do ambiente.');return}
  const edges=pts.map((p,i)=>({a:p,b:pts[(i+1)%pts.length]}));
  const near=(p,list)=>list.some(e=>dist(p[0],p[1],e.a,e.b)<=CW*.8);
  let n=0;
  const put=s=>{if(g.walls.length>=800)return;g.walls.push({id:'w'+rid(),a:toWorld(s.a,c.k),b:toWorld(s.b,c.k),...(s.door?{door:{open:false,locked:false}}:{})});have.push(s);n++};
  /* primeiro as linhas detectadas que cercam o cômodo (mais precisas), depois o que ainda faltar do contorno */
  det.segs.forEach(s=>{if(near([(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2],edges)&&uncovered(s.a,s.b,have,CW*.35).length)put(s)});
  edges.forEach(e=>uncovered(e.a,e.b,have,CW*.8).forEach(q=>{
    let hit=0;for(let i=0;i<=8;i++)if(pts.solid(q.a[0]+(q.b[0]-q.a[0])*i/8,q.a[1]+(q.b[1]-q.a[1])*i/8))hit++;
    if(hit>=7)put(q);
  }));
  const world=pts.map(p=>toWorld(p,c.k)),area=polyArea10(world);
  /* não repete: só pula se já houver um cômodo de tamanho parecido no ponto clicado */
  if(!roomAt10(g.rooms,wx,wy).some(r=>Math.abs(polyArea10(r.pts)-area)<area*.25))g.rooms.push({id:'r'+rid(),name:'Cômodo '+(g.rooms.length+1),pts:world,open:false,reset:0});
  geoSet10(g);
  toast(n?`Cômodo contornado: ${n} paredes e portas novas.`:'Cômodo contornado (as paredes já existiam).');
}
/* revisão pela IA: manda a imagem com as linhas numeradas */
async function review(){
  const c=work();if(!c||!S.prev?.length||S.busy)return;
  const key=S.key,list=S.prev,cv=document.createElement('canvas');cv.width=c.cv.width;cv.height=c.cv.height;
  const x=cv.getContext('2d');x.drawImage(c.cv,0,0);x.font='bold 13px sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=3;
  list.forEach((s,i)=>{const a=[s.a[0]*c.k,s.a[1]*c.k],b=[s.b[0]*c.k,s.b[1]*c.k];x.strokeStyle=s.door?'#00e5ff':'#00ff4c';x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()});
  list.forEach((s,i)=>{const mx=(s.a[0]+s.b[0])/2*c.k,my=(s.a[1]+s.b[1])/2*c.k,t=String(i+1),w=x.measureText(t).width+6;x.fillStyle='#000';x.fillRect(mx-w/2,my-8,w,16);x.fillStyle=s.door?'#00e5ff':'#00ff4c';x.fillText(t,mx,my)});
  S.busy=true;panel();
  try{
    const{data,error}=await sb().functions.invoke('perseus-paredes',{body:{image:cv.toDataURL('image/jpeg',.85).split(',')[1],total:list.length}});
    if(error){let msg='';try{msg=(await error.context.json()).error}catch(e){}throw new Error(msg||'a função perseus-paredes não respondeu')}
    if(S.prev!==list||key!==geoKey10())return;
    const ids=v=>new Set((Array.isArray(v)?v:[]).map(Number));
    const out=ids(data.remover),doors=ids(data.portas),walls=ids(data.paredes);
    let nd=0,nw=0;
    S.prev=list.filter((s,i)=>!out.has(i+1)).map(s=>{
      const i=list.indexOf(s)+1;
      if(!s.door&&doors.has(i)){nd++;return{...s,door:true}}
      if(s.door&&walls.has(i)){nw++;return{...s,door:false}}
      return s;
    });
    toast(`IA: ${list.length-S.prev.length} linhas removidas, ${nd} viraram porta, ${nw} viraram parede.`);
  }catch(e){toast('IA indisponível: '+(e.message||e)+'. A prévia continua como estava.')}
  finally{S.busy=false;panel();mapDraw7()}
}

/* ---------- painel da prévia ---------- */
function panel(){
  const st=MAP7.stage;if(!st)return;
  let el=st.querySelector('#paredesAuto');
  if(!S.prev){el?.remove();S.sig='';return}
  if(!el){
    el=document.createElement('div');el.id='paredesAuto';S.sig='';
    el.innerHTML=`<div class="pa-box" role="group" aria-label="Paredes automáticas">
      <strong class="pa-n" role="status"></strong>
      <span class="pa-help">Verde: parede · azul: porta. Clique numa linha para trocar (parede → porta → tirar).</span>
      <label class="pa-sens">Sensibilidade <input type="range" min="0" max="100" step="5" data-pa="sens"></label>
      <label class="pa-chk"><input type="checkbox" data-pa="doors"> Sugerir portas</label>
      <div class="pa-btns"><button type="button" data-pa="pick">Escolher cor da parede</button><button type="button" data-pa="ai">Revisar com IA</button><button type="button" data-pa="cancel">Cancelar</button><button type="button" class="pa-ok" data-pa="ok">Aplicar</button></div></div>`;
    st.appendChild(el);
    el.addEventListener('pointerdown',e=>e.stopPropagation());
    el.addEventListener('change',e=>{const k=e.target.dataset.pa;if(k==='sens'){S.sens=Number(e.target.value);run()}else if(k==='doors'){S.doors=e.target.checked;run()}});
    el.addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.pa;
      if(k==='ok')apply();else if(k==='cancel')stop();else if(k==='ai')review();
      else if(k==='pick'){S.pick=!S.pick;panel();if(S.pick)toast('Clique no meio de uma parede do mapa.')}});
    el.querySelector('[data-pa="sens"]').value=S.sens;el.querySelector('[data-pa="doors"]').checked=S.doors;
  }
  const doors=S.prev.filter(s=>s.door).length,sig=[S.prev.length,doors,S.pick,S.busy].join();
  if(sig===S.sig)return;S.sig=sig;
  el.querySelector('.pa-n').textContent=S.prev.length?`${S.prev.length-doors} paredes e ${doors} portas encontradas`:'Nada novo encontrado: suba a sensibilidade ou escolha a cor da parede';
  el.querySelector('[data-pa="pick"]').setAttribute('aria-pressed',S.pick);
  const ai=el.querySelector('[data-pa="ai"]');ai.disabled=S.busy||!S.prev.length;ai.textContent=S.busy?'Analisando…':'Revisar com IA';
  el.querySelector('[data-pa="ok"]').disabled=!S.prev.length;
}

const _row=editRow10,_tool=tacTool10,_down=editDown10,_paint=paintEditor10,_hint=editHint10;
editRow10=function(){
  const chip=(id,l,on)=>`<button type="button" class="mt-chip ${on?'on':''}" data-mt="e:${id}" aria-pressed="${on?'true':'false'}">${l}</button>`;
  return _row.apply(this,arguments).replace('<span class="mt-sep"></span>',chip('autoroom','✨ Sala automática',TAC10.edit==='autoroom')+chip('detect','🔍 Detectar paredes',false)+'<span class="mt-sep"></span>');
};
tacTool10=function(id){
  if(isGM6()&&id==='e:detect'){if(TAC10.poly)polyClose10();TAC10.chain=null;TAC10.doorA=null;run();return true}
  if(isGM6()&&id==='e:autoroom'){if(TAC10.poly)polyClose10();TAC10.edit='autoroom';TAC10.chain=null;TAC10.doorA=null;actButton10();return true}
  if(id==='e:done'||id==='edit')stop();
  return _tool.apply(this,arguments);
};
editDown10=function(e,p){
  if(e.button===0&&S.prev&&S.key===geoKey10()){
    if(S.pick){
      const c=work(),x=Math.round(p.wx*c.k),y=Math.round(p.wy*c.k);
      if(x>=0&&y>=0&&x<c.img.width&&y<c.img.height){const i=(y*c.img.width+x)*4;S.color=[...c.img.data.slice(i,i+3)];S.pick=false;run()}
      return true;
    }
    let best=null,bd=10/p.v.s;
    S.prev.forEach(s=>{const d=dist(p.wx,p.wy,s.a,s.b);if(d<bd){bd=d;best=s}});
    if(best){if(best.door)S.prev=S.prev.filter(s=>s!==best);else best.door=true;panel();mapDraw7()}
    return true;
  }
  if(e.button===0&&TAC10.edit==='autoroom'){autoRoom(p.wx,p.wy);return true}
  return _down.apply(this,arguments);
};
paintEditor10=function(x,v,g,isM){
  _paint.apply(this,arguments);
  if(!S.prev)return;
  if(!isM||MAP7.tool!=='edit'||S.key!==geoKey10()){S.prev=null;S.pick=false;panel();return}
  x.save();x.lineCap='round';
  S.prev.forEach(s=>{const a=w2s7(v,...s.a),b=w2s7(v,...s.b);
    x.beginPath();x.moveTo(...a);x.lineTo(...b);x.lineWidth=7;x.strokeStyle='rgba(0,0,0,.7)';x.stroke();
    x.lineWidth=3.5;x.strokeStyle=s.door?'#00e5ff':'#3dff7a';x.setLineDash(s.door?[7,5]:[]);x.stroke();x.setLineDash([])});
  x.restore();
  panel();
};
editHint10=function(){return TAC10.edit==='autoroom'?'Sala automática: clique no piso de um cômodo para contornar as paredes e criar o cômodo.':_hint.apply(this,arguments)};
})();
