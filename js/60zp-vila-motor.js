/* ===================================================================
   TULPA · VILA DO PERSEUS — motor (sob demanda, pelo js/60d)
   Só ferramentas: sprites direcionais do Perseus (3 poses em assets/,
   com desenho em canvas de reserva), pelagens e chapéus equipados por
   cima do sprite, caminho com desvio de obstáculos e presença ao vivo.
   Nada aqui mexe em regra do RPG, ficha de combate ou estado da mesa.
   Cenas, janelas e HUD ficam no js/60zq. IIFE: publica só T3.vilaKit.
   =================================================================== */
(function(){
  'use strict';
  if(window.__vilaMotor60zp)return;
  window.__vilaMotor60zp=true;

  const VER=T3.arcLoader?T3.arcLoader.version:'';
  const TAU=Math.PI*2;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;

  /* ===================== sprites ===================== */
  /* âncoras medidas na arte (0 a 1): topo da cabeça e olhos */
  const POSE={
    frente:{h:84,head:[.50,.13],eyes:[[.35,.32],[.64,.32]]},
    costas:{h:84,head:[.50,.13],eyes:null},
    lado:{h:90,head:[.40,.15],eyes:[[.28,.36],[.47,.39]]}
  };
  const IMG={};
  let loading=null;
  /* reserva no mesmo traço, caso um arquivo não chegue */
  function fallback(pose){
    const c=document.createElement('canvas');c.width=pose==='lado'?166:239;c.height=pose==='lado'?236:220;
    const x=c.getContext('2d');x.fillStyle='#b8dafe';x.strokeStyle='#07070a';x.lineWidth=11;x.lineJoin=x.lineCap='round';
    x.beginPath();
    if(pose==='lado'){x.moveTo(70,12);x.quadraticCurveTo(110,45,140,75);x.quadraticCurveTo(160,130,158,190);x.lineTo(140,226);x.lineTo(40,226);x.quadraticCurveTo(10,170,14,110);x.quadraticCurveTo(10,60,45,50)}
    else{x.moveTo(52,14);x.lineTo(88,40);x.lineTo(152,40);x.lineTo(188,14);x.lineTo(196,70);x.quadraticCurveTo(210,130,232,170);x.lineTo(204,180);x.lineTo(206,212);x.lineTo(34,212);x.lineTo(36,180);x.lineTo(8,170);x.quadraticCurveTo(30,130,44,70)}
    x.closePath();x.fill();x.stroke();
    x.fillStyle='#07070a';
    const e=POSE[pose].eyes;if(e){e.forEach(([u,v])=>{x.beginPath();x.arc(u*c.width,v*c.height,8,0,TAU);x.fill()});
      if(pose==='frente'){x.beginPath();x.arc(120,78,13,0,Math.PI);x.fill()}}
    else{x.lineWidth=8;x.beginPath();x.moveTo(100,150);x.quadraticCurveTo(135,170,118,206);x.moveTo(139,150);x.quadraticCurveTo(105,170,122,206);x.stroke()}
    return c;
  }
  function loadSprites(){
    if(loading)return loading;
    try{sprLoad()}catch(e){}
    loading=Promise.all(Object.keys(POSE).map(p=>new Promise(res=>{
      const im=new Image();im.onload=()=>{IMG[p]=im;res()};im.onerror=()=>{IMG[p]=fallback(p);res()};
      im.src='assets/perseus-'+p+'.webp'+(VER?'?v='+VER:'');
    })));
    return loading;
  }

  /* cor da pelagem: amostra o sprite antigo vestido com ela (serve para qualquer pelagem nova) */
  const TONE={};
  function toneOf(sk){
    if(!sk||sk==='orig'||!SPR.ok)return null;if(sk in TONE)return TONE[sk];
    try{const im=petImg20({sk},-1);if(!im)return null;
      const d=im.getContext('2d').getImageData(0,0,128,128).data;let r=0,g=0,b=0,n=0;
      for(let i=0;i<d.length;i+=8)if(d[i+3]>150&&d[i]+d[i+1]+d[i+2]>150){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
      return TONE[sk]=n?[r/n,g/n,b/n]:null;
    }catch(e){return TONE[sk]=null}
  }
  /* camada do chapéu/acessório: o que muda entre o sprite antigo com e sem a peça */
  const GEAR={};
  function gearLayer(kind,id){
    const k=kind+':'+id;if(k in GEAR)return GEAR[k];if(!SPR.ok)return null;
    try{
      const eq={sk:'orig'};eq[kind]=id;const im=petImg20(eq,-1);if(!im)return null;
      const g=im._geo||{sz:128,ox:0,oy:0};
      const ref=document.createElement('canvas');ref.width=ref.height=128;const rx=ref.getContext('2d');rx.drawImage(SPR.img,g.ox,g.oy,g.sz,g.sz);
      const a=im.getContext('2d').getImageData(0,0,128,128),b=rx.getImageData(0,0,128,128).data,d=a.data;let n=0;
      for(let i=0;i<d.length;i+=4){const diff=Math.abs(d[i]-b[i])+Math.abs(d[i+1]-b[i+1])+Math.abs(d[i+2]-b[i+2])+Math.abs(d[i+3]-b[i+3]);if(diff<36)d[i+3]=0;else n++}
      if(!n)return GEAR[k]=null;
      const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').putImageData(a,0,0);
      const P=(u,v)=>{const q=SPRUV20(u,v);return[g.ox+q[0]*g.sz,g.oy+q[1]*g.sz]};
      const e0=P(EYE20[0][0],EYE20[0][1]),e1=P(EYE20[1][0],EYE20[1][1]);
      return GEAR[k]={c,head:P(HEAD20[0],HEAD20[1]),mid:[(e0[0]+e1[0])/2,(e0[1]+e1[1])/2],eye:e1[0]-e0[0]};
    }catch(e){console.warn('[vila] peça',k,e);return GEAR[k]=null}
  }
  const SKINS=new Map();
  /* um quadro pronto (pose + pelagem + chapéu), em cache. Devolve {c,w,h,pad} em px do mundo */
  function frame(pose,eq){
    eq=eq||{};const sk=String(eq.sk||'orig'),ht=String(eq.ht||''),ac=String(eq.ac||'');
    const key=[pose,sk,ht,ac].join('|');const hit=SKINS.get(key);if(hit)return hit;
    const img=IMG[pose];if(!img)return null;
    const P=POSE[pose],S=2,h=P.h,w=h*img.width/img.height,pad=34;
    const c=document.createElement('canvas');c.width=Math.ceil((w+pad*2)*S);c.height=Math.ceil((h+pad*2)*S);
    const x=c.getContext('2d');x.scale(S,S);x.drawImage(img,pad,pad,w,h);
    let final=true;
    if(sk!=='orig'){
      const t=toneOf(sk);
      if(t){const d=x.getImageData(0,0,c.width,c.height),p=d.data;
        for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const l=p[i]+p[i+1]+p[i+2];if(l<200)continue;const k=l/(184+218+254);p[i]=t[0]*k*1.06;p[i+1]=t[1]*k*1.06;p[i+2]=t[2]*k*1.06;if(sk==='fantasma')p[i+3]*=.78}
        x.putImageData(d,0,0);
      }else final=SPR.ok;
    }
    const put=(kind,id,anchor)=>{
      if(!id)return;const L=gearLayer(kind,id);if(!L){if(!SPR.ok)final=false;return}
      const eyes=POSE.frente.eyes,k=(eyes[1][0]-eyes[0][0])*(h*239/220)/L.eye;
      const to=[pad+anchor[0]*w,pad+anchor[1]*h],from=kind==='ac'?L.mid:L.head;
      x.drawImage(L.c,to[0]-from[0]*k,to[1]-from[1]*k,128*k,128*k);
    };
    if(P.eyes)put('ac',ac,[(P.eyes[0][0]+P.eyes[1][0])/2,(P.eyes[0][1]+P.eyes[1][1])/2]);
    put('ht',ht,P.head);
    const out={c,w:w+pad*2,h:h+pad*2,pad,foot:pad+h};
    if(final){if(SKINS.size>160)SKINS.clear();SKINS.set(key,out)}
    return out;
  }
  /* desenha um Perseus com os pés em (px,py). a = {dir,moving,phase,eq} */
  function drawCat(x,px,py,a,still){
    const side=a.dir==='left'||a.dir==='right';
    const f=frame(side?'lado':a.dir==='up'?'costas':'frente',a.eq);
    const s=a.moving&&!still?Math.sin(a.phase):0,bob=Math.abs(s)*7,idle=!a.moving&&!still?Math.sin(a.phase*.35)*.012:0;
    x.fillStyle='rgba(20,12,30,.28)';x.beginPath();x.ellipse(px,py,30-bob*.9,9-bob*.3,0,0,TAU);x.fill();
    if(!f)return;
    x.save();x.translate(px,py-bob);x.rotate(s*.075);
    const sq=a.moving&&!still?(1-Math.abs(s))*.05:0;x.scale((a.dir==='right'?-1:1)*(1+sq),1-sq+idle);
    x.drawImage(f.c,-f.w/2,-f.foot,f.w,f.h);x.restore();
  }

  /* ===================== caminho (A* numa grade) ===================== */
  const CELL=32,R=20;
  function blockedAt(scene,px,py){
    if(px<R||py<R||px>scene.w-R||py>scene.h-R)return true;
    for(const s of scene.solids){
      if(s.r!=null){const dx=px-s.x,dy=(py-s.y)*1.4;if(dx*dx+dy*dy<(s.r+R)*(s.r+R))return true}
      else if(px>s.x-R&&px<s.x+s.w+R&&py>s.y-8&&py<s.y+s.h+R)return true;
    }
    return false;
  }
  function grid(scene){
    if(scene._grid)return scene._grid;
    const W=Math.ceil(scene.w/CELL),H=Math.ceil(scene.h/CELL),g=new Uint8Array(W*H);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)g[j*W+i]=blockedAt(scene,i*CELL+CELL/2,j*CELL+CELL/2)?1:0;
    return scene._grid={W,H,g};
  }
  function lineFree(scene,a,b){
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/10));
    for(let i=1;i<=n;i++)if(blockedAt(scene,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
    return true;
  }
  function nearestFree(G,i,j){
    for(let r=0;r<12;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){
      if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,b=j+dj;
      if(a>=0&&b>=0&&a<G.W&&b<G.H&&!G.g[b*G.W+a])return[a,b];
    }
    return null;
  }
  /* lista de pontos de [x,y] até o destino (ou o ponto livre mais perto dele) */
  function path(scene,from,to){
    to=[clamp(to[0],R,scene.w-R),clamp(to[1],R,scene.h-R)];
    if(!blockedAt(scene,to[0],to[1])&&lineFree(scene,from,to))return[to];
    const G=grid(scene),cell=p=>[clamp(Math.floor(p[0]/CELL),0,G.W-1),clamp(Math.floor(p[1]/CELL),0,G.H-1)];
    const s=nearestFree(G,...cell(from)),t=nearestFree(G,...cell(to));if(!s||!t)return[];
    const N=G.W*G.H,S=s[1]*G.W+s[0],T=t[1]*G.W+t[0],cost=new Float32Array(N).fill(1e9),prev=new Int32Array(N).fill(-1),seen=new Uint8Array(N);
    const heap=[],push=(k,v)=>{heap.push([v,k]);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let l=i*2+1,m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(l+1<heap.length&&heap[l+1][0]<heap[m][0])m=l+1;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top[1]};
    const h=k=>Math.hypot(k%G.W-t[0],(k/G.W|0)-t[1]);
    cost[S]=0;push(S,h(S));
    while(heap.length){
      const k=pop();if(k===T)break;if(seen[k])continue;seen[k]=1;
      const i=k%G.W,j=k/G.W|0;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
        if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=G.W||b>=G.H)continue;const n=b*G.W+a;
        if(G.g[n]||(di&&dj&&(G.g[j*G.W+a]||G.g[b*G.W+i])))continue;
        const c=cost[k]+(di&&dj?1.414:1);if(c<cost[n]){cost[n]=c;prev[n]=k;push(n,c+h(n))}
      }
    }
    if(prev[T]<0&&T!==S)return[];
    const pts=[];for(let k=T;k>=0&&k!==S;k=prev[k])pts.push([(k%G.W)*CELL+CELL/2,(k/G.W|0)*CELL+CELL/2]);
    pts.reverse();
    if(!blockedAt(scene,to[0],to[1]))pts.push(to);
    /* corta os cantos desnecessários */
    const out=[];let at=from,i=0;
    while(i<pts.length){let j=pts.length-1;while(j>i&&!lineFree(scene,at,pts[j]))j--;out.push(pts[j]);at=pts[j];i=j+1}
    return out;
  }

  /* ===================== presença ao vivo ===================== */
  const clean=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,'').slice(0,n);
  const num=(v,a,b)=>{v=Number(v);return Number.isFinite(v)?clamp(v,a,b):a};
  const eqOk=e=>({sk:clean(e?.sk,24)||'orig',ht:clean(e?.ht,24),ac:clean(e?.ac,24)});
  /* me() devolve o retrato deste aparelho; o canal só existe enquanto a Vila está visível */
  function presence(me){
    const peers=new Map();let ch=null,live=false,lastSend=0,lastSig='';
    function send(t,force){
      if(!ch||!live)return;const now=performance.now(),m=me();
      const sig=[m.s,Math.round(m.x),Math.round(m.y),m.d,m.mv].join();
      if(!force){const gap=now-lastSend;if(gap<150)return;if(sig===lastSig&&gap<2500)return}
      lastSend=now;lastSig=sig;
      try{ch.send({type:'broadcast',event:'v',payload:{...m,x:Math.round(m.x),y:Math.round(m.y),t,u:uid3()}})}catch(e){}
    }
    function receive(p){
      if(!p||typeof p.u!=='string'||p.u===uid3())return;
      if(p.t==='bye'){peers.delete(p.u);return}
      if(peers.size>=24&&!peers.has(p.u))return;
      let q=peers.get(p.u);const x=num(p.x,0,4000),y=num(p.y,0,4000),s=clean(p.s,12)||'vila';
      if(!q){q={u:p.u,x,y,phase:0};peers.set(p.u,q)}
      if(q.s!==s||Math.hypot(x-q.x,y-q.y)>420){q.x=x;q.y=y}
      Object.assign(q,{s,tx:x,ty:y,n:clean(p.n,32)||'Alguém',dir:['up','down','left','right'].includes(p.d)?p.d:'down',walk:!!p.mv,eq:eqOk(p.eq),seen:performance.now()});
      const say=clean(p.say,60),id=num(p.sid,0,1e15);if(say&&id!==q.sid){q.sid=id;q.say=say;q.sayUntil=performance.now()+4500}
      if(p.t==='hi')send('p',true);
    }
    /* o canal antigo precisa terminar de sair antes de outro com o mesmo nome entrar */
    let want=false,closing=Promise.resolve();
    function connect(){
      const c=camp3(),s=sb();if(!want||ch||!c||!s||typeof s.channel!=='function')return;
      try{const mine=s.channel('tulpa-vila-'+c.id,{config:{broadcast:{self:false,ack:false}}});
        mine.on('broadcast',{event:'v'},({payload})=>{if(ch===mine)receive(payload)});
        ch=mine;
        mine.subscribe(st=>{if(ch!==mine)return;live=st==='SUBSCRIBED';if(live)send('hi',true)});
      }catch(e){console.warn('[vila] canal',e)}
    }
    return{
      peers,receive,
      join(){if(want)return;want=true;closing.then(connect)},
      leave(){
        want=false;
        if(ch){send('bye',true);const old=ch;closing=new Promise(r=>{try{Promise.resolve(sb()?.removeChannel(old)).then(r,r)}catch(e){r()}})}
        ch=null;live=false;peers.clear();
      },
      tick:()=>send('p',false),now:()=>send('p',true),
      step(dt){
        const now=performance.now(),k=1-Math.exp(-dt*9);
        peers.forEach((q,u)=>{
          if(now-q.seen>9000){peers.delete(u);return}
          const dx=q.tx-q.x,dy=q.ty-q.y;q.x+=dx*k;q.y+=dy*k;q.moving=q.walk||Math.hypot(dx,dy)>5;q.phase+=dt*(q.moving?11:3);
        });
      },
      get on(){return!!ch}
    };
  }

  function release(){SKINS.clear();for(const k in GEAR)delete GEAR[k];for(const k in TONE)delete TONE[k]}
  T3.vilaKit={POSE,IMG,loadSprites,frame,drawCat,path,blockedAt,presence,release,clamp,clean};
})();
