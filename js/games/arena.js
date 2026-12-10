/* ===================================================================
   TULPA · ARCADE · 🌀 ARENA ELEMENTAL (id: arena)
   Sob demanda (js/60d). IIFE, sem globais. Sobrevivência vista de cima:
   o Desperto ataca sozinho, recolhe Essência, sobe de nível e escolhe
   entre 3 cartas dos Elementos; dois Elementos em nível 3 despertam uma
   sinergia; um chefe chega a cada 60 s. Só solo.
   Passo limitado a 1/20 s. Estado em getState/restoreState.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcArena)return;window.__arcArena=true;
  const W=480,H=640,AW=1000,AH=1200,TAU=Math.PI*2,MAXE=110,MAXLV=5;
  const POW={
    nat:{n:'Vinhas Venenosas',e:'Natureza',g:'🌿',c:'#5fd07a',d:['Vinhas brotam sob o inimigo mais próximo.','Duas vinhas por vez.','Veneno mais forte.','Vinhas maiores.','Três vinhas e prendem mais.']},
    fe:{n:'Aura Sagrada',e:'Fé',g:'✶',c:'#6fb8ff',d:['Aura que fere ao redor e um escudo que se recarrega.','Aura maior.','Escudo recarrega mais rápido.','Aura mais forte.','Aura enorme.']},
    ine:{n:'Corte Dimensional',e:'Inexistência',g:'◐',c:'#a98bff',d:['Um rasgo atravessa os inimigos.','Rasgo mais longo.','Dois rasgos opostos.','Mais dano.','Quatro rasgos em cruz.']},
    ilu:{n:'Reflexos',e:'Ilusão',g:'🌀',c:'#f08ae8',d:['Um reflexo seu orbita e fere.','Dois reflexos.','Órbita maior.','Três reflexos.','Quatro reflexos velozes.']},
    ver:{n:'Raio da Verdade',e:'Verdade',g:'👁',c:'#ffd36b',d:['Um raio persegue o inimigo mais forte.','Recarga menor.','Dois raios.','Mais dano.','Três raios.']}};
  const PK=Object.keys(POW);
  const SYN=[['bosque',['nat','fe'],'Bosque Sagrado','A aura também recupera sua vida.'],
    ['lamina',['ine','ver'],'Lâmina da Verdade','Os rasgos miram sozinhos e dobram o dano.'],
    ['jardim',['ilu','nat'],'Jardim Ilusório','Os reflexos espalham veneno.'],
    ['juizo',['fe','ver'],'Juízo Final','Os raios saltam para um segundo alvo.'],
    ['paradoxo',['ine','ilu'],'Paradoxo','Os reflexos ficam maiores e cortam o dobro.']];
  const EXTRA={vida:{n:'Fôlego',g:'❤',c:'#ff7a7a',d:'Recupera 35 de vida.'},passo:{n:'Passo Leve',g:'👟',c:'#9ff3ff',d:'+10% de velocidade.'},forca:{n:'Despertar',g:'⚡',c:'#ffb347',d:'+15% em todo o dano.'}};
  const NEW=[['ar_chefe','👑','Quebra-Ciclo','Derrote um chefe na Arena Elemental.'],['ar_sinergia','🧬','Síntese','Desperte uma sinergia elemental.'],
    ['ar_cinco','⏳','Cinco Minutos','Sobreviva 5 minutos na Arena Elemental.'],['ar_pleno','🌈','Pleno Desperto','Tenha os 5 Elementos na mesma partida.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().ar||{};
  Object.assign(PROG20,{ar_chefe:()=>[pg().chefe?1:0,1],ar_sinergia:()=>[pg().sin?1:0,1],ar_cinco:()=>[Math.min(300,pg().tempo||0),300],ar_pleno:()=>[pg().pleno?1:0,1]});
  const tally=f=>progPut38(q=>{q.ar=q.ar||{};f(q.ar)});
  S5.arHit=t=>n5(t,.05,{freq:1200,gain:.07,wet:.1});
  S5.arOrb=t=>o5('sine',1100+Math.random()*400,t,.07,{to:1900,gain:.03,wet:.2});
  S5.arUp=t=>[523,659,784,1047].forEach((f,i)=>o5('triangle',f,t+i*.07,.22,{gain:.05,wet:.5}));
  S5.arHurt=t=>{o5('sawtooth',180,t,.18,{to:60,gain:.07,wet:.2});n5(t,.12,{freq:500,type:'lowpass',gain:.2})};
  S5.arBoss=t=>[0,.3,.6].forEach(d=>o5('sawtooth',70,t+d,.35,{to:48,gain:.12,wet:.5}));

  function arena(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#a98bff'});
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd)),hard=[.75,1,1.3,1.65][gdi];
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const rnd=Math.random;
    const S={t:0,px:AW/2,py:AH/2,hp:100,max:100,spd:165,mult:1,lv:1,xp:0,need:6,kills:0,bosses:0,score:0,pow:{},syn:{},en:[],orbs:[],shots:[],zones:[],eb:[],fx:[],
      spawn:1,boss:60,cd:{bolt:0,nat:1,ine:2,ver:1.5},shield:0,inv:0,orbit:0,choose:null,sel:0,over:false,rw:null,face:0,msg:'Sobreviva. Pegue as Essências para despertar Elementos.',msgT:5,nid:1};
    const keys={};let stick=null;
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};
    const L=k=>S.pow[k]||0;
    function addEnemy(kind,x,y){
      const base={sombra:{r:11,hp:12,v:52,d:9,c:'#6d5a9a'},tulpa:{r:9,hp:9,v:92,d:7,c:'#c46aa0'},bruto:{r:19,hp:55,v:38,d:18,c:'#8a4a4a'},chefe:{r:42,hp:650,v:46,d:26,c:'#d24141'}}[kind];
      const sc=(1+S.t/110)*hard*(kind==='chefe'?1+S.bosses*.8:1);
      S.en.push({id:S.nid++,kind,x,y,r:base.r,hp:base.hp*sc,max:base.hp*sc,v:base.v*(1+Math.min(.5,S.t/600)),d:base.d*hard,c:base.c,psn:0,psnT:0,hit:0,fire:2.5});
    }
    function ring(){const a=rnd()*TAU,d=380+rnd()*80;return[Math.max(20,Math.min(AW-20,S.px+Math.cos(a)*d)),Math.max(20,Math.min(AH-20,S.py+Math.sin(a)*d))]}
    function nearest(x,y,not){let b=null,bd=1e9;for(const e of S.en){if(e===not||e.hp<=0)continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<bd){bd=d;b=e}}return b}
    function damage(e,v,col){
      if(e.hp<=0)return;e.hp-=v*S.mult;e.hit=.1;
      if(e.hp<=0){S.kills++;S.score+=e.kind==='chefe'?200:e.kind==='bruto'?12:5;
        const n=e.kind==='chefe'?18:e.kind==='bruto'?3:1;for(let i=0;i<n&&S.orbs.length<260;i++)S.orbs.push({x:e.x+(rnd()-.5)*e.r*2,y:e.y+(rnd()-.5)*e.r*2,v:e.kind==='chefe'?3:1});
        if(S.fx.length<40)S.fx.push({x:e.x,y:e.y,t:.35,r:e.r,c:col||e.c});
        if(e.kind==='chefe'){S.bosses++;tally(q=>{q.chefe=1});C.achieve?.('ar_chefe');say('Chefe derrotado! A Essência transborda.',3.5);fx5('arUp');GX&&GX.celebrate&&GX.celebrate(W/2,H*.35,{col:'#ffd36b'})}
        else if(GX&&GX.combo&&rnd()<.5)GX.combo(W/2+(e.x-S.px),H/2+(e.y-S.py),{key:'ar',window:900,min:5,quiet:true})}
    }
    function hurt(v){
      if(S.inv>0||S.over)return;
      if(S.shield>0&&L('fe')){S.shield=0;S.inv=.6;fx5('click');GX&&GX.pop&&GX.pop(W/2,H/2-30,'🛡 Escudo!',{col:'#8fd8ff'});return}
      S.hp-=v;S.inv=.6;fx5('arHurt');GX&&GX.shake&&GX.shake(1);GX&&GX.comboBreak&&GX.comboBreak('ar');
      if(S.hp<=0){S.hp=0;end()}
    }
    function end(){
      if(S.over)return;S.over=true;S.choose=null;
      const secs=Math.floor(S.t);S.score+=secs*10;
      tally(q=>{q.tempo=Math.max(q.tempo||0,secs)});if(secs>=300)C.achieve?.('ar_cinco');
      S.rw={ob:Math.round(Math.min(90,secs/6+S.bosses*10)*gdMul38(C.gd)),why:`${secs} s de arena`};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      C.finish({title:S.bosses?'🌀 A Arena lembrará de você':'🌀 As sombras venceram',rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:S.bosses>0}],unit:'pts',
        html:`<p>Tempo: <b>${Math.floor(secs/60)}:${('0'+secs%60).slice(-2)}</b> · nível ${S.lv} · ${S.kills} abates · ${S.bosses} chefe(s).</p>`});
    }
    /* ---------- cartas ---------- */
    function offer(){
      const pool=PK.filter(k=>L(k)<MAXLV);const out=[];
      while(out.length<3&&pool.length){out.push(pool.splice(Math.floor(rnd()*pool.length),1)[0])}
      const ex=Object.keys(EXTRA);while(out.length<3){const k=ex[Math.floor(rnd()*ex.length)];if(!out.includes(k))out.push(k)}
      S.choose=out;S.sel=0;keys.KeyA=keys.KeyD=keys.KeyW=keys.KeyS=keys.ArrowLeft=keys.ArrowRight=keys.ArrowUp=keys.ArrowDown=false;stick=null;fx5('arUp');
    }
    function take(i){
      if(!S.choose||!S.choose[i])return;const k=S.choose[i];S.choose=null;
      if(k==='vida')S.hp=Math.min(S.max,S.hp+35);else if(k==='passo')S.spd*=1.1;else if(k==='forca')S.mult*=1.15;
      else{S.pow[k]=L(k)+1;if(k==='fe')S.shield=1;
        for(const[id,[a,b],n,d]of SYN)if(!S.syn[id]&&L(a)>=3&&L(b)>=3){S.syn[id]=1;tally(q=>{q.sin=1});C.achieve?.('ar_sinergia');say('SINERGIA: '+n+'! '+d,4.5);GX&&GX.celebrate&&GX.celebrate(W/2,H*.35,{col:POW[a].c})}
        if(PK.every(q=>L(q))){tally(q=>{q.pleno=1});C.achieve?.('ar_pleno')}}
      S.inv=Math.max(S.inv,.8);fx5('confirm');
    }
    /* ---------- passo ---------- */
    function powers(dt){
      const cd=S.cd;cd.bolt-=dt;
      if(cd.bolt<=0){const e=nearest(S.px,S.py);if(e&&(e.x-S.px)**2+(e.y-S.py)**2<330*330){cd.bolt=.62;const a=Math.atan2(e.y-S.py,e.x-S.px);S.shots.push({x:S.px,y:S.py,vx:Math.cos(a)*380,vy:Math.sin(a)*380,d:9,t:1,c:'#eafcff',r:4,home:0})}}
      const v=L('ver');if(v){cd.ver-=dt;if(cd.ver<=0){cd.ver=v>=2?1.5:2;const n=v>=5?3:v>=3?2:1;let tg=[...S.en].filter(e=>e.hp>0).sort((a,b)=>b.hp-a.hp);
        for(let i=0;i<n&&tg[i];i++){const a=rnd()*TAU;S.shots.push({x:S.px,y:S.py,vx:Math.cos(a)*220,vy:Math.sin(a)*220,d:v>=4?30:20,t:2.4,c:'#ffd36b',r:6,home:tg[i].id,jump:S.syn.juizo?1:0})}}}
      const na=L('nat');if(na){cd.nat-=dt;if(cd.nat<=0){cd.nat=2.2;const n=na>=5?3:na>=2?2:1;let last=null;
        for(let i=0;i<n;i++){const e=i?nearest(S.px+(rnd()-.5)*260,S.py+(rnd()-.5)*260,last):nearest(S.px,S.py);if(!e)break;last=e;S.zones.push({x:e.x,y:e.y,r:na>=4?56:40,t:2.6,d:(na>=3?18:11),c:'#5fd07a'})}}}
      const ine=L('ine');if(ine){cd.ine-=dt;if(cd.ine<=0){cd.ine=2.4;let a=S.face;if(S.syn.lamina){const e=nearest(S.px,S.py);if(e)a=Math.atan2(e.y-S.py,e.x-S.px)}
        const dirs=ine>=5?[0,Math.PI/2,Math.PI,-Math.PI/2]:ine>=3?[0,Math.PI]:[0],len=ine>=2?230:170,dmg=(ine>=4?34:22)*(S.syn.lamina?2:1);
        dirs.forEach(off=>{const ang=a+off,cx=Math.cos(ang),cy=Math.sin(ang);S.fx.push({x:S.px,y:S.py,t:.25,line:[cx*len,cy*len],c:'#c9b0ff'});
          for(const e of S.en){const dx=e.x-S.px,dy=e.y-S.py,al=dx*cx+dy*cy;if(al>0&&al<len&&Math.abs(dx*cy-dy*cx)<e.r+14)damage(e,dmg,'#a98bff')}});fx5('arHit')}}
      const il=L('ilu');if(il){S.orbit+=dt*(il>=5?3.6:2.4);const n=il>=5?4:il>=4?3:il>=2?2:1,R=il>=3?92:68,sz=S.syn.paradoxo?16:11;
        for(let i=0;i<n;i++){const a=S.orbit+i*TAU/n,cx=S.px+Math.cos(a)*R,cy=S.py+Math.sin(a)*R;
          for(const e of S.en)if(e.hp>0&&(e.x-cx)**2+(e.y-cy)**2<(e.r+sz)**2){damage(e,(S.syn.paradoxo?56:28)*dt,'#f08ae8');if(S.syn.jardim){e.psnT=2;e.psn=6}}}}
      const fe=L('fe');if(fe){const R=aura();for(const e of S.en)if(e.hp>0&&(e.x-S.px)**2+(e.y-S.py)**2<(R+e.r)**2)damage(e,(fe>=4?16:9)*dt,'#6fb8ff');
        if(S.shield<=0){S.shield-=dt;if(S.shield<-(fe>=3?9:14))S.shield=1}
        if(S.syn.bosque)S.hp=Math.min(S.max,S.hp+1.6*dt)}
    }
    const aura=()=>{const f=L('fe');return f?(f>=5?105:f>=2?78:58):0};
    function step(dt){
      if(S.over||S.choose||Date.now()<C.t0)return;
      dt=Math.min(dt,.05);S.t+=dt;if(S.msgT>0)S.msgT-=dt;if(S.inv>0)S.inv-=dt;
      let mx=0,my=0;if(keys.KeyA||keys.ArrowLeft)mx--;if(keys.KeyD||keys.ArrowRight)mx++;if(keys.KeyW||keys.ArrowUp)my--;if(keys.KeyS||keys.ArrowDown)my++;
      if(stick){mx=(stick.x-stick.ox)/46;my=(stick.y-stick.oy)/46;if(Math.hypot(mx,my)<.15)mx=my=0}
      const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
      if(m>.1)S.face=Math.atan2(my,mx);
      S.px=Math.max(14,Math.min(AW-14,S.px+mx*S.spd*dt));S.py=Math.max(14,Math.min(AH-14,S.py+my*S.spd*dt));
      S.spawn-=dt;if(S.spawn<=0&&S.en.length<MAXE){S.spawn=Math.max(.28,1.25-S.t/150)/hard;const n=1+Math.floor(S.t/45);
        for(let i=0;i<n&&S.en.length<MAXE;i++){const k=rnd(),kind=S.t>40&&k<.1?'bruto':S.t>18&&k<.38?'tulpa':'sombra';addEnemy(kind,...ring())}}
      S.boss-=dt;if(S.boss<=0){S.boss=60;addEnemy('chefe',...ring());say('Um chefe rompeu o Véu!',3);fx5('arBoss');GX&&GX.shake&&GX.shake(1.6)}
      powers(dt);
      for(const e of S.en){
        if(e.hp<=0)continue;if(e.hit>0)e.hit-=dt;
        if(e.psnT>0){e.psnT-=dt;damage(e,e.psn*dt,'#5fd07a')}
        const dx=S.px-e.x,dy=S.py-e.y,d=Math.hypot(dx,dy)||1;
        e.x+=dx/d*e.v*dt;e.y+=dy/d*e.v*dt;
        if(d<e.r+11)hurt(e.d);
        if(e.kind==='chefe'){e.fire-=dt;if(e.fire<=0){e.fire=3;const n=10+Math.min(8,S.bosses*2);for(let i=0;i<n;i++){const a=i*TAU/n+S.t;S.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*120,vy:Math.sin(a)*120,t:4})}}}
      }
      /* afasta quem se empilha */
      for(let i=0;i<S.en.length;i++){const a=S.en[i];for(let j=i+1;j<Math.min(S.en.length,i+14);j++){const b=S.en[j],dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r,d2=dx*dx+dy*dy;if(d2>0&&d2<min*min){const d=Math.sqrt(d2),p=(min-d)*.25;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}}
      for(const s of S.shots){
        s.t-=dt;
        if(s.home){let tg=S.en.find(e=>e.id===s.home&&e.hp>0)||nearest(s.x,s.y);if(tg){s.home=tg.id;const a=Math.atan2(tg.y-s.y,tg.x-s.x);s.vx+=(Math.cos(a)*460-s.vx)*Math.min(1,dt*6);s.vy+=(Math.sin(a)*460-s.vy)*Math.min(1,dt*6)}}
        s.x+=s.vx*dt;s.y+=s.vy*dt;
        for(const e of S.en){if(e.hp>0&&(e.x-s.x)**2+(e.y-s.y)**2<(e.r+s.r)**2){damage(e,s.d,s.c);if(s.jump){const o=nearest(e.x,e.y,e);if(o){s.jump=0;s.home=o.id;break}}s.t=0;break}}
      }
      S.shots=S.shots.filter(s=>s.t>0);
      for(const z of S.zones){z.t-=dt;for(const e of S.en)if(e.hp>0&&(e.x-z.x)**2+(e.y-z.y)**2<(z.r+e.r)**2){damage(e,z.d*dt,z.c);e.psnT=1.5;e.psn=3}}
      S.zones=S.zones.filter(z=>z.t>0);
      for(const b of S.eb){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if((b.x-S.px)**2+(b.y-S.py)**2<15*15){hurt(12*hard);b.t=0}}
      S.eb=S.eb.filter(b=>b.t>0);
      S.en=S.en.filter(e=>e.hp>0);
      for(let i=S.orbs.length-1;i>=0;i--){const o=S.orbs[i],dx=S.px-o.x,dy=S.py-o.y,d=Math.hypot(dx,dy);
        if(d<90){o.x+=dx/(d||1)*300*dt;o.y+=dy/(d||1)*300*dt}
        if(d<18){S.orbs.splice(i,1);S.xp+=o.v;fx5('arOrb')}}
      S.fx=S.fx.filter(f=>(f.t-=dt)>0);
      if(S.xp>=S.need&&!S.over){S.xp-=S.need;S.lv++;S.need=Math.round(6+S.lv*4.5);offer()}
    }
    /* ---------- desenho ---------- */
    const cards=()=>[0,1,2].map(i=>({x:30,y:150+i*136,w:420,h:120}));
    function draw(x){
      const now=performance.now();
      const cx=Math.max(0,Math.min(AW-W,S.px-W/2)),cy=Math.max(0,Math.min(AH-H,S.py-H/2));
      x.fillStyle='#0d0a18';x.fillRect(0,0,W,H);
      x.save();x.translate(-cx,-cy);
      x.strokeStyle='rgba(150,130,220,.09)';x.lineWidth=1;for(let g=Math.floor(cx/60)*60;g<cx+W+60;g+=60){x.beginPath();x.moveTo(g,cy);x.lineTo(g,cy+H);x.stroke()}for(let g=Math.floor(cy/60)*60;g<cy+H+60;g+=60){x.beginPath();x.moveTo(cx,g);x.lineTo(cx+W,g);x.stroke()}
      x.strokeStyle='#6a4ab0';x.lineWidth=6;x.strokeRect(0,0,AW,AH);
      S.zones.forEach(z=>{x.globalAlpha=Math.min(.55,z.t*.5);x.fillStyle=z.c;x.beginPath();x.arc(z.x,z.y,z.r,0,TAU);x.fill();x.globalAlpha=Math.min(1,z.t);x.strokeStyle='#bfffcf';x.lineWidth=2;for(let i=0;i<6;i++){const a=i*TAU/6;x.beginPath();x.moveTo(z.x,z.y);x.quadraticCurveTo(z.x+Math.cos(a+.6)*z.r*.6,z.y+Math.sin(a+.6)*z.r*.6,z.x+Math.cos(a)*z.r,z.y+Math.sin(a)*z.r);x.stroke()}x.globalAlpha=1});
      if(L('fe')){const R=aura();x.fillStyle='rgba(111,184,255,.13)';x.beginPath();x.arc(S.px,S.py,R,0,TAU);x.fill();x.strokeStyle='rgba(150,210,255,.7)';x.lineWidth=2;x.stroke()}
      S.orbs.forEach(o=>{x.fillStyle=o.v>1?'#ffd36b':'#7fe9ff';x.beginPath();x.moveTo(o.x,o.y-6);x.lineTo(o.x+5,o.y);x.lineTo(o.x,o.y+6);x.lineTo(o.x-5,o.y);x.fill()});
      S.en.forEach(e=>{if(e.x<cx-60||e.x>cx+W+60||e.y<cy-60||e.y>cy+H+60)return;
        x.fillStyle=e.hit>0?'#fff':e.c;x.beginPath();const n=e.kind==='chefe'?11:7;for(let i=0;i<=n;i++){const a=i*TAU/n,wb=calm()?0:Math.sin(now/180+i*2+e.id)*e.r*.12,r=e.r+wb;i?x.lineTo(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r):x.moveTo(e.x+r,e.y)}x.fill();
        x.fillStyle='#fff';x.fillRect(e.x-e.r*.4,e.y-e.r*.2,e.r*.22,e.r*.22);x.fillRect(e.x+e.r*.18,e.y-e.r*.2,e.r*.22,e.r*.22);
        if(e.kind==='chefe'||e.kind==='bruto'){x.fillStyle='#220f14';x.fillRect(e.x-e.r,e.y-e.r-11,e.r*2,6);x.fillStyle='#ff6a6a';x.fillRect(e.x-e.r,e.y-e.r-11,e.r*2*Math.max(0,e.hp/e.max),6)}});
      S.eb.forEach(b=>{x.fillStyle='#ff6a6a';x.beginPath();x.arc(b.x,b.y,6,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke()});
      S.shots.forEach(s=>{x.fillStyle=s.c;x.beginPath();x.arc(s.x,s.y,s.r,0,TAU);x.fill();if(s.home){x.strokeStyle='rgba(255,211,107,.5)';x.lineWidth=3;x.beginPath();x.moveTo(s.x,s.y);x.lineTo(s.x-s.vx*.05,s.y-s.vy*.05);x.stroke()}});
      const il=L('ilu');if(il){const n=il>=5?4:il>=4?3:il>=2?2:1,R=il>=3?92:68;for(let i=0;i<n;i++){const a=S.orbit+i*TAU/n,ix=S.px+Math.cos(a)*R,iy=S.py+Math.sin(a)*R;x.globalAlpha=.65;GX.glow(x,ix,iy,22,'#f08ae8',.5);x.font=(S.syn.paradoxo?30:22)+'px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('🐱',ix,iy);x.globalAlpha=1}}
      S.fx.forEach(f=>{if(f.line){x.globalAlpha=f.t*4;x.strokeStyle=f.c;x.lineWidth=12;x.beginPath();x.moveTo(f.x,f.y);x.lineTo(f.x+f.line[0],f.y+f.line[1]);x.stroke();x.strokeStyle='#fff';x.lineWidth=3;x.stroke()}else{x.globalAlpha=f.t*2.5;x.strokeStyle=f.c;x.lineWidth=3;x.beginPath();x.arc(f.x,f.y,f.r*(2.2-f.t*3),0,TAU);x.stroke()}x.globalAlpha=1});
      /* o Desperto */
      if(!(S.inv>0&&Math.floor(now/80)%2)){GX.glow(x,S.px,S.py,30,'#ffd36b',.35);const me=C.players.find(p=>p.u===C.me);if(typeof mgCat==='function'&&me)mgCat(x,me.c,S.px,S.py,36,'');else{x.fillStyle='#ffd36b';x.beginPath();x.arc(S.px,S.py,12,0,TAU);x.fill()}}
      if(L('fe')&&S.shield>0){x.strokeStyle='#bfe6ff';x.lineWidth=3;x.beginPath();x.arc(S.px,S.py,23,0,TAU);x.stroke()}
      x.restore();
      /* barras */
      x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,0,W,40);
      x.fillStyle='#2a1520';x.fillRect(10,8,200,11);x.fillStyle=S.hp<30?'#ff5d5d':'#69e6a0';x.fillRect(10,8,200*S.hp/S.max,11);
      x.fillStyle='#141a2e';x.fillRect(10,24,200,8);x.fillStyle='#7fe9ff';x.fillRect(10,24,200*Math.min(1,S.xp/S.need),8);
      GX.hud.text(x,'Nv '+S.lv+' · '+Math.floor(S.t/60)+':'+('0'+Math.floor(S.t%60)).slice(-2),220,14,{size:13,col:'#fff',w:800});
      GX.hud.text(x,'chefe em '+Math.max(0,Math.ceil(S.boss))+'s',220,31,{size:11,col:'#ff9a8a'});
      PK.filter(L).forEach((k,i)=>{const X=W-24-i*30;x.fillStyle=POW[k].c;x.beginPath();x.arc(X,18,12,0,TAU);x.fill();GX.hud.text(x,String(L(k)),X,19,{size:13,al:'center',col:'#10102a',w:900})});
      if(stick){x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=3;x.beginPath();x.arc(stick.ox,stick.oy,50,0,TAU);x.stroke();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(stick.x,stick.y,20,0,TAU);x.fill()}
      if(S.msgT>0)GX.hud.text(x,S.msg,W/2,H-20,{size:13,al:'center',col:'#ffe08a',max:W-24,stroke:true});
      if(S.choose){
        x.fillStyle='rgba(6,4,14,.82)';x.fillRect(0,0,W,H);
        GX.hud.text(x,'Nível '+S.lv+' — escolha um despertar',W/2,100,{size:20,al:'center',col:'#fff',w:800,max:W-30});
        cards().forEach((r,i)=>{const k=S.choose[i],p=POW[k]||EXTRA[k],sel=S.sel===i;
          x.fillStyle=sel?GX.shade(p.c,-.6):'#171228';rr21(x,r.x,r.y,r.w,r.h,12);x.fill();x.strokeStyle=p.c;x.lineWidth=sel?4:2;x.stroke();
          x.font='34px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle=p.c;x.fillText(p.g,r.x+40,r.y+r.h/2);
          GX.hud.text(x,(i+1)+' · '+p.n+(POW[k]?'  (nv '+(L(k)+1)+')':''),r.x+78,r.y+30,{size:16,col:'#fff',w:800,max:r.w-90});
          if(POW[k])GX.hud.text(x,p.e,r.x+78,r.y+52,{size:11,col:p.c,w:700});
          const d=POW[k]?p.d[L(k)]:p.d,words=d.split(' ');let line='',ly=r.y+76;x.font='13px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='left';x.fillStyle='#ddd6f0';
          for(const w of words){if(x.measureText(line+w).width>r.w-92&&line){x.fillText(line,r.x+78,ly);ly+=17;line=''}line+=w+' '}x.fillText(line,r.x+78,ly)});
        const near=SYN.filter(([id,[a,b]])=>!S.syn[id]&&(L(a)>=2||L(b)>=2)).slice(0,2);
        near.forEach(([,[a,b],n],i)=>GX.hud.text(x,`Sinergia: ${POW[a].e} 3 + ${POW[b].e} 3 = ${n}`,W/2,578+i*18,{size:11,al:'center',col:'#c9b6ff',max:W-30}));
      }
      GX.vignette&&GX.vignette(x,W,H,{a:.3});
    }
    const KEEP=['t','px','py','hp','max','spd','mult','lv','xp','need','kills','bosses','score','pow','syn','en','orbs','spawn','boss','cd','shield','choose','nid'];
    return{
      g60intro:{title:'Arena Elemental',sub:'Sobreviva e desperte os Elementos',acc:'#a98bff'},
      state:()=>S,reward:()=>S.rw,
      next(){return{opt:{},label:'Nova arena'}},
      key(code,down){keys[code]=down;if(!down||!S.choose)return;
        const n=/^Digit([1-3])$/.exec(code);if(n)take(+n[1]-1);else if(code==='ArrowUp'||code==='KeyW')S.sel=(S.sel+2)%3;else if(code==='ArrowDown'||code==='KeyS')S.sel=(S.sel+1)%3;else if(code==='Enter'||code==='Space')take(S.sel)},
      ptr(t,x,y,e){
        if(S.choose){if(t==='down'){const i=cards().findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(i>=0)take(i)}else if(t==='move'){const i=cards().findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(i>=0)S.sel=i}return}
        const id=e?e.pointerId:0;
        if(t==='down')stick={id,ox:x,oy:y,x,y};
        else if(stick&&stick.id===id){if(t==='move'){stick.x=x;stick.y=y;const dx=x-stick.ox,dy=y-stick.oy,m=Math.hypot(dx,dy);if(m>55){stick.ox=x-dx/m*55;stick.oy=y-dy/m*55}}else if(t==='up')stick=null}},
      step(dt){step(dt);
        C.hud(GX.chips([{icon:'coracao',label:'Vida',value:Math.ceil(S.hp),tone:S.hp<30?'bad':'ok'},{icon:'caveira',label:'Abates',value:S.kills},{icon:'coroa',label:'Chefes',value:S.bosses},{icon:'estrela',label:'Pontos',value:S.score+Math.floor(S.t)*10}]))},
      msg(){},left(){},draw,
      getState(){if(S.over)return null;const o={};KEEP.forEach(k=>o[k]=S[k]);return JSON.parse(JSON.stringify(o))},
      restoreState(o){if(!o||typeof o!=='object'||!Array.isArray(o.en))return false;KEEP.forEach(k=>{if(o[k]!==undefined)S[k]=o[k]});S.shots=[];S.eb=[];S.zones=[];S.fx=[];S.inv=2.5;say('Memória recuperada. Você tem um instante de proteção.',3);return true},
      end(){S.over=true;stick=null}
    };
  }
  defineArcadeGame('arena',{name:'Arena Elemental',short:'Arena',ico:'🌀',status:'ready',make:arena,modes:['solo'],max:1,rec:true,unit:'pts',W,H,pad:'',
    solo:'🎯 Sobreviver às ondas',
    desc:'Seu Desperto ataca sozinho contra hordas de sombras e Tulpas. Recolha Essência, escolha cartas dos 5 Elementos, desperte sinergias e enfrente um chefe a cada minuto.',
    rule:'Mova-se para não ser tocado e para recolher as Essências. A cada nível, escolha 1 de 3 cartas. Dois Elementos no nível 3 podem despertar uma sinergia. A partida acaba quando a vida chega a zero.',
    keys:'WASD ou setas movem · 1 a 3 escolhem a carta',touch:'Arraste em qualquer lugar da tela para mover · toque na carta',
    setup:{def:()=>({}),intro:()=>'Um chefe chega a cada 60 segundos. A dificuldade do jogo muda a força das ondas.',fields:()=>[],sum:()=>'Os ataques são automáticos: cuide só de se mover.'}});
  console.info('[Tulpa] Arena Elemental carregada');
})();
