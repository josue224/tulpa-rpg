/* ===================================================================
   TULPA · ARCADE · 🂱 21 DA INTERFERÊNCIA (id: vinteum)
   Sob demanda (js/60d). IIFE, sem globais. Duelo de 21 com baralho único
   de 1 a 11 e Cartas de Interferência. Contra o Perseus ou 1v1 (inclusive
   Mesa PvP da Casa, que cuida do lance). O anfitrião guarda o baralho e é
   o único que chama C.finish; a carta fechada, a mão de Interferência e a
   carta espiada de cada um viajam cifradas só para o dono.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcVinteum)return;window.__arcVinteum=true;
  const W=480,H=640,TAU=Math.PI*2,SAN=6,ROUNDS=7,MAXIT=5;
  const IT={
    peek:{n:'Espiar',g:'👁',c:'#e8b83c',d:'Veja a próxima carta do baralho. Só você.'},
    swap:{n:'Trocar',g:'🔁',c:'#9fe0b8',d:'Devolve sua última carta aberta e compra outra.'},
    shield:{n:'Escudo',g:'🛡',c:'#7fd0ff',d:'Se você estourar nesta rodada, sua última carta não conta.'},
    force:{n:'Forçar',g:'👉',c:'#ff8a5c',d:'O rival compra uma carta, mesmo que tenha parado.'},
    double:{n:'Tensão Dupla',g:'⚡',c:'#d070ff',d:'A rodada passa a valer 2 de Sanidade.'}};
  const IK=Object.keys(IT);
  const NEW=[['vt_vitoria','🂱','Vinte e Um','Vença uma partida do 21 da Interferência.'],['vt_exato','🎯','Na Marca','Vença uma rodada com exatamente 21.'],
    ['vt_forca','👉','Empurrão','Faça o rival estourar com a carta Forçar.'],['vt_intacto','🧠','Sem Um Arranhão','Vença sem perder Sanidade.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().vt||{};
  Object.assign(PROG20,{vt_vitoria:()=>[pg().win?1:0,1],vt_exato:()=>[pg().ex?1:0,1],vt_forca:()=>[pg().fc?1:0,1],vt_intacto:()=>[pg().int?1:0,1]});
  const tally=f=>progPut38(q=>{q.vt=q.vt||{};f(q.vt)});
  S5.vtCard=t=>{n5(t,.08,{freq:2600,to:900,gain:.14,wet:.2});o5('triangle',420,t+.05,.07,{gain:.025,wet:.2})};
  S5.vtPower=t=>{o5('sawtooth',220,t,.25,{to:880,gain:.04,wet:.6});o5('sine',1320,t+.12,.25,{gain:.035,wet:.7})};
  /* caixa cifrada mínima (a mesma ideia do Blackjack) */
  const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const RSA={name:'RSA-OAEP',hash:'SHA-256'};
  const Box={ok:()=>!!(window.crypto&&crypto.subtle),
    async pair(){const k=await crypto.subtle.generateKey({...RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt']);const j=await crypto.subtle.exportKey('jwk',k.publicKey);return{priv:k.privateKey,pub:{kty:j.kty,n:j.n,e:j.e}}},
    valid:p=>!!p&&p.kty==='RSA'&&typeof p.n==='string'&&p.n.length<800&&typeof p.e==='string'&&p.e.length<12,
    async seal(pub,obj){const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:pub.n,e:pub.e,alg:'RSA-OAEP-256'},RSA,false,['encrypt']);const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));
      const d=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,new TextEncoder().encode(JSON.stringify(obj)));const k=await crypto.subtle.encrypt({name:'RSA-OAEP'},key,await crypto.subtle.exportKey('raw',aes));return{k:b64(k),iv:b64(iv),d:b64(d)}},
    async open(priv,b){if(!b||typeof b.k!=='string'||typeof b.d!=='string'||typeof b.iv!=='string'||b.k.length>600||b.d.length>4000)throw new Error('caixa');const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},priv,unb64(b.k));
      const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(b.iv)},aes,unb64(b.d))))}};
  const soma=a=>a.reduce((s,v)=>s+v,0);

  function vinteum(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#c9972a'});
    const net=C.net,host=!net||C.host,me=C.me,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.diff));
    const ids=net?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const info=u=>u==='~ai'?{n:'Perseus · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const rnd=Math.random;
    /* público */
    const P={ph:'wait',round:0,turn:0,hp:[SAN,SAN],up:[[],[]],stand:[false,false],shield:[false,false],stake:1,ni:[0,0],nd:11,show:null,ev:{id:0,t:'Aguardando…'},over:false,lost:[0,0]};
    /* só o anfitrião */
    const G={deck:[],hid:[0,0],it:[[],[]],pk:[0,0],forced:[false,false]};
    /* só deste aparelho */
    const S={hid:0,it:[],pk:0,sel:-1,key:null,keys:{},rw:null,msg:'',msgT:0,aiT:0,nextT:0,wait:false,seq:0,got:0,done:false,seen:0};
    const ev=(t,k)=>{P.ev={id:P.ev.id+1,t,k:k||''}};
    const total=s=>G.hid[s]+soma(P.up[s]);
    function draw1(){if(!G.deck.length){const used=new Set([...G.hid,...P.up[0],...P.up[1]]);G.deck=shuffle([1,2,3,4,5,6,7,8,9,10,11].filter(v=>!used.has(v)))}return G.deck.pop()||1}
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
    function sync(){
      P.ni=[G.it[0].length,G.it[1].length];P.nd=G.deck.length;
      const mine=mySide;S.hid=G.hid[mine];S.it=G.it[mine].slice();S.pk=G.pk[mine];
      if(!net)return;
      C.send('tstate',{k:'st',s:P});
      const u=ids[1],key=S.keys[u];const body={h:G.hid[1],it:G.it[1],pk:G.pk[1],q:++S.seq};
      if(u==='~ai')return;
      if(key&&Box.ok())Box.seal(key,body).then(b=>C.send('tstate',{k:'pv',to:u,b})).catch(()=>{});
      else if(!Box.ok())C.send('tstate',{k:'pv',to:u,plain:body});
    }
    function round(){
      P.round++;G.deck=shuffle([1,2,3,4,5,6,7,8,9,10,11]);G.hid=[0,0];P.up=[[],[]];
      for(let s=0;s<2;s++){G.hid[s]=G.deck.pop();P.up[s]=[G.deck.pop()];G.pk[s]=0;if(G.it[s].length<MAXIT)G.it[s].push(IK[Math.floor(rnd()*IK.length)])}
      G.forced=[false,false];P.stand=[false,false];P.shield=[false,false];P.stake=1;P.show=null;P.turn=(P.round-1)%2;P.ph='play';
      ev(`Rodada ${P.round}: chegue o mais perto de 21.`,'new');S.aiT=performance.now()+1100;sync();
    }
    function pass(side){const o=1-side;if(!P.stand[o])P.turn=o;else if(!P.stand[side])P.turn=side;else return showdown();S.aiT=performance.now()+900;sync()}
    function showdown(){
      const t=[total(0),total(1)],cut=[false,false];
      for(let s=0;s<2;s++)if(t[s]>21&&P.shield[s]&&P.up[s].length){t[s]-=P.up[s][P.up[s].length-1];cut[s]=true}
      let win=-1;
      const a=t[0]<=21,b=t[1]<=21;
      if(a&&b)win=t[0]===t[1]?-1:t[0]>t[1]?0:1;else if(a)win=0;else if(b)win=1;else win=t[0]===t[1]?-1:t[0]<t[1]?0:1;
      P.show={h:[G.hid[0],G.hid[1]],t,win,cut};
      if(win>=0){const l=1-win;P.hp[l]=Math.max(0,P.hp[l]-P.stake);P.lost[l]+=P.stake;
        if(win===mySide&&t[win]===21){tally(q=>{q.ex=1});C.achieve?.('vt_exato')}
        if(win===mySide&&G.forced[l]&&t[l]>21){tally(q=>{q.fc=1});C.achieve?.('vt_forca')}}
      P.ph='show';ev(win<0?'Empate: ninguém perde Sanidade.':`${info(ids[win]).n} vence a rodada (−${P.stake} 🧠).`,'show');
      S.nextT=performance.now()+3600;sync();
    }
    function finish(win,why){
      if(P.over||!host)return;P.over=true;P.ph='over';
      const youWon=win===mySide;
      if(youWon){tally(q=>{q.win=1});C.achieve?.('vt_vitoria');if(!P.lost[mySide]){tally(q=>{q.int=1});C.achieve?.('vt_intacto')}}
      S.rw={ob:Math.round((win<0?5:youWon?(net?22:14+gdi*4):4)*gdMul38(C.gd)),why:'21 da Interferência'};
      sync();
      C.finish({title:win<0?'🂱 Empate na mesa':youWon?'🂱 A interferência é sua!':`🂱 ${info(ids[win]).n} venceu`,rows:ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:P.hp[i],w:i===win})).sort((a,b)=>b.s-a.s),unit:'sanidade',html:`<p>${esc(why)}</p>`});
    }
    function next(){
      if(P.over)return;
      const dead=P.hp[0]<=0||P.hp[1]<=0,last=P.round>=ROUNDS&&P.hp[0]!==P.hp[1];
      if(dead||last||P.round>=ROUNDS+3)return finish(P.hp[0]===P.hp[1]?-1:P.hp[0]>P.hp[1]?0:1,dead?'A Sanidade acabou.':`Fim das ${P.round} rodadas.`);
      round();
    }
    /* ação já conferida do lado "side" */
    function act(side,a,i){
      if(P.over||P.ph!=='play'||P.turn!==side)return false;const o=1-side;
      if(a==='hit'){if(total(side)>=21&&!(P.shield[side]))return false;P.up[side].push(draw1());ev(`${info(ids[side]).n} compra uma carta.`,'card');pass(side);return true}
      if(a==='stand'){P.stand[side]=true;ev(`${info(ids[side]).n} para.`,'stand');pass(side);return true}
      if(a==='item'){
        const k=G.it[side][i];if(!k)return false;
        if(k==='shield'&&P.shield[side])return false;if(k==='double'&&P.stake>=2)return false;if(k==='swap'&&!P.up[side].length)return false;
        G.it[side].splice(i,1);
        if(k==='peek'){if(!G.deck.length){G.deck.push(draw1())}G.pk[side]=G.deck[G.deck.length-1]}
        else if(k==='swap'){const back=P.up[side].pop();const v=draw1();P.up[side].push(v);G.deck.unshift(back);G.pk=[0,0]}
        else if(k==='shield')P.shield[side]=true;
        else if(k==='force'){P.up[o].push(draw1());G.forced[o]=true;G.pk=[0,0]}
        else if(k==='double')P.stake=2;
        ev(`${info(ids[side]).n} usa ${IT[k].n}.`,'item');sync();return true}
      return false;
    }
    /* o Perseus joga só com o que um jogador veria: a mão dele, o que espiou e as cartas abertas */
    function ai(){
      if(net||P.over||P.ph!=='play'||P.turn!==1||performance.now()<S.aiT)return;
      S.aiT=performance.now()+850;
      const t=total(1),it=G.it[1],has=k=>it.indexOf(k),seen=soma(P.up[0]),smart=rnd()<[.4,.7,.9,1][gdi];
      if(smart){
        if(t>21&&has('swap')>=0){act(1,'item',has('swap'));return}
        if(t>21&&has('shield')>=0&&!P.shield[1]){act(1,'item',has('shield'));return}
        if(t>=14&&t<20&&has('peek')>=0&&!G.pk[1]){act(1,'item',has('peek'));return}
        if(t>=19&&t<=21&&has('double')>=0&&P.stake<2){act(1,'item',has('double'));return}
        if(t>=18&&t<=21&&seen>=11&&has('force')>=0&&rnd()<.7){act(1,'item',has('force'));return}
      }
      let hit=t<[15,16,17,17][gdi];
      if(G.pk[1]&&smart)hit=t+G.pk[1]<=21&&t<21;
      if(t<=11)hit=true;
      if(!act(1,hit?'hit':'stand'))act(1,'stand');
    }
    function use(a,i){
      if(P.over||P.ph!=='play')return;
      if(P.turn!==mySide){S.msg='Aguarde a sua vez.';S.msgT=performance.now()+1500;return}
      if(host){if(!act(mySide,a,i)){S.msg=a==='hit'?'Você já está em 21 ou mais: pare.':'Essa carta não pode ser usada agora.';S.msgT=performance.now()+1800;fx5('error')}else S.sel=-1}
      else{C.send('tmove',{k:'act',a,i:i|0});S.sel=-1}
    }
    /* uma partida restaurada pelo Guarda-Memória não é redistribuída */
    if(host){setTimeout(()=>{if(!P.over&&!S.restored&&MG.g===api)round()},Math.max(0,C.t0-Date.now())+300)}
    else if(Box.ok())Box.pair().then(k=>{S.key=k;C.send('tmove',{k:'key',pub:k.pub})}).catch(()=>{});

    /* ---------- desenho ---------- */
    const BTN=[];
    function card(x,X,Y,v,{back=false,mine=false,dim=false}={}){
      x.save();if(dim)x.globalAlpha=.4;
      x.fillStyle=back?'#3a1d2c':'#f3ead2';rr21(x,X,Y,58,84,8);x.fill();x.strokeStyle=mine?'#ffd36b':'#8a6a3e';x.lineWidth=mine?3:2;x.stroke();
      if(back){x.strokeStyle='rgba(255,210,160,.3)';x.beginPath();x.arc(X+29,Y+42,17,0,TAU);x.stroke();GX.hud.text(x,'?',X+29,Y+43,{size:26,al:'center',col:'#e8c89a',w:900})}
      else{GX.hud.text(x,String(v),X+29,Y+44,{size:30,al:'center',col:'#2a1a10',w:900});GX.hud.text(x,String(v),X+9,Y+13,{size:11,col:'#7a5a3a'})}
      x.restore();
    }
    function hand(x,side,Y){
      const mine=side===mySide,show=P.show,list=P.up[side];
      const hidden=show?show.h[side]:mine?S.hid:null,n=list.length+1,step=Math.min(66,390/Math.max(1,n));
      const X0=W/2-((n-1)*step+58)/2;
      card(x,X0,Y,hidden,{back:hidden==null||!hidden,mine});
      list.forEach((v,i)=>card(x,X0+(i+1)*step,Y,v,{dim:show&&show.cut[side]&&i===list.length-1}));
      const known=show?show.t[side]:mine&&S.hid?S.hid+soma(list):null;
      GX.hud.text(x,known==null?'? + '+soma(list):String(known)+(known>21?' · estourou':''),W/2,Y+101,{size:17,al:'center',col:known>21?'#ff8a7a':known===21?'#8fe4a0':'#fff',w:900});
    }
    function button(x,id,X,Y,w,h,label,on,col){
      BTN.push({id,x:X,y:Y,w,h,on});
      x.fillStyle=on?GX.rgba(col,.34):'rgba(255,255,255,.06)';rr21(x,X,Y,w,h,10);x.fill();x.strokeStyle=on?col:'rgba(255,255,255,.2)';x.lineWidth=2;x.stroke();
      GX.hud.text(x,label,X+w/2,Y+h/2,{size:17,al:'center',col:on?'#fff':'#8d86a0',w:800,max:w-8});
    }
    function drawAll(x){
      BTN.length=0;const now=performance.now(),mine=P.turn===mySide&&P.ph==='play'&&!P.over;
      const bg=x.createRadialGradient(W/2,H*.42,40,W/2,H/2,W);bg.addColorStop(0,'#1d3a2c');bg.addColorStop(1,'#0a120e');x.fillStyle=bg;x.fillRect(0,0,W,H);
      const who=(side,Y)=>{const i=info(ids[side]);if(i.c>=0&&typeof mgCat==='function')mgCat(x,i.c,30,Y,34,'');else{x.font='24px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('🐱',30,Y)}
        GX.hud.text(x,i.n+(P.stand[side]&&P.ph==='play'?' · parou':'')+(P.shield[side]?' 🛡':''),54,Y,{size:14,col:P.turn===side&&P.ph==='play'?'#ffd36b':'#e8f2ea',w:800,max:240});
        GX.hud.text(x,'🧠'.repeat(P.hp[side])||'—',W-10,Y,{size:15,al:'right'})};
      who(foe,24);hand(x,foe,44);
      GX.hud.text(x,`${P.ni[foe]} carta(s) de Interferência · ${P.nd} no baralho`,W/2,170,{size:11,al:'center',col:'#9fc0ac'});
      x.fillStyle='rgba(0,0,0,.35)';rr21(x,14,184,W-28,64,12);x.fill();
      GX.hud.text(x,P.ev.t,W/2,204,{size:14,al:'center',col:'#f4ead6',w:700,max:W-50});
      GX.hud.text(x,(P.stake>1?'⚡ Rodada vale 2':'Rodada vale 1')+(S.pk&&P.ph==='play'?' · próxima carta: '+S.pk:''),W/2,229,{size:13,al:'center',col:P.stake>1?'#d9a0ff':S.pk?'#ffd36b':'#9fc0ac',max:W-50});
      who(mySide,272);hand(x,mySide,292);
      /* mão de Interferência */
      S.it.forEach((k,i)=>{const X=W/2-(S.it.length*92-4)/2+i*92,it=IT[k]||IT.peek,sel=S.sel===i;BTN.push({id:'i'+i,x:X,y:412,w:88,h:76,on:true});
        x.fillStyle=sel?GX.rgba(it.c,.45):GX.rgba(it.c,.16);rr21(x,X,412,88,76,10);x.fill();x.strokeStyle=sel?'#fff':it.c;x.lineWidth=sel?3:1.5;x.stroke();
        x.font='28px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(it.g,X+44,440);GX.hud.text(x,it.n,X+44,474,{size:11,al:'center',col:'#fff',w:700,max:82})});
      const sel=S.sel>=0&&S.it[S.sel]?IT[S.it[S.sel]]:null;
      GX.hud.text(x,sel?sel.d:S.it.length?'Toque numa Interferência para ler; toque de novo para usar.':'Sem cartas de Interferência.',W/2,508,{size:12,al:'center',col:sel?'#fff':'#9fc0ac',max:W-24});
      button(x,'hit',14,528,222,58,'Comprar (H)',mine,'#5aa7e8');button(x,'stand',244,528,222,58,'Parar (S)',mine,'#e8b83c');
      GX.hud.text(x,now<S.msgT?S.msg:P.ph==='show'?'Próxima rodada…':mine?'Sua vez.':P.ph==='play'?'Vez de '+info(ids[P.turn]).n:'',W/2,610,{size:13,al:'center',col:now<S.msgT?'#ffd36b':'#cfe4d8',max:W-24});
      GX.vignette&&GX.vignette(x,W,H,{a:.35});
    }
    var api={
      g60intro:{title:'21 da Interferência',sub:net?'Duelo 1v1':'Contra o Perseus',acc:'#c9972a'},
      state:()=>P,reward:()=>S.rw,
      next(){return net?null:{opt:{},label:'Nova mesa'}},
      key(code,down){if(!down)return;
        if(code==='KeyH'||code==='ArrowUp')use('hit');else if(code==='KeyS'||code==='ArrowDown')use('stand');
        else if(/^Digit[1-5]$/.test(code)){const i=+code.slice(5)-1;if(S.it[i])S.sel=S.sel===i?-1:i}
        else if(code==='Enter'&&S.sel>=0)use('item',S.sel)},
      ptr(t,x,y){if(t!=='down')return;const b=BTN.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(!b||!b.on)return;
        if(b.id==='hit'||b.id==='stand')use(b.id);else{const i=+b.id.slice(1);if(S.sel===i)use('item',i);else{S.sel=i;fx5('click')}}},
      step(){
        const now=performance.now();
        if(host){ai();if(P.ph==='show'&&now>S.nextT)next();if(net&&!P.over&&P.round&&now>(S.bt||0)){S.bt=now+2500;sync()}}
        /* sons e brilho a cada novidade */
        if(P.ev.id!==S.seen){S.seen=P.ev.id;const k=P.ev.k;
          if(k==='card'||k==='new')fx5('vtCard');else if(k==='item'){fx5('vtPower');GX.emit&&GX.emit('brilho',W/2,216,{col:'#d9a0ff'})}
          else if(k==='show'&&P.show){const w=P.show.win;if(w===mySide){fx5('mgWin');GX.confetti&&GX.confetti(W/2,330,.8);GX.combo&&GX.combo(W/2,260,{key:'vt',window:60000})}else if(w>=0){fx5('mgLose');GX.impact&&GX.impact(W/2,330,{col:'#ff6a4a',force:P.stake});GX.comboBreak&&GX.comboBreak('vt')}}}
        C.hud(GX.chips([{icon:'olho',label:'Rodada',value:Math.max(1,P.round)+'/'+ROUNDS},{icon:'coracao',label:'Sua Sanidade',value:P.hp[mySide],tone:P.hp[mySide]<=2?'bad':'ok'},{icon:'caveira',label:'Do rival',value:P.hp[foe]}]))},
      msg(p){
        if(host&&p.t==='tmove'&&net){if(p.from!==ids[1])return;
          if(p.k==='key'&&Box.valid(p.pub)){S.keys[p.from]={kty:'RSA',n:p.pub.n,e:p.pub.e};if(P.round)sync()}
          else if(p.k==='act'&&(p.a==='hit'||p.a==='stand'||p.a==='item'))act(1,p.a,p.i|0)}
        if(!host&&p.t==='tstate'&&p.from===C.room.host){
          if(p.k==='st'&&p.s&&Array.isArray(p.s.up))Object.assign(P,p.s);
          else if(p.k==='pv'&&p.to===me){const set=o=>{if(!o||(o.q|0)<S.got)return;S.got=o.q|0;S.hid=o.h|0;S.it=(Array.isArray(o.it)?o.it:[]).filter(k=>IT[k]).slice(0,MAXIT);S.pk=o.pk|0};
            if(p.b&&S.key)Box.open(S.key.priv,p.b).then(set).catch(()=>{});else if(p.plain)set(p.plain)}}},
      left(u){if(!host||P.over||!net)return;const i=ids.indexOf(u);if(i>=0)finish(1-i,'O adversário saiu da mesa.')},
      draw:drawAll,
      getState(){return net||P.over||!P.round?null:JSON.parse(JSON.stringify({P,G}))},
      restoreState(o){if(net||!o||!o.P||!o.G||!Array.isArray(o.P.up))return false;Object.assign(P,o.P);Object.assign(G,o.G);S.restored=true;
        S.hid=G.hid[0];S.it=G.it[0].slice();S.pk=G.pk[0];S.aiT=performance.now()+1500;S.nextT=performance.now()+2500;return true},
      end(){P.over=true}
    };
    return api;
  }
  defineArcadeGame('vinteum',{name:'21 da Interferência',short:'21',ico:'🂱',status:'ready',make:vinteum,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W,H,pad:'',
    desc:'Duelo de 21 com um baralho único de 1 a 11 e Cartas de Interferência: espiar, trocar, escudo de estouro, forçar o rival e dobrar a tensão.',
    rule:'Cada um tem uma carta fechada e uma aberta. Compre ou pare: vence quem chegar mais perto de 21 sem passar; se os dois passarem, vence o menor total. Quem perde a rodada perde 1 de Sanidade (2 com Tensão Dupla). São 7 rodadas.',
    keys:'H compra · S para · 1 a 5 escolhem a Interferência · Enter usa',touch:'Toque em Comprar, Parar ou nas cartas de Interferência',
    setup:{def:()=>({}),intro:o=>o._m==='pvp'?'Duelo 1v1. Na Mesa PvP da Casa, o lance é cuidado pela própria mesa.':'Contra o Perseus. A dificuldade do jogo muda a esperteza dele.',fields:()=>[],sum:()=>'As cartas de Interferência se acumulam entre as rodadas (até 5).'}});
  console.info('[Tulpa] 21 da Interferência carregado');
})();
