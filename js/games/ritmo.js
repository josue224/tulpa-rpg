/* ===================================================================
   TULPA · ARCADE · 🎼 RITMO DA RESSONÂNCIA (id: ritmo)
   Sob demanda (js/60d). IIFE, sem globais. Quatro pistas (D F J K ou
   toque direto) e três músicas próprias, sintetizadas na hora pelo
   WebAudio. As notas saem de uma partitura fixa, igual em todo aparelho.
   O relógio é o do jogo (para junto com a pausa); o som é agendado com
   0,12 s de folga e passa por A5.out, respeitando o mudo da música, os
   sons do site e a aba muda. Só solo.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcRitmo)return;window.__arcRitmo=true;
  const TAU=Math.PI*2,TRAVEL=1.5,CALK='tulpa_ritmo_cal';
  const COL=['#7ddc92','#8cc4ff','#ff9be0','#ffd36b'],INST=[{n:'Baixo',ico:'ondas'},{n:'Bateria',ico:'alvo'},{n:'Acorde',ico:'sol'},{n:'Melodia',ico:'nota'}],KEYS=['D','F','J','K'],CODE=['KeyD','KeyF','KeyJ','KeyK'];
  const PERF=.06,GOOD=.125,LATE=.17;
  const hz=m=>440*Math.pow(2,(m-69)/12);

  /* a dificuldade do jogo escolhe a partitura; a do Médio é a de sempre */
  const PART={facil:{n:'Partitura simples'},medio:{n:'Partitura original'},dificil:{n:'Partitura cheia'},pesadelo:{n:'Partitura do virtuose'}};

  /* ---------- partituras ---------- */
  const SONGS={
    jazz:{n:'Jazz da Mansão',diff:'calma',c:'#5fd07a',bpm:96,beats:4,bars:28,swing:.16,
      chords:[[50,53,57,60],[43,47,50,53],[48,52,55,59],[45,49,52,55]],
      /* posições em colcheias dentro do compasso; escolhidas por compasso */
      cells:[[0,2,4,6],[0,3,4],[0,2,5,6],[2,4,6],[0,4,5,6]],lead:'triangle'},
    valsa:{n:'Valsa do Perseus',diff:'viva',c:'#6fb8ff',bpm:150,beats:3,bars:56,swing:0,
      chords:[[45,52,57,60],[40,47,52,56],[41,48,53,57],[40,47,52,56],[38,45,50,53],[45,52,57,60],[40,47,52,56],[45,52,57,60]],
      cells:[[0,2,4],[0,3,4,5],[0,1,2,4],[0,2,3,4],[0,4,5]],lead:'sine'},
    colapso:{n:'Colapso da Interferência',diff:'rápida',c:'#ff5d8a',bpm:140,beats:4,bars:36,swing:0,
      chords:[[40,47,52,55],[41,48,53,56],[38,45,50,53],[40,47,52,58]],
      cells:[[0,1,2,4,6,7],[0,2,3,4,6],[0,1,3,4,5,7],[0,2,4,5,6,7],[1,2,3,5,7]],lead:'sawtooth',chord:true}};
  function seeded(s){let a=2166136261;for(const c of s){a^=c.charCodeAt(0);a=Math.imul(a,16777619)}return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  /* devolve {notes:[{t,lane,midi}], back:[{t,k,midi}], len} */
  function build(id,gd='medio'){
    const S=SONGS[id],R=seeded('ritmo-'+id),beat=60/S.bpm,eighth=beat/2,barLen=beat*S.beats,notes=[],back=[];
    const lead=2*beat+0;/* um respiro antes do primeiro compasso */
    let lane=1,motif=[];
    for(let bar=0;bar<S.bars;bar++){
      const t0=lead+bar*barLen,ch=S.chords[bar%S.chords.length],last=bar===S.bars-1,intro=bar<2;
      /* acompanhamento */
      for(let b=0;b<S.beats;b++){
        const t=t0+b*beat;
        if(id==='valsa'){if(b===0){back.push({t,k:'bass',midi:ch[0]-12});back.push({t,k:'kick'})}else{back.push({t,k:'chord',midi:ch});back.push({t,k:'hat'})}}
        else if(id==='jazz'){back.push({t,k:'bass',midi:[ch[0],ch[1],ch[2],ch[1]][b]-12});back.push({t,k:'hat'});if(b%2){back.push({t,k:'snare'});back.push({t:t+eighth*(1+S.swing),k:'hat'})}if(b===0)back.push({t,k:'chord',midi:ch})}
        else{back.push({t,k:'kick'});back.push({t:t+eighth,k:'hat'});back.push({t,k:'bass',midi:ch[0]-12});back.push({t:t+eighth,k:'bass',midi:ch[0]-(b===3?10:12)});if(b%2)back.push({t,k:'snare'});if(b===0)back.push({t,k:'chord',midi:ch})}
      }
      if(intro)continue;
      /* melodia = notas do jogo; os motivos se repetem de quatro em quatro compassos */
      const slot=bar%4;
      if(bar<6||!motif[slot]||R()<.25){const cell=S.cells[Math.floor(R()*S.cells.length)].filter(p=>p<S.beats*2);motif[slot]=cell.map(p=>{lane=Math.max(0,Math.min(3,lane+[-1,1,-2,2,1,-1][Math.floor(R()*6)]));return{p,lane}})}
      motif[slot].forEach((m,i)=>{
        const t=t0+m.p*eighth+(m.p%2?eighth*S.swing:0),midi=ch[m.lane%ch.length]+12+(m.lane===3?2:0);
        if(gd==='facil'&&m.p%2)return;notes.push({t,lane:m.lane,midi,r:ch});
        const dobra=gd==='dificil'?i===0&&bar%2===1:gd==='pesadelo'?i===0||(i===2&&bar%2===1):false;
        if(dobra&&!(S.chord&&i===0&&bar%4===3))notes.push({t,lane:(m.lane+2)%4,midi:midi+7,r:ch});
        if(S.chord&&i===0&&bar%4===3&&gd!=='facil')notes.push({t,lane:(m.lane+2)%4,midi:midi+7,r:ch});
      });
      if(last)notes.push({t:t0+barLen,lane:1,midi:ch[0]+24},{t:t0+barLen,lane:2,midi:ch[2]+24});
    }
    notes.sort((a,b)=>a.t-b.t);
    /* nota longa onde a partitura deixa espaço até a próxima (menos na simples) */
    if(gd!=='facil')for(let i=0;i<notes.length;i++){let k=i+1;while(k<notes.length&&notes[k].t-notes[i].t<.01)k++;const v=k<notes.length?notes[k].t-notes[i].t:0;if(v>=beat*1.45&&!(notes[i-1]&&notes[i].t-notes[i-1].t<.01)&&k===i+1)notes[i].dur=v-beat*.45}
    back.sort((a,b)=>a.t-b.t);
    return{notes,back,len:lead+S.bars*barLen+2.2};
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
    try{S.at=Math.max(-250,Math.min(250,Math.round(Number(localStorage.getItem(CALK))||0)))}catch(e){}
    /* tempo que o jogador ouve: o relógio menos o atraso medido */
    const T=()=>S.t-S.at/1000;
    let bus=null,noiseBuf=null;
    function audio(){
      const c=typeof actx==='function'?actx():null;if(!c||!A5.out)return null;
      if(!bus||bus.context!==c){bus=c.createGain();bus.gain.value=0;bus.connect(A5.out);noiseBuf=c.createBuffer(1,c.sampleRate*.3,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
      bus.gain.setTargetAtTime(vol()*.9,c.currentTime,.05);
      return c;
    }
    function tone(c,t,type,f,dur,g,to){const o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
      a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a);a.connect(bus);o.start(t);o.stop(t+dur+.02)}
    function hiss(c,t,dur,g,type,f){const s=c.createBufferSource(),a=c.createGain(),bq=c.createBiquadFilter();s.buffer=noiseBuf;bq.type=type;bq.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(bq);bq.connect(a);a.connect(bus);s.start(t);s.stop(t+dur+.02)}
    function playBack(c,e,t){
      const spb=60/SONG.bpm,gr={bass:0,kick:1,snare:1,hat:1,chord:2}[e.k];
      if(!S.vivo[gr])return;/* instrumento calado pelo erro */
      if(e.k==='kick')tone(c,t,'sine',130,.16,.3,45);
      else if(e.k==='snare')hiss(c,t,.12,.14,'bandpass',1800);
      else if(e.k==='hat')hiss(c,t,.05,.06,'highpass',7000);
      else if(e.k==='bass')tone(c,t,id==='colapso'?'sawtooth':'triangle',hz(e.midi),spb*.8,id==='colapso'?.07:.16);
      else e.midi.forEach((m,i)=>tone(c,t+(id==='jazz'?i*.012:0),'sine',hz(m),spb*(id==='valsa'?.7:1.6),.032));
    }
    const say=(t,c)=>{S.say=t;S.sayC=c;S.sayT=.6};
    function judge(i,kind){
      const n=chart.notes[i];S.judged[i]=kind==='miss'?3:kind==='perf'?1:2;
      const p=pista(),X=p.x+n.lane*p.w+p.w/2;
      if(kind==='miss'){S.miss++;S.combo=0;S.fv=Math.max(0,S.fv-10);S.vivo[n.lane]=false;S.hum='sad';S.humT=.8;say('Errou','#ffb0a6');GX&&GX.comboBreak&&GX.comboBreak('rt');return}
      const perf=kind==='perf';perf?S.perf++:S.good++;S.combo++;S.best=Math.max(S.best,S.combo);
      const mult=(1+Math.min(1,Math.floor(S.combo/10)*.1))*(S.fever>0?2:1);
      S.score+=Math.round((perf?100:60)*mult);say(perf?'Perfeito':'Bom',perf?'#ffe08a':'#cfe8ff');S.vivo[n.lane]=true;S.hum=perf?'happy':'wink';S.humT=.6;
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
    function instrumento(c,lane,n){const t=c.currentTime+.005,saw=SONG.lead==='sawtooth',d=n.dur?Math.min(1.4,n.dur+.15):.28,r=n.r||[n.midi-24,n.midi-12,n.midi-5];
      tone(c,t,SONG.lead,hz(n.midi),d,(saw?.06:.13)*(lane===3?1.25:.8));if(S.fever>0)tone(c,t,SONG.lead,hz(n.midi+12),d*.8,saw?.03:.06);
      if(lane===0)tone(c,t,'triangle',hz(r[0]-12),.34,.2);else if(lane===1){tone(c,t,'sine',170,.12,.26,60);hiss(c,t,.1,.13,'bandpass',2100)}else if(lane===2)r.slice(1).forEach((m,i)=>tone(c,t+i*.008,'sine',hz(m+12),d,.045))}
    function solta(lane){const h=S.hold[lane];if(!h)return;S.hold[lane]=null;if(h.fim-T()<=.14){S.longas++;S.score+=Math.round(40*(S.fever>0?2:1));say('Sustentou','#ffe08a')}}
    function end(){
      if(S.over)return;S.over=true;
      const acc=total?(S.perf+S.good*.6)/total:0,rank=acc>=.95?'S':acc>=.85?'A':acc>=.7?'B':'C';
      const base={S:40,A:28,B:18,C:8}[rank];
      tally(q=>{q.fim=1});C.achieve?.('rt_primeira');
      if(rank==='S'){tally(q=>{q.s=1});C.achieve?.('rt_s')}
      if(id==='colapso'&&(rank==='S'||rank==='A')){tally(q=>{q.col=1});C.achieve?.('rt_colapso')}
      S.rw={ob:Math.round((acc>=.4?base:0)*gdMul38(C.gd)),why:'nota '+rank};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0},rc=GX.recorde('ritmo',id+':'+C.gd,S.score),qt=(n,a,b)=>`${n} ${n===1?a:b}`;
      C.finish({title:`${SONG.n}: nota ${rank}`,rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:acc>=.7}],unit:'pts',
        html:`<p>${qt(S.perf,'perfeito','perfeitos')}, ${qt(S.good,'bom','bons')} e ${qt(S.miss,'erro','erros')}. Precisão de ${Math.round(acc*100)}%, maior sequência ${S.best}${S.longas?`, ${qt(S.longas,'nota longa sustentada','notas longas sustentadas')}`:''}.</p><p>${PART[C.gd].n}. ${rc.novo?(rc.antes!=null?`Novo recorde: antes eram ${rc.antes}.`:'Primeira marca nesta partitura.'):`O seu recorde aqui é ${rc.melhor}.`}</p>`});
    }
    function step(dt){
      if(S.over||Date.now()<C.t0)return;
      if(S.cal){const q=S.cal,a=audio();q.t+=dt;const n=Math.floor((q.t+.12)/.6);if(n!==q.b&&q.t>.2){q.b=n;if(a){const w=a.currentTime+Math.max(0,n*.6-q.t);tone(a,w,'square',n%4?880:1180,.05,.12)}}return}
      if(S.humT>0)S.humT-=dt;const antes=S.t;void antes;
      for(let l=0;l<4;l++){const h=S.hold[l];if(!h)continue;h.ac+=dt;while(h.ac>=.1){h.ac-=.1;S.score+=S.fever>0?10:5}if(T()>=h.fim)solta(l)}
      S.t+=dt;if(S.sayT>0)S.sayT-=dt;if(S.fever>0){S.fever-=dt;if(S.fever<=0){S.fever=0;S.fv=0}}
      for(let l=0;l<4;l++){if(S.lit[l]>0)S.lit[l]-=dt;if(S.flash[l]>0)S.flash[l]-=dt*4}
      const c=audio();
      while(S.bi<chart.back.length&&chart.back[S.bi].t<=S.t+.12){const e=chart.back[S.bi++];if(c&&e.t>=S.t-.05)playBack(c,e,c.currentTime+Math.max(0,e.t-S.t))}
      while(S.ni<total&&(S.judged[S.ni]||chart.notes[S.ni].t<T()-GOOD-.02)){if(!S.judged[S.ni])judge(S.ni,'miss');S.ni++}
      if(S.t>=chart.len)end();
    }
    /* ---------- palco: três planos que respiram no tempo da música ---------- */
    const V=GX.palco({retrato:[480,770],paisagem:[820,560]}),pista=()=>V.id==='retrato'?{x:16,w:112,y:V.H-116}:{x:218,w:96,y:V.H-92};
    const cenario=()=>GX.bake(`rt:${id}:${V.W}x${V.H}`,V.W,V.H,(g,w,h,r)=>{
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
      const yDe=d=>HY-(d/TRAVEL)*(HY+30);
      for(let i=Math.max(0,S.ni-12);i<total;i++){const n=chart.notes[i],d=n.t-t;if(d>TRAVEL)break;const X=X0+n.lane*PW,h=S.hold[n.lane],preso=h&&h.i===i;
        if(n.dur&&(preso||!S.judged[i])){const y1=preso?HY:yDe(d),y2=yDe(Math.min(TRAVEL,d+n.dur));if(y2<y1){x.fillStyle=GX.rgba(COL[n.lane],preso?.85:.5);rr21(x,X+PW/2-13,y2,26,y1-y2,11);x.fill()}}
        if(S.judged[i])continue;x.drawImage(notaImg(n.lane,PW-14),X+7,yDe(d)-19,PW-14,38)}
      /* Ressonância e andamento da música */
      const bw=PW*4;x.fillStyle='rgba(10,7,16,.85)';x.fillRect(X0,0,bw,44);x.fillStyle='#3a2f4c';rr21(x,X0+12,26,bw-24,10,5);x.fill();x.fillStyle=feb?'#ff9be0':'#d9b8ff';const v=feb?S.fever/8:S.fv/100;if(v>.02){rr21(x,X0+12,26,(bw-24)*v,10,5);x.fill()}
      GX.hud.text(x,feb?'Ressonância: pontos em dobro':'Ressonância',X0+12,14,{size:14,stroke:0});GX.hud.text(x,Math.round(Math.max(0,Math.min(1,S.t/chart.len))*100)+'%',X0+bw-12,14,{size:14,al:'right',col:'#d9cee6',w:500,stroke:0});
      const cy=ret?262:120;if(S.combo>=2)GX.hud.text(x,String(S.combo),X0+bw/2,cy,{size:34+Math.min(14,S.combo/8),al:'center',col:feb?'#ffc4ee':'#fff',w:800});
      if(S.sayT>0){x.globalAlpha=Math.min(1,S.sayT*3);GX.hud.text(x,S.say,X0+bw/2,cy+38+(calm()?0:(1-S.sayT/.6)*-8),{size:22,al:'center',col:S.sayC});x.globalAlpha=1}
      const pri=chart.notes[0]?chart.notes[0].t:3;
      if(S.cal){x.fillStyle='rgba(10,7,16,.9)';x.fillRect(0,0,W,H);const c=S.cal,k=((c.t/.6)%1),n=Math.min(8,c.h.length);
        GX.hud.text(x,'Ajuste do atraso',W/2,H*.24,{size:26,al:'center',stroke:0});GX.linhas(x,'Feche os olhos se ajudar e toque junto com cada batida que você ouvir. Oito toques bastam.',W/2,H*.29,Math.min(400,W-60),{size:16,min:13,al:'center',col:'#e6dcf0',max:4});
        x.fillStyle='#ffd36b';x.beginPath();x.arc(W/2,H*.53,calm()?34:34+22*Math.max(0,1-k*3),0,TAU);x.fill();GX.hud.text(x,`${n} de 8`,W/2,H*.53+1,{size:18,al:'center',col:'#1b1424',stroke:0});
        if(!touch12())GX.hud.text(x,'Esc cancela',W/2,H*.68,{size:15,al:'center',col:'#cbbfd6',w:500,stroke:0});return}
      if(S.t<pri-.6&&!S.ini){const b2=calBtn();GX.linhas(x,'Cada pista é um instrumento. Errou, ele se cala até o próximo acerto.',X0+bw/2,b2.y-66,bw-40,{size:16,min:13,al:'center',col:'#f4ead6',max:3});
        GX.botao(x,{X:b2.x,Y:b2.y,w:b2.w,h:b2.h,txt:'Ajustar atraso do som',sub:(touch12()?'':'C · ')+(S.at?`agora ${S.at} ms`:'para fone sem fio'),size:16})}
    }
    function toca(lane){if(S.cal){const c=S.cal,d=((c.t/.6)%1);if(c.t<1.1)return;c.h.push((d>.5?d-1:d)*600);if(c.h.length>=8){const o=c.h.slice().sort((a,b)=>a-b),m=Math.round((o[3]+o[4])/2);S.at=Math.max(-250,Math.min(250,Math.abs(m)<12?0:m));try{localStorage.setItem(CALK,String(S.at))}catch(e){}S.cal=null;recomeca();say(S.at?`Atraso de ${S.at} ms guardado`:'Sem atraso','#ffd36b');S.sayT=2}return}hit(lane)}
    function recomeca(){S.t=-1.2;S.bi=0;S.ni=0;S.judged.fill(0);['score','combo','best','perf','good','miss','fv','fever'].forEach(k=>S[k]=0);S.hold=[null,null,null,null]}
    const calibra=()=>{if(S.over||S.cal||S.t>=(chart.notes[0]?.t||3)-.6)return false;S.cal={t:0,h:[],b:-1};return true};
    const dedos=new Map();
    return{
      g60intro:{title:SONG.n,sub:`${PART[C.gd].n}, ${total} notas`,acc:SONG.c},
      state:()=>S,reward:()=>S.rw,
      esc(){if(S.cal){S.cal=null;recomeca();return true}return false},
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
        S.ni=0;S.bi=chart.back.findIndex(e=>e.t>=S.t);if(S.bi<0)S.bi=chart.back.length;return true},
      end(){S.over=true;if(bus){try{bus.gain.cancelScheduledValues(0);bus.gain.value=0;bus.disconnect()}catch(e){}bus=null}}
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
