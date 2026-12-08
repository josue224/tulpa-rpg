/* ===================================================================
   TULPA · ARCADE · 🐍 SERPENTE ASTRAL
   Arena circular: coma orbes para crescer, gaste massa no Boost e faça
   as outras baterem a cabeça no seu corpo. Solo contra bots ou sala por
   convite (até 6, com bots opcionais). O anfitrião simula tudo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.slither)return;
  const J=T3.j8,{clamp,TAU,num}=J;
  const R=1500,STEP=6,ORBS=520,SOLO_S=240,MESA_S=180,START=24;
  const COLS=['#8ff0ff','#ff8fb1','#a6ff8f','#ffd36b','#c9a6ff','#ff9a5c','#7fb2ff','#f4f1e8'];
  const BOTN=['Perseus','Nhoque','Fio do Véu','Sibila','Cipó','Víbora Gentil','Macarrão','Ouroboros','Lombriga Real'];
  const radius=m=>9+Math.min(15,Math.sqrt(m)/2.6);
  const npts=m=>Math.round((70+Math.min(2600,m*2.1))/STEP);
  const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

  function mundo(o){
    const rnd=mb32(o.seed>>>0),S={t:0,snakes:[],orbs:new Map(),oid:0,add:[],del:[],ev:[]};
    const ponto=(k=.92)=>{const a=rnd()*TAU,d=Math.sqrt(rnd())*R*k;return[Math.cos(a)*d,Math.sin(a)*d]};
    function orb(x,y,v,c){const id=++S.oid,q=[id,Math.round(x),Math.round(y),v,c];S.orbs.set(id,q);S.add.push(q);return q}
    function tira(id){if(S.orbs.delete(id))S.del.push(id)}
    function nasce(s){
      let best=null,bd=-1;
      for(let i=0;i<14;i++){const p=ponto(.75);let d=1e9;for(const q of S.snakes)if(q!==s&&q.alive)for(let j=0;j<q.tr.length;j+=6)d=Math.min(d,Math.hypot(q.tr[j][0]-p[0],q.tr[j][1]-p[1]));if(d>bd){bd=d;best=p}}
      s.x=best[0];s.y=best[1];s.a=s.ta=Math.atan2(-s.y,-s.x);s.mass=START;s.alive=true;s.boost=false;s.safe=2;s.drop=0;s.think=0;
      s.tr=[];for(let i=0;i<npts(START);i++)s.tr.push([s.x-Math.cos(s.a)*i*STEP,s.y-Math.sin(s.a)*i*STEP]);
    }
    function entra(info){const s=Object.assign({peak:START,kills:0,deaths:0,wait:0},info);S.snakes.push(s);nasce(s);return s}
    function morre(s,por){
      if(!s.alive)return;s.alive=false;s.deaths++;s.wait=2.5;
      const n=Math.max(5,Math.floor(s.tr.length/3)),v=Math.max(1,Math.round(s.mass*.75/n));
      for(let i=0;i<s.tr.length;i+=3)orb(s.tr[i][0]+(rnd()-.5)*18,s.tr[i][1]+(rnd()-.5)*18,v,s.c);
      if(por&&por!==s)por.kills++;
      S.ev.push({k:'dead',u:s.u,by:por?por.u:''});
    }
    function perigo(s,px,py,folga){
      if(Math.hypot(px,py)>R-folga)return true;
      for(const q of S.snakes){if(q===s||!q.alive)continue;const rr=radius(q.mass)+folga;if(Math.abs(q.x-px)>1500||Math.abs(q.y-py)>1500)continue;
        for(let j=0;j<q.tr.length;j+=3){const dx=q.tr[j][0]-px,dy=q.tr[j][1]-py;if(dx*dx+dy*dy<rr*rr)return true}}
      return false;
    }
    /* bot: olha à frente em vários rumos, foge do corpo alheio, busca orbes e, nos níveis altos, fecha o caminho */
    function pensa(s){
      const sk=s.skill,look=60+sk*28;
      let alvo=null,av=0;
      for(const q of S.orbs.values()){const dx=q[1]-s.x,dy=q[2]-s.y,d2=dx*dx+dy*dy;if(d2>360000)continue;const v=q[3]/(70+Math.sqrt(d2));if(v>av){av=v;alvo=q}}
      let want=alvo?Math.atan2(alvo[2]-s.y,alvo[1]-s.x):s.a+(rnd()-.5);
      s.boost=false;
      if(sk>=2){
        for(const q of S.snakes){if(q===s||!q.alive||q.bot)continue;const d=Math.hypot(q.x-s.x,q.y-s.y);
          if(d<230&&s.mass>45){const f=d*.9+40;want=Math.atan2(q.y+Math.sin(q.a)*f-s.y,q.x+Math.cos(q.a)*f-s.x);s.boost=sk>=3||d<150}}
      }
      if(Math.hypot(s.x,s.y)>R-170)want=Math.atan2(-s.y,-s.x);
      const opts=[0,.45,-.45,.95,-.95,1.6,-1.6,2.5,-2.5];
      let best=null,bs=-1e9;
      for(const k of opts){
        const a=k===0?want:s.a+k;let sc=-Math.abs(angDiff(a,want))*1.2;
        const far=[look*.45,look,look*1.7];
        for(let i=0;i<(sk?3:2);i++)if(perigo(s,s.x+Math.cos(a)*far[i],s.y+Math.sin(a)*far[i],radius(s.mass)+7)){sc-=[40,18,7][i];break}
        if(sc>bs){bs=sc;best=a}
      }
      s.ta=best;
      if(bs<-5)s.boost=false;
    }
    function step(dt){
      S.t+=dt;
      for(const s of S.snakes){
        if(!s.alive){if(s.bot){s.wait-=dt;if(s.wait<=0)nasce(s)}continue}
        s.safe=Math.max(0,s.safe-dt);
        if(s.bot){s.think-=dt;if(s.think<=0){s.think=.16-s.skill*.025;pensa(s)}}
        const turn=4.2/(1+s.mass/700)*dt;
        s.a+=clamp(angDiff(s.ta,s.a),-turn,turn);
        const boost=s.boost&&s.mass>START*.75;
        const sp=boost?290:152;
        s.x+=Math.cos(s.a)*sp*dt;s.y+=Math.sin(s.a)*sp*dt;
        if(boost){s.mass-=8*dt;s.drop+=dt;if(s.drop>.2){s.drop=0;const t=s.tr[s.tr.length-1];orb(t[0],t[1],1,s.c)}}
        /* o corpo anda atrás da cabeça em pontos igualmente espaçados */
        let h=s.tr[0];
        while(Math.hypot(s.x-h[0],s.y-h[1])>=STEP){const a=Math.atan2(s.y-h[1],s.x-h[0]);h=[h[0]+Math.cos(a)*STEP,h[1]+Math.sin(a)*STEP];s.tr.unshift(h)}
        const n=npts(s.mass);while(s.tr.length>n)s.tr.pop();
        const rr=radius(s.mass)+15;
        for(const q of S.orbs.values()){
          const dx=q[1]-s.x,dy=q[2]-s.y;if(dx>rr+30||dx<-rr-30||dy>rr+30||dy<-rr-30)continue;
          if(dx*dx+dy*dy<rr*rr){s.mass+=q[3];tira(q[0]);S.ev.push({k:'eat',u:s.u})}
        }
        if(s.mass>s.peak)s.peak=s.mass;
      }
      for(const s of S.snakes){
        if(!s.alive||s.safe>0)continue;
        if(Math.hypot(s.x,s.y)>R){morre(s,null);continue}
        const me=radius(s.mass)*.55;
        for(const q of S.snakes){
          if(q===s||!q.alive||q.safe>0)continue;
          const lim=me+radius(q.mass)*.85;let hit=false;
          for(let j=0;j<q.tr.length;j+=2){const dx=q.tr[j][0]-s.x,dy=q.tr[j][1]-s.y;if(dx*dx+dy*dy<lim*lim){hit=true;break}}
          if(hit){morre(s,q);break}
        }
      }
      let tries=0;while(S.orbs.size<ORBS&&tries++<6){const p=ponto(.97);orb(p[0],p[1],rnd()<.08?4:1+(rnd()<.3?1:0),COLS[rnd()*COLS.length|0])}
    }
    for(let i=0;i<ORBS;i++){const p=ponto(.97);orb(p[0],p[1],rnd()<.08?4:1,COLS[rnd()*COLS.length|0])}
    return{S,step,entra,morre,nasce,orb};
  }

  function slither(C){
    const host=!C.net||C.host,li=J.GI(C.net?C.gd:C.diff||C.gd),dur=C.net?MESA_S:SOLO_S;
    const M=mundo({seed:C.seed}),S=M.S,inp=J.direcao();
    let V={snakes:[],left:dur},fim=false,cam=null,eats=0,lastEat=0,myPeak=START,seenKills=0,aim=0,wasAlive=true,soloOut=0;
    if(host){
      C.players.forEach((p,i)=>M.entra({u:p.u,n:p.n,c:mgCol(p.c),bot:false,skill:0}));
      const bots=!C.net?[6,8,9,10][li]:(C.room.bots!==false?Math.max(0,8-C.players.length):0);
      for(let i=0;i<bots;i++){const b=M.entra({u:'~b'+i,n:BOTN[i%BOTN.length],c:COLS[(i+3)%COLS.length],bot:true,skill:li});b.mass=START+((i*37)%90);b.peak=b.mass}
    }else S.snakes=[];
    const mine=()=>S.snakes.find(s=>s.u===C.me);

    function input(){
      const m=mine(),v=inp.vec(MG.W/2,MG.H/2);
      if(v&&v[2]>0)aim=Math.atan2(v[1],v[0]);else if(!v&&m)aim=m.ta??m.a;
      return{a:Math.round(aim*1000)/1000,b:inp.held.has('Space')||inp.clique?1:0};
    }
    function aplicaInput(u,i){const s=S.snakes.find(q=>q.u===u);if(!s||s.bot)return;if(Number.isFinite(i.a))s.ta=i.a;s.boost=!!i.b}
    const nomes=()=>S.snakes.map(s=>[s.u,s.n,s.c]);
    function snap(full){
      const o={l:Math.ceil(V.left),sn:S.snakes.map(s=>{const pts=[];if(s.alive){const k=Math.max(3,Math.ceil(s.tr.length/70));for(let j=0;j<s.tr.length;j+=k)pts.push(Math.round(s.tr[j][0]),Math.round(s.tr[j][1]))}
        return[s.u,Math.round(s.x),Math.round(s.y),Math.round(s.a*100)/100,Math.round(s.mass),(s.alive?1:0)+(s.boost?2:0),s.kills,Math.round(s.peak),pts]})};
      if(full){o.nm=nomes();o.o=[...S.orbs.values()]}else{o.a=S.add.slice(-160);o.d=S.del.slice(-200)}
      S.add=[];S.del=[];
      return o;
    }
    const known=new Map();
    function load(o){
      if(!Array.isArray(o.sn))return;
      if(o.nm)o.nm.forEach(([u,n,c])=>known.set(u,[String(n).slice(0,32),String(c).slice(0,9)]));
      V.left=num(o.l);
      S.snakes=o.sn.map(q=>{const k=known.get(q[0])||['…','#ccc'],pts=q[8]||[],tr=[];for(let j=0;j<pts.length;j+=2)tr.push([pts[j],pts[j+1]]);
        return{u:q[0],n:k[0],c:k[1],x:q[1],y:q[2],a:q[3],mass:q[4],alive:!!(q[5]&1),boost:!!(q[5]&2),kills:q[6],peak:q[7],tr,safe:0}});
      if(o.o){S.orbs=new Map(o.o.map(q=>[q[0],q]))}else{(o.a||[]).forEach(q=>S.orbs.set(q[0],q));(o.d||[]).forEach(id=>S.orbs.delete(id))}
    }

    function resultado(){
      if(fim)return;fim=true;
      const humanos=S.snakes.filter(s=>!s.bot);
      const rows=S.snakes.map(s=>({u:s.bot?'~'+s.u:s.u,n:s.n,c:(C.players.find(p=>p.u===s.u)||{c:-1}).c,s:Math.round(s.peak),st:(s.alive?'viva':'caiu')+' · pico '+Math.round(s.peak)+' · '+s.kills+' abate(s)',w:false,alive:s.alive,bot:s.bot}));
      rows.sort((a,b)=>(b.alive-a.alive)||(b.s-a.s));
      let title;
      if(C.net){
        const w=rows.find(r=>!r.bot)||rows[0];w.w=true;title='🐍 Vitória de '+w.n;
      }else{
        const m=rows.find(r=>r.u===C.me),first=[...rows].sort((a,b)=>b.s-a.s)[0]===m;
        m.w=(m.alive&&first)||m.s>=600;
        title=m.alive?(m.w?'Você reinou na arena!':'Tempo esgotado'):'Sua serpente se desfez · pico '+m.s;
      }
      const top=rows.slice(0,7);const m=rows.find(r=>r.u===C.me);if(m&&!top.includes(m))top.push(m);
      C.finish({title,rows:top.map(({u,n,c,s,st,w})=>({u,n,c,s,st,w})),j8:'slither',k:humanos.map(s=>[s.u,Math.round(s.peak),s.kills])});
    }

    function hostStep(dt){
      if(fim)return;
      aplicaInput(C.me,input());
      M.step(dt);
      V.left=Math.max(0,dur-(J.NOW()-C.t0)/1000);
      const hum=S.snakes.filter(s=>!s.bot),vivos=hum.filter(s=>s.alive).length;
      if(V.left<=0)return resultado();
      if(!vivos||(C.net&&hum.length>1&&vivos<=1)){soloOut+=dt;if(soloOut>2)resultado()}
      if(S.add.length>600){S.add.splice(0,S.add.length-600)}if(S.del.length>600)S.del.splice(0,S.del.length-600);
    }
    const net=J.aoVivo(C,{pre:'sl8',game:'slither',hz:10,step:hostStep,snap,load,input,setInput:aplicaInput});

    function acompanha(){
      const m=mine();if(!m)return;
      if(m.alive){
        myPeak=Math.max(myPeak,m.peak);
        if(myPeak>=300)J.ganha(C,'slither','sl_cresce');
        if(myPeak>=1000)J.ganha(C,'slither','sl_gigante');
      }
      if(m.kills>seenKills){seenKills=m.kills;fx5('activate');if(seenKills>=3)J.ganha(C,'slither','sl_caca')}
      if(wasAlive&&!m.alive)fx5('fumble');
      wasAlive=m.alive;
      if(m.mass>lastEat+3){lastEat=m.mass;if(++eats%3===0)fx5('click')}else if(m.mass<lastEat)lastEat=m.mass;
    }

    const inst={
      j8:'slither',gid:C.t0,st:()=>S,sim:M,run(n){for(let i=0;i<n&&!MG.over;i++)hostStep(1/60)},
      key(code,down){inp.key(code,down)},
      ptr(t,px,py,e){inp.ptr(t,px,py,e)},
      step(dt){
        J.arena(560);alive?.beat();
        net.tick(dt);
        if(!host){
          for(const s of S.snakes)if(s.alive){const sp=(s.boost?290:152)*dt;s.x+=Math.cos(s.a)*sp;s.y+=Math.sin(s.a)*sp;if(s.tr.length){s.tr[0]=[s.x,s.y]}}
        }
        acompanha();
        const m=mine(),t=Math.ceil(V.left);
        C.hud('🐍 Massa <b>'+(m?Math.round(m.mass):0)+'</b> · abates <b>'+(m?m.kills:0)+'</b> · ⏱ <b>'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'</b>'+(m&&!m.alive?' · assistindo':''));
      },
      draw(x){
        const W=MG.W,H=MG.H;
        let alvo=mine();if(!alvo||!alvo.alive)alvo=[...S.snakes].filter(s=>s.alive).sort((a,b)=>b.mass-a.mass)[0]||alvo;
        const ax=alvo?alvo.x:0,ay=alvo?alvo.y:0,zt=alvo?clamp(1.08-radius(alvo.mass)*.016,.62,.95):.8;
        if(!cam)cam={x:ax,y:ay,z:zt};else{cam.x+=(ax-cam.x)*.18;cam.y+=(ay-cam.y)*.18;cam.z+=(zt-cam.z)*.04}
        const z=cam.z,sx=v=>(v-cam.x)*z+W/2,sy=v=>(v-cam.y)*z+H/2;
        x.fillStyle='#0b0a18';x.fillRect(0,0,W,H);
        const g=80*z;x.strokeStyle='rgba(140,120,220,.13)';x.lineWidth=1;x.beginPath();
        for(let a=((W/2-cam.x*z)%g+g)%g;a<W;a+=g){x.moveTo(a,0);x.lineTo(a,H)}
        for(let b=((H/2-cam.y*z)%g+g)%g;b<H;b+=g){x.moveTo(0,b);x.lineTo(W,b)}x.stroke();
        x.strokeStyle='#ff5d73';x.lineWidth=8;x.beginPath();x.arc(sx(0),sy(0),R*z,0,TAU);x.stroke();
        const now=performance.now()/1000;
        for(const q of S.orbs.values()){const a=sx(q[1]),b=sy(q[2]);if(a<-20||a>W+20||b<-20||b>H+20)continue;const r=(2.6+q[3]*1.1)*z*(1+Math.sin(now*4+q[0])*.12);x.globalAlpha=.25;J.disc(x,a,b,r*2.2,q[4]);x.globalAlpha=1;J.disc(x,a,b,r,q[4])}
        for(const s of S.snakes){
          if(!s.alive||!s.tr.length)continue;const r=radius(s.mass)*z;
          x.lineCap='round';x.lineJoin='round';
          const traca=(w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(sx(s.x),sy(s.y));for(const p of s.tr)x.lineTo(sx(p[0]),sy(p[1]));x.stroke()};
          if(s.boost){x.globalAlpha=.3;traca(r*3.2,s.c);x.globalAlpha=1}
          traca(r*2+3,'#14101e');traca(r*2,s.c);x.setLineDash([r*.7,r*1.1]);traca(r*1.5,'rgba(0,0,0,.18)');x.setLineDash([]);
          const hx=sx(s.x),hy=sy(s.y);
          for(const k of[-1,1]){const ex=hx+Math.cos(s.a+k*.7)*r*.62,ey=hy+Math.sin(s.a+k*.7)*r*.62;J.disc(x,ex,ey,r*.32,'#fff');J.disc(x,ex+Math.cos(s.a)*r*.12,ey+Math.sin(s.a)*r*.12,r*.17,'#14101e')}
          if(s.safe>0){x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=2;x.beginPath();x.arc(hx,hy,r+6,0,TAU);x.stroke()}
          J.txt(x,(s.u===C.me?'★ ':'')+s.n,hx,hy-r-11,12,'#fff');
        }
        /* placar e minimapa */
        const top=[...S.snakes].filter(s=>s.alive).sort((a,b)=>b.mass-a.mass).slice(0,5);
        J.rr(x,W-150,8,142,14+top.length*16,8,'rgba(10,8,20,.7)');
        top.forEach((s,i)=>{J.txt(x,(i+1)+'. '+s.n.slice(0,12),W-142,23+i*16,11,s.u===C.me?'#ffd36b':'#e9e1ff','left');J.txt(x,Math.round(s.mass),W-14,23+i*16,11,'#fff','right')});
        const mr=clamp(Math.min(W,H)*.11,40,62),mx=W-mr-10,my=H-mr-10;
        J.disc(x,mx,my,mr,'rgba(10,8,20,.75)','#8c78dc',2);
        for(const s of S.snakes)if(s.alive)J.disc(x,mx+s.x/R*mr,my+s.y/R*mr,s.u===C.me?3.6:2.2,s.u===C.me?'#fff':s.c);
        inp.draw(x);
      },
      msg(p){net.msg(p)},
      left(u){const s=S.snakes.find(q=>q.u===u);if(s&&host){M.morre(s,null);s.bot=false}},
      reward(res){const m=res.rows.find(q=>q.u===C.me);if(m?.w&&C.net)J.ganha(C,'slither','sl_mesa');return J.premio(C,res,24)},
      end(){net.stop();alive?.stop();inp.solta()}
    };
    const alive=C.net&&host?J.keepAlive(inst,dt=>net.sim(dt)):null;
    return inst;
  }

  J.conquistas('slither',[
    ['sl_cresce','🐍','Fio Comprido','Chegue a 300 de massa na Serpente Astral.'],
    ['sl_caca','🎯','Nó Cego','Faça 3 serpentes baterem em você numa partida.'],
    ['sl_gigante','🐉','Dragão do Véu','Chegue a 1.000 de massa na Serpente Astral.',1],
    ['sl_mesa','👑','Última Escama','Vença uma sala da Serpente Astral.']
  ]);
  J.jogo('slither',{name:'Serpente Astral',short:'Serpente',ico:'🐍',make:slither,modes:['solo','mesa'],max:6,rec:true,unit:'massa',W:960,H:560,pad:'sl63',
    solo:'🎯 Contra bots',mesaLabel:'👥 Mesa até 6',
    desc:'Coma orbes brilhantes para crescer, use o Boost e faça as rivais baterem no seu corpo. Solo contra bots ou sala por convite.',
    rule:'3 minutos. Quem bate a cabeça no corpo de outra serpente cai e vira trilha de massa. Vence a última viva, ou a maior quando o tempo acaba.',
    keys:'Mouse, setas ou WASD guiam · segure o clique ou Espaço para o Boost',touch:'Arraste o dedo para guiar · segure ⚡ para o Boost'});
  J.logic.slither={mundo,radius,R};
})();
