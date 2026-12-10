/* ===================================================================
   TULPA · ARCADE · 📼 SINAL DE INTERFERÊNCIA (id: sinal)
   Sob demanda (js/60d). IIFE, sem globais. Cabine de vigilância da
   D.S.I. em 1990: troque entre câmera, EMF, osciloscópio e UV, junte
   indícios, desligue tudo quando a estática subir, feche a porta de
   contenção sem acabar com a bateria e carimbe a entidade certa.
   Só solo. Estado completo em getState/restoreState (Guarda-Memória).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcSinal)return;window.__arcSinal=true;
  const W=480,H=640,TAU=Math.PI*2,ROUNDS=6;
  const EV={orb:{n:'Orbes',g:'✨'},fig:{n:'Figura',g:'👤'},emf:{n:'EMF 5',g:'📟'},freq:{n:'Frequência',g:'〰'},uv:{n:'Pegadas UV',g:'👣'}};
  const ENT=[
    {k:'eco',n:'Eco Residual',g:'🔁',ev:['freq','emf','orb']},
    {k:'som',n:'Sombra Faminta',g:'🌑',ev:['fig','uv','emf']},
    {k:'pof',n:'Pofênico',g:'▣',ev:['freq','uv','fig']},
    {k:'vig',n:'Vigia Sem Rosto',g:'👁',ev:['orb','fig','emf']},
    {k:'sus',n:'Sussurrante',g:'🌫',ev:['orb','uv','freq']}];
  const ROOM=['Sala','Quarto','Porão','Corredor'];
  const TOOL=[{k:'cam',n:'Câmera',g:'📹',reads:['orb','fig'],cost:.5},{k:'emf',n:'EMF',g:'📟',reads:['emf'],cost:.35},
    {k:'osc',n:'Oscilos.',g:'〰',reads:['freq'],cost:.35},{k:'uv',n:'UV',g:'🔦',reads:['uv'],cost:.8}];
  const NEW=[['si_primeiro','📼','Arquivo Aberto','Identifique uma entidade no Sinal de Interferência.'],
    ['si_integro','🧠','Mente Blindada','Feche 3 casos sem perder nenhuma Lucidez.'],
    ['si_bateria','🔋','Reserva de Sobra','Carimbe um caso com pelo menos 60% de bateria.'],
    ['si_turno','🌅','Turno Completo','Sobreviva aos 6 casos da noite.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().si||{};
  Object.assign(PROG20,{si_primeiro:()=>[Math.min(1,pg().casos||0),1],si_integro:()=>[Math.min(3,pg().integro||0),3],si_bateria:()=>[pg().bat?1:0,1],si_turno:()=>[pg().turno?1:0,1]});
  const tally=f=>progPut38(q=>{q.si=q.si||{};f(q.si)});

  S5.siBlip=t=>o5('square',880,t,.05,{gain:.025,wet:.1});
  S5.siSwitch=t=>{n5(t,.04,{freq:2400,gain:.12,wet:.05});o5('square',160,t,.05,{gain:.03,wet:0})};
  S5.siKnock=t=>{[0,.22,.44].forEach(d=>{n5(t+d,.09,{freq:240,type:'lowpass',gain:.32,wet:.35});o5('sine',90,t+d,.1,{to:50,gain:.14,wet:.2})})};
  S5.siDoor=t=>{o5('sawtooth',140,t,.3,{to:60,gain:.05,wet:.4});n5(t+.28,.12,{freq:500,type:'lowpass',gain:.25,wet:.35})};
  S5.siHit=t=>{n5(t,.7,{freq:3000,to:200,gain:.28,wet:.5});o5('sawtooth',620,t,.6,{to:70,gain:.07,wet:.5})};
  S5.siStamp=t=>{n5(t,.08,{freq:300,type:'lowpass',gain:.35,wet:.3});o5('triangle',523,t+.12,.2,{gain:.05,wet:.5});o5('triangle',784,t+.24,.3,{gain:.05,wet:.5})};
  S5.siStatic=t=>n5(t,.12,{freq:5200,type:'highpass',gain:.07,wet:.1});
  S5.siGeiger=t=>n5(t,.012,{freq:1800,gain:.16,wet:0});

  function sinal(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#6fe0a0'});
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)];
    const S={round:1,score:0,luc:3,lost:0,clean:0,bat:100,stat:0,ent:'eco',room:0,view:0,tool:null,door:false,found:{},obs:0,move:8,knock:0,nextKnock:20,
      dossier:false,sel:null,wrong:[],t:0,rt:0,over:false,rw:null,msg:'Caso 1: ligue um aparelho e procure indícios.',msgT:6,flash:0,tick:0,geiger:0};
    const ent=()=>ENT.find(e=>e.k===S.ent)||ENT[0];
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};
    const pace=()=>1+(S.round-1)*.14+gdi*.12;
    function newCase(){
      S.ent=pick(ENT).k;S.room=Math.floor(rnd()*4);S.found={};S.obs=0;S.wrong=[];S.sel=null;S.dossier=false;S.rt=0;S.lost=0;
      S.bat=100;S.stat=0;S.tool=null;S.door=false;S.knock=0;S.move=9/pace();S.nextKnock=(22-gdi*2)/pace()+rnd()*6;
    }
    newCase();
    function hurt(why){
      S.luc--;S.lost++;S.flash=.9;fx5('siHit');GX&&GX.impact&&GX.impact(W/2,160,{col:'#ff5d5d',force:2});say(why,3.5);
      if(S.luc<=0)end(false);
    }
    function end(won){
      if(S.over)return;S.over=true;S.tool=null;
      if(won){tally(q=>{q.turno=1});C.achieve?.('si_turno')}
      const cases=won?ROUNDS:S.round-1;
      S.rw={ob:Math.round(Math.min(90,cases*10+(won?20:0))*gdMul38(C.gd)),why:`${cases} caso${cases===1?'':'s'}`};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      C.finish({title:won?'🌅 Amanheceu. Turno encerrado.':'📼 O sinal se perdeu',rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:won}],unit:'pts',
        html:`<p>Casos resolvidos: <b>${cases}</b> de ${ROUNDS}.</p>`});
    }
    function stamp(){
      if(!S.sel||S.over)return;
      if(S.sel===S.ent){
        const bonus=Math.round(S.bat)*2+Math.max(0,Math.round(120-S.rt))*3+S.luc*50;
        S.score+=500+S.round*100+bonus;fx5('siStamp');GX&&GX.celebrate&&GX.celebrate(W/2,170,{col:'#6fe0a0'});
        tally(q=>{q.casos=(q.casos||0)+1});C.achieve?.('si_primeiro');
        if(!S.lost){S.clean++;tally(q=>{q.integro=Math.max(q.integro||0,S.clean)});if(S.clean>=3)C.achieve?.('si_integro')}
        if(S.bat>=60){tally(q=>{q.bat=1});C.achieve?.('si_bateria')}
        if(S.round>=ROUNDS){end(true);return}
        S.round++;newCase();say(`Carimbo certo. Caso ${S.round}: o sinal está mais agressivo.`,4);
      }else{
        S.wrong.push(S.sel);S.sel=null;S.dossier=false;hurt('Carimbo errado. Algo riu no rádio.');
      }
    }
    function setTool(k){if(S.over)return;if(S.bat<=0){say('Sem bateria.',2);fx5('error');return}S.tool=S.tool===k?null:k;S.obs=0;fx5('siSwitch')}
    function allOff(){S.tool=null;S.obs=0;fx5('siSwitch')}
    function door(){if(S.over)return;if(!S.door&&S.bat<=0){say('Sem bateria: a trava não fecha.',2);return}S.door=!S.door;fx5('siDoor')}
    function setView(i){if(S.over||i===S.view)return;S.view=i;S.obs=0;fx5('siStatic')}

    function step(dt){
      if(S.over||Date.now()<C.t0)return;
      S.t+=dt;S.rt+=dt;if(S.msgT>0)S.msgT-=dt;if(S.flash>0)S.flash-=dt;
      const tool=TOOL.find(q=>q.k===S.tool),here=S.view===S.room;
      /* bateria e estática reagem ao que está ligado */
      let drain=.12;if(tool)drain+=tool.cost*1.3;if(S.door)drain+=4.2;
      S.bat=Math.max(0,S.bat-drain*dt);
      if(S.bat<=0&&(S.tool||S.door)){S.tool=null;S.door=false;say('A bateria acabou. Os aparelhos apagaram.',3)}
      if(tool){S.stat+=(here?9+gdi*1.6:2.6)*pace()*.85*dt}else S.stat-=14*dt;
      S.stat=Math.max(0,Math.min(100,S.stat));
      if(S.stat>=100){S.stat=45;hurt('A entidade atravessou o aparelho ligado.');S.tool=null;S.move=.4}
      /* indícios */
      if(tool&&here){S.obs+=dt;if(S.obs>=1.6){tool.reads.forEach(k=>{if(ent().ev.includes(k)&&!S.found[k]){S.found[k]=1;fx5('siBlip');say('Indício anotado: '+EV[k].n+'.',2.5)}});S.obs=0}}else S.obs=0;
      if(tool&&tool.k==='emf'){S.geiger-=dt;if(S.geiger<=0){const hot=here&&ent().ev.includes('emf');S.geiger=hot?.07:here?.35:.9;fx5('siGeiger')}}
      /* a entidade muda de cômodo, preferindo fugir do que está sendo observado */
      S.move-=dt;if(S.move<=0){let r=Math.floor(rnd()*4);if(S.tool&&r===S.view&&rnd()<.4)r=(r+1+Math.floor(rnd()*3))%4;S.room=r;S.move=(7+rnd()*5)/pace()}
      /* batidas na cabine */
      if(S.knock>0){S.knock-=dt;if(S.knock<=0){if(S.door)say('A porta segurou. Passos se afastam.',2.5);else hurt('Algo entrou na cabine!');S.nextKnock=(18+rnd()*10-gdi*2)/pace()}}
      else{S.nextKnock-=dt;if(S.nextKnock<=0){S.knock=3.4-gdi*.3;fx5('siKnock');say('Batidas! Feche a porta de contenção!',3)}}
      S.tick-=dt;if(S.tick<=0){S.tick=S.stat>70?.18:.6;if(S.stat>45)fx5('siStatic')}
    }

    /* ---------- botões ---------- */
    const BTN=[];
    function btn(x,id,X,Y,w,h,label,{on=false,col='#6fe0a0',sub='',off=false,size=14}={}){
      BTN.push({id,x:X,y:Y,w,h});
      x.fillStyle=on?GX.rgba(col,.32):'#161b19';rr21(x,X,Y,w,h,9);x.fill();x.strokeStyle=on?col:off?'#2c3430':'#56685e';x.lineWidth=on?3:1.5;x.stroke();
      GX.hud.text(x,label,X+w/2,Y+h/2-(sub?7:0),{size,al:'center',col:off?'#66756c':'#eafff2',w:700,max:w-8});
      if(sub)GX.hud.text(x,sub,X+w/2,Y+h/2+11,{size:10,al:'center',col:on?'#fff':'#9db3a6',max:w-6});
    }
    function monitor(x,now){
      const X=12,Y=12,w=456,h=300,e=ent(),here=S.view===S.room;
      x.save();rr21(x,X,Y,w,h,16);x.clip();
      x.fillStyle='#04100a';x.fillRect(X,Y,w,h);
      const t=S.tool;
      if(!t){GX.hud.text(x,'SEM SINAL',W/2,Y+h/2-8,{size:26,al:'center',col:'#3f6b52',w:800});GX.hud.text(x,'Ligue um aparelho',W/2,Y+h/2+22,{size:13,al:'center',col:'#4c7a61'})}
      else if(t==='cam'||t==='uv'){
        /* o cômodo em linhas de fósforo */
        const col=t==='uv'?'rgba(150,110,255,.55)':'rgba(111,224,160,.4)';x.strokeStyle=col;x.lineWidth=2;
        x.strokeRect(X+90,Y+56,w-180,h-150);[[X,Y,X+90,Y+56],[X+w,Y,X+w-90,Y+56],[X,Y+h,X+90,Y+h-94],[X+w,Y+h,X+w-90,Y+h-94]].forEach(([a,b,c,d])=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()});
        const v=S.view;
        if(v===0){x.strokeRect(X+130,Y+150,150,56);x.strokeRect(X+310,Y+90,40,116)}
        else if(v===1){x.strokeRect(X+120,Y+160,130,46);x.strokeRect(X+250,Y+140,20,66);x.strokeRect(X+300,Y+80,50,60)}
        else if(v===2){for(let i=0;i<5;i++){x.strokeRect(X+110+i*14,Y+190-i*22,70,22)}x.strokeRect(X+300,Y+130,44,76)}
        else{for(let i=0;i<3;i++)x.strokeRect(X+140+i*70,Y+80,34,126)}
        if(here&&t==='cam'){
          if(e.ev.includes('orb'))for(let i=0;i<5;i++){const a=now/700+i*1.7,ox=X+w/2+Math.cos(a*(1+i*.13))*(60+i*22),oy=Y+130+Math.sin(a*1.4+i)*54;GX.glow(x,ox,oy,14,'#dfffee',.7);x.fillStyle='#fff';x.beginPath();x.arc(ox,oy,3,0,TAU);x.fill()}
          if(e.ev.includes('fig')&&(calm()||Math.sin(now/310)>.2)){x.fillStyle='rgba(8,0,0,.9)';const fx=X+w/2+Math.sin(now/1900)*90,fy=Y+210;x.beginPath();x.ellipse(fx,fy-96,17,20,0,0,TAU);x.fill();x.beginPath();x.moveTo(fx-24,fy);x.quadraticCurveTo(fx-30,fy-74,fx,fy-78);x.quadraticCurveTo(fx+30,fy-74,fx+24,fy);x.fill();x.fillStyle='#eafff2';x.fillRect(fx-8,fy-100,4,3);x.fillRect(fx+5,fy-100,4,3)}
        }
        if(t==='uv'){x.fillStyle='rgba(90,50,190,.18)';x.fillRect(X,Y,w,h);if(here&&e.ev.includes('uv'))for(let i=0;i<6;i++){const px=X+90+i*52,py=Y+250-i*13+(i%2)*18;x.fillStyle='rgba(190,255,120,.85)';x.beginPath();x.ellipse(px,py,8,13,.5,0,TAU);x.fill();[0,1,2].forEach(k=>{x.beginPath();x.arc(px-6+k*6,py-17,2.6,0,TAU);x.fill()})}}
      }else if(t==='emf'){
        const hot=here&&e.ev.includes('emf'),lvl=hot?5:here?2+(Math.sin(now/260)>0?1:0):1;
        for(let i=0;i<5;i++){const on=i<lvl;x.fillStyle=on?['#6fe0a0','#a8e05f','#e8d84a','#ff9a4a','#ff5d5d'][i]:'#12251b';rr21(x,X+66+i*68,Y+110,52,80,8);x.fill()}
        GX.hud.text(x,'EMF '+lvl,W/2,Y+240,{size:34,al:'center',col:lvl===5?'#ff7a7a':'#bff5d4',w:900});
      }else{
        x.strokeStyle='rgba(111,224,160,.18)';x.lineWidth=1;for(let i=1;i<8;i++){x.beginPath();x.moveTo(X+i*57,Y);x.lineTo(X+i*57,Y+h);x.stroke()}for(let i=1;i<6;i++){x.beginPath();x.moveTo(X,Y+i*50);x.lineTo(X+w,Y+i*50);x.stroke()}
        const voz=here&&e.ev.includes('freq');x.strokeStyle='#8dffc0';x.lineWidth=2.5;x.beginPath();
        for(let i=0;i<=w;i+=4){const ph=calm()?0:now/160,v=voz?Math.sin(i/22+ph)*52*Math.abs(Math.sin(i/90+ph/5))+Math.sin(i/6+ph*2)*12:(Math.sin(i*12.9+ph*7)*43758.5%1)*(here?16:7);i?x.lineTo(X+i,Y+150+v):x.moveTo(X+i,Y+150+v)}x.stroke();
        GX.hud.text(x,voz?'PADRÃO DE VOZ DETECTADO':'ruído de fundo',W/2,Y+270,{size:13,al:'center',col:voz?'#8dffc0':'#4c7a61'});
      }
      /* estática, linhas e vinheta do tubo */
      const n=Math.round(S.stat*(calm()?.6:2.2));for(let i=0;i<n;i++){x.fillStyle='rgba(220,255,235,'+(rnd()*.5)+')';x.fillRect(X+rnd()*w,Y+rnd()*h,1+rnd()*(S.stat>70?26:4),1.5)}
      x.fillStyle='rgba(0,0,0,.28)';for(let i=Y;i<Y+h;i+=4)x.fillRect(X,i,w,1.4);
      GX.hud.text(x,'● REC  '+ROOM[S.view].toUpperCase(),X+14,Y+18,{size:12,col:'#ff8a8a',w:700});
      GX.hud.text(x,'D.S.I. 1990  '+('0'+Math.floor(S.t/60)).slice(-2)+':'+('0'+Math.floor(S.t%60)).slice(-2),X+w-14,Y+18,{size:12,al:'right',col:'#9fe8bd'});
      if(S.obs>0){x.fillStyle='#8dffc0';x.fillRect(X+14,Y+h-12,(w-28)*Math.min(1,S.obs/1.6),4)}
      if(S.flash>0){x.fillStyle='rgba(255,40,40,'+Math.min(.6,S.flash*.6)+')';x.fillRect(X,Y,w,h)}
      x.restore();x.strokeStyle=S.knock>0?'#ff5d5d':'#2f3b34';x.lineWidth=S.knock>0?5:4;rr21(x,X,Y,w,h,16);x.stroke();
    }
    function dossier(x){
      x.fillStyle='#e9dcc0';rr21(x,16,16,448,466,10);x.fill();x.strokeStyle='#6b5537';x.lineWidth=3;x.stroke();
      GX.hud.text(x,'DOSSIÊ · CASO '+S.round,W/2,40,{size:18,al:'center',col:'#2c2010',w:900});
      GX.hud.text(x,'Anotados: '+(Object.keys(S.found).map(k=>EV[k].n).join(', ')||'nada ainda'),W/2,64,{size:12,al:'center',col:'#4a3a22',max:420});
      ENT.forEach((e,i)=>{const Y=80+i*66,sel=S.sel===e.k,bad=S.wrong.includes(e.k);BTN.push({id:'e:'+e.k,x:28,y:Y,w:424,h:58});
        x.fillStyle=sel?'#cfe8c8':'#f6ecd4';rr21(x,28,Y,424,58,8);x.fill();x.strokeStyle=sel?'#2f6b3a':'#b49a70';x.lineWidth=sel?3:1.5;x.stroke();
        GX.hud.text(x,(i+1)+'  '+e.g+'  '+e.n+(bad?'  ✗ descartado':''),42,Y+19,{size:15,col:bad?'#8a3a2a':'#241a0c',w:800,max:400});
        GX.hud.text(x,e.ev.map(k=>(S.found[k]?'☑ ':'☐ ')+EV[k].n).join('   '),42,Y+42,{size:12,col:'#4a3a22',max:400})});
      btn(x,'stamp',120,420,240,48,S.sel?'🔏 CARIMBAR':'Escolha uma entidade',{on:!!S.sel,col:'#c0392b',off:!S.sel});
    }
    function draw(x){
      BTN.length=0;const now=performance.now();
      x.fillStyle='#0b0f0d';x.fillRect(0,0,W,H);
      monitor(x,now);
      /* medidores */
      const bar=(X,label,v,col)=>{GX.hud.text(x,label+' '+Math.round(v)+'%',X,327,{size:11,col:'#cfe9da'});x.fillStyle='#16201b';x.fillRect(X,336,180,10);x.fillStyle=col;x.fillRect(X,336,1.8*Math.max(0,v),10)};
      bar(14,'🔋 Bateria',S.bat,S.bat<25?'#ff6a5a':'#6fe0a0');bar(210,'📶 Estática',S.stat,S.stat>70?'#ff6a5a':'#e8d84a');
      GX.hud.text(x,'🧠'.repeat(Math.max(0,S.luc))||'—',466,338,{size:18,al:'right'});
      ROOM.forEach((r,i)=>btn(x,'r:'+i,12+i*115,354,111,46,r,{on:S.view===i,col:'#8fc8ff'}));
      TOOL.forEach((t,i)=>btn(x,'t:'+t.k,12+i*92,406,88,56,t.g+' '+t.n,{on:S.tool===t.k,sub:'tecla '+(i+1),size:13}));
      btn(x,'off',380,406,88,56,'⏻ Tudo',{sub:'desligar (Q)',size:13});
      btn(x,'door',12,470,456,52,S.door?'🚪 Porta FECHADA — toque para abrir':'🚪 Fechar porta de contenção',{on:S.door||S.knock>0,col:S.knock>0&&!S.door?'#ff5d5d':'#e8b83c',sub:S.door?'gasta bateria':'espaço'});
      btn(x,'dos',12,528,456,52,S.dossier?'✕ Fechar dossiê':'🗂 Abrir dossiê e carimbar',{on:S.dossier,sub:Object.keys(S.found).length+' indício(s) · Enter'});
      GX.hud.text(x,S.msgT>0?S.msg:'Caso '+S.round+' de '+ROUNDS+' · '+S.score+' pts',W/2,606,{size:13,al:'center',col:S.msgT>0?'#ffe08a':'#9db3a6',max:W-24});
      if(S.dossier){const keep=BTN.splice(0).filter(b=>b.id==='dos');dossier(x);BTN.push(...keep)}
      GX.vignette&&GX.vignette(x,W,H,{a:.35});
    }
    function press(id){
      if(id.startsWith('r:'))setView(+id.slice(2));else if(id.startsWith('t:'))setTool(id.slice(2));else if(id==='off')allOff();else if(id==='door')door();
      else if(id==='dos'){S.dossier=!S.dossier;fx5('click')}else if(id.startsWith('e:')){S.sel=id.slice(2);fx5('click')}else if(id==='stamp')stamp();
    }
    const KEEP=['round','score','luc','lost','clean','bat','stat','ent','room','view','tool','door','found','move','knock','nextKnock','wrong','t','rt'];
    return{
      g60intro:{title:'Sinal de Interferência',sub:'Vigie, anote e carimbe a entidade certa',acc:'#6fe0a0'},
      state:()=>S,reward:()=>S.rw,
      next(){return{opt:{},label:'Novo turno'}},
      key(code,down){if(!down||S.over)return;
        const n=/^Digit([1-5])$/.exec(code);
        if(n){const i=+n[1]-1;if(S.dossier){S.sel=ENT[i].k;fx5('click')}else if(TOOL[i])setTool(TOOL[i].k)}
        else if(code==='KeyQ')allOff();else if(code==='Space'||code==='KeyF')door();else if(code==='Enter'){if(S.dossier&&S.sel)stamp();else{S.dossier=!S.dossier;fx5('click')}}
        else if(code==='Escape')S.dossier=false;else if(code==='ArrowLeft'||code==='KeyA')setView((S.view+3)%4);else if(code==='ArrowRight'||code==='KeyD')setView((S.view+1)%4)},
      ptr(t,x,y){if(t!=='down'||S.over)return;const b=BTN.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(b)press(b.id)},
      step(dt){step(dt);
        C.hud(GX.chips([{icon:'olho',label:'Caso',value:S.round+'/'+ROUNDS},{icon:'estrela',label:'Pontos',value:S.score,tone:'ok'},{icon:'espiral',label:'Lucidez',value:S.luc,tone:S.luc<=1?'bad':null}]))},
      msg(){},left(){},draw,
      getState(){if(S.over)return null;const o={};KEEP.forEach(k=>o[k]=S[k]);return JSON.parse(JSON.stringify(o))},
      restoreState(o){if(!o||typeof o!=='object'||!ENT.some(e=>e.k===o.ent))return false;KEEP.forEach(k=>{if(o[k]!==undefined)S[k]=o[k]});S.dossier=false;S.sel=null;S.obs=0;S.knock=0;S.tool=null;say('Memória recuperada: caso '+S.round+'.',3);return true},
      end(){S.over=true;S.tool=null}
    };
  }
  defineArcadeGame('sinal',{name:'Sinal de Interferência',short:'Interferência',ico:'📼',status:'ready',make:sinal,modes:['solo'],max:1,rec:true,unit:'pts',W,H,pad:'',
    solo:'🎯 Turno da noite',
    desc:'Cabine de vigilância da D.S.I. em 1990. Junte indícios com a câmera VHS, o EMF, o osciloscópio e a lanterna UV, sobreviva às batidas e carimbe a entidade certa.',
    rule:'A entidade só deixa indício no aparelho ligado, no cômodo onde ela está. Aparelhos ligados aumentam a estática: desligue antes de ela chegar a 100%. Quando ouvir batidas, feche a porta (ela gasta bateria). Com os indícios, abra o dossiê e carimbe. São 6 casos e 3 de Lucidez.',
    keys:'1–4 aparelhos · Q desliga · A/D ou setas trocam de cômodo · Espaço porta · Enter dossiê',touch:'Toque nos botões da cabine',
    setup:{def:()=>({}),intro:()=>'Turno de 6 casos. A dificuldade do jogo acelera a entidade e a estática.',fields:()=>[],sum:()=>'Use fones se quiser ouvir as batidas.'}});
  console.info('[Tulpa] Sinal de Interferência carregado');
})();
