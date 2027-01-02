/* ===================================================================
   TULPA · ARCADE · 🃏 21 DA INTERFERÊNCIA (id: vinteum)
   Sob demanda (js/60d). IIFE, sem globais. Duelo de 21 com baralho único
   de 1 a 11 e Cartas de Interferência. Contra o Perseus ou 1v1 (inclusive
   Mesa PvP da Casa, que cuida do lance). O anfitrião guarda o baralho e é
   o único que chama C.finish; a carta fechada, a mão de Interferência e a
   carta espiada de cada um viajam cifradas só para o dono.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcVinteum)return;window.__arcVinteum=true;
  const TAU=Math.PI*2,SAN=6,ROUNDS=7,MAXIT=5;
  const IT={
    peek:{n:'Espiar',g:'👁',c:'#e8b83c',d:'Veja a próxima carta do baralho. Só você.'},
    swap:{n:'Trocar',g:'🔁',c:'#9fe0b8',d:'Devolve sua última carta aberta e compra outra.'},
    shield:{n:'Escudo',g:'🛡',c:'#7fd0ff',d:'Se você estourar nesta rodada, sua última carta não conta.'},
    force:{n:'Forçar',g:'👉',c:'#ff8a5c',d:'O rival compra uma carta, mesmo que tenha parado.'},
    double:{n:'Tensão',g:'⚡',c:'#d070ff',d:'A rodada passa a valer 1 de Sanidade a mais.'},
    f17:{n:'Meta 17',g:'📻',c:'#8fe0a8',d:'A meta desta rodada passa a ser 17.'},
    f24:{n:'Meta 24',g:'📻',c:'#8fe0a8',d:'A meta desta rodada passa a ser 24.'}};
  /* Sanidade em jogo por rodada: a mesa aperta com o tempo */
  const VALE=[1,1,2,2,3];
  const IK=Object.keys(IT);
  const NEW=[['vt_vitoria','🃏','Vinte e Um','Vença uma partida do 21 da Interferência.'],['vt_exato','🎯','Na Marca','Vença uma rodada com exatamente 21.'],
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
    const MS=window.T3?.mesasArte?.cria('vinteum')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const net=C.net,host=!net||C.host,me=C.me,gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.diff));
    const ids=net?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const info=u=>u==='~ai'?{n:'Perseus',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const rnd=Math.random;
    /* público */
    const P={ph:'wait',round:0,turn:0,hp:[SAN,SAN],up:[[],[]],stand:[false,false],shield:[false,false],stake:1,alvo:21,ni:[0,0],nd:11,show:null,ev:{id:0,t:'Aguardando…'},over:false,lost:[0,0]};
    /* só o anfitrião */
    const G={deck:[],hid:[0,0],it:[[],[]],pk:[0,0],forced:[false,false]};
    /* só deste aparelho */
    const S={hid:0,it:[],pk:0,sel:-1,key:null,keys:{},rw:null,msg:'',msgT:0,aiT:0,nextT:0,wait:false,seq:0,got:0,done:false,seen:0};
    const ev=(t,k,mais)=>{P.ev={id:P.ev.id+1,t,k:k||'',...mais}},META=()=>P.alvo||21;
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
      G.forced=[false,false];P.stand=[false,false];P.shield=[false,false];P.stake=VALE[Math.min(VALE.length,P.round)-1];P.dob=false;P.alvo=21;P.show=null;P.turn=(P.round-1)%2;P.ph='play';
      ev(`Rodada ${P.round}: chegue o mais perto de 21 sem passar.`,'new');S.aiT=performance.now()+1100;sync();
    }
    function pass(side){const o=1-side;if(!P.stand[o])P.turn=o;else if(!P.stand[side])P.turn=side;else return showdown();S.aiT=performance.now()+900;sync()}
    function showdown(){
      const al=META(),t=[total(0),total(1)],cut=[false,false];
      for(let s=0;s<2;s++)if(t[s]>al&&P.shield[s]&&P.up[s].length){t[s]-=P.up[s][P.up[s].length-1];cut[s]=true}
      let win=-1;
      const a=t[0]<=al,b=t[1]<=al;
      if(a&&b)win=t[0]===t[1]?-1:t[0]>t[1]?0:1;else if(a)win=0;else if(b)win=1;else win=t[0]===t[1]?-1:t[0]<t[1]?0:1;
      P.show={h:[G.hid[0],G.hid[1]],t,win,cut,f:G.forced.slice()};
      if(win>=0){const l=1-win;P.hp[l]=Math.max(0,P.hp[l]-P.stake);P.lost[l]+=P.stake;}
      P.ph='show';ev(win<0?'Empate: ninguém perde Sanidade.':`${info(ids[win]).n} vence a rodada. ${info(ids[1-win]).n} perde ${P.stake} de Sanidade.`,'show');
      S.nextT=performance.now()+3500;sync();
    }
    function finish(win,why){
      if(P.over||!host)return;P.over=true;P.ph='over';
      sync();const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:P.hp[i],w:i===win})).sort((a,b)=>b.s-a.s),por={},html=`<p>${esc(why)}</p>`;
      ids.forEach((u,i)=>{if(u!=='~ai')por[u]={title:win<0?'Empate na mesa':i===win?'A interferência é sua':`${info(ids[win]).n} venceu`,html}});
      C.finish({title:win<0?'Empate na mesa':`${info(ids[win]).n} venceu`,rows,unit:'de Sanidade',html,por});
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
      if(a==='hit'){if(total(side)>=META()&&!(P.shield[side]))return false;P.up[side].push(draw1());ev(`${info(ids[side]).n} compra uma carta.`,'card');pass(side);return true}
      if(a==='stand'){P.stand[side]=true;ev(`${info(ids[side]).n} parou.`,'stand');pass(side);return true}
      if(a==='item'){
        const k=G.it[side][i];if(!k)return false;
        if(k==='shield'&&P.shield[side])return false;if(k==='double'&&P.dob)return false;if((k==='f17'&&META()===17)||(k==='f24'&&META()===24))return false;if(k==='swap'&&!P.up[side].length)return false;
        G.it[side].splice(i,1);
        if(k==='peek'){if(!G.deck.length){G.deck.push(draw1())}G.pk[side]=G.deck[G.deck.length-1]}
        else if(k==='swap'){const back=P.up[side].pop();const v=draw1();P.up[side].push(v);G.deck.unshift(back);G.pk=[0,0]}
        else if(k==='shield')P.shield[side]=true;
        else if(k==='force'){P.up[o].push(draw1());G.forced[o]=true;G.pk=[0,0]}
        else if(k==='double'){P.stake++;P.dob=true}
        else if(k==='f17')P.alvo=17;else if(k==='f24')P.alvo=24;
        ev(`${info(ids[side]).n} usa ${IT[k].n}${k==='f17'||k==='f24'?': a meta mudou.':'.'}`,'item',{w:side,alvo:k==='force'||k==='f17'||k==='f24'?o:-1});sync();return true}
      return false;
    }
    /* o Perseus joga só com o que um jogador veria: a mão dele, o que espiou e as cartas abertas */
    function ai(){
      if(net||P.over||P.ph!=='play'||P.turn!==1||performance.now()<S.aiT)return;
      S.aiT=performance.now()+850;
      const al=META(),t=total(1),d=al-t,it=G.it[1],has=k=>it.indexOf(k),seen=soma(P.up[0]),smart=rnd()<[.4,.7,.9,1][gdi];
      if(smart){
        if(d<0&&has('f24')>=0&&al<24&&t<=24){act(1,'item',has('f24'));return}
        if(d<0&&has('swap')>=0){act(1,'item',has('swap'));return}
        if(d<0&&has('shield')>=0&&!P.shield[1]){act(1,'item',has('shield'));return}
        if((t===17||t===16)&&al===21&&seen>=9&&has('f17')>=0){act(1,'item',has('f17'));return}
        if(d>1&&d<=7&&has('peek')>=0&&!G.pk[1]){act(1,'item',has('peek'));return}
        if(d>=0&&d<=2&&has('double')>=0&&!P.dob){act(1,'item',has('double'));return}
        if(d>=0&&d<=3&&seen>=al-10&&has('force')>=0&&rnd()<.7){act(1,'item',has('force'));return}
      }
      let hit=t<al-[6,5,4,4][gdi];
      /* no Difícil e no Pesadelo ele conta as cartas que viu */
      if(gdi>=2){const v=new Set([G.hid[1],...P.up[0],...P.up[1]]),r=[1,2,3,4,5,6,7,8,9,10,11].filter(q=>!v.has(q));hit=r.length?r.filter(q=>q>d).length/r.length<=(P.stand[0]&&seen+6>t?.55:.4):false}
      if(G.pk[1]&&smart)hit=G.pk[1]<=d&&d>0;
      if(d>=10)hit=true;
      if(!act(1,hit?'hit':'stand'))act(1,'stand');
    }
    function use(a,i){
      if(P.over||P.ph!=='play')return;
      if(P.turn!==mySide){S.msg='Aguarde a sua vez.';S.msgT=performance.now()+1500;return}
      if(host){if(!act(mySide,a,i)){S.msg=a==='hit'?`Você já está em ${META()} ou mais: pare.`:'Essa carta não pode ser usada agora.';S.msgT=performance.now()+1800;som('ui_erro','error')}else S.sel=-1}
      else{C.send('tmove',{k:'act',a,i:i|0});S.sel=-1}
    }
    /* uma partida restaurada pelo Guarda-Memória não é redistribuída */
    if(host){mgLater(()=>{if(!P.over&&!S.restored&&MG.g===api)round()},Math.max(0,C.t0-mgNow())+300)}
    else if(Box.ok())Box.pair().then(k=>{S.key=k;C.send('tmove',{k:'key',pub:k.pub})}).catch(()=>{});

    /* ---------- encenação e desenho: bancada de rádio, com uma tela para cada lado ---------- */
    const L=GX.palco({retrato:[480,768],paisagem:[880,560]}),calm=()=>GX.reduced();
    const lay=()=>L.id==='retrato'?{f:[12,12,456,204],m:[12,322,456,204],r:[12,224,456,90],it:[14,536,88,62,5],d:[18,608,444],b:[[14,652,222,58],[244,652,222,58]],av:[240,738],ch:[240,738]}
      :{f:[16,14,540,196],m:[16,348,540,196],r:[16,218,540,122],it:[576,64,138,58,2],d:[576,272,284],b:[[576,410,138,62],[722,410,138,62]],av:[718,500],ch:[718,500]};
    const BTN=[],VC=[[],[]];let vRd=0,vShow=0,vHp=[SAN,SAN],tear=[0,0];
    const carta=v=>({k:'vt:'+v,p:(g,w,h)=>{g.fillStyle='#efe3c4';g.fillRect(0,0,w,h);g.fillStyle='#d9c79c';for(let i=0;i<9;i++)g.fillRect(0,8+i*h/9,w,1);
      g.fillStyle='#b8453a';g.fillRect(0,0,w,h*.13);g.fillStyle='#2a1d14';for(let i=0;i<11;i++){g.globalAlpha=i<v?1:.16;g.beginPath();g.arc(w*.1+i*w*.08,h*.9,w*.028,0,TAU);g.fill()}g.globalAlpha=1;
      g.font=`800 ${w*.62}px "IBM Plex Sans",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(v),w/2,h*.51);g.strokeStyle='#8a6a3e';g.lineWidth=2;rr21(g,1,1,w-2,h-2,7);g.stroke()}});
    const chiado=n=>({k:'vt:x'+n,p:(g,w,h)=>{const r=GX.rng(77+n*31);g.fillStyle='#1b2a26';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){g.fillStyle=`rgba(190,240,215,${r()*.5})`;g.fillRect(r()*w,r()*h,2+r()*4,1.6)}g.strokeStyle='#6fbf9f';g.lineWidth=2;rr21(g,1,1,w-2,h-2,7);g.stroke()}});
    const itemIco={peek:'olho',swap:'espiral',shield:'escudo',force:'seta',double:'raio',f17:'ondas',f24:'ondas'};
    const bancada=()=>GX.bake(`vt:b:${L.W}x${L.H}:${MS?MS.chave():0}`,L.W,L.H,(g,w,h,r)=>{const l=lay();g.fillStyle='#3b2a1f';g.fillRect(0,0,w,h);const mad=MS?.ladrilho(g,'madeira',0,0,w,h);g.strokeStyle=mad?'rgba(0,0,0,0)':'rgba(15,8,4,.35)';g.lineWidth=1;for(let i=0;i<70;i++){const y=r()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+r()*8-4,w*.6,y+r()*8-4,w,y+r()*6-3);g.stroke()}
      [l.f,l.m].forEach(([X,Y,a,b])=>{g.fillStyle='#17130f';rr21(g,X-4,Y-4,a+8,b+8,18);g.fill();g.fillStyle='#0f1f1a';rr21(g,X,Y,a,b,14);g.fill();if(MS){g.save();rr21(g,X,Y,a,b,14);g.clip();MS.ladrilho(g,'feltro_verde',X,Y,a,b);g.restore()}const q=g.createRadialGradient(X+a/2,Y+b/2,20,X+a/2,Y+b/2,a*.6);q.addColorStop(0,'rgba(90,190,150,.22)');q.addColorStop(1,'rgba(0,0,0,.15)');g.fillStyle=q;rr21(g,X,Y,a,b,14);g.fill();g.fillStyle='rgba(0,0,0,.16)';for(let i=0;i<b;i+=4)g.fillRect(X+4,Y+i,a-8,1.4)});
      const[X,Y,a,b]=l.r;g.fillStyle='#d8c79e';rr21(g,X,Y,a,b,8);g.fill();g.strokeStyle='#5a3f28';g.lineWidth=3;g.stroke();
      if(L.id!=='retrato'){g.fillStyle='rgba(18,11,8,.72)';rr21(g,566,14,304,530,10);g.fill()}},{s:1.5});
    /* acompanha as mãos: carta que apareceu desliza do baralho */
    function acompanha(now){
      if(vRd!==P.round){vRd=P.round;VC[0]=[];VC[1]=[];vShow=0}
      for(let s=0;s<2;s++){const v=VC[s],u=P.up[s];while(v.length>u.length)v.pop();u.forEach((c,i)=>{if(!v[i]||v[i].v!==c){v[i]={v:c,t:now+(P.ph==='play'&&u.length===1&&!v[i]?160+s*140:0)};if(!(u.length===1))som('carta','vtCard')}})}
      if(P.ph==='show'&&P.show){if(!vShow){vShow=now}}else{vShow=0;vHp=P.hp.slice()}
      if(vShow&&now-vShow>1650)vHp=P.hp.slice()}
    function tela(x,side,now){
      const l=lay(),[X,Y,w,h]=side===mySide?l.m:l.f,meu=side===mySide,show=P.show,u=P.up[side],n=u.length+1,cw=78,ch=108,passo=Math.min(cw+8,(w-44-cw)/Math.max(1,n-1)),x0=X+w/2-(n-1)*passo/2,cy=Y+h*.53,vez=P.turn===side&&P.ph==='play'&&!P.over,i=info(ids[side]);
      x.save();x.beginPath();rr21(x,X,Y,w,h,14);x.clip();
      GX.hud.text(x,i.n+(P.stand[side]&&P.ph==='play'?', parou':''),X+18,Y+22,{size:16,col:vez?'#ffd36b':'#d9f2e6',stroke:0,max:w*.42});
      if(P.shield[side])GX.icon(x,'escudo',X+w*.5,Y+22,17,'#7fd0ff');
      for(let k=0;k<SAN;k++)GX.icon(x,'espiral',X+w-22-k*22,Y+22,18,k<vHp[side]?'#8fd8ff':k<P.hp[side]+(vHp[side]-P.hp[side])?'#ff8a7a':'rgba(217,242,230,.18)');
      const ts=vShow?now-vShow:0,perde=show&&show.win===side?0:1,abre=vShow?GX.trecho(ts,perde?250:900,perde?620:1270):0,hid=show?show.h[side]:meu?S.hid:0;
      const dx=l.r[0]+l.r[2]-60,dy=l.r[1]+l.r[3]/2;
      /* carta fechada: você lê a sua; a do rival chia até a revelação */
      const vv=meu?1:calm()?(abre>0?1:0):abre;
      GX.carta(x,{X:x0,Y:cy,w:cw,h:ch,frente:hid?carta(hid):chiado(0),verso:chiado(calm()?0:Math.floor(now/110)%4),vira:hid?vv:0,brilho:meu&&P.ph==='play'?'#6fbf9f':null});
      u.forEach((c,k)=>{const q=VC[side][k],a=calm()?1:GX.sai((now-(q?q.t:0))/360),fora=show&&show.cut[side]&&k===u.length-1&&ts>900;GX.carta(x,{X:dx+(x0+(k+1)*passo-dx)*a,Y:dy+(cy-dy)*a,w:cw,h:ch,frente:carta(c),verso:chiado(0),vira:a,rot:(1-a)*.5+(fora?.16:0),alpha:fora?.4:1})});
      /* soma: na revelação ela conta até o total */
      const base=soma(u),al=P.alvo||21;let txt,est=false,exa=false;
      if(show){const t0=perde?620:1270,k=GX.trecho(ts,t0,t0+380),t=Math.round((show.t[side]-(hid?0:0))*k+base*(1-k));txt=k>0?String(k<1?t:show.t[side]):`? + ${base}`;est=k>=1&&show.t[side]>al;exa=k>=1&&show.t[side]===al}
      else if(meu&&S.hid){const t=S.hid+base;txt=String(t);est=t>al;exa=t===al}else txt=`? + ${base}`;
      GX.hud.text(x,txt+(est?', estourou':exa?', na marca':''),X+w/2,Y+h-15,{size:20,al:'center',col:est?'#ff9a8a':exa?'#ffd36b':'#eafff5',stroke:0,w:800});
      /* interferência recebida: a imagem rasga por meio segundo */
      const q=now-tear[side];if(q<520&&!calm()){for(let k=0;k<7;k++){const yy=Y+((k*37+Math.floor(q/60)*53)%h);x.fillStyle=k%2?'rgba(210,255,235,.28)':'rgba(208,112,255,.3)';x.fillRect(X,yy,w,3+k%3*3)}}
      x.restore();if(vez){x.strokeStyle='#ffd36b';x.lineWidth=3;rr21(x,X-1,Y-1,w+2,h+2,15);x.stroke()}}
    /* cartas que ainda podem sair, do ponto de vista de quem olha */
    const vistas=()=>new Set([...P.up[0],...P.up[1],S.hid,...(P.show?P.show.h:[])]);
    function drawAll(x){
      BTN.length=0;const now=performance.now(),l=lay(),ret=L.id==='retrato',mine=P.turn===mySide&&P.ph==='play'&&!P.over,al=P.alvo||21;
      acompanha(now);x.drawImage(bancada(),0,0,L.W,L.H);tela(x,foe,now);tela(x,mySide,now);
      /* painel do rádio: régua de 1 a 11, meta e valor da rodada */
      const[X,Y,w,h]=l.r,vs=vistas(),ink='#2a1d14',pw2=(w-24)/11;
      for(let v=1;v<=11;v++){const cx=X+12+(v-.5)*pw2,fora=vs.has(v),pk=S.pk===v&&P.ph==='play';if(pk){x.fillStyle='#ffd36b';x.beginPath();x.arc(cx,Y+20,14,0,TAU);x.fill();x.strokeStyle=ink;x.lineWidth=2;x.stroke()}
        GX.hud.text(x,String(v),cx,Y+21,{size:18,al:'center',col:fora?'#a08f6c':ink,stroke:0,w:fora?500:800});if(fora){x.strokeStyle='#a08f6c';x.lineWidth=2;x.beginPath();x.moveTo(cx-9,Y+27);x.lineTo(cx+9,Y+14);x.stroke()}}
      const linha=ret?47:56;GX.hud.text(x,`Meta ${al}`,X+14,Y+linha,{size:18,col:al!==21?'#8a1f5c':ink,stroke:0,w:800});GX.hud.text(x,`vale ${P.stake} de Sanidade`,X+w-14,Y+linha,{size:16,al:'right',col:P.stake>1?'#96281e':ink,stroke:0});
      const rev=P.ph==='show'&&vShow&&now-vShow<1500;GX.linhas(x,rev?'Abrindo as cartas fechadas.':P.ev.t,X+14,Y+linha+(ret?12:16),w-28,{size:15,min:12,col:ink,max:2,lh:1.25});
      /* Interferências */
      const[ix,iy,iw,ih,cols]=l.it;if(!ret)GX.hud.text(x,'Interferências',576,40,{size:16,stroke:0});
      S.it.forEach((k,i)=>{const it=IT[k]||IT.peek,sel=S.sel===i;BTN.push({id:'i'+i,on:true,...GX.botao(x,{X:ix+(i%cols)*(iw+(ret?3:8)),Y:iy+(i/cols|0)*(ih+8),w:iw,h:ih,ico:itemIco[k],txt:ret?'':it.n,sub:ret?it.n:'',col:it.c,sel,size:ret?17:15,off:false})})});
      const s=S.sel>=0&&S.it[S.sel]?IT[S.it[S.sel]]:null;
      GX.linhas(x,s?`${s.d} ${mine?(touch12()?'Toque de novo para usar.':'Enter usa.'):''}`:S.it.length?'Escolha uma Interferência para ler o que ela faz.':'Sem Interferências nesta rodada.',l.d[0],l.d[1],l.d[2],{size:15,min:12,col:s?'#ffe3a0':'#e6d8c4',max:ret?2:5});
      const pode=mine&&(P.shield[mySide]||S.hid+soma(P.up[mySide])<al);BTN.push({id:'hit',on:pode,...GX.botao(x,{X:l.b[0][0],Y:l.b[0][1],w:l.b[0][2],h:l.b[0][3],txt:'Comprar',sub:touch12()?'':'H',col:'#ffd36b',cheio:pode,off:!pode,size:18})});
      BTN.push({id:'stand',on:mine,...GX.botao(x,{X:l.b[1][0],Y:l.b[1][1],w:l.b[1][2],h:l.b[1][3],txt:'Parar',sub:touch12()?'':'S',cheio:mine&&!pode,off:!mine,size:18})});
      let av=now<S.msgT?S.msg:P.ph==='show'?(net?'':touch12()?'Toque para a próxima rodada.':'Espaço vai para a próxima rodada.'):P.ph==='play'&&!mine?'Vez de '+info(ids[P.turn]).n+'.':'';
      if(!av&&pode&&!net&&gdi<2&&S.hid){const r=[1,2,3,4,5,6,7,8,9,10,11].filter(v=>!vs.has(v)),t=S.hid+soma(P.up[mySide]),b=r.filter(v=>t+v>al).length;av=r.length?`Chance de estourar ao comprar: ${Math.round(b/r.length*100)}%.`:''}
      GX.hud.text(x,av,l.av[0],l.av[1],{size:15,al:'center',col:now<S.msgT?'#ffd36b':'#e6d8c4',w:500,stroke:0,max:ret?450:290});
    }
    /* na revelação, um toque adianta: primeiro mostra tudo, depois segue */
    function adianta(){if(net||P.ph!=='show'||P.over)return false;const now=performance.now();if(vShow&&now-vShow<1700)vShow=now-1700;else S.nextT=now;return true}
    var api={
      g60intro:{title:'21 da Interferência',sub:net?'Duelo 1v1':'Contra o Perseus',acc:'#c9972a'},
      state:()=>P,reward:()=>S.rw,
      fim(res,mine){if(!mine)return;const emp=!(res.rows||[]).some(q=>q.w);
        S.rw={ob:Math.round((emp?5:mine.w?(net?22:14+gdi*4):4)*(net?1.3:gdMul38(C.diff))),why:'21 da Interferência'};
        if(mine.w){tally(q=>{q.win=1});C.achieve?.('vt_vitoria');if(!P.lost[mySide]){tally(q=>{q.int=1});C.achieve?.('vt_intacto')}}},
      esc(){if(S.sel>=0){S.sel=-1;return true}return false},
      key(code,down){if(!down)return;if((code==='Space'||code==='Enter')&&adianta())return;
        if(code==='KeyH'||code==='ArrowUp')use('hit');else if(code==='KeyS'||code==='ArrowDown')use('stand');
        else if(/^Digit[1-5]$/.test(code)){const i=+code.slice(5)-1;if(S.it[i])S.sel=S.sel===i?-1:i}
        else if(code==='Enter'&&S.sel>=0)use('item',S.sel)},
      ptr(t,x,y){if(t!=='down')return;const b=BTN.find(q=>GX.dentro(q,x,y));if(!b){if(!adianta())S.sel=-1;return}
        if(b.id==='hit'||b.id==='stand'){if(b.on)use(b.id);else adianta()}else{const i=+b.id.slice(1);if(S.sel===i)use('item',i);else{S.sel=i;som('ui_toque','click')}}},
      step(){
        const now=performance.now();
        if(host){ai();if(P.ph==='show'&&now>S.nextT)next();if(net&&!P.over&&P.round&&now>(S.bt||0)){S.bt=now+2500;sync()}}
        /* sons e contas a cada novidade, em cada aparelho */
        if(P.ev.id!==S.seen){S.seen=P.ev.id;const k=P.ev.k,m=lay().m,mx=m[0]+m[2]/2,my=m[1]+m[3]/2;
          if(k==='new'){som('carta_embaralha','vtCard')}
          else if(k==='item'){som('jg_poder','vtPower');if(P.ev.alvo>=0)tear[P.ev.alvo]=now;if(P.ev.w===mySide&&net&&!host)S.sel=-1}
          else if(k==='show'&&P.show){const w=P.show.win;
            if(w===mySide&&P.show.t[w]===21){tally(q=>{q.ex=1});C.achieve?.('vt_exato')}
            if(w===mySide&&P.show.f&&P.show.f[foe]&&P.show.t[foe]>(P.alvo||21)){tally(q=>{q.fc=1});C.achieve?.('vt_forca')}
            const peso=P.stake;setTimeout(()=>{if(MG.g!==api)return;if(w===mySide){som('jg_bom','mgWin');GX.combo(mx,my-90,{key:'vt',window:60000,quiet:true})}else if(w>=0){som('jg_dano','mgLose');GX.vibra(50);GX.impact(mx,my,{col:'#ff6a4a',force:Math.min(2,.6+peso*.4)});GX.comboBreak('vt')}},calm()?200:1650)}}
        C.hud(GX.chips([{icon:'bandeira',label:'Rodada',value:Math.max(1,P.round)+' de '+ROUNDS},{icon:'espiral',label:'Sua Sanidade',value:vHp[mySide],tone:vHp[mySide]<=2?'bad':''}]))},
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
  defineArcadeGame('vinteum',{name:'21 da Interferência',short:'21',ico:'🃏',status:'ready',make:vinteum,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W:480,H:640,pad:'',
    desc:'Duelo de 21 com um baralho único de 1 a 11 e Cartas de Interferência: espiar, trocar, escudo de estouro, forçar o rival, subir a tensão e mudar a meta.',
    rule:'Cada um tem uma carta fechada e uma aberta. Compre ou pare: vence quem chegar mais perto de 21 sem passar; se os dois passarem, vence o menor total. Quem perde a rodada perde Sanidade: 1 nas duas primeiras, 2 nas duas seguintes e 3 daí em diante, mais 1 com Tensão. As cartas de Meta trocam o 21 por 17 ou 24 naquela rodada. São até 7 rodadas.',
    keys:'H compra · S para · 1 a 5 escolhem a Interferência · Enter usa · Espaço adianta',touch:'Toque em Comprar, Parar ou nas cartas de Interferência',
    setup:{def:()=>({}),intro:o=>o._m==='pvp'?'Duelo 1v1. Na Mesa PvP da Casa, o lance é cuidado pela própria mesa.':'Contra o Perseus. A dificuldade do jogo muda a esperteza dele.',fields:()=>[],sum:()=>'As cartas de Interferência se acumulam entre as rodadas (até 5).'}});
  console.info('[Tulpa] 21 da Interferência carregado');
})();
