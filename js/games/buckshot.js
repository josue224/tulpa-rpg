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
  const W=800,H=450,TAU=Math.PI*2;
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
    const net=C.net,host=!net||C.host,me=C.me,pvp=net,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.diff));
    const info=u=>u==='~ai'?{n:'Dealer Perseus',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me));
    const inf=!pvp&&(C.room.opt||{}).fm==='inf';
    /* estado público (vai a todos) e privado (só o anfitrião) */
    const P={ph:'intro',round:0,wins:[0,0],pl:ids.map(u=>({u,n:info(u).n,hp:2,max:2,lu:3,items:[],cuff:false,saw:false})),turn:0,real:0,fake:0,left:0,ev:{id:0,t:'',k:''},t:Date.now(),over:false,peek:null,inf:inf?1:0};
    const G={shells:[],idx:0};
    const S={sel:-1,peekMine:null,key:null,pk:0,lupas:0,rw:null,anim:{id:-1,t:0},hover:-1,mirrored:false,msgT:0,msg:''};
    const rnd=()=>Math.random();
    const pick=a=>a[Math.floor(rnd()*a.length)];
    function ev(t,k,who){P.ev={id:P.ev.id+1,t,k:k||'',who:who==null?-1:who}}
    function pub(){return{ph:P.ph,round:P.round,wins:P.wins,pl:P.pl,turn:P.turn,real:P.real,fake:P.fake,left:P.left,ev:P.ev,over:P.over,peek:P.peek,t:Date.now(),tt:P.tt||0}}
    function bcast(){if(net&&C.host)C.send('tstate',{k:'st',s:pub()})}
    /* ---------- fluxo (só o anfitrião) ---------- */
    function startRound(){P.round++;const hp=HP[Math.min(2,P.round-1)];
      /* Sobrevivência: o seu VT atravessa as rodadas (+2); o Dealer volta cada vez mais forte */
      const hps=inf?[P.round===1?4:Math.min(5,P.pl[0].hp+2),Math.min(8,2+Math.floor(P.round/2))]:[hp,hp];
      P.pl.forEach((p,i)=>{p.hp=hps[i];p.max=inf&&i===0?5:hps[i];p.lu=3;p.items=[];p.cuff=false;p.saw=false;p.vest=false});P.turn=Math.floor(rnd()*2);P.ph='intro';P.t=Date.now();ev(inf?`Rodada ${P.round}: o Dealer tem ${hps[1]} VT.`:`Fase ${P.round}: ${hp} VT cada.`,'intro');
      setTimeout(()=>reload(true),2300);bcast()}
    function reload(first){
      const n=2+Math.floor(rnd()*6),real=1+Math.floor(rnd()*Math.min(n-1,4));G.shells=Array.from({length:n},(_,i)=>i<real?'R':'F');
      for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[G.shells[i],G.shells[j]]=[G.shells[j],G.shells[i]]}G.idx=0;
      P.real=real;P.fake=n-real;P.left=n;P.ph='load';P.t=Date.now();P.peek=null;
      const k=inf?Math.min(4,1+Math.ceil(P.round/3)):ITN[Math.min(2,P.round-1)];if(!first)P.pl.forEach(p=>{p.lu=Math.min(3,p.lu+1)});
      P.pl.forEach(p=>{for(let i=0;i<k&&p.items.length<MAXIT;i++)p.items.push(pick(inf?IKX:IK))});
      ev(`Câmara recarregada: ${real} Real${real>1?'is':''} e ${n-real} Festim${n-real>1?'s':''}.`,'load');
      setTimeout(()=>{P.ph='turn';P.t=Date.now();bcast();aiPlan()},2600);bcast()}
    function cur(){return G.shells[G.idx]}
    function advance(){G.idx++;P.left=G.shells.length-G.idx}
    function endRound(win){P.wins[win]++;P.ph='roundEnd';P.t=Date.now();const w=P.pl[win];ev(`${w.n} vence a fase!`,'win',win);
      if(win===mySide&&P.pl[mySide].hp===1){tally(q=>{q.nervos=1});C.achieve?.('bk_nervos')}
      const done=pvp?(P.wins[0]>=2||P.wins[1]>=2):inf?win!==mySide:(win===1||P.wins[0]>=3);
      if(inf&&win===mySide){tally(q=>{q.inf=Math.max(q.inf||0,P.wins[mySide])});if(P.wins[mySide]>=10)C.achieve?.('bk_infinito')}
      bcast();
      setTimeout(()=>{if(done)finish(win);else startRound()},2400)}
    function finish(win){if(P.over)return;P.over=true;P.ph='over';bcast();
      const w=P.pl[win],youWon=win===mySide;
      if(inf){const n=P.wins[mySide];
        S.rw={ob:Math.round(Math.min(90,4+n*6)*gdMul38(C.gd)),why:`${n} rodada${n===1?'':'s'} na Sobrevivência`};
        C.finish({title:`♾️ Você sobreviveu a ${n} rodada${n===1?'':'s'}`,rows:P.pl.map((p,i)=>({u:p.u,n:p.n,c:info(p.u).c,s:P.wins[i],w:i===mySide&&n>=3})).sort((a,b)=>b.s-a.s),unit:'rodadas',html:`<p>A Roleta só para quando o Dealer vence.</p>`});return}
      if(!pvp&&youWon){tally(q=>{q.dealer=1});C.achieve?.('bk_dealer')}
      S.rw={ob:Math.round((youWon?(pvp?26:30):6)*gdMul38(C.gd)),why:pvp?'duelo da Roleta':'Dealer Perseus'};
      C.finish({title:youWon?'🔫 Você sobreviveu à Roleta!':`🔫 ${w.n} venceu a Roleta`,rows:P.pl.map((p,i)=>({u:p.u,n:p.n,c:info(p.u).c,s:P.wins[i],w:i===win})).sort((a,b)=>b.s-a.s),unit:'fases',html:`<p>Fases vencidas: ${P.wins.join(' × ')}.</p>`})}
    function afterShot(){
      if(P.pl[0].hp<=0)return endRound(1);if(P.pl[1].hp<=0)return endRound(0);
      if(G.idx>=G.shells.length){P.ph='shot';bcast();setTimeout(()=>reload(false),1300);return}
      bcast();setTimeout(aiPlan,500)}
    function shoot(side,at){ /* at: 'rival'|'self' */
      const s=cur(),t=at==='self'?side:1-side,p=P.pl[side];
      if(at==='self'){if(p.lu<=0)return false}
      let dmg=0,vest=false;if(s==='R'){dmg=p.saw?2:1;if(P.pl[t].vest){P.pl[t].vest=false;vest=true;dmg=0}P.pl[t].hp=Math.max(0,P.pl[t].hp-dmg)}
      if(p.saw){p.saw=false;if(dmg===2&&side===mySide)tally(q=>{q.serra=1})}
      if(at==='self'&&s==='F'){p.lu=Math.max(0,p.lu-1)}
      advance();P.peek=null;
      const nm=P.pl[side].n;
      ev(`${nm} atira ${at==='self'?'em si':'em '+P.pl[t].n}: ${s==='R'?(vest?'REAL! O colete segurou.':'REAL! −'+dmg+' VT'):'festim.'}`,s==='R'?'real':'fake',side);
      P.shotId=(P.shotId||0)+1;
      /* turno: festim em si mantém; senão passa, respeitando a algema */
      let keep=(at==='self'&&s==='F');
      if(!keep){const o=1-side;if(P.pl[o].cuff){P.pl[o].cuff=false;ev(`${P.pl[o].n} está preso e perde a vez!`,'cuff',o);keep=true}else P.turn=o}
      P.ph='shot';P.t=Date.now();bcast();setTimeout(()=>{if(P.ph==='shot'){P.ph='turn';P.t=Date.now()}afterShot()},1250);return true}
    function useItem(side,i){const p=P.pl[side],k=p.items[i];if(!k)return false;const o=P.pl[1-side];
      if(k==='colete'&&p.vest)return false;if(k==='cafe'&&p.lu>=3)return false;if(k==='algema'&&o.cuff)return false;if(k==='tonico'&&p.hp>=p.max)return false;if(k==='serra'&&p.saw)return false;
      p.items.splice(i,1);
      if(k==='lupa'){P.peek=side;P.pk=(P.pk||0)+1;G.peeked=true;ev(`${p.n} usa a Lupa da Verdade.`,'item',side);if(side===mySide){S.lupas++;tally(q=>{q.lupa=Math.max(q.lupa||0,S.lupas)});if(S.lupas>=3)C.achieve?.('bk_lupa')}sendPeek(side)}
      else if(k==='colete'){p.vest=true;ev(`${p.n} veste o Colete de Fé.`,'item',side)}
      else if(k==='cafe'){p.lu=Math.min(3,p.lu+2);ev(`${p.n} toma o Café do Perseus: +2 Lucidez.`,'item',side)}
      else if(k==='algema'){o.cuff=true;ev(`${p.n} aplica o Selo de Inexistência: ${o.n} perde a próxima vez.`,'item',side)}
      else if(k==='serra'){p.saw=true;ev(`${p.n} serra o cano: o próximo tiro real dói em dobro.`,'item',side)}
      else if(k==='ejetor'){const s=cur();advance();ev(`${p.n} ejeta o cartucho: era ${s==='R'?'REAL':'Festim'}.`,'item',side);P.ejected=s;if(G.idx>=G.shells.length){bcast();setTimeout(()=>reload(false),1300);return true}}
      else if(k==='tonico'){p.hp=Math.min(p.max,p.hp+1);ev(`${p.n} bebe o Tônico da Natureza: +1 VT.`,'item',side)}
      else if(k==='espelho'){const was=cur();G.shells[G.idx]=was==='R'?'F':'R';ev(`${p.n} usa o Espelho de Ilusão: o cartucho foi invertido.`,'item',side);if(side===mySide&&was==='R'){S.mirrored=true}}
      bcast();return true}
    /* a Lupa responde só a quem a usou */
    function sendPeek(side){const u=P.pl[side].u;if(u==='~ai'){return}
      if(u===me){S.peekMine=cur();return}
      const key=S.keys&&S.keys[u];const msg=cur();
      if(key&&Box.ok())Box.seal(key,{c:msg,n:P.pk}).then(b=>C.send('tstate',{k:'pk',to:u,b})).catch(()=>{});
      else if(!Box.ok())C.send('tstate',{k:'pk',to:u,plain:msg,n:P.pk})}
    /* ---------- o Dealer ---------- */
    const K={known:null,at:-1};
    function aiPlan(){if(pvp||!host||P.over||P.ph!=='turn'||P.turn!==1)return;clearTimeout(S.aiT);S.aiT=setTimeout(aiAct,900+rnd()*700)}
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
        if(has('ejetor')>=0&&kn==='F'&&rl>0&&rnd()<.5){useItem(1,has('ejetor'));return}
        if(has('serra')>=0&&!me2.saw&&(kn==='R'||(!kn&&rl>=fl))){useItem(1,has('serra'));return aiPlan()}}
      const kn=(K.at===G.idx)?K.known:null;let at='rival';
      if(kn==='R')at='rival';else if(kn==='F')at=me2.lu>0?'self':'rival';else at=(fl>rl&&me2.lu>0&&rnd()<.5+gdi*.12)?'self':'rival';
      if(!kn&&rl===0)at=me2.lu>0?'self':'rival';
      shoot(1,at);K.at=-1}
    /* ---------- ações do jogador ---------- */
    function act(a,i){if(P.over||P.ph!=='turn')return;
      if(host){if(P.turn!==mySide)return;if(a==='rival'||a==='self'){if(a==='self'&&P.pl[mySide].lu<=0){note('Sem Lucidez para atirar em si.');fx5('error');return}shoot(mySide,a);S.sel=-1;fx5('click')}else if(a==='item'){if(!useItem(mySide,i))note('Esse item não pode ser usado agora.');else fx5('confirm');S.sel=-1;aiPlanSoon()}}
      else{if(P.turn!==mySide)return;C.send('tmove',{k:'act',a,i:i|0});S.sel=-1}}
    const aiPlanSoon=()=>{if(!pvp)aiPlan()};
    const note=t=>{S.msg=t;S.msgT=performance.now()+1800};
    /* ---------- rede ---------- */
    if(!host&&Box.ok())Box.pair().then(k=>{S.key=k;C.send('tmove',{k:'key',pub:k.pub})}).catch(()=>{});
    if(host){S.keys={};setTimeout(startRound,Math.max(0,C.t0-Date.now())+400)}
    /* ---------- efeitos (só na tela deste aparelho) ---------- */
    const FX={id:0,shells:[],beat:0,flash:0};
    const calm=()=>!!(GX.reduced&&GX.reduced());
    function watch(){
      const e=P.ev;if(!e||e.id===FX.id)return;const first=!FX.id;FX.id=e.id;if(first&&e.k!=='intro')return;
      const shot=e.k==='real'||e.k==='fake',eject=e.k==='item'&&/ejeta/.test(e.t);
      if(shot){
        const t=e.t.includes('em si')?e.who:1-e.who,ty=t===mySide?H-48:46;
        if(e.k==='real'){fx5('bkBang');GX.impact&&GX.impact(W/2,ty,{col:'#ff6a4a',force:1.7});if(!calm())FX.flash=performance.now()+220;
          if(e.who===mySide&&t!==mySide)GX.combo&&GX.combo(W/2,108,{key:'bk',window:60000,col:'#ffb347'});else if(t===mySide)GX.comboBreak&&GX.comboBreak('bk')}
        else fx5('bkClick')}
      if((shot||eject)&&!calm()){FX.shells.push({x:W/2,y:196,vx:(Math.random()<.5?-1:1)*(150+Math.random()*120),vy:-330,r:0,vr:(Math.random()-.5)*16,real:e.k==='real'||(eject&&/REAL/.test(e.t)),t:0});setTimeout(()=>fx5('bkShell'),380)}
      if(e.k==='load')fx5('bkShell');
    }
    function beat(){
      if(P.over||P.ph!=='turn'||P.left>3||!P.left)return;const now=performance.now();if(now<FX.beat)return;
      FX.beat=now+[0,520,760,1040][P.left];fx5('bkBeat');
    }
    /* ---------- desenho ---------- */
    const BTN=[];function btn(id,x,y,w,h,label,col,on,sub){BTN.push({id,x,y,w,h,on});return{x,y,w,h,label,col,on,sub}}
    function drawBtn(x,b,hover){x.fillStyle=b.on?GX.rgba(b.col,hover?.55:.35):'rgba(255,255,255,.07)';rr21(x,b.x,b.y,b.w,b.h,9);x.fill();x.strokeStyle=b.on?b.col:'rgba(255,255,255,.2)';x.lineWidth=2;x.stroke();
      GX.hud.text(x,b.label,b.x+b.w/2,b.y+b.h/2-(b.sub?7:0),{size:15,al:'center',col:b.on?'#fff':'#8d86a0',w:700,max:b.w-10});if(b.sub)GX.hud.text(x,b.sub,b.x+b.w/2,b.y+b.h/2+11,{size:11,al:'center',col:b.on?'#e8e2f4':'#7a7490',max:b.w-8})}
    return{
      g60intro:{title:'Roleta do Cartucho',sub:pvp?'Duelo 1v1':'Contra o Dealer Perseus',acc:'#d24141'},
      state:()=>P,reward:()=>S.rw,
      next(){return net?null:{opt:{},label:'Nova mesa'}},
      key(code,down){if(!down)return;
        if(code==='KeyQ'||code==='ArrowUp')act('rival');else if(code==='KeyE'||code==='ArrowDown')act('self');
        else if(/^Digit[1-6]$/.test(code)){const i=+code.slice(5)-1;if(P.pl[mySide].items[i])S.sel=S.sel===i?-1:i}
        else if(code==='Enter'&&S.sel>=0)act('item',S.sel)},
      ptr(t,x,y){
        if(t==='move'){S.hover=BTN.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);return}
        if(t!=='down')return;const b=BTN.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);if(!b||!b.on)return;
        if(b.id==='rival')act('rival');else if(b.id==='self')act('self');else if(b.id==='use')act('item',S.sel);
        else if(b.id.startsWith('it')){const i=+b.id.slice(2);S.sel=S.sel===i?-1:i;fx5('click')}},
      step(dt){const me2=P.pl[mySide];watch();beat();
        FX.shells=FX.shells.filter(q=>{q.t+=dt;q.vy+=900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.vr*dt;return q.t<1.4});
        if(net&&C.host&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        C.hud(GX.chips([{icon:'coracao',label:'Seu VT',value:me2.hp+'/'+me2.max,tone:me2.hp<=1?'bad':'ok'},{icon:'espiral',label:'Lucidez',value:me2.lu+'/3'},{icon:'caveira',label:'Rival',value:P.pl[1-mySide].hp+'/'+P.pl[1-mySide].max},{icon:'trofeu',label:P.inf?'Rodadas':'Fases',value:P.inf?P.wins[mySide]:P.wins[mySide]+'×'+P.wins[1-mySide]}]));
        if(host&&P.peek!==mySide&&!(net&&false))S.peekMine=null;
        if(P.peek===mySide&&S.peekMine==null&&P.ph==='turn'&&host)S.peekMine=cur()},
      msg(p){
        if(host&&p.t==='tmove'&&C.players.some(q=>q.u===p.from)){const side=ids.indexOf(p.from);
          if(p.k==='key'&&Box.valid(p.pub)){S.keys[p.from]={kty:'RSA',n:p.pub.n,e:p.pub.e}}
          else if(p.k==='act'&&side===P.turn&&P.ph==='turn'){const a=p.a;if(a==='rival'||a==='self'){if(a==='self'&&P.pl[side].lu<=0)return;shoot(side,a)}else if(a==='item'){useItem(side,p.i|0)}}}
        if(!host&&p.t==='tstate'&&p.from===C.room.host){
          if(p.k==='st'&&p.s){const prevShot=P.shotId;Object.assign(P,p.s);if(P.pk!==undefined&&p.s.peek==null)S.peekMine=null;
            if(P.over&&!S.done){S.done=true}}
          else if(p.k==='pk'&&p.to===me&&S.key){if(p.b)Box.open(S.key.priv,p.b).then(o=>{if(o&&(o.c==='R'||o.c==='F'))S.peekMine=o.c}).catch(()=>{});else if(p.plain==='R'||p.plain==='F')S.peekMine=p.plain}}},
      left(u){if(!host||P.over)return;const i=ids.indexOf(u);if(i<0)return;P.pl[i].hp=0;endRoundForfeit(1-i)},
      draw(x){
        BTN.length=0;const now=performance.now(),me2=P.pl[mySide],op=P.pl[1-mySide],myTurn=P.ph==='turn'&&P.turn===mySide&&!P.over;
        const bg=x.createRadialGradient(W/2,H*.45,40,W/2,H/2,W*.7);bg.addColorStop(0,'#2a1514');bg.addColorStop(1,'#0a0607');x.fillStyle=bg;x.fillRect(0,0,W,H);
        GX.glow(x,W/2,150,200,'#d24141',.07);
        /* rival */
        const panel=(p,y,mine)=>{x.fillStyle='rgba(0,0,0,.4)';rr21(x,10,y,W-20,76,10);x.fill();x.strokeStyle=P.turn===P.pl.indexOf(p)&&P.ph==='turn'?'#ffd36b':'rgba(255,255,255,.18)';x.lineWidth=2;x.stroke();
          const cc=info(p.u).c;if(cc>=0)mgCat(x,cc,46,y+38,56,'');else{x.font='40px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('🐱',46,y+38)}
          GX.hud.text(x,p.n+(p.cuff?'  ⛓':'')+(p.saw?'  🪚':'')+(p.vest?'  🦺':''),84,y+16,{size:15,col:'#fff',w:700,max:240});
          for(let i=0;i<p.max;i++){x.font='20px system-ui,"Segoe UI Emoji"';x.textAlign='left';x.fillStyle='#fff';x.globalAlpha=i<p.hp?1:.22;x.fillText('❤',84+i*24,y+42);x.globalAlpha=1}
          for(let i=0;i<3;i++){x.fillStyle=i<p.lu?'#7fd0ff':'rgba(255,255,255,.14)';x.beginPath();x.arc(94+i*18,y+62,5,0,TAU);x.fill()}GX.hud.text(x,'Lucidez',152,y+62,{size:10,col:'#cbbfe0'});
          p.items.forEach((k,i)=>{const bx=330+i*70,it=IT[k];
            if(mine){const b=btn('it'+i,bx,y+8,62,60,it.g,it.c,myTurn);x.fillStyle=S.sel===i?GX.rgba(it.c,.5):GX.rgba(it.c,.2);rr21(x,bx,y+8,62,60,9);x.fill();x.strokeStyle=S.sel===i?'#fff':it.c;x.lineWidth=S.sel===i?3:1.5;x.stroke();
              x.font='28px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(it.g,bx+31,y+30);GX.hud.text(x,(i+1)+'',bx+6,y+16,{size:11,col:'#cbbfe0'});GX.hud.text(x,it.n.split(' ')[0],bx+31,y+58,{size:10,al:'center',col:'#fff',max:58})}
            else{x.fillStyle=GX.rgba(it.c,.2);rr21(x,bx,y+14,52,48,8);x.fill();x.strokeStyle=it.c;x.lineWidth=1.5;x.stroke();x.font='24px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(it.g,bx+26,y+39)}})};
        panel(op,8,false);panel(me2,H-86,true);
        /* mesa e câmara */
        x.fillStyle='rgba(60,30,24,.7)';rr21(x,70,100,W-140,230,18);x.fill();x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=2;x.stroke();
        const n=P.real+P.fake;const left=P.left;
        GX.hud.text(x,P.inf?'♾ Sobrevivência · rodada '+P.round:P.ph==='intro'?'FASE '+P.round:'Fase '+P.round+' · '+(pvp?'1v1':'Dealer Perseus'),W/2,122,{size:16,al:'center',col:'#ffd36b',w:800});
        if(P.ph==='load'||P.ph==='intro'){const t=Math.min(1,(Date.now()-P.t)/700);GX.hud.text(x,P.ph==='intro'?'Prepare-se…':'A câmara foi carregada:',W/2,158,{size:15,al:'center',col:'#f4ead6'});
          const row=(c,l,k,xc)=>{const age=(Date.now()-P.t)/1000;for(let i=0;i<k;i++){const a=calm()?t:Math.max(0,Math.min(1,(age-i*.12)/.25));x.fillStyle=c;x.globalAlpha=a;rr21(x,xc+i*26-k*13,176-(1-a)*34,20,48,5);x.fill();x.fillStyle='#cfae5c';rr21(x,xc+i*26-k*13,176-(1-a)*34,20,12,5);x.fill()}x.globalAlpha=1;GX.hud.text(x,k+' '+l,xc,244,{size:15,al:'center',col:'#fff',w:700})};
          if(P.ph==='load'){row('#e0453a',P.real===1?'Real':'Reais',P.real,W/2-120);row('#4a8fd6',P.fake===1?'Festim':'Festins',P.fake,W/2+120)}}
        else{GX.hud.text(x,`${left} cartucho${left===1?'':'s'} na câmara`,W/2,152,{size:14,al:'center',col:'#cbbfe0'});
          for(let i=0;i<n;i++){const k=n-left;const used=i<k;x.fillStyle=used?'rgba(255,255,255,.12)':'#8a7a5a';rr21(x,W/2-n*15+i*30,170,22,50,6);x.fill();if(!used){x.fillStyle='#cfae5c';rr21(x,W/2-n*15+i*30,170,22,14,5);x.fill();GX.hud.text(x,'?',W/2-n*15+i*30+11,204,{size:18,al:'center',col:'#2a1a10',w:800})}}
          if(S.peekMine&&P.peek===mySide)GX.hud.text(x,'🔍 O cartucho atual é '+(S.peekMine==='R'?'REAL':'FESTIM'),W/2,244,{size:16,al:'center',col:S.peekMine==='R'?'#ff8a7a':'#8fc8ff',w:800})}
        /* evento */
        GX.hud.text(x,P.ev.t,W/2,284,{size:15,al:'center',col:P.ev.k==='real'?'#ff8a7a':P.ev.k==='fake'?'#8fc8ff':'#f4ead6',w:700,max:W-180});
        if(P.ph==='shot'&&P.ev.k==='real'&&now%400<260&&!(GX.reduced&&GX.reduced())){x.fillStyle='rgba(255,60,40,.12)';x.fillRect(0,0,W,H)}
        if(now<S.msgT)GX.hud.text(x,S.msg,W/2,308,{size:13,al:'center',col:'#ffd36b'});
        /* cápsulas ejetadas e clarão do tiro */
        FX.shells.forEach(q=>{x.save();x.translate(q.x,q.y);x.rotate(q.r);x.fillStyle=q.real?'#e0453a':'#4a8fd6';rr21(x,-8,-17,16,34,4);x.fill();x.fillStyle='#cfae5c';x.fillRect(-8,8,16,9);x.restore()});
        if(now<FX.flash){x.fillStyle=`rgba(255,220,170,${(FX.flash-now)/520})`;x.fillRect(0,0,W,H)}
        if(P.ph==='turn'&&!P.over&&P.left<=3&&P.left>0){const k=calm()?.5:Math.max(0,1-((now%[1,520,760,1040][P.left])/260));x.strokeStyle=`rgba(255,70,60,${.15+.35*k})`;x.lineWidth=10;x.strokeRect(5,5,W-10,H-10)}
        /* ações */
        if(!P.over&&P.ph!=='roundEnd'){
          const can=myTurn;
          drawBtn(x,btn('rival',100,332,280,46,'Atirar no rival '+'🎯',IT.lupa.c,can,'(Q) Real fere · festim passa a vez'),'#d24141'?false:false);
          drawBtn(x,btn('self',420,332,280,46,'Atirar em si 🌀','#5aa7e8',can&&me2.lu>0,me2.lu>0?'(E) Festim = joga de novo (−1 Lucidez)':'Sem Lucidez'),false);
          const sel=S.sel>=0&&me2.items[S.sel]?IT[me2.items[S.sel]]:null;
          if(sel){GX.hud.text(x,sel.g+' '+sel.n+': '+sel.d,W/2,398,{size:13,al:'center',col:'#f4ead6',max:W-250});drawBtn(x,btn('use',W-140,388,120,28,'Usar item',sel.c,myTurn),false)}
          else GX.hud.text(x,myTurn?'Sua vez: atire ou escolha um item (1–6).':(P.ph==='turn'?'Vez de '+P.pl[P.turn].n+'…':''),W/2,398,{size:13,al:'center',col:'#cbbfe0'})}
        else if(P.ph==='roundEnd')GX.hud.text(x,P.ev.t,W/2,360,{size:22,al:'center',col:'#ffd36b',w:800});
        GX.vignette&&GX.vignette(x,W,H,{a:.4});
      }};
    function endRoundForfeit(win){if(P.over)return;P.pl[1-win].hp=0;endRound(win)}
  }
  defineArcadeGame('buckshot',{name:'Roleta do Cartucho',short:'Roleta',ico:'🔫',status:'ready',make:buckshot,modes:['ai','pvp'],max:2,rec:false,unit:'fases',W,H,pad:'',
    desc:'Duelo de mesa sombria contra o Dealer Perseus (3 fases) ou contra outra pessoa. Real ou festim? Itens elementais viram o jogo.',
    rule:'A câmara é carregada com cartuchos Reais e de Festim embaralhados (você sabe quantos de cada). Atire no rival ou em si: um festim em si mantém sua vez, mas custa 1 de Lucidez. Zere o VT do rival para vencer a fase.',
    keys:'Q atira no rival · E atira em si · 1 a 6 escolhem um item · Enter usa',touch:'Toque nos botões e nos itens',
    setup:{def:()=>({fm:'duelo'}),intro:o=>o._m==='pvp'?'Duelo 1v1 em 2 a 3 fases.':'Escolha como enfrentar o Dealer Perseus.',
      fields:o=>o&&o._m==='pvp'?[]:[{k:'fm',l:'Formato',opts:[{v:'duelo',n:'Três Fases',ico:'🔫'},{v:'inf',n:'Sobrevivência Infinita',ico:'♾️'}]}],
      fix:o=>{if(o._m==='pvp'||o.fm!=='inf')o.fm='duelo'},sum:o=>o.fm==='inf'?'Sem fim: seu VT atravessa as rodadas, o Dealer cresce e entram o Colete de Fé e o Café do Perseus.':'Os itens têm a descrição na própria mesa.'}});
  console.info('[Tulpa] Roleta do Cartucho carregada');
})();
