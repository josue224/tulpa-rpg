/* ===================================================================
   TULPA · ARCADE · 🐍 SERPENTE ASTRAL (id: slither)
   Sob demanda (js/60d). IIFE, sem globais. Arena grande, câmera suave,
   minimapa, Afinidade Elemental (cor, padrão e rastro), Boost que gasta
   massa, orbes de Sub-elemento raros. Solo contra bots ou mesa (até 6):
   o anfitrião simula tudo (10 Hz de retrato) e é o único que chama
   C.finish; os convidados só mandam a direção e o Boost ('in').
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcSlither)return;window.__arcSlither=true;
  const W=800,H=450,AR=3000,TAU=Math.PI*2,SPC=8;
  const EL=[{k:'nat',n:'Natureza',c:'#3fae5a',g:'🌿',pat:'folhas',tr:'folha'},{k:'inex',n:'Inexistência',c:'#7a5ab8',g:'◐',pat:'dissolve',tr:'sombra'},
    {k:'ilu',n:'Ilusão',c:'#d060e6',g:'🌀',pat:'espiral',tr:'miragem'},{k:'ver',n:'Verdade',c:'#e8b83c',g:'👁',pat:'olhos',tr:'brilho'},{k:'fe',n:'Fé',c:'#5aa7e8',g:'✶',pat:'halo',tr:'luz'}];
  const SUB={sol:{n:'Sol',c:'#ffb347',g:'☀',d:'Ímã de orbes (5 s)'},des:{n:'Desrealização',c:'#8fd0a8',g:'◌',d:'Boost grátis (3 s)'},ver:{n:'Verdade',c:'#f4d46a',g:'👁',d:'Líderes no minimapa (8 s)'},nat:{n:'Natureza',c:'#5fd070',g:'🌿',d:'Massa bônus (+25)'}};
  const SUBK=Object.keys(SUB);
  const mb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const NEW=[['sl_sol','☀️','Fome de Sol','Colete um orbe de Sol e outro de Natureza na mesma partida da Serpente Astral.'],
    ['sl_cacada','🕳️','Devorador de Serpentes','Elimine 3 serpentes numa partida da Serpente Astral.'],
    ['sl_gigante','🐍','Serpente Cósmica','Chegue a 400 de massa na Serpente Astral.'],
    ['sl_verdade','👁️','Líder Revelado','Termine em 1º lugar numa partida da Serpente Astral.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().sl||{};
  Object.assign(PROG20,{sl_gigante:()=>[Math.min(400,pg().best||0),400],sl_cacada:()=>[Math.min(3,pg().kills||0),3],sl_sol:()=>[pg().sol?1:0,1],sl_verdade:()=>[pg().win?1:0,1]});
  const tally=f=>progPut38(q=>{q.sl=q.sl||{};f(q.sl)});
  const elPref=()=>{let v=0;try{v=+localStorage.getItem('tulpa_sl_el')||0}catch(e){}return v>=0&&v<5?v:0};

  /* pele elemental comprada ou liberada por medalhas (js/60zzm): só aparência */
  const skinOf=id=>id&&window.T3?.medalhas?T3.medalhas.skins.byId(id):null;
  const mySkin=()=>window.T3?.medalhas?.skins.equipped()?.id||'';

  function slither(C){
    const GX=window.GFX60;const FX={kills:0,skSent:false};GX&&GX.skin&&GX.skin({acc:'#7fd0ff'});
    const ART=window.T3?.arenasArte?.cria('slither')||null,som=(a,b)=>ART?ART.evento(a):GX.som(a,b);
    const net=C.net,host=!net||C.host,me=C.me,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const R=mb(C.seed^0x51173);let nid=1;
    const S={ph:'pick',sn:new Map(),orbs:[],t:0,tPick:mgNow()+(net?11000:1e12),mine:null,parts:[],cam:{x:AR/2,y:AR/2,z:.9},ptr:{x:W/2,y:H/2,on:false,mouse:false},boost:false,keyL:0,keyR:0,
      over:false,rw:null,snapT:0,inT:0,seen:{sol:0,nat:0},rank:[],eff:{},end:0,kills:0};
    const info=u=>C.players.find(p=>p.u===u)||{n:'?',c:0};
    const rr=(a,b)=>a+R()*(b-a);
    function mkSnake(o){const el=EL[o.el];const s={id:o.id,u:o.u||null,bot:!!o.bot,n:o.n,el:o.el,x:o.x,y:o.y,a:o.a||0,ta:o.a||0,mass:o.mass||14,pts:[],alive:true,boost:false,bt:0,magnet:0,free:0,rev:0,peak:o.mass||14,kills:0,ai:{t:0,tgt:null},_el:el};
      for(let i=0;i<14;i++)s.pts.push([s.x-Math.cos(s.a)*i*SPC,s.y-Math.sin(s.a)*i*SPC]);return s}
    const radius=s=>6+Math.sqrt(s.mass)*.7;
    const lenPts=s=>Math.max(12,Math.floor((30+s.mass*2.6)/SPC));
    function spawnOrb(x,y,v,t){if(S.orbs.length<900)S.orbs.push({x,y,v,t:t||0,c:Math.floor(R()*5)})}
    function addBot(i){const e=Math.floor(R()*5);const s=mkSnake({id:'b'+(nid++),bot:true,n:['Brasa','Sombra','Ecos','Lume','Raiz','Névoa','Miragem','Prisma','Cinza','Brisa','Verso','Pulso','Fenda','Sigilo','Oráculo','Lírio'][i%16]+' 🐍',el:e,x:rr(300,AR-300),y:rr(300,AR-300),a:R()*TAU,mass:rr(12,40)});S.sn.set(s.id,s)}
    function setup(){
      if(!host)return;
      C.players.forEach((p,i)=>{const s=mkSnake({id:'p'+p.u,u:p.u,n:p.n,el:p.u===me?elPref():0,x:rr(600,AR-600),y:rr(600,AR-600),a:R()*TAU});s._pick=false;S.sn.set(s.id,s)});
      const nb=[8,11,14,17][gdi]-(net?C.players.length:0);for(let i=0;i<Math.max(5,nb);i++)addBot(i);
      for(let i=0;i<420;i++)spawnOrb(rr(40,AR-40),rr(40,AR-40),1+Math.floor(R()*2));
      for(let i=0;i<5;i++)spawnSub();
      S.mine=S.sn.get('p'+me);
    }
    function spawnSub(){const k=SUBK[Math.floor(R()*4)];S.orbs.push({x:rr(200,AR-200),y:rr(200,AR-200),v:0,t:1,sub:k})}
    setup();
    if(S.mine)S.mine.sk=mySkin();
    const startPlay=()=>{if(S.ph!=='pick')return;S.ph='play';S.end=mgNow()+(net?3*60000:4*60000);S.t0p=mgNow();if(host)S.sn.forEach(s=>{if(s.bot)s.el=Math.floor(R()*5)})};
    function pickEl(i){const s=S.mine;if(!s||S.ph!=='pick')return;s.el=i;s._el=EL[i];try{localStorage.setItem('tulpa_sl_el',String(i))}catch(e){}
      if(host){s._pick=true;if(!net||C.players.every(p=>S.sn.get('p'+p.u)._pick))startPlay()}else C.send('in',{k:'el',el:i});som('ui_confirma','confirm')}
    /* ---------- grade espacial para colisão e orbes ---------- */
    let grid=null;const CELL=90,GW=Math.ceil(AR/CELL);
    function build(){grid=new Map();S.sn.forEach(s=>{if(!s.alive)return;for(let i=2;i<s.pts.length;i+=1){const p=s.pts[i],k=((p[0]/CELL)|0)+((p[1]/CELL)|0)*GW;let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(s,p)}})}
    function hitBody(s,x,y,r){const cx=(x/CELL)|0,cy=(y/CELL)|0;
      for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){const a=grid.get(i+j*GW);if(!a)continue;
        for(let q=0;q<a.length;q+=2){const o=a[q];if(o===s)continue;const p=a[q+1],rr2=radius(o)*.8+r*.6;if((p[0]-x)**2+(p[1]-y)**2<rr2*rr2)return o}}
      return null}
    function die(s,by){if(!s.alive)return;s.alive=false;const n=s.pts.length;for(let i=0;i<n;i+=2){const p=s.pts[i];spawnOrb(p[0]+rr(-8,8),p[1]+rr(-8,8),Math.max(1,Math.round(s.mass/Math.max(1,n/2)*.9)))}
      if(by){by.kills++;
        /* abates em sequência rendem massa extra */
        by.chain=S.t-(by.lastKill??-99)<7?(by.chain||1)+1:1;by.lastKill=S.t;if(by.chain>1)by.mass+=Math.min(32,(by.chain-1)*8);
        if(by.u===me){S.kills++;tally(q=>{q.kills=Math.max(q.kills||0,S.kills)});if(S.kills>=3)C.achieve?.('sl_cacada')}}
      if(s.u===me){S.deadAt=mgNow();som('jg_morte','mgLose')}
      for(let i=0;i<14;i++)S.parts.push({x:s.x,y:s.y,vx:rr(-120,120),vy:rr(-120,120),t:.8,c:s._el.c})}
    /* ---------- passo do mundo (só o anfitrião ou o solo) ---------- */
    function aiSteer(s,dt){
      s.ai.t-=dt;
      if(s.ai.t<=0){s.ai.t=.18+R()*.2;let best=null,bv=-1;const lim=380;
        for(const o of S.orbs){const dx=o.x-s.x,dy=o.y-s.y,d=dx*dx+dy*dy;if(d>lim*lim)continue;const sc=(o.t?4:o.v)/(Math.sqrt(d)+30);if(sc>bv){bv=sc;best=o}}
        s.ai.tgt=best;
        /* perseguir cabeça menor ao alcance */
        s.ai.chase=null;if(gdi>=1){S.sn.forEach(o=>{if(o!==s&&o.alive&&o.mass<s.mass*.7&&Math.hypot(o.x-s.x,o.y-s.y)<320)s.ai.chase=o})}}
      let ta=s.a;const t=s.ai.chase||s.ai.tgt;
      if(t){const tx=s.ai.chase?s.ai.chase.x+Math.cos(s.ai.chase.a)*120:t.x,ty=s.ai.chase?s.ai.chase.y+Math.sin(s.ai.chase.a)*120:t.y;ta=Math.atan2(ty-s.y,tx-s.x)}
      else ta=s.a+Math.sin(S.t*.7+s.mass)*.6;
      /* evitar paredes e corpos */
      for(const L of [70,140]){for(const da of [0,.7,-.7]){const px=s.x+Math.cos(s.a+da)*L,py=s.y+Math.sin(s.a+da)*L;
          if(px<60||py<60||px>AR-60||py>AR-60){ta=Math.atan2(AR/2-s.y,AR/2-s.x);s.ai.t=.1}
          else if(hitBody(s,px,py,radius(s))){ta=s.a+(da>=0?-1.2:1.2);s.ai.t=.05}}}
      s.ta=ta;s.boost=!!(s.ai.chase&&gdi>=1&&s.mass>30)||(s.ai.tgt&&s.ai.tgt.v>=3&&gdi>=2&&s.mass>25&&R()<.02)}
    function stepSnake(s,dt){
      if(s.bot)aiSteer(s,dt);
      let da=((s.ta-s.a+Math.PI*3)%TAU)-Math.PI;const mt=(s.bot?4.6:6.2)*dt;s.a+=Math.max(-mt,Math.min(mt,da));
      const bo=s.boost&&(s.mass>12||s.free>0);const v=(bo?280:155)*(1-Math.min(.25,s.mass/4000));
      if(bo){if(s.free<=0){s.mass-=7*dt;s.bt+=dt;if(s.bt>.22){s.bt=0;const q=s.pts[s.pts.length-1];spawnOrb(q[0],q[1],1)}}}
      s.x+=Math.cos(s.a)*v*dt;s.y+=Math.sin(s.a)*v*dt;
      /* pts[0] segue a cabeça; o passo é medido no ponto seguinte, que fica parado */
      const h=s.pts[1]||s.pts[0];if(Math.hypot(s.x-h[0],s.y-h[1])>=SPC){s.pts.unshift([s.x,s.y])}else s.pts[0][0]=s.x,s.pts[0][1]=s.y;
      const L=lenPts(s);while(s.pts.length>L)s.pts.pop();
      s.peak=Math.max(s.peak,s.mass);s.magnet=Math.max(0,s.magnet-dt);s.free=Math.max(0,s.free-dt);s.rev=Math.max(0,s.rev-dt);
      if(s.x<10||s.y<10||s.x>AR-10||s.y>AR-10){die(s,null);return}
      const r=radius(s);if(hitBody(s,s.x,s.y,r)){die(s,hitBody(s,s.x,s.y,r))}}
    function eat(s){const rad=radius(s)+14,mag=s.magnet>0?170:0;
      for(let i=S.orbs.length-1;i>=0;i--){const o=S.orbs[i],dx=o.x-s.x,dy=o.y-s.y,d2=dx*dx+dy*dy;
        if(mag&&d2<mag*mag&&!o.t){o.x-=dx*.18;o.y-=dy*.18}
        if(d2<rad*rad){S.orbs.splice(i,1);
          if(o.t){const k=o.sub;if(k==='sol')s.magnet=5;else if(k==='des')s.free=3;else if(k==='ver')s.rev=8;else if(k==='nat')s.mass+=25;
            if(s.u===me){C.say?.(SUB[k].n+': '+SUB[k].d,false);som('jg_poder','mgCoin');if(k==='sol'||k==='nat'){S.seen[k]=1;if(S.seen.sol&&S.seen.nat){tally(q=>{q.sol=1});C.achieve?.('sl_sol')}}}
            if(host&&R()<.9)spawnSub()}
          else{s.mass+=o.v*.9;if(s.u===me&&R()<.3)som('jg_bolha','click')}}}}
    function world(dt){
      S.t+=dt;if(!grid||S.t-(S.gt||0)>.04){build();S.gt=S.t}
      S.sn.forEach(s=>{if(!s.alive)return;if(s.u&&s.u!==me&&!s.rem){/* convidados: s.ta/s.boost vêm da rede */}stepSnake(s,dt);if(s.alive)eat(s)});
      while(S.orbs.length<430){spawnOrb(rr(40,AR-40),rr(40,AR-40),1+Math.floor(R()*2))}
      if(S.orbs.length>880)S.orbs.length=880;
      S.sn.forEach((s,id)=>{if(!s.alive&&s.bot&&!s.respawn){s.respawn=S.t+4;}if(!s.alive&&s.bot&&S.t>s.respawn){const e=Math.floor(R()*5);const n=mkSnake({id:s.id,bot:true,n:s.n,el:e,x:rr(300,AR-300),y:rr(300,AR-300),a:R()*TAU,mass:rr(12,30)});S.sn.set(id,n)}});
      const humans=[...S.sn.values()].filter(s=>s.u&&s.alive);
      if(mgNow()>S.end||!humans.length)endGame();
    }
    function endGame(){if(S.over||!host)return;S.over=true;
      const all=[...S.sn.values()].map(s=>({s,sc:Math.round(s.peak)})).sort((a,b)=>b.sc-a.sc);const topId=all[0].s.id;
      const hs=all.filter(q=>q.s.u).map(q=>({u:q.s.u,n:q.s.n,c:info(q.s.u).c,s:q.sc,w:q.s.id===topId}));
      if(!hs.length)return;
      const mine=S.mine?Math.round(S.mine.peak):0,won=all[0].s.u===me;
      tally(q=>{q.best=Math.max(q.best||0,mine);if(won)q.win=1});if(mine>=400)C.achieve?.('sl_gigante');if(won)C.achieve?.('sl_verdade');
      S.rw={ob:Math.round(Math.min(90,mine/8)*gdMul38(C.gd)),why:`massa máxima ${mine}`};
      ART?.calar();ART?.evento(won?'vence':'derrota');C.finish({title:won?'🐍 A maior serpente do Véu!':'🐍 Fim da travessia',rows:hs.sort((a,b)=>b.s-a.s),unit:'massa',html:`<ul class="r38-l"><li>Eliminações: <b>${S.kills}</b></li><li>Afinidade: ${EL[S.mine?S.mine.el:0].g} ${EL[S.mine?S.mine.el:0].n}</li></ul>`})}
    /* ---------- rede ---------- */
    function pack(s){const pts=[];for(let i=0;i<s.pts.length;i+=3)pts.push(Math.round(s.pts[i][0]),Math.round(s.pts[i][1]));
      return[s.id,s.u||0,s.bot?1:0,s.n,s.el,Math.round(s.mass),s.alive?1:0,s.magnet>0?1:0,s.boost?1:0,s.rev>0?1:0,Math.round(s.x),Math.round(s.y),+s.a.toFixed(2),Math.round(s.peak),pts,s.kills,s.sk||'']}
    function sendSnap(){C.send('snap',{ph:S.ph,end:S.end,sn:[...S.sn.values()].map(pack),o:S.orbs.flatMap(o=>[Math.round(o.x),Math.round(o.y),o.t?(o.sub?10+SUBK.indexOf(o.sub):9):o.v,o.c])})}
    function applySnap(p){S.ph=p.ph==='play'?'play':'pick';S.end=Number(p.end)||S.end;const seen=new Set();
      (p.sn||[]).forEach(a=>{const id=String(a[0]);seen.add(id);let s=S.sn.get(id);const old=s;
        if(!s){s=mkSnake({id,u:a[1]||null,bot:!!a[2],n:String(a[3]).slice(0,32),el:a[4]|0,x:a[10],y:a[11],a:a[12]});S.sn.set(id,s)}
        s.el=Math.max(0,Math.min(4,a[4]|0));s._el=EL[s.el];s.mass=+a[5]||14;s.alive=!!a[6];s.magnet=a[7]?1:0;s.boost=!!a[8];s.rev=a[9]?1:0;s.x=a[10];s.y=a[11];s.nx=a[10];s.ny=a[11];s.a=a[12];s.peak=+a[13]||s.mass;
        s.kills=a[15]|0;s.sk=skinOf(a[16])?a[16]:'';
        /* o retrato traz 1 ponto a cada 3: os do meio são refeitos aqui */
        const f=a[14]||[];s.pts=[];for(let i=0;i+1<f.length;i+=2){if(i){const px=f[i-2],py=f[i-1];for(let k=1;k<3;k++)s.pts.push([px+(f[i]-px)*k/3,py+(f[i+1]-py)*k/3])}s.pts.push([f[i],f[i+1]])}s.snT=performance.now()});
      for(const id of [...S.sn.keys()])if(!seen.has(id))S.sn.delete(id);
      S.orbs=[];const o=p.o||[];for(let i=0;i+3<o.length;i+=4){const t=o[i+2]>=9;S.orbs.push({x:o[i],y:o[i+1],v:t?0:o[i+2],t:t?1:0,sub:t&&o[i+2]>=10?SUBK[o[i+2]-10]:null,c:o[i+3]})}
      S.mine=[...S.sn.values()].find(s=>s.u===me)||S.mine;
      if(S.mine){S.kills=S.mine.kills;if(!FX.skSent&&mySkin()){FX.skSent=true;C.send('in',{k:'sk',sk:mySkin()})}}
      if(S.mine&&!S.mine.alive&&!S.deadAt){S.deadAt=mgNow();som('jg_morte','mgLose')}}
    /* ---------- entrada ---------- */
    function aim(){const m=S.mine;if(!m)return;
      const k=(S.keyR-S.keyL);if(k){m.ta=(m.ta||m.a)+k*.12;}
      else if(S.ptr.on){m.ta=Math.atan2((S.ptr.y-H/2),(S.ptr.x-W/2))}
      m.boost=!!S.boost}
    return{
      g60intro:{title:'Serpente Astral',sub:'Escolha sua Afinidade e devore a arena',acc:'#7fd0ff'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:{},label:'Nova travessia'}},
      key(code,down){
        if(code==='Space'||code==='ShiftLeft'||code==='KeyW'||code==='ArrowUp'){if(down&&!S.boost&&S.ph==='play')som('jg_impulso');S.boost=down;return}
        if(code==='ArrowLeft'||code==='KeyA')S.keyL=down?1:0;if(code==='ArrowRight'||code==='KeyD')S.keyR=down?1:0;
        if(down&&/^Digit[1-5]$/.test(code))pickEl(+code.slice(5)-1)},
      ptr(t,x,y,e){
        S.ptr.x=x;S.ptr.y=y;
        if(S.ph==='pick'&&t==='down'){for(let i=0;i<5;i++){const bx=60+i*140,by=170;if(x>=bx&&x<=bx+120&&y>=by&&y<=by+150)pickEl(i)}return}
        if(t==='down'){S.ptr.on=true;S.ptr.mouse=e&&e.pointerType==='mouse';if(S.ptr.mouse){if(!S.boost&&S.ph==='play')som('jg_impulso');S.boost=true}}
        if(t==='up'){if(S.ptr.mouse)S.boost=false;S.ptr.on=S.ptr.mouse}
        if(t==='move'&&e&&e.pointerType==='mouse')S.ptr.on=true},
      end(){ART?.fim()},
      step(dt){ART?.ambiente(!MG.over);
        if(mgNow()<C.t0)return;
        if(S.ph==='pick'&&mgNow()>S.tPick&&host)startPlay();
        if(S.ph==='play'||host){aim();
          if(host&&S.ph==='play')world(Math.min(dt,.05));
          if(!host&&S.ph==='play'&&performance.now()-S.inT>85){S.inT=performance.now();const m=S.mine;if(m)C.send('in',{k:'d',a:+((m.ta!=null?m.ta:m.a)).toFixed(2),b:S.boost?1:0})}}
        if(host&&net&&performance.now()-S.snapT>100){S.snapT=performance.now();sendSnap()}
        /* câmera */
        const m=S.mine;if(m&&S.sn.size){const tz=Math.max(.5,Math.min(1.05,1.05-Math.sqrt(m.mass)*.022));S.cam.z+=(tz-S.cam.z)*Math.min(1,dt*2);
          const hx=!host&&m.nx!=null?m.nx:m.x,hy=!host&&m.ny!=null?m.ny:m.y;S.cam.x+=(hx-S.cam.x)*Math.min(1,dt*6);S.cam.y+=(hy-S.cam.y)*Math.min(1,dt*6)}
        S.parts=S.parts.filter(q=>(q.t-=dt)>0);S.parts.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});
        /* rastro elemental */
        if(m&&m.alive&&S.ph==='play'&&S.parts.length<90&&Math.random()<.5&&!(GX.reduced&&GX.reduced()))S.parts.push({x:m.x+(Math.random()-.5)*8,y:m.y+(Math.random()-.5)*8,vx:(Math.random()-.5)*30,vy:(Math.random()-.5)*30,t:.6,c:EL[m.el].c});
        /* abates: estouro e combo na tela */
        if(S.kills>FX.kills&&m){GX.impact&&GX.impact(W/2,H/2,{col:EL[m.el].c,force:1});GX.combo&&GX.combo(W/2,H*.3,{key:'sl',window:7000})}
        FX.kills=S.kills;
        const live=[...S.sn.values()].filter(s=>s.alive);const lead=[...S.sn.values()].sort((a,b)=>b.mass-a.mass);S.rank=lead.slice(0,5);
        const left=Math.max(0,Math.ceil((S.end-mgNow())/1000));
        C.hud(GX.chips([{icon:'estrela',label:'Massa',value:m?Math.round(m.mass):0,tone:'ok'},{icon:'caveira',label:'Elim.',value:S.kills},{icon:'olho',label:'Vivas',value:live.length},
          {icon:'relogio',label:'Tempo',value:S.ph==='play'?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Escolha'},m&&m.magnet>0?{icon:'ima',label:'Sol',value:'ímã',tone:'ok'}:m&&m.free>0?{icon:'raio',label:'Boost',value:'grátis',tone:'ok'}:null].filter(Boolean)))},
      msg(p){
        if(host&&p.t==='in'){const s=S.sn.get('p'+p.from);if(!s)return;
          if(p.k==='sk'){s.sk=skinOf(p.sk)?p.sk:'';return}
          if(p.k==='el'&&S.ph==='pick'){const i=p.el|0;if(i>=0&&i<5){s.el=i;s._el=EL[i];s._pick=true;if(C.players.every(q=>S.sn.get('p'+q.u)._pick))startPlay()}}
          else if(p.k==='d'&&s.alive){const a=Number(p.a);if(Number.isFinite(a))s.ta=a;s.boost=!!p.b}}
        if(!host&&p.t==='snap'&&p.from===C.room.host)applySnap(p)},
      left(u){if(!host)return;const s=S.sn.get('p'+u);if(s){if(s.alive)die(s,null);S.sn.delete('p'+u)}C.players=C.players.filter(p=>p.u!==u)},
      draw(x){
        const red=GX.reduced&&GX.reduced(),now=performance.now();
        x.fillStyle='#070713';x.fillRect(0,0,W,H);
        if(S.ph==='pick'){
          GX.hud.text(x,'Escolha sua Afinidade Elemental',W/2,70,{size:26,al:'center',col:'#f4ead6',w:800});
          GX.hud.text(x,net?'O anfitrião começa em alguns segundos':'Toque numa Afinidade ou use as teclas 1 a 5',W/2,108,{size:14,al:'center',col:'#cbbfe0'});
          EL.forEach((e,i)=>{const bx=60+i*140,by=170,sel=S.mine&&S.mine.el===i&&S.mine._pick;
            x.fillStyle=GX.rgba(e.c,.18);rr21(x,bx,by,120,150,12);x.fill();x.strokeStyle=sel?'#fff':e.c;x.lineWidth=sel?4:2;x.stroke();
            GX.glow(x,bx+60,by+55,44,e.c,.5);x.font='38px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(e.g,bx+60,by+55);
            GX.hud.text(x,(i+1)+' · '+e.n,bx+60,by+105,{size:14,al:'center',col:'#fff',max:112});GX.hud.text(x,e.pat,bx+60,by+128,{size:11,al:'center',col:'#cbbfe0'})});
          return}
        const z=S.cam.z,cx=S.cam.x,cy=S.cam.y;
        x.save();x.translate(W/2,H/2);x.scale(z,z);x.translate(-cx,-cy);
        /* chão e limite */
        const pint=ART?.chao(x,'chao_slither',AR,AR,cx-W/2/z,cy-H/2/z,cx+W/2/z,cy+H/2/z);if(!pint){x.fillStyle='#0d0b1e';x.fillRect(0,0,AR,AR)}x.strokeStyle=pint?'rgba(0,0,0,0)':'rgba(120,110,200,.08)';x.lineWidth=1;
        const x0=Math.max(0,Math.floor((cx-W/2/z)/100)*100),y0=Math.max(0,Math.floor((cy-H/2/z)/100)*100);
        for(let gx=x0;gx<Math.min(AR,cx+W/2/z+100);gx+=100){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,AR);x.stroke()}for(let gy=y0;gy<Math.min(AR,cy+H/2/z+100);gy+=100){x.beginPath();x.moveTo(0,gy);x.lineTo(AR,gy);x.stroke()}
        x.strokeStyle='#ff5d73';x.lineWidth=10;x.strokeRect(0,0,AR,AR);
        const vx0=cx-W/2/z-30,vx1=cx+W/2/z+30,vy0=cy-H/2/z-30,vy1=cy+H/2/z+30;
        /* orbes */
        S.orbs.forEach(o=>{if(o.x<vx0||o.x>vx1||o.y<vy0||o.y>vy1)return;
          if(o.t){const sb=SUB[o.sub]||SUB.sol,pu=red?1:1+Math.sin(now/200)*.12;GX.glow(x,o.x,o.y,26*pu,sb.c,.6);x.fillStyle=sb.c;x.beginPath();x.arc(o.x,o.y,10*pu,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.font='12px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#10102a';x.fillText(sb.g,o.x,o.y+1)}
          else{const c=EL[o.c%5].c,rr=3+o.v*1.3;if(ART)x.drawImage(ART.bola(c,true),o.x-rr*1.6,o.y-rr*1.6,rr*3.2,rr*3.2);else{x.fillStyle=c;x.globalAlpha=.9;x.beginPath();x.arc(o.x,o.y,rr,0,TAU);x.fill();x.globalAlpha=1}}});
        /* partículas */
        S.parts.forEach(q=>{x.globalAlpha=Math.max(0,q.t);x.fillStyle=q.c;x.fillRect(q.x-2,q.y-2,4,4)});x.globalAlpha=1;
        /* serpentes */
        const sorted=[...S.sn.values()].filter(s=>s.alive).sort((a,b)=>a.mass-b.mass);
        sorted.forEach(s=>{const e0=s._el||EL[s.el],sk=skinOf(s.sk),e=sk?{...e0,c:sk.a,pat:'pele'}:e0,r=radius(s);if(s.x<vx0-400&&s.x>vx1+400)return;
          const pts=s.pts;if(!pts.length)return;
          if(s.magnet>0){GX.glow(x,s.x,s.y,170,'#ffb347',.12)}
          /* rastro luminoso do Boost */
          if(s.boost&&!red){const n=Math.min(pts.length,42);for(let i=4;i<n;i+=6){const p=pts[i];GX.glow(x,p[0],p[1],r*3.2*(1-i/60),sk?sk.glow:e.c,.34*(1-i/n))}}
          for(let i=pts.length-1;i>=0;i--){const p=pts[i];if(p[0]<vx0||p[0]>vx1||p[1]<vy0||p[1]>vy1)continue;const k=i/pts.length;let col=e.c,al=1,rad=r*(1-k*.25);
            if(e.pat==='folhas'&&i%4<2)col=GX.shade(e.c,.3);else if(e.pat==='dissolve')al=1-k*.65;else if(e.pat==='espiral')col=(i%6<3)?e.c:GX.mix?GX.mix(e.c,'#7fd0ff',.6):'#7fd0ff';else if(e.pat==='olhos'&&i%7===0)col=GX.shade(e.c,.55);else if(e.pat==='pele')col=(i%10<5)?sk.a:sk.b;
            x.globalAlpha=al;if(ART)x.drawImage(ART.bola(col),p[0]-rad,p[1]-rad,rad*2,rad*2);else{x.fillStyle=col;x.beginPath();x.arc(p[0],p[1],rad,0,TAU);x.fill()}
            if(e.pat==='halo'&&i%3===0){x.globalAlpha=.18*al;x.fillStyle='#fff';x.beginPath();x.arc(p[0],p[1],rad+4,0,TAU);x.fill()}
            if(e.pat==='olhos'&&i%7===0){x.globalAlpha=1;x.fillStyle='#10102a';x.beginPath();x.arc(p[0],p[1],rad*.34,0,TAU);x.fill()}}
          x.globalAlpha=1;
          /* cabeça */
          const hx=s.x,hy=s.y;GX.glow(x,hx,hy,r*2.6,sk?sk.glow:e.c,s.boost?.55:.28);if(ART)x.drawImage(ART.bola(GX.shade(e.c,.15)),hx-r*1.1,hy-r*1.1,r*2.2,r*2.2);else{x.fillStyle=GX.shade(e.c,.15);x.beginPath();x.arc(hx,hy,r*1.05,0,TAU);x.fill()}
          const ex=Math.cos(s.a),ey=Math.sin(s.a);[-1,1].forEach(sd=>{const px=hx+ex*r*.45-ey*r*.5*sd,py=hy+ey*r*.45+ex*r*.5*sd;x.fillStyle='#fff';x.beginPath();x.arc(px,py,r*.28,0,TAU);x.fill();x.fillStyle='#10102a';x.beginPath();x.arc(px+ex*r*.1,py+ey*r*.1,r*.14,0,TAU);x.fill()});
          x.font='700 12px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='center';x.fillStyle='rgba(255,255,255,.85)';x.fillText(s.n,hx,hy-r-8)});
        x.restore();
        /* minimapa */
        const MX=W-124,MY=H-124,MS=112;x.fillStyle='rgba(8,6,20,.72)';rr21(x,MX,MY,MS,MS,8);x.fill();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1.5;x.stroke();
        const mp=(v)=>v/AR*MS;
        const lead=S.rank.slice(0,3);
        S.sn.forEach(s=>{if(!s.alive)return;const mine=s===S.mine,isL=lead.includes(s),show=mine||(S.mine&&S.mine.rev>0&&isL);if(!show)return;
          x.fillStyle=mine?'#fff':'#ffd36b';x.beginPath();x.arc(MX+mp(s.x),MY+mp(s.y),mine?3.2:4.4,0,TAU);x.fill();if(!mine){x.strokeStyle='#ffd36b';x.lineWidth=1.5;x.beginPath();x.arc(MX+mp(s.x),MY+mp(s.y),7,0,TAU);x.stroke()}});
        if(S.mine&&S.mine.rev>0)GX.hud.text(x,'👁 líderes',MX+MS/2,MY-8,{size:11,al:'center',col:'#ffd36b'});
        /* placar */
        x.fillStyle='rgba(8,6,20,.6)';rr21(x,W-166,8,160,Math.max(1,S.rank.slice(0,5).length)*16+14,8);x.fill();
        S.rank.slice(0,5).forEach((s,i)=>GX.hud.text(x,`${i+1}. ${s.n.replace(' 🐍','')} ${Math.round(s.mass)}`,W-10,22+i*16,{size:12,al:'right',col:s===S.mine?'#ffd36b':'#e8e2f4',max:150}));
        if(S.mine&&!S.mine.alive){x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H);GX.hud.text(x,'Você foi devorado',W/2,H/2-6,{size:28,al:'center',col:'#ff9a8a',w:800});GX.hud.text(x,net?'Assistindo até o fim da partida':'…',W/2,H/2+26,{size:14,al:'center',col:'#e8e2f4'})}
        GX.vignette&&GX.vignette(x,W,H,{a:.3});
      }};
  }
  {const _p=padHtml;padHtml=function(p){const b=(k,l,al,c='')=>`<button type="button" class="mg-pb ${c}" data-k="${k}" aria-label="${al}">${l}</button>`;
    if(p==='sl63')return`<div>${b('KeyW','🚀 Boost','Boost (segure)','wide')}${b('Space','🚀 Boost','Boost (segure)','wide')}</div>`;return _p.apply(this,arguments)}}
  defineArcadeGame('slither',{name:'Serpente Astral',short:'Serpente',ico:'🐍',status:'ready',make:slither,modes:['solo','mesa'],max:6,rec:true,unit:'massa',W,H,pad:'sl63',
    solo:'🎯 Solo contra serpentes do Véu',
    desc:'Cresça devorando Essência, escolha sua Afinidade Elemental, use o Boost com cuidado e transforme rivais em trilhas de Essência.',
    rule:'Bater a cabeça no corpo de outra serpente (ou na borda vermelha) elimina você. Orbes brilhantes: Sol atrai orbes, Desrealização dá Boost grátis, Verdade mostra os líderes no minimapa, Natureza dá massa.',
    keys:'Mouse ou setas/A·D para guiar · Espaço ou clique segurado = Boost · 1 a 5 escolhem a Afinidade',touch:'Arraste o dedo para guiar · botão 🚀 = Boost',
    setup:{def:()=>({}),intro:()=>'Você escolhe a Afinidade antes de entrar na arena.',fields:()=>[],sum:()=>'Partida de 3 a 4 minutos. Vence a maior massa alcançada.'}});
  console.info('[Tulpa] Serpente Astral carregada');
})();
