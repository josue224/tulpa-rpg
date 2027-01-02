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
  const TAU=Math.PI*2,ROUNDS=6,pl=(n,a,b)=>`${n} ${n===1?a:b}`;
  const EV={orb:{n:'Orbes',g:'✨'},fig:{n:'Figura',g:'👤'},emf:{n:'EMF 5',g:'📟'},freq:{n:'Frequência',g:'〰'},uv:{n:'Pegadas UV',g:'👣'}};
  const ENT=[
    {k:'eco',n:'Eco Residual',g:'🔁',j:'o relógio da fita volta sozinho',ev:['freq','emf','orb']},
    {k:'som',n:'Sombra Faminta',g:'🌑',j:'a luz do cômodo cai quando ela está lá',ev:['fig','uv','emf']},
    {k:'pof',n:'Pofênico',g:'▣',j:'a imagem troca de cor por um instante',ev:['freq','uv','fig']},
    {k:'vig',n:'Vigia Sem Rosto',g:'👁',j:'a figura fica parada, de frente',ev:['orb','fig','emf']},
    {k:'sus',n:'Sussurrante',g:'🌫',j:'bate baixo na porta',ev:['orb','uv','freq']}];
  const ROOM=['Sala','Quarto','Porão','Corredor'];
  const TOOL=[{k:'cam',n:'Câmera',g:'📹',reads:['orb','fig'],cost:.5},{k:'emf',n:'EMF',g:'📟',reads:['emf'],cost:.35},
    {k:'osc',n:'Ondas',g:'〰',reads:['freq'],cost:.35},{k:'uv',n:'UV',g:'🔦',reads:['uv'],cost:.8}];
  /* do 2º caso em diante, cada um pode ter um problema próprio, dito na fita */
  const MOD={fraco:{n:'Gerador fraco',d:'a bateria começa em 70% e gasta mais.'},dobro:{n:'Batidas em dobro',d:'depois da primeira, vem outra logo em seguida.'},lenta:{n:'Fita lenta',d:'cada leitura demora mais.'},inquieta:{n:'Entidade inquieta',d:'ela troca de cômodo mais depressa.'}};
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
  S5.siKnockB=t=>{[0,.3].forEach(d=>{n5(t+d,.07,{freq:200,type:'lowpass',gain:.12,wet:.5})})};
  S5.siDoor=t=>{o5('sawtooth',140,t,.3,{to:60,gain:.05,wet:.4});n5(t+.28,.12,{freq:500,type:'lowpass',gain:.25,wet:.35})};
  S5.siHit=t=>{n5(t,.7,{freq:3000,to:200,gain:.28,wet:.5});o5('sawtooth',620,t,.6,{to:70,gain:.07,wet:.5})};
  S5.siStamp=t=>{n5(t,.08,{freq:300,type:'lowpass',gain:.35,wet:.3});o5('triangle',523,t+.12,.2,{gain:.05,wet:.5});o5('triangle',784,t+.24,.3,{gain:.05,wet:.5})};
  S5.siStatic=t=>n5(t,.12,{freq:5200,type:'highpass',gain:.07,wet:.1});
  S5.siGeiger=t=>n5(t,.012,{freq:1800,gain:.16,wet:0});

  function sinal(C){
    const MS=window.T3?.mesasArte?.cria('sinal')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#6fe0a0'});
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)];
    const S={round:1,score:0,luc:3,lost:0,clean:0,bat:100,stat:0,ent:'eco',room:0,view:0,tool:null,door:false,found:{},obs:0,move:8,knock:0,nextKnock:20,
      dossier:false,sel:null,wrong:[],risc:{},fichas:[],erros:0,mod:'',man:0,manT:0,gira:false,bis:0,t:0,rt:0,over:false,rw:null,msg:'Caso 1. Ligue um aparelho e procure indícios.',msgT:5,flash:0,tick:0,geiger:0};
    const ent=()=>ENT.find(e=>e.k===S.ent)||ENT[0];
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};
    const leitura=()=>S.mod==='lenta'?2.3:1.6,novato=!(pg().casos>0);
    /* o primeiro caso da pessoa ensina na hora em que a coisa acontece */
    function guia(){if(!novato||S.round>1)return'';const n=Object.keys(S.found).length;
      if(S.stat>60)return'A estática está alta. Desligue o aparelho antes que ela chegue a 100%.';if(n>=3)return'Três indícios apontam uma entidade só. Abra o dossiê e carimbe.';if(n)return'Um indício anotado. Troque de aparelho e procure os outros.';
      return S.tool?'Troque de cômodo até achar onde a estática sobe mais depressa: é lá que ela está.':'Ligue a câmera e olhe os quatro cômodos.'}
    const pace=()=>1+(S.round-1)*.14+gdi*.12;
    function newCase(){
      S.ent=pick(ENT).k;S.room=Math.floor(rnd()*4);S.found={};S.obs=0;S.wrong=[];S.sel=null;S.dossier=false;S.rt=0;S.lost=0;
      const mods=Object.keys(MOD);S.mod=S.round>1&&rnd()<.75?pick(mods):'';S.risc={};S.erros=0;S.man=0;S.manT=0;S.bis=0;
      S.bat=S.mod==='fraco'?70:100;S.stat=0;S.tool=null;S.door=false;S.knock=0;S.move=9/pace();S.nextKnock=(22-gdi*2)/pace()+rnd()*6;
    }
    newCase();
    function hurt(why){
      S.luc--;S.lost++;S.flash=.9;som('estatica','siHit');GX.vibra([40,40,80]);GX.impact(240,160,{col:'#ff5d5d',force:2});say(why,3.5);
      if(S.luc<=0)end(false);
    }
    function end(won){
      if(S.over)return;S.over=true;S.tool=null;
      if(won){tally(q=>{q.turno=1});C.achieve?.('si_turno')}
      const cases=won?ROUNDS:S.round-1;
      S.rw={ob:Math.round(Math.min(90,cases*10+(won?20:0))*gdMul38(C.gd)),why:`${cases} caso${cases===1?'':'s'}`};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      if(!won)S.fichas.push({n:ent().n,t:Math.round(S.rt),e:S.erros,g:'—'});
      C.finish({title:won?'Amanheceu. Turno encerrado':'O sinal se perdeu',rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:won}],unit:'pts',
        html:`<p>${pl(cases,'caso resolvido','casos resolvidos')} de ${ROUNDS}.${won?'':' Desta vez era '+esc(ent().n)+'.'}</p><table class="r38-t"><thead><tr><th>Entidade</th><th>Tempo</th><th>Erros</th><th>Nota</th></tr></thead><tbody>${S.fichas.map(f=>`<tr><td>${esc(f.n)}</td><td>${f.t} s</td><td>${f.e}</td><td>${f.g}</td></tr>`).join('')}</tbody></table>`});
    }
    function stamp(){
      if(!S.sel||S.over)return;
      if(S.sel===S.ent){
        const bonus=Math.round(S.bat)*2+Math.max(0,Math.round(120-S.rt))*3+S.luc*50;
        S.score+=500+S.round*100+bonus;som('carimbo','siStamp');GX.celebrate(240,170,{col:'#6fe0a0'});S.fichas.push({n:ent().n,t:Math.round(S.rt),e:S.erros,g:S.erros||S.lost?(S.erros>1?'C':'B'):S.rt<75?'A':'B'});
        tally(q=>{q.casos=(q.casos||0)+1});C.achieve?.('si_primeiro');
        if(!S.lost){S.clean++;tally(q=>{q.integro=Math.max(q.integro||0,S.clean)});if(S.clean>=3)C.achieve?.('si_integro')}
        if(S.bat>=60){tally(q=>{q.bat=1});C.achieve?.('si_bateria')}
        if(S.round>=ROUNDS){end(true);return}
        S.round++;newCase();say(`Carimbo certo. Caso ${S.round}${S.mod?`, ${MOD[S.mod].n.toLowerCase()}: ${MOD[S.mod].d}`:': ela está mais agressiva.'}`,5);
      }else{
        S.wrong.push(S.sel);S.erros++;S.sel=null;S.dossier=false;hurt('Carimbo errado. Algo riu no rádio.');
      }
    }
    function setTool(k){if(S.over)return;if(S.bat<=0){say('Sem bateria. Segure a manivela para recuperar um pouco.',3);som('ui_erro','error');return}S.tool=S.tool===k?null:k;S.obs=0;som('interruptor','siSwitch')}
    function allOff(){S.tool=null;S.obs=0;som('interruptor','siSwitch')}
    function door(){if(S.over)return;if(!S.door&&S.bat<=0){say('Sem bateria a trava não fecha. Segure a manivela.',3);return}S.door=!S.door;som(S.door?'porta_trancada':'porta_madeira','siDoor')}
    function setView(i){if(S.over||i===S.view)return;S.view=i;S.obs=0;fx5('siStatic')}

    function step(dt){
      if(S.over||mgNow()<C.t0)return;
      S.t+=dt;S.rt+=dt;if(S.msgT>0)S.msgT-=dt;if(S.flash>0)S.flash-=dt;
      const tool=TOOL.find(q=>q.k===S.tool),here=S.view===S.room;
      /* bateria e estática reagem ao que está ligado */
      let drain=.12;if(tool)drain+=tool.cost*1.3;if(S.door)drain+=4.2;if(S.mod==='fraco')drain*=1.25;
      S.bat=Math.max(0,S.bat-drain*dt);
      /* manivela: quatro segundos segurando devolvem 15%, uma vez por caso */
      if(S.gira&&!S.man){S.manT+=dt;if(S.manT>=4){S.man=1;S.gira=false;S.bat=Math.min(100,S.bat+15);som('energia','siBlip');say('A manivela rendeu 15% de bateria.',2.5)}}
      if(S.bat<=0&&(S.tool||S.door)){S.tool=null;S.door=false;say('A bateria acabou. Os aparelhos apagaram.',3)}
      if(tool){S.stat+=(here?9+gdi*1.6:2.6)*pace()*.85*dt}else S.stat-=14*dt;
      S.stat=Math.max(0,Math.min(100,S.stat));
      if(S.stat>=100){S.stat=45;hurt('A entidade atravessou o aparelho ligado.');S.tool=null;S.move=.4}
      /* indícios */
      if(tool&&here){S.obs+=dt;if(S.obs>=leitura()){tool.reads.forEach(k=>{if(ent().ev.includes(k)&&!S.found[k]){S.found[k]=1;som('jg_radar','siBlip');say('Indício anotado: '+EV[k].n+'.',2.5)}});S.obs=0}}else S.obs=0;
      if(tool&&tool.k==='emf'){S.geiger-=dt;if(S.geiger<=0){const hot=here&&ent().ev.includes('emf');S.geiger=hot?.07:here?.35:.9;fx5('siGeiger')}}
      /* a entidade muda de cômodo, preferindo fugir do que está sendo observado */
      S.move-=dt;if(S.move<=0){let r=Math.floor(rnd()*4);if(S.tool&&r===S.view&&rnd()<.4)r=(r+1+Math.floor(rnd()*3))%4;S.room=r;S.move=(7+rnd()*5)/pace()/(S.mod==='inquieta'?1.45:1)}
      /* batidas na cabine */
      if(S.knock>0){S.knock-=dt;if(S.knock<=0){if(S.door)say('A porta segurou. Passos se afastam.',2.5);else hurt('Algo entrou na cabine.');S.bis=S.mod==='dobro'&&!S.bis?1:0;S.nextKnock=S.bis?2.6:(18+rnd()*10-gdi*2)/pace()}}
      else{S.nextKnock-=dt;if(S.nextKnock<=0){S.knock=3.4-gdi*.3;fx5(S.ent==='sus'?'siKnockB':'siKnock');GX.vibra(S.ent==='sus'?20:[60,60,60]);say(S.ent==='sus'?'Alguém arranha a porta, bem baixo. Feche a porta.':'Batidas na cabine. Feche a porta.',3)}}
      S.tick-=dt;if(S.tick<=0){S.tick=S.stat>70?.18:.6;if(S.stat>45)fx5('siStatic')}
    }

    /* ---------- cabine: a tela e os botões mudam de lugar conforme o aparelho ---------- */
    const L=GX.palco({retrato:[480,744],paisagem:[904,560]});
    const lay=()=>L.id==='retrato'?{mon:[12,12,1],med:[14,324,218,16],sala:[12,364,112,50,4,2.7],ap:[12,420,88,60,5,4],porta:[12,488,456,60],dos:[12,556,296,58],man:[314,556,154,58],msg:[16,628,448,3],dossie:[10,10,460,470]}
      :{mon:[12,12,1.2],med:[14,384,264,20],sala:[576,14,154,52,2,6],ap:[576,134,101,64,3,6],porta:[576,282,314,66],dos:[576,356,190,64],man:[772,356,118,64],msg:[16,440,540,3],dossie:[8,8,556,544]};
    const BTN=[],bot=(x,id,X,Y,w,h,txt,o)=>{const b=GX.botao(x,{X,Y,w,h,txt,col:'#8dffc0',size:15,...o});BTN.push({id,...b});return b};
    const MX=456,MH=300;
    function monitor(x,now){
      const X=0,Y=0,w=MX,h=MH,W=MX,e=ent(),here=S.view===S.room,[ox,oy,z]=lay().mon,t=S.tool,perto=here&&!!t;
      x.save();x.translate(ox,oy);x.scale(z,z);x.save();rr21(x,X,Y,w,h,16);x.clip();
      x.fillStyle='#04100a';x.fillRect(X,Y,w,h);
      if(!t){GX.hud.text(x,'Sem sinal',W/2,h/2-8,{size:26,al:'center',col:'#a9cdb8',stroke:0});GX.hud.text(x,'Ligue um aparelho',W/2,h/2+22,{size:15,al:'center',col:'#a9cdb8',w:500,stroke:0})}
      else if(t==='cam'||t==='uv'){
        /* o cômodo em linhas de fósforo; o Pofênico troca a cor da imagem por um instante */
        const troca=perto&&e.k==='pof'&&(now%2600)<420,col=troca?'rgba(255,140,220,.75)':t==='uv'?'rgba(170,135,255,.7)':'rgba(111,224,160,.55)';x.strokeStyle=col;x.lineWidth=2;
        x.strokeRect(X+90,Y+56,w-180,h-150);[[X,Y,X+90,Y+56],[X+w,Y,X+w-90,Y+56],[X,Y+h,X+90,Y+h-94],[X+w,Y+h,X+w-90,Y+h-94]].forEach(([a,b,c,d])=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()});
        const v=S.view;
        if(v===0){x.strokeRect(X+130,Y+150,150,56);x.strokeRect(X+310,Y+90,40,116)}
        else if(v===1){x.strokeRect(X+120,Y+160,130,46);x.strokeRect(X+250,Y+140,20,66);x.strokeRect(X+300,Y+80,50,60)}
        else if(v===2){for(let i=0;i<5;i++){x.strokeRect(X+110+i*14,Y+190-i*22,70,22)}x.strokeRect(X+300,Y+130,44,76)}
        else{for(let i=0;i<3;i++)x.strokeRect(X+140+i*70,Y+80,34,126)}
        if(here&&t==='cam'){
          if(e.ev.includes('orb'))for(let i=0;i<5;i++){const a=now/700+i*1.7,qx=X+w/2+Math.cos(a*(1+i*.13))*(60+i*22),qy=Y+130+Math.sin(a*1.4+i)*54;GX.glow(x,qx,qy,14,'#dfffee',.7);x.fillStyle='#fff';x.beginPath();x.arc(qx,qy,3,0,TAU);x.fill()}
          /* a Vigia fica parada, de frente; as outras figuras vagam e piscam */
          const fixa=e.k==='vig';if(e.ev.includes('fig')&&(calm()||fixa||Math.sin(now/310)>.2)){x.fillStyle='rgba(8,0,0,.92)';const fx=X+w/2+(fixa?0:Math.sin(now/1900)*90),fy=Y+210;x.beginPath();x.ellipse(fx,fy-96,17,20,0,0,TAU);x.fill();x.beginPath();x.moveTo(fx-24,fy);x.quadraticCurveTo(fx-30,fy-74,fx,fy-78);x.quadraticCurveTo(fx+30,fy-74,fx+24,fy);x.fill();if(!fixa){x.fillStyle='#eafff2';x.fillRect(fx-8,fy-100,4,3);x.fillRect(fx+5,fy-100,4,3)}}
        }
        if(t==='uv'){x.fillStyle='rgba(90,50,190,.18)';x.fillRect(X,Y,w,h);if(here&&e.ev.includes('uv'))for(let i=0;i<6;i++){const px=X+90+i*52,py=Y+250-i*13+(i%2)*18;x.fillStyle='rgba(190,255,120,.85)';x.beginPath();x.ellipse(px,py,8,13,.5,0,TAU);x.fill();[0,1,2].forEach(k=>{x.beginPath();x.arc(px-6+k*6,py-17,2.6,0,TAU);x.fill()})}}
      }else if(t==='emf'){
        const hot=here&&e.ev.includes('emf'),lvl=hot?5:here?2+(Math.sin(now/260)>0?1:0):1;
        for(let i=0;i<5;i++){const on=i<lvl;x.fillStyle=on?['#6fe0a0','#a8e05f','#e8d84a','#ff9a4a','#ff5d5d'][i]:'#12251b';rr21(x,X+66+i*68,Y+110,52,80,8);x.fill()}
        GX.hud.text(x,'EMF '+lvl,W/2,Y+240,{size:34,al:'center',col:lvl===5?'#ffb0b0':'#d9ffe8',stroke:0});
      }else{
        x.strokeStyle='rgba(111,224,160,.18)';x.lineWidth=1;for(let i=1;i<8;i++){x.beginPath();x.moveTo(X+i*57,Y);x.lineTo(X+i*57,Y+h);x.stroke()}for(let i=1;i<6;i++){x.beginPath();x.moveTo(X,Y+i*50);x.lineTo(X+w,Y+i*50);x.stroke()}
        const voz=here&&e.ev.includes('freq');x.strokeStyle='#8dffc0';x.lineWidth=2.5;x.beginPath();
        for(let i=0;i<=w;i+=4){const ph=calm()?0:now/160,v=voz?Math.sin(i/22+ph)*52*Math.abs(Math.sin(i/90+ph/5))+Math.sin(i/6+ph*2)*12:(Math.sin(i*12.9+ph*7)*43758.5%1)*(here?16:7);i?x.lineTo(X+i,Y+150+v):x.moveTo(X+i,Y+150+v)}x.stroke();
        GX.hud.text(x,voz?'Parece uma voz':'Ruído de fundo',W/2,Y+268,{size:16,al:'center',col:voz?'#8dffc0':'#a9cdb8',stroke:0});
      }
      /* a Sombra Faminta come a luz do cômodo onde está */
      if(perto&&e.k==='som'){x.fillStyle='rgba(0,0,0,.45)';x.fillRect(X,Y,w,h)}
      const n=Math.round(S.stat*(calm()?.6:2.2));for(let i=0;i<n;i++){x.fillStyle='rgba(220,255,235,'+(rnd()*.5)+')';x.fillRect(X+rnd()*w,Y+rnd()*h,1+rnd()*(S.stat>70?26:4),1.5)}
      x.drawImage(GX.bake('si:lin',w,h,g=>{g.fillStyle='rgba(0,0,0,.26)';for(let i=0;i<h;i+=4)g.fillRect(0,i,w,1.4)}),X,Y,w,h);
      GX.hud.text(x,ROOM[S.view],X+30,Y+19,{size:16,col:'#ffc4c4'});x.fillStyle='#ff5d5d';if(calm()||now%1000<600){x.beginPath();x.arc(X+18,Y+19,5,0,TAU);x.fill()}
      /* o Eco Residual faz o relógio da fita voltar sozinho */
      const rl=Math.max(0,S.t-(perto&&e.k==='eco'?(now%1500<750?0:4):0));GX.hud.text(x,'1990, '+('0'+Math.floor(rl/60)).slice(-2)+':'+('0'+Math.floor(rl%60)).slice(-2),X+w-14,Y+19,{size:15,al:'right',col:'#c4f5d8',w:500});
      if(S.obs>0){x.fillStyle='#8dffc0';x.fillRect(X+14,Y+h-12,(w-28)*Math.min(1,S.obs/leitura()),5)}
      if(S.flash>0){x.fillStyle='rgba(255,40,40,'+Math.min(.6,S.flash*.6)+')';x.fillRect(X,Y,w,h)}
      x.restore();x.strokeStyle=S.knock>0?'#ff5d5d':'#3d4c43';x.lineWidth=S.knock>0?6:4;rr21(x,X,Y,w,h,16);x.stroke();x.restore();
    }
    function dossier(x){
      const[X,Y,w,h]=lay().dossie,ink='#241a0c',ink2='#4a3a22',rh=(h-128)/5;
      x.fillStyle='#e9dcc0';rr21(x,X,Y,w,h,8);x.fill();x.strokeStyle='#6b5537';x.lineWidth=3;x.stroke();
      GX.hud.text(x,'Dossiê do caso '+S.round,X+16,Y+24,{size:20,col:ink});
      GX.hud.text(x,'Anotados: '+(Object.keys(S.found).map(k=>EV[k].n).join(', ')||'nada ainda'),X+16,Y+49,{size:14,col:ink2,w:600,max:w-32});
      ENT.forEach((e,i)=>{const yy=Y+64+i*rh,sel=S.sel===e.k,bad=S.wrong.includes(e.k),risc=S.risc[e.k]||bad;BTN.push({id:'x:'+e.k,x:X+w-58,y:yy,w:46,h:rh-6},{id:'e:'+e.k,x:X+10,y:yy,w:w-72,h:rh-6});
        x.fillStyle=sel?'#cfe8c8':'#f6ecd4';rr21(x,X+10,yy,w-20,rh-6,6);x.fill();x.strokeStyle=sel?'#2f6b3a':'#b49a70';x.lineWidth=sel?3:1.5;x.stroke();
        x.globalAlpha=risc?.6:1;GX.hud.text(x,(touch12()?'':(i+1)+'. ')+e.n+(bad?', carimbo errado':''),X+20,yy+(rh>74?17:14),{size:17,col:ink,max:w-100});
        let px=X+20;const qy=rh>74?30:25;e.ev.forEach(k=>{const on=!!S.found[k];x.strokeStyle=ink2;x.lineWidth=1.6;x.strokeRect(px,yy+qy,12,12);if(on){x.fillStyle='#2f6b3a';x.fillRect(px+2,yy+qy+2,8,8)}px+=17;const s=GX.hud.text(x,EV[k].n,px,yy+qy+7,{size:14,min:11,col:on?'#1f5a2b':ink2,w:on?800:500});px+=EV[k].n.length*s*.56+14});
        GX.hud.text(x,e.j,X+20,yy+(rh>74?rh-20:49),{size:13,min:11,col:ink2,w:500,max:w-100});x.globalAlpha=1;
        if(risc){x.strokeStyle='#8a2a1a';x.lineWidth=3;x.beginPath();x.moveTo(X+18,yy+16);x.lineTo(X+w-70,yy+13);x.stroke()}
        x.strokeStyle='#8a2a1a';x.lineWidth=3;const cx=X+w-35,cy=yy+(rh-6)/2;x.beginPath();x.moveTo(cx-8,cy-8);x.lineTo(cx+8,cy+8);x.moveTo(cx+8,cy-8);x.lineTo(cx-8,cy+8);x.stroke()});
      bot(x,'stamp',X+w/2-130,Y+h-58,260,50,S.sel?'Carimbar':'Escolha uma entidade',{cheio:!!S.sel,col:'#e05a4a',off:!S.sel,size:18});
    }
    function draw(x){
      BTN.length=0;const now=performance.now(),l=lay(),ret=L.id==='retrato';
      x.drawImage(GX.bake(`si:cab:${L.W}x${L.H}:${MS?MS.chave():0}`,L.W,L.H,(g,w,h,r)=>{g.fillStyle='#1c2320';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(255,255,255,${r()*.03})`;g.fillRect(r()*w,r()*h,2,2)}MS?.cobre(g,'bunker',0,0,w,h);g.fillStyle='#121714';const[ox,oy,z]=l.mon;rr21(g,ox-8,oy-8,MX*z+16,MH*z+16,20);g.fill()}),0,0,L.W,L.H);
      monitor(x,now);
      const[mx,my,mw,mg]=l.med,bar=(X,ic,label,v,col)=>{GX.icon(x,ic,X+8,my+8,16,col);GX.hud.text(x,`${label} ${Math.round(v)}%`,X+22,my+9,{size:14,stroke:0,col:'#e6f5ec'});x.fillStyle='#0d1210';x.fillRect(X,my+20,mw,9);x.fillStyle=col;x.fillRect(X,my+20,mw*Math.max(0,v)/100,9)};
      bar(mx,'raio','Bateria',S.bat,S.bat<25?'#ff8a7a':'#8dffc0');bar(mx+mw+mg,'ondas','Estática',S.stat,S.stat>70?'#ff8a7a':'#ffe08a');
      const dentro=!S.dossier||!ret;
      if(dentro){const[a,b,w,h,c,g]=l.sala;ROOM.forEach((r,i)=>bot(x,'r:'+i,a+(i%c)*(w+g),b+(i/c|0)*(h+6),w,h,r,{sel:S.view===i}));
        const[p,q,w2,h2,c2,g2]=l.ap;[...TOOL,{k:'off',n:'Desligar'}].forEach((t,i)=>{const X=p+(i%c2)*(w2+g2),Y=q+(i/c2|0)*(h2+6);if(t.k==='off')bot(x,'off',X,Y,ret||true?w2:w2,h2,t.n,{off:!S.tool,sub:touch12()?'':'Q',size:14});else bot(x,'t:'+t.k,X,Y,w2,h2,t.n,{sel:S.tool===t.k,cheio:S.tool===t.k,sub:touch12()?'':String(i+1),size:14})})}
      bot(x,'door',...l.porta,S.door?'Porta fechada: abrir':S.knock>0?'Feche a porta agora':'Fechar a porta',{sel:S.door||S.knock>0,cheio:S.knock>0&&!S.door,col:S.knock>0&&!S.door?'#ff8a7a':'#ffe08a',sub:S.door?'gasta bateria enquanto está fechada':touch12()?'':'Espaço',size:18});
      bot(x,'dos',...l.dos,S.dossier?'Fechar dossiê':'Dossiê',{sel:S.dossier,sub:S.dossier?'':`${pl(Object.keys(S.found).length,'indício','indícios')}`,size:17});
      const mk=Math.min(1,S.manT/4);bot(x,'man',...l.man,S.man?'Manivela usada':'Manivela',{off:!!S.man,sub:S.man?'':'segure: +15%',size:15});if(mk>0&&!S.man){x.fillStyle='#8dffc0';x.fillRect(l.man[0]+4,l.man[1]+l.man[3]-7,(l.man[2]-8)*mk,4)}
      const txt=S.msgT>0?S.msg:guia()||(S.mod?`${MOD[S.mod].n}: ${MOD[S.mod].d}`:'A entidade só aparece no aparelho certo, no cômodo onde ela está.');
      GX.linhas(x,txt,l.msg[0],l.msg[1],l.msg[2],{size:17,min:13,col:S.msgT>0?'#ffe08a':'#dcebe2',max:ret?4:3});
      if(S.dossier)dossier(x);
    }
    function press(id){
      if(id.startsWith('r:'))setView(+id.slice(2));else if(id.startsWith('t:'))setTool(id.slice(2));else if(id==='off')allOff();else if(id==='door')door();
      else if(id==='dos'){S.dossier=!S.dossier;som('papel_pasta','click')}else if(id.startsWith('e:')){S.sel=id.slice(2);som('ui_toque','click')}
      else if(id.startsWith('x:')){const k=id.slice(2);S.risc[k]=!S.risc[k];som('jg_risco','click')}else if(id==='stamp')stamp();else if(id==='man'&&!S.man)S.gira=true;
    }
    const KEEP=['round','score','luc','lost','clean','bat','stat','ent','room','view','tool','door','found','move','knock','nextKnock','wrong','t','rt','mod','man','risc','fichas','erros'];
    return{
      g60intro:{title:'Sinal de Interferência',sub:'Vigie, anote e carimbe a entidade certa',acc:'#6fe0a0'},
      state:()=>S,reward:()=>S.rw,
      esc(){if(S.dossier){S.dossier=false;return true}return false},
      key(code,down){if(code==='KeyR'){S.gira=down&&!S.man;return}if(!down||S.over)return;
        const n=/^Digit([1-5])$/.exec(code);
        if(n){const i=+n[1]-1;if(S.dossier){S.sel=ENT[i].k;som('ui_toque','click')}else if(TOOL[i])setTool(TOOL[i].k)}
        else if(code==='KeyQ')allOff();else if(code==='Space'||code==='KeyF')door();else if(code==='Enter'){if(S.dossier&&S.sel)stamp();else{S.dossier=!S.dossier;som('papel_pasta','click')}}
        else if(code==='ArrowLeft'||code==='KeyA')setView((S.view+3)%4);else if(code==='ArrowRight'||code==='KeyD')setView((S.view+1)%4)},
      ptr(t,x,y){if(t==='up'){S.gira=false;return}if(t!=='down'||S.over)return;
        /* do último desenhado para o primeiro: o que está por cima recebe o toque */
        for(let i=BTN.length-1;i>=0;i--)if(GX.dentro(BTN[i],x,y)){press(BTN[i].id);return}},
      step(dt){step(dt);
        C.hud(GX.chips([{icon:'olho',label:'Caso',value:S.round+' de '+ROUNDS},{icon:'estrela',label:'Pontos',value:S.score},{icon:'espiral',label:'Lucidez',value:S.luc+' de 3',tone:S.luc<=1?'bad':''}]))},
      msg(){},left(){},draw,
      getState(){if(S.over)return null;const o={};KEEP.forEach(k=>o[k]=S[k]);return JSON.parse(JSON.stringify(o))},
      restoreState(o){if(!o||typeof o!=='object'||!ENT.some(e=>e.k===o.ent))return false;KEEP.forEach(k=>{if(o[k]!==undefined)S[k]=o[k]});S.risc=S.risc||{};S.fichas=Array.isArray(S.fichas)?S.fichas.slice(0,8):[];if(!MOD[S.mod])S.mod='';S.dossier=false;S.sel=null;S.obs=0;S.knock=0;S.tool=null;S.manT=0;say('Memória recuperada: caso '+S.round+'.',3);return true},
      end(){S.over=true;S.tool=null}
    };
  }
  defineArcadeGame('sinal',{name:'Sinal de Interferência',short:'Interferência',ico:'📼',status:'ready',make:sinal,modes:['solo'],max:1,rec:true,unit:'pts',W:480,H:640,pad:'',
    solo:'🎯 Turno da noite',
    desc:'Cabine de vigilância da D.S.I. em 1990. Junte indícios com a câmera VHS, o EMF, o osciloscópio e a lanterna UV, sobreviva às batidas e carimbe a entidade certa.',
    rule:'A entidade só deixa indício no aparelho ligado, no cômodo onde ela está. Aparelhos ligados aumentam a estática: desligue antes de ela chegar a 100%. Quando ouvir batidas, feche a porta (ela gasta bateria). Com os indícios, abra o dossiê e carimbe. A manivela devolve um pouco de bateria uma vez por caso. São 6 casos e 3 de Lucidez.',
    keys:'1 a 4 aparelhos · Q desliga · A/D ou setas trocam de cômodo · Espaço porta · Enter dossiê · R segura a manivela',touch:'Toque nos botões da cabine',
    setup:{def:()=>({}),intro:()=>'Turno de 6 casos. A dificuldade do jogo acelera a entidade e a estática.',fields:()=>[],sum:()=>'Use fones se quiser ouvir as batidas.'}});
  console.info('[Tulpa] Sinal de Interferência carregado');
})();
