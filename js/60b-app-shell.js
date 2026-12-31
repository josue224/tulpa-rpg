/* ==========================================================================
   TULPA RPG — Onda 1 · App Shell + Controlador do Workspace da Mesa (VTT)
   Carrega ANTES de js/61-init.js. IIFE estrita: zero colisão global.
   Não altera regras de negócio, combate, WebRTC nem Supabase: apenas
   orquestra navegação, painéis retráteis, Modo Foco e atalhos ergonômicos.
   ========================================================================== */
(function(){
  if(window.__as60)return;
  window.__as60=true;

  var LS='t60b.';
  function lsGet(k){try{return localStorage.getItem(LS+k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(LS+k,v)}catch(e){}}
  var mqMobile=window.matchMedia?window.matchMedia('(max-width:860px)'):{matches:false,addEventListener:function(){}};
  /* a partir desta largura a navegação aberta fica fixa e empurra o conteúdo (css/10);
     abaixo dela é uma gaveta temporária por cima, com um fundo que fecha ao tocar */
  var mqDock=window.matchMedia?window.matchMedia('(min-width:1100px)'):{matches:true,addEventListener:function(){}};

  /* ---- Ícones em traço limpo (herdam currentColor de qualquer estética) ---- */
  var IC={
    campanha:'<path d="M5 21V4M5 5c3-2 5 1 8 0s4-1 6-1v9c-2 0-3 0-6 1s-5-2-8 0"/>',
    mesa:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    buscar:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    fichas:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    bancada:'<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><circle cx="11" cy="13" r="2.6"/><path d="M13 15l3 3"/>',
    manual:'<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/>',
    vila:'<path d="M3 21V11l5-4 5 4v10M13 21v-7l4-3 4 3v7M2 21h20"/><path d="M7 21v-5h2v5"/>',
    perseus:'<path d="M5 9l1-5 4 3h4l4-3 1 5v6a7 7 0 01-14 0z"/><circle cx="9.5" cy="12" r=".7"/><circle cx="14.5" cy="12" r=".7"/>',
    sistema:'<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    novidades:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    assistente:'<path d="M5 9 4 3.5 9 6.5h6l5-3L19 9v4.5a7 7 0 0 1-14 0z"/><path d="M9 12h.01M15 12h.01M10.5 16l1.5 1 1.5-1"/>',
    esteticas:'<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    voltar:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
    recolher:'<path d="M15 6l-6 6 6 6"/>',
    mais:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    tour:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    sigil:'<path d="M12 2l10 10-10 10L2 12z"/><path d="M12 8v8M8 12h8"/>'
  };
  function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'}

  /* ---- Helpers seguros ---- */
  function viewK(){try{return viewKey()}catch(e){return 'home'}}
  function inCamp(){try{return !!camp3()}catch(e){return false}}
  function say(m){try{toast(m)}catch(e){}}
  function isGM(){try{return !!isGM6()}catch(e){return false}}
  function arcOK(){try{return typeof T3.canAccessArcade==='function'?!!T3.canAccessArcade():true}catch(e){return true}}
  function combatOn(){try{return !!(camp3()&&camp3().combat&&camp3().combat.active)}catch(e){return false}}
  function press(id){var b=document.getElementById(id);if(b)b.click()}
  function isTyping(el){return !!(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))}

  /* basta a classe "hide": ler offsetWidth forçava o navegador a calcular o layout
     do Manual inteiro antes da hora (segundos no celular) */
  function docOpen(){
    var m=document.getElementById('man31'),y=document.getElementById('sys29');
    if(m&&!m.classList.contains('hide'))return 'manual';
    if(y&&!y.classList.contains('hide'))return 'sistema';
    var bn=document.getElementById('bn60r');
    if(bn&&!bn.classList.contains('hide'))return 'bancada';
    return '';
  }
  function closeDocs(){
    var m=document.getElementById('man31'),y=document.getElementById('sys29');
    if(m&&!m.classList.contains('hide'))press('m31x');
    if(y&&!y.classList.contains('hide'))press('sys29x');
    var bn=document.getElementById('bn60r');
    if(bn&&!bn.classList.contains('hide'))press('bn60rClose');
  }
  function ensureHub(){
    var k=viewK();
    if(k.indexOf('hub')===0)return true;
    if(k.indexOf('sheet')===0){
      try{syncActiveCharacter()}catch(e){}
      try{showPortalPart('campaignHub');return true}catch(e){return false}
    }
    return false;
  }
  function needCamp(){if(inCamp())return true;say('Entre numa campanha primeiro.');return false}

  /* Campanha (a central) e Fichas (a lista) moram na mesma tela do hub: body.cp-fichas diz qual aparece */
  function setLista(on){if(document.body.classList.contains('cp-fichas')!==on)document.body.classList.toggle('cp-fichas',on)}
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#openCharacters'))setLista(true)},true);

  var ITEMS=[
    {id:'campanha', label:'Campanha',             group:'a', key:'6', go:function(){if(needCamp()&&ensureHub()){press('openCharacters');setLista(false);if(T3.central)T3.central.render()}}},
    {id:'mesa',     label:'Mesa',                 group:'a', key:'1', go:function(){if(needCamp()&&ensureHub())press('openTable')}},
    {id:'fichas',   label:'Fichas',               group:'a', key:'2', go:function(){if(needCamp()&&ensureHub())press('openCharacters')}},
    {id:'manual',   label:'Documentos',           group:'a', key:'3', tip:'Documentos: abre o Manual Vivo (Alt+3)', go:function(){if(needCamp()&&T3.manualOpen)T3.manualOpen()}},
    {id:'vila',     label:'Vila do Perseus', short:'Vila', group:'a', key:'4', go:function(){if(!needCamp())return;if(T3.vilaOpen)T3.vilaOpen()}, vis:arcOK},
    {id:'bancada',  label:'Bancada & Investigação', short:'Bancada', group:'c', more:1, key:'5', go:function(){if(needCamp()&&T3.bancada)T3.bancada.open()}},
    {id:'sistema',  label:'Alterações do Sistema',group:'c', more:1,  go:function(){if(T3.sysOpen)T3.sysOpen()}, vis:isGM},
    {id:'buscar',   label:'Busca rápida', short:'Buscar',  group:'d', pe:1, over:1, tip:'Busca rápida (Ctrl+K)', go:function(){if(T3.paleta)T3.paleta.open()}},
    {id:'assistente', label:'Assistente (Perseus)', short:'Perseus', group:'d', pe:1, go:function(){var c=document.getElementById('t3Cat');if(c)c.click()}, over:1},
    {id:'esteticas',label:'Aparência', group:'d', pe:1, tip:'Aparência e galeria de estéticas', go:function(){if(T3.openSettings)T3.openSettings()}},
    {id:'novidades',label:'Novidades', group:'d', more:1,  go:function(){if(T3.openGuide)T3.openGuide('new')}},
    {id:'tour',     label:'Tour guiado',        group:'d', more:1,  go:function(){if(T3.tour)T3.tour.start()}},
    {id:'voltar',   label:'Trocar de campanha ou sair', short:'Campanhas', group:'d', more:1,  go:function(){if(ensureHub())press('backDashboard');else if(T3.back)T3.back()}}
  ];

  /* more: só em "Mais" (e na barra aberta) · pe: no pé da barra; no celular vai para "Mais" */
  var GROUPS={a:'Campanha',c:'Consulta',d:'Ajustes'};
  var rail=null,more=null,moreBg=null,moreBtn=null,railBg=null,els={},caps={};
  var railPinned=lsGet('rail')==='1';
  var focusMode=false;

  function mkItem(it,inMore){
    var b=document.createElement('button');
    b.type='button';b.className='rl-item';b.dataset.id=it.id;
    b.dataset.tip=it.tip||(it.key?it.label+' (Alt+'+it.key+')':it.label);
    if(it.more&&!inMore)b.dataset.more='1';
    /* sem title: recolhida, a barra mostra a própria dica (data-tip); aberta, mostra o nome */
    b.setAttribute('aria-label',it.label);
    b.innerHTML='<span class="rl-ico">'+svg(it.id)+'</span><span class="rl-lbl">'+it.label+'</span>'+
      (it.short&&!inMore?'<span class="rl-sh">'+it.short+'</span>':'');
    b.onclick=function(){
      closeMore();collapse();
      /* a busca abre por cima: não fecha o Manual nem a Bancada */
      if(it.over){it.go();return}
      var d=docOpen();
      if(d&&d===it.id)return;
      if(d)closeDocs();
      it.go();
    };
    return b;
  }
  function li(el){var l=document.createElement('li');l.appendChild(el);return l}
  /* título do grupo (só aparece com a navegação aberta) */
  function cap(group){
    var p=document.createElement('p');p.className='rl-cap';p.textContent=GROUPS[group];p.setAttribute('aria-hidden','true');
    caps[group]=p;return p;
  }
  function list(group){
    var ul=document.createElement('ul');ul.className='rl-list';ul.setAttribute('aria-label',GROUPS[group]);
    ITEMS.forEach(function(it){
      if(it.group!==group)return;
      var b=mkItem(it,false),l=li(b);if(it.more)l.className='rl-so-aberta';els[it.id]=b;ul.appendChild(l);
    });
    return ul;
  }

  function build(){
    if(document.getElementById('appRail60'))return;
    rail=document.createElement('nav');rail.id='appRail60';rail.hidden=true;
    rail.setAttribute('aria-label','Navegação principal');

    var brand=document.createElement('button');brand.type='button';brand.className='rl-brand';
    brand.setAttribute('aria-label','Expandir ou recolher a navegação');
    brand.setAttribute('aria-expanded','false');brand.title='Expandir navegação ([)';
    brand.innerHTML='<span class="rl-ico">'+svg('sigil')+'</span><span class="rl-camp"><b>TULPA RPG</b><small id="rlCamp60"></small></span>';
    brand.onclick=function(){toggleRail()};
    rail.appendChild(brand);

    rail.appendChild(cap('a'));rail.appendChild(list('a'));
    var s1=document.createElement('hr');s1.className='rl-sep';rail.appendChild(s1);
    rail.appendChild(cap('c'));rail.appendChild(list('c'));
    var g=document.createElement('div');g.className='rl-grow';rail.appendChild(g);
    rail.appendChild(cap('d'));rail.appendChild(list('d'));

    var col=document.createElement('button');col.type='button';col.className='rl-item rl-collapse';
    col.dataset.tip='Expandir / Recolher ([)';
    col.setAttribute('aria-label','Expandir a navegação');
    col.innerHTML='<span class="rl-ico">'+svg('recolher')+'</span><span class="rl-lbl">Recolher</span>';
    col.onclick=function(){toggleRail()};
    rail.appendChild(col);

    /* "Mais": menu ao lado da barra; no celular, folha que sobe com fundo */
    var mi=document.createElement('button');mi.type='button';mi.className='rl-item rl-more';
    mi.setAttribute('aria-label','Mais opções');mi.setAttribute('aria-expanded','false');
    mi.innerHTML='<span class="rl-ico">'+svg('mais')+'</span><span class="rl-lbl">Mais</span>';
    mi.onclick=function(e){e.stopPropagation();toggleMore()};
    moreBtn=mi;
    var mli=li(mi);mli.className='rl-li-mais';rail.querySelectorAll('.rl-list')[2].appendChild(mli);

    moreBg=document.createElement('div');moreBg.id='appMoreBg60';moreBg.hidden=true;
    moreBg.onclick=closeMore;

    more=document.createElement('div');more.id='appMore60';more.hidden=true;more.setAttribute('role','menu');
    ITEMS.forEach(function(it){
      if(!it.more&&!it.pe)return;
      var b=mkItem(it,true);b.dataset.mid=it.id;if(it.pe)b.classList.add('rl-mob');b.setAttribute('role','menuitem');more.appendChild(b);
    });
    var larga=document.createElement('button');larga.type='button';larga.className='rl-item rl-larga';larga.setAttribute('role','menuitem');
    larga.innerHTML='<span class="rl-ico">'+svg('recolher')+'</span><span class="rl-lbl">Abrir a barra com os nomes</span>';
    larga.onclick=function(e){e.stopPropagation();closeMore();toggleRail()};
    more.appendChild(larga);

    railBg=document.createElement('div');railBg.id='appRailBg60';railBg.hidden=true;
    railBg.onclick=collapse;

    document.body.appendChild(rail);
    document.body.appendChild(railBg);
    document.body.appendChild(moreBg);
    document.body.appendChild(more);

    document.addEventListener('click',function(e){
      if(more&&!more.hidden&&!more.contains(e.target)&&!moreBtn.contains(e.target))closeMore();
      if(rail.classList.contains('open')&&!rail.contains(e.target))collapse();
    });

    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'){if(more&&!more.hidden){closeMore();moreBtn.focus()}collapse();return}
      if(isTyping(e.target))return;
      if(window.T3&&T3.mg&&T3.mg.open)return;
      if(!document.body.classList.contains('has-shell'))return;

      if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key==='['){
        if(!mqMobile.matches){e.preventDefault();toggleRail()}
        return;
      }
      if(e.altKey&&!e.ctrlKey&&!e.metaKey){
        var k=String(e.key||'').toLowerCase();
        if(k==='f'&&viewK()==='hub:table'){e.preventDefault();toggleFocus();return}
        for(var i=0;i<ITEMS.length;i++){
          if(ITEMS[i].key===k&&els[ITEMS[i].id]&&!els[ITEMS[i].id].hidden){
            e.preventDefault();els[ITEMS[i].id].click();return;
          }
        }
      }
    });
  }

  /* ---- Abrir / recolher: um único ponto cuida da classe, dos rótulos e do conteúdo ----
     body.rail-open (nunca no celular) faz o css/10 trocar --rail-w na barra fixa,
     e tudo que se alinha a ela (ficha, mesa, Manual, Bancada, Alterações, barra de
     combate) acompanha. */
  function setRail(on){
    if(!rail)return;
    on=!!on&&!mqMobile.matches;
    var mudou=rail.classList.contains('open')!==on;
    if(mudou)rail.classList.toggle('open',on);
    if(document.body.classList.contains('rail-open')!==on)document.body.classList.toggle('rail-open',on);
    var br=rail.querySelector('.rl-brand'),col=rail.querySelector('.rl-collapse');
    if(br){br.setAttribute('aria-expanded',on?'true':'false');br.title=on?'Recolher navegação ([)':'Expandir navegação ([)'}
    if(col){
      col.setAttribute('aria-label',on?'Recolher a navegação':'Expandir a navegação');
      col.dataset.tip=on?'Recolher ([)':'Expandir ([)';
    }
    if(railBg){var semFundo=!(on&&!mqDock.matches);if(railBg.hidden!==semFundo)railBg.hidden=semFundo}
    /* o mapa, o Quadro e o Grimório se remedem depois que a largura muda */
    if(mudou)requestAnimationFrame(function(){try{window.dispatchEvent(new Event('resize'))}catch(e){}});
  }
  function toggleRail(){
    var on=!rail.classList.contains('open');
    /* só a barra fixa vira preferência; a gaveta temporária das telas estreitas não */
    if(mqDock.matches){railPinned=on;lsSet('rail',on?'1':'0')}
    setRail(on);
  }
  /* fecha a gaveta temporária; a barra fixa só fecha quando a pessoa manda */
  function collapse(){if(rail&&!mqDock.matches&&rail.classList.contains('open'))setRail(false)}
  function railDefault(){setRail(mqDock.matches&&railPinned)}
  function toggleMore(){
    var on=more.hidden;
    more.hidden=!on;
    if(moreBg)moreBg.hidden=!on;
    moreBtn.setAttribute('aria-expanded',on?'true':'false');
    if(on){var p=[].filter.call(more.children,function(x){return x.getClientRects().length})[0];if(p)p.focus({preventScroll:true})}
  }
  function closeMore(){
    if(more&&!more.hidden){
      more.hidden=true;
      if(moreBg)moreBg.hidden=true;
      moreBtn.setAttribute('aria-expanded','false');
    }
  }

  /* ---- Painéis Retráteis & Modo Foco da Mesa (VTT) ---- */
  /* "seats" é a gaveta das fichas completas: fechada, o Grupo na base do palco basta */
  function seatsOn(){return lsGet('fichas')==='1'}
  function dockOn(){
    var v=lsGet('dock');
    if(v==='1')return true;
    if(v==='0')return false;
    return window.innerWidth>=1360;
  }
  function toggleFocus(){
    focusMode=!focusMode;
    applyMesa();
    if(focusMode)say('Modo Foco ativado (Alt+F para restaurar os painéis).');
  }
  function applyMesa(){
    var b=document.body;
    b.classList.toggle('mesa-seats-off',!seatsOn());
    b.classList.toggle('mesa-dock-on',dockOn());
    b.classList.toggle('mesa-focus',focusMode);

    var s=document.getElementById('mbSeats60');
    var d=document.getElementById('mbDock60');
    var f=document.getElementById('mbFocus60');
    if(s)s.setAttribute('aria-pressed',(!focusMode&&seatsOn())?'true':'false');
    if(d)d.setAttribute('aria-pressed',(!focusMode&&dockOn())?'true':'false');
    if(f)f.setAttribute('aria-pressed',focusMode?'true':'false');

    try{window.dispatchEvent(new Event('resize'))}catch(e){}
  }

  /* ---- Popover "Mais" da barra da Mesa ----
     Move (não recria) os grupos secundários para dentro dele, então todos os
     IDs e handlers dos outros arquivos continuam valendo. Grupos criados
     depois por outros scripts são adotados no próximo sync. */
  var MORE_SEL=['.mb-right','#mbArc26','#mbScr28'];
  function moreOpen(){var p=document.getElementById('mbMore60');return !!(p&&!p.hidden)}
  function moreSet(on){
    var p=document.getElementById('mbMore60'),b=document.getElementById('mbMoreBtn60');
    if(!p||!b)return;
    p.hidden=!on;b.setAttribute('aria-expanded',on?'true':'false');
  }
  function adoptMore(){
    var bar=document.getElementById('mesaBar');
    if(!bar)return;
    var pop=document.getElementById('mbMore60');
    if(!pop){
      pop=document.createElement('div');pop.id='mbMore60';pop.hidden=true;
      pop.setAttribute('role','group');pop.setAttribute('aria-label','Mais ferramentas da mesa');
      var btn=document.createElement('button');
      btn.type='button';btn.className='btn small';btn.id='mbMoreBtn60';
      btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','mbMore60');
      btn.title='Música, imagens, Vila e transmissão';btn.innerHTML='⋯<span class="mb-lbl"> Mais</span>';btn.setAttribute('aria-label','Mais ferramentas da mesa');
      btn.onclick=function(e){e.stopPropagation();moreSet(!moreOpen())};
      bar.appendChild(btn);bar.appendChild(pop);
      document.addEventListener('click',function(e){
        if(moreOpen()&&!pop.contains(e.target)&&e.target!==btn)moreSet(false);
      });
      document.addEventListener('keydown',function(e){
        if(e.key==='Escape'&&moreOpen()){moreSet(false);btn.focus()}
      });
    }
    MORE_SEL.forEach(function(sel){
      var g=bar.querySelector(':scope > '+sel);
      if(g&&g.parentNode!==pop)pop.appendChild(g);
    });
  }

  function ensureMesaTools(){
    var bar=document.getElementById('mesaBar');
    if(bar&&!document.getElementById('mbShell60')){
      var g=document.createElement('div');
      g.id='mbShell60';g.className='mb-group mb-shell60';
      var ib=function(id,ico,rot,tip){return '<button type="button" class="btn small mb-ico" id="'+id+'" title="'+tip+'" aria-label="'+rot+'"><span aria-hidden="true">'+ico+'</span></button>'};
      g.innerHTML=ib('mbK','🔎','Busca rápida','Busca rápida (Ctrl+K)')+
                  ib('mbSeats60','🪪','Fichas do grupo','Fichas completas do grupo')+
                  ib('mbFocus60','⛶','Modo Foco','Modo Foco: mapa em tela máxima (Alt+F). Modo Zen: Shift+F')+
                  ib('mbDock60','◨','Painel lateral','Mostrar ou recolher o painel de combate, rolagens, chat e notas');
      bar.appendChild(g);
      document.getElementById('mbK').onclick=function(){if(T3.paleta)T3.paleta.open()};

      document.getElementById('mbSeats60').onclick=function(){
        if(focusMode){focusMode=false;lsSet('fichas','1');applyMesa();return}
        lsSet('fichas',seatsOn()?'0':'1');
        applyMesa();
      };
      document.getElementById('mbDock60').onclick=function(){
        if(focusMode){focusMode=false;lsSet('dock','1');applyMesa();return}
        var next=!dockOn();
        lsSet('dock',next?'1':'0');
        applyMesa();
      };
      document.getElementById('mbFocus60').onclick=toggleFocus;
      applyMesa();
    }

    adoptMore();
  }

  /* ---- Sincronização de Estado ----
     Só escreve no DOM quando o valor muda: regravar `hidden` gera uma mutação, o
     observador chamava sync de novo e a tela ficava redesenhando a cada quadro. */
  function setHidden(el,h){if(el&&el.hidden!==h)el.hidden=h}
  function setCur(el,on){
    if(on){if(el.getAttribute('aria-current')!=='page')el.setAttribute('aria-current','page')}
    else if(el.hasAttribute('aria-current'))el.removeAttribute('aria-current');
  }
  var lastView='';
  function sync(){
    if(!rail)return;
    var k=viewK();
    var shell=(k.indexOf('hub')===0||k.indexOf('sheet')===0);
    var dk=shell?docOpen():''; /* leitura de layout antes de qualquer escrita */
    var b=document.body;
    b.classList.toggle('has-shell',shell);
    b.classList.toggle('mesa-view',k==='hub:table');
    b.classList.toggle('sheet-view',k.indexOf('sheet')===0);
    setHidden(rail,!shell);
    if(!shell){closeMore();collapse();return}

    b.classList.toggle('doc-open',!!dk);
    var lista=b.classList.contains('cp-fichas');
    var cur={
      campanha:!dk&&k==='hub:chars'&&!lista,
      mesa:!dk&&k==='hub:table',
      fichas:!dk&&((k==='hub:chars'&&lista)||k.indexOf('sheet')===0),
      /* recolhida, "Documentos" responde por tudo que abre como documento */
      manual:dk==='manual'||(!!dk&&!rail.classList.contains('open')),
      sistema:dk==='sistema',
      bancada:dk==='bancada'
    };
    var cmb=combatOn(),vis={};
    ITEMS.forEach(function(it){
      var show=it.vis?!!it.vis():true;
      if(show)vis[it.group]=true;
      [els[it.id],more&&more.querySelector('[data-mid="'+it.id+'"]')].forEach(function(el){
        if(!el)return;
        setHidden(el,!show);
        setCur(el,!!cur[it.id]);
        if(it.id==='mesa')el.classList.toggle('has-alert',cmb&&!cur.mesa);
      });
    });
    /* grupo sem nenhum item (ex.: "Mestre" para o jogador) não mostra título nem divisória */
    Object.keys(caps).forEach(function(g){
      var p=caps[g];setHidden(p,!vis[g]);
      var s=p.previousElementSibling;if(s&&s.classList.contains('rl-sep'))setHidden(s,!vis[g]);
    });

    var camp=document.getElementById('rlCamp60');
    if(camp){
      try{
        var c=camp3();
        var n=c&&c.name?c.name:'';
        if(camp.textContent!==n)camp.textContent=n;
      }catch(e){}
    }

    if(k==='hub:table')ensureMesaTools();
    if(k!==lastView){
      lastView=k;
      if(k==='hub:table')applyMesa();
    }
  }

  function start(){
    build();sync();
    var queued=false;
    var q=function(){
      if(queued)return;
      queued=true;
      requestAnimationFrame(function(){
        queued=false;
        try{sync()}catch(e){console.warn('[as60]',e)}
      });
    };
    try{
      new MutationObserver(q).observe(document.body,{
        subtree:true,attributes:true,attributeFilter:['class','hidden']
      });
    }catch(e){}
    document.addEventListener('click',q,true);
    window.addEventListener('resize',q);
    /* reserva de segurança; com a aba oculta não há o que desenhar */
    setInterval(function(){if(!document.hidden)q()},1200);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)q()});
    if(mqMobile.addEventListener){
      mqMobile.addEventListener('change',function(){closeMore();railDefault();applyMesa()});
      mqDock.addEventListener('change',railDefault);
    }
    railDefault();
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();
