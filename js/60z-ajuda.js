/* ==========================================================================
   TULPA RPG — Bloco 1 · Onda 1 · Ajuda contextual (botão "?")
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.
   Publica T3.ajuda = { open(chave), close(), refresh(), topics }.

   - TOPICS: o texto de cada explicação (muda entre Mestre e jogador).
     Antes de afirmar quem vê ou edita algo, confira no código/RLS. Não escreva
     números de regra aqui: o Manual Vivo é a fonte (E.regra / {{r:id}}).
   - SPOTS: onde cada botão entra. refresh() é idempotente e roda de novo quando
     uma tela é redesenhada, então os botões sobrevivem às re-renderizações.
   - Mouse: passar por cima ou focar mostra; clicar fixa. Toque: abre e fecha.
     Esc fecha e devolve o foco ao botão.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__aj60)return;
  window.__aj60=true;

  function gm(){try{return !!isGM6()}catch(e){return false}}
  function ul(a){return '<ul>'+a.filter(Boolean).map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>'}
  function bncView(){try{return T3.bancada&&T3.bancada.view?T3.bancada.view():'docs'}catch(e){return 'docs'}}

  var TOPICS={
    mesa:{t:'Visão de Mesa',h:function(){return '<p>A área compartilhada da sessão: o que está aqui acontece ao vivo para a mesa.</p>'+ul([
      '<b>Em cima:</b> chamada de voz, levantar a mão e o menu <b>⋯ Mais</b> (música, Vila do Perseus e transmissão).',
      gm()?'Quando um jogador levanta a mão, um <b>aviso grande</b> aparece em qualquer tela. <b>Atender / Baixar Mão</b> baixa a mão dele; o botão <b>–</b> recolhe o aviso.':'<b>Levantar a Mão</b> avisa o Mestre sem interromper a cena; toque de novo para abaixar.',
      '<b>Jogadores:</b> cartões com Vitalidade, Essência, Lucidez e estados.',
      '<b>No centro:</b> o mapa. Quando alguém está falando na cena, o retrato aparece sobre ele'+(gm()?'; troque em <b>Quem fala</b>.':'.'),
      '<b>No canto do mapa:</b> <b>Rolagens</b> abre os dados e o histórico; <b>Recursos</b> mostra ou esconde Vital, Essência e Lucidez na sua tela (em combate eles aparecem para todos).',
      '<b>Painel:</b> Combate, Rolagens, Chat, Documentos, Música e Notas.',
      gm()?'<b>Intervalo</b> (em ⋯ Mais) pausa a Mesa dos jogadores; o resto do site continua liberado para eles.':'No <b>Intervalo</b> só a Mesa pausa: Ficha, Manual, Bancada e Perseus continuam liberados.'])}},
    mapa:{t:'Mapa tático',h:function(){return ul([
      gm()?'Você envia e troca mapas, coloca tokens e edita paredes, portas, luz e névoa.':'Você move <b>só o token do seu personagem</b>. Mapas, névoa e paredes são do Mestre.',
      'A <b>câmera e o zoom são só seus</b>: mexer neles não muda a tela de ninguém.',
      'Um clique no token <b>seleciona ou arrasta</b>; <b>dois cliques</b> (ou toque duplo) abrem o menu dele.',
      gm()?'<b>Vários de uma vez:</b> arraste uma caixa no fundo, use <b>Shift + clique</b> ou o botão <b>▣</b>. Arrastar um deles move o grupo; parede e porta fechada param o grupo inteiro; em combate só o token da vez anda.':'',
      gm()?'<b>Duplicar:</b> Ctrl+C e Ctrl+V, ou <b>Duplicar Token</b> no menu. Token de jogador nunca é duplicado. Ctrl+X recorta para colar em outro lugar ou mapa; Ctrl+Z desfaz o grupo movido ou a cópia.':'',
      gm()?'<b>👁 Visão</b> escolhe entre o cone e <b>Sala inteira + portas</b>.':'Quando o Mestre usa a visão por sala, você vê o cômodo inteiro e, pela porta aberta, o que está na direção em que o seu token olha.',
      gm()?'<b>✦ Ações rápidas</b> (tecla R): dano, cura, Essência, Lucidez, estados e iniciativa nos tokens marcados, com Desfazer. <b>Shift+N</b> passa o turno.':'',
      '<b>Régua:</b> arraste para medir a distância em metros.',
      'Em combate, só o token de quem está na vez se move'+(gm()?' (vale também para você; há o botão de destravar para emergências).':'.'),
      'No teclado: vírgula e ponto trocam de token, Enter ou M abrem o menu dele, WASD ou setas andam, Espaço interage e F liga a lanterna, quando o token tiver uma.'])}},
    combate:{t:'Painel de Combate',h:function(){return ul([
      gm()?'Você inicia e encerra o combate. O seu aparelho rola o Reflexo de todos e monta a ordem.':'O Mestre inicia o combate. A ordem e os dados aparecem para todos.',
      'No seu turno há movimento, uma Ação Padrão, ações livres e a Reação da rodada. Os valores exatos estão no <b>Manual Vivo</b>, capítulo de combate.',
      'As respostas a ataques (bloquear, mergulhar) aparecem para quem controla o alvo.'])}},
    rolagens:{t:'Rolagens da Mesa',h:function(){return ul([
      'Rolagens feitas <b>aqui, na Mesa</b>, aparecem no histórico para todos.',
      'Rolagens feitas <b>dentro da ficha</b> ficam só no seu aparelho.',
      gm()?'Você pode rolar por qualquer personagem e limpar o histórico.':'Você rola apenas pelo seu personagem.'])}},
    chat:{t:'Chat da mesa',h:function(){return ul([
      'Em <b>Para</b>, escolha se a mensagem vai para todos ou em particular.',
      gm()?'Você pode limpar o chat para todos.':'Continua funcionando durante o Intervalo.'])}},
    docs:{t:'Documentos da mesa',h:function(){return ul([
      '<b>Para todos na mesa:</b> imagens que o Mestre enviou para a mesa inteira.',
      gm()?'<b>Enviadas em particular:</b> só os jogadores marcados recebem; ficam salvas na ficha deles.':'<b>Só para você:</b> pistas particulares, também guardadas na sua ficha em Documentos / Pistas.',
      'Para montar o quadro da investigação, use a <b>Bancada</b>.'])}},
    musica:{t:'Música da mesa',h:function(){return ul(gm()?[
      '<b>Adicionar arquivos de áudio</b> envia músicas do seu computador (MP3, OGG, WAV, M4A ou WEBM, até 8 MB cada). Dê um <b>momento</b> a cada uma.',
      'O ▶ toca para todos, com transição suave. Há pausar, faixa anterior e próxima, posição e <b>Repetição</b> (a faixa, a lista ou uma vez).',
      '<b>Volume da faixa</b> vale para a mesa toda; <b>Seu volume</b> e o mudo, só neste aparelho.',
      'Ambientes e a caixinha de música não precisam de arquivo. A faixa com o momento <b>Intervalo</b> toca durante a pausa.',
      'Com o site em duas abas, só uma faz som; a outra mostra um aviso para assumir.']:[
      'O Mestre escolhe a faixa ou o ambiente.',
      'Cada faixa é baixada uma vez e fica guardada neste aparelho.',
      'O <b>volume e o mudo são de cada aparelho</b> (aqui e na barra da Mesa).',
      'Se o navegador bloquear o som, toque em <b>Ativar som</b>.',
      'Com o site em duas abas, só uma faz som; a outra mostra um aviso para assumir.'])}},
    notas:{t:'Notas (bloco de notas)',h:function(){return ul(gm()?[
      '<b>Pessoal:</b> este é o bloco do Mestre. Os jogadores não veem.']:[
      '<b>Pessoal:</b> os outros jogadores não veem.',
      'Fica guardado na ficha do seu personagem, que o Mestre também pode abrir.',
      'Para algo que a mesa inteira deve ver, proponha na <b>Bancada da Campanha</b>.'])}},
    personagens:{t:'Fichas da campanha',h:function(){return ul([
      gm()?'Você vê, cria e edita todas as fichas, inclusive NPCs e chefes.':'Aqui aparecem só os <b>seus</b> personagens; o Mestre também pode abri-los.',
      'Abra uma ficha para editar. As mudanças são salvas sozinhas.',
      'Na Visão de Mesa, os recursos de cada personagem aparecem para o grupo'+(gm()?', a não ser que você use "Ocultar status".':', salvo quando o Mestre os oculta.')])}},
    ficha:{t:'Ficha do personagem',h:function(){return ul([
      gm()?'Você edita qualquer ficha; o dono edita a dele.':'Só você e o Mestre abrem esta ficha.',
      'No topo ficam Vital, Lucidez e Essência. Toque neles para ir aos ajustes.',
      'As abas separam identidade, atributos, perícias, inventário, estados, combate e registros.',
      'Rolagens feitas aqui não vão para o histórico da Mesa.'])}},
    'f-overview':{t:'Visão geral',h:function(){return '<p>Identificação, foto e token, situação atual, Vital, Lucidez e Essência e a progressão de estágio. Os valores máximos são calculados pelo sistema.</p>'}},
    'f-attributes':{t:'Atributos',h:function(){return '<p>Os atributos definem quantos dados você rola e dão benefícios diretos, mostrados junto de cada um. O botão de dado rola o atributo puro.</p>'}},
    'f-skills':{t:'Perícias e especializações',h:function(){return '<p>Alterne entre <b>Perícias</b> e <b>Especializações</b>. Toque no dado para rolar; o atributo pode ser trocado antes do teste. A explicação de cada uma está no Manual Vivo.</p>'}},
    'f-vocation':{t:'Vocação',h:function(){return '<p>O que o personagem fazia antes da Teosofia. Selecione para ver perícias e talentos e confirme a escolha.</p>'}},
    'f-track':{t:'Arquétipo e trilha',h:function(){return '<p>No <b>Despertar</b> o personagem escolhe o <b>Elemento Base</b> e uma trilha desse Elemento; o arquétipo é só a identidade dele. As habilidades vêm conforme o estágio, e o Elemento Base decide quais rituais custam o preço normal.</p>'}},
    'f-talents':{t:'Talentos',h:function(){return '<p>Ativar um talento pede confirmação e desconta a Essência. Desativar não devolve o custo.</p>'}},
    'f-inventory':{t:'Inventário e carga',h:function(){return '<p>Seus itens, onde cada um está e a carga. Itens largados ou desarmados no mapa aparecem aqui conforme o que aconteceu na mesa.</p>'}},
    'f-states':{t:'Estados',h:function(){return '<p>Condições que afetam o personagem e alteram os testes automaticamente.</p>'}},
    'f-mind':{t:'Lucidez e trauma',h:function(){return '<p>Acompanhe a Lucidez, o Colapso, o Êxtase e os traumas deste personagem.</p>'}},
    'f-combat':{t:'Combate e defesa',h:function(){return '<p>Defesa, reação e ações do personagem. A ordem de turno e o mapa ficam na <b>Visão de Mesa</b>.</p>'}},
    'f-rest':{t:'Descanso e cura',h:function(){return '<p>Recuperação entre cenas. Escolha o tipo de descanso e confira o resultado antes de aplicar.</p>'}},
    'f-docs':{t:'Documentos e pistas',h:function(){return ul([
      'Imagens que o Mestre mandou <b>só para este personagem</b>.',
      'O bloco de notas daqui é <b>pessoal</b>: outros jogadores não veem.',
      'Pistas do grupo ficam na <b>Bancada da Campanha</b>.'])}},
    'f-records':{t:'Registros e rituais',h:function(){return '<p>Rituais conhecidos (aprender, conjurar e esquecer) e as anotações livres do personagem.</p>'}},
    defesa:{t:'Defesa Base e Defesa',h:function(){return ul([
      '<b>Defesa Base:</b> sempre <b>'+E.DB+'</b>. Nada a altera. Ela decide os desfechos do confronto, como Acerto Violento, Retaliação, Bloqueio e Mergulho.',
      '<b>Defesa (DF):</b> o número que o ataque precisa alcançar. Parte da Base e soma proteções vestidas, Destreza (sem proteção Pesada nem excesso de carga) e estados.',
      'Em um tiro, cobertura, Disparada e Caído entram só na Defesa daquele confronto.',
      'A conta de cada ficha aparece logo abaixo dos dois números; o capítulo de combate do <b>Manual Vivo</b> explica tudo.'])}},
    manual:{t:'Manual Vivo',h:function(){return ul([
      'As regras em vigor <b>nesta campanha</b>, as mesmas usadas pela ficha e pelo combate.',
      gm()?'Você edita pelo lápis no <b>Modo Rolagem</b>; a mudança vale para todos na hora.':'Somente leitura. Quando o Mestre mudar algo que afeta você, o Perseus avisa com "!".',
      '<b>Grimório</b> mostra em páginas; <b>Rolagem</b> é melhor para consultar rápido.',
      'Use a busca para achar rituais, estados, itens e regras.'])}},
    grimorio:{t:'Grimório ou Rolagem?',h:function(){return ul([
      '<b>Modo Grimório:</b> o mesmo Manual em páginas para virar. É só leitura.',
      '<b>Modo Rolagem:</b> texto corrido, com busca'+(gm()?' e edição do Mestre.':'.'),
      'O conteúdo é o mesmo nos dois; a escolha fica salva neste aparelho.'])}},
    bancada:{t:function(){var v=bncView();return v==='bancadas'?'Bancadas':v==='guia'?'Guia da Campanha':'Bancada & Investigação'},h:function(){
      var v=bncView();
      if(v==='bancadas')return ul([
        '<b>Bancada Compartilhada:</b> mural de toda a mesa, ao vivo.',
        'Post-its, cartões e fios para ligar pistas e montar teorias.',
        'Nas outras bancadas, só os participantes veem.',
        gm()?'Só o seu aparelho grava; as mudanças dos jogadores entram quando ele as recebe.':'O que você muda aparece para você na hora e vira definitivo quando o aparelho do Mestre receber.',
        'A câmera (zoom e posição) é só sua.']);
      if(v==='guia')return ul([
        '<b>Exclusivo do Mestre.</b> Os jogadores não veem este guia.',
        'Cartões, relógios, lista da sessão e fluxograma da campanha.',
        'Só o que você usar em <b>Revelar</b> vai para os jogadores, sem as notas secretas.']);
      return ul([
        '<b>Bancada da Campanha:</b> pistas e documentos que <b>toda a mesa</b> vê.',
        '<b>Caderno Pessoal:</b> <b>só você</b> vê, e fica salvo só neste aparelho.',
        '<b>Bancadas:</b> murais para ligar as pistas, o do grupo e os seus.',
        gm()?'<b>Guia da Campanha:</b> seu apoio privado de Mestre.':'']);
    }},
    escopo:{t:'Compartilhada ou pessoal?',h:function(){return '<p class="aj-k">Geral · compartilhada com todos</p><p><b>Bancada da Campanha.</b> Toda a mesa vê. '+(gm()?'Só você grava direto; as propostas dos jogadores chegam para o seu aparelho aplicar.':'O que você criar, editar ou excluir de seu fica "Aguardando o Mestre" até o aparelho dele aplicar.')+'</p>'+
      '<p class="aj-k">Pessoal · só sua</p><p><b>Caderno Pessoal.</b> Ninguém mais vê. Fica salvo <b>apenas neste aparelho</b>: não aparece em outro celular ou computador.'+(gm()?' Use <b>Entregar aos Jogadores</b> para copiar uma pista para a Bancada.':'')+'</p>'+
      '<p>Anotações de margem e favoritos também são só seus, neste aparelho.</p>'}},
    alteracoes:{t:'Alterações do Sistema',h:function(){return ul([
      '<b>Exclusivo do Mestre.</b> Edita os catálogos e os valores das regras desta campanha.',
      'O que mudar aqui vale na ficha, no combate e no Manual Vivo.',
      'Os jogadores afetados recebem o aviso "!" do Perseus.'])}}
  };

  /* ---------- onde os botões entram ---------- */
  function mk(key,extra){
    var b=document.createElement('button');
    b.type='button';b.className='aj-btn'+(extra?' '+extra:'');b.setAttribute('data-aj',key);
    var t=title(key);
    b.setAttribute('aria-label','Ajuda: '+t);b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','ajPop');
    b.innerHTML='<span aria-hidden="true">?</span>';
    return b;
  }
  function title(key){var t=TOPICS[key].t;return typeof t==='function'?t():t}
  function has(host,key){return !!(host&&host.querySelector(':scope > .aj-btn[data-aj="'+key+'"]'))}
  function after(ref,key,extra){
    if(!ref||!ref.parentNode||has(ref.parentNode,key))return;
    ref.parentNode.insertBefore(mk(key,extra),ref.nextSibling);
  }
  function inside(host,key,extra){if(host&&!has(host,key))host.appendChild(mk(key,extra))}
  var $id=function(i){return document.getElementById(i)},q=function(s){return document.querySelector(s)};

  var PANES={combate:'Combate',rolagens:'Rolagens',chat:'Chat',docs:'Documentos',musica:'Música',notas:'Notas'};
  var SHEET=['skills','inventory','rest','docs']; /* só as abas com mecânica não óbvia; as demais se explicam sozinhas */
  var SPOTS=[
    function(){ /* título e ajuda da Mesa */
      var bar=$id('mesaBar');if(!bar||$id('ajMesaT'))return;
      var g=document.createElement('div');g.id='ajMesaT';g.className='mb-group aj-titulo';
      g.innerHTML='<h2><span class="aj-longo">Visão de </span>Mesa</h2>';g.appendChild(mk('mesa'));
      bar.insertBefore(g,bar.firstChild);
    },
    function(){inside($id('mapStage'),'mapa','aj-mapa')},
    function(){Object.keys(PANES).forEach(function(id){
      var p=q('#mesaDock [data-pane="'+id+'"]');if(!p||p.querySelector(':scope > .aj-head'))return;
      var h=document.createElement('div');h.className='aj-head';
      var t=document.createElement('h3');t.textContent=PANES[id];h.appendChild(t);h.appendChild(mk(id));
      p.insertBefore(h,p.firstChild);
    })},
    function(){after(q('#charactersPanel .panel-head h2'),'personagens')},
    function(){inside(q('#sheetHead60 .sh-chips'),'ficha')},
    function(){SHEET.forEach(function(t){
      var s=$id('tab-'+t);if(!s||!s.classList.contains('active'))return;
      if(s.querySelector('.aj-btn[data-aj="f-'+t+'"]'))return;
      after(s.querySelector('h2'),'f-'+t);
    })},
    function(){ /* ao lado dos dois números de defesa, na ficha e nas janelas de combate */
      var l=document.querySelectorAll('.def-duo');for(var i=0;i<l.length;i++)inside(l[i],'defesa')},
    function(){after(q('#man31 .m31-ttl h1'),'manual','aj-man')},
    function(){inside($id('grBar'),'grimorio')},
    function(){after(q('#bn60r .bn-ttl h1'),'bancada')},
    function(){after(q('#bn60r .bn-scope'),'escopo','aj-esc')},
    function(){after(q('#sys29 .sys29-top h2'),'alteracoes')}
  ];

  function refresh(){
    SPOTS.forEach(function(f){try{f()}catch(e){console.warn('[ajuda]',e)}});
    if(cur.key){
      if(!cur.btn||!cur.btn.isConnected){
        var n=visibleBtn(cur.key);
        if(n){cur.btn=n;n.setAttribute('aria-expanded','true');place()}else close();
      }else if(!shown(cur.btn))close();
    }
  }
  function shown(el){return !!(el&&el.getClientRects().length)}
  function visibleBtn(key){
    var a=document.querySelectorAll('.aj-btn[data-aj="'+key+'"]');
    for(var i=0;i<a.length;i++)if(shown(a[i]))return a[i];
    return null;
  }

  /* ---------- a caixa de explicação (uma só) ---------- */
  var pop=null,cur={key:'',btn:null,pinned:false},tOpen=0,tClose=0,quiet=false;
  var mqM=window.matchMedia?window.matchMedia('(max-width:860px)'):{matches:false};
  function ensurePop(){
    if(pop)return pop;
    pop=document.createElement('div');pop.id='ajPop';pop.hidden=true;pop.tabIndex=-1;
    pop.setAttribute('role','dialog');pop.setAttribute('aria-labelledby','ajPopT');
    pop.innerHTML='<div class="aj-ph"><h4 id="ajPopT"></h4><button type="button" class="aj-x" aria-label="Fechar a explicação">✕</button></div><div class="aj-body" id="ajPopB"></div>';
    document.body.appendChild(pop);
    pop.querySelector('.aj-x').onclick=function(e){e.stopPropagation();close(true)};
    pop.addEventListener('pointerenter',function(){clearTimeout(tClose)});
    pop.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!cur.pinned)later()});
    return pop;
  }
  function place(){
    if(!pop||pop.hidden||!cur.btn)return;
    if(mqM.matches){pop.style.left=pop.style.top=pop.style.maxHeight='';return} /* folha inferior (css/30) */
    var vw=document.documentElement.clientWidth,vh=window.innerHeight,m=16,gap=8;
    var r=cur.btn.getBoundingClientRect();
    pop.style.maxHeight='';
    var w=pop.offsetWidth,h=pop.offsetHeight;
    var below=vh-r.bottom-gap-m,above=r.top-gap-m;
    var down=h<=below||below>=above;
    var max=Math.max(160,down?below:above);
    if(h>max){pop.style.maxHeight=max+'px';h=max}
    var left=Math.max(m,Math.min(vw-m-w,r.left+r.width/2-w/2));
    var top=down?r.bottom+gap:r.top-gap-h;
    pop.style.left=Math.round(left)+'px';
    pop.style.top=Math.round(Math.max(m,Math.min(vh-m-h,top)))+'px';
  }
  function open(btn,pinned){
    clearTimeout(tOpen);clearTimeout(tClose);
    var key=btn.getAttribute('data-aj'),tp=TOPICS[key];if(!tp)return;
    ensurePop();
    if(cur.btn&&cur.btn!==btn)cur.btn.setAttribute('aria-expanded','false');
    cur={key:key,btn:btn,pinned:!!pinned};
    pop.querySelector('#ajPopT').textContent=title(key);
    pop.querySelector('#ajPopB').innerHTML=tp.h();
    pop.hidden=false;pop.scrollTop=0;
    btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-label','Ajuda: '+title(key));
    place();
  }
  function close(refocus){
    clearTimeout(tOpen);clearTimeout(tClose);
    var b=cur.btn;
    cur={key:'',btn:null,pinned:false};
    if(pop)pop.hidden=true;
    if(b){
      b.setAttribute('aria-expanded','false');
      if(refocus&&b.isConnected){quiet=true;try{b.focus({preventScroll:true})}catch(e){}quiet=false}
    }
  }
  function later(){clearTimeout(tClose);tClose=setTimeout(function(){if(!cur.pinned)close()},220)}
  function btnOf(e){return e.target&&e.target.closest?e.target.closest('.aj-btn'):null}

  /* o "?" nunca aciona o que estiver em volta dele */
  window.addEventListener('click',function(e){
    var b=btnOf(e);
    if(b){
      e.preventDefault();e.stopPropagation();
      if(cur.btn===b&&cur.pinned){close();return}
      open(b,true);
      if(e.detail===0)pop.focus({preventScroll:true}); /* teclado: leva o foco ao texto */
      return;
    }
    if(cur.key&&pop&&!pop.contains(e.target))close();
  },true);
  document.addEventListener('pointerover',function(e){
    if(e.pointerType!=='mouse')return;
    var b=btnOf(e);if(!b)return;
    clearTimeout(tClose);
    if(cur.btn===b)return;
    clearTimeout(tOpen);tOpen=setTimeout(function(){if(b.isConnected&&!cur.pinned)open(b,false)},260);
  });
  document.addEventListener('pointerout',function(e){
    if(e.pointerType!=='mouse')return;
    var b=btnOf(e);if(!b)return;
    clearTimeout(tOpen);
    if(cur.btn===b&&!cur.pinned)later();
  });
  document.addEventListener('focusin',function(e){
    var b=btnOf(e);
    if(!b||quiet||cur.btn===b)return;
    var kb=false;try{kb=b.matches(':focus-visible')}catch(x){}
    if(kb)open(b,false);
  });
  document.addEventListener('focusout',function(e){
    if(!cur.key||cur.pinned)return;
    var to=e.relatedTarget;
    if(to&&(to===cur.btn||(pop&&pop.contains(to))))return;
    if(btnOf(e)===cur.btn||(pop&&pop.contains(e.target)))close();
  });
  /* Tab para fora da caixa (ela fica no fim da página): fecha e segue a partir do botão */
  window.addEventListener('keydown',function(e){
    if(e.key!=='Tab'||!cur.key||!pop||!pop.contains(e.target))return;
    var sai=e.shiftKey?e.target===pop:e.target.classList.contains('aj-x');
    if(sai)close(true);
  },true);
  /* Esc fecha primeiro a explicação, sem fechar junto o Manual ou a Bancada */
  window.addEventListener('keydown',function(e){
    if(e.key!=='Escape'||!cur.key)return;
    e.preventDefault();e.stopImmediatePropagation();
    var a=document.activeElement;
    close(a===cur.btn||(pop&&pop.contains(a))||a===document.body);
  },true);
  var raf=0;
  /* a tela pode ter sido redesenhada: refresh() procura o botão novo antes de desistir */
  function reposition(){if(!cur.key||raf)return;raf=requestAnimationFrame(function(){raf=0;if(cur.btn&&!shown(cur.btn))refresh();else place()})}
  window.addEventListener('scroll',function(e){if(pop&&e.target===pop)return;reposition()},true);
  window.addEventListener('resize',reposition);

  /* ---------- sobreviver às re-renderizações ---------- */
  var queued=0;
  function schedule(){
    if(queued)return;
    queued=setTimeout(function(){
      queued=0;
      if(document.hidden)return;
      /* com o Arcade cobrindo a tela não há o que ajustar */
      try{if(MG.open)return}catch(e){}
      refresh();
    },150);
  }
  try{new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true})}catch(e){}
  /* troca de aba da ficha e de visão só mudam classes e atributos */
  document.addEventListener('click',schedule);
  window.addEventListener('tulpa:bancada-view',schedule);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)schedule()});
  schedule();

  T3.ajuda={
    topics:TOPICS,
    refresh:refresh,
    open:function(key){refresh();var b=visibleBtn(key);if(b)open(b,true);return !!b},
    close:close
  };
})();
