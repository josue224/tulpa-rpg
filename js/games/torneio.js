/* ===================================================================
   TULPA · ARCADE · 🏟️ TORNEIO RELÂMPAGO (id: torneio)
   Sob demanda (js/60d). IIFE, sem globais. Quatro vagas em chave:
   Semifinal A, Semifinal B e Final. Cada duelo é de reflexo: aparece um
   selo e vence o ponto quem tocar primeiro no Elemento que o vence no
   Ciclo. Melhor de 5 (3 pontos).
   O anfitrião manda; cada aparelho mede o próprio tempo de reação (o
   atraso da rede não conta). Casual: o Perseus completa as vagas. Casa
   de Apostas: só pessoas, quatro lugares, o campeão leva o pote.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcTorneio)return;window.__arcTorneio=true;
  const W=480,H=640,ALVO=3,PRAZO=4000,FOLGA=1200;
  const SIM=[{n:'Fé',g:'✶',c:'#ffe08a'},{n:'Natureza',g:'❦',c:'#7ee08a'},{n:'Inexistência',g:'◐',c:'#b79bff'},{n:'Ilusão',g:'≋',c:'#ff9bf0'},{n:'Verdade',g:'◉',c:'#8fd8ff'}];
  const vence=alvo=>(alvo+4)%5; /* cada Elemento vence o seguinte do Ciclo */
  const FASE=['Semifinal A','Semifinal B','Final'];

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
    const net=C.net,host=!net||C.host,me=C.me,casa=!!C.room.casa;
    const gdi=Math.max(0,['facil','medio','dificil','pesadelo'].indexOf(C.gd));
    const bots=!casa&&(!net||C.room.bots!==false);
    const gente=C.players.slice(0,4).map(p=>({u:p.u,n:p.n,c:p.c}));
    while(bots&&gente.length<4)gente.push({u:'~b'+gente.length,n:'Perseus '+['I','II','III','IV'][gente.length],c:-1,bot:1});
    while(gente.length<4)gente.push(null);
    const seats=embaralha(gente,C.seed);
    const info=u=>seats.find(p=>p&&p.u===u)||{n:'—',c:0};
    const ids=seats.map(p=>p?p.u:null);
    const P={m:0,pairs:[[ids[0],ids[1]],[ids[2],ids[3]],[null,null]],win:[null,null,null],sc:[0,0],fase:'intro',n:0,alvo:-1,res:null,gone:{}};
    const S={t:0,visto:0,vistoEm:0,meu:null,rw:null,over:false,perdi:0,botAt:[],ans:{},soou:''};
    const pair=()=>P.pairs[P.m]||[null,null];
    const lado=u=>pair().indexOf(u);
    const bot=u=>typeof u==='string'&&u[0]==='~';
    const manda=()=>{if(net&&host)C.send('tstate',{k:'st',s:P})};

    function fimDeDuelo(w){
      P.win[P.m]=w;
      if(P.m<2){
        P.pairs[2][P.m]=w;P.m++;P.sc=[0,0];P.fase='intro';S.t=2.2;P.alvo=-1;manda();return;
      }
      P.fase='fim';manda();
      const campeao=w,pessoas=seats.filter(p=>p&&!p.bot).length;
      const rows=seats.filter(Boolean).filter(p=>!bot(p.u)||p.u===campeao).map(p=>({u:p.u,n:p.n,c:p.c,s:p.u===campeao?3:P.win.includes(p.u)?2:1,w:p.u===campeao}))
        .sort((a,b)=>b.s-a.s);
      C.finish({title:'🏆 '+info(campeao).n+' é o campeão',rows,unit:'',pessoas,
        html:'<p>Semifinais: <b>'+esc(info(P.win[0]).n)+'</b> e <b>'+esc(info(P.win[1]).n)+'</b> avançaram.</p>'});
    }
    function abreRodada(){
      const[a,b]=pair();
      if(!a||!b||P.gone[a]||P.gone[b]){fimDeDuelo(!a||P.gone[a]?b:a);return}
      P.fase='espera';P.res=null;P.alvo=-1;S.ans={};S.t=bot(a)&&bot(b)?.5:1.2+Math.random()*1.8;manda();
    }
    function mostraAlvo(){
      P.fase='alvo';P.n++;P.alvo=Math.floor(Math.random()*5);S.ans={};S.t=(PRAZO+FOLGA)/1000;
      S.botAt=pair().map(u=>bot(u)?{u,ms:Math.max(280,[1150,900,720,560][gdi]+Math.random()*420-100),sym:Math.random()<.86?vence(P.alvo):Math.floor(Math.random()*5),t:0}:null);
      manda();
    }
    function resolve(){
      const[a,b]=pair(),ok=u=>S.ans[u]&&S.ans[u].sym===vence(P.alvo);
      let w=-1;
      if(ok(a)&&ok(b))w=S.ans[a].ms<=S.ans[b].ms?0:1;else if(ok(a))w=0;else if(ok(b))w=1;
      if(w>=0)P.sc[w]++;
      P.res={w,ms:[S.ans[a]?S.ans[a].ms:null,S.ans[b]?S.ans[b].ms:null],ok:[!!ok(a),!!ok(b)]};
      P.fase='ponto';S.t=bot(a)&&bot(b)?.6:1.7;manda();
    }
    function responde(u,sym,ms){
      if(P.fase!=='alvo'&&P.fase!=='espera')return;
      if(lado(u)<0||S.ans[u])return;
      if(P.fase==='espera'){S.ans[u]={sym:-1,ms:0};return} /* queimou a largada */
      S.ans[u]={sym,ms:Math.max(0,Math.min(PRAZO,Math.round(ms)||PRAZO))};
      if(pair().every(x=>S.ans[x]))resolve();
    }
    function toca(sym){
      if(S.over||lado(me)<0)return;
      if(P.fase!=='alvo'&&P.fase!=='espera')return;
      if(S.meu&&S.meu.n===(P.fase==='alvo'?P.n:P.n+1))return;
      const cedo=P.fase==='espera',ms=cedo?0:performance.now()-S.vistoEm;
      S.meu={n:cedo?P.n+1:P.n,sym,cedo};
      if(cedo){fx5('trErro');S.meu.n=P.n+1}else fx5('click');
      if(host)responde(me,sym,ms);else C.send('tmove',{k:'press',n:P.n,cedo:cedo?1:0,sym,ms:Math.round(ms)});
    }
    function step(dt){
      if(S.over||Date.now()<C.t0)return;
      if(!host)return;
      S.t-=dt;
      if(P.fase==='intro'){if(S.t<=0)abreRodada()}
      else if(P.fase==='espera'){
        if(S.t<=0){const cedo={...S.ans};mostraAlvo();Object.assign(S.ans,cedo);if(pair().every(x=>S.ans[x]))resolve()}
      }else if(P.fase==='alvo'){
        S.botAt.forEach(b=>{if(b&&!S.ans[b.u]){b.t+=dt*1000;if(b.t>=b.ms)responde(b.u,b.sym,b.ms)}});
        if(P.fase==='alvo'&&S.t<=0)resolve();
      }else if(P.fase==='ponto'){
        if(S.t<=0){const w=P.sc[0]>=ALVO?0:P.sc[1]>=ALVO?1:-1;if(w>=0)fimDeDuelo(pair()[w]);else abreRodada()}
      }
    }
    /* sons e cronômetro local seguem o estado, venha ele daqui ou do anfitrião */
    function segue(){
      if(P.fase==='alvo'&&S.visto!==P.n){S.visto=P.n;S.vistoEm=performance.now();fx5('trGo')}
      const tag=P.fase+':'+P.m+':'+P.sc.join('-');
      if(P.fase==='ponto'&&S.soou!==tag){S.soou=tag;const l=lado(me);if(l>=0){const meu=P.res&&P.res.w===l;fx5(meu?'trPonto':'trErro');if(!meu&&P.res&&P.res.w>=0)S.perdi++}}
    }
    function premia(){
      if(S.rw)return;
      const campeao=P.win[2];if(!campeao)return;
      const ganhei=campeao===me,pessoas=seats.filter(p=>p&&!p.bot).length;
      S.rw={ob:Math.round((ganhei?28:7)*gdMul38(C.gd)),why:'Torneio Relâmpago'};
      if(ganhei){
        tally(q=>{q.w=(q.w||0)+1;if(pessoas>=2)q.mesa=1;if(!S.perdi)q.inv=1});
        C.achieve?.('tr_campeao');if(pessoas>=2)C.achieve?.('tr_mesa');if(!S.perdi)C.achieve?.('tr_invicto');
      }
    }

    const BTN=[];
    function chave(x){
      const caixa=(X,Y,w,u,vivo,win)=>{
        x.fillStyle=win?'rgba(244,201,93,.28)':vivo?'#241a3a':'#17121f';rr21(x,X,Y,w,26,7);x.fill();
        x.strokeStyle=u===me?'#7fd6ff':win?'#f4c95d':'#4a3b66';x.lineWidth=u===me?2.5:1.5;x.stroke();
        GX.hud.text(x,u?info(u).n:(P.pairs[2].includes(u)?'—':'a definir'),X+w/2,Y+13,{size:12,al:'center',col:u?'#f4ecff':'#7d6c9c',w:700,max:w-10});
      };
      FASE.slice(0,2).forEach((f,i)=>{
        const X=i?250:14;
        GX.hud.text(x,f.toUpperCase(),X+108,18,{size:11,al:'center',col:P.m===i&&P.fase!=='fim'?'#f4c95d':'#9a86bd',w:800});
        P.pairs[i].forEach((u,j)=>caixa(X,30+j*32,216,u,P.m===i,!!u&&P.win[i]===u));
      });
      GX.hud.text(x,'FINAL',W/2,108,{size:11,al:'center',col:P.m===2?'#f4c95d':'#9a86bd',w:800});
      P.pairs[2].forEach((u,j)=>caixa(j?250:14,120,216,u,P.m===2,!!u&&P.win[2]===u));
      GX.hud.text(x,'×',W/2,133,{size:16,al:'center',col:'#f4c95d'});
    }
    function selo(x,i,cx,cy,r){
      const s=SIM[i];x.fillStyle=GX.rgba(s.c,.22);x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill();x.strokeStyle=s.c;x.lineWidth=3;x.stroke();
      GX.hud.text(x,s.g,cx,cy+2,{size:Math.round(r*1.15),al:'center',col:'#fff',w:700});
    }
    function draw(x){
      segue();BTN.length=0;
      x.fillStyle='#100a1c';x.fillRect(0,0,W,H);
      chave(x);
      const[a,b]=pair(),eu=lado(me);
      [a,b].forEach((u,i)=>{
        const X=i?W-24:24,al=i?'right':'left';
        GX.hud.text(x,u?info(u).n:'—',X,176,{size:15,al,col:u===me?'#7fd6ff':'#f4ecff',w:800,max:200});
        for(let k=0;k<ALVO;k++){x.fillStyle=k<P.sc[i]?'#f4c95d':'#2c2340';x.beginPath();x.arc(i?W-30-k*20:30+k*20,200,7,0,6.283);x.fill()}
        if(P.res&&P.fase==='ponto'){const ms=P.res.ms[i];GX.hud.text(x,ms==null?'sem resposta':P.res.ok[i]?ms+' ms':ms?'errou':'queimou',X,224,{size:12,al,col:P.res.ok[i]?'#8dffc0':'#ff9a8a'})}
      });
      const cx=W/2,cy=330;
      if(P.fase==='alvo'){selo(x,P.alvo,cx,cy,70);GX.hud.text(x,'Toque no que VENCE '+SIM[P.alvo].n,cx,428,{size:15,al:'center',col:'#ffe08a',w:800})}
      else if(P.fase==='espera'){GX.hud.text(x,'…',cx,cy-6,{size:60,al:'center',col:'#9a86bd',w:900});GX.hud.text(x,eu>=0?'Prepare-se. Não toque antes do selo.':'Assistindo ao duelo',cx,428,{size:13,al:'center',col:'#c9b8ec'})}
      else if(P.fase==='ponto'){const w=P.res.w;GX.hud.text(x,w<0?'Ninguém pontuou':'Ponto de '+info(pair()[w]).n,cx,cy,{size:22,al:'center',col:'#ffe08a',w:900,max:W-40});if(P.alvo>=0)GX.hud.text(x,SIM[vence(P.alvo)].n+' vence '+SIM[P.alvo].n,cx,cy+36,{size:13,al:'center',col:'#c9b8ec'})}
      else{GX.hud.text(x,P.fase==='fim'?'🏆 '+info(P.win[2]).n:FASE[P.m],cx,cy,{size:26,al:'center',col:'#f4c95d',w:900,max:W-40});GX.hud.text(x,eu>=0?'Você entra agora':P.fase==='fim'?'campeão do torneio':'Assistindo ao duelo',cx,cy+34,{size:13,al:'center',col:'#c9b8ec'})}
      GX.hud.text(x,'Ciclo: Fé › Natureza › Inexistência › Ilusão › Verdade › Fé',cx,470,{size:11,al:'center',col:'#8e7cb0',max:W-20});
      SIM.forEach((s,i)=>{
        const X=12+i*92,Y=500,off=eu<0||(P.fase!=='alvo'&&P.fase!=='espera');
        BTN.push({i,x:X,y:Y,w:88,h:112});
        const meu=S.meu&&S.meu.sym===i&&S.meu.n>=P.n;
        x.fillStyle=off?'#1a1428':GX.rgba(s.c,meu?.5:.18);rr21(x,X,Y,88,112,12);x.fill();x.strokeStyle=off?'#372c4e':s.c;x.lineWidth=meu?4:2;x.stroke();
        GX.hud.text(x,s.g,X+44,Y+40,{size:34,al:'center',col:off?'#6d5f8a':'#fff'});
        GX.hud.text(x,s.n,X+44,Y+78,{size:11,al:'center',col:off?'#6d5f8a':'#f4ecff',w:700,max:84});
        GX.hud.text(x,String(i+1),X+44,Y+98,{size:11,al:'center',col:'#8e7cb0'});
      });
      GX.vignette&&GX.vignette(x,W,H,{a:.3});
    }
    manda();S.t=2.4;
    return{
      g60intro:{title:'Torneio Relâmpago',sub:'Duas semifinais, uma final, um campeão',acc:'#f4c95d'},
      state:()=>({...P,seats}),reward:()=>{premia();return S.rw},
      next(){return{opt:{...(C.room.opt||{})},label:'Novo torneio'}},
      key(code,down){if(!down)return;const n=/^(?:Digit|Numpad)([1-5])$/.exec(code);if(n)toca(+n[1]-1)},
      ptr(t,x,y){if(t!=='down')return;const b=BTN.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(b)toca(b.i)},
      step(dt){step(dt);segue();if(P.fase==='fim')premia();
        C.hud(GX.chips([{icon:'olho',label:'Fase',value:FASE[P.m]},{icon:'estrela',label:'Placar',value:P.sc[0]+' × '+P.sc[1],tone:'ok'}]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='press'&&lado(p.from)>=0){
          const sym=Math.max(0,Math.min(4,p.sym|0));
          if(p.cedo){if(P.fase==='espera'&&p.n===P.n)responde(p.from,sym,0)}
          else if(p.n===P.n&&P.fase==='alvo')responde(p.from,sym,Number(p.ms));
        }
        if(!host&&p.t==='tstate'&&p.from===C.room.host&&p.k==='st'&&p.s&&Array.isArray(p.s.pairs))Object.assign(P,p.s);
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
  defineArcadeGame('torneio',{name:'Torneio Relâmpago',short:'Torneio',ico:'🏟️',status:'ready',make:torneio,modes:['solo','mesa'],max:4,rec:false,unit:'',W,H,pad:'',
    solo:'🏟️ Entrar na chave',
    desc:'Chave de quatro: duas semifinais e a final em duelos de reflexo pelo Ciclo Elemental.',
    rule:'Aparece um selo. Toque primeiro no Elemento que o vence: Fé vence Natureza, Natureza vence Inexistência, que vence Ilusão, que vence Verdade, que vence Fé. Três pontos fecham o duelo. Tocar antes do selo anula a sua vez. Na Casa de Apostas são quatro pessoas e o campeão leva o pote.',
    keys:'1–5 escolhem o Elemento',touch:'Toque no Elemento'});
  console.info('[Tulpa] Torneio Relâmpago carregado');
})();
