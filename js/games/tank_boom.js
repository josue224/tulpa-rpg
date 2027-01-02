/* ===================================================================
   TULPA · ARCADE · 💥 TANK! TANK! BOOM! BOOM! (id: tank_boom)
   Sob demanda (js/60d). IIFE, sem globais. Arena de tanques vista de
   cima: tiros que ricocheteiam, paredes destrutíveis e power-ups dos
   Elementos. Solo contra bots ou mesa (até 6). O anfitrião simula tudo
   (retrato a ~12 Hz) e é o único que chama C.finish; convidados mandam
   só movimento, mira e disparo ('in'). No celular: twin-stick na tela.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcTank)return;window.__arcTank=true;
  const W=800,H=450,CS=40,GC=20,GR=11,OY=5,TAU=Math.PI*2;
  const LEFT=['##########','#.....x...','#.##..x.#.','#.x...#...','#...##..x.','#x..#.....','#...##..x.','#.x...#...','#.##..x.#.','#.....x...','##########'];
  const MAP=LEFT.map(l=>l+[...l].reverse().join(''));
  const SPAWN=[[1,1],[18,9],[18,1],[1,9],[9,5],[10,5]];
  const PW={sol:{n:'Raio de Sol',c:'#ffb347',g:'☀',d:'Laser perfurante (próximo tiro)'},ver:{n:'Rajada da Verdade',c:'#e8b83c',g:'👁',d:'Tiro triplo (6 tiros)'},des:{n:'Mina de Desrealização',c:'#9fe0b8',g:'◌',d:'Mina terrestre (E / botão)'},fe:{n:'Escudo de Fé',c:'#5aa7e8',g:'✶',d:'Absorve 1 impacto'},ilu:{n:'Passo de Ilusão',c:'#d060e6',g:'🌀',d:'Velocidade + rastro (6 s)'}};
  const PK=Object.keys(PW);
  const COLS=['#5aa7e8','#3fae5a','#d060e6','#e8b83c','#ff7a6a','#8fd0c8'];
  const mb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const NEW=[['tk_sol','☀️','Raio de Sol','Atinja 2 tanques com um só Laser do Raio de Sol.'],['tk_ricochete','🎱','Bilhar de Tanques','Elimine um tanque com um tiro que ricocheteou.'],
    ['tk_mina','💣','Desrealização Armada','Elimine um tanque com uma Mina de Desrealização.'],['tk_escudo','🛡️','Fé Inabalável','Absorva 3 impactos com o Escudo de Fé numa mesma partida.',1],['tk_ondas','🌊','Última Muralha','Supere 6 ondas nas Ondas de Sobrevivência.']];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().tk||{};
  Object.assign(PROG20,{tk_sol:()=>[pg().sol?1:0,1],tk_ricochete:()=>[pg().ric?1:0,1],tk_mina:()=>[pg().mina?1:0,1],tk_escudo:()=>[Math.min(3,pg().esc||0),3],tk_ondas:()=>[Math.min(6,pg().onda||0),6]});
  const tally=f=>progPut38(q=>{q.tk=q.tk||{};f(q.tk)});

  function tank(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#ff7a6a'});
    const ART=window.T3?.arenasArte?.cria('tank_boom')||null,som=(a,b)=>ART?ART.evento(a):GX.som(a,b);
    const net=C.net,host=!net||C.host,me=C.me,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const waves=!net&&(C.room.opt||{}).fm==='ondas';
    const BOTN=['Brasa','Cinza','Lume','Eco','Trovão','Vórtice'];
    const FX={marks:[],dead:{},kills:0,smoke:0};
    const calm=()=>!!(GX.reduced&&GX.reduced());
    const R=mb(C.seed^0x7a4b);const rr=(a,b)=>a+R()*(b-a);
    const S={walls:MAP.map(l=>[...l].map(c=>c==='#'?9:c==='x'?2:0)),tk:[],bl:[],mines:[],items:[],beams:[],t:0,mine:null,over:false,rw:null,ph:'play',end:0,goal:net?10:8,parts:[],snapT:0,inT:0,
      ptr:{x:W/2,y:H/2},mouse:{L:false},keys:{},stk:{L:null,R:null},itemBtn:false,touch:false,itT:0,esc:0,notice:'',noticeT:0,wave:0,lives:3,waveT:1.5,nid:10};
    const info=u=>C.players.find(p=>p.u===u)||{n:'?',c:0};
    const cellAt=(x,y)=>{const c=Math.floor(x/CS),r=Math.floor((y-OY)/CS);return[c,r]};
    const solid=(c,r)=>c<0||r<0||c>=GC||r>=GR||S.walls[r][c]>0;
    function mkTank(i,u,n,bot){const sp=SPAWN[i%SPAWN.length];return{id:u?'p'+u:'b'+i,u,n,bot,x:sp[0]*CS+CS/2,y:OY+sp[1]*CS+CS/2,a:0,ta:0,hp:3,shield:false,w:null,wn:0,hold:null,speedT:0,fcd:0,kills:0,dead:0,idx:i,ai:{t:0,mx:0,my:0,tgt:null,fire:0},mv:[0,0],fire:false,use:false,inv:0}}
    function setup(){if(!host)return;let i=0;C.players.forEach(p=>S.tk.push(mkTank(i++,p.u,p.n,false)));
      const nb=waves?0:Math.max(2,[2,3,4,5][gdi]-(net?C.players.length-1:0));for(let k=0;k<nb;k++)S.tk.push(mkTank(i++,null,BOTN[k%6]+' 🤖',true));
      S.mine=S.tk.find(t=>t.u===me);S.end=mgNow()+(waves?36e5:3*60000)}
    setup();
    if(host)S.end=Math.max(S.end,C.t0+3*60000);
    const say=(t,ms=2200)=>{S.notice=t;S.noticeT=performance.now()+ms};
    function spawnWave(){S.wave++;const n=Math.min(6,1+Math.ceil(S.wave/2)+(gdi>1?1:0));
      for(let k=0;k<n;k++){const t=mkTank(S.nid++,null,BOTN[k%6]+' 🤖',true);const far=SPAWN.map(([c,r])=>[c*CS+CS/2,OY+r*CS+CS/2]).filter(q=>!S.mine||Math.hypot(S.mine.x-q[0],S.mine.y-q[1])>170);
        const q=far[(k+S.wave)%far.length]||[t.x,t.y];t.x=q[0];t.y=q[1];t.hp=S.wave>=6?3:2;t.inv=1.2;t.idx=1+k%5;S.tk.push(t)}
      say('🌊 Onda '+S.wave+' · '+n+' tanques');som('jg_fase','mgGo')}
    function waveStep(dt){
      S.tk=S.tk.filter(t=>!(t.bot&&t.dead>0&&t.dead<.4));
      if(S.tk.some(t=>t.bot))return;
      S.waveT-=dt;
      if(S.waveT<=0){spawnWave();S.waveT=2.6;return}
      if(S.wave&&S.waveT>2.55){const done=S.wave;tally(q=>{q.onda=Math.max(q.onda||0,done)});if(done>=6)C.achieve?.('tk_ondas');
        if(S.mine&&S.mine.dead<=0)S.mine.hp=Math.min(3,S.mine.hp+1);spawnItem();say('Onda '+done+' superada! +1 de vida')}}
    const fcd=t=>t.speedT>0?.4:.5;
    function free(x,y,r){const[c0,r0]=cellAt(x-r,y-r),[c1,r1]=cellAt(x+r,y+r);for(let a=c0;a<=c1;a++)for(let b=r0;b<=r1;b++)if(solid(a,b))return false;return true}
    function fire(t){if(t.fcd>0||t.dead>0)return;const live=S.bl.filter(b=>b.o===t.id).length;if(live>=5)return;t.fcd=fcd(t);if(t.u===me)som('jg_laser');
      const ang=t.ta,sx=t.x+Math.cos(ang)*22,sy=t.y+Math.sin(ang)*22;
      if(t.w==='sol'){t.w=null;laser(t,sx,sy,ang);return}
      const spread=t.w==='ver'&&t.wn>0?[-.22,0,.22]:[0];if(t.w==='ver'){t.wn--;if(t.wn<=0)t.w=null}
      spread.forEach(d=>S.bl.push({x:sx,y:sy,vx:Math.cos(ang+d)*330,vy:Math.sin(ang+d)*330,b:0,o:t.id,life:3.2}))}
    function laser(t,x,y,ang){let px=x,py=y,hits=0;const dx=Math.cos(ang),dy=Math.sin(ang);
      for(let i=0;i<260;i++){px+=dx*4;py+=dy*4;const[c,r]=cellAt(px,py);if(c<0||r<0||c>=GC||r>=GR)break;
        if(S.walls[r][c]>0){if(S.walls[r][c]<9){S.walls[r][c]=0;S.parts.push({x:px,y:py,vx:rr(-60,60),vy:rr(-60,60),t:.5,c:'#ffb347'})}else break}
        S.tk.forEach(o=>{if(o===t||o.dead>0||o._lz===S.t)return;if(Math.hypot(o.x-px,o.y-py)<16){o._lz=S.t;hits++;hurt(o,t,2,'sol')}})}
      S.beams.push({x1:x,y1:y,x2:px,y2:py,t:.25});if(hits>=2&&t.u===me){tally(q=>{q.sol=1});C.achieve?.('tk_sol')}}
    function hurt(o,by,d,how,ric){if(o.dead>0||o.inv>0)return;
      if(o.shield){o.shield=false;if(o.u===me){S.esc++;tally(q=>{q.esc=Math.max(q.esc||0,S.esc)});if(S.esc>=3)C.achieve?.('tk_escudo');som('lamina_bloqueio','confirm')}S.parts.push({x:o.x,y:o.y,vx:0,vy:0,t:.4,c:'#5aa7e8'});return}
      o.hp-=d;som('jg_golpe','click');
      if(o.hp<=0){o.dead=2.6;o.w=null;o.hold=null;o.shield=false;if(by&&by!==o){by.kills++;if(by.u===me){if(ric)tally(q=>{q.ric=1}),C.achieve?.('tk_ricochete');if(how==='mina'){tally(q=>{q.mina=1});C.achieve?.('tk_mina')}}}
        for(let i=0;i<14;i++)S.parts.push({x:o.x,y:o.y,vx:rr(-140,140),vy:rr(-140,140),t:.7,c:i%2?'#ffb347':'#ff5d3a'});
        if(o.u===me)som('jg_morte','mgLose');
        if(waves){if(o.u===me){S.lives--;if(S.lives<=0)endGame()}}
        else if(by&&by.kills>=S.goal)endGame()}}
    function respawn(t){const pts=SPAWN.map(([c,r])=>[c*CS+CS/2,OY+r*CS+CS/2]).filter(p=>S.tk.every(o=>o===t||o.dead>0||Math.hypot(o.x-p[0],o.y-p[1])>140));const p=pts.length?pts[Math.floor(R()*pts.length)]:[CS*1.5,OY+CS*1.5];
      t.x=p[0];t.y=p[1];t.hp=3;t.dead=0;t.inv=1.5;t.shield=false;t.w=null;t.hold=null;t.speedT=0}
    function spawnItem(){const k=PK[Math.floor(R()*5)];for(let i=0;i<20;i++){const c=1+Math.floor(R()*(GC-2)),r=1+Math.floor(R()*(GR-2));if(!solid(c,r)){S.items.push({x:c*CS+CS/2,y:OY+r*CS+CS/2,k});return}}}
    /* ---------- bots ---------- */
    function los(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12);for(let i=1;i<n;i++){const[c,r]=cellAt(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n);if(solid(c,r))return false}return true}
    function ai(t,dt){const A=t.ai;A.t-=dt;
      if(A.t<=0){A.t=.4+R()*.4;let best=null,bd=1e9;S.tk.forEach(o=>{if(o===t||o.dead>0)return;const d=Math.hypot(o.x-t.x,o.y-t.y);if(d<bd){bd=d;best=o}});A.tgt=best;
        if(best){const ang=Math.atan2(best.y-t.y,best.x-t.x);const sees=los(t,best);
          if(sees&&bd<150){A.mx=-Math.cos(ang+1.2);A.my=-Math.sin(ang+1.2)}else if(sees&&bd<300){A.mx=Math.cos(ang+1.57)*.8;A.my=Math.sin(ang+1.57)*.8}else{A.mx=Math.cos(ang)+rr(-.6,.6);A.my=Math.sin(ang)+rr(-.6,.6)}}
        else{A.mx=rr(-1,1);A.my=rr(-1,1)}
        if(R()<.12){A.mx=rr(-1,1);A.my=rr(-1,1)}}
      t.mv=[A.mx,A.my];const o=A.tgt;t.fire=false;
      if(o&&o.dead<=0){const lead=[0,.1,.2,.3][gdi]||0;const ang=Math.atan2(o.y-t.y+(o.mv?o.mv[1]*30*lead:0),o.x-t.x+(o.mv?o.mv[0]*30*lead:0))+rr(-1,1)*[.35,.2,.1,.05][gdi];
        const d=((ang-t.ta+Math.PI*3)%TAU)-Math.PI;t.ta+=Math.max(-1,Math.min(1,d))*Math.min(1,dt*[3,5,8,12][gdi]);
        if(los(t,o)&&Math.abs(d)<.3&&R()<[.04,.07,.1,.14][gdi])t.fire=true}
      t.use=!!(t.hold==='des'&&o&&Math.hypot(o.x-t.x,o.y-t.y)<110)}
    /* ---------- passo do mundo ---------- */
    function world(dt){S.t+=dt;
      S.tk.forEach(t=>{
        t.fcd=Math.max(0,t.fcd-dt);t.inv=Math.max(0,t.inv-dt);t.speedT=Math.max(0,t.speedT-dt);
        if(t.dead>0){t.dead-=dt;if(t.dead<=0&&!(waves&&t.bot))respawn(t);return}
        if(t.bot)ai(t,dt);
        let[mx,my]=t.mv;const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
        const sp=(t.speedT>0?190:125);const nx=t.x+mx*sp*dt,ny=t.y+my*sp*dt;
        if(free(nx,t.y,13))t.x=nx;if(free(t.x,ny,13))t.y=ny;
        if(m>.15){const da=((Math.atan2(my,mx)-t.a+Math.PI*3)%TAU)-Math.PI;t.a+=Math.max(-8*dt,Math.min(8*dt,da))}
        if(t.fire)fire(t);
        if(t.use&&t.hold==='des'){t.hold=null;t.use=false;S.mines.push({x:t.x,y:t.y,o:t.id,arm:1.2,t:20})}
        if(t.speedT>0&&Math.random()<.5)S.parts.push({x:t.x,y:t.y,vx:0,vy:0,t:.4,c:'#d060e6'});
        S.items=S.items.filter(it=>{if(Math.hypot(it.x-t.x,it.y-t.y)<20){const k=it.k;if(k==='sol')t.w='sol';else if(k==='ver'){t.w='ver';t.wn=6}else if(k==='des')t.hold='des';else if(k==='fe')t.shield=true;else if(k==='ilu')t.speedT=6;if(t.u===me){S.notice=PW[k].n+': '+PW[k].d;S.noticeT=performance.now()+2200;som('jg_poder','mgCoin')}return false}return true});
      });
      /* tanques se empurram */
      for(let i=0;i<S.tk.length;i++)for(let j=i+1;j<S.tk.length;j++){const a=S.tk[i],b=S.tk[j];if(a.dead>0||b.dead>0)continue;const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<28&&d>.1){const o=(28-d)/2,ux=(a.x-b.x)/d,uy=(a.y-b.y)/d;if(free(a.x+ux*o,a.y,13))a.x+=ux*o;if(free(a.x,a.y+uy*o,13))a.y+=uy*o;if(free(b.x-ux*o,b.y,13))b.x-=ux*o;if(free(b.x,b.y-uy*o,13))b.y-=uy*o}}
      /* balas */
      S.bl=S.bl.filter(b=>{b.life-=dt;if(b.life<=0)return false;
        const steps=3;for(let s=0;s<steps;s++){const dx=b.vx*dt/steps,dy=b.vy*dt/steps;
          let nx=b.x+dx,ny=b.y,[c,r]=cellAt(nx,ny);let hit=false;
          if(solid(c,r)){hit=true;b.vx*=-1;if(c>=0&&r>=0&&c<GC&&r<GR&&S.walls[r][c]>0&&S.walls[r][c]<9){if(--S.walls[r][c]<=0)for(let i=0;i<6;i++)S.parts.push({x:nx,y:ny,vx:rr(-80,80),vy:rr(-80,80),t:.5,c:'#8b6a3e'})}}else b.x=nx;
          ny=b.y+dy;[c,r]=cellAt(b.x,ny);
          if(solid(c,r)){hit=true;b.vy*=-1;if(c>=0&&r>=0&&c<GC&&r<GR&&S.walls[r][c]>0&&S.walls[r][c]<9){if(--S.walls[r][c]<=0)for(let i=0;i<6;i++)S.parts.push({x:b.x,y:ny,vx:rr(-80,80),vy:rr(-80,80),t:.5,c:'#8b6a3e'})}}else b.y=ny;
          if(hit){b.b++;som('jg_ricochete','click');if(b.b>2)return false}}
        const owner=S.tk.find(t=>t.id===b.o);
        for(const t of S.tk){if(t.dead>0)continue;if(t.id===b.o&&b.b===0&&b.life>2.9)continue;if(Math.hypot(t.x-b.x,t.y-b.y)<15){hurt(t,owner,1,'tiro',b.b>0);return false}}
        return true});
      /* minas */
      S.mines=S.mines.filter(m=>{m.t-=dt;m.arm-=dt;if(m.t<=0)return false;if(m.arm>0)return true;
        for(const t of S.tk){if(t.dead>0||t.id===m.o)continue;if(Math.hypot(t.x-m.x,t.y-m.y)<26){const own=S.tk.find(q=>q.id===m.o);S.tk.forEach(q=>{if(q.dead<=0&&Math.hypot(q.x-m.x,q.y-m.y)<55)hurt(q,own,2,'mina')});for(let i=0;i<16;i++)S.parts.push({x:m.x,y:m.y,vx:rr(-160,160),vy:rr(-160,160),t:.6,c:'#9fe0b8'});som('explosao','fumble');return false}}return true});
      S.beams=S.beams.filter(b=>(b.t-=dt)>0);
      S.itT-=dt;if(S.itT<=0){S.itT=5.5;if(S.items.length<3)spawnItem()}
      if(waves&&!S.over)waveStep(dt);
      if(mgNow()>S.end&&host)endGame()}
    function endGame(){if(S.over||!host)return;S.over=true;
      if(waves){const k=S.mine?S.mine.kills:0,done=Math.max(0,S.wave-1);
        S.rw={ob:Math.round(Math.min(90,k*3+done*4)*gdMul38(C.gd)),why:`${done} ondas`};
        ART?.calar();ART?.evento(done>=3?'vence':'derrota');C.finish({title:`🌊 Você resistiu a ${done} onda${done===1?'':'s'}`,rows:[{u:me,n:info(me).n,c:info(me).c,s:k,w:done>=3}],unit:'abates',html:`<p>Ondas superadas: <b>${done}</b> · abates: <b>${k}</b>.</p>`});return}
      const rows=S.tk.filter(t=>t.u).map(t=>({u:t.u,n:t.n,c:info(t.u).c,s:t.kills,w:false}));const bots=S.tk.filter(t=>!t.u).map(t=>t.kills);const top=Math.max(...S.tk.map(t=>t.kills));
      rows.forEach(r=>{r.w=r.s===top&&r.s>0});if(!rows.some(r=>r.w)&&rows.length===1&&false)0;
      const mine=S.mine?S.mine.kills:0;S.rw={ob:Math.round(Math.min(80,mine*6)*gdMul38(C.gd)),why:`${mine} eliminações`};
      ART?.calar();ART?.evento(rows.find(r=>r.w&&r.u===me)?'vence':'derrota');C.finish({title:rows.find(r=>r.w&&r.u===me)?'💥 Campeão da arena!':'💥 Fim da batalha',rows:rows.sort((a,b)=>b.s-a.s),unit:'abates',html:`<p>Maior pontuação da arena: ${top} abate${top===1?'':'s'}.</p>`})}
    /* ---------- rede ---------- */
    const fl=n=>Math.round(n*10)/10;
    function sendSnap(){C.send('snap',{end:S.end,goal:S.goal,tk:S.tk.map(t=>[t.id,t.u||0,t.bot?1:0,t.n,fl(t.x),fl(t.y),+t.a.toFixed(2),+t.ta.toFixed(2),t.hp,t.shield?1:0,t.w||0,t.wn,t.hold||0,t.speedT>0?1:0,t.kills,t.dead>0?1:0,t.idx,t.inv>0?1:0]),
      bl:S.bl.flatMap(b=>[Math.round(b.x),Math.round(b.y),b.b]),mn:S.mines.flatMap(m=>[Math.round(m.x),Math.round(m.y),m.arm>0?0:1]),it:S.items.flatMap(i=>[Math.round(i.x),Math.round(i.y),PK.indexOf(i.k)]),
      wl:S.walls.map(r=>r.join('')).join('/'),bm:S.beams.map(b=>[Math.round(b.x1),Math.round(b.y1),Math.round(b.x2),Math.round(b.y2)])})}
    function applySnap(p){S.end=Number(p.end)||S.end;S.goal=p.goal|0||S.goal;const seen=new Set();
      (p.tk||[]).forEach(a=>{const id=String(a[0]);seen.add(id);let t=S.tk.find(q=>q.id===id);if(!t){t={id,ai:{},mv:[0,0]};S.tk.push(t)}
        Object.assign(t,{u:a[1]||null,bot:!!a[2],n:String(a[3]).slice(0,32),x:a[4],y:a[5],a:a[6],ta:a[7],hp:a[8],shield:!!a[9],w:a[10]||null,wn:a[11],hold:a[12]||null,speedT:a[13]?1:0,kills:a[14],dead:a[15]?1:0,idx:a[16]|0,inv:a[17]?1:0})});
      S.tk=S.tk.filter(t=>seen.has(t.id));S.mine=S.tk.find(t=>t.u===me)||S.mine;
      S.bl=[];const b=p.bl||[];for(let i=0;i+2<b.length;i+=3)S.bl.push({x:b[i],y:b[i+1],b:b[i+2]});
      S.mines=[];const m=p.mn||[];for(let i=0;i+2<m.length;i+=3)S.mines.push({x:m[i],y:m[i+1],arm:m[i+2]?0:1});
      S.items=[];const it=p.it||[];for(let i=0;i+2<it.length;i+=3)S.items.push({x:it[i],y:it[i+1],k:PK[it[i+2]]||'sol'});
      if(typeof p.wl==='string'){const rows=p.wl.split('/');if(rows.length===GR)S.walls=rows.map(r=>[...r].map(Number))}
      S.beams=(p.bm||[]).map(q=>({x1:q[0],y1:q[1],x2:q[2],y2:q[3],t:.2}))}
    /* ---------- entrada ---------- */
    /* marcas de explosão, fumaça e combo: iguais no anfitrião e no convidado */
    function watch(dt){
      S.tk.forEach(t=>{const d=t.dead>0;if(d&&!FX.dead[t.id]){
          FX.marks.push({x:t.x,y:t.y,t:14,a:Math.random()*TAU});if(FX.marks.length>14)FX.marks.shift();
          GX.emit&&GX.emit('explosao',t.x,t.y,{col:'#ffb347'});GX.emit&&GX.emit('fumaca',t.x,t.y,{amount:1.4});
          if(t===S.mine){GX.impact&&GX.impact(t.x,t.y,{col:'#ff6a4a',force:1.8});GX.comboBreak&&GX.comboBreak('tk')}}
        FX.dead[t.id]=d});
      const k=S.mine?S.mine.kills:0;
      if(k>FX.kills){GX.impact&&GX.impact(S.mine.x,S.mine.y,{col:'#ffd36b',force:.8});GX.combo&&GX.combo(S.mine.x,Math.max(30,S.mine.y-46),{key:'tk',window:6000})}
      FX.kills=k;
      FX.marks=FX.marks.filter(m=>(m.t-=dt)>0);
      FX.smoke-=dt;if(FX.smoke<=0){FX.smoke=.5;S.tk.forEach(t=>{if(t.dead<=0&&t.hp===1)GX.emit&&GX.emit('fumaca',t.x,t.y-6,{amount:.4})})}
    }
    /* caminho previsto do próximo tiro, com um ricochete */
    function preview(x,t){
      if(S.over||!t||t.dead>0||(S.touch&&!S.stk.R))return;
      let px=t.x+Math.cos(t.ta)*22,py=t.y+Math.sin(t.ta)*22,dx=Math.cos(t.ta),dy=Math.sin(t.ta),left=t.w==='sol'?0:210,b=0;
      x.save();x.setLineDash([5,7]);x.lineWidth=2;x.strokeStyle='rgba(255,243,192,.55)';x.beginPath();x.moveTo(px,py);
      while(left>0){left-=5;const nx=px+dx*5,ny=py+dy*5;
        if(solid(...cellAt(nx,py))){if(b++)break;dx*=-1;x.lineTo(px,py);continue}
        if(solid(...cellAt(px,ny))){if(b++)break;dy*=-1;x.lineTo(px,py);continue}
        px=nx;py=ny}
      x.lineTo(px,py);x.stroke();x.setLineDash([]);x.beginPath();x.arc(px,py,4,0,TAU);x.stroke();x.restore();
    }
    function input(){const t=S.mine;if(!t)return;
      let mx=0,my=0;const K=S.keys;if(K.KeyA||K.ArrowLeft)mx-=1;if(K.KeyD||K.ArrowRight)mx+=1;if(K.KeyW||K.ArrowUp)my-=1;if(K.KeyS||K.ArrowDown)my+=1;
      let fire=S.mouse.L;
      if(S.stk.L){const d=S.stk.L;mx=(d.x-d.ox)/45;my=(d.y-d.oy)/45;const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}if(m<.15){mx=0;my=0}}
      if(S.stk.R){const d=S.stk.R,dx=d.x-d.ox,dy=d.y-d.oy;if(Math.hypot(dx,dy)>14){t.ta=Math.atan2(dy,dx);fire=true}}
      else if(!S.touch){t.ta=Math.atan2(S.ptr.y-t.y,S.ptr.x-t.x)}
      t.mv=[mx,my];t.fire=fire||!!K.KeyF;if(S.useReq){t.use=true;S.useReq=false}}
    const useItem=()=>{S.useReq=true};
    return{
      g60intro:{title:'Tank! Tank! Boom! Boom!',sub:'Ricocheteie e use os Elementos',acc:'#ff7a6a'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:{},label:'Nova batalha'}},
      key(code,down){S.keys[code]=down;if(down&&(code==='Space'||code==='KeyE'))useItem()},
      ptr(t,x,y,e){
        const touch=e&&e.pointerType&&e.pointerType!=='mouse',id=e?e.pointerId:0;if(touch)S.touch=true;
        if(!touch){S.ptr.x=x;S.ptr.y=y;if(t==='down')S.mouse.L=true;if(t==='up')S.mouse.L=false;return}
        if(t==='down'){if(Math.hypot(x-(W-56),y-(H-170))<34){useItem();return}
          if(x<W/2&&!S.stk.L)S.stk.L={id,ox:x,oy:y,x,y};else if(x>=W/2&&!S.stk.R)S.stk.R={id,ox:x,oy:y,x,y}}
        else if(t==='move'){['L','R'].forEach(k=>{const d=S.stk[k];if(d&&d.id===id){d.x=x;d.y=y;const dx=d.x-d.ox,dy=d.y-d.oy,m=Math.hypot(dx,dy);if(m>60){d.ox=d.x-dx/m*60;d.oy=d.y-dy/m*60}}})}
        else if(t==='up'){['L','R'].forEach(k=>{if(S.stk[k]&&S.stk[k].id===id)S.stk[k]=null})}},
      end(){ART?.fim()},
      step(dt){ART?.ambiente(!MG.over);
        if(mgNow()<C.t0)return;input();
        if(host)world(Math.min(dt,.05));
        else{if(performance.now()-S.inT>70){S.inT=performance.now();const t=S.mine;if(t){C.send('in',{k:'d',mx:+t.mv[0].toFixed(2),my:+t.mv[1].toFixed(2),ta:+t.ta.toFixed(2),f:t.fire?1:0,u:t.use?1:0});t.use=false}}
          S.beams=S.beams.filter(b=>(b.t-=dt)>0);S.parts.forEach(q=>{});}
        if(host&&net&&performance.now()-S.snapT>85){S.snapT=performance.now();sendSnap()}
        S.parts=S.parts.filter(q=>(q.t-=dt)>0);S.parts.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});
        watch(dt);
        const m=S.mine,left=Math.max(0,Math.ceil((S.end-mgNow())/1000));
        C.hud(GX.chips([{icon:'caveira',label:'Abates',value:m?m.kills:0,tone:'ok'},{icon:'coracao',label:'Vida',value:m?(m.dead>0?'reparando':m.hp+'/3'):0,tone:m&&m.hp<=1?'bad':null},waves?{icon:'bandeira',label:'Onda',value:S.wave}:{icon:'alvo',label:'Meta',value:S.goal},waves?{icon:'coracao',label:'Tanques',value:S.lives,tone:S.lives<=1?'bad':null}:{icon:'relogio',label:'Tempo',value:Math.floor(left/60)+':'+String(left%60).padStart(2,'0')},
          m&&(m.w||m.hold||m.shield||m.speedT>0)?{icon:'brilho',label:'Poder',value:(m.w==='sol'?'☀ Laser':m.w==='ver'?'👁 Triplo ×'+m.wn:m.hold==='des'?'◌ Mina (E)':m.shield?'✶ Escudo':'🌀 Passo'),tone:'ok'}:null].filter(Boolean)))},
      msg(p){
        if(host&&p.t==='in'){const t=S.tk.find(q=>q.u===p.from);if(!t||p.k!=='d')return;const mx=Number(p.mx),my=Number(p.my),ta=Number(p.ta);
          if(Number.isFinite(mx)&&Number.isFinite(my))t.mv=[Math.max(-1,Math.min(1,mx)),Math.max(-1,Math.min(1,my))];if(Number.isFinite(ta))t.ta=ta;t.fire=!!p.f;if(p.u)t.use=true}
        if(!host&&p.t==='snap'&&p.from===C.room.host)applySnap(p)},
      left(u){if(!host)return;S.tk=S.tk.filter(t=>t.u!==u);C.players=C.players.filter(p=>p.u!==u)},
      draw(x){
        const now=performance.now(),red=GX.reduced&&GX.reduced();
        x.fillStyle='#16110e';x.fillRect(0,0,W,H);
        if(!ART?.chao(x,'chao_tank',GC*CS,OY+GR*CS,0,OY,GC*CS,OY+GR*CS))for(let r=0;r<GR;r++)for(let c=0;c<GC;c++){const X=c*CS,Y=OY+r*CS;x.fillStyle=(r+c)%2?'#2a221c':'#312820';x.fillRect(X,Y,CS,CS)}
        for(let r=0;r<GR;r++)for(let c=0;c<GC;c++){const v=S.walls[r][c];if(!v)continue;const X=c*CS,Y=OY+r*CS,bl=ART?.img('bloco'+(v===9?9:v===2?2:1));if(bl){x.drawImage(bl,X,Y,CS,CS);continue}
          if(v===9){x.fillStyle='#55506a';x.fillRect(X,Y,CS,CS);x.fillStyle='#7a7592';x.fillRect(X,Y,CS,5);x.strokeStyle='#2b2840';x.lineWidth=2;x.strokeRect(X+1,Y+1,CS-2,CS-2)}
          else{x.fillStyle=v===2?'#9a6b3c':'#7a5230';x.fillRect(X+2,Y+2,CS-4,CS-4);x.strokeStyle='#4a2e18';x.lineWidth=2;x.strokeRect(X+3,Y+3,CS-6,CS-6);if(v===1){x.beginPath();x.moveTo(X+8,Y+8);x.lineTo(X+30,Y+28);x.moveTo(X+30,Y+10);x.lineTo(X+14,Y+30);x.stroke()}}}
        FX.marks.forEach(m=>{x.save();x.globalAlpha=Math.min(.5,m.t/10);x.translate(m.x,m.y);x.rotate(m.a);x.fillStyle='#0b0807';x.beginPath();x.ellipse(0,0,19,14,0,0,TAU);x.fill();x.beginPath();x.ellipse(12,8,8,5,0,0,TAU);x.ellipse(-13,-7,7,5,0,0,TAU);x.fill();x.restore()});
        preview(x,S.mine);
        S.items.forEach(it=>{const p=PW[it.k]||PW.sol,pu=red?1:1+Math.sin(now/220)*.12;GX.glow(x,it.x,it.y,24*pu,p.c,.6);x.fillStyle=p.c;x.beginPath();x.arc(it.x,it.y,12,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.font='15px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#10102a';x.fillText(p.g,it.x,it.y+1)});
        S.mines.forEach(m=>{x.fillStyle=m.arm>0?'#566':'#9fe0b8';x.beginPath();x.arc(m.x,m.y,8,0,TAU);x.fill();x.strokeStyle=m.arm>0?'#899':'#fff';x.lineWidth=2;x.stroke();if(m.arm<=0&&!red){x.strokeStyle='rgba(159,224,184,.4)';x.beginPath();x.arc(m.x,m.y,12+Math.sin(now/150)*3,0,TAU);x.stroke()}});
        S.beams.forEach(b=>{GX.glow(x,(b.x1+b.x2)/2,(b.y1+b.y2)/2,40,'#ffb347',.3);x.strokeStyle='#fff3c0';x.lineWidth=5;x.beginPath();x.moveTo(b.x1,b.y1);x.lineTo(b.x2,b.y2);x.stroke();x.strokeStyle='#ffb347';x.lineWidth=10;x.globalAlpha=.4;x.stroke();x.globalAlpha=1});
        S.tk.forEach(t=>{if(t.dead>0)return;const col=COLS[t.idx%COLS.length];
          if(t.speedT>0&&!red)GX.glow(x,t.x,t.y,26,'#d060e6',.35);
          x.save();x.translate(t.x,t.y);if(t.inv>0&&Math.floor(now/90)%2)x.globalAlpha=.4;
          x.save();x.rotate(t.a);x.fillStyle='#1a1410';rr21(x,-16,-12,32,24,5);x.fill();x.fillStyle=col;rr21(x,-14,-10,28,20,4);x.fill();x.fillStyle='rgba(0,0,0,.35)';x.fillRect(-14,-10,28,4);x.fillRect(-14,6,28,4);x.restore();
          x.rotate(t.ta);x.fillStyle=GX.shade(col,-.2);x.fillRect(0,-3,24,6);x.fillStyle=GX.shade(col,.25);x.beginPath();x.arc(0,0,8,0,TAU);x.fill();x.strokeStyle='#1a1410';x.lineWidth=2;x.stroke();x.restore();
          if(t.shield){x.strokeStyle='#8fc8ff';x.lineWidth=3;x.beginPath();x.arc(t.x,t.y,21,0,TAU);x.stroke();GX.glow(x,t.x,t.y,26,'#5aa7e8',.25)}
          for(let i=0;i<3;i++){x.fillStyle=i<t.hp?'#ff6a6a':'rgba(255,255,255,.2)';x.fillRect(t.x-12+i*9,t.y-26,7,4)}
          GX.hud.text(x,t.n+(t===S.mine?' (você)':''),t.x,t.y-34,{size:10,al:'center',col:t===S.mine?'#ffd36b':'#e8e2f4',max:110})});
        S.bl.forEach(b=>{x.fillStyle='#fff3c0';x.beginPath();x.arc(b.x,b.y,4,0,TAU);x.fill();x.strokeStyle=b.b?'#ffb347':'#ff7a6a';x.lineWidth=2;x.stroke()});
        S.parts.forEach(q=>{x.globalAlpha=Math.max(0,q.t*1.6);x.fillStyle=q.c;x.fillRect(q.x-2,q.y-2,4,4)});x.globalAlpha=1;
        /* placar */
        const rk=[...S.tk].sort((a,b)=>b.kills-a.kills).slice(0,4);rk.forEach((t,i)=>GX.hud.text(x,`${t.n.replace(' 🤖','')} ${t.kills}`,W-10,OY+CS+8+i*14,{size:11,al:'right',col:t===S.mine?'#ffd36b':'#e8e2f4',max:150}));
        if(S.mine&&S.mine.dead>0){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,0,W,H);GX.hud.text(x,'Reparando o tanque…',W/2,H/2,{size:24,al:'center',col:'#ffd36b',w:800})}
        if(performance.now()<S.noticeT)GX.hud.text(x,S.notice,W/2,H-12,{size:14,al:'center',col:'#ffd36b',max:W-40,stroke:true});
        /* twin-stick */
        if(S.touch){const ring=(d,c)=>{if(!d)return;x.strokeStyle=c;x.lineWidth=3;x.beginPath();x.arc(d.ox,d.oy,60,0,TAU);x.stroke();x.fillStyle=c;x.globalAlpha=.5;x.beginPath();x.arc(d.x,d.y,24,0,TAU);x.fill();x.globalAlpha=1};
          ring(S.stk.L,'#8fc8ff');ring(S.stk.R,'#ff9a8a');if(!S.stk.L)GX.hud.text(x,'mover',90,H-60,{size:13,al:'center',col:'rgba(255,255,255,.4)'});if(!S.stk.R)GX.hud.text(x,'mirar e atirar',W-110,H-60,{size:13,al:'center',col:'rgba(255,255,255,.4)'});
          x.fillStyle='rgba(159,224,184,.28)';x.beginPath();x.arc(W-56,H-170,30,0,TAU);x.fill();x.strokeStyle='#9fe0b8';x.lineWidth=2;x.stroke();x.font='22px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('◌',W-56,H-170)}
        GX.vignette&&GX.vignette(x,W,H,{a:.3});
      }};
  }
  defineArcadeGame('tank_boom',{name:'Tank! Tank! Boom! Boom!',short:'Tank Boom',ico:'💥',status:'ready',make:tank,modes:['solo','mesa'],max:6,rec:true,unit:'abates',W,H,pad:'',
    solo:'🎯 Solo contra tanques do Véu',
    desc:'Arena de tanques vista de cima: tiros que ricocheteiam, paredes destrutíveis e power-ups dos Elementos (Laser de Sol, Rajada da Verdade, Mina, Escudo de Fé e Passo de Ilusão).',
    rule:'Cada tanque tem 3 de vida e volta depois de alguns segundos. Vence quem chegar à meta de abates ou tiver mais quando o tempo acabar. Seus próprios tiros que ricocheteiam também acertam você.',
    keys:'WASD move · mouse mira · clique atira · E ou Espaço usa a Mina',touch:'Analógico esquerdo move · direito mira e atira · botão ◌ solta a Mina',
    setup:{def:()=>({fm:'arena'}),intro:o=>o&&o._m==='mesa'?'Arena de 3 minutos. Pegue os poderes que aparecem no mapa.':'Escolha o formato. Pegue os poderes que aparecem no mapa.',
      fields:o=>o&&o._m==='mesa'?[]:[{k:'fm',l:'Formato',opts:[{v:'arena',n:'Arena (3 minutos)',ico:'💥'},{v:'ondas',n:'Ondas de Sobrevivência',ico:'🌊',d:'Três tanques de reserva; cada onda traz mais inimigos.'}]}],
      fix:o=>{if(o._m==='mesa'||o.fm!=='ondas')o.fm='arena'},sum:o=>o.fm==='ondas'?'Sobreviva às ondas. Cada onda vencida devolve 1 de vida.':'A dificuldade do jogo muda o número e a pontaria dos bots.'}});
  console.info('[Tulpa] Tank! Tank! Boom! Boom! carregado');
})();
