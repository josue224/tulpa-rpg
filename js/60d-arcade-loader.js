/* ==========================================================================
   TULPA RPG — Carregador sob demanda do Tulpa Arcade e da Vila do Perseus
   Carrega ANTES de js/61-init.js. Mantém js/25, js/26 (inclui Levantar a Mão)
   e js/28 (conquistas, broches da mesa e vitrine) ativos na entrada.

   Três níveis, cada arquivo baixado uma única vez (fica em memória):
   1. NÚCLEO (CORE): motor gráfico, jogos-base e infraestrutura do Arcade 2.0,
      trilha, salas/espectador e controles. Vem na 1ª abertura do Arcade.
   2. MÓDULO DO JOGO (GAME): só quando aquele jogo é aberto, criado numa sala
      ou aceito por convite.
   3. VILA (VILA): o Hub do Perseus.
   js/60zo-arcade-meta.js leva o nome, os modos e as conquistas dos jogos que
   ainda não foram baixados, para a vitrine e a sala de troféus ficarem certas.

   Também mostra a Tela de Carregamento (T3.carga) e faz a limpeza da partida
   anterior (timers do jogo, áudio via end(), canvas) ao sair ou recomeçar.
   IIFE estrita: zero colisão de variáveis globais.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__arcLoad60d)return;
  window.__arcLoad60d=true;

  /* Extrai o token ?v=... deste próprio script para manter cache-busting alinhado */
  var VER='2026123109';
  try{
    var cs=document.currentScript||document.querySelector('script[src*="60d-arcade-loader"]');
    if(cs&&cs.src){
      var m=cs.src.match(/[?&]v=([^&]+)/);
      if(m)VER=m[1];
    }
  }catch(e){}

  /* QUEUE = tudo do Arcade, na ordem original. CORE e GAME são recortes dela;
     arquivo novo de jogo entra na QUEUE e em GAME. */
  var QUEUE=[
    'js/60f-arcade-gfx.js',
    'js/29-arcade-jogos-a.js',
    'js/30-arcade-jogos-b.js',
    'js/31-arcade-jogos-c.js',
    'js/34-arcade-3-jogos.js',
    'js/50-arcade2-onda1.js',
    'js/51-arcade2-onda2.js',
    'js/52-arcade2-onda3.js',
    'js/53-arcade2-onda4.js',
    'js/54-arcade2-onda5.js',
    'js/55-arcade2-onda6.js',
    'js/56-arcade2-onda7.js',
    'js/57-arcade2-onda8.js',
    'js/58-arcade2-onda9.js',
    'js/59-arcade2-onda10.js',
    'js/60-arcade2-onda11.js',
    /* trilha sonora, salas sem bots + espectador, inclinação */
    'js/60zh-arcade-ost.js',
    'js/60zi-arcade-sala.js',
    'js/60zj-arcade-controles.js',
    'js/60q-arcade-lote7.js',
    /* depois do lote 7: usa a caixa cifrada dele */
    'js/60r-arcade-lote8.js',
    'js/60s-arcade-lote9.js',
    'js/60t-arcade-lote10.js',
    'js/games/termo.js',
    'js/games/slither.js',
    'js/games/agar.js',
    'js/games/buckshot.js',
    'js/games/dama.js',
    'js/games/tank_boom.js',
    'js/games/battletabs.js',
    'js/games/card_jitsu.js',
    'js/games/sinal.js',
    'js/games/arena.js',
    'js/games/vinteum.js',
    'js/games/ritmo.js',
    'js/games/frequencia.js',
    'js/games/torneio.js',
    'js/60zzm-medalhas.js',
    'js/60zx-casa-pvp.js',
    'js/60zy-tutoriais.js'
  ];
  var META='js/60zo-arcade-meta.js';
  /* núcleo: bases dos jogos antigos, utilitários que os outros usam e as camadas gerais */
  var CORE=[QUEUE[0],QUEUE[1],QUEUE[2],QUEUE[3],QUEUE[4],QUEUE[5],QUEUE[16],QUEUE[17],QUEUE[18],META,'js/60zzm-medalhas.js','js/60zx-casa-pvp.js','js/60zy-tutoriais.js'];
  var f=function(p){for(var i=0;i<QUEUE.length;i++)if(QUEUE[i].indexOf('js/'+p+'-')===0)return QUEUE[i];throw new Error('módulo '+p)};
  /* jogo -> módulos além do núcleo, na ordem. Jogo que não está aqui já vem pronto no núcleo. */
  var GAME={
    vazio:[f('51')],runner:[f('51')],
    corrida:[f('52')],uno:[f('52')],
    santuario:[f('53')],trono:[f('53')],
    sudoku:[f('54')],blast:[f('54')],
    doom:[f('55')],julgamento:[f('55')],
    rinha:[f('56')],abismo:[f('56')],
    poco:[f('57')],clicker:[f('57')],
    volley:[f('58')],voo:[f('58')],
    salto:[f('59')],coleta:[f('59')],
    eco:[f('60')],velha:[f('60')],
    blackjack:[f('60q')],stop:[f('60q')],
    codenames:[f('60q'),f('60r')],gartic:[f('60q'),f('60r')],
    elemental_duo:[f('60s')],ice_breaker:[f('60s')],
    diner:[f('60t')],pacman:[f('60t')],
    termo:['js/games/termo.js'],
    slither:['js/games/slither.js'],
    agar:['js/games/agar.js'],
    buckshot:['js/games/buckshot.js'],
    dama:['js/games/dama.js'],
    tank_boom:['js/games/tank_boom.js'],
    battletabs:['js/games/battletabs.js'],
    card_jitsu:['js/games/card_jitsu.js'],
    sinal:['js/games/sinal.js'],
    arena:['js/games/arena.js'],
    vinteum:['js/games/vinteum.js'],
    ritmo:['js/games/ritmo.js'],
    frequencia:['js/games/frequencia.js'],
    torneio:['js/games/torneio.js']
  };
  var VILA=['js/60zp-vila-motor.js','js/60zs-vila-guarda-roupa.js','js/60zq-vila-areas.js','js/60zz-guarda-memoria.js','js/60zzp-vila3.js'];

  var TIPS=[
    'O Perseus recomenda: beba água entre uma partida e outra.',
    'Cada jogo roda só no seu aparelho. A mesa só entra quando você cria uma sala.',
    'Aposta amistosa começa em zero. Óbolos não mexem nas regras do RPG.',
    'No Hub, clique no chão e o seu Perseus vai andando.',
    'O botão Mapa leva você a qualquer loja ou minigame na hora.',
    'Fé, Natureza, Inexistência, Ilusão, Verdade: o Dojo cobra o Ciclo de cor.',
    'Perseus com fome joga pior? Não. Mas ele reclama.'
  ];

  /* ===================== tela de carregamento ===================== */
  var cg=null,cgN=0,cgAt=0,cgOff=0;
  function cargaEl(){
    if(cg&&cg.isConnected)return cg;
    cg=document.createElement('div');cg.id='tulpaCarga';cg.setAttribute('role','status');cg.setAttribute('aria-live','polite');
    cg.innerHTML='<div class="tc-card"><div class="tc-cat" aria-hidden="true"><img alt="" src="assets/perseus-frente.webp?v='+VER+'"><i></i></div>'+
      '<b class="tc-t"></b><div class="tc-bar" aria-hidden="true"><i></i></div><small class="tc-s"></small><p class="tc-tip"></p></div>';
    var im=cg.querySelector('img');im.onerror=function(){im.replaceWith(Object.assign(document.createElement('span'),{textContent:'🐱',className:'tc-fb'}))};
    document.body.appendChild(cg);
    return cg;
  }
  var carga={
    show:function(o){
      o=o||{};clearTimeout(cgOff);var el=cargaEl();
      if(!el.classList.contains('on')){cgAt=Date.now();el.querySelector('.tc-tip').textContent=TIPS[Math.floor(Math.random()*TIPS.length)]}
      el.querySelector('.tc-t').textContent=o.t||'Carregando…';
      el.querySelector('.tc-s').textContent=o.s||'';
      carga.step(o.p||0.08);el.classList.add('on');cgN++;
    },
    step:function(p,s){if(!cg)return;cg.querySelector('.tc-bar i').style.transform='scaleX('+Math.max(.04,Math.min(1,p))+')';if(s!=null)cg.querySelector('.tc-s').textContent=s},
    hide:function(min){
      if(!cg)return;cgN=Math.max(0,cgN-1);if(cgN)return;
      carga.step(1);clearTimeout(cgOff);
      cgOff=setTimeout(function(){if(cg&&!cgN)cg.classList.remove('on')},Math.max(0,(min==null?260:min)-(Date.now()-cgAt)));
    },
    visible:function(){return!!cg&&cg.classList.contains('on')}
  };

  /* ===================== folhas de estilo sob demanda =====================
     As <link data-css="GRUPO" disabled> do index.html não são baixadas na abertura. Ligar a própria
     tag mantém a ordem da cascata. T3.cssDe('docs'|'arcade') devolve uma promessa e pode ser repetido. */
  var cssOk={},cssP={};
  function cssLiga(l){
    /* navegador antigo que ignora disabled na tag já baixou a folha */
    if(l.sheet){l.disabled=false;l.removeAttribute('disabled');return Promise.resolve()}
    return new Promise(function(ok,no){
      var t=setTimeout(function(){l.sheet?ok():ruim()},15000);
      function ruim(){
        clearTimeout(t);
        /* tag nova, desligada, no mesmo lugar: permite tentar de novo */
        var n=l.cloneNode();n.setAttribute('disabled','');l.replaceWith(n);
        no(new Error('Falha ao carregar '+l.getAttribute('href')));
      }
      l.onload=function(){clearTimeout(t);ok()};
      l.onerror=ruim;
      l.disabled=false;l.removeAttribute('disabled');
    });
  }
  function cssDe(grupo){
    if(cssOk[grupo])return Promise.resolve(true);
    if(!cssP[grupo])cssP[grupo]=Promise.all([].map.call(document.querySelectorAll('link[data-css="'+grupo+'"][disabled]'),cssLiga))
      .then(function(){cssOk[grupo]=true;return true},function(e){cssP[grupo]=null;throw e});
    return cssP[grupo];
  }
  /* a tela só abre com o estilo pronto; depois da primeira vez a chamada volta a ser direta */
  function comCss(grupo,fn,o){
    return function(){
      if(cssOk[grupo])return fn.apply(this,arguments);
      var self=this,args=arguments,vis=false,t=setTimeout(function(){vis=true;carga.show(o)},250);
      return cssDe(grupo).then(function(){clearTimeout(t);if(vis)carga.hide();return fn.apply(self,args)},
        function(e){clearTimeout(t);if(vis)carga.hide(0);return fail(e,'esta tela')});
    };
  }
  /* deixa os documentos no cache do navegador, sem aplicar, quando a página já está quieta */
  function cssAdianta(){
    try{if(navigator.connection&&navigator.connection.saveData)return}catch(e){}
    if(cssOk.docs||cssP.docs)return;
    document.querySelectorAll('link[data-css="docs"][disabled]').forEach(function(l){
      var p=document.createElement('link');p.rel='prefetch';p.as='style';p.href=l.href;document.head.appendChild(p);
    });
  }

  /* ===================== arquivos ===================== */
  var files={},done={};
  function loadOne(src){
    if(done[src])return Promise.resolve();
    if(files[src])return files[src];
    files[src]=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src=src+'?v='+encodeURIComponent(VER);
      s.async=false;
      s.onload=function(){done[src]=1;resolve()};
      s.onerror=function(){delete files[src];s.remove();reject(new Error('Falha ao carregar '+src))};
      document.body.appendChild(s);
    });
    return files[src];
  }
  /* uma fila só: dois pedidos ao mesmo tempo nunca trocam a ordem dos arquivos */
  var chain=Promise.resolve();
  function loadList(list,o){
    var run=chain.then(function(){
      var need=list.filter(function(s){return!done[s]});
      if(!need.length)return true;
      carga.show(o);
      var p=cssDe('arcade');
      need.forEach(function(src,i){p=p.then(function(){return loadOne(src).then(function(){carga.step((i+1)/need.length,(i+1)+' / '+need.length+' módulos')})})});
      return p.then(function(){carga.hide();return true},function(e){carga.hide(0);throw e});
    });
    chain=run.catch(function(){});
    return run;
  }
  function fail(err,what){
    console.error('[Tulpa] Erro ao carregar '+what+':',err);
    try{toast('Não foi possível carregar '+what+'. Verifique sua conexão e tente novamente.')}catch(e){}
    return false;
  }

  /* ===================== núcleo ===================== */
  var origMgOpen=typeof window.mgOpen==='function'?window.mgOpen:null;
  var origT3MgOpen=window.T3&&typeof T3.mgOpen==='function'?T3.mgOpen:origMgOpen;
  var origJoin=typeof window.mgJoinRoom==='function'?window.mgJoinRoom:null;
  var coreOk=false,inflight=null;

  function restoreOriginals(){
    if(origMgOpen&&window.mgOpen===lazyMgOpen)window.mgOpen=origMgOpen;
    if(window.T3&&T3.mgOpen===lazyMgOpen)T3.mgOpen=origT3MgOpen||window.mgOpen;
  }
  function installLazy(){
    if(origMgOpen)window.mgOpen=lazyMgOpen;
    if(origJoin)window.mgJoinRoom=lazyJoin;
    if(window.T3)T3.mgOpen=lazyMgOpen;
  }

  function ensureCore(){
    if(coreOk)return Promise.resolve(true);
    if(inflight)return inflight;
    /* Restaura as referências originais ANTES de injetar os módulos,
       garantindo que os wrappers do Arcade 2.0 envolvam as funções reais. */
    restoreOriginals();
    inflight=loadList(CORE,{t:'Abrindo o Tulpa Arcade',s:'Preparando o salão'}).then(function(){
      coreOk=true;inflight=null;
      /* o convite continua esperando até aqui: nenhum módulo do núcleo envolve a entrada em sala */
      if(origJoin&&window.mgJoinRoom===lazyJoin)window.mgJoinRoom=origJoin;
      hookGames();
      console.info('[Tulpa] Núcleo do Arcade carregado ('+CORE.length+' módulos)');
      return true;
    },function(err){inflight=null;installLazy();return fail(err,'o Tulpa Arcade')});
    return inflight;
  }

  function ready(g){return coreOk&&(GAME[g]||[]).every(function(s){return done[s]})}
  function titleOf(g){try{var d=GAMES12[g];return d?d.ico+' '+d.name:'o jogo'}catch(e){return'o jogo'}}
  function ensureGame(g){
    return ensureCore().then(function(ok){
      if(!ok)return false;
      if(ready(g))return true;
      var t=titleOf(g);
      return loadList(GAME[g]||[],{t:t,s:'Baixando só este jogo'}).then(function(){return true},function(e){return fail(e,t)});
    });
  }
  /* tudo de uma vez: sala de troféus, ranking e testes */
  function ensureArcadeLoaded(){
    return ensureCore().then(function(ok){
      if(!ok)return false;
      return loadList(QUEUE,{t:'Carregando o Tulpa Arcade completo',s:'Todos os jogos'}).then(function(){return true},function(e){return fail(e,'o Tulpa Arcade')});
    });
  }

  /* ===================== limpeza da partida ===================== */
  function dispose(){
    try{
      if(MG.g){try{MG.g.end&&MG.g.end()}catch(e){console.warn('[carga] fim da partida',e)}MG.g=null}
      if(MG.raf){cancelAnimationFrame(MG.raf);MG.raf=0}
      if(MG.cv){MG.cv.width=1;MG.cv.height=1}
      MG.cv=null;MG.x=null;MG.drawn=null;MG.say=null;MG.C=null;
    }catch(e){console.warn('[carga] limpeza',e)}
  }

  /* Os pontos de entrada de um jogo esperam o módulo dele. Com o módulo já baixado, tudo é síncrono como antes. */
  var pend=0;
  function gate(name,gameOf,onWait){
    var orig=window[name];
    if(typeof orig!=='function')return;
    window[name]=function(){
      var args=arguments,self=this,g=gameOf.apply(null,args);
      if(!g||!GAMES12[g]||ready(g))return orig.apply(self,args);
      var tk=++pend,room=MG.room;
      if(onWait)onWait(g);
      return ensureGame(g).then(function(ok){
        /* a pessoa desistiu ou escolheu outra coisa enquanto baixava */
        if(!ok||tk!==pend||(name==='mgStartLocal'&&MG.room!==room))return;
        return orig.apply(self,args);
      });
    };
  }
  function hookGames(){
    {var _sl=window.mgStartLocal;window.mgStartLocal=function(){dispose();return _sl.apply(this,arguments)}}
    gate('mgStartLocal',function(room){return room&&room.g});
    gate('mgCreate',function(g){return g});
    gate('mgDiffPick',function(g){return g});
    gate('mgJoinRoom',function(id){var x=MG.rooms[id];return x&&x.r.g});
    {var _lr=window.mgLeaveRoom;window.mgLeaveRoom=function(){pend++;var had=!!MG.g,out=_lr.apply(this,arguments);if(had)dispose();return out}}
  }

  function allowedNow(){
    try{
      if(window.T3&&typeof T3.canAccessArcade==='function')return !!T3.canAccessArcade();
    }catch(e){}
    return true;
  }
  /* abre o que foi pedido depois que o núcleo chega */
  function lazy(orig,current,self){
    return function(){
      var args=arguments;
      /* não baixa nada se a pessoa está bloqueada pela call ativa */
      if(!coreOk&&!allowedNow()){if(orig)return orig.apply(this,args);return}
      return ensureCore().then(function(ok){
        if(!ok)return;
        var fn=current();
        if(fn&&fn!==self())return fn.apply(null,args);
        if(orig)return orig.apply(null,args);
      });
    };
  }
  var lazyMgOpen=lazy(origMgOpen,function(){return window.mgOpen},function(){return lazyMgOpen});
  /* convite aceito antes de o Arcade existir neste aparelho */
  function lazyJoin(id){
    return ensureCore().then(function(ok){if(ok&&window.mgJoinRoom!==lazyJoin)return window.mgJoinRoom(id)});
  }

  /* ===================== Vila do Perseus ===================== */
  function openVila(){
    if(!allowedNow()){try{toast('Com a call ativa, a Vila abre só no ⏸ Intervalo.')}catch(e){}return Promise.resolve(false)}
    return loadList(VILA,{t:'Entrando na Vila do Perseus',s:'Varrendo as calçadas'}).then(function(){T3.vila.open();return true},function(e){return fail(e,'a Vila do Perseus')});
  }

  installLazy();
  if(window.T3){
    T3.cssDe=cssDe;
    var DOCS={t:'Abrindo os documentos',s:'Preparando a página'};
    /* Manual (js/43) e Alterações (js/40) são chamados pelo nome global */
    if(typeof window.open31==='function')window.open31=T3.manualOpen=comCss('docs',window.open31,DOCS);
    if(typeof window.open29==='function')window.open29=T3.open29=comCss('docs',window.open29,DOCS);
    /* Bancadas (js/60r) e leitura (js/60zzj) vêm depois deste arquivo; o Perseus (js/33) ganha camadas depois */
    document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){
      var B=T3.bancada,L=T3.leitura;
      if(B)['open','show','setView'].forEach(function(k){if(typeof B[k]==='function')B[k]=comCss('docs',B[k],DOCS)});
      if(L&&L.open)L.open=comCss('docs',L.open,DOCS);
      if(typeof window.petOpen20==='function')window.petOpen20=T3.petOpen=comCss('arcade',window.petOpen20,{t:'Chamando o Perseus',s:'Arrumando o quarto'});
    },0)});
    window.addEventListener('load',function(){setTimeout(function(){(window.requestIdleCallback||setTimeout)(cssAdianta)},4000)});
    T3.ensureArcadeLoaded=ensureArcadeLoaded;
    T3.carga=carga;
    T3.vilaOpen=openVila;
    T3.arcLoader={ensureCore:ensureCore,ensureGame:ensureGame,ready:ready,dispose:dispose,version:VER,
      queue:QUEUE.slice(),core:CORE.slice(),games:GAME,loaded:function(){return Object.keys(done)}};
  }
})();
