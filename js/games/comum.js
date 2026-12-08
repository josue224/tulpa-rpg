/* ===================================================================
   TULPA · ARCADE · peças comuns dos jogos de js/games/
   Carregado pelo js/60d junto do primeiro jogo novo que for aberto.
   Publica só T3.j8.

   Rede (o anfitrião é a autoridade e o único que chama C.finish):
   - turno():  jogos de mesa. Convidado manda comandos numerados
               ('<pre>a'), repetidos até o retrato ('<pre>s') confirmar.
               O que é segredo viaja cifrado (RSA-OAEP + AES-GCM).
   - aoVivo(): arenas em tempo real. O anfitrião simula em passo fixo;
               convidado manda só a intenção ('<pre>i').
   Jogo local não envia nada: canal de sala só existe com sala criada.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.j8)return;

  const NOW=()=>Date.now();
  const num=v=>Number(v)||0;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const TAU=Math.PI*2;
  const rndInt=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
  const GI=gd=>GD12[gd]??1;
  const FONT='"IBM Plex Sans",system-ui,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

  /* ===================== desenho ===================== */
  function rr(x,a,b,w,h,r,fill,stroke,lw){
    x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h);
    if(fill){x.fillStyle=fill;x.fill()}
    if(stroke){x.strokeStyle=stroke;x.lineWidth=lw||2;x.stroke()}
  }
  function disc(x,a,b,r,fill,stroke,lw){
    x.beginPath();x.arc(a,b,Math.max(0,r),0,TAU);
    if(fill){x.fillStyle=fill;x.fill()}
    if(stroke){x.strokeStyle=stroke;x.lineWidth=lw||2;x.stroke()}
  }
  function txt(x,t,a,b,size,col,align,weight){
    x.font=(weight||700)+' '+size+'px '+FONT;x.textAlign=align||'center';x.textBaseline='middle';x.fillStyle=col||'#fff';x.fillText(t,a,b);
  }

  /* ===================== painel em HTML ===================== */
  function mount(cls,label){
    const game=document.querySelector('#mgMain .mg-game');if(!game)return null;
    game.classList.add('j8',cls);
    game.querySelector('.mg-keys')?.remove();game.querySelector('.mg-rot')?.remove();
    const p=document.createElement('div');p.className='mg-ui j8-panel';p.setAttribute('role','group');p.setAttribute('aria-label',label);
    game.append(p);return p;
  }
  /* repinta só quando muda, sem perder o foco */
  function paint(el,sig,html){
    if(!el||el.dataset.sig===sig)return false;
    const a=document.activeElement,had=a&&el.contains(a)?a.dataset.act:null;
    el.dataset.sig=sig;el.innerHTML=html;
    if(had){const b=el.querySelector('[data-act="'+CSS.escape(had)+'"]:not(:disabled)');b?.focus({preventScroll:true})}
    return true;
  }
  function onAct(el,fn){el&&el.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)fn(b.dataset.act,b)})}
  const btn=(act,label,o={})=>'<button type="button" class="j8-btn'+(o.primary?' primary':'')+(o.on?' on':'')+(o.cls?' '+o.cls:'')+'" data-act="'+act+'"'+(o.off?' disabled':'')+(o.al?' aria-label="'+esc(o.al)+'" title="'+esc(o.al)+'"':'')+(o.on!==undefined?' aria-pressed="'+!!o.on+'"':'')+(o.style?' style="'+o.style+'"':'')+'>'+label+'</button>';
  /* o canvas acompanha o formato do palco (retrato no celular) */
  function aspect(pick){
    const st=document.getElementById('mgStage');if(!st)return false;
    const g=st.closest('.mg-game');
    /* a tela se adapta sozinha: o aviso genérico de girar o celular não se aplica */
    if(g&&!g.classList.contains('j8arena')){g.classList.add('j8arena');g.querySelector('.mg-rot')?.remove()}
    const r=st.getBoundingClientRect();if(r.width<10||r.height<10)return false;
    const[W,H]=pick(r.width,r.height);
    if(MG.W!==W||MG.H!==H){MG.W=W;MG.H=H;mgFit();return true}
    return false;
  }
  /* nas arenas a tela segue a proporção do aparelho, com a menor medida fixa */
  const arena=(base=540)=>aspect((w,h)=>{const k=clamp(w/h,.52,2.1),q=Math.round(k*20)/20;return q>=1?[Math.round(base*q),base]:[base,Math.round(base/q)]});

  /* o anfitrião segue contando mesmo com a aba em segundo plano (sem rAF) */
  function keepAlive(inst,tick){
    let last=NOW();
    const iv=setInterval(()=>{
      if(MG.g!==inst){clearInterval(iv);return}
      const t=NOW();if(!MG.over&&t-last>600){try{tick(Math.min(.5,(t-last)/1000))}catch(e){console.warn('[T12] jogo (2º plano)',e)}last=t}
    },250);
    return{beat(){last=NOW()},stop(){clearInterval(iv)}};
  }

  /* ===================== progresso e conquistas ===================== */
  const pg=g=>prog38()['j8_'+g]||{};
  function progress(g,fn){progPut38(o=>{o['j8_'+g]=o['j8_'+g]||{};fn(o['j8_'+g])})}
  /* lista: [id, ícone, nome, descrição, secreta] */
  function conquistas(g,lista){
    lista.forEach(([id,ico,n,d,secret])=>{
      ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30;
      PROG20[id]=()=>[num(pg(g)[id]),1];
    });
  }
  function ganha(C,g,id){if(pg(g)[id])return;progress(g,q=>q[id]=1);C.achieve?.(id)}
  /* Óbolos e XP do fim de partida (pagos uma vez pelo js/50) */
  function premio(C,res,base=20){
    const m=res&&res.rows&&res.rows.find(q=>q.u===C.me);if(!m)return null;
    const ob=m.w?Math.round(base*gdMul38(C.gd)):4;
    return{ob,xp:Math.round(ob*.6),why:m.w?'vitória':'participação'};
  }
  const eu=C=>C.players.find(p=>p.u===C.me)||C.players[0]||{u:C.me,n:'Você',c:0};

  /* ===================== caixa cifrada ===================== */
  const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const RSA={name:'RSA-OAEP',hash:'SHA-256'};
  const Box={
    ok:()=>!!(window.crypto&&crypto.subtle),
    async pair(){
      const k=await crypto.subtle.generateKey({...RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt']);
      const j=await crypto.subtle.exportKey('jwk',k.publicKey);
      return{priv:k.privateKey,pub:{kty:j.kty,n:j.n,e:j.e}};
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
      if(!b||typeof b.k!=='string'||typeof b.d!=='string'||typeof b.iv!=='string'||b.k.length>600||b.d.length>16000||b.iv.length>40)throw new Error('caixa inválida');
      const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},priv,unb64(b.k));
      const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
      const d=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(b.iv)},aes,unb64(b.d));
      return JSON.parse(new TextDecoder().decode(d));
    }
  };

  /* ===================== entrada atrasada ===================== */
  const WRAP={};
  {const _on=mgOnMsg;mgOnMsg=function(p){
    try{
      const g=p&&WRAP[p.t],r=MG.room;
      /* retrato de uma partida que este aparelho ainda não montou (perdeu o começo
         ou o Arcade estava carregando): monta agora, com a mesma semente e instante */
      if(g&&r&&p.id===r.id&&r.g===g&&p.from===r.host&&r.host!==uid3()&&!p.fim&&Number.isFinite(p.t0)&&MG.open){
        const cur=MG.g;
        if(!cur||cur.j8!==g||p.t0>cur.gid){r.st='play';mgStartLocal(r,p.seed,p.t0)}
      }
    }catch(e){console.warn('[jogos] retrato',e)}
    return _on.apply(this,arguments)}}

  /* ===================== jogos de turno ===================== */
  /* o: {pre, game, view()->público, secret(uid)->privado|null, cmd(a,uid), apply(público,privado)} */
  function turno(C,o){
    const host=!C.net||C.host,S=o.pre+'s',A=o.pre+'a';
    WRAP[S]=o.game;MG_FAST.add(S);
    let dead=false,ver=0,last=0,beat=0,chain=Promise.resolve(),pair=null,hostPub=null,seq=0,gotKey=false,lastSend=0;
    const queue=[],keys={},ack={},chains={};
    if(C.net&&Box.ok())Box.pair().then(p=>{pair=p;if(host)pub();else flush(true)}).catch(e=>console.warn('[jogos] chave',e));
    function pub(){
      if(dead)return;
      if(!C.net){o.apply(o.view(),o.secret?o.secret(C.me):null);return}
      if(!host)return;
      const v=++ver,s=JSON.parse(JSON.stringify(o.view())),secrets={};
      if(o.secret)C.players.forEach(p=>{if(p.u!==C.me){const q=o.secret(p.u);if(q!=null)secrets[p.u]=JSON.parse(JSON.stringify(q))}});
      o.apply(s,o.secret?o.secret(C.me):null);beat=NOW();
      chain=chain.then(async()=>{
        const p={};
        for(const u in secrets){if(!Box.ok())p[u]={c:secrets[u]};else if(keys[u])p[u]={b:await Box.seal(keys[u],secrets[u])}}
        if(!dead)C.send(S,{v,s,p,ack:{...ack},k:pair?pair.pub:null,t0:C.t0,seed:C.seed,fim:!!MG.over});
      }).catch(e=>console.warn('[jogos] retrato',e));
    }
    function flush(force){
      if(dead||host)return;
      if(!force&&NOW()-lastSend<700)return;
      if(Box.ok()&&(!pair||!hostPub)){if(pair&&!gotKey){lastSend=NOW();C.send(A,{n:0,pub:pair.pub})}return}
      const q=queue[0];
      if(!q){if(!gotKey&&pair){lastSend=NOW();C.send(A,{n:0,pub:pair.pub})}return}
      lastSend=NOW();
      if(!Box.ok()){C.send(A,{n:q.n,a:q.a});return}
      Box.seal(hostPub,q.a).then(box=>{if(!dead)C.send(A,{n:q.n,box,pub:pair.pub})}).catch(e=>console.warn('[jogos] cifra',e));
    }
    function send(a){
      if(host){o.cmd(a,C.me);pub();return}
      queue.push({n:++seq,a});flush(true);
    }
    function msg(p){
      if(!C.net||dead)return;
      if(host){
        if(p.t!==A||!C.players.some(q=>q.u===p.from))return;
        if(p.pub&&Box.validPub(p.pub)&&(!keys[p.from]||keys[p.from].n!==p.pub.n)){keys[p.from]=p.pub;pub()}
        const n=num(p.n);if(!n)return;
        chains[p.from]=(chains[p.from]||Promise.resolve()).then(async()=>{
          if(dead||n<=(ack[p.from]||0))return;
          const a=p.box?await Box.open(pair.priv,p.box):p.a;
          if(dead||n<=(ack[p.from]||0)||!a)return;
          ack[p.from]=n;o.cmd(a,p.from);pub();
        }).catch(e=>console.warn('[jogos] comando',e));
        return;
      }
      if(p.t!==S||p.from!==C.room.host||!(num(p.v)>last))return;
      last=num(p.v);if(p.k&&Box.validPub(p.k))hostPub=p.k;
      const done=num(p.ack&&p.ack[C.me]);
      while(queue.length&&queue[0].n<=done){queue.shift();lastSend=0}
      const box=p.p&&p.p[C.me];
      if(box&&box.b&&pair){gotKey=true;Box.open(pair.priv,box.b).then(q=>{if(!dead&&num(p.v)>=last)o.apply(p.s,q)}).catch(e=>console.warn('[jogos] segredo',e))}
      else{if(box&&box.c)gotKey=true;if(!o.secret)gotKey=true;o.apply(p.s,box?box.c||null:null)}
      flush();
    }
    function tick(){
      if(dead||!C.net)return;
      if(host){if(NOW()-beat>1400)pub()}else flush();
    }
    return{host,send,msg,tick,pub,stop(){dead=true}};
  }

  /* ===================== arenas ao vivo ===================== */
  /* o: {pre, game, hz, step(dt), snap(cheio)->obj, load(obj), input()->obj, setInput(uid,obj)} */
  function aoVivo(C,o){
    const host=!C.net||C.host,S=o.pre+'s',I=o.pre+'i',DT=1/60;
    WRAP[S]=o.game;MG_FAST.add(S);MG_FAST.add(I);
    let acc=0,send=0,full=0,lastIn='',lastInAt=0,n=0,got=0,dead=false;
    function sim(dt){
      acc+=Math.min(.5,dt);let k=0;
      while(acc>=DT&&k++<32&&!MG.over&&!dead){acc-=DT;o.step(DT)}
      if(acc>DT*4)acc=0;
      if(!C.net||dead)return;
      send+=dt;full+=dt;
      if(send>=1/o.hz){send=0;const cheio=full>=2.5||n<3;if(cheio)full=0;C.send(S,{n:++n,s:o.snap(cheio),t0:C.t0,seed:C.seed,fim:!!MG.over})}
    }
    return{
      host,
      tick(dt){
        if(dead||NOW()<C.t0)return;
        if(host){sim(dt);return}
        const i=o.input(),s=JSON.stringify(i),t=NOW();
        if((s!==lastIn&&t-lastInAt>60)||t-lastInAt>250){lastIn=s;lastInAt=t;C.send(I,{i})}
      },
      sim,
      msg(p){
        if(!C.net||dead)return;
        if(host){if(p.t===I&&p.i&&typeof p.i==='object'&&C.players.some(q=>q.u===p.from))o.setInput(p.from,p.i);return}
        if(p.t===S&&p.from===C.room.host&&num(p.n)>got&&p.s){got=num(p.n);o.load(p.s)}
      },
      stop(){dead=true}
    };
  }

  /* ===================== botões de toque das arenas ===================== */
  {const _p=padHtml;padHtml=function(p){
    const b=(k,l,al)=>'<button type="button" class="mg-pb wide" data-k="'+k+'" aria-label="'+al+'">'+l+'</button>';
    if(p==='sl63')return'<div></div><div>'+b('Space','⚡ Boost','Boost')+'</div>';
    if(p==='ag63')return'<div>'+b('KeyW','● Ejetar','Ejetar massa')+'</div><div>'+b('Space','✂ Dividir','Dividir')+'</div>';
    if(p==='tk63')return'<div></div><div>'+b('KeyE','💣 Mina','Plantar mina')+'</div>';
    return _p.apply(this,arguments)}}

  /* ===================== direção: teclado, mouse ou dedo ===================== */
  function direcao(){
    const held=new Set();let touch=null,mouse=null,down=false;
    return{
      held,
      get clique(){return down},
      get dedo(){return touch},
      key(code,v){if(v)held.add(code);else held.delete(code)},
      ptr(t,px,py,e){
        if(e&&e.pointerType!=='touch'){mouse=[px,py];if(t==='down')down=true;if(t==='up')down=false;return}
        const id=e?e.pointerId:0;
        if(t==='down'){if(!touch)touch={id,x0:px,y0:py,x:px,y:py}}
        else if(touch&&touch.id===id){if(t==='up')touch=null;else{touch.x=px;touch.y=py}}
        mouse=null;
      },
      /* [dx, dy, força 0..1] ou null quando ninguém está apontando */
      vec(cx,cy,cheio=110){
        let dx=(held.has('KeyD')||held.has('ArrowRight')?1:0)-(held.has('KeyA')||held.has('ArrowLeft')?1:0);
        let dy=(held.has('KeyS')||held.has('ArrowDown')?1:0)-(held.has('KeyW')&&!this.semW||held.has('ArrowUp')?1:0);
        if(dx||dy){const l=Math.hypot(dx,dy);return[dx/l,dy/l,1]}
        if(touch){dx=touch.x-touch.x0;dy=touch.y-touch.y0;const l=Math.hypot(dx,dy);return l>8?[dx/l,dy/l,Math.min(1,l/56)]:null}
        if(mouse){dx=mouse[0]-cx;dy=mouse[1]-cy;const l=Math.hypot(dx,dy);return l>6?[dx/l,dy/l,Math.min(1,l/cheio)]:[0,0,0]}
        return null;
      },
      mouse:()=>mouse,
      draw(x){if(!touch)return;disc(x,touch.x0,touch.y0,44,'rgba(255,255,255,.08)','rgba(255,255,255,.35)',2);const dx=touch.x-touch.x0,dy=touch.y-touch.y0,l=Math.hypot(dx,dy)||1,k=Math.min(l,40)/l;disc(x,touch.x0+dx*k,touch.y0+dy*k,18,'rgba(255,211,107,.7)')},
      solta(){held.clear();touch=null;down=false}
    };
  }

  /* ===================== registro ===================== */
  function jogo(id,def){defineArcadeGame(id,{...GAMES12[id],status:'ready',...def})}

  T3.j8={NOW,num,clamp,TAU,rndInt,GI,FONT,rr,disc,txt,mount,paint,onAct,btn,aspect,arena,keepAlive,pg,progress,conquistas,ganha,premio,eu,Box,turno,aoVivo,direcao,jogo,logic:{}};
  console.info('[Tulpa] Peças comuns dos jogos novos carregadas');
})();
