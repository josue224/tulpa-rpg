/* ==========================================================================
   TULPA RPG — Bloco 1 · Onda 2 · Um só "dono do áudio" entre abas
   Carrega ANTES de js/61-init.js. IIFE estrita.

   Duas abas do mesmo usuário tocavam tudo em dobro (música, efeitos, vozes,
   microfone aberto nas duas com o mesmo uid na call): eco e retorno. Agora
   só uma aba é a dona do áudio. As outras continuam recebendo o estado e
   rodando toda a lógica (o aparelho do Mestre segue sendo a autoridade das
   regras), apenas MUDAS, com o aviso "Áudio ativo em outra aba".

   Quem decide:
   1) navigator.locks (trava "tulpa-audio:<uid>"): o navegador solta a trava
      sozinho quando a aba fecha, recarrega ou é descartada. Sem batimento por
      temporizador, que o navegador atrasa em aba oculta. "Assumir aqui" usa
      steal. BroadcastChannel confere se a dona responde (aba travada).
   2) sem navigator.locks: registro em localStorage com número de mandato, e
      mensagens por BroadcastChannel (ou pelo evento "storage").
   Uma aba sozinha sempre vira a dona; usuários diferentes não se afetam.

   Publica T3.abaAudio e window.tulpaAbaMuda(). Evento window
   'tulpa:abaudio' (detail:{muted}). Testes: window.__semLocks, __semBC.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__aba60)return;
  window.__aba60=true;

  var ME=Math.random().toString(36).slice(2,8)+Date.now().toString(36);
  var MSGK='tulpa_aud_msg',RECK='tulpa_aud_reclaim';
  var A={uid:'',st:'off',gen:0,release:null,abort:null,grace:0,safety:0,pong:0,pinging:0,slow:0,last:false};
  var bc=null,banner=null;

  function uidNow(){try{return uid3()||''}catch(e){return''}}
  function locksOk(){return !window.__semLocks&&!!(navigator.locks&&navigator.locks.request)}
  function isMuted(){return A.st!=='off'&&A.st!=='owner'}
  function isOther(){return A.st==='other'||A.st==='grace'}

  /* ---------- transporte entre abas ---------- */
  function post(o){
    o.tab=ME;o.uid=A.uid;o.n=Math.random();
    try{if(bc){bc.postMessage(o);return}}catch(e){}
    try{localStorage.setItem(MSGK,JSON.stringify(o))}catch(e){}
  }
  function onMsg(o){
    if(!o||!A.uid||o.uid!==A.uid||o.tab===ME)return;
    if(o.t==='ping'){if(A.st==='owner')post({t:'pong',to:o.tab})}
    else if(o.t==='pong'){if(o.to===ME)A.pong=Date.now()}
    else if(o.t==='claim'){if(!locksOk())fbCheck()}
    else if(o.t==='bye'){if(!locksOk()&&A.st==='other')setTimeout(function(){var r=read();if(A.st==='other'&&(!r||r.tab===o.tab))fbClaim()},20+Math.random()*200)}
  }
  try{if(!window.__semBC&&typeof BroadcastChannel==='function'){bc=new BroadcastChannel('tulpa-audio');bc.onmessage=function(e){onMsg(e.data)}}}catch(e){bc=null}
  window.addEventListener('storage',function(e){
    if(e.key===MSGK&&e.newValue&&!bc){try{onMsg(JSON.parse(e.newValue))}catch(x){}}
    else if(!locksOk()&&A.uid&&e.key===leaseKey())fbCheck();
  });

  /* ---------- estado ---------- */
  function set(st){
    if(A.st===st){apply();return}
    A.st=st;
    if(st!=='wait')clearTimeout(A.safety);
    apply();
    var m=isMuted();
    if(m!==A.last){
      A.last=m;
      /* fora da pilha de quem chamou (isMuted é consultado no meio de sons e da call) */
      setTimeout(function(){window.dispatchEvent(new CustomEvent('tulpa:abaudio',{detail:{muted:isMuted()}}))},0);
    }
  }
  function own(){clearTimeout(A.grace);set('owner');post({t:'claim'})}
  function becomeOther(){
    clearTimeout(A.grace);clearInterval(A.slow);
    set('other');
    /* reserva sem locks: se a dona morrer sem avisar, esta aba percebe (só a aba muda confere) */
    if(!locksOk())A.slow=setInterval(function(){if(A.st!=='other'){clearInterval(A.slow);return}if(document.visibilityState==='visible')probe()},10000);
  }
  /* a dona responde? Se não responder e esta aba estiver à vista, ela assume (dona travada ou congelada) */
  function probe(){
    if(A.st!=='other'||!A.uid)return;
    if(A.pinging){A.again=1;return}   /* pedido durante uma conferência: confere de novo depois dela */
    A.pinging=1;A.again=0;var t=Date.now(),gen=A.gen;
    post({t:'ping'});
    setTimeout(function(){
      A.pinging=0;
      if(gen!==A.gen||A.st!=='other'||document.visibilityState!=='visible')return;
      if(A.pong>=t){if(A.again)probe();return}
      takeover();
    },locksOk()?3500:1500);
  }

  /* ---------- com navigator.locks ---------- */
  function hold(opts,gen,queued){
    var held=false;
    navigator.locks.request('tulpa-audio:'+A.uid,opts,function(lock){
      if(gen!==A.gen)return null;                     /* pedido velho: solta na hora */
      if(!lock){becomeOther();queue(gen);probe();return null}
      held=true;
      return new Promise(function(res){
        A.release=res;
        /* herdou a vez porque a dona saiu: espera um instante (ela pode só estar recarregando) */
        if(queued){set('grace');A.grace=setTimeout(function(){if(gen===A.gen)own()},1200)}else own();
      });
    }).catch(function(err){
      if(gen!==A.gen)return;
      if(held){A.release=null;var g=++A.gen;becomeOther();queue(g)}   /* outra aba assumiu */
      else if(!queued){console.warn('[áudio] trava',err);own()}       /* sem trava: não deixa a aba muda */
    });
  }
  function queue(gen){
    try{A.abort=new AbortController();hold({signal:A.abort.signal},gen,true)}catch(e){console.warn('[áudio] fila',e)}
  }

  /* ---------- reserva: registro no localStorage ---------- */
  function leaseKey(){return 'tulpa_aud_owner_'+A.uid}
  function read(){try{return JSON.parse(localStorage.getItem(leaseKey())||'null')}catch(e){return null}}
  function fbClaim(){
    var gen=A.gen,r=read();
    try{localStorage.setItem(leaseKey(),JSON.stringify({tab:ME,term:((r&&r.term)||0)+1}))}catch(e){own();return}
    post({t:'claim'});
    setTimeout(function(){
      if(gen!==A.gen)return;
      var r2=read();
      if(!r2||r2.tab===ME)own();else becomeOther();
    },120);
  }
  function fbCheck(){
    if(!A.uid||A.st!=='owner')return;
    var r=read();if(r&&r.tab!==ME)becomeOther();
  }

  /* ---------- ciclo de vida ---------- */
  function reclaimed(){
    try{
      var r=JSON.parse(sessionStorage.getItem(RECK)||'null');sessionStorage.removeItem(RECK);
      return !!(r&&r.uid===A.uid&&Date.now()-r.at<60000);
    }catch(e){return false}
  }
  function start(){
    var gen=++A.gen,back=reclaimed();
    set('wait');
    /* uma aba sozinha nunca pode ficar muda: sem resposta em 2,5 s, assume */
    clearTimeout(A.safety);A.safety=setTimeout(function(){if(gen===A.gen&&A.st==='wait')own()},2500);
    if(locksOk()){
      /* recarregou a aba que tinha o áudio (F5 ou atualização do site): retoma */
      hold(back?{steal:true}:{ifAvailable:true},gen,false);
    }else{
      var r=read();
      if(back||!r||r.tab===ME)fbClaim();else{becomeOther();probe()}
    }
  }
  function drop(){
    A.gen++;clearTimeout(A.grace);clearTimeout(A.safety);clearInterval(A.slow);A.pinging=0;
    if(A.abort){try{A.abort.abort()}catch(e){}A.abort=null}
    if(A.release){try{A.release()}catch(e){}A.release=null}
    if(A.uid&&!locksOk()){var r=read();if(r&&r.tab===ME){try{localStorage.removeItem(leaseKey())}catch(e){}post({t:'bye'})}}
  }
  /* confere o usuário desta aba (login, saída e troca de conta) */
  function ensure(){
    /* a "visão do jogador" do Mestre (js/35) troca o usuário por um instante só para desenhar */
    try{if(typeof VPAINT22!=='undefined'&&VPAINT22)return}catch(e){}
    var u=uidNow();if(u===A.uid)return;
    drop();A.uid=u;
    if(u)start();else set('off');
  }
  function takeover(){
    ensure();
    if(!A.uid||A.st==='owner')return;
    if(A.st==='grace'){own();return}   /* já tem a trava: só deixa de esperar (a geração não muda) */
    var gen=++A.gen;clearTimeout(A.grace);clearInterval(A.slow);
    if(A.abort){try{A.abort.abort()}catch(e){}A.abort=null}
    if(locksOk())hold({steal:true},gen,false);else fbClaim();
  }
  function muted(){ensure();return isMuted()}

  window.addEventListener('pagehide',function(){
    if(!A.uid)return;
    if(A.st==='owner'){try{sessionStorage.setItem(RECK,JSON.stringify({uid:A.uid,at:Date.now()}))}catch(e){}}
    drop();A.uid='';
  });
  window.addEventListener('pageshow',function(e){if(e.persisted)ensure()});
  function back(){
    if(document.visibilityState!=='visible')return;
    ensure();
    if(!locksOk())fbCheck();
    probe();
  }
  document.addEventListener('visibilitychange',back);
  window.addEventListener('focus',back);

  /* ---------- o silêncio da aba ---------- */
  /* WebAudio (efeitos, ambientes, caixinha, Arcade): tudo passa pelo A5.out */
  function gate(){
    try{
      if(!A5.out)return;
      var v=isMuted()?0:.9;
      if(A5.gateV!==v){A5.gateV=v;A5.out.gain.value=v}
    }catch(e){}
  }
  /* <audio> e <video> da página (vozes da call, tela transmitida) */
  function force(el){
    if(!el||!('muted' in el))return;
    if(isMuted()){
      if(el.__abaWas===undefined){el.__abaWas=el.muted}else if(!el.muted)el.__abaWas=false;
      if(!el.muted)el.muted=true;
    }else if(el.__abaWas!==undefined){var w=el.__abaWas;delete el.__abaWas;el.muted=w}
  }
  function forceAll(){var l=document.querySelectorAll('audio,video');for(var i=0;i<l.length;i++)force(l[i])}
  ['volumechange','play','playing'].forEach(function(ev){
    document.addEventListener(ev,function(e){if(isMuted())force(e.target)},true);
  });

  /* o aviso pode virar um botão pequeno, para não ficar sobre os controles do mapa no celular */
  function fold(on){
    A.mini=!!on;if(!banner)return;
    banner.classList.toggle('mini',A.mini);
    var b=banner.firstChild;
    if(A.mini){b.setAttribute('aria-label','Áudio ativo em outra aba. Mostrar o aviso');b.title='Áudio ativo em outra aba'}
    else{b.removeAttribute('aria-label');b.removeAttribute('title')}
  }
  function paintBanner(){
    var on=isOther();
    if(!on){if(banner){banner.remove();banner=null}return}
    if(!banner){
      banner=document.createElement('div');banner.id='abaAudio';banner.setAttribute('role','status');
      var b=document.createElement('button');b.type='button';b.id='abaAudioBtn';
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/></svg><span>Áudio ativo em outra aba — <b>clique para assumir aqui</b></span>';
      b.onclick=function(){
        if(banner.classList.contains('mini')){fold(false);return}   /* recolhido: o primeiro toque só mostra o texto */
        A.asked=1;takeover();
        /* o clique também libera o som que o navegador exige tocar depois de um gesto */
        try{actx()}catch(e){}
        setTimeout(function(){try{if(!isMuted())unlockAudio8()}catch(e){}},60);
      };
      var x=document.createElement('button');x.type='button';x.id='abaAudioMin';x.textContent='–';
      x.setAttribute('aria-label','Recolher o aviso de áudio em outra aba');x.title='Recolher o aviso';
      x.onclick=function(){fold(true);b.focus()};
      banner.appendChild(b);banner.appendChild(x);
      fold(A.mini);
    }
    if(!banner.isConnected&&document.body)document.body.appendChild(banner);
  }
  function apply(){
    try{
      if(document.body&&document.body.classList.contains('aba-muda')!==isOther())document.body.classList.toggle('aba-muda',isOther());
      gate();forceAll();paintBanner();
    }catch(e){console.warn('[áudio] aba',e)}
  }
  {
    var _actx=actx;
    actx=function(){var c=_actx.apply(this,arguments);ensure();gate();return c};
  }

  /* ---------- a call acompanha o dono do áudio (nunca duas abas do mesmo usuário na chamada) ---------- */
  function prefKey(){return 'tulpa_call_'+A.uid}
  function pref(){try{return JSON.parse(localStorage.getItem(prefKey())||'null')||{}}catch(e){return{}}}
  function keep(patch){
    var id=(M6.state.call&&M6.state.call.id)||V8.callId;if(!A.uid||!id)return;
    var p=pref();if(p.id!==id)p={id:id};
    for(var k in patch)p[k]=patch[k];
    try{localStorage.setItem(prefKey(),JSON.stringify(p))}catch(e){}
  }
  var _join=voiceJoin8;
  voiceJoin8=async function(id){
    if(muted()){voiceBar8();return}
    var r=await _join.apply(this,arguments);
    if(isMuted()){if(V8.on)voiceLeave8(true);voiceBar8();voicePaint8();return r}
    /* quem estava mudo continua mudo ao trocar de aba ou recarregar */
    var p=pref();if(V8.on&&p.id===id&&p.muted&&!V8.muted)_mute(true);
    return r;
  };
  var _mute=voiceMute8;
  voiceMute8=function(){var r=_mute.apply(this,arguments);keep({muted:V8.muted});return r};
  var _quit=voiceQuit8;
  voiceQuit8=function(){var r=_quit.apply(this,arguments);if(V8.leftId)keep({left:true});return r};
  var _re=voiceReenter8;
  voiceReenter8=function(){
    if(isMuted()){keep({left:false});V8.leftId='';takeover();return}
    keep({left:false});return _re.apply(this,arguments);
  };
  var _start=voiceStart8;
  voiceStart8=function(){if(isGM6()&&isMuted())takeover();return _start.apply(this,arguments)};
  var _bar=voiceBar8;
  voiceBar8=function(){
    var box=document.getElementById('mbCall'),c=M6.state.call||{};
    if(!box||!c.on||!muted())return _bar.apply(this,arguments);
    var gm=isGM6(),sig='aba|'+gm;
    if(box.dataset.sig===sig)return;box.dataset.sig=sig;
    box.innerHTML='<span class="sub vc-off">📞 A call está na outra aba</span><button type="button" class="btn small" id="vcHere">Trazer para cá</button>'+(gm?'<button type="button" class="btn small danger" id="vcEnd">Encerrar call</button>':'');
    document.getElementById('vcHere').onclick=function(){keep({left:false});V8.leftId='';A.asked=1;takeover()};
    var end=document.getElementById('vcEnd');if(end)end.onclick=async function(){if(await T3.dlg.confirm('Encerrar a call para todos?',{ok:'Encerrar',perigo:true}))voiceEnd8()};
  };
  T3.voiceJoin=voiceJoin8;T3.voiceMute=voiceMute8;T3.voiceQuit=voiceQuit8;T3.voiceReenter=voiceReenter8;T3.voiceStart=voiceStart8;T3.voiceBar=voiceBar8;

  window.addEventListener('tulpa:abaudio',function(){
    try{
      var box=document.getElementById('mbCall');if(box)box.dataset.sig='';
      if(isMuted()){
        /* sai da call só neste aparelho: o estado que o Mestre comanda não muda */
        if(V8.on||V8.joining)voiceLeave8(true);
      }else{
        var c=M6.state.call||{};
        if(camp3()&&c.on&&c.id){
          var p=pref();
          if(p.id===c.id&&p.left&&!isGM6())V8.leftId=c.id;
          else if(V8.leftId!==c.id)voiceJoin8(c.id);
        }
        vRoute8();
      }
      voiceBar8();voicePaint8();renderVol6();audioGateTick8();
      try{T3.musica&&T3.musica.refresh()}catch(e){console.warn('[áudio] música',e)}
      /* confirma só quando a pessoa pediu (quando a aba herda a vez sozinha, o aviso apenas some) */
      if(!isMuted()&&A.asked){A.asked=0;toast('O som agora toca nesta aba.')}
    }catch(e){console.warn('[áudio] troca de aba',e)}
  });

  window.tulpaAbaMuda=muted;
  T3.abaAudio={muted:muted,takeover:takeover,check:ensure,tab:ME,state:function(){return A.st}};
  /* login e troca de conta (leve: só compara o usuário) */
  setInterval(ensure,1500);
  ensure();
})();
