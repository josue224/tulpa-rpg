/* ===================================================================
   TULPA · Onda 7 — 📅 LOGIN DIÁRIO, MISSÕES DO DIA E CONQUISTAS
   - O dia é o do relógio deste aparelho (AAAA-MM-DD, hora local). Um
     resgate só vale se o dia for MAIOR que o último resgatado: voltar o
     relógio não repete prêmio. Adiantar o relógio engana (limite aceito:
     Óbolos não mexem em regra nenhuma do RPG).
   - Cada resgate lê, confere e grava numa transação (petTx20), então F5,
     clique duplo ou duas abas não pagam duas vezes.
   - Missões e conquistas não dependem de o Arcade estar carregado: os
     contadores vêm do fim das partidas e do quarto.
   =================================================================== */
(function(){
  'use strict';
  if(window.__diario60zn)return;
  window.__diario60zn=true;

  const shift=(d,n)=>{const [y,m,q]=d.split('-').map(Number),t=new Date(y,m-1,q+n,12);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
  const check=()=>{try{o7Check()}catch(e){console.warn('[diário] conquistas',e)}};

  /* =================== login de 7 dias =================== */
  const LOGIN=[{ob:20},{ob:30},{pack:1},{ob:40},{ob:15,pack:1},{ob:60},{ob:80,pack:1,cos:1}];
  /* prêmios exclusivos do Dia 7, na ordem em que são entregues */
  const COS=[['sk','aurora'],['ht','laurel'],['mv','luaprata']],COSX=100;
  const cosName=([c,k])=>c==='mv'?MV30[k]?.n:SHOP20[c].items[k]?.n;
  const cosOwned=(x,[c,k])=>c==='mv'?!!x.mv.own[k]:!!PET.own[c]?.[k];
  const rewardText=r=>[r.ob?`🪙 ${r.ob}`:'',r.pack?'🎁 pacote':'',r.cos?'✨ item exclusivo':''].filter(Boolean).join(' + ');
  function loginState(x,today=day30()){
    const L=x.login||{},last=String(L.last||''),can=!last||today>last,chain=last===shift(today,-1);
    const streak=can?(chain?(Number(L.streak)||0)+1:1):Number(L.streak)||0;
    return{today,last,can,streak,day:streak?((streak-1)%7)+1:1,total:Number(L.total)||0,best:Number(L.best)||0};
  }
  async function claimLogin(){
    let got=null;
    await petTx20(()=>{
      const x=x30(),s=loginState(x);if(!s.can)return false;
      const r=LOGIN[s.day-1];got={day:s.day,streak:s.streak,ob:r.ob||0,pack:r.pack||0,item:''};
      if(r.cos){const c=COS.find(c=>!cosOwned(x,c));
        if(c){if(c[0]==='mv'){x.mv.own[c[1]]=1;x.mv.on[c[1]]=1}else{PET.own[c[0]]={...PET.own[c[0]],[c[1]]:1}}got.item=cosName(c)}else got.ob+=COSX}
      PET.coins+=got.ob;PET.st.earned=(PET.st.earned||0)+got.ob;if(got.pack)x.packs=(Number(x.packs)||0)+got.pack;
      x.login={last:s.today,streak:s.streak,total:s.total+1,best:Math.max(s.best,s.streak)};
    });
    if(got){fx5('mgWin');petReact20('party',2600);toast(`📅 Dia ${got.day} resgatado: ${[got.ob?`+${got.ob} 🪙`:'',got.pack?'+1 pacote grátis':'',got.item?`novo: ${got.item}`:''].filter(Boolean).join(', ')}.`);check()}
    badge();return got;
  }

  /* =================== 4 missões por dia =================== */
  const M=(id,t,g,k,n,r)=>({id,t,g,k,n,r});
  [M('play_eco','Jogue 1 partida de Eco da Memória','eco','play',1,25),
   M('play_poco','Jogue 1 partida do Poço das Almas','poco','play',1,25),
   M('play_abismo','Explore o Labirinto do Abismo uma vez','abismo','play',1,30),
   M('play_doom','Encare o DOOM uma vez','doom','play',1,30),
   M('play_sudoku','Termine uma partida de Sudoku Teosófico','sudoku','play',1,30),
   M('play_sant','Defenda o Santuário uma vez','santuario','play',1,30),
   M('play_coleta','Faça uma Coleta de Essência','coleta','play',1,25),
   M('play_fuga','Tente uma Fuga Além do Véu','fuga','play',1,25),
   M('play_corrida','Corra uma vez na Corrida do Véu','corrida','play',1,30),
   M('play_trono','Governe uma vez no Trono do Mestre','trono','play',1,25),
   M('play_julg','Enfrente um Julgamento da Essência','julgamento','play',1,30),
   M('play_vazio','Jogue o Salto Vazio uma vez','vazio','play',1,25),
   M('play_bj','Sente-se numa mesa de Blackjack Ritual','blackjack','play',1,25),
   M('play_stop','Jogue uma partida de Stop! do Véu','stop','play',1,25),
   M('play_cdn','Decifre uma partida de Código do Véu','codenames','play',1,25),
   M('play_gartic','Desenhe numa partida de Esboço Oculto','gartic','play',1,25),
   M('play_ed','Atravesse um templo do Chama & Abismo','elemental_duo','play',1,30),
   M('play_ib','Quebre gelo numa partida de Sorvete Quebrado','ice_breaker','play',1,25),
   M('play_diner','Atenda uma noite na Taverna do Perseus','diner','play',1,30),
   M('play_pm','Percorra o Labirinto do Véu uma vez','pacman','play',1,25),
   M('play_termo','Adivinhe uma palavra no Termo do Véu','termo','play',1,25),
   M('play_slither','Rasteje uma partida na Serpente Astral','slither','play',1,25),
   M('play_agar','Absorva Essência numa partida de Essência.io','agar','play',1,25),
   M('play_buck','Encare o Dealer na Roleta do Cartucho','buckshot','play',1,30),
   M('play_dama','Jogue uma partida de Dama do Véu','dama','play',1,25),
   M('play_tank','Entre na arena de Tank! Tank! Boom! Boom!','tank_boom','play',1,25),
   M('play_frota','Comande uma Frota Tática','battletabs','play',1,30),
   M('play_jitsu','Duele no Card-Jitsu do Dojo','card_jitsu','play',1,25),
   M('play_sinal','Faça um turno no Sinal de Interferência','sinal','play',1,30),
   M('play_arena','Enfrente as ondas da Arena Elemental','arena','play',1,30),
   M('play_vinte','Sente à mesa do 21 da Interferência','vinteum','play',1,25),
   M('play_ritmo','Toque uma música no Ritmo da Ressonância','ritmo','play',1,25),
   M('play_freq','Sintonize o Código da Frequência','frequencia','play',1,25),
   M('play_vigia','Assuma um turno na Vigília das Formas','vigilia','play',1,30),
   M('play_torneio','Dispute um Torneio Relâmpago','torneio','play',1,30),
   M('dist3','Jogue 3 jogos diferentes','*','distinct',3,40),
   M('sell3','Venda 3 figurinhas','pet','sell',3,20),
   M('flaw','Vença sem errar nem apanhar: Sudoku sem erro, Julgamento sem levar golpe ou receita da Coleta com 3 vidas','*','flaw',1,60),
   M('multi1','Jogue 1 partida com outra pessoa','*','multi',1,45),
   M('visit1','Visite o quarto de um amigo','pet','visit',1,25),
   M('spec1','Assista alguém no Modo Espectador','*','spec',1,30),
  ].forEach(m=>{if(!MS30.some(q=>q.id===m.id))MS30.push(m)});
  const SOC={like:1,visit:1,multi:1,spec:1};
  const BONUS={ob:60,pack:1};
  const defOf=id=>MS30.find(d=>d.id===id);
  const fresh=id=>({id,p:0,done:false,paid:false});
  /* sorteio estável por dia e pessoa; "have" evita repetir o mesmo jogo e objetivo */
  function pick(pool,seed,have){
    const L=pool.filter(d=>!have.some(h=>{const q=defOf(h);return h===d.id||(q&&q.g===d.g&&q.k===d.k)}));
    return L.length?L[hash30(seed)%L.length].id:null;
  }
  function pay(m){
    const d=defOf(m.id);if(!d||!m.done||m.paid)return 0;
    m.paid=true;PET.coins+=d.r;PET.st.earned=(PET.st.earned||0)+d.r;PET.xp+=Math.ceil(d.r/2);
    const x=PET.x30;x.missN=(Number(x.missN)||0)+1;if(d.k==='flaw')x.flawDone=1;return d.r;
  }
  missions30=function(){
    const x=x30(),dk=day30(),uid=uid3();let ch=false;
    if(x.miss.day>dk&&Array.isArray(x.miss.list)){/* relógio voltou: o dia guardado continua valendo */}
    else if(x.miss.day!==dk||!Array.isArray(x.miss.list)||!x.miss.list.length){
      /* missão cumprida e não resgatada é paga sozinha na virada do dia */
      let late=0;(x.miss.list||[]).forEach(m=>{late+=pay(m)});
      x.miss={day:dk,list:[],bonus:false,swap:false};
      if(late)toast(`🎯 +${late} 🪙 das missões de ontem que ficaram para resgatar.`);
      ch=true;
    }
    const L=x.miss.list;
    if(L.length<4){
      const solo=MS30.filter(d=>!SOC[d.k]),social=friends30().length?MS30.filter(d=>SOC[d.k]):[];
      while(L.length<4){const ids=L.map(m=>m.id),last=L.length===3&&social.length&&!ids.some(i=>SOC[defOf(i)?.k]);
        const id=pick(last?social:solo,`${x.miss.day}|${uid}|${L.length}`,ids)||pick(MS30,`${x.miss.day}|${L.length}`,ids);if(!id)break;L.push(fresh(id));ch=true}
    }
    if(ch)save30();
    return L.map(m=>({...m,def:defOf(m.id)})).filter(m=>m.def);
  };
  progress30=function(kind,{g='',score=0,win=false,n=1}={}){
    try{
      petLoad20();petSync20(false);missions30();const x=x30();let ch=false;
      x.miss.list.forEach(m=>{const d=defOf(m.id);if(!d||m.done||d.k!==kind)return;if(d.g!=='*'&&d.g!=='pet'&&d.g!==g)return;
        if(kind==='score')m.p=Math.max(m.p,Number(score)||0);else if(kind==='win'){if(win)m.p+=1}
        else if(kind==='distinct'){m.gs=m.gs||[];if(g&&!m.gs.includes(g))m.gs.push(g);m.p=m.gs.length}
        else m.p+=n;
        if(m.p>=d.n){m.done=true;m.p=d.n;fx5('mgWin');toast(`🎯 Missão pronta: ${d.t}. Resgate no Perseus › Diário.`)}
        ch=true});
      if(ch){save30();badge()}
    }catch(e){console.warn('[diário] missão',e)}
  };
  async function claimMission(id){
    let got=0,name='';
    await petTx20(()=>{missions30();const m=x30().miss.list.find(q=>q.id===id);if(!m||!m.done||m.paid)return false;got=pay(m);name=defOf(id).t});
    if(got){fx5('coin20');toast(`🎯 +${got} 🪙 e XP do Perseus: ${name}.`);if(PET.coins>=500)try{achieve('rico')}catch(e){}check()}
    badge();return got;
  }
  async function claimBonus(){
    let ok=false;
    await petTx20(()=>{missions30();const x=x30(),L=x.miss.list;if(x.miss.bonus||L.length<4||!L.every(m=>m.paid))return false;
      x.miss.bonus=true;PET.coins+=BONUS.ob;PET.st.earned=(PET.st.earned||0)+BONUS.ob;x.packs=(Number(x.packs)||0)+BONUS.pack;x.dayPerfect=(Number(x.dayPerfect)||0)+1;ok=true});
    if(ok){fx5('mgWin');petReact20('party',2600);toast(`🏅 Dia completo: +${BONUS.ob} 🪙 e 1 pacote grátis.`);check()}
    badge();return ok;
  }
  /* uma troca por dia, para a missão que não dá para cumprir hoje */
  async function swap(id){
    let ok=false;
    await petTx20(()=>{missions30();const x=x30(),i=x.miss.list.findIndex(m=>m.id===id);if(x.miss.swap||i<0||x.miss.list[i].done)return false;
      const nid=pick(MS30.filter(d=>!SOC[d.k]),`${x.miss.day}|${uid3()}|troca|${id}`,x.miss.list.map(m=>m.id));if(!nid)return false;
      x.miss.list[i]=fresh(nid);x.miss.swap=true;ok=true});
    if(ok){fx5('confirm');toast('Missão trocada.')}
    return ok;
  }

  /* =================== aba Diário =================== */
  function repaint(focus){if(MG.open&&MG.view==='pet'&&PS20.tab==='miss'){const m=$('mgMain'),top=m?m.scrollTop:0;petRender20();if(m)m.scrollTop=top;if(focus)(document.querySelector(focus)||document.querySelector('#o7claim,[data-claim],#o7bonus'))?.focus({preventScroll:true})}}
  missTab30=function(body){
    const L=missions30(),x=x30(),s=loginState(x),all=L.length===4&&L.every(m=>m.paid),done=L.filter(m=>m.done).length;
    const base=s.can?s.day:s.day,cells=LOGIN.map((r,i)=>{const d=i+1,got=s.can?d<base:d<=base,now=s.can&&d===base;
      return`<li class="${got?'got':''}${now?' now':''}" ${now?'aria-current="date"':''}><small>Dia ${d}</small><span aria-hidden="true">${got?'✔':r.cos?'🌟':r.pack?'🎁':'🪙'}</span><b>${esc(rewardText(r))}</b><span class="o7-sr">${got?'resgatado':now?'disponível hoje':'por vir'}</span></li>`}).join('');
    body.innerHTML=`<div class="x30 o7-diario">
      <section class="pt-shop-sec"><h3>Login diário</h3><p class="sub">Sequência: <b>${s.can&&s.streak===1&&s.last?'recomeça hoje':`${s.can?s.streak-1:s.streak} ${(s.can?s.streak-1:s.streak)===1?'dia':'dias'}`}</b> · recorde ${s.best} · ${s.total} ${s.total===1?'resgate':'resgates'}. Faltar um dia volta ao Dia 1.</p>
        <ol class="o7-cal">${cells}</ol>
        ${s.can?`<button type="button" class="btn primary" id="o7claim">Resgatar o Dia ${s.day}</button>`:'<p class="o7-st">Recompensa de hoje resgatada. Volte amanhã.</p>'}</section>
      <section class="pt-shop-sec"><h3>Missões do dia <span class="sub">${done} de ${L.length} cumpridas</span></h3><p class="sub">Quatro desafios novos por dia. Valem Óbolos e XP do Perseus, nunca bônus no RPG.</p>
        <ol class="x30-miss">${L.map(m=>{const pc=Math.round(100*Math.min(1,m.p/m.def.n));return`<li class="${m.done?'done':''}"><div class="grow"><b>${esc(m.def.t)}</b><i class="pt-xp" role="meter" aria-label="Progresso: ${esc(m.def.t)}" aria-valuemin="0" aria-valuemax="${m.def.n}" aria-valuenow="${m.p}"><em style="width:${pc}%"></em></i><span class="sub">${m.paid?'Resgatada':m.done?'Cumprida':`${m.def.k==='score'?'Melhor: ':''}${m.p} / ${m.def.n}`} · 🪙 ${m.def.r}</span></div>
          ${m.paid?'<span class="x30-rew" aria-hidden="true">✓</span>':m.done?`<button type="button" class="btn small primary" data-claim="${m.id}">Resgatar</button>`:!x.miss.swap?`<button type="button" class="btn small" data-swap="${m.id}" aria-label="Trocar a missão: ${esc(m.def.t)}">Trocar</button>`:''}</li>`}).join('')}</ol>
        ${x.miss.bonus?'<p class="o7-st">Bônus do dia resgatado.</p>':`<button type="button" class="btn ${all?'primary':''}" id="o7bonus" ${all?'':'disabled'}>Resgatar bônus do dia · 🪙 ${BONUS.ob} + pacote</button>${all?'':'<p class="sub">O bônus libera depois de resgatar as quatro. Dá para trocar uma missão por dia.</p>'}`}</section>
      <p class="sub">Apostas amigáveis: nas salas multiplayer de Vôlei, Ritual Rhythm, UNO, Rinha, Jogo da Velha e corridas, o anfitrião escolhe quanto cada um aposta. Quem vencer leva o pote.</p></div>`;
    const c=$('o7claim');if(c)c.onclick=async()=>{c.disabled=true;await claimLogin();repaint('#o7claim')};
    $$('[data-claim]',body).forEach(b=>b.onclick=async()=>{b.disabled=true;await claimMission(b.dataset.claim);repaint('[data-claim]')});
    $$('[data-swap]',body).forEach(b=>b.onclick=async()=>{b.disabled=true;await swap(b.dataset.swap);repaint('[data-swap]')});
    const bo=$('o7bonus');if(bo)bo.onclick=async()=>{bo.disabled=true;await claimBonus();repaint('#o7bonus')};
  };

  /* =================== aviso discreto de recompensa =================== */
  function pending(){
    if(!camp3())return{n:0};
    petLoad20();const x=PET.x30||{},s=loginState(x),miss=x.miss&&x.miss.day===day30()&&Array.isArray(x.miss.list)?x.miss.list:[];
    const login=s.can?1:0,ready=miss.filter(m=>m.done&&!m.paid).length+(miss.length===4&&miss.every(m=>m.paid)&&!x.miss.bonus?1:0),trade=T3.soc?.incoming?.().length||0;
    return{login,ready,trade,n:login+ready+trade};
  }
  function mark(el,on,label){
    if(!el)return;
    if(el.classList.contains('o7-dot')!==on)el.classList.toggle('o7-dot',on);
    if(label==null)return;
    const t=on?`${label} (há recompensa ou proposta esperando)`:label;if(el.getAttribute('aria-label')!==t)el.setAttribute('aria-label',t);
  }
  function badge(){
    try{
      const p=pending(),on=p.n>0;
      mark(document.querySelector('.rl-item[data-id="vila"]'),on,'Vila do Perseus');
      mark($('arcBtn26'),on);mark($('mgOpenBtn'),on);
      /* na Vila: o ponto fica no Mapa, no Mural e no álbum da Boutique */
      mark(document.getElementById('vlMap'),on,'Mapa');mark(document.querySelector('#vlPanel .vl-pin[data-to="mural"]'),!!(p.login||p.ready));
      mark(document.querySelector('#vlPanel [data-t="miss"]'),!!(p.login||p.ready));mark(document.querySelector('#vlPanel [data-t="pack"]'),!!p.trade);
      mark(document.querySelector('[data-ptab="miss"]'),!!(p.login||p.ready));
      mark(document.querySelector('[data-ptab="gacha"]'),!!p.trade);
      mark(document.querySelector('[data-g30="trade"]'),!!p.trade);
    }catch(e){}
  }

  /* =================== o que acontece nas partidas =================== */
  let G7=null;
  {const _st=mgStartLocal;mgStartLocal=function(room){const out=_st.apply(this,arguments);G7={g:room?.g||'',spec:false,targets:new Set(),gyro:false,done:false};return out}}
  setInterval(()=>{
    if(!G7||G7.done||!MG.open||MG.view!=='game'||MG.over)return;
    try{
      if(MG.spec){const s=T3.arcSpec?.state?.();if(s?.on){G7.spec=true;if(s.target){G7.targets.add(s.target)}
        if(G7.targets.size>=2)petTx20(()=>{const x=x30();if(x.spec?.multi)return false;x.spec={...(x.spec||{}),multi:1}}).then(check)}}
      const gy=T3.giro?.state?.();if(gy&&gy.listening&&gy.raw!==null)G7.gyro=true;
    }catch(e){}
  },700);
  /* vitória "sem arranhão": só nos jogos em que dá para conferir no estado */
  function flawless(g,mine){
    if(!mine?.w)return false;
    try{const S=MG.g?.st?.();if(!S)return false;
      if(g==='sudoku')return S.err===0;
      if(g==='julgamento')return S.hits===0;
      if(g==='coleta'){const p=MG.g.ps?.().find(q=>q.u===uid3());return!!p&&p.l>=3}
    }catch(e){}
    return false;
  }
  {const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{
      const q=G7;if(!q||q.done)return out;q.done=true;
      const g=MG.room?.g||q.g,mine=(res?.rows||[]).find(r=>r.u===uid3());
      const multi=!!mine&&MG.room?.mode==='multi'&&(MG.room.players||[]).length>=2,flaw=flawless(g,mine);
      petTx20(()=>{const x=x30();
        if(mine&&g){x.plays={...(x.plays||{})};x.plays[g]=(Number(x.plays[g])||0)+1}
        if(q.spec)x.spec={...(x.spec||{}),n:(Number(x.spec?.n)||0)+1};
        if(q.gyro&&mine)x.gyro={n:(Number(x.gyro?.n)||0)+1,g:{...(x.gyro?.g||{}),[g]:1}};
      }).then(()=>{
        if(mine){progress30('distinct',{g});if(multi)progress30('multi',{g});if(flaw)progress30('flaw',{g})}
        if(q.spec)progress30('spec',{g});
        check();badge();
      });
    }catch(e){console.warn('[diário] fim de partida',e)}
    return out}}

  /* =================== conquistas =================== */
  const GAMEACH={rhythm:['🥁','Metrônomo Vivo','Ritual Rhythm'],fuga:['🚪','Fugitivo Reincidente','Fuga Além do Véu'],julgamento:['⚖','Réu Habitual','Julgamento da Essência'],poco:['🔵','Pescador de Almas','Poço das Almas'],
    trono:['🪑','Cadeira Quente','O Trono do Mestre'],uno:['🃏','Mão Cheia','UNO Teosófico'],clicker:['📚','Bibliotecário Noturno','Teosofia Clicker'],rinha:['🥊','Sócio da Arena','Rinha de Tulpas'],
    corrida:['🏎','Rodagem no Véu','Corrida do Véu'],doom:['💀','Veterano do Colapso','DOOM'],vazio:['🕳','Colecionador de Quedas','Salto Vazio'],abismo:['🗺','Mapeador do Abismo','Labirinto do Abismo'],
    sudoku:['✒','Calígrafo de Selos','Sudoku Teosófico'],runner:['👟','Maratonista do Vazio','Corredor do Vazio'],blast:['🏗','Arquiteto de Blocos','Block Blast Astral'],santuario:['🧹','Zelador do Santuário','Defesa do Santuário'],
    volley:['🏖','Areia nas Patas','Tulpa Volley'],voo:['🪶','Plano de Voo','Voo Além do Véu'],salto:['🌀','Mola Astral','Salto Astral'],coleta:['⚗','Alquimista de Plantão','Coleta de Essência'],
    eco:['👂','Ouvido Absoluto','Eco da Memória'],velha:['❌','Riscador de Mesas','Jogo da Velha Teosófico'],
    blackjack:['🎴','Frequentador do Feltro','Blackjack Ritual'],stop:['✍','Caneta Veloz','Stop! do Véu'],
    codenames:['🗝','Arquivista de Códigos','Código do Véu'],gartic:['🖼','Caderno de Esboços','Esboço Oculto'],
    elemental_duo:['🛕','Peregrino dos Templos','Chama & Abismo'],ice_breaker:['🍧','Freguês do Gelo','Sorvete Quebrado'],
    diner:['🧽','Gorjeta Certa','Taverna do Perseus'],pacman:['🕯','Andarilho do Véu','Labirinto do Véu'],
    termo:['🔤','Dicionário do Véu','Termo do Véu'],slither:['🐍','Serpente Veterana','Serpente Astral'],agar:['🔮','Gota de Essência','Essência.io'],buckshot:['🎯','Nervos de Aço','Roleta do Cartucho'],
    dama:['♟','Estrategista do Véu','Dama do Véu'],tank_boom:['💥','Blindado do Véu','Tank! Tank! Boom! Boom!'],battletabs:['⚓','Lobo do Mar do Véu','Frota Tática'],card_jitsu:['🥋','Aprendiz do Dojo','Card-Jitsu do Dojo'],
    sinal:['📼','Plantonista','Sinal de Interferência'],arena:['🌀','Sobrevivente da Arena','Arena Elemental'],vinteum:['🂱','Carteador do Véu','21 da Interferência'],ritmo:['🎼','Ouvido do Véu','Ritmo da Ressonância'],frequencia:['📻','Radioamador da D.S.I.','Código da Frequência'],torneio:['🏟','Gladiador do Véu','Torneio Relâmpago'],vigilia:['🕰','Funcionário da Madrugada','Vigília das Formas']};
  const x0=()=>(PET&&PET.x30)||{},num=v=>Number(v)||0;
  const owned=()=>T3.col?T3.col.distinct(x30()):0;
  const maxAf=()=>Math.max(0,...Object.values(x0().af||{}).map(num));
  const skins=()=>Object.keys(PET?.own?.sk||{}).filter(k=>k!=='orig'&&SHOP20.sk.items[k]).length;
  const onN=()=>Object.keys(x0().mv?.on||{}).filter(k=>MV30[k]).length;
  const photos=()=>Object.values(x0().ph||{}).filter(Boolean).length;
  const setsN=()=>Object.keys(x0().setDone||{}).length;
  const rare=()=>Object.keys(x0().cards||{}).some(k=>T3.col?.card(k)?.r==='m');
  const COMBO={noir:'telhado',pirata:'navio',samurai:'dojo',chef:'cafeteria',astronomo:'observatorio'};
  /* [id, emoji, nome, descrição, progresso()->[atual,meta], secreta] */
  const LIST=[
    ...Object.entries(GAMEACH).map(([g,[ico,n,full]])=>['o7g_'+g,ico,n,`Jogue 10 partidas de ${full}.`,()=>[num(x0().plays?.[g]),10]]),
    ['o7_spec1','👁','Da Arquibancada','Assista a uma partida no Modo Espectador até o resultado.',()=>[num(x0().spec?.n),1]],
    ['o7_spec3','🔭','Olheiro','Acompanhe 2 jogadores diferentes na mesma partida, no Modo Espectador.',()=>[num(x0().spec?.multi),1]],
    ['o7_spec10','🎙','Comentarista Oficial','Assista a 10 partidas no Modo Espectador.',()=>[num(x0().spec?.n),10]],
    ['o7_gir1','📱','Mãos no Volante','Termine uma partida jogando com a inclinação do celular.',()=>[num(x0().gyro?.n),1]],
    ['o7_gir3','🎚','Equilíbrio Astral','Use a inclinação no Salto Astral, na Corrida e na Coleta.',()=>[Object.keys(x0().gyro?.g||{}).length,3]],
    ['o7_gir10','🌀','Labirinto Interior','Termine 10 partidas inclinando o celular.',()=>[num(x0().gyro?.n),10],1],
    ['o7_pface','😺','Mil Caras','Veja 6 expressões diferentes do seu Perseus.',()=>[Object.keys(x0().face||{}).length,6]],
    ['o7_pskin','🧥','Guarda-Roupa Astral','Tenha 5 pelagens além da original.',()=>[skins(),5]],
    ['o7_pfoto','📷','Retrato na Parede','Pendure uma foto num quadro do quarto.',()=>[photos(),1]],
    ['o7_pfoto4','🖼','Galeria do Véu','Encha os 4 quadros com fotos.',()=>[photos(),4]],
    ['o7_pdeco','🛋','Decorador Compulsivo','Deixe 10 enfeites no quarto ao mesmo tempo.',()=>[onN(),10]],
    ['o7_pdisf','🎭','Elenco Completo','Combine uma pelagem temática com o cenário dela.',()=>[COMBO[PET?.eq?.sk]===PET?.eq?.bg?1:0,1],1],
    ['o7_v1','🚪','Visita de Cortesia','Visite o quarto de um amigo.',()=>[num(x0().n_visit),1]],
    ['o7_v10','🏘','Vizinho Querido','Faça 10 visitas do dia.',()=>[num(x0().n_visit),10]],
    ['o7_afi','💞','Amizade de Telhado','Chegue a 20 de afinidade com alguém.',()=>[maxAf(),20]],
    ['o7_pet5','🍤','Mão de Petisco','Dê 5 petiscos aos gatos dos amigos.',()=>[num(x0().n_treat),5]],
    ['o7_nota','📖','Assinado Embaixo','Assine um livro de visitas.',()=>[num(x0().n_note),1]],
    ['o7_estrela','⭐','Crítico de Decoração','Curta a decoração do quarto de um amigo.',()=>[num(x0().n_star),1]],
    ['o7_host','🎪','Casa Cheia','Receba 10 gentilezas no seu quarto.',()=>[num(x0().recv),10]],
    ['o7_vnoite','🌙','Visita Fora de Hora','Visite um amigo entre meia-noite e 5 da manhã.',()=>[num(x0().nightVisit),1],1],
    ['o7_c10','🃏','Primeiras Figurinhas','Tenha 10 figurinhas diferentes.',()=>[owned(),10]],
    ['o7_c40','🗃','Curador do Véu','Tenha 40 figurinhas diferentes.',()=>[owned(),40]],
    ['o7_c70','🏛','Museu Particular','Tenha 70 figurinhas diferentes.',()=>[owned(),70]],
    ['o7_set1','📗','Conjunto Fechado','Complete um conjunto do Álbum.',()=>[setsN(),1]],
    ['o7_set3','📚','Três Vitrines','Complete 3 conjuntos do Álbum.',()=>[setsN(),3]],
    ['o7_myth','🌠','Achado Mítico','Tenha uma figurinha Mítica.',()=>[rare()?1:0,1],1],
    ['o7_sell1','🏷','Primeira Venda','Venda uma figurinha.',()=>[num(x0().sold),1]],
    ['o7_sell50','🧺','Brechó Astral','Venda 50 figurinhas.',()=>[num(x0().sold),50]],
    ['o7_pack10','🎁','Rasgador de Pacotes','Abra 10 pacotes.',()=>[num(x0().packsOpen),10]],
    ['o7_t1','🤝','Aperto de Patas','Conclua uma troca com um amigo.',()=>[num(x0().trN),1]],
    ['o7_t5','⚖','Mercador do Véu','Conclua 5 trocas.',()=>[num(x0().trN),5]],
    ['o7_tmyth','💎','Negócio do Século','Receba uma figurinha Mítica numa troca.',()=>[num(x0().trMyth),1],1],
    ['o7_l3','📆','Rotina de Gato','Resgate o login diário 3 dias seguidos.',()=>[num(x0().login?.best),3]],
    ['o7_l7','🗓','Semana Completa','Resgate o login diário 7 dias seguidos.',()=>[num(x0().login?.best),7]],
    ['o7_l14','🔥','Duas Voltas','Chegue a 14 dias seguidos.',()=>[num(x0().login?.best),14],1],
    ['o7_l30','🏡','Morador Fixo','Some 30 resgates de login.',()=>[num(x0().login?.total),30]],
    ['o7_m1','✅','Dia Perfeito','Complete as 4 missões de um dia e pegue o bônus.',()=>[num(x0().dayPerfect),1]],
    ['o7_m25','📋','Cumpridor','Resgate 25 missões.',()=>[num(x0().missN),25]],
    ['o7_mflaw','🪞','Sem um Arranhão','Resgate a missão de vitória impecável.',()=>[num(x0().flawDone),1],1],
  ];
  LIST.forEach(([id,ico,n,d,prog,secret])=>{ACH[id]={ico,n,d,...(secret?{secret:true}:{})};PROG20[id]=prog;REW20[id]=secret?50:30});
  let checkT=0;
  function o7Check(){
    clearTimeout(checkT);
    checkT=setTimeout(()=>{
      if(!camp3())return;petLoad20();arcLoad();
      for(const [id,,,,prog] of LIST){if(ARC.ach[id])continue;try{const [a,b]=prog();if(a>=b)achieve(id)}catch(e){console.warn('[diário] conquista '+id,e)}}
    },250);
  }
  T3.o7Check=o7Check;

  /* =================== ligações com as telas do Perseus =================== */
  let arcReady=false;
  {const _pr=petRender20;petRender20=function(){
    const out=_pr.apply(this,arguments);
    try{
      badge();
      /* a contagem de conquistas só é completa com o núcleo do Arcade (ele traz a lista de todos os jogos) */
      if(!arcReady&&(PS20.tab==='ach'||PS20.tab==='rank')&&T3.arcLoader){const tab=PS20.tab;T3.arcLoader.ensureCore().then(ok=>{if(ok===false)return;arcReady=true;if(MG.open&&MG.view==='pet'&&PS20.tab===tab)petRender20()})}
    }catch(e){}
    return out}}
  {const _po=petOpen20;petOpen20=function(){const out=_po.apply(this,arguments);try{if(MG.open){check();badge()}}catch(e){}return out};T3.petOpen=petOpen20}
  {const _hub=mgHub;mgHub=function(){const out=_hub.apply(this,arguments);try{badge()}catch(e){}return out}}
  let seenCamp='';
  setInterval(()=>{try{if(document.hidden)return;const c=camp3()?.id||'';badge();if(c&&c!==seenCamp){seenCamp=c;setTimeout(check,2500)}}catch(e){}},4000);
  setTimeout(()=>{try{badge()}catch(e){}},1500);

  T3.diario={LOGIN,BONUS,loginState,claimLogin,missions:()=>missions30(),progress:(k,o)=>progress30(k,o),claimMission,claimBonus,swap,pending,badge,check:o7Check,achievements:LIST.map(a=>a[0]),flawless};
})();
