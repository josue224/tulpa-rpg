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
  const TAU=Math.PI*2;
  /* ordem do Ciclo começando em Natureza (é a que está nas cartas em rede); cor e desenho vêm da tabela comum */
  const EL=['Natureza','Inexistência','Ilusão','Verdade','Fé'].map(n=>{const e=window.GFX60.elemento(n);return{n,c:e.col,ico:e.ico}});
  const SUB=[{n:'Sol',ico:'sol',c:'#ffc060',g:'☀',par:[4,0],d:'Seus Fé e Natureza ganham +2 de poder na próxima rodada.'},
    {n:'Desrealização',ico:'nuvem',c:'#9fe0b8',g:'◌',par:[0,1],d:'Na próxima rodada, quando a disputa é nos números, vence o menor.'},
    {n:'Pofenia',ico:'ondas',c:'#b58cf0',g:'▣',par:[1,2],d:'Sua próxima vitória conta como Inexistência ou Ilusão.'},
    {n:'Confabulação',ico:'cadeado',c:'#f0b080',g:'✎',par:[2,3],d:'Bloqueia um Elemento da mão do rival na próxima rodada.'},
    {n:'Metáfora',ico:'estrela',c:'#9fe4f8',g:'❖',par:[3,4],d:'Revela uma carta da mão do rival na próxima rodada.'},
    /* cartas de poder: servem a qualquer Elemento */
    {n:'Selo de Guarda',ico:'escudo',g:'🛡',c:'#8fd8ff',par:null,d:'Se você perder a rodada, o rival não leva a vitória.'},
    {n:'Fúria do Véu',ico:'chama',g:'🔥',c:'#ff8a5c',par:null,d:'Na próxima rodada, todas as suas cartas ganham +3 de poder.'}];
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
  function dojoAward(C,win,gain,master){const s=dojoGet(),b0=beltIdx(s.xp);if(win)s.w++;else s.l++;s.xp+=gain;
    /* vencer o Desafio do Mestre já de Faixa Preta leva ao grau máximo */
    if(master&&win&&b0>=8)s.xp=Math.max(s.xp,BELT[9][0]);try{localStorage.setItem(dkey(),JSON.stringify(s))}catch(e){}
    const b1=beltIdx(s.xp);if(b1>=8){tally(q=>{q.preta=1});C.achieve&&C.achieve('cj_preta')}return{s,b0,b1}}

  function mkDeckCard(mode){let e,p=2+Math.floor(Math.random()*11),s=-1;
    const pool=mode==='trio'?[4,0,1]:[0,1,2,3,4];
    const k=Math.random();
    if(mode==='cls'&&k<.14){s=Math.floor(Math.random()*5);e=SUB[s].par[Math.floor(Math.random()*2)]}
    else{e=pool[Math.floor(Math.random()*pool.length)];if(mode==='cls'&&k>.94)s=5+Math.floor(Math.random()*2)}
    return{e,p,s}}
  function fill(hand,mode){while(hand.length<5){const c=mkDeckCard(mode);if(c.s>=0&&hand.some(h=>h.s>=0))continue;hand.push(c)}}
  const ser=c=>[c.e,c.p,c.s];const des=a=>({e:a[0]|0,p:a[1]|0,s:a[2]==null?-1:a[2]|0});

  /* Exame da faixa: cada faixa tem um Sensei com uma regra só dele */
  const EXAME=[{k:'seco',n:'Sensei do Ciclo',d:'Sem cartas de Sub-elemento: só o Ciclo e os números.'},{k:'aberto',n:'Sensei do Espelho',d:'Toda rodada você vê uma carta dele, e ele vê uma sua.'},{k:'curto',n:'Sensei da Pressa',d:'Doze segundos para escolher cada carta.'},{k:'menor',n:'Sensei do Avesso',d:'Quando a disputa é nos números, vence o menor.'}];
  const pw=(c,f)=>c.p+(f&&f.sol&&(c.e===4||c.e===0)?2:0)+(f&&f.fur?3:0);

  function jitsu(C){
    const GX=window.GFX60;GX.skin({acc:'#d24141'});
    const MS=window.T3?.mesasArte?.cria('card_jitsu')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const o=C.room.opt||{},mode=o.fm==='trio'?'trio':'cls',net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const master=!net&&o.fm==='mestre',faixa0=beltIdx(dojoGet().xp),exame=!net&&o.fm==='faixa'?EXAME[faixa0%4]:null,baralho=exame&&exame.k==='seco'?'seco':mode;
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const diffN={facil:1,medio:2,dificil:3,pesadelo:4}[C.diff]||2;
    const info=u=>u==='~ai'?{n:master?'Mestre Perseus':exame?exame.n:'Perseus Sensei',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const ELS=mode==='trio'?[4,0,1]:[4,0,1,2,3];
    const S={h:[[],[]],won:[[],[]],rd:1,ch:[-1,-1],ph:'pick',t:0,tEnd:0,fx:[{},{}],nx:[{},{}],block:[-1,-1],peek:[-1,-1],res:null,over:false,rw:null,sel:-1,hint:'',hintT:0,revT:0,nfoe:5};
    const fila=GX.fila(),calm=()=>GX.reduced();
    let Vw=[[],[]],R=null;                       /* vitórias na tela e confronto em cena */
    const L=GX.palco({retrato:[480,800],paisagem:[880,560]});
    const lay=()=>L.id==='retrato'?{cx:240,cy:178,pe:312,gato:[70,410],mot:[240,351],q:[[14,414],[248,414]],mao:[16,566,85,120,6],txt:[16,706,448],efe:[16,372,448],rod:[16,786]}
      :{cx:290,cy:170,pe:318,gato:[86,494],mot:[290,358],q:[[604,64],[604,232]],mao:[48,410,92,130,6],txt:[604,410,262],efe:[48,366,484],rod:[604,540]};
    if(host){fill(S.h[0],baralho);fill(S.h[1],baralho);beginRound()}
    /* ---------- regras ---------- */
    function resolve(a,b){const fx=S.fx,inv=!!(fx[0].des||fx[1].des)!==(exame?.k==='menor');const pa=pw(a,fx[0]),pb=pw(b,fx[1]);
      const cmp=()=>pa===pb?-1:((pa>pb)!==inv?0:1);
      if(a.e===b.e)return cmp();
      if(beats(a.e,b.e))return 0;if(beats(b.e,a.e))return 1;return cmp()}
    function venceu(w){const els=new Set(w.map(x=>x.e));
      if(els.size>=3)return 'div';
      for(const e of els){const bs=new Set(w.filter(x=>x.e===e).map(x=>x.b));if(bs.size>=3)return 'cor'}return null}
    const checkWin=side=>venceu(S.won[side]);
    function beginRound(){S.fx=S.nx;S.nx=[{},{}];S.ch=[-1,-1];S.ph='pick';S.res=null;S.block=[-1,-1];S.peek=[-1,-1];
      for(let s=0;s<2;s++){const f=S.fx[s];if(f.conf){const d=1-s,h=S.h[d];const order=h.map((c,i)=>i).sort((a,b)=>h[b].p-h[a].p);
          for(const i of order){const e=h[i].e;if(h.some(c=>c.e!==e)){S.block[d]=e;break}}}
        if(f.met||exame?.k==='aberto'){const d=1-s;S.peek[s]=Math.floor(Math.random()*S.h[d].length)}}
      S.tEnd=mgNow()+(exame?.k==='curto'?12000:25000);if(!pvp&&S.h[1].length)aiPick();bcast()}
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
    function play(){/* anfitrião: os dois escolheram */
      const a=S.h[0][S.ch[0]],b=S.h[1][S.ch[1]];if(!a||!b)return;
      const r=resolve(a,b);S.ph='reveal';S.revT=performance.now()+(calm()?1500:3050);
      const rec={a:ser(a),b:ser(b),w:r,conv:null,guard:false,fxA:S.fx[0],fxB:S.fx[1],inv:exame?.k==='menor'?1:0};
      if(r>=0&&(r===0?b:a).s===5)rec.guard=true;
      if(r>=0&&!rec.guard){const side=r,card=side===0?a:b;let e=card.e;const fx=S.fx[side];
        if(fx.pof){const have=new Set(S.won[side].map(x=>x.e));const pick=[1,2].find(x=>!have.has(x));e=pick==null?1:pick;rec.conv=e}
        S.won[side].push({e,b:band(card.p),p:card.p,s:card.s})}
      /* efeitos de Sub-elemento valem na rodada seguinte */
      [[0,a],[1,b]].forEach(([s,c])=>{if(c.s>=0){const k=['sol','des','pof','conf','met',null,'fur'][c.s];if(k)S.nx[s][k]=true}});
      S.h[0].splice(S.ch[0],1);S.h[1].splice(S.ch[1],1);fill(S.h[0],baralho);fill(S.h[1],baralho);
      S.res=rec;S.rd++;
      const w0=checkWin(0),w1=checkWin(1);let end=null;
      if(w0||w1){const win=w0&&w1?(S.won[0].length>=S.won[1].length?0:1):w0?0:1;end={win,how:win===0?w0:w1}}
      else if(S.rd>16){const d=S.won[0].length-S.won[1].length;end={win:d===0?-1:d>0?0:1,how:'tempo'}}
      S.end=end;S.sel=-1;bcast()}
    function afterReveal(){if(S.end){fin(S.end.win,S.end.how);return}beginRound()}
    const PORQUE={div:'três vitórias de Elementos diferentes',cor:'três cores do mesmo Elemento',tempo:'mais vitórias depois de 16 rodadas',saiu:'o rival saiu do Dojo'};
    function fin(win,how){if(S.over||!host)return;S.over=true;S.ph='over';S.end={win,how};
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:S.won[i].length,w:i===win})),por={},html=`<p>${win<0?'As vitórias terminaram iguais.':'Fechou por '+PORQUE[how]+'.'}</p>`;
      ids.forEach((u,i)=>{if(u!=='~ai')por[u]={title:win<0?'Empate no Dojo':i===win?'Vitória no Dojo':`${info(ids[win]).n} venceu`,html}});
      bcast();C.finish({title:win<0?'Empate no Dojo':`${info(ids[win]).n} venceu`,rows,unit:'vitórias',html,por})}
    /* ---------- rede ---------- */
    function bcast(){if(!(net&&host))return;
      C.send('tstate',{k:'st',h:S.h[1].map(ser),n0:S.h[0].length,won:S.won,rd:S.rd,ch:[S.ch[0]>=0?1:0,S.ch[1]>=0?1:0],ph:S.ph,left:Math.max(0,Math.round((S.tEnd-mgNow())/1000)),
        block:S.block,fx:S.fx,peek:S.peek[1]>=0?ser(S.h[0][S.peek[1]]||[0,0,-1]):null,
        res:S.ph==='reveal'||S.ph==='over'?S.res:null,over:S.over,end:S.end||null})}
    const mine=()=>S.h[mySide],preso=(h,i)=>S.block[mySide]===h[i].e&&!h.every(c=>c.e===S.block[mySide]);
    function choose(i){if(S.over||S.ph!=='pick'||S.ch[mySide]>=0)return;const h=mine();if(!h[i])return;
      if(preso(h,i)){S.hint=`${EL[h[i].e].n} está em bloqueio nesta rodada.`;S.hintT=performance.now()+2200;som('ui_erro','error');return}
      S.minha=h[i];S.deOnde=i;
      if(host){S.ch[0]=i;som('carta','confirm');
        /* o Mestre às vezes lê a sua intenção e responde com o que vence */
        if(master&&Math.random()<.45){const m=h[i],k=S.h[1].findIndex((c,j)=>resolve(m,c)===1&&(S.block[1]!==c.e||S.h[1].every(q=>q.e===S.block[1])));if(k>=0)S.ch[1]=k}
        if(!pvp||S.ch[1]>=0)play();else bcast()}
      else{C.send('tmove',{k:'pick',i});S.ch[mySide]=i;som('carta','confirm')}}
    /* ---------- o confronto: voam, viram juntas, o Elemento ataca e o motivo fica escrito ---------- */
    const PRE=['folhas','fumaca','brilho','brilho','explosao'],SOM=['ritual_natureza','ritual_inexistencia','ritual_ilusao','ritual_verdade','ritual_fe'];let visto=0;
    function motivo(r){const c=[des(r.a),des(r.b)],w=r.w<0?0:r.w,A=c[w],B=c[1-w],pa=pw(A,w?r.fxB:r.fxA),pb=pw(B,w?r.fxA:r.fxB),inv=!!((r.fxA||{}).des||(r.fxB||{}).des)!==!!r.inv;
      if(r.w<0)return`Empate: ${pa} contra ${pb}.`;
      if(beats(A.e,B.e))return`${EL[A.e].n} supera ${EL[B.e].n}.`;
      const num=inv?`${pa} vence ${pb}, porque nesta rodada vale o menor.`:`${pa} supera ${pb}.`;
      return A.e===B.e?`Mesmo Elemento: ${num}`:`${EL[A.e].n} e ${EL[B.e].n} não se enfrentam no Ciclo: ${num}`}
    function confronto(){
      if(S.ph!=='reveal'&&S.ph!=='over'){if(!fila.ativa()){R=null;Vw=S.won}return}
      const r=S.res;if(!r||visto===S.rd)return;visto=S.rd;
      const cs=[des(r.a),des(r.b)],eu=cs[mySide],ele=cs[foe],ganhei=r.w===mySide,dep=JSON.parse(JSON.stringify(S.won));R={r,eu,ele,ganhei,txt:motivo(r),f:'voa'};
      if(ganhei&&r.conv!=null){tally(q=>{q.pof=1});C.achieve?.('cj_pofenia')}
      const l=lay(),px=ganhei?l.cx+70:l.cx-70;
      fila.push({id:'voa',ms:430,curto:60,som:'carta',antigo:'click'},{id:'para',ms:300,curto:60,entra(){R.f='para'}},
        {id:'vira',ms:380,curto:120,som:'carta',antigo:'click',entra(){R.f='vira'}},
        {id:'ataca',ms:r.w<0?260:560,curto:120,entra(){R.f='ataca';if(r.w>=0)som(SOM[(ganhei?eu:ele).e],ganhei?'mgWin':'mgLose')},
          sai(){Vw=dep;if(r.w<0){GX.impact(l.cx,l.cy,{col:'#c8d0dc',force:.7});return}
            GX.emit(PRE[(ganhei?eu:ele).e],px,l.cy,{col:EL[(ganhei?eu:ele).e].c,amount:1.6});GX.impact(px,l.cy,{col:EL[(ganhei?eu:ele).e].c,force:1.4});som('jg_golpe','');
            if(ganhei)GX.combo(l.cx,60,{key:'cj',window:90000,col:'#ffd36b',quiet:true});else GX.comboBreak('cj')}},
        {id:'motivo',ms:1200,curto:900,entra(){R.f='motivo'}})}
    function pular(){if(net||S.ph!=='reveal'||!fila.ativa())return false;if(fila.cena()!=='motivo'){fila.pula();if(R)R.f='motivo';S.revT=performance.now()+900}else{fila.pula();S.revT=performance.now()}return true}
    function cardAt(x,y){const[X0,Y,w,h,g]=lay().mao;if(y<Y-18||y>Y+h+6)return-1;const i=Math.floor((x-X0)/(w+g));if(i<0||i>4)return-1;return(x-X0)-i*(w+g)<=w?i:-1}
    /* ---------- desenho ---------- */
    const frente=c=>({k:`cj:${c.e}:${c.p}:${c.s}`,p:(g,w,h)=>{const e=EL[c.e],s=c.s>=0?SUB[c.s]:null,ink=GX.shade(e.c,-.8);
      g.fillStyle=GX.shade(e.c,-.06);g.fillRect(0,0,w,h);g.fillStyle=GX.shade(e.c,.42);g.fillRect(0,0,w,h*.27);
      g.globalAlpha=.16;GX.icon(g,e.ico,w*.82,h*.66,w*.9,ink);g.globalAlpha=1;
      g.fillStyle=ink;g.font=`800 ${w*.34}px "IBM Plex Sans",system-ui,sans-serif`;g.textAlign='left';g.textBaseline='middle';g.fillText(String(c.p),w*.09,h*.14);
      GX.icon(g,e.ico,w/2,h*.49,w*.42,ink);
      g.font=`700 ${w*.135}px "IBM Plex Sans",system-ui,sans-serif`;g.textAlign='center';g.fillText(e.n,w/2,h*.755,w-6);
      const b=band(c.p);g.fillStyle='#1b1424';g.fillRect(0,h*.84,w,h*.16);g.fillStyle=BANDC[b];g.font=`700 ${w*.14}px "IBM Plex Sans",system-ui,sans-serif`;g.fillText(BAND[b],w/2,h*.925);
      if(s){g.fillStyle='#1b1424';g.beginPath();g.arc(w-w*.18,h*.135,w*.15,0,TAU);g.fill();GX.icon(g,s.ico,w-w*.18,h*.135,w*.2,s.c)}
      g.strokeStyle=s?'#1b1424':GX.shade(e.c,-.5);g.lineWidth=s?4:2;rr21(g,1,1,w-2,h-2,8);g.stroke();if(s){g.strokeStyle=s.c;g.lineWidth=2;rr21(g,2,2,w-4,h-4,7);g.stroke()}}});
    const VERSO={k:'cj:v',p:(g,w,h)=>{g.fillStyle='#6a2328';g.fillRect(0,0,w,h);g.strokeStyle='#d9a45c';g.lineWidth=2;rr21(g,5,5,w-10,h-10,6);g.stroke();for(let i=0;i<5;i++){const a=-Math.PI/2+i*TAU/5;GX.icon(g,EL[ELS[i%ELS.length]].ico,w/2+Math.cos(a)*w*.27,h/2+Math.sin(a)*w*.27,w*.18,'#e9c58a')}g.beginPath();g.arc(w/2,h/2,w*.1,0,TAU);g.stroke()}};
    const fundo=()=>GX.bake(`cj:dojo:${L.W}x${L.H}:${MS?MS.chave():0}`,L.W,L.H,(g,w,h)=>{const l=lay(),ret=L.id==='retrato',ch=l.pe-34,aw=ret?w:584;
      g.fillStyle='#1c1110';g.fillRect(0,0,w,h);
      /* parede de papel, vigas e tatame */
      g.fillStyle='#e6d6b4';g.fillRect(0,0,aw,ch);g.strokeStyle='#5a3422';g.lineWidth=5;for(let X=0;X<=aw;X+=aw/6){g.beginPath();g.moveTo(X,0);g.lineTo(X,ch);g.stroke()}g.lineWidth=2.5;for(let Y=44;Y<ch;Y+=58){g.beginPath();g.moveTo(0,Y);g.lineTo(aw,Y);g.stroke()}
      g.fillStyle='rgba(30,14,10,.66)';g.fillRect(0,0,aw,ch);g.fillStyle='#4a2a1a';g.fillRect(0,ch-8,aw,8);
      MS?.cobre(g,'dojo',0,0,aw,ch,true);g.fillStyle='#7a7a46';g.fillRect(0,ch,aw,l.pe+20-ch);const tat=MS?.ladrilho(g,'tatame',0,ch,aw,l.pe+20-ch);g.strokeStyle=tat?'rgba(40,30,16,.35)':'#4a4a26';g.lineWidth=3;for(let i=-2;i<9;i++){g.beginPath();g.moveTo(aw/2+(i-3)*aw/8,ch);g.lineTo(aw/2+(i-3)*aw/5,l.pe+20);g.stroke()}
      g.fillStyle='#241513';g.fillRect(0,l.pe+20,w,h);if(!ret)g.fillRect(aw,0,w-aw,h)},{s:1.5});
    const lutador=(x,cx,pe,ci,mood,cinto,vira)=>{GX.perseus(x,ci,cx,pe,118,mood,{flip:vira});x.fillStyle=cinto;x.strokeStyle='#1b1012';x.lineWidth=1.5;rr21(x,cx-30,pe-33,60,9,4);x.fill();x.stroke();x.beginPath();x.moveTo(cx-3,pe-26);x.lineTo(cx-10,pe-10);x.lineTo(cx-3,pe-9);x.lineTo(cx+1,pe-22);x.lineTo(cx+6,pe-9);x.lineTo(cx+13,pe-11);x.lineTo(cx+5,pe-26);x.closePath();x.fill();x.stroke()};
    /* as duas formas de vencer num quadro só: Elementos nas colunas, cores nas linhas */
    function quadro(x,side,X,Y,w){const v=Vw[side]||[],n=ELS.length,cw=(w-50)/n,ch=25,falta=new Set();
      if(!venceu(v))ELS.forEach(e=>[0,1,2].forEach(b=>{if(venceu(v.concat({e,b})))falta.add(e+':'+b)}));
      GX.hud.text(x,side===mySide?'Você':info(ids[foe]).n,X,Y+9,{size:15,col:'#f4ead6',stroke:0,max:w-90});if(falta.size)GX.hud.text(x,'falta uma',X+w,Y+9,{size:14,al:'right',col:'#ffd36b',stroke:0});
      ELS.forEach((e,i)=>GX.icon(x,EL[e].ico,X+50+cw*(i+.5),Y+34,17,EL[e].c));
      for(let b=0;b<3;b++){const yy=Y+47+(2-b)*(ch+3);GX.hud.text(x,BAND[b],X,yy+ch/2,{size:12,min:11,col:BANDC[b],stroke:0,w:600});
        ELS.forEach((e,i)=>{const cx=X+50+cw*i,t=v.filter(q=>q.e===e&&q.b===b).length,f=falta.has(e+':'+b);x.fillStyle=t?EL[e].c:'rgba(244,234,214,.08)';rr21(x,cx+1.5,yy,cw-3,ch,5);x.fill();
          if(t){GX.icon(x,'estrela',cx+cw/2-(t>1?7:0),yy+ch/2,13,'#1b1424');if(t>1)GX.hud.text(x,'x'+t,cx+cw/2+8,yy+ch/2,{size:12,al:'center',col:'#1b1424'})}else if(f){x.strokeStyle='#ffd36b';x.lineWidth=1.8;x.setLineDash([4,3]);x.stroke();x.setLineDash([])}})}}
    return{
      g60intro:{title:exame?'Exame da faixa '+BELT[Math.min(9,faixa0+1)][1]:'Card-Jitsu do Dojo',sub:exame?exame.n:mode==='trio'?'Trio Clássico, 3 Elementos':'Os 5 Elementos do Ciclo',acc:'#d24141'},
      state:()=>S,reward:()=>S.rw,
      /* XP, recompensa e conquistas de cada pessoa, no aparelho dela */
      fim(res,m){if(!m)return;const w=!!m.w,emp=!(res.rows||[]).some(q=>q.w),how=(S.end||{}).how,gain=w?(master?80:exame?25+diffN*5:15+diffN*5):5,a=dojoAward(C,w,gain,master);S.xp=a;
        S.rw={ob:Math.round((w?(pvp?22:master?40:14+diffN*3):4)*(pvp?1.3:gdMul38(C.diff))),why:master?'Desafio do Mestre':exame?'exame de faixa':'Card-Jitsu'};
        if(w){if(master){tally(q=>{q.veu=1});C.achieve?.('cj_veu')}if(how==='div'){tally(q=>{q.div=1});C.achieve?.('cj_diverso')}if(how==='cor'){tally(q=>{q.cor=1});C.achieve?.('cj_cores')}
          if(!pvp&&(C.diff==='dificil'||C.diff==='pesadelo')){tally(q=>{q.mestre=1});C.achieve?.('cj_mestre')}}
        void emp;const up=a.b1>a.b0,px=BELT[a.b1+1],p=document.querySelector('#mgOver .mg-rank');
        if(p)p.insertAdjacentHTML('afterend',`<p>Faixa ${BELT[a.b1][1]}: +${gain} XP, ${a.s.xp} no total${px?`. Faltam ${Math.max(0,px[0]-a.s.xp)} para ${px[1]}`:''}.</p>${up?`<div class="cj-cer" role="status"><span class="cj-halo" aria-hidden="true">🥋</span><span class="cj-belt" style="--belt:${BELTC[a.b1]}" aria-hidden="true"></span><b>Nova faixa: ${BELT[a.b1][1]}</b></div>`:''}`);
        if(up)setTimeout(()=>{som('conquista','cjCer');GX.celebrate(L.W/2,L.H*.35,{col:BELTC[a.b1]})},500)},
      esc(){if(S.sel>=0&&S.ph==='pick'){S.sel=-1;return true}return false},
      key(code,down){if(!down)return;if((code==='Space'||code==='Enter')&&pular())return;
        const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4}[code];if(n!=null){if(S.sel===n)choose(n);else S.sel=n}
        if(code==='ArrowLeft'||code==='ArrowRight')S.sel=((S.sel<0?0:S.sel+(code==='ArrowRight'?1:-1))+5)%5;
        if((code==='Enter'||code==='Space')&&S.sel>=0)choose(S.sel)},
      ptr(t,x,y){if(t!=='down')return;if(pular())return;const i=cardAt(x,y);if(i>=0){if(S.sel===i)choose(i);else{S.sel=i;som('ui_toque','click')}}else if(S.ph==='pick')S.sel=-1},
      step(){
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        if(host){if(S.ph==='pick'&&!S.over){if(mgNow()>S.tEnd){for(let s=0;s<2;s++)if(S.ch[s]<0&&(s===0||pvp)){const h=S.h[s];const ok=h.map((c,i)=>i).filter(i=>S.block[s]!==h[i].e||h.every(c=>c.e===S.block[s]));S.ch[s]=ok[Math.floor(Math.random()*ok.length)]}
              if(!pvp&&S.ch[1]<0)aiPick();play()}}
          else if(S.ph==='reveal'&&performance.now()>S.revT)afterReveal()}
        fila.tick();confronto();
        const left=S.ph==='pick'?Math.max(0,Math.ceil(host?(S.tEnd-mgNow())/1000:S.left||0)):0;
        if(!host&&S.ph==='pick'&&performance.now()>(S.lastTick||0)+1000){S.lastTick=performance.now();if(S.left>0)S.left--}
        C.hud(GX.chips([{icon:'bandeira',label:'Rodada',value:Math.min(16,S.ph==='reveal'?S.rd-1:S.rd)},S.ph==='pick'?{icon:'relogio',label:'Tempo',value:left+' s',tone:left<=5?'bad':''}:null]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='pick'&&pvp){if(ids.indexOf(p.from)!==1||S.ph!=='pick'||S.ch[1]>=0)return;const i=p.i|0,h=S.h[1];if(!h[i])return;if(S.block[1]===h[i].e&&!h.every(c=>c.e===S.block[1]))return;S.ch[1]=i;if(S.ch[0]>=0)play();else bcast()}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){const era=S.rd+S.ph;
          S.h[1]=(p.h||[]).map(des);S.won=Array.isArray(p.won)?p.won:S.won;S.rd=p.rd|0||1;S.ph=String(p.ph||'pick');S.block=Array.isArray(p.block)?p.block.map(Number):[-1,-1];S.fx=Array.isArray(p.fx)?p.fx:[{},{}];S.left=p.left|0;
          S.ch=[p.ch&&p.ch[0]?1:-1,p.ch&&p.ch[1]?1:S.ch[1]>=0&&S.ph==='pick'&&era===S.rd+S.ph?S.ch[1]:-1];if(era!==S.rd+S.ph)S.sel=-1;
          S.peekC=p.peek?des(p.peek):null;S.res=p.res||null;S.end=p.end||null;S.nfoe=p.n0|0;S.over=!!p.over}
        /* o convidado é o lado 1: a mão que ele recebe está em S.h[1] */
      },
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)fin(1-i,'saiu')},
      draw(x){
        const now=performance.now(),l=lay(),ret=L.id==='retrato',myH=mine(),cena=fila.cena(),k=fila.k(),escolhi=S.ch[mySide]>=0,eleFoi=S.ch[foe]>=0;
        x.drawImage(fundo(),0,0,L.W,L.H);
        /* lutadores: você à esquerda, o rival à direita */
        const bat=R&&R.f==='motivo',hm=!R||!bat?'normal':R.r.w<0?'surprise':R.ganhei?'happy':'sad',hf=!R||!bat?'normal':R.r.w<0?'surprise':R.ganhei?'surprise':'happy';
        const av=cena==='ataca'&&R.r.w>=0&&!calm()?Math.sin(Math.PI*k)*26:0;
        lutador(x,l.gato[0]+(R?.ganhei?av:0),l.pe,(C.players.find(p=>p.u===me)||{c:0}).c,hm,BELTC[Math.min(9,beltIdx(dojoGet().xp))],false);
        lutador(x,l.gato[1]-(R&&!R.ganhei?av:0),l.pe,info(ids[foe]).c,hf,master?BELTC[9]:pvp?'#f2efe6':'#23202b',true);
        GX.hud.text(x,'Você',l.gato[0],24,{size:16,al:'center'});GX.hud.text(x,info(ids[foe]).n,Math.min(l.gato[1],L.id==='retrato'?400:484),24,{size:16,al:'center',max:150});
        /* cartas na arena */
        const w=ret?98:104,h=ret?138:146,xe=l.cx-68,xd=l.cx+68;
        if(R){const voa=cena==='voa'?GX.sai(k):1,vira=R.f==='voa'||R.f==='para'?0:cena==='vira'?GX.vai(k):1,at=cena==='ataca'?k:0,y=l.cy;
          const perdeE=bat&&!R.ganhei&&R.r.w>=0,perdeD=bat&&R.ganhei;
          const[mx,my,mw]=l.mao,sx=mx+(S.deOnde??2)*(mw+6)+mw/2,sy=my+50;
          GX.carta(x,{X:sx+(xe-sx)*voa,Y:sy+(y-sy)*voa,w,h,frente:frente(R.eu),verso:VERSO,vira,alpha:perdeE?.5:1,rot:perdeE?-.12:0,sobe:at&&R.ganhei?Math.sin(Math.PI*at)*18:0,brilho:bat&&R.ganhei?'#ffd36b':null});
          GX.carta(x,{X:l.gato[1]+(xd-l.gato[1])*voa,Y:-60+(y+60)*voa,w,h,frente:frente(R.ele),verso:VERSO,vira,alpha:perdeD?.5:1,rot:perdeD?.12:0,sobe:at&&!R.ganhei&&R.r.w>=0?Math.sin(Math.PI*at)*18:0,brilho:bat&&!R.ganhei&&R.r.w>=0?'#ffd36b':null});
          if(cena==='ataca'&&R.r.w>=0){const e=EL[(R.ganhei?R.eu:R.ele).e],a=R.ganhei?xe:xd,b=R.ganhei?xd:xe,X=a+(b-a)*GX.vai(k),z=56+34*Math.sin(Math.PI*k);GX.glow(x,X,y,z*1.3,e.c,.55);x.save();x.translate(X,y);x.rotate(calm()?0:k*4*(R.ganhei?1:-1));GX.icon(x,e.ico,0,0,z,e.c);x.restore()}
          if(bat){GX.hud.text(x,R.r.guard?'Selo de Guarda: a vitória não conta':R.r.w<0?'Ninguém leva a rodada':R.ganhei?'Você venceu a rodada':`${info(ids[foe]).n} venceu a rodada`,l.mot[0],l.mot[1]-1,{size:19,al:'center',col:R.ganhei?'#ffd36b':'#f4ead6',max:ret?452:560});
            GX.linhas(x,R.txt+(R.r.conv!=null?` Pofenia converteu a vitória em ${EL[R.r.conv].n}.`:''),l.mot[0],l.mot[1]+12,ret?452:560,{size:15,min:12,al:'center',col:'#f0dcc0',max:2})}
        }else{const m=escolhi?S.minha:null;
          if(m)GX.carta(x,{X:xe,Y:l.cy,w,h,frente:frente(m),verso:VERSO});else{x.strokeStyle='rgba(244,234,214,.45)';x.lineWidth=2;x.setLineDash([7,6]);rr21(x,xe-w/2,l.cy-h/2,w,h,8);x.stroke();x.setLineDash([])}
          if(eleFoi)GX.carta(x,{X:xd,Y:l.cy,w,h,frente:VERSO,verso:VERSO});else{x.strokeStyle='rgba(244,234,214,.45)';x.lineWidth=2;x.setLineDash([7,6]);rr21(x,xd-w/2,l.cy-h/2,w,h,8);x.stroke();x.setLineDash([])}
          GX.hud.text(x,S.over?'Fim do duelo':escolhi?'Esperando o rival escolher':eleFoi?'O rival já escolheu. Sua vez':'Escolha uma carta',l.mot[0],l.mot[1]-1,{size:19,al:'center',col:escolhi?'#f4ead6':'#ffd36b'});
          /* efeitos desta rodada */
          const fm=S.fx[mySide]||{},ff=S.fx[foe]||{},ef=[];if(exame)ef.push(exame.d);
          if(fm.sol)ef.push('Sol: Fé e Natureza suas valem +2.');if(fm.fur)ef.push('Fúria do Véu: suas cartas valem +3.');if(fm.pof)ef.push('Pofenia: se vencer, conta como Inexistência ou Ilusão.');
          if(fm.des||ff.des)ef.push('Desrealização: nos números, vence o menor.');if(ff.sol)ef.push('Rival: Fé e Natureza dele valem +2.');if(ff.fur)ef.push('Rival: cartas dele valem +3.');if(ff.pof)ef.push('Rival: a vitória dele pode ser convertida.');
          if(S.block[mySide]>=0)ef.push(`${EL[S.block[mySide]].n} está em bloqueio para você.`);if(S.block[foe]>=0)ef.push(`O rival não pode usar ${EL[S.block[foe]].n}.`);
          const pc=host?(S.peek[mySide]>=0&&S.h[foe][S.peek[mySide]]):S.peekC;if(pc&&S.ph==='pick')ef.push(`O rival tem ${EL[pc.e].n} ${pc.p} na mão.`);
          if(ef.length)GX.linhas(x,ef.join(' '),l.mot[0],l.mot[1]+12,ret?452:560,{size:14,min:12,al:'center',col:'#ffdca8',max:ret?3:2})}
        quadro(x,mySide,l.q[0][0],l.q[0][1],ret?218:262);quadro(x,foe,l.q[1][0],l.q[1][1],ret?218:262);
        /* mão */
        const[X0,Y,cw,ch,g]=l.mao;
        myH.forEach((c,i)=>{const sel=S.sel===i&&S.ph==='pick'&&!escolhi,b=S.ph==='pick'&&preso(myH,i),fora=S.ph==='pick'&&escolhi&&S.minha===c;if(fora)return;
          GX.carta(x,{X:X0+i*(cw+g)+cw/2,Y:Y+ch/2,w:cw,h:ch,frente:frente(c),verso:VERSO,sobe:sel?14:0,alpha:b?.4:S.ph==='pick'&&!escolhi?1:.6,brilho:sel?'#ffd36b':null});
          if(b)GX.icon(x,'cadeado',X0+i*(cw+g)+cw/2,Y+ch/2,30,'#f4ead6')});
        /* leitura da carta escolhida, antes de jogar */
        const c=S.sel>=0&&S.ph==='pick'&&!escolhi?myH[S.sel]:null,[tx,ty,tw]=l.txt;
        if(now<S.hintT)GX.linhas(x,S.hint,tx,ty,tw,{size:15,min:12,col:'#ffd36b',max:3});
        else if(c){const s=c.s>=0?SUB[c.s]:null,trio=mode==='trio',vi=(c.e+1)%5,pe=(c.e+4)%5,tem=e=>ELS.includes(e);void trio;
          const a=`${tem(vi)?`Vence ${EL[vi].n}. `:''}${tem(pe)?`Perde para ${EL[pe].n}. `:''}Contra o resto vale o número, ${pw(c,S.fx[mySide])}.`;
          const hh=GX.linhas(x,a,tx,ty,tw,{size:15,min:12,col:'#f4ead6',max:4});GX.linhas(x,s?`${s.n}: ${s.d}`:touch12()?'Toque de novo para jogar.':'Clique de novo ou Enter para jogar.',tx,ty+hh+3,tw,{size:14,min:12,col:'#ffd36b',max:4})}
        else GX.linhas(x,S.ph==='reveal'&&!net?(touch12()?'Toque para adiantar.':'Espaço adianta.'):S.ph==='pick'&&!escolhi?'Vença com três Elementos diferentes ou com três cores do mesmo Elemento.':'',tx,ty,tw,{size:14,min:12,col:'#cdb9a4',max:3});
        const b=dojoGet();GX.hud.text(x,`Faixa ${BELT[beltIdx(b.xp)][1]}, ${b.xp} XP`,l.rod[0],l.rod[1],{size:13,col:'#cdb9a4',w:500,stroke:0});
        fila.draw(x);
      }};
  }
  defineArcadeGame('card_jitsu',{name:'Card-Jitsu do Dojo',short:'Card-Jitsu',ico:'🥋',status:'ready',make:jitsu,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W:480,H:640,pad:'',
    desc:'Duelo de cartas dos 5 Elementos pelo Ciclo (cada um vence o seguinte; o resto se decide pelo poder). Cartas de Sub-elemento mudam a rodada seguinte. Dá XP de faixa do Dojo.',
    rule:'Há também duas cartas de poder (Selo de Guarda e Fúria do Véu). Cada rodada os dois escolhem uma carta ao mesmo tempo. Ciclo: Fé vence Natureza, que vence Inexistência, que vence Ilusão, que vence Verdade, que vence Fé. Elementos sem relação direta e o mesmo Elemento decidem pelo poder (2–12). Vence quem tiver 3 vitórias de 3 Elementos diferentes OU 3 do mesmo Elemento em 3 cores (Bronze, Prata e Ouro).',
    keys:'Clique numa carta para selecionar e de novo para jogar · teclas 1 a 5, ou setas e Enter · Espaço adianta a cena',touch:'Toque na carta e toque de novo para jogar',
    setup:{def:()=>({fm:'cls'}),intro:o=>o._m==='pvp'?'O anfitrião escolhe o formato.':'Escolha o formato e a dificuldade do Perseus Sensei.',
      fields:o=>[{k:'fm',l:'Formato',opts:[{v:'cls',n:'Os 5 Elementos',ico:'🎴'},{v:'trio',n:'Trio Clássico (3 Elementos)',ico:'☘'},...(o&&o._m==='pvp'?[]:[{v:'faixa',n:'Exame da próxima faixa',ico:'🎗',d:'Um Sensei com regra própria para cada faixa. Vale mais XP.'},{v:'mestre',n:'Desafio do Mestre Perseus',ico:'👁',d:'Ele lê a sua mão. Vença já de Faixa Preta para virar Mestre do Véu.'}])]}],
      fix:o=>{if(o.fm!=='trio'&&!((o.fm==='mestre'||o.fm==='faixa')&&o._m!=='pvp'))o.fm='cls'},sum:o=>o.fm==='faixa'?EXAME[beltIdx(dojoGet().xp)%4].n+': '+EXAME[beltIdx(dojoGet().xp)%4].d:o.fm==='mestre'?'O Mestre Perseus às vezes lê a sua intenção. Vale muito XP.':o.fm==='trio'?'Só Fé, Natureza e Inexistência; sem cartas de Sub-elemento.':'Todos os Elementos e cartas de Sub-elemento com efeito na rodada seguinte.'}});
  console.info('[Tulpa] Card-Jitsu do Dojo carregado');
})();
