/* ==========================================================================
   TULPA RPG — Busca rápida (Ctrl+K ou ⌘K; no menu, "Busca rápida")
   Carrega ANTES de js/61-init.js. IIFE: publica só T3.paleta.

   Salta para telas, fichas, capítulos do Manual, rituais, tokens do mapa,
   criaturas e ações do Mestre. A lista é montada na hora de abrir, com o que
   a pessoa já pode ver: nada de ficha alheia para jogador, nada do Mestre,
   nada de token escondido. Não executa nada destrutivo: leva até o botão.
   ========================================================================== */
(function(){
  'use strict';
  if(T3.paleta)return;

  function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
  function gm(){return !!camp3()&&isGM6()}

  /* clica num botão do menu (respeita o que o papel pode ver) */
  function navBtn(id){
    var b=document.querySelector('#appRail60 [data-id="'+id+'"]'),m=document.querySelector('#appMore60 [data-mid="'+id+'"]');
    return b&&!b.hidden?b:(m&&!m.hidden?m:null);
  }
  function nav(id){var b=navBtn(id);if(b)b.click()}
  /* vai à Mesa e só então aperta o botão pedido */
  function naMesa(sel,ou){
    nav('mesa');
    var n=0,t=setInterval(function(){
      var e=document.querySelector(sel);
      if(e&&e.getClientRects().length&&!e.disabled){clearInterval(t);if(ou)ou(e);else e.click()}
      else if(++n>40){clearInterval(t);toast('Não encontrei essa ação nesta tela.')}
    },100);
  }
  function fechaDocs(){
    try{if(T3.manualClose)T3.manualClose()}catch(e){}
    try{if(T3.bancada)T3.bancada.close()}catch(e){}
  }
  /* abre o Manual já procurando o nome */
  function noManual(q){
    /* na 1ª vez o Manual espera o estilo dele chegar (js/60d) */
    Promise.resolve(T3.manualOpen()).then(function(){setTimeout(function(){var i=document.getElementById('m31q');if(i){i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}));i.focus()}},120);});
  }

  function itens(){
    var out=[],add=function(tipo,titulo,extra,run){out.push({tipo:tipo,t:titulo,x:extra||'',k:norm(titulo+' '+tipo+' '+(extra||'')),run:run})};
    var c=camp3();

    [['mesa','Visão de Mesa','mapa combate'],['fichas','Fichas','personagens'],['manual','Manual Vivo','regras grimório'],
     ['bancada','Bancada & Investigação','documentos quadro pistas'],['vila','Vila do Perseus','arcade jogos gato'],
     ['sistema','Alterações do Sistema','mestre regras'],['esteticas','Galeria de Estéticas','tema cor aparência'],['voltar','Campanhas','sair trocar']]
    .forEach(function(a){if(navBtn(a[0]))add('Ir para',a[1],a[2],function(){nav(a[0])})});

    if(!c)return out;

    chars3().forEach(function(ch){
      if(!gm()&&ch.ownerId!==uid3())return;
      if(ch.npcLite)return;
      add('Ficha',nm(ch),ch.playerName||'',function(){nav('fichas');setTimeout(function(){loadCharacter(ch.id)},60)});
    });

    if(gm()){
      add('Ação','Ações rápidas nos tokens','dano cura estado',function(){naMesa('#mapStage',function(){T3.mesaViva&&T3.mesaViva.open()})});
      if(c.combat&&c.combat.active)add('Ação','Passar o turno','combate próximo',function(){window.tulpaAdvanceTurn&&window.tulpaAdvanceTurn(true,true)});
      else add('Ação','Iniciar combate','iniciativa',function(){naMesa('#cbStart')});
      add('Ação','Quem está falando','palco retrato narrador',function(){naMesa('.palco-open')});
      add('Ação','Adicionar ou tirar tokens','criatura bestiário npc',function(){naMesa('#mapTools [data-mt="tokens"]')});
      add('Ação','Novo Token NPC','personagem rápido',function(){naMesa('.npc-fab:not(.vis-fab)')});
      add('Ação','Visão dos jogadores','cone sala névoa',function(){naMesa('.vis-fab')});
      add('Ação','Intervalo','pausa descanso',function(){naMesa('#mbPause')});
    }
    add('Ação','Rolar dados','perícia atributo histórico',function(){naMesa('[data-hud="rolls"]')});

    /* tokens que esta pessoa vê no mapa */
    (M6.state.tokens||[]).forEach(function(t){
      if(!gm()&&!mapTokVisible7(t))return;
      var ch=charById(t.charId);if(!ch)return;
      add('Token no mapa',nm(ch),'centralizar',function(){
        naMesa('#mapStage',function(){
          var g=mapCfg7(),W=mapWorld7(),s=t.s||1;
          T3.mapCam({x:(g.ox+(t.x+s/2)*g.cell)/W.W,y:(g.oy+(t.y+s/2)*g.cell)/W.H,z:Math.max(1.4,MAP7.cam.z||1)});mapDraw7();
        });
      });
    });

    try{
      chapters31().forEach(function(cap){
        if(cap.id==='intro')return;
        var D=man31(),titulo=function(x){return D.ttl[x.id]!=null?D.ttl[x.id]:x.h};
        var h=titulo(cap);
        if(h)add('Manual',h,'capítulo',function(){T3.manualOpen(cap.id)});
        cap.secs.forEach(function(s){var n=titulo(s);if(n)add('Manual',n,h,function(){T3.manualOpen(s.id)})});
      });
    }catch(e){console.warn('[paleta] manual',e)}
    try{RITUALS.forEach(function(r){add('Ritual',r.name,r.element,function(){noManual(r.name)})})}catch(e){}
    if(gm())try{T3.beasts().forEach(function(b){add('Criatura',b.name,(b.tier||'')+' bestiário',function(){noManual(b.name)})})}catch(e){}
    return out;
  }

  function busca(lista,q){
    var palavras=norm(q).split(/\s+/).filter(Boolean);
    if(!palavras.length)return lista.filter(function(i){return i.tipo==='Ir para'||i.tipo==='Ação'||i.tipo==='Ficha'}).slice(0,40);
    var nq=palavras.join(' ');
    return lista.filter(function(i){return palavras.every(function(p){return i.k.indexOf(p)>=0})})
      .map(function(i,n){var t=norm(i.t);return {i:i,n:n,s:t===nq?0:t.indexOf(nq)===0?1:t.indexOf(nq)>=0?2:3}})
      .sort(function(a,b){return a.s-b.s||a.n-b.n}).slice(0,40).map(function(a){return a.i});
  }

  var fundo=null,campo,ul,vivo,lista=[],res=[],sel=0,antes=null;
  function pinta(){
    res=busca(lista,campo.value);sel=Math.min(sel,Math.max(0,res.length-1));
    ul.textContent='';
    res.forEach(function(it,n){
      var li=document.createElement('li');li.id='pal-o'+n;li.setAttribute('role','option');li.setAttribute('aria-selected',n===sel?'true':'false');
      var b=document.createElement('b');b.textContent=it.t;var s=document.createElement('small');s.textContent=it.tipo;
      li.appendChild(b);li.appendChild(s);
      li.onclick=function(){sel=n;escolhe()};
      li.onpointermove=function(){if(sel!==n)marca(n)};
      ul.appendChild(li);
    });
    if(res.length)campo.setAttribute('aria-activedescendant','pal-o'+sel);else campo.removeAttribute('aria-activedescendant');
    vivo.textContent=res.length?res.length+(res.length===1?' resultado':' resultados'):'Nada encontrado. Tente outra palavra.';
    vivo.classList.toggle('vazio',!res.length);
  }
  function marca(n){
    var v=ul.children;if(!v.length)return;
    sel=(n+v.length)%v.length;
    for(var i=0;i<v.length;i++)v[i].setAttribute('aria-selected',i===sel?'true':'false');
    campo.setAttribute('aria-activedescendant','pal-o'+sel);
    v[sel].scrollIntoView({block:'nearest'});
  }
  function escolhe(){
    var it=res[sel];if(!it)return;
    close(false);
    if(it.tipo!=='Manual'&&it.tipo!=='Ritual'&&it.tipo!=='Criatura')fechaDocs();
    try{it.run()}catch(e){console.warn('[paleta]',e);toast('Não consegui abrir isso agora.')}
  }
  function open(){
    if(fundo)return true;
    if(T3.dlg&&T3.dlg.aberto())return false;
    var mw=document.getElementById('modalWrap');
    if(mw&&mw.classList.contains('open'))return false;
    if(typeof MG!=='undefined'&&MG.open)return false;
    if(!document.body.classList.contains('has-shell'))return false;
    antes=document.activeElement;
    fundo=document.createElement('div');fundo.className='pal';
    fundo.innerHTML='<div class="pal-box" role="dialog" aria-modal="true" aria-label="Busca rápida">'+
      '<div class="pal-top"><input type="text" class="pal-in" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-label="Buscar em tudo" placeholder="Ficha, regra, ritual, ação…" autocomplete="off" spellcheck="false">'+
      '<button type="button" class="pal-x" aria-label="Fechar a busca">✕</button></div>'+
      '<ul class="pal-list" id="pal-list" role="listbox" aria-label="Resultados"></ul><p class="pal-n" role="status"></p></div>';
    (document.fullscreenElement||document.body).appendChild(fundo);
    campo=fundo.querySelector('.pal-in');ul=fundo.querySelector('.pal-list');vivo=fundo.querySelector('.pal-n');
    try{lista=itens()}catch(e){console.warn('[paleta] itens',e);lista=[]}
    sel=0;pinta();
    campo.oninput=function(){sel=0;pinta()};
    fundo.querySelector('.pal-x').onclick=function(){close()};
    fundo.addEventListener('pointerdown',function(e){e.stopPropagation()});
    fundo.addEventListener('click',function(e){e.stopPropagation();if(e.target===fundo)close()});
    fundo.addEventListener('keydown',function(e){
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();close()}
      else if(e.key==='ArrowDown'){e.preventDefault();marca(sel+1)}
      else if(e.key==='ArrowUp'){e.preventDefault();marca(sel-1)}
      else if(e.key==='Enter'&&e.target===campo){e.preventDefault();escolhe()}
      else if(e.key==='Tab'){e.preventDefault();var x=fundo.querySelector('.pal-x');(document.activeElement===campo?x:campo).focus()}
      else if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();close()}
    });
    campo.focus({preventScroll:true});
    return true;
  }
  function close(volta){
    if(!fundo)return;
    fundo.remove();fundo=null;lista=[];res=[];
    if(volta!==false)try{if(antes&&antes.isConnected&&antes.focus)antes.focus({preventScroll:true})}catch(e){}
  }

  document.addEventListener('keydown',function(e){
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.code!=='KeyK'||e.repeat)return;
    if(fundo){e.preventDefault();close();return}
    if(open())e.preventDefault();
  });
  M6.hooks.leave.push(function(){close(false)});

  T3.paleta={open:open,close:close,items:itens,aberta:function(){return !!fundo}};
})();
