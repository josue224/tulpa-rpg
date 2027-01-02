/* ===================================================================
   TULPA · ARCADE · 🔮 ESSÊNCIA.IO (id: agar)
   Sob demanda (js/60d). IIFE, sem globais. Células elementais que
   crescem absorvendo núcleos menores. Dividir (Espaço), Ejetar Essência
   (W), Fendas de Desrealização (espinhos) e fusão após o intervalo.
   Solo contra bots ou mesa (até 6). O anfitrião simula tudo e é o único
   que chama C.finish; convidados mandam só a direção e os comandos ('in').
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcAgar)return;window.__arcAgar=true;
  const W=800,H=450,AR=3200,TAU=Math.PI*2;
  const EL=[{n:'Natureza',c:'#3fae5a',g:'🌿'},{n:'Inexistência',c:'#7a5ab8',g:'◐'},{n:'Ilusão',c:'#d060e6',g:'🌀'},{n:'Verdade',c:'#e8b83c',g:'👁'},{n:'Fé',c:'#5aa7e8',g:'✶'}];
  const mb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const NEW=[['ag_gigante','🔮','Maré de Essência','Chegue a 1.000 de massa na Essência.io.'],['ag_cacada','🍽️','Absorção Elemental','Absorva 5 células numa partida da Essência.io.'],
    ['ag_fenda','🕳️','Sobrevivente da Fenda','Estoure numa Fenda de Desrealização e ainda termine em 1º.',1],['ag_primeiro','👑','Núcleo Supremo','Termine em 1º numa partida da Essência.io.']];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().ag||{};
  Object.assign(PROG20,{ag_gigante:()=>[Math.min(1000,pg().best||0),1000],ag_cacada:()=>[Math.min(5,pg().eat||0),5],ag_fenda:()=>[pg().fenda?1:0,1],ag_primeiro:()=>[pg().win?1:0,1]});
  const tally=f=>progPut38(q=>{q.ag=q.ag||{};f(q.ag)});
  const elPref=()=>{let v=0;try{v=+localStorage.getItem('tulpa_ag_el')||0}catch(e){}return v>=0&&v<5?v:0};
  const rad=m=>4*Math.sqrt(m);

  const skinOf=id=>id&&window.T3?.medalhas?T3.medalhas.skins.byId(id):null;
  const mySkin=()=>window.T3?.medalhas?.skins.equipped()?.id||'';

  function agar(C){
    const GX=window.GFX60;const FX={eat:0,skSent:false};GX&&GX.skin&&GX.skin({acc:'#c056d6'});
    const ART=window.T3?.arenasArte?.cria('agar')||null,som=(a,b)=>ART?ART.evento(a):GX.som(a,b);
    const net=C.net,host=!net||C.host,me=C.me,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const R=mb(C.seed^0xA9A4);const rr=(a,b)=>a+R()*(b-a);
    const S={ph:'pick',pl:new Map(),pel:[],vir:[],ej:[],t:0,mine:null,cam:{x:AR/2,y:AR/2,z:.9},ptr:{x:W/2,y:H/2},over:false,rw:null,snapT:0,inT:0,tPick:mgNow()+(net?11000:1e12),end:0,eat:0,popped:false,rank:[],cmd:{sp:0,ej:0},held:false};
    const info=u=>C.players.find(p=>p.u===u)||{n:'?',c:0};
    function mk(id,u,n,el,bot){const x=rr(300,AR-300),y=rr(300,AR-300);return{id,u,n,el,bot,cells:[{x,y,m:20,vx:0,vy:0,cd:0}],dir:[0,0],alive:true,peak:20,pick:false,ai:{t:0,tx:x,ty:y}}}
    function setup(){if(!host)return;
      C.players.forEach(p=>{const q=mk('p'+p.u,p.u,p.n,p.u===me?elPref():0,false);S.pl.set(q.id,q)});
      const nb=Math.max(4,[7,10,13,16][gdi]-(net?C.players.length:0));
      for(let i=0;i<nb;i++){const q=mk('b'+i,null,['Âmbar','Orbe','Nimbo','Cinza','Luz','Eco','Pétala','Verso','Fumo','Vértice','Sigilo','Lâmina','Corvo','Névoa','Lúmen','Rúbis'][i%16],Math.floor(R()*5),true);q.cells[0].m=rr(15,60);S.pl.set(q.id,q)}
      for(let i=0;i<420;i++)S.pel.push({x:rr(30,AR-30),y:rr(30,AR-30),c:Math.floor(R()*5)});
      for(let i=0;i<14;i++)S.vir.push({x:rr(200,AR-200),y:rr(200,AR-200),m:100});
      S.mine=S.pl.get('p'+me)}
    setup();
    if(S.mine)S.mine.sk=mySkin();
    const startPlay=()=>{if(S.ph!=='pick')return;S.ph='play';S.end=mgNow()+(net?3:4)*60000};
    function pickEl(i){const q=S.mine;if(!q||S.ph!=='pick')return;q.el=i;try{localStorage.setItem('tulpa_ag_el',String(i))}catch(e){}som('ui_confirma','confirm');
      if(host){q.pick=true;if(!net||C.players.every(p=>S.pl.get('p'+p.u).pick))startPlay()}else C.send('in',{k:'el',el:i})}
    const total=q=>q.cells.reduce((a,c)=>a+c.m,0);
    const center=q=>{let sx=0,sy=0,sm=0;q.cells.forEach(c=>{sx+=c.x*c.m;sy+=c.y*c.m;sm+=c.m});return[sx/sm,sy/sm]};
    function split(q){if(q.cells.length>=12)return;if(q.u===me)som('jg_bolha');const out=[];q.cells.forEach(c=>{if(c.m<36||q.cells.length+out.length>=12){return}const h=c.m/2;c.m=h;const[dx,dy]=q.dir,n=Math.hypot(dx,dy)||1;const nc={x:c.x+dx/n*rad(h),y:c.y+dy/n*rad(h),m:h,vx:dx/n*640,vy:dy/n*640,cd:11};c.cd=11;out.push(nc)});q.cells.push(...out)}
    function eject(q){q.cells.forEach(c=>{if(c.m<30)return;c.m-=12;const[dx,dy]=q.dir,n=Math.hypot(dx,dy)||1;S.ej.push({x:c.x+dx/n*rad(c.m),y:c.y+dy/n*rad(c.m),vx:dx/n*620,vy:dy/n*620,m:10,c:q.el,t:0})})}
    function kill(q,by){if(!q.alive)return;q.alive=false;
      /* eliminar adversários em sequência rende Essência extra */
      if(by&&by!==q&&by.cells.length){by.chain=S.t-(by.lastKill??-99)<8?(by.chain||1)+1:1;by.lastKill=S.t;if(by.chain>1)by.cells[0].m+=Math.min(40,(by.chain-1)*10)}}
    function aiSteer(q,dt){q.ai.t-=dt;if(q.ai.t>0)return;q.ai.t=.25+R()*.25;const[cx,cy]=center(q),M=total(q),r=rad(M/q.cells.length);let tx=null,ty=null,best=1e9,flee=null;
      S.pl.forEach(o=>{if(o===q||!o.alive)return;o.cells.forEach(c=>{const d=Math.hypot(c.x-cx,c.y-cy);if(c.m>M/q.cells.length*1.3&&d<rad(c.m)+260){flee=c}else if(c.m*1.3<M/q.cells.length&&d<best&&d<420){best=d;tx=c.x;ty=c.y}})});
      if(flee){tx=cx-(flee.x-cx);ty=cy-(flee.y-cy)}
      if(tx==null){best=1e9;S.pel.forEach(p=>{const d=Math.hypot(p.x-cx,p.y-cy);if(d<best&&d<500){best=d;tx=p.x;ty=p.y}})}
      if(tx==null){tx=AR/2+Math.cos(S.t*.3+M)*AR/3;ty=AR/2+Math.sin(S.t*.3+M)*AR/3}
      q.dir=[tx-cx,ty-cy];
      if(!flee&&gdi>=1&&best<260&&M>120&&R()<.12&&q.cells.length<4)split(q)}
    function stepPlayer(q,dt){
      if(q.bot)aiSteer(q,dt);
      const[cx,cy]=center(q);let[dx,dy]=q.dir;const n=Math.hypot(dx,dy)||1;
      q.cells.forEach(c=>{const r=rad(c.m),v=520*Math.pow(r,-.45);
        const sp=Math.min(1,n/(r+30));c.x+=(dx/n*v*sp+c.vx)*dt;c.y+=(dy/n*v*sp+c.vy)*dt;c.vx*=Math.pow(.02,dt);c.vy*=Math.pow(.02,dt);
        c.x=Math.max(r,Math.min(AR-r,c.x));c.y=Math.max(r,Math.min(AR-r,c.y));c.cd=Math.max(0,c.cd-dt);if(c.m>200)c.m*=1-.0015*dt});
      /* células do mesmo dono: empurram até a fusão */
      for(let i=0;i<q.cells.length;i++)for(let j=i+1;j<q.cells.length;j++){const a=q.cells[i],b=q.cells[j];if(!a||!b)continue;const d=Math.hypot(a.x-b.x,a.y-b.y),ra=rad(a.m),rb=rad(b.m);
        if(a.cd<=0&&b.cd<=0){if(d<Math.max(ra,rb)*.6){a.m+=b.m;q.cells.splice(j,1);j--;}}
        else if(d<ra+rb&&d>.01){const o=(ra+rb-d)/2,ux=(a.x-b.x)/d,uy=(a.y-b.y)/d;a.x+=ux*o*.5;a.y+=uy*o*.5;b.x-=ux*o*.5;b.y-=uy*o*.5}}
      const M=total(q);q.peak=Math.max(q.peak,M);
      /* come pellets, massa ejetada, células e fendas */
      q.cells.forEach(c=>{const r=rad(c.m);
        for(let i=S.pel.length-1;i>=0;i--){const p=S.pel[i];if((p.x-c.x)**2+(p.y-c.y)**2<r*r){c.m+=1;S.pel[i]=ref(p)}}
        for(let i=S.ej.length-1;i>=0;i--){const p=S.ej[i];if(p.t>.4&&(p.x-c.x)**2+(p.y-c.y)**2<r*r){c.m+=p.m*.85;S.ej.splice(i,1)}}
        for(let i=S.vir.length-1;i>=0;i--){const v=S.vir[i],vr=rad(v.m);if(r>vr*1.1&&Math.hypot(v.x-c.x,v.y-c.y)<r-vr*.2){S.vir.splice(i,1);burst(q,c);if(q.u===me){S.popped=true;som('jg_estoura','fumble')}spawnVir()}}
        S.pl.forEach(o=>{if(o===q||!o.alive)return;for(let k=o.cells.length-1;k>=0;k--){const e=o.cells[k];if(c.m>e.m*1.25&&Math.hypot(c.x-e.x,c.y-e.y)<r-rad(e.m)*.4){c.m+=e.m;o.cells.splice(k,1);q.eats=(q.eats||0)+1;if(q.u===me){S.eat++;tally(t=>{t.eat=Math.max(t.eat||0,S.eat)});if(S.eat>=5)C.achieve?.('ag_cacada');som('jg_bolha','mgCoin')}}}
          if(!o.cells.length)kill(o,q)})});
    }
    const ref=p=>({x:rr(30,AR-30),y:rr(30,AR-30),c:Math.floor(R()*5)});
    function spawnVir(){S.vir.push({x:rr(200,AR-200),y:rr(200,AR-200),m:100})}
    function burst(q,c){const room=12-q.cells.length;const n=Math.min(room,Math.min(7,Math.floor(c.m/18)));if(n<=0)return;const each=c.m/(n+1);c.m=each;c.cd=11;
      for(let i=0;i<n;i++){const a=TAU*i/n+rr(0,.5);q.cells.push({x:c.x+Math.cos(a)*rad(each),y:c.y+Math.sin(a)*rad(each),m:each,vx:Math.cos(a)*520,vy:Math.sin(a)*520,cd:11})}}
    function world(dt){S.t+=dt;
      S.pl.forEach(q=>{if(!q.alive)return;if(q.cmd){if(q.cmd.sp){split(q);q.cmd.sp=0}if(q.cmd.ej){eject(q);q.cmd.ej=0}}stepPlayer(q,dt)});
      S.ej.forEach(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.05,dt);p.vy*=Math.pow(.05,dt);p.x=Math.max(5,Math.min(AR-5,p.x));p.y=Math.max(5,Math.min(AR-5,p.y))});if(S.ej.length>150)S.ej.splice(0,S.ej.length-150);
      S.pl.forEach(q=>{if(!q.alive&&q.bot){q.rs=(q.rs||S.t+3);if(S.t>q.rs){const n=mk(q.id,null,q.n,Math.floor(R()*5),true);S.pl.set(q.id,n)}}});
      const hum=[...S.pl.values()].filter(q=>q.u&&q.alive);if(mgNow()>S.end||!hum.length)endGame()}
    function endGame(){if(S.over||!host)return;S.over=true;
      const all=[...S.pl.values()].map(q=>({q,s:Math.round(q.peak)})).sort((a,b)=>b.s-a.s);const rows=all.filter(a=>a.q.u).map(a=>({u:a.q.u,n:a.q.n,c:info(a.q.u).c,s:a.s,w:a.q===all[0].q}));
      if(!rows.length)return;const mine=S.mine?Math.round(S.mine.peak):0,won=all[0].q===S.mine;
      tally(t=>{t.best=Math.max(t.best||0,mine);if(won){t.win=1;if(S.popped)t.fenda=1}});if(mine>=1000)C.achieve?.('ag_gigante');if(won){C.achieve?.('ag_primeiro');if(S.popped)C.achieve?.('ag_fenda')}
      S.rw={ob:Math.round(Math.min(90,mine/20)*gdMul38(C.gd)),why:`massa máxima ${mine}`};
      ART?.calar();ART?.evento(won?'vence':'derrota');C.finish({title:won?'🔮 A maior Essência da arena!':'🔮 Fim da partida',rows:rows.sort((a,b)=>b.s-a.s),unit:'massa',html:`<ul class="r38-l"><li>Células absorvidas: <b>${S.eat}</b></li></ul>`})}
    /* ---------- rede ---------- */
    function sendSnap(){C.send('snap',{ph:S.ph,end:S.end,pl:[...S.pl.values()].map(q=>[q.id,q.u||0,q.bot?1:0,q.n,q.el,q.alive?1:0,Math.round(q.peak),q.cells.map(c=>[Math.round(c.x),Math.round(c.y),Math.round(c.m)]),q.eats||0,q.sk||'']),
      pel:S.pel.flatMap(p=>[Math.round(p.x),Math.round(p.y),p.c]),vir:S.vir.flatMap(v=>[Math.round(v.x),Math.round(v.y),v.m|0]),ej:S.ej.flatMap(p=>[Math.round(p.x),Math.round(p.y),p.c])})}
    function applySnap(p){S.ph=p.ph==='play'?'play':'pick';S.end=Number(p.end)||S.end;const seen=new Set();
      (p.pl||[]).forEach(a=>{const id=String(a[0]);seen.add(id);let q=S.pl.get(id);if(!q){q={id,u:a[1]||null,n:String(a[3]).slice(0,32),bot:!!a[2],cells:[],dir:[0,0],ai:{}};S.pl.set(id,q)}
        q.eats=a[8]|0;q.sk=skinOf(a[9])?a[9]:'';q.el=Math.max(0,Math.min(4,a[4]|0));q.alive=!!a[5];q.peak=+a[6]||0;q.cells=(a[7]||[]).map(c=>({x:c[0],y:c[1],m:c[2],vx:0,vy:0,cd:0}))});
      [...S.pl.keys()].forEach(id=>{if(!seen.has(id))S.pl.delete(id)});
      S.pel=[];const e=p.pel||[];for(let i=0;i+2<e.length;i+=3)S.pel.push({x:e[i],y:e[i+1],c:e[i+2]});
      S.vir=[];const v=p.vir||[];for(let i=0;i+2<v.length;i+=3)S.vir.push({x:v[i],y:v[i+1],m:v[i+2]});
      S.ej=[];const j=p.ej||[];for(let i=0;i+2<j.length;i+=3)S.ej.push({x:j[i],y:j[i+1],c:j[i+2],m:10,t:1});
      S.mine=[...S.pl.values()].find(q=>q.u===me)||S.mine;
      if(S.mine){S.eat=S.mine.eats;if(!FX.skSent&&mySkin()){FX.skSent=true;C.send('in',{k:'sk',sk:mySkin()})}}}
    function aim(){const q=S.mine;if(!q)return;q.dir=[S.ptr.x-W/2,S.ptr.y-H/2]}
    const cmd=k=>{const q=S.mine;if(!q||!q.alive||S.ph!=='play')return;if(host){q.cmd=q.cmd||{sp:0,ej:0};q.cmd[k]=1}else S.cmd[k]=1};
    return{
      g60intro:{title:'Essência.io',sub:'Absorva núcleos menores e fuja dos maiores',acc:'#c056d6'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:{},label:'Nova arena'}},
      key(code,down){if(!down){return}
        if(code==='Space')cmd('sp');else if(code==='KeyW')cmd('ej');else if(/^Digit[1-5]$/.test(code))pickEl(+code.slice(5)-1)},
      ptr(t,x,y){S.ptr.x=x;S.ptr.y=y;
        if(S.ph==='pick'&&t==='down'){for(let i=0;i<5;i++){const bx=60+i*140,by=170;if(x>=bx&&x<=bx+120&&y>=by&&y<=by+150)pickEl(i)}}},
      end(){ART?.fim()},
      step(dt){ART?.ambiente(!MG.over);
        if(mgNow()<C.t0)return;
        if(S.ph==='pick'&&mgNow()>S.tPick&&host)startPlay();
        aim();
        if(host&&S.ph==='play')world(Math.min(dt,.05));
        if(!host&&S.ph==='play'&&performance.now()-S.inT>85){S.inT=performance.now();const q=S.mine;if(q){C.send('in',{k:'d',dx:Math.round(q.dir[0]),dy:Math.round(q.dir[1]),sp:S.cmd.sp,ej:S.cmd.ej});S.cmd.sp=0;S.cmd.ej=0}}
        if(host&&net&&performance.now()-S.snapT>110){S.snapT=performance.now();sendSnap()}
        const q=S.mine;if(q&&q.cells.length){const[cx,cy]=center(q),M=total(q),tz=Math.max(.3,Math.min(1.1,1.3/(1+Math.sqrt(M)/18)));S.cam.z+=(tz-S.cam.z)*Math.min(1,dt*2.5);S.cam.x+=(cx-S.cam.x)*Math.min(1,dt*7);S.cam.y+=(cy-S.cam.y)*Math.min(1,dt*7)}
        if(S.eat>FX.eat&&q){GX.impact&&GX.impact(W/2,H/2,{col:EL[q.el%5].c,force:.8});GX.combo&&GX.combo(W/2,H*.3,{key:'ag',window:8000})}
        FX.eat=S.eat;
        S.rank=[...S.pl.values()].filter(p=>p.alive).sort((a,b)=>total(b)-total(a));
        const left=Math.max(0,Math.ceil((S.end-mgNow())/1000));
        C.hud(GX.chips([{icon:'estrela',label:'Massa',value:q?Math.round(total(q)):0,tone:'ok'},{icon:'caveira',label:'Absorvidas',value:S.eat},{icon:'olho',label:'Células',value:q?q.cells.length:0},{icon:'relogio',label:'Tempo',value:S.ph==='play'?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Escolha'}]))},
      msg(p){
        if(host&&p.t==='in'){const q=S.pl.get('p'+p.from);if(!q)return;
          if(p.k==='sk'){q.sk=skinOf(p.sk)?p.sk:'';return}
          if(p.k==='el'&&S.ph==='pick'){const i=p.el|0;if(i>=0&&i<5){q.el=i;q.pick=true;if(C.players.every(z=>S.pl.get('p'+z.u).pick))startPlay()}}
          else if(p.k==='d'&&q.alive){const dx=Number(p.dx),dy=Number(p.dy);if(Number.isFinite(dx)&&Number.isFinite(dy))q.dir=[Math.max(-900,Math.min(900,dx)),Math.max(-900,Math.min(900,dy))];q.cmd=q.cmd||{sp:0,ej:0};if(p.sp)q.cmd.sp=1;if(p.ej)q.cmd.ej=1}}
        if(!host&&p.t==='snap'&&p.from===C.room.host)applySnap(p)},
      left(u){if(!host)return;const q=S.pl.get('p'+u);if(q){q.alive=false;q.cells=[]}C.players=C.players.filter(z=>z.u!==u)},
      draw(x){
        const red=GX.reduced&&GX.reduced(),now=performance.now();x.fillStyle='#0a0818';x.fillRect(0,0,W,H);
        if(S.ph==='pick'){GX.hud.text(x,'Escolha seu Elemento',W/2,70,{size:26,al:'center',col:'#f4ead6',w:800});GX.hud.text(x,net?'O anfitrião começa em alguns segundos':'Toque num Elemento ou use as teclas 1 a 5',W/2,108,{size:14,al:'center',col:'#cbbfe0'});
          EL.forEach((e,i)=>{const bx=60+i*140,by=170,sel=S.mine&&S.mine.pick&&S.mine.el===i;x.fillStyle=GX.rgba(e.c,.18);rr21(x,bx,by,120,150,12);x.fill();x.strokeStyle=sel?'#fff':e.c;x.lineWidth=sel?4:2;x.stroke();
            GX.glow(x,bx+60,by+55,44,e.c,.5);x.font='38px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(e.g,bx+60,by+55);GX.hud.text(x,(i+1)+' · '+e.n,bx+60,by+110,{size:14,al:'center',col:'#fff',max:112})});return}
        const z=S.cam.z,cx=S.cam.x,cy=S.cam.y;x.save();x.translate(W/2,H/2);x.scale(z,z);x.translate(-cx,-cy);
        const pint=ART?.chao(x,'chao_agar',AR,AR,cx-W/2/z,cy-H/2/z,cx+W/2/z,cy+H/2/z);if(!pint){x.fillStyle='#0f0c24';x.fillRect(0,0,AR,AR)}x.strokeStyle=pint?'rgba(0,0,0,0)':'rgba(150,130,230,.07)';x.lineWidth=1;
        const x0=Math.max(0,Math.floor((cx-W/2/z)/80)*80),y0=Math.max(0,Math.floor((cy-H/2/z)/80)*80);
        for(let g=x0;g<Math.min(AR,cx+W/2/z+80);g+=80){x.beginPath();x.moveTo(g,0);x.lineTo(g,AR);x.stroke()}for(let g=y0;g<Math.min(AR,cy+H/2/z+80);g+=80){x.beginPath();x.moveTo(0,g);x.lineTo(AR,g);x.stroke()}
        x.strokeStyle='#ff5d73';x.lineWidth=12;x.strokeRect(0,0,AR,AR);
        const vx0=cx-W/2/z-60,vx1=cx+W/2/z+60,vy0=cy-H/2/z-60,vy1=cy+H/2/z+60;
        S.pel.forEach(p=>{if(p.x<vx0||p.x>vx1||p.y<vy0||p.y>vy1)return;if(ART){x.drawImage(ART.bola(EL[p.c%5].c,true),p.x-8.5,p.y-8.5,17,17);return}x.fillStyle=EL[p.c%5].c;x.beginPath();x.arc(p.x,p.y,5,0,TAU);x.fill()});
        S.ej.forEach(p=>{x.fillStyle=EL[(p.c|0)%5].c;x.beginPath();x.arc(p.x,p.y,8,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke()});
        /* Fendas de Desrealização */
        S.vir.forEach(v=>{if(v.x<vx0||v.x>vx1||v.y<vy0||v.y>vy1)return;const r=rad(v.m),sp=14;x.fillStyle='#46c26a';x.strokeStyle='#bfffd0';x.lineWidth=2;x.beginPath();
          for(let i=0;i<sp*2;i++){const a=i*Math.PI/sp+(red?0:now/4000),rr2=i%2?r*.86:r*1.1;x.lineTo(v.x+Math.cos(a)*rr2,v.y+Math.sin(a)*rr2)}x.closePath();x.fill();x.stroke();
          x.fillStyle='rgba(20,60,34,.8)';x.beginPath();x.arc(v.x,v.y,r*.5,0,TAU);x.fill();x.font=`${Math.round(r*.7)}px system-ui,"Segoe UI Emoji"`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#cfffdc';x.fillText('◌',v.x,v.y+1)});
        /* células, as menores por baixo */
        const all=[];S.pl.forEach(q=>{if(q.alive)q.cells.forEach(c=>all.push([q,c]))});all.sort((a,b)=>a[1].m-b[1].m);
        all.forEach(([q,c])=>{if(c.x<vx0-200||c.x>vx1+200||c.y<vy0-200||c.y>vy1+200)return;const e=EL[q.el%5],r=rad(c.m),sk=skinOf(q.sk);
          if(sk){GX.glow(x,c.x,c.y,r*1.7,sk.glow,.35)}
          const g=x.createRadialGradient(c.x-r*.3,c.y-r*.3,r*.1,c.x,c.y,r);g.addColorStop(0,sk?sk.a:GX.shade(e.c,.45));g.addColorStop(1,sk?sk.b:e.c);x.fillStyle=g;x.beginPath();x.arc(c.x,c.y,r,0,TAU);x.fill();
          if(ART)x.drawImage(ART.brilho(),c.x-r,c.y-r,r*2,r*2);
          x.strokeStyle=GX.shade(e.c,-.4);x.lineWidth=Math.max(2,r*.08);x.stroke();if(q===S.mine){x.strokeStyle='#fff';x.lineWidth=2;x.setLineDash([6,6]);x.beginPath();x.arc(c.x,c.y,r+4,0,TAU);x.stroke();x.setLineDash([])}
          x.font=`${Math.max(10,Math.round(r*.9))}px system-ui,"Segoe UI Emoji"`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.85)';x.fillText(e.g,c.x,c.y+1);
          if(r>24){x.font='700 '+Math.max(11,Math.round(r*.3))+'px "IBM Plex Sans",system-ui,sans-serif';x.fillStyle='#fff';x.fillText(q.n,c.x,c.y+r*.55)}});
        x.restore();
        x.fillStyle='rgba(8,6,20,.6)';rr21(x,W-186,8,180,Math.max(1,S.rank.slice(0,5).length)*16+14,8);x.fill();
        S.rank.slice(0,5).forEach((q,i)=>GX.hud.text(x,`${i+1}. ${q.n} ${Math.round(total(q))}`,W-10,22+i*16,{size:12,al:'right',col:q===S.mine?'#ffd36b':'#e8e2f4',max:170}));
        const MX=W-100,MY=H-100,MS=90;x.fillStyle='rgba(8,6,20,.7)';rr21(x,MX,MY,MS,MS,8);x.fill();x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=1.5;x.stroke();
        if(S.mine&&S.mine.cells.length){const[mx,my]=center(S.mine);x.fillStyle='#fff';x.beginPath();x.arc(MX+mx/AR*MS,MY+my/AR*MS,3,0,TAU);x.fill()}
        if(S.mine&&!S.mine.alive){x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H);GX.hud.text(x,'Você foi absorvido',W/2,H/2-6,{size:28,al:'center',col:'#ff9a8a',w:800})}
        GX.vignette&&GX.vignette(x,W,H,{a:.3});
      }};
  }
  {const _p=padHtml;padHtml=function(p){const b=(k,l,al,c='')=>`<button type="button" class="mg-pb ${c}" data-k="${k}" aria-label="${al}">${l}</button>`;
    if(p==='ag63')return`<div>${b('KeyW','💧 Ejetar','Ejetar Essência')}${b('Space','✂ Dividir','Dividir a célula','wide')}</div>`;return _p.apply(this,arguments)}}
  defineArcadeGame('agar',{name:'Essência.io',short:'Essência.io',ico:'🔮',status:'ready',make:agar,modes:['solo','mesa'],max:6,rec:true,unit:'massa',W,H,pad:'ag63',
    solo:'🎯 Solo contra células do Véu',
    desc:'Uma célula elemental cresce absorvendo Essência e núcleos menores. Divida para caçar, ejete massa, e desvie das Fendas de Desrealização.',
    rule:'Uma célula só absorve outra se tiver pelo menos 25% mais massa. Fendas de Desrealização estouram células grandes em fragmentos; as partes se fundem de novo depois de alguns segundos.',
    keys:'Mouse guia · Espaço divide · W ejeta Essência · 1 a 5 escolhem o Elemento',touch:'Arraste para guiar · botões ✂ Dividir e 💧 Ejetar',
    setup:{def:()=>({}),intro:()=>'Você escolhe o Elemento antes de entrar na arena.',fields:()=>[],sum:()=>'Partida de 3 a 4 minutos. Vence a maior massa alcançada.'}});
  console.info('[Tulpa] Essência.io carregada');
})();
