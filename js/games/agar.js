/* ===================================================================
   TULPA · ARCADE · 🫧 ESSÊNCIA.IO
   Células de essência: absorva pellets e células menores, divida-se
   (Espaço), ejete massa (W) e cuidado com os Espinhos, que estouram
   quem é grande. Solo contra bots ou sala por convite (até 6).
   O anfitrião simula tudo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.agar)return;
  const J=T3.j8,{clamp,TAU,num}=J;
  const W0=2800,PELLETS=520,VIRUS=14,START=36,MAXC=14,SOLO_S=240,MESA_S=240;
  const COLS=['#8ff0ff','#ff8fb1','#a6ff8f','#ffd36b','#c9a6ff','#ff9a5c','#7fb2ff','#f4f1e8'];
  const BOTN=['Perseus','Ameba Zen','Gota','Bolha','Plâncton','Geleia','Núcleo','Mitose','Orvalho'];
  const radius=m=>Math.sqrt(m)*4;
  const speed=m=>clamp(620/Math.pow(radius(m),.45),42,230);
  const total=p=>p.cells.reduce((a,c)=>a+c.m,0);
  /* come quem for pelo menos 15% maior e cobrir o centro do outro */
  const come=(a,b)=>a.m>b.m*1.15&&Math.hypot(a.x-b.x,a.y-b.y)<radius(a.m)-radius(b.m)*.4;

  function mundo(o){
    const rnd=mb32(o.seed>>>0),S={t:0,players:[],food:new Map(),fid:0,add:[],del:[],virus:[],blobs:[],bid:0};
    const pt=(m=40)=>[m+rnd()*(W0-m*2),m+rnd()*(W0-m*2)];
    function food(){const p=pt(14),id=++S.fid,q=[id,Math.round(p[0]),Math.round(p[1]),rnd()*COLS.length|0];S.food.set(id,q);S.add.push(q)}
    function virus(){let p;for(let i=0;i<12;i++){p=pt(120);if(!S.players.some(q=>q.cells.some(c=>Math.hypot(c.x-p[0],c.y-p[1])<radius(c.m)+160)))break}S.virus.push({x:p[0],y:p[1],m:100,fed:0,vx:0,vy:0})}
    function nasce(p){
      let best=null,bd=-1;
      for(let i=0;i<14;i++){const q=pt(160);let d=1e9;for(const o of S.players)for(const c of o.cells)d=Math.min(d,Math.hypot(c.x-q[0],c.y-q[1])-radius(c.m));if(d>bd){bd=d;best=q}}
      p.cells=[{x:best[0],y:best[1],m:START,vx:0,vy:0,cool:0}];p.safe=2.5;p.tx=best[0];p.ty=best[1];p.dir=[1,0,0];
    }
    function entra(i){const p=Object.assign({cells:[],peak:START,eaten:0,wait:0,think:0},i);S.players.push(p);nasce(p);return p}
    function dividir(p,c,n,ang,boost){
      const parts=Math.min(n,MAXC-p.cells.length);if(parts<=0)return;
      const m=c.m/(parts+1);c.m=m;c.cool=12+m*.02;
      for(let i=0;i<parts;i++){const a=ang+(parts>1?i*TAU/parts:0);p.cells.push({x:c.x+Math.cos(a)*4,y:c.y+Math.sin(a)*4,m,vx:Math.cos(a)*boost,vy:Math.sin(a)*boost,cool:12+m*.02})}
    }
    function split(p){
      const big=[...p.cells].sort((a,b)=>b.m-a.m);
      for(const c of big){if(c.m<36||p.cells.length>=MAXC)continue;dividir(p,c,1,Math.atan2(p.dir[1],p.dir[0]),640)}
    }
    function ejetar(p){
      for(const c of p.cells){if(c.m<34)continue;const a=Math.atan2(p.dir[1],p.dir[0]);c.m-=15;const r=radius(c.m);
        S.blobs.push({id:++S.bid,x:c.x+Math.cos(a)*(r+10),y:c.y+Math.sin(a)*(r+10),vx:Math.cos(a)*520,vy:Math.sin(a)*520,m:12,c:p.c,t:0});
        if(S.blobs.length>90)S.blobs.shift()}
    }
    function pensa(p){
      const sk=p.skill,me=[...p.cells].sort((a,b)=>b.m-a.m)[0];if(!me)return;
      const see=420+sk*110;let fx=0,fy=0,prey=null,pv=0,danger=false;
      for(const q of S.players){if(q===p)continue;for(const c of q.cells){
        const dx=c.x-me.x,dy=c.y-me.y,d=Math.hypot(dx,dy)||1,gap=d-radius(c.m);
        if(c.m>me.m*1.15&&gap<see*.75){const k=(see-Math.max(0,gap))/see;fx-=dx/d*k*3;fy-=dy/d*k*3;danger=true}
        else if(me.m>c.m*1.2&&d<see){const v=c.m/(60+d);if(v>pv){pv=v;prey=c}}}}
      if(me.m>130)for(const v of S.virus){const dx=v.x-me.x,dy=v.y-me.y,d=Math.hypot(dx,dy)||1;if(d<radius(me.m)+120){fx-=dx/d*2;fy-=dy/d*2;danger=true}}
      if(!danger){
        if(prey){const d=Math.hypot(prey.x-me.x,prey.y-me.y)||1;fx=(prey.x-me.x)/d;fy=(prey.y-me.y)/d;
          p.dir=[fx,fy,1];if(sk>=2&&p.cells.length<3&&me.m>prey.m*2.9&&d<radius(me.m)+190&&rnd()<.08*sk)split(p)}
        else{let best=null,bd=1e9;for(const f of S.food.values()){const d=(f[1]-me.x)**2+(f[2]-me.y)**2;if(d<bd){bd=d;best=f}}if(best){fx=best[1]-me.x;fy=best[2]-me.y}}
      }
      const m=110;if(me.x<m)fx+=1.4;if(me.x>W0-m)fx-=1.4;if(me.y<m)fy+=1.4;if(me.y>W0-m)fy-=1.4;
      const l=Math.hypot(fx,fy)||1;p.dir=[fx/l,fy/l,sk?1:.85];
    }
    function step(dt){
      S.t+=dt;
      for(const p of S.players){
        if(!p.cells.length){if(p.bot){p.wait-=dt;if(p.wait<=0)nasce(p)}continue}
        p.safe=Math.max(0,p.safe-dt);
        if(p.bot){p.think-=dt;if(p.think<=0){p.think=.28-p.skill*.05;pensa(p)}}
        const cx=p.cells.reduce((a,c)=>a+c.x*c.m,0)/total(p),cy=p.cells.reduce((a,c)=>a+c.y*c.m,0)/total(p);
        p.tx=cx+p.dir[0]*320;p.ty=cy+p.dir[1]*320;
        for(const c of p.cells){
          const dx=p.tx-c.x,dy=p.ty-c.y,d=Math.hypot(dx,dy)||1,v=speed(c.m)*p.dir[2]*(p.bot?[.8,.9,1,1][p.skill]:1);
          c.x+=(dx/d*v+c.vx)*dt;c.y+=(dy/d*v+c.vy)*dt;
          const k=Math.pow(.04,dt);c.vx*=k;c.vy*=k;c.cool=Math.max(0,c.cool-dt);
          if(c.m>200)c.m-=c.m*.0016*dt;
          const r=radius(c.m)*.6;c.x=clamp(c.x,r,W0-r);c.y=clamp(c.y,r,W0-r);
        }
        /* células do mesmo dono se empurram até a recarga acabar; depois se fundem */
        for(let i=0;i<p.cells.length;i++)for(let j=i+1;j<p.cells.length;j++){
          const a=p.cells[i],b=p.cells[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.1,sum=radius(a.m)+radius(b.m);
          if(d>=sum)continue;
          if(a.cool<=0&&b.cool<=0){if(d<Math.max(radius(a.m),radius(b.m))*.8){const m=a.m+b.m;a.x=(a.x*a.m+b.x*b.m)/m;a.y=(a.y*a.m+b.y*b.m)/m;a.m=m;p.cells.splice(j--,1)}}
          else{const push=(sum-d)*Math.min(1,dt*9),nx=dx/d,ny=dy/d,tot=a.m+b.m;a.x-=nx*push*b.m/tot;a.y-=ny*push*b.m/tot;b.x+=nx*push*a.m/tot;b.y+=ny*push*a.m/tot}
        }
        for(const c of p.cells){
          const r=radius(c.m);
          for(const f of S.food.values()){const dx=f[1]-c.x,dy=f[2]-c.y;if(dx>r||dx<-r||dy>r||dy<-r)continue;if(dx*dx+dy*dy<r*r){c.m+=1;S.food.delete(f[0]);S.del.push(f[0])}}
          for(let i=S.blobs.length-1;i>=0;i--){const b=S.blobs[i];if(c.m>b.m*1.4&&b.t>.25&&Math.hypot(b.x-c.x,b.y-c.y)<r){c.m+=b.m*.85;S.blobs.splice(i,1)}}
        }
      }
      /* uma célula come a outra */
      for(const p of S.players)for(const a of p.cells){
        if(a.dead)continue;
        for(const q of S.players){if(q===p||q.safe>0)continue;
          for(const b of q.cells){if(!b.dead&&come(a,b)){b.dead=true;a.m+=b.m;p.eaten++}}}
      }
      for(const p of S.players){if(!p.cells.length)continue;p.cells=p.cells.filter(c=>!c.dead);if(!p.cells.length)p.wait=3}
      /* espinhos */
      for(let i=S.virus.length-1;i>=0;i--){
        const v=S.virus[i];v.x=clamp(v.x+v.vx*dt,60,W0-60);v.y=clamp(v.y+v.vy*dt,60,W0-60);v.vx*=Math.pow(.08,dt);v.vy*=Math.pow(.08,dt);
        for(let k=S.blobs.length-1;k>=0;k--){const b=S.blobs[k];if(Math.hypot(b.x-v.x,b.y-v.y)<radius(v.m)){S.blobs.splice(k,1);v.fed++;
          if(v.fed>=7){v.fed=0;const l=Math.hypot(b.vx,b.vy)||1;if(S.virus.length<VIRUS+8)S.virus.push({x:v.x,y:v.y,m:100,fed:0,vx:b.vx/l*620,vy:b.vy/l*620})}}}
        let popped=false;
        for(const p of S.players){if(popped)break;for(const c of p.cells){
          if(c.m>v.m*1.33&&Math.hypot(c.x-v.x,c.y-v.y)<radius(c.m)-radius(v.m)*.35){
            c.m+=22;popped=true;
            const n=Math.min(MAXC-p.cells.length,Math.floor(c.m/30));
            if(n>0)dividir(p,c,n,rnd()*TAU,430);
            p.burst=(p.burst||0)+1;break}}}
        if(popped)S.virus.splice(i,1);
      }
      for(const b of S.blobs){b.t+=dt;b.x=clamp(b.x+b.vx*dt,8,W0-8);b.y=clamp(b.y+b.vy*dt,8,W0-8);b.vx*=Math.pow(.03,dt);b.vy*=Math.pow(.03,dt)}
      for(const p of S.players){const m=total(p);if(m>p.peak)p.peak=m}
      let t=0;while(S.food.size<PELLETS&&t++<4)food();
      if(S.virus.length<VIRUS&&rnd()<dt*.4)virus();
    }
    for(let i=0;i<PELLETS;i++)food();
    for(let i=0;i<VIRUS;i++)virus();
    return{S,step,entra,nasce,split,ejetar};
  }

  function agar(C){
    const host=!C.net||C.host,li=J.GI(C.net?C.gd:C.diff||C.gd),dur=C.net?MESA_S:SOLO_S;
    const M=mundo({seed:C.seed}),S=M.S,inp=J.direcao();inp.semW=true;
    let V={left:dur},fim=false,cam=null,aim=[1,0,0],ns=0,ne=0,gotS=new Map(),gotE=new Map(),over=0,wasAlive=true,lastBurst=0,lastCells=1;
    if(host){
      C.players.forEach(p=>M.entra({u:p.u,n:p.n,c:mgCol(p.c),bot:false,skill:0}));
      const bots=!C.net?[7,8,9,10][li]:(C.room.bots!==false?Math.max(0,8-C.players.length):0);
      for(let i=0;i<bots;i++){const b=M.entra({u:'~b'+i,n:BOTN[i%BOTN.length],c:COLS[(i+2)%COLS.length],bot:true,skill:li});b.cells[0].m=START+((i*53)%110)}
    }
    const mine=()=>S.players.find(p=>p.u===C.me);
    function input(){
      const v=inp.vec(MG.W/2,MG.H/2,120);if(v)aim=v;else if(inp.dedo)aim=[aim[0],aim[1],0];
      return{x:Math.round(aim[0]*100)/100,y:Math.round(aim[1]*100)/100,f:Math.round(aim[2]*100)/100,s:ns,e:ne};
    }
    function aplicaInput(u,i){
      const p=S.players.find(q=>q.u===u);if(!p||p.bot||!Number.isFinite(i.x)||!Number.isFinite(i.y))return;
      const l=Math.hypot(i.x,i.y)||1;p.dir=[i.x/l,i.y/l,clamp(num(i.f),0,1)];
      /* contadores: um toque perdido não some e um repetido não vale duas vezes */
      const s=num(i.s),e=num(i.e);
      if(s>(gotS.get(u)||0)){gotS.set(u,s);M.split(p)}
      if(e>(gotE.get(u)||0)){gotE.set(u,e);M.ejetar(p)}
    }
    function tecla(code){if(MG.over||J.NOW()<C.t0)return;if(code==='Space'){ns++;fx5('click')}else if(code==='KeyW'){ne++}}

    function snap(full){
      const o={l:Math.ceil(V.left),
        p:S.players.map(p=>[p.u,p.cells.flatMap(c=>[Math.round(c.x),Math.round(c.y),Math.round(c.m)]),Math.round(p.peak),p.eaten,p.burst||0]),
        v:S.virus.flatMap(v=>[Math.round(v.x),Math.round(v.y)]),
        b:S.blobs.map(b=>[Math.round(b.x),Math.round(b.y),b.c])};
      if(full){o.nm=S.players.map(p=>[p.u,p.n,p.c]);o.f=[...S.food.values()]}else{o.a=S.add.slice(-120);o.d=S.del.slice(-200)}
      S.add=[];S.del=[];
      return o;
    }
    const known=new Map();
    function load(o){
      if(!Array.isArray(o.p))return;
      if(o.nm)o.nm.forEach(([u,n,c])=>known.set(u,[String(n).slice(0,32),String(c).slice(0,9)]));
      V.left=num(o.l);
      const old=new Map(S.players.map(p=>[p.u,p]));
      S.players=o.p.map(([u,cs,peak,eaten,burst])=>{const k=known.get(u)||['…','#ccc'],cells=[],prev=old.get(u);
        for(let i=0;i<cs.length;i+=3){const q=prev&&prev.cells[i/3];cells.push({x:q?(q.x+cs[i])/2:cs[i],y:q?(q.y+cs[i+1])/2:cs[i+1],tx:cs[i],ty:cs[i+1],m:cs[i+2]})}
        return{u,n:k[0],c:k[1],cells,peak,eaten,burst}});
      S.virus=[];for(let i=0;i<(o.v||[]).length;i+=2)S.virus.push({x:o.v[i],y:o.v[i+1],m:100});
      S.blobs=(o.b||[]).map(b=>({x:b[0],y:b[1],c:b[2],m:12}));
      if(o.f)S.food=new Map(o.f.map(q=>[q[0],q]));else{(o.a||[]).forEach(q=>S.food.set(q[0],q));(o.d||[]).forEach(id=>S.food.delete(id))}
    }

    function resultado(){
      if(fim)return;fim=true;
      const rows=S.players.map(p=>({u:p.bot?'~'+p.u:p.u,n:p.n,c:(C.players.find(q=>q.u===p.u)||{c:-1}).c,s:Math.round(p.peak),st:(p.cells.length?'massa '+Math.round(total(p)):'absorvida')+' · pico '+Math.round(p.peak),w:false,alive:!!p.cells.length,bot:p.bot,now:total(p)}));
      rows.sort((a,b)=>(b.alive-a.alive)||(b.now-a.now)||(b.s-a.s));
      let title;
      if(C.net){const w=rows.find(r=>!r.bot)||rows[0];w.w=true;title='🫧 Vitória de '+w.n}
      else{const m=rows.find(r=>r.u===C.me),first=rows[0]===m;m.w=(m.alive&&first)||m.s>=1000;title=m.alive?(m.w?'Você dominou a placa!':'Tempo esgotado'):'Sua célula foi absorvida · pico '+m.s}
      const top=rows.slice(0,7),m=rows.find(r=>r.u===C.me);if(m&&!top.includes(m))top.push(m);
      C.finish({title,rows:top.map(({u,n,c,s,st,w})=>({u,n,c,s,st,w})),j8:'agar'});
    }
    function hostStep(dt){
      if(fim)return;
      aplicaInput(C.me,input());
      M.step(dt);
      V.left=Math.max(0,dur-(J.NOW()-C.t0)/1000);
      const hum=S.players.filter(p=>!p.bot),vivos=hum.filter(p=>p.cells.length).length;
      if(V.left<=0)return resultado();
      if(!vivos||(C.net&&hum.length>1&&vivos<=1)){over+=dt;if(over>2)resultado()}
      if(S.add.length>500)S.add.splice(0,S.add.length-500);if(S.del.length>500)S.del.splice(0,S.del.length-500);
    }
    const net=J.aoVivo(C,{pre:'ag8',game:'agar',hz:11,step:hostStep,snap,load,input,setInput:aplicaInput});

    function acompanha(){
      const m=mine();if(!m)return;
      if(m.cells.length){
        if(m.peak>=500)J.ganha(C,'agar','ag_cresce');
        if(m.peak>=2000)J.ganha(C,'agar','ag_titan');
        if(m.eaten>=5)J.ganha(C,'agar','ag_fome');
      }
      if((m.burst||0)>lastBurst){lastBurst=m.burst;fx5('fumble')}
      if(wasAlive&&!m.cells.length)fx5('mgLose');
      wasAlive=!!m.cells.length;
    }

    const inst={
      j8:'agar',gid:C.t0,st:()=>S,sim:M,run(n){for(let i=0;i<n&&!MG.over;i++)hostStep(1/60)},
      key(code,down){if(down&&(code==='Space'||code==='KeyW'))tecla(code);inp.key(code,down)},
      ptr(t,px,py,e){inp.ptr(t,px,py,e)},
      step(dt){
        J.arena(560);alive?.beat();
        net.tick(dt);
        if(!host)for(const p of S.players)for(const c of p.cells){if(c.tx!=null){c.x+=(c.tx-c.x)*Math.min(1,dt*10);c.y+=(c.ty-c.y)*Math.min(1,dt*10)}}
        acompanha();
        const m=mine(),t=Math.ceil(V.left);
        C.hud('🫧 Massa <b>'+(m?Math.round(total(m)):0)+'</b> · células <b>'+(m?m.cells.length:0)+'</b> · ⏱ <b>'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'</b>'+(m&&!m.cells.length?' · assistindo':''));
      },
      draw(x){
        const W=MG.W,H=MG.H;
        let p=mine();if(!p||!p.cells.length)p=[...S.players].sort((a,b)=>total(b)-total(a))[0]||p;
        let ax=W0/2,ay=W0/2,zt=.6;
        if(p&&p.cells.length){const m=total(p);ax=p.cells.reduce((a,c)=>a+c.x*c.m,0)/m;ay=p.cells.reduce((a,c)=>a+c.y*c.m,0)/m;
          const span=Math.max(...p.cells.map(c=>Math.hypot(c.x-ax,c.y-ay)+radius(c.m)));zt=clamp(Math.min(1.15-Math.pow(m,.25)*.07,Math.min(W,H)*.4/span),.32,.95)}
        if(!cam)cam={x:ax,y:ay,z:zt};else{cam.x+=(ax-cam.x)*.14;cam.y+=(ay-cam.y)*.14;cam.z+=(zt-cam.z)*.04}
        const z=cam.z,sx=v=>(v-cam.x)*z+W/2,sy=v=>(v-cam.y)*z+H/2;
        x.fillStyle='#07131a';x.fillRect(0,0,W,H);
        const g=64*z;x.strokeStyle='rgba(110,200,220,.12)';x.lineWidth=1;x.beginPath();
        for(let a=((W/2-cam.x*z)%g+g)%g;a<W;a+=g){x.moveTo(a,0);x.lineTo(a,H)}
        for(let b=((H/2-cam.y*z)%g+g)%g;b<H;b+=g){x.moveTo(0,b);x.lineTo(W,b)}x.stroke();
        x.strokeStyle='#4fd0e0';x.lineWidth=5;x.strokeRect(sx(0),sy(0),W0*z,W0*z);
        const vis=(a,b,r)=>a>-r&&a<W+r&&b>-r&&b<H+r;
        for(const f of S.food.values()){const a=sx(f[1]),b=sy(f[2]);if(vis(a,b,10))J.disc(x,a,b,5.5*z+1,COLS[f[3]])}
        for(const q of S.blobs){const a=sx(q.x),b=sy(q.y);if(vis(a,b,20))J.disc(x,a,b,radius(q.m)*z,q.c,'rgba(0,0,0,.4)',1.5)}
        const all=[];for(const q of S.players)for(const c of q.cells)all.push([c,q]);
        for(const v of S.virus)all.push([v,null]);
        all.sort((a,b)=>a[0].m-b[0].m);
        const now=performance.now()/1000;
        for(const[c,q]of all){
          const a=sx(c.x),b=sy(c.y),r=radius(c.m)*z;if(!vis(a,b,r+30))continue;
          if(!q){x.beginPath();for(let i=0;i<=36;i++){const k=i%2?r*1.16:r*.9,an=i/36*TAU+now*.15;x[i?'lineTo':'moveTo'](a+Math.cos(an)*k,b+Math.sin(an)*k)}x.fillStyle='rgba(70,190,90,.9)';x.fill();x.strokeStyle='#c8ffb0';x.lineWidth=2;x.stroke();continue}
          x.beginPath();for(let i=0;i<=24;i++){const an=i/24*TAU,k=r*(1+Math.sin(an*5+now*4+c.m)*.016);x[i?'lineTo':'moveTo'](a+Math.cos(an)*k,b+Math.sin(an)*k)}
          x.fillStyle=q.c;x.fill();x.lineWidth=Math.max(2,r*.07);x.strokeStyle='rgba(0,0,0,.35)';x.stroke();
          if(r>13){const s=clamp(r*.34,10,22);x.lineWidth=3;x.font='800 '+s+'px '+J.FONT;x.textAlign='center';x.textBaseline='middle';x.strokeStyle='rgba(0,0,0,.65)';const n=(q.u===C.me?'★ ':'')+q.n.slice(0,12);x.strokeText(n,a,b-s*.4);x.fillStyle='#fff';x.fillText(n,a,b-s*.4);x.strokeText(Math.round(c.m),a,b+s*.75);x.fillText(Math.round(c.m),a,b+s*.75)}
        }
        const top=S.players.filter(q=>q.cells.length).sort((a,b)=>total(b)-total(a)).slice(0,5);
        J.rr(x,W-150,8,142,14+top.length*16,8,'rgba(4,16,22,.72)');
        top.forEach((q,i)=>{J.txt(x,(i+1)+'. '+q.n.slice(0,12),W-142,23+i*16,11,q.u===C.me?'#ffd36b':'#e0f6ff','left');J.txt(x,Math.round(total(q)),W-14,23+i*16,11,'#fff','right')});
        const mm=clamp(Math.min(W,H)*.2,80,110),mx=W-mm-10,my=H-mm-10;
        J.rr(x,mx,my,mm,mm,6,'rgba(4,16,22,.75)','#4fd0e0',1.5);
        for(const q of S.players)for(const c of q.cells)J.disc(x,mx+c.x/W0*mm,my+c.y/W0*mm,clamp(radius(c.m)/W0*mm,1.5,7),q.u===C.me?'#fff':q.c);
        inp.draw(x);
      },
      msg(p){net.msg(p)},
      left(u){const p=S.players.find(q=>q.u===u);if(p&&host){p.cells=[];p.bot=false}},
      reward(res){const m=res.rows.find(q=>q.u===C.me);if(m?.w&&C.net)J.ganha(C,'agar','ag_mesa');return J.premio(C,res,24)},
      end(){net.stop();alive?.stop();inp.solta()}
    };
    const alive=C.net&&host?J.keepAlive(inst,dt=>net.sim(dt)):null;
    return inst;
  }

  J.conquistas('agar',[
    ['ag_cresce','🫧','Bolha Séria','Chegue a 500 de massa no Essência.io.'],
    ['ag_fome','🍽️','Apetite Astral','Absorva 5 células numa partida do Essência.io.'],
    ['ag_titan','🪐','Célula-Mundo','Chegue a 2.000 de massa no Essência.io.',1],
    ['ag_mesa','🏆','Topo da Cadeia','Vença uma sala do Essência.io.']
  ]);
  J.jogo('agar',{name:'Essência.io',short:'Essência.io',ico:'🫧',make:agar,modes:['solo','mesa'],max:6,rec:true,unit:'massa',W:960,H:560,pad:'ag63',
    solo:'🎯 Contra bots',mesaLabel:'👥 Mesa até 6',
    desc:'Absorva pellets e células menores, divida-se, ejete massa e desvie dos Espinhos. Solo contra bots ou sala por convite.',
    rule:'4 minutos. Célula 15% maior absorve a menor. Divididas voltam a se fundir depois de um tempo. Vence a última viva, ou a maior no fim.',
    keys:'Mouse, setas ou A/S/D guiam · Espaço divide · W ejeta massa',touch:'Arraste o dedo para guiar · ✂ divide · ● ejeta'});
  J.logic.agar={mundo,radius,total,come};
})();
