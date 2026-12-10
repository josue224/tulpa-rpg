/* ===================================================================
   TULPA · Onda 6 — 👥 SALAS SEM BOTS e 👁 MODO ESPECTADOR
   ------------------------------------------------------------------
   Bots: só o UNO e o Volley completam salas com Perseus. O anfitrião
   liga ou desliga em "Preencher vagas com Bots" (room.bots; sem o campo,
   como nas salas antigas, vale ligado). O jogo lê C.room.bots.

   Espectador: quem sai da disputa antes do fim passa a assistir.
   - Corridas e sobrevivência (cada um simula no próprio aparelho): quem
     assiste pede ("spw") e o jogador acompanhado manda um retrato do
     próprio estado (~8 por segundo, "spf") pelo canal da sala. Na hora
     de desenhar, e só nela, o retrato é posto no lugar do estado local e
     tirado logo em seguida. Sem retrato (versão antiga), a câmera segue o
     fantasma pelas posições que o jogo já enviava.
   - Arena compartilhada (Coleta, Eco, Abismo): a tela já é a mesma; a
     barra escolhe quem fica marcado.
   Assistir nunca muda pontuação, física, sorteio, aposta ou resultado, e
   não envia comandos. Nenhum retrato leva informação escondida.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcSala60zi)return;
  window.__arcSala60zi=true;

  /* ================= bots ================= */
  const BOTG={uno:1,volley:1,codenames:1,slither:1,agar:1,tank_boom:1,torneio:1},BKEY='tulpa_arc_bots';
  const botPref=()=>{try{return localStorage.getItem(BKEY)!=='0'}catch(e){return true}};
  const botSave=v=>{try{localStorage.setItem(BKEY,v?'1':'0')}catch(e){}};

  {const _cr=mgCreate;mgCreate=function(g,multi){
    const out=_cr.apply(this,arguments);
    try{if(multi&&BOTG[g]&&MG.room&&MG.room.g===g&&MG.room.bots===undefined){MG.room.bots=botPref();mgPublish();mgLobby()}}catch(e){console.warn('[sala] bots',e)}
    return out}}

  /* "Jogar de novo" depois que todos saíram: sem bot para completar, a sala volta à espera em vez de
     começar uma partida de uma pessoa só */
  {const _go=mgStartHost;mgStartHost=function(){
    const r=MG.room;
    if(r&&r.mode==='multi'&&r.host===uid3()&&r.players.length<2&&!(BOTG[r.g]&&r.bots!==false)){
      r.st='lobby';mgPublish();toast('Precisa de pelo menos 2 pessoas na sala para começar.');mgLobby();return}
    return _go.apply(this,arguments)}}

  function botBox(){
    const r=MG.room,m=document.getElementById('mgMain');
    if(!r||!m||MG.view!=='lobby'||r.mode!=='multi')return;
    const lobby=m.querySelector('.mg-lobby'),list=m.querySelector('.mg-players');if(!lobby||!list||m.querySelector('.bots60'))return;
    const box=document.createElement('div');box.className='bots60';
    if(!BOTG[r.g]){box.classList.add('sem');box.innerHTML='<p class="sub">Este jogo não usa bots: só as pessoas da sala jogam.</p>';list.after(box);return}
    const on=r.bots!==false,host=r.host===uid3(),n=r.players.length;
    let info;
    if(r.g==='uno')info=on?(n<4?`Com ${n} ${n===1?'pessoa':'pessoas'}, ${4-n===1?'1 Perseus completa':(4-n)+' Perseus completam'} a mesa até 4.`:'A mesa já tem gente suficiente: nenhum Perseus entra.'):`Só as pessoas da sala jogam (de 2 a 6). Quem sair no meio deixa a mesa.`;
    else if(r.g==='codenames')info=on?'Papéis sem ninguém ficam com o Perseus, inclusive o de quem sair.':r.opt?.m==='dupla'?'Só pessoas: se alguém da dupla sair, a partida termina.':'Só pessoas: os quatro papéis precisam de gente (de 4 a 6 na sala).';
    else if(r.g==='torneio')info=on?'O Perseus ocupa as vagas que sobrarem na chave de quatro.':'Só pessoas: quem ficar sem adversário avança direto.';
    else if(r.g==='slither'||r.g==='agar'||r.g==='tank_boom')info=on?'Perseus bots enchem a arena junto com as pessoas da sala.':'Só as pessoas da sala entram na arena.';
    else{const a=Math.ceil(n/2),b=Math.floor(n/2);info=on?(a!==b?'Os times ficam desiguais: 1 Perseus completa o time menor.':'Os times estão iguais: nenhum Perseus entra.'):(n<2?'Sem bots, são precisas pelo menos 2 pessoas.':`Times só com pessoas: ${a} × ${b}. Se um time ficar sem ninguém, o outro vence.`)}
    box.innerHTML=`<div class="bots60-row"><span id="bots60L">Preencher vagas com Bots</span>${host?`<button type="button" class="ost-sw" id="bots60Sw" role="switch" aria-checked="${on}" aria-labelledby="bots60L">${on?'Ligado':'Desligado'}</button>`:`<b class="bots60-st">${on?'Ligado':'Desligado'}</b>`}</div><p class="sub" id="bots60Info">${info}</p>`;
    list.after(box);
    const sw=box.querySelector('#bots60Sw');
    if(sw)sw.onclick=()=>{MG.room.bots=!(MG.room.bots!==false);botSave(MG.room.bots);fx5('confirm');mgPublish();mgLobby();document.getElementById('bots60Sw')?.focus()};
    /* o texto de regra que fala dos bots acompanha a escolha */
    if(!on&&r.g==='uno'){const p=m.querySelector('.mg-rule');if(p)p.textContent='Sem bots: jogam só as pessoas da sala. Na aposta com 3 ou mais, o pote vai para o pódio.'}
  }
  {const _lb=mgLobby;mgLobby=function(){const out=_lb.apply(this,arguments);try{botBox()}catch(e){console.warn('[sala] lobby',e)}return out}}

  /* ================= espectador ================= */
  const r2=v=>Math.round(v*100)/100;
  /* copia só dados simples; listas, conjuntos e mapas grandes mandam o fim (o que está na tela) */
  function pack(v,depth=0){
    if(typeof v==='number')return isFinite(v)?r2(v):0;
    if(v===null||typeof v==='boolean'||typeof v==='string')return v;
    if(v instanceof Set)return{$s:[...v].slice(-90)};
    if(depth>2||typeof v!=='object')return undefined;
    if(Array.isArray(v))return v.slice(-90).map(x=>pack(x,depth+1));
    let k=Object.keys(v);if(k.length>90)k=k.slice(-90);
    const o={};k.forEach(q=>{const x=pack(v[q],depth+1);if(x!==undefined)o[q]=x});return o;
  }
  const unpack=v=>{
    if(v&&typeof v==='object'){if(Array.isArray(v.$s))return new Set(v.$s);if(Array.isArray(v))return v.map(unpack);const o={};for(const k in v)o[k]=unpack(v[k]);return o}
    return v};
  const pickKeys=(S,keys)=>{const o={};keys.forEach(k=>{if(S[k]!==undefined)o[k]=pack(S[k])});return o};
  const without=(map,u)=>{const o={...(map||{})};delete o[u];return o};
  /* aplica "view" em "obj" só durante "fn" e devolve tudo como estava */
  function swap(obj,view,fn){
    const had={},old={};
    for(const k in view){had[k]=Object.prototype.hasOwnProperty.call(obj,k);old[k]=obj[k];obj[k]=view[k]}
    try{return fn()}finally{for(const k in view){if(had[k])obj[k]=old[k];else delete obj[k]}}
  }
  const lerpKeys=(a,b,keys,k,wrap)=>{const o={...b};keys.forEach(q=>{if(typeof a[q]==='number'&&typeof b[q]==='number'){if(wrap&&q==='x'&&Math.abs(b[q]-a[q])>wrap/2)return;o[q]=a[q]+(b[q]-a[q])*k}});return o};

  const KEYS_VOO=['y','vy','d','t','score','coins','rings','sh','slow','inv','mag','mini','turbo','gdir','light','saves','flashT','got','pw'];
  const KEYS_SALTO=['x','y','vx','vy','cam','t','maxY','score','sh','mg','jt','wing','inv','f','wind','voidY','orbs','kills','taken','broken','pw','deadE','shots','orbTot'];
  const KEYS_RUN=['d','y','vy','t','runT','gnd','dj','dk','dash','dcd','sh','mag','slow','inv','orbs','taken','pwt','pf','ph','phN','boss','bossN','score','bioShow','bioT'];

  /* adaptadores dos jogos em que cada um simula no próprio aparelho */
  const SOLO={
    voo:{
      done:g=>!!g.st().dead,gone:(g,u)=>!!g.st().gh[u]?.dead,score:v=>`${v.score||0} colunas`,
      frame:g=>pickKeys(g.st(),KEYS_VOO),lerp:['y','d','t'],
      ghost:(g,u)=>{const p=g.st().gh[u];return p&&p.d!=null?{y:p.y,d:p.d,score:p.s|0,sh:0,mini:0,turbo:0,mag:0,slow:0,inv:0,flashT:0,gdir:1}:null},
      draw(g,u,v,fn){const S=g.st();return swap(S,{...v,cam:v.d,dead:false,parts:[],gh:without(S.gh,u)},fn)}
    },
    salto:{
      done:g=>!!g.st().dead,gone:(g,u)=>!!g.st().gh[u]?.dead,score:v=>`${v.score||0} pts`,
      frame:g=>pickKeys(g.st(),KEYS_SALTO),lerp:['x','y','cam','t'],wrap:480,
      ghost:(g,u)=>{const p=g.st().gh[u];return p&&p.y!=null?{x:p.x,y:p.y,cam:Math.max(0,p.y-270),score:p.s|0,maxY:p.y,vy:0,sh:0,mg:0,jt:0,wing:0,inv:0,wind:0,voidY:-400,shots:[]}:null},
      draw(g,u,v,fn){const S=g.st();return swap(S,{...v,dead:false,gh:without(S.gh,u)},fn)}
    },
    runner:{
      done:g=>!!g.st().dead,gone:(g,u)=>!!g.st().gh[u]?.dead,score:v=>`${v.score||0} pts`,
      frame:g=>pickKeys(g.st(),KEYS_RUN),lerp:['d','y','t','runT'],
      ghost:(g,u)=>{const p=g.st().gh[u];return p&&p.d!=null?{d:p.d,y:p.y||0,dk:!!p.k,score:p.s|0,sh:0,mag:0,slow:0,inv:0}:null},
      draw(g,u,v,fn){const S=g.st();return swap(S,{...v,cam:v.d,dead:false,parts:[],gh:without(S.gh,u)},fn)}
    },
    fuga:{
      done:g=>!!g.st().fin,gone:(g,u)=>!!g.st().gh[u]?.fin,score:(v,g)=>`${Math.min(100,Math.floor((v.S?.d||0)/g.L.len*100))}%`,
      frame:g=>{const G=g.st();return{S:pack(G.S),att:G.att,time:r2(G.time)}},lerpIn:'S',lerp:['d','y','t','rot'],
      ghost:(g,u)=>{const G=g.st(),p=G.gh[u];return p&&p.d!=null?{S:{...G.S,d:p.d,y:p.y,m:p.m,mini:p.mi,rot:p.r||0,dead:!!p.dead,coins:[],used:[]},att:p.a||1,time:G.time}:null},
      draw(g,u,v,fn){const G=g.st();return swap(G,{S:{...G.S,...v.S},fin:false,gh:without(G.gh,u),parts:[],att:v.att||1,attT:-1e9,best:0,time:v.time||G.time},fn)}
    },
    vazio:{
      done:g=>!!g.st().fin,gone:(g,u)=>!!g.st().gh[u]?.done,score:v=>`fase ${(v.i||0)+1}`,
      frame:g=>{const G=g.st();return{i:G.i,lt:r2(G.lt),S:pack(G.S)}},lerpIn:'S',lerp:['x','y'],
      ghost:(g,u)=>{const p=g.st().gh[u];return p&&p.x!=null?{i:p.lv|0,lt:0,pos:{x:p.x,y:p.y}}:null},
      draw(g,u,v,fn){
        const G=g.st(),o=MG.C.room.opt||{},c=Math.max(0,Math.min(4,+o.cap||0)),ch=SVCH41[c];if(!ch)return fn();
        const key=c+':'+v.i;let L=g._lv60&&g._lv60[key];
        if(!L){L=svLevel41(c,v.i,MG.C.gd);(g._lv60=g._lv60||{})[key]=L}
        const base=svSt041(L),S=v.S?{...base,...v.S}:{...base,...v.pos};
        return swap(G,{i:v.i,L,S,lt:v.lt||0,fin:false,best:null,parts:[],flash:0,shown:-1e9,gh:without(G.gh,u)},fn)
      }
    },
    /* Labirinto do Véu: o retrato é o labirinto inteiro de quem se acompanha */
    pacman:{
      done:g=>!!g.st().out,gone:(g,u)=>!!g.st().gh[u]?.dead,score:v=>`${v.sc||0} pts`,
      frame:g=>g.specFrame(),lerp:[],ghost:()=>null,
      draw(g,u,v,fn){g.spec=v;try{return fn()}finally{g.spec=null}}
    },
    /* a Corrida já recebe a posição de todos: basta levar a câmera até quem se acompanha */
    corrida:{
      done:g=>{const S=g.st();return !!S.me.done&&!S.finAll&&!S.inter},gone:(g,u)=>!!g.st().gh[u]?.done,score:(v,g,u)=>'em corrida',
      frame:null,
      ghost:(g,u)=>{const p=g.st().gh[u];return p&&p.x!=null?{x:p.x,y:p.y}:null},
      draw(g,u,v,fn){
        const S=g.st(),cam=g._cam60&&g._cam60.u===u?g._cam60:(g._cam60={u,x:v.x,y:v.y});
        cam.x+=(v.x-cam.x)*.18;cam.y+=(v.y-cam.y)*.18;
        const me=S.me,was=me.done;me.done=false;
        try{return swap(S,{cam:[cam.x,cam.y]},fn)}finally{me.done=was}
      }
    }
  };
  /* arenas em que todos veem a mesma tela */
  const SHARED={
    coleta:{
      done:g=>{const m=g.ps().find(p=>p.u===MG.C.me);return!!m&&m.out&&!g.st().end},
      alive:g=>g.ps().filter(p=>!p.out).map(p=>p.u),
      info:(g,u)=>{const p=g.ps().find(q=>q.u===u);return p?`${p.s} pts · ${Math.max(0,p.l)} vida${p.l===1?'':'s'}`:''},
      mark:(g,u)=>{const p=g.ps().find(q=>q.u===u);return p?{x:MG.C.host?p.x:p.dx,y:522}:null}
    },
    eco:{
      done:g=>g.st().dead.has(MG.C.me),
      alive:g=>MG.C.players.filter(p=>!g.st().dead.has(p.u)).map(p=>p.u),
      info:(g,u)=>{const S=g.st(),q=S.prog[u];if(S.ph==='show'||S.ph==='spin')return'observando a sequência';return q?(q.x?'errou nesta rodada':`${q.i} de ${g.exp().length} na sequência`):'ainda não começou'},
      mark:()=>null
    },
    abismo:{
      done:g=>{const S=g.st(),m=S.ps&&S.ps.find(p=>p.u===MG.C.me);return!!m&&m.dead&&!S.over},
      alive:g=>g.st().ps.filter(p=>!p.dead).map(p=>p.u),
      info:(g,u)=>{const p=g.st().ps.find(q=>q.u===u);return p?`vida ${p.hp/2} de ${p.max/2}`:''},
      mark:(g,u)=>{const p=g.st().ps.find(q=>q.u===u);return p?{x:p.x,y:p.y-34}:null}
    }
  };

  /* estado desta partida */
  let W=null;
  const now=()=>performance.now();
  const inRoom=u=>!MG.C?.room?.players||MG.C.room.players.some(p=>p.u===u);
  const who=u=>(MG.C?.players||[]).find(p=>p.u===u)||(MG.room?.players||[]).find(p=>p.u===u)||{n:'?',c:0};
  function aliveList(){
    if(!W||!MG.C)return[];
    const me=MG.C.me,g=W.g;
    if(W.sh)return W.ad.alive(g).filter(u=>u!==me&&inRoom(u));
    return MG.C.players.map(p=>p.u).filter(u=>u!==me&&inRoom(u)&&!W.ad.gone(g,u));
  }
  /* o retrato mais recente (suavizado) ou, sem ele, o fantasma */
  function view(u){
    const f=W.frames[u],t=now();
    if(f&&t-f.at<1200){
      const ad=W.ad;let d=f.cur;
      if(f.prev&&ad.lerp){
        const k=Math.max(0,Math.min(1,(t-f.at)/Math.max(60,f.at-f.prevAt)));
        d=ad.lerpIn?{...f.cur,[ad.lerpIn]:lerpKeys(f.prev[ad.lerpIn]||{},f.cur[ad.lerpIn]||{},ad.lerp,k,ad.wrap)}:lerpKeys(f.prev,f.cur,ad.lerp,k,ad.wrap);
      }
      return{v:unpack(d),live:true};
    }
    const gh=W.ad.ghost&&W.ad.ghost(W.g,u);
    return gh?{v:gh,live:false}:null;
  }

  /* ---------- barra ---------- */
  const EYE='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const ARROW=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d<0?'M15 4l-8 8 8 8':'M9 4l8 8-8 8'}"/></svg>`;
  function bar(){
    let b=document.getElementById('spec60');
    if(b)return b;
    const game=document.querySelector('#mgMain .mg-game'),stage=document.getElementById('mgStage');if(!game||!stage)return null;
    b=document.createElement('div');b.id='spec60';b.className='spec60';b.setAttribute('role','group');b.setAttribute('aria-label','Modo Espectador');
    b.innerHTML=`<span class="spec-tag">${EYE}<span>Modo Espectador</span></span><button type="button" class="spec-nav" data-sp="-1" aria-label="Acompanhar o jogador anterior">${ARROW(-1)}</button><div class="spec-chips"></div><button type="button" class="spec-nav" data-sp="1" aria-label="Acompanhar o próximo jogador">${ARROW(1)}</button><p class="spec-now" role="status"></p>`;
    b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.sp)step(+t.dataset.sp);else if(t.dataset.u)follow(t.dataset.u)});
    game.insertBefore(b,stage);game.classList.add('spec-on');
    return b;
  }
  function paint(){
    const b=bar();if(!b)return;
    const list=aliveList(),sig=list.map(u=>u+':'+who(u).n).join('|')+'#'+W.target;
    if(b.dataset.sig!==sig){
      b.dataset.sig=sig;
      const chips=b.querySelector('.spec-chips'),had=document.activeElement&&chips.contains(document.activeElement)&&document.activeElement.dataset.u;
      chips.innerHTML=list.map(u=>`<button type="button" class="spec-chip" data-u="${esc(u)}" aria-pressed="${u===W.target}"><i style="background:${mgCol(who(u).c)}"></i><span>${esc(who(u).n)}</span></button>`).join('');
      if(had)chips.querySelector(`[data-u="${CSS.escape(had)}"]`)?.focus({preventScroll:true});
      b.querySelectorAll('.spec-nav').forEach(n=>{const off=list.length<2;if(n.disabled!==off)n.disabled=off});
      const on=chips.querySelector('[aria-pressed="true"]');if(on)chips.scrollLeft=Math.max(0,on.offsetLeft-chips.offsetLeft-8);
    }
    const p=b.querySelector('.spec-now');
    let txt='Todos terminaram. Aguardando o resultado…';
    if(W.target){
      txt=`Assistindo ${who(W.target).n}`;
      if(W.sh){const i=W.ad.info(W.g,W.target);if(i)txt+=' · '+i}
      else{const v=view(W.target);if(v){const s=W.target&&W.ad.frame?W.ad.score(v.v,W.g,W.target):'';if(s)txt+=' · '+s;if(!v.live&&W.ad.frame)txt+=' · só a posição'}else txt+=' · esperando o sinal'}
    }
    if(p.textContent!==txt)p.textContent=txt;
  }
  function follow(u){if(!W||!aliveList().includes(u))return false;W.target=u;W.asked=0;paint();ask();return true}
  function step(d){const l=aliveList();if(!l.length)return;const i=l.indexOf(W.target);follow(l[(i+d+l.length)%l.length]||l[0])}
  function ask(){
    if(!W||!W.on||W.sh||!W.ad.frame||!W.target||!MG.C?.net)return;
    const t=now();if(t-W.asked<1400)return;W.asked=t;MG.C.send('spw',{to:W.target});
  }
  function enter(){
    /* MG.spec: o jogo esconde o aviso central de "você caiu", a barra já diz o que está acontecendo */
    W.on=true;MG.spec=true;fx5('confirm');MG.C.hudRaw('');
    /* solta o que estava apertado */
    ['KeyA','KeyD','KeyW','KeyS','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','KeyK'].forEach(k=>{try{W.key.call(W.g,k,false)}catch(e){}});
    try{T3.giro?.stop()}catch(e){}
    paint();
  }
  function leave(){
    MG.spec=false;if(!W)return;W.on=false;W.target=null;
    document.getElementById('spec60')?.remove();document.querySelector('#mgMain .mg-game')?.classList.remove('spec-on');
  }
  function tick(){
    if(!W||W.g!==MG.g)return;
    const done=!MG.over&&Date.now()>=MG.C.t0&&W.ad.done(W.g);
    if(!done){
      if(W.on)leave();
      /* alguém está me assistindo: mando meu retrato */
      const t=now();
      if(!W.sh&&W.ad.frame&&t<W.watched&&t-W.sent>=120){W.sent=t;MG.C.send('spf',{d:W.ad.frame(W.g)})}
      return;
    }
    if(!W.on)enter();
    const l=aliveList();
    if(!l.includes(W.target)){
      /* quem era acompanhado saiu da disputa: passa para o próximo */
      W.target=l[0]||null;W.asked=0;
    }
    ask();paint();
  }
  function drawMark(x,u){
    const m=W.ad.mark(W.g,u);if(!m)return;
    const bob=GFX60.reduced()?0:Math.sin(now()/220)*4;
    x.save();x.translate(m.x,m.y+bob);x.beginPath();x.moveTo(0,0);x.lineTo(-11,-16);x.lineTo(11,-16);x.closePath();
    x.fillStyle='#ffd36b';x.strokeStyle='#14080a';x.lineWidth=3;x.stroke();x.fill();x.restore();
  }

  function attach(){
    const g=MG.g,C=MG.C;W=null;if(!g||!C||!C.net)return;
    const id=C.room.g,ad=SOLO[id]||SHARED[id];if(!ad)return;
    const rec={g,id,ad,sh:!!SHARED[id],on:false,target:null,frames:{},watched:0,sent:0,asked:0,key:g.key,ptr:g.ptr};
    W=rec;
    const hud=C.hud;C.hudRaw=hud;
    C.hud=h=>{if(!(rec.on&&W===rec))hud(h)};
    const _step=g.step,_draw=g.draw;
    g.step=function(dt){const out=_step.apply(this,arguments);if(W===rec)try{tick()}catch(e){console.warn('[espectador]',e)}return out};
    g.draw=function(x){
      if(W!==rec||!rec.on||!rec.target||MG.over)return _draw.apply(this,arguments);
      const u=rec.target;
      if(rec.sh){_draw.apply(this,arguments);try{drawMark(x,u)}catch(e){console.warn('[espectador]',e)}return}
      const v=view(u);if(!v)return _draw.apply(this,arguments);
      /* o nome e a cor do "protagonista" do desenho passam a ser os de quem se acompanha */
      const me=C.players.find(p=>p.u===C.me),w=who(u),old=me?{n:me.n,c:me.c}:null;
      if(me){me.n=w.n;me.c=w.c}
      try{return ad.draw(g,u,v.v,()=>_draw.call(g,x))}
      catch(e){console.warn('[espectador] desenho',e);return _draw.call(g,x)}
      finally{if(me){me.n=old.n;me.c=old.c}}
    };
    /* assistindo: setas trocam de jogador e nenhum comando chega ao jogo (soltar tecla passa) */
    g.key=function(code,down){
      if(W===rec&&rec.on){
        if(down){if(code==='ArrowLeft'||code==='KeyA')step(-1);else if(code==='ArrowRight'||code==='KeyD')step(1);return}
      }
      return rec.key&&rec.key.apply(this,arguments);
    };
    g.ptr=function(t){if(W===rec&&rec.on&&t!=='up')return;return rec.ptr&&rec.ptr.apply(this,arguments)};
  }
  {const _st=mgStartLocal;mgStartLocal=function(){leave();const out=_st.apply(this,arguments);try{attach()}catch(e){console.warn('[espectador] início',e)}return out}}
  {const _o=mgShowOver;mgShowOver=function(){try{leave()}catch(e){}return _o.apply(this,arguments)}}

  /* pedidos e retratos: só da sala atual e de quem está nela */
  MG_FAST.add('spw');MG_FAST.add('spf');
  {const _on=mgOnMsg;mgOnMsg=function(p){
    if(p&&(p.t==='spw'||p.t==='spf')){
      try{
        const r=MG.room;if(!W||!r||p.id!==r.id||!p.from||p.from===uid3()||!r.players.some(q=>q.u===p.from))return;
        if(p.t==='spw'){if(p.to===uid3())W.watched=now()+4000}
        else if(p.d&&typeof p.d==='object'){
          const f=W.frames[p.from],t=now();
          W.frames[p.from]={prev:f&&t-f.at<600?f.cur:null,prevAt:f?f.at:t,cur:p.d,at:t};
        }
      }catch(e){console.warn('[espectador] mensagem',e)}
      return;
    }
    return _on.apply(this,arguments)}}

  T3.arcSpec={bots:{games:Object.keys(BOTG),pref:botPref},games:{solo:Object.keys(SOLO),shared:Object.keys(SHARED)},
    state:()=>W?{id:W.id,on:W.on,target:W.target,alive:aliveList(),shared:W.sh,watched:now()<W.watched,frames:Object.keys(W.frames),view:W.target&&!W.sh?view(W.target):null}:null,
    follow,step};
})();
