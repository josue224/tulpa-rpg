/* ===================================================================
   TULPA · ARCADE · 🏟️ TORNEIO RELÂMPAGO (id: torneio)
   Sob demanda (js/60d). IIFE, sem globais. Quatro vagas em chave:
   Semifinal A, Semifinal B e Final. Cada ponto é uma prova curta tirada
   de um jogo do Arcade (Ciclo, cartucho, ritmo, selo, 21 e frota) e vai
   para quem acertar primeiro. Melhor de 5 (3 pontos).
   O anfitrião manda; cada aparelho mede o próprio tempo de reação (o
   atraso da rede não conta). Casual: o Perseus completa as vagas. Casa
   de Apostas: só pessoas, quatro lugares, o campeão leva o pote.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcTorneio)return;window.__arcTorneio=true;
  const ALVO=3,PRAZO=7000,FOLGA=1200;
  const SIM=window.GFX60.el.map(e=>({n:e.n,c:e.col,ico:e.ico}));
  const vence=alvo=>(alvo+4)%5; /* cada Elemento vence o seguinte do Ciclo */
  const FASE=['Semifinal A','Semifinal B','Final'];

  /* ---------- provas: cada ponto do duelo é a amostra de um jogo do Arcade ----------
     Todas viram a mesma coisa para a rede: até 5 opções, uma certa, e o tempo de cada um.
     Tudo sai da semente P.sem, igual nos dois aparelhos. pre = tempo de olhar antes de valer responder. */
  const sorte=s=>{let h=s>>>0||1;return()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296}};
  const MICRO=[
    {id:'ciclo',jogo:'Card-Jitsu',bot:0,pre:0,monta(R,ens){const a=Math.floor(R()*5),op=[0,1,2,3,4];if(!ens)baralha(op,R);return{a,op,certa:op.indexOf(vence(a)),frase:`Quem vence ${SIM[a].n}?`}},
      desenha(x,G,d,X,Y,w,h){G.draw(x,seloImg(G,d.a),X+w/2,Y+h*.47,{w:h*.5,h:h*.5})},rot:(d,i)=>SIM[d.op[i]].n,ico:(d,i)=>d.op[i]},
    {id:'cartucho',jogo:'Roleta do Cartucho',bot:350,pre:0,monta(R){let r,f,ur,uf;do{r=2+Math.floor(R()*3);f=2+Math.floor(R()*3);ur=Math.floor(R()*r);uf=Math.floor(R()*f)}while(r-ur===f-uf||ur+uf<1||r-ur<1&&f-uf<1);const u=[...Array(ur).fill(1),...Array(uf).fill(0)];baralha(u,R);return{r,f,u,op:[1,0],certa:r-ur>f-uf?0:1,frase:'O que é mais provável no próximo tiro?'}},
      desenha(x,G,d,X,Y,w,h){const cap=(cx,cy,c,a=1)=>{x.globalAlpha=a;x.fillStyle=c===2?'#8a7d6c':c?'#e0453a':'#4a8fd6';rr21(x,cx-9,cy-22,18,34,3);x.fill();x.fillStyle='#d9b45c';x.fillRect(cx-10,cy+8,20,10);x.globalAlpha=1},n=d.r+d.f;
        G.hud.text(x,`Entraram ${d.r} reais e ${d.f} festins`,X+w/2,Y+h*.24,{size:18,al:'center',col:'#2a1d14',stroke:0,max:w-20});const p=Math.min(42,(w-60)/n);for(let i=0;i<n;i++)cap(X+w/2+(i-(n-1)/2)*p,Y+h*.5,i<d.u.length?d.u[i]:2);G.hud.text(x,`${d.u.length} já ${d.u.length===1?'saiu':'saíram'}, na cor do que ${d.u.length===1?'era':'eram'}`,X+w/2,Y+h*.74,{size:15,al:'center',col:'#4a3a28',w:500,stroke:0,max:w-20})},rot:(d,i)=>d.op[i]?'Real':'Festim'},
    {id:'ritmo',jogo:'Ritmo da Ressonância',bot:1700,pre:1650,monta(R){let s,c;do{s=Array.from({length:5},()=>Math.floor(R()*4));c=[0,0,0,0];s.forEach(v=>c[v]++)}while(c.filter(v=>v===Math.max(...c)).length>1);return{s,op:[0,1,2,3],certa:c.indexOf(Math.max(...c)),frase:'Qual pista tocou mais vezes?'}},
      desenha(x,G,d,X,Y,w,h,t){const k=Math.floor(t/330),pw=Math.min(82,(w-40)/4);for(let i=0;i<4;i++){const on=k<5&&d.s[k]===i&&(t%330)<240,cx=X+w/2+(i-1.5)*pw;x.fillStyle=on?PISTA[i]:G.shade(PISTA[i],-.45);rr21(x,cx-pw/2+5,Y+h*.24,pw-10,h*.44,10);x.fill();if(on){x.strokeStyle='#2a1d14';x.lineWidth=5;x.stroke()}G.hud.text(x,String(i+1),cx,Y+h*.46,{size:22,al:'center',col:'#1b1424',stroke:0})}G.hud.text(x,k<5?`Nota ${k+1} de 5`:'E então?',X+w/2,Y+h*.79,{size:16,al:'center',col:'#4a3a28',w:500,stroke:0})},rot:(d,i)=>'Pista '+(i+1),cor:(d,i)=>PISTA[i]},
    {id:'freq',jogo:'Código da Frequência',bot:900,pre:0,monta(R){const u=Math.floor(R()*5),g=[u];[0,1,2,3,4].filter(i=>i!==u).forEach(i=>{for(let k=0;k<(3+(R()<.5?1:0));k++)g.push(i)});baralha(g,R);const op=baralha([0,1,2,3,4],R);return{g,op,certa:op.indexOf(u),frase:'Qual selo aparece uma vez só?'}},
      desenha(x,G,d,X,Y,w,h){const c=6,r=Math.ceil(d.g.length/c),z=Math.min((w-40)/c,(h*.72)/r);d.g.forEach((s,i)=>G.draw(x,seloImg(G,s),X+w/2+(i%c-(c-1)/2)*z,Y+h*.18+((i/c|0)+.5)*z,{w:z*.82,h:z*.82}))},rot:(d,i)=>SIM[d.op[i]].n,ico:(d,i)=>d.op[i]},
    {id:'vinte',jogo:'21 da Interferência',bot:650,pre:0,monta(R){const f=2+Math.floor(R()*9);let a,b;do{a=1+Math.floor(R()*11);b=21-f-a}while(b<1||b>11||b===a||a===f||b===f);const s=new Set([f]);while(s.size<5)s.add(1+Math.floor(R()*11));const op=baralha([...s],R);return{a,b,op,certa:op.indexOf(f),frase:'Que carta fecha 21?'}},
      desenha(x,G,d,X,Y,w,h){[d.a,d.b].forEach((v,i)=>{const cx=X+w/2+(i?46:-46),cy=Y+h*.48;x.fillStyle='#f7efd9';rr21(x,cx-36,cy-50,72,100,8);x.fill();x.strokeStyle='#5a4a34';x.lineWidth=2;x.stroke();G.hud.text(x,String(v),cx,cy+2,{size:40,al:'center',col:'#2a1d14',stroke:0,w:800})});G.hud.text(x,'+',X+w/2,Y+h*.48,{size:26,al:'center',col:'#2a1d14',stroke:0})},rot:(d,i)=>String(d.op[i])},
    {id:'frota',jogo:'Frota Tática',bot:900,pre:0,monta(R){/* navio de três casas, dois acertos e água numa das pontas: só sobra a outra */
        const v=R()<.5,fx=Math.floor(R()*6),st=1+Math.floor(R()*3),fim=R()<.5,ic=(p)=>v?p*6+fx:fx*6+p,ac=[ic(st),ic(st+1)],certaC=fim?ic(st+2):ic(st-1),agua=fim?ic(st-1):ic(st+2),usadas=new Set([...ac,certaC,agua]),erro=[];
        const livres=Array.from({length:36},(_,i)=>i).filter(i=>!usadas.has(i));baralha(livres,R);while(erro.length<4)erro.push(livres.pop());const op=baralha([certaC,...erro],R);return{ac,agua:[agua,...livres.slice(0,5)],op,certa:op.indexOf(certaC),frase:'Onde está o resto do navio de três casas?'}},
      desenha(x,G,d,X,Y,w,h){const z=Math.min((w-30)/6,(h*.76)/6),x0=X+w/2-z*3,y0=Y+h*.15;for(let i=0;i<36;i++){const a=x0+(i%6)*z,b=y0+(i/6|0)*z;x.fillStyle=((i%6)+(i/6|0))%2?'#1a5f82':'#174f6d';x.fillRect(a,b,z,z);if(d.ac.includes(i)){x.strokeStyle='#ffc25a';x.lineWidth=4;x.beginPath();x.moveTo(a+z*.25,b+z*.25);x.lineTo(a+z*.75,b+z*.75);x.moveTo(a+z*.75,b+z*.25);x.lineTo(a+z*.25,b+z*.75);x.stroke()}else if(d.agua.includes(i)){x.strokeStyle='#d6f0ff';x.lineWidth=2;x.beginPath();x.arc(a+z/2,b+z/2,z*.16,0,6.3);x.stroke()}const k=d.op.indexOf(i);if(k>=0){x.fillStyle='#ffe3a0';x.beginPath();x.arc(a+z/2,b+z/2,z*.36,0,6.3);x.fill();G.hud.text(x,'ABCDE'[k],a+z/2,b+z/2+1,{size:z*.46,al:'center',col:'#1b1424',stroke:0,w:800})}}},rot:(d,i)=>'Casa '+'ABCDE'[i]}];
  const PISTA=['#7ddc92','#8cc4ff','#ff9be0','#ffd36b'];
  function baralha(a,R){for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  const seloImg=(G,i)=>G.bake('tr:s'+i,72,72,g=>{const s=SIM[i];g.fillStyle=G.shade(s.c,-.5);g.beginPath();g.arc(36,38,33,0,6.3);g.fill();g.fillStyle=s.c;g.beginPath();g.arc(36,35,32,0,6.3);g.fill();G.icon(g,s.ico,36,35,40,G.shade(s.c,-.78))},{s:2});

  const NEW=[['tr_campeao','🏆','Taça Relâmpago','Vença um Torneio Relâmpago.'],
    ['tr_mesa','🤝','Campeão da Mesa','Vença um torneio com pelo menos duas pessoas.'],
    ['tr_invicto','⚡','Sem Piscar','Seja campeão sem ceder nenhum ponto.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().tr||{};
  Object.assign(PROG20,{tr_campeao:()=>[Math.min(1,pg().w||0),1],tr_mesa:()=>[pg().mesa?1:0,1],tr_invicto:()=>[pg().inv?1:0,1]});
  const tally=f=>progPut38(q=>{q.tr=q.tr||{};f(q.tr)});

  S5.trGo=t=>{o5('square',740,t,.07,{gain:.05,wet:.1});o5('square',1480,t,.05,{gain:.02,wet:.1})};
  S5.trPonto=t=>{o5('triangle',660,t,.14,{gain:.06,wet:.3});o5('triangle',990,t+.09,.18,{gain:.06,wet:.3})};
  S5.trErro=t=>o5('sawtooth',180,t,.22,{to:90,gain:.05,wet:.3});

  /* a Casa só começa com as quatro vagas ocupadas por pessoas */
  const _go=mgStartHost;
  mgStartHost=function(){
    const r=MG.room;
    if(r&&r.g==='torneio'&&r.casa&&r.players.length<4&&r.host===uid3()){toast('O torneio da Casa precisa das 4 vagas ocupadas.');r.st='lobby';mgPublish();mgLobby();return}
    return _go.apply(this,arguments);
  };

  function embaralha(a,semente){
    let s=semente>>>0||1;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};
    for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }

  function torneio(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#f4c95d'});
    const MS=window.T3?.mesasArte?.cria('torneio')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const net=C.net,host=!net||C.host,me=C.me,casa=!!C.room.casa;
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const bots=!casa&&(!net||C.room.bots!==false);
    const gente=C.players.slice(0,4).map(p=>({u:p.u,n:p.n,c:p.c}));
    while(bots&&gente.length<4)gente.push({u:'~b'+gente.length,n:'Perseus '+['I','II','III','IV'][gente.length],c:-1,bot:1});
    while(gente.length<4)gente.push(null);
    const seats=embaralha(gente,C.seed);
    /* quem é gente joga logo: se a primeira semifinal só tem Perseus, ela vira a segunda */
    if(seats[0]?.bot&&seats[1]?.bot&&!(seats[2]?.bot&&seats[3]?.bot))seats.push(...seats.splice(0,2));
    const info=u=>seats.find(p=>p&&p.u===u)||{n:'—',c:0};
    const ids=seats.map(p=>p?p.u:null);
    const P={m:0,pairs:[[ids[0],ids[1]],[ids[2],ids[3]],[null,null]],win:[null,null,null],sc:[0,0],fase:'intro',n:0,alvo:-1,k:0,sem:1,ens:1,falso:0,pt:0,res:null,gone:{}};
    const S={t:0,visto:0,vistoEm:0,meu:null,rw:null,over:false,perdi:0,botAt:[],ans:{},soou:'',queimou:false,esp0:0,pk:'',pv:null};
    const certa=()=>prova().certa;
    const pair=()=>P.pairs[P.m]||[null,null];
    const lado=u=>pair().indexOf(u);
    const bot=u=>typeof u==='string'&&u[0]==='~';
    const manda=()=>{if(net&&host)C.send('tstate',{k:'st',s:P})};

    function fimDeDuelo(w){
      P.win[P.m]=w;
      if(P.m<2){
        P.pairs[2][P.m]=w;P.m++;P.sc=[0,0];P.pt=0;P.fase='intro';S.t=2.2;P.alvo=-1;manda();return;
      }
      P.fase='fim';manda();
      const campeao=w,pessoas=seats.filter(p=>p&&!p.bot).length;
      const rows=seats.filter(Boolean).filter(p=>!bot(p.u)||p.u===campeao).map(p=>({u:p.u,n:p.n,c:p.c,s:p.u===campeao?3:P.win.includes(p.u)?2:1,w:p.u===campeao,st:p.u===campeao?'1º lugar':P.win.includes(p.u)?'finalista':'semifinal'}))
        .sort((a,b)=>b.s-a.s);
      const por={};seats.forEach(p=>{if(!p||p.bot)return;por[p.u]={title:p.u===campeao?'Você venceu o torneio':`${info(campeao).n} venceu o torneio`}});
      C.finish({title:info(campeao).n+' venceu o torneio',rows,unit:'',pessoas,por,
        html:'<p>Semifinais: <b>'+esc(info(P.win[0]).n)+'</b> e <b>'+esc(info(P.win[1]).n)+'</b> avançaram.</p>'});
    }
    function abreRodada(){
      const[a,b]=pair();
      if(!a||!b||P.gone[a]||P.gone[b]){fimDeDuelo(!a||P.gone[a]?b:a);return}
      /* duelo sem ninguém jogando vira um resumo: não há plateia obrigatória */
      if(bot(a)&&bot(b)){const w=Math.random()<.5?0:1;P.sc=[0,0];P.sc[w]=ALVO;P.sc[1-w]=Math.floor(Math.random()*ALVO);P.fase='resumo';S.t=1.5;manda();return}
      S.t=1.2+Math.random()*1.8;P.falso=gdi===3&&S.t>1.9&&Math.random()<.6?500+Math.floor(Math.random()*500):0;P.fase='espera';P.res=null;P.alvo=-1;S.ans={};manda();
    }
    function mostraAlvo(){
      /* o primeiro ponto de cada duelo é sempre o Ciclo; o primeiro de todos ainda mostra a ordem dele */
      P.n++;P.sem=1+Math.floor(Math.random()*2147483646);P.ens=P.n===1?1:0;P.k=P.pt===0?0:embaralha([1,2,3,4,5],(C.seed+P.m*977)>>>0)[(P.pt-1)%5];P.pt++;P.alvo=prova().certa;P.fase='alvo';S.ans={};S.t=(PRAZO+FOLGA)/1000;
      S.botAt=pair().map(u=>bot(u)?{u,ms:M().bot+Math.max(280,[1500,1150,900,680][gdi]+Math.random()*520-100),sym:Math.random()<[.72,.82,.88,.94][gdi]?certa():Math.floor(Math.random()*prova().op.length),t:0}:null);
      manda();
    }
    function resolve(){
      const[a,b]=pair(),ok=u=>S.ans[u]&&S.ans[u].sym===certa();
      let w=-1;
      if(ok(a)&&ok(b))w=S.ans[a].ms<=S.ans[b].ms?0:1;else if(ok(a))w=0;else if(ok(b))w=1;
      if(w>=0)P.sc[w]++;
      P.res={w,ms:[S.ans[a]?S.ans[a].ms:null,S.ans[b]?S.ans[b].ms:null],ok:[!!ok(a),!!ok(b)]};
      P.fase='ponto';S.t=2;manda();
    }
    function responde(u,sym,ms){
      if(P.fase!=='alvo'&&P.fase!=='espera')return;
      if(lado(u)<0||S.ans[u])return;
      if(P.fase==='espera'){S.ans[u]={sym:-1,ms:0};return} /* queimou a largada */
      S.ans[u]={sym,ms:Math.max(0,Math.min(PRAZO,Math.round(ms)||PRAZO))};
      if(pair().every(x=>S.ans[x])||(S.ans[u].sym===certa()&&!pair().some(x=>x!==u&&!S.ans[x]&&!bot(x))&&S.botAt.every(b=>!b||S.ans[b.u]||b.ms>S.ans[u].ms)))resolve();
    }
    function toca(sym){
      if(S.over||lado(me)<0)return;
      segue();/* a prova pode ter chegado entre dois quadros: o cronômetro começa antes de contar a resposta */
      if(P.fase==='alvo'&&(sym>=prova().op.length||mgPerf()-S.vistoEm<M().pre))return;
      if(P.fase!=='alvo'&&P.fase!=='espera')return;
      if(S.meu&&S.meu.n===(P.fase==='alvo'?P.n:P.n+1))return;
      const cedo=P.fase==='espera',ms=cedo?0:mgPerf()-S.vistoEm;
      S.meu={n:cedo?P.n+1:P.n,sym,cedo};
      if(cedo){S.queimou=true;som('ui_erro','trErro');GX.vibra(40);S.meu.n=P.n+1}else som('ui_toque','click');
      if(host)responde(me,sym,ms);else C.send('tmove',{k:'press',n:P.n,cedo:cedo?1:0,sym,ms:Math.round(ms)});
    }
    function step(dt){
      if(S.over||mgNow()<C.t0)return;
      if(!host)return;
      S.t-=dt;
      if(P.fase==='intro'){if(S.t<=0)abreRodada()}
      else if(P.fase==='resumo'){if(S.t<=0)fimDeDuelo(pair()[P.sc[0]>P.sc[1]?0:1])}
      else if(P.fase==='espera'){
        if(S.t<=0){const cedo={...S.ans};mostraAlvo();Object.assign(S.ans,cedo);if(pair().every(x=>S.ans[x]))resolve()}
      }else if(P.fase==='alvo'){
        S.botAt.forEach(b=>{if(b&&!S.ans[b.u]){b.t+=dt*1000;if(b.t>=b.ms)responde(b.u,b.sym,b.ms)}});
        /* alguém já acertou e passou a folga da rede: ninguém mais pode ter sido mais rápido */
        if(P.fase==='alvo'){const ja=PRAZO+FOLGA-S.t*1000,m=pair().filter(u=>S.ans[u]&&S.ans[u].sym===certa()).map(u=>S.ans[u].ms);if(S.t<=0||(m.length&&ja>Math.min(...m)+FOLGA&&S.botAt.every(b=>!b||S.ans[b.u]||b.ms>Math.min(...m))))resolve()}
      }else if(P.fase==='ponto'){
        if(S.t<=0){const w=P.sc[0]>=ALVO?0:P.sc[1]>=ALVO?1:-1;if(w>=0)fimDeDuelo(pair()[w]);else abreRodada()}
      }
    }
    /* sons e cronômetro local seguem o estado, venha ele daqui ou do anfitrião */
    function segue(){
      if(P.fase==='alvo'&&S.visto!==P.n){S.visto=P.n;S.vistoEm=mgPerf();if(P.k===2)S.nota=-1;som('jg_contagem','trGo')}
      if(P.fase!==S.fv){S.fv=P.fase;if(P.fase==='espera'){S.esp0=mgPerf();S.queimou=false}else if(P.fase==='ponto'||P.fase==='intro')S.queimou=false;if(P.fase==='intro'&&lado(me)>=0)som('jg_vez','')}
      if(P.fase==='alvo'&&P.k===2){const k=Math.floor((mgPerf()-S.vistoEm)/330);if(k!==S.nota&&k<5){S.nota=k;GX.tone([0,2,4,6][prova().s[k]],{base:330,gain:.05})}}
      const tag=P.fase+':'+P.m+':'+P.sc.join('-');
      if(P.fase==='ponto'&&S.soou!==tag){S.soou=tag;const l=lado(me);if(l>=0){const meu=P.res&&P.res.w===l;som(meu?'jg_bom':'jg_dano',meu?'trPonto':'trErro');if(meu){const[cx,pe]=lay().lut[l];GX.emit('brilho',cx,pe-50,{col:'#ffd36b'})}if(!meu&&P.res&&P.res.w>=0)S.perdi++}}
    }
    function premia(){
      if(S.rw)return;
      const campeao=P.win[2];if(!campeao)return;
      const ganhei=campeao===me,pessoas=seats.filter(p=>p&&!p.bot).length;
      S.rw={ob:Math.round((ganhei?28:7)*(net&&!bots?1.3:gdMul38(C.gd))),why:'Torneio Relâmpago'};
      if(ganhei){
        tally(q=>{q.w=(q.w||0)+1;if(pessoas>=2)q.mesa=1;if(!S.perdi)q.inv=1});
        C.achieve?.('tr_campeao');if(pessoas>=2)C.achieve?.('tr_mesa');if(!S.perdi)C.achieve?.('tr_invicto');
      }
    }

    const L=GX.palco({retrato:[480,776],paisagem:[900,560]}),calm=()=>GX.reduced();
    const lay=()=>L.id==='retrato'?{ch:[14,10,452],lut:[[62,238],[418,238]],lz:84,tel:[14,250,452,316],op:[14,582,452,96],msg:[240,716]}:{ch:[224,8,452],lut:[[100,440],[800,440]],lz:150,tel:[210,120,480,298],op:[210,432,480,84],msg:[450,540]};
    const BTN=[];
    const prova=()=>{const k=P.sem+':'+P.k;if(S.pk!==k){S.pk=k;S.pv=(MICRO[P.k]||MICRO[0]).monta(sorte(P.sem),!!P.ens)}return S.pv},M=()=>MICRO[P.k]||MICRO[0];
    function chave(x){
      const[X,Y,w]=lay().ch,col=[X+30,X+w-30],pin=(u,cx,cy,r,win,viva)=>{x.fillStyle=win?'#ffd36b':viva?'#5a4a80':'#372c4e';x.beginPath();x.arc(cx,cy,r+3,0,6.3);x.fill();x.save();x.beginPath();x.arc(cx,cy,r,0,6.3);x.clip();x.fillStyle='#1d162c';x.fillRect(cx-r,cy-r,r*2,r*2);if(u)GX.perseus(x,info(u).c,cx,cy+r*1.05,r*2.1,'normal',{cauda:false});else GX.hud.text(x,'?',cx,cy+1,{size:r,al:'center',stroke:0});x.restore();if(u===me){x.strokeStyle='#7fe3ff';x.lineWidth=2.5;x.beginPath();x.arc(cx,cy,r+4.5,0,6.3);x.stroke()}};
      [0,1].forEach(s=>{const cx=col[s],d=s?-1:1,vis=[P.pairs[s][0],P.pairs[s][1]],f=P.pairs[2][s];x.strokeStyle='#6a5a90';x.lineWidth=2.5;x.beginPath();x.moveTo(cx+d*22,Y+24);x.lineTo(cx+d*58,Y+24);x.lineTo(cx+d*58,Y+76);x.lineTo(cx+d*22,Y+76);x.moveTo(cx+d*58,Y+50);x.lineTo(cx+d*92,Y+50);x.stroke();vis.forEach((u,j)=>pin(u,cx,Y+24+j*52,19,!!u&&P.win[s]===u,P.m===s));pin(f,cx+d*114,Y+50,22,!!f&&P.win[2]===f,P.m===2)});
      const mx=X+w/2;GX.icon(x,'trofeu',mx,Y+40,38,P.fase==='fim'?'#ffd36b':'#a896cc');GX.hud.text(x,P.fase==='fim'?'Fim':FASE[P.m],mx,Y+76,{size:15,al:'center',stroke:0});
    }
    function draw(x){
      segue();BTN.length=0;const W=L.W,H=L.H,l=lay(),ret=L.id==='retrato',now=mgPerf(),[a,b]=pair(),eu=lado(me);
      x.drawImage(GX.bake(`tr:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,(g,w,h,r)=>{g.fillStyle='#1b1530';g.fillRect(0,0,w,h);const[tx,ty,tw,th]=lay().tel;const q=g.createRadialGradient(w/2,ty+th/2,20,w/2,ty+th/2,w*.62);q.addColorStop(0,'#4a3a7a');q.addColorStop(1,'rgba(27,21,48,0)');g.fillStyle=q;g.fillRect(0,0,w,h);MS?.cobre(g,'palco',0,0,w,h,true);
        for(let j=0;j<3;j++)for(let i=0;i<w/22;i++){g.fillStyle=['#2a2148','#241c3e','#1f1836'][j];const X=i*22+(j%2)*11,Y=h-14-j*(L.id==='retrato'?12:24);g.beginPath();g.arc(X,Y,10,0,6.3);g.fill();g.beginPath();g.moveTo(X-9,Y-4);g.lineTo(X-7,Y-15);g.lineTo(X-1,Y-8);g.moveTo(X+9,Y-4);g.lineTo(X+7,Y-15);g.lineTo(X+1,Y-8);g.fill()}
        g.fillStyle='#120e20';rr21(g,tx-5,ty-5,tw+10,th+10,14);g.fill();g.fillStyle='#ecdfc2';rr21(g,tx,ty,tw,th,10);g.fill()},{s:1.5}),0,0,W,H);
      chave(x);
      /* os dois do duelo */
      [a,b].forEach((u,i)=>{const[cx,pe]=l.lut[i],r=P.res,fp=P.fase==='ponto'&&r,ven=fp&&r.w===i,hum=P.fase==='fim'?(u===P.win[2]?'party':'sad'):fp?(ven?'happy':r.w<0?'normal':'sad'):S.queimou&&u===me?'surprise':P.fase==='alvo'?'normal':'normal',pulo=ven&&!calm()?Math.abs(Math.sin(now/120))*8:0;
        if(u)GX.perseus(x,info(u).c,cx,pe-pulo,l.lz,hum,{flip:!!i});
        const al=ret?(i?'right':'left'):'center',nx=ret?(i?368:112):cx,ny=ret?pe-66:pe+20;GX.hud.text(x,u?info(u).n:'Vaga',nx,ny,{size:17,al,col:u===me?'#7fe3ff':'#f4ecff',stroke:0,max:ret?118:180});
        for(let k=0;k<ALVO;k++)GX.icon(x,'estrela',ret?nx+(i?-1:1)*(9+k*21):cx+(k-1)*24,ny+24,19,k<P.sc[i]?'#ffd36b':'rgba(244,236,255,.22)');
        if(fp){const ms=r.ms[i];GX.hud.text(x,ms==null?'sem resposta':r.ok[i]?(ms/1000).toFixed(2).replace('.',',')+' s':ms?'errou':'queimou a largada',nx,ny+48,{size:14,al,col:r.ok[i]?'#a8ffcf':'#ffc0b4',w:600,stroke:0,max:ret?122:190})}});
      /* telão */
      const[tx,ty,tw,th]=l.tel,tinta='#2a1d14',cx=tx+tw/2,t=now-S.vistoEm,m=M();
      if(P.fase==='alvo'){const d=prova();GX.linhas(x,d.frase,cx,ty+8,tw-20,{size:21,min:14,al:'center',col:tinta,peso:700,max:2,lh:1.2});x.save();x.beginPath();x.rect(tx,ty,tw,th);x.clip();m.desenha(x,GX,d,tx,ty+22,tw,th-30,t);x.restore();
        if(P.ens&&P.k===0)GX.hud.text(x,'Fé, Natureza, Inexistência, Ilusão, Verdade, Fé: cada um vence o seguinte',cx,ty+th-24,{size:13,min:11,al:'center',col:'#4a3a28',w:600,stroke:0,max:tw-16});
        x.fillStyle='rgba(42,29,20,.2)';x.fillRect(tx+10,ty+th-11,tw-20,5);x.fillStyle='#a8322a';x.fillRect(tx+10,ty+th-11,(tw-20)*Math.max(0,1-t/PRAZO),5)}
      else if(P.fase==='espera'){const te=now-S.esp0,f=P.falso&&te>P.falso&&te<P.falso+420;x.fillStyle=f?'#b8453a':'#5a4a34';x.beginPath();x.arc(cx,ty+th*.44,calm()?34:30+Math.sin(now/200)*5,0,6.3);x.fill();if(f)GX.hud.text(x,'?',cx,ty+th*.44+2,{size:40,al:'center',col:'#fff',stroke:0});
        GX.hud.text(x,S.queimou?'Você queimou a largada':eu>=0?'Espere a prova aparecer':'Duelo em andamento',cx,ty+th*.72,{size:22,al:'center',col:S.queimou?'#96281e':tinta,stroke:0,max:tw-20});GX.hud.text(x,S.queimou?'Este ponto é do outro lado, se ele acertar.':eu>=0?'Tocar antes anula a sua vez.':'',cx,ty+th*.72+28,{size:15,al:'center',col:'#4a3a28',w:500,stroke:0,max:tw-20})}
      else if(P.fase==='ponto'){const d=prova(),w=P.res.w;GX.hud.text(x,w<0?'Ninguém pontuou':'Ponto de '+info(pair()[w]).n,cx,ty+th*.36,{size:27,al:'center',col:tinta,stroke:0,max:tw-24});GX.hud.text(x,`${d.frase} ${m.rot(d,d.certa)}.`,cx,ty+th*.52,{size:17,al:'center',col:'#4a3a28',w:600,stroke:0,max:tw-20});GX.hud.text(x,`Esta prova vem de ${m.jogo}, no Salão.`,cx,ty+th*.72,{size:15,al:'center',col:'#4a3a28',w:500,stroke:0,max:tw-20})}
      else if(P.fase==='resumo'){GX.hud.text(x,`${FASE[P.m]} entre Perseus`,cx,ty+th*.36,{size:22,al:'center',col:tinta,stroke:0,max:tw-20});GX.hud.text(x,`${info(pair()[P.sc[0]>P.sc[1]?0:1]).n} venceu por ${Math.max(...P.sc)} a ${Math.min(...P.sc)}`,cx,ty+th*.54,{size:19,al:'center',col:'#4a3a28',stroke:0,max:tw-20})}
      else{const f=P.fase==='fim',u=f?P.win[2]:null;GX.icon(x,f?'trofeu':'bandeira',cx,ty+th*.32,62,f?'#b8862a':'#7a4a9a');GX.hud.text(x,f?info(u).n+' venceu o torneio':FASE[P.m],cx,ty+th*.6,{size:28,al:'center',col:tinta,stroke:0,max:tw-24});GX.hud.text(x,f?'':eu>=0?`Você contra ${info(pair()[1-eu]).n}. Três pontos vencem.`:'Você assiste a este duelo.',cx,ty+th*.74,{size:16,al:'center',col:'#4a3a28',w:500,stroke:0,max:tw-20})}
      /* opções */
      const[ox,oy,ow,oh]=l.op,vale=eu>=0&&(P.fase==='alvo'||P.fase==='espera')&&!S.queimou,d=P.fase==='alvo'?prova():null,n=d?d.op.length:5,g=6,bw=(ow-g*(n-1))/n;
      for(let i=0;i<n;i++){const X=ox+i*(bw+g),meu=S.meu&&S.meu.sym===i&&S.meu.n>=P.n&&P.fase==='alvo',ic=d&&m.ico?m.ico(d,i):-1;
        const q=GX.botao(x,{X,Y:oy,w:bw,h:oh,off:!vale||!d,sel:!!meu,col:'#ffd36b'});BTN.push({i,...q});if(!d)continue;
        if(ic>=0){GX.draw(x,seloImg(GX,ic),X+bw/2,oy+oh*.4,{w:oh*.5,h:oh*.5});GX.hud.text(x,m.rot(d,i),X+bw/2,oy+oh-15,{size:14,min:11,al:'center',stroke:0,max:bw-6,w:600})}else{if(m.cor){x.fillStyle=m.cor(d,i);x.fillRect(X+12,oy+oh-14,bw-24,6)}GX.hud.text(x,m.rot(d,i),X+bw/2,oy+oh*.48,{size:n<3?24:20,min:13,al:'center',stroke:0,max:bw-8})}
        if(!touch12())GX.hud.text(x,String(i+1),X+9,oy+12,{size:12,al:'center',col:'#cbbfd6',stroke:0})}
      GX.hud.text(x,!net&&(P.fase==='intro'||P.fase==='resumo'||P.fase==='ponto')?(touch12()?'Toque para adiantar':'Espaço adianta'):S.meu&&S.meu.n>=P.n&&P.fase==='alvo'?'Resposta dada. Esperando o outro lado.':'',l.msg[0],l.msg[1],{size:15,al:'center',col:'#dccfee',w:500});
    }
    const adianta=()=>{if(net||!['intro','resumo','ponto'].includes(P.fase)||S.t<=.25)return false;S.t=.05;return true};
    manda();S.t=2.4;
    return{
      g60intro:{title:'Torneio Relâmpago',sub:'Provas curtas, três pontos por duelo',acc:'#f4c95d'},
      state:()=>({...P,seats}),certa:()=>P.fase==='alvo'?certa():-1,pronta:()=>P.fase==='alvo'&&S.visto===P.n&&mgPerf()-S.vistoEm>=M().pre,reward:()=>{premia();return S.rw},
      key(code,down){if(!down)return;if((code==='Space'||code==='Enter')&&adianta())return;const n=/^(?:Digit|Numpad)([1-5])$/.exec(code);if(n)toca(+n[1]-1)},
      ptr(t,x,y){if(t!=='down')return;if(adianta())return;const b=BTN.find(q=>GX.dentro(q,x,y));if(b)toca(b.i)},
      step(dt){step(dt);segue();if(P.fase==='fim')premia();
        C.hud(GX.chips([{icon:'bandeira',label:FASE[P.m],value:P.fase==='alvo'||P.fase==='ponto'?M().jogo:'melhor de 5'}]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='press'&&lado(p.from)>=0){
          const sym=Math.max(0,Math.min(4,p.sym|0));
          if(p.cedo){if(P.fase==='espera'&&p.n===P.n)responde(p.from,sym,0)}
          else if(p.n===P.n&&P.fase==='alvo')responde(p.from,sym,Number(p.ms));
        }
        if(!host&&p.t==='tstate'&&p.from===C.room.host&&p.k==='st'&&p.s&&Array.isArray(p.s.pairs)){Object.assign(P,p.s);P.k=MICRO[P.k]?P.k:0;P.sem=P.sem>>>0||1}
      },
      left(u){
        if(!host||P.fase==='fim')return;
        P.gone[u]=1;
        const l=lado(u);if(l>=0)fimDeDuelo(pair()[1-l]);else manda();
      },
      draw,
      end(){S.over=true}
    };
  }
  defineArcadeGame('torneio',{name:'Torneio Relâmpago',short:'Torneio',ico:'🏟️',status:'ready',make:torneio,modes:['solo','mesa'],max:4,rec:false,unit:'',W:480,H:640,pad:'',
    solo:'🏟️ Entrar na chave',
    desc:'Chave de quatro: duas semifinais e a final. Cada ponto é uma prova curta tirada de um jogo do Arcade.',
    rule:'Aparece uma prova: Ciclo Elemental, cartuchos, ritmo, selos, 21 ou frota. O ponto é de quem acertar primeiro, e três pontos fecham o duelo. Tocar antes de a prova aparecer anula a sua vez. No Ciclo, Fé vence Natureza, que vence Inexistência, que vence Ilusão, que vence Verdade, que vence Fé. Na Casa de Apostas são quatro pessoas e o campeão leva o pote.',
    keys:'1 a 5 respondem · Espaço adianta',touch:'Toque na resposta'});
  console.info('[Tulpa] Torneio Relâmpago carregado');
})();
