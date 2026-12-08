/* ===================================================================
   TULPA · ARCADE · 💣 TANK! TANK! BOOM! BOOM!
   Arena de tanques vista de cima: paredes de aço, tijolos que quebram,
   tiros que ricocheteiam e poderes no chão (Laser, Tiro Triplo, Mina,
   Escudo, Velocidade). Solo contra bots ou sala por convite. O anfitrião
   simula tudo; convidado manda só a intenção.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.tank)return;
  const J=T3.j8,{clamp,TAU,num}=J;
  const T=40,GW=20,GH=13,MW=GW*T,MH=GH*T,TR=14,VIDAS=3,DUR=180;
  const SPAWN=[[1,1],[18,11],[18,1],[1,11],[10,1],[9,11]];
  const COLS=['#7fd6ff','#ff7b8f','#8fe07a','#ffd36b','#c9a6ff','#ff9a5c'];
  const BOTN=['Perseus','Lata Brava','Cabo Faísca','Sargento Bigode','Ferrugem','Pipoco'];
  const POW={laser:['🔺','#ff5d73','Laser ×3'],triple:['🔱','#ffd36b','Tiro Triplo'],mine:['💣','#c9a6ff','Minas ×2'],shield:['🛡️','#7fd6ff','Escudo'],speed:['⚡','#8fe07a','Velocidade']};
  const TIPOS=Object.keys(POW);
  const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

  /* 0 chão · 1 aço · 2 tijolo. Espelhado em meia-volta, para ninguém nascer em desvantagem. */
  function mapa(seed){
    const rnd=mb32(seed>>>0);
    for(let tent=0;tent<40;tent++){
      const g=new Array(GW*GH).fill(0);
      for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(!x||!y||x===GW-1||y===GH-1)g[y*GW+x]=1;
      for(let i=0;i<GW*GH/2;i++){
        const x=i%GW,y=i/GW|0;if(g[i])continue;
        if(SPAWN.some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<3||Math.abs(GW-1-a-x)+Math.abs(GH-1-b-y)<3))continue;
        const r=rnd(),v=r<.11?1:r<.28?2:0;g[i]=v;g[GW*GH-1-i]=v;
      }
      const d=distancias(g,SPAWN[0][0],SPAWN[0][1],false);
      if(SPAWN.every(([a,b])=>d[b*GW+a]>=0))return g;
    }
    const g=new Array(GW*GH).fill(0);for(let i=0;i<g.length;i++){const x=i%GW,y=i/GW|0;if(!x||!y||x===GW-1||y===GH-1)g[i]=1}return g;
  }
  /* passos até (tx,ty); tijolo conta como caminho quando "quebra" é verdadeiro */
  function distancias(g,tx,ty,quebra=true){
    const d=new Array(GW*GH).fill(-1),q=[ty*GW+tx];d[q[0]]=0;
    for(let h=0;h<q.length;h++){const i=q[h];for(const k of[-1,1,-GW,GW]){const j=i+k;if(j<0||j>=GW*GH||d[j]>=0||g[j]===1||(g[j]===2&&!quebra))continue;d[j]=d[i]+1;q.push(j)}}
    return d;
  }
  const celula=(g,x,y)=>{const a=x/T|0,b=y/T|0;return a<0||b<0||a>=GW||b>=GH?1:g[b*GW+a]};
  const bate=(g,x,y,r)=>{
    for(let b=(y-r)/T|0;b<=((y+r)/T|0);b++)for(let a=(x-r)/T|0;a<=((x+r)/T|0);a++){
      if(!(a<0||b<0||a>=GW||b>=GH)&&!g[b*GW+a])continue;
      const dx=x-clamp(x,a*T,a*T+T),dy=y-clamp(y,b*T,b*T+T);if(dx*dx+dy*dy<r*r)return true}
    return false;
  };
  function visao(g,x0,y0,x1,y1){const l=Math.hypot(x1-x0,y1-y0),n=Math.ceil(l/10);for(let i=1;i<n;i++)if(celula(g,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))return false;return true}

  function mundo(o){
    const rnd=mb32((o.seed^0x51ed)>>>0),g=mapa(o.seed);
    const S={t:0,g,gv:1,tanks:[],bullets:[],mines:[],pows:[],beams:[],booms:[],log:[],lid:0,nextPow:4};
    function entra(info){
      const[a,b]=SPAWN[S.tanks.length%SPAWN.length];
      const k=Object.assign({x:a*T+T/2,y:b*T+T/2,a:0,body:0,mx:0,my:0,fire:false,want:0,mineWant:0,hp:VIDAS,alive:true,cd:0,safe:1.5,shield:false,speed:0,triple:0,laser:0,mines:0,kills:0,think:0},info);
      k.a=k.body=Math.atan2(MH/2-k.y,MW/2-k.x);S.tanks.push(k);return k;
    }
    const boom=(x,y,r)=>S.booms.push({x,y,r,t:.4,id:++S.lid});
    function quebra(x,y){const a=x/T|0,b=y/T|0;if(a<=0||b<=0||a>=GW-1||b>=GH-1||g[b*GW+a]!==2)return false;g[b*GW+a]=0;S.gv++;boom(a*T+T/2,b*T+T/2,18);return true}
    function dano(k,por,ric){
      if(!k.alive||k.safe>0)return;
      if(k.shield){k.shield=false;k.safe=.6;return}
      k.hp--;k.safe=.6;boom(k.x,k.y,22);
      if(k.hp<=0){k.alive=false;boom(k.x,k.y,44);if(por&&por!==k)por.kills++;S.log.push([++S.lid,por?por.u:'',k.u,ric?1:0]);if(S.log.length>8)S.log.shift()}
    }
    function raio(k){
      let x=k.x,y=k.y,dx=Math.cos(k.a),dy=Math.sin(k.a),quiques=0;const pts=[[x,y]],ja=new Set([k]);
      for(let i=0;i<500&&quiques<4;i++){
        const nx=x+dx*6,ny=y+dy*6,c=celula(g,nx,ny);
        if(c===2){quebra(nx,ny);x=nx;y=ny}
        else if(c===1){if(celula(g,nx,y)===1)dx=-dx;else if(celula(g,x,ny)===1)dy=-dy;else{dx=-dx;dy=-dy}quiques++;pts.push([x,y])}
        else{x=nx;y=ny}
        for(const q of S.tanks)if(q.alive&&(!ja.has(q)||(q===k&&quiques>0))&&Math.hypot(q.x-x,q.y-y)<TR+3){if(q===k&&ja.has('eu'))continue;ja.add(q);if(q===k)ja.add('eu');dano(q,k,quiques>0)}
      }
      pts.push([x,y]);S.beams.push({pts,t:.3,id:++S.lid});
    }
    function atira(k){
      if(k.cd>0)return false;
      if(k.laser>0){k.laser--;k.cd=.8;raio(k);return true}
      if(S.bullets.filter(b=>b.o===k).length>=(k.triple>0?9:3))return false;
      k.cd=.45;
      for(const d of k.triple>0?[-.22,0,.22]:[0]){
        const a=k.a+d,b={o:k,x:k.x,y:k.y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,n:0,t:6};
        const bx=k.x+Math.cos(a)*(TR+6),by=k.y+Math.sin(a)*(TR+6);
        if(!celula(g,bx,by)){b.x=bx;b.y=by}
        S.bullets.push(b);
      }
      return true;
    }
    function mina(k){if(k.mines<1||!k.alive)return false;k.mines--;S.mines.push({o:k,x:k.x,y:k.y,arm:1,age:0});return true}
    /* bot: com linha de tiro, mira e gira em volta; sem ela, segue o mapa de passos; desvia do que vem vindo */
    function pensa(k){
      const sk=k.skill;let alvo=null,md=1e9;
      for(const q of S.tanks)if(q!==k&&q.alive){const d=Math.hypot(q.x-k.x,q.y-k.y)*(q.bot?1.35:1);if(d<md){md=d;alvo=q}}
      k.fire=false;if(!alvo){k.mx=k.my=0;return}
      const dist=Math.hypot(alvo.x-k.x,alvo.y-k.y),ve=visao(g,k.x,k.y,alvo.x,alvo.y);
      let dest=alvo;
      if(sk&&S.pows.length){const p=S.pows.reduce((a,b)=>Math.hypot(b.x-k.x,b.y-k.y)<Math.hypot(a.x-k.x,a.y-k.y)?b:a);if(Math.hypot(p.x-k.x,p.y-k.y)<170+sk*40)dest=p}
      if(ve){
        const lead=sk>=2?dist/300:0,ax=alvo.x+(alvo.mx||0)*110*lead,ay=alvo.y+(alvo.my||0)*110*lead;
        k.a=Math.atan2(ay-k.y,ax-k.x)+(rnd()-.5)*[.75,.45,.2,.07][sk];
        k.fire=rnd()<[.28,.45,.7,.9][sk];
      }
      if(ve&&dest===alvo&&dist<260){
        if(rnd()<.2||!k.lado)k.lado=rnd()<.5?-1:1;
        const base=Math.atan2(alvo.y-k.y,alvo.x-k.x)+k.lado*(dist<130?2.2:1.57);k.mx=Math.cos(base);k.my=Math.sin(base);
      }else{
        const d=distancias(g,dest.x/T|0,dest.y/T|0),cx=k.x/T|0,cy=k.y/T|0;let nx=cx,ny=cy,nd=d[cy*GW+cx]<0?1e9:d[cy*GW+cx];
        for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const v=d[(cy+b)*GW+cx+a];if(v>=0&&v<nd){nd=v;nx=cx+a;ny=cy+b}}
        const tx=nx*T+T/2,ty=ny*T+T/2;
        if(g[ny*GW+nx]===2){k.a=Math.atan2(ty-k.y,tx-k.x);k.fire=true;k.mx=k.my=0}
        else{
          /* centraliza no corredor antes de virar, senão a quina segura o tanque */
          const ox=cx*T+T/2-k.x,oy=cy*T+T/2-k.y;let vx=tx-k.x,vy=ty-k.y;
          if(nx!==cx&&Math.abs(oy)>6){vx=0;vy=oy}else if(ny!==cy&&Math.abs(ox)>6){vx=ox;vy=0}
          const l=Math.hypot(vx,vy)||1;k.mx=vx/l;k.my=vy/l;if(!ve)k.a=Math.atan2(vy,vx);
        }
      }
      if(rnd()<[.1,.35,.65,.9][sk])for(const b of S.bullets){
        if(b.o===k&&!b.n)continue;const dx=k.x-b.x,dy=k.y-b.y,l=Math.hypot(dx,dy);if(l>130)continue;
        const sp=Math.hypot(b.vx,b.vy);if((dx*b.vx+dy*b.vy)/(l*sp||1)<.9)continue;
        const s=dx*b.vy-dy*b.vx>0?-1:1;k.mx=s*b.vy/sp;k.my=-s*b.vx/sp;break;
      }
      if(k.mines&&dist<150&&rnd()<.15)mina(k);
    }
    function step(dt){
      S.t+=dt;
      for(const k of S.tanks){
        if(!k.alive)continue;
        k.cd=Math.max(0,k.cd-dt);k.safe=Math.max(0,k.safe-dt);k.speed=Math.max(0,k.speed-dt);k.triple=Math.max(0,k.triple-dt);
        if(k.bot){k.think-=dt;if(k.think<=0){k.think=.34-k.skill*.07;pensa(k)}}
        let mx=k.mx,my=k.my;const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
        const sp=(k.speed>0?185:120)*(k.bot?[.65,.8,.92,1][k.skill]:1);
        if(l>.05){
          k.body=Math.atan2(my,mx);
          const nx=k.x+mx*sp*dt;if(!bate(g,nx,k.y,TR))k.x=nx;
          const ny=k.y+my*sp*dt;if(!bate(g,k.x,ny,TR))k.y=ny;
        }
        for(const q of S.tanks){if(q===k||!q.alive)continue;const dx=k.x-q.x,dy=k.y-q.y,d=Math.hypot(dx,dy);if(d>0&&d<TR*2){const p=(TR*2-d)/2,nx=k.x+dx/d*p,ny=k.y+dy/d*p;if(!bate(g,nx,ny,TR)){k.x=nx;k.y=ny}}}
        if(k.fire||k.want>0){if(atira(k))k.want=0}
        while(k.mineWant>0){k.mineWant--;mina(k)}
        for(let i=S.pows.length-1;i>=0;i--){const p=S.pows[i];if(Math.hypot(p.x-k.x,p.y-k.y)>TR+12)continue;
          if(p.k==='laser')k.laser=3;else if(p.k==='triple')k.triple=10;else if(p.k==='mine')k.mines=Math.min(4,k.mines+2);else if(p.k==='shield')k.shield=true;else k.speed=8;
          S.pows.splice(i,1)}
      }
      for(const b of S.bullets){
        b.t-=dt;
        for(let s=0;s<3&&b.t>0;s++){
          const h=dt/3,nx=b.x+b.vx*h,ny=b.y+b.vy*h,cx=celula(g,nx,b.y),cy=celula(g,b.x,ny),cd=celula(g,nx,ny);
          if(cx||cy||cd){
            if(cx===2||cy===2||(!cx&&!cy&&cd===2)){quebra(cx===2?nx:b.x,cx===2?b.y:ny)||quebra(nx,ny);b.t=0;break}
            if(b.n>=2){b.t=0;break}
            b.n++;if(cx)b.vx=-b.vx;if(cy)b.vy=-b.vy;if(!cx&&!cy){b.vx=-b.vx;b.vy=-b.vy}
          }else{b.x=nx;b.y=ny}
          for(const k of S.tanks){if(!k.alive||(k===b.o&&!b.n))continue;if(Math.hypot(k.x-b.x,k.y-b.y)<TR+3){dano(k,b.o,b.n>0);b.t=0;break}}
        }
      }
      for(let i=0;i<S.bullets.length;i++)for(let j=i+1;j<S.bullets.length;j++){const a=S.bullets[i],b=S.bullets[j];if(a.t>0&&b.t>0&&a.o!==b.o&&Math.hypot(a.x-b.x,a.y-b.y)<9){a.t=b.t=0;boom(a.x,a.y,10)}}
      S.bullets=S.bullets.filter(b=>b.t>0);
      for(const m of S.mines){
        m.age+=dt;m.arm=Math.max(0,m.arm-dt);if(m.arm)continue;
        if(S.tanks.some(k=>k.alive&&(k!==m.o||m.age>3)&&Math.hypot(k.x-m.x,k.y-m.y)<26)){
          m.fim=true;boom(m.x,m.y,56);
          for(const k of S.tanks)if(Math.hypot(k.x-m.x,k.y-m.y)<58)dano(k,m.o,false);
          for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)quebra(m.x+a*T,m.y+b*T);
        }
      }
      S.mines=S.mines.filter(m=>!m.fim&&m.age<40);
      S.nextPow-=dt;
      if(S.nextPow<=0){S.nextPow=6;if(S.pows.length<4){for(let i=0;i<30;i++){const a=1+(rnd()*(GW-2)|0),b=1+(rnd()*(GH-2)|0),x=a*T+T/2,y=b*T+T/2;if(g[b*GW+a]||S.pows.some(p=>p.x===x&&p.y===y)||S.tanks.some(k=>k.alive&&Math.hypot(k.x-x,k.y-y)<90))continue;S.pows.push({x,y,k:TIPOS[rnd()*TIPOS.length|0]});break}}}
      for(const l of[S.beams,S.booms]){for(const q of l)q.t-=dt;}
      S.beams=S.beams.filter(q=>q.t>0);S.booms=S.booms.filter(q=>q.t>0);
    }
    return{S,step,entra,atira,mina,dano,quebra};
  }

  function tank(C){
    const host=!C.net||C.host,li=J.GI(C.net?C.gd:C.diff||C.gd);
    const M=mundo({seed:C.seed}),S=M.S;
    let V={left:DUR},fim=false,acabou=0,logSeen=0,hpAntes=VIDAS,aim=0,shots=0,minas=0,mouse=null,mdown=false,stickM=null,stickA=null,usouMouse=false,got=false;
    const held=new Set(),kills=new Set();
    if(host){
      C.players.forEach((p,i)=>M.entra({u:p.u,n:p.n,c:C.net?mgCol(p.c):COLS[0],bot:false,skill:0}));
      const bots=!C.net?3:(C.room.bots!==false?Math.max(0,4-C.players.length):0);
      for(let i=0;i<bots;i++)M.entra({u:'~b'+i,n:BOTN[i],c:COLS[(S.tanks.length)%COLS.length],bot:true,skill:li});
    }
    const mine=()=>S.tanks.find(k=>k.u===C.me);
    function eixo(a,b,c,d){return(held.has(a)||held.has(b)?1:0)-(held.has(c)||held.has(d)?1:0)}
    function input(){
      const m=mine();
      let mx=eixo('KeyD','ArrowRight','KeyA','ArrowLeft'),my=eixo('KeyS','ArrowDown','KeyW','ArrowUp'),fire=held.has('Space')||mdown;
      if(stickM){const dx=stickM.x-stickM.x0,dy=stickM.y-stickM.y0,l=Math.hypot(dx,dy);if(l>10){const k=Math.min(1,l/60)/l;mx=dx*k;my=dy*k}}
      const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
      if(stickA){const dx=stickA.x-stickA.x0,dy=stickA.y-stickA.y0;if(Math.hypot(dx,dy)>16){aim=Math.atan2(dy,dx);fire=true}}
      else if(usouMouse&&mouse&&m)aim=Math.atan2(mouse[1]-m.y,mouse[0]-m.x);
      else if(l>.2)aim=Math.atan2(my,mx);
      const r=v=>Math.round(v*100)/100;
      return{x:r(mx),y:r(my),a:r(aim),f:fire?1:0,s:shots,m:minas};
    }
    const cont={};
    function aplica(u,i){
      const k=S.tanks.find(q=>q.u===u);if(!k||k.bot)return;
      k.mx=clamp(num(i.x),-1,1);k.my=clamp(num(i.y),-1,1);if(Number.isFinite(i.a))k.a=i.a;k.fire=!!i.f;
      const c=cont[u]||(cont[u]={s:0,m:0});
      if(num(i.s)>c.s){c.s=num(i.s);k.want=1}
      if(num(i.m)>c.m){k.mineWant=Math.min(2,num(i.m)-c.m);c.m=num(i.m)}
    }
    const r0=Math.round;
    function snap(full){
      const o={l:Math.ceil(V.left),
        tk:S.tanks.map(k=>[k.u,r0(k.x),r0(k.y),r0(k.a*100)/100,r0(k.body*100)/100,k.hp,(k.alive?1:0)+(k.shield?2:0)+(k.speed>0?4:0)+(k.triple>0?8:0)+(k.safe>0?16:0),k.laser,k.mines,k.kills]),
        b:S.bullets.map(b=>[r0(b.x),r0(b.y),r0(b.vx),r0(b.vy)]),m:S.mines.map(m=>[r0(m.x),r0(m.y),m.arm?0:1]),p:S.pows.map(p=>[p.x,p.y,p.k]),
        be:S.beams.map(q=>[q.id,q.pts.map(p=>[r0(p[0]),r0(p[1])])]),bo:S.booms.map(q=>[q.id,r0(q.x),r0(q.y),q.r]),lg:S.log,gv:S.gv};
      if(full||S.gv!==snap.gv){snap.gv=S.gv;o.g=S.g.join('')}
      if(full)o.nm=S.tanks.map(k=>[k.u,k.n,k.c]);
      return o;
    }
    const known=new Map(),alvoPos=new Map();
    function load(o){
      if(!Array.isArray(o.tk))return;got=true;
      if(o.nm)o.nm.forEach(([u,n,c])=>known.set(u,[String(n).slice(0,32),String(c).slice(0,9)]));
      if(typeof o.g==='string'&&o.g.length===GW*GH)for(let i=0;i<o.g.length;i++)S.g[i]=+o.g[i];
      V.left=num(o.l);
      const old=new Map(S.tanks.map(k=>[k.u,k]));
      S.tanks=o.tk.map(q=>{const nm=known.get(q[0])||['…','#ccc'],p=old.get(q[0]),f=q[6];
        alvoPos.set(q[0],[q[1],q[2]]);
        const longe=!p||Math.hypot(p.x-q[1],p.y-q[2])>70;
        return{u:q[0],n:nm[0],c:nm[1],x:longe?q[1]:p.x,y:longe?q[2]:p.y,a:q[3],body:q[4],hp:q[5],alive:!!(f&1),shield:!!(f&2),speed:f&4?1:0,triple:f&8?1:0,safe:f&16?1:0,laser:q[7],mines:q[8],kills:q[9]}});
      S.bullets=(o.b||[]).map(b=>({x:b[0],y:b[1],vx:b[2],vy:b[3]}));
      S.mines=(o.m||[]).map(m=>({x:m[0],y:m[1],arm:m[2]?0:1}));
      S.pows=(o.p||[]).filter(p=>POW[p[2]]).map(p=>({x:p[0],y:p[1],k:p[2]}));
      S.beams=(o.be||[]).map(q=>({id:q[0],pts:q[1],t:.15}));
      S.booms=(o.bo||[]).map(q=>S.booms.find(b=>b.id===q[0])||{id:q[0],x:q[1],y:q[2],r:q[3],t:.4});
      S.log=o.lg||[];
    }
    function resultado(){
      if(fim)return;fim=true;
      const rows=S.tanks.map(k=>({u:k.bot?'~'+k.u:k.u,n:k.n,c:(C.players.find(p=>p.u===k.u)||{c:-1}).c,s:k.kills,st:(k.alive?'❤'.repeat(k.hp):'destruído')+' · '+k.kills+' abate(s)',w:false,k}));
      rows.sort((a,b)=>(b.k.alive-a.k.alive)||(b.k.hp-a.k.hp)||(b.s-a.s));
      const a=rows[0],b=rows[1],empate=b&&a.k.alive===b.k.alive&&a.k.hp===b.k.hp&&a.s===b.s;
      if(!empate&&a.k.alive)a.w=true;
      if(!C.net){const m=rows.find(r=>r.u===C.me);C.say(m.w?'Boom. Do tipo bom.':'Fogo amigo não conta quando ninguém é amigo.',false)}
      C.finish({title:a.w?'💥 '+a.n+' domina a arena':'💥 Empate na fumaça',rows:rows.map(({u,n,c,s,st,w})=>({u,n,c,s,st,w})),j8:'tank_boom'});
    }
    function hostStep(dt){
      if(fim)return;
      aplica(C.me,input());
      M.step(dt);
      V.left=Math.max(0,DUR-(J.NOW()-C.t0)/1000);
      const vivos=S.tanks.filter(k=>k.alive),hum=vivos.filter(k=>!k.bot);
      if(V.left<=0)return resultado();
      if(!hum.length||(S.tanks.length>1&&vivos.length<=1)){acabou+=dt;if(acabou>1.6)resultado()}
    }
    const net=J.aoVivo(C,{pre:'tk8',game:'tank_boom',hz:14,step:hostStep,snap,load,input,setInput:aplica});

    let boomSeen=0;
    function acompanha(){
      const m=mine();if(!m)return;
      if(m.hp<hpAntes){fx5('fumble');C.fx?.shake?.(8)}hpAntes=m.hp;
      for(const[id,por,vit,ric]of S.log){
        if(id<=logSeen)continue;logSeen=id;
        if(por===C.me&&vit!==C.me){kills.add(vit);fx5('activate');J.ganha(C,'tank','tk_estouro');if(ric)J.ganha(C,'tank','tk_tabela')}
        if(por===C.me&&vit===C.me)J.ganha(C,'tank','tk_bumerangue');
      }
      for(const b of S.booms)if(b.id>boomSeen){boomSeen=b.id;if(b.r>30)fx5('click')}
    }

    function stick(t,px,py,e){
      const id=e.pointerId;
      if(t==='down'){const lado=px<MG.W/2;if(lado&&!stickM)stickM={id,x0:px,y0:py,x:px,y:py};else if(!lado&&!stickA)stickA={id,x0:px,y0:py,x:px,y:py,max:0};return}
      for(const s of[stickM,stickA])if(s&&s.id===id){
        if(t!=='up'){s.x=px;s.y=py;s.max=Math.max(s.max||0,Math.hypot(px-s.x0,py-s.y0))}
        else if(s===stickM)stickM=null;else{if(s.max<16)shots++;stickA=null}
      }
    }

    const inst={
      j8:'tank_boom',gid:C.t0,st:()=>S,sim:M,run(n){for(let i=0;i<n&&!MG.over;i++)hostStep(1/60)},
      key(code,down){
        if(down){held.add(code);if(code==='Space'){shots++;usouMouse=usouMouse&&!!mouse}if(code==='KeyE')minas++}
        else held.delete(code);
      },
      ptr(t,px,py,e){
        if(e&&e.pointerType==='touch'){usouMouse=false;mouse=null;stick(t,px,py,e);return}
        mouse=[px,py];usouMouse=true;if(t==='down'){mdown=true;shots++}if(t==='up')mdown=false;
      },
      step(dt){
        /* em pé, sobra uma faixa embaixo da arena para os dois polegares */
        J.aspect((w,h)=>w/h<.95?[MW,Math.round(clamp(MW*h/w,MH+280,MH+760)/20)*20]:[MW,MH]);
        alive?.beat();
        net.tick(dt);
        if(!host){
          for(const k of S.tanks){const p=alvoPos.get(k.u);if(p){const f=Math.min(1,dt*14);k.x+=(p[0]-k.x)*f;k.y+=(p[1]-k.y)*f}}
          for(const b of S.bullets){const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;if(!celula(S.g,nx,ny)){b.x=nx;b.y=ny}}
          for(const b of S.booms)b.t=Math.max(0,b.t-dt);
        }
        acompanha();
        const m=mine(),t=Math.ceil(V.left);
        C.hud('💣 '+(m&&m.alive?'<b>'+'❤'.repeat(m.hp)+'</b>':'assistindo')+(m&&m.laser?' · 🔺<b>'+m.laser+'</b>':'')+(m&&m.mines?' · 💣<b>'+m.mines+'</b>':'')+(m&&m.shield?' · 🛡️':'')+' · abates <b>'+(m?m.kills:0)+'</b> · ⏱ <b>'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'</b>');
      },
      draw(x){
        const W=MG.W,H=MG.H,now=performance.now()/1000;
        x.fillStyle='#14131c';x.fillRect(0,0,W,H);
        x.fillStyle='#2b2a38';x.fillRect(0,0,MW,MH);
        for(let b=0;b<GH;b++)for(let a=0;a<GW;a++){
          const v=S.g[b*GW+a],px=a*T,py=b*T;
          if(!v){if((a+b)%2){x.fillStyle='rgba(255,255,255,.025)';x.fillRect(px,py,T,T)}continue}
          if(v===1){J.rr(x,px+1,py+1,T-2,T-2,5,'#6d7186','#9aa0b8',2);J.rr(x,px+10,py+10,T-20,T-20,3,'#565a6d')}
          else{J.rr(x,px+1,py+1,T-2,T-2,3,'#a4523a');x.strokeStyle='#5e2b1f';x.lineWidth=2;x.beginPath();x.moveTo(px,py+14);x.lineTo(px+T,py+14);x.moveTo(px,py+27);x.lineTo(px+T,py+27);x.moveTo(px+20,py);x.lineTo(px+20,py+14);x.moveTo(px+10,py+14);x.lineTo(px+10,py+27);x.moveTo(px+30,py+14);x.lineTo(px+30,py+27);x.moveTo(px+20,py+27);x.lineTo(px+20,py+T);x.stroke()}
        }
        for(const p of S.pows){const d=POW[p.k];J.disc(x,p.x,p.y,14+Math.sin(now*5+p.x)*1.5,'rgba(10,8,20,.8)',d[1],3);J.txt(x,d[0],p.x,p.y+1,16)}
        for(const m of S.mines){J.disc(x,m.x,m.y,9,'#1a1020','#c9a6ff',2);J.disc(x,m.x,m.y,3,m.arm?'#777':(now*3%1<.5?'#ff5d73':'#6a2030'))}
        for(const k of S.tanks){
          if(!k.alive){x.globalAlpha=.4;J.rr(x,k.x-13,k.y-13,26,26,6,'#111');x.globalAlpha=1;continue}
          x.save();x.translate(k.x,k.y);if(k.safe>0&&now*10%1<.5)x.globalAlpha=.5;
          x.save();x.rotate(k.body);J.rr(x,-15,-15,30,8,3,'#17151f');J.rr(x,-15,7,30,8,3,'#17151f');J.rr(x,-13,-11,26,22,5,k.c,'#17151f',2);x.restore();
          x.save();x.rotate(k.a);J.rr(x,2,-3.5,19,7,2,k.laser?'#ff5d73':'#e9e6f2','#17151f',1.5);x.restore();
          J.disc(x,0,0,7.5,k.c,'#17151f',2);x.restore();
          if(k.shield)J.disc(x,k.x,k.y,TR+7,'rgba(127,214,255,.13)','#7fd6ff',2);
          J.txt(x,(k.u===C.me?'★ ':'')+k.n,k.x,k.y-31,11,'#fff');
          for(let i=0;i<VIDAS;i++)J.rr(x,k.x-14+i*10,k.y-23,8,4,1,i<k.hp?'#7dffa8':'#3a3748');
        }
        for(const b of S.bullets){J.disc(x,b.x,b.y,8,'rgba(255,211,107,.25)');J.disc(x,b.x,b.y,4,'#ffe9a8','#7a4a10',1)}
        x.lineJoin='round';
        for(const q of S.beams){x.beginPath();q.pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.strokeStyle='rgba(255,93,115,.4)';x.lineWidth=10;x.stroke();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke()}
        for(const b of S.booms){const f=1-b.t/.4;x.globalAlpha=Math.max(0,1-f);J.disc(x,b.x,b.y,b.r*(.4+f),'#ff9a3c');J.disc(x,b.x,b.y,b.r*(.2+f*.6),'#ffe9a8');x.globalAlpha=1}
        if(!host&&!got)J.txt(x,'Esperando o anfitrião…',MW/2,MH/2,22);
        if(H>MH){
          J.txt(x,'◀ arraste aqui para andar',W*.25,H-26,22,'rgba(255,255,255,.5)');
          J.txt(x,'mire e atire aqui ▶',W*.75,H-26,22,'rgba(255,255,255,.5)');
          x.fillStyle='rgba(255,255,255,.12)';x.fillRect(W/2-1,MH+16,2,H-MH-60);
        }
        for(const[s,col]of[[stickM,'rgba(127,214,255,.8)'],[stickA,'rgba(255,123,143,.85)']]){
          if(!s)continue;const dx=s.x-s.x0,dy=s.y-s.y0,l=Math.hypot(dx,dy)||1,k=Math.min(l,60)/l;
          J.disc(x,s.x0,s.y0,66,'rgba(255,255,255,.08)','rgba(255,255,255,.35)',2);J.disc(x,s.x0+dx*k,s.y0+dy*k,28,col);
        }
      },
      msg(p){net.msg(p)},
      left(u){const k=S.tanks.find(q=>q.u===u);if(k&&host){k.alive=false;k.hp=0}},
      reward(res){const m=res.rows.find(q=>q.u===C.me);if(m?.w)J.ganha(C,'tank','tk_campeao');return J.premio(C,res,26)},
      end(){net.stop();alive?.stop();held.clear();stickM=stickA=null;mdown=false}
    };
    const alive=C.net&&host?J.keepAlive(inst,dt=>net.sim(dt)):null;
    return inst;
  }

  J.conquistas('tank',[
    ['tk_estouro','💥','Primeiro Estouro','Destrua um tanque em Tank! Tank! Boom! Boom!'],
    ['tk_tabela','🎱','De Tabela','Destrua um tanque com um tiro que ricocheteou.'],
    ['tk_bumerangue','🪃','Bumerangue','Seja destruído pelo próprio disparo.',1],
    ['tk_campeao','🏆','Blindagem de Ouro','Vença uma batalha de tanques.']
  ]);
  J.jogo('tank_boom',{name:'Tank! Tank! Boom! Boom!',short:'Tanques',ico:'💣',make:tank,modes:['solo','mesa'],max:6,unit:'abates',W:MW,H:MH,pad:'tk63',
    solo:'🎯 Contra bots',mesaLabel:'👥 Mesa até 6',
    desc:'Arena de tanques com tiros que ricocheteiam, tijolos que quebram e poderes no chão. Solo contra bots ou sala por convite.',
    rule:'3 vidas. Cada tiro quica até 2 vezes — inclusive de volta em você. Vence o último tanque, ou o mais inteiro em 3 minutos.',
    keys:'WASD ou setas andam · mouse mira · clique ou Espaço atira · E planta mina',touch:'Polegar esquerdo anda · direito mira e atira · 💣 planta mina'});
  J.logic.tank={mundo,mapa,distancias,SPAWN,GW,GH,T};
})();
