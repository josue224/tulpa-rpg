/* ===================================================================
   TULPA · ARCADE · 🔫 ROLETA DO CARTUCHO (id: buckshot)
   Sob demanda (js/60d). IIFE, sem globais. Duelo de mesa contra o
   Dealer Perseus (3 fases) ou PvP 1v1. O anfitrião guarda a câmara
   (só ele sabe a ordem dos cartuchos) e é o único que chama C.finish.
   A Lupa da Verdade manda a resposta cifrada só para quem a usou
   (caixa RSA/AES local, igual à do Blackjack). Sem aposta de Óbolos
   reais: o jogo só disputa VT e Lucidez do duelo.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcBuckshot)return;window.__arcBuckshot=true;
  const TAU=Math.PI*2;
  const IT={
    lupa:{n:'Lupa da Verdade',g:'🔍',c:'#e8b83c',d:'Revela o cartucho atual. Só você vê.'},
    algema:{n:'Selo de Inexistência',g:'⛓',c:'#8a6ad0',d:'O rival perde o próximo turno.'},
    serra:{n:'Serra de Fé',g:'🪚',c:'#5aa7e8',d:'O próximo tiro real causa 2 de dano.'},
    ejetor:{n:'Ejetor',g:'🧪',c:'#cfd3dc',d:'Descarta o cartucho atual, mostrando qual era.'},
    tonico:{n:'Tônico da Natureza',g:'🌿',c:'#3fae5a',d:'Recupera 1 VT.'},
    espelho:{n:'Espelho de Ilusão',g:'🪞',c:'#d060e6',d:'Troca o cartucho atual: Real vira Festim e vice-versa.'}};
  const IK=Object.keys(IT),MAXIT=6;
  /* itens que só aparecem na Sobrevivência Infinita */
  IT.colete={n:'Colete de Fé',g:'🦺',c:'#7fd0ff',d:'Absorve o dano do próximo tiro real que acertar você.'};
  IT.cafe={n:'Café do Perseus',g:'☕',c:'#d9a066',d:'Recupera 2 de Lucidez.'};
  const IKX=Object.keys(IT);
  const HP=[2,4,5],ITN=[0,2,3];
  const NEW=[['bk_dealer','🔫','Mestre da Roleta','Derrote o Dealer Perseus nas 3 fases da Roleta do Cartucho.'],
    ['bk_lupa','🔍','Olho da Verdade','Use 3 Lupas da Verdade numa partida da Roleta do Cartucho.'],
    ['bk_nervos','🌿','Por Um Fio de Natureza','Vença uma fase da Roleta com apenas 1 VT.'],
    ['bk_infinito','♾️','Dez Fôlegos','Vença 10 rodadas seguidas na Sobrevivência Infinita da Roleta.',1],
    ['bk_espelho','🪞','Reflexo Perfeito','Use o Espelho de Ilusão para transformar um cartucho Real em Festim e sobreviva.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const REAL='#e0453a',FEST='#4a8fd6';
  const pg=()=>prog38().bk||{};
  Object.assign(PROG20,{bk_dealer:()=>[pg().dealer?1:0,1],bk_lupa:()=>[Math.min(3,pg().lupa||0),3],bk_nervos:()=>[pg().nervos?1:0,1],bk_espelho:()=>[pg().esp?1:0,1],bk_infinito:()=>[Math.min(10,pg().inf||0),10]});
  S5.bkBeat=t=>{o5('sine',72,t,.11,{to:44,gain:.16,wet:.05});o5('sine',66,t+.19,.1,{to:40,gain:.11,wet:.05})};
  S5.bkBang=t=>{n5(t,.28,{freq:900,type:'lowpass',gain:.3,to:120,wet:.45});o5('square',120,t,.16,{to:38,gain:.09})};
  S5.bkClick=t=>{n5(t,.025,{freq:3200,gain:.14,wet:.05});o5('square',210,t+.02,.03,{gain:.03,wet:0})};
  S5.bkShell=t=>{o5('triangle',2100,t,.05,{to:1500,gain:.035,wet:.3});o5('triangle',1700,t+.14,.05,{to:1300,gain:.025,wet:.3})};
  const tally=f=>progPut38(q=>{q.bk=q.bk||{};f(q.bk)});
  /* caixa cifrada mínima (a mesma ideia do Blackjack) */
  const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const RSA={name:'RSA-OAEP',hash:'SHA-256'};
  const Box={ok:()=>!!(window.crypto&&crypto.subtle),
    async pair(){const k=await crypto.subtle.generateKey({...RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt']);const j=await crypto.subtle.exportKey('jwk',k.publicKey);return{priv:k.privateKey,pub:{kty:j.kty,n:j.n,e:j.e,alg:j.alg}}},
    valid:p=>!!p&&p.kty==='RSA'&&typeof p.n==='string'&&p.n.length<800&&typeof p.e==='string'&&p.e.length<12,
    async seal(pub,obj){const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:pub.n,e:pub.e,alg:'RSA-OAEP-256'},RSA,false,['encrypt']);const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));
      const d=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,new TextEncoder().encode(JSON.stringify(obj)));const k=await crypto.subtle.encrypt({name:'RSA-OAEP'},key,await crypto.subtle.exportKey('raw',aes));return{k:b64(k),iv:b64(iv),d:b64(d)}},
    async open(priv,b){if(!b||typeof b.k!=='string'||typeof b.d!=='string'||typeof b.iv!=='string'||b.k.length>600||b.d.length>4000)throw new Error('caixa');const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},priv,unb64(b.k));
      const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(b.iv)},aes,unb64(b.d))))}};

  function buckshot(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#d24141'});
    const MS=window.T3?.mesasArte?.cria('buckshot')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const net=C.net,host=!net||C.host,me=C.me,pvp=net,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.diff));
    const info=u=>u==='~ai'?{n:'Dealer Perseus',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me));
    const inf=!pvp&&(C.room.opt||{}).fm==='inf';
    /* estado público (vai a todos) e privado (só o anfitrião) */
    const P={ph:'intro',round:0,wins:[0,0],usados:[],pl:ids.map(u=>({u,n:info(u).n,hp:2,max:2,lu:3,items:[],cuff:false,saw:false})),turn:0,real:0,fake:0,left:0,ev:{id:0,t:'',k:''},t:mgNow(),over:false,peek:null,inf:inf?1:0};
    const G={shells:[],idx:0};
    const S={sel:-1,peekMine:null,key:null,pk:0,lupas:0,rw:null,passos:0,saiu:false,esp:null,msgT:0,msg:''};
    const rnd=()=>Math.random();
    const pick=a=>a[Math.floor(rnd()*a.length)];
    function ev(t,k,who,mais){P.ev={id:P.ev.id+1,t,k:k||'',who:who==null?-1:who,...mais}}
    /* espera do anfitrião; numa partida solo, um toque adianta as que não têm decisão */
    const depois=(fn,ms)=>{clearTimeout(S.esp?.id?.id);const e=S.esp={fn,t:mgNow()};e.id=mgLater(()=>{if(S.esp===e)S.esp=null;fn()},ms)};
    const adianta=()=>{const e=S.esp;if(net||!e||mgNow()-e.t<450||!['intro','load','roundEnd'].includes(P.ph))return false;clearTimeout(e.id?.id);S.esp=null;e.fn();return true};
    function pub(){return{ph:P.ph,round:P.round,wins:P.wins,pl:P.pl,turn:P.turn,real:P.real,fake:P.fake,left:P.left,ev:P.ev,over:P.over,peek:P.peek,usados:P.usados,t:mgNow(),tt:P.tt||0}}
    function bcast(){if(net&&C.host)C.send('tstate',{k:'st',s:pub()})}
    /* ---------- fluxo (só o anfitrião) ---------- */
    function startRound(){P.round++;const hp=HP[Math.min(2,P.round-1)];
      /* Sobrevivência: o seu VT atravessa as rodadas (+2); o Dealer volta cada vez mais forte */
      const hps=inf?[P.round===1?4:Math.min(5,P.pl[0].hp+2),Math.min(8,2+Math.floor(P.round/2))]:[hp,hp];
      P.pl.forEach((p,i)=>{p.hp=hps[i];p.max=inf&&i===0?5:hps[i];p.lu=3;p.items=[];p.cuff=false;p.saw=false;p.vest=false});P.turn=Math.floor(rnd()*2);P.ph='intro';P.t=mgNow();ev(inf?`Rodada ${P.round}: o Dealer tem ${hps[1]} VT.`:`Fase ${P.round}: ${hp} VT cada.`,'intro');
      depois(()=>reload(true),2300);bcast()}
    function reload(first){
      const n=2+Math.floor(rnd()*6),real=1+Math.floor(rnd()*Math.min(n-1,4));G.shells=Array.from({length:n},(_,i)=>i<real?'R':'F');
      for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[G.shells[i],G.shells[j]]=[G.shells[j],G.shells[i]]}G.idx=0;
      P.real=real;P.fake=n-real;P.left=n;P.ph='load';P.t=mgNow();P.peek=null;P.usados=[];G.esp=-1;
      const k=inf?Math.min(4,1+Math.ceil(P.round/3)):ITN[Math.min(2,P.round-1)];if(!first)P.pl.forEach(p=>{p.lu=Math.min(3,p.lu+1)});
      P.pl.forEach(p=>{for(let i=0;i<k&&p.items.length<MAXIT;i++)p.items.push(pick(inf?IKX:IK))});
      ev(`Câmara recarregada: ${real} ${real>1?'reais':'real'} e ${n-real} ${n-real>1?'festins':'festim'}.`,'load');
      depois(()=>{P.ph='turn';P.t=mgNow();bcast();aiPlan()},2600);bcast()}
    function cur(){return G.shells[G.idx]}
    /* o cartucho gasto fica na mesa: s = o que saiu, o = o que tinha entrado (o Espelho muda um no outro) */
    function advance(){const q=G.shells[G.idx];P.usados.push({s:q,o:G.esp>=0?(q==='R'?'F':'R'):q});G.esp=-1;G.idx++;P.left=G.shells.length-G.idx}
    function endRound(win){P.wins[win]++;P.ph='roundEnd';P.t=mgNow();const w=P.pl[win];ev(`${w.n} vence a ${inf?'rodada':'fase'}`,'win',win);
      const done=pvp?(P.wins[0]>=2||P.wins[1]>=2):inf?win!==mySide:(win===1||P.wins[0]>=3);
      if(inf&&win===mySide){tally(q=>{q.inf=Math.max(q.inf||0,P.wins[mySide])});if(P.wins[mySide]>=10)C.achieve?.('bk_infinito')}
      bcast();
      depois(()=>{if(done)finish(win);
        else if(inf&&P.wins[mySide]%3===0){P.ph='pausa';P.t=mgNow()}
        else startRound()},2400)}
    /* Sobrevivência: a cada 3 rodadas dá para sair com o prêmio ou seguir por mais */
    const premio=(n,passos,saiu)=>Math.round(Math.min(90,4+n*6)*(saiu?1+.25*passos:passos?.6:1));
    function segue(sim){if(P.ph!=='pausa')return;if(sim){S.passos=(S.passos||0)+1;fx5('confirm');startRound()}else{S.saiu=true;finish(mySide)}}
    function finish(win){if(P.over)return;P.over=true;P.ph='over';bcast();
      const w=P.pl[win],rows=P.pl.map((p,i)=>({u:p.u,n:p.n,c:info(p.u).c,s:P.wins[i],w:i===win})).sort((a,b)=>b.s-a.s);
      if(inf){const n=P.wins[mySide],r=`${n} rodada${n===1?'':'s'}`;rows.forEach(q=>q.w=q.u===me&&n>=3);
        S.rw={ob:Math.round(premio(n,S.passos||0,S.saiu)*gdMul38(C.diff)),why:`${r} na Sobrevivência`};
        C.finish({title:S.saiu?`Você saiu da mesa com ${r}`:`O Dealer venceu depois de ${r}`,rows,unit:'rodadas',html:S.saiu?'<p>Prêmio guardado na hora certa.</p>':`<p>${S.passos?'Você seguiu jogando e perdeu parte do prêmio.':'A cada 3 rodadas vencidas dá para sair com o prêmio.'}</p>`});return}
      const por={};P.pl.forEach((p,i)=>{if(p.u==='~ai')return;por[p.u]={title:i===win?'Você sobreviveu à Roleta':`${w.n} venceu a Roleta`,html:`<p>Fases: você ${P.wins[i]}, ${esc(P.pl[1-i].n)} ${P.wins[1-i]}.${i!==win&&!pvp?' Contar os cartuchos que restam é metade do jogo.':''}</p>`}});
      C.finish({title:`${w.n} venceu a Roleta`,rows,unit:'fases',html:`<p>Fases vencidas: ${P.wins.join(' a ')}.</p>`,por})}
    function afterShot(){
      if(P.pl[0].hp<=0)return endRound(1);if(P.pl[1].hp<=0)return endRound(0);
      if(G.idx>=G.shells.length){P.ph='shot';bcast();mgLater(()=>reload(false),900);return}
      bcast();aiPlan()}
    function shoot(side,at){ /* at: 'rival'|'self' */
      const s=cur(),t=at==='self'?side:1-side,p=P.pl[side],resta=G.shells.slice(G.idx),ch=resta.filter(q=>q==='R').length/resta.length,esp=G.esp;
      if(at==='self'){if(p.lu<=0)return false}
      let dmg=0,vest=false;if(s==='R'){dmg=p.saw?2:1;if(P.pl[t].vest){P.pl[t].vest=false;vest=true;dmg=0}P.pl[t].hp=Math.max(0,P.pl[t].hp-dmg)}
      if(p.saw){p.saw=false;if(dmg===2&&side===mySide)tally(q=>{q.serra=1})}
      if(at==='self'&&s==='F'){p.lu=Math.max(0,p.lu-1)}
      advance();P.peek=null;
      const nm=P.pl[side].n,o=1-side;
      /* turno: festim em si mantém; senão passa, respeitando o Selo */
      let keep=(at==='self'&&s==='F'),preso=false;
      if(!keep){if(P.pl[o].cuff){P.pl[o].cuff=false;preso=true;keep=true}else P.turn=o}
      /* um evento só, com tudo que a cena precisa mostrar */
      const shot={at,s,t,dmg,vest,esp,pausa:Math.round(420+520*(1-Math.abs(2*ch-1))),preso:preso?o:-1};
      ev(`${nm} atira ${at==='self'?'em si':'em '+P.pl[t].n}: ${s==='R'?(vest?'real, o colete segurou.':`real, −${dmg} VT.`):'festim.'}`,s==='R'?'real':'fake',side,{shot});
      P.shotId=(P.shotId||0)+1;
      P.ph='shot';P.t=mgNow();bcast();
      mgLater(()=>{if(P.over)return;if(P.ph==='shot'&&P.pl.every(q=>q.hp>0)&&G.idx<G.shells.length){P.ph='turn';P.t=mgNow()}afterShot()},duraTiro(shot));return true}
    function useItem(side,i){const p=P.pl[side],k=p.items[i];if(!k)return false;const o=P.pl[1-side];
      if(k==='colete'&&p.vest)return false;if(k==='cafe'&&p.lu>=3)return false;if(k==='algema'&&o.cuff)return false;if(k==='tonico'&&p.hp>=p.max)return false;if(k==='serra'&&p.saw)return false;
      p.items.splice(i,1);
      if(k==='lupa'){P.peek=side;P.pk=(P.pk||0)+1;G.peeked=true;ev(`${p.n} usa a Lupa da Verdade.`,'item',side,{it:k});sendPeek(side)}
      else if(k==='colete'){p.vest=true;ev(`${p.n} veste o Colete de Fé.`,'item',side,{it:k})}
      else if(k==='cafe'){p.lu=Math.min(3,p.lu+2);ev(`${p.n} toma o Café do Perseus: +2 Lucidez.`,'item',side,{it:k})}
      else if(k==='algema'){o.cuff=true;ev(`${p.n} aplica o Selo de Inexistência: ${o.n} perde a próxima vez.`,'item',side,{it:k})}
      else if(k==='serra'){p.saw=true;ev(`${p.n} serra o cano: o próximo tiro real dói em dobro.`,'item',side,{it:k})}
      else if(k==='ejetor'){const s=cur();advance();P.peek=null;ev(`${p.n} ejeta o cartucho: era ${s==='R'?'real':'festim'}.`,'item',side,{it:k,s});P.ejected=s;
        if(G.idx>=G.shells.length){P.ph='shot';P.t=mgNow();bcast();mgLater(()=>reload(false),1300);return true}}
      else if(k==='tonico'){p.hp=Math.min(p.max,p.hp+1);ev(`${p.n} bebe o Tônico da Natureza: +1 VT.`,'item',side,{it:k})}
      else if(k==='espelho'){const was=cur();G.shells[G.idx]=was==='R'?'F':'R';G.esp=G.esp>=0?-1:side;ev(`${p.n} usa o Espelho de Ilusão: o cartucho foi invertido.`,'item',side,{it:k})}
      bcast();return true}
    /* a Lupa responde só a quem a usou */
    function sendPeek(side){const u=P.pl[side].u;if(u==='~ai'){return}
      if(u===me){S.peekMine=cur();return}
      const key=S.keys&&S.keys[u];const msg=cur();
      if(key&&Box.ok())Box.seal(key,{c:msg,n:P.pk}).then(b=>C.send('tstate',{k:'pk',to:u,b})).catch(()=>{});
      else if(!Box.ok())C.send('tstate',{k:'pk',to:u,plain:msg,n:P.pk})}
    /* ---------- o Dealer ---------- */
    const K={known:null,at:-1};
    function aiPlan(){if(pvp||!host||P.over||P.ph!=='turn'||P.turn!==1)return;clearTimeout(S.aiT?.id);S.aiT=mgLater(aiAct,900+rnd()*700)}
    function aiAct(){
      if(P.ph!=='turn'||P.turn!==1||P.over)return;const me2=P.pl[1],foe=P.pl[0];
      const known=(K.at===G.idx)?K.known:null,skill=[.45,.7,.9,1][gdi]||.7;
      const left=G.shells.slice(G.idx);const rl=left.filter(x=>x==='R').length,fl=left.length-rl;
      const has=k=>me2.items.indexOf(k);
      const mean=rnd()<skill+(inf?Math.min(.35,P.round*.04):0);
      if(mean){
        if(has('colete')>=0&&!me2.vest){useItem(1,has('colete'));return aiPlan()}
        if(has('cafe')>=0&&me2.lu<2){useItem(1,has('cafe'));return aiPlan()}
        if(has('lupa')>=0&&!known&&left.length>1){const i=has('lupa');useItem(1,i);K.known=cur();K.at=G.idx;return aiPlan()}
        if(has('tonico')>=0&&me2.hp<me2.max){useItem(1,has('tonico'));return aiPlan()}
        if(has('algema')>=0&&!foe.cuff&&left.length>1){useItem(1,has('algema'));return aiPlan()}
        const kn=(K.at===G.idx)?K.known:null;
        if(has('espelho')>=0&&kn==='F'&&!me2.saw&&rnd()<.5){useItem(1,has('espelho'));K.known='R';return aiPlan()}
        if(has('ejetor')>=0&&kn==='F'&&rl>0&&rnd()<.5){useItem(1,has('ejetor'));return aiPlan()}
        if(has('serra')>=0&&!me2.saw&&(kn==='R'||(!kn&&rl>=fl))){useItem(1,has('serra'));return aiPlan()}}
      const kn=(K.at===G.idx)?K.known:null;let at='rival';
      if(kn==='R')at='rival';else if(kn==='F')at=me2.lu>0?'self':'rival';else at=(fl>rl&&me2.lu>0&&rnd()<.5+gdi*.12)?'self':'rival';
      if(!kn&&rl===0)at=me2.lu>0?'self':'rival';
      shoot(1,at);K.at=-1}
    /* ---------- ações do jogador ---------- */
    function act(a,i){if(P.over||P.ph!=='turn')return;
      if(fila.ativa())fila.pula();
      if(host){if(P.turn!==mySide)return;if(a==='rival'||a==='self'){if(a==='self'&&P.pl[mySide].lu<=0){note('Sem Lucidez para atirar em si.');fx5('error');return}shoot(mySide,a);S.sel=-1}else if(a==='item'){if(!useItem(mySide,i))note('Esse item não pode ser usado agora.');else fx5('confirm');S.sel=-1;aiPlanSoon()}}
      else{if(P.turn!==mySide)return;C.send('tmove',{k:'act',a,i:i|0});S.sel=-1}}
    const aiPlanSoon=()=>{if(!pvp)aiPlan()};
    const note=t=>{S.msg=t;S.msgT=performance.now()+1800};
    /* ---------- rede ---------- */
    if(!host&&Box.ok())Box.pair().then(k=>{S.key=k;C.send('tmove',{k:'key',pub:k.pub})}).catch(()=>{});
    if(host){S.keys={};mgLater(startRound,Math.max(0,C.t0-mgNow())+400)}
    /* ---------- encenação (só na tela deste aparelho) ----------
       A regra já resolveu o tiro; V é o que a mesa mostra, e só alcança P quando a cena chega lá. */
    const calm=()=>!!GX.reduced(),fila=GX.fila();
    const foto=()=>JSON.parse(JSON.stringify({pl:P.pl,left:P.left,usados:P.usados,turn:P.turn,ph:P.ph}));
    let V=foto();
    const ERGUE=460,MOSTRA=820,PRESO=700;
    function duraTiro(q){const r=calm();return (r?160+260+520:ERGUE+q.pausa+MOSTRA)+(q.preso>=0?(r?300:PRESO):0)+60}
    const FX={id:0,caps:[],beat:0,flash:0,hum:'normal',humT:0,rr:null};
    const humor=(m,ms=1400)=>{FX.hum=m;FX.humT=performance.now()+ms};
    const L=GX.palco({retrato:[480,840],paisagem:[800,450]});
    /* posições: cx/cy da arma, chão do rival, linhas de texto e botões, para cada forma de tela */
    const lay=()=>L.id==='retrato'?{gx:240,gy:392,gs:1,cat:[240,214,150],opT:[24,30],opIt:[24,236],mesa:[0,214,480,340],caixa:[240,470],fala:[240,268],meu:[24,582],it:[24,622,136,60,3],desc:[24,756-6],bt:[[24,766,210,62],[246,766,210,62]]}
      :{gx:400,gy:196,gs:1,cat:[400,142,118],opT:[24,30],opIt:[560,24],mesa:[90,112,620,196],caixa:[400,262],fala:[400,164],meu:[24,330],it:[24,372,64,64,6],desc:[24,0],bt:[[432,376,172,58],[616,376,172,58]]};
    const capsula=(x,cx,cy,real,rot=0,esc=1,neutra)=>GX.draw(x,GX.bake('bk:cap:'+(neutra?'n':real?'r':'f'),20,40,g=>{
      const c=neutra?'#7b6f63':real?REAL:FEST;g.fillStyle=GX.shade(c,-.25);rr21(g,2,1,16,29,3);g.fill();g.fillStyle=c;rr21(g,2,1,11,29,3);g.fill();g.fillStyle=GX.shade(c,.35);g.fillRect(4,3,2.5,25);
      g.fillStyle='#b98f3c';rr21(g,1,28,18,11,2);g.fill();g.fillStyle='#e9cf84';g.fillRect(3,30,3,8);g.fillStyle='#7a5a20';g.fillRect(1,30.5,18,1.4)},{s:2}),cx,cy,{rot,w:20*esc,h:40*esc});
    /* a espingarda deitada, com o cano para a direita (100% desenhada, sem gradiente por quadro) */
    const armaImg=serrada=>GX.bake('bk:arma:'+(serrada?1:0),300,70,g=>{
      const cano=serrada?212:290;
      g.fillStyle='#1c1a20';rr21(g,96,17,cano-96,12,3);g.fill();g.fillStyle='#4b4853';g.fillRect(98,18.5,cano-102,3);g.fillStyle='#0c0b0e';rr21(g,cano-5,16,6,14,2);g.fill();
      g.fillStyle='#26232b';rr21(g,96,31,Math.min(150,cano-110),9,3);g.fill();
      g.fillStyle='#6d3f22';rr21(g,146,28,62,15,5);g.fill();g.fillStyle='#8f5a34';g.fillRect(150,30,54,3);g.strokeStyle='#3e2010';g.lineWidth=1.4;for(let i=0;i<6;i++){g.beginPath();g.moveTo(156+i*8,34);g.lineTo(156+i*8,42);g.stroke()}
      g.fillStyle='#35323b';rr21(g,72,15,50,29,4);g.fill();g.fillStyle='#57535f';g.fillRect(75,17,44,3);g.fillStyle='#17151b';rr21(g,84,23,24,9,2);g.fill();
      g.strokeStyle='#35323b';g.lineWidth=3;g.beginPath();g.arc(82,47,8,0,Math.PI);g.stroke();
      g.fillStyle='#74431f';g.beginPath();g.moveTo(76,16);g.lineTo(60,18);g.quadraticCurveTo(30,22,5,34);g.lineTo(3,62);g.quadraticCurveTo(8,67,16,64);g.quadraticCurveTo(44,46,78,44);g.closePath();g.fill();
      g.strokeStyle='#a56a3a';g.lineWidth=2;g.beginPath();g.moveTo(66,21);g.quadraticCurveTo(34,26,10,37);g.stroke();g.fillStyle='#2b1810';rr21(g,1,33,6,31,2);g.fill()},{s:2});
    /* itens desenhados: um objeto por poder, na cor do Elemento */
    const itemImg=k=>GX.bake('bk:it:'+k,48,48,g=>{const c=IT[k].c,e=GX.shade(c,-.45),l=GX.shade(c,.45);g.lineCap='round';g.lineJoin='round';
      if(k==='lupa'){g.strokeStyle='#8a5a2a';g.lineWidth=7;g.beginPath();g.moveTo(30,30);g.lineTo(42,42);g.stroke();g.fillStyle='rgba(190,230,255,.5)';g.beginPath();g.arc(20,20,13,0,TAU);g.fill();g.strokeStyle=c;g.lineWidth=4;g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(20,20,8,3.5,4.6);g.stroke()}
      else if(k==='algema'){g.lineWidth=5;g.strokeStyle=e;g.beginPath();g.arc(15,27,10,0,TAU);g.stroke();g.beginPath();g.arc(34,27,10,0,TAU);g.stroke();g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.arc(15,26,10,0,TAU);g.stroke();g.beginPath();g.arc(34,26,10,0,TAU);g.stroke();g.strokeStyle=l;g.lineWidth=3;g.beginPath();g.moveTo(20,12);g.lineTo(29,12);g.stroke()}
      else if(k==='serra'){g.fillStyle='#cfd8e2';g.beginPath();g.moveTo(16,16);g.lineTo(46,26);for(let i=0;i<7;i++){g.lineTo(44-i*4,31-i*.4);g.lineTo(42-i*4,27-i*.6)}g.lineTo(14,30);g.closePath();g.fill();g.fillStyle='#7a4a24';rr21(g,2,10,16,26,6);g.fill();g.fillStyle='#1b1424';rr21(g,7,17,6,12,3);g.fill();g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.moveTo(18,18);g.lineTo(44,26);g.stroke()}
      else if(k==='ejetor'){g.save();g.translate(19,30);g.rotate(-.5);g.fillStyle='#9a9fb0';rr21(g,-7,-14,14,22,2);g.fill();g.fillStyle='#b98f3c';rr21(g,-8,6,16,8,2);g.fill();g.restore();g.strokeStyle=l;g.lineWidth=4;g.beginPath();g.moveTo(26,14);g.quadraticCurveTo(38,8,40,24);g.stroke();g.beginPath();g.moveTo(34,20);g.lineTo(40,26);g.lineTo(45,18);g.stroke()}
      else if(k==='tonico'){g.fillStyle='rgba(200,240,210,.35)';rr21(g,13,16,22,28,6);g.fill();g.fillStyle=c;rr21(g,15,26,18,16,4);g.fill();g.strokeStyle='#dff5e4';g.lineWidth=2;rr21(g,13,16,22,28,6);g.stroke();g.fillStyle='#8a5a2a';g.fillRect(19,6,10,10);g.fillStyle=l;g.beginPath();g.ellipse(24,33,3,6,.6,0,TAU);g.fill()}
      else if(k==='espelho'){g.fillStyle='#b98f3c';g.beginPath();g.ellipse(24,19,15,17,0,0,TAU);g.fill();g.fillRect(21,34,6,12);g.fillStyle=GX.mix(c,'#ffffff',.55);g.beginPath();g.ellipse(24,19,11,13,0,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(18,22);g.lineTo(28,10);g.stroke();g.beginPath();g.moveTo(22,26);g.lineTo(31,15);g.stroke()}
      else if(k==='colete'){g.fillStyle=e;g.beginPath();g.moveTo(12,6);g.lineTo(18,6);g.quadraticCurveTo(24,16,30,6);g.lineTo(36,6);g.lineTo(42,18);g.lineTo(38,44);g.lineTo(10,44);g.lineTo(6,18);g.closePath();g.fill();g.fillStyle=c;rr21(g,12,20,10,9,2);g.fill();rr21(g,26,20,10,9,2);g.fill();rr21(g,12,32,10,9,2);g.fill();rr21(g,26,32,10,9,2);g.fill()}
      else{g.fillStyle='#f4ead6';rr21(g,8,18,24,24,5);g.fill();g.strokeStyle='#f4ead6';g.lineWidth=4;g.beginPath();g.arc(33,29,7,-1.4,1.4);g.stroke();g.fillStyle='#4a2a16';g.beginPath();g.ellipse(20,20,10,3,0,0,TAU);g.fill();g.strokeStyle=c;g.lineWidth=2.4;[14,21,27].forEach(q=>{g.beginPath();g.moveTo(q,14);g.quadraticCurveTo(q+4,10,q,4);g.stroke()})}},{s:2});
    const fundo=()=>GX.bake(`bk:sala:${L.W}x${L.H}:${MS?MS.chave():0}`,L.W,L.H,(g,w,h,r)=>{const [mx,my,mw,mh]=lay().mesa,ret=L.id==='retrato';
      g.fillStyle='#120c10';g.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=40){g.fillStyle=i/40%2?'#1a1116':'#160e13';g.fillRect(i,0,40,my+40)}
      const lz=g.createRadialGradient(w/2,my-20,10,w/2,my+30,ret?330:430);lz.addColorStop(0,'rgba(255,190,120,.30)');lz.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=lz;g.fillRect(0,0,w,h);MS?.cobre(g,'sala',0,0,w,my+40,true);
      /* mesa em perspectiva: tampo, borda e marcas de uso */
      const dx=ret?36:58;g.fillStyle='#2a140c';g.beginPath();g.moveTo(mx+dx,my);g.lineTo(mx+mw-dx,my);g.lineTo(mx+mw+(ret?0:14),my+mh+14);g.lineTo(mx-(ret?0:14),my+mh+14);g.closePath();g.fill();
      const t=g.createLinearGradient(0,my,0,my+mh);t.addColorStop(0,'#43271a');t.addColorStop(1,'#63391f');g.fillStyle=t;g.beginPath();g.moveTo(mx+dx+6,my+5);g.lineTo(mx+mw-dx-6,my+5);g.lineTo(mx+mw-6,my+mh);g.lineTo(mx+6,my+mh);g.closePath();g.fill();
      g.save();g.clip();if(MS){g.globalAlpha=.8;MS.ladrilho(g,'madeira',0,my,w,mh+20);g.globalAlpha=1}g.strokeStyle='rgba(20,8,4,.38)';g.lineWidth=1.4;for(let i=1;i<9;i++){const k=i/9;g.beginPath();g.moveTo(mx+dx+(mw-2*dx)*k,my);g.lineTo(mx+mw*k,my+mh);g.stroke()}
      g.strokeStyle='rgba(255,210,160,.07)';for(let i=0;i<26;i++){const X=mx+r()*mw,Y=my+r()*mh;g.beginPath();g.moveTo(X,Y);g.lineTo(X+20+r()*50,Y+r()*8-4);g.stroke()}
      g.strokeStyle='rgba(210,65,65,.32)';g.lineWidth=3;g.beginPath();g.ellipse(w/2,lay().gy+4,ret?176:190,ret?70:52,0,0,TAU);g.stroke();g.restore();
      const v=g.createRadialGradient(w/2,h*.45,Math.min(w,h)*.4,w/2,h*.45,Math.max(w,h)*.7);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=v;g.fillRect(0,0,w,h)},{s:1.5});

    function cenaTiro(e,depoisV){const q=e.shot,cima=q.t!==mySide;
      const alvo=()=>{const l=lay();return cima?[l.cat[0]+(L.id==='retrato'?110:120),l.cat[1]-64]:[l.gx,l.meu[1]]};
      fila.push(
        {id:'ergue',ms:ERGUE,som:'arma_mecanica',antigo:'bkShell',entra(){FX.rr={cima,k0:performance.now()};if(q.t===1-mySide)humor('scared',4000);else humor('normal',10)}},
        {id:'mira',ms:q.pausa,curto:260,som:'coracao',antigo:'bkBeat'},
        {id:'tiro',ms:MOSTRA,curto:520,entra(){
          V=depoisV;const[ax,ay]=alvo();
          if(q.s==='R'){som('tiro_escopeta','bkBang');GX.vibra([30,30,60]);if(!calm())FX.flash=performance.now()+240;GX.impact(ax,ay,{col:'#ff6a4a',force:1.8});
            if(!q.vest)GX.pop(ax,ay-10,`−${q.dmg} VT`,{col:'#ff9a8a',size:30});
            if(cima)humor(q.vest?'happy':'angry',2200);else humor('happy',2000);
            if(e.who===mySide&&cima)GX.combo(ax,ay-44,{key:'bk',window:60000,col:'#ffb347',quiet:true});else if(!cima)GX.comboBreak('bk')}
          else{som('arma_mecanica','bkClick');GX.pop(ax,ay,'festim',{col:'#a9d2ff',size:22});if(e.who!==mySide)humor(q.at==='self'?'wink':'surprise',1600);else humor(cima?'happy':'surprise',1600)}
          if(!calm())FX.caps.push({x:lay().gx,y:lay().gy,vx:(cima?1:-1)*(130+Math.random()*80),vy:-300,r:0,vr:9,real:q.s==='R',t:0})},sai(){FX.rr=null}},
        q.preso>=0&&{id:'preso',ms:PRESO,curto:300,entra(){som('porta_trancada','activate')},desenha(x,k){const l=lay(),a=q.preso===mySide?[l.gx,l.meu[1]-26]:[l.cat[0],l.cat[1]-40];x.globalAlpha=Math.min(1,k*4);
          GX.draw(x,itemImg('algema'),a[0],a[1],{w:84*(1.5-.5*GX.sai(k*2))});GX.hud.text(x,`${P.pl[q.preso].n} perde a vez`,a[0],a[1]+46,{size:16,al:'center'})}});
    }
    function watch(){
      const e=P.ev;if(!e||e.id===FX.id){if(!fila.ativa())V=foto();return}
      const first=!FX.id;FX.id=e.id;if(first&&e.k!=='intro'){V=foto();return}
      const meu=e.who===mySide;
      if(e.shot){if(e.shot.esp===mySide&&e.shot.s==='F'&&P.pl[mySide].hp>0){tally(q=>{q.esp=1});C.achieve?.('bk_espelho')}
        cenaTiro(e,foto());return}
      if(e.k==='item'){const dep=foto();
        if(meu&&e.it==='lupa'){S.lupas++;tally(q=>{q.lupa=Math.max(q.lupa||0,S.lupas)});if(S.lupas>=3)C.achieve?.('bk_lupa')}
        if(e.it==='ejetor')S.peekMine=null;
        if(e.it==='espelho'&&!host&&S.peekMine)S.peekMine=S.peekMine==='R'?'F':'R';
        if(!meu)humor(e.it==='tonico'||e.it==='cafe'?'eat':'wink',900);
        fila.push({id:'item',ms:480,curto:160,som:{lupa:'papel_folha',algema:'porta_trancada',serra:'lamina_golpe',ejetor:'arma_mecanica',tonico:'cura',espelho:'ritual_ilusao',colete:'jg_poder',cafe:'gato_come'}[e.it],antigo:e.it==='ejetor'?'bkShell':'confirm',
          entra(){V=dep;if(e.it==='ejetor'&&!calm())FX.caps.push({x:lay().gx,y:lay().gy,vx:190,vy:-300,r:0,vr:9,real:e.s==='R',t:0})},
          desenha(x,k){const l=lay(),y0=meu?l.meu[1]+30:l.cat[1]-10,y=y0+(l.gy-y0)*GX.vai(k);x.globalAlpha=k<.75?1:(1-k)*4;GX.draw(x,itemImg(e.it),l.gx,y,{w:76,h:76})}});return}
      if(e.k==='load')som('arma_mecanica','bkShell');
      if(e.k==='win'){if(meu&&P.pl[mySide].hp===1){tally(q=>{q.nervos=1});C.achieve?.('bk_nervos')}humor(meu?'sad':'party',3000);fx5(meu?'mgWin':'mgLose')}
      V=foto()}
    function beat(){
      if(P.over||P.ph!=='turn'||P.left>3||!P.left||fila.ativa())return;const now=performance.now();if(now<FX.beat)return;
      FX.beat=now+[0,620,900,1200][P.left];som('coracao','bkBeat');
    }
    /* ---------- desenho ---------- */
    const BTN=[],btn=(id,b,on)=>{BTN.push({id,on,...b})};
    const escolhe=i=>{const it=P.pl[mySide].items;if(!it[i])return;if(S.sel===i)act('item',i);else{S.sel=i;som('ui_toque','click')}};
    const vidas=(x,p,X,Y,al)=>{for(let i=0;i<p.max;i++)GX.icon(x,'coracao',X+(al?-1:1)*(11+i*23),Y,20,i<p.hp?'#ff5b5b':'rgba(244,234,214,.2)')};
    const lucidez=(x,p,X,Y)=>{for(let i=0;i<3;i++)GX.icon(x,'espiral',X+8+i*18,Y,15,i<p.lu?'#8fd8ff':'rgba(244,234,214,.2)')};
    const marcas=(x,p,X,Y)=>{let q=X;[['cuff','algema'],['saw','serra'],['vest','colete']].forEach(([f,k])=>{if(p[f]){GX.draw(x,itemImg(k),q+12,Y,{w:24,h:24});q+=27}})};
    return{
      g60intro:{title:'Roleta do Cartucho',sub:pvp?'Duelo 1v1':'Contra o Dealer Perseus',acc:'#d24141'},
      state:()=>P,viu:()=>S.peekMine,reward:()=>S.rw,
      fim(res,mine){if(!mine)return;if(!inf&&!S.rw)S.rw={ob:Math.round((mine.w?(pvp?26:30):6)*(pvp?1.3:gdMul38(C.diff))),why:pvp?'duelo da Roleta':'Dealer Perseus'};
        if(!pvp&&!inf&&mine.w){tally(q=>{q.dealer=1});C.achieve?.('bk_dealer')}},
      esc(){if(S.sel>=0){S.sel=-1;return true}return false},
      key(code,down){if(!down)return;
        if(P.ph==='pausa'){if(code==='KeyQ'||code==='Enter')segue(true);else if(code==='KeyE')segue(false);return}
        if((code==='Space'||code==='Enter')&&(adianta()))return;
        if(code==='KeyQ'||code==='ArrowUp')act('rival');else if(code==='KeyE'||code==='ArrowDown')act('self');
        else if(/^Digit[1-6]$/.test(code)){const i=+code.slice(5)-1;if(P.pl[mySide].items[i])S.sel=S.sel===i?-1:i}
        else if(code==='Enter'&&S.sel>=0)act('item',S.sel)},
      ptr(t,x,y){
        if(t!=='down')return;if(adianta())return;const b=BTN.find(q=>GX.dentro(q,x,y));if(!b){S.sel=-1;return}
        if(b.id==='segue')segue(true);else if(b.id==='sai')segue(false);
        else if(b.id.startsWith('it')){const i=+b.id.slice(2);if(b.on)escolhe(i);else S.sel=i}
        else if(b.on){if(b.id==='rival')act('rival');else act('self')}
        else if(b.id==='self'&&P.turn===mySide&&P.ph==='turn')act('self')},
      step(dt){watch();beat();fila.tick();const me2=V.pl[mySide];
        FX.caps=FX.caps.filter(q=>{q.t+=dt;q.vy+=900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.vr*dt;return q.t<.75||(!q.fim&&(q.fim=1,som('peca_madeira','bkShell'),false))});
        if(net&&C.host&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        C.hud(GX.chips([{icon:'alvo',label:P.inf?'Rodada':'Fase',value:Math.max(1,P.round)},{icon:'trofeu',label:'Vencidas',value:P.inf?P.wins[mySide]:P.wins[mySide]+' a '+P.wins[1-mySide],tone:me2.hp<=1?'bad':''}]));
        if(host)S.peekMine=P.peek===mySide&&P.ph==='turn'?cur():null},
      msg(p){
        if(host&&p.t==='tmove'&&C.players.some(q=>q.u===p.from)){const side=ids.indexOf(p.from);
          if(p.k==='key'&&Box.valid(p.pub)){S.keys[p.from]={kty:'RSA',n:p.pub.n,e:p.pub.e}}
          else if(p.k==='act'&&side===P.turn&&P.ph==='turn'){const a=p.a;if(a==='rival'||a==='self'){if(a==='self'&&P.pl[side].lu<=0)return;shoot(side,a)}else if(a==='item'){useItem(side,p.i|0)}}}
        if(!host&&p.t==='tstate'&&p.from===C.room.host){
          if(p.k==='st'&&p.s){Object.assign(P,p.s);if(p.s.peek==null)S.peekMine=null}
          else if(p.k==='pk'&&p.to===me&&S.key){if(p.b)Box.open(S.key.priv,p.b).then(o=>{if(o&&(o.c==='R'||o.c==='F'))S.peekMine=o.c}).catch(()=>{});else if(p.plain==='R'||p.plain==='F')S.peekMine=p.plain}}},
      left(u){if(!host||P.over)return;const i=ids.indexOf(u);if(i<0)return;P.pl[i].hp=0;endRoundForfeit(1-i)},
      draw(x){
        BTN.length=0;const W=L.W,H=L.H,l=lay(),ret=L.id==='retrato',now=performance.now(),t=now/1000,me2=V.pl[mySide],op=V.pl[1-mySide],cena=fila.cena(),livre=!cena,myTurn=livre&&P.ph==='turn'&&P.turn===mySide&&!P.over;
        if(L.W!==FX.w){FX.w=L.W;FX.caps=[]}
        x.drawImage(fundo(),0,0,W,H);
        /* rival atrás da mesa */
        const hum=now<FX.humT?FX.hum:(op.hp<=1&&P.ph==='turn'?'sad':'normal'),ci=info(op.u).c;
        x.save();x.beginPath();x.rect(0,0,W,l.mesa[1]+8);x.clip();GX.perseus(x,ci,l.cat[0],l.cat[1]+(hum==='scared'&&!calm()?Math.sin(now/30)*1.5:0),l.cat[2],hum,{t});x.restore();
        GX.hud.text(x,op.n,l.opT[0],l.opT[1],{size:17,max:ret?250:240});vidas(x,op,l.opT[0],l.opT[1]+27);lucidez(x,op,l.opT[0],l.opT[1]+51);marcas(x,op,l.opT[0]+62,l.opT[1]+51);
        op.items.forEach((k,i)=>{const X=ret?W-26-(i%3)*42-18:W-44-(op.items.length-1-i)*40,Y=ret?40+(i/3|0)*42:42;GX.draw(x,itemImg(k),X,Y,{w:34,h:34})});
        /* arma */
        const serr=me2.saw||op.saw;let rot=-.1,ax=l.gx,ay=l.gy,es=1;
        if(FX.rr){const k=cena==='ergue'?GX.vai(fila.k()):1,alvo=FX.rr.cima?-Math.PI/2:Math.PI/2;rot=-.1+(alvo+.1)*k;es=1-.24*k;ay=l.gy+(FX.rr.cima?18:-10)*k;
          if(cena==='mira'&&!calm()){ax+=Math.sin(now/45)*.8;ay+=Math.cos(now/38)*.8}
          if(cena==='tiro'&&P.ev.shot?.s==='R'){const q=1-GX.sai(fila.k()*3);ay+=(FX.rr.cima?1:-1)*30*q;rot+=(FX.rr.cima?-1:1)*.12*q}}
        if(P.ph!=='intro'){GX.shadow(x,l.gx,l.gy+22,ret?230:240,{alpha:.35});GX.draw(x,armaImg(serr),ax,ay,{rot,w:270*es*l.gs,h:63*es*l.gs})}
        /* cartuchos: os que restam (sem dizer qual) e os gastos, na cor do que saiu */
        const n=P.real+P.fake,cx=l.caixa[0],cy=l.caixa[1];
        if(P.ph==='load'){const age=(mgNow()-P.t)/1000;[[P.real,true],[P.fake,false]].forEach(([k,re],j)=>{const xc=cx+(j?1:-1)*(ret?104:120);
            for(let i=0;i<k;i++){const a=calm()?1:GX.mola((age-.15-i*.12-j*.25)/.35);if(a<=0)continue;x.globalAlpha=Math.min(1,a);capsula(x,xc+(i-(k-1)/2)*25,cy-(1-a)*40,re,0,1.05)}x.globalAlpha=1;
            GX.hud.text(x,k+' '+(re?(k===1?'real':'reais'):(k===1?'festim':'festins')),xc,cy+34,{size:17,al:'center',col:re?'#ffb0a6':'#b5d8ff'})})}
        else if(P.ph!=='intro'&&P.ph!=='roundEnd'&&P.ph!=='pausa'){
          const passo=Math.min(28,(ret?400:330)/Math.max(1,n));for(let i=0;i<n;i++){const u=V.usados[i],X=cx+(i-(n-1)/2)*passo;if(u){x.globalAlpha=.85;capsula(x,X,cy+4,u.s==='R',1.45+(i%3-1)*.2,.72);x.globalAlpha=1}else capsula(x,X,cy,false,0,.86,true)}
          let info2=`${V.left} na câmara`;if(!pvp&&gdi<2){const r=P.real-V.usados.filter(q=>q.o==='R').length,f=P.fake-V.usados.filter(q=>q.o==='F').length;info2=`Restam ${r} ${r===1?'real':'reais'} e ${f} ${f===1?'festim':'festins'}`}
          GX.hud.text(x,info2,cx,cy+36,{size:14,al:'center',col:'#eadcc6',w:500})}
        /* o que a Lupa mostrou */
        if(S.peekMine&&P.peek===mySide&&livre){const X=ret?W-70:l.gx+176,Y=ret?l.gy+22:l.gy+4;GX.draw(x,itemImg('lupa'),X,Y,{w:66,h:66});capsula(x,X-5,Y-6,S.peekMine==='R',0,.72);GX.hud.text(x,S.peekMine==='R'?'É real':'É festim',X,Y+44,{size:16,al:'center',col:S.peekMine==='R'?'#ffb0a6':'#b5d8ff'})}
        /* fala da mesa */
        const falaT=now<S.msgT?S.msg:cena==='ergue'||cena==='mira'?`${P.pl[P.ev.who]?.n||''} aponta ${P.ev.shot?.at==='self'?'para si':'para '+(P.pl[P.ev.shot?.t]?.n||'')}`:P.ev.t;
        if(P.ph!=='pausa')GX.hud.text(x,falaT,l.fala[0],l.fala[1]-(ret?0:14),{size:P.ph==='roundEnd'||P.ph==='intro'?22:16,al:'center',col:now<S.msgT?'#ffd36b':'#f4ead6',max:W-(ret?40:300)});
        fila.draw(x);
        FX.caps.forEach(q=>capsula(x,q.x,q.y,q.real,q.r));
        if(now<FX.flash){x.fillStyle=`rgba(255,226,180,${(FX.flash-now)/300})`;x.fillRect(0,0,W,H)}
        if(cena==='mira'){x.fillStyle=`rgba(0,0,0,${.32*GX.sai(fila.k()*2)})`;x.fillRect(0,0,W,ret?l.meu[1]-26:l.meu[1]-14)}
        /* o seu lado */
        x.fillStyle='rgba(14,9,13,.86)';x.fillRect(0,ret?l.meu[1]-22:l.meu[1]-20,W,H);x.fillStyle=myTurn?'#ffd36b':'rgba(244,234,214,.16)';x.fillRect(0,ret?l.meu[1]-22:l.meu[1]-20,W,2);
        GX.hud.text(x,myTurn?'Sua vez':me2.n,l.meu[0],l.meu[1],{size:17,col:myTurn?'#ffd36b':'#f4ead6',max:ret?130:150});
        const mvx=ret?166:190;vidas(x,me2,mvx,l.meu[1]);lucidez(x,me2,mvx+me2.max*23+12,l.meu[1]);marcas(x,me2,mvx+me2.max*23+72,l.meu[1]);
        if(P.ph==='pausa'){const b1=l.bt[0],b2=l.bt[1],nW=P.wins[mySide],cy2=ret?640:340;
          GX.linhas(x,`Você venceu ${nW} rodadas. Sair agora guarda ${Math.round(premio(nW,S.passos||0,true)*gdMul38(C.diff))} Óbolos; seguir aumenta o prêmio, mas perder leva parte dele.`,24,ret?cy2:356,ret?W-48:390,{size:15,min:12});
          btn('segue',GX.botao(x,{X:b1[0],Y:b1[1],w:b1[2],h:b1[3],txt:'Seguir',sub:ret?'':'Q',col:'#e0453a'}),true);btn('sai',GX.botao(x,{X:b2[0],Y:b2[1],w:b2[2],h:b2[3],txt:'Sair com o prêmio',sub:ret?'':'E',cheio:true}),true);return}
        const [ix,iy,iw,ih,cols]=l.it;
        me2.items.forEach((k,i)=>{const X=ix+(i%cols)*(iw+(ret?12:4)),Y=iy+(i/cols|0)*(ih+6),sel=S.sel===i;
          btn('it'+i,GX.botao(x,{X,Y,w:iw,h:ih,sel,col:IT[k].c}),myTurn);x.globalAlpha=myTurn||sel?1:.6;GX.draw(x,itemImg(k),X+(ret?30:iw/2),Y+ih/2,{w:44,h:44});x.globalAlpha=1;
          if(ret)GX.linhas(x,IT[k].n.split(' ')[0],X+56,Y+ih/2-10,iw-58,{size:14,min:11});else GX.hud.text(x,String(i+1),X+6,Y+10,{size:11,col:'#cbbfd6',stroke:0})});
        if(!me2.items.length)GX.hud.text(x,P.round===1&&!inf?'Os itens chegam na fase 2.':'Sem itens nesta carga.',ix,iy+(ret?24:20),{size:14,col:'#cbbfd6',w:500,stroke:0});
        const si=S.sel>=0&&me2.items[S.sel]?IT[me2.items[S.sel]]:null;
        if(si){const w2=ret?W-24:396,Y=ret?l.meu[1]-92:l.meu[1]-76;x.fillStyle='#f4ead6';rr21(x,12,Y,w2,62,8);x.fill();GX.hud.text(x,si.n,24,Y+16,{size:15,col:'#1b1424'});GX.linhas(x,si.d+(myTurn?ret?' Toque de novo para usar.':' Enter ou outro clique usa.':''),24,Y+26,w2-24,{size:12.5,min:10.5,col:'#3a2d3f',lh:1.2,max:2})}
        const [b1,b2]=l.bt;
        btn('rival',GX.botao(x,{X:b1[0],Y:b1[1],w:b1[2],h:b1[3],txt:'Atirar no rival',sub:ret?'festim passa a vez':'Q · festim passa a vez',col:'#ff9a8a',cheio:myTurn,off:!myTurn,size:16}),myTurn);
        const pode=myTurn&&me2.lu>0;btn('self',GX.botao(x,{X:b2[0],Y:b2[1],w:b2[2],h:b2[3],txt:'Atirar em si',sub:me2.lu>0?(ret?'festim: joga de novo':'E · festim: de novo'):'sem Lucidez',col:'#a9d2ff',cheio:pode,off:!pode,size:16}),pode);
        if(!net&&(P.ph==='load'||P.ph==='intro'||P.ph==='roundEnd'))GX.hud.text(x,touch12()?'Toque para adiantar':'Espaço adianta',W-24,ret?l.meu[1]:l.meu[1],{size:12,al:'right',col:'#cbbfd6',w:500});
        if(P.ph==='turn'&&livre&&!P.over&&P.left<=3&&P.left>0&&!calm()){const k=Math.max(0,1-((now%[1,620,900,1200][P.left])/300));x.strokeStyle=`rgba(255,70,60,${.12+.3*k})`;x.lineWidth=8;x.strokeRect(4,4,W-8,H-8)}
      }};
    function endRoundForfeit(win){if(P.over)return;P.pl[1-win].hp=0;endRound(win)}
  }
  defineArcadeGame('buckshot',{name:'Roleta do Cartucho',short:'Roleta',ico:'🔫',status:'ready',make:buckshot,modes:['ai','pvp'],max:2,rec:false,unit:'fases',W:800,H:450,pad:'',
    desc:'Duelo de mesa sombria contra o Dealer Perseus (3 fases) ou contra outra pessoa. Real ou festim? Itens elementais viram o jogo.',
    rule:'A câmara é carregada com cartuchos Reais e de Festim embaralhados (você sabe quantos de cada). Atire no rival ou em si: um festim em si mantém sua vez, mas custa 1 de Lucidez. Zere o VT do rival para vencer a fase.',
    keys:'Q atira no rival · E atira em si · 1 a 6 escolhem um item · Enter usa · Espaço adianta',touch:'Toque num item para ler e toque de novo para usar',
    setup:{def:()=>({fm:'duelo'}),intro:o=>o._m==='pvp'?'Duelo 1v1 em 2 a 3 fases.':'Escolha como enfrentar o Dealer Perseus.',
      fields:o=>o&&o._m==='pvp'?[]:[{k:'fm',l:'Formato',opts:[{v:'duelo',n:'Três Fases',ico:'🔫'},{v:'inf',n:'Sobrevivência Infinita',ico:'♾️'}]}],
      fix:o=>{if(o._m==='pvp'||o.fm!=='inf')o.fm='duelo'},sum:o=>o.fm==='inf'?'Sem fim: seu VT atravessa as rodadas, o Dealer cresce e entram o Colete de Fé e o Café do Perseus.':'Toque num item para ler o que ele faz.'}});
  console.info('[Tulpa] Roleta do Cartucho carregada');
})();
