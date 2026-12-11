/* ==========================================================================
   TULPA RPG — Bloco 1 · Onda 1 · Modo Intervalo e mudo rápido
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.

   - O Intervalo trava SÓ a Visão de Mesa (mapa e controles táticos). Ficha,
     Manual, Bancada, Perseus e o resto continuam liberados para os jogadores;
     o chat, a call e a barra da Mesa também.
   - O Mestre pode esconder a tela do Intervalo para mexer na Mesa e retoma a
     sessão por ela, pelo botão do menu ou pela barra da Mesa.
   - Mudo rápido (local do aparelho) sempre à vista. Usa o ponto único do
     js/20: musicVol6 / muteMusic6 (T3.musicOut) e o evento 'tulpa:musicvol'.
   Substitui renderPause6 (js/20). Não grava nada na mesa além do que já era
   gravado pelo Mestre (state.pause).
   ========================================================================== */
(function(){
  'use strict';
  if(window.__iv60)return;
  window.__iv60=true;

  var mq=window.matchMedia?window.matchMedia('(max-width:860px)'):{matches:false};
  var dock=null,timer=null,since=0;

  var IC={
    pause:'<path d="M9 5v14M15 5v14"/>',
    play:'<path d="M8 5l11 7-11 7z"/>',
    som:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/>',
    mudo:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/>'
  };
  function svg(n){return '<svg class="iv-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'}
  function paused(){try{return !!(camp3()&&M6.state&&M6.state.pause&&M6.state.pause.on)}catch(e){return false}}
  /* só jogadores ficam travados; o aparelho do Mestre segue mandando na mesa */
  function locked(){return paused()&&!isGM6()}
  function cls(n,on){var b=document.body;if(b.classList.contains(n)!==!!on)b.classList.toggle(n,!!on)}

  /* ---------- trava dos controles táticos (mapa, combate, rolagens, cartões) ---------- */
  function tactical(){
    return [
      document.getElementById('mapStage'),document.getElementById('cbBar'),
      document.getElementById('cbHud'),document.getElementById('tableCharacters'),
      /* no Grupo travam os personagens e atalhos; o botão do Painel segue vivo */
      document.querySelector('#partyBar .pb-row'),document.querySelector('#partyBar [data-slot="tools"]'),document.querySelector('#partyBar .pb-toggle'),
      document.querySelector('#mesaDock [data-pane="combate"]'),document.querySelector('#mesaDock [data-pane="rolagens"]')
    ];
  }
  function setLock(on){
    tactical().forEach(function(el){
      if(!el)return;
      if(on){if(!el.inert){el.inert=true;el.setAttribute('data-iv-inert','1')}}
      else if(el.hasAttribute('data-iv-inert')){el.inert=false;el.removeAttribute('data-iv-inert')}
    });
  }
  /* teclado e arraste do mapa: a trava de turno continua igual, só ganha mais esta */
  {
    var _cm=canMove7;
    canMove7=function(tok){if(locked())return false;return _cm.apply(this,arguments)};
    T3.canMove=canMove7;
    var _ko=keyOk10;
    keyOk10=function(e){if(locked())return false;return _ko.apply(this,arguments)};
  }

  /* ---------- botões de mudo (todos iguais, um só comportamento) ---------- */
  function paintMute(){
    var m=musicMuted6(),lbl=m?'Desmutar a música (só neste aparelho)':'Mutar a música (só neste aparelho)';
    var all=document.querySelectorAll('[data-iv-mute]');
    for(var i=0;i<all.length;i++){
      var b=all[i],key=m?'1':'0';
      if(b.getAttribute('data-iv-m')===key)continue;
      b.setAttribute('data-iv-m',key);
      b.setAttribute('aria-pressed',m?'true':'false');
      b.setAttribute('aria-label',lbl);b.title=lbl;
      b.innerHTML=svg(m?'mudo':'som')+'<span class="iv-lbl">'+(m?'Desmutar música':'Mutar música')+'</span>';
    }
    var v=document.getElementById('pauseVol');if(v&&document.activeElement!==v)v.value=musicVol6();
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-iv-mute]');
    if(!b)return;
    e.preventDefault();
    muteMusic6();
  });
  /* áudio transmitido por aba ("Só áudio") segue o mesmo mudo */
  function syncShared(){
    try{
      if(typeof SC28==='undefined'||!SC28.view||!SC28.view.audio)return;
      var p=document.getElementById('sc28'),v=p&&p.querySelector('video');if(!v)return;
      var m=!!prefs.musicMuted||MU6.hold;
      if(m&&!v.muted){v.muted=true;v.setAttribute('data-iv-muted','1')}
      else if(!m&&(v.hasAttribute('data-iv-muted')||v.muted)){v.muted=false;v.removeAttribute('data-iv-muted')}
      var s=p.querySelector('[data-sca="snd"]');if(s){s.textContent=v.muted?'🔇':'🔊';s.setAttribute('aria-pressed',String(!v.muted))}
    }catch(e){console.warn('[intervalo] áudio transmitido',e)}
  }
  window.addEventListener('tulpa:musicvol',function(){paintMute();syncShared()});

  /* ---------- aviso fixo do Intervalo fora da Mesa (menu no PC, faixa no celular) ---------- */
  function goMesa(){
    M6.ivMin=false;
    /* o item "Mesa" do menu já fecha o Manual, a Bancada e as Alterações */
    var b=document.querySelector('#appRail60 [data-id="mesa"]');
    if(b)b.click();
    renderPause6();
    setTimeout(function(){var h=document.getElementById('ivTitle');if(h&&h.offsetWidth)h.focus({preventScroll:false})},120);
  }
  function buildDock(){
    if(!dock){
      dock=document.createElement('div');dock.id='ivDock';dock.setAttribute('role','group');dock.setAttribute('aria-label','Intervalo em andamento');
      dock.innerHTML='<button type="button" class="iv-b iv-go">'+svg('pause')+'<span class="iv-lbl">Intervalo</span><span class="iv-t" data-iv-time>00:00</span></button>'+
        '<button type="button" class="iv-b iv-mute" data-iv-mute></button>'+
        '<button type="button" class="iv-b iv-resume">'+svg('play')+'<span class="iv-lbl">Retomar</span></button>';
      dock.querySelector('.iv-go').onclick=goMesa;
      dock.querySelector('.iv-resume').onclick=function(){togglePause6(false)};
    }
    placeDock();
    return dock;
  }
  /* no PC mora dentro do menu lateral (nunca cobre conteúdo); no celular, acima da barra inferior */
  function placeDock(){
    if(!dock)return;
    var rail=document.getElementById('appRail60'),grow=rail&&rail.querySelector('.rl-grow');
    if(!mq.matches&&rail&&grow){if(dock.parentNode!==rail||dock.previousElementSibling!==grow)rail.insertBefore(dock,grow.nextSibling)}
    else if(dock.parentNode!==document.body)document.body.appendChild(dock);
  }
  if(mq.addEventListener)mq.addEventListener('change',placeDock);

  /* ---------- tela do Intervalo sobre a área tática da Mesa ---------- */
  function buildCard(){
    var host=document.getElementById('mesaCenter');if(!host)return null;
    var o=document.getElementById('mesaPause');
    if(!o){
      o=document.createElement('section');o.id='mesaPause';o.setAttribute('role','region');o.setAttribute('aria-labelledby','ivTitle');
      o.innerHTML='<div class="pause-card"><div class="pause-ico" aria-hidden="true">'+svg('pause')+'</div>'+
        '<h2 id="ivTitle" tabindex="-1">Intervalo</h2><p id="pauseMsg"></p>'+
        '<div class="pause-time" id="pauseTime" data-iv-time role="timer" aria-label="Tempo de intervalo">00:00</div>'+
        '<div class="pause-vol"><button type="button" class="btn iv-mute" id="pauseMute" data-iv-mute></button>'+
        '<label for="pauseVol"><span>Volume da música</span><input type="range" id="pauseVol" min="0" max="100" step="1"></label></div>'+
        '<div class="inline pause-act"><button type="button" class="btn primary" id="pauseResume">▶ Retomar a sessão</button>'+
        '<button type="button" class="btn" id="pauseMin">Usar a Mesa durante o Intervalo</button></div></div>';
      host.appendChild(o);
      o.querySelector('#pauseVol').oninput=function(e){setVol6(e.target.value);renderVol6()};
      o.querySelector('#pauseResume').onclick=function(){togglePause6(false)};
      o.querySelector('#pauseMin').onclick=function(){if(!isGM6())return;M6.ivMin=true;renderPause6();
        var g=dock&&dock.querySelector('.iv-go');if(g)g.focus()};
    }else if(o.parentNode!==host)host.appendChild(o);
    return o;
  }

  /* botão de mudo no topo do Arcade e do quarto do Perseus (cobrem a tela toda) */
  function arcadeBtn(){
    var top=document.querySelector('#mgRoot .mg-top');if(!top)return;
    var b=document.getElementById('ivMgMute');
    if(!paused()){if(b)b.remove();return}
    if(!b){
      b=document.createElement('button');b.type='button';b.id='ivMgMute';b.className='mg-tb iv-mute';b.setAttribute('data-iv-mute','');
      top.insertBefore(b,document.getElementById('mgClose'));
    }
    paintMute();
  }
  try{
    new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++)for(var j=0;j<ms[i].addedNodes.length;j++)if(ms[i].addedNodes[j].id==='mgRoot'){setTimeout(arcadeBtn,0);return}
    }).observe(document.body,{childList:true});
  }catch(e){}

  function clock(){
    var s=Math.max(0,Math.floor((Date.now()-(since||Date.now()))/1000));
    var t=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    var all=document.querySelectorAll('[data-iv-time]');
    for(var i=0;i<all.length;i++)if(all[i].textContent!==t)all[i].textContent=t;
    /* a Mesa pode ter sido montada ou remontada depois do início da pausa */
    if(locked())setLock(true);
  }

  renderPause6=function(){
    var on=paused(),gm=on&&isGM6();
    cls('iv-on',on);cls('iv-lock',on&&!gm);cls('iv-gm',gm);
    if(!on){
      cls('iv-min',false);M6.pauseShown=false;M6.ivMin=false;
      setLock(false);clearInterval(timer);timer=null;
      var old=document.getElementById('mesaPause');if(old)old.classList.remove('show');
      arcadeBtn();
      return;
    }
    since=M6.state.pause.since||Date.now();
    var first=!M6.pauseShown;
    if(first){
      M6.pauseShown=true;M6.ivMin=false;
      try{fx5('round')}catch(e){}
      if(!gm){
        toast('⏸ Intervalo: só a Mesa fica pausada. Ficha, Manual, Bancada e o resto continuam liberados.');
        if(document.fullscreenElement&&document.fullscreenElement.id==='mapStage'){try{document.exitFullscreen()}catch(e){}}
      }
    }
    if(!gm)M6.ivMin=false; /* jogadores não escondem a tela do Intervalo */
    cls('iv-min',!!M6.ivMin);
    buildDock();
    dock.querySelector('.iv-resume').hidden=!gm;
    var go=dock.querySelector('.iv-go');
    go.setAttribute('aria-label',gm?'Intervalo: abrir a tela do Intervalo na Mesa':'Intervalo: ir para a Mesa');go.title=go.getAttribute('aria-label');
    var res=dock.querySelector('.iv-resume');res.setAttribute('aria-label','Retomar a sessão');res.title='Retomar a sessão';
    var o=buildCard();
    if(o){
      var fresh=!o.classList.contains('show');
      o.classList.add('show');o.classList.toggle('locked',!gm);
      var msg=gm?'A Mesa está pausada para os jogadores e a música de espera está tocando. Ficha, Manual, Bancada e chat continuam liberados.'
                :'O Mestre pausou a Mesa. Ficha, Manual, Bancada, Perseus e o chat continuam liberados.';
      var p=o.querySelector('#pauseMsg');if(p.textContent!==msg)p.textContent=msg;
      o.querySelector('#pauseResume').hidden=!gm;o.querySelector('#pauseMin').hidden=!gm;
      /* botões do Arcade e do Perseus (js/25 e js/33) entram assim que a tela existe */
      if(fresh){try{if(arcOk12())mgPauseUi()}catch(e){}}
    }
    setLock(!gm);
    paintMute();arcadeBtn();clock();
    if(!timer)timer=setInterval(clock,1000);
  };

  /* a Mesa é montada sob demanda: reaplica quando ela aparece ou muda */
  {
    var _lm=layoutMesa6;
    layoutMesa6=function(){var r=_lm.apply(this,arguments);try{if(paused()||M6.pauseShown)renderPause6()}catch(e){console.warn('[intervalo] mesa',e)}return r};
    T3.mesaLayout=layoutMesa6;
  }
  M6.hooks.leave.push(function(){
    cls('iv-on',false);cls('iv-lock',false);cls('iv-gm',false);cls('iv-min',false);
    M6.pauseShown=false;M6.ivMin=false;setLock(false);clearInterval(timer);timer=null;
  });
})();
