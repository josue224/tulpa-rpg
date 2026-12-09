/* ===================================================================
   TULPA · TUTORIAIS RÁPIDOS DE TODOS OS MINIGAMES
   (núcleo do Arcade, carregado pelo js/60d)

   - Três blocos curtos: Objetivo · Controles · Recompensa / Risco.
   - Jogos do Arcade leem a própria ficha (GAMES12: desc, keys, touch, rule),
     então jogo novo ganha tutorial sem tocar aqui. Os 7 jogos da Casa de
     Apostas e a mesa PvP têm texto próprio (abaixo).
   - Botão "?" no cabeçalho do Arcade e em cada jogo da Casa. Na primeira vez
     o tutorial abre sozinho com "Entendi, jogar" (flag em localStorage por
     usuário). Em partida solo ou local, abrir pausa o jogo e fechar retoma;
     em partida em rede já iniciada, abre só como consulta (a partida segue).
   Só publica T3.tuto.
   =================================================================== */
(function(){
  'use strict';
  if(window.__tuto60zy)return;
  window.__tuto60zy=true;
  const KEY=()=>'tulpa_tuto_'+(uid3()||'anon');
  const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY())||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}};
  const esc2=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const T={};
  T.seen=id=>!!load()[id];
  T.mark=id=>{try{const o=load();o[String(id).slice(0,24)]=1;localStorage.setItem(KEY(),JSON.stringify(o))}catch(e){}};

  /* ---------- texto dos jogos da Casa e da mesa PvP ---------- */
  const CASA={
    'casa-pvp':{n:'Mesas PvP',ico:'🏆',
      o:'Vencer outra pessoa em um jogo competitivo e levar o pote inteiro. Não existe aposta contra o Perseus ou bots: contra eles, use a Área Casual.',
      c:'Crie uma mesa (jogo, lance fixo e número de jogadores) ou entre numa do Salão de Mesas Abertas. Na sala de espera, cada pessoa toca em "Confirmar Lance / Pronto". O anfitrião começa quando todos estiverem prontos.',
      r:'Todos colocam o mesmo lance fixo X. Com N jogadores o pote é N × X e quem vencer leva tudo. Os Óbolos só saem do saldo quando a partida começa; se o anfitrião mudar o lance, todos precisam confirmar de novo. Empate sem vencedor devolve o lance; vários vencedores dividem o pote. Quem sai no meio perde o lance e, se sobrar uma pessoa, ela vence por W.O.'},
    crash:{n:'Crash · Sobrecarga',ico:'📈',
      o:'Retirar a aposta antes de o multiplicador colapsar.',
      c:'Escolha o valor e toque em Apostar. O multiplicador sobe sozinho: toque em Retirar quando quiser. O Auto-Cashout opcional retira por você no multiplicador escolhido (mínimo 1.01).',
      r:'Retirou a tempo: recebe aposta × multiplicador. Colapsou antes: perde a aposta. Quanto mais espera, maior o prêmio e o risco. Retorno teórico de cerca de 97%.'},
    mines:{n:'Mines · Campo de Interferência',ico:'💣',
      o:'Revelar casas seguras sem pisar numa mina e retirar a tempo.',
      c:'Escolha o valor e de 1 a 24 minas, toque em Apostar e abra casas da grade 5×5. Toque em Retirar quando quiser parar.',
      r:'Cada casa segura aumenta o multiplicador (mais minas, mais rápido). Pisou numa mina: perde a aposta. Retirou: recebe aposta × multiplicador atual.'},
    plinko:{n:'Plinko · Queda do Oráculo',ico:'🔮',
      o:'Soltar esferas e torcer para caírem nas canaletas de multiplicador alto.',
      c:'Escolha valor, risco (baixo, médio, alto) e linhas (8, 12 ou 16) e toque em Soltar esfera. Dá para soltar várias seguidas.',
      r:'Cada esfera paga aposta × multiplicador da canaleta onde cair. Risco alto tem prêmios maiores nas pontas e perdas mais frequentes no meio.'},
    dice:{n:'Dice · Dado do Destino',ico:'🎲',
      o:'Acertar se o dado (0 a 100) cai abaixo ou acima do alvo.',
      c:'Escolha o valor, o sentido (abaixo ou acima) e o alvo no controle ou digitando. Toque em Rolar o dado.',
      r:'Quanto menor a chance de vitória, maior o multiplicador. Acertou: recebe aposta × multiplicador. Errou: perde a aposta.'},
    keno:{n:'Keno · Tábua dos Símbolos',ico:'🔢',
      o:'Marcar números que serão sorteados.',
      c:'Marque de 1 a 10 números entre 40 (ou use a Escolha rápida), escolha o risco e toque em Apostar e sortear. São sorteados 10 números.',
      r:'Cada acerto sobe o multiplicador conforme a tabela mostrada na tela. Poucos acertos podem pagar menos que a aposta ou nada.'},
    roulette:{n:'Roleta do Perseus',ico:'🎡',
      o:'Acertar onde a bola da roleta europeia (0 a 36) vai parar.',
      c:'Defina o valor da ficha, toque nas casas da mesa para apostar (número, cor, par ou ímpar, dúzias…) e em Girar a roleta. Dá para desfazer, limpar e repetir a última mesa.',
      r:'Números pagam 36×, dúzias e colunas 3×, cores e paridade 2×. O zero favorece a casa. Fichas que não acertam são perdidas.'},
    hilo:{n:'Hi-Lo · Cartas da Fortuna',ico:'🃏',
      o:'Adivinhar se a próxima carta é maior ou menor e encadear acertos.',
      c:'Toque em Apostar e jogar, escolha "Maior ou igual" ou "Menor ou igual" e, quando quiser, em Retirar. Dá para pular até 3 cartas sem multiplicar.',
      r:'Cada acerto multiplica o prêmio pela chance real da carta (mais difícil, mais multiplicador). Errou: perde a aposta. Retirou: recebe aposta × multiplicador acumulado.'}
  };
  CASA.arcade={n:'Mini-games',ico:'🎮',o:'Escolha um jogo da lista para jogar, treinar ou abrir uma sala com a mesa.',c:'Toque num jogo para ver as opções. Em cada partida, o botão ? mostra como jogar aquele jogo.',r:'Área Casual: diversão, recordes, missões e conquistas, sem Óbolos em jogo. Para apostar contra pessoas, use as Mesas PvP da Casa de Apostas.'};

  /* ---------- monta o conteúdo ---------- */
  function content(id){
    if(CASA[id])return CASA[id];
    const d=(typeof GAMES12!=='undefined'&&GAMES12[id])||null;
    if(!d)return CASA.arcade;
    const modes=d.modes||[],pvp=modes.includes('mesa')||modes.includes('pvp'),touch=document.body.classList.contains('t3-mobile')||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
    const keys=(touch&&d.touch)?d.touch:(d.keys||d.touch||'Siga as dicas na tela.');
    let r=d.rule?String(d.rule):'';
    r+=(r?' ':'')+'Na Área Casual não há Óbolos em jogo: vale diversão, recorde, missões e conquistas.';
    if(typeof BETG30!=='undefined'&&BETG30.includes(id))r+=' Quer apostar? Crie uma Mesa PvP na Casa de Apostas (Cassino do Véu): lance fixo igual para todos, e quem vencer leva o pote.';
    else if(pvp)r+=' Na sala com outras pessoas o resultado conta no ranking.';
    return{n:d.name||id,ico:d.ico||'🎮',o:String(d.desc||'Divirta-se!'),c:String(keys),r};
  }

  /* ---------- pausa de partida local ---------- */
  function mgPause(){
    try{
      if(typeof MG==='undefined'||!MG.open||MG.view!=='game'||!MG.raf||(MG.room&&MG.room.mode==='multi'))return null;
      cancelAnimationFrame(MG.raf);MG.raf=0;const t=performance.now();
      return()=>{
        if(!MG.open||MG.view!=='game'||MG.raf)return;
        const dur=performance.now()-t;MG.last=performance.now();
        if(MG.C&&MG.C.t0&&Date.now()<MG.C.t0+dur+50)MG.C.t0+=dur;/* a contagem inicial não se perde */
        MG.raf=requestAnimationFrame(mgLoop);
      };
    }catch(e){return null}
  }

  let openEl=null;
  T.close=()=>{if(openEl)openEl.__close()};
  T.open=(id,o)=>{
    o=o||{};
    if(openEl)return;
    const c=content(id),host=typeof MG!=='undefined'&&MG.room&&MG.room.mode==='multi'&&MG.view==='game'&&!MG.over;
    let resume=null;
    if(o.pause){try{o.pause()}catch(e){}resume=o.resume||null}
    else if(!o.nopause){resume=mgPause()}
    const back=document.activeElement;
    const el=document.createElement('div');el.className='tt-back';
    el.innerHTML='<div class="tt-box" role="dialog" aria-modal="true" aria-labelledby="ttT"><header><h2 id="ttT"><span aria-hidden="true">'+esc2(c.ico)+'</span> Como jogar: '+esc2(c.n)+'</h2><button type="button" class="tt-x" aria-label="Fechar tutorial">✕</button></header>'+
      '<div class="tt-body"><section><h3>🎯 Objetivo</h3><p>'+esc2(c.o)+'</p></section><section><h3>🕹 Controles</h3><p>'+esc2(c.c)+'</p></section><section><h3>🪙 Recompensa e risco</h3><p>'+esc2(c.r)+'</p></section>'+
      (host?'<p class="tt-note">A partida continua para os outros enquanto você lê. Feche para voltar ao jogo.</p>':'')+'</div>'+
      '<footer><button type="button" class="tt-ok">Entendi, jogar</button></footer></div>';
    document.body.append(el);openEl=el;
    const ok=el.querySelector('.tt-ok'),x=el.querySelector('.tt-x');
    let done=false;
    const close=()=>{
      if(done)return;done=true;document.removeEventListener('keydown',key,true);el.remove();openEl=null;
      T.mark(id);
      try{resume&&resume()}catch(e){console.warn('[tuto] retomar',e)}
      try{o.onClose&&o.onClose()}catch(e){}
      try{back&&back.isConnected&&back.focus({preventScroll:true})}catch(e){}
    };
    el.__close=close;
    const key=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
      if(e.key==='Tab'){const f=[x,ok],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
      else if(e.key===' '||e.key==='Enter'){/* não deixa o Espaço chegar ao jogo por baixo */e.stopPropagation()}
    };
    document.addEventListener('keydown',key,true);
    ok.onclick=close;x.onclick=close;
    el.onpointerdown=e=>{if(e.target===el)close()};
    ok.focus({preventScroll:true});
  };

  /* ---------- botão ? no cabeçalho do Arcade ---------- */
  const gameId=()=>(typeof MG!=='undefined'&&((MG.room&&MG.room.g)||MG.pickG))||'arcade';
  {const _r=mgRootEl;mgRootEl=function(){
    const r=_r.apply(this,arguments);
    try{
      if(r&&!r.querySelector('#mgHow')){
        const b=document.createElement('button');b.type='button';b.className='mg-tb';b.id='mgHow';b.title='Como jogar';b.setAttribute('aria-label','Como jogar');b.textContent='?';
        b.onclick=()=>T.open(gameId());
        const anchor=r.querySelector('#mgFull')||r.querySelector('#mgClose');anchor&&anchor.before(b);
      }
    }catch(e){console.warn('[tuto] botão',e)}
    return r;
  }}
  try{if(document.getElementById('mgRoot'))mgRootEl()}catch(e){}
  {const _d=mgDiffPick;mgDiffPick=function(g){MG.pickG=g;return _d.apply(this,arguments)}}
  {const _h=mgHub;mgHub=function(){MG.pickG=null;return _h.apply(this,arguments)}}

  /* ---------- primeira vez ---------- */
  {const _sl=mgStartLocal;mgStartLocal=function(room){
    const out=_sl.apply(this,arguments);
    try{
      /* solo, contra o Perseus ou mesa local: abre e pausa. Em rede o tutorial já abriu na sala de espera. */
      if(room&&room.mode!=='multi'&&!T.seen(room.g))setTimeout(()=>{if(MG.open&&MG.view==='game'&&MG.room&&MG.room.id===room.id)T.open(room.g,{auto:true})},60);
    }catch(e){console.warn('[tuto] auto',e)}
    return out;
  }}
  {const _lb=mgLobby;mgLobby=function(){
    const out=_lb.apply(this,arguments);
    try{const r=MG.room;if(r&&r.mode==='multi'&&!T.seen(r.g)&&!openEl)setTimeout(()=>{if(MG.open&&MG.view==='lobby'&&MG.room&&MG.room.id===r.id&&!T.seen(r.g))T.open(r.g,{auto:true,nopause:true})},120)}catch(e){console.warn('[tuto] sala',e)}
    return out;
  }}

  T3.tuto=T;
})();
