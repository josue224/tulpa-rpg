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

  /* Token ?v=...: o deste próprio script. Com um token por arquivo (tests/tokens.py), o mapa #tulpaTokens do
     index.html diz o de cada arquivo sem tag, e o que não estiver nele usa a versão do site (tulpa-build) */
  var VER='2027010250';
  try{
    var cs=document.currentScript||document.querySelector('script[src*="60d-arcade-loader"]');
    if(cs&&cs.src){
      var m=cs.src.match(/[?&]v=([^&]+)/);
      if(m)VER=m[1];
    }
  }catch(e){}
  var TOKENS=null;
  try{
    var tj=document.getElementById('tulpaTokens');
    if(tj){TOKENS=JSON.parse(tj.textContent);var mb=document.querySelector('meta[name="tulpa-build"]');if(mb&&mb.content)VER=mb.content.trim()}
  }catch(e){TOKENS=null}
  function tok(src){return TOKENS&&TOKENS[src]||VER}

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
    'js/60zzz-banda.js',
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
    'js/games/estudio.js',
    'js/games/chama-arte.js',
    'js/games/sorvete-arte.js',
    'js/games/labirinto-arte.js',
    'js/games/taverna-arte.js',
    'js/games/corredor-arte.js',
    'js/games/vazio-arte.js',
    'js/games/astral-arte.js',
    'js/games/voo-arte.js',
    'js/games/rinha-arte.js',
    'js/games/julgamento-arte.js',
    'js/games/abismo-arte.js',
    'js/games/doom-arte.js',
    'js/games/corrida-arte.js',
    'js/games/defesa-arte.js',
    'js/games/volley-arte.js',
    'js/games/coleta-arte.js',
    'js/games/poco-arte.js',
    'js/games/rhythm-arte.js',
    'js/games/fuga-arte.js',
    'js/games/ritmo-arte.js',
    'js/games/arenas-arte.js',
    'js/games/mesas-arte.js',
    'js/games/vigilia-sim.js',
    'js/games/vigilia.js',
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
    /* instrumentos e partituras dos jogos de ritmo */
    rhythm:['js/games/estudio.js','js/games/rhythm-arte.js','js/60zzz-banda.js'],fuga:['js/games/estudio.js','js/games/fuga-arte.js','js/60zzz-banda.js'],
    vazio:['js/games/estudio.js','js/games/vazio-arte.js',f('51')],runner:['js/games/estudio.js','js/games/corredor-arte.js',f('51')],
    corrida:['js/games/estudio.js','js/games/corrida-arte.js',f('52')],uno:['js/games/estudio.js','js/games/mesas-arte.js',f('52')],
    santuario:['js/games/estudio.js','js/games/defesa-arte.js',f('53')],trono:['js/games/estudio.js','js/games/mesas-arte.js',f('53')],
    sudoku:['js/games/estudio.js','js/games/mesas-arte.js',f('54')],blast:['js/games/estudio.js','js/games/mesas-arte.js',f('54')],
    doom:['js/games/estudio.js','js/games/doom-arte.js',f('55')],julgamento:['js/games/estudio.js','js/games/julgamento-arte.js',f('55')],
    rinha:['js/games/estudio.js','js/games/rinha-arte.js',f('56')],abismo:['js/games/estudio.js','js/games/abismo-arte.js',f('56')],
    poco:['js/games/estudio.js','js/games/poco-arte.js',f('57')],clicker:['js/games/estudio.js','js/games/mesas-arte.js',f('57')],
    volley:['js/games/estudio.js','js/games/volley-arte.js',f('58')],voo:['js/games/estudio.js','js/games/voo-arte.js',f('58')],
    salto:['js/games/estudio.js','js/games/astral-arte.js',f('59')],coleta:['js/games/estudio.js','js/games/coleta-arte.js',f('59')],
    eco:['js/games/estudio.js','js/games/mesas-arte.js',f('60')],velha:['js/games/estudio.js','js/games/mesas-arte.js',f('60')],
    blackjack:['js/games/estudio.js','js/games/mesas-arte.js',f('60q')],stop:['js/games/estudio.js','js/games/mesas-arte.js',f('60q')],
    codenames:['js/games/estudio.js','js/games/mesas-arte.js',f('60q'),f('60r')],gartic:['js/games/estudio.js','js/games/mesas-arte.js',f('60q'),f('60r')],
    elemental_duo:['js/games/estudio.js','js/games/chama-arte.js',f('60s')],ice_breaker:['js/games/estudio.js','js/games/sorvete-arte.js',f('60s')],
    diner:['js/games/estudio.js','js/games/taverna-arte.js',f('60t')],pacman:['js/games/estudio.js','js/games/labirinto-arte.js',f('60t')],
    termo:['js/games/estudio.js','js/games/mesas-arte.js','js/games/termo.js'],
    slither:['js/games/estudio.js','js/games/arenas-arte.js','js/games/slither.js'],
    agar:['js/games/estudio.js','js/games/arenas-arte.js','js/games/agar.js'],
    buckshot:['js/games/estudio.js','js/games/mesas-arte.js','js/games/buckshot.js'],
    dama:['js/games/estudio.js','js/games/mesas-arte.js','js/games/dama.js'],
    tank_boom:['js/games/estudio.js','js/games/arenas-arte.js','js/games/tank_boom.js'],
    battletabs:['js/games/estudio.js','js/games/mesas-arte.js','js/games/battletabs.js'],
    card_jitsu:['js/games/estudio.js','js/games/mesas-arte.js','js/games/card_jitsu.js'],
    sinal:['js/games/estudio.js','js/games/mesas-arte.js','js/games/sinal.js'],
    arena:['js/games/estudio.js','js/games/arenas-arte.js','js/games/arena.js'],
    vinteum:['js/games/estudio.js','js/games/mesas-arte.js','js/games/vinteum.js'],
    ritmo:['js/60zzz-banda.js','js/games/estudio.js','js/games/ritmo-arte.js','js/games/ritmo.js'],
    frequencia:['js/games/estudio.js','js/games/mesas-arte.js','js/games/frequencia.js'],
    torneio:['js/games/estudio.js','js/games/mesas-arte.js','js/games/torneio.js'],
    vigilia:['js/games/estudio.js','js/games/vigilia-sim.js','js/games/vigilia.js']
  };
  var VILA=['js/games/estudio.js','js/60zzp-vila-cena.js','js/60zzp-vila-interiores.js','js/60zzp-vila-lojas.js','js/60zp-vila-motor.js','js/60zs-vila-guarda-roupa.js','js/60zq-vila-areas.js','js/60zz-guarda-memoria.js','js/60zzp-vila3.js'];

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
    cg.innerHTML='<div class="tc-card"><div class="tc-cat" aria-hidden="true"><span class="tc-anel">'+['#ffd860','#60e088','#b898ff','#ff84c4','#64ccff'].map(function(c,i){return'<u style="--c:'+c+';--i:'+i+'"></u>'}).join('')+'</span><img alt="" src="assets/perseus-frente.webp?v='+VER+'"><i></i></div>'+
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
    step:function(p,s){if(!cg)return;cg.querySelector('.tc-bar i').style.transform='scaleX('+Math.max(.04,Math.min(1,p))+')';/* as runas acendem na ordem do Ciclo */Array.prototype.forEach.call(cg.querySelectorAll('.tc-anel u'),function(u,i){u.classList.toggle('on',p*5>=i+.5)});if(s!=null)cg.querySelector('.tc-s').textContent=s},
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
  /* a tela só abre com o estilo (e os pacotes de js) pronto; depois da primeira vez a chamada volta a ser direta */
  function comCss(grupo,fn,o,pacotes){
    return function(){
      var ps=pacotes||[];
      if(cssOk[grupo]&&ps.every(tem))return fn.apply(this,arguments);
      var self=this,args=arguments,vis=false,t=setTimeout(function(){vis=true;carga.show(o)},250);
      return Promise.all([cssDe(grupo)].concat(ps.map(baixa))).then(function(){clearTimeout(t);if(vis)carga.hide();return fn.apply(self,args)},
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
    /* quem abre o Manual depois já encontra os arquivos no cache */
    PACOTE.manual().forEach(function(s){
      if(done[s]||files[s])return;
      var p=document.createElement('link');p.rel='prefetch';p.as='script';p.href=s+'?v='+encodeURIComponent(tok(s));document.head.appendChild(p);
    });
  }

  /* ===================== arquivos ===================== */
  var files={},done={};
  function loadOne(src){
    if(done[src])return Promise.resolve();
    if(files[src])return files[src];
    files[src]=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src=src+'?v='+encodeURIComponent(tok(src));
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
      var q=!!(o&&o.quieto);if(!q)carga.show(o);
      var p=q?Promise.resolve():cssDe('arcade');
      need.forEach(function(src,i){p=p.then(function(){return loadOne(src).then(function(){if(!q)carga.step((i+1)/need.length,(i+1)+' / '+need.length+' módulos')})})});
      return p.then(function(){if(!q)carga.hide();return true},function(e){if(!q)carga.hide(0);throw e});
    });
    chain=run.catch(function(){});
    return run;
  }
  /* ===================== pacotes sob demanda fora do Arcade =====================
     Arquivos de js/ sem <script> no index.html que não são do Arcade. T3.sob(nome) baixa na ordem da lista,
     uma vez só, e devolve uma promessa (true, ou false com aviso se a rede falhar; dá para tentar de novo).
     Cada um envolve funções que já existem quando ele chega: nada posterior pode envolvê-las antes.
     - simbolos: traços antigos dos rituais. Os oficiais já têm arte no js/47; js/46 só pede para ritual sem ela
     - guia: texto das Notas de Atualização (js/24 pede ao abrir)
     - manual: reconciliação, PDF e Grimório (antes de abrir o Manual)
     - bancada: mural, Guia do Mestre e Bancadas (antes de abrir a Bancada; no aparelho do Mestre, também logo
       depois de entrar na campanha, porque é ele que aplica os pedidos dos jogadores)
     - recorte: recortador de imagem */
  var PACOTE={
    simbolos:function(){return['js/45-assets-simbolos-rituais.js']},
    guia:function(){return['js/24b-guia-texto.js']},
    manual:function(){return['js/60p-manual-reconciliar.js','js/60q-manual-pdf.js','js/60u-manual-grimorio.js']},
    bancada:function(){var l=['js/60s-quadro-investigacao.js'];if(mestre())l.push('js/60t-guia-mestre.js');l.push('js/60zt-bancadas.js');return l},
    recorte:function(){return['js/60v-image-cropper.js']}
  };
  function mestre(){try{return!!isGM6()}catch(e){return false}}
  function tem(nome){return PACOTE[nome]().every(function(s){return done[s]})}
  function baixa(nome){return tem(nome)?Promise.resolve(true):loadList(PACOTE[nome](),{quieto:true})}
  function sob(nome,o){
    if(tem(nome))return Promise.resolve(true);
    var vis=false,t=o&&o.quieto?0:setTimeout(function(){vis=true;carga.show(o)},250);
    return baixa(nome).then(function(){clearTimeout(t);if(vis)carga.hide();return true},
      function(e){clearTimeout(t);if(vis)carga.hide(0);if(o&&o.quieto){console.warn('[Tulpa] pacote '+nome,e);return false}return fail(e,'esta parte do site')});
  }
  /* o Mestre recebe a Bancada completa pouco depois de entrar na campanha, sem disputar rede com a abertura */
  function vigiaBancada(){
    var desde=0,camp='',falhas=0;
    var t=setInterval(function(){
      try{
        if(mestre()&&tem('bancada')){clearInterval(t);return}
        var id=M6.loaded&&M6.campId&&mestre()?M6.campId:'';
        if(id!==camp){camp=id;desde=Date.now();return}
        if(!id||Date.now()-desde<Math.min(60000,2500*Math.pow(2,falhas)))return;
        desde=Date.now();
        sob('bancada',{quieto:true}).then(function(ok){falhas=ok?0:falhas+1});
      }catch(e){}
    },1000);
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
    T3.sob=sob;
    window.tulpaToken=tok;
    vigiaBancada();
    /* recortador (js/60v): estas funções existem só até ele chegar e pôr as definitivas no lugar */
    var REC={t:'Abrindo o recortador'};
    T3.cropImage=function(f,o){return sob('recorte',REC).then(function(ok){return ok?T3.cropImage(f,o):null})};
    if(typeof imgSquare6==='function'&&typeof avLoad==='function'){
      imgSquare6=T3._imgSquare=function(f){return sob('recorte',REC).then(function(ok){if(!ok)throw new Error('o recortador não carregou');return imgSquare6(f)})};
      avLoad=T3._avLoad=function(f){return f?sob('recorte',REC).then(function(ok){if(ok)return avLoad(f)}):Promise.resolve()};
    }
    var DOCS={t:'Abrindo os documentos',s:'Preparando a página'};
    /* Manual (js/43) e Alterações (js/40) são chamados pelo nome global */
    if(typeof window.open31==='function')window.open31=T3.manualOpen=comCss('docs',window.open31,DOCS,['manual']);
    if(typeof window.open29==='function')window.open29=T3.open29=comCss('docs',window.open29,DOCS);
    /* Bancadas (js/60r) e leitura (js/60zzj) vêm depois deste arquivo; o Perseus (js/33) ganha camadas depois */
    document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){
      var B=T3.bancada,L=T3.leitura;
      if(B)['open','show','setView'].forEach(function(k){if(typeof B[k]==='function')B[k]=comCss('docs',B[k],DOCS,['bancada'])});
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
