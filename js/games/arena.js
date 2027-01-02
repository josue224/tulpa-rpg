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
  const AW=1000,AH=1200,TAU=Math.PI*2,MAXE=110,MAXLV=5;
  const COR=n=>window.GFX60.elemento(n).col;
  const POW={
    nat:{n:'Vinhas Venenosas',e:'Natureza',ico:'folha',c:COR('Natureza'),d:['Vinhas brotam sob o inimigo mais próximo.','Duas vinhas por vez.','Veneno mais forte.','Vinhas maiores.','Três vinhas e prendem mais.']},
    fe:{n:'Aura Sagrada',e:'Fé',ico:'brilho',c:COR('Fé'),d:['Aura que fere ao redor e um escudo que se recarrega.','Aura maior.','Escudo recarrega mais rápido.','Aura mais forte.','Aura enorme.']},
    ine:{n:'Corte Dimensional',e:'Inexistência',ico:'lua',c:COR('Inexistência'),d:['Um rasgo atravessa os inimigos.','Rasgo mais longo.','Dois rasgos opostos.','Mais dano.','Quatro rasgos em cruz.']},
    ilu:{n:'Reflexos',e:'Ilusão',ico:'espiral',c:COR('Ilusão'),d:['Um reflexo seu orbita e fere.','Dois reflexos.','Órbita maior.','Três reflexos.','Quatro reflexos velozes.']},
    ver:{n:'Raio da Verdade',e:'Verdade',ico:'olho',c:COR('Verdade'),d:['Um raio persegue o inimigo mais forte.','Recarga menor.','Dois raios.','Mais dano.','Três raios.']}};
  const PK=Object.keys(POW);
  const SYN=[['bosque',['nat','fe'],'Bosque Sagrado','A aura também recupera sua vida.'],
    ['lamina',['ine','ver'],'Lâmina da Verdade','Os rasgos miram sozinhos e dobram o dano.'],
    ['jardim',['ilu','nat'],'Jardim Ilusório','Os reflexos espalham veneno.'],
    ['juizo',['fe','ver'],'Juízo Final','Os raios saltam para um segundo alvo.'],
    ['paradoxo',['ine','ilu'],'Paradoxo','Os reflexos ficam maiores e cortam o dobro.']];
  /* Passivas sobem de nível; um poder no máximo com a passiva certa evolui */
  const EXTRA={vida:{n:'Fôlego',ico:'coracao',c:'#ff9a8a',d:'Recupera 35 de vida agora.',max:99},
    passo:{n:'Passo Leve',ico:'seta',c:'#9ff3ff',d:'Você anda 10% mais rápido.',max:4},forca:{n:'Despertar',ico:'raio',c:'#ffb347',d:'Todo o dano sobe 15%.',max:4},
    ima:{n:'Atração',ico:'ima',c:'#e6d0ff',d:'Puxa Essências de mais longe.',max:4},pele:{n:'Casca Antiga',ico:'escudo',c:'#c9e6a8',d:'Vida máxima sobe 20, e você recupera 20.',max:4},pressa:{n:'Foco',ico:'relogio',c:'#ffe3a0',d:'Os poderes recarregam 8% mais rápido.',max:4}};
  const PASS=['passo','forca','ima','pele','pressa'];
  const EVO={nat:['pele','Floresta Faminta','As vinhas crescem e o veneno dobra.'],fe:['ima','Santuário Vivo','A aura se alarga e queima quem chega perto.'],ine:['pressa','Fenda Eterna','Os rasgos ficam mais longos e cortam mais fundo.'],ilu:['passo','Cortejo de Espelhos','Os reflexos giram mais longe e ferem mais.'],ver:['forca','Olho Aberto','Os raios ficam pesados e nunca erram.']};
  const BIO=[['#17241c','#1f3226','#2c4a35'],['#2a2114','#3a2d1a','#5a4526'],['#191a2c','#22243d','#343862'],['#2a1626','#3a1e35','#5a2f52'],['#14262c','#1b343d','#2a525f']];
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
  S5.arBau=t=>[659,880,1175].forEach((f,i)=>o5('triangle',f,t+i*.06,.2,{gain:.05,wet:.5}));
  S5.arBoss=t=>[0,.3,.6].forEach(d=>o5('sawtooth',70,t+d,.35,{to:48,gain:.12,wet:.5}));

  const NOME={sombra:'uma sombra',tulpa:'uma Tulpa',bruto:'um bruto',chefe:'um chefe'};

  function arena(C){
    const GX=window.GFX60;GX.skin({acc:'#a98bff'});
    const ART=window.T3?.arenasArte?.cria('arena')||null,som=(a,b)=>ART?ART.evento(a):GX.som(a,b);
    const VIS=GX.palco({retrato:[480,740],paisagem:[800,540]});
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd)),hard=[.75,1,1.3,1.65][gdi];
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const rnd=Math.random;
    const S={t:0,px:AW/2,py:AH/2,hp:100,max:100,spd:165,mult:1,lv:1,xp:0,need:6,kills:0,bosses:0,score:0,pow:{},syn:{},pas:{},evo:{},dm:{},mal:'',passo:0,num:[],en:[],orbs:[],shots:[],zones:[],eb:[],fx:[],
      spawn:1,boss:60,cd:{bolt:0,nat:1,ine:2,ver:1.5},shield:0,inv:0,orbit:0,choose:null,sel:0,over:false,rw:null,face:0,msg:'Sobreviva. Pegue as Essências para despertar Elementos.',msgT:5,nid:1};
    const keys={};let stick=null;
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};
    const L=k=>S.pow[k]||0,P=k=>S.pas[k]||0,EV=k=>S.evo[k]?1:0,rec=()=>Math.pow(.92,P('pressa'));
    function addEnemy(kind,x,y){
      const base={sombra:{r:11,hp:12,v:52,d:9,c:'#6d5a9a'},tulpa:{r:9,hp:9,v:92,d:7,c:'#c46aa0'},bruto:{r:19,hp:55,v:38,d:18,c:'#8a4a4a'},chefe:{r:42,hp:650,v:46,d:26,c:'#d24141'}}[kind];
      const sc=(1+S.t/110)*hard*(kind==='chefe'?1+S.bosses*.8:1);
      S.en.push({id:S.nid++,kind,x,y,r:base.r,hp:base.hp*sc,max:base.hp*sc,v:base.v*(1+Math.min(.5,S.t/600)),d:base.d*hard,c:base.c,psn:0,psnT:0,hit:0,fire:2.5});
    }
    /* a borda puxa o ponto para dentro: sorteia de novo se ele cair perto demais; sem sorte, nasce no canto oposto */
    function ring(){for(let i=0;i<8;i++){const a=rnd()*TAU,d=400+rnd()*80,x=Math.max(20,Math.min(AW-20,S.px+Math.cos(a)*d)),y=Math.max(20,Math.min(AH-20,S.py+Math.sin(a)*d));if(Math.hypot(x-S.px,y-S.py)>=260)return[x,y]}
      return[S.px<AW/2?AW-20:20,S.py<AH/2?AH-20:20]}
    function nearest(x,y,not){let b=null,bd=1e9;for(const e of S.en){if(e===not||e.hp<=0)continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<bd){bd=d;b=e}}return b}
    function numero(e,v,col){let q=S.num.length<24?null:S.num.reduce((a,b)=>b.t<a.t?b:a);if(!q){q={};S.num.push(q)}q.x=e.x+(rnd()-.5)*14;q.y=e.y-e.r-6;q.v=v;q.t=.6;q.c=col||'#fff';q.g=e.kind==='chefe'||v>=30?1:0}
    function damage(e,v,col,de,emp){
      if(e.hp<=0)return;v*=S.mult;e.hp-=v;e.hit=.1;if(de)S.dm[de]=(S.dm[de]||0)+v;
      /* empurrão curto (nunca no chefe) e o número que sobe, somando o dano contínuo antes de mostrar */
      if(emp&&e.kind!=='chefe'){const d=Math.hypot(e.x-S.px,e.y-S.py)||1,q=e.kind==='bruto'?emp*.4:emp;e.x+=(e.x-S.px)/d*q;e.y+=(e.y-S.py)/d*q}
      e.ac=(e.ac||0)+v;if(e.ac>=8||(e.hp<=0&&e.ac>=3)){numero(e,Math.round(e.ac),col);e.ac=0}
      if(e.hp<=0){S.kills++;S.score+=e.kind==='chefe'?200:e.kind==='bruto'?12:5;
        const n=e.kind==='chefe'?18:e.kind==='bruto'?3:1;for(let i=0;i<n&&S.orbs.length<260;i++)S.orbs.push({x:e.x+(rnd()-.5)*e.r*2,y:e.y+(rnd()-.5)*e.r*2,v:e.kind==='chefe'?3:1});
        if(S.fx.length<40)S.fx.push({x:e.x,y:e.y,t:.35,r:e.r,c:col||e.c,k:e.kind,s:e.id*1.7});
        if(e.kind==='bruto'){GX.hitstop(40);som('jg_golpe','arHit')}
        if(e.kind==='chefe'){S.bosses++;tally(q=>{q.chefe=1});C.achieve?.('ar_chefe');say('Chefe derrotado. Ele deixou um baú.',3.5);S.orbs.push({x:e.x,y:e.y,v:0,bau:1});som('jg_supremo','arUp');GX.celebrate(VIS.W/2+(e.x-cam()[0]-VIS.W/2),e.y-cam()[1],{col:'#ffd36b'})}
        else if(rnd()<.5)GX.combo(e.x-cam()[0],e.y-cam()[1],{key:'ar',window:900,min:8,quiet:true})}
    }
    const cam=()=>[Math.max(0,Math.min(AW-VIS.W,S.px-VIS.W/2)),Math.max(0,Math.min(AH-VIS.H,S.py-VIS.H/2))];
    function hurt(v,de){
      if(S.inv>0||S.over)return;
      if(S.shield>0&&L('fe')){S.shield=0;S.inv=.6;som('lamina_bloqueio','click');GX.pop(S.px-cam()[0],S.py-cam()[1]-30,'escudo',{col:'#bfe6ff'});return}
      S.hp-=v;S.inv=.6;if(de)S.mal=de;som('jg_dano','arHurt');GX.vibra(35);GX.shake(1);GX.comboBreak('ar');
      if(S.hp<=0){S.hp=0;end()}
    }
    function end(){
      if(S.over)return;S.over=true;S.choose=null;
      const secs=Math.floor(S.t);S.score+=secs*10;
      tally(q=>{q.tempo=Math.max(q.tempo||0,secs)});if(secs>=300)C.achieve?.('ar_cinco');
      S.rw={ob:Math.round(Math.min(90,secs/6+S.bosses*10)*gdMul38(C.gd)),why:`${secs} s de arena`};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      const nd=Object.entries(S.dm).sort((a,b)=>b[1]-a[1]).slice(0,6),tot=nd.reduce((a,b)=>a+b[1],0)||1,nm=k=>k==='base'?'Disparo':EV(k)?EVO[k][1]:POW[k].n,rc=GX.recorde('arena','tempo:'+C.gd,secs);
      ART?.calar();ART?.evento(S.bosses?'vence':'derrota');C.finish({title:S.bosses?'A Arena lembrará de você':'As sombras venceram',rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:S.bosses>0}],unit:'pts',
        html:`<p>${Math.floor(secs/60)}:${('0'+secs%60).slice(-2)} de arena${rc.novo&&rc.antes!=null?', o seu melhor tempo nesta dificuldade':''}. Nível ${S.lv}, ${S.kills} abates, ${S.bosses} ${S.bosses===1?'chefe':'chefes'}.${S.mal?' Quem derrubou você: '+S.mal+'.':''}</p>${nd.length?`<table class="r38-t"><thead><tr><th>Poder</th><th>Nível</th><th>Do dano</th></tr></thead><tbody>${nd.map(([k,v])=>`<tr><td>${nm(k)}</td><td>${k==='base'?'':EV(k)?'evoluído':L(k)}</td><td>${Math.round(v/tot*100)}%</td></tr>`).join('')}</tbody></table>`:''}`});
    }
    /* ---------- cartas ---------- */
    const mistura=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    function offer(){
      const out=mistura(PK.filter(k=>L(k)>=MAXLV&&!EV(k)&&P(EVO[k][0]))).slice(0,1).map(k=>'evo:'+k);
      const pas=mistura(PASS.filter(k=>P(k)<EXTRA[k].max)),pool=mistura(PK.filter(k=>L(k)<MAXLV)),np=S.lv>=3?2:3;
      /* a passiva que falta para uma evolução aparece com preferência */
      const quer=PK.filter(k=>L(k)>=4&&!EV(k)&&!P(EVO[k][0])).map(k=>EVO[k][0]);pas.sort((a,b)=>quer.includes(b)-quer.includes(a));
      while(out.length<np&&pool.length)out.push(pool.pop());
      while(out.length<3&&pas.length)out.push(pas.shift());while(out.length<3&&pool.length)out.push(pool.pop());
      while(out.length<3)out.push('vida');
      S.choose=out;S.sel=0;keys.KeyA=keys.KeyD=keys.KeyW=keys.KeyS=keys.ArrowLeft=keys.ArrowRight=keys.ArrowUp=keys.ArrowDown=false;stick=null;S.abriu=performance.now();som('jg_fase','arUp');
    }
    function take(i){
      if(!S.choose||!S.choose[i])return;const k=S.choose[i];S.choose=null;
      if(k.startsWith('evo:')){const q=k.slice(4);S.evo[q]=1;say(`${EVO[q][1]}. ${EVO[q][2]}`,4.5);som('jg_supremo','arUp');GX.celebrate(VIS.W/2,VIS.H*.35,{col:POW[q].c})}
      else if(EXTRA[k]){if(k==='vida')S.hp=Math.min(S.max,S.hp+35);else{S.pas[k]=P(k)+1;if(k==='passo')S.spd*=1.1;else if(k==='forca')S.mult*=1.15;else if(k==='pele'){S.max+=20;S.hp=Math.min(S.max,S.hp+20)}}}
      else{S.pow[k]=L(k)+1;if(k==='fe')S.shield=1;
        for(const[id,[a,b],n,d]of SYN)if(!S.syn[id]&&L(a)>=3&&L(b)>=3){S.syn[id]=1;tally(q=>{q.sin=1});C.achieve?.('ar_sinergia');say(`Sinergia ${n}. ${d}`,4.5);GX.celebrate(VIS.W/2,VIS.H*.35,{col:POW[a].c})}
        if(PK.every(q=>L(q))){tally(q=>{q.pleno=1});C.achieve?.('ar_pleno')}}
      S.inv=Math.max(S.inv,.8);som('jg_poder','confirm');
    }
    /* ---------- passo ---------- */
    function powers(dt){
      const cd=S.cd;cd.bolt-=dt;
      if(cd.bolt<=0){const e=nearest(S.px,S.py);if(e&&(e.x-S.px)**2+(e.y-S.py)**2<330*330){cd.bolt=.62*rec();const a=Math.atan2(e.y-S.py,e.x-S.px);S.shots.push({x:S.px,y:S.py,vx:Math.cos(a)*380,vy:Math.sin(a)*380,d:9,t:1,c:'#eafcff',r:4,home:0,de:'base'})}}
      const v=L('ver');if(v){cd.ver-=dt;if(cd.ver<=0){cd.ver=(v>=2?1.5:2)*rec();const n=v>=5?3:v>=3?2:1;let tg=[...S.en].filter(e=>e.hp>0).sort((a,b)=>b.hp-a.hp);
        for(let i=0;i<n&&tg[i];i++){const a=rnd()*TAU;S.shots.push({x:S.px,y:S.py,vx:Math.cos(a)*220,vy:Math.sin(a)*220,d:(v>=4?30:20)*(1+.7*EV('ver')),t:2.4+EV('ver'),c:POW.ver.c,r:6+EV('ver')*3,de:'ver',home:tg[i].id,jump:S.syn.juizo?1:0})}}}
      const na=L('nat');if(na){cd.nat-=dt;if(cd.nat<=0){cd.nat=2.2*rec();const n=na>=5?3:na>=2?2:1;let last=null;
        for(let i=0;i<n;i++){const e=i?nearest(S.px+(rnd()-.5)*260,S.py+(rnd()-.5)*260,last):nearest(S.px,S.py);if(!e)break;last=e;S.zones.push({x:e.x,y:e.y,r:(na>=4?56:40)*(1+.3*EV('nat')),t:2.6,d:(na>=3?18:11)*(1+EV('nat')),c:POW.nat.c})}}}
      const ine=L('ine');if(ine){cd.ine-=dt;if(cd.ine<=0){cd.ine=2.4*rec();let a=S.face;if(S.syn.lamina){const e=nearest(S.px,S.py);if(e)a=Math.atan2(e.y-S.py,e.x-S.px)}
        const dirs=ine>=5?[0,Math.PI/2,Math.PI,-Math.PI/2]:ine>=3?[0,Math.PI]:[0],len=(ine>=2?230:170)*(1+.3*EV('ine')),dmg=(ine>=4?34:22)*(S.syn.lamina?2:1)*(1+.6*EV('ine'));
        dirs.forEach(off=>{const ang=a+off,cx=Math.cos(ang),cy=Math.sin(ang);S.fx.push({x:S.px,y:S.py,t:.25,line:[cx*len,cy*len],c:'#c9b0ff'});
          for(const e of S.en){const dx=e.x-S.px,dy=e.y-S.py,al=dx*cx+dy*cy;if(al>0&&al<len&&Math.abs(dx*cy-dy*cx)<e.r+14)damage(e,dmg,POW.ine.c,'ine',6)}});som('lamina_golpe','arHit')}}
      const il=L('ilu');if(il){S.orbit+=dt*(il>=5?3.6:2.4);const n=il>=5?4:il>=4?3:il>=2?2:1,R=(il>=3?92:68)*(1+.25*EV('ilu')),sz=(S.syn.paradoxo?16:11)*(1+.3*EV('ilu'));
        for(let i=0;i<n;i++){const a=S.orbit+i*TAU/n,cx=S.px+Math.cos(a)*R,cy=S.py+Math.sin(a)*R;
          for(const e of S.en)if(e.hp>0&&(e.x-cx)**2+(e.y-cy)**2<(e.r+sz)**2){damage(e,(S.syn.paradoxo?56:28)*(1+.7*EV('ilu'))*dt,POW.ilu.c,'ilu');if(S.syn.jardim){e.psnT=2;e.psn=6}}}}
      const fe=L('fe');if(fe){const R=aura();for(const e of S.en)if(e.hp>0&&(e.x-S.px)**2+(e.y-S.py)**2<(R+e.r)**2)damage(e,(fe>=4?16:9)*(1+.8*EV('fe'))*dt,POW.fe.c,'fe');
        if(S.shield<=0){S.shield-=dt;if(S.shield<-(fe>=3?9:14))S.shield=1}
        if(S.syn.bosque)S.hp=Math.min(S.max,S.hp+1.6*dt)}
    }
    const aura=()=>{const f=L('fe');return f?(f>=5?105:f>=2?78:58)*(1+.3*EV('fe')):0};
    function step(dt){
      if(S.over||S.choose||mgNow()<C.t0)return;
      dt=Math.min(dt,.05);S.t+=dt;if(S.msgT>0)S.msgT-=dt;if(S.inv>0)S.inv-=dt;
      let mx=0,my=0;if(keys.KeyA||keys.ArrowLeft)mx--;if(keys.KeyD||keys.ArrowRight)mx++;if(keys.KeyW||keys.ArrowUp)my--;if(keys.KeyS||keys.ArrowDown)my++;
      if(stick){mx=(stick.x-stick.ox)/46;my=(stick.y-stick.oy)/46;if(Math.hypot(mx,my)<.15)mx=my=0}
      const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
      if(m>.1)S.face=Math.atan2(my,mx);
      S.px=Math.max(14,Math.min(AW-14,S.px+mx*S.spd*dt));S.py=Math.max(14,Math.min(AH-14,S.py+my*S.spd*dt));
      S.spawn-=dt;if(S.spawn<=0&&S.en.length<MAXE){S.spawn=Math.max(.28,1.25-S.t/150)/hard;const n=1+Math.floor(S.t/45);
        for(let i=0;i<n&&S.en.length<MAXE;i++){const k=rnd(),kind=S.t>40&&k<.1?'bruto':S.t>18&&k<.38?'tulpa':'sombra';addEnemy(kind,...ring())}}
      S.boss-=dt;if(S.boss<=0){S.boss=60;addEnemy('chefe',...ring());say('Um chefe rompeu o Véu.',3);som('colapso','arBoss');GX.shake(1.6)}
      powers(dt);
      for(const e of S.en){
        if(e.hp<=0)continue;if(e.hit>0)e.hit-=dt;
        if(e.psnT>0){e.psnT-=dt;damage(e,e.psn*dt,POW.nat.c,'nat')}
        const dx=S.px-e.x,dy=S.py-e.y,d=Math.hypot(dx,dy)||1;
        e.x+=dx/d*e.v*dt;e.y+=dy/d*e.v*dt;
        if(d<e.r+11)hurt(e.d,NOME[e.kind]);
        if(e.kind==='chefe'){e.fire-=dt;/* 0,7 s antes, o chão avisa de onde o golpe sai */if(e.fire<.7&&!e.av){e.av=1;som('alerta_inimigo','arBoss')}if(e.fire<=0){e.fire=3;e.av=0;const n=10+Math.min(8,S.bosses*2);for(let i=0;i<n;i++){const a=i*TAU/n+S.t;S.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*120,vy:Math.sin(a)*120,t:4})}}}
      }
      /* afasta quem se empilha */
      for(let i=0;i<S.en.length;i++){const a=S.en[i];for(let j=i+1;j<Math.min(S.en.length,i+14);j++){const b=S.en[j],dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r,d2=dx*dx+dy*dy;if(d2>0&&d2<min*min){const d=Math.sqrt(d2),p=(min-d)*.25;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}}
      for(const s of S.shots){
        s.t-=dt;
        if(s.home){let tg=S.en.find(e=>e.id===s.home&&e.hp>0)||nearest(s.x,s.y);if(tg){s.home=tg.id;const a=Math.atan2(tg.y-s.y,tg.x-s.x);s.vx+=(Math.cos(a)*460-s.vx)*Math.min(1,dt*6);s.vy+=(Math.sin(a)*460-s.vy)*Math.min(1,dt*6)}}
        s.x+=s.vx*dt;s.y+=s.vy*dt;
        for(const e of S.en){if(e.hp>0&&(e.x-s.x)**2+(e.y-s.y)**2<(e.r+s.r)**2){damage(e,s.d,s.c,s.de,5);if(s.jump){const o=nearest(e.x,e.y,e);if(o){s.jump=0;s.home=o.id;break}}s.t=0;break}}
      }
      S.shots=S.shots.filter(s=>s.t>0);
      for(const z of S.zones){z.t-=dt;for(const e of S.en)if(e.hp>0&&(e.x-z.x)**2+(e.y-z.y)**2<(z.r+e.r)**2){damage(e,z.d*dt,z.c,'nat');e.psnT=1.5;e.psn=3}}
      S.zones=S.zones.filter(z=>z.t>0);
      for(const b of S.eb){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if((b.x-S.px)**2+(b.y-S.py)**2<15*15){hurt(12*hard,'o disparo do chefe');b.t=0}}
      S.eb=S.eb.filter(b=>b.t>0);
      S.en=S.en.filter(e=>e.hp>0);
      for(let i=S.orbs.length-1;i>=0;i--){const o=S.orbs[i],dx=S.px-o.x,dy=S.py-o.y,d=Math.hypot(dx,dy);
        if(d<90+P('ima')*45){o.x+=dx/(d||1)*300*dt;o.y+=dy/(d||1)*300*dt}
        if(d<18){S.orbs.splice(i,1);if(o.bau){som('moeda','arBau');S.hp=Math.min(S.max,S.hp+20);if(!S.choose)offer();continue}S.xp+=o.v;const ag=performance.now();S.sobe=ag-(S.pego||0)<700?Math.min(12,(S.sobe||0)+1):0;S.pego=ag;if(!GX.tone(S.sobe,{type:'sine',base:660,gain:.028}))fx5('arOrb')}}
      S.fx=S.fx.filter(f=>(f.t-=dt)>0);for(const q of S.num)if(q.t>0){q.t-=dt;q.y-=34*dt}
      S.anda=m>.1?(S.anda||0)+dt:0;
      if(S.xp>=S.need&&!S.over&&!S.choose){S.xp-=S.need;S.lv++;S.need=Math.round(6+S.lv*4.5);offer()}
    }
    /* ---------- desenho ---------- */
    const cards=()=>{const ret=VIS.id==='retrato',w=ret?440:236,h=ret?146:300;return[0,1,2].map(i=>ret?{x:20,y:118+i*(h+12),w,h}:{x:26+i*(w+20),y:112,w,h})};
    /* bichos e chão pintados uma vez */
    const bicho=(k,cor)=>GX.bake('ar:b:'+k+cor,120,120,(g,w,h,r)=>{const m=60;g.translate(m,m);
      if(k==='sombra'){const q=g.createRadialGradient(0,-4,4,0,0,46);q.addColorStop(0,'#8a78c4');q.addColorStop(.6,'#4b3f7a');q.addColorStop(1,'rgba(40,30,70,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,46,0,TAU);g.fill();g.fillStyle='#2b2350';g.beginPath();g.moveTo(-26,-8);g.quadraticCurveTo(-24,-34,0,-34);g.quadraticCurveTo(24,-34,26,-8);g.lineTo(28,26);for(let i=0;i<4;i++)g.quadraticCurveTo(21-i*14,38-(i%2)*16,14-i*14,24);g.closePath();g.fill();g.fillStyle='#f0e8ff';g.beginPath();g.ellipse(-9,-10,5,7,0,0,TAU);g.ellipse(9,-10,5,7,0,0,TAU);g.fill()}
      else if(k==='tulpa'){g.fillStyle='#5a1f45';for(let i=0;i<7;i++){const a=i*TAU/7,b=a+.36;g.beginPath();g.moveTo(Math.cos(a-.3)*18,Math.sin(a-.3)*18);g.lineTo(Math.cos(a)*50,Math.sin(a)*50);g.lineTo(Math.cos(b)*18,Math.sin(b)*18);g.fill()}g.fillStyle='#e07ab8';g.beginPath();g.arc(0,0,25,0,TAU);g.fill();g.fillStyle='#ffd3ee';g.beginPath();g.arc(-6,-8,8,0,TAU);g.fill();g.fillStyle='#2a0a1e';g.beginPath();g.arc(2,2,9,0,TAU);g.fill();g.fillStyle='#fff';g.fillRect(-1,-3,4,4)}
      else if(k==='bruto'){g.fillStyle='#4e2a26';rr21(g,-40,-34,80,72,16);g.fill();g.fillStyle='#8a4a40';rr21(g,-36,-36,72,60,14);g.fill();g.strokeStyle='#4e2a26';g.lineWidth=4;g.beginPath();g.moveTo(-20,-36);g.lineTo(-8,-10);g.lineTo(-18,10);g.moveTo(16,-34);g.lineTo(22,-4);g.stroke();g.fillStyle='#ffcf6b';g.fillRect(-20,-12,12,7);g.fillRect(8,-12,12,7);g.fillStyle='#6a3630';rr21(g,-50,-4,18,34,8);g.fill();rr21(g,32,-4,18,34,8);g.fill()}
      else{g.fillStyle=GX.shade(cor,-.72);for(let i=0;i<9;i++){const a=i*TAU/9;g.beginPath();g.moveTo(Math.cos(a-.28)*34,Math.sin(a-.28)*34);g.lineTo(Math.cos(a)*57,Math.sin(a)*57);g.lineTo(Math.cos(a+.28)*34,Math.sin(a+.28)*34);g.fill()}g.fillStyle=GX.shade(cor,-.45);g.beginPath();g.arc(0,0,42,0,TAU);g.fill();g.fillStyle=GX.shade(cor,-.1);g.beginPath();g.arc(0,-4,34,0,TAU);g.fill();GX.icon(g,GX.el.find(e=>e.col===cor)?.ico||'olho',0,-4,44,GX.shade(cor,-.75));g.strokeStyle=cor;g.lineWidth=3;g.beginPath();g.arc(0,0,42,0,TAU);g.stroke()}},{s:1});
    const chao=b=>ART?.img('bio'+b)||GX.bake('ar:c:'+b,240,240,(g,w,h,r)=>{const[a,c,d]=BIO[b];g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?a:c;rr21(g,i*60+1.5,j*60+1.5,57,57,5);g.fill();if(r()<.3){g.strokeStyle=d;g.lineWidth=1.5;g.beginPath();const X=i*60+10+r()*30,Y=j*60+10+r()*30;g.moveTo(X,Y);g.lineTo(X+12,Y+8);g.lineTo(X+8,Y+20);g.stroke()}}
      g.fillStyle=d;for(let i=0;i<9;i++){const X=r()*w,Y=r()*h;if(b===0){g.beginPath();g.ellipse(X,Y,5,2.2,r()*3,0,TAU);g.fill()}else if(b===3){g.beginPath();g.arc(X,Y,1+r()*3,0,TAU);g.stroke()}else g.fillRect(X,Y,3,3)}},{s:1});
    const PIL=[[180,220],[820,260],[500,480],[230,760],[790,820],[480,1040],[120,1080],[900,560]];
    const pilar=b=>ART?.img('pilar'+b)||GX.bake('ar:p:'+b,60,90,g=>{const d=BIO[b][2];g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(30,78,27,9,0,0,TAU);g.fill();g.fillStyle=GX.shade(d,-.2);g.fillRect(12,22,36,54);g.fillStyle=GX.shade(d,.15);g.fillRect(12,22,9,54);g.fillStyle=GX.shade(d,.3);g.beginPath();g.ellipse(30,22,22,8,0,0,TAU);g.fill();g.fillStyle=GX.shade(d,-.35);g.fillRect(8,70,44,8)},{s:1.5});
    function draw(x){
      const now=performance.now(),W=VIS.W,H=VIS.H,[cx,cy]=cam(),bio=S.bosses%5,vivo=calm()?0:now/1000;
      x.fillStyle='#07060c';x.fillRect(0,0,W,H);
      x.save();x.translate(-cx,-cy);const tl=chao(bio);
      for(let gx=Math.floor(cx/240)*240;gx<Math.min(AW,cx+W);gx+=240)for(let gy=Math.floor(cy/240)*240;gy<Math.min(AH,cy+H);gy+=240){const w=Math.min(240,AW-gx),h=Math.min(240,AH-gy);if(w>0&&h>0)x.drawImage(tl,0,0,w,h,gx,gy,w,h)}
      x.strokeStyle=BIO[bio][2];x.lineWidth=10;x.strokeRect(-5,-5,AW+10,AH+10);
      const fora=(X,Y,m)=>X<cx-m||X>cx+W+m||Y<cy-m||Y>cy+H+m;
      PIL.forEach(([X,Y])=>{if(!fora(X,Y,60))GX.draw(x,pilar(bio),X,Y,{ay:.86})});
      S.zones.forEach(z=>{x.globalAlpha=Math.min(.42,z.t*.4);x.fillStyle=z.c;x.beginPath();x.arc(z.x,z.y,z.r,0,TAU);x.fill();x.globalAlpha=Math.min(1,z.t);x.strokeStyle='#d6ffe2';x.lineWidth=2.5;for(let i=0;i<6;i++){const a=i*TAU/6+z.x;x.beginPath();x.moveTo(z.x,z.y);x.quadraticCurveTo(z.x+Math.cos(a+.6)*z.r*.6,z.y+Math.sin(a+.6)*z.r*.6,z.x+Math.cos(a)*z.r,z.y+Math.sin(a)*z.r);x.stroke()}x.globalAlpha=1});
      if(L('fe')){const R=aura();x.fillStyle=GX.rgba(POW.fe.c,.14);x.beginPath();x.arc(S.px,S.py,R,0,TAU);x.fill();x.strokeStyle=GX.rgba(POW.fe.c,.7);x.lineWidth=EV('fe')?4:2;x.stroke()}
      S.orbs.forEach(o=>{if(fora(o.x,o.y,20))return;if(o.bau){const y=o.y+Math.sin(vivo*3)*3;x.fillStyle='#5a3a1a';rr21(x,o.x-16,y-10,32,22,4);x.fill();x.fillStyle='#ffd36b';x.fillRect(o.x-16,y-3,32,4);x.fillRect(o.x-4,y-5,8,9);return}
        x.fillStyle=o.v>1?'#ffd36b':'#bff4ff';x.beginPath();x.moveTo(o.x,o.y-6);x.lineTo(o.x+5,o.y);x.lineTo(o.x,o.y+6);x.lineTo(o.x-5,o.y);x.fill()});
      /* aviso do golpe do chefe */
      S.en.forEach(e=>{if(e.av){const k=1-Math.max(0,e.fire)/.7;x.strokeStyle='rgba(255,120,100,.9)';x.lineWidth=3;x.setLineDash([10,7]);x.beginPath();x.arc(e.x,e.y,e.r+18+k*52,0,TAU);x.stroke();x.setLineDash([]);x.fillStyle=`rgba(255,90,70,${.1+.16*k})`;x.fill()}});
      S.en.forEach(e=>{if(fora(e.x,e.y,60))return;
        const im=bicho(e.kind,e.kind==='chefe'?GX.el[(e.id+3)%5].col:''),z=e.r*2.75,b=calm()?0:Math.sin(vivo*(e.kind==='tulpa'?9:5)+e.id),rot=e.kind==='tulpa'?vivo*2+e.id:b*.07;
        GX.shadow(x,e.x,e.y+e.r*.95,e.r*2,{alpha:.3});GX.draw(x,e.hit>0?GX.tint(im,'#ffffff',.85):im,e.x,e.y+(e.kind==='sombra'?b*2:0),{w:z,h:z*(1+b*.05),rot});
        if(e.kind==='chefe'||e.kind==='bruto'){x.fillStyle='rgba(10,6,12,.8)';x.fillRect(e.x-e.r,e.y-e.r-15,e.r*2,6);x.fillStyle='#ff8a7a';x.fillRect(e.x-e.r,e.y-e.r-15,e.r*2*Math.max(0,e.hp/e.max),6)}});
      S.eb.forEach(b=>{x.fillStyle='#ff6a5a';x.beginPath();x.arc(b.x,b.y,7,0,TAU);x.fill();x.fillStyle='#ffe1d6';x.beginPath();x.arc(b.x,b.y,3,0,TAU);x.fill()});
      S.shots.forEach(s=>{if(s.home){x.strokeStyle=GX.rgba(s.c,.5);x.lineWidth=s.r*.7;x.lineCap='round';x.beginPath();x.moveTo(s.x,s.y);x.lineTo(s.x-s.vx*.06,s.y-s.vy*.06);x.stroke()}x.fillStyle=s.c;x.beginPath();x.arc(s.x,s.y,s.r,0,TAU);x.fill()});
      const il=L('ilu');if(il){const n=il>=5?4:il>=4?3:il>=2?2:1,R=(il>=3?92:68)*(1+.25*EV('ilu')),me=C.players.find(p=>p.u===C.me),z=(S.syn.paradoxo?40:30)*(1+.3*EV('ilu'));for(let i=0;i<n;i++){const a=S.orbit+i*TAU/n,ix=S.px+Math.cos(a)*R,iy=S.py+Math.sin(a)*R;GX.glow(x,ix,iy,z*.7,POW.ilu.c,.5);mgCat(x,me?me.c:-1,ix,iy,z,'',{alpha:.7,flip:Math.cos(a)<0})}}
      S.fx.forEach(f=>{if(f.line){const k=Math.max(0,f.t*4);x.globalAlpha=Math.min(1,k);x.strokeStyle=POW.ine.c;x.lineWidth=16*k;x.lineCap='round';x.beginPath();x.moveTo(f.x,f.y);x.lineTo(f.x+f.line[0],f.y+f.line[1]);x.stroke();x.strokeStyle='#fff';x.lineWidth=4*k;x.stroke()}
        else{const k=1-f.t/.35;x.globalAlpha=1-k;x.strokeStyle=f.c;x.lineWidth=3;x.beginPath();x.arc(f.x,f.y,f.r*(1+k*1.2),0,TAU);x.stroke();if(!calm()){x.fillStyle=f.c;for(let i=0;i<(f.k==='bruto'?8:5);i++){const a=f.s+i*TAU/5,d=f.r*(.4+k*1.9),z=(f.k==='bruto'?6:4)*(1-k);x.fillRect(f.x+Math.cos(a)*d-z/2,f.y+Math.sin(a)*d-z/2,z,z)}}}x.globalAlpha=1});
      /* o Desperto */
      const me=C.players.find(p=>p.u===C.me),pula=S.anda&&!calm()?Math.abs(Math.sin(S.anda*11))*4:0;GX.shadow(x,S.px,S.py+17,28,{alt:pula});
      if(!(S.inv>0&&!S.choose&&Math.floor(now/80)%2))mgCat(x,me?me.c:0,S.px,S.py-pula,42,'',{flip:Math.cos(S.face)<0});
      if(L('fe')&&S.shield>0){x.strokeStyle='#ffeeb8';x.lineWidth=3;x.beginPath();x.arc(S.px,S.py,26,0,TAU);x.stroke()}
      x.fillStyle='rgba(8,5,12,.75)';x.fillRect(S.px-22,S.py+25,44,6);x.fillStyle=S.hp<30?'#ff7a6a':'#8df0b4';x.fillRect(S.px-21,S.py+26,42*Math.max(0,S.hp/S.max),4);
      for(const q of S.num)if(q.t>0){x.globalAlpha=Math.min(1,q.t*3);GX.hud.text(x,String(q.v),q.x,q.y,{size:q.g?21:15,al:'center',col:q.g?'#ffd36b':'#fff',min:q.g?14:11})}x.globalAlpha=1;
      x.restore();
      /* Essência para o próximo nível, no alto; poderes e passivas embaixo dela */
      x.fillStyle='rgba(8,5,12,.75)';x.fillRect(0,0,W,12);x.fillStyle='#bff4ff';x.fillRect(0,0,W*Math.min(1,S.xp/S.need),12);
      GX.hud.text(x,'Nível '+S.lv,12,30,{size:16});
      let qx=W-22;PK.filter(L).forEach(k=>{x.fillStyle=EV(k)?'#ffd36b':'rgba(8,5,12,.78)';x.beginPath();x.arc(qx,32,16,0,TAU);x.fill();GX.icon(x,POW[k].ico,qx,30,17,EV(k)?'#1b1424':POW[k].c);if(!EV(k))GX.hud.text(x,String(L(k)),qx+10,43,{size:13,al:'center'});qx-=38});
      if(stick){x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=3;x.beginPath();x.arc(stick.ox,stick.oy,50,0,TAU);x.stroke();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(stick.x,stick.y,20,0,TAU);x.fill()}
      if(S.msgT>0&&!S.choose){const t=Math.min(1,S.msgT*2);x.globalAlpha=t;x.fillStyle='rgba(8,5,12,.78)';rr21(x,W/2-Math.min(W-28,460)/2,56,Math.min(W-28,460),48,8);x.fill();GX.linhas(x,S.msg,W/2,58,W-52,{size:16,min:12,al:'center',col:'#ffe3a0',max:2,lh:1.3});x.globalAlpha=1}
      if(S.choose){
        x.fillStyle='rgba(8,5,12,.86)';x.fillRect(0,0,W,H);
        GX.hud.text(x,`Nível ${S.lv}: escolha uma carta`,W/2,64,{size:24,al:'center',col:'#fff',max:W-30,stroke:0});
        const ret=VIS.id==='retrato',en=calm()?1:GX.sai((now-(S.abriu||0))/320);
        cards().forEach((q,i)=>{const id=S.choose[i],ev=id.startsWith('evo:'),k=ev?id.slice(4):id,p=POW[k]||EXTRA[k],pw=!!POW[k],sel=S.sel===i,Y=q.y+(1-en)*(30+i*20);x.globalAlpha=en;
          x.fillStyle=ev?'#4a3a12':sel?'#342a4a':'#221a33';rr21(x,q.x,Y,q.w,q.h,10);x.fill();x.strokeStyle=sel||ev?'#ffd36b':'rgba(244,234,214,.25)';x.lineWidth=sel?3.5:1.5;x.stroke();
          const ix=ret?q.x+48:q.x+q.w/2,iy=ret?Y+q.h/2:Y+56;x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.arc(ix,iy,32,0,TAU);x.fill();GX.icon(x,p.ico,ix,iy,38,p.c);
          const tx=ret?q.x+94:q.x+18,tw=ret?q.w-108:q.w-36,ty=ret?Y+26:Y+110;
          GX.hud.text(x,ev?EVO[k][1]:p.n,tx,ty,{size:19,stroke:0,max:tw});
          GX.hud.text(x,ev?`Evolução de ${p.n}`:pw?`${p.e}, nível ${L(k)+1} de ${MAXLV}`:k==='vida'?'Agora':`Passiva, nível ${P(k)+1} de ${p.max}`,tx,ty+23,{size:14,col:'#d8cce6',w:500,stroke:0,max:tw});
          const hh=GX.linhas(x,ev?EVO[k][2]:pw?p.d[L(k)]:p.d,tx,ty+36,tw,{size:15,min:12,col:'#f4ead6',max:ret?2:5});
          const dica=ev?'':pw&&L(k)>=3?`Evolui com ${EXTRA[EVO[k][0]].n}${P(EVO[k][0])?', que você já tem':''}.`:!pw&&k!=='vida'&&PK.some(z=>EVO[z][0]===k&&L(z)>=3)?`Abre a evolução de ${POW[PK.find(z=>EVO[z][0]===k&&L(z)>=3)].n}.`:'';
          if(dica)GX.linhas(x,dica,tx,ty+38+hh,tw,{size:13.5,min:11.5,col:'#ffd36b',max:3});
          if(!touch12())GX.hud.text(x,String(i+1),q.x+q.w-16,Y+18,{size:14,al:'right',col:'#d8cce6',stroke:0});x.globalAlpha=1});
        const near=SYN.filter(([id,[a,b]])=>!S.syn[id]&&(L(a)>=2||L(b)>=2)).slice(0,2);
        near.forEach(([,[a,b],n],i)=>GX.hud.text(x,`${POW[a].e} 3 e ${POW[b].e} 3 despertam ${n}`,W/2,(ret?610:450)+i*24,{size:15,al:'center',col:'#e6dcf5',w:500,stroke:0,max:W-30}));
      }
    }
    const KEEP=['t','px','py','hp','max','spd','mult','lv','xp','need','kills','bosses','score','pow','syn','en','orbs','spawn','boss','cd','shield','choose','nid','pas','evo','dm'];
    return{
      g60intro:{title:'Arena Elemental',sub:'Sobreviva e desperte os Elementos',acc:'#a98bff'},
      state:()=>S,reward:()=>S.rw,
      key(code,down){keys[code]=down;if(!down||!S.choose)return;
        const n=/^Digit([1-3])$/.exec(code);if(n)take(+n[1]-1);else if(code==='ArrowUp'||code==='KeyW')S.sel=(S.sel+2)%3;else if(code==='ArrowDown'||code==='KeyS')S.sel=(S.sel+1)%3;else if(code==='Enter'||code==='Space')take(S.sel)},
      ptr(t,x,y,e){
        if(S.choose){if(t==='down'){const i=cards().findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(i>=0)take(i)}else if(t==='move'){const i=cards().findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(i>=0)S.sel=i}return}
        const id=e?e.pointerId:0;
        if(t==='down')stick={id,ox:x,oy:y,x,y};
        else if(stick&&stick.id===id){if(t==='move'){stick.x=x;stick.y=y;const dx=x-stick.ox,dy=y-stick.oy,m=Math.hypot(dx,dy);if(m>55){stick.ox=x-dx/m*55;stick.oy=y-dy/m*55}}else if(t==='up')stick=null}},
      step(dt){ART?.ambiente(!S.over&&!MG.over);step(dt);
        C.hud(GX.chips([{icon:'coracao',label:'Vida',value:Math.ceil(S.hp)+' de '+S.max,tone:S.hp<30?'bad':''},{icon:'relogio',label:'Tempo',value:Math.floor(S.t/60)+':'+('0'+Math.floor(S.t%60)).slice(-2)},{icon:'coroa',label:'Chefe em',value:Math.max(0,Math.ceil(S.boss))+' s'},{icon:'caveira',label:'Abates',value:S.kills}]))},
      msg(){},left(){},draw,
      getState(){if(S.over)return null;const o={};KEEP.forEach(k=>o[k]=S[k]);return JSON.parse(JSON.stringify(o))},
      restoreState(o){if(!o||typeof o!=='object'||!Array.isArray(o.en))return false;KEEP.forEach(k=>{if(o[k]!==undefined)S[k]=o[k]});['pas','evo','dm'].forEach(k=>{if(!S[k]||typeof S[k]!=='object')S[k]={}});if(S.choose&&!S.choose.every(k=>POW[k]||EXTRA[k]||POW[String(k).slice(4)]))S.choose=null;S.num=[];S.shots=[];S.eb=[];S.zones=[];S.fx=[];S.inv=2.5;say('Memória recuperada. Você tem um instante de proteção.',3);return true},
      end(){S.over=true;stick=null;ART?.fim()}
    };
  }
  defineArcadeGame('arena',{name:'Arena Elemental',short:'Arena',ico:'🌀',status:'ready',make:arena,modes:['solo'],max:1,rec:true,unit:'pts',W:480,H:640,pad:'',
    solo:'🎯 Sobreviver às ondas',
    desc:'Seu Desperto ataca sozinho contra hordas de sombras e Tulpas. Recolha Essência, escolha cartas dos 5 Elementos, desperte sinergias e enfrente um chefe a cada minuto.',
    rule:'Mova-se para não ser tocado e para recolher as Essências. A cada nível, escolha 1 de 3 cartas. Dois Elementos no nível 3 podem despertar uma sinergia, e um poder no máximo evolui com a passiva certa. Chefe derrotado deixa um baú. A partida acaba quando a vida chega a zero.',
    keys:'WASD ou setas movem · 1 a 3 escolhem a carta',touch:'Arraste em qualquer lugar da tela para mover · toque na carta',
    setup:{def:()=>({}),intro:()=>'Um chefe chega a cada 60 segundos. A dificuldade do jogo muda a força das ondas.',fields:()=>[],sum:()=>'Os ataques são automáticos: cuide só de se mover.'}});
  console.info('[Tulpa] Arena Elemental carregada');
})();
