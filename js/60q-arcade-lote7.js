/* ===================================================================
   TULPA · ARCADE · LOTE 7 — 🎴 BLACKJACK RITUAL e ✋ STOP! DO VÉU
   ------------------------------------------------------------------
   (O js/60q-manual-pdf.js é outro arquivo: os dois não se conhecem.)
   Carregado pela QUEUE do js/60d, depois do motor gráfico e das
   camadas do Arcade. IIFE: nenhum nome global novo (só T3.lote7, com
   a lógica pura usada pelos testes).

   Rede: o anfitrião é a única autoridade e o único que chama C.finish.
   - Blackjack: 'bj21s' (retrato público) e 'bj21a' (comando).
   - Stop!:     'stps'  (retrato público) e 'stpa'  (comando).
   O retrato vai a cada mudança e como batimento, numerado (um atrasado
   não volta a tela no tempo); comandos são repetidos até o retrato
   confirmar, e cada um carrega rodada/versão (repetido ou atrasado não
   vale duas vezes). Um convidado que perdeu o começo (ou
   entrou com o Arcade ainda carregando) monta a partida pelo retrato.
   Segredos: o baralho e a carta fechada nunca saem do anfitrião. A carta
   espiada e as respostas do Stop! viajam cifradas (RSA-OAEP + AES-GCM)
   só para quem deve ler. Sem crypto.subtle (página fora de https), vão
   em claro.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcLote7)return;
  window.__arcLote7=true;

  /* ===================== peças comuns ===================== */
  const FAST=()=>!!window.__l7Fast;
  const NOW=()=>mgNow();
  const GI=gd=>GD12[gd]??1;
  const rndInt=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
  const num=v=>Number(v)||0;
  const WRAP_TYPES={bj21s:'blackjack',stps:'stop'};

  /* ---------- caixa cifrada ---------- */
  const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const RSA={name:'RSA-OAEP',hash:'SHA-256'};
  const Box={
    ok:()=>!!(window.crypto&&crypto.subtle),
    async pair(){
      const k=await crypto.subtle.generateKey({...RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt']);
      const j=await crypto.subtle.exportKey('jwk',k.publicKey);
      return{priv:k.privateKey,pub:{kty:j.kty,n:j.n,e:j.e,alg:j.alg}};
    },
    validPub:p=>!!p&&p.kty==='RSA'&&typeof p.n==='string'&&p.n.length<800&&typeof p.e==='string'&&p.e.length<12,
    async seal(pub,obj){
      const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:pub.n,e:pub.e,alg:'RSA-OAEP-256'},RSA,false,['encrypt']);
      const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));
      const d=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,new TextEncoder().encode(JSON.stringify(obj)));
      const k=await crypto.subtle.encrypt({name:'RSA-OAEP'},key,await crypto.subtle.exportKey('raw',aes));
      return{k:b64(k),iv:b64(iv),d:b64(d)};
    },
    async open(priv,b){
      if(!b||typeof b.k!=='string'||typeof b.d!=='string'||typeof b.iv!=='string'||b.k.length>600||b.d.length>4000||b.iv.length>40)throw new Error('caixa inválida');
      const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},priv,unb64(b.k));
      const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
      const d=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(b.iv)},aes,unb64(b.d));
      return JSON.parse(new TextDecoder().decode(d));
    }
  };

  /* ---------- painel em HTML embaixo (ou ao lado) do jogo ---------- */
  function mount(cls,label){
    const game=document.querySelector('#mgMain .mg-game');if(!game)return null;
    game.classList.add('l7',cls);
    game.querySelector('.mg-keys')?.remove();game.querySelector('.mg-rot')?.remove();
    const p=document.createElement('div');p.className='mg-ui l7-panel';p.setAttribute('role','group');p.setAttribute('aria-label',label);
    game.append(p);return p;
  }
  /* o canvas acompanha o formato do palco (retrato no celular) */
  function aspect(pick){
    const st=document.getElementById('mgStage');if(!st)return;
    const r=st.getBoundingClientRect();if(r.width<10||r.height<10)return;
    const [W,H]=pick(r.width,r.height);
    if(MG.W!==W||MG.H!==H){MG.W=W;MG.H=H;mgFit()}
  }
  /* o anfitrião segue contando o tempo mesmo com a aba em segundo plano (sem rAF) */
  function keepAlive(inst,tick){
    let last=NOW();
    const iv=setInterval(()=>{
      if(MG.g!==inst){clearInterval(iv);return}
      if(!MG.over&&!MG.holdAt&&NOW()-last>700)try{tick()}catch(e){console.warn('[T12] jogo (2º plano)',e)}
    },500);
    return{beat(){last=NOW()},stop(){clearInterval(iv)}};
  }
  /* repinta o painel só quando muda, sem perder o foco */
  function paintPanel(el,sig,html){
    if(!el||el.dataset.sig===sig)return false;
    const a=document.activeElement,had=a&&el.contains(a)?a.dataset.act:null;
    el.dataset.sig=sig;el.innerHTML=html;
    if(had){const b=el.querySelector(`[data-act="${CSS.escape(had)}"]:not(:disabled)`);b?.focus({preventScroll:true})}
    return true;
  }
  function progress(group,fn){progPut38(o=>{o[group]=o[group]||{};fn(o[group])})}
  const pg=group=>prog38()[group]||{};

  /* ===================================================================
     🎴 BLACKJACK RITUAL
     =================================================================== */
  const BJ_BETS=[10,20,50,100],BJ_START=200,BJ_MIN=10,BJ_DECKS=4;
  const RANK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  /* carta = 0..64: naipe (Elemento, na ordem do EL12) × 13 */
  const suitOf=c=>Math.floor(c/13),rankOf=c=>c%13,pip=c=>{const r=c%13;return r===0?1:r>=9?10:r+1};
  const cardName=c=>`${RANK[rankOf(c)]} de ${EL12[suitOf(c)].n}`;
  function bjVal(cs){let t=0,ace=false;for(const c of cs){t+=pip(c);if(rankOf(c)===0)ace=true}const soft=ace&&t+10<=21;return{t:soft?t+10:t,soft}}
  const bjNat=cs=>cs.length===2&&bjVal(cs).t===21;
  function bjShoe(){const s=[];for(let d=0;d<BJ_DECKS;d++)for(let i=0;i<65;i++)s.push(i);for(let i=s.length-1;i>0;i--){const j=rndInt(i+1);[s[i],s[j]]=[s[j],s[i]]}return s}
  /* pagamento de uma mão (o que volta para as fichas, já contando a aposta) */
  function bjPay(h,dealer){
    const dn=bjNat(dealer),d=bjVal(dealer).t,v=bjVal(h.cards).t,nat=!h.split&&!h.swapped&&bjNat(h.cards);
    if(v>21)return{res:'lose',pay:0};
    if(dn)return nat?{res:'push',pay:h.bet}:{res:'lose',pay:0};
    if(nat)return{res:'bj',pay:h.bet+Math.floor(h.bet*1.5)};
    if(d>21||v>d)return{res:'win',pay:h.bet*2};
    if(v===d)return{res:'push',pay:h.bet};
    return{res:'lose',pay:0};
  }
  const RIT={
    e:{n:'Espiar',el:3,ico:'olho',d:'Veja a sua próxima carta (ela fica guardada para você).'},
    t:{n:'Trocar mão',el:2,ico:'espiral',d:'Descarte a mão atual e receba duas cartas novas.'},
    p:{n:'Pacto',el:1,ico:'lua',d:'Dobre a aposta da mão e continue pedindo cartas.'}
  };
  const BJMODE={classico:{n:'Clássico',ico:'🎴',d:'As regras da casa: pedir, parar, dobrar, dividir e seguro.'},
    ritual:{n:'Ritual',ico:'🔮',d:'Ganhe cartas de Elemento: espiar a próxima carta, trocar a mão ou fazer um Pacto (dobrar a qualquer momento). Um ritual por rodada.'}};
  const BJSAY={
    start:['Façam as apostas. O Véu paga em dia.','Fichas na mesa. Eu prometo não olhar. Muito.','Mais uma rodada. A casa agradece.'],
    ins:['Um Ás para mim. Querem seguro?','Vê esse Ás? Eu, se fosse você, me preocupava.'],
    dnat:['Vinte e um. Eu nem precisei de ritual.','Blackjack da casa. Miau.'],
    bust:['Estourei. Finjam que não viram.','Passei de 21. Foi de propósito.'],
    pnat:['Blackjack! Pagando três por dois, a contragosto.'],
    good:['A mesa levou a melhor desta vez.'],bad:['A casa agradece a preferência.'],even:['Equilíbrio. Que tédio.']
  };

  function bjArt(MS){
    const G=window.GFX60,INK=['#1d6a31','#3f2a73','#8a1f93','#7a5600','#175784'];
    const card=c=>G.bake('l7:bj:'+c,60,86,g=>{
      const s=suitOf(c),col=INK[s],ic=G.sigils[s];
      g.beginPath();g.roundRect(0,0,60,86,7);g.fillStyle='#fbf4e2';g.fill();
      g.beginPath();g.roundRect(1,1,58,84,6);g.strokeStyle='#2a1c10';g.lineWidth=1.2;g.stroke();
      g.beginPath();g.roundRect(4,4,52,78,4);g.strokeStyle=G.rgba(col,.5);g.lineWidth=1;g.stroke();
      g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
      g.font='900 24px "IBM Plex Sans",system-ui,sans-serif';g.fillText(RANK[rankOf(c)],18,20);
      G.icon(g,ic,45,19,17,col);
      const r=rankOf(c);
      if(r>=10){g.beginPath();g.arc(30,55,19,0,7);g.fillStyle=G.rgba(col,.14);g.fill();g.strokeStyle=col;g.lineWidth=1.5;g.stroke();G.icon(g,r===12?'coroa':r===11?'brilho':'escudo',30,55,24,col)}
      else G.icon(g,ic,30,56,r===0?36:28,col);
    },{s:3});
    const back=()=>G.bake('l7:bj:back',60,86,g=>{
      g.beginPath();g.roundRect(0,0,60,86,7);g.fillStyle='#f4ead6';g.fill();
      const q=g.createLinearGradient(0,3,0,83);q.addColorStop(0,'#4a2466');q.addColorStop(1,'#1a0a2a');
      g.beginPath();g.roundRect(3,3,54,80,5);g.fillStyle=q;g.fill();
      g.save();g.clip();g.strokeStyle='rgba(255,211,107,.18)';g.lineWidth=1;for(let i=-86;i<120;i+=9){g.beginPath();g.moveTo(i,0);g.lineTo(i+86,86);g.moveTo(i+86,0);g.lineTo(i,86);g.stroke()}g.restore();
      g.beginPath();g.arc(30,43,17,0,7);g.fillStyle='#1a0a2a';g.fill();g.strokeStyle='#ffd36b';g.lineWidth=1.5;g.stroke();G.icon(g,'olho',30,43,22,'#ffd36b');
    },{s:3});
    const table=(W,H)=>G.bake(`l7:bj:table:${W}x${H}:${MS?MS.chave():0}`,W,H,g=>{
      if(!MS?.ladrilho(g,'feltro_roxo',0,0,W,H))G.fillTile(g,G.tile('feltro',{size:96,a:'#3a1748',seed:7}),0,0,W,H);
      const cx=W/2,cy=H*.44,v=g.createRadialGradient(cx,cy,20,cx,cy,Math.max(W,H)*.75);v.addColorStop(0,'rgba(150,90,200,.22)');v.addColorStop(1,'rgba(4,0,10,.72)');g.fillStyle=v;g.fillRect(0,0,W,H);
      const R=Math.min(W,H)*.24;g.strokeStyle='rgba(255,214,120,.2)';g.lineWidth=1.5;
      [R,R+12].forEach(r=>{g.beginPath();g.arc(cx,cy,r,0,7);g.stroke()});
      const P=[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*Math.PI*2/5;return[cx+Math.cos(a)*R,cy+Math.sin(a)*R]});
      g.beginPath();[0,2,4,1,3,0].forEach((k,i)=>i?g.lineTo(...P[k]):g.moveTo(...P[k]));g.strokeStyle='rgba(255,214,120,.1)';g.stroke();
      P.forEach(([X,Y],i)=>{g.beginPath();g.arc(X,Y,13,0,7);g.fillStyle='rgba(14,4,22,.8)';g.fill();g.globalAlpha=.6;G.icon(g,G.sigils[i],X,Y,15,EL12[i].c);g.globalAlpha=1});
      g.strokeStyle='#8a6a2a';g.lineWidth=5;g.strokeRect(2.5,2.5,W-5,H-5);g.strokeStyle='rgba(255,224,150,.45)';g.lineWidth=1;g.strokeRect(7.5,7.5,W-15,H-15);
    });
    return{card,back,table};
  }

  function blackjack(C){
    const MS=window.T3?.mesasArte?.cria('blackjack')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const G=window.GFX60,art=bjArt(MS),o=C.room.opt||{},ritual=o.m==='ritual',ROUNDS=[5,8,12].includes(+o.r)?+o.r:5;
    const di=GI(C.gd),mesa=!!C.net,host=!!C.host,gid=C.t0;
    const TURN=(mesa?[35,30,22,15]:[90,60,45,30])[di]*1000,BETT=(mesa?[30,25,20,15]:[90,60,45,30])[di]*1000,INST=(mesa?14:30)*1000;
    const TARGET=[200,220,260,300][di],REFILL=[3,3,4,0][di],RIT0=[{e:2,t:2,p:2},{e:1,t:1,p:1},{e:1,t:1,p:1},{e:1,t:1,p:0}][di];
    const wait=ms=>FAST()?60:ms;
    /* ---------- estado do anfitrião ---------- */
    const S={ph:'wait',r:0,dl:0,next:0,shoe:[],seats:[],dealer:[],hide:true,say:'',dirty:true,sent:0,seq:0};
    /* ---------- visão local (igual para anfitrião e convidado) ---------- */
    const L={V:null,at:0,seq:0,pend:null,peek:null,peekSig:'',key:null,keyAt:0,seen:{},fx:{n:{},ph:''},overDone:false};
    if(host)S.seats=C.players.map(p=>({u:p.u,n:p.n,c:p.c,chips:BJ_START,lastBet:BJ_MIN,hands:[],hi:0,rit:ritual?{...RIT0}:{e:0,t:0,p:0},ver:0,bet:0,ready:false,ins:null,insPay:0,done:false,out:false,gone:false,used:false,reserved:null,peek:null,net:0,dl:0,key:null,plain:false,stats:{w:0,nat:0,best:BJ_START}}));
    const panel=mount('l7-bj','Ações do Blackjack');
    if(ritual)panel?.closest('.mg-game').classList.add('l7-rito');
    G.skin({acc:'#ffd36b'});
    if(!host){
      if(Box.ok())Box.pair().then(k=>{L.key=k}).catch(()=>{L.key={plain:true}});else L.key={plain:true};
    }
    const say=k=>{S.say=pick12(BJSAY[k])};
    const touch=()=>{S.dirty=true};
    const idxOf=u=>S.seats.findIndex(s=>s.u===u);
    const live=s=>!s.out&&!s.gone;

    /* ---------- regras (só o anfitrião) ---------- */
    const pull=()=>{if(!S.shoe.length)S.shoe=bjShoe();return S.shoe.pop()};
    function drawFor(s){if(s.reserved!=null){const c=s.reserved;s.reserved=null;s.peek=null;if(s.u===C.me)L.peek=null;return c}return pull()}
    function startRound(){
      if(S.r>=ROUNDS)return finish();
      S.seats.forEach(s=>{s.hands=[];s.hi=0;s.bet=0;s.ready=false;s.ins=null;s.insPay=0;s.done=false;s.used=false;s.reserved=null;s.peek=null;s.net=0;s.ver++;s.out=s.chips<BJ_MIN});
      if(!S.seats.some(live))return finish();
      S.r++;S.dealer=[];S.hide=true;L.peek=null;
      if(ritual&&REFILL&&S.r>1&&(S.r-1)%REFILL===0)S.seats.filter(live).forEach(s=>{const k=['e','t','p'][rndInt(3)];s.rit[k]=Math.min(3,s.rit[k]+1)});
      if(S.shoe.length<90)S.shoe=bjShoe();
      /* gancho de teste: cartas que saem primeiro, na ordem em que a casa distribui */
      if(Array.isArray(window.__bjShoe)){S.shoe.push(...window.__bjShoe.slice().reverse());window.__bjShoe=null}
      S.ph='bet';S.dl=NOW()+BETT;say('start');touch();
    }
    function placeBet(s,v){s.bet=v;s.lastBet=v;s.chips-=v;s.ready=true}
    function checkBets(){if(S.ph!=='bet')return;const l=S.seats.filter(live);if(!l.length)return finish();if(l.every(s=>s.ready))deal()}
    function deal(){
      const l=S.seats.filter(s=>s.ready);if(!l.length)return finish();
      l.forEach(s=>{s.hands=[{cards:[],bet:s.bet,st:'play',dbl:false,pact:false,split:false,aces:false,swapped:false,nat:false,rit:false,res:null,pay:0}];s.ver++});
      for(let k=0;k<2;k++){l.forEach(s=>s.hands[0].cards.push(pull()));S.dealer.push(pull())}
      S.ph='deal';S.next=NOW()+wait(1100);S.say='';touch();
    }
    function afterDeal(){
      if(rankOf(S.dealer[0])===0){
        S.ph='ins';S.dl=NOW()+INST;say('ins');
        S.seats.forEach(s=>{if(s.hands.length&&(s.gone||s.chips<s.hands[0].bet/2))s.ins=0});
        touch();checkIns();
      }else afterPeek();
    }
    function checkIns(){if(S.ph==='ins'&&S.seats.every(s=>!s.hands.length||s.ins!==null))afterPeek()}
    function afterPeek(){
      /* a casa confere a carta fechada quando mostra Ás ou carta de valor 10 */
      const up=pip(S.dealer[0]);
      if((up===1||up===10)&&bjNat(S.dealer)){S.hide=false;say('dnat');return settle()}
      S.ph='play';S.say='';
      S.seats.forEach(s=>{if(!s.hands.length)return;const h=s.hands[0];if(bjNat(h.cards)){h.nat=true;h.st='done';S.say=BJSAY.pnat[0]}if(s.gone)h.st='stand';s.dl=NOW()+TURN;s.ver++;advance(s)});
      touch();checkPlay();
    }
    function advance(s){
      while(s.hi<s.hands.length&&s.hands[s.hi].st!=='play')s.hi++;
      if(s.hi>=s.hands.length){s.hi=Math.max(0,s.hands.length-1);s.done=true;s.reserved=null;s.peek=null;if(s.u===C.me)L.peek=null}
    }
    function checkPlay(){
      if(S.ph!=='play'||!S.seats.every(s=>!s.hands.length||s.done))return;
      S.ph='dealer';S.hide=false;S.next=NOW()+wait(900);touch();
    }
    function dealerStep(){
      const need=S.seats.some(s=>s.hands.some(h=>h.st!=='bust'&&!h.nat));
      if(need&&bjVal(S.dealer).t<17){S.dealer.push(pull());S.next=NOW()+wait(750);touch();return}
      settle();
    }
    function settle(){
      const dn=bjNat(S.dealer);let net=0;
      S.seats.forEach(s=>{if(!s.hands.length)return;
        let back=0,spent=0;
        s.hands.forEach(h=>{const r=bjPay(h,S.dealer);h.res=r.res;h.pay=r.pay;if(h.st==='play')h.st='stand';back+=r.pay;spent+=h.bet;if(r.res==='win'||r.res==='bj')s.stats.w++;if(r.res==='bj')s.stats.nat++});
        if(s.ins>0){spent+=s.ins;if(dn){s.insPay=s.ins*3;back+=s.insPay}}
        s.chips+=back;s.net=back-spent;s.done=true;s.ver++;s.stats.best=Math.max(s.stats.best,s.chips);net+=s.net});
      if(!dn){if(bjVal(S.dealer).t>21)say('bust');else say(net>0?'good':net<0?'bad':'even')}
      S.ph='pay';S.next=NOW()+(mesa?7000:30000);touch();
    }
    function finish(){
      if(S.ph==='over')return;S.ph='over';
      /* quem saiu da mesa não leva a vitória */
      const top=Math.max(0,...S.seats.filter(s=>!s.gone).map(s=>s.chips));
      const rows=S.seats.map(s=>({u:s.u,n:s.n,c:s.c,s:s.chips,st:`${s.chips} fichas`,w:mesa?!s.gone&&s.chips===top&&top>0:s.chips>=TARGET})).sort((a,b)=>b.s-a.s);
      const html=`<table class="r38-t"><caption>${BJMODE[ritual?'ritual':'classico'].n} · ${S.r} de ${ROUNDS} rodadas</caption><thead><tr><th scope="col">Jogador</th><th scope="col">Mãos vencidas</th><th scope="col">Blackjacks</th></tr></thead><tbody>${S.seats.map(s=>`<tr><th scope="row">${esc(s.n)}</th><td>${s.stats.w}</td><td>${s.stats.nat}</td></tr>`).join('')}</tbody></table>${mesa?'':`<p>Meta desta dificuldade: terminar com ${TARGET} fichas ou mais.</p>`}`;
      pub(true);
      const mine=rows.find(r=>r.u===C.me);
      L.V=snap();watch(L.V);
      C.finish({title:mesa?(rows.filter(r=>r.w).length>1?'Empate no topo da mesa':rows.some(r=>r.w)?`${rows.find(r=>r.w).n} fechou a mesa na frente`:'A casa levou tudo'):(mine&&mine.w?`Você saiu da mesa com ${mine.s} fichas`:`A casa venceu: ${mine?mine.s:0} fichas`),rows,unit:'fichas',html});
    }
    const can={
      double:(s,h)=>h.cards.length===2&&!h.dbl&&!h.pact&&!h.aces&&s.chips>=h.bet,
      split:(s,h)=>s.hands.length===1&&h.cards.length===2&&!h.pact&&rankOf(h.cards[0])===rankOf(h.cards[1])&&s.chips>=h.bet,
      e:(s,h)=>ritual&&s.rit.e>0&&!s.used,
      t:(s,h)=>ritual&&s.rit.t>0&&!s.used&&!h.dbl&&!h.aces,
      p:(s,h)=>ritual&&s.rit.p>0&&!s.used&&!h.dbl&&!h.pact&&s.chips>=h.bet
    };
    function act(si,a,v){
      const s=S.seats[si];if(!s||s.gone||S.ph==='over'||NOW()<C.t0)return false;
      if(a==='next'){if(S.ph!=='pay'||s.u!==C.me)return false;startRound();return true}
      if(a==='bet'){if(S.ph!=='bet'||s.out||s.ready||!BJ_BETS.includes(+v)||+v>s.chips)return false;placeBet(s,+v);s.ver++;touch();checkBets();return true}
      if(a==='ins'){if(S.ph!=='ins'||!s.hands.length||s.ins!==null)return false;
        if(v){const cost=s.hands[0].bet/2;if(s.chips<cost)return false;s.chips-=cost;s.ins=cost}else s.ins=0;
        s.ver++;touch();checkIns();return true}
      if(S.ph!=='play'||s.done)return false;
      const h=s.hands[s.hi];if(!h||h.st!=='play')return false;
      const settleHand=q=>{const t=bjVal(q.cards).t;if(t>21)q.st='bust';else if(t===21)q.st='stand'};
      if(a==='hit'){h.cards.push(drawFor(s));settleHand(h)}
      else if(a==='stand')h.st='stand';
      else if(a==='double'){if(!can.double(s,h))return false;s.chips-=h.bet;h.bet*=2;h.dbl=true;h.cards.push(drawFor(s));h.st=bjVal(h.cards).t>21?'bust':'stand'}
      else if(a==='split'){if(!can.split(s,h))return false;
        s.chips-=h.bet;const aces=rankOf(h.cards[0])===0;
        s.hands=h.cards.map(c=>({...h,cards:[c],split:true,aces,nat:false}));
        s.hands.forEach(q=>{q.cards.push(drawFor(s));if(aces)q.st='stand';else settleHand(q)});s.hi=0}
      else if(a==='e'){if(!can.e(s,h)||s.reserved!=null)return false;
        if(s.u!==C.me&&!s.key&&!s.plain)return false;
        s.rit.e--;s.used=true;h.rit=true;s.reserved=pull();deliverPeek(s)}
      else if(a==='t'){if(!can.t(s,h))return false;s.rit.t--;s.used=true;h.rit=true;h.swapped=true;h.cards=[drawFor(s),drawFor(s)];settleHand(h)}
      else if(a==='p'){if(!can.p(s,h))return false;s.rit.p--;s.used=true;h.rit=true;s.chips-=h.bet;h.bet*=2;h.pact=true}
      else return false;
      s.dl=NOW()+TURN;s.ver++;advance(s);touch();checkPlay();return true;
    }
    /* a carta espiada vai só para quem usou o ritual */
    function deliverPeek(s){
      const c=s.reserved,r=S.r;
      if(s.u===C.me){L.peek={c,r};return}
      if(s.plain){s.peek={r,p:c};return}
      Box.seal(s.key,{c,r}).then(b=>{if(s.reserved===c&&S.r===r){s.peek={r,b};touch()}}).catch(e=>console.warn('[blackjack] espiada',e));
    }
    function hostTick(){
      if(NOW()<C.t0||S.ph==='over')return;const now=NOW();
      if(S.ph==='wait')startRound();
      else if(S.ph==='bet'&&now>=S.dl){S.seats.filter(live).forEach(s=>{if(!s.ready){placeBet(s,s.lastBet<=s.chips?s.lastBet:BJ_MIN);s.ver++}});checkBets()}
      else if(S.ph==='deal'&&now>=S.next)afterDeal();
      else if(S.ph==='ins'&&now>=S.dl){S.seats.forEach(s=>{if(s.hands.length&&s.ins===null){s.ins=0;s.ver++}});checkIns()}
      else if(S.ph==='play'){let ch=false;S.seats.forEach(s=>{if(s.hands.length&&!s.done&&now>=s.dl){s.hands.forEach(h=>{if(h.st==='play')h.st='stand'});s.ver++;advance(s);ch=true}});if(ch){touch();checkPlay()}}
      else if(S.ph==='dealer'&&now>=S.next)dealerStep();
      else if(S.ph==='pay'&&now>=S.next)startRound();
      pub();
    }
    /* retrato público: nunca leva o baralho, a carta fechada nem carta espiada em claro */
    function snap(){
      const now=NOW();
      return{gid,ph:S.ph,r:S.r,rounds:ROUNDS,rit:ritual,left:Math.max(0,S.dl-now),say:S.say,shoe:S.shoe.length,
        dealer:S.hide?S.dealer.slice(0,1):S.dealer.slice(),hide:S.hide&&S.dealer.length>1,
        seats:S.seats.map(s=>({u:s.u,n:s.n,c:s.c,chips:s.chips,bet:s.bet,ready:s.ready,out:s.out,gone:s.gone,ins:s.ins,insPay:s.insPay,done:s.done,hi:s.hi,ver:s.ver,used:s.used,net:s.net,
          rit:{...s.rit},left:Math.max(0,s.dl-now),key:!!s.key||s.plain,peek:s.peek,stats:{...s.stats},
          hands:s.hands.map(h=>({cards:h.cards.slice(),bet:h.bet,st:h.st,dbl:h.dbl,pact:h.pact,split:h.split,aces:h.aces,swapped:h.swapped,nat:h.nat,rit:h.rit,res:h.res,pay:h.pay}))}))};
    }
    function pub(force){
      if(!mesa||!host)return;const now=NOW();
      if(!force&&!(S.dirty&&now-S.sent>90)&&now-S.sent<1100)return;
      S.dirty=false;S.sent=now;C.send('bj21s',{s:snap(),n:++S.seq,seed:C.seed,t0:gid});
    }

    /* ---------- comandos deste aparelho ---------- */
    const myView=()=>L.V&&L.V.seats.find(s=>s.u===C.me);
    function cmd(a,v){
      if(MG.over||!L.V||NOW()<C.t0)return;
      if(host){if(act(idxOf(C.me),a,v)){fx5(a==='hit'||a==='double'||a==='split'?'mgCoin':a==='e'||a==='t'||a==='p'?'activate':'click');pub()}else fx5('error');return}
      const me=myView();if(!me||(L.pend&&L.pend.ver===me.ver&&L.pend.r===L.V.r))return;
      L.pend={a,v,r:L.V.r,ver:me.ver,t:NOW(),n:1};C.send('bj21a',{a,v,r:L.pend.r,ver:L.pend.ver});som('ficha','click');
    }
    function guestTick(){
      const now=NOW(),me=myView();
      if(L.key&&(!me||!me.key)&&now-L.keyAt>800){L.keyAt=now;C.send('bj21a',{a:'key',k:L.key.pub||null,plain:!!L.key.plain})}
      const p=L.pend;
      if(p){if(!me||me.ver!==p.ver||L.V.r!==p.r||p.n>6)L.pend=null;else if(now-p.t>900){p.t=now;p.n++;C.send('bj21a',{a:p.a,v:p.v,r:p.r,ver:p.ver})}}
    }
    function readPeek(){
      const me=myView();
      if(!me||!me.peek){if(!host){L.peek=null;L.peekSig=''}return}
      if(host)return;
      const pk=me.peek,sig=pk.r+':'+(pk.b?pk.b.d:pk.p);
      if(sig===L.peekSig)return;L.peekSig=sig;
      if(pk.b){if(L.key&&L.key.priv)Box.open(L.key.priv,pk.b).then(o=>{if(L.peekSig===sig&&Number.isInteger(o.c)&&o.c>=0&&o.c<65)L.peek={c:o.c,r:o.r}}).catch(()=>{L.peekSig=''})}
      else if(L.key&&L.key.plain&&Number.isInteger(pk.p))L.peek={c:pk.p%65,r:pk.r};
    }

    /* conquistas e progresso: cada aparelho confere o próprio resultado, uma vez por rodada */
    function watch(V){
      const me=V.seats.find(s=>s.u===C.me);if(!me)return;
      if((V.ph==='pay'||V.ph==='over')&&me.hands.length&&me.hands[0].res&&!L.seen[V.r]){
        L.seen[V.r]=1;const won=h=>h.res==='win'||h.res==='bj',got=[];
        if(me.hands.some(h=>h.res==='bj'))got.push('bj_natural');
        if(me.hands.some(h=>(h.dbl||h.pact)&&won(h)))got.push('bj_dobro');
        if(me.hands.length===2&&me.hands.every(won))got.push('bj_split');
        if(me.insPay>0)got.push('bj_seguro');
        if(me.hands.some(h=>h.rit&&won(h)))got.push('bj_ritual');
        if(me.hands.some(h=>h.cards.length>=5&&won(h)))got.push('bj_cinco');
        if(got.length)progress('bj',o=>got.forEach(k=>o[k]=1));got.forEach(k=>C.achieve?.(k));
        if(me.net>0){fx5('mgWin');G.emit('confete',MG.W/2,MG.H*.7,{amount:.6})}else if(me.net<0)fx5('mgLose');
      }
      if(V.ph==='over'&&!L.overDone){L.overDone=true;progress('bj',o=>o.best=Math.max(num(o.best),me.chips));if(me.chips>=BJ_START*2)C.achieve?.('bj_banca')}
    }

    /* ---------- painel ---------- */
    const btn=(a,label,{on=true,cls='',key='',al=''}={})=>`<button type="button" class="l7-btn ${cls}" data-act="${a}" ${on?'':'disabled'}${al?` aria-label="${esc(al)}"`:''}${key?` title="Atalho: ${key}"`:''}>${label}</button>`;
    function panelHtml(V){
      const me=V.seats.find(s=>s.u===C.me),busy=!!(L.pend&&me&&L.pend.ver===me.ver);
      if(!me)return['x','<p class="l7-msg">Você está assistindo esta mesa.</p>'];
      let msg='',rows='';const h=me.hands[me.hi];
      if(V.ph==='wait'){msg='Embaralhando o sapato…'}
      else if(V.ph==='bet'){
        if(me.out){msg='Você ficou sem fichas para apostar. Acompanhe o resto da mesa.'}
        else if(me.ready){msg=`Aposta feita: ${me.bet} fichas. Esperando a mesa…`}
        else{msg='Quanto vai nesta rodada?';rows=`<div class="l7-row c4">${BJ_BETS.map((b,i)=>btn('bet:'+b,`<small>Apostar</small><b>${b}</b>`,{on:!busy&&b<=me.chips,cls:'primary',key:i+1,al:`Apostar ${b} fichas`})).join('')}</div>`}
      }else if(V.ph==='deal')msg='Distribuindo as cartas…';
      else if(V.ph==='ins'){
        if(me.hands.length&&me.ins===null){const c=me.hands[0].bet/2;msg='O Perseus mostra um Ás. O seguro paga 2:1 se ele tiver Blackjack.';
          rows=`<div class="l7-row c2">${btn('ins:1',`Fazer seguro · ${c}`,{on:!busy&&me.chips>=c,cls:'primary',key:'I'})}${btn('ins:0','Recusar seguro',{on:!busy,key:'N'})}</div>`}
        else msg=me.ins>0?`Seguro de ${me.ins} feito. Esperando a mesa…`:'Esperando as decisões de seguro…';
      }else if(V.ph==='play'){
        if(!me.hands.length)msg='Você não apostou nesta rodada.';
        else if(me.done)msg='Você terminou. Esperando os outros jogadores…';
        else if(h){
          const v=bjVal(h.cards);msg=`${me.hands.length>1?`Mão ${me.hi+1} de ${me.hands.length}: `:'Sua mão: '}${v.soft&&v.t<21?`${v.t-10} ou ${v.t}`:v.t}.`;
          rows=`<div class="l7-row c4">${btn('hit','Pedir carta',{on:!busy,cls:'primary',key:'H'})}${btn('stand','Parar',{on:!busy,cls:'primary',key:'S'})}${btn('double','Dobrar',{on:!busy&&can.double(me,h),key:'D'})}${btn('split','Dividir',{on:!busy&&can.split(me,h),key:'P'})}</div>`;
          if(ritual)rows+=`<div class="l7-row c3 l7-rit" role="group" aria-label="Rituais de Elemento">${Object.entries(RIT).map(([k,r])=>btn(k,`${window.GFX60.svg(r.ico)}<span>${r.n} <b>×${me.rit[k]}</b></span>`,{on:!busy&&can[k](me,h),key:{e:'Q',t:'W',p:'E'}[k],al:`${r.n}, ${EL12[r.el].n}: ${r.d} Restam ${me.rit[k]}.`})).join('')}</div>`;
        }
      }else if(V.ph==='dealer')msg='O Perseus abre a carta fechada…';
      else if(V.ph==='pay'){
        const n=me.net;msg=!me.hands.length?'Rodada encerrada.':n>0?`Você ganhou ${n} fichas nesta rodada.`:n<0?`Você perdeu ${-n} fichas nesta rodada.`:'Empate: suas fichas voltaram.';
        if(host)rows=`<div class="l7-row c1">${btn('next',V.r>=V.rounds?'Ver o resultado':'Próxima rodada',{cls:'primary'})}</div>`;
        else rows='<p class="l7-note">A próxima rodada começa sozinha.</p>';
      }else msg='Fim da mesa.';
      const peek=L.peek&&L.peek.r===V.r&&me.peek!==undefined&&(host||me.peek)?`<p class="l7-peek" role="status">${window.GFX60.svg('olho')}<span>Só você vê. Sua próxima carta: <b>${cardName(L.peek.c)}</b></span></p>`:'';
      const hint=ritual&&V.ph==='bet'?`<p class="l7-note">Rituais guardados: Espiar ×${me.rit.e} · Trocar mão ×${me.rit.t} · Pacto ×${me.rit.p}.</p>`:'';
      const html=`<p class="l7-msg" role="status">${esc(msg)}</p>${peek}${rows}${hint}`;
      return[html,html];
    }
    if(panel)panel.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const [a,v]=b.dataset.act.split(':');cmd(a,v===undefined?undefined:+v)});

    /* ---------- desenho ---------- */
    const RESTXT={win:['Venceu','#7dffa8'],bj:['Blackjack! 3:2','#ffd36b'],push:['Empate','#cfe4ff'],lose:['Perdeu','#ff9a9a']};
    const handTag=h=>{if(h.res)return h.st==='bust'?['Estourou','#ff9a9a']:RESTXT[h.res];const v=bjVal(h.cards);if(h.st==='bust')return['Estourou','#ff9a9a'];if(h.nat)return['Blackjack!','#ffd36b'];return[(v.soft&&v.t<21&&h.st==='play'?`${v.t-10}/${v.t}`:String(v.t))+(h.st==='stand'?' · parou':''),'#ffffff']};
    function drawCards(x,cards,cx,top,w,maxW,key,hidden){
      const n=cards.length+(hidden?1:0);if(!n)return;
      const ch=w*86/60,step=n>1?Math.min(w*.64,(maxW-w)/(n-1)):0,x0=cx-(w+step*(n-1))/2,now=performance.now(),red=window.GFX60.reduced();
      const F=L.fx.n[key]||(L.fx.n[key]={n:0,t:[]});
      if(n<F.n)F.t.length=n;for(let i=F.n;i<n;i++)F.t[i]=now+(i-F.n)*90;F.n=n;
      for(let i=0;i<n;i++){
        const k=red?1:Math.max(0,Math.min(1,(now-(F.t[i]||0))/260)),e=1-Math.pow(1-k,3);
        const X=x0+i*step,Y=top-(1-e)*40;
        x.globalAlpha=Math.max(.05,e);window.GFX60.shadow(x,X+w/2,top+ch+2,w*1.1,{alpha:.5,h:8});
        x.drawImage(i<cards.length?art.card(cards[i]):art.back(),X,Y,w,ch);x.globalAlpha=1;
      }
    }
    function draw(x){
      const W=MG.W,H=MG.H,V=L.V,GX=window.GFX60,t=performance.now()/1000;
      x.drawImage(art.table(W,H),0,0,W,H);
      if(!V){GX.hud.text(x,'Aguardando o anfitrião…',W/2,H/2,{size:20,al:'center'});return}
      const port=W<H,others=V.seats.filter(s=>s.u!==C.me),me=V.seats.find(s=>s.u===C.me);
      /* a casa */
      const dw=port?58:60,dtop=port?22:18;
      mgCat(x,-1,port?60:96,port?66:72,port?72:96,'');
      GX.hud.text(x,'Perseus · Dealer',port?62:96,port?114:132,{size:12,al:'center',w:800,min:10,max:port?108:180,col:'#ffe6a0'});
      const dx=port?W/2+30:W/2;
      if(V.dealer.length){
        drawCards(x,V.dealer,dx,dtop,dw,port?W-190:340,'dealer',V.hide);
        const dv=bjVal(V.dealer),lbl=V.hide?`mostra ${dv.t}`:bjNat(V.dealer)?'Blackjack':dv.t>21?`${dv.t} · estourou`:String(dv.t);
        GX.hud.chip(x,dx,dtop+dw*86/60+16,{text:lbl,col:'#ffd36b',size:14,al:'center',min:11});
      }else for(let k=0;k<3;k++)x.drawImage(art.back(),dx-30+k*3,dtop+k*2,dw,dw*86/60);
      /* fala do Perseus */
      if(V.say){x.save();x.font=`600 ${GX.fs(13,10)}px "IBM Plex Sans",system-ui,sans-serif`;
        const maxW=port?W-32:230,words=V.say.split(' '),lines=[];let cur='';words.forEach(q=>{const n=cur?cur+' '+q:q;if(x.measureText(n).width>maxW-16&&cur){lines.push(cur);cur=q}else cur=n});if(cur)lines.push(cur);
        const lh=GX.fs(13,10)*1.3,bw=Math.min(maxW,Math.max(...lines.map(l=>x.measureText(l).width))+18),bh=lines.length*lh+8,bx=port?(W-bw)/2:W-bw-18,by=port?150:30;
        x.beginPath();x.roundRect(bx,by,bw,bh,9);x.fillStyle='rgba(255,250,236,.96)';x.fill();x.strokeStyle='#8e3e34';x.lineWidth=1.5;x.stroke();
        x.fillStyle='#2a1c14';x.textAlign='center';x.textBaseline='middle';lines.forEach((l,i)=>x.fillText(l,bx+bw/2,by+4+lh*(i+.5)));x.restore()}
      /* os outros jogadores */
      const oTop=port?204:164,mine=port?H-206:H-176;
      if(others.length){
        const cols=port?Math.min(3,others.length):others.length,rows=Math.ceil(others.length/cols),cw=(W-20)/cols,ch=Math.min(port?118:112,(mine-oTop-8)/rows);
        others.forEach((s,i)=>{
          const px=10+(i%cols)*cw+3,py=oTop+Math.floor(i/cols)*ch,w=cw-6,h=ch-6,on=V.ph==='play'&&!s.done&&s.hands.length;
          GX.hud.panel(x,px,py,w,h,{r:10,acc:on?'#ffd36b':'#8a6ab0',a:s.gone?.5:.9});
          GX.hud.text(x,s.gone?s.n+' (saiu)':s.n,px+8,py+12,{size:13,w:800,min:10,max:w-16,col:GX.shade(mgCol(s.c),.4)});
          GX.hud.text(x,`${s.chips} fichas`+(s.hands.length?` · aposta ${s.hands.reduce((a,q)=>a+q.bet,0)}`:s.ready?` · aposta ${s.bet}`:s.out?' · fora':''),px+8,py+28,{size:12,min:9,max:w-16,col:'#e6d8ff',stroke:0});
          const n=s.hands.length;
          s.hands.forEach((q,k)=>{const hw=w/n,cx=px+hw*(k+.5),cw2=Math.max(22,Math.min(44,(h-54)*60/86));drawCards(x,q.cards,cx,py+37,cw2,hw-8,s.u+':'+k,false);
            const tg=handTag(q);GX.hud.text(x,tg[0],cx,py+h-9,{size:12,al:'center',w:800,min:9,max:hw-4,col:tg[1]})});
        });
      }
      /* a minha mão */
      if(me){
        const solo=!others.length,mw=port?(me.hands.length>1?(solo?78:60):(solo?104:76)):(me.hands.length>1?(solo?82:64):(solo?92:72)),mh=mw*86/60,n=me.hands.length||1,area=port?W-20:520;
        const x0=(W-area)/2,top=others.length?mine+22:Math.max(oTop+30,(H-mh)*.66);
        me.hands.forEach((q,k)=>{const hw=area/n,cx=x0+hw*(k+.5),act=V.ph==='play'&&!me.done&&me.hi===k;
          if(act){GX.glow(x,cx,top+mh/2,mw*1.7,'#ffd36b',.3,{sy:.8})}
          drawCards(x,q.cards,cx,top,mw,hw-14,'me:'+k,false);
          const tg=handTag(q);GX.hud.chip(x,cx,top+mh+17,{text:tg[0]+(q.dbl?' · dobrada':q.pact?' · pacto':''),col:act?'#ffd36b':tg[1],size:14,al:'center',min:11});
          if(n>1&&act)GX.icon(x,'seta',cx,top-12,16,'#ffd36b')});
        const bet=me.hands.length?me.hands.reduce((a,q)=>a+q.bet,0):me.ready?me.bet:0;
        if(!me.hands.length){GX.hud.text(x,me.out?'Sem fichas':me.ready?'Aposta na mesa':'Faça a sua aposta',W/2,top+mh/2,{size:18,al:'center',w:800,col:'#ffe6a0'})}
        const by=Math.min(H-24,top+mh+44);
        GX.hud.chip(x,port?14:x0,by,{icon:'moeda',text:`${me.chips} fichas`,col:'#ffd36b',size:14,min:11});
        if(bet)GX.hud.chip(x,port?W-14:x0+area,by,{text:`Aposta ${bet}`+(me.ins>0?` · seguro ${me.ins}`:''),col:'#c9b0ff',size:14,al:'right',min:11});
        /* fichas apostadas como Óbolos de brinquedo */
        let left=bet,i=0;[[100,'#c056d6'],[50,'#e8b83c'],[20,'#5aa7e8'],[10,'#3fae5a']].forEach(([v,col])=>{while(left>=v&&i<8){x.drawImage(GX.prop.coin(9,col),(port?W-40:x0+area-40)+(i%2?1:-1),by-36-i*3.5,19,19);left-=v;i++}});
        const pk=L.peek&&L.peek.r===V.r?L.peek.c:null;
        if(pk!==null&&(host||me.peek)){const pw=34,X=W-pw-14,Y=top-6;GX.glow(x,X+pw/2,Y+24,40,'#ffd36b',.5);x.drawImage(art.card(pk),X,Y,pw,pw*86/60);GX.hud.text(x,'próxima',X+pw/2,Y+pw*86/60+9,{size:11,al:'center',min:9,col:'#ffd36b'})}
      }
      GX.vignette(x,W,H,{a:.35});
    }

    function frame(){
      if(host)L.V=snap();
      const V=L.V;if(!V)return;
      readPeek();watch(V);
      const me=V.seats.find(s=>s.u===C.me);
      const rem=Math.max(0,Math.ceil((((V.ph==='play'?me&&me.left:V.left)||0)-(host?0:NOW()-L.at))/1000));
      const timed=(V.ph==='bet'&&me&&!me.ready&&!me.out)||(V.ph==='ins'&&me&&me.ins===null&&me.hands.length)||(V.ph==='play'&&me&&!me.done&&me.hands.length);
      C.hud(G.chips([{icon:'estrela',label:'rodada',value:`${Math.max(1,V.r)}/${V.rounds}`},{icon:'moeda',label:'fichas',value:me?me.chips:0},
        {icon:'olho',value:V.rit?'Modo Ritual':'Clássico'},timed?{icon:'relogio',value:rem+' s',tone:rem<=5?'bad':rem<=10?'warn':null}:null]));
      if(V.ph!==L.fx.ph){L.fx.ph=V.ph;if(V.ph==='deal'){L.fx.n={};som('carta_embaralha','mgJump')}if(V.ph==='dealer')som('carta','round')}
      const [sig,html]=panelHtml(V);paintPanel(panel,sig,html);
    }

    let alive=null;
    const inst={
      l7:'blackjack',gid:()=>gid,
      st:()=>host?S:L.V,view:()=>L.V,local:()=>L,
      g60intro:{title:'Blackjack Ritual',sub:ritual?'Modo Ritual':'Contra o Perseus',acc:'#ffd36b'},
      cmd,
      step(){alive?.beat();aspect((w,h)=>w/h<1.05?[450,Math.round(clamp12(450*h/w,540,680))]:[800,450]);
        if(host)hostTick();else if(NOW()>=C.t0)guestTick();frame()},
      draw,
      key(code,down){
        if(!down||!L.V)return;const V=L.V;
        if(V.ph==='bet'){const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(code);if(i>=0)cmd('bet',BJ_BETS[i])}
        else if(V.ph==='ins'){if(code==='KeyI')cmd('ins',1);if(code==='KeyN')cmd('ins',0)}
        else if(V.ph==='play'){const a={KeyH:'hit',KeyS:'stand',KeyD:'double',KeyP:'split',KeyQ:'e',KeyW:'t',KeyE:'p'}[code];const me=myView();if(a&&me&&!me.done)cmd(a)}
      },
      ptr(){},
      msg(p){
        if(host){
          if(p.t!=='bj21a')return;const si=idxOf(p.from),s=S.seats[si];if(!s||s.gone||p.from===C.me)return;
          if(p.a==='key'){if(!s.key&&!s.plain){if(Box.ok()&&Box.validPub(p.k))s.key={kty:'RSA',n:p.k.n,e:p.k.e};else if(p.plain||!Box.ok())s.plain=true;touch()}return}
          if(p.r!==S.r||p.ver!==s.ver||!['bet','ins','hit','stand','double','split','e','t','p'].includes(p.a)){touch();return}
          if(!act(si,p.a,p.v))touch();pub();
        }else if(p.t==='bj21s'&&p.from===C.room.host&&p.s&&Array.isArray(p.s.seats)&&p.s.gid===gid&&p.n>L.seq){L.seq=p.n;L.V=p.s;L.at=NOW();if(p.s.ph==='over')watch(p.s)}
      },
      left(u){
        if(!host||S.ph==='over')return;const s=S.seats.find(q=>q.u===u);if(!s||s.gone)return;
        s.gone=true;s.ver++;
        if(S.ph==='bet')checkBets();
        else if(S.ph==='ins'){if(s.hands.length&&s.ins===null)s.ins=0;checkIns()}
        else if(S.ph==='play'&&s.hands.length&&!s.done){s.hands.forEach(h=>{if(h.st==='play')h.st='stand'});advance(s);checkPlay()}
        touch();pub();
      },
      reward(){
        const V=L.V,me=V&&V.seats.find(s=>s.u===C.me);if(!me||!me.stats)return null;
        const row=MG.over?.rows?.find(r=>r.u===C.me),won=!!row?.w;
        const ob=Math.min(90,Math.round((me.stats.w*2+me.stats.nat*3+Math.max(0,me.chips-BJ_START)/20+(won?8:0))*gdMul38(C.gd)));
        return{ob,xp:Math.round(ob*.6),why:[`${me.stats.w} ${me.stats.w===1?'mão vencida':'mãos vencidas'}`,me.stats.nat?`${me.stats.nat} Blackjack`:'',won?'mesa vencida':''].filter(Boolean).join(' · ')};
      },
      end(){alive?.stop()}
    };
    if(host){S.shoe=bjShoe();L.V=snap();alive=keepAlive(inst,()=>{hostTick();frame()})}
    return inst;
  }

  /* ===================================================================
     ✋ STOP! DO VÉU
     =================================================================== */
  const LETTERS='ABCDEFGHIJLMNOPQRSTUVXZ';
  const lettersFor=gd=>{const out=[['H','Q','U','X','Z'],['X','Z'],[],[]][GI(gd)];return[...LETTERS].filter(l=>!out.includes(l))};
  const CATS={
    classico:[['nome','Nome'],['lugar','Cidade ou Lugar'],['objeto','Objeto ou Artefato'],['animal','Animal ou Criatura'],['oficio','Profissão ou Vocação'],['verbo','Verbo ou Ação']],
    investigacao:[['nome','Nome do Suspeito'],['cena','Local da Cena'],['pista','Pista ou Arma'],['motivo','Motivo'],['oficio','Ofício do Suspeito'],['verbo','O que ele fez (verbo)']]
  };
  const STMODE={classico:{n:'Clássico',ico:'✋',d:'Nome, lugar, objeto, animal, profissão e verbo.'},
    investigacao:{n:'Investigação Oculta',ico:'🔎',d:'Categorias de mistério: suspeito, cena, pista, motivo, ofício e ação.'}};
  /* banco de palavras do Perseus: categoria × letra */
  const BANK=(()=>{
    const T={
      nome:'A:Ana|André|Alice|Artur|Aline|Augusto;B:Bruno|Beatriz|Bernardo|Bianca|Benedito|Bárbara;C:Carlos|Camila|Caio|Clara|Cecília|César;D:Daniel|Débora|Diego|Daniela|Davi|Dalva;E:Eduardo|Elisa|Enzo|Estela|Emanuel|Eloá;F:Felipe|Fernanda|Fábio|Flávia|Francisco|Fátima;G:Gabriel|Giovana|Gustavo|Gabriela|Guilherme|Glória;H:Henrique|Helena|Hugo|Heloísa|Heitor|Hortência;I:Igor|Isabela|Ícaro|Inês|Ivan|Irene;J:João|Júlia|José|Joana|Jorge|Jaqueline;L:Lucas|Laura|Leonardo|Larissa|Luís|Lorena;M:Maria|Marcos|Mariana|Miguel|Mateus|Márcia;N:Natália|Nicolas|Nina|Nelson|Noemi|Nathan;O:Otávio|Olívia|Osvaldo|Olga|Orlando|Ofélia;P:Pedro|Paula|Paulo|Priscila|Pietro|Patrícia;Q:Quitéria|Quirino|Quésia|Quintino;R:Rafael|Renata|Rodrigo|Rosa|Ricardo|Rebeca;S:Sofia|Samuel|Sara|Sérgio|Sílvia|Simão;T:Tiago|Tatiana|Tomás|Teresa|Túlio|Tainá;U:Ulisses|Úrsula|Ubiratan|Umberto|Uriel;V:Vitor|Vanessa|Vinícius|Valéria|Vicente|Vera;X:Xavier|Ximena|Xênia|Xisto;Z:Zeca|Zélia|Zuleica|Zacarias|Zilda',
      lugar:'A:Aracaju|Amazônia|Argentina|Anápolis|Atenas|Angola;B:Brasília|Belém|Bahia|Berlim|Bauru|Bolívia;C:Curitiba|Campinas|Chile|Cuiabá|Cairo|Caxias;D:Diadema|Dinamarca|Dourados|Dublin|Divinópolis;E:Espanha|Egito|Equador|Erechim|Estocolmo|Escola;F:Fortaleza|Florianópolis|França|Feira de Santana|Fazenda|Finlândia;G:Goiânia|Grécia|Gramado|Guarulhos|Genebra|Gana;H:Holanda|Havana|Honduras|Hortolândia|Haiti|Hospital;I:Itália|Ilhéus|Itu|Índia|Imperatriz|Irlanda;J:Japão|Joinville|Jundiaí|Jamaica|Juazeiro|Jerusalém;L:Londrina|Lisboa|Londres|Lima|Lagoa|Líbano;M:Manaus|Maceió|Madri|México|Maringá|Marrocos;N:Natal|Niterói|Noruega|Nairóbi|Nepal|Nova Iguaçu;O:Olinda|Osasco|Oslo|Ouro Preto|Oceania|Omã;P:Porto Alegre|Palmas|Paris|Peru|Petrópolis|Portugal;Q:Quito|Quixadá|Quebec|Queimados|Quênia|Quintal;R:Recife|Rio de Janeiro|Roma|Roraima|Rússia|Ribeirão Preto;S:Salvador|Santos|Sorocaba|Suécia|São Paulo|Santiago;T:Teresina|Tóquio|Turquia|Taubaté|Tailândia|Toledo;U:Uberaba|Uberlândia|Uruguai|Ucrânia|Ubatuba|Uganda;V:Vitória|Viena|Veneza|Volta Redonda|Vietnã|Varginha;X:Xangai|Xapuri|Xanxerê|Xerém|Xingu;Z:Zurique|Zagreb|Zâmbia|Zimbábue|Zoológico',
      objeto:'A:Anel|Agulha|Ampulheta|Amuleto|Armário|Abajur;B:Balde|Bússola|Baú|Bengala|Bandeja|Binóculo;C:Cadeira|Cálice|Caneta|Chave|Castiçal|Colher;D:Dado|Diário|Disco|Dedal|Diamante|Dardo;E:Espelho|Escada|Estojo|Escudo|Envelope|Esponja;F:Faca|Funil|Frasco|Fivela|Fósforo|Fita;G:Garfo|Gaveta|Gaiola|Garrafa|Grampo|Guarda-chuva;H:Harpa|Haste|Hélice|Holofote|Hidrante;I:Ímã|Ioiô|Incensário|Isqueiro|Impressora|Isopor;J:Jarro|Jarra|Joia|Janela|Jangada|Jogo;L:Lanterna|Lápis|Livro|Lupa|Luva|Lamparina;M:Martelo|Mapa|Mochila|Máscara|Medalha|Mesa;N:Navalha|Novelo|Ninho|Notebook|Nota;O:Óculos|Ocarina|Oratório|Orbe|Óleo;P:Pente|Panela|Pergaminho|Pingente|Prato|Pá;Q:Quadro|Queimador|Quepe|Quimono|Quadrante;R:Relógio|Rádio|Rede|Régua|Rosário|Rolha;S:Sino|Sapato|Selo|Serrote|Saco|Sofá;T:Tesoura|Tambor|Taça|Telescópio|Tapete|Tinteiro;U:Urna|Ukulele|Unguento|Uniforme|Utensílio;V:Vela|Vaso|Vassoura|Violino|Varinha|Ventilador;X:Xícara|Xale|Xampu|Xilofone|Xilogravura;Z:Zíper|Zarabatana|Zabumba|Zinco',
      animal:'A:Abelha|Anta|Águia|Aranha|Avestruz|Arara;B:Baleia|Boi|Borboleta|Búfalo|Besouro|Basilisco;C:Cavalo|Cobra|Coruja|Capivara|Cachorro|Centauro;D:Dromedário|Doninha|Dragão|Dourado|Dingo;E:Elefante|Ema|Esquilo|Escorpião|Enguia|Esfinge;F:Foca|Formiga|Flamingo|Falcão|Fênix|Fada;G:Gato|Girafa|Gavião|Gorila|Golfinho|Grifo;H:Hiena|Hipopótamo|Hamster|Harpia|Hidra;I:Iguana|Impala|Irara|Inseto|Íbis;J:Jacaré|Jabuti|Jaguatirica|Joaninha|Javali|Jararaca;L:Leão|Lobo|Lagarto|Lontra|Lebre|Lobisomem;M:Macaco|Morcego|Mula|Minhoca|Mariposa|Minotauro;N:Naja|Narval|Novilho|Náiade|Ninfa;O:Onça|Ovelha|Ouriço|Orca|Ostra|Ogro;P:Pato|Pavão|Porco|Pinguim|Polvo|Pégaso;Q:Quati|Queixada|Quero-quero|Quimera|Quelônio;R:Raposa|Rato|Rinoceronte|Rã|Rouxinol|Rena;S:Sapo|Sagui|Salamandra|Serpente|Suçuarana|Sereia;T:Tatu|Tigre|Tubarão|Tucano|Tartaruga|Troll;U:Urso|Urubu|Unicórnio|Uirapuru|Urutu;V:Vaca|Veado|Víbora|Vespa|Vagalume|Vampiro;X:Xaréu|Ximango|Xexéu|Xarroco;Z:Zebra|Zangão|Zebu|Zumbi|Zorrilho',
      oficio:'A:Advogado|Ator|Arquiteto|Açougueiro|Astrônomo|Alquimista;B:Bombeiro|Biólogo|Barbeiro|Bailarino|Bibliotecário|Bancário;C:Carpinteiro|Cozinheiro|Carteiro|Coveiro|Cientista|Costureira;D:Dentista|Detetive|Delegado|Designer|Diplomata|Doceiro;E:Engenheiro|Enfermeiro|Eletricista|Escritor|Escultor|Exorcista;F:Fotógrafo|Farmacêutico|Ferreiro|Fisioterapeuta|Florista|Físico;G:Garçom|Geólogo|Gari|Guarda|Gerente|Geógrafo;H:Historiador|Hipnólogo|Herborista|Hoteleiro|Humorista;I:Ilustrador|Investigador|Instrutor|Intérprete|Inspetor;J:Jornalista|Juiz|Jardineiro|Joalheiro|Jóquei;L:Lenhador|Locutor|Lixeiro|Leiloeiro|Livreiro|Lavrador;M:Médico|Motorista|Músico|Marceneiro|Mecânico|Mágico;N:Nutricionista|Neurologista|Navegador|Notário|Naturalista;O:Oculista|Operário|Ourives|Ortopedista|Oceanógrafo;P:Padeiro|Professor|Pintor|Piloto|Pescador|Policial;Q:Químico|Quitandeiro|Queijeiro|Quiropraxista;R:Repórter|Radialista|Relojoeiro|Roteirista|Recepcionista|Rendeira;S:Sapateiro|Secretário|Soldado|Sacerdote|Serralheiro|Salva-vidas;T:Taxista|Tradutor|Tecelão|Treinador|Tatuador|Teólogo;U:Urbanista|Urologista|Usineiro|Ufólogo;V:Veterinário|Vendedor|Vigia|Vidraceiro|Violinista|Verdureiro;X:Xerife|Xilógrafo|Xamã|Xilogravador;Z:Zelador|Zoólogo|Zootecnista|Zagueiro',
      verbo:'A:Andar|Amar|Abrir|Acender|Assobiar|Atacar;B:Beber|Brincar|Buscar|Bater|Bordar|Bisbilhotar;C:Correr|Cantar|Comer|Cavar|Costurar|Caçar;D:Dançar|Dormir|Desenhar|Decifrar|Dizer|Disfarçar;E:Escrever|Escutar|Esconder|Estudar|Entrar|Espiar;F:Falar|Fugir|Ferver|Fechar|Furtar|Fingir;G:Gritar|Girar|Guardar|Gostar|Ganhar|Grudar;H:Habitar|Herdar|Hipnotizar|Honrar|Hesitar;I:Imaginar|Invadir|Investigar|Imitar|Invocar|Ignorar;J:Jogar|Jurar|Juntar|Julgar|Jantar;L:Ler|Lavar|Lutar|Levantar|Limpar|Ligar;M:Mentir|Morder|Medir|Mergulhar|Matar|Mudar;N:Nadar|Navegar|Narrar|Negar|Nascer;O:Olhar|Ouvir|Obedecer|Ocultar|Oferecer|Orar;P:Pular|Pintar|Pensar|Pedir|Procurar|Perseguir;Q:Querer|Quebrar|Queimar|Questionar|Quitar;R:Rir|Rezar|Roubar|Rasgar|Remar|Revelar;S:Saltar|Sorrir|Subir|Sumir|Sonhar|Seguir;T:Tocar|Trancar|Tremer|Trair|Trabalhar|Tecer;U:Usar|Unir|Uivar|Ultrapassar|Untar;V:Voar|Ver|Vender|Viajar|Vigiar|Varrer;X:Xingar|Xeretar|Xerocar|Xaropear;Z:Zombar|Zelar|Zarpar|Zunir|Zangar',
      cena:'A:Adega|Alameda|Açougue|Armazém|Ateliê|Auditório;B:Biblioteca|Beco|Banheiro|Bosque|Boate|Balsa;C:Cemitério|Capela|Cozinha|Celeiro|Corredor|Caverna;D:Depósito|Delegacia|Dormitório|Despensa|Deque;E:Escritório|Estação|Estufa|Estábulo|Elevador|Escadaria;F:Floresta|Farol|Fábrica|Feira|Fundação|Fosso;G:Galpão|Garagem|Gruta|Galeria|Ginásio;H:Hospital|Hotel|Hangar|Horta|Hospício;I:Igreja|Ilha|Internato|Instituto|Iate;J:Jardim|Joalheria|Jazigo|Jangada;L:Laboratório|Lavanderia|Lago|Livraria|Loja;M:Mansão|Museu|Mosteiro|Mercado|Mina|Mirante;N:Necrotério|Navio|Nascente|Nave;O:Oficina|Observatório|Orfanato|Ópera|Oratório;P:Porão|Praça|Ponte|Pântano|Padaria|Pensão;Q:Quarto|Quintal|Quartel|Quiosque|Quadra;R:Rodoviária|Restaurante|Ruínas|Represa|Reitoria|Rua;S:Sótão|Santuário|Sala|Sacristia|Salão|Subsolo;T:Teatro|Torre|Túnel|Templo|Taverna|Trilha;U:Universidade|Usina|Urnário;V:Vagão|Vestiário|Viela|Varanda|Velório|Vila;X:Xadrez|Xangrilá|Xilindró;Z:Zoológico|Zona rural|Zênite',
      pista:'A:Adaga|Arsênico|Alfinete|Anotação|Assinatura|Arame;B:Bilhete|Botão|Bisturi|Bengala|Batom|Bala;C:Carta|Corda|Cinzas|Chave|Cabelo|Candelabro;D:Diário|Digital|Documento|Dardo|Dente;E:Envelope|Estilete|Espinho|Esporos|Escritura;F:Faca|Foto|Fivela|Fio|Frasco|Fuligem;G:Gravata|Garrafa|Gota de sangue|Gancho|Grampo;H:Haste|Hematoma|Hálito|Herbário;I:Impressão|Isqueiro|Incenso|Ingresso|Inscrição;J:Joia|Jornal|Jaleco|Jarro;L:Lenço|Lâmina|Luva|Lupa|Lanterna|Lacre;M:Mancha|Machado|Mapa|Martelo|Medalhão|Máscara;N:Navalha|Nó|Nota fiscal|Névoa;O:Óculos|Ossada|Ópio|Oferenda;P:Pegada|Punhal|Pena|Pólvora|Pergaminho|Pingente;Q:Querosene|Queimadura|Quadro rasgado|Quartzo;R:Recibo|Revólver|Relógio|Rastro|Retrato|Rosário;S:Selo|Sangue|Sapato|Símbolo|Seringa|Sino;T:Testamento|Tinta|Tesoura|Telegrama|Taco|Talismã;U:Unha|Unguento|Urtiga|Urna;V:Veneno|Vela|Vidro quebrado|Violino|Vulto;X:Xale|Xícara|Xarope|Xerox;Z:Zíper|Zarabatana|Zinco',
      motivo:'A:Ambição|Amor|Avareza|Aposta|Acidente|Ameaça;B:Briga|Boato|Barganha|Bruxaria|Bebida;C:Ciúme|Cobiça|Chantagem|Culpa|Cobrança|Crença;D:Dívida|Despeito|Dinheiro|Desespero|Disputa;E:Egoísmo|Engano|Extorsão|Escândalo|Emprego;F:Fortuna|Fanatismo|Fraude|Fome|Fama;G:Ganância|Guerra|Golpe|Ganho;H:Herança|Honra|Hipnose|Humilhação|Hostilidade;I:Inveja|Ira|Interesse|Ilusão|Impulso;J:Jogo|Juramento|Joias|Justiça;L:Loucura|Lucro|Legado|Luxúria|Lealdade;M:Medo|Mentira|Mágoa|Maldição|Missão;N:Necessidade|Negócios|Nostalgia|Ninharia;O:Ódio|Orgulho|Obsessão|Ouro|Ofensa;P:Paixão|Poder|Pânico|Promessa|Pacto;Q:Querela|Quantia|Quebra de acordo|Queixa;R:Rancor|Raiva|Rivalidade|Resgate|Revolta;S:Segredo|Suborno|Seguro|Soberba|Sobrevivência;T:Traição|Terras|Trauma|Tesouro|Testamento;U:Usura|Urgência|Ultraje|União;V:Vingança|Vaidade|Vício|Vergonha;X:Xingamento|Xenofobia|Xeque;Z:Zelo|Zanga|Zombaria'
    };
    const out={};
    for(const k in T){out[k]={};T[k].split(';').forEach(g=>{const i=g.indexOf(':');out[k][g.slice(0,i)]=g.slice(i+1).split('|')})}
    return out;
  })();
  const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const wkey=s=>norm(s).replace(/ /g,'');
  const cleanAns=s=>String(s??'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s{2,}/g,' ').trim().slice(0,30);
  /* '' = passa na conferência automática */
  function stCheck(a,letter){const k=wkey(a);if(!k)return'vazia';if(k[0]!==String(letter).toLowerCase())return'letra';if(k.length<2)return'curta';return''}
  const BANKSET={};
  const ALSO={cena:['lugar'],lugar:['cena'],pista:['objeto'],objeto:['pista']};
  function inBank(cat,letter,a){
    const k=wkey(a);
    return[cat,...(ALSO[cat]||[])].some(c=>{const id=c+letter;const set=BANKSET[id]||(BANKSET[id]=new Set((BANK[c]?.[letter]||[]).map(wkey)));return set.has(k)});
  }
  /* juízo do Perseus para quem joga contra ele: dicionário, ou ao menos cara de palavra */
  function plausible(cat,letter,a){
    if(inBank(cat,letter,a))return true;
    const n=norm(a),k=wkey(a);
    if(!/^[a-z ]+$/.test(n)||k.length<3||!/[aeiouy]/.test(k)||/(.)\1\1/.test(k)||/[bcdfghjkmnpqtvwxz]{4}/.test(k))return false;
    return cat!=='verbo'||/(ar|er|ir|or)(se)?$/.test(n.split(' ')[0])||/(ar|er|ir|or)(se)?$/.test(k);
  }
  /* pontos da rodada: 10 única, 5 repetida, 0 inválida ou vazia.
     votação: com 2 votantes ou mais, anula quem tiver MAIS DA METADE contra;
     com 1 votante só (mesa de 2), o voto dele não anula palavra do dicionário. */
  function stScore({answers,letter,cats,players,judge}){
    const res={};
    players.forEach(p=>{res[p.u]=cats.map(([cat],i)=>{
      const a=answers[p.u]?.[i]||'',w=stCheck(a,letter);
      if(w)return{a,pts:0,why:w};
      if(judge==='ai')return p.ai||plausible(cat,letter,a)?{a,pts:10,why:''}:{a,pts:0,why:'perseus'};
      const voters=players.filter(q=>q.u!==p.u&&!q.gone&&!q.ai),against=voters.filter(q=>(q.no||[]).includes(p.u+'|'+i)).length;
      const veto=voters.length===1?against===1&&!inBank(cat,letter,a):voters.length>1&&against*2>voters.length;
      return veto?{a,pts:0,why:'voto'}:{a,pts:10,why:''};
    })});
    cats.forEach((c,i)=>{const n={};players.forEach(p=>{const q=res[p.u][i];if(q.pts){const k=wkey(q.a);n[k]=(n[k]||0)+1}});
      players.forEach(p=>{const q=res[p.u][i];if(q.pts&&n[wkey(q.a)]>1){q.pts=5;q.why='repetida'}else if(q.pts)q.why='única'})});
    return res;
  }
  /* respostas do Perseus: mais vazios e erros no fácil; palavras mais raras no difícil */
  function botAnswers(cats,letter,di,rnd=Math.random){
    const blank=[.34,.2,.09,.03][di],err=[.1,.06,.03,0][di];
    return cats.map(([cat])=>{
      const x=rnd();if(x<blank)return'';
      if(x<blank+err){const other=[...LETTERS].filter(l=>l!==letter),l=other[Math.floor(rnd()*other.length)];return BANK[cat][l][0]}
      const list=BANK[cat][letter],n=list.length,k=di===0?Math.floor(rnd()*rnd()*n):di>=2?n-1-Math.floor(rnd()*rnd()*n):Math.floor(rnd()*n);
      return list[Math.max(0,Math.min(n-1,k))];
    });
  }
  const WHY={vazia:'vazia',letra:'letra errada',curta:'curta demais',perseus:'o Perseus não aceitou',voto:'anulada pela mesa','única':'única',repetida:'repetida'};
  const BOTS=[['Perseus',-1],['Perseus Escriba',2],['Perseus Sombrio',1]];

  function stop(C){
    const MS=window.T3?.mesasArte?.cria('stop')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const G=window.GFX60,o=C.room.opt||{},mode=STMODE[o.m]?o.m:'classico',cats=CATS[mode],ROUNDS=[2,3,5].includes(+o.r)?+o.r:3;
    const mesa=!!C.net,host=!!C.host,gid=C.t0,di=GI(C.gd),bdi=GI(C.diff),NB=mesa?0:[1,2,3].includes(+o.b)?+o.b:2;
    const TIME=[120,90,75,60][di]*1000;
    const S={ph:'wait',r:0,dl:0,letter:'',used:[],players:[],ans:{},res:null,stop:null,dirty:true,sent:0,seq:0,key:null,plain:false,priv:null,hist:[],bots:{},busy:{}};
    const L={V:null,at:0,seq:0,round:0,mine:cats.map(()=>''),no:new Set(),sub:null,stopReq:null,readyReq:null,voteAt:0,doneVote:false,seen:{},spin:{r:0,t:0},cue:'',overDone:false,inputs:[]};
    if(host){
      S.players=C.players.map(p=>({u:p.u,n:p.n,c:p.c,ai:false,total:0,gone:false,got:false,ready:false,no:[]}));
      for(let i=0;i<NB;i++)S.players.push({u:'~ai'+(i+1),n:BOTS[i][0],c:BOTS[i][1],ai:true,total:0,gone:false,got:false,ready:false,no:[]});
      if(mesa){if(Box.ok())Box.pair().then(k=>{S.key=k.pub;S.priv=k.priv;S.dirty=true}).catch(()=>{S.plain=true});else S.plain=true}
    }
    const panel=mount('l7-stp','Folha do Stop');
    G.skin({acc:'#9be0ff'});
    const touch=()=>{S.dirty=true};
    const humans=()=>S.players.filter(p=>!p.ai&&!p.gone);

    /* ---------- regras (só o anfitrião) ---------- */
    function nextRound(){
      if(S.r>=ROUNDS)return finish();
      S.r++;
      let pool=lettersFor(C.gd).filter(l=>!S.used.includes(l));if(!pool.length)pool=lettersFor(C.gd);
      S.letter=LETTERS.includes(window.__stpLetter||'-')?window.__stpLetter:pool[rndInt(pool.length)];S.used.push(S.letter);
      S.players.forEach(p=>{p.got=false;p.ready=false;p.no=[]});S.ans={};S.res=null;S.stop=null;S.bots={};S.busy={};
      S.ph='spin';S.dl=NOW()+(FAST()?120:2600);touch();
    }
    function startTyping(){
      S.ph='type';S.dl=NOW()+TIME;
      S.players.filter(p=>p.ai).forEach(p=>{const a=botAnswers(cats,S.letter,bdi);
        const full=a.every(w=>!stCheck(w,S.letter)),frac=[.92,.76,.6,.44][bdi]+(Math.random()-.5)*.14;
        S.bots[p.u]={a,at:full&&!window.__stpNoBotStop?NOW()+TIME*frac:0}});
      touch();
    }
    function callStop(p){
      if(S.ph!=='type'||S.stop||p.gone)return false;
      const early=S.dl-NOW();
      S.stop={u:p.u,n:p.n,early:early>=TIME/2};S.dl=Math.min(S.dl,NOW()+3000);touch();return true;
    }
    function closeTyping(){
      S.ph='collect';S.dl=NOW()+(mesa?5000:0);
      S.players.forEach(p=>{if(p.ai){S.ans[p.u]=S.bots[p.u].a;p.got=true}else if(p.u===C.me){S.ans[p.u]=L.mine.map(cleanAns);p.got=true}else if(p.gone)p.got=true});
      touch();checkCollect();
    }
    function checkCollect(){if(S.ph!=='collect')return;if(S.players.every(p=>p.got||p.gone))afterCollect()}
    function afterCollect(){
      if(!mesa)return score();
      S.ph='vote';S.dl=NOW()+45000;S.players.forEach(p=>p.ready=false);touch();checkReady();
    }
    function checkReady(){
      if(S.ph!=='vote'&&S.ph!=='score')return;
      const h=humans();if(!h.length||!h.every(p=>p.ready))return;
      if(S.ph==='vote')score();else nextRound();
    }
    function score(){
      S.res=stScore({answers:S.ans,letter:S.letter,cats,players:S.players,judge:mesa?'vote':'ai'});
      S.players.forEach(p=>{p.total+=S.res[p.u].reduce((a,q)=>a+q.pts,0);p.ready=false});
      S.hist.push({r:S.r,l:S.letter,pts:Object.fromEntries(S.players.map(p=>[p.u,S.res[p.u].reduce((a,q)=>a+q.pts,0)]))});
      S.ph='score';S.dl=NOW()+(mesa?20000:45000);touch();
    }
    function finish(){
      if(S.ph==='over')return;S.ph='over';
      const top=Math.max(...S.players.filter(p=>!p.gone).map(p=>p.total),0);
      const rows=S.players.map(p=>({u:p.u,n:p.n,c:p.c,s:p.total,w:!p.gone&&top>0&&p.total===top})).sort((a,b)=>b.s-a.s);
      const order=rows.map(r=>S.players.find(p=>p.u===r.u));
      const html=S.hist.length?`<table class="r38-t"><caption>${STMODE[mode].n}: pontos por rodada</caption><thead><tr><th scope="col">Jogador</th>${S.hist.map(h=>`<th scope="col">${h.l}</th>`).join('')}</tr></thead><tbody>${order.map(p=>`<tr><th scope="row">${esc(p.n)}</th>${S.hist.map(h=>`<td>${h.pts[p.u]??0}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'';
      pub(true);L.V=snap();watch(L.V);
      const w=rows.filter(r=>r.w);
      C.finish({title:!w.length?'Ninguém pontuou desta vez':w.length>1?`Empate com ${top} pontos`:w[0].u===C.me?'Você venceu o Stop! do Véu':`Vitória de ${w[0].n}`,rows,unit:'pts',html});
    }
    /* comando de um jogador (o do próprio anfitrião entra direto) */
    function apply(p,m){
      if(!p||p.gone||m.r!==S.r)return;
      if(m.k==='sub'||m.k==='stop'){
        if(S.ph!=='type'&&!(m.k==='sub'&&S.ph==='collect'))return;
        if(p.got&&m.k==='sub')return;
        const tag=m.k+p.u+m.r;if(S.busy[tag])return;S.busy[tag]=1;
        const use=data=>{
          delete S.busy[tag];
          if(S.r!==m.r||!data||!Array.isArray(data.a))return;
          const a=cats.map((c,i)=>cleanAns(data.a[i]));
          if(m.k==='stop'){if(a.every(w=>!stCheck(w,S.letter))&&callStop(p))pub()}
          else if((S.ph==='type'||S.ph==='collect')&&!p.got){S.ans[p.u]=a;p.got=true;touch();checkCollect();pub()}
        };
        if(m.box&&S.priv)Box.open(S.priv,m.box).then(use).catch(()=>{delete S.busy[tag]});else use(m.plain);
        return;
      }
      if(m.k==='vote'){
        if(S.ph!=='vote'||p.ready)return;
        const ok=new Set();S.players.forEach(q=>{if(q.u!==p.u)cats.forEach((c,i)=>ok.add(q.u+'|'+i))});
        p.no=(Array.isArray(m.no)?m.no:[]).slice(0,36).filter(k=>ok.has(k));if(m.done)p.ready=true;touch();checkReady();return;
      }
      if(m.k==='ready'&&m.ph===S.ph&&(S.ph==='vote'||S.ph==='score')){p.ready=true;touch();checkReady()}
    }
    function hostTick(){
      if(NOW()<C.t0||S.ph==='over')return;const now=NOW();
      if(S.ph==='wait'){if(!mesa||S.key||S.plain)nextRound()}
      else if(S.ph==='spin'&&now>=S.dl)startTyping();
      else if(S.ph==='type'){
        if(!S.stop)for(const p of S.players)if(p.ai&&S.bots[p.u].at&&now>=S.bots[p.u].at){callStop(p);break}
        if(now>=S.dl)closeTyping();
      }else if(S.ph==='collect'&&now>=S.dl)afterCollect();
      else if(S.ph==='vote'&&now>=S.dl)score();
      else if(S.ph==='score'&&now>=S.dl)nextRound();
      pub();
    }
    /* retrato público: as respostas só aparecem depois que a digitação acabou para todos */
    function snap(){
      const open=S.ph==='vote'||S.ph==='score'||S.ph==='over';
      return{gid,ph:S.ph,r:S.r,rounds:ROUNDS,mode,left:Math.max(0,S.dl-NOW()),time:TIME,
        letter:S.ph==='spin'||S.ph==='wait'?'':S.letter,stop:S.stop,key:S.key,plain:S.plain,
        players:S.players.map(p=>({u:p.u,n:p.n,c:p.c,ai:p.ai,total:p.total,gone:p.gone,got:p.got,ready:p.ready,no:open?p.no.slice():[]})),
        ans:open?S.ans:null,res:S.ph==='score'||S.ph==='over'?S.res:null};
    }
    function pub(force){
      if(!mesa||!host)return;const now=NOW();
      if(!force&&!(S.dirty&&now-S.sent>90)&&now-S.sent<1100)return;
      S.dirty=false;S.sent=now;C.send('stps',{s:snap(),n:++S.seq,seed:C.seed,t0:gid});
    }

    /* ---------- este aparelho ---------- */
    const meV=()=>L.V&&L.V.players.find(p=>p.u===C.me);
    const remaining=()=>L.V?Math.max(0,L.V.left-(host?0:NOW()-L.at)):0;
    const typingOpen=()=>!!L.V&&L.V.ph==='type'&&remaining()>0&&!MG.over;
    const complete=()=>!!L.V&&L.V.letter&&L.mine.every(w=>!stCheck(w,L.V.letter));
    /* monta a mensagem com as respostas: cifrada para o anfitrião */
    function packAnswers(k){
      const V=L.V,req={k,r:V.r,msg:null,at:0,n:0},a=L.mine.map(cleanAns);
      if(V.key&&Box.ok())Box.seal(V.key,{a}).then(box=>{req.msg={k,r:req.r,box}}).catch(e=>console.warn('[stop] cifra',e));
      else if(V.plain||!Box.ok())req.msg={k,r:req.r,plain:{a}};
      else return null;
      return req;
    }
    function pressStop(){
      if(!typingOpen()||L.V.stop)return;
      if(!complete()){som('ui_erro','error');L.cue='Para gritar STOP!, preencha as 6 categorias com a letra da rodada.';return}
      if(host){if(callStop(S.players.find(p=>p.u===C.me)))pub();return}
      if(L.stopReq&&L.stopReq.r===L.V.r)return;
      L.stopReq=packAnswers('stop');
    }
    function resend(req,every,max=8){
      const now=NOW();
      if(req&&req.msg&&req.n<max&&now-req.at>every){req.at=now;req.n++;C.send('stpa',req.msg)}
    }
    function guestTick(){
      const V=L.V,me=meV();if(!V||!me)return;
      if(L.stopReq){if(V.ph!=='type'||V.stop||L.stopReq.r!==V.r||(L.stopReq.n>=8&&NOW()-L.stopReq.at>900))L.stopReq=null;else resend(L.stopReq,900)}
      /* fim da digitação: manda a folha até o anfitrião confirmar */
      const closed=V.ph==='collect'||(V.ph==='type'&&remaining()<=0);
      if(closed&&!me.got&&L.round===V.r){if(!L.sub||L.sub.r!==V.r)L.sub=packAnswers('sub');resend(L.sub,900,12)}
      if(V.ph==='vote'&&L.round===V.r&&!me.ready){
        const same=me.no.length===L.no.size&&me.no.every(k=>L.no.has(k));
        if((L.doneVote||!same)&&NOW()-L.voteAt>900){L.voteAt=NOW();C.send('stpa',{k:'vote',r:V.r,no:[...L.no],done:L.doneVote})}
      }
      if(L.readyReq){if(V.r!==L.readyReq.msg.r||V.ph!==L.readyReq.msg.ph||me.ready)L.readyReq=null;else resend(L.readyReq,900)}
    }
    function setReady(){
      const V=L.V;if(!V||MG.over)return;
      if(V.ph==='vote'){L.doneVote=true;if(host)apply(S.players.find(p=>p.u===C.me),{k:'vote',r:V.r,no:[...L.no],done:true});else{L.voteAt=NOW();C.send('stpa',{k:'vote',r:V.r,no:[...L.no],done:true})}}
      else if(V.ph==='score'){const m={k:'ready',r:V.r,ph:'score'};if(host){if(!mesa)nextRound();else apply(S.players.find(p=>p.u===C.me),m)}else L.readyReq={msg:m,at:0,n:0}}
      if(host)pub();som('ui_confirma','confirm');
    }
    function watch(V){
      const me=V.players.find(p=>p.u===C.me);if(!me)return;
      if(V.res&&V.res[C.me]&&!L.seen[V.r]){
        L.seen[V.r]=1;const mine=V.res[C.me],got=[];
        if(mine.every(q=>q.pts>0))got.push('st_cheia');
        if(mine.every(q=>q.pts===10))got.push('st_unicas');
        if(V.stop&&V.stop.u===C.me){got.push('st_grito');if(V.stop.early)got.push('st_relampago')}
        if(got.length)progress('stp',s=>got.forEach(k=>s[k]=1));got.forEach(k=>C.achieve?.(k));
        if(mine.some(q=>q.pts))G.emit('confete',MG.W/2,MG.H/2,{amount:.5});
      }
      if(V.ph==='over'&&!L.overDone){L.overDone=true;
        const top=Math.max(...V.players.map(p=>p.total)),got=[];
        if(!me.gone&&me.total===top&&top>0)got.push('st_vence');
        if(V.mode==='investigacao'&&V.r>0&&me.total/V.r>=35)got.push('st_detetive');
        if(got.length)progress('stp',s=>got.forEach(k=>s[k]=1));got.forEach(k=>C.achieve?.(k))}
    }

    /* ---------- painel ---------- */
    function buildSheet(){
      panel.innerHTML=`<p class="l7-msg" id="l7stMsg" role="status"></p><form class="l7-form" novalidate autocomplete="off">${cats.map(([k,n],i)=>`<label class="l7-field" for="l7st${i}"><span>${n}</span><input id="l7st${i}" name="l7st${i}" data-i="${i}" type="text" maxlength="30" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="${i<5?'next':'done'}" disabled></label>`).join('')}<button type="submit" class="l7-btn primary l7-stopbtn" data-act="stop" disabled>${G.svg('raio')}<span>STOP!</span></button></form>`;
      L.inputs=[...panel.querySelectorAll('input')];
      L.inputs.forEach((el,i)=>{
        el.value=L.mine[i];
        el.addEventListener('input',()=>{L.mine[i]=el.value;L.cue='';mark(el,i)});
        el.addEventListener('focus',()=>setTimeout(()=>{if(document.activeElement===el)el.scrollIntoView({block:'center',behavior:'auto'})},250));
        el.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();const nx=L.inputs[i+1];if(nx)nx.focus();else pressStop()});
        mark(el,i);
      });
      panel.querySelector('form').addEventListener('submit',e=>{e.preventDefault();pressStop()});
    }
    function mark(el,i){
      const w=L.V&&L.V.letter?stCheck(L.mine[i],L.V.letter):'vazia',bad=w==='letra';
      el.classList.toggle('ok',!w);el.classList.toggle('bad',bad);
      if(bad)el.setAttribute('aria-invalid','true');else el.removeAttribute('aria-invalid');
    }
    const name=p=>esc(p.n)+(p.u===C.me?' (você)':'')+(p.gone?' (saiu)':'');
    function voteHtml(V){
      const me=meV(),rows=cats.map(([k,n],i)=>`<section class="l7-cat" aria-label="${n}"><h3>${n}</h3><ul>${V.players.map(p=>{
        const a=V.ans?.[p.u]?.[i]||'',w=stCheck(a,V.letter),id=p.u+'|'+i,no=L.no.has(id);
        const side=w?`<em class="l7-tag">não conta: ${WHY[w]}</em>`:p.u===C.me?'<em class="l7-tag">sua resposta</em>':`<button type="button" class="l7-btn l7-vote${no?' no':''}" data-act="v:${esc(id)}" aria-pressed="${no}" aria-label="Anular a resposta de ${esc(p.n)} em ${n}" ${me&&me.ready||L.doneVote?'disabled':''}>${no?'✗ Não vale':'✓ Vale'}</button>`;
        return`<li><span class="l7-who">${name(p)}</span><b>${a?esc(a):'—'}</b>${side}</li>`}).join('')}</ul></section>`).join('');
      const n=V.players.filter(p=>!p.gone).length,voters=n-1;
      return`<p class="l7-msg" role="status">Votação da letra ${esc(V.letter)}: marque o que não vale. Ninguém vota na própria resposta.</p><p class="l7-note">${voters<=1?'Mesa de 2: o voto do adversário só anula palavra que não está no dicionário do Perseus.':'Uma resposta cai quando mais da metade dos outros jogadores vota contra.'}</p><div class="l7-cats">${rows}</div><div class="l7-foot"><span class="l7-count"></span><button type="button" class="l7-btn primary" data-act="ready" ${me&&me.ready||L.doneVote?'disabled':''}>${L.doneVote?'Voto enviado':'Enviar meu voto'}</button></div>`;
    }
    function scoreHtml(V){
      const me=meV(),round=p=>(V.res?.[p.u]||[]).reduce((a,q)=>a+q.pts,0);
      const cards=V.players.slice().sort((a,b)=>b.total-a.total).map(p=>`<section class="l7-cat"><h3><span>${name(p)}</span><span>+${round(p)} · ${p.total} pts</span></h3><ul>${(V.res?.[p.u]||[]).map((q,i)=>`<li class="${q.pts?'':'zero'}"><span class="l7-who">${cats[i][1]}</span><b>${q.a?esc(q.a):'—'}</b><em class="l7-tag">${q.pts} · ${WHY[q.why]||''}</em></li>`).join('')}</ul></section>`).join('');
      const last=V.r>=V.rounds,mine=V.stop?(V.stop.u===C.me?'Você gritou STOP!':`${V.stop.n} gritou STOP!`):'O tempo acabou.';
      return`<p class="l7-msg" role="status">Letra ${esc(V.letter)}. ${esc(mine)} Você fez ${me?round(me):0} pontos.</p><div class="l7-cats">${cards}</div><div class="l7-foot"><span class="l7-count"></span><button type="button" class="l7-btn primary" data-act="ready" ${me&&me.ready||L.readyReq?'disabled':''}>${last?'Ver o resultado':'Próxima rodada'}</button></div>`;
    }
    panel?.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b||b.disabled||b.type==='submit')return;const a=b.dataset.act;
      if(a==='ready'){setReady();return}
      if(a.startsWith('v:')){const id=a.slice(2);if(L.no.has(id))L.no.delete(id);else L.no.add(id);const no=L.no.has(id);b.classList.toggle('no',no);b.setAttribute('aria-pressed',String(no));b.textContent=no?'✗ Não vale':'✓ Vale';som('ui_toque','click');
        if(host){apply(S.players.find(p=>p.u===C.me),{k:'vote',r:L.V.r,no:[...L.no]});pub()}}
    });
    function paint(V){
      if(!panel)return;const me=meV();
      /* na votação e no placar a lista é longa: o sorteio encolhe */
      const lista=V.ph==='vote'||V.ph==='score';
      if(panel.classList.contains('lista')!==lista){panel.classList.toggle('lista',lista);panel.closest('.mg-game')?.classList.toggle('l7-lista',lista)}
      if(V.r!==L.round&&V.r>0){L.round=V.r;L.mine=cats.map(()=>'');L.no=new Set();L.doneVote=false;L.sub=null;L.stopReq=null;L.readyReq=null;L.cue='';panel.dataset.sig=''}
      if(V.ph==='wait'||V.ph==='spin'||V.ph==='type'||V.ph==='collect'){
        const sig='sheet'+V.r;
        if(panel.dataset.sig!==sig){panel.dataset.sig=sig;buildSheet();panel.scrollTop=0;const m=document.getElementById('mgMain');if(m)m.scrollTop=0}
        const open=typingOpen(),letter=V.letter;
        const was=panel.dataset.open==='1';
        L.inputs.forEach((el,i)=>{if(el.disabled===open)el.disabled=!open;mark(el,i)});
        panel.dataset.open=open?'1':'0';
        if(open&&!was&&!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))L.inputs[0]?.focus({preventScroll:true});
        const b=panel.querySelector('.l7-stopbtn'),dis=!open||!!V.stop||!!L.stopReq;if(b){if(b.disabled!==dis)b.disabled=dis;b.classList.toggle('ready',!dis&&complete())}
        const msg=V.ph==='wait'?'Preparando as folhas…':V.ph==='spin'?'Sorteando a letra…':V.ph==='collect'||(V.ph==='type'&&remaining()<=0)?'Tempo! Recolhendo as folhas…':
          V.stop?`${V.stop.u===C.me?'Você gritou':V.stop.n+' gritou'} STOP! A digitação acaba em ${Math.ceil(remaining()/1000)}…`:L.cue||`Letra ${letter}. Preencha as 6 categorias; completou, grite STOP!`;
        const m=panel.querySelector('#l7stMsg');if(m&&m.textContent!==msg)m.textContent=msg;
        panel.classList.toggle('warn',!!V.stop&&V.ph==='type');
      }else if(V.ph==='vote'||V.ph==='score'||V.ph==='over'){
        panel.classList.remove('warn');
        if(V.ph==='over')return;
        const sig=V.ph+V.r+(V.ph==='vote'?'|'+(me&&me.ready||L.doneVote):'|'+(me&&me.ready||!!L.readyReq))+'|'+V.players.map(p=>p.gone?1:0).join('');
        const fresh=!String(panel.dataset.sig||'').startsWith(V.ph+V.r+'|'),top=panel.scrollTop;
        if(paintPanel(panel,sig,V.ph==='vote'?voteHtml(V):scoreHtml(V))){
          panel.scrollTop=fresh?0:top;if(fresh){document.activeElement?.blur?.();const m=document.getElementById('mgMain');if(m)m.scrollTop=0}}
        const c=panel.querySelector('.l7-count');
        if(c){const h=V.players.filter(p=>!p.ai&&!p.gone),txt=`${mesa?`${h.filter(p=>p.ready).length} de ${h.length} prontos · `:''}${Math.ceil(remaining()/1000)} s`;if(c.textContent!==txt)c.textContent=txt}
      }
    }

    /* ---------- desenho: o círculo do sorteio, o relógio e a mesa ---------- */
    const scene=(W,H)=>G.bake(`l7:st:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,g=>{
      G.fillTile(g,G.tile('pergaminho',{size:96,a:'#24183a',b:'#0d0718',seed:5}),0,0,W,H);
      const v=g.createRadialGradient(H/2,H/2,10,H/2,H/2,Math.max(W,H));v.addColorStop(0,'rgba(80,60,150,.35)');v.addColorStop(1,'rgba(3,0,10,.75)');g.fillStyle=v;g.fillRect(0,0,W,H);
      MS?.cobre(g,'papeis',0,0,W,H);
      g.strokeStyle='rgba(155,224,255,.35)';g.lineWidth=1;g.strokeRect(4.5,4.5,W-9,H-9);
    });
    function draw(x){
      const W=MG.W,H=MG.H,V=L.V,red=G.reduced(),now=performance.now();
      x.drawImage(scene(W,H),0,0,W,H);
      if(!V){G.hud.text(x,'Aguardando o anfitrião…',W/2,H/2,{size:18,al:'center'});return}
      const wide=W/H>1.45,cx=wide?H*.5+6:W/2,cy=wide?H/2:Math.min(H*.36,W*.45),R=wide?H*.34:Math.min(W*.3,H*.24);
      const rem=remaining(),stopping=!!V.stop&&V.ph==='type',col=stopping?'#ff6b6b':'#9be0ff';
      G.glow(x,cx,cy,R*1.8,col,.28);
      x.save();x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.fillStyle='rgba(12,6,24,.88)';x.fill();x.lineWidth=2;x.strokeStyle='rgba(255,255,255,.18)';x.stroke();
      if(V.ph==='type'){const k=Math.max(0,Math.min(1,rem/(stopping?3000:V.time)));x.beginPath();x.arc(cx,cy,R+6,-Math.PI/2,-Math.PI/2+Math.PI*2*k);x.strokeStyle=k<.2||stopping?'#ff6b6b':'#ffd36b';x.lineWidth=5;x.lineCap='round';x.stroke()}
      x.restore();
      const spin=!red&&V.ph==='spin'?now/1000:0;
      for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5+spin*1.6,r=R*.82;G.icon(x,G.sigils[i],cx+Math.cos(a)*r,cy+Math.sin(a)*r,R*.18,G.rgba(EL12[i].c,.85))}
      let big=V.letter||'?';
      if(V.ph==='spin'){
        if(L.spin.r!==V.r)L.spin={r:V.r,t:now,i:0,last:0};
        if(!red&&now-L.spin.last>70+(now-L.spin.t)/14){L.spin.last=now;L.spin.i=(L.spin.i+1+rndInt(5))%LETTERS.length;som('cs_tique','click')}
        big=red?'?':LETTERS[L.spin.i];
      }
      if(stopping)big=String(Math.max(1,Math.ceil(rem/1000)));
      G.hud.text(x,big,cx,cy+R*.04,{size:R*1.05,al:'center',w:900,col:stopping?'#ffb0a0':'#ffffff',stroke:6});
      if(stopping)G.hud.text(x,'STOP!',cx,cy-R*.62,{size:Math.max(18,R*.3),al:'center',w:900,col:'#ffd36b',stroke:5});
      /* informações da rodada */
      const lx=wide?cx+R+24:14,rw=wide?W-lx-14:W-28,ty=wide?22:cy+R+26;
      const title=V.ph==='spin'||V.ph==='wait'?'Sorteando a letra':stopping?`${V.stop.n} gritou STOP!`:V.ph==='type'?`Letra ${V.letter} · ${Math.ceil(rem/1000)} s`:V.ph==='collect'?'Recolhendo as folhas':V.ph==='vote'?`Votação · letra ${V.letter}`:`Placar · letra ${V.letter}`;
      G.hud.text(x,title,wide?lx:W/2,ty,{size:18,al:wide?'left':'center',w:900,col,max:rw,min:11});
      G.hud.text(x,`Rodada ${Math.max(1,V.r)}/${V.rounds} · ${STMODE[V.mode]?.n||''}`,wide?lx:W/2,ty+24,{size:13,al:wide?'left':'center',col:'#e6d8ff',max:rw,min:9});
      const ps=V.players.slice(0,6),cols=ps.length>3?2:1,cw=rw/cols,top=ty+46,rh=Math.min(36,(H-top-8)/Math.ceil(ps.length/cols));
      if(rh>12)ps.forEach((p,i)=>{const X=lx+(i%cols)*cw,Y=top+Math.floor(i/cols)*rh+rh/2;
        x.beginPath();x.roundRect(X,Y-rh/2+2,cw-6,rh-4,8);x.fillStyle='rgba(10,5,20,.7)';x.fill();
        x.beginPath();x.arc(X+11,Y,5,0,7);x.fillStyle=mgCol(p.c);x.fill();
        const done=V.ph==='collect'?p.got:p.ready;
        const tag=p.gone?'saiu':V.ph==='vote'||V.ph==='collect'?(done?'pronto':'…'):`${p.total}`;
        G.hud.text(x,p.n,X+22,Y,{size:13,max:cw-86,min:9,col:p.u===C.me?'#ffd36b':'#f4ead6',stroke:0});
        G.hud.text(x,tag,X+cw-14,Y,{size:13,al:'right',w:900,min:9,col:'#ffffff',stroke:0,max:54})});
      G.vignette(x,W,H,{a:.3});
    }

    function frame(){
      if(host)L.V=snap();
      const V=L.V;if(!V)return;
      watch(V);paint(V);
      const me=meV(),rem=Math.ceil(remaining()/1000);
      C.hud(G.chips([{icon:'estrela',label:'rodada',value:`${Math.max(1,V.r)}/${V.rounds}`},V.letter?{icon:'alvo',label:'letra',value:V.letter,tone:'ok'}:null,
        {icon:'trofeu',label:'pontos',value:me?me.total:0},V.ph==='type'?{icon:'relogio',value:rem+' s',tone:V.stop||rem<=10?'bad':rem<=20?'warn':null}:null]));
      const cue=V.ph+V.r+(V.stop?'s':'');
      if(cue!==L.lastCue){L.lastCue=cue;if(V.ph==='type'&&V.stop){som('mao','round');C.fx?.shake(5,.3);C.fx?.flash('#ff5b6b',.2)}else if(V.ph==='type')som('jg_vez','activate');else if(V.ph==='score')som('jg_bom','mgCoin')}
    }
    let alive=null;
    const inst={
      l7:'stop',gid:()=>gid,
      st:()=>host?S:L.V,view:()=>L.V,local:()=>L,
      g60intro:{title:'Stop! do Véu',sub:STMODE[mode].n,acc:'#9be0ff'},
      pressStop,
      step(){alive?.beat();
        aspect((w,h)=>{const k=w/h;return k>1.45?[Math.round(clamp12(260*k,380,640)),260]:k>1?[420,Math.round(clamp12(420/k,290,420))]:[420,Math.round(clamp12(420/k,420,640))]});
        if(host)hostTick();else if(NOW()>=C.t0)guestTick();frame()},
      draw,key(){},ptr(){},
      msg(p){
        if(host){if(p.t!=='stpa'||p.from===C.me)return;const q=S.players.find(z=>z.u===p.from&&!z.ai);if(q)apply(q,p)}
        else if(p.t==='stps'&&p.from===C.room.host&&p.s&&Array.isArray(p.s.players)&&p.s.gid===gid&&p.n>L.seq){L.seq=p.n;L.V=p.s;L.at=NOW();if(p.s.ph==='over')watch(p.s)}
      },
      left(u){
        if(!host||S.ph==='over')return;const q=S.players.find(z=>z.u===u);if(!q||q.gone)return;
        q.gone=true;q.ready=false;
        if(mesa&&humans().length<2){
          if(S.ph==='vote'||S.ph==='collect'){S.players.forEach(z=>{if(!S.ans[z.u])S.ans[z.u]=cats.map(()=>'')});score()}
          else if(S.ph==='type'){L.V=snap()}
          finish();return;
        }
        touch();checkCollect();checkReady();pub();
      },
      reward(){
        const me=meV()||L.V?.players.find(p=>p.u===C.me);if(!me)return null;
        const won=!!MG.over?.rows?.find(r=>r.u===C.me)?.w,level=mesa?C.gd:C.diff;
        const ob=Math.min(90,Math.round((me.total/14+(won?8:0))*gdMul38(level)));
        return{ob,xp:Math.round(ob*.6),why:[`${me.total} pontos`,won?'partida vencida':''].filter(Boolean).join(' · ')};
      },
      end(){alive?.stop()}
    };
    if(host){L.V=snap();alive=keepAlive(inst,()=>{hostTick();frame()})}
    return inst;
  }

  /* ===================== conquistas ===================== */
  const NEW=[
    ['bj_natural','🎴','Vinte e Um do Véu','Receba um Blackjack natural no Blackjack Ritual.','bj'],
    ['bj_dobro','⚖️','Ousadia em Dobro','Vença uma mão dobrada (ou com Pacto) no Blackjack Ritual.','bj'],
    ['bj_split','✂️','Dois Destinos','Divida um par e vença as duas mãos.','bj'],
    ['bj_seguro','🛡️','Precaução Arcana','Receba o seguro contra o Blackjack do Perseus.','bj'],
    ['bj_ritual','🔮','Mão Reescrita','Vença uma mão em que você usou um ritual de Elemento.','bj'],
    ['bj_cinco','🖐️','Cinco Cartas, Um Destino','Vença uma mão com cinco cartas ou mais.','bj',1],
    ['bj_banca','💰','Quebrou a Banca','Termine uma mesa de Blackjack Ritual com 400 fichas ou mais.','bj',1],
    ['st_grito','✋','O Grito','Preencha tudo e grite STOP! no Stop! do Véu.','stp'],
    ['st_cheia','📝','Folha Completa','Pontue nas 6 categorias de uma rodada de Stop!.','stp'],
    ['st_vence','🏆','Vocabulário do Véu','Vença uma partida de Stop! do Véu.','stp'],
    ['st_detetive','🔎','Detetive do Véu','Termine uma Investigação Oculta com média de 35 pontos por rodada.','stp'],
    ['st_unicas','🧠','Mente Única','Faça 60 pontos numa rodada de Stop!: seis respostas únicas.','stp',1],
    ['st_relampago','⚡','Pena Relâmpago','Grite STOP! com metade do tempo ainda no relógio.','stp',1],
  ];
  NEW.forEach(([id,ico,n,d,group,secret])=>{
    ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30;
    PROG20[id]=id==='bj_banca'?()=>[num(pg('bj').best),BJ_START*2]:()=>[num(pg(group)[id]),1];
  });

  /* ===================== rede ===================== */
  MG_FAST.add('bj21s');MG_FAST.add('bj21a');MG_FAST.add('stps');MG_FAST.add('stpa');
  /* retrato de uma partida que este aparelho ainda não montou (perdeu o começo ou o Arcade
     estava carregando): monta agora, com a mesma semente e o mesmo instante do anfitrião */
  {const _on=mgOnMsg;mgOnMsg=function(p){
    try{
      const g=p&&WRAP_TYPES[p.t],r=MG.room;
      if(g&&r&&p.id===r.id&&r.g===g&&p.from===r.host&&r.host!==uid3()&&p.s&&p.s.ph!=='over'&&MG.open){
        const cur=MG.g;
        if(!cur||cur.l7!==g||p.t0>cur.gid()){r.st='play';mgStartLocal(r,p.seed,p.t0)}
      }
    }catch(e){console.warn('[lote 7] retrato',e)}
    return _on.apply(this,arguments)}}
  /* no fim, o resultado ocupa o palco inteiro */
  {const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{const g=document.querySelector('#mgMain .mg-game.l7');if(g){g.classList.add('l7-over');document.activeElement?.blur?.();const m=$('mgMain');if(m)m.scrollTop=0;requestAnimationFrame(()=>{if(g.isConnected)mgFit()})}}catch(e){console.warn('[lote 7] fim',e)}
    return out}}

  /* ===================== registro ===================== */
  defineArcadeGame('blackjack',{...GAMES12.blackjack,name:'Blackjack Ritual',short:'Blackjack',ico:'🎴',status:'ready',make:blackjack,modes:['solo','mesa'],max:6,rec:true,unit:'fichas',top3:true,W:800,H:450,pad:'',solo:'🎯 Clássico vs Dealer',
    desc:'O 21 do Véu numa mesa de veludo arcano, com o Perseus de dealer. Pedir, parar, dobrar, dividir, seguro e o Modo Ritual com cartas de Elemento.',
    rule:'Todos jogam ao mesmo tempo contra o Perseus. Blackjack paga 3:2, seguro 2:1 e a casa para em qualquer 17. As fichas são de brinquedo e começam em 200. Vence quem terminar com mais fichas.',
    keys:'1 a 4 apostam · H pede · S para · D dobra · P divide · I/N seguro · Q, W, E rituais',touch:'Use os botões embaixo da mesa',
    setup:{
      def:()=>({m:'classico',r:'5'}),
      fields:()=>[{k:'m',l:'Modo',opts:Object.entries(BJMODE).map(([v,m])=>({v,n:m.n,ico:m.ico,d:m.d}))},
        {k:'r',l:'Rodadas',opts:[['5','Curta'],['8','Média'],['12','Longa']].map(([v,n])=>({v,n:`${v} rodadas`,d:n}))}],
      fix:o=>{if(!BJMODE[o.m])o.m='classico';if(!['5','8','12'].includes(String(o.r)))o.r='5';o.r=String(o.r)},
      intro:o=>o._m==='mesa'?'Mesa multiplayer: todos contra o dealer, com tempo limite por decisão.':'Clássico contra o dealer Perseus.',
      sum:o=>`${BJ_START} fichas de Óbolos de brinquedo (não saem do seu saldo) · apostas de ${BJ_BETS.join(', ')} · a casa para no 17 (inclusive 17 com Ás) · divisão de par uma vez por rodada.`
    }});
  defineArcadeGame('stop',{...GAMES12.stop,name:'Stop! do Véu',short:'Stop!',ico:'✋',status:'ready',make:stop,modes:['ai','mesa'],max:6,rec:true,unit:'pts',top3:true,W:480,H:260,pad:'',
    desc:'Adedonha do Véu: sorteie a letra, preencha seis categorias contra o relógio e grite STOP!. Com o modo Investigação Oculta.',
    rule:'Resposta única vale 10, repetida 5, inválida ou vazia 0. Quem completa a folha pode gritar STOP!: todos têm 3 segundos. Na mesa, os jogadores votam nas respostas uns dos outros.',
    keys:'Digite · Enter passa para o próximo campo (no último, STOP!)',touch:'Toque no campo e digite',
    setup:{
      def:()=>({m:'classico',r:'3',b:'2'}),
      fields:o=>[{k:'m',l:'Categorias',opts:Object.entries(STMODE).map(([v,m])=>({v,n:m.n,ico:m.ico,d:m.d}))},
        {k:'r',l:'Rodadas',opts:['2','3','5'].map(v=>({v,n:`${v} rodadas`}))},
        ...(o._m==='ai'?[{k:'b',l:'Rivais',opts:['1','2','3'].map(v=>({v,n:v==='1'?'1 Perseus':`${v} Perseus`}))}]:[])],
      fix:o=>{if(!STMODE[o.m])o.m='classico';if(!['2','3','5'].includes(String(o.r)))o.r='3';if(!['1','2','3'].includes(String(o.b)))o.b='2';o.r=String(o.r);o.b=String(o.b)},
      intro:o=>o._m==='mesa'?'Cada um digita na própria tela; depois a mesa vota.':'O Perseus preenche a folha dele e confere a sua.',
      sum:()=>'A dificuldade do jogo muda o tempo (120, 90, 75 ou 60 s) e as letras difíceis. K, W e Y nunca saem.'
    }});

  T3.lote7={
    bj:{val:bjVal,nat:bjNat,pay:bjPay,pip,shoe:bjShoe,name:cardName,BETS:BJ_BETS,START:BJ_START},
    stp:{BANK,CATS,LETTERS,lettersFor,norm,check:stCheck,inBank,plausible,score:stScore,botAnswers},
    box:Box,ach:NEW.map(a=>a[0])
  };
  console.info('[Tulpa] Arcade lote 7 carregado (Blackjack Ritual e Stop! do Véu)');
})();
