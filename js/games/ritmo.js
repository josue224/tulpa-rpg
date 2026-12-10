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
  const W=480,H=640,LANES=4,PW=96,X0=(W-LANES*PW)/2,HITY=540,TRAVEL=1.5;
  const COL=['#5fd07a','#6fb8ff','#d98bff','#ffd36b'],KEYS=['D','F','J','K'],CODE=['KeyD','KeyF','KeyJ','KeyK'];
  const PERF=.06,GOOD=.125,LATE=.17;
  const hz=m=>440*Math.pow(2,(m-69)/12);

  /* ---------- partituras ---------- */
  const SONGS={
    jazz:{n:'Jazz da Mansão',diff:'Fácil',c:'#5fd07a',bpm:96,beats:4,bars:28,swing:.16,
      chords:[[50,53,57,60],[43,47,50,53],[48,52,55,59],[45,49,52,55]],
      /* posições em colcheias dentro do compasso; escolhidas por compasso */
      cells:[[0,2,4,6],[0,3,4],[0,2,5,6],[2,4,6],[0,4,5,6]],lead:'triangle'},
    valsa:{n:'Valsa do Perseus',diff:'Médio',c:'#6fb8ff',bpm:150,beats:3,bars:56,swing:0,
      chords:[[45,52,57,60],[40,47,52,56],[41,48,53,57],[40,47,52,56],[38,45,50,53],[45,52,57,60],[40,47,52,56],[45,52,57,60]],
      cells:[[0,2,4],[0,3,4,5],[0,1,2,4],[0,2,3,4],[0,4,5]],lead:'sine'},
    colapso:{n:'Colapso da Interferência',diff:'Difícil',c:'#ff5d8a',bpm:140,beats:4,bars:36,swing:0,
      chords:[[40,47,52,55],[41,48,53,56],[38,45,50,53],[40,47,52,58]],
      cells:[[0,1,2,4,6,7],[0,2,3,4,6],[0,1,3,4,5,7],[0,2,4,5,6,7],[1,2,3,5,7]],lead:'sawtooth',chord:true}};
  function seeded(s){let a=2166136261;for(const c of s){a^=c.charCodeAt(0);a=Math.imul(a,16777619)}return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  /* devolve {notes:[{t,lane,midi}], back:[{t,k,midi}], len} */
  function build(id){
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
        notes.push({t,lane:m.lane,midi});
        if(S.chord&&i===0&&bar%4===3)notes.push({t,lane:(m.lane+2)%4,midi:midi+7});
      });
      if(last)notes.push({t:t0+barLen,lane:1,midi:ch[0]+24},{t:t0+barLen,lane:2,midi:ch[2]+24});
    }
    notes.sort((a,b)=>a.t-b.t);back.sort((a,b)=>a.t-b.t);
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
    const id=SONGS[C.room.opt&&C.room.opt.m]?C.room.opt.m:'jazz',SONG=SONGS[id],chart=build(id);
    const total=chart.notes.length;
    const S={t:-1.2,ni:0,bi:0,score:0,combo:0,best:0,perf:0,good:0,miss:0,fever:0,fv:0,over:false,rw:null,judged:new Array(total).fill(0),lit:[0,0,0,0],say:'',sayT:0,sayC:'#fff',flash:[0,0,0,0]};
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
      const spb=60/SONG.bpm;
      if(e.k==='kick')tone(c,t,'sine',130,.16,.3,45);
      else if(e.k==='snare')hiss(c,t,.12,.14,'bandpass',1800);
      else if(e.k==='hat')hiss(c,t,.05,.06,'highpass',7000);
      else if(e.k==='bass')tone(c,t,id==='colapso'?'sawtooth':'triangle',hz(e.midi),spb*.8,id==='colapso'?.07:.16);
      else e.midi.forEach((m,i)=>tone(c,t+(id==='jazz'?i*.012:0),'sine',hz(m),spb*(id==='valsa'?.7:1.6),.032));
    }
    const say=(t,c)=>{S.say=t;S.sayC=c;S.sayT=.6};
    function judge(i,kind){
      const n=chart.notes[i];S.judged[i]=kind==='miss'?3:kind==='perf'?1:2;
      const X=X0+n.lane*PW+PW/2;
      if(kind==='miss'){S.miss++;S.combo=0;S.fv=Math.max(0,S.fv-10);say('ERROU','#ff6a6a');GX&&GX.comboBreak&&GX.comboBreak('rt');return}
      const perf=kind==='perf';perf?S.perf++:S.good++;S.combo++;S.best=Math.max(S.best,S.combo);
      const mult=(1+Math.min(1,Math.floor(S.combo/10)*.1))*(S.fever>0?2:1);
      S.score+=Math.round((perf?100:60)*mult);say(perf?'PERFEITO':'BOM',perf?'#ffe08a':'#8fd8ff');
      S.flash[n.lane]=1;
      GX&&GX.emit&&GX.emit(perf?'brilho':'impacto',X,HITY,{col:COL[n.lane]});
      if(S.fever<=0){S.fv=Math.min(100,S.fv+(perf?4:2));if(S.fv>=100){S.fever=8;S.fv=100;tally(q=>{q.febre=1});C.achieve?.('rt_febre');say('RESSONÂNCIA 2x','#ff8ae0');GX&&GX.celebrate&&GX.celebrate(W/2,H*.4,{col:'#ff8ae0'});fx5('mgWin')}}
      if(S.combo%25===0){GX&&GX.pop&&GX.pop(W/2,260,S.combo+' em sequência!',{col:'#ffe08a',size:24})}
    }
    function hit(lane){
      if(S.over)return;S.lit[lane]=.14;
      let bi=-1,bd=LATE;
      for(let i=S.ni;i<total;i++){const n=chart.notes[i],d=n.t-S.t;if(d>LATE)break;if(n.lane===lane&&!S.judged[i]&&Math.abs(d)<bd){bd=Math.abs(d);bi=i}}
      const c=audio();
      if(bi<0){return}
      const kind=bd<=PERF?'perf':bd<=GOOD?'good':'miss';
      if(c&&kind!=='miss')tone(c,c.currentTime+.005,SONG.lead,hz(chart.notes[bi].midi),.28,SONG.lead==='sawtooth'?.07:.16);
      judge(bi,kind);
    }
    function end(){
      if(S.over)return;S.over=true;
      const acc=total?(S.perf+S.good*.6)/total:0,rank=acc>=.95?'S':acc>=.85?'A':acc>=.7?'B':'C';
      const base={S:40,A:28,B:18,C:8}[rank];
      tally(q=>{q.fim=1});C.achieve?.('rt_primeira');
      if(rank==='S'){tally(q=>{q.s=1});C.achieve?.('rt_s')}
      if(id==='colapso'&&(rank==='S'||rank==='A')){tally(q=>{q.col=1});C.achieve?.('rt_colapso')}
      S.rw={ob:Math.round((acc>=.4?base:0)*gdMul38(C.gd)),why:'nota '+rank};
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      C.finish({title:`🎼 ${SONG.n} · Nota ${rank}`,rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:acc>=.7}],unit:'pts',
        html:`<p><b style="font-size:2em">${rank}</b></p><p>${S.perf} perfeitos · ${S.good} bons · ${S.miss} erros · maior sequência ${S.best} · precisão ${Math.round(acc*100)}%</p>`});
    }
    function step(dt){
      if(S.over||Date.now()<C.t0)return;
      S.t+=dt;if(S.sayT>0)S.sayT-=dt;if(S.fever>0){S.fever-=dt;if(S.fever<=0){S.fever=0;S.fv=0}}
      for(let l=0;l<4;l++){if(S.lit[l]>0)S.lit[l]-=dt;if(S.flash[l]>0)S.flash[l]-=dt*4}
      const c=audio();
      while(S.bi<chart.back.length&&chart.back[S.bi].t<=S.t+.12){const e=chart.back[S.bi++];if(c&&e.t>=S.t-.05)playBack(c,e,c.currentTime+Math.max(0,e.t-S.t))}
      while(S.ni<total&&(S.judged[S.ni]||chart.notes[S.ni].t<S.t-GOOD-.02)){if(!S.judged[S.ni])judge(S.ni,'miss');S.ni++}
      if(S.t>=chart.len)end();
    }
    function draw(x){
      const feb=S.fever>0,pulse=calm()?0:Math.max(0,1-((S.t/(60/SONG.bpm))%1)*3);
      const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,feb?'#2a0b2e':'#0d0a1c');bg.addColorStop(1,feb?'#4a1440':'#161230');x.fillStyle=bg;x.fillRect(0,0,W,H);
      for(let l=0;l<4;l++){const X=X0+l*PW;
        x.fillStyle=l%2?'rgba(255,255,255,.03)':'rgba(255,255,255,.06)';x.fillRect(X,0,PW,H);
        if(S.lit[l]>0){const g=x.createLinearGradient(0,HITY-240,0,HITY);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,GX.rgba(COL[l],.45));x.fillStyle=g;x.fillRect(X,HITY-240,PW,240)}
        x.strokeStyle=COL[l];x.lineWidth=S.lit[l]>0?6:3;x.fillStyle=GX.rgba(COL[l],.15+(S.flash[l]>0?S.flash[l]*.5:pulse*.1));rr21(x,X+8,HITY-18,PW-16,36,12);x.fill();x.stroke();
        GX.hud.text(x,KEYS[l],X+PW/2,HITY+46,{size:20,al:'center',col:'#fff',w:900});
      }
      for(let i=S.ni;i<total;i++){const n=chart.notes[i],d=n.t-S.t;if(d>TRAVEL)break;if(S.judged[i])continue;
        const y=HITY-(d/TRAVEL)*(HITY+30),X=X0+n.lane*PW;
        x.fillStyle=COL[n.lane];rr21(x,X+10,y-13,PW-20,26,10);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.fillRect(X+22,y-7,PW-44,4)}
      /* barra de ressonância e progresso */
      x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,58);
      x.fillStyle='#241a38';x.fillRect(12,40,W-24,10);x.fillStyle=feb?'#ff8ae0':'#d98bff';x.fillRect(12,40,(W-24)*(feb?S.fever/8:S.fv/100),10);
      GX.hud.text(x,SONG.n+' · '+SONG.diff,12,18,{size:13,col:'#fff',w:800,max:250});
      GX.hud.text(x,String(S.score),W-12,18,{size:20,al:'right',col:'#ffe08a',w:900});
      x.fillStyle=SONG.c;x.fillRect(0,56,W*Math.max(0,Math.min(1,S.t/chart.len)),3);
      if(S.combo>=2)GX.hud.text(x,S.combo+' combo'+(feb?' · 2x':''),W/2,150,{size:26,al:'center',col:feb?'#ff8ae0':'#fff',w:900,stroke:true});
      if(S.sayT>0)GX.hud.text(x,S.say,W/2,188,{size:22,al:'center',col:S.sayC,w:900,stroke:true});
      if(S.t<2*60/SONG.bpm)GX.hud.text(x,'Toque na pista quando a nota chegar à marca',W/2,300,{size:14,al:'center',col:'#cbbfe0',max:W-30});
      if(feb){x.strokeStyle='rgba(255,138,224,'+(.35+pulse*.5)+')';x.lineWidth=8;x.strokeRect(4,4,W-8,H-8)}
    }
    return{
      g60intro:{title:SONG.n,sub:SONG.diff+' · '+total+' notas',acc:SONG.c},
      state:()=>S,reward:()=>S.rw,
      next(){return{opt:{...C.room.opt},label:'Tocar de novo'}},
      key(code,down){if(!down)return;const l=CODE.indexOf(code);if(l>=0)hit(l)},
      ptr(t,x){if(t!=='down')return;const l=Math.floor((x-X0)/PW);if(l>=0&&l<4)hit(l)},
      step(dt){step(dt);
        C.hud(GX.chips([{icon:'estrela',label:'Pontos',value:S.score,tone:'ok'},{icon:'espiral',label:'Sequência',value:S.combo},{icon:'coroa',label:'Melhor',value:S.best}]))},
      msg(){},left(){},draw,
      getState(){return S.over||S.t<=0?null:{id,t:S.t,score:S.score,combo:S.combo,best:S.best,perf:S.perf,good:S.good,miss:S.miss,fv:S.fv,judged:S.judged.join('')}},
      restoreState(o){
        if(!o||o.id!==id||typeof o.judged!=='string'||o.judged.length!==total)return false;
        ['score','combo','best','perf','good','miss','fv'].forEach(k=>S[k]=Number(o[k])||0);
        S.judged=[...o.judged].map(Number);
        S.t=Math.max(-1.2,(Number(o.t)||0)-2);/* volta dois segundos para pegar o compasso */
        S.ni=0;S.bi=chart.back.findIndex(e=>e.t>=S.t);if(S.bi<0)S.bi=chart.back.length;return true},
      end(){S.over=true;if(bus){try{bus.gain.cancelScheduledValues(0);bus.gain.value=0;bus.disconnect()}catch(e){}bus=null}}
    };
  }
  window.T3&&(T3.ritmoChart=build);
  defineArcadeGame('ritmo',{name:'Ritmo da Ressonância',short:'Ressonância',ico:'🎼',status:'ready',make:ritmo,modes:['solo'],max:1,rec:true,unit:'pts',W,H,pad:'',
    solo:'🎯 Tocar',
    desc:'Ritmo de quatro pistas com três músicas próprias: Jazz da Mansão, Valsa do Perseus e Colapso da Interferência. Encha a barra para entrar em Ressonância (pontos em dobro).',
    rule:'Toque a pista quando a nota alcançar a marca: PERFEITO, BOM ou ERROU. A sequência aumenta o multiplicador. Com a barra cheia, a Ressonância dobra os pontos por 8 segundos. No fim você recebe uma nota S, A, B ou C.',
    keys:'D F J K',touch:'Toque direto nas quatro pistas',
    setup:{def:()=>({m:'jazz'}),intro:()=>'Escolha a música. Use fones se puder.',
      fields:()=>[{k:'m',l:'Música',opts:Object.keys(SONGS).map(k=>({v:k,n:SONGS[k].n,ico:{jazz:'🎷',valsa:'🐈',colapso:'🌋'}[k],d:SONGS[k].diff+' · '+SONGS[k].bpm+' BPM'}))}],
      fix:o=>{if(!SONGS[o.m])o.m='jazz'},sum:o=>'Nota por precisão: S 95%, A 85%, B 70%.'}});
  console.info('[Tulpa] Ritmo da Ressonância carregado');
})();
