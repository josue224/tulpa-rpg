/* ===================================================================
   TULPA · ARCADE · 🥋 CARD-JITSU DO DOJO (id: card_jitsu)
   Sob demanda (js/60d). IIFE, sem globais. Duelo de cartas dos 5
   Elementos no Ciclo (Fé→Natureza→Inexistência→Ilusão→Verdade→Fé):
   cada Elemento vence o seguinte; pares não adjacentes e o mesmo
   Elemento se decidem pelo poder (2–12). Cartas de Sub-elemento têm
   efeito na rodada seguinte. Vence quem tiver 3 vitórias de 3
   Elementos diferentes OU 3 do mesmo Elemento em 3 cores (faixas de
   poder). Solo contra o Perseus ou PvP por convite (anfitrião
   autoritativo, só ele chama C.finish; cada um recebe só a própria
   mão). Rende XP de faixa do Dojo (mesma chave do Dojo da Vila).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcJitsu)return;window.__arcJitsu=true;
  const W=480,H=640,TAU=Math.PI*2;
  const EL=[{n:'Natureza',c:'#3fae5a',g:'🌿'},{n:'Inexistência',c:'#7a5ab8',g:'◐'},{n:'Ilusão',c:'#d060e6',g:'🌀'},{n:'Verdade',c:'#e8b83c',g:'👁'},{n:'Fé',c:'#5aa7e8',g:'✶'}];
  const SUB=[{n:'Sol',c:'#ffc060',g:'☀',par:[4,0],d:'Seus Fé e Natureza ganham +2 de poder na próxima rodada.'},
    {n:'Desrealização',c:'#9fe0b8',g:'◌',par:[0,1],d:'Na próxima rodada, vence o MENOR poder nos empates numéricos.'},
    {n:'Pofenia',c:'#b58cf0',g:'▣',par:[1,2],d:'Sua próxima vitória conta como Inexistência ou Ilusão.'},
    {n:'Confabulação',c:'#f0b080',g:'✎',par:[2,3],d:'Bloqueia um Elemento da mão do rival na próxima rodada.'},
    {n:'Metáfora',c:'#9fe4f8',g:'❖',par:[3,4],d:'Revela uma carta da mão do rival na próxima rodada.'},
    /* cartas de poder: servem a qualquer Elemento */
    {n:'Selo de Guarda',g:'🛡',c:'#8fd8ff',par:null,d:'Se você perder a rodada, o rival não leva a vitória.'},
    {n:'Fúria do Véu',g:'🔥',c:'#ff8a5c',par:null,d:'Na próxima rodada, todas as suas cartas ganham +3 de poder.'}];
  const BAND=['Bronze','Prata','Ouro'],BANDC=['#b87a45','#c8d0dc','#ffd36b'];
  const band=p=>p<=5?0:p<=8?1:2;
  const beats=(a,b)=>(a+1)%5===b;
  const BELT=[[0,'Branca'],[10,'Amarela'],[30,'Laranja'],[60,'Verde'],[100,'Azul'],[150,'Vermelha'],[210,'Roxa'],[280,'Marrom'],[360,'Preta'],[500,'Mestre do Véu']];
  const NEW=[['cj_diverso','🎴','Três Caminhos','Vença o Card-Jitsu com vitórias de 3 Elementos diferentes.'],['cj_cores','🌈','Três Cores','Vença com 3 cartas do mesmo Elemento de cores diferentes.'],
    ['cj_pofenia','▣','Conversão de Pofenia','Vença uma rodada usando a conversão de Pofenia.'],['cj_mestre','🥋','Mestre do Dojo','Vença o Perseus no Difícil do Card-Jitsu.'],['cj_preta','🖤','Faixa Preta do Véu','Alcance a Faixa Preta do Dojo.',1],['cj_veu','👁️','Além da Faixa','Vença o Desafio do Mestre Perseus.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().cj||{};
  Object.assign(PROG20,{cj_diverso:()=>[pg().div?1:0,1],cj_cores:()=>[pg().cor?1:0,1],cj_pofenia:()=>[pg().pof?1:0,1],cj_mestre:()=>[pg().mestre?1:0,1],cj_preta:()=>[pg().preta?1:0,1],cj_veu:()=>[pg().veu?1:0,1]});
  const tally=f=>progPut38(q=>{q.cj=q.cj||{};f(q.cj)});
  /* XP do Dojo: mesma chave do Dojo da Vila (w, l e xp; sem xp = w×10) */
  const dkey=()=>'tulpa_dojo_'+((typeof uid3==='function'&&uid3())||(window.__tulpaUid&&window.__tulpaUid())||'anon');
  function dojoGet(){let o=null;try{o=JSON.parse(localStorage.getItem(dkey())||'null')}catch(e){}o=o||{};const w=Math.max(0,o.w|0),l=Math.max(0,o.l|0);return{w,l,xp:o.xp==null?w*10:Math.max(0,o.xp|0)}}
  const BELTC=['#f2efe6','#ffd84d','#ff9a3d','#46b86a','#4f9be8','#e0484f','#8f62d6','#8a5a34','#23202b','#e9d9ff'];
  S5.cjCer=t=>[392,523,659,784,1047].forEach((f,i)=>{o5('triangle',f,t+i*.14,.5,{gain:.06,wet:.7});o5('sine',f*2,t+i*.14,.3,{gain:.02,wet:.7})});
  const beltIdx=xp=>{let i=0;BELT.forEach((b,k)=>{if(xp>=b[0])i=k});return i};
  function dojoAward(win,gain,master){const s=dojoGet(),b0=beltIdx(s.xp);if(win)s.w++;else s.l++;s.xp+=gain;
    /* vencer o Desafio do Mestre já de Faixa Preta leva ao grau máximo */
    if(master&&win&&b0>=8)s.xp=Math.max(s.xp,BELT[9][0]);try{localStorage.setItem(dkey(),JSON.stringify(s))}catch(e){}
    const b1=beltIdx(s.xp);if(b1>=8){tally(q=>{q.preta=1});C0&&C0.achieve&&C0.achieve('cj_preta')}return{s,b0,b1}}
  let C0=null;

  function mkDeckCard(mode){let e,p=2+Math.floor(Math.random()*11),s=-1;
    const pool=mode==='trio'?[4,0,1]:[0,1,2,3,4];
    const k=Math.random();
    if(mode!=='trio'&&k<.14){s=Math.floor(Math.random()*5);e=SUB[s].par[Math.floor(Math.random()*2)]}
    else{e=pool[Math.floor(Math.random()*pool.length)];if(mode!=='trio'&&k>.94)s=5+Math.floor(Math.random()*2)}
    return{e,p,s}}
  function fill(hand,mode){while(hand.length<5){const c=mkDeckCard(mode);if(c.s>=0&&hand.some(h=>h.s>=0))continue;hand.push(c)}}
  const ser=c=>[c.e,c.p,c.s];const des=a=>({e:a[0]|0,p:a[1]|0,s:a[2]==null?-1:a[2]|0});

  function jitsu(C){
    C0=C;const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#d24141'});
    const o=C.room.opt||{},mode=o.fm==='trio'?'trio':'cls',net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const master=!net&&o.fm==='mestre';
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const diffN={facil:1,medio:2,dificil:3,pesadelo:4}[C.diff]||2;
    const info=u=>u==='~ai'?{n:master?'👁 Mestre Perseus':'Perseus Sensei · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const ELS=mode==='trio'?[4,0,1]:[0,1,2,3,4];
    const S={h:[[],[]],won:[[],[]],rd:1,ch:[-1,-1],ph:'pick',t:0,tEnd:0,fx:[{},{}],nx:[{},{}],block:[-1,-1],peek:[-1,-1],res:null,over:false,rw:null,sel:-1,hint:'',hintT:0,xp:null,revT:0,btn:null,nfoe:5,showSub:-1};
    if(host){fill(S.h[0],mode);fill(S.h[1],mode);beginRound()}
    /* ---------- regras ---------- */
    function pw(side,c,fx){let p=c.p;if(fx[side]&&fx[side].sol&&(c.e===4||c.e===0))p+=2;if(fx[side]&&fx[side].fur)p+=3;return p}
    function resolve(a,b){const fx=S.fx,inv=!!(fx[0].des||fx[1].des);const pa=pw(0,a,fx),pb=pw(1,b,fx);
      const cmp=()=>pa===pb?-1:((pa>pb)!==inv?0:1);
      if(a.e===b.e)return cmp();
      if(beats(a.e,b.e))return 0;if(beats(b.e,a.e))return 1;return cmp()}
    function checkWin(side){const w=S.won[side];const els=new Set(w.map(x=>x.e));
      if(els.size>=3)return 'div';
      for(const e of els){const bs=new Set(w.filter(x=>x.e===e).map(x=>x.b));if(bs.size>=3)return 'cor'}return null}
    function beginRound(){S.fx=S.nx;S.nx=[{},{}];S.ch=[-1,-1];S.ph='pick';S.res=null;S.block=[-1,-1];S.peek=[-1,-1];
      for(let s=0;s<2;s++){const f=S.fx[s];if(f.conf){const d=1-s,h=S.h[d];const order=h.map((c,i)=>i).sort((a,b)=>h[b].p-h[a].p);
          for(const i of order){const e=h[i].e;if(h.some(c=>c.e!==e)){S.block[d]=e;break}}}
        if(f.met){const d=1-s;S.peek[s]=Math.floor(Math.random()*S.h[d].length)}}
      S.tEnd=Date.now()+25000;if(!pvp&&S.h[1].length)aiPick();bcast()}
    function aiPick(){const h=S.h[1],ok=h.map((c,i)=>i).filter(i=>S.block[1]!==h[i].e||h.every(c=>c.e===S.block[1]));if(!ok.length)return;
      let pick;
      if(diffN===1)pick=ok[Math.floor(Math.random()*ok.length)];
      else{const need=new Set(S.won[1].map(x=>x.e));const score=i=>{const c=h[i];let sc=0;
          /* contra um adversário ainda oculto: valor esperado sobre os 5 Elementos */
          ELS.forEach(e=>{if(beats(c.e,e))sc+=1;else if(beats(e,c.e))sc-=1;else sc+=(c.p-7)/12});
          if(c.e!==undefined&&!need.has(c.e))sc+=diffN>=3?1.2:.5;
          if(c.s>=0)sc+=diffN>=3?.6:0;
          if(S.peek[1]>=0){}
          return sc+Math.random()*(diffN>=3?.2:.9)};
        pick=ok.reduce((b,i)=>score(i)>score(b)?i:b,ok[0])}
      S.ch[1]=pick}
    function play(){/* host: ambos escolheram */
      const a=S.h[0][S.ch[0]],b=S.h[1][S.ch[1]];if(!a||!b)return;
      const r=resolve(a,b);S.ph='reveal';S.revT=performance.now()+2600;
      const rec={a:ser(a),b:ser(b),w:r,conv:null,guard:false,fxA:S.fx[0],fxB:S.fx[1]};
      if(r>=0&&(r===0?b:a).s===5)rec.guard=true;
      if(r>=0&&!rec.guard){const side=r,card=side===0?a:b;let e=card.e;const fx=S.fx[side];
        if(fx.pof){const have=new Set(S.won[side].map(x=>x.e));const pick=[1,2].find(x=>!have.has(x));e=pick==null?1:pick;rec.conv=e;if(side===mySide){tally(q=>{q.pof=1});C.achieve?.('cj_pofenia')}}
        S.won[side].push({e,b:band(card.p),p:card.p,s:card.s})}
      /* efeitos de Sub-elemento valem na rodada seguinte */
      [[0,a],[1,b]].forEach(([s,c])=>{if(c.s>=0){const k=['sol','des','pof','conf','met',null,'fur'][c.s];if(k)S.nx[s][k]=true}});
      S.h[0].splice(S.ch[0],1);S.h[1].splice(S.ch[1],1);fill(S.h[0],mode);fill(S.h[1],mode);
      S.res=rec;S.rd++;
      const w0=checkWin(0),w1=checkWin(1);let end=null;
      if(w0||w1){const win=w0&&w1?(S.won[0].length>=S.won[1].length?0:1):w0?0:1;end={win,how:win===0?w0:w1}}
      else if(S.rd>16){const d=S.won[0].length-S.won[1].length;end={win:d===0?-1:d>0?0:1,how:'tempo'}}
      S.end=end;fx5(r===mySide?'mgWin':r<0?'click':'mgLose');
      bcast()}
    function afterReveal(){if(S.end){fin(S.end.win,S.end.how);return}beginRound()}
    function fin(win,how){if(S.over||!host)return;S.over=true;S.ph='over';
      const youWon=win===mySide;
      const gain=youWon?(master?80:15+diffN*5):5;const res=dojoAward(youWon,gain,master);S.xp=res;
      if(youWon&&master){tally(q=>{q.veu=1});C.achieve?.('cj_veu')}
      if(youWon&&how==='div'){tally(q=>{q.div=1});C.achieve?.('cj_diverso')}
      if(youWon&&how==='cor'){tally(q=>{q.cor=1});C.achieve?.('cj_cores')}
      if(youWon&&!pvp&&(C.diff==='dificil'||C.diff==='pesadelo')){tally(q=>{q.mestre=1});C.achieve?.('cj_mestre')}
      S.rw={ob:Math.round((youWon?(pvp?22:master?40:14+diffN*3):4)*gdMul38(C.gd)),why:master?'Desafio do Mestre':'Card-Jitsu'};
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:S.won[i].length,w:i===win}));
      const why=how==='div'?'3 Elementos diferentes':how==='cor'?'3 cores do mesmo Elemento':'pelo tempo';
      const up=res.b1>res.b0;
      const cer=up?`<div class="cj-cer" role="status"><span class="cj-halo" aria-hidden="true">🥋</span><span class="cj-belt" style="--belt:${BELTC[res.b1]}" aria-hidden="true"></span><b>Promovido à Faixa ${BELT[res.b1][1]}!</b></div>`:'';
      if(up)setTimeout(()=>{fx5('cjCer');GX&&GX.celebrate&&GX.celebrate(W/2,H*.35,{col:BELTC[res.b1]})},500);
      bcast();C.finish({title:win<0?'🥋 Empate no Dojo':youWon?'🥋 Vitória no Dojo!':`🥋 ${info(ids[win]).n} venceu`,rows,unit:'vitórias',html:`<p>Condição: ${why}.</p><p>Faixa ${BELT[res.b1][1]} · +${gain} XP (${res.s.xp} no total).</p>${cer}`})}
    /* ---------- rede ---------- */
    function bcast(){if(!(net&&host))return;
      C.send('tstate',{k:'st',h:S.h[1].map(ser),n0:S.h[0].length,won:S.won,rd:S.rd,ch:[S.ch[0]>=0?1:0,S.ch[1]>=0?1:0],ph:S.ph,left:Math.max(0,Math.round((S.tEnd-Date.now())/1000)),
        block:S.block,fx:S.fx,peek:S.peek[1]>=0?ser(S.h[0][S.peek[1]]||[0,0,-1]):null,
        res:S.ph==='reveal'||S.ph==='over'?S.res:null,over:S.over,end:S.end||null,rwx:S.xp?{xp:S.xp.s.xp,b:S.xp.b1}:null})}
    function mine(){return S.h[mySide]}
    function choose(i){if(S.over||S.ph!=='pick'||S.ch[mySide]>=0)return;const h=mine();if(!h[i])return;
      if(S.block[mySide]===h[i].e&&!h.every(c=>c.e===S.block[mySide])){S.hint='Esse Elemento está bloqueado nesta rodada.';S.hintT=performance.now()+1800;fx5('error');return}
      if(host){S.ch[0]=i;fx5('confirm');
        /* o Mestre às vezes lê a sua intenção e responde com o que vence */
        if(master&&Math.random()<.45){const mine=h[i],k=S.h[1].findIndex((c,j)=>resolve(mine,c)===1&&(S.block[1]!==c.e||S.h[1].every(q=>q.e===S.block[1])));if(k>=0)S.ch[1]=k}
        if(!pvp||S.ch[1]>=0)play();else bcast()}
      else{C.send('tmove',{k:'pick',i});S.ch[mySide]=i;fx5('confirm')}}
    /* choque das cartas: partículas dos dois Elementos no meio da arena */
    const PRE=['folhas','fumaca','brilho','brilho','explosao'];let seen=0;
    function clash(){
      if(S.ph!=='reveal'&&S.ph!=='over'){return}
      const r=S.res;if(!r||seen===S.rd)return;seen=S.rd;S.clashT=performance.now();
      const a=des(r.a),b=des(r.b),cy=235;
      [a,b].forEach((c,i)=>GX.emit&&GX.emit(PRE[c.e],W/2+(i?14:-14),cy,{col:EL[c.e].c,amount:1.2}));
      GX.impact&&GX.impact(W/2,cy,{col:r.w<0?'#c8d0dc':EL[(r.w===0?a:b).e].c,force:1.1});
      if(r.w===mySide)GX.combo&&GX.combo(W/2,150,{key:'cj',window:90000,col:'#8fe4a0'});else if(r.w>=0)GX.comboBreak&&GX.comboBreak('cj');
      if(r.guard)GX.pop&&GX.pop(W/2,cy-60,'🛡 Selo de Guarda!',{col:'#8fd8ff',size:20});
    }
    function cardAt(x,y){const X0=20,w=84,g=5,Y=H-150;if(y<Y-16||y>Y+130)return-1;const i=Math.floor((x-X0)/(w+g));if(i<0||i>4)return-1;return(x-X0)-i*(w+g)<=w?i:-1}
    /* ---------- desenho ---------- */
    function card(x,X,Y,w,h,c,o2){o2=o2||{};
      if(!c||o2.back){const g=x.createLinearGradient(X,Y,X+w,Y+h);g.addColorStop(0,'#3a1d2c');g.addColorStop(1,'#1c0e18');x.fillStyle=g;rr21(x,X,Y,w,h,8);x.fill();x.strokeStyle='#8a5a3a';x.lineWidth=2;x.stroke();
        x.strokeStyle='rgba(255,210,160,.25)';x.beginPath();x.arc(X+w/2,Y+h/2,w*.28,0,TAU);x.stroke();GX.hud.text(x,'🥋',X+w/2,Y+h/2,{size:Math.round(w*.34),al:'center'});return}
      const e=EL[c.e],sub=c.s>=0?SUB[c.s]:null,col=e.c;
      const g=x.createLinearGradient(X,Y,X,Y+h);g.addColorStop(0,GX.shade(col,.25));g.addColorStop(1,GX.shade(col,-.45));x.fillStyle=g;rr21(x,X,Y,w,h,8);x.fill();
      x.strokeStyle=sub?sub.c:(o2.sel?'#fff':'rgba(0,0,0,.55)');x.lineWidth=sub||o2.sel?3:2;x.stroke();
      GX.hud.text(x,String(c.p),X+8,Y+17,{size:Math.round(w*.26),col:'#fff',w:900,stroke:true});
      GX.hud.text(x,e.g,X+w/2,Y+h*.5,{size:Math.round(w*.44),al:'center'});
      GX.hud.text(x,e.n,X+w/2,Y+h-22,{size:Math.max(8,Math.round(w*.115)),al:'center',col:'#fff',max:w-6,stroke:true});
      x.fillStyle=BANDC[band(c.p)];x.fillRect(X+8,Y+h-12,w-16,5);
      if(sub){x.fillStyle=sub.c;x.beginPath();x.arc(X+w-14,Y+14,11,0,TAU);x.fill();GX.hud.text(x,sub.g,X+w-14,Y+14,{size:12,al:'center',col:'#10102a'})}
      if(o2.blocked){x.fillStyle='rgba(10,10,20,.62)';rr21(x,X,Y,w,h,8);x.fill();GX.hud.text(x,'⛔',X+w/2,Y+h/2,{size:26,al:'center'})}}
    function pentagon(x,cx,cy,r){const pts=ELS.map((e,i)=>{const a=-Math.PI/2+i*TAU/ELS.length;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r,e]});
      /* ordem do Ciclo: cada Elemento aponta para o que vence (e+1) */
      const full=ELS.length===5;
      pts.forEach((p,i)=>{pts.forEach((q,j)=>{if(beats(p[2],q[2])){x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.5;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke();
          const ang=Math.atan2(q[1]-p[1],q[0]-p[0]),mx=p[0]+(q[0]-p[0])*.62,my=p[1]+(q[1]-p[1])*.62;x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.moveTo(mx+Math.cos(ang)*5,my+Math.sin(ang)*5);x.lineTo(mx+Math.cos(ang+2.5)*5,my+Math.sin(ang+2.5)*5);x.lineTo(mx+Math.cos(ang-2.5)*5,my+Math.sin(ang-2.5)*5);x.fill()}})});
      pts.forEach(p=>{x.fillStyle=EL[p[2]].c;x.beginPath();x.arc(p[0],p[1],10,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();GX.hud.text(x,EL[p[2]].g,p[0],p[1]+1,{size:11,al:'center'})});
      void full}
    function wonStrip(x,side,X,Y){S.won[side].forEach((w,i)=>{const cx=X+i*30;x.fillStyle=EL[w.e].c;rr21(x,cx,Y,26,20,4);x.fill();x.strokeStyle=BANDC[w.b];x.lineWidth=2.5;x.stroke();GX.hud.text(x,EL[w.e].g,cx+13,Y+11,{size:11,al:'center'})})}
    return{
      g60intro:{title:'Card-Jitsu do Dojo',sub:mode==='trio'?'Trio Clássico · 3 Elementos':'Os 5 Elementos do Ciclo',acc:'#d24141'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:o,label:'Novo duelo'}},
      key(code,down){if(!down)return;const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4}[code];if(n!=null){if(S.sel===n)choose(n);else S.sel=n}if(code==='Enter'&&S.sel>=0)choose(S.sel)},
      ptr(t,x,y){if(t!=='down')return;const i=cardAt(x,y);if(i>=0){if(S.sel===i)choose(i);else{S.sel=i;fx5('click')}return}
        if(S.btn&&x>=S.btn.x&&x<=S.btn.x+S.btn.w&&y>=S.btn.y&&y<=S.btn.y+S.btn.h&&S.sel>=0)choose(S.sel)},
      step(){
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        if(host){if(S.ph==='pick'&&!S.over){if(Date.now()>S.tEnd){for(let s=0;s<2;s++)if(S.ch[s]<0&&(s===0||pvp)){const h=S.h[s];const ok=h.map((c,i)=>i).filter(i=>S.block[s]!==h[i].e||h.every(c=>c.e===S.block[s]));S.ch[s]=ok[Math.floor(Math.random()*ok.length)]}
              if(!pvp&&S.ch[1]<0)aiPick();play()}}
          else if(S.ph==='reveal'&&performance.now()>S.revT)afterReveal()}
        clash();
        const left=S.ph==='pick'?Math.max(0,Math.ceil(host?(S.tEnd-Date.now())/1000:S.left||0)):0;
        if(!host&&S.ph==='pick'&&performance.now()>(S.lastTick||0)+1000){S.lastTick=performance.now();if(S.left>0)S.left--}
        C.hud(GX.chips([{icon:'olho',label:'Rodada',value:Math.min(16,S.rd)},{icon:'escudo',label:'Suas vitórias',value:S.won[mySide].length,tone:'ok'},{icon:'caveira',label:'Do rival',value:S.won[foe].length},S.ph==='pick'?{icon:'relogio',label:'Tempo',value:left+'s',tone:left<=5?'bad':null}:null].filter(Boolean)))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='pick'&&pvp){if(ids.indexOf(p.from)!==1||S.ph!=='pick'||S.ch[1]>=0)return;const i=p.i|0,h=S.h[1];if(!h[i])return;if(S.block[1]===h[i].e&&!h.every(c=>c.e===S.block[1]))return;S.ch[1]=i;if(S.ch[0]>=0)play();else bcast()}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){
          S.h[1]=(p.h||[]).map(des);S.won=Array.isArray(p.won)?p.won:S.won;S.rd=p.rd|0||1;S.ph=String(p.ph||'pick');S.block=Array.isArray(p.block)?p.block.map(Number):[-1,-1];S.fx=Array.isArray(p.fx)?p.fx:[{},{}];S.left=p.left|0;
          S.ch=[p.ch&&p.ch[0]?1:-1,p.ch&&p.ch[1]?1:S.ch[1]>=0&&S.ph==='pick'?S.ch[1]:-1];if(S.ph==='pick')S.sel=-1;
          S.peekC=p.peek?des(p.peek):null;S.res=p.res||null;S.end=p.end||null;S.nfoe=p.n0|0;S.over=!!p.over;if(p.rwx)S.xp={s:{xp:p.rwx.xp},b1:p.rwx.b};
          if(S.ph==='reveal'&&S.res)fx5(S.res.w===mySide?'mgWin':S.res.w<0?'click':'mgLose')}
        /* o convidado é o lado 1: a mão que ele recebe está em S.h[1] */
      },
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)fin(1-i,'saiu')},
      draw(x){
        const now=performance.now();
        const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#2a0f14');bg.addColorStop(1,'#120808');x.fillStyle=bg;x.fillRect(0,0,W,H);
        x.strokeStyle='rgba(255,190,120,.08)';x.lineWidth=1;for(let i=0;i<H;i+=32){x.beginPath();x.moveTo(0,i);x.lineTo(W,i);x.stroke()}
        const myH=host?S.h[mySide]:S.h[1];
        /* topo: rival */
        GX.hud.text(x,info(ids[foe]).n,16,20,{size:13,col:'#ffd9b0',w:700,max:300});wonStrip(x,foe,16,32);
        GX.hud.text(x,'Você',16,H/2+16,{size:12,col:'#9fb8c8'});
        const fh=host?S.h[foe].length:S.nfoe;for(let i=0;i<fh;i++)card(x,150+i*14,54,40,56,null,{back:true});
        GX.hud.text(x,`${fh} cartas`,150,126,{size:10,col:'#c8a888'});
        /* diagrama do Ciclo, sempre visível */
        pentagon(x,W-62,92,40);GX.hud.text(x,'Ciclo: → vence',W-62,138,{size:9.5,al:'center',col:'#c8a888',max:100});
        /* arena */
        const ay=170,aw=92,ah=130,ax=W/2;
        x.fillStyle='rgba(255,200,140,.06)';rr21(x,24,ay-12,W-48,ah+24,14);x.fill();
        const r=S.res,reveal=S.ph==='reveal'||S.ph==='over';
        const mc=mySide===0?(r&&reveal?des(r.a):null):(r&&reveal?des(r.b):null),fc=mySide===0?(r&&reveal?des(r.b):null):(r&&reveal?des(r.a):null);
        const myPicked=S.ch[mySide]>=0,foePicked=S.ch[foe]>=0;
        const lunge=!(GX.reduced&&GX.reduced())&&S.clashT?Math.max(0,1-(now-S.clashT)/420):0,lx=Math.sin(lunge*Math.PI)*22;
        card(x,ax-aw-20+lx,ay,aw,ah,fc,{back:!fc&&foePicked});if(!fc&&!foePicked)GX.hud.text(x,'…',ax-aw/2-20,ay+ah/2,{size:26,al:'center',col:'#8a6a5a'});
        card(x,ax+20-lx,ay,aw,ah,mc||(myPicked&&myH[S.ch[mySide]]?myH[S.ch[mySide]]:null),{back:!mc&&!myPicked});if(!mc&&!myPicked)GX.hud.text(x,'?',ax+20+aw/2,ay+ah/2,{size:26,al:'center',col:'#8a6a5a'});
        if(r&&reveal){const w=r.w,mineW=w===mySide;GX.hud.text(x,w<0?'EMPATE':mineW?'VOCÊ VENCEU A RODADA':'RODADA DO RIVAL',ax,ay+ah+26,{size:15,al:'center',col:w<0?'#c8d0dc':mineW?'#8fe4a0':'#ff9a8a',w:800,stroke:true});
          if(r.conv!=null&&((w===mySide))&&true)GX.hud.text(x,`Pofenia converteu a vitória em ${EL[r.conv].n}`,ax,ay+ah+44,{size:11,al:'center',col:'#b58cf0'})}
        else GX.hud.text(x,S.over?'Fim do duelo':myPicked?'Aguardando o rival…':'Escolha uma carta (toque 2×) · 1–5',ax,ay+ah+26,{size:13,al:'center',col:'#ffd9b0',max:W-40});
        /* efeitos ativos */
        const eff=[];const fxm=S.fx[mySide]||{},fxf=S.fx[foe]||{};
        [['sol','Sol: +2 Fé/Natureza',0],['pof','Pofenia: próxima vitória converte',2]].forEach(([k,t,si])=>{if(fxm[k])eff.push([t,SUB[si].c])});
        if(fxm.fur)eff.push(['Fúria do Véu: +3 em todas as cartas',SUB[6].c]);if(fxf.fur)eff.push(['Rival: Fúria +3',SUB[6].c]);
        if((S.fx[0]||{}).des||(S.fx[1]||{}).des)eff.push(['Desrealização: menor poder vence nos empates',SUB[1].c]);
        if(fxf.sol)eff.push(['Rival: Sol +2',SUB[0].c]);if(fxf.pof)eff.push(['Rival: Pofenia',SUB[2].c]);
        if(S.block[mySide]>=0)eff.push([`Confabulação: ${EL[S.block[mySide]].n} bloqueado para você`,SUB[3].c]);
        if(S.block[foe]>=0)eff.push([`Rival sem ${EL[S.block[foe]].n} nesta rodada`,SUB[3].c]);
        const pc=host?(S.peek[mySide]>=0&&S.h[foe][S.peek[mySide]]):S.peekC;if(pc&&S.ph==='pick')eff.push([`Metáfora: o rival tem ${EL[pc.e].g}${EL[pc.e].n} ${pc.p}`,SUB[4].c]);
        eff.slice(0,4).forEach(([t,c],i)=>GX.hud.text(x,'• '+t,24,ay+ah+60+i*14,{size:10.5,col:c,max:W-48}));
        /* minhas vitórias */
        GX.hud.text(x,'Suas vitórias',16,H-188,{size:11,col:'#c8a888'});wonStrip(x,mySide,110,H-196);
        /* mão */
        const X0=20,w=84,g=5,Y=H-150;
        myH.forEach((c,i)=>{const sel=S.sel===i&&S.ph==='pick'&&!myPicked,blocked=S.block[mySide]===c.e&&!myH.every(q=>q.e===S.block[mySide]);
          const lift=sel?-16:0;card(x,X0+i*(w+g),Y+lift,w,126,c,{sel,blocked});GX.hud.text(x,String(i+1),X0+i*(w+g)+w-10,Y+lift+120,{size:10,al:'right',col:'rgba(255,255,255,.6)'})});
        /* botão jogar */
        S.btn=null;if(S.ph==='pick'&&S.sel>=0&&!myPicked&&myH[S.sel]){S.btn={x:W/2-70,y:H-12-8-4,w:0,h:0}}
        if(S.sel>=0&&S.ph==='pick'&&!myPicked){const c=myH[S.sel];if(c){const sub=c.s>=0?SUB[c.s]:null;GX.hud.text(x,sub?`${sub.n}: ${sub.d}`:`${EL[c.e].n} ${c.p} · ${BAND[band(c.p)]} — toque de novo para jogar`,W/2,H-10,{size:10.5,al:'center',col:sub?sub.c:'#ffd9b0',max:W-20})}}
        else if(performance.now()<S.hintT)GX.hud.text(x,S.hint,W/2,H-10,{size:12,al:'center',col:'#ffd36b',max:W-24});
        else{const b=dojoGet();GX.hud.text(x,`Faixa ${BELT[beltIdx(b.xp)][1]} · ${b.xp} XP`,W/2,H-10,{size:11,al:'center',col:'#c8a888'})}
        GX.vignette&&GX.vignette(x,W,H,{a:.3});
      }};
  }
  defineArcadeGame('card_jitsu',{name:'Card-Jitsu do Dojo',short:'Card-Jitsu',ico:'🥋',status:'ready',make:jitsu,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W,H,pad:'',
    desc:'Duelo de cartas dos 5 Elementos pelo Ciclo (cada um vence o seguinte; o resto se decide pelo poder). Cartas de Sub-elemento mudam a rodada seguinte. Dá XP de faixa do Dojo.',
    rule:'Há também duas cartas de poder (Selo de Guarda e Fúria do Véu). Cada rodada os dois escolhem uma carta ao mesmo tempo. Ciclo: Fé vence Natureza, que vence Inexistência, que vence Ilusão, que vence Verdade, que vence Fé. Elementos sem relação direta e o mesmo Elemento decidem pelo poder (2–12). Vence quem tiver 3 vitórias de 3 Elementos diferentes OU 3 do mesmo Elemento em 3 cores (Bronze, Prata e Ouro).',
    keys:'Clique numa carta para selecionar e de novo para jogar · teclas 1–5',touch:'Toque na carta e toque de novo para jogar',
    setup:{def:()=>({fm:'cls'}),intro:o=>o._m==='pvp'?'O anfitrião escolhe o formato.':'Escolha o formato e a dificuldade do Perseus Sensei.',
      fields:o=>[{k:'fm',l:'Formato',opts:[{v:'cls',n:'Os 5 Elementos',ico:'🎴'},{v:'trio',n:'Trio Clássico (3 Elementos)',ico:'☘'},...(o&&o._m==='pvp'?[]:[{v:'mestre',n:'Desafio do Mestre Perseus',ico:'👁',d:'Ele lê a sua mão. Vença já de Faixa Preta para virar Mestre do Véu.'}])]}],
      fix:o=>{if(o.fm!=='trio'&&!(o.fm==='mestre'&&o._m!=='pvp'))o.fm='cls'},sum:o=>o.fm==='mestre'?'O Mestre Perseus às vezes lê a sua intenção. Vale muito XP.':o.fm==='trio'?'Só Fé, Natureza e Inexistência; sem cartas de Sub-elemento.':'Todos os Elementos e cartas de Sub-elemento com efeito na rodada seguinte.'}});
  console.info('[Tulpa] Card-Jitsu do Dojo carregado');
})();
