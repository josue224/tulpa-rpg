/* ===================================================================
   TULPA · ARCADE · 🎼 RITMO DA RESSONÂNCIA (id: ritmo)
   Sob demanda (js/60d). IIFE, sem globais. Quatro pistas (D F J K ou
   toque direto) e três músicas próprias, tocadas com as amostras e as
   partituras de js/60zzz-banda.js (carregado antes deste arquivo).
   O relógio do jogo anda preso ao do áudio e para junto com a pausa; o
   som é agendado com folga e passa por A5.out, respeitando o mudo da música, os
   sons do site e a aba muda. Só solo.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcRitmo)return;window.__arcRitmo=true;
  const TAU=Math.PI*2,TRAVEL=1.5;
  const COL=['#7ddc92','#8cc4ff','#ff9be0','#ffd36b'],INST=[{n:'Baixo',ico:'ondas'},{n:'Bateria',ico:'alvo'},{n:'Acorde',ico:'sol'},{n:'Melodia',ico:'nota'}],KEYS=['D','F','J','K'],CODE=['KeyD','KeyF','KeyJ','KeyK'];
  const PERF=.06,GOOD=.125,LATE=.17;

  /* a dificuldade do jogo escolhe a partitura; a do Médio é a de sempre */
  const PART={facil:{n:'Partitura simples'},medio:{n:'Partitura completa'},dificil:{n:'Partitura cheia'},pesadelo:{n:'Partitura do virtuose'}};

  /* ---------- partituras ---------- */
  const K=T3.banda,SONGS={
    jazz:{n:'Jazz da Mansão',diff:'calma',c:'#5fd07a',bpm:96,beats:4},
    valsa:{n:'Valsa do Perseus',diff:'viva',c:'#6fb8ff',bpm:150,beats:3},
    colapso:{n:'Colapso da Interferência',diff:'rápida',c:'#ff5d8a',bpm:140,beats:4}};
  /* devolve {notes:[{t,lane,midi,dur?,r}], gh:[melodia que a dificuldade tirou], back:[passos], len}. As notas são a melodia da
     música: subir no som é ir para a direita. Igual em todo aparelho. */
  function build(id,gd='medio'){
    const S=SONGS[id],M=K.ritmo[id],beat=60/S.bpm,barLen=beat*S.beats,n=S.beats*M.gr,notes=[],back=[],gh=[],lead=2*beat;
    const at=(bar,s)=>lead+bar*barLen+(s/M.gr+(M.gr===2&&s%2?M.swing*.5:0))*beat;
    const bars=2+M.mel.length,ac=b=>b<2?M.intro[b]:M.ac[b-2],mi=(d,c)=>M.raiz+K.grau(M.modo,d,M.sens&&c===4&&d%7===6);
    for(let b=0;b<bars;b++)for(let s=0;s<n;s++)back.push({t:at(b,s),b,s});
    let ant=null,rep=0;
    M.mel.forEach((m,q)=>{
      const b=q+2,L=K.frase(m),c=ac(b),g0=q-q%4,jan=M.mel.slice(g0,g0+4).flatMap(K.frase).map(e=>e.d),mn=Math.min(...jan),mx=Math.max(...jan),A=K.abre(M.modo,M.raiz,c,60,M.set,M.sens);
      L.forEach(e=>{const t=at(b,e.p),midi=mi(e.d,c),d=at(b,e.p+e.l)-t,cheio=e.p%M.gr===0;
        if(gd==='facil'&&!cheio||gd==='medio'&&M.gr===4&&e.p%2){gh.push({t,midi,d});return}
        let lane=Math.min(3,Math.floor((e.d-mn)/(mx-mn+1)*4));
        if(ant&&t-ant.t<beat*2){if(e.d===ant.d){rep++;lane=ant.lane;if(rep>2||t-ant.t<beat*.3){lane=lane<2?lane+1:lane-1;rep=0}}else{rep=0;if(lane===ant.lane)lane+=e.d>ant.d?1:-1;if(lane>3)lane=2;if(lane<0)lane=1}}
        ant={t,d:e.d,lane};
        const no={t,lane,midi,r:A};if(gd!=='facil'&&d>=beat*1.45)no.dur=d-beat*.35;notes.push(no);
        const dobra=gd==='dificil'?e.p===0&&q%2===1:gd==='pesadelo'?e.p===0||e.p===M.gr*2&&q%2===1:id==='colapso'&&gd==='medio'&&e.p===0&&q%4===3;
        if(dobra&&!no.dur)notes.push({t,lane:(lane+2)%4,midi:mi(e.d+2,c),r:A,leve:1})})});
    notes.sort((x,y)=>x.t-y.t||x.lane-y.lane);
    return{notes,gh,back,bars,ac,n,beat,len:lead+bars*barLen+2.2};
  }

  const NEW=[['rt_primeira','🎼','Primeiro Acorde','Termine uma música do Ritmo da Ressonância.'],['rt_febre','🔥','Ressonância','Ative o Modo Ressonância.'],
    ['rt_s','💫','Afinação Perfeita','Termine uma música com nota S.'],['rt_colapso','🌋','Dentro do Colapso','Termine Colapso da Interferência com nota A ou melhor.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().rt||{};
  Object.assign(PROG20,{rt_primeira:()=>[pg().fim?1:0,1],rt_febre:()=>[pg().febre?1:0,1],rt_s:()=>[pg().s?1:0,1],rt_colapso:()=>[pg().col?1:0,1]});
  const tally=f=>progPut38(q=>{q.rt=q.rt||{};f(q.rt)});

  /* ---------- som ---------- */
  const vol=()=>{
    if(window.tulpaAbaMuda&&window.tulpaAbaMuda())return 0;
    const m=typeof musicVol6==='function'?musicVol6()/100:.6,s=typeof vol5==='function'?vol5():1;
    return Math.max(0,Math.min(1.2,1.3*m*s));
  };

  function ritmo(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#d98bff'});
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const id=SONGS[C.room.opt&&C.room.opt.m]?C.room.opt.m:'jazz',SONG=SONGS[id],chart=build(id,C.gd);
    const total=chart.notes.length;
    const S={t:-1.2,ni:0,bi:0,score:0,combo:0,best:0,perf:0,good:0,miss:0,fever:0,fv:0,over:false,rw:null,judged:new Array(total).fill(0),lit:[0,0,0,0],say:'',sayT:0,sayC:'#fff',flash:[0,0,0,0],hold:[null,null,null,null],vivo:[true,true,true,true],at:0,cal:null,ini:false,hum:'normal',humT:0,longas:0};
    S.at=K.atraso.ms(A5.ctx);S.pronto=false;S.gi=0;
    /* tempo que o jogador ouve: o relógio menos o atraso medido */
    const T=()=>S.t-S.at/1000,M=K.ritmo[id];
    {const L=K.amostras(Object.values(M.sec).map(s=>({...s,set:M.set})),M.raiz,M.modo,[...new Set([...M.intro,...M.ac])],[...new Set(chart.notes.concat(chart.gh).map(n=>K.base(n.midi)))].flatMap(m=>[[M.solo,m,0]].concat(M.solo2?[[M.solo2,m,0],[M.solo2,m,1]]:[])).concat(['ok','kj','s'].map(k=>['b',k])));
      K.limpa(new Set(L.map(a=>a[0]).concat('sino','vibra')));K.aquece(L).then(()=>{S.pronto=true})}
    let bus=null,P=null,anc=null;
    function audio(){
      const c=typeof actx==='function'?actx():null;if(!c||!A5.out)return null;
      if(!bus||bus.context!==c){bus=c.createGain();bus.gain.value=0;bus.connect(A5.out);P=K.palco(c,T3.ost?T3.ost.chain(c,bus,1).input:bus,{vol:.46,eco:chart.beat*.75});if(S.at===0)S.at=K.atraso.ms(c)}
      const v=vol()*.9;if(v!==bus.v){bus.v=v;bus.gain.setTargetAtTime(v,c.currentTime,.05)}
      return c;
    }
    /* instrumento calado pelo erro: o grupo inteiro abaixa e volta no próximo acerto */
    function grupo(l,on){S.vivo[l]=on;if(!P)return;const g=[P.bx,P.bat,P.tom][l];if(g)g.gain.setTargetAtTime(on?1:.04,P.c.currentTime,.02)}
    const parte=b=>{if(b<2)return'a';const k=Math.floor((b-2)/(M.form||4));return(M.calma||[]).includes(k)?'q':M.ref.includes(k)?'b':'a'};
    function passo(e,t){
      const q=parte(e.b),sec=M.sec[q],f=M.form||4,fimB=e.b>=2&&(e.b-1)%f===0,muda=fimB&&e.b+1<chart.bars&&parte(e.b+1)!==q;
      if(e.s===0){P.filtro(e.b<2?2400:q==='q'?3200:q==='b'?17000:9000,t,.25);if(e.b>=2&&(e.b-2)%f===0&&parte(e.b-1)!==q){P.b('x',t,id==='valsa'?.4:.9);if(id==='colapso')P.b('imp',t,.9)}if(muda&&id!=='jazz'&&parte(e.b+1)==='b')P.b('up',t+Math.max(0,chart.beat*SONG.beats-2),id==='valsa'?.4:1)}
      if(e.b===chart.bars-1&&e.s>0)return;/* último acorde soa sozinho */
      K.passo(P,M,sec,{n:chart.n,s:e.s,t,d:chart.beat/M.gr,ac:chart.ac(e.b),prox:chart.ac(Math.min(chart.bars-1,e.b+1)),raiz:M.raiz,modo:M.modo,bar:e.b,centro:M.centro,vira:fimB&&id==='colapso'&&!muda,corta:muda&&id==='colapso'&&e.s>=12})}
    const canto=(n,t,m,d,v)=>P.i(n,t,m,d,v,K.canal(P,n));
    const say=(t,c)=>{S.say=t;S.sayC=c;S.sayT=.6};
    function judge(i,kind){
      const n=chart.notes[i];S.judged[i]=kind==='miss'?3:kind==='perf'?1:2;
      const p=pista(),X=p.x+n.lane*p.w+p.w/2;
      if(kind==='miss'){S.miss++;S.combo=0;S.fv=Math.max(0,S.fv-10);grupo(n.lane,false);S.hum='sad';S.humT=.8;say('Errou','#ffb0a6');GX&&GX.comboBreak&&GX.comboBreak('rt');return}
      const perf=kind==='perf';perf?S.perf++:S.good++;S.combo++;S.best=Math.max(S.best,S.combo);
      const mult=(1+Math.min(1,Math.floor(S.combo/10)*.1))*(S.fever>0?2:1);
      S.score+=Math.round((perf?100:60)*mult);say(perf?'Perfeito':'Bom',perf?'#ffe08a':'#cfe8ff');grupo(n.lane,true);S.hum=perf?'happy':'wink';S.humT=.6;
      S.flash[n.lane]=1;
      GX.emit(perf?'brilho':'impacto',X,p.y,{col:COL[n.lane],amount:perf?1:.6});
      if(n.dur)S.hold[n.lane]={i,fim:n.t+n.dur,ac:0};
      if(S.fever<=0){S.fv=Math.min(100,S.fv+(perf?4:2));if(S.fv>=100){S.fever=8;S.fv=100;tally(q=>{q.febre=1});C.achieve?.('rt_febre');say('Ressonância','#ffc4ee');GX.celebrate(V.W/2,V.H*.4,{col:'#ff8ae0'});GX.som('jg_supremo','mgWin')}}
      if(S.combo%25===0)GX.pop(V.W/2,V.H*.42,S.combo+' em sequência',{size:24})
    }
    function hit(lane){
      if(S.over)return;S.lit[lane]=.14;
      let bi=-1,bd=LATE;
      S.ini=true;const t=T();
      for(let i=S.ni;i<total;i++){const n=chart.notes[i],d=n.t-t;if(d>LATE)break;if(n.lane===lane&&!S.judged[i]&&Math.abs(d)<bd){bd=Math.abs(d);bi=i}}
      const c=audio();
      if(bi<0){return}
      const kind=bd<=PERF?'perf':bd<=GOOD?'good':'miss';
      if(c&&kind!=='miss')instrumento(c,lane,chart.notes[bi]);
      judge(bi,kind);
    }
    /* a música nasce das suas mãos: a nota da melodia mais o instrumento daquela pista; na Ressonância tudo dobra */
    function instrumento(c,lane,n){const t=c.currentTime,d=n.dur?n.dur+.12:Math.max(.16,chart.beat*(M.gr===4?.42:.5)),r=n.r;
      P.b('ok',t,.8);canto(M.solo,t,n.midi,d,n.leve?.6:1.15);if(M.solo2&&(n.dur||S.fever>0))canto(M.solo2,t,n.midi,d,.8);if(S.fever>0)canto('sino',t,n.midi+12,.4,.7);
      if(lane===0)canto(M.sec.a.b[0],t,r[0]-(r[0]>57?24:12),.3,.75);else if(lane===1)P.b(id==='colapso'?'s':'kj',t,.6);else if(lane===2)r.forEach(m=>canto(M.sec.a.ac?M.sec.a.ac[0][0]:'chip',t,m,.22,.5))}
    function solta(lane){const h=S.hold[lane];if(!h)return;S.hold[lane]=null;if(h.fim-T()<=.14){S.longas++;S.score+=Math.round(40*(S.fever>0?2:1));say('Sustentou','#ffe08a')}}
    function end(){
      if(S.over)return;S.over=true;
      const acc=total?(S.perf+S.good*.6)/total:0,rank=acc>=.95?'S':acc>=.85?'A':acc>=.7?'B':'C';
      const base={S:40,A:28,B:18,C:8}[rank];
      tally(q=>{q.fim=1});C.achieve?.('rt_primeira');
      if(rank==='S'){tally(q=>{q.s=1});C.achieve?.('rt_s')}
      if(id==='colapso'&&(rank==='S'||rank==='A')){tally(q=>{q.col=1});C.achieve?.('rt_colapso')}
      S.rw={ob:Math.round((acc>=.4?base:0)*gdMul38(C.gd)),why:'nota '+rank};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0},velha=GX.recorde('ritmo',id+':'+C.gd),rc=GX.recorde('ritmo',id+':'+C.gd+':2',S.score),qt=(n,a,b)=>`${n} ${n===1?a:b}`;
      C.finish({title:`${SONG.n}: nota ${rank}`,rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:acc>=.7}],unit:'pts',
        html:`<p>${qt(S.perf,'perfeito','perfeitos')}, ${qt(S.good,'bom','bons')} e ${qt(S.miss,'erro','erros')}. Precisão de ${Math.round(acc*100)}%, maior sequência ${S.best}${S.longas?`, ${qt(S.longas,'nota longa sustentada','notas longas sustentadas')}`:''}.</p><p>${PART[C.gd].n}. ${rc.novo?(rc.antes!=null?`Novo recorde: antes eram ${rc.antes}.`:'Primeira marca nesta partitura.'):`O seu recorde aqui é ${rc.melhor}.`}${velha!=null?` Na partitura antiga, a sua marca era ${velha}.`:''}</p>`});
    }
    function step(dt){
      if(S.over||mgNow()<C.t0)return;
      if(S.cal){S.cal.passo();return}
      const c=audio();if(!S.pronto&&mgNow()<C.t0+7000)return;
      if(S.humT>0)S.humT-=dt;const antes=S.t;void antes;
      for(let l=0;l<4;l++){const h=S.hold[l];if(!h)continue;h.ac+=dt;while(h.ac>=.1){h.ac-=.1;S.score+=S.fever>0?10:5}if(T()>=h.fim)solta(l)}
      /* o relógio do jogo segue o do áudio; depois de uma pausa, o ponto de apoio é refeito */
      if(c&&c.state==='running'){if(anc==null)anc=c.currentTime-S.t;const falta=c.currentTime-anc-(S.t+dt);if(Math.abs(falta)>.12)anc=c.currentTime-S.t-dt;else S.t+=falta*.1}
      S.t+=dt;if(S.sayT>0)S.sayT-=dt;if(S.fever>0){S.fever-=dt;if(S.fever<=0){S.fever=0;S.fv=0}}
      for(let l=0;l<4;l++){if(S.lit[l]>0)S.lit[l]-=dt;if(S.flash[l]>0)S.flash[l]-=dt*4}
      const abs=e=>anc==null?c.currentTime+Math.max(0,e.t-S.t):anc+e.t;
      while(S.bi<chart.back.length&&chart.back[S.bi].t<=S.t+.14){const e=chart.back[S.bi++];if(c&&e.t>=S.t-.05)passo(e,Math.max(c.currentTime,abs(e)))}
      while(S.gi<chart.gh.length&&chart.gh[S.gi].t<=S.t+.14){const e=chart.gh[S.gi++];if(c&&e.t>=S.t-.05)canto('vibra',Math.max(c.currentTime,abs(e)),e.midi,e.d,.45)}
      while(S.ni<total&&(S.judged[S.ni]||chart.notes[S.ni].t<T()-GOOD-.02)){if(!S.judged[S.ni])judge(S.ni,'miss');S.ni++}
      if(S.t>=chart.len)end();
    }
    /* ---------- palco: três planos que respiram no tempo da música ---------- */
    const V=GX.palco({retrato:[480,770],paisagem:[820,560]}),pista=()=>V.id==='retrato'?{x:16,w:112,y:V.H-116}:{x:218,w:96,y:V.H-92};
    const AR=window.T3?.ritmoArte?.cria(id)||null,cenario=()=>AR?.fundo(V.id==='retrato')||GX.bake(`rt:${id}:${V.W}x${V.H}`,V.W,V.H,(g,w,h,r)=>{
      const P={jazz:['#1c1420','#3a2230','#e8b05a'],valsa:['#131b2e','#26365a','#bcd6ff'],colapso:['#1c0d16','#451428','#ff7a9a']}[id],[a,b,c2]=P;const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,w,h);
      if(id==='jazz'){for(let i=0;i<Math.ceil(w/120);i++){const X=30+i*120;g.fillStyle='#120c16';rr21(g,X-6,54,72,150,30);g.fill();g.fillStyle='#27406a';rr21(g,X,60,60,138,26);g.fill();g.fillStyle='#f4ead6';for(let k=0;k<5;k++)g.fillRect(X+8+r()*44,70+r()*80,2,2);g.fillStyle='#120c16';g.fillRect(X+28,60,4,138);g.fillRect(X,124,60,4)}g.fillStyle='#5a2a1c';g.fillRect(0,h*.62,w,h);g.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<w;i+=46)g.fillRect(i,h*.62,3,h)}
      else if(id==='valsa'){g.fillStyle='#3c5284';for(let i=-1;i<Math.ceil(w/160)+1;i++){const X=i*160+20;g.fillRect(X-8,120,18,h*.5);g.beginPath();g.arc(X+80,150,72,Math.PI,0);g.lineTo(X+160,150);g.lineTo(X+160,60);g.lineTo(X,60);g.lineTo(X,150);g.fill()}g.fillStyle='#1a2542';g.fillRect(0,h*.62,w,h);for(let i=0;i<9;i++)for(let j=0;j<5;j++)if((i+j)%2){g.fillStyle='rgba(188,214,255,.09)';g.beginPath();const X=w/2+(i-4.5)*w/8,Y=h*.62+j*h*.09;g.moveTo(X,Y);g.lineTo(X+w/8,Y);g.lineTo(X+w/7+(i-4)*8,Y+h*.09);g.lineTo(X+(i-4)*8,Y+h*.09);g.fill()}
        g.strokeStyle='#e8d9a8';g.lineWidth=3;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,40);g.stroke();for(let i=-3;i<=3;i++){g.fillStyle='#fff3c8';g.beginPath();g.arc(w/2+i*26,64-Math.abs(i)*6,6,0,TAU);g.fill()}}
      else{g.strokeStyle='#7a2a45';g.lineWidth=3;[w*.16,w*.84].forEach(X=>{g.beginPath();g.moveTo(X-46,h*.7);g.lineTo(X,70);g.lineTo(X+46,h*.7);for(let i=1;i<8;i++){const k=i/8,Y=70+(h*.7-70)*k;g.moveTo(X-46*k,Y);g.lineTo(X+46*k,Y);g.moveTo(X-46*k,Y);g.lineTo(X+46*(k+.12),Y+(h*.7-70)/8)}g.stroke()});for(let i=0;i<150;i++){g.fillStyle=`rgba(255,160,185,${r()*.16})`;g.fillRect(r()*w,r()*h,10+r()*60,2)}g.fillStyle='#22101a';g.fillRect(0,h*.7,w,h)}
      void c2},{s:1.5});
    const notaImg=(l,w)=>GX.bake(`rt:n${l}:${w}`,w,38,(g,a,b)=>{const c=COL[l];g.fillStyle=GX.shade(c,-.55);rr21(g,2,5,a-4,31,11);g.fill();g.fillStyle=c;rr21(g,2,2,a-4,30,11);g.fill();g.fillStyle=GX.shade(c,.5);rr21(g,8,5,a-16,5,3);g.fill();GX.icon(g,INST[l].ico,a/2,19,20,GX.shade(c,-.78))},{s:2});
    const calBtn=()=>({x:V.W/2-130,y:V.H*.44,w:260,h:52});
    function draw(x){
      const W=V.W,H=V.H,p=pista(),PW=p.w,X0=p.x,HY=p.y,feb=S.fever>0,bt=60/SONG.bpm,fase=((S.t/bt)%1+1)%1,pul=calm()?0:Math.max(0,1-fase*2.6),t=T();
      const z=1+pul*.008;x.drawImage(cenario(),-W*(z-1)/2,-H*(z-1)/2,W*z,H*z);
      if(feb){x.fillStyle='rgba(255,120,210,.16)';x.fillRect(0,0,W,H)}
      /* Perseus na banda: balança no tempo e reage ao que você toca */
      const hum=feb?'party':S.humT>0?S.hum:'normal',ret=V.id==='retrato',b=pul*7;
      if(ret)GX.perseus(x,-1,W/2,214-b,92,hum,{cauda:!calm()});else{GX.perseus(x,-1,104,H*.62-b,132,hum);const eu=C.players.find(q=>q.u===C.me);GX.perseus(x,eu?eu.c:0,W-104,H*.62-pul*7,132,hum,{flip:true})}
      /* pistas */
      x.fillStyle='rgba(10,7,16,.72)';x.fillRect(X0,0,PW*4,H);
      for(let l=0;l<4;l++){const X=X0+l*PW,lit=S.lit[l]>0||S.hold[l],mudo=!S.vivo[l];
        if(l){x.fillStyle='rgba(244,234,214,.14)';x.fillRect(X-1,0,2,H)}
        if(lit){x.fillStyle=GX.rgba(COL[l],.2);x.fillRect(X,0,PW,HY)}
        const af=S.lit[l]>0?4:0;x.fillStyle=GX.rgba(COL[l],.18+Math.min(.6,Math.max(0,S.flash[l])*.6)+pul*.08);rr21(x,X+7,HY-20+af,PW-14,40,13);x.fill();x.strokeStyle=mudo?'rgba(244,234,214,.35)':COL[l];x.lineWidth=lit?5:3;x.stroke();
        if(S.flash[l]>0&&!calm()){const k=1-S.flash[l];x.globalAlpha=1-k;x.strokeStyle=COL[l];x.lineWidth=3;rr21(x,X+7-k*12,HY-20-k*12,PW-14+k*24,40+k*24,18);x.stroke();x.globalAlpha=1}
        GX.hud.text(x,touch12()?INST[l].n:KEYS[l],X+PW/2,HY+44,{size:touch12()?16:22,al:'center',col:mudo?'#a99db8':'#f4ead6',stroke:0});if(!touch12())GX.hud.text(x,INST[l].n,X+PW/2,HY+68,{size:14,al:'center',col:mudo?'#a99db8':'#d9cee6',w:500,stroke:0})}
      /* sequência e avaliação ficam atrás das notas */
      const cy=ret?262:120;if(S.combo>=2)GX.hud.text(x,String(S.combo),X0+PW*2,cy,{size:34+Math.min(14,S.combo/8),al:'center',col:feb?'#ffc4ee':'#fff',w:800});
      if(S.sayT>0){x.globalAlpha=Math.min(1,S.sayT*3);GX.hud.text(x,S.say,X0+PW*2,cy+38+(calm()?0:(1-S.sayT/.6)*-8),{size:22,al:'center',col:S.sayC});x.globalAlpha=1}
      const yDe=d=>HY-(d/TRAVEL)*(HY+30);
      for(let i=Math.max(0,S.ni-12);i<total;i++){const n=chart.notes[i],d=n.t-t;if(d>TRAVEL)break;const X=X0+n.lane*PW,h=S.hold[n.lane],preso=h&&h.i===i;
        if(n.dur&&(preso||!S.judged[i])){const y1=preso?HY:yDe(d),y2=yDe(Math.min(TRAVEL,d+n.dur));if(y2<y1){x.fillStyle=GX.rgba(COL[n.lane],preso?.85:.5);rr21(x,X+PW/2-13,y2,26,y1-y2,11);x.fill()}}
        if(S.judged[i])continue;x.drawImage(notaImg(n.lane,PW-14),X+7,yDe(d)-19,PW-14,38)}
      /* Ressonância e andamento da música */
      const bw=PW*4;x.fillStyle='rgba(10,7,16,.85)';x.fillRect(X0,0,bw,44);x.fillStyle='#3a2f4c';rr21(x,X0+12,26,bw-24,10,5);x.fill();x.fillStyle=feb?'#ff9be0':'#d9b8ff';const v=feb?S.fever/8:S.fv/100;if(v>.02){rr21(x,X0+12,26,(bw-24)*v,10,5);x.fill()}
      GX.hud.text(x,feb?'Ressonância: pontos em dobro':'Ressonância',X0+12,14,{size:14,stroke:0});GX.hud.text(x,Math.round(Math.max(0,Math.min(1,S.t/chart.len))*100)+'%',X0+bw-12,14,{size:14,al:'right',col:'#d9cee6',w:500,stroke:0});
      const pri=chart.notes[0]?chart.notes[0].t:3;
      if(S.cal){K.atraso.tela(x,W,H,S.cal,GX,touch12());return}
      if(!S.pronto&&S.t<0)GX.hud.text(x,'Afinando os instrumentos',X0+bw/2,H*.36,{size:20,min:15,al:'center'});
      if(S.t<pri-.6&&!S.ini){const b2=calBtn();GX.linhas(x,'Cada pista é um instrumento. Errou, ele se cala até o próximo acerto.',X0+bw/2,b2.y-66,bw-40,{size:16,min:13,al:'center',col:'#f4ead6',max:3});
        GX.botao(x,{X:b2.x,Y:b2.y,w:b2.w,h:b2.h,txt:'Ajustar atraso do som',sub:(touch12()?'':'C · ')+(S.at?`agora ${S.at} ms`:'para fone sem fio'),size:16})}
    }
    function toca(lane){if(S.cal){if(!S.cal.toque())return;const v=S.cal.fim();S.cal=null;if(v){K.atraso.guarda(v.ms);S.at=v.ms}recomeca();say(v?(v.firme?`Atraso de ${v.ms} ms guardado`:`Guardei ${v.ms} ms, mas os toques variaram`):'Nada mudou','#ffd36b');S.sayT=2.4;return}hit(lane)}
    function recomeca(){S.t=-1.2;S.bi=0;S.gi=0;anc=null;for(let l=0;l<3;l++)grupo(l,true);S.vivo[3]=true;S.ni=0;S.judged.fill(0);['score','combo','best','perf','good','miss','fv','fever'].forEach(k=>S[k]=0);S.hold=[null,null,null,null]}
    const calibra=()=>{if(S.over||S.cal||S.t>=(chart.notes[0]?.t||3)-.6)return false;const c=audio();if(!c)return false;S.cal=K.atraso.medir(c,A5.out);return true};
    const dedos=new Map();
    return{
      g60intro:{title:SONG.n,sub:`${PART[C.gd].n}, ${total} notas`,acc:SONG.c},
      state:()=>S,reward:()=>S.rw,
      esc(){if(S.cal){S.cal.fim();S.cal=null;recomeca();return true}return false},
      key(code,down){const l=CODE.indexOf(code);if(l>=0){down?toca(l):solta(l);return}if(down&&code==='KeyC')calibra()},
      ptr(t,x,y,e){const k=e?e.pointerId:0,p=pista();
        if(t==='down'){if(!S.cal&&GX.dentro(calBtn(),x,y)&&calibra())return;const l=Math.floor((x-p.x)/p.w);if(S.cal){toca(0);return}if(l>=0&&l<4){dedos.set(k,l);toca(l)}}
        else if(t==='up'&&dedos.has(k)){solta(dedos.get(k));dedos.delete(k)}},
      step(dt){step(dt);
        C.hud(GX.chips([{icon:'estrela',label:'Pontos',value:S.score},{icon:'nota',label:'Maior sequência',value:S.best}]))},
      msg(){},left(){},draw,
      getState(){return S.over||S.t<=0?null:{id,gd:C.gd,t:S.t,score:S.score,combo:S.combo,best:S.best,perf:S.perf,good:S.good,miss:S.miss,fv:S.fv,judged:S.judged.join('')}},
      restoreState(o){
        if(!o||o.id!==id||(o.gd&&o.gd!==C.gd)||typeof o.judged!=='string'||o.judged.length!==total)return false;
        ['score','combo','best','perf','good','miss','fv'].forEach(k=>S[k]=Number(o[k])||0);
        S.judged=[...o.judged].map(Number);
        S.ini=true;S.hold=[null,null,null,null];S.t=Math.max(-1.2,(Number(o.t)||0)-2);/* volta dois segundos para pegar o compasso */
        S.ni=0;S.bi=chart.back.findIndex(e=>e.t>=S.t);if(S.bi<0)S.bi=chart.back.length;S.gi=chart.gh.findIndex(e=>e.t>=S.t);if(S.gi<0)S.gi=chart.gh.length;anc=null;return true},
      end(){S.over=true;if(S.cal){S.cal.fim();S.cal=null}if(bus){try{bus.gain.cancelScheduledValues(0);bus.gain.value=0;bus.disconnect()}catch(e){}bus=null}}
    };
  }
  window.T3&&(T3.ritmoChart=build);
  defineArcadeGame('ritmo',{name:'Ritmo da Ressonância',short:'Ressonância',ico:'🎼',status:'ready',make:ritmo,modes:['solo'],max:1,rec:true,unit:'pts',W:480,H:640,pad:'',
    solo:'🎯 Tocar',
    desc:'Ritmo de quatro pistas com três músicas próprias: Jazz da Mansão, Valsa do Perseus e Colapso da Interferência. Encha a barra para entrar em Ressonância (pontos em dobro).',
    rule:'Toque a pista quando a nota alcançar a marca: perfeito, bom ou errou. Cada pista é um instrumento, e o erro o cala até o próximo acerto. Nas notas compridas, segure até o fim. A sequência aumenta o multiplicador. Com a barra cheia, a Ressonância dobra os pontos por 8 segundos. No fim você recebe uma nota S, A, B ou C.',
    keys:'D F J K · C ajusta o atraso do som antes da primeira nota',touch:'Toque direto nas quatro pistas; segure nas notas compridas',
    setup:{def:()=>({m:'jazz'}),intro:()=>'Escolha a música. Use fones se puder.',
      fields:()=>[{k:'m',l:'Música',opts:Object.keys(SONGS).map(k=>({v:k,n:SONGS[k].n,ico:{jazz:'🎷',valsa:'🐈',colapso:'🌋'}[k],d:'Música '+SONGS[k].diff+', '+SONGS[k].bpm+' BPM'}))}],
      fix:o=>{if(!SONGS[o.m])o.m='jazz'},sum:o=>'A dificuldade do jogo escolhe a partitura. Nota por precisão: S 95%, A 85%, B 70%.'}});
  console.info('[Tulpa] Ritmo da Ressonância carregado');
})();
